# 2026-11-30-p2-design-proofs

- **Date:** 2026-11-30
- **Commit:** 52d3213 (uncommitted changes: yes)

# p2-design-proofs

- **Date:** 2026-11-30
- **Phase:** P2
- **Commit:** 52d3213 plus uncommitted P2 work
- **Question or hypothesis:** Does the proposed identity (night table, limestone board, bone and ink pieces, one persimmon lamp) read as warm and tactile, distinct from Hivzz at a glance, and legible at phone and desktop widths?
- **Expected result:** A night palette risks reading cold; the lamp's warmth has to carry the quality bar's "warm, tactile".

## Setup

Material set `p2` in `tools/bake/tracer.ts`, baked at 160 spp into `public/art-p2/` (20 images, 1,043,456 bytes, 55.1 s; reproduced byte-identically on a second bake). Spike page with `?set=art-p2&theme=p2`. Captures by `tools/design/capture.ts` (headless installed Chrome) at 390x844 (pixel ratio 3) and 1440x900 (pixel ratio 2) into `docs/design/captures/`. Contrast by `tools/design/contrast.ts`: CONTRAST PASS, lowest pair Mist on Ink 6.01.

## Result

Critique pass 1 on the first proofs (cool key light, navy glaze, 0.22 wash):
- the whole scene read cold and clinical, blue-grey plastic, against the quality bar's "warm";
- Dusk pieces saturated navy, toy-like, merging with the ground;
- the lamp read as a small sunset dot, not the light source;
- contact shadow grain visible.
Done: warm-neutral key with only the sky cool, warmer limestone, deeper and less saturated ink glaze, lamp wash 0.55 soft-light plus a far-side falloff, contact sprites at 4x samples.

Critique pass 2 on new proofs (`proof-1440-station1.png`, `proof-390-station6.png`): warm stone under a visible lamp, far side falling into night, no Hivzz colour present. Left for P4: rim light on pieces facing the lamp; the lamp orb is still small.

Plan page pass 1 (`plan-1440.png`, `plan-390.png`): the mark vanished on the night page and was unreadable at 16 px; swatch labels and the contrast line wrapped mid-item; the phone proof shows the spike's layout. Done: mark redrawn larger on an Ink tile; labels on two lines; contrast as a wrapping list; caption says "spike layout". Pass 2 (`plan-390-marks.png`, `plan-390-swatches.png`, `plan-390-header.png`): mark legible at 192, 64, 32 and 16 px; swatches clean; header date line shortened to stop an orphan.

Side effect found: raising contact samples changed six placeholder sprites, so `npm run bake` no longer reproduced the committed `public/art/`. Rebaked and confirmed byte-identical on a second bake. A headless re-measure then overwrote cited P1 evidence (INCIDENTS.md, G-004); that run's own result: shadows 0 mismatches at 8 stations, median and p95 16.7 and 16.8 ms (60 Hz headless), first load 881,533 bytes.

## What failed or surprised

The first material proof failed the quality bar outright; the fix was lighting, not colour. The lamp halo in the mark (persimmon at 25% over ink) reads slightly brown.

## Interpretation

The identity is distinct from Hivzz (no brown, gold, bee, leaf or hexagon; different typefaces) and the warm-lamp-on-cool-night split gives the quality bar's warmth one meaning. Limits: every judgement here is mine; the owner has not seen it (field rule 13). The proofs use placeholder shapes, and fonts are preview copies awaiting RIGHTS.

## Follow-ups

- Sheet S-004 to the owner: name, mark, plan, fonts (RIGHTS).
- P4: rim light, larger lamp orb, final shapes.
