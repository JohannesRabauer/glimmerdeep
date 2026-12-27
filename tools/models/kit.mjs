// Simple solids for what no pack has: crowns, sacks, glowing eyes, stone and crystal bodies. j: bone, c: '#colour', s: colour field, e: 0..255 how much it glows by itself.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rot = ([x, y, z], [a, b, c]) => { let q = [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; q = [q[0] * Math.cos(b) + q[2] * Math.sin(b), q[1], -q[0] * Math.sin(b) + q[2] * Math.cos(b)]; return [q[0] * Math.cos(c) - q[1] * Math.sin(c), q[0] * Math.sin(c) + q[1] * Math.cos(c), q[2]]; };
/** faces: list of polygons (corners in order); flat: every face gets its own direction, otherwise the direction points away from the middle. */
function solid(faces, o) {
  const { at = [0, 0, 0], r = [0, 0, 0], j = 0, c = '#888888', s = 0, e = 0, flat = true, mid = [0, 0, 0], tip } = o, v = [], i = [], col = hex(c), top = tip ? hex(tip) : null; let lo = 1e9, hi = -1e9; for (const f of faces) for (const p of f) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (const f of faces) {
    const a = f[0], b = f[1], d = f[2]; let n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    const first = v.length; for (const p of f) { const m = flat ? n : p.map((x, k) => x - mid[k]), q = Math.hypot(...m) || 1, k = top ? (p[1] - lo) / (hi - lo || 1) : 0; v.push({ p: rot(p, r).map((x, h) => x + at[h]), n: rot(m.map((x) => x / q), r), c: top ? col.map((x, h) => x + (top[h] - x) * k) : col, s, e, j: [j, 0, 0, 0], w: [255, 0, 0, 0] }); }
    for (let k = 1; k < f.length - 1; k++) i.push(first, first + k, first + k + 1);
  }
  return { v, i };
}
export const kit = {
  join(...m) { const o = { v: [], i: [] }; for (const q of m.flat()) { const at = o.v.length; o.v.push(...q.v); o.i.push(...q.i.map((k) => k + at)); } return o; },
  box(w, h, d, o = {}) { const t = o.taper ?? 1, X = w / 2, Y = h / 2, Z = d / 2, a = (x, y, z) => [x * X * (y > 0 ? t : 1), y * Y, z * Z * (y > 0 ? t : 1)]; return solid([[a(-1, -1, 1), a(1, -1, 1), a(1, 1, 1), a(-1, 1, 1)], [a(1, -1, -1), a(-1, -1, -1), a(-1, 1, -1), a(1, 1, -1)], [a(1, -1, 1), a(1, -1, -1), a(1, 1, -1), a(1, 1, 1)], [a(-1, -1, -1), a(-1, -1, 1), a(-1, 1, 1), a(-1, 1, -1)], [a(-1, 1, 1), a(1, 1, 1), a(1, 1, -1), a(-1, 1, -1)], [a(-1, -1, -1), a(1, -1, -1), a(1, -1, 1), a(-1, -1, 1)]], o); },
  /** A body of revolution. pts: [radius, height] from the bottom up. */
  lathe(pts, o = {}) { const n = o.n || 10, f = [], q = (r, y, i) => { const a = (i / n) * Math.PI * 2 + (o.turn || 0); return [Math.sin(a) * r * (o.wx || 1), y, Math.cos(a) * r * (o.wz || 1)]; }; for (let k = 0; k < pts.length - 1; k++) for (let i = 0; i < n; i++) { const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], a = q(r0, y0, i), b = q(r0, y0, i + 1), c = q(r1, y1, i + 1), d = q(r1, y1, i); f.push(r0 < 1e-5 ? [a, c, d] : r1 < 1e-5 ? [a, b, c] : [a, b, c, d]); } const y = pts.map((p) => p[1]); return solid(f, { flat: false, mid: [0, (Math.min(...y) + Math.max(...y)) / 2, 0], ...o }); },
  ball(rx, ry, rz, o = {}) { const m = o.m || 6, p = []; for (let i = 0; i <= m; i++) { const a = (i / m) * Math.PI; p.push([Math.sin(a), -Math.cos(a)]); } p[0][0] = p[m][0] = 0; const b = kit.lathe(p, { n: 10, ...o, at: [0, 0, 0], r: [0, 0, 0] }); for (const v of b.v) { v.p = rot([v.p[0] * rx, v.p[1] * ry, v.p[2] * rz], o.r || [0, 0, 0]).map((x, k) => x + (o.at || [0, 0, 0])[k]); const n = [v.n[0] / rx, v.n[1] / ry, v.n[2] / rz], l = Math.hypot(...n); v.n = rot(n.map((x) => x / l), o.r || [0, 0, 0]); } return b; },
  cone: (r, h, o = {}) => kit.lathe([[0, 0], [r, 0], [0, h]], { n: 6, flat: true, ...o }),
  /** A long crystal: a stump that tapers to a point. */
  gem: (r, h, o = {}) => kit.lathe([[0, -h * 0.08], [r * 0.75, 0], [r, h * 0.62], [0, h]], { n: 5, flat: true, ...o }),
  crown(r, h, o = {}) { const n = o.spikes || 7, out = [kit.lathe([[r, 0], [r * 1.05, h * 0.45], [r * 0.9, h * 0.45], [r * 0.9, 0]], { n: n * 2, flat: true, ...o })]; const at = o.at || [0, 0, 0]; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push(kit.cone(r * 0.26, h * 0.62, { ...o, n: 4, at: [at[0] + Math.sin(a) * r * 0.97, at[1] + h * 0.4, at[2] + Math.cos(a) * r * 0.97] })); } return kit.join(out); },
  /** A tube along points. rs: thickness at every point. */
  tube(pts, rs, o = {}) { const n = o.n || 6, f = [], ring = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let d = b.map((x, k) => x - a[k]); const l = Math.hypot(...d) || 1; d = d.map((x) => x / l); const u0 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [d[1] * u0[2] - d[2] * u0[1], d[2] * u0[0] - d[0] * u0[2], d[0] * u0[1] - d[1] * u0[0]]; const q = Math.hypot(...u); u = u.map((x) => x / q); const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; return Array.from({ length: n }, (_, k) => { const t = (k / n) * Math.PI * 2; return p.map((x, e) => x + (u[e] * Math.cos(t) + w[e] * Math.sin(t)) * rs[i]); }); });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) f.push([ring[i][k], ring[i][(k + 1) % n], ring[i + 1][(k + 1) % n], ring[i + 1][k]]); f.push(ring[0].slice().reverse(), ring[ring.length - 1]); return solid(f, { ...o, flat: true }); },
  solid,
};
