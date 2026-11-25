import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, lstat, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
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
