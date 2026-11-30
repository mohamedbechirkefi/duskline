// Self-play harness for the P0 proxies. Runs games across all cores.
// Usage: node tools/selfplay.ts --games 200 --a 2000 --b 2000 --seed 1 [--combine max]
//        [--lamp 6] [--noise 0.3] [--limit 120] [--out runs/name.json]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync, mkdirSync } from 'node:fs';
import { DEFAULT_RULES, applyMove, legalMoves, newGame, result, type Rules, type Side } from '../src/engine/game.ts';
import { chooseMove, mulberry32 } from '../src/engine/ai.ts';

interface Job { index: number; seed: number; aIsLight: boolean }
interface Opts { a: number; b: number; da?: number; db?: number; noise: number; rules: Rules }
interface GameOut { index: number; aIsLight: boolean; winner: Side | 0; reason: string; plies: number; opening: number[]; ms: number }

function playOne(job: Job, o: Opts): GameOut {
  const rand = mulberry32(job.seed);
  const s = newGame(o.rules);
  const opening: number[] = [];
  const t0 = Date.now();
  const randomPlies = 2 + Math.floor(rand() * 3); // 2 to 4
  for (let i = 0; i < randomPlies && !result(s).over; i++) {
    const ms = legalMoves(s).slice();
    const m = ms[Math.floor(rand() * ms.length)];
    opening.push(m);
    applyMove(s, m);
  }
  let r = result(s);
  while (!r.over) {
    const aToMove = (s.side === 1) === job.aIsLight;
    const c = chooseMove(s, { nodes: aToMove ? o.a : o.b, maxDepth: aToMove ? o.da : o.db, noise: o.noise }, rand);
    applyMove(s, c.move);
    r = result(s);
  }
  return { index: job.index, aIsLight: job.aIsLight, winner: r.winner, reason: r.reason, plies: s.ply, opening, ms: Date.now() - t0 };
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
  const opts: Opts = { a: Number(args.get('a') ?? 2000), b: Number(args.get('b') ?? 2000), da: depthArg('da'), db: depthArg('db'), noise: Number(args.get('noise') ?? 0.3), rules };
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
    games, seed, a: opts.a, b: opts.b, da: opts.da, db: opts.db, noise: opts.noise,
    rules: { ...rules },
    decisive: decisive.length, draws: games - decisive.length,
    lightWinShareOfDecisive: decisive.length ? lightWins / decisive.length : null,
    aScore, aScoreShare: aScore / games,
    medianPlies: lens[Math.floor(lens.length / 2)], minPlies: lens[0], maxPlies: lens[lens.length - 1],
    reasons, distinctOpenings: distinct, wallSeconds: (Date.now() - t0) / 1000, workers: nw,
  };
  console.log(JSON.stringify(summary));
  const out = args.get('out');
  if (out) {
    mkdirSync('runs', { recursive: true });
    writeFileSync(out, JSON.stringify({ summary, games: outs }, null, 1));
  }
}
