# P1: 2.5D art pipeline spike

State: done (2026-11-30)
Serves charter end-state line(s): Definitions "Premium 2.5D" and "Phone profile"; 12c (frame time); Constraints (baking tool chosen in P1, build time only, output committed; every asset made in the project or licensed for an MIT repository)
Preconditions (phases or facts that must hold first): P0 done (piece set fixed: Stone h1, Pillar h2, Spire h3 on a 7x7 square board; lamp at 8 stations)

## Goal

We know how the table and pieces will be made and drawn, and that the result can meet the
frame budget. A baking tool is chosen, one placeholder board with the three piece shapes
is baked with real lighting, and a throwaway canvas page composites it with depth order,
contact shadows, a runtime lamp shadow for each of the 8 stations and one lift-arc-settle
move, measured on the phone profile. Nothing here is final art or identity (that is P2).

## Tasks

1. Choose the baking tool. Candidates: (a) a small path tracer written in this project
   (TypeScript in Node, primitives only: box, cylinder, cone, rounded edges; soft area
   light, one bounce, PBR-ish diffuse and GGX specular), no third-party code; (b) Blender
   Cycles, which is not installed and needs a download from outside npm and a RIGHTS
   answer (GPL program; its rendered images are not covered by the GPL).
   Acceptance: decision recorded with a 512x512 test render of one Spire from (a), the
   render time, and the RIGHTS status of (b).
2. Bake set: board tile(s) and the three pieces for both sides, at the camera angle the
   client will use, with alpha, at 1x and 2x, plus a separate ambient-occlusion contact
   shadow for each piece. The lamp's cast shadow is not baked (it moves every round).
   Acceptance: `npm run bake` regenerates every image deterministically (same bytes, or
   pixel difference under 1/255 mean, on a second run); total size of the set recorded.
3. Runtime shadow layer: for each of the 8 stations, draw each piece's cast shadow on the
   canvas (shape from piece height and direction from the engine's `shadowDir`), soft
   edged, under the pieces and over the board.
   Acceptance: a screenshot per station at 390x844; the darkened cells match
   `shadowMap` from the engine for a fixed position (a script compares cell by cell).
4. Compositor: depth-sorted draw, contact shadows, small parallax on pointer or tilt, and
   one move animated with lift, arc, overshoot and settle (spring), with a
   reduced-motion path that jumps in one frame.
   Acceptance: Playwright test runs a scripted 20-move sequence on the phone profile and
   records median and 95th-percentile frame times.
5. Measure against line 12c: median at most 20 ms, p95 at most 33 ms on the phone
   profile, and the baked set's transfer size against line 12b's 1.5 MB.
   Acceptance: journal entry with the numbers and the result file named.

## Exit criteria

- [x] Baking tool chosen and recorded as a decision (D-008, in-project tracer); no third-party tool, so no RIGHTS request.
- [x] `npm run bake` reproduces the placeholder set (20 of 20 images byte-identical across worker counts).
- [x] Runtime shadows match the engine's shadow map at all 8 stations (`tools/spike/measure.ts` exit 0).
- [x] Frame-time measurement on the phone profile meets 12c (median 8.3 ms, p95 9.8 ms; journal 2026-11-30-p1-art-pipeline-spike). Lighthouse on the spike page also passes 12a (100 / 97 / 96).
- [x] `npm test` and `npx tsc --noEmit` pass.

## Prohibitions

- No final art, no name, no mark, no palette or typography decisions (P2, owner).
- No real-time 3D scene, no Three.js, no WebGL unless 12c is missed and a decision says so.
- No downloaded models, textures, HDRIs or fonts. Geometry and materials are made here.
- No download outside the npm registry without the owner's RIGHTS answer.
- Engine (`src/engine/`) stays free of DOM and renderer imports.

## Gates this phase reaches

- RIGHTS, only if candidate (b) is wanted: installing Blender (GPL) as a build-time tool.
  Not needed if (a) reaches the bar.

## Unknowns

- Whether an in-project path tracer reaches a premium look for simple shapes. Cheapest
  test: task 1's single Spire render, judged against the Definitions line.
- Whether runtime soft shadows on canvas 2D fit 12c with 14 pieces at DPR 3 (renderer may
  cap DPR). Cheapest test: task 3 alone under 4x throttling before building task 4.
- Bake time per image on this machine (all cores).

## Written output

`docs/art-pipeline.md`: how images are baked and composited, the numbers from task 5.
Later the README build section.
