// P7 task 3: check Lighthouse runs against charter line 12a and 12b, using the protocol
// fixed in .mandatum/phases/P7-quality-pass.md task 1. Prints one line per bar and run.
// Usage: node tools/quality/lh-check.ts runs/p7-lighthouse-landing-1.json ... [--total]
//   --total also applies the 1.5 MB total-first-load bar (the play page).
import { readFileSync } from 'node:fs';

type Req = { url: string; networkRequestTime: number; transferSize: number };
const argv = process.argv.slice(2);
const total = argv.includes('--total');
const files = argv.filter((a) => !a.startsWith('--'));
let fail = 0;
const FIRST_VIEW = /^(manifest\.json|board@[12]x\.\w+|(piece-[123]-(light|dusk)|contact-[123])@[12]x\.\w+)$/;
const line = (ok: boolean, s: string) => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${s}`); };

for (const f of files) {
  const r = JSON.parse(readFileSync(f, 'utf8'));
  const score = (k: string) => Math.round(r.categories[k].score * 100);
  const reqs: Req[] = r.audits['network-requests'].details.items;
  // Critical path (protocol, P7 task 1): every byte the Lighthouse run transferred. This is an
  // upper bound with no clock in it: on both pages every baked image is drawn in the first
  // view (src/ui/art.ts loads exactly the ten below), so nothing is deferred to subtract.
  const all = reqs.reduce((s, q) => s + (q.transferSize || 0), 0);
  // 12a lazy clause: a baked image is any request under the art base; each must be one of the
  // ten first-view images. Any other baked image would have to load after LCP: fail.
  const art = reqs.filter((q) => /\/art[^/]*\//.test(new URL(q.url).pathname));
  const odd = art.filter((q) => !FIRST_VIEW.test(new URL(q.url).pathname.split('/').pop()!));
  line(score('performance') >= 90, `${f} performance ${score('performance')} (bar 90)`);
  line(score('accessibility') >= 95, `${f} accessibility ${score('accessibility')} (bar 95)`);
  line(score('best-practices') >= 95, `${f} best-practices ${score('best-practices')} (bar 95)`);
  line(all <= 300_000, `${f} critical path (all transfer, upper bound) ${all} B (bar 300000)`);
  if (total) line(all <= 1_500_000, `${f} total first load ${all} B (bar 1500000)`);
  line(art.length > 0 && odd.length === 0, `${f} baked images ${art.length - odd.length - 1} first-view of 10, others ${odd.length}${odd.length ? ': ' + odd.map((q) => q.url).join(' ') : ''}`);
  console.log(`INFO ${f} requests ${reqs.length}, all ${all} B, simulated LCP ${Math.round(r.audits['largest-contentful-paint'].numericValue)} ms`);
}
console.log(fail ? `LH-CHECK FAIL (${fail})` : 'LH-CHECK PASS');
process.exit(fail ? 1 : 0);
