# 2026-11-30-p3-ladder-balance-speed

- **Date:** 2026-11-30
- **Commit:** 861f8dc (uncommitted changes: yes)

- **Phase:** P3
- **Question or hypothesis:** With the levels fixed in D-010 before any formal run, do the ladder (line 6), the top-level balance (line 8) and the top level's speed (line 6) meet the charter bars?
- **Expected result:** Ladder passes easily (pilots 92.5% and 100%). Balance uncertain: line 8 was only ever measured at 8000 nodes (Light 47.2%); a share outside 42 to 58% at Beacon strength would be the surprise. Speed: Beacon about 0.6 s desktop, about 2.4 s at 4x.

## Setup

`tools/selfplay.ts` with `--level-a/--level-b` (shipped `LEVELS`), 2 to 4 random opening plies, colours alternated, 10 workers, Node 22.21.0, Apple M1 Pro. Seeds fixed in D-010. Speed: `tools/ai/speed.ts`, 240 positions spread evenly over the 23,986 non-final positions of the balance run, Beacon at each, seed per position; Node; headed Chrome 1440x900; headed Chrome 390x844 DPR 3 with CDP CPU throttling 4x on the page, search on the page's main thread. Line 7: `tools/e2e/game.ts --only longtasks`, phone profile, Beacon, six searches. Pre-runs: no-regression s301 (new search v frozen P0 search, 8000 nodes each); pilots s311, s312 (40 games).

## Result

| Run | Result | Bar | Verdict |
| --- | --- | --- | --- |
| s301 new v P0 search, 8000 nodes | new scores 81.0% | at least 50% | pass |
| s321 Candle v Lantern | Lantern 98.25%, 199 decisive | 65%, 150 decisive | pass |
| s322 Lantern v Beacon | Beacon 90.0%, 198 decisive | 65%, 150 decisive | pass |
| s323 Beacon v Beacon, 400 games | Light 41.16% of decisive (163 of 396; 95% interval 36.3 to 46.0%) | 42 to 58% | **miss** |
| s323 draws | 4 of 400 (1.0%) | at most 15% | pass |
| s323 median length | 55 plies (min 13, max 120); 369 Spire, 31 limit | 20 to 80 | pass |
| s323 distinct games | 400 of 400 (397 distinct openings) | reported | |
| Speed, Node | median 560 ms, p95 688 ms, max 719 ms | p95 2.0 s | pass |
| Speed, Chrome desktop | median 460 ms, p95 580 ms, max 604 ms | p95 2.0 s | pass |
| Speed, Chrome phone 4x | median 1,929 ms, p95 2,464 ms, max 2,537 ms | p95 5.0 s | pass |
| Line 7, phone profile | worst long task in a search window 0.0 ms over 6 searches | none over 100 ms | pass |

Logs: runs/p3-noregress-p3v-p0-8000-s301.json, runs/p3-pilot-*.json, runs/p3-ladder-*.json, runs/p3-balance-beacon-s323.json, runs/p3-speed-s323.json.

## What failed or surprised

Balance missed by 0.8 points. Light's share falls with strength: 49.2% (s321, Candle and Lantern), 47.2% (P0 s71, 8000 nodes), 44.4% (s322, mixed), 41.2% (s323, Beacon). Dusk moves second under the same lamp and sees Light's move first; stronger search exploits that. No rerun, no rule change (P3 prohibitions): sheet S-005 to the owner.

Line 7 run: search round trips were about 620 ms, near the unthrottled time, so CDP's CPU throttle did not reach the worker. Line 7 measures the main thread, which was throttled; the worker's phone-profile cost is the throttled-page speed run above (p95 2.46 s), the charter's allowed fallback.

## Interpretation

Lines 4, 5 and 6 hold. Line 8 holds on draws and length but misses the first-player floor narrowly, inside the measurement's noise but outside the bar as written. The trend says a stronger top level would make it worse, so the fix, if any, is a rule (lamp start or swap) and belongs to the owner.

## Follow-ups

S-005 A1. If the owner picks (a), fix the two lamp-start candidates in a decision before running.
