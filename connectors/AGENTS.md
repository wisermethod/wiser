# Connectors

Authenticated access to outside platforms; `standards/primitives.md` owns the type's definition, invocation rules, and frontmatter. The directory is flat, and the index below is grouped by category.

The index is **hand-maintained and checked**. `standards/primitives.md` says a family index is generated from primitive frontmatter at release. This root carries no generator, so nothing generates this file: it is written by hand from the frontmatter of what actually shipped, and it is corrected by hand when a connector is added, removed, renamed, or recategorized. **Since 2026-09-20 a gate derives it and fails on a mismatch**, in both directions and on every description, so a row that drifts from its own typed file is caught rather than read. Before that nothing checked it, and one row had already drifted: `google-cloud` had truncated its description and it was undetectable by reading either file alone.

## How a connector is reached

Not by running anything in its directory. The gateway, `gateway/server.js`, loads every directory here at start, and a skill or expert asks for an action by id, `service.module.action`, through the gateway. The action's kind chooses `execute_read`, `execute_write` or `execute_destructive`. Both `search_actions` and `describe_action` name the tool. `gateway/AGENTS.md` says what a connector module receives and may do, and `gateway/SETUP.md` says how a person attaches the gateway and connects an account.

A connector directory holds four things: `CONNECTOR.md`, the typed file; `manifest.json`, every module and action with its privilege, kind, risk, confirmation and execution preference; `index.js`, the actions; and `auth.md`, what a person does on the vendor's side to connect. A `tests/` directory runs the module against the gateway's fake provider and touches no account.

An action may declare optional `key_fields`, an array of names from its `input.properties`, to show those supplied fields first in its confirmation summary, in the array's order. The gateway validates it at load and refuses an unknown name with the action identified. Omitting it preserves the existing rendering. `gateway/AGENTS.md` owns disclosure order, escaping and caps.

**The part of `auth.md` that is the same in every guide has one source, and it is not any guide.** `shared-text.md` in this directory holds it: one fenced block per shared section, with a slot where a connector's own answer goes. A guide carries a projection of a block, which is the block verbatim with its slot filled. **Fix the source, then propagate**; a fix made in a guide's copy is lost at the next reconciliation and the gate names it as a divergence rather than adopting it. `gateway/test/guide-conformance.test.js` holds every guide to it and to the rule that no shipped guide carries operator state, as a ratchet whose baseline may only shrink. Until 2026-09-20 there was no source: twenty-four guides carried the same revoke section in twenty-four hand-maintained copies, which is what `validated()` had been one layer down.

**A manifest's `input` is applied, not described.** The gateway validates a call against the published schema before the module runs and **no connector carries a validator of its own**; `gateway/src/input-schema.js` says what it reads and what it leaves to the module, and `standards/script-contract.md` Published input schema is what binds a connector author. Until 2026-09-20 nothing compared the two sides: eleven connectors had copied a validator and agreed with their own manifests, the other fourteen hand-rolled their checks and held 189 divergences, and a suite of 485 connector tests was green throughout. `gateway/test/agreement.test.js` is what would catch it now, and its baseline may only shrink.

## What a connector writes

Nothing. A module may not write a file, install a package, or read a credential; the gateway's inventory in `gateway/AGENTS.md` is the whole of what this family writes, and it is written by the gateway.

## What a grant is made of

Five layers stand between a module and a vendor call. Which layer holds what answers most questions about connecting. This is the hosted route; on the local-file route the **provider** reads a bound credential file in place of the first three, the module still has a connection record, and the module still never receives the credential. `standards/script-contract.md` Connector modules governs that route.

| Layer | Where it lives | What it holds |
|-------|----------------|---------------|
| Toolkit | Provider | The vendor surface: its base URL and the auth schemes it may carry. Shipped by the provider, or upserted by the gateway for a vendor the provider does not ship |
| Auth config | Provider | How to authenticate that toolkit: the scheme, and for OAuth the app and the scopes |
| Connected account | Provider | The vendor credential, created when a person consents or pastes a key. The module never receives it |
| Connection record | `connections.json` | A pointer: this service and module, under an optional label, use that connected account, at a status |
| Module | Here | Nothing. It asks for a call by action id and sees none of the above |

Four consequences follow, each a fact about the code rather than a rule:

- **An action call uses the record as it stands.** On a hosted grant an ACTIVE record's account is used with no status check first; a local-file grant's file is read on every call instead, and an unreadable one stops the grant. An unlabelled binding with no ACTIVE record may adopt the toolkit's account, and adoption is skipped where that toolkit carries more than one ACTIVE account, judged over all pages the provider returns. Adoption is for unlabelled bindings only, never uses an account held by a labelled row, and never runs on a toolkit that has a labelled row. A module already bound is unaffected by a second account.
- **`start_connect` rebinds.** It writes a new account id over that service, module and label's row, so connecting again replaces which credential that binding uses and leaves the others alone. Nothing revokes the account it replaced. `skills/connect-account/` stops rather than doing this to an ACTIVE grant unless the person asks to rotate; that is the skill's judgment, not the gateway's.
- **One shipped path removes a record, and it is `disconnect`.** It revokes the credential at the provider, asks the provider whether it is still there, and removes every local row holding that provider account **only** when the answer is that it is gone. A grant that is merely inactive keeps its rows, because it is coming back. A status does update short of removal, when a check returns a recognised inactive status: `connect_status` writes what the provider reports, and an action call meeting 401 or 403 refreshes. A provider outage leaves the row as it was, deliberately, so an outage does not read as a lost grant. **Until 2026-09-20 nothing removed a record at all**, and a row outlived the account it named; the `pagespeed/insights` row that stood ACTIVE against a 404 for five sessions is what that looked like.
- **Replacing a credential without reconnecting is not a path this root has.** The adapter implements no update operation, and whether the provider offers one has not been verified here. Reconnecting is the shipped route; check before assuming an in-place edit exists.

**A standing approval is separate from account access.** It removes the gateway's per-call approval stop within a frozen action list, connection, root, optional Playbook and exact string-field limits. The member's yes to the gateway's warning is the whole confirmation; add no second confirmation. Hand-written actions must declare eligibility; curated `change` and `send` rows are grantable under the same rules, `read` rows need no grant, and any scope containing a delete is refused, alone or mixed. A curated `delete` policy kind, a hand-written `delete` declaration or a `destructive` risk each refuses the scope. A scheduled run may send and create or update under its matching grant, never delete.

An explicit `days: null` asks for no end date only when the grant names a Playbook and every kind is `send` or `change`. The stored and listed end is `expires_at: null`. The warning says "No end date: it lasts until you revoke it." For sends it says each send goes out without you seeing it first and cannot be called back; in that same sentence it names the covered sends' list fields, which `where` cannot limit, only when they have some. The proposal binds the raw summaries, cautions and kinds as well as the scope and the warning's exact text. Omitting days keeps the dated default: 90 days for ordinary grants, at most 365; 7 days for heightened grants, except 90 for send-only Playbook grants. Dated send/change mixtures keep 7 days. Calendar create and update both declare `send`, the safer reading because kinds cannot depend on attendees or notification input. `gateway/AGENTS.md` Standing approvals owns storage and matching, and `skills/standing-approval/` owns the member's turn.

## Grants are per module

**One binding per module and label, and several bindings may share one credential.** Both
halves are the model and they are stated together here on purpose. Taught as the first half
alone, a reader builds a mental model in which a module owns its access, and then meets revoking,
which ends every module bound to the same credential, and reads that as a surprise or a defect.
It is neither. The order was the defect.

**Connecting is the first half.** A connection record is keyed by service, module and an optional
label, so two modules on one service are two bindings, even where the vendor would have accepted
one broader grant: the provider holds one grant per toolkit and a record that pretends otherwise
cannot be honoured. The facade is naming and shared scope, never a shared token. **A label lets
one module hold several credentials at once**, such as one per workspace of a self-hosted install:
a call names the label, no label means the unlabelled binding, and an action or `disconnect`
with no label where the module has only labelled bindings is refused, naming the labels. **Two bindings are not always two
human turns.** For an unlabelled connect, `skills/connect-account/` treats each module as its own
turn, which is that skill's policy, and the gateway may adopt a toolkit's account for a module
with no ACTIVE unlabelled record of its own, as What a grant is made of states above. A labelled
connect binds every module of the connector's toolkit under its label to its credential, so one
turn connects them all and one label holds one credential per toolkit. What it never does is share one
module's record with another.

**Revoking is the second half, and it follows from it.** `disconnect` acts on the credential, so
it ends every binding pointing at that credential and not only the module you named; it says
which in `modules_ending` before it does anything. Nothing about that is an exception to the rule
above. A binding is a pointer, the credential is the thing, and removing the thing removes every
pointer to it.

Standing approvals keep that module and label boundary too. A module-wide standing approval expands to its current eligible hand-written and curated actions when proposed and granted; adding an action later never widens a stored grant. Ending a standing approval removes permission to skip a stop, leaving account access in place. Disconnecting or rebinding its provider account ends the match even for a grant with no end date.

**What each half lets you predict.** From the first: a second module has its own record, and
an unlabelled connect gets its own turn through `skills/connect-account/`, though adoption may
spare it a stop; a labelled connect binds the toolkit's modules in one turn. From the second: to keep one module while
ending another, give the one you are keeping a credential of its own first, with no label when
the two share one, since a labelled connection moves as one, then revoke; and
`list_connections` showing one module is not evidence that one credential is all there is. Every
guide's `## Revoking` section carries the same working through, from `connectors/shared-text.md`.

## Adding one

**A shipped `CONNECTOR.md` `## Status` says when the connector shipped and how it was verified, and nothing about a grant, a person, a machine or a harness**, and `auth.md`'s `## Last connected` says only `Yes.` or `Not yet.` Live-proof detail is build evidence and belongs in this repo's build workspace: it is one person's store, it is wrong the moment anybody else reads it, and this repository is public. Decided 2026-09-20, after sixteen of twenty-five were found stating a grant and one had named a person and a harness. The conformance gate fails on a breach and the connector template carries the rule.

`skills/connector-author/` does this from an approved plan; `experts/Connector Advisor/` produces the plan. After Connector Author writes the module, Connect Account is the human grant in its own turn. In use, the copy lands in the owning root's own `connectors/` and the gateway loads it with `--connectors`; this plugin is read-only in use, so a connector meant to ship here arrives by an authoring Playbook, never by a session. Copy `system/templates/Connector Template/`, never a connector from this directory. Every action id a primitive cites must resolve, and every action a manifest declares must exist in `index.js`; the gateway's `--check` refuses to start otherwise.

<!-- generated:index -->

### Development

| Connector | Description |
|-----------|-------------|
| `cloudflare/CONNECTOR.md` | Reaches Cloudflare DNS, zones and their settings, the zone's configuration reads, D1 databases, Pages projects, domains and custom-domain status, production deploys of a signed release payload with its publisher-approved Pages Function, of a site with its Pages Functions, or of a plain static build output, Web Analytics on a Pages project, rulesets, redirect rules and Bulk Redirects, with every removal, setting change, analytics change, redirect write and production deploy confirmed |
| `github/CONNECTOR.md` | Reaches one GitHub account's repositories and issues to read them, list them, and open an issue, and reports the authenticated account |
| `vercel/CONNECTOR.md` | Reads projects, their domains and deployments, removes a project domain, and creates a deployment, uploading its files by reference, with confirmation on every write |
| `stripe/CONNECTOR.md` | Reads customers and charges through one billing grant |
| `monday/CONNECTOR.md` | Lists boards and reads a page of board items |
| `supabase/CONNECTOR.md` | Lists projects and reads one project |
| `google-cloud/CONNECTOR.md` | Reads Google Cloud projects and IAM policy, lists and enables services, and creates restricted API keys, with every mutation stopping for a confirmation that names the project and the resource |
| `vm/CONNECTOR.md` | Reads health, facts and mapped host identifiers, runs a root command, reads and writes one file, and controls a systemd unit, with every command, write and unit change confirmed |

### Analytics

| Connector | Description |
|-----------|-------------|
| `google/CONNECTOR.md` | Reads search performance, URL index state, sitemap details, analytics reports, Drive files, Calendar events, Gmail messages, spreadsheet values, documents, and presentations through eight separate grants, and creates, uploads, renames and moves Drive files, creates and edits documents, writes spreadsheet values, saves and sends Gmail messages with local file attachments and thread replies, and creates, updates and deletes Calendar events, confirming every write unless a standing approval covers creating or updating a Calendar event or sending a new Gmail message with no attachment |
| `clarity/CONNECTOR.md` | Exports Clarity metrics for the last one, two, or three days |
| `bing/CONNECTOR.md` | Reads Bing Webmaster Tools verified sites, search and page performance, crawl diagnostics, URL inspection, feeds, inbound links, and keyword research through one grant |

### Communication

| Connector | Description |
|-----------|-------------|
| `usebouncer/CONNECTOR.md` | Reads verification credits, verifies single addresses and batches, and resumes batch results by identifier |
| `zoom/CONNECTOR.md` | Lists meetings for a user and reads one meeting |
| `linkedin/CONNECTOR.md` | Reads the connected profile and one post |
| `x/CONNECTOR.md` | Reads the connected X account, one post and the account's own recent posts, and creates or deletes one post with confirmation |
| `microsoft/CONNECTOR.md` | Reads Outlook messages, Calendar events, OneDrive files, SharePoint lists, Excel values, and joined teams through six separate grants |
| `calcom/CONNECTOR.md` | Reads and manages bookings, availability, calendars, events, and related settings in personal Cal.com accounts through labelled connections, confirming every write unless a standing approval covers adding booking guests or an attendee |

### Media

| Connector | Description |
|-----------|-------------|
| `youtube/CONNECTOR.md` | Reads the signed-in YouTube channel, uploads and updates videos, sets thumbnails, inserts captions, and manages playlists, with channel and ownership checks and confirmation on every write |
| `elevenlabs/CONNECTOR.md` | Synthesizes timestamped MP3 speech to a local file, lists voices and models, and creates and deletes instant voice clones, confirming every write unless a standing approval covers narration |
| `heygen/CONNECTOR.md` | Synthesizes timestamped WAV speech, manages instant voice clones, discovers avatars and looks, uploads narration, renders caller-chosen Avatar IV or Avatar V video to MP4 with no engine default and reads API wallet and key permissions, confirming uploads, clone changes and video creation unless a standing approval covers the render |
| `xai/CONNECTOR.md` | Synthesizes MP3 speech to a local file with word or character timings, and lists xAI's built-in voices and the team's voice clones |
| `replicate/CONNECTOR.md` | Lists curated model collections, starts confirmed predictions, and returns prediction status and output URLs |
| `google-apis/CONNECTOR.md` | Run PageSpeed Insights on one public URL, translate text through Google Cloud Translation, synthesize speech through Cloud Text-to-Speech, transcribe audio through Cloud Speech-to-Text, and annotate text through Cloud Natural Language |
| `google-vision/CONNECTOR.md` | Detects faces and returns eye coordinates for faces with both eyes available |
| `figma/CONNECTOR.md` | Reads file metadata and lists the files in a project |

### Research

| Connector | Description |
|-----------|-------------|
| `courtlistener/CONNECTOR.md` | Search CourtListener case law, look up reporter citations, and read one docket, one opinion cluster, or the courts list |
| `dataforseo/CONNECTOR.md` | Reaches DataForSEO SERP, keyword, and backlink research through two grants, each recorded write because it spends |
| `tinyfish/CONNECTOR.md` | Search the web and fetch content from up to ten HTTPS URLs through Tiny Fish |
| `notion/CONNECTOR.md` | Searches pages and databases and reads page properties |
| `huggingface/CONNECTOR.md` | Reads model information and lists dataset metadata |

### CRM

| Connector | Description |
|-----------|-------------|
| `zoho/CONNECTOR.md` | Reads mail, Books and Invoice invoices, Desk tickets, Inventory and Bigin contacts through six read grants, and reads, searches, and creates CRM leads with confirmation |
| `hubspot/CONNECTOR.md` | Reads and searches contacts |
| `twenty/CONNECTOR.md` | Reads, creates and updates records, and reads and creates objects, fields and select options in Twenty workspaces through labelled connections, confirming every write unless a standing approval covers a record create or update |
| `wiser-crm/CONNECTOR.md` | Reads, creates and updates records, imports contacts, logs and reads activities, and reads pipeline stages, custom fields, install identity and people in labelled Wiser CRM installs, confirming each write unless a standing approval covers a create, update or activity log |

<!-- /generated:index -->
