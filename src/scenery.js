// Glimmerdeep – the places: walls, floors, plants, houses. Like the creatures, all of it is painted, none of it is a picture file.
// The palette says what a place is built of (pal.kind); open country passes what grows there instead.
export function scenery({ E, P, RR, glow, flame, shade, grim, rgba, houseWindow, shadow, INK, WOOD, WH, LOW, model = () => false }) {
  const TAU = Math.PI * 2;
  const cv = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
  const line = (c, pts, col, w = 1) => P(c, pts, null, col, w, false);
  /** The same dice every time: a wall must not change when it is painted again. */
  const dice = (seed) => { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  const inside = (c, pts, fn) => { c.save(); c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.clip(); fn(); c.restore(); };
  /** A curved outline, filled; paint() stays inside of it, and the ink goes on last. */
  const form = (c, fn, fill, paint, lw = 2) => { const path = () => { c.beginPath(); fn(c); c.closePath(); }; path(); c.fillStyle = fill; c.fill(); if (paint) { c.save(); c.clip(); paint(); c.restore(); path(); } c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
  const TOP = [33, 0, 66, 17, 33, 34, 0, 17];

  // ---------------------------------------------------------------- what grows and lies about
  const SPOT = '#e8c8f0';
  const GROWS = { dead: ['dead1', 'dead2'], tree: ['tree1', 'tree2'], shroom: ['mush'], rock: ['rock1', 'rock2'], pillar: ['pillar', 'stump'], pine: ['pine1', 'pine2', 'pine3'] };
  /** The same as a model. which: the how-manieth on its tile. */
  function grown(c, kind, s, free, which) {
    const l = GROWS[kind], small = s < 0.55; if (!l) return false; if (!free) E(c, 0, 1, 15 * s, 7 * s, 'rgba(0,0,0,0.3)', null);
    const m = kind === 'tree' && s < 0.75 ? 'bush' : kind === 'pillar' && small ? 'rock2' : kind === 'rock' || kind === 'pillar' ? l[s === 1 ? which % 2 : 1] : kind === 'pine' ? l[s < 0.6 ? 2 : which % 2] : l[which % l.length]; if (!model(c, m, { s: m === 'bush' ? s * 1.25 : s * (small ? 1 : 0.98), yaw: which * 2.1 + s * 5, iso: 1 })) return false; if (kind === 'shroom') glow(c, 0, -28 * s, 20 * s, '#c070e0', 0.3); return true;
  }
  function plant(c, kind, s, free, which = 0) {
    if (grown(c, kind, s, free, which)) return;
    if (!free) E(c, 0, 1, 15 * s, 7 * s, 'rgba(0,0,0,0.3)', null); c.save(); c.scale(s, s); const lw = Math.min(2, 1.1 / s + 0.4);
    const leaf = (pts, col) => { for (const [x, y, r] of pts) E(c, x, y, r, r * 0.8, col, INK, lw * 1.9); for (const [x, y, r] of pts) E(c, x, y, r - 0.4, r * 0.8 - 0.4, col, null); };
    const tuft = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 3.5, 5.5); c.strokeStyle = col; c.lineWidth = 1.3; c.stroke(); };
    if (kind === 'dead') { // lost its leaves, kept its temper
      P(c, [-6, 1, -3, -5, -3.4, -18, -13, -30, -15, -40, -11.6, -31, -6, -27, -7, -38, -3.4, -27, -0.6, -24, 1, -45, 3.4, -46, 3, -27, 10, -34, 11, -43, 13, -33, 17, -36, 12, -29, 4, -17, 4, -5, 8, 1, 2, -1], '#4a3c34', INK, 1.6); line(c, [-1, -4, 0, -20], '#2c211b', 1.2); line(c, [2.4, -8, 2, -18], '#6a584c', 1); E(c, -1, -13, 1.8, 2.6, '#1a1210', null);
    } else if (kind === 'tree') {
      if (s < 1) { leaf([[-9, -7, 9], [8, -8, 9.4], [-1, -14, 10]], '#2c4a30'); E(c, 0, -4, 15, 5, '#223a27', null); for (const [x, y] of [[-10, -9], [-2, -17], [8, -11], [2, -9]]) tuft(x, y, 3.6, '#4c7048'); for (const [x, y] of [[-6, -7], [5, -13]]) E(c, x, y, 1.6, 1.6, '#a83a3a', INK, 0.8); }
      else {
        P(c, [-6, 1, -3, -5, -3, -16, -11, -27, -8, -28, -1, -21, 0, -30, 3, -30, 3, -20, 10, -28, 12, -26, 4, -14, 4, -5, 8, 1, 2, -1], '#3a2c22', INK, 1.6); line(c, [-1, -4, 0, -14], '#241a14', 1.1);
        leaf([[-11, -33, 9.4], [11, -34, 9.8], [0, -43, 11], [-1, -31, 9]], '#2c4a30'); E(c, 2, -29, 13, 4.6, '#213826', null); E(c, 12, -31, 7, 4.6, '#213826', null); for (const [x, y] of [[-13, -35], [-6, -45], [3, -47], [-1, -36], [11, -38]]) tuft(x, y, 4.2, '#50754b');
      }
    } else if (kind === 'shroom') {
      P(c, [-5, 1, -3, -10, -3.4, -26, 3.4, -26, 3, -10, 5, 1], '#cfc8b8', INK, lw * 1.2); P(c, [0.6, 0.4, 1, -26, 3, -26, 2.6, -10, 4.4, 0.4], '#a59c8c', null); glow(c, 0, -28, 20, '#c070e0', 0.3);
      E(c, 0, -26.6, 15.6, 4.8, '#43204e', INK, lw); for (let i = -3; i < 4; i++) line(c, [i * 1.6, -27, i * 4.2, -23], '#8a5a96', 0.9);
      form(c, () => { c.moveTo(-16.6, -26.4); c.bezierCurveTo(-17, -36, -8, -42, 0, -42); c.bezierCurveTo(8, -42, 17, -36, 16.6, -26.4); c.quadraticCurveTo(0, -31, -16.6, -26.4); }, '#7d3c8e', () => { E(c, 9, -25, 12, 12, '#612c70', null); E(c, -7, -36, 3.6, 2.6, SPOT, null); E(c, 3, -38.4, 2.4, 1.6, SPOT, null); E(c, 9.6, -33, 2.6, 2.2, '#c9a2d4', null); E(c, -12, -30, 1.8, 1.7, SPOT, null); E(c, 1, -32.6, 1.6, 1.3, SPOT, null); }, lw * 1.2);
    } else if (kind === 'rock') {
      if (s === 1) { for (const [x, y, w, h, r] of [[7, -14, 4, 28, 0.22], [1, -16, 3, 20, -0.2]]) { c.save(); c.translate(x, y); c.rotate(r); P(c, [0, -h, w, -h * 0.7, w * 0.8, 0, -w * 0.8, 0, -w, -h * 0.7], '#5cb4dc', INK, 1.5); P(c, [0, -h + 1, -w + 1, -h * 0.69, -w * 0.2, -h * 0.6, -w * 0.2, 0, -w * 0.7, 0, -w + 1, -h * 0.69], '#b8ecff', null); c.restore(); } glow(c, 6, -30, 18, '#7ad8ff', 0.4); }
      const rk = [-15, 1, -14, -12, -7, -23, 4, -24, 13, -13, 15, 1, 0, 5]; P(c, rk, '#5c5c66', INK, lw * 1.2); inside(c, rk, () => { P(c, [-15, -10, -7, -23, 4, -24, 0, -14, -9, -9], '#7c7c88', null); P(c, [4, -24, 14, -12, 16, 4, 3, 6, 0, -14], '#44444e', null); line(c, [-9, -9, -6, 1], '#3a3a44', 1.2); line(c, [0, -14, -9, -9], '#3a3a44', 1); }); P(c, rk, null, INK, lw * 1.2);
    } else if (kind === 'pillar') {
      P(c, [-12, 0, 0, 5, 12, 0, 12, -5, 0, -9, -12, -5], '#59646e', INK, 1.5); P(c, [-12, -5, 0, 0, 12, -5, 0, -9], '#77848f', INK, 1.2);
      const pl = [-7, -5, -7, -37, -4, -41, -1, -36, 3, -44, 7, -39, 7, -5, 0, -2.4]; P(c, pl, '#7a8792', INK, lw * 1.2); inside(c, pl, () => { P(c, [2, 0, 2, -46, 9, -46, 9, 0], '#5c6872', null); for (const x of [-4, -1]) line(c, [x, -4, x, -42], '#62707a', 1); for (const y of [-15, -27]) line(c, [-8, y, 0, y + 3, 8, y], '#46515a', 1.3); E(c, -5, -7, 6, 5, '#3f6a56', null); E(c, 5, -29, 3, 5, '#35594a', null); }); P(c, pl, null, INK, lw * 1.2); line(c, [-5, -12, -4, -21, -6, -28], '#5a8a6a', 1.3);
    } else {
      P(c, [-2.4, 1, -2, -10, 2, -10, 2.4, 1], '#3a2a20', INK, lw);
      for (let i = 0; i < 4; i++) { const y = -6 - i * 9, w = 16 - i * 3.3; P(c, [-w, y, -w * 0.6, y - 3, -w * 0.2, y - 15, w * 0.2, y - 15, w * 0.6, y - 3, w, y, w * 0.55, y + 1.6, w * 0.2, y - 0.4, -w * 0.2, y + 2, -w * 0.6, y - 0.4], '#2c4f46', INK, lw); P(c, [w * 0.1, y - 14, w * 0.55, y - 3, w * 0.9, y, w * 0.55, y + 0.8, w * 0.2, y - 1.4], '#203b35', null); P(c, [-w * 0.86, y - 1.2, -w * 0.5, y - 4.4, -w * 0.16, y - 14.4, w * 0.14, y - 14.4, -w * 0.02, y - 8, -w * 0.3, y - 5.4, -w * 0.4, y - 2.4], '#e4edf2', null); }
      P(c, [-3.4, -44, 0, -53, 3.4, -44, 1, -42.6, -1.4, -44.6], '#e4edf2', INK, lw * 0.8);
    }
    c.restore();
  }
  /** Soft ground without joints: grass, moss, gravel, sand or snow. */
  function softFloor(nature, g1, g2) {
    const blade = nature === 'pine' ? '#ffffff' : shade(g1, 1.3), dark = shade(g1, 0.78), floor = [];
    for (let v = 0; v < 6; v++) {
      const k = cv(66, 34), c = k.getContext('2d'), base = v % 2 ? g2 : g1; P(c, [33, -0.5, 67, 17, 33, 34.5, -1, 17], base, base, 1);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + v * 1.7, r = 3 + ((i * 7 + v * 5) % 11), x = 33 + Math.cos(a) * r * 1.9, y = 17 + Math.sin(a) * r * 0.9;
        if (nature === 'tree' || nature === 'shroom') { line(c, [x, y, x - 1, y - 3.5], i % 2 ? blade : dark); line(c, [x + 1.5, y, x + 2.6, y - 2.6], dark); }
        else if (nature === 'rock') { if (i < 5) E(c, x, y, 1.8, 1.1, i % 2 ? blade : dark, null); } else if (i < 4) E(c, x, y, 5, 1.2, i % 2 ? blade : dark, null);
      }
      if (v === 2) {
        if (nature === 'tree') for (const [x, y, q] of [[23, 14, '#e8d85a'], [30, 19, '#e8e4ff'], [41, 18, '#e8d85a']]) { line(c, [x, y, x, y + 3], dark); for (const [a, b] of [[-1.4, 0], [1.4, 0], [0, -1.1], [0, 1.1]]) E(c, x + a, y + b, 1.1, 0.9, q, null); E(c, x, y, 0.8, 0.7, '#a8702a', null); }
        else if (nature === 'shroom') for (const [x, y, q] of [[26, 17, 3.2], [31, 19.6, 2], [39, 20, 2.4]]) { P(c, [x - 0.8, y, x - 0.6, y - 3, x + 0.6, y - 3, x + 0.8, y], '#cfc8b8', null); E(c, x, y - 3.4, q, q * 0.62, '#b06ac0', INK, 0.8); E(c, x - q * 0.3, y - 3.8, q * 0.25, q * 0.16, SPOT, null); }
        else if (nature === 'rock') { P(c, [30, 19, 32, 11, 35, 19], '#7ad8ff', INK, 0.8); P(c, [35, 20, 36.4, 15, 38, 20], '#5cb4dc', INK, 0.8); } else { E(c, 34, 18, 5, 2.4, shade(g1, 0.66), null); E(c, 32, 17.4, 2.4, 1, shade(g1, 0.86), null); }
      }
      if (v === 3) { P(c, [32, 19, 33.4, 15.6, 37, 15, 39.6, 17.6, 38.6, 20.2], '#77777e', INK, 0.9); P(c, [33.4, 16, 37, 15.6, 36, 17.4], '#96969e', null); E(c, 28, 20.4, 2.2, 1.4, '#66666e', INK, 0.8); }
      floor.push(k);
    }
    return floor;
  }

  // ---------------------------------------------------------------- built floors
  function hardFloor(kind, f1, f2, deco) {
    const floor = [];
    for (let v = 0; v < 6; v++) {
      const k = cv(66, 34), c = k.getContext('2d'), rough = kind === 'grotto' || kind === 'mines', base = rough ? shade(f1, v % 2 ? 0.97 : 0.94) : v % 2 ? f2 : f1, r = dice(v + 3), D = [33, 0, 66, 17, 33, 34, 0, 17], hi = shade(base, 1.14), lo = shade(base, 0.72), at = (u, w) => [33 + (u - w) * 33, (u + w) * 17]; // u runs down to the right, w down to the left
      if (rough) { // trodden rock: no joints at all
        P(c, [33, -0.5, 67, 17, 33, 34.5, -1, 17], base, base, 1); inside(c, D, () => { for (let i = 0; i < 6; i++) { const [x, y] = at(0.24 + r() * 0.52, 0.24 + r() * 0.52), w = 4 + r() * 5; E(c, x, y, w, w * 0.36, i % 2 ? shade(base, 0.94) : shade(base, 1.05), null); } for (let i = 0; i < 5; i++) { const [x, y] = at(0.12 + r() * 0.76, 0.12 + r() * 0.76); if (kind === 'grotto') { line(c, [x, y, x - 1, y - 2.6], shade(deco, 1.25)); line(c, [x + 1.4, y, x + 2, y - 2], shade(deco, 1.05)); } else P(c, [x - 1.6, y + 0.8, x - 0.6, y - 1, x + 1.6, y - 0.4, x + 1.4, y + 1], i % 2 ? lo : hi, null); } });
      } else if (kind === 'library') { // boards, swollen by sixty years of water
        P(c, D, shade(base, 0.9), shade(base, 0.5), 1); for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, q = [...at(0, a), ...at(1, a), ...at(1, b), ...at(0, b)]; P(c, q, shade(base, 0.92 + r() * 0.12), shade(base, 0.66), 1); const m = 0.2 + r() * 0.6; line(c, [...at(m, a), ...at(m, b)], shade(base, 0.68), 0.9); line(c, [...at(0.06, (a + b) / 2), ...at(m - 0.08, (a + b) / 2)], shade(base, 0.76), 0.8); for (const n of [m - 0.04, m + 0.04]) { const [x, y] = at(n, (a + b) / 2); E(c, x, y, 0.5, 0.4, shade(base, 0.56), null); } }
      } else if (kind === 'castle') { // cut slabs with a worn border
        P(c, D, base, shade(base, 0.5), 1.2); line(c, [33, 2.5, 61, 17], hi); line(c, [5, 17, 33, 2.5], hi); line(c, [5, 17, 33, 31.5, 61, 17], lo); P(c, [33, 6, 54, 17, 33, 28, 12, 17], null, v % 2 ? shade(base, 0.82) : shade(base, 1.1), 1); if (!(v % 2)) P(c, [33, 12, 42.4, 17, 33, 22, 23.6, 17], shade(base, 0.86), shade(base, 0.7), 0.9);
      } else { // flagstones: no two the same size
        P(c, D, shade(base, 0.62), shade(base, 0.5), 1); const cut = 0.36 + r() * 0.28, c1 = 0.3 + r() * 0.4, c2 = 0.3 + r() * 0.4, g = 0.024;
        for (const [a, b, u, w] of [[g, g, c1, cut], [c1 + g, g, 1 - g, cut], [g, cut + g, c2, 1 - g], [c2 + g, cut + g, 1 - g, 1 - g]]) { const s = shade(base, 0.92 + r() * 0.16); P(c, [...at(a, b), ...at(u, b), ...at(u, w), ...at(a, w)], s, null); line(c, [...at(a, w), ...at(a, b), ...at(u, b)], shade(s, 1.14), 0.9); line(c, [...at(u, b), ...at(u, w), ...at(a, w)], shade(s, 0.78), 0.9); }
      }
      if (v === 2) { line(c, [22, 13, 29, 17, 26, 22, 31, 25], shade(base, 0.5), 1.2); line(c, [29, 17, 36, 16], shade(base, 0.5), 1); }
      if (v === 3) {
        if (kind === 'grotto') { E(c, 33, 18, 12, 4.8, '#1d4a4a', shade(base, 0.6), 1); E(c, 30, 17, 6, 1.6, 'rgba(170,240,220,0.35)', null); }
        else if (kind === 'mines') { for (const [x, y, h] of [[28, 19, 7], [32, 21, 5], [40, 17, 6]]) { P(c, [x - 1.6, y, x, y - h, x + 1.8, y], '#8fb8ff', INK, 0.8); P(c, [x - 1, y - 0.6, x, y - h + 1, x + 0.2, y - 0.6], '#dceaff', null); } }
        else if (kind === 'library') { c.save(); c.translate(32, 17); c.rotate(-0.3); P(c, [-6, -3, 5, -3.6, 6, 3, -5, 3.6], '#d8ccaa', INK, 0.9); for (let i = 0; i < 3; i++) line(c, [-3.4, -1.4 + i * 1.7, 3.4, -1.8 + i * 1.7], '#6a5a4a', 0.7); c.restore(); }
        else if (kind === 'castle') { for (const [x, y] of [[24, 18], [31, 21], [40, 15]]) E(c, x, y, 2, 1.1, shade(base, 0.6), null); line(c, [26, 14, 40, 20], '#77604a', 1.6); }
        else { E(c, 25, 17, 3, 1.6, deco, null); E(c, 41, 21, 2, 1.1, deco, null); line(c, [32, 13, 36, 11, 38, 14, 34, 15], '#b8a468', 1); }
      }
      if (v === 4) { E(c, 33, 18, 11, 5, 'rgba(70,8,14,0.42)', null); E(c, 44, 22, 3, 1.5, 'rgba(70,8,14,0.4)', null); }
      if (v === 5) { line(c, [24, 19, 34, 15], '#cfc6b0', 2.2); for (const [x, y] of [[23.4, 18.2], [24.6, 19.8], [34, 14.2], [34.8, 15.8]]) E(c, x, y, 1.3, 1.1, '#cfc6b0', null); E(c, 42, 20, 3.4, 2.8, '#cfc6b0', INK, 1); E(c, 41, 20, 0.8, 0.8, INK, null); E(c, 43.4, 20.2, 0.7, 0.8, INK, null); }
      floor.push(k);
    }
    return floor;
  }

  // ---------------------------------------------------------------- walls
  /** One block, h high. v picks the variant; variant 0 is plain, so that a torch can hang on it. */
  function block(kind, h, wt, wl, wr, v = 0) {
    const k = cv(66, 34 + h), c = k.getContext('2d'), r = dice(v * 5 + h), tall = h > 20, soft = kind === 'grotto' || kind === 'mines' || kind === 'hedge';
    const F = [{ at: (u, y) => [33 * u, 17 + 17 * u + y], col: wl }, { at: (u, y) => [33 + 33 * u, 34 - 17 * u + y], col: wr }];
    const quad = (f, u0, y0, u1, y1) => [...f.at(u0, y0), ...f.at(u1, y0), ...f.at(u1, y1), ...f.at(u0, y1)], seg = (f, a, col, w) => line(c, a.flatMap(([u, y]) => f.at(u, y)), col, w), edge = soft ? shade(wr, 0.5) : INK;
    F.forEach((f, side) => {
      const all = quad(f, 0, 0, 1, h); P(c, all, f.col, edge, soft ? 1 : 1.4);
      inside(c, all, () => {
        const lo = shade(f.col, 0.66), hi = shade(f.col, 1.16);
        if (kind === 'grotto' || kind === 'mines') { // living rock in facets
          for (let i = 0; i < (tall ? 8 : 3); i++) { const u = r(), y = r() * h, w = 0.14 + r() * 0.2, q = 5 + r() * 8; P(c, [...f.at(u - w, y), ...f.at(u, y - q * 0.6), ...f.at(u + w, y - q * 0.2), ...f.at(u + w * 0.7, y + q * 0.6), ...f.at(u - w * 0.5, y + q * 0.7)], i % 2 ? shade(f.col, 1.08) : shade(f.col, 0.84), null); seg(f, [[u - w, y], [u, y - q * 0.6], [u + w, y - q * 0.2]], hi, 0.9); }
          if (tall && kind === 'grotto') { for (let i = 0; i < 3; i++) { const u = 0.1 + r() * 0.8, q = 8 + r() * 12; seg(f, [[u, 0], [u + 0.03, q * 0.6], [u - 0.02, q]], '#4d7a4a', 1.6); const [x, y] = f.at(u - 0.02, q); E(c, x, y, 1.6, 1.4, '#6a9a5a', null); } if (v === 1) for (const [u, y, q] of [[0.3, 20, 4.4], [0.52, 26, 3.4], [0.68, 17, 3]]) { const [x, z] = f.at(u, y); P(c, [x - q, z, x - q * 0.8, z - q * 0.7, x, z - q, x + q * 0.8, z - q * 0.7, x + q, z], '#7adfc0', INK, 1); glow(c, x, z, q * 3.2, '#6affd0', 0.4); } if (v === 2) { const [x, y] = f.at(0.5, h - 9); E(c, x, y, 6, 8, '#0a1414', INK, 1.2); E(c, x - 1.6, y - 1, 0.9, 1.1, '#ffd23a', null); E(c, x + 1.8, y - 1, 0.9, 1.1, '#ffd23a', null); } }
          if (tall && kind === 'mines') {
            if (v === 1) for (const [u, y, q, a] of [[0.34, 24, 13, -0.25], [0.5, 27, 17, 0.08], [0.66, 25, 11, 0.4]]) { const [x, z] = f.at(u, y); c.save(); c.translate(x, z); c.rotate(a); P(c, [0, -q, 2.8, -q * 0.6, 2.2, 0, -2.2, 0, -2.8, -q * 0.6], '#6fa4e8', INK, 1.1); P(c, [0, -q + 1, -2, -q * 0.6, -1.6, -1, -0.2, -1, -0.2, -q * 0.5], '#d4e8ff', null); c.restore(); glow(c, x, z - q * 0.5, q, '#7ab4ff', 0.3); }
            if (v === 2) { for (const u of [0.16, 0.84]) { P(c, quad(f, u - 0.07, 0, u + 0.07, h), side ? '#4a3626' : '#5c4430', INK, 1.1); seg(f, [[u, 4], [u + 0.01, h - 3]], '#36261a', 0.8); } P(c, quad(f, 0, 3, 1, 9), side ? '#543e2a' : '#6a5036', INK, 1.1); for (const u of [0.16, 0.84]) { const [x, y] = f.at(u, 6); E(c, x, y, 1.1, 1.1, '#aab0bc', INK, 0.6); } }
          }
        } else if (kind === 'library') { // shelves up to the ceiling
          const BOOKS = ['#7a3038', '#345a6a', '#6a5a2a', '#4a3a6a', '#3a5a40', '#8a6a4a'];
          if (tall) for (let row = 0; row < 3; row++) { const y0 = 4 + row * 11.4, y1 = y0 + 9.4; P(c, quad(f, 0.06, y0, 0.94, y1), '#120b14', null); let u = 0.08; while (u < 0.88) { const w = 0.05 + r() * 0.05, q = r() * 3.4, b = grim(BOOKS[Math.floor(r() * 6)], 0.9, side ? 0.8 : 0.98); if (v === 1 && row === 1 && u > 0.3 && u < 0.62) { u += w; continue; } if (r() < 0.1) { u += w; continue; } P(c, quad(f, u, y0 + 1 + q, Math.min(0.92, u + w - 0.008), y1), b, null); if (w > 0.07) seg(f, [[u + 0.012, y0 + 3.4 + q], [u + w - 0.02, y0 + 3.4 + q]], '#c8a860', 0.8); u += w; } P(c, quad(f, 0, y1, 1, y1 + 2), shade(f.col, 1.1), shade(f.col, 0.5), 0.8); }
          else P(c, quad(f, 0.06, 3, 0.94, h - 2), shade(f.col, 0.86), shade(f.col, 0.6), 0.9);
          if (tall) { for (const u of [0.03, 0.97]) P(c, quad(f, u - 0.03, 0, u + 0.03, h), shade(f.col, 1.05), shade(f.col, 0.5), 0.8); if (v === 1) { const [x, y] = f.at(0.46, 24.6); E(c, x, y - 3, 2.6, 2.8, '#cfc6b0', INK, 0.8); E(c, x - 0.8, y - 3, 0.7, 0.8, INK, null); E(c, x + 1.1, y - 3, 0.6, 0.8, INK, null); } if (v === 2) { P(c, quad(f, 0.3, 0, 0.42, h), 'rgba(16,14,34,0.72)', null); for (const [u, q] of [[0.26, 12], [0.46, 22]]) P(c, quad(f, u, 0, u + 0.04, q), 'rgba(16,14,34,0.72)', null); } }
        } else if (kind === 'hedge') { // clipped, but not lately
          for (let i = 0; i < (tall ? 34 : 10); i++) { const [x, y] = f.at(r(), r() * h); c.beginPath(); c.arc(x, y, 2.6 + r() * 1.6, 3.4, 5.8); c.strokeStyle = i % 3 ? shade(f.col, 1.18) : lo; c.lineWidth = 1.3; c.stroke(); } if (tall && v) for (let i = 0; i < 4; i++) { const [x, y] = f.at(0.12 + r() * 0.76, 4 + r() * 24); if (v === 1) { E(c, x, y, 2, 1.8, '#d8c8d8', null); E(c, x, y, 0.8, 0.7, '#d8a83a', null); } else E(c, x, y, 1.4, 1.4, '#a83a3a', INK, 0.6); }
        } else if (kind === 'drystone') { // field stones, no mortar, good neighbours
          for (let y = 0; y < h; y += 7.6) { let u = -r() * 0.14; while (u < 1) { const w = 0.2 + r() * 0.16; const q = [...f.at(u + 0.02, y + 1.6), ...f.at(u + 0.05, y + 0.4), ...f.at(u + w - 0.05, y + 0.4), ...f.at(u + w - 0.01, y + 2), ...f.at(u + w - 0.02, y + 6), ...f.at(u + w - 0.06, y + 7.2), ...f.at(u + 0.04, y + 7.2), ...f.at(u + 0.01, y + 5.6)]; P(c, q, shade(f.col, 0.9 + r() * 0.26), shade(f.col, 0.5), 1); u += w; } } if (tall && v === 1) { const [x, y] = f.at(0.5, 15); for (const [a, b] of [[-4, 0], [0, 2], [4, -1]]) line(c, [x + a, y + b, x + a - 1, y + b - 4], '#5a7a4a', 1.3); }
        } else if (kind === 'castle') { // big cut blocks
          for (let y = 0, row = 0; y < h; y += 12.6, row++) for (let j = -1; j < 2; j++) { const u = j * 0.66 + (row % 2 ? 0.33 : 0), q = quad(f, u + 0.012, y + 0.6, u + 0.648, y + 12); P(c, q, shade(f.col, 0.94 + r() * 0.12), null); seg(f, [[u + 0.012, y + 12], [u + 0.012, y + 0.8], [u + 0.648, y + 0.8]], hi, 0.9); seg(f, [[u + 0.648, y + 0.8], [u + 0.648, y + 12], [u + 0.012, y + 12]], shade(f.col, 0.56), 1.1); }
          if (tall && v === 1) { const w = grim('#4a3a8a', 0.95, side ? 0.72 : 0.9); P(c, [...f.at(0.26, 4), ...f.at(0.74, 4), ...f.at(0.74, 29), ...f.at(0.62, 25), ...f.at(0.5, 31), ...f.at(0.4, 26), ...f.at(0.26, 28)], w, INK, 1.2); seg(f, [[0.2, 4], [0.8, 4]], '#a8925a', 1.8); P(c, [...f.at(0.4, 12), ...f.at(0.5, 8.4), ...f.at(0.6, 12), ...f.at(0.57, 20), ...f.at(0.43, 20)], null, '#d0b060', 1.2); const [x, y] = f.at(0.5, 15.4); E(c, x, y, 1.3, 2.2, '#d0b060', null); }
          if (tall && v === 2) { P(c, quad(f, 0.42, 8, 0.58, 27), '#07060f', INK, 1.3); P(c, quad(f, 0.34, 15, 0.66, 18.6), '#07060f', null); seg(f, [[0.38, 27.6], [0.62, 27.6]], hi, 1.6); }
        } else { // brick, some of it already on the floor
          for (let y = 0, row = 0; y < h; y += 6.4, row++) for (let j = -1; j < 4; j++) { const u = j * 0.29 + (row % 2 ? 0.145 : 0); if (tall && v === 1 && ((row === 2 && j === 1) || (row === 3 && j === 1) || (row === 3 && j === 2))) { P(c, quad(f, u, y, u + 0.29, y + 6.4), '#0d0a0a', null); continue; } P(c, quad(f, u + 0.014, y + 0.6, u + 0.276, y + 5.8), shade(f.col, 0.88 + r() * 0.24), null); seg(f, [[u + 0.02, y + 0.9], [u + 0.27, y + 0.9]], hi, 0.7); }
          if (tall && v === 1) { const [x, y] = f.at(0.5, 22); E(c, x - 1.6, y, 0.9, 0.9, '#ff5a3a', null); E(c, x + 1.8, y - 0.4, 0.9, 0.9, '#ff5a3a', null); } if (tall && v === 2) { const [x, y] = f.at(0.5, 14); line(c, [x - 7, y - 2, x + 7, y - 2], '#4a4c56', 1.4); for (const a of [-4, 4]) { for (let i = 0; i < 4; i++) E(c, x + a, y + i * 3.4, 1.2, 1.7, null, '#7d808c', 1); } E(c, x - 4, y + 15, 2.8, 2.4, null, '#7d808c', 1.6); } if (tall && !v) for (const u of [0.2, 0.7]) seg(f, [[u, h], [u + 0.04, h - 5], [u + 0.1, h - 2]], '#4a5a34', 1.6);
        }
        if (tall) { const [x0, y0] = f.at(0, 0), [, y1] = f.at(0, h), g = c.createLinearGradient(x0, y0, x0, y1 + 8); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.34)'); c.fillStyle = g; c.fillRect(0, 0, 66, 34 + h); }
      });
      if (!soft) P(c, all, null, INK, 1.4);
    });
    // the top
    P(c, TOP, wt, edge, soft ? 1 : 1.4); inside(c, TOP, () => {
      if (kind === 'hedge') for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(6 + r() * 54, 5 + r() * 26, 3.2, 3.4, 5.8); c.strokeStyle = i % 3 ? shade(wt, 1.2) : shade(wt, 0.72); c.lineWidth = 1.4; c.stroke(); }
      else if (kind === 'grotto' || kind === 'mines') { for (let i = 0; i < 6; i++) E(c, 8 + r() * 50, 6 + r() * 22, 5 + r() * 7, 2.4 + r() * 2.4, i % 2 ? shade(wt, 0.86) : shade(wt, 1.12), null); if (kind === 'grotto') for (let i = 0; i < 6; i++) { const x = 12 + r() * 42, y = 9 + r() * 16; line(c, [x, y, x - 1, y - 3], '#5c8a5a', 1.2); } else if (v === 1) P(c, [30, 18, 33, 8, 36.6, 18], '#7ab0f0', INK, 1); }
      else if (kind === 'drystone') for (const [x, y, w, q] of [[20, 16, 12, 5.4], [40, 12, 12, 5], [35, 24, 13, 5.4], [52, 18, 9, 4], [30, 6, 8, 3.4]]) P(c, [x - w, y, x - w * 0.5, y - q, x + w * 0.6, y - q, x + w, y + 0.6, x + w * 0.4, y + q, x - w * 0.6, y + q * 0.9], shade(wt, 0.94 + r() * 0.2), shade(wt, 0.6), 1);
      else if (kind === 'library') { for (const u of [0.33, 0.66]) line(c, [33 - 33 * u, 17 * u, 66 - 33 * u, 17 + 17 * u], shade(wt, 0.72), 1); }
      else line(c, [33, 4, 58, 17, 33, 30, 8, 17, 33, 4], shade(wt, 1.18), 1.2);
    });
    if (!soft) P(c, TOP, null, INK, 1.4);
    return k;
  }

  /** free: only what grows, without the ground and the shadow under it. */
  function makeTiles(pal, nature, free) {
    if (nature) {
      const g1 = grim(pal.f1, 0.85, 0.82), g2 = grim(pal.f2, 0.85, 0.82), ground = shade(g1, 0.8);
      // at: [x, y, size] of everything that stands on the tile, from back to front; one small thing gets no ground of its own, because you can walk over it
      const Z = 3, big = (w, h) => { const k = cv(w * Z, h * Z); k.z = Z; k.getContext('2d').scale(Z, Z); return k; }; let nth = 0;
      const nat = (h, at, bare) => { const k = big(66, 34 + h), c = k.getContext('2d'); if (!bare && !free) P(c, [33, h, 66, h + 17, 33, h + 34, 0, h + 17], ground, ground, 1); c.translate(33, h + 17); for (const [x, y, s] of at) { c.save(); c.translate(x, y); plant(c, nature, s, free, nth++); c.restore(); } return k; };
      const tint = (k, col) => { const q = cv(k.width, k.height), c = q.getContext('2d'); q.z = k.z; c.drawImage(k, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, k.width, nature === 'tree' ? (WH - 4) * k.z : k.height); return q; };
      // nobody planted these: the same thing in several shapes and shades. The last one is the odd one out and stays rare
      const lone = (kind, list) => { const k = big(66, 34 + WH), c = k.getContext('2d'); c.translate(33, WH + 17); for (const [x, y, s] of list) { c.save(); c.translate(x, y); plant(c, kind, s, true, nth++); c.restore(); } return k; }, one = lone(nature, [[0, 0, 1]]), two = lone(nature, [[0, 0, 1]]);
      const pair = lone(nature, nature === 'tree' ? [[-13, -3, 0.62], [13, -1, 0.7], [0, 5, 0.86]] : [[-11, -5, 0.6], [12, -2, 0.72], [-3, 5, 0.84]]), hue = { tree: ['rgba(20,40,60,0.26)', 'rgba(186,108,30,0.3)', 'rgba(150,170,60,0.22)'], shroom: ['rgba(30,50,130,0.34)', 'rgba(220,70,60,0.3)', 'rgba(60,170,150,0.26)'], rock: ['rgba(30,30,70,0.26)', 'rgba(150,100,70,0.22)', 'rgba(200,210,230,0.14)'], pillar: ['rgba(20,40,50,0.3)', 'rgba(70,120,80,0.24)', 'rgba(210,215,230,0.14)'], pine: ['rgba(20,30,60,0.26)', 'rgba(90,110,70,0.2)', 'rgba(235,245,255,0.2)'] }[nature];
      const many = [one, tint(two, hue[0]), tint(one, hue[1]), tint(two, hue[2]), pair, tint(pair, hue[0]), nature === 'tree' || nature === 'pine' ? lone('dead', [[0, 0, 1]]) : lone(nature, [[-14, 2, 0.5], [4, -4, 0.66], [13, 5, 0.42]])], ground2 = free ? null : nat(WH, []);
      const skirt = [[-17, 1, 0.34], [17, 1, 0.32]], front = [[-8, 8, 0.36], [9, 9, 0.3]], wall = nat(WH, [[0, 0, 1]]);
      return { floor: softFloor(nature, g1, g2), wall, many, ground: ground2, walls: [wall], big: nat(WH, [...skirt, [0, 0, 1], ...front]), low: nat(LOW, [[1, -6, 0.42], [-16, 0, 0.44], [16, 0, 0.4], [-7, 6, 0.46], [9, 7, 0.38]]), sprout: nat(LOW, [[0, 0, 0.5]], true) };
    }
    const wt = grim(pal.wt, 0.5, 0.6), wl = grim(pal.wl, 0.5, 0.55), wr = grim(pal.wr, 0.5, 0.5), kind = pal.kind || 'cellar', walls = [0, 1, 2].map((v) => block(kind, WH, wt, wl, wr, v));
    return { floor: kind === 'hedge' ? softFloor('tree', grim(pal.f1, 0.62, 0.66), grim(pal.f2, 0.62, 0.64)) : hardFloor(kind, grim(pal.f1), grim(pal.f2, 0.55, 0.56), grim(pal.deco, 0.6, 0.5)), wall: walls[0], walls, low: block(kind, LOW, wt, wl, wr) };
  }

  // ---------------------------------------------------------------- houses and other solid things
  const ROOF = ['#5a302c', '#2f3a56', '#57452a', '#43324f', '#2a4643'], SIDE = [['#7a6e5c', '#5f5648'], ['#6a6a72', '#51515a'], ['#6a543e', '#54432f']];
  const built = new Map();
  /** A house has several hundred shingles, so each kind is painted once and then only copied. The smoke is always fresh. */
  function house(c, v, lit, t) {
    const key = (v % 30) * 2 + (lit ? 1 : 0); let k = built.get(key);
    if (!k) { k = cv(480, 540); const q = k.getContext('2d'); q.scale(3, 3); q.translate(80, 132); paintHouse(q, v, lit); built.set(key, k); }
    c.drawImage(k, -80, -132, 160, 180);
    if (lit) for (let i = 0; i < 3; i++) { const q = (t * 0.16 + i / 3 + v * 0.13) % 1, s = v % 2 ? -1 : 1; E(c, s * (-18 + Math.sin(t * 0.7 + i * 2 + v) * 4 + q * 9), -129 - q * 30, 3 + q * 5, 2.6 + q * 4, `rgba(190,190,205,${0.26 * (1 - q)})`, null); }
  }
  /** A gabled house on two by two tiles. v decides roof, walls, and which way the ridge runs. */
  function paintHouse(c, v, lit) {
    const flip = v % 2, mat = v % 3, roof = ROOF[v % 5], [li, da] = SIDE[mat], long = flip ? da : li, front = flip ? li : da, slope = flip ? shade(roof, 0.8) : roof, beam = '#33261d', on = (x, y) => [x, 32 + x * 0.5 + y], gab = (x, y) => [x, 32 - x * 0.5 + y];
    c.save(); if (flip) c.scale(-1, 1);
    const LW = [-64, 0, 0, 32, 0, -18, -64, -50], GW = [0, 32, 64, 0, 64, -50, 32, -78, 0, -18];
    P(c, LW, long); P(c, GW, front);
    for (const [pts, at, x0, x1, col] of [[LW, on, -64, 0, long], [GW, gab, 0, 64, front]]) inside(c, pts, () => {
      if (mat === 1) for (let y = 0; y < 90; y += 9) for (let x = x0 - (y % 2 ? 7 : 0); x < x1; x += 14) P(c, [...at(x + 0.7, -y - 0.7), ...at(x + 13.3, -y - 0.7), ...at(x + 13.3, -y - 8.3), ...at(x + 0.7, -y - 8.3)], shade(col, 0.9 + ((x * 7 + y * 3 + 900) % 5) * 0.06), shade(col, 0.66), 0.8);
      else if (mat === 2) for (let y = 5; y < 90; y += 5.6) line(c, [...at(x0, -y), ...at(x1, -y)], shade(col, 0.7), 1);
      else { for (let i = 0; i < 6; i++) { const [x, y] = at(x0 + 8 + ((i * 23) % 50), -10 - ((i * 17) % 34)); E(c, x, y, 5, 1.6, shade(col, 0.93), null); } for (const y of [-25, -49.4]) line(c, [...at(x0, y), ...at(x1, y)], beam, 3); for (const x of [x0 + 1.6, x0 + 21, x0 + 43, x1 - 1.6]) line(c, [...at(x, 0), ...at(x, -50)], beam, 2.8); line(c, [...at(x0 + 2, -2), ...at(x0 + 20, -24)], beam, 2.4); if (at === gab) { line(c, [...at(32, -50), 32, -78], beam, 2.8); line(c, [...at(16, -50), ...at(32, -63)], beam, 2.2); line(c, [...at(48, -50), ...at(32, -63)], beam, 2.2); } }
      P(c, [...at(x0, 1), ...at(x1, 1), ...at(x1, -6), ...at(x0, -6)], '#4c4b52', INK, 1); for (let x = x0 + 6; x < x1; x += 11) line(c, [...at(x, 0), ...at(x, -6)], '#37363d', 1);
    });
    P(c, LW, null, INK, 2); P(c, GW, null, INK, 2);
    // door with a step, a small round window up in the gable
    P(c, [...gab(18, 1), ...gab(38, 1), ...gab(40, 5), ...gab(20, 5)], '#6a6870', INK, 1.2); P(c, [...gab(20, 0), ...gab(20, -23), 28, 32 - 14 - 28, ...gab(36, -23), ...gab(36, 0)], '#2a1c14', INK, 1.6); P(c, [...gab(22, -1), ...gab(22, -22), 28, 32 - 14 - 25.4, ...gab(34, -22), ...gab(34, -1)], '#5a3e2a', null); for (const x of [26, 30]) line(c, [...gab(x, -1), ...gab(x, -24)], '#3c281a', 1); E(c, ...gab(32, -11), 1.2, 1.3, '#d0a850', INK, 0.7);
    c.save(); c.transform(1, -0.5, 0, 1, 32, -40); E(c, 0, 0, 6, 6.4, '#3a2a20', INK, 1.3); E(c, 0, 0, 4.4, 4.8, lit ? '#ffc15a' : '#0c0a10', null); line(c, [0, -4.8, 0, 4.8], '#3a2a20', 1.2); line(c, [-4.4, 0, 4.4, 0], '#3a2a20', 1.2); c.restore(); // it lies in the wall like the others if (lit) glow(c, 32, -40, 12, '#ffb040', 0.35);
    houseWindow(c, -44, -24, 0.5, lit); houseWindow(c, 45, 57, -0.5, lit);
    if (v % 5 !== 1) { P(c, [-47, -15, -21, -2, -21, 3, -47, -10], '#5a4030', INK, 1.1); for (let i = 0; i < 5; i++) E(c, -44.6 + i * 5.4, -16 + i * 2.7, 2.7, 2.3, ['#c04a5a', '#d8b04a', '#c878a8'][(i + v) % 3], INK, 0.7); }
    // chimney behind the ridge, roof in courses, bargeboards on the gable
    P(c, [-24, -98, -24, -122, -12, -122, -12, -92], '#5c5a64', INK, 1.7); P(c, [-18, -95, -18, -122, -12, -122, -12, -92], '#454450', null); P(c, [-26, -122, -10, -122, -10, -126, -26, -126], '#6a6874', INK, 1.4);
    const BB = [-73, -45.5], FB = [1, -8.5], RF = [38, -75], RB = [-37, -112], mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], RO = [...BB, ...FB, ...RF, ...RB]; P(c, RO, slope, INK, 2);
    inside(c, RO, () => { for (let i = 0; i < 8; i++) { const a = mix(FB, RF, i / 8), b = mix(BB, RB, i / 8), a1 = mix(FB, RF, (i + 1) / 8), b1 = mix(BB, RB, (i + 1) / 8); P(c, [...b, ...a, ...a1, ...b1], shade(slope, 0.94 + (i % 3) * 0.07), null); for (let j = 0; j < 9; j++) { const q = (j + (i % 2 ? 0.5 : 0)) / 9; line(c, [...mix(b, a, q), ...mix(b1, a1, q)], shade(slope, 0.72), 0.9); if ((i * 5 + j * 3 + v) % 11 === 0) P(c, [...mix(b, a, q), ...mix(b, a, q + 0.11), ...mix(b1, a1, q + 0.11), ...mix(b1, a1, q)], shade(slope, 0.78), null); } line(c, [...b, ...a], shade(slope, 0.55), 1.4); } }); P(c, RO, null, INK, 2);
    P(c, [...FB, ...RF, 36, -68, 5, -10], '#4a3626', INK, 1.5); P(c, [...RF, 73, -45, 69, -41, 35.4, -67], '#5c4532', INK, 1.5); line(c, [...RB, ...RF], INK, 4.6); line(c, [...RB, ...RF], shade(slope, 1.25), 2.2);
    c.restore();
  }
  // The same kind of house for the painted scenes, seen from the street: nobody looks down on it there. The ground is at 0.
  const sizeOf = (v) => ({ w: 45 + (v % 4) * 5, h: v % 4 === 2 ? 74 : 47, gable: v % 2 === 1 }), fronts = new Map();
  function houseFront(c, v, lit, t) {
    const key = (v % 60) * 2 + (lit ? 1 : 0), { w, h, gable } = sizeOf(v), out = v % 3 ? 1 : -1; let k = fronts.get(key);
    if (!k) { k = cv(480, 540); const q = k.getContext('2d'); q.scale(3, 3); q.translate(80, 170); paintFront(q, v, lit); fronts.set(key, k); }
    c.drawImage(k, -80, -170, 160, 180); if (!lit) return;
    for (let i = 0; i < 3; i++) { const q = (t * 0.14 + i / 3 + v * 0.13) % 1; E(c, out * w * 0.5 + Math.sin(t * 0.7 + i * 2 + v) * 4 + q * 12, -h - 66 - q * 30, 3 + q * 6, 2.6 + q * 5, `rgba(190,190,205,${0.24 * (1 - q)})`, null); }
    for (const x of [-0.56, 0.56]) glow(c, x * w, gable || h < 60 ? -27 : -28, 24 + Math.sin(t * 2.3 + v) * 2, '#ffb040', 0.3);
  }
  function paintFront(c, v, lit) {
    const { w, h, gable } = sizeOf(v), mat = v % 3, roof = ROOF[v % 5], col = SIDE[mat][0], beam = '#33261d', top = h + (gable ? 50 : 44), out = v % 3 ? 1 : -1, box = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];
    const wall = gable ? [-w, 0, -w, -h, 0, -top, w, -h, w, 0] : box(-w, -h, w, 0);
    // chimney first, it stands behind the ridge
    P(c, box(out * w * 0.5 - 6, -h - 60, out * w * 0.5 + 6, -h - 8), '#5c5a64', INK, 1.7); for (let y = 0; y < 4; y++) line(c, [out * w * 0.5 - 6, -h - 20 - y * 9, out * w * 0.5 + 6, -h - 20 - y * 9], '#454450', 1); P(c, box(out * w * 0.5 - 8, -h - 65, out * w * 0.5 + 8, -h - 60), '#6a6874', INK, 1.4);
    P(c, wall, col); inside(c, wall, () => {
      if (mat === 1) for (let y = 0; y < top; y += 9) for (let x = -w - (y % 2 ? 7 : 0); x < w; x += 14) P(c, box(x + 0.7, -y - 8.3, x + 13.3, -y - 0.7), shade(col, 0.9 + ((x * 7 + y * 3 + 900) % 5) * 0.06), shade(col, 0.66), 0.8);
      else if (mat === 2) for (let y = 5; y < top; y += 5.6) line(c, [-w, -y, w, -y], shade(col, 0.7), 1);
      else { for (let i = 0; i < 9; i++) E(c, -w + ((i * 37) % (w * 2)), -12 - ((i * 23) % (h - 14)), 6, 1.6, shade(col, 0.93), null); for (let y = 0; y <= h; y += h > 60 ? 37 : 23.5) if (y) line(c, [-w, -y, w, -y], beam, 3); for (const x of [-w + 1.6, -w * 0.33, w * 0.33, w - 1.6]) line(c, [x, 0, x, -h], beam, 2.8); line(c, [-w + 2, -2, -w * 0.72, -9], beam, 2.4); line(c, [w - 2, -2, w * 0.72, -9], beam, 2.4); if (gable) { line(c, [0, -h, 0, -top], beam, 2.8); line(c, [-w * 0.5, -h, 0, -h - 26], beam, 2.2); line(c, [w * 0.5, -h, 0, -h - 26], beam, 2.2); } }
      P(c, box(-w, -6, w, 1), '#4c4b52', INK, 1); for (let x = -w + 6; x < w; x += 11) line(c, [x, 0, x, -6], '#37363d', 1);
      const g = c.createLinearGradient(0, -h - 2, 0, -h + 16); g.addColorStop(0, 'rgba(8,5,14,0.6)'); g.addColorStop(1, 'rgba(8,5,14,0)'); if (!gable) { c.fillStyle = g; c.fillRect(-w, -h - 2, w * 2, 18); } // the eaves throw a shadow
    }); P(c, wall, null, INK, 2);
    const pane = (x, y, a, b) => { P(c, box(x - a - 2, y - b - 2, x + a + 2, y + b + 2), '#3a2a20', INK, 1.4); P(c, box(x - a, y - b, x + a, y + b), lit ? '#ffb84a' : '#0c0a10', null); if (lit) P(c, box(x - a, y, x + a, y + b), '#ffd079', null); line(c, [x, y - b, x, y + b], '#3a2a20', 1.6); line(c, [x - a, y - 1, x + a, y - 1], '#3a2a20', 1.6); };
    const shut = ['#4a5a3a', '#6a3a30', '#3a4a62'][(v >> 1) % 3]; for (const s of [-1, 1]) for (const y of h > 60 ? [-27, -57] : [-27]) { const x = s * w * 0.56; for (const q of [-1, 1]) P(c, box(x + q * 10.4 - 3, y - 8.5, x + q * 10.4 + 3, y + 8.5), shut, INK, 1.1); pane(x, y, 5.6, 6.6); if (y === -27) { P(c, box(x - 9, y + 9, x + 9, y + 13), '#5a4030', INK, 1.1); if (v % 5 !== 1) for (let i = 0; i < 4; i++) E(c, x - 6.6 + i * 4.4, y + 8, 2.5, 2.2, ['#c04a5a', '#d8b04a', '#c878a8'][(i + v) % 3], INK, 0.7); } }
    // door with a step and a round top
    P(c, box(-12, -2.5, 12, 2), '#6a6870', INK, 1.2); P(c, [-9, -2, -9, -25, -5, -31, 5, -31, 9, -25, 9, -2], '#2a1c14', INK, 1.6); P(c, [-7, -2, -7, -24, -4, -29, 4, -29, 7, -24, 7, -2], '#5a3e2a', null); for (const x of [-3, 2]) line(c, [x, -2, x, -29], '#3c281a', 1); E(c, 4.4, -14, 1.2, 1.3, '#d0a850', INK, 0.7);
    if (gable) { // the roof is only seen edge on: two long boards with the tiles above them
      for (const s of [-1, 1]) { const a = [s * (w + 9), -h + 8], b = [0, -top - 1], a1 = [s * (w + 11), -h - 1], b1 = [0, -top - 12]; P(c, [...a, ...b, ...b1, ...a1], s < 0 ? roof : shade(roof, 0.8), INK, 1.8); for (let i = 1; i < 11; i++) { const q = i / 11; line(c, [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a1[0] + (b1[0] - a1[0]) * q, a1[1] + (b1[1] - a1[1]) * q], shade(roof, 0.55), 1.1); } line(c, [...a, ...b], '#5c4532', 3); }
      if (mat) { E(c, 0, -h - 15, 6, 6.6, '#3a2a20', INK, 1.3); E(c, 0, -h - 15, 4.2, 4.8, lit ? '#ffc15a' : '#0c0a10', null); line(c, [0, -h - 20, 0, -h - 10], '#3a2a20', 1.2); line(c, [-4.4, -h - 15, 4.4, -h - 15], '#3a2a20', 1.2); }
    } else {
      const RO = [-w - 9, -h + 5, w + 9, -h + 5, w - 5, -top, -w + 5, -top], rows = 7, L = (q) => -w - 9 + 14 * q, Y = (q) => -h + 5 + (h - top - 5) * q; P(c, RO, roof, INK, 2);
      inside(c, RO, () => { for (let i = 0; i < rows; i++) { const y0 = Y(i / rows), y1 = Y((i + 1) / rows); P(c, box(-w - 9, y1, w + 9, y0), shade(roof, 0.8 + i * 0.045), null); for (let x = L(i / rows) - (i % 2 ? 5 : 0), j = 0; x < w + 9; x += 10, j++) { line(c, [x, y0, x, y1], shade(roof, 0.62), 0.9); if ((i * 5 + j * 3 + v) % 11 === 0) P(c, box(x, y1, x + 10, y0), shade(roof, 0.68), null); } line(c, [-w - 9, y0, w + 9, y0], shade(roof, 0.48), 1.4); } }); P(c, RO, null, INK, 2); line(c, [-w + 4, -top, w - 4, -top], INK, 5); line(c, [-w + 4, -top, w - 4, -top], shade(roof, 1.25), 2.4); line(c, [-w - 9, -h + 5.5, w + 9, -h + 5.5], '#4a3626', 3);
      if (v % 4 === 0) { const x = -out * w * 0.32, y = -h - 16; P(c, [x - 11, y + 12, x - 11, y - 5, x, y - 16, x + 11, y - 5, x + 11, y + 12], col, INK, 1.6); pane(x, y + 1, 4.6, 5.4); P(c, [x - 14, y - 2, x, y - 16, x, y - 21, x - 16, y - 5], shade(roof, 1.1), INK, 1.5); P(c, [x + 14, y - 2, x, y - 16, x, y - 21, x + 16, y - 5], shade(roof, 0.85), INK, 1.5); }
    }
  }
  /** Small and middling things. t is the time, used: open, spent or empty. */
  const thing = {
    tree(c) { shadow(c, 14); plant(c, 'tree', 1.06); }, rock(c) { shadow(c, 16); plant(c, 'rock', 1.001); },
    chest(c, open) {
      shadow(c, 16); const W1 = '#5c4028', W2 = '#46301e', I = '#7d828f';
      if (open) { c.beginPath(); c.moveTo(-14, -16); c.quadraticCurveTo(-14, -30, 0, -30); c.quadraticCurveTo(14, -30, 14, -16); c.closePath(); c.fillStyle = '#2a1c12'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); for (const x of [-9, 9]) line(c, [x, -16, x * 0.94, -27.6], shade(I, 0.7), 3); }
      RR(c, -14, -16, 28, 16, 1.6, W1); for (const y of [-11, -6]) line(c, [-13, y, 13, y], W2, 1.1); P(c, [-13, -3, 13, -3, 13, -1, -13, -1], W2, null); for (const x of [-10.5, 7]) { RR(c, x, -16, 3.6, 16, 0.6, I, INK, 1.1); for (const y of [-13, -3]) E(c, x + 1.8, y, 0.7, 0.7, '#c8ccd6', null); }
      if (open) { E(c, 0, -16, 12.4, 2.8, '#120b08', INK, 1.2); glow(c, 0, -17, 17, '#ffd84d', 0.35); }
      else { form(c, () => { c.moveTo(-14.6, -15); c.quadraticCurveTo(-15, -28, 0, -28); c.quadraticCurveTo(15, -28, 14.6, -15); }, shade(W1, 1.12), () => { line(c, [-15, -20, 15, -20], W2, 1.1); E(c, -4, -25.6, 7, 1.4, shade(W1, 1.4), null); for (const x of [-10.5, 7]) { P(c, [x, -14, x + 0.4, -29, x + 3.4, -29, x + 3.6, -14], I, INK, 1.1); } }); RR(c, -3, -19, 6, 7.4, 1.4, '#d0a850', INK, 1.3); E(c, 0, -16.2, 1, 1, INK, null); line(c, [0, -16, 0, -13.6], INK, 1.1); }
    },
    // steps going down into the dark
    stairs(c, t) {
      const D = [0, -16, 32, 0, 0, 16, -32, 0]; P(c, [0, -19, 38, 0, 0, 19, -38, 0], '#565460', INK, 1.8); for (const q of [0.25, 0.5, 0.75]) { line(c, [-38 + 38 * q, 19 * q, -32 + 32 * q, 16 * q], INK, 1); line(c, [38 * q, 19 - 19 * q, 32 * q, 16 - 16 * q], INK, 1); line(c, [-38 * q, -19 + 19 * q, -32 * q, -16 + 16 * q], INK, 1); line(c, [38 * q, -19 + 19 * q, 32 * q, -16 + 16 * q], INK, 1); }
      P(c, D, '#040308', INK, 1.6); inside(c, D, () => { P(c, [-32, 0, 0, -16, 0, 6, -32, 22], '#1d1b26', null); P(c, [0, -16, 32, 0, 32, 22, 0, 6], '#13111b', null); for (let i = 0; i < 5; i++) { const x = 32 - i * 9, y = 0 - i * 1.4 + 1, a = 1 - i * 0.2; P(c, [x, y - 1, x - 32, y + 15, x - 41, y + 11.4, x - 9, y - 4.6], `rgba(120,122,142,${a})`, 'rgba(4,3,8,0.9)', 1); P(c, [x - 9, y - 4.6, x - 41, y + 11.4, x - 41, y + 17, x - 9, y + 1], `rgba(30,28,42,${a})`, null); } });
      glow(c, -4, 2, 28 + Math.sin(t * 2) * 3, '#8a9aff', 0.24); const y = -30 + Math.sin(t * 4) * 3; P(c, [-6, y - 6, 0, y, 6, y - 6], null, INK, 5, false); P(c, [-6, y - 6, 0, y, 6, y - 6], null, '#cfd6ff', 2.5, false);
    },
    well(c, t) {
      shadow(c, 25); P(c, [-20, -10, -20, -44], null, INK, 6, false); P(c, [20, -10, 20, -44], null, INK, 6, false); P(c, [-20, -10, -20, -44], null, WOOD, 3, false); P(c, [20, -10, 20, -44], null, WOOD, 3, false);
      form(c, () => { c.moveTo(-23, -13); c.lineTo(-22, -3); c.bezierCurveTo(-18, 8, 18, 8, 22, -3); c.lineTo(23, -13); }, '#565864', () => { for (let j = 0; j < 2; j++) for (let i = -4; i < 5; i++) { const x = i * 6.4 + (j ? 3.2 : 0), y = -4 + j * 7 + 3.4 - (x * x) / 95; RR(c, x - 3, y - 6, 5.8, 6, 1.4, i % 2 ? '#646674' : '#4d4f5b', INK, 0.9); } });
      E(c, 0, -13, 24, 11.6, '#787b88'); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; line(c, [Math.cos(a) * 16.6, -13 + Math.sin(a) * 7.8, Math.cos(a) * 23.4, -13 + Math.sin(a) * 11.2], '#4d4f5b', 1); } E(c, 0, -13, 16.6, 7.8, '#05040a', INK, 1.6); E(c, 0, -12, 10 + Math.sin(t * 3) * 2, 4.6 + Math.sin(t * 3), 'rgba(140,90,255,0.55)', null); glow(c, 0, -14, 28, '#8a5aff', 0.4);
      P(c, [-22, -40, 22, -40], null, INK, 5.4, false); P(c, [-22, -40, 22, -40], null, WOOD, 2.6, false); for (let i = 0; i < 4; i++) line(c, [-4 + i * 2.4, -42, -4.6 + i * 2.4, -38], '#c8b48a', 1.4); line(c, [3, -38, 3, -27], '#c8b48a', 1.3); P(c, [-1.6, -27, 7.6, -27, 6.4, -19, -0.4, -19], '#7a5a3c', INK, 1.4); line(c, [-1, -24.4, 7, -24.4], '#4c3a2a', 1.1);
      P(c, [-29, -41, 0, -60, 4, -55, -23, -37], '#4e362c', INK, 1.7); P(c, [0, -60, 29, -41, 24, -37, 0, -53], '#3a2822', INK, 1.7); for (const q of [0.3, 0.6]) line(c, [-29 + 29 * q, -41 - 19 * q, -23 + 26 * q, -37 - 18 * q], '#2c1e18', 1.2);
    },
    stall(c) {
      shadow(c, 24); for (const x of [-20, 20]) { P(c, [x, -2, x, -44], null, INK, 4.4, false); P(c, [x, -2, x, -44], null, WOOD, 2, false); }
      RR(c, -23, -18, 46, 18, 1.6, '#5a4030'); for (const y of [-12, -6]) line(c, [-22, y, 22, y], '#3c2a1e', 1.2); for (const x of [-14, 0, 14]) line(c, [x, -17, x, -1], '#3c2a1e', 1); P(c, [-25, -18, 25, -18, 22, -23, -22, -23], '#7a5a40', INK, 1.6);
      for (const [x, q] of [[-16, '#b0283a'], [-9, '#4a8ad8'], [-2.6, '#b0283a']]) { P(c, [x - 1.4, -30, x + 1.4, -30, x + 1.4, -27, x + 3.6, -24, x + 2.8, -20, x - 2.8, -20, x - 3.6, -24, x - 1.4, -27], q, INK, 1.2); E(c, x - 1, -23, 0.8, 1.3, 'rgba(255,255,255,0.7)', null); } E(c, 8, -24, 5, 4, '#8a8f9c', INK, 1.4); E(c, 8, -25, 2.4, 1.4, '#c8ccd6', null); P(c, [15, -20, 15, -29, 19, -29, 19, -20], '#a88452', INK, 1.2); glow(c, -12, -24, 12, '#ff5a6a', 0.3);
      for (let i = 0; i < 6; i++) { const x = -27 + i * 9; c.beginPath(); c.moveTo(x + 3, -54); c.lineTo(x + 10.4, -54); c.lineTo(x + 9, -42); c.quadraticCurveTo(x + 4.5, -36.6, x, -42); c.closePath(); c.fillStyle = i % 2 ? '#b8ab90' : '#7a2c30'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); } P(c, [-26, -53, 29, -53, 27, -57, -23, -57], '#5a4030', INK, 1.5);
    },
    pond(c, t) {
      c.beginPath(); c.ellipse(0, 0, 33, 16.4, 0, 0, TAU); c.fillStyle = '#4c4636'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); E(c, 0, 0.6, 29, 13.6, '#22455e', null); E(c, 0, 2.6, 24, 10, '#2f6484', null); for (const [x, y, w, k] of [[-6, -3, 9, 1], [8, 4, 7, 1.7], [-10, 6, 5, 1.3]]) E(c, x + Math.sin(t * k) * 2, y, w, 1.3, 'rgba(220,240,255,0.26)', null);
      for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.66; P(c, [Math.cos(a) * 31 - 3.4, Math.sin(a) * 15 + 1.6, Math.cos(a) * 31 - 2, Math.sin(a) * 15 - 2, Math.cos(a) * 31 + 2.4, Math.sin(a) * 15 - 1.8, Math.cos(a) * 31 + 3.6, Math.sin(a) * 15 + 1.8], i % 2 ? '#6a6a72' : '#5a5a62', INK, 1); }
      for (const [x, y, q] of [[-13, -5, 4.4], [-6, -7.6, 3]]) { c.beginPath(); c.ellipse(x, y, q, q * 0.5, 0, 0.5, TAU - 0.1); c.lineTo(x, y); c.closePath(); c.fillStyle = '#4c8a4a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.9; c.stroke(); } E(c, -13.4, -6.4, 1.6, 1.3, '#f0c8dc', INK, 0.7);
      for (const [x, y, h] of [[19, -4, 19], [23, -1, 23], [26, 2, 16]]) { const s = Math.sin(t * 1.2 + x) * 1.4; line(c, [x, y, x + s, y - h], '#4a6a3a', 1.7); P(c, [x, y, x - 3 + s, y - h * 0.6, x + 0.6, y - 2], '#5a7d45', null); RR(c, x + s - 1.3, y - h - 3, 2.8, 6.4, 1.2, '#6a4a2e', INK, 0.8); }
    },
  };
  return { makeTiles, house, houseFront, thing, plant };
}
