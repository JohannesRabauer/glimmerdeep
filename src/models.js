/**
 * Figures and things as real 3D models (made by Kay Lousberg and Quaternius, CC0, see models/CREDITS.md).
 * A small painter of its own turns a model at a given moment, seen from a given side, into a picture. The rest of the game goes on working with pictures:
 * whoever stands behind a wall, lies in the rain or is mirrored in a puddle does so as before. Every picture is kept, so a pack of twenty rats needs it only once.
 * Where there is no WebGL, or as long as nothing is loaded, everything returns false and the drawings of sprites.js step in.
 */
const TILE = 45.2548, H = Math.SQRT1_2, sets = {}; let gl = null, prog = null, U = null, broken = typeof document === 'undefined' || typeof DecompressionStream === 'undefined' || typeof fetch === 'undefined';
export const models = { off: false, ready: false, made: 0, hits: 0, late: 0, ms: 0, front: true };

const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in float slot; layout(location=2) in vec3 n; layout(location=3) in vec3 o; layout(location=4) in vec4 c; layout(location=5) in vec4 j; layout(location=6) in vec4 w;
uniform vec4 B[180]; uniform vec4 D[32]; uniform float K; uniform mat4 V; uniform vec2 line; out vec4 col; out vec3 N; out float hi; out vec3 bp;
vec3 mv(int i, vec4 q){ return vec3(dot(B[i],q), dot(B[i+1],q), dot(B[i+2],q)); }
void main(){ vec4 q = vec4(p*K, 1.); vec3 s = vec3(0.), m = vec3(0.); vec3 d = line.x > 0. ? o : n;
  for (int e=0;e<4;e++) if (w[e] > 0.) { int i = int(j[e])*3; s += w[e]*mv(i, q); m += w[e]*mv(i, vec4(d, 0.)); }
  m = normalize(m); N = normalize(mat3(V)*m*vec3(line.y, 1., 1.)); gl_Position = V*vec4(s, 1.); hi = s.y; bp = q.xyz;
  if (line.x > 0.) { vec2 f = normalize(vec2((mat3(V)*m).x*line.y, (mat3(V)*m).y) + 1e-5); gl_Position.xy += f*vec2(line.x, line.x*line.y); gl_Position.z += .004; }
  vec4 dye = D[int(slot) & 31]; float l = dot(c.rgb, vec3(.3,.59,.11)); col = vec4(mix(c.rgb, min(dye.rgb*l, vec3(1.)), dye.a), c.a); }`;
const FS = `#version 300 es
precision highp float; in vec4 col; in vec3 N; in float hi; in vec3 bp; uniform float grit; uniform vec4 tint; uniform vec4 ink; uniform float ghost; uniform float world; out vec4 f;
float h3(vec3 p){ p = fract(p*.3183 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 p){ vec3 i = floor(p), q = p - i; q = q*q*(3.-2.*q); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),q.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),q.x),q.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),q.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),q.x),q.y),q.z); }
void main(){ if (ink.a > 0.) { f = vec4(ink.rgb, 1.)*ink.a; return; }
  vec3 n = normalize(N); if (!gl_FrontFacing) n = -n; float l = dot(n, normalize(vec3(-.5,.74,.55))), up = n.y*.5+.5, sat = max(col.r,max(col.g,col.b)) - min(col.r,min(col.g,col.b));
  float cold = step(1.5, tint.a); vec3 c = mix(col.rgb, vec3(dot(col.rgb, vec3(.3,.59,.11))), cold*.72); c = mix(c, c*tint.rgb, tint.a - cold*2.); float dirt = 0.; if (grit > 0.) { float a = ns(bp*9.), b = ns(bp*vec3(34.,15.,34.)), e = h3(floor(bp*60.)); dirt = smoothstep(.42,.75,a*.6+b*.4)*mix(1., .3, smoothstep(.64,.7,bp.y)); // stains, streaks and scratches, more of them towards the boots
    c = mix(c, vec3(dot(c, vec3(.3,.59,.11))), .3*grit); c *= 1. - grit*(.42*dirt + .2*(1.-e)); c = mix(c, vec3(.17,.13,.10), grit*.6*(1.-smoothstep(.02,.4,hi + (a-.5)*.25))); c += grit*.10*smoothstep(.72,.9,b)*(1.-dirt); } float key = smoothstep(-.05, .8, l), rim = pow(1.-max(n.z, 0.), 2.5)*smoothstep(-.2, .7, n.y + n.x*.3);
  vec3 r = c*(vec3(.50,.48,.58) + vec3(.20,.20,.23)*up + vec3(.58,.55,.46)*key); if (grit > 0.) r *= mix(1., .62 + .5*smoothstep(-.35,.75,l), grit); r += rim*(.10 + c*.35)*(world > 0. ? .5 : 1.); if (grit > 0. && world > 0.) r = r*(1. + .2*grit) + vec3(.26,.23,.19)*rim*grit; // thin figures need a clear edge against the floor
  float gloss = (1.-smoothstep(.05,.2,sat))*smoothstep(.25,.6,col.g); r += gloss*pow(max(dot(n, normalize(vec3(-.3,.62,.8))), 0.), 22.)*(world > 0. ? .25 : .5);
  r *= mix(.72, 1., smoothstep(-.05, .45, hi)); { float m = max(r.r, max(r.g, r.b)), own = max(col.r, max(col.g, col.b)); if (world > 0.) r = mix(vec3(dot(r, vec3(.3,.59,.11))), r, .9); r *= mix(1., (.2 + m*.72)/max(m, .02), max(0., world)*smoothstep(.1, .17, own)); } // in the world everything darker than this counts as an ink line, see look.js
  if (world < 0.) { r = mix(vec3(dot(r, vec3(.3,.59,.11))), r, .82); float m = max(r.r, max(r.g, r.b)); r *= (.13 + m*-world)/max(m, .02); } // things: as dark as the drawn ones, the lamps of the world do the rest
  r = mix(r, col.rgb, col.a*(1. - cold)); float a = mix(1., ghost, 1.-col.a); f = vec4(r*a, a); }`;

function start() {
  if (gl || broken) return !!gl;
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, powerPreference: 'high-performance' }); if (!gl) throw 0;
    const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) { console.error('model shader: ' + gl.getShaderInfoLog(q)); throw 0; } return q; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('model shader: ' + gl.getProgramInfoLog(prog)); throw 0; }
    U = Object.fromEntries(['B', 'D', 'K', 'V', 'line', 'tint', 'ink', 'ghost', 'world', 'grit'].map((n) => [n, gl.getUniformLocation(prog, n)])); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); models.ready = false; }); cv.addEventListener('webglcontextrestored', () => { gl = null; for (const s of Object.values(sets)) s.buf = null; forget(); if (start()) models.ready = true; });
  } catch { gl = null; broken = true; } return !!gl;
}
/** Fetches the models. Until they are here the game simply goes on with its drawings. */
export async function loadModels(base = '') {
  if (broken || models.ready || !start()) return false;
  try {
    await Promise.all(['people', 'beasts', 'things'].map(async (n) => {
      const r = await fetch(base + 'models/' + n + '.bin?' + EDITION); if (!r.ok) throw new Error(n); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), l = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), at = 4 + l;
      const S = { bin: b, at, buf: null }; sets[n] = S; for (const [k, m] of Object.entries(head)) { m.S = S; for (const c of Object.values(m.clips)) c.m = new Int16Array(b, at + c.at, c.n * m.bones * 12); book[k] = m; }
    }));
    models.ready = true;
  } catch (e) { models.ready = false; console.warn('models: ' + e.message); } return models.ready;
}
const EDITION = import.meta.url.split('/').at(-2), book = {}; export const modelOf = (name) => book[name]; // the folder of the scripts is named after the version when the game is published
export const has = (name) => models.ready && !models.off && !!book[name];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const pal = new Float32Array(180 * 4), dyes = new Float32Array(32 * 4), ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
/** Bones of model m at a point (0..1) of a clip. 'slice+run': the arms do the one while the legs do the other. */
const both = new Float32Array(64 * 12), prior = new Float32Array(64 * 12);
function bones(m, clip, at) {
  const two = clip.indexOf('+'); if (two > 0) {
    const [a, b] = Array.isArray(at) ? at : [at, at]; bones(m, clip.slice(0, two), a); both.set(pal.subarray(0, m.bones * 12)); bones(m, clip.slice(two + 1), b); m.legs ||= m.names.map((n) => (/leg|foot|toes|root/.test(n) ? 1 : n === 'hips' ? 2 : 0)); const h = m.legs.indexOf(2) * 12, lift = pal[h + 7] - both[h + 7];
    for (let i = 0; i < m.bones; i++) if (m.legs[i] !== 1) { const o = i * 12; for (let e = 0; e < 12; e++) pal[o + e] = both[o + e]; pal[o + 7] += lift; } return;
  }
  const c = m.clips[clip]; if (!c) { for (let b = 0; b < Math.max(1, m.bones); b++) pal.set(ID, b * 12); return; }
  const f = c.loop ? (((at % 1) + 1) % 1) * c.n : Math.max(0, Math.min(1, at)) * (c.n - 1), i = Math.floor(f) % c.n, on = (j) => (c.loop ? (j + c.n) % c.n : Math.max(0, Math.min(c.n - 1, j))), t = f - Math.floor(f), L = m.bones * 12, z = on(i - 1) * L, a = i * L, b = on(i + 1) * L, d = on(i + 2) * L, q = m.q / 2, t2 = t * t, t3 = t2 * t, w0 = (2 * t2 - t - t3) * q, w1 = (2 - 5 * t2 + 3 * t3) * q, w2 = (t + 4 * t2 - 3 * t3) * q, w3 = (t3 - t2) * q; // a round curve through the poses, not a bent line
  for (let e = 0; e < L; e++) pal[e] = c.m[z + e] * w0 + c.m[a + e] * w1 + c.m[b + e] * w2 + c.m[d + e] * w3;
}
/**
 * Other proportions on the same movements: every bone gets longer or thicker in the resting figure, and whatever hangs on it moves along.
 * build: {bone name without side: [x, y, z]}; the arms rest stretched out sideways, so x is their length, for everything else it is y.
 */
const was = new Float32Array(64 * 12), QP = new Float32Array(64 * 3);
function reshape(m, build) {
  if (!build || !m.hinge) return; const on = (o, a, x, y, z, r) => a[o + r * 4] * x + a[o + r * 4 + 1] * y + a[o + r * 4 + 2] * z; was.set(pal.subarray(0, m.bones * 12)); let low0 = 1e9, low1 = 1e9;
  for (let b = 0; b < m.bones; b++) {
    const [a, x, y, z] = m.hinge[b], o = b * 12, n = m.names[b].split('.')[0], s = build[m.names[b]] || build[n] || ID1;
    for (let r = 0; r < 3; r++) { const here = on(o, was, x, y, z, r) + was[o + r * 4 + 3]; if (a < 0) { QP[b * 3 + r] = here; continue; } const p = m.hinge[a], sa = build[m.names[a]] || build[m.names[a].split('.')[0]] || ID1; QP[b * 3 + r] = QP[a * 3 + r] + on(a * 12, was, (x - p[1]) * sa[0], (y - p[2]) * sa[1], (z - p[3]) * sa[2], r) + here - on(a * 12, was, x, y, z, r) - was[a * 12 + r * 4 + 3]; }
    if (n === 'foot' || n === 'toes') { low0 = Math.min(low0, on(o, was, x, y, z, 1) + was[o + 7]); low1 = Math.min(low1, QP[b * 3 + 1]); }
    for (let r = 0; r < 3; r++) { for (let e = 0; e < 3; e++) pal[o + r * 4 + e] = was[o + r * 4 + e] * s[e]; pal[o + r * 4 + 3] = QP[b * 3 + r] - on(o, pal, x, y, z, r); }
  }
  const lift = low0 - low1; for (let b = 0; b < m.bones; b++) pal[b * 12 + 7] += lift;
}
/** The bones of a figure at a moment, as they go to the graphics card: for its shadow. */
export function pose(fig, clip, at, from, mixed) { const m = book[fig.m], L = Math.max(1, m.bones) * 12; if (from) { bones(m, from[0], from[1]); prior.set(pal.subarray(0, L)); } bones(m, clip, at); if (from) for (let e = 0; e < L; e++) pal[e] = prior[e] + (pal[e] - prior[e]) * mixed; reshape(m, fig.build); return pal.subarray(0, L); }
const ID1 = [1, 1, 1];
/** How wide and high the figure is right now, in tiles: from a ball around what hangs on every bone. */
function extent(m, parts, vx, vy) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const n of parts) { const p = m.parts[n]; if (!p) continue; p.balls ||= balls(m, p); for (const [b, x, y, z, r] of p.balls) { const o = b * 12, X = pal[o] * x + pal[o + 1] * y + pal[o + 2] * z + pal[o + 3], Y = pal[o + 4] * x + pal[o + 5] * y + pal[o + 6] * z + pal[o + 7], Z = pal[o + 8] * x + pal[o + 9] * y + pal[o + 10] * z + pal[o + 11], u = vx[0] * X + vx[2] * Z, v = vy[0] * X + vy[1] * Y + vy[2] * Z; x0 = Math.min(x0, u - r); x1 = Math.max(x1, u + r); y0 = Math.min(y0, v - r); y1 = Math.max(y1, v + r); } }
  return [x0, x1, y0, y1];
}
function balls(m, p) {
  const by = {}, dv = new DataView(m.S.bin, m.S.at + p.at, p.n * 28); for (let i = 0; i < p.n; i++) { const o = i * 28, q = [0, 2, 4].map((e) => dv.getInt16(o + e, true) * p.k); for (let e = 0; e < 4; e++) if (dv.getUint8(o + 24 + e) > 40) (by[dv.getUint8(o + 20 + e)] ||= []).push(q); }
  return Object.entries(by).map(([b, l]) => { const lo = [0, 1, 2].map((e) => Math.min(...l.map((q) => q[e]))), hi = [0, 1, 2].map((e) => Math.max(...l.map((q) => q[e]))), c = lo.map((v, e) => (v + hi[e]) / 2); return [+b, ...c, Math.max(...l.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2])))]; });
}
function bind(S) {
  if (S.buf) { gl.bindBuffer(gl.ARRAY_BUFFER, S.buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.idx); return; }
  const d = new Uint8Array(S.bin, S.at); S.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, S.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); S.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW);
}
/** Paints the model into the corner of the hidden canvas. Returns [w, h, x, y]: size of the picture and where the feet are in it, in picture points. */
function paint(fig, clip, at, yaw, size, k, front, from = null, mixed = 1, seat = null) {
  const m = book[fig.m], el = front ? 0.2 : Math.PI / 6, cy = Math.cos(yaw), sy = Math.sin(yaw), se = Math.sin(el), ce = Math.cos(el);
  // right, up and towards the viewer, already turned with the figure
  const turn = (x, y, z) => [x * cy - z * sy, y, x * sy + z * cy], vx = turn(H, 0, -H), vy = turn(-H * se, ce, -H * se), vz = turn(H * ce, se, H * ce), st = fig.stretch || [1, 1, 1];
  if (from) { bones(m, from[0], from[1]); prior.set(pal.subarray(0, m.bones * 12)); } bones(m, clip, at); if (from) for (let e = 0, L = m.bones * 12; e < L; e++) pal[e] = prior[e] + (pal[e] - prior[e]) * mixed;
  reshape(m, fig.build); const [x0, x1, y0, y1] = extent(m, fig.parts, vx, vy), z = TILE * size * k, sx = st[0], pad = 2.5; let w = Math.ceil((x1 - x0) * z * sx + pad * 2), h = Math.ceil((y1 - y0) * z * st[1] + pad * 2); if (!(w > 0 && h > 0)) return null;
  const cv = gl.canvas; if (w > 2048 || h > 2048) return null; const [sx0, sy0] = seat ? seat(w, h) || [-1, 0] : [0, 0]; if (sx0 < 0) return null; if (w > cv.width || h > cv.height) { cv.width = Math.max(cv.width, Math.ceil(w / 256) * 256); cv.height = Math.max(cv.height, Math.ceil(h / 256) * 256); }
  gl.viewport(sx0, cv.height - h - sy0, w, h); gl.scissor(sx0, cv.height - h - sy0, w, h); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const X = (2 * z * sx) / w, Y = (2 * z * st[1]) / h, ox = (2 * (pad - x0 * z * sx)) / w - 1, oy = (2 * (pad - y0 * z * st[1])) / h - 1, Z = -0.12;
  gl.uniformMatrix4fv(U.V, false, [vx[0] * X, vy[0] * Y, vz[0] * Z, 0, vx[1] * X, vy[1] * Y, vz[1] * Z, 0, vx[2] * X, vy[2] * Y, vz[2] * Z, 0, ox, oy, 0, 1]);
  bind(m.S); gl.uniform4fv(U.B, pal.subarray(0, Math.max(1, m.bones) * 12)); const T = fig.tint ? [...hex(fig.tint), (fig.tintA ?? 1) + (fig.cold ? 2 : 0)] : [1, 1, 1, 0]; gl.uniform4f(U.tint, ...T); gl.uniform1f(U.ghost, fig.ghost ?? 1); gl.uniform1f(U.grit, fig.grit || 0); gl.uniform1f(U.world, front ? 0 : fig.dim ? -fig.dim : 1);
  const go = (ln) => { for (const n of fig.parts) { const p = m.parts[n]; if (!p) continue; dyes.fill(0); const d = fig.dye && (fig.dye[n] || fig.dye['*']); if (d) for (const s in d) { const q = hex(d[s]), r = Math.max(0.08, p.f[s] || 0.5), o = (s & 31) * 4; dyes[o] = q[0] / r; dyes[o + 1] = q[1] / r; dyes[o + 2] = q[2] / r; dyes[o + 3] = 1; } gl.uniform4fv(U.D, dyes); gl.uniform1f(U.K, p.k * 32767);
    const a = p.at, A = (i, c, t, nrm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, nrm, 28, a + o); }; A(0, 3, gl.SHORT, true, 0); A(1, 1, gl.UNSIGNED_BYTE, false, 6); A(2, 3, gl.BYTE, true, 8); A(3, 3, gl.BYTE, true, 12); A(4, 4, gl.UNSIGNED_BYTE, true, 16); A(5, 4, gl.UNSIGNED_BYTE, false, 20); A(6, 4, gl.UNSIGNED_BYTE, true, 24); gl.drawElements(gl.TRIANGLES, p.len, gl.UNSIGNED_SHORT, p.idx); } };
  gl.uniform4f(U.ink, 0, 0, 0, 0); gl.uniform2f(U.line, 0, 1); go();
  const lw = (fig.line ?? 1) * 0.9 * k; if (lw > 0.2) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform4f(U.ink, 0.06, 0.045, 0.075, fig.ghost ?? 1); gl.uniform2f(U.line, (2 * lw) / w, w / h); go(); gl.disable(gl.CULL_FACE); }
  return [w, h, pad - x0 * z * sx, h - (pad - y0 * z * st[1])];
}
/** The pictures lie side by side on a few large sheets: those stay on the graphics card, while the browser keeps small canvases in main memory and has to wait for every copy. */
const PAGE = 2048, PAGES = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/.test(navigator.userAgent) ? 4 : 7, cells = new Map(), latest = new Map(), pages = []; let page = -1, px = 0, py = 0, ph = 0;
function place(w, h) {
  if (page >= 0 && px + w > PAGE) { px = 0; py += ph + 1; ph = 0; }
  if (page < 0 || py + h > PAGE) { // the next sheet; if there are enough of them, the oldest one is wiped
    page = (page + 1) % PAGES; let p = pages[page]; if (!p) { p = pages[page] = { c: document.createElement('canvas').getContext('2d'), keys: [], wiped: 0 }; p.c.canvas.width = p.c.canvas.height = PAGE; } else { p.wiped++; p.c.clearRect(0, 0, PAGE, PAGE); for (const k of p.keys) cells.delete(k); for (const [k, q] of latest) if (q.p === p) latest.delete(k); p.keys = []; } px = py = ph = 0;
  }
  const x = px; px += w + 1; ph = Math.max(ph, h); return [pages[page], x, py];
}
const forget = () => { cells.clear(); latest.clear(); for (const p of pages) { p.wiped++; p.c.clearRect(0, 0, PAGE, PAGE); p.keys = []; } px = py = ph = 0; };
/** How long new pictures may take within one frame, in milliseconds. After that everybody keeps the last one for a moment; nobody sees that in a crowd. */
const BUDGET = 3.5; let spent = 0, actor = null, crowd = 0, rate = 60, slowness = 0.2;
/** A new picture of the world. The more figures there are, and the longer one takes on this machine, the fewer poses a second everybody gets; the heroes always get all of them. */
const wishes = [];
/** Paints everybody who has moved, side by side on one sheet, and fetches it in one go: every single fetch would make the browser wait for the graphics card. They are seen in the next picture, a hundredth of a second later. */
function grant() {
  if (!wishes.length || !gl || !models.ready) { wishes.length = 0; return; } const t0 = performance.now(), W = gl.canvas.width, H = gl.canvas.height; let x = 0, y = 0, row = 0, wide = 0, lot = [], n = 0;
  const seat = (w, h) => { if (w > W || h > H) return null; if (x + w > W) { x = 0; y += row + 1; row = 0; } if (y + h > H) fetchAll(); const at = [x, y]; x += w + 1; row = Math.max(row, h); wide = Math.max(wide, x); last = at; return at; }; let last = null;
  const fetchAll = () => { if (lot.length) { const w = Math.min(W, wide), h = Math.min(H, y + row), [p, px, py] = place(w, h); p.c.drawImage(gl.canvas, 0, 0, w, h, px, py, w, h); for (const [o, at, r] of lot) { const q = { p, x: px + at[0], y: py + at[1], r, wiped: p.wiped }; if (o.key) { p.keys.push(o.key); cells.set(o.key, q); } latest.set(o.who, q); if (o.A.who === o.who) { o.A.q = q; o.A.waits = 0; } } } lot = []; x = y = row = wide = 0; };
  wishes.sort((a, b) => (b.A.vip ? 1e3 : b.A.waits || 0) - (a.A.vip ? 1e3 : a.A.waits || 0));
  for (const o of wishes) { if (!o.A.vip && performance.now() - t0 > BUDGET) { models.late++; o.A.waits = (o.A.waits || 0) + 1; continue; } const r = paint(o.fig, o.clip, o.now, o.yaw, o.size, o.k, false, o.from, o.mixed, seat); if (r) { lot.push([o, last, r]); n++; } }
  fetchAll(); wishes.length = 0; if (n) { const d = performance.now() - t0; models.made += n; models.ms += d; slowness += (Math.min(3, d / n) - slowness) * 0.05; }
}
export const newFrame = () => { grant(); rate = crowd > 34 || slowness > 0.7 ? 30 : crowd > 16 || slowness > 0.4 ? 42 : 60; spent = crowd = 0; actor = null; };
/**
 * Draws a figure with its feet at the origin of c. fig: {id, m: model, parts, dye: {part: {field: '#colour'}}, tint, ghost, stretch}; at: 0..1 within the clip; yaw: where it looks; size: how large.
 * steps: into how many pictures the clip is divided; otherwise as many as the eye can use. Whoever was announced by gait() slides from one movement into the next, and keeps its own last picture.
 */
export function show(c, fig, clip, at, yaw = 0.8, size = 1, steps = 0) {
  if (!has(fig.m)) return false; const m = book[fig.m], mix = clip.split('+'), cl = m.clips[mix[0]], c2 = mix[1] && m.clips[mix[1]], front = models.front, [ta, tb] = Array.isArray(at) ? at : [at, 0], t = c.getTransform(), kk = Math.hypot(t.b, t.d) || Math.hypot(t.a, t.c), k = Math.max(0.5, Math.min(6, Math.round(kk * 4) / 4));
  let A = front ? null : actor; const who = fig.id + '|' + k + '|' + size.toFixed(2) + (front ? 'f' : ''), put = (q) => { const [w, h, x, y] = q.r; c.drawImage(q.p.c.canvas, q.x, q.y, w, h, -x / k, -y / k, w / k, h / k); return true; }, good = (q) => q && q.wiped === q.p.wiped;
  if (A && A.shown === A.t && A.who === who && good(A.q)) return put(A.q); // the same body once more, for the white flash of a hit
  if (A && A.shown === A.t && A.who !== who) A = null;
  const pace = A && A.vip ? 120 : front ? 60 : rate, many = (q) => (steps || Math.max(q.n, Math.round(q.d * (q.loop && q.d > 1.4 ? Math.min(30, pace) : pace)))), turn = (q, n, v) => (q.loop ? Math.floor((((v % 1) + 1) % 1) * n) : Math.round(Math.max(0, Math.min(1, v)) * (n - 1)));
  const n = cl ? many(cl) : 1, st = cl ? turn(cl, n, ta) : 0, n2 = c2 ? many(c2) : 1, s2 = c2 ? turn(c2, n2, tb) : 0, D = A && A.vip ? 120 : 48, dir = ((Math.round((yaw / (Math.PI * 2)) * D) % D) + D) % D, a1 = cl ? (cl.loop ? st / n : st / Math.max(1, n - 1)) : 0, now = c2 ? [a1, s2 / n2] : a1;
  let from = null, mixed = 1; if (A) {
    if (A.m === fig.m && A.clip && A.clip !== clip) { A.from = [A.clip, A.at]; A.since = A.t; A.soft = !cl || cl.loop ? 0.15 : 0.07; } else if (A.m !== fig.m) A.from = null;
    if (A.from) { mixed = (A.t - A.since) / A.soft; if (mixed >= 1 || mixed < 0) A.from = null; else { mixed = mixed * mixed * (3 - 2 * mixed); from = A.from; } } A.m = fig.m; A.clip = clip; A.at = now;
  }
  if (!front && models.cast) models.cast(t, A, fig, clip, now, from, mixed, yaw, size);
  const key = who + '|' + clip + st + '.' + n + (c2 ? '/' + s2 : '') + '|' + dir + '.' + D; let q = from ? null : cells.get(key); if (!front) crowd++;
  if (A && A.who === who && good(A.q) && (!q || (pages.length === PAGES && q.p === pages[(page + 1) % PAGES]))) { wishes.push({ A, who, key: from ? null : key, fig, clip, now, yaw: (dir / D) * Math.PI * 2, size, k, from, mixed }); A.shown = A.t; return put(q || A.q); } // also when the sheet it is on will be wiped next
  if (q) models.hits++; else if (!front && !(A && A.vip) && spent > (A && A.waits > 2 ? BUDGET * 2.5 : BUDGET) && (q = A && A.who === who && good(A.q) ? A.q : latest.get(who))) { models.late++; if (A) A.waits = (A.waits || 0) + 1; }
  else {
    const t0 = performance.now(), r = paint(fig, clip, now, (dir / D) * Math.PI * 2, size, k, front, from, mixed); if (!r) return false; models.made++; if (A) A.waits = 0;
    const [w, h] = r, [p, x, y] = place(w, h); p.c.drawImage(gl.canvas, 0, 0, w, h, x, y, w, h); q = { p, x, y, r, wiped: p.wiped }; if (!from) { p.keys.push(key); cells.set(key, q); } const d = performance.now() - t0; spent += d; models.ms += d; slowness += (Math.min(3, d) - slowness) * 0.02;
  }
  latest.set(who, q); if (A) { A.q = q; A.who = who; A.shown = A.t; } return put(q);
}
/** Where a point fixed to a bone is right now, in the same measure as show() draws: for lights and trails. */
export function spot(fig, clip, at, yaw, size, bone, x, y, z) {
  const m = book[fig.m]; bones(m, clip, at); reshape(m, fig.build); const o = bone * 12, X = pal[o] * x + pal[o + 1] * y + pal[o + 2] * z + pal[o + 3], Y = pal[o + 4] * x + pal[o + 5] * y + pal[o + 6] * z + pal[o + 7], Z = pal[o + 8] * x + pal[o + 9] * y + pal[o + 10] * z + pal[o + 11], el = models.front ? 0.2 : Math.PI / 6, cy = Math.cos(yaw), sy = Math.sin(yaw), wx = X * cy + Z * sy, wz = -X * sy + Z * cy, k = TILE * size;
  return [(wx - wz) * H * k, ((wx + wz) * H * Math.sin(el) - Y * Math.cos(el)) * k];
}
/** What a body does, read from what it did since the last picture: turns towards where it walks (or to a target, when it stands), and swings when its game says so. */
const gaits = new WeakMap();
export function gait(o, now, target, want) {
  let g = gaits.get(o); if (!g) { g = { x: o.x, y: o.y, t: now, a: o.face < 0 ? -Math.PI / 2 : Math.PI / 2, v: 0, run: Math.abs(o.x * 7.3 + o.y * 13.7) % 9, cd: 0, hit: -9, vip: !!(o.equip || o.boss) }; if (target) g.a = Math.atan2(target.x - o.x, target.y - o.y); gaits.set(o, g); }
  const dt = now - g.t; if (dt > 0) {
    const dx = o.x - g.x, dy = o.y - g.y, d = Math.hypot(dx, dy); g.v += ((d > 2 ? 0 : d / dt) - g.v) * Math.min(1, dt * 12); g.x = o.x; g.y = o.y; g.t = now; g.run += dt * Math.max(0.45, Math.min(1.5, g.v / (o.speed || (o.def && o.def.speed) || 3.8))); // whoever is slowed down also steps more slowly
    const pushed = Math.abs(o.kx || 0) + Math.abs(o.ky || 0) > 1.5, to = want != null ? want : pushed ? null : g.v > 0.5 && d > 1e-5 && d < 2 ? Math.atan2(dx, dy) : target ? Math.atan2(target.x - o.x, target.y - o.y) : null;
    if (to != null) { let q = (to - g.a) % (Math.PI * 2); if (q > Math.PI) q -= Math.PI * 2; if (q < -Math.PI) q += Math.PI * 2; g.a += q * Math.min(1, dt * 14); }
    if (o.cd > g.cd + 0.4) g.hit = now; g.cd = o.cd || 0; g.push = pushed;
  } actor = g; return g;
}
/** Which way somebody looks on the ground: from a direction in the world (tiles). */
export const heading = (dx, dy) => Math.atan2(dx, dy);
export const stats = () => ({ cells: cells.size, sheets: pages.length, ...models });
