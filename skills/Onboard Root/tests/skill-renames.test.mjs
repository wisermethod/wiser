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
  const legacyDirectories = directories.filter(name => !slug.test(name));
  if (legacyDirectories.length > 0) {
    assert.deepEqual(oldNames, new Set(legacyDirectories));
  } else {
    for (const name of newNames) {
      assert.ok(directories.includes(name), `missing renamed skill directory: ${name}`);
    }
  }
});
