# 2026-11-30-p0-proxies-iteration-0

- **Date:** 2026-11-30
- **Commit:** none (uncommitted changes: yes)

# p0-proxies-iteration-0

- **Date:** 2026-11-30
- **Phase:** P0
- **Commit:** none yet (working tree, engine as in src/engine/game.ts and ai.ts of this session)
- **Question or hypothesis:** Does the draft ruleset (docs/rules.md: 7x7, 4 Stone / 2 Pillar / 1 Spire, range 4-h, lamp start W, 120-ply limit with height tiebreak) pass the charter's P0 proxies with shadows combined by max or by sum?
- **Expected result:** Balance in range, gradient above 65%. Surprise: a strong first-player edge, or most games reaching the limit.

## Setup

Node 22.21.0, 10 cores, alpha-beta with node budget (depth reached at 8000 nodes is 2, sometimes 3), noise 0.3, 2 to 4 random opening plies, colours alternated in gradient runs.

```
node tools/selfplay.ts --games 200 --a N --b N --seed S --combine C --out runs/p0-i0-C-bal-N[-sS].json
node tools/selfplay.ts --games 200 --a 2N --b N --seed S --combine C --out runs/p0-i0-C-grad-N[-sS].json
```

## Result

Files: runs/p0-i0-*.json. Light share of decisive games / draws / median plies; gradient = stronger side's score.

| combine | budget | seed | Light share | draws | median | gradient (2N vs N) |
| --- | --- | --- | --- | --- | --- | --- |
| max | 2000 | 11/12 | 68.8% | 30 | 120 | 74.3% |
| max | 8000 | 11/12 | 54.8% | 12 | 69 | 66.5% |
| max | 8000 | 14/13 | 63.1% | 5 | 70 | 65.5% |
| sum | 2000 | 11/12 | 67.1% | 30 | 120 | 75.8% |
| sum | 8000 | 11/12 | 54.4% | 7 | 68 | 65.3% |
| sum | 8000 | 14/13 | 66.0% | 12 | 70 | 69.3% |

At 8000 nodes about a quarter of games end at the move limit (decided by height); the rest end by Spire capture.

## What failed or surprised

Balance fails at 8000 when two seeds are pooled (max about 59%, sum about 60% Light share; limit 58%). The first seed alone passed; one 200-game run is not enough to call balance. At 2000 nodes games mostly run to the limit: weak play cannot catch a Spire.

## Interpretation

The ruleset has a real skill gradient at shallow search (2N beats N 65% to 76%) and decisive, mid-length games. It has a first-player edge of roughly 8 to 10 points. Max and sum are not separated by these numbers. Limit: depth-2 play is far from human play; balance at higher skill may differ.

## Follow-ups

- Iteration 1: sweep the lamp start station to remove the first-player edge.
- Use two seeds (400 games) for every balance verdict from now on.
