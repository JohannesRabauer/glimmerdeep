// Glimmerdeep – shadows. Every figure that is a 3D model is thrown onto the ground once more, limb by limb, away from each lamp nearby.
// Four lamps fit into one picture, a colour channel each; how bright it is says how high above the ground the limb is that makes the shadow: feet stay sharp, heads go soft.
import { models, modelOf, pose } from './models.js';

const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 j; layout(location=2) in vec4 w;
uniform vec4 B[180]; uniform vec4 uAt; uniform vec4 uTurn; uniform vec4 uLamp[4]; uniform int uCh[4]; uniform vec3 uView; uniform vec2 uRes; out float h; flat out int ch;
void main(){ vec4 q=vec4(p,1.); vec3 s=vec3(0.); for(int e=0;e<4;e++) if(w[e]>0.){ int i=int(j[e])*3; s+=w[e]*vec3(dot(B[i],q),dot(B[i+1],q),dot(B[i+2],q)); } s*=uAt.w; s.xz*=uTurn.z;
  vec3 v=vec3(uAt.x+s.x*uTurn.x+s.z*uTurn.y,uAt.y-s.x*uTurn.y+s.z*uTurn.x,uAt.z+max(0.,s.y)*1.03); ch=uCh[gl_InstanceID]; vec4 l=uLamp[gl_InstanceID];
  vec2 g=v.xy+(l.w>.5?(v.xy-l.xy)*min(4.,v.z/max(.05,l.z-v.z)):-l.xy*v.z); h=v.z; vec2 c=vec2((g.x-g.y)*32.,(g.x+g.y)*16.)*uView.z+uView.xy; gl_Position=vec4(c.x/uRes.x*2.-1.,1.-c.y/uRes.y*2.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in float h; flat in int ch; out vec4 o; void main(){ float v=.12+.88*clamp(h*.5,0.,1.); o=vec4(ch==0?v:0.,ch==1?v:0.,ch==2?v:0.,ch==3?v:0.); }`;
/** The softening: looks around how high the makers of the shadow are, then averages over a circle of that size. */
export const SOFT = `
precision highp float; uniform sampler2D tA; uniform vec2 uPx; uniform float uWide; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uPx; vec4 c=texture(tA,uv),sum=c,n=step(.01,c); vec4 t[16]; float d[16];
  for(int i=0;i<16;i++){ float r=sqrt((float(i)+.6)/16.),a=float(i)*2.39996; d[i]=r; t[i]=texture(tA,uv+vec2(cos(a),sin(a)*.6)*r*uWide*uPx); sum+=t[i]; n+=step(.01,t[i]); }
  if(n==vec4(0)){ o=vec4(0); return; } vec4 rad=mix(vec4(.14),vec4(1.1),clamp((sum/max(n,1.)-.12)/.62,0.,1.)),hit=step(.01,c),all=vec4(1.);
  for(int i=0;i<16;i++){ vec4 k=1.-smoothstep(rad*.75,rad*1.25,vec4(d[i])); hit+=k*step(.01,t[i]); all+=k; } o=hit/all; }`;

let gl = null, prog, U, mine, meshes;
/** Everybody who is drawn in this picture: filled by show() in models.js. */
const list = []; let view = null;
/** From here on whoever is drawn also throws a shadow. v: how the ground lies in the picture. */
export function gather(v) { view = v; list.length = 0; models.cast = note; }
export function pause(on) { models.cast = on || !view ? null : note; }
export function done() { models.cast = null; view = null; }
function note(m, who, fig, clip, at, from, mixed, yaw, size) {
  if (fig.dim) { const o = models.owner; if (o) still.set(o, { fig, clip, at, from: null, mixed: 1, yaw, k: size, sx: 1, z: 0, prop: 1 }); return; } // a thing that stands about: remembered, because its picture is not made anew every time
  if (list.length > 140 || fig.parts.includes('shroud')) return; // spirits have none
  const px = (m.e - view.e) / view.a, py = (m.f - view.f) / view.a, k = Math.hypot(m.b, m.d) / view.a; let x = (py / 16 + px / 32) / 2, y = (py / 16 - px / 32) / 2, z = 0;
  if (who) { const up = ((who.x + who.y) * 16 - py) / 38; if (Math.abs((who.x - who.y) * 32 - px) < 40) { x = who.x; y = who.y; z = Math.max(0, up - 0.02); } }
  list.push({ who, fig, clip, at, from, mixed, yaw, k: size * k, x, y, z, sx: fig.stretch ? fig.stretch[0] : 1 });
}
/** Has this one a real shadow? Then it needs no round one. */
export const has = (x, y) => list.some((q) => q.who && q.who.x === x && q.who.y === y), stands = (p) => still.has(p);
const still = new WeakMap();

function setUp(g) {
  gl = g; meshes = new Map(); mine = []; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(prog, q); return q; }; prog = gl.createProgram(); const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Glimmerdeep: shadows', gl.getShaderInfoLog(v), gl.getShaderInfoLog(f)); prog = null; return; } U = Object.fromEntries(['B', 'uAt', 'uTurn', 'uLamp', 'uCh', 'uView', 'uRes'].map((n) => [n, gl.getUniformLocation(prog, n)]));
}
/** All parts of a figure in one piece, only what a shadow needs. Made once for every combination of parts. */
function mesh(fig) {
  const id = fig.m + ':' + fig.parts.join(); let q = meshes.get(id); if (q) return q; const m = modelOf(fig.m), P = fig.parts.map((n) => m.parts[n]).filter(Boolean), n = P.reduce((s, p) => s + p.n, 0), len = P.reduce((s, p) => s + p.len, 0), out = new ArrayBuffer(n * 20), F = new Float32Array(out), B = new Uint8Array(out), I = new Uint32Array(len); let a = 0, b = 0, top = 0.1;
  for (const p of P) {
    const dv = new DataView(m.S.bin, m.S.at + p.at, p.n * 28), ix = new DataView(m.S.bin, m.S.at + p.idx, p.len * 2); for (let i = 0; i < p.len; i++) I[b++] = ix.getUint16(i * 2, true) + a;
    for (let i = 0; i < p.n; i++, a++) { const o = i * 28; for (let e = 0; e < 3; e++) F[a * 5 + e] = dv.getInt16(o + e * 2, true) * p.k; for (let e = 0; e < 4; e++) { B[a * 20 + 12 + e] = dv.getUint8(o + 20 + e); B[a * 20 + 16 + e] = dv.getUint8(o + 24 + e); } top = Math.max(top, F[a * 5 + 1]); }
  }
  if (meshes.size > 160) { for (const o of meshes.values()) { gl.deleteVertexArray(o.vao); gl.deleteBuffer(o.vb); gl.deleteBuffer(o.ib); } meshes.clear(); } q = upload(out, I); q.top = top; meshes.set(id, q); return q;
}
function upload(out, I) {
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  for (const [i, c, t, nrm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.UNSIGNED_BYTE, false, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, t, nrm, 20, o); }
  return { vao, vb, ib, len: I.length, top: 1 };
}
/** Woods, hedges and houses are only drawings. For their shadows simple bodies are enough, all of a place in one piece. */
let landOf = null, landQ = null;
function land(m, edge, props) {
  const homes = props.filter((p) => p.kind === 'house'); if (landOf && landOf[0] === m && landOf[1] === homes.length && landOf[2] === gl) return landQ; if (landQ) { gl.deleteVertexArray(landQ.vao); gl.deleteBuffer(landQ.vb); gl.deleteBuffer(landQ.ib); } landOf = [m, homes.length, gl]; landQ = null; if (!m.wild && !m.town) return null;
  const V = [], I = [], add = (l) => { const a = V.length / 3; for (const [x, y, h] of l) V.push(x, h / 1.03, y); return a; };
  /** A round body from rings [radius, height]. */
  const turned = (x, y, rings, s = 1, n = 7) => { const a = add(rings.flatMap(([r, h]) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r * s, y + Math.sin((i / n) * 6.2832) * r * s, h * s]))); for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const p = a + r * n + i, q = a + r * n + ((i + 1) % n); I.push(p, q, p + n, q, q + n, p + n); } };
  const box = (x, y, w, d, h) => { const a = add([0, h].flatMap((z) => [[x - w, y - d, z], [x + w, y - d, z], [x + w, y + d, z], [x - w, y + d, z]])); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(a + i, a + j, a + i + 4, a + j, a + j + 4, a + i + 4); } I.push(a + 4, a + 5, a + 6, a + 4, a + 6, a + 7); };
  const KIND = { tree: [[0.07, 0], [0.07, 0.5], [0.36, 0.62], [0.42, 0.9], [0.26, 1.2], [0, 1.3]], pine: [[0.06, 0], [0.06, 0.22], [0.4, 0.26], [0.27, 0.75], [0.14, 1.15], [0, 1.5]], shroom: [[0.12, 0], [0.09, 0.65], [0.42, 0.68], [0.3, 0.95], [0, 1.08]], rock: [[0.42, 0], [0.36, 0.45], [0.16, 0.85], [0, 0.95]], pillar: [[0.24, 0], [0.2, 0.15], [0.19, 1], [0.24, 1.1], [0, 1.12]] }, kind = KIND[m.nature] || KIND.tree;
  for (let i = 0; i < edge.length; i++) if (edge[i] && !m.tiles[i]) { const x = (i % m.w) + 0.5, y = Math.floor(i / m.w) + 0.5, low = edge[i] === 2; if (m.town) box(x, y, 0.5, 0.5, low ? 0.26 : 0.95); else turned(x, y, kind, low ? 0.5 : edge[i] === 3 ? 1.25 : 1); }
  for (const p of homes) { const w = 0.92, h = 1.1, a = (box(p.x, p.y, w, w, h), add([[p.x - w, p.y - w, h], [p.x + w, p.y - w, h], [p.x + w, p.y + w, h], [p.x - w, p.y + w, h], [p.x - w, p.y, 1.95], [p.x + w, p.y, 1.95]])); I.push(a, a + 1, a + 5, a, a + 5, a + 4, a + 3, a + 2, a + 5, a + 3, a + 5, a + 4, a, a + 3, a + 4, a + 1, a + 2, a + 5); }
  if (!I.length) return null; const n = V.length / 3, out = new ArrayBuffer(n * 20), F = new Float32Array(out), B = new Uint8Array(out); for (let i = 0; i < n; i++) { F.set(V.slice(i * 3, i * 3 + 3), i * 5); B[i * 20 + 16] = 255; } return (landQ = upload(out, new Uint32Array(I)));
}
const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
const lamp = new Float32Array(16), chan = new Int32Array(4);
/** lamps: up to four of {x, y, z, r} or {dir: [x, y]} for sun and moon. out: the picture; v: [x, y, zoom] in it; most: for how many figures. */
export function paint(g, out, v, lamps, most, G) {
  if (gl !== g) setUp(g); if (!prog) return 0; const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); let n = 0;
  gl.useProgram(prog); gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.viewport(0, 0, out.w, out.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform3f(U.uView, ...v); gl.uniform2f(U.uRes, out.w, out.h);
  if (list.length > most) { const o = lamps.find(Boolean) || { x: 0, y: 0 }; list.sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)); }
  const L = land(G.map, G.edge, G.props); if (L) { let k = 0; lamps.forEach((l, i) => { if (l) { lamp.set(l.dir ? [l.dir[0], l.dir[1], 0, 0] : [l.x, l.y, 2.4, 1], k * 4); chan[k++] = i; } }); if (k) { gl.bindVertexArray(L.vao); gl.uniform4fv(U.B, ONE); gl.uniform4f(U.uAt, 0, 0, 0, 1); gl.uniform4f(U.uTurn, 1, 0, 1, 0); gl.uniform4fv(U.uLamp, lamp); gl.uniform1iv(U.uCh, chan); gl.drawElementsInstanced(gl.TRIANGLES, L.len, gl.UNSIGNED_INT, 0, k); } }
  if (list.length > most) list.length = most; for (const p of G.props) { const q = still.get(p); if (q && !p.gone && Math.abs(p.x - G.mid[0]) + Math.abs(p.y - G.mid[1]) < 26) { q.x = p.x; q.y = p.y; list.push(q); } }
  for (const q of list) {
    const M = mesh(q.fig), top = Math.max(0.4, M.top * q.k * (q.fig.build ? 1.28 : 1)) + q.z; let k = 0;
    lamps.forEach((l, i) => { if (!l) return; if (l.dir) lamp.set([l.dir[0], l.dir[1], 0, 0], k * 4); else { const d = Math.hypot(l.x - q.x, l.y - q.y); if (d > l.r + 0.5 || (i && d < (q.prop ? 0.7 : 0.2))) return; lamp.set([l.x, l.y, Math.max(1.9, top * 1.3, top * (1 + d / 2.4)), 1], k * 4); } chan[k++] = i; }); if (!k) continue;
    gl.bindVertexArray(M.vao); gl.uniform4fv(U.B, pose(q.fig, q.clip, q.at, q.from, q.mixed)); gl.uniform4f(U.uAt, q.x, q.y, q.z, q.k); gl.uniform4f(U.uTurn, Math.cos(q.yaw), Math.sin(q.yaw), q.sx, 0); gl.uniform4fv(U.uLamp, lamp); gl.uniform1iv(U.uCh, chan); gl.drawElementsInstanced(gl.TRIANGLES, M.len, gl.UNSIGNED_INT, 0, k); n++;
  }
  gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindVertexArray(was); return n;
}
