# Decision sheet S-005: Duskline balance at the top level

Date: 2026-11-30

For the owner. Each item can be answered with a letter. The recommended option is marked
and comes first.

## What happened

Charter line 8 asks that, in 400 top-level self-play games, the first player (Light)
wins between 42% and 58% of decisive games, with at most 15% draws and a median length
of 20 to 80 plies. The run was fixed in writing before it started (D-010: Beacon against
Beacon, seed 323).

| Bar | Result | Verdict |
| --- | --- | --- |
| Light share of decisive games, 42 to 58% | 41.2% (163 of 396); 95% interval 36.3 to 46.0% | miss by 0.8 points |
| Draws at most 15% | 1.0% (4 of 400) | pass |
| Median length 20 to 80 plies | 55 | pass |
| Distinct games | 400 of 400 | reported |

Light's share falls as play gets stronger: 49.2% in Candle against Lantern games, 47.2%
at the P0 8000-node budget, 44.4% in Lantern against Beacon games, 41.2% Beacon against
Beacon. With the lamp moving once per round, Dusk always moves second under the same
lamp and sees Light's move first; stronger players seem to use that. The miss is inside
the measurement's noise (the interval includes 42 to 46%), but the charter's bar is on
the measured share, so it is a miss. Everything else in P3 passes (see Part D).

The rules are final (D-007), so any balancing rule is your decision.

## Part A: Blocking

### A1. Balance

- What it unblocks: closing P3 (line 8). P4 to P6 continue meanwhile; nothing built so
  far depends on the answer.
- **a. (recommended) Measure the lamp's starting station as the balancing tunable.**
  This adds no rule to learn: only where the lamp stands before the first round changes.
  I fix two candidates in writing before running (the two stations that give Light the
  first move with its shadows falling toward Dusk's side), 400 Beacon games each, about
  35 minutes each. If one passes every line-8 bar it becomes the rule (rules.md section
  8, a decision citing your answer); if neither passes, the numbers come back to you.
  Risk: two tries at a bar raise the chance of a pass by luck; I report both runs either way.
- b. Add a swap rule: after Light's first move, Dusk may take over Light's position. This
  is the standard fix for a second-player edge, and usually balances strong play, but it
  is one more rule to teach inside the 120-second tutorial, and the AI needs a swap
  decision. About two hours to build and measure.
- c. Accept the miss and record it, as with A-1: Light at 41.2% against the 42% floor,
  inside the measurement's noise. P3 closes now.
- Reversible: yes until P8 (release).
- If unanswered: P3 stays open on line 8 only; P4 continues.

## Part B: Gates reached

None. A1 is an owner decision under the charter (rules are final, D-007), not a gate.

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Level names | Candle, Lantern, Beacon (D-010) | Rename in `LEVELS` |
| Table surface shipped in the build | Limed ash; charcoal felt rendered beside it for your choice | `--table felt` in the bake |
| Mark in the product | The approved mark with the fixed halo; the playful variant is offered, not used | Swap `public/mark.svg` |

## Part D: For information

- P3 lines 4a to 4d and 5 pass (journal p3-engine-correctness; 37 tests in `npm test`).
- Ladder (line 6): Lantern beats Candle 98.25%, Beacon beats Lantern 90.0%, 199 and 198 of
  200 decisive: pass.
- Speed (line 6): measured on this Mac in Node, headed Chrome and the phone profile; the
  numbers are in the journal entry p3-ladder-balance-speed.
- For your look-and-feel verdict later (not needed now): the two table surfaces
  (`docs/design/captures/table-ash-1x.png`, `table-felt-1x.png`) and the mark variant
  (`docs/design/captures/mark-variant-compare.png`).
