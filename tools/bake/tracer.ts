// Small offline path tracer for the baked 2.5D art (P1, D-008).
// SDF ray marching over rounded primitives; one soft area key light, a sky, one diffuse
// bounce, GGX specular. Every pixel has its own seeded RNG, so the output is identical
// whatever the number of workers. No third-party code.

export type SceneKind = 'piece' | 'board';
export type Mode = 'color' | 'contact';

export interface Job {
  scene: SceneKind;
  mode: Mode;
  piece: number; // 1 Stone, 2 Pillar, 3 Spire
  side: 1 | -1; // 1 Light, -1 Dusk
  width: number;
  height: number;
  ppu: number; // pixels per world unit (one board cell = 1 unit)
  x0: number; // screen-space coordinate (world units) of the left edge
  y0: number; // screen-space coordinate of the top edge
  spp: number;
  seed: number;
  materials?: 'placeholder' | 'p2' | 'p4';
  /** Board scene only: render the table surface into the image (P4, D-009 item 1). */
  table?: 'ash' | 'felt';
}

// Camera: orthographic, looking north and down at ELEV degrees (south edge nearest).
export const ELEV = (50 * Math.PI) / 180;
const SE = Math.sin(ELEV), CE = Math.cos(ELEV);
// forward f = (0, -SE, CE); right r = (1, 0, 0); up u = (0, CE, SE)
/** Screen coordinates (world units, y up) of a world point. */
export function project(x: number, y: number, z: number): [number, number] {
  return [x, y * CE + z * SE];
}

// ---------- materials ----------
// Placeholder materials only: final palette and materials are P2 decisions.
const M_GROUND = 0, M_LIGHT = 1, M_DUSK = 2, M_TILE_A = 3, M_TILE_B = 4, M_FRAME = 5, M_TABLE = 6;
const ALB = [
  [0.45, 0.43, 0.40],
  [0.80, 0.75, 0.66],
  [0.075, 0.08, 0.10],
  [0.58, 0.55, 0.50],
  [0.50, 0.475, 0.43],
  [0.20, 0.18, 0.165],
  [0.30, 0.28, 0.26],
];
const ROUGH = [0.9, 0.28, 0.32, 0.55, 0.55, 0.45, 0.9];

// ---------- procedural albedo (P4): value noise, deterministic, no textures ----------
function h2(i: number, j: number, k: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, k: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi, k), b = h2(xi + 1, yi, k), c = h2(xi, yi + 1, k), d = h2(xi + 1, yi + 1, k);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x: number, y: number, oct: number, k: number): number {
  let v = 0, amp = 0.5, f = 1;
  for (let o = 0; o < oct; o++) { v += amp * vnoise(x * f, y * f, k + o); f *= 2.03; amp *= 0.5; }
  return v;
}
const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
let tableKind: 'ash' | 'felt' | undefined;
const ALBX = [0, 0, 0];
/** Albedo at a surface point: the material's constant, or the table's grain. */
function albedoAt(mat: number, px: number, pz: number): number[] {
  if (mat !== M_TABLE || !tableKind) return ALB[mat];
  if (tableKind === 'ash') {
    // Limed ash planks running east-west, 1.7 units wide: open grain, darker latewood
    // bands, pores filled with white liming wax, a fine dark seam between planks.
    const W = 1.7;
    const plank = Math.floor(pz / W);
    const v = pz / W - plank;
    const tone = 0.93 + 0.14 * h2(plank, 7, 3);
    // cathedral figure: rings arch along the plank, warped at two scales
    const warp = fbm(px * 0.16 + plank * 13.1, pz * 0.7, 4, 11) * 4.5 + 0.9 * Math.sin(px * 0.33 + plank * 2.1);
    const ring = pz * 2.4 + warp + plank * 3.7;
    const t = ring - Math.floor(ring);
    const late = smooth(0.55, 0.88, t) * (1 - smooth(0.9, 1.0, t));
    const fine = fbm(px * 0.9, pz * 18, 3, 23);
    const pore = smooth(0.62, 0.78, vnoise(px * 2.2 + plank * 5, pz * 95, 31)) * (0.4 + 0.6 * late);
    const seam = 1 - 0.55 * (1 - smooth(0.0, 0.012, v)) - 0.35 * smooth(0.988, 1.0, v);
    const base = [0.36, 0.33, 0.285], dark = [0.215, 0.19, 0.158], lime = [0.56, 0.55, 0.525];
    for (let k = 0; k < 3; k++) {
      let a = base[k] + (dark[k] - base[k]) * (late * 0.9 + (fine - 0.5) * 0.18);
      a = a * tone;
      a = a + (lime[k] - a) * pore * 0.55;
      ALBX[k] = a * seam;
    }
    return ALBX;
  }
  // Charcoal wool felt: short fibres in every direction, a faint mottle, no pattern.
  const fib = fbm(px * 22, pz * 22, 3, 41) * 0.5 + vnoise(px * 70, pz * 14, 43) * 0.25 + vnoise(px * 14, pz * 70, 47) * 0.25;
  const mott = fbm(px * 1.1, pz * 1.1, 4, 53);
  const base = [0.11, 0.108, 0.098];
  for (let k = 0; k < 3; k++) ALBX[k] = base[k] * (0.62 + 0.76 * fib) * (0.72 + 0.56 * mott);
  return ALBX;
}

// ---------- SDF ----------
let hitMat = 0;
let sceneKind: SceneKind = 'piece';
let pieceKind = 3;
let pieceSide: 1 | -1 = 1;
let withOccluders = true;

function sdRoundCyl(px: number, py: number, pz: number, r: number, y0: number, y1: number, rr: number): number {
  const h = (y1 - y0) / 2;
  const qy = Math.abs(py - (y0 + h)) - h + rr;
  const qx = Math.sqrt(px * px + pz * pz) - r + rr;
  const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0;
  return Math.min(Math.max(qx, qy), 0) + Math.sqrt(ox * ox + oy * oy) - rr;
}

// Rounded cone frustum between y0 (radius r0) and y1 (radius r1), Inigo Quilez's capped cone.
function sdCone(px: number, py: number, pz: number, y0: number, r0: number, y1: number, r1: number, rr: number): number {
  const h = (y1 - y0) / 2;
  const qx = Math.sqrt(px * px + pz * pz);
  const qy = py - (y0 + h);
  const ra = r0 - rr, rb = r1 - rr, hh = h - rr;
  const k1x = rb, k1y = hh;
  const k2x = rb - ra, k2y = 2 * hh;
  const cax = qx - Math.min(qx, qy < 0 ? ra : rb);
  const cay = Math.abs(qy) - hh;
  let t = ((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cbx = qx - k1x + k2x * t;
  const cby = qy - k1y + k2y * t;
  const s = cbx < 0 && cay < 0 ? -1 : 1;
  return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby)) - rr;
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function sdRoundBox(px: number, py: number, pz: number, bx: number, by: number, bz: number, r: number): number {
  const qx = Math.abs(px) - bx + r, qy = Math.abs(py) - by + r, qz = Math.abs(pz) - bz + r;
  const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0;
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - r;
}

let detailed = false;
/** Final piece shapes (P4): the same silhouettes, with carved detail. */
function sdPieceFinal(px: number, py: number, pz: number, kind: number): number {
  if (kind === 1) {
    // Stone: a fuller dome with an engraved ring on its crown.
    const body = sdRoundCyl(px, py, pz, 0.35, 0, 0.31, 0.14);
    const ring = Math.hypot(Math.hypot(px, pz) - 0.16, py - 0.315) - 0.016;
    return Math.max(body, -ring);
  }
  if (kind === 2) {
    // Pillar: foot, column with a cut band, and a capital.
    const foot = sdRoundCyl(px, py, pz, 0.36, 0, 0.13, 0.05);
    const col = sdRoundCyl(px, py, pz, 0.245, 0.05, 0.66, 0.05);
    const cap = sdRoundCyl(px, py, pz, 0.3, 0.6, 0.75, 0.05);
    const band = Math.hypot(Math.hypot(px, pz) - 0.255, py - 0.36) - 0.022;
    return Math.max(smin(smin(foot, col, 0.07), cap, 0.04), -band);
  }
  // Spire: foot, cone, a collar a third of the way up, and a round finial.
  const foot = sdRoundCyl(px, py, pz, 0.36, 0, 0.14, 0.05);
  const cone = sdCone(px, py, pz, 0.08, 0.27, 1.15, 0.05, 0.03);
  const collar = sdRoundCyl(px, py, pz, 0.235, 0.4, 0.47, 0.03);
  const fin = Math.hypot(px, py - 1.18, pz) - 0.075;
  return smin(smin(smin(foot, cone, 0.1), collar, 0.03), fin, 0.04);
}

/** Placeholder piece shapes; heights 1, 2, 3 in the rules. */
function sdPiece(px: number, py: number, pz: number, kind: number): number {
  if (detailed) return sdPieceFinal(px, py, pz, kind);
  if (kind === 1) {
    // Stone: a low domed disc.
    return sdRoundCyl(px, py, pz, 0.34, 0, 0.3, 0.11);
  }
  if (kind === 2) {
    // Pillar: a column on a foot ring.
    const foot = sdRoundCyl(px, py, pz, 0.35, 0, 0.13, 0.05);
    const col = sdRoundCyl(px, py, pz, 0.26, 0.05, 0.74, 0.07);
    return smin(foot, col, 0.08);
  }
  // Spire: a foot ring and a tall cone.
  const foot = sdRoundCyl(px, py, pz, 0.35, 0, 0.14, 0.05);
  const cone = sdCone(px, py, pz, 0.08, 0.27, 1.22, 0.035, 0.03);
  return smin(foot, cone, 0.1);
}

const HALF = 3.5; // board half-size in cells

function map(px: number, py: number, pz: number): number {
  if (sceneKind === 'piece') {
    // Ground plane at y = 0, piece standing on it.
    let d = py;
    hitMat = M_GROUND;
    if (withOccluders) {
      const dp = sdPiece(px, py, pz, pieceKind);
      if (dp < d) { d = dp; hitMat = pieceSide === 1 ? M_LIGHT : M_DUSK; }
    }
    return d;
  }
  // Board: table at y = -0.32, frame, 7x7 tiles with tops at y = 0.
  let d = py + 0.32;
  hitMat = M_TABLE;
  const df = sdRoundBox(px, py + 0.2, pz, HALF + 0.28, 0.12, HALF + 0.28, 0.08);
  if (df < d) { d = df; hitMat = M_FRAME; }
  // tiles: repeat in the 7x7 domain
  const cx = Math.min(Math.max(Math.round(px), -3), 3);
  const cz = Math.min(Math.max(Math.round(pz), -3), 3);
  const dt = sdRoundBox(px - cx, py + 0.09, pz - cz, 0.465, 0.09, 0.465, 0.045);
  if (dt < d) { d = dt; hitMat = ((cx + cz) & 1) === 0 ? M_TILE_A : M_TILE_B; }
  return d;
}

function march(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmax: number): number {
  let t = 0;
  for (let i = 0; i < 160; i++) {
    const d = map(ox + dx * t, oy + dy * t, oz + dz * t);
    if (d < 0.0004 * (1 + t)) return t;
    t += d;
    if (t > tmax) return -1;
  }
  return -1;
}

/** Shadow test: 1 if the segment is clear. */
function clear(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, tmax: number): number {
  let t = 0.004;
  for (let i = 0; i < 96; i++) {
    const d = map(ox + dx * t, oy + dy * t, oz + dz * t);
    if (d < 0.0005) return 0;
    t += d;
    if (t > tmax) return 1;
  }
  return 1;
}

const N = [0, 0, 0];
function normal(px: number, py: number, pz: number): void {
  const e = 0.0007;
  const a = map(px + e, py - e, pz - e);
  const b = map(px - e, py - e, pz + e);
  const c = map(px - e, py + e, pz - e);
  const d = map(px + e, py + e, pz + e);
  let nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d;
  const l = Math.hypot(nx, ny, nz) || 1;
  N[0] = nx / l; N[1] = ny / l; N[2] = nz / l;
}

// ---------- lighting ----------
// Key: a disc light above the board, a little toward the viewer (south), facing down.
const LX = -3.6, LY = 7.5, LZ = -3.2, LR = 1.6;
const LRAD = [21.0, 19.6, 17.6];
const SKY_UP = [0.17, 0.19, 0.23], SKY_HORIZON = [0.12, 0.11, 0.10];

// Material sets. 'p2' is the design-plan proposal (docs/design.md): bone porcelain, indigo
// glaze, honed limestone, ink lacquer frame, under a cool key (the warm lamp is runtime).
const SETS = {
  placeholder: {
    alb: ALB.map((a) => a.slice()), rough: ROUGH.slice(), key: [21.0, 19.6, 17.6],
    up: [0.17, 0.19, 0.23], hor: [0.12, 0.11, 0.10],
  },
  p2: {
    alb: [[0.10, 0.10, 0.12], [0.77, 0.77, 0.76], [0.026, 0.027, 0.062], [0.67, 0.61, 0.52], [0.585, 0.535, 0.46], [0.020, 0.021, 0.042], [0.05, 0.05, 0.08]],
    rough: [0.9, 0.32, 0.2, 0.62, 0.62, 0.24, 0.9], key: [21.5, 19.6, 16.8],
    up: [0.10, 0.12, 0.19], hor: [0.07, 0.07, 0.09],
  },
  // P4: the approved plan with the owner's push (D-009): glossier porcelain and glaze for
  // a visible highlight, a brighter key so shadows read deeper against lit faces.
  p4: {
    alb: [[0.10, 0.10, 0.12], [0.78, 0.78, 0.77], [0.026, 0.027, 0.062], [0.67, 0.61, 0.52], [0.585, 0.535, 0.46], [0.020, 0.021, 0.042], [0.5, 0.5, 0.5]],
    rough: [0.9, 0.13, 0.13, 0.62, 0.62, 0.22, 0.6], key: [23.5, 21.4, 18.4],
    up: [0.09, 0.11, 0.17], hor: [0.06, 0.06, 0.08],
  },
};
function useMaterials(name: 'placeholder' | 'p2' | 'p4') {
  const m = SETS[name];
  for (let i = 0; i < ALB.length; i++) { ALB[i] = m.alb[i].slice(); ROUGH[i] = m.rough[i]; }
  for (let k = 0; k < 3; k++) { LRAD[k] = m.key[k]; SKY_UP[k] = m.up[k]; SKY_HORIZON[k] = m.hor[k]; }
}
const CLAMP = 3.0; // per-sample radiance clamp against fireflies

function sky(dy: number, out: number[]): void {
  const t = Math.max(0, dy);
  for (let k = 0; k < 3; k++) out[k] = SKY_HORIZON[k] + (SKY_UP[k] - SKY_HORIZON[k]) * t;
}

function ggxD(nh: number, a: number): number {
  const a2 = a * a;
  const d = nh * nh * (a2 - 1) + 1;
  return a2 / (Math.PI * d * d);
}
function smithG(nv: number, nl: number, a: number): number {
  const k = (a * a) / 2;
  return (nv / (nv * (1 - k) + k)) * (nl / (nl * (1 - k) + k));
}

const DIR = [0, 0, 0];
/** Direct light from the key at a surface point; adds to out (outgoing radiance toward v). */
function keyLight(px: number, py: number, pz: number, nx: number, ny: number, nz: number,
  vx: number, vy: number, vz: number, mat: number, rand: () => number, out: number[], occl: boolean): number {
  // uniform point on the disc
  const r = LR * Math.sqrt(rand()), th = 2 * Math.PI * rand();
  const qx = LX + r * Math.cos(th), qy = LY, qz = LZ + r * Math.sin(th);
  let lx = qx - px, ly = qy - py, lz = qz - pz;
  const dist2 = lx * lx + ly * ly + lz * lz, dist = Math.sqrt(dist2);
  lx /= dist; ly /= dist; lz /= dist;
  const nl = nx * lx + ny * ly + nz * lz;
  const cl = ly; // light faces down
  if (nl <= 0 || cl <= 0) return 0;
  const vis = occl ? clear(px + nx * 0.002, py + ny * 0.002, pz + nz * 0.002, lx, ly, lz, dist) : 1;
  if (vis === 0) return 0;
  let geo = (nl * cl * Math.PI * LR * LR) / dist2;
  // The key is a shaded lamp over the board: a pool of light that falls off across the
  // table, so the surface sinks into the night at the image edges (P4).
  if (tableKind) { const rr = Math.hypot(px, pz * 1.15); geo *= 1 - 0.93 * smooth(4.2, 8.0, rr); }
  const alb = albedoAt(mat, px, pz), a = ROUGH[mat] * ROUGH[mat];
  let hx = lx + vx, hy = ly + vy, hz = lz + vz;
  const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
  const nh = Math.max(0, nx * hx + ny * hy + nz * hz);
  const nv = Math.max(1e-4, nx * vx + ny * vy + nz * vz);
  const vh = Math.max(0, vx * hx + vy * hy + vz * hz);
  const F = 0.04 + 0.96 * Math.pow(1 - vh, 5);
  const spec = (ggxD(nh, Math.max(a, 0.002)) * smithG(nv, nl, a) * F) / (4 * nv * nl);
  for (let k = 0; k < 3; k++) out[k] += LRAD[k] * geo * ((alb[k] * (1 - F)) / Math.PI + spec);
  return geo;
}

function cosineDir(nx: number, ny: number, nz: number, rand: () => number): void {
  const u1 = rand(), u2 = rand();
  const r = Math.sqrt(u1), phi = 2 * Math.PI * u2;
  const x = r * Math.cos(phi), y = r * Math.sin(phi), z = Math.sqrt(1 - u1);
  // orthonormal basis around n (Duff et al.)
  const s = nz >= 0 ? 1 : -1;
  const a = -1 / (s + nz), b = nx * ny * a;
  const tx = 1 + s * nx * nx * a, ty = s * b, tz = -s * nx;
  const bx = b, by = s + ny * ny * a, bz = -ny;
  DIR[0] = x * tx + y * bx + z * nx;
  DIR[1] = x * ty + y * by + z * ny;
  DIR[2] = x * tz + y * bz + z * nz;
}

// ---------- render ----------
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FX = 0, FY = -SE, FZ = CE; // forward
const UX = 0, UY = CE, UZ = SE; // up

/**
 * Render rows [rows] of a job. Returns linear RGB plus alpha per pixel (Float32, 4 per px).
 * color mode: alpha = coverage of the subject (piece, or board and frame).
 * contact mode: rgb = 0, alpha = darkening of the ground by the piece.
 */
export function renderRows(job: Job, rows: number[]): Float32Array {
  sceneKind = job.scene; pieceKind = job.piece; pieceSide = job.side;
  useMaterials(job.materials ?? 'placeholder');
  tableKind = job.table;
  detailed = job.materials === 'p4';
  if (job.table === 'felt') ROUGH[M_TABLE] = 1.0;
  else if (job.table === 'ash') ROUGH[M_TABLE] = 0.55;
  const out = new Float32Array(rows.length * job.width * 4);
  const col = [0, 0, 0], bounce = [0, 0, 0], skyc = [0, 0, 0];
  const vx = -FX, vy = -FY, vz = -FZ;
  for (let ri = 0; ri < rows.length; ri++) {
    const j = rows[ri];
    for (let i = 0; i < job.width; i++) {
      const rand = mulberry32((job.seed * 0x9e3779b1) ^ Math.imul(j * job.width + i + 1, 0x85ebca6b));
      let cr = 0, cg = 0, cb = 0, cov = 0, eWith = 0, eWithout = 0;
      for (let s = 0; s < job.spp; s++) {
        const sx = job.x0 + (i + rand()) / job.ppu;
        const sy = job.y0 - (j + rand()) / job.ppu;
        const ox = sx + UX * sy - FX * 30, oy = UY * sy - FY * 30, oz = UZ * sy - FZ * 30;
        if (job.mode === 'contact') {
          // ground hit, ignoring the piece for the primary ray
          const t = -oy / FY;
          const px = ox + FX * t, pz = oz + FZ * t;
          // ambient occlusion only: the lamp's cast shadow is drawn at runtime
          // fade to zero before the sprite edge so no box outline shows on the board
          const rr = Math.hypot(px, pz);
          const [f0, f1] = detailed ? [0.36, 0.63] : [0.42, 0.6]; // P4: a wider, softer skirt
          const fw = f1 - f0;
          const f = rr < f0 ? 1 : rr > f1 ? 0 : 1 - ((rr - f0) / fw) ** 2 * (3 - 2 * ((rr - f0) / fw));
          cosineDir(0, 1, 0, rand);
          eWith += 1 - f * (1 - clear(px, 0.002, pz, DIR[0], DIR[1], DIR[2], 6));
          eWithout += 1;
          continue;
        }
        withOccluders = true;
        const t = march(ox, oy, oz, FX, FY, FZ, 60);
        if (t < 0) continue;
        const px = ox + FX * t, py = oy + FY * t, pz = oz + FZ * t;
        const mat = hitMat;
        if (mat === M_GROUND || (mat === M_TABLE && !tableKind)) continue; // not part of the sprite
        normal(px, py, pz);
        const nx = N[0], ny = N[1], nz = N[2];
        col[0] = col[1] = col[2] = 0;
        keyLight(px, py, pz, nx, ny, nz, vx, vy, vz, mat, rand, col, true);
        const alb = albedoAt(mat, px, pz).slice();
        // sky and one diffuse bounce, cosine-sampled
        cosineDir(nx, ny, nz, rand);
        const dx = DIR[0], dy = DIR[1], dz = DIR[2];
        const bx0 = px + nx * 0.002, by0 = py + ny * 0.002, bz0 = pz + nz * 0.002;
        const t2 = march(bx0, by0, bz0, dx, dy, dz, 12);
        if (t2 < 0) {
          sky(dy, skyc);
          for (let k = 0; k < 3; k++) col[k] += alb[k] * skyc[k];
        } else {
          const qx = bx0 + dx * t2, qy = by0 + dy * t2, qz = bz0 + dz * t2;
          const m2 = hitMat;
          normal(qx, qy, qz);
          const n2x = N[0], n2y = N[1], n2z = N[2];
          bounce[0] = bounce[1] = bounce[2] = 0;
          keyLight(qx, qy, qz, n2x, n2y, n2z, -dx, -dy, -dz, m2, rand, bounce, true);
          const a2 = albedoAt(m2, qx, qz);
          sky(1, skyc);
          for (let k = 0; k < 3; k++) col[k] += alb[k] * (bounce[k] + a2[k] * skyc[k] * 0.5);
        }
        // glossy sky reflection
        const vn = vx * nx + vy * ny + vz * nz;
        const rx = 2 * vn * nx - vx, ry = 2 * vn * ny - vy, rz = 2 * vn * nz - vz;
        const F = 0.04 + 0.96 * Math.pow(1 - Math.max(0, vn), 5);
        const gloss = 1 - ROUGH[mat];
        if (ry > -0.2) {
          const vis = clear(bx0, by0, bz0, rx, ry, rz, 8);
          sky(ry, skyc);
          for (let k = 0; k < 3; k++) col[k] += F * gloss * skyc[k] * (0.25 + 0.75 * vis) * 1.6;
        }
        for (let k = 0; k < 3; k++) if (col[k] > CLAMP) col[k] = CLAMP;
        cr += col[0]; cg += col[1]; cb += col[2]; cov++;
      }
      const o = (ri * job.width + i) * 4;
      if (job.mode === 'contact') {
        let a = eWithout > 0 ? 1 - eWith / eWithout : 0;
        if (detailed) a = Math.min(1, 1.45 * Math.pow(Math.max(0, a), 0.8)); // P4: deeper
        out[o + 3] = a < 0 ? 0 : a > 1 ? 1 : a;
      } else if (cov > 0) {
        out[o] = cr / cov; out[o + 1] = cg / cov; out[o + 2] = cb / cov; out[o + 3] = cov / job.spp;
      }
    }
  }
  return out;
}

// ---------- tone mapping ----------
function aces(x: number): number {
  const v = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function srgb(x: number): number {
  return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

/** Linear float RGBA to 8-bit RGBA with filmic curve and deterministic dither. */
export function toRGBA8(lin: Float32Array, width: number, exposure: number, contact: boolean, seed: number): Uint8Array {
  const px = lin.length / 4;
  const out = new Uint8Array(lin.length);
  const rand = mulberry32(seed ^ 0x51f15e);
  for (let p = 0; p < px; p++) {
    const d = rand() - 0.5;
    const a = lin[p * 4 + 3];
    if (contact) {
      out[p * 4 + 3] = Math.max(0, Math.min(255, Math.round(a * 255 + d)));
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const v = srgb(aces(lin[p * 4 + k] * exposure)) * 255 + d;
      out[p * 4 + k] = Math.max(0, Math.min(255, Math.round(v)));
    }
    out[p * 4 + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
  }
  void width;
  return out;
}
