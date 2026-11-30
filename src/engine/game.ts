// Moving-lamp rules engine. Pure: no imports outside src/engine/.
// Section numbers refer to docs/rules.md.

export type Side = 1 | -1; // 1 = Light (south, moves first), -1 = Dusk (north)

export interface Rules {
  size: number; // board is size x size (rules 1)
  homeRow: number[]; // heights on the home row, west to east (rules 2)
  range: number[]; // range[h]: cells a piece of height h may travel (rules 3)
  combine: 'max' | 'sum'; // how overlapping shadows combine (rules 4)
  lampStart: number; // station index before Light's first turn (rules 1)
  plyLimit: number; // rules 6
  lampStep: 'turn' | 'round'; // the lamp steps every turn, or only before Light's turn (rules 3)
}

export const DEFAULT_RULES: Rules = {
  size: 7,
  homeRow: [1, 2, 1, 3, 1, 2, 1],
  range: [0, 3, 2, 1],
  combine: 'sum',
  lampStart: 6, // W (P0 iteration 2)
  plyLimit: 120,
  lampStep: 'round', // owner, S-001 (a)
};

// Lamp stations clockwise: N, NE, E, SE, S, SW, W, NW (rules 1).
export const STATIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
// Position of each station relative to the board, as (dx, dy), north = +y.
const STATION_VEC: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1],
];
const DIRS: ReadonlyArray<readonly [number, number]> = STATION_VEC;
/** The eight directions a piece may move in (rules 3). */
export const DIRECTIONS = DIRS;
/** Number of cells a piece of height h darkens (rules 4). */
export const shadowLength = (h: number) => h;

/** Shadow direction for a lamp station: directly away from the lamp (rules 4). */
export function shadowDir(station: number): readonly [number, number] {
  const [dx, dy] = STATION_VEC[station];
  return [-dx, -dy];
}

/** The lamp station used on the turn `k` plies from now (k = 0: the coming turn). */
export function lampAt(s: State, k: number): number {
  if (s.rules.lampStep === 'turn') return (s.lamp + k + 1) & 7;
  let steps = 0;
  for (let i = 0, side = s.side; i <= k; i++, side = -side as Side) if (side === 1) steps++;
  return (s.lamp + steps) & 7;
}

export interface State {
  rules: Rules;
  size: number;
  /** cell = y * size + x; value 0 empty, +h Light piece of height h, -h Dusk piece. */
  board: Int8Array;
  lamp: number;
  side: Side;
  ply: number;
}

export interface Undo {
  move: number;
  lampBefore: number;
  captured: number[]; // pairs: cell, value
}

export type Move = number; // from * 256 + to

export const moveFrom = (m: Move) => m >> 8;
export const moveTo = (m: Move) => m & 255;
export const makeMove = (from: number, to: number): Move => (from << 8) | to;

export function newGame(rules: Rules = DEFAULT_RULES): State {
  const n = rules.size;
  if (rules.homeRow.length !== n) throw new Error('home row length must equal board size');
  const board = new Int8Array(n * n);
  for (let x = 0; x < n; x++) {
    board[x] = rules.homeRow[x];
    board[(n - 1) * n + x] = -rules.homeRow[x];
  }
  return { rules, size: n, board, lamp: rules.lampStart, side: 1, ply: 0 };
}

export function cloneState(s: State): State {
  return { ...s, board: s.board.slice() };
}

/** Legal moves for the side to move (rules 3, step 2). */
export function legalMoves(s: State, out: Move[] = []): Move[] {
  out.length = 0;
  const n = s.size;
  const b = s.board;
  for (let c = 0; c < b.length; c++) {
    const v = b[c] * s.side;
    if (v <= 0) continue;
    const r = s.rules.range[v];
    const x0 = c % n;
    const y0 = (c / n) | 0;
    for (const [dx, dy] of DIRS) {
      let x = x0;
      let y = y0;
      for (let k = 0; k < r; k++) {
        x += dx;
        y += dy;
        if (x < 0 || y < 0 || x >= n || y >= n) break;
        const t = y * n + x;
        if (b[t] !== 0) break;
        out.push(makeMove(c, t));
      }
    }
  }
  return out;
}

/**
 * Shadow heights cast by `side`'s pieces with the lamp at `station` (rules 4).
 * Returns an array indexed by cell.
 */
export function shadowMap(s: State, side: Side, station: number, out?: Int8Array): Int8Array {
  const n = s.size;
  const b = s.board;
  const map = out ?? new Int8Array(b.length);
  map.fill(0);
  const [dx, dy] = shadowDir(station);
  const sum = s.rules.combine === 'sum';
  for (let c = 0; c < b.length; c++) {
    const h = b[c] * side;
    if (h <= 0) continue;
    let x = c % n;
    let y = (c / n) | 0;
    const len = shadowLength(h);
    for (let k = 1; k <= len; k++) {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= n || y >= n) break;
      const t = y * n + x;
      const depth = h - k + 1;
      if (sum) map[t] += depth;
      else if (depth > map[t]) map[t] = depth;
    }
  }
  return map;
}

const scratch = new Map<number, Int8Array>();
function scratchFor(len: number): Int8Array {
  let a = scratch.get(len);
  if (!a) {
    a = new Int8Array(len);
    scratch.set(len, a);
  }
  return a;
}

/** Plays one turn: lamp steps, piece moves, mover's shadows capture (rules 3). */
export function applyMove(s: State, m: Move): Undo {
  const from = moveFrom(m);
  const to = moveTo(m);
  const b = s.board;
  const lampBefore = s.lamp;
  s.lamp = lampAt(s, 0);
  b[to] = b[from];
  b[from] = 0;
  const map = shadowMap(s, s.side, s.lamp, scratchFor(b.length));
  const captured: number[] = [];
  for (let c = 0; c < b.length; c++) {
    const h = -b[c] * s.side; // enemy height
    if (h > 0 && map[c] >= h) {
      captured.push(c, b[c]);
      b[c] = 0;
    }
  }
  s.side = -s.side as Side;
  s.ply++;
  return { move: m, lampBefore, captured };
}

export function undoMove(s: State, u: Undo): void {
  const b = s.board;
  s.side = -s.side as Side;
  s.ply--;
  for (let i = 0; i < u.captured.length; i += 2) b[u.captured[i]] = u.captured[i + 1];
  const from = moveFrom(u.move);
  const to = moveTo(u.move);
  b[from] = b[to];
  b[to] = 0;
  s.lamp = u.lampBefore;
}

/** Total height of `side`'s pieces still on the board. */
export function material(s: State, side: Side): number {
  let t = 0;
  for (let c = 0; c < s.board.length; c++) {
    const h = s.board[c] * side;
    if (h > 0) t += h;
  }
  return t;
}

export function hasSpire(s: State, side: Side): boolean {
  const target = 3 * side;
  for (let c = 0; c < s.board.length; c++) if (s.board[c] === target) return true;
  return false;
}

export type Result = { over: false } | { over: true; winner: Side | 0; reason: 'spire' | 'stuck' | 'limit' };

/** End-of-game test for the position with `s.side` to move (rules 6). */
export function result(s: State): Result {
  if (!hasSpire(s, s.side)) return { over: true, winner: -s.side as Side, reason: 'spire' };
  if (!hasSpire(s, -s.side as Side)) return { over: true, winner: s.side, reason: 'spire' };
  if (s.ply >= s.rules.plyLimit) {
    const a = material(s, 1);
    const d = material(s, -1);
    return { over: true, winner: a > d ? 1 : a < d ? -1 : 0, reason: 'limit' };
  }
  if (legalMoves(s).length === 0) return { over: true, winner: -s.side as Side, reason: 'stuck' };
  return { over: false };
}

/** Leaf count of the move tree to `depth` plies; finished games are not expanded (charter 4a). */
export function perft(s: State, depth: number): number {
  if (depth === 0) return 1;
  if (result(s).over) return 0;
  const moves = legalMoves(s).slice();
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) {
    const u = applyMove(s, m);
    n += perft(s, depth - 1);
    undoMove(s, u);
  }
  return n;
}

export function key(s: State): string {
  return `${s.side}|${s.lamp}|${s.ply}|${Array.from(s.board).join(',')}`;
}
