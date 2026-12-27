// Reads .glb and .gltf files (only what the packer needs) and does the matrix sums for it.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, GET = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
export function open(file) {
  const b = fs.readFileSync(file); let j, bin = null;
  if (b.toString('latin1', 0, 4) === 'glTF') { const l = b.readUInt32LE(12); j = JSON.parse(b.toString('utf8', 20, 20 + l)); const o = 20 + l; if (o < b.length) bin = b.subarray(o + 8, o + 8 + b.readUInt32LE(o)); } else j = JSON.parse(b.toString('utf8'));
  const uri = (u) => { if (u.startsWith('data:')) return Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'); const f = path.join(path.dirname(file), path.basename(decodeURIComponent(u))); return fs.readFileSync(f); };
  const bufs = (j.buffers || []).map((q) => (q.uri ? uri(q.uri) : bin)), view = (i) => { const v = j.bufferViews[i]; return bufs[v.buffer].subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };
  const acc = (i) => {
    const a = j.accessors[i], n = SIZE[a.type], [g, w, max] = GET[a.componentType], v = view(a.bufferView), st = j.bufferViews[a.bufferView].byteStride || n * w, d = new Float32Array(a.count * n), dv = new DataView(v.buffer, v.byteOffset, v.byteLength), k = a.normalized ? max : 1;
    for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) d[e * n + c] = dv[g]((a.byteOffset || 0) + e * st + c * w, true) / k;
    return { n, count: a.count, d };
  };
  const pics = new Map(), image = (i) => { if (!pics.has(i)) { const m = j.images[i]; pics.set(i, picture(m.uri ? uri(m.uri) : view(m.bufferView))); } return pics.get(i); };
  const up = []; j.nodes.forEach((n, i) => (n.children || []).forEach((k) => { up[k] = i; }));
  return { j, acc, image, up, file };
}
const tmp = path.join(process.env.TMP || '/tmp', 'glimmer-pic-' + process.pid);
process.on('exit', () => fs.rmSync(tmp, { force: true }));
function picture(buf) {
  fs.writeFileSync(tmp, buf); const d = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', tmp, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e9 });
  const png = buf.readUInt32BE(0) === 0x89504e47; let w, h; if (png) { w = buf.readUInt32BE(16); h = buf.readUInt32BE(20); } else { w = h = Math.sqrt(d.length / 4); } return { w, h, d };
}
// column-major 4x4, as in glTF
export const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const trs = (t = [0, 0, 0], q = [0, 0, 0, 1], s = [1, 1, 1]) => { const [x, y, z, w] = q; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
export const at = (m, x, y, z, w = 1) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
export function inv(m) { // affine
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C);
  const r = [A * D, (c * h - b * i) * D, (b * f - c * e) * D, 0, B * D, (a * i - c * g) * D, (c * d - a * f) * D, 0, C * D, (b * g - a * h) * D, (a * e - b * d) * D, 0, 0, 0, 0, 1], t = at(r, x, y, z, 0); r[12] = -t[0]; r[13] = -t[1]; r[14] = -t[2]; return r;
}
export const euler = (x, y, z) => { const c = Math.cos, s = Math.sin; return mul([c(z), s(z), 0, 0, -s(z), c(z), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], mul([c(y), 0, -s(y), 0, 0, 1, 0, 0, s(y), 0, c(y), 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, c(x), s(x), 0, 0, -s(x), c(x), 0, 0, 0, 0, 1])); };
/** The pose of all nodes at a moment of a clip (null: at rest), as matrices in the space of the file. */
export function pose(g, clip, time) {
  const loc = g.j.nodes.map((n) => ({ t: n.translation, r: n.rotation, s: n.scale, m: n.matrix }));
  if (clip) for (const ch of clip.channels) {
    const sm = clip.samplers[ch.sampler], ti = (sm._i ||= g.acc(sm.input)).d, o = (sm._o ||= g.acc(sm.output)), n = o.n, cub = sm.interpolation === 'CUBICSPLINE' ? 3 : 1, off = cub === 3 ? 1 : 0; let k = 0; while (k < ti.length - 1 && ti[k + 1] <= time) k++;
    const k2 = Math.min(ti.length - 1, k + 1), f = sm.interpolation === 'STEP' || k2 === k ? 0 : Math.min(1, Math.max(0, (time - ti[k]) / (ti[k2] - ti[k]))), a = o.d.subarray((k * cub + off) * n, (k * cub + off + 1) * n), b = o.d.subarray((k2 * cub + off) * n, (k2 * cub + off + 1) * n);
    const sg = n === 4 && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, v = [...a].map((x, i) => x * (1 - f) + b[i] * sg * f); if (n === 4) { const l = Math.hypot(...v); for (let i = 0; i < 4; i++) v[i] /= l; }
    loc[ch.target.node][{ translation: 't', rotation: 'r', scale: 's' }[ch.target.path]] = v;
  }
  const out = [], go = (i) => (out[i] ||= g.up[i] == null ? own(i) : mul(go(g.up[i]), own(i))), own = (i) => loc[i].m || trs(loc[i].t, loc[i].r, loc[i].s);
  g.j.nodes.forEach((_, i) => go(i)); return out;
}
export const clipOf = (g, name) => (g.j.animations || []).find((a) => a.name.split('|').pop() === name || a.name === name);
export const lengthOf = (g, clip) => Math.max(...clip.samplers.map((s) => g.j.accessors[s.input].max[0]));
