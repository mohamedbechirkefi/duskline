// The tutorial script (P5 task 1): one source for the UI, the tests and the timing.
// Conventions: a step's station is lampAt(pos, 0), the station its move is played under
// (the engine steps the lamp before Light moves). Cells are y * 7 + x, y = 0 on Light's side.
// An action is one tap or key press that changes state: a move is two, Next is one.
import { DEFAULT_RULES, STATIONS, lampAt, newGame, type State } from '../engine/game.ts';

export type Kind = 'lamp' | 'move' | 'capture' | 'sum' | 'check';
export interface Step {
  id: string;
  kind: Kind;
  title: string;
  lines: string[];
  /** Builds the step's set position (a fresh state each call). */
  position: () => State;
  /** 'next': one Next press; 'move': one move from `complete` (or any legal move if 'any'). */
  action: 'next' | 'move';
  complete: 'any' | [number, number][];
  /** Capture steps: the enemy cell the completing move must take. */
  target?: number;
  /** Hint shown when the check's move is wrong. */
  hint?: string;
}

const c = (x: number, y: number) => y * 7 + x;
/** A position with only the listed pieces; `station` is the one Light's move is played under. */
function setPosition(pieces: [number, number, number][], station: number): State {
  const s = newGame(DEFAULT_RULES);
  s.board.fill(0);
  for (const [x, y, v] of pieces) s.board[c(x, y)] = v;
  s.lamp = (station + 7) & 7; // the lamp steps once before Light's move
  s.side = 1;
  s.ply = 0;
  return s;
}

const opening = () => newGame(DEFAULT_RULES);
const firstStation = STATIONS[lampAt(opening(), 0)];
const S = 4, W = 6, N = 0;

export const STEPS: Step[] = [
  {
    id: 'lamp', kind: 'lamp', title: 'The lamp',
    lines: [
      `The lamp stands at ${STATIONS[DEFAULT_RULES.lampStart]}. Each round it steps one place clockwise, to ${firstStation} now.`,
      'Light moves, then Dusk, under the same lamp.',
    ],
    position: opening, action: 'next', complete: [],
  },
  {
    id: 'move', kind: 'move', title: 'Move',
    lines: [
      'Tap one of your pieces, then a marked square. Pieces move in a straight line in any direction.',
      'A Stone goes up to 3 squares, a Pillar 2, the Spire 1.',
    ],
    position: opening, action: 'move', complete: 'any',
  },
  {
    id: 'capture', kind: 'capture', title: 'Shadows capture',
    lines: [
      'Every piece casts a shadow away from the lamp: a Stone 1 square, a Pillar 2, the Spire 3. It is deepest next to the piece, one less on each square after.',
      'The lamp is at S. Move your Pillar so their Stone ends in your shadow.',
    ],
    position: () => setPosition([[0, 0, 3], [3, 2, 2], [6, 6, -3], [3, 5, -1]], S),
    action: 'move', complete: [[c(3, 2), c(3, 3)], [c(3, 2), c(3, 4)]], target: c(3, 5),
  },
  {
    id: 'sum', kind: 'sum', title: 'Shadows add up',
    lines: [
      'A piece is taken only by a shadow at least as tall as the piece. A Pillar needs 2.',
      'The lamp is at W. Your shadows add up: take their Pillar with two of them.',
    ],
    position: () => setPosition([[0, 0, 3], [2, 2, 2], [3, 4, 1], [6, 6, -3], [4, 4, -2]], W),
    action: 'move', complete: [[c(2, 2), c(2, 4)]], target: c(4, 4),
  },
  {
    id: 'check', kind: 'check', title: 'Take the Spire',
    lines: [
      'Take their Spire and you win. It needs a shadow 3 deep.',
      'The lamp is at N. Find the winning move.',
    ],
    position: () => setPosition([[6, 0, 3], [3, 4, 2], [5, 3, 2], [0, 6, -1], [3, 2, -3]], N),
    action: 'move', complete: [[c(5, 3), c(3, 3)]], target: c(3, 2),
    hint: 'Not yet: count the shadow on their Spire. Two shadows in a line add up.',
  },
];

export const DONE_LINES = ['You have it. Now play a game.'];

/** Charter line 9: 2 s per action plus reading at 200 words per minute for every line shown. */
export function actionsOf(steps: Step[]): number {
  return steps.reduce((a, s) => a + (s.action === 'next' ? 1 : 2), 0);
}
export function wordsOf(steps: Step[]): number {
  const count = (t: string) => t.split(/\s+/).filter(Boolean).length;
  return steps.reduce((a, s) => a + count(s.title) + s.lines.reduce((b, l) => b + count(l), 0), 0) // the hint shows only off the scripted path
    + DONE_LINES.reduce((b, l) => b + count(l), 0);
}
export function scriptedSeconds(steps: Step[] = STEPS): number {
  return 2 * actionsOf(steps) + (wordsOf(steps) / 200) * 60;
}
