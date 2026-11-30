// Duskline game client (P4). The engine is the only authority on legality (invariant 1):
// every target shown comes from legalMoves, every move goes through applyMove.
import {
  DEFAULT_RULES, STATIONS, applyMove, lampAt, legalMoves, makeMove, moveFrom, moveTo, newGame, result,
  type Side, type State,
} from '../engine/game.ts';
import { LEVELS } from '../engine/ai.ts';
import { BoardView, type Manifest } from './board.ts';
import * as sound from './sound.ts';
import type { SearchReply, SearchRequest } from './ai-worker.ts';

// ---------- persisted settings and game (the only two localStorage keys, charter line 3) ----------
const K_SETTINGS = 'duskline.settings';
const K_GAME = 'duskline.game';
interface Settings { mode: 'ai' | 'local'; level: string; human: Side; sound: boolean }
interface Saved { mode: 'ai' | 'local'; level: string; human: Side; moves: number[]; seed: number }
const load = <T>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage off: play on */ } };

let settings: Settings = { mode: 'ai', level: 'Candle', human: 1, sound: false, ...(load<Settings>(K_SETTINGS) ?? {}) };
let state: State = newGame(DEFAULT_RULES);
let moves: number[] = [];
let seed = 1;
let selected = -1;
let focus = 24; // keyboard focus cell (centre)
let thinking = false;
let busy = false;
let searchId = 0;
let ended = false;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('board');
const stage = $('stage');
const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reducedMq.matches;
let view!: BoardView;
const worker = new Worker(new URL('./ai-worker.ts', import.meta.url), { type: 'module' });

const NAMES = ['', 'Stone', 'Pillar', 'Spire'];
const sideName = (s: Side) => (s === 1 ? 'Light' : 'Dusk');
const cellName = (c: number) => 'abcdefg'[c % 7] + (Math.floor(c / 7) + 1);
const isAiTurn = () => settings.mode === 'ai' && state.side !== settings.human && !ended;

// ---------- art ----------
async function loadArt(): Promise<{ m: Manifest; img: Record<string, HTMLImageElement> }> {
  const base = new URL('../art-p4/', document.baseURI).href;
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

// ---------- rendering of the page around the board ----------
function pieceCount(side: Side) { let n = 0; for (const v of state.board) if (v * side > 0) n++; return n; }
function playerLabel(side: Side) {
  if (settings.mode === 'local') return sideName(side);
  return side === settings.human ? `You · ${sideName(side)}` : `${settings.level} · ${sideName(side)}`;
}
function renderChrome() {
  const top: Side = settings.mode === 'ai' ? (-settings.human as Side) : -1;
  const bottom = -top as Side;
  const strip = (side: Side) => {
    const turn = state.side === side && !ended;
    const extra = turn && thinking ? '<span class="thinking">thinking</span>' : turn ? '<span class="turn-chip">to move</span>' : '';
    return { turn, html: `<span class="who"><span class="dot ${side === 1 ? 'light' : 'dusk'}"></span>${playerLabel(side)}</span><span class="mono">${pieceCount(side)} pieces</span>${extra}` };
  };
  const t = strip(top), b = strip(bottom);
  $('strip-top').innerHTML = t.html; $('strip-top').classList.toggle('turn', t.turn);
  $('strip-bottom').innerHTML = b.html; $('strip-bottom').classList.toggle('turn', b.turn);
  $('side-players').innerHTML = [top, bottom].map((s) => {
    const turn = state.side === s && !ended;
    return `<div class="p${turn ? ' turn' : ''}"><span class="dot ${s === 1 ? 'light' : 'dusk'}"></span>${playerLabel(s)}${turn && thinking ? ' <span class="thinking"></span>' : ''}<span class="mono">${pieceCount(s)}</span></div>`;
  }).join('');
  const lamp = STATIONS[lampAt(state, 0)];
  $('lamp-label').textContent = `lamp ${lamp} · move ${state.ply + 1}`;
  $('side-status').textContent = ended ? `game over · ${state.ply} moves` : `lamp ${lamp} · move ${state.ply + 1} of ${DEFAULT_RULES.plyLimit}`;
  const canUndo = undoTarget() >= 0 && !busy;
  ($('undo-btn') as HTMLButtonElement).disabled = !canUndo;
  ($('undo-btn-2') as HTMLButtonElement).disabled = !canUndo;
  $('sound-btn').textContent = settings.sound ? 'Sound on' : 'Sound off';
  $('sound-btn').setAttribute('aria-pressed', String(settings.sound));
}

function marks() {
  const targets = selected >= 0 ? legalMoves(state).filter((m) => moveFrom(m) === selected).map(moveTo) : [];
  const lastM = moves.length ? moves[moves.length - 1] : -1;
  view.setMarks({ selected, targets, focus: document.activeElement === canvas ? focus : -1, last: lastM >= 0 ? [moveFrom(lastM), moveTo(lastM)] : [] });
}

function announce(text: string) { $('live').textContent = text; }

// ---------- game flow ----------
function persist() {
  save(K_SETTINGS, settings);
  save(K_GAME, { mode: settings.mode, level: settings.level, human: settings.human, moves, seed } satisfies Saved);
}

function startGame(fromSaved?: Saved) {
  state = newGame(DEFAULT_RULES);
  moves = [];
  ended = false; selected = -1; thinking = false; searchId++;
  seed = fromSaved?.seed ?? ((Math.random() * 2 ** 31) | 0);
  if (fromSaved) {
    // replay through the engine: a saved move that is not legal ends the replay there
    for (const m of fromSaved.moves) {
      if (result(state).over || !legalMoves(state).includes(m)) break;
      applyMove(state, m); moves.push(m);
    }
  }
  view.setState(state, lampAt(state, 0));
  view.placeLamp(lampAt(state, 0));
  focus = firstOwnCell();
  persist();
  afterMove(true);
}

function firstOwnCell(): number {
  const side = state.side;
  const order = side === 1 ? [...Array(49).keys()] : [...Array(49).keys()].reverse();
  for (const c of order) if (state.board[c] * side === 3) return c;
  return 24;
}

async function play(m: number) {
  if (busy || ended) return;
  busy = true;
  const before = state.board.slice();
  const from = moveFrom(m), to = moveTo(m);
  const mover = state.side;
  const u = applyMove(state, m);
  moves.push(m);
  selected = -1;
  persist();
  const caps = [];
  for (let i = 0; i < u.captured.length; i += 2) caps.push(`${sideName(-mover as Side)} ${NAMES[Math.abs(u.captured[i + 1])]} on ${cellName(u.captured[i])}`);
  announce(`${sideName(mover)} ${NAMES[Math.abs(before[from])]} ${cellName(from)} to ${cellName(to)}.${caps.length ? ' Captured: ' + caps.join(', ') + '.' : ''}`);
  sound.playMove();
  marks();
  await view.animateMove(before, from, to, state, lampAt(state, 0));
  if (caps.length) sound.playCapture();
  if (state.side === 1) sound.playLamp(); // a new round: the lamp steps
  busy = false;
  afterMove(false);
}

function afterMove(initial: boolean) {
  const r = result(state);
  if (r.over) {
    ended = true;
    renderChrome(); marks();
    if (!initial || moves.length) showEnd(r.winner, r.reason);
    return;
  }
  renderChrome(); marks();
  if (isAiTurn()) requestAi();
}

function requestAi() {
  thinking = true;
  renderChrome();
  const id = ++searchId;
  const q: SearchRequest = { id, board: Array.from(state.board), lamp: state.lamp, side: state.side, ply: state.ply, level: settings.level, seed: (seed + state.ply * 7919) | 0 };
  (window as unknown as { __duskline: Api }).__duskline.lastSearchPosted = performance.now();
  worker.postMessage(q);
}
worker.onmessage = (e: MessageEvent<SearchReply>) => {
  const r = e.data;
  (window as unknown as { __duskline: Api }).__duskline.lastSearchReply = performance.now();
  if (r.id !== searchId || ended) return; // a stale reply after undo or a new game
  thinking = false;
  if (!legalMoves(state).includes(r.move)) throw new Error('AI returned an illegal move');
  void play(r.move);
};

/** Number of moves to take back, or -1 if undo is not possible now. */
function undoTarget(): number {
  if (!moves.length) return -1;
  if (settings.mode === 'local') return 1;
  // against the AI: back to the human's last turn
  let n = 0;
  const side = (k: number) => (k % 2 === 0 ? 1 : -1); // side that played move k
  let k = moves.length - 1;
  while (k >= 0 && side(k) !== settings.human) { n++; k--; }
  if (k < 0) return -1;
  return n + 1;
}
function undo() {
  const n = undoTarget();
  if (n < 0 || busy) return;
  searchId++; thinking = false;
  const keep = moves.slice(0, moves.length - n);
  state = newGame(DEFAULT_RULES);
  for (const m of keep) applyMove(state, m);
  moves = keep; ended = false; selected = -1;
  view.setState(state, lampAt(state, 0));
  view.placeLamp(lampAt(state, 0));
  persist();
  announce(`Took back ${n === 1 ? 'one move' : n + ' moves'}.`);
  renderChrome(); marks();
  if (isAiTurn()) requestAi();
}

// ---------- input ----------
function tapCell(c: number) {
  if (busy || ended || isAiTurn()) return;
  sound.unlock();
  if (c < 0) { selected = -1; marks(); return; }
  if (state.board[c] * state.side > 0) {
    selected = selected === c ? -1 : c;
    const n = selected >= 0 ? legalMoves(state).filter((m) => moveFrom(m) === c).length : 0;
    if (selected >= 0) announce(`${NAMES[Math.abs(state.board[c])]} on ${cellName(c)} picked: ${n} squares it can reach.`);
    marks(); return;
  }
  if (selected >= 0) {
    const m = makeMove(selected, c);
    if (legalMoves(state).includes(m)) { void play(m); return; }
  }
  selected = -1; marks();
}

canvas.addEventListener('pointerdown', (e) => {
  const c = view.cellAt(e.clientX, e.clientY);
  if (c >= 0) focus = c;
  tapCell(c);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') view.setParallax(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
});
canvas.addEventListener('focus', () => marks());
canvas.addEventListener('blur', () => marks());
canvas.addEventListener('keydown', (e) => {
  const x = focus % 7, y = Math.floor(focus / 7);
  const mv = (dx: number, dy: number) => { const nx = Math.min(6, Math.max(0, x + dx)), ny = Math.min(6, Math.max(0, y + dy)); focus = ny * 7 + nx; marks(); announceFocus(); };
  switch (e.key) {
    case 'ArrowUp': mv(0, 1); break;
    case 'ArrowDown': mv(0, -1); break;
    case 'ArrowLeft': mv(-1, 0); break;
    case 'ArrowRight': mv(1, 0); break;
    case 'Enter': case ' ': tapCell(focus); break;
    case 'Escape': selected = -1; marks(); return; // let dialogs handle their own Escape
    default: return;
  }
  e.preventDefault();
});
function announceFocus() {
  const v = state.board[focus];
  announce(`${cellName(focus)}: ${v ? `${sideName(v > 0 ? 1 : -1)} ${NAMES[Math.abs(v)]}` : 'empty'}`);
}
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'u' || e.key === 'U') undo();
  else if (e.key === 'n' || e.key === 'N') openNewGame();
});

// ---------- dialogs ----------
const dNew = $<HTMLDialogElement>('newgame'), dEnd = $<HTMLDialogElement>('end'), dMenu = $<HTMLDialogElement>('menu'), dRules = $<HTMLDialogElement>('rules');
function syncNewGameForm() {
  const f = dNew.querySelector('form')!;
  const mode = (f.elements.namedItem('mode') as RadioNodeList).value;
  $('ng-level').hidden = mode !== 'ai';
  $('ng-side').hidden = mode !== 'ai';
}
function openNewGame() {
  const f = dNew.querySelector('form')!;
  (f.elements.namedItem('mode') as RadioNodeList).value = settings.mode;
  (f.elements.namedItem('level') as RadioNodeList).value = settings.level;
  (f.elements.namedItem('side') as RadioNodeList).value = String(settings.human);
  syncNewGameForm();
  dNew.showModal();
}
dNew.addEventListener('change', syncNewGameForm);
dNew.addEventListener('close', () => {
  sound.unlock();
  if (dNew.returnValue !== 'start') { canvas.focus(); return; }
  const f = dNew.querySelector('form')!;
  settings.mode = (f.elements.namedItem('mode') as RadioNodeList).value as Settings['mode'];
  settings.level = (f.elements.namedItem('level') as RadioNodeList).value;
  settings.human = Number((f.elements.namedItem('side') as RadioNodeList).value) as Side;
  startGame();
  canvas.focus();
});
function showEnd(winner: Side | 0, reason: string) {
  const how = reason === 'spire' ? 'the Spire was taken' : reason === 'stuck' ? 'no move was left' : `move ${DEFAULT_RULES.plyLimit} was reached; the greater height left decides`;
  let title: string;
  if (winner === 0) title = 'A draw';
  else if (settings.mode === 'ai') title = winner === settings.human ? 'You win' : `${settings.level} wins`;
  else title = `${sideName(winner)} wins`;
  $('end-title').textContent = title;
  $('end-detail').textContent = `${state.ply} moves · ${how}.`;
  $('share-note').textContent = '';
  if (settings.mode === 'ai' && winner !== 0) sound.playEnd(winner === settings.human); else sound.playEnd(true);
  setTimeout(() => { if (!dEnd.open) dEnd.showModal(); }, reduced() ? 0 : 500);
}
function shareText(): string {
  const r = result(state);
  const url = new URL('./', location.href).href;
  if (!r.over) return `Duskline: the lamp moves, your shadow takes. ${url}`;
  const won = settings.mode === 'ai' && r.winner === settings.human;
  const head = settings.mode === 'ai' ? (won ? `I beat ${settings.level} at Duskline` : `${settings.level} beat me at Duskline`) : `${sideName((r.winner || 1) as Side)} won a game of Duskline`;
  return `${head} in ${state.ply} moves. ${url}`;
}
$('share-btn').addEventListener('click', async (e) => {
  e.preventDefault();
  const text = shareText();
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    $('share-note').textContent = 'copied to the clipboard';
  } catch { $('share-note').textContent = text; }
});
dEnd.addEventListener('close', () => {
  if (dEnd.returnValue === 'rematch') startGame();
  else if (dEnd.returnValue === 'new') openNewGame();
  canvas.focus();
});
$('menu-btn').addEventListener('click', () => dMenu.showModal());
dMenu.addEventListener('close', () => {
  if (dMenu.returnValue === 'new') openNewGame();
  else if (dMenu.returnValue === 'rules') dRules.showModal();
  else canvas.focus();
});
dRules.addEventListener('close', () => canvas.focus());
for (const id of ['undo-btn', 'undo-btn-2']) $(id).addEventListener('click', () => undo());
$('new-btn-2').addEventListener('click', () => openNewGame());
$('sound-btn').addEventListener('click', () => {
  settings.sound = !settings.sound;
  sound.unlock(); sound.setMuted(!settings.sound);
  persist(); renderChrome();
});

// ---------- layout ----------
function layout() {
  const r = stage.getBoundingClientRect();
  // desktop: the table runs under the side column, the board centres in the space left of it
  const wide = innerWidth >= 900;
  // phone: the table runs behind the player strips; the board centres between them
  const top = wide ? 0 : $('strip-top').getBoundingClientRect().height;
  const bottom = wide ? 0 : $('strip-bottom').getBoundingClientRect().height;
  view.layout(r.width, r.height, top, bottom, wide ? 300 : 0);
}

// ---------- test hooks (Playwright) ----------
interface Api {
  ready: boolean; lastSearchPosted: number; lastSearchReply: number;
  state: () => { board: number[]; side: number; ply: number; over: boolean; moves: number[]; selected: number; focus: number; thinking: boolean; busy: boolean };
  cellCenter: (c: number) => [number, number];
  legal: () => number[];
  view: () => BoardView;
  play: (m: number) => Promise<void>;
}
const api: Api = {
  ready: false, lastSearchPosted: 0, lastSearchReply: 0,
  state: () => ({ board: Array.from(state.board), side: state.side, ply: state.ply, over: result(state).over, moves: moves.slice(), selected, focus, thinking, busy }),
  cellCenter: (c) => { const r = canvas.getBoundingClientRect(); const [x, y] = view.cellCenter(c); return [r.left + x, r.top + y]; },
  legal: () => legalMoves(state).slice(),
  view: () => view,
  play: (m) => play(m),
};
(window as unknown as { __duskline: Api }).__duskline = api;

async function init() {
  const { m, img } = await loadArt();
  view = new BoardView(canvas, m, img, reduced);
  sound.setMuted(!settings.sound);
  layout();
  addEventListener('resize', layout);
  const saved = load<Saved>(K_GAME);
  if (saved && Array.isArray(saved.moves)) {
    settings = { ...settings, mode: saved.mode, level: LEVELS.some((l) => l.name === saved.level) ? saved.level : 'Candle', human: saved.human === -1 ? -1 : 1 };
    startGame(saved);
  } else {
    startGame();
    openNewGame();
  }
  api.ready = true;
}
void init();
