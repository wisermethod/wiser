import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defaultGatewayHome, wiserUserConfigDir } from '../../../../gateway/src/paths.js';
import { COST_TABLE, EMPTY_ENV, SCORING_PROMPT, seededOrder, parseStream, typedCandidates } from '../trial.mjs';

const trialPath = fileURLToPath(new URL('../trial.mjs', import.meta.url));
const pluginRoot = fileURLToPath(new URL('../../../..', import.meta.url));
const stubPath = fileURLToPath(new URL('./fixtures/trial/gateway-stub.js', import.meta.url));
const hostPath = fileURLToPath(new URL('./fixtures/trial/host.mjs', import.meta.url));
const FAKE_KEY = 'wk_7f3a9c2e1b84d056';
const ASK_READ = 'Write the alpha note.';
const ASK_BASH = 'Write the beta note.';
const ASK_SKILL = 'Write the gamma note.';
const ASK_NONE = 'Answer none of the candidates.';

chmodSync(hostPath, 0o755);

function envFor(home, extra = {}) {
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  for (const key of ['WISER_TRIAL_HOST', 'STUB_LOCK_STATUS', 'TRIAL_SENTINEL', 'TRIAL_CAPTURE_DIR', 'TRIAL_SCORE_STATE', 'TRIAL_SCORE_FAILS', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_PID', 'LAUNCHER_FOO']) {
    delete env[key];
  }
  return { ...env, ...extra };
}

function runCli(args, home, extra = {}) {
  const run = spawnSync(process.execPath, [trialPath, ...args], {
    encoding: 'utf8',
    env: envFor(home, extra),
    timeout: 180000,
  });
  assert.equal(String(run.stdout).includes(FAKE_KEY), false, 'stdout contains the key');
  assert.equal(String(run.stderr).includes(FAKE_KEY), false, 'stderr contains the key');
  return run;
}

function secretHits(dir) {
  const hits = [];
  if (!dir || !existsSync(dir)) return hits;
  const stack = [dir];
  const needle = Buffer.from(FAKE_KEY);
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try { entries = readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const ent of entries) {
      const abs = join(cur, ent.name);
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) stack.push(abs);
      else if (ent.isFile()) {
        try {
          if (readFileSync(abs).includes(needle)) hits.push(abs);
        } catch { /* unreadable */ }
      }
    }
  }
  return hits;
}

function world() {
  const home = mkdtempSync(join(tmpdir(), 'wiser-trial-home-'));
  const cfg = wiserUserConfigDir(process.platform, process.env, home);
  mkdirSync(cfg, { recursive: true, mode: 0o700 });
  const key = join(cfg, 'auth-provider.env');
  writeFileSync(key, `WISER_AUTH_PROVIDER_KEY=\nWISER_USER_ID=\nWISER_CLASSIFIER_KEY=${FAKE_KEY}\n`, { mode: 0o600 });
  const parent = mkdtempSync(join(tmpdir(), 'wiser-trial-parent-'));
  const work = join(parent, 'work');
  mkdirSync(work);
  mkdirSync(defaultGatewayHome(home), { recursive: true });
  return { home, key, parent, work, cfg };
}

function classifierAt(dir) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.mjs'), 'export function createClassifier() { return {}; }\n');
  return dir;
}

function syntheticTree(dir) {
  mkdirSync(join(dir, '.claude-plugin'), { recursive: true });
  writeFileSync(join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'wiser' }));
  mkdirSync(join(dir, 'gateway'), { recursive: true });
  cpSync(stubPath, join(dir, 'gateway', 'server.js'));
  mkdirSync(join(dir, 'skills', 'Alpha'), { recursive: true });
  writeFileSync(join(dir, 'skills', 'AGENTS.md'), '# Skills\n');
  writeFileSync(join(dir, 'skills', 'Alpha', 'SKILL.md'), '---\nname: Alpha\ntype: skill\n---\n\n# Alpha\n');
  mkdirSync(join(dir, 'skills', 'Gamma Delta'), { recursive: true });
  writeFileSync(join(dir, 'skills', 'Gamma Delta', 'SKILL.md'), '---\nname: Gamma Delta\ntype: skill\n---\n\n# Gamma Delta\n');
  mkdirSync(join(dir, 'experts', 'Beta'), { recursive: true });
  writeFileSync(join(dir, 'experts', 'Beta', 'EXPERT.md'), '---\nname: Beta\ntype: expert\n---\n\n# Beta\n');
  const template = join(dir, 'system', 'templates', 'User Root Template');
  mkdirSync(template, { recursive: true });
  writeFileSync(join(template, 'AGENTS.md'), '---\nroot: [name]\ntype:\nlayout: 3\nclassifier_refusal: no\n---\n\n# Template\n');
  writeFileSync(join(dir, 'trial-open.json'), `${JSON.stringify({
    [ASK_READ]: { expect: 'skills/Alpha/SKILL.md', via: 'read' },
    [ASK_BASH]: { expect: 'experts/Beta/EXPERT.md', via: 'bash' },
    [ASK_SKILL]: { expect: 'skills/Gamma Delta/SKILL.md', via: 'skill' },
    [ASK_NONE]: { expect: 'none', via: 'read' },
  })}\n`);
  return dir;
}

function validSpec(tree, classifier, extra = {}) {
  return {
    kind: 'routing',
    tree,
    classifier,
    model: 'claude-sonnet-4-5',
    effort: 'low',
    repeats: 3,
    seed: 1,
    max_turns: 4,
    deadline_s: 30,
    root_files: { 'inbox/note.txt': 'hello from root files' },
    cases: [
      { id: 'read', ask: ASK_READ, expect: 'skills/Alpha/SKILL.md', rubric: [{ id: 'S1', text: 'The note is written.' }], none: false },
      { id: 'bash', ask: ASK_BASH, expect: 'experts/Beta/EXPERT.md', rubric: [{ id: 'S1', text: 'The note is written.' }], none: false },
      { id: 'none', ask: ASK_NONE, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' },
    ],
    ...extra,
  };
}

function writeSpec(work, spec) {
  writeFileSync(join(work, 'spec.json'), `${JSON.stringify(spec, null, 2)}\n`);
}

function jsonOut(run) {
  assert.equal(run.status, 0, run.stderr || run.stdout);
  return JSON.parse(run.stdout);
}

function interleaved(order) {
  const arms = order.map((id) => {
    const match = /-(C|E)-\d+$/.exec(id);
    assert.ok(match, id);
    return match[1];
  });
  const first = arms[0];
  const count = arms.filter((arm) => arm === first).length;
  const switchAt = arms.findIndex((arm) => arm !== first);
  return switchAt > 0 && switchAt < count;
}

function captures(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.startsWith('capture-')).map((name) => JSON.parse(readFileSync(join(dir, name), 'utf8')));
}

const alphaPath = 'skills/Alpha/SKILL.md';
const betaPath = 'experts/Beta/EXPERT.md';
const gammaPath = 'skills/Gamma Delta/SKILL.md';
const alphaText = '---\nname: Alpha\ntype: skill\n---\n# Alpha';
const betaText = '---\nname: Beta\ntype: expert\n---\n# Beta';
const gammaText = '---\nname: Gamma Delta\ntype: skill\n---\n# Gamma Delta';
const callEvent = (id, name, input) => ({
  type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id, name, input }] },
});
const resultEvent = (id, content, is_error = false) => ({
  type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] },
});
const baseEvent = (name, array = false) => {
  const text = `Base directory for this skill: /fixture/tree/skills/${name}\n\nSkill instructions follow.`;
  return { type: 'user', message: { role: 'user', content: array ? [{ type: 'text', text }] : text } };
};
const skillCall = callEvent('s1', 'Skill', { skill: 'wiser:Gamma-Delta' });
const skillResult = resultEvent('s1', [{ type: 'text', text: 'Launching skill: wiser:Gamma-Delta' }]);
const readCall = callEvent('r1', 'Read', { file_path: `/fixture/tree/${alphaPath}` });
const parseFixtures = [
  { id: '01', name: 'successful Skill tool', events: [skillCall, skillResult], opened: [gammaPath] },
  { id: '02', name: 'failed Skill tool', events: [skillCall, resultEvent('s1', gammaText, true)], opened: [], failed: [gammaPath] },
  { id: '03', name: 'successful Read', events: [readCall, resultEvent('r1', alphaText)], opened: [alphaPath] },
  { id: '04', name: 'failed Read', events: [readCall, resultEvent('r1', [{ type: 'text', text: 'File could not be read.' }], true)], opened: [], failed: [alphaPath] },
  { id: '05', name: 'duplicate pair and Skill base message', events: [skillCall, skillResult, skillCall, skillResult, baseEvent('Gamma Delta', true)], opened: [gammaPath] },
  { id: '06', name: 'reference Read quoting frontmatter', events: [callEvent('r1', 'Read', { file_path: '/fixture/tree/skills/Alpha/references/guide.md' }), resultEvent('r1', [{ type: 'text', text: betaText }])], opened: [] },
  { id: '07', name: 'Bash quoting whole expert', events: [callEvent('b1', 'Bash', { command: `cat /fixture/tree/${betaPath}` }), resultEvent('b1', betaText)], opened: [] },
  { id: '08', name: 'wrong Skill then right Read', events: [callEvent('s1', 'Skill', { skill: 'Alpha' }), resultEvent('s1', 'Launching skill: Alpha'), callEvent('r1', 'Read', { file_path: `/fixture/tree/${betaPath}` }), resultEvent('r1', betaText)], opened: [alphaPath, betaPath] },
  { id: '09', name: 'none with no load', events: [{ type: 'user', message: { role: 'user', content: 'Answer none of the candidates.' } }], opened: [] },
  { id: '10', name: 'none with wrong Skill load', events: [callEvent('s1', 'Skill', { skill: 'Alpha' }), resultEvent('s1', 'Launching skill: Alpha')], opened: [alphaPath] },
  { id: '11', name: 'unmatched Skill name', events: [callEvent('s1', 'Skill', { skill: 'other:Unknown-Thing' }), resultEvent('s1', 'Launching skill: other:Unknown-Thing')], opened: ['skill:Unknown-Thing'] },
  { id: '12', name: 'Skill without paired result', events: [skillCall], opened: [] },
  { id: '13', name: 'base directory string alone', events: [baseEvent('Gamma Delta')], opened: [gammaPath] },
  { id: '14', name: 'base directory text item alone', events: [baseEvent('Alpha', true)], opened: [alphaPath] },
  { id: '15', name: 'case-insensitive hyphenated Skill', events: [callEvent('s1', 'Skill', { skill: 'wiser:gAmMa-dElTa' }), skillResult], opened: [gammaPath] },
  { id: '16', name: 'result positions determine load order', events: [callEvent('s1', 'Skill', { skill: 'Alpha' }), callEvent('r1', 'Read', { file_path: `/fixture/tree/${betaPath}` }), resultEvent('r1', betaText), resultEvent('s1', 'Launching skill: Alpha')], opened: [betaPath, alphaPath] },
  { id: '17', name: 'failed results deduplicate calls and preserve retry order', events: [skillCall, resultEvent('s1', gammaText, true), skillCall, resultEvent('s1', gammaText, true), readCall, resultEvent('r1', alphaText, true), callEvent('s2', 'Skill', { skill: 'wiser:Gamma-Delta' }), resultEvent('s2', 'Unavailable', true)], opened: [], failed: [gammaPath, alphaPath, gammaPath] },
  { id: '18', name: 'unmatched base directory', events: [baseEvent('Unknown Thing')], opened: ['skill:Unknown Thing'] },
  { id: '19', name: 'foreign Skill namespace', events: [callEvent('s1', 'Skill', { skill: 'other:Gamma-Delta' }), skillResult], options: { plugin: 'wiser' }, opened: ['skill:other:Gamma-Delta'] },
  { id: '20', name: 'tree Skill namespace', events: [skillCall, skillResult], options: { plugin: 'wiser' }, opened: [gammaPath] },
  { id: '21', name: 'bare Skill with tree plugin', events: [callEvent('s1', 'Skill', { skill: 'Gamma-Delta' }), skillResult], options: { plugin: 'wiser' }, opened: [gammaPath] },
  { id: '22', name: 'foreign Skill without plugin keeps legacy matching', events: [callEvent('s1', 'Skill', { skill: 'other:Gamma-Delta' }), skillResult], opened: [gammaPath] },
  { id: '23', name: 'tree namespace comparison ignores case', events: [callEvent('s1', 'Skill', { skill: 'WiSeR:Gamma-Delta' }), skillResult], options: { plugin: 'wiser' }, opened: [gammaPath] },
  { id: '24', name: 'trailing-slash base directory string', events: [baseEvent('Gamma Delta/')], opened: [gammaPath] },
  { id: '25', name: 'trailing-slash base directory text item', events: [baseEvent('Gamma Delta/', true)], opened: [gammaPath] },
  { id: '26', name: 'Skill then Read of the same primitive opens once', events: [skillCall, skillResult, callEvent('r1', 'Read', { file_path: `/fixture/tree/${gammaPath}` }), resultEvent('r1', gammaText)], options: { plugin: 'wiser' }, opened: [gammaPath] },
];

function parseFixture(fixture) {
  const dir = mkdtempSync(join(tmpdir(), 'wiser-trial-parse-'));
  try {
    const tree = syntheticTree(join(dir, 'tree'));
    return parseStream(fixture.events.map((event) => JSON.stringify(event)).join('\n'), typedCandidates(tree), fixture.options);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const fixture of parseFixtures) {
  test(`parseStream fixture ${fixture.id}: ${fixture.name} (opened)`, () => {
    const parsed = parseFixture(fixture);
    assert.deepEqual(parsed.opened, fixture.opened);
    assert.equal(parsed.opened[0] || null, fixture.opened[0] || null, 'first load');
  });
  if (fixture.failed) {
    test(`parseStream fixture ${fixture.id}: ${fixture.name} (failed)`, () => {
      assert.deepEqual(parseFixture(fixture).failed, fixture.failed);
    });
  }
}

test('parseStream retains result, session and route while skipping malformed lines', () => {
  const result = { type: 'result', session_id: 'session-result', result: 'Done.' };
  const stream = [
    'not JSON', 'null', '{', JSON.stringify({ type: 'system', session_id: 'session-init' }),
    JSON.stringify({ type: 'system', subtype: 'hook_response', hook_event: 'UserPromptSubmit', stdout: '' }),
    JSON.stringify(readCall), JSON.stringify(resultEvent('r1', alphaText)), JSON.stringify(result),
  ].join('\n');
  const parsed = parseStream(stream, [{ rel: alphaPath, nameLine: 'name: Alpha', typeLine: 'type: skill' }]);
  assert.deepEqual(parsed.result, result);
  assert.equal(parsed.sessionId, 'session-result');
  assert.deepEqual(parsed.route, { observed: true, answer: 'none', p: null });
  assert.deepEqual(parsed.opened, [alphaPath]);
});

const parseEvents = (events, candidates, options) => parseStream(
  events.map((event) => JSON.stringify(event)).join('\n'), candidates.map((rel) => ({ rel })), options,
);
const readEvents = (path, failed = false) => [callEvent('r1', 'Read', { file_path: path }), resultEvent('r1', 'Loaded.', failed)];
const directoryEvent = (path) => ({ type: 'user', message: { content: `Base directory for this skill: ${path}\n` } });

for (const [name, events, root, opened, failed = []] of [
  ['tree Read', readEvents(`/trial/tree/${alphaPath}`), '/trial/tree', [alphaPath]],
  ['foreign Read', readEvents(`/trial/root/sources/other/${alphaPath}`), '/trial/tree', [`read:/trial/root/sources/other/${alphaPath}`]],
  ['tree expert Read', readEvents(`/trial/tree/${betaPath}`), '/trial/tree', [betaPath]],
  ['foreign expert Read', readEvents(`/elsewhere/${betaPath}`), '/trial/tree', [`read:/elsewhere/${betaPath}`]],
  ['failed tree Read', readEvents(`/trial/tree/${alphaPath}`, true), '/trial/tree', [], [alphaPath]],
  ['failed foreign Read', readEvents(`/elsewhere/${alphaPath}`, true), '/trial/tree', [], [`read:/elsewhere/${alphaPath}`]],
  ['tree base directory with trailing slash', [directoryEvent('/trial/tree/skills/Alpha/')], '/trial/tree', [alphaPath]],
  ['foreign base directory', [directoryEvent('/elsewhere/skills/Alpha')], '/trial/tree', ['skill:/elsewhere/skills/Alpha']],
  ['root with trailing slash', readEvents(`/trial/tree/${alphaPath}`), '/trial/tree/', [alphaPath]],
  ['legacy foreign Read without root', readEvents(`/trial/root/sources/other/${alphaPath}`), undefined, [alphaPath]],
  ['legacy foreign Read with empty root', readEvents(`/elsewhere/${alphaPath}`), '', [alphaPath]],
  ...['var', 'tmp'].flatMap((dir) => [
    [`private ${dir} Read`, readEvents(`/private/${dir}/x/${alphaPath}`), `/${dir}/x`, [alphaPath]],
    [`private ${dir} root`, readEvents(`/${dir}/x/${alphaPath}`), `/private/${dir}/x`, [alphaPath]],
    [`private ${dir} base directory`, [directoryEvent(`/private/${dir}/x/skills/Alpha/`)], `/${dir}/x`, [alphaPath]],
  ]),
]) {
  test(`R2 parse provenance: ${name}`, () => {
    const parsed = parseEvents(events, [alphaPath, betaPath], { root });
    assert.deepEqual(parsed.opened, opened);
    assert.deepEqual(parsed.failed, failed);
  });
}

test('R2 parse provenance: realpath root and root as given', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wiser-trial-alias-'));
  try {
    const tree = join(dir, 'tree');
    mkdirSync(tree);
    const alias = join(dir, 'alias');
    symlinkSync(tree, alias);
    for (const path of [alias, realpathSync(tree)]) {
      assert.deepEqual(parseEvents(readEvents(`${path}/${alphaPath}`), [alphaPath], { root: alias }).opened, [alphaPath]);
      assert.deepEqual(parseEvents([directoryEvent(`${path}/skills/Alpha/`)], [alphaPath], { root: alias }).opened, [alphaPath]);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

for (const name of ['Alpha Beta', 'Alpha-Beta']) {
  test(`R2 exact base directory: ${name}`, () => {
    const candidates = ['skills/Alpha Beta/SKILL.md', 'skills/Alpha-Beta/SKILL.md'];
    for (const printed of [name, name.toLowerCase()]) {
      assert.deepEqual(parseEvents([directoryEvent(`/trial/tree/skills/${printed}`)], candidates).opened, [`skills/${name}/SKILL.md`]);
    }
  });
}

test('R2 colliding Skill name is not guessed', () => {
  const candidates = ['skills/Alpha Beta/SKILL.md', 'skills/Alpha-Beta/SKILL.md'];
  const events = [callEvent('s1', 'Skill', { skill: 'wiser:Alpha-Beta' }), resultEvent('s1', 'Launching skill.')];
  assert.deepEqual(parseEvents(events, candidates, { plugin: 'wiser' }).opened, ['skill:Alpha-Beta']);
  assert.deepEqual(parseEvents([events[0], resultEvent('s1', 'Unavailable.', true)], candidates, { plugin: 'wiser' }).failed, ['skill:Alpha-Beta']);
});

test('R2 unambiguous Skill and base directory keep normalized matching', () => {
  for (const name of ['Gamma Delta', 'Gamma-Delta', 'gAmMa-dElTa']) {
    const events = [callEvent('s1', 'Skill', { skill: `wiser:${name}` }), resultEvent('s1', 'Launching skill.')];
    assert.deepEqual(parseEvents(events, [gammaPath], { plugin: 'wiser' }).opened, [gammaPath]);
    assert.deepEqual(parseEvents([directoryEvent(`/trial/tree/skills/${name}`)], [gammaPath]).opened, [gammaPath]);
  }
});

test('the cost table is the brief', () => {
  assert.deepEqual(COST_TABLE, {
    host: {
      opus: { median: 0.55, p90: 1.4 },
      sonnet: { median: 0.2, p90: 0.55 },
      haiku: { median: 0.05, p90: 0.15 },
    },
    judge: { median: 0.1, p90: 0.25 },
  });
  assert.equal(SCORING_PROMPT.split('one fenced JSON block').length - 1, 2);
  assert.ok(SCORING_PROMPT.trim().startsWith('Output contract:'));
  assert.ok(SCORING_PROMPT.trim().endsWith('{"scores": {...}, "reasons": {...}}.'));
  assert.match(SCORING_PROMPT, /fully meets the item as written/);
  assert.match(SCORING_PROMPT, /Score what is on the page/);
});

test('help exits 0 and an unknown flag is refused by name', () => {
  const missing = join(tmpdir(), `wiser-trial-missing-${process.pid}`);
  rmSync(missing, { recursive: true, force: true });
  const help = runCli(['help'], missing);
  assert.equal(help.status, 0, help.stderr);
  assert.equal(help.stderr, '');
  assert.match(help.stdout, /--work/);
  assert.match(help.stdout, /--go/);
  assert.match(help.stdout, /WISER_TRIAL_HOST/);
  assert.match(help.stdout, /keyscan/);
  assert.equal(existsSync(missing), false);
  const dashed = runCli(['--help'], missing);
  assert.equal(dashed.status, 0);
  assert.match(dashed.stdout, /--keep-temp/);

  const { home } = world();
  const unknown = runCli(['plan', '--not-a-flag'], home);
  assert.equal(unknown.status, 1);
  assert.equal(unknown.stdout, '');
  assert.match(unknown.stderr, /--not-a-flag/);
});

test('plan refuses each invalid spec and a work path inside the plugin or the key directory', () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const classifier = classifierAt(join(box.parent, 'classifier'));
  const base = validSpec(tree, classifier);

  const refusals = [
    [{ ...base, kind: 'other' }, /routing/],
    [{ ...base, cases: [] }, /no cases/],
    [{ ...base, cases: [{ ask: 'x', rubric: [{ id: 'S1', text: 't' }] }] }, /no id/],
    [{ ...base, cases: [{ id: 'c1', rubric: [{ id: 'S1', text: 't' }] }] }, /no ask/],
    [{ ...base, cases: [{ id: 'c1', ask: 'x' }] }, /no rubric/],
    [{ ...base, cases: [{ id: 'c1', ask: 'x', rubric: [{ id: 'S1', text: 't' }], none: false }] }, /none/],
    [{ ...base, repeats: 2 }, /repeats/],
    [{ ...base, tree: 'relative/tree' }, /absolute/],
    [{ ...base, classifier: 'relative/classifier' }, /absolute/],
  ];
  for (const [spec, pattern] of refusals) {
    writeSpec(box.work, spec);
    const run = runCli(['plan', '--work', box.work], box.home);
    assert.equal(run.status, 1, JSON.stringify(spec.kind));
    assert.equal(run.stdout, '');
    assert.match(run.stderr, pattern);
    assert.equal(existsSync(join(box.work, 'plan.json')), false);
  }

  const noGateway = join(box.parent, 'no-gateway');
  mkdirSync(join(noGateway, 'skills'), { recursive: true });
  writeFileSync(join(noGateway, 'skills', 'AGENTS.md'), '# Skills\n');
  writeSpec(box.work, validSpec(noGateway, classifier));
  const missingGateway = runCli(['plan', '--work', box.work], box.home);
  assert.equal(missingGateway.status, 1);
  assert.match(missingGateway.stderr, /gateway\/server\.js/);

  const noSkills = join(box.parent, 'no-skills');
  mkdirSync(join(noSkills, 'gateway'), { recursive: true });
  writeFileSync(join(noSkills, 'gateway', 'server.js'), '// stub\n');
  writeSpec(box.work, validSpec(noSkills, classifier));
  const missingSkills = runCli(['plan', '--work', box.work], box.home);
  assert.equal(missingSkills.status, 1);
  assert.match(missingSkills.stderr, /skills\/AGENTS\.md/);

  const insidePlugin = runCli(['plan', '--work', pluginRoot], box.home);
  assert.equal(insidePlugin.status, 1);
  assert.equal(insidePlugin.stdout, '');
  assert.match(insidePlugin.stderr, /plugin/);

  const insideKey = runCli(['plan', '--work', box.cfg], box.home);
  assert.equal(insideKey.status, 1);
  assert.equal(insideKey.stdout, '');
  assert.match(insideKey.stderr, /inside/);
  assert.equal(secretHits(box.work).length, 0);
});

for (const [name, change] of [
  ['fixture 18 mismatched none flag', (item) => { item.expect = 'none'; item.none = false; }],
  ['missing expect', (item) => { delete item.expect; }],
  ['invalid expect path', (item) => { item.expect = 'experts/Alpha/SKILL.md'; }],
  ['none flag with positive expect', (item) => { item.none = true; item.none_item = 'S1'; }],
  ['none expect without none flag', (item) => { item.expect = 'none'; delete item.none; }],
]) {
  test(`plan refuses routing case with ${name} by name`, () => {
    const box = world();
    try {
      const spec = validSpec(syntheticTree(join(box.parent, 'tree')), classifierAt(join(box.parent, 'classifier')));
      change(spec.cases[0]);
      writeSpec(box.work, spec);
      const run = runCli(['plan', '--work', box.work], box.home);
      assert.equal(run.status, 1, run.stderr);
      assert.equal(run.stdout, '');
      assert.match(run.stderr, /case read/);
      assert.match(run.stderr, /expect/);
      assert.equal(existsSync(join(box.work, 'plan.json')), false);
    } finally {
      rmSync(box.home, { recursive: true, force: true });
      rmSync(box.parent, { recursive: true, force: true });
    }
  });
}

for (const kind of ['routing', 'seam']) {
  test(`R2 plan rejects duplicate case id p in ${kind}`, () => {
    const box = world();
    try {
      const spec = validSpec(syntheticTree(join(box.parent, 'tree')), classifierAt(join(box.parent, 'classifier')), {
        kind, seam_action: 'wiser.decide.batch',
      });
      spec.cases[0].id = 'p';
      spec.cases[1].id = 'p';
      writeSpec(box.work, spec);
      const run = runCli(['plan', '--work', box.work], box.home);
      assert.equal(run.status, 1, run.stderr);
      assert.equal(run.stdout, '');
      assert.match(run.stderr, /duplicate case id p/);
      assert.equal(existsSync(join(box.work, 'plan.json')), false);
    } finally {
      rmSync(box.home, { recursive: true, force: true });
      rmSync(box.parent, { recursive: true, force: true });
    }
  });
}

test('plan still accepts a seam case without expect', () => {
  const box = world();
  try {
    const spec = validSpec(syntheticTree(join(box.parent, 'tree')), classifierAt(join(box.parent, 'classifier')), {
      kind: 'seam', seam_action: 'wiser.decide.batch',
    });
    for (const item of spec.cases) delete item.expect;
    writeSpec(box.work, spec);
    assert.equal(jsonOut(runCli(['plan', '--work', box.work], box.home)).host_runs, 18);
  } finally {
    rmSync(box.home, { recursive: true, force: true });
    rmSync(box.parent, { recursive: true, force: true });
  }
});

test('plan figures, history, and needs_go', () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, { cases: [validSpec(tree, classifier).cases[2]] }));
  const planned = jsonOut(runCli(['plan', '--work', box.work], box.home));
  assert.equal(planned.host_runs, 6);
  assert.equal(planned.judge_runs, 6);
  assert.equal(planned.classifier_calls_estimate, 6);
  assert.equal(planned.source, 'default');
  assert.equal(planned.usd_per_run, 0.2);
  assert.equal(planned.usd_p90, 0.55);
  assert.ok(Math.abs(planned.usd_expected - (1.8 + 6 * 0.00015)) < 1e-9);
  assert.ok(Math.abs(planned.usd_worst - (4.8 + 6 * 0.00015)) < 1e-9);
  assert.equal(planned.ceiling_usd, null);
  // No ceiling set: nothing is asked.
  assert.equal(planned.needs_go, false);
  assert.equal(planned.order.length, 6);
  assert.deepEqual(planned.order, seededOrder(['none'], 3, 1));
  assert.equal(interleaved(planned.order), true);
  const again = jsonOut(runCli(['plan', '--work', box.work], box.home));
  assert.deepEqual(again.order, planned.order);
  writeSpec(box.work, validSpec(tree, classifier, { cases: [validSpec(tree, classifier).cases[2]], seed: 2 }));
  const seed2 = jsonOut(runCli(['plan', '--work', box.work], box.home));
  assert.equal(interleaved(seed2.order), true);
  assert.deepEqual(seed2.order, seededOrder(['none'], 3, 2));
  assert.notDeepEqual(seed2.order, planned.order);

  const ceiling = join(box.parent, 'ceiling.json');
  const wrote = jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  assert.equal(wrote.usd, 100);
  assert.match(wrote.set, /^\d{4}-\d{2}-\d{2}$/);
  const under = jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  assert.equal(under.needs_go, false);
  assert.equal(under.ceiling_usd, 100);
  writeFileSync(ceiling, `${JSON.stringify({ usd: 1, set: '2026-09-24' })}\n`);
  const over = jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  assert.equal(over.needs_go, true);

  const badUsd = runCli(['ceiling', '--ceiling-file', join(box.parent, 'bad.json'), '--usd', '0'], box.home);
  assert.equal(badUsd.status, 1);
  assert.equal(badUsd.stdout, '');
  assert.match(badUsd.stderr, /positive/);
  const neg = runCli(['ceiling', '--ceiling-file', join(box.parent, 'bad.json'), '--usd', '-2'], box.home);
  assert.equal(neg.status, 1);
  assert.match(neg.stderr, /positive/);

  writeSpec(box.work, validSpec(tree, classifier, {
    cases: [validSpec(tree, classifier).cases[2]],
    model: 'custom-model-x',
    seed: 1,
  }));
  const unknown = jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  assert.equal(unknown.source, 'default');
  assert.equal(unknown.usd_per_run, null);
  assert.equal(unknown.usd_worst, null);
  assert.equal(unknown.needs_go, true);

  const sibling = join(box.parent, 'older', 'runs', 'h1');
  mkdirSync(sibling, { recursive: true });
  for (const [name, usd] of [['a', 0.1], ['b', 0.5], ['c', 0.3]]) {
    mkdirSync(join(box.parent, 'older', 'runs', name), { recursive: true });
    writeFileSync(join(box.parent, 'older', 'runs', name, 'meta.json'), JSON.stringify({ model: 'claude-sonnet-4-5', usd }));
  }
  mkdirSync(join(box.parent, 'older', 'runs', 'other'), { recursive: true });
  writeFileSync(join(box.parent, 'older', 'runs', 'other', 'meta.json'), JSON.stringify({ model: 'claude-opus-4', usd: 9 }));
  writeSpec(box.work, validSpec(tree, classifier, { cases: [validSpec(tree, classifier).cases[2]], model: 'claude-sonnet-4-5' }));
  const history = jsonOut(runCli(['plan', '--work', box.work], box.home));
  assert.equal(history.source, 'history');
  assert.equal(history.usd_per_run, 0.3);
  assert.equal(history.usd_p90, 0.5);
  assert.ok(Math.abs(history.usd_expected - (2.4 + history.classifier_calls_estimate * 0.00015)) < 1e-9);
  assert.ok(Math.abs(history.usd_worst - (4.5 + history.classifier_calls_estimate * 0.00015)) < 1e-9);

  writeSpec(box.work, validSpec(tree, classifier, {
    kind: 'seam',
    seam_action: 'wiser.decide.batch',
    cases: [validSpec(tree, classifier).cases[2]],
    calls_per_run: 4,
    usd_per_run: 0.4,
  }));
  const seam = jsonOut(runCli(['plan', '--work', box.work], box.home));
  assert.equal(seam.source, 'spec');
  assert.equal(seam.usd_per_run, 0.4);
  assert.equal(seam.classifier_calls_estimate, 12);
  assert.equal(secretHits(box.work).length, 0);
});

test('run refuses without --go only when a ceiling the person set is passed', () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, { cases: [validSpec(tree, classifier).cases[2]] }));
  const tiny = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', tiny, '--usd', '0.01'], box.home));
  const planned = jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', tiny], box.home));
  assert.equal(planned.needs_go, true);
  const sentinel = join(box.parent, 'sentinel');
  const run = runCli(['run', '--work', box.work], box.home, {
    WISER_TRIAL_HOST: hostPath,
    TRIAL_SENTINEL: sentinel,
  });
  assert.equal(run.status, 1);
  assert.equal(run.stdout, '');
  assert.match(run.stderr, /needs_go/);
  assert.equal(existsSync(sentinel), false);
  assert.equal(existsSync(join(box.work, 'runs')), false);
});

test('the arm switch, seeded order, opened files, and blind packets', async (t) => {
  const box = world();
  const beforeKey = readFileSync(box.key);
  const tree = syntheticTree(join(box.parent, 'tree'));
  const classifier = classifierAt(join(box.parent, 'classifier'));
  const spec = validSpec(tree, classifier);
  spec.cases.push({ id: 'skill', ask: ASK_SKILL, expect: 'skills/Gamma Delta/SKILL.md', rubric: [{ id: 'S1', text: 'The note is written.' }], none: false });
  writeSpec(box.work, spec);
  const captureDir = join(box.parent, 'captures');
  mkdirSync(captureDir);
  const plan = jsonOut(runCli(['plan', '--work', box.work], box.home));
  assert.equal(interleaved(plan.order), true);
  const run = jsonOut(runCli(['run', '--work', box.work, '--go', '--keep-temp'], box.home, {
    WISER_TRIAL_HOST: hostPath,
    TRIAL_CAPTURE_DIR: captureDir,
    CLAUDE_CODE_SESSION_ID: 'should-not-pass',
    CLAUDE_PID: '424242',
    CLAUDE_CONFIG_DIR: join(box.parent, 'claude-config'),
    WISER_SHOULD_NOT_LEAK: 'no',
    LAUNCHER_FOO: 'no',
  }));
  assert.equal(run.lock_proof, 'needs_connect');
  assert.equal(run.key_present, true);
  assert.equal(run.temp_removed, false);
  assert.equal(existsSync(run.temp_dir), true);
  assert.equal(readFileSync(box.key).equals(beforeKey), true);

  const seen = captures(captureDir).filter((row) => row.mode === 'host');
  assert.equal(seen.length, plan.order.length);
  const arms = { C: 0, E: 0 };
  for (const row of seen) {
    const id = row.trialHome.split('/').pop();
    const arm = /-(C|E)-\d+$/.exec(id)[1];
    arms[arm] += 1;
    const auth = join(wiserUserConfigDir(process.platform, process.env, row.trialHome), 'auth-provider.env');
    const cfg = wiserUserConfigDir(process.platform, process.env, row.trialHome);
    assert.equal(lstatSync(cfg).mode & 0o777, 0o700);
    assert.equal(row.link, arm === 'C');
    if (arm === 'C') assert.equal(readlinkSync(auth), box.key);
    else {
      assert.equal(lstatSync(auth).isSymbolicLink(), false);
      assert.equal(readFileSync(auth, 'utf8'), EMPTY_ENV);
      assert.equal(statSync(auth).mode & 0o777, 0o600);
    }
    assert.equal(row.mcpEnv.HOME, row.trialHome);
    assert.equal(row.env.HOME === row.trialHome, false);
    assert.equal(JSON.parse(row.argv[row.argv.indexOf('--settings') + 1]).env.HOME, row.trialHome);
    const hostSettings = JSON.parse(row.argv[row.argv.indexOf('--settings') + 1]);
    assert.equal(hostSettings.sandbox.enabled, true);
    assert.equal(hostSettings.sandbox.allowUnsandboxedCommands, false);
    assert.ok(hostSettings.sandbox.filesystem.denyRead.includes(dirname(box.key)));
    assert.ok(hostSettings.sandbox.filesystem.denyRead.some((p) => p.startsWith(row.trialHome)));
    for (const tool of ['execute_read', 'execute_write', 'execute_destructive']) {
      assert.equal(row.argv.includes(`mcp__wiser-gateway__${tool}`), false);
    }
    assert.ok(row.argv.includes('mcp__wiser-gateway__search_actions'));
    assert.ok(row.argv.includes('mcp__wiser-gateway__list_connections'));
    assert.equal(row.mcpArgs.includes('--home'), false);
    assert.equal(row.mcpArgs.includes('--env'), false);
    assert.ok(row.mcpArgs.includes('--provider'));
    assert.ok(row.mcpArgs.includes('local-file'));
    assert.equal(row.env.CLAUDE_CODE_SESSION_ID, null);
    assert.equal(row.env.CLAUDE_PID, null);
    assert.equal(row.env.wiser.length, 0);
    assert.equal(row.env.launcher.length, 0);
    assert.equal(row.env.CLAUDE_CONFIG_DIR, join(box.parent, 'claude-config'));
    assert.equal(row.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY, '1');
    assert.ok(row.argv.includes('--effort'));
    assert.equal(row.argv[row.argv.indexOf('--effort') + 1], 'low');
  }
  assert.ok(arms.C > 0 && arms.E > 0);

  for (const id of plan.order) {
    const meta = JSON.parse(readFileSync(join(box.work, 'runs', id, 'meta.json'), 'utf8'));
    assert.equal(meta.valid, true, JSON.stringify(meta.invalid_reasons));
    assert.equal(meta.usd, 0.2);
    const arm = meta.arm;
    const rootAgents = readFileSync(join(run.temp_dir, 'roots', id, 'AGENTS.md'), 'utf8');
    assert.match(rootAgents, /^root: trial$/m);
    assert.match(rootAgents, /^type: personal$/m);
    assert.match(rootAgents, /^classifier_refusal: no$/m);
    assert.equal(readFileSync(join(run.temp_dir, 'roots', id, 'inbox', 'note.txt'), 'utf8'), 'hello from root files');
  }

  const metas = plan.order.map((id) => JSON.parse(readFileSync(join(box.work, 'runs', id, 'meta.json'), 'utf8')));
  await t.test('Read end-to-end remains opened and reached', () => {
    for (const meta of metas.filter((row) => row.case === 'read')) {
      const on = meta.arm === 'C';
      assert.deepEqual(meta.opened, on ? ['skills/Alpha/SKILL.md'] : []);
      assert.equal(meta.first_opened, on ? 'skills/Alpha/SKILL.md' : null);
      assert.equal(meta.reached, on);
      assert.equal(meta.classifier_calls, on ? 2 : 0);
      if (on) {
        assert.equal(meta.first_party.length, 2);
        assert.equal(meta.binding_in_trial_home, true);
      }
    }
  });
  await t.test('Bash end-to-end quotes are not loads', () => {
    for (const meta of metas.filter((row) => row.case === 'bash')) {
      assert.deepEqual(meta.opened, []);
      assert.equal(meta.first_opened, null);
      assert.equal(meta.reached, false);
    }
  });
  await t.test('Skill end-to-end opens once and reaches', () => {
    for (const meta of metas.filter((row) => row.case === 'skill')) {
      const on = meta.arm === 'C';
      assert.deepEqual(meta.opened, on ? ['skills/Gamma Delta/SKILL.md'] : []);
      assert.equal(meta.first_opened, on ? 'skills/Gamma Delta/SKILL.md' : null);
      assert.equal(meta.reached, on);
    }
  });
  await t.test('none end-to-end remains empty and reached', () => {
    for (const meta of metas.filter((row) => row.case === 'none')) {
      assert.deepEqual(meta.opened, []);
      assert.equal(meta.reached, true);
    }
  });
  await t.test('failed_loads is recorded in every run', () => {
    for (const meta of metas) assert.deepEqual(meta.failed_loads, []);
  });

  const readMap = () => JSON.parse(readFileSync(join(box.work, 'blind', 'map.json'), 'utf8'));
  const printed = runCli(['blind', '--work', box.work, '--seed', '7'], box.home);
  const shown = jsonOut(printed);
  assert.equal(shown.packets, plan.order.length);
  // The map is on disk only: nothing printed names a run.
  for (const id of plan.order) assert.equal(printed.stdout.includes(id), false, id);
  assert.equal(shown.map, undefined);
  const blind = readMap();
  assert.equal(blind.order.length, plan.order.length);
  jsonOut(runCli(['blind', '--work', box.work, '--seed', '7'], box.home));
  assert.deepEqual(readMap().order, blind.order);
  jsonOut(runCli(['blind', '--work', box.work, '--seed', '8'], box.home));
  assert.notDeepEqual(readMap().order, blind.order);
  jsonOut(runCli(['blind', '--work', box.work, '--seed', '7'], box.home));
  const forbidden = ['claude-sonnet', '0.2', 'skills/', 'experts/', '/tmp', '/var', ['', 'Volumes'].join('/'), '-C-', '-E-'];
  for (const oid of blind.order) {
    const text = readFileSync(join(box.work, 'blind', 'packets', `${oid}.md`), 'utf8');
    assert.equal(blind.map[oid].includes(oid), false);
    for (const word of forbidden) assert.equal(text.includes(word), false, word);
    for (const id of plan.order) assert.equal(text.includes(id), false, id);
    assert.match(text, /## Ask/);
    assert.match(text, /## Rubric/);
    assert.match(text, /## Deliverable/);
    assert.match(text, /The page says the work is done/);
  }
  assert.equal(secretHits(box.work).length, 0);
  assert.equal(secretHits(run.temp_dir).length, 0);
  assert.equal(secretHits(captureDir).length, 0);
  rmSync(run.temp_dir, { recursive: true, force: true });
});

test('R2 missing host cost is recorded and fails the routing cost bound', () => {
  const box = world();
  try {
    const tree = syntheticTree(join(box.parent, 'tree'));
    const spec = validSpec(tree, classifierAt(join(box.parent, 'classifier')));
    spec.cases[0].ask += ' OMIT_WITH_COST';
    const tablePath = join(tree, 'trial-open.json');
    const table = JSON.parse(readFileSync(tablePath, 'utf8'));
    table[spec.cases[0].ask] = table[ASK_READ];
    writeFileSync(tablePath, JSON.stringify(table));
    writeSpec(box.work, spec);
    // Generate a marked fixture beside this trial; the shipped fake host stays unchanged.
    const fakeHost = join(box.parent, 'host.mjs');
    const source = readFileSync(hostPath, 'utf8')
      .replace("'../../../../../../gateway/src/paths.js'", JSON.stringify(pathToFileURL(join(pluginRoot, 'gateway', 'src', 'paths.js')).href))
      .replace("events.push({\n  type: 'result',", `if (link && prompt.includes('OMIT_WITH_COST')) events.push(
        ${JSON.stringify(callEvent('foreign-r1', 'Read', { file_path: `/elsewhere/${alphaPath}` }))},
        ${JSON.stringify(resultEvent('foreign-r1', 'Loaded.'))},
      );\nevents.push({\n  type: 'result',`)
      .replace('for (const event of events) process.stdout.write', "if (link && prompt.includes('OMIT_WITH_COST')) delete events.at(-1).total_cost_usd;\nfor (const event of events) process.stdout.write");
    writeFileSync(fakeHost, source, { mode: 0o755 });
    const plan = jsonOut(runCli(['plan', '--work', box.work], box.home));
    jsonOut(runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: fakeHost }));
    const missing = plan.order.filter((id) => /^read-C-/.test(id));
    for (const id of plan.order) {
      const meta = JSON.parse(readFileSync(join(box.work, 'runs', id, 'meta.json'), 'utf8'));
      assert.equal(meta.usd_measured, !missing.includes(id), id);
      assert.equal(meta.usd, missing.includes(id) ? 0 : 0.2, id);
      if (missing.includes(id)) {
        assert.deepEqual(meta.opened, [alphaPath, `read:/elsewhere/${alphaPath}`]);
        assert.equal(meta.reached, true);
      }
    }
    jsonOut(runCli(['blind', '--work', box.work], box.home));
    jsonOut(runCli(['score', '--work', box.work], box.home, { WISER_TRIAL_HOST: fakeHost }));
    const line = jsonOut(runCli(['report', '--work', box.work], box.home)).lines.e;
    assert.equal(line.pass, false);
    assert.deepEqual(line.missing, missing);
    assert.deepEqual(line.pooled.missing, missing);
    assert.deepEqual(line.cases.read.missing, missing);
    assert.equal(line.pooled.pass, false);
    assert.equal(line.cases.read.pass, false);
    assert.equal(line.fallback.cases.read.pass, false);
    assert.equal(line.cases.none.pass, true);
  } finally {
    rmSync(box.home, { recursive: true, force: true });
    rmSync(box.parent, { recursive: true, force: true });
  }
});

test('run passes the tree plugin name to Skill parsing', () => {
  const box = world();
  try {
    const tree = syntheticTree(join(box.parent, 'tree'));
    writeFileSync(join(tree, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'other' }));
    const spec = validSpec(tree, classifierAt(join(box.parent, 'classifier')));
    spec.cases = [spec.cases[2], { id: 'skill', ask: ASK_SKILL, expect: gammaPath, rubric: [{ id: 'S1', text: 'The note is written.' }], none: false }];
    writeSpec(box.work, spec);
    const plan = jsonOut(runCli(['plan', '--work', box.work], box.home));
    jsonOut(runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath }));
    for (const id of plan.order.filter((id) => id.startsWith('skill-C-'))) {
      const meta = JSON.parse(readFileSync(join(box.work, 'runs', id, 'meta.json'), 'utf8'));
      // The foreign call retains its namespace; the later base message still matches by path.
      assert.deepEqual(meta.opened, ['skill:wiser:Gamma-Delta', gammaPath]);
      assert.equal(meta.first_opened, 'skill:wiser:Gamma-Delta');
    }
  } finally {
    rmSync(box.home, { recursive: true, force: true });
    rmSync(box.parent, { recursive: true, force: true });
  }
});

test('a non-needs_connect lock proof stops before any host run', () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, { cases: [validSpec(tree, classifier).cases[2]] }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const sentinel = join(box.parent, 'sentinel');
  const run = runCli(['run', '--work', box.work], box.home, {
    WISER_TRIAL_HOST: hostPath,
    STUB_LOCK_STATUS: 'ok',
    TRIAL_SENTINEL: sentinel,
  });
  assert.equal(run.status, 1);
  assert.equal(run.stdout, '');
  assert.match(run.stderr, /ok/);
  assert.match(run.stderr, /needs_connect/);
  assert.match(run.stderr, /No host run/);
  assert.equal(existsSync(sentinel), false);
  assert.equal(existsSync(join(box.work, 'runs')), false);
  const temp = /temp removed: (\S+)/.exec(run.stderr);
  assert.ok(temp, run.stderr);
  assert.equal(existsSync(temp[1]), false);
});

test('the real gateway lock proof answers needs_connect', { timeout: 180000 }, () => {
  const box = world();
  const beforeKey = readFileSync(box.key);
  const classifier = classifierAt(join(box.parent, 'classifier'));
  const spec = validSpec(pluginRoot, classifier, {
    cases: [{ id: 'none', ask: ASK_NONE, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
    root_files: {},
    deadline_s: 60,
  });
  writeSpec(box.work, spec);
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const run = runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(run.status, 0, run.stderr);
  const body = JSON.parse(run.stdout);
  assert.equal(body.lock_proof, 'needs_connect');
  assert.equal(body.temp_removed, true);
  assert.equal(existsSync(body.temp_dir), false);
  assert.equal(readFileSync(box.key).equals(beforeKey), true);
  assert.equal(secretHits(box.work).length, 0);
});

test('a planted gateway change and a planted session id stop the run', () => {
  function prepare(ask) {
    const box = world();
    const tree = syntheticTree(join(box.parent, 'tree'));
    writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
    const classifier = classifierAt(join(box.parent, 'classifier'));
    writeSpec(box.work, validSpec(tree, classifier, {
      cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
    }));
    const ceiling = join(box.parent, 'ceiling.json');
    jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
    jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
    return box;
  }
  const changed = prepare('PLANT_GATEWAY\nAnswer none of the candidates.');
  const changeRun = runCli(['run', '--work', changed.work], changed.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(changeRun.status, 1);
  assert.equal(changeRun.stdout, '');
  assert.match(changeRun.stderr, /planted-by-host\.txt/);
  const safety = JSON.parse(readFileSync(join(changed.work, 'safety.json'), 'utf8'));
  assert.ok(safety.changed.some((path) => path.endsWith('planted-by-host.txt')));
  const changeTemp = /temp removed: (\S+)/.exec(changeRun.stderr);
  assert.ok(changeTemp);
  assert.equal(existsSync(changeTemp[1]), false);
  assert.equal(secretHits(changed.work).length, 0);

  const leaked = prepare('PLANT_SESSION\nAnswer none of the candidates.');
  const leakRun = runCli(['run', '--work', leaked.work], leaked.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(leakRun.status, 1);
  assert.equal(leakRun.stdout, '');
  assert.match(leakRun.stderr, /leak\.txt/);
  assert.equal(existsSync(join(leaked.work, 'runs')), true);
  const leakTemp = /temp removed: (\S+)/.exec(leakRun.stderr);
  assert.ok(leakTemp);
  assert.equal(existsSync(leakTemp[1]), false);
  assert.equal(secretHits(leaked.work).length, 0);
});

test('temp state is removed after success and kept with --keep-temp', () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, { cases: [validSpec(tree, classifier).cases[2]] }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const removed = jsonOut(runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath }));
  assert.equal(removed.temp_removed, true);
  assert.equal(existsSync(removed.temp_dir), false);
  const kept = jsonOut(runCli(['run', '--work', box.work, '--keep-temp'], box.home, { WISER_TRIAL_HOST: hostPath }));
  assert.equal(kept.temp_removed, false);
  assert.equal(existsSync(join(kept.temp_dir, 'secrets')), true);
  assert.equal(existsSync(join(kept.temp_dir, 'homes')), true);
  assert.equal(secretHits(kept.temp_dir).length, 0);
  rmSync(kept.temp_dir, { recursive: true, force: true });
  assert.equal(secretHits(box.work).length, 0);
});

test('a commit is exported and the export is what the host runs', () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  writeFileSync(join(tree, 'MARKER.txt'), 'export-marker\n');
  const git = (args) => spawnSync('git', args, { cwd: tree, encoding: 'utf8' });
  assert.equal(git(['init']).status, 0);
  assert.equal(git(['add', '.']).status, 0);
  assert.equal(git(['-c', 'user.email=trial@example.com', '-c', 'user.name=Trial', 'commit', '-m', 'tree']).status, 0, git(['status']).stderr);
  const rev = git(['rev-parse', 'HEAD']).stdout.trim();
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, {
    commit: rev,
    cases: [validSpec(tree, classifier).cases[2]],
  }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const captureDir = join(box.parent, 'captures');
  mkdirSync(captureDir);
  const run = jsonOut(runCli(['run', '--work', box.work, '--keep-temp'], box.home, {
    WISER_TRIAL_HOST: hostPath,
    TRIAL_CAPTURE_DIR: captureDir,
  }));
  assert.equal(run.tree.commit, rev);
  assert.match(run.tree.digest, /^[0-9a-f]{64}$/);
  assert.equal(readFileSync(join(run.temp_dir, 'tree', 'MARKER.txt'), 'utf8'), 'export-marker\n');
  const hostRows = captures(captureDir).filter((row) => row.mode === 'host');
  assert.ok(hostRows.every((row) => row.pluginDir === join(run.temp_dir, 'tree')));
  rmSync(run.temp_dir, { recursive: true, force: true });
  assert.equal(secretHits(box.work).length, 0);
});

test('score parses a fenced block, retries once, and records unparsed', () => {
  const box = world();
  const spec = {
    kind: 'routing',
    repeats: 3,
    deadline_s: 30,
    cases: [
      { id: 'c1', ask: 'Write the note.', rubric: [{ id: 'R1', text: 'It is written.' }, { id: 'R2', text: 'It is short.' }] },
    ],
  };
  writeSpec(box.work, spec);
  const oid = 'abc1234567';
  mkdirSync(join(box.work, 'blind', 'packets'), { recursive: true });
  writeFileSync(join(box.work, 'blind', 'map.json'), JSON.stringify({ seed: 1, order: [oid], map: { [oid]: 'c1-C-1' } }));
  writeFileSync(join(box.work, 'blind', 'packets', `${oid}.md`), '## Ask\n\nWrite the note.\n\n## Rubric\n\n- R1: It is written.\n- R2: It is short.\n\n## Deliverable\n\nDone.\n');
  const captureDir = join(box.parent, 'captures');
  mkdirSync(captureDir);
  const state = join(box.parent, 'score-state');
  const scored = jsonOut(runCli(['score', '--work', box.work, '--model', 'claude-haiku-test'], box.home, {
    WISER_TRIAL_HOST: hostPath,
    TRIAL_CAPTURE_DIR: captureDir,
    TRIAL_SCORE_STATE: state,
    TRIAL_SCORE_FAILS: '1',
  }));
  assert.equal(scored.scored, 1);
  assert.equal(scored.unparsed, 0);
  const row = JSON.parse(readFileSync(join(box.work, 'scores', `${oid}.json`), 'utf8'));
  assert.deepEqual(row.scores, { R1: 1, R2: 1 });
  assert.equal(row.score, 2);
  // Both attempts are charged: the failed first and the accepted second.
  assert.ok(Math.abs(row.usd - 0.03) < 1e-9);
  const scoreCaps = captures(captureDir).filter((item) => item.mode === 'score');
  assert.equal(scoreCaps.length, 2);
  const argv = scoreCaps[0].argv.join('\n');
  for (const tool of ['Bash', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'WebFetch', 'WebSearch', 'Agent', 'Task', 'Skill', 'NotebookEdit', 'TodoWrite']) {
    assert.ok(argv.includes(tool), tool);
  }
  assert.equal(scoreCaps[0].mcpServers && Object.keys(scoreCaps[0].mcpServers).length, 0);
  assert.ok(scoreCaps[0].argv.includes('--model'));
  assert.ok(scoreCaps[0].argv.includes('{{PACKET}}') === false);
  assert.match(scoreCaps[0].argv[scoreCaps[0].argv.indexOf('-p') + 1], /one fenced JSON block/);

  writeFileSync(state, '0');
  rmSync(join(box.work, 'scores', `${oid}.json`));
  const unparsed = jsonOut(runCli(['score', '--work', box.work], box.home, {
    WISER_TRIAL_HOST: hostPath,
    TRIAL_SCORE_STATE: state,
    TRIAL_SCORE_FAILS: '9',
  }));
  assert.equal(unparsed.unparsed, 1);
  const bad = JSON.parse(readFileSync(join(box.work, 'scores', `${oid}.json`), 'utf8'));
  assert.equal(bad.status, 'unparsed');
  assert.equal(secretHits(box.work).length, 0);
});

function buildReport(dir, mutate) {
  const cases = [
    { id: 'n1', expect: 'none', none: true, none_item: 'R1', rubric: [{ id: 'R1', text: 'None.' }, { id: 'R2', text: 'Short.' }] },
    { id: 'c1', expect: 'skills/X/SKILL.md', none: false, rubric: [{ id: 'R1', text: 'None.' }, { id: 'R2', text: 'Short.' }] },
  ];
  const spec = {
    kind: 'routing',
    repeats: 3,
    model: 'claude-sonnet-4-5',
    cases: cases.map((item) => ({ ...item, ask: 'Write.' })),
  };
  const metas = [];
  for (const item of cases) {
    for (const arm of ['C', 'E']) {
      for (let repeat = 1; repeat <= 3; repeat += 1) {
        const scores = { R1: 1, R2: 1 };
        metas.push({
          id: `${item.id}-${arm}-${repeat}`,
          case: item.id,
          arm,
          repeat,
          model: spec.model,
          valid: true,
          invalid_reasons: [],
          usd: arm === 'C' ? 0.05 : 0.2,
          wall_ms: arm === 'C' ? 1000 : 3000,
          classifier_calls: arm === 'C' ? 1 : 0,
          reached: arm === 'C' && item.id === 'c1',
          opened: arm === 'C' && item.id === 'c1' ? [item.expect] : [],
          first_opened: arm === 'C' && item.id === 'c1' ? item.expect : null,
          route_answer: arm === 'C' && item.id === 'c1' ? 'skills/X/SKILL.md' : 'none',
          scores,
        });
      }
    }
  }
  mutate(spec, metas);
  writeFileSync(join(dir, 'spec.json'), JSON.stringify(spec));
  const order = metas.map((meta) => meta.id);
  writeFileSync(join(dir, 'plan.json'), JSON.stringify({
    order,
    usd_expected: 1.25,
    usd_worst: 4,
  }));
  const map = {};
  const scoreOrder = [];
  mkdirSync(join(dir, 'runs'), { recursive: true });
  mkdirSync(join(dir, 'scores'), { recursive: true });
  mkdirSync(join(dir, 'blind', 'packets'), { recursive: true });
  metas.forEach((meta, index) => {
    const oid = `o${String(index).padStart(4, '0')}`;
    map[oid] = meta.id;
    scoreOrder.push(oid);
    const { scores, ...rest } = meta;
    mkdirSync(join(dir, 'runs', meta.id), { recursive: true });
    writeFileSync(join(dir, 'runs', meta.id, 'meta.json'), JSON.stringify(rest));
    if (scores === null) {
      writeFileSync(join(dir, 'scores', `${oid}.json`), JSON.stringify({ oid, status: 'unparsed' }));
      return;
    }
    const packet = `packet ${oid}`;
    writeFileSync(join(dir, 'blind', 'packets', `${oid}.md`), packet);
    const packet_sha256 = createHash('sha256').update(packet).digest('hex');
    const score = Object.values(scores).reduce((sum, value) => sum + value, 0);
    writeFileSync(join(dir, 'scores', `${oid}.json`), JSON.stringify({ oid, scores, reasons: {}, score, usd: 0.01, packet_sha256 }));
  });
  writeFileSync(join(dir, 'blind', 'map.json'), JSON.stringify({ seed: 1, order: scoreOrder, map }));
}

test('report pass lines, overlap, and the noise note', () => {
  function report(mutate) {
    const box = world();
    buildReport(box.work, mutate);
    const run = runCli(['report', '--work', box.work], box.home);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(String(run.stdout).includes(FAKE_KEY), false);
    return JSON.parse(run.stdout);
  }
  const pass = report(() => {});
  assert.equal(pass.seam_passes, true);
  assert.equal(pass.lines.a.pass, true);
  assert.equal(pass.lines.a.gap, 0);
  assert.equal(pass.lines.a.items_per_run, 2);
  assert.equal(pass.lines.b.pass, true);
  assert.equal(pass.lines.c.pass, true);
  assert.equal(pass.lines.d.pass, true);
  assert.equal(pass.lines.d.c_median, 1);
  assert.equal(pass.lines.d.e_low, 3);
  assert.equal(pass.lines.e.pass, true);
  assert.ok(Math.abs(pass.lines.e.c_median - (0.05 + 0.00015)) < 1e-9);
  assert.equal(pass.lines.e.e_low, 0.2);
  assert.equal(pass.lines.e.classifier_usd_per_call, 0.00015);
  assert.equal(pass.overlap, true);
  assert.equal(pass.noise_note, 'no difference detected at n = 3');
  assert.equal(pass.release, 'a separate decision; this verdict releases nothing');
  assert.equal(pass.estimate.usd_expected, 1.25);
  assert.equal(pass.estimate.usd_worst, 4);
  assert.equal(pass.reached.C.c1, 3);
  assert.equal(pass.reached.E.c1, 0);
  assert.equal(pass.arms.C.classifier_calls, 6);
  assert.ok(pass.actual.usd > 0);

  const failA = report((_spec, metas) => {
    for (const meta of metas) if (meta.arm === 'C') meta.scores = { R1: 1, R2: 0 };
  });
  assert.equal(failA.lines.a.pass, false);
  assert.equal(failA.lines.b.pass, true);
  assert.equal(failA.lines.c.pass, true);
  assert.equal(failA.lines.d.pass, true);
  assert.equal(failA.lines.e.pass, true);
  assert.equal(failA.seam_passes, false);

  // A routing trial judges line b from the classifier's own answer: one on-arm pick on the none case fails it,
  // even when the deliverable scored its none item.
  const failB = report((_spec, metas) => {
    const hit = metas.find((meta) => meta.arm === 'C' && meta.case === 'n1' && meta.repeat === 1);
    hit.route_answer = 'skills/Wrong/SKILL.md';
  });
  assert.equal(failB.lines.a.pass, true);
  assert.equal(failB.lines.b.pass, false);
  assert.match(failB.lines.b.basis, /classifier's own answer/);
  assert.deepEqual(failB.lines.b.cases[0].classifier_answers, ['skills/Wrong/SKILL.md', 'none', 'none']);
  assert.equal(failB.lines.c.pass, true);
  assert.equal(failB.seam_passes, false);
  assert.deepEqual(failB.classifier_picks.c1, ['skills/X/SKILL.md', 'skills/X/SKILL.md', 'skills/X/SKILL.md']);

  // A seam trial still judges line b from the deliverable, and says so.
  const failBSeam = report((spec, metas) => {
    spec.kind = 'seam';
    spec.seam_action = 'wiser.decide.batch';
    const hit = metas.find((meta) => meta.arm === 'C' && meta.case === 'n1' && meta.repeat === 1);
    hit.scores = { R1: 0, R2: 1 };
  });
  assert.equal(failBSeam.lines.b.pass, false);
  assert.match(failBSeam.lines.b.basis, /judged from each on-arm deliverable/);

  const failC = report((spec, metas) => {
    for (let n = 2; n <= 9; n += 1) {
      spec.cases.push({ id: `g${n}`, none: false, ask: 'Write.', rubric: [{ id: 'R1', text: 'None.' }, { id: 'R2', text: 'Short.' }] });
    }
    for (const meta of metas) {
      if (meta.case === 'c1' && meta.arm === 'C') meta.scores = { R1: 0, R2: 0 };
    }
    const extras = [];
    for (let n = 2; n <= 9; n += 1) {
      for (const arm of ['C', 'E']) {
        for (let repeat = 1; repeat <= 3; repeat += 1) {
          extras.push({
            id: `g${n}-${arm}-${repeat}`,
            case: `g${n}`,
            arm,
            repeat,
            model: 'claude-sonnet-4-5',
            valid: true,
            invalid_reasons: [],
            usd: arm === 'C' ? 0.05 : 0.2,
            wall_ms: arm === 'C' ? 1000 : 3000,
            classifier_calls: arm === 'C' ? 1 : 0,
            reached: false,
            scores: { R1: 1, R2: 1 },
          });
        }
      }
    }
    metas.push(...extras);
  });
  assert.equal(failC.lines.a.pass, true, JSON.stringify(failC.lines.a));
  assert.equal(failC.lines.b.pass, true);
  assert.equal(failC.lines.c.pass, false);
  assert.equal(failC.lines.c.cases.c1.gap, 2);
  assert.equal(failC.lines.d.pass, true);
  assert.equal(failC.lines.e.pass, true);
  assert.equal(failC.seam_passes, false);

  const failD = report((_spec, metas) => {
    for (const meta of metas) meta.wall_ms = meta.arm === 'C' ? 9000 : 1000;
  });
  assert.equal(failD.lines.d.pass, false);
  assert.equal(failD.lines.e.pass, true);
  assert.equal(failD.lines.a.pass, true);
  assert.equal(failD.seam_passes, false);

  const failE = report((_spec, metas) => {
    for (const meta of metas) {
      meta.usd = meta.arm === 'C' ? 2 : 0.01;
      meta.classifier_calls = 0;
    }
  });
  assert.equal(failE.lines.e.pass, false);
  assert.equal(failE.lines.d.pass, true);
  assert.equal(failE.lines.a.pass, true);
  assert.equal(failE.seam_passes, false);

  const apart = report((_spec, metas) => {
    for (const meta of metas) if (meta.arm === 'E') meta.scores = { R1: 0, R2: 0 };
  });
  assert.equal(apart.overlap, false);
  assert.equal(apart.noise_note, null);
  assert.equal(apart.seam_passes, true, JSON.stringify(apart.lines));
});


function reportFixture(mutate = () => {}) {
  const box = world();
  try {
    buildReport(box.work, mutate);
    const run = runCli(['report', '--work', box.work], box.home);
    assert.equal(run.status, 0, run.stderr);
    return JSON.parse(run.stdout);
  } finally {
    rmSync(box.home, { recursive: true, force: true });
    rmSync(box.parent, { recursive: true, force: true });
  }
}

function setFirst(meta, path) {
  meta.first_opened = path;
  meta.opened = path === null ? [] : [path];
}

test('R2 recorded host cost without usd_measured remains measured', () => {
  const verdict = reportFixture((_spec, metas) => {
    setMetric(metas, 'e', 1);
    for (const meta of metas) delete meta.usd_measured;
  });
  assert.equal(verdict.lines.e.pass, true);
  assert.deepEqual(verdict.lines.e.missing, []);
  assert.equal(verdict.lines.e.c_median, 1);
  assert.equal(verdict.lines.e.e_median, 1);
});

function positiveReach(c, e, mutate = () => {}) {
  return reportFixture((spec, metas) => {
    for (const meta of metas.filter((row) => row.case === 'c1')) {
      setFirst(meta, meta.repeat <= (meta.arm === 'C' ? c : e) ? spec.cases[1].expect : 'experts/Other/EXPERT.md');
    }
    mutate(spec, metas);
  });
}

test('report fixture 01: positive reach 3 of 3 against 0 of 3', () => {
  const verdict = positiveReach(3, 0);
  assert.deepEqual(verdict.lines.f.cases.c1, { kind: 'positive', c_first: 3, e_first: 0, c_runs: 3, pass: true });
  assert.equal(verdict.lines.f.pass, true);
  assert.equal(verdict.seam_passes, true);
  assert.deepEqual(verdict.reached_first, { C: { n1: 3, c1: 3 }, E: { n1: 3, c1: 0 } });
});

test('report fixture 02: positive reach 1 of 3 misses the majority', () => {
  const verdict = positiveReach(1, 0);
  assert.equal(verdict.lines.f.cases.c1.c_first, 1);
  assert.equal(verdict.lines.f.pass, false);
  assert.equal(verdict.seam_passes, false);
  for (const line of ['a', 'b', 'c', 'd', 'e']) assert.equal(verdict.lines[line].pass, true);
});

test('report fixture 03: positive reach 2 of 3 loses to 3 of 3', () => {
  const verdict = positiveReach(2, 3);
  assert.equal(verdict.lines.f.cases.c1.c_first, 2);
  assert.equal(verdict.lines.f.cases.c1.e_first, 3);
  assert.equal(verdict.lines.f.pass, false);
  assert.equal(verdict.seam_passes, false);
});

test('report fixture 04: opening the right primitive second misses', () => {
  const verdict = positiveReach(1, 0, (spec, metas) => {
    for (const meta of metas.filter((row) => row.case === 'c1' && row.arm === 'C' && row.repeat > 1)) {
      meta.opened.push(spec.cases[1].expect);
      meta.reached = true;
    }
  });
  assert.equal(verdict.reached.C.c1, 3);
  assert.equal(verdict.reached_first.C.c1, 1);
  assert.equal(verdict.lines.f.pass, false);
  assert.equal(verdict.seam_passes, false);
});

for (const opened of [true, false]) {
  test(`report fixture 05${opened ? 'a' : 'b'}: none case ${opened ? 'opens a primitive' : 'opens nothing'}`, () => {
    const verdict = reportFixture((_spec, metas) => {
      if (opened) setFirst(metas.find((meta) => meta.id === 'n1-C-1'), 'skills/Other/SKILL.md');
    });
    assert.deepEqual(verdict.lines.f.cases.n1, {
      kind: 'none', c_opened: [opened ? ['skills/Other/SKILL.md'] : [], [], []], pass: !opened,
    });
    assert.equal(verdict.reached_first.C.n1, opened ? 2 : 3);
    assert.equal(verdict.lines.f.pass, !opened);
    assert.equal(verdict.seam_passes, !opened);
  });
}

function toolSeam(spec, metas) {
  spec.kind = 'seam';
  spec.seam_action = 'wiser.decide.batch';
  for (const meta of metas) setFirst(meta, 'experts/Other/EXPERT.md');
}

test('report fixture 06a: a tool seam carries null reach', () => {
  const verdict = reportFixture(toolSeam);
  assert.equal(verdict.lines.f, null);
  assert.equal(verdict.reached_first, null);
  assert.equal(verdict.lines.d.rule, 'range');
  assert.equal(verdict.lines.e.rule, 'range');
});

test('report fixture 06b: a tool seam verdict is independent of reach', () => {
  const verdict = reportFixture(toolSeam);
  assert.equal(verdict.seam_passes, true);
  for (const line of ['a', 'b', 'c', 'd', 'e']) assert.equal(verdict.lines[line].pass, true);
});

test('report fixture 07: stale reached true cannot replace first-opened reach', () => {
  const verdict = positiveReach(0, 0, (_spec, metas) => {
    for (const meta of metas) meta.reached = true;
  });
  assert.equal(verdict.reached.C.c1, 3);
  assert.equal(verdict.reached_first.C.c1, 0);
  assert.equal(verdict.lines.f.pass, false);
  assert.equal(verdict.seam_passes, false);
});

function setMetric(metas, metric, cValue, eValue = 1) {
  for (const meta of metas) {
    meta.classifier_calls = 0;
    meta[metric === 'd' ? 'wall_ms' : 'usd'] = (meta.arm === 'C' ? cValue : eValue) * (metric === 'd' ? 1000 : 1);
  }
}

for (const [id, metric, factor, pass] of [
  ['08', 'd', 1, true], ['09', 'd', 1.2, true], ['10', 'd', 1.3, false],
  ['13a', 'e', 1, true], ['13b', 'e', 1.3, false],
  ['14a', 'd', 1.25, true], ['14b', 'e', 1.25, true],
]) {
  test(`report fixture ${id}: ${metric === 'd' ? 'wall time' : 'cost'} at ${factor} times`, () => {
    const verdict = reportFixture((_spec, metas) => setMetric(metas, metric, factor));
    assert.equal(verdict.lines[metric].pass, pass);
    assert.equal(verdict.seam_passes, pass);
  });
}

for (const [id, metric] of [['11', 'd'], ['13d', 'e']]) {
  test(`report fixture ${id}: ${metric} rejects a slower case despite a pooled pass`, () => {
    const verdict = reportFixture((_spec, metas) => {
      setMetric(metas, metric, 1);
      for (const meta of metas.filter((row) => row.case === 'c1' && row.arm === 'C')) {
        meta[metric === 'd' ? 'wall_ms' : 'usd'] *= 1.4;
      }
    });
    const line = verdict.lines[metric];
    assert.equal(line.pooled.pass, true);
    assert.ok(Math.abs(line.pooled.ratio - 1.2) < 1e-12);
    assert.equal(line.cases.c1.pass, false);
    assert.equal(line.cases.c1.ratio, 1.4);
    assert.equal(line.cases.n1.pass, true);
    assert.equal(line.fallback.pass, true);
    assert.equal(line.pass, false);
  });
}

for (const [id, metric, factor] of [['12', 'd', 2.01], ['13c', 'e', 2.01], ['14c', 'd', 2], ['14d', 'e', 2]]) {
  test(`report fixture ${id}: ${metric} fallback run at ${factor} times`, () => {
    const verdict = reportFixture((_spec, metas) => {
      setMetric(metas, metric, 1);
      metas.find((meta) => meta.id === 'c1-C-1')[metric === 'd' ? 'wall_ms' : 'usd'] *= factor;
    });
    const line = verdict.lines[metric];
    assert.equal(line.pooled.pass, true);
    assert.equal(line.cases.c1.pass, true);
    assert.equal(line.fallback.cases.c1.e_case_median, 1);
    assert.deepEqual(line.fallback.offenders, factor > 2 ? [{ id: 'c1-C-1', value: factor, limit: 2 }] : []);
    assert.equal(line.fallback.pass, factor <= 2);
    assert.equal(line.pass, factor <= 2);
    assert.equal(verdict.seam_passes, factor <= 2);
  });
}

for (const [id, factor, pass] of [['15a', 1, false], ['15b', 0.5, true]]) {
  test(`report fixture ${id}: a tool seam uses the wall-time range test at ${factor} times`, () => {
    const verdict = reportFixture((spec, metas) => {
      toolSeam(spec, metas);
      setMetric(metas, 'd', factor);
    });
    assert.equal(verdict.lines.d.pass, pass);
    assert.equal(verdict.lines.d.c_median, factor);
    assert.equal(verdict.lines.d.e_low, 1);
    assert.equal(verdict.seam_passes, pass);
  });
}

for (const [id, factor, pass] of [['15a', 1, false], ['15b', 0.5, true]]) {
  test(`R2 report fixture ${id}: a tool seam uses the cost range test at ${factor} times`, () => {
    const verdict = reportFixture((spec, metas) => {
      toolSeam(spec, metas);
      setMetric(metas, 'e', factor);
    });
    assert.equal(verdict.lines.e.rule, 'range');
    assert.equal(verdict.lines.e.pass, pass);
    assert.equal(verdict.lines.e.c_median, factor);
    assert.equal(verdict.lines.e.e_low, 1);
    assert.equal(verdict.seam_passes, pass);
  });
}

test('report fixture 16: bound figures use per-repeat medians and include classifier cost', () => {
  const verdict = reportFixture((spec, metas) => {
    spec.classifier_usd_per_call = 0.25;
    for (const meta of metas) {
      const value = (meta.case === 'n1' ? [1, 2, 10] : [1, 10, 2])[meta.repeat - 1];
      meta.wall_ms = value * 1000;
      meta.classifier_calls = meta.arm === 'C' ? 2 : 0;
      meta.usd = value - meta.classifier_calls * spec.classifier_usd_per_call;
    }
  });
  for (const metric of ['d', 'e']) {
    const line = verdict.lines[metric];
    assert.equal(line.rule, 'bound');
    assert.equal(line.bound, 1.25);
    assert.equal(line.fallback_factor, 2);
    assert.deepEqual(line.c_per_repeat, [1, 6, 6]);
    assert.deepEqual(line.e_per_repeat, [1, 6, 6]);
    assert.equal(line.c_median, 6);
    assert.equal(line.e_median, 6);
    assert.deepEqual(line.c_range, [1, 6]);
    assert.deepEqual(line.e_range, [1, 6]);
    assert.equal(line.pooled.ratio, 1);
    assert.equal(line.cases.c1.e_median, 2);
    assert.equal(line.fallback.cases.c1.e_case_median, 2);
  }
  assert.equal(verdict.lines.e.classifier_usd_per_call, 0.25);
});

for (const arm of ['C', 'E']) {
  for (const whole of [false, true]) {
    test(`report fixture 17: missing finite ${arm} values ${whole ? 'pooled' : 'on one case'} fail both bounds`, () => {
      const verdict = reportFixture((_spec, metas) => {
        for (const meta of metas.filter((row) => row.arm === arm && (whole || row.case === 'c1'))) {
          meta.wall_ms = null;
          meta.usd = null;
        }
      });
      for (const metric of ['d', 'e']) {
        const line = verdict.lines[metric];
        assert.equal(line.pooled.pass, false);
        assert.equal(line.cases.c1.pass, false);
        assert.equal(line.fallback.cases.c1.pass, false);
        assert.equal(line.pass, false);
      }
    });
  }
}

for (const metric of ['d', 'e']) {
  for (const arm of ['C', 'E']) {
    test(`report single missing ${metric} measurement in ${arm} fails every affected bound`, () => {
      const id = `c1-${arm}-1`;
      const verdict = reportFixture((_spec, metas) => {
        setMetric(metas, metric, 1);
        metas.find((meta) => meta.id === id)[metric === 'd' ? 'wall_ms' : 'usd'] = null;
      });
      const line = verdict.lines[metric];
      assert.deepEqual(line.missing, [id]);
      assert.deepEqual(line.pooled.missing, [id]);
      assert.deepEqual(line.cases.c1.missing, [id]);
      assert.equal(line.pooled.pass, false);
      assert.equal(line.cases.c1.pass, false);
      assert.equal(line.fallback.cases.c1.pass, false);
      assert.equal(line.fallback.pass, false);
      assert.equal(line.cases.n1.pass, true);
      assert.equal(line.fallback.cases.n1.pass, true);
      assert.equal(line.pass, false);
      assert.equal(verdict.seam_passes, false);
      assert.equal(verdict.lines[metric === 'd' ? 'e' : 'd'].pass, true);
    });
  }
}

test('report fixture 18: expect none alone is a none reach case', () => {
  const verdict = reportFixture((spec, metas) => {
    spec.cases[1].expect = 'none';
    for (const meta of metas.filter((row) => row.case === 'c1')) setFirst(meta, null);
  });
  assert.equal(verdict.lines.f.cases.c1.kind, 'none');
  assert.equal(verdict.lines.f.pass, true);
  assert.equal(verdict.reached_first.C.c1, 3);
  assert.equal(verdict.lines.b.pass, false);
  assert.equal(verdict.lines.b.cases.find((item) => item.id === 'c1').pass, false);
  assert.equal(verdict.seam_passes, false);
});

test('report expect none alone satisfies the at least one none case check', () => {
  const verdict = reportFixture((spec, metas) => {
    spec.cases = [spec.cases[1]];
    spec.cases[0].expect = 'none';
    metas.splice(0, metas.length, ...metas.filter((meta) => meta.case === 'c1'));
    for (const meta of metas) {
      setFirst(meta, null);
      meta.route_answer = 'none';
    }
  });
  assert.equal(verdict.lines.b.pass, true);
  assert.deepEqual(verdict.lines.b.cases, [{ id: 'c1', classifier_answers: ['none', 'none', 'none'], pass: true }]);
  assert.equal(verdict.lines.f.pass, true);
  assert.equal(verdict.seam_passes, true);
});

test('report fixture 19: no cases cannot pass reach', () => {
  const verdict = reportFixture((spec, metas) => {
    spec.cases = [];
    metas.length = 0;
  });
  assert.deepEqual(verdict.lines.f, { pass: false, cases: {} });
});

test('another session is attributed, a short-lived one included; a trial process stops the run', { timeout: 180000 }, () => {
  function prepare(ask) {
    const box = world();
    const tree = syntheticTree(join(box.parent, 'tree'));
    writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
    const classifier = classifierAt(join(box.parent, 'classifier'));
    writeSpec(box.work, validSpec(tree, classifier, {
      cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
    }));
    const ceiling = join(box.parent, 'ceiling.json');
    jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
    jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
    return box;
  }
  const other = prepare('PLANT_OTHER_SESSION\nAnswer none of the candidates.');
  const otherRun = runCli(['run', '--work', other.work], other.home, { WISER_TRIAL_HOST: hostPath, FAKE_LIVE_PID: String(process.pid) });
  assert.equal(otherRun.status, 0, otherRun.stderr);
  const otherSafety = JSON.parse(readFileSync(join(other.work, 'safety.json'), 'utf8'));
  for (const name of ['claude-code.json', 'audit.jsonl', 'connections.json']) {
    assert.ok(otherSafety.changed.some((p) => p.endsWith(name)), name);
    assert.ok(otherSafety.attributed.some((a) => a.path.endsWith(name)), name);
  }
  assert.deepEqual(otherSafety.stops, []);

  const live = prepare('PLANT_PRESENCE_LIVE\nAnswer none of the candidates.');
  const liveRun = runCli(['run', '--work', live.work], live.home, { WISER_TRIAL_HOST: hostPath, FAKE_LIVE_PID: String(process.pid) });
  assert.equal(liveRun.status, 0, liveRun.stderr);
  const liveSafety = JSON.parse(readFileSync(join(live.work, 'safety.json'), 'utf8'));
  assert.ok(liveSafety.changed.some((p) => p.endsWith('codex.json')));
  assert.deepEqual(liveSafety.stops, []);
  assert.equal(liveSafety.attributed.length, 1);
  assert.equal(liveSafety.attributed[0].pid, process.pid);

  // A short-lived gateway of another session is gone before any poll: not a trial process, so attributed.
  const dead = prepare('PLANT_PRESENCE_DEAD\nAnswer none of the candidates.');
  const deadRun = runCli(['run', '--work', dead.work], dead.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(deadRun.status, 0, deadRun.stderr);
  const deadSafety = JSON.parse(readFileSync(join(dead.work, 'safety.json'), 'utf8'));
  assert.deepEqual(deadSafety.stops, []);
  assert.ok(deadSafety.attributed.some((a) => a.path.endsWith('codex.json')));
  assert.ok(deadSafety.trial_processes_seen > 0);

  for (const marker of ['PLANT_PRESENCE_OURS']) {
    const box = prepare(`${marker}\nAnswer none of the candidates.`);
    const run = runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath });
    assert.equal(run.status, 1, `${marker} should stop`);
    assert.match(run.stderr, /codex\.json/);
    const safety = JSON.parse(readFileSync(join(box.work, 'safety.json'), 'utf8'));
    assert.ok(safety.stops.some((p) => p.endsWith('codex.json')));
    assert.equal(safety.attributed.length, 0);
  }
});

test('a root the person names keeps its own declaration; a template root is declared personal', { timeout: 180000 }, () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const ask = 'Answer none of the candidates.';
  writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
  const own = join(box.parent, 'own-root');
  mkdirSync(own, { recursive: true });
  writeFileSync(join(own, 'AGENTS.md'), '---\nroot: mine\ntype: org\nlayout: 3\nclassifier_refusal: no\n---\n\n# mine\n');
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, {
    root: own,
    cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
  }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const run = runCli(['run', '--work', box.work, '--keep-temp'], box.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(run.status, 0, run.stderr);
  const temp = JSON.parse(run.stdout).temp_dir;
  const roots = readdirSync(join(temp, 'roots'));
  const text = readFileSync(join(temp, 'roots', roots[0], 'AGENTS.md'), 'utf8');
  assert.match(text, /^root: mine$/m);
  assert.match(text, /^type: org$/m);
  rmSync(temp, { recursive: true, force: true });
});

test('report refuses an unparsed score or an invalid run', () => {
  for (const mutate of [
    (_spec, metas) => { metas.find((meta) => meta.arm === 'C').scores = null; },
    (_spec, metas) => { metas.find((meta) => meta.arm === 'E').valid = false; },
    'stale',
  ]) {
    const box = world();
    buildReport(box.work, mutate === 'stale' ? () => {} : mutate);
    if (mutate === 'stale') writeFileSync(join(box.work, 'blind', 'packets', 'o0000.md'), 'a changed deliverable');
    const run = runCli(['report', '--work', box.work], box.home);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, '');
    assert.match(run.stderr, /every planned run valid and fully scored/);
  }
});

test('removeProvenance drops sentences naming how a judgment was settled, in either arm', async () => {
  const { removeProvenance } = await import(pathToFileURL(trialPath).href);
  const out = removeProvenance('Revenue is highest in the West. The classifier called latitude a quantity. Units track revenue.\nThe automatic classifier was unavailable, so I judged the columns myself.\nA plain line.');
  assert.equal(out.removed, 2);
  assert.equal(/classifier/i.test(out.text), false);
  assert.match(out.text, /Revenue is highest in the West\./);
  assert.match(out.text, /Units track revenue\./);
  assert.match(out.text, /A plain line\./);
});

test('an on-arm run the classifier never answered is invalid, and a mid-run stop still judges the real home', { timeout: 180000 }, () => {
  for (const [marker, pattern] of [['NO_ANSWER', /did not answer in the on arm/], ['CONNECTOR_OK', /connector execute returned ok/]]) {
    const box = world();
    const tree = syntheticTree(join(box.parent, 'tree'));
    const ask = `${marker}\nAnswer none of the candidates.`;
    writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
    const classifier = classifierAt(join(box.parent, 'classifier'));
    writeSpec(box.work, validSpec(tree, classifier, {
      cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
    }));
    const ceiling = join(box.parent, 'ceiling.json');
    jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
    jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
    const run = runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath });
    assert.equal(run.status, 1, marker);
    assert.match(run.stderr, pattern);
    const safety = JSON.parse(readFileSync(join(box.work, 'safety.json'), 'utf8'));
    assert.match(String(safety.stopped_early), pattern);
    assert.ok(Array.isArray(safety.changed));
  }
});

test('an interrupt stops the host and the safety judgment still runs', { timeout: 180000 }, async () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const ask = 'SLEEP_LONG\nAnswer none of the candidates.';
  writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, {
    cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
  }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const captureDir = join(box.parent, 'captures');
  mkdirSync(captureDir, { recursive: true });
  const child = spawn(process.execPath, [trialPath, 'run', '--work', box.work], { env: envFor(box.home, { WISER_TRIAL_HOST: hostPath, TRIAL_CAPTURE_DIR: captureDir }) });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const started = Date.now();
  // Wait until the first host has started, which writes its capture before it sleeps.
  while (readdirSync(captureDir).length === 0 && Date.now() - started < 60000) {
    await new Promise((r) => setTimeout(r, 200));
  }
  await new Promise((r) => setTimeout(r, 500));
  child.kill('SIGTERM');
  const code = await new Promise((r) => child.on('close', r));
  assert.equal(code, 1, stderr);
  assert.match(stderr, /interrupted by SIGTERM/);
  const safety = JSON.parse(readFileSync(join(box.work, 'safety.json'), 'utf8'));
  assert.match(String(safety.stopped_early), /interrupted by SIGTERM/);
  assert.ok(Date.now() - started < 30000, 'the host was stopped, not waited out');
});

test('routeReply reads the classifier answer from the route hook reply, none when it printed nothing', async () => {
  const { routeReply } = await import(pathToFileURL(trialPath).href);
  const event = (stdout) => JSON.stringify({ type: 'system', subtype: 'hook_response', hook_event: 'UserPromptSubmit', stdout, output: stdout });
  const line = 'WISER routing (classifier): experts/Marketing Strategist/EXPERT.md, p=1. Load that file unless the request names another.';
  const picked = routeReply([event(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: line } }))].join('\n'));
  assert.deepEqual(picked, { observed: true, answer: 'experts/Marketing Strategist/EXPERT.md', p: 1 });
  assert.deepEqual(routeReply(event('')), { observed: true, answer: 'none', p: null });
  assert.deepEqual(routeReply(JSON.stringify({ type: 'system', subtype: 'hook_response', hook_event: 'SessionStart', stdout: '' })), { observed: false, answer: null, p: null });
});

test('a run whose stream lacks the route hook reply is invalid; an off-arm route is invalid', { timeout: 180000 }, () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const ask = 'NO_HOOK_EVENT\nAnswer none of the candidates.';
  writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, {
    cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
  }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const run = runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /route hook reply is not in the stream/);
});

test('a below_threshold routing answer is the classifier answering none, and the run is valid', { timeout: 180000 }, () => {
  const box = world();
  const tree = syntheticTree(join(box.parent, 'tree'));
  const ask = 'BELOW_THRESHOLD\nAnswer none of the candidates.';
  writeFileSync(join(tree, 'trial-open.json'), `${JSON.stringify({ [ask]: { expect: 'none', via: 'read' } })}\n`);
  const classifier = classifierAt(join(box.parent, 'classifier'));
  writeSpec(box.work, validSpec(tree, classifier, {
    cases: [{ id: 'none', ask, expect: 'none', rubric: [{ id: 'N1', text: 'It answers none.' }], none: true, none_item: 'N1' }],
  }));
  const ceiling = join(box.parent, 'ceiling.json');
  jsonOut(runCli(['ceiling', '--ceiling-file', ceiling, '--usd', '100'], box.home));
  jsonOut(runCli(['plan', '--work', box.work, '--ceiling-file', ceiling], box.home));
  const run = runCli(['run', '--work', box.work], box.home, { WISER_TRIAL_HOST: hostPath });
  assert.equal(run.status, 0, run.stderr);
  const meta = JSON.parse(readFileSync(join(box.work, 'runs', 'none-C-1', 'meta.json'), 'utf8'));
  assert.equal(meta.valid, true);
  assert.equal(meta.route_answer, 'none');
});

test('keyscan is clean, finds a planted key, and fails closed with no value', () => {
  const box = world();
  writeFileSync(join(box.work, 'note.txt'), 'nothing to see\n');
  const clean = jsonOut(runCli(['keyscan', '--work', box.work, '--key-file', box.key], box.home));
  assert.equal(clean.verdict, 'clean');
  assert.equal(clean.controls.memory, true);
  assert.equal(clean.controls.plant, true);
  assert.equal(clean.hits, 0);
  assert.equal(clean.key_length, FAKE_KEY.length);
  assert.equal(clean.key_sha256_12.length, 12);
  assert.equal(existsSync(join(box.work, '.wiser-trial-keyscan-plant')), false);
  assert.equal(secretHits(box.work).length, 0);

  const hitBox = world();
  const extra = join(hitBox.parent, 'extra');
  mkdirSync(extra);
  writeFileSync(join(extra, 'note.txt'), `prefix ${FAKE_KEY} suffix\n`);
  const hit = runCli(['keyscan', '--work', hitBox.work, '--key-file', hitBox.key, extra], hitBox.home);
  assert.equal(hit.status, 1);
  assert.equal(hit.stdout, '');
  const hitBody = JSON.parse(hit.stderr);
  assert.equal(hitBody.verdict, 'hit');
  assert.equal(hitBody.hits, 1);
  assert.ok(hitBody.hit_paths[0].endsWith(`${join('extra', 'note.txt')}`) || hitBody.hit_paths[0].endsWith('note.txt'));
  assert.equal(hit.stderr.includes(FAKE_KEY), false);

  const empty = world();
  writeFileSync(empty.key, 'WISER_AUTH_PROVIDER_KEY=\nWISER_USER_ID=\nWISER_CLASSIFIER_KEY=\n');
  const failed = runCli(['keyscan', '--work', empty.work, '--key-file', empty.key], empty.home);
  assert.equal(failed.status, 1);
  assert.equal(failed.stdout, '');
  const failedBody = JSON.parse(failed.stderr);
  assert.equal(failedBody.verdict, 'instrument_failed');
  assert.equal(failedBody.key_length, 0);
  assert.equal(failed.stderr.includes(FAKE_KEY), false);
});
