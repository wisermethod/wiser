---
name: scene-render
type: tool
category: media
description: Renders a local three.js scene bundle at named scroll states and measures repeatability and the canvas-to-still handoff in pixels
version: 0.1.0
runs: local
local-only: launches the shared headless Chromium runtime against a loopback page and writes local PNGs
---

# scene-render

## Context

Use this tool to validate a scene bundle, capture a scroll-driven scene and its still, measure the noise floor across repeated captures, or compare the canvas to the still at the handoff. The tool measures and never judges. Renders use headless Chromium with SwiftShader at device scale factor 1. They do not measure rendering on a phone GPU. Measure scene weight where the scene is built into a site.

Classifier seam: none.

## The bundle

Pass the absolute path to a directory containing exactly four regular files.

| File | Contract |
|---|---|
| `scene.html` | A fragment with one top-level classed `[data-scene]` element. Its descendants include exactly one `<canvas data-scene-canvas aria-hidden="true">`, one `[data-scene-still]` picture and one `[data-scene-description]` with text. Omit `h1`, `script`, `link` and `style` elements. |
| `scene.css` | Scope stylesheet selectors to the scene class. The initial styles show the still. |
| `scene.js` | An ES module. Static imports, re-exports and literal dynamic imports may use `three` and `three/addons/…`. Omit `import.meta`, computed dynamic imports and string literals beginning with `http:`, `https:` or `//`. Set `data-scene-motion` only when the scene runs. |
| `record.json` | The producer's record. The tool checks for the file without reading it. |

## Quick Start

Run from this tool's directory. Use `check` to survey the pinned packages and shared Chromium. A plain survey installs nothing. Read `ready` and the individual statuses. A run that asks for consent can be retried with `--install` on the member's yes.

```bash
node scripts/scene-render.js help
node scripts/scene-render.js check
node scripts/scene-render.js validate --bundle /path/to/bundle
node scripts/scene-render.js render --bundle /path/to/bundle --output /path/to/new-captures
node scripts/scene-render.js handoff --bundle /path/to/bundle --output /path/to/new-handoff --progress 0.9
```

## Commands

Paths are absolute. Output directories and diff files must be new, outside the tool, with existing parent directories.

| Command | Flags and result |
|---|---|
| `help`, `--help`, `-h` | Print usage with nothing installed. |
| `check` | Report the installed version of each pinned direct package and whether shared Chromium launches. `--install` authorises installation followed by a survey. |
| `validate` | `--bundle <dir>`. Print the static report, including all detected violations. Invalid bundles exit 1 with the report on stderr. |
| `render` | `--bundle <dir> --output <new dir>`. Repeat `--viewport WxH` to choose sizes. `--states top,25,50,75,end` accepts those named endpoints and percentages from 0 to 100. `--runs N` defaults to 3. `--reduced-motion`, `--no-webgl` and `--no-javascript` may be combined to exercise the still. |
| `compare` | `--a <png> --b <png>`. Both PNGs must have the same dimensions. Optionally pass `--region x,y,w,h` in whole pixels and `--diff <new png>`. |
| `handoff` | `--bundle <dir> --output <new dir> --progress <0..1>` and optional repeated `--viewport WxH`. Capture the canvas and still separately at the requested progress. |

The default viewports for capture are `1440x900`, `390x844` and `390x664`. All commands that need packages accept `--install`. You'll only be asked once: your yes also covers anything else Wiser needs to download later, including after updates. See [Running a tool](../RUNNING.md).

## Output

- Capture writes the host's `index.html`, the PNG and JSON for each shot, and a report. The host loads the bundle stylesheet and module, maps imports to the installed three.js, and puts an empty 100vh after the fragment. Its linked files are served by the loopback harness during capture.
- Each render run uses a fresh browser, with a fresh page per state. The screenshot settles when two PNGs 300 ms apart are byte-identical, with a six-second budget. An unsettled shot keeps the last PNG and records `settled: false`.
- Progress is `clamp(-rect.top / (rect.height - innerHeight), 0, 1)`. When the root fits the viewport, progress is 1 at scroll 0. `top` scrolls to zero. Numeric states seek the nearest whole scroll pixel, and `end` seeks the first whole pixel that reaches 1.
- Each shot records observed scroll and progress, the scroll target, whether motion ran, the root, canvas and still rectangles, both layer opacities, and any page errors, console errors or refused other-origin requests.
- `shots.json` compares each subsequent run against run 1 for that viewport and state. Counts use the pixels whose centres fall inside run 1's root rectangle, clipped to the screenshot.
- `handoff.json` compares the canvas-only and still-only shots inside the still-only shot's still rectangle, rounded to the nearest whole pixels and clipped to the screenshot. A stylesheet isolates the layers. The report includes row counts for rows with more than 10 colour differences. Row coordinates refer to the full screenshot.
- Both reports and standalone `compare` return `exact`, `colour`, `aa` and `below`. Exact counts RGBA changes. Pixelmatch uses its default threshold with anti-aliasing excluded from the colour count. Classification uses the full screenshot so anti-alias detection can see neighbouring pixels across the region edge. A diff PNG marks colour changes red, anti-aliased changes yellow and below-cutoff changes blue. Pixels outside the region are transparent.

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
