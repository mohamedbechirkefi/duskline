# Decision sheet S-002: Original browser strategy game

Date: 2026-11-30

For the owner. Each item can be answered with a letter. The recommended option is marked
and comes first.

## Part A: Blocking

### A1. The rules miss one proxy by a small margin. What now?

Your S-001 answer (lamp once per round, start W) is now the engine default (D-005). I
could not close P0 as you asked: with that default, no search budget passes all four
bars at once. The charter's stop rule "Rules, measured" therefore applies, because
the three tuning iterations are used up. The data is in journal
`2026-11-30-p0-final-round-mode-proxies`:

| base budget | Light share | draws | median length | doubled budget scores |
| --- | --- | --- | --- | --- |
| 2000 nodes | 49%, 53% | 15.5%, 16.5% (bar: at most 15) | 109 (bar: at most 80) | 73% |
| 4000 nodes | 56%, 45% | 6%, 1% | 88, 86 (bar: at most 80) | 64.75%, 67% (pooled 65.9) |
| 8000 nodes | 47% | 3.5% | 66 | 62.25%, 63.25% (bar: at least 65) |
| depth 3 | 54.5%, 51% | 1%, 0% | 43, 50 | one more ply: 95.5% |

The game is balanced, and stronger search clearly wins. The miss is narrow: either games
run a little long (4000) or doubling the node count buys too little extra strength
(8000). One run's noise is about 3 points.

- What it unblocks: closing P0, then P1 (art pipeline) and P3.
- **a. (recommended)** One last tuning iteration, with the base fixed at 4000 nodes
  before any run. It targets only game length (median at most 80), for example a
  100-ply limit or a Stone range of 4. Rules stay as they are otherwise. If it passes
  on two seeds, P0 closes. If it fails, I come back to you with b or c. Cost: under an
  hour. Reversible.
- b. Adopt the current rules as they stand, at base 8000. You accept the gradient
  measured by ply (95.5%) in place of the doubled-node bar, which comes out at 62.75%.
  P0 closes now, and the charter's proxy line records your acceptance.
- c. Drop the moving lamp (the charter's third option). Not recommended: every other
  bar passes.
- If unanswered: P0 stays open. Under the stop rule I do not start P1.

## Part B: Gates reached

None. P1's doc is written (`phases/P1-art-pipeline-spike.md`). It will ask about RIGHTS
only if an in-project path tracer cannot reach the look and Blender has to be installed.

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Lamp cadence | Once per round, start W (your S-001 answer) | Engine flag `lampStep` |
| Per-move mode | Kept in the engine as an option, tested | Delete the branch in `lampAt` |
