// audio.js — tiny WebAudio synth: no audio files, everything is oscillators.
// Sounds: a bright chime for a find, a low thud for a miss, a hint shimmer
// and a short fanfare for clearing a level. M toggles mute.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, startIn, dur, type = 'sine', gain = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + startIn;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Rising two-note chime, brighter as the combo grows. */
export function playFind(combo = 1) {
  const base = 660 + Math.min(combo, 8) * 40;
  tone(base, 0, 0.22, 'sine', 0.18);
  tone(base * 1.5, 0.09, 0.3, 'sine', 0.16);
  tone(base * 2, 0.18, 0.34, 'triangle', 0.1);
}

/** Dull thud for a wrong click. */
export function playWrong() {
  tone(130, 0, 0.22, 'triangle', 0.22);
  tone(92, 0.02, 0.28, 'sine', 0.2);
}

/** Soft shimmer when a hint ring appears. */
export function playHint() {
  tone(1180, 0, 0.3, 'sine', 0.08);
  tone(1560, 0.12, 0.36, 'sine', 0.07);
}

/** Little major arpeggio for clearing a level / the game. */
export function playFanfare(big = false) {
  const notes = big ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, i * 0.13, 0.42, 'triangle', 0.16));
}

/** Tick for the last ten seconds. */
export function playTick() {
  tone(980, 0, 0.07, 'square', 0.05);
}
