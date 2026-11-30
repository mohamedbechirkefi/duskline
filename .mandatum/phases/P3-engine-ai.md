# P3: Engine and AI to release quality

State: done (2026-11-30): line 8 first-player share missed and accepted by the owner (S-007 a, D-017)
Serves charter end-state line(s): 4 (a to d), 5, 6, 8
Preconditions (phases or facts that must hold first): P0 done (rules final, D-007; charter A-1)

## Goal

The engine is proven correct by tests a stranger can run (perft, an independent second
implementation, invariants over 10,000 games), and the AI ships three named levels whose
ladder, speed and balance meet charter lines 6 and 8, with the run logs in `runs/` and the
numbers in the journal.

## Tasks

1. Perft (4a): a `perft(s, d)` in the engine; at least six fixed positions with counts at
   depths 1 to 3 (or 4); depth 1 counts and one depth-2 count per position checked by hand
   and the hand count written in the test.
   Acceptance: `npx vitest run tests/perft.test.ts` passes; the hand counts are in comments.
2. Independent reference implementation (4b): `tests/reference/rules-simple.ts`, written
   by a fresh-context agent from `docs/rules.md` alone, without reading `src/engine/`.
   Slow and literal (objects, no bit tricks). A test plays 2,000 random games and compares,
   every ply, the legal move set, the captures, the lamp station and the result.
   Acceptance: `npx vitest run tests/crosscheck.test.ts` passes; any disagreement found on
   the way is traced to the rules text and fixed in whichever side is wrong (journal).
3. Invariants at 10,000 games (4c): undo restores exactly, piece counts conserved (no
   piece appears, a piece leaves only by capture), every game ends within the limit.
   Acceptance: the test runs 10,000 games and passes inside `npm test`, under 60 s.
4. AI: transposition table, better move ordering, and the three levels as data
   (`LEVELS` in `src/engine/ai.ts`): name, node budget, depth cap, noise. Every AI move at
   every level is legal (4d).
   Acceptance: AI test covers each level; the strengthened search at the 8000-node base
   scores at least 50% against the P0 search (no regression) over 200 games.
5. Speed (6): the top level's time per move, p95 over the measured positions (positions
   from top-level self-play, at least 200), on this Mac in Node and in headed Chrome, and
   on the phone profile (worker timings x4 if per-worker throttling is unavailable, as the
   charter allows).
   Acceptance: desktop p95 at most 2.0 s and phone-profile p95 at most 5.0 s, logged to
   `runs/p3-speed-*.json`.
6. Ladder (6): each adjacent pair, 200 games from randomised openings (2 to 4 random
   plies), colours alternated, at the shipped budgets.
   Acceptance: stronger level at least 65% (draw = half), at least 150 decisive, both pairs;
   logs `runs/p3-ladder-*.json`.
7. Balance (8): 400 top-level self-play games after 2 to 4 random plies, distinct games
   counted.
   Acceptance: Light 42 to 58% of decisive, draws at most 15%, median 20 to 80 plies;
   log `runs/p3-balance-*.json`.

## Exit criteria

- [x] 4a: perft at six or more positions, shallow counts checked by hand (test passes)
- [x] 4b: 2,000-game cross-check against the independent implementation (test passes)
- [x] 4c: 10,000-game invariants (test passes)
- [x] 4d: every AI move at every level legal (test passes)
- [x] 5: engine import boundary test passes
- [x] 6: both ladder pairs at least 65% and 150 decisive; top level p95 at most 2.0 s desktop, 5.0 s phone profile
- [ ] 8: 400-game balance within all three bounds, distinct games reported. s323: draws 1.0% and median 55 pass; Light 41.16% misses 42%; S-005
- [x] Journal entries for every run, including failed ones (p3-engine-correctness, p3-ladder-balance-speed); `npm test` passes

## Prohibitions

- No rule changes. The rules are final (D-007, A-1). If line 8 fails at the top level,
  the numbers go to the owner; a balancing rule is the owner's call.
- No rerunning a failed measurement with a new seed to get a pass. A changed AI or level
  is a new configuration, fixed in writing (decision) before its run.
- The engine stays DOM-free.

## Gates this phase reaches

None expected. A line-8 failure at the top level would go to the owner as a decision
sheet (balancing rule or level change).

## Unknowns

- Whether a much deeper top level changes game length or first-player share (line 8 was
  measured only at 8000 nodes / depth 3). Cheapest test: 100 top-level games first.
- Whether the middle-to-top pair reaches 65%: the doubled-node gradient flattened at
  higher budgets (62.75%). A gap of two or more plies is the plan.
- Per-worker CPU throttling in Chrome over CDP: if unavailable, worker timings x4.

## Written output

Journal entries `p3-*`; the README's "AI levels" section drafted at the end of the phase
(numbers from the run logs).
