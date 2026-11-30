// Alpha-beta search with a fixed node budget and seeded noise (charter: shipped level
// budget). Pure: no imports outside src/engine/.
import {
  applyMove, undoMove, legalMoves, shadowMap, hasSpire, material, lampAt, moveFrom, moveTo,
  type Move, type Side, type State, type Undo,
} from './game.ts';

export interface AiConfig {
  nodes: number; // node budget per move
  noise: number; // root moves within `noise` of the best are picked at random
  maxDepth?: number;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WIN = 100000;
const VALUE = [0, 1, 3, 12]; // per height; the Spire's loss is terminal, its value guides safety

class Budget extends Error {}

function terminal(s: State): number | null {
  // Score from the side to move's view, or null if not over.
  if (!hasSpire(s, s.side)) return -WIN + s.ply;
  if (!hasSpire(s, -s.side as Side)) return WIN - s.ply;
  if (s.ply >= s.rules.plyLimit) {
    const d = material(s, s.side) - material(s, -s.side as Side);
    return d > 0 ? WIN / 2 : d < 0 ? -WIN / 2 : 0;
  }
  return null;
}

const mapA = new Map<number, Int8Array>();
function buf(len: number, slot: number): Int8Array {
  const k = len * 4 + slot;
  let a = mapA.get(k);
  if (!a) { a = new Int8Array(len); mapA.set(k, a); }
  return a;
}

/** Static evaluation from the side to move's view. */
export function evaluate(s: State): number {
  const b = s.board;
  const me = s.side;
  let score = 0;
  for (let c = 0; c < b.length; c++) {
    const v = b[c];
    if (v !== 0) score += (v * me > 0 ? 1 : -1) * VALUE[Math.abs(v)];
  }
  // Threats: what my shadows would hold at my next lamp station if nothing moved,
  // and what theirs would hold at theirs.
  const mine = shadowMap(s, me, lampAt(s, 0), buf(b.length, 0));
  const theirs = shadowMap(s, -me as Side, lampAt(s, 1), buf(b.length, 1));
  for (let c = 0; c < b.length; c++) {
    const v = b[c] * me;
    if (v < 0 && mine[c] >= -v) score += 0.5 * VALUE[-v];
    else if (v > 0 && theirs[c] >= v) score -= 0.3 * VALUE[v];
  }
  return score;
}

// ---- Search (P3): transposition table, move ordering, exact-noise root ----------------

// Zobrist keys: two independent 32-bit hashes (index and lock). Fixed seed, so search is
// deterministic for a given position, budget and random source.
const ZN = 49 * 7 + 8 + 2 + 256;
const Z1 = new Int32Array(ZN);
const Z2 = new Int32Array(ZN);
{
  const r = mulberry32(0x5eed);
  for (let i = 0; i < ZN; i++) { Z1[i] = (r() * 4294967296) | 0; Z2[i] = (r() * 4294967296) | 0; }
}
const zPiece = (cell: number, v: number) => cell * 7 + v + 3;
const zLamp = (st: number) => 343 + st;
const Z_SIDE = 351;
const zPly = (p: number) => 353 + (p & 255);

function hashOf(s: State): [number, number] {
  let a = 0, b = 0;
  for (let c = 0; c < s.board.length; c++) if (s.board[c] !== 0) { a ^= Z1[zPiece(c, s.board[c])]; b ^= Z2[zPiece(c, s.board[c])]; }
  a ^= Z1[zLamp(s.lamp)] ^ Z1[zPly(s.ply)]; b ^= Z2[zLamp(s.lamp)] ^ Z2[zPly(s.ply)];
  if (s.side === -1) { a ^= Z1[Z_SIDE]; b ^= Z2[Z_SIDE]; }
  return [a, b];
}

/** Hash difference made by a move already applied to `s` (from the undo record). */
function delta(s: State, u: Undo, z: Int32Array): number {
  const v = s.board[moveTo(u.move)];
  let d = z[zPiece(moveFrom(u.move), v)] ^ z[zPiece(moveTo(u.move), v)];
  for (let i = 0; i < u.captured.length; i += 2) d ^= z[zPiece(u.captured[i], u.captured[i + 1])];
  return d ^ z[zLamp(u.lampBefore)] ^ z[zLamp(s.lamp)] ^ z[Z_SIDE] ^ z[zPly(s.ply - 1)] ^ z[zPly(s.ply)];
}

const EXACT = 1, LOWER = 2, UPPER = 3;
interface Table { mask: number; k1: Int32Array; k2: Int32Array; depth: Int8Array; flag: Int8Array; score: Float64Array; move: Int32Array }
const tables = new Map<number, Table>();
function tableFor(nodes: number): Table {
  let bits = 12;
  while (bits < 20 && 1 << bits < nodes * 2) bits++;
  let t = tables.get(bits);
  if (!t) {
    const n = 1 << bits;
    t = { mask: n - 1, k1: new Int32Array(n), k2: new Int32Array(n), depth: new Int8Array(n), flag: new Int8Array(n), score: new Float64Array(n), move: new Int32Array(n) };
    tables.set(bits, t);
  }
  t.flag.fill(0); // fresh per move: the choice depends only on the position and the inputs
  return t;
}

interface Ctx { nodes: number; limit: number; moves: Move[][]; tt: Table; killers: Int32Array; history: Int32Array }

function negamax(s: State, depth: number, alpha: number, beta: number, ctx: Ctx, ply: number, h1: number, h2: number): number {
  if (++ctx.nodes > ctx.limit) throw new Budget();
  const t = terminal(s);
  if (t !== null) return t;
  if (depth === 0) return evaluate(s);
  const tt = ctx.tt;
  const i = h1 & tt.mask;
  let ttMove = -1;
  if (tt.flag[i] !== 0 && tt.k1[i] === h1 && tt.k2[i] === h2) {
    ttMove = tt.move[i];
    if (tt.depth[i] >= depth) {
      const sc = tt.score[i], f = tt.flag[i];
      if (f === EXACT || (f === LOWER && sc >= beta) || (f === UPPER && sc <= alpha)) return sc;
    }
  }
  const gen = legalMoves(s, (ctx.moves[ply] ??= []));
  if (gen.length === 0) return -WIN + s.ply; // stuck: side to move loses (rules 6)
  // Order: table move, two killers, then history; insertion sort on a short list.
  const n = gen.length;
  const list = new Array<number>(n), key = new Array<number>(n);
  const k0 = ctx.killers[ply * 2], k1 = ctx.killers[ply * 2 + 1];
  for (let j = 0; j < n; j++) {
    const m = gen[j];
    const k = m === ttMove ? 1e9 : m === k0 ? 1e8 : m === k1 ? 1e8 - 1 : ctx.history[((m >> 8) << 6) | (m & 63)];
    let p = j;
    while (p > 0 && key[p - 1] < k) { key[p] = key[p - 1]; list[p] = list[p - 1]; p--; }
    key[p] = k; list[p] = m;
  }
  const alpha0 = alpha;
  let best = -Infinity, bestMove = list[0];
  for (let j = 0; j < n; j++) {
    const m = list[j];
    const u = applyMove(s, m);
    const v = -negamax(s, depth - 1, -beta, -alpha, ctx, ply + 1, h1 ^ delta(s, u, Z1), h2 ^ delta(s, u, Z2));
    undoMove(s, u);
    if (v > best) { best = v; bestMove = m; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) {
      if (m !== k0) { ctx.killers[ply * 2 + 1] = k0; ctx.killers[ply * 2] = m; }
      ctx.history[((m >> 8) << 6) | (m & 63)] += depth * depth;
      break;
    }
  }
  tt.k1[i] = h1; tt.k2[i] = h2; tt.depth[i] = depth; tt.score[i] = best; tt.move[i] = bestMove;
  tt.flag[i] = best <= alpha0 ? UPPER : best >= beta ? LOWER : EXACT;
  return best;
}

export interface Choice { move: Move; depth: number; nodes: number; score: number }

/**
 * Picks a move for the side to move. Every returned move is in legalMoves(s).
 * Noise: the move is drawn uniformly from the root moves whose score at the deepest
 * completed depth is within `noise` of the best. Moves outside that band are only proven
 * to be outside it (null window), which gives the same set as scoring every move fully.
 */
export function chooseMove(s0: State, cfg: AiConfig, rand: () => number): Choice {
  const s: State = { ...s0, board: s0.board.slice() };
  const root = legalMoves(s).slice();
  if (root.length === 0) throw new Error('no legal moves');
  for (let i = root.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [root[i], root[j]] = [root[j], root[i]];
  }
  const ctx: Ctx = { nodes: 0, limit: Infinity, moves: [], tt: tableFor(cfg.nodes), killers: new Int32Array(2 * 160).fill(-1), history: new Int32Array(64 * 64) };
  const [h1, h2] = hashOf(s);
  let scores: number[] | null = null;
  let exact: boolean[] = [];
  let depthDone = 0;
  const maxDepth = cfg.maxDepth ?? 32;
  const EPS = 1e-6;
  for (let depth = 1; depth <= maxDepth; depth++) {
    ctx.limit = depth === 1 ? Infinity : cfg.nodes;
    const cur: number[] = [];
    const ex: boolean[] = [];
    let top = -Infinity;
    try {
      for (const m of root) {
        const u = applyMove(s, m);
        const c1 = h1 ^ delta(s, u, Z1), c2 = h2 ^ delta(s, u, Z2);
        let v: number;
        let isExact = true;
        if (top === -Infinity) {
          v = -negamax(s, depth - 1, -WIN * 2, WIN * 2, ctx, 1, c1, c2);
        } else {
          const floor = top - cfg.noise - EPS; // below this a move can never be picked
          v = -negamax(s, depth - 1, -(floor + EPS), -floor, ctx, 1, c1, c2);
          if (v > floor) v = -negamax(s, depth - 1, -WIN * 2, -floor, ctx, 1, c1, c2);
          else isExact = false;
        }
        undoMove(s, u);
        cur.push(v); ex.push(isExact);
        if (v > top) top = v;
      }
    } catch (e) {
      if (e instanceof Budget) break;
      throw e;
    }
    scores = cur; exact = ex;
    depthDone = depth;
    const order = root.map((m, i) => [m, cur[i], ex[i]] as const).sort((a, b) => b[1] - a[1]);
    for (let i = 0; i < order.length; i++) { root[i] = order[i][0]; scores[i] = order[i][1]; exact[i] = order[i][2]; }
    if (Math.abs(scores[0]) >= WIN / 2) break; // a forced result is found
    if (ctx.nodes >= cfg.nodes) break;
  }
  const sc = scores!;
  const top = Math.max(...sc);
  const near: number[] = [];
  for (let i = 0; i < root.length; i++) if (exact[i] && sc[i] >= top - cfg.noise) near.push(i);
  const pick = near[Math.floor(rand() * near.length)];
  return { move: root[pick], depth: depthDone, nodes: ctx.nodes, score: sc[pick] };
}

/** For tests only: full and incremental position hashes. */
export const __hash = { hashOf, delta: (s: State, u: Undo) => [delta(s, u, Z1), delta(s, u, Z2)] as const };

/** The shipped levels (charter line 6). Values set in P3; see DECISIONS and journal p3-*. */
export interface Level { name: string; nodes: number; maxDepth?: number; noise: number }
export const LEVELS: Level[] = [
  { name: 'Candle', nodes: 8000, maxDepth: 2, noise: 1.0 },
  { name: 'Lantern', nodes: 24000, noise: 0.3 },
  { name: 'Beacon', nodes: 600000, noise: 0.3 },
]; // D-010
