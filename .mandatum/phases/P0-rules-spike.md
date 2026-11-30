# P0: Rules spike for the moving lamp

State: done (2026-11-30)
Serves charter end-state line(s): 6, 8, 9 (learnability), 14; stop rules "Rules, measured" and "Originality"
Preconditions (phases or facts that must hold first): charter approved (G-001, 2026-11-30)

## Goal

The exact rules of the moving-lamp game are written down, implemented in a small pure
TypeScript engine with tests, and measured by self-play. After this phase we know whether
the ruleset is balanced, decisive and has a skill gradient, and that it is not a copy of
a published game. Nothing visual is built.

## Tasks

1. Originality search for the seed.
   Acceptance: journal entry `originality-moving-lamp` names the closest games and states
   whether any matches both core mechanic and win condition. (Done 2026-11-30: none does;
   SOLSTICE and Long Shadow share the seed.)
2. Write the rules as a one-page spec, `docs/rules.md`, with every tunable named
   (board size, army, heights, movement, shadow combination, win, move limit, lamp start).
   Acceptance: the spec answers, for any position, which moves are legal and which
   pieces are captured; the engine tests cite its sections.
3. Project skeleton: Node 22 in `.nvmrc`, TypeScript, Vitest; `src/engine/` with no
   imports outside itself.
   Acceptance: `npm test` passes; a test fails if `src/engine/` imports anything outside it.
4. Engine: state, legal moves, apply/undo, shadow map, captures, end of game.
   Acceptance: hand-checked unit tests for shadows (each of 8 lamp stations), captures,
   movement blocking, win and limit; 1,000 random games with apply-then-undo restoring the
   position exactly and every game ending within the move limit.
5. Search AI: alpha-beta with a fixed node or depth budget and seeded noise.
   Acceptance: every AI move is in the legal list (test).
6. Self-play harness across all cores, with 2 to 4 random opening plies.
   Acceptance: reproducible from a seed; writes a JSON result file under `runs/`.
7. Measure the proxies on 200 games each: (a) balance at the base budget (first player
   wins 42% to 58% of decisive games, draws at most 15%, median length 20 to 80 plies);
   (b) skill gradient (doubled budget scores at least 65% against base).
   Acceptance: journal entry per run with the result file named.
8. Tune (at most three iterations, details only, never the seed) if a proxy fails.
   Acceptance: each iteration is a decision with the numbers before and after.
9. `docs/originality.md` drafted: five closest games, what this one does differently,
   no "first" claims.
   Acceptance: file exists and passes `mandatum prose`.

## Exit criteria

- [x] `docs/rules.md` is complete and matches the engine (tests cite it).
- [x] `npm test` passes from the repository with Node 22.
- [x] Balance and skill-gradient proxies pass on 200 games each, result files and journal entries exist. Met as accepted by the owner (S-003 b, D-007): balance at 8000 nodes (s71: 47.2%, 3.5% draws, median 66); gradient by one extra ply (95.5%). The doubled-node bar is recorded as missed (62.75%).
- [x] Originality journal entry and `docs/originality.md` exist; no published game matches both mechanic and win condition.
- [x] Rules decision recorded (D-007) with the final tunables.

## Prohibitions

- No rendering, no UI, no art, no name (P1, P2).
- No change to the seed: the lamp moves one step each turn, shadows fall away from it,
  enemy pieces left in your shadow are captured.
- No hexagons.
- Nothing leaves this machine except package downloads from the npm registry.

## Gates this phase reaches

None expected. If the proxies fail after three tuning iterations, the stop rule sends the
numbers to the owner.

## Unknowns

- Whether shadows should combine by maximum or by sum. Cheapest test: run both through
  the balance proxy.
- Whether the tall piece is too safe, making games drawish. Test: draw rate and length.
- First-move advantage from the lamp's starting station. Test: balance by lamp start.

## Written output

`docs/rules.md` (later the README rules section and the tutorial script),
`docs/originality.md`.
