import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const table = new URL('../../../system/skill-renames.tsv', import.meta.url);
const skills = new URL('../../', import.meta.url);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

test('the shipped skill rename table covers the skill directories with unique valid names', () => {
  const lines = readFileSync(table, 'utf8').trimEnd().split('\n');
  assert.equal(lines.shift(), 'old\tnew');

  const oldNames = new Set();
  const newNames = new Set();
  for (const line of lines) {
    const fields = line.split('\t');
    assert.equal(fields.length, 2, line);
    const [oldName, newName] = fields;
    assert.ok(oldName, line);
    assert.notEqual(oldName, newName, line);
    assert.match(newName, slug);
    assert.ok(newName.length <= 64, newName);
    assert.ok(!oldNames.has(oldName), `duplicate old name: ${oldName}`);
    assert.ok(!newNames.has(newName), `duplicate new name: ${newName}`);
    oldNames.add(oldName);
    newNames.add(newName);
  }

  assert.equal(oldNames.size, 58, 'the release map has 58 Wiser renames');
  assert.deepEqual([...oldNames], [...oldNames].sort());
  const directories = readdirSync(skills, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  // Every Wiser row is a respelling: lowercase, each run of spaces a hyphen.
  // A swapped or mistyped new name fails here, before or after the rename.
  const pairs = lines.map(line => line.split('\t'));
  for (const [oldName, newName] of pairs) {
    assert.equal(newName, oldName.toLowerCase().replace(/\s+/g, '-'), oldName);
    // Mid-rename a directory may stand under either name, never neither.
    assert.ok(directories.includes(oldName) || directories.includes(newName),
      `no skill directory for the row: ${oldName}`);
  }
  // No skill directory is outside the table: a dropped row fails here.
  for (const name of directories) {
    assert.ok(oldNames.has(name) || newNames.has(name), `skill directory with no row: ${name}`);
  }
});
