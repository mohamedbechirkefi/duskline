# Decision sheet S-003: Original browser strategy game

Date: 2026-11-30

For the owner. Each item can be answered with a letter.

## Part A: Blocking

### A1. The last tuning round failed. Adopt as is, or drop the moving lamp?

Your S-002 answer was (a): one last round at 4000 nodes, the change fixed in writing
first (D-006: Stone range 3 to 4, nothing else). It failed. Journal
`2026-11-30-p0-final-iteration-stone-range4`:

| run (Stone range 4, base 4000) | result | bar |
| --- | --- | --- |
| balance seed 91 | Light 45%, draws 4.5%, median **86** | median at most 80 |
| balance seed 92 | Light 50%, draws 6%, median **88** | median at most 80 |
| 8000 vs 4000 seed 93 | **64.5%** | at least 65% |
| 8000 vs 4000 seed 94 | 66.0% | at least 65% |

The longer Stone range did not shorten games at all (median was 86 / 88 before). About a
quarter of games still reach the 120-ply limit, so the length comes from the search at
that budget, not from slow pieces. As you instructed, I stopped: no reruns, no second
change. The engine default is still range 3.

What still holds for the current rules (range 3): at base 8000, balance 47.2% Light,
3.5% draws, median 66. One more ply of search wins 95.5%. Doubling nodes from 8000 scores
62.75%, under the 65% bar.

- What it unblocks: closing P0, then P1 (art pipeline) and P3.
- **b. (recommended)** Adopt the current rules (Stone range 3) at base 8000 and accept
  the gradient measured by ply (95.5%) in place of the doubled-node bar (62.75%). P0
  closes now, and the charter's proxy line records your acceptance. Why recommended:
  every other bar passes at 8000, stronger search clearly wins, and two rounds of tuning
  on length have not moved the doubled-node number by more than noise.
- c. Drop the moving lamp (the charter's third option) and go back to choosing a seed.
  Not recommended: balance, draws and length pass at 8000, and the originality check
  found no game with the same mechanic and win condition.
- If unanswered: P0 stays open. Under the stop rule I do not start P1.

## Part B: Gates reached

None.

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Stone range after the failed round | Kept at 3 (D-006 fail rule) | `range` in `DEFAULT_RULES` |
| Reading of "passes on two runs" | Every one of the four runs had to pass its bars, not pooled numbers (D-006) | Pooled, it would still fail on median (86, 88) |
