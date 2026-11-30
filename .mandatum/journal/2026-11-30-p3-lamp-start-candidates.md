# 2026-11-30-p3-lamp-start-candidates

- **Date:** 2026-11-30
- **Commit:** 3b3a6df (uncommitted changes: yes)

# 2026-11-30-p3-lamp-start-candidates

- **Date:** 2026-11-30
- **Phase:** P3 (line 8, balance), owner's answer to S-005 A1 (a)
- **Commit:** 287d698 fixed the candidates, bars and seeds before any run (D-011)
- **Question or hypothesis:** Does starting the lamp at E (Light's first round under SE) or SE (first round under S), so that Light's first shadows fall toward Dusk, lift Light's share of decisive Beacon games into 42 to 58% with the other line-8 bars held?
- **Expected result:** A rise of a few points over W's 41.16%. A surprise: either candidate below W.

## Setup

```
node tools/selfplay.ts --games 400 --level-a Beacon --level-b Beacon --lamp 2 --seed 331 --out runs/p3-balance-beacon-lampE-s331.json
node tools/selfplay.ts --games 400 --level-a Beacon --level-b Beacon --lamp 3 --seed 332 --out runs/p3-balance-beacon-lampSE-s332.json
```
Everything else as s323 (D-010): 2 to 4 random opening plies, colours alternated, 10 workers, Node 22.21.0, Apple M1 Pro; 1740 s and 1685 s wall.

## Result

| Start | Run | Light of decisive | 95% interval | Draws | Median plies | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| W (current) | s323 | 41.16% (163 of 396) | 36.3 to 46.0 | 4 | 55 | miss (S-005) |
| E | s331 | 39.10% (156 of 399) | 34.3 to 43.9 | 1 | 56 | **fail** |
| SE | s332 | 38.04% (151 of 397) | 33.3 to 42.8 | 3 | 56 | **fail** |

All 400 games distinct in each run. Draws and median length pass in both; the Light share fails in both.

## What failed or surprised

Both candidates came out below W, the opposite of the expectation. Pooled over the three runs (one per start), Light wins 470 of 1192 decisive games, 39.4%, interval about 36.7 to 42.2: the edge for the second player looks real at the top level, not noise around 42%.

## Interpretation

Where the lamp starts does not move the balance in Light's favour; the differences between starts are inside the noise. The edge comes from Dusk moving second under the same lamp, which stronger search exploits (falling share with strength, journal p3-ladder-balance-speed). Per D-011 and the owner's words, neither is adopted: `lampStart` stays W, and the numbers go back to the owner.

## Follow-ups

- Sheet S-006 to the owner: swap rule (S-005 option b), or accept the miss (option c), with the pooled figure.
