# Render set

## The set

Run the installed scene renderer's `render --bundle <dir> --output <new dir>` four times, once per mode, with absolute paths and a separate output directory per mode. For every invocation pass `--viewport 390x664 --viewport 390x844 --viewport 844x390 --viewport 768x1024 --viewport 1440x900 --states top,25,50,75,end --runs 3`. Use no mode flag for normal mode, then use `--reduced-motion`, `--no-webgl` and `--no-javascript` for the other three invocations. Keep the shots and reports, including every run's reported noise-floor comparisons against run 1.

For the placement preview, prepare a local HTML page outside the bundle with one `<div data-scene-slot></div>` at the scene's intended position. Use the page's available layout and tokens. Carry the supplied copy and actions into the page frame and mark each with `data-scene-keep-clear`. When the bundle has a copy slot, place that copy and those actions inside the host's `data-scene-slot` in page order, with the same marks. Run the same four render invocations with `--host <absolute .html file>` and new output directories. Keep the per-shot rectangles and overlap results. Carry any missing copy or action identified in Frame to Audit as a placement evidence gap.

Run `checks --bundle <dir> --output <new dir> --host <absolute .html file>` with the same five viewport options and absolute paths. Keep the runtime report.

Run `handoff --bundle <dir> --output <new dir> --progress <0..1>` with all five viewport options at the cross-over progress where the last 3D pose lands on the still, using the placement preview's `--host` page when the bundle has a copy slot. Where that progress differs by viewport, pass each viewport with its own cross-over progress and output directory. Keep the canvas-only and still-only measurements from the same progress and viewport. For a closer look at a pair of renders, use `compare --a <png> --b <png> [--region x,y,w,h] [--diff <new png>]` on same-sized PNGs with absolute paths.

## What passes

- Reduced motion, no WebGL and no JavaScript show the still at full opacity with `data-scene-motion` unset.
- At end, the finished still shows.
- The hand-off report records the exact, colour, anti-aliased and below-cutoff pixel counts with the still's rectangle and any reported row counts.
- Anti-aliased edges are expected, and a fractional position can explain at most one row along a horizontal edge.
- Treat differences left after accounting for edge pixels, the noise floor and any one fractional row as convergence findings.
- No capture records a request to another origin.
- On the host render, the scene root overlaps no `data-scene-keep-clear` element at any viewport, state or mode. Use the per-shot overlap results to prove copy and action clearance. This rectangle rule covers keep-clear elements outside the scene root.
- Every keep-clear element inside the copy slot has `drawnUnderCopy` canvas and still counts of 0 at every viewport, state and mode, with null where the layer capture was skipped. For each measured layer, use the sum of `colour` and `aa` as its count.
- At each viewport, WebGL context loss at progress 0.5 reports `motionBeforeLoss` as true. After the loss, `data-scene-motion` is unset, the still's opacity is above 0, the handler called `preventDefault()`, and there are no page errors.
- At each viewport, motion was set before switching to reduced motion at progress 0.5. The scrolling element's height differs from its pre-switch height by at most 1px at both post-switch measurements, after two animation frames and again after 500 ms. The still shows after the switch.
- At each viewport, one `PageDown` from scroll 0 changes the scroll position, and the reported progress after the step is above 0 and below 1. If the scene root is no taller than the viewport, record that as the reason for exempting it from this check.
- At each viewport, both layout-shift totals from load to settle are 0, across the page and inside the scene root.

A missing render is an Audit finding.

Headless captures measure the preview's behaviour on the renderer's software GPU. Record the physical-device run owed, naming a device and the in-app browser where the destination calls for one.
