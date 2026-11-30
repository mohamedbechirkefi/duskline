import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEFAULT_RULES, applyMove, key, legalMoves, makeMove, newGame, result, shadowDir,
  shadowMap, undoMove, type State,
} from '../src/engine/game.ts';
import { LEVELS, __hash, chooseMove, mulberry32 } from '../src/engine/ai.ts';

const N = 7;
const cell = (x: number, y: number) => y * N + x;

function empty(lampBefore: number, combine: 'max' | 'sum' = 'max'): State {
  const s = newGame({ ...DEFAULT_RULES, combine });
  s.board.fill(0);
  s.lamp = lampBefore;
  return s;
}

describe('rules 4: shadow direction', () => {
  it('points directly away from each of the eight stations', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => shadowDir(i).join(','))).toEqual([
      '0,-1', '-1,-1', '-1,0', '-1,1', '0,1', '1,1', '1,0', '1,-1',
    ]);
  });
});

describe('rules 4: shadow length and height', () => {
  it('a Spire with the lamp at N darkens three cells south: 3, 2, 1', () => {
    const s = empty(0);
    s.board[cell(3, 5)] = 3;
    const m = shadowMap(s, 1, 0);
    expect([m[cell(3, 4)], m[cell(3, 3)], m[cell(3, 2)], m[cell(3, 1)]]).toEqual([3, 2, 1, 0]);
  });
  it('diagonal: a Pillar with the lamp at NE darkens two cells to the SW', () => {
    const s = empty(0);
    s.board[cell(3, 3)] = 2;
    const m = shadowMap(s, 1, 1);
    expect([m[cell(2, 2)], m[cell(1, 1)], m[cell(0, 0)]]).toEqual([2, 1, 0]);
  });
  it('shadows run off the board', () => {
    const s = empty(0);
    s.board[cell(0, 0)] = 3;
    const m = shadowMap(s, 1, 2); // lamp E, shadow W, off board at once
    expect(Array.from(m).every((v) => v === 0)).toBe(true);
  });
  it('overlap: max takes the taller, sum adds', () => {
    for (const [combine, want] of [['max', 1], ['sum', 2]] as const) {
      const s = empty(0, combine);
      s.board[cell(3, 3)] = 1; // shadow S onto (3,2) depth 1
      s.board[cell(3, 4)] = 2; // shadow S onto (3,3) depth 2 and (3,2) depth 1
      expect(shadowMap(s, 1, 0)[cell(3, 2)]).toBe(want);
    }
  });
});

describe('rules 1, 3 and 8: lamp cadence (owner, S-001 a)', () => {
  it('defaults to one step per round, starting at W', () => {
    expect(DEFAULT_RULES.lampStep).toBe('round');
    expect(DEFAULT_RULES.lampStart).toBe(6);
  });
  it('steps before Light moves, and Dusk moves under the same lamp', () => {
    const s = newGame(DEFAULT_RULES);
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      applyMove(s, legalMoves(s)[0]);
      seen.push(s.lamp);
    }
    expect(seen).toEqual([7, 7, 0, 0, 1, 1]); // NW, NW, N, N, NE, NE
  });
  it('per-move mode still steps every turn', () => {
    const s = newGame({ ...DEFAULT_RULES, lampStep: 'turn', lampStart: 5 });
    applyMove(s, legalMoves(s)[0]);
    applyMove(s, legalMoves(s)[0]);
    expect(s.lamp).toBe(7);
  });
});

describe('rules 3 and 5: a turn', () => {
  it('the lamp steps before shadows are cast, and only fully shadowed enemies fall', () => {
    const s = empty(7); // lamp at NW; Light's turn steps it to N, shadows point S
    s.board[cell(0, 6)] = 3; // spires kept far away so the game is not over
    s.board[cell(6, 0)] = -3;
    s.board[cell(3, 4)] = 2; // Light Pillar will move to (3,3)
    s.board[cell(3, 2)] = -2; // Dusk Pillar: shadow 2 here, captured
    s.board[cell(4, 1)] = -1;
    s.board[cell(3, 1)] = -2; // Dusk Pillar: shadow 1 here, survives
    const before = key(s);
    const u = applyMove(s, makeMove(cell(3, 4), cell(3, 3)));
    expect(s.lamp).toBe(0);
    expect(s.board[cell(3, 2)]).toBe(0);
    expect(s.board[cell(3, 1)]).toBe(-2);
    expect(s.board[cell(4, 1)]).toBe(-1);
    expect(u.captured).toEqual([cell(3, 2), -2]);
    expect(s.side).toBe(-1);
    undoMove(s, u);
    expect(key(s)).toBe(before);
  });
  it('own shadows never capture own pieces', () => {
    const s = empty(7);
    s.board[cell(0, 6)] = 3;
    s.board[cell(6, 0)] = -3;
    s.board[cell(3, 4)] = 2;
    s.board[cell(3, 2)] = 1;
    applyMove(s, makeMove(cell(3, 4), cell(3, 3)));
    expect(s.board[cell(3, 2)]).toBe(1);
  });
});

describe('rules 3: movement', () => {
  it('perft(1) from the start is 41 (hand count)', () => {
    expect(legalMoves(newGame()).length).toBe(41);
  });
  it('a piece cannot pass through another', () => {
    const s = empty(0);
    s.board[cell(0, 0)] = 1;
    s.board[cell(0, 2)] = -1;
    const ups = legalMoves(s).filter((m) => (m >> 8) === cell(0, 0) && (m & 255) % N === 0);
    expect(ups.map((m) => m & 255)).toEqual([cell(0, 1)]);
  });
});

describe('rules 6: end of game', () => {
  it('capturing the Spire wins', () => {
    const s = empty(7);
    s.board[cell(0, 6)] = 3;
    s.board[cell(3, 4)] = 3;
    s.board[cell(3, 2)] = -3;
    applyMove(s, makeMove(cell(3, 4), cell(3, 3)));
    expect(result(s)).toEqual({ over: true, winner: 1, reason: 'spire' });
  });
  it('the move limit decides by height', () => {
    const s = newGame();
    s.board[cell(0, 6)] = 0; // Dusk lost a Stone
    s.ply = DEFAULT_RULES.plyLimit;
    expect(result(s)).toEqual({ over: true, winner: 1, reason: 'limit' });
  });
});

describe('random games (charter 4c)', () => {
  it('10,000 games: undo restores exactly, pieces conserved, only enemies captured, games end in the limit', () => {
    const rand = mulberry32(1);
    const count = (s: ReturnType<typeof newGame>) => {
      const c = new Array(7).fill(0); // index v + 3
      for (const v of s.board) if (v !== 0) c[v + 3]++;
      return c;
    };
    let plies = 0;
    for (let g = 0; g < 10000; g++) {
      const s = newGame(DEFAULT_RULES);
      while (!result(s).over) {
        const ms = legalMoves(s).slice();
        const before = key(s);
        const cb = count(s);
        const mover = s.side;
        const m = ms[Math.floor(rand() * ms.length)];
        const u = applyMove(s, m);
        const after = key(s);
        undoMove(s, u);
        if (key(s) !== before) throw new Error(`game ${g} ply ${s.ply}: undo did not restore`);
        applyMove(s, m);
        if (key(s) !== after) throw new Error(`game ${g} ply ${s.ply}: replay differs`);
        // conservation: counts after = counts before minus exactly the captured pieces
        const ca = count(s);
        for (let i = 1; i < u.captured.length; i += 2) {
          if (Math.sign(u.captured[i]) !== -mover) throw new Error(`game ${g}: own piece captured`);
          cb[u.captured[i] + 3]--;
        }
        if (ca.join() !== cb.join()) throw new Error(`game ${g} ply ${s.ply}: pieces not conserved`);
        plies++;
      }
      if (s.ply > DEFAULT_RULES.plyLimit) throw new Error(`game ${g} ran past the limit`);
    }
    expect(plies).toBeGreaterThan(10000);
  }, 120000);
});

describe('AI (charter 4d)', () => {
  it('every move it picks is legal (small budget, many positions)', () => {
    const rand = mulberry32(7);
    for (let g = 0; g < 4; g++) {
      const s = newGame();
      while (!result(s).over && s.ply < 40) {
        const legal = new Set(legalMoves(s));
        const c = chooseMove(s, { nodes: 300, noise: 0.5 }, rand);
        expect(legal.has(c.move)).toBe(true);
        applyMove(s, c.move);
      }
    }
  }, 60000);
  it('three or more named levels', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(3);
    expect(new Set(LEVELS.map((l) => l.name)).size).toBe(LEVELS.length);
  });
  for (const lv of LEVELS) {
    it(`${lv.name}: every move legal against a random opponent, and the same seed gives the same move`, () => {
      const rand = mulberry32(17);
      const s = newGame();
      while (!result(s).over && s.ply < 16) {
        const legal = legalMoves(s).slice();
        if (s.side === 1) {
          const c = chooseMove(s, lv, mulberry32(s.ply));
          expect(legal).toContain(c.move);
          if (s.ply === 4) expect(chooseMove(s, lv, mulberry32(s.ply)).move).toBe(c.move);
          applyMove(s, c.move);
        } else applyMove(s, legal[Math.floor(rand() * legal.length)]);
      }
    }, 60000);
  }
});

describe('AI search: position hash', () => {
  it('the incremental hash equals the full hash over 200 random games', () => {
    const rand = mulberry32(11);
    for (let g = 0; g < 200; g++) {
      const s = newGame();
      let [a, b] = __hash.hashOf(s);
      while (!result(s).over) {
        const ms = legalMoves(s).slice();
        const u = applyMove(s, ms[Math.floor(rand() * ms.length)]);
        const [da, db] = __hash.delta(s, u);
        a ^= da; b ^= db;
        const [fa, fb] = __hash.hashOf(s);
        if (a !== fa || b !== fb) throw new Error(`game ${g} ply ${s.ply}: hash drift`);
      }
    }
  });
});

describe('charter 5: engine boundary', () => {
  it('src/engine imports only from inside src/engine', () => {
    const dir = join(import.meta.dirname, '..', 'src', 'engine');
    for (const f of readdirSync(dir)) {
      const src = readFileSync(join(dir, f), 'utf8');
      for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
        expect(m[1].startsWith('./'), `${f} imports ${m[1]}`).toBe(true);
      }
    }
  });
});
