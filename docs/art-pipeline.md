# Art pipeline

The table and pieces are rendered offline with real lighting and baked into images. The
browser composites them on a 2D canvas. There is no real-time 3D scene.

## Baking

`npm run bake` runs `tools/bake/bake.ts`, which renders every image with the path tracer
in `tools/bake/tracer.ts` across all cores and writes PNG files and `manifest.json` to
`public/art/`.

- Geometry is signed distance functions: rounded cylinders, cones and boxes. Nothing is
  downloaded.
- Light: one soft disc key light above and in front of the board, a sky term, one diffuse
  bounce and GGX specular. Materials are an albedo and a roughness.
- Camera: orthographic, 50 degrees above the table, looking north. One board cell is one
  world unit; 1x images use 64 pixels per cell, 2x images 128.
- Every pixel has its own seeded random sequence, so a bake gives the same bytes whatever
  the number of workers.
- Each piece has a colour sprite with alpha and a contact shadow sprite (ambient occlusion
  only). The lamp's cast shadow is not baked, because the lamp moves every round.

## Compositing

Per frame, back to front: the board image, the lamp marker, the shadow layer, then for
each piece from north to south its contact shadow and its sprite. The shadow layer is
redrawn only when the position or the lamp changes. Each piece's shadow is one of three
pre-blurred sprites (one per height), rotated to the direction away from the lamp and
laid on the ground plane. It starts at the piece's edge and covers the cells the rules
darken, so the drawn shadow and the engine's shadow map agree cell by cell.

Motion: a moved piece follows a spring on its progress (overshoot, then settle) and lifts
on an arc. With reduced motion it is at its target on the next frame. Pointer parallax
moves taller things slightly more than the board.

## Measurements (P1 spike, placeholder art)

From the journal entry `2026-11-30-p1-art-pipeline-spike`, phone profile (390x844,
pixel ratio 3, CPU throttled 4x, renderer pixel ratio capped at 2):

| Measure | Result | Bar |
| --- | --- | --- |
| Shadow cells against the engine, 8 stations | 0 mismatches | 0 |
| Median frame interval, 20 moves | 8.3 ms | 20 ms |
| 95th percentile frame interval | 9.8 ms | 33 ms |
| First load of the spike page | 884,684 bytes | 1.5 MB |
| Bake time, full set, 10 workers | 29.7 s | none |

The frame interval is bounded by the test machine's 120 Hz display. The CPU throttle
does not model a phone's GPU.
