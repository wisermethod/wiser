import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateSources } from '../scripts/validate.mjs';

const markup = '<section data-scene class="scene secondary">' +
  '<canvas data-scene-canvas aria-hidden="true"></canvas>' +
  '<div data-scene-still class="poster"></div><p data-scene-description>A scene.</p></section>';

function validate(sources) {
  const violations = [];
  validateSources({ 'scene.html': markup, ...sources }, violations);
  return violations.join('\n');
}

for (const [tag, inside] of Object.entries({
  h1: 'Heading', script: '', link: '', style: '', noscript: 'Fallback', iframe: '', object: '',
  embed: '', frame: '', frameset: '', base: '', meta: '', template: '',
})) {
  test('validate refuses the ' + tag + ' element but accepts inert text', () => {
    const contents = '<' + tag + '>' + inside;
    assert.match(validate({ 'scene.html': markup.replace('</section>', contents + '</section>') }),
      new RegExp('forbidden <' + tag + '>'));
    assert.equal(validate({ 'scene.html': markup.replace('</section>', '<!-- ' + contents + ' --></section>') }), '');
  });
}

test('validate checks forbidden tags in the scripting-disabled fragment tree', () => {
  const tags = '<h1>Text</h1><script></script><link><style></style>';
  const report = validate({ 'scene.html': markup.replace('</section>', '<noscript>' + tags + '</noscript></section>') });
  for (const tag of ['noscript', 'h1', 'script', 'link', 'style']) {
    assert.match(report, new RegExp('forbidden <' + tag + '>'));
  }
});

for (const [bad, good, issue] of [
  ['oNcLiCk="void 0"', 'data-onclick="void 0"', /forbidden onclick attribute/],
  ['srcdoc="Plain text"', 'title="Plain text"', /forbidden srcdoc attribute/],
  ['title=" &#106;a&#x09;vaSCRIPT: void 0"', 'title="The javascript: scheme"', /javascript: URL in title/],
  ['href="javascript: void 0"', 'href="#details"', /javascript: URL in href/],
]) {
  test('validate distinguishes ' + bad + ' from ' + good, () => {
    const withAttribute = attribute => ({
      'scene.html': markup.replace('</section>', '<a ' + attribute + '>Link</a></section>'),
    });
    assert.match(validate(withAttribute(bad)), issue);
    assert.equal(validate(withAttribute(good)), '');
  });
}

for (const declaration of ['opacity: 0', 'visibility: hidden', 'display: none']) {
  test('validate requires motion for ' + declaration + ' on either still selector', () => {
    for (const selector of ['[data-scene-still]', '[DATA-SCENE-STILL]', '.poster']) {
      const rule = prefix => ({ 'scene.css': prefix + ' ' + selector + ' { ' + declaration + '; }' });
      assert.match(validate(rule('.scene')), /only under \[data-scene-motion\]/);
      assert.match(validate(rule('.scene:not([data-scene-motion])')), /only under \[data-scene-motion\]/);
      assert.match(validate(rule('.scene:is([data-scene-motion], .secondary)')), /only under \[data-scene-motion\]/);
      assert.equal(validate(rule('.scene[data-scene-motion]')), '');
      assert.equal(validate(rule('.scene:where([data-scene-motion], [data-scene-motion="active"])')), '');
    }
  });
}

test('validate checks conditional and nested CSS and uses the first root class', () => {
  assert.match(validate({ 'scene.css': '.secondary .poster { opacity: 1; }' }), /selector must be scoped/);
  assert.match(validate({ 'scene.css': '.scene, .secondary { opacity: 1; }' }), /selector must be scoped/);
  assert.equal(validate({ 'scene.css': '.scene.secondary .poster { opacity: 1; }' }), '');
  assert.equal(validate({ 'scene.css': '@scope (.scene) { .poster { opacity: 1; } }' }), '');
  assert.match(validate({ 'scene.css': '@scope (.secondary) { .poster { opacity: 1; } }' }), /@scope cannot be scoped/);
  assert.match(validate({ 'scene.css': '@scope (.scene, .secondary) { .poster { opacity: 1; } }' }), /@scope cannot be scoped/);
  assert.equal(validate({ 'scene.css': '.scene :is(.poster > picture, canvas) { opacity: 0; }' }), '');
  assert.match(validate({ 'scene.css': '.scene :is(.poster, canvas) { opacity: 0; }' }), /only under/);
  assert.match(validate({ 'scene.css': '@scope (.scene) { .poster { opacity: .0%; } }' }), /only under \[data-scene-motion\]/);
  assert.match(validate({ 'scene.css': '.scene .poster { @media (width > 0px) { & { display: none; } } }' }),
    /only under \[data-scene-motion\]/);
  assert.equal(validate({ 'scene.css': '.scene[data-scene-motion] { .poster { display: none; } }' }), '');
});

for (const [bad, good, issue] of [
  ["document.createElement('script')", "document.createElement('span')", /cannot create a script/],
  ["new Function('return 1')", 'new Map()', /Function is forbidden/],
  ["Function('return 1')", 'Number("1")', /Function is forbidden/],
  ["eval('1')", 'Number.parseInt("1")', /eval is forbidden/],
  ["setTimeout('void 0', 10)", 'setTimeout(() => {}, 10)', /setTimeout cannot take a string/],
  ["setInterval('void 0', 10)", 'setInterval(() => {}, 10)', /setInterval cannot take a string/],
  ['"http" + ":" + "/local"', '"http" + " status"', /starts with an absolute address/],
  ['"https" + (":/" + "/local")', '"https" + " status"', /starts with an absolute address/],
  ['"/" + "/local"', '"/" + "local"', /starts with an absolute address/],
]) {
  test('validate refuses ' + bad + ' and accepts ' + good, () => {
    assert.match(validate({ 'scene.js': bad }), issue);
    assert.equal(validate({ 'scene.js': good }), '');
  });
}

test('validate accepts static template imports and refuses expressions and unsupported paths', () => {
  const quote = String.fromCharCode(96);
  const templateImport = value => validate({ 'scene.js': 'import(' + quote + value + quote + ');' });
  assert.equal(templateImport('three'), '');
  assert.equal(templateImport('three/addons/utils/SkeletonUtils.js'), '');
  assert.match(templateImport('three/addons/../src/Three.js'), /module specifier/);
  assert.match(templateImport('$' + '{"three"}'), /requires a string literal/);
});

test('validate checks the still box even with a type, universal or ID selector', () => {
  const stillMarkup = markup.replace('class="poster"', 'class="poster" id="poster"');
  for (const selector of ['.scene div', '.scene *', '.scene #poster', '.scene :is(div, canvas)']) {
    for (const declaration of ['visibility: collapse', 'content-visibility: hidden',
      'opacity: 1e-7', 'opacity: 0.0099', 'opacity: .99%', 'opacity: -1']) {
      const rule = { 'scene.html': stillMarkup, 'scene.css': `${selector} { ${declaration}; }` };
      assert.match(validate(rule), /only under \[data-scene-motion\]/);
      assert.equal(validate({ ...rule, 'scene.css': rule['scene.css'].replace('.scene', '.scene[data-scene-motion]') }), '');
    }
  }
  for (const selector of ['.scene canvas', '.scene [data-scene-still]::before',
    '.scene .poster:after', '.scene .poster ::before', '.scene :not([data-scene-still])',
    '.scene [class~="canvas"]']) {
    assert.equal(validate({ 'scene.css': `${selector} { opacity: 0; display: none; }` }), '');
  }
  assert.equal(validate({ 'scene.css': '.scene .poster { opacity: 1%; visibility: visible; content-visibility: auto; }' }), '');
});

test('validate accepts a scope limit only with the scene class as its scope root', () => {
  assert.equal(validate({ 'scene.css': '@scope (.scene) to (:is(nav, aside)) { .poster { color: red; } }' }), '');
  assert.match(validate({ 'scene.css': '@scope (.secondary) to (nav) { .poster { color: red; } }' }), /@scope cannot/);
  assert.match(validate({ 'scene.css': '@scope (.scene) to (nav) { .poster { visibility: collapse; } }' }), /only under/);
});

for (const [bad, good, issue] of [
  ["factory.constructor('return 1')", "factory.constructor.name", /constructor calls/],
  ["factory['constructor']('return 1')", "factory.make('return 1')", /constructor calls/],
  ["(0, eval)('1')", '(0, Number)("1")', /eval is forbidden/],
  ['window.frames.eval(source)', 'window.frames.lookup(source)', /eval is forbidden/],
  ["window.frames.setTimeout('void 0', 0)", 'setTimeout(() => {}, 0)', /cannot take a string/],
  ['window.frames.setInterval(handler, 0)', 'setInterval(handler, 0)', /member calls/],
  ["window.document.createElement('ScRiPt')", "window.document.createElement('section')", /cannot create a script/],
  ["window.document['createElement']('scr' + 'ipt')", "window.document['createElement']('x-widget')", /requires a quoted string/],
  ["window.document.createElement('script'.toLowerCase())", "document.createElement('canvas')", /requires a quoted string/],
  ['window.document.createElement(`span`)', "document.createElement('span')", /requires a quoted string/],
]) {
  test('validate refuses ' + bad + ' and accepts ' + good, () => {
    assert.match(validate({ 'scene.js': bad }), issue);
    assert.equal(validate({ 'scene.js': good }), '');
  });
}

const copySlot = '<div data-scene-copy></div>';
const withCopy = slot => markup.replace('</section>', slot + '</section>');

test('validate accepts zero or one empty copy slot under the root', () => {
  assert.equal(validate({}), '');
  assert.equal(validate({ 'scene.html': withCopy(copySlot) }), '');
  assert.equal(validate({ 'scene.html': withCopy('<div data-scene-copy> \n\t</div>') }), '');
});

for (const [label, html, issue] of [
  ['duplicate', withCopy(copySlot + copySlot), /at most one \[data-scene-copy\]/],
  ['child element', withCopy('<div data-scene-copy><span></span></div>'), /must be empty/],
  ['text', withCopy('<div data-scene-copy>Copy</div>'), /must be empty/],
  ['comment', withCopy('<div data-scene-copy><!-- Copy --></div>'), /must be empty/],
  ['outside the root', markup + copySlot, /must descend from \[data-scene\]/],
  ['on the root', markup.replace('data-scene ', 'data-scene data-scene-copy '), /must descend from \[data-scene\]/],
  ['non-div', withCopy('<aside data-scene-copy></aside>'), /must be a div/],
  ['inside the canvas', markup.replace('</canvas>', copySlot + '</canvas>'), /outside \[data-scene-canvas\]/],
  ['inside the still', markup.replace('class="poster">', 'class="poster">' + copySlot), /outside \[data-scene-still\]/],
  ['inside the description', markup.replace('<p data-scene-description>A scene.</p>',
    '<div data-scene-description>A scene.' + copySlot + '</div>'), /outside \[data-scene-description\]/],
]) {
  test('validate rejects a copy slot with ' + label, () => {
    assert.match(validate({ 'scene.html': html }), issue);
  });
}

test('validate permits the copy box selector but refuses its descendants', () => {
  const html = withCopy(copySlot).replace('class="poster"', 'class="poster" title="Still"');
  const css = source => validate({ 'scene.html': html, 'scene.css': source });
  for (const rule of [
    '.scene [data-scene-copy] p { color: red; }',
    '.scene [DATA-SCENE-COPY] > a { color: red; }',
    '.scene :is([data-scene-copy] a, .poster) { color: red; }',
    '.scene :where([data-scene-copy]) > a { color: red; }',
    '.scene :nth-child(1 of [data-scene-copy]) > a { color: red; }',
    '.scene [data-scene-copy] { @media (width > 0px) { & > p { color: red; } } }',
    '.scene [data-scene-copy] { a { color: red; } }',
    '.scene [data-scene-copy] > a + span { color: red; }',
  ]) assert.match(css(rule), /selector subject must stay outside \[data-scene-copy\]/, rule);
  for (const rule of [
    '.scene [data-scene-copy] { position: absolute; opacity: 0.5; }',
    '.scene [data-scene-copy] + .poster { color: red; }',
    '.scene [data-scene-copy] { &:focus-within { opacity: 1; } }',
    '.scene [data-scene-copy]:has(> .action) { transform: none; }',
    '.scene [title="[data-scene-copy] a"] { color: red; }',
  ]) assert.equal(css(rule), '', rule);
});

test('validate permits copy box lookup but refuses literals that reach beyond it', () => {
  for (const selector of ['[data-scene-copy] p', '[data-scene-copy]>a', '[data-scene-copy]+a',
    '[data-scene-copy] ~ a', '.scene :is([DATA-SCENE-COPY] > a, span)']) {
    assert.match(validate({ 'scene.js': 'const selector = ' + JSON.stringify(selector) + ';' }),
      /selector string literal reaches inside \[data-scene-copy\]/);
  }
  assert.match(validate({ 'scene.js': 'const selector = `[data-scene-copy] > a`;' }), /selector string literal/);
  for (const selector of ['[data-scene-copy]', '.scene [data-scene-copy]:focus-within',
    '[title="[data-scene-copy] a"]']) {
    assert.equal(validate({ 'scene.js': 'document.querySelector(' + JSON.stringify(selector) + ');' }), '');
  }
});

for (const selector of ['.scene h1', '.scene p', '.scene a', '.scene *', '.scene a:hover',
  '.scene { & > a:hover { color: red; } }', '@scope (.scene) { h1 { color: red; } }']) {
  test('validate refuses an unmarked type or universal subject in a copy-slot bundle: ' + selector, () => {
    const css = selector.includes('{') ? selector : selector + ' { color: red; }';
    assert.match(validate({ 'scene.html': withCopy(copySlot), 'scene.css': css }),
      /selector subject.*copy-slot bundle/);
    assert.equal(validate({ 'scene.css': css }), '');
  });
}

test('validate allows a class, attribute or ID on the subject in a copy-slot bundle', () => {
  assert.equal(validate({ 'scene.html': withCopy(copySlot), 'scene.css': `
    .scene .stage, .scene [data-scene-canvas], .scene a#stage:hover { color: red; }
  ` }), '');
});

test('validate folds concatenated selector literals reaching inside the copy slot', () => {
  const script = "const selector = '[data-scene-copy]' + ' h1';";
  assert.match(validate({ 'scene.html': withCopy(copySlot), 'scene.js': script }),
    /selector string literal reaches inside \[data-scene-copy\]/);
  assert.equal(validate({ 'scene.js': script }), '');
  assert.equal(validate({ 'scene.html': withCopy(copySlot),
    'scene.js': "const selector = '.scene ' + '[data-scene-copy]';" }), '');
});

for (const selector of [
  '.scene :is(h1, .stage)', '.scene :where(h1)', '.scene :not(div)', '.scene :has(> h1)',
  '.scene :nth-child(n of h1)', '.scene :nth-last-child(2n + 1 of .stage, h1)',
  '.scene :nth-child(n/**/of/**/:is(h1))', '.scene :is(.stage > :where(h1))',
  '.scene [href]', '.scene [class]', '.scene [id]', '.scene a[href]:hover',
  '.scene :is([href])', '@media (width > 0px) { .scene :where(h1) { color: red; } }',
  '@scope (.scene) { :is(h1) { color: red; } }',
]) {
  test('round 2: validate refuses an unqualified copy-slot subject: ' + selector, () => {
    const css = selector.includes('{') ? selector : selector + ' { color: red; }';
    assert.equal(validate({ 'scene.css': css }), '');
    assert.match(validate({ 'scene.html': withCopy(copySlot), 'scene.css': css }), /selector subject/);
  });
}

test('round 2: validate accepts marked subjects and checks attribute names against the fragment', () => {
  const html = withCopy(copySlot + '<a class="stage" id="stage" href="#details">Stage</a>');
  for (const selector of [
    '.scene [data-scene-canvas]', '.scene .stage', '.scene #stage', '.scene [href]',
    '.scene [class][href]', '.scene .stage[href]', '.scene :is(.stage, [data-scene-canvas])',
    '.scene :where(h1 .stage)', '.scene :not([data-scene-canvas])', '.scene :has(> .stage)',
    '.scene :nth-child(2n + 1)', '.scene :nth-child(2n + 1 of .stage, [href])',
  ]) assert.equal(validate({ 'scene.html': html, 'scene.css': selector + ' { color: red; }' }), '', selector);
  for (const name of ['class', 'id']) {
    assert.match(validate({ 'scene.html': html, 'scene.css': '.scene [' + name + '] { color: red; }' }),
      /selector subject/);
  }
});

for (const [name, expression] of [
  ['template', "`[data-scene-copy] ${'h1'}`"],
  ['template with nested folds', "`[data-scene-${'co' + 'py'}] ${['h', '1'].join('')}`"],
  ['join', "['[data-scene-copy]', 'h1'].join(' ')"],
  ['concat', "'[data-scene-'.concat('copy]', ' h1')"],
  ['plus chain', "`[${'data-scene-copy'}` + [']', ' '].join('') + 'h'.concat('1')"],
]) {
  test('round 2: validate folds a selector from ' + name + ' only with a copy slot', () => {
    const script = 'document.querySelector(' + expression + ');';
    assert.equal(validate({ 'scene.js': script }), '');
    assert.match(validate({ 'scene.html': withCopy(copySlot), 'scene.js': script }),
      /selector string literal reaches inside \[data-scene-copy\]/);
  });
}

test('round 2: validate accepts a folded slot lookup and leaves variable selectors to review', () => {
  for (const script of [
    "document.querySelector(['[data-scene-', 'copy]'].join(''));",
    "const slot = '[data-scene-copy]'; document.querySelector(slot + ' h1');",
  ]) assert.equal(validate({ 'scene.html': withCopy(copySlot), 'scene.js': script }), '');
});
