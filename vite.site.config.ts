import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// The site (P4 onward): the game at /play/; the landing page joins in P6.
export default defineConfig({
  root: '.',
  publicDir: 'public',
  base: './',
  build: {
    outDir: 'dist/site',
    emptyOutDir: true,
    rollupOptions: { input: { play: resolve(import.meta.dirname, 'play/index.html') } },
  },
  worker: { format: 'es' },
});
