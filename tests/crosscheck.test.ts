// Charter 4b: the fast engine against an independent, deliberately simple implementation
// (tests/reference/rules-simple.ts, written from docs/rules.md alone without reading
// src/engine/). Every ply of 2,000 random games: legal move set, captures, lamp station,
// game result. Also recomputes the pinned perft depths of tests/perft.test.ts.
import { describe, expect, it } from 'vitest';
import {
  STATIONS, applyMove, legalMoves, makeMove, newGame, result, type State,
} from '../src/engine/game.ts';
import { mulberry32 } from '../src/engine/ai.ts';
import {
  refLegalMoves, refNewGame, refPlay, refResult, type RefState,
} from './reference/rules-simple.ts';
import { DEEP, PERFT_POSITIONS } from './positions.ts';

const N = 7;
const cell = (x: number, y: number) => y * N + x;

function toRef(s: State): RefState {
  const board: RefState['board'] = [];
  for (let y = 0; y < N; y++) {
    const row: RefState['board'][number] = [];
    for (let x = 0; x < N; x++) {
      const v = s.board[cell(x, y)];
      row.push(v === 0 ? null : { side: v > 0 ? 'light' : 'dusk', height: Math.abs(v) as 1 | 2 | 3 });
    }
    board.push(row);
  }
  return { board, lamp: STATIONS[s.lamp], toMove: s.side === 1 ? 'light' : 'dusk', ply: s.ply };
}

const refMoveSet = (r: RefState) => refLegalMoves(r).map((m) => makeMove(cell(m.fromX, m.fromY), cell(m.toX, m.toY))).sort((a, b) => a - b);
function sameResult(s: State, r: RefState): boolean {
  const a = result(s);
  const b = refResult(r);
  if (!a.over || !b.over) return a.over === b.over;
  const w = a.winner === 1 ? 'light' : a.winner === -1 ? 'dusk' : 'draw';
  return w === b.winner && a.reason === b.reason;
}

function refPerft(r: RefState, d: number): number {
  if (d === 0) return 1;
  if (refResult(r).over) return 0;
  const ms = refLegalMoves(r);
  if (d === 1) return ms.length;
  let n = 0;
  for (const m of ms) n += refPerft(refPlay(r, m).next, d - 1);
  return n;
}

describe('charter 4b: cross-check against the independent implementation', () => {
  it('2,000 random games agree on every ply', () => {
    const rand = mulberry32(4242);
    let plies = 0;
    for (let g = 0; g < 2000; g++) {
      const s = newGame();
      let r = refNewGame();
      if (JSON.stringify(toRef(s)) !== JSON.stringify(r)) throw new Error('start positions differ');
      for (;;) {
        if (!sameResult(s, r)) throw new Error(`game ${g} ply ${s.ply}: results differ ${JSON.stringify(result(s))} vs ${JSON.stringify(refResult(r))}`);
        if (result(s).over) break;
        const fast = legalMoves(s).slice().sort((a, b) => a - b);
        const slow = refMoveSet(r);
        if (fast.join() !== slow.join()) throw new Error(`game ${g} ply ${s.ply}: move sets differ`);
        const m = fast[Math.floor(rand() * fast.length)];
        const u = applyMove(s, m);
        const out = refPlay(r, { fromX: (m >> 8) % N, fromY: ((m >> 8) / N) | 0, toX: (m & 255) % N, toY: ((m & 255) / N) | 0 });
        r = out.next;
        const capFast = u.captured.filter((_, i) => i % 2 === 0).sort((a, b) => a - b);
        const capSlow = out.captured.map((c) => cell(c.x, c.y)).sort((a, b) => a - b);
        if (capFast.join() !== capSlow.join()) throw new Error(`game ${g} ply ${s.ply}: captures differ ${capFast} vs ${capSlow}`);
        if (STATIONS[s.lamp] !== out.lampUsed) throw new Error(`game ${g} ply ${s.ply}: lamp ${STATIONS[s.lamp]} vs ${out.lampUsed}`);
        if (JSON.stringify(toRef(s)) !== JSON.stringify(r)) throw new Error(`game ${g} ply ${s.ply}: positions differ`);
        plies++;
      }
    }
    expect(plies).toBeGreaterThan(2000);
  }, 120000);

  it('perft depths 3 and 4 of the six positions agree', () => {
    for (const p of PERFT_POSITIONS) {
      expect([refPerft(toRef(p.make()), 3), refPerft(toRef(p.make()), 4)], p.name).toEqual(DEEP[p.name]);
    }
  }, 120000);
});
