---
name: Form
type: tool
category: automation
description: Check and fill Wiser forms and draw their questions in a page that returns answers to the chat
version: 0.7.3
runs: local
local-only: ask and serve use a local browser or loopback listener; format commands are not yet split into a core
---

# Form

One portable form format and one page engine. A calling skill supplies the questions; this tool checks their structure, draws the controls, and returns the member's answers.

## Context

Use it when a skill needs pictures to tap, choices, checkboxes, a slider or a text answer. It judges nothing a form asks and does not interpret the answers. It never holds a password, payment detail, key or sign-in field, and a calling skill never asks for one. Sensitive account access belongs to the gateway.

Classifier seam: none.

## Quick Start

Run from this tool's directory:

The installed root, and which shell can see it, is `tools/AGENTS.md`, Finding an installed tool.

```bash
node scripts/form.js help
node scripts/form.js sample
node scripts/form.js check --form /absolute/path/form.json
```

The format commands need only Node, install nothing and write nothing. `ask` also runs Browser Control, which uses the active browser runtime (`tools/AGENTS.md`) and can install it on consent. It makes a temporary browser profile and removes it after its host stops. The local window commands use this computer's loopback address; the format commands make no network request. Its contract is `standards/script-contract.md`, through `system/templates/Script Contract.md`; the caller's guide is `tools/RUNNING.md`.

## Usage

| Command | Output |
|---------|--------|
| `node scripts/form.js help` or `node scripts/form.js --help` | Usage text, exit 0, without packages or configuration |
| `node scripts/form.js check --form <file>` | `{ "ok": true or false, "kind": "form" or "template", "problems": [{ "path": "questions[2].options[0].picture", "message": "..." }] }`; exit 0 for either verdict |
| `node scripts/form.js fill --template <file> --values <file>` | `{ "ok": true, "form": {...} }`; a refusal exits 1 with every problem's path and message on stderr |
| `node scripts/form.js schema` | `{ "schema": {...}, "limits": {...}, "fontHosts": [...] }` |
| `node scripts/form.js serve (--form <file> \| --sample) [--ttl <seconds>]` | Start a detached listener and return its address |
| `node scripts/form.js ask (--form <file> \| --sample) [--ttl <seconds>] [--seconds <n>] [--install] [--headless]` | Show the form in Browser Control, wait, clean up and print one final object |
| `node scripts/form.js wait --port <n> --code <code> [--seconds <n>]` | Collect answers, or return `waiting` or `gone` |
| `node scripts/form.js stop --port <n> --code <code>` | Stop the named listener |
| `node scripts/form.js sample` | `{ "form": {...} }`, the six-question sample |

| Flag | Meaning |
|------|---------|
| `--help` | Print usage; accepted with every command |
| `--form <file>` | Required by `check`; for `serve` and `ask`, a form instead of `--sample`; absolute path to JSON |
| `--template <file>` | Required by `fill`; absolute path to template JSON |
| `--values <file>` | Required by `fill`; absolute path to a JSON object of slot values |
| `--sample` | Use the built-in form with `serve` or `ask`, instead of `--form` |
| `--ttl <seconds>` | `serve` or `ask` listener lifetime, a whole number from 1 to 86400; default 1800 |
| `--port <n>` | Required by `wait` and `stop`; a whole number from 1 to 65535 |
| `--code <code>` | Required by `wait` and `stop`; the serving result's 32 lowercase hex characters |
| `--seconds <n>` | `wait`: 0 to 3600, default 50; `ask`: 1 to 3600, default 900; whole seconds to wait for answers after the page opens |
| `--install` | `ask` only: pass consent for Browser Control's first install; a yes means running the same `ask` command again with this flag |
| `--headless` | `ask` only: no visible browser window, for checks and tests; a member always gets a visible window |

Only `ask` accepts `--install`; no command accepts `--env`. Unknown flags are refused by name, including beside help, and point at this command's help. Repeated flags, unused flags, extra arguments and missing flag values are refused. Every input must be a file, at most 262,144 bytes, containing JSON. Paths are canonicalized before reading. Relative paths, `.env` inputs and paths resolving inside a directory named `memory` are refused. A missing file, oversized file, invalid JSON or unreadable path exits 1, naming the cause and pointing at help. A failure leaves stdout empty; success prints one JSON object, except help's usage text.

## Format

`scripts/format.js` imports only portable files inside this tool and works unchanged in Node, a browser or a Cloudflare Worker. It exports `FORM_LIMITS`, `FONT_HOSTS`, `SAMPLE_FORM`, `checkForm(value)`, `checkTemplate(value)`, `fillTemplate(template, values)` and `formJsonSchema()`.

Checks return `{ ok, problems }`, with every problem found, each `{ path, message }`. `ok` is true exactly when the list is empty. `checkForm` and `checkTemplate` never throw, even for non-JSON input. Lengths count Unicode code points. No string or key may contain control characters (U+0000 to U+001F or U+007F to U+009F) or the line and paragraph separators U+2028 and U+2029, which break a line as a newline does. A form is at most 65,536 UTF-8 bytes as `JSON.stringify` writes it. Unknown keys, wrong types and missing required keys are problems at their own paths. Checks do not coerce, trim or discard keys. Board checks read the shared `boardDefaults` overlaid by the option board without changing the supplied form.

A form takes exactly these keys:

| Key | Rule |
|-----|------|
| `id` | Optional; `^[a-z][a-z0-9-]{0,39}$` |
| `title` | Required string, 1 to 80 code points; a muted progress line (`h1.progress`) on paged forms and every form containing boards |
| `intro` | Optional string, at most 300 |
| `paged` | Optional boolean, default false; refused on a one-question form, even when false |
| `fonts` | Optional array, 1 to 6 font objects |
| `brand` | Shared board identity and words; required with boards, otherwise refused |
| `boardDefaults` | Optional shared board copy and settings, overlaid by each board; board view only |
| `actions` | Optional two or three action buttons replacing Send |
| `questions` | Required array, 1 to 12 question objects |

`submitLabel` is refused. Send's wording and over-limit warnings belong to the engine; action labels and normal lines belong to the calling skill.

A font has exactly `family` and `src`, both required. `family` is 1 to 40 characters matching `^[A-Za-z][A-Za-z0-9]*(?: [A-Za-z0-9]+)*$`, ASCII letters and digits starting with a letter, words separated by single spaces, so CSS reads it as the same name everywhere. It is unique ignoring case, and never a name CSS reads as a keyword, in any case: `serif`, `sans-serif`, `monospace`, `system-ui`, `cursive`, `fantasy`, `emoji`, `math`, `fangsong`, `inherit`, `initial`, `unset`, `revert`, `default`. `src` is an HTTPS URL, at most 300 characters, whose origin is one of `FONT_HOSTS`: `https://fonts.gstatic.com` or `https://cdn.jsdelivr.net`. It has no query, fragment or credentials and its path ends `.woff2`, `.woff`, `.ttf` or `.otf`.

Every question has required `id`, `type`, `label` and optional `short`, `help`. `id` matches the form id grammar and is unique in the form. `label` is 1 to 200 characters. `short` is at most 40, naming the question in the answers; `help` is at most 300. The type selects its remaining keys; all others are refused:

| Type | Remaining keys |
|------|----------------|
| `radio`, `checkbox` | Required `options`, 2 to 12 entries |
| `image-radio`, `image-checkbox` | Required `options`, 2 to 8 entries, at least two with a picture |
| `slider` | Required finite numbers `min`, `max`, with `min < max`; optional `step`, `value`, `minLabel`, `maxLabel` |
| `boards` | Required `pick` (0, 1, 2 or 3), and `options`, 1 to 12 boards; optional `controls` (below), `view` (`board`, the default, or `look`) and `min` (a whole number from 1 to `pick`); requires form-level `brand` |
| `text` | Optional `placeholder`, at most 120 characters; answer capped at 1000 characters |

Slider `step` is positive, default 1, and divides `(max - min)` into a whole number of steps from 1 to 100. A supplied `value` is between the ends and on a step. Without it, the engine uses the step nearest the middle, rounding a tie upward. `minLabel` and `maxLabel` are each at most 24 characters. Step arithmetic allows eight machine epsilons of relative floating point rounding, and every step must land on a value of its own: far from zero a small step can vanish in rounding, and such a range is refused.

An option takes exactly:

| Key | Rule |
|-----|------|
| `value` | Required; `^[a-z0-9][a-z0-9-]{0,39}$`, unique within its question |
| `label` | Required string, 1 to 60 characters |
| `note` | Optional string, at most 80 |
| `picture` | Optional on image types; at least two options must have one. Refused on other types |
| `sample` | Optional only with a `type:` picture, at most 24 characters |

Pictured options draw as tiles, in their order, the pick mark beside each caption's first line, never on the picture. Two or three pictures share one row from a 560-pixel page up; on a narrower page they stack, one per row, each picture beside its caption, so a label such as "Contemporary" stays whole. Four or more use a wrapping grid. Options without pictures draw after the tiles, in their order, as the same word choices `radio` and `checkbox` use. Tiles and words share one question and input group. An option without a picture cannot have a `sample`.

Pictures are drawn in code. They fetch nothing:

| Grammar | Drawing |
|---------|---------|
| `palette:#hex,#hex,...` | Stripes of 1 to 8 colours; each is exactly `#rgb` or `#rrggbb` |
| `motif:<name>[:#fg,#bg]` | `dots`, `grid`, `waves`, `arcs`, `stripes`, `rings`, `triangles` or `blob`; either no colours or exactly two |
| `type:<family>[+<family>][:#fg,#bg]` | A large `sample` (default `Aa`) in the first family; a second family draws the same sample beneath it, or `Abc 123` if no sample was supplied; either no colours or exactly two |

Every type family must be declared in `fonts` or be `serif`, `sans-serif`, `monospace` or `system-ui`. Colours use the same hex grammar for every picture. Motifs and type samples default to dark ink on a light ground. Type sample ink falls back to black or white if the requested pair cannot give the text 4.5:1 contrast.

`formJsonSchema()` uses the draft 2020-12 vocabulary with closed objects. Its descriptions publish the grammar and limits, including conditional fields, uniqueness, font membership, slider arithmetic and byte size, which this restricted schema vocabulary cannot fully express. It is a permissive input schema: every accepted form fits it, while `checkForm` remains authoritative. String patterns express code point limits; broad `maxLength` values also accommodate schema consumers that count UTF-16 units. Both the schema and `checkForm` refuse lone surrogates and U+2028/U+2029 line separators; valid surrogate pairs count as one code point.

## Boards and actions

Use one `boards` question per form. Both the chat card and local window draw it from Contact Sheet's board model. Forms carry references and words, never board pictures or font bytes. The hosted service needs only this tool's `engine/` and `scripts/`.

`brand` has exactly required `name` (1 to 80 code points), `initials` (1 to 12), `sentence` (1 to 300), `body` (1 to 500), and `words` (0 to 5 `{word, not}` objects, each field 1 to 60). Optional `logo` is kept SVG text, at most 8192 UTF-8 bytes, checked by Contact Sheet's standalone static SVG validator, including local references and refusal of active or external content. The format's no-controls rule applies: send SVG on one line. A kept logo replaces the container on every board. Shared fields are sent once.

Each option has required `value` (the usual value grammar), `label` (the board's name, 1 to 120), `board`, optional `note` (up to 300, the member's this/not-that words) and `recommendation` (1 to 200, one line, at most two boards), plus optional `steps` below. With `view: "look"`, `label` is optional, defaulting to "Look 1", "Look 2", and so on, and `recommendation` is refused. In board view, an absent option `note` draws `brand.words` as each "{word}, not {not}", joined with "; ". An explicit note wins, including an empty string that hides the line. Look view keeps its existing captions. Other option types retain their existing label and note limits.

`board` takes references exactly as `select.mjs` names them: required `pairing: {id, headingFrom?, bodyFrom?}`, `palette: {id, overrides?, names?, energy?}`, `graphicSet: {id, pattern?, texture?}`, `primaryMode: "light" | "dark"`, and a `container` id without a kept logo. Every id and donor id must exist in the bundled library. Optional `handwriting` is an offered public note family or null (default null); `buttonRadius` defaults to 4. Supplied font-file objects and mark-file paths cannot travel in a form. Palette overrides, pattern angle/strength and texture strength retain Assembly's closed fields and limits. A member colour set carries palette `names: ["#B22234 red", "#FFFFFF white"]` (each entry is an opaque hex, one space and their exact colour words) and `energy` (C3's existing line). Names require overrides and energy wording. Matching swatches use the member's words, others show their hex, and repeated labels retain Assembly's numbering. These names and energy travel with the full palette reference through steps and both modes; the backing recipe supplies no displayed colour name or energy.

Optional `depth` on an option's `board` follows the depth table under the look view below. Optional board copy uses Assembly's `heroPhrase`, `note: {text, direction}`, `sample`, `items`, and `closingExamples` shapes. Optional `content` takes only `smallPrint`, `photoRules`, `never`, `markCaption` and nullable `closing`; shared brand fields are refused there. Absent copy uses the member's shared words; heroPhrase defaults to the sentence. Contact Sheet checks contrast in both colour modes, SVG and public font-weight coverage on the assembled result. Only file-byte checks stay in disk assembly. Checks never silently change a colour or part.

Form-level `boardDefaults` takes any `board` field except `pairing`, `palette`, `graphicSet`, `container`, `primaryMode` and per-option `depth`. Write shared copy and settings once there. Each option's own fields win in a shallow overlay before validation and drawing; a supplied nested object replaces the whole default object. Every existing per-board check applies to that merged board. The supplied form is unchanged. Defaults without a boards question, and defaults on `view: "look"` (which draws none of these fields), are refused. `formJsonSchema()` publishes the same closed field set, describing each value by its corresponding board field. Shared values stay broad in the schema because an option can replace them completely before the board checks apply.

`select.mjs round1` and `variations` return a ready-to-use `form` with these defaults and slim options. Pass it unchanged; `selection` and the `--output` file remain Assembly input.

`pick` is the most that may be sent, never a limit on ticking. One tap on the tile or its caption checkbox picks; another unpicks. Tiles, their boxes and either full-size “Pick this one” checkbox tick and untick freely, including a fourth or fifth pick. Both full-size checkboxes mirror the tile. `pick: 3` allows zero through three picks to be sent. `pick: 1` requires one for normal Send; extra picks remain ticked until the member unticks them. A sole board in a one-pick round shows whole without a question and starts selected, so an action needing one pick applies to that board. Board answers are arrays of the showing step values in option order, or the option values when steps are absent. Each option supplies at most one pick.

Optional question-level `controls` is a closed object with `mode: "light" | "dark"`, `strength: true`, or both, with `pick` at least 1. It needs at least one field; false strength and all other fields are refused. With `mode`, every option's `board.primaryMode` equals it. Neither `controls` nor `steps` belongs in `boardDefaults`.

Optional option-level `steps` is an array of one to three closed entries, in the colour family's muted, balanced, bold order. Each entry has `value` (the usual grammar, unique across the question, all option values included), optional `palette: {id, overrides?, names?, energy?}` under the same reference grammar as `board.palette`, optional `label` under the option label rules (1 to 120 code points, nonblank after trimming), and, in look view only, optional `depth: {light?, dark?}`. Each present mode lists only depth fields that differ from `board.depth`; an equal field is refused, independent of object key order. The mode resolves as `{...board.depth, ...step.depth?.[mode]}`: each listed field replaces that field whole, including nested objects, as library `cardDepth` does. Absent depth or an absent mode means no difference. Every overlay key must be a field in the depth table below, and the merged depth passes all of that table's checks. Board view refuses step depth. The engine and checker read a step's level from its palette id's `-muted`, `-balanced` or `-bold` ending; Form bundles Build Brand's own library, whose tests enforce those endings. A supplied step label names the tile caption, full-size heading, `payload.shown` and answer summary while that step shows; without one, the option label or default look label stays. A step may omit `palette` only when its `value` equals the option's own `value`; it then inherits `board.palette` whole, including all overrides. Exactly one entry shares the option's own value and resolved `board.palette.id`; that is the sole permitted value repetition. In look view its merged primary-mode depth deep-equals `board.depth`, independent of key order. Every option needs steps when `controls.strength` or look-view `controls.mode` is present. Board view with only `controls.mode` needs no steps, since it draws no depth. Each step's board replaces only the option board's full palette reference, overrides included, and, for looks, overlays the showing mode's depth fields onto `board.depth`, and passes every existing board check. A bad step is reported at its own path.

Controls draw as one bar above the tiles inside the question, at narrow and wide widths, with no new page. "Light" and "Dark" form the "Light or dark" group, with `aria-pressed` on the active button and the supplied mode selected initially. "More muted" and "More bold" are plain buttons in the "More muted or more bold" group. Each press moves every card one adjacent family step in that direction; cards at an end or missing that next step stay put, and a button greys when no card can move its way. All step boards resolve once at load. Presses redraw the pictures and any showing step labels, preserving ticks, focus, notes and pick counts; picked inputs take the showing step's value. No control submits. Without `controls`, no bar appears.

`pick: 2` allows at most two picks to be sent. Optional `min` requires at least that many picks for Send or an action with `needs: "some"`; until then the engine shows "Pick at least two." (or one or three). Without `min`, Send retains its existing rule: one for `pick: 1`, otherwise zero; `some` requires one. Other action needs keep their meanings. Where a visible, allowed action has `needs: "one"`, the minimum hint is hidden for that count. The local listener checks these rules again.

`view: "look"` draws small whole looks from exactly the same `board` references and shared `brand`: the member's name large in the pairing's heading face, on the palette's ground in its primary mode, with the graphic set's pattern at its own strength, its placeholder mark (or kept logo) in a colour field and a colour band below. Each picture has the prototype's 600 by 360 proportions. The name grows to fill its 294 by 190 field, including above 90px for short names, then shrinks if the face's ink exceeds that field. Tiles show four across from a 734px viewport, two below. The checkbox sits beside the caption; there is no full-size control or recommendation. A sole one-pick look stays a tile and starts selected. `pick: 0` shows look tiles without controls or submission. `select.mjs looks` returns twelve ready-to-use `options`, at least two of them in plain-ground styles C, E or J, with all five marks across the page; pass that array unchanged into a question with `type: "boards"`, `view: "look"`, `pick: 3`, `min: 2`, and the member's shared `brand`. Its stable `look-` values fit the usual option grammar; ranking details remain in the selection report. To add page controls, supply `controls` and the per-option `steps` above: looks redraw with that step's mode-specific depth and palette, retaining every other card part. Selection supplies both fields; pass its controls and options unchanged into the looks question. A kept palette, including role overrides, supplies only `controls: {mode}` and one own-card step per look option without `palette`, inheriting the board's full reference, with only differing depth fields per mode, omitting `depth` when both modes match `board.depth`; the card keeps its Light/Dark switch and has no strength buttons. Kept-palette board pages omit `steps`.

When neither `board.depth` nor the showing mode's step overlay has fields, the resolved step board omits `depth`. A resolved board's optional `depth` selects the look drawing; without it the existing look is unchanged. Its closed fields are:

| Field | Values and default | Drawing |
|-------|--------------------|---------|
| `background` | `plain` (default), `gradient`, `texture` | Solid ground, listed ground stops, or texture |
| `groundTo`, `groundThird` | Opaque `#RGB` or `#RRGGBB`, or a role in this board's primary-mode palette; absent by default | Required second stop for a gradient ground; an optional third endpoint moves the second stop to 65% |
| `gradient`, `angle` | `linear` (default) or `radial`; finite degrees, default 135 | Ground gradient kind; 0 degrees points up and 90 right; the angle also applies to a block gradient |
| `texture` | `pattern` (default), `grain` | Board pattern at its strength and angle, or fixed fine grain at 0.07 opacity |
| `block` | Object, default `{}` | `corner`: 0 (default), 12, 24 or `pill`; `gradient`: boolean, default false; `inset`: false (default), true, `lighter` or `darker`, with true choosing lighter; the inset is a small opaque tonal step |
| `popTo` | Opaque hex or primary-mode palette role; absent by default | Required listed endpoint when `block.gradient` is true |
| `card` | Object, default `{}` | `corner`: 0 (default), 16 or 28; clips the whole 600 by 360 card |
| `band` | `three` (default), `six`, `strip`, `none` | Three 58-unit-high panel/pop/deep swatches at y302, with widths 300/200/100; six equal 100 by 58 swatches at y302 in ground/panel/text/pop/deep/mark order with a 600 by 1 hairline inside the band, an 8-unit pop strip at y352, or no band |
| `mark` | `badge` (default), `initials`, `seal`, `letter`, `stack` | Badge in its block with a plate inset 2 units under the frame; whole initials on the ground; circular seal; first letter cropped to its block; stacked initials |
| `seal`, `stack` | Objects with only `on`: `ground` or `block`; defaults ground for seal, block for stack | Select the surface for these marks; badge and letter always use a block, initials always use the ground |
| `ink` | `pop` (default), `mark`, `deep`, `text`, `headline` | Solid ground-mark ink; block marks use `onPop`, with a badge plate reversing pop/onPop |
| `allowHueShift` | Boolean, default false | Permits non-tonal, explicitly listed stops except the purple-to-blue refusal |

Whole initials retain natural glyph proportions, measured in the browser on the loaded heading face, inside x360 to x572. Their ink stands within one unit of y302 for three/six, y352 for strip, or y332 without a band. Stacked marks keep at least 6 units between each line's ink and the separating rule, moving only a line that needs clearance. A kept logo retains its block. All listed colours must be opaque hex values or existing palette roles, including unused listed stops. Gradient endpoints are never inferred. Between every pair of stops with OKLCH chroma at least 0.025, hue distance over 40 degrees requires `allowHueShift`; a shorter hue arc covering at least 15 degrees of OKLCH 260 to 320 is always refused, even with that flag. Near-neutral stops do not trigger these hue rules. Unknown keys or values are refused, as is any key naming blur, glass, glow, a shadow or gradient text, so `depth` cannot add those effects; the text `depth` draws always uses solid palette ink. The mark container, pattern and a kept logo are drawn as their own SVG, checked as in every look. Contact Sheet validation and direct look drawing apply the same rules.

Tiles show the complete board in two columns: the full sections flow down the left and continue on the right, with no duplicated board or crop. The shared model groups complete drawing rows. At a 3000px drawing width both renderers use the model's fixed split after the hero/palette and type/words rows. The right column continues with graphic language/cards, banner, alternate panel, rules and footer. This boundary minimizes mean absolute column imbalance across the bakery and politician reference boards in both modes; rows never move in response to measured heights. Only the board scales to the thumbnail width, including on a phone. In the left column, a real-size swatch overlay uses the remaining space with 4px clearance on each edge. The looks strip colours, panel, pop and deep in that order, resolve from the current mode and strength or kept palette. Chips are 24 by 20 CSS px with 4px gaps; only the ordered prefix fitting the patch's width and height is shown. The solid Recommended badge is independently anchored 8px from the picture's top and right, in 13px type, outside the zoomed drawing. Its reason and a visually hidden Recommended stay with the name; the checkbox name also includes Recommended after redraws. Neither overlay increases the drawing height. Fonts, resize, controls and reopening the gallery refit the swatches without moving the badge. Contact Sheet uses the same fitter and geometry on its own page. Tiles sit two across from 560px, one below. Name, tick, note and recommendation reason sit below the picture. The picture is a native button, named “See it full size” followed by the current board label, with a visible keyboard focus outline. Enter, Space, click and tap open it. Only the 44px checkbox target below the picture selects; the note and reason occupy the first caption column, with a separate 44px track and 16px gap reserving the tick target. Caption text is inert. There is no separate full-size link. Whole-look tiles retain their picking labels and existing design. The card has no scroll of its own: it grows to fit its boards and actions, and the host sizes it, so the chat is the only scroll. “See it full size” opens the whole board in place of every tile, at the start of the card's boards area, in every host, with or without a height cap. One mode shows at a time, the board's primary mode first, with a Light and Dark switch. With page `controls.mode`, the open board follows the page mode and has no per-board switch. It also follows strength presses, as do all compact tile pictures; without page mode its own switch is retained, including its selected mode after a strength press. “Close this board” sits above and below it, each beside a mirrored “Pick this one” checkbox. Only one board is open at a time. Opening focuses the top close button with `preventScroll` and brings the viewer bar into view with `scrollIntoView({block:"start"})`. Chromium hosts, including both desktop apps, honour that scroll. A nested frame cannot move the chat in WebKit, measured 2026-10-29; there the member scrolls up to the board. Resize, finished font loads and host updates keep the viewer at the start with its chosen mode. Closing preserves picks, restores every tile, focuses that board's “See it full size” and brings its tile into view with `scrollIntoView({block:"nearest"})`. Mirrored checkboxes carry no name or value; only the named tile inputs supply answers. Without page `controls.mode`, a whole board shown without tiles (`pick: 0`, or a sole board in a one-pick round) shows both modes unless the card would pass the host's declared height cap (`containerDimensions.maxHeight`, 5,000px in Claude), when it takes the same switch, rebound to the new drawing after a strength press with its selected mode reapplied. The twelve-board bakery and politician height regressions cover Round 1 and variations, both modes at 734px and 390px, plain and with a full kept palette; every measured card is below 5,000px. Rendering preserves the hosted input and adds no input elements. No display-mode request is made. Full boards use the model's 734px and 390px layouts; chrome follows the host theme while each board keeps its own colours.

Opening and closing each scroll immediately, then repeat once for that same bar or tile when a `resize` changes the frame viewport's height. Another open or close cancels the pending repeat; if the host never changes the height, it expires after 1.5 seconds.

Board fonts load with `FontFace` from the model's public map, restricted to `FONT_HOSTS`. A failed face leaves a generic of the same kind. Drawings are local SVG DOM with unique fragment ids; they fetch nothing. Controls have 44px targets, visible focus, and chrome text at least 4.5:1.

`actions` has two or three closed `{value, label, note?, notes?, needs}` objects in display order: distinct usual option values, labels 1 to 60, notes up to 120 code points, and required `needs`. `note` is the line beneath the label inside every visible button. Optional `notes` is a closed object with any subset of `none`, `one`, `several`: each is single-line text under the same rules and 120-code-point limit as `note`. A supplied line replaces `note` for zero, exactly one, or two or more picks respectively; a missing key falls back to `note`, or no line. An empty supplied line hides the line. Labels and normal action lines come from the calling skill; the over-limit line below belongs to the engine:

| Needs | Visible with |
|-------|--------------|
| `one` | Exactly one pick |
| `some` | At least `min` picks, or one when `min` is absent |
| `any` | Any count, including zero |
| `none` | No picks |

Actions are for a boards question with either `view: "board"` or `view: "look"`, replacing Send in both. The selected value travels as top-level `payload.action` alongside `answers`, and in the message under “What next”. Unmet actions are hidden, take no space and are absent from keyboard navigation and the accessibility tree. The engine still refuses submission through an unmet action. Buttons show their label and smaller line inside a larger target, side by side from 560px and stacked below; a sole visible action fills the row. The boards journey supplies `Show me more` (`needs: "any"`) first, with `notes` of `None of these work`, `Show me variations of this board`, and `Show me variations of these boards`; then `Lock this board in` (`needs: "one"`), with `note: "and finish my brand"`. The looks journey asks "Which of these feel like you? Pick up to three." and supplies, in order, `None of these work` (`needs: "none"`, `note: "Show me different looks"`), `Only this one works for me` (`needs: "one"`, `note: "and make my boards"`) and `Use these` (`needs: "some"`, `note: "and make my boards"`), keeping `min: 2`: the first shows at zero picks, the second at one without a minimum hint, and the third at two or three. At four or more, `Use these` stays visible and greys. Actions use the same context-then-message delivery and retry as Send; the local listener verifies the action and its needs again. With `controls.mode`, both transports send top-level `mode` at the switch's current position; chat structured content carries it and the summary adds "- Light or dark: Dark" (or "Light"). Board `payload.shown` and summary lines use the showing step's label when supplied, otherwise the option label or default look label. The listener requires mode exactly when a question has `controls.mode`, refuses it otherwise, and accepts only option or supplied step values, at most one per option.

Above `pick`, every action whose `needs` matches the count stays visible but disabled, grey and unable to receive focus as a submit. Its normal line is replaced by "You picked {n} boards. Pick up to {pick} to go on." or, in look view, "You picked {n} looks. Pick up to {pick} to go on.", with `{pick}` written as "one", "two" or "three". The engine also writes each changed warning once to a `role="status"` node. While a greyed button shows the line, the status copy is visually hidden and stays in the accessibility tree. It sits after the action row on every action form, paged or not, and on a paged form stays visually hidden on every page but the one showing the actions. When every action is hidden, including a set with only `none` and `one`, the status shows the warning visibly. At or below the limit, the warning clears and matching buttons and their own lines return. All other unmet actions still hide. A form using Send greys Send the same way, with that line beneath it. Clicks, keyboard submission and programmatic `requestSubmit` cannot send an over-limit answer; the local listener also refuses it.

A form whose only question is boards with `pick: 0` is display-only. It draws options whole with their names and both modes, no question, checkbox, actions or Send, and refuses programmatic submission too. The calling skill goes on without waiting for an answer. Locally use `serve` and open the page; skip `wait` and `ask`, which wait for answers. This local display has no expiry message or outgoing request. Clean up the listener/window after the calling skill's following step.

### Regenerating the board library

From this tool's directory, maintainers run:

```sh
node scripts/bundle-boards.mjs
node scripts/bundle-boards.mjs --check
```

The generator installs nothing and contacts nothing. It is an explicit maintainer exception to the output-outside-tool rule: it writes only its fixed `engine/boards-lib.js` output. `--check` refuses drift without writing; `help` and `--help` need no packages or font pack. Unknown flags are refused.

Inputs are Build Brand's pure `assemble-core.mjs` and drawing parts from `parts.json`, and Contact Sheet's model, validation, SVG validator, public font map and geometry CSS. `assemble.mjs` retains file reading, hash/signature checks and path screening; its outputs are unchanged. The generated validation adapter omits only file-byte checks, with public-map files standing for assets. Every other board check comes from the original validation source. Regenerate when any input changes. The freshness test compares complete generated bytes against current sources. Runtime consumers import no sibling tool or skill.

## Templates

A skill keeps a template in its own files. Its questions, ids, types, numbers and option values stay fixed; only the member's parts are tokens. A template is a form with one additional required key, `slots`, an object containing 1 to 20 entries. Every slot name matches `^[a-z][a-z0-9-]{0,29}$` and maps to exactly `{ about, max }`. `about` is a required string of 1 to 120 characters describing the part; `max` is a required whole number from 1 to 300.

A token `{{name}}` may occur in these string values:

- Form: `title`, `intro`.
- Question: `label`, `short`, `help`, `placeholder`, `minLabel`, `maxLabel`.
- Option: `label`, `note`, `picture`, `sample`; board step: `label`.
- Font: `family`, `src`.

Tokens in any other value or any key are refused. Every token names a declared slot, and every declared slot is used. Fields containing tokens defer their field rules until filling; other fields are checked immediately. Control characters are always refused. Font membership that depends on a tokenized family is checked after filling.

`fillTemplate` first checks the template. Its `values` object must have exactly the slot names, each a string of at most that slot's `max` code points, with no controls, `{{` or `}}`. Empty strings are allowed at this stage; the filled field still has to pass. It substitutes tokens without changing anything else, removes `slots`, then checks the completed form. It returns `{ ok: true, form }` only when that check passes; otherwise `{ ok: false, problems }` names the refusal. Neither input is changed.

## Engine and host integration

`engine/engine.js` is a classic script defining `globalThis.WiserForm`. A host checks the form first and calls `WiserForm.render(form, { onSubmit, host, source, sends })`. `onSubmit({ payload, summary })` returns `{ sent, delivery }`. `setHost`, `setTheme`, `metadata`, `readAnswers`, `setStatus` and `showEmpty` serve host integration; `WORDS` is the single home of visible engine wording. The renderer uses safe DOM construction. Its only external network activity is loading each declared sample font or board-map font with `FontFace`. Samples draw at once, in a generic face until the font arrives, and keep that face if it never does or the browser refuses it. A sample wider than its card is set smaller until it fits, again whenever a face arrives. Before a form arrives, the page shows the shape of one, in no words. `engine/style.css` is the one stylesheet, with host light/dark theme overrides and operating-system theme otherwise. Native controls provide keyboard operation and visible focus rings.

With `paged: true`, the same engine shows one question at a time in both the chat card and the local window (`engine/local.js`, including `scripts/ask.js`). Its single heading is the form's title plus `WORDS.progress`, such as " · 4 of 9", announced politely. The intro shows only on the first question. A pointer tap, click, Enter or Space on a radio or image-radio option selects it, keeps the pick visible for 250 ms, then moves on; arrow keys only change the pick. Every question before the last has `WORDS.next` ("Next"), which allows an unanswered skip; every question after the first has `WORDS.back` ("Back"), preserving answers. Moving focuses the question's first control. Hidden questions retain their controls but take no layout space, so the existing host size reporting follows the current question. The last question keeps the existing host-specific submit button; a radio pick there never sends by itself. Submission reads every question, uses the same transport once, and shows all answers together in the summary. Retry and local locking keep their existing behavior. Every form containing a boards question also shows its title as the muted `h1.progress` line, without a question count unless paged; other unpaged forms keep their heading.

`engine/chat.js` supplies the in-chat transport. Bundle it with the host's esbuild as `bundle: true`, `format: "iife"`, `target: "es2022"`, `minify: true`, using `@modelcontextprotocol/ext-apps` 2.0.0. Pass the resulting script to `composePage({ script })` from `scripts/page.js`; serve the returned HTML as the host's app resource.

The first arriving form wins: tool-call `arguments.form`, tool-result `structuredContent.form`, or ChatGPT's `window.openai.toolOutput.form`. Each is copied through JSON, since a host can hand over objects made in another window, and checked before drawing. A refused first form remains refused; later arrivals do not replace it. The engine says “No form arrived” three seconds after the call ends or is cancelled without a form, or three seconds after loading where no app answers it. A connected app that has not yet sent the call is waited for, since an app may draw the page before the member allows the call, as Cowork does. Refusal and delivery diagnostics are data attributes on `#root` and `#status`, never diagnostic prose on the page.

A send starts from the click on a send button, and from the native submission only where nothing clicked: a host may frame the card without `allow-forms`, as Grok Bot does, and the browser then blocks a native submission before its `submit` event fires. The click cancels the native submission, so the answers go once; Enter on a choice reaches the same handler as the click the browser fires on the first send button, and Enter in a text answer adds a line. No question carries the browser's own validation, so the click path skips none; the engine's own checks run on both paths. Submitting first calls `updateModelContext` with the answers twice over: as `structuredContent` `{ form: <title>, id: <only if supplied>, answers: { <question id>: <value> } }`, and as text, `Form answers, structured:` and that object as JSON, for a host that reads only text. Then it calls `sendMessage` as a user message. Only if message delivery fails does it try `window.openai.sendFollowUpMessage`, when present. Context failure still allows message delivery. A failed delivery shows the answers for copying and allows retry.

A host that never answers cannot hold the send. The message waits at most three seconds for the context update's answer; the context is posted before the message either way, so a host receives them in that order, and the request itself is left open for the SDK's sixty seconds, since the SDK cancels a request it times out. The message waits at most sixty seconds, the SDK's own request timeout, and the direct bridge, which is not an SDK request, as long. A message the host received but never answered may still have reached the chat, so silence never starts the direct bridge on its own: only a refusal does, so the answers cannot go out twice unasked. Silence from either route shows “The chat didn't confirm it got your answers. If they aren't there, copy them below into the chat.” with the answers to copy and Send again live; after a message the host left unanswered, Send again goes through the direct bridge where there is one. Where the page has a direct bridge and the `ui/initialize` handshake has not completed, Send waits up to three seconds for it; still unfinished, the answers go through the bridge alone, with no context update or message request. `#status` and `#root` record the outcome in `data-delivery` as `context:<sent|failed|unanswered|skipped>;message:<message|openai|unanswered|failed>`. Delivery decides by what the host answers and offers, never by the app's name.

| Question type | Answer data |
|---------------|-------------|
| `radio`, `image-radio` | Picked option value, or `null` |
| `boards` | Array of picked values in option order; display-only forms send nothing |
| `checkbox`, `image-checkbox` | Array of picked option values, in option order |
| `slider` | Number |
| `text` | Trimmed string, capped at 1000 code points |

Answers are read by question position. The message starts `Here are my answers:`, then one line per question: `- <short, else label>: <shown>`. Picked labels join with `, `; numbers and text are shown directly, except that a line break or other control character typed into a text answer shows as a space, so no answer can start a line of its own; the data keeps the text as typed. An empty answer is `(none)`.

ChatGPT sends the message itself. Claude and Cowork put it in the member's message box. Presence of `window.openai`, or a host name matching `chatgpt` or `openai` ignoring case, selects `Send my answers` and `Sent to the chat.` Otherwise the button reads `Add my answers to the chat`, with `Your answers are in the message box. Press Send when you're ready.` after success. A later press reads `Send again`.

`composePage({ script, form, title, closes })` prepends the portable board library, adapter and DOM view, then returns one self-contained HTML page, with English language, viewport meta, inline CSS, `#root`, optional JSON in `#wiser-form` and the inline script. Optional `closes` is a finite number of milliseconds since 1970, embedded in `#wiser-form-closes`. Its title is the supplied title, else the form title, else `Wiser form`. It escapes less-than characters in JSON and closing script sequences in JavaScript. It refuses unsafe DOM sinks, external script/link tags, `src=` or `href=` attributes, and stylesheet imports or URLs in its own markup, style and script; the title and the form are the member's words, escaped, and are not read as code. It reads its stylesheet relative to itself. The JSON element is an embedding facility; the in-chat transport receives the form through the host handoff.

## The window on a member's computer

Command-line tools show the same form in Browser Control's own window. With `serve`, a calling skill opens the address after the command returns. The detached listener holds the form and its answers in memory only: no form file, answer file or log is written. It needs no packages or bundler.

Use `ask` when a sandbox refused the listener, so one yes to run that command outside the sandbox covers the whole form. It serves with the same checks and listener, then runs Browser Control's `session status --port 4395`. A host left behind by an earlier `ask`, after a kill or a failed stop, is recovered and stopped by the next one: its profile is named `wiser-form-ask-<random>` directly inside the real system temporary directory, and may already be gone. A host on any other profile is reused and left running. With no running host, it makes a profile in the system temporary directory and starts its own host on that port, passing `--install` and `--headless` through when given. It navigates to the form, sets the viewport to 480 by 900, and waits in the same command for up to `--seconds`, default 900. A member always gets a visible window; `--headless` is only for checks and tests. At the end it stops the listener, stops a host it started or recovered and removes that profile only after confirming shutdown. A failed stop keeps the profile and reports a cleanup failure. This also runs after an exception, a window failure, SIGINT, SIGTERM or SIGHUP. Browser Control commands run in separate process groups, so a terminal group signal is remembered until the current operation settles, then cleanup runs once. An unsettled start is checked for up to 65 seconds before its profile can be removed; if it cannot be resolved, the profile is kept and a cleanup failure is reported. Child output is captured. The command prints one final JSON object after cleanup; invalid inputs retain `serve`'s stderr and exit 1.

On answers, `ask` prints exactly `wait`'s `answered` object. Before stopping a serving listener on any other result, it checks once more for answers; an `answered` reply becomes the final result. A cleanup failure writes to stderr and preserves an `answered`, `interrupted` or `needs-install` result on stdout. On timeout or an expired listener with no answers collected it prints `{ "status": "unanswered" }`. An interrupted run with no answers collected prints `{ "status": "interrupted", "signal": "SIGINT", "SIGTERM" or "SIGHUP" }`. When Browser Control reports its first install, `ask` returns `{ "status": "needs-install", "question": <member question for the form>, "report": <Browser Control's report>, "reason": "A yes means running ask again with --install." }` with no listener or profile left unless cleanup reports a failure. Other Browser Control failures return `no-window` with a `reason`. These status objects exit 0; read the status before proceeding.

Measured in Codex on 2026-10-27 with `--sandbox workspace-write --ask-for-approval on-request`: the sandbox refused every connection to the computer's own network. The separate `serve`, Browser Control `session start`, `navigate`, `emulate set`, `wait`, `stop` and `session stop` commands each needed the member's yes, seven requests for one form. `ask` lets the tool ask once for the whole command and its children. Keep `serve`, `wait` and `stop` everywhere else: Grok Build ends a blocking call at its own limit.

```bash
node scripts/form.js serve --form /absolute/path/form.json --ttl 1800
node scripts/form.js serve --sample
node scripts/form.js ask --sample --seconds 900
node scripts/form.js wait --port 12345 --code 0123456789abcdef0123456789abcdef --seconds 50
node scripts/form.js stop --port 12345 --code 0123456789abcdef0123456789abcdef
```

`serve` requires exactly one of `--form` or `--sample`. It checks with `checkForm` before starting anything; an invalid form exits 1 with all problems on stderr. It returns within five seconds. A successful start prints `{ "status": "serving", "url": "http://127.0.0.1:<port>/<code>/", "port": <n>, "code": "<32 lowercase hex characters>", "closes": <milliseconds since 1970>, "wait": "<runnable wait command including this script's absolute path>" }`. The system picks the port, each form gets a fresh one-time code, and the listener outlives the command.

`wait` holds one request for up to `--seconds`. Answers print `{ "status": "answered", "form": <title>, "id": <only if the form has one>, "answers": {...}, "shown": [{ "id": <question id>, "question": <short or label>, "shown": <displayed answer> }] }`. Sent answers outlive the closing time: once accepted they are kept for up to ten minutes until a `wait` collects them. The first collection starts a 60-second replay window; one further `wait` returns those same answers, then the listener stops. With nothing sent it stops at `closes`. `stop` closes it immediately, including pending waits.

| Status | Caller does next |
|--------|------------------|
| `serving` | Open `url` in Browser Control's own window, then run the returned `wait` command |
| `no-window` | Ask in chat; `reason` names SSH, missing Linux `DISPLAY` and `WAYLAND_DISPLAY`, or an `ask` window or cleanup failure; an unresolved browser startup or failed stop keeps its profile |
| `no-listen` | Ask in chat, or run outside the tool's sandbox; `reason` gives the error code and explains that listening was not allowed; no listener is left |
| `needs-install` | Say `question` to the member word for word; use the details in `report` only to act on their answer or if they ask; a yes means running the same `ask` again with `--install`; nothing is left running |
| `unanswered` | `ask` ended without answers; its listener and any host and profile it made have been removed |
| `interrupted` | `ask` caught the named `signal`; return to the chat; any cleanup failure is on stderr |
| `waiting` | Run `wait` again; the object also carries the form's `url` |
| `answered` | Read the answers back to the member |
| `gone` | The form closed; return to the chat |
| `stopped` | The requested listener has stopped |

Waiting as measured on 2026-10-26: Claude Code runs `wait` in the background with a long `--seconds` and is woken when it ends, running it again on `waiting`. Codex keeps a long command as a session and polls it, so one `wait` serves. Grok Build blocks on each `wait` up to its own limit, about 60 seconds, so it runs `wait --seconds 50` again on `waiting`.

`engine/local.js` runs after the shared engine as a classic script, with `host: "this computer"`, `source: "local"` and `sends: true`. It posts the structured payload plus ordered `shown` entries to `answers` relative to its own address. HTTP 200 shows “Sent. You can close this window.”; 409 shows “These answers were already sent.” Both disable every control. Any other failure shows the engine's `notSent` words, retains answers to copy and leaves retry live. At `closes`, an unsent page shows “This form has closed. Go back to the chat to answer there.” and disables every control without sending a request. A transport may return optional `status` and `disabled` fields alongside `{ sent, delivery }` to finish submission this way; chat keeps its existing behavior.

Only `GET /<code>/`, `POST /<code>/answers`, `GET /<code>/result?wait=<seconds>` and `POST /<code>/stop` exist. Other routes return empty 404 responses. `Host` must be exactly `127.0.0.1:<port>`; a POST's `Origin`, when present, must be `http://127.0.0.1:<port>`; violations are 403. Answers require `application/json` (415 otherwise), at most 256 KB, more than the largest answers a checked form allows (413 otherwise), and are accepted once (409 thereafter). Invalid answers are 400: title and optional form id must match; question ids must be exact; radios accept their option values or null, checkboxes distinct option values, sliders a number in range and on a step, with the allowance the format gives, and text at most 1000 code points. Board answers respect the pick cap, and the chosen action must exist and satisfy its needs. Every display-only submission is refused. `shown` must have one string-valued entry per question, in order. Pages carry `Cache-Control: no-store` and a Content Security Policy permitting only inline scripts and styles, data images, the two `FONT_HOSTS` font origins and same-origin connections, with no form actions or base URL.

## Verification

From this directory, with the development packages already installed:

```bash
node --test
```

Format, command and page tests use Node built-ins; `schema.test.js` uses development Zod to accept every passing fixture against the published schema. Browser tests use the SDK's `AppBridge` host and the shared `tools/lib/browser-runtime/` launch function. Development dependencies and that runtime can be installed by maintainers with `npm ci` in their respective directories. Member commands need no development packages; `ask` uses Browser Control's active browser runtime under the install consent in `tools/RUNNING.md`. Browser tests skip with the missing package named only when the development packages or shared Playwright runtime are absent; launch, build and assertion failures fail the test.

The `ask` tests also cover a scripted answer, timeout, refusals, host reuse, SIGINT, SIGTERM, SIGHUP, the first-install report, Browser Control failures and an exception while making the profile. They check that owned listeners and hosts stop and temporary profiles are removed before output, or kept with a cleanup failure when shutdown cannot be confirmed. The suite covers boundary and refusal paths, template substitution, package-free commands, source precedence, delivery order and fallback, hosts that never answer the context update, the message, the direct bridge or the handshake, a slow context answer left uncancelled, a slow handshake waited for, and Send again after silence, with no second send, mouse and keyboard controls at 360, 390 and 720 pixels, longest labels, target sizes, computed light/dark contrast, host theme changes, no-form/refusal states, and local font routing. Browser requests are intercepted and recorded; only the declared fixture font may be requested. Tests write only temporary files and remove them.

Paged fixtures and format tests cover the optional boolean, wrong types, one-question refusal, template filling and the published schema. The existing AppBridge host harness exercises one visible question, progress and first-page intro, radio pointer/Enter/Space advance with an observable selection, arrows without advance, Next skipping, Back preserving answers, focus, size reporting, one final delivery in context-then-message order and the full summary. Local tests exercise the same paged engine through the listener. Paged layout checks cover light and dark themes at 390 and 760 pixels, text contrast of at least 4.5:1 and controls at least 44 pixels tall.

Board tests cover every new format field, library membership, public-map validation, generated-file freshness and both recorded twelve-board tap sets under 65,536 bytes. Browser cases exercise pointer/touch and keyboard picks, unlimited ticking with over-limit submission refused, action visibility and count-specific lines, mirrored whole-view selection, equal card heights, Back, structured action delivery in both transports, display-only non-submission, font success/failure and intercepted requests. The host records display-mode requests to prove none are made.

Whole-look cases pass both recorded tap sets' `select.mjs looks` options unchanged through the validator and schema, then check 600 by 360 structure, numbered and supplied captions, the progress class, two/four columns, minimum enablement, fourth and fifth ticks with sending held, keyboard picks past `pick: 2`, and listener rejection below the minimum or above the cap. `scripts/render-look-checks.mjs` renders both sets with none, two and four picked, the fourth held from sending with Send greyed and its over-limit line.

For over-limit boards, the full-size thumbnail and the looks' buttons, the offline maintainer capture command takes existing checked boards and looks forms and a new output directory:

```sh
PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" node tests/render-boards-actions.mjs --boards /absolute/boards.json --looks /absolute/looks.json --output /absolute/new/render-directory
```

It saves twenty 734px captures across both host stand-ins and both themes: boards with four ticked as a whole-card image and a footer viewport, looks with one and four ticked, and a tile row with its full-size thumbnail buttons. ChatGPT declares no cap; Claude declares 5,000px. Each capture records geometry, tick counts, visible action lines and disabled states, minimum text and measured thumbnail-to-tick gaps/targets in `record.json`. Unknown flags, private paths and output inside the worktree are refused. The command installs nothing and blocks external requests, serving fonts from the existing local pack.

To regenerate offline visual evidence with installed development packages, browser and local font pack:

```sh
PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" node scripts/render-board-checks.mjs --output /absolute/new/render-directory
```

This maintainer command requires a new absolute directory outside private paths. `--help` needs no configuration; unknown flags are refused. It writes forms, assembled Contact Sheet references/pages, card/reference PNGs at 390 and 734 in both themes, and `record.json` with measured sizes and intercepted font addresses. Font requests are fulfilled with local pack bytes at the public-map addresses; no external service is contacted. Inspect every tile (scroll captures include all rows), whole view, twelve-board variations page and display-only lock against Contact Sheet. Reference fonts embed the local pack; public provider bytes may differ and are not reverified offline.

The whole-board picture, independent thumbnail/checkbox clicks, native keyboard focus, own-page parity and unchanged full-view bytes have regression tests. `tests/whole-board-height.test.js` fails when any of the 32 measured pages reaches 5,000px, exceeds the input-element cap, changes the supplied input, hides a banner sentence or changes the shared split. `tests/whole-board-measurements.json` records the latest capture's heights, exact input counts and time spent drawing twelve thumbnails, separately from synchronous render/layout time. To repeat that capture offline with the installed browser and font pack:

```sh
PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" node tests/render-whole-board.mjs /absolute/render-directory
```

It writes all 32 page PNGs, a thumbnail detail, a full view opened from that thumbnail, and measurements. A hosted release must bundle the regenerated `engine/boards-lib.js` with `engine/boards.js`, `engine/engine.js`, `engine/style.css` and the existing `scripts/` from the same source revision.

## Troubleshooting

| Result | Response |
|--------|----------|
| `check` exits 0 with `ok: false` | Correct each named path; the exit code says the check ran |
| `fill` refuses | Correct the template, exact slot values or the filled field named by the problems |
| An input path is refused | Supply an absolute readable JSON file outside private input locations |
| A font does not load | Its sample uses a generic face; provide a valid permitted font URL if the face matters |
| A form cannot be shown | Correct the format and ask the chat to show it again |
| Delivery fails | Press the button again or copy the displayed answers into the chat |

If the calling request is ambiguous, the calling session clarifies before choosing its questions; the tool makes no such judgment.

## Success

A check reports every problem by path. A fill changes only tokens and returns a valid form. The page draws checked questions, accepts keyboard and pointer answers, and sends structured answers before their user message with wording appropriate to the host. Format commands write nothing and install nothing. `ask` returns one final result after cleaning up its listener and any browser host and profile it made or recovered, leaving a host on any other profile running. An unresolved startup or failed stop keeps the profile and reports a cleanup failure.
