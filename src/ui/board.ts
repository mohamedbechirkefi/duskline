// Board renderer (P4): baked table, board and pieces composited on a 2D canvas, with the
// runtime lamp (glow, warm pool, moving shadows), selection marks and motion. Grown from the
// P1 spike (spike/main.ts). Draws only while something moves or after a change.
import { shadowDir, type State } from '../engine/game.ts';

export interface Box { x0: number; y0: number; w: number; h: number }
export interface Manifest { elevationDeg: number; pieceBox: Box; boardBox: Box; table: string | null; ext?: Record<string, string> }
export interface Marks { selected: number; targets: number[]; focus: number; last: number[] }

const SE = Math.sin((50 * Math.PI) / 180), CE = Math.cos((50 * Math.PI) / 180);
const VIS_H = [0, 0.31, 0.75, 1.25]; // visual heights of the baked P4 pieces (tracer.ts)
const BOARD_ONLY: Box = { x0: -4.0, y0: 3.05, w: 8.0, h: 6.2 }; // the board within the table image
// Lamp rim, in cells from the centre: outside the board frame (half-width 4.0) at every
// station, diagonals included; narrower across than along so the phone keeps a large board.
const RIM_X = 4.45, RIM_Z = 4.7;
// Screen extents (in units, relative to cy) the layout must fit: lamp core and its first glow.
const FIT = { half: 4.75, top: -4.2, bottom: 3.75 };
const SPU = 48; // shadow sprite px per unit

const wx = (cell: number) => (cell % 7) - 3;
const wz = (cell: number) => Math.floor(cell / 7) - 3;
/** Lamp position for a continuous station index (0 = N, clockwise), on a rounded square rim. */
function lampXZ(st: number): [number, number] {
  const a = (st / 8) * Math.PI * 2; // 0 at north, clockwise
  const x = Math.sin(a), z = Math.cos(a);
  const m = Math.max(Math.abs(x), Math.abs(z));
  const k = 0.9; // 0 = circle, 1 = square: near-square keeps diagonal stations off the board
  const d = m * k + (1 - k);
  return [(x / d) * RIM_X, (z / d) * RIM_Z];
}

interface Anim { from: number; to: number; value: number; p: number; v: number; done: () => void }
interface Fade { cell: number; value: number; t: number }

export class BoardView {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private m: Manifest;
  private img: Record<string, CanvasImageSource>;
  private reduced: () => boolean;
  private state!: State;
  private marks: Marks = { selected: -1, targets: [], focus: -1, last: [] };
  private dpr = 1; private cssW = 0; private cssH = 0; private unit = 40; private cx = 0; private cy = 0;
  private table: HTMLCanvasElement | null = null;
  private shadowLayer: HTMLCanvasElement | null = null;
  private shadowKey = '';
  private sprites: HTMLCanvasElement[] = [];
  private anim: Anim | null = null;
  private fades: Fade[] = [];
  private lamp = { pos: 0, target: 0, v: 0 }; // continuous station index
  private par = { x: 0, y: 0, tx: 0, ty: 0 };
  private breathe = 0; // 0..1 progress of the targets' one breath
  private dirty = true;
  private raf = 0;
  private last = 0;
  /** Frame log for the performance test: interval and draw time per frame. */
  frames: { dt: number; work: number }[] | null = null;
  onFrame: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, m: Manifest, img: Record<string, CanvasImageSource>, reduced: () => boolean) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.m = m; this.img = img; this.reduced = reduced;
    this.makeShadowSprites();
  }

  // ---------- public ----------
  setState(s: State, lampStation: number) {
    this.state = s;
    this.lamp.target = this.unwrap(lampStation);
    if (this.reduced()) { this.lamp.pos = this.lamp.target; this.lamp.v = 0; }
    this.invalidate();
  }
  /** Jump the lamp to a station with no motion (new game, restore). */
  placeLamp(station: number) { this.lamp.pos = this.lamp.target = station; this.lamp.v = 0; this.invalidate(); }
  setMarks(m: Partial<Marks>) {
    const t = this.marks.targets.join();
    Object.assign(this.marks, m);
    if (m.targets && m.targets.join() !== t) this.breathe = this.reduced() || m.targets.length === 0 ? 1 : 0;
    this.invalidate();
  }
  setParallax(nx: number, ny: number) { if (!this.reduced()) { this.par.tx = nx * -8; this.par.ty = ny * -6; this.invalidate(); } }

  /** Animates a move already applied to `after`: `before` is the board before it. */
  animateMove(before: Int8Array, from: number, to: number, after: State, lampStation: number): Promise<void> {
    for (let c = 0; c < 49; c++) if (before[c] && !after.board[c] && c !== from) this.fades.push({ cell: c, value: before[c], t: this.reduced() ? 1 : 0 });
    this.setState(after, lampStation);
    if (this.reduced()) return new Promise((r) => requestAnimationFrame(() => { this.draw(); r(); }));
    return new Promise((r) => { this.anim = { from, to, value: before[from], p: 0, v: 0, done: r }; this.invalidate(); });
  }
  get busy() { return this.anim !== null; }
  /** Draws the current state now, so a copy of the canvas is never a frame behind (shared image, P9). */
  drawNow() { this.draw(); this.dirty = false; }
  /** Ends a running move animation at once (a new game started during it: audit N1, P9). */
  cancelAnim() { const a = this.anim; this.anim = null; this.fades = []; a?.done(); this.invalidate(); }
  /** Test hook: the board the view is showing. */
  shownBoard(): number[] { return Array.from(this.state.board); }
  /** Lamp centre in CSS px relative to the canvas (the landing page's night beat). */
  lampScreen(): [number, number] { const [x, z] = lampXZ(this.lamp.pos); return this.scr(x, 0.35, z); }
  /** Test hook (P6 reduced-motion check): live lamp position, parallax, moving piece position. */
  probe(): { lamp: number; par: [number, number]; piece: [number, number] | null } {
    let piece: [number, number] | null = null;
    if (this.anim) {
      const [x0, y0] = this.cellCenter(this.anim.from), [x1, y1] = this.cellCenter(this.anim.to);
      piece = [x0 + (x1 - x0) * this.anim.p, y0 + (y1 - y0) * this.anim.p];
    }
    return { lamp: ((this.lamp.pos % 8) + 8) % 8, par: [this.par.x, this.par.y], piece };
  }
  /** Settled position of the moving piece in CSS px, for the reduced-motion test. */
  pieceScreen(cell: number): [number, number] { return this.scr(wx(cell), 0, wz(cell)); }

  /** Cell under a point in client coordinates, or -1. */
  cellAt(clientX: number, clientY: number): number {
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left - this.par.x * 0.4, py = clientY - r.top - this.par.y * 0.4;
    const x = (px - this.cx) / this.unit, z = (this.cy - py) / (SE * this.unit);
    const ix = Math.round(x), iz = Math.round(z);
    if (Math.abs(ix) > 3 || Math.abs(iz) > 3 || Math.abs(x - ix) > 0.48 || Math.abs(z - iz) > 0.48) return -1;
    return (iz + 3) * 7 + (ix + 3);
  }
  /** Centre of a cell in CSS px relative to the canvas. */
  cellCenter(cell: number): [number, number] { return this.scr(wx(cell), 0, wz(cell)); }
  get cellSize() { return this.unit; }
  /** The board and the lamp's rim in CSS px, [x, y, width, height]: the shared image (review 5, P9). */
  fitRect(): [number, number, number, number] { return [this.cx - FIT.half * this.unit, this.cy + FIT.top * this.unit, 2 * FIT.half * this.unit, (FIT.bottom - FIT.top) * this.unit]; }

  /** Height in CSS px the board and the lamp's rim take when the width sets the size (phone). */
  static fitHeight(w: number, rightPad = 0, leftPad = 0): number {
    return ((w - rightPad - leftPad - 8) / (2 * FIT.half)) * (FIT.bottom - FIT.top);
  }

  layout(w: number, h: number, topPad = 0, bottomPad = 0, rightPad = 0, leftPad = 0) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = w; this.cssH = h;
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    // fit the board and the lamp's whole rim (P4 critique pass 1: the lamp was clipped at E on
    // the phone and ran into the side column on desktop)
    const b = BOARD_ONLY;
    const availH = h - topPad - bottomPad;
    this.unit = Math.min((w - rightPad - leftPad - 8) / (2 * FIT.half), availH / (FIT.bottom - FIT.top));
    this.cx = leftPad + (w - rightPad - leftPad) / 2 - (b.x0 + b.w / 2) * this.unit;
    this.cy = topPad + availH / 2 - ((FIT.top + FIT.bottom) / 2) * this.unit;
    this.table = null; this.shadowLayer = null; this.shadowKey = '';
    this.invalidate();
  }

  invalidate() {
    this.dirty = true;
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.step(t));
  }

  // ---------- internals ----------
  private unwrap(st: number): number {
    // nearest equivalent of `st` going forward from the current target (the lamp only goes clockwise)
    let t = st;
    while (t < this.lamp.target - 0.01) t += 8;
    while (t - 8 >= this.lamp.target - 0.01) t -= 8;
    return t;
  }
  private scr(x: number, y: number, z: number): [number, number] {
    return [this.cx + x * this.unit, this.cy - (y * CE + z * SE) * this.unit];
  }

  private makeShadowSprites() {
    for (let h = 1; h <= 3; h++) {
      const len = h + 0.5, pad = 0.25;
      const c = document.createElement('canvas');
      c.width = Math.ceil((len + pad * 2) * SPU); c.height = Math.ceil((0.95 + pad * 2) * SPU);
      const g = c.getContext('2d')!;
      g.filter = `blur(${0.09 * SPU}px)`; // a soft penumbra (D-009 item 2)
      const grad = g.createLinearGradient(pad * SPU, 0, (pad + len) * SPU, 0);
      grad.addColorStop(0, 'rgba(8,10,30,0.78)');
      grad.addColorStop(0.6, 'rgba(8,10,30,0.55)');
      grad.addColorStop(1, 'rgba(8,10,30,0.30)');
      g.fillStyle = grad;
      const y0 = c.height / 2;
      g.beginPath();
      g.moveTo(pad * SPU, y0 - 0.37 * SPU);
      g.lineTo((pad + len - 0.22) * SPU, y0 - 0.25 * SPU);
      g.quadraticCurveTo((pad + len) * SPU, y0, (pad + len - 0.22) * SPU, y0 + 0.25 * SPU);
      g.lineTo(pad * SPU, y0 + 0.37 * SPU);
      g.closePath();
      g.fill();
      this.sprites[h] = c;
    }
  }

  /** Table and board, feathered into the night at the edges; cached per layout. */
  private drawTable(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d')!;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#141a33';
    g.fillRect(0, 0, this.cssW, this.cssH);
    const b = this.m.boardBox;
    const x = this.cx + b.x0 * this.unit, w = b.w * this.unit, h = b.h * this.unit;
    let y = this.cy - b.y0 * this.unit;
    // S-008 A2 (owner): on a tall stage (the phone) the wood continues above and below the
    // baked table, mirror-tiled from the plain wood bands at its top and bottom edges, so the
    // board does not sit in empty night. No new image; cached per layout like the rest.
    const extend = !!this.m.table && this.cssH > h * 1.35;
    const above = extend ? Math.max(0, y) : 0, below = extend ? Math.max(0, this.cssH - (y + h)) : 0;
    const t = document.createElement('canvas');
    t.width = Math.ceil(w * this.dpr); t.height = Math.ceil((h + above + below) * this.dpr);
    const tg = t.getContext('2d')!;
    const ih = Math.ceil(h * this.dpr), top = Math.round(above * this.dpr);
    tg.drawImage(this.img.board, 0, top, t.width, ih);
    if (extend) {
      const src = this.img.board as HTMLImageElement;
      const sw = src.naturalWidth || src.width as number, sh = src.naturalHeight || src.height as number;
      const band = Math.round(sh * 0.1); // plain wood: the board frame starts about 14% in
      const bandPx = (band / sh) * ih;
      // upward from the table's top edge: flipped, plain, flipped... so every seam is a mirror
      for (let k = 0, yy = top; yy > 0; k++, yy -= bandPx) {
        tg.save();
        if (k % 2 === 0) { tg.translate(0, yy); tg.scale(1, -1); tg.drawImage(src, 0, 0, sw, band, 0, 0, t.width, bandPx); }
        else tg.drawImage(src, 0, 0, sw, band, 0, yy - bandPx, t.width, bandPx);
        tg.restore();
      }
      for (let k = 0, yy = top + ih; yy < t.height; k++, yy += bandPx) {
        tg.save();
        if (k % 2 === 0) { tg.translate(0, yy + bandPx); tg.scale(1, -1); tg.drawImage(src, 0, sh - band, sw, band, 0, 0, t.width, bandPx); }
        else tg.drawImage(src, 0, sh - band, sw, band, 0, yy, t.width, bandPx);
        tg.restore();
      }
      // light falls off away from the board: the extension darkens with distance from the table
      const night = (a: number) => `rgba(20,26,51,${a})`;
      const up = tg.createLinearGradient(0, top, 0, 0);
      up.addColorStop(0, night(0.15)); up.addColorStop(1, night(0.5));
      tg.fillStyle = up; tg.fillRect(0, 0, t.width, top);
      const dn = tg.createLinearGradient(0, top + ih, 0, t.height);
      dn.addColorStop(0, night(0.15)); dn.addColorStop(1, night(0.5));
      tg.fillStyle = dn; tg.fillRect(0, top + ih, t.width, t.height - top - ih);
      y -= above;
    }
    if (this.m.table) {
      // feather: the table's edge dissolves into the page (an ellipse when the wood is extended)
      tg.globalCompositeOperation = 'destination-in';
      const cyT = top + ih * 0.47, ry = extend ? Math.max(cyT, t.height - cyT) / Math.max(t.width, ih) : 1;
      tg.save(); tg.translate(t.width / 2, cyT); tg.scale(1, ry);
      const r = tg.createRadialGradient(0, 0, Math.min(t.width, ih) * 0.3, 0, 0, Math.max(t.width, ih) * (extend ? 1.3 : 0.56));
      r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)');
      tg.fillStyle = r; tg.fillRect(-t.width, -t.height / ry, t.width * 2, (t.height * 2) / ry);
      tg.restore();
      // and every straight edge fades out, so no rectangle shows at any aspect ratio
      for (const [x0, y0, x1, y1] of [[0, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0]]) {
        const lg = tg.createLinearGradient(x0 * t.width, y0 * t.height, x1 * t.width, y1 * t.height);
        lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.16, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,1)');
        tg.fillStyle = lg; tg.fillRect(0, 0, t.width, t.height);
      }
    }
    g.drawImage(t, x, y, w, h + above + below);
    return c;
  }

  private drawShadows(target: HTMLCanvasElement, st: number) {
    const g = target.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, target.width, target.height);
    // continuous direction away from the lamp, so shadows swing while it moves
    const [lx, lz] = lampXZ(st);
    const ang = Math.atan2(-lz, -lx);
    const exact = Math.abs(st - Math.round(st)) < 1e-3;
    let diag = 1;
    if (exact) { const [dx, dy] = shadowDir(((Math.round(st) % 8) + 8) % 8); diag = dx !== 0 && dy !== 0 ? Math.SQRT2 : 1; }
    else { const a = Math.abs(Math.cos(ang)), b = Math.abs(Math.sin(ang)); diag = 1 / Math.max(a, b); }
    const s = this.state;
    for (let c = 0; c < 49; c++) {
      const v = s.board[c];
      if (!v || (this.anim && c === this.anim.to)) continue;
      const spr = this.sprites[Math.abs(v)];
      g.setTransform(this.unit * this.dpr, 0, 0, -SE * this.unit * this.dpr, this.cx * this.dpr, this.cy * this.dpr);
      g.translate(wx(c), wz(c));
      g.rotate(exact ? Math.atan2(shadowDir(((Math.round(st) % 8) + 8) % 8)[1], shadowDir(((Math.round(st) % 8) + 8) % 8)[0]) : ang);
      g.scale(diag / SPU, 1 / SPU);
      g.drawImage(spr, (0.3 * SPU) / diag - 0.25 * SPU, -spr.height / 2);
    }
  }

  /** Test hook (12c tool): the shadow layer's alpha (0-255) at each cell centre for a station. */
  shadowAlpha(st: number): number[] {
    const layer = document.createElement('canvas');
    layer.width = this.canvas.width; layer.height = this.canvas.height;
    this.drawShadows(layer, st);
    const g = layer.getContext('2d')!;
    const out: number[] = [];
    for (let c = 0; c < 49; c++) {
      const [x, y] = this.scr(wx(c), 0, wz(c));
      out.push(g.getImageData(Math.round(x * this.dpr), Math.round(y * this.dpr), 1, 1).data[3]);
    }
    return out;
  }

  private pieceKey(v: number) { return `piece-${Math.abs(v)}-${v > 0 ? 'light' : 'dusk'}`; }
  private sprite(name: string, x: number, y: number, z: number, alpha = 1, scale = 1) {
    const b = this.m.pieceBox;
    const [px, py] = this.scr(x, y, z);
    const w = b.w * this.unit * scale, h = b.h * this.unit * scale;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(this.img[name], px + b.x0 * this.unit * scale, py - b.y0 * this.unit * scale, w, h);
    this.ctx.globalAlpha = 1;
  }

  private ring(cell: number, color: string, width: number, inset: number, dash: number[] = []) {
    const g = this.ctx;
    const [x, y] = this.scr(wx(cell), 0, wz(cell));
    const hw = (0.5 - inset) * this.unit, hh = (0.5 - inset) * this.unit * SE;
    g.save();
    g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
    g.beginPath(); g.roundRect(x - hw, y - hh, hw * 2, hh * 2, 0.12 * this.unit); g.stroke();
    g.restore();
  }

  private draw(): number {
    const t0 = performance.now();
    const g = this.ctx;
    if (!this.table) this.table = this.drawTable();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.table, this.par.x * 0.4 * this.dpr, this.par.y * 0.4 * this.dpr);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const px = this.par.x, py = this.par.y;
    g.save(); g.translate(px * 0.4, py * 0.4);

    // lamp: warm pool on the board near it, then (after pieces) the lamp itself
    const st = this.lamp.pos;
    const [lxw, lzw] = lampXZ(st);
    const [lx, ly] = this.scr(lxw, 0.35, lzw);
    g.save();
    g.globalCompositeOperation = 'screen'; // light, never tint (D-009 item 3)
    const pool = g.createRadialGradient(lx, ly, 0, lx, ly, this.unit * 5.2);
    pool.addColorStop(0, 'rgba(255,150,96,0.34)');
    pool.addColorStop(0.35, 'rgba(255,130,80,0.14)');
    pool.addColorStop(1, 'rgba(255,120,70,0)');
    g.fillStyle = pool; g.fillRect(-this.cssW, -this.cssH, this.cssW * 3, this.cssH * 3);
    g.restore();

    g.restore(); // ends the parallax translate begun above the lamp pool

    // shadows (cached unless the lamp or a piece is moving)
    if (!this.shadowLayer) { this.shadowLayer = document.createElement('canvas'); this.shadowLayer.width = this.canvas.width; this.shadowLayer.height = this.canvas.height; }
    const key = `${st.toFixed(3)}|${this.state.board.join('')}|${this.anim ? this.anim.to : -1}`;
    if (key !== this.shadowKey) { this.drawShadows(this.shadowLayer, st); this.shadowKey = key; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.shadowLayer, px * 0.4 * this.dpr, py * 0.4 * this.dpr);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    g.save(); g.translate(px * 0.4, py * 0.4);
    // last move: a thin moon ring where it left, a persimmon ring where it landed (never a tinted fill)
    if (this.marks.last.length === 2) {
      this.ring(this.marks.last[0], 'rgba(232,235,244,0.45)', 1.5, 0.12, [3, 4]);
      this.ring(this.marks.last[1], 'rgba(255,107,61,0.75)', 1.5, 0.08);
    }
    if (this.marks.selected >= 0) this.ring(this.marks.selected, '#ff6b3d', 3, 0.05);
    const br = this.breathe < 1 ? Math.sin(Math.PI * this.breathe) : 0;
    for (const c of this.marks.targets) {
      const [x, y] = this.scr(wx(c), 0, wz(c));
      const r = (0.12 + 0.05 * br) * this.unit;
      g.fillStyle = 'rgba(232,235,244,0.92)';
      g.strokeStyle = 'rgba(20,26,51,0.55)'; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(x, y, r, r * SE, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.restore();

    // pieces, north to south
    const items: { x: number; y: number; z: number; v: number; a: number; s: number }[] = [];
    for (let c = 0; c < 49; c++) {
      const v = this.state.board[c];
      if (!v || (this.anim && c === this.anim.to)) continue;
      items.push({ x: wx(c), y: 0, z: wz(c), v, a: 1, s: 1 });
    }
    if (this.anim) {
      const p = this.anim.p;
      const x = wx(this.anim.from) + (wx(this.anim.to) - wx(this.anim.from)) * p;
      const z = wz(this.anim.from) + (wz(this.anim.to) - wz(this.anim.from)) * p;
      const lift = 0.55 * Math.max(0, Math.sin(Math.PI * Math.min(Math.max(p, 0), 1)));
      items.push({ x, y: lift, z, v: this.anim.value, a: 1, s: 1 });
    }
    for (const f of this.fades) items.push({ x: wx(f.cell), y: -0.25 * f.t, z: wz(f.cell), v: f.value, a: 1 - f.t, s: 1 - 0.2 * f.t });
    items.sort((a, b) => b.z - a.z);
    for (const it of items) {
      const k = 0.4 + (0.6 * (1 + VIS_H[Math.abs(it.v)])) / 2.25; // taller pieces move more
      g.save(); g.translate(px * k, py * k);
      this.sprite(`contact-${Math.abs(it.v)}`, it.x, 0, it.z, it.a * Math.max(0, 1 - it.y * 1.4));
      this.sprite(this.pieceKey(it.v), it.x, Math.max(0, it.y), it.z, it.a, it.s);
      // warm rim on the side facing the lamp
      const [sx, sy] = this.scr(it.x, Math.max(0, it.y) + VIS_H[Math.abs(it.v)] * 0.5, it.z);
      const d = Math.hypot(lxw - it.x, lzw - it.z);
      const warm = Math.max(0, 1 - d / 6) * 0.55 * it.a;
      if (warm > 0.02) {
        g.save(); g.globalCompositeOperation = 'screen';
        const dx = (lx - sx), dy = (ly - sy), dl = Math.hypot(dx, dy) || 1;
        const ox = sx + (dx / dl) * 0.22 * this.unit, oy = sy + (dy / dl) * 0.22 * this.unit;
        const rg = g.createRadialGradient(ox, oy, 0, ox, oy, 0.42 * this.unit);
        rg.addColorStop(0, `rgba(255,150,100,${warm})`); rg.addColorStop(1, 'rgba(255,150,100,0)');
        g.fillStyle = rg; g.fillRect(ox - this.unit, oy - this.unit, this.unit * 2, this.unit * 2);
        g.restore();
      }
      g.restore();
    }

    // the lamp itself: bright core, light halo (screen), on top of everything
    g.save(); g.translate(px * 0.55, py * 0.55);
    g.globalCompositeOperation = 'screen';
    const halo = g.createRadialGradient(lx, ly, 0, lx, ly, this.unit * 1.25);
    halo.addColorStop(0, 'rgba(255,214,186,0.95)');
    halo.addColorStop(0.25, 'rgba(255,168,131,0.55)');
    halo.addColorStop(0.6, 'rgba(255,140,100,0.16)');
    halo.addColorStop(1, 'rgba(255,140,100,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(lx, ly, this.unit * 1.25, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ff6b3d'; g.beginPath(); g.arc(lx, ly, this.unit * 0.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe3d3'; g.beginPath(); g.arc(lx - this.unit * 0.06, ly - this.unit * 0.06, this.unit * 0.075, 0, Math.PI * 2); g.fill();
    g.restore();

    // keyboard focus, drawn last so it is never hidden
    if (this.marks.focus >= 0) {
      g.save(); g.translate(px * 0.4, py * 0.4);
      this.ring(this.marks.focus, '#141a33', 5, 0.02);
      this.ring(this.marks.focus, '#ff6b3d', 2.5, 0.02);
      g.restore();
    }
    return performance.now() - t0;
  }

  private step(t: number) {
    this.raf = 0;
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60;
    const prev = this.last;
    this.last = t;
    let moving = false;
    // parallax
    if (Math.abs(this.par.tx - this.par.x) > 0.05 || Math.abs(this.par.ty - this.par.y) > 0.05) {
      this.par.x += (this.par.tx - this.par.x) * Math.min(1, dt * 8);
      this.par.y += (this.par.ty - this.par.y) * Math.min(1, dt * 8);
      moving = true;
    }
    // lamp spring (about 450 ms to settle)
    const L = this.lamp;
    if (Math.abs(L.target - L.pos) > 1e-3 || Math.abs(L.v) > 1e-3) {
      if (this.reduced()) { L.pos = L.target; L.v = 0; }
      else {
        const a = -120 * (L.pos - L.target) - 20 * L.v;
        L.v += a * dt; L.pos += L.v * dt;
        if (Math.abs(L.target - L.pos) < 1e-3 && Math.abs(L.v) < 1e-2) { L.pos = L.target; L.v = 0; }
      }
      moving = true;
    }
    if (this.anim) {
      const a = -170 * (this.anim.p - 1) - 17 * this.anim.v;
      this.anim.v += a * dt; this.anim.p += this.anim.v * dt;
      if (Math.abs(this.anim.p - 1) < 0.002 && Math.abs(this.anim.v) < 0.02) { const d = this.anim.done; this.anim = null; d(); }
      moving = true;
    }
    for (const f of this.fades) f.t = Math.min(1, f.t + dt / 0.22);
    if (this.fades.length) { moving = true; this.fades = this.fades.filter((f) => f.t < 1); }
    if (this.breathe < 1) { this.breathe = Math.min(1, this.breathe + dt / 0.6); moving = true; }
    if (this.dirty || moving) {
      const work = this.draw();
      if (this.frames && prev) this.frames.push({ dt: t - prev, work });
      this.onFrame?.();
    }
    this.dirty = false;
    if (moving) this.raf = requestAnimationFrame((tt) => this.step(tt));
    else this.last = 0;
  }
}
