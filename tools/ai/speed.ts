// Charter line 6 speed: the top level's time per move, p95 over positions taken from a
// self-play run. Three settings: Node on this machine; headed Chrome (desktop); headed
// Chrome on the phone profile (390x844, DPR 3, 4x CPU throttling through CDP). In Chrome
// the search runs on the page's main thread, which the throttle applies to; the worker in
// the game runs the same code, so its cost is the same.
// Usage: node tools/ai/speed.ts --from runs/p3-balance-beacon-s323.json --positions 240 --label s323
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, resolve } from 'node:path';
import { DEFAULT_RULES, applyMove, newGame } from '../../src/engine/game.ts';
import { LEVELS, chooseMove, mulberry32 } from '../../src/engine/ai.ts';

const argv = process.argv.slice(2);
const arg = (k: string, d?: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const from = arg('from')!;
const count = Number(arg('positions', '240'));
const label = arg('label');
if (!label) throw new Error('--label is required');
const out = `runs/p3-speed-${label}.json`;
if (existsSync(out)) throw new Error(`${out} exists; runs are never overwritten`);
const top = LEVELS[LEVELS.length - 1];

// Positions: every position in the run's games where the game is not over, spread evenly.
const games: { moves: number[] }[] = JSON.parse(readFileSync(from, 'utf8')).games;
const all: { board: number[]; lamp: number; side: number; ply: number }[] = [];
for (const g of games) {
  const s = newGame(DEFAULT_RULES);
  for (const m of g.moves.slice(0, -1)) {
    applyMove(s, m);
    all.push({ board: Array.from(s.board), lamp: s.lamp, side: s.side, ply: s.ply });
  }
}
const step = all.length / count;
const positions = Array.from({ length: count }, (_, i) => all[Math.floor(i * step)]);

const stats = (ms: number[]) => {
  const a = ms.slice().sort((x, y) => x - y);
  const q = (p: number) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  return { n: a.length, median: q(0.5), p95: q(0.95), max: a[a.length - 1] };
};

// 1. Node
const nodeMs: number[] = [];
for (const p of positions) {
  const s = { ...newGame(DEFAULT_RULES), board: Int8Array.from(p.board), lamp: p.lamp, side: p.side as 1 | -1, ply: p.ply };
  const t = performance.now();
  chooseMove(s, top, mulberry32(p.ply));
  nodeMs.push(performance.now() - t);
}
console.log('node', stats(nodeMs));

// 2 and 3. Chrome: serve src/engine with types stripped.
const ENGINE = resolve('src/engine');
const page = `<!doctype html><meta charset="utf-8"><script type="module">
import { DEFAULT_RULES, newGame } from './engine/game.ts';
import { LEVELS, chooseMove, mulberry32 } from './engine/ai.ts';
window.run = (positions) => positions.map((p) => {
  const s = { ...newGame(DEFAULT_RULES), board: Int8Array.from(p.board), lamp: p.lamp, side: p.side, ply: p.ply };
  const t = performance.now();
  chooseMove(s, LEVELS[LEVELS.length - 1], mulberry32(p.ply));
  return performance.now() - t;
});
window.ready = true;
</script>`;
const server = createServer((req, res) => {
  const u = (req.url ?? '/').split('?')[0];
  if (u === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(page); return; }
  const m = /^\/engine\/([a-z]+\.ts)$/.exec(u);
  if (!m) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': 'text/javascript' });
  res.end(stripTypeScriptTypes(readFileSync(join(ENGINE, m[1]), 'utf8')));
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const results: Record<string, unknown> = {};
for (const prof of [
  { name: 'chrome-desktop', viewport: { width: 1440, height: 900 }, dpr: 2, throttle: 1 },
  { name: 'chrome-phone-4x', viewport: { width: 390, height: 844 }, dpr: 3, throttle: 4 },
]) {
  const ctx = await browser.newContext({ viewport: prof.viewport, deviceScaleFactor: prof.dpr });
  const pg = await ctx.newPage();
  await pg.goto(base);
  await pg.waitForFunction(() => (window as any).ready === true);
  const cdp = await ctx.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: prof.throttle });
  // Warm-up on a few positions (JIT), not counted.
  await pg.evaluate((ps) => (window as any).run(ps), positions.slice(0, 5));
  const ms: number[] = [];
  for (let i = 0; i < positions.length; i += 20) ms.push(...(await pg.evaluate((ps) => (window as any).run(ps), positions.slice(i, i + 20))));
  results[prof.name] = { ...stats(ms), throttle: prof.throttle, ms };
  console.log(prof.name, stats(ms));
  await ctx.close();
}
await browser.close();
server.close();
const summary = {
  from, level: top, positions: count, poolSize: all.length,
  node: { ...stats(nodeMs), ms: nodeMs }, ...results,
  bars: { desktopP95: 2000, phoneP95: 5000 },
  pass: (results['chrome-desktop'] as { p95: number }).p95 <= 2000 && stats(nodeMs).p95 <= 2000 && (results['chrome-phone-4x'] as { p95: number }).p95 <= 5000,
};
writeFileSync(out, JSON.stringify(summary, null, 1));
console.log(summary.pass ? 'SPEED PASS' : 'SPEED FAIL', out);
