// Self-play harness for the P0 proxies. Runs games across all cores.
// Usage: node tools/selfplay.ts --games 200 --a 2000 --b 2000 --seed 1 [--combine max]
//        [--lamp 6] [--noise 0.3] [--limit 120] [--out runs/name.json]
//        [--level-a NAME --level-b NAME]  (shipped levels from src/engine/ai.ts LEVELS)
//        [--ai-a p3|p0 --ai-b p3|p0]      (p0: the frozen P0 search, tools/ai/ai-p0.ts)
//        [--noise-a X --noise-b X]        --out refuses to overwrite an existing file
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { DEFAULT_RULES, applyMove, legalMoves, newGame, result, type Rules, type Side } from '../src/engine/game.ts';
import { LEVELS, chooseMove, mulberry32 } from '../src/engine/ai.ts';
import { chooseMove as chooseMoveP0 } from './ai/ai-p0.ts';

interface Job { index: number; seed: number; aIsLight: boolean }
interface Opts { a: number; b: number; da?: number; db?: number; na: number; nb: number; aiA: string; aiB: string; levelA?: string; levelB?: string; rules: Rules }
interface GameOut { index: number; aIsLight: boolean; winner: Side | 0; reason: string; plies: number; opening: number[]; moves: number[]; ms: number }

function playOne(job: Job, o: Opts): GameOut {
  const rand = mulberry32(job.seed);
  const s = newGame(o.rules);
  const opening: number[] = [];
  const moves: number[] = [];
  const t0 = Date.now();
  const randomPlies = 2 + Math.floor(rand() * 3); // 2 to 4
  for (let i = 0; i < randomPlies && !result(s).over; i++) {
    const ms = legalMoves(s).slice();
    const m = ms[Math.floor(rand() * ms.length)];
    opening.push(m);
    moves.push(m);
    applyMove(s, m);
  }
  let r = result(s);
  while (!r.over) {
    const aToMove = (s.side === 1) === job.aIsLight;
    const pick = (aToMove ? o.aiA : o.aiB) === 'p0' ? chooseMoveP0 : chooseMove;
    const c = pick(s, { nodes: aToMove ? o.a : o.b, maxDepth: aToMove ? o.da : o.db, noise: aToMove ? o.na : o.nb }, rand);
    moves.push(c.move);
    applyMove(s, c.move);
    r = result(s);
  }
  return { index: job.index, aIsLight: job.aIsLight, winner: r.winner, reason: r.reason, plies: s.ply, opening, moves, ms: Date.now() - t0 };
}

if (!isMainThread) {
  const { jobs, opts } = workerData as { jobs: Job[]; opts: Opts };
  for (const j of jobs) parentPort!.postMessage(playOne(j, opts));
} else {
  const args = new Map<string, string>();
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 2) args.set(argv[i].replace(/^--/, ''), argv[i + 1]);
  const games = Number(args.get('games') ?? 200);
  const seed = Number(args.get('seed') ?? 1);
  const rules: Rules = {
    ...DEFAULT_RULES,
    combine: (args.get('combine') ?? DEFAULT_RULES.combine) as Rules['combine'],
    lampStart: Number(args.get('lamp') ?? DEFAULT_RULES.lampStart),
    plyLimit: Number(args.get('limit') ?? DEFAULT_RULES.plyLimit),
    lampStep: (args.get('step') ?? DEFAULT_RULES.lampStep) as Rules['lampStep'],
  };
  if (args.has('range')) rules.range = [0, ...args.get('range')!.split(',').map(Number)];
  if (args.has('home')) rules.homeRow = args.get('home')!.split(',').map(Number);
  const depthArg = (k: string) => (args.has(k) ? Number(args.get(k)) : undefined);
  const noise = Number(args.get('noise') ?? 0.3);
  const opts: Opts = {
    a: Number(args.get('a') ?? 2000), b: Number(args.get('b') ?? 2000), da: depthArg('da'), db: depthArg('db'),
    na: Number(args.get('noise-a') ?? noise), nb: Number(args.get('noise-b') ?? noise),
    aiA: args.get('ai-a') ?? 'p3', aiB: args.get('ai-b') ?? 'p3', rules,
  };
  for (const side of ['a', 'b'] as const) {
    const name = args.get(`level-${side}`);
    if (!name) continue;
    const lv = LEVELS.find((l) => l.name === name);
    if (!lv) throw new Error(`unknown level ${name}`);
    if (side === 'a') { opts.a = lv.nodes; opts.da = lv.maxDepth; opts.na = lv.noise; opts.levelA = name; }
    else { opts.b = lv.nodes; opts.db = lv.maxDepth; opts.nb = lv.noise; opts.levelB = name; }
  }
  const out = args.get('out');
  if (out && existsSync(out)) throw new Error(`${out} exists; runs are never overwritten`);
  const jobs: Job[] = Array.from({ length: games }, (_, i) => ({ index: i, seed: seed * 100003 + i, aIsLight: i % 2 === 0 }));
  const nw = Math.min(cpus().length, games);
  const outs: GameOut[] = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: nw }, (_, w) => new Promise<void>((res, rej) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { jobs: jobs.filter((j) => j.index % nw === w), opts } });
    worker.on('message', (m: GameOut) => outs.push(m));
    worker.on('error', rej);
    worker.on('exit', () => res());
  })));
  outs.sort((x, y) => x.index - y.index);
  const decisive = outs.filter((g) => g.winner !== 0);
  const lightWins = decisive.filter((g) => g.winner === 1).length;
  const aScore = outs.reduce((t, g) => t + (g.winner === 0 ? 0.5 : (g.winner === 1) === g.aIsLight ? 1 : 0), 0);
  const lens = outs.map((g) => g.plies).sort((x, y) => x - y);
  const reasons: Record<string, number> = {};
  for (const g of outs) reasons[g.reason] = (reasons[g.reason] ?? 0) + 1;
  const distinct = new Set(outs.map((g) => g.opening.join(','))).size;
  const summary = {
    games, seed, a: opts.a, b: opts.b, da: opts.da, db: opts.db, noiseA: opts.na, noiseB: opts.nb,
    aiA: opts.aiA, aiB: opts.aiB, levelA: opts.levelA, levelB: opts.levelB,
    rules: { ...rules },
    decisive: decisive.length, draws: games - decisive.length,
    lightWinShareOfDecisive: decisive.length ? lightWins / decisive.length : null,
    aScore, aScoreShare: aScore / games,
    medianPlies: lens[Math.floor(lens.length / 2)], minPlies: lens[0], maxPlies: lens[lens.length - 1],
    reasons, distinctOpenings: distinct, distinctGames: new Set(outs.map((g) => g.moves.join(','))).size, wallSeconds: (Date.now() - t0) / 1000, workers: nw,
  };
  console.log(JSON.stringify(summary));
  if (out) {
    mkdirSync('runs', { recursive: true });
    writeFileSync(out, JSON.stringify({ summary, games: outs }, null, 1));
  }
}
