// P5 task 4: the in-game rules reference (#rules in play/index.html) against the engine.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_RULES, DIRECTIONS, shadowLength, type Rules } from '../src/engine/game.ts';

const html = readFileSync('play/index.html', 'utf8');
const sheet = html.slice(html.indexOf('<dialog id="rules"'), html.indexOf('</dialog>', html.indexOf('<dialog id="rules"')))
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const WORDS: Record<string, number> = { four: 4, six: 6, eight: 8 };

/** Mismatches between the sheet's text and a ruleset (empty when they agree). */
function check(text: string, rules: Rules, dirs: number, len: (h: number) => number): string[] {
  const out: string[] = [];
  const need = (re: RegExp, what: string) => { const m = text.match(re); if (!m) out.push(`missing: ${what}`); return m; };
  const r = need(/Stones go up to (\d) squares, Pillars (\d), the Spire (\d)/, 'ranges');
  if (r && [1, 2, 3].some((h, i) => Number(r[i + 1]) !== rules.range[h])) out.push('ranges differ');
  const sh = need(/a Stone (\d) square long, a Pillar (\d), the Spire (\d)/, 'shadow lengths');
  if (sh && [1, 2, 3].some((h, i) => Number(sh[i + 1]) !== len(h))) out.push('shadow lengths differ');
  const d = need(/in any of (\w+) directions/, 'directions');
  if (d && WORDS[d[1]] !== dirs) out.push('directions differ');
  const lim = need(/After (\d+) moves in all \((\d+) each\)/, 'move limit');
  if (lim && (Number(lim[1]) !== rules.plyLimit || Number(lim[2]) * 2 !== rules.plyLimit)) out.push('move limit differs');
  need(/one less on each square after/, 'shadow fall-off');
  need(/equal totals draw/, 'draw at the move limit');
  if (/they add up/.test(text) !== (rules.combine === 'sum')) out.push('shadow combination differs');
  if (/Each round the lamp steps/.test(text) !== (rules.lampStep === 'round')) out.push('lamp cadence differs');
  return out;
}

describe('rules sheet (P5 task 4)', () => {
  it('agrees with DEFAULT_RULES and the engine', () => {
    expect(check(sheet, DEFAULT_RULES, DIRECTIONS.length, shadowLength)).toEqual([]);
  });
  it('fails on a changed value (the check can fail)', () => {
    expect(check(sheet, { ...DEFAULT_RULES, range: [0, 4, 2, 1] }, 8, shadowLength)).toContain('ranges differ');
    expect(check(sheet, { ...DEFAULT_RULES, plyLimit: 100 }, 8, shadowLength)).toContain('move limit differs');
    expect(check(sheet, { ...DEFAULT_RULES, combine: 'max' }, 8, shadowLength)).toContain('shadow combination differs');
    expect(check(sheet, { ...DEFAULT_RULES, lampStep: 'turn' }, 8, shadowLength)).toContain('lamp cadence differs');
    expect(check(sheet, DEFAULT_RULES, 4, shadowLength)).toContain('directions differ');
    expect(check(sheet, DEFAULT_RULES, 8, (h) => h + 1)).toContain('shadow lengths differ');
  });
});
