import { parse as parseJavaScript } from 'acorn';
import { parseFragment } from 'parse5';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

function elements(node) {
  return (node.childNodes ?? []).flatMap(child => [
    ...(child.tagName ? [child] : []), ...elements(child), ...elements(child.content ?? {}),
  ]);
}

function attr(node, name) {
  return node?.attrs?.find(attribute => attribute.name === name)?.value;
}

function textOf(node) {
  if (node.nodeName === '#text') return node.value;
  return (node.childNodes ?? []).map(textOf).join('');
}

function validateHTML(source, violations) {
  const fragment = parseFragment(source, {
    onParseError: error => violations.push(`scene.html:${error.startLine}: ${error.code}`),
  });
  const all = elements(fragment);
  for (const element of all) {
    if (['h1', 'script', 'link', 'style'].includes(element.tagName)) {
      violations.push(`scene.html: forbidden <${element.tagName}> element`);
    }
  }
  const roots = all.filter(element => attr(element, 'data-scene') !== undefined);
  const root = roots[0];
  const outside = fragment.childNodes.some(node => node !== root &&
    node.nodeName !== '#comment' && (node.nodeName !== '#text' || node.value.trim() !== ''));
  if (roots.length !== 1 || root.parentNode !== fragment || outside) {
    violations.push('scene.html: expected exactly one top-level [data-scene] root');
  }
  if (!root) return [];
  const classes = (attr(root, 'class') ?? '').split(/[\t\n\f\r ]+/).filter(Boolean);
  if (!classes.length) violations.push('scene.html: [data-scene] must have a scene class');
  if (attr(root, 'data-scene-motion') !== undefined) {
    violations.push('scene.html: omit data-scene-motion from the fragment so the still is the default');
  }
  const descendants = elements(root).filter(element => {
    for (let parent = element.parentNode; parent; parent = parent.parentNode) {
      if (parent === root) return true;
    }
    return false;
  });
  for (const marker of ['canvas', 'still', 'description']) {
    const name = 'data-scene-' + marker;
    const marked = all.filter(element => attr(element, name) !== undefined);
    if (marked.length !== 1 || !descendants.includes(marked[0])) {
      violations.push(`scene.html: expected exactly one [${name}] inside [data-scene]`);
      continue;
    }
    if (marker === 'canvas' && (marked[0].tagName !== 'canvas' ||
        marked[0].namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
        attr(marked[0], 'aria-hidden') !== 'true')) {
      violations.push('scene.html: [data-scene-canvas] must be a canvas with aria-hidden="true"');
    }
    if (marker === 'description' && !textOf(marked[0]).trim()) {
      violations.push('scene.html: [data-scene-description] must contain a text description');
    }
  }
  return classes;
}

function selectorIsScoped(selector, sceneClass, inherited = false, implicit = true) {
  let explicitNesting = false;
  selector.walkNesting(() => { explicitNesting = true; });
  let depth = inherited && implicit && !explicitNesting ? 1 : null;
  for (const node of selector.nodes) {
    if ((node.type === 'class' && node.value === sceneClass) ||
        (node.type === 'nesting' && inherited) ||
        (node.type === 'pseudo' && [':is', ':where'].includes(node.value.toLowerCase()) &&
          node.nodes?.length && node.nodes.every(arm => selectorIsScoped(arm, sceneClass, inherited, false)))) {
      depth = 0;
    }
    if (node.type !== 'combinator') continue;
    const combinator = node.value.trim();
    if (combinator === '>' || combinator === '') {
      if (depth !== null) depth++;
    } else if (combinator === '||' || depth === 0 ||
        (inherited && !explicitNesting && node === selector.first)) {
      depth = null;
    }
  }
  return depth !== null;
}

function validateCSS(source, classes, violations) {
  try {
    const sheet = postcss.parse(source, { from: 'scene.css' });
    const rules = [];
    sheet.walkAtRules(rule => {
      if (!['media', 'supports', 'container', 'layer', 'starting-style', 'keyframes'].includes(rule.name.toLowerCase())) {
        violations.push(`scene.css:${rule.source.start.line}: @${rule.name} cannot be scoped to the scene class`);
      }
    });
    sheet.walkRules(rule => {
      for (let parent = rule.parent; parent; parent = parent.parent) {
        if (parent.type === 'atrule' && parent.name.toLowerCase() === 'keyframes') return;
      }
      rules.push([rule, selectorParser().astSync(rule.selector)]);
    });
    const candidates = classes.length ? classes : [''];
    const failures = candidates.map(sceneClass => {
      const unscoped = [];
      const scoped = new Map();
      for (const [rule, selectors] of rules) {
        let parent = rule.parent;
        while (parent && parent.type !== 'rule') parent = parent.parent;
        const valid = selectors.nodes.every(selector => selectorIsScoped(selector, sceneClass, scoped.get(parent)));
        scoped.set(rule, valid);
        if (!valid) unscoped.push(rule);
      }
      return unscoped;
    }).sort((a, b) => a.length - b.length)[0];
    for (const rule of failures) {
      violations.push(`scene.css:${rule.source.start.line}: selector must be scoped to the scene class: ${rule.selector}`);
    }
  } catch (error) {
    violations.push(`scene.css: ${error.reason ?? error.message}`);
  }
}

function validateJS(source, violations) {
  let tree;
  try {
    tree = parseJavaScript(source, { sourceType: 'module', ecmaVersion: 'latest', locations: true });
  } catch (error) {
    violations.push(`scene.js: ${error.message}`);
    return;
  }
  const issue = (node, message) => violations.push(`scene.js:${node.loc.start.line}: ${message}`);
  function checkSpecifier(node) {
    if (node?.type !== 'Literal' || typeof node.value !== 'string') {
      issue(node, 'import() requires a string literal');
    } else if (node.value !== 'three' && (
      !/^three\/addons\/(?!.*[?#%\\])(?:[^/]+\/)*[^/]+$/.test(node.value) ||
      node.value.split('/').some(segment => segment === '.' || segment === '..')
    )) {
      issue(node, `module specifier ${JSON.stringify(node.value)} must be three or three/addons/…`);
    }
  }
  const pending = [tree];
  while (pending.length) {
    const node = pending.pop();
    if (node.type === 'ImportExpression' || node.type === 'ImportDeclaration' ||
        (node.type.startsWith('Export') && node.source)) checkSpecifier(node.source);
    if (node.type === 'MetaProperty' && node.meta.name === 'import') issue(node, 'import.meta is forbidden');
    const literal = node.type === 'Literal' ? node.value :
      node.type === 'TemplateLiteral' ? (node.quasis[0].value.cooked ?? node.quasis[0].value.raw) : null;
    if (typeof literal === 'string' && /^(?:https?:|\/\/)/i.test(literal)) {
      issue(node, 'string literal starts with an absolute address');
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) pending.push(child);
      } else if (value?.type) pending.push(value);
    }
  }
}

export function validateSources(sources, violations) {
  const classes = sources['scene.html'] === undefined ? [] : validateHTML(sources['scene.html'], violations);
  if (sources['scene.css'] !== undefined) validateCSS(sources['scene.css'], classes, violations);
  if (sources['scene.js'] !== undefined) validateJS(sources['scene.js'], violations);
}
