// End-to-end tests of the game page (P4): charter lines 3 (game page), 7, 10, 11 (game half),
// and save/restore. Runs against the built site (npm run build:site) in installed Chrome.
// Usage: node tools/e2e/game.ts [--only keyboard,touch,longtasks,reduced,storage,smoke] [--headless]
//        [--base https://host/path/]   (P8, line 2: run against a deployed site, no local server)
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { STEPS, actionsOf } from '../../src/ui/tutorial-steps.ts';
import { BEATS } from '../../src/site/beats.ts';
import { DEFAULT_RULES, applyMove, legalMoves, newGame, result, shadowMap } from '../../src/engine/game.ts';

const ARGV = process.argv.slice(2);
const BASE = ARGV.includes('--base') ? new URL(ARGV[ARGV.indexOf('--base') + 1]) : null;
const ROOT = resolve('dist/site');
if (!BASE && !existsSync(join(ROOT, 'play/index.html'))) throw new Error('build the site first: npm run build:site');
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
if (!BASE) await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = BASE ? BASE.origin : `http://127.0.0.1:${(server.address() as { port: number }).port}`;
const HOME_PATH = BASE ? BASE.pathname.replace(/\/?$/, '/') : '/';
const URL_PLAY = `${ORIGIN}${HOME_PATH}play/`;
const URL_HOME = `${ORIGIN}${HOME_PATH}`;

const argv = ARGV;
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null;
const headless = argv.includes('--headless');
const results: { name: string; pass: boolean; detail: string }[] = [];
const foreign: string[] = [];

async function open(browser: Browser, opts: Parameters<Browser['newContext']>[0] = {}): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const page = await ctx.newPage();
  page.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:'].includes(u.protocol) && u.origin !== ORIGIN) foreign.push(r.url()); });
  page.on('pageerror', (e) => { throw e; });
  return { ctx, page };
}
const S = (page: Page) => page.evaluate(() => (window as any).__duskline.state());
const settle = (page: Page) => page.waitForFunction(() => { const s = (window as any).__duskline.state(); return !s.busy && !s.thinking; }, null, { timeout: 60000 });

/** Picks a move for the scripted player: a capturing or Spire-winning move if one exists, else random. */
async function chooseScripted(page: Page, rand: () => number): Promise<number> {
  return page.evaluate((r) => {
    const d = (window as any).__duskline;
    const ms: number[] = d.legal();
    return ms[Math.floor(r * ms.length)];
  }, rand());
}
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

async function keyTo(page: Page, cell: number) {
  const s = await S(page);
  let fx = s.focus % 7, fy = Math.floor(s.focus / 7);
  const tx = cell % 7, ty = Math.floor(cell / 7);
  while (fx < tx) { await page.keyboard.press('ArrowRight'); fx++; }
  while (fx > tx) { await page.keyboard.press('ArrowLeft'); fx--; }
  while (fy < ty) { await page.keyboard.press('ArrowUp'); fy++; }
  while (fy > ty) { await page.keyboard.press('ArrowDown'); fy--; }
}

// ---------- line 10: a full game by keyboard alone ----------
async function keyboardGame(browser: Browser) {
  const { ctx, page } = await open(browser);
  await page.goto(URL_PLAY);
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  // the new-game sheet is open: choose "A friend, on this device" and Start, keys only
  const pick = async (label: string) => {
    for (let i = 0; i < 12; i++) {
      const t = await page.evaluate(() => (document.activeElement as HTMLElement)?.closest('label')?.textContent ?? (document.activeElement as HTMLButtonElement)?.textContent ?? '');
      if (t.includes(label)) return;
      await page.keyboard.press(label.startsWith('A friend') ? 'ArrowDown' : 'Tab');
    }
    throw new Error(`could not reach ${label}`);
  };
  // showModal puts the focus on the sheet's first control, the "The computer" radio
  await pick('A friend');
  await pick('Start');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  // the dialog's close event (which focuses the board) is queued after the dialog closes:
  // give it up to 2 s, then fail if the board still has no focus (flaky under load, P5 journal)
  await page.waitForFunction(() => document.activeElement?.id === 'board', null, { timeout: 2000 }).catch(() => {});
  const focused = await page.evaluate(() => document.activeElement?.id);
  if (focused !== 'board') throw new Error(`board not focused after start: ${focused}`);
  const r = rng(10);
  let moves = 0;
  let focusAlwaysVisible = true;
  for (;;) {
    const s = await S(page);
    if (s.over) break;
    const m = await chooseScripted(page, r);
    await keyTo(page, m >> 8);
    await page.keyboard.press('Enter');
    await keyTo(page, m & 255);
    const vis = await page.evaluate(() => (window as any).__duskline.state().focus >= 0 && document.activeElement?.id === 'board');
    focusAlwaysVisible &&= vis;
    await page.keyboard.press('Enter');
    await settle(page);
    const after = await S(page);
    if (after.moves[after.moves.length - 1] !== m) throw new Error(`move ${m} not played by keyboard (ply ${after.ply})`);
    moves++;
  }
  await page.waitForSelector('#end[open]');
  const title = await page.textContent('#end-title');
  results.push({ name: 'line 10 keyboard game', pass: moves > 0 && focusAlwaysVisible, detail: `${moves} moves by keyboard, ended: "${title}", focus visible throughout: ${focusAlwaysVisible}` });
  await ctx.close();
}

// ---------- line 10: a full game by touch alone ----------
async function touchGame(browser: Browser) {
  const { ctx, page } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await page.goto(URL_PLAY);
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  const tapEl = async (sel: string) => { const b = (await page.locator(sel).boundingBox())!; await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  await tapEl('#newgame label:has(input[value=local])');
  await tapEl('#newgame button[value=start]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  const r = rng(20);
  let moves = 0;
  for (;;) {
    const s = await S(page);
    if (s.over) break;
    const m = await chooseScripted(page, r);
    for (const c of [m >> 8, m & 255]) {
      const [x, y] = await page.evaluate((cc) => (window as any).__duskline.cellCenter(cc), c);
      await page.touchscreen.tap(x, y);
    }
    await settle(page);
    const after = await S(page);
    if (after.moves[after.moves.length - 1] !== m) throw new Error(`move ${m} not played by touch (ply ${after.ply})`);
    moves++;
  }
  await page.waitForSelector('#end[open]');
  results.push({ name: 'line 10 touch game', pass: moves > 0, detail: `${moves} moves by touch, ended: "${await page.textContent('#end-title')}"` });
  await ctx.close();
}

// ---------- line 7: no main-thread long task over 100 ms while the AI searches (phone profile) ----------
async function longTasks(browser: Browser) {
  const { ctx, page } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await page.addInitScript(() => {
    (window as any).__long = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) (window as any).__long.push({ start: e.startTime, dur: e.duration }); }).observe({ type: 'longtask', buffered: true });
    localStorage.setItem('duskline.game', JSON.stringify({ mode: 'ai', level: 'Beacon', human: 1, moves: [], seed: 7 }));
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(URL_PLAY);
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  const r = rng(30);
  const windows: { posted: number; reply: number; worst: number }[] = [];
  for (let i = 0; i < 6; i++) {
    await settle(page);
    const s = await S(page);
    if (s.over) break;
    const m = await chooseScripted(page, r);
    await page.evaluate((mm) => { const d = (window as any).__duskline; const [x1, y1] = d.cellCenter(mm >> 8); const c = document.getElementById('board')!; c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x1, clientY: y1, bubbles: true })); const [x2, y2] = d.cellCenter(mm & 255); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x2, clientY: y2, bubbles: true })); }, m);
    await page.waitForFunction(() => (window as any).__duskline.lastSearchReply > (window as any).__duskline.lastSearchPosted, null, { timeout: 120000 });
    const w = await page.evaluate(() => { const d = (window as any).__duskline; const L = (window as any).__long as { start: number; dur: number }[]; const inWin = L.filter((e) => e.start + e.dur > d.lastSearchPosted && e.start < d.lastSearchReply); return { posted: d.lastSearchPosted, reply: d.lastSearchReply, worst: inWin.reduce((a, e) => Math.max(a, e.dur), 0) }; });
    windows.push(w);
  }
  const worst = Math.max(...windows.map((w) => w.worst));
  const searchMs = windows.map((w) => Math.round(w.reply - w.posted));
  results.push({ name: 'line 7 long tasks (phone profile, Beacon)', pass: windows.length >= 5 && worst <= 100, detail: `${windows.length} searches, worst long task in a search window ${worst.toFixed(1)} ms, search round trips ${searchMs.join(', ')} ms` });
  await ctx.close();
}

// ---------- line 11, game half: reduced motion puts a moved piece at its target on the next frame ----------
async function reducedMotion(browser: Browser) {
  const { ctx, page } = await open(browser, { reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('duskline.game', JSON.stringify({ mode: 'local', level: 'Candle', human: 1, moves: [], seed: 3 })));
  await page.goto(URL_PLAY);
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  const checks: boolean[] = [];
  const r = rng(40);
  for (let i = 0; i < 6; i++) {
    const m = await chooseScripted(page, r);
    const ok = await page.evaluate((mm) => new Promise<boolean>((res) => {
      const d = (window as any).__duskline;
      const c = document.getElementById('board')!;
      const tap = (cell: number) => { const [x, y] = d.cellCenter(cell); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true })); };
      tap(mm >> 8); tap(mm & 255);
      // the frame after the move: the view must have no animation in flight and the piece on its target
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const s = d.state();
        res(d.view().busy === false && s.board[mm & 255] !== 0 && s.board[mm >> 8] === 0);
      }));
    }), m);
    checks.push(ok);
    await settle(page);
  }
  results.push({ name: 'line 11 reduced motion (game)', pass: checks.every(Boolean), detail: `${checks.filter(Boolean).length}/${checks.length} moves at target on the next frame` });
  await ctx.close();
}

// ---------- save and restore; storage and cookies (line 3) ----------
async function storage(browser: Browser) {
  const { ctx, page } = await open(browser);
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('duskline.game', JSON.stringify({ mode: 'local', level: 'Candle', human: 1, moves: [], seed: 5 })); } });
  await page.goto(URL_PLAY);
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  const r = rng(50);
  for (let i = 0; i < 5; i++) {
    const m = await chooseScripted(page, r);
    await page.evaluate((mm) => { const d = (window as any).__duskline; const c = document.getElementById('board')!; for (const cell of [mm >> 8, mm & 255]) { const [x, y] = d.cellCenter(cell); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true })); } }, m);
    await settle(page);
  }
  const before = await S(page);
  await page.reload();
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  const after = await S(page);
  const keys = await page.evaluate(() => Object.keys(localStorage).sort());
  const cookies = await ctx.cookies();
  const same = JSON.stringify(before.board) === JSON.stringify(after.board) && before.moves.join() === after.moves.join();
  const keysOk = keys.every((k) => k === 'duskline.game' || k === 'duskline.settings');
  results.push({ name: 'save and restore; storage keys; no cookies', pass: same && keysOk && cookies.length === 0, detail: `restored ${after.moves.length} moves: ${same}; keys ${keys.join(', ')}; cookies ${cookies.length}` });
  await ctx.close();
}

// ---------- P5: the tutorial by touch (390) and by keyboard (1440); charter line 9, invariant 1 ----------
async function tutorialRun(browser: Browser, how: 'touch' | 'keyboard') {
  const opts = how === 'touch'
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 900 } };
  const { ctx, page } = await open(browser, opts);
  await page.goto(URL_PLAY + '?learn');
  await page.waitForFunction(() => (window as any).__duskline?.ready === true && (window as any).__duskline.learn() !== null);
  const L = () => page.evaluate(() => (window as any).__duskline.learn());
  const tapCell = async (c: number) => {
    if (how === 'touch') { const [x, y] = await page.evaluate((cc) => (window as any).__duskline.cellCenter(cc), c); await page.touchscreen.tap(x, y); }
    else { await page.focus('#board'); await keyTo(page, c); await page.keyboard.press('Enter'); }
  };
  const pressNext = async () => {
    if (how === 'touch') { const b = (await page.locator('#learn-next').boundingBox())!; await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
    else { await page.focus('#learn-next'); await page.keyboard.press('Enter'); }
  };
  let actions = 0;
  const problems: string[] = [];
  for (let i = 0; i < STEPS.length; i++) {
    const step = STEPS[i];
    await page.waitForFunction((k) => { const l = (window as any).__duskline.learn(); return l && l.i === k && !(window as any).__duskline.state().busy; }, i);
    const l = await L();
    if (l.title !== step.title || JSON.stringify(l.lines) !== JSON.stringify(step.lines)) problems.push(`step ${step.id}: card text differs from the script`);
    if (step.kind === 'check' && l.skip) problems.push('Skip offered on the check');
    if (step.action === 'next') { await pressNext(); actions++; continue; }
    const legal: number[] = await page.evaluate(() => (window as any).__duskline.legal());
    if (step.kind === 'check') {
      // off the scripted path: one wrong move, which must be refused with the board unchanged
      const right = (step.complete as [number, number][]).map(([f, t]) => (f << 8) | t);
      const board0: number[] = (await S(page)).board;
      // a plausible wrong move: a Pillar move that is not the answer
      const wrong = legal.find((x) => !right.includes(x) && board0[x >> 8] === 2) ?? legal.find((x) => !right.includes(x))!;
      const before = board0.join();
      const refusedBefore = l.refused;
      await tapCell(wrong >> 8); await tapCell(wrong & 255);
      const after = await S(page);
      const l2 = await L();
      if (after.board.join() !== before || l2.refused !== refusedBefore + 1) problems.push('wrong move in the check was not refused');
    }
    const m = step.complete === 'any' ? legal[0] : (step.complete[0][0] << 8) | step.complete[0][1];
    await tapCell(m >> 8); actions++;
    const shown: number[] = await page.evaluate(() => (window as any).__duskline.targets());
    const want = legal.filter((x) => x >> 8 === m >> 8).map((x) => x & 255);
    if (shown.slice().sort().join() !== want.slice().sort().join()) problems.push(`step ${step.id}: highlighted targets differ from legalMoves`);
    await tapCell(m & 255); actions++;
  }
  await page.waitForFunction(() => (window as any).__duskline.learn()?.done === true);
  const done = await L();
  if (actions !== actionsOf(STEPS)) problems.push(`inputs on the scripted path ${actions}, script counts ${actionsOf(STEPS)}`);
  await pressNext(); // "Play a game": leaves the tutorial and opens the new-game sheet
  await page.waitForSelector('#newgame[open]');
  const left = await page.evaluate(() => (window as any).__duskline.learn() === null);
  if (!left) problems.push('did not leave the tutorial');
  results.push({ name: `P5 tutorial by ${how}`, pass: problems.length === 0, detail: problems.length ? problems.join('; ') : `${STEPS.length} steps, ${actions} inputs (script ${actionsOf(STEPS)}), wrong check move refused, targets from the engine, ${done.seconds.toFixed(1)} s by the tutorial timer` });
  await ctx.close();
}
async function tutorial(browser: Browser) { await tutorialRun(browser, 'touch'); await tutorialRun(browser, 'keyboard'); }

// ---------- P6: the landing page (lines 3 and 11, beats, shadows, links) ----------
const L = (page: Page) => page.evaluate(() => (window as any).__landing);
async function toBeat(page: Page, i: number) {
  await page.evaluate((id) => document.getElementById(`beat-${id}`)!.scrollIntoView({ block: 'start' }), BEATS[i].id);
  await page.waitForFunction((k) => (window as any).__landing.shown() === k && !(window as any).__landing.running() && !(window as any).__landing.view().busy, i, { timeout: 15000 });
}
async function landing(browser: Browser) {
  const problems: string[] = [];
  for (const size of [{ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, { viewport: { width: 1440, height: 900 } }]) {
    const { ctx, page } = await open(browser, size);
    await page.goto(URL_HOME);
    await page.waitForFunction(() => (window as any).__landing?.ready === true);
    for (let i = 0; i < BEATS.length; i++) {
      await toBeat(page, i);
      await page.waitForTimeout(600); // the lamp's spring settles
      const got = await page.evaluate(() => { const v = (window as any).__landing.view(); return { board: v.shownBoard(), lamp: v.probe().lamp }; });
      if (got.board.join() !== Array.from(BEATS[i].state.board).join()) problems.push(`${size.viewport.width}: beat ${BEATS[i].id} board differs`);
      const st = Math.round(got.lamp) % 8;
      if (st !== BEATS[i].station || Math.abs(got.lamp - Math.round(got.lamp)) > 0.01) problems.push(`${size.viewport.width}: beat ${BEATS[i].id} lamp ${got.lamp.toFixed(2)}, want ${BEATS[i].station}`);
      const alpha: number[] = await page.evaluate((k) => (window as any).__landing.view().shadowAlpha(k), st);
      const a = shadowMap(BEATS[i].state, 1, st), d = shadowMap(BEATS[i].state, -1, st);
      const mism = alpha.filter((al, c) => (al >= 40) !== (a[c] > 0 || d[c] > 0)).length;
      if (mism) problems.push(`${size.viewport.width}: beat ${BEATS[i].id} ${mism} shadow mismatches`);
    }
    const keys = await page.evaluate(() => Object.keys(localStorage));
    if (keys.some((k) => k !== 'duskline.game' && k !== 'duskline.settings')) problems.push(`localStorage keys ${keys.join()}`);
    if ((await ctx.cookies()).length) problems.push('cookies set');
    // links: Play, Learn to play, How to play
    await page.click('#beat-play a.btn.primary'); await page.waitForURL(/\/play\/$/); await page.waitForFunction(() => (window as any).__duskline?.ready === true);
    await page.goto(URL_HOME); await page.waitForFunction(() => (window as any).__landing?.ready === true);
    await page.click('#beat-night a[href="play/?learn"]'); await page.waitForFunction(() => (window as any).__duskline?.learn?.() != null);
    await page.goto(URL_HOME); await page.waitForFunction(() => (window as any).__landing?.ready === true);
    await toBeat(page, BEATS.length - 1);
    await page.click('#beat-play a[href="play/?rules"]'); await page.waitForSelector('#rules[open]');
    await ctx.close();
  }
  results.push({ name: 'P6 landing: beats, live lamp, shadows, links, storage', pass: problems.length === 0, detail: problems.length ? problems.join('; ') : `${BEATS.length} beats at 390 and 1440 match the engine; shadows 0 mismatches on the live lamp; Play, Learn to play, How to play open; no cookies, storage keys ok` });
}

// line 11, landing half: beat 1 to beat 3 (the lamp's step, then a piece's move), sampled every frame
async function landingMotion(browser: Browser, reduce: boolean) {
  const { ctx, page } = await open(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  await page.goto(URL_HOME);
  await page.waitForFunction(() => (window as any).__landing?.ready === true);
  await toBeat(page, 0);
  await page.evaluate(() => {
    const w = window as any; w.__samples = [];
    const tick = () => { const v = w.__landing.view(); const p = v.probe(); w.__samples.push({ lamp: Math.round(p.lamp * 1000) / 1000, piece: p.piece ? p.piece.map((x: number) => Math.round(x)).join(',') : '-', par: p.par.map((x: number) => Math.round(x * 10)).join(','), tf: getComputedStyle(document.getElementById('board')!).transform }); if (!w.__stop) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.waitForFunction(() => (window as any).__samples.length >= 5); // beat 1 is in the record before scrolling
  await toBeat(page, 1); await page.waitForTimeout(700);
  await toBeat(page, 2); await page.waitForTimeout(300);
  const smp: { lamp: number; piece: string; par: string; tf: string }[] = await page.evaluate(() => { (window as any).__stop = true; return (window as any).__samples; });
  const distinct = (k: 'lamp' | 'piece' | 'par' | 'tf') => new Set(smp.map((x) => String(x[k]))).size;
  const lamps = distinct('lamp'), pieces = distinct('piece'), par = distinct('par'), tf = distinct('tf');
  await ctx.close();
  return { frames: smp.length, lamps, pieces, par, tf };
}
async function landingReduced(browser: Browser) {
  const r = await landingMotion(browser, true);
  const c = await landingMotion(browser, false);
  // reduced: lamp at most two values (its two stations), the piece never in flight, parallax and transform fixed
  // exactly two lamp values: both beats were sampled, and nothing in between
  const pass = r.lamps === 2 && r.pieces <= 1 && r.par <= 2 && r.tf <= 2 && c.lamps > 2 && c.pieces > 2;
  results.push({ name: 'line 11 reduced motion (landing)', pass, detail: `reduced: ${r.frames} frames, lamp ${r.lamps} values, piece in flight ${r.pieces - 1} values, parallax ${r.par}, transform ${r.tf}; control (motion on): lamp ${c.lamps} values, piece ${c.pieces - 1}` });
}

// ---------- P7 review findings 1, 2 and 11 ----------
async function p7Review(browser: Browser) {
  const problems: string[] = [];
  // 1: a new game started from inside the tutorial ends the tutorial; the AI then plays and the game is saved
  {
    const { ctx, page } = await open(browser);
    await page.goto(URL_PLAY + '?learn');
    await page.waitForFunction(() => (window as any).__duskline?.ready === true && (window as any).__duskline.learn());
    await page.locator('#board').focus();
    await page.keyboard.press('n');
    await page.waitForSelector('#newgame[open]');
    await page.check('#newgame input[name=mode][value=ai]');
    await page.check('#newgame input[name=level][value=Candle]');
    await page.check('#newgame input[name=side][value="-1"]'); // the AI is Light and moves first
    await page.click('#newgame button[value=start]');
    await page.waitForFunction(() => (window as any).__duskline.state().ply >= 1, null, { timeout: 30000 }).catch(() => problems.push('AI did not move after a new game from the tutorial'));
    const st = await page.evaluate(() => ({ learn: (window as any).__duskline.learn(), cls: document.body.classList.contains('learning'), saved: localStorage.getItem('duskline.game') }));
    if (st.learn) problems.push('tutorial still running');
    if (st.cls) problems.push('body.learning still set');
    if (!st.saved || JSON.parse(st.saved).mode !== 'ai') problems.push('new game not saved');
    // 2: the share action hands over a PNG of the board made in the browser
    await page.evaluate(() => {
      (navigator as any).canShare = () => true;
      (navigator as any).share = async (d: any) => { (window as any).__shared = { n: d.files?.length ?? 0, type: d.files?.[0]?.type, size: d.files?.[0]?.size ?? 0, text: d.text }; };
      document.getElementById('share-btn')!.click();
    });
    const shared = await page.waitForFunction(() => (window as any).__shared, null, { timeout: 10000 }).then((h) => h.jsonValue()).catch(() => null) as any;
    if (!shared || shared.n !== 1 || shared.type !== 'image/png' || shared.size < 10000 || !/\/$/.test(String(shared.text).split(' ').pop()!)) problems.push(`share: ${JSON.stringify(shared)}`);
    await ctx.close();
  }
  // 11: ?rules opens only the rules; closing them opens the new-game sheet with focus inside it
  {
    const { ctx, page } = await open(browser);
    await page.goto(URL_PLAY + '?rules');
    await page.waitForFunction(() => (window as any).__duskline?.ready === true);
    const open1 = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id).join());
    if (open1 !== 'rules') problems.push(`?rules opened: ${open1}`);
    await page.click('#rules button[value=close]');
    await page.waitForSelector('#newgame[open]');
    const inside = await page.evaluate(() => document.getElementById('newgame')!.contains(document.activeElement));
    if (!inside) problems.push('focus not inside the new-game sheet after the rules');
    await ctx.close();
  }
  results.push({ name: 'P7 review: tutorial then new game; share PNG; ?rules focus', pass: problems.length === 0, detail: problems.length ? problems.join('; ') : 'tutorial ends on Start, AI moves, game saved; share gives one image/png with the link; rules alone, then new-game sheet focused' });
}


// ---------- P9: fixes from the outside reviews (audit 2026-12-01, review of 081d517) ----------
/** A finished game played by the engine at random from a fixed seed (the saved-game format). */
function finishedGame(seedN: number): number[] {
  const s = newGame(DEFAULT_RULES), r = rng(seedN), out: number[] = [];
  while (!result(s).over) { const ms = legalMoves(s); const m = ms[Math.floor(r() * ms.length)]; applyMove(s, m); out.push(m); }
  return out;
}
const openDialogs = (page: Page) => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id).join());
async function p9Review(browser: Browser) {
  const problems: string[] = [];
  const FIN = JSON.stringify({ mode: 'local', level: 'Candle', human: 1, moves: finishedGame(9), seed: 9 });
  const ready = (page: Page) => page.waitForFunction(() => (window as any).__duskline?.ready === true);
  const seeded = async (opts: Parameters<Browser['newContext']>[0], game: string | null, settings: string | null) => {
    const o = await open(browser, opts);
    await o.page.addInitScript(([g, s]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); if (g) localStorage.setItem('duskline.game', g); if (s) localStorage.setItem('duskline.settings', s); } }, [game, settings]);
    return o;
  };
  // audit S1: a stored setting never becomes markup
  {
    const { ctx, page } = await seeded({}, null, JSON.stringify({ mode: 'ai', level: '<img src=x onerror="window.__pwn=1">', human: 1, sound: false }));
    await page.goto(URL_PLAY); await ready(page); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ pwn: (window as any).__pwn ?? 0, imgs: document.querySelectorAll('#strip-top img, #strip-bottom img, #side-players img').length }));
    if (r.pwn || r.imgs) problems.push(`S1: stored level became markup (script ran ${r.pwn}, img ${r.imgs})`);
    await ctx.close();
  }
  // audit S3: the landing page links to the source
  {
    const { ctx, page } = await open(browser);
    await page.goto(URL_HOME); await page.waitForFunction(() => (window as any).__landing?.ready === true);
    const href = await page.getAttribute('#beat-play .links a:text-is("Source")', 'href', { timeout: 3000 }).catch(() => null);
    if (href !== 'https://github.com/mohamedbechirkefi/duskline') problems.push(`S3: Source link ${href}`);
    await ctx.close();
  }
  // review 1: a finished saved game reopens its end sheet on /play/, not over ?learn or ?rules
  for (const [q, want] of [['', 'end'], ['?learn', ''], ['?rules', 'rules']] as const) {
    const { ctx, page } = await seeded({}, FIN, null);
    await page.goto(URL_PLAY + q); await ready(page); await page.waitForTimeout(1200);
    const got = await openDialogs(page);
    if (got !== want) problems.push(`review 1: ${q || '/play/'} opened [${got}], expected [${want}]`);
    if (q === '?rules') { // refuter, P9: closing the rules then shows the finished game's end sheet
      await page.click('#rules button[value=close]'); await page.waitForTimeout(1200);
      const next = await openDialogs(page);
      if (next !== 'end') problems.push(`review 1: after closing ?rules on a finished game, dialogs [${next}], expected [end]`);
    }
    await ctx.close();
  }
  // review 3 and 6: the first step's title is announced; the lamp label follows the lamp on Next
  {
    const { ctx, page } = await open(browser);
    await page.goto(URL_PLAY + '?learn'); await ready(page);
    await page.waitForFunction(() => (window as any).__duskline.learn()?.lines.length > 0);
    const live = await page.textContent('#live');
    if (!live?.includes(STEPS[0].title)) problems.push(`review 3: #live is "${live}", no step title`);
    const before = await page.textContent('#lamp-label');
    const after = await page.evaluate(() => { document.getElementById('learn-next')!.click(); return document.getElementById('lamp-label')!.textContent; });
    if (before === after) problems.push(`review 6: lamp label still "${after}" after Next`);
    await ctx.close();
  }
  // audit S2: the AI worker fails to load; the game says so and stops "thinking"
  {
    const { ctx, page } = await seeded({}, JSON.stringify({ mode: 'ai', level: 'Candle', human: -1, moves: [], seed: 3 }), null);
    await page.route(/ai-worker[^/]*\.js/, (r) => r.abort());
    await page.goto(URL_PLAY); await ready(page);
    const ok = await page.waitForFunction(() => !(window as any).__duskline.state().thinking && /could not/.test(document.getElementById('live')!.textContent ?? ''), null, { timeout: 5000 }).then(() => true).catch(() => false);
    const dlg = await openDialogs(page);
    if (!ok || dlg !== 'newgame') problems.push(`S2: worker failure: cleared and announced ${ok}, dialogs [${dlg}]`);
    await ctx.close();
  }
  // review 2 and 5: Share calls navigator.share at once (image made when the sheet opened), cropped to the board
  {
    const { ctx, page } = await seeded({}, FIN, null);
    await page.addInitScript(() => {
      const tb = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb, ...a) {
        // refuter, P9: the board must be drawn up to date when it is copied (no stale focus ring)
        (window as any).__stale ??= (window as any).__duskline.view().dirty;
        setTimeout(() => tb.call(this, cb, ...a), 1500);
      };
      (navigator as any).canShare = () => true;
      (navigator as any).share = async (d: any) => {
        const f = d.files?.[0]; const bm = f ? await createImageBitmap(f) : null;
        (window as any).__shared = { dt: performance.now() - (window as any).__t0, n: d.files?.length ?? 0, w: bm?.width ?? 0, cw: (document.getElementById('board') as HTMLCanvasElement).width };
      };
    });
    await page.goto(URL_PLAY); await ready(page);
    await page.focus('#board'); // a keyboard player: the canvas has focus when the game ends
    await page.waitForSelector('#end[open]'); await page.waitForTimeout(2500); // the player reads the sheet
    const stale = await page.evaluate(() => (window as any).__stale);
    if (stale !== false) problems.push(`refuter 1: board image copied from a canvas not yet redrawn (dirty ${stale})`);
    await page.evaluate(() => { (window as any).__t0 = performance.now(); document.getElementById('share-btn')!.click(); });
    const sh = await page.waitForFunction(() => (window as any).__shared, null, { timeout: 10000 }).then((h) => h.jsonValue()).catch(() => null) as any;
    if (!sh || sh.dt > 200) problems.push(`review 2: share called after ${sh?.dt?.toFixed(0)} ms`);
    if (!sh || sh.n !== 1 || !(sh.w > 0 && sh.w < sh.cw * 0.8)) problems.push(`review 5: image ${sh?.w} px wide, stage ${sh?.cw} px`);
    await ctx.close();
  }
  // review 2 and 4: no file sharing → link copied and image downloaded; text-only share → image downloaded too; cancel → nothing
  for (const kind of ['none', 'text', 'cancel'] as const) {
    const { ctx, page } = await seeded({ acceptDownloads: true }, FIN, null);
    await page.addInitScript((k) => {
      (navigator as any).canShare = k === 'none' ? undefined : () => k === 'cancel';
      (navigator as any).share = k === 'none' ? undefined : async () => { if (k === 'cancel') throw new DOMException('cancelled', 'AbortError'); };
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
    }, kind);
    await page.goto(URL_PLAY); await ready(page); await page.waitForSelector('#end[open]');
    const dl = page.waitForEvent('download', { timeout: 3000 }).then((d) => d.suggestedFilename()).catch(() => null);
    await page.click('#share-btn');
    const name = await dl; const note = await page.textContent('#share-note');
    const want = kind === 'cancel' ? name === null && !note : name === 'duskline.png';
    if (!want) problems.push(`review 4 (${kind}): download ${name}, note "${note}"`);
    await ctx.close();
  }
  // audit N1: a new game started while a move animates sends one AI request, not two
  {
    const { ctx, page } = await seeded({}, JSON.stringify({ mode: 'local', level: 'Candle', human: 1, moves: [], seed: 4 }), null);
    await page.goto(URL_PLAY); await ready(page); await settle(page);
    await page.evaluate(() => {
      const d = (window as any).__duskline; d.posted = 0;
      void d.play(d.legal()[0]);
      dispatchEvent(new KeyboardEvent('keydown', { key: 'n' }));
      const dn = document.getElementById('newgame') as HTMLDialogElement;
      for (const [n, v] of [['mode', 'ai'], ['level', 'Candle'], ['side', '-1']]) (dn.querySelector(`input[name=${n}][value="${v}"]`) as HTMLInputElement).checked = true;
      dn.close('start');
    });
    await page.waitForTimeout(1500); await settle(page);
    const r = await page.evaluate(() => ({ n: (window as any).__duskline.posted, s: (window as any).__duskline.state() }));
    if (r.n !== 1 || r.s.moves.length !== 1) problems.push(`N1: ${r.n} AI requests, ${r.s.moves.length} moves after a new game during an animation`);
    await ctx.close();
  }
  results.push({ name: 'P9 review fixes', pass: problems.length === 0, detail: problems.length ? problems.join('; ') : 'audit S1, S2, N1 and review findings 1-6: every check passes' });
}

// ---------- P8, line 2: one-move smoke test (also run against the live URLs with --base) ----------
async function smoke(browser: Browser) {
  const { ctx, page } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const landing = await page.goto(URL_HOME);
  await page.waitForFunction(() => (window as any).__landing?.ready === true);
  const playLink = await page.getAttribute('a[href="play/"]', 'href');
  await page.goto(URL_PLAY);
  await page.waitForFunction(() => (window as any).__duskline?.ready === true);
  await page.tap('#newgame label:has(input[value="local"])');
  await page.tap('#newgame button[value="start"]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await settle(page);
  const m = await chooseScripted(page, rng(7));
  for (const c of [m >> 8, m & 255]) {
    const [x, y] = await page.evaluate((cc) => (window as any).__duskline.cellCenter(cc), c);
    await page.touchscreen.tap(x, y);
  }
  await settle(page);
  const s = await S(page);
  const pass = landing?.status() === 200 && playLink === 'play/' && s.moves.length >= 1 && s.moves[0] === m;
  results.push({ name: 'smoke: landing loads, game loads, one move played', pass, detail: `${URL_HOME} status ${landing?.status()}, play link ${playLink}, moves ${s.moves.join(',')}` });
  await ctx.close();
}

const tests: Record<string, (b: Browser) => Promise<void>> = { keyboard: keyboardGame, touch: touchGame, longtasks: longTasks, reduced: reducedMotion, storage, tutorial, landing, landingReduced, p7: p7Review, p9: p9Review, smoke };
const browser = await chromium.launch({ channel: 'chrome', headless });
for (const [name, fn] of Object.entries(tests)) {
  if (only && !only.includes(name)) continue;
  try { await fn(browser); } catch (e) { results.push({ name, pass: false, detail: String(e) }); }
}
await browser.close();
if (!BASE) server.close();
results.push({ name: 'line 3 no request to another origin', pass: foreign.length === 0, detail: foreign.length ? foreign.slice(0, 5).join(' ') : 'none' });
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}: ${r.detail}`);
const ok = results.every((r) => r.pass);
console.log(ok ? 'E2E PASS' : 'E2E FAIL');
process.exit(ok ? 0 : 1);
