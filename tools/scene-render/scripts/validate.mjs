import { parse as parseJavaScript } from 'acorn';
import { Parser } from 'parse5';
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

const forbiddenElements = new Set([
  'h1', 'script', 'link', 'style', 'noscript', 'iframe', 'object', 'embed', 'frame',
  'frameset', 'base', 'meta', 'template',
]);

// The tree builder can discard start tags, including frame and frameset.
class FragmentParser extends Parser {
  onStartTag(token) {
    const { tagName, attrs, location } = token;
    const prefix = 'scene.html:' + location.startLine;
    if (forbiddenElements.has(tagName)) {
      this.issues.add(prefix + ': forbidden <' + tagName + '> element');
    }
    for (const { name, value } of attrs) {
      if (name.startsWith('on') || name === 'srcdoc') {
        this.issues.add(prefix + ': forbidden ' + name + ' attribute');
      }
      if (/^javascript:/i.test(value.replace(/[\t\n\r]/g, '').replace(/^[\x00-\x20]+/, ''))) {
        this.issues.add(prefix + ': javascript: URL in ' + name + ' attribute');
      }
    }
    super.onStartTag(token);
  }
}

function validateHTML(source, violations) {
  const issues = new Set();
  function parse(scriptingEnabled) {
    const parser = FragmentParser.getFragmentParser(null, {
      scriptingEnabled,
      sourceCodeLocationInfo: true,
      onParseError: error => issues.add('scene.html:' + error.startLine + ': ' + error.code),
    });
    parser.issues = issues;
    parser.tokenizer.write(source, true);
    return parser.getFragment();
  }
  const fragment = parse(true);
  parse(false);
  violations.push(...issues);
  const all = elements(fragment);
  const roots = all.filter(element => attr(element, 'data-scene') !== undefined);
  const root = roots[0];
  const outside = fragment.childNodes.some(node => node !== root &&
    node.nodeName !== '#comment' && (node.nodeName !== '#text' || node.value.trim() !== ''));
  if (roots.length !== 1 || root.parentNode !== fragment || outside) {
    violations.push('scene.html: expected exactly one top-level [data-scene] root');
  }
  if (!root) return { stillClasses: [] };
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
  const still = descendants.find(element => attr(element, 'data-scene-still') !== undefined);
  const stillClasses = (attr(still, 'class') ?? '').split(/[\t\n\f\r ]+/).filter(Boolean);
  return { sceneClass: classes[0], stillClasses };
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

function matchesSelectorPart(selector, test, quantifier, subjectOnly = false) {
  const nodes = subjectOnly
    ? selector.nodes.slice(selector.nodes.findLastIndex(part => part.type === 'combinator') + 1)
    : selector.nodes;
  return nodes.some(node => test(node) ||
    (node.type === 'pseudo' && [':is', ':where'].includes(node.value.toLowerCase()) &&
      node.nodes?.length &&
      node.nodes[quantifier](arm => matchesSelectorPart(arm, test, quantifier, subjectOnly))));
}

function sceneScope(params, sceneClass) {
  const inside = /^\(\s*(.*?)\s*\)$/s.exec(params)?.[1];
  if (!inside || !sceneClass) return false;
  const selectors = selectorParser().astSync(inside).nodes;
  const selector = selectors[0];
  return selectors.length === 1 && selector.nodes.length === 1 &&
    selector.first.type === 'class' && selector.first.value === sceneClass;
}

function validateCSS(source, { sceneClass, stillClasses }, violations) {
  try {
    const sheet = postcss.parse(source, { from: 'scene.css' });
    const scopes = new Set();
    const rules = new Map();
    const hasAttribute = (node, name) => node.type === 'attribute' && node.attribute.toLowerCase() === name;
    const motion = node => hasAttribute(node, 'data-scene-motion');
    const still = node => hasAttribute(node, 'data-scene-still') ||
      (node.type === 'class' && stillClasses.includes(node.value));
    const allowedAtRules = ['media', 'supports', 'container', 'layer', 'starting-style', 'keyframes'];
    const report = (node, message) => violations.push('scene.css:' + node.source.start.line + ': ' + message);
    const hiddenValues = {
      opacity: /^[+-]?(?:0+(?:\.0*)?|\.0+)(?:e[+-]?\d+)?%?$/,
      visibility: /^hidden$/, display: /^none$/,
    };
    sheet.walk(node => {
      if (node.type === 'atrule') {
        const name = node.name.toLowerCase();
        if (name === 'scope' && sceneScope(node.params, sceneClass)) scopes.add(node);
        else if (!allowedAtRules.includes(name)) report(node, '@' + node.name + ' cannot be scoped to the scene class');
        return;
      }
      let parentRule;
      let scopedByAtRule = false;
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === 'atrule' && parent.name.toLowerCase() === 'keyframes') return;
        if (parent.type === 'rule') parentRule ??= rules.get(parent);
        if (scopes.has(parent)) scopedByAtRule = true;
      }
      if (node.type === 'rule') {
        const selectors = selectorParser().astSync(node.selector).nodes;
        const scoped = scopedByAtRule || selectors.every(selector =>
          selectorIsScoped(selector, sceneClass, parentRule?.scoped));
        if (!scoped) report(node, 'selector must be scoped to the scene class: ' + node.selector);
        const arms = selectors.map(selector => ({
          still: matchesSelectorPart(selector, still, 'some', true) ||
            (parentRule?.arms.some(arm => arm.still) &&
              matchesSelectorPart(selector, part => part.type === 'nesting', 'some', true)),
          motion: parentRule?.arms.every(arm => arm.motion) || matchesSelectorPart(selector, motion, 'every'),
        }));
        rules.set(node, { scoped, arms });
      }
      if (node.type === 'decl' && parentRule?.arms.some(arm => arm.still && !arm.motion)) {
        const property = node.prop.toLowerCase();
        if (Object.hasOwn(hiddenValues, property) && hiddenValues[property].test(node.value.toLowerCase().trim())) {
          report(node, 'the still may use ' + node.prop + ': ' + node.value + ' only under [data-scene-motion]');
        }
      }
    });
  } catch (error) {
    violations.push('scene.css: ' + (error.reason ?? error.message));
  }
}

function stringLiteral(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
}

function stringChain(node) {
  if (node?.type !== 'BinaryExpression' || node.operator !== '+') return stringLiteral(node);
  const left = stringChain(node.left);
  const right = stringChain(node.right);
  if (left != null && right != null) return left + right;
}

function memberName(node) {
  if (node.type !== 'MemberExpression') return;
  return node.computed ? stringLiteral(node.property) : node.property.name;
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
    const value = stringLiteral(node);
    if (value == null) {
      issue(node, 'import() requires a string literal or a template literal without expressions');
    } else if (value !== 'three' && (
      !/^three\/addons\/(?!.*[?#%\\])(?:[^/]+\/)*[^/]+$/.test(value) ||
      value.split('/').some(segment => segment === '.' || segment === '..')
    )) {
      issue(node, 'module specifier ' + JSON.stringify(value) + ' must be three or three/addons/…');
    }
  }
  const pending = [tree];
  while (pending.length) {
    const node = pending.pop();
    if (node.type === 'ImportExpression' || node.type === 'ImportDeclaration' ||
        (node.type.startsWith('Export') && node.source)) checkSpecifier(node.source);
    if (node.type === 'MetaProperty' && node.meta.name === 'import') issue(node, 'import.meta is forbidden');
    if (node.type === 'CallExpression' || node.type === 'NewExpression') {
      const { callee, arguments: [first] } = node;
      const member = memberName(callee);
      const object = callee.object?.name;
      const name = callee.name ?? (['window', 'globalThis', 'self'].includes(object) ? member : undefined);
      if (object === 'document' && member === 'createElement' &&
          stringLiteral(first)?.toLowerCase() === 'script') {
        issue(node, 'document.createElement cannot create a script');
      }
      if (name === 'Function' || name === 'eval') issue(node, name + ' is forbidden');
      if (['setTimeout', 'setInterval'].includes(name) && stringChain(first) != null) {
        issue(node, name + ' cannot take a string');
      }
    }
    const literal = node.type === 'TemplateLiteral' ?
      (node.quasis[0].value.cooked ?? node.quasis[0].value.raw) : stringChain(node);
    if (typeof literal === 'string' && /^(?:https?:|\/\/)/i.test(literal)) {
      issue(node, 'string literal or string concatenation starts with an absolute address');
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) pending.push(child);
      } else if (value?.type) pending.push(value);
    }
  }
}

export function validateSources(sources, violations) {
  const markup = sources['scene.html'] === undefined ? { stillClasses: [] } : validateHTML(sources['scene.html'], violations);
  if (sources['scene.css'] !== undefined) validateCSS(sources['scene.css'], markup, violations);
  if (sources['scene.js'] !== undefined) validateJS(sources['scene.js'], violations);
}
