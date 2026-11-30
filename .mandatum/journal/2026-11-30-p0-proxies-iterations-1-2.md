# 2026-11-30-p0-proxies-iterations-1-2

- **Date:** 2026-11-30
- **Commit:** none (uncommitted changes: yes)

# p0-proxies-iterations-1-2

- **Date:** 2026-11-30
- **Phase:** P0
- **Commit:** first commit of this session (engine with `lampStep` option)
- **Question or hypothesis:** Iteration 1: can the lamp start station remove the first-player edge found in iteration 0? Iteration 2: does stepping the lamp once per round (before Light's move) instead of once per move give balance that holds across skill levels?
- **Expected result:** Some start station balances the game. Surprise: balance that depends on search depth.

## Setup

Node 22.21.0, 10 cores, 200 games per run, noise 0.3, 2 to 4 random opening plies. Budgets: 8000 nodes (mostly depth 2, sometimes 3) or fixed depth (`--da/--db`, nodes unlimited).

```
node tools/selfplay.ts --games 200 --a 8000 --b 8000 --seed S --combine C --lamp L [--step round] --out runs/p0-i1-*.json | runs/p0-i2-*.json
node tools/selfplay.ts --games 200 --a 1e12 --b 1e12 --da 3 --db 3 --seed S ... (fixed depth)
```

## Result

Files: runs/p0-i1-*.json, runs/p0-i2-*.json.

Finding: with 8 stations and one step per move, each player always moves under the same parity of station. Light moves under diagonal stations if the start is even, under straight ones if odd.

Iteration 1, Light share of decisive games at 8000 nodes, seed 21 (lamp start 0..7):
max 57.1, 45.8, 59.7, 46.4, 61.5, 45.8, 62.2, 40.7; sum 56.5, 45.2, 55.1, 47.2, 57.1, 50.0, 63.9, 43.0. Even starts (Light diagonal) favour Light; odd starts favour Dusk.

Best: sum, start SW (5). Pooled over seeds 21 to 24 (800 games): Light 50.0% of 776 decisive, 24 draws (3%), median 66 plies. Gradient 16000 vs 8000: 65.5% (seed 31), 64.0% (seed 32), pooled 64.75%. 4000 vs 2000: 69.25%. Depth 3 vs depth 2: 95.5%, 95.0%. Depth 4 vs depth 3: 90.75%.
At fixed depth 3 the same variant gives Light 46.0% (seed 51) and 37.7% (seed 52), pooled about 41.8%: below the 42% floor. Pure depth 2 self-play: 192 of 200 games reach the move limit (passive play).

Iteration 2, sum, lamp steps once per round:

| lamp start | budget | seed | Light share | draws | median |
| --- | --- | --- | --- | --- | --- |
| W | 8000 | 61 | 52.4% | 9 | 68 |
| W | 8000 | 62 | 44.1% | 5 | 66 |
| W | depth 3 | 61 | 54.5% | 2 | 43 |
| W | depth 3 | 62 | 51.0% | 0 | 50 |
| E | 8000 | 61 | 51.0% | 6 | 62 |
| E | 8000 | 62 | 50.3% | 9 | 69 |
| E | depth 3 | 61 | 48.2% | 1 | 44 |
| E | depth 3 | 62 | 44.7% | 3 | 47 |

Depth 3 vs depth 2, round mode, start W, seed 63: 95.5%.

## What failed or surprised

- The parity lock: an unplanned structural asymmetry of the literal seed on a square board.
- Turn-mode balance depends on skill: the SW start is balanced at 8000 nodes but not at depth 3. Two opposing edges (first move, diagonal shadows) cancel at only one strength.
- A batch of round-mode runs was invalid: zsh does not split an unquoted `$S`, so the flags were passed as one argument and the runs fell back to defaults (turn, max, W). Noticed because two different starts gave identical numbers. They wrote no files and are discarded; reruns above use explicit flags.
- The node-doubling gradient at 8000 is borderline (64.75%); depth-based gradients are steep (91% to 96%).

## Interpretation

Round mode passes every P0 proxy at two skill levels, with no first-player correction needed so far. Turn mode passes at 8000 nodes only. Limit: self-play at depth 2 to 4 is far from strong play; line 8 is re-measured at the top AI level in P3.

## Follow-ups

- Owner decides the lamp cadence (one step per move, as literally worded, or one step per round). Sheet S-001.
- Gradient proxy: report node-doubling and depth+1 together; the charter allows either budget form.
