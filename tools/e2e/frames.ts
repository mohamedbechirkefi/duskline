// P4 task 3 acceptance and charter line 12c on the real game page (/play/, final art and
// motion): shadow cells against the engine at all 8 stations, and frame times over a
// scripted 20-move sequence on the phone profile (390x844, DPR 3, CPU throttled 4x).
// Needs an idle machine for the frame times. Usage:
//   npm run build:site && node tools/e2e/frames.ts --label <name> [--headless]
// Writes runs/p4-frames-<label>.json and refuses to overwrite.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { DEFAULT_RULES, STATIONS, applyMove, legalMoves, newGame, shadowMap } from '../../src/engine/game.ts';
import { mulberry32 } from '../../src/engine/ai.ts';

const argv = process.argv.slice(2);
const LABEL = argv.includes('--label') ? argv[argv.indexOf('--label') + 1] : '';
if (!LABEL) { console.error('usage: node tools/e2e/frames.ts --label <name> [--headless]'); process.exit(2); }
const RESULT = `runs/p4-frames-${LABEL}.json`;
if (existsSync(RESULT)) { console.error(`refusing to overwrite ${RESULT}`); process.exit(2); }
const headless = argv.includes('--headless');

const ROOT = resolve('dist/site');
if (!existsSync(join(ROOT, 'play/index.html'))) throw new Error('build the site first: npm run build:site');
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain',
};
const server = createServer((req, res) => {
  let p = normalize(join(ROOT, decodeURIComponent((req.url ?? '/').split('?')[0])));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!p.startsWith(ROOT) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const URL_PLAY = `http://127.0.0.1:${(server.address() as { port: number }).port}/play/`;

// the P1 position: newGame + 14 random plies, mulberry32(2026)
const s = newGame(DEFAULT_RULES);
const r = mulberry32(2026);
const pos: number[] = [];
for (let i = 0; i < 14; i++) { const ms = legalMoves(s); const m = ms[Math.floor(r() * ms.length)]; pos.push(m); applyMove(s, m); }

const browser = await chromium.launch({ channel: 'chrome', headless });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => { throw e; });
await page.addInitScript((mv) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('duskline.game', JSON.stringify({ mode: 'local', level: 'Candle', human: 1, moves: mv, seed: 1 })); } }, pos);
await page.goto(URL_PLAY);
await page.waitForFunction(() => (window as any).__duskline?.ready === true);

const DARK = 40;
const shadows: { station: string; mismatches: number[]; litMaxAlpha: number; darkMinAlpha: number }[] = [];
for (let st = 0; st < 8; st++) {
  const alpha: number[] = await page.evaluate((k) => (window as any).__duskline.view().shadowAlpha(k), st);
  const a = shadowMap(s, 1, st), d = shadowMap(s, -1, st);
  const mism: number[] = [];
  let litMax = 0, darkMin = 255;
  for (let c = 0; c < 49; c++) {
    const want = a[c] > 0 || d[c] > 0, got = alpha[c] >= DARK;
    if (want !== got) mism.push(c);
    if (want) darkMin = Math.min(darkMin, alpha[c]); else litMax = Math.max(litMax, alpha[c]);
  }
  shadows.push({ station: STATIONS[st], mismatches: mism, litMaxAlpha: litMax, darkMinAlpha: darkMin });
}

// 20 scripted moves from a fresh game (seed 5), recorded frame by frame under 4x throttling
await page.evaluate(() => { localStorage.setItem('duskline.game', JSON.stringify({ mode: 'local', level: 'Candle', human: 1, moves: [], seed: 1 })); });
await page.reload();
await page.waitForFunction(() => (window as any).__duskline?.ready === true);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const frames: { dt: number; work: number }[] = await page.evaluate(async () => {
  const d = (window as any).__duskline;
  let a = 5; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  d.view().frames = [];
  for (let i = 0; i < 20; i++) {
    if (d.state().over) break;
    const ms: number[] = d.legal();
    await d.play(ms[Math.floor(rnd() * ms.length)]);
  }
  const f = d.view().frames; d.view().frames = null; return f;
});
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await browser.close();
server.close();

const q = (xs: number[], p: number) => { const v = [...xs].sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(p * v.length))]; };
const dts = frames.map((f) => f.dt), works = frames.map((f) => f.work);
const out = {
  date: new Date().toISOString(),
  page: '/play/ (dist/site), local mode',
  profile: { viewport: '390x844', deviceScaleFactor: 3, cpuThrottling: 4, browser: 'Google Chrome (installed), headed: ' + !headless },
  shadows: { position: 'newGame + 14 random plies, mulberry32(2026)', darkThresholdAlpha: DARK, results: shadows, pass: shadows.every((x) => x.mismatches.length === 0) },
  frames: { moves: 20, count: frames.length, medianMs: q(dts, 0.5), p95Ms: q(dts, 0.95), maxMs: Math.max(...dts), drawWorkMedianMs: q(works, 0.5), drawWorkP95Ms: q(works, 0.95) },
  bars: { medianMsMax: 20, p95MsMax: 33 },
};
const pass12c = frames.length > 0 && out.frames.medianMs <= 20 && out.frames.p95Ms <= 33;
writeFileSync(RESULT, JSON.stringify({ ...out, pass12c }, null, 2) + '\n');
console.log(JSON.stringify({ shadowsPass: out.shadows.pass, ...out.frames, pass12c }));
console.log(out.shadows.pass && pass12c ? 'FRAMES PASS' : 'FRAMES FAIL');
process.exit(out.shadows.pass && pass12c ? 0 : 1);
