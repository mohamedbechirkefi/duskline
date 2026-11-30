# 2026-11-30-p1-art-pipeline-spike

- **Date:** 2026-11-30
- **Commit:** c1b21f9 (uncommitted changes: yes)

# p1-art-pipeline-spike

- **Date:** 2026-11-30
- **Phase:** P1
- **Commit:** c1b21f9 plus uncommitted P1 work (tools/bake, spike/, tools/spike/measure.ts)
- **Question or hypothesis:** Can an in-project path tracer bake the table and pieces with real lighting, and can a 2D canvas composite them with a runtime lamp shadow at all 8 stations within line 12c on the phone profile and within 12b's transfer budget?
- **Expected result:** Written before the first measurement run in `runs/p1-expectation.txt`: shadows match the engine with zero mismatches; median frame interval at most 20 ms and p95 at most 33 ms; the 2x set about 0.93 MB, no off-origin requests.

## Setup

Node 22.21.0, 10 workers. Tracer `tools/bake/tracer.ts` (D-008). Set: board and 3 pieces x 2 sides plus 3 contact (ambient occlusion) sprites, at 1x (64 px per cell) and 2x, 96 samples per pixel. Spike page `spike/` built by Vite 8.3.8. Measurement `tools/spike/measure.ts`: installed Google Chrome through playwright-core 1.65.1, headed, 390x844, deviceScaleFactor 3, CDP CPU throttling 4x, renderer pixel ratio capped at 2, 20 random legal moves (seed 5) with spring animation. Shadow check: position = new game plus 14 random plies (mulberry32 2026); a cell counts as dark at alpha 40/255 or more at its projected centre. Lighthouse 13.6.0, mobile defaults, on `vite preview`.

```
npm run bake
npm run build && node tools/spike/measure.ts
```

## Result

- Test render `runs/p1-test-spire.png`: 512x512, 256 spp, 9.98 s, 91,529 bytes.
- Determinism: a second bake with 7 workers instead of 10 gave 20 of 20 images byte-identical (sha256).
- Bake time for the set: 29.7 s. Set size: 1,108,274 bytes (1x 235,177; 2x 873,097, of which board@2x 765,456).
- Shadows (`runs/p1-frame-times.json`): zero mismatches at all 8 stations; lit cells max alpha 0, dark cells min alpha 92 to 103. Screenshots `runs/p1-shadows/station-*.png`.
- Frames over 1,700 frames: median 8.3 ms, p95 9.8 ms, max 10.4 ms. JS draw submission median 0 ms, p95 0.2 ms.
- Reduced motion: 5 moves took 5 frames.
- First load of the spike page at DPR 3: 884,684 bytes, zero off-origin requests.
- Lighthouse mobile on the spike page (`runs/p1-lighthouse-spike.json`): Performance 100, Accessibility 97, Best Practices 96; LCP 0.9 s, TBT 0 ms, CLS 0, 861 KiB.

## What failed or surprised

- The first run's NE screenshot looked wrong (shadows far longer than expected). A three-piece debug position showed the cell grid was exact: on a diagonal, h cells are h x 1.41 on the ground, so a Spire's shadow runs well off the board. My expectation was wrong, not the renderer.
- Two real visual defects in the first screenshots: contact sprites left a visible rectangle around each piece (ambient occlusion not yet zero at the sprite edge), and the shadows read as thin sticks. Fixed by a radial fade in the bake and a wider shadow sprite; the measurement was rerun and the numbers above are from the rerun.
- The first run had one 150.5 ms frame (the first throttled frame); the rerun's max is 10.4 ms.
- Contact ambient occlusion shows grain at 96 spp. Final art needs more samples there.

## Interpretation

The pipeline meets 12c with a wide margin on this proxy and fits 12b, so the stop rule "Rendering" does not apply. Limits: the frame interval is bounded by this Mac's 120 Hz display, so it shows frames kept, not headroom; canvas raster runs on the GPU, so the JS draw time understates the real cost; the phone profile throttles the CPU, not the GPU, so a real mid-range phone's GPU is not modelled (charter assumption "Phone testing"). The art is placeholder; final art with more pieces of detail and more samples will change sizes, not the method. Board@2x at 765 KB is most of the budget: P4 should encode it as WebP or JPEG (no alpha needed outside the frame) before adding fonts and sound.

## Follow-ups

- P2: materials, palette and lamp look in the design plan; the tracer takes albedo and roughness only.
- P4: board image encoding to cut transfer; raise contact spp; reuse `tools/spike/measure.ts` for line 12c with final art.
