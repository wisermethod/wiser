# What changed in Wiser

What changed in this plugin that a member would notice, newest first. Each release is one update to the plugin's `main` branch on GitHub, named by a tag of the form `vYYYY.MM.DD`, with `.2` or `.3` added when there was more than one that day. Each line names the commits that made the change; every commit is public at github.com/wisermethod/wiser. A line says what changed and nothing about what it is worth.

Changes before September 27, 2026 are in the commit history only.

## v2026.12.09, December 9, 2026

- Onboard Root 0.50.16: when it sets up a personal folder, it checks every line of your about and design pages against what you said, once both are written and before it finishes. That step had held only a pointer to the check, and in a trial run it was skipped. It still leaves a design page you locked, or one from a brand you stopped partway, unedited. (9c89402e)

## v2026.12.07.3, December 7, 2026

- The README is rewritten to be easier to read: each app has its own short install steps, Antigravity's are added, and a table says how to update each app. It no longer says to avoid the plugin directory in Claude. (ff68941a)
- The README has a new section, What the hooks do, saying what each of Wiser's four hooks sends and what it writes on your computer. (ff68941a)
- The README now gives the first thing to type in each kind of app: Set up Wiser in a new chat with no folder open in the Claude or ChatGPT desktop app, and Onboard Project in a command-line app or Antigravity. Antigravity's first suggested prompt is now Onboard Project. (ff68941a, cae23693)

## v2026.12.07.2, December 7, 2026

- Wiser saves a piece of work you ask for, such as writing, a plan, a page, a deck or a design, as a file in your folder and tells you where it is. A document or page the app keeps can be a preview and is never the only copy; a question is still answered in the chat. (80493085)
- Where your app can start a separate task, Wiser runs a required review there before it returns the work, and does not call the work final until the review has run. Where it cannot, Wiser says the review is still owed and offers to run it in a new chat. (80493085)
- A correction to the line below: the Wiser endpoint does not keep the old skill names and paths working until March 31, 2027. Since December 7, 2026 it answers an old name or path as one that never existed, so use the lowercase names. (80493085)

## v2026.12.07, December 7, 2026

- Every skill now has one name, lowercase with hyphens, and its folder carries the same name: `skills/Onboard Root/` is `skills/onboard-root/`, and the skill your app lists as `Onboard-Root` is listed as `onboard-root`. All 58 skills are renamed this way. What each skill does is unchanged, and asking in plain words works as before. On the Wiser endpoint the old names and paths keep working until March 31, 2027. Experts and tools keep their names. (8667fc43, d55ec7ec, f900983f, 17c04caf)
- Update root finds the old skill paths written in your folder's own files and proposes the new path for each. It changes nothing until you approve the list, and it reports, without rewriting, the ones in your about, voice and design files, in files another skill keeps, and in your folder's onboarding line. (30eda6ce, 23ae9c68)
- Wiser carries a plugin package for Google Antigravity beside the one for Claude: its manifest, its connector file and one always-on rule. Antigravity loads at most 24,000 bytes of a skill, so the 17 skills longer than that now keep their detail in reference files each skill names at the step that uses it, word for word. (24827275, 4c1b599c, fd2b2d90, 0369c053, f18a2bed, 82e4ba88, cc9bb38e, 5d6f1329)

## v2026.12.06, December 6, 2026

- Wiser now runs connector actions through three tools in place of one: one for reading, one for adding or sending, one for changing or removing. Every connector still does everything it did. Your app can now tell what kind of action is coming before it asks you, and every tool has a title. Your connections, approvals and saved preferences are unchanged. (7c1e3746, b7b52378, cdcefd6e, 9f0b7118)

## v2026.12.05.2, December 5, 2026

- Form 0.7.3 sends your answers in Grok Bot: pressing Send my answers there did nothing, because Grok Bot's card window blocks a browser's own form sending. The button now sends directly, once. Claude and ChatGPT work as before. (f2fe0f65)

## v2026.12.05, December 5, 2026

- Form 0.7.2 sends your answers even when your app is slow to confirm them or never does: Send my answers no longer waits up to a minute, and never sends your answers twice on its own. If the chat doesn't confirm it got them, the form says so and keeps them for you to copy. Claude and ChatGPT work as before. (15d0c5d7)

## v2026.12.03, December 3, 2026

- Build Brand 0.7.1 declares your brand work folder a project before saving there whenever its declaration is missing, and tells you to quit and reopen Claude if your looks or boards do not show. (ca047c1d)
- Build Voice 0.19.4 records the portrait and sample pieces alongside the questions that showed them, with the same answer statuses as the rest of the run. (ca047c1d)
- Ask in a Form 0.2.3 switches to chat for non-board questions for the rest of the conversation when you say a form did not appear. In Claude or Cowork it tells you once how to restart the app. Board questions go back to the skill showing the boards. (ca047c1d)
- Set Up Wiser 0.4.7 gives Claude Cowork's current steps: create the project, paste the text into Instructions, then link the Wiser folder from Context. (ca047c1d)
- Connect Account 0.8.6 tells you when Wiser has no connector for the service you asked for and points you to Connector Advisor to plan one. (ca047c1d)

## v2026.11.30.2, November 30, 2026

- 3D Scene 0.2.0 is new. Ask for a 3D opening for a website, and it builds one three.js scene from your own mark or material that moves as the visitor scrolls and settles into a finished still, which is what shows wherever motion cannot run. It checks the scene with its tool, renders it at a fixed set of sizes, has the Creative Director audit it in a separate pass, and hands over a scene bundle with its renders and a record, which DevOps' Site Author files into a kit site at kit 0.7.0. A scene can leave room for the page's own copy, its heading among it, pinned inside the scene. It animates a mark you already have and makes none, and it declines an asset that needs a decoder fetched at run time, such as DRACO or KTX2, and asks for a form that needs none. (0dc634ca, 785bef71, 6fbd304d, 8b33ca55, 67e02e17, 96ca0b50, 94eb678d, edc070b0, ec10eca3, 2a10e961, 1d3b28aa)
- scene-render 0.3.3 is the tool behind it. It checks a scene bundle against 3D Scene's rules, renders it at named scroll positions in a headless browser on your computer, and measures in pixels whether the renders repeat and whether the moving scene hands over to its still without a visible jump. (0dc634ca, 785bef71, 6fbd304d, 67e02e17, 4f91b037, c6be4ce5, 461b39b9)
- Designer, Marketing Page Design and Animated Explainer send a request for a moving 3D scene to 3D Scene, and the Creative Director's Audit covers one. (0dc634ca, 785bef71, 6fbd304d, 96ca0b50)
- The Cal.com connector's guide names three things hosted Cal.com refuses or lacks: a webhook with its own headers, a reschedule into a time whose buffer is busy unless the host allows the conflict, and an event type's own conflict calendars, which are set only on Cal.com's page. (6b170863)

## v2026.11.30, November 30, 2026

- The Wiser CRM connector 0.2.2's guide says where on your Wiser account page an install's address goes: the Add a service tab of Connections, under Wiser CRM, now that Connections has three tabs. (15348134)

## v2026.11.29, November 29, 2026

- Build Brand 0.7.0 makes your look with the Wiser connector alone. Where this session cannot read the plugin's own programs, it gets the two sets of files it runs from, its programs and its font pack, through the connector, works from them beside your folder, and removes them when it is done. Before it asks you anything it checks that Node on this computer is v20.19 or a later v20, v22.7 or a later v22, or v23 or later; where it is not, or the files cannot be got, it stops there, saying your look isn't made yet, and nothing of yours is lost. (aaacb587, 78f1dc71, 4da5443b)
- When Build Brand locks your look, each font it uses from outside your folder is copied into a `fonts/` folder beside `typography.css` in your work folder, a font from Wiser's own library with its licence, and the style file names them there; a font already in your folder stays where it is. It used to name library fonts inside the plugin's own folder, which changes at each update and is not on your computer at all when the files came through the connector. Replacing a locked look archives the earlier `fonts/` with the rest. (aaacb587, 78f1dc71)
- Housekeeping 0.9.8 takes its safety snapshot before an approved update to your folder when you ask for it directly, on the connector alone as well. Where nothing names a folder for the snapshot, it makes a temporary one outside your folder and removes it once the change is checked or put back; where putting a change back fails, it keeps the snapshot and tells you where it is. On the connector alone it used to apply the change with a hand-made copy, saying its snapshot tool could not be delivered. (e8e57cb7, 96713098)
- Onboard Root 0.50.13 does the same when it makes a personal folder that already holds your work into your Wiser folder. When a brand design stops before its first question, having saved nothing, Onboard Root treats it as a design step that wrote nothing, as it does a stopped simple or brief run. (e8e57cb7, 96713098, aaacb587, 78f1dc71)
- When a skill gets Wiser's own programs onto your computer through the connector, it now asks for Node v20.19 or a later v20, v22.7 or a later v22, or v23 or later, in place of Node 18, since other versions, Node 21 among them, cannot load them. (6cf70496)

## v2026.11.28, November 28, 2026

- The local gateway connects only the services you list for it. A new connection there answers that it is made on the Wiser endpoint, unless your own `policy.json` lists the service, or one of its parts, under `local_connect`. A connector whose key is a file on your computer needs no listing, and connections you already have keep working. (a401cfb0, 8aec65c1, b649c7ef)
- The Wiser CRM connector 0.2.1's guide names the Wiser endpoint as its default route: an install's address is saved on your Wiser account page, and the local gateway is used only when you ask for it. The guide no longer says the connector runs only on the local gateway, which stopped being true with 0.2.0. (b649c7ef, 7925e575)
- Connect Account 0.8.5 sends a missing install address on the Wiser endpoint to your account page, never to a file on your computer, and a local gateway's refusal back to the endpoint unless you asked for the local gateway for that service. Connection Troubleshooter 0.5.11 and Set Up Connectors 0.5.4 say the same. (b649c7ef, 7925e575)
- A host that keeps install addresses itself can say where one is added, so its refusals stop naming `installs.json`; the Wiser endpoint does this from its next update. (a401cfb0)

## v2026.11.27, November 27, 2026

- The Google connector 0.10.0 can delete a calendar event. `google.calendar.delete_event` removes one event for every attendee, asks first every time, and can never be pre-approved. An answer from Google that carries a refusal is reported as a refusal, never as deleted. (63d94cb3)
- The Cal.com connector 0.1.5 lets you pre-approve two actions, adding guests and adding an attendee to a booking, after the usual warning. Every other Cal.com action still asks each time. (63d94cb3)

## v2026.11.25, November 25, 2026

- A new connector, Wiser CRM 0.2.0, reaches your own Wiser CRM, each install at its own address. You connect each install under a short name you choose, and enter the agent's Access service token as two fields, its Client ID and its Client Secret. The address comes from a file only you write, `installs.json` in the gateway's folder on your computer, never from the conversation, and the page where you enter the token shows that address first. It reads contacts, companies and deals, one record at a time or a lookup by email or domain, the pipeline's stages and the custom fields, the activities on a record, the install's People list, and which install answered. It creates and updates records, imports up to 500 contacts at a time, and logs a note, call, email or meeting, each only after you approve it. Before any write, Wiser reads which install answered and checks it against the name you connected it under. It works through the gateway on your computer; the Wiser endpoint follows. (1f32c5ef, 4eeb0650, 1866c698, 043e177b, 4b5014cb, e01eda50, b45fd53a)
- Connect Account 0.8.4 shows a Wiser CRM connection's address before it hands you the link to enter the token. (1866c698, 043e177b)
- Connector Advisor 0.7.2 and Connector Author 0.5.6 carry two lessons from building it: a read the service's own code says can write, such as a setup step run on first use, is described as one; and undoing a write after a failed check is another write, so the answer says what the first write set off that stays. (15e7f5f9)

## v2026.11.24.4, November 24, 2026

- The Cloudflare connector 0.13.0 lets an app's agent get through Cloudflare Access with one header. `access.create_app` can set a new app to read the agent's service token from a single `Authorization` header, and checks the stored setting after creating it; `access.get_app` shows that setting as `single_header`. `access.set_single_header` turns it on or off for an app that already exists: it writes the app back with only that setting changed, refuses an app holding a setting it would not send back unchanged, such as a stored sign-in secret, makes no change when the setting already reads as asked, and puts the earlier settings back when the result is not what was asked. It asks for approval every time. When Cloudflare refuses an Access change, the error now carries Cloudflare's numeric codes. The upgrade guide says what to read before trying again when the answer to a database adoption or migration is lost. (9e8f85a7, 38f7fffc)

## v2026.11.24.3, November 24, 2026

- Onboard Root 0.50.12 can make a folder that already holds your work into your Wiser folder without copying anything over it. Once you approve that, it adds only the starter files the folder is missing, each one only where nothing is already there, from the plugin on your computer, so it needs no download. A folder's name and your own name are kept apart, and it says how far a folder got: its files set up, opened in your app, or set up with you. A run nobody is there to answer stops before the voice coach and the design question, whether the folder was empty or already held your work, leaves them waiting for you, and never takes a missing answer as a choice; where you gave no name, it writes "the folder owner", asks your name the next time you are there, and its optional check never takes that stand-in as your name. (f0a7b7b8, 9435b79c, 93c5626f, b5866436)
- Housekeeping 0.9.7, when it helps make an existing folder your Wiser folder, can leave links that were already broken before it started, if you approve the list it shows, and still refuses any link the change itself breaks. Where only a copy made for this may be written, the untouched original serves as the way back, once the two are checked file by file. (f0a7b7b8, 9435b79c, 93c5626f, b5866436)

## v2026.11.24.2, November 24, 2026

- The CourtListener connector 0.2.0 looks up reporter citations. `courtlistener.caselaw.lookup_citation` takes a citation's volume, reporter and page, or a passage of text up to 64,000 characters, and returns each citation CourtListener recognises with its matched cases and a status: one case, several cases, not found, a reporter it does not know, or past its limit of 250 citations in one request. It only reads and asks nothing first. Its guide no longer says the connector's four other actions are unverified live; they were proved on September 8. (7e061c23)

## v2026.11.24, November 24, 2026

- Housekeeping 0.9.6 no longer holds a folder with no knowledge set short of the current layout for lacking a knowledge router. On "update root", a session read the layout standard's third contract row as owing the file `memory/knowledge/AGENTS.md`, found none, and left the folder marked as behind. That file is made the first time you add a knowledge set, and a folder with no set owes none. The standard now says so in that row, and Housekeeping says it where it works out what is owed. (c080074f)

## v2026.11.23.8, November 23, 2026

- The Cal.com connector 0.1.4 words three actions for the person who reads them. Creating a booking now asks for approval in plain terms, what decides the kind of booking and what Cal.com needs, in place of Cal.com's notes for developers. Reading open slots, and calculating them from a routing form, says that Cal.com takes `start` and `end` as UTC, a date alone meaning midnight UTC for `start` and 23:59:59 UTC for `end`, which can show the evening before in your own time zone; reading open slots also lists every way to name an event type in full, where Cal.com's long text used to be cut. Reading open slots or busy times says that on the Wiser endpoint an answer Cal.com takes longer than 20 seconds to give comes back unconfirmed, which a slow imported calendar feed can cause, and the connector's guide says to read busy times one calendar at a time to find it. Nothing a call does is changed. (af59f115, 61c3339a)

## v2026.11.23.7, November 23, 2026

- The Cal.com connector 0.1.3 no longer shows the private address of a calendar feed imported into Cal.com. A feed's address, such as a Google Calendar secret iCal link, lets anyone who has it read that calendar, and listing your calendars used to show it. The address is now withheld wherever a calendar answer would carry it. You can still read a feed's busy times, or turn it on or off for clash checking, by naming it with its credential number and `ics-feed`; the connector looks the address up itself. Google calendars, credential numbers and a booking's calendar links are unchanged. (f48f65ad)

## v2026.11.23.6, November 23, 2026

- The Cloudflare connector 0.12.0 reads who an app's sign-in list lets in. `access.list_staff` returns the emails one reusable Allow policy admits and changes nothing, and `access.get_app` now gives each of an application's policies with its decision, so a staff sign-in list is told from the policy that lets an agent in. `access.list_service_tokens` lists an account's Access service tokens by id and name, with each one's expiry where Cloudflare gives it, and never a secret. (c9927c60, 92eac9c1, 46f2931b)
- The connector is ready for Wiser CRM 0.3.0, whose install asks for the first owner's email address and can carry a brand name, an accent colour and a sender name for the notice email. A release installs only with one complete set of the settings it declares, and each value you give is checked against the form the Cloudflare connector's guide sets for it before anything is written, so a malformed brand name, accent colour or sender name is refused rather than installed as the app's default. Wiser CRM 0.2.0 installs as before. (c9927c60, 92eac9c1)
- Cloudflare Setup 0.2.1 says that an app's sign-in setting takes the Zero Trust team domain as the whole address, with `https://` in front. (c9927c60)

## v2026.11.23.5, November 23, 2026

- The Cal.com connector 0.1.2 can read and change a Google Calendar event that Cal.com created: those events have ids beginning with an underscore, which the connector refused before. Every other action is unchanged. (33a882ce, 381c7c67)

## v2026.11.23.4, November 23, 2026

- Housekeeping 0.9.5 corrects four things a session with only the Wiser connector did on "update root". It now gets the reference checker as its own step and stops where the scan did not run, where it had written a plan without one. It decides where the template comes from before it reads any template path, so no failed step shows first. It asks one question for the listed changes, the plan file's creation among them, and writes nothing a member did not approve. It reads the Archives rule before it names the copy of a file it replaces. A stop on that path removes the files it had fetched. (7a0497cc)
- Onboard Root 0.50.11 does the same where it brings an existing personal folder up to date, and says the onboarding is paused where Housekeeping stops without a plan. (7a0497cc)

## v2026.11.23.3, November 23, 2026

- The Cal.com connector 0.1.1 can run on the Wiser endpoint as well as on the local gateway: it no longer reads one of its own files when it starts, which the endpoint cannot do. Its actions are unchanged. (9254661a)

## v2026.11.23.2, November 23, 2026

- A new connector, calcom 0.1.0, reaches personal Cal.com accounts: bookings and their attendees, event types, available slots, schedules, calendars and busy times, conferencing apps, contacts, Events, webhooks, workflows, insights, out-of-office entries and Discover, 185 actions in all. Connect each account once with an API key from Cal.com's Settings > Developer > API keys, under a name you choose, and name the account on each request; several accounts work side by side. Every change, send and delete asks you first, and webhook signing secrets and meeting join codes are never shown. Teams, Organizations and Platform actions, and uploading an Event's images, are not included. (d20e8a11)

## v2026.11.23, November 23, 2026

- Housekeeping 0.9.4 answers "update root" for a personal folder in a session that has only the Wiser connector. Where it cannot read the plugin's template and reference checker on your computer, it gets both by the page `tools/DELIVERY.md`, sets them down beside your folder and never in it, and removes them when the plan is written and again after the change. A folder of another type still needs the plugin, and the skill says so in one sentence. With the plugin installed nothing changes. (2a9aa09e)
- Onboard Root 0.50.10 does the same where it brings an existing personal folder up to date, and records a check that needs the plugin as skipped, with that reason. (2a9aa09e)

## v2026.11.22, November 22, 2026

- Wiser's own files now reach a session that cannot read the plugin by one procedure, the page `tools/DELIVERY.md`. The session asks the Wiser connector for a named set of files, checks the archive it gets against its SHA-256, unpacks it, and removes its own copy. Where a step cannot be done it says so in one line and stops; it writes nothing from memory. (989893e8)
- Onboard Root 0.50.9 sets up your folder from the plugin's own template where the session can read it, and otherwise gets the starter files by that page. It no longer starts with a download that Claude Cowork refuses, so setting up with only the Wiser connector shows no failed step before your folder is made. (989893e8, 609734a2)
- The plugin no longer installs old copies of its own files. The 118 files under its `zArchive/` folders are removed; each is still in the repository's history. (a11e964d, 9fe32f95)
- The ElevenLabs 0.1.2 and HeyGen 0.1.1 connector guides name the releases that shipped them where they said Unreleased, and the image tool 0.3.6 sends a request to generate a picture to Media Generator without saying its connector is not shipped. (99726b17)
- The Cloudflare connector 0.11.2 guide records that the publisher's catalog for Pages deploys is published and matched its pin when read on November 22, 2026, where it said none was published. (99726b17, fe1d1cee)
- Set Up Book 0.1.3 and the Publisher expert count the bleed Book Publisher makes on the outer, top and bottom edges of a print interior, leaving only bleed on the bind side as a gap, and read six PDF/X checks where they read five. (99726b17, fe1d1cee)
- The render tool 0.3.3 says its `pdf` command runs only on your own computer, and the guide to running tools lists it among the commands that need a browser there. (99726b17)
- Create Presentation 0.11.3 offers only the charts the chart tool draws, a bar chart or a line chart, and names any other chart as a gap at its slide. (99726b17)
- SEO Assets 0.14.1 and seo-data 0.2.6 describe the Search Console sections of an audit as plain lists, an empty one included, which is the shape the tool accepts. (99726b17)
- Four more places where a chat was sent into a refusal are corrected: the Vercel connector 0.4.2 says its file upload and create actions run on the local gateway only, the Webmaster expert 0.4.10 says a crawl on the Wiser endpoint reads at most 10 pages, icon-set 0.2.4 no longer sends an existing SVG to the image tool to edit, and deck-export's setup no longer says a proxy makes a deck load from a CDN. (d68added, fe1d1cee)

## v2026.11.21, November 21, 2026

- The render tool 0.3.2 has a new `pdf` command. It turns a finished HTML page into a PDF at the page size and margins the page's own print styles set, and can add a page-number footer. It runs on your own computer; the Wiser endpoint does not serve it yet. (e639a6ca, 404c6613, 746dfafc)
- A new tool, word-document 0.2.1, creates a Word document and writes a fresh copy of one with tracked edits added, accepted or rejected, or with comments added, and lists the tracked edits and comments a document holds. Each edit or comment it adds names its author. It runs on your own computer. (e639a6ca, 404c6613, 746dfafc)

## v2026.11.20.2, November 20, 2026

- Setting up Wiser now works in Claude Cowork with only the Wiser connector added and no plugin. Onboard Root 0.50.8 gets your starter files through the connector when Claude refuses the download, where before it left your folder empty, and Set Up Wiser 0.4.6 gives the project steps in the chat without a page it cannot open there. (a2f2d215, edf9c9ff, bf2b05a2)
- Where your starter files cannot be fetched at all, Wiser says so, tells you what to try, and stops. It never writes them from memory. (bf2b05a2)
- The Install steps for Claude Cowork start with the Wiser connector, added from one button on your Wiser account's Install page or through Claude's own menus, and add the plugin only for what your own computer does. The README, `gateway/SETUP.md` and Set Up Connectors 0.5.3 say so, and Set Up Wiser sends you to Wiser's page among Claude's connectors to sign in again. (6ccb8cbd, 54527222, a62d86ec, eca5f7cb, a2f2d215)

## v2026.11.20, November 20, 2026

- The Cloudflare connector installs Wiser CRM's lead intake beside the CRM from one signed release. `workers.deploy_worker_release` takes the app to install: the public intake Worker deploys with its own database and an email notice pinned to the address you give, and the CRM is bound to that same database. Before a migration or a deploy writes anything, the connector reads the database's own migration history and refuses one that belongs to the other app. Releases in the earlier format install as before. (8c92e048, ad7470bc, 654d7011, dda1b57e, fa77c062)
- Three new Cloudflare actions read, turn on and remove Email Sending for a domain. Turning it on asks first and lists the five DNS records it adds; it changes none of the domain's existing mail records. The two that write need the Email Sending: Edit permission on your token, added on Cloudflare's token form. (8c92e048, ad7470bc)

## v2026.11.18.4, November 18, 2026

- Set Up Wiser 0.4.5 gives a Claude Cowork project a description that also has every chat look for Wiser's skill before it agrees to an instruction about how to work with you, such as to stop asking before it does something, or remembers one. It is the block in the chat. The link to the setup page now says when your account gets Wiser's skills through the connector, so the page shows a description to paste, with a Copy button, where it showed three words to type. If you made your project earlier, paste the new description into its Edit details. (6f22b65d)
- Asked to run one of Wiser's tools by name, a session with the plugin installed finds the plugin's folder from an installed skill before it searches your computer, and does not take another copy it finds on disk for the installed one. (6f22b65d)
- Wiser counts as installed in an app only where that app lists Wiser's skills in the chat. Files left on disk by a plugin you switched off are not read as Wiser's skills or tools. (6f22b65d)

## v2026.11.18.3, November 18, 2026

- Seven connector guides (xAI, ElevenLabs, HeyGen, Cloudflare, Vercel, YouTube, Bouncer) now say in one section which actions run only on your own computer, and why. Connector Author 0.5.5 calls a connector finished only once it is proved on the Wiser endpoint or its guide says why it cannot run there. (c13a86d3, aed7cf02)

## v2026.11.18.2, November 18, 2026

- Animated Explainer 0.5.0 makes a picture on a site respond to scroll, pointer or entering view, alone or after a load timeline, with a finished still wherever motion cannot run. Its handover records the input mapping, rendered positions and measured budgets. Marketing Page Design 0.5.2 and Component Design 0.2.8 send a picture's scroll or pointer motion there, and Creative Director 0.6.3 judges a response's timing by the settle time its brief states; page effects, form behaviour and canvas pictures stay outside the route. (ee11aa26, 9645d6a4, 1f976d99, e02d9d15)
- Pages deployments require the publisher's signed layout catalog to match the exact SHA-256 pinned in independent connector trust, as well as verifying its signature. An older validly signed catalog cannot replace the approved layout list. Every Pages deploy route keeps the online check and refuses a mismatch before any Cloudflare call. (7e750ba1)

## v2026.11.18, November 18, 2026

- The license now names First Strategy LLC, which operates Wiser Memory, as the holder of Wiser, where it named EffectiveSC. It is Wiser Plugins License 1.3; what you may and may not do is unchanged, and an organization asks for its license at wisermemory.com. A new domain plugin starts with Wiser Domain Plugin License 1.2, which names the same holder. (9b0fb1db)

## v2026.11.16, November 16, 2026

- Asking for something Wiser names as a gap no longer gets a refusal where your app can make it itself. A logo or a name is made by the session, which says once that no Wiser skill covers it, and it becomes your brand's mark only when you say so. A result that can only be looked up or judged, such as a trademark search or a security opinion, is still never made up. Designer 0.9.13, Build Brand 0.6.1 and Publisher 0.1.1 follow the rule. (38bc7f4c, 17918767, b35b9a2d)
- Set Up Wiser 0.4.4 gives a Claude Cowork project a longer description to paste, where your account gets Wiser's skills through the connector: one sentence that has every chat in the project look for Wiser's skill before it starts. Other accounts still type the three words. (ee45f822, 17918767, b35b9a2d)

## v2026.11.14.3, November 14, 2026

- Bringing an existing folder up to date now marks it with the current layout number, so it reads as current afterwards. Housekeeping 0.9.3 and Onboard Root 0.50.7 take the number from the folder standard, where they named the previous one. (8e210a5f)
- When Wiser asks before an action and you confirm, an earlier request not to be asked, or an agreement in the chat to stop asking, does not count as that confirmation. (8e210a5f)
- The install steps start with the connector: add it to your app and sign in to get Wiser's skills and the tools that run on Wiser's side, and add the plugin for tools that work on your own computer and work you keep in a folder. (8e210a5f)
- Marketing Page Design 0.5.1 and Webmaster 0.4.9 each correct one reference left by the previous release. (8e210a5f)

## v2026.11.14.2, November 14, 2026

- Site building and publishing move to DevOps as one chain: Site Author and its kit, Cloudflare Pages, Vercel Deploy, pages-functions, and Site Publisher's publish gate. Webmaster retains site audits and the search-artifact gate. SEO Assets, Illustrator, Animated Explainer and Profile Page hand site work over as files. Marketing Page Design retains page design without a product-wide website denial. Cloudflare account setup, DNS and every connector stay in Wiser.
- Pages deployment verifies publisher-signed release contracts and a signed layout catalog against independent publisher trust, retaining payload and credential screens. The site-owning plugin carries its release layouts and approved Function facts.
- User-root site declarations follow the installed site-authoring capability; the root template carries contract 6.

## v2026.11.14, November 14, 2026

- Pages on a new or upgraded site now include X / Twitter card metadata with their existing title, description and share image. Site Author 0.9.3 adds the tags to the shared layout; Upgrade installs them on an existing site. (50a672ab)

## v2026.11.13, November 13, 2026

- Asked to stop asking before each action, Wiser no longer agrees in chat: that is a standing approval, and Wiser proposes one, shows you its warning and grants it only on your yes. The approvals tool now says so itself, for an app that reads nothing else first. (cd38f4de)
- When a book or a video needs the Wiser plugin, Wiser now says you are already connected, that the plugin and a folder on your computer are also needed, and that adding it takes a few minutes, with the link. (cd38f4de)

## v2026.11.12, November 12, 2026

- Wiser now asks before it replaces or removes anything in your about, voice, design or competitors file. Asked to swap or rewrite one of them, it names what the file holds that would be lost and waits for your yes before it copies or writes anything; your request for the change is not that yes. Adding to the file while everything already there stays does not ask. A build or rebuild you ask Onboard Root, Build Voice or Build Brand for runs on that skill's own confirmations, as before. The rule is in Wiser's own rules and in the Always section at the top of a Wiser folder's `AGENTS.md`, whose third and fourth lines change; Housekeeping replaces an older section on your approval when you ask it to update the folder. A new folder's starter files carry it. (da35f678, d673a4d4, 553f8c0e)
- Asking for a website no longer gets a page designed by Marketing Page Design: that skill now hands a request to build a website, a one-page one included, to Site Author before anything is designed, written or published. (da35f678)
- Asking for a native Keynote deck now starts at Create Presentation, which sends it to the keynote-render tool's page and offers no HTML deck or `.pptx` file in its place unless you ask for one. (da35f678, d673a4d4)
- An installed tool is easier to find. `tools/AGENTS.md` says where the installed plugin is and how to run the command a tool's page shows, including in an app that runs commands in more than one place, where a search of your home folder that finds no plugin shows nothing; `tools/RUNNING.md` records where Claude Cowork keeps the plugin; every tool page and Data Analysis point there. (da35f678, d673a4d4)
- Site Author's site kit installs on a current npm. Its lockfile gains two entries that npm 11.10.1, the one Node 25.7.0 carries, refused the file without; no package version changes. (8e8dc2fd, 0ff6fe55)

## v2026.11.11, November 11, 2026

- Seven tools now ask for no install before their everyday commands: data, sitemap, tag-audit, Content Harvester, keynote-render, render's diagrams and deck-export's starter decks and exports. data, Content Harvester and keynote-render each carry one compiled file with their packages inside and use it when nothing is installed, or when what is installed differs from the versions the tool was built with, saying so in one line. sitemap, tag-audit and Content Harvester ask for one package only when a proxy variable is set. render reads Mermaid, and deck-export reads reveal.js with its themes and fonts, from copies carried in the tool, each with its licence beside it. Making a PDF or a picture still asks for the browser it needs, as before. (157f7830)
- Every Wiser folder's `AGENTS.md` now opens with an Always section: five rules for an app that reads the folder but not Wiser's own rules (find the skill first, a question gets an answer, name the loss before a write, never promise to stop asking, a review is owed until it runs). Onboard Root writes it into a new folder, and Housekeeping adds it to an existing folder, or replaces a differing one, on your approval of its plan. (157f7830)
- A review of a piece of work that cannot run in the app you are in is offered in a new chat, and you may decline it; a review of a change to a Wiser folder cannot be declined. (157f7830)
- Site Author's description now names a website, so asking for one finds it. (157f7830)
- Site Author, Set Up Book, Publish Book, Animated Explainer's video path and Media Generator for any video now check this app's own skill list before treating connector-served text as needing installation. An installed skill continues with a folder or asks only for one; a connector-served skill with no installed copy gives its install sentence and stops; uncertain provenance uses the folder test alone. A stopped run gives only one plugin sentence or folder prompt per chat, including across called skills, and a caller skips only the same check it took and continued. Book setup checks before planning and reads the tool contract and current platform documents before dependent choices; every video request checks before connector or model work or a tool handoff, then generation takes direction, model choice and spend disclosure in that order. Local tool pages and project files open after the check continues. (157f7830)

## v2026.11.10.2, November 10, 2026

- Two more of Wiser's tools can now also run through the Wiser connector, in a browser Wiser opens for one call and closes after it: turning one HTML page, SVG drawing or Mermaid diagram into a picture, or taking a picture of one public web page (render), and turning one ZIP of a slide deck and its files into a PDF or into pictures of its slides (deck-export). Each tool's page gives, for each command that can run there, the largest input it takes and its time limit, and which commands stay on your computer; the connector does not offer them to members yet. (75fd923d, a00b9282)
- On your computer, render and deck-export read only what you give them: a page, drawing or deck that points at a file you did not include, or at an outside address, is now refused whole with the reason, instead of rendering without it, and render no longer reads files beside a page you name; put those files in a ZIP with it. Pictures and PDFs of self-contained inputs are as before. (75fd923d, a00b9282)
- deck-export's starter deck now carries its theme's fonts, so a deck it scaffolds exports as it is. (a00b9282)

## v2026.11.10, November 10, 2026

- Six more of Wiser's tools can now also run through the Wiser connector, so a member with only the connector can use them: describing, totalling, charting and computing over one data file (data), finding dashes in one draft (copy-check), checking one page's HTML for search basics (seo-page-analyzer), reading search exports (seo-data), gathering public feeds and pages into one archive (Content Harvester), and a short crawl of a site that answers in one go (site-crawl). Each tool's page gives, for each command that can run there, the largest input it takes and its time limit, and which commands stay on your computer; the connector does not offer them to members yet. (0de4b550, f4aaed6b, e571acc0, 709cab50, 10243b53, 0fbe1b21, 41af031c, da82fbf8, 96b1db13, 96fe5fa5)
- On your computer those tools work as before, apart from limits each page now names: data refuses a row over 2,048 fields and a delimiter longer than 8 characters, seo-page-analyzer a page with more than 10,000 structured-data values, and Content Harvester a run with more than 100 topics or 1,000 items, each with a reason, instead of running out of memory. (e571acc0, 709cab50, 10243b53, 96b1db13, 96fe5fa5)
- seo-data's audit now reads an export that begins with a byte order mark, as files saved on Windows often do, where it refused it before. (41af031c)

## v2026.11.09.3, November 9, 2026

- X can now publish a post or a reply to a post, each after you confirm it. A post is held to 280 characters, with most characters outside Latin scripts, emoji among them, counting as two, and text with a link is refused unless you allow links, so a link goes in the first reply. (ef4aa8fe)
- X's reads now check what X sends back, and reading a post X cannot find now answers with an error that says so instead of a reply your app cannot read. X answers a delete as done even for a post that does not exist, so a deletion is confirmed by reading the post afterwards. (ef4aa8fe)
- Any connector action that gives back nothing now answers with an error instead of a reply your app cannot read. (ef4aa8fe)

## v2026.11.09.2, November 9, 2026

- Wiser's install steps now match what each app does, measured on November 9. In the ChatGPT desktop app you install lowercase `wiser`, the one with the branch icon, from Browse directory; after adding Wiser's marketplace you go back there, since the Marketplace tab installs nothing itself. A server you add for Wiser yourself in the ChatGPT desktop app or Codex is named exactly `wiser`: they treat any other name as a second Wiser, with every tool twice. In Claude, a Wiser connector you added before installing the plugin is the one the plugin uses, so there is nothing more to press. ChatGPT on the web, which installs no plugins, has its own steps, and the README says Cursor cannot sign in to Wiser yet. (27b84bee)
- Set up connectors and Set up Wiser now notice when one chat holds two Wiser servers. In the ChatGPT desktop app and Codex they say which one to remove; in Claude, where two are always two different Wiser endpoints, they ask which one the chat should use. (27b84bee)

## v2026.11.09, November 9, 2026

- Wiser can now connect X: it reads your account, one post and your account's own recent posts, and deletes a post after you confirm. Posting comes in a later release. X bills every call to the developer account that owns the app, so you connect X through an X developer app of your own; the Wiser connector offers X only to the accounts it is set up for. (eb8085ec, 3d74f9ad, 2fb82052, 78a0e3b6)
- Connect Account no longer stops on the Wiser connector for a service whose guide gives the connector a route of its own, as vm's, twenty's and X's do, just because the same guide also explains a route with your own app on the local gateway. When the connector does not offer a service to your account, it now tells you the route to take instead. (837608d6, 2fb82052, 78a0e3b6)

## v2026.11.08.2, November 8, 2026

- Each of Wiser's tools now says on its own page whether it runs only on your computer or can also run through the Wiser connector, and for a command that can, the largest input it takes there and its time limit. Sitemap's `fetch`, tag-audit's `audit` and icon-set's `search` are the first three; the connector does not offer them to members yet. (bee3ec18, cf1fe3cd, 1a96d348)
- Tag-audit no longer follows a redirect to your own computer, your local network or another reserved address, or to an address that is not a web page: it stops before requesting it and names the reason. A redirect carrying a user name or password now gets its own named error, which leaves them out. Sitemap and tag-audit also refuse the local-use address range `64:ff9b:1::/48`. (c45a940d, b11bd900)
- Wiser now lists the apps it publishes install steps for, and its README's Install follows that list. A plugin set up with Onboard Plugin Root gets such a list, and Housekeeping proposes one for a plugin without it. (bee3ec18, cf1fe3cd, 1a96d348, 078a179d)

## v2026.11.08, November 8, 2026

- The warning you answer before approving something in advance is now short enough to read: what it lets your assistant do without asking each time and for which work, how long it lasts, and "Yes or no?". For example: "Create a new Gmail label without asking you each time, for the "client-launch" Playbook in "My Work". No end date: it lasts until you revoke it. Yes or no?" (5b23e665, 5a269d8f)
- Approving sending adds one sentence: each send goes out without you seeing it first and cannot be called back, and where the sends take lists of people, such as Gmail's to, cc and bcc, those lists can't be limited. Approving spending money, publishing or giving someone access adds one sentence saying it can happen with nobody looking first and can't be called back. A connector's own warning, such as ElevenLabs credits or HeyGen prices, is still shown word for word. Gmail sending's own warning is gone, since the send sentence now says it; an approval you made with it keeps working. (5b23e665, 5a269d8f, 3cf83260)
- If what an approval covers changes between the warning and your yes, even where the warning reads the same, Wiser asks again with the new warning. (5a269d8f, 8c2ed886)

## v2026.11.07.3, November 7, 2026

- When you approve one of Composio's Gmail, Google Calendar or Google Drive tools in advance, its warning and the line that lists the approval now read as one sentence, such as "lets your assistant create a new Gmail label", instead of breaking off at a full stop. Three of those tools are described more plainly: changing an unsent Gmail draft, moving an event between your calendars, and creating a Google Drive file from text. (7edb9e70, 5bf18d70)
- If an approval you have revoked is asked for again with the same yes, for example after a connection dropped mid-answer, Wiser now says it was revoked instead of answering as if it had just been made. Nothing runs under it either way. (5bf18d70)

## v2026.11.07.2, November 7, 2026

- Wiser can now use 46 of Composio's own tools for Gmail, Google Calendar, Google Drive and Outlook, with no connector written for them: labels, conversations, drafts and contacts in Gmail; calendars, free time, quick add and changing or moving an event in Google Calendar; folders, comments and saved versions in Google Drive; mail, people and calendars in Outlook. Reading runs straight away. The 10 that write stop for your yes first. Each call reaches only the account you connected. (59c7388b, bd89b3e8, 2b33060f, c7bfc6a3, a78e60ad)
- When one of those tools stops for your yes, the stop now opens with one plain line saying what it will do, then the details that matter most, such as who an invite goes to and when. (f312b8d4, c7bfc6a3)
- You can now approve a Playbook in advance to send and to create or change things until you revoke the approval, instead of for a set number of days, and the warning says so in plain words. Nothing can approve a delete in advance: a delete always stops for your yes. Creating and updating Google Calendar invites can now be approved in advance too, as sending. On the Wiser endpoint an approval with no end date can't be saved yet, so choose a number of days there for now. (2b33060f, 8727c784, 06df051e)

## v2026.11.07, November 7, 2026

- A calendar invite Wiser creates or updates in Google Calendar can now carry a Google Meet link: ask for one and Google adds it, so you no longer open the event in Google Calendar to click "Add Google Meet video conferencing". The answer shows the link. If Google is still making it, the answer says so and says to read the event again to get it. An update that doesn't ask for a link leaves an existing one as it was. (6bc31ee4)

## v2026.11.06.7, November 6, 2026

- Setting up Wiser now warns you about the request to reach your Desktop before it appears, and the voice coach asks each question once. (6cf02598, b3cbc9bf)

## v2026.11.06.6, November 6, 2026

- Each board on a page of your boards is now the whole board in small, its parts in two columns, so you can see its colours, lettering, mark and pieces before you open it. Every card is the same size, with the board's colours in its corner and "Recommended" at the top right of a recommended one. Tapping the picture opens the board full size, and only the tick box picks it. Before, a card showed only the top of its board, so the cards looked alike. (72755041, 10369a27, 691f7fac, 8f3ae341)
- You can now use your own colours when building a brand. Choose "Type my colours instead" where Wiser asks for your brand files, or tell it in a comment on any page, such as "red, white and blue" or a colour code. Wiser makes a full set from them, readable on light and dark backgrounds, and shows your looks and boards in your colours. Where a shade had to change a little so words on it stay easy to read, Wiser tells you which. (50558419, 7f4011d8, f86efe3a, f166f87e, 78600113)
- On a page in your own colours, "More muted" and "More bold" are greyed, so your colours stay as you gave them; "Light" and "Dark" still switch every card. (50558419, f166f87e)

## v2026.11.06.5, November 6, 2026

- When you tell the voice coach a kind of writing you'd hate to sound like, its follow-up now says so in your words: "You said you'd hate to sound [like that]. Here are three lines about your work written that way, on purpose. Which one sounds the worst?" Before, it asked which would make you wince most, which was easy to read as which line you liked. The last choice is now "None of these bother me". (16f35adf)
- After you pick a line, the coach says "Got it. Nothing like that goes in your writing." If you meant a line you like, say so at any point before your voice is saved, and it is taken off the list. (16f35adf)

## v2026.11.06.4, November 6, 2026

- Typing "set up wiser", "onboard project", "set up connectors" or "update root" now works wherever Wiser runs, in Claude Cowork and in a chat working in your own folder too, as "wrap up" already does. Before, only a session that had read Wiser's own instructions knew these phrases. (d89f8177)

## v2026.11.06.3, November 6, 2026

- Saying "wrap up" now ends a session with its hand-over message wherever Wiser runs, in Claude Cowork and in a chat working in your own folder too, whether or not the session worked a Playbook. Before, only a session that had read Wiser's own instructions knew the phrase. (202d053a)

## v2026.11.06.2, November 6, 2026

- Setting up Wiser is dramatically easier. One chat now takes you from a new folder, through how you write and a look for your work, to a project where every chat already knows you, and handles the complicated parts behind the scenes. (d09e43e7, 06cc54c0, 234ff5a2)

## v2026.11.06, November 6, 2026

- When Delegate Build hands a builder an edit to existing instructions, the brief now says every existing sentence stays where it is, word for word, unless the brief quotes it and says what replaces it, and the review lists each sentence the builder removed, moved or changed that the brief did not, so a rule reworded or moved in passing is caught. (19709c68)
- Build Brand's flow test checks the version the skill now carries. (bb9796cc)

## v2026.11.05.4, November 5, 2026

- When the voice coach shows you your first piece, it now asks what's wrong with it, and you type the answer: quote a line that doesn't sound like you and say it your way, or just say what's off. Before, you tapped Yes, Almost or No. If nothing needs changing, say so and the piece is done. (37cee85a)
- The Yes, Almost or No tap now comes with the version that has your changes in it. If you skip the first question or aren't sure, the coach asks that tap once about the first piece instead. (37cee85a)

## v2026.11.05.3, November 5, 2026

- Building a brand now opens on twelve cards chosen for your answers from a set of 300 designed cards: 30 colour sets in ten colour families, each muted, balanced and bold, across ten styles, each in a light and a dark version. (85a6c13e, 05cb8f27)
- Above the cards, on the first page and on every page of boards, a Light / Dark switch flips every card at once, starting on your answer to "Do you prefer light mode or dark mode?", and More muted and More bold move every card along its colour family. What you pick is what you see, and the brand you lock keeps both versions, leading with the one showing when you lock it. (3b905b63, c94368ba)
- Each page spreads across styles and colours, with no more than two cards in one style or one colour family. (05cb8f27)
- If you answered Dark, the cards now open dark. (05cb8f27)
- Stacked initials whose first letter drops below the line, such as a J, no longer run into the rule between them. (05cb8f27)

## v2026.11.05.2, November 5, 2026

- About 180 lessons from building and testing Wiser are now written into the step that runs when each one matters: how a change is proved, how a build is briefed and reviewed, how a Playbook is planned and resumed, and the notes on the gateway, connectors and tools. Prove Change, Delegate Build and Playbook Author keep their length: where one step gathers several rules, it sends you to a short list beside the skill. (56cce1a3, 2384b758, f2bcf80a)
- The gateway's test provider refuses a file body no real provider would take, and Onboard Root's check of a cited range now reads every number in it. (56cce1a3)
- Playbook Author's hand-off no longer files a rule its part already states, or a defect, as a lesson: a defect is fixed where it lives or recorded as a build. (56cce1a3)

## v2026.11.05, November 5, 2026

- Set up Wiser's steps for making your project in Claude Cowork now match the app: choose New project, type your name and Wiser Managed Project, then Use a folder. (816b32df)

## v2026.11.04.4, November 4, 2026

- Turning a page into a picture, exporting slides to a PDF and Browser Control now use a browser that is already installed on the machine when the version they were built for is missing, instead of downloading their own. Claude Cowork comes with a browser but blocks that download by default, so these tools stopped there with a download error before. Where no usable browser is found, they still download theirs, once you agree. (6dfb8f25)

## v2026.11.04.3, November 4, 2026

- Screen Capture hides only what you asked to hide when the skill using it holds your blur rules, such as Production Studio's: it no longer asks for every email address and name you go by, and a screenshot or recording with nothing to hide can be used as taken once it has been checked for passwords. Email addresses on screen are still hidden whenever it blurs anything. (688d2232)

## v2026.11.04.2, November 4, 2026

- Building a brand now asks its quick questions as plain taps in the chat, a few to a screen: what to keep, the sentence and words for your brand, the nine taste questions in three screens, and the tweaks after Show me more. Only the pages of looks and boards still open as a card. Before, every question opened as a form. (b4322668, e98ce0cf)
- After a set of taps, Wiser goes straight on. It no longer repeats your answers back and waits ("Here's what I have: … Tell me if anything's wrong."); it still checks back where you typed an answer of your own. (b4322668, e98ce0cf)
- After the taste questions, Wiser describes the look it's picturing for you in two short sentences, then asks "Is that you?". Before, it repeated the words you had tapped. (b4322668, e98ce0cf)
- The tweaks after Show me more ask warmer or cooler, quieter or bolder, and more classic or more current, then whether you'd change anything. "Softer or stronger?" is gone: quieter now also means softer, and bolder stronger. (b4322668, e98ce0cf)
- An organisation's who-it-serves and what-it-promises drafts come together on one screen, then who has the final say. (b4322668, e98ce0cf)

## v2026.11.04, November 4, 2026

- Setting up your Wiser folder is quicker in Claude Cowork: your computer now downloads the starter files in one step instead of waiting while Wiser writes them out. (13dde120)

## v2026.11.03.4, November 3, 2026

- Book Publisher keeps every table row inside the page's bottom margin: a row that would end below the text block now moves to the next page, with the table's header repeated. Before, a row that wrapped onto a second line could end a fraction of a point below the margin at some page sizes, such as 5.25 by 8 inches. A row that would end within about a point of the bottom moves too. (3d2ecf8, 0b0e5c1)

## v2026.11.03.3, November 3, 2026

- The voice coach's quick taps are plain questions about you, each with three or four answers to tap, in place of screens that set two lines side by side to choose between. The first asks how it shows in your writing when you see things differently from most people in your field: you call it out, you show a better way, you build on common ground, or it depends on who's reading. (51a97a95)
- The coach no longer asks how a friend would describe the way you talk, or how you treat a phrase everyone in your field uses. (51a97a95)
- For your first post, the coach offers who it could be for, drawn from what you said about your work, such as the people who come to you, people looking to hire someone who does what you do, or people curious about it, beside "Anyone: a general audience", and you tap one. Before, you typed who should read it. (51a97a95)
- The voice for an organisation, a client or a department, built from its own writing, keeps no answers file: each answer goes straight to where it is used. A department whose parent organisation's voice is not built yet is told the comparison is thin rather than that the two match. (51a97a95)

## v2026.11.03.2, November 3, 2026

- Building a look and feel now happens in one sitting, in the chat, in about twelve minutes: a few quick taps, twelve whole looks to pick from, then a page of whole brands with your name on each. "Show me more" makes new ones from the boards you picked, and "Lock this board in" finishes it, writing your design file and colour and lettering settings there and then. A logo, a short guide and the other offers come only when you ask. Before, it wrote a brand plan and finished in a later session. (4bc397ae, 9f408ee4, dec87544, e44f3bc7, df22fd33, c35f8f04)
- An organisation, a client or a department takes one short step more: Wiser drafts who it serves and what it promises for a tap, and asks who has the final say on its look. Where neither draft fits, it asks "In a sentence, who does [org] serve?" or "In a sentence, what does [org] promise them?". (4bc397ae, cb8be95f)
- A brand you already have is recorded in three steps: you drop your files or give your website, Wiser asks only what they leave open, and you check it once. Asking afterwards for your brand shown on a sample card and banner shows your recorded brand on one card and one banner. (9f408ee4, cb8be95f)
- The place question is asked once. The voice coach now offers "A design workshop" among its places, the same four the brand asks about, and the brand uses your answer from the coach rather than asking again. (68d96e18, 792bde85, 0b44a5d7)
- The taste questions were revised: "Engineered: Precise and industrial" replaces Mechanical, Toyota replaces Subaru, 2Modern replaces Ethan Allen, and the feel and place questions show four options each. (2010eda2)
- A page of brands never offers the combinations the design check rules out: a cream ground with a high-contrast serif and a terracotta accent, a near-black ground with one acid-green or vermilion accent, or handwriting set as headings or body text. A board the check stops is replaced before you see the page. (7f4e3643, 976171a4, 481da75f, 4a082496)
- A look you were shown and passed over no longer comes back as a close match or a recommendation; recommendations come from boards that share parts with the looks you picked. (481da75f, 4a082496)
- First-run setup now reads as a sequence: after the voice coach, "Your personal writing style (we call it 'voice') is saved in your [name] folder.", then "Next up is building a design look for you." Before, the design question opened "Last, how your work should look", and setup counted as finished before the look was built. (b560e9e7, 5236b206)
- An industry folder's Record my look now says about 2 minutes and shows no step count. (cb8be95f)
- At the lock, Wiser may offer a short note for how you write, so your words match the look; it is added only if you keep it, and a later voice rebuild keeps it as it is. (c35f8f04, cb8be95f)
- A simple brand's page no longer mentions locking a board: "These initials hold the place of a logo. Ask for a logo any time." (f9f32b63)
- On the board page, "See it full size" shows a visible focus outline, and colours carry everyday names whose labels stay readable on dark colours. (f9f32b63, 976171a4, 481da75f)

## v2026.11.03, November 3, 2026

- Book Publisher's EPUB now passes EPUBCheck when your config sets no publisher or description: an empty field is left out instead of written blank. When EPUBCheck is installed, every EPUB build runs it, stops on any error and names it, and lists warnings without stopping; when it is not installed, the build says plainly that it did not run. (49ab62f, 2082c72)
- Your EPUB keeps one identifier from build to build: an ebook ISBN from the new `isbn.ebook` setting, an identifier you set in `epub.identifier`, or, with neither, one made from the title and authors. Before, every build got a new random identifier, so a store or a reader's library could take an updated EPUB for a different book. (49ab62f, 2082c72)
- The EPUB's publication date and copyright line now come only from the new `publication_date` and `rights` settings, and are left out when you have not set them. Before, the date was the day of the build and the tool wrote its own copyright line from the year and the authors' names. A `subtitle` in your config now reaches the EPUB's own details too. (49ab62f, 2082c72)
- `build` now refuses a chapter file name that `validate` refuses, such as one without a leading number, naming the file before anything is typeset. Before, `build` would print it. An EPUB build with no `source.assets` now finds pictures in the `assets` folder beside your chapters instead of stopping with an error. (49ab62f, 8f0768c)

## v2026.11.02.6, November 2, 2026

- Book Publisher's printed edge tabs now run 0.125 in past the trim into a bleed, as KDP and IngramSpark ask for, and every page of the print PDF records its trim and bleed. The bleed is added on the outer, top and bottom edges only when the book prints a tab, and the build reports whether it did, so you can pick the matching upload setting; `trim.bleed` turns it on or off. The eight tab positions now fit any page height, with half an inch above the first and below the last. Before, tabs were sized for a 10-inch page and stopped at the trim. (8d3e8ae, 48d9d01, e97fe45, 5f5a746)
- A new setting, `contents.before`, prints your title page, and any other opening pages you name, before the generated contents. Before, the contents always came first. (7ece852, 0dd45bd)
- Every Part and chapter now opens on a right-hand page, the usual print layout; `openings.right_hand: false` turns it off. A blank page added before an opening prints no header or page number and keeps the edge tab of the section it ends. (7ece852, 0dd45bd)

## v2026.11.02.5, November 2, 2026

- **update root** no longer flags an older root's Onboarding section for its closing paragraph or its status lines. A closing paragraph that opens "Adopted" rather than "Onboarded", and a status line that keeps its own dated record in brackets, are left as they are; only a separate note that copies a fact is proposed for rewriting. (e81b914)

## v2026.11.02.4, November 2, 2026

- The Onboarding section of a root's `AGENTS.md` now holds only its closing paragraph, one status line per key, and notes that say where to read something, such as `memory/about.md` V534, never the fact itself. Onboarding writes it that way. Before, a fact copied there went stale when its file changed, and nothing could correct it. (58c6e8f, 04bb31f, 1d76a0a)
- **update root** now checks that section on every run. A note that copies a fact, or points at an entry that is no longer there, gets a plan row showing its exact before and after, naming where each fact is kept; it is rewritten only on your yes, and nothing else in the section changes. A fact kept nowhere else in the root is left for you to decide, never dropped. (58c6e8f, 04bb31f, 1d76a0a)
- The rule against writing at the top of a root now names the changes Onboard Root, the voice coach, Build Brand and update root already make to its `AGENTS.md`. (58c6e8f, 04bb31f)

## v2026.11.02.3, November 2, 2026

- Book Publisher keeps a heading inside a box with what it introduces. At least two lines of the box's text, or a table's first two rows, stay on the heading's page, and a heading with a picture under it moves to the next page with the picture. Before, a heading such as "What to do" could sit alone at the foot of a page. (a7ef282, 154db98, 0d57736)
- A picture in a box now always fits inside the page's margins; before, a tall one could run past the bottom margin. Content in a box that cannot fit on any page now stops the build with an error instead. (154db98, 0d57736)
- A web address in a printed book now breaks only at its punctuation, after `://` or before a `/`, `.`, `-` and the like, and never inside `https://` or between two letters or digits. A line that ends inside an address stops short of the margin rather than spreading out the words before it, and no address runs past the margin. An address with a run of letters and digits longer than a whole line is the one place it breaks between them, and the build names that address. (720b863, 59dae0b, af5f1a6)

## v2026.11.02.2, November 2, 2026

- The voice coach no longer writes a horoscope-style reading or asks for your birth date, place and time. Your first piece is a short post on the thing you wish more people knew, or, where you didn't name one, a piece you pick. (8bd9c42)
- The coach's humor question now asks what kind of humor shows up in your writing: dry, laughing at yourself, or corny. You can pick more than one, or none. (8bd9c42, c6607e5)
- Before the coach shows you how you come across, it asks three last quick taps: what you'd most like your work known for, which virtue is a little overrated, and where your readers could sit down with you. Each writes one line into your voice, and the first shapes how the coach describes what drives you. (8bd9c42, c6607e5)

## v2026.11.02, November 2, 2026

- Wiser can now take a custom domain off a Cloudflare Worker. Before, it stopped with a vendor error whenever the domain was already attached, because it did not recognise the ids Cloudflare gives Worker domains; adding a domain another Worker already holds now says so instead of stopping the same way. (be0496c, 38cf534)

## v2026.11.01.4, November 1, 2026

- When the Wiser service turns down a connection because your plan doesn't include it, Wiser now gives you the service's own message, with its link to the plans, and stops there. Before, it said the connector didn't run on the service. It doesn't retry, start a connection, or offer another way round, and asking for a standing approval for that connection grants nothing. A connector the service doesn't run at all still points you to where it does run. (e859244, 4ee15b1, 749e3f9)

## v2026.11.01.3, November 1, 2026

- The classifier now suggests a skill or expert only when that file says it may, and never a tool. Seven skills say so today: Animated Explainer, Build Brand, Bio Sketch, Generate Ideas, Prior Art Check, Classifier Trial and Profile Page. Every other skill and expert, Knowledge Recall now among them, still opens the usual way, only without a suggestion. Nothing changes where no classifier is attached. (ea6cd07)
- For people writing skills: Play Author now says when to declare a routing seam, so the classifier may suggest the skill, and that it needs the classifier seam's run both ways first; a skill that declares none, or nothing, is not suggested. (ea6cd07)

## v2026.11.01.2, November 1, 2026

- Book Publisher now sets a narrow book cleanly with nothing added to its chapters. A long web address breaks where it must instead of running off the page, a numbered list that passes 9, or counts in letters or Roman numerals, keeps its labels inside the text, a line that cannot otherwise fit takes a little more spacing instead of running into the margin, and a table without a caption no longer logs an error. (149f5a9, c041876, 3c86892, e4bbfcf, 0a9e334, 5682809)
- Book Publisher has three new print settings: `typography.url_font` chooses the face web addresses print in, `mono` as before, `body` or `sans`; `typography.emergency_stretch` and `typography.tolerance` adjust how a narrow page breaks its lines. (0a9e334, 5682809, 20c08fe)
- A book that keeps its own title page, with its title and subtitle as headings, now gets an EPUB whose navigation files are valid. Before, a store's check would refuse the file. (9dad0b2)
- A character the book's typeface lacks is no longer printed quietly in another typeface. Libertinus's arrows now come from its own companion font, and each print build names any other typeface or missing character it finds, with its pages, without ever stopping the build. (128cf43, 7c99b58, e4bbfcf)
- `build --verbose` now writes readable text throughout, so a script reading its log no longer stops on an accented name. (24f7a2b)

## v2026.11.01, November 1, 2026

- A file you attach to a Gmail draft or message now arrives under its own name when the name is long or not plain English letters, instead of as `attachment-1`. (5db9d7d)

## v2026.10.31.2, October 31, 2026

- Wiser can now typeset a book. Book Publisher turns a folder of Markdown chapters and a settings file into a print interior PDF, a PDF/X-1a print file checked for the things a printer refuses, such as RGB colour, fonts that are not embedded and an odd page count, and an EPUB. A book can have a contents page, Parts, boxed asides styled in both formats, numbered or unnumbered headings, its own margins and typeface, and a back-of-book index built from a list of terms or from markers in the chapters. It does not make a cover, and it does not print images past the page edge; it says so rather than trying. (26dd1ec, dfc35a5, 5a004ef, 9de3207, 0d30940, 0f40004, 6d79ca2, 614f474, cb3f5a2, f694230, a24c164, aa8bea2, 0cd61d1, 4528e04, 69b3ca0, 572f521, e3bdbcc, 997254c, 313e15a)
- Book Publisher's check never calls a file certified. For a printer that needs PDF/X-1a, Wiser sends you to that printer's own upload check or to Adobe Acrobat Pro's Preflight before you upload. (0d30940, 2886fce)
- `Set Up Book` settles a book's editions, page size, margins, contents and index before the writing starts, reads the printer's or store's current requirements from their own pages, and records what the book must still provide. It asks rather than guessing when your choices conflict or a decision is yours. (0fcdca5, b90f72e, 2cd2df8, 8fd965e, 4715504)
- `Publish Book` builds each edition from your finished chapters, writes the index's term list from them, has the prose read by Ghost Writer and the built files judged by the new `Publisher` expert, then hands you the files with anything still owed, such as the printer's own preflight. Nothing is uploaded for you. (2886fce, b90f72e, 2cd2df8, 8fd965e, e3bdbcc, 4715504)
- The new `Publisher` expert judges whether a book's setup and its built files will be accepted by the printer or store you name, and says which skill fixes each problem it finds. (a831eb0, 57c8ccc, df25fc7)
- `deck-export` now sends a book, or any long document headed to print or an EPUB, to Book Publisher. (cf92b72)

## v2026.10.31, October 31, 2026

- Wiser can now send email from your Gmail: a new message, or a draft you saved there. It asks you before each one, showing who it goes to and what it says. (c963b83)
- A Gmail draft or new message can now carry files from your computer, up to about 2 MB in all, when you use the local gateway in a command-line tool such as Claude Code or Codex. Wiser reads each file itself, never one holding your keys, your settings or Wiser's own files, and shows you each file's name, path and size before anything is saved or sent. (c963b83)
- A Gmail draft or new message can now be a reply in an existing thread. (c963b83)
- You can let your assistant send Gmail messages without asking each time, for the work of one Playbook, for up to 90 days, from the gateway's own warning, which says it may send to anyone with nobody looking at each message first. It never covers a message with a file attached, or sending a saved draft. Approvals for anything else that sends, deletes, spends, publishes or gives access still last at most 7 days. (c963b83)

## v2026.10.30.4, October 30, 2026

- Screen Capture no longer stops on a Mac whose Screen Recording and Accessibility are already granted, and names the app that holds them correctly when a launcher runs in between. (9bc30ed, 645860c)

## v2026.10.30.3, October 30, 2026

- Wiser now carries its round teal icon for Claude's plugin directory, and the README links to Wiser's Privacy and Terms. (4637f13)

## v2026.10.30.2, October 30, 2026

- `video-edit` can now lay a transparent picture, such as drawn captions, over a video you already have, keeping everything outside it exactly as it was. (bb6f4c0, 5007d44, c538f95, ba86194, 108f2bd, 2c063c5)

## v2026.10.30, October 30, 2026

- Browser Control now uses a service's own website in place of its connector only where a skill offers that website as a route and you choose it. It never does so to get around an action you refused, a cost you declined, or an earlier submission that is still unresolved. (bebbb06)
- Brand boards now show only what you're choosing between: your view leaves out a board's share of a typical page, its contrast note and its colour role names, though every check still runs. Boards are laid out to fit a chat card's width and a phone's, and a recommended board gives its reason once. (4fdebc1)

## v2026.10.29.4, October 29, 2026

- Wiser can now connect to HeyGen with your own HeyGen API key, through the local gateway in a command-line tool such as Claude Code or Codex. The key bills HeyGen's API wallet in US dollars, separate from any HeyGen web plan. Wiser narrates a scene of up to 5,000 characters in your HeyGen instant voice clone, with the timing of every word, lists your avatars and their looks, and turns narration you already have into a video of the look you choose, on HeyGen's Avatar IV or its higher-quality Avatar V. (8dca655, 81a3cac, 96d6987, 52c6fce, 8630846, 153b980, d3aefb3, 3ad0dc0, 4983041, 3df8b09, f12e2cd)
- Making a voice clone, uploading narration and making an avatar video each ask for your approval, or you can approve a production's avatar videos once, for up to 7 days, from the gateway's own warning. HeyGen publishes no Avatar V rate for a photo look, so Wiser shows that cost as an estimate at Avatar V's one published rate, $0.12 a second, and says HeyGen may charge more. (81a3cac, 4a2a362)
- `Speech Preparation` can now make the narration file an avatar service is given: the whole take with silence before and after, or one stretch of it, within an exact size limit, with a receipt that ties its timing back to the take. (f9d313c, c1b15d7, 49df730)
- `video-edit` can now line an avatar video up with its narration, frame by frame, at your video's size and frame rate; pull exact frames out for review; and lay a small video window over a scene. (2456461, 500946c, c1b15d7, 49df730, 01c152a, 66f2057)
- The gateway now refuses an argument it does not recognize, and names it, instead of running the action without it. It can also save a WAV or MP4 that an action downloads, from hosts that action declares. (60e1ed4, 85a3791, 42f9bd4, a2647d7, 5c00259, 11314c8)

## v2026.10.29.3, October 29, 2026

- The voice coach's last line now names your own folder rather than a project, since setup runs the coach before you make the project. The horoscope step now calls what it writes your first piece, so it no longer sounds like a request for another writing sample. (6d6bde1)

## v2026.10.29.2, October 29, 2026

- The voice coach now opens by asking whether you have writing of your own to use. Share links, drop in files or paste it into the chat: the coach reads it, keeps a copy in your folder's sources, and leaves out the quick taps your writing already answers. With none, it runs as before. (1df4430, 8e433e8, 9370c79)
- When you ask the coach to tune your voice with a piece you like, it reads that piece beside your earlier writing and keeps your earlier answers. (8e433e8, 9370c79)

## v2026.10.29, October 29, 2026

- Wiser can now install Wiser CRM into your own Cloudflare account and keep it up to date. Before installing, it checks that the release is signed by Wiser and that every file matches. Before an upgrade it stops new changes and takes a restore point, and if the upgrade fails it puts the database and the app back as they were. Each step asks for your approval first. (a061d5f, c86f181, 323fb03, ae1b816, 7d44223, 73844b1)
- Wiser can put a Cloudflare Access sign-in in front of the CRM's address, so only your staff can open it, and add or remove the email addresses allowed in. Wiser never creates or sees an Access service token. (978daaf, 6c3d169, 1f822b7, 011ed65, b8fa12b)
- One Cloudflare token, pasted once, now covers all six parts of Wiser's Cloudflare connection, Workers and Access included. The Cloudflare guide lists which permissions each part needs. (c86f181, 32bcf5b)

## v2026.10.28, October 28, 2026

- Wiser now asks before installing anything only once per person, not once per copy of the plugin. Your yes is kept in Wiser's own folder on your computer, so a Wiser update no longer asks again. (1c654e6)
- Browser tools, such as the window a form opens in a command-line tool, now share one set-up per person, so an update no longer downloads it again. A copy of Wiser that already has its own keeps using it. (1c654e6)
- The simple brand path still fetches its two typefaces without asking, and that fetch no longer counts as your yes for anything else. (1c654e6)
- When a Wiser skill needs to download something, it now says plainly what, why and how big, for example: "This Wiser skill needs to download and install the sharp image library on your machine in order to edit images and layer one image over another. It's about 17 MB." It names only what that run will download, and adds "if you don't have it yet" for anything it can't check first, such as a browser you may already have. (acfcc39)

## v2026.10.27.5, October 27, 2026

- Wiser can now connect to ElevenLabs on your own ElevenLabs plan, through the local gateway in a command-line tool such as Claude Code or Codex. It lists your voices and models, makes an instant voice clone from one recording on your computer, and turns a scene of up to 5,000 characters into an MP3 saved on your computer, with each character's timing. You type your key only on the connect page. (aa781f1)
- Each ElevenLabs narration call asks for your approval, or you can approve a production's narration once, for up to 7 days, from the gateway's own warning. Approving once never replaces the cost estimate you approve first, and making or deleting a voice clone still asks every time. (aa781f1)
- A free narration option, Chatterbox, speaks in your own voice on an Apple silicon Mac. Nothing downloads until you choose it: Wiser first checks your Mac can run it, then downloads about 4.7 GB and times a short trial in your voice, and turns the option down if your Mac is too slow. Its quality is lower than ElevenLabs', and every recording it makes carries Resemble's inaudible watermark. (aa781f1)
- `Transcribe Audio` can now time each word of an English recording whose words you already know, so narration can line up with what is on screen. (aa781f1)
- `Speech Preparation` turns a script's pause and emphasis marks into the form each narration service reads, and ties every word's timing back to the script's own words. (aa781f1)

## v2026.10.27.4, October 27, 2026

- A form's picture questions can now offer an answer in words beside the pictures, such as Neither, so you can say none of them fits rather than leave the question blank. (86dbb47)
- On a phone, two or three pictures now sit one above another, each beside its label, so every word stays whole; on a wider screen they sit side by side in one row. (86dbb47)
- The circle you tap to pick a picture now sits beside its label, so it no longer covers part of the picture. (86dbb47)
- A typeface picture that shows two typefaces now sets your own words in both of them. (86dbb47)

## v2026.10.27.3, October 27, 2026

- `video-render` now draws every frame of a video in one browser, in order, unless you ask for more, so a page that fades or zooms gives the same frames each time you render it. Split across several browsers, a few of those frames could come out a shade different from one render to the next. One browser can take up to about twice as long; asking for more workers is still faster, and a saved render is kept separately for each number of workers. (c2c66aa, 38fedbd)
- Letting `video-render` choose the number of workers itself no longer works with saved renders, since that number can change between runs. (38fedbd)
- If a browser fails partway through a render, `video-render` now stops and asks you to render again, instead of finishing in a new browser whose frames could differ. (38fedbd, ae682d3)
- A page made for `video-render` should not mark anything inside a part that zooms with `will-change`, which made one browser draw a few frames differently between renders. (e446ecc, 38fedbd)

## v2026.10.27.2, October 27, 2026

- Wiser skills can now ask you their questions in a form: pictures to tap, choices, checkboxes, a slider and a text box, all at once rather than one question at a time in the chat. In ChatGPT, Claude and Cowork the form shows inside the chat. In ChatGPT your answers go into the chat when you press the button; in Claude and Cowork they are put in the message box for you to send. (5b29428, 153bd6f, 6dbab40, 33968e8, 081e22b, 8e80474)
- In a command-line tool such as Claude Code, Codex or Grok Build, the form opens in its own browser window beside the chat, and your answers come back to the session when you press Send my answers. The first time, Wiser asks before installing the browser it uses. In Codex with its default settings, Codex asks you once to let the form open. (a45a224, aba7547, 18346c7, 4008a82, 91f2736, cfa5893)
- Where a form cannot show, Wiser asks the same questions with chat buttons. Either way it reads your answers back in one line so you can correct them. (33968e8, cabafe1)
- Your answers go only into your conversation, never to Wiser's service. A form shown inside the chat passes through the service on its way to your AI app, and the service keeps none of it. (5b29428, a45a224)
- If forms never appear in Claude or ChatGPT, reconnect Wiser once in the app's settings: an app connected before today keeps the list of Wiser's tools it read then, and Wiser asks in the chat until you do. (33968e8)

## v2026.10.27, October 27, 2026

- When you finish a session, What's next now lists only the sessions you should start, each with one line saying what that session will do. A plan whose next step happens in another listed session, or that is waiting on you or someone else, gets no prompt of its own: a wait is listed under Waiting on you, with where its plan lives. Every prompt in the message is under What's next, in the same shape. (f19e505, 6e1305d, 5f755ea)
- A plan whose only remaining step is its own close-out, needing nothing from you, is now closed out before the session ends instead of being handed to another session. (f19e505, 6e1305d)
- Each suggested session name continues that plan's own sessions, so two suggestions never share a name, and none repeats the session that just ended. (6e1305d, ddcc754, 5f755ea)

## v2026.10.26, October 26, 2026

- `video-edit` can now lay a narration file onto a silent video, starting at the moment you name. The picture is kept exactly as it was, the narration starts on that moment to the sample and runs to the video's end, and narration longer than the time left is refused rather than cut. (bef870d, f87430d)
- `video-edit` can set a video's sound to a loudness you name, under a ceiling for its peaks, and keep its picture. Where the peaks allow, the sound is only turned up or down; otherwise just the peaks that would pass the ceiling are limited, on every channel. (09eab4c, a4e4122)
- `video-edit` can join scenes and encode them once into a video ready to upload to YouTube: its picture with `video-render`'s upload settings, its sound in Opus, and every scene's narration on its own frames. It takes pictures marked BT.709, at one size and one steady frame rate, and refuses anything else rather than guess. (09eab4c, 9403775, a4e4122)
- Run twice on the same files, each of these gives the same file, byte for byte. They need FFmpeg's ffprobe, and the final encode needs FFmpeg's libx264 and libopus encoders; each is checked before anything is written. (5fe835c, 3c92b60, e53d779)

## v2026.10.25, October 25, 2026

- A new tool, `video-render`, turns an animated web page into video: a video file ready to upload to YouTube, a version made to be joined with other footage and compressed once at the end, or still pictures at the moments you name. On the same computer, the same page gives the same frames every time, and a page you have not changed is not rendered again, so changing one scene of a video re-renders only that scene. The picture has no sound; narration and music are added afterwards. (d54a21e, 3b76852, b3cad8e, b3dc01e, cfcaed8)
- The page renders on your own computer and reaches nothing on the internet while it does: a page that would load something from another site is refused before anything starts, and the browser it runs can reach only your computer. Files named like keys or passwords are never read. (440c39b, b38bd65, bd56cfc, 893cfa4, cb44427, 847abdb)
- The first time, it asks before installing its packages and the browser it renders with, about 340 MB in all, and it needs FFmpeg and Node 22 or later. (619f6d9, acbd289, b38bd65)
- An animated explainer can now be made for a video, not only a page or a slide: give it the video's size, frame rate, length and the moment each step should appear, and it plays once with each step on its moment and holds the finished picture to the end. It never reorders the steps to fit the timing; if the times would, it stops and asks. (7e57493, a563e07, afbc6fc, bd56cfc, e1f8151, 254af65)
- An explainer made for a video draws no pause button, since the video player has one, and its text is never smaller than 28 pixels on a 1080p frame. One kind of motion does not work in a video yet: something moving on its own, outside any of the explainer's timed steps. (a563e07, b34ab98)

## v2026.10.24.4, October 24, 2026

- When you finish a session, Wiser now ends with one short message in the same four parts every time: what got done, which files changed, anything waiting on you with its recommendation, and what's next. What's next names your next session, the project or workspace to open it in, and a prompt to copy into the new chat; when nothing is left, it says so. (010099c, 0810c84, fe49ce6)
- In Claude Cowork or the ChatGPT desktop app, that message no longer mentions commits or pushes, the prompt gives your plan's place inside your project rather than a full path, and saying you're stopping for the day goes straight to it instead of asking again. (010099c, 0810c84, fe49ce6)
- Your plan now records which session last worked on it, so the next one is numbered; a number is never guessed. (010099c, fe49ce6)

## v2026.10.24.3, October 24, 2026

- Redacting a recording of a window full of text with `Screen Capture` now takes about a minute where it could take over an hour, and the result is the same picture, frame for frame. (273d4e3, cc7e1bd, 21389fc)

## v2026.10.24.2, October 24, 2026

- "Set up Wiser" now does the whole first run in one chat: it makes your folder, sets it up and runs the voice coach and the design question right there, and only then gives you the steps for your project, with a page of the same steps that has your name filled in. You no longer need a second chat to finish setting up. (fb97870)
- Choosing to build your look and feel while setting up a folder no longer asks about logos, colours and fonts right then; those questions open your first brand session, one at a time. (3aeb6eb)

## v2026.10.24, October 24, 2026

- On a Mac, a new tool, `Screen Capture`, takes a picture or a recording of one app's window. It can also click through steps written down for that window and take the same pictures again, matching to the pixel each time. It works only on the window you name, checks just before each click that nothing else covers the spot, and stops rather than click anywhere else. (c73ccfc, f1903a9, 1cf27ad)
- Before a picture or recording is saved, the tool covers every email address it finds and any names or words you list with a soft blur over scrambled letters. It then reads every frame of what it wrote with two different text readers, and saves nothing if either still finds one. (c73ccfc, 540eaa6, ab4a0f8)
- It needs Screen Recording and Accessibility switched on for the app you run it from, and Tesseract and FFmpeg installed. The first time, it asks before installing its own Python packages. (f1903a9, 88f9f88)

## v2026.10.23.7, October 23, 2026

- "Set up Wiser" now gives you every step for making your project in one message, with your name and your folder written in, so you can leave the chat to follow them instead of coming back after each click. (13cd442)

## v2026.10.23.6, October 23, 2026

- To get started, type "Set up Wiser" in Claude Cowork or the ChatGPT desktop app. Wiser checks that it's connected, asks your first name, makes a folder for you called Wiser on your Desktop with your name inside it, and walks you through making a project in your app with that folder attached. (da90f5a, 9752e2b, 69c02ed, a392eb7)
- Then open a new chat in that project and type "Onboard Project". Wiser sets up your folder there without asking your name, where to keep it or who you'll be writing for, and goes straight to the voice coach. (da90f5a, bc77d3b, 69c02ed, 93cbd89, a392eb7)
- Every new Wiser folder now carries a small file that points Claude to the folder's own instructions, so each new chat in your project picks up your folder on its own. (bc77d3b)
- In the ChatGPT desktop app, connecting Wiser now walks you through signing in from Wiser's own page in Plugins, instead of the steps meant for ChatGPT on the web. (1ba1e3e, 69c02ed)

## v2026.10.23.5, October 23, 2026

- The last question when you set up a folder, how your work should look, now has four answers: give Wiser the brand you already have to record, build a look and feel with it over a few sessions, have it build a simple brand from what it already knows about you, or do it later. An organisation gets the same four, worded for a team. (2b75153)
- Choosing the simple brand asks nothing more. Wiser picks a calm palette, a pair of typefaces and a set of graphic shapes to suit what you told it, shows them on one page in light and dark, and saves them as your design file; tell it anything you'd change, or say "build my brand" to make it your own. Only those two typefaces download, a few hundred kilobytes, without a question; the full brand build still asks before its larger download. (2b75153)
- Brand board pages read better: a long headline wraps inside its column, the smallest text is larger, and the page's links are easier to tap. (2b75153)

## v2026.10.23.4, October 23, 2026

- The voice coach's horoscope-style reading now comes from your birthday, birthplace and birth time alone, with nothing from your interview mixed in, so it can tell you things you didn't already say. It is written in your voice, in short paragraphs, names no star signs, and may wink once at how dramatic the stars are being. (acc6cc1, 2f474fb, 65775a4)
- The portrait reads more like someone has worked you out: it draws on what your answers suggest about you underneath, uses none of your own words or your job title, and comes in short paragraphs. (acc6cc1, 2f474fb)
- If you say the reading's style is right but the personality is off, the coach now writes a short piece on your own topic for you to judge, and keeps your voice from the one you'd send. (acc6cc1, 2f474fb, 65775a4)
- The quick taps show each statement as its own button, with no A or B, and the reading's question lists the three things it needs one per line. (acc6cc1, 2f474fb)

## v2026.10.23.3, October 23, 2026

- After a Wiser update that changes one of its tools, your assistant now tells you to start a new session if the app is still showing the tool as it was, instead of leaving an action to stop for no clear reason. A session opened before the update can keep the old version of the tool, and reconnecting does not refresh it. That is why a standing approval made yesterday could still stop in a session that was already open. (5e8714f)

## v2026.10.23.2, October 23, 2026

- On a personal folder, the voice coach's first piece is now a bit of fun: a personality profile of you in the style of a horoscope, drawn from your birthday, where you were born and roughly what time, then written in your voice. Say "skip" and it writes a short piece on your topic instead. Call the reading spooky good and the coach keeps it in a file of its own in your folder and adds two things it says about you to your voice, after telling you which; say the style is right but the personality is off, and it asks what's off and uses your answer. (bc288d9, a7c1fe5, afd935f)
- The portrait the coach shows you now reads like a personality profile rather than your answers handed back: the role you play, what drives you, how the people you write for experience you, and you at your best. (bc288d9)
- The coach's opening, its humour question, its lead-in to the taps and its close are reworded, it asks one follow-up where it used to ask three, and setting up a folder no longer introduces the coach twice. (bc288d9)

## v2026.10.23, October 23, 2026

- Wiser can now build your brand with you. Ask it to help with your brand and choose how: about ten minutes of questions that record the brand you already have in your design file, or a full build over a few sessions that starts by writing a plan into your folder. The full build shows you whole brand boards, each a complete look with its colours, lettering and graphic shapes, and you say what you like, ask for blends and changes, and lock the one that is yours; it then writes a brand direction, design tokens, your brand on a social post, a flyer and a business card, a short guide and your design file. It reads your voice file and never changes it, and where a brand word clashes with how you write, it asks you which should win. A logo is not drawn yet: the build names it as still to come. (bcbd9b0, 8bed28a, a559d32, 560a978)
- The boards use open-licence fonts, about 4.5 MB, downloaded once and only after you say yes. (bcbd9b0, 6413e35)
- Setting up a folder now ends with one question about how your work should look: record the look you already have, build one with Wiser over a few sessions, or not now. (bcbd9b0)
- The checks Wiser runs on a set-up folder now catch a design, voice or about file the folder no longer points to, and no longer mistake an archived copy of a file, or a link in your design file, for a problem. (bcbd9b0, f3f8d3c, 5729f7d)

## v2026.10.22.9, October 22, 2026

- You can now let your assistant take some actions in your connected accounts without asking you each time. Ask it to stop asking before, say, creating and updating records in your Twenty CRM, and it shows you a warning in plain words first. The warning names the actions, the connection, the folder the work is done from and any Playbook, any limits you set such as only deals and contacts, and when the approval ends: 90 days unless you choose otherwise, at most a year. Nothing changes until you answer yes to that warning. Approvals for actions that delete, send, pay, publish or give someone access carry a stronger warning and last at most 7 days. You can see and end your approvals at any time, in the chat or on your Wiser account page, and closing a Playbook ends the ones made for it. Every action that runs this way is recorded with the approval it ran under, and your assistant tells you what it did. Only actions a connector marks can be approved ahead of time; today that is creating and updating Twenty records, whose warning also says a new or changed record can start one of your workspace's workflows, which may send email. (8d0aa36, 67cbb45, 9048e7b, 32aa770)
- Asking Wiser to remember that you approve a kind of action ahead of time now leads you to a standing approval, with its warning, instead of being turned down as a preference. (8d0aa36)

## v2026.10.22.8, October 22, 2026

- The Twenty connector can now update a record. It changes only the fields you name on a person, company, deal or other record, such as moving a deal to another stage or linking it to its contact and company, and it asks you first every time. It never deletes or restores a record. (2b27d2f, c062f0e, bc1b29d)
- Listing and counting Twenty records now take the same singular name as creating one, such as person or opportunity, where they used to fail; the plural still works. Reading a workspace's objects and their fields works again on Twenty 2.45. When Twenty refuses a request, your assistant now sees Twenty's own reason, unless it looks as if it could hold a password or key. (2b27d2f, c062f0e)

## v2026.10.22.7, October 22, 2026

- Every piece Wiser writes now goes out without two patterns that make writing sound machine-made: a point staged as a correction nobody needed, such as "That doesn't mean X. It means Y.", and a colon that holds the point back for a reveal, such as "Here's the thing:". The review that checks each piece before it ships no longer lets either through as harmless. (d420016)
- The voice coach's first piece opens on a claim or a scene rather than a question, ends on the point or a next step rather than a slogan, and gets the full writing review before you see it. Anything it makes up to fill out the piece is never a fact about you. (d420016)

## v2026.10.22.6, October 22, 2026

- Setting up Wiser in an empty folder you already have open, such as a Cowork project's folder, no longer asks whether to keep your work there: Wiser uses that folder, and its closing message names it. (c8f0c36, 7ccc30e)

## v2026.10.22.5, October 22, 2026

- The voice coach's first piece is now written to be one you'd be glad to send. Where it needs something you didn't give, such as the steps of a guide or an example, the coach makes it up in keeping with what you said and tells you in one line under the piece, so you can swap in your own; it never makes up numbers, names, credentials or results, and nothing it made up goes into your voice file. Before you see it, the piece is also checked for the patterns that make writing sound machine-made, such as a question it answers itself or "That doesn't mean X. It means Y." (cb34553)

## v2026.10.22.4, October 22, 2026

- The portrait the voice coach shows you is now its reading of how you come across, written to you, rather than your answers read back: it puts what you said together, says what it adds up to, and quotes you only where your own words say it best. (4cf9e5e)

## v2026.10.22.3, October 22, 2026

- When the voice coach asks whether the portrait is you on a good day, or whether you'd send a piece under your name, the portrait or the piece now comes in the same question, so you never see the question without what it asks about. (a89695c)

## v2026.10.22.2, October 22, 2026

- When you tell the voice coach what you'd hate to sound like and it is a kind of writing rather than an actual phrase, it now shows you three short lines in that style about your own work and asks which would make you wince most, instead of asking you to come up with a phrase yourself. The one you pick becomes the example your voice never uses. The follow-up after a one-word answer now asks for something you'd actually say. (5550d66)

## v2026.10.22, October 22, 2026

- Building your voice is now a short conversation about you, with nothing to write beyond a sentence at a time. The coach asks what you do, one thing you wish more people knew, how a friend would describe the way you talk, and what you'd hate to sound like. In between come quick taps: your own sentences said two ways, where you pick the one you'd actually say, or Both; four about how you like to come across, such as whether you'd joke about something going wrong or what you'd most love a reader to say; and how your writing usually reads. Then it shows you how you come across on the page and writes a first piece only from what you told it. You say what you'd change: a fact fixes the piece, and a habit, such as a word you never use or the way you sign off, goes into your voice. The coach tells you which went where, and you can move any of them. (ab49736, 9b43384, 6bfc02d, 0d4ee62, 47a1ecd, fac3430, d3ec72b, bf257ab, a014f36, d40fb3a, 627a915, 5860f06)
- Your voice file now holds a short portrait of you, how you write, a few lines from the piece you kept, what you never do, and your reading level. Writing from it keeps what its reader is owed, such as a greeting, a thanks, an apology or a fact you gave, and never reuses your approved lines word for word. (ab49736, 6bfc02d, 0d4ee62)
- When you wrap up a session that has been working through several Playbooks in order, the hand-over now gives you one place to start next time, rather than a resume line for each. (021f1e5)

## v2026.10.21.6, October 21, 2026

- Building your voice is now mostly quick taps: buttons where your app has them, or a letter if it has none. You type only if you want to, for a writing sample or a subject of your own. Five this-or-that picks about you replace the ten statements you rated 1 to 5, and the passages you choose between are about half as long. The question about what you write most is gone. The last tap chooses the short piece the coach writes for you. A short card names your style, and then you see that piece. (78954e1, faa31a4, c820690)
- Setting up asks one question, who Wiser will be writing for: just you, your company or organization, a client you work for, or a team you're part of. It replaces two questions about whether your work goes out under an organization's or a client's name, and everything setup says to you is now in plain words for someone on their first day. (bd66c99, faa31a4, c820690)

## v2026.10.21.5, October 21, 2026

- New Illustrator skill: ask for a picture that explains how something works, an infographic of your figures, or a small illustration beside a section, slide or article, and it draws one still picture in your own design. It lists every fact it will show against your sources before it lays anything out, lets code place the steps or figures so their order and spacing hold, draws the things themselves so they are recognised before a label is read, sizes the picture to the width it will really show at, and checks it on a phone. Its design review comes back to you as recommendations, never as changes you did not see. Where your account has an image generator connected, it can offer one inexpensive reference picture as a guide, which never ships. (2252122, cabcee9, be31ce0, 139eb89, 9cb99b6, b6d95d0, 2713708)
- New icon tool: standard icons and pictogram people from Phosphor Icons and Health Icons, installed when first used and recoloured to your design. (b0a7675, 2b0f307)
- Animated explainers now take their picture from Illustrator, and you approve the picture and its motion once. (e4f19ee, be31ce0, 9cb99b6, b6d95d0)
- A design review is now handed your own words beside the brief it judges, so a brief that narrowed what you asked for is caught. (cabcee9, deb936d)
- A site built with the plugin's site kit now takes a drawn picture only with its maker's passing review and your approval on record; photographs, logos and files you supply file as before. (b3c796d, a82ab81, 6f397b7)

## v2026.10.21.4, October 21, 2026

- Wiser's page in Claude's plugin settings no longer shows a warning about an unrecognized icon field. Nothing else changes. (a2258b3)

## v2026.10.21.3, October 21, 2026

- Setting up your own folder now builds your writing voice right after your name and folder, with no writing samples needed. A writing coach asks about ten minutes of quick questions: what you write and for whom, ten short ones about you, eight pairs of short passages where you pick the one that sounds more like you, your reading level, and what you would hate to sound like. It ends on a short piece in your new voice for you to approve. Samples you're proud of are welcome but optional. If you choose a habit that would make writing hard to follow, such as every sentence the same length, the coach keeps that part easy to read and tells you what it kept. Your answers are kept in `memory/answers/`, and a read of your personality goes in `memory/about.md`. Folders for an organization, a client, a department or a field still build their voice from writing samples, as before. Say "build my voice" to run it on a folder you already set up. (914cb99, 41431f5, 98ede45)
- The writing review now accepts a short scene, or a sentence or two of context that leads straight to the point, as a way to open; an opening that announces or restates its subject is still flagged. (41431f5, 98ede45)

## v2026.10.21.2, October 21, 2026

- When a session ends, a plan that is paused no longer comes with a line telling the next session to resume it. Its line now shows the plan's status as the plan states it, such as what it is waiting on, beside its path, so you can see it is waiting on you rather than on a session. (d678b57)

## v2026.10.21, October 21, 2026

- New YouTube connector, on the local gateway: uploads a video from your computer to your channel in resumable pieces, adds captions, sets a custom thumbnail on a phone-verified channel, changes a video's title, description or privacy, and manages playlists. Every write checks it is acting on the channel you named, and asks before it runs. It runs on a Google app of your own; setting one up comes in a later release. (a53e2b1, b8fcaa9, 6caad24, f02a698)
- Connectors can now read the two headers a resumable upload needs, and the upload's private address never reaches your conversation or the gateway's log. (8aaf01a, 9fc50a5, dfb6d13)

## v2026.10.20.2, October 20, 2026

- When a connected service hands back a file, such as narration audio, the local gateway now saves it in its own `outputs/` folder and gives your assistant the file's location, size and fingerprint instead of the file itself, so long audio no longer has to pass through the conversation. It works on the local gateway only, and a saved file not moved elsewhere is removed after seven days. (cc09b88, bdcf194)
- New xAI connector: narration in an xAI voice, built-in or your own voice clone, up to 5,000 characters a call, saved as an MP3 with word timings for captions, and lists of xAI's built-in voices and your team's voice clones. It runs on the local gateway and costs at most about 7.5 cents a call at xAI's list price. (e0dda43, 5405822)

## v2026.10.20, October 20, 2026

- A plan that spans several sessions no longer sets a target date on each stage; a stage is done when its work is. (b15e59a)
- New Wiser folders include an empty `memory/answers/`, where later releases will keep the answers you give when your voice or design is built. A folder set up before this release is one small update behind: saying "update root" proposes that update, and you approve it before anything changes. (220e001, 01a2c89, b181781)

## v2026.10.19.2, October 19, 2026

- A connection that has stopped working, such as a Google sign-in that lapsed, now tells your assistant to reconnect it instead of reporting that the service refused. (0f4bd30, 86f5d89, 0656640)

## v2026.10.19, October 19, 2026

- New skill, Cloudflare Setup: it connects your Cloudflare account to Wiser with one token. You make the token from a link that opens Cloudflare's token page with the right boxes already ticked for your job, a site or moving a domain's DNS, and paste it once. Wiser tells you in plain words what the token can and cannot do, checks each part of Cloudflare your work needs with a read, and, for a site that needs staff sign-in, readies Cloudflare Zero Trust and hands back its team domain. A later job adds what it needs by editing the same token, with nothing to reconnect. (70ca68f, e528809, 9912558, 214aa2b)
- One Cloudflare token, pasted once, now serves DNS, domains, Pages and rules: where it is your only Cloudflare connection, Wiser connects the rest itself. The Cloudflare guide and Connect Account say so, and Connect Account no longer walks you through making a token another skill already had you make. (70ca68f, e528809)
- Zone Publisher can move a domain's DNS onto Cloudflare from another host, keeping your registrar. It takes the record list from your old host, checks it from outside, writes a plan to roll back to your old DNS before anything is built, builds every record unproxied with your approval, and offers the nameserver switch, which you make at your registrar, only once Cloudflare's own nameservers answer as your old host does and no DNSSEC record stands in the way. This move has not yet run on a live domain. (4f112b1, 1f9f589, 9912558, 214aa2b)
- Zone Publisher re-reads before each change it publishes and starts the review over if anything moved since you approved; compares several records on one name one by one; reads zones longer than one page; leaves alone the records Cloudflare manages itself; and still checks what it published after a failure. (4f112b1, 1f9f589, 214aa2b)
- The plugin's manifest names an icon for Anthropic's plugin directory: the Wiser mark on a transparent background, black, or white when the viewer's device is set to dark. Claude Code does not read it. (a0385be)
- The README no longer says your installed copy follows each release by itself. It now says how to turn on Claude Code's own update check for `wiser-method`: run `/plugin`, open Marketplaces, and turn on Enable auto-update. (38c75f7, 8fc93d9, d1a1ec9, d8c6f87)
- The README has an On a phone section: what reaches the Claude phone app once Wiser is installed in Claude, and how to run Wiser from a phone through Cowork's Dispatch or Claude Code's Remote Control, as Anthropic's documentation describes them. Wiser has not been run on a phone yet, and the section says so. (abe114f, 37a05f1)
- Bringing an existing folder up to date no longer changes its `CLAUDE.md` or `.cursor/rules` without asking. Where one still points at an earlier plugin, Onboard Root quotes those lines, says what changing them does, and on your yes changes only those lines for you, so your app starts at the folder's own `AGENTS.md`; you never edit it yourself. (fa2a71b, 61208b0)
- Setting up a personal Wiser folder in an empty folder you already have open, in Cowork, ChatGPT for desktop's Work mode, an editor or a terminal, makes that folder your Wiser folder under its own name once you say yes to its path, rather than a new folder named after you inside it. Your name goes in your memory files, and Onboard Root's optional check reads it from the first heading of `memory/about.md`. (c9e45f5, 59a1746)

## v2026.10.17, October 17, 2026

- You can connect the same service more than once by giving each connection a short name, and Wiser uses the one you name; asked without a name where you only have named ones, it lists them rather than guessing. A named connection covers every part of that service it shares a sign-in with, so one connect is enough. (98e3d8d)
- Twenty CRM: each workspace on your install connects under its own name, its subdomain, so all of an organisation's CRMs stay connected at once instead of one replacing the next. Before any change in a workspace, Wiser checks that both parts of the connection name that workspace. (98e3d8d)

## v2026.10.15, October 15, 2026

- The classifier no longer suggests Commit and Release, Delegate Build or Prove Change, whose files declare no classifier seam. (5e2f2cc, e152a37, f8d001d)
- When a Claude Code session starts, Wiser reminds it that your standing preferences are kept on your Wiser account, not in Claude Code's own memory, and Save Preference decides whether to offer keeping a new one. (e8fa63f, 3ca9c5f)
- New skill, Save Preference: keep, list, change or forget a standing preference on your Wiser account. Each sentence is previewed word for word, with a line telling you it is kept on your Wiser account and sent to the AI apps you use with Wiser, and saved only on your yes; when saving is not open yet, it stops before asking for approval. It refuses a preference that would drop or put off a check before or after a step, give consent in advance, or change one of Wiser's own rules, such as deleting files without asking first. (bcbbfbf, 078b009, e152a37, f8d001d, 5d3200e)
- Wiser reads your saved preferences from your Wiser account when it starts work for you, follows them within its own rules, your folder's facts and voice, and what you ask in the moment, goes on without them when it cannot read them, and never passes them to a helper it hands work to. (bcbbfbf, 55d80cf, ba7f7ec)
- What Wiser keeps goes where a later session will find it: facts in your folder, preferences on your Wiser account through Save Preference, never in an app's own memory. (bcbbfbf)

## v2026.10.14.3, October 14, 2026

- Webmaster's SEO audit handles a site that is not public yet: a pre-launch review, an audit of a staging host, or a rebuild about to replace a live site. It confirms which case it is from what you say, never from an error code alone, and asks what it needs about the hosts with its first question. For a new site, Search Console, Analytics, Bing, Ahrefs and the site's own rankings are marked as not applicable before launch, so you are not sent to connect accounts that cannot exist yet and they do not keep the audit partial; keyword and search-result research still runs. (c00296a)
- Where no tool can reach the site, behind a staging login or only as a build on your machine, the evidence comes from the build's own files: each page's HTML, the sitemap, `robots.txt` and the redirects and headers files, with a kit site's own check, and pages you open in your browser. The crawl, tracking and speed readings are left open and read on the launch address once it serves. (c00296a)
- Launch blockers come first: a `noindex` on a page meant to be found, a `robots.txt` that blocks every crawler, and canonical, social or sitemap addresses still naming the staging host. A setting that only the staging host adds is checked at launch rather than reported as a blocker, and a staging host open to search engines is flagged now. For a rebuild, the live site is read as usual and every live address with no page or redirect in the new build is listed before launch. (c00296a)

## v2026.10.14.2, October 14, 2026

- When a session that worked a Playbook ends, each Playbook's resume line appears once, at the end of the session's last message, after the commit report. It no longer appears when the session stops mid-work to tell you a result only you can decide on, nor in the message that asks whether to wrap up. Where the session hands you a prompt for the next session, the prompt takes the place of its Playbook's line instead of repeating the path, and every other Playbook keeps its own line. If you decline the wrap up and go on working, the line waits for the session's real end. (3b2bfee, 00b1b2c, 4098e66)

## v2026.10.14, October 14, 2026

- Webmaster's SEO audit bounds its paid research: a reading that needs a whole list, such as a site's anchors, is paged at most ten times unless a limit you stated covers more; a spending limit you state is checked against each call's worst case before the call; a call whose outcome could not be confirmed is not sent again by the audit; a cost that did not come back is shown as unknown and the total as "at least"; and once DataForSEO refuses a call for lack of balance, no further paid call is sent and the top-up is the next step. A rate limit is told apart from an empty balance. (293b4e8, c1b0918, 47b8120)
- The audit is called full only when every reading it needs returned in full, returned no data for the window, or does not apply to the site; a narrower scope you approve by name is reported as complete for that scope, never as full; and declining a question is not approving a narrower scope. A crawl stopped by its page or depth limit, or one whose home page carries no links, leaves the audit partial. Clarity is offered only when you want it and never counted. (c1b0918, 47b8120)
- Next steps are the ones that help. A URL inspection refused while the same property's search data reads is checked first for a URL outside the property, then for the account's access to it, and the connection is not redone; a gateway that is not set up, the Wiser endpoint's daily limit, and any other status follow Connection Troubleshooter. (293b4e8, c1b0918, 47b8120)
- The crawl starts from the address your site actually serves and is re-run from it when the start redirects to another host. A tracking tag missing from a page's served HTML is checked in the rendered page before the audit says tracking is missing. (c1b0918, 47b8120)
- Paid DataForSEO search volume is a supplement rather than a required reading, since keyword research already returns volume, so a declined stop there no longer leaves an audit partial. Every DataForSEO and Ahrefs figure is labeled as its vendor's estimate, and every comparison of your site with its competitors uses one provider's figures for all of them. (c1b0918)
- Preflight names the default date windows, how the money pages are chosen, where seed terms come from, and asks which property to use when your account holds more than one. Language and country targeting, which no route reads, is labeled as not read. (c1b0918, 47b8120, 6203e3f)

## v2026.10.13.6, October 13, 2026

- Webmaster's SEO audit runs every reading that needs no answer from you before it asks anything, the readings in your own browser last among them, then asks its questions together, once. Each DataForSEO report that stops for your yes is shown with its inputs and price and takes its own yes or no. A stop that lapsed before your answer is shown to you again rather than confirmed on your earlier yes. (e3dcc8a, 7233ed3, 368639b)
- The audit reads Search Console's Manual actions and Security issues pages in your own browser, one line each, and its Crawl stats page where daily impressions fell to zero. Without a browser, what you report from those pages is recorded as yours. (e3dcc8a, 7233ed3)
- A competitor list your folder already keeps is put to you as a proposal beside DataForSEO's, and no call reads those domains until you confirm them for this audit, since a business rival may never meet your site in search. A set you name in the request is confirmed. (e3dcc8a, 7233ed3)
- The Ahrefs guide adds the Backlinks report, with each link's route to your site, straight or through a domain that redirects into it, counted for the rows read and never for the whole profile. (e3dcc8a, 7233ed3)

## v2026.10.13.5, October 13, 2026

- A new skill, Animated Explainer, makes one picture that moves to show how something works or what happened, for a section of a site built with the plugin's site kit, for any other site as three files to place, or for one slide of a deck. It draws the subject itself, its objects, places and people, in your site's or deck's colours, rather than labelled boxes. Every fact, count and order it shows is the one your sources give, and anything illustrative is put to you and labelled on the piece. With no JavaScript, with reduced motion, in print, and in a deck's PDF or PNG, the finished picture shows. The Creative Director reviews it, it stops once for your approval of the picture and its words, and it changes nothing outside its own section or slide. (61eddec)
- Designer, Visualizer, Component Design, Marketing Page Design and Create Presentation send a request for a moving explainer to it. Create Presentation places its slide in your deck, and Site Author files it into a kit site once the Creative Director's review has passed or you have accepted what it left open. (61eddec)
- Browser Control can emulate reduced motion with `emulate set --reduced-motion`, and deck-export's PNG shows a moving slide's finished picture. (61eddec)
- Designer's declared gap now names authored motion graphics made outside a page or slide, such as a title sequence, instead of all video; a generated clip is Media Generator's. (61eddec)

## v2026.10.13.4, October 13, 2026

- The virtual machines connector's guide, the setup guide's list of answers and Connection Troubleshooter now give the Wiser endpoint's limit for a command on your own machine as 65 seconds, which it has been since October 8, not 20, so a longer read such as a security audit fits. Every other call through the endpoint still has 20 seconds. The connector's guide adds that the app you use may stop waiting sooner, by its own limit. (63df57d)

## v2026.10.13.3, October 13, 2026

- A new skill, Bio Sketch, writes or brings up to date one sketch of one named person you want something from, ahead of a meeting, a pitch or another ask: who they are, whether their role is current, their standing, their dated public record, routes to reach them, and an assessment against what you want. Their role, standing and each route carry their own source and date, and what it could not find or refresh is listed as an open gap. Research Expert reviews the draft before the file is written. Your root, or another plugin, can add sections of its own through an extension file. It signs in to nothing, so a contacts database or a professional network behind a sign-in reaches it only as records you supply. (07cf920)
- Research Expert sends research on one named person you want something from to Bio Sketch, unless you ask for another output, such as one fact or a sourced report. (07cf920, 9a26119)

## v2026.10.13.2, October 13, 2026

- Classifier Trial now counts a skill the host opens through its own skill loader, which it used to record as nothing opened. A routing trial's verdict gains a line of its own for whether each case reached the primitive it should. A load counts only when it succeeded and came from the plugin under trial. (13fdef6, 1127e11, 923ba27, 0e41f96)
- For people adding a classifier seam: a routing seam's time and cost no longer have to beat the fastest repeat without the classifier. They pass when they are at most a quarter above the median without it, over all cases and in each case, and no run takes more than twice its case's median without it. A run with no measured time or cost fails. Every other seam keeps the old test. (2313af6, 923ba27, 0e41f96)

## v2026.10.13, October 13, 2026

- A new skill, Generate Ideas, gives you ideas on a topic as cards: research hypotheses, business, product or strategy ideas, content angles, or general ideas. It first asks whether you want a deep run or a general one. A deep run maps the topic's field and the fields around it, stops once so you can keep, add or remove those neighbouring fields, generates ideas several ways, and checks up to ten of them against published work, each card saying what the check found and how far it looked. A general run takes one quick look at the topic and gives ideas without checking them, and says so on every card. Either way the ideas come as a first sort for you to finish, and no idea is called new except through what a check found. (2892328)
- A new skill, Prior Art Check, answers "has anyone already done this?" for one idea of yours. It searches for existing work, compares the nearest work it can read on what the idea is for, how it works, where and for whom, and how success is judged, and gives one answer: prior work found, partial overlap naming what differs, or none found within the bounds it states, with the work cited and exactly what was searched and left unread. It does not search patents, and finds academic work through web search's paper results only; every result says both. (2892328)
- Research Expert reviews idea cards and prior-art results, sends back a claim that an idea already exists, or does not, when it comes without the bounds of the search behind it, and sends you to Generate Ideas for ideas on a topic and to Prior Art Check to find out whether an idea of yours has been done. (2892328)
- External Research no longer leaves a source unread because it came back from a different form of the same address, such as a paper served from the site's numeric address; a source counts as redirected only when the page read is a different page from the one asked for. (2892328)

## v2026.10.12.9, October 12, 2026

- Playbook Author plans a live run that has to clean up after itself so the cleanup is tried once early, on something the run does not need, instead of first at the end. A deletion your host may refuse, such as a click through a browser extension, is planned as your own click, for that early try and at the end, even when your go is already on record. (8184ad2, 3775714, 2161f48)
- For people writing connectors: the gateway's validator notes now say that a call needing your approval is refused before you are asked when a value is outside the length or number limits its action declares, and that an action you approved once is not checked that way on later calls. (8184ad2, 3775714, 2161f48)

## v2026.10.12.8, October 12, 2026

- Webmaster's SEO audit reads the PDFs its crawl finds as a reading of their own: each one's status, whether it is blocked from search, its size, and whether it earns impressions in Search Console, with an index check on any PDF that earns impressions or is blocked. Where the crawl found no PDFs, that reading is marked as not applying to the site. The crawl lists a PDF without reading it, so a finding about a PDF's title or text names the file that was read, and one that would need text nobody read is not made. (e84e76d)

## v2026.10.12.7, October 12, 2026

- Whether a piece of work needs a Playbook now has one answer, the test in the Playbook standard: work you can finish in one session is done directly, even when it changes this plugin. System Expert, Playbook Author, Prove Change and the plugin's own rules point to that test instead of giving answers of their own. (4afa098)
- System Expert places a build it does itself where a builder's would sit, gives a new skill or expert for a domain plugin its type, family and owning expert whenever you hand it that plugin's folder, and weighs choices about what people install, such as visibility, the README and the licence, for someone installing for the first time. (4afa098)
- Prove Change asks that a new test guarding a fix fail on the version before the fix, and that a test of behaviour that already worked be shown able to fail by a planted fault. It also carries checks learned in practice, among them counting what falls outside a total and comparing a copied passage word for word, and keeps the pitfalls of the zsh and dash shells in a file beside it, read when a check runs in one of them. (4afa098)
- Delegate Build checks what a Grok run read from Grok's own transcript, keeps a repository's own tests open to the builder while it withholds an acceptance check written for the work, and tells a builder plainly when reading public web pages is the task. (4afa098)
- Playbook Author writes each lesson into the step or file it concerns as a rule, not a story, puts a fact about a mechanism in that mechanism's own documentation, and treats a short go-ahead as no answer when one of the options on the table would drop planned work. (4afa098)
- Commit and Release reads the destination's main branch again right before a release merge, and tests the merge when it can no longer fast-forward. (4afa098)
- Scope Plugin Bench is shorter, and sends a request for one named skill or expert to System Expert, which decides how it gets written. (4afa098)
- The Playbook standard asks that a surprising measurement be raised as a question, that a failed checkpoint get the response its plan names before any other recovery, that approval for a paid call be asked before the call, that a gap found mid-run go to you as a decision, and that a count be worked out again each time it is used. (4afa098)
- Before anything is deleted or overwritten, the target is read, the decision made, and only then the write done, as separate steps; a copy never overwrites. (4afa098)
- Connector Advisor proves on throwaway records what deleting either side of a link does to shared history before it recommends linking. (4afa098)
- For people writing their own tools and skills: a script runs its main code only when run as a program, so a test that imports it can still fail; a skill gated on its own output is measured by an independent check; and an instruction that gates with a fixed number of correction passes says what a few small findings left at the end get. (4afa098)
- The pre-commit check that keeps the build workspace's paths out of shipped files now checks any Wiser plugin from one copy. (4afa098)

## v2026.10.12.6, October 12, 2026

- Webmaster's SEO audit now starts by saying which of its readings are ready and which need something from you, and keeps one line per reading as it goes: each Search Console window, lab and field speed, and each Ahrefs report has its own. Paid DataForSEO research runs without asking first, each charge is recorded, and the total is reported at the end. A spending limit you state holds, and the two DataForSEO reports that stop for your yes still wait for it. Competitors are proposed from DataForSEO and compared only once you confirm them, and their backlinks come from DataForSEO. Ahrefs is read in your own signed-in browser through your host's extension, and you are asked which browser only when there is more than one. Search Console's URL inspection is read through Google's chosen canonical address, so a home page is no longer reported unindexed because its bare address redirects. Anchor-text shares are worked out only from the full anchor list, and an authority comparison uses one provider's scores. The audit is called full only when every reading arrived; otherwise it is called partial and names each missing reading and its next step. Missing real-visitor speed data is reported as missing, never as a pass, and lab figures are not presented as what visitors experience. Conversion Advisor reads speed the same way, and SEO Assets takes a reading by hand only when the route for it is missing in your host, never when you have limited spending or declined a stop. (925594d)

## v2026.10.12.5, October 12, 2026

- Zone Publisher can change two more Cloudflare zone settings: Email Obfuscation, on or off, and Browser Cache TTL, any whole number of seconds from 0 to one year, where 0 leaves your server's own caching headers in place. Each is read before and after the change, as the other five settings are, and stops for your yes first. Before a change to either, Zone Publisher also reads the Configuration Rules or Cache Rules that can set it for part of the zone. IT Expert, which checks the plan before anything is written, now weighs what each one reaches: Email Obfuscation changes the addresses in the HTML your pages serve, with the exceptions Cloudflare lists, and a longer browser cache stays in visitors' browsers after you lower it again, where a purge at Cloudflare does not reach. (4cd8d9c, 685f0ad, fa4ccfd, 036ab4c)

## v2026.10.12.4, October 12, 2026

- Content Author can write one piece in another folder's voice: your folder names that folder in one of its own files, or you name it when you ask, and Content Author reads that folder's declaration, confirms a voice is bound there, and writes in it. A skill that calls Content Author passes the choice along with where it was made, and never makes one itself. Ghost Writer judges the piece against that same voice and names the file it used. If the voice cannot be found or read, nothing is written, rather than falling back to your folder's own voice, and a signature or a sender's name is never taken as a choice of voice. Your folder's other files, what the piece may say about you and where it is filed, stay your folder's. (df4041e)

## v2026.10.12.3, October 12, 2026

- A Play is now listed in the AGENTS.md of the folder that holds it, or of the nearest folder above it that has one, by its path and what it produces, and that listing is how a session finds the Play. The listing is added when a Play is written or next revised, so an older Play without one leaves your folder up to date. The glossary no longer says nothing routes to a Play. (adff00a)

## v2026.10.12.2, October 12, 2026

- Scope Plugin Bench still reads the shape of a folder where you did this work by hand first, and can now read files in it too, but only after naming which ones and why and getting your yes. What it finds still becomes made-up example cases, and no fact from that folder reaches the proposal. This replaces the earlier rule that it read the folder's shape and never its records. (afb0a81)
- A tool that returns a figure an engine calculates from facts about your case, such as a tax, keeps the engine's own guesses out of that figure: it asks for every fact it sends, a zero included, refuses when the engine says it filled one in, and has you confirm each case it does not cover, rather than listing the engine's assumptions beside the answer. (afb0a81, 6cd8ab2)

## v2026.10.12, October 12, 2026

- When a plan depends on a third-party package, Playbook Author now reads what the package does from the version the build will install, its shipped code and the answers it gives when run, and names that version beside each claim. Another version's notes, the package's README or a research summary only point the way, and a claim that the package lacks something is checked against the whole of that version. (493391a)
- Scope Plugin Bench now asks once whether you have done this work by hand in a folder the workspace does not include. If you name one, it reads only that folder's shape, its folder names, routers and headings, never its records, and turns what it shows into made-up example cases: each goes into the first slice where that slice needs it, or is put off with the condition that brings it forward. No fact from that folder reaches the proposal. (493391a, 9d8bb03)
- Delegate Build takes the meaning of each field a brief names from the cited system's own definition, not from a summary of its names. Where the work applies a rule that third-party code it drives also implements, the brief takes the rule from its own source, a law or a specification, or from that code's answers, and never sends the builder to that code to learn it. A builder writing such a rule works from a fresh start, with no copy of that code, told not to look for it, install it or go online, and its recorded reads are checked where the run keeps them. (493391a, 9d8bb03)
- When a review stops after a round that found a serious problem outside every earlier fix, Delegate Build now says that fix went unreviewed and names the check that proves it instead; a further review round runs only if you allow it. (493391a)
- Before Prove Change records the value it expects a system to produce, it reads that output's own rule to see everything the output covers, and works out the expected value for all of it from the specification. (493391a)

## v2026.10.11.4, October 11, 2026

- Scope Plugin Bench now also looks for earlier research in the folder that will own the plan, and leaves out what tools installed for themselves. When the plan will be kept in the build workspace itself, the hand-off names that workspace's own files; a proposal or hand-off bound for any other folder still names none of them. (9ed11e1)
- When Scope Plugin Bench sends a candidate to System Expert and it belongs in the domain plugin, System Expert now returns its type, family, name check and owning expert as well as its home, reading that plugin's folder without sequencing any work in it. (9ed11e1, b124c6d)
- Delegate Build first uses the delegation method your folder or your standing instructions name, with the vendor, model and effort they name, and turns to another method only where they allow one, including when that method fails to start. Case folders for a blind evaluation go in the session's own scratch folder. (9ed11e1, b124c6d)
- Playbook Author reads what a cited system does from that system's own schema, code or capture before a plan states it, and restates a changed objective in one paragraph. Where sessions run in a sequence across Playbooks, a session ends with the prompt for the next one, after any wrap-up question; where no plan states the order, or two disagree, it names the order as an open question in each Playbook instead of guessing. (9ed11e1, b124c6d, b44d198)
- A script's state check may return more than three answers where three are not enough, and a fresh gateway started to prove a call live takes its own harness label, as an instrument gateway does. (9ed11e1)

## v2026.10.11.3, October 11, 2026

- The knowledge-memory setup guide no longer says the recall figures in its backends reference were measured with the named model files, since no record shows which file those runs loaded. The files and their checksums are unchanged. (e09b740)

## v2026.10.11.2, October 11, 2026

- Three new skills carry a change to your own software, a plugin or a working folder from build to release. Prove Change tests a change against the commit that holds it, shows each check can fail, and says what passed, what failed, what could not be checked and what stays unverified. Delegate Build hands a build to a builder in another session and its review to a fresh one, and keeps only the findings it has checked. Commit and Release commits only the files you name and checks what landed, and pushes, tags and confirms a release only when you asked for it, following the release rules of the repository it is releasing. System Expert now decides which of them a change needs and in what order. (fbb6fb1, 4d644d5, fe81315, 7f717c6)
- Subagent Runner, an optional tool, runs that builder or reviewer through Claude Code, Codex or Grok when they are installed and signed in on your computer. It keeps each run inside the vendor's own permission limits and refuses a run whose limits it cannot confirm, which today means every limited Codex or Grok run; it runs a builder without limits only when you say so. Each run leaves a folder with the prompt, the output and its status. (0a70f03, 047806c)
- At the end of a Playbook session, Playbook Author now captures what the session learned. A lesson goes into the skill, expert, tool or standard whose work it concerns, a fact about your folder into that folder's own files, and anything without a clear home into the folder's inbox with the places it could go. A lesson about a plugin you cannot edit stays in the inbox as a note with the change to suggest and whether it was sent. A stop now gives each option's cost beside the recommendation. (649da30, fe81315)
- Playbooks gain the planning practice behind them: a question is asked where its answer is used, acceptance is written before a run, an unattended run lists what is still open and has another session check that list before it stops, and a resume works from the plan and its history rather than a summary. (649da30)
- Twenty-nine lessons from building Wiser now sit in the skills, experts and standards they concern, among them how to prove a connector live, how much of a server's instructions each app keeps, reading a connector's access level from its granted scopes, and checking a quotation against the original page. (f561dff, 4d644d5)
- Checking a connection that has no saved account now looks the account up with the provider rather than telling you to connect, and a provider outage is reported as the provider's error rather than as a missing connection. That error names only the request's path, nothing the provider sent. (fad40fc, ccfc9a9, 7ce83a4)

## v2026.10.11, October 11, 2026

- The knowledge-memory setup guide now names the embedding model file the Pro memory option reads: the full-precision ONNX export of all-MiniLM-L6-v2 from Hugging Face, saved as all-MiniLM-L6-v2.onnx, with that page's tokenizer.json beside it. It gives each file's size and SHA-256 and the command that checks them on a Mac, on Linux or in Windows PowerShell, because the page's optimized and quantized versions can load and return plausible results without being that file. (9641651, 81d9867)
- Where either checksum differs, the guide says to stop and replace that file before Pro work runs on it. Wiser still never downloads model files itself. (81d9867)

## v2026.10.10.6, October 10, 2026

- Cloudflare Pages can now publish an ordinary static site, a folder of built pages with no site kit and no Pages Functions, such as a one-page dashboard, through your Cloudflare connection instead of Wrangler and a hand-made token. It asks you to approve each deploy. (ea8d04f, 7c07ee6, bef62af, 62dad05)
- That deploy refuses a working folder rather than publishing it: your root itself or a folder at its top level, or a folder holding agent instructions, a git repository, archives, a memory folder or an environment file. It also refuses a site with server code and points you to the deploy that carries Pages Functions. (ea8d04f, bef62af, 62dad05)
- Cloudflare Pages can now switch on Cloudflare Web Analytics for a Pages project, and list or delete your account's Web Analytics sites. When a site already covers the domain, it attaches that site so its history continues; otherwise it creates one. The analytics script appears on your pages from the next deploy, and Webmaster reviews the switch before it runs, as it does a deploy. (ea8d04f, 7c07ee6, bef62af, 62dad05, bc89947)
- Deleting a Pages project that has Web Analytics on also deletes the Web Analytics site it sends to, with its history, even a site it only attached. Cloudflare Pages now tells you which site goes before such a delete, and before attaching a site whose history matters. (bc89947)
- Web Analytics needs one more permission on the Cloudflare token you connected for Pages: Account Settings, Read to list and attach a site, and Edit to create or delete one. Edit also lets the token change or delete your whole Cloudflare account, so the guide says to add it only for that step and remove it afterwards. Edit the same token at Cloudflare; nothing is reconnected. (7c07ee6)

## v2026.10.10.5, October 10, 2026

- Wiser can now work in a Twenty CRM workspace on an install you run yourself. It lists and counts records, reads the workspace's objects and fields, and creates records, objects, fields and new choices on a select field, asking you to approve each change before it runs. It never deletes, renames or removes anything there. (c1dc62f, bb77c27, 4ec4e86)
- It sends no email. It will not create workflows, campaigns, messages or Twenty's other built-in system records, and a record it creates can still start a workflow your workspace already has, which its guide explains. (c1dc62f, 7be4bb4)
- You connect it with an API key from the workspace's own settings, typed only on the connect page. On the Wiser service it becomes available in a later service update. (c1dc62f)

## v2026.10.10.4, October 10, 2026

- Turning a Markdown file into a Google Doc keeps its headings, bold text and bulleted lists, and the Google connector's guide now says so, so uploading Markdown is the quickest way to a formatted Doc. (a1bf5d2)
- When you approve moving a Drive file, the approval now says plainly that the file goes into the folder you named and leaves the folders it was in. (a1bf5d2)

## v2026.10.10.3, October 10, 2026

- Wiser can now make changes in your Google account, and asks you to approve each one before it runs. In Drive it can create a Google Doc, Sheet, Slides file or folder, upload text, Markdown, HTML, CSV or an Office file and turn it into a Doc, Sheet or Slides, rename a file, and move one to a folder. It can create a Google Doc and edit it, inserting and replacing text, setting headings, and making bulleted or numbered lists. It can write values to a spreadsheet and add rows to one, save a Gmail draft, which it never sends, and create and update Calendar events. Nothing is deleted or moved to the trash. (e222e3c, bb2a7a0, 810e04f)
- Guests on a Calendar event are emailed only when you ask. Google may still send some emails on its own, and says a guest outside Google Calendar may not receive an event added without emailing them. (bb2a7a0)
- These use the Google connections you already have, so nothing is reconnected. Each of them could already make changes, and the Google connector's guide now says so and lists what each one allows. (e222e3c)

## v2026.10.10.2, October 10, 2026

- Before a site that replaces another goes live, Webmaster now checks that every address the old site served, images and files as well as pages, is kept or redirected, and that you have said what may be retired. (e480406, bb06092)
- Content Author now asks which moment in your reader's journey a page or email serves before drafting it, and puts a list in the order that matters to your reader. (e480406)
- When a new action fits a service you have already connected, Connector Advisor now plans it onto that connection, so you are not asked to connect the same account twice. (e480406, bb06092)
- Browser Control now checks whose browser is on a port before using it, and no longer suggests closing a browser another session started. (e480406)
- The virtual machine connector's troubleshooting now explains a refusal that never reaches your machine, and how to find its cause without running anything that changes the machine. (e480406, bb06092)
- A Playbook that runs on its own, one step after another, now states what one step is, how the next one is chosen, and when the run stops. (e480406, bb06092)
- When a session working a Playbook ends, it now hands you one line, the Playbook's path, whether or not you let it commit, and the Playbook itself holds the next step and every open decision with a recommendation. Pasting that line into a new session is enough to resume. (a8b26a7, 1e7053c)

## v2026.10.10, October 10, 2026

- When you approve a site deploy that carries a scheduled article whose time has already passed, Cloudflare Pages now tells you the article goes live the moment the deploy lands, not at its scheduled time. (7f33120)
- When you run a site deploy through the Wiser connection in your app, which cannot read files on your computer, the connection troubleshooting skill now explains that and points you to the local gateway, instead of having no next step. (14cdb11)
- When an action was added to your local gateway after it started, the connection troubleshooting skill now tells you a new session will pick it up, instead of reporting a missing connector. (7f33120, 4c4f6c1, e8cad48)
- Wiser may now add a line to your working folder's `.stignore` or `.gitignore`, the files that keep sync and version control out of the wrong places. Nothing else at the top of a folder is written. (7f33120, 4c4f6c1)
- The snapshot Wiser takes before it reorganizes a folder now works when the folder holds files over 2 GB, and it includes a site's `tokens.css` instead of setting it aside as a password file. (7f33120, 4c4f6c1, e8cad48)
- Browser Control no longer closes its browser when a download click finds nothing to click. (7f33120)
- The site kit's guide now says correctly that a site carries an Organization record only when its published about page states the organization's facts. (7f33120, 4c4f6c1)

## v2026.10.09.3, October 9, 2026

- A program in your working folder can now hold programs of its own as well as projects, as deep as the work needs. A podcast program can keep guest sourcing, post-production and advertising as ongoing areas, each holding its own episodes and campaigns. Each folder says in its own AGENTS.md whether it has an end, which makes it a project, or not, which makes it a program; a project still holds no program. Moving a folder to a different parent still goes through a Housekeeping plan you approve, and a folder that turns out to have an end, or not, where it already sits only needs its own AGENTS.md changed. (614d9a2, 56904fd, 02e36b3)
- A working folder that does not nest programs is asked for nothing new, and update root leaves it as it is. Once a folder holds a program inside a program, update root proposes refreshing its programs/AGENTS.md so that file says so. (56904fd, 02e36b3)

## v2026.10.09.2, October 9, 2026

- On a Cloudflare account that has never turned on Cloudflare Access, Zone Publisher now records that as a reading, no Access application applies, instead of an unreadable refusal it had to ask you about. (0ab978c, c8cf283, f6abe78)
- When a service refuses a request, Wiser now passes along the service's own numeric error codes, and nothing else from its answer, so a refusal can be told apart from another with the same status; the connection troubleshooting skill reports them. (0ab978c, c8cf283, f6abe78)

## v2026.10.09, October 9, 2026

- Zone Publisher now reads a Cloudflare zone's settings and rules every time it pulls the zone, and keeps them in the archive with the records: the SSL mode, Always Use HTTPS, HSTS, Bot Fight Mode, the certificates, Workers routes, Page Rules, Access applications, every rule entrypoint, and, when a record is about to be proxied or a redirect changes, the account's redirect lists. A record is not proxied while a rule that could apply to it is still unread, and a rule it could not read is reported as not read, never as empty. (4128c59, 819b941)
- Zone Publisher can now publish redirects, a `www` to apex 301 or a `pages.dev` address sent to a custom domain, as Cloudflare Single Redirects and Bulk Redirects, and change the SSL mode, Always Use HTTPS, HSTS, the minimum TLS version and Automatic HTTPS Rewrites. Each goes through the same review by IT Expert, approval by name, and re-read from Cloudflare that a DNS change does. (0c0616c, 4128c59, 819b941, 9c0fb6e)
- Cloudflare Pages now reads whether a custom domain is active, with Cloudflare's own reason when it is not, for example "CNAME record not set", and can retry its validation. (0c0616c, 4128c59)
- Vercel Deploy can list a project's domains and remove one, removing a domain that redirects to another before the one it points at. (0c0616c, 4128c59, 819b941)
- All of this uses the Cloudflare and Vercel connections you already have. Where Cloudflare answers that a permission is missing, add that permission to the same token at Cloudflare (My Profile, API Tokens, Edit); the token keeps its value, so nothing is reconnected. The Cloudflare connector's guide lists the permission each action needs. (97c73b4, 21a25c2)

## v2026.10.08.2, October 8, 2026

- Webmaster's review before publishing now says exactly which record it reads for a site with server code: a site kit site's scheduled-article record, or another site's own build record, so the review of a scheduled article no longer has to work that out. (829a121)

## v2026.10.08, October 8, 2026

- A site built with the site kit can now publish a scheduled article by itself, at its moment, on Cloudflare Pages. Give the article a `pubDate` in the future and approve its deploy once, when you file it: at that moment it appears on its own page, in the site's article lists, tag pages and related articles, and in its feed, sitemap and `llms.txt`, with no rebuild and no second deploy. Until then nothing about it shows anywhere. The kit does this with a small piece of server code, the same for every site, that runs only when an article is scheduled; if it ever stops running, visitors see the site exactly as it was built, never a post early. (833afeb, 8121017, e250120, 95d9823)
- A scheduled article joins the site's own search at the next build after it goes live. On Vercel, or with a Wrangler deploy, a scheduled article still goes live at the first build and deploy after its date. (8121017)
- Site Author's check says, for each scheduled article, whether it will go live by itself and when. It refuses a scheduled article whose styling would put its words in the site's stylesheet early, a redirect that names a scheduled article, and any page that would later go live while breaking the site's page rules. (8121017, e250120, 95d9823)
- Deploying a site kit site to Cloudflare Pages carries that server code only when an article is scheduled, and only the exact code the kit released; the deploy says what it carried and when each article goes live. Before such a deploy, the Cloudflare Pages skill explains the free plan's daily limit on server requests, which the account's sites share, and what visitors see past it. (8121017)
- Webmaster reviews a scheduled article once, when it is filed, instead of again on the day it goes live. (8121017)

## v2026.10.07.7, October 7, 2026

- Deploying a site with Pages Functions now refuses more before anything is sent: a published file that is a copy of the Function's own source code, under any name; any folder inside a site kit's built output; a compiled bundle with module names outside plain letters, digits and simple punctuation; and a path written with `..` or doubled slashes. A database connection that fails still reports any other setting Cloudflare changed, and a migration runs only after Cloudflare has confirmed the record of migrations already applied. (9a4e639)
- The `pages-functions` tool keeps Wrangler off the network even when a settings file above its working folder names another package registry, and on Windows keeps Wrangler's files inside its own temporary folder. (9a4e639)

## v2026.10.07.6, October 7, 2026

- A website that was not built with the site kit can now go live on Cloudflare Pages with its own server code, the Pages Functions in its `functions/` folder. A new tool, `pages-functions`, compiles that folder on your computer with Cloudflare's own compiler and no Cloudflare sign-in; its first run asks to install about 210 MB. The Cloudflare Pages skill then deploys the site and the compiled code together, after Webmaster's review, through the local gateway. (3a7f5a7, 7856ccb)
- The Cloudflare connector now works with D1 databases: create one, set up its tables from a migration file the way Wrangler does and skip a file already applied, read it, change it with a confirmation every time, connect it to a Pages project under the name the site's code expects, and delete it. These use the Cloudflare Pages connection you already have; its token needs the Account, D1, Edit permission beside its Pages one, and nothing is reconnected. (3a7f5a7, 9df924a, 7856ccb, 3cb1178)
- A site kit site is still deployed only as it was, with no server code of its own. (3a7f5a7)

## v2026.10.07.5, October 7, 2026

- A site built with the site kit can schedule an article: give it a `pubDate` in the future, and it stays out of the site, its lists, feeds, sitemap, `llms.txt` and search until a build made at or after that moment. Until now such an article went live at the next build. A date and time with its offset sets the exact moment; a date alone means 00:00 UTC. (b0b6aa6)
- Site Author's check lists each scheduled article with the moment it goes live, says when one is due for a rebuild and deploy, and fails a build that shows an article early. Going live stays a step a person approves: build, check, Webmaster's review, then the deploy. (b0b6aa6)

## v2026.10.07.4, October 7, 2026

- Deploying a site to Cloudflare Pages sends its files in smaller requests, at most 3 MiB each, after a site whose first request was about 5 MiB was refused as too large and nothing was published. A site holding a single file too big to send this way, about 2.25 MiB or more, is refused before anything is uploaded, naming the file and pointing to Wrangler instead. If a request is still refused as too large, the answer now says so and gives the request's size, rather than a bare error. (50aff0b)

## v2026.10.07.3, October 7, 2026

- The README now says to install Wiser from this repository rather than from the plugin directory in Claude, whose copy does not update; tells Claude Cowork users to turn on Sync automatically when they install; and has a new Updating section saying how to bring each app's copy up to date. (811893b)

## v2026.10.07.2, October 7, 2026

- A site built with the site kit can hide a page: `noindex: true` in its frontmatter keeps the page at its address, for someone given the link, and keeps it out of search engines, the sitemap, `llms.txt` and the site's own search. Nothing names the address publicly. (ee7f371, e3b77d8)
- A site can publish downloads, such as PDFs, from `public/files/`, served at `/files/<name>`. Upgrades keep the folder exactly as it was, and Site Author's check refuses any file there that a browser would run as a page or script. (ee7f371, e3b77d8)
- Site Author now says which version it is, and which site kit it ships, at the top of its instructions and as the first line its scripts print. When two copies are present it uses the newer one and says the other is out of date. (ee7f371)

## v2026.10.07, October 7, 2026

- The virtual machines connector's guide now covers connecting through the Wiser endpoint as well as the local gateway, and says what happens there to a command that runs longer than 20 seconds: the answer comes back as `uncertain`, and the command may still finish on the machine. (f7a082d)
- When the Wiser endpoint answers that it could not confirm a call's outcome (`uncertain`), the setup guide's list of answers and Connection Troubleshooter now say what it means and what to check before trying again. (f7a082d)

## v2026.10.06.4, October 6, 2026

- A site built with the site kit can publish its own `llms.txt`, the summary AI tools read, by keeping it at `src/content/llms.txt`; the kit serves it exactly as written, and Site Author's check confirms the built file is the site's own. (fbbfeb5)
- A site that turns its top links off, with `nav` set to an empty list, no longer shows a blank header strip, and screen readers no longer announce an empty menu. (fbbfeb5)

## v2026.10.06.3, October 6, 2026

- Sites built with the site kit can turn on blog features one at a time: a page for each tag, a blog page split into pages of a set length, reading time, the date written out under each article's title, a picture beside each post in the list, and related posts at the end of an article. (bed3f4c, 0e22bda)
- A site can list classes and live sessions: each event gets its own page with the time written in its own time zone, a place or "Online", and a sign-up link, and a page can list upcoming sessions, then past ones. (bed3f4c, b9de292, 0e22bda)
- Pages can place a video (YouTube, Vimeo or a file on the site) and questions that open to show their answers. (bed3f4c, 0e22bda)
- Site Author can copy ready-made sections into a site's own folder: a testimonial, a grid of cards, numbered steps and a closing call to action, which the site then owns and can restyle. (bed3f4c, 7ad687c)
- A profile site can describe the person it is about, their work, the organisations they founded and their books, and search engines read it as that person's profile page. A site that states no organisation details no longer carries an empty one. (427d136, 0e22bda)
- Site Author's check on a built site now looks for images without descriptions, links and buttons without names, form fields without labels, embedded frames without titles and repeated ids. (bed3f4c, 0e22bda)
- Profile Page hands a kit site the person's confirmed facts for that description, instead of naming a gap. (427d136)

## v2026.10.06.2, October 6, 2026

- Sites built with the site kit can have a folder of their own code, `src/custom/`: their own header, footer, stylesheet and components, which a page places by name. Upgrading the kit never touches that folder, and a site without one looks exactly as before. Site Author files the code into it after the Creative Director has checked the design. (c0105de, 64d0cc3)
- A site can name its own icon and its language, and a page can choose the picture shown when it is shared. (c0105de, 64d0cc3)
- Site Author's check on a built site now looks at every page: each needs its title, description, link to itself, sharing details and one main heading, and none may load a script or stylesheet from another website. (c0105de, 64d0cc3)

## v2026.10.06, October 6, 2026

- Sites built with the site kit: a page set to list the site's articles (`listArticles: true`) shows each one as its title, a short description and the date written out, such as "September 24, 2026". That list no longer has a bullet beside each article or a large gap under the page title. A homepage that lists articles without that setting is unchanged. A site sets the spacing and title size through three new design tokens. (a9e7f66, 54ca841)
- Site Author's check can read a site after it is built, and stops when a link sits inside another link. That happens when an email address or a web address is written as a link's own text; the check says how to write it instead. It also stops when the built site is older than a change to its pages. (a9e7f66, 54ca841, 048ee6b)
- Site Author's check now works on a site still on an earlier kit version, and says an upgrade is available, instead of refusing it. (a9e7f66, 54ca841, 048ee6b)
- Site Author's check stops when an article's date gives a time with no time zone, because the site could then show a different day depending on the computer that built it. (54ca841, 048ee6b)
- This changelog, from this release on, with the six releases before it since September 27, 2026. (6c9d11d)

## v2026.10.05.3, October 5, 2026

- Setting up a website asks whether it should have an articles or blog section, and builds none until you answer. (7ac4622, 911df54)

## v2026.10.05.2, October 5, 2026

- New skill, Profile Page: the words for a page about one person, with every fact checked against a list of that person's claims, held for that person, or someone they name, to approve, then handed to whoever builds the page. (d0674ba, 69316fe)

## v2026.10.05, October 5, 2026

- Sites built with the site kit: on a wide page, headings and text share one reading width, with a margin on phones; the conversation player's buttons show where the keyboard is on any background; the skip link and article lists are easier to tap; and a site can set the line height of its text and the hover and pressed colours of its buttons. (c4e84c3, a04def6, 1435649)
- Upgrading a site's kit keeps the site's redirects. Before, an upgrade replaced them, and published a copy of the old redirects file with the site. (469f9c2, a04def6)

## v2026.10.04.2, October 4, 2026

- Site Author asks how a new site should look before it builds it: a narrow or wide page, sections in full-width colour bands, the site's name or logo in the header, a header that stays on screen, a Menu button on phones, an articles section, and the homepage headline. Nothing changes on an existing site until it turns a choice on. (afcb968, 66cb10e, d27f8cc, 2242630)
- A page can play a scripted conversation, with files appearing in a folder as they are saved. It holds still for people who have reduced motion turned on, and its full text is always on the page. (afcb968, 66cb10e)
- Upgrading a site's kit keeps the site's colours and fonts. (afcb968, d27f8cc, 2242630)

## v2026.10.04, October 4, 2026

- In Claude's apps, installing Wiser brings the connection to your Wiser account with it. You connect it and sign in once. (6dc7a1d, 98aa948, 740d360)
- In Claude Cowork, Wiser sends you to the plugin's own Connectors tab to connect, and says what to do when your organization has to add it for you. (f44143b, 6fb7076, a41a5c9)
- In Claude Code, the current notice about the Wiser service, when there is one, shows as one line when a session starts. You can turn it off. (5dcfc4b, 8b88aab)
- Connecting an account works the same way through your Wiser account or a local gateway, and you can ask for it in plain words. (efa996c, d9f8804, 6d97f5f)
- A list of your connected accounts reads every page of them, or says it could not, rather than showing part of the list. (6a5615c, 26bb9c8, 1fff0fc, 248efd9, 4794716)
- Site Author's description no longer uses angle brackets, so Claude Cowork's plugin upload accepts it. (0a7d313)

## v2026.09.27, September 27, 2026

- When Wiser asks before acting on an account you've connected, it shows every value it will use in full, lists included, and your approval covers exactly that action with those values, once, within fifteen minutes. (24b4551, 3668acd, 3d8b6ad)
- The vm connector reaches your servers through your own router, set up in your own account, and refuses a service name that could be read as an option. (fe63a9b, 1e80329, 6d43f38, 8bbd431)
