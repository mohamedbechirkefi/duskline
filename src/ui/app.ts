// Duskline game client (P4). The engine is the only authority on legality (invariant 1):
// every target shown comes from legalMoves, every move goes through applyMove.
import {
  DEFAULT_RULES, STATIONS, applyMove, lampAt, legalMoves, makeMove, moveFrom, moveTo, newGame, result,
  type Side, type State,
} from '../engine/game.ts';
import { LEVELS } from '../engine/levels.ts';
import { BoardView } from './board.ts';
import { loadArt } from './art.ts';
import * as sound from './sound.ts';
import type { SearchReply, SearchRequest } from './ai-worker.ts';
import { DONE_LINES, STEPS } from './tutorial-steps.ts';

// ---------- persisted settings and game (the only two localStorage keys, charter line 3) ----------
const K_SETTINGS = 'duskline.settings';
const K_GAME = 'duskline.game';
interface Settings { mode: 'ai' | 'local'; level: string; human: Side; sound: boolean }
interface Saved { mode: 'ai' | 'local'; level: string; human: Side; moves: number[]; seed: number }
const load = <T>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage off: play on */ } };

// Stored values are untrusted: other pages on the same github.io origin share this storage
// (audit S1, P9). Every setting is checked against its allowed values; saved moves are replayed
// through legalMoves, and the saved seed must be an integer.
function cleanSettings(v: Partial<Settings> | null): Settings {
  return {
    mode: v?.mode === 'local' ? 'local' : 'ai',
    level: LEVELS.some((l) => l.name === v?.level) ? (v!.level as string) : 'Candle',
    human: v?.human === -1 ? -1 : 1,
    sound: v?.sound === true,
  };
}
let settings: Settings = cleanSettings(load<Partial<Settings>>(K_SETTINGS));
let state: State = newGame(DEFAULT_RULES);
let moves: number[] = [];
let seed = 1;
let selected = -1;
let focus = 24; // keyboard focus cell (centre)
let thinking = false;
let busy = false;
let gen = 0; // bumped by each new game: a move still animating from the last one stops there (audit N1, P9)
let searchId = 0;
let ended = false;
// tutorial mode (P5): the step shown, its timer, and refused moves (test hook)
let learn: { i: number; t0: number; t1: number; timer: number; done: boolean; refused: number; stepped: boolean; shown: boolean } | null = null;
let shownTargets: number[] = [];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('board');
const stage = $('stage');
const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reducedMq.matches;
let view!: BoardView;
// The AI worker; made again on the next request after it fails (audit S2, P9).
let worker: Worker | null = makeWorker();
function makeWorker(): Worker {
  const w = new Worker(new URL('./ai-worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = onAiReply;
  w.onerror = (e) => { e.preventDefault(); aiFailed(); };
  w.onmessageerror = () => aiFailed();
  return w;
}

const NAMES = ['', 'Stone', 'Pillar', 'Spire'];
const sideName = (s: Side) => (s === 1 ? 'Light' : 'Dusk');
const cellName = (c: number) => 'abcdefg'[c % 7] + (Math.floor(c / 7) + 1);
const isAiTurn = () => !learn && settings.mode === 'ai' && state.side !== settings.human && !ended;

// ---------- art ----------
const loadArtHere = () => loadArt(new URL('../art-p4/', document.baseURI).href);

// ---------- rendering of the page around the board ----------
/** An element with a class and children; strings become text nodes, never markup. */
function el(tag: string, cls: string, ...kids: (Node | string)[]) { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; }
function pieceCount(side: Side) { let n = 0; for (const v of state.board) if (v * side > 0) n++; return n; }
function playerLabel(side: Side) {
  if (settings.mode === 'local') return sideName(side);
  return side === settings.human ? `You · ${sideName(side)}` : `${settings.level} · ${sideName(side)}`;
}
function renderChrome() {
  const top: Side = settings.mode === 'ai' ? (-settings.human as Side) : -1;
  const bottom = -top as Side;
  // built from nodes, never from markup strings (audit S1, P9)
  const dot = (s: Side) => el('span', `dot ${s === 1 ? 'light' : 'dusk'}`);
  for (const [id, side] of [['strip-top', top], ['strip-bottom', bottom]] as const) {
    const turn = state.side === side && !ended;
    const extra = turn && thinking ? [el('span', 'thinking', 'thinking')] : turn ? [el('span', 'turn-chip', 'to move')] : [];
    $(id).setAttribute('aria-label', playerLabel(side));
    $(id).replaceChildren(el('span', 'who', dot(side), playerLabel(side)), el('span', 'mono', `${pieceCount(side)} pieces`), ...extra);
    $(id).classList.toggle('turn', turn);
  }
  $('side-players').replaceChildren(...[top, bottom].map((s) => {
    const turn = state.side === s && !ended;
    return el('div', turn ? 'p turn' : 'p', dot(s), playerLabel(s), ...(turn && thinking ? [' ', el('span', 'thinking')] : []), el('span', 'mono', String(pieceCount(s))));
  }));
  // the tutorial's lamp step shows the lamp where it stands until Next (P7 review finding 8)
  const lamp = STATIONS[learn && !learn.done && !learn.stepped && STEPS[learn.i].kind === 'lamp' ? state.lamp : lampAt(state, 0)];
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
  shownTargets = targets;
  const lastM = moves.length ? moves[moves.length - 1] : -1;
  view.setMarks({ selected, targets, focus: document.activeElement === canvas ? focus : -1, last: lastM >= 0 ? [moveFrom(lastM), moveTo(lastM)] : [] });
}

function announce(text: string) { $('live').textContent = text; }

// ---------- game flow ----------
function persist() {
  if (learn) return; // the tutorial never overwrites the saved game
  save(K_SETTINGS, settings);
  save(K_GAME, { mode: settings.mode, level: settings.level, human: settings.human, moves, seed } satisfies Saved);
}

/** `endSheet` false: a restored finished game does not reopen its end sheet (review 1, P9). */
function startGame(fromSaved?: Saved, endSheet = true) {
  state = newGame(DEFAULT_RULES);
  moves = [];
  ended = false; selected = -1; thinking = false; searchId++;
  gen++; busy = false; view.cancelAnim();
  seed = Number.isInteger(fromSaved?.seed) ? fromSaved!.seed : ((Math.random() * 2 ** 31) | 0); // stored: checked (refuter, P9)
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
  afterMove(true, endSheet);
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
  const g = gen;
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
  if (g !== gen) return; // a new game began meanwhile
  if (caps.length) sound.playCapture();
  if (state.side === 1) sound.playLamp(); // a new round: the lamp steps
  busy = false;
  if (learn) { learnAfterMove(); return; }
  afterMove(false);
}

function afterMove(initial: boolean, endSheet = true) {
  const r = result(state);
  if (r.over) {
    ended = true;
    renderChrome(); marks();
    if (!initial || (moves.length && endSheet)) showEnd(r.winner, r.reason);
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
  (window as unknown as { __duskline: Api }).__duskline.posted++;
  (worker ??= makeWorker()).postMessage(q);
}
function onAiReply(e: MessageEvent<SearchReply>) {
  const r = e.data;
  (window as unknown as { __duskline: Api }).__duskline.lastSearchReply = performance.now();
  if (r.id !== searchId || ended) return; // a stale reply after undo or a new game
  if (!legalMoves(state).includes(r.move)) { aiFailed(); return; } // the engine stays the judge (invariant 1)
  thinking = false;
  void play(r.move);
}
/** The AI could not answer: stop waiting, say so, and offer a new game (a friend, or a retry). */
function aiFailed() {
  worker?.terminate(); worker = null;
  if (!thinking) return;
  thinking = false; searchId++;
  renderChrome();
  announce('The computer player could not start. Choose a new game: play a friend on this device, or try the computer again.');
  if (!document.querySelector('dialog[open]')) openNewGame();
}

/** Number of moves to take back, or -1 if undo is not possible now. */
function undoTarget(): number {
  if (learn || !moves.length) return -1;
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
    if (legalMoves(state).includes(m)) {
      if (learn && !learnAllows(m)) { learnRefuse(); return; }
      void play(m); return;
    }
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
  if (dNew.returnValue === 'learn') { startLearn(); return; }
  if (dNew.returnValue !== 'start') { canvas.focus(); return; }
  const f = dNew.querySelector('form')!;
  settings.mode = (f.elements.namedItem('mode') as RadioNodeList).value as Settings['mode'];
  settings.level = (f.elements.namedItem('level') as RadioNodeList).value;
  settings.human = Number((f.elements.namedItem('side') as RadioNodeList).value) as Side;
  leaveLearn(); // a new game started from inside the tutorial ends the tutorial (P7 review finding 1)
  startGame(); layout();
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
  setTimeout(() => {
    // the image is made as the sheet opens, so Share can call navigator.share at once (review 2, P9)
    if (!dEnd.open) dEnd.showModal();
    endImage = boardImage(); // after showModal: the canvas has lost focus, so no focus ring (refuter, P9)
  }, reduced() ? 0 : 500);
}
function shareText(): string {
  const r = result(state);
  const url = new URL('./', location.href).href;
  if (!r.over) return `Duskline: the lamp moves, your shadow takes. ${url}`;
  const won = settings.mode === 'ai' && r.winner === settings.human;
  const head = settings.mode === 'ai' ? (won ? `I beat ${settings.level} at Duskline` : `${settings.level} beat me at Duskline`) : `${sideName((r.winner || 1) as Side)} won a game of Duskline`;
  return `${head} in ${state.ply} moves. ${url}`;
}
let endImage: Promise<File | null> | null = null;
/** A PNG of the board and the lamp's rim, cropped from the stage canvas (review 5, P9). */
function boardImage(): Promise<File | null> {
  view.drawNow(); // the canvas as the marks stand now, not as of the last frame
  const k = canvas.width / (canvas.clientWidth || canvas.width);
  const [x, y, w, h] = view.fitRect().map((v) => Math.round(v * k));
  const sx = Math.max(0, x), sy = Math.max(0, y);
  const sw = Math.min(canvas.width - sx, w), sh = Math.min(canvas.height - sy, h);
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  c.getContext('2d')!.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return new Promise((r) => c.toBlob((b) => r(b ? new File([b], 'duskline.png', { type: 'image/png' }) : null), 'image/png'));
}
$('share-btn').addEventListener('click', async (e) => {
  e.preventDefault();
  const text = shareText();
  // Charter scope: a link and an image of the final board, made in the browser (no server).
  const file = await (endImage ?? boardImage());
  let note: string;
  try {
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
    if (navigator.share) { await navigator.share({ text }); note = file ? 'board image saved' : ''; } // no file sharing: the image is saved below
    else { await navigator.clipboard.writeText(text); note = file ? 'link copied; board image saved' : 'copied to the clipboard'; }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return; // the player closed the share sheet
    note = text;
  }
  if (file) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('share-note').textContent = note; // after the download has started
});
dEnd.addEventListener('close', () => {
  if (dEnd.returnValue === 'rematch') startGame();
  else if (dEnd.returnValue === 'new') openNewGame();
  canvas.focus();
});
$('menu-btn').addEventListener('click', () => dMenu.showModal());
dMenu.addEventListener('close', () => {
  if (dMenu.returnValue === 'new') openNewGame();
  else if (dMenu.returnValue === 'learn') startLearn();
  else if (dMenu.returnValue === 'rules') dRules.showModal();
  else canvas.focus();
});
let afterRules: (() => void) | null = null; // what opens when the ?rules sheet closes (one dialog at a time)
dRules.addEventListener('close', () => { const f = afterRules; afterRules = null; if (f) f(); else canvas.focus(); });
for (const id of ['undo-btn', 'undo-btn-2']) $(id).addEventListener('click', () => undo());
$('new-btn-2').addEventListener('click', () => openNewGame());
$('sound-btn').addEventListener('click', () => {
  settings.sound = !settings.sound;
  sound.unlock(); sound.setMuted(!settings.sound);
  persist(); renderChrome();
});

// ---------- tutorial (P5): steps from tutorial-steps.ts, legality from the engine ----------
const fmt = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function learnTick() { if (learn) $('learn-timer').textContent = fmt((learn.done ? learn.t1 : performance.now()) - learn.t0); }
function setLines(lines: string[]) {
  const box = $('learn-lines');
  box.replaceChildren(...lines.map((l) => { const p = document.createElement('p'); p.textContent = l; return p; }));
}
function startLearn() {
  if (learn) clearInterval(learn.timer);
  for (const d of [dNew, dEnd, dMenu, dRules]) if (d.open) d.close();
  searchId++; thinking = false; gen++; view.cancelAnim();
  learn = { i: 0, t0: performance.now(), t1: 0, timer: window.setInterval(learnTick, 250), done: false, refused: 0, stepped: false, shown: false };
  document.body.classList.add('learning');
  $('learn').hidden = false;
  $('learn').classList.remove('done');
  showStep();
}
function showStep() {
  if (!learn) return;
  const st = STEPS[learn.i];
  state = st.position(); moves = []; selected = -1; ended = false; busy = false; learn.stepped = false;
  // the lamp step shows the lamp where it stands; Next makes it step
  const lamp = st.kind === 'lamp' ? state.lamp : lampAt(state, 0);
  view.setState(state, lamp); view.placeLamp(lamp);
  $('learn-title').textContent = st.title;
  $('learn-step').textContent = `${learn.i + 1} of ${STEPS.length}`;
  // Titles are not in a live region, so #live reads them. The panel was hidden until the first
  // step, and a live region shown and filled in the same task is often not read out: the first
  // step's lines go in one frame later, with input held until then (review 3, P9). Each line is
  // announced once, by #learn-lines (P7 review finding 13).
  announce(`Step ${learn.i + 1} of ${STEPS.length}: ${st.title}.`);
  if (learn.shown) setLines(st.lines);
  else {
    learn.shown = true; setLines([]); busy = true;
    const at = learn;
    requestAnimationFrame(() => { if (learn === at && at.i === 0) { setLines(st.lines); busy = false; } });
  }
  $('learn-hint').textContent = '';
  $('learn-next').textContent = 'Next';
  $('learn-next').hidden = st.action !== 'next';
  $('learn-skip').hidden = st.kind === 'check'; // the check must be passed (charter line 9)
  $('learn-exit').hidden = false;
  focus = firstOwnCell();
  renderChrome(); marks(); layout(); learnTick();
  if (st.action === 'next') $('learn-next').focus(); else canvas.focus();
  // #learn-lines is a live region: the lines are not announced a second time (P7 review finding 13)
}
function learnAllows(m: number): boolean {
  if (!learn || learn.done) return false;
  const st = STEPS[learn.i];
  return st.action === 'move' && (st.complete === 'any' || st.complete.some(([f, t]) => makeMove(f, t) === m));
}
function learnRefuse() {
  if (!learn) return;
  const st = STEPS[learn.i];
  learn.refused++;
  selected = -1; marks();
  const hint = st.action === 'next' ? 'Press Next to watch the lamp step.' : st.hint ?? 'Not that one: look where your shadow will fall.';
  $('learn-hint').textContent = hint; // #learn-hint is a live region
  layout();
}
function learnAdvance(delay: number) {
  if (!learn) return;
  busy = true;
  const at = learn;
  setTimeout(() => {
    if (learn !== at) return;
    busy = false;
    learn.i++;
    if (learn.i < STEPS.length) showStep(); else learnFinish();
  }, reduced() ? 0 : delay);
}
function learnAfterMove() { renderChrome(); marks(); learnAdvance(900); }
function learnFinish() {
  if (!learn) return;
  learn.done = true; learn.t1 = performance.now(); clearInterval(learn.timer); learnTick();
  $('learn').classList.add('done');
  $('learn-title').textContent = 'Well played';
  $('learn-step').textContent = '';
  setLines([...DONE_LINES, `Your time: ${fmt(learn.t1 - learn.t0)}.`]);
  $('learn-hint').textContent = '';
  $('learn-next').textContent = 'Play a game'; $('learn-next').hidden = false;
  $('learn-skip').hidden = true;
  layout(); $('learn-next').focus();
}
function leaveLearn() {
  if (!learn) return;
  clearInterval(learn.timer);
  learn = null;
  busy = false;
  document.body.classList.remove('learning');
  $('learn').hidden = true;
}
function exitLearn() {
  if (!learn) return;
  leaveLearn();
  const saved = load<Saved>(K_GAME);
  startGame(saved && Array.isArray(saved.moves) ? saved : undefined);
  layout(); canvas.focus();
}
$('learn-next').addEventListener('click', () => {
  if (!learn || busy) return;
  sound.unlock();
  if (learn.done) { exitLearn(); openNewGame(); return; }
  const st = STEPS[learn.i];
  if (st.action !== 'next') return;
  view.setState(state, lampAt(state, 0)); // the lamp steps
  learn.stepped = true; renderChrome(); // the label follows the lamp at once (review 6, P9)
  sound.playLamp();
  learnAdvance(700);
});
$('learn-skip').addEventListener('click', () => { if (learn && !learn.done && STEPS[learn.i].kind !== 'check' && !busy) learnAdvance(0); });
$('learn-exit').addEventListener('click', () => exitLearn());

// ---------- layout ----------
function layout() {
  const r = stage.getBoundingClientRect();
  // desktop: the table runs under the side column, the board centres in the space left of it
  const wide = innerWidth >= 900;
  // phone: the table runs behind the player strips; the board centres between them
  const sTop = $('strip-top'), sBot = $('strip-bottom');
  sTop.style.transform = sBot.style.transform = '';
  let top = wide ? 0 : learn ? $('learn').getBoundingClientRect().height + 8 : sTop.getBoundingClientRect().height;
  let bottom = wide || learn ? 0 : sBot.getBoundingClientRect().height;
  if (!wide && !learn) {
    // S-008 A2 (owner): the board is sized by the width, so the height left over went to two
    // empty bands between the strips and the board. The strips now sit against the board's
    // fit box (lamp rim included) and the group is centred in the stage.
    const free = r.height - top - bottom - BoardView.fitHeight(r.width);
    if (free > 0) {
      const off = Math.round(free / 2);
      sTop.style.transform = `translateY(${off}px)`;
      sBot.style.transform = `translateY(${-(free - off)}px)`;
      top += off; bottom += free - off;
    }
  }
  view.layout(r.width, r.height, top, bottom, wide ? 300 : 0);
}

// ---------- test hooks (Playwright) ----------
interface Api {
  ready: boolean; lastSearchPosted: number; lastSearchReply: number; posted: number;
  state: () => { board: number[]; side: number; ply: number; over: boolean; moves: number[]; selected: number; focus: number; thinking: boolean; busy: boolean };
  cellCenter: (c: number) => [number, number];
  legal: () => number[];
  view: () => BoardView;
  play: (m: number) => Promise<void>;
  targets: () => number[];
  learn: () => null | { i: number; id: string; done: boolean; title: string; lines: string[]; skip: boolean; next: boolean; refused: number; seconds: number };
}
const api: Api = {
  ready: false, lastSearchPosted: 0, lastSearchReply: 0, posted: 0,
  state: () => ({ board: Array.from(state.board), side: state.side, ply: state.ply, over: result(state).over, moves: moves.slice(), selected, focus, thinking, busy }),
  cellCenter: (c) => { const r = canvas.getBoundingClientRect(); const [x, y] = view.cellCenter(c); return [r.left + x, r.top + y]; },
  legal: () => legalMoves(state).slice(),
  view: () => view,
  play: (m) => play(m),
  targets: () => shownTargets.slice(),
  learn: () => learn && {
    i: learn.i, id: learn.done ? 'done' : STEPS[learn.i].id, done: learn.done, title: $('learn-title').textContent ?? '',
    lines: Array.from($('learn-lines').querySelectorAll('p')).map((p) => p.textContent ?? ''),
    skip: !$('learn-skip').hidden, next: !$('learn-next').hidden, refused: learn.refused,
    seconds: ((learn.done ? learn.t1 : performance.now()) - learn.t0) / 1000,
  },
};
(window as unknown as { __duskline: Api }).__duskline = api;

async function init() {
  const { m, img } = await loadArtHere();
  view = new BoardView(canvas, m, img, reduced);
  sound.setMuted(!settings.sound);
  layout();
  addEventListener('resize', layout);
  const saved = load<Saved>(K_GAME);
  const q = new URLSearchParams(location.search);
  if (saved && Array.isArray(saved.moves)) {
    settings = { ...cleanSettings(saved), sound: settings.sound };
    startGame(saved, !q.has('learn') && !q.has('rules')); // one dialog at a time (review 1, P9)
    const r = result(state); // a finished game opened with ?rules shows its end sheet after the rules (refuter, P9)
    if (r.over && moves.length && q.has('rules') && !q.has('learn')) afterRules = () => showEnd(r.winner, r.reason);
  } else {
    startGame();
    if (q.has('rules') && !q.has('learn')) afterRules = openNewGame; // P7 review finding 11: one dialog at a time
    else if (!q.has('learn')) openNewGame();
  }
  if (q.has('learn')) startLearn();
  else if (q.has('rules')) dRules.showModal();
  api.ready = true;
}
void init();
