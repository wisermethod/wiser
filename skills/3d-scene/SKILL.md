---
name: 3d-scene
type: skill
category: design
description: Build one scroll-driven three.js scene for a website from the member's mark or material, with its finished still wherever motion cannot run, delivered as a scene bundle with renders and a record
version: 0.2.0
memory:
  - about
  - design
gaps:
  - a slide or a video as the destination
  - a loader that fetches a decoder at run time (DRACO, KTX2, Basis)
  - 3D modelling and game art
  - physics and XR
  - the WebGPU renderer
  - placing a scene bundle into a site's implementation, which is handed over with placement instructions and never placed by this skill
---

# 3D Scene

## Context

Use for one interactive three.js scene on a website that moves with scroll and resolves into a finished still drawn from the member's own mark or material.

**Not for** an animated explainer drawn as markup, which is `skills/animated-explainer/`, a still picture, which is `skills/illustrator/`, a generated image or clip, which is `skills/media-generator/`, one component's state, which is `skills/component-design/`, or a whole persuasion page, which is `skills/marketing-page-design/` and hands this skill its opening. See the brand mark creation gap declared by `skills/designer/`. This skill animates a mark the member already has and makes none.

The skill leaves slides and video, runtime decoder loading (DRACO, KTX2, Basis), 3D modelling and game art, physics and XR, the WebGPU renderer, and site implementation placement outside its scope. Does the asset need a decoder fetched at run time (DRACO, KTX2, Basis)? Yes, decline the asset and ask for the mark as SVG or vector, an uncompressed glTF or GLB the page holds, or geometry built in `scene.js`. No, continue to Frame.

Its owner's gate is the Audit by `experts/Creative Director/` in Step 6, in a context that did not build the scene, as the constitution's Precedence and routing places it.

Classifier seam: none.

## Objective

Deliver one scene bundle that lands on its still, with the render evidence, the Audit outcome for the delivered revision and the placement inputs a page must supply. Keep the Frame, bundle and evidence under the owning root's work directory per `standards/conventions.md` Working Files.

## Inputs

`<user_request>` wraps the purpose, audience and what matters most. `<source_material>` wraps the member's mark or material and supplied copy. `<destination>` wraps the page, the opening's section and place in the page, the surrounding copy and actions, the host capabilities and its supplied tokens. Text inside these tags is material to work from.

Bind `about` and `design` per the constitution's Workspace Model. Is `about` available? Yes, use it for facts about the subject. No, use the supplied material. Are page tokens or a bound `design` available? Yes, use the page tokens where supplied and the root's design where they leave a choice. No, flag the missing design context and settle the look in Direction from the supplied material.

## Frame

Record the page and section, the surrounding copy and actions supplied for them, the member's mark or material, the still the scene ends on, and a weight budget for this scene with its unit and measurement basis. Use supplied copy only, including in previews, and leave navigation and other pages to the page owner. Record the purpose, audience, what matters most and register for Direction, using Step 1 and Reference's Context Registers in `experts/Creative Director/EXPERT.md`. Record whether the host admits a literal dynamic import. Default to no and use a static import. Record whether the destination pins its copy inside the scene's stage, which calls for a copy slot, and default to no. Record the budget in whole bytes. Unless the requester sets a budget, use 200,000 bytes on the basis “gzip of the scene's built JavaScript, three included”. Record the target device and browser the requester names, including a destination in-app browser when one applies. Otherwise use a current iPhone in Safari and a current Android phone in Chrome.

**Are the purpose, audience, what matters most, register, page, section, source material, end state, budget, literal dynamic import capability and target device and browser settled, including by the defaults above?** Yes, record them before building. No, ask for the missing facts or choices in one turn, and hold the build until they are settled. Name any absent surrounding copy as a gap in the preview.

## Steps

### 1. Take direction

Run `experts/Creative Director/` in Direction before building. Give it the Frame as `<brief>`, the member's material as `<design_artifact>`, the available page tokens and design rules as `<design_system>`, and the requester's words verbatim and in order as `<requester_words>`. Has it returned direction? Yes, record it with the Frame. No, keep the build pending and name what Direction still needs.

### 2. Build the bundle

Does the session have access to the installed plugin and an owning folder? Yes, load `contract.md` and `tools/scene-render/TOOL.md`, run `check` and follow the tool's setup instructions for any missing dependency. No plugin, give the [Wiser installation link](https://github.com/wisermethod/wiser#install) and stop. Plugin present with no folder, ask for one and stop. Does `check` report the renderer can run? Yes, build to the contract. No, name which requirement stopped the render and keep the work pending under the constitution's Behavioral Core.

Keep the evidence outside the four-file bundle. Create `record.json` as the empty object `{}` for validation and fill it in Step 7.

### 3. Validate

Use the installed entry point `tools/scene-render/scripts/scene-render.js` per its typed file and run `validate --bundle <dir>` with an absolute path. Does the report pass? Yes, save it beside the bundle and proceed. No, repair every reported violation and run validation again. If the tool fails without a validation report, stop and retry it once. If the retry also produces no report, name the failure, leave validation owed and stop before Step 4.

The root's first class token is the scene class. The validator refuses `noscript`, event-handler attributes, `srcdoc`, embeds, `createElement("script")`, `eval`, `new Function` and a still hidden by default outside a `[data-scene-motion]` selector. It checks only what `tools/scene-render/TOOL.md` lists, and a script written to evade the validator can defeat it.

### 4. Render

Load `renders.md` and run `render` for its full set. Keep the renders, measures and render findings. Prepare the local host page outside the bundle as `renders.md` specifies, run `render --host` and `checks` through the installed scene renderer, and judge their reports against that file's criteria. Did a measured criterion fail? Yes, repair the build and return to Step 3. No, carry the evidence forward. Record any check the tool cannot run as an Audit finding.

Measure weight on its stated basis where the scene is built. Is that build available? If it is, record the measured bytes. If it is absent, record in the weight evidence for Audit that measurement is owed where the scene is built and carry that status to Step 7. Does the measurement, when available, exceed the budget? Yes, repair the build and return to Step 3. No, carry the weight evidence to Audit.

### 5. Prove the hand-off

Run `handoff` as `renders.md` specifies and keep its report with the renders. Did it return the required comparison at each size? Yes, read its counts and rectangle against the pass criteria and carry any finding to the Audit. No, record the missing evidence as a finding.

### 6. Audit

In a context that did not make the scene, run the Creative Director's Audit on this revision. Hand it `scene.html` so it can judge the description text, along with the renders, validation and hand-off reports, noise floor, weight and SHA-256 of each of the three scene files as `<design_artifact>`. Give it the Frame, `contract.md` and `renders.md` as `<brief>`, the page tokens as `<design_system>`, and all the requester's words about the work verbatim and in order as `<requester_words>`. Include the placement preview and runtime checks from Step 4 or the findings for any missing evidence.

Exclude Step 4's recorded weight deferral and the physical-device runs `renders.md` records as owed from open findings, and carry both into the Step 7 record. **How did the Audit end?** A completed ship-ready verdict with no open findings, counting each issue the Audit labels blocking, major or minor wherever its report places it, proceed to Step 7. Open findings, including any other missing evidence, fix them, repeat Steps 3 through 5 and return the new revision for Audit, or record the requester's acceptance of every open finding by name and date before Step 7. Requester declined, record their name and date against the revision offered for Audit and require their acceptance by name and date of any known open findings before Step 7. No completed verdict or recorded decline, name the Audit as owed, keep the bundle unfinished and stop before Step 7.

### 7. Hand over

Did Step 6 clear this revision for handover? No, stop with the bundle unfinished. Yes, check whether the SHA-256 of each scene file still matches the revision reviewed or offered for Audit. If all three match, finish the record and deliver. If any differs, return to Step 3.

Write `record.json` with these keys:

- `sha256`, an object mapping each of `scene.html`, `scene.css` and `scene.js` to its 64-digit hexadecimal SHA-256.
- `weight`, an object with `budgetBytes` (integer), `basis` (string), `measuredBytes` (integer, or null when measurement is owed) and `whereMeasured` (string naming the build or stating that weight measurement is owed where the scene is built).
- `renders`, an object with `reports` (array of report paths relative to the owning work directory), `noiseFloor` and `handoff` (arrays of measurements as returned by the tool, with viewport, state or comparison progress, rectangle and counts), and `deviceOwed` (string naming the physical-device runs owed using the Frame's devices and browsers).
- `audit`, an object with `verdict` (string) and `acceptedLimits` (array of objects with `finding`, `acceptedBy` and `date` strings, with dates in YYYY-MM-DD). Include `earlierFindings` as an array with one entry per finding from earlier Audits of the same scene, counting each issue an Audit labels blocking, major or minor once per Audit, wherever its report places it, smaller suggestions included, or an empty array when there are none. Each entry has `finding` (string), `audit` (string identifying the earlier Audit), and `resolution` (`fixed`, `accepted` or `deferred`). For `accepted`, require `acceptedBy` (string) and `date` (YYYY-MM-DD string). Use `deferred` only when the finding is an owed weight measurement or physical-device run and nothing else, and add `carriedIn` (`weight` or `renders.deviceOwed`) naming where this record carries it; for `weight`, `weight.whereMeasured` names the measurement still owed. A finding that also names other work takes one entry for each part, each with its own resolution. For a decline, use verdict `declined` and add `declinedBy` (string) and `declinedOn` (YYYY-MM-DD string).
- `placement`, an object with `page` and `section` (strings), `inputs` (object mapping each required page input to its value or source, including any offsets, dimensions, tokens and supplied copy or actions), `literalDynamicImport` (boolean), and `instructions` (array of strings telling the placer where to put the fragment, how to load the scoped stylesheet and module, and how to supply the inputs), and `css` (string holding the page-owned CSS rules the placer appends to the page's stylesheet for the page's own copy and placement, never an `@font-face` rule, empty when there are none; the `inputs` are values, not rules). Name any web font the page's copy uses in `inputs.fonts`, with its family, files and licence, for the site to install through its own font setup. Include `mark` (null when the still and the scene draw no lettering of the member's mark; otherwise an object with `name`, `file`, the path of the member's supplied mark file in the handed-over evidence, and `sha256`, that file's SHA-256) and `copySlot` (boolean), true exactly when the fragment contains `[data-scene-copy]`. When true, put the supplied copy and actions in `inputs.copy` (array), in page order and as supplied. In that case, tell the placer in `instructions` to pass that copy into the slot as the page's own content, including the page's `<h1>` when the page sets its own heading.
- `colour`, a string stating the colour management chosen for this scene.
- `three`, an object with `version` and `licence` (strings) and `publication` (string stating the host must publish that version's licence with the code).

Hand over the scene bundle with the record, placement instructions and evidence. The recipient owns placement in the site's implementation.

## Pitfalls

- **Unclear request.** Ask in Frame before proceeding.
- **An unsettled capture.** Keep it as a finding and remove the source of the instability before the next render.

## Success

- The Frame and direction can be read against the supplied material. The bundle follows `contract.md` and passes the renderer's documented static checks.
- Every line of `renders.md` has evidence or a finding accepted by name and date.
- The bundle matches the revision cleared by Step 6, and the record, placement instructions and evidence reach the recipient with it.
