# P5: Interactive tutorial and rules reference

State: planned
Serves charter end-state line(s): 9 (tutorial, scripted timing and the owner's run), 13 (tutorial screenshots), scope line "an interactive tutorial and an in-game rules reference"; invariant 1 (legality from the engine only)
Preconditions (phases or facts that must hold first): P4 game page with the test hooks (`__duskline`) and e2e harness (tools/e2e/game.ts) passing; rules final (D-007). The lamp-start answer to S-005 does not block: every tutorial position sets its own lamp station.

## Goal

A first-time player opens "Learn to play" from the new-game sheet or the menu and, on the
real board, is walked through the lamp, a move, a shadow capture, shadows adding up and
the Spire, and ends by finding the winning move in a set position. A scripted
run-through fits the charter's 120-second budget by its own formula, the rules sheet
agrees with the engine, and the owner can take the timed test.

## Tasks

1. Write the tutorial script before any UI: `src/ui/tutorial-steps.ts`, a list of steps,
   each with its lines of text, a set position (board, lamp station, side to move), the
   action asked (watch the lamp step, or play a move) and the set of moves that complete
   it, written by hand. About six steps; the last is the check (find the move that takes
   the Spire), with at least two plausible wrong moves in the position.
   Acceptance: `tests/tutorial.test.ts`, committed together with the script and before
   the UI exists: for every step, each hand-written completing move is in `legalMoves` of
   the set position and does what the step says (for the capture steps, `applyMove`
   captures the named piece; for the check, the result is a Spire win), and every other
   legal move does not (the check has exactly the written answers). `npx vitest run`
   exits 0.
2. Timing by the charter's formula, before the UI: a function `scriptedSeconds(steps)`
   = 2 s per action + (words in every line shown) / 200 × 60 s.
   Acceptance: a test asserts `scriptedSeconds` at most 120 s and prints the figure;
   word counts come from the same `tutorial-steps.ts` the UI renders (no second copy of
   the text).
3. Tutorial UI on /play/: a mode of the existing page (`?learn` and a "Learn to play"
   button in the new-game sheet and menu), a text card per step, legal targets from the
   engine only, a wrong move in the check is undone with a hint and may be retried; Skip
   and Exit always available; keyboard and touch both work.
   Acceptance: `node tools/e2e/game.ts --only tutorial` (new test): completes the
   tutorial by touch at 390x844 and by keyboard at 1440x900, makes one wrong move in the
   check and sees it refused, and asserts each card's text equals the script's.
4. Rules reference: the menu's "How to play" sheet checked against the engine and
   rules.md; fix the awkward shadow sentence (P4 critique, defect 8).
   Acceptance: a test parses the rules sheet in play/index.html and asserts its numbers
   (ranges 3/2/1, shadow lengths 1/2/3, move limit 120, eight directions) equal the
   engine's `DEFAULT_RULES`.
5. Screenshots (line 13, tutorial part): each tutorial step and the check's success at
   390x844 and 1440x900 by `tools/e2e/screens.ts`; two critique passes; journal entry
   listing every defect and what was done.
   Acceptance: files under docs/screenshots/tutorial-*.png; journal p5-tutorial-screens.
6. OWNER gate: the owner's timed run (line 9): completes the tutorial in 120 s or less,
   then plays a legal game without help. Put to the owner with a decision sheet;
   record their words and their time.
   Acceptance: owner's words in the gate ledger.

## Exit criteria

- [ ] `tests/tutorial.test.ts` passes, including the scripted time at most 120 s (number printed and journaled)
- [ ] The tutorial e2e test passes by touch and by keyboard
- [ ] The rules sheet test passes against `DEFAULT_RULES`
- [ ] Tutorial screenshots and their defect journal entry exist
- [ ] Owner's timed run: 120 s or less and a legal game without help (owner's words recorded); recorded as the weaker test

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
- Whether set positions can make exactly one move win in the check without looking contrived: task 1's test finds out immediately.
- If S-005 changes the lamp start, the tutorial's first step (the lamp's opening station) must state the new rule; the step reads it from `DEFAULT_RULES`.

## Written output

Journal entries p5-tutorial-timing and p5-tutorial-screens; docs/rules.md section 7 updated with the shipped tutorial outline.
