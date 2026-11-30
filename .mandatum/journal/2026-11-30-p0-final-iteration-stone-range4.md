# 2026-11-30-p0-final-iteration-stone-range4

- **Date:** 2026-11-30
- **Commit:** cf747e5 (uncommitted changes: yes)

# p0-final-iteration-stone-range4

- **Date:** 2026-11-30
- **Phase:** P0
- **Commit:** cf747e5 (D-006 committed before any run; engine default untouched, change passed by flag `--range 4,2,1`)
- **Question or hypothesis:** Under the owner's S-002 (a), does Stone range 4 (one change, fixed in D-006 before running) bring the 4000-node median length to 80 or under while balance, draws and the doubled-budget gradient still pass, on every one of four pre-registered runs?
- **Expected result:** Median falls from 86-88 to under 80 through more mobile short pieces; balance and draws hold; gradient near 65%.

## Setup

Node 22.21.0, 10 workers, noise 0.3, 2 to 4 random opening plies, sum, 7x7, round cadence, start W, 120-ply height tiebreak, range [0,4,2,1]. 200 games per run.

```
node tools/selfplay.ts --games 200 --a 4000 --b 4000 --seed 91|92 --range 4,2,1 --out runs/p0-final-range4-bal-4000v4000-s91|s92.json
node tools/selfplay.ts --games 200 --a 8000 --b 4000 --seed 93|94 --range 4,2,1 --out runs/p0-final-range4-grad-8000v4000-s93|s94.json
```

## Result

| run | Light share of decisive | draws | median plies (q25, q75) | games at limit | 8000 score | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| bal s91 | 45.0% | 9 (4.5%) | 86 (65, 120) | 51 | n/a | FAIL (median) |
| bal s92 | 50.0% | 12 (6%) | 88 (66, 120) | 56 | n/a | FAIL (median) |
| grad s93 | n/a | 8 | 75 | 42 | 64.50% | FAIL (gradient) |
| grad s94 | n/a | 4 | 77 | 41 | 66.00% | pass |

Before (range 3, s78/s79): median 88 / 86, 54 / 38 games at the limit. Bars: Light 42-58%, draws at most 15%, median 20-80, doubled budget at least 65%.

## What failed or surprised

- Stone range 4 did not shorten 4000 v 4000 games at all: median 86 and 88, the same as with range 3, and slightly more games reach the 120-ply limit (51, 56 vs 54, 38).
- The gradient stayed at the edge: 64.5% and 66.0% (pooled 65.25%), one run under the bar.
- Balance and draws pass comfortably.

## Interpretation

The long games at 4000 nodes are not caused by Stone mobility. About a quarter of games reach the move limit with either range, which points to the search at that budget not finding a way through to the Spire, not to the pieces being slow. By the rule fixed in D-006 this iteration fails: three of four runs miss a bar. P0 stays open and options b and c of S-002 go back to the owner. The engine default stays range 3.

Limits: two seeds per cell; one run's standard error is about 3.4 points on the score, so the gradient result is noise-level either side of 65%.

## Follow-ups

- Put S-002 b and c to the owner again with these numbers (sheet S-003).
- No further tuning without a new owner instruction.
