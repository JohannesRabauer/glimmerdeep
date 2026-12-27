// Turns downloaded models into the small files in models/: colours per vertex instead of pictures, only the parts and movements that are used, one skeleton for all people.
// node tools/models/pack.mjs <folder with the downloads> [figures|things]     (needs ffmpeg for reading pictures)
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import * as M from './gltf.mjs';
import { kit } from './kit.mjs';
import { RIGS, THINGS, folders } from './list.mjs';

const src = process.argv[2], only = process.argv[3], F = folders(src);
const file = (f) => f.replace(/^(\w+):/, (_, k) => F[k] + '/');
const cache = new Map(), load = (f) => { const p = file(f); if (!cache.has(p)) cache.set(p, M.open(p)); return cache.get(p); };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** All corners of one mesh, moved into the space of the skeleton at rest. slot: which colour field it belongs to, so that it can be dyed later. */
function mesh(g, node, jmap, rest, ibm, S, opt) {
  const n = g.j.nodes[node], out = { v: [], i: [] }, world = rest[node];
  for (const p of g.j.meshes[n.mesh].primitives) {
    const pos = g.acc(p.attributes.POSITION), nor = p.attributes.NORMAL != null ? g.acc(p.attributes.NORMAL) : null, mat = g.j.materials?.[p.material] || {}, pb = mat.pbrMetallicRoughness || {}, tex = pb.baseColorTexture, uv = tex ? g.acc(p.attributes['TEXCOORD_' + (tex.texCoord || 0)]) : null, pic = tex ? g.image(g.j.textures[tex.index].source) : null, base = pb.baseColorFactor || [1, 1, 1, 1];
    const J = p.attributes.JOINTS_0 != null && n.skin != null ? g.acc(p.attributes.JOINTS_0) : null, W = J && g.acc(p.attributes.WEIGHTS_0), sj = J && g.j.skins[n.skin].joints;
    let rigid = null; if (!J) { let k = node; while (k != null && !(k in jmap)) k = g.up[k]; rigid = k == null ? { j: 0, m: M.mul(S, world) } : { j: jmap[k], m: M.mul(S, M.mul(M.inv(ibm[k]), M.mul(M.inv(rest[k]), world))) }; }
    const nrm = (m, x, y, z) => { const v = M.at(m, x, y, z, 0), l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, first = out.v.length, em = mat.emissiveFactor && Math.max(...mat.emissiveFactor) > 0.4 ? 255 : 0;
    for (let k = 0; k < pos.count; k++) {
      const [x, y, z] = pos.d.subarray(k * 3, k * 3 + 3), m = rigid ? rigid.m : S, q = M.at(m, x, y, z), no = nor ? nrm(m, ...nor.d.subarray(k * 3, k * 3 + 3)) : [0, 1, 0];
      let col = base.slice(0, 3).map(srgb), slot = p.material || 0;
      if (tex) { const u = uv.d[k * 2] - Math.floor(uv.d[k * 2]), v = uv.d[k * 2 + 1] - Math.floor(uv.d[k * 2 + 1]), px = Math.min(pic.w - 1, Math.floor(u * pic.w)), py = Math.min(pic.h - 1, Math.floor(v * pic.h)), o = (py * pic.w + px) * 4; col = [...pic.d.subarray(o, o + 3)]; slot = opt.swatch ? Math.floor(u * 8) + 8 * Math.floor(v * 4) : 0; }
      if (em) col = mat.emissiveFactor.map(srgb);
      let js = [rigid ? rigid.j : 0, 0, 0, 0], ws = [255, 0, 0, 0];
      if (J) { const a = [0, 1, 2, 3].map((e) => [jmap[sj[J.d[k * 4 + e]]], W.d[k * 4 + e]]).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]), sum = a.reduce((s, e) => s + e[1], 0) || 1; js = [0, 0, 0, 0]; ws = [0, 0, 0, 0]; let left = 255; a.forEach((e, i) => { js[i] = e[0]; const w = i === a.length - 1 ? left : Math.round((255 * e[1]) / sum); ws[i] = w; left -= w; }); }
      out.v.push({ p: q, n: no, c: col, s: slot, e: em, j: js, w: ws });
    }
    if (p.indices != null) for (const k of g.acc(p.indices).d) out.i.push(first + k); else for (let k = 0; k < pos.count; k++) out.i.push(first + k);
  }
  return out;
}
/** Same corners only once; and for every corner the average direction of all faces around it, for the outline. */
function weld(m) {
  const key = (v) => [...v.p.map((x) => x.toFixed(4)), ...v.n.map((x) => x.toFixed(2)), ...v.c.map((x) => x >> 1), v.s, v.e, ...v.j, ...v.w].join(), seen = new Map(), v = [], i = [];
  for (const k of m.i) { const q = m.v[k], h = key(q); let n = seen.get(h); if (n == null) { n = v.length; seen.set(h, n); v.push(q); } i.push(n); }
  const sm = new Map(), pk = (q) => q.p.map((x) => Math.round(x * 500)).join(); for (const q of v) { const a = sm.get(pk(q)) || [0, 0, 0]; for (let e = 0; e < 3; e++) a[e] += q.n[e]; sm.set(pk(q), a); } for (const q of v) { const a = sm.get(pk(q)), l = Math.hypot(...a); q.o = l > 0.01 ? a.map((x) => x / l) : q.n; }
  return { v, i };
}
const chunks = []; let size = 0;
const put = (buf) => { while (size % 4) { chunks.push(Buffer.alloc(1)); size++; } const at = size; chunks.push(buf); size += buf.length; return at; };
function store(m) {
  m = weld(m); const n = m.v.length; if (n > 65535) throw new Error('too many corners'); let big = 0; for (const v of m.v) for (const x of v.p) big = Math.max(big, Math.abs(x)); const k = 32000 / big, b = Buffer.alloc(n * 28), s8 = (x) => clamp(Math.round(x * 127), -127, 127);
  m.v.forEach((v, i) => { const o = i * 28; for (let e = 0; e < 3; e++) { b.writeInt16LE(Math.round(v.p[e] * k), o + e * 2); b.writeInt8(s8(v.n[e]), o + 8 + e); b.writeInt8(s8(v.o[e]), o + 12 + e); b[o + 16 + e] = clamp(Math.round(v.c[e]), 0, 255); } b[o + 6] = v.s; b[o + 19] = v.e; for (let e = 0; e < 4; e++) { b[o + 20 + e] = v.j[e]; b[o + 24 + e] = v.w[e]; } });
  return { at: put(b), n, k: 1 / k, idx: put(Buffer.from(new Uint16Array(m.i).buffer)), len: m.i.length };
}
/** Average brightness of every colour field: whoever dyes it keeps its light and dark. */
function fields(m) { const f = {}; for (const v of m.v) { const q = (f[v.s] ||= [0, 0]); q[0] += v.c[0] * 0.3 + v.c[1] * 0.59 + v.c[2] * 0.11; q[1]++; } return Object.fromEntries(Object.entries(f).map(([k, q]) => [k, +(q[0] / q[1] / 255).toFixed(3)])); }

function rig(name, R) {
  let ibm = {}, used, S, Sm, joints, jmap, rest, main = null; const parts = {}, fl = {}, raw = {};
  if (R.file) {
    main = load(R.file); const g = main, sk = g.j.skins[0], im = g.acc(sk.inverseBindMatrices).d; rest = M.pose(g, null, 0);
    sk.joints.forEach((q, i) => { ibm[q] = [...im.subarray(i * 16, i * 16 + 16)]; });
    // measure it standing, so that the feet are on the ground and it is exactly as tall as wanted
    joints = sk.joints.slice(); jmap = Object.fromEntries(joints.map((q, i) => [q, i]));
    const c0 = R.measure === null ? null : M.clipOf(g, R.measure || R.clips.idle?.[0]), P0 = M.pose(g, c0, 0); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    const each = (fn) => g.j.nodes.forEach((n, i) => { if (n.mesh != null && (!R.parts || R.parts.test(n.name))) fn(n, i); });
    each((n, i) => { if (n.skin == null) return; const m = mesh(g, i, jmap, rest, ibm, M.I, {}); for (const v of m.v) { const q = [0, 0, 0]; v.j.forEach((j, e) => { if (!v.w[e]) return; const a = M.at(M.mul(P0[joints[j]], ibm[joints[j]]), ...v.p); for (let x = 0; x < 3; x++) q[x] += (a[x] * v.w[e]) / 255; }); for (let x = 0; x < 3; x++) { lo[x] = Math.min(lo[x], q[x]); hi[x] = Math.max(hi[x], q[x]); } } });
    const k = R.k || R.tall / (hi[1] - lo[1]), mid = R.mid && P0[joints.find((q) => g.j.nodes[q].name === R.mid)], mx = R.k ? 0 : -(lo[0] + hi[0]) / 2, mz = R.k ? 0 : (R.midZ != null ? R.midZ : mid ? -mid[14] : -(lo[2] + hi[2]) / 2) + (R.push || 0) / k; S = M.mul(M.euler(0, R.yaw || 0, 0), [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, mx * k, R.k ? 0 : -lo[1] * k, mz * k, 1]); Sm = S; { const m = M.mul(P0[joints[0]], ibm[joints[0]]), g0 = Math.hypot(m[0], m[1], m[2]); S = M.mul(S, [g0, 0, 0, 0, 0, g0, 0, 0, 0, 0, g0, 0, 0, 0, 0, 1]); } // some files keep the body a hundred times too small and let the bones blow it up
    if (process.env.SHOW === '2') joints.forEach((q) => console.log('  ', g.j.nodes[q].name, M.at(M.mul(S, M.inv(ibm[q])), 0, 0, 0).map((v) => v.toFixed(3)).join(), M.at(M.mul(Sm, P0[q]), 0, 0, 0).map((v) => v.toFixed(3)).join()));
    if (process.env.SHOW) console.log(name, 'raw', lo.map((v) => v.toFixed(2)).join(), hi.map((v) => v.toFixed(2)).join(), 'k', k.toFixed(4));
  } else { S = Sm = M.I; joints = R.joints; jmap = {}; }
  const take = (key, m, o = {}) => { if (o.paint) for (const v of m.v) { const r = o.paint(v.c, v.p, v.s); if (r) { if (r.c) v.c = r.c; if (r.e != null) v.e = r.e; if (r.s != null) v.s = r.s; } } (raw[key] ||= { v: [], i: [] }); const at = raw[key].v.length; raw[key].v.push(...m.v); raw[key].i.push(...m.i.map((i) => i + at)); };
  const all = [...(main && !R.bare ? [{ file: R.file, parts: R.parts, name: R.name }] : []), ...(R.more || [])];
  for (const q of all) {
    const g = load(q.file), r0 = M.pose(g, null, 0), jm = {}, ib = {}; let SS = S;
    if (g.j.skins) { const by = Object.fromEntries(joints.map((j, i) => [main.j.nodes[j].name, i])), im = g.acc(g.j.skins[0].inverseBindMatrices).d; g.j.skins[0].joints.forEach((j, i) => { const k = by[g.j.nodes[j].name]; if (k != null) { jm[j] = k; ib[j] = [...im.subarray(i * 16, i * 16 + 16)]; } }); }
    const keep = new Set(); g.j.nodes.forEach((n, i) => { if (n.mesh == null || (q.parts && !q.parts.test(n.name))) return; const key = q.name ? q.name(n.name) : 'body'; let m;
      if (q.on) { const jn = main ? main.j.nodes.findIndex((x) => x.name === q.on) : 0, l = q.up ? M.mul(S, M.mul(M.inv(M.mul(M.pose(main, M.clipOf(main, R.clips.idle[0]), 0)[jn], ibm[jn])), M.mul(M.inv(Sm), M.mul(M.trs(q.t, q.r, q.s), r0[i])))) : main ? M.mul(S, M.mul(M.inv(ibm[jn]), M.mul(M.trs(q.t, q.r, q.s), r0[i]))) : M.mul(M.trs(q.t, q.r, q.s), r0[i]), b = main ? jmap[jn] : joints.indexOf(q.on); m = mesh(g, i, {}, r0.map(() => M.I), {}, l, { swatch: R.swatch }); for (const v of m.v) v.j = [b, 0, 0, 0]; }
      else m = mesh(g, i, jm, r0, ib, SS, { swatch: R.swatch }); if (R.cut) m.i = m.i.filter((_, e) => { const t = Math.floor(e / 3) * 3; return ![0, 1, 2].every((d) => R.cut(m.v[m.i[t + d]].p)); }); take(key, m, { paint: q.paint || R.paint }); keep.add(key); });
  }
  const jn = (n) => { const i = main ? joints.findIndex((j) => main.j.nodes[j].name === n) : joints.indexOf(n); if (i < 0) throw new Error(name + ': no joint ' + n); return i; };
  // hand: solids given as held in the hand; posed: solids given as the body stands at the beginning of its first clip
  const moved = (m, X) => { for (const v of m.v) { v.p = M.at(X, ...v.p); const n = M.at(X, ...v.n, 0), l = Math.hypot(...n) || 1; v.n = n.map((x) => x / l); } return m; }, hand = main && ((side, m) => { const b = jn('handslot.' + side), X = M.mul(S, M.inv(ibm[joints[b]])); for (const v of m.v) v.j = [b, 0, 0, 0]; return moved(m, X); });
  const posed = main && ((n, m) => { const b = jn(n), X = M.mul(S, M.mul(M.inv(M.mul(M.pose(main, M.clipOf(main, R.clips.idle[0]), 0)[joints[b]], ibm[joints[b]])), M.inv(Sm))); for (const v of m.v) v.j = [b, 0, 0, 0]; return moved(m, X); });
  if (R.build) for (const [key, m] of Object.entries(R.build(kit, jn, hand, posed))) take(key, m);
  // only the bones that carry something
  const on = new Set([0]); for (const m of Object.values(raw)) for (const v of m.v) v.j.forEach((j, e) => { if (v.w[e]) on.add(j); }); used = [...on].sort((a, b) => a - b); const nu = Object.fromEntries(used.map((j, i) => [j, i])); if (used.length > 60) throw new Error(name + ' bones ' + used.length);
  for (const [key, m] of Object.entries(raw)) { for (const v of m.v) v.j = v.j.map((j, e) => (v.w[e] ? nu[j] : 0)); const f = fields(m); parts[key] = { ...store(m), f }; }
  const clips = {}, Si = M.inv(S); let far = 0;
  for (const [key, c] of Object.entries(R.clips)) {
    let len, fr; const [cn, fps = 15, from = 0, to] = c;
    if (typeof cn === 'function') { len = fps; const n = from || 16; fr = Array.from({ length: n }, (_, i) => cn(i / n, M, joints)).map((ms) => used.map((j) => ms[j] || M.I)); clips[key] = { d: len, n, loop: c[3] ? 0 : 1 }; }
    else { const g = load(c[4] || R.file), cl = M.clipOf(g, cn); if (!cl) { console.log(name + ': no clip ' + cn + ', there are: ' + (g.j.animations || []).map((a) => a.name).join(' ')); continue; } const end = to ?? M.lengthOf(g, cl), n = Math.max(1, Math.round((end - from) * fps)), im = {}; if (g !== main) { const by = Object.fromEntries(g.j.nodes.map((x, i) => [x.name, i])); joints.forEach((j) => { im[j] = by[main.j.nodes[j].name]; }); }
      const loop = /^(idle|walk|run|shamble|fists|jump|fly|calm|sit|cast$)/.test(key), cnt = loop ? n : n + 1; fr = Array.from({ length: cnt }, (_, i) => { const P = M.pose(g, cl, from + ((end - from) * i) / n); return used.map((u) => { const j = joints[u]; return M.mul(Sm, M.mul(M.mul(P[g === main ? j : im[j]], ibm[j]), Si)); }); }); clips[key] = { d: +(end - from).toFixed(3), n: cnt, loop: loop ? 1 : 0 }; }
    for (const ms of fr) for (const m of ms) for (const e of [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]) far = Math.max(far, Math.abs(m[e])); clips[key].fr = fr;
  }
  const q = 32000 / far; for (const c of Object.values(clips)) { const a = new Int16Array(c.n * used.length * 12); let o = 0; for (const ms of c.fr) for (const m of ms) for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) a[o++] = Math.round(m[k * 4 + r] * q); delete c.fr; c.at = put(Buffer.from(a.buffer)); }
  return { bones: used.length, q: 1 / q, parts, clips, ...(R.swatch && main ? { names: used.map((j) => main.j.nodes[joints[j]].name), hinge: used.map((j) => { let k = main.up[joints[j]]; while (k != null && !used.some((u) => joints[u] === k)) k = main.up[k]; return [k == null ? -1 : used.findIndex((u) => joints[u] === k), ...M.at(M.mul(S, M.inv(ibm[joints[j]])), 0, 0, 0).map((v) => +v.toFixed(4))]; }) } : {}) };
}
function thing(T) {
  const parts = {}, m = { v: [], i: [] }; if (T.split) {
    if (T.build) for (const [n, b] of Object.entries(T.build(kit))) parts[n] = { ...store(b), f: fields(b) };
    else for (const n of load(T.file).j.nodes.filter((q) => q.mesh != null)) { const a = thing({ ...T, split: 0, only: n.name }); parts[T.name(n.name)] = a.parts.body; } return { bones: 0, parts, clips: {} }; }
  for (const q of T.file ? [T] : T.set || []) { const g = load(q.file), r0 = M.pose(g, null, 0), S = M.mul(M.trs(q.t || [0, 0, 0]), M.mul(M.euler(...(q.r || [0, 0, 0])), [q.k, 0, 0, 0, 0, q.ky || q.k, 0, 0, 0, 0, q.kz || q.k, 0, 0, 0, 0, 1])); g.j.nodes.forEach((n, i) => { if (n.mesh == null || (q.parts && !q.parts.test(n.name)) || (T.only && n.name !== T.only)) return; if (T.open && /lid/.test(n.name)) r0[i] = M.mul(r0[i], M.euler(T.open, 0, 0)); const a = mesh(g, i, {}, r0, {}, S, { swatch: 1 }); if (q.paint) for (const v of a.v) { const r = q.paint(v.c, v.p, v.s); if (r) { if (r.c) v.c = r.c; if (r.e != null) v.e = r.e; if (r.s != null) v.s = r.s; } } if (T.snow) for (const v of a.v) if (v.s === 26 && v.n[1] > 0.32) { const w = Math.min(1, (v.n[1] - 0.2) * 1.5); v.c = v.c.map((x, e) => x + ([226, 236, 246][e] - x) * w); v.s = 3; } const at = m.v.length; m.v.push(...a.v); m.i.push(...a.i.map((k) => k + at)); }); }
  if (T.gold) { const b = kit.ball(0.27, 0.07, 0.17, { at: [0, 0.21, 0.02], c: '#ffcf40', e: 120, n: 10, m: 5 }), at = m.v.length; m.v.push(...b.v); m.i.push(...b.i.map((k) => k + at)); }
  if (T.build) for (const b of Object.values(T.build(kit, () => 0))) { const at = m.v.length; m.v.push(...b.v); m.i.push(...b.i.map((k) => k + at)); }
  return { bones: 0, parts: { body: { ...store(m), f: fields(m) } }, clips: {} };
}
function write(name, list, make) {
  chunks.length = 0; size = 0; const head = {}; for (const [k, r] of Object.entries(list)) { const a = size; head[k] = make(k, r); if (process.env.SHOW) console.log(k.padEnd(14), Math.round((size - a) / 1024) + ' kB', Object.values(head[k].parts).reduce((s, p) => s + p.len / 3, 0) + ' faces', head[k].bones + ' bones'); }
  while (size % 4) put(Buffer.alloc(4 - (size % 4))); const h = Buffer.from(JSON.stringify(head)); const pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(h.length + pad.length);
  const z = zlib.gzipSync(Buffer.concat([len, h, pad, ...chunks]), { level: 9 }); fs.writeFileSync(path.join('models', name + '.bin'), z); console.log(name, Object.keys(head).length, 'models', Math.round(size / 1024) + ' kB, packed ' + Math.round(z.length / 1024) + ' kB');
}
for (const [f, l] of Object.entries(RIGS)) if (!only || only === f) write(f, l, rig);
if (!only || only === 'things') write('things', THINGS, (k, t) => thing(t));
