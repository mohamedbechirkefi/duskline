// P7 task 2: does the landing page load the AI search module?
// Follows the static imports from the landing entry script in dist/site/index.html and
// looks in every chunk it reaches for the Zobrist seed of src/engine/ai.ts
// (mulberry32(0x5eed), which the minifier writes as 24301). Minified identifiers cannot be
// grepped; this literal survives minification.
// Usage: npm run build:site && node tools/quality/landing-graph.ts
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ROOT = 'dist/site';
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const entries = [...html.matchAll(/<script[^>]*src="\.\/([^"]+\.js)"/g)].map((m) => m[1]);
const seen = new Set<string>();
const queue = [...entries];
let bytes = 0;
const hits: string[] = [];
while (queue.length) {
  const f = queue.shift()!;
  if (seen.has(f)) continue;
  seen.add(f);
  const src = readFileSync(join(ROOT, f), 'utf8');
  bytes += Buffer.byteLength(src);
  if (/\b24301\b/.test(src)) hits.push(f);
  for (const m of src.matchAll(/(?:import|from)\s*["']\.\/([^"']+\.js)["']/g)) queue.push(join(dirname(f), m[1]));
}
console.log(`landing static graph: ${[...seen].join(', ')} (${bytes} B uncompressed)`);
console.log(hits.length ? `LANDING-GRAPH FAIL: search module seed in ${hits.join(', ')}` : 'LANDING-GRAPH PASS: no search module in the landing graph');
process.exit(hits.length ? 1 : 0);
