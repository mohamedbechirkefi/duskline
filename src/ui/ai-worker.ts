// The AI runs here, off the main thread (charter line 7).
import { DEFAULT_RULES, newGame } from '../engine/game.ts';
import { LEVELS, chooseMove, mulberry32 } from '../engine/ai.ts';

export interface SearchRequest { id: number; board: number[]; lamp: number; side: 1 | -1; ply: number; level: string; seed: number }
export interface SearchReply { id: number; move: number; depth: number; nodes: number; ms: number }

self.onmessage = (e: MessageEvent<SearchRequest>) => {
  const q = e.data;
  const lv = LEVELS.find((l) => l.name === q.level) ?? LEVELS[0];
  const s = { ...newGame(DEFAULT_RULES), board: Int8Array.from(q.board), lamp: q.lamp, side: q.side, ply: q.ply };
  const t = performance.now();
  const c = chooseMove(s, lv, mulberry32(q.seed));
  const reply: SearchReply = { id: q.id, move: c.move, depth: c.depth, nodes: c.nodes, ms: performance.now() - t };
  (self as unknown as Worker).postMessage(reply);
};
