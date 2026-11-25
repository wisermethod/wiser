# Scene contract

## The bundle

- Put exactly `scene.html`, `scene.css`, `scene.js` and `record.json` in the bundle directory.
- In `scene.html`, an HTML fragment, give the single root the `data-scene` attribute and a class naming the scene. The scene class is the first class token on the root.
- Inside the root, include one `<canvas data-scene-canvas aria-hidden="true">`, the finished still marked `data-scene-still` and a text description marked `data-scene-description`.
- The page owns the heading, so the fragment carries no `<h1>`.
- Keep `<script>`, `<link>` and `<style>` out of the fragment. Omit `<noscript>`, `<iframe>`, `<object>` and `<embed>` elements, event-handler attributes and `srcdoc`.
- Scope every rule of `scene.css` under the root's class.
- Write `scene.js` as an ES module importing only `three` and `three/addons/...`, statically or by a literal `import('…')`. Exclude `DRACOLoader`, `KTX2Loader` and any loader that fetches a decoder.
- Set `data-scene-motion` on the root only while the script runs the scene.
- Keep the producer record in `record.json`.
- Use the root's bounding rectangle for scroll progress, `p = clamp((-rect.top) / (rect.height - innerHeight), 0, 1)`, with progress 1 at scroll 0 when the root is no taller than the viewport.

## The copy slot

- Where the page pins its copy inside the scene's stage, include one optional `<div data-scene-copy></div>` under the root, outside the canvas, still and description. Leave it empty except for whitespace text. The page may place its own `<h1>` there, and the fragment still carries none.
- Place the slot inside the same pinned box as the canvas so the copy stays with the mark while the stage is pinned.
- With a copy slot, clear the canvas to full transparency so the page's ground shows wherever the scene draws nothing.
- Name every element the stylesheet styles by a class or attribute the fragment carries.
- Scope the copy slot's positioning, sizing, insets, grid placement, opacity and transforms to the scene class in `scene.css`. Keep the stylesheet's selector subjects outside the slot's contents. The page styles its own copy.
- The module may read the slot's geometry and computed style. It may set custom properties on the root for the page's copy rules to read. Leave the slot and its descendants in place and preserve their content, attributes, classes and styles.

## Words the scene draws

- Draw every word and displayed figure the scene shows, such as a map's labels, from a literal text node in `scene.html`: one element per item under the root, outside the canvas, still, description and copy slot, each carrying a `data-scene-text` attribute whose value is the key the module matches on. The module reads each element's text at run time and may change its case or letter spacing for display, and nothing else about it. It holds no displayed word or figure as a string. Hide these elements visually in `scene.css` and from assistive technology, since the description says what the scene shows.
- Lettering that belongs to the member's mark, drawn from the mark's own paths or geometry rather than as text, is the mark, not a word. Name that mark in the record. A word traced into the mark's file that the member's supplied mark does not carry stays a word.

## Motion and loading

- Show the finished still by default and opt into motion only when reduced motion is off and a WebGL2 probe succeeds.
- Where the host admits a literal dynamic import, load three with `import('three')` after the probe succeeds and motion is allowed, otherwise import it statically and keep runtime motion gated by the same checks.

## Failure and change

- On WebGL context loss call `preventDefault()` and fall back to the still.
- On a change of motion preference preserve the page's height.
- Give the still and the scene the same reserved box and cross-fade with zero layout shift.
- Keep the still visible until the module runs.
- Where loading or startup fails, leave the still visible.

## Layout and access

- Unpin or compact a pinned scene when it exceeds the viewport.
- Size the scroll travel so a keyboard page step cannot skip the scene.
- Describe what the scene shows and where it ends in the root's text description and hide the canvas from assistive technology.

## What the code holds

- Keep absolute `http:`, `https:` and `//` addresses out of script strings and keep `import.meta` and run-time script element creation out of the module. Omit `eval` and `new Function`.
- Use what the page already holds without a second fetch.
- Remove all review hooks before the bundle is handed over.

## Colour

- Choose the colour management used by the scene and state it in `record.json` under `colour`.
- When porting a scene from before r152 that relies on three's legacy colour and light behaviour, set `THREE.ColorManagement.enabled = false` and `renderer.outputColorSpace = THREE.LinearSRGBColorSpace`, and multiply its legacy light intensities by `Math.PI` to retain that look.
- Verify the result on the scene's own materials and lights and carry the physical-device check as owed, since that setting was measured on one scene under a software GPU.

## The end state

- End on the finished still itself and prove convergence by comparing the last 3D pose at the hand-off with the still by pixel count.
