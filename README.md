# Wiser

Skills that work together in your own voice, on files you own, with experts that check the work.

State your voice and your facts once. Every skill that writes for you reads them, an expert checks the result, and the work lands in a folder you own. Each task can leave those files better for the next one.

Built on the book *The WISER Method* and guided by AI First Principles (aifirstprinciples.org).

## What it is for

Knowledge work in your own voice, on your own material: writing, research, design, data, site audits and marketing. The work lands in a folder you own, never inside Wiser, so one copy of Wiser serves every folder you point it at.

## How it works

You attach a **working folder**, the one the work is about. Its `AGENTS.md` says what the folder is and points to the files that hold your voice, the facts about you, and your design. Every skill that writes reads those files, so you state them once.

Wiser is made of five kinds of part:

| Part | What it does |
|------|--------------|
| **Skills** | Produce something you ask for by name: a post, a brief, a page, a palette, an analysis. |
| **Experts** | Judge work through one perspective. Most check it before it ships, in a second context that did not write it. |
| **Tools** | Do the parts that should come out the same every time, such as parsing data, rendering images, or driving a browser. |
| **Connectors** | Reach the outside accounts you connect, through the Wiser endpoint. The accounts stay yours. |
| **Standards** | Say how every other part is written, so each one reads and behaves alike. |

Each family keeps its own index: `skills/AGENTS.md`, `experts/AGENTS.md`, `tools/AGENTS.md`, `connectors/AGENTS.md` and `standards/AGENTS.md`. What Wiser does not do is listed in `system/GAPS.md`, and a step that needs a missing part says so and does not guess.

## Install

Wiser reaches an app two ways, from one release.

| | The connector | The plugin |
|---|---|---|
| **What it is** | The Wiser endpoint, added to your app | This repository, installed in your app |
| **What you get** | Wiser's skills, your connections, your preferences, forms in the chat, and the tools that run on Wiser's side | Everything the connector gives, and the tools that work on your own files, screen, apps and recordings |
| **On your computer** | Nothing is installed | The plugin's files. A tool that needs a browser or other large software asks once before it downloads it |

**Start with the connector.** Add the plugin when you need what only your computer can do, or for work you keep and come back to, such as a book or a video. The plugin brings the connector with it, so your app still shows one Wiser. When a step needs the plugin, Wiser says so and gives you the link.

The Wiser endpoint's address is the `url` in `.mcp.json`. You sign in to it once with your Wiser account. Your work stays in your folder. Your Wiser account keeps your sign-in, the preferences you save, and the approvals you give. The grants to the outside accounts you connect are held by an authentication provider, and those accounts stay yours.

**Your first run.** In the Claude or ChatGPT desktop app, start a new chat with no folder open and type **Set up Wiser**: it makes your folder and sets it up. In a command-line app, start in an empty folder and type **Onboard Project**. To connect an outside account, ask Wiser to **set up connectors**.

### Claude desktop app and Cowork

**The connector**

1. Open Customize, then Connectors. If Wiser is already listed, go to step 4.
2. Choose Add, then Add custom connector. Type Wiser under Name, give the Wiser address under MCP server URL, and choose Continue.
3. Claude lists its sign-in settings with the right ones marked Detected. Change nothing, scroll to the bottom, and choose Add, not Add header.
4. On Wiser's page, choose Connect. Your browser opens: choose Continue connecting, sign in to Wiser if it asks, and choose Allow.
5. Back in Claude, choose New to start a task and type **Set up Wiser**. When Claude asks whether Wiser may go ahead, choose Always allow.

Your Wiser account's Install page has a button that opens step 2 in Claude's website with the name and address already filled in. From there, Connect goes straight to Wiser, and you then open the Claude desktop app yourself. Claude labels what Wiser does Unverified, which does not mean the connection failed.

**The plugin**

1. Open Customize, then Plugins, then Add, then Add marketplace. Give `https://github.com/wisermethod/wiser` and install `wiser`.
2. Choose Add, then Manage marketplaces, open the `wiser` marketplace's menu, and turn on Sync automatically.
3. Attach your working folder.

The plugin uses the connector you already added: its Connectors tab shows Connected, with nothing to press. If that tab shows Not added, press Connect to add it, or ask an Owner of your organization if you cannot; once it shows Not connected, press Connect and sign in. Claude keeps one connector per address, so never add a second Wiser.

### Claude Code

```
claude plugin marketplace add wisermethod/wiser
claude plugin install wiser@wiser-method
```

Start Claude Code in your working folder, run `/mcp`, choose Wiser's endpoint, and sign in. A clone added with `/add-dir` is not an installed plugin; `gateway/SETUP.md` section 1 adds the endpoint by hand.

### Codex and the ChatGPT desktop app

The two share their settings, so what you install in one is in the other.

1. In the ChatGPT desktop app, open Plugins and choose Browse directory.
2. Choose the plus button on lowercase `wiser`, the one with the branch icon. If it is not listed, choose Add, then Add a marketplace, give `wisermethod/wiser`, and go back to Browse directory.
3. When ChatGPT asks, sign in with your Wiser account and choose Allow.

If you add Wiser as an MCP server yourself in either app, name it exactly `wiser`, so the app treats it and the plugin as one. Codex's sandbox has network off by default, so a tool's first install waits until you turn network on.

**ChatGPT on the web** installs no plugins. With developer mode on, open Plugins, choose Add, then Add a custom MCP server, name it Wiser, give the Wiser address, sign in and choose Allow. This brings Wiser's account tools, not its skills.

### Antigravity

```
agy plugin install https://github.com/wisermethod/wiser
```

Open Antigravity in an empty folder for your work. When it asks, sign in with your Wiser account and choose Allow, then type **Onboard Project**.

In the desktop app you can add the connector alone: open Plugins, then Installed, then MCP Servers, and add a remote server named `wiser` with the Wiser address. That list shows in the Software Engineering layout, under Settings, General, Interface Layout.

### Grok

```
grok plugin marketplace add wisermethod/wiser
grok plugin install wiser --trust
```

### Cursor

Add your clone of this repository as a workspace root beside your working folder. Cursor reads each root's `AGENTS.md`. Cursor cannot sign in to the Wiser endpoint yet, so Wiser's connectors do not reach Cursor for now.

### If an app shows Wiser twice

Keep the one named exactly `wiser` and remove the other where it was added. Asking Wiser to **set up connectors** tells you which is which.

## Updating

Each release is listed in `CHANGELOG.md`, newest first.

| App | How to update |
|-----|---------------|
| **Claude desktop app and Cowork** | The install steps turn on Sync automatically. By hand: Customize, Plugins, Add, Manage marketplaces, the `wiser` marketplace's menu, Check for updates. |
| **Claude Code** | `claude plugin marketplace update wiser-method`, then `claude plugin update wiser@wiser-method`, then start a new session. To have Claude Code check by itself, run `/plugin`, open Marketplaces, and turn on Enable auto-update for `wiser-method`. |
| **Codex, the ChatGPT desktop app, Antigravity and Grok** | Update the `wiser` plugin with the app's own update step. |
| **Cursor** | `git pull` in your clone. |

The connector has no update step on your side.

## What the hooks do

In an app that runs plugin hooks, as Claude Code does, Wiser runs four small programs. `hooks/AGENTS.md` is their full contract.

| Hook | When it runs | What it sends | What it writes on your computer |
|------|--------------|---------------|---------------------------------|
| **Notice** | A session starts, resumes or is cleared | One request to `https://account.wisermemory.com/notice`, asking for Wiser's current notice, which it shows you. It carries no account, no sign-in, and nothing from your session or your folder | Nothing |
| **Preferences** | A session starts or resumes | Nothing. It reminds the session that your preferences are kept on your Wiser account | Nothing |
| **Session** | A session starts or resumes | Nothing | See below |
| **Route** | You send a request | Nothing, unless you attach a classifier. See below | See below |

Set `WISER_DISABLE_NOTICES=1` to turn the Notice hook off.

**What Session and Route write.** Only on a computer where Wiser's local gateway has been started, these two keep a small record of each session beside the gateway's own files: the session, its working folder, and the folders attached to it. Nothing in it leaves your computer, and a record older than seven days is removed.

**What Route sends.** Route serves the classifier, an optional add-on that suggests which skill fits a request. Wiser does not ship or switch on a classifier, so as installed Route sends nothing. Only if you attach one to a local gateway you run does Route send the text of your request, with the text of the skills and experts it may choose from, through that gateway to the classifier you attached. A folder whose `AGENTS.md` declares `classifier_refusal: yes` is never sent.

An app that has only the connector runs none of these hooks.

## On a phone

Wiser's skills have not been tried on a phone. What follows is what Anthropic's documentation says.

- **The Claude phone app.** A chat there loads a plugin's skills and its connector, and skips its hooks ([platform support](https://claude.com/docs/plugins/platform-support)). Your working folder, the tools that run on your computer, and the local gateway stay on your computer.
- **Cowork, through Dispatch** ([Dispatch](https://claude.com/docs/cowork/guide/dispatch)). Leave Claude Desktop open on your computer, then describe the task in the phone app's Dispatch. It runs on your computer, in the project you name. Dispatch needs a Pro or Max plan.
- **Claude Code, through Remote Control** ([Remote Control](https://code.claude.com/docs/en/remote-control)). Run `claude remote-control` in your working folder, press the spacebar for a QR code, and scan it with the Claude phone app. The session keeps running on your computer. Remote Control needs a Pro, Max, Team or Enterprise plan; on Team and Enterprise, an Owner switches it on first.

## Where to start reading

- `AGENTS.md` is the constitution: the rules every part follows, and where a session starts.
- `GLOSSARY.md` defines the words it uses.
- `gateway/SETUP.md` is the recipe for reaching connectors from a new app or machine, including running the gateway locally with a provider account of your own.
- `CHANGELOG.md` lists what changed in each release.

## Support

Email support@wisermemory.com.

## Privacy

How Wiser and the Wiser service handle your information is in [Privacy and Terms](https://wisermemory.com/privacy-and-terms).

## License

See `LICENSE`. Free for an individual, including at work.

One expert adapts material from Apache-2.0 sources. `experts/Creative Director/NOTICE.md` carries the attribution, and a copy of the Apache License 2.0 ships at `licenses/Apache-2.0.txt`.
