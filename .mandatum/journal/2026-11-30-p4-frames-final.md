# 2026-11-30-p4-frames-final

- **Date:** 2026-11-30
- **Commit:** 3b3a6df (uncommitted changes: yes)

# 2026-11-30-p4-frames-final

- **Date:** 2026-11-30
- **Phase:** P4 (task 3 acceptance; charter lines 7 and 12c)
- **Commit:** 3b3a6df
- **Question or hypothesis:** On the final page (/play/, final art and motion), does the phone profile hold 12c, and does the main thread stay free of long tasks while Beacon searches (line 7)?
- **Expected result:** Pass, near the P1 spike's 8.3 ms median. A surprise: a p95 above 20 ms.

## Setup

```
npm run build:site
node tools/e2e/frames.ts --label final-headed
node tools/e2e/game.ts --only longtasks
```
Headed installed Chrome, 390x844 DPR 3, CDP CPU throttling 4x, idle machine (balance runs finished). Frames: 20 scripted moves (seed 5) from a fresh local game.

## Result

- runs/p4-frames-final-headed.json: shadows 0 mismatches at all 8 stations; 1701 frames, median 8.3 ms, p95 9.9 ms, max 10.4 ms; draw work median 0.1 ms, p95 0.6 ms. Bars: median at most 20 ms, p95 at most 33 ms: pass.
- Line 7: 6 Beacon searches, worst main-thread long task in a search window 0.0 ms; round trips 605 to 622 ms: pass.

## What failed or surprised

Nothing failed. The 8.3 ms median is the display's refresh interval (120 Hz), so frame time is bounded by the display, not by drawing.

## Interpretation

12c and line 7 hold on the final page on this Mac's throttled profile; that is an emulated phone, not a real device.

## Follow-ups

- P7 repeats line 12 with Lighthouse on both pages.
