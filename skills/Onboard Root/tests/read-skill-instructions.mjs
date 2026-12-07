import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

function readSection(reference, heading, path) {
  const lines = reference.split('\n');
  const headings = [];
  let fence;
  for (const [index, line] of lines.entries()) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (marker) {
      const [, signs, rest] = marker;
      if (!fence) {
        fence = signs;
      } else if (signs[0] === fence[0] && signs.length >= fence.length && !rest.trim()) {
        fence = undefined;
      }
    } else if (!fence && line.startsWith('## ')) {
      headings.push({ index, name: line.slice(3) });
    }
  }

  const matches = headings.filter(section => section.name === heading);
  if (matches.length !== 1) {
    throw new Error(`Expected one moved-instruction section "${heading}" in ${path}; found ${matches.length}`);
  }
  const [section] = matches;
  const next = headings[headings.indexOf(section) + 1];
  return lines.slice(section.index + 1, next?.index).join('\n').replace(/^\n|\n+$/g, '');
}

export function readSkillInstructions(skillPath) {
  const skill = readFileSync(skillPath, 'utf8');
  // Only moved-instruction pointers are expanded. Older companion references keep their own scope.
  return skill.replace(/^.*\bapply (?:the section \*\*([^\n]+?)\*\* of )?`([\w-]+\.md)`, in this skill's directory.*$/gim, (_, heading, file) => {
    const path = join(dirname(skillPath), file);
    const reference = readFileSync(path, 'utf8');
    const wrapper = heading
      ? /^# [^\n]+\n\nEach section here is applied only from the step of SKILL\.md that names it\.\n\n/
      : /^# [^\n]+\n\nApplied only from the step of SKILL\.md that names this file\.\n\n/;
    const match = wrapper.exec(reference);
    if (!match) throw new Error(`Missing moved-instruction header in ${path}`);
    const body = reference.slice(match[0].length);
    return heading ? readSection(body, heading, path) : body.replace(/\n$/, '');
  });
}
