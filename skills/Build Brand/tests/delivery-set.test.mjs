import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { boardOperator, looksAnswers } from './select-fixtures.mjs';

const plugin = fileURLToPath(new URL('../../../', import.meta.url));
const skill = 'skills/Build Brand';
const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
const { sets } = readJSON(join(plugin, 'system/deliverables.json'));
const programSet = sets.find(set => set.name === 'build-brand');
const fontSet = sets.find(set => set.name === 'build-brand-fonts');
const installed = join(plugin, skill, 'parts/fonts');
const contains = (directory, path) => {
  const part = relative(directory, path);
  return !isAbsolute(part) && part !== '..' && !part.startsWith('..' + sep);
};

test('delivery registry and transitive relative imports describe a self-contained program set', () => {
  assert.equal(programSet?.source.kind, 'paths');
  assert.deepEqual(fontSet?.source, { kind: 'release-tar', manifest: skill + '/parts/parts.json', field: 'fontPack' });
  const paths = programSet.source.paths.map(path => join(plugin, path));
  const realPaths = paths.map(path => realpathSync(path));
  const seen = new Set();
  // Match static imports and re-exports, side-effect imports, and literal
  // import() and require() calls. These modules use literal relative paths.
  const references = /\b(?:(?:import\s+(?:[^'";]*?\bfrom\s*)?|export\s+(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?)\s+from\s*)|(?:import|require)\s*\(\s*)(['"])(\.{1,2}\/[^'"\r\n]+)\1/g;
  function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    assert.ok(paths.some(path => contains(path, file)), `${file} is outside the delivered paths`);
    assert.ok(existsSync(file) && statSync(file).isFile(), `${file} does not resolve to a file`);
    assert.ok(realPaths.some(path => contains(path, realpathSync(file))), `${file} resolves outside the delivered paths`);
    for (const match of readFileSync(file, 'utf8').matchAll(references)) {
      const target = match[0].startsWith('require')
        ? createRequire(file).resolve(match[2])
        : fileURLToPath(new URL(match[2], pathToFileURL(file)));
      visit(target);
    }
  }
  const scripts = join(plugin, skill, 'scripts');
  const entries = readdirSync(scripts, { recursive: true }).filter(name => name.endsWith('.mjs'));
  assert.ok(entries.length);
  for (const entry of entries) visit(join(scripts, entry));
  // A .js file loads as the plugin loads it only where its nearest
  // package.json, which sets its module type, travels with the set.
  for (const file of [...seen].filter(file => file.endsWith('.js'))) {
    for (let dir = dirname(file); contains(plugin, dir) && dir !== resolve(plugin); dir = dirname(dir)) {
      const manifest = join(dir, 'package.json');
      if (!existsSync(manifest)) continue;
      assert.ok(paths.some(path => contains(path, manifest)), `${relative(plugin, manifest)} sets the module type of ${relative(plugin, file)} and is not in the set`);
      break;
    }
  }
  assert.ok(seen.has(join(plugin, 'tools/lib/user-config.js')), 'the transitive consent import was followed');
  assert.ok(seen.has(join(plugin, 'tools/Form/engine/boards-lib.js')), 'the transitive Form import was followed');
});

test('the delivered sets alone check looks and Round 1, assemble and lock', {
  skip: !existsSync(installed) && 'Build Brand font pack is absent from the suite copy'
}, t => {
  const temp = prefix => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
  };
  const delivered = temp('brand-program-set-'), fontSource = temp('brand-font-set-'), root = temp('brand-owning-root-');
  for (const path of programSet.source.paths) {
    const source = join(plugin, path);
    cpSync(source, join(delivered, path), {
      recursive: true,
      filter: candidate => !contains(installed, candidate)
    });
  }
  cpSync(installed, fontSource, { recursive: true });
  const workingSkill = join(delivered, skill), work = join(root, 'work/brand');
  mkdirSync(work, { recursive: true });
  const config = join(root, 'isolated-profile');
  const env = { ...process.env, HOME: config, USERPROFILE: config, XDG_CONFIG_HOME: config, APPDATA: config, LOCALAPPDATA: config, WISER_ALLOW_INSTALL: '' };
  const run = (script, ...args) => {
    const child = spawnSync(process.execPath, [join(workingSkill, 'scripts', script), ...args], {
      cwd: workingSkill, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024
    });
    assert.ifError(child.error);
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
  };
  const fontDirectory = join(workingSkill, 'parts/fonts');
  assert.equal(existsSync(fontDirectory), false);
  const library = readJSON(join(delivered, fontSet.source.manifest));
  // Both checks can assemble any primary face while screening candidates.
  const families = [...new Set(library.pairings.flatMap(({ type }) => [type.heading.family, type.body.family]))];
  const fonts = run('fonts.mjs', 'check', '--install', '--from', fontSource, ...families.flatMap(family => ['--family', family]));
  assert.equal(fonts.installed, true);
  assert.deepEqual(fonts.families, families);
  assert.equal(existsSync(config), false, 'family install writes no consent');

  const fixture = boardOperator();
  const save = (name, value) => {
    const file = join(work, name);
    writeFileSync(file, JSON.stringify(value));
    return file;
  };
  const looks = run('select.mjs', 'looks', '--check', '--answers', save('looks.json', looksAnswers(fixture)));
  assert.ok(looks.options.length);
  const looksPicked = looks.options.slice(0, 2).map(option => option.value);
  const selection = join(work, 'selection.json');
  const round = run('select.mjs', 'round1', '--check', '--answers',
    save('round1.json', { ...fixture, looks: looksPicked, looksShown: looks.options }), '--output', selection);
  assert.ok(round.checks.attempts && round.selection.boards.length);
  const spec = join(work, 'board.json');
  run('assemble.mjs', '--selection', selection, '--output', spec);
  const bytes = readFileSync(spec), board = JSON.parse(bytes).boards[0];
  // A spec names the delivered copy's fonts, so it is valid only while that copy is.
  assert.ok(Object.values(board.type).every(face => face.files.every(({ path }) => contains(delivered, realpathSync(path)))));
  const answers = save('lock-answers.json', {
    name: fixture.name, sentence: fixture.sentence, words: fixture.words, taps: fixture.taps, type: 'personal',
    readBack: { text: 'Engineered and strong.', confirmed: true }, looks: looksPicked, rounds: [], assets: [],
    answerNumbers: { file: '2026-11-25 design answers.md', looks: ['L1', 'L1'], rounds: [], board: 'C1' },
    unavailable: { photoRules: 'the board states no picture rule' },
    lock: { confirmed: true, contactSheetPassed: true, board: board.number, question: 'K1', specSha256: createHash('sha256').update(bytes).digest('hex') }
  });
  const result = run('lock.mjs', '--spec', spec, '--answers', answers, '--root', root, '--design', join(root, 'design.md'), '--work', work);
  assert.equal(result.state, 'complete');
  rmSync(delivered, { recursive: true });
  rmSync(fontSource, { recursive: true });
  for (const { path } of result.files) {
    assert.ok(contains(root, realpathSync(path)));
    const content = readFileSync(path);
    for (const directory of [delivered, fontSource]) assert.ok(!content.includes(directory), `${path} refers to ${directory}`);
  }
  const css = readFileSync(join(work, 'typography.css'), 'utf8');
  const urls = [...css.matchAll(/url\(("[^"]+")\)/g)];
  assert.ok(urls.length);
  for (const [, url] of urls) {
    const font = realpathSync(resolve(work, decodeURIComponent(JSON.parse(url))));
    assert.ok(contains(root, font));
  }
});
