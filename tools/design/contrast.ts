// WCAG 2 contrast ratios for the palette in docs/design.md. Prints one line per pair.
export const PALETTE: Record<string, string> = {
  night: '#141a33', ink: '#232b52', moon: '#e8ebf4', persimmon: '#ff6b3d', mist: '#a3abcb',
  // Hivzz text colours, for the distance check only (never used): main and secondary text
  hivzzText: '#f4e8d4', hivzzText2: '#c9b8a4', hivzzIvory: '#e8ddc7',
};
function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const pairs: [string, string, number, string][] = [
  ['moon', 'night', 4.5, 'body text'], ['moon', 'ink', 4.5, 'text on panels'], ['mist', 'night', 4.5, 'annotations'],
  ['mist', 'ink', 4.5, 'annotations on panels'], ['night', 'persimmon', 4.5, 'label on primary button'],
  ['persimmon', 'night', 3, 'accent large text and focus ring'],
];
let ok = true;
for (const [f, b, min, role] of pairs) {
  const r = ratio(PALETTE[f], PALETTE[b]);
  if (r < min) ok = false;
  console.log(`${f} on ${b}: ${r.toFixed(2)} (min ${min}, ${role})`);
}
// Distinctness from Hivzz: every UI colour at least 24 apart (max channel difference) from each Hivzz text colour.
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
for (const n of ['night', 'ink', 'moon', 'persimmon', 'mist']) {
  for (const hz of ['hivzzText', 'hivzzText2', 'hivzzIvory']) {
    const d = Math.max(...hex(PALETTE[n]).map((v, i) => Math.abs(v - hex(PALETTE[hz])[i])));
    if (d < 24) { ok = false; console.log(`TOO CLOSE: ${n} vs ${hz} (${d})`); }
  }
}
console.log(ok ? 'CONTRAST PASS (and every UI colour at least 24 from Hivzz text colours)' : 'CONTRAST FAIL');
process.exit(ok ? 0 : 1);
