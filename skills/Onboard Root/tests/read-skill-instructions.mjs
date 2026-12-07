import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function readSkillInstructions(skillPath) {
  const skill = readFileSync(skillPath, 'utf8');
  // Only standalone “apply `file.md`, in this skill's directory” pointers
  // replace moved text. Older companion references keep their own scope.
  return skill.replace(/^[^.\n]*\bapply `([\w-]+\.md)`, in this skill's directory[^.\n]*\.$/gm, (_, file) => {
    const path = join(dirname(skillPath), file);
    const reference = readFileSync(path, 'utf8');
    const wrapper = /^# [^\n]+\n\nApply [^\n]+\n\n/.exec(reference);
    if (!wrapper) throw new Error(`Missing moved-instruction header in ${path}`);
    return reference.slice(wrapper[0].length).replace(/\n$/, '');
  });
}
