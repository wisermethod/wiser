import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, lstat, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PNG } from 'pngjs';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../scripts/scene-render.js', import.meta.url));
const fixture = fileURLToPath(new URL('../fixtures/extruded', import.meta.url));

function run(args, script = entry) {
  return new Promise(resolve => {
    execFile(process.execPath, [script, ...args], { timeout: 60_000 }, (error, stdout, stderr) => {
      resolve({ code: error ? error.code ?? error.signal : 0, stdout, stderr });
    });
  });
}

function success(result) {
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.stderr, '');
  return JSON.parse(result.stdout);
}

async function temporary(t) {
  const directory = await mkdtemp(join(process.env.SCENE_RENDER_TEST_TMP ?? tmpdir(), 'scene-render-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

async function editedBundle(t, file, contents) {
  const bundle = join(await temporary(t), 'bundle');
  await cp(fixture, bundle, { recursive: true });
  const path = join(bundle, file);
  await writeFile(path, typeof contents === 'function' ? contents(await readFile(path, 'utf8')) : contents);
  return bundle;
}

test('help works from a copy without a manifest, packages, or shared runtime', async t => {
  const bare = join(await temporary(t), 'scene-render.js');
  await cp(entry, bare);
  const result = await run(['help'], bare);
  assert.equal(result.code, 0);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /Usage:.*scene-render\.js/);
  assert.match(result.stdout, /You'll only be asked once/);
});

test('unknown flags and relative paths are refused before dependencies', async () => {
  for (const [args, issue] of [
    [['render', '--wat'], /Unknown flag --wat/],
    [['render', '--bundle', '--wat'], /Unknown flag --wat/],
    [['validate', '--bundle', './bundle'], /--bundle requires an absolute path/],
    [['compare', '--a', '/a', '--b', '/b', '--diff', 'diff.png'], /--diff requires an absolute path/],
  ]) {
    const result = await run(args);
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, issue);
    assert.match(result.stderr, /scene-render\.js help/);
  }
});

test('validate accepts the fixture and literal three/addons imports', async t => {
  assert.equal(success(await run(['validate', '--bundle', fixture])).valid, true);
  const bundle = await editedBundle(t, 'scene.js', source =>
    source + '\nimport(\'three/addons/utils/SkeletonUtils.js\');\n');
  assert.equal(success(await run(['validate', '--bundle', bundle])).valid, true);
});

for (const [label, file, edit, issue] of [
  ['an h1', 'scene.html', source => source.replace('</section>', '<h1>Heading</h1></section>'), /forbidden <h1>/],
  ['a CDN string', 'scene.js', source => source + '\nconst cdn = "https://example.invalid";', /absolute address/],
  ['import.meta', 'scene.js', source => source + '\nconsole.log(import.meta.url);', /import\.meta/],
  ['a fifth file', 'extra.txt', 'extra', /Unexpected bundle entry "extra.txt"/],
  ['a computed import', 'scene.js', source => source + '\nconst name = "three"; import(name);', /requires a string literal/],
  ['an unsupported module path', 'scene.js', source => source + '\nexport * from "three/src/Three.js";', /module specifier/],
  ['an escaping selector', 'scene.css', source => source + '\n.fixture-scene + aside { color: red; }', /selector must be scoped/],
  ['an escaping nested selector', 'scene.css', source => source + '\n.fixture-scene { :is(& + aside) { color: red; } }', /selector must be scoped/],
  ['a canvas without aria-hidden', 'scene.html', source => source.replace('data-scene-canvas aria-hidden="true"', 'data-scene-canvas'), /canvas with aria-hidden/],
]) {
  test(`validate names ${label}`, async t => {
    const bundle = await editedBundle(t, file, edit);
    const result = await run(['validate', '--bundle', bundle]);
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    const report = JSON.parse(result.stderr);
    assert.equal(report.valid, false);
    assert.match(report.violations.join('\n'), issue);
  });
}

test('validate collects several violations and leaves the producer record unread', async t => {
  const bundle = await editedBundle(t, 'record.json', 'arbitrary record contents');
  assert.equal(success(await run(['validate', '--bundle', bundle])).valid, true);
  await writeFile(join(bundle, 'scene.css'), 'body { color: red; }\n* { color: blue; }');
  await writeFile(join(bundle, 'scene.js'), 'import.meta; import(window.name);');
  const invalid = await run(['validate', '--bundle', bundle]);
  assert.equal(invalid.code, 1);
  assert.equal(JSON.parse(invalid.stderr).violations.length, 4);
});

test('compare counts colour and below-cutoff changes, clips regions and writes a new diff', async t => {
  const { PNG } = await import('pngjs');
  const directory = await temporary(t);
  const a = join(directory, 'a.png');
  const b = join(directory, 'b.png');
  const diff = join(directory, 'diff.png');
  const first = new PNG({ width: 3, height: 2 });
  first.data.fill(255);
  const second = new PNG({ width: 3, height: 2 });
  first.data.copy(second.data);
  second.data.set([0, 0, 0, 255, 254, 255, 255, 255]);
  await Promise.all([writeFile(a, PNG.sync.write(first)), writeFile(b, PNG.sync.write(second))]);
  const args = ['compare', '--a', a, '--b', b];
  const whole = success(await run([...args, '--diff', diff]));
  assert.deepEqual([whole.exact, whole.colour, whole.aa, whole.below], [2, 1, 0, 1]);
  const delta = PNG.sync.read(await readFile(diff));
  assert.deepEqual([...delta.data.subarray(0, 8)], [255, 0, 0, 255, 58, 97, 201, 255]);

  const clipped = success(await run([...args, '--region', '1,-1,2,2']));
  assert.deepEqual(clipped.region, { x: 1, y: 0, width: 2, height: 1 });
  assert.deepEqual([clipped.exact, clipped.colour, clipped.aa, clipped.below], [1, 0, 0, 1]);
  assert.equal((await run([...args, '--diff', diff])).code, 1);
});

let survey;
async function browserAvailable(t) {
  survey ??= run(['check']).then(success);
  const { chromium } = await survey;
  if (chromium.launches) return true;
  t.skip(chromium.remediation ?? 'Shared Chromium could not launch.');
  return false;
}

async function readJSON(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

test('render captures the scene at named states and reaches 1 at the first whole end pixel', async t => {
  if (!await browserAvailable(t)) return;
  const output = join(await temporary(t), 'render');
  const report = success(await run(['render', '--bundle', fixture, '--output', output,
    '--viewport', '240x180', '--states', 'top,50,end', '--runs', '1']));
  assert.deepEqual(report, await readJSON(join(output, 'shots.json')));
  assert.equal(report.shots.length, 3);
  assert.deepEqual(report.comparisons, []);
  assert.deepEqual(report.shots.map(s => s.scrollY), [0, 90, 181]);
  assert.equal(report.shots[0].progress, 0);
  assert.ok(Math.abs(report.shots[1].progress - 0.5) < 0.01);
  assert.equal(report.shots[2].progress, 1);
  for (const shot of report.shots) {
    assert.equal(shot.settled, true);
    assert.equal(shot.motion, true);
    assert.equal(shot.stillOpacity, 0);
    assert.deepEqual([shot.pageErrors, shot.consoleErrors, shot.otherOriginRequests], [[], [], []]);
    assert.equal((await lstat(join(output, shot.png))).isFile(), true);
    assert.deepEqual(shot, await readJSON(join(output, shot.json)));
  }
  const host = await readFile(join(output, 'index.html'), 'utf8');
  assert.match(host, /type="importmap"/);
  assert.match(host, /"three\/addons\/":"\/three\/examples\/jsm\/"/);
  assert.match(host, /height: 100vh/);
});

test('render refuses and records a request to another loopback origin', async t => {
  if (!await browserAvailable(t)) return;
  let received = 0;
  const server = createServer((request, response) => { received++; response.end(); });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/other-origin.png`;
  const bundle = await editedBundle(t, 'scene.css', source =>
    source + `\n.fixture-scene { height: 100vh; background-image: url("${url}"); }\n`);
  const output = join(await temporary(t), 'render');
  const report = success(await run(['render', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--states', 'end', '--runs', '1', '--no-javascript']));
  assert.deepEqual(report.shots[0].otherOriginRequests, [url]);
  assert.equal(received, 0);
  assert.equal(report.shots[0].scrollY, 0);
  assert.equal(report.shots[0].progress, 1);
  assert.equal(report.shots[0].motion, false);
  assert.equal(report.shots[0].stillOpacity, 1);
  assert.equal(report.shots[0].settled, true);
});

test('handoff isolates each layer and reports the still rectangle and changed rows', async t => {
  if (!await browserAvailable(t)) return;
  const output = join(await temporary(t), 'handoff');
  const report = success(await run(['handoff', '--bundle', fixture, '--output', output,
    '--viewport', '240x180', '--progress', '0.5']));
  assert.deepEqual(report, await readJSON(join(output, 'handoff.json')));
  assert.deepEqual(report.shots.map(s => [s.layer, s.canvasOpacity, s.stillOpacity]), [
    ['canvas', 1, 0], ['still', 0, 1],
  ]);
  assert.ok(report.shots.every(s => s.settled && s.motion));
  const [pair] = report.comparisons;
  assert.deepEqual(pair.region, { x: 60, y: 30, width: 120, height: 120 });
  assert.equal(pair.exact, pair.colour + pair.aa + pair.below);
  assert.ok(pair.rows.length > 0 && pair.rows.every(row => row.colour > 10));
  assert.deepEqual((await readdir(output)).sort(), [
    '240x180-canvas.json', '240x180-canvas.png', '240x180-diff.png',
    '240x180-still.json', '240x180-still.png', 'handoff.json', 'index.html',
  ]);
});

const hostFixture = fileURLToPath(new URL('../fixtures/host.html', import.meta.url));
const twoViewports = ['--viewport', '1440x900', '--viewport', '390x844'];

test('host options reject relative paths, non-HTML files and missing or ambiguous slots', async t => {
  const directory = await temporary(t);
  const output = join(directory, 'render');
  const args = ['--bundle', fixture, '--output', output];
  for (const command of ['render', 'checks']) {
    const relative = await run([command, ...args, '--host', './host.html']);
    assert.equal(relative.code, 1);
    assert.match(relative.stderr, /--host requires an absolute path/);
    const extension = await run([command, ...args, '--host', join(directory, 'host.txt')]);
    assert.equal(extension.code, 1);
    assert.match(extension.stderr, /--host requires an .html file/);
  }
  if (!await browserAvailable(t)) return;
  const host = join(directory, 'bad.html');
  for (const html of ['<div></div>', '<span data-scene-slot></span>',
    '<div data-scene-slot></div><div data-scene-slot></div>',
    '<div data-scene-slot></div><template><template><div data-scene-slot></div></template></template>',
    '<div data-scene-slot></div><noscript><div data-scene-slot></div></noscript>',
    '<template><div data-scene-slot></div></template>',
    '<noscript><div data-scene-slot></div></noscript>']) {
    await writeFile(host, html);
    const result = await run(['render', ...args, '--host', host]);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /exactly one <div data-scene-slot>/);
  }
  assert.deepEqual(await readdir(directory), ['bad.html']);
});

test('render places the fragment in a host and measures clearance at each viewport', async t => {
  if (!await browserAvailable(t)) return;
  const output = join(await temporary(t), 'host-render');
  const report = success(await run(['render', '--bundle', fixture, '--output', output, '--host', hostFixture,
    ...twoViewports, '--states', 'top', '--runs', '1']));
  const [desktop, mobile] = report.shots;
  assert.equal(desktop.overlapsKeepClear, true);
  assert.equal(mobile.overlapsKeepClear, false);
  assert.equal(desktop.rootRect.y, 48);
  assert.equal(mobile.rootRect.y, 96);
  assert.equal(desktop.keepClearRects.length, 3);
  assert.equal(mobile.keepClearRects.length, 3);
  assert.deepEqual(mobile.keepClearRects[1], { x: 0, y: 48, width: 390, height: 48 });
  assert.ok(report.shots.every(shot => shot.settled && shot.motion));
  const html = await readFile(join(output, 'index.html'), 'utf8');
  assert.match(html, /<head>[\s\S]+type="importmap"[\s\S]+href="\/scene.css"[\s\S]+src="\/scene.js"[\s\S]+<\/head>/);
  assert.match(html, /<\/nav>\s*<section[^>]+data-scene/);
  assert.doesNotMatch(html, /data-scene-slot/);
});

test('render waits for delayed scene start before counting byte-identical screenshots', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.js', source => source.replace(
    "root.dataset.sceneMotion = '';",
    "setTimeout(() => { root.dataset.sceneMotion = ''; }, 850);",
  ));
  const output = join(await temporary(t), 'delayed');
  const report = success(await run(['render', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--states', 'top', '--runs', '1']));
  const [shot] = report.shots;
  assert.ok(shot.settled && shot.motion);
  assert.ok(shot.attempts > 2);
  assert.equal(shot.stillOpacity, 0);
});

test('render settles on the visible still with reduced motion or WebGL disabled', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  for (const mode of ['reduced-motion', 'no-webgl']) {
    const report = success(await run(['render', '--bundle', fixture, '--output', join(directory, mode),
      '--viewport', '240x180', '--states', 'top', '--runs', '1', '--' + mode]));
    const [shot] = report.shots;
    assert.equal(shot.settled, true);
    assert.equal(shot.motion, false);
    assert.equal(shot.stillOpacity, 1);
  }
});

test('render saves the last PNG when normal or still readiness never arrives', async t => {
  if (!await browserAvailable(t)) return;
  const stopped = await editedBundle(t, 'scene.js', 'export {};');
  const hidden = await editedBundle(t, 'scene.html', source =>
    source.replace('data-scene-still', 'data-scene-still style="visibility: collapse"'));
  const forcedMotion = await editedBundle(t, 'scene.js', "document.querySelector('[data-scene]').dataset.sceneMotion = '';");
  const directory = await temporary(t);
  for (const [label, bundle, mode, reason] of [
    ['normal', stopped, [], /data-scene-motion/],
    ['still', hidden, ['--no-javascript'], /still was not visible/],
    ['unexpected-motion', forcedMotion, ['--reduced-motion'], /with motion absent/],
  ]) {
    const output = join(directory, label);
    const report = success(await run(['render', '--bundle', bundle, '--output', output,
      '--viewport', '240x180', '--states', 'top', '--runs', '1', ...mode]));
    const [shot] = report.shots;
    assert.equal(shot.settled, false);
    assert.match(shot.settledReason, reason);
    assert.ok((await lstat(join(output, shot.png))).size > 0);
  }
});

test('handoff restores visibility and normal display and disables subtree animation', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.html', source => source.replace(
    /<svg[\s\S]*?<\/svg>/,
    '<div data-scene-still style="opacity: 0 !important"><span></span></div>',
  ));
  const css = join(bundle, 'scene.css');
  await writeFile(css, await readFile(css, 'utf8') + '\n' + [
    '.fixture-scene .fixture-stage { display: grid; opacity: 0 !important; visibility: hidden; content-visibility: hidden; }',
    '.fixture-scene [data-scene-still] { display: inline-grid; width: auto; height: auto; aspect-ratio: auto; }',
    '.fixture-scene[data-scene-motion] .fixture-stage, .fixture-scene[data-scene-motion] [data-scene-still] { display: none; }',
    '.fixture-scene .fixture-stage { clip-path: inset(100%); filter: opacity(0); transform: translateX(1000px); }',
    '.fixture-scene::before, .fixture-scene::after, .fixture-scene [data-scene-description] {',
    '  content: ""; position: absolute; inset: 0; width: auto; height: auto; background: red; display: block !important; z-index: 10; clip-path: none;',
    '}',
    '.fixture-scene [data-scene-still] span { width: 64px; height: 48px; background: lime; animation: red 1s infinite; }',
    '@keyframes red { from, to { background: red; } }',
  ].join('\n'));
  const output = join(await temporary(t), 'layers');
  const report = success(await run(['handoff', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--progress', '0.5']));
  const still = report.shots.find(shot => shot.layer === 'still');
  assert.equal(still.settled, true);
  assert.equal(still.stillOpacity, 1);
  assert.equal(still.stillRect.width, 64);
  assert.equal(still.stillRect.height, 48);
  const image = PNG.sync.read(await readFile(join(output, still.png)));
  const offset = 4 * ((still.stillRect.y + 10) * image.width + still.stillRect.x + 10);
  assert.deepEqual([...image.data.subarray(offset, offset + 4)], [0, 255, 0, 255]);
});

test('handoff redraws a skipped canvas at the requested scroll position', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.css', source => source +
    '\n.fixture-scene .fixture-stage { display: none; }');
  await writeFile(join(bundle, 'scene.js'), `
    const root = document.querySelector('[data-scene]');
    const canvas = root.querySelector('[data-scene-canvas]');
    const gl = canvas.getContext('webgl2');
    function draw() {
      if (!canvas.getBoundingClientRect().width) return;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, gl.drawingBufferWidth / 2, gl.drawingBufferHeight);
      gl.clearColor(1, 0, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    // Only accept the harness's explicit scroll at the restored box.
    addEventListener('scroll', event => { if (!event.isTrusted) draw(); });
    draw();
    root.dataset.sceneMotion = '';
  `);
  const output = join(await temporary(t), 'redraw');
  const report = success(await run(['handoff', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--progress', '0.5']));
  const [canvas] = report.shots;
  assert.equal(canvas.scrollY, canvas.targetScrollY);
  const image = PNG.sync.read(await readFile(join(output, canvas.png)));
  const { x, y, width, height } = canvas.canvasRect;
  const offset = 4 * ((y + height / 2) * image.width + x + width / 4);
  assert.deepEqual([...image.data.subarray(offset, offset + 4)], [255, 0, 255, 255]);
});

test('handoff reports an unmeasured canvas when isolation reveals no new draw', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.css', source => source +
    '\n.fixture-scene[data-scene-motion] .fixture-stage { display: none; }');
  await writeFile(join(bundle, 'scene.js'), `
    const root = document.querySelector('[data-scene]');
    const gl = root.querySelector('[data-scene-canvas]').getContext('webgl2');
    gl.clearColor(1, 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    root.dataset.sceneMotion = '';
  `);
  const output = join(await temporary(t), 'unmeasured');
  const result = await run(['handoff', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--progress', '0.5']);
  assert.equal(result.code, 1);
  assert.equal(result.stdout, '');
  const report = await readJSON(join(output, 'handoff.json'));
  assert.deepEqual(JSON.parse(result.stderr), report);
  const [canvas] = report.shots;
  const [pair] = report.comparisons;
  assert.equal(canvas.measured, false);
  assert.equal(pair.measured, false);
  assert.match(pair.unmeasuredReason, /after its box was restored/);
  assert.equal(pair.unmeasuredReason, canvas.unmeasuredReason);
  assert.equal(pair.exact, undefined);
  assert.equal(pair.diff, undefined);
});

test('handoff refuses an empty still comparison rectangle', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.css', source =>
    source + '\n.fixture-scene [data-scene-still] { width: 0; height: 0; }');
  const output = join(await temporary(t), 'zero-area');
  const result = await run(['handoff', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--progress', '0.5']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /zero area/);
  assert.equal(result.stdout, '');
});

test('checks measures WebGL loss, motion preferences, PageDown and layout shifts inside a host', async t => {
  if (!await browserAvailable(t)) return;
  const output = join(await temporary(t), 'checks');
  const report = success(await run(['checks', '--bundle', fixture, '--host', hostFixture, '--output', output,
    ...twoViewports]));
  assert.deepEqual(report, await readJSON(join(output, 'checks.json')));
  assert.deepEqual(await readdir(output), ['checks.json', 'index.html']);
  assert.deepEqual(report.checks.map(check => check.viewport), ['1440x900', '390x844']);
  for (const { contextLoss, motionPreferenceChange, keyboardPageStep, layoutShift } of report.checks) {
    assert.deepEqual(contextLoss, {
      settled: true, measured: true, contextLossEvent: 'dispatched', motionBeforeLoss: true,
      progressAtLoss: contextLoss.progressAtLoss, defaultPrevented: true, motion: false, stillOpacity: 1, pageErrors: [],
    });
    assert.ok(Math.abs(contextLoss.progressAtLoss - 0.5) < 0.01);
    assert.equal(motionPreferenceChange.settled, true);
    assert.equal(motionPreferenceChange.measured, true);
    assert.equal(motionPreferenceChange.motionBeforeSwitch, true);
    assert.equal(motionPreferenceChange.motion, false);
    assert.equal(motionPreferenceChange.stillOpacity, 1);
    assert.ok(motionPreferenceChange.scrollHeightBefore > 0);
    assert.equal(motionPreferenceChange.scrollHeightBefore, motionPreferenceChange.scrollHeightAfterTwoFrames);
    assert.equal(motionPreferenceChange.scrollHeightBefore, motionPreferenceChange.scrollHeightAfter);
    assert.equal(keyboardPageStep.settled, true);
    assert.equal(keyboardPageStep.measured, true);
    assert.equal(keyboardPageStep.scrollYBefore, 0);
    assert.equal(keyboardPageStep.progressBefore, 0);
    assert.equal(keyboardPageStep.scrollChange, keyboardPageStep.scrollY);
    assert.ok(keyboardPageStep.scrollChange > 0);
    assert.ok(keyboardPageStep.progress > 0 && keyboardPageStep.progress < 1);
    assert.deepEqual(layoutShift, { settled: true, value: 0, total: 0 });
  }
});

test('checks records a buffered layout shift from inside the scene', async t => {
  if (!await browserAvailable(t)) return;
  const output = join(await temporary(t), 'checks-shift');
  const bundle = await editedBundle(t, 'scene.js', source => source +
    "\nsetTimeout(() => { root.querySelector('.fixture-stage').style.paddingTop = '100px'; }, 160);");
  const report = success(await run(['checks', '--bundle', bundle, '--output', output, '--viewport', '240x180']));
  const { value, total } = report.checks[0].layoutShift;
  assert.ok(value > 0);
  assert.ok(total >= value);
});

test('settling uses two pose frames and ignores animation outside the root crop', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.js', `
    const root = document.querySelector('[data-scene]');
    root.dataset.sceneMotion = '';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.style.background = 'lime';
    }));
  `);
  const directory = await temporary(t);
  const host = join(directory, 'host.html');
  await writeFile(host, `<!doctype html><style>
    body { margin: 0; } .fixture-scene { width: 180px; }
    aside { position: fixed; right: 0; top: 0; width: 40px; height: 40px; }
  </style><div data-scene-slot></div><aside></aside><script>
    let frame = 0;
    function tick() {
      document.querySelector('aside').style.background = 'rgb(255, ' + frame++ % 255 + ', 0)';
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  </script>`);
  const output = join(directory, 'render');
  const report = success(await run(['render', '--bundle', bundle, '--host', host, '--output', output,
    '--viewport', '240x180', '--states', 'top', '--runs', '1']));
  const [shot] = report.shots;
  assert.equal(shot.settled, true);
  const image = PNG.sync.read(await readFile(join(output, shot.png)));
  assert.deepEqual([...image.data.subarray(0, 4)], [0, 255, 0, 255]);
});

test('still settles with positive partial opacity and refuses computed hiding', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const modes = [
    ['partial', 'opacity: .5', true, .5],
    ['display', 'display: none', false, 1],
    ['content', 'content-visibility: hidden', false, 1],
    ['opacity', 'opacity: 0', false, 0],
  ];
  for (const [label, style, settled, opacity] of modes) {
    const bundle = await editedBundle(t, 'scene.html', source =>
      source.replace('data-scene-still', 'data-scene-still style="' + style + '"'));
    const report = success(await run(['render', '--bundle', bundle, '--output', join(directory, label),
      '--viewport', '240x180', '--states', 'top', '--runs', '1', '--no-javascript']));
    assert.equal(report.shots[0].settled, settled);
    assert.equal(report.shots[0].stillOpacity, opacity);
  }
});

test('handoff reports and fails two uniform crops, even when their colours differ', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.html', source => source.replace(
    /<svg[\s\S]*?<\/svg>/, '<div data-scene-still style="background: lime"></div>',
  ));
  const output = join(await temporary(t), 'uniform');
  await writeFile(join(bundle, 'scene.js'), `
    const root = document.querySelector('[data-scene]');
    const gl = root.querySelector('[data-scene-canvas]').getContext('webgl2');
    gl.clearColor(1, 244 / 255, 218 / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    root.dataset.sceneMotion = '';
  `);
  const result = await run(['handoff', '--bundle', bundle, '--output', output,
    '--viewport', '240x180', '--progress', '0.5']);
  assert.equal(result.code, 1);
  assert.equal(result.stdout, '');
  const report = await readJSON(join(output, 'handoff.json'));
  assert.deepEqual(JSON.parse(result.stderr), report);
  const [pair] = report.comparisons;
  assert.match(pair.error, /single uniform colour/);
  assert.deepEqual(pair.canvasUniformColour, [255, 244, 218, 255]);
  assert.deepEqual(pair.stillUniformColour, [0, 255, 0, 255]);
});

test('host scroller seeks the scene and detects visible canvas and still beyond the root', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.css', source => source + `
    .fixture-scene [data-scene-canvas], .fixture-scene [data-scene-still] {
      transform: translateY(-115px);
    }
  `);
  const directory = await temporary(t);
  const host = join(directory, 'scroller.html');
  await writeFile(host, `<!doctype html><style>
    body { margin: 0; }
    main { height: 100vh; overflow-y: auto; }
    header { height: 60px; }
    footer { height: 100vh; }
  </style><main><header data-scene-keep-clear>Heading</header>
  <div data-scene-slot></div><template><p>Unrelated content.</p></template>
  <noscript><p>Unrelated fallback.</p></noscript><footer></footer></main>`);
  for (const [mode, flags] of [['motion', []], ['still', ['--no-javascript']]]) {
    const report = success(await run(['render', '--bundle', bundle, '--host', host,
      '--output', join(directory, mode), '--viewport', '240x180', '--states', 'top,end', '--runs', '1', ...flags]));
    const [top, end] = report.shots;
    assert.equal(top.rootRect.y, 60);
    assert.equal(top.keepClearRects[0].height, 60);
    assert.equal(top.overlapsKeepClear, true);
    assert.equal(end.scrollY, 241);
    assert.equal(end.progress, 1);
  }
});

test('checks leaves context loss and preference switch unmeasured when motion never starts', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.js', `
    document.querySelector('canvas').getContext('webgl2');
    requestAnimationFrame(() => scrollTo(0, 30));
    addEventListener('keydown', event => { if (event.key === 'PageDown') event.preventDefault(); });
  `);
  const output = join(await temporary(t), 'unstarted');
  const report = success(await run(['checks', '--bundle', bundle, '--output', output, '--viewport', '240x180']));
  const { contextLoss, motionPreferenceChange, keyboardPageStep } = report.checks[0];
  assert.equal(contextLoss.measured, false);
  assert.equal(contextLoss.motionBeforeLoss, false);
  assert.equal(contextLoss.contextLossEvent, 'not measured');
  assert.equal(contextLoss.progressAtLoss, null);
  assert.equal(motionPreferenceChange.measured, false);
  assert.equal(motionPreferenceChange.motionBeforeSwitch, false);
  assert.equal(motionPreferenceChange.scrollHeightAfterTwoFrames, null);
  assert.equal(motionPreferenceChange.scrollHeightAfter, null);
  assert.equal(keyboardPageStep.scrollYBefore, 0);
  assert.equal(keyboardPageStep.scrollChange, 0);
  assert.equal(keyboardPageStep.progress, keyboardPageStep.progressBefore);
});

test('checks uses an existing context and reports height changes in a nested scroller', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'host.html');
  await writeFile(host, `<!doctype html><style>
    body { margin: 0; height: 100vh; overflow: clip; }
    main { height: 100vh; overflow: auto; }
    footer { height: 100vh; }
  </style><main><div data-scene-slot></div><footer></footer></main>`);
  for (const [mode, setup] of [
    ['without-context', ''],
    ['with-context', "root.querySelector('canvas').getContext('webgl2');"],
  ]) {
    const bundle = await editedBundle(t, 'scene.js', `
      const root = document.querySelector('[data-scene]');
      ${setup}
      root.dataset.sceneMotion = '';
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
        requestAnimationFrame(() => requestAnimationFrame(() => { root.style.height = '500px'; }));
        setTimeout(() => { root.style.height = '600px'; }, 250);
        root.removeAttribute('data-scene-motion');
      });
    `);
    const report = success(await run(['checks', '--bundle', bundle, '--host', host,
      '--output', join(directory, mode), '--viewport', '240x180']));
    const { contextLoss, motionPreferenceChange, keyboardPageStep } = report.checks[0];
    assert.equal(contextLoss.motionBeforeLoss, true);
    assert.equal(contextLoss.contextLossEvent, setup ? 'dispatched' : 'unavailable');
    assert.equal(contextLoss.measured, Boolean(setup));
    assert.equal(contextLoss.defaultPrevented, setup ? false : null);
    assert.equal(motionPreferenceChange.scrollHeightBefore, 540);
    assert.equal(motionPreferenceChange.scrollHeightAfterTwoFrames, 680);
    assert.equal(motionPreferenceChange.scrollHeightAfter, 780);
    assert.ok(keyboardPageStep.scrollChange > 0);
  }
});

test('checks counts a layout shift whose only source is outside the root', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = await editedBundle(t, 'scene.css', source => source + `
    .fixture-scene { height: 60px; overflow: clip; }
    .fixture-scene .fixture-stage { height: 60px; position: relative; }
  `);
  const directory = await temporary(t);
  const host = join(directory, 'host.html');
  await writeFile(host, `<!doctype html><style>body { margin: 0; } footer { height: 60px; }</style>
    <div data-scene-slot></div><footer>Outside the scene</footer>
    <script>setTimeout(() => { document.querySelector('[data-scene]').style.height = '110px'; }, 150);</script>`);
  const report = success(await run(['checks', '--bundle', bundle, '--host', host,
    '--output', join(directory, 'checks'), '--viewport', '240x180']));
  const { value, total } = report.checks[0].layoutShift;
  assert.equal(value, 0);
  assert.ok(total > 0);
  const { keyboardPageStep } = report.checks[0];
  assert.equal(keyboardPageStep.progressBefore, 1);
  assert.equal(keyboardPageStep.scrollChange, 0);
  assert.equal(keyboardPageStep.progress, 1);
});

const copyBundle = fileURLToPath(new URL('../fixtures/copy-slot', import.meta.url));
const clearCopyHost = fileURLToPath(new URL('../fixtures/copy-slot-host.html', import.meta.url));
const overlapCopyHost = fileURLToPath(new URL('../fixtures/copy-slot-overlap.html', import.meta.url));
const copyShotArgs = ['--viewport', '240x180', '--states', 'top', '--runs', '1'];
const zeroCopyCounts = { exact: 0, colour: 0, aa: 0, below: 0 };
const drawn = counts => counts && counts.colour + counts.aa;

test('validate accepts the copy-slot fixture', async () => {
  assert.equal(success(await run(['validate', '--bundle', copyBundle])).valid, true);
});

test('render and checks move the page copy into the stage in order', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'copy.html');
  const children = 'Before<!-- retained --><h1 id="heading">Blue stage</h1>\n' +
    '<p>About <em>the scene</em></p><a href="#details">Read details</a>';
  await writeFile(host, `<!doctype html><div data-scene-slot>${children}</div><footer id="details"></footer>`);
  for (const [command, flags] of [['render', copyShotArgs], ['checks', ['--viewport', '240x180']]]) {
    const output = join(directory, command);
    const result = success(await run([command, '--bundle', copyBundle, '--host', host, '--output', output, ...flags]));
    const html = await readFile(join(output, 'index.html'), 'utf8');
    assert.ok(html.includes(`<div data-scene-copy="">${children}</div>`));
    assert.doesNotMatch(html, /data-scene-slot/);
    if (command === 'render') assert.equal(result.shots[0].copyFilled, true);
  }
});

test('handoff fills the copy slot from the host', async t => {
  if (!await browserAvailable(t)) return;
  const output = join(await temporary(t), 'handoff');
  const result = success(await run(['handoff', '--bundle', copyBundle, '--host', clearCopyHost,
    '--output', output, '--viewport', '240x180', '--progress', '0.5']));
  assert.match(await readFile(join(output, 'index.html'), 'utf8'),
    /<div data-scene-copy="">\s*<h1 data-scene-keep-clear="">Blue stage<\/h1>/);
  assert.equal(result.hostSource, clearCopyHost);
  assert.equal(result.shots.length, 2);
  assert.ok(result.shots.every(shot => shot.copyFilled && shot.settled));
  assert.deepEqual(result.comparisons.map(pair => pair.exact), [0]);
});

test('both host commands refuse page copy when the bundle has no slot', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'copy.html');
  const output = join(directory, 'unused');
  for (const children of ['Text only', '<p>Page copy</p>']) {
    await writeFile(host, `<!doctype html><div data-scene-slot>${children}</div>`);
    for (const command of ['render', 'checks']) {
      const result = await run([command, '--bundle', fixture, '--host', host, '--output', output]);
      assert.equal(result.code, 1);
      assert.match(result.stderr, /copy in \[data-scene-slot\].*no \[data-scene-copy\]/);
    }
  }
  assert.deepEqual(await readdir(directory), ['copy.html']);
});

test('a host slot moves comments and whitespace and records copyFilled false', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'empty.html');
  const children = ' \n\t<!-- keep this comment -->\n ';
  await writeFile(host, `<!doctype html><div data-scene-slot>${children}</div>`);
  for (const [bundle, name] of [[copyBundle, 'copy'], [fixture, 'legacy']]) {
    const output = join(directory, name);
    const { shots: [shot] } = success(await run(['render', '--bundle', bundle, '--host', host,
      '--output', output, ...copyShotArgs, '--no-javascript']));
    const html = await readFile(join(output, 'index.html'), 'utf8');
    if (bundle === copyBundle) {
      assert.equal(shot.copyFilled, false);
      assert.deepEqual(shot.drawnUnderCopy, []);
      assert.ok(html.includes(`<div data-scene-copy="">${children}</div>`));
    } else {
      assert.equal(Object.hasOwn(shot, 'copyFilled'), false);
      assert.equal(Object.hasOwn(shot, 'drawnUnderCopy'), false);
    }
  }
});

for (const [host, placement] of [[clearCopyHost, 'clear'], [overlapCopyHost, 'overlap']]) {
  test('host shots measure each visible layer with ' + placement + ' copy placement', async t => {
    if (!await browserAvailable(t)) return;
    const directory = await temporary(t);
    for (const [mode, flags] of [['canvas', []], ['still', ['--no-javascript']]]) {
      const output = join(directory, placement + '-' + mode);
      const report = success(await run(['render', '--bundle', copyBundle, '--host', host,
        '--output', output, ...copyShotArgs, ...flags]));
      const [shot] = report.shots;
      assert.deepEqual(report, await readJSON(join(output, 'shots.json')));
      assert.deepEqual(shot, await readJSON(join(output, shot.json)));
      assert.equal(shot.copyFilled, true);
      assert.equal(shot.settled, true);
      assert.deepEqual(shot.keepClearRects, []);
      assert.equal(shot.drawnUnderCopy.length, 3);
      assert.equal(shot.overlapsKeepClear, placement === 'overlap');
      assert.equal(shot.drawnUnderCopy[0].rect.x, 80);
      assert.equal(shot.drawnUnderCopy[0].rect.y, placement === 'clear' ? 132 : 62);
      assert.ok(shot.drawnUnderCopy.every(({ rect }, index, entries) =>
        rect.width === 80 && (!index || rect.y > entries[index - 1].rect.y)));
      assert.ok(shot.drawnUnderCopy.every(entry => entry[mode === 'canvas' ? 'still' : 'canvas'] === null));
      for (const entry of shot.drawnUnderCopy) {
        if (placement === 'clear') assert.deepEqual(entry[mode], zeroCopyCounts);
        else assert.ok(drawn(entry[mode]) > 0);
      }
    }
  });
}

test('copy clearance clips viewport rectangles and measures the two layers separately', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const bundle = join(directory, 'bundle');
  await cp(copyBundle, bundle, { recursive: true });
  const css = join(bundle, 'scene.css');
  await writeFile(css, (await readFile(css, 'utf8')) + `
    .copy-scene[data-scene-motion] [data-scene-still] { opacity: 1; transform: translateY(70px); }
    .copy-scene [data-scene-still] [fill] { visibility: visible; }
  `);
  const host = join(directory, 'host.html');
  await writeFile(host, `<!doctype html>
    <style>
      body { margin: 0; }
      h1, p, a { position: fixed; margin: 0; width: 20px; height: 10px; }
      h1 { left: -5.25px; top: -4.5px; }
      p { left: 80px; top: 65px; }
      a { left: 80px; top: 140px; }
    </style>
    <div data-scene-slot>
      <h1 data-scene-keep-clear>Heading</h1>
      <p data-scene-keep-clear>Canvas</p>
      <a data-scene-keep-clear href="#details">Still</a>
    </div><footer id="details"></footer>`);
  const { shots: [shot] } = success(await run(['render', '--bundle', bundle, '--host', host,
    '--output', join(directory, 'render'), ...copyShotArgs]));
  assert.equal(shot.settled, true);
  const [clipped, canvasOnly, stillOnly] = shot.drawnUnderCopy;
  assert.deepEqual(clipped, { rect: { x: 0, y: 0, width: 14.75, height: 5.5 }, canvas: zeroCopyCounts, still: zeroCopyCounts });
  assert.ok(drawn(canvasOnly.canvas) > 0);
  assert.deepEqual(canvasOnly.still, zeroCopyCounts);
  assert.deepEqual(stillOnly.canvas, zeroCopyCounts);
  assert.ok(drawn(stillOnly.still) > 0);
});

test('copy clearance finds the same mark on both layers at handoff', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'host.html');
  await writeFile(host, (await readFile(clearCopyHost, 'utf8')).replace('</style>', `
    body { --fixture-copy-top: calc(50% - 28px); }
    .copy-scene[data-scene-motion] [data-scene-still] { opacity: 1 !important; }
    </style>`));
  const { shots: [shot] } = success(await run(['render', '--bundle', copyBundle, '--host', host,
    '--output', join(directory, 'render'), ...copyShotArgs]));
  assert.equal(shot.settled, true);
  assert.equal(shot.overlapsKeepClear, true);
  for (const { canvas, still } of shot.drawnUnderCopy) {
    assert.ok(drawn(canvas) > 0);
    assert.ok(drawn(still) > 0);
    assert.deepEqual(canvas, still);
  }
});

test('copy clearance stays the same with visibility transitions on both layers', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'host.html');
  const clearHost = await readFile(clearCopyHost, 'utf8');
  const separatedLayers = `
    .copy-scene[data-scene-motion] [data-scene-still] { opacity: 1 !important; transform: translateY(70px); }
  `;
  const transitions = `
    .copy-scene *, .copy-scene { transition: visibility 1s; transition-delay: 1s; }
  `;
  const visibilityProbe = `<script>
    const root = document.querySelector('[data-scene]');
    const nodes = [root, ...root.querySelectorAll('*')];
    new MutationObserver(() => {
      if (nodes.some(node => node.style.visibility === 'hidden') &&
          nodes.some(node => getComputedStyle(node).transitionProperty !== 'none')) {
        console.error('Visibility changed while scene transitions were enabled.');
      }
    }).observe(root, { attributes: true, attributeFilter: ['style'], subtree: true });
  </script>`;
  async function capture(name, styles, script = '') {
    await writeFile(host, clearHost.replace('</style>', separatedLayers + styles + '</style>')
      .replace('</body>', script + '</body>'));
    const { shots: [shot] } = success(await run(['render', '--bundle', copyBundle, '--host', host,
      '--output', join(directory, name), ...copyShotArgs]));
    assert.equal(shot.settled, true);
    return shot;
  }
  const reference = await capture('plain', '');
  const transitioned = await capture('transition', transitions, visibilityProbe);
  assert.deepEqual(transitioned.consoleErrors, [], 'scene transitions remained active while hiding a layer');
  assert.deepEqual(transitioned.drawnUnderCopy, reference.drawnUnderCopy, 'visibility transition altered layer counts');
  const { canvas, still } = transitioned.drawnUnderCopy[0];
  assert.deepEqual(canvas, zeroCopyCounts);
  assert.ok(drawn(still) > 0);
});

test('copy clearance measures a visible canvas with no motion marker', async t => {
  if (!await browserAvailable(t)) return;
  const directory = await temporary(t);
  const host = join(directory, 'host.html');
  await writeFile(host, (await readFile(overlapCopyHost, 'utf8')).replace('</style>', `
    .copy-scene [data-scene-canvas] { opacity: 1 !important; background: blue; }
    </style>`));
  const { shots: [shot] } = success(await run(['render', '--bundle', copyBundle, '--host', host,
    '--output', join(directory, 'render'), ...copyShotArgs, '--no-javascript']));
  assert.equal(shot.motion, false);
  assert.ok(drawn(shot.drawnUnderCopy[0].canvas) > 0);
});

async function renderCopyCase(t, { bundle = copyBundle, host }) {
  const directory = await temporary(t);
  const page = join(directory, 'host.html');
  await writeFile(page, host);
  const output = join(directory, 'render');
  const { shots: [shot] } = success(await run(['render', '--bundle', bundle, '--host', page,
    '--output', output, ...copyShotArgs]));
  assert.deepEqual(shot.pageErrors, []);
  return shot;
}

test('round 2: copy clearance sees a visible still child under a hidden root', async t => {
  if (!await browserAvailable(t)) return;
  const host = (await readFile(overlapCopyHost, 'utf8')).replace('</style>', `
    [data-scene] [data-scene-still] { visibility: hidden; opacity: 1 !important; }
    [data-scene] [data-scene-still] [fill] { visibility: visible; }
    [data-scene] [data-scene-canvas] { opacity: 0 !important; }
    </style>`);
  const shot = await renderCopyCase(t, { host });
  assert.equal(shot.settled, true);
  assert.equal(shot.drawnUnderCopy[0].canvas, null);
  assert.ok(shot.drawnUnderCopy[0].still && drawn(shot.drawnUnderCopy[0].still) > 0);
  assert.equal(shot.overlapsKeepClear, true);
});

test('round 2: copy clearance keeps the finished forwards animation pose', async t => {
  if (!await browserAvailable(t)) return;
  const host = (await readFile(overlapCopyHost, 'utf8')).replace('</style>', `
    @keyframes move-under-copy { to { transform: translateY(0); } }
    .copy-scene[data-scene-motion] [data-scene-still] {
      opacity: 1 !important;
      transform: translateY(70px);
      animation: move-under-copy 1ms forwards;
    }
    </style>`);
  const shot = await renderCopyCase(t, { host });
  assert.equal(shot.settled, true);
  assert.equal(shot.stillOpacity, 1);
  const { canvas, still } = shot.drawnUnderCopy[0];
  assert.ok(drawn(still) > 0);
  assert.deepEqual(still, canvas);
});

test('round 2: copy clearance hides a layer whose paused animation sets visibility', async t => {
  if (!await browserAvailable(t)) return;
  const host = (await readFile(overlapCopyHost, 'utf8')).replace('</style>', `
    @keyframes show-still { to { visibility: visible; opacity: 1; } }
    .copy-scene[data-scene-motion] [data-scene-still] {
      visibility: hidden;
      animation: show-still 1ms forwards;
    }
    </style>`).replace('</body>', `
    <script>
      const layer = document.querySelector('[data-scene-still]');
      let observed = false;
      new MutationObserver(() => {
        if (observed || layer.style.visibility !== 'hidden') return;
        observed = true;
        const style = getComputedStyle(layer);
        if (style.animationName !== 'show-still' || style.animationPlayState !== 'paused' ||
            style.visibility !== 'hidden' || style.opacity !== '0') {
          console.error('Animated layer did not hide while its animation was paused.');
        }
      }).observe(layer, { attributes: true, attributeFilter: ['style'] });
    </script></body>`);
  const shot = await renderCopyCase(t, { host });
  assert.equal(shot.settled, true);
  assert.deepEqual(shot.consoleErrors, []);
  const { canvas, still } = shot.drawnUnderCopy[0];
  assert.ok(drawn(canvas) > 0);
  assert.deepEqual(still, canvas);
});

test('round 2: copy clearance samples only the outer shadow extension where it meets the mark', async t => {
  if (!await browserAvailable(t)) return;
  const host = `<!doctype html>
    <style>
      body { margin: 0; }
      h1 { position: fixed; left: 172px; top: 70px; width: 20px; height: 10px; margin: 0;
        box-shadow: inset -40px 0 10px 5px black, -8px 0 4px 6px rgb(0, 0, 0), 65px 16px white;
      }
    </style>
    <div data-scene-slot><h1 data-scene-keep-clear>Copy</h1></div>`;
  const shot = await renderCopyCase(t, { host });
  const [entry] = shot.drawnUnderCopy;
  assert.ok(drawn(entry.canvas) > 0);
  assert.deepEqual(entry.rect, { x: 152, y: 58, width: 88, height: 38 });
  assert.equal(shot.overlapsKeepClear, true);
});

test('round 2: copy clearance records null for a keep-clear rectangle outside the viewport', async t => {
  if (!await browserAvailable(t)) return;
  const host = `<!doctype html>
    <style>
      h1 { position: fixed; left: 250px; top: 70px; width: 20px; height: 10px; margin: 0; }
      [hidden] { box-shadow: 0 0 10px 10px black; }
      .copy-scene[data-scene-motion] [data-scene-still] { opacity: 1 !important; }
    </style>
    <div data-scene-slot><h1 data-scene-keep-clear>Copy</h1><p data-scene-keep-clear hidden>Hidden</p></div>`;
  const shot = await renderCopyCase(t, { host });
  assert.equal(shot.canvasOpacity, 1);
  assert.equal(shot.stillOpacity, 1);
  assert.deepEqual(shot.drawnUnderCopy, [
    { rect: { x: 240, y: 70, width: 0, height: 10 }, canvas: null, still: null },
    { rect: { x: 0, y: 0, width: 0, height: 0 }, canvas: null, still: null },
  ]);
  assert.equal(shot.overlapsKeepClear, false);
});

test('round 2: copy clearance measures a default WebGL2 buffer painted once', async t => {
  if (!await browserAvailable(t)) return;
  const bundle = join(await temporary(t), 'bundle');
  await cp(copyBundle, bundle, { recursive: true });
  const js = join(bundle, 'scene.js');
  await writeFile(js, (await readFile(js, 'utf8')).replace(
    "getContext('webgl2', { preserveDrawingBuffer: true })", "getContext('webgl2')"));
  const shot = await renderCopyCase(t, { bundle, host: await readFile(overlapCopyHost, 'utf8') });
  assert.equal(shot.settled, true);
  assert.equal(shot.motion, true);
  assert.ok(drawn(shot.drawnUnderCopy[0].canvas) > 0);
  assert.equal(shot.overlapsKeepClear, true);
});
