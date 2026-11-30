// P1 compositor spike: throwaway. Baked board and pieces, a runtime lamp-shadow layer,
// contact shadows, depth order, parallax and one spring-animated move at a time.
import {
  DEFAULT_RULES, applyMove, legalMoves, moveFrom, moveTo, newGame, shadowDir, lampAt,
  type State,
} from '../src/engine/game.ts';

interface Box { x0: number; y0: number; w: number; h: number }
interface Manifest { elevationDeg: number; pieceBox: Box; boardBox: Box }

const ELEV = (50 * Math.PI) / 180;
const SE = Math.sin(ELEV), CE = Math.cos(ELEV);
const VIS_H = [0, 0.3, 0.74, 1.22]; // visual heights of the baked pieces (tracer.ts)
const STATION_VEC = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const ART = params.get('set') === 'art-p2' ? 'art-p2' : 'art';
const P2 = params.get('theme') === 'p2';
// P2 proposal (docs/design.md): night ground, persimmon lamp, indigo shadows.
const THEME = P2
  ? { ground: '#141a33', ground2: '#1d2547', shadow: '12,14,40', lamp: '255,107,61', wash: 'rgba(255,176,112,0.55)' }
  : { ground: '#d9d2c7', ground2: '#d9d2c7', shadow: '18,16,30', lamp: '255,214,140', wash: '' };

let state: State = newGame(DEFAULT_RULES);
let station = lampAt(state, 0);
let manifest!: Manifest;
const img: Record<string, HTMLImageElement> = {};
let dpr = 1, cssW = 0, cssH = 0, unit = 40, cx = 0, cy = 0;
let shadowLayer: HTMLCanvasElement | null = null;
let shadowDirty = true;
const par = { x: 0, y: 0, tx: 0, ty: 0 };

// Animated piece: cell it is leaving, cell it goes to, spring progress.
interface Anim { from: number; to: number; value: number; p: number; v: number; done: () => void }
let anim: Anim | null = null;
const fading: { cell: number; value: number; t: number }[] = [];

// ---------- coordinates ----------
const wx = (cell: number) => (cell % 7) - 3;
const wz = (cell: number) => Math.floor(cell / 7) - 3;
/** Canvas CSS px of a world point (x east, y up, z north). */
function scr(x: number, y: number, z: number): [number, number] {
  return [cx + x * unit, cy - (y * CE + z * SE) * unit];
}

function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); // renderer caps its pixel ratio at 2
  cssW = window.innerWidth; cssH = window.innerHeight;
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
  canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
  const b = manifest.boardBox;
  unit = Math.min((cssW - 16) / b.w, (cssH * 0.8) / b.h);
  cx = cssW / 2 - (b.x0 + b.w / 2) * unit;
  cy = cssH / 2 + (b.y0 - b.h / 2) * unit;
  shadowLayer = null; shadowDirty = true;
}

// ---------- shadow sprites ----------
// One soft sprite per height, drawn along +x in ground units, rotated at draw time.
const SPU = 48; // sprite px per unit
const shadowSprites: HTMLCanvasElement[] = [];
function makeShadowSprites() {
  for (let h = 1; h <= 3; h++) {
    const len = h + 0.5, pad = 0.2;
    const c = document.createElement('canvas');
    c.width = Math.ceil((len + pad * 2) * SPU); c.height = Math.ceil((0.9 + pad * 2) * SPU);
    const g = c.getContext('2d')!;
    g.filter = `blur(${0.07 * SPU}px)`;
    const grad = g.createLinearGradient(pad * SPU, 0, (pad + len) * SPU, 0);
    grad.addColorStop(0, `rgba(${THEME.shadow},0.62)`);
    grad.addColorStop(1, `rgba(${THEME.shadow},0.30)`);
    g.fillStyle = grad;
    const y0 = c.height / 2;
    g.beginPath();
    g.moveTo(pad * SPU, y0 - 0.36 * SPU);
    g.lineTo((pad + len - 0.2) * SPU, y0 - 0.24 * SPU);
    g.quadraticCurveTo((pad + len) * SPU, y0, (pad + len - 0.2) * SPU, y0 + 0.24 * SPU);
    g.lineTo(pad * SPU, y0 + 0.36 * SPU);
    g.closePath();
    g.fill();
    shadowSprites[h] = c;
  }
}

/** Draws the lamp shadows of the position for a station into a layer the size of the canvas. */
function drawShadowLayer(s: State, st: number, target: HTMLCanvasElement) {
  const g = target.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, target.width, target.height);
  const [dx, dy] = shadowDir(st);
  const ang = Math.atan2(dy, dx);
  const diag = dx !== 0 && dy !== 0 ? Math.SQRT2 : 1;
  for (let c = 0; c < 49; c++) {
    const v = s.board[c];
    if (!v || (anim && c === anim.to)) continue;
    const h = Math.abs(v);
    const spr = shadowSprites[h];
    // ground plane (x, z) to canvas: x -> cx + x*unit, z -> cy - z*SE*unit
    g.setTransform(unit * dpr, 0, 0, -SE * unit * dpr, cx * dpr, cy * dpr);
    g.translate(wx(c), wz(c));
    g.rotate(ang);
    g.scale(diag / SPU, 1 / SPU);
    // start at the piece's edge so its own cell centre stays lit (rules 4)
    g.drawImage(spr, 0.3 * SPU / diag - 0.2 * SPU, -spr.height / 2);
  }
}

// ---------- drawing ----------
function pieceKey(v: number) { return `piece-${Math.abs(v)}-${v > 0 ? 'light' : 'dusk'}`; }

function drawSprite(name: string, x: number, y: number, z: number, alpha = 1, scale = 1) {
  const im = img[name];
  const b = manifest.pieceBox;
  const [px, py] = scr(x, y, z);
  const w = b.w * unit * scale, h = b.h * unit * scale;
  ctx.globalAlpha = alpha;
  ctx.drawImage(im, px + b.x0 * unit * scale, py - b.y0 * unit * scale, w, h);
  ctx.globalAlpha = 1;
}

let frames: { dt: number; work: number }[] = [];
let recording = false;
let lastT = 0;

function draw() {
  const t0 = performance.now();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = ctx.createRadialGradient(cx, cy - unit, 0, cx, cy - unit, Math.max(cssW, cssH) * 0.8);
  bg.addColorStop(0, THEME.ground2); bg.addColorStop(1, THEME.ground);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);
  const px = par.x, py = par.y;
  // board (parallax depth 0.4)
  const b = manifest.boardBox;
  ctx.drawImage(img.board, cx + b.x0 * unit + px * 0.4, cy - b.y0 * unit + py * 0.4, b.w * unit, b.h * unit);
  // lamp marker
  const [sx, sz] = STATION_VEC[station];
  const [lx, ly] = scr(sx * 4.25, 0.2, sz * 4.25);
  if (THEME.wash) {
    // warm light falling across the board from the lamp's side
    const w = ctx.createRadialGradient(lx, ly, 0, lx, ly, unit * 11);
    w.addColorStop(0, THEME.wash); w.addColorStop(0.55, 'rgba(255,176,112,0.18)'); w.addColorStop(1, 'rgba(255,176,112,0)');
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = w; ctx.fillRect(0, 0, cssW, cssH);
    // the far side of the board falls off into the night
    const f = ctx.createRadialGradient(lx, ly, unit * 4, lx, ly, unit * 13);
    f.addColorStop(0, 'rgba(10,12,30,0)'); f.addColorStop(1, 'rgba(10,12,30,0.35)');
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = f; ctx.fillRect(0, 0, cssW, cssH); ctx.restore();
  }
  const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, unit * 1.1);
  glow.addColorStop(0, `rgba(${THEME.lamp},0.9)`); glow.addColorStop(0.25, `rgba(${THEME.lamp},0.45)`); glow.addColorStop(1, `rgba(${THEME.lamp},0)`);
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, unit * 1.1, 0, Math.PI * 2); ctx.fill();
  if (P2) { ctx.fillStyle = '#fff1e6'; ctx.beginPath(); ctx.arc(lx, ly, unit * 0.13, 0, Math.PI * 2); ctx.fill(); }
  // shadow layer, cached until the position or lamp changes
  if (!shadowLayer) { shadowLayer = document.createElement('canvas'); shadowLayer.width = canvas.width; shadowLayer.height = canvas.height; }
  if (shadowDirty) { drawShadowLayer(state, station, shadowLayer); shadowDirty = false; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(shadowLayer, (px * 0.4) * dpr, (py * 0.4) * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // pieces, back (north) to front (south)
  const items: { x: number; y: number; z: number; v: number; a: number; s: number }[] = [];
  for (let c = 0; c < 49; c++) {
    const v = state.board[c];
    if (!v || (anim && c === anim.to)) continue;
    items.push({ x: wx(c), y: 0, z: wz(c), v, a: 1, s: 1 });
  }
  if (anim) {
    const p = anim.p;
    const x = wx(anim.from) + (wx(anim.to) - wx(anim.from)) * p;
    const z = wz(anim.from) + (wz(anim.to) - wz(anim.from)) * p;
    const lift = 0.55 * Math.max(0, Math.sin(Math.PI * Math.min(Math.max(p, 0), 1)));
    items.push({ x, y: lift, z, v: anim.value, a: 1, s: 1 });
  }
  for (const f of fading) items.push({ x: wx(f.cell), y: 0, z: wz(f.cell), v: f.value, a: 1 - f.t, s: 1 - 0.3 * f.t });
  items.sort((a, b2) => b2.z - a.z);
  for (const it of items) {
    const k = 0.4 + 0.6 * (1 + VIS_H[Math.abs(it.v)]) / 2.2; // taller pieces move more
    ctx.save(); ctx.translate(px * k, py * k);
    drawSprite(`contact-${Math.abs(it.v)}`, it.x, 0, it.z, it.a * Math.max(0, 1 - it.y * 1.4));
    drawSprite(pieceKey(it.v), it.x, it.y, it.z, it.a, it.s);
    ctx.restore();
  }
  const work = performance.now() - t0;
  return work;
}

function step(t: number) {
  const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60;
  if (recording && lastT) frames.push({ dt: t - lastT, work: 0 });
  lastT = t;
  par.x += (par.tx - par.x) * Math.min(1, dt * 8);
  par.y += (par.ty - par.y) * Math.min(1, dt * 8);
  if (anim) {
    // spring on progress: stiffness 170, damping 17 (overshoot, then settle)
    const a = -170 * (anim.p - 1) - 17 * anim.v;
    anim.v += a * dt; anim.p += anim.v * dt;
    if (Math.abs(anim.p - 1) < 0.002 && Math.abs(anim.v) < 0.02) { const d = anim.done; anim = null; shadowDirty = true; d(); }
  }
  for (const f of fading) f.t += dt / 0.22;
  for (let i = fading.length - 1; i >= 0; i--) if (fading[i].t >= 1) fading.splice(i, 1);
  const work = draw();
  if (recording) frames[frames.length - 1] && (frames[frames.length - 1].work = work);
  requestAnimationFrame(step);
}

/** Plays one move through the engine; resolves when the piece has settled. */
function play(m: number): Promise<void> {
  const from = moveFrom(m), to = moveTo(m);
  const before = state.board.slice();
  const value = before[from];
  applyMove(state, m);
  for (let c = 0; c < 49; c++) if (before[c] && !state.board[c] && c !== from) fading.push({ cell: c, value: before[c], t: reduced.matches ? 1 : 0 });
  station = lampAt(state, 0);
  shadowDirty = true;
  if (reduced.matches) return new Promise((r) => requestAnimationFrame(() => r()));
  return new Promise((r) => { anim = { from, to, value, p: 0, v: 0, done: r }; });
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const api = {
  ready: false,
  async runSequence(n: number, seed: number) {
    state = newGame(DEFAULT_RULES); station = lampAt(state, 0); shadowDirty = true;
    const r = rng(seed);
    frames = []; recording = true;
    for (let i = 0; i < n; i++) {
      const ms = legalMoves(state);
      if (!ms.length) break;
      await play(ms[Math.floor(r() * ms.length)]);
    }
    recording = false;
    return frames;
  },
  /** Positions the board and lamp, returns the shadow layer's alpha (0-255) at each cell centre. */
  shadowCells(board: number[], st: number): number[] {
    state = newGame(DEFAULT_RULES);
    state.board.set(board);
    station = st; shadowDirty = true;
    const layer = document.createElement('canvas');
    layer.width = canvas.width; layer.height = canvas.height;
    drawShadowLayer(state, st, layer);
    const g = layer.getContext('2d')!;
    const out: number[] = [];
    for (let c = 0; c < 49; c++) {
      const [x, y] = scr(wx(c), 0, wz(c));
      out.push(g.getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data[3]);
    }
    return out;
  },
  setPosition(board: number[], st: number) { state.board.set(board); station = st; shadowDirty = true; },
};
(window as unknown as { __spike: typeof api }).__spike = api;

async function load(name: string, scale: number) {
  const im = new Image();
  im.src = `${ART}/${name}@${scale}x.png`;
  await im.decode();
  img[name] = im;
}

async function init() {
  manifest = await (await fetch(`${ART}/manifest.json`)).json();
  const scale = Math.min(window.devicePixelRatio || 1, 2) * (window.innerWidth > 700 ? 1.6 : 1) > 1.2 ? 2 : 1;
  const names = ['board'];
  for (const p of [1, 2, 3]) names.push(`piece-${p}-light`, `piece-${p}-dusk`, `contact-${p}`);
  await Promise.all(names.map((n) => load(n, scale)));
  makeShadowSprites();
  layout();
  addEventListener('resize', layout);
  addEventListener('pointermove', (e) => {
    if (reduced.matches) return;
    par.tx = ((e.clientX / cssW) - 0.5) * -8;
    par.ty = ((e.clientY / cssH) - 0.5) * -6;
  });
  requestAnimationFrame(step);
  api.ready = true;
}
init();
