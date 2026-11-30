// P5 task 1 and 2: the tutorial script against the engine, written before the UI.
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES, STATIONS, applyMove, cloneState, lampAt, legalMoves, makeMove, moveFrom, moveTo, result,
} from '../src/engine/game.ts';
import { STEPS, actionsOf, scriptedSeconds, wordsOf } from '../src/ui/tutorial-steps.ts';

const takes = (st: ReturnType<(typeof STEPS)[0]['position']>, m: number, cell: number, rules = DEFAULT_RULES) => {
  const s = cloneState(st);
  s.rules = rules;
  const before = s.board[cell];
  applyMove(s, m);
  return before !== 0 && s.board[cell] === 0 && cell !== moveFrom(m);
};

describe('tutorial script', () => {
  it('ends with the check', () => {
    expect(STEPS[STEPS.length - 1].kind).toBe('check');
  });

  for (const step of STEPS) {
    describe(step.id, () => {
      const pos = step.position();
      const legal = legalMoves(pos).slice();

      it('(a) starts in play, and stays in play after a completing move unless it is the check', () => {
        expect(result(pos).over).toBe(false);
        const done = step.complete === 'any' ? legal : step.complete.map(([f, t]) => makeMove(f, t));
        for (const m of done) {
          const s = cloneState(pos);
          applyMove(s, m);
          const r = result(s);
          if (step.kind === 'check') expect(r).toEqual({ over: true, winner: 1, reason: 'spire' });
          else expect(r.over).toBe(false);
        }
      });

      if (step.target !== undefined) {
        const target = step.target;
        it('(b, c) the written moves are exactly the legal moves that take the target', () => {
          const written = (step.complete as [number, number][]).map(([f, t]) => makeMove(f, t)).sort();
          for (const m of written) expect(legal).toContain(m);
          const actual = legal.filter((m) => takes(pos, m, target)).sort();
          expect(actual).toEqual(written);
          expect(Math.abs(pos.board[target])).toBeGreaterThan(0);
          expect(Math.sign(pos.board[target])).toBe(-1);
        });
      }

      if (step.kind === 'sum') {
        it('(d) one shadow alone would not take it: not captured under max', () => {
          for (const [f, t] of step.complete as [number, number][]) {
            expect(takes(pos, makeMove(f, t), step.target!, { ...DEFAULT_RULES, combine: 'max' })).toBe(false);
          }
        });
      }

      if (step.kind === 'check') {
        it('has at least two plausible wrong moves (legal moves by the pieces that matter)', () => {
          const pieces = new Set((step.complete as [number, number][]).map(([f]) => f));
          for (let c = 0; c < 49; c++) if (pos.board[c] === 2) pieces.add(c);
          const wrong = legal.filter((m) => pieces.has(moveFrom(m)) && !(step.complete as [number, number][]).some(([f, t]) => f === moveFrom(m) && t === moveTo(m)));
          expect(wrong.length).toBeGreaterThanOrEqual(2);
        });
      }

      it('(e) any station named in the text is the one the move is played under', () => {
        const named = step.lines.join(' ').match(/lamp is at (N|NE|E|SE|S|SW|W|NW)\b/);
        if (named) expect(named[1]).toBe(STATIONS[lampAt(pos, 0)]);
      });
    });
  }

  it('(f) the first step follows DEFAULT_RULES.lampStart', () => {
    const s = STEPS[0];
    expect(s.position().lamp).toBe(DEFAULT_RULES.lampStart);
    expect(s.lines.join(' ')).toContain(`stands at ${STATIONS[DEFAULT_RULES.lampStart]}.`);
    expect(s.lines.join(' ')).toContain(`to ${STATIONS[lampAt(s.position(), 0)]} now`);
  });
});

describe('tutorial timing (charter line 9)', () => {
  it('scripted run-through at most 120 s', () => {
    const t = scriptedSeconds();
    console.log(`TUTORIAL TIME ${t.toFixed(1)} s (${actionsOf(STEPS)} actions, ${wordsOf(STEPS)} words)`);
    expect(t).toBeLessThanOrEqual(120);
  });
});
