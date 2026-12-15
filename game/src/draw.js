// draw.js — procedural renderer for the three scenes. Everything is drawn
// with canvas paths (no images, no network); the TWIN panel is the same
// drawing with the level's differences applied, so the pair stays honest.

import { PANEL_W, PANEL_H, seededRandom } from './scenes.js';

/* ---------- small primitives ---------- */

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, w = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function vGradient(ctx, stops, h = PANEL_H) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, colour); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A paper lantern with ribs, caps and a tassel. */
function drawLantern(ctx, x, y, r, body, rib) {
  glow(ctx, x, y, r * 2.1, 'rgba(255,190,90,0.20)');
  ellipse(ctx, x, y, r * 0.82, r, body);
  ctx.strokeStyle = rib; ctx.lineWidth = 1.6;
  for (const k of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, r * 0.82 * Math.cos(k * 1.2)), r, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1;
  }
  rr(ctx, x - r * 0.34, y - r - 5, r * 0.68, 8, 3); ctx.fillStyle = '#5b3a1e'; ctx.fill();
  rr(ctx, x - r * 0.34, y + r - 3, r * 0.68, 8, 3); ctx.fillStyle = '#5b3a1e'; ctx.fill();
  line(ctx, x, y + r + 5, x, y + r + 18, '#c0392b', 3);
  circle(ctx, x - r * 0.3, y - r * 0.35, r * 0.16, 'rgba(255,255,255,0.55)');
}

/** A sagging string of small lanterns between two points. */
function drawLanternString(ctx, x1, y1, x2, y2, sag, colours, count, rand) {
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  ctx.strokeStyle = 'rgba(20,16,40,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    const c = colours[i % colours.length];
    line(ctx, x, y, x, y + 7, 'rgba(20,16,40,0.8)', 2);
    drawLantern(ctx, x, y + 20 + rand() * 3, 11 + rand() * 3, c, 'rgba(90,40,10,0.6)');
  }
}

/** A lit (or dark) window with frame and cross bars. */
function drawWindow(ctx, x, y, w, h, lit) {
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 4); ctx.fillStyle = '#2c2140'; ctx.fill();
  rr(ctx, x, y, w, h, 3);
  ctx.fillStyle = lit ? '#ffd98a' : '#232a4a'; ctx.fill();
  if (lit) glow(ctx, x + w / 2, y + h / 2, w * 1.5, 'rgba(255,205,110,0.16)');
  line(ctx, x + w / 2, y, x + w / 2, y + h, 'rgba(60,40,20,0.65)', 2);
  line(ctx, x, y + h / 2, x + w, y + h / 2, 'rgba(60,40,20,0.65)', 2);
}

/** A wooden crate with cross planks. */
function drawCrate(ctx, x, y, s, tone = '#8a5a33') {
  rr(ctx, x, y, s, s, 3); ctx.fillStyle = tone; ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,12,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  line(ctx, x, y, x + s, y + s, 'rgba(50,30,12,0.45)', 2.5);
  line(ctx, x + s, y, x, y + s, 'rgba(50,30,12,0.45)', 2.5);
}

/* ---------- Level 1: Lantern Market ---------- */

function drawMarket(ctx, twin) {
  const rand = seededRandom(1103);
  ctx.fillStyle = vGradient(ctx, [[0, '#141b3d'], [0.55, '#2b2456'], [1, '#4a2c5a']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // stars
  for (let i = 0; i < 90; i++) {
    const x = rand() * PANEL_W, y = rand() * 250, r = 0.8 + rand() * 1.7;
    circle(ctx, x, y, r, `rgba(255,246,214,${0.35 + rand() * 0.6})`);
  }
  // moon (difference: crescent shadow in ORIGINAL, full in TWIN)
  glow(ctx, 512, 66, 70, 'rgba(255,240,190,0.25)');
  circle(ctx, 512, 66, 30, '#f7e8b8');
  circle(ctx, 500, 56, 5, 'rgba(210,190,140,0.7)');
  circle(ctx, 522, 78, 4, 'rgba(210,190,140,0.7)');
  if (!twin) circle(ctx, 528, 54, 26, '#1a2148');

  // distant rooftops
  ctx.fillStyle = '#1e1a42';
  const roofs = [[0, 300, 90], [70, 268, 110], [170, 292, 90], [250, 258, 120], [360, 288, 95], [445, 262, 105], [535, 296, 80]];
  for (const [x, y, w] of roofs) {
    ctx.fillRect(x, y, w, 170);
    poly(ctx, [[x - 6, y], [x + w / 2, y - 34], [x + w + 6, y]], '#241d4e');
  }

  // side buildings with windows; one window is a difference
  const building = (x, w, tone, roofTone) => {
    ctx.fillStyle = tone; ctx.fillRect(x, 150, w, 300);
    poly(ctx, [[x - 10, 152], [x + w / 2, 104], [x + w + 10, 152]], roofTone);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, 150, 8, 300);
  };
  building(18, 150, '#3d2c5e', '#2a1f4a');
  building(436, 148, '#46305f', '#2e2150');
  // left building windows (96,210 is the difference window)
  drawWindow(ctx, 44, 182, 30, 40, true);
  drawWindow(ctx, 96, 182, 30, 40, !twin);
  drawWindow(ctx, 44, 252, 30, 40, true);
  drawWindow(ctx, 96, 252, 30, 40, false);
  // right building windows
  drawWindow(ctx, 462, 182, 30, 40, true);
  drawWindow(ctx, 516, 182, 30, 40, true);
  drawWindow(ctx, 462, 252, 30, 40, false);
  drawWindow(ctx, 516, 252, 30, 40, true);
  // arched doorways + flower boxes so the facades feel lived-in
  for (const dx of [70, 488]) {
    rr(ctx, dx, 372, 44, 78, 20); ctx.fillStyle = '#241a42'; ctx.fill();
    ctx.strokeStyle = '#57457e'; ctx.lineWidth = 3; ctx.stroke();
    circle(ctx, dx + 34, 414, 3.5, '#ffd98a');
  }
  for (const fx of [40, 92, 458, 512]) {
    rr(ctx, fx, 226, 38, 10, 4); ctx.fillStyle = '#5b3a1e'; ctx.fill();
    for (let i = 0; i < 4; i++) circle(ctx, fx + 7 + i * 9, 224, 4.5, ['#e86aa8', '#f7d154', '#e84a3c'][i % 3]);
  }

  // hanging sign (difference: star mark vs moon mark) at 428,268
  line(ctx, 428, 222, 428, 240, '#17122e', 4);
  rr(ctx, 402, 240, 52, 56, 8); ctx.fillStyle = '#6d4423'; ctx.fill();
  ctx.strokeStyle = '#3d2712'; ctx.lineWidth = 3; ctx.stroke();
  if (!twin) {
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? 8 : 17;
      const px = 428 + Math.cos(a) * rad, py = 268 + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else {
    circle(ctx, 428, 268, 16, '#ffd98a');
    circle(ctx, 437, 261, 13, '#6d4423');
  }

  // lantern strings across the street
  const palette = ['#e84a3c', '#f39c3c', '#f7d154', '#e86aa8', '#4ecdc4'];
  drawLanternString(ctx, 30, 128, 300, 96, 56, palette, 8, rand);
  drawLanternString(ctx, 300, 96, 572, 132, 56, palette, 8, rand);
  drawLanternString(ctx, 60, 206, 540, 196, 66, palette, 10, rand);

  // the big centre lantern (difference: red -> teal)
  line(ctx, 300, 30, 300, 78, '#17122e', 3);
  drawLantern(ctx, 300, 118, 38, twin ? '#2bb3a3' : '#e84a3c', 'rgba(90,20,10,0.55)');

  // street
  ctx.fillStyle = vGradient(ctx, [[0, '#3a2a52'], [1, '#241a3d']], PANEL_H);
  ctx.fillRect(0, 448, PANEL_W, PANEL_H - 448);
  for (let i = 0; i < 46; i++) {
    const x = rand() * PANEL_W, y = 458 + rand() * 92;
    ellipse(ctx, x, y, 16 + rand() * 20, 5 + rand() * 4, 'rgba(255,255,255,0.05)');
  }
  ellipse(ctx, 330, 536, 90, 12, 'rgba(255,180,90,0.13)'); // warm puddle reflection
  ellipse(ctx, 120, 548, 60, 9, 'rgba(140,170,255,0.10)');

  // left stall (difference: awning stripes red/cream -> teal/cream)
  drawStall(ctx, 58, 330, 220, twin ? '#2bb3a3' : '#c0392b', '#f5e6c8');
  // right stall
  drawStall(ctx, 340, 336, 208, '#7d4fa3', '#f5e6c8');
  // goods on the counters
  for (let i = 0; i < 6; i++) circle(ctx, 92 + i * 26, 438, 10, ['#f39c3c', '#e84a3c', '#f7d154'][i % 3]);
  for (let i = 0; i < 5; i++) {
    rr(ctx, 372 + i * 34, 420, 22, 26, 4);
    ctx.fillStyle = ['#4ecdc4', '#e86aa8', '#f7d154', '#95d46a', '#f39c3c'][i]; ctx.fill();
  }

  // apple crate (difference: red apples -> green) at 262,486
  drawCrate(ctx, 226, 486, 72);
  for (let i = 0; i < 5; i++) {
    const x = 242 + (i % 3) * 22, y = 482 - Math.floor(i / 3) * 16;
    circle(ctx, x, y, 11, twin ? '#7ac74f' : '#d93b30');
    line(ctx, x, y - 10, x + 3, y - 16, '#4a2f16', 2);
    ellipse(ctx, x + 7, y - 14, 6, 3, '#5da244', -0.5);
  }
  // barrels and crates, right foreground
  drawBarrel(ctx, 372, 478);
  drawCrate(ctx, 418, 492, 58);
  drawCrate(ctx, 430, 440, 50, '#7a4e2c');
  // the cat (difference: present in ORIGINAL, gone in TWIN) at 452,470
  if (!twin) drawCat(ctx, 452, 470);
  drawCrate(ctx, 66, 500, 54);
  drawBarrel(ctx, 548, 486);
}

function drawStall(ctx, x, y, w, stripeA, stripeB) {
  // posts + counter
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(x + 8, y + 30, 9, 118); ctx.fillRect(x + w - 17, y + 30, 9, 118);
  rr(ctx, x, y + 104, w, 16, 4); ctx.fillStyle = '#7a4e2c'; ctx.fill();
  ctx.fillStyle = '#65401f'; ctx.fillRect(x + 6, y + 120, w - 12, 34);
  // striped awning: a slanted canopy (narrower at the top) with a
  // scalloped front edge, so it reads as cloth rather than flames
  const stripes = 8, sw = w / stripes, inset = 26;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? stripeB : stripeA;
    const topX = x + inset + (i * (w - inset * 2)) / stripes;
    const topW = (w - inset * 2) / stripes;
    poly(ctx, [
      [topX, y], [topX + topW, y],
      [x + (i + 1) * sw, y + 40], [x + i * sw, y + 40],
    ], ctx.fillStyle);
    ctx.beginPath(); ctx.arc(x + (i + 0.5) * sw, y + 40, sw / 2, 0, Math.PI); ctx.fill();
  }
  line(ctx, x + inset, y, x + w - inset, y, 'rgba(30,18,40,0.55)', 4);
  // hanging mini lanterns under the awning
  for (let i = 0; i < 3; i++) drawLantern(ctx, x + 34 + i * (w - 68) / 2, y + 74, 12, '#f7d154', 'rgba(120,70,10,0.5)');
}

function drawBarrel(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 7, y + 30, x, y + 60);
  ctx.lineTo(x + 44, y + 60); ctx.quadraticCurveTo(x + 51, y + 30, x + 44, y);
  ctx.closePath(); ctx.fillStyle = '#7a4e2c'; ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,10,0.8)'; ctx.lineWidth = 3;
  for (const dy of [10, 30, 50]) { ctx.beginPath(); ctx.moveTo(x - 3, y + dy); ctx.lineTo(x + 47, y + dy); ctx.stroke(); }
  ellipse(ctx, x + 22, y, 22, 6, '#96683c');
}

function drawCat(ctx, x, y) {
  ctx.fillStyle = '#191426';
  ellipse(ctx, x, y + 8, 26, 15, '#191426');               // body
  circle(ctx, x - 24, y - 6, 13, '#191426');               // head
  poly(ctx, [[x - 34, y - 14], [x - 30, y - 28], [x - 22, y - 16]], '#191426'); // ears
  poly(ctx, [[x - 20, y - 16], [x - 13, y - 28], [x - 10, y - 13]], '#191426');
  ctx.beginPath();                                          // tail curl
  ctx.moveTo(x + 24, y + 12);
  ctx.quadraticCurveTo(x + 46, y + 6, x + 40, y - 16);
  ctx.strokeStyle = '#191426'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  circle(ctx, x - 28, y - 8, 2.2, '#ffd98a');               // eyes
  circle(ctx, x - 19, y - 8, 2.2, '#ffd98a');
}

/* ---------- Level 2: Harbor Dawn ---------- */

function drawHarbor(ctx, twin) {
  const rand = seededRandom(2207);
  ctx.fillStyle = vGradient(ctx, [[0, '#2e4a7a'], [0.38, '#e8907c'], [0.62, '#f7c873'], [1, '#f7c873']]);
  ctx.fillRect(0, 0, PANEL_W, 340);
  // sun (difference: plain in ORIGINAL, ringed in TWIN) at 300,128
  glow(ctx, 300, 128, 120, 'rgba(255,214,140,0.45)');
  circle(ctx, 300, 128, 42, '#ffe3a3');
  if (twin) {
    ctx.beginPath(); ctx.arc(300, 128, 56, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 5; ctx.stroke();
  }
  // clouds
  for (const [x, y, s, tone] of [[110, 70, 1, 'rgba(255,220,200,0.8)'], [470, 58, 0.8, 'rgba(255,214,196,0.75)'], [392, 118, 0.62, 'rgba(255,226,205,0.65)'], [70, 150, 0.55, 'rgba(255,226,205,0.55)']]) {
    ellipse(ctx, x, y, 52 * s, 16 * s, tone);
    ellipse(ctx, x - 30 * s, y + 6 * s, 34 * s, 12 * s, tone);
    ellipse(ctx, x + 34 * s, y + 5 * s, 36 * s, 13 * s, tone);
  }
  // gulls (difference: the gull at 214,92 only in ORIGINAL)
  const gull = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y); ctx.quadraticCurveTo(x - 6 * s, y - 10 * s, x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 10 * s, x + 16 * s, y);
    ctx.strokeStyle = '#33415e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
  };
  gull(140, 108, 1); gull(430, 84, 0.85); gull(492, 128, 0.7); gull(258, 60, 0.75);
  if (!twin) gull(214, 92, 1.05);

  // far headland + harbour houses
  poly(ctx, [[0, 340], [0, 300], [150, 278], [300, 306], [470, 284], [600, 312], [600, 340]], '#5a5f8a');
  for (let i = 0; i < 9; i++) {
    const x = 196 + i * 42, y = 292 + (i % 3) * 6;
    ctx.fillStyle = ['#e8d8c8', '#d9b8a6', '#c8d4e0'][i % 3];
    ctx.fillRect(x, y, 30, 34);
    poly(ctx, [[x - 3, y], [x + 15, y - 15], [x + 33, y]], '#8a4a3c');
    drawWindow(ctx, x + 9, y + 10, 12, 14, i % 2 === 0);
  }

  // lighthouse (difference: middle band red -> teal) around 92,196
  poly(ctx, [[58, 340], [72, 150], [112, 150], [126, 340]], '#f2ead8');
  ctx.save();
  ctx.beginPath(); ctx.moveTo(58, 340); ctx.lineTo(72, 150); ctx.lineTo(112, 150); ctx.lineTo(126, 340); ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#c0392b'; ctx.fillRect(50, 252, 90, 34);
  ctx.fillStyle = twin ? '#2bb3a3' : '#c0392b'; ctx.fillRect(50, 182, 90, 34);
  ctx.restore();
  rr(ctx, 66, 128, 52, 24, 4); ctx.fillStyle = '#33415e'; ctx.fill();
  circle(ctx, 92, 140, 9, '#ffe9a8'); glow(ctx, 92, 140, 44, 'rgba(255,230,160,0.5)');
  poly(ctx, [[62, 128], [92, 104], [122, 128]], '#c0392b');
  rr(ctx, 84, 300, 16, 40, 7); ctx.fillStyle = '#33415e'; ctx.fill();

  // harbour flag pole (difference: flag colour) at 468,168
  line(ctx, 468, 128, 468, 302, '#4a3a28', 5);
  poly(ctx, [[468, 130], [520, 148], [468, 168]], twin ? '#2bb3a3' : '#e84a3c');
  circle(ctx, 468, 124, 6, '#f7d154');

  // sea
  ctx.fillStyle = vGradient(ctx, [[0, '#3d6e9e'], [1, '#23456e']], PANEL_H);
  ctx.fillRect(0, 340, PANEL_W, PANEL_H - 340);
  for (let i = 0; i < 70; i++) {
    const x = rand() * PANEL_W, y = 350 + rand() * 195, w = 14 + rand() * 34;
    line(ctx, x, y, x + w, y, `rgba(255,225,180,${0.10 + rand() * 0.22})`, 2.4);
  }
  // sun glitter path
  for (let i = 0; i < 26; i++) {
    const y = 348 + i * 8, w = 20 + rand() * 46;
    line(ctx, 300 - w / 2 + (rand() - 0.5) * 26, y, 300 + w / 2, y, 'rgba(255,214,140,0.5)', 3);
  }

  // tall ship (difference: sail stripe) sail centre ~330,250
  line(ctx, 330, 168, 330, 392, '#4a3a28', 6);
  poly(ctx, [[338, 182], [338, 348], [424, 348]], '#f7f0dd');
  if (!twin) poly(ctx, [[338, 252], [338, 292], [386, 292], [372, 252]], '#e8843c');
  poly(ctx, [[322, 196], [322, 348], [252, 348]], '#efe3c8');
  poly(ctx, [[330, 168], [366, 178], [330, 190]], '#e84a3c');
  poly(ctx, [[238, 392], [442, 392], [412, 434], [268, 434]], '#6d4423');
  ctx.fillStyle = '#54341a'; ctx.fillRect(238, 384, 204, 10);
  for (let i = 0; i < 5; i++) circle(ctx, 282 + i * 32, 410, 7, '#ffd98a');

  // small boat (difference: hull colour) at 176,420
  line(ctx, 176, 348, 176, 424, '#4a3a28', 4);
  poly(ctx, [[182, 356], [182, 420], [228, 420]], '#f7f0dd');
  poly(ctx, [[112, 424], [244, 424], [222, 458], [134, 458]], twin ? '#2e6da4' : '#c0392b');
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(112, 418, 132, 7);

  // buoy (difference: colour) at 512,442
  ellipse(ctx, 372, 510, 30, 7, 'rgba(255,255,255,0.25)');
  poly(ctx, [[352, 496], [392, 496], [382, 468], [362, 468]], twin ? '#f7d154' : '#e84a3c');
  ctx.fillStyle = '#f7f0dd'; ctx.fillRect(357, 480, 30, 8);
  circle(ctx, 372, 462, 7, twin ? '#e84a3c' : '#f7d154');

  // pier + lamp (difference: lamp lit -> dark) at 548,300, dock crates
  ctx.fillStyle = '#5b4630'; ctx.fillRect(396, 470, 204, 14);
  for (let i = 0; i < 6; i++) ctx.fillRect(406 + i * 34, 484, 10, 52);
  for (let i = 0; i < 8; i++) line(ctx, 396 + i * 26, 470, 396 + i * 26, 484, 'rgba(30,20,10,0.5)', 2);
  line(ctx, 548, 300, 548, 470, '#2e2a3a', 6);
  line(ctx, 548, 300, 528, 288, '#2e2a3a', 5);
  circle(ctx, 548, 300, 13, twin ? '#5a6478' : '#ffe9a8');
  if (!twin) glow(ctx, 548, 300, 52, 'rgba(255,230,160,0.45)');
  drawCrate(ctx, 470, 428, 42);
  if (!twin) drawCrate(ctx, 404, 424, 46); // difference: crate vanished in TWIN
  drawBarrel(ctx, 96, 478);
  drawCrate(ctx, 30, 496, 50);
}

/* ---------- Level 3: Garden Conservatory ---------- */

function drawGarden(ctx, twin) {
  const rand = seededRandom(3311);
  ctx.fillStyle = vGradient(ctx, [[0, '#cfe8d8'], [0.6, '#e9f4dc'], [1, '#d8ecc4']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // glass dome arcs + mullions
  ctx.strokeStyle = 'rgba(90,140,130,0.55)'; ctx.lineWidth = 4;
  for (const r of [150, 215, 280]) {
    ctx.beginPath(); ctx.arc(300, 330, r, Math.PI, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i * Math.PI) / 6;
    line(ctx, 300 + Math.cos(a) * 60, 330 + Math.sin(a) * 60,
      300 + Math.cos(a) * 292, 330 + Math.sin(a) * 292, 'rgba(90,140,130,0.4)', 3);
  }
  // sunbeams through the glass
  ctx.fillStyle = 'rgba(255,246,190,0.20)';
  poly(ctx, [[120, 0], [230, 0], [330, 560], [190, 560]], 'rgba(255,246,190,0.16)');
  poly(ctx, [[380, 0], [450, 0], [560, 560], [460, 560]], 'rgba(255,246,190,0.13)');

  // hanging lantern (difference: lit -> dark) at 300,92
  line(ctx, 300, 34, 300, 62, '#4a5a4a', 3);
  drawLantern(ctx, 300, 92, 26, twin ? '#8a968c' : '#f7b955', 'rgba(110,70,20,0.5)');
  if (!twin) glow(ctx, 300, 92, 66, 'rgba(255,205,110,0.4)');

  // back hedge + trees
  ctx.fillStyle = '#7fb069';
  ctx.beginPath(); ctx.ellipse(300, 356, 330, 62, 0, Math.PI, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 40; i++) {
    circle(ctx, rand() * PANEL_W, 306 + rand() * 44, 12 + rand() * 18,
      ['#6aa657', '#8fbf77', '#5d9c4e'][i % 3]);
  }
  drawTree(ctx, 66, 330, 1.05, '#4e8a45');
  drawTree(ctx, 540, 326, 0.95, '#57954c');
  drawTree(ctx, 452, 318, 0.7, '#6aa657');

  // big leaf plant left (difference: one leaf turns gold) at 84,250
  for (let i = 0; i < 7; i++) {
    const a = -2.4 + i * 0.42;
    const gold = twin && i === 3;
    drawLeaf(ctx, 84, 320, a, 86, gold ? '#c9a13c' : '#3f7d3a');
  }
  // fern right
  for (let i = 0; i < 8; i++) drawLeaf(ctx, 522, 330, -2.5 + i * 0.36, 72, '#4e8a45');

  // hanging vines; one flower opens in TWIN at 528,210
  for (const vx of [40, 150, 470, 560]) {
    ctx.beginPath(); ctx.moveTo(vx, 0);
    ctx.quadraticCurveTo(vx + 16, 90, vx - 6, 168 + (vx % 40));
    ctx.strokeStyle = '#5d9c4e'; ctx.lineWidth = 3.5; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const y = 26 + i * 26;
      drawLeaf(ctx, vx + Math.sin(i * 1.7) * 10, y, i % 2 ? 0.7 : 2.4, 26, '#6aa657');
    }
  }
  drawFlower(ctx, 528, 210, twin ? 15 : 6, twin ? '#e86aa8' : '#a8c69a');
  drawFlower(ctx, 44, 150, 11, '#f2a7c3');
  drawFlower(ctx, 158, 104, 10, '#f7d154');

  // little bird (difference: perched left in ORIGINAL, right in TWIN) ~196,176
  line(ctx, 150, 196, 258, 184, '#6d4c2f', 6);
  drawBird(ctx, twin ? 226 : 196, twin ? 170 : 176);

  // butterfly (difference: colour) at 418,150
  drawButterfly(ctx, 418, 150, twin ? '#7d6fd1' : '#f39c3c');
  drawButterfly(ctx, 128, 128, '#e86aa8');

  // lawn + path of stepping stones (one shifts in TWIN) at 356,512
  ctx.fillStyle = vGradient(ctx, [[0, '#a8d08a'], [1, '#7fb069']], PANEL_H);
  ctx.fillRect(0, 400, PANEL_W, PANEL_H - 400);
  // scalloped hedge along the lawn edge so the boundary is not a ruler line
  for (let i = 0; i < 15; i++) {
    circle(ctx, 18 + i * 41, 402 + (i % 2) * 7, 25, i % 2 ? '#8fbf77' : '#7fb069');
  }
  for (let i = 0; i < 60; i++) {
    const x = rand() * PANEL_W, y = 412 + rand() * 140;
    line(ctx, x, y, x + 3, y - 9, 'rgba(70,130,60,0.55)', 2);
  }
  const stones = [[300, 452], [288, 486], [356, 512], [292, 534]];
  stones.forEach(([x, y], i) => {
    const sx = twin && i === 2 ? x + 34 : x;
    ellipse(ctx, sx, y, 34, 13, '#cfd4c2');
    ellipse(ctx, sx - 6, y - 3, 22, 8, '#e2e6d6');
  });

  // fountain (difference: jet shape) centre 300,372
  ellipse(ctx, 300, 428, 96, 24, '#9fc6d8');
  ellipse(ctx, 300, 422, 96, 24, '#c4e2ef');
  ctx.fillStyle = '#b8c4bc'; ctx.fillRect(288, 356, 24, 66);
  ellipse(ctx, 300, 356, 44, 12, '#d5ded4');
  ellipse(ctx, 300, 352, 38, 10, '#c4e2ef');
  circle(ctx, 300, 330, 10, '#b8c4bc');
  ctx.strokeStyle = 'rgba(120,190,225,0.9)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  if (!twin) {
    for (const dx of [-30, -15, 0, 15, 30]) {
      ctx.beginPath(); ctx.moveTo(300, 326);
      ctx.quadraticCurveTo(300 + dx, 300, 300 + dx * 1.9, 350); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.moveTo(300, 326);
    ctx.quadraticCurveTo(268, 268, 236, 348); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(300, 326);
    ctx.quadraticCurveTo(332, 268, 364, 348); ctx.stroke();
    line(ctx, 300, 326, 300, 282, 'rgba(120,190,225,0.9)', 4);
  }
  for (let i = 0; i < 12; i++) circle(ctx, 262 + rand() * 76, 330 + rand() * 26, 2.4, 'rgba(160,215,240,0.9)');

  // rose bed left (difference: rose colour) at 118,420
  ellipse(ctx, 118, 446, 86, 34, '#5d9c4e');
  for (let i = 0; i < 14; i++) {
    const x = 52 + rand() * 132, y = 418 + rand() * 44;
    drawFlower(ctx, x, y, 9, twin ? '#f2e6f7' : '#d93b5e');
  }
  drawFlower(ctx, 118, 420, 13, twin ? '#f2e6f7' : '#d93b5e');
  // mixed bed right
  ellipse(ctx, 486, 440, 84, 32, '#66a657');
  for (let i = 0; i < 14; i++) {
    drawFlower(ctx, 420 + rand() * 132, 414 + rand() * 42, 9,
      ['#f7d154', '#e86aa8', '#f39c3c', '#b39ddb'][i % 4]);
  }

  // pots (difference: one pot missing in TWIN) at 492,470
  drawPot(ctx, 428, 486, 1);
  if (!twin) drawPot(ctx, 492, 470, 1.15);
  drawPot(ctx, 540, 500, 0.9);
  drawPot(ctx, 60, 500, 0.95);

  // watering can (difference: colour) at 150,512
  drawWateringCan(ctx, 150, 512, twin ? '#c0392b' : '#3d7ea6');

  // mushroom (difference: sprouts only in TWIN) at 452,524
  drawMushroom(ctx, 404, 534, 0.8);
  if (twin) drawMushroom(ctx, 452, 524, 1.15);
}

function drawTree(ctx, x, y, s, tone) {
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(x - 7 * s, y - 70 * s, 14 * s, 74 * s);
  circle(ctx, x, y - 108 * s, 46 * s, tone);
  circle(ctx, x - 38 * s, y - 82 * s, 32 * s, tone);
  circle(ctx, x + 38 * s, y - 84 * s, 34 * s, tone);
  circle(ctx, x - 14 * s, y - 122 * s, 16 * s, 'rgba(255,255,255,0.14)');
}
function drawLeaf(ctx, x, y, angle, len, tone) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.24, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.24, 0, 0);
  ctx.fillStyle = tone; ctx.fill();
  line(ctx, 2, 0, len - 4, 0, 'rgba(30,70,30,0.45)', 2);
  ctx.restore();
}
function drawFlower(ctx, x, y, r, tone) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    circle(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, tone);
  }
  circle(ctx, x, y, r * 0.42, '#f7d154');
}
function drawBird(ctx, x, y) {
  ellipse(ctx, x, y, 17, 12, '#4a90c2', -0.25);
  circle(ctx, x + 15, y - 9, 9, '#5aa3d4');
  poly(ctx, [[x + 23, y - 10], [x + 33, y - 6], [x + 23, y - 3]], '#f39c3c');
  circle(ctx, x + 17, y - 11, 2.2, '#1c2b3a');
  ellipse(ctx, x - 2, y - 2, 11, 6, '#35709e', -0.4);
  poly(ctx, [[x - 15, y + 2], [x - 30, y - 4], [x - 27, y + 8]], '#35709e');
  ellipse(ctx, x + 4, y + 5, 9, 6, '#eaf4fb', -0.2);
}
function drawButterfly(ctx, x, y, tone) {
  ellipse(ctx, x - 13, y - 7, 14, 9, tone, -0.6);
  ellipse(ctx, x + 13, y - 7, 14, 9, tone, 0.6);
  ellipse(ctx, x - 10, y + 8, 10, 7, tone, 0.5);
  ellipse(ctx, x + 10, y + 8, 10, 7, tone, -0.5);
  ellipse(ctx, x, y, 3.4, 13, '#33302e');
  ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.quadraticCurveTo(x - 10, y - 24, x - 15, y - 22);
  ctx.moveTo(x, y - 12); ctx.quadraticCurveTo(x + 10, y - 24, x + 15, y - 22);
  ctx.strokeStyle = '#33302e'; ctx.lineWidth = 2; ctx.stroke();
  circle(ctx, x - 14, y - 8, 3, 'rgba(255,255,255,0.7)');
  circle(ctx, x + 14, y - 8, 3, 'rgba(255,255,255,0.7)');
}
function drawPot(ctx, x, y, s) {
  poly(ctx, [[x - 22 * s, y], [x + 22 * s, y], [x + 16 * s, y + 36 * s], [x - 16 * s, y + 36 * s]], '#c96f4a');
  rr(ctx, x - 25 * s, y - 10 * s, 50 * s, 13 * s, 4); ctx.fillStyle = '#b25a38'; ctx.fill();
  for (let i = 0; i < 5; i++) drawLeaf(ctx, x, y - 10 * s, -2.6 + i * 0.55, 34 * s, '#4e8a45');
  drawFlower(ctx, x - 12 * s, y - 30 * s, 8 * s, '#e86aa8');
  drawFlower(ctx, x + 13 * s, y - 26 * s, 7 * s, '#f7d154');
}
function drawWateringCan(ctx, x, y, tone) {
  rr(ctx, x - 26, y - 16, 52, 38, 8); ctx.fillStyle = tone; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 24, y + 8); ctx.lineTo(x - 52, y - 18);
  ctx.lineWidth = 10; ctx.strokeStyle = tone; ctx.lineCap = 'round'; ctx.stroke();
  circle(ctx, x - 55, y - 21, 9, tone);
  ctx.beginPath(); ctx.arc(x + 6, y - 18, 20, Math.PI, Math.PI * 2);
  ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 26, y - 4, 52, 6);
}
function drawMushroom(ctx, x, y, s) {
  rr(ctx, x - 6 * s, y, 12 * s, 18 * s, 5); ctx.fillStyle = '#f2e6d0'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + 2 * s, 18 * s, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#d93b30'; ctx.fill();
  circle(ctx, x - 8 * s, y - 8 * s, 3.4 * s, '#fff');
  circle(ctx, x + 6 * s, y - 12 * s, 2.8 * s, '#fff');
  circle(ctx, x + 11 * s, y - 4 * s, 2.2 * s, '#fff');
}

const SCENE_PAINTERS = { market: drawMarket, harbor: drawHarbor, garden: drawGarden };

/** Paint one panel (ORIGINAL when twin=false, TWIN when true) at the origin. */
export function drawScene(ctx, levelId, twin) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  SCENE_PAINTERS[levelId](ctx, twin);
  ctx.restore();
}
