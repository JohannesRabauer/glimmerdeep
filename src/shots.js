// Glimmerdeep – the pictures of the films: moving shots with a camera, light and depth. The texts are in films.js.
import { drawHero, drawNpc, drawCreature, drawProp, lit, over, NPC_LOOK, LAMPLESS, clothOf, ell as E, poly as P, glow, INK, shade, rgba } from './sprites.js';
import { L } from './i18n.js';
import { cut, setting } from './limelight.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const h1 = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
/** How far along a move is that begins at second a and takes d seconds; soft at both ends. */
const go = (t, a, d) => { const k = clamp((t - a) / d); return k * k * (3 - 2 * k); };
const GUARD = ['ratqueen', 'knollo', 'crab', 'kleckso', 'king'];
// one mood per act: far wall, near wall, floor, light, haze
const MOOD = [
  { far: '#24170f', wall: '#3a2719', near: '#120b07', floor: '#2c1e14', light: '#ffb040', haze: '#ff8a30' },
  { far: '#0e2420', wall: '#1b3d33', near: '#050f0c', floor: '#1a2f20', light: '#7ee58a', haze: '#50c080' },
  { far: '#1c1626', wall: '#342a40', near: '#0b0810', floor: '#2a2432', light: '#ff6b6b', haze: '#c05070' },
  { far: '#0d1a30', wall: '#1d2f4e', near: '#050a14', floor: '#12233a', light: '#5bc8ff', haze: '#4090d0' },
  { far: '#17142c', wall: '#2c2848', near: '#07060f', floor: '#262440', light: '#b78cff', haze: '#7a5ad0' },
];
const at = (c, x, y, s, fn, flip = 1, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s * flip, s); fn(c); c.restore(); };
const guard = (c, a, x, y, s, t, flip = 1) => at(c, x, y, s, () => { cut(c, 1); const l = NPC_LOOK[GUARD[a]]; drawCreature(c, l[0], l[1], t); }, flip);
const hero = (c, x, y, s, o, t, flip = 1, more = {}) => at(c, x, y, s, () => { cut(c, 1); drawHero(c, o.cls || 'knight', { t, face: 1, gear: o.gear || null, ...more }); }, flip);

/** The camera: u pixels per unit, so that about 300 by 190 units always fit (on a phone held upright 205, so nobody gets too small). S.at(k, fn) draws a layer; k 0 = infinitely far away, 1 = where the action is. */
function shot(c, w, h, cam, fn) {
  const u = Math.min(w / (w < h ? 205 : 300), h / 190), z = cam.z || 1, S = { u, X: w / u / 2 + 90, Y: h / u / 2 + 60 };
  S.at = (k, f) => { c.save(); c.translate(w / 2 + (cam.sx || 0) * u * k, h / 2 + (cam.sy || 0) * u * k); const q = u * (1 + (z - 1) * k); c.scale(q, q); c.translate(-(cam.x || 0) * k, -(cam.y || 0) * k); f(S); c.restore(); if (k < 0.9) cut(c); };
  fn(S);
}
/** A quake: seconds since the blow, and how hard. */
const jolt = (t, k = 4, o) => (t < 0 || t > 1.2 || o.calm ? {} : { sx: sin(t * 61) * k * (1 - t / 1.2) ** 2, sy: cos(t * 53) * k * (1 - t / 1.2) ** 2 });
const wash = (c, w, h, col, k) => { if (k <= 0) return; c = over(c); c.globalAlpha = clamp(k); c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalAlpha = 1; };
/** The same drawing as a flat shape: somebody standing against the light. */
let sheet = null;
function shape(c, col, alpha, fn) {
  if (alpha <= 0) return; const cv = c.canvas; sheet ||= document.createElement('canvas'); if (sheet.width !== cv.width || sheet.height !== cv.height) { sheet.width = cv.width; sheet.height = cv.height; }
  const k = sheet.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, sheet.width, sheet.height); k.setTransform(c.getTransform()); fn(k);
  k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-in'; k.globalAlpha = 1; k.fillStyle = col; k.fillRect(0, 0, sheet.width, sheet.height);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.drawImage(sheet, 0, 0); c.restore();
}
function sky(c, w, h, a, b, y = 1) { const g = c.createLinearGradient(0, 0, 0, h * y); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); }
const block = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
/** Rays of light fanning out from a point. */
function rays(c, x, y, r, col, t, k, n = 9) { c = lit(c); c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.12 + h1(i) * 0.5, b = 0.05 + h1(i + 3) * 0.09, g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(col, 0.5 * k * (0.6 + 0.4 * sin(t * 2 + i)))); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a - b) * r, sin(a - b) * r); c.lineTo(cos(a + b) * r, sin(a + b) * r); c.fill(); } c.restore(); }
/** What floats in the air of each act: sparks, spores, glitter, drops, snow. */
function air(c, a, X, Y, t, n = 34) {
  for (let i = 0; i < n; i++) {
    const v = 0.03 + h1(i) * 0.05, k = (t * v + h1(i + 7)) % 1, x = (h1(i + 3) * 2 - 1) * X + sin(t * 0.6 + i) * 9, q = sin(k * Math.PI), r = 0.8 + h1(i + 5) * 1.6;
    if (a === 4) { c.globalAlpha = q * 0.7; E(c, x + k * 40, mix(-Y, Y, k), r * 0.7, r * 0.7, '#dfe8ff', null); } else if (a === 3) { c.globalAlpha = q * 0.5; E(c, x, mix(Y, -Y, k), r, r, null, '#a8dcff', 0.5); } else if (a === 2) { c.globalAlpha = Math.max(0, sin(t * 3 + i * 2)) * 0.8; P(c, [x, mix(Y, -Y, k) - r * 1.6, x + r * 0.7, mix(Y, -Y, k), x, mix(Y, -Y, k) + r * 1.6, x - r * 0.7, mix(Y, -Y, k)], '#ffb0b8', null); } else { c.globalAlpha = 1; glow(c, x, mix(Y, -Y, k), r * 2.4, a ? '#b8f59a' : '#ffb050', q * 0.7); }
  }
  c.globalAlpha = 1;
}
/** Big letters: they strike in, stay, and glow. */
function title(c, w, h, t, from, o, y = 0.7) {
  if (!o.title || t < from) return; c = over(c); const k = clamp((t - from) / 0.28), a = clamp((t - from) / 0.2), main = L(o.title), sub = L(o.title.sub); let px = Math.min(h * 0.17, 88);
  c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const face = (n) => `700 ${n}px "Palatino Linotype", Palatino, Georgia, serif`; c.font = face(px); const wide = c.measureText(main).width; if (wide > w * 0.86) px *= (w * 0.86) / wide;
  c.translate(w / 2, h * y); const s = 1 + (1 - k) ** 2 * 0.7 + (t - from) * 0.006; c.scale(s, s); c.globalAlpha = a; c.font = face(px); c.shadowColor = '#000'; c.shadowBlur = 18; c.lineWidth = px * 0.1; c.strokeStyle = 'rgba(8,4,10,0.85)'; c.lineJoin = 'round'; c.strokeText(main, 0, 0); c.shadowBlur = 0;
  const g = c.createLinearGradient(0, -px * 0.8, 0, px * 0.1); g.addColorStop(0, '#fff0c8'); g.addColorStop(0.5, '#e8b45a'); g.addColorStop(1, '#8a4a1c'); c.fillStyle = g; c.fillText(main, 0, 0);
  if (sub) { const q = clamp((t - from - 0.5) / 0.6); c.globalAlpha = q; const n = Math.max(12, px * 0.32); block(c, -px * 1.6 * q, px * 0.2, px * 3.2 * q, 1.4, '#c8933e'); c.font = `italic ${n}px Georgia, serif`; c.lineWidth = 4; c.strokeText(sub, 0, px * 0.26 + n); c.fillStyle = '#f0dcb8'; c.fillText(sub, 0, px * 0.26 + n); } c.restore();
}

// ------------------------------------------------------------------ places
function shroom(c, x, y, s, col, t, i = 0, lit = 1) { at(c, x, y, s, () => { const b = sin(t * 0.9 + i) * 1.2; P(c, [-5, 0, -3.5, -34, 3.5, -34, 5, 0], shade(col, 0.55), INK, 1.4); c.beginPath(); c.moveTo(-24, -31 + b); c.quadraticCurveTo(-20, -56 + b, 0, -57 + b); c.quadraticCurveTo(20, -56 + b, 24, -31 + b); c.quadraticCurveTo(0, -24 + b, -24, -31 + b); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); for (const [q, v, r] of [[-11, -41, 3.4], [3, -48, 4], [13, -38, 2.6]]) E(c, q, v + b, r, r * 0.8, shade(col, 1.45), null); if (lit) glow(c, 0, -30 + b, 26, '#a8ff9a', 0.2 + 0.08 * sin(t * 1.4 + i)); }); }
function shard(c, x, y, s, col, lean = 0) { at(c, x, y, s, () => { P(c, [-7, 0, -9, -26, -1, -46, 7, -28, 6, 0], col, INK, 1.4); P(c, [-1, -46, -2, -22, 6, 0, 7, -28], shade(col, 0.68), null); P(c, [-9, -26, -1, -46, -2, -22], shade(col, 1.35), null); }, 1, lean); }
/** A tree without leaves; its arms reach the same way every time. */
function tree(c, x, y, s, col) { const arm = (px, py, a, l, n, i) => { const qx = px + cos(a) * l, qy = py + sin(a) * l; P(c, [px, py, qx, qy], null, col, n * 1.7 * s, false); if (n > 1) for (const d of [-1, 1]) arm(qx, qy, a + d * (0.35 + h1(i + d) * 0.35), l * 0.7, n - 1, i * 2 + d + 3); }; arm(x, y, -Math.PI / 2, 26 * s, 4, Math.round(x)); }
function scarecrow(c, x, y, s, t, i) { at(c, x, y, s, () => { P(c, [0, 0, 0, -42], null, '#0c0806', 3, false); P(c, [-19, -31, 19, -32], null, '#0c0806', 3, false); const b = sin(t * 1.8 + i) * 1.6; P(c, [-15, -33, 15, -34, 13, -26, 7, -27, 8 + b, -9, -8 + b, -8, -6, -27, -14, -25], '#0f0a08', null); E(c, 0, -41, 6, 6.6, '#17100b', null); P(c, [-11, -45, 11, -46, 5, -48, 3, -56, -5, -55, -5, -48], '#0c0806', null); E(c, -2, -41, 0.9, 1.1, '#e88a30', null); E(c, 2.4, -41, 0.9, 1.1, '#e88a30', null); }); }
/** The far wall does not move, so it is painted once per screen size and then only pushed about. */
let wallpaper = null, wallKey = '';
function farWall(c, S, paint, key) {
  const { X, Y, u } = S, q = u * 1.1, w = Math.ceil(X * 2 * q), h = Math.ceil(Y * 2 * q); key += '|' + w + '|' + h;
  if (wallKey !== key) { wallpaper ||= document.createElement('canvas'); wallpaper.width = w; wallpaper.height = h; wallKey = key; const k = wallpaper.getContext('2d'); k.setTransform(q, 0, 0, q, X * q, Y * q); paint(k); }
  c.drawImage(wallpaper, -X, -Y, X * 2, Y * 2);
}
/** The hall of each act: a far wall, what stands in it, and the floor. S.at gives them their depth. */
function hall(c, w, h, S, a, t, light = 1) {
  const M = MOOD[a], { X, Y } = S, g = 40; sky(c, w, h, shade(M.far, 0.35), M.far);
  S.at(0.45, () => { // far: arches, caps, seams, shelves, the gate
    glow(c, 0, 0, 170, M.haze, 0.22 * light); farWall(c, S, (c) => {
    if (a === 0) for (let x = -Math.ceil(X / 70) * 70; x <= X; x += 70) { block(c, x - 9, -90, 18, 135, shade(M.wall, 0.75)); c.beginPath(); c.arc(x + 35, -30, 30, Math.PI, 0); c.lineTo(x + 65, 45); c.lineTo(x + 5, 45); c.fillStyle = shade(M.far, 0.55); c.fill(); }
    if (a === 1) for (let i = 0; i < 16; i++) shroom(c, (h1(i) * 2 - 1) * X, 34 + h1(i + 4) * 10, 1.1 + h1(i + 9) * 1.7, shade(['#7a3a5a', '#3a7a6a', '#6a6a3a'][i % 3], 0.55), t, i);
    if (a === 2) { for (let i = 0; i < 15; i++) P(c, [(h1(i) * 2 - 1) * X, -Y, (h1(i) * 2 - 1) * X + 26, -Y, (h1(i) * 2 - 1) * X + 12, -Y + 60 + h1(i + 5) * 70], shade(M.wall, 0.7), null); for (let i = 0; i < 12; i++) shard(c, (h1(i + 20) * 2 - 1) * X, 44, 0.8 + h1(i + 8), i % 3 ? '#5a4470' : '#8a3a50', (h1(i + 2) - 0.5) * 0.8); }
    if (a === 3) for (let x = -Math.ceil(X / 56) * 56; x <= X; x += 56) { block(c, x, -110, 44, 155, shade(M.wall, 0.62)); for (let r = 0; r < 7; r++) { block(c, x + 3, -106 + r * 21, 38, 17, shade(M.far, 0.6)); for (let q = 0; q < 8; q++) if (h1(x + r * 9 + q) > 0.28) block(c, x + 4 + q * 4.5, -104 + r * 21 + h1(q + r + x) * 4, 3.6, 15 - h1(q + r + x) * 4, shade(['#4a3a5a', '#2e5a6a', '#5a4a3a', '#3a4a7a'][(q + r) % 4], 0.8)); } }
    if (a === 4) gate(c, 0, 45, 1, 0, 0); }, 'hall' + a);
  });
  S.at(1, () => { const f = c.createLinearGradient(0, g, 0, Y); f.addColorStop(0, M.floor); f.addColorStop(1, shade(M.floor, 0.35)); setting(c, g, 'dark'); c.fillStyle = f; c.fillRect(-X * 1.5, g, X * 3, Y * 2); c.globalAlpha = 0.35; for (let i = 0; i < 5; i++) block(c, -X * 1.5, g + 4 + i * i * 4.5, X * 3, 0.8 + i * 0.3, shade(M.floor, 0.5)); c.globalAlpha = 1; if (a === 3) for (let i = 0; i < 26; i++) { c.globalAlpha = 0.2 + 0.2 * sin(t * 1.5 + i); block(c, (h1(i) * 2 - 1) * X + sin(t * 0.5 + i) * 6, g + 2 + h1(i + 3) * 50, 14 + h1(i + 6) * 26, 0.9, '#7cc4f0'); } c.globalAlpha = 1; }); cut(c);
}
/** The gate above the Dark. open: 0 shut, 1 a hand's breadth. */
function gate(c, x, y, s, t, open) { at(c, x, y, s, () => {
  P(c, [-84, 0, -84, -110, 0, -168, 84, -110, 84, 0], '#1d1a30', INK, 2); P(c, [-68, 0, -68, -102, 0, -148, 68, -102, 68, 0], '#0c0a16', null); glow(c, 0, -50, 70, '#8a5aff', 0.16 + 0.07 * sin(t * 0.9));
  for (const d of [-1, 1]) { P(c, [d * open * 9, 0, d * open * 9, -148 + open * 6, d * 68, -102, d * 68, 0], '#2a2742', INK, 1.4); for (let i = 1; i < 5; i++) P(c, [d * (4 + open * 9), -i * 26, d * 68, -i * 24], null, '#4a466a', 2, false); for (let i = 0; i < 4; i++) E(c, d * 58, -12 - i * 24, 2, 2, '#6a6690', null); E(c, d * (13 + open * 9), -52, 6, 6, null, '#a8925a', 2); }
}); }
/** What stands close to the camera, dark and out of focus. */
function front(c, S, a) { const M = MOOD[a], { X, Y } = S; if (X < 215) return; S.at(1.5, () => { for (const d of [-1, 1]) { const x = d * (X * 0.66 - 24); if (a === 1) { P(c, [x - 9, Y, x - 6, -20, x + 6, -20, x + 9, Y], M.near, null); E(c, x, -26, 46, 20, M.near, null); } else if (a === 2) { for (let i = 0; i < 4; i++) P(c, [x + d * i * 13 - 9, Y, x + d * i * 13 - 4, 10 - i * 26, x + d * i * 13 + 9, Y], M.near, null); } else block(c, d > 0 ? x : x - 70, -Y, 70, Y * 2, M.near); } }); }
/** The whole party walks in: this hero first, friends behind. */
function party(c, o, x, y, s, t, walk) { const l = o.crew && o.crew.length ? o.crew : [o]; l.slice(0, 4).map((q, i) => [q, i]).reverse().forEach(([q, i]) => hero(c, x - i * 25 * s, y - (i % 2) * 6 * s, s, q, t + i * 0.7, 1, { moving: walk })); }

// ------------------------------------------------------------------ the shots
const SHOTS = {
  // the open country of an act, wide, while the party crosses the ridge
  land(c, w, h, t, o) {
    const a = o.a, cam = { x: mix(-46, 60, go(t, 0, 15)), y: mix(-16, 4, go(t, 0, 5)), z: mix(1.12, 1, go(t, 0, 6)) }, C = [['#241a30', '#c0683a'], ['#0c2226', '#5a8a62'], ['#1a1428', '#a04a58'], ['#0a1630', '#4a7a9a'], ['#141c38', '#8a9cc4']][a];
    sky(c, w, h, C[0], C[1], 0.72); const dark = shade(C[0], 0.5), hill = (S, k, y, amp, col, seed) => S.at(k, () => { c.fillStyle = col; c.beginPath(); c.moveTo(-S.X * 1.6, S.Y * 2); for (let x = -S.X * 1.6; x <= S.X * 1.6; x += 7) c.lineTo(x, y - Math.abs(sin(x * 0.013 + seed)) * amp - (a === 2 || a === 4 ? Math.abs(((x * 0.045 + seed * 3) % 2 + 2) % 2 - 1) * amp * 0.9 : sin(x * 0.04 + seed * 2) * amp * 0.18)); c.lineTo(S.X * 1.6, S.Y * 2); c.fill(); });
    shot(c, w, h, cam, (S) => {
      S.at(0.1, () => { E(c, 62, -34, 17, 17, ['#ffb060', '#d8f0b0', '#ff9a90', '#cfeaff', '#f0f4ff'][a], null); glow(c, 62, -34, 90, C[1], 0.7); });
      for (let i = 0; i < 6; i++) S.at(0.2, () => { c.globalAlpha = 0.16; E(c, ((h1(i) * 2 - 1) * S.X + t * (2 + i * 0.6) + S.X * 3) % (S.X * 2.4) - S.X * 1.2, -62 + h1(i + 5) * 52, 46 + h1(i + 2) * 40, 4 + h1(i + 7) * 5, '#fff0e8', null); c.globalAlpha = 1; });
      hill(S, 0.25, 8, 34, shade(C[1], 0.55), 1); hill(S, 0.5, 26, 22, shade(C[1], 0.33), 4);
      S.at(0.5, () => { for (let i = 0; i < 11; i++) { const x = (h1(i + 30) * 2 - 1) * S.X * 1.2, y = 22 + h1(i) * 8; if (a === 0 && i % 4 === 0) at(c, x, y, 0.7, () => { P(c, [-12, 0, -8, -40, 8, -40, 12, 0], shade(C[0], 0.8), null); at(c, 0, -38, 1, () => { for (let q = 0; q < 4; q++) P(c, [0, 0, cos(t * 0.3 + q * 1.571) * 28, sin(t * 0.3 + q * 1.571) * 28], null, shade(C[0], 0.8), 3, false); }); }); else if (a === 1) shape(c, shade(C[0], 0.95), 1, (k) => shroom(k, x, y, 1 + h1(i + 2) * 1.4, '#444', t, i, 0)); else if (a === 2) shard(c, x, y + 4, 0.7 + h1(i + 2), i % 2 ? '#6a3448' : '#4a3658', h1(i) - 0.5); else if (a === 3) { tree(c, x, y + 10, 0.7, shade(C[0], 0.8)); } else if (a === 4 && i < 6) P(c, [x - 13, y, x, y - 40, x + 13, y], shade(C[0], 0.9), null); } });
      if (a === 3) S.at(0.75, () => { block(c, -S.X * 1.5, 24, S.X * 3, 80, '#12304a'); for (let i = 0; i < 20; i++) { c.globalAlpha = 0.25 + 0.2 * sin(t + i); block(c, (h1(i) * 2 - 1) * S.X, 27 + h1(i + 3) * 26, 26, 1, '#9ad0f0'); } c.globalAlpha = 1; at(c, 74, 30 + sin(t) * 1.4, 1, () => { P(c, [-24, 0, 24, 0], null, '#0a121e', 3.4, false); P(c, [-24, -9, 24, -9], null, '#0a121e', 3.4, false); P(c, [-20, -9, -20, 4], null, '#0a121e', 2.4, false); P(c, [20, -9, 20, 4], null, '#0a121e', 2.4, false); }, 1, sin(t * 0.8) * 0.06); P(c, [-30, 40, -30, -22, -16, -22], null, '#0a121e', 3, false); E(c, -16, -17, 3, 4, '#ffd890', null); glow(c, -16, -17, 30 + sin(t * 5) * 2, '#ffc060', 0.8); });
      hill(S, 1, 52, a === 3 ? 6 : 9, dark, 2);
      S.at(1, () => {
        const y = (x) => 52 - Math.abs(sin(x * 0.013 + 2)) * (a === 3 ? 6 : 9) - (a === 2 || a === 4 ? Math.abs(((x * 0.045 + 6) % 2 + 2) % 2 - 1) * 8 : sin(x * 0.04 + 4) * 1.6), hx = mix(-62, 74, clamp(t / 15));
        if (a === 0) { for (let i = 0; i < 150; i++) { const x = (i / 150 * 2 - 1) * S.X * 1.3, b = sin(t * 1.4 + x * 0.05) * 3; P(c, [x, y(x) + 6, x + b * 0.4, y(x) - 5, x + b, y(x) - 11 - h1(i) * 6], null, i % 3 ? '#1a1014' : '#3a2018', 1.2, false); } for (const [x, i] of [[-112, 0], [-24, 1], [46, 2], [128, 3]]) scarecrow(c, x, y(x) + 3, 0.95, t, i); }
        if (a === 1) for (let i = 0; i < 9; i++) { const x = hx - 14 - i * 11, k = clamp(t * 0.5 - i * 0.12 + 1); if (x > -140) shroom(c, x, y(x) + 2 + (i % 2) * 2, 0.22 * k, '#c05a6a', t, i); }
        if (a === 2) for (let i = 0; i < 9; i++) { const x = (h1(i + 50) * 2 - 1) * S.X; shard(c, x, y(x) + 6, 0.5 + h1(i) * 0.7, '#8a3a52', h1(i + 4) - 0.5); glow(c, x, y(x) - 18, 12, '#ff8a9a', Math.max(0, sin(t * 2 + i * 2)) * 0.8); }
        if (a === 4) for (let i = 0; i < 26; i++) { const x = -170 + i * 11; E(c, x, y(x) + 5 + (i % 2) * 3, 3, 1.2, '#04060e', null); }
        shape(c, shade(dark, 0.5), 1, (k) => party(k, o, hx, y(hx) + 3, 0.85, t * 0.8, true)); glow(c, hx + 15, y(hx) - 16, 11 + sin(t * 6), '#ffb060', 0.9); glow(c, hx + 15, y(hx) - 16, 30, '#ffb060', 0.22);
      });
      S.at(1.7, () => { if (a === 1) shroom(c, -S.X * 0.62, 118, 3.2, '#0a1614', t, 0, 0); else if (a === 3) tree(c, S.X * 0.6, 120, 3, '#04080e'); else if (a === 0) for (let i = 0; i < 24; i++) { const x = (h1(i) * 2 - 1) * S.X; P(c, [x, 120, x + sin(t * 1.2 + i) * 6, 58 + h1(i + 1) * 18], null, '#0a0608', 2.4, false); } });
      S.at(1.2, () => air(c, a === 2 ? 2 : a, S.X, S.Y, t, a === 4 ? 90 : 26));
    });
    title(c, w, h, t, 1.6, o, w < h ? 0.34 : 0.27);
  },
  // the way down: a dark opening, the party small before it, the camera sinking in after them
  door(c, w, h, t, o) {
    const a = o.a, M = MOOD[a], k = go(t, 0, 9);
    shot(c, w, h, { z: mix(1, 1.42, k), y: mix(-10, 4, k) }, (S) => {
      sky(c, w, h, '#050409', shade(M.far, 0.8));
      S.at(0.8, () => { for (let r = 0; r < 12; r++) for (let x = -Math.ceil(S.X / 26) - 1; x <= S.X / 26 + 1; x++) block(c, x * 26 + (r % 2) * 13, -Y0(S) + r * 15 - 40, 25, 14, shade(M.wall, 0.42 + h1(x * 7 + r) * 0.2)); });
      S.at(1, () => {
        block(c, -S.X * 1.5, 42, S.X * 3, S.Y * 2, shade(M.floor, 0.6)); c.beginPath(); c.moveTo(-40, 42); c.lineTo(-40, -28); c.quadraticCurveTo(0, -78, 40, -28); c.lineTo(40, 42); c.closePath(); const g = c.createLinearGradient(0, -60, 0, 42); g.addColorStop(0, '#000'); g.addColorStop(1, shade(M.far, 0.7)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(M.wall, 1.15); c.lineWidth = 9; c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
        glow(c, 0, 24, 46, M.light, 0.3 + 0.1 * sin(t * 1.4));
        for (let i = 0; i < 5; i++) P(c, [-34 + i * 5, 42 - i * 7, 34 - i * 5, 42 - i * 7], null, shade(M.wall, 1.1 - i * 0.18), 2.6, false);
        if (a === 0) for (const d of [-1, 1]) at(c, d * 42, 42, 1, () => { P(c, [0, 0, 0, -72, 20, -62, 20, 9], '#4a3222', INK, 1.6); P(c, [2, -50, 18, -44], null, '#20242c', 3, false); P(c, [2, -14, 18, -6], null, '#20242c', 3, false); for (let i = 0; i < 5; i++) P(c, [5 + i * 2.4, -36 - h1(i) * 5, 7 + i * 2.2, -20 + h1(i + 2) * 6], null, '#d8b890', 0.9, false); }, d);
        if (a === 1) for (const [x, q, i] of [[-62, 1.1, 0], [58, 1.4, 1], [82, 0.7, 2], [-86, 0.8, 3]]) shroom(c, x, 46, q, i % 2 ? '#7a3a5a' : '#3a7a6a', t, i);
        if (a === 2) { P(c, [-46, -30, -92, -30], null, '#4a3826', 4, false); P(c, [46, -30, 92, -30], null, '#4a3826', 4, false); for (let i = 0; i < 12; i++) at(c, (i < 6 ? -90 : 46) + (i % 6) * 8.6, -28, 0.86, () => { const b = sin(t * 1.1 + i) * 0.6; P(c, [-4, 0, 4, 0, 5 + b, 24, -5 + b, 24], ['#5a4630', '#48505e', '#5e3a30'][i % 3], INK, 1); P(c, [-4, 2, -6 + b, 16], null, INK, 1.8, false); }); }
        if (a === 3) { at(c, 60, -8, 1, () => { P(c, [-15, 0, 15, 0, 15, -17, -15, -17], '#6a5438', INK, 1.4); c.fillStyle = '#e8dcc0'; c.font = 'italic 7px Georgia, serif'; c.textAlign = 'center'; c.fillText(L({ de: 'Ruhe', en: 'Silence,' }), 0, -10); c.fillText(L({ de: 'bitte.', en: 'please.' }), 0, -3); }, 1, 0.07); c.globalAlpha = 0.72; block(c, -S.X * 1.5, 47, S.X * 3, S.Y * 2, '#0e2a44'); c.globalAlpha = 1; for (let i = 0; i < 16; i++) { c.globalAlpha = 0.3 + 0.25 * sin(t * 1.4 + i); block(c, (h1(i) * 2 - 1) * S.X, 49 + h1(i + 4) * 34, 24, 0.9, '#8ac8f0'); } c.globalAlpha = 1; }
        if (a === 4) for (let i = 0; i < 14; i++) at(c, (i < 7 ? -118 : 52) + (i % 7) * 10, -10, 1, () => { P(c, [-2, 0, -2, -14, 2, -14, 2, 0], i % 2 ? '#7a745e' : '#8a8468', INK, 0.8); glow(c, 0, -17, 7 + sin(t * 7 + i), '#ffd890', 0.8); });
        glow(c, 13, 34 - 12 * go(t, 2, 6), 44 + sin(t * 6) * 2, '#ffb060', 0.6); shape(c, '#030205', 1, (q) => party(q, o, -2 + 11 * (Math.min(4, (o.crew || [1]).length || 1) - 1), 62 - 12 * go(t, 2, 6), 0.95 - 0.2 * go(t, 2, 6), t * 0.7, t > 2)); glow(c, 16, 38 - 12 * go(t, 2, 6), 10 + sin(t * 6), '#ffc880', 0.7);
      });
      S.at(1.3, () => air(c, a, S.X, S.Y, t, 26));
    });
    title(c, w, h, t, 2, o, 0.26);
  },
  // into the guardian's hall: a long drift past the pillars, the party tiny at the far side
  hall(c, w, h, t, o) {
    const a = o.a, k = go(t, 0, 7.5), big = a === 4;
    shot(c, w, h, { x: mix(-66, 18, k), z: mix(1, big ? 1.12 : 1.3, k), y: mix(-8, 6, k) }, (S) => {
      hall(c, w, h, S, a, t); const M = MOOD[a];
      S.at(1, () => {
        glow(c, 66, 20, 76, M.light, 0.4 + 0.08 * sin(t * 2)); 
        if (a === 0) { for (let i = 0; i < 12; i++) { const x = 34 + h1(i) * 74; E(c, x, 42 + h1(i + 3) * 8, 13, 7, shade('#6a5230', 0.6 + h1(i + 1) * 0.5), INK, 1); } glow(c, 68, 34, 34, '#ffb040', 0.7); }
        if (a === 1) { for (let r = 0; r < 4; r++) { E(c, 70, 46 + r * 8, 52, 3.4, '#33241a', null); for (let i = 0; i < 9; i++) P(c, [24 + i * 11, 46 + r * 8, 24 + i * 11 + sin(t + i) * 1, 39 + r * 8], null, '#8fe04a', 1.4, false); } P(c, [16, 42, 126, 42], null, '#d8ccb0', 0.7, false); P(c, [16, 75, 126, 75], null, '#d8ccb0', 0.7, false); for (const [x, y] of [[16, 42], [126, 42], [16, 75], [126, 75]]) P(c, [x, y + 5, x, y - 8], null, '#a88a5a', 1.8, false); }
        if (a === 2) { for (let i = 0; i < 6; i++) man(c, 26 + i * 17, 44, 0.86, t, i, 0.5); glow(c, 60, 0, 26, '#ffc070', 0.6); E(c, 60, 0, 2.6, 3.4, '#ffe0a0', INK, 1); }
        if (a === 3) { P(c, [48, 48, 52, 14, 88, 14, 92, 48], '#33283a', INK, 1.6); P(c, [44, 14, 96, 14, 92, 7, 48, 7], '#4a3a50', INK, 1.6); P(c, [58, 7, 70, 4, 82, 7, 70, 9], '#e8e0cc', INK, 1); at(c, 74, 5, 1, () => { const q = sin(t * 13) * 3; P(c, [q, 0, 10 + q, -19, 6 + q, -20], '#dfe8f4', INK, 0.8); }); glow(c, 72, 2, 32, '#5bc8ff', 0.6); }
        if (a === 4) { shape(c, '#04030a', 0.96, (q) => guard(q, 4, 30, 48, 0.62, t * 0.4, -1)); glow(c, 13, 13, 14, '#c79aff', 0.7); }
        party(c, o, mix(-112, big ? -42 : -34, clamp(t / 6.5)), 58, big ? 0.62 : 0.86, t, t < 6.5);
        glow(c, mix(-102, big ? -34 : -24, clamp(t / 6.5)), 40, 40, '#ffb060', 0.35);
      });
      S.at(1.15, () => air(c, a, S.X, S.Y, t)); front(c, S, a);
    });
    wash(c, w, h, '#000', 1 - t / 0.9);
  },
  // act 1: eyes in the dark, more and more, and two that are far too big
  eyes(c, w, h, t, o) {
    sky(c, w, h, '#020101', '#140a05'); const up = go(t, 3.1, 2.2);
    shot(c, w, h, { z: mix(1.25, 1, go(t, 0.5, 5)), ...jolt(t - 4.6, 1.5, o) }, (S) => {
      S.at(1, () => {
        glow(c, 0, 60, 120, '#ff8030', 0.12 + 0.2 * up); shape(c, '#0b0603', up, (q) => guard(q, 0, 0, 74 - 14 * up, 2.05, t));
        for (let i = 0; i < 90; i++) { const from = 0.7 + (i ? 0.8 + h1(i) * 3 : 0); if (t < from) continue; const x = i ? (h1(i + 11) * 2 - 1) * S.X * 0.92 : -30, y = i ? 74 - h1(i + 40) * 70 : 48, r = 0.7 + h1(i + 5) * 0.8, b = sin(t * 0.9 + i * 5) > 0.95 ? 0.1 : clamp((t - from) * 5); if (Math.hypot(x, (y - 10) * 1.1) < 54 * up) continue; for (const d of [-1, 1]) { glow(c, x + d * r * 2.2, y, r * 4, '#ff5030', 0.55 * b); E(c, x + d * r * 2.2, y, r, r * b, '#ffb070', null); } }
        const b = clamp((t - 4.1) * 4); if (b) for (const x of [24, 45]) { glow(c, x, 4, 17, '#ff6a20', 0.9 * b); E(c, x, 4, 4.6, 3.2 * b, '#ffd070', null); E(c, x, 4, 1.1, 2.8 * b, '#200800', null); }
      }); });
  },
  // act 2: the spade, the hand, and the bed that gets up
  bed(c, w, h, t, o) {
    const up = go(t, 3.4, 2.4);
    shot(c, w, h, { z: mix(1.7, 1.05, go(t, 2.4, 3)), x: mix(-26, 0, go(t, 2.4, 3)), y: mix(26, 6, go(t, 2.4, 3)), ...jolt(t - 4.2, 2, o) }, (S) => {
      hall(c, w, h, S, 1, t, 0.8);
      S.at(1, () => {
        glow(c, 20, 20, 120, '#7ee58a', 0.16 + 0.3 * up); guard(c, 1, 22, 108 - 54 * up, 1.75, t); E(c, 22, 72, 92, 17, '#241810', null); for (let i = 0; i < 40; i++) { const x = 22 + (h1(i) * 2 - 1) * 86; E(c, x, 60 + h1(i + 2) * 18, 4 + h1(i + 1) * 6, 3, i % 2 ? '#33231a' : '#3e2b1f', null); }
        for (let i = 0; i < 15; i++) { const x = 22 + (h1(i + 60) * 2 - 1) * 80, y = 60 + h1(i + 9) * 16, g = go(t, i * 0.12, 1.4) * (1 - up * 0.3); P(c, [x, y, x + sin(t * 2 + i) * 1.5, y - 13 * g], null, '#7ad04a', 1.6, false); E(c, x + 3, y - 10 * g, 3.4 * g, 1.6 * g, '#8fe04a', INK, 0.7); }
        at(c, -36, 66, 1, () => { P(c, [0, 4, 0, -46], null, INK, 5, false); P(c, [0, 4, 0, -46], null, '#8a6238', 2.8, false); P(c, [-6, -46, 6, -46], null, '#6a4828', 4, false); P(c, [-7, 3, -7, -9, 7, -9, 7, 3], '#8a93a4', INK, 1.3); for (let i = 0; i < 4; i++) P(c, [6, -34 + i * 3, -4, -35 + i * 3], null, INK, 3.4, false); for (let i = 0; i < 4; i++) P(c, [6, -34 + i * 3, -4, -35 + i * 3], null, '#7a9a5a', 2.2, false); P(c, [6, -30, 15, -20, 18 + sin(t) * 0.6, 4], null, INK, 6.5, false); P(c, [6, -30, 15, -20, 18 + sin(t) * 0.6, 4], null, '#5a7a48', 4, false); E(c, 14, -23, 2.4, 1.3, '#e07a9a', INK, 0.8); });
        for (let i = 0; i < 26; i++) { const k = (t - 3.4 - h1(i) * 0.8) / 1.2; if (k > 0 && k < 1) E(c, 22 + (h1(i + 3) * 2 - 1) * 60, 58 - sin(k * Math.PI) * (20 + h1(i + 6) * 46), 2.4, 1.9, '#4a3324', INK, 0.6); }
      }); S.at(1.2, () => air(c, 1, S.X, S.Y, t)); front(c, S, 1);
    });
  },
  // act 3: a row of men who have become part of the seam, and one who has not finished turning
  shift(c, w, h, t, o) {
    const pan = go(t, 0, 3.6), turn = go(t, 4, 1);
    shot(c, w, h, { x: mix(-84, 62, pan), z: mix(1.35, 1.6, go(t, 3.4, 1.6)), y: 16, ...jolt(t - 4.6, 2.4, o) }, (S) => {
      hall(c, w, h, S, 2, t, 0.8);
      S.at(1, () => { for (let i = 0; i < 12; i++) shard(c, -150 + i * 30, 40, 0.8 + h1(i) * 0.6, i % 2 ? '#7a3a52' : '#54406a', (h1(i + 3) - 0.5) * 0.5); for (let i = 0; i < 6; i++) man(c, -126 + i * 29, 52, 1.18, t, i, 1);
        glow(c, mix(-110, 60, pan), 16, 62, '#ffb060', 0.42); glow(c, 72, 20, 60, '#ff5060', 0.5 * turn); shape(c, '#0c0710', 1 - turn * 0.75, (q) => guard(q, 2, 72, 60, 1.25, t, turn > 0.5 ? -1 : 1)); if (turn > 0.3) { c.globalAlpha = clamp((turn - 0.3) * 1.4); guard(c, 2, 72, 60, 1.25, t, -1); c.globalAlpha = 1; } });
      S.at(1.15, () => air(c, 2, S.X, S.Y, t, 50)); front(c, S, 2);
    });
  },
  // act 4: the register fills with a name, and then the ink gets up
  book(c, w, h, t, o) {
    sky(c, w, h, '#03060d', '#0e2036'); const rise = go(t, 4.3, 2.2), nm = String(o.who || '…');
    shot(c, w, h, { z: mix(1.3, 1.02, go(t, 3.6, 2.6)), y: mix(46, 12, go(t, 3.6, 2.6)), x: mix(-12, 0, go(t, 0, 3)) }, (S) => {
      S.at(0.4, () => { glow(c, 0, -10, 150, '#3a8ad0', 0.25 + 0.15 * rise); }); S.at(1, () => {
        shape(c, '#050912', rise, (q) => guard(q, 3, 0, 44, 1.9 * (0.4 + 0.6 * rise), t)); for (const d of [-1, 1]) { glow(c, d * 7 + 3, -39, 12, '#8adcff', rise > 0.9 ? 0.9 : 0); }
        P(c, [-116, 34, 116, 34, 150, 110, -150, 110], '#2e2230', INK, 2); for (const d of [-1, 1]) { P(c, [0, 32, d * 78, 26, d * 96, 82, 0, 90], '#d8ccae', INK, 1.6); for (let i = 0; i < 7; i++) if (d < 0 || i < 2) P(c, [d * 10, 39 + i * 6.4, d * (62 + i * 3.4 - h1(i + d) * 22), 36 + i * 6.4], null, '#6a5a50', 1.1, false); } P(c, [0, 32, 0, 90], null, '#8a7a60', 1.6, false);
        const n = clamp((t - 0.6) / 3) * nm.length, x0 = 12; c.save(); c.font = 'italic 15px "Palatino Linotype", Georgia, serif'; c.textAlign = 'left'; c.fillStyle = '#1a2440'; const wide = Math.min(1, 70 / Math.max(1, c.measureText(nm).width)); c.translate(x0, 66); c.scale(wide, 1); c.fillText(nm.slice(0, Math.floor(n)), 0, 0); const pen = x0 + c.measureText(nm.slice(0, Math.floor(n))).width * wide; c.restore();
        at(c, pen + 2, 64 + sin(t * 17) * (t < 3.6 ? 1.6 : 0), 1, () => { P(c, [0, 0, 9, -18, 24, -42, 31, -46, 27, -32, 13, -14], '#e8eef8', INK, 1.1); P(c, [0, 0, 28, -43], null, '#8a9ab0', 0.9, false); });
        for (let i = 0; i < 9; i++) { const k = go(t, 3.6 + i * 0.1, 1.6); P(c, [x0 + i * 8, 67, x0 + i * 8 + sin(i) * 6, 67 + 20 * k, x0 + i * 8 + sin(i) * 9, 67 + 40 * k], null, '#0a1024', 2.6 * k + 0.01, false); }
        for (let i = 0; i < 12; i++) { const k = (t * 0.1 + h1(i)) % 1; at(c, (h1(i + 4) * 2 - 1) * S.X, mix(80, -110, k), 0.9, () => P(c, [-6, -4, 6, -5, 7, 4, -6, 5], '#b8c4d0', INK, 0.7), 1, t * 0.4 + i); }
      }); S.at(1.3, () => air(c, 3, S.X, S.Y, t, 30));
    });
  },
  // the man at the wall. n: how much he has heard by now
  wall(c, w, h, t, o) {
    const n = o.n || 0, k = go(t, 0, 7), turn = n >= 2 ? go(t, n === 4 ? 3.6 : 2.8, 0.7) : 0; sky(c, w, h, '#05040b', '#17132a');
    shot(c, w, h, { x: mix(-34, 8, k), z: mix(1.02, 1.32, k), y: 4 }, (S) => {
      S.at(0.9, () => {
        for (let r = -9; r < 7; r++) for (let x = -9; x < 9; x++) block(c, x * 34 + (r % 2) * 17, r * 17 - 4, 33, 16, shade('#2a2642', 0.72 + h1(x * 3 + r * 7) * 0.3));
        const full = n >= 1; for (let r = 0; r < 15; r++) for (let q = 0; q < 26; q++) { const x = -196 + q * 13, y = -108 + r * 10.5; if ((x > (full ? 8 : -12) && x < 60 && y > -40) || x > (n === 1 ? 62 : 86) || h1(q * 5 + r) < 0.05) continue; c.globalAlpha = 0.5 + h1(q + r * 3) * 0.4; for (let i = 0; i < 4; i++) P(c, [x + i * 2.1, y, x + i * 2.1 + h1(i + q) - 0.5, y + 7], null, '#a8a0d0', 0.9, false); P(c, [x - 1, y + 5.6, x + 8, y + 1.4], null, '#a8a0d0', 0.9, false); } c.globalAlpha = 1;
      });
      S.at(1, () => {
        block(c, -S.X * 1.5, 56, S.X * 3, S.Y * 2, '#0e0c18'); glow(c, 52, 10, 96, '#b78cff', 0.34 + 0.05 * sin(t * 4)); const p = clamp((t - 0.9) / 1.7); if (n < 3 || n === 4) { P(c, [72, -10, 72 + sin(9) * 0.6, -10 + 20 * p], null, '#e8dcff', 1.6, false); if (p > 0 && p < 1) for (let i = 0; i < 4; i++) E(c, 72 + (h1(Math.floor(t * 12) + i) - 0.5) * 9, 10 * p + h1(i + Math.floor(t * 12)) * 12, 0.8, 0.8, '#ffe0b0', null); }
        const who = (q) => guard(q, 4, 40, 62, 1.5, t * (n < 3 ? 0.4 : 0.8), turn > 0.5 ? -1 : 1); if (n < 4) shape(c, '#07050d', 1, who); else { shape(c, '#07050d', 1 - turn, who); c.globalAlpha = turn; if (turn) who(c); c.globalAlpha = 1; }
        if (n < 3) { P(c, [58, 14, 66, 4, 71, -8 + 18 * p + sin(t * 20) * (p > 0 && p < 1 ? 0.6 : 0)], null, '#07050d', 7, false); } if (turn > 0.5 && n < 4) for (const x of [34, 42]) { glow(c, x, 14, 7, '#c79aff', (turn - 0.5) * 2); E(c, x, 14, 1.6, 0.9, '#f0e0ff', null); }
        if (n === 3) glow(c, 40, 20, 40 + 60 * go(t, 3, 1.4), '#b78cff', 0.6 * go(t, 3, 1.4));
      }); S.at(1.3, () => air(c, 4, S.X, S.Y, t, 22));
    }); wash(c, w, h, '#000', 1 - t / 0.8);
  },
  // the guardian fills the picture: first a shape against the light, then the whole of it
  face(c, w, h, t, o) {
    const a = o.a, M = MOOD[a], b = go(t, 1.35, 0.35), z = mix(1, 1.14, go(t, 0, 1.4)) + (t > 1.5 ? 0.16 * Math.exp(-(t - 1.5) * 3) : 0) + t * 0.008; sky(c, w, h, '#020104', shade(M.far, 0.9));
    shot(c, w, h, { z, ...jolt(t - 1.5, 7, o) }, (S) => {
      S.at(0.3, () => { glow(c, 0, 0, 170, M.light, 0.3 + 0.45 * b); rays(c, 0, -4, 260, M.light, t, 0.45 + 0.6 * b, 11); });
      S.at(1, () => { const s = [2.5, 1.95, 2.1, 1.95, 1.9][a], y = [66, 70, 70, 70, 74][a]; E(c, 0, y, 78, 13, 'rgba(0,0,0,0.6)', null); guard(c, a, 0, y, s, t * (1 + b)); shape(c, '#030206', 1 - b, (q) => guard(q, a, 0, y, s, t)); });
      S.at(1.4, () => air(c, a, S.X, S.Y, t * 2.4, 46));
    }); if (!o.calm) wash(c, w, h, '#fff', 0.75 * (1 - Math.abs(t - 1.5) / 0.16)); title(c, w, h, t, 1.75, o, 0.83);
  },
  // the flame leaves whoever it had burned into
  burst(c, w, h, t, o) {
    const a = o.a, M = MOOD[a], pow = go(t, 0.2, 1.7), out = clamp((t - 1.95) / 2.6); 
    shot(c, w, h, { z: mix(1.1, 1.4, pow) - 0.35 * go(t, 2, 1.2), y: 6 - 14 * go(t, 2, 2), ...(t < 1.95 && !o.calm ? { sx: sin(t * 70) * pow * 1.8, sy: cos(t * 63) * pow * 1.8 } : jolt(t - 1.95, 6, o)) }, (S) => {
      hall(c, w, h, S, a, t, 0.5);
      S.at(1, () => {
        glow(c, 0, 10, 60 + 70 * pow, M.light, 0.3 + 0.5 * pow * (1 - out)); guard(c, a, 0, 60 + 3 * out, 1.62, t * (t < 1.95 ? 1.6 : 0.3)); if (t > 1.95) shape(c, '#07060c', 0.35 * out, (q) => guard(q, a, 0, 63, 1.62, t * 0.3));
        if (t < 2) { rays(c, 0, 14, 150, M.light, t * 3, pow * 1.5, 13); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { let x = 0, y = 14, q = (i / 8) * TAU + h1(i); const l = [x, y]; for (let j = 0; j < 4; j++) { q += (h1(i * 5 + j) - 0.5) * 1.3; x += cos(q) * 9 * pow; y += sin(q) * 10 * pow; l.push(x, y); } P(c, l, null, shade(M.light, 1.5), 1.8, false); } c.restore(); }
        if (t > 1.95) { const fy = mix(14, -46, 1 - (1 - out) ** 3), fx = sin(out * 5) * 7; for (let i = 0; i < 46; i++) { const q = h1(i) * TAU, v = 30 + h1(i + 4) * 120, d = 1 - (1 - out) ** 2, x = cos(q) * v * d, y = 14 + sin(q) * v * 0.6 * d + 46 * out * out; c.globalAlpha = 1 - out; const r = 1.4 + h1(i + 8) * 3; if (a === 2) shard(c, x, y, r * 0.11, '#b04a62', q); else if (a === 3) at(c, x, y, r * 0.3, () => P(c, [-6, -4, 6, -5, 7, 4, -6, 5], i % 2 ? '#0c1428' : '#d8e0e8', INK, 0.8), 1, q + out * 4); else E(c, x, y, r, r * 0.7, [['#ffb050', '#5a3a2a'], ['#e07a9a', '#6a9a4a'], 0, 0, ['#8a7ab0', '#dfe8ff']][a][i % 2], INK, 0.5); } c.globalAlpha = 1; rays(c, fx, fy, 130, M.light, t, 0.8); flame(c, fx, fy, 6, t, M.light); }
      }); S.at(1.3, () => air(c, a, S.X, S.Y, t)); }); if (!o.calm) wash(c, w, h, '#fff', 0.95 * (1 - Math.abs(t - 2) / 0.3)); else wash(c, w, h, M.light, 0.4 * (1 - Math.abs(t - 2) / 0.5));
  },
  brood(c, w, h, t, o) { after(c, w, h, t, o, 0, (S) => { const n = 60; for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, k = go(t, h1(i) * 3.4, 2.4), q = h1(i + 6) * TAU, r = 24 + h1(i + 9) * 58, x = mix(d * (S.X + 20), cos(q) * r, k), y = 58 + sin(q) * r * 0.22; if (y < 58) small(c, x, y, 0.72 + h1(i + 2) * 0.35, t + i, k < 1, d > 0 ? -1 : 1); } guard(c, 0, 0, 60, 1.05, t * 0.25); for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, k = go(t, h1(i) * 3.4, 2.4), q = h1(i + 6) * TAU, r = 24 + h1(i + 9) * 58, x = mix(d * (S.X + 20), cos(q) * r, k), y = 58 + sin(q) * r * 0.22; if (y >= 58) small(c, x, y, 0.72 + h1(i + 2) * 0.35, t + i, k < 1, d > 0 ? -1 : 1); } }); },
  bloom(c, w, h, t, o) { after(c, w, h, t, o, 1, () => { at(c, 0, 60, 1, () => drawNpc(c, 'knollo', t * 0.5)); for (let i = 0; i < 34; i++) { const s = h1(i) * 4, k = clamp((t - s) / 1.8), q = h1(i + 3) * TAU, r = h1(i + 7) * 26, x = cos(q) * r + k * (h1(i + 1) - 0.5) * 46, y = mix(34 + sin(q) * 26, 62 + h1(i + 5) * 12, k * k); at(c, x, y, 0.8 + h1(i + 2) * 0.7, () => { if (i % 3) for (let j = 0; j < 5; j++) E(c, cos(j * 1.257) * 2.6, sin(j * 1.257) * 2.6, 1.9, 1.5, i % 2 ? '#e07a9a' : '#e8b0c8', INK, 0.4); else P(c, [-8, 0, -2, -3, 4, 1, 9, -2], null, '#4a7a3a', 2, false); }, 1, k * 5 + i); } }); },
  shell(c, w, h, t, o) { after(c, w, h, t, o, 2, () => { const open = go(t, 0.7, 0.5) * 0.4 + go(t, 1.9, 0.6) * 0.6; for (let i = 0; i < 6; i++) man(c, -118 + i * 16 + (i > 2 ? 142 : 0), 46, 0.72, t, i, 0.4); at(c, 0, 60, 1.15, () => { drawNpc(c, 'crab', t * 0.5); }); glow(c, 0, 26, 40, '#ffb0a0', 0.5 * open * (1 - go(t, 3, 2))); for (let i = 0; i < 18; i++) { const q = (i / 18) * TAU, r = 17 + h1(i) * 9, k = clamp((t - (i % 2 ? 0.75 : 1.95)) / 1.1), v = 26 + h1(i + 4) * 48; shard(c, cos(q) * (r + v * k), mix(42 + sin(q) * r * 0.9, 68 + h1(i + 2) * 8, k * k) - sin(k * Math.PI) * 16, 0.46 + h1(i + 7) * 0.24, i % 3 ? '#a04458' : '#d06a76', q + k * 3); } }); },
  quiet(c, w, h, t, o) { after(c, w, h, t, o, 3, () => { at(c, 0, 56, 1.08, () => drawNpc(c, 'kleckso', t * 0.4)); for (let i = 0; i < 26; i++) { const k = clamp(t / (4 + h1(i) * 3)), x = (h1(i + 3) * 2 - 1) * 130 + sin(t + i) * 7 * (1 - k); at(c, x, mix(-90 - h1(i + 8) * 40, 58 + h1(i + 2) * 20, k), 0.9 + h1(i + 5) * 0.5, () => P(c, [-6, -4, 6, -5, 7, 4, -6, 5], '#d8dfe4', INK, 0.8), 1, sin(t * 0.8 + i) * 0.6 * (1 - k * 0.8) + i); } for (const [d, x] of [[1, -52], [2.8, 40], [4.6, 72]]) { const k = clamp((t - d) / 1.6); if (t > d - 0.6 && t < d) E(c, x, mix(-60, 64, clamp((t - d + 0.6) / 0.6) ** 2), 0.9, 2.2, '#bfe8ff', null); if (k > 0 && k < 1) { c.globalAlpha = 1 - k; E(c, x, 64, 22 * k, 5 * k, null, '#bfe8ff', 1); E(c, x, 64, 13 * k, 3 * k, null, '#bfe8ff', 0.8); c.globalAlpha = 1; } } }); },
  staff(c, w, h, t, o) { after(c, w, h, t, o, 4, () => { const k = clamp((t - 0.9) / 0.65) ** 2, b = t > 1.55 && t < 1.95 ? Math.sin((t - 1.55) / 0.4 * Math.PI) * 0.1 : 0; at(c, -14, 62, 1.2, () => { c.beginPath(); c.rect(-60, -90, 76, 110); c.clip(); drawNpc(c, 'king', t * 0.4, LAMPLESS); }); at(c, 9, 64, 1.12, () => { P(c, [0, 0, 0, -62, 8, -66, 10, -60], null, INK, 5, false); P(c, [0, 0, 0, -62, 8, -66, 10, -60], null, '#5e5468', 2.6, false); E(c, 10, -55, 3, 4, '#1a1626', INK, 1.2); glow(c, 10, -55, 12, '#c79aff', 0.8 * (1 - go(t, 2, 2))); }, 1, k * 1.5 - b); if (t > 1.55) for (let i = 0; i < 12; i++) { const q = clamp((t - 1.55) / 0.9); c.globalAlpha = (1 - q) * 0.6; E(c, 34 + (h1(i) - 0.3) * 80 * q, 66 - h1(i + 3) * 14 * q, 5 + 6 * q, 3 + 3 * q, '#8a86a8', null); } c.globalAlpha = 1; }); },
  // the hero holds the flame up, and the dark draws back
  lift(c, w, h, t, o) {
    const a = o.a, M = MOOD[a], up = go(t, 0.7, 1.5), li = go(t, 1.6, 1.4);
    shot(c, w, h, { z: mix(1.75, 1.15, go(t, 1.2, 3.4)), y: mix(26, -4, go(t, 0.6, 2.4)) }, (S) => {
      hall(c, w, h, S, a, t, 0.3 + li); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.72 * (1 - li); c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
      S.at(1, () => {
        const fx = 14, fy = mix(34, -27, up); glow(c, fx, fy, 60 + 130 * li, M.light, 0.3 + 0.35 * li); rays(c, fx, fy, 60 + 200 * li, M.light, t, 0.4 + 0.7 * li, 12); E(c, 0, 62, 26, 6, 'rgba(0,0,0,0.5)', null);
        const l = (o.crew || []).slice(1, 4); l.forEach((q, i) => hero(c, [-52, 58, -84][i], 58, 1.15, q, t + i, i === 1 ? -1 : 1, { calm: 1 }));
        hero(c, 0, 60, 1.45, o, t, 1, { calm: 1 }); P(c, [10, 28, 16, 14, fx, fy + 7], null, INK, 9 * clamp(up * 3), false); const q = clothOf(o.cls); P(c, [10, 28, 16, 14, fx, fy + 7], null, q.cloth, 5 * clamp(up * 3), false); if (up > 0.2) E(c, fx, fy + 8, 4.2, 4, q.style === 'mask' ? q.cloth : q.skin, INK, 1.8); flame(c, fx, fy, a === 4 ? 4.5 : 6.5, t, M.light);
        if (a === 1) { const g = go(t, 2.6, 1.6); P(c, [-7, 58, -11, 50 - 4 * g], null, '#7ad04a', 1.8 * g + 0.01, false); E(c, -14, 47 - 3 * g, 5 * g, 2.6 * g, '#8fe04a', INK, 0.8); } if (a === 3) for (let i = 0; i < 70; i++) { const k = (t * 1.3 + h1(i)) % 1; c.globalAlpha = 0.5 * li; const x = (h1(i + 3) * 2 - 1) * S.X; P(c, [x, mix(-S.Y, S.Y, k), x - 1.5, mix(-S.Y, S.Y, k) + 9], null, '#a8dcff', 0.9, false); } c.globalAlpha = 1;
      }); S.at(1.25, () => air(c, a, S.X, S.Y, t * (1 + li), 46));
    });
  },
  // behind the gate: something very large looks out once more
  eye(c, w, h, t, o) {
    sky(c, w, h, '#000', '#07040f'); const op = go(t, 0.5, 1) * (1 - go(t, 3.6, 2.4)), look = sin(t * 1.1) * 9 * clamp(t - 1.4);
    shot(c, w, h, { z: mix(1.25, 0.98, go(t, 0, 7)), ...jolt(t - 0.6, 2, o) }, (S) => {
      S.at(0.8, () => {
        const X = 128, Y = 46 * op; glow(c, 0, 0, 180, '#7a3ae0', 0.5 * op); c.save(); c.beginPath(); c.moveTo(-X, 6); c.quadraticCurveTo(0, 6 - Y * 2, X, 6); c.quadraticCurveTo(0, 6 + Y * 1.7, -X, 6); c.closePath(); const g = c.createRadialGradient(look, 0, 4, look, 0, 120); g.addColorStop(0, '#f0c8ff'); g.addColorStop(0.18, '#b05aff'); g.addColorStop(0.5, '#4a1a90'); g.addColorStop(1, '#0c0418'); c.fillStyle = g; c.fill(); c.clip();
        for (let i = 0; i < 44; i++) { const q = (i / 44) * TAU + sin(t * 0.3) * 0.1; P(c, [look + cos(q) * 13, sin(q) * 19, look + cos(q) * (40 + h1(i) * 18), sin(q) * (40 + h1(i) * 18)], null, i % 2 ? 'rgba(240,190,255,0.35)' : 'rgba(30,6,60,0.5)', 1.6, false); } E(c, look, 0, 7 + 2 * sin(t * 1.7), 40, '#05010a', null); E(c, look - 12, -14, 5, 3.4, 'rgba(255,255,255,0.75)', null); c.restore();
        c.beginPath(); c.moveTo(-X - 10, 6); c.quadraticCurveTo(0, 6 - Y * 2, X + 10, 6); c.strokeStyle = '#1c0f30'; c.lineWidth = 9; c.stroke(); c.beginPath(); c.moveTo(-X - 10, 6); c.quadraticCurveTo(0, 6 + Y * 1.7, X + 10, 6); c.stroke();
      });
      S.at(1.05, () => { const g = 34 - 26 * go(t, 5, 1.6); for (const d of [-1, 1]) { const x = d * (S.X * 0.34 + g); block(c, d > 0 ? x : x - S.X * 2, -S.Y * 2, S.X * 2, S.Y * 4, '#0a0812'); for (let i = -4; i < 5; i++) block(c, d > 0 ? x + 4 : x - S.X * 2 - 4, i * 34, S.X * 2, 4, '#1a1628'); block(c, d > 0 ? x : x - 3, -S.Y * 2, 3, S.Y * 4, '#3a2f5a'); } });
      S.at(1.3, () => shape(c, '#020104', 1, (q) => party(q, o, 8, 92, 0.8, t, false)));
    });
  },
};
const Y0 = (S) => Math.min(S.Y, 130);
/** A miner the seam has grown through. */
function man(c, x, y, s, t, i, lit) { at(c, x, y, s, () => { P(c, [-8, 0, -9, -25, 0, -31, 9, -25, 8, 0], '#4a3a58', INK, 1.4); E(c, 0, -34, 7, 7, '#5e4a6c', INK, 1.4); P(c, [-8.6, -36, -5, -43, 5, -43, 8.6, -36], '#3a3244', INK, 1.4); E(c, 5, -39.6, 1.8, 1.8, '#ffd890', INK, 0.8); glow(c, 5, -39.6, 7, '#ffd890', 0.3 + 0.2 * sin(t * 2 + i * 3)); P(c, [8, -22, 15, -30], null, INK, 6, false); P(c, [8, -22, 15, -30], null, '#4a3a58', 3.4, false); P(c, [15, -20, 17, -44], null, '#6a5038', 2.4, false); P(c, [9, -42, 17, -45, 25, -41], null, '#8a93a4', 2.8, false); for (let j = 0; j < 4; j++) shard(c, (h1(i * 4 + j) - 0.5) * 17, -4 - h1(i + j * 3) * 20, 0.2 + h1(i * 2 + j) * 0.2, j % 2 ? '#e07a88' : '#b0506a', (h1(j + i) - 0.5) * 2); glow(c, (h1(i) - 0.5) * 12, -20, 12, '#ff9aa8', Math.max(0, sin(t * 1.8 + i * 1.7)) * 0.7 * lit); }); }
function small(c, x, y, s, t, run, flip) { at(c, x, y - (run ? Math.abs(sin(t * 12)) * 1.6 : 0), s, () => { P(c, [-8, 0, -6, -6, 2, -7, 9, -3, 8, 0], '#4a3a32', INK, 1); E(c, 1, -7, 2, 2, '#6a5046', INK, 0.8); P(c, [-8, -1, -14, -3 + sin(t * (run ? 8 : 1)) * 2], null, '#8a6a5e', 1.4, false); E(c, 5.6, -3.6, 0.8, run ? 0.8 : 0.3, '#1a0c08', null); }, flip); }
/** The minute after the fight: quiet light, the camera backing away. */
function after(c, w, h, t, o, a, fn) { shot(c, w, h, { z: mix(1.85, 1.35, go(t, 0, 6.5)), y: mix(28, 14, go(t, 0, 6.5)) }, (S) => { hall(c, w, h, S, a, t, 0.7); S.at(1, () => { glow(c, 0, 20, 110, MOOD[a].light, 0.2); fn(S); }); S.at(1.25, () => air(c, a, S.X, S.Y, t * 0.6, 24)); front(c, S, a); }); wash(c, w, h, '#fff', o.calm ? 0 : 0.8 - t * 1.4); }
function flame(c, x, y, r, t, col) { glow(c, x, y, r * 7, col, 0.6); glow(c, x, y, r * 2.6, '#ffffff', 0.8); c.beginPath(); const b = sin(t * 11) * 0.8; c.moveTo(x, y - r * 2.3 - b); c.bezierCurveTo(x + r * 0.5, y - r, x + r * 1.2, y - r * 0.4, x + r * 0.9, y + r * 0.5); c.bezierCurveTo(x + r * 0.5, y + r * 1.2, x - r * 0.5, y + r * 1.2, x - r * 0.9, y + r * 0.5); c.bezierCurveTo(x - r * 1.2, y - r * 0.3, x - r * 0.3, y - r * 0.9, x, y - r * 2.3 - b); c.fillStyle = col; c.fill(); E(c, x, y + r * 0.2, r * 0.45, r * 0.7, '#fffbe8', null); }

export const SHOT_NAMES = Object.keys(SHOTS);
/** Paints one shot. o: the shot from films.js, and { cls, gear, crew, who, calm } */
export function paintShot(c, w, h, t, o) { const a = MOOD[o.a] ? o.a : 0; if (Object.hasOwn(SHOTS, o.scene)) SHOTS[o.scene](c, w, h, t, { ...o, a }); }
