// P1 tasks 3 to 5: runtime shadows against the engine, screenshots per station, and frame
// times on the phone profile. Drives the installed Google Chrome (playwright-core, no
// browser download). Usage: npm run build && node tools/spike/measure.ts [--headless]
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import {
  DEFAULT_RULES, STATIONS, applyMove, legalMoves, newGame, shadowMap,
} from '../../src/engine/game.ts';
import { mulberry32 } from '../../src/engine/ai.ts';

const ROOT = 'dist/spike';
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
const served: Record<string, number> = {};
const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const p = normalize(join(ROOT, url === '/' ? 'index.html' : url));
  if (!p.startsWith(ROOT) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  const body = readFileSync(p);
  served[url] = body.length;
  res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
  res.end(body);
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}/`;

const headless = process.argv.includes('--headless');
// Each run writes under its own label and never overwrites an earlier result (field rule 31).
const li = process.argv.indexOf('--label');
const LABEL = li >= 0 ? process.argv[li + 1] : '';
if (!LABEL) { console.error('usage: node tools/spike/measure.ts --label <name> [--headless]'); process.exit(2); }
const RESULT = `runs/spike-${LABEL}.json`, SHOTS = `runs/spike-${LABEL}-shadows`;
if (existsSync(RESULT) || existsSync(SHOTS)) { console.error(`refusing to overwrite ${RESULT} or ${SHOTS}`); process.exit(2); }
const browser = await chromium.launch({ channel: 'chrome', headless });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await context.newPage();
const offOrigin: string[] = [];
page.on('request', (r) => { if (!r.url().startsWith(base)) offOrigin.push(r.url()); });
await page.goto(base);
await page.waitForFunction(() => (window as any).__spike?.ready === true);
const firstLoadBytes = Object.values(served).reduce((a, b) => a + b, 0);
const firstLoad = { ...served };

// ---- task 3: shadows ----
const s = newGame(DEFAULT_RULES);
const r = mulberry32(2026);
for (let i = 0; i < 14; i++) { const ms = legalMoves(s); applyMove(s, ms[Math.floor(r() * ms.length)]); }
const board = Array.from(s.board);
const DARK = 40; // alpha out of 255 at a cell centre that counts as darkened
mkdirSync(SHOTS, { recursive: true });
const shadowResults: { station: string; mismatches: number[]; litMaxAlpha: number; darkMinAlpha: number }[] = [];
for (let st = 0; st < 8; st++) {
  const alpha: number[] = await page.evaluate(([b, k]) => (window as any).__spike.shadowCells(b, k), [board, st] as const);
  const a = shadowMap(s, 1, st), d = shadowMap(s, -1, st);
  const mism: number[] = [];
  let litMax = 0, darkMin = 255;
  for (let c = 0; c < 49; c++) {
    const want = a[c] > 0 || d[c] > 0;
    const got = alpha[c] >= DARK;
    if (want !== got) mism.push(c);
    if (want) darkMin = Math.min(darkMin, alpha[c]); else litMax = Math.max(litMax, alpha[c]);
  }
  shadowResults.push({ station: STATIONS[st], mismatches: mism, litMaxAlpha: litMax, darkMinAlpha: darkMin });
  await page.evaluate(([b, k]) => (window as any).__spike.setPosition(b, k), [board, st] as const);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${SHOTS}/station-${STATIONS[st]}.png` });
}

// ---- task 4/5: frame times, 4x CPU throttling ----
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const frames: { dt: number; work: number }[] = await page.evaluate(() => (window as any).__spike.runSequence(20, 5));
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
const q = (xs: number[], p: number) => { const v = [...xs].sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(p * v.length))]; };
const dts = frames.map((f) => f.dt), works = frames.map((f) => f.work);

// reduced motion: a moved piece is at its target on the next frame
await page.emulateMedia({ reducedMotion: 'reduce' });
const rmFrames: { dt: number }[] = await page.evaluate(() => (window as any).__spike.runSequence(5, 9));

await browser.close();
server.close();

const out = {
  date: new Date().toISOString(),
  profile: { viewport: '390x844', deviceScaleFactor: 3, cpuThrottling: 4, browser: 'Google Chrome (installed), headed: ' + !headless, rendererDprCap: 2 },
  shadows: { position: 'newGame + 14 random plies, mulberry32(2026)', darkThresholdAlpha: DARK, results: shadowResults, pass: shadowResults.every((x) => x.mismatches.length === 0) },
  frames: { count: frames.length, medianMs: q(dts, 0.5), p95Ms: q(dts, 0.95), maxMs: Math.max(...dts), drawWorkMedianMs: q(works, 0.5), drawWorkP95Ms: q(works, 0.95) },
  reducedMotion: { moves: 5, frames: rmFrames.length },
  transfer: { firstLoadBytes, files: firstLoad, offOriginRequests: offOrigin },
};
writeFileSync(RESULT,JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ shadowsPass: out.shadows.pass, ...out.frames, reducedMotionFrames: rmFrames.length, firstLoadBytes, offOrigin: offOrigin.length }));
process.exit(out.shadows.pass ? 0 : 1);
