# 2026-11-30-p7-screenshots

- **Date:** 2026-11-30
- **Commit:** 081d517 (uncommitted changes: yes)

# 2026-11-30-p7-screenshots

- **Date:** 2026-11-30
- **Phase:** P7 task 5 (charter line 13)
- **Commit:** 081d517 (final build); log runs/p7-screens-log-2.txt (SCREENS DONE 46)
- **Question or hypothesis:** Do the 46 screenshots (23 screens x 390 and 1440) from the final build show any overlap, clipping, cut-off text or wrong state?
- **Expected result:** Few defects. The open P4 defects 6 to 8 still show, since they wait on the owner.

## Setup

`node tools/e2e/screens.ts` on the final build, which writes docs/screenshots/*.png. There were three takes this phase: round 1 on 6e70496, a check take into the scratchpad after the CSS fixes, and round 2 on 081d517, which is committed. Two critique passes by me. A third reading by the refuter, with fresh context, covered every file of the check take.

What each reader saw: I viewed 11 files one by one, across the three takes (game-opening-390, game-midgame-1440, game-end-390 and -1440, game-newgame-1440, game-rules-390, landing-1-night-390, landing-4-capture-1440, landing-6-play-1440, tutorial-3-capture-390, tutorial-5-check-hint-390) plus a crop of one dialog corner. The refuter viewed all 46 of the check take. The other 35 files of the committed set were not viewed one by one by me.

## Result

| # | Files | Pass | Defect | Done |
| --- | --- | --- | --- | --- |
| 1 | game-end-1440 | 1 | End sheet overlapped the side column; the column showed, clipped, above and below it | Side column hidden while the end sheet is open (44ea0ce) |
| 2 | game-end-390 | 1 | Controls bar (Undo, Sound) showed round the sheet's lower corners | Controls hidden while the end sheet is open (44ea0ce) |
| 3 | game-end-390, -1440 | 2 | Sheet shadow clipped to a square edge by the dialog box | `#end { overflow: visible }` (44ea0ce); crop checked |
| 4 | landing-6-play-1440 | refuter | Lamp at SW dimmed by the canvas's 160 px left fade | Board laid out with a 160 px left inset on desktop (081d517) |
| 5 | landing-5-spire, landing-6-play (both widths) | refuter | The Spire capture happened with no words | Beat 6 opens with "A step too far: Light's next move takes the Spire, and Light wins." |
| 6 | tutorial-1-lamp (both) | refuter | Status bar said NW while the board showed the lamp at W | Status shows the standing lamp on the lamp step |
| 7 | tutorial-2-move (all four) | refuter | "a lit square" for the move targets, in a game about light and shadow | "a marked square" |
| 8 | tutorial-3-capture (all four), game-rules (both) | refuter | The shadow fall-off (one less per square) was never taught | Taught in step 3 and the rules sheet; the draw and "moves" added to the sheet |
| 9 | game-opening-390, game-midgame-390, game-end-390, tutorial-*-390 | 1 | P4 defect 6: about 250 css px empty above and below the phone board | Open, for the owner (S-008) |
| 10 | every file at 390 and 1440 | 2 | P4 defect 7: header mark loses its cord and Stone at 32 px | Open, owner's choice (D-012), noted on S-008 |
| 11 | game-rules (both) | 1 | P4 defect 8: awkward shadow sentence | Fixed by 8 (sentence rewritten) |
| 12 | all other files | 1, 2, refuter | none seen | none |

## What failed or surprised

The P4 and P6 screenshot passes missed both end-sheet overlaps. Those passes looked at the board and not at the dialog's edges.

## Interpretation

Line 13 holds at 081d517: 46 files from the final build, with a defect table that covers every file. Two items stay open for the owner's verdict.

## Follow-ups

S-008: phone empty space and the 32 px mark.

## Round 3 (build d55965e, after the owner's S-008 answers)

Retaken with `node tools/e2e/screens.ts` on the d55965e build: `runs/p7-screens-log-3.txt`, ending in "SCREENS DONE 46".
Compared pixel by pixel with round 2, counting only the area below the header: every 1440 file and every landing file is unchanged (0.00%, except tutorial-3-capture-picked-1440 at 0.14% and tutorial-5-check-picked-1440 at 0.10%, the pick ring's breath). The phone game and tutorial files changed by 0.9 to 16.7%. That is the intended change.

Empty night on the phone, measured as rows between the header and the controls whose mean colour is within 6 levels of #141a33 (script in the session scratchpad, rule as stated):

| File | Round 2 | Round 3 trial at 0.75/1.0 | Round 3 final |
| --- | --- | --- | --- |
| game-opening-390 | 254 px | 155 px | 101 px |
| game-midgame-390 | 365 px | 192 px | 133 px |
| game-end-390 | 23 px | n/a | 55 px (more of the dimmed backdrop now reads as night; the Light strip now shows above the sheet) |

| # | File(s) | Pass | Defect | Status |
| --- | --- | --- | --- | --- |
| 9 | game-*-390, tutorial-*-390 | 1, 2 | P4 defect 6: empty space above and below the phone board | Fixed (owner S-008 A2): the table's wood continues to the stage edges, darkening away from the board, and the strips sit against the board's fit box. A first try that only moved the strips just moved the empty bands outside them, and the top strip's backing cut a hard edge through the glow. Rejected; both fixed in the final version |
| 10 | every file, header | 1, 2 | P4 defect 7: header mark unreadable at 32 px | Fixed (owner S-008 A2): both headers use the crisp mark (favicon.svg) |
| 13 | game-*-1440 (side column) | 2 | The keys hint wraps between "U" and "undo" | Open, minor. Already present in round 2 (the 1440 files are unchanged). Not fixed, because the owner asked for one re-measure; a non-breaking space would mean another full round |
| 14 | all other files | 1, 2 | none seen | none |

Line 13 holds at d55965e.
