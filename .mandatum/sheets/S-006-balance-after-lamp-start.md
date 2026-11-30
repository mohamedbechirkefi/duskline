# Decision sheet S-006: Duskline balance after the lamp-start runs, and your tutorial run

Date: 2026-11-30

For the owner. Each item can be answered with a letter or a time. The recommended option
is marked and comes first.

## What happened

As you asked (S-005 A1 a), I fixed two lamp starts in writing before any run (D-011,
commit 287d698) and ran 400 Beacon games for each. Neither passes, so the lamp still
starts at W and nothing was adopted.

| Lamp start | Light's share of decisive games (bar 42 to 58%) | 95% interval | Draws (at most 15%) | Median plies (20 to 80) |
| --- | --- | --- | --- | --- |
| W, current | 41.2% (163 of 396) | 36.3 to 46.0 | 1.0% | 55 |
| E | 39.1% (156 of 399) | 34.3 to 43.9 | 0.25% | 56 |
| SE | 38.0% (151 of 397) | 33.3 to 42.8 | 0.75% | 56 |

Both candidates came out lower than W. Taken together, the three runs give Light 39.4% of
1,192 decisive games (interval about 36.7 to 42.2). Where the lamp starts does not change
the balance; at the top level, Dusk gains from moving second under the same lamp. A
second-player edge this large, measured across three starts, is no longer just noise.

## Part A: Blocking

### A1. Balance

- What it unblocks: closing P3 (line 8). P4 is done; P5, P6 and P7 continue meanwhile.
- **a. (recommended) Swap rule.** After Light's first move, Dusk may choose to take over
  Light's pieces and position instead of moving. This is the standard fix for a first- or
  second-move edge: Light has a reason to open evenly. Cost: one more rule, so one more
  tutorial step (about 8 s on the scripted 66.6 s, inside 120 s); the AI decides the swap
  by search; about two hours. I fix the bars, seeds and game count in writing before the
  run (400 Beacon games, the same line-8 bars); if it fails, it comes back to you.
- b. Accept the miss and record it, as with A-1: Light at 41.2% at the shipped start (W),
  below the 42% floor, with the pooled 39.4% stated. P3 closes now with line 8 recorded as
  missed.
- Reversible: yes until P8 (release).
- If unanswered: P3 stays open on line 8 only.

## Part B: Gates reached

### B1. OWNER: your timed tutorial run (charter line 9)

The tutorial is built (P5 tasks 1 to 5). Open the game page with `?learn`, or use "Learn
to play" in the new-game sheet or the menu. It has a timer that starts at the first card
and stops when you find the winning move. Please send:
- your time (the card shows it at the end; the bar is 120 s or less), and
- whether you then played a legal game without help.
This is recorded as the weaker test, since you already know the rules. To run it locally:
`npm run build:site`, then serve `dist/site/` and open `play/?learn`, or `npm run
dev:site` and open `/play/?learn`.

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Lamp start | W, unchanged (D-013) | `lampStart` in `DEFAULT_RULES` |
| Phone board size | About 40 px squares so the lamp is always on screen (P4 critique, defect 1) | `RIM_X`, `FIT` in `src/ui/board.ts` |
| Tutorial wording | Five steps, `src/ui/tutorial-steps.ts` | Edit the script; its tests re-check it |

## Part D: For information

- P4 is done: on the final page, frame times are a median of 8.3 ms and a 95th
  percentile of 9.9 ms on the phone profile (bars 20 and 33 ms). The main thread has no
  long task during Beacon searches. The touch and keyboard games, reduced motion and the
  no-foreign-request test all pass.
- For your look-and-feel verdict at P7, not now: the phone layout leaves empty space above
  and below the board, and your header mark loses its cord and Stone at 32 px. The
  screenshots are in `docs/screenshots/`.
