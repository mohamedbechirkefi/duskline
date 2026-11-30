// Landing page (P6): the storyboard's six beats on the real renderer. Scrolling to a beat
// plays the engine's moves that lead to it (one step forward animates; any other jump is
// instant); reduced motion makes every change land in one frame.
import { applyMove, cloneState, makeMove } from '../engine/game.ts';
import { BoardView } from '../ui/board.ts';
import { loadArt } from '../ui/art.ts';
import { BEATS } from './beats.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('board');
const stage = $('stage');
const night = $('night');
const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reducedMq.matches;
const REPO = (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_REPO_URL;

// ---------- copy ----------
function render() {
  const box = $('beats');
  BEATS.forEach((b, i) => {
    const sec = document.createElement('section');
    sec.className = 'beat' + (i === 0 ? ' title' : '');
    sec.id = `beat-${b.id}`;
    sec.dataset.beat = String(i);
    const head = document.createElement(i === 0 ? 'h1' : 'h2');
    head.textContent = b.heading;
    if (i > 0) { const n = document.createElement('p'); n.className = 'num'; n.textContent = `${String(i).padStart(2, '0')} / ${String(BEATS.length - 1).padStart(2, '0')}`; sec.append(n); }
    sec.append(head);
    for (const line of b.copy) { const p = document.createElement('p'); p.textContent = line; sec.append(p); }
    if (i === 0 || i === BEATS.length - 1) {
      const act = document.createElement('div'); act.className = 'actions';
      act.innerHTML = '<a class="btn primary" href="play/">Play</a><a class="btn" href="play/?learn">Learn to play</a>';
      sec.append(act);
    }
    if (i === BEATS.length - 1) {
      const links = document.createElement('div'); links.className = 'links';
      links.innerHTML = '<a href="play/?rules">How to play</a>' + (REPO ? `<a href="${REPO}" rel="noopener">Source</a>` : '');
      sec.append(links);
    }
    box.append(sec);
  });
}

// ---------- board ----------
let view!: BoardView;
let shown = 0; // beat on the board
let target = 0; // beat the reader is at
let running = false;

function placeNight() {
  const [x, y] = view.lampScreen();
  night.style.setProperty('--lx', `${x}px`);
  night.style.setProperty('--ly', `${y}px`);
  night.classList.toggle('on', shown === 0 && target === 0);
}

function jump(i: number) {
  const b = BEATS[i];
  view.setState(cloneState(b.state), b.station);
  view.placeLamp(b.station);
  shown = i;
}

/** One beat forward with motion: the lamp's step, or the beat's moves in order. */
async function stepForward() {
  const prev = BEATS[shown], next = BEATS[shown + 1];
  if (next.moves.length === 0) {
    view.setState(cloneState(prev.state), next.station); // the lamp steps
    await new Promise((r) => setTimeout(r, reduced() ? 0 : 500));
  } else {
    const s = cloneState(prev.state);
    for (const [f, t] of next.moves) {
      const before = s.board.slice();
      applyMove(s, makeMove(f, t));
      await view.animateMove(before, f, t, cloneState(s), s.lamp);
    }
  }
  shown++;
}

async function drive() {
  if (running) return;
  running = true;
  while (shown !== target) {
    if (target === shown + 1) await stepForward(); else jump(target);
    placeNight();
  }
  running = false;
  placeNight();
}

function currentBeat(): number {
  // the last beat whose top has passed a line a quarter into the reading area (below the
  // sticky board on the phone, the whole column on desktop)
  const top = innerWidth >= 900 ? 56 : stage.getBoundingClientRect().bottom;
  const line = top + (innerHeight - top) * 0.25;
  let k = 0;
  document.querySelectorAll<HTMLElement>('.beat').forEach((sec) => { if (sec.getBoundingClientRect().top <= line) k = Number(sec.dataset.beat); });
  return k;
}
function onScroll() {
  const k = currentBeat();
  if (k !== target) { target = k; void drive(); }
  placeNight();
}

function layout() {
  const r = stage.getBoundingClientRect();
  // keep the lamp off the window edge, and clear of the canvas's 160 px left fade (landing.css), so the
  // lamp at SW, W and NW is not dimmed (P7 review finding 7)
  view.layout(r.width, r.height, 8, 8, innerWidth >= 900 ? 32 : 0, innerWidth >= 900 ? 160 : 0);
  placeNight();
}

// ---------- test hooks (Playwright) ----------
const api = {
  ready: false,
  beats: BEATS.map((b) => ({ id: b.id, station: b.station, board: Array.from(b.state.board) })),
  shown: () => shown,
  target: () => target,
  running: () => running,
  view: () => view,
};
(window as unknown as { __landing: typeof api }).__landing = api;

async function init() {
  render();
  const { m, img } = await loadArt(new URL('art-p4/', document.baseURI).href);
  view = new BoardView(canvas, m, img, reduced);
  layout();
  jump(0);
  addEventListener('resize', layout);
  addEventListener('scroll', onScroll, { passive: true });
  stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') view.setParallax(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); });
  view.onFrame = () => { if (shown === 0) placeNight(); };
  onScroll();
  api.ready = true;
}
void init();
