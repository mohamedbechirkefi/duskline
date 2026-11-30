// Bake the placeholder 2.5D art set (P1). Usage:
//   node tools/bake/bake.ts                 bake the set into public/art/
//   node tools/bake/bake.ts --test-spire    512x512 Spire test render into runs/
//   options: --spp N  --out DIR  --workers N  --materials placeholder|p2|p4
//            --table ash|felt (board image includes the table, TABLE_BOX)  --only board
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { renderRows, toRGBA8, ELEV, type Job } from './tracer.ts';
import { encodePNG } from './png.ts';

interface Out { name: string; job: Job; exposure: number }

function arg(name: string, def: string): string {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
}

async function render(job: Job, nw: number): Promise<Float32Array> {
  const all = new Float32Array(job.width * job.height * 4);
  const parts = Array.from({ length: nw }, (_, w) => {
    const rows: number[] = [];
    for (let j = w; j < job.height; j += nw) rows.push(j);
    return rows;
  });
  await Promise.all(parts.map((rows) => new Promise<void>((res, rej) => {
    const wk = new Worker(new URL(import.meta.url), { workerData: { job, rows } });
    wk.on('message', (buf: Float32Array) => {
      rows.forEach((j, ri) => all.set(buf.subarray(ri * job.width * 4, (ri + 1) * job.width * 4), j * job.width * 4));
      res();
    });
    wk.on('error', rej);
  })));
  return all;
}

// Sprite boxes in screen units (see tracer.ts project()): piece base centre at (0, 0).
export const PIECE_BOX = { x0: -0.65, y0: 0.95, w: 1.3, h: 1.5 };
export const BOARD_BOX = { x0: -4.0, y0: 3.05, w: 8.0, h: 6.2 };
/** Board plus table surface (P4): wider and taller so the grain reaches the page edges. */
export const TABLE_BOX = { x0: -6.0, y0: 4.25, w: 12.0, h: 8.6 };

async function main() {
  const nw = Number(arg('--workers', String(cpus().length)));
  const spp = Number(arg('--spp', '96'));
  const materials = arg('--materials', 'placeholder') as 'placeholder' | 'p2' | 'p4';
  const table = arg('--table', '') as '' | 'ash' | 'felt';
  const only = arg('--only', '');
  const t0 = Date.now();
  if (process.argv.includes('--test-spire')) {
    const job: Job = { scene: 'piece', mode: 'color', piece: 3, side: 1, width: 512, height: 512,
      ppu: 512 / 1.3, x0: -0.65, y0: 0.95, spp, seed: 7 };
    const lin = await render(job, nw);
    const png = encodePNG(toRGBA8(lin, job.width, 1.0, false, job.seed), job.width, job.height);
    const out = arg('--out', 'runs');
    mkdirSync(out, { recursive: true });
    writeFileSync(`${out}/p1-test-spire.png`, png);
    console.log(JSON.stringify({ file: `${out}/p1-test-spire.png`, spp, workers: nw, seconds: (Date.now() - t0) / 1000, bytes: png.length }));
    return;
  }
  const out = arg('--out', 'public/art');
  mkdirSync(out, { recursive: true });
  const outs: Out[] = [];
  for (const scale of [1, 2]) {
    const ppu = 64 * scale;
    const b = table ? TABLE_BOX : BOARD_BOX;
    outs.push({ name: `board@${scale}x`, exposure: 1.0, job: { scene: 'board', mode: 'color', piece: 0, side: 1,
      width: Math.round(b.w * ppu), height: Math.round(b.h * ppu), ppu, x0: b.x0, y0: b.y0, spp, seed: 11, materials, table: table || undefined } });
    if (only === 'board') continue;
    const p = PIECE_BOX;
    for (const piece of [1, 2, 3]) {
      for (const side of [1, -1] as const) {
        outs.push({ name: `piece-${piece}-${side === 1 ? 'light' : 'dusk'}@${scale}x`, exposure: 1.0, job: { scene: 'piece', mode: 'color', piece, side,
          width: Math.round(p.w * ppu), height: Math.round(p.h * ppu), ppu, x0: p.x0, y0: p.y0, spp, seed: 100 + piece * 2 + (side === 1 ? 0 : 1), materials } });
      }
      outs.push({ name: `contact-${piece}@${scale}x`, exposure: 1.0, job: { scene: 'piece', mode: 'contact', piece, side: 1,
        width: Math.round(p.w * ppu), height: Math.round(p.h * ppu), ppu, x0: p.x0, y0: p.y0, spp: spp * 4, seed: 200 + piece, materials } });
    }
  }
  const files: Record<string, { bytes: number; sha256: string; width: number; height: number }> = {};
  let total = 0;
  for (const o of outs) {
    const lin = await render(o.job, nw);
    const png = encodePNG(toRGBA8(lin, o.job.width, o.exposure, o.job.mode === 'contact', o.job.seed), o.job.width, o.job.height);
    writeFileSync(`${out}/${o.name}.png`, png);
    files[`${o.name}.png`] = { bytes: png.length, sha256: createHash('sha256').update(png).digest('hex'), width: o.job.width, height: o.job.height };
    total += png.length;
  }
  const manifest = {
    elevationDeg: (ELEV * 180) / Math.PI,
    unitPx1x: 64,
    pieceBox: PIECE_BOX,
    boardBox: table ? TABLE_BOX : BOARD_BOX,
    table: table || null,
    spp,
    materials,
    files,
    totalBytes: total,
  };
  writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify({ images: outs.length, totalBytes: total, seconds: (Date.now() - t0) / 1000, workers: nw, spp }));
}

if (!isMainThread) {
  const { job, rows } = workerData as { job: Job; rows: number[] };
  const buf = renderRows(job, rows);
  parentPort!.postMessage(buf, [buf.buffer as ArrayBuffer]);
} else {
  await main();
}
