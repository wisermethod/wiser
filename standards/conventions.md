---
standard: conventions
version: 0.7.1
description: The cross-cutting conventions every file and agent in a Wiser workspace follows: formatting, dates, portable names, working files, root layout, archives, sourcing, and evidence labels
---

# Conventions

These rules bind every file in this root and every agent working in a workspace that composes it.

Division of labor: how instructions are written belongs to `instruction-quality.md`; the Play and Playbook formats, including the file naming specific to each, belong to `play.md` and `playbook.md`. Cite those standards; do not restate them here.

Precedence: a user root's AGENTS.md may localize placement, naming its own work directories and archive home. It may not lift the formatting, date, or naming rules; those hold within their stated scopes.

## Formatting

Applies both to prose written in a response and to the files you author.

- No emojis, anywhere.
- No horizontal rules in markdown; structure with headings. A frontmatter delimiter is not a horizontal rule.
- **No em dashes and no en dashes in a piece the Ghost Writer gate reads**: a comma, a semicolon, or a period in place of one, and "to" for a range. `experts/Ghost Writer/` owns this rule. Its Context bounds the population, exclusions and all, and its Craft section states the rule with its reader cost and its carve-outs. **This clause deliberately does not restate that boundary**, because one population written down twice is one population that drifts.

**The dash rule is scoped, and the scope is the decision**, taken 2026-09-21 by the operator. It was written here as a house style for every file in every root, and what it bound in practice was the documents that gate never reads: Playbooks, build ledgers, AGENTS.md files, standards including this one, gate records, logs, commit messages, and the instruction files whose review is the Review Process in `instruction-quality.md`. **Those are free of it**, and a session spending a sweep on one of them is spending it on a rule that was never for that file. Ghost Writer's Context had already drawn that line for what it reviews; the rule now sits on the same line instead of a wider one of its own.

## Dates

Use absolute `YYYY-MM-DD` dates in records, filenames, logs and frontmatter; the archive prefix below is the exception. Reader-facing copy takes its date wording from the owning root's bound voice and applicable design instructions.

Which date is unresolved? A source's own date: resolve it, including a relative date, where detectable; otherwise record it as not identified without asking. A date the work's own facts need: resolve it before recording; if unresolved, ask.

## Names

Every file and directory name must survive case-insensitive filesystems and drive-sync platforms (APFS, OneDrive, Google Drive, Windows).

- **Allowed:** letters, digits, spaces, hyphens, underscores, periods.
- **Forbidden:** `<` `>` `:` `"` `/` `\` `|` `?` `*` and control characters. A source title carrying one gets it replaced with a hyphen or dropped, never reproduced.
- **Edges:** no leading or trailing space; no trailing period; no leading period. Host adapter files and repository or sync machinery that require one (`.cursor/`, `.windsurf/`, `.gitignore`, `.stignore`, `.gitkeep`) ship with the root and are the exception.
- **Case:** no two names in the same tree may differ only by case.
- **Encoding:** prefer plain ASCII. When an accented character is unavoidable, write it in NFC form; platforms disagree on normalization, and mixed forms turn one file into two.
- **Reserved:** the Windows device names CON, PRN, AUX, NUL, COM1 to COM9, and LPT1 to LPT9 are forbidden, with or without an extension.
- **Length:** the full path from the root's top level stays under 180 characters; assume the deploy destination adds its own prefix.

A name that already violates these rules: report it; do not rename on sight, names have consumers.

A skill's directory takes the narrower rule in `primitives.md` Names.

## Working Files

Intermediate outputs (drafts, scratch analysis, generated data, logs) go to the active work directory in the owning root; the root's AGENTS.md declares which directories those are, and Root Layout below governs where a file sits inside one. Quick captures with no home yet go to that root's `inbox/`.

Where a write is forbidden outright, the top level of any root and a composed shared root in use, the constitution's Irreversibles states the rule and its exceptions. If no declared work directory fits, ask; do not invent one. A root missing its declared `inbox/` or archive directory gets it created there; creating a declared home is not inventing a location.

Where the session has no owning root, because the person attached no folder, a file they ask for reaches them by the first of these that fits: the app makes the file itself, under the skill's direction, as a download in the chat; a tool on Wiser's side returns the file in its answer; the file is saved to an account the person has already connected, only when they ask for that; and for work that lasts beyond the chat, such as a site, a book or a video, the skill says in one line that it needs the Wiser plugin and a folder, gives the link to install it, and stops; where the plugin is installed, the skill asks only for a folder and does not mention installing. Nothing is kept on Wiser's side in any of these, and no new account is asked of the person.

Wiser's own files are a different case from a person's. A skill that needs a file or a program this plugin carries, such as a starter, a template or a script, reads it from the installed plugin. Where the session cannot read the plugin by its commands or by its file tools, because none is installed and the skill came through the Wiser connector, or because the plugin is where the session cannot reach, the skill gets the named file set through the connector by `tools/DELIVERY.md`, and by no other route: it carries no fetch, download or archive steps of its own, and it never writes such a file from memory or from its own text. What arrives is the plugin's own bytes, checked before use; the archive is kept in a temporary directory and removed when the skill is done, and only a new folder's first files are unpacked into a member's folder. A skill whose work needs more than that page can give, as a video's footage and edit do, still says its one line with the link to install the plugin, and stops.

## Root Layout

User-root layout is governed by `standards/user-root.md`. Its C4 says what a project and a program are and what each may hold. Beneath a directory that takes subject folders, name each folder for its subject, never the root's own name. A file and its drafts sit together in that subject folder.

A subject folder that holds folders of its own, or has outgrown a quick scan, carries its own AGENTS.md naming what it holds and where its parts sit. The constitution's chain reaches it with no further declaration.

Directories whose structure another standard already fixes are exempt:

- Plugin `skills/`, `experts/`, and `tools/` are flat under `standards/primitives.md`; user-root overlays follow `standards/user-root.md` C7.
- Play and Playbook files follow `standards/play.md` and `standards/playbook.md` inside the homes `standards/user-root.md` C3 and C8 permit. This grants no root-level directory exemption.
- `memory/` holds the files the root's Provides block binds, and the unbound homes `standards/user-root.md` C3 declares under it: knowledge sets and answer files.
- `inbox/` holds captures with no subject yet, per Working Files above; a capture whose subject becomes known moves to that subject's folder. `zArchive/` follows Archives, below.

**The two-hop test:** in every directory that takes subject folders, a file is findable in two hops: the root's declared-directory table names the directory, and the subject folder names the work; parts deeper than that are named by the subject folder's own AGENTS.md. A file that cannot be found that way is misfiled.

## Archives

Before deleting a file or rewriting it substantially, copy it to a `zArchive/` directory in the same directory as the file, unless the owning root's AGENTS.md declares a different archive home covering that file or declares git history as its recovery path. A declared home binds only the files its declaration names. Only a repository that is committed and current counts. The copy waits where `wiser/AGENTS.md` Irreversibles says the file is not copied until a yes.

The archive name is the date, a space, V with the version number, then " - " and the file's original name and extension unchanged. Numbering starts at 1 and resets each day:

```
26-07-25 V1 - competitors.md
```

The `YY-MM-DD` archive prefix is inherited convention; existing archives sort by it. Other dates follow Dates above.

## Sourcing Registers

Any quote, or any fact about a person, that enters a file carries its source and that source's register:

- **Public statement:** said or published on the record. Cite where.
- **Firsthand:** heard or observed directly by someone in this workspace. Name who.
- **Secondhand:** relayed by another person. Name the relay.
- **Research inference:** derived rather than stated. Say what it was derived from.

Hedges travel with the content: a "likely", an "appears to", or an "as of 2026-05" is never dropped when a claim moves between files. Restating a hedged claim as fact is a fabrication, not a summary. A person-fact with no source and no register does not enter the file; find the source or drop the claim.

Durable claims about anything else (an organization, a market, a product) carry the lighter form: name the source, or mark the claim unverified.

## Evidence Labels

Sourcing registers say where a claim came from; evidence labels say how much checking stands behind it, and what to write when a reading never arrived. They govern the figures, readings, and checkable claims an output states. Which of its outputs carry which labels is each primitive's own declaration, and an output format may name its own sections for them; the definitions live only here.

An unlabeled figure asserts it was measured: taken from its source by the process delivering it. Everything else carries its label in place, exactly where the reading would have appeared, never only in a footnote.

| Label | Meaning |
|-------|---------|
| `Verified` | reported, then checked against a source that confirms it, by a check that actually ran |
| `Estimated: <method>` | derived by judgment rather than measured, the method saying how; a by-eye read is `Estimated: manual review` |
| `Unverified: requires confirmation` | supplied by another party (a requester, a document, a generated answer) and not confirmed: unchecked, uncheckable, or checked and not borne out |
| `Not available: <reason>` | not obtained; the reason names which absence it was: the source is not composed in the workspace, the credential lacks permission, nothing returned for the window, quota ran out, a tool that would have produced it could not run for want of a system dependency or an unanswered install consent, or the source sits behind a paywall nobody here holds |

**Never fabricate.** A value the evidence did not supply is never invented and never filled with text that looks like an answer: it is asked for, marked as what it is (an estimate, an inference, a hypothetical), or dropped, and a reading that did not arrive is labeled `Not available` with its reason.

**Nothing rises unchecked.** No claim is marked `Verified` without the check having run, and no confirming source is named that the check did not return.

**Labels travel.** Like the hedges above, a label moves with its figure between files and between periods; a figure carried forward without its label and its date becomes a measurement nobody took.

**Prior-work labels.** A check of whether an idea already exists states one of these, with its bounds: what was searched, what was read, and what was left. They are not a fifth evidence label: they label one kind of claim, that an idea already exists or that none was found, and travel inside that claim, while the four labels above still label the figures and readings in it. Where a file says the standard's four labels and no others, it means the four above. The facets are the idea's purpose, its mechanism, its setting and audience, and how its success is judged, and a facet matches on substance rather than wording. A facet the read text does not show is neither a match nor a difference.

| Label | Meaning |
|-------|---------|
| `Prior work: found` | a work the check read matches on each of purpose and mechanism the idea states, and differs on no facet the idea states. A setting or audience of the same kind, wider, the same or a part, counts as a match on that facet. The cited work is the earliest such work by its own date; where no read text states an own date, the first such work the check's package returned |
| `Prior work: partial, differs in <the facet or facets>` | no work meets `Prior work: found`, and a work the check read matches on purpose or on mechanism and differs on at least one facet the idea states. The label names every facet that differs for the one work cited, the closest such work: the one that matches on more of purpose and mechanism, and among those the one that differs on the fewest facets the idea states |
| `Prior work: none found in <the bounds>` | neither label above applies, and coverage was complete: every query sent was run, no cap dropped a query or a source type in scope, the counter-evidence the search requires is complete, no unread source stands, at least one work was read and scored, and every read work differs on each of purpose and mechanism the idea states |

A check that could not complete its coverage, or that read no work at all, and read no matching work is `Not available: <reason>`, as above. Absence from a bounded search is not proof an idea is new, so `Prior work: none found` never travels without its bounds.
