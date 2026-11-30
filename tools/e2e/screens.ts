// P4 task 10 (charter line 13, game part): screenshots of the built game page at 390x844
// and 1440x900. Positions are made with the engine (seeded) and loaded through the saved game.
// Usage: npm run build:site && node tools/e2e/screens.ts [--out docs/screenshots]
import { chromium, type Page } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { DEFAULT_RULES, applyMove, legalMoves, newGame, result } from '../../src/engine/game.ts';
import { LEVELS, chooseMove, mulberry32 } from '../../src/engine/ai.ts';

const ROOT = resolve('dist/site');
if (!existsSync(join(ROOT, 'play/index.html'))) throw new Error('build the site first: npm run build:site');
const argv = process.argv.slice(2);
const OUT = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : 'docs/screenshots';
mkdirSync(OUT, { recursive: true });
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

/** A game between two Lantern players from a seed: the first `plies` moves, or to the end. */
function game(seed: number, plies: number): number[] {
  const rand = mulberry32(seed);
  const s = newGame(DEFAULT_RULES);
  const moves: number[] = [];
  const lantern = LEVELS.find((l) => l.name === 'Lantern')!;
  while (!result(s).over && moves.length < plies) {
    const m = moves.length < 2 ? legalMoves(s)[Math.floor(rand() * legalMoves(s).length)] : chooseMove(s, lantern, rand).move;
    moves.push(m);
    applyMove(s, m);
  }
  return moves;
}
// first seed from 11 whose game is still going at ply 22; first from 12 that ends on the Spire
let ms = 11; while (game(ms, 22).length < 22) ms += 2;
let es = 12; while (game(es, 999).length >= DEFAULT_RULES.plyLimit) es += 2;
const mid = game(ms, 22);
const end = game(es, 999);

const sizes = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
];
type Shot = { name: string; saved: object | null; then?: (p: Page) => Promise<void> };
const local = (moves: number[]) => ({ mode: 'local', level: 'Candle', human: 1, moves, seed: 1 });
const shots: Shot[] = [
  { name: 'newgame', saved: null },
  { name: 'opening', saved: local([]) },
  { name: 'midgame', saved: local(mid) },
  { name: 'end', saved: local(end) },
  { name: 'menu', saved: local(mid), then: async (p) => { await p.click('#menu-btn'); await p.waitForSelector('#menu[open]'); } },
  { name: 'rules', saved: local(mid), then: async (p) => { await p.evaluate(() => (document.getElementById('rules') as HTMLDialogElement).showModal()); } },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const written: string[] = [];
for (const size of sizes) {
  for (const shot of shots) {
    const ctx = await browser.newContext(size);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { throw e; });
    if (shot.saved) await page.addInitScript((s) => localStorage.setItem('duskline.game', JSON.stringify(s)), shot.saved);
    await page.goto(URL_PLAY);
    await page.waitForFunction(() => (window as any).__duskline?.ready === true);
    await page.evaluate(() => document.fonts.ready);
    if (shot.name === 'end') await page.waitForSelector('#end[open]');
    if (shot.then) await shot.then(page);
    await page.waitForFunction(() => !(window as any).__duskline.view().busy, null, { timeout: 10000 });
    await page.waitForTimeout(400);
    const file = `${OUT}/game-${shot.name}-${size.name}.png`;
    await page.screenshot({ path: file });
    written.push(file);
    await ctx.close();
  }
}
await browser.close();
server.close();
console.log(`mid-game seed ${ms}, ${mid.length} plies; end game seed ${es}, ${end.length} plies`);
console.log(written.join('\n'));
console.log(`SCREENS DONE ${written.length}`);
