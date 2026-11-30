// P2 captures: material proofs in the spike and the local plan page, at phone and desktop
// widths. Serves the repository root read-only on 127.0.0.1. Usage:
//   npm run build && node tools/design/capture.ts
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { DEFAULT_RULES, applyMove, legalMoves, newGame } from '../../src/engine/game.ts';
import { mulberry32 } from '../../src/engine/ai.ts';

const ROOT = resolve('.');
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  let p = normalize(join(ROOT, decodeURIComponent((req.url ?? '/').split('?')[0])));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!p.startsWith(ROOT) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;

const OUT = 'docs/design/captures';
mkdirSync(OUT, { recursive: true });
const sizes = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
];

const s = newGame(DEFAULT_RULES);
const r = mulberry32(2026);
for (let i = 0; i < 14; i++) { const ms = legalMoves(s); applyMove(s, ms[Math.floor(r() * ms.length)]); }
const board = Array.from(s.board);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const sz of sizes) {
  const ctx = await browser.newContext({ viewport: sz.viewport, deviceScaleFactor: sz.deviceScaleFactor });
  const page = await ctx.newPage();
  for (const st of [1, 6]) {
    await page.goto(`${base}dist/spike/?set=art-p2&theme=p2`);
    await page.waitForFunction(() => (window as any).__spike?.ready === true);
    await page.evaluate(([b, k]) => (window as any).__spike.setPosition(b, k), [board, st] as const);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/proof-${sz.name}-station${st}.png` });
  }
  if (existsSync('docs/design/plan.html')) {
    await page.goto(`${base}docs/design/plan.html`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/plan-${sz.name}.png`, fullPage: true });
    await page.locator('header').screenshot({ path: `${OUT}/plan-${sz.name}-header.png` });
    await page.locator('.marks').screenshot({ path: `${OUT}/plan-${sz.name}-marks.png` });
    await page.locator('.swatches').screenshot({ path: `${OUT}/plan-${sz.name}-swatches.png` });
  }
  if (sz.name === '1440') {
    await page.setContent(`<body style="margin:0;background:#141a33"><img src="${base}docs/design/mark.svg" width="512" height="512"></body>`);
    await page.waitForTimeout(200);
    await page.locator('img').screenshot({ path: `${OUT}/mark-512.png` });
  }
  await ctx.close();
}
await browser.close();
server.close();
console.log('CAPTURE DONE', OUT);
