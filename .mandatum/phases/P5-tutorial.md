# P5: Interactive tutorial and rules reference

State: gated(OWNER: timed run)
Serves charter end-state line(s): 9 (tutorial, scripted timing and the owner's run), 13 (tutorial screenshots), scope line "an interactive tutorial and an in-game rules reference"; invariant 1 (legality from the engine only)
Preconditions (phases or facts that must hold first): P4 game page with the test hooks (`__duskline`) and e2e harness (tools/e2e/game.ts) passing; rules final (D-007) plus the D-011 outcome (lamp start E, SE or W). The tutorial derives the opening station from `DEFAULT_RULES.lampStart`, so it does not wait on that outcome.
Reviewed: refuter, 2026-11-30; ten findings, all fixed in this revision.

## Goal

A first-time player opens "Learn to play" from the new-game sheet or the menu and, on the
real board, is walked through the lamp, a move, a shadow capture, shadows adding up and
the Spire, and ends by finding the winning move in a set position. A scripted
run-through fits the charter's 120-second budget by its own formula, the rules sheet
agrees with the engine, and the owner can take the timed test.

## Tasks

Conventions: a step's "lamp station" means `lampAt(pos, 0)`, the station the coming move
is played under (the engine steps the lamp before Light's move). An "action" is one tap or
key press that changes state: a move is two (select, target), Next is one.

1. Write the tutorial script before any UI: `src/ui/tutorial-steps.ts`, a list of steps,
   each with its lines of text, a set position (board, lamp, side to move), the action
   asked (watch the lamp step via Next, or play a move) and the set of moves that complete
   it, written by hand. About six steps; the first step's position and its text take the
   opening station from `DEFAULT_RULES.lampStart`; the last is the check (find the move
   that takes the Spire), with at least two plausible wrong moves in the position.
   Acceptance: `tests/tutorial.test.ts`, committed together with the script and before
   the UI exists, `npx vitest run` exits 0, asserting for every step: (a) `result(pos)` is
   not over, and not over after each completing move except the check's; (b) each
   completing move is in `legalMoves(pos)` and does what the step says (capture steps
   capture the named piece; the check ends in a Spire win); (c) every other legal move does
   not; (d) the "shadows add up" step's piece is NOT captured under
   `{...DEFAULT_RULES, combine: 'max'}`; (e) any station named in a step's text equals
   `STATIONS[lampAt(pos, 0)]`; (f) the opening step's station follows `DEFAULT_RULES.lampStart`.
2. Timing by the charter's formula, before the UI: `scriptedSeconds(steps)` = 2 s per
   action (as defined above) + (words in every line shown) / 200 × 60 s.
   Acceptance: a test asserts `scriptedSeconds` at most 120 s and prints the figure;
   word counts come from the same `tutorial-steps.ts` the UI renders (no second copy).
3. Tutorial UI on /play/: a mode of the existing page (`?learn`, and a "Learn to play"
   button in the new-game sheet and menu), a text card per step, legal targets from the
   engine only; a wrong move in the check is refused before it is played (the piece does
   not move) and a hint shows; retry allowed. Skip available on every step except the
   check; Exit always. A visible timer starts at the first card and stops at the check's
   success, and its value is shown on the success card. A hook exposes the highlighted
   targets.
   Acceptance: `node tools/e2e/game.ts --only tutorial` (new test, after `npm run
   build:site`): completes the tutorial by touch at 390x844 and by keyboard at 1440x900;
   at every selection the highlighted targets equal `legal()` filtered to the selected
   piece; one wrong move in the check is refused (board unchanged); no Skip on the check
   step; each card's text equals the script's; the number of inputs the run makes on the
   scripted path equals the action count `scriptedSeconds` used.
4. Rules reference: the menu's "How to play" sheet checked against the engine; fix the
   awkward shadow sentence (P4 critique, defect 8) and "120 moves" (the limit counts
   plies, one per player turn).
   Acceptance: the engine exports `DIRECTIONS` (the 8 move directions) and
   `shadowLength(h)`; a test parses the #rules sheet in play/index.html and asserts its
   ranges, shadow lengths, number of directions, move limit, "add up" (combine `sum`) and
   "each round" (lampStep `round`) against `DEFAULT_RULES` and those exports, and fails on
   a changed value (checked once by mutating a copy in the test).
5. Screenshots (line 13, tutorial part): each tutorial step and the check's success at
   390x844 and 1440x900 by `tools/e2e/screens.ts`, plus retaken newgame and menu sheets;
   two critique passes; journal entry listing every defect and what was done.
   Acceptance: docs/screenshots/tutorial-*.png exist; journal p5-tutorial-screens lists
   at least one entry per screenshot.
6. OWNER gate: the owner's timed run (line 9): completes the tutorial in 120 s or less by
   the on-screen timer, then plays a legal game without help. Put to the owner on a
   decision sheet; record their words and their time.
   Acceptance: owner's words in the gate ledger with a time of 120 s or less; over 120 s
   is a fail recorded as such, and the steps are reworked.

## Exit criteria

- [ ] `tests/tutorial.test.ts` passes, including the scripted time at most 120 s (number printed and journaled)
- [ ] The full `node tools/e2e/game.ts` (after `npm run build:site`) passes, including the new tutorial test and the existing line-10 keyboard and touch games
- [ ] The rules sheet test passes against `DEFAULT_RULES` and the engine's exports
- [ ] Tutorial screenshots, retaken newgame and menu screenshots, and their defect journal entry exist
- [ ] Owner's timed run: 120 s or less on the tutorial timer and a legal game without help (owner's words recorded); recorded as the weaker test. NOT MET on a person: the owner did not run it and recorded an automated check instead (G-007, 2026-11-30); open for a real newcomer test after release

## Prohibitions

- No second copy of the tutorial text for timing or tests: one source.
- The UI does not decide legality or step completion; the engine and the script's written move sets do.
- No change to the rules or tunables to make a tutorial position work.
- Not raising the reading speed or dropping lines from the count to meet 120 s.
- No push, no deploy (P8).

## Gates this phase reaches

- OWNER: the timed tutorial run (charter line 9), at the end of the phase. It is the only gate.

## Unknowns

- Whether six steps fit 120 s: task 2 measures it from the script before any UI is built; if over, steps are merged, not the formula changed.
- Whether `vite.site.config.ts` serves `/play/?learn` without a new entry: a query string on the existing page, checked in task 3.
- Whether set positions can make exactly one move win in the check without looking contrived: task 1's test finds out immediately.

## Written output

Journal entries p5-tutorial-timing and p5-tutorial-screens; docs/rules.md section 7 updated with the shipped tutorial outline.
