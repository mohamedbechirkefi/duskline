# 2026-11-30-p5-tutorial-timing

- **Date:** 2026-11-30
- **Commit:** eb34d95 (uncommitted changes: yes)

# 2026-11-30-p5-tutorial-timing

- **Date:** 2026-11-30
- **Phase:** P5 (tasks 1 and 2; charter line 9 scripted timing)
- **Commit:** eb34d95 (uncommitted changes: yes: the script and its tests, committed together right after)
- **Question or hypothesis:** Can five steps (lamp, move, capture, shadows add up, check) be written so that the engine confirms each one exactly, and does the scripted run fit 120 s by the charter's formula?
- **Expected result:** About 60 to 80 s. Over 100 s would be a surprise.

## Setup

```
npx vitest run tests/tutorial.test.ts --reporter=verbose
```
Script: src/ui/tutorial-steps.ts (the one source for UI, tests and timing). Formula: 2 s per action (one tap or key press that changes state: a move is 2, Next is 1) plus all words shown (titles, lines, the closing line; the wrong-move hint is off the scripted path) at 200 words per minute.

## Result

- 18 tests pass. TUTORIAL TIME 66.6 s (9 actions, 162 words).
- Capture step (lamp S): exactly two legal moves take the Stone, both written. Sum step (lamp W): exactly one move takes the Pillar, and under `combine: 'max'` it does not. Check (lamp N): exactly one legal move wins (Pillar (5,3) to (3,3), shadows 2 + 1 on the Spire); wrong moves by the Pillars and Spire are at least two (Pillar (3,4) to (3,3) gives only 2).
- Mutation check: moving the sum step's lamp from W to S made 2 tests fail (the capture set and the named station); restored, 18 pass.

## What failed or surprised

Nothing failed on the first run of the positions; the mutation check was run to make sure the tests could fail.

## Interpretation

The script is engine-correct and fits the budget with about 53 s to spare by the formula. The formula is not a person: the owner's timed run (line 9) is the test that counts, and it is the weaker one.

## Follow-ups

- Task 3: the tutorial UI and its e2e test, which must count the inputs on the scripted path and match 9.
