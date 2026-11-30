# 2026-11-30-p0-final-round-mode-proxies

- **Date:** 2026-11-30
- **Commit:** 1961ab3 (uncommitted changes: yes)

# p0-final-round-mode-proxies

- **Date:** 2026-11-30
- **Phase:** P0
- **Commit:** 1961ab3 plus uncommitted defaults change (`lampStep: 'round'`, `lampStart: 6`, D-005)
- **Question or hypothesis:** With the owner's cadence (one step per round, start W) as the engine default, do the balance and doubled-budget gradient proxies pass on 200 games each at one base budget? Round mode had balance at 8000 nodes and depth 3, but its doubled-node gradient had never been measured.
- **Expected result:** Balance passes at 8000 (as in iteration 2). Gradient 16000 vs 8000 near the 64.75% seen in per-move mode; a result under 65% would be a fail, not a surprise.

## Setup

Node 22.21.0, 10 workers, noise 0.3, 2 to 4 random opening plies, defaults (sum, 7x7, 120-ply limit, round, W). Each run under 1 minute.

```
node tools/selfplay.ts --games 200 --a A --b B --seed S --out runs/p0-final-round-w-*.json
```

## Result

Files: `runs/p0-final-round-w-{bal-8000-s71, grad-16000-s72, grad-16000-s73, bal-2000-s74, bal-2000-s75, grad-4000-s76, grad-4000-s77, bal-4000-s78, bal-4000-s79, grad-8000v4000-s80, grad-8000v4000-s81}.json`.

| base | balance (seed): Light share of decisive, draws, median plies | doubled vs base (seed): score |
| --- | --- | --- |
| 2000 | s74: 49.1%, 31 (15.5%), 109; s75: 53.3%, 33 (16.5%), 109 | s76: 72.75%; s77: 73.0% |
| 4000 | s78: 55.9%, 12 (6%), 88; s79: 45.5%, 2 (1%), 86 | s80: 64.75%; s81: 67.0% (pooled 65.9%) |
| 8000 | s71: 47.2%, 7 (3.5%), 66 | s72: 62.25%; s73: 63.25% (pooled 62.75%) |

Earlier round-mode numbers (journal 2026-11-30-p0-proxies-iterations-1-2): depth 3 balance 54.5% / 51.0%, 0 to 1% draws, median 43 / 50; depth 3 vs depth 2: 95.5%.

Bounds: Light 42 to 58% of decisive, draws at most 15%, median 20 to 80 plies, doubled budget at least 65%.

## What failed or surprised

- No single node base passes all proxies. 2000: draws and length fail (passive play, 43% of games reach the move limit). 4000: length fails (86 to 88 > 80), gradient at the edge. 8000: gradient fails (62.75%).
- The gradient falls as the base budget rises (73% at 2000, 66% at 4000, 63% at 8000): doubling nodes rarely buys a full extra ply at higher budgets, while one full ply still wins 95.5%.

## Interpretation

The ruleset is balanced in round mode at every budget where play is not passive (8000 nodes, depth 3), and stronger search beats weaker search clearly. It does not meet the charter's gradient proxy as written ("doubled budget at least 65%") at a base where balance also passes. This is a property of the proxy at this budget as much as of the game, but the charter fixes the proxy, so it is a fail. Three tuning iterations are used (D-004), so the charter stop rule "Rules, measured" applies: numbers to the owner with its three options.

Limits: two seeds per cell; at 200 games one run's standard error is about 3.4 points, so 64.75% vs 65% is within noise either way.

## Follow-ups

- Sheet S-002 to the owner: adopt with an accepted proxy reading, one more tuning iteration on a fixed base, or drop.
- P0 stays open; P1 not started (stop rule says work stops).
