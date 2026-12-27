// Glimmerdeep – the painter. Takes the drawn layers of every frame and lights them in WebGL (see shaders.js), and decides about the weather.
// Without WebGL 2, or on machines that are too slow for it, the game simply keeps its plain canvas picture.
import { G } from './game.js';
import * as S from './sprites.js';
import { stage } from './sprites.js';
import * as GLSL from './shaders.js';
import * as shade from './shade.js';
import { deepOf } from './data.js';
import { weatherSound, thunder } from './audio.js';
const { PX, HT, NL } = GLSL, HS = 256;

// ---------------------------------------------------------------- weather
const MOON = [0.6, 0.72, 1], CALM = { rain: 0, snow: 0, leaf: 0, mote: 0, ember: 0, drip: 0, fog: 0.45, wet: 0.12, cover: 0, sun: 0.5, sunc: MOON, amb: 1, ambc: [0.72, 0.8, 1.02], cloud: 0.6, wind: [0.06, -0.03], storm: 0, bloom: 0.7, warm: 0, cool: 0.6, motec: [0.9, 0.9, 1] };
export const SKIES = {
  dusk: { sun: 1.25, sunc: [1, 0.6, 0.3], amb: 1.15, ambc: [0.78, 0.7, 0.86], leaf: 1, fog: 0.5, warm: 0.5, cool: 0.15, wind: [0.16, -0.05], mote: 0.4, motec: [1, 0.75, 0.35] },
  clear: { sun: 1.05, amb: 0.95, fog: 0.25, cool: 0.4, cloud: 0.8 },
  fog: { sun: 0.15, amb: 1.25, ambc: [0.78, 0.84, 0.92], fog: 2.6, wet: 0.5, cool: 0.4, wind: [0.1, 0.02] },
  drizzle: { rain: 0.4, wet: 0.75, fog: 0.9, sun: 0.25, cool: 0.8, cloud: 1 },
  rain: { rain: 1, wet: 0.95, fog: 0.6, sun: 0.22, cool: 1, wind: [0.1, -0.04], bloom: 0.75 },
  storm: { rain: 1.7, wet: 1, fog: 0.75, sun: 0.12, amb: 0.85, cool: 1, wind: [0.24, -0.1], storm: 1, bloom: 0.8 },
  snow: { bloom: 0.45, snow: 0.8, cover: 0.85, sun: 0.35, amb: 0.5, fog: 0.5, wet: 0.2, cool: 0.7, wind: [0.12, -0.06] },
  frost: { bloom: 0.45, cover: 0.7, sun: 0.75, amb: 0.42, fog: 0.2, cool: 0.8, mote: 0.5, motec: [0.8, 0.9, 1.1], cloud: 0.7 },
  blizzard: { bloom: 0.5, snow: 2, cover: 1, sun: 0.12, amb: 0.6, fog: 1.7, cool: 0.9, wind: [0.75, -0.35] },
  spores: { mote: 1.5, motec: [1.1, 0.55, 1.4], fog: 1.1, wet: 0.5, sun: 0.35, cool: 0.4 },
  dust: { mote: 1.1, motec: [0.9, 0.72, 0.5], wind: [0.5, -0.2], fog: 0.8, sun: 0.75, sunc: [0.95, 0.8, 0.62], amb: 1, ambc: [0.84, 0.8, 0.84], warm: 0.25, cool: 0.2, wet: 0.05 },
};
// indoors the weather is what comes through the ceiling
const HALL = { sun: 0, ambc: [0.62, 0.74, 1.15], wind: [0, 0], cloud: 0 };
const HALLS = [
  { ...HALL, drip: 0.35, wet: 0.5, fog: 0.5, mote: 0.3, motec: [0.9, 0.7, 0.45], cool: 0.4 },
  { ...HALL, amb: 2, ambc: [0.5, 0.95, 0.85], drip: 0.5, wet: 0.8, fog: 0.95, mote: 1, motec: [0.3, 1.3, 0.7], cool: 0.2 },
  { ...HALL, wet: 0.25, fog: 0.55, mote: 0.7, motec: [0.8, 0.8, 1], cool: 0.4 },
  { ...HALL, amb: 1.7, ambc: [0.6, 0.66, 1.15], drip: 1, wet: 0.95, fog: 0.6, mote: 0.4, motec: [0.95, 0.85, 0.65], cool: 0.6 },
  { ...HALL, ambc: [0.6, 0.62, 1.2], wet: 0.4, fog: 0.5, ember: 0.35, cool: 0.5 },
];
const LANDS = [['dusk', 'storm', 'fog'], ['spores', 'drizzle'], ['dust', 'clear', 'storm'], ['rain', 'fog', 'storm'], ['snow', 'frost', 'blizzard']];
const TOWNS = [['rain', 'dusk', 'clear', 'fog'], ['clear', 'snow', 'dust', 'drizzle']];
const now = {}; let place = null, spell = 0, order = 0, fixed = null;
/** Which weather a place has right now. The two stretches of a land start with different skies, and after a few minutes the next front comes in. */
function skyOf(m) { const act = Math.floor((Math.max(1, G.floor || 1) - 1) / 9) % 5; if (fixed && (m.wild || m.town)) return SKIES[fixed]; if (m.yard) return SKIES.dusk; const l = m.town ? TOWNS[m.which || 0] : m.wild ? LANDS[act] : null; const r = l ? SKIES[l[(order + (m.wild ? (G.floor - 1) % 9 : 0)) % l.length]] : HALLS[act], deep = !m.town && deepOf(G.floor || 1); return deep ? { ...r, ...deep.air, ...(m.wild ? { sun: 0.3, sunc: deep.air.motec } : {}) } : r; }
let airT = 0;
function weather(m, dt) {
  if ((airT -= dt) < 0) { airT = 0.4; const out = m.wild || m.town || m.yard; weatherSound({ rain: now.rain || 0, wind: out && now.wind ? Math.min(1, Math.hypot(...now.wind) * 1.7 + (now.storm || 0) * 0.3) : 0, drip: now.drip || 0, fire: (now.ember || 0) * 0.6 + (m.town ? 0.25 : 0), room: out ? 0.05 : 0.26 }); }
  const fresh = place !== m; if (fresh) { place = m; spell = 150 + Math.random() * 90; order = m.town ? Math.floor(Math.random() * 4) : 0; } else if ((spell -= dt) < 0) { spell = 150 + Math.random() * 90; order++; }
  const want = { ...CALM, ...skyOf(m) };
  for (const k in want) { const slow = k === 'cover' ? 40 : k === 'wet' ? 16 : 6, q = fresh || now[k] == null ? 1 : 1 - Math.exp(-dt / slow); now[k] = Array.isArray(want[k]) ? want[k].map((v, i) => (fresh || !now[k] ? v : now[k][i] + (v - now[k][i]) * q)) : fresh || now[k] == null ? want[k] : now[k] + (want[k] - now[k]) * q; }
}

// ---------------------------------------------------------------- WebGL
/** high: everything. lite: for phones, with shorter rays and without mirrors. */
const LEVELS = {
  high: { OCT: 4, SUNSTEPS: 9, SH1: 13, SH2: 8, MIRROR: 40, AIR: 6, lights: 14, shadows: 5, drops: 1, casters: 90 },
  lite: { OCT: 3, SUNSTEPS: 7, SH1: 9, SH2: 6, MIRROR: 0, AIR: 4, lights: 9, shadows: 3, drops: 0.5, casters: 26 },
};
const NAMES = ['GEO-1', 'LIT', 'MASK', 'BLUR', 'SOFT', 'NEAR', 'WIDE', 'REF', 'VOL', 'DOWN', 'FIN', 'SKY', 'RING'], layers = ['marks', 'stand', 'glow', 'base'], more = ['figs', 'feet'], half = /base|feet/; // more: only needed while the picture is put together
let gl, cv, main, cutting = null, prog = null, kits = {}, built = '', aim = '', wait = null, tex = {}, fb = {}, size = '', scale = 1, T, bolt = 0, nextBolt = 6, dtNow = 0.016, broken = 0;
/** Where light stops getting brighter: [ground from, how hard, figures from, how hard]; what lies over figures: [effects on them, effects as a whole, haze and bloom on them]. */
const TUNE = { knee: [0.2, 3.4, 0.14, 3], glow: [0.18, 0.7, 0.15] };
const L2 = {}; let hc, hx, mapBuf, mapKey;
function open() {
  cv = document.createElement('canvas'); cv.id = 'look'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; main.before(cv);
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { cv.remove(); gl = null; G.noGl = true; return; }
  gl.getExtension('OES_texture_float_linear'); gl.bindVertexArray(gl.createVertexArray());
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); shut(); if (++broken < 4) setTimeout(open, 1500); else G.noGl = true; });
  for (const l of layers) { L2[l] ||= document.createElement('canvas').getContext('2d'); tex[l] = mk(l === 'base' ? gl.NEAREST : gl.LINEAR); }
  for (const l of more) L2[l] ||= document.createElement('canvas').getContext('2d');
  { const n = new Uint8Array(65536); let s = 4711; for (let i = 0; i < 65536; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; n[i] = (s >>> 16) & 255; } tex.noise = mk(gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, n); }
  tex.map = mk(gl.LINEAR); tex.hgt = mk(gl.LINEAR); if (!hc) { hc = document.createElement('canvas'); hc.width = hc.height = HS; hx = hc.getContext('2d'); }
}
function shut() { off(); cv.remove(); gl = null; prog = wait = cutting = null; kits = {}; built = aim = size = ''; tex = {}; fb = {}; }
/** Building the shaders takes a few seconds; the browser does it on the side while the game goes on in its plain picture. */
function build(level) { aim = level; cutting = null; wait = make([...NAMES, ...(G.map && styleOf(G.map) >= 0 ? ['GEO' + styleOf(G.map)] : [])], level); }
function make(names, level = built) {
  const L = LEVELS[level], out = {}; let head = '#version 300 es\n' + Object.entries(L).filter(([k]) => k === k.toUpperCase()).map(([k, v]) => `#define ${k} ${v}\n`).join('');
  for (const n of names) { const geo = n.startsWith('GEO'); if (geo) head += `#undef STYLE\n#define STYLE ${n.slice(3)}\n`; const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, n === 'SKY' || n === 'RING' ? GLSL.SKY_VS : GLSL.VS], [gl.FRAGMENT_SHADER, GLSL[geo ? 'GEO' : n]]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, head + s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); out[n] = { p, sh, t: performance.now() }; }
  return out;
}
function ready(w) {
  const ext = gl.getExtension('KHR_parallel_shader_compile'), all = Object.values(w);
  if (ext ? all.some((w) => !gl.getProgramParameter(w.p, ext.COMPLETION_STATUS_KHR)) : performance.now() - all[0].t < 1500) return false;
  const out = {}; for (const [n, { p, sh }] of Object.entries(w)) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('Glimmerdeep: shader ' + n, gl.getShaderInfoLog(sh[0]), gl.getShaderInfoLog(sh[1]), gl.getProgramInfoLog(p)); G.noGl = true; return false; }
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = { loc: gl.getUniformLocation(p, a.name), type: a.type }; } out[n] = { p, u };
  }
  const first = w === wait; if (first) built = aim; prog = kits[built] = { ...(first ? {} : prog), ...out };
  if (first) { target('warm', 4, 4, 2); target('warmg', 4, 4, 1, gl.RGBA32UI); pass('LIT', fb.warm, {}, { tG: fb.warmg.t[0], tMap: tex.noise, tHgt: tex.noise, tStand: tex.noise, tBase: tex.noise, tPuff: tex.noise, tBody: tex.noise, tShade: tex.noise }); } // its first use takes a moment, better now than in a fight
  return true;
}
function mk(f, w = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, w], [gl.TEXTURE_WRAP_T, w]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
function target(name, w, h, n = 1, fmt = gl.RGBA16F) { w = Math.max(1, w); h = Math.max(1, h); const o = fb[name] = { f: gl.createFramebuffer(), t: [], w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); for (let i = 0; i < n; i++) { const t = mk(fmt !== gl.RGBA32UI ? gl.LINEAR : gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); o.t.push(t); } gl.drawBuffers(o.t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); }
function resize() {
  for (const o of Object.values(fb)) { o.t.forEach((t) => gl.deleteTexture(t)); gl.deleteFramebuffer(o.f); } fb = {}; const w = cv.width = Math.round(main.width * scale), h = cv.height = Math.round(main.height * scale);
  for (const l of [...layers, ...more]) { const k = half.test(l) ? 0.5 : scale; L2[l].canvas.width = Math.ceil(main.width * k); L2[l].canvas.height = Math.ceil(main.height * k); }
  target('geo', w, h, 1, gl.RGBA32UI); target('lit', w, h, 2); target('ref', w, h); target('rip', w >> 1, h >> 1); for (const n of ['sha', 'shb']) target(n, Math.ceil(w * 0.6), Math.ceil(h * 0.6), 1, gl.RGBA8); for (const n of ['near', 'wide']) target(n, Math.ceil(w / 8), Math.ceil(h / 8)); target('vol', w >> 2, h >> 2); target('volb', w >> 2, h >> 2); for (const n of ['puff', 'puffb']) target(n, w >> 1, h >> 1); for (const n of ['body', 'bodyb']) target(n, w >> 2, h >> 2); for (let i = 1; i <= 4; i++) target('b' + i, w >> (i + 1), h >> (i + 1));
}
function pass(name, out, uni, tx, count = 0) {
  const { p, u } = prog[name]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : cv.width, out ? out.h : cv.height); let n = 0;
  if (u.tNoise) tx = { ...tx, tNoise: tex.noise };
  for (const k in tx) if (u[k]) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tx[k]); gl.uniform1i(u[k].loc, n++); }
  for (const k in u) { const q = u[k], v = uni[k]; if (v == null) continue; if (q.type === gl.INT) gl.uniform1i(q.loc, v); else if (q.type === gl.FLOAT) gl.uniform1f(q.loc, v); else if (q.type === gl.FLOAT_VEC2) gl.uniform2fv(q.loc, v); else if (q.type === gl.FLOAT_VEC3) gl.uniform3fv(q.loc, v); else if (q.type === gl.FLOAT_VEC4) gl.uniform4fv(q.loc, v); }
  if (prof) { const x = gl.getExtension('EXT_disjoint_timer_query_webgl2'), c = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, c); draw(count); gl.endQuery(x.TIME_ELAPSED_EXT); prof.push([name + (count ? '' : ' ' + (out ? out.w : 'screen')), c]); } else draw(count);
}
const draw = (count) => (count ? gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count) : gl.drawArrays(gl.TRIANGLES, 0, 3));
let prof = null;
const lin = (h, k = 1) => { const n = parseInt((h || '#c8c0b4').slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2) * k); };
const mute = (c, s) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v) => m + (v - m) * s); };

// ---------------------------------------------------------------- what the game calls while it draws
const bare = new WeakMap(), NATURE = { tree: 1, shroom: 1, rock: 2, pillar: 2, pine: 4 };
/** Boxes of figures, and of things that do not move, drawn so far. */
const behind = [], solid0 = [], nil = document.createElement('canvas').getContext('2d'); nil.canvas.width = nil.canvas.height = 1;
const meet = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w && a.y - a.h < b.y + 14 && b.y - b.h < a.y + 14;
const area = (b) => { const k = T.a * 0.5; return [Math.round((b.x - b.w / 2) * k + T.e * 0.5), Math.round((b.y - b.h) * k + T.f * 0.5), Math.round(b.w * k), Math.round((b.h + 14) * k)]; };
/** The height in the picture as a colour: coarse in red, fine in green, so that even a mixed dot at an edge makes sense. Blue: where across, and whether it can move. */
const inkOf = (b) => { const v = (((b.y / 8) % 255) + 255) % 255; return `rgb(${Math.floor(v)},${Math.round((v % 1) * 255)},${(Math.round((((b.x % 64) + 64) % 64) * 2) & 127) + (b.fixed ? 128 : 0)})`; };
function foot(c, b, r = area(b), how = 'source-over') { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = how; c.fillStyle = inkOf(b); c.fillRect(...r); c.globalCompositeOperation = 'source-over'; }
/** A figure in a crowd: its body belongs to it, the corners of its box only where nobody else is. */
function body(c, b) { const [x, y, w, h] = area(b); foot(c, b, [x, y, w, h], 'destination-over'); const t = h * (b.flat ? 0.42 : 0.92); c.beginPath(); c.ellipse(x + w / 2, y + h - t / 2, w * (b.w > 80 && !b.flat ? 0.24 : 0.36), t / 2, 0, 0, 7); c.fill(); }
/** The outline of a thing that does not move, filled with its colour. Made once, then only copied. */
const shapes = new Map(); let shapesOf = null;
function shapeOf(it, b, draw) {
  if (shapesOf !== G.map) { shapesOf = G.map; shapes.clear(); } const key = it.o || it.q || it.ty * 4096 + it.tx, old = shapes.get(key), open = it.o ? !!it.o.open : false; if (old && old.open === open && Math.abs(old.bx - b.x) + Math.abs(old.by - b.y) < 8) return old;
  const w = Math.ceil(b.w) + 24, h = Math.ceil(b.h) + 44, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); }, a = mk(), o = mk(), x = b.x - b.w / 2 - 12, y = b.y - b.h - 12;
  a.translate(-x, -y); silent(it, a, 'source-over', draw); a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = 'source-atop'; a.fillStyle = inkOf(b); a.fillRect(0, 0, w, h); for (const [p, q] of EDGE) o.drawImage(a.canvas, p, q);
  const s = { im: o.canvas, x, y, open, bx: b.x, by: b.y }; shapes.set(key, s); return s;
}
/** Draws something once more, without its light and its shadow. */
function silent(it, l, how, draw) { const on = stage.on; shade.pause(true); l.save(); l.globalCompositeOperation = how; stage.on = { stand: l, marks: nil, glow: nil, top: nil, k: 1 }; draw(it, l); stage.on = on; l.restore(); shade.pause(false); }
const EDGE = [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]];
/** Copies a cut-out, a dot wider on every side, so that the edge of a figure still belongs to it. */
function grow(c, from, [x, y, w, h]) { x = Math.max(0, x); y = Math.max(0, y); w = Math.min(w, from.width - x); h = Math.min(h, from.height - y); if (w <= 0 || h <= 0) return; c.setTransform(1, 0, 0, 1, 0, 0); for (const [a, b] of EDGE) c.drawImage(from, x, y, w, h, x + a, y + b, w, h); }
const painter = {
  begin(m) { const s = main.width + 'x' + main.height + '/' + scale; if (size !== s) { size = s; resize(); } T = m; behind.length = solid0.length = 0; for (const l of [...layers, ...more]) { const c = L2[l]; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); } stage.on = { stand: L2.stand, marks: L2.marks, glow: L2.glow, top: main.getContext('2d'), k: scale }; shade.gather({ a: T.a * scale, e: T.e * scale, f: T.f * scale }); },
  layer(n) { const c = L2[n], k = scale; c.setTransform(T.a * k, 0, 0, T.d * k, T.e * k, T.f * k); return c; },
  view: () => T,
  /** Trees and rocks without the piece of ground they are normally drawn with. */
  tiles() { let t = bare.get(G.tiles); if (!t) { t = G.map.wild ? S.makeTiles(G.pal, G.map.nature, true) : G.tiles; bare.set(G.tiles, t); } return t; },
  /** A wall is made by the shader, but it still has to cover what stands behind it. */
  wall(it) { const im = it.low ? G.tiles.low : G.tiles.wall, s = L2.stand; s.globalCompositeOperation = 'destination-out'; s.drawImage(im, it.x - 33, it.y - (it.low ? S.LOW : S.WH) - 1); s.globalCompositeOperation = 'source-over'; if (behind.length) { const f = this.layer('figs'); f.globalCompositeOperation = 'destination-out'; f.drawImage(im, it.x - 33, it.y - (it.low ? S.LOW : S.WH) - 1); f.globalCompositeOperation = 'source-over'; } },
  /** Everything that moves is drawn on a sheet of its own, and what comes to stand in front of it is cut out of that sheet. So in the end it is known, dot by dot, who is seen where. */
  put(it, draw) {
    const s = stage.on.stand, box = this.box(it), fig = !(it.k === 0 || it.k === 11 || (it.k === 1 && it.o.kind !== 'npc'));
    if (fig) { if (box) { behind.push(box); body(L2.feet, box); } stage.on.stand = this.layer('figs'); draw(it, L2.figs); stage.on.stand = s; return; }
    draw(it, s); if (!box) return;
    if (behind.some((b) => meet(b, box))) { this.layer('figs'); silent(it, L2.figs, it.hid ? 'source-atop' : 'destination-out', draw); }
    // most plants stand in rows and hardly differ from the one behind, a box is good enough for them; everything else, and whatever stands before it, gets its true outline
    if (it.k !== 1 && !solid0.some((b) => meet(b, box))) return foot(L2.base, box); if (it.k === 1) solid0.push(box);
    const s1 = shapeOf(it, box, draw), c = L2.base; c.setTransform(T.a * 0.5, 0, 0, T.d * 0.5, T.e * 0.5, T.f * 0.5); c.drawImage(s1.im, s1.x + box.x - s1.bx, s1.y + box.y - s1.by);
  },
  /** The two sheets become one again. */
  gather() {
    if (!behind.length) return; const s = L2.stand, c = L2.feet, from = L2.figs.canvas; s.setTransform(1, 0, 0, 1, 0, 0); s.drawImage(from, 0, 0);
    let l = c.canvas.width, t = c.canvas.height, r = 0, d = 0; for (const b of behind) { const [x, y, w, h] = area(b); l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + w); d = Math.max(d, y + h); }
    l = Math.max(0, l - 1); t = Math.max(0, t - 1); r = Math.min(c.canvas.width, r + 1); d = Math.min(c.canvas.height, d + 1); if (r <= l || d <= t) return; const q = [l, t, r - l, d - t], k = 2 * scale;
    c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.beginPath(); c.rect(...q); c.clip(); c.globalCompositeOperation = 'destination-in'; c.drawImage(from, ...q.map((v) => v * k), ...q); c.restore(); grow(L2.base, c.canvas, q);
  },
  /** Where a thing is, and how far down the picture its feet are. */
  box(it) {
    let x, y, w = 60, h = 90; if (it.o && !it.o.gate && /^(stairs|page|herb)$/.test(it.o.kind)) return null;
    if (it.k === 0 || it.k === 11) { x = it.x; y = it.y + 16; w = it.k ? 40 : 66; h = it.k ? 30 : 70; } else { const o = it.o; [x, y] = S.iso(o.x, o.y); if (o.gate === 'door') { w = 150; h = 130; y += 22; } else if (o.gate || o.kind === 'way') { w = 120; h = 100; y += 16; } else if (o.kind === 'house') { w = 170; h = 190; y += 14; } else if (it.k === 2) { w = Math.max(84, o.r * 270); h = Math.max(100, o.r * 260); } else if (it.k === 3) { const big = o.type === 'bonegiant' || (o.sc || 1) > 1.3; w = big ? 170 : 84; h = big ? 190 : 100; } }
    return { x, y, w, h, flat: it.k === 4 || it.k === 5 || it.k === 7 || it.k === 10, fixed: it.k === 0 || it.k === 11 || (it.o && it.o.kind === 'house') };
  },
  render(lights, heroes) {
    stage.on = null; shade.done(); const m = G.map, W = now, Q = LEVELS[built], solid = m.wild || m.town ? 1 : 0, t = G.rt % 1000, zoom = T.a * scale; weather(m, dtNow);
    // the map as a small picture: what is there and what has been seen (fading in)
    if (mapKey !== m) { mapKey = m; mapBuf = new Uint8Array(m.w * m.h * 4); }
    for (let i = 0; i < m.w * m.h; i++) { const e = G.edge[i], on = G.explored[i] && (m.tiles[i] || e); mapBuf[i * 4] = solid ? 80 : !on ? 0 : m.tiles[i] ? 80 : e === 2 ? 160 : 255; mapBuf[i * 4 + 2] = m.road && m.road.has(i) ? (m.wild ? 128 : 255) : 0; const a = mapBuf[i * 4 + 3], want = on ? 255 : 0; mapBuf[i * 4 + 3] = a + Math.sign(want - a) * Math.min(14, Math.abs(want - a)); }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, tex.map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, mapBuf);
    // heights around the camera, for shadows: walls in red, everybody who stands around in green
    const cx = (G.cam.x / 32 + G.cam.y / 16) / 2, cy = (G.cam.y / 16 - G.cam.x / 32) / 2, ox = Math.floor(cx) - HT / 2, oy = Math.floor(cy) - HT / 2, q = HS / HT; hx.globalCompositeOperation = 'source-over'; hx.fillStyle = '#000'; hx.fillRect(0, 0, HS, HS); hx.globalCompositeOperation = 'lighter';
    const dot = (x, y, r, h, own) => { const v = Math.round(h * 200); hx.fillStyle = own || shade.has(x, y) ? `rgb(0,0,${v})` : `rgb(0,${v},0)`; hx.beginPath(); hx.arc((x - ox) * q, (y - oy) * q, r * q, 0, 7); hx.fill(); };
    for (let y = 0; y < HT; y++) for (let x = 0; x < HT; x++) { const X = x + ox, Y = y + oy, i = Y * m.w + X; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h || m.tiles[i]) continue; if (solid) { if (G.edge[i]) dot(X + 0.5, Y + 0.5, 0.36, G.edge[i] === 2 ? 0.35 : 1, true); } else { hx.fillStyle = G.edge[i] === 2 ? '#2c0000' : '#aa0000'; hx.fillRect(x * q, y * q, q, q); } }
    for (const h of heroes) dot(h.x, h.y, 0.24, 1); for (const e of G.enemies) if (!e.dead) dot(e.x, e.y, Math.min(0.8, e.r * 0.8), e.boss ? 1.25 : 0.85); for (const e of G.minions) dot(e.x, e.y, 0.2, 0.8);
    for (const p of G.props) { if (p.kind === 'house') { hx.fillStyle = 'rgb(0,0,250)'; hx.fillRect((p.x - 1 - ox) * q, (p.y - 1 - oy) * q, 2 * q, 2 * q); } else if (/npc|cage|wagon|stall|well|chest/.test(p.kind)) dot(p.x, p.y, 0.28, p.kind === 'chest' ? 0.4 : 0.9, shade.stands(p)); }
    gl.bindTexture(gl.TEXTURE_2D, tex.hgt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, hc);
    for (const l of layers) { gl.bindTexture(gl.TEXTURE_2D, tex[l]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, l !== 'base'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, L2[l].canvas); }
    // lights: brightest and nearest first, because only the first ones throw shadows
    const all = lights.filter((l) => l.add > 0 && l.a > 0.05).map((l) => { const s = (l.y + 24) / 16, d = l.x / 32; return { x: (s + d) / 2, y: (s - d) / 2, r: (l.r / 45) * 1.35, c: mute(lin(l.col, Math.min(1, l.a) * (0.35 + Math.min(1.1, l.add) * 0.7)), 0.66), brief: l.brief, w: (l.a * l.r * (l.brief ? 0.5 : 1)) / (120 + Math.hypot(l.x - G.cam.x, (l.y - G.cam.y) * 1.6)) }; }), hero = all.shift();
    if (hero) { hero.x += 0.55; hero.y += 0.55; hero.r *= 1.15; hero.c = hero.c.map((v) => v * 1.75); all.sort((a, b) => b.w - a.w); all.unshift(hero); }
    // whoever is about to drop off the list fades out first, and so do shadows: nothing may blink when a new light flares up
    const edge = (n) => (all[n] ? all[n].w : 0), last = edge(Q.lights), lastS = edge(Q.shadows), soft = (l, i, e) => (!i || !e ? 1 : Math.min(1, (l.w / e - 1) * 2.5)); all.length = Math.min(all.length, Q.lights);
    const uL = new Float32Array(NL * 4), uC = new Float32Array(NL * 4); all.forEach((l, i) => { const k = soft(l, i, last) * (l.brief ? 0.55 : 1) * 1.9; uL.set([l.x, l.y, i ? 0.72 : 1.9, l.r], i * 4); uC.set([...l.c.map((v) => v * k), l.r > 1.6 && !l.brief && i < Q.shadows ? soft(l, i, lastS) : 0], i * 4); });
    if (W.storm > 0.5) { nextBolt -= dtNow; if (nextBolt < 0) { bolt = G.settings.shake ? 1 : 0.4; thunder(0.45 + Math.random() * 0.55); nextBolt = 6 + Math.random() * 11; } } bolt *= Math.exp(-dtNow * 6.5); const fl = bolt > 0.02 ? bolt * (0.75 + 0.25 * Math.sin(t * 70)) : 0;
    const uWv = new Float32Array(16), wv = G.waves.slice(-4); wv.forEach((w, i) => uWv.set([w.x, w.y, w.t * w.sp, Math.min(0.4, (w.pow * 11) / PX) * Math.max(0, 1 - (w.t * w.sp) / w.r)], i * 4));
    const dark = G.event && G.event.kind === 'dark' ? 0.35 : G.ink > 0 ? 0.5 : 1, amb = W.ambc.map((v) => v * W.amb * dark * (solid ? 0.22 : 0.1) + fl * 0.05), sun = W.sunc.map((v, i) => v * W.sun * (m.town ? 0.9 : 1) * 0.82 + fl * [1.1, 1.25, 1.6][i]), dir = [0.62, -0.3, 0.72], dn = Math.hypot(...dir);
    const com = { uRes: [cv.width, cv.height], uView: [T.e * scale, T.f * scale, zoom], uT: t, uOrg: [ox, oy], uMapS: [m.w, m.h], uN: all.length, uL, uC, uWn: wv.length, uWv, uSolid: solid, uAmb: amb, uDir: dir.map((v) => v / dn), uDirCol: sun, uWet: W.wet, uCover: solid ? W.cover : 0, uCloud: W.cloud, uWind: W.wind, uNat: solid ? NATURE[m.nature] || 1 : 0, uLight: solid ? 2 - 1.15 * W.cover : 2.3, uFog: W.fog * (solid ? 0.75 : 1), uBloom: W.bloom, uExp: 1.5, uSat: 0.94, uCool: W.cool, uWarm: W.warm, uFlash: fl, uGrey: heroes.every((h) => h.dead) ? 1 : 0, uCold: Math.min(1, G.cold || 0), uF: mute(lin(G.pal.f1, 0.42), 0.42), uW: mute(lin(G.pal.wt, 0.95), 0.4), uCam: [G.cam.x, G.cam.y], uSpan: [cv.width / zoom + 90, cv.height / zoom + 330], uTint: [1, 1, 1], uPower: 1, uKnee: TUNE.knee, uGlow: TUNE.glow };
    const map = { tMap: tex.map, tHgt: tex.hgt }, area = (com.uSpan[0] * com.uSpan[1]) / 1e6; gl.disable(gl.BLEND);
    /** Sky things of one kind: how many, and how they are painted. */
    const sky = (prg, out, kind, mode, n, tint, power = 1) => { n = Math.min(6000, Math.round(n * area * Q.drops)); if (n > 0) pass(prg, out, { ...com, uKind: kind, uMode: mode, uTint: tint, uPower: power }, { ...map, tNor: fb.lit.t[1] }, n); };
    const RAIN = 2600 * W.rain, DRIP = 420 * W.drip, wetK = [1, 1, 1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.rip.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); sky('RING', fb.rip, 0, 2, RAIN, wetK); sky('RING', fb.rip, 5, 2, DRIP, wetK); gl.disable(gl.BLEND);
    // cushions and bodies for the figures
    const blur = (a, b, r) => { const o = { uPx: [1 / a.w, 1 / a.h] }; pass('BLUR', b, { ...o, uDirB: [r, 0] }, { tA: a.t[0] }); pass('BLUR', a, { ...o, uDirB: [0, r] }, { tA: b.t[0] }); };
    pass('MASK', fb.puff, { ...com, uRes: [fb.puff.w, fb.puff.h], uBody: 0 }, { tStand: tex.stand }); blur(fb.puff, fb.puffb, Math.max(0.35, zoom * 0.42)); pass('MASK', fb.body, { ...com, uRes: [fb.body.w, fb.body.h], uBody: 1 }, { tStand: tex.stand }); blur(fb.body, fb.bodyb, Math.max(0.4, zoom * 0.62));
    { const n = solid ? 3 : 4, a = fb.sha, s = a.w / cv.width, lamps = [0, 1, 2, 3].map((i) => (i < n ? (i < Q.shadows && all[i] && uC[i * 4 + 3] > 0 ? all[i] : null) : sun[2] > 0.001 ? { dir: [dir[0] / dir[2], dir[1] / dir[2]] } : null)).map((l, i) => l && (l.dir ? l : i ? { x: l.x, y: l.y, r: l.r } : { x: l.x + 0.6, y: l.y - 0.9, r: l.r + 1 })); com.uCast = n; shade.paint(gl, a, [T.e * scale * s, T.f * scale * s, zoom * s], lamps, Q.casters, { map: m, edge: G.edge, props: G.props, mid: [cx, cy] }); pass('SOFT', fb.shb, { uPx: [1 / a.w, 1 / a.h], uWide: Math.max(1.5, zoom * s * 5) }, { tA: a.t[0] }); }
    pass('GEO' + styleOf(m), fb.geo, com, { ...map, tMarks: tex.marks, tRip: fb.rip.t[0] });
    pass('LIT', fb.lit, com, { ...map, tG: fb.geo.t[0], tStand: tex.stand, tBase: tex.base, tPuff: fb.puff.t[0], tBody: fb.body.t[0], tShade: fb.shb.t[0] });
    if (Q.MIRROR) { pass('NEAR', fb.near, {}, { tStand: tex.stand, tNor: fb.lit.t[1] }); pass('WIDE', fb.wide, com, { tA: fb.near.t[0] }); }
    pass('REF', fb.ref, com, { tNear: fb.wide.t[0], tLit: fb.lit.t[0], tNor: fb.lit.t[1], tStand: tex.stand, tBase: tex.base, tGlow: tex.glow });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    sky('SKY', fb.ref, 0, 1, RAIN, wetK, 1.5); sky('SKY', fb.ref, 5, 1, DRIP, wetK, 1.6); sky('SKY', fb.ref, 0, 0, RAIN, wetK, 1.1); sky('SKY', fb.ref, 5, 0, DRIP, wetK, 1.8);
    sky('SKY', fb.ref, 1, 0, 1700 * W.snow, wetK, 1.1); sky('SKY', fb.ref, 2, 0, 260 * W.ember, [2.6, 0.8, 0.16]); sky('SKY', fb.ref, 3, 0, 240 * W.mote, W.motec, 0.75); sky('SKY', fb.ref, 4, 0, 90 * W.leaf, wetK);
    gl.disable(gl.BLEND);
    { const v = fb.vol, s = v.w / cv.width, o = { uPx: [1 / v.w, 1 / v.h], uK: 0 }; pass('VOL', v, { ...com, uRes: [v.w, v.h], uView: com.uView.map((x) => x * s) }, { ...map, tNor: fb.lit.t[1] }); pass('DOWN', fb.volb, o, { tA: v.t[0] }); pass('DOWN', v, o, { tA: fb.volb.t[0] }); }
    let src = fb.ref; for (let i = 1; i <= 4; i++) { const b = fb['b' + i]; pass('DOWN', b, { uPx: [1 / b.w, 1 / b.h], uK: i === 1 ? 0.35 : 0 }, { tA: src.t[0] }); src = b; }
    pass('FIN', null, com, { tA: fb.ref.t[0], tNor: fb.lit.t[1], tV: fb.vol.t[0], tB1: fb.b1.t[0], tB2: fb.b2.t[0], tB3: fb.b3.t[0], tB4: fb.b4.t[0] });
  },
};

// ---------------------------------------------------------------- how much of it this machine can do
/** Automatic: starts high on computers and light on phones, then watches the clock. First fewer pixels, then the light version, then the plain picture. */
const STEPS = [['high', 1.9], ['high', 1.3], ['high', 0.9], ['lite', 0.9], ['lite', 0.55], ['off', 1]], FULL = { high: 3.7, lite: 0.9 }; // million pixels
let goal = 16.7, beat = []; /** The game tells every beat of the screen, so we know how smooth this screen can be. */
export function heartbeat(d) { if (d > 2 && d < 60) { beat.push(d); if (beat.length > 90) { goal = Math.max(6, Math.min(17, beat.sort((a, b) => a - b)[30])); beat = []; } } }
let step = 0, home = null, lastT = 0, sum = 0, cnt = 0, before = 0, rest = 90, hold = false, chosen = '';
function off() { if (G.look) { G.look = null; stage.on = null; } if (cv) cv.style.display = 'none'; }
function pace(t) {
  const d = t - lastT; lastT = t; if (d > 250 || d <= 0) return; dtNow = Math.min(0.05, d / 1000); if (!G.look || hold || document.hidden) return; if (G.slow) { sum = cnt = 0; rest = Math.max(rest, 10); return; } if (rest > 0) { rest--; return; }
  sum += d; if (++cnt < 80) return; const ms = sum / cnt; sum = cnt = 0;
  if (before) { if (ms > before * 0.93) { step--; hold = true; } before = 0; if (hold) { rest = 60; return; } } // fewer pixels did not help, so the picture was not to blame
  if (ms > (step < 2 && !G.settings.calm ? Math.max(goal, 8.3) * 1.45 : 20.5) && step < STEPS.length - 1 && (step < STEPS.length - 2 || ms > 40)) { before = ms; step++; rest = 60; } // a fast screen may cost a few pixels, but never the light
}
/** Called at the start of every frame: picks the painter, or none. */
const styleOf = (m) => (m.wild || m.town ? -1 : Math.floor((Math.max(1, G.floor) - 1) / 9) % 5);
/** The stone of the place we are in, then all the others, one after the other. */
function carve() { if (cutting) { if (!ready(cutting)) return; cutting = null; } const here = G.map ? styleOf(G.map) : -1, next = [here, 0, 1, 2, 3, 4].find((s) => !prog['GEO' + s]); if (next != null) cutting = make(['GEO' + next]); }
function tick() {
  if (G.noGl || !gl) return off(); const want = G.settings.gfx || 'auto'; if (want !== chosen) { chosen = want; step = want === 'auto' && G.touch ? 3 : 0; hold = want !== 'auto'; before = sum = cnt = 0; rest = 90; }
  pace(performance.now()); let [level, mp] = want === 'auto' ? STEPS[step] : [want, FULL[want]];
  if (level === 'off') { if (want === 'off' || home !== G.map || !G.look) { home = G.map; return off(); } [level, mp] = STEPS[step - 1]; } else home = G.map; // the plain picture never comes in the middle of a place
  // another quality: the picture so far stays until the new one is ready
  if (aim !== level) { wait = cutting = null; if (kits[level]) { aim = built = level; prog = kits[level]; } else build(level); }
  if (wait) { if (ready(wait)) wait = null; else if (!prog) return off(); }
  if (!wait) carve(); if (!G.map || !prog['GEO' + styleOf(G.map)]) return off();
  scale = Math.min(1, Math.sqrt((mp * 1e6) / Math.max(1, main.width * main.height))); if (!G.look) { G.look = painter; cv.style.display = 'block'; }
}
export function startLook() { main = document.getElementById('game'); open(); if (gl) { const want = G.settings.gfx || 'auto'; if (want !== 'off') build(want === 'auto' ? (window.matchMedia('(pointer: coarse)').matches ? 'lite' : 'high') : want); } G.eye = tick; }
/** For testing: fixed weather, and lightning on demand. */
export const lookTest = { TUNE, sky: (n) => { fixed = n; place = null; }, bolt: (v) => { bolt = v; }, finish: (out) => { gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); if (out) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }, /** How long the graphics card works on every step, in thousandths of a second per picture: prof(true), some pictures, then await prof(false, pictures). */ prof: async (on, n = 1) => { const p = prof; prof = on ? [] : null; const r = {}; if (on || !p) return r; for (const [k, c] of p) { for (let i = 0; i < 200 && !gl.getQueryParameter(c, gl.QUERY_RESULT_AVAILABLE); i++) await new Promise((f) => setTimeout(f, 10)); r[k] = (r[k] || 0) + gl.getQueryParameter(c, gl.QUERY_RESULT) / 1e6 / n; gl.deleteQuery(c); } return r; }, info: () => ({ built, scale, step, wait: !!wait, stone: prog && Object.keys(prog).filter((k) => /GEO/.test(k)).join(' '), noGl: !!G.noGl, on: !!G.look }), W: now };
