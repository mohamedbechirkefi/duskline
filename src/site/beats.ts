// The landing page's six beats (P6 task 1; docs/design.md storyboard, numbered as there).
// One engine game from a set start: each beat after the first applies its moves (or, for
// beat 2, only the lamp's step). The chain was found by tools/site/find-beats.ts and is
// checked by tests/beats.test.ts. Every number in the copy is listed in `facts`.
import { DEFAULT_RULES, applyMove, cloneState, lampAt, makeMove, newGame, type State } from '../engine/game.ts';
import { LEVELS } from '../engine/levels.ts';

export interface Beat {
  id: string;
  heading: string;
  copy: string[];
  /** Moves applied to the previous beat's state to reach this one (from, to). */
  moves: [number, number][];
  /** Lamp station shown: beat 1 the start, beat 2 the step, later beats the station their last move was played under. */
  station: number;
  state: State;
  /** Each number token in heading and copy, with the engine value it states. */
  facts: Record<string, number>;
}

const c = (x: number, y: number) => y * 7 + x;
export const START_PIECES: [number, number, number][] = [
  [3, 0, 3], [1, 1, 2], [5, 1, 2], [2, 1, 1], [4, 1, 1], [0, 2, 1], [6, 2, 1],
  [3, 6, -3], [1, 5, -2], [5, 5, -2], [2, 5, -1], [4, 5, -1], [0, 4, -1], [6, 4, -1],
];
export const START_LAMP = 2; // E: Light's first round is played under SE

function start(): State {
  const s = newGame(DEFAULT_RULES);
  s.board.fill(0);
  for (const [x, y, v] of START_PIECES) s.board[c(x, y)] = v;
  s.lamp = START_LAMP;
  return s;
}

const R = DEFAULT_RULES.range;
/** The game's two modes (new-game sheet in play/index.html: a friend, or the computer). */
export const MODES = ['local', 'ai'] as const;
interface Spec { id: string; heading: string; copy: string[]; moves: [number, number][]; lampStepOnly?: boolean; facts?: Record<string, number> }
const SPECS: Spec[] = [
  { id: 'night', heading: 'duskline', copy: ['The lamp moves. Your shadow takes.'], moves: [] },
  { id: 'lamp', heading: 'The lamp moves', copy: ['Every round the lamp steps to the next place around the board, and every shadow swings with it.'], moves: [], lampStepOnly: true },
  { id: 'move', heading: 'Tall pieces, long shadows', copy: [`A Stone runs up to ${R[1]} squares, a Pillar ${R[2]}, the Spire ${R[3]}. The taller the piece, the longer its shadow, and the slower it walks.`],
    moves: [[c(5, 1), c(4, 2)]], facts: { [String(R[1])]: R[1], [String(R[2])]: R[2], [String(R[3])]: R[3] } },
  { id: 'capture', heading: 'Your shadow takes', copy: ['Anything of theirs left fully in your shadow is gone.'], moves: [[c(0, 4), c(0, 5)], [c(4, 2), c(2, 4)]] },
  { id: 'spire', heading: 'Catch the Spire', copy: ['Take their Spire to win. Where your shadows overlap, they add up.'], moves: [[c(3, 6), c(3, 5)]] },
  { id: 'play', heading: 'Two ways to play', copy: ['A step too far: Light\'s next move takes the Spire, and Light wins.', `A friend on the same device, or the computer at ${LEVELS.length} levels: ${LEVELS.map((l) => l.name).join(', ')}.`],
    moves: [[c(1, 1), c(1, 3)]], facts: { [String(LEVELS.length)]: LEVELS.length, two: MODES.length } },
];

function build(): Beat[] {
  const out: Beat[] = [];
  let s = start();
  for (const spec of SPECS) {
    let station: number;
    if (out.length === 0) station = s.lamp;
    else if (spec.lampStepOnly) station = lampAt(s, 0);
    else {
      s = cloneState(s);
      for (const [f, t] of spec.moves) applyMove(s, makeMove(f, t));
      station = s.lamp;
    }
    out.push({ id: spec.id, heading: spec.heading, copy: spec.copy, moves: spec.moves, station, state: cloneState(s), facts: spec.facts ?? {} });
  }
  return out;
}

export const BEATS: Beat[] = build();
export const startState = start;
