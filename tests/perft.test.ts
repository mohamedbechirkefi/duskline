// Charter 4a: move-count (perft) tests from six fixed positions. Depth 1 everywhere and
// depth 2 where marked were counted by hand (the reasoning is in tests/positions.ts).
// Depths 3 and 4 are engine counts pinned against regressions; tests/crosscheck.test.ts
// recomputes them with the independent reference implementation.
import { describe, expect, it } from 'vitest';
import { perft } from '../src/engine/game.ts';
import { DEEP, PERFT_POSITIONS } from './positions.ts';


describe('charter 4a: perft', () => {
  for (const p of PERFT_POSITIONS) {
    it(`${p.name}: hand counts`, () => {
      for (const [d, n] of Object.entries(p.hand)) expect(perft(p.make(), Number(d))).toBe(n);
    });
    it(`${p.name}: depths 3 and 4`, () => {
      expect([perft(p.make(), 3), perft(p.make(), 4)]).toEqual(DEEP[p.name]);
    });
  }
  it('six positions, at least four with a hand-counted depth 2', () => {
    expect(PERFT_POSITIONS.length).toBeGreaterThanOrEqual(6);
    expect(PERFT_POSITIONS.filter((p) => 2 in p.hand).length).toBeGreaterThanOrEqual(4);
  });
});
