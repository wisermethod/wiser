# Tools

Deterministic operations that skills and experts call; `standards/primitives.md` owns the type and the classifier seam every new typed file here, and any file whose seam changes, declares in its Context. Running one is `tools/RUNNING.md`; the contract is `standards/script-contract.md`.

## Finding an installed tool

A tool's page gives its command relative to the tool's own directory. The installed plugin's root is the folder that holds the `skills` directory of any installed Wiser skill this app shows a path for. Where no such path is in view, load one of the Wiser skills this app lists as installed and take the folder the app shows for it, before any search of the disk. Run the command the tool's page shows, from `<that root>/tools/<tool>/` as the working directory, with each path in that command that is relative to the tool directory made absolute under that same directory. Where the app runs commands in more than one place, the plugin is in the shell that can read the app's own plugin files, not on a connected computer. Look in that shell before saying a tool is missing, and pass work files by a path that shell can read. A search of the person's home folder that finds no plugin shows nothing, and a copy of the plugin that a search does find is not the installed plugin (the constitution, Precedence and routing). Which apps run in more than one place, and the path measured for each, is `tools/RUNNING.md`. Where no Wiser plugin is installed in this app, or this session cannot read it, the plugin's files a skill or a tool page names are reached by `tools/DELIVERY.md`. Where the set it delivers is the plugin's programs, the directory that page hands back is the plugin's root for the commands that follow, until the skill is done and the page removes it.

## Installing

Each tool's `runs:` key declares whether it also runs on Wiser's side; the rule is in `standards/primitives.md` Frontmatter. Where a tool runs both ways and the session has the plugin and a folder, the tool runs here, on the person's own files; the hosted command is for a session with neither.

A tool ships its manifest. A command listed below asks for nothing and downloads nothing, for the reason its row gives. `data`, `Content Harvester` and `keynote-render` do so by shipping one compiled file per tool holding their JavaScript packages (Content Harvester leaves `undici` external for a selected proxy), built from its own source by `tools/lib/build/` and checked against a fresh build with that builder's `--check`. `render` carries Mermaid's pinned browser file and `deck-export` carries reveal.js browser files, themes, fonts and notices; `tools/lib/build/copy-assets.mjs --check` verifies installed package bytes against the lockfile-integrity archive in npm’s cache, then recreates these copies and compares their bytes and recorded SHA-256 hashes. Before a release, `system/hooks/pre-commit` runs each carried-copy builder offline for its own staged outputs and inputs, including its package manifest and lockfiles. Render and deck-export each trigger their own copy check. Data, Content Harvester and keynote-render trigger the one-file check for their `dist/`, manifests, lockfiles, every `scripts/` file and shared source files in the builder-generated input graphs. Builder edits trigger the checks they affect. The hook includes rename sources, matches directory names case-insensitively and refuses a matching staged blob that differs from disk. `tools/lib/build/COPIES.md` lists the covered inputs and hook limits. Both still install the shared browser runtime when needed. Other tools install when a command first needs packages, as the rest of this section says.

Declared system dependencies still apply. Read each tool's `TOOL.md` for its commands.

| Tool needing no install | Reason |
|------------------------|--------|
| `data` | `dist/data.mjs` holds its packages. |
| `Contact Sheet` | Node built-ins cover it. |
| `Speech Preparation` | Node built-ins cover it; media commands check their declared system programs. |
| `Subagent Runner` | Python's standard library covers it; a run uses the caller-named vendor program. |
| `copy-check` | Node built-ins cover it. |
| `reference-check` | Node built-ins cover it. |
| `seo-data` | Node built-ins cover it. |
| `seo-page-analyzer` | Node built-ins cover it. |
| `site-crawl` | Node built-ins cover it. |
| `video-edit` | Node built-ins cover it; media commands check FFmpeg and their other declared system programs. |
| `Book Publisher` `init` | Project scaffolding needs no packages; the publishing commands can install them. |
| `Book Publisher` `check`, without `--config` or `--install` | Surveys system programs and package markers; `--install` or `WISER_ALLOW_INSTALL=1` authorises package repair. |
| `deck-export` `scaffold`, with or without `--template` | Starter runtime, plugins, themes and fonts are carried in `vendor/reveal.js/`; template scaffolding copies the caller's files. Neither needs a browser. |
| `deck-export` `pdf` and `png`, with a working browser runtime | reveal.js is carried; only an absent browser runtime or build follows the existing install path. |
| `render` `html`, `pdf`, `svg`, `mermaid` and `url`, with a working browser runtime | Mermaid's browser file is carried in `vendor/mermaid/`. None installs tool-local packages. An absent browser runtime or build follows its existing install path. |
| `render` `check`, without `--install` | Surveys and trial-launches an existing browser; `--install` or `WISER_ALLOW_INSTALL=1` authorises repair. |
| `word-document` `help` | Prints usage without loading or installing packages. |
| `tag-audit` `audit`, without a non-blank selected proxy | Node fetch covers it; only a non-blank selected `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY` or `http_proxy` needs `undici`. Each name is trimmed in that order; the first non-blank wins. `NO_PROXY` and `no_proxy` do not bypass this proxy. |
| `deck-export` `check`, without `--install` | Checks every carried reveal.js file and trial-launches an existing browser; `--install` or `WISER_ALLOW_INSTALL=1` authorises repair. |
| `Form`, except `ask` | Member commands need no development packages; `ask` can install Browser Control's browser runtime. |
| `keynote-render`, all commands including `--brand` | `dist/render.mjs` holds `yaml`; commands reaching Keynote still require the member’s Mac, osascript and Keynote. |
| `Content Harvester` `help`, `sample`, `validate`, `run --dry-run` | No package install or network request. |
| `Content Harvester` `run`, without a non-blank selected proxy | `dist/harvest.mjs` holds feed parsing and its JavaScript dependencies. Only a selected proxy needs external `undici`; trim `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY`, `http_proxy` in that order and take the first non-blank value, as sitemap does. |
| `knowledge-memory` wiki, databased and chunk commands | Python's standard library covers these commands; graph ingest and recall need the graph environment. |
| `knowledge-memory` `check`, without `--install` | Python's standard library surveys SQLite FTS5 and graph package presence; only `check --install` prepares the graph environment. |
| `sitemap` `diff`, and `fetch` except a proxied network fetch | Only `fetch` with no input files (`parsedArgs.files.length === 0`) and a non-blank `HTTPS_PROXY`, `https_proxy`, `HTTP_PROXY` or `http_proxy` needs `undici`. |

The plugin asks once per person; `--install` on that run is the answer, and later tools in every copy install without asking (`tools/RUNNING.md`). The refusal opens with a question written for the member; say it to them word for word, and use the details after it only to act on their answer or if they ask. For Form `ask`, say its `question` field word for word. A tool's own packages still land in its directory per copy, which must be writable. New shared Playwright installs land once per person in the runtime below; existing copy-local installs keep priority. The active browser runtime is that copy-local directory when its Playwright package.json version matches the shipped runtime lockfile, otherwise the person runtime with that same version. An incomplete or wrong-version copy-local tree is skipped and never altered. An install writes nothing this repository ships.

**Hosts an install reaches.** `registry.npmjs.org` for a Node tool; `storage.googleapis.com`, Google's Chrome for Testing storage, for the `chrome-headless-shell` build HyperFrames' installer fetches for `video-render`; `cdn.playwright.dev`, with `playwright.download.prss.microsoft.com` as fallback, for a Chromium build; `pypi.org` and `files.pythonhosted.org` for `Transcribe Audio` packages, `openaipublic.azureedge.net` for its transcription weights, and `download.pytorch.org` for its MIT English alignment weights (about 378 MB); `pypi.org` and `files.pythonhosted.org` for `Screen Capture` and `knowledge-memory` packages only. `github.com`, redirected to `release-assets.githubusercontent.com`, for Build Brand's pinned font pack and the single font files published beside it on the same release. At run time a deck or a diagram may name `cdn.jsdelivr.net` or `cdnjs.cloudflare.com` for its own assets.

`Chatterbox` reaches `pypi.org` and `files.pythonhosted.org` for its pinned packages, and `huggingface.co` with Hub storage redirects at `cas-bridge.xethub.hf.co`, `cdn-lfs.huggingface.co` or `cdn-lfs-us-1.hf.co` for its voice weights. Only its selected route's `install` opens these downloads, after a fresh supported machine check, explicit route choice and plugin install consent. Help, check, trial and synthesis never download.

## Everything a tool writes, and where

The one list; a tool's pages point here.

| What | Where | Which tools |
|------|-------|-------------|
| Build Brand's font pack | `skills/Build Brand/parts/fonts/`; download in an OS-temporary directory removed at the end, staging inside `fonts/` removed at the end | `skills/Build Brand/scripts/fonts.mjs` |
| Plugin consent markers | `.wiser-consent` in the platform user-config directory (`gateway/SETUP.md`), mode 0600 in a directory created 0700 where absent, plus the matching copy marker at the plugin root | every tool that installs |
| Node packages | `node_modules/` in the tool's directory | the 14 tools whose `package.json` declares a dependency, including `word-document` and Form (development tests only for Form) |
| Content Harvester’s proxy-only install manifests and packages before copying `undici` into the tool | one `wiser-harvester-proxy-*` directory in system temporary storage, removed on ordinary success or failure | `Content Harvester` when compiled parsing or a valid installed parser needs only `undici` |
| npm's cache and logs | npm's configured cache, `~/.npm` by default, outside this plugin | the same 13, and the shared browser runtime |
| Python packages | `.venv/` in the tool's directory; pip's cache is switched off | `Screen Capture`, `Transcribe Audio`, `knowledge-memory` graph commands |
| Chatterbox's pinned Python environment, about 1.3 GiB | `Chatterbox/.venv/`, native CPython 3.11, including `chatterbox-tts` 0.1.7, `resemble-perth` 1.0.1 and torch/torchaudio 2.6.0, with the complete resolution in `requirements.lock`; pip cache is off and installer temporary files stay in `.venv/cache/`. An environment whose interpreter is unusable is retained under `Chatterbox/.venv-recovery/<id>/` before its replacement is created, never deleted automatically. | `Chatterbox` `install` |
| Chatterbox voice weights, about 3.0 GiB (3,191,966,992 bytes) | `chatterbox-0.1.7-5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18/` under the person-scoped `models/` base below, or under absolute `--model-cache`; all Hugging Face caches are inside that versioned folder. Hub resumes incomplete downloads; invalid completed files are fetched again with consent, never used. The whole route's disk check includes a separate 0.4 GiB caller alignment budget and an estimated 2.0 GiB install reserve. | `Chatterbox` `install` |
| Chatterbox WAV and synthesis/trial record, with runtime/JIT caches during generation | Caller-named absolute `--output` and `OUTPUT.wav.json`; a `chatterbox-runtime-*` temporary directory beside that output holds staged WAV and runtime caches, removed after success/failure. An install's local model probe uses an `install-probe-*` directory inside `.venv/`. A kill can leave temporary files or an incomplete output pair. No take registry or route setting is written. | `Chatterbox` `trial`, `synthesize`, and the `install` probe |
| Alignment engine packages, only when `align` needs them | `Transcribe Audio/.venv/`, CPython 3.9–3.13 with torch 2.8.0 and torchaudio 2.8.0 from `requirements-align.txt`; pip's cache is off. Transcription keeps its own existing requirements. | `Transcribe Audio` `align` |
| Decoded frames, redaction candidates and publish sibling | one directory in the platform's temporary directory, `wiser-screen-capture-<random>`, removed at the end of the run and after a failure; a `.wiser-screen-capture-*` sibling beside `--output`, removed once the output has its name and after a failure; either can be left by a kill | `Screen Capture` |
| HyperFrames' pinned `chrome-headless-shell` 152.0.7977.30, about 200 MB on disk | once, into HyperFrames' own cache, `~/.cache/hyperframes/chrome/`, by HyperFrames' installer, `browser ensure`, under the plugin's consent | `video-render` |
| HyperFrames' own settings, its default telemetry switch and a random install id, and its install record | `~/.hyperframes/config.json` and `~/.hyperframes/install-state.json`, written once by HyperFrames' installer when it installs the Chrome; a render never touches them, since each runs HyperFrames with a home of its own, and none sends telemetry | `video-render` |
| A run's working files: the project's copy, HyperFrames' home for that run, its PNG frames, the bridge script and the browser wrapper; the Chrome trial launch's profile | one directory in the platform's temporary directory, `wiser-video-render-<random>`, `wiser-video-frames-<random>` or `wiser-video-encode-<random>`, and `wiser-video-probe-<random>` for the trial launch, each removed at the end of the run and after a failure; a kill can leave one | `video-render` |
| An MP4 before its checks pass | a `.wiser-video-render-<random>.mp4` sibling beside `--output`, renamed to `--output` once every check passes and removed after a failure; a kill can leave it | `video-render` |
| A run's working files, its audio decoded and prepared, the joined picture and an Opus probe; and an MP4 before its checks pass | one directory in the platform's temporary directory, `wiser-video-edit-<random>`, removed at the end of the run and after a failure; a `.wiser-video-edit-<random>.mp4` sibling beside `--output`, renamed to `--output` once every check passes and removed after a failure; a kill can leave either | `video-edit` `mux`, `loudness` and `finish` |
| Silent conform bundle and decoded analysis/picture scratch | A unique `.wiser-video-conform-<random>` sibling beside caller-named new `--output` holds `segment.mp4`, `receipt.json`, `complete.json`, and analysis-only `reference.f64le`, `vendor.f64le`, `source.yuv`, `selected.yuv`. Scratch is removed before publication; the directory is renamed only after all identity, clock, pixel and completion checks. Ordinary failure removes only this run’s staging; a kill may leave incomplete staging. No earlier destination or abandoned staging is overwritten or removed. Parent directories must already exist. | `video-edit` `conform`; installs nothing |
| Offline synthetic conform fixtures, stand-in executables, private mutants and test outputs | `wiser-conform-test-<random>` directories in system temporary storage, removed after ordinary success/failure; a kill may leave one. Existing video-edit suites retain their own temporary directories. | `video-edit` `npm test` |
| Exact decoded PNG evidence, manifest and completion marker; independent RGB scratch | A unique `.wiser-video-exact-<random>` sibling beside the caller's fresh `--output` directory holds `image_<unique-index>_frame_<ordinal>.png`, `manifest.json`, `complete.json` and analysis-only `reference.rgb`. Scratch is removed before checked directory publication over this run's exclusively created empty `--output` reservation. Ordinary failure removes only its own staging/reservation; a kill may leave staging or an incomplete empty destination. Existing destinations and abandoned staging are never reused, overwritten or removed. Parent directories must exist. | `video-edit` `exact-frames`; installs nothing |
| Silent composite bundle and construction/independent readback planar scratch | A unique `.wiser-video-composite-<random>` sibling beside the caller's fresh `--output` directory holds `segment.mp4`, `receipt.json`, `complete.json`, and analysis-only `base.yuv`, `inset.yuv`, `composite.yuv`, `verify-base.yuv`, `verify-inset.yuv`, `verify-output.yuv`. Scratch is removed before checked directory publication over this run's exclusively created empty `--output` reservation. Ordinary failure removes only its own staging/reservation; a kill may leave staging or an incomplete empty destination. No earlier destination or abandoned staging is overwritten or removed. Parent directories must exist. | `video-edit` `composite`; installs nothing |
| Silent full-frame alpha composite bundle and streaming FIFO | The dependency check creates and immediately removes a probe FIFO in a fresh `.wiser-video-alpha-mkfifo-<random>` directory under the OS temporary directory. A unique `.wiser-video-composite-alpha-<random>` sibling beside the caller's fresh `--output` directory holds the FIFO while running, `segment.mp4`, `receipt.json` and `complete.json`; no decoded samples are stored on disk. The FIFO is removed after encoding, before checked directory publication over this run's exclusively created empty `--output` reservation. Ordinary failure removes only its own staging/reservation; a kill can leave the staging sibling, which is never the bundle, even when it holds a completion marker that matches its files; only `--output` after the success JSON is the bundle. A kill may also leave an incomplete empty destination. No earlier destination or abandoned staging is overwritten or removed. Parent directories must exist. | `video-edit` `composite-alpha`; installs nothing |
| Offline numbered/colour-patterned evidence and compositor fixtures, private mutants, stand-in executables and outputs | `wiser-video-evidence-test-<random>` directories in system temporary storage, removed after ordinary success/failure; a kill may leave one. Includes conform/composite/exact-frames and unchanged mux/loudness/finish integration artifacts. | `video-edit` `npm test` |
| Offline full-frame alpha fixtures, independent arithmetic oracle, private mutants, stand-in executables and outputs | `wiser-video-alpha-test-<random>` directories in system temporary storage, removed after ordinary success/failure; a kill may leave one. | `video-edit` `npm test` |
| Speech preparation evidence, route text, words, character timings, PCM WAV and optional PCM descriptor | Only caller-named new absolute `--output`, optional `--route-text`, `--words` and `--descriptor` files outside the tool; no temporary or recovery paths are created. A failed or interrupted write may retain incomplete new files; choose fresh paths after inspecting them. | `Speech Preparation` `text`, `character-timings`, `pcm`; installs nothing |
| Upload derivative bundle and checked receipt, with decoded analysis scratch | A `.wiser-speech-upload-<random>` sibling beside the caller's new absolute `--output` directory holds `padded.wav`, `upload.mp3` or `upload.wav`, `receipt.json`, `complete.json`, and analysis-only `decoded.s16le` and `reference.s16le`. Scratch is removed before publication; the directory is renamed to `--output` only after all checks and the completion marker pass. Ordinary failure removes only this run's staging and publishes nothing; a kill can leave staging. No earlier bundle or abandoned staging is overwritten or removed. | `Speech Preparation` `upload`; installs nothing |
| Speech Preparation's offline test copies, synthetic fixtures, private mutants, stand-in executables and test outputs | `wiser-speech-tests-<random>` and `wiser-upload-test-<random>` directories in the system temporary directory, removed on ordinary exit/failure; a kill can leave them. The test runner copies scripts, tests, fixture and package metadata there so the existing tests remain unchanged and write only temporary work. | `Speech Preparation` `npm test` |
| A render cache: each entry's MP4 and its record | the caller-named `--cache` directory, each entry written as `.wiser-video-cache-<random>` and renamed once complete | `video-render` |
| Playwright and its Chromium build | packages in the active browser runtime (existing `tools/lib/browser-runtime/` first, otherwise the person-scoped runtime below), and the browser in Playwright's cache (`PLAYWRIGHT_BROWSERS_PATH` if set to a path; inside the active runtime's `node_modules/` if set to `0`; otherwise `~/Library/Caches/ms-playwright` on macOS, `~/.cache/ms-playwright` on Linux, `%LOCALAPPDATA%\ms-playwright` on Windows); an absent build first tries the newest complete build of the same artifact already in that browsers directory, then the authorised download if its trial fails; an install in the same run leaves that found build in place | the four browser tools |
| Person-scoped browser runtime | `runtimes/browser-<key>/` under the platform user-config directory (`gateway/SETUP.md`), key = first 16 hex characters of the shipped runtime lockfile SHA-256; created parent directories and runtime mode 0700. Build in a `browser-<key>.tmp-<random>` sibling, removed on success, failure and handled interruption; a hard kill can leave it. Before installation, remove only this key's temporary siblings older than one hour. An incomplete final tree is removed and publication retried once. Concurrent installs keep the first complete tree | the four browser tools |
| Compatibility shims, compiled on a Linux host missing an X library | `node_modules/.wiser-lib` inside the active browser runtime; Linux only, untested there | the four browser tools |
| Person-scoped model weights (speech and Local Graph embeddings). Not work product. Not a secret. | `models/` under the platform user-config directory `gateway/SETUP.md` names (macOS `~/Library/Application Support/wiser/models/`). Transcribe Audio accepts an explicit absolute `--model-cache` and refuses the connector key file; its `--install` consent permits speech-weight downloads. A knowledge-set recipe names a basename inside models/. knowledge-memory reads files already there and never downloads them; missing graph weights stop as `missing-weights`, including with `--install`. Graph ingest on a `retrieval: embedding` recipe reads that folder too, for the tokenizer it cuts the corpus into passages with, and carries the same `missing-weights` stop on the same check, so a set whose weights are absent stops at ingest rather than at its first question. | `Transcribe Audio`, `knowledge-memory` graph embedding recall and graph ingest on `retrieval: embedding` |
| Book project scaffold | Caller-named absolute `--output`: `chapters/` with `01-first-chapter.md`, `assets/`, `book-config.yaml` and `AGENTS.md`; existing project paths are refused | `Book Publisher` `init`; installs nothing |
| Book build intermediates and logs | `temp/` beside the print outputs, including `first-pass/` for two-pass indexing; EPUB builds also use `temp/` beside their outputs. Retained by default and after failure; `--cleanup` removes them after success. An explicit `source.merged` is written or reused at its config-named path outside the tool | `Book Publisher` `build` |
| The deliverable | exactly the path the caller passes | every tool that writes one |
| Staged PDF before publication | a `.wiser-render-pdf-*` directory beside the caller's `--output`, removed after publication or a handled failure. A kill can leave it. | `render` `pdf` |
| A new `.docx` document or review copy | exactly the caller's fresh absolute `--output` outside the tool. Only `create` can create missing parent directories. | `word-document` writing commands |
| Staged DOCX before publication | a `.wiser-word-document-*` directory beside the caller's `--output`, removed after publication or a handled failure. A kill can leave it. | `word-document` writing commands |
| English alignment weights, separate from transcription weights | `alignment-models/` under the person-scoped model base above, or under absolute `--model-cache`; the bundle supplies the filename. About 378 MB for `WAV2VEC2_ASR_BASE_960H`, MIT, from download.pytorch.org, under existing install consent. An authorized repair retains an unusable file as `.incomplete-<id>` in that folder; the native downloader's temporary file can remain after a kill. | `Transcribe Audio` `align` |
| Alignment JSON before publication | a `.wiser-align-<random>` sibling beside the caller's new `--output` file; removed after success, an existing-output refusal or a failure before its bytes are written; retained for recovery if publication fails after its bytes are written, including a failed sync or close. A kill can leave it. | `Transcribe Audio` `align` |
| A browser profile with live sign-ins, and a trace archive with cookies in it | exactly the `--profile` and `trace stop --output` paths | `Browser Control` |
| A browser profile and Browser Control's host error log for one form | one directory in the platform's temporary directory, `wiser-form-ask-<random>`, removed at the end, after failure and on SIGINT, SIGTERM or SIGHUP | `Form` `ask`, through `Browser Control` |
| A session token | `~/.wiser/browser-control/<port>.token`, outside this plugin; left behind by a kill | `Browser Control` |
| An image written back onto its input | the `--base` path, only with `--confirm` | `image compose` |
| A dated copy of a deck before an in-place edit | `--archive-dir`, or `zArchive/` beside the deck | `keynote-render` |
| A harvest bundle | the `output.directory` inside the request file, absent `--output` | `Content Harvester` |
| A knowledge store: databased SQLite or one native graph `graph.lbdb` file per dataset, at caller-named `--store` | exactly the path the caller passes as `--store`, by convention `memory/knowledge/store/` in the owning root; wiki writes no store | `knowledge-memory` |
| A classifier trial's per-run state: a trial gateway home per run, whose key file is a symbolic link to the person's key file or three empty lines, a copied synthetic root, an empty secrets directory, and a tree exported from a commit | one directory in the platform's temporary directory, `wiser-classifier-trial-<random>`, removed at the end of the run and after a stop unless `--keep-temp` | `tools/lib/classifier/trial.mjs` `run` |
| A classifier trial's records: spec, plan, runs, blind packets, scores, verdict, safety record | the caller-named `--work` directory in the owning root; a ceiling file at the caller-named `--ceiling-file` | `tools/lib/classifier/trial.mjs` |
| A knowledge set's own records: corpus, wiki or extraction, review items, reports | inside the set directory the caller passes as `--set`, at `corpus/`, `wiki/`, `extraction/`, `review/`, and `reports/` as the backend uses them | `knowledge-memory` |
| A delegate's run record: the prompt, the vendor's two output streams, the parsed report, and `status.json` (`started` with the vendor's process and group ids, then the final state) | one folder under the caller-named `--runs`, which may not sit inside this plugin; a refusal before the vendor starts writes none | `Subagent Runner` |

`copy-check` writes nothing and installs nothing: Node built-ins cover it, and every command prints one JSON object.

The gateway's writes are listed in `gateway/AGENTS.md`, Everything the gateway writes, and where.

<!-- generated:index -->

### Automation

| Tool | Description |
|------|-------------|
| `Browser Control/TOOL.md` | Drives a persistent Chromium session to read, navigate, and act on pages that need a real browser, answering every command with the page state that followed |
| `Form/TOOL.md` | Check and fill Wiser forms and draw their questions in a page that returns answers to the chat |
| `Subagent Runner/TOOL.md` | Run one builder or reviewer through a vendor command-line tool named by flags, or survey the boundary that run would use |

### Data

| Tool | Description |
|------|-------------|
| `data/TOOL.md` | Parses, describes, aggregates, joins, and charts a CSV, JSON, or TSV file, and computes a percentage, difference, or rate from two numeric fields of a JSON object |

### Documents

| Tool | Description |
|------|-------------|
| `Book Publisher/TOOL.md` | Builds a typeset print interior, a structurally checked PDF/X variant, and an EPUB from ordered Markdown chapters and a YAML config |
| `copy-check/TOOL.md` | Count and match page copy against a ledger, a fact map, patterns, and a corpus, and return one JSON object |
| `deck-export/TOOL.md` | Writes a new reveal.js deck project on disk, from a brand template or as a self-contained starter, and renders a finished deck to a PDF or to one PNG per slide |
| `keynote-render/TOOL.md` | Builds and edits native Keynote decks from JSON or markdown SSOT, with zArchive safety before every in-place mutation |
| `word-document/TOOL.md` | Creates Word documents, lists revisions and comments, and writes fresh copies with tracked edits, approved revision decisions or comments |

### Knowledge

| Tool | Description |
|------|-------------|
| `knowledge-memory/TOOL.md` | Lints local knowledge wikis, builds and queries a dataset-scoped databased store (SQLite FTS5), and ingests and recalls a local LadybugDB graph, all from session-extracted knowledge with located provenance |

### Marketing

| Tool | Description |
|------|-------------|
| `tag-audit/TOOL.md` | One JSON report of which analytics and behavior tags a live page serves, with each tag's id where the served HTML exposes it; a `--url` that points at a loopback, private-range, link-local, or cloud-metadata address is refused by name before any fetch, the same screen `sitemap` `fetch` applies |

### Media

| Tool | Description |
|------|-------------|
| `Chatterbox/TOOL.md` | Synthesize local English speech from supplied text and a reference recording, with a sample layout and timed route trial |
| `Contact Sheet/TOOL.md` | Write one self-contained HTML page of numbered options to pick from or whole brand boards, from local assets and licensed fonts |
| `icon-set/TOOL.md` | Searches two pinned open-source sets, Phosphor 2.1.1 (MIT) and Health Icons 2.0.0 (CC0 icons, MIT package), and writes one icon recoloured at the caller's size as an SVG file or a fragment to place inside a drawing |
| `image/TOOL.md` | Applies local edits to an existing image or composites an overlay over a base image, and writes the result as a PNG, JPEG, or WEBP |
| `render/TOOL.md` | Renders local HTML to a PDF with CSS page geometry or to a PNG or JPEG, renders an SVG or Mermaid diagram to a PNG, and captures a PNG of a public web page after screening its address |
| `scene-render/TOOL.md` | Renders and measures one three.js scene bundle: validates it, renders it at set sizes, states and modes headless, compares renders by pixel, previews host clearance, and measures runtime fallback and the still handoff |
| `Screen Capture/TOOL.md` | Captures and drives a macOS app window, redacts PNG stills and recordings, and checks every written frame for email-shaped text and declared terms |
| `Speech Preparation/TOOL.md` | Prepare marked speech text, original-spelling character timings, a verified signed 16-bit PCM sample clock and byte-bounded upload derivatives |
| `Transcribe Audio/TOOL.md` | Transcribes an audio file or aligns known English words to its sample clock on this machine |
| `video-render/TOOL.md` | Renders one local HTML page whose motion answers the tool's seek to a picture-only MP4, a PNG sequence, or stills at named times, the same frames on every run at a set worker count, under one pinned HyperFrames, with a cache keyed over every input |
| `video-edit/TOOL.md` | Edits existing video with FFmpeg, including audio-correlated silent conform, exact decoded frame evidence, timed silent video composition, full-frame transparent composition, trim, resize, speed, text, audio removal, concatenation, sampled frames, GIF, narration mux, loudness and the final joined encode |

### Research

| Tool | Description |
|------|-------------|
| `Content Harvester/TOOL.md` | Turns one harvest request into a timeboxed, deduplicated, ranked bundle of source candidates with a record of what was rejected and what failed |

### SEO

| Tool | Description |
|------|-------------|
| `seo-data/TOOL.md` | Consolidates Search Console and Analytics results for one site and date range into one audit dataset, and turns Search Console query rows into a keyword report of top performers, opportunities, trends, cannibalization, and target-keyword standings |
| `seo-page-analyzer/TOOL.md` | Reports one page's on-page SEO elements from caller-supplied HTML, each element with its measurements and the checks it failed |
| `site-crawl/TOOL.md` | One JSON inventory of the URLs a bounded polite crawl can reach from one start URL |
| `sitemap/TOOL.md` | One deterministic snapshot of the URLs a site publishes in its sitemaps, and one JSON report of what changed between two snapshots of the same site |

### System

| Tool | Description |
|------|-------------|
| `reference-check/TOOL.md` | Return a JSON scan of path-shaped and family-name references under --root, or take and restore an approved structural snapshot |

<!-- /generated:index -->

## Structural recovery writes

| Tool command | Writes |
|--------------|--------|
| `reference-check` snapshot `take` | Caller-named disjoint snapshot directory, manifest and eligible copies, outside the tool; `reference-check/snapshot.md` |
| `reference-check` snapshot `restore` | Approved paths under the caller-named target only; same contract |

`reference-check scan`, snapshot `verify`, snapshot `g3` and help write nothing and install nothing.
