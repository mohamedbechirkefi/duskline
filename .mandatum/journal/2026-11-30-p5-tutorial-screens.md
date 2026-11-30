# 2026-11-30-p5-tutorial-screens

- **Date:** 2026-11-30
- **Commit:** 8bc73e7 (uncommitted changes: yes)

# 2026-11-30-p5-tutorial-screens

- **Date:** 2026-11-30
- **Phase:** P5 (tasks 3 to 5; charter lines 9, 10, 13)
- **Commit:** 8bc73e7 (uncommitted changes: yes: tutorial UI, rules sheet test, screens)
- **Question or hypothesis:** Does the tutorial UI run the script exactly (text, targets from the engine, refused wrong move, no Skip on the check, input count equal to the script's), and what do the screens show at 390x844 and 1440x900?
- **Expected result:** The e2e test passes after fixes; some card layout defects. A surprise: any target shown that the engine does not allow.

## Setup

```
npm run build:site
node tools/e2e/game.ts --only keyboard,touch,reduced,storage,tutorial --headless
node tools/e2e/screens.ts        # 34 PNGs: 12 game, 22 tutorial (11 per width)
npx vitest run
```
Headless installed Chrome; two balance runs were using every core.

## Result

- E2E PASS: tutorial by touch (390) and by keyboard (1440), 5 steps, 9 inputs on the scripted path (script counts 9), wrong check move refused with the board unchanged, highlighted targets equal to `legalMoves` at every selection, card text equal to the script; 7.2 s and 7.3 s on the tutorial timer (a script, not a person). Existing line-10 keyboard and touch games, line 11, storage and line 3 also pass.
- `npx vitest run`: 57 passed (tutorial 18, rules sheet 2 including six mutations that must fail).
- Screens: docs/screenshots/tutorial-{1-lamp,2-move,2-move-picked,3-capture,3-capture-picked,4-sum,4-sum-picked,5-check,5-check-hint,5-check-picked,done}-{390,1440}.png; newgame and menu retaken with the "Learn to play" buttons.

Defects and what was done:

| # | Pass | Defect | Done |
| --- | --- | --- | --- |
| 1 | 1 | Existing line-10 keyboard test failed 2 of 3 runs: "board not focused after start". Focus does reach the board, but only when the dialog's close event fires, after the dialog closes; under load the test read it first | Test waits up to 2 s for the board's focus and still fails if it never comes; 3 of 3 pass |
| 2 | 2 | Desktop success card: "Play a game" wrapped to two lines; the time showed twice (timer and text) | Buttons nowrap; timer hidden on the success card |
| 3 | 2 | Bottom label kept "move 1" after a tutorial move | renderChrome after each tutorial move |
| 4 | 1 | After a refused move the focus ring stays on the tapped empty cell | Left: it is the keyboard focus, shown where the player tapped |
| 5 | 1 | Phone: Undo is hidden in the tutorial, so the bottom row is lopsided (label and Sound only) | Open, minor; for the verdict |
| 6 | 1 | The check gives no on-board help counting shadow depth; the hint is text only | Open: the owner's timed run will show whether it is needed |

## What failed or surprised

Defect 1 was a flaky test, not caught in P4 because those runs happened to pass. The trace showed the order of focus in the new-game sheet was right (radio, Learn to play, Cancel, Start).

## Interpretation

Tasks 3 to 5 meet their acceptance lines. Charter line 9's real test is the owner's timed run (task 6), still open; the scripted timing (66.6 s by formula) is not a person.

## Follow-ups

- Owner's timed run (OWNER gate, line 9), on the next decision sheet.
