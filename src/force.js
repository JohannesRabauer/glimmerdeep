// Glimmerdeep – how the world looks when something heavy happens to it: rippling ground, cracks, scorch marks,
// stone and ice breaking out of the floor, dust, wind and after-images. Only drawing and arithmetic; the game decides when.
import * as S from './sprites.js';

const TAU = Math.PI * 2;
/** A repeatable random number for things that must look the same in every frame. */
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** How far the ground is lifted here, in pixels, by all the waves running through it. */
export function lift(waves, x, y) {
  let z = 0;
  for (const w of waves) {
    const d = Math.hypot(x - w.x, y - w.y); if (d > w.r) continue;
    const q = Math.abs(d - w.t * w.sp); if (q < 1.1) z += w.pow * 11 * (1 - d / w.r) * Math.cos((q / 1.1) * (Math.PI / 2));
  }
  return z > 15 ? 15 : z;
}
/** The dark side of a floor slab that has been heaved up by z pixels. */
export function slab(c, sx, sy, z, col) { S.poly(c, [sx - 32, sy + 16 - z, sx, sy + 32 - z, sx + 32, sy + 16 - z, sx + 32, sy + 17, sx, sy + 33, sx - 32, sy + 17], col, null); }

/** Jagged cracks running outwards from a blow. They stop where the floor stops. `dir` turns a star into a line of cracks. */
export function crackLines(x, y, r, walk, dir) {
  const out = [], n = dir == null ? 6 + Math.round(r * 2) : 3;
  for (let i = 0; i < n; i++) {
    let a = dir == null ? (i / n) * TAU + Math.random() * 0.5 : dir + (i - 1) * 0.16, px = x, py = y; const pts = [...S.iso(px, py)], len = r * (0.55 + Math.random() * 0.5), k = Math.max(3, Math.round(len / 0.32));
    for (let j = 0; j < k; j++) {
      a += (Math.random() - 0.5) * (dir == null ? 1.0 : 0.5); px += Math.cos(a) * (len / k); py += Math.sin(a) * (len / k); if (!walk(px, py)) break; pts.push(...S.iso(px, py));
      if (j === 1 && Math.random() < 0.6) { const b = a + (Math.random() < 0.5 ? 0.9 : -0.9), qx = px + Math.cos(b) * len * 0.3, qy = py + Math.sin(b) * len * 0.3; if (walk(qx, qy)) out.push([...S.iso(px, py), ...S.iso(qx, qy)]); }
    }
    if (pts.length > 3) out.push(pts);
  }
  return out;
}
/** What stays on the floor for a while. */
export function drawMark(c, m) {
  const a = Math.min(1, (m.dur - m.t) / 2.5), [x, y] = S.iso(m.x, m.y);
  c.save(); c.globalAlpha = a;
  if (m.k === 'crack') {
    c.lineCap = c.lineJoin = 'round';
    for (const [w, col, dy] of [[2.9, 'rgba(6,4,8,0.55)', 0], [1.2, 'rgba(255,240,215,0.2)', 2]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (const l of m.lines) { c.moveTo(l[0], l[1] + dy); for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1] + dy); } c.stroke();
    }
    if (m.glow && m.t < 1.6) { c.globalAlpha = a * (1 - m.t / 1.6); c.globalCompositeOperation = 'lighter'; c.strokeStyle = m.glow; c.lineWidth = 2.6; c.beginPath(); for (const l of m.lines) { c.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]); } c.stroke(); }
  } else {
    const ice = m.k === 'ice', n = 14; c.beginPath();
    for (let i = 0; i <= n; i++) { const q = i % n, an = (q / n) * TAU, rr = m.r * (0.78 + hash(q, m.s) * 0.3); c.lineTo(x + Math.cos(an) * rr * 45, y + Math.sin(an) * rr * 22.5); }
    c.fillStyle = ice ? 'rgba(170,222,248,0.42)' : 'rgba(12,8,8,0.6)'; c.fill();
    if (ice) { c.strokeStyle = 'rgba(235,250,255,0.55)'; c.lineWidth = 1.5; c.stroke(); for (let i = 0; i < 6; i++) { const an = hash(i, m.s) * TAU, q = m.r * hash(i, m.s + 3) * 0.7; S.poly(c, [x + Math.cos(an) * q * 45 - 7, y + Math.sin(an) * q * 22, x + Math.cos(an) * q * 45 + 6, y + Math.sin(an) * q * 22 - 4], null, 'rgba(255,255,255,0.5)', 1.3, false); } }
    else if (m.t < 2.5) { c.globalAlpha = a * (1 - m.t / 2.5); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const an = hash(i, m.s) * TAU, q = m.r * hash(i, m.s + 5) * 0.75; S.ell(c, x + Math.cos(an) * q * 45, y + Math.sin(an) * q * 22, 3, 1.6, '#ff6a20', null); } }
  }
  c.restore();
}
const SPIKE = { rock: ['#6b6158', '#4a423c', '#9a8d7e'], ice: ['#a8dcf6', '#6fb2dc', '#f2fcff'], bone: ['#dcd3bb', '#a89c80', '#fffaea'], root: ['#4b3a26', '#2f2418', '#6f8a3a'], iron: ['#565c6c', '#3a3e4a', '#b8c0d0'] };
/** Something that shoots up out of the floor, stands for a moment and sinks back. Origin at its foot. */
export function drawSpike(c, f) {
  const up = Math.min(1, f.t / 0.09), down = Math.min(1, (f.dur - f.t) / 0.3), h = f.h * up * down, w = f.w, l = f.lean || 0, C = SPIKE[f.mat]; if (h < 1) return;
  S.ell(c, 0, 0, w * 1.5, w * 0.7, 'rgba(8,5,8,0.5)', null);
  if (f.mat === 'root') {
    const tx = l * h * 1.1, s = Math.sin(f.t * 5 + f.x * 3) * 3; c.lineCap = 'round';
    for (const [lw, col] of [[w + 3, S.INK], [w, C[0]], [w * 0.35, C[2]]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-l * 9, -h * 0.65, tx + s, -h); c.stroke(); }
    for (let i = 1; i < 4; i++) { const k = i / 4, x = tx * k * k, y = -h * k, q = i % 2 ? 1 : -1; S.poly(c, [x, y + 2.5, x + q * 7, y - 3, x, y - 2.5], C[1], S.INK, 1); }
    return;
  }
  S.poly(c, [-w, 0, -w * 0.7 + l * h * 0.3, -h * 0.55, l * h, -h, w * 0.7 + l * h * 0.35, -h * 0.45, w, 0, 0, w * 0.45], C[0], S.INK, 1.6);
  S.poly(c, [0, w * 0.45, l * h * 0.35, -h * 0.4, l * h, -h, w * 0.7 + l * h * 0.35, -h * 0.45, w, 0], C[1], null);
  S.poly(c, [-w * 0.55, -h * 0.15, l * h * 0.9, -h * 0.9], null, C[2], 1.3, false);
}
/** Effects drawn above everything that stands on the floor. Returns false if the kind is not one of these. */
export function drawForce(c, f) {
  const k = f.t / f.dur, [x, y] = S.iso(f.x, f.y);
  switch (f.k) {
    case 'rock': c.save(); c.translate(x, y - f.z); c.rotate(f.rot + f.t * f.vr * (f.z > 0 ? 1 : 0)); c.globalAlpha = Math.min(1, (1 - k) * 4); S.poly(c, [-f.size, f.size * 0.4, -f.size * 0.5, -f.size * 0.8, f.size * 0.6, -f.size * 0.6, f.size, f.size * 0.3, 0, f.size * 0.8], f.color, S.INK, 1); c.restore(); return true;
    case 'dust': { const r = f.size * (0.5 + 1.2 * Math.sqrt(k)); c.globalAlpha = (f.a || 0.34) * (1 - k); const im = cloudlet(f.color), sp = f.x * 7 + f.y * 13; c.save(); c.globalAlpha = Math.min(1, (f.a || 0.34) * 1.9) * (1 - k) * Math.min(1, k * 8 + 0.3); c.translate(x, y - 5 - (f.z || 0) - k * 9); c.scale(1, 0.74); c.rotate(sp + k * (sp % 2 > 1 ? 0.9 : -0.9)); c.drawImage(im, -r * 1.45, -r * 1.45, r * 2.9, r * 2.9); c.restore(); return true; }
    case 'wind': { // curved streaks of air, circling outwards or being drawn in
      const q = f.in ? 1 - k : k; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = f.color;
      for (let i = 0; i < f.n; i++) { const a0 = hash(i, f.s) * TAU + k * 1.7 * f.spin, r = f.r * (0.25 + 0.75 * q) * (0.6 + hash(i, f.s + 1) * 0.4), h = 5 + hash(i, f.s + 2) * 24, len = 0.5 + hash(i, f.s + 3) * 0.7; c.globalAlpha = 0.42 * Math.sin(Math.PI * Math.min(1, k * 1.02)); c.lineWidth = 1.2 + hash(i, f.s + 4) * 1.8; c.beginPath(); c.ellipse(x, y - h, r * 45, r * 22.5, 0, a0, a0 + len); c.stroke(); }
      c.restore(); return true; }
    case 'gale': { // a wall of air rushing one way
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = f.color;
      for (let i = 0; i < 11; i++) { const a = f.a + (hash(i, f.s) - 0.5) * f.arc, d0 = f.r * (k * 0.95 + hash(i, f.s + 1) * 0.2 - 0.12), d1 = d0 + f.r * 0.24 * (1 - k * 0.5); if (d0 < 0.2) continue; const p = S.iso(f.x + Math.cos(a) * d0, f.y + Math.sin(a) * d0), q = S.iso(f.x + Math.cos(a) * d1, f.y + Math.sin(a) * d1), h = 6 + hash(i, f.s + 2) * 22; c.globalAlpha = 0.6 * (1 - k); c.lineWidth = 1.5 + hash(i, f.s + 3) * 2; c.beginPath(); c.moveTo(p[0], p[1] - h); c.lineTo(q[0], q[1] - h); c.stroke(); }
      c.restore(); return true; }
    case 'claw': { // three torn lines
      const up = f.big ? 1.5 : 1; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; c.lineCap = 'round';
      for (let j = -1; j <= 1; j++) { c.beginPath(); for (let i = 0; i <= 7; i++) { const q = i / 7, a = f.a + (q - 0.5) * f.arc * f.flip, r = f.range * (0.72 + j * 0.17), p = S.iso(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); if (q > k * 2.4 + 0.25) break; c.lineTo(p[0], p[1] - 30 * up + q * 28 * up + j * 4); } c.strokeStyle = S.rgba(f.color, 0.55); c.lineWidth = 7 * (1 - k); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 2.2 * (1 - k) + 0.4; c.stroke(); }
      c.restore(); return true; }
    case 'sky': {
      const seed = Math.floor(f.t * 26) + f.s, n = 17, top = (hash(f.s) - 0.5) * 120, pts = []; for (let i = 0; i <= n; i++) { const q = i / n; pts.push(x + top * (1 - q) + (i === n ? 0 : (hash(i, seed) - 0.5) * 26), y - 440 * (1 - q)); }
      c.save(); c.globalAlpha = 1 - k; c.globalCompositeOperation = "lighter"; const lw = f.lw || 3; S.poly(c, pts, null, S.rgba(f.color, 0.4), lw * 4, false); S.poly(c, pts, null, "#ffffff", lw, false);
      for (const j of [6, 11]) S.poly(c, [pts[j * 2], pts[j * 2 + 1], pts[j * 2] + (hash(j, seed + 1) - 0.5) * 60, pts[j * 2 + 1] + 26, pts[j * 2] + (hash(j, seed + 2) - 0.5) * 110, pts[j * 2 + 1] + 58], null, S.rgba(f.color, 0.7), lw * 0.5, false);
      S.glow(c, x, y - 4, 34, f.color, 0.8); c.restore(); return true; }
    default: return false;
  }
}
/** A puff of dust or smoke: soft lumps, lighter where the light comes from. One picture per colour. */
const cloudlets = new Map();
function cloudlet(col) {
  let v = cloudlets.get(col); if (v) return v; v = document.createElement('canvas'); v.width = v.height = 64; const c = v.getContext('2d');
  const lump = (x, y, r, fill, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, S.rgba(fill, a)); g.addColorStop(0.5, S.rgba(fill, a * 0.55)); g.addColorStop(1, S.rgba(fill, 0)); c.fillStyle = g; c.fillRect(0, 0, 64, 64); };
  for (const [x, y, r] of [[32, 34, 24], [20, 30, 16], [43, 28, 17], [38, 44, 16], [22, 43, 14]]) lump(x, y, r, col, 0.5);
  c.globalCompositeOperation = 'source-atop'; lump(24, 20, 22, '#ffffff', 0.35); lump(44, 50, 24, '#000000', 0.3); cloudlets.set(col, v); return v;
}
