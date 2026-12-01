import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { rmSync } from 'node:fs';

const outDir = resolve(import.meta.dirname, 'dist/site');

// G-009 (owner, 2026-11-30): public/art and public/art-p2 are the P1 and P2 evidence sets.
// No page loads them (both pages load art-p4), so they are removed from the build output
// after each site build. The source folders in public/ are not touched.
const dropEvidenceArt = (): Plugin => ({
  name: 'drop-evidence-art',
  apply: 'build',
  closeBundle() {
    for (const d of ['art', 'art-p2']) rmSync(resolve(outDir, d), { recursive: true, force: true });
  },
});

// The landing page's Source link (audit S3, P9): the public repository since P8. Local and CI
// builds both set it; VITE_REPO_URL in the environment overrides it.
const REPO_URL = process.env.VITE_REPO_URL ?? 'https://github.com/mohamedbechirkefi/duskline';

// The site: the landing page at / (P6) and the game at /play/ (P4).
export default defineConfig({
  root: '.',
  publicDir: 'public',
  base: './',
  plugins: [dropEvidenceArt()],
  define: { 'import.meta.env.VITE_REPO_URL': JSON.stringify(REPO_URL) },
  build: {
    outDir,
    emptyOutDir: true,
    rollupOptions: { input: { index: resolve(import.meta.dirname, 'index.html'), play: resolve(import.meta.dirname, 'play/index.html') } },
  },
  worker: { format: 'es' },
});
