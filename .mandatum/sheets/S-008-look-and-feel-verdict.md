# Decision sheet S-008: your look-and-feel verdict (charter line 15), and the unused art

Date: 2026-11-30

For the owner. Each item can be answered with a letter or a sentence. S-007 (balance) is
still open and is separate from this sheet.

## What is ready

All screenshots below are from the final build (commit 081d517), at 390 px (phone) and
1440 px (desktop) wide, in `docs/screenshots/`:

- Landing page, six beats: `landing-1-night` to `landing-6-play`
- Game: `game-newgame`, `game-opening`, `game-midgame`, `game-end`, `game-menu`, `game-rules`
- Tutorial: `tutorial-1-lamp` to `tutorial-5-check` (with the picked and hint states), and `tutorial-done`

To try it yourself: `npm run build:site`, then `npx vite preview -c vite.site.config.ts`,
and open `/` and `/play/`.

Measured on that build (journal `p7-quality`, round 2):

| Line | Bar | Result |
| --- | --- | --- |
| 12a | Lighthouse mobile 90 / 95 / 95, every run | 100 / 100 / 100 on all six runs, both pages |
| 12b | at most 300 KB per page; game first load at most 1.5 MB | landing 233,939 B; game 240,360 B |
| 12c | frames: median at most 20 ms, p95 at most 33 ms | 8.3 ms / 9.8 ms, shadows 0 mismatches |
| 3 | no request to another origin, no cookies | none, 0 cookies; storage keys only the two documented |
| 10, 11 | keyboard game, touch game, reduced motion | pass |
| 13 | screenshots and defect journal | 46 files; journal `p7-screenshots` |
| 14 | originality.md | five games, claims to be the first of nothing |

A reviewer with fresh context went through the site and the screenshots and found 15
problems. 12 are fixed, and the fixes are checked by tests that failed before them. Among
them: a tutorial bug that broke a new game, share now includes an image of the final
board as the charter asks, and the shadow fall-off is now taught. Two problems wait on
you (A2, B1). One is open and minor: the focus test reads the app's state, not pixels.

## Part A: Blocking

### A1. Line 15: does the look and feel meet the quality bar?

- What it unblocks: closing P7. After that only P8 (release) is left, and every step of it is yours.
- **a.** Yes, as it stands.
- **b.** Yes, after the changes you list (I make them, retake the screenshots and measure
  again, then come back to you).
- **c.** No. Say what misses the bar. I will write a plan and bring it back before building.

### A2. Two open visual points from P4, for your verdict

- **Phone empty space.** On the game page at 390 px there is about 250 px of empty
  space above and below the board (`game-opening-390`). The board is sized by width so
  the lamp stays on screen.
  - **a. (recommended) Leave it.** The table's glow fills part of it, and filling it
    properly needs a different phone layout.
  - b. Move the player strips into the space next to the board. This is a layout change,
    about half a day, and the screenshots get retaken.
- **Header mark at 32 px.** Your playful mark loses its cord and Stone at this size.
  - **a. (recommended) Keep it.** This was your choice (D-012), and the favicon already
    uses the crisper mark.
  - b. Use the crisper mark in the 32 px header too, and keep the playful mark on the
    landing page.

## Part B: Gates reached

| Id | Gate | Exactly what would be done | Reversible? | Answer |
| --- | --- | --- | --- | --- |
| G-009 | DESTRUCTIVE | Add a step to `vite.site.config.ts` that deletes `dist/site/art/` and `dist/site/art-p2/` after each site build. That is about 2.2 MB of P1/P2 evidence art that no page loads. `public/art` and `public/art-p2` stay as they are. Without this, the 2.2 MB goes into the deployed site. Alternative: move the two folders out of `public/` and repoint the tools and journals. If approved, the build changes, so the measurements and screenshots are redone once more. | yes (remove the step) | |

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Share when the browser cannot share files | Copies the link and downloads `duskline.png` | Drop the download in the share handler (D-016) |
| Landing board on desktop | 160 px left inset so the lamp clears the text-side fade | `leftPad` in `src/site/landing.ts` |
| Beat 6 copy | "A step too far: Light's next move takes the Spire, and Light wins." | `src/site/beats.ts` |
| Tutorial step 3 | Adds "It is deepest next to the piece, one less on each square after." (scripted time 70.5 s) | `src/ui/tutorial-steps.ts` |

## Part D: For information

- Line 9 on a person is still recorded as NOT verified (your B1 answer to S-006). The
  tutorial is now about 4 s longer to read because of the fall-off line.
