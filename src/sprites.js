// Glimmerdeep – everything is drawn with canvas shapes, no image files.
// All sprites are drawn with the origin at the feet.
import { ACTS } from './data.js';
import { legendOf } from './relics.js';
import { beasts } from './beasts.js';
import { scenery } from './scenery.js';
import * as CAST from './cast.js';
import { models, gait, has, newFrame } from './models.js';
export { models, gait, newFrame };
export const { GIANT, LAMPLESS, buried } = CAST;
/** Is there a 3D model for this kind (and is it loaded)? */
export const modelled = (shape) => CAST.knows(shape), people3D = () => has('man'), lies = (shape) => CAST.falls(shape);
/** Draws a monster as a model, with its lights. Answers false if there is none. */
export const figure = (c, shape, col, t, o = {}) => CAST.creature(c, shape, col, t, o, o.dark ? null : (x, y, r, q, p) => glow(c, x, y, r, q, p));

export const TW = 64, TH = 32, WH = 38, LOW = 10;
export const iso = (x, y) => [(x - y) * 32, (x + y) * 16];
export const INK = '#0e0a16';
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- colour helpers
const rgb = (h) => (typeof h !== 'string' ? [200, 192, 180] : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); // a missing colour must never cost the whole picture
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** k < 1 darkens, k > 1 lightens. */
export function shade(h, k) { const [r, g, b] = rgb(h); return k <= 1 ? hex(r * k, g * k, b * k) : hex(r + (255 - r) * (k - 1), g + (255 - g) * (k - 1), b + (255 - b) * (k - 1)); }
/** Pulls a colour toward grey and darkens it: turns the bright palettes into stone and gloom. */
export function grim(h, sat = 0.55, val = 0.62) { const [r, g, b] = rgb(h), m = (r + g + b) / 3; return hex((m + (r - m) * sat) * val, (m + (g - m) * sat) * val, (m + (b - m) * sat) * val * 1.06); }
export const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };

// ---------------------------------------------------------------- primitives
function E(c, x, y, rx, ry, fill, stroke = INK, lw = 2) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function P(c, pts, fill, stroke = INK, lw = 2, close = true) {
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (close) c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
function RR(c, x, y, w, h, r, fill, stroke = INK, lw = 2) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
/** A pointed glint: n = 4 gives a spark, n = 5 a star. */
function star(c, x, y, r, fill, stroke = INK, n = 4, rot = 0) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * 0.38 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); }
}
/** Soft additive glow. */
let glows = null; // while a figure is painted on a sheet of its own: the lights it carries
/** While the painter (look.js) is at work, figures are drawn on a layer of their own. Rings on the ground, light and writing do not belong to the figure, so they go to other layers. */
export const stage = { on: null };
const via = (c, to) => { if (!stage.on || c !== stage.on.stand) return c; const d = stage.on[to], t = c.getTransform(), k = to === 'top' ? 1 / stage.on.k : 1; d.setTransform(t.a * k, t.b * k, t.c * k, t.d * k, t.e * k, t.f * k); d.globalAlpha = to === 'top' ? 1 : c.globalAlpha; d.globalCompositeOperation = 'source-over'; return d; };
export const under = (c) => via(c, 'marks'), over = (c) => via(c, 'top'), lit = (c) => via(c, 'glow');
function glow(c, x, y, r, col, a = 0.5) {
  if (glows && c === stage.on.stand) { glows.push([c.getTransform(), x, y, r, col, a, c.globalAlpha]); return; }
  c = lit(c); if (stage.on && stage.on.hear && c === stage.on.glow) stage.on.hear(c, x, y, r, col, a);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalCompositeOperation = op;
}
/** A flickering flame, base at (x, y). */
function flame(c, x, y, s, col, t) {
  const w = Math.sin(t * 13 + x) * 1.2 * s, h = (9 + Math.sin(t * 17 + y) * 1.5) * s;
  c.beginPath(); c.moveTo(x - 4 * s, y); c.quadraticCurveTo(x - 5 * s, y - h * 0.5, x + w, y - h); c.quadraticCurveTo(x + 5 * s, y - h * 0.5, x + 4 * s, y); c.quadraticCurveTo(x, y + 3 * s, x - 4 * s, y);
  c.fillStyle = col; c.fill(); c.strokeStyle = shade(col, 0.5); c.lineWidth = 1; c.stroke();
  c.beginPath(); c.moveTo(x - 2 * s, y); c.quadraticCurveTo(x - 2 * s, y - h * 0.3, x + w * 0.5, y - h * 0.6); c.quadraticCurveTo(x + 2 * s, y - h * 0.3, x + 2 * s, y); c.fillStyle = shade(col, 1.7); c.fill();
}
/** Jagged lightning from a to b. */
export function bolt(c, x1, y1, x2, y2, col, seed = 0, lw = 2) {
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 14));
  const pts = [x1, y1];
  for (let i = 1; i < n; i++) { const k = i / n, j = Math.sin(seed * 91 + i * 12.9898) * 43758.5; const o = ((j - Math.floor(j)) - 0.5) * 12; pts.push(x1 + (x2 - x1) * k - (y2 - y1) / n * o * 0.08 * n / 3 + o * 0.4, y1 + (y2 - y1) * k + o); }
  pts.push(x2, y2);
  const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
  P(c, pts, null, rgba(col, 0.45), lw * 3.5, false); P(c, pts, null, '#ffffff', lw, false);
  c.globalCompositeOperation = op;
}
/** Menacing glowing eyes. */
function eyesG(c, x, y, gap, col = '#ffcf3a', s = 2) {
  for (const d of [-1, 1]) {
    const ex = x + d * gap;
    P(c, [ex - s * 1.3, y + s * 0.6 * d, ex + s * 1.3, y - s * 0.6 * d, ex + s * 0.9, y + s, ex - s * 0.9, y + s], col, INK, 1);
    E(c, ex + 0.3, y + s * 0.25, s * 0.3, s * 0.5, INK, null);
  }
  glow(c, x, y, s * 5, col, 0.35);
}
/** Plain human eyes for heroes and villagers. */
function eyesH(c, x, y, gap, s = 1.5, calm = false) {
  if (calm) { E(c, x - gap, y, s, s * 1.2, INK, null); E(c, x + gap, y, s, s * 1.2, INK, null); P(c, [x - gap - 2.4, y - 3.2, x - gap + 2, y - 3.2], null, INK, 1.2, false); P(c, [x + gap - 2, y - 3.2, x + gap + 2.4, y - 3.2], null, INK, 1.2, false); return; }
  // fierce: narrowed eyes under heavy brows that slant down towards the nose
  E(c, x - gap, y + 1, s * 1.1, s * 0.95, INK, null); E(c, x + gap, y + 1, s * 1.1, s * 0.95, INK, null);
  P(c, [x - gap - 3.2, y - 3, x - gap + 2.8, y + 0.2], null, INK, 2.3, false); P(c, [x + gap - 2.8, y + 0.2, x + gap + 3.2, y - 3], null, INK, 2.3, false);
}
/** What makes each hero's face their own: scars, paint, beard. Drawn over the skin, under the hair. */
function faceMark(c, cls, C) {
  switch (cls) {
    case 'necro': E(c, -0.6, -32.6, 2.6, 1.5, 'rgba(70,20,90,0.35)', null); E(c, 6.6, -32.6, 2.6, 1.5, 'rgba(70,20,90,0.35)', null); P(c, [1.4, -29.2, 5, -29.6], null, '#3a1a3a', 1.3, false); break;
    case 'knight': E(c, 3, -29, 5.5, 2.6, 'rgba(70,45,30,0.35)', null); P(c, [5.4, -41, 8, -31.5], null, '#b0564a', 1.2, false); P(c, [1.2, -29.2, 5.4, -29.2], null, INK, 1.5, false); break;
    case 'monk': P(c, [-2.5, -31, 8.5, -31, 7, -25.5, 3, -23, -1, -25.5], C.hair); P(c, [1, -29.6, 5, -29.6], null, '#e8d8c8', 1.1, false); break;
    case 'sorc': P(c, [1.4, -29.6, 5.4, -29.6], null, INK, 1.4, false); break;
    case 'shifter': P(c, [-2.5, -32.6, 1, -30.6], null, '#a8302a', 1.5, false); P(c, [-2.5, -30.4, 0.4, -28.8], null, '#a8302a', 1.5, false); P(c, [5.6, -30.6, 8.6, -32.6], null, '#a8302a', 1.5, false); teeth(c, 3.2, -30.2, 2.4, 3); break;
    case 'rogue': P(c, [-1.6, -31.5, 1.4, -29.4], null, '#b0564a', 1.1, false); P(c, [1.6, -29.3, 3.6, -29.3, 5.6, -30.6], null, INK, 1.3, false); break;
  }
}
function teeth(c, x, y, w, n = 4, col = '#efe6d2') { const pts = [x - w, y]; for (let i = 0; i < n; i++) { const a = x - w + (2 * w * (i + 0.5)) / n, b = x - w + (2 * w * (i + 1)) / n; pts.push(a, y + 3, b, y); } P(c, pts, col, INK, 1); }
export function shadow(c, r) { if (stage.on && c === stage.on.stand) return; E(c, 0, 0, r, r * 0.45, 'rgba(0,0,0,0.42)', null); }

// ---------------------------------------------------------------- tiles
function cv(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }
/** A wall torch; side -1 hangs on the left face, 1 on the right face of a wall block. */
export function drawTorch(c, side, t, fire = '#ff9a3a') {
  c.save(); c.translate(side * 16, -14);
  P(c, [0, 0, side * 3, -8], null, INK, 4, false); P(c, [0, 0, side * 3, -8], null, '#5a4a3a', 2, false);
  flame(c, side * 3, -9, 1, fire, t); glow(c, side * 3, -14, 16, fire === '#ff9a3a' ? '#ffb060' : fire, 0.55);
  c.restore();
}

// ---------------------------------------------------------------- heroes
const STEEL = '#aab2c2', LEATHER = '#6b4a32', BONE = '#e9e2cf', WOOD = '#5e4330';
const HERO = {
  necro: { cloth: '#3d2a5c', trim: '#9a7bd6', skin: '#d6c6bd', hair: '#e4e0ee', style: 'long', shoe: '#1c1628' },
  knight: { cloth: '#6e2e2a', trim: '#d0a04a', skin: '#e0b89a', hair: '#5a3a26', style: 'short', shoe: '#2c2420', cape: '#7c2a26', shield: 1 },
  monk: { cloth: '#9a5a1e', trim: '#e0b060', skin: '#d8a888', hair: '#2a2028', style: 'bald', shoe: '#4a3020', band: '#a8302a' },
  sorc: { cloth: '#24407c', trim: '#8cc8ff', skin: '#e6c4a8', hair: '#d8b04a', style: 'long', shoe: '#18243c' },
  shifter: { cloth: '#34583a', trim: '#9ad070', skin: '#d0a686', hair: '#3a2a20', style: 'wild', shoe: '#2a2018' },
  rogue: { cloth: '#27504c', trim: '#c8a050', skin: '#e0ba9c', hair: '#8a3a24', style: 'tail', shoe: '#2c2018', mask: 0 },
  ninja: { cloth: '#23263a', trim: '#b03038', skin: '#d8b090', hair: '#15161f', style: 'mask', shoe: '#12131c' },
};
export const RAR_GLOW = [null, '#6aa8ff', '#ffd84d', '#ff8a3a'];
const ELEMENT = { dmg: '#ff7a3a', hp: '#7ee58a', armor: '#c3cad8', crit: '#ffe86a', haste: '#9be8ff', move: '#9be8ff', cdr: '#b78cff', gold: '#ffd84d', leech: '#e0354a' };
/** The colour a weapon (or any item) glows in; null for plain gear. */
export function itemGlow(it) {
  if (!it || !it.rar) return null;
  const leg = legendOf(it); if (leg) return leg.col;
  return ELEMENT[it.adj] || RAR_GLOW[it.rar];
}

// weapons: drawn pointing up from the hand at (0, 0); g = glow colour or null, r = rarity
const blade = (c, pts, g, t) => { P(c, pts, '#cdd4e0'); if (g) { c.save(); c.globalAlpha = 0.5 + Math.sin(t * 6) * 0.15; P(c, pts, g, null); c.restore(); } };
const WEAPON = {
  necro: [
    (c, t, g) => { P(c, [0, 6, 0, -22], null, INK, 5, false); P(c, [0, 6, 0, -22], null, BONE, 2.5, false); E(c, 0, -26, 5, 5, BONE); E(c, -1.8, -26.5, 1.3, 1.5, g || INK, null); E(c, 1.8, -26.5, 1.3, 1.5, g || INK, null); P(c, [-2, -22.5, 2, -22.5], null, INK, 1, false); },
    (c, t, g) => { P(c, [0, 8, 0, -26], null, INK, 4.5, false); P(c, [0, 8, 0, -26], null, WOOD, 2, false); blade(c, [-1, -26, 5, -30, 11, -28, 16, -19, 10, -23.5, 5, -24, -1, -21.5], g, t); },
  ],
  knight: [
    (c, t, g) => { blade(c, [-2.5, -4, -2.5, -25, 0, -30, 2.5, -25, 2.5, -4], g, t); P(c, [0, -6, 0, -24], null, 'rgba(0,0,0,0.25)', 1, false); RR(c, -7, -5, 14, 3.5, 1.5, '#8a6a3a'); RR(c, -1.5, -2, 3, 7, 1.2, WOOD); },
    (c, t, g) => { P(c, [0, 8, 0, -27], null, INK, 4.5, false); P(c, [0, 8, 0, -27], null, WOOD, 2, false); for (const d of [1, -1]) { const k = d > 0 ? 1 : 0.72; blade(c, [d, -23, 4 * d * k, -24, 8 * d * k, -29, 10.5 * d * k, -24.5, 11 * d * k, -20, 10.5 * d * k, -15.5, 8 * d * k, -11, 4 * d * k, -16, d, -17], g, t); P(c, [8.4 * d * k, -25.5, 8.8 * d * k, -20, 8.4 * d * k, -14.5], null, 'rgba(0,0,0,0.22)', 1, false); } RR(c, -2, -23.5, 4, 7, 1, '#7d8494', INK, 1.2); },
  ],
  monk: [
    (c, t, g) => { E(c, 0, 0, 5, 5, '#d8cfc0'); P(c, [-4, -2, 4, 1], null, '#8a8070', 1.3, false); P(c, [-4, 1, 3, 4], null, '#8a8070', 1.3, false); if (g) glow(c, 0, 0, 10, g, 0.6); },
    (c, t, g) => { E(c, 0, 0, 5.5, 5.5, STEEL); for (let i = -1; i <= 1; i++) P(c, [i * 3 - 1.2, -4.5, i * 3, -9, i * 3 + 1.2, -4.5], '#cdd4e0', INK, 1); if (g) glow(c, 0, -3, 10, g, 0.6); },
  ],
  sorc: [
    (c, t, g) => { P(c, [0, 8, 0, -20], null, INK, 4.5, false); P(c, [0, 8, 0, -20], null, WOOD, 2, false); P(c, [-4, -19, 0, -15, 4, -19], null, INK, 2, false); const col = g || '#8cc8ff'; P(c, [0, -32, 4, -25, 0, -19, -4, -25], col, INK, 1.5); glow(c, 0, -25, 12, col, 0.6); bolt(c, 0, -25, Math.sin(t * 9) * 9, -36 + Math.cos(t * 7) * 4, col, Math.floor(t * 12), 1); },
    (c, t, g) => { P(c, [0, 6, 0, -16], null, INK, 4.5, false); P(c, [0, 6, 0, -16], null, '#8a8fa0', 2, false); const col = g || '#b78cff'; E(c, 0, -21, 5.5, 5.5, shade(col, 0.6)); P(c, [-2.5, -23, 0, -18.5, 2.5, -24], null, col, 1.5, false); glow(c, 0, -21, 12, col, 0.6); },
  ],
  shifter: [
    (c, t, g) => { P(c, [0, 8, -1, -8, 2, -24], null, INK, 5, false); P(c, [0, 8, -1, -8, 2, -24], null, '#4a3a26', 2.5, false); P(c, [-1, -4, -5, -8], null, INK, 2, false); P(c, [1, -14, 5, -18], null, INK, 2, false); P(c, [2, -24, 6, -30, 7, -23], g || '#7ab85a', INK, 1.2); if (g) glow(c, 4, -26, 9, g, 0.6); },
    (c, t, g) => { P(c, [0, 8, 0, -20], null, INK, 4.5, false); P(c, [0, 8, 0, -20], null, WOOD, 2, false); E(c, 0, -24, 4.5, 4.5, BONE); E(c, -1.5, -24.5, 1.1, 1.3, g || INK, null); E(c, 1.5, -24.5, 1.1, 1.3, g || INK, null); P(c, [-1.5, -18.5, -3.5, -12], null, '#a8302a', 1.8, false); P(c, [1.5, -18.5, 4, -12.5], null, '#d0a04a', 1.8, false); },
  ],
  rogue: [
    // held level, pointing forward
    (c, t, g) => { P(c, [5, -9, -1, 0, 5, 9], null, '#d8d0c0', 1, false); RR(c, -6, -2.2, 17, 4.4, 1.5, WOOD, INK, 1.6); P(c, [5, -9, 9.5, -5, 11, 0, 9.5, 5, 5, 9], null, INK, 4.2, false); P(c, [5, -9, 9.5, -5, 11, 0, 9.5, 5, 5, 9], null, '#8a8fa0', 2, false); P(c, [0, -0.6, 16, -0.6], null, INK, 3, false); P(c, [0, -0.6, 16, -0.6], null, g || '#e4e8f0', 1.5, false); if (g) glow(c, 13, 0, 8, g, 0.6); },
    (c, t, g) => { blade(c, [-2, -3, -1.5, -15, 0, -19, 1.5, -15, 2, -3], g, t); RR(c, -3.5, -4, 7, 2.5, 1, '#8a6a3a'); RR(c, -1.3, -2, 2.6, 6, 1, INK); },
  ],
  ninja: [
    (c, t, g) => { blade(c, [-1.5, -3, -1.8, -24, 0.5, -30, 1.8, -24, 1.5, -3], g, t); RR(c, -3.5, -4, 7, 2.5, 1, '#2a2c3c'); RR(c, -1.4, -2, 2.8, 7, 1, '#7a2026'); },
    (c, t, g) => { P(c, [0, 6, 0, -14], null, INK, 4, false); P(c, [0, 6, 0, -14], null, WOOD, 1.8, false); blade(c, [0, -15, 6, -18, 12, -15, 15, -9, 9, -12, 0, -11], g, t); },
  ],
};
/** A free path with the usual ink outline. */
function Q(c, fn, fill, stroke = INK, lw = 2) { c.beginPath(); fn(c); if (fill) { c.closePath(); c.fillStyle = fill; c.fill('evenodd'); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
/** A band around the head: follows its curve and ends at its edge. */
function band(c, y, col, w = 2.4, x = 9.4) { const p = (k) => { k.moveTo(-x, y); k.quadraticCurveTo(1, y + 2.6, x, y); }; c.save(); c.lineCap = 'butt'; Q(c, p, null, INK, w + 2.4); Q(c, p, null, col, w); c.restore(); }
const crownOf = (c) => { c.moveTo(-10, -32); c.bezierCurveTo(-12.5, -44, -6, -47.5, 0, -47.5); c.bezierCurveTo(7, -47.5, 11.5, -44, 10, -36.5); };
/** Long hair falls behind the shoulders, whatever is worn on the head. */
function hairBack(c, C, hood) {
  if (C.style === 'long' && !hood) Q(c, (k) => { k.moveTo(-9, -42); k.bezierCurveTo(-14, -34, -13, -24, -12, -18); k.lineTo(-8, -20); k.lineTo(-5, -17); k.lineTo(6, -19); k.lineTo(10, -21); k.bezierCurveTo(11, -30, 11, -36, 9, -42); }, shade(C.hair, 0.82));
  if (C.style === 'tail' && !hood) Q(c, (k) => { k.moveTo(-7, -41); k.bezierCurveTo(-14, -43, -17, -36, -15.5, -25); k.bezierCurveTo(-13, -29, -12, -34, -7, -37); }, shade(C.hair, 0.85));
}
function hair(c, C, bare) {
  const h = C.hair;
  switch (C.style) {
    case 'long': Q(c, (k) => { crownOf(k); k.quadraticCurveTo(8, -41, 3, -42); k.quadraticCurveTo(-4, -40, -6.5, -34); k.lineTo(-7, -26); k.lineTo(-11, -24); }, h); P(c, [3, -42, 1.5, -46.5], null, shade(h, 0.7), 1.1, false); break;
    case 'short': case 'tail': Q(c, (k) => { crownOf(k); k.lineTo(7, -40.5); k.lineTo(4.5, -38); k.lineTo(1.5, -41); k.lineTo(-2, -38.4); k.lineTo(-4.5, -40); k.lineTo(-6.8, -36); k.lineTo(-7.2, -31); }, h); P(c, [-6, -43, -1, -45.4], null, shade(h, 1.3), 1.2, false); break;
    case 'wild': P(c, [-9.5, -31, -13, -41, -8.5, -41, -8, -48, -2.5, -45, 2, -50, 5, -45, 10.5, -47, 9.6, -37, 6, -40.5, 3, -38, 0, -41, -4, -38, -6.5, -36], h); break;
    case 'bald': P(c, [-8.5, -40, -16.5, -39, -14, -35.5, -15, -32, -8.5, -38], C.band, INK, 1.2); band(c, -40.5, C.band, 2.4, 8.4); break;
    case 'mask': E(c, 0, -35, 9.8, 9.3, C.cloth); RR(c, -5.5, -38.5, 14, 6, 3, C.skin, INK, 1.3); if (bare) { P(c, [-8.5, -41, -17, -41, -14.5, -44, -16, -47, -8, -43], C.trim, INK, 1.2); } break;
  }
}
/** The shell shared by both helmets: covers the back of the head and leaves the face free. */
const shell = (c) => { c.moveTo(-6, -26.5); c.lineTo(-10.8, -28); c.bezierCurveTo(-12.5, -43, -7, -48, 0, -48); c.bezierCurveTo(7, -48, 11.8, -43, 10.8, -37.5); c.lineTo(-4.4, -37.5); c.lineTo(-5, -31); };
const HAT = [
  // hood: soft cloth around the face, a tip that hangs back
  (c, C, g) => {
    const col = shade(C.cloth, 0.85);
    E(c, 2.2, -35.5, 8.3, 8.6, null, 'rgba(0,0,0,0.38)', 3);
    Q(c, (k) => { k.moveTo(-11, -23.5); k.bezierCurveTo(-13, -33, -13, -41, -10, -45); k.quadraticCurveTo(-11, -47.5, -14, -48.5); k.bezierCurveTo(-4, -50.5, 12.2, -48, 12, -35); k.quadraticCurveTo(12, -28, 9.5, -24.5); k.quadraticCurveTo(0, -20.5, -11, -23.5); k.closePath(); k.moveTo(10.2, -35); k.ellipse(2.4, -34.5, 7.8, 8.2, 0, 0, TAU); }, col);
    c.beginPath(); c.ellipse(2.4, -34.5, 9, 9.4, 0, Math.PI * 1.02, Math.PI * 1.98); c.strokeStyle = g || shade(col, 1.25); c.lineWidth = 1.4; c.stroke();
  },
  // iron helm: neck guard at the back, a short nose guard between the eyes
  (c, C, g) => { Q(c, shell, STEEL); P(c, [-7, -42.5, -2, -45.6], null, shade(STEEL, 1.4), 1.6, false); P(c, [-4.2, -39.6, 10.2, -39.6], null, shade(STEEL, 0.6), 1, false); if (g) P(c, [-3.6, -38.6, 9.8, -38.6], null, g, 1.4, false); P(c, [0.2, -37.6, 5.8, -37.6, 3.6, -32.4, 2.4, -32.4], shade(STEEL, 0.9), INK, 1.2); },
  // circlet
  (c, C, g) => { hair(c, C.style === 'bald' ? { ...C, style: 'none' } : C); band(c, -41.5, '#c8a050', 2, C.style === 'bald' ? 7.8 : 9.4); P(c, [2.4, -44, 5, -40.4, 2.4, -37, -0.2, -40.4], g || '#d8d0c0', INK, 1.1); },
  // horned helm
  (c, C, g) => {
    for (const d of [-1, 1]) Q(c, (k) => { k.moveTo(8 * d, -45); k.quadraticCurveTo(14 * d, -45, 14.5 * d, -53.5); k.quadraticCurveTo(19.5 * d, -43, 10 * d, -39.5); }, BONE, INK, 1.8);
    Q(c, shell, '#747b8b'); P(c, [0.5, -47.5, 1.5, -39], null, shade('#747b8b', 0.6), 1.3, false); P(c, [-7, -42.5, -3, -45.2], null, shade('#747b8b', 1.4), 1.4, false);
    P(c, [-10, -38.6, 10, -38.6], null, INK, 4.4, false); P(c, [-10, -38.6, 10, -38.6], null, g || '#a88a5a', 2.2, false);
  },
];
const CHAIN = '#7f8796';
const SLEEVE = [(C) => shade(C.cloth, 0.9), () => CHAIN, (C) => shade(C.cloth, 0.75), () => shade(STEEL, 0.72)];
const pauldron = (c, x, g) => { E(c, x, -23.6, 5, 4.2, shade(STEEL, 0.92)); P(c, [x - 2.4, -25.2, x + 1.6, -25.6], null, g || shade(STEEL, 1.4), 1.3, false); };
const ARMOR = [
  (c, C, g) => { torso(c, LEATHER); P(c, [0, -26, 0, -14], null, shade(LEATHER, 0.6), 1.2, false); for (let i = 0; i < 3; i++) P(c, [-2, -23.5 + i * 3.5, 2, -23.5 + i * 3.5], null, shade(LEATHER, 1.4), 1, false); belt(c, g); },
  (c, C, g) => { torso(c, CHAIN); c.save(); torsoPath(c); c.clip(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; for (let y = -26; y < -8; y += 3) { c.beginPath(); for (let x = -10; x <= 10; x += 3) { c.moveTo(x + (y % 2 ? 1.5 : 0) + 1.3, y); c.arc(x + (y % 2 ? 1.5 : 0), y, 1.3, 0, Math.PI); } c.stroke(); } c.restore(); belt(c, g); },
  (c, C, g) => { torso(c, shade(C.cloth, 0.75)); P(c, [0, -20, 0, -9], null, shade(C.cloth, 0.45), 1.2, false); belt(c, g); P(c, [-9, -24, -5, -28.5, 5, -28.5, 9, -24, 4, -22.5, 0, -19.5, -4, -22.5], shade(C.cloth, 0.55), INK, 1.6); P(c, [-5, -23.6, 0, -20.8, 5, -23.6], null, g || C.trim, 1.3, false); },
  (c, C, g) => { torso(c, STEEL); P(c, [-6, -21, 0, -18, 6, -21], null, shade(STEEL, 0.6), 1.3, false); P(c, [-4.6, -25.5, -4.2, -22.5], null, shade(STEEL, 1.4), 1.6, false); belt(c, g); pauldron(c, -8.6, g); },
];
/** What a piece looks like. Legendary names say what they are, so they decide the shape: a crown is never a hood. */
const lookOf = (it) => (it.leg == null || it.slot === 'weapon' ? it.base % 4 : (it.slot === 'hat' ? [2, 0] : [2, 3])[it.leg % 2]);
function charm(c, ch, g) {
  const col = g || '#c8a050';
  P(c, [-4, -26.5, 0, -20.5, 4, -26.5], null, '#8a7a5a', 1, false);
  if (ch.base === 1) E(c, 0, -19, 2.2, 2.2, null, col, 1.6); // a ring on a chain
  else if (ch.base === 2) P(c, [-1.7, -21, 1.7, -21, 0, -15.6], g || BONE, INK, 1); // a fang
  else if (ch.base === 3) { RR(c, -2.1, -21, 4.2, 5, 1.2, '#6a6e78', INK, 1); P(c, [-0.8, -17.4, 0.8, -19.6], null, col, 1.1, false); }
  else E(c, 0, -19.4, 2.2, 2.4, col, INK, 1);
  if (ch.rar) glow(c, 0, -19, 7, col, 0.5);
}
/** The item itself as a small picture for the backpack: the same drawing the hero wears. */
const icons = new Map();
export function itemIcon(it) {
  const g = itemGlow(it), look = it.slot === 'weapon' ? it.base % 2 : lookOf(it), key = [it.slot, it.cls, look, it.rar === 3 ? 3 : 0, g].join();
  let url = icons.get(key); if (url) return url;
  const k = cv(96, 96), c = k.getContext('2d'), C = HERO[it.cls] || HERO.knight; c.lineJoin = c.lineCap = 'round';
  c.translate(48, 48); if (g) glow(c, 0, 0, 46, g, it.rar === 3 ? 0.55 : 0.35);
  if (it.slot === 'weapon') {
    const pair = (it.cls === 'rogue' || it.cls === 'ninja') && look === 1;
    if (it.cls === 'monk') { for (const d of [-1, 1]) { c.save(); c.scale(d * 3.3, 3.3); c.translate(6.2, d > 0 ? 2.5 : 0.5); WEAPON.monk[look](c, 0.4, g); c.restore(); } }
    else if (it.cls === 'rogue' && look === 0) { c.rotate(-0.6); c.scale(3.1, 3.1); c.translate(-4, 0); WEAPON.rogue[0](c, 0.4, g); }
    else if (pair) for (const d of [-1, 1]) { c.save(); c.scale(d * 2.7, 2.7); c.rotate(0.5); c.translate(-2, 8); WEAPON[it.cls][1](c, 0.4, g); c.restore(); }
    else { const z = it.cls === 'sorc' ? 2 : 2.35; c.rotate(0.75); c.scale(z, z); c.translate(-1, it.cls === 'sorc' ? 14 : 11.5); WEAPON[it.cls || 'knight'][look](c, 0.4, g); }
  } else if (it.slot === 'hat') {
    if (look === 2) { c.scale(4, 4); c.translate(0, 40); band(c, -41, '#c8a050', 3.2, 9); P(c, [0.4, -45, 3.6, -39.8, 0.4, -34.6, -2.8, -39.8], g || '#d8d0c0', INK, 1.1); }
    else { c.scale(look === 3 ? 2.35 : 2.8, look === 3 ? 2.35 : 2.8); c.translate(0, look === 3 ? 40 : 36.5); E(c, 1, -34.5, 8.6, 8.4, '#120e16', null); HAT[look](c, C, g); }
  } else if (it.slot === 'armor') { c.scale(3.5, 3.5); c.translate(0, 17.8); ARMOR[look](c, C, g); if (look === 3) pauldron(c, 8.6, g); }
  else { c.scale(6, 6); c.translate(0, 20.5); charm(c, { base: look }, g); }
  url = k.toDataURL(); icons.set(key, url); return url;
}
/** Sleeve from the shoulder to the hand. */
function arm(c, x0, y0, x1, y1, col) { const ex = (x0 + x1) / 2 + Math.sign(x1) * 1.2, ey = (y0 + y1) / 2 + 1.4; P(c, [x0, y0, ex, ey, x1, y1], null, INK, 7.4, false); P(c, [x0, y0, ex, ey, x1, y1], null, col, 3.8, false); }
function torsoPath(c) { c.beginPath(); c.moveTo(-8, -9); c.lineTo(-9.5, -21); c.quadraticCurveTo(-9, -27.5, -4, -28); c.lineTo(4, -28); c.quadraticCurveTo(9, -27.5, 9.5, -21); c.lineTo(8, -9); c.quadraticCurveTo(0, -6.5, -8, -9); c.closePath(); }
function torso(c, fill) { torsoPath(c); c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
function belt(c, g) { c.save(); torsoPath(c); c.clip(); P(c, [-10, -12.5, 10, -12.5], null, INK, 4, false); P(c, [-10, -12.5, 10, -12.5], null, '#4a382a', 2, false); c.restore(); RR(c, -2, -14.5, 4, 4, 1, g || '#c8a050', INK, 1); }

/** The same hero as a model. o.yaw: where he looks; without it he is turned a little to the side of o.face. */
function hero3D(c, cls, o) {
  if (!people3D()) return false; const f = o.face || 1, t = o.t || 0;
  if (o.form) { shadow(c, o.form === 'panda' ? 25 : 17); return figure(c, o.form === 'panda' ? 'panda' : 'firefox', '#fff', t, { face: f, yaw: o.yaw, go: o.go, moving: o.moving, atk: o.slam > 0 ? o.slam : o.atk, slam: o.slam > 0 }); }
  const C = o.pal ? { ...HERO[cls], ...o.pal } : HERO[cls], g = o.gear || {}, W = g.weapon, wg = itemGlow(W), hg = g.hat && itemGlow(g.hat); shadow(c, 13);
  const ok = CAST.hero(c, cls, C, o, { aL: g.armor ? lookOf(g.armor) : -1, hL: g.hat ? lookOf(g.hat) : -1, wB: W ? W.base % 2 : 0 }, { wg, ag: g.armor && itemGlow(g.armor), hg, cg: g.charm ? itemGlow(g.charm) || '' : undefined });
  if (ok && W && W.rar >= 2) { const a = o.yaw ?? Math.PI / 4 + 0.55 * f, x = -0.32 * Math.cos(a) + 0.2 * Math.sin(a), z = 0.32 * Math.sin(a) + 0.2 * Math.cos(a), gx = (x - z) * 32, gy = (x + z) * 16 - 14; glow(c, gx, gy, W.rar === 3 ? 17 : 12, wg, 0.32 + Math.sin(t * 5) * 0.08); if (W.rar === 3) for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i / 3) % 1; star(c, gx + Math.sin(i * 9 + t * 3) * 6, gy - k * 20, 2.2 * (1 - k), wg, null); } }
  if (ok && g.hat && g.hat.rar === 3) glow(c, 0, -42, 13, hg, 0.35); return ok;
}
/** o: {t, face, moving, atk, form, pal: colours of a hired hand, gear: {weapon, hat, armor, charm}} */
export function drawHero(c, cls, o) {
  const t = o.t || 0, f = o.face || 1; if (hero3D(c, cls, o)) return;
  const walk = o.moving ? Math.sin(t * 14) : 0;
  const bob = o.moving ? -Math.abs(walk) * 2 : Math.sin(t * 3) * 0.8;
  if (o.form === 'panda') return panda(c, o, walk, bob);
  if (o.form === 'fox') return fox(c, o, walk, bob);
  const C = o.pal ? { ...HERO[cls], ...o.pal } : HERO[cls], gear = o.gear || {};
  const W = gear.weapon, A = gear.armor, Hh = gear.hat, Ch = gear.charm;
  shadow(c, 13);
  c.save(); c.scale(f, 1);
  const aL = A ? lookOf(A) : -1, hL = Hh ? lookOf(Hh) : -1, wB = W ? W.base % 2 : 0;
  const wg = itemGlow(W), ag = A ? itemGlow(A) : null, hg = Hh ? itemGlow(Hh) : null;
  const sleeve = A ? SLEEVE[aL](C) : C.cloth, hand = aL === 3 ? STEEL : C.style === 'mask' ? C.cloth : C.skin;
  // cape or cloak behind the body
  const cape = aL === 2 ? shade(C.cloth, 0.5) : C.cape;
  if (cape) { const sw = o.moving ? Math.sin(t * 9) * 2 + 3 : Math.sin(t * 2) * 1; Q(c, (k) => { k.moveTo(-7, -27 + bob); k.quadraticCurveTo(-12, -16 + bob, -14 - sw, -4 + bob); k.quadraticCurveTo(-2 - sw, 0.5 + bob, 10 - sw * 0.6, -4 + bob); k.quadraticCurveTo(9, -16 + bob, 7, -27 + bob); }, cape); }
  c.save(); c.translate(0, bob); hairBack(c, C, hL === 0); c.restore();
  RR(c, -7.5 + walk * 3, -10, 6, 9, 2.5, shade(C.cloth, 0.6)); RR(c, 1.5 - walk * 3, -10, 6, 9, 2.5, shade(C.cloth, 0.6));
  E(c, -4.5 + walk * 3, -2, 4.8, 3, C.shoe); E(c, 4.5 - walk * 3, -2, 4.8, 3, C.shoe);
  c.translate(0, bob);
  const swing = o.atk > 0 ? Math.sin(o.atk * Math.PI) : 0, monk = cls === 'monk', bow = cls === 'rogue' && wB === 0;
  // back arm; pairs of weapons are really carried in both hands
  const bx = -12.5 - walk * 1.5, by = -14.5;
  arm(c, -7.4, -22.5, bx, by, sleeve);
  if (monk || (wB === 1 && (cls === 'rogue' || cls === 'ninja'))) { c.save(); c.translate(bx, by); c.scale(-1, 1); if (!monk) { c.rotate(0.35 + swing * 0.5); c.scale(0.9, 0.9); } WEAPON[cls][wB](c, t, wg); c.restore(); }
  if (!monk) E(c, bx, by, 3, 3, hand, INK, 1.8);
  if (A) ARMOR[aL](c, C, ag);
  else { torso(c, C.cloth); P(c, [-5, -27, 0, -21, 5, -27], null, C.trim, 1.5, false); belt(c, null); }
  if (C.shield) { P(c, [-19.5, -24, -13, -26, -6.5, -24, -7, -14, -13, -6, -19, -14], '#5e6676'); P(c, [-17, -22, -13, -23.2, -9, -22, -9.4, -15, -13, -10, -16.6, -15], C.cloth, null); P(c, [-13, -22.4, -13, -10.8], null, C.trim, 1.6, false); P(c, [-16.4, -18, -9.6, -18], null, C.trim, 1.6, false); }
  if (Ch) charm(c, Ch, itemGlow(Ch));
  // head
  E(c, 0, -35, 9.5, 9, C.skin);
  const masked = C.style === 'mask';
  if (!masked) { if (C.plain) P(c, [1.2, -29.6, 3.2, -28.9, 5.4, -29.8], null, INK, 1.3, false); else faceMark(c, cls, C); eyesH(c, 3, -35, 3.6, 1.5, o.calm); }
  if (masked) { hair(c, C, !Hh); eyesH(c, 2.5, -35.5, 3.4, 1.3); }
  if (Hh) { if (hL !== 2 || !masked) HAT[hL](c, C, hg); else { band(c, -41.5, '#c8a050', 2, 8); P(c, [2.4, -44, 5, -40.4, 2.4, -37.4, -0.2, -40.4], hg || '#d8d0c0', INK, 1.1); } if (Hh.rar === 3) glow(c, 0, -46, 11, hg, 0.4); }
  else if (!masked) hair(c, C);
  // weapon arm: held out to the side, so the face stays free
  const rot = bow ? -swing * 0.3 : monk ? 0 : o.atk > 0 ? swing * 1.75 - 0.35 : Math.sin(t * 3) * 0.05 + 0.32;
  const hx = 13.5 + walk * 1.2 + (monk ? swing * 9 : bow ? -swing * 2 : swing * 2), hy = bow || monk ? -17 : -15.5 - swing * 1.5;
  arm(c, 7.4, -22.5, hx, hy, sleeve);
  if (aL === 3) pauldron(c, 8.6, ag);
  c.save(); c.translate(hx, hy); c.rotate(rot);
  WEAPON[cls][wB](c, t, wg);
  if (W && W.rar >= 2 && !monk) glow(c, bow ? 10 : 0, bow ? 0 : -20, W.rar === 3 ? 14 : 10, wg, 0.35 + Math.sin(t * 5) * 0.1);
  if (W && W.rar === 3) for (let i = 0; i < 3; i++) { const k = ((t * 1.3 + i / 3) % 1); star(c, Math.sin(i * 9 + t * 3) * 4, -8 - k * 24, 2.2 * (1 - k), wg, null); }
  if (!monk) E(c, 0, 0, 3.2, 3.2, hand);
  c.restore();
  c.restore();
}
/** A mountain of muscle with its head down. slam 0..1: rears up, then brings both paws down. */
function panda(c, o, walk, bob) {
  const t = o.t || 0, s = o.slam || 0, up = s > 0 ? (s < 0.4 ? s / 0.4 : Math.max(0, 1 - (s - 0.4) / 0.12)) : 0, hit = s >= 0.4 && s < 0.85, sw = o.atk > 0 ? Math.sin(o.atk * Math.PI) : 0, open = s > 0 ? 1 : sw;
  const BLK = '#17161d', HI = '#33313d', WHT = '#d2cdc2', DIM = '#a49e92';
  shadow(c, 27);
  c.save(); c.scale((o.face || 1) * 1.22, 1.22);
  const br = Math.sin(t * 3.2) * 0.7;
  const claws = (x, y, r, n = 4, len = 9) => { for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 3.4; P(c, [x + q - 1.5, y, x + q + 1.4 + r, y + len, x + q + 1.7, y - 0.5], '#efe6cf', INK, 1); } };
  // hind legs
  E(c, -11 + walk * 3, -5, 8.5, 6.5, BLK); E(c, 8 - walk * 3, -5, 8.5, 6.5, BLK); claws(-9 + walk * 3, -3, 2, 3, 4); claws(11 - walk * 3, -3, 2, 3, 4);
  c.translate(hit ? 5 : 0, bob * 0.7 - up * 7 + (hit ? 4 : 0)); c.rotate(-up * 0.26 + (hit ? 0.16 : 0));
  // far arm
  c.save(); c.translate(o.combo === 2 && sw ? -12 + sw * 19 : -12, -27); c.rotate(up > 0.05 ? -2.3 * up : hit ? -0.5 : o.combo === 2 && sw ? -sw * 1.9 : 0.24 + walk * 0.12); P(c, [-6, -3, 6, -3, 7.5, 16, 0, 21, -7.5, 16], BLK); claws(0, 18, 0.5); c.restore();
  // body: hump of the shoulders, belly, ragged fur
  P(c, [-19, -9, -21, -21, -17, -33 - br, -8, -41 - br, 3, -40 - br, 13, -33, 18, -21, 16, -9, 8, -4, -9, -4], WHT);
  P(c, [-20, -20, -17, -33 - br, -8, -41 - br, 3, -40 - br, 13, -33, 18, -21, 12, -24, 8, -19, 3, -25, -3, -19, -8, -25, -13, -19], BLK);
  P(c, [-15, -36 - br, -13, -43 - br, -9, -39.5 - br, -6, -46 - br, -2, -40.5 - br, 1, -45 - br, 4, -39 - br], BLK, INK, 1.4); P(c, [-14, -34 - br, -7, -39 - br, 1, -38.6 - br], null, HI, 1.6, false);
  P(c, [-9, -13, -4, -9, 2, -12], null, DIM, 1.5, false); P(c, [-2, -8, 4, -6, 9, -9], null, DIM, 1.5, false);
  for (let i = 0; i < 3; i++) P(c, [-11 + i * 3.6, -18, -14 + i * 3.6, -9], null, '#8a1c22', 1.5, false); // old wounds
  // head: low, thrust forward
  c.save(); c.translate(10 + (hit ? 3 : 0), -39 - br + up * 2); c.rotate(open * -0.1);
  E(c, -10, -9, 5, 5, BLK); E(c, 8, -11, 4.6, 4.8, BLK); P(c, [-13, -12, -10, -8, -13.5, -8.5], WHT, INK, 0.9); // a piece is missing
  P(c, [-14, 1, -14, -7, -7, -13, 4, -13.5, 12, -9, 15, -1, 14, 5, 6, 9, -6, 9], WHT);
  if (open > 0.15) { const m = 4 + open * 8; P(c, [0, 4, 14, 3, 13, 5 + m, 4, 7 + m, -1, 4 + m * 0.6], '#3a0a10'); P(c, [3, 5 + m * 0.75, 11, 4.4 + m * 0.75, 9, 6 + m, 5, 6.5 + m], '#a02a34', null); for (const [x, d, l] of [[2, 1, 5], [5.5, 1, 3], [9, 1, 3], [12.4, 1, 5], [3.4, -1, 4.4], [11.4, -1, 4.4]]) { const y = d > 0 ? 3.6 : 4.8 + m; P(c, [x - 1.4, y, x, y + d * l, x + 1.4, y], '#f4ecd6', INK, 0.8); } }
  else { P(c, [1, 5, 14, 4], null, INK, 1.8, false); teeth(c, 8, 4.6, 5.5, 5); P(c, [2.4, 4.6, 3.4, 9.5, 4.8, 4.7], '#f4ecd6', INK, 0.8); P(c, [11.4, 4.4, 12.4, 9, 13.6, 4.2], '#f4ecd6', INK, 0.8); }
  P(c, [6, -1, 14, -2, 15, 2.6, 7, 3.6], WHT, null); P(c, [9.5, -2.6, 14.6, -3, 13.2, 0.6, 10.6, 0.6], INK, null); P(c, [4, 1.4, 6, -1.5], null, DIM, 1.2, false); P(c, [6.4, 2.6, 8, -0.4], null, DIM, 1.2, false); // wrinkled muzzle
  P(c, [-8, -9.5, 2, -4.4, 1.5, 0.4, -6, 1.4, -9.5, -4], BLK, null); P(c, [5, -4.6, 13.4, -9, 13.6, -3.4, 8, -0.6, 5, -1.6], BLK, null);
  P(c, [-6.4, -5.2, 0.6, -1.9, -3.6, -0.9], '#ff4a1e', null); P(c, [6.2, -2.4, 12, -5.8, 10.4, -1.9], '#ff4a1e', null); E(c, -2.4, -2.4, 0.8, 1.1, '#fff0b0', null); E(c, 8.8, -3.4, 0.8, 1.1, '#fff0b0', null);
  P(c, [-9.5, -9, 2.6, -3.6], null, INK, 2.8, false); P(c, [4.6, -3.8, 13.8, -9.4], null, INK, 2.8, false); // brows
  P(c, [-7, -12, -1.5, 5], null, '#8a1c22', 1.5, false); P(c, [-4.4, -12.6, -0.4, -5], null, '#8a1c22', 1.2, false);
  glow(c, 3, -3, 17, '#ff4a1e', 0.34 + open * 0.2); c.restore();
  // near arm, claws first
  c.save(); c.translate(11, -26); c.rotate(up > 0.05 ? -2.5 * up : hit ? -0.35 : sw && o.combo !== 2 ? -1.9 + o.atk * 2.6 : 0.05 - walk * 0.12); P(c, [-7, -4, 7, -4, 9, 17, 1, 23, -8, 18], BLK); P(c, [-3, -1, -4.5, 13], null, HI, 2, false); claws(0.6, 20, 0.8, 4, 11); c.restore();
  c.restore();
}
/** Low, bristling, all teeth. */
function fox(c, o, walk, bob) {
  const t = o.t || 0, bite = o.atk > 0 ? Math.sin(o.atk * Math.PI) : 0, R = '#a8481a', D = '#6e2a12', LT = '#e6dccb';
  shadow(c, 18);
  c.save(); c.scale((o.face || 1) * 1.16, 1.16); c.translate(bite * 5, bob * 0.6);
  const w = Math.sin(t * 6) * 2 + walk * 2;
  P(c, [-10, -13, -20, -24 + w, -34, -27 + w, -29, -21 + w, -36, -17 + w * 0.6, -26, -14, -20, -8], R); P(c, [-34, -27 + w, -29, -21 + w, -36, -17 + w * 0.6, -28, -18 + w * 0.7], '#241612', null); // tail like a torn flag
  for (const [x, k] of [[-9, 1], [8, -1]]) { P(c, [x - 2.5, -9, x + 2.5, -9, x + 2 + walk * 4 * k, -1, x + 5 + walk * 4 * k, 0, x - 2 + walk * 4 * k, 0], '#241612'); }
  for (const [x, k] of [[-5, -1], [12, 1]]) { P(c, [x - 3, -10, x + 3, -10, x + 1.5 + walk * 4 * k, -1, x + 5.5 + walk * 4 * k, 0.6, x - 2.5 + walk * 4 * k, 0.6], D); for (let i = 0; i < 2; i++) P(c, [x + 3 + i * 2 + walk * 4 * k, -0.4, x + 6 + i * 2 + walk * 4 * k, 1.4], null, '#efe6cf', 1.2, false); }
  P(c, [-14, -8, -15, -15, -11, -19, -12, -23, -7, -20.5, -6, -25, -2, -21.5, 0, -26, 4, -21, 9, -22, 14, -15, 12, -8, 2, -6, -8, -7], R); P(c, [-8, -8, 2, -10, 11, -9, 4, -5.6, -5, -6], LT, null); // hackles and belly
  P(c, [-10, -17, -4, -19.5, 3, -19], null, D, 1.6, false);
  c.save(); c.translate(13, -21); c.rotate(0.1 - bite * 0.22);
  P(c, [-6, -4, -13, -13, -1, -8], R); P(c, [-2, -6, -5, -17, 5, -8], R); P(c, [-3, -7.5, -3.6, -13, 1, -8.4], D, null); // ears laid back
  P(c, [-8, 2, -7, -6, 1, -9, 9, -6, 21, 0.6, 20, 3.4, 9, 4.4, 1, 7], R);
  P(c, [8, 1, 21, 1, 20, 3.4, 9, 4.6, 0, 7, 3, 2.6], LT, null);
  const m = 1.5 + bite * 7; P(c, [7, 4.2, 19.6, 3.2, 16, 4 + m, 6, 5 + m * 0.8], '#3a0a10', INK, 1.4); for (let i = 0; i < 4; i++) P(c, [8.5 + i * 3, 3.8, 9.6 + i * 3, 7 + (i % 3 === 0 ? 1.6 : 0), 10.8 + i * 3, 3.6], '#f4ecd6', INK, 0.7);
  E(c, 20.6, 0.6, 1.7, 1.4, INK, null); P(c, [1.4, -4.6, 8.4, -1.6, 4, -0.6], '#ffb41e', INK, 1); P(c, [5, -3, 5.6, -0.9], null, INK, 1.3, false); P(c, [0, -6, 9.4, -2.2], null, INK, 2.2, false); P(c, [11, -3.6, 12.4, 1.8], null, '#7a1a1a', 1.2, false);
  glow(c, 5, -2.4, 12, '#ffb41e', 0.4); c.restore();
  c.restore();
}

// ---------------------------------------------------------------- creatures
const SHAPES = {
  spider(c, col, t) {
    const d = shade(col, 0.4);
    for (let i = 0; i < 4; i++) { const k = Math.sin(t * 10 + i * 1.7) * 2.5; for (const s of [-1, 1]) { P(c, [s * 6, -10, s * (15 + i * 2.5), -21 + i * 3 + k * s, s * (21 + i * 2), -1 + i * 0.5], null, INK, 3.2, false); P(c, [s * 6, -10, s * (15 + i * 2.5), -21 + i * 3 + k * s, s * (21 + i * 2), -1 + i * 0.5], null, shade(d, 1.5), 1.2, false); } }
    E(c, -4, -13, 10, 8.5, d); P(c, [-8, -17, -4, -12, 0, -17], null, '#b0283a', 1.6, false);
    E(c, 6, -9, 7, 6.5, shade(d, 1.25));
    for (let i = 0; i < 3; i++) { E(c, 4 + i * 2.6, -11 + (i % 2) * 1.6, 1.3, 1.3, '#ff3a2a', null); }
    glow(c, 7, -10, 9, '#ff3a2a', 0.4);
    P(c, [9, -5, 10, -1, 11.5, -5], BONE, INK, 1); P(c, [4.5, -5, 5.5, -1, 7, -5], BONE, INK, 1);
  },
  // urn
  thief(c, col, t) { // small, hooded, and a sack twice its size
    const b = Math.abs(Math.sin(t * 11)) * 3; shadow(c, 13); for (const s of [-1, 1]) P(c, [s * 3, -7 - b, s * 3 + Math.sin(t * 11) * s * 5, 0], null, INK, 4.4, false);
    c.save(); c.translate(0, -b); E(c, -10, -22, 13, 14, '#8a6a42', INK, 2); P(c, [-14, -34, -9, -39, -4, -34], '#8a6a42', INK, 1.6); P(c, [-15, -33.6, -4, -33.6], null, '#e0b040', 2, false); for (const [x, y] of [[-16, -20], [-7, -15], [-11, -28]]) E(c, x, y, 2, 2, '#ffd84d', INK, 0.8);
    P(c, [-5, -6, -4, -19, 8, -19, 10, -6], col, INK, 2); E(c, 5, -23, 8, 8, shade(col, 0.8), INK, 2); P(c, [0, -29, 1, -38, 10, -28], shade(col, 0.8), INK, 1.6); E(c, 8, -22.5, 5, 5.4, '#1a1420', null); for (const x of [6.4, 10.6]) E(c, x, -23, 1.3, 1.6, '#ffe14d', null); P(c, [11, -21, 17, -19.4, 11, -18.6], '#c8a080', INK, 1);
    glow(c, -10, -24, 24, '#ffd84d', 0.35); c.restore();
  },
  dummy(c, col, t) { // straw on a post, with a face somebody regrets
    shadow(c, 13); P(c, [0, 0, 0, -44], null, INK, 7, false); P(c, [0, 0, 0, -44], null, '#6a4a30', 4, false); P(c, [-19, -31, 19, -31], null, INK, 7, false); P(c, [-19, -31, 19, -31], null, '#6a4a30', 4, false);
    for (const s of [-1, 1]) for (let i = -1; i < 2; i++) P(c, [s * 17, -31, s * 25, -31 + i * 4], null, col, 1.8, false);
    P(c, [-9, -9, -11, -24, -8, -36, 8, -36, 11, -24, 9, -9], col, INK, 2); for (const y of [-14, -30]) P(c, [-10, y, 10, y], null, '#7a3a2a', 2.6, false); for (let i = -2; i < 3; i++) P(c, [i * 3.4, -9, i * 4.4, -3], null, shade(col, 0.8), 1.8, false);
    E(c, 0, -22, 6, 6, '#e8e0cc', INK, 1.2); E(c, 0, -22, 3.4, 3.4, '#a8302a', null); E(c, 0, -22, 1.2, 1.2, '#e8e0cc', null);
    E(c, 0, -45, 9, 9, shade(col, 1.08), INK, 2); for (const s of [-1, 1]) { P(c, [s * 5.4, -48, s * 2, -44.6], null, INK, 1.6, false); P(c, [s * 2, -48, s * 5.4, -44.6], null, INK, 1.6, false); } P(c, [-4, -40.4, -2, -41.6, 0, -40.4, 2, -41.6, 4, -40.4], null, INK, 1.4, false);
    P(c, [-13, -50, 13, -50], null, INK, 4.6, false); P(c, [-13, -50, 13, -50], null, '#5a4030', 2.4, false); P(c, [-7, -51, -5, -60, 5, -60, 7, -51], '#5a4030', INK, 1.6);
  },
  // mimic: a chest with teeth and a tongue
  mimic(c, col, t) {
    const o = 3 + Math.abs(Math.sin(t * 5)) * 5, d = shade(col, 0.55);
    RR(c, -12, -13, 24, 13, 2, d); P(c, [-12, -8, 12, -8], null, shade(d, 0.6), 1.4, false); RR(c, -2, -9, 4, 5, 1, '#c8a050', INK, 1);
    E(c, 0, -13, 10, 3.5, '#3a0c14'); teeth(c, 0, -14.5, 10, 6); P(c, [0, -12, 5, -7 + Math.sin(t * 7) * 2, 9, -8], null, INK, 4, false); P(c, [0, -12, 5, -7 + Math.sin(t * 7) * 2, 9, -8], null, '#c0304a', 2, false);
    c.save(); c.translate(0, -13 - o); P(c, [-12, 0, -12, -6, -8, -10, 8, -10, 12, -6, 12, 0], d); P(c, [-12, -5, 12, -5], null, '#c8a050', 1.3, false);
    const up = [-11, 0]; for (let i = 0; i < 6; i++) up.push(-11 + (22 * (i + 0.5)) / 6, 3.2, -11 + (22 * (i + 1)) / 6, 0); P(c, up, BONE, INK, 1);
    eyesG(c, 0, -5, 4.5, '#ffb03a', 1.6); c.restore();
  },
  // watching eye: a lidless eye on a stalk of shadow
  eye(c, col, t) {
    const b = Math.sin(t * 3) * 2, lx = Math.sin(t * 1.3) * 2.5;
    for (let i = 0; i < 4; i++) { const a = Math.sin(t * 2 + i) * 3; P(c, [-6 + i * 4, -12 + b, -8 + i * 5 + a, -2 + b, -5 + i * 4, -10 + b], shade(col, 0.3)); }
    E(c, 0, -22 + b, 12, 11, shade(col, 0.35)); E(c, 0, -22 + b, 9, 7.5, '#e8e0d0');
    for (let i = 0; i < 4; i++) P(c, [-8 + i * 1.5, -21 + b + (i % 2) * 2, -3 + lx, -22 + b], null, 'rgba(160,20,30,0.6)', 0.8, false);
    E(c, lx, -22 + b, 4.5, 4.8, col); E(c, lx, -22 + b, 1.4, 4, INK, null); glow(c, lx, -22 + b, 14, col, 0.5);
    P(c, [-10, -27 + b, 0, -33 + b, 10, -27 + b], null, INK, 2.5, false);
  },
  // the old lamplighter
  oma(c, col, t) {
    P(c, [-11, -1, -10, -20, -5, -25, 5, -25, 10, -20, 11, -1], '#3a3044'); P(c, [-8, -22, 0, -14, 8, -22], '#5a4a52');
    P(c, [-10, -27, -11, -36, -5, -42, 5, -42, 11, -36, 10, -27, 6, -30, 0, -40, -6, -30], '#2a2230');
    E(c, 0, -30, 8, 8, '#d8c0ac'); P(c, [-7, -35, 0, -38, 7, -35], null, '#c8c8d2', 2.4, false);
    eyesH(c, 1.5, -30, 3.4, 1.3, true); P(c, [-1, -25.5, 4, -25.5], null, INK, 1.2, false); P(c, [-5, -27, -3, -26], null, 'rgba(0,0,0,0.3)', 1, false);
    P(c, [14, -4, 14, -40], null, INK, 4, false); P(c, [14, -4, 14, -40], null, WOOD, 1.8, false);
    RR(c, 10.5, -50, 7, 10, 2, 'rgba(255,220,120,0.35)'); flame(c, 14, -42, 0.6, '#ffb040', t); glow(c, 14, -46, 15, '#ffb040', 0.55);
  },
  // the mole dealer
  krims(c, col, t) {
    E(c, 0, -11, 12, 11, '#4a382c'); P(c, [-7, -16, 0, -6, 7, -16, 7, -3, -7, -3], '#6a5038', INK, 1.5);
    E(c, -11, -8, 4, 3, '#b08a80'); E(c, 11, -8, 4, 3, '#b08a80');
    E(c, 0, -25, 9.5, 8.5, '#4a382c'); P(c, [1, -24, 9, -22, 2, -19], '#b08a80', INK, 1.3);
    E(c, -3, -27, 2.6, 2.6, '#1a1820', INK, 1.2); E(c, 4, -27, 2.6, 2.6, '#1a1820', INK, 1.2); E(c, -2.4, -27.6, 0.8, 0.8, '#ffd84d', null); E(c, 4.6, -27.6, 0.8, 0.8, '#ffd84d', null);
    c.beginPath(); c.ellipse(0, -30, 10, 8, 0, Math.PI, TAU); c.closePath(); c.fillStyle = '#8a7a3a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    E(c, 0, -37, 2.4, 2.4, '#ffe9a8'); glow(c, 0, -37, 10, '#ffd84d', 0.5);
  },
  // his sister: paler fur, headscarf, reading glasses, and never without the ledger
  mara(c, col, t) {
    const d = shade(col, 0.72);
    P(c, [-10, -2, -10, -14, -5, -20, 5, -20, 10, -14, 10, -2], '#2f5a6a'); P(c, [-5, -18, 5, -18, 7, -3, -7, -3], '#e8e0cc', INK, 1.4); P(c, [-3, -9, 3, -9], null, '#b8ae94', 1.2, false);
    E(c, -11, -9, 4, 3, '#d8aca4');
    E(c, 0, -26, 9.5, 8.5, d); P(c, [1, -25, 9, -23, 2, -20], '#d8aca4', INK, 1.3);
    E(c, -3, -28, 1.3, 1.5, INK, null); E(c, 4, -28, 1.3, 1.5, INK, null); E(c, -3, -28, 3, 3, 'rgba(210,235,255,0.28)', '#e0c060', 1.2); E(c, 4, -28, 3, 3, 'rgba(210,235,255,0.28)', '#e0c060', 1.2); P(c, [-0.2, -28, 1.2, -28], null, '#e0c060', 1.2, false);
    c.beginPath(); c.moveTo(-10, -28); c.quadraticCurveTo(-10, -39, 0, -39); c.quadraticCurveTo(10, -39, 10, -29); c.quadraticCurveTo(0, -35, -10, -28); c.closePath(); c.fillStyle = '#c24a4a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    P(c, [-9, -29, -15, -31, -13, -26, -15, -22, -9, -26], '#c24a4a', INK, 1.3); for (const [x, y] of [[-5, -35], [0, -36.6], [5, -35]]) E(c, x, y, 0.9, 0.9, '#f4e8d0', null);
    RR(c, 6, -17, 12, 14, 1, '#6a3a2a'); RR(c, 8, -15, 8.4, 10, 0.5, '#efe6d0', null); for (let i = 0; i < 3; i++) P(c, [9.4, -12.4 + i * 2.8, 15, -12.4 + i * 2.8], null, '#5a4a3a', 0.9, false); E(c, 8, -8, 3, 2.6, '#d8aca4');
  },
};
Object.assign(SHAPES, beasts({ E, P, RR, glow, flame, bolt, shade, rgba, teeth, INK, BONE, WOOD }));
/** Guardians are drawn with more detail on a larger sheet; this brings them back to a size that leaves the hero visible. */
const TOWER = { ratmother: 0.84, knoll: 0.8, brack: 0.82, corvin: 0.82, king: 0.8 }; export const towerOf = (shape) => TOWER[shape] || 1;
/** Draws an enemy, boss or npc. o: {scale, face} */
/** Painting a figure takes some sixty outlines, and there may be fifty figures. So each one is kept as a picture: it is moved in every frame, but painted anew only every so often (ms).
 *  who: the one it belongs to, or a name that several share who look and move alike. s: its size. Its lights are not in the picture, they go where all light goes. */
const sheets = new Map(), spare = []; let sweepT = 0;
const FIGURE = [48, 88, 96, 112]; // room to the left, above, in all, in all
/** How often things in the open are painted anew; a tree or a stall never changes. */
export const KEEP = { tree: 1e9, stall: 1e9, board: 500, cart: 500, rock: 1e9, pond: 60, well: 40, way: 26, npc: 15, lantern: 26 }, THING = [96, 150, 192, 200];
export function kept(c, who, s, limit, paint, [LEFT, UP, WIDE, TALL] = FIGURE) {
  if (!stage.on || glows) return paint(c); const now = performance.now(), m = c.getTransform(), k = Math.min(8, Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * s); let q = sheets.get(who);
  if (now - sweepT > 2000) { sweepT = now; for (const [w, v] of sheets) if (now - v.used > 2000) { sheets.delete(w); if (spare.length < 30) spare.push(v); } }
  if (!q) { q = spare.pop() || { c: document.createElement('canvas').getContext('2d') }; q.at = -1; sheets.set(who, q); } q.used = now;
  const cv = q.c.canvas, off = !(k < q.k * 1.04 && k > q.k * 0.72);
  if (q.at < 0 || off || now - q.at > limit) {
    // not all of them in the same frame
    q.at = q.at < 0 ? now - Math.random() * Math.min(limit, 60) : now; if (off) q.k = k; q.s = s; const w = Math.ceil((WIDE * q.k) / 32) * 32, h = Math.ceil((TALL * q.k) / 32) * 32; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = q.c; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cv.width, cv.height);
    const z = q.k / s, on = stage.on; g.setTransform(z, 0, 0, z, LEFT * q.k, UP * q.k); q.inv = g.getTransform().inverse(); glows = []; stage.on = { ...on, stand: g, hear: null }; g.save(); try { paint(g); } finally { q.lit = glows; glows = null; stage.on = on; g.restore(); }
    for (const l of q.lit) l[0] = q.inv.multiply(l[0]);
  }
  const z = s / q.k; c.drawImage(cv, -LEFT * s, -UP * s, cv.width * z, cv.height * z);
  for (const [t, x, y, r, col, a, al] of q.lit) { c.save(); c.scale(s / q.s, s / q.s); c.transform(t.a, t.b, t.c, t.d, t.e, t.f); c.globalAlpha *= al; glow(c, x, y, r, col, a); c.restore(); }
}
export function drawCreature(c, shape, col, t, o = {}) {
  if (figure(c, shape, col, t, o)) return;
  const s = (o.scale || 1) * (TOWER[shape] || 1);
  c.save(); c.scale(s * (o.face || 1), s);
  (SHAPES[shape] || SHAPES.blob)(c, col, t);
  c.restore();
}
/**
 * The people of both villages. s: size, w: girth, wear: tunic | shirt | dress | robe | coat, over: apron | vest | sash | shawl | scarf | plate,
 * hair: short | mop | braids | bun | long | sides | none, face: beard | bush | tache | none, hat and prop as drawn below.
 */
const FOLK = {
  v0: { s: 0.98, w: 1.24, skin: '#e6bfa2', wear: 'shirt', top: '#8a8272', legs: '#5a4c3c', over: 'apron', col: '#e6dfcf', hair: 'sides', hc: '#a8a098', face: 'tache', hat: 'flour', prop: 'sack' },
  v1: { s: 0.86, w: 0.92, skin: '#ecc6a6', wear: 'dress', top: '#4a7a4a', over: 'apron', col: '#c9b48a', hair: 'braids', hc: '#c2572a', freckles: 1, prop: 'slate' },
  v2: { s: 0.74, w: 0.92, skin: '#e8be98', wear: 'shirt', top: '#e2dccb', stripe: '#3a6a9a', legs: '#6a5438', hair: 'mop', hc: '#dcb45a', prop: 'paddle' },
  v3: { s: 0.98, w: 0.98, skin: '#a8744e', wear: 'dress', top: '#7a5a96', over: 'sash', col: '#e0b050', hair: 'long', hc: '#2e2018', hat: 'straw', prop: 'lamp' },
  v4: { s: 0.79, w: 0.88, skin: '#e8be98', wear: 'shirt', top: '#2c4a5e', legs: '#4a4238', over: 'scarf', col: '#c23a34', hair: 'short', hc: '#dcb45a', hat: 'cap', hatc: '#4a5a3a', prop: 'rod' },
  v5: { s: 1.02, w: 1.14, skin: '#c99a78', wear: 'shirt', top: '#8a4a34', legs: '#3a3a44', over: 'vest', col: '#4a4a52', hair: 'sides', hc: '#1e1a1c', face: 'bush', hat: 'helmet', prop: 'pick', crystal: 1 },
  v6: { s: 0.97, w: 0.9, skin: '#8a5a3e', wear: 'robe', top: '#2e3f78', over: 'shawl', col: '#d8c79a', hair: 'bun', hc: '#17141c', glasses: 1, prop: 'book' },
  v7: { s: 1.0, w: 0.9, skin: '#dcb498', wear: 'coat', top: '#a8772a', legs: '#33405a', hair: 'sides', hc: '#c9c6c2', face: 'tache', hat: 'post', prop: 'letter' },
  v8: { s: 1.04, w: 1.06, skin: '#d2a07c', wear: 'tunic', top: '#2f6a62', legs: '#3a3a44', over: 'belt', col: '#d8b04a', hair: 'short', hc: '#6a3f22', bandage: 1, prop: 'spear' },
  v9: { s: 0.82, w: 1.06, skin: '#e4c8b6', wear: 'dress', top: '#5a4a5e', over: 'shawl', col: '#b04a62', hair: 'bun', hc: '#f0eef2', old: 1, prop: 'cane' },
  wirt: { s: 1.05, w: 1.28, skin: '#e2ab8a', wear: 'shirt', top: '#8a2f38', legs: '#3a3030', over: 'apron', col: '#f0ebe0', hair: 'none', hc: '#7a3f1e', face: 'tache', prop: 'mug' },
  brakka: { s: 1.08, w: 1.1, skin: '#7e523a', wear: 'tunic', top: '#7a3a2a', legs: '#2e3038', over: 'plate', col: '#8f97a6', hair: 'short', hc: '#d8d6da', scar: 1, prop: 'list' },
};
function drawFolk(c, id, t) {
  if (people3D()) { shadow(c, 12 * FOLK[id].s * FOLK[id].w); if (CAST.folk(c, id, FOLK[id], t)) return; }
  const f = FOLK[id], w = f.w, b = Math.sin(t * 2.2 + id.length + f.s * 9) * 0.7, long = f.wear === 'dress' || f.wear === 'robe', dk = shade(f.top, 0.72), sw = Math.sin(t * 1.6) * 0.6;
  shadow(c, 12 * f.s * w);
  c.save(); c.scale(f.s, f.s);
  // back hair
  if (f.hair === 'long') P(c, [-9, -40 + b, -12, -28 + b, -11, -17 + b, 9, -17 + b, 11, -28 + b, 9, -40 + b], shade(f.hc, 0.85));
  if (f.hair === 'braids') for (const k of [-1, 1]) { P(c, [k * 8.5, -34 + b, k * 12, -27 + b, k * 11 + sw, -17 + b], null, INK, 6.4, false); P(c, [k * 8.5, -34 + b, k * 12, -27 + b, k * 11 + sw, -17 + b], null, f.hc, 3.8, false); E(c, k * 11 + sw, -16 + b, 2, 2, '#e0b050', INK, 1); }
  // legs, or a long skirt down to the shoes
  E(c, -4.5 * w, -1.6, 4.6, 2.7, '#2c2018'); E(c, 4.5 * w, -1.6, 4.6, 2.7, '#2c2018');
  if (!long) { RR(c, -7.2 * w, -11, 6 * w, 10, 2, f.legs); RR(c, 1.2 * w, -11, 6 * w, 10, 2, f.legs); }
  c.translate(0, b);
  arm(c, -7.6 * w, -22.5, -11.5 * w, -13.5, dk); E(c, -11.5 * w, -12.8, 2.8, 2.8, f.skin, INK, 1.7);
  if (long) { P(c, [-8.5 * w, -25, -4, -28, 4, -28, 8.5 * w, -25, 8 * w, -16, 11.5 * w + sw, -3 - b, 0, -1 - b, -11.5 * w + sw, -3 - b, -8 * w, -16], f.top); P(c, [-3.5, -13, -4.5 + sw, -3 - b], null, dk, 1.3, false); P(c, [4, -13, 5.5 + sw, -3 - b], null, dk, 1.3, false); }
  else { c.save(); c.scale(w, 1); torso(c, f.top); c.restore(); if (f.wear === 'coat') { P(c, [-8.2 * w, -13, 8.2 * w, -13, 10 * w, -5, 1.5, -6, 0, -10, -1.5, -6, -10 * w, -5], f.top); for (const y of [-23, -18.5, -14]) E(c, 1.8, y, 1.1, 1.1, '#f0d080', INK, 0.8); P(c, [-4.5, -28, 0, -22, 4.5, -28], null, dk, 2, false); } }
  if (f.stripe) { c.save(); c.scale(w, 1); torsoPath(c); c.clip(); for (let y = -25; y < -8; y += 4.6) P(c, [-11, y, 11, y], null, f.stripe, 1.9, false); c.restore(); c.save(); c.scale(w, 1); torsoPath(c); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.restore(); }
  switch (f.over) {
    case 'apron': P(c, [-4.5 * w, -25, 4.5 * w, -25, 5 * w, -17, 7.4 * w, -16, 7 * w, -5, -7 * w, -5, -7.4 * w, -16, -5 * w, -17], f.col, INK, 1.4); P(c, [-3.6 * w, -11.5, 3.6 * w, -11.5], null, shade(f.col, 0.7), 1.2, false); break;
    case 'vest': P(c, [-9 * w, -25, -4.5, -28, -2.4, -9, -8 * w, -9], f.col, INK, 1.4); P(c, [9 * w, -25, 4.5, -28, 2.4, -9, 8 * w, -9], f.col, INK, 1.4); break;
    case 'sash': P(c, [-8 * w, -17, 8 * w, -17, 8 * w, -13.4, -8 * w, -13.4], f.col, INK, 1.2); P(c, [5, -14, 8, -14, 9 + sw, -5, 5.4 + sw, -6], f.col, INK, 1.1); break;
    case 'belt': P(c, [-8.6 * w, -26, 8 * w, -13], null, INK, 4.4, false); P(c, [-8.6 * w, -26, 8 * w, -13], null, f.col, 2.2, false); E(c, 0, -19.5, 2.6, 2.6, '#ffe08a', INK, 1.1); break;
    case 'plate': P(c, [-9 * w, -24, -4, -27.6, 4, -27.6, 9 * w, -24, 7.6 * w, -14, 0, -11, -7.6 * w, -14], f.col, INK, 1.6); P(c, [0, -26, 0, -12], null, shade(f.col, 0.65), 1.3, false); E(c, -9 * w, -24, 4, 3.4, f.col, INK, 1.5); E(c, 9 * w, -24, 4, 3.4, f.col, INK, 1.5); break;
  }
  // front arm and what it carries
  const hx = 12 * w, hy = -14; folkProp(c, f, hx, hy, t); arm(c, 7.6 * w, -22.5, hx, hy, f.top); E(c, hx, hy + 0.6, 2.9, 2.9, f.skin, INK, 1.7);
  if (f.crystal) for (const [x, y, r] of [[-11.5 * w, -19, 5], [-9 * w, -17, 3.6]]) { P(c, [x, y - r, x + r * 0.55, y, x, y + r * 0.6, x - r * 0.55, y], '#8fd4ff', INK, 1); glow(c, x, y, 7, '#8fd4ff', 0.3 + Math.sin(t * 3) * 0.12); }
  if (f.over === 'shawl') { P(c, [-9.6 * w, -24, -5, -29, 5, -29, 9.6 * w, -24, 7 * w, -17, 0, -13, -7 * w, -17], f.col, INK, 1.5); P(c, [-5, -28, 0, -20, 5, -28], null, shade(f.col, 0.7), 1.3, false); }
  if (f.over === 'scarf') { P(c, [-6, -28.5, 6, -28.5, 5.4, -24.6, -5.4, -24.6], f.col, INK, 1.3); P(c, [-5, -25, -1.6, -25, -3 + sw, -15, -6 + sw, -16], f.col, INK, 1.2); }
  // head
  E(c, 0, -35, 9.3, 8.9, f.skin);
  if (f.old) { P(c, [-3.4, -31.6, -2, -30.4], null, 'rgba(60,20,10,0.4)', 1, false); P(c, [8.2, -31.6, 7, -30.4], null, 'rgba(60,20,10,0.4)', 1, false); }
  if (f.freckles) for (const [x, y] of [[-2.4, -32], [-0.8, -31.4], [7, -32], [5.6, -31.4]]) E(c, x, y, 0.6, 0.6, '#b0603a', null);
  eyesH(c, 2.6, -35, 3.5, 1.4, true);
  if (f.glasses) { E(c, -0.9, -34.8, 3, 3, 'rgba(200,230,255,0.25)', '#d8b04a', 1.2); E(c, 6.1, -34.8, 3, 3, 'rgba(200,230,255,0.25)', '#d8b04a', 1.2); }
  if (f.scar) P(c, [6.6, -40, 7.8, -31], null, '#4a2418', 1.3, false);
  if (f.face === 'bush') Q(c, (k) => { k.moveTo(-7, -34); k.quadraticCurveTo(-6, -31, 2.6, -31.4); k.quadraticCurveTo(9, -31, 9.4, -34); k.quadraticCurveTo(9.6, -24, 2.4, -21); k.quadraticCurveTo(-6, -23, -7, -34); }, f.hc);
  if (f.face === 'tache') P(c, [2.6, -31.8, 7.6, -30.6, 9.4, -28, 5, -28.8, 2.6, -29.6, 0.2, -28.8, -4.4, -28, -2.4, -30.6], f.hc, INK, 1);
  else P(c, [1, -29.4, 3, -28.8, 5, -29.4], null, INK, 1.2, false);
  const h = f.hc;
  switch (f.hair) {
    case 'short': Q(c, (k) => { crownOf(k); k.lineTo(6, -40.5); k.lineTo(-4, -40); k.lineTo(-7.4, -35); }, h); break;
    case 'mop': P(c, [-10, -32, -12, -40, -8, -45, -3, -48, 1, -45.6, 5, -48.6, 8, -44.6, 11, -41, 9.6, -36, 6.6, -39.6, 3, -37.6, 0, -40, -4, -37.4, -7, -33], h); break;
    case 'braids': case 'long': Q(c, (k) => { crownOf(k); k.quadraticCurveTo(7, -41, 1.5, -43); k.quadraticCurveTo(-5, -40, -8, -33); }, h); break;
    case 'bun': E(c, -5.5, -45.5, 5, 4.6, h); Q(c, (k) => { crownOf(k); k.quadraticCurveTo(5, -42.4, -1, -41.8); k.quadraticCurveTo(-6, -39, -8, -34); }, h); break;
    case 'sides': E(c, -8.6, -35.5, 2.8, 4, h, INK, 1.5); if (!f.hat) E(c, 9, -36, 1.8, 3, h, INK, 1.3); break;
  }
  if (f.bandage) { band(c, -40, '#ece4d4', 3.4, 9); E(c, 5, -39.8, 1.5, 1.2, '#b0303a', null); }
  switch (f.hat) {
    case 'flour': Q(c, (k) => { k.moveTo(-9.4, -40); k.bezierCurveTo(-15, -52, -4, -54, 0, -51.5); k.bezierCurveTo(6, -55, 15, -50, 9.4, -40); k.quadraticCurveTo(0, -37.6, -9.4, -40); }, '#efe9dc'); band(c, -40.4, '#cfc6b2', 2.6, 9.2); break;
    case 'straw': E(c, 0, -41, 16, 5, '#d9b65e'); Q(c, (k) => { k.moveTo(-8, -42); k.quadraticCurveTo(-7, -51, 0, -51); k.quadraticCurveTo(7, -51, 8, -42); k.quadraticCurveTo(0, -39.6, -8, -42); }, '#e6c776'); band(c, -43, '#7a5a96', 2, 7.8); for (let i = 0; i < 5; i++) { const a = i * 1.257; E(c, 7 + Math.cos(a) * 2.2, -45 + Math.sin(a) * 2.2, 1.5, 1.5, '#ff9ab8', null); } E(c, 7, -45, 1.3, 1.3, '#ffe07a', null); break;
    case 'cap': Q(c, (k) => { k.moveTo(-9.6, -39); k.quadraticCurveTo(-11, -49.5, 1, -49); k.quadraticCurveTo(11, -47, 9.6, -39.6); k.quadraticCurveTo(0, -41.8, -9.6, -39); }, f.hatc); P(c, [3, -41.4, 14.5, -39, 13, -37.2, 4, -38.6], shade(f.hatc, 0.75), INK, 1.3); break;
    case 'helmet': Q(c, (k) => { k.moveTo(-10.6, -39); k.quadraticCurveTo(-10, -50.5, 0, -50.5); k.quadraticCurveTo(10, -50.5, 10.8, -39); k.closePath(); }, '#c9963a'); P(c, [-12.5, -39.4, 13.5, -39.4], null, INK, 4.2, false); P(c, [-12, -39.4, 13, -39.4], null, '#a87a2c', 2.2, false); E(c, 4, -45, 3, 3, '#fff0b0', INK, 1.3); glow(c, 4, -45, 15, '#ffe08a', 0.5); break;
    case 'post': RR(c, -8.6, -49, 17.2, 8.4, 2, '#33405a'); band(c, -41.4, '#d8b04a', 2, 8.6); P(c, [1, -41, 13, -39.6, 11.6, -37.6, 2, -38.8], '#1c2436', INK, 1.3); E(c, 2.4, -45.4, 2, 2, '#ffe08a', INK, 1); break;
  }
  c.restore();
}
/** Whatever a villager will not put down, held at (x, y). */
function folkProp(c, f, x, y, t) {
  const stick = (y0, y1, col = WOOD, lw = 2.2) => { P(c, [x, y0, x, y1], null, INK, lw + 2.2, false); P(c, [x, y0, x, y1], null, col, lw, false); };
  switch (f.prop) {
    case 'sack': P(c, [x - 5, y + 11, x - 6, y - 2, x - 2, y - 7, x + 5, y - 7, x + 9, y - 2, x + 8, y + 11], '#c9b48c', INK, 1.7); P(c, [x - 2, y - 7, x - 4, y - 11, x + 7, y - 11, x + 5, y - 7], '#b59f76', INK, 1.4); P(c, [x - 1, y + 3, x + 4, y + 3], null, '#8a7450', 1.4, false); break;
    case 'slate': RR(c, x - 3, y - 9, 13, 16, 1.5, '#26322e', '#8a6438', 2); for (let i = 0; i < 4; i++) P(c, [x + i * 1.9, y - 5, x + i * 1.9, y + 0.5], null, '#e8e4d8', 1, false); P(c, [x - 1, y, x + 7, y - 4.6], null, '#e8e4d8', 1, false); break;
    case 'paddle': stick(y + 13, y - 24); P(c, [x - 3.4, y - 22, x + 3.4, y - 22, x + 4, y - 36, x, y - 40, x - 4, y - 36], '#9a7044', INK, 1.5); break;
    case 'rod': P(c, [x - 2, y + 6, x + 12, y - 36], null, INK, 3.4, false); P(c, [x - 2, y + 6, x + 12, y - 36], null, '#a88452', 1.6, false); P(c, [x + 12, y - 36, x + 15 + Math.sin(t * 1.5) * 1.5, y - 12], null, 'rgba(230,240,255,0.7)', 0.8, false); P(c, [x + 13, y - 12, x + 19, y - 9, x + 13, y - 5, x + 15, y - 9], '#8ab0c8', INK, 1); break;
    case 'lamp': P(c, [x, y, x, y + 4], null, INK, 1.6, false); RR(c, x - 4, y + 4, 8, 10, 2, '#ffc65a'); P(c, [x - 5, y + 4, x, y, x + 5, y + 4], '#3a3c48', INK, 1.2); glow(c, x, y + 9, 22 + Math.sin(t * 5) * 2, '#ffb040', 0.5); break;
    case 'pick': stick(y + 13, y - 20, WOOD, 2.6); P(c, [x - 13, y - 13, x - 5, y - 21, x + 5, y - 21, x + 13, y - 13, x + 4, y - 17, x - 4, y - 17], '#9aa2b0', INK, 1.4); break;
    case 'book': P(c, [x - 5, y - 6, x + 1, y - 4, x + 1, y + 6, x - 5, y + 4], '#efe6d0', INK, 1.3); P(c, [x + 1, y - 4, x + 9, y - 7, x + 9, y + 3, x + 1, y + 6], '#e0d4b6', INK, 1.3); for (let i = 0; i < 3; i++) P(c, [x + 3, y - 2 + i * 2.6, x + 7, y - 3.6 + i * 2.6], null, '#6a5a4a', 0.8, false); P(c, [x + 6, y - 6, x + 13, y - 20, x + 15, y - 14], '#f4f0ff', INK, 1); break;
    case 'letter': RR(c, x - 3, y - 6, 14, 10, 1, '#efe6d0', INK, 1.4); P(c, [x - 3, y - 6, x + 4, y, x + 11, y - 6], null, INK, 1.1, false); E(c, x + 4, y, 1.9, 1.9, '#b0303a', INK, 0.8); break;
    case 'spear': stick(y + 14, y - 32); P(c, [x, y - 46, x + 4, y - 35, x, y - 31, x - 4, y - 35], '#cdd4e0', INK, 1.4); P(c, [x, y - 30, x + 11 + Math.sin(t * 2) * 2, y - 27, x, y - 22], '#d8b04a', INK, 1.1); break;
    case 'cane': P(c, [x, y + 14, x, y - 5, x + 3, y - 9, x + 7, y - 6], null, INK, 4.2, false); P(c, [x, y + 14, x, y - 5, x + 3, y - 9, x + 7, y - 6], null, '#7a4a2c', 2.2, false); break;
    case 'mug': RR(c, x - 3, y - 8, 9, 11, 1.5, '#9a7044', INK, 1.5); P(c, [x + 6, y - 5, x + 10, y - 4, x + 10, y, x + 6, y + 1], null, INK, 1.8, false); for (const k of [-1.6, 1.6, 4.6]) E(c, x + k, y - 9, 2.4, 2, '#fff8e8', INK, 0.8); break;
    case 'list': RR(c, x - 3, y - 11, 13, 17, 1, '#7a5636', INK, 1.5); RR(c, x - 1.4, y - 8.6, 9.8, 13, 0.5, '#efe6d0', null); for (let i = 0; i < 4; i++) P(c, [x + 0.4, y - 6 + i * 2.9, x + 6.6 - (i % 2) * 2, y - 6 + i * 2.9], null, i === 1 ? '#b0303a' : '#5a4a3a', 1, false); RR(c, x + 1, y - 13, 5, 3, 1, '#c8a050', INK, 1); break;
  }
}
/** Hired hands share the build of a hero class, but never the colours. */
const HIRED = {
  runa: { cloth: '#7a4a6a', trim: '#f0c070', skin: '#9a6848', hair: '#1c161a', shoe: '#33241c' },
  bertram: { cloth: '#3c5a34', trim: '#c9ced8', skin: '#e8c0a4', hair: '#c9c4bc', cape: '#5a6a34', shoe: '#2c2420' },
  ilse: { cloth: '#e0d8c8', trim: '#c23a44', skin: '#e2b89c', hair: '#8a4a2a', band: '#c23a44', shoe: '#4a3a30', style: 'long', plain: 1 },
  tovin: { plain: 1, cloth: '#8a4a22', trim: '#ffb84a', skin: '#7a4e36', hair: '#e07a2a', shoe: '#2a1c14' },
  nessa: { cloth: '#8ab4cc', trim: '#ffffff', skin: '#d9e2ec', hair: '#eef6ff', shoe: '#3a4a5c' },
};
export const palOf = (id) => HIRED[id] || null;
export const clothOf = (cls) => HERO[cls] || HERO.knight;
export const NPC_LOOK = {
  oma: ['oma', '#b78cff', 1.08], krims: ['krims', '#7a5a45', 1.0], ratqueen: ['ratmother', '#c9a08a', 1.2], knollo: ['knoll', '#d9534f', 1.15],
  crab: ['brack', '#ff6b5c', 1.15], kleckso: ['corvin', '#6a6ab0', 1.1], king: ['king', '#7f86b8', 1.15],
  brakka: ['folk'], wirt: ['folk'], mara: ['mara', '#8a8f9c', 1.0],
  runa: ['hero', 'rogue', 1], bertram: ['hero', 'knight', 1], keks: ['dog', '#a8743a', 1.0], ilse: ['hero', 'monk', 1], tovin: ['hero', 'shifter', 1], nessa: ['hero', 'sorc', 1],
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ['v' + i, ['folk']])),
};
const BOSS_NPC = { ratqueen: 1, knollo: 1, crab: 1, kleckso: 1, king: 1 };
export function drawNpc(c, id, t, extra) {
  const L = NPC_LOOK[id], boss = !!BOSS_NPC[id];
  if (L[0] === 'folk') return drawFolk(c, id, t);
  if (L[0] === 'hero') { c.save(); c.scale(L[2], L[2]); drawHero(c, L[1], { t: t * 0.6, face: 1, calm: 1, pal: palOf(id) }); c.restore(); return; }
  shadow(c, 12 * L[2]);
  drawCreature(c, L[0], L[1], boss ? t * 0.35 : t, { scale: L[2], extra });
}

/** A window in a slanted wall, from x0 to x1. k is the slope of that wall, so frame, bars and sill all run along with it. */
function houseWindow(c, x0, x1, k, lit) {
  const quad = (a, b, top, bot) => [a, top + a * k, b, top + b * k, b, bot + b * k, a, bot + a * k], xm = (x0 + x1) / 2;
  P(c, quad(x0 - 2, x1 + 2, -9, 7), '#3a2a20', INK, 1.4);
  P(c, quad(x0, x1, -7, 5), lit ? '#ffb84a' : '#0c0a10', null);
  if (lit) P(c, quad(x0, x1, -1, 5), '#ffd079', null);
  P(c, [xm, -7 + xm * k, xm, 5 + xm * k], null, '#3a2a20', 1.6, false); P(c, [x0, -1 + x0 * k, x1, -1 + x1 * k], null, '#3a2a20', 1.6, false);
  P(c, quad(x0 - 3.5, x1 + 3.5, 6, 8.5), '#5a4434', INK, 1.1);
  if (lit) glow(c, xm, -1 + xm * k, x1 - x0, '#ffb040', 0.32);
}
const PLACE = scenery({ E, P, RR, glow, flame, shade, grim, rgba, houseWindow, shadow, INK, WOOD, WH, LOW, model: (...a) => CAST.thing(...a) });
export const houseFront = (c, v, lit, t) => PLACE.houseFront(c, v, lit, t);
export const makeTiles = PLACE.makeTiles;
/** Floats over somebody who has a story to tell. */
/** The models have arrived: what was painted before is painted again. */
export const forgetPictures = () => sheets.clear();
export const drawTile = (c, im, x, y) => c.drawImage(im, x, y, im.width / (im.z || 1), im.height / (im.z || 1));
export function drawTaleMark(c, t) { c = over(c); const y = -62 + Math.sin(t * 2.4) * 3; glow(c, 0, y, 16, '#ffd870', 0.55); star(c, 0, y, 8, '#ffe9a0', INK, 4, 0); }
// ---------------------------------------------------------------- props
/** The same things as models. Answers false for what is still a drawing. */
function prop3D(c, p, t, G) { models.owner = p; try { return standing(c, p, t, G); } finally { models.owner = null; } } // so its shadow knows whose it is
function standing(c, p, t, G) {
  const T = CAST.thing, L = (yaw, x, y, z, r, q, a) => { const [X, Y] = CAST.onThing(yaw, x, y, z); glow(c, X, Y, r, q, a); }, side = Math.PI / 2;
  switch (p.kind) {
    case 'lamp': { const v = G && G.event, lit = p.lit || (v && v.kind === 'vigil' && (v.on || v.lit)); shadow(c, 10); if (!T(c, 'lamp', lit ? { yaw: side } : { yaw: side, id: 'off', dye: { body: { 30: '#2c3050' } } })) return false; if (lit) L(side, 0.28, 0.9, 0, 34, '#ffb040', 0.7); else L(side, 0.28, 0.9, 0, 12, '#6a7ad0', 0.25 + Math.sin(t * 3) * 0.1); return true; }
    case 'chest': shadow(c, 16); if (!T(c, p.open ? 'chestOpen' : 'chest')) return false; if (p.open) L(0, 0, 0.3, 0, 17, '#ffd84d', 0.35); return true;
    case 'shrine': shadow(c, 14); if (!T(c, 'shrine', p.used ? { id: 'off', dye: { body: { 30: '#2a2c36' } } } : {})) return false; if (!p.used) { glow(c, 0, -22, 20 + Math.sin(t * 4) * 3, '#ffd84d', 0.5); for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; star(c, Math.cos(a) * 15, -22 + Math.sin(a * 1.3) * 11, 2, '#ffe9a0', null); } } return true;
    case 'up': if (p.gate || !T(c, 'up', { s: 0.82, dim: 0.36 })) return false; glow(c, 0, -40, 22 + Math.sin(t * 2) * 3, '#ffd9a0', 0.14); { const y = -58 + Math.sin(t * 4) * 3; P(c, [-6, y, 0, y - 6, 6, y], null, INK, 5, false); P(c, [-6, y, 0, y - 6, 6, y], null, '#ffe2b0', 2.5, false); } return true;
    case 'tree': { const h = Math.abs(Math.floor((p.x || 0) * 7 + (p.y || 0) * 13)); shadow(c, 16); return T(c, h % 2 ? 'tree1' : 'tree2', { yaw: h * 0.9, s: 1.1 + (h % 3) * 0.07 }); }
    case 'rock': shadow(c, 16); return T(c, 'rock2', { yaw: (p.x || 0) * 2.3 });
    case 'lantern': { shadow(c, 18); if (!T(c, 'lantern')) return false; const n = G ? G.lights : 0; if (n) glow(c, 0, -64, 44 + n * 5 + Math.sin(t * 3) * 3, '#ffd890', 0.35 + n * 0.06); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 5.2; flame(c, x, -52 - (i % 2) * 9, 0.85, ACTS[i].light, t + i); } return true; }
    case 'well': shadow(c, 25); if (!T(c, 'well')) return false; L(0, 0, 0.3, 0, 20 + Math.sin(t * 3) * 2, '#8a5aff', 0.28); return true;
    case 'stall': shadow(c, 24); return T(c, 'stall', { s: 1.08 });
    case 'board': shadow(c, 14); return T(c, 'board', { s: 1.05 });
    case 'cart': case 'wagon': shadow(c, 22); if (!T(c, 'cart', { s: 1.12, yaw: 0.35 })) return false; if (p.goal) goalMark(c, -56, t); return true;
    case 'brazier': shadow(c, 9); if (!T(c, 'brazier')) return false; flame(c, 0, -23, 1.3, '#ff9a3a', t + p.x); glow(c, 0, -27, 30, '#ffb060', 0.5); return true;
    case 'camp': shadow(c, 17); if (!T(c, 'camp')) return false; if (!p.used) { flame(c, 0, -4, 2, '#ff9a3a', t); flame(c, -5, -2, 1.2, '#ffb84a', t + 1); glow(c, 0, -12, 60, '#ffa050', 0.5); } else glow(c, 0, -4, 22, '#ff7030', 0.4); return true;
    case 'relic': { const y = Math.sin(t * 2) * 2; shadow(c, 9); glow(c, 0, -12, 22, '#ffd070', 0.5 + Math.sin(t * 4) * 0.15); c.save(); c.translate(0, y - 6); const ok = T(c, 'relic'); c.restore(); return ok; }
    case 'cage': { shadow(c, 20); if (!T(c, 'cage', { id: 'b', parts: ['back'] })) return false; if (!p.open) { c.save(); c.translate(0, -2); c.scale(0.8, 0.8); drawNpc(c, p.who, t * 0.5); c.restore(); } return T(c, 'cage', p.open ? { id: 'o', parts: ['body'] } : { id: 'f', parts: ['body', 'door'] }); }
  } return false;
}
export function drawProp(c, p, t, G) {
  if (people3D() && prop3D(c, p, t, G)) return;
  switch (p.kind) {
    case 'lamp': { // a lantern on a post, cold until somebody comes
      const v = G && G.event, lit = p.lit || (v && v.kind === 'vigil' && (v.on || v.lit));
      shadow(c, 10); P(c, [0, 0, 0, -46], null, INK, 6, false); P(c, [0, 0, 0, -46], null, '#4a4652', 3.4, false); P(c, [0, -46, 13, -46, 13, -40], null, INK, 5, false); P(c, [0, -46, 13, -46, 13, -40], null, '#4a4652', 2.6, false);
      P(c, [8, -40, 18, -40, 20, -25, 6, -25], lit ? '#ffd080' : '#2a2c40', INK, 1.8); P(c, [6, -40, 13, -46, 20, -40], '#3a3642', INK, 1.4); if (lit) { E(c, 13, -31, 3.4, 5 + Math.sin(t * 12), '#fff2c0', null); glow(c, 13, -32, 34, '#ffb040', 0.7); } else glow(c, 13, -32, 12, '#6a7ad0', 0.25 + Math.sin(t * 3) * 0.1); break; }
    case 'dummy': drawCreature(c, 'dummy', '#d8b868', t); break;
    case 'chest': PLACE.thing.chest(c, p.open); break;
    case 'page': {
      const y = -22 + Math.sin(t * 3) * 3;
      glow(c, 0, y, 22, '#ffe0a0', 0.4);
      c.save(); c.translate(0, y); c.rotate(Math.sin(t * 2) * 0.15); P(c, [-8, -10, 7, -10, 8, -4, 7, 10, -8, 10, -7, 2], '#d8c9a0'); for (let i = 0; i < 4; i++) P(c, [-5, -6 + i * 4, 5 - (i % 2) * 3, -6 + i * 4], null, '#5a4a3a', 1.2, false); c.restore();
      break; }
    case 'shrine':
      shadow(c, 12); P(c, [-8, 0, -6, -30, 0, -36, 6, -30, 8, 0], '#4a4c58'); P(c, [-6, -30, 0, -26, 6, -30], null, shade('#4a4c58', 0.6), 1.2, false);
      if (!p.used) { P(c, [0, -22, -3, -16, 0, -10, 3, -16], null, '#ffe14d', 1.8); glow(c, 0, -16, 20 + Math.sin(t * 4) * 3, '#ffd84d', 0.55); for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; star(c, Math.cos(a) * 14, -18 + Math.sin(a * 1.3) * 10, 2, '#ffe9a0', null); } }
      else P(c, [0, -22, -3, -16, 0, -10, 3, -16], null, '#2a2c36', 1.8);
      break;
    case 'stairs': if (p.gate === 'door') { drawDoor(c, p, t); break; } if (p.gate) { drawTrail(c, p, t); break; } PLACE.thing.stairs(c, t); break;
    case 'up': if (p.gate) { if (p.home) drawWay(c, p, t); else drawTrail(c, p, t); break; } // steps out of the floor, with daylight or torchlight falling down them
      shadow(c, 20);
      for (let i = 0; i < 4; i++) { const y = -i * 6, w = 24 - i * 3; P(c, [-w, y - i * 2, 0, y - i * 2 + w / 2, 0, y - i * 2 + w / 2 - 6, -w, y - i * 2 - 6], '#4a4652', INK, 1.2); P(c, [0, y - i * 2 + w / 2, w, y - i * 2, w, y - i * 2 - 6, 0, y - i * 2 + w / 2 - 6], '#3a3642', INK, 1.2); P(c, [-w, y - i * 2 - 6, 0, y - i * 2 + w / 2 - 6, w, y - i * 2 - 6, 0, y - i * 2 - w / 2 - 6], shade('#7a7482', 0.8 + i * 0.12), INK, 1.2); }
      glow(c, 0, -34, 30 + Math.sin(t * 2) * 3, '#ffd9a0', 0.4);
      { const y = -52 + Math.sin(t * 4) * 3; P(c, [-6, y, 0, y - 6, 6, y], null, INK, 5, false); P(c, [-6, y, 0, y - 6, 6, y], null, '#ffe2b0', 2.5, false); }
      break;
    case 'portal': {
      E(c, 0, 0, 18, 8, null, '#3ac8ff', 2); glow(c, 0, -2, 22, '#3ac8ff', 0.5);
      c.save(); c.translate(0, -28);
      glow(c, 0, 0, 40, '#4aa8ff', 0.55);
      E(c, 0, 0, 14, 23, '#06121e', '#8ce0ff', 2.5);
      for (let i = 0; i < 5; i++) { const a = t * (1.2 + i * 0.5) + i * 1.3; c.beginPath(); c.ellipse(0, 0, 12 - i * 2, 20 - i * 3.5, 0, a, a + 1.6); c.strokeStyle = ['#3ac8ff', '#b78cff', '#ffffff', '#3ac8ff', '#b78cff'][i]; c.lineWidth = 2.2 - i * 0.3; c.stroke(); }
      for (let i = 0; i < 6; i++) { const k = (t * 0.6 + i / 6) % 1, a = i * 2.3 + t; star(c, Math.cos(a) * 20 * (1 - k), Math.sin(a) * 30 * (1 - k), 2.2 * (1 - k) + 0.6, '#c8f4ff', null); }
      c.restore();
      break; }
    case 'light': {
      const y = -24 + Math.sin(t * 3) * 4, col = p.color || '#ffe14d';
      E(c, 0, 0, 12, 5, rgba(col, 0.3), null); glow(c, 0, y - 8, 34 + Math.sin(t * 5) * 4, col, 0.6);
      flame(c, 0, y, 1.8, col, t);
      break; }
    case 'tree': PLACE.thing.tree(c); break;
    case 'house': PLACE.house(c, p.v, !p.dark, t); break;
    case 'lantern': {
      shadow(c, 18); RR(c, -5, -46, 10, 46, 2, '#3a3c48'); RR(c, -9, -6, 18, 6, 2, '#2a2c36');
      RR(c, -15, -84, 30, 40, 5, 'rgba(20,18,30,0.85)'); for (const x of [-15, 0, 15]) P(c, [x, -84, x, -44], null, INK, 3, false);
      P(c, [-20, -84, 0, -102, 20, -84], '#3a3c48');
      const n = G ? G.lights : 0;
      if (n) glow(c, 0, -64, 44 + n * 5 + Math.sin(t * 3) * 3, '#ffd890', 0.35 + n * 0.06);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 5.2; flame(c, x, -52 - (i % 2) * 9, 0.85, ACTS[i].light, t + i); }
      if (!n) { E(c, 0, -52, 5, 2, '#1a1820', null); }
      break; }
    case 'well': PLACE.thing.well(c, t); break;
    case 'way': drawWay(c, p, t); break;
    case 'stall': PLACE.thing.stall(c); break;
    case 'npc': drawNpc(c, p.id, t); break;
    case 'board':
      shadow(c, 14); P(c, [-14, 0, -14, -40], null, INK, 4.5, false); P(c, [14, 0, 14, -40], null, INK, 4.5, false); P(c, [-14, 0, -14, -40], null, WOOD, 2, false); P(c, [14, 0, 14, -40], null, WOOD, 2, false);
      RR(c, -19, -44, 38, 28, 2, '#5a4030'); RR(c, -14, -40, 11, 13, 1, '#e8dcc0'); RR(c, 1, -41, 12, 9, 1, '#d8ccb0'); RR(c, 2, -29, 10, 10, 1, '#e8dcc0'); E(c, -8, -39, 1.3, 1.3, '#b0283a', null); E(c, 7, -40, 1.3, 1.3, '#b0283a', null);
      break;
    case 'cart': case 'wagon':
      shadow(c, 22); P(c, [-22, -10, 20, -10, 24, -24, -24, -24], '#5a4030'); P(c, [-22, -17, 22, -17], null, '#3a2a20', 1.5, false); P(c, [20, -14, 36, -8], null, INK, 3.5, false); P(c, [20, -14, 36, -8], null, WOOD, 1.6, false);
      E(c, -12, -6, 8, 8, '#3a2a20', INK, 2); E(c, -12, -6, 2, 2, '#8a7a60', null); E(c, 12, -6, 8, 8, '#3a2a20', INK, 2); E(c, 12, -6, 2, 2, '#8a7a60', null); RR(c, -14, -34, 12, 10, 2, '#7a6a4a'); RR(c, 2, -32, 10, 8, 2, '#6a5a3e'); if (p.goal) goalMark(c, -48, t);
      break;
    case 'rock': PLACE.thing.rock(c); break;
    case 'brazier':
      shadow(c, 10); P(c, [-2, 0, -2, -18, 2, -18, 2, 0], '#3a3c48'); P(c, [-9, -18, 9, -18, 6, -11, -6, -11], '#2a2c36'); flame(c, 0, -19, 1.3, '#ff9a3a', t + p.x); glow(c, 0, -24, 30, '#ffb060', 0.5);
      break;
    case 'camp':
      E(c, 0, 0, 20, 10, 'rgba(0,0,0,0.35)', null); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; E(c, Math.cos(a) * 15, Math.sin(a) * 7.5, 3.4, 2.6, '#5a5a62', INK, 1); }
      P(c, [-9, 2, 9, -4], null, INK, 5.5, false); P(c, [-9, -4, 9, 2], null, INK, 5.5, false); P(c, [-9, 2, 9, -4], null, WOOD, 3, false); P(c, [-9, -4, 9, 2], null, WOOD, 3, false);
      if (!p.used) { flame(c, 0, 0, 2, '#ff9a3a', t); flame(c, -5, 1, 1.2, '#ffb84a', t + 1); glow(c, 0, -10, 60, '#ffa050', 0.5); } else { glow(c, 0, -2, 22, '#ff7030', 0.4); }
      P(c, [-34, 6, -18, 12, -18, 7, -34, 1], '#4a3626', INK, 1.4); E(c, -18, 9.5, 2.6, 3, '#8a6a4a', INK, 1); P(c, [24, 6, 24, -12], null, WOOD, 2, false); RR(c, 18, -18, 12, 9, 1, '#e8dcc0', INK, 1);
      break;
    case 'built': drawBuilt(c, p.id, t); break;
    case 'pond': PLACE.thing.pond(c, t); break;
    case 'cage':
      shadow(c, 18); P(c, [-15, 0, 15, 0, 15, -4, -15, -4], '#3a3c48'); if (!p.open) { c.save(); c.translate(0, -3); c.scale(0.8, 0.8); drawNpc(c, p.who, t * 0.5); c.restore(); }
      for (let x = -15; x <= 15; x += 6) P(c, [x, -3, x, -44], null, p.open && x > -4 && x < 10 ? 'rgba(0,0,0,0)' : INK, 3, false);
      for (let x = -15; x <= 15; x += 6) if (!(p.open && x > -4 && x < 10)) P(c, [x, -3, x, -44], null, '#7a7e8a', 1.4, false);
      P(c, [-17, -44, 17, -44, 12, -50, -12, -50], '#3a3c48');
      break;
    case 'hen': {
      const hop = p.run ? Math.abs(Math.sin(t * 16)) * 4 : 0, f = p.face || 1; if (modelled('hen')) { shadow(c, 7); if (figure(c, 'hen', '#efe6d6', t + (p.x || 0), { face: f, moving: !!p.run, yaw: p.yaw })) break; }
      shadow(c, 7); c.save(); c.translate(0, -hop); c.scale(f, 1);
      P(c, [-2, 0, -2, -5], null, '#d8903a', 1.6, false); P(c, [2, 0, 2, -5], null, '#d8903a', 1.6, false);
      P(c, [-6, -9, -13, -16, -5, -13], '#d8c8b0'); E(c, 0, -10, 8, 6, '#efe6d6', INK, 1.4); E(c, 7, -17, 4, 4, '#efe6d6', INK, 1.4);
      P(c, [5, -20, 6, -24, 8, -21, 10, -23, 10, -19], '#c0303a', INK, 1); P(c, [10, -17, 15, -16, 10, -15], '#e8a83a', INK, 1); E(c, 8, -18, 0.9, 0.9, INK, null);
      c.restore(); break; }
    case 'herb':
      glow(c, 0, -7, 13, '#8fe04a', 0.35 + Math.sin(t * 3 + p.x) * 0.1); P(c, [0, 0, -2, -12], null, '#3a7a3a', 2, false); P(c, [0, -2, 5, -10], null, '#3a7a3a', 2, false); E(c, -2, -13, 3.5, 3, '#c8f08a', INK, 1); E(c, 5, -11, 3, 2.6, '#f0e08a', INK, 1);
      break;
    case 'relic':
      shadow(c, 9); glow(c, 0, -12, 22, '#ffd070', 0.5 + Math.sin(t * 4) * 0.15); RR(c, -7, -16 + Math.sin(t * 2) * 2, 14, 12, 2, '#b98a3a'); P(c, [-7, -10 + Math.sin(t * 2) * 2, 7, -10 + Math.sin(t * 2) * 2], null, INK, 1.2, false); E(c, 0, -10 + Math.sin(t * 2) * 2, 2, 2, '#ffe9a0', INK, 1);
      break;
  }
}

/** A trodden tile between a gate and the middle of the village. */
export function drawRoad(c, x, y, h, stone) {
  c.globalAlpha = stone ? 0.5 : 0.62; P(c, [x, y, x + 32, y + 16, x, y + 32, x - 32, y + 16], stone ? '#3c3a3e' : '#5a4530', null);
  c.globalAlpha = 0.5; for (let i = 0; i < 3; i++) E(c, x - 15 + ((h >> (i * 4)) % 30), y + 10 + ((h >> (i * 5 + 2)) % 13), 3.2 - i * 0.6, 1.6, stone ? '#77747a' : '#8a7050', null);
  c.globalAlpha = 1;
}
/** Where a path leaves the clearing: two posts, a lantern and a board that points the way. */
function drawTrail(c, p, t) {
  const s = p.ax === 'x' ? 1 : -1, stone = p.way >= 2;
  for (const k of [-1, 1]) { const x = 33 * s * k, y = 16.5 * k, h = k < 0 ? 46 : 25; E(c, x, y, 10, 4, 'rgba(0,0,0,0.35)', null); if (stone) { P(c, [x - 9, y + 3, x - 7, y - 8, x + 7, y - 8, x + 9, y + 3], '#5f656e'); P(c, [x - 6, y - 8, x - 5, y - 15, x + 5, y - 15, x + 6, y - 8], '#747b85'); } P(c, [x, y, x, y - h], null, INK, 9, false); P(c, [x, y, x, y - h], null, WOOD, 6, false); }
  const x = -33 * s, y = -16.5, d = p.ax === 'y' ? -1 : 1; P(c, [x - d * 15, y - 42, x + d * 13, y - 42, x + d * 20, y - 36, x + d * 13, y - 30, x - d * 15, y - 30], '#7a5a3c', INK, 1.7); P(c, [x - 10, y - 36, x + 9, y - 36], null, '#4a3424', 1.6, false);
  RR(c, x - 4, y - 28, 8, 10, 2, '#ffb84a'); glow(c, x, y - 23, 20 + Math.sin(t * 5) * 2, '#ffb040', 0.5);
}
/** The way into the dungeon below a land: 0 cellar, 1 grotto, 2 mine, 3 archive, 4 keep. The steps begin behind the door. */
function drawDoor(c, p, t) {
  const s = p.ax === 'x' ? 1 : -1, w = p.way, at = (u, h) => [u * 32 * s, u * 16 - h], Q = (l, f, o, lw) => P(c, l.flatMap(([u, h]) => at(u, h)), f, o, lw), out = s > 0 ? -1 : 1;
  const [A, B, D] = [['#5c5348', '#74695a', '#463e36'], ['#4a5650', '#5d6b62', '#38423e'], ['#5e5a60', '#76727a', '#444048'], ['#5a6674', '#76838f', '#424c58'], ['#4e4a5e', '#676279', '#393546']][w], top = w === 4 ? 84 : 72;
  E(c, 0, 4, 62, 24, 'rgba(0,0,0,0.35)', null);
  if (w < 3) { c.beginPath(); c.ellipse(0, -18, 66, 62, 0, Math.PI, 0); c.lineTo(66, 0); c.lineTo(-66, -0); c.closePath(); c.fillStyle = w === 0 ? '#3e4a2c' : w === 1 ? '#30443a' : '#4a474c'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
  Q([[-1.35, -2], [1.35, -2], [1.35, top], [-1.35, top]], A, INK, 2);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 5; i++) { const u = -1.35 + i * 0.54 + (r % 2 ? 0.27 : 0), v = Math.min(1.35, u + 0.5); if (u < 1.3) Q([[u, r * 12], [v, r * 12], [v, r * 12 + 10.5], [u, r * 12 + 10.5]], (r * 3 + i * 5) % 4 ? A : (r + i) % 2 ? B : D, 'rgba(10,8,14,0.55)', 1); }
  Q([[-0.72, -2], [0.72, -2], [0.72, 40], [0.42, 53], [0, 58], [-0.42, 53], [-0.72, 40]], '#08070c', INK, 2.4);
  for (let i = 0; i < 4; i++) { const h = 9 - i * 1.5, y = i * 7.5; Q([[-0.68 + i * 0.05, y], [0.68 - i * 0.05, y], [0.68 - i * 0.05, y + h * 0.5], [-0.68 + i * 0.05, y + h * 0.5]], `rgba(150,146,160,${0.5 - i * 0.12})`, null); }
  for (const u of [-0.86, 0.86]) { Q([[u - 0.13, -3], [u + 0.13, -3], [u + 0.13, 44], [u - 0.13, 44]], w === 2 ? WOOD : B, INK, 1.7); const [x, y] = at(u, 47); P(c, [x, y + 9, x, y], null, INK, 4.5, false); E(c, x, y - 4 + Math.sin(t * 9 + u) * 0.6, 3.6, 6, '#ffb040', null); E(c, x, y - 3, 1.8, 3.4, '#fff0b0', null); glow(c, x, y - 4, 24 + Math.sin(t * 7 + u * 3) * 2, '#ff9a40', 0.5); }
  if (w === 0) Q([[-1.5, top - 1], [1.5, top - 1], [1.5, top + 8], [-1.5, top + 8]], '#6a4c36', INK, 2);
  if (w === 1) for (const [u, h, r] of [[-1.2, 74, 9], [-0.5, 80, 12], [0.4, 77, 10], [1.15, 72, 8]]) { const [x, y] = at(u, h); P(c, [x, y + 6, x, y - r * 0.6], null, '#d8c8b0', r * 0.5, false); E(c, x, y - r * 0.7, r, r * 0.6, '#8a4a98', INK, 1.5); glow(c, x, y - r * 0.7, r * 2, '#d07ad0', 0.3); }
  if (w === 2) { Q([[-1.15, 54], [1.15, 54], [1.15, 64], [-1.15, 64]], WOOD, INK, 2); for (const u of [-0.25, 0.25]) { const a = at(u, 0); P(c, [a[0], a[1], a[0] - out * 26, a[1] + 13], null, '#9a9eaa', 2, false); } }
  if (w === 3) { Q([[-1.6, top], [1.6, top], [1.6, top + 7], [-1.6, top + 7]], B, INK, 2); Q([[-1.55, top + 7], [1.55, top + 7], [0, top + 30]], A, INK, 2); const [x, y] = at(0, top + 14); E(c, x, y, 5, 4, '#c8a850', INK, 1.4); }
  if (w === 4) { for (let i = 0; i < 5; i++) Q([[-1.4 + i * 0.6, top], [-1.05 + i * 0.6, top], [-1.05 + i * 0.6, top + 12], [-1.4 + i * 0.6, top + 12]], B, INK, 1.8); for (let i = -2; i <= 2; i++) Q([[i * 0.24 - 0.03, 40], [i * 0.24 + 0.03, 40], [i * 0.24 + 0.03, 55 - Math.abs(i) * 3], [i * 0.24 - 0.03, 55 - Math.abs(i) * 3]], '#8a8f9c', null); }
}
/** The way out into one of the five lands. The gap is two tiles wide and runs along p.ax. */
function drawWay(c, p, t) {
  const s = p.ax === 'x' ? 1 : -1, A = [-30 * s, -15], B = [30 * s, 15], both = (f) => { f(A[0], A[1], -s); f(B[0], B[1], s); };
  const post = (x, y, h, w = 6) => { E(c, x, y, w + 4, 4, 'rgba(0,0,0,0.35)', null); P(c, [x, y, x, y - h], null, INK, w + 3, false); P(c, [x, y, x, y - h], null, WOOD, w, false); };
  const beam = (y0, w, col) => { P(c, [A[0], A[1] - y0, B[0], B[1] - y0], null, INK, w + 3, false); P(c, [A[0], A[1] - y0, B[0], B[1] - y0], null, col, w, false); };
  const lamp = (x, y) => { P(c, [x, y - 8, x, y], null, INK, 1.6, false); RR(c, x - 4, y, 8, 10, 2, '#ffb84a'); glow(c, x, y + 5, 20 + Math.sin(t * 5 + x) * 2, '#ffb040', 0.5); };
  switch (p.way) {
    case 0: // the field gate: a hay-hung beam, both wings standing open
      both((x, y) => post(x, y, 58)); beam(56, 5, WOOD);
      both((x, y, k) => { for (const h of [10, 22, 34]) P(c, [x, y - h, x + k * 26, y - h + 4], null, INK, 5, false); for (const h of [10, 22, 34]) P(c, [x, y - h, x + k * 26, y - h + 4], null, '#7a5a3c', 2.6, false); });
      for (let i = -2; i <= 2; i++) { const x = i * 10 * s, y = i * 5 - 54; P(c, [x - 3, y, x + 3, y, x + 5 + Math.sin(t + i), y + 13, x - 5 + Math.sin(t + i), y + 13], '#c9a24a', INK, 1.4); P(c, [x - 3, y + 4, x + 3, y + 4], null, '#7a3a2a', 1.6, false); }
      lamp(0, -44); break;
    case 1: // the forest path: two dead trees that have grown together overhead
      both((x, y, k) => { E(c, x, y, 13, 5, 'rgba(0,0,0,0.35)', null); P(c, [x - 8, y + 2, x - 4, y - 34, x - k * 10, y - 66, x - k * 20, y - 70 - k * 4, x - k * 5, y - 50, x + 5, y - 30, x + 8, y + 2], '#3a2c26'); P(c, [x + k * 3, y - 34, x + k * 18, y - 50], null, INK, 5, false); P(c, [x + k * 3, y - 34, x + k * 18, y - 50], null, '#3a2c26', 2.6, false); });
      both((x, y, k) => { for (const [dx, dy, r] of [[k * 11, 2, 6], [-k * 9, 5, 4.4], [k * 5, -26, 4]]) { P(c, [x + dx, y + dy, x + dx, y + dy - r * 1.4], null, '#d8c8b0', r * 0.6, false); E(c, x + dx, y + dy - r * 1.5, r, r * 0.7, '#a85ab0', INK, 1.4); glow(c, x + dx, y + dy - r * 1.5, r * 3, '#d07ad0', 0.35 + Math.sin(t * 2 + dx) * 0.1); } });
      break;
    case 2: // the mine road: heavy props, rails and a pit lamp
      for (const k of [-9, 9]) P(c, [k - 24 * s * -1, k * 0.5 * -s - 12, k + 24 * s * -1, k * 0.5 * -s + 12], null, '#8a8e9a', 2, false);
      both((x, y) => post(x, y, 62, 9)); beam(62, 9, '#5a4030');
      both((x, y, k) => { P(c, [x, y - 40, x - k * 14, y - 60 - k * 7], null, INK, 7, false); P(c, [x, y - 40, x - k * 14, y - 60 - k * 7], null, WOOD, 4, false); });
      P(c, [-7, -60, 9, -76], null, INK, 4, false); P(c, [7, -60, -9, -76], null, INK, 4, false); P(c, [-7, -60, 9, -76], null, WOOD, 2, false); P(c, [7, -60, -9, -76], null, WOOD, 2, false); P(c, [3, -78, 9, -76, 14, -69], null, '#aab0bc', 3, false); P(c, [-3, -78, -9, -76, -14, -69], null, '#aab0bc', 3, false);
      lamp(0, -48); break;
    case 3: // the landing stage: planks over black water
      E(c, 0, 0, 50, 25, '#16283a', INK, 2); E(c, Math.sin(t) * 6, 4, 26, 5, 'rgba(140,190,220,0.22)', null);
      for (let i = -3; i <= 3; i++) P(c, [i * 7 * s - 20 * s * -1, i * 3.5 - 10, i * 7 * s + 20 * s * -1, i * 3.5 + 10], null, INK, 9, false); for (let i = -3; i <= 3; i++) P(c, [i * 7 * s - 20 * s * -1, i * 3.5 - 10, i * 7 * s + 20 * s * -1, i * 3.5 + 10], null, i % 2 ? '#6a5238' : '#5c4630', 6, false);
      both((x, y) => { post(x, y, 34, 7); for (const h of [14, 18, 22]) P(c, [x - 5, y - h, x + 5, y - h + 1], null, '#c8b48a', 2, false); });
      both((x, y, k) => { P(c, [x, y - 28, x + k * 11, y - 15, x + k * 22, y - 16], null, INK, 3.4, false); P(c, [x, y - 28, x + k * 11, y - 15, x + k * 22, y - 16], null, '#c8b48a', 1.6, false); });
      P(c, [A[0], A[1] - 34, A[0], A[1] - 62, A[0] + 12 * s, A[1] - 60], null, INK, 4, false); lamp(A[0] + 12 * s, A[1] - 54); break;
    default: // the pass road: snow-capped cairns with a torn banner
      both((x, y, k) => { E(c, x, y, 17, 7, 'rgba(0,0,0,0.35)', null); P(c, [x - 16, y + 3, x - 13, y - 14, x + 13, y - 14, x + 16, y + 3], '#6a7078'); P(c, [x - 12, y - 14, x - 9, y - 32, x + 9, y - 32, x + 12, y - 14], '#7c828a'); P(c, [x - 8, y - 32, x - 5, y - 47, x + 6, y - 46, x + 8, y - 32], '#6a7078'); P(c, [x - 7, y - 42, x - 5, y - 50, x + 1, y - 53, x + 7, y - 49, x + 8, y - 41, x + 3, y - 44, x - 2, y - 40], '#eef4fa', INK, 1.4); P(c, [x - 14, y - 10, x - 12, y - 16, x + 12, y - 16, x + 14, y - 10, x + 5, y - 12, x - 4, y - 9], '#eef4fa', INK, 1.2);
        const w = Math.sin(t * 2.4 + k) * 4; P(c, [x, y - 50, x, y - 84], null, INK, 4, false); P(c, [x, y - 84, x + 18, y - 80 + w * 0.4, x + 22 + w, y - 70, x + 15, y - 67, x, y - 66], '#3e5a86', INK, 1.6); });
      for (let i = 0; i < 6; i++) { const k = (t * 0.25 + i / 6) % 1; E(c, Math.sin(i * 7 + t) * 34, -80 + k * 84, 1.5, 1.5, 'rgba(255,255,255,0.8)', null); }
  }
  if (p.locked) { for (const k of [0, 14]) { P(c, [A[0], A[1] - 8 - k, B[0], B[1] - 24 + k], null, INK, 9, false); P(c, [A[0], A[1] - 8 - k, B[0], B[1] - 24 + k], null, '#5a4030', 6, false); } }
  else if (p.goal && !p.quiet) goalMark(c, -98, t);
}
/** The arrow over the next step of the story. */
export function goalMark(c, y0, t) {
  c = over(c);
  const y = y0 + Math.sin(t * 4) * 4;
  P(c, [-9, y - 9, 0, y, 9, y - 9], null, INK, 7, false); P(c, [-9, y - 9, 0, y, 9, y - 9], null, '#ffe14d', 3.6, false); glow(c, 0, y - 4, 20, '#ffe14d', 0.4);
}

export function drawPickup(c, p, t) {
  const y = -8 - Math.abs(Math.sin(t * 4 + p.x)) * 3 - (p.z || 0);
  E(c, 0, 0, 6, 2.5, 'rgba(0,0,0,0.35)', null);
  if (p.kind === 'gold') { E(c, 0, y, 5, 5, '#d8a830'); E(c, 0, y, 2.6, 2.6, null, '#8a6a1a', 1); E(c, -1.4, y - 1.6, 1.3, 1.3, '#fff0b0', null); glow(c, 0, y, 9, '#ffd84d', 0.3); }
  else if (p.kind === 'heart') { E(c, 0, y, 5.5, 5.5, '#b0182a'); E(c, -1.6, y - 1.8, 1.6, 1.3, '#ff8a9a', null); glow(c, 0, y, 13, '#ff2a4a', 0.5); }
  else if (p.kind === 'potion') { P(c, [-2, y - 10, 2, y - 10, 2, y - 5, 6, y + 1, 4, y + 6, -4, y + 6, -6, y + 1, -2, y - 5], '#b0182a'); RR(c, -2.5, y - 12, 5, 3, 1, WOOD, INK, 1.2); E(c, -2, y + 1, 1.4, 2, '#ff8a9a', null); glow(c, 0, y, 12, '#ff2a4a', 0.4); }
  else if (p.kind === 'item') {
    const col = p.color;
    const g = c.createLinearGradient(0, y, 0, y - 80); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0));
    const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(-4, y - 80, 8, 80); c.globalCompositeOperation = op;
    if (p.item && p.item.rar === 3) { // seen from the other end of the hall
      const h = c.createLinearGradient(0, y, 0, y - 260); h.addColorStop(0, rgba(col, 0.8)); h.addColorStop(1, rgba(col, 0)); c.globalCompositeOperation = 'lighter'; c.fillStyle = h; const w = 7 + Math.sin(t * 5) * 2; c.fillRect(-w, y - 260, w * 2, 260); c.globalCompositeOperation = op;
      for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; star(c, Math.sin(i * 9 + t * 2) * 13, y - k * 90, 3.4 * (1 - k), col, null); } glow(c, 0, y, 34, col, 0.5);
    }
    glow(c, 0, y, 16, col, 0.5);
    P(c, [-7, y + 5, -6, y - 4, 0, y - 8, 6, y - 4, 7, y + 5], '#4a3a2c'); P(c, [-6, y - 4, 0, y - 1, 6, y - 4], null, col, 1.6, false); E(c, 0, y - 1, 1.8, 1.8, col, INK, 1);
  }
}

/** s: {r, color, vis, vx, vy} */
export function drawShot(c, s, t) {
  const r = s.r * 30, ang = Math.atan2(((s.vx || 0) + (s.vy || 0)) * 16, ((s.vx || 0) - (s.vy || 0)) * 32);
  switch (s.vis) {
    case 'bone': c.rotate(ang); P(c, [-r - 3, -2, r + 4, 0, -r - 3, 2, -r, 0], s.color, INK, 1.3); glow(c, 0, 0, r + 7, '#7af0c0', 0.4); break;
    case 'rat': c.translate(0, 14); drawCreature(c, 'rat', s.color, t + (s.x || 0), { scale: 0.85, face: Math.cos(ang) < 0 ? -1 : 1 }); break;
    case 'coin': E(c, 0, 0, (r + 2) * Math.abs(Math.cos(t * 16)) + 1, r + 2, '#e0b030', INK, 1.4); glow(c, 0, 0, r + 9, '#ffd84d', 0.4); break;
    case 'star': glow(c, 0, 0, r + 6, s.color, 0.35); star(c, 0, 0, r + 4, '#cdd4e0', INK, 4, t * 22); E(c, 0, 0, 1.4, 1.4, INK, null); break;
    case 'leaf': c.rotate(ang); P(c, [-r - 3, -1.5, r + 4, 0, -r - 3, 1.5], shade(s.color, 0.7), INK, 1.2); glow(c, 0, 0, r + 6, s.color, 0.35); break;
    case 'pebble': c.rotate(ang); P(c, [-r - 7, 0, r + 2, 0], null, INK, 3.5, false); P(c, [-r - 7, 0, r + 2, 0], null, '#8a6a4a', 1.6, false); P(c, [r, -2.5, r + 6, 0, r, 2.5], '#cdd4e0', INK, 1); break;
    case 'spark': glow(c, 0, 0, r + 12, s.color, 0.6); E(c, 0, 0, r * 0.6, r * 0.6, '#ffffff', null); for (let i = 0; i < 3; i++) { const a = t * 30 + i * 2.1; bolt(c, 0, 0, Math.cos(a) * (r + 9), Math.sin(a) * (r + 9), s.color, Math.floor(t * 30) + i, 1); } break;
    case 'fire': c.rotate(ang); glow(c, 0, 0, r + 14, '#ff8a3a', 0.6); P(c, [-r - 12, 0, -r * 0.4, -r, r, 0, -r * 0.4, r], '#ff7a2a', null); E(c, 0, 0, r + 1, r + 1, s.color, shade(s.color, 0.5), 1.2); E(c, 1, 0, r * 0.5, r * 0.5, '#ffe9a8', null); break;
    default: glow(c, 0, 0, r + 9, s.color, 0.55); E(c, 0, 0, r, r, shade(s.color, 0.45), INK, 1.2); E(c, 0, 0, r * 0.55, r * 0.55, s.color, null); E(c, -1, -1, r * 0.25, r * 0.25, 'rgba(255,255,255,0.85)', null);
  }
}

/** Things the village has built with the hero's gold. */
function drawBuilt(c, id, t) {
  if (id === 'beds') { P(c, [-30, 0, 0, 15, 30, 0, 0, -15], '#3a2a1e', INK, 1.5); for (let i = 0; i < 14; i++) { const x = -20 + (i % 5) * 10 + (i % 2) * 3, y = -5 + Math.floor(i / 5) * 6 - Math.abs(x) * 0.05, s = Math.sin(t * 1.4 + i) * 1.2; P(c, [x, y, x + s, y - 9], null, '#4a8a3a', 1.6, false); E(c, x + s, y - 10, 3, 2.7, ['#ffd84d', '#ff8aa0', '#e8e4ff', '#ff9a4a'][i % 4], INK, 0.8); E(c, x + s, y - 10, 1, 1, '#7a4a10', null); } }
  else if (id === 'bench') { shadow(c, 18); for (const x of [-16, 14]) P(c, [x, 0, x, -10], null, INK, 4, false); P(c, [-22, -9, 20, -9, 24, -13, -18, -13], '#7a5636'); P(c, [-19, -14, -19, -25, 23, -25, 23, -14], '#6a4a2e'); P(c, [-19, -19.5, 23, -19.5], null, INK, 1.2, false); }
  else if (id === 'mill') { shadow(c, 24); P(c, [-20, 0, -13, -62, 13, -62, 20, 0, 0, 7], '#7a7060'); P(c, [-16, -60, 0, -82, 16, -60], '#5a2e28'); P(c, [-6, 4, -6, -16, 6, -16, 6, 4], '#2c1f16'); c.save(); c.translate(0, -56); c.rotate(t * 0.5); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); P(c, [0, 0, 0, -40], null, INK, 3, false); P(c, [1, -10, 11, -12, 9, -40, 1, -40], '#d8ccb0', INK, 1.2); } c.restore(); E(c, 0, -56, 3.5, 3.5, '#8a6a4a', INK, 1.2); }
  else if (id === 'bath') { shadow(c, 26); E(c, 0, -5, 26, 13, '#6a4a30'); E(c, 0, -13, 26, 12, '#7a5636'); E(c, 0, -13, 21, 9, '#5a9ab0', null); P(c, [-26, -8, 0, 4, 26, -8], null, '#3a3c48', 1.6, false); E(c, -8, -15, 5, 4, '#f0d040', INK, 1); E(c, -4, -19, 3, 2.8, '#f0d040', INK, 1); P(c, [-1, -19, 2, -18, -1, -17.5], '#e87a30', null); for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1; c.globalAlpha *= 1; E(c, -14 + i * 7 + Math.sin(t + i) * 4, -18 - k * 34, 4 + k * 6, 3 + k * 4, 'rgba(230,240,255,' + 0.28 * (1 - k) + ')', null); } }
  else if (id === 'school') { shadow(c, 20); P(c, [-18, 0, -18, -44], null, INK, 5, false); P(c, [18, 0, 18, -44], null, INK, 5, false); P(c, [-18, 0, -18, -44], null, WOOD, 2.6, false); P(c, [18, 0, 18, -44], null, WOOD, 2.6, false); P(c, [-26, -42, 0, -58, 26, -42], '#2a3248'); const a = Math.sin(t * 1.3) * 0.18; c.save(); c.translate(0, -42); c.rotate(a); P(c, [-8, 14, -5, 2, 5, 2, 8, 14], '#d8a83e', INK, 1.4); E(c, 0, 15, 2.2, 2.2, '#8a6a20', INK, 1); c.restore(); RR(c, -13, -22, 26, 16, 1, '#1e2e28', '#7a5636', 2); P(c, [-9, -17, -2, -17], null, '#e8e4d8', 1, false); P(c, [-9, -13, 7, -13], null, '#e8e4d8', 1, false); }
  else { shadow(c, 18); P(c, [-15, 0, -13, -16, 13, -16, 15, 0, 0, 6], '#6a6c78'); RR(c, -8, -11, 16, 6, 1, '#c89a3a', INK, 1); c.save(); c.translate(0, -17); c.scale(1.7, 1.7); drawProp(c, { kind: 'hen', x: 0 }, 0); c.globalCompositeOperation = 'source-atop'; c.restore(); glow(c, 0, -34, 26, '#ffe0a0', 0.25 + 0.1 * Math.sin(t * 2)); }
}
/** Portrait for dialogs and story pages. */
/** full: the whole figure; otherwise people show head and shoulders, so that there is a face to look at. */
export function drawPortrait(canvas, who, cls, t = 0, gear = null, full = false) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h * 0.86);
  const s = w / 64;
  const k = people3D() ? (full ? 0.8 : 1.62) : 1.08, bust = people3D() && !full, person = (z, tall = 1) => { if (bust) z /= Math.max(1, tall); c.scale(z, z); if (bust) c.translate(0, 47 * tall - (h * 0.44) / z); };
  if (who === 'hero') { person(s * k); c.translate(full ? -1 : -2, 0); drawHero(c, cls, { t, face: 1, gear }); }
  else if (who === 'lantern') { c.scale(s * 0.6, s * 0.6); drawProp(c, { kind: 'lantern' }, t, { lights: 0 }); }
  else if (who === 'lights') { c.scale(s * 0.6, s * 0.6); drawProp(c, { kind: 'lantern' }, t, { lights: 5 }); }
  else { const L = NPC_LOOK[who] || NPC_LOOK.oma; if (L[0] === 'folk') { person(s * (bust ? 1.62 : 1.15), FOLK[who].s * 0.97); drawFolk(c, who, t); } else if (L[0] === 'hero') { person(s * (bust ? 1.62 : 1.2)); drawHero(c, L[1], { t, face: 1, calm: 1, pal: palOf(who) }); } else if (bust && CAST.CAST[L[0]].f.m === 'man') { person(s * 1.62, CAST.CAST[L[0]].s); drawCreature(c, L[0], L[1], t); } else { const z = s * (BOSS_NPC[who] ? 1 : 0.81 * L[2]); c.scale(z, z); drawCreature(c, L[0], L[1], t); } }
  c.restore();
  // a lantern from the upper left, the dark from the lower right: portraits stand in the same light as the game
  lamplight(c, w, h);
}
/** A monster's face for a poster: no colours left, only ink on paper. */
export function drawMugshot(canvas, d, t) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, s = w / 78; c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h * 0.84); c.scale(s, s); drawCreature(c, d.shape, d.color, t, { scale: (d.r > 0.45 ? 0.95 : 1.25) * (people3D() && CAST.CAST[d.shape]?.f.m === 'man' ? 0.8 : d.shape === 'bat' ? 0.72 : 1), face: 1 }); c.restore();
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(96,58,26,0.42)'; c.fillRect(0, 0, w, h); c.restore(); lamplight(c, w, h);
}
function lamplight(c, w, h) {
  c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(w * 0.2, h * 0.08, w * 0.8, h * 0.95); g.addColorStop(0, 'rgba(255,222,160,0.34)'); g.addColorStop(0.38, 'rgba(255,200,130,0.05)'); g.addColorStop(0.6, 'rgba(12,6,34,0.14)'); g.addColorStop(1, 'rgba(10,4,30,0.62)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
}
/** What the old watchmen were buried in: no two of the horde look quite the same. */
export function wardenGear(c, seed, sx, sy, t) {
  if (people3D()) return; // the model wears it already
  const k = Math.floor(seed * 6); c.save(); c.scale(sx, sy);
  if (k === 0) { P(c, [-9, -28, -7.5, -35.5, 0, -38, 7.5, -35.5, 9, -28, 4, -30, 3, -26, 1, -30], "#59606e"); P(c, [0, -38, 0, -31], null, "#8a93a4", 1.4, false); }
  else if (k === 1) { P(c, [-11, -31, 11, -31, 7, -33.5, 5, -42, -5, -41, -7, -33.5], "#2b2f45"); P(c, [-6.4, -35, 6.4, -35], null, "#a8842e", 2, false); }
  else if (k === 2) { P(c, [-8.5, -24, -9.5, -33, 0, -38.5, 9.5, -33, 8.5, -24, 5.5, -31, 0, -33, -5.5, -31], "#4a2030"); P(c, [-7, -19, 7, -19, 9, -9, 5, -11, 0, -6, -4, -11, -9, -8], "#4a2030"); }
  else if (k === 3) { P(c, [-13, -19, -4, -19, -4.5, -10, -8.5, -6, -12.5, -10], "#6a4a2a"); P(c, [-8.5, -18, -8.5, -7.5], null, "#a8842e", 1.6, false); }
  else if (k === 4) { P(c, [-10, -10, -10, -6], null, INK, 1.5, false); RR(c, -13, -6, 6, 7, 1, "#a8842e", INK, 1.2); glow(c, -10, -2.5, 9 + Math.sin(t * 9), "#7af0c0", 0.6); }
  else { P(c, [-7.6, -30.5, -8, -33, 8, -33, 7.6, -30.5], "#7a2a2a", INK, 1.2); P(c, [-7.6, -31.5, -13, -27, -11, -33], "#7a2a2a", INK, 1.2); }
  c.restore();
}
export { E as ell, star as drawStar, P as poly, glow };
