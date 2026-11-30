# Rules (final, D-007)

The rules of Duskline (name chosen by the owner, D-009). Values marked *tunable* were set
by the P0 measurements and are listed in section 8; they are final since D-007.

## 1. Board and lamp

- A square board of 7 by 7 cells (*tunable*). Columns run west to east, rows south to
  north. Light sits on the south edge, Dusk on the north edge.
- The lamp stands on one of eight stations around the board: N, NE, E, SE, S, SW, W, NW.
  It starts at W (*tunable*; see section 8) and steps before Light's first move.

## 2. Pieces

Each player has seven pieces (*tunable*) of three heights:

| Piece | Height | Moves up to | Count |
| --- | --- | --- | --- |
| Stone | 1 | 3 cells | 4 |
| Pillar | 2 | 2 cells | 2 |
| Spire | 3 | 1 cell | 1 |

Starting row, west to east, on each player's home row: Stone, Pillar, Stone, Spire, Stone,
Pillar, Stone.

## 3. A turn

Light moves first. A round is Light's turn followed by Dusk's turn. On your turn:

1. **The lamp steps** one station clockwise (N, NE, E, SE, S, SW, W, NW, then N), but
   only at the start of each round, before Light moves. Dusk then moves under the same
   lamp, so both players play every station in turn.
2. **You move** one of your pieces in a straight line in any of the eight directions, up
   to its range, onto an empty cell. It cannot pass through or land on another piece.
   You must move.
3. **Your shadows capture.** Enemy pieces standing fully in your shadow are removed.

## 4. Shadows

- Every piece casts a shadow in the direction directly away from the lamp (lamp at N:
  shadow points S; lamp at NE: shadow points SW, along the diagonal).
- A piece of height h darkens the h cells behind it. The shadow is tallest next to the
  piece and shrinks by one per cell: on the k-th cell behind it the shadow is h - k + 1
  tall.
- Shadows pass over other pieces and off the board.
- Where several of your shadows fall on the same cell, their heights add up.
- A piece is **fully in shadow** when the shadow on its cell is at least as tall as the
  piece.

## 5. Capture

At step 3 of your turn, every enemy piece fully in your shadow is captured, all at once.
Your own shadows never harm your own pieces, and nothing is captured on your opponent's
turn except by their shadows.

## 6. End of the game

- You win when you capture the enemy Spire.
- You lose if you have no legal move at the start of your move.
- Move limit (*tunable*, 120 plies): when it is reached, the player with the greater total
  height of pieces left wins; equal totals are a draw.

## 7. Notes for the tutorial

The whole game in three sentences: the lamp moves, you move, anything of theirs inside
your shadow is gone. Tall pieces throw long shadows but walk slowly; short pieces run but
are easy to swallow.

Shipped tutorial (P5, `src/ui/tutorial-steps.ts`, opened from "Learn to play" or `/play/?learn`):
five steps on the real board: the lamp (where it starts and how it steps), a first move, a
shadow capture (lamp S), shadows adding up to take a Pillar (lamp W), and the check: find
the one move that takes the Spire (lamp N). The check cannot be skipped; a wrong move is
refused with a hint. Scripted time by the charter's formula: 66.6 s (journal p5-tutorial-timing).

## 8. Tunables and their current values

| Tunable | Value | Set by |
| --- | --- | --- |
| board | 7x7 | draft |
| army | 4 Stone, 2 Pillar, 1 Spire | draft |
| range | 4 - height | draft |
| shadow combination | sum | P0 iteration 0 and 1 (max and sum measured about equal; sum gives more ways to reach the Spire) |
| lamp cadence | once per round, before Light moves | owner, sheet S-001 answer (a), 2026-11-30 |
| lamp start | W | P0 iteration 2 |
| move limit | 120 plies, height tiebreak | draft |
| proxy base budget | 8000 nodes; gradient measured by one extra ply | owner, sheet S-003 answer (b), 2026-11-30 |
