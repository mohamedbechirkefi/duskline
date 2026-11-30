# Decision sheet S-001: Original browser strategy game

Date: 2026-11-30

For the owner. Each item can be answered with a letter. The recommended option is marked
and comes first.

## Part A: Blocking

### A1. How often does the lamp step: once per round, or once per move?

Your seed says "a light travels around the board one step each turn". On a square board
with 8 lamp stations, stepping on every move locks each player to half the stations for
the whole game: one side always moves under the straight stations (N, E, S, W), the
other always under the diagonal ones. Balance then depends on which side gets which, and
on how strong the players are. Data: journal `2026-11-30-p0-proxies-iterations-1-2`.

- What it unblocks: closing P0 and starting P3 (engine and AI to release quality).
- **a. (recommended)** One step per round: the lamp steps before Light moves, then both
  players move under the same lamp. Both sides see every station. Balanced at both skill
  levels measured: Light wins 44% to 55% of decisive games over eight 200-game runs; at
  most 4.5% draws; median length 43 to 69 plies; depth 3 beats depth 2 in 95.5% of games.
  It reads as "each round, the lamp moves; both of you play under it", and the attacker
  alternates as the lamp goes round (it gives the landing page its story: tides of
  light). Cost: "turn" means a round, not each player's move. Reversible until P5.
- b. One step per move, as literally worded, starting at SW. Balanced at 8,000 nodes
  (Light 50.0% over 800 games) but Light wins only 41.8% at depth 3, below the 42% floor,
  so it will need a swap rule or more tuning, and each side keeps a fixed character
  (straight shadows against slanted ones). Reversible until P5.
- If unanswered: P0 stays open, the engine keeps both modes, and I work on unblocked
  P1 (the 2.5D art pipeline), which needs only the piece shapes.

## Part B: Gates reached

None.

## Part C: Defaults taken

| Choice | Default taken | How to reverse it |
| --- | --- | --- |
| Overlapping shadows | Add up (two shadows of 1 on a cell make 2), so pieces can gang up on the Spire. Max and sum measured about the same; sum gives more ways to attack. | One line in the rules and one engine flag |
| Army and board | 7x7; 4 Stones (height 1, move up to 3), 2 Pillars (height 2, up to 2), 1 Spire (height 3, up to 1); win by capturing the Spire | Engine data, cheap until P4 |
| Move limit | 120 plies, then greater total height wins; equal is a draw | Engine data |

## Part D: For information

- Originality: the bare seed is not new. SOLSTICE (a June 2026 jam game) moves a sun
  around the border and its shadows claim territory; Long Shadow (itch.io) rotates a sun
  90 degrees each move, and there shadow protects and light exposes. Neither removes
  pieces by shadow, and neither has this win condition, so the charter's originality
  stop rule does not apply. Shadow Chess (a 2025 jam game) could not be checked; its
  rules are not online. `docs/originality.md` names them all.
- Skill gradient: one more ply of search wins 91% to 96% of games, which is a good sign
  for replay depth. Doubling a fixed node budget is borderline (64.75% at 8,000 nodes)
  because it rarely buys a full extra ply.
