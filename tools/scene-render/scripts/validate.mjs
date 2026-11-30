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
  const copies = all.filter(element => attr(element, 'data-scene-copy') !== undefined);
  if (copies.length > 1) violations.push('scene.html: expected at most one [data-scene-copy] element');
  for (const copy of copies) {
    if (copy.tagName !== 'div' || copy.namespaceURI !== 'http://www.w3.org/1999/xhtml') {
      violations.push('scene.html: [data-scene-copy] must be a div');
    }
    if (copy.childNodes.some(node => node.nodeName !== '#text' || /[^\t\n\f\r ]/.test(node.value))) {
      violations.push('scene.html: [data-scene-copy] must be empty except for whitespace text');
    }
    let parent = copy.parentNode;
    while (parent && parent !== root) parent = parent.parentNode;
    if (!parent || parent === fragment) violations.push('scene.html: [data-scene-copy] must descend from [data-scene]');
    for (let node = copy; node; node = node.parentNode) {
      for (const marker of ['canvas', 'still', 'description']) {
        if (attr(node, 'data-scene-' + marker) !== undefined) {
          violations.push(`scene.html: [data-scene-copy] must be separate from and outside [data-scene-${marker}]`);
        }
      }
    }
  }
  if (!root) return {};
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
  const hasCopy = copies.length > 0;
  const sceneAttributes = hasCopy ? new Set(all.flatMap(element => element.attrs
    .map(attribute => attribute.name.toLowerCase())
    .filter(name => name !== 'class' && name !== 'id'))) : undefined;
  return { sceneClass: classes[0], still, hasCopy, sceneAttributes };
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

function requiresMotion(selector) {
  return selector.nodes.some(node =>
    (node.type === 'attribute' && node.attribute.toLowerCase() === 'data-scene-motion') ||
    (node.type === 'pseudo' && [':is', ':where'].includes(node.value.toLowerCase()) &&
      node.nodes?.length && node.nodes.every(requiresMotion)));
}

// -1 means no copy ancestor, 0 means the slot itself, and 1 means inside it.
function copySubject(selector, parent = -1, implicit = true, siblings = false) {
  let nesting = false;
  selector.walkNesting(() => { nesting = true; });
  const relative = implicit && !nesting;
  const first = selector.nodes.find(node => node.type !== 'comment');
  const last = selector.nodes.findLast(node => node.type !== 'comment');
  let depth = relative && parent >= 0 ? (first?.type === 'combinator' ? parent : 1) : -1;
  for (const node of selector.nodes) {
    if ((node.type === 'attribute' && node.attribute.toLowerCase() === 'data-scene-copy') ||
        (node.type === 'nesting' && parent >= 0)) {
      depth = Math.max(depth, node.type === 'nesting' ? parent : 0);
    }
    if (node.type === 'pseudo' && [':is', ':where', ':nth-child', ':nth-last-child'].includes(node.value.toLowerCase())) {
      for (const arm of node.nodes ?? []) depth = Math.max(depth, copySubject(arm, parent, false, siblings));
    }
    if (node.type !== 'combinator' || node === last || depth < 0) continue;
    const combinator = node.value.trim();
    if (combinator === '' || combinator === '>' || (siblings && ['+', '~'].includes(combinator))) {
      depth = 1;
    } else if (depth === 0 || combinator === '||') depth = -1;
  }
  return depth;
}

function sceneScope(params, sceneClass) {
  const match = /^\(\s*((?:\\.|[^()])*?)\s*\)(?:\s+to\s+\(([\s\S]+)\))?$/i.exec(params);
  if (!match || !sceneClass) return false;
  const [, inside, limit] = match;
  if (limit !== undefined && !selectorParser().astSync(limit).nodes.every(selector => selector.nodes.length)) {
    return false;
  }
  const selectors = selectorParser().astSync(inside).nodes;
  const selector = selectors[0];
  return selectors.length === 1 && selector.nodes.length === 1 &&
    selector.first.type === 'class' && selector.first.value === sceneClass;
}

function couldSelectStill(selector, still, parentMatches = false) {
  if (!still) return false;
  const afterCombinator = selector.nodes.findLastIndex(part => part.type === 'combinator') + 1;
  const classes = (attr(still, 'class') ?? '').split(/[\t\n\f\r ]+/);
  return selector.nodes.slice(afterCombinator).every(part => {
    if (part.type === 'nesting') return parentMatches;
    if (part.type === 'class') return classes.includes(part.value);
    if (part.type === 'id') return attr(still, 'id') === part.value;
    if (part.type === 'tag') return still.tagName.toLowerCase() === part.value.toLowerCase();
    if (part.type === 'attribute') {
      const value = attr(still, part.attribute.toLowerCase());
      if (value === undefined) return false;
      const actual = part.insensitive ? value.toLowerCase() : value;
      const expected = part.insensitive ? part.value?.toLowerCase() : part.value;
      switch (part.operator) {
        case '=': return actual === expected;
        case '~=': return actual.split(/[\t\n\f\r ]+/).includes(expected);
        case '|=': return actual === expected || actual.startsWith(expected + '-');
        case '^=': return Boolean(expected) && actual.startsWith(expected);
        case '$=': return Boolean(expected) && actual.endsWith(expected);
        case '*=': return Boolean(expected) && actual.includes(expected);
        default: return true;
      }
    }
    if (part.type === 'pseudo') {
      const name = part.value.toLowerCase();
      if (name.startsWith('::') || [':before', ':after', ':first-line', ':first-letter'].includes(name)) return false;
      if (name === ':not') {
        return !part.nodes.some(arm => arm.nodes.every(node =>
          ['class', 'id', 'tag', 'universal', 'attribute'].includes(node.type)) &&
          couldSelectStill(arm, still, parentMatches));
      }
      if ([':is', ':where'].includes(name)) {
        return part.nodes.some(arm => couldSelectStill(arm, still, parentMatches));
      }
    }
    return true;
  });
}

function hidesStill(property, value) {
  if (property === 'opacity' && /^[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?%?$/.test(value)) {
    return (value.endsWith('%') ? Number(value.slice(0, -1)) / 100 : Number(value)) < 0.01;
  }
  return (property === 'visibility' && ['hidden', 'collapse'].includes(value)) ||
    (property === 'display' && value === 'none') || (property === 'content-visibility' && value === 'hidden');
}

function hasBareTypeSubject(parts, sceneAttributes) {
  const afterCombinator = parts.findLastIndex(part => part.type === 'combinator') + 1;
  const subject = parts.slice(afterCombinator);
  for (const part of subject) {
    if (part.type !== 'pseudo' || !part.nodes?.length) continue;
    const name = part.value.toLowerCase();
    let arms = part.nodes.map(arm => arm.nodes);
    if (name === ':nth-child' || name === ':nth-last-child') {
      // The selector parser stores An+B and the 'of' separator in the first arm.
      const of = arms[0].findIndex(node => node.type === 'tag' && node.value.toLowerCase() === 'of');
      if (of === -1) continue;
      arms[0] = arms[0].slice(of + 1);
    } else if (![':is', ':where', ':not', ':has'].includes(name)) continue;
    if (arms.some(arm => hasBareTypeSubject(arm, sceneAttributes))) return true;
  }
  const needsQualifier = subject.some(part => ['tag', 'universal', 'attribute'].includes(part.type));
  const qualified = subject.some(part =>
    ['class', 'id', 'nesting'].includes(part.type) ||
    (part.type === 'attribute' && sceneAttributes.has(part.attribute.toLowerCase())));
  return needsQualifier && !qualified;
}

function validateCSS(source, { sceneClass, still, hasCopy, sceneAttributes }, violations) {
  try {
    const sheet = postcss.parse(source, { from: 'scene.css' });
    const scopes = new Set();
    const rules = new Map();
    const allowedAtRules = ['media', 'supports', 'container', 'layer', 'starting-style', 'keyframes'];
    const report = (node, message) => violations.push('scene.css:' + node.source.start.line + ': ' + message);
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
        const copy = Math.max(...selectors.map(selector => copySubject(selector, parentRule?.copy)));
        if (copy > 0) report(node, 'selector subject must stay outside [data-scene-copy]: ' + node.selector);
        if (hasCopy && selectors.some(selector => hasBareTypeSubject(selector.nodes, sceneAttributes))) {
          report(node, 'selector subject needs a class, ID, or scene.html attribute other than class or id in a copy-slot bundle: ' + node.selector);
        }
        const arms = selectors.map(selector => ({
          still: couldSelectStill(selector, still, parentRule?.arms.some(arm => arm.still)),
          motion: parentRule?.arms.every(arm => arm.motion) || requiresMotion(selector),
        }));
        rules.set(node, { scoped, arms, copy });
      }
      if (node.type === 'decl' && parentRule?.arms.some(arm => arm.still && !arm.motion)) {
        const property = node.prop.toLowerCase();
        if (hidesStill(property, node.value.toLowerCase().trim())) {
          report(node, 'the still may use ' + node.prop + ': ' + node.value + ' only under [data-scene-motion]');
        }
      }
    });
  } catch (error) {
    violations.push('scene.css: ' + (error.reason ?? error.message));
  }
}

function plainString(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
}

function stringLiteral(node) {
  if (plainString(node) !== undefined) return node.value;
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
}

function stringChain(node, leaf = stringLiteral) {
  if (node?.type !== 'BinaryExpression' || node.operator !== '+') return leaf(node);
  const left = stringChain(node.left, leaf);
  const right = stringChain(node.right, leaf);
  if (left != null && right != null) return left + right;
}

function memberName(node) {
  if (node.type !== 'MemberExpression') return;
  return node.computed ? stringLiteral(node.property) : node.property.name;
}

function selectorString(node) {
  if (node.type === 'BinaryExpression' && node.operator === '+') return stringChain(node, selectorString);
  if (node.type === 'TemplateLiteral') {
    let result = node.quasis[0].value.cooked;
    for (const [index, expression] of node.expressions.entries()) {
      const value = selectorString(expression);
      const tail = node.quasis[index + 1].value.cooked;
      if (result == null || value == null || tail == null) return;
      result += value + tail;
    }
    return result;
  }
  if (node.type !== 'CallExpression' || node.callee.type !== 'MemberExpression') return stringLiteral(node);
  const { object } = node.callee;
  const method = memberName(node.callee);
  const args = node.arguments.map(stringLiteral);
  if (args.some(value => value == null)) return;
  if (method === 'join' && object.type === 'ArrayExpression' && args.length === 1) {
    const elements = object.elements.map(stringLiteral);
    if (elements.every(value => value != null)) return elements.join(args[0]);
  } else if (method === 'concat') {
    const prefix = stringLiteral(object);
    if (prefix != null) return prefix.concat(...args);
  }
}

function reachesCopy(value) {
  if (!value?.includes('[')) return false;
  try {
    let reaches = false;
    selectorParser().astSync(value).walk(node => {
      if (node.type === 'selector' && copySubject(node, -1, false, true) > 0) reaches = true;
    });
    return reaches;
  } catch {
    return false; // A string that cannot parse as a selector may be ordinary text.
  }
}

function validateJS(source, { hasCopy }, violations) {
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
      const { arguments: [first] } = node;
      const callee = node.callee.type === 'ChainExpression' ? node.callee.expression : node.callee;
      const member = memberName(callee);
      const name = callee.name ?? member;
      const last = callee.type === 'SequenceExpression' ? callee.expressions.at(-1) : callee;
      if (last.name === 'eval' || memberName(last) === 'eval') issue(node, 'eval is forbidden');
      if (member === 'constructor') issue(node, 'constructor calls are forbidden');
      if (name === 'Function') issue(node, 'Function is forbidden');
      if (member === 'createElement') {
        const tag = plainString(first);
        if (tag?.toLowerCase() === 'script') issue(node, 'createElement cannot create a script');
        else if (!tag || !/^[\p{L}_:][\p{L}\p{N}\p{M}_.:\u00b7-]*$/u.test(tag)) {
          issue(node, 'createElement requires a quoted string naming a non-script element');
        }
      }
      if (['setTimeout', 'setInterval'].includes(name)) {
        if (stringChain(first) != null) issue(node, name + ' cannot take a string');
        else if (member) issue(node, 'member calls to ' + name + ' are forbidden');
      }
    }
    const chain = stringChain(node);
    const literal = node.type === 'TemplateLiteral' ?
      (node.quasis[0].value.cooked ?? node.quasis[0].value.raw) : chain;
    if (typeof literal === 'string' && /^(?:https?:|\/\/)/i.test(literal)) {
      issue(node, 'string literal or string concatenation starts with an absolute address');
    }
    if (reachesCopy(hasCopy ? chain ?? selectorString(node) : stringLiteral(node))) {
      issue(node, 'selector string literal reaches inside [data-scene-copy]');
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) pending.push(child);
      } else if (value?.type) pending.push(value);
    }
  }
}

export function validateSources(sources, violations) {
  const markup = sources['scene.html'] === undefined ? {} : validateHTML(sources['scene.html'], violations);
  if (sources['scene.css'] !== undefined) validateCSS(sources['scene.css'], markup, violations);
  if (sources['scene.js'] !== undefined) validateJS(sources['scene.js'], markup, violations);
}
