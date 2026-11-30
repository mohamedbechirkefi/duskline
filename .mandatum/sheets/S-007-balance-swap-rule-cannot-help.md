# Decision sheet S-007: balance again, a correction to S-006

Date: 2026-11-30

For the owner. You can answer with a letter. I recommend option a, and it comes first.

## What happened

In S-006 I recommended a swap rule and called it "the standard fix for a first- or
second-move edge". That was wrong, and you chose it on that basis. I have not built it
or run it (D-015).

The edge we measured belongs to the **second** player. Light moves first and wins 41.2%
of decisive Beacon games at the shipped start (39.4% pooled over three starts). Under a
swap rule, Dusk swaps only when Light's opening leaves Light better off than Dusk. Dusk
is already ahead, so a sensible Dusk never swaps, and Light stays at 41%. When Dusk does
swap, it gives up the better side. Either way the first player's share can only stay the
same or fall. A swap rule limits a first-player edge. It cannot fix a second-player edge.

If I ran it anyway, I expect a fail. A pass could only come from Beacon misjudging the
swap and taking the weaker side. That would meet the bar on paper and tell us nothing
about the game.

## Part A: Blocking

### A1. Balance (charter line 8, P3 only)

- What it unblocks: closing P3. P7 goes ahead regardless.
- **a. (recommended) Accept the miss and record it**, as with A-1: the first player wins
  41.2% at the shipped start W, below the 42% floor, with the pooled 39.4% (interval
  about 36.7 to 42.2) also stated. P3 closes now with line 8 recorded as missed. It costs
  nothing, and it can be reversed until P8 and later by a rules update.
- b. **Look for a start that favours Light, then use a pie rule over the start.** One
  player picks where the lamp starts, the other picks a colour. That only balances the
  game if at least one start gives Light more than 50%. The three starts tried all favour
  Dusk. Before any run I would fix in writing the five untried starts, the seeds and
  400 Beacon games each. That is five runs of up to 3 hours each, and the most likely
  result is that no start favours Light and we end at a. A cheaper scan at Lantern level
  first is possible, but Lantern's balance may not match Beacon's.
- c. **Run the swap rule as you answered**, with the bars fixed in writing first, plus the
  swap rate and Light's colour share reported so that a misjudged pass shows up. About
  two hours. Expected result: a fail.
- If unanswered: P3 stays open on line 8 only. Nothing else waits on it.

## Part B: Gates reached

None in this sheet. G-007 (your tutorial run) and G-008 (the preview server) are closed
with your words in the ledger.

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| P5 | Closed, with line 9's person run recorded as NOT verified, as you instructed | Run a newcomer test after release; the result goes in the journal |
| Swap rule | Not built, no tutorial step added | Answer c |

## Part D: For information

- The look-and-feel verdict (line 15) will come to you on its own sheet at the end of
  P7, with screenshots.
