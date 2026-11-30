import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// The site: the landing page at / (P6) and the game at /play/ (P4).
export default defineConfig({
  root: '.',
  publicDir: 'public',
  base: './',
  build: {
    outDir: 'dist/site',
    emptyOutDir: true,
    rollupOptions: { input: { index: resolve(import.meta.dirname, 'index.html'), play: resolve(import.meta.dirname, 'play/index.html') } },
  },
  worker: { format: 'es' },
});
