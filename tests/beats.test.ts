// P6 task 1: the landing beats as one engine game (written before the page).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { applyMove, cloneState, lampAt, legalMoves, makeMove, result } from '../src/engine/game.ts';
import { BEATS, MODES, startState, type Beat } from '../src/site/beats.ts';

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
/** Number tokens (digits and number words) in a beat's text that its facts do not state correctly. */
export function unmapped(b: Pick<Beat, 'heading' | 'copy' | 'facts'>): string[] {
  const text = [b.heading, ...b.copy].join(' ').toLowerCase();
  const tokens = text.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/g) ?? [];
  return tokens.filter((t) => { const v = /\d/.test(t) ? Number(t) : WORDS[t]; return b.facts[t] !== v; });
}

describe('landing beats (P6 task 1)', () => {
  it('six beats, numbered as the storyboard', () => {
    expect(BEATS.map((b) => b.id)).toEqual(['night', 'lamp', 'move', 'capture', 'spire', 'play']);
  });

  it('(a, b) one chain of legal engine moves; each station follows the engine', () => {
    let s = startState();
    expect(BEATS[0].station).toBe(s.lamp);
    expect(Array.from(BEATS[0].state.board)).toEqual(Array.from(s.board));
    for (let i = 1; i < BEATS.length; i++) {
      const b = BEATS[i];
      if (b.moves.length === 0) {
        expect(b.station).toBe(lampAt(s, 0)); // beat 2: the lamp's step only
        expect(Array.from(b.state.board)).toEqual(Array.from(s.board));
        continue;
      }
      const t = cloneState(s);
      for (const [f, to] of b.moves) {
        expect(result(t).over).toBe(false);
        const m = makeMove(f, to);
        expect(legalMoves(t)).toContain(m);
        applyMove(t, m);
      }
      expect(Array.from(b.state.board)).toEqual(Array.from(t.board));
      expect(b.station).toBe(t.lamp);
      s = t;
    }
  });

  it('(c) between beats 1 and 3 both the lamp and a piece change (the reduced-motion check can fail)', () => {
    expect(BEATS[0].station).not.toBe(BEATS[2].station);
    const [f, t] = BEATS[2].moves[0];
    expect(BEATS[1].state.board[f]).not.toBe(0);
    expect(BEATS[2].state.board[f]).toBe(0);
    expect(BEATS[2].state.board[t]).toBe(BEATS[1].state.board[f]);
  });

  it('(d) beat 4 captures a Dusk Stone; beat 5 leaves a Spire-taking move; beat 6 takes it', () => {
    const before = BEATS[2].state, after = BEATS[3].state;
    const lost = [...before.board.keys()].filter((c) => before.board[c] === -1 && after.board[c] === 0 && !BEATS[3].moves.some(([f]) => f === c));
    expect(lost.length).toBe(1);
    const s5 = BEATS[4].state;
    expect(result(s5).over).toBe(false);
    const wins = legalMoves(s5).filter((m) => { const t = cloneState(s5); applyMove(t, m); return result(t).over; });
    expect(wins).toContain(makeMove(...BEATS[5].moves[0]));
    expect(result(BEATS[5].state)).toEqual({ over: true, winner: 1, reason: 'spire' });
  });

  it('(e) every number in the copy is stated by the engine or the game, and the check can fail', () => {
    for (const b of BEATS) expect(unmapped(b)).toEqual([]);
    expect(unmapped({ heading: 'x', copy: ['A Stone runs up to 7 squares'], facts: {} })).toEqual(['7']);
    expect(unmapped({ heading: 'x', copy: ['two ways'], facts: { two: 3 } })).toEqual(['two']);
    expect(MODES.length).toBe((readFileSync('play/index.html', 'utf8').match(/name="mode" value=/g) ?? []).length);
  });
});
