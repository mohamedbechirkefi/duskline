# 2026-11-30-p4-art-push-and-client-first-pass

- **Date:** 2026-11-30
- **Commit:** c6338ad (uncommitted changes: yes)

- **Phase:** P4
- **Question or hypothesis:** Can the owner's push (D-009: grained table, deeper shadows and specular, warm lamp glow, characterful mark) be met inside the existing tracer and compositor, within the byte budget, and does a first client pass meet lines 3, 10 and 11 (game half)?
- **Expected result:** Table grain needs procedural albedo in the tracer (no textures); board image grows past the P1 765 KB PNG unless re-encoded. A surprise would be a final set over 500 KB, or any e2e failure on first run.

## Setup

Tracer: value-noise fBm albedo for the table (`albedoAt`), limed ash planks (cathedral rings, limed pores, seams) and charcoal felt (fibre and mottle); a key-light pool that falls off across the table (board scene only); `p4` materials (porcelain and glaze roughness 0.13, frame 0.22, brighter key); carved Stone ring, Pillar band and capital, Spire collar and finial; contact shadows wider (0.36 to 0.63) and deeper (1.45 a^0.8). Bake 160 spp, 10 workers. Board re-encoded as WebP q 0.86 by installed Chrome (`tools/bake/webp.ts`). Client: `play/index.html`, `src/ui/` (board, app, ai-worker, sound, style), `vite.site.config.ts`. E2E: `tools/e2e/game.ts`, headed Chrome 1440x900 and 390x844 DPR 3 with touch.

## Result

- Bake: 20 images in 264.2 s; felt board 193.4 s. Final set 231,807 bytes (board 1x WebP 24,014, 2x WebP 62,956). P1 placeholder set rebaked at 96 spp: 20 of 20 files byte-identical to `public/art/manifest.json`.
- E2E first full run: PASS line 10 keyboard game (120 moves, ended by the limit, focus visible throughout); PASS line 10 touch game (120 moves); PASS line 11 reduced motion (6/6 moves at target on the next frame); PASS save and restore (5 moves, keys duskline.game and duskline.settings only, 0 cookies); PASS line 3 (no request to another origin). Line 7 (long tasks) not yet run: the CPU was busy with the P3 balance run.
- Build: play JS 22.87 kB (9.10 kB gzip), worker 6.18 kB, CSS 5.21 kB, fonts 43.05 kB.

## What failed or surprised

Critique pass 1 on captures at 390 and 1440 (docs/design/captures/game-*-wip.png):
1. Shadows looked like long bands across the board. Probed: a lone Pillar at d4, lamp SW, darkens exactly e5 (alpha 168) and f6 (122), nothing at g7. Correct by the rules; the bands are several pieces' shadows chaining on one diagonal. Kept; readability of shadow depth logged for P4 polish and P5.
2. The table image showed hard straight edges (top and bottom on phone, at the side column on desktop). Fixed: linear fades on all four edges plus the radial feather; on desktop the canvas runs under the side column and the board centres in the space left of it.
3. The last-move mark (persimmon at 16% over limestone) read as a brown stain, the same failure as the mark's old halo. Fixed: thin rings, moon dashed where the piece left, persimmon where it landed.
Pass 2: 2 and 3 confirmed fixed. Open: on phone the board leaves wide empty bands above and below; shadow depth hard to read where shadows chain.

The WebP board is 63 KB against the P1 PNG's 765 KB: the budget concern from P1 is gone.

## Interpretation

The push fits the in-project tracer without RIGHTS or new tools. The client meets lines 3, 10 and 11 (game half) on first pass; line 7, 12c on the final art, screenshots (line 13) and the owner's two choices (table: ash shipped, felt rendered; mark: approved or variant) remain.

## Follow-ups

Line 7 and 12c measurements on an idle CPU; phone layout spacing; shadow depth legibility; screenshot script for line 13; table and mark choices to the owner (docs/design/captures/table-ash-1x.png, table-felt-1x.png, mark-variant-compare.png).
