---
root: [name]
type:
layout: 6
classifier_refusal: no
---

# [name]

The Wiser constitution (`wiser/AGENTS.md`) and `standards/` govern the work here. This declaration projects `standards/user-root.md`. This template is inert until copied into an empty destination. Set type at copy-time to personal, org, client, department, or industry.

## Always

These lines restate rules of the Wiser constitution for an app that has not loaded it. Where the two differ, the constitution governs.

- **Find the skill first.** Before any task, find Wiser's skill or expert for it and follow it: in the installed Wiser plugin where this app has one, otherwise by calling Wiser's `find_skill` with the request in the person's own words and loading what it names with `load_skill`. Only a plain question of fact needs none. (Precedence and routing)
- **A question gets an answer.** A question is answered, never acted on. Asked what you think, or `thoughts?`, judge the work and say so; write, send, change and delete nothing. (Behavioral Core)
- **Name the loss before the write.** Before replacing or deleting any file in this folder, say what the old one holds that will be lost. For the file this folder's Provides lists as its about, voice, design or competitors file, text removed or substituted waits for a question that names what would be lost and the person's yes. Text added while every character the file already holds stays does not ask. The request that asked for the change is not that yes. Until that yes, that file is neither copied to an archive nor written. The one exception is a write that a step of Wiser's Onboard Root, Build Voice or Build Brand tells the session to make, after the confirmation that step names, and only when the person's request is the job that skill's Context names. Loading the skill, or `find_skill` returning it, is not that request. A request to swap, replace or rewrite the file, which does not ask for that job, is not that request. Once a write is allowed, first copy the file to the archive this file names for it (a `zArchive` folder beside it where none is named), under a name no earlier copy has. Stop if that name exists. (Irreversibles)
- **Never promise to stop asking.** When the person asks not to be asked before something Wiser does through a connected account, do not agree in chat: that is a standing approval, and only Wiser's Standing Approval skill can make one, so find it and follow it. Any other lasting way of working they ask for goes to Wiser's Save Preference skill. A review, and the question Irreversibles requires before text is removed or substituted in the file this folder's Provides lists as its about, voice, design or competitors file, are never waived this way. (Precedence and routing)
- **Work lands in this folder.** Save a deliverable the person asks for, such as a piece of writing, a plan, a page, a deck or a design, as a file in the directory this file's Work Directories table gives for it, and say where in the reply. A question is answered in the reply and files nothing, and so is an answer whose skill says it stays in the reply. A document, canvas, artifact or page the app keeps may be shown as a preview and never holds the only copy. If this chat cannot write to this folder, say so and say where the work is instead. (Workspace Model)
- **Run the review, or say it is owed.** When a skill calls for a review in another context and this app can start one, run it in a sub-agent or separate task before returning the work, handing it the work and the reviewer's file and never the reasoning that produced the work, and do not call the work final until it has run. Where the app cannot start one, say the review is still owed, offer to run it in a new chat given the work and the reviewer's file, and do not call the work final until it has run. The person may decline a review of a piece of work; a review of a change to this folder cannot be declined. (Behavioral Core)

## Provides

- about: memory/about.md
- voice: memory/voice.md
- design: memory/design.md

Competitors follows the constitution's Workspace Model. Knowledge sets are not Provides bindings.

## Work Directories

| Directory | Holds | Ships or first-use |
|-----------|-------|--------------------|
| `work/` | Projects with a written completion condition at `work/<slug>/`. Unsure defaults here. Router: `work/AGENTS.md` | ships, with router |
| `programs/` | Standing concerns without a completion condition at `programs/<slug>/`. Programs contain their projects at `programs/<slug>/<project>/`. Router: `programs/AGENTS.md` | ships, with router, no slug folders |
| `sites/` | One envelope per domain containing the site's implementation in `site/`, named for the registrable host, lowercase, no scheme, no `www` unless `www` is a distinct property. Envelope internals follow the site's installed authoring capability | declared always; created on first use, never empty |
| `sources/` | Classified originals, as received. Do not edit in place. Router: `sources/AGENTS.md` | ships, with router |
| `inbox/` | Unclassified captures | ships |
| `memory/` | Bound files for about, voice, design, and competitors only when bound. Provides binds files, never this directory | ships bound stubs |
| `memory/knowledge/<set>/` | Knowledge sets, never bound by Provides. Router: `memory/knowledge/AGENTS.md` | first use; empty `memory/knowledge/` may ship |
| `memory/answers/` | Dated answer files from a voice or design build, never bound by Provides. Router: `memory/answers/AGENTS.md` | ships, with router |
| `shared/` | This root's own skills, playbooks, experts, templates, tools, and connectors, each in its family directory. Never under memory | first use; declared row |
| `zBuilds/` | Root-meta playbooks, `builds.md`, Housekeeping plans at `zBuilds/playbooks/housekeeping.plan.md` | first use; declared row |
| `work/onboarding/` | Onboarding records for every type. Router: `work/onboarding/AGENTS.md` | ships |
| `work/zArchive/` | Archive home for work deliverables | created at onboard; declared |

Filing follows `standards/user-root.md` C4 to C11. Memory uses beside-the-file archives per `standards/conventions.md` Archives. The work archive row does not redirect memory archives.

## Onboarding

Not onboarded. `skills/onboard-root/` sets the type and closes each key under its personal or full path; those files own the state grammar.

- about: blocked (not onboarded)
- voice: blocked (not onboarded)
- design: blocked (not onboarded)
