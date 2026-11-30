// Sounds synthesized with Web Audio: no files, nothing fetched. Silent until the first
// user gesture (browsers require it) and whenever muted.
let ac: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean) { muted = m; }
export function isMuted() { return muted; }
/** Call from a user gesture. */
export function unlock() {
  if (!ac) { try { ac = new AudioContext(); } catch { ac = null; } }
  if (ac && ac.state === 'suspended') void ac.resume();
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0, slide = 0) {
  if (!ac || muted || ac.state !== 'running') return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

/** A soft wooden knock as a piece lands. */
export const playMove = () => { tone(190, 0.09, 'sine', 0.22, 0, 0.6); tone(820, 0.03, 'triangle', 0.05); };
/** A low swallow as a piece falls into shadow. */
export const playCapture = () => { tone(300, 0.32, 'sine', 0.2, 0, 0.35); tone(150, 0.4, 'triangle', 0.08, 0.05, 0.5); };
/** A faint glassy chime as the lamp steps. */
export const playLamp = () => { tone(1320, 0.5, 'sine', 0.035); tone(1980, 0.35, 'sine', 0.015, 0.03); };
/** Three rising notes for a win; a falling pair for a loss. */
export const playEnd = (won: boolean) => {
  if (won) [523, 659, 784].forEach((f, i) => tone(f, 0.45, 'triangle', 0.09, i * 0.12));
  else [392, 294].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, i * 0.16));
};
