# Render set

## The set

Run the installed scene renderer's `render --bundle <dir> --output <new dir>` four times, once per mode, with absolute paths and a separate output directory per mode. For every invocation pass `--viewport 390x664 --viewport 390x844 --viewport 844x390 --viewport 768x1024 --viewport 1440x900 --states top,25,50,75,end --runs 3`. Use no mode flag for normal mode, then use `--reduced-motion`, `--no-webgl` and `--no-javascript` for the other three invocations. Keep the shots and reports, including every run's reported noise-floor comparisons against run 1.

Run `handoff --bundle <dir> --output <new dir> --progress <0..1>` with all five viewport options at the cross-over progress where the last 3D pose lands on the still. Where that progress differs by viewport, pass each viewport with its own cross-over progress and output directory. Keep the canvas-only and still-only measurements from the same progress and viewport. For a closer look at a pair of renders, use `compare --a <png> --b <png> [--region x,y,w,h] [--diff <new png>]` on same-sized PNGs with absolute paths.

## What passes

- Reduced motion, no WebGL and no JavaScript show the still at full opacity with `data-scene-motion` unset.
- At end, the finished still shows.
- The hand-off report records the exact, colour, anti-aliased and below-cutoff pixel counts with the still's rectangle and any reported row counts.
- Anti-aliased edges are expected, and a fractional position can explain at most one row along a horizontal edge.
- Treat differences left after accounting for edge pixels, the noise floor and any one fractional row as convergence findings.
- No capture records a request to another origin.
- At every size and pose the scene leaves the supplied copy and actions uncovered in the page frame.

A missing render is an Audit finding.

Headless captures measure the preview's behaviour on the renderer's software GPU. Record the physical-device run owed, naming a device and the in-app browser where the destination calls for one.
