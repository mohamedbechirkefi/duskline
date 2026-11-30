import { defineConfig } from 'vite';

// P1: the throwaway compositor spike. The game client replaces this in P4.
export default defineConfig({
  root: 'spike',
  publicDir: '../public',
  base: './',
  build: { outDir: '../dist/spike', emptyOutDir: true },
});
