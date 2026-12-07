# Pre-commit check

This file travels with a clone. Git does not enable it. Once per clone, from
the plugin root:

    cp system/hooks/pre-commit .git/hooks/pre-commit
    chmod +x .git/hooks/pre-commit

The check scans the staged set, except the typed-file, tool-frontmatter and
delivery gates, which read the whole working tree. It refuses operator build-workspace
paths, the lanes directory among them, so a reader who installs this plugin
is not sent to a directory that does not ship. It accepts the user-root
homonym declared by `standards/user-root.md` C3 and C8.

The hook runs `system/gates/no-own-archive.sh --staged` to refuse plugin archives and allow template archive placeholders.

The hook finds its gates beside its own directory, in `system/gates/`, so the
same copy checks another plugin's staged set when it is run from that
repository's root. A copy in a clone's `.git/hooks/` has no gates beside it
and uses that clone's own `system/gates/`. Where neither holds a gate a check
needs, the commit is refused.

The pattern-definition line in `pre-commit` is a narrow disposition for the
expressions the check itself must contain, in this hook's own file only. A
planted operator citation on any other line of that file, or that same line
in any other file, still fails.

## The typed-file check

Added 2026-09-19. When the staged set touches `tools/`, the hook runs
`system/gates/typed-file-flags.sh`, which asserts that every flag a tool's
`help` declares is also named in that tool's `TOOL.md`, per
`standards/script-contract.md`. A commit that touches nothing under `tools/`
does not run it; a full run over every tool takes about a second.

The gate distinguishes a breach from a failure to measure and never reports
the second as a pass. If it cannot run at all, the hook refuses the commit
rather than letting it through unchecked.

Run it by hand at any time:

    ./system/gates/typed-file-flags.sh

`--self-test` proves the gate can fail as well as pass, by building a fixture
whose typed file omits a flag and asserting the refusal.

## The tool frontmatter check

When the staged set touches `tools/` or the root `AGENTS.md`, the hook runs
`system/gates/tool-frontmatter.sh` over every `tools/*/TOOL.md` and the root
constitution. It checks tool declarations under `standards/primitives.md`
Frontmatter and plugin app declarations under `standards/plugin-root.md` C10.
It reads the working tree, with the same index gap as the typed-file check.
Exit 0 passes, 1 refuses a declaration, and 2 could not measure; the hook
refuses either nonzero result and a missing or non-executable gate.

Run it by hand from the plugin root:

    sh system/gates/tool-frontmatter.sh
    sh system/gates/tool-frontmatter.sh --self-test

The self-test checks refusals and repairs on temporary fixtures and checks
that the app vocabulary agrees with C10.

## The classifier seam check

Added 2026-09-23. When any staged path of status A, C, M, R or T begins
with `skills/`, `experts/` or `tools/` in any letter case, the hook runs
`system/gates/classifier-seam.sh`, which asserts that every typed file
added in the commit declares its classifier seam, or declares that it has
none, in one line of its Context, per `standards/primitives.md` Classifier
Seam. The gate follows renames that Git detects with `diff -M` within a
family. A file may keep its earlier absence of a declaration across a
rename. Removing a declaration requires a replacement, including
`none.` if the last seam was removed. A line that is present is held to
the form. Placement requires the depth `<family>/<name>/<file>`. The gate
refuses a typed file staged as a symlink because the index holds the link text.
On an unborn branch, where `HEAD` does not resolve, the base is the empty
tree. A commit that touches none of those directories does not run it.

The same gate checks `standards/primitives.md` Names for skills. A skill
at a new path, including a rename destination, must have a conforming
directory name and an exact match in its frontmatter. Existing conforming
directories are also checked for an exact match. An existing nonconforming
directory may keep its name at the same path until it is renamed. In the
full rename commit, every destination must meet Names. Any move Git reports
as an addition must also carry a seam declaration. Experts and tools keep
their naming rules.

The gate distinguishes a breach from a failure to measure and never reports
the second as a pass. If the script is missing, the hook refuses the commit
rather than letting it through unchecked. It reads the index, so what is
checked is what lands.

Run it by hand at any time:

    sh system/gates/classifier-seam.sh --tree . --base HEAD
    sh system/gates/classifier-seam.sh --tree . --base HEAD --staged
    sh system/gates/classifier-seam.sh --self-test

Use `--staged` to check a staged rename. An untracked destination in the
working tree is treated as an addition until Git can pair it with its source.

## The delivery check

When the staged set touches `skills/`, `experts/`, `tools/` or
`system/deliverables.json`, the hook checks the working tree in `wiser` and
in any other plugin that carries or is adding a delivery list. The gate
checks that file-set users cite `tools/DELIVERY.md` and name their set,
and that each skill that needs the procedure cites it or has a current
exception in the list. The hook first compares each staged delivery input
with disk, including deletions. The gate then reads the whole working
tree, which can include other unstaged changes.

Each set has a name made of lowercase letters, digits and hyphens, a
`source`, a positive integer `maxBytes` and at least one primitive in `users`. The `personal-starter` source uses
`{"kind":"personal-starter"}`. A `paths` source uses
`{"kind":"paths","paths":["tools/reference-check"]}`. Give it one or more
plugin-relative files or directories. The archive keeps their plugin paths,
including the contents of each listed directory. Use `/` between nonempty
path components, with no backslashes or control characters. A component
cannot be `.` or `..`, and the source cannot name `.pin` at the plugin root.

From the plugin root, run the gate against the tree or its temporary fixtures.

    sh system/gates/delivery.sh .
    sh system/gates/delivery.sh --self-test

## The Antigravity package check

In a root that ships `.antigravity-plugin/`, a commit that stages a `skills/<name>/SKILL.md`, anything under `rules/`, `.antigravity-plugin/` or `assets/`, `mcp_config.json` or `CHANGELOG.md` runs `system/gates/antigravity-package.sh` over the whole working tree. It refuses a manifest without the fields Antigravity's Marketplace asks for, a manifest version that is not the newest release `CHANGELOG.md` names, a missing connector file or rule, and a rule or a SKILL.md over 24,000 bytes, which is all Antigravity loads of one. A release that adds its `CHANGELOG.md` entry raises the manifest's `version` in the same commit.

    sh system/gates/antigravity-package.sh .
    sh system/gates/antigravity-package.sh --self-test

## Skill rename table

`system/skill-renames.tsv` is generated and never hand-edited.
Exclude it from the skill-folder rename tool so the `old` column keeps
the original names.
