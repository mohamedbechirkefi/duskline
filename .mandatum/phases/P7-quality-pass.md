# P7: Quality pass and owner verdict

State: done (2026-11-30): owner verdict yes (S-008, D-018); round 3 on d55965e
Serves charter end-state line(s): 3, 12 (a, b, c), 13, 14, 15
Preconditions (phases or facts that must hold first): P4 done, P6 done, P5 done (line 9 on a
person NOT verified, owner G-007). P3 is blocked on line 8 only (S-007). Its outcome changes
no page, unless the owner picks S-007 (c) and the swap rule later passes; then this phase's
screenshots of the tutorial and new-game sheet are retaken.

## Goal

Every measurable quality line in the charter holds on one final build of both pages, with
the evidence produced in this phase. A fresh-context reviewer has attacked the site, and the
owner has the screenshots and the open defects in front of them for the line-15 verdict.

## Tasks

1. **Fix the measurement protocol before any measurement.** It goes in this doc, committed
   before any P7 evidence file exists.
   - **One build.** Every P7 measurement (tasks 3 to 5) runs on one `npm run build:site`
     made from a clean commit. Its commit hash goes in each log. After any code change, all
     of tasks 3, 4 and 5 are redone on the new build, both pages, under new run numbers.
   - 12a: Lighthouse 13.6.0 mobile, default simulated throttling, headless Chrome, against
     `vite preview -c vite.site.config.ts` serving that build, at `/` and `/play/`. **Three
     runs per page; every run** must reach Performance 90, Accessibility 95 and Best
     Practices 95. A best-of-three or a median does not count. Files:
     `runs/p7-lighthouse-{landing,play}-<n>.json`, with n counting up from 1 across
     rounds and never reused.
   - 12a lazy clause, every run of both pages: each baked image requested (any path under
     an `art*/` folder) must be one of the ten first-view images (board, three pieces per
     side, three contact sprites) or the art manifest. Reason: `src/ui/art.ts` loads exactly
     these, and the opening position and every landing beat draw all of them, so none may
     be deferred. Any other baked image request fails.
   - 12b: **critical path = all bytes transferred in the run** (sum of `transferSize` in
     `network-requests`). This is an upper bound with no clock in it. The report's request
     times are observed while its LCP is simulated, so a cut at LCP mixes two timelines
     (refuter finding). It is exact here because nothing is deferred (lazy clause). Bar:
     300,000 bytes on every run of both pages. Play total first load: the same sum. Bar:
     1,500,000 bytes.
   - Checker: `node tools/quality/lh-check.ts <runs...> [--total]` implements exactly
     this and prints PASS or FAIL per bar.
   - **Retries.** A failed run is never just rerun. A new round needs a code change, named
     in the journal before the round starts. After two failed rounds, the numbers go to the
     owner.
   - 12c: `node tools/e2e/frames.ts --label p7-final` (headed, as in P4) writes
     `runs/p4-frames-p7-final.json`. Bars: median at most 20 ms, p95 at most 33 ms,
     shadows 0 mismatches.
   Acceptance: this section, lh-check.ts and landing-graph.ts are committed before any of
   `runs/p7-*` and `runs/p4-frames-p7-*` exist (`git log` order).

2. **Take the landing page off the search module, and stop shipping unused art.**
   - P6 defect 6: `LEVELS` moves to `src/engine/levels.ts`, and ai.ts re-exports it.
     Acceptance: `node tools/quality/landing-graph.ts` prints LANDING-GRAPH PASS. It
     follows the landing entry's static imports and looks for ai.ts's Zobrist seed
     literal 24301. Before the change it printed FAIL (`ai-*.js`, 19,128 bytes in the
     graph), so the check can fail. `npx vitest run && npx tsc --noEmit` exit 0.
   - `public/art/` and `public/art-p2/` (P1 and P2 evidence sets, about 2.2 MB) are copied
     into `dist/site` and no page loads them (both pages load `art-p4/`). The site build
     leaves them out, while the source folders stay where the tools and journals cite them.
     Acceptance: after `npm run build:site`, `ls dist/site` shows no `art` or `art-p2`.

3. **Measure 12a, 12b and 12c** on the one build, using the protocol from task 1.
   Acceptance: `lh-check.ts` over the three landing runs and, with `--total`, over the
   three play runs exits 0, and frames prints its PASS. Every number goes into journal
   `p7-quality`, failed runs included.

4. **Line 3 and the rest of the e2e on the same build.** Run `node tools/e2e/game.ts` in full.
   Also make a static check that the worker cannot reach the network:
   `grep -c "fetch\|importScripts\|XMLHttpRequest\|WebSocket\|EventSource"` on the
   worker chunk returns 0. Playwright's page request event may not see worker requests.
   Acceptance: every game.ts result is PASS, including "line 3 no request to another
   origin" and the storage and cookie checks, and the grep is 0.

5. **Line 13: retake every screenshot from the same build** with `node tools/e2e/screens.ts`
   (landing at six beats, game new-game sheet, opening, mid-game, end, menu, rules,
   tutorial), both widths. The run's output and the build commit go to
   `runs/p7-screens-log.txt`. Make two critique passes on the retaken files.
   Acceptance: the log ends with the script's done line, and every file named in it is in
   `docs/screenshots/`. Journal `p7-screenshots` has a defect table that covers every file,
   including the still-open P4 defects 6 to 8.

6. **Line 14: finalise `docs/originality.md`.** Drop "draft", check that it names five
   games, each with what this game does differently, and that it claims to be the first
   of nothing.
   Acceptance: `grep -niE "first|only|novel|unique|never before|new kind" docs/originality.md`
   is read by hand, and the only claim it finds is "the first of nothing". The table has
   five rows, each checked against the final rules.

7. **Refuter review.** Give the `mandatum:refuter` agent the charter lines 3 and 9 to 15,
   the quality bar, the built site and the screenshots. Do not give it my conclusions.
   Acceptance: every finding is logged in journal `p7-quality` as fixed (with the check
   rerun) or open (with the reason), and none is left unanswered.

8. **Owner verdict sheet** S-008: screenshots, the measured numbers, the open defects with
   options, and the line-15 question. Record the gate with `mandatum gate OWNER`.
   Acceptance: the sheet exists and G-009 is pending in the ledger.

## Exit criteria

- [x] 12a: all six Lighthouse runs meet 90/95/95 (runs/p7-lighthouse-*.json). Final build 081d517: runs 4 to 6, 100/100/100 x6
- [x] 12b: critical path at most 300,000 bytes on every run of both pages; play total first load at most 1,500,000 bytes. 233,939 B and 240,360 B
- [x] 12c: frames median at most 20 ms, p95 at most 33 ms, 0 shadow mismatches. runs/p4-frames-p7-final-2.json: 8.3 / 9.8 ms, 0
- [x] Line 3 and the full e2e pass on the final build (runs/p7-e2e-log-2.txt: E2E PASS)
- [x] Line 13: full screenshot set retaken from the final build (runs/p7-screens-log-2.txt), journal p7-screenshots covers every file
- [x] Line 14: originality.md final, five games, first of nothing (claims grep read by hand)
- [x] Refuter findings each fixed or listed open with a reason (journal p7-quality, round 2 table)
- [x] Line 15: the owner's written verdict: "S-008 A1: yes, the look and feel meets the bar. Ship it." with both visual points fixed (D-018). Round 3 on d55965e: Lighthouse runs 7-9 pass (landing 93/100/100 perf), 233,245 / 239,763 B, frames 8.3/9.8 ms, e2e PASS, 46 screenshots (runs/p7-screens-log-3.txt)

## Prohibitions

- No best-of-N or median to pass 12a. Every run counts, and failed runs stay on disk and
  in the journal.
- No change to the measurement protocol after task 3 starts without a decision and a line
  to the owner.
- No change to the rules, tunables or AI levels in this phase.
- No visual redesign to settle open look-and-feel defects. Those go to the owner. Fixes
  for measured defects (contrast, overflow, clipping, broken states) are allowed.
- Do not write over evidence files: every `runs/p7-*` and `runs/p4-frames-p7-*` name is new.
- No push, no remote, no Pages (P8, owner).

## Gates this phase reaches

- OWNER: the line-15 verdict on look and feel (sheet S-008).

## Unknowns

- The game page's Lighthouse Performance has never been measured. It loads the baked art
  and spawns a worker. Cheapest test: task 3's first play run. No image can be deferred,
  since all ten are in the first view. Allowed fallbacks, each a named code change: keep
  the worker and the search off the critical path, and decode the art at 1x below 700 css
  px whatever the device pixel ratio. A fallback that changes the look goes to the owner.
- What the LCP element on /play/ is. Read it from the first play run.
- How much Lighthouse simulated scores vary: P6 got 91, 100 and 100 on the same build.
  The bar has thin margin on a first run, and every run counts.

## Review

Plan attacked by the refuter on 2026-11-30, before any measurement. Eleven findings, all
real, all fixed above. The main ones: task 2's grep could not fail on minified code, the
critical-path cut mixed observed and simulated clocks, the lazy clause matched the wrong
folder and only one page, and there was no build or retry discipline.

## Written output

Journal `p7-quality` (measurements and refuter findings), journal `p7-screenshots` (defect
table), sheet S-008. CLAIMS.md rows for any number the landing or README states.
