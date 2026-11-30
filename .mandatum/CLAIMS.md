# Claims register: Original browser strategy game

Every claim made to someone outside the project (README, report, landing page, post) has a
row here before it is published. No row, no claim. A claim whose evidence changes is
updated or withdrawn here first, then in the text.

| Id | Claim, as worded | Evidence (journal entry, result file, test) | Where it appears | Limit | Status |
| --- | --- | --- | --- | --- | --- |
| C-001 | "no accounts, no tracking and no server" | game.ts line-3 test (no foreign request, 0 cookies, two storage keys), runs/p7-e2e-log-3.txt; charter Scope | README intro | GitHub Pages itself logs requests; the game adds nothing | supported |
| C-002 | Rules summary | docs/rules.md (final, D-007) | README "The rules in short" | summary only; docs/rules.md governs | supported |
| C-003 | Engine imports nothing from the page, and a test checks that | tests/engine.test.ts (charter line 5) | README "How it is made" | static imports of src/engine only | supported |
| C-004 | Lighthouse: landing perf 93, 100, 100; game 100 x3; A11y and BP 100 | runs/p7-lighthouse-{landing,play}-{7,8,9}.json, journal p7-quality round 3 | README table | local preview of b015f26, simulated mobile throttling; live CDN not measured | supported |
| C-005 | Transfer landing 233,245 B, game 239,763 B | same runs, lh-check.ts | README table | build b015f26 | supported |
| C-006 | Frames median 8.3 ms, p95 9.8 ms | runs/p4-frames-p7-final-3.json | README table | phone profile proxy on the desktop test machine, not a real phone | supported |
| C-007 | Lantern beat Candle 98.25%, Beacon beat Lantern 90.0% | runs/p3-ladder-*.json, journal p3-ladder-balance-speed | README table | 200 games per pair, randomised openings | supported |
| C-008 | Beacon p95 2.46 s on the phone profile | runs/p3-speed-s323.json, same journal | README table | proxy profile | supported |
| C-009 | Light 41.2% of decisive (163 of 396; 36.3 to 46.0%); draws 1.0%; median 55 plies; two other starts favoured Dusk more | runs/p3-balance-beacon-s323.json, -lampE-s331, -lampSE-s332; D-013, D-017 | README "What was measured" | Beacon self-play only, not human play | supported |
| C-010 | Tutorial not tested on a newcomer; scripted about 70 s | G-007; journal p7-quality (70.5 s) | README | scripted timing rule of charter line 9 | supported |
| C-011 | "names the five closest existing games" | docs/originality.md (P7 task 6) | README "Originality" | closest found by the P0 search, not exhaustive | supported |

Status: `supported`, `partial`, `withdrawn`. The limit column is never empty: it says
where the claim stops being true.
