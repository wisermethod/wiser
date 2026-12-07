---
standard: primitives
version: 0.20.0
description: The four typed primitives, how they invoke and sequence one another, the frontmatter every typed file carries, and the classifier seam a new typed file declares, and any file whose seam changes
---

# Primitives

A primitive is an invocable unit of capability: an Expert, a Skill, a Tool, or a Connector. Each is one directory named for itself, holding its typed file plus whatever supporting files it needs. The typed file declares what the primitive is; this standard owns that taxonomy and that declaration.

Division of labor: the body under the frontmatter follows `instruction-quality.md`, which owns how instructions are written and judged; the Play and Playbook formats belong to `play.md` and `playbook.md`; naming characters, formatting, and dates belong to `conventions.md`. Cite those standards; do not restate them here.

## The Four Types

| Type | File | What it is |
|------|------|------------|
| Skill | `SKILL.md` | A capability a user invokes by name for its output |
| Expert | `EXPERT.md` | A persona that carries a perspective, judges work through it, and sequences the skills a chain of work needs |
| Tool | `TOOL.md` | A deterministic operation skills and experts call; a classifier answer it asks for is one of its inputs, recorded and accepted back, per Invocation |
| Connector | `CONNECTOR.md` | Authenticated access to an outside platform, loaded by the root's gateway |

This table is the single home of these definitions; routers cite it rather than restating it.

Litmus: it produces an output on request (Skill), it judges work through a lens and decides what the work needs next (Expert), it runs the same way every time (Tool), or it reaches an outside account the person connected (Connector).

## Invocation

Skills and experts invoke tools, and they alone do. Skills never invoke each other's internals, and neither do experts; behavior two of them share moves down into a tool, or the two are one primitive. Tools invoke no primitive. Skills and experts invoke connectors by action id through the gateway; they never import a connector module, never read a credential, and never present a vendor body as their own judgment.

**A tool may put a closed judgment to the classifier through the gateway**, where its `TOOL.md` names the judgment and the path that settles it when no classifier answers, and declares both as Classifier Seam states; it reaches the gateway for that call and nothing else. **The answer is an input the tool records, not a result it computes.** Its output carries the answer as received, with every confidence or score in it as returned, the question and the candidates it was asked over, and which path settled the judgment. The tool accepts that record back as an input, in which case it makes no call and settles the judgment the same way; a record whose question or candidates differ from the ones this run would send is refused, not applied. A tool that reads live state, a page or a site, replays the judgment on the candidates it recorded, does not claim to reproduce that state, and acts on live state only after reading it again. Every measurement, count and calculation the tool reports comes from its own code; the classifier's confidence appears only as the record of that one judgment. **It makes no live call unless the session's binding verifies**: the record `hooks/` writes for the session from the roots it composes, read through the session identity the harness gives the tool and checked against the process that runs it, as `hooks/AGENTS.md` states. The binding must name exactly one owning root, whose `AGENTS.md` the tool can read and which no `AGENTS.md` at or above it declares `classifier_refusal: yes` when the tool sends, the same test `hooks/` applies and stricter than `standards/user-root.md` C13 alone, and whose own scan below it, bounded as `hooks/AGENTS.md` states, found no such declaration. A root the caller names must be that root, and a live call names at least one file or store as the material of the judgment, each an existing absolute path that sits inside that root and is not refused where it sits. Where a live call is not made, for want of a verified session, a single root, a readable root that does not refuse, a matching caller-named root, or material inside it, the tool takes its own path; a matching replay record makes no live call and needs none of these. Which root owns the work is neither the tool's to resolve nor the model's to name, and a harness that writes no binding leaves every tool on its own path.

**Skills and experts do not put their own decisions or Success lines to the classifier.** What a classifier answer is, and what its absence leaves, is the constitution's `## Classifier`.

An expert may select and sequence skills. It names the skill it picked before running it, and it may tell that skill which files to read. It never reaches inside a skill's steps, overrides its internals, or presents a skill's output as its own. Anything an expert does that runs the same way every time is a tool, not expert behavior.

A skill may run another skill by name where its own steps say so, handing over exactly what that skill declares it takes. **What no primitive may do is reach inside another's steps, override its internals, or present its output as its own**, and that is what this rule protects. A skill that finds itself needing another skill's internals has found a tool, or the two are one primitive.

## Classifier Seam

A classifier seam is a closed judgment a classifier could answer for a primitive: a question whose answer is one of the candidates named before it is asked, or "none of these", which the judgment admits as an answer. Code puts the question to the classifier, and the seam has a path that settles it when no classifier answers. Every new skill, expert and tool, and any file whose seam changes, declares its seams, or declares that it has none, so that where the classifier reaches in a root is read off its files rather than found by running them. A typed file first written under an earlier version of this standard may carry none until a change adds or alters a seam in it, as Done states. A connector carries no declaration: it is transport and makes no judgment of its own, and which action serves a request is the gateway's, per `gateway/AGENTS.md`.

**The declaration is one line in the typed file's Context**, in one of two forms:

```
Classifier seam: none.
Classifier seam: <each seam, naming in backticks the code that makes the call>. Else: <the path that settles each one without a classifier>.
```

It is read the way `experts/AGENTS.md` reads an `Owns:` line. It starts at the left margin, is never wrapped, and sits under a `## Context` heading at column 0, outside any code block or comment. It ends with a period, and the seam form names its else path once, after `Else: `. A file carries one such line. The keyword anywhere else in the file, or in a Context line that is not the declaration, is an error. The declaration is a line in the body and not a key because Frontmatter admits no key beyond those it lists. An author, a reviewer and a gate read it. At run time the route hook's roster, `hooks/lib/roster.mjs`, reads it by the checker rule in `system/gates/classifier-seam.sh`, only to keep a skill or expert whose file declares routing, and decides nothing else from it. It keeps a file when its one declaration is the seam form with no error, the text between `Classifier seam: ` and ` Else: ` begins with the word `routing` outside backticks, the file holds no NUL byte, and it is reached through no symlink below the plugin root, which the gate does not read as a file. Anything else leaves the file off the roster: no declaration, `none.`, a malformed or second declaration, a seam that is not routing, a NUL byte, a symlink. A doubtful read leaves a primitive out, because the routing table still reaches it. No tool is on the roster, since the hook never routes to one. A typed file the hook cannot read as a regular file, a broken symlink included, routes nothing for that ask, as before.

**The call is made by code, never chosen by the model.** A seam is a call made by the route hook before the model starts, by a tool's own script under Invocation, or by the gateway. A judgment that would reach the classifier only if the model chose to ask is not a seam and is not declared. What that allows each type:

- **A tool's seam** is the closed judgment its script puts to the classifier under Invocation, the one its `TOOL.md` names. Its else path is the path that settles the judgment when no classifier answers.
- **A skill's or an expert's seam is never one of its own steps, decisions or Success lines**, which Invocation keeps its own. It is one of two things:
  - **Routing**, where an index that `hooks/` reads lists the primitive and its Context declares routing, read as above, so the route hook can open it for an ask. An indexed skill or expert is routed only when it opts in that way; one that declares none, or an older file with no declaration, is not, and the routing table still reaches it. Its else path is the routing table, read as the constitution states.
  - **A judgment inside a tool or a gateway action that one of its steps runs.** Its else path is what that step does when the tool or action settles without the classifier.

  A primitive with more than one seam names each, and its one `Else: ` gives each else path in the same order.

**A seam is released only when it passes being run both ways.** Declaring a seam that already runs, without changing it, is not adding one; declaring routing on a file the route hook does not yet open is. The change that adds or alters a seam runs the primitive three times with no classifier and three times with one. The six runs are interleaved in an order fixed before the first, on the same cases in both arms, assigned before any run, that include at least one whose right answer is none of the candidates, and the judgment admits "none of these" as an answer. A routing seam's cases include several general questions that belong to no candidate, including when a short roster has a broad question-answering skill. The cases' right answers come from two readers who did not produce the cases and agree without seeing each other's labels. Can an existing labelled set stand in for those readers? Count its labels per candidate on the current roster first: every candidate has asks in it, use it under its own frozen rule; any candidate has none, supplement and label the missing asks before using it. A reader who does not know which arm produced a deliverable scores it against the primitive's Success lines, item by item. It passes when both hold:

- **Without a classifier, the primitive meets its own release bar**: the three-varied-inputs verification `instruction-quality.md` requires, judged on its Success lines. That arm is what everyone without a classifier runs, and a seam never excuses it.
- **With a classifier, it matches that arm, and its time and cost pass their test.** Its median of Success items met is no more than 2% of the items scored below the without arm's median, with the none-of-these cases counted; every case whose right answer is none of the candidates is answered as none in each with-arm run; and on no single case does the with arm's median fall below the without arm's by more than one Success item. Except on a routing seam, its end-to-end wall time and its cost are each below the without arm's range, which means below the lowest of the without arm's three per-repeat medians, for wall time and for cost separately. An arm's per-repeat median is the median of one repeat's runs across all its cases, and every wall time and cost here counts the classifier's own and every fallback's. A routing seam's wall time and cost are bounded instead, as below. **Where a wrong answer acts on the world**, such as a click or a write, each error in the with arm is also shown to be caught and undone in at least 2 of 3 live repeats, and none goes unnoticed.

**A routing seam is held to two lines more, the second in place of the range test.** A host can follow a hint to the wrong primitive and still score as well as the arm without one, so scores alone do not show where a request went. And three runs an arm vary from run to run by more than a route usually changes wall time or cost, so a test that the with arm be faster fails routes that change nothing more often than not.

- **It reaches.** A primitive is opened when the session's record shows its load succeeded, through the harness's skill tool or a read of its `SKILL.md` or `EXPERT.md`; text that quotes the file opens nothing, and neither does a load that failed. Which opened first is read by when the record shows each success. On each case whose right answer is a primitive, the with arm opens that primitive first in a majority of its runs, and in no fewer runs than the without arm does; a run that opens another primitive first misses, even where it opens the right one later. On each case whose right answer is none of the candidates, no with-arm run opens a skill or an expert.
- **Its time and cost are bounded.** Both arms' wall time and cost are reported as figures beside the verdict. For wall time and for cost separately, the seam fails when the with arm's median of per-repeat medians is more than 1.25 times the without arm's; when, on any one case, the median of the with arm's runs is more than 1.25 times the median of the without arm's; or when any with-arm run is more than twice the median of the without arm's runs on its case. A run with no measured wall time or cost fails the bound.

A seam that fails is not shipped. The primitive ships without it, declaring the seams that remain, and its else path is what runs. Where none remain, it declares none. A primitive whose routing seam fails ships with routing left out of its declaration, which keeps it off the route hook's roster whatever other seam it keeps. The runs belong to the change, as Done places a verification, and are recorded where that change records it. The typed file carries the declaration and never the runs.

## Connector Bodies

A connector is one directory under `connectors/`, named for the service, holding `CONNECTOR.md`, `manifest.json`, `index.js`, and `auth.md`. The directory is flat; modules are files and keys inside that directory, not nested service folders. Templates live at `system/templates/Connector Template/`, never as a directory under `connectors/`.

The New generation is a module the root's gateway loads. The gateway runs in one of two places: hosted, inside the Wiser endpoint this plugin declares in `.mcp.json`, the one home of the endpoint's address; or local, as one process the person attaches, `gateway/server.js`, served over stdio. Either way it loads every connector's manifest, resolves each action id, applies policy, and either runs the action or returns a status object that names the next step. A local-file module runs on the local gateway only. `gateway/SETUP.md` says how a person reaches each.

A module holds no credential. Vendor grants live with the auth provider. A local-file module's key is `--secret <service>=<abs file>` or a Provides `secrets:<platform>` path the root names, never a default directory in a root, and never `memory/secrets/`. The module receives a context whose capabilities and optional action declarations, including `ctx.inputFiles(field)` and `input_files`, are defined in `gateway/AGENTS.md` **What a connector module receives, and may do**, and never a provider client. It imports Node built-ins and files inside its own directory only. It never reads a credential file, never writes a file, and never names a provider slug. Agent-facing ids are `service.module.action`. A grant is per module: two modules are two `needs_connect` stops.

`CONNECTOR.md` carries the common frontmatter keys in Frontmatter, with `type: connector`; the tool-only keys do not apply. Kind, risk, confirmation, privilege, and execution live in `manifest.json`. An action no manifest declares never runs. An action that stops for confirmation may also declare `standing_approval: { kind, summary }`, with an optional `caution`, which makes it one a person can approve ahead of time; an action without it never is. `gateway/AGENTS.md` **Standing approvals** owns what each standing approval kind means, what the summary and the caution are for, and how a grant matches a call.

Every action declares its `kind`. A `read` changes nothing and costs nothing. A `write` adds something new, sends something, or spends money. A `destructive` action changes or removes something that exists. This includes a read whose code can change stored data.

## Placement

`skills/<name>/SKILL.md`, `experts/<Name>/EXPERT.md`, `tools/<Name>/TOOL.md`.

- Those three directories are flat. Category is frontmatter metadata, never a folder tier: a primitive is identified by its declaration, not by where it sits.

## Names

A primitive's name is unique within its root, across all three types, compared case-insensitively: `Draft` and `draft` are one name, and no tool may take a skill's name. A name is how a router reaches a primitive, and the words a user says are matched to it; one name with two answers is a routing failure.

A skill's name is one to 64 characters of lowercase ASCII letters, digits and single hyphens. A hyphen may not lead, trail or follow another hyphen. The frontmatter `name:` equals the skill's directory name exactly. Experts and tools keep their existing naming under `conventions.md` Names.

In prose, write the skill's readable title, which is the level-1 heading of its `SKILL.md`. A skill named `content-author` is written “Content Author”; the title is read from the heading and never derived from the name, since `3d-scene` is “3D Scene” and `seo-assets` is “SEO Assets”. A path, a `name:` value, an index cell, an `Owns:` line and any other form a machine reads use the name itself.

## Frontmatter

Every typed file opens with this block:

```
---
name: <the primitive's name>
type: <skill | expert | tool>
category: <lowercase letters and hyphens>
description: <one line stating what invoking it yields>
version: <semantic version, starting at 0.1.0>
---
```

| Key | Rule |
|-----|------|
| `name` | Equals the containing directory's name exactly, character for character |
| `type` | Matches the typed file it sits in |
| `category` | One or more lowercase words joined by single hyphens; reuse a category the family already has when one fits |
| `description` | One line stating what invoking it yields, plain prose with no vertical bar; indexes display it verbatim |
| `version` | A digits-only triple, `MAJOR.MINOR.PATCH`, no suffix, starting at 0.1.0; raise it when behavior changes, and a behavior change requires re-verification. A keyed skill's reuse key includes its frontmatter version. Changing what it writes counts even when every kept output would stay the same: an unchanged key reuses existing files on resume |

These five keys are required for every type. Tools also carry the tool-only keys below; skills, experts and connectors do not. Two keys are optional for every type. `memory` is a non-empty dash-list of the abstract keys the primitive requests, bound per the constitution's Workspace Model; never a scalar. `gaps` is a non-empty dash-list of short one-line descriptions of capabilities this root does not yet provide that the primitive's body names as missing; The **owning root's own** `system/GAPS.md` collects every declared gap, by hand: a primitive's gaps are collected in the root that ships that primitive, and a domain plugin's gaps never project into the base's, which `standards/plugin-root.md` C4 scores misfiled as a base file naming a domain plugin. A root whose primitives declare no gap needs no such file, and the first primitive that declares one creates it. A body that says no primitive in this root covers something carries a matching `gaps` entry; omit the key when there is nothing to declare. Only the common keys and, on tools, the tool-only keys below belong in the block; a fact that fits none of them belongs in the body. An optional key with nothing to declare is omitted, never written empty.

**Tool-only keys.** Every tool carries `runs: local` or `runs: both`. `local` means it runs only on the member's side; `both` means it also runs on Wiser's side. With `both`, `hosted:` is a non-empty dash-list naming every command that runs hosted, each item `<command> <size> <time>`: the command uses lowercase letters, digits and hyphens; size is the largest input, an integer followed by `B`, `KiB`, `MiB` or `GiB`; time is the time limit, an integer followed by `s`. A hosted command is pass-through: one call, an input of at most 8 MiB, a time limit of at most 240 s, nothing kept once the call returns, and no container. A command that cannot meet all five runs on the member's side only, and no larger route is built for it. A tool that declares `runs: local` and holds no core that imports no Node built-in carries `local-only:`, one line saying what keeps its work on the member's machine, such as `local-only: drives Keynote on the member's Mac`. A tool that holds such a core carries no `local-only:`. With `local`, `hosted:` is forbidden. Adding `runs: local` alone changes no behaviour and requires no tool version bump; the version rises when the hosted mode ships. `system/gates/tool-frontmatter.sh` checks these declarations, and refuses a size over 8 MiB or a time over 240 s.

The block is a flat map in exactly this grammar, deliberately small so that every host reads it identically:

- Line 1 of the file is `---`; the block closes at the next line that is only `---`; no blank lines between them.
- A scalar is `key: value`, one space after the colon, the value a single line.
- A list is `key:` with nothing after the colon, each item on its own line indented exactly two spaces: `  - item`.
- Keys appear once. Nothing else parses: no nesting, no inline collections, no anchors, no multi-line scalars, no comments.
- Quoting is double or none: double quotes are stripped. A value opening with a single quote, or carrying an unquoted `#`, reads differently across hosts, so it is not used. Double-quote a value carrying a colon (`"secrets:slack"`), a `#`, or one a general YAML reader would coerce (`"true"`, `"1.0"`); leave the rest bare.

## Indexes

Each family directory's AGENTS.md carries an index of that family, grouped by `category` and maintained by hand from this frontmatter; `name`, `category`, and `description` carry their rules so those tables stay correct. Ownership is a projection of `Owns:` / `Stands alone:`, never of frontmatter: the experts index projects each `Owns:` line and the skills index projects the inverse as Owner; category headings remain the grouping.

**A skill whose declared yield cannot be produced at all without a connector this release does not ship says so at the end of its description**, so a reader of the index learns it there rather than after opening the file; one that is merely degraded without a connector declares that in `gaps` alone. The sentence is the skill's own and the index projects it like any other, which is what keeps the index a projection. The build that ships a connector removes the sentence with it.

## Done

A primitive is done when all of the following hold:

- Its directory name, its typed file, and its `name` agree, and that name collides with no other primitive in its root.
- Its frontmatter carries every key Frontmatter requires for its type, in that flat shape, and its `description` matches what invoking it actually yields.
- Its body passes `standards/instruction-quality.md`.
- A skill, expert or tool carries its classifier seam declaration in its Context, in the form Classifier Seam states. A typed file first written under an earlier version of this standard may carry none until a change adds or alters a seam in it. A file that carries the line is held to the form.

**Done does not assert that a primitive has been run, and no root may claim that it has.**
`instruction-quality.md` requires the three-varied-inputs verification of a change that authors or
revises an instruction. That obligation sits on the change, and it is discharged by the change,
rather than standing as a permanent property the file carries afterward.

This clause used to make the verification a condition of Done, and the effect was that **no
primitive in any root was ever Done.** Measured in `wiser` on 2026-09-19: zero of 89 typed files
carried a record of such a run, while runs for 27 of them existed and were unreachable from the
primitive. A condition that nothing satisfies and nothing checks is not a standard; it is a wish
that makes every other clause here look optional by association.

Where a change runs the verification, it states in that change what the run covered **and what it
did not**. Where no change has run it, the primitive is Done on the clauses above and the
verification is owed, not assumed.
