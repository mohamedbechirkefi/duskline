# 2026-11-30-p4-screenshots-critique

- **Date:** 2026-11-30
- **Commit:** 287d698 (uncommitted changes: yes)

# 2026-11-30-p4-screenshots-critique

- **Date:** 2026-11-30
- **Phase:** P4 (task 10, charter line 13 game part; task 3 shadow acceptance on the real page)
- **Commit:** 287d698 (uncommitted changes: yes: mark swap, lamp rim, end sheet, tools/e2e/screens.ts, tools/e2e/frames.ts)
- **Question or hypothesis:** Do the built game page's screens hold up at 390x844 and 1440x900 under two critique passes, and do runtime shadows on /play/ match the engine at all 8 stations?
- **Expected result:** Some layout defects at the phone width; shadows 0 mismatches (the renderer uses the engine's exact station directions). A surprise would be any shadow mismatch.

## Setup

```
npm run build:site && node tools/e2e/screens.ts          # 12 PNGs in docs/screenshots/
node tools/e2e/frames.ts --label smoke-under-selfplay-load --headless
```
Screens: new-game sheet, opening, mid-game (Lantern v Lantern, first seed from 11 still going at ply 22: seed 13), end (first seed from 12 ending on the Spire: seed 14, 72 plies), menu, rules; installed Chrome, headless. Two 400-game balance runs were using every core at the time.

## Result

- docs/screenshots/game-{newgame,opening,midgame,end,menu,rules}-{390,1440}.png (final set, after fixes).
- Shadows on /play/: 0 mismatches at all 8 stations (runs/p4-frames-smoke-under-selfplay-load.json). Valid under load: it is a pixel comparison, not a timing.
- Frame times in that file (median 16.7 ms, p95 16.7 ms) are NOT evidence for 12c: headless and the machine was loaded. 12c waits for a headed run on an idle machine.
- Checks after the fixes: `npx vitest run` 37 passed; `tsc` clean; contrast PASS; `node tools/e2e/game.ts --only keyboard,touch,reduced,storage --headless` E2E PASS (line 10 keyboard and touch, line 11, storage, line 3 no foreign request). The longtasks test (line 7) was not rerun: it times searches under throttling and needs an idle machine.

Defects found and what was done:

| # | Pass | Defect | Done |
| --- | --- | --- | --- |
| 1 | 1 | Phone: with the lamp at E, the lamp sits off the right edge of the screen and only a sliver shows (the core mechanic out of view) | Fixed: layout now fits the board and the lamp's whole rim (`FIT` in board.ts), not the board alone |
| 2 | 1 | Lamp at SE or SW sits on the board's corner cell (rim 4.3 with a round-ish rim put diagonals at 3.62, inside the frame at 4.0) | Fixed: near-square rim (k 0.9), RIM_X 4.45, RIM_Z 4.7; diagonals now at 4.28 and 4.52. Shadow directions at stations are unchanged (they use the engine's directions) |
| 3 | 1 | Desktop: lamp at E runs into the side column, glow over the Light card | Fixed by 1 |
| 4 | 2 | End sheet covers the board centre on both widths, so the winning capture cannot be seen | Fixed: sheet at the bottom on the phone, over the side column on desktop (400 px), lighter backdrop |
| 5 | 2 | Desktop end sheet at 340 px wrapped Rematch onto a second row | Fixed: 400 px, one row |
| 6 | 1 | Phone: about 250 px of empty space above and below the board; the board is width-bound | Open, for the owner's verdict: the fix for 1 shrank the phone board (cells about 40 css px, from about 47) to keep the lamp in view; filling the height needs a different layout (for example, strips moved into the empty space) |
| 7 | 2 | Header mark (the owner's playful mark, D-012) at 32 px: the hanging cord and the Stone are below a pixel or two | Open, owner's choice stands; noted for the verdict |
| 8 | 2 | Rules sheet: "a shadow away from the lamp, as long as the piece is tall" reads awkwardly | Open: P5 owns the rules text |

## What failed or surprised

The first capture's mid-game seed (11) ended at ply 9, so its "mid-game" was an end screen; the script now picks the first seed still going at ply 22. The lamp-in-view defect was not caught by any test: e2e drives the board through cell centres only.

## Interpretation

The screens are captured and two passes are logged; this is not the owner's look-and-feel verdict. 12c is not yet measured on the final page.

## Follow-ups

- Headed 12c run on an idle machine: `node tools/e2e/frames.ts --label final`.
- Rerun `tools/e2e/game.ts --only longtasks` on an idle machine.
- Defect 6 goes to the owner with the verdict.
