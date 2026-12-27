// Glimmerdeep – painted, animated scenes for the title screen, the intro and the cutscenes.
import { houseFront, drawHero, drawNpc, drawProp, drawCreature, ell as E, poly as P, drawStar as star, glow, INK } from './sprites.js';
import { ACTS, CLASS_ORDER } from './data.js';
import { paintShot } from './shots.js';
import { limelight, cut, setting } from './limelight.js';
const NAMES = ['Anselm', 'Greta', 'Till', 'Hanne', 'Nils', 'Jost', 'Odila', 'Emmerich', 'Ruven', 'Alma', 'Lene', 'Kuno', 'Birte', 'Wim', 'Elsbeth', 'Arno'];

const TAU = Math.PI * 2;
const h1 = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// skies: [top, horizon, far hills, near hills, ground]
const SKY = {
  night: ['#070a1c', '#2a2444', '#15142c', '#0f0e20', '#161a22'], dark: ['#030308', '#120c18', '#0a0810', '#07060c', '#0c0c12'], dusk: ['#1a1636', '#8a4430', '#2c1e34', '#1c1626', '#20202a'],
  day: ['#3a5c86', '#c0b48e', '#4a6270', '#364a48', '#3c4a34'], dawn: ['#28305c', '#f0a05a', '#54405c', '#322a3e', '#2c3430'], snow: ['#0c1426', '#46587a', '#2a3650', '#1c2438', '#4e5c74'], deep: ['#020206', '#0a0814', '#08070e', '#0a0912', '#100e18'],
};
/** Where it rains, and which scene is being painted. */
const WET = { theft: 0.8, dark: 1, title: 0 }; let id = '';
function backdrop(c, w, h, gy, name, t, stars = 1) {
  const S = SKY[name], g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, S[0]); g.addColorStop(1, S[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (stars) for (let i = 0; i < 70; i++) { c.globalAlpha = stars * (0.25 + 0.55 * Math.abs(Math.sin(t * (0.4 + h1(i) * 0.8) + i))); c.fillStyle = '#e8e4ff'; const r = 0.6 + h1(i + 9) * 1.1; c.fillRect(h1(i + 1) * w, h1(i + 50) * gy * 0.8, r, r); }
  c.globalAlpha = 1;
  for (let k = 0; k < 2; k++) {
    c.fillStyle = S[2 + k]; c.beginPath(); c.moveTo(0, gy + 2);
    for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, gy - (k ? 0.05 : 0.12) * h - Math.sin(x * 0.006 * (k + 1) + k * 2) * h * 0.035 - Math.sin(x * 0.017 + k) * h * 0.015);
    c.lineTo(w, gy + 2); c.fill();
  }
  const f = c.createLinearGradient(0, gy, 0, h); f.addColorStop(0, S[4]); f.addColorStop(1, '#050408'); c.fillStyle = f; c.fillRect(0, gy, w, h - gy); cut(c); setting(c, gy, name, WET[id] || 0);
}
const at = (c, x, y, s, fn, flip = 1) => { c.save(); c.translate(x, y); c.scale(s * flip, s); fn(c); c.restore(); };
/** Little lights that rise and fade. */
function embers(c, w, h, t, n = 24, col = '#ffb050') {
  for (let i = 0; i < n; i++) { const k = (t * (0.03 + h1(i) * 0.05) + h1(i + 7)) % 1; glow(c, h1(i + 3) * w + Math.sin(t * 0.7 + i) * 14, h * (1 - k), 2.5 + h1(i + 5) * 4, col, Math.sin(k * Math.PI) * 0.6); }
}
function snow(c, w, h, t) { c.fillStyle = 'rgba(230,240,255,0.7)'; for (let i = 0; i < 70; i++) { const k = (t * (0.05 + h1(i) * 0.05) + h1(i + 7)) % 1, r = 0.8 + h1(i + 2) * 1.6; c.fillRect((h1(i + 3) * w + Math.sin(t * 0.5 + i) * 20 + w) % w, k * h, r, r); } }
/** A house from the front, like everything else in these pictures. Its foot stands a little below y. */
const house = (c, x, y, s, v, lit, t) => at(c, x, y + 14 * s, s, () => houseFront(c, v, lit, t));
const lantern = (c, x, y, s, n, t) => at(c, x, y, s, () => drawProp(c, { kind: 'lantern' }, t, { lights: n }));
const npc = (c, x, y, s, id, t, flip = 1) => at(c, x, y, s, () => drawNpc(c, id, t), flip);
const hero = (c, x, y, s, o, t, flip = 1, extra = {}) => at(c, x, y, s, () => drawHero(c, o.cls || 'knight', { t, face: 1, gear: o.gear || null, calm: 1, ...extra }), flip);
const rat = (c, x, y, s, t, flip = 1) => at(c, x, y, s, () => { P(c, [-7, 0, -5, -5, 3, -6, 9, -2, 8, 0], '#2a221f', INK, 1); P(c, [-7, -1, -13, -3 + Math.sin(t * 8) * 2], null, '#4a3a34', 1.4, false); E(c, 6, -3, 0.9, 0.9, '#ff5040', null); }, flip);
function flameBall(c, x, y, r, t, col = '#ffd070') { glow(c, x, y, r * 5, col, 0.55); glow(c, x, y, r * 2, '#ffffff', 0.7); E(c, x, y, r * (0.8 + Math.sin(t * 9) * 0.1), r, col, null); }

/** A row of houses behind the square, and through the gaps the smaller ones of the next street. */
function row(c, w, gy, s, lit, t) { const n = Math.max(4, Math.ceil(w / (125 * s))), on = (i) => (typeof lit === 'function' ? lit(i) : lit); for (let i = 0; i <= n; i++) house(c, i * (w / n) + (h1(i) - 0.5) * 14 * s, gy - 5 * s, s * 0.52, i * 11 + 3, on(i) && i % 3 > 0, t); for (let i = 0; i < n; i++) house(c, (i + 0.5) * (w / n), gy + (i % 2 ? 0 : 7) * s, s * 0.85, i * 7 + 1, on(i), t); }
function table(c, x, y, s, t, k) { at(c, x, y, s, () => {
  P(c, [-34, 0, -30, -14], null, INK, 4, false); P(c, [34, 0, 30, -14], null, INK, 4, false); P(c, [-40, -14, 40, -14, 36, -20, -36, -20], '#5a4030');
  for (let i = 0; i < 4; i++) { const tx = -27 + i * 18; // a carved turnip, a mug, a fish
    if ((i + k) % 3 === 0) { E(c, tx, -23, 5, 4.5, '#d8b8d0', INK, 1.2); P(c, [tx, -27, tx - 2, -32, tx + 2, -32], '#5a8a3a', INK, 1); E(c, tx - 1.6, -24, 0.7, 0.9, INK, null); E(c, tx + 1.6, -24, 0.7, 0.9, INK, null); P(c, [tx - 2, -21.5, tx, -20.6, tx + 2, -21.5], null, INK, 0.8, false); }
    else if ((i + k) % 3 === 1) P(c, [tx - 3, -19, tx - 3, -27, tx + 3, -27, tx + 3, -19], '#8a7a5a', INK, 1.2);
    else { E(c, tx, -21, 7, 2.4, '#8aa0b0', INK, 1); P(c, [tx + 6, -21, tx + 10, -24, tx + 10, -18], '#8aa0b0', INK, 1); } }
}); }

const SCENES = {
  // the heroes around the great lantern; o.lights = how far the best saved game has come
  title(c, w, h, t, o) {
    const gy = h * 0.52, s = clamp(Math.min(w / 460, h / 600), 0.62, 1.55);
    backdrop(c, w, h, gy, o.lights >= 5 ? 'dawn' : 'night', t);
    row(c, w, gy, s, (i) => i % 5 < Math.max(1, o.lights), t);
    glow(c, w / 2, gy - 60 * s, 190 * s, '#ff9a40', 0.14 + 0.03 * Math.sin(t * 1.7));
    lantern(c, w / 2, gy + 16 * s, s * 1.2, Math.max(1, o.lights), t);
    const n = CLASS_ORDER.length, sp = Math.min(62 * s, (w - 30) / n), aside = o.menu < gy + 40 * s && w > 1000 ? 175 : 0; // on a low screen they make way for the menu
    CLASS_ORDER.forEach((cls, i) => { const k = i - (n - 1) / 2, near = 1 - Math.abs(k) / n; hero(c, w / 2 + (aside ? (i < 3 ? -aside - (2.8 - i) * sp - 30 : aside + (i - 3) * sp + 34) : k * sp), gy + (28 + near * 26) * s, s * 1.0, { cls }, t + i * 1.7, k > 0 ? -1 : 1); });
    embers(c, w, h, t, 30);
  },
  village(c, w, h, t) {
    const gy = h * 0.66, s = clamp(Math.min(w / 460, h / 520), 0.6, 1.7), pan = Math.sin(t * 0.12) * 10;
    backdrop(c, w, h, gy, 'night', t); E(c, w * 0.78 + pan * 0.3, h * 0.16, 20 * s, 20 * s, '#e8e0c8', null); glow(c, w * 0.78 + pan * 0.3, h * 0.16, 90 * s, '#e8e0c8', 0.25);
    c.save(); c.translate(pan, 0); row(c, w, gy, s, true, t); lantern(c, w * 0.5, gy + 26 * s, s * 1.2, 5, t);
    npc(c, w * 0.3, gy + 40 * s, s, 'v1', t); npc(c, w * 0.36, gy + 46 * s, s, 'v3', t, -1); npc(c, w * 0.72, gy + 42 * s, s, 'krims', t, -1); at(c, w * 0.62, gy + 54 * s, s, () => drawProp(c, { kind: 'hen', x: 1 }, t)); c.restore();
    // and below, something is asleep
    const b = 0.35 + 0.35 * Math.sin(t * 0.8); glow(c, w * 0.5, h * 1.02, w * 0.4, '#6a3ad0', 0.22 * b + 0.08);
  },
  lantern(c, w, h, t) {
    const gy = h * 0.74, s = clamp(Math.min(w / 220, h / 260), 1.2, 3.6);
    backdrop(c, w, h, gy, 'night', t); row(c, w, gy, s * 0.5, true, t); glow(c, w / 2, gy - 60 * s, 130 * s, '#ffc060', 0.35); lantern(c, w / 2, gy + 14 * s, s, 5, t); embers(c, w, h, t, 40);
  },
  theft(c, w, h, t) {
    const gy = h * 0.68, s = clamp(Math.min(w / 380, h / 420), 0.75, 2.2), k = clamp(t / 5), left = 5 - Math.floor(k * 5.01);
    backdrop(c, w, h, gy, 'dark', t, 0.5); row(c, w, gy, s * 0.8, (i) => left > 0 && i % 2 === 0, t);
    const lx = w * 0.36, wx = w * 0.7; lantern(c, lx, gy + 24 * s, s * 1.2, Math.max(0, left), t); at(c, wx, gy + 34 * s, s * 1.2, () => drawProp(c, { kind: 'well' }, t));
    if (k >= 1) glow(c, lx, gy - 40 * s, 14 * s, '#ff7030', 0.5 + 0.2 * Math.sin(t * 5));
    // a tall shape with a watchman's hat, gathering the flames
    const x = lx + 34 * s + (wx - lx - 34 * s) * clamp((t - 5) / 4), sink = clamp((t - 8.6) / 1.6) * 90 * s;
    c.save(); c.beginPath(); c.rect(0, 0, w, gy + 30 * s); c.clip();
    at(c, x, gy + 32 * s + sink, s * 1.25, () => { P(c, [-15, 0, -13, -46, -6, -58, 7, -58, 13, -46, 16, 0, 8, -5, 2, 0, -6, -5], '#08060e', '#1a1428', 1.5); P(c, [-13, -56, 13, -56, 7, -60, 5, -70, -5, -70, -7, -60], '#08060e', '#1a1428', 1.5); E(c, -3, -51, 1.6, 1.1, '#bfe0ff', null); E(c, 4, -51, 1.6, 1.1, '#bfe0ff', null); glow(c, 0, -51, 12, '#8ac0ff', 0.4); });
    const cols = ACTS.map((a) => a.light); for (let i = 0; i < 5 - left; i++) { const a = t * 1.6 + (i / 5) * TAU; flameBall(c, x + Math.cos(a) * 26 * s, gy - 8 * s + sink + Math.sin(a) * 10 * s, 3 * s, t + i, cols[i]); }
    c.restore();
  },
  dark(c, w, h, t) {
    const gy = h * 0.66, s = clamp(Math.min(w / 420, h / 460), 0.65, 1.9);
    backdrop(c, w, h, gy, 'dark', t, 0.25); row(c, w, gy, s, (i) => i === 1, t); lantern(c, w * 0.5, gy + 24 * s, s * 1.1, 0, t); glow(c, w * 0.5, gy - 32 * s, 12 * s, '#ff7030', 0.5 + 0.2 * Math.sin(t * 4));
    for (let i = 0; i < 6; i++) { const k = (t * (0.07 + h1(i) * 0.05) + h1(i + 4)) % 1.2 - 0.1, d = i % 2 ? 1 : -1; rat(c, d > 0 ? k * w : w - k * w, gy + (36 + i * 9) * s, s, t + i, d); }
    // the last turnip of the season
    at(c, w * 0.24, gy + 62 * s, s * 1.5, () => { E(c, 0, -5, 6, 5.5, '#d8b8d0', INK, 1.3); P(c, [0, -10, -4, -17, 0, -14, 4, -17], '#5a8a3a', INK, 1); });
    for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(70,50,100,0.10)'; c.beginPath(); c.ellipse((h1(i) * w + t * 9 * (i % 2 ? 1 : -1) + w * 4) % (w * 1.4) - w * 0.2, gy + h1(i + 2) * 70 * s, 190 * s, 26 * s, 0, 0, TAU); c.fill(); }
  },
  oath(c, w, h, t, o) {
    const gy = h * 0.7, s = clamp(Math.min(w / 240, h / 300), 1.1, 3), n = o.lights || 0;
    backdrop(c, w, h, gy, n ? 'dusk' : 'dark', t, 0.5); row(c, w, gy, s * 0.5, !!n, t); lantern(c, w * 0.5, gy, s * 0.95, n, t); if (!n) glow(c, w * 0.5, gy - 52 * s, 34 * s, '#ff8a40', 0.4 + 0.1 * Math.sin(t * 4));
    hero(c, w * 0.5 - 38 * s, gy + 16 * s, s * 1.05, o, t); npc(c, w * 0.5 + 38 * s, gy + 16 * s, s * 1.05, 'oma', t, -1); embers(c, w, h, t, 14);
  },
  well(c, w, h, t, o) {
    const gy = h * 0.68, s = clamp(Math.min(w / 220, h / 280), 1.2, 3.2), b = 0.5 + 0.5 * Math.sin(t * 1.3);
    backdrop(c, w, h, gy, 'dark', t, 0.6); glow(c, w * 0.52, gy, 90 * s, '#7a4aff', 0.22 + 0.12 * b); at(c, w * 0.52, gy + 18 * s, s * 1.35, () => drawProp(c, { kind: 'well' }, t));
    hero(c, w * 0.52 - 48 * s, gy + 22 * s, s * 1.1, o, t); npc(c, w * 0.52 + 52 * s, gy + 16 * s, s, 'oma', t, -1); embers(c, w, h, t, 18, '#9a6aff');
  },
  home(c, w, h, t, o) {
    const gy = h * 0.66, s = clamp(Math.min(w / 420, h / 460), 0.7, 2), n = o.lights || 1, k = clamp(t / 3);
    backdrop(c, w, h, gy, 'dusk', t, 0.5); row(c, w, gy, s, (i) => i <= t * 1.4, t);
    lantern(c, w * 0.5, gy + 24 * s, s * 1.3, k >= 1 ? n : n - 1, t);
    const hx = w * 0.2 + (w * 0.5 - 40 * s - w * 0.2) * k; hero(c, hx, gy + 46 * s, s * 1.15, o, t, 1, { moving: k < 1 }); if (k < 1) flameBall(c, hx + 16 * s, gy + 14 * s, 4 * s, t); else glow(c, w * 0.5, gy - 60 * s, 160 * s * clamp((t - 3) * 2), '#ffb060', 0.3);
    npc(c, w * 0.5 + 46 * s, gy + 44 * s, s * 1.1, 'oma', t, -1); npc(c, w * 0.8, gy + 38 * s, s, 'krims', t, -1); embers(c, w, h, t, 16);
  },
  granary(c, w, h, t) {
    const gy = h * 0.7, s = clamp(Math.min(w / 260, h / 320), 1, 2.8), k = clamp(t / 6);
    backdrop(c, w, h, gy, 'dusk', t, 0.4); at(c, w * 0.72, gy + 4 * s, s * 1.15, () => { P(c, [-46, 0, -46, -62, 0, -92, 46, -62, 46, 0], '#4a3424'); for (let x = -34; x <= 34; x += 12) P(c, [x, 0, x, -66], null, '#2c1f16', 1.2, false); P(c, [-54, -58, 0, -98, 54, -58, 46, -56, 0, -88, -46, -56], '#5a3a2a'); P(c, [-16, 0, -16, -44, 16, -44, 16, 0], '#1a1008'); glow(c, 0, -20, 34, '#ffb050', 0.45); });
    npc(c, w * 0.72 - 40 * s, gy + 12 * s, s * 0.95, 'oma', t); at(c, w * 0.14 + (w * 0.72 - 74 * s - w * 0.14) * k, gy + 22 * s, s * 0.95, () => drawNpc(c, 'ratqueen', t * 1.6)); npc(c, w * 0.72 + 44 * s, gy + 20 * s, s * 0.62, 'v1', t, -1); if (t > 4) star(c, w * 0.72 + 44 * s, gy - 18 * s, 4 * s, '#ffd84d', INK);
  },
  garden(c, w, h, t, o) {
    const gy = h * 0.66, s = clamp(Math.min(w / (o.close ? 230 : 380), h / 320), 0.9, 3), cx = w * 0.5;
    backdrop(c, w, h, gy, 'day', t, 0); row(c, w, gy - 4, s * 0.55, false, t);
    for (let i = 0; i < 4; i++) E(c, cx, gy + (20 + i * 13) * s, (120 - i * 6) * s, 5 * s, i % 2 ? '#3a2a1e' : '#48341f', null);
    const g = clamp(t / 4), sy = gy + 34 * s; P(c, [cx, sy, cx + 1 * s, sy - 16 * s * g], null, '#7ad04a', 2.4 * s, false); if (g > 0.6) { P(c, [cx, sy - 9 * s, cx + 8 * s, sy - 15 * s, cx + 3 * s, sy - 7 * s], '#8fe04a', '#3a6a20', 1); P(c, [cx, sy - 11 * s, cx - 8 * s, sy - 17 * s, cx - 2 * s, sy - 8 * s], '#8fe04a', '#3a6a20', 1); glow(c, cx, sy - 10 * s, 20 * s, '#d8ff90', 0.4); }
    npc(c, cx - 46 * s, gy + 30 * s, s, 'knollo', t); npc(c, cx + 42 * s, gy + 26 * s, s, 'oma', t, -1);
    if (o.close) npc(c, cx + 80 * s, gy + 32 * s, s, 'krims', t, -1); else ['v1', 'v0', 'v2', 'v4', 'krims'].forEach((id, i) => { if (t > 1 + i * 0.7) npc(c, cx + (74 + i * 24) * s, gy + (16 + (i % 2) * 14) * s, s * 0.9, id, t + i, -1); });
  },
  tavern(c, w, h, t) {
    const gy = h * 0.66, s = clamp(Math.min(w / 340, h / 380), 0.85, 2.4), k = clamp((t - 2) / 3);
    backdrop(c, w, h, gy, 'night', t, 0.7); house(c, w * 0.24, gy + 6 * s, s * 1.35, 2, true, t); house(c, w * 0.86, gy, s, 6, true, t);
    npc(c, w * 0.52, gy + 26 * s, s * 1.05, 'crab', t); [[-1, 0], [1, 1]].forEach(([d, i]) => { const x = w * 0.52 + d * 74 * s * k + (w * 0.24 - w * 0.52) * (1 - k); if (t > 2) { table(c, x, gy + (52 + i * 6) * s, s, t, i); npc(c, x - 30 * s, gy + 36 * s, s * 0.9, i ? 'v5' : 'wirt', t); npc(c, x + 32 * s, gy + 36 * s, s * 0.9, i ? 'v0' : 'oma', t, -1); } });
    glow(c, w * 0.52, gy, 150 * s, '#ffb050', 0.18 * k); embers(c, w, h, t, 12);
  },
  names(c, w, h, t, o) {
    const gy = h * 0.72, s = clamp(Math.min(w / 380, h / 420), 0.75, 2.2);
    backdrop(c, w, h, gy, 'night', t, 0.6); row(c, w, gy, s, true, t); lantern(c, w * 0.5, gy + 24 * s, s * 1.2, 4, t);
    c.textAlign = 'center'; for (let i = 0; i < 16; i++) { const k = (t * 0.07 + i / 16) % 1; if (t < i * 0.35) continue; const n = NAMES[i % NAMES.length]; c.globalAlpha = Math.sin(k * Math.PI) * 0.85; c.fillStyle = o.close ? '#f0a8d0' : '#ffe0a0'; c.font = `600 ${Math.round((11 + h1(i) * 8) * s)}px Georgia, serif`; c.fillText(n, w * (0.1 + 0.8 * h1(i + 20)), gy - 40 * s - k * gy * 0.75); } c.globalAlpha = 1;
    npc(c, w * 0.5 - 50 * s, gy + 40 * s, s, 'kleckso', t); if (o.close) at(c, w * 0.5 + 44 * s, gy + 44 * s, s * 1.5, () => { P(c, [-14, 0, -14, -34, 14, -34, 14, 0], '#f0d8dc', INK, 1.5); for (let i = 0; i < 7; i++) P(c, [-10, -29 + i * 4, 10 - h1(i) * 8, -29 + i * 4], null, '#d0509a', 1.2, false); });
  },
  steps(c, w, h, t, o) {
    const gy = h * 0.68, s = clamp(Math.min(w / 260, h / 320), 1, 2.8);
    backdrop(c, w, h, gy, 'snow', t, 0.5); c.fillStyle = '#1c2233'; c.fillRect(w * 0.5 - 100 * s, gy - 150 * s, 200 * s, 150 * s); P(c, [w * 0.5 - 26 * s, gy, w * 0.5 - 26 * s, gy - 70 * s, w * 0.5, gy - 92 * s, w * 0.5 + 26 * s, gy - 70 * s, w * 0.5 + 26 * s, gy], '#080a12', '#0a0c14', 2);
    for (let i = 0; i < 4; i++) P(c, [w * 0.5 - (44 + i * 14) * s, gy + i * 10 * s, w * 0.5 + (44 + i * 14) * s, gy + i * 10 * s, w * 0.5 + (44 + i * 14) * s, gy + (i + 1) * 10 * s, w * 0.5 - (44 + i * 14) * s, gy + (i + 1) * 10 * s], ['#3a4560', '#46526e', '#525f7c', '#5e6c8a'][i], '#1c2438', 1);
    npc(c, w * 0.5 + 14 * s, gy + 14 * s, s * 0.95, 'king', t * 0.5, -1); hero(c, w * 0.5 - 40 * s, gy + 36 * s, s, o, t); flameBall(c, w * 0.5 - 22 * s, gy + 10 * s, 4 * s, t, '#ffe9a0'); snow(c, w, h, t);
  },
  climb(c, w, h, t, o) {
    const s = clamp(Math.min(w / 300, h / 380), 0.9, 2.6), W = 40 * s, H = 22 * s, off = (t * 0.6) % 1; backdrop(c, w, h, h, 'deep', t, 0);
    c.save(); c.translate(w * 0.5 - off * W, h * 0.6 + off * H); for (let i = -14; i < 16; i++) P(c, [i * W, -i * H, (i + 1) * W, -i * H, (i + 1) * W, h, i * W, h], i % 2 ? '#1c1a2a' : '#211e31', '#0a0812', 1.5); c.restore();
    const y = h * 0.6 - (Math.abs(Math.sin(t * 1.9)) * 4) * s; at(c, w * 0.5 - 6 * s, y - 12 * s, s * 0.8, () => { c.rotate(-0.5); drawNpc(c, 'king', 0.3); }); hero(c, w * 0.5 + 6 * s, y, s * 1.15, o, t, 1, { moving: true }); flameBall(c, w * 0.5 + 30 * s, y - 34 * s, 5 * s, t, '#ffe9a0'); glow(c, w, 0, w * 0.7, '#ffd890', 0.12 + 0.03 * Math.sin(t)); embers(c, w, h, t, 14);
  },
  dawn(c, w, h, t) {
    const gy = h * 0.66, s = clamp(Math.min(w / 420, h / 460), 0.65, 1.9), up = clamp(t / 8);
    backdrop(c, w, h, gy, 'dawn', t, 0.3); glow(c, w * 0.3, gy - (0.02 + 0.14 * up) * h, 190 * s, '#ffd070', 0.55); E(c, w * 0.3, gy - (0.02 + 0.14 * up) * h, 20 * s, 20 * s, '#fff0c0', null); c.fillStyle = SKY.dawn[3]; c.fillRect(0, gy - 6, w, 8);
    row(c, w, gy, s, true, t); lantern(c, w * 0.5, gy + 26 * s, s * 1.35, 5, t); ['v1', 'v0', 'oma', 'knollo', 'ratqueen', 'krims'].forEach((id, i) => npc(c, w * (0.12 + i * 0.152), gy + (42 + (i % 2) * 12) * s, s * 0.95, id, t + i, i > 2 ? -1 : 1)); embers(c, w, h, t, 20);
  },
  feast(c, w, h, t, o) {
    const gy = h * 0.62, s = clamp(Math.min(w / 380, h / 430), 0.75, 2.1);
    backdrop(c, w, h, gy, 'night', t); row(c, w, gy, s, true, t); lantern(c, w * 0.5, gy + 14 * s, s * 1.15, 5, t); glow(c, w * 0.5, gy + 30 * s, 240 * s, '#ffb050', 0.2);
    for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9), y = gy - 74 * s + Math.sin((i / 8) * Math.PI) * 18 * s; if (i) P(c, [x - w / 9, gy - 74 * s + Math.sin(((i - 1) / 8) * Math.PI) * 18 * s, x, y], null, '#2a2020', 1.2, false); glow(c, x, y + 5 * s, 13 * s, ['#ff9a40', '#8fe04a', '#ff6a4a', '#7ab0ff', '#ffe9a0'][i % 5], 0.7); }
    const who = ['king', 'v9', 'crab', 'kleckso', 'v6', 'knollo', 'v3', 'krims'], n = Math.min(who.length, Math.floor(w / (46 * s))); for (let i = 0; i < n; i++) npc(c, (i + 0.5) * (w / n), gy + 44 * s, s * 0.85, who[i], t + i, i % 2 ? -1 : 1);
    const m = Math.max(2, Math.floor(w / (105 * s))); for (let i = 0; i < m; i++) table(c, (i + 0.5) * (w / m), gy + 70 * s, s, t, i);
    hero(c, w * 0.42, gy + 92 * s, s, o, t); npc(c, w * 0.58, gy + 92 * s, s, 'oma', t, -1); at(c, w * 0.8, gy + 92 * s, s * 0.9, () => drawCreature(c, 'dog', '#a8743a', t), -1);
  },
  fireworks(c, w, h, t, o) {
    SCENES.feast(c, w, h, t, o); const cols = ['#ff6a4a', '#ffd84d', '#8fe04a', '#7ab0ff', '#e88aff'];
    for (let i = 0; i < 5; i++) { const q = (t * 0.45 + i * 0.37) % 1.6, sd = Math.floor((t * 0.45 + i * 0.37) / 1.6) * 7 + i, x = w * (0.14 + 0.72 * h1(sd)), y = h * (0.1 + 0.22 * h1(sd + 3)), col = cols[(sd + i) % 5]; if (q < 0.5) glow(c, x, h * 0.6 - (h * 0.6 - y) * (q / 0.5), 6, '#fff0c0', 0.8); else if (q < 1.5) { const k = q - 0.5; glow(c, x, y, 120 * (1 - k), col, 0.3 * (1 - k)); for (let j = 0; j < 26; j++) { const a = (j / 26) * TAU, r = Math.sqrt(k) * w * 0.13 * (j % 2 ? 1 : 0.6); glow(c, x + Math.cos(a) * r, y + Math.sin(a) * r + k * k * 40, 5, col, 1 - k); } } }
    house(c, w * 0.08, h * 0.62, 0.5, 2, false, t); for (let i = 0; i < 3; i++) glow(c, w * 0.08 + (i - 1) * 9, h * 0.58 - i * 4, 16 + Math.sin(t * 9 + i) * 4, '#ff7a30', 0.6);
  },
  watch(c, w, h, t, o) {
    const gy = h * 0.72, s = clamp(Math.min(w / 260, h / 320), 1, 2.8);
    backdrop(c, w, h, gy, 'night', t); lantern(c, w * 0.56, gy + 10 * s, s * 1.2, 5, t); hero(c, w * 0.56 - 44 * s, gy + 18 * s, s * 1.1, o, t); at(c, w * 0.56, gy - 112 * s, s, () => drawProp(c, { kind: 'hen', x: 1 }, t * 0.3)); embers(c, w, h, t, 22);
    const b = Math.max(0, Math.sin(t * 0.5)); glow(c, w * 0.5, h * 1.03, w * 0.4, '#6a3ad0', 0.18 * b);
  },
};
export const SCENE_NAMES = Object.keys(SCENES);
/** Paints scene `id` at time t (seconds) over the whole canvas, sized to its element. o: { cls, gear, lights, close } */
export function paintScene(canvas, name, t, o = {}) {
  id = name; const plain = o.gfx === 'off';
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const k = Math.min(1.5, window.devicePixelRatio || 1, o.film || !plain ? Math.sqrt((o.gfx === 'lite' ? 0.6e6 : 1.1e6) / (w * h)) : 9); // films move all the time: not too many pixels
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
  const c = canvas.getContext('2d'), paint = (c) => { if (o.film) paintShot(c, w, h, t, o); else (Object.hasOwn(SCENES, id) ? SCENES[id] : SCENES.village)(c, w, h, t, o); };
  c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; if (plain || !limelight(canvas, k, t, 'dark', paint)) paint(c); c.setTransform(k, 0, 0, k, 0, 0);
  const v = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.5, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
}
