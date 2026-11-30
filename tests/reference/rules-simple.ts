// Independent reference implementation of docs/rules.md, written ONLY from that document,
// for cross-checking the engine. Deliberately simple and slow: plain arrays, literal rules.
//
// Values used (rules.md section 8): board 7x7, army 4 Stone / 2 Pillar / 1 Spire,
// range = 4 - height, shadow combination = sum, lamp steps once per round before Light
// moves, lamp start = W, move limit 120 plies with height tiebreak.
//
// AMBIGUITIES RESOLVED (rules.md line -> reading used here)
//
// A1. L11 "It starts at W ... and steps before Light's first move" together with L30-31
//     "steps one station clockwise ... only at the start of each round, before Light moves".
//     Reading: a new game has lamp = 'W'; at the start of Light's first turn it steps to
//     'NW', so the first round is played under NW. Every Light turn steps the lamp once;
//     Dusk's turn never steps it and plays under the same station as the Light turn before.
//     RefState.lamp is where the lamp stands NOW (before any step of the coming turn).
// A2. L30 "clockwise (N, NE, E, SE, S, SW, W, NW, then N)". Reading: the listed order is
//     the order; next of W is NW, next of NW is N.
// A3. L33-34 "in a straight line ... up to its range". Reading: 1..range steps along one of
//     the eight king directions; a diagonal step counts as one cell. Every intermediate
//     cell and the landing cell must be on the board and empty. Moving 0 cells is not a move.
// A4. L36 / L52 "Your shadows capture" / "every enemy piece fully in your shadow". Reading:
//     after the move, ALL of the mover's pieces (not just the moved one) cast shadows, using
//     the lamp station of this turn (after any step from A1). Only the mover's shadows are
//     summed (L46 "several of YOUR shadows"); the enemy's shadows play no part.
// A5. L40-41 "direction directly away from the lamp (lamp at N: shadow points S; lamp at
//     NE: shadow points SW, along the diagonal)". Reading: lamp station vector is the
//     compass vector (N = +y, E = +x); shadow direction is its negation; "the k-th cell
//     behind it" is the cell k diagonal/orthogonal steps away in that direction.
// A6. L44 "Shadows pass over other pieces and off the board". Reading: nothing blocks or
//     shortens a shadow; cells off the board are just ignored.
// A7. L47 "at least as tall as the piece": captured iff summed shadow height >= piece height.
// A8. L58 "You win when you capture the enemy Spire". Reading: in refResult, if a side has no
//     Spire on the board, the other side has won (reason 'spire'). Only one side loses pieces
//     per turn (L53-54), so both Spires cannot vanish at once.
// A9. L59 "no legal move at the start of your move". Reading: the side to move with zero
//     legal moves loses (reason 'stuck'); this includes having no pieces at all.
// A10. L60 "Move limit (120 plies): when it is reached". Reading: once ply >= 120 (120 turns
//     played), the game is over before the 121st turn; winner by greater total height of
//     remaining pieces, equal -> 'draw'. Order of checks in refResult: spire, then limit,
//     then stuck (a game that has reached the limit is over, so there is no "start of your
//     move" to be stuck at). A turn that captures the Spire on ply 120 is reported as 'spire'.
// A11. L31 "Dusk then moves under the same lamp" vs L11 "steps before Light's first move":
//     consistent with A1; there is no extra step at game start beyond Light's first turn.
// A12. refPlay does not refuse a move in a position where refResult says the game is over
//     (e.g. past the ply limit) as long as the move is mechanically legal; game-over gating
//     is left to the caller. It does throw for any move not in refLegalMoves.

export type SideName = 'light' | 'dusk';
export interface RefPiece { side: SideName; height: 1 | 2 | 3 }
export interface RefMove { fromX: number; fromY: number; toX: number; toY: number }
export interface RefState {
  board: (RefPiece | null)[][]; // board[y][x]
  lamp: string;
  toMove: SideName;
  ply: number;
}

// Section 8: board 7x7.
const SIZE = 7;
// Section 8: move limit 120 plies.
const PLY_LIMIT = 120;

// Section 1 / 3.1: stations in clockwise order, with compass vectors (north = +y, east = +x).
const STATIONS: { name: string; dx: number; dy: number }[] = [
  { name: 'N', dx: 0, dy: 1 },
  { name: 'NE', dx: 1, dy: 1 },
  { name: 'E', dx: 1, dy: 0 },
  { name: 'SE', dx: 1, dy: -1 },
  { name: 'S', dx: 0, dy: -1 },
  { name: 'SW', dx: -1, dy: -1 },
  { name: 'W', dx: -1, dy: 0 },
  { name: 'NW', dx: -1, dy: 1 },
];

// Section 3.2: the eight directions of movement.
const DIRECTIONS: { dx: number; dy: number }[] = [
  { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 1, dy: 0 }, { dx: 1, dy: -1 },
  { dx: 0, dy: -1 }, { dx: -1, dy: -1 }, { dx: -1, dy: 0 }, { dx: -1, dy: 1 },
];

function stationIndex(name: string): number {
  for (let i = 0; i < STATIONS.length; i++) {
    if (STATIONS[i].name === name) return i;
  }
  throw new Error('unknown lamp station: ' + name);
}

// Section 3.1: one station clockwise.
function nextStation(name: string): string {
  const i = stationIndex(name);
  return STATIONS[(i + 1) % STATIONS.length].name;
}

function onBoard(x: number, y: number): boolean {
  return x >= 0 && x < SIZE && y >= 0 && y < SIZE;
}

function other(side: SideName): SideName {
  return side === 'light' ? 'dusk' : 'light';
}

// Section 8: range = 4 - height (Stone 3, Pillar 2, Spire 1; section 2 table).
function rangeOf(height: number): number {
  return 4 - height;
}

function copyBoard(board: (RefPiece | null)[][]): (RefPiece | null)[][] {
  const out: (RefPiece | null)[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: (RefPiece | null)[] = [];
    for (let x = 0; x < SIZE; x++) {
      const p = board[y][x];
      row.push(p === null ? null : { side: p.side, height: p.height });
    }
    out.push(row);
  }
  return out;
}

export function refNewGame(): RefState {
  const board: (RefPiece | null)[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: (RefPiece | null)[] = [];
    for (let x = 0; x < SIZE; x++) row.push(null);
    board.push(row);
  }
  // Section 2: home row west to east: Stone, Pillar, Stone, Spire, Stone, Pillar, Stone.
  const homeRow: (1 | 2 | 3)[] = [1, 2, 1, 3, 1, 2, 1];
  for (let x = 0; x < SIZE; x++) {
    // Section 1: Light on the south edge (y = 0), Dusk on the north edge (y = 6).
    board[0][x] = { side: 'light', height: homeRow[x] };
    board[SIZE - 1][x] = { side: 'dusk', height: homeRow[x] };
  }
  // Section 1 / 8: lamp starts at W. Section 3: Light moves first.
  return { board, lamp: 'W', toMove: 'light', ply: 0 };
}

export function refLegalMoves(s: RefState): RefMove[] {
  const moves: RefMove[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const p = s.board[y][x];
      if (p === null || p.side !== s.toMove) continue;
      const range = rangeOf(p.height);
      // Section 3.2: straight line, any of eight directions, up to range, onto an empty
      // cell, never passing through or landing on another piece.
      for (const d of DIRECTIONS) {
        for (let k = 1; k <= range; k++) {
          const tx = x + d.dx * k;
          const ty = y + d.dy * k;
          if (!onBoard(tx, ty)) break;
          if (s.board[ty][tx] !== null) break;
          moves.push({ fromX: x, fromY: y, toX: tx, toY: ty });
        }
      }
    }
  }
  return moves;
}

export function refPlay(
  s: RefState,
  m: RefMove,
): { next: RefState; captured: { x: number; y: number }[]; lampUsed: string } {
  // Legality check: the move must be one of the legal moves.
  let legal = false;
  for (const lm of refLegalMoves(s)) {
    if (lm.fromX === m.fromX && lm.fromY === m.fromY && lm.toX === m.toX && lm.toY === m.toY) {
      legal = true;
      break;
    }
  }
  if (!legal) throw new Error('illegal move: ' + JSON.stringify(m));

  const board = copyBoard(s.board);
  const mover = s.toMove;

  // Step 1 (section 3.1): the lamp steps one station clockwise only at the start of a
  // round, i.e. before Light moves. Dusk plays under the same lamp.
  let lamp = s.lamp;
  if (mover === 'light') lamp = nextStation(lamp);

  // Step 2 (section 3.2): move the piece.
  const piece = board[m.fromY][m.fromX];
  board[m.fromY][m.fromX] = null;
  board[m.toY][m.toX] = piece;

  // Step 3 (sections 3.3, 4, 5): the mover's shadows, summed per cell.
  const st = STATIONS[stationIndex(lamp)];
  const sdx = -st.dx; // section 4: directly away from the lamp
  const sdy = -st.dy;
  const shadow: number[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: number[] = [];
    for (let x = 0; x < SIZE; x++) row.push(0);
    shadow.push(row);
  }
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const p = board[y][x];
      if (p === null || p.side !== mover) continue; // only YOUR shadows (section 5)
      const h = p.height;
      for (let k = 1; k <= h; k++) {
        const cx = x + sdx * k;
        const cy = y + sdy * k;
        // Section 4: shadows pass over pieces and off the board (off-board cells ignored).
        if (!onBoard(cx, cy)) continue;
        shadow[cy][cx] += h - k + 1; // k-th cell: h - k + 1 tall; sum combination
      }
    }
  }
  // Section 5: every enemy piece fully in shadow (shadow >= height) is captured at once.
  const captured: { x: number; y: number }[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const p = board[y][x];
      if (p === null || p.side === mover) continue;
      if (shadow[y][x] >= p.height) captured.push({ x, y });
    }
  }
  for (const c of captured) board[c.y][c.x] = null;

  return {
    next: { board, lamp, toMove: other(mover), ply: s.ply + 1 },
    captured,
    lampUsed: lamp,
  };
}

function hasSpire(s: RefState, side: SideName): boolean {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const p = s.board[y][x];
      if (p !== null && p.side === side && p.height === 3) return true;
    }
  }
  return false;
}

function totalHeight(s: RefState, side: SideName): number {
  let t = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const p = s.board[y][x];
      if (p !== null && p.side === side) t += p.height;
    }
  }
  return t;
}

export function refResult(
  s: RefState,
): { over: false } | { over: true; winner: SideName | 'draw'; reason: 'spire' | 'stuck' | 'limit' } {
  // Section 6: you win when you capture the enemy Spire.
  if (!hasSpire(s, 'light')) return { over: true, winner: 'dusk', reason: 'spire' };
  if (!hasSpire(s, 'dusk')) return { over: true, winner: 'light', reason: 'spire' };
  // Section 6 / 8: move limit 120 plies, greater total height wins, equal is a draw.
  if (s.ply >= PLY_LIMIT) {
    const l = totalHeight(s, 'light');
    const d = totalHeight(s, 'dusk');
    const winner: SideName | 'draw' = l > d ? 'light' : d > l ? 'dusk' : 'draw';
    return { over: true, winner, reason: 'limit' };
  }
  // Section 6: you lose if you have no legal move at the start of your move.
  if (refLegalMoves(s).length === 0) {
    return { over: true, winner: other(s.toMove), reason: 'stuck' };
  }
  return { over: false };
}
