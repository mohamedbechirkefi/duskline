// The shipped AI levels (charter line 6). Values set in P3; see DECISIONS D-010 and journal p3-*.
// Kept apart from ai.ts so that the landing page and the game's main thread can name the
// levels without loading the search (P6 defect 6).
export interface Level { name: string; nodes: number; maxDepth?: number; noise: number }
export const LEVELS: Level[] = [
  { name: 'Candle', nodes: 8000, maxDepth: 2, noise: 1.0 },
  { name: 'Lantern', nodes: 24000, noise: 0.3 },
  { name: 'Beacon', nodes: 600000, noise: 0.3 },
]; // D-010
