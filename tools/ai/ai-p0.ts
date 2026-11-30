// Frozen copy of the P0 search (commit c6338ad), for the P3 no-regression match only.
// Alpha-beta search with a fixed node budget and seeded noise (charter: shipped level
// budget). Pure: no imports outside src/engine/.
import {
  applyMove, undoMove, legalMoves, shadowMap, hasSpire, material, lampAt,
  type Move, type Side, type State,
} from '../../src/engine/game.ts';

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

interface Ctx { nodes: number; limit: number; moves: Move[][] }

function negamax(s: State, depth: number, alpha: number, beta: number, ctx: Ctx, ply: number): number {
  if (++ctx.nodes > ctx.limit) throw new Budget();
  const t = terminal(s);
  if (t !== null) return t;
  if (depth === 0) return evaluate(s);
  const moves = legalMoves(s, (ctx.moves[ply] ??= []));
  if (moves.length === 0) return -WIN + s.ply; // stuck: side to move loses (rules 6)
  let best = -Infinity;
  const list = moves.slice();
  for (const m of list) {
    const u = applyMove(s, m);
    let v: number;
    try {
      v = -negamax(s, depth - 1, -beta, -alpha, ctx, ply + 1);
    } finally {
      undoMove(s, u);
    }
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export interface Choice { move: Move; depth: number; nodes: number; score: number }

/** Picks a move for the side to move. Every returned move is in legalMoves(s). */
export function chooseMove(s0: State, cfg: AiConfig, rand: () => number): Choice {
  const s: State = { ...s0, board: s0.board.slice() };
  const root = legalMoves(s).slice();
  if (root.length === 0) throw new Error('no legal moves');
  // Shuffle so equal scores do not always favour the first generated move.
  for (let i = root.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [root[i], root[j]] = [root[j], root[i]];
  }
  const ctx: Ctx = { nodes: 0, limit: Infinity, moves: [] };
  let scores: number[] | null = null;
  let depthDone = 0;
  const maxDepth = cfg.maxDepth ?? 32;
  for (let depth = 1; depth <= maxDepth; depth++) {
    // Depth 1 always completes; deeper iterations stop at the budget.
    ctx.limit = depth === 1 ? Infinity : cfg.nodes;
    const cur: number[] = [];
    try {
      for (const m of root) {
        const u = applyMove(s, m);
        try {
          cur.push(-negamax(s, depth - 1, -WIN * 2, WIN * 2, ctx, 1));
        } finally {
          undoMove(s, u);
        }
      }
    } catch (e) {
      if (e instanceof Budget) break;
      throw e;
    }
    scores = cur;
    depthDone = depth;
    // Order root moves best first for the next iteration.
    const order = root.map((m, i) => [m, cur[i]] as const).sort((a, b) => b[1] - a[1]);
    for (let i = 0; i < order.length; i++) { root[i] = order[i][0]; scores[i] = order[i][1]; }
    if (Math.abs(scores[0]) >= WIN / 2) break; // a forced result is found
    if (ctx.nodes >= cfg.nodes) break;
  }
  const sc = scores!;
  const top = Math.max(...sc);
  const near: number[] = [];
  for (let i = 0; i < root.length; i++) if (sc[i] >= top - cfg.noise) near.push(i);
  const pick = near[Math.floor(rand() * near.length)];
  return { move: root[pick], depth: depthDone, nodes: ctx.nodes, score: sc[pick] };
}
