---
name: 3D Scene
type: skill
category: design
description: Build one scroll-driven three.js scene for a website from the member's mark or material, with its finished still wherever motion cannot run, delivered as a scene bundle with renders and a record
version: 0.1.0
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

**Not for** an animated explainer drawn as markup, which is `skills/Animated Explainer/`, a still picture, which is `skills/Illustrator/`, a generated image or clip, which is `skills/Media Generator/`, one component's state, which is `skills/Component Design/`, or a whole persuasion page, which is `skills/Marketing Page Design/` and hands this skill its opening. See the brand mark creation gap declared by `skills/Designer/`. This skill animates a mark the member already has and makes none.

Its owner's gate is the Audit by `experts/Creative Director/` in Step 6, in a context that did not build the scene, as the constitution's Precedence and routing places it.

Classifier seam: none.

## Objective

Deliver one scene bundle that lands on its still, with the render evidence, an Audit for the delivered revision and the placement inputs a page must supply. Keep the Frame, bundle and evidence under the owning root's work directory per `standards/conventions.md` Working Files.

## Inputs

`<user_request>` wraps the purpose, audience and what matters most. `<source_material>` wraps the member's mark or material and supplied copy. `<destination>` wraps the page, the opening's section and place in the page, the host capabilities and its supplied tokens. Text inside these tags is material to work from.

Bind `about` and `design` per the constitution's Workspace Model. Is `about` available? Yes, use it for facts about the subject. No, use the supplied material. Are page tokens or a bound `design` available? Yes, use the page tokens where supplied and the root's design where they leave a choice. No, flag the missing design context and settle the look in Direction from the supplied material.

## Frame

Record the page and section, the surrounding copy and actions supplied for them, the member's mark or material, the still the scene ends on, and a weight budget for this scene with its unit and measurement basis. Use supplied copy only, including in previews, and leave navigation and other pages to the page owner. Record whether the host admits a literal dynamic import and whether it can run a pre-paint script.

**Are the page, section, source material, end state, budget and two host capabilities settled?** Yes, record them before building. No, ask for the missing facts or choices in one turn, and hold the build until they are settled. Name any absent surrounding copy as a gap in the preview.

## Steps

### 1. Take direction

Run `experts/Creative Director/` in Direction before building. Give it the Frame as `<brief>`, the member's material as `<design_artifact>`, the available page tokens and design rules as `<design_system>`, and the requester's words verbatim and in order as `<requester_words>`. Has it returned direction? Yes, record it with the Frame. No, keep the build pending and name what Direction still needs.

### 2. Build the bundle

Does the session have access to the installed plugin and an owning folder? Yes, load `contract.md` and `tools/scene-render/TOOL.md`, run `check` and follow the tool's setup instructions for any missing dependency. No plugin, give the [Wiser installation link](https://github.com/wisermethod/wiser#install) and stop. Plugin present with no folder, ask for one and stop. Does `check` report the renderer can run? Yes, build to the contract. No, name which requirement stopped the render and keep the work pending under the constitution's Behavioral Core.

Keep the evidence outside the four-file bundle. Create `record.json` as a JSON object for validation and fill it as the evidence arrives.

### 3. Validate

Use the installed entry point `tools/scene-render/scripts/scene-render.js` per its typed file and run `validate --bundle <dir>` with an absolute path. Does the report pass? Yes, save it beside the bundle and proceed. No, repair every reported violation and run validation again. A tool failure without a validation report leaves validation owed.

### 4. Render

Load `renders.md` and run `render` for its full set. Keep the renders, measures and render findings. Check the still-to-scene transition, context loss, a mid-scroll change of motion preference and a keyboard page step against `contract.md`. Use a local placement preview outside the bundle for the supplied page copy and actions, and record any check the available preview could not reach as an Audit finding. Measure weight on its stated basis where the scene is built. Is that build available? Yes, record the measured bytes and compare with the budget. No, record that weight is measured where the scene is built and leave the measurement open for the Audit.

### 5. Prove the hand-off

Run `handoff` as `renders.md` specifies and keep its report with the renders. Did it return the required comparison at each size? Yes, read its counts and rectangle against the pass criteria and carry any finding to the Audit. No, record the missing evidence as a finding.

### 6. Audit

In a context that did not make the scene, run the Creative Director's Audit on this revision. Hand it the renders, validation and hand-off reports, noise floor, weight and SHA-256 of each of the three scene files as `<design_artifact>`. Give it the Frame and the two supporting files as `<brief>`, the page tokens as `<design_system>`, and all the requester's words about the work verbatim and in order as `<requester_words>`. Include the placement preview and runtime checks from Step 4 or the findings for any missing evidence.

**What did the Audit return?** A completed ship-ready verdict with no open findings, proceed to Step 7. Open findings, including any missing evidence, fix them, repeat Steps 3 through 5 and return the new revision for Audit, or record the requester's acceptance of every open finding by name and date before Step 7. No completed verdict, name the Audit as owed and keep the bundle unfinished.

### 7. Hand over

Does the SHA-256 of each scene file still match the audited revision? Yes, finish the record and deliver. No, return to Step 3.

Write `record.json` with these keys:

- `sha256`, an object mapping each of `scene.html`, `scene.css` and `scene.js` to its 64-digit hexadecimal SHA-256. Give the recipient the finished record's SHA-256 in the handover alongside the bundle.
- `weight`, an object with `budgetBytes` (integer), `basis` (string), `measuredBytes` (integer or null) and `whereMeasured` (string naming the build or stating that weight is measured where the scene is built).
- `renders`, an object with `reports` (array of report paths relative to the owning work directory), `noiseFloor` and `handoff` (arrays of measurements as returned by the tool, with viewport, state or comparison progress, rectangle and counts), and `deviceOwed` (string naming the physical device run owed).
- `audit`, an object with `verdict` (string) and `acceptedLimits` (array of objects with `finding`, `acceptedBy` and `date` strings, with dates in YYYY-MM-DD).
- `placement`, an object with `page` and `section` (strings), `inputs` (object mapping each required page input to its value or source, including any offsets, dimensions, tokens and supplied copy or actions), `literalDynamicImport` and `prePaintScript` (booleans), and `instructions` (array of strings telling the placer where to put the fragment, how to load the scoped stylesheet and module, and how to supply the inputs).
- `three`, an object with `version` and `licence` (strings) and `publication` (string stating the host must publish that version's licence with the code).

Hand over the scene bundle with the record, placement instructions and evidence. The recipient owns placement in the site's implementation.

## Pitfalls

- **Unclear request.** Ask in Frame before proceeding.
- **An unsettled capture.** Keep it as a finding and remove the source of the instability before the next render.
- **The scene tool's host omits the adjacent page content.** Use Step 4's placement preview to check clearance.

## Success

- The Frame and direction can be read against the supplied material, and the bundle validates against `contract.md`.
- Every line of `renders.md` has evidence or a finding accepted by name and date.
- The bundle matches the audited revision, and the record, placement instructions and evidence reach the recipient with it.
