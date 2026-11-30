// Re-encode the opaque board images of a baked set as WebP, using installed Chrome's
// encoder (canvas.toBlob), and record the extension in the manifest. Pieces keep PNG.
// Usage: node tools/bake/webp.ts public/art-p4 [--quality 0.86]
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const dir = process.argv[2];
const q = process.argv.includes('--quality') ? Number(process.argv[process.argv.indexOf('--quality') + 1]) : 0.86;
const manifestPath = join(dir, 'manifest.json');
const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
m.ext = m.ext ?? {};
for (const name of ['board']) {
  for (const scale of [1, 2]) {
    const png = join(dir, `${name}@${scale}x.png`);
    const b64 = readFileSync(png).toString('base64');
    const out: string = await page.evaluate(async ([data, quality]) => {
      const im = new Image(); im.src = `data:image/png;base64,${data}`; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      c.getContext('2d')!.drawImage(im, 0, 0);
      const blob: Blob = await new Promise((r) => c.toBlob((bb) => r(bb!), 'image/webp', quality as number));
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = ''; for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
      return btoa(s);
    }, [b64, q] as const);
    const bytes = Buffer.from(out, 'base64');
    const webp = join(dir, `${name}@${scale}x.webp`);
    writeFileSync(webp, bytes);
    delete m.files[`${name}@${scale}x.png`];
    m.files[`${name}@${scale}x.webp`] = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
    unlinkSync(png);
    console.log(webp, bytes.length);
  }
  m.ext[name] = 'webp';
}
m.totalBytes = Object.values(m.files as Record<string, { bytes: number }>).reduce((a, f) => a + f.bytes, 0);
m.webpQuality = q;
writeFileSync(manifestPath, JSON.stringify(m, null, 2) + '\n');
await browser.close();
console.log('WEBP DONE', m.totalBytes);
