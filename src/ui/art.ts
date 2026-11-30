// Baked art loader shared by the game (/play/) and the landing page (P6).
import type { Manifest } from './board.ts';

/** Loads the manifest and the images; `base` is the art folder's URL. */
export async function loadArt(base: string): Promise<{ m: Manifest; img: Record<string, HTMLImageElement> }> {
  const m = (await (await fetch(base + 'manifest.json')).json()) as Manifest;
  const scale = Math.min(window.devicePixelRatio || 1, 2) > 1.2 || innerWidth > 700 ? 2 : 1;
  const names = ['board'];
  for (const p of [1, 2, 3]) names.push(`piece-${p}-light`, `piece-${p}-dusk`, `contact-${p}`);
  const img: Record<string, HTMLImageElement> = {};
  await Promise.all(names.map(async (n) => {
    const im = new Image();
    const ext = m.ext?.[n] ?? 'png';
    im.src = `${base}${n}@${scale}x.${ext}`;
    await im.decode();
    img[n] = im;
  }));
  return { m, img };
}
