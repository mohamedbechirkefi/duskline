# 2026-11-30-p3-engine-correctness

- **Date:** 2026-11-30
- **Commit:** ac519ca (uncommitted changes: yes)

- **Phase:** P3
- **Question or hypothesis:** Does the fast engine agree with hand counts (perft), with an independently written implementation of docs/rules.md over 2,000 random games, and with its own invariants over 10,000 random games (charter 4a to 4c)?
- **Expected result:** Full agreement. A surprise would be any disagreement with the reference on lamp timing (the first round under NW) or on the order of end checks (Spire, limit, stuck), the two places the rules text is least explicit.

## Setup

Node 22.21.0, Vitest. Six positions in `tests/positions.ts` with the hand reasoning written beside each. Reference implementation `tests/reference/rules-simple.ts` written by a fresh-context agent given only `docs/rules.md` and an API shape, told not to read `src/`, `tools/`, `spike/`, `runs/` or `tests/`; it lists twelve ambiguities it resolved in its header. Cross-check seed 4242; invariants seed 1.

## Result

| Position | perft 1 (hand) | perft 2 (hand) | perft 3 | perft 4 |
| --- | --- | --- | --- | --- |
| P1 two Spires | 5 | 25 | 170 | 1156 |
| P2 corner Stone | 12 | 142 | 2339 | 38323 |
| P3 blocked Pillar | 32 | (not hand) 678 | 20921 | 359902 |
| P4 Dusk to move | 11 | 55 | 760 | 5162 |
| P5 start | 41 | (not hand) 1671 | 76176 | 3468220 |
| P6 Spire capture | 5 | 68 | 353 | 6573 |

Every hand count matched the engine on the first run. The reference reproduces depths 3 and 4 at all six positions. 2,000 random games: move sets, captures, lamp station, positions and results agree on every ply. 10,000 random games: undo restores exactly, piece counts change only by enemy captures, no game passes 120 plies. Full suite 32 tests in 9.0 s.

## What failed or surprised

Nothing disagreed. One test-harness slip, not an engine fault: importing the pinned counts from the perft test file re-registered its tests in the cross-check file; the counts moved to `tests/positions.ts`.

## Interpretation

Lines 4a, 4b and 4c hold. The reference's reading of every ambiguity it listed (lamp steps at the start of each Light turn; spire, then limit, then stuck) is the engine's reading, so docs/rules.md is unambiguous enough for an independent reader on the points that matter to play. Limit: both implementations read the same text; a misreading shared by the text itself would pass.

## Follow-ups

Line 4d per level once the levels exist; the README rules section can quote docs/rules.md section 7.
