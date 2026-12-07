# Skill path renames

Each section here is applied only from the step of SKILL.md that names it.

## Find renamed skill paths

Read `system/skill-renames.tsv` in the installed Wiser root and in every other plugin root the session can read. Use the plugin roots already in view from the session's composition and family inventories. The header is `old` and `new`, separated by a tab. Keep the plugin of origin with each mapping. An absent table contributes no rows. Name any root or table that was unreadable and report the coverage you could check, including when the Wiser table is inaccessible on the delivery path.

Read live text files inside the owning root under their instruction chains. Include live routers, plans and readable protected files for handoff. Observe Step 1's credential exclusions and Step 9's path containment, including link targets. Exclude `zArchive/` at any depth, archived plans, snapshots, other material already treated as history and the previous Housekeeping plan being replaced by this run. No excluded occurrence gets a row or enters the counts.

Match the literal, case-sensitive path segment `skills/<old>` at the start of a path or immediately after a slash in one. The byte after the full old name must be a slash, a backtick, whitespace or end of line. Compare the full directory component of a slash-terminated or backticked path, including spaces. For example, the space before `Extra/` still belongs to the directory name. In running text with no slash or backtick closing the path, whitespace can end it only when the words that follow do not continue a directory name: where the text reads on as `skills/<old> <more words>` and you cannot tell whether those words belong to the name, list the occurrence as pending for the owner and do not match it. Where mapped names share a prefix, try the longest complete name first. Treat a qualified path such as `<plugin>/skills/<old>/` as one occurrence, using that plugin's table, only when `<plugin>` is the name of a plugin root the session can read; any other segment before `skills/`, such as a branch name in a web address, is not a qualifier, and the path is read as unqualified. Does the owning root itself hold a directory `skills/<old>/`? Yes: the citation may be the member's own folder; list the occurrence as pending for the owner and do not match it. No: go on. For an unqualified path, use the mapped target identified by its context or the composed family inventories. If more than one plugin is plausible and the targets differ, list the occurrence with the candidate paths as pending for the owner. Preserve every part of the path outside the matched old directory name, including qualifiers, slashes and any path below the directory. A bare skill name in prose has no match.

For these cases, assume the example plugin has the row `Sample Skill` to `sample-skill`.

| Live file and text | Finding |
|---|---|
| `work/guide.md` contains `skills/Sample Skill/` | `skills/sample-skill/` |
| `work/guide.md` contains `example/skills/Sample Skill/SKILL.md` | `example/skills/sample-skill/SKILL.md` |
| `work/guide.md` contains a backticked `skills/Sample Skill` | Backticked `skills/sample-skill` |
| `work/guide.md` ends a line with the unquoted path skills/Sample Skill | Ends with skills/sample-skill |
| `work/guide.md` contains “open skills/Sample Skill next” | “open skills/sample-skill next” |
| `work/guide.md` contains “run Sample Skill” | No match |
| `work/guide.md` contains `skills/Sample Skill Extra/` | No match for Sample Skill |
| `work/zArchive/guide.md` contains `skills/Sample Skill/` | Excluded file |
| `work/guide.md` ends a line with the unquoted path skills/Sample Skill Extra | Pending for the owner |
| `work/guide.md` contains `https://example.test/tree/main/skills/Sample Skill/SKILL.md` | `main` is no plugin root: read as unqualified, `skills/sample-skill/SKILL.md` |
| `work/guide.md` contains `skills/Sample Skill/` and the owning root holds its own `skills/Sample Skill/` | Pending for the owner |

## Check replacement targets

Use the Step 2 inventory when disposing of checker hits in Step 3. For a known old path, check the exact replacement in the mapped plugin, including any suffix, against the composed inventory and disk. A row whose destination cannot be verified stays pending, outside the apply set.

For the zero-unresolved check in Step 3 and Success, give each inventoried rename occurrence its own disposition. A verified replacement checks the concrete consumer at its actual home. A known rename with an unverified or ambiguous destination is an explicit pending finding or handoff. At the final recheck, require each approved substitution to resolve and account for each retained occurrence against the Step 2 inventory, including any approved file move or line shift. A new or unmatched unresolved concrete reference still fails Step 3. Keep old paths quoted as evidence in this run's generated plan, its previous copy, and its backups and archives in the raw counts with the historical-reference disposition. They are outside the live rename scope.

## List rename rows and handoffs

List one `update` row for each unambiguous occurrence Housekeeping may edit. In the plan table, put the root-relative file and one-based line in Path, the exact old and new paths in Reference edits, and the actual file, scope searched and mapped target in Consumers. Where the same line has repeated occurrences, identify each by column. Cite the C-clause governing the writable consumer, such as C3 for a filing router, and identify the table that supplied the substitution. Group all rename rows for one file as a unit in Step 8's single approval. A pending occurrence is held alone, shown in the plan as pending with its reason; the verified rows of the same file go to approval without it. The change set names the full file and any archive path once.

A rename grants no new write authority. Record each readable protected occurrence as a handoff with file, line, exact old and new paths and the owner:

- Provides-bound `about` and `competitors` go to `skills/Onboard Root/`, `voice` to `skills/Build Voice/`, and `design` to `skills/Build Brand/`. Their own job and confirmation rules govern any change. Keep all bound-memory hashes byte-for-byte against baseline.
- The Onboarding close paragraph is written once by `skills/Onboard Root/` at close and no step of any skill revises it afterwards. An old path in it is reported as left, with file, line, old and new path, and the words that no skill changes this line; it is not reported as a handoff an owner will act on. State lines go to `skills/Onboard Root/`, or to the state line's existing owner where C15 gives it one. Housekeeping's C15 note repair stays within its existing authority.
- In the root's `AGENTS.md`, the constitution's Irreversibles and C15 and C16 govern each span. Use only an already authorized operation whose approved result permits the exact substitution, such as an otherwise authorized Work Directories table edit. Use the template verbatim for `## Always`. Route remaining top-level references to the owner, naming the governing skill where one exists. Route host-adapter references to `skills/Onboard Root/` where its adapter procedure applies and otherwise to the owner.
- Route source originals under C5 and any other readable live file protected by the target's instruction chain to the file's owner or governing skill. A handoff carries the occurrence details and no approval to write.

## Verify exact substitutions

Before selecting a snapshot, compute the expected result for each approved file from its checked baseline. Substitute only the listed spans, preserving all other bytes except for separate approved operations. Where another operation touches that file, compose the approved changes against the same original. If two rows name the same span, apply that span once. Apply every distinct span, including the same path on another line or at another column. Return any conflicting overlap to the plan for revised approval before writing.

On either snapshot route, apply that exact patch with the approved rows under `apply-and-recover.md`. During its post-write verification, compare the resulting bytes with the expected result and check each replacement path, at the file's approved destination if moved. For the C16 byte check, account separately for approved edits in disjoint spans. A mismatch fails the transaction and takes the existing recovery path before cleanup. Count a row as applied only after the transaction verifies.

## Report rename counts and layout status

Report the live old skill path occurrences found, rename rows proposed, rows applied and verified, occurrences handed off, and old occurrences left in the checked live scope. Proposed includes pending update rows. Left includes unapproved, pending and handed-off occurrences that still exist. Count from the inventory at proposal and use the reference recheck and live file readback for the final counts. After verified recovery, count restored edits as left and report zero applied. Name any coverage or final count that could not be checked.

`standards/user-root.md` C1's contract table has no skill rename requirement. A root otherwise current for that stamp stays current with unapproved, pending or handed-off skill path renames. Apply the existing stamp and clause checks for the obligations they already score, including C16.
