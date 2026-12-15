// main.js — Twin Lantern Market: spot-the-difference across three scenes.
// Owns the page layout (header, twin panels, footer), the render loop,
// markers/particles/overlays, and the deterministic ?shot= presets used
// for the entry screenshots. Rules live in state.js, painting in draw.js.

import { LEVELS, PANEL_W, PANEL_H, differenceById } from './scenes.js';
import { drawScene } from './draw.js';
import {
  createGame, startLevel, judgeClick, useHint, nextLevel, tickTimer,
  remainingCount, currentLevel, starRating, formatClock, setMessage,
} from './state.js';
import { attachInput, LOGICAL_W, LOGICAL_H } from './input.js';
import { playFind, playWrong, playHint, playFanfare, playTick, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const PANEL_X = [28, 652];
const PANEL_Y = 142;
const BUTTONS = [
  { id: 'hint', x: 872, y: 726, w: 118, h: 44, label: 'HINT (H)' },
  { id: 'restart', x: 1002, y: 726, w: 118, h: 44, label: 'RESTART (R)' },
  { id: 'mute', x: 1132, y: 726, w: 120, h: 44, label: 'SOUND (M)' },
];

const state = createGame();
let particles = [];
let reticle = { x: PANEL_W / 2, y: PANEL_H / 2, visible: false };
let shakeUntil = 0;
let lastTickSecond = -1;
let frameTime = performance.now();

/* ---------- shot presets (deterministic screenshots) ---------- */

function applyShotPreset(name) {
  state.shotMode = true;
  const presets = {
    market: { level: 0, found: 3, score: 1450, combo: 3, timeLeft: 104, hintsLeft: 2 },
    harbor: { level: 1, found: 4, score: 3260, combo: 4, timeLeft: 121, hintsLeft: 3 },
    garden: { level: 2, found: 4, score: 5910, combo: 2, timeLeft: 148, hintsLeft: 3, hint: true },
    victory: { level: 2, found: 11, score: 9120, combo: 6, timeLeft: 96, hintsLeft: 2, win: true },
  };
  const p = presets[name];
  if (!p) return;
  startLevel(state, p.level);
  state.found = new Set(LEVELS[p.level].differences.slice(0, p.found).map((d) => d.id));
  state.score = p.score;
  state.combo = p.combo;
  state.bestCombo = Math.max(state.bestCombo, p.combo);
  state.timeLeft = p.timeLeft;
  state.hintsLeft = p.hintsLeft;
  state.mistakes = name === 'victory' ? 2 : 1;
  state.hintsUsed = name === 'victory' ? 1 : 0;
  if (p.hint) {
    const target = LEVELS[p.level].differences[p.found];
    state.hintId = target.id;
    state.hintUntil = Infinity;
    setMessage(state, 'Hint: look inside the ring (-150 pts)', 999999);
  } else {
    setMessage(state, 'Click a difference on either picture to mark it', 999999);
  }
  if (p.win) {
    state.phase = 'gameWin';
    setMessage(state, 'All three scenes solved!', 999999);
  }
}

/* ---------- interaction ---------- */

function panelAt(x, y) {
  for (let i = 0; i < 2; i++) {
    if (x >= PANEL_X[i] && x < PANEL_X[i] + PANEL_W && y >= PANEL_Y && y < PANEL_Y + PANEL_H) {
      return { panel: i, x: x - PANEL_X[i], y: y - PANEL_Y };
    }
  }
  return null;
}

function burst(panelX, panelY) {
  for (let panel = 0; panel < 2; panel++) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      particles.push({
        x: PANEL_X[panel] + panelX, y: PANEL_Y + panelY,
        vx: Math.cos(a) * (40 + (i % 5) * 22), vy: Math.sin(a) * (40 + (i % 5) * 22) - 30,
        born: performance.now(), life: 620,
        colour: ['#ffd166', '#7be495', '#ffffff'][i % 3],
      });
    }
  }
}

function markAt(panel, x, y) {
  const before = state.phase;
  const result = judgeClick(state, x, y, panel);
  if (result === 'found') {
    const d = differenceById(state.levelIndex, state.lastFind.id);
    burst(d.x, d.y);
    playFind(state.combo);
    if (state.phase !== before) playFanfare(state.phase === 'gameWin');
  } else if (result === 'wrong') {
    shakeUntil = performance.now() + 320;
    playWrong();
    if (state.phase === 'timeUp') playWrong();
  }
  announce();
}

function announce() {
  statusEl.textContent =
    `${currentLevel(state).title}. ${remainingCount(state)} differences left. ` +
    `Score ${state.score}. ${state.message}`;
}

function doHint() {
  const target = useHint(state);
  if (target) playHint();
  announce();
}

function doRestart() {
  const keepMuted = state.muted;
  Object.assign(state, createGame());
  state.muted = keepMuted;
  particles = [];
  announce();
}

function doNext() {
  if (state.phase === 'levelWin') { nextLevel(state); announce(); }
  else if (state.phase === 'gameWin' || state.phase === 'timeUp') doRestart();
}

function onPointer(x, y) {
  const button = BUTTONS.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  if (button) {
    if (button.id === 'hint') doHint();
    if (button.id === 'restart') doRestart();
    if (button.id === 'mute') toggleMute();
    return;
  }
  if (state.phase !== 'playing') { doNext(); return; }
  const hit = panelAt(x, y);
  if (hit) markAt(hit.panel, hit.x, hit.y);
}

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
  setMessage(state, state.muted ? 'Sound off' : 'Sound on', 1200);
}

function onAction(action, fast) {
  const step = fast ? 28 : 12;
  if (action === 'left') { reticle.x = Math.max(8, reticle.x - step); reticle.visible = true; }
  if (action === 'right') { reticle.x = Math.min(PANEL_W - 8, reticle.x + step); reticle.visible = true; }
  if (action === 'up') { reticle.y = Math.max(8, reticle.y - step); reticle.visible = true; }
  if (action === 'down') { reticle.y = Math.min(PANEL_H - 8, reticle.y + step); reticle.visible = true; }
  if (action === 'mark') {
    if (state.phase === 'playing') markAt(0, reticle.x, reticle.y);
    else doNext();
  }
  if (action === 'hint') doHint();
  if (action === 'next') doNext();
  if (action === 'restart') doRestart();
  if (action === 'mute') toggleMute();
}

/* ---------- painting ---------- */

function roundRectPath(x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

function drawHeader(now) {
  const level = currentLevel(state);
  ctx.fillStyle = '#171233';
  ctx.fillRect(0, 0, LOGICAL_W, 100);
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TWIN LANTERN MARKET', 28, 34);
  ctx.fillStyle = '#cfc7f2';
  ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(level.subtitle, 28, 70, 400);

  // big remaining counter, centre
  const left = remainingCount(state);
  ctx.textAlign = 'center';
  ctx.fillStyle = left === 0 ? '#7be495' : '#ffffff';
  ctx.font = `900 ${left === 0 ? 44 : 52}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(left === 0 ? 'ALL FOUND!' : `${left} LEFT`, 640, 38);
  // progress dots
  const total = level.differences.length;
  const dotGap = 26, dotsW = (total - 1) * dotGap;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(640 - dotsW / 2 + i * dotGap, 80, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#7be495' : 'rgba(255,255,255,0.22)';
    ctx.fill();
    if (i < state.found.size) {
      ctx.strokeStyle = '#12351f'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      const cx = 640 - dotsW / 2 + i * dotGap;
      ctx.beginPath(); ctx.moveTo(cx - 4, 80); ctx.lineTo(cx - 1, 84); ctx.lineTo(cx + 5, 76); ctx.stroke();
    }
  }

  // score / clock / combo, right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, 1252, 34);
  const urgent = state.timeLeft <= 20 && state.phase === 'playing';
  ctx.fillStyle = urgent && Math.floor(now / 400) % 2 ? '#ff6b5e' : '#ffd166';
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  const comboText = state.combo >= 2 ? `   COMBO x${state.combo}` : '';
  ctx.fillText(`TIME ${formatClock(state.timeLeft)}${comboText}`, 1252, 72);

  // timer bar
  const frac = Math.max(0, state.timeLeft / level.timeLimit);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 100, LOGICAL_W, 10);
  ctx.fillStyle = frac < 0.18 ? '#ff6b5e' : frac < 0.4 ? '#f39c3c' : '#7be495';
  ctx.fillRect(0, 100, LOGICAL_W * frac, 10);
}

function drawPanelFrame(panel, label) {
  const x = PANEL_X[panel];
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + PANEL_W / 2, 126);
  roundRectPath(x - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 14);
  ctx.fillStyle = '#2c2154'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.stroke();
}

function drawFoundMarkers(now) {
  const level = currentLevel(state);
  for (const d of level.differences) {
    if (!state.found.has(d.id)) continue;
    const pop = state.lastFind && state.lastFind.id === d.id
      ? Math.min(1, (now - state.lastFind.at) / 260) : 1;
    const r = Math.max(27, d.r * 0.74) * (0.6 + 0.4 * pop)
      + (state.shotMode ? 0 : Math.sin(now / 420 + d.x) * 1.6);
    for (let panel = 0; panel < 2; panel++) {
      const cx = PANEL_X[panel] + d.x, cy = PANEL_Y + d.y;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#12351f'; ctx.lineWidth = 8; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#7be495'; ctx.lineWidth = 4.5; ctx.stroke();
      // check badge at the ring's top-right
      const bx = cx + r * 0.72, by = cy - r * 0.72;
      ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#7be495'; ctx.fill();
      ctx.strokeStyle = '#12351f'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5);
      ctx.strokeStyle = '#12351f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
}

function drawHintRing(now) {
  if (!state.hintId || now > state.hintUntil) return;
  const d = differenceById(state.levelIndex, state.hintId);
  if (!d) return;
  const pulse = state.shotMode ? 0.5 : (Math.sin(now / 190) + 1) / 2;
  for (let panel = 0; panel < 2; panel++) {
    const cx = PANEL_X[panel] + d.x, cy = PANEL_Y + d.y;
    ctx.beginPath(); ctx.arc(cx, cy, 52 + pulse * 14, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(94,234,255,${0.95 - pulse * 0.35})`;
    ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(94,234,255,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
}

function drawWrongMark(now) {
  const w = state.wrongMark;
  if (!w || now > w.until) return;
  const cx = PANEL_X[w.panel] + w.x, cy = PANEL_Y + w.y, s = 17;
  ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy + s);
  ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx - s, cy + s);
  ctx.stroke();
}

function drawReticle() {
  if (!reticle.visible || state.phase !== 'playing') return;
  for (let panel = 0; panel < 2; panel++) {
    const cx = PANEL_X[panel] + reticle.x, cy = PANEL_Y + reticle.y;
    ctx.strokeStyle = panel ? 'rgba(255,209,102,0.45)' : '#ffd166';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy); ctx.lineTo(cx - 10, cy);
    ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 28, cy);
    ctx.moveTo(cx, cy - 28); ctx.lineTo(cx, cy - 10);
    ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 28);
    ctx.stroke();
  }
}

function drawParticles(now) {
  particles = particles.filter((p) => now - p.born < p.life);
  for (const p of particles) {
    const t = (now - p.born) / 1000;
    const x = p.x + p.vx * t, y = p.y + p.vy * t + 130 * t * t;
    ctx.globalAlpha = 1 - (now - p.born) / p.life;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = p.colour; ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFooter(now) {
  ctx.fillStyle = '#171233';
  ctx.fillRect(0, 712, LOGICAL_W, LOGICAL_H - 712);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
  const msg = now < state.messageUntil ? state.message
    : 'Click a difference on either picture — wrong clicks cost time!';
  ctx.fillText(msg, 28, 742, 820);
  ctx.fillStyle = '#a99fd6';
  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Arrows aim · Enter marks · H hint · N next · R restart · M mute', 28, 774);
  for (const b of BUTTONS) {
    const label = b.id === 'hint' ? `HINT ×${state.hintsLeft} (H)`
      : b.id === 'mute' ? (state.muted ? 'UNMUTE (M)' : 'SOUND (M)') : b.label;
    const disabled = b.id === 'hint' && state.hintsLeft <= 0;
    roundRectPath(b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = disabled ? '#332a5c' : '#3d2f78'; ctx.fill();
    ctx.strokeStyle = disabled ? '#554a8a' : '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = disabled ? '#8d84b8' : '#ffffff';
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
}

function drawStar(cx, cy, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffd166' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  if (filled) { ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 2.5; ctx.stroke(); }
}

function drawOverlay() {
  if (state.phase === 'playing') return;
  ctx.fillStyle = 'rgba(12,8,32,0.55)';
  ctx.fillRect(0, 110, LOGICAL_W, 602);
  const w = 620, h = state.phase === 'gameWin' ? 400 : 300;
  const x = (LOGICAL_W - w) / 2, y = 400 - h / 2 + 30;
  roundRectPath(x, y, w, h, 22);
  ctx.fillStyle = '#221a4a'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const cx = LOGICAL_W / 2;
  if (state.phase === 'levelWin') {
    ctx.fillStyle = '#7be495'; ctx.font = '900 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${currentLevel(state).title} CLEAR!`, cx, y + 74, w - 60);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 27px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Score ${state.score.toLocaleString('en-US')} · ${formatClock(state.timeLeft)} to spare`, cx, y + 142);
    ctx.fillStyle = '#ffd166'; ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Press N or click for ${LEVELS[state.levelIndex + 1].title} →`, cx, y + 222);
  } else if (state.phase === 'gameWin') {
    ctx.fillStyle = '#ffd166'; ctx.font = '900 56px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('YOU WIN!', cx, y + 66);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 25px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('All three twin scenes solved', cx, y + 116);
    const stars = starRating(state);
    for (let i = 0; i < 3; i++) drawStar(cx + (i - 1) * 92, y + 186, 40, i < stars);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE ${state.score.toLocaleString('en-US')}`, cx, y + 262);
    ctx.fillStyle = '#cfc7f2'; ctx.font = '600 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Best combo x${state.bestCombo} · ${state.mistakes} wrong clicks · ${state.hintsUsed} hints`, cx, y + 306);
    ctx.fillStyle = '#7be495'; ctx.font = '800 25px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R or click to play again', cx, y + 356);
  } else if (state.phase === 'timeUp') {
    ctx.fillStyle = '#ff6b5e'; ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("TIME'S UP!", cx, y + 76);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 27px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${remainingCount(state)} differences were still hiding`, cx, y + 146);
    ctx.fillStyle = '#ffd166'; ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R or click to try again', cx, y + 224);
  }
}

function render(now) {
  ctx.fillStyle = '#100b28';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  drawHeader(now);
  const shaking = now < shakeUntil && !state.shotMode;
  const shakeX = shaking ? Math.sin(now / 18) * 5 : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  drawPanelFrame(0, 'O R I G I N A L');
  drawPanelFrame(1, 'T W I N');
  for (let panel = 0; panel < 2; panel++) {
    ctx.save();
    ctx.translate(PANEL_X[panel], PANEL_Y);
    roundRectPath(0, 0, PANEL_W, PANEL_H, 10);
    ctx.clip();
    drawScene(ctx, currentLevel(state).id, panel === 1);
    ctx.restore();
  }
  drawFoundMarkers(now);
  drawHintRing(now);
  drawWrongMark(now);
  drawReticle();
  drawParticles(now);
  ctx.restore();
  drawFooter(now);
  drawOverlay();
}

/* ---------- boot + loop ---------- */

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShotPreset(shot);
else startLevel(state, 0);
announce();
attachInput(canvas, {
  onPointer,
  onMove: () => {},
  onAction,
});

function loop(now) {
  const dt = Math.min(0.1, (now - frameTime) / 1000);
  frameTime = now;
  if (tickTimer(state, dt)) { playWrong(); announce(); }
  const whole = Math.ceil(state.timeLeft);
  if (state.phase === 'playing' && whole <= 10 && whole !== lastTickSecond && !state.shotMode) {
    lastTickSecond = whole;
    playTick();
  }
  render(state.shotMode ? 100000 : now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
