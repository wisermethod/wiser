---
name: scene-render
type: tool
category: media
description: Renders a local three.js scene bundle at named scroll states and measures repeatability and the canvas-to-still handoff in pixels
version: 0.3.3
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
- CSS is parsed as a stylesheet. Every style selector must stay within the first class on the root. The supported at-rules are `@media`, `@supports`, `@container`, `@layer`, `@starting-style`, `@keyframes` and `@scope (.<scene class>)` with an optional `to (…)` limit. Keyframe steps use their own selectors. A selector targeting the still element's own box may use a literal opacity below 0.01, `visibility: hidden`, `visibility: collapse`, `content-visibility: hidden` or `display: none` only when it requires `[data-scene-motion]`. The still's pseudo-elements are exempt.
- JavaScript is parsed as an ES module. Imports and re-exports with a module specifier must name `three` or a file under `three/addons/` without traversal segments or query, fragment, percent or backslash characters. Dynamic imports accept quoted strings and template literals without expressions. Validation refuses `import.meta`, computed imports, calls to `Function` and `eval` (including indirect and member calls), and member calls to `constructor`, `setTimeout` or `setInterval`. Direct timer calls can take a callback. Literal strings and concatenations of string literals are refused as timer arguments. A call to a member named `createElement` requires a quoted literal element name other than `script`. Validation also refuses strings, template literal prefixes and chains joined with `+` from string literals that start with `http:`, `https:` or `//`.
- Copy slots are optional. Validation refuses a second `[data-scene-copy]`, a non-`div` slot, any slot children other than whitespace text, a slot outside the root, and a slot on or within the canvas, still or description. It refuses stylesheet selectors whose subject is inside `[data-scene-copy]`, and selector literals in the module that follow `[data-scene-copy]` with a descendant, child or sibling combinator and another compound.

DOM writes, addresses assembled at runtime, `atob` and other deliberate evasion are outside static validation. The review gates judge those cases. Runtime measurements depend on the page's reported state and the frames sampled. A motion marker can precede the first pose, and two identical crops establish stability only for those two captures. A script written to evade the measurements can falsify that evidence.

For a bundle with a copy slot, validation refuses a stylesheet selector whose subject uses a type, universal or attribute selector without a class selector, ID selector or attribute carried by an element in `scene.html`. The attribute selectors `[class]` and `[id]` do not qualify the subject on their own. Validation checks each nested subject in `:is()`, `:where()`, `:not()`, `:has()` and the selector lists after `of` in `:nth-child()` and `:nth-last-child()`. In those bundles the module check folds string literals, template literals with foldable string expressions, literal arrays of strings joined with `.join()` and a string literal separator, string literals concatenated with `.concat()` and string literal arguments, and `+` chains of those forms.

A class shared by the page copy and scene stays outside static validation. Judge whether the copy slot and canvas share the same pinned box on the renders and at the Audit.

A script that reaches the copy's nodes by means other than those selector literals is outside static validation and goes to the review gates. Selectors built through a variable are outside static validation.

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
| `handoff` | `--bundle <dir> --output <new dir> --progress <0..1>`, an optional `--host <html>`, and optional repeated `--viewport WxH`. Capture the canvas and still separately at the requested progress. |

The default viewports for capture are `1440x900`, `390x844` and `390x664`. All commands that need packages accept `--install`. You'll only be asked once: your yes also covers anything else Wiser needs to download later, including after updates. See [Running a tool](../RUNNING.md).

## Host page

`render`, `checks` and `handoff` accept a local HTML file with exactly one `<div data-scene-slot></div>` in the same place with scripting enabled and disabled. Slots in template contents count toward the limit. The insertion slot must be outside a template. The harness replaces that element with the fragment and adds the installed three.js import map, bundle stylesheet and bundle module to the head. Include surrounding copy, actions and their styles in the HTML. The loopback harness serves the composed page, the bundle stylesheet and module, and three.js assets. With no host supplied, it creates a minimal page with an empty 100vh spacer after the fragment.

The host insertion slot may contain the page's copy and actions. When the bundle has `[data-scene-copy]`, the harness moves the host slot's children there in order, preserving the page's markup. Comments and whitespace move with the other children. A host slot containing an element or non-whitespace text requires a bundle copy slot and fails with a usage error when the bundle has none.

Use `data-scene-keep-clear` on host elements such as headings and actions. For those outside the scene root, each shot records their viewport rectangles in `keepClearRects` and whether any of them intersects the root or the viewport-aligned bounding rectangle of the visible canvas or still with positive area in `overlapsKeepClear`. Transforms affect these rectangles. They measure geometry and can include clipped or occluded areas.

## Output

- Capture writes the composed `index.html`, a PNG and JSON for each shot, and a report.
- Each render run uses a fresh browser, with a fresh page per state. Inside a six-second budget, a normal shot settles after two animation-frame ticks following `data-scene-motion` and two consecutive screenshots whose root crops match byte for byte. The comparison uses the decoded pixels inside the root rectangle clipped to the viewport. The saved PNG covers the whole viewport. A still-mode shot settles when the motion marker is absent and the still's computed display, visibility, content visibility and positive opacity show it at capture. An unsettled shot keeps its last PNG and reports `settled: false` with `settledReason`.
- Progress is `clamp(-rect.top / (rect.height - innerHeight), 0, 1)`. When the root fits the viewport, progress is 1 at scroll 0. The harness scrolls the nearest scrollable ancestor or the document. `top` scrolls it to zero. Numeric states seek the nearest whole scroll pixel, and `end` seeks the first whole pixel that reaches 1.
- Each shot records observed scroll and progress, the scroll target, whether motion ran, the root, canvas and still rectangles, both layers' computed opacities, and any page errors, console errors or refused other-origin requests.
- Each host render shot for a bundle with a copy slot records `copyFilled` as true when the host supplied an element or non-whitespace text and false otherwise. It records `drawnUnderCopy` in document order, one `{ rect, canvas, still }` entry per `data-scene-keep-clear` element inside the copy. Each `rect` is measured with the copy shown, extended to include the offset, blur and spread of each outer box shadow, and clipped to the viewport. For the extra captures, the harness pauses animations, disables transitions throughout the scene and hides the copy. It captures a base with both layers hidden and captures each layer visible in the saved shot by itself, waiting two animation frames before each capture. Each measured layer records `{ exact, colour, aa, below }` from `compare` with the base first. A layer records null if neither it nor any descendant passes the rectangle rule’s visibility check. A rectangle with zero sampled area records null for both layers. If either layer has `colour + aa` above 0, `overlapsKeepClear` is true. Both copy fields appear in `shots.json` and the individual shot JSON.
- `shots.json` compares each subsequent run against run 1 for that viewport and state. Counts use the pixels whose centres fall inside run 1's root rectangle, clipped to the screenshot.
- `handoff.json` compares the canvas-only and still-only shots inside the still-only shot's still rectangle, rounded to the nearest whole pixels and clipped to the screenshot. Isolation hides the other branches under the scene root and the root's `::before` and `::after`. It disables animation and transitions in the scene and resets visibility, clip path, filter and transform along the shown layer's ancestor chain. The motion-absent state supplies the display of hidden ancestors or the layer; elements still hidden there use block display. If no canvas draw is observed, the tool reports the shot as unmeasured with a reason and exits 1 without comparing that pair. A comparison rectangle with zero area is an error. If both crops are uniform, the tool records their RGBA colours and an error in the report and exits 1 with the report on stderr. The report includes row counts for rows with more than 10 colour differences. Row coordinates refer to the full screenshot.
- Both reports and standalone `compare` return `exact`, `colour`, `aa` and `below`. Exact counts RGBA changes. Pixelmatch uses its default threshold with anti-aliasing excluded from the colour count. Classification uses the full screenshot so anti-alias detection can see neighbouring pixels across the region edge. A diff PNG marks colour changes red, anti-aliased changes yellow and below-cutoff changes blue. Pixels outside the region are transparent.

## Runtime measurements

`checks` writes the composed `index.html` and `checks.json`. Each viewport check starts from a fresh page in normal motion mode. Each result records whether the page settled before the measurement.

- `contextLoss` seeks progress 0.5. It records `motionBeforeLoss` and attempts `WEBGL_lose_context.loseContext()` only when motion is active and the scene canvas has a WebGL context already created by the page. A dispatched event yields `measured: true`, `progressAtLoss` and `defaultPrevented` after event dispatch. Other results distinguish a missing prerequisite, an unavailable extension or a timeout. The row also records the final motion marker, still opacity and page errors.
- `motionPreferenceChange` seeks progress 0.5 and records `motionBeforeSwitch`. When motion is active, it switches the preference to reduced motion and records the same scroller's height before the switch, after two animation frames in `scrollHeightAfterTwoFrames` and after 500 ms in `scrollHeightAfter`. The row records `measured`, the final motion marker and still opacity.
- `keyboardPageStep` focuses the scroller (or the body for document scroll) and presses PageDown once from a confirmed zero scroll position. It records `measured`, `scrollYBefore`, `progressBefore`, `scrollY`, `progress` and `scrollChange`. A zero delta records a step that did not scroll.
- `layoutShift` sums all buffered `layout-shift` entries from navigation to settle in `total` and sums entries with at least one source inside the scene root in `value`.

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
