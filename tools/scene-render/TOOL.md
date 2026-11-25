---
name: scene-render
type: tool
category: media
description: Renders a local three.js scene bundle at named scroll states and measures repeatability and the canvas-to-still handoff in pixels
version: 0.2.0
runs: local
local-only: launches the shared headless Chromium runtime against a loopback page and writes local PNGs
---

# scene-render

## Context

Use this tool to validate a scene bundle, capture a scroll-driven scene and its still, measure the noise floor across repeated captures, compare the canvas to the still at the handoff, preview clearance on a host page, or measure runtime fallback and scrolling. The tool measures and never judges. Renders use headless Chromium with SwiftShader at device scale factor 1. They do not measure rendering on a phone GPU. Measure scene weight where the scene is built into a site.

Classifier seam: none.

## The bundle

Pass the absolute path to a directory containing exactly four regular files.

| File | Contract |
|---|---|
| `scene.html` | One top-level `[data-scene]` element whose first class token is the scene class. The root starts without `data-scene-motion`. Its descendants include exactly one `<canvas data-scene-canvas aria-hidden="true">`, one `[data-scene-still]` and one `[data-scene-description]` containing text. |
| `scene.css` | Scope every selector to the scene class and show the still by default. |
| `scene.js` | An ES module that sets `data-scene-motion` when the scene runs. |
| `record.json` | The producer's record. |

## Static validation

`validate` checks the bundle directory entries and regular file types. It reads only `scene.html`, `scene.css` and `scene.js` as UTF-8 and checks the presence and file type of `record.json`. A script written to evade these static checks can defeat them.

- HTML is parsed with scripting enabled and with scripting disabled. Validation checks parse errors, the root and descendant requirements above, and forbids `h1`, `script`, `link`, `style`, `noscript`, `iframe`, `object`, `embed`, `frame`, `frameset`, `base`, `meta` and `template`. It forbids `on…` attributes, `srcdoc` and any attribute value starting with the `javascript:` scheme after URL whitespace normalization.
- CSS is parsed as a stylesheet. Every style selector must stay within the first class on the root. The supported at-rules are `@media`, `@supports`, `@container`, `@layer`, `@starting-style`, `@keyframes` and `@scope (.<scene class>)`. Keyframe steps use their own selectors. A rule selecting `[data-scene-still]` or a class on the still may set `opacity: 0`, `visibility: hidden` or `display: none` only when the selector requires `[data-scene-motion]`.
- JavaScript is parsed as an ES module. Imports and re-exports with a module specifier must name `three` or a file under `three/addons/` without traversal segments or query, fragment, percent or backslash characters. Dynamic imports accept quoted strings and template literals without expressions. Validation refuses `import.meta`, computed imports, `document.createElement('script')`, `new Function`, calls to `Function` or `eval`, and string arguments to `setTimeout` or `setInterval`. It also refuses strings, template literal prefixes and chains joined with `+` from string literals that start with `http:`, `https:` or `//`.

## Quick Start

Run from this tool's directory. Use `check` to survey the pinned packages and shared Chromium. A plain survey installs nothing. Read `ready` and the individual statuses. A run that asks for consent can be retried with `--install` on the member's yes.

```bash
node scripts/scene-render.js help
node scripts/scene-render.js check
node scripts/scene-render.js validate --bundle /path/to/bundle
node scripts/scene-render.js render --bundle /path/to/bundle --output /path/to/new-captures
node scripts/scene-render.js checks --bundle /path/to/bundle --host /path/to/host.html --output /path/to/new-checks
node scripts/scene-render.js handoff --bundle /path/to/bundle --output /path/to/new-handoff --progress 0.9
```

## Commands

Paths are absolute. Output directories and diff files must be new, outside the tool, with existing parent directories.

| Command | Flags and result |
|---|---|
| `help`, `--help`, `-h` | Print usage with nothing installed. |
| `check` | Report the installed version of each pinned direct package and whether shared Chromium launches. `--install` authorises installation followed by a survey. |
| `validate` | `--bundle <dir>`. Print the static report, including all detected violations. Invalid bundles exit 1 with the report on stderr. |
| `render` | `--bundle <dir> --output <new dir>`. Repeat `--viewport WxH` to choose sizes. `--states top,25,50,75,end` accepts those named endpoints and percentages from 0 to 100. `--runs N` defaults to 3. `--reduced-motion`, `--no-webgl` and `--no-javascript` may be combined to exercise the still. Use `--host <absolute .html file>` for a placement preview. |
| `checks` | `--bundle <dir> --output <new dir>` with optional `--host <absolute .html file>` and repeated `--viewport WxH`. Report runtime measurements at each viewport in `checks.json`. |
| `compare` | `--a <png> --b <png>`. Both PNGs must have the same dimensions. Optionally pass `--region x,y,w,h` in whole pixels and `--diff <new png>`. |
| `handoff` | `--bundle <dir> --output <new dir> --progress <0..1>` and optional repeated `--viewport WxH`. Capture the canvas and still separately at the requested progress. |

The default viewports for capture are `1440x900`, `390x844` and `390x664`. All commands that need packages accept `--install`. You'll only be asked once: your yes also covers anything else Wiser needs to download later, including after updates. See [Running a tool](../RUNNING.md).

## Host page

`render` and `checks` accept a local HTML file with exactly one `<div data-scene-slot></div>`. The harness replaces that element with the fragment and adds the installed three.js import map, bundle stylesheet and bundle module to the head. Include surrounding copy, actions and their styles in the HTML. The loopback harness serves the composed page, the bundle stylesheet and module, and three.js assets. With no host supplied, it creates a minimal page with an empty 100vh spacer after the fragment.

Use `data-scene-keep-clear` on host elements such as headings and actions. Each shot records their viewport rectangles in `keepClearRects` and whether any of them intersects `rootRect` with positive area in `overlapsKeepClear`.

## Output

- Capture writes the composed `index.html`, a PNG and JSON for each shot, and a report.
- Each render run uses a fresh browser, with a fresh page per state. Inside a six-second budget, a shot settles after two byte-identical PNGs taken at least 300 ms apart with `data-scene-motion` present. In still modes, both captures require the attribute to be absent and the still's computed opacity to be 1. An unsettled shot keeps its last PNG and reports `settled: false` with `settledReason`.
- Progress is `clamp(-rect.top / (rect.height - innerHeight), 0, 1)`. When the root fits the viewport, progress is 1 at scroll 0. `top` scrolls to zero. Numeric states seek the nearest whole scroll pixel, and `end` seeks the first whole pixel that reaches 1.
- Each shot records observed scroll and progress, the scroll target, whether motion ran, the root, canvas and still rectangles, both layer opacities, and any page errors, console errors or refused other-origin requests.
- `shots.json` compares each subsequent run against run 1 for that viewport and state. Counts use the pixels whose centres fall inside run 1's root rectangle, clipped to the screenshot.
- `handoff.json` compares the canvas-only and still-only shots inside the still-only shot's still rectangle, rounded to the nearest whole pixels and clipped to the screenshot. Inline important styles isolate the layers, restore visibility through the shown layer’s ancestors and disable animation and transitions in the scene. The shown layer uses its computed display, with the motion-absent state supplying the still display when motion hides it. A comparison rectangle with zero area is an error. The report includes row counts for rows with more than 10 colour differences. Row coordinates refer to the full screenshot.
- Both reports and standalone `compare` return `exact`, `colour`, `aa` and `below`. Exact counts RGBA changes. Pixelmatch uses its default threshold with anti-aliasing excluded from the colour count. Classification uses the full screenshot so anti-alias detection can see neighbouring pixels across the region edge. A diff PNG marks colour changes red, anti-aliased changes yellow and below-cutoff changes blue. Pixels outside the region are transparent.

## Runtime measurements

`checks` writes the composed `index.html` and `checks.json`. Each viewport check starts from a fresh page in normal motion mode. Each result records whether the page settled before the measurement.

- `contextLoss` goes to progress 0.5 and calls `WEBGL_lose_context.loseContext()` on the scene canvas. It reports whether the event was dispatched, unavailable or timed out, then the motion marker, still opacity and page errors.
- `motionPreferenceChange` goes to progress 0.5 and switches the browser's preference to reduced motion. It records the document scroll height before and after the switch, the motion marker and the still opacity.
- `keyboardPageStep` focuses the body at scroll zero, presses PageDown once and records the resulting scene progress and scroll position.
- `layoutShift` sums the values of buffered `layout-shift` entries from navigation to settle that have at least one source inside the scene root.

## Script Contract

The [Script Contract](../../system/templates/Script%20Contract.md) governs the entry script. See [NOTICE.md](NOTICE.md) for the pinned packages.

## Troubleshooting

| Result | Next step |
|---|---|
| `ready: false` from `check` | Read the package versions and Chromium remediation in the result. |
| Invalid bundle | Read the JSON violations on stderr and fix the named file or rule. |
| A still-mode shot shows motion or an empty page | Inspect its layer opacities and diagnostics, then fix the scene's fallback. |
| A capture stopped partway | Inspect the files written to that output directory. Use a fresh destination on retry. |

## Success

- Help runs on a fresh copy and a usage error names the refused flag or path.
- A valid bundle yields screenshots and per-shot diagnostics at each requested viewport and state.
- Repeat runs, handoff and standalone compare use the same pixel counts.
