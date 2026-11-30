// P6 task 1 helper: searches move chains from a set start for the landing story
// (quiet tall-piece move, quiet reply, a Stone captured, quiet reply, Spire capturable).
import { DEFAULT_RULES, applyMove, cloneState, legalMoves, newGame, result, moveFrom, moveTo } from '../../src/engine/game.ts';
const c = (x: number, y: number) => y * 7 + x;
const s0 = newGame(DEFAULT_RULES); s0.board.fill(0);
for (const [x, y, v] of [[3,0,3],[1,1,2],[5,1,2],[2,1,1],[4,1,1],[0,2,1],[6,2,1],[3,6,-3],[1,5,-2],[5,5,-2],[2,5,-1],[4,5,-1],[0,4,-1],[6,4,-1]] as const) s0.board[c(x, y)] = v;
s0.lamp = Number(process.argv[2] ?? 2);
const caps = (s: any, m: number) => { const t = cloneState(s); const u = applyMove(t, m); return { t, n: u.captured.length / 2, u }; };
let found = 0;
for (const m1 of legalMoves(s0).slice()) {
  if (Math.abs(s0.board[moveFrom(m1)]) < 2) continue;
  const a = caps(s0, m1); if (a.n) continue;
  for (const m2 of legalMoves(a.t).slice()) {
    const b = caps(a.t, m2); if (b.n) continue;
    for (const m3 of legalMoves(b.t).slice()) {
      if (moveFrom(m3) !== moveTo(m1)) continue; // the same tall piece captures
      const d = caps(b.t, m3); if (d.n !== 1 || d.u.captured[1] !== -1) continue;
      for (const m4 of legalMoves(d.t).slice()) {
        const e = caps(d.t, m4); if (e.n || result(e.t).over) continue;
        const wins = legalMoves(e.t).filter((m) => { const f = caps(e.t, m); return result(f.t).over; });
        if (wins.length !== 1) continue;
        console.log(JSON.stringify({ m: [m1, m2, m3, m4, wins[0]].map((m) => [moveFrom(m), moveTo(m)]) }));
        if (++found >= 5) process.exit(0);
      }
    }
  }
}
console.log('found', found);
