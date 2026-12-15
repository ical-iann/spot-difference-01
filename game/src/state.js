// state.js — game state, scoring, timer and win/lose transitions.
// Pure logic with no DOM access, so the rules can be reasoned about (and
// unit-checked in Node) without a browser.

import { LEVELS } from './scenes.js';

export const SCORE_FIND = 250;
export const SCORE_COMBO_STEP = 50;
export const SCORE_WRONG = -60;
export const SCORE_HINT = -150;
export const WRONG_TIME_PENALTY = 8; // seconds

/** Fresh state for a whole run (all three levels). */
export function createGame() {
  return {
    levelIndex: 0,
    phase: 'playing', // playing | levelWin | gameWin | timeUp
    score: 0,
    combo: 0,
    bestCombo: 0,
    mistakes: 0,
    hintsUsed: 0,
    found: new Set(),
    timeLeft: LEVELS[0].timeLimit,
    hintsLeft: LEVELS[0].hints,
    hintId: null,
    hintUntil: 0,
    wrongMark: null, // {x, y, panel, until}
    lastFind: null, // {id, at} for the marker pop animation
    message: '',
    messageUntil: 0,
    levelScores: [],
    muted: false,
    shotMode: false,
  };
}

export function currentLevel(state) {
  return LEVELS[state.levelIndex];
}

export function remainingCount(state) {
  return currentLevel(state).differences.length - state.found.size;
}

/** Start (or restart) one level, keeping the run score. */
export function startLevel(state, levelIndex) {
  state.levelIndex = levelIndex;
  state.phase = 'playing';
  state.found = new Set();
  state.combo = 0;
  state.timeLeft = LEVELS[levelIndex].timeLimit;
  state.hintsLeft = LEVELS[levelIndex].hints;
  state.hintId = null;
  state.wrongMark = null;
  state.lastFind = null;
  setMessage(state, `${LEVELS[levelIndex].title} — find ${LEVELS[levelIndex].differences.length} differences!`, 2600);
}

export function setMessage(state, text, ms = 2200) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

/**
 * Judge a click at panel coordinates (x, y). Returns 'found' | 'wrong' |
 * 'already' | 'ignored' so the caller can play sounds and particles.
 */
export function judgeClick(state, x, y, panel) {
  if (state.phase !== 'playing') return 'ignored';
  const hit = currentLevel(state).differences.find(
    (d) => Math.hypot(d.x - x, d.y - y) <= d.r,
  );
  if (hit && state.found.has(hit.id)) return 'already';
  if (hit) {
    state.found.add(hit.id);
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = SCORE_FIND + (state.combo - 1) * SCORE_COMBO_STEP;
    state.score += gained;
    state.lastFind = { id: hit.id, at: performance.now() };
    if (state.hintId === hit.id) state.hintId = null;
    setMessage(state, `Found it! +${gained} — ${hit.label}`, 2400);
    if (remainingCount(state) === 0) finishLevel(state);
    return 'found';
  }
  state.combo = 0;
  state.mistakes += 1;
  state.score = Math.max(0, state.score + SCORE_WRONG);
  state.timeLeft = Math.max(0, state.timeLeft - WRONG_TIME_PENALTY);
  state.wrongMark = { x, y, panel, until: performance.now() + 650 };
  setMessage(state, `Not there! ${SCORE_WRONG} pts, -${WRONG_TIME_PENALTY}s`, 1600);
  if (state.timeLeft <= 0) state.phase = 'timeUp';
  return 'wrong';
}

/** Spend a hint: reveal one unfound difference with a pulsing ring. */
export function useHint(state) {
  if (state.phase !== 'playing' || state.hintsLeft <= 0) return null;
  const target = currentLevel(state).differences.find((d) => !state.found.has(d.id));
  if (!target) return null;
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.hintId = target.id;
  state.hintUntil = performance.now() + 3200;
  state.score = Math.max(0, state.score + SCORE_HINT);
  setMessage(state, `Hint: look inside the ring (${SCORE_HINT} pts)`, 2200);
  return target;
}

function finishLevel(state) {
  const timeBonus = Math.round(state.timeLeft) * 5;
  state.score += timeBonus;
  state.levelScores[state.levelIndex] = state.score;
  setMessage(state, `Level clear! Time bonus +${timeBonus}`, 4000);
  state.phase = state.levelIndex >= LEVELS.length - 1 ? 'gameWin' : 'levelWin';
}

/** Advance after a level win; returns false when the run is over. */
export function nextLevel(state) {
  if (state.levelIndex >= LEVELS.length - 1) return false;
  startLevel(state, state.levelIndex + 1);
  return true;
}

/** Tick the countdown; returns true when time just ran out. */
export function tickTimer(state, dtSeconds) {
  if (state.phase !== 'playing' || state.shotMode) return false;
  state.timeLeft -= dtSeconds;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'timeUp';
    return true;
  }
  return false;
}

/** 1–3 stars for the victory screen, from mistakes and hints. */
export function starRating(state) {
  const faults = state.mistakes + state.hintsUsed * 2;
  if (faults <= 3) return 3;
  if (faults <= 9) return 2;
  return 1;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
