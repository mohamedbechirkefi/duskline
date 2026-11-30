// Fixed positions for perft and cross-checks. Coordinates: x 0..6 west to east,
// y 0..6 south to north (Light's home row is y = 0). Pieces: [x, y, value], value
// +h for Light, -h for Dusk.
import { DEFAULT_RULES, newGame, STATIONS, type Side, type State } from '../src/engine/game.ts';

export function position(pieces: [number, number, number][], side: Side, lamp: string, ply: number): State {
  const s = newGame(DEFAULT_RULES);
  s.board.fill(0);
  for (const [x, y, v] of pieces) s.board[y * s.size + x] = v;
  s.side = side;
  s.lamp = STATIONS.indexOf(lamp as (typeof STATIONS)[number]);
  if (s.lamp < 0) throw new Error(`bad station ${lamp}`);
  s.ply = ply;
  return s;
}

/** Six positions with hand-counted perft(1), and perft(2) where it is hand-countable. */
export const PERFT_POSITIONS: { name: string; make: () => State; hand: Record<number, number>; why: string }[] = [
  {
    name: 'P1 two Spires', make: () => position([[3, 0, 3], [3, 6, -3]], 1, 'W', 0),
    hand: { 1: 5, 2: 25 },
    why: 'Light Spire on the south edge: N, NE, E, W, NW = 5. Lamp steps to NW, shadows fall SE, nothing reaches y = 6, so Dusk Spire on the north edge has its 5 each time: 25.',
  },
  {
    name: 'P2 corner Stone', make: () => position([[0, 0, 1], [6, 0, 3], [0, 6, -1], [6, 6, -3]], 1, 'W', 0),
    hand: { 1: 12, 2: 142 },
    why: 'Stone in the SW corner: 3 north, 3 east, 3 north-east = 9; Spire in the SE corner: N, W, NW = 3; 12. Dusk: Stone NW corner 3 south + 3 east + 3 south-east, Spire NE corner 3 = 12, less one when the Light Stone stands on (0,3) or (3,3) and cuts a Dusk Stone line: 12 x 12 - 2 = 142. Shadows fall SE from the south rows and capture nothing.',
  },
  {
    name: 'P3 blocked Pillar', make: () => position([[3, 3, 2], [5, 3, 1], [3, 4, -1], [0, 0, 3], [6, 6, -3]], 1, 'W', 0),
    hand: { 1: 32 },
    why: 'Pillar (3,3): N blocked by the Dusk Stone 0, E 1 (own Stone at (5,3)), the other six directions 2 each = 13. Stone (5,3): N 3, NE 1, E 1, SE 1, S 3, SW 3, W 1 (Pillar at (3,3)), NW 3 = 16. Spire (0,0): 3. Total 32.',
  },
  {
    name: 'P4 Dusk to move', make: () => position([[3, 6, -3], [0, 6, -2], [3, 0, 3]], -1, 'NW', 1),
    hand: { 1: 11, 2: 55 },
    why: 'Dusk Spire (3,6): 5; Dusk Pillar (0,6): 2 south, 2 east, 2 south-east = 6; 11. Shadows at NW fall SE from the north rows and cannot reach (3,0); then the lamp steps to N and the Light Spire has its 5: 55.',
  },
  {
    name: 'P5 start', make: () => newGame(DEFAULT_RULES),
    hand: { 1: 41 },
    why: 'Home row S P S X S P S on y = 0. Stones: x=0: N 3 + NE 3 = 6; x=2: N 3, NE 3, NW 2 = 8; x=4: 8; x=6: N 3 + NW 3 = 6. Pillars x=1: N 2, NE 2, NW 1 = 5; x=5: 5. Spire x=3: N, NE, NW = 3. 6+8+8+6+5+5+3 = 41.',
  },
  {
    name: 'P6 Spire capture', make: () => position([[0, 5, 3], [2, 3, -3], [6, 6, -1]], 1, 'W', 0),
    hand: { 1: 5, 2: 68 },
    why: 'Light Spire (0,5): N, NE, E, S, SE = 5. Lamp steps to NW, shadows fall SE. The move to (1,4) casts 3 on (2,3) and captures the Dusk Spire: game over, 0 leaves. The other four capture nothing; Dusk then has Spire 8 + corner Stone 9 = 17 each: 4 x 17 = 68.',
  },
];

/** Depths 3 and 4: engine counts, recomputed by the reference in tests/crosscheck.test.ts. */
export const DEEP: Record<string, [number, number]> = {
  'P1 two Spires': [170, 1156],
  'P2 corner Stone': [2339, 38323],
  'P3 blocked Pillar': [20921, 359902],
  'P4 Dusk to move': [760, 5162],
  'P5 start': [76176, 3468220],
  'P6 Spire capture': [353, 6573],
};
