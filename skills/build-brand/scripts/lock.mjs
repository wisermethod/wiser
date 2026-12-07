#!/usr/bin/env node
// Built-ins only. standards/script-contract.md governs this command.
import { readFileSync, writeFileSync, realpathSync, lstatSync, statSync, readdirSync, mkdirSync, renameSync, linkSync, unlinkSync, rmSync } from 'node:fs';
import { dirname, basename, resolve, relative, isAbsolute, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { validateOwnColours } from './own-colours.mjs';

const SKILL = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const TAPS = join(SKILL, 'parts/taps.json');
export const HEADINGS = ['Color', 'Typography', 'Layout Habits', 'Source Assets and Templates', 'Prohibitions', 'Foundation', 'Words', 'Visual Personality', 'Brand Board', 'Mark', 'Imagery and Illustration', 'Icons and Graphic Elements'];
const BRAND_WORK_DECLARATION = `# Brand work

This is a project. It is complete when the brand is locked in the owning root's design file.

A stopped run is unfinished. The next sitting starts at the resume pointer kept here.

This folder keeps source notes, selector inputs and outputs, selections and board specs, looks and board pages, the resume pointer, lock inputs, final style files and the brand direction page. The \`fonts/\` folder holds the chosen brand's font files and their licence files.
`;
const ROLES = { ground: 'Main page', panel: 'Supporting surfaces', text: 'Paragraphs and names', headline: 'Headlines', smallPrint: 'Small print on ground', deep: 'Retained deep role', pop: 'Primary action surface (pop colour)', onPop: 'Text on primary action', mark: 'Graphic accent', cardFront: 'Card front', cardFrontText: 'Card front text', cardFrontSmallPrint: 'Card front small print', cardBack: 'Card back', cardBackText: 'Card back text', cardBackMark: 'Card back graphic accent', sub: 'Secondary text', note: 'Notes', panelSmallPrint: 'Small print on supporting surfaces', hairline: 'Decorative hairline' };
export const SCALE = Object.freeze({ base: 16, ratio: 1.25, levels: { caption: -1, body: 0, subheading: 1, heading: 2, display: 3 }, lines: { caption: 1.4, body: 1.5, subheading: 1.35, heading: 1.2, display: 1.1 } });
const HELP = `Write the settled brand outputs from one assembled, locked board.
Usage: node lock.mjs --spec <absolute.json> --answers <absolute.json>
                     --root <absolute directory> --design <absolute.md>
                     --work <absolute directory> [--replace] [--caller]
       node lock.mjs help
Options:
  --spec       assemble.mjs's board JSON in the owning root (not a selection).
  --answers    Answers JSON in the owning root, including lock.confirmed, board, question,
               specSha256 and contactSheetPassed; schema in parts/parts.md.
  --root       Existing owning root. All destinations must stay inside it.
  --design     The root's resolved Provides design binding; no guessed path.
  --work       Brand work directory, beside the boards. Writes palette.css,
               typography.css, brand-direction.html and copies of external fonts here.
               Creates the brand work AGENTS.md if absent.
  --replace    Permit replacing a complete design; archive originals first.
  --caller     Leave Onboarding and Per-key close design state to the caller.
  --help, -h   Show usage without reading files.
Also updates existing work/onboarding/verification.md design records.
Without --caller, updates existing AGENTS.md Onboarding and
work/onboarding/run-record.md Per-key close design state too.
Archives: beside each replaced output in zArchive/YY-MM-DD Vn - original,
or answers.paths.archive when the root declares a different archive home.
No packages, configuration, installs, stdin or network. Unknown flags fail.
Success: one JSON object (files, headings, readBack, elapsedMs), exit 0.
Failure: JSON on stderr only, exit 1. All inputs are validated before writing.`;
const fail = (at, why) => { throw new Error(`${at}: ${why}. Correct the input; see lock.mjs --help.`); };
const own = (o, k) => Object.hasOwn(o, k);
const inside = (a, b) => { const r = relative(a, b); return !r || (!isAbsolute(r) && r !== '..' && !r.startsWith(`..${sep}`)); };
function str(v, at) { if (typeof v !== 'string' || !v.trim() || /[\x00-\x1f\u2028\u2029]/.test(v)) fail(at, 'expected non-empty single-line text'); return v; }
function obj(v, at) { if (!v || typeof v !== 'object' || Array.isArray(v)) fail(at, 'expected an object'); return v; }
function closed(v, keys, at) { obj(v, at); for (const key of Object.keys(v)) if (!keys.includes(key)) fail(`${at}.${key}`, 'unknown field'); return v; }
function arr(v, at) { if (!Array.isArray(v)) fail(at, 'expected an array (empty when none)'); return v; }
function num(v, at, min = 0, max = 1000) { if (!Number.isFinite(v) || v < min || v > max) fail(at, `expected a number from ${min} to ${max}`); return v; }
const md = (s) => String(s).replace(/[\\`*_{}\[\]<>|#]/g, '\\$&');
const html = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const comment = (s) => String(s).replace(/\*\//g, '* /').replace(/[\r\n]/g, ' ');
const cssString = (s) => JSON.stringify(s).replace(/</g, '\\3c ');
const TYPE_SIZES = ['display', 'middle', 'small'];
const variationCSS = (axes) => axes ? Object.entries(axes).map(([axis, value]) => `${cssString(axis)} ${value}`).join(', ') : 'normal';
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function validateTypeSettings(settings, at) {
  if (settings.variations != null) {
    obj(settings.variations, `${at}.variations`);
    if (!Object.keys(settings.variations).length) fail(`${at}.variations`, 'expected non-empty axes or null');
    for (const [axis, value] of Object.entries(settings.variations)) {
      if (!/^[A-Za-z]{4}$/.test(axis)) fail(`${at}.variations`, 'axis must be four letters');
      num(value, `${at}.variations.${axis}`, -1e6, 1e6);
    }
  }
  if (own(settings, 'opticalSizing') && !['auto', 'none'].includes(settings.opticalSizing)) fail(`${at}.opticalSizing`, 'use auto or none');
}

// Match Contact Sheet's size-then-face fallback, retaining the exact field
// that supplied each setting rather than attributing inherited axes to a size.
function typeSettings(b) {
  return Object.entries(b.type).flatMap(([role, face]) => ['default', ...TYPE_SIZES].map((size) => {
    const field = `type.${role}`, settings = size === 'default' ? face : face.sizes[size];
    const at = size === 'default' ? field : `${field}.sizes.${size}`;
    return { role, size, weight: settings.weight, weightField: `${at}.weight`,
      variations: settings.variations ?? face.variations ?? null,
      variationsField: settings.variations != null ? `${at}.variations` : `${field}.variations`,
      opticalSizing: settings.opticalSizing ?? face.opticalSizing,
      opticalField: own(settings, 'opticalSizing') ? `${at}.opticalSizing` : `${field}.opticalSizing` };
  }));
}
function typeDeclarations(setting, ref) {
  const cite = (field) => `/* ${comment(ref)}.${field} */`;
  const values = [`font-family: var(--font-${setting.role});`];
  if (setting.weight != null) values.push(`font-weight: ${setting.weight}; ${cite(setting.weightField)}`);
  values.push(`font-variation-settings: ${variationCSS(setting.variations)};`);
  for (const axis of Object.keys(setting.variations || {})) values.push(cite(`${setting.variationsField}.${axis}`));
  values.push(setting.opticalSizing != null
    ? `font-optical-sizing: ${setting.opticalSizing}; ${cite(setting.opticalField)}`
    : 'font-optical-sizing: auto; /* Working need: reset inherited optical sizing to the browser default */');
  return values.join(' ');
}
function typeRule(setting, ref) { return `.type-${setting.role}-${setting.size} { ${typeDeclarations(setting, ref)} }`; }

// Resolve even nonexistent descendants; a dangling symlink never earns clearance.
export function canonical(candidate) {
  if (typeof candidate !== 'string' || !isAbsolute(candidate) || candidate.includes('\0')) fail('path', 'supply an absolute local path');
  let head = resolve(candidate); const tail = [];
  for (;;) {
    try {
      lstatSync(head);
      try { return join(realpathSync(head), ...tail); } catch { fail('path', 'broken symbolic link or unreadable ancestor'); }
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      const parent = dirname(head); if (parent === head) fail('path', 'cannot canonicalize');
      tail.unshift(basename(head)); head = parent;
    }
  }
}
function screen(p, destination = false) {
  const result = canonical(p);
  if (result.split(sep).some((part) => /^\.env(?:\.|$)/i.test(part))) fail('path', 'protected .env path');
  if (destination && inside(SKILL, result)) fail('path', 'destination is inside this skill; choose the owning root');
  return result;
}
function read(p) { try { if (!statSync(p).isFile()) fail('path', 'expected regular file'); return readFileSync(p, 'utf8'); } catch (e) { if (e.message?.includes('--help')) throw e; fail('path', 'file is absent or unreadable'); } }
function existing(p) { try { return statSync(p); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }
function json(bytes, at) { try { return JSON.parse(bytes); } catch { fail(at, 'invalid JSON'); } }
function valueAt(input, field) { return field.split('.').reduce((v, k) => v?.[k], input); }
function options(argv) {
  const flags = ['--spec', '--answers', '--root', '--design', '--work'];
  const booleans = ['--replace', '--caller'];
  for (const v of argv) if (v.startsWith('-') && ![...flags, ...booleans, '--help', '-h'].includes(v)) fail(v, 'unknown option');
  if (!argv.length || argv.includes('--help') || argv.includes('-h') || (argv.length === 1 && argv[0] === 'help')) return null;
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i]; if (![...flags, ...booleans].includes(flag)) fail(flag, 'unexpected argument');
    if (own(out, flag)) fail(flag, 'duplicate option');
    out[flag] = booleans.includes(flag) ? true : str(argv[++i], flag);
  }
  for (const flag of flags) if (!out[flag]) fail(flag, 'required option');
  return out;
}

export function designState(bytes) {
  if (bytes == null) return 'absent';
  if (/^(?:state:\s*)?provisional\b/im.test(bytes)) return 'incomplete';
  const sections = [...bytes.matchAll(/^## (.+)\r?\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)];
  const full = HEADINGS.every((h) => {
    const matches = sections.filter((s) => s[1] === h);
    return matches.length === 1 && matches[0][2].trim() && !/^\*[^*].*\*\s*$/m.test(matches[0][2]);
  });
  const answered = sections.some((s) => s[2].replace(/\[(?:Not available|Unverified|Estimated|Verified)[^\]]*\]/g, '').trim());
  return full && answered ? 'complete' : 'incomplete';
}

function validate(spec, a, bytes, tapData) {
  obj(spec, 'spec'); obj(a, 'answers');
  if (spec.layout !== 'board' || !Array.isArray(spec.boards)) fail('spec', 'unassembled spec; run assemble.mjs first');
  const lock = closed(a.lock, ['confirmed', 'contactSheetPassed', 'specSha256', 'board', 'question'], 'lock');
  if (lock.confirmed !== true || lock.contactSheetPassed !== true) fail('lock', 'unlocked or unchecked board; record the member lock and passed Contact Sheet checks');
  if (lock.specSha256 !== sha256(bytes)) fail('lock.specSha256', 'lock does not identify these exact spec bytes');
  str(lock.question, 'lock.question');
  const matches = spec.boards.filter((b) => b.number === lock.board);
  if (matches.length !== 1) fail('lock.board', 'must identify exactly one board');
  const b = matches[0]; const index = spec.boards.indexOf(b);
  for (const k of ['name', 'sentence']) str(a[k], k);
  if (!['personal', 'org', 'client', 'department'].includes(a.type)) fail('type', 'use personal, org, client or department');
  if (a.type !== 'personal' && !a.provenance) fail('provenance', 'name the person who answered with register and by');
  if (a.provenance) { closed(a.provenance, ['register', 'by'], 'provenance'); if (!['Firsthand', 'Secondhand', 'Public statement'].includes(a.provenance.register)) fail('provenance.register', 'unknown sourcing register'); str(a.provenance.by, 'provenance.by'); }
  if (a.type !== 'personal' && a.provenance.by.trim().toLowerCase() === a.name.trim().toLowerCase()) fail('provenance.by', 'name the person who answered, rather than the brand itself');
  if (a.paths) closed(a.paths, ['archive'], 'paths');
  arr(a.words, 'words'); if (!a.words.length) fail('words', 'supply the chosen words');
  a.words.forEach((w, i) => { closed(w, ['word', 'not'], `words.${i}`); str(w.word, `words.${i}.word`); str(w.not, `words.${i}.not`); });
  obj(a.taps, 'taps');
  for (const q of tapData.questions) if (!q.options.some((v) => v.id === a.taps[q.id])) fail(`taps.${q.id}`, 'use an option id from parts/taps.json');
  for (const k of Object.keys(a.taps)) if (!tapData.questions.some((q) => q.id === k)) fail(`taps.${k}`, 'unknown question');
  if (a.carried) {
    if (a.type !== 'personal') fail('carried', 'only a personal brand carries a place from the voice coach');
    const place = closed(closed(a.carried, ['place'], 'carried').place, ['file', 'question'], 'carried.place');
    if (!/^\d{4}-\d{2}-\d{2}( V\d+)? voice answers\.md$/.test(String(place.file))) fail('carried.place.file', 'name the voice answers file as C14 gives it');
    if (place.question !== 'P12') fail('carried.place.question', 'a carried place comes from P12');
    if (!['coffee-shop', 'hotel-lobby', 'design-workshop', 'spa'].includes(a.taps.place)) fail('taps.place', 'a carried place is one of the places P12 shares with T9');
  }
  const offParts = [...Object.keys(tapData.axes), ...Object.values(tapData.axes).flat(), 'darkLed', 'brightColour', ...Object.values(a.taps)];
  arr(a.off ?? [], 'off').forEach((v) => { if (!offParts.includes(v)) fail('off', 'use a selected option id, axis or pole from taps.json'); });
  if (new Set(a.off ?? []).size !== (a.off ?? []).length) fail('off', 'duplicate read-back part');
  const unavailable = closed(a.unavailable || {}, ['readBack', 'looks', 'rounds', 'photoRules'], 'unavailable');
  for (const k of ['readBack', 'looks', 'rounds']) {
    if (a[k] == null) str(unavailable[k], `unavailable.${k}`);
    else if (k === 'readBack') { closed(a[k], ['text', 'confirmed'], k); str(a[k].text, 'readBack.text'); if (a[k].confirmed !== true) fail(k, 'read-back must be confirmed'); }
    else arr(a[k], k);
  }
  if (a.looks) { a.looks.forEach((look, i) => str(look, `looks.${i}`)); if (new Set(a.looks).size !== a.looks.length) fail('looks', 'duplicate whole look'); }
  if (a.rounds) a.rounds.forEach((r, i) => { closed(r, ['question', 'steer'], `rounds.${i}`); str(r.question, `rounds.${i}.question`); str(r.steer, `rounds.${i}.steer`); });
  if (a.type !== 'personal') for (const k of ['audience', 'promise', 'finalSay']) str(a[k], k);
  if (a.type === 'personal') for (const k of ['audience', 'promise']) if (a[k] != null) str(a[k], k);
  // Fixed bank ids are known here; page ids and the dated record come from
  // the saved sitting, never from positions in a filtered picks array.
  if (!own(a, 'answerNumbers')) fail('answerNumbers', 'supply the recorded answer map (null only for the legacy layout with no authorised answers record)');
  if (a.answerNumbers !== null) {
    const numbers = closed(a.answerNumbers, ['file', 'looks', 'rounds', 'board', 'audience', 'promise'], 'answerNumbers');
    if (a.type === 'personal' && Object.values(numbers).flat().some(id => id === 'O1' || id === 'O2')) fail('answerNumbers', 'O1 and O2 are not personal design answers; use the recorded personal answer ids');
    if (!/^\d{4}-\d{2}-\d{2}( V[2-9]\d*| V1\d+)? design answers\.md$/.test(String(numbers.file))) fail('answerNumbers.file', 'name the dated design answers record as C14 gives it');
    if (!/^C[1-9]\d*$/.test(String(numbers.board))) fail('answerNumbers.board', 'name the recorded boards page containing the locked pick');
    for (const [field, prefix] of [['looks', 'L'], ['rounds', 'C']]) {
      arr(numbers[field], `answerNumbers.${field}`);
      if (numbers[field].length !== (a[field] || []).length) fail(`answerNumbers.${field}`, 'supply one recorded page number per entry, retaining same-page picks');
      for (const id of numbers[field]) if (!new RegExp(`^${prefix}[1-9]\\d*$`).test(id)) fail(`answerNumbers.${field}`, `use recorded ${prefix}<n> page numbers`);
    }
    for (const field of ['audience', 'promise']) {
      if (own(numbers, field)) {
        if (a.type !== 'personal' || !/^[A-Z][1-9]\d*[a-z]?$/.test(numbers[field])) fail(`answerNumbers.${field}`, 'only personal sourced statements may name their recorded answer number');
      }
      if (a.type === 'personal' && a[field] && !numbers[field]) fail(`answerNumbers.${field}`, 'name the answer recorded for this sourced personal statement');
    }
  }
  arr(a.assets, 'assets').forEach((asset, i) => { closed(asset, ['path', 'governs', 'kind'], `assets.${i}`); for (const k of ['path', 'governs', 'kind']) str(asset[k], `assets.${i}.${k}`); });
  str(b.name, 'board.name'); num(b.buttonRadius, 'buttonRadius', 0, 100);
  if (!['light', 'dark'].includes(b.primaryMode)) fail('primaryMode', 'use light or dark');
  obj(b.palette, 'palette');
  for (const mode of ['light', 'dark']) {
    obj(b.palette[mode], `palette.${mode}`);
    for (const role of Object.keys(ROLES)) if (!/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(b.palette[mode][role])) fail(`palette.${mode}.${role}`, 'missing assembled opaque sRGB role');
    for (const role of Object.keys(b.palette[mode])) if (!own(ROLES, role)) fail(`palette.${mode}.${role}`, 'unknown colour role');
  }
  arr(b.palette.swatches, 'palette.swatches').forEach((s) => { str(s.name, 'swatch.name'); str(s.role, 'swatch.role'); if (!own(ROLES, s.key)) fail('swatch.key', 'unknown role'); num(s.share, 'swatch.share', 0, 100); });
  if(own(a,'ownColours')) {
    const built=validateOwnColours(a.ownColours);
    for(const mode of ['light','dark']) for(const role of Object.keys(ROLES)) {
      if(b.palette[mode][role]!==built.kept.palette.overrides[mode][role])fail('ownColours',`locked ${mode}.${role} differs from the filed set`);
    }
  }
  for (const mode of ['light', 'dark']) if (b.palette.modeSwatches?.[mode]) arr(b.palette.modeSwatches[mode], `modeSwatches.${mode}`).forEach((s) => { str(s.name, 'swatch.name'); str(s.role, 'swatch.role'); if (!own(ROLES, s.key)) fail('swatch.key', 'unknown role'); num(s.share, 'swatch.share', 0, 100); });
  closed(b.type, ['heading', 'body', 'handwriting'], 'type');
  for (const role of ['heading', 'body', ...(own(b.type, 'handwriting') ? ['handwriting'] : [])]) {
    const f = obj(b.type[role], `type.${role}`);
    validateTypeSettings(f, `type.${role}`);
    closed(f.sizes, TYPE_SIZES, `type.${role}.sizes`);
    for (const k of ['family', 'licence', 'description', 'sample']) str(f[k], `type.${role}.${k}`);
    arr(f.files, `type.${role}.files`); if (!f.files.length) fail(`type.${role}.files`, 'missing assembled font files');
    for (const file of f.files) { str(file.path, 'font.path'); if (!isAbsolute(file.path)) fail('font.path', 'unassembled relative font path'); if (file.style !== 'normal') fail('font.style', 'only normal supported'); if (Array.isArray(file.weight)) { if (file.weight.length !== 2 || file.weight[0] > file.weight[1]) fail('font.weight', 'expected ordered bounds'); file.weight.forEach((w) => num(w, 'font.weight', 1)); } else num(file.weight, 'font.weight', 1); }
    for (const size of TYPE_SIZES) { obj(f.sizes?.[size], `type.${role}.sizes.${size}`); num(f.sizes[size].weight, 'font size weight', 1); validateTypeSettings(f.sizes[size], `type.${role}.sizes.${size}`); }
  }
  if (new Set([b.type.heading.family, b.type.body.family]).size > 2) fail('type', 'at most two primary families');
  obj(b.graphics, 'graphics'); str(b.graphics.title, 'graphics.title'); str(b.graphics.description, 'graphics.description'); str(b.graphics.hero?.shape, 'graphics.hero.shape');
  arr(b.graphics.legend, 'graphics.legend').forEach((s) => { str(s.name, 'legend.name'); str(s.use, 'legend.use'); });
  for (const k of ['pattern', 'texture']) { obj(b.graphics[k], `graphics.${k}`); for (const mode of ['light', 'dark']) num(b.graphics[k].strength?.[mode], `${k}.strength.${mode}`, 0, 1); }
  num(b.graphics.pattern.angle, 'pattern.angle', -180, 180);
  obj(b.content, 'content');
  if (b.content.brandName !== a.name) fail('name', 'answer differs from locked board content.brandName');
  // Board headlines may split the adopted sentence over headline and body.
  if (![b.content.sentence, `${b.content.sentence}, ${b.content.body}`.replace(/, And /, ', and ')].includes(a.sentence)) fail('sentence', 'answer differs from locked board sentence/body');
  if (!Array.isArray(b.words) || a.words.length !== b.words.length || a.words.some((w, i) => w.word !== b.words[i]?.word || w.not !== b.words[i]?.not)) fail('words', 'answers differ from locked board words');
  if (!b.content.photoRules) str(unavailable.photoRules, 'unavailable.photoRules'); else str(b.content.photoRules, 'content.photoRules');
  if (b.content.never) arr(b.content.never, 'content.never').forEach((v) => str(v, 'content.never'));
  obj(b.monogram, 'monogram');
  return { b, index };
}

function paletteCSS(b, ref) {
  const rows = [`/* Settled locked roles. Values unchanged. Source: ${comment(ref)}. */`, ':root {'];
  for (const mode of ['light', 'dark']) for (const role of Object.keys(ROLES)) rows.push(`  --locked-${mode}-${kebab(role)}: ${b.palette[mode][role]}; /* ${ROLES[role]}; ${comment(ref)}.palette.${mode}.${role} */`);
  rows.push('}');
  const aliases = (mode, selector) => `${selector} {\n${Object.keys(ROLES).map((role) => `  --brand-${kebab(role)}: var(--locked-${mode}-${kebab(role)}); /* ${ROLES[role]} */`).join('\n')}\n}`;
  rows.push(aliases(b.primaryMode, ':root'), '@media (prefers-color-scheme: dark) {', aliases('dark', '  :root:not([data-theme="light"])'), '}', aliases('light', '[data-theme="light"]'), aliases('dark', '[data-theme="dark"]'));
  return rows.join('\n') + '\n';
}
function lockedFonts(board, root, typography) {
  const parts = join(SKILL, 'parts');
  const pack = join(parts, 'fonts'), realPack = canonical(pack);
  const library = json(read(join(parts, 'parts.json')), 'parts library');
  const pinned = new Map(Object.values(library.fonts).flatMap(family =>
    family.files.map(file => [file.path, { file, family }])));
  const copies = new Map(), addresses = new Map(), kept = new Set();
  function copy(name, source, expected) {
    const key = name.normalize('NFC').toLowerCase();
    const previous = copies.get(key);
    if (previous && (previous.source !== source || previous.name !== name)) {
      fail('font.path', 'different sources or spellings share a font destination');
    }
    if (!existing(source)?.isFile()) fail('font.path', 'locked font or licence is absent; restore the checked board font');
    const bytes = previous?.bytes ?? readFileSync(source);
    if (expected && sha256(bytes) !== expected) fail('font.path', 'locked font or licence SHA-256 differs from parts.json');
    copies.set(key, { name, source, bytes });
  }
  for (const face of Object.values(board.type)) for (const file of face.files) {
    const source = screen(file.path);
    if (!existing(source)?.isFile()) fail('font.path', 'locked font is absent; restore the checked board font');
    let target = source;
    if (inside(root, source)) kept.add(source);
    else {
      const original = resolve(file.path);
      const marker = `${sep}skills${sep}build-brand${sep}parts${sep}fonts${sep}`;
      const offset = original.lastIndexOf(marker);
      const packRoot = inside(pack, original) ? pack : inside(realPack, source) ? realPack
        : offset < 0 ? null : original.slice(0, offset + marker.length);
      const packSource = packRoot === realPack && !inside(pack, original) ? source : original;

      let name;
      if (packRoot !== null) {
        const packPath = relative(packRoot, packSource);
        const entry = pinned.get('fonts/' + packPath.split(sep).join('/'));
        if (!entry) fail('font.path', 'library font is absent from parts.json');
        const { family } = entry;
        if (![entry.file.sha256, family.licenceSha256].every(hash => /^[a-f0-9]{64}$/.test(hash))) {
          fail('font.path', 'parts.json must pin the font and licence SHA-256');
        }
        name = packPath;
        copy(name, source, entry.file.sha256);
        const licence = family.licenceFile.slice('fonts/'.length);
        copy(join(dirname(name), basename(licence)), screen(resolve(packRoot, licence)), family.licenceSha256);
      } else {
        if (/[\/\\]/.test(face.family) || /^\.{1,2}$|^\.env(?:\.|$)/i.test(face.family)) {
          fail('font.family', 'use a family name that can name one directory');
        }
        name = join(face.family, basename(source));
        copy(name, source);
      }
      target = join(dirname(typography), 'fonts', name);
    }
    const address = relative(dirname(typography), target).split(sep).map(segment =>
      encodeURIComponent(segment).replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase())).join('/');
    addresses.set(file, address);
  }
  return { copies: [...copies.values()], addresses, kept };
}

function typographyCSS(b, ref, addresses) {
  const rows = [`/* Working need: lock.mjs SCALE, 16px base x 1.25^step; five fixed levels.`, `   Sizes above body use equal-bound rem clamps; no unchosen responsive ratio.`, `   Line heights add .05 in dark. Families/weights/licences: ${comment(ref)}.type. */`];
  for (const [role, f] of Object.entries(b.type)) {
    if (!['heading', 'body', 'handwriting'].includes(role)) continue;
    rows.push(`/* ${role}: ${comment(f.licence)}; ${comment(ref)}.type.${role}.licence */`);
    for (const file of f.files) rows.push(`@font-face { font-family: ${cssString(f.family)}; src: url(${cssString(addresses.get(file))}); font-weight: ${Array.isArray(file.weight) ? file.weight.join(' ') : file.weight}; font-style: normal; font-display: swap; }`);
  }
  rows.push(':root {');
  for (const role of ['heading', 'body', ...(b.type.handwriting ? ['handwriting'] : [])]) rows.push(`  --font-${role}: ${cssString(b.type[role].family)}; /* ${comment(ref)}.type.${role}.family */`);
  for (const [name, step] of Object.entries(SCALE.levels)) {
    const size = SCALE.ratio ** step, rem = `${size}rem`;
    rows.push(`  --text-${name}: ${step > 0 ? `clamp(${rem}, ${rem}, ${rem})` : rem}; /* Working need: SCALE step ${step} */`);
    for (const [mode, extra] of [['light', 0], ['dark', .05]]) rows.push(`  --type-line-${name}-${mode}: ${(SCALE.lines[name] + extra).toFixed(2)}; /* Working need: SCALE.lines.${name} */`);
  }
  for (const [key, role, size] of [['body', 'body', 'middle'], ['strong', 'body', 'display'], ['heading', 'heading', 'middle'], ['display-light', 'heading', 'display'], ['display-dark', 'heading', 'display']]) rows.push(`  --weight-${key}: ${b.type[role].sizes[size].weight}; /* ${comment(ref)}.type.${role}.sizes.${size}.weight */`);
  rows.push('  --text-ui: 1rem; /* Working need: essential controls stay at 16px */', '  --tracking-body: 0; /* Working need: reading text */', '  --tracking-heading: -0.01em; /* Working need: heading hierarchy */', '  --tracking-caption: 0.05em; /* Working need: optional metadata */', '  --measure-body: 65ch; /* Working need: readable line length */', '  --measure-heading: 18ch; /* Working need: short headings */', '  --rhythm-base: calc(var(--text-body) * var(--line-body)); /* Working need: body line */', ...[2, 3, 4].map((n) => `  --rhythm-${n}: calc(var(--rhythm-base) * ${n}); /* Working need: body rhythm */`), '}');
  const aliases = (mode, selector) => `${selector} {\n${Object.keys(SCALE.levels).map((n) => `  --line-${n}: var(--type-line-${n}-${mode});`).join('\n')}\n  --weight-display: var(--weight-display-${mode});\n  --rhythm-base: calc(var(--text-body) * var(--line-body));\n${[2, 3, 4].map((n) => `  --rhythm-${n}: calc(var(--rhythm-base) * ${n});`).join('\n')}\n}`;
  rows.push(aliases(b.primaryMode, ':root'), '@media (prefers-color-scheme: dark) {', aliases('dark', '  :root:not([data-theme="light"])'), '}', aliases('light', '[data-theme="light"]'), aliases('dark', '[data-theme="dark"], .type-on-dark'));
  rows.push(...typeSettings(b).map((setting) => typeRule(setting, ref)));
  return rows.join('\n') + '\n';
}

function makeDocuments(spec, a, index, paths, tapData) {
  const b = spec.boards[index], prefix = `boards.${index}`, claims = [];
  const S = (field) => ({ source: 'spec', field: `${prefix}.${field}` });
  const A = (field) => ({ source: 'answers', field });
  const ref = (r) => r.source === 'script' ? 'lock.mjs#SCALE' : `${r.source === 'spec' ? paths.spec : paths.answers}#${r.field}`;
  const tap = (n) => { const q = tapData.questions[n - 1]; const o = q.options.find((v) => v.id === a.taps[q.id]); return { id: q.id, value: a.taps[q.id], label: o.description ? `${o.label}: ${o.description}` : o.label }; };
  const register = a.provenance ? `${a.provenance.register}: ${a.provenance.by}` : `Firsthand: ${a.name}`;
  const answerRefs = (r) => {
    const numbers = a.answerNumbers;
    if (!numbers || r.source === 'script') return [];
    const record = `memory/answers/${numbers.file}`, cite = (id) => [id, record];
    if (r.source === 'spec') return [...(a.ownColours&&r.field.startsWith(`${prefix}.palette`)?['J1c']:[]),numbers.board, 'K1', record];
    const [field, index] = r.field.split('.');
    if (field === 'carried' || (field === 'taps' && index === 'place' && a.carried)) return ['P12', `memory/answers/${a.carried.place.file}`];
    if (field === 'looks' || field === 'rounds') return cite(numbers[field][Number(index)]);
    if (field === 'taps') return cite(`T${tapData.questions.findIndex(q => q.id === index) + 1}`);
    if (field === 'ownColours') return cite('J1c');
    const id = { sentence: 'J2b', words: 'J2b', audience: a.type === 'personal' ? numbers.audience : 'O1', promise: a.type === 'personal' ? numbers.promise : 'O2', finalSay: 'O3', readBack: 'J3a', off: 'J3b', assets: 'J1', lock: 'K1' }[field];
    return id ? cite(id) : [];
  };
  const citation = (refs, inference = false) => {
    if (refs.every(r => r.source === 'script')) return 'Working need: lock.mjs SCALE';
    const answers = [...new Set(refs.flatMap(answerRefs))];
    const prefix = inference && a.answerNumbers ? 'Research inference: ' : `${register}; `;
    return prefix + [...answers, ...refs.map(ref)].join('; ');
  };

  const sections = Object.fromEntries(HEADINGS.map((h) => [h, []]));
  const add = (heading, text, refs, inference = false) => {
    const claim = { heading, text, refs, citation: citation(refs, inference) }; claims.push(claim); sections[heading].push(claim);
  };
  const label = (heading, reason) => sections[heading].push({ label: `[Not available: ${reason}]` });
  const status = { heading: 'Lock', text: `Complete at the lock. Colour and lettering are settled. Lock: ${a.lock.question}.`, refs: [A('lock.question')], citation: citation([A('lock.question')]) };
  claims.push(status);
  for (const mode of ['light', 'dark']) for (const [role, description] of Object.entries(ROLES)) add('Color', `${mode} ${role}: ${b.palette[mode][role]}. ${description}.`, [S(`palette.${mode}.${role}`)]);
  add('Color', `Use ${b.primaryMode} first; both modes are settled. Colour settings: ${paths.palette}.${a.ownColours?` Colours as said: ${a.ownColours.said}.`:''}`, [S('primaryMode'),...(a.ownColours?[A('ownColours.said')]:[])]);
  if(a.ownColours) {
    add('Color', `Colours as said: ${a.ownColours.said}.`, [A('ownColours.said')]);
    for(const [i,v] of a.ownColours.values.entries())add('Color', `${v.name}: ${v.value}.`, [A(`ownColours.values.${i}.name`),A(`ownColours.values.${i}.value`)]);
    for(const [i,m] of a.ownColours.moves.entries())add('Color', `${m.colour??m.role} ${m.direction}: ${m.from} to ${m.to} (${m.mode} ${m.role}).`, [...(m.colour?['colour']:[]),'direction','from','to','mode','role'].map(k=>A(`ownColours.moves.${i}.${k}`)));
  } else for (const [i, sw] of b.palette.swatches.entries()) add('Color', `${sw.name}: ${sw.role}, ${sw.share}% of page weight.`, [S(`palette.swatches.${i}.name`), S(`palette.swatches.${i}.role`), S(`palette.swatches.${i}.share`)]);
  for (const role of ['heading', 'body', ...(b.type.handwriting ? ['handwriting'] : [])]) {
    const f = b.type[role]; add('Typography', `${role}: ${f.family}. ${f.description} Licence: ${f.licence}.`, [S(`type.${role}.family`), S(`type.${role}.description`), S(`type.${role}.licence`)]);
    for (const [size, settings] of Object.entries({ default: f, ...f.sizes })) {
      const at = `type.${role}${size === 'default' ? '' : `.sizes.${size}`}`;
      if (settings.variations != null) add('Typography', `${role} ${size}: font-variation-settings: ${variationCSS(settings.variations)}.`, Object.keys(settings.variations).map((axis) => S(`${at}.variations.${axis}`)));
      if (own(settings, 'opticalSizing')) add('Typography', `${role} ${size}: font-optical-sizing: ${settings.opticalSizing}.`, [S(`${at}.opticalSizing`)]);
    }
  }
  for (const [level, step] of Object.entries(SCALE.levels)) add('Typography', `${level}: ${SCALE.base * SCALE.ratio ** step}px; line height ${SCALE.lines[level]} light, ${(SCALE.lines[level] + .05).toFixed(2)} dark.`, [{ source: 'script', field: 'SCALE' }], true);
  add('Typography', `Use the settled faces and scale in ${paths.typography}. Sizes serve a working need; they are not additional member choices.`, [{ source: 'script', field: 'SCALE' }], true);
  add('Layout Habits', `${b.graphics.description} Use ${b.buttonRadius}px button corners.`, [S('graphics.description'), S('buttonRadius')]);
  for (let n = 1; n <= 4; n++) { const t = tap(n); add('Layout Habits', `Visual choice T${n}: ${t.label} (${t.value}).`, [A(`taps.${t.id}`)]); }
  if (a.rounds) a.rounds.forEach((r, i) => add('Layout Habits', `${r.question}: ${r.steer}.`, [A(`rounds.${i}.question`), A(`rounds.${i}.steer`)])); else label('Layout Habits', a.unavailable.rounds);
  add('Source Assets and Templates', `Locked board: ${paths.spec}, board ${b.number}, ${b.name}; governs the whole look.`, [S('number'), S('name')]);
  for (const [i, asset] of a.assets.entries()) add('Source Assets and Templates', `${asset.path}: ${asset.governs}.`, [A(`assets.${i}.path`), A(`assets.${i}.governs`)]);
  if (!a.assets.length) label('Source Assets and Templates', 'no kept assets supplied');
  for (const [i, w] of a.words.entries()) {
    add('Prohibitions', `Keep ${w.word}; do not make the brand ${w.not}.`, [A(`words.${i}.word`), A(`words.${i}.not`)]);
    add('Words', `${w.word}, not ${w.not}.`, [A(`words.${i}.word`), A(`words.${i}.not`)]);
  }
  add('Words', a.sentence, [A('sentence')]);
  if (a.audience) add('Foundation', `For: ${a.audience}`, [A('audience')]);
  else add('Foundation', `Who it is for is stated in the chosen sentence: ${a.sentence}`, [A('sentence')], true);
  if (a.promise) add('Foundation', `Promise: ${a.promise}`, [A('promise')]);
  else add('Foundation', `The promise is the chosen sentence: ${a.sentence}`, [A('sentence')], true);
  if (a.finalSay) add('Foundation', `Final say: ${a.finalSay}`, [A('finalSay')]);
  for (const gap of ['Alternatives', 'Open space', 'Success measures']) sections.Foundation.push({ label: `${gap}: [Not available: not asked]` });
  for (let n = 1; n <= 9; n++) {
    const t = tap(n);
    if (t.id === 'place' && a.carried) add('Visual Personality', `Place, from the voice coach's ${a.carried.place.question} in \`memory/answers/${a.carried.place.file}\`: ${t.label} (${t.value})`, [A(`taps.${t.id}`), A('carried.place.question'), A('carried.place.file')]);
    else add('Visual Personality', `T${n}: ${t.label} (${t.value})`, [A(`taps.${t.id}`)]);
  }
  const offLabel = (v) => { let l = v; for (const q of tapData.questions) { const o = q.options.find((x) => x.id === v); if (o) { l = o.label; break; } } const ax = tapData.axes?.[v]; if (ax) l = `${ax[0]} or ${ax[1]}`; return l === v ? v : `${l} (${v})`; };
  if (a.readBack) { const marked = a.off?.length > 0; add('Visual Personality', marked ? `Taste description as shown, before the parts marked off below: ${a.readBack.text}` : a.readBack.text, [A('readBack.text')]); if (marked) add('Visual Personality', `Marked off by the member: ${a.off.map(offLabel).join(', ')}.`, a.off.map((_, i) => A(`off.${i}`))); }
  else label('Visual Personality', a.unavailable.readBack);
  if (a.looks) a.looks.forEach((look, i) => add('Visual Personality', `Whole look picked: ${look}.`, [A(`looks.${i}`)])); else label('Visual Personality', a.unavailable.looks);
  add('Brand Board', `${b.name}, board ${b.number}, ${b.primaryMode} first: ${paths.spec}. Colours: ${b.palette.light.ground} / ${b.palette.dark.ground}, pop ${b.palette.light.pop} / ${b.palette.dark.pop}. Faces: ${b.type.heading.family} and ${b.type.body.family}. ${b.graphics.description}`, [S('name'), S('number'), S('primaryMode'), S('palette.light.ground'), S('palette.dark.ground'), S('palette.light.pop'), S('palette.dark.pop'), S('type.heading.family'), S('type.body.family'), S('graphics.description')]);
  if (b.content.photoRules) { add('Imagery and Illustration', b.content.photoRules, [S('content.photoRules')]); add('Brand Board', b.content.photoRules, [S('content.photoRules')]); }
  else { label('Imagery and Illustration', a.unavailable.photoRules); label('Brand Board', a.unavailable.photoRules); }
  if (b.content.never?.length) add('Imagery and Illustration', `Never: ${b.content.never.join(', ')}.`, b.content.never.map((_, i) => S(`content.never.${i}`)));
  if (b.monogram.file) add('Mark', `Keep the supplied logo ${b.monogram.file}.`, [S('monogram.file')]); else label('Mark', 'a logo is offered after the lock');
  add('Icons and Graphic Elements', `${b.graphics.title} ${b.graphics.description} Hero emphasis: ${b.graphics.hero.shape}.`, [S('graphics.title'), S('graphics.description'), S('graphics.hero.shape')]);
  b.graphics.legend.forEach((g, i) => add('Icons and Graphic Elements', `${g.name}: ${g.use}`, [S(`graphics.legend.${i}.name`), S(`graphics.legend.${i}.use`)]));
  add('Icons and Graphic Elements', `Pattern angle ${b.graphics.pattern.angle}; strength light ${b.graphics.pattern.strength.light}, dark ${b.graphics.pattern.strength.dark}. Texture strength light ${b.graphics.texture.strength.light}, dark ${b.graphics.texture.strength.dark}.`, [S('graphics.pattern.angle'), S('graphics.pattern.strength.light'), S('graphics.pattern.strength.dark'), S('graphics.texture.strength.light'), S('graphics.texture.strength.dark')]);
  label('Icons and Graphic Elements', 'an icon family was not asked for or drawn at the lock');
  // A distinct read-back traverses source fields rather than trusting rendered citations.
  for (const c of claims) for (const r of c.refs) {
    if (r.source === 'script') continue;
    const v = valueAt(r.source === 'spec' ? spec : a, r.field);
    if (v == null || !c.text.includes(String(v))) fail('read-back', `claim does not match ${r.source}#${r.field}`);
  }
  return { sections, claims, b, tap, status };
}

function direction(doc, a, fontRef) {
  const { b } = doc;
  const settings = typeSettings(b);
  const style = (role, level) => {
    const workingSize = SCALE.base * SCALE.ratio ** SCALE.levels[level];
    const size = TYPE_SIZES.reduce((nearest, candidate) => Math.abs(b.type[role].sizes[candidate].size - workingSize) < Math.abs(b.type[role].sizes[nearest].size - workingSize) ? candidate : nearest);
    return typeDeclarations(settings.find((s) => s.role === role && s.size === size), fontRef);
  };
  const p = (s) => `<p>${html(s)}</p>`;
  const section = (title, content) => `<section><h2>${title}</h2>${content}</section>`;
  const rows = [];
  for (const mode of ['light', 'dark']) for (const role of Object.keys(ROLES)) {
    const swatches = b.palette.modeSwatches?.[mode] || b.palette.swatches, sw = swatches.find((s) => s.key === role);
    rows.push(`<tr><td>${mode}</td><td>${html(sw?.name || role)}</td><td>${html(b.palette[mode][role])}</td><td>${html(sw?.role || ROLES[role])}</td><td>${sw ? `${sw.share}%` : ''}</td>${b.palette.temperature ? `<td>${html(b.palette.temperature)}</td>` : ''}</tr>`);
  }
  const sections = [section('What the brand is', p(a.sentence) + (a.promise ? p(a.promise) : '') + (a.audience ? p(a.audience) : '')), section('Core words', a.words.map((w) => p(`${w.word}, not ${w.not}.`)).join(''))];
  const looks = a.readBack ? [p(a.readBack.text)] : [];
  for (let n = 1; n <= 9; n++) looks.push(p(n === 9 && a.carried ? `Place, from the voice coach's ${a.carried.place.question} in \`memory/answers/${a.carried.place.file}\`: ${doc.tap(n).label}` : `T${n}: ${doc.tap(n).label}`));
  if (a.looks) looks.push(...a.looks.map((l) => p(l)));
  sections.push(section('How it looks', looks.join('')), section('Colour', `<div class="table"><table><thead><tr><th>Mode</th><th>Name</th><th>Value</th><th>Role</th><th>Page share</th>${b.palette.temperature ? '<th>Temperature</th>' : ''}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`));
  sections.push(section('Type', ['heading', 'body', ...(b.type.handwriting ? ['handwriting'] : [])].map((role) => `<div class="face" style="font-family:var(--font-${role})"><h3 style="font-family:var(--font-${role})">${html(b.type[role].family)}</h3><p>${html(role)}: ${html(b.type[role].description)}</p><p>Weights: ${[...new Set(Object.values(b.type[role].sizes).map((s) => s.weight))].join(', ')}.</p>${TYPE_SIZES.map((size) => `<p class="type-${role}-${size}">${html(b.type[role].sample)}</p>`).join('')}</div>`).join('')));
  sections.push(section('Marks, pattern and texture', (b.monogram.file ? p('Use the kept logo.') : '') + p(b.graphics.description) + b.graphics.legend.map((g) => p(`${g.name}: ${g.use}`)).join('') + p(`Pattern strength: ${b.graphics.pattern.strength.light} light, ${b.graphics.pattern.strength.dark} dark; angle ${b.graphics.pattern.angle}. Texture: ${b.graphics.texture.strength.light} light, ${b.graphics.texture.strength.dark} dark.`)));
  if (b.content.photoRules) sections.push(section('Pictures', p(b.content.photoRules) + (b.content.never?.length ? p(`Never: ${b.content.never.join(', ')}.`) : '')));
  const provenance = doc.claims.filter((c) => ['Foundation', 'Color', 'Visual Personality', 'Words', 'Mark', 'Icons and Graphic Elements', 'Imagery and Illustration'].includes(c.heading) || (c.heading === 'Typography' && c.refs.some((r) => r.source === 'spec')));
  sections.push(section('Where each choice comes from', `<p>Board choices are the pick at ${html(a.lock.question)}.</p><table><thead><tr><th>Choice</th><th>Source</th></tr></thead><tbody>${provenance.map((c) => `<tr><td>${html(c.text.replace(/ Licence:.*$/, ''))}</td><td>${html(c.citation)}</td></tr>`).join('')}</tbody></table>`));
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${html(a.name)}: brand direction</title><link rel="stylesheet" href="typography.css"><style>body{margin:0 auto;padding:clamp(16px,4vw,48px);max-width:960px;font:var(--text-body)/var(--line-body) var(--font-body);${style('body', 'body')}}h1,h2,h3{font-family:var(--font-heading);line-height:var(--line-heading)}h1{font-size:var(--text-display);${style('heading', 'display')}}h2{font-size:var(--text-heading);${style('heading', 'heading')}}h3{font-size:var(--text-subheading);${style('heading', 'subheading')}}section{margin-block:2rem}.table{overflow:auto}table{border-collapse:collapse;font-size:var(--text-caption);width:100%}td,th{text-align:left;padding:.5rem;border-bottom:1px solid #aaa;overflow-wrap:anywhere}.face{margin-block:1rem}${settings.map((s) => typeRule(s, fontRef)).join('\n')}</style></head><body><h1>${html(a.name)}</h1>${sections.join('\n')}</body></html>\n`;
}

function updateState(bytes, section, key) {
  const re = new RegExp(`(^## ${section}\\r?\\n)([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm');
  if (!re.test(bytes)) return bytes;
  return bytes.replace(re, (whole, h, body) => h + body.replace(new RegExp(`^(\\s*(?:-\\s+)?${key}:)[^\\r\\n]*$`, 'gm'), '$1 complete'));
}
function verifyDocument(doc, verification, designPath) {
  if (verification == null) return null;
  if (!/^## Claims\s*$/m.test(verification) || !/\|\s*Row\s*\|\s*Key\s*\|\s*Class\s*\|/.test(verification)) fail('verification', 'missing Claims table; repair the onboarding record');
  let next = Math.max(0, ...[...verification.matchAll(/\bV(\d+)\b/g)].map((m) => Number(m[1]))) + 1;
  const rows = [];
  for (const c of doc.claims) {
    c.anchor = `V${next++}`;
    const cites = c.citation;
    rows.push(`| ${c.anchor} | design | ${c.heading === 'Lock' ? 'design-source' : 'other'} | ${md(c.text)} | [${c.anchor}] | ${md(designPath)} | ${md(cites)} | source field traversal | yes | rendered value read-back | located | Verified | - |`);
  }
  return verification.replace(/(^## Claims\s*\n)([\s\S]*?)(?=^## |$(?![\s\S]))/m, (_, h, body) => `${h}${body.trimEnd()}\n${rows.join('\n')}\n\n`);
}

// Retained rows follow anchors into the exact archive created by publication.
// Every other cell, including Outcome, remains byte-for-byte unchanged.
function relocateClaims(verification, oldDesign, designPath, archivePath) {
  return verification.replace(/(^## Claims\s*\n)([\s\S]*?)(?=^## |$(?![\s\S]))/m, (_, heading, body) => heading + body.split('\n').map(line => {
    const cells=line.split(/(?<!\\)\|/);
    if(cells.length<8||!/^V\d+$/.test(cells[1].trim())) return line;
    const anchor=cells[5].trim(), bound=cells[6].trim().replace(/^`|`$/g,'').replace(/\\(.)/g,'$1');
    if(bound!==designPath||!/^\[V\d+\]$/.test(anchor)||!oldDesign.includes(anchor)) return line;
    cells[6]=cells[6].replace(cells[6].trim(),md(archivePath));
    return cells.join('|');
  }).join('\n'));
}

// Publication is rollback-capable, with complete old bytes archived before replacement.
function publish(entries, root, archiveHome, prepare = e => e.bytes) {
  const staged = [], published = [], archived = [], movedDirectories = [];
  try {
    for (const e of entries) {
      mkdirSync(dirname(e.path), { recursive: true });
      const temp = screen(join(dirname(e.path), `.lock-${randomUUID()}.tmp`), true);
      if (e.fontFiles) {
        mkdirSync(temp);
        staged.push({ ...e, temp });
        for (const { name, bytes } of e.fontFiles) {
          const target = join(temp, name);
          mkdirSync(dirname(target), { recursive: true });
          writeFileSync(target, bytes, { flag: 'wx' });
        }
      } else {
        staged.push({ ...e, temp });
        writeFileSync(temp, e.bytes, { flag: 'wx' });
      }
    }
    for (const e of staged) {
      if (e.createOnly) {
        // Publish the staged declaration atomically without replacing a concurrent writer's file.
        try { linkSync(e.temp, e.path); }
        catch (error) {
          if (error.code === 'EEXIST') continue;
          if (!['ENOTSUP', 'EPERM', 'EXDEV', 'EOPNOTSUPP'].includes(error.code)) throw error;
          // A volume without hard links: create exclusively from the finished bytes instead.
          try { writeFileSync(e.path, readFileSync(e.temp), { flag: 'wx' }); }
          catch (inner) {
            if (inner.code === 'EEXIST') continue;
            try { unlinkSync(e.path); } catch {}
            throw inner;
          }
        }
        published.push(e);
        continue;
      }
      if (existing(e.path)) {
        const folder = screen(archiveHome || join(dirname(e.path), 'zArchive'), true);
        if (!inside(root, folder)) fail('archive', 'archive home must stay inside root');
        mkdirSync(folder, { recursive: true });
        const day = new Date().toISOString().slice(2, 10); let n = 1, archive;
        do { archive = screen(join(folder, `${day} V${n++} - ${basename(e.path)}`), true); } while (existing(archive));
        const saved = { path: e.path, archive };
        if (e.fontFiles) {
          mkdirSync(archive);
          try { renameSync(e.path, archive); }
          catch (error) { rmSync(archive, { recursive: true }); throw error; }
          movedDirectories.push(saved);
        } else {
          // Exclusive creation prevents colliding sessions from overwriting an archive.
          writeFileSync(archive, readFileSync(e.path), { flag: 'wx' });
        }
        archived.push(saved);
      }
      if (e.fontFiles && !e.fontFiles.length) continue;
      const bytes=prepare(e,archived);
      if(bytes!==e.bytes) {
        writeFileSync(e.temp,bytes);
        e.bytes=bytes;
      }
      renameSync(e.temp, e.path); published.push(e);
    }
  } catch (e) {
    for (const item of published.reverse()) {
      const saved = archived.find((a) => a.path === item.path);
      if (item.fontFiles) rmSync(item.path, { recursive: true });
      else if (saved) writeFileSync(item.path, readFileSync(saved.archive)); else unlinkSync(item.path);
    }
    for (const { path, archive } of movedDirectories.reverse()) renameSync(archive, path);
    throw e;
  } finally { for (const e of staged) rmSync(e.temp, { recursive: Boolean(e.fontFiles), force: true }); }
  return { archives: archived, published };
}

export function run(argv) {
  const started = performance.now(), o = options(argv); if (!o) return HELP;
  const root = screen(o['--root'], true), design = screen(o['--design'], true), work = screen(o['--work'], true);
  if (!existing(root)?.isDirectory()) fail('--root', 'owning root must exist');
  for (const p of [design, work]) if (!inside(root, p) || p === root) fail('path', 'destination must be inside the owning root');
  if (!design.endsWith('.md')) fail('--design', 'use the resolved .md binding');
  const specPath = screen(o['--spec']), answersPath = screen(o['--answers']);
  if (![specPath, answersPath].every(path => inside(root, path))) fail('path', 'spec and answers must stay inside the owning root');
  const specBytes = read(specPath), answersBytes = read(answersPath), spec = json(specBytes, 'spec'), a = json(answersBytes, 'answers');
  const tapData = json(read(TAPS), 'taps library');
  const { index, b } = validate(spec, a, specBytes, tapData);
  const assetFiles = a.assets.map((asset) => screen(resolve(root, asset.path)));
  const brandFolder = screen(join(root, 'sources/brand'));
  if (!inside(root, brandFolder)) fail('sources/brand', 'source folder resolves outside root');
  // The caller inventories originals; never silently omit an asset from that folder.
  for (let i = 0; i < a.assets.length; i++) {
    if (!inside(root, resolve(root, a.assets[i].path)) || !inside(brandFolder, assetFiles[i])) fail(`assets.${i}.path`, 'kept originals must be inside sources/brand');
    if (!existing(assetFiles[i])?.isFile()) fail(`assets.${i}.path`, 'kept asset is absent');
  }
  const inventoried = new Set(assetFiles), visited = new Set();
  const inventory = (folder) => {
    const real = screen(folder); if (!inside(brandFolder, real)) fail('sources/brand', 'source link leaves the classified folder');
    if (visited.has(real)) return; visited.add(real);
    for (const entry of readdirSync(real, { withFileTypes: true })) {
      if (entry.name === 'memory') fail('sources/brand', 'a memory directory is not a classified brand original');
      const path = screen(join(real, entry.name));
      if (statSync(path).isDirectory()) inventory(path);
      else if (!inventoried.has(path)) fail('assets', 'an original in sources/brand is not inventoried; list every file and what it governs');
    }
  };
  if (existing(brandFolder)) inventory(brandFolder);
  if (b.monogram.file) {
    const mark = screen(b.monogram.file);
    if (!inside(root, resolve(b.monogram.file)) || !a.assets.some((asset, i) => asset.kind === 'logo' && assetFiles[i] === mark)) fail('monogram.file', 'kept logo must be listed in assets');
  }
  const paths = { spec: specPath, answers: answersPath, palette: screen(join(work, 'palette.css'), true), typography: screen(join(work, 'typography.css'), true), direction: screen(join(work, 'brand-direction.html'), true) };
  if (dirname(paths.typography) !== work) fail('path', 'typography settings must stay in the work directory');
  const fonts = lockedFonts(b, root, paths.typography);
  const fontDirectory = join(dirname(paths.typography), 'fonts');
  const replaceFonts = fonts.copies.length || (o['--replace'] && lstatSync(fontDirectory, { throwIfNoEntry: false }));
  if (replaceFonts && [...fonts.kept].some(path => inside(fontDirectory, path))) {
    fail('font.path', 'a supplied font would be moved with the previous fonts directory');
  }
  const ag = screen(join(root, 'AGENTS.md'), true), verification = screen(join(root, 'work/onboarding/verification.md'), true), record = screen(join(root, 'work/onboarding/run-record.md'), true);
  for (const p of [ag, verification, record]) if (!inside(root, p)) fail('path', 'onboarding record resolves outside root');
  const oldDesign = existing(design) ? read(design) : null, state = designState(oldDesign);
  if (state === 'complete' && !o['--replace']) fail('--design', 'complete design already exists; use --replace to archive and replace it');
  const doc = makeDocuments(spec, a, index, paths, tapData);
  const oldVerification = existing(verification) ? read(verification) : null;
  const checked = verifyDocument(doc, oldVerification, relative(root, design).split(sep).join('/'));
  const headingReport = HEADINGS.map((heading) => ({ heading, state: doc.sections[heading].some((c) => !c.label) ? (doc.sections[heading].some((c) => c.label) ? 'filled-and-labelled' : 'filled') : 'labelled' }));
  // G5a splits at '. ': every sentence, including source-register prose,
  // carries the row for the complete rule it belongs to.
  const claimMarkdown = (c) => md(c.text).replace(/\\`(memory\/answers\/[^`]+)\\`/g, '`$1`');
  const renderClaim = (c) => {
    if (c.label) return c.label;
    const line = `${claimMarkdown(c)} (${md(c.citation)})`;
    return c.anchor ? line.replace(/\. /g, ` [${c.anchor}]. `) + ` [${c.anchor}]` : line;
  };
  const designBytes = `# Design of ${md(a.name)}\n\n<!-- provenance-preamble -->\nMarkers delimit this preamble for the gate harness; keep both.\n\nLabels and registers are \`standards/conventions.md\`'s. Replace each whole-line prompt with sourced content or its evidence label under \`skills/onboard-root/\`. Full-path verification anchors follow that skill's \`full-path.md\`, The written form of each record.\n<!-- /provenance-preamble -->\n\n${renderClaim(doc.status)}\n\n${HEADINGS.map((h) => `## ${h}\n\n${doc.sections[h].map(renderClaim).join('\n\n')}`).join('\n\n')}\n`;
  if (designState(designBytes) !== 'complete') fail('design', 'generated file failed completeness read-back');
  // Read sources again, then check the actual escaped document separately from
  // composition. A changed source invalidates the lock rather than mixing runs.
  if (read(specPath) !== specBytes || read(answersPath) !== answersBytes) fail('read-back', 'a source changed during the run; lock the current record');
  const sourceAgain = { spec: json(read(specPath), 'read-back spec'), answers: json(read(answersPath), 'read-back answers') };
  const unanchored = designBytes.replace(/ \[V\d+\]/g, '');
  for (const claim of doc.claims) {
    if (!unanchored.includes(claimMarkdown(claim)) || !unanchored.includes(md(claim.citation))) fail('read-back', 'a claim or citation is missing from rendered design');
    for (const r of claim.refs) if (r.source !== 'script' && !claim.text.includes(String(valueAt(sourceAgain[r.source], r.field)))) fail('read-back', `rendered claim differs from ${r.source}#${r.field}`);
  }
  const fontRef = `${relative(root, specPath).split(sep).join('/')}#boards.${index}`;
  const typographyBytes = typographyCSS(b, fontRef, fonts.addresses), directionBytes = direction(doc, a, fontRef);
  // Check the emitted settings independently against the source re-read above,
  // including the size fallback and every source-field comment.
  for (const setting of typeSettings(sourceAgain.spec.boards[index])) {
    const expected = typeRule(setting, fontRef);
    if (!typographyBytes.includes(expected) || !directionBytes.includes(expected)) fail('read-back', `rendered type rule differs from ${setting.role}.${setting.size}`);
  }
  const entries = [{ path: design, bytes: designBytes }, { path: paths.palette, bytes: paletteCSS(b, fontRef) }, { path: paths.typography, bytes: typographyBytes }, { path: paths.direction, bytes: directionBytes }];
  if (checked != null) entries.push({ path: verification, bytes: checked });
  if (!o['--caller'] && existing(ag)) { const before = read(ag), after = updateState(before, 'Onboarding', 'design'); if (before !== after) entries.push({ path: ag, bytes: after }); }
  if (!o['--caller'] && existing(record)) { const before = read(record), after = updateState(before, 'Per-key close', 'design'); if (before !== after) entries.push({ path: record, bytes: after }); }
  const archiveHome = a.paths?.archive ? screen(resolve(root, a.paths.archive), true) : null;
  if (archiveHome && !inside(root, archiveHome)) fail('archive', 'archive home must stay inside root');
  if (archiveHome && (!existing(ag) || !read(ag).includes(a.paths.archive))) fail('archive', 'custom archive home is not named by the root AGENTS.md');
  const inputs = [specPath, answersPath, ...assetFiles, ...fonts.kept, ...fonts.copies.map(font => font.source)];
  if (replaceFonts) {
    if (screen(fontDirectory, true) !== fontDirectory ||
        inputs.some(path => inside(fontDirectory, path)) ||
        entries.some(e => inside(fontDirectory, e.path) || inside(e.path, fontDirectory)) ||
        (archiveHome && inside(fontDirectory, archiveHome))) {
      fail('font.path', 'fonts directory aliases an input, output or archive home');
    }
    entries.push({ path: fontDirectory, fontFiles: fonts.copies });
  }
  const identities = new Set();
  for (const e of entries) {
    if (!inside(root, e.path) || inside(SKILL, e.path)) fail('path', 'destination escapes owning root or enters skill');
    const st = existing(e.path);
    if (st && !(e.fontFiles ? st.isDirectory() : st.isFile())) fail('path', e.fontFiles ? 'fonts destination is not a directory' : 'destination is not a regular file');
    const id = st ? `${st.dev}:${st.ino}` : e.path;
    if (identities.has(id)) fail('path', 'output paths alias each other'); identities.add(id);
    for (const input of inputs) { const source = existing(input); if (input === e.path || (source && st && source.dev === st.dev && source.ino === st.ino)) fail('path', 'output aliases an input'); }
  }
  const workDeclaration = join(work, 'AGENTS.md');
  if (entries.some(entry => entry.path === workDeclaration)) fail('path', 'output aliases the brand work AGENTS.md');
  if (!lstatSync(workDeclaration, { throwIfNoEntry: false })) {
    entries.unshift({ path: workDeclaration, bytes: BRAND_WORK_DECLARATION, createOnly: true });
  }
  const { archives, published } = publish(entries, root, archiveHome, (entry, archived) => {
    const saved=archived.find(item=>item.path===design);
    return entry.path===verification&&saved&&oldDesign
      ? relocateClaims(entry.bytes,oldDesign,relative(root,design).split(sep).join('/'),relative(root,saved.archive).split(sep).join('/'))
      : entry.bytes;
  });
  return { state: 'complete', files: published.flatMap(e => e.fontFiles
    ? e.fontFiles.map(({ name, bytes }) => ({ path: join(e.path, name), bytes: bytes.length }))
    : [{ path: e.path, bytes: Buffer.byteLength(e.bytes) }]), headings: headingReport, archives, readBack: { claims: doc.claims.length, outcome: 'passed' }, unusedAnswerFields: Object.keys(a).filter((k) => !['name', 'sentence', 'words', 'taps', 'off', 'readBack', 'looks', 'rounds', 'type', 'assets', 'audience', 'promise', 'finalSay', 'lock', 'unavailable', 'provenance', 'paths', 'carried', 'ownColours', 'answerNumbers'].includes(k)), elapsedMs: Number((performance.now() - started).toFixed(3)) };
}
export function main(argv = process.argv.slice(2)) {
  try { const result = run(argv); process.stdout.write((typeof result === 'string' ? result : JSON.stringify(result)) + '\n'); }
  catch (e) { process.stderr.write(JSON.stringify({ error: e.message }) + '\n'); process.exitCode = 1; }
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
