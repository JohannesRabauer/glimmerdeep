// Glimmerdeep – the creatures below. Every one is drawn facing right, with the origin at its feet, about forty units tall.
// sprites.js hands over its brushes, so both files paint with the same ink.
export function beasts({ E, P, RR, glow, flame, bolt, shade, rgba, teeth, INK, BONE, WOOD }) {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  /** A curved outline, filled; inside() paints shadows and markings that never leave the body. */
  const body = (c, fn, fill, inside, lw = 2, line = INK) => {
    c.beginPath(); fn(c); c.closePath(); c.fillStyle = fill; c.fill();
    if (inside) { c.save(); c.clip(); inside(c); c.restore(); c.beginPath(); fn(c); c.closePath(); }
    if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  };
  /** A rounded limb along some points. */
  const limb = (c, pts, col, w = 4) => { P(c, pts, null, INK, w + 3, false); P(c, pts, null, col, w, false); };
  const line = (c, pts, col, w = 1.2) => P(c, pts, null, col, w, false);
  const curve = (c, fn, col, w) => { c.beginPath(); fn(c); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  /** Narrow burning eyes, slanting down to the nose. */
  const glare = (c, x, y, gap, col, s = 2) => {
    for (const d of [-1, 1]) { const ex = x + d * gap; P(c, [ex - d * s * 1.3, y + s * 0.7, ex + d * s * 1.4, y - s * 0.7, ex + d * s * 0.7, y + s * 0.8], col, INK, 1); }
    glow(c, x, y, s * 4.2, col, 0.26);
  };
  const claws = (c, x, y, dx, dy, n = 3, col = BONE, gap = 2) => { for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * gap; P(c, [x + q - 0.9, y, x + q + dx, y + dy, x + q + 0.9, y], col, INK, 0.8); } };
  /** A cut crystal: lit on the left, dark on the right. */
  const gem = (c, x, y, w, h, rot, col, lw = 1.6) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    P(c, [0, -h, w, -h * 0.55, w * 0.8, 0, -w * 0.8, 0, -w, -h * 0.55], col, INK, lw);
    P(c, [0, -h + 1, -w + 1, -h * 0.54, -w * 0.2, -h * 0.42], shade(col, 1.55), null); P(c, [-w + 1, -h * 0.54, -w * 0.2, -h * 0.42, -w * 0.25, -0.8, -w * 0.75, -0.8], shade(col, 1.22), null);
    P(c, [w - 0.8, -h * 0.54, -w * 0.2, -h * 0.42, -w * 0.25, -0.8, w * 0.72, -0.8], shade(col, 0.68), null); c.restore();
  };
  /** A mushroom: gills underneath, spots on top. */
  const cap = (c, x, y, r, col, rot = 0, spot = shade(col, 1.6)) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    E(c, 0, 0, r * 0.97, r * 0.3, shade(col, 0.42), INK, Math.min(2, r * 0.2)); for (let i = -3; i < 4; i++) line(c, [i * r * 0.1, -r * 0.05, i * r * 0.27, r * 0.24], shade(col, 0.8), Math.min(1, r * 0.09));
    body(c, (k) => { k.moveTo(-r, 0.5); k.bezierCurveTo(-r * 1.05, -r * 0.62, -r * 0.5, -r * 0.92, 0, -r * 0.92); k.bezierCurveTo(r * 0.5, -r * 0.92, r * 1.05, -r * 0.62, r, 0.5); k.quadraticCurveTo(0, -r * 0.26, -r, 0.5); }, col, (k) => {
      E(k, r * 0.55, r * 0.1, r * 0.75, r * 0.75, shade(col, 0.74), null); E(k, -r * 0.45, -r * 0.52, r * 0.23, r * 0.17, spot, null); E(k, r * 0.2, -r * 0.66, r * 0.15, r * 0.1, spot, null); E(k, r * 0.6, -r * 0.34, r * 0.13, r * 0.12, spot, null); E(k, -r * 0.04, -r * 0.36, r * 0.11, r * 0.09, spot, null);
    }, Math.min(2, r * 0.22)); c.restore();
  };
  const paw = (c, x, y, col, r = 3.4) => { E(c, x, y - 1.6, r, 2.3, col, INK, 1.6); };

  const S = {
    // ---------------------------------------------------------------- first depth
    // ember wisp: a coal with a face, trailing ash
    puff(c, col, t) {
      const b = sin(t * 4) * 1.4; for (let i = 0; i < 4; i++) { const k = (t * 0.9 + i / 4) % 1; E(c, -4 - k * 13 + sin(i * 3 + t * 3) * 2, -13 + b - k * 9, 3.4 * (1 - k) + 0.6, 3 * (1 - k) + 0.6, rgba(shade(col, 0.45), 0.8 * (1 - k)), null); }
      const f = sin(t * 13) * 1.6; glow(c, 0, -14 + b, 19, '#ff7a2a', 0.5);
      body(c, (k) => { k.moveTo(-9, -12 + b); k.quadraticCurveTo(-13, -19 + b, -8 + f, -27 + b); k.quadraticCurveTo(-6, -21 + b, -3, -23 + b); k.quadraticCurveTo(-2, -30 + b, 3 - f, -34 + b); k.quadraticCurveTo(3, -26 + b, 7, -24 + b); k.quadraticCurveTo(12, -18 + b, 9, -11 + b); k.quadraticCurveTo(0, -4 + b, -9, -12 + b); }, '#c8441a', (k) => { E(k, 0, -13 + b, 7.5, 8, '#ff9a3a', null); E(k, 0, -11 + b, 5, 5, '#ffd87a', null); }, 1.6);
      body(c, (k) => { k.moveTo(-9.4, -13 + b); k.lineTo(-6, -8.6 + b); k.lineTo(-2, -11 + b); k.lineTo(2, -8.4 + b); k.lineTo(6, -11 + b); k.lineTo(9.6, -13 + b); k.quadraticCurveTo(9, -3 + b, 0, -2.6 + b); k.quadraticCurveTo(-9, -3 + b, -9.4, -13 + b); }, shade(col, 0.3), (k) => { line(k, [-4, -8 + b, -2, -4 + b], '#ff7a2a', 1.1); line(k, [4, -8 + b, 5, -5 + b, 3, -3 + b], '#ff7a2a', 1.1); }, 1.6);
      for (const d of [-1, 1]) P(c, [1 + d * 1.4, -13.4 + b, 1 + d * 5, -17 + b, 1 + d * 4.6, -12.6 + b], '#2a0c06', null);
    },
    rat(c, col, t) {
      const d = shade(col, 0.55), w = sin(t * 9) * 1.6, pink = '#96605a';
      curve(c, (k) => { k.moveTo(-12, -6); k.bezierCurveTo(-18, -3, -21, -12 + sin(t * 6) * 3, -30, -6 + sin(t * 6) * 2); }, pink, 1.9);
      paw(c, -7 - w, 0, pink); paw(c, 5 + w, 0, pink, 3);
      for (let i = 0; i < 5; i++) P(c, [-14 + i * 4.4, -13 - sin((i + 0.6) * 0.62) * 6, -16 + i * 4.4, -18.5 - sin((i + 0.6) * 0.62) * 7, -10 + i * 4.4, -14 - sin((i + 0.8) * 0.62) * 6], shade(d, 0.62), INK, 1.2);
      body(c, (k) => { k.moveTo(-15, -4); k.bezierCurveTo(-19, -15, -9, -22, 1, -20); k.bezierCurveTo(9, -18, 13, -12, 10, -3); k.quadraticCurveTo(-3, 0, -15, -4); }, d, (k) => { E(k, -3, 0, 16, 7, shade(d, 0.66), null); E(k, -7, -15, 4, 2.4, shade(col, 0.82), null); for (let i = 0; i < 3; i++) line(k, [-10 + i * 5, -9, -12 + i * 5, -5], shade(d, 0.5), 1.1); });
      E(c, 5.4, -24.6, 4.2, 5, d, INK, 1.8); E(c, 5.6, -24, 2.1, 2.9, pink, null);
      body(c, (k) => { k.moveTo(2, -12); k.bezierCurveTo(1, -23, 10, -26, 16, -21); k.quadraticCurveTo(23, -18, 27.5, -13.4); k.quadraticCurveTo(27, -9.4, 20, -9.2); k.quadraticCurveTo(8, -4.6, 2, -12); }, shade(d, 1.12), (k) => { E(k, 16, -7, 13, 4.6, shade(d, 0.72), null); });
      E(c, 14.4, -25, 3.8, 4.6, shade(d, 1.05), INK, 1.8); E(c, 14.6, -24.4, 1.9, 2.6, pink, null);
      P(c, [19.4, -9.6, 20.2, -4.4, 21.6, -9.4], BONE, INK, 0.9); P(c, [22, -9.6, 22.9, -5, 24, -9.8], BONE, INK, 0.9); E(c, 27, -13.2, 1.9, 1.7, pink, INK, 1.1);
      for (const k of [-1, 0, 1]) line(c, [20, -11.6, 14.5, -11 + k * 2.6 + 1], 'rgba(230,220,210,0.45)', 0.7);
      P(c, [10.6, -18.6, 15.8, -16.4, 11.4, -15.6], '#ff4a2a', INK, 1); P(c, [18, -16.4, 21.6, -17, 19.4, -14.6], '#ff4a2a', INK, 1); glow(c, 15, -16.6, 8, '#ff3a2a', 0.26);
    },
    bat(c, col, t) {
      const w = sin(t * 18) * 9, d = shade(col, 0.5), sk = shade(col, 0.34);
      for (const s of [-1, 1]) {
        body(c, (k) => { k.moveTo(s * 3, -25); k.quadraticCurveTo(s * 9, -33 - w * 0.7, s * 16, -35 - w); k.quadraticCurveTo(s * 25, -33 - w, s * 31, -24 - w * 0.7); k.quadraticCurveTo(s * 25, -26 - w * 0.5, s * 23, -16 - w * 0.4); k.quadraticCurveTo(s * 18, -21 - w * 0.3, s * 14, -12 - w * 0.2); k.quadraticCurveTo(s * 11, -18, s * 4, -14); }, sk, (k) => { E(k, s * 6, -20, 9, 9, shade(sk, 0.7), null); }, 1.8);
        for (const [x, y, q] of [[23, -16, 0.4], [14, -12, 0.2]]) line(c, [s * 16, -34 - w, s * x, y - w * q], INK, 1.3); P(c, [s * 15, -34 - w, s * 14, -39 - w, s * 17.6, -35 - w], BONE, INK, 0.9);
      }
      for (const s of [-1, 1]) { P(c, [s * 2, -28, s * 7.4, -40, s * 8.4, -26], d, INK, 1.8); P(c, [s * 4.4, -29.4, s * 6.8, -36, s * 7, -28], '#8a4a58', null); limb(c, [s * 2.6, -13, s * 3.4, -9], sk, 1); }
      body(c, (k) => { k.moveTo(-8.4, -25); k.quadraticCurveTo(-8, -32, 0, -32); k.quadraticCurveTo(8, -32, 8.4, -25); k.quadraticCurveTo(8, -15, 0, -10.4); k.quadraticCurveTo(-8, -15, -8.4, -25); }, d, (k) => { for (let y = -19; y < -11; y += 2.8) for (let x = -5; x < 6; x += 3.4) line(k, [x - 1.2, y, x, y + 2, x + 1.2, y], shade(col, 0.75), 0.9); });
      E(c, 0.6, -22.4, 2.4, 1.6, '#5a2a34', INK, 1); glare(c, 0.6, -25.8, 3.6, '#ff4a2a', 1.8); P(c, [-2.6, -20, -1.8, -15.6, -0.6, -20], BONE, INK, 0.9); P(c, [1.8, -20, 3, -15.6, 3.8, -20], BONE, INK, 0.9);
    },
    ghoul(c, col, t) {
      const d = shade(col, 0.62), w = sin(t * 6) * 2.4, dk = shade(d, 0.7);
      limb(c, [-4, -22, -11, -13 - w * 0.5, -7 - w, -4], dk, 3); claws(c, -6.4 - w, -3.4, 2.4, 3.8, 3, BONE, 1.9);
      limb(c, [-6, -10, -8 + w, -5, -7 + w, -1], dk, 3.4); limb(c, [2, -10, 4 - w, -5, 3 - w, -1], d, 3.4);
      for (let i = 0; i < 4; i++) P(c, [-12 + i * 3, -17 - i * 3.6, -16 + i * 3, -21 - i * 3.6, -9.6 + i * 3, -20.4 - i * 3], BONE, INK, 1);
      body(c, (k) => { k.moveTo(-9, -8); k.bezierCurveTo(-15, -18, -9, -29, 1, -31); k.bezierCurveTo(10, -31, 12, -23, 7, -17); k.quadraticCurveTo(5, -11, 6, -8); }, d, (k) => { E(k, -11, -10, 9, 15, dk, null); for (let i = 0; i < 3; i++) { k.beginPath(); k.arc(1, -21 + i * 4, 6, 0.1, 1.9); k.strokeStyle = shade(d, 0.5); k.lineWidth = 1.3; k.stroke(); } });
      P(c, [-9.6, -10, 7.4, -10, 6, -3, 2, -6, -1, -2.4, -5, -6, -8, -3], '#4a3a30', INK, 1.5);
      body(c, (k) => { k.moveTo(3, -29); k.bezierCurveTo(1, -40, 14, -42, 18, -34); k.quadraticCurveTo(20, -29, 17, -25); k.lineTo(8, -23); k.quadraticCurveTo(3, -24, 3, -29); }, shade(col, 0.86), (k) => { E(k, 5, -24, 6, 5, d, null); line(k, [7, -39, 11, -37, 10, -35], shade(d, 0.6), 1); });
      P(c, [8, -26.6, 18.4, -28, 17, -21 + abs(t), 10, -19.4 + abs(t)], '#2a0a10', INK, 1.5); for (let i = 0; i < 3; i++) { P(c, [9.4 + i * 3, -26.6, 10.6 + i * 3, -23.4, 11.8 + i * 3, -27], BONE, INK, 0.6); } P(c, [11, -20 + abs(t), 12, -22.6 + abs(t), 13.4, -20.4 + abs(t)], BONE, INK, 0.6);
      glare(c, 12, -32, 3.4, '#c8ff5a', 1.7);
      limb(c, [5, -25, 14, -18 + w * 0.6, 16 + w, -8], d, 3.2); claws(c, 16.6 + w, -7.4, 2.4, 5.4, 3, BONE, 2.2);
    },
    // ---------------------------------------------------------------- second depth
    // a walker the fungus has eaten hollow: roots for hands, no eyes of its own
    shroom(c, col, t) {
      const s = sin(t * 5), h = Math.abs(s) * 2, st = '#8a8068', dk = shade(st, 0.66), d = shade(col, 0.62);
      limb(c, [-4, -8, -6 - s * 2, -1], dk, 4); limb(c, [4, -8, 6 + s * 2, -1], dk, 4); for (const x of [-7 - s * 2, 7 + s * 2]) { line(c, [x - 3, 0.6, x + 3.4, 0.6], INK, 2.6); }
      limb(c, [-7, -15 - h, -14, -10 - h - s, -15, -4 - h], dk, 2.4); for (const k of [-1, 0, 1]) line(c, [-15, -4 - h, -16 + k * 2.4, 0.6 - h], INK, 1.7);
      body(c, (k) => { k.moveTo(-7, -4); k.quadraticCurveTo(-11, -13 - h, -7, -21 - h); k.lineTo(7, -21 - h); k.quadraticCurveTo(11, -13 - h, 8, -4); k.quadraticCurveTo(0, -1, -7, -4); }, st, (k) => { E(k, -8, -8, 6, 14, dk, null); for (const x of [-3, 1, 5]) line(k, [x, -6, x + 0.8, -2], dk, 1.1); });
      P(c, [-2.6, -9 - h, 0, -10.6 - h, 3, -9 - h, 6, -10.8 - h, 7, -7.6 - h, 3.4, -5.6 - h, -0.6, -6 - h], '#241a16', INK, 1.1);
      cap(c, 0, -20 - h, 17, d, s * 0.04, shade(col, 1.2));
      glare(c, 2.4, -14.6 - h, 3.4, '#b8ff5a', 1.7);
      cap(c, -8.6, -9 - h, 3.6, d, -0.7); limb(c, [7, -15 - h, 14, -12 - h + s, 17, -7 - h + s], st, 2.4); for (const k of [-1, 0, 1]) line(c, [17, -7 - h + s, 18.4 + k * 2.2, -2.4 - h + s], INK, 1.7);
    },
    // rot spitter: a swollen puffball that aims
    spitter(c, col, t) {
      const b = sin(t * 3.4), r = 13 + b * 0.8, d = shade(col, 0.5);
      for (const s of [-1, 1]) { limb(c, [s * 5, -5, s * 9, -1], shade(d, 0.7), 3.4); }
      body(c, (k) => { k.moveTo(-12, -4); k.bezierCurveTo(-19, -16, -11, -28 - b, 0, -28 - b); k.bezierCurveTo(12, -28 - b, 17, -16, 12, -4); k.quadraticCurveTo(0, 0, -12, -4); }, d, (k) => { E(k, -8, -6, r, 9, shade(d, 0.7), null); E(k, 3, -9, 8, 7, shade(col, 0.8), null); for (const [x, y, q] of [[-9, -18, 2.4], [-3, -23, 1.8], [-12, -11, 1.8], [-5, -14, 1.3]]) { E(k, x, y, q, q * 0.8, shade(col, 1.35), null); E(k, x + 0.4, y + 0.2, q * 0.45, q * 0.4, '#3a1a3a', null); } });
      cap(c, -7, -26 - b, 6, shade(col, 0.66), -0.35); cap(c, 1.4, -29 - b, 4.2, shade(col, 0.66), 0.1); limb(c, [-7, -26 - b, -7, -26 - b], '#cfc8b8', 0.4);
      body(c, (k) => { k.moveTo(5, -19); k.quadraticCurveTo(14, -23, 20, -20 - b); k.lineTo(21, -10 + b); k.quadraticCurveTo(12, -7, 5, -10); }, shade(d, 1.16), null, 1.8); E(c, 20.4, -15, 3.4, 5.6 + b * 0.5, '#2a0c2a', INK, 1.8); E(c, 20.8, -15, 1.8, 3 + b * 0.5, shade(col, 1.4), null); glow(c, 20, -15, 10, col, 0.5);
      E(c, 14.6, -9 + ((t * 9) % 8), 1, 1.7, shade(col, 1.3), null); glare(c, 6, -21.6, 3.4, '#d8ff7a', 1.6);
    },
    // spore cap: no legs, no face, and about to burst
    sporecap(c, col, t) {
      const b = 1 + sin(t * 7) * 0.05, d = shade(col, 0.55);
      for (const [a, q] of [[-14, 5], [14, 5], [-9, 9], [9, 9]]) body(c, (k) => { k.moveTo(0, 0); k.quadraticCurveTo(a * 0.6, -q, a, -q * 0.5); k.quadraticCurveTo(a * 0.6, 2, 0, 0); }, '#3f5a3a', null, 1.5);
      c.save(); c.scale(b, 2 - b);
      body(c, (k) => { k.moveTo(-6, -1); k.bezierCurveTo(-17, -9, -12, -25, 0, -30); k.bezierCurveTo(12, -25, 17, -9, 6, -1); }, d, (k) => { E(k, -7, -9, 8, 13, shade(d, 0.7), null); for (const [x, y, q] of [[4, -20, 3.4], [-5, -17, 2.8], [6, -9, 3], [-2, -7, 2.4]]) { E(k, x, y, q, q, '#ffd0ff', null); glow(k, x, y, q * 2.6, col, 0.7); } });
      line(c, [0, -29, -2, -23, 1, -18, -1, -13], shade(col, 1.5), 1.4); c.restore(); glow(c, 0, -15, 24, col, 0.32 + sin(t * 7) * 0.12);
      for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; E(c, sin(i * 4 + t) * 8, -28 - k * 14, 1.3, 1.3, rgba(shade(col, 1.5), 1 - k), null); }
    },
    // acid ooze, still busy with its last meal
    blob(c, col, t) {
      const s = sin(t * 5) * 1.6, d = shade(col, 0.56);
      E(c, 0, 0, 17 + s, 4.4, shade(d, 0.7), INK, 1.6);
      body(c, (k) => { k.moveTo(-15 - s, 0.6); k.bezierCurveTo(-17 - s, -8, -11, -12, -10, -16 + s); k.bezierCurveTo(-8, -23 + s, 5, -24 + s, 8, -17 + s); k.bezierCurveTo(9, -13, 17 + s, -9, 15 + s, 0.6); k.quadraticCurveTo(0, 5, -15 - s, 0.6); }, d, (k) => {
        E(k, 3, -3, 14, 8, shade(d, 0.72), null); E(k, 2, -9, 9, 8, shade(col, 0.72), null);
        E(k, -7, -5.4, 3.6, 3.2, BONE, INK, 1); E(k, -8, -5.8, 0.9, 1, INK, null); E(k, -5.8, -5.8, 0.9, 1, INK, null); line(k, [3, -2, 10, -4], '#d8d0bc', 1.9); E(k, 3, -2, 1.3, 1.3, '#d8d0bc', null); E(k, 10, -4, 1.3, 1.3, '#d8d0bc', null);
        for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; E(k, -6 + i * 6, -2 - q * 14, 1 + q, 1 + q, null, rgba(shade(col, 1.6), 0.75), 0.8); } });
      c.beginPath(); c.ellipse(-4.4, -17.4 + s, 4, 2, -0.6, 0, TAU); c.fillStyle = rgba(shade(col, 1.7), 0.75); c.fill(); E(c, 12, -5, 1.4, 1, rgba(shade(col, 1.7), 0.6), null);
      glare(c, 2, -13.6 + s, 3.8, shade(col, 1.6), 1.9); P(c, [-1.4, -8.6 + s, 1.4, -7.4 + s, 4.4, -8 + s, 6.4, -9.6 + s, 4.4, -5.6 + s, 0.8, -5.4 + s], shade(d, 0.36), null);
    },
    beetle(c, col, t) {
      const d = shade(col, 0.48), w = (i) => sin(t * 12 + i * 2) * 2;
      for (let i = 0; i < 3; i++) limb(c, [-7 + i * 6, -8, -11 + i * 8 + w(i), -6, -12 + i * 8.6 + w(i), 0], shade(d, 0.6), 1.4);
      body(c, (k) => { k.moveTo(6, -17); k.quadraticCurveTo(15, -20, 18, -13); k.quadraticCurveTo(18, -6, 10, -4.6); k.lineTo(5, -6); }, shade(d, 0.72), null, 1.8);
      body(c, (k) => { k.moveTo(14, -14); k.bezierCurveTo(20, -17, 24, -21, 21.6, -27.4); k.bezierCurveTo(30, -22, 27, -13, 17, -10.4); }, BONE, (k) => { E(k, 24, -14, 7, 4, '#b8ac90', null); }, 1.6); body(c, (k) => { k.moveTo(15, -8.6); k.quadraticCurveTo(24, -8.4, 25, -14); k.quadraticCurveTo(28, -5, 15, -4.6); }, BONE, null, 1.4);
      body(c, (k) => { k.moveTo(-16, -5); k.bezierCurveTo(-19, -18, -8, -25, 1, -24); k.bezierCurveTo(9, -23, 13, -15, 10, -5); k.quadraticCurveTo(-3, -1.4, -16, -5); }, d, (k) => { E(k, -3, -2, 17, 8, shade(d, 0.62), null); k.beginPath(); k.ellipse(-6, -18, 6, 2.6, -0.5, 0, TAU); k.fillStyle = shade(col, 1.05); k.fill(); for (const [x, y] of [[-10, -10], [-4, -8], [5, -12]]) E(k, x, y, 1.7, 1.5, shade(d, 0.55), null); });
      curve(c, (k) => { k.moveTo(4, -23); k.quadraticCurveTo(-1, -14, 2, -4); }, shade(d, 0.6), 0.4); for (const [x, y] of [[-12, -19], [-6, -23.4]]) P(c, [x - 1.8, y + 1, x - 2.4, y - 4.6, x + 2, y - 0.4], shade(col, 0.8), INK, 1);
      E(c, 13.4, -12.4, 1.9, 1.7, '#ffcf4a', INK, 1); E(c, 17, -11.4, 1.3, 1.4, '#ffcf4a', INK, 0.9); glow(c, 14.4, -12, 7, '#ffcf4a', 0.35);
    },
    // spore worm: a ringed gullet out of a hole, bent over whoever is standing there
    worm(c, col, t) {
      const d = shade(col, 0.62), dk = shade(col, 0.4), n = 8, at = (i) => { const k = i / n; return [sin(t * 2 + k * 2.4) * 3 * k - 5 + k * k * 13, -2 - k * 34 - sin(k * 3.1) * 3]; };
      E(c, -4, 0, 16, 5.6, '#14100c', INK, 1.6); for (const [x, q] of [[-18, 3], [9, 3.4], [2, 2.4], [-11, 2.4]]) P(c, [x - q, 3, x - 0.4, -q, x + q, 3.4], '#4c4034', INK, 1.1);
      for (let i = 0; i < n; i++) { const [x, y] = at(i), r = 9.6 - i * 0.24; E(c, x, y - 1, r, 5.4, i % 2 ? d : shade(d, 0.84), INK, 1.9); c.beginPath(); c.ellipse(x - r * 0.4, y - 2.6, r * 0.34, 1.3, -0.2, 0, TAU); c.fillStyle = shade(col, 1.1); c.fill(); P(c, [x - r + 0.6, y - 1.6, x - r - 3.4, y - 3.6, x - r + 0.6, y - 4], BONE, INK, 0.9); }
      const [hx, hy] = at(n); c.save(); c.translate(hx + 2, hy + 1); c.rotate(0.3);
      for (const [a, s] of [[-1.3, 1], [-0.2, 1], [1, 1], [2.3, 1], [-2.5, 1]]) { c.save(); c.rotate(a); body(c, (k) => { k.moveTo(3, -5.4 * s); k.quadraticCurveTo(13 + sin(t * 3) * 1.4, -4, 14 + sin(t * 3) * 1.4, 0); k.quadraticCurveTo(12, 4, 3, 5.4); }, d, (k) => { E(k, 8, 0, 4, 2.4, dk, null); }, 1.6); c.restore(); }
      E(c, 0, 0, 7.6, 7.4, '#3a0c14', INK, 1.6); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + t * 0.7; P(c, [cos(a - 0.26) * 7, sin(a - 0.26) * 6.8, cos(a) * 2.8, sin(a) * 2.8, cos(a + 0.26) * 7, sin(a + 0.26) * 6.8], BONE, INK, 0.6); } glow(c, 0, 0, 9, '#b8ff5a', 0.5); c.restore();
    },
    leech(c, col, t) {
      const d = shade(col, 0.6), hump = (i) => Math.abs(sin(t * 9 + i * 0.8)) * 4.4, seg = 7, xs = Array.from({ length: seg }, (_, i) => -15 + i * 4.6);
      E(c, 0, 0, 18, 3.4, 'rgba(90,10,20,0.45)', null);
      for (let i = 0; i < seg; i++) { const r = 3 + sin(((i + 0.8) / seg) * 2.6) * 3.6; E(c, xs[i], -4 - hump(i) * 0.7, r, r, i % 2 ? d : shade(d, 0.82), INK, 1.7); }
      for (let i = 1; i < seg; i++) { const r = 3 + sin(((i + 0.8) / seg) * 2.6) * 3.6; c.beginPath(); c.ellipse(xs[i] - 0.6, -4 - hump(i) * 0.7 - r * 0.45, r * 0.5, r * 0.24, -0.3, 0, TAU); c.fillStyle = shade(col, 1.05); c.fill(); }
      const y = -8 - hump(seg) * 0.6; E(c, 16, y, 6, 6.4, d, INK, 1.8); E(c, 18.4, y + 0.4, 4, 4.8, '#3a0610', INK, 1.3); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t; P(c, [18.4 + cos(a - 0.3) * 3.6, y + 0.4 + sin(a - 0.3) * 4.4, 18.4 + cos(a) * 1.3, y + 0.4 + sin(a) * 1.7, 18.4 + cos(a + 0.3) * 3.6, y + 0.4 + sin(a + 0.3) * 4.4], BONE, null); }
      for (const [x, q] of [[12.6, -4.4], [15.6, -6]]) E(c, x, y + q, 1.4, 1.4, '#ffb03a', INK, 0.9);
    },
    // ---------------------------------------------------------------- third depth
    // crystal golem: a landslide that got up
    crystal(c, col, t) {
      const b = sin(t * 3.4), d = shade(col, 0.55), st = '#4a4654';
      P(c, [-9, 0, -10, -8, -3, -9, -2, 0], st, INK, 1.8); P(c, [3, 0, 3, -9, 10, -8, 11, 0], shade(st, 0.85), INK, 1.8);
      gem(c, -9, -24 + b, 4.6, 15, -0.7, d); gem(c, 5, -27 + b, 4, 14, 0.42, d); gem(c, -2, -28 + b, 5, 18, -0.12, shade(col, 0.68));
      body(c, (k) => { k.moveTo(-12, -9 + b * 0.4); k.lineTo(-15, -22 + b); k.lineTo(-7, -31 + b); k.lineTo(8, -31 + b); k.lineTo(15, -21 + b); k.lineTo(11, -8 + b * 0.4); k.lineTo(0, -5 + b * 0.4); }, st, (k) => { P(k, [-15, -22, -7, -31, 8, -31, 2, -22], shade(st, 1.22), null); P(k, [15, -22, 11, -6, 0, -4, 5, -18], shade(st, 0.7), null); });
      P(c, [-4, -17 + b, 1, -21 + b, 6, -16 + b, 3, -10 + b, -2, -10 + b], col, INK, 1.3); P(c, [-3, -16.6 + b, 1, -20 + b, 0, -12 + b], shade(col, 1.6), null); glow(c, 1, -15 + b, 15, col, 0.45);
      P(c, [-1, -26.6 + b, 11, -27.4 + b, 10, -23.6 + b, 0, -23 + b], '#120e18', null); E(c, 3, -25 + b, 1.6, 1.1, '#ffffff', null); E(c, 8, -25.4 + b, 1.6, 1.1, '#ffffff', null); glow(c, 5.4, -25 + b, 8, col, 0.5);
      for (const [x, y, k] of [[-18, -9, 0.8], [18, -10, 1]]) { const yy = y - b * 1.6; limb(c, [x * 0.76, -21 + b, x, yy - 5], shade(st, k), 4.4); P(c, [x - 6, yy, x - 5, yy - 8, x + 3, yy - 9, x + 6.4, yy - 3, x + 4, yy + 4, x - 4, yy + 4.4], shade(st, k * 1.05), INK, 1.8); gem(c, x - 1, yy - 7, 2.8, 8, x < 0 ? -0.4 : 0.4, d, 1.3); }
    },
    // shardling: splinters that agreed on a direction
    shardling(c, col, t) {
      const b = sin(t * 3) * 2 - 3, d = shade(col, 0.7);
      for (let i = 0; i < 6; i++) { const a = t * 1.5 + (i / 6) * TAU; if (sin(a) < 0) gem(c, cos(a) * 15, -12 + b + sin(a) * 5, 2.2, 9, cos(a) * 0.5, shade(d, 0.72), 1.2); }
      c.save(); c.translate(0, -17 + b); P(c, [0, -17, 9, -3, 0, 15, -9, -3], d, INK, 2); P(c, [0, -16, -8, -3, -1.6, -1.4], shade(col, 1.45), null); P(c, [-8, -2.6, -1.6, -1.2, -0.4, 13], col, null); P(c, [8, -3, -1.6, -1.4, 0, 13], shade(d, 0.62), null);
      P(c, [-5.4, -2.4, 0.6, -6.6, 7, -3, 1, 1.6], '#1a0f1e', INK, 1.1); E(c, 1.2, -2.6, 2.2, 3, '#ffffff', null); E(c, 1.8, -2.6, 0.8, 2.3, INK, null); c.restore(); glow(c, 0, -18 + b, 20, col, 0.42);
      for (let i = 0; i < 6; i++) { const a = t * 1.5 + (i / 6) * TAU; if (sin(a) >= 0) gem(c, cos(a) * 15, -10 + b + sin(a) * 5, 2.4, 10, cos(a) * 0.5, d, 1.3); }
    },
    crab(c, col, t) {
      const k0 = sin(t * 6), d = shade(col, 0.52), dk = shade(d, 0.65);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = sin(t * 9 + i * 2 + s) * 1.8; limb(c, [s * (7 + i * 2.4), -8, s * (15 + i * 3), -12 + i * 2.4, s * (16 + i * 3.8) + w, -0.4 - i * 0.6], dk, 1.7); }
      for (const s of [-1, 1]) {
        const o = 0.22 + Math.max(0, k0 * s) * 0.24; limb(c, [s * 10, -12, s * 17, -13, s * 18.5, -19], d, 3); c.save(); c.translate(s * 19, -20); c.scale(s, 1); c.rotate(-0.2);
        body(c, (q) => { q.moveTo(-4, 2); q.bezierCurveTo(-8, -7, -2, -14, 6, -16); q.quadraticCurveTo(1, -10, 3, -5); q.quadraticCurveTo(4, 2, -4, 2); }, d, (q) => { E(q, 4, -2, 4, 7, dk, null); }, 1.8); c.rotate(o); body(c, (q) => { q.moveTo(1, 1); q.quadraticCurveTo(9, -2, 10, -12); q.quadraticCurveTo(4, -9, 1.4, -4); }, shade(d, 1.2), null, 1.6); c.restore();
      }
      gem(c, -6.4, -17, 2.8, 9, -0.35, shade(col, 0.95), 1.4); gem(c, 6.4, -17, 2.8, 9, 0.35, shade(col, 0.95), 1.4); gem(c, 0, -18, 3.4, 13, 0, shade(col, 0.95), 1.4);
      body(c, (k) => { k.moveTo(-15, -7); k.bezierCurveTo(-15, -17, -7, -21, 0, -21); k.bezierCurveTo(7, -21, 15, -17, 15, -7); k.quadraticCurveTo(0, -1, -15, -7); }, d, (k) => { E(k, 0, -3, 16, 5.4, dk, null); E(k, -5, -17, 6, 2, shade(col, 0.78), null); for (const x of [-8, 0, 8]) line(k, [x, -21, x * 1.2, -9], dk, 1.1); });
      for (const s of [-1, 1]) { limb(c, [s * 4, -8, s * 5, -13], dk, 1); E(c, s * 5, -13.6, 2.3, 2.3, '#ffd23a', INK, 1.2); E(c, s * 5 + 0.5, -13.4, 0.8, 1.2, INK, null); } glow(c, 0, -13, 11, '#ffd23a', 0.28);
      P(c, [-5, -5.6, -3.4, -2, -1.6, -5.2, 0, -1.6, 1.6, -5.2, 3.4, -2, 5, -5.6], BONE, INK, 0.9);
    },
    // glittering miner: one of Brack's twelve, half pitman, half seam
    miner(c, col, t) {
      const w = sin(t * 5) * 2, coat = '#5a5260', dk = '#3a3440';
      limb(c, [-4, -10, -5 + w, -2], dk, 4.6); limb(c, [4, -10, 5 - w, -2], dk, 4.6); E(c, -4 + w, -1.4, 4.4, 2.5, '#241e28', INK, 1.5); E(c, 6 - w, -1.4, 4.4, 2.5, '#241e28', INK, 1.5);
      gem(c, -10, -20, 3.4, 15, -0.75, col, 1.4); gem(c, -7, -25, 3, 14, -0.3, col, 1.4);
      body(c, (k) => { k.moveTo(-9, -8); k.lineTo(-10, -22); k.quadraticCurveTo(-7, -28, 0, -28); k.quadraticCurveTo(8, -28, 9.6, -21); k.lineTo(9, -8); k.quadraticCurveTo(0, -5.6, -9, -8); }, coat, (k) => { P(k, [-11, -30, -1, -30, -5, -20, -2, -14, -7, -4, -12, -4], shade(col, 0.7), INK, 1.1); P(k, [-9, -24, -4, -27, -6, -18], shade(col, 1.35), null); line(k, [-10, -11.6, 10, -11.6], '#2a1f18', 3); });
      RR(c, 0, -13.6, 4, 4, 1, '#c8a050', INK, 1);
      E(c, 2, -33, 8, 7.8, '#a08a80', INK, 2); body(c, (k) => { k.moveTo(-6.2, -36); k.lineTo(-2, -35); k.lineTo(-1, -31); k.lineTo(-3.4, -27); k.quadraticCurveTo(-7.6, -31, -6.2, -36); }, col, null, 1.2); E(c, -2, -33, 1.7, 1.5, '#ffffff', null); E(c, 6, -33, 1.7, 1.5, '#ffffff', null); glow(c, 2, -33, 7, col, 0.16); line(c, [-3.6, -35.4, 0, -34.6], INK, 1.4); line(c, [4.4, -34.6, 8, -35.4], INK, 1.4); line(c, [1, -28.6, 6.6, -29.2], INK, 1.4);
      body(c, (k) => { k.moveTo(-7, -36.4); k.quadraticCurveTo(-7, -44.6, 2.4, -44.6); k.quadraticCurveTo(11.6, -44.6, 11.8, -36); k.quadraticCurveTo(2, -38.4, -7, -36.4); }, '#7a6a34', null, 1.8); E(c, 6.6, -40.4, 2.6, 2.6, '#ffe89a', INK, 1.1); glow(c, 7, -40.4, 12, '#ffe89a', 0.45);
      c.save(); c.translate(15, -14); c.rotate(0.5 + sin(t * 3) * 0.16); limb(c, [0, 9, 0, -19], WOOD, 2.2); body(c, (k) => { k.moveTo(-12, -13); k.quadraticCurveTo(0, -25, 13, -14); k.quadraticCurveTo(0, -19.6, -12, -13); }, '#a4abba', null, 1.7); c.restore();
      limb(c, [8, -23, 13.4, -19, 14, -14.6], coat, 3.4); E(c, 14, -14.4, 2.9, 2.9, '#a08a80', INK, 1.5);
    },
    // ---------------------------------------------------------------- fourth depth
    book(c, col, t) {
      const f = sin(t * 14) * 5, d = shade(col, 0.55), pg = '#d8ccaa';
      for (const s of [-1, 1]) {
        body(c, (k) => { k.moveTo(0, -11); k.quadraticCurveTo(s * 8, -13, s * 17, -19 - f); k.lineTo(s * 17, -36 - f); k.quadraticCurveTo(s * 8, -31, 0, -28); }, d, null, 1.9); for (const [x, y] of [[15, -20.6], [15, -33]]) P(c, [s * x, y - f, s * 17, y - 2.6 - f, s * 17, y + 1.8 - f], '#c8a050', INK, 0.9);
        body(c, (k) => { k.moveTo(0, -14); k.quadraticCurveTo(s * 7, -19, s * 14.6, -21.4 - f * 0.9); k.lineTo(s * 14.6, -34 - f * 0.9); k.quadraticCurveTo(s * 7, -32, 0, -26); }, pg, (k) => { E(k, 0, -20, 5, 12, shade(pg, 0.72), null); for (let i = 0; i < 4; i++) line(k, [s * 4, -26 + i * 2.8 - f * 0.3, s * 12.4, -30.4 + i * 2.8 - f * 0.8], '#6a2a2a', 0.9); }, 1.5);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P(c, [s * (2 + i * 4), -14.4 - i * 1.4 - f * 0.14 * i, s * (3.4 + i * 4), -8.6 - i * 1.4 - f * 0.14 * i, s * (5.4 + i * 4), -15.4 - i * 1.4 - f * 0.18 * i], BONE, INK, 0.9);
      curve(c, (k) => { k.moveTo(0, -12); k.quadraticCurveTo(2 + sin(t * 5) * 3, -6, 6 + sin(t * 5 + 1) * 3, -3); }, '#a8283a', 1.8); glare(c, 0.8, -24, 5, '#c79aff', 2.2);
    },
    // ink horror: what is left when a library drowns
    inkling(c, col, t) {
      const b = sin(t * 3), d = shade(col, 0.42), hi = shade(col, 0.95);
      E(c, 0, 0, 18, 5, '#0c0b16', null); for (let i = 0; i < 5; i++) { const a = -14 + i * 7, w = sin(t * 4 + i * 1.6) * 3; curve(c, (k) => { k.moveTo(a * 0.4, -8); k.quadraticCurveTo(a * 1.2, -4, a * 1.3 + w, -7 - Math.abs(w)); }, d, 2.6); }
      body(c, (k) => { k.moveTo(-11, -1); k.bezierCurveTo(-7, -9, -13, -17, -9, -25 + b); k.bezierCurveTo(-7, -34 + b, 7, -35 + b, 10, -25 + b); k.bezierCurveTo(13, -16, 7, -9, 12, -1); k.quadraticCurveTo(0, 3, -11, -1); }, d, (k) => { E(k, -9, -14, 6, 18, shade(d, 0.6), null); k.beginPath(); k.ellipse(5, -28 + b, 2.4, 4, -0.5, 0, TAU); k.fillStyle = hi; k.fill(); });
      P(c, [-6, -19 + b, 0, -21 + b, 7, -19.4 + b, 6, -9, 1, -6, -5, -9.6], '#050409', INK, 1.4); for (let i = 0; i < 4; i++) { P(c, [-5 + i * 3, -19.4 + b, -3.8 + i * 3, -15.4 + b, -2.4 + i * 3, -20 + b], '#e8e4f4', null); } for (let i = 0; i < 3; i++) P(c, [-3.6 + i * 3, -8.6, -2.2 + i * 3, -11.8, -0.8 + i * 3, -7.8], '#e8e4f4', null);
      glare(c, 1.6, -25 + b, 4.2, '#cfd4ff', 2); for (let i = 0; i < 2; i++) { const q = (t * 0.7 + i / 2) % 1; E(c, -9 + i * 19, -16 + q * 15, 1.2, 2.1, d, null); }
    },
    // wailing shade: a shroud with somebody still in it
    ghost(c, col, t) {
      const w = sin(t * 4) * 2, m = 3 + Math.abs(sin(t * 2.2)) * 2.6, d = shade(col, 0.58), dk = shade(col, 0.34), g = c.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, d); g.addColorStop(0.55, rgba(d, 0.85)); g.addColorStop(1, rgba(dk, 0.12));
      limbSoft(c, [-6, -25, -14, -20 + w, -18, -12 + w], dk); body(c, (k) => { k.moveTo(-8, -28); k.bezierCurveTo(-9, -18, -14, -10, -17 + w, 0); k.quadraticCurveTo(-10, -4, -8 + w * 0.6, 2); k.quadraticCurveTo(-3, -4, 1, 1); k.quadraticCurveTo(5, -4, 10 - w * 0.6, 2); k.quadraticCurveTo(11, -5, 15 - w * 0.4, -1); k.bezierCurveTo(12, -12, 10, -20, 9, -28); }, g, (k) => { for (const x of [-5, 0, 5]) line(k, [x * 0.7, -24, x * 1.7 + w * 0.5, -2], rgba(dk, 0.6), 1.3); }, 1.6, rgba(INK, 0.75));
      body(c, (k) => { k.moveTo(-10, -24); k.bezierCurveTo(-14, -38, -5, -45, 2, -44); k.bezierCurveTo(12, -43, 14, -32, 10.6, -23); k.quadraticCurveTo(6, -19, 0, -21); k.quadraticCurveTo(-5, -19, -10, -24); }, d, (k) => { E(k, -7, -29, 5, 12, dk, null); }, 1.8); body(c, (k) => { k.moveTo(-3.6, -28); k.bezierCurveTo(-5, -38, 0, -40, 3, -40); k.bezierCurveTo(9, -40, 10.6, -34, 9, -27); k.quadraticCurveTo(3, -20, -3.6, -28); }, '#0c0d18', null, 1.2);
      E(c, 0.6, -33, 1.7, 2.3, '#bff0ff', null); E(c, 6.2, -33, 1.7, 2.3, '#bff0ff', null); line(c, [0.4, -30, -0.2, -25], 'rgba(191,240,255,0.55)', 0.9); line(c, [6.4, -30, 6.8, -25.6], 'rgba(191,240,255,0.55)', 0.9); E(c, 3.4, -26.4, 2, m, '#000000', 'rgba(191,240,255,0.5)', 0.8);
      limbSoft(c, [8, -25, 16, -23 - w, 22, -26 - w], d); for (const k of [-1, 0, 1]) line(c, [22, -26 - w, 26, -26.6 - w + k * 3], INK, 1.5); glow(c, 3, -30, 17, '#9be8ff', 0.24);
    },
    // drowned scribe: still taking dictation
    scribe(c, col, t) {
      const b = sin(t * 2.4), d = shade(col, 0.56), dk = shade(col, 0.36), sk = '#8fa6a4';
      E(c, 0, 0, 16, 4.6, 'rgba(12,12,24,0.85)', null);
      body(c, (k) => { k.moveTo(-12, 0); k.bezierCurveTo(-9, -10, -11, -20, -7, -27 + b); k.lineTo(7, -27 + b); k.bezierCurveTo(12, -20, 9, -9, 14, 0); k.quadraticCurveTo(9, -3, 6, 1); k.quadraticCurveTo(1, -3, -3, 1); k.quadraticCurveTo(-8, -3, -12, 0); }, d, (k) => { E(k, -10, -10, 6, 18, dk, null); P(k, [-2, -28, 4, -28, 5, 2, 0, 2], shade(d, 1.22), null); line(k, [-2, -26, 0, 0], dk, 1); line(k, [4, -26, 5, 0], dk, 1); line(k, [-12, -14, 12, -14], '#a8925a', 1.6); E(k, 0, 2, 16, 5, '#0f0f1c', null); });
      E(c, 2, -33 + b, 7.4, 8, sk, INK, 1.8); body(c, (k) => { k.moveTo(-7, -26 + b); k.bezierCurveTo(-12, -38 + b, -4, -45 + b, 3, -44 + b); k.bezierCurveTo(9, -43 + b, 11, -39 + b, 10, -36 + b); k.quadraticCurveTo(3, -40.6 + b, -1.6, -35 + b); k.quadraticCurveTo(-3, -29 + b, -1, -25 + b); }, dk, null, 1.8);
      E(c, 2.6, -33 + b, 1.8, 2.1, '#0a0a14', null); E(c, 7.2, -33 + b, 1.5, 2, '#0a0a14', null); E(c, 2.8, -33 + b, 0.8, 0.9, '#9be8ff', null); E(c, 7.4, -33 + b, 0.8, 0.9, '#9be8ff', null); line(c, [2.6, -31 + b, 2, -26 + b], '#0f0f1c', 1.2); line(c, [7.2, -31 + b, 7.4, -27.6 + b], '#0f0f1c', 1.2); line(c, [3.6, -28 + b, 6.4, -28.2 + b], INK, 1.3); glow(c, 5, -33 + b, 10, '#9be8ff', 0.3);
      P(c, [2, -20 + b, 9, -17 + b, 9, -9 + b, 2, -12 + b], '#d8cba8', INK, 1.4); P(c, [9, -17 + b, 17, -20 + b, 17, -12 + b, 9, -9 + b], '#e6dbbc', INK, 1.4); for (let i = 0; i < 2; i++) line(c, [11, -14.6 + b + i * 2.6, 15.4, -16.2 + b + i * 2.6], '#3a3a5a', 0.9); limb(c, [-6, -23 + b, -5, -15 + b, 3, -12 + b], d, 3); E(c, 4, -12 + b, 2.4, 2.2, sk, INK, 1.3);
      const q = sin(t * 7) * 1.6; limb(c, [7, -24 + b, 14, -25 + b, 16 + q, -22 + b], d, 3); E(c, 16.6 + q, -21.6 + b, 2.4, 2.3, sk, INK, 1.3); body(c, (k) => { k.moveTo(15 + q, -18 + b); k.quadraticCurveTo(17 + q, -32 + b, 25 + q, -38 + b); k.quadraticCurveTo(25 + q, -27 + b, 15 + q, -18 + b); }, '#ece6f4', (k) => { line(k, [15 + q, -18 + b, 23 + q, -35 + b], '#9a94a8', 0.9); }, 1.3);
    },
    // ---------------------------------------------------------------- fifth depth
    // nightmare ram: what you get for counting sheep down here
    sheep(c, col, t) {
      const d = shade(col, 0.32), hi = shade(col, 0.46), w = sin(t * 7) * 1.6;
      for (const [x, o] of [[-10, w], [-4, -w], [3, w], [8, -w]]) { limb(c, [x, -8, x + o, -2], '#1a1620', 2.6); P(c, [x + o - 2.4, 0.6, x + o - 1.8, -2.6, x + o + 2, -2.6, x + o + 3, 0.6], '#5a4a5a', INK, 1); }
      const puffs = [[-14, -13, 6], [-11, -20, 6.4], [-4, -24, 6.6], [4, -23, 6], [8, -16, 6], [5, -9, 5.4], [-3, -8, 6], [-11, -8, 5]]; for (const [x, y, r] of puffs) E(c, x, y, r, r, d, INK, 3.4); for (const [x, y, r] of puffs) E(c, x, y, r - 0.6, r - 0.6, y > -12 ? shade(d, 0.72) : d, null); E(c, -2, -15, 10, 8, d, null);
      for (const [x, y] of [[-12, -19], [-5, -22], [-8, -13], [1, -18]]) { c.beginPath(); c.arc(x, y, 2.8, 2.4, 5.8); c.strokeStyle = hi; c.lineWidth = 1.5; c.stroke(); }
      body(c, (k) => { k.moveTo(6, -23); k.quadraticCurveTo(12, -29, 18, -24); k.quadraticCurveTo(21, -17, 21, -10); k.quadraticCurveTo(18, -5, 13.6, -7); k.quadraticCurveTo(7, -13, 6, -23); }, '#2a2230', (k) => { E(k, 18, -8, 5, 5, '#3e3344', null); }, 1.9); E(c, 16, -8.6, 0.9, 1.2, INK, null); E(c, 19, -9.2, 0.8, 1.2, INK, null);
      for (const [x, y, z] of [[17.6, -24, 0.76], [8, -24, 1]]) { c.save(); c.translate(x, y); c.scale(z, z); const spiral = (k) => { for (let i = 0; i <= 26; i++) { const a = -0.4 - i * 0.235, r = 8.6 - i * 0.24; k[i ? 'lineTo' : 'moveTo'](cos(a) * r - 5, sin(a) * r + 2); } }; c.lineJoin = 'round'; curve(c, spiral, '#cfc3a4', 4.4); for (let i = 1; i < 9; i++) { const a = -0.4 - i * 0.62, r = 8.6 - i * 0.63; line(c, [cos(a) * (r - 1.8) - 5, sin(a) * (r - 1.8) + 2, cos(a) * (r + 1.8) - 5, sin(a) * (r + 1.8) + 2], '#8a7c60', 1); } c.restore(); }
      glare(c, 15, -17.6, 2.8, '#c79aff', 1.7); for (let i = 0; i < 2; i++) { const q = (t * 0.8 + i / 2) % 1; E(c, 21 + q * 7, -9 - q * 5, 1 + q * 2, 1 + q * 1.6, `rgba(150,110,220,${0.45 * (1 - q)})`, null); }
    },
    imp(c, col, t) {
      const w = sin(t * 14) * 5, d = shade(col, 0.56), dk = shade(col, 0.34);
      for (const s of [-1, 1]) body(c, (k) => { k.moveTo(s * 3, -18); k.quadraticCurveTo(s * 9, -30 - w, s * 20, -33 - w); k.quadraticCurveTo(s * 19, -25 - w * 0.6, s * 22, -20 - w * 0.4); k.quadraticCurveTo(s * 16, -21, s * 15, -14 - w * 0.2); k.quadraticCurveTo(s * 11, -17, s * 4, -12); }, dk, (k) => { line(k, [s * 4, -18, s * 20, -33 - w], shade(col, 0.6), 1.2); line(k, [s * 5, -17, s * 21, -21 - w * 0.4], shade(col, 0.6), 1); }, 1.7);
      curve(c, (k) => { k.moveTo(-3, -7); k.bezierCurveTo(-12, -2, -13, -12, -18, -8 + sin(t * 5) * 2); }, d, 1.3); P(c, [-17, -11 + sin(t * 5) * 2, -23, -9 + sin(t * 5) * 2, -17.6, -5.4 + sin(t * 5) * 2], d, INK, 1.2);
      limb(c, [-3, -7, -6, -4, -4, -0.6], d, 2.2); limb(c, [3, -7, 7, -4, 5, -0.6], d, 2.2); claws(c, -3, -0.6, 1.6, 1.8, 2, BONE, 2); claws(c, 6, -0.6, 1.6, 1.8, 2, BONE, 2);
      body(c, (k) => { k.moveTo(-5, -5); k.quadraticCurveTo(-8, -13, -5, -19); k.lineTo(5.6, -19); k.quadraticCurveTo(8, -13, 5, -5); k.quadraticCurveTo(0, -3, -5, -5); }, d, (k) => { E(k, 1, -9, 4, 6, shade(col, 0.8), null); });
      for (const s of [-1, 1]) { body(c, (k) => { k.moveTo(s * 3 + 0.6, -31); k.quadraticCurveTo(s * 7, -36, s * 6, -42); k.quadraticCurveTo(s * 12, -36, s * 8.4, -28); }, BONE, null, 1.4); P(c, [s * 8, -27, s * 15, -29.6, s * 9, -21.6], d, INK, 1.5); }
      E(c, 0.6, -25.4, 9.4, 8.2, d, INK, 2); E(c, -3, -30, 3, 1.4, shade(col, 0.8), null); P(c, [-4.6, -22.4, 1, -21, 7, -22.6, 5.4, -17.6, 1, -16.6, -3, -18], '#200814', INK, 1.1); for (let i = 0; i < 4; i++) P(c, [-4 + i * 2.7, -22, -2.8 + i * 2.7, -19.4, -1.4 + i * 2.7, -21.8], BONE, null);
      glare(c, 1, -26.6, 4, '#ffd23a', 2.2); limb(c, [-5, -16, -10, -12, -9, -8], d, 1.8); limb(c, [6, -16, 11, -13, 12.4, -8.6], d, 1.8); claws(c, 12.8, -8, 1.6, 3.4, 3, BONE, 1.7);
    },
    // storm wraith: shoulders of cloud, hands of lightning
    cloud(c, col, t) {
      const d = shade(col, 0.46), dk = shade(col, 0.3), hi = shade(col, 0.72), s = sin(t * 3);
      for (let i = 0; i < 5; i++) { const r = 10 - i * 1.9; E(c, sin(t * 5 + i * 0.9) * (1 + i * 0.8), -12 + i * 2.9, r, r * 0.42, i % 2 ? dk : d, INK, 1.4); }
      const f = Math.floor(t * 14); for (const k of [-1, 1]) { bolt(c, k * 12, -24, k * 20, -13 + s * k * 2, '#9be8ff', f + k, 1.4); glow(c, k * 20, -12 + s * k * 2, 8, '#9be8ff', 0.5); }
      const puffs = [[-12, -24, 7.4], [12, -24, 7.4], [-6, -30, 7.6], [7, -30, 7.6], [0, -21, 9.4], [0, -35, 8.4]]; for (const [x, y, r] of puffs) E(c, x, y + sin(t * 2.6 + x) * 0.8, r, r, d, INK, 3.6); for (const [x, y, r] of puffs) E(c, x, y + sin(t * 2.6 + x) * 0.8, r - 0.5, r - 0.5, d, null); E(c, 0, -17, 9, 4, dk, null);
      for (const [x, y, q] of [[-13, -28, 3], [-3, -40, 4], [9, -34.6, 3]]) { c.beginPath(); c.ellipse(x, y, q, q * 0.42, -0.4, 0, TAU); c.fillStyle = hi; c.fill(); }
      body(c, (k) => { k.moveTo(-7, -29); k.quadraticCurveTo(0, -35, 8.4, -29.6); k.quadraticCurveTo(8, -20, 1, -18.6); k.quadraticCurveTo(-6, -20, -7, -29); }, '#0f1220', null, 1.2); glare(c, 1, -27.4, 3.8, '#c8f4ff', 2.2); P(c, [-3, -22.6, -1, -23.8, 1, -22.4, 3, -23.8, 5, -22.6, 1.4, -20.2], '#9be8ff', null);
    },
    // hollow guard: the armour stayed at its post
    pillow(c, col, t) {
      const h = Math.abs(sin(t * 6)) * 1.4, st = '#646c7e', dk = shade(st, 0.62), hi = shade(st, 1.35), w = sin(t * 6) * 1.6;
      limb(c, [15, 0, 15, -46 - h], WOOD, 2); body(c, (k) => { k.moveTo(14, -34 - h); k.quadraticCurveTo(25, -33 - h, 25, -43 - h); k.quadraticCurveTo(20, -40 - h, 14, -42 - h); }, '#b8c0ce', (k) => { E(k, 24, -34 - h, 7, 5, '#8a92a2', null); }, 1.6); P(c, [12.6, -44 - h, 15, -54 - h, 17.4, -44 - h], '#cdd4e0', INK, 1.5); P(c, [13, -38 - h, 7.4, -40.6 - h, 13, -41.6 - h], '#b8c0ce', INK, 1.3);
      for (const [x, o] of [[-5, w], [4.6, -w]]) { RR(c, x - 3 + o, -11, 6.4, 9, 1.8, dk, INK, 1.7); E(c, x + 0.6 + o, -10, 3.4, 2.4, st, INK, 1.3); P(c, [x - 3.4 + o, 0, x - 3 + o, -3.4, x + 3 + o, -3.4, x + 5.4 + o, 0], st, INK, 1.4); }
      limb(c, [-9, -24 - h, -14, -18 - h, -12, -12 - h], dk, 3.6); E(c, -12, -11.4 - h, 3.2, 3.2, st, INK, 1.5);
      body(c, (k) => { k.moveTo(-8, -10 - h); k.quadraticCurveTo(-13, -18 - h, -10, -27 - h); k.lineTo(10, -27 - h); k.quadraticCurveTo(13, -18 - h, 8.4, -10 - h); k.quadraticCurveTo(0, -7.6 - h, -8, -10 - h); }, st, (k) => { E(k, -10, -16, 7, 14, dk, null); k.beginPath(); k.ellipse(4, -22 - h, 2, 4, -0.3, 0, TAU); k.fillStyle = hi; k.fill(); line(k, [0.6, -27, 0.6, -8], dk, 1.2); for (const [x, y] of [[-4, -15], [6, -13]]) line(k, [x, y, x + 3, y + 2.4], '#7a4a34', 1.4); });
      P(c, [-6, -11 - h, 7, -11 - h, 6, -3, 3.6, -5.6, 1, -1.6, -2, -5, -5, -2.6], shade(col, 0.42), INK, 1.5);
      E(c, 0, -28 - h, 6.4, 2.6, '#0a0810', INK, 1.4); glow(c, 0, -30 - h, 8, col, 0.3);
      body(c, (k) => { k.moveTo(-8, -31 - h); k.bezierCurveTo(-10, -45 - h, -4, -48 - h, 1, -48 - h); k.bezierCurveTo(8, -48 - h, 11, -42 - h, 10, -31 - h); k.lineTo(4, -29 - h); k.lineTo(-3, -29.4 - h); }, st, (k) => { E(k, -8, -36, 5, 14, dk, null); k.beginPath(); k.ellipse(4, -44 - h, 3.4, 1.6, 0.4, 0, TAU); k.fillStyle = hi; k.fill(); }); P(c, [-5, -40 - h, 10.4, -40 - h, 9.6, -36.4 - h, -4, -36 - h], '#0a0810', null); line(c, [2.6, -37 - h, 2.6, -30 - h], '#0a0810', 1.6); for (const x of [-1, 6]) line(c, [x, -34 - h, x, -32 - h], '#0a0810', 1.3); E(c, 0, -38 - h, 1.8, 1.1, shade(col, 1.2), null); E(c, 6, -38 - h, 1.8, 1.1, shade(col, 1.2), null); glow(c, 3, -38 - h, 9, col, 0.5);
      body(c, (k) => { k.moveTo(0, -47 - h); k.bezierCurveTo(-3, -56 - h, -12, -55 - h, -15, -46 - h + w * 0.4); k.bezierCurveTo(-10, -49 - h, -6, -48 - h, -2, -45 - h); }, '#7a2630', null, 1.5);
      for (const x of [-10, 10]) { E(c, x, -25 - h, 5, 4.4, st, INK, 1.8); line(c, [x - 2.6, -26.6 - h, x + 1.6, -27.4 - h], hi, 1.3); } limb(c, [10, -22 - h, 14.6, -19 - h], dk, 3); E(c, 15, -18.6 - h, 3.3, 3.3, st, INK, 1.5);
    },
    // shadow hound: all ribs and teeth, the rest is smoke
    hound(c, col, t) {
      const d = shade(col, 0.34), dk = shade(col, 0.2), w = sin(t * 10) * 3;
      for (let i = 0; i < 4; i++) { const q = (t * 1.1 + i / 4) % 1; E(c, -17 - q * 12, -18 - q * 7 + sin(i * 2 + t * 3) * 2, 3.6 * (1 - q) + 1, 3 * (1 - q) + 1, rgba(d, 0.7 * (1 - q)), null); }
      for (const [x, o, k] of [[-8, -w, 0.7], [7, w, 0.7]]) { limb(c, [x, -13, x - 2 + o * 0.5, -6, x + o, -0.8], shade(d, k), 2.3); claws(c, x + 1.4 + o, -1, 2, 1.8, 2, BONE, 2); }
      curve(c, (k) => { k.moveTo(-12, -18); k.quadraticCurveTo(-20, -24, -25, -19 + sin(t * 5) * 3); }, d, 2.6);
      for (let i = 0; i < 5; i++) P(c, [-11 + i * 4, -21 - i * 0.8, -13.4 + i * 4, -28 - i * 0.9, -7.6 + i * 4, -22 - i * 0.8], dk, INK, 1.2);
      body(c, (k) => { k.moveTo(-14, -11); k.bezierCurveTo(-18, -20, -11, -23, -5, -21.6); k.quadraticCurveTo(3, -26, 11, -25); k.quadraticCurveTo(17, -18, 11, -9.6); k.quadraticCurveTo(4, -7, 0, -11); k.quadraticCurveTo(-7, -14, -9, -9); }, d, (k) => { E(k, -1, -7, 17, 6, dk, null); for (let i = 0; i < 4; i++) { k.beginPath(); k.arc(-1 + i * 3.4, -17, 5, 0.6, 2.2); k.strokeStyle = shade(col, 0.55); k.lineWidth = 1.1; k.stroke(); } });
      for (const [x, o] of [[-11, w], [11, -w]]) { limb(c, [x, -13, x - 1.6 + o * 0.5, -6, x + 1 + o, -0.8], d, 2.6); claws(c, x + 2.6 + o, -1, 2, 1.8, 2, BONE, 2); }
      P(c, [9, -31, 6, -42, 14.4, -34], d, INK, 1.7); body(c, (k) => { k.moveTo(6, -22); k.quadraticCurveTo(6, -33, 14, -34.6); k.quadraticCurveTo(19, -34, 21, -30); k.lineTo(31, -26.4); k.quadraticCurveTo(32, -23.4, 29, -22.6); k.lineTo(19, -20.6); k.quadraticCurveTo(12, -16, 6, -22); }, d, (k) => { E(k, 11, -20, 7, 5, dk, null); }, 1.9); P(c, [14, -33, 14.6, -43, 19.6, -32.4], d, INK, 1.7);
      const m = 2 + Math.abs(sin(t * 3)) * 2.4; P(c, [18, -21, 29, -22.6, 26.4, -18 + m, 19, -15.6 + m, 14.4, -18.4], d, INK, 1.6); P(c, [18.6, -20.8, 28.6, -22.4, 26, -18.8 + m, 19.6, -17.4 + m], shade(col, 0.95), null); for (let i = 0; i < 4; i++) P(c, [20 + i * 2.4, -21.2 - i * 0.3, 21 + i * 2.4, -17.8 - i * 0.2, 22.2 + i * 2.4, -21.6 - i * 0.3], BONE, INK, 0.6); glow(c, 23, -19, 9, col, 0.35);
      P(c, [15.6, -30, 21.4, -27.6, 16.8, -26.6], shade(col, 1.4), INK, 1); glow(c, 18, -28, 8, col, 0.5); E(c, 30.6, -25.4, 1.6, 1.3, INK, null);
    },
    // Biscuit, who is a good dog
    dog(c, col, t) {
      const d = shade(col, 0.86), dk = shade(col, 0.56), cr = '#e8d3ac', w = sin(t * 10) * 1.4, wag = sin(t * 12) * 5;
      curve(c, (k) => { k.moveTo(-12, -16); k.quadraticCurveTo(-20, -20, -20 + wag * 0.5, -29); }, d, 4); E(c, -20 + wag * 0.5, -29.4, 2.6, 2.8, cr, INK, 1.4);
      for (const [x, o] of [[-7, -w], [7, w]]) { limb(c, [x, -11, x + o, -2], dk, 3); }
      body(c, (k) => { k.moveTo(-14, -9); k.bezierCurveTo(-18, -20, -9, -23, -1, -21.6); k.quadraticCurveTo(10, -24, 13, -17); k.quadraticCurveTo(14, -9, 8, -7); k.quadraticCurveTo(-4, -4, -14, -9); }, d, (k) => { E(k, 0, -5, 15, 5, cr, null); E(k, -5, -21, 7, 4, dk, null); });
      for (const [x, o] of [[-10.6, w], [10, -w]]) { limb(c, [x, -10, x + o, -2], d, 3.4); E(c, x + 1 + o, -1.6, 3.4, 2.2, cr, INK, 1.5); }
      body(c, (k) => { k.moveTo(5, -23); k.bezierCurveTo(3, -35, 11, -39, 17, -37); k.bezierCurveTo(23, -35, 22, -29, 25.6, -26.6); k.quadraticCurveTo(27, -21.6, 20, -20.8); k.quadraticCurveTo(9, -16.6, 5, -23); }, d, (k) => { body(k, (q) => { q.moveTo(17, -40); q.quadraticCurveTo(16, -29, 12, -25); q.lineTo(12, -16); q.lineTo(30, -16); q.lineTo(30, -28); q.quadraticCurveTo(21, -29, 20, -40); }, cr, null, 1, null); });
      body(c, (k) => { k.moveTo(8, -36.4); k.bezierCurveTo(1, -37, 0, -27, 3.4, -22.6); k.quadraticCurveTo(9, -24, 11, -33); }, dk, null, 1.8); body(c, (k) => { k.moveTo(18.6, -37); k.quadraticCurveTo(24.6, -37.6, 24.4, -30.6); k.quadraticCurveTo(20, -31, 18.6, -37); }, dk, null, 1.6);
      E(c, 13.6, -29.6, 1.7, 2, INK, null); E(c, 14.1, -30.3, 0.6, 0.6, '#ffffff', null); E(c, 20, -30, 1.4, 1.8, INK, null); E(c, 20.4, -30.6, 0.5, 0.5, '#ffffff', null); E(c, 25, -26.4, 2.3, 1.9, INK, null); line(c, [16, -22.8, 20, -22, 23.6, -23.8], INK, 1.3); body(c, (k) => { k.moveTo(18.4, -22.4); k.quadraticCurveTo(18.4, -17 + w * 0.3, 21, -17 + w * 0.3); k.quadraticCurveTo(23, -18, 22.4, -22.8); }, '#e0707a', null, 1.1);
      line(c, [5.6, -22, 11, -18.8, 15.4, -18.6], '#b0303a', 2.8); E(c, 13, -16.6, 2, 2, '#ffd84d', INK, 1);
    },
    // ---------------------------------------------------------------- odds and ends
    pot(c, col) {
      const d = shade(col, 0.72), dk = shade(col, 0.46);
      for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 8.6, -15.6, 3.4, 0, TAU); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = dk; c.lineWidth = 1.7; c.stroke(); }
      body(c, (k) => { k.moveTo(-5, 0); k.bezierCurveTo(-15, -6, -11, -15, -5, -17.4); k.lineTo(-6.4, -21); k.lineTo(6.4, -21); k.lineTo(5, -17.4); k.bezierCurveTo(11, -15, 15, -6, 5, 0); }, d, (k) => { E(k, 8, -7, 6, 11, dk, null); line(k, [-13, -11.6, 13, -11.6], shade(col, 1.25), 1.4); for (let i = -3; i < 4; i++) line(k, [i * 4 - 2, -7, i * 4, -9.6, i * 4 + 2, -7], shade(col, 1.25), 1.1); E(k, -6, -13, 1.8, 2.6, shade(col, 1.2), null); });
      E(c, 0, -21, 6.6, 2.2, shade(col, 0.24), INK, 1.8); line(c, [2, -18, 4, -14, 2.4, -11.4, 5, -8], INK, 1);
    },
    // a watchman of old, back on duty
    skelly(c, col, t) {
      const w = sin(t * 12) * 2, dk = '#b3a88c', bone = (pts, k = 2.1) => { P(c, pts, null, INK, k + 2.4, false); P(c, pts, null, BONE, k, false); };
      bone([-3, -10, -5 + w * 0.6, -5.4, -4 + w, -1]); bone([3, -10, 5 - w * 0.6, -5.4, 4 - w, -1]); for (const x of [-3 + w, 5 - w]) P(c, [x - 2.6, 0.6, x - 1.8, -1.8, x + 3.4, 0.6], BONE, INK, 1.1);
      bone([-6, -18.6, -10.6, -14, -9.4, -8.6 - w * 0.5], 1.9); E(c, -9.2, -7.8 - w * 0.5, 1.9, 1.9, BONE, INK, 1.2);
      bone([0, -19, 0, -9], 2); body(c, (k) => { k.moveTo(-5.6, -11.4); k.quadraticCurveTo(0, -9.4, 5.6, -11.4); k.lineTo(3.4, -7.4); k.lineTo(-3.4, -7.4); }, BONE, (k) => { E(k, 0, -9, 1.4, 1.2, INK, null); }, 1.4);
      body(c, (k) => { k.moveTo(-6.6, -19.4); k.quadraticCurveTo(-8, -14, -5, -11.6); k.lineTo(5, -11.6); k.quadraticCurveTo(8, -14, 6.6, -19.4); }, '#1c1824', null, 1.6); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) line(c, [s * 0.8, -17.8 + i * 2.3, s * (6 - i * 0.7), -18.4 + i * 2.5], BONE, 1.4); line(c, [0, -19, 0, -11.6], BONE, 1.7);
      body(c, (k) => { k.moveTo(-7.8, -28); k.bezierCurveTo(-8.8, -36.6, -3, -37, 0.6, -37); k.bezierCurveTo(7, -37, 9.6, -32, 8.2, -27); k.lineTo(6, -24.6); k.lineTo(5.4, -20.6); k.lineTo(-1.6, -20.4); k.lineTo(-2.6, -23.6); k.quadraticCurveTo(-6.6, -24, -7.8, -28); }, BONE, (k) => { E(k, -7, -27, 4, 9, dk, null); }, 1.9);
      E(c, -0.8, -28, 2.5, 2.7, '#120e18', null); E(c, 5, -28, 2.1, 2.6, '#120e18', null); E(c, -0.6, -27.8, 1, 1.1, '#7af0c0', null); E(c, 5.1, -27.8, 0.9, 1, '#7af0c0', null); P(c, [1.8, -25.6, 2.8, -27, 3.6, -25.6], '#120e18', null); for (let i = 0; i < 4; i++) line(c, [-0.8 + i * 1.7, -23.4, -0.8 + i * 1.7, -21.2], INK, 0.9); line(c, [-5, -33.6, -3.4, -31.4, -4.6, -30], dk, 0.9);
      c.save(); c.translate(11, -11 + w); c.rotate(0.24); body(c, (k) => { k.moveTo(-1.6, -3); k.lineTo(-1.9, -20); k.lineTo(0.4, -24.4); k.lineTo(1.9, -20); k.lineTo(1.3, -14.6); k.lineTo(2.1, -13.4); k.lineTo(1.6, -3); }, '#b9b4b0', (k) => { E(k, 0.4, -11, 1.4, 2, '#96603c', null); E(k, -1, -18, 1, 1.6, '#96603c', null); }, 1.4); RR(c, -3.8, -4, 7.6, 2, 0.8, '#7a5a34', INK, 1); RR(c, -1.1, -2, 2.2, 4.4, 0.8, WOOD, INK, 1); c.restore(); bone([6, -18.6, 11.6, -15.4, 11, -10.6 + w], 1.9); E(c, 11, -10 + w, 2, 2, BONE, INK, 1.2);
    },
    // ---------------------------------------------------------------- the bone caller's other guests; all of them have the same green light in their eyes
    // bone hound: still fetches, mostly shins
    bhound(c, col, t) {
      const w = sin(t * 14) * 4, dk = '#b3a88c', b = Math.abs(cos(t * 14)) * 1.2, bone = (pts, k = 2.1) => { P(c, pts, null, INK, k + 2.4, false); P(c, pts, null, BONE, k, false); }; c.save(); c.translate(0, -b);
      for (const [x, o] of [[-9, -w], [8, w]]) { bone([x, -15, x - 2.6 + o * 0.4, -8, x + o, -1 + b], 1.8); }
      curve(c, (k) => { k.moveTo(-12, -18); k.quadraticCurveTo(-20, -20, -23, -28 + sin(t * 9) * 3); }, BONE, 1.7); for (let i = 0; i < 3; i++) E(c, -15 - i * 3, -19.6 - i * 2.2, 1.5, 1.5, BONE, INK, 0.9);
      body(c, (k) => { k.moveTo(-4, -20); k.quadraticCurveTo(3, -23, 11, -20.6); k.quadraticCurveTo(12, -12, 6, -8.4); k.quadraticCurveTo(-2, -9, -4, -20); }, '#1c1824', null, 1.5); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-2.4 + i * 3.6, -20.6); c.quadraticCurveTo(0.6 + i * 3.4, -14, -0.4 + i * 2.8, -9.4 - i * 0.3); c.strokeStyle = BONE; c.lineWidth = 1.6; c.stroke(); }
      bone([-12, -18, -4, -20.6, 4, -22, 12, -21.6], 2.6); for (let i = 0; i < 6; i++) P(c, [-11 + i * 4, -19.6 - i * 0.6, -10 + i * 4, -24 - i * 0.6, -8 + i * 4, -20.4 - i * 0.6], BONE, INK, 0.9);
      body(c, (k) => { k.moveTo(-14.6, -19); k.quadraticCurveTo(-9, -21.6, -7, -17); k.quadraticCurveTo(-8, -12, -12, -13); k.quadraticCurveTo(-15.6, -15, -14.6, -19); }, BONE, (k) => { E(k, -10.6, -15.4, 1.6, 1.5, INK, null); }, 1.5);
      for (const [x, o] of [[-12, w], [11, -w]]) { bone([x, -15, x - 2.6 + o * 0.4, -8, x + 1 + o, -1 + b], 2.2); P(c, [x - 1 + o, 0.6 + b, x + o, -2 + b, x + 5 + o, 0.6 + b], BONE, INK, 1); }
      bone([11, -21, 14, -26], 2.4); P(c, [9.6, -23.6, 16, -27.4, 17.4, -24.6, 11.4, -20.6], '#7a2a2a', INK, 1.2); E(c, 15.6, -22.6, 2, 2, '#e0b040', INK, 1);
      const m = 1.6 + Math.abs(sin(t * 7)) * 3; P(c, [17, -25.4, 30, -24 + m * 0.6, 28.6, -21.8 + m, 18, -22 + m * 0.5], BONE, INK, 1.3); for (let i = 0; i < 4; i++) P(c, [20.4 + i * 2.3, -24 + m * 0.6, 21.2 + i * 2.3, -26.6 + m * 0.6, 22 + i * 2.3, -23.8 + m * 0.6], '#fff', INK, 0.5);
      body(c, (k) => { k.moveTo(12, -29); k.bezierCurveTo(12, -36, 19, -37, 22, -33); k.lineTo(31, -29.6); k.quadraticCurveTo(33, -27, 30.6, -25.6); k.lineTo(19, -24.4); k.quadraticCurveTo(12.4, -24.6, 12, -29); }, BONE, (k) => { E(k, 13, -26, 4, 5, dk, null); E(k, 30.6, -28.4, 1.4, 1, INK, null); }, 1.8);
      P(c, [13, -33, 9.4, -38, 16.4, -35.4], BONE, INK, 1.3); E(c, 19.4, -30.4, 2.7, 2.4, '#120e18', null); E(c, 19.8, -30.2, 1.2, 1.2, '#7af0c0', null); for (let i = 0; i < 4; i++) P(c, [21 + i * 2.3, -25.2, 22 + i * 2.3, -22.2, 23 + i * 2.3, -25.4], '#fff', INK, 0.5); glow(c, 19.8, -30, 8, '#7af0c0', 0.5); c.restore();
    },
    // lantern ghost: a watchwoman nobody ever relieved
    lampghost(c, col, t) {
      const b = sin(t * 3) * 2 - 3, w = sin(t * 4) * 2, veil = '#8fd8c0', dk = '#2f6a60', g = c.createLinearGradient(0, -42, 0, 0); g.addColorStop(0, veil); g.addColorStop(0.55, 'rgba(90,170,150,0.8)'); g.addColorStop(1, 'rgba(60,130,115,0.08)'); c.save(); c.translate(0, b);
      body(c, (k) => { k.moveTo(-7, -30); k.bezierCurveTo(-9, -18, -12, -8, -17 + w, -1); k.quadraticCurveTo(-10, -5, -8 + w * 0.6, 1); k.quadraticCurveTo(-3, -5, 0, 0); k.quadraticCurveTo(4, -5, 8 - w * 0.6, 1); k.quadraticCurveTo(9, -14, 8, -30); }, g, (k) => { for (const x of [-4, 1, 5]) line(k, [x * 0.7, -26, x * 1.6 + w * 0.5, -3], 'rgba(47,106,96,0.6)', 1.2); }, 1.5, rgba(INK, 0.75));
      P(c, [-8, -29, 0, -24, 9, -29, 11, -20, 0, -16, -11, -20], dk, INK, 1.4); E(c, 0.6, -20.4, 1.7, 1.7, '#e0b040', INK, 0.9);
      body(c, (k) => { k.moveTo(-9, -28); k.bezierCurveTo(-13, -42, -4, -47, 2, -46); k.bezierCurveTo(11, -45, 13, -36, 9, -28); k.quadraticCurveTo(0, -23, -9, -28); }, dk, null, 1.8);
      body(c, (k) => { k.moveTo(-3.6, -31); k.bezierCurveTo(-5, -40, 1, -42, 4, -41.4); k.bezierCurveTo(9.4, -40, 10, -34, 7.6, -30); k.quadraticCurveTo(2, -26.6, -3.6, -31); }, '#dff8ec', (k) => { E(k, -3, -31, 3, 5, '#a8dcc8', null); }, 1.2);
      for (const x of [0.8, 6]) { E(c, x, -35.4, 1.5, 2, '#123a34', null); E(c, x + 0.2, -35.2, 0.7, 0.9, '#7af0c0', null); } line(c, [2.2, -31.4, 5, -31.8], '#123a34', 1); P(c, [-3.4, -38, 0, -42, -1.6, -35], '#f2fffa', null);
      const sw = sin(t * 2.6) * 0.16; limb(c, [6, -26, 12, -24, 17, -28 + w * 0.4], veil, 2.6); c.save(); c.translate(17.4, -28 + w * 0.4); c.rotate(sw); P(c, [0, 0, 0, 5], null, INK, 1.4, false); glow(c, 0, 11, 22, '#7af0c0', 0.75); P(c, [-4, 6.6, 0, 3.4, 4, 6.6], '#5a4a34', INK, 1.2); RR(c, -3.6, 6.6, 7.2, 9, 1, '#b8ffe2', INK, 1.3); E(c, 0, 11.6, 1.7, 2.8 + sin(t * 13) * 0.5, '#ffffff', null); line(c, [0, 6.8, 0, 15.4], INK, 0.8); RR(c, -4.4, 15.2, 8.8, 2, 0.8, '#5a4a34', INK, 1); c.restore(); c.restore();
    },
    // funeral guest: came for the food
    feaster(c, col, t) {
      const w = sin(t * 9) * 2.2, sk = '#8f9c86', d = shade(sk, 0.72), chew = Math.abs(sin(t * 5)) * 2.2, suit = '#2c2a38', b = Math.abs(sin(t * 9)) * 0.8; c.save(); c.translate(0, -b);
      for (const [x, o] of [[-6, w], [6, -w]]) { limb(c, [x, -8, x + o * 0.5, -1.6 + b], suit, 4.4); E(c, x + 1.6 + o * 0.5, -1 + b, 4.4, 2.3, '#17151f', INK, 1.3); }
      limb(c, [-11, -23, -17, -16, -15 + w * 0.6, -9], suit, 4.6); E(c, -15 + w * 0.6, -8, 3, 3, sk, INK, 1.4); claws(c, -15 + w * 0.6, -6, 0.6, 3, 3, '#e8e0c8', 2);
      body(c, (k) => { k.moveTo(-12, -26); k.bezierCurveTo(-19, -14, -15, -5, 0, -4.6); k.bezierCurveTo(16, -5, 19, -14, 12, -26); k.quadraticCurveTo(0, -31, -12, -26); }, suit, (k) => { E(k, 3, -13, 11, 11, '#e4dccb', null); E(k, 5, -9, 8, 5, '#c9bfac', null); E(k, 1, -14, 2.6, 1.8, '#8a2f34', null); E(k, 6, -10, 1.7, 1.3, '#8a2f34', null); E(k, -12, -14, 4, 12, shade(suit, 0.7), null); }, 2);
      for (let i = 0; i < 2; i++) E(c, 3.4, -11.6 + i * 4, 1, 1, '#e0b040', INK, 0.7);
      body(c, (k) => { k.moveTo(-8, -28); k.bezierCurveTo(-12, -40, -3, -44, 3, -43.6); k.bezierCurveTo(12, -43, 14, -35, 12.6, -29); k.quadraticCurveTo(4, -21 + chew * 0.5, -8, -28); }, sk, (k) => { E(k, -6, -30, 5, 9, d, null); E(k, 7, -40, 4, 2, shade(sk, 1.18), null); }, 1.9);
      P(c, [-1, -29.4, 13, -30.4, 11.6, -26 + chew, 1, -24.8 + chew], '#3a1418', INK, 1.4); for (let i = 0; i < 5; i++) P(c, [0.4 + i * 2.5, -29.6 - i * 0.16, 1.5 + i * 2.5, -26.6, 2.6 + i * 2.5, -29.8 - i * 0.16], BONE, INK, 0.6); for (let i = 0; i < 3; i++) P(c, [2.4 + i * 3, -25 + chew, 3.4 + i * 3, -27.6 + chew, 4.4 + i * 3, -25.4 + chew], BONE, INK, 0.6);
      for (const [x, r] of [[1.6, 2.5], [8.4, 2.3]]) { E(c, x, -34.6, r, r, '#120e18', null); E(c, x + 0.4, -34.4, 1.2, 1.2, '#7af0c0', null); } P(c, [-1.6, -38.4, 4, -36.8], null, INK, 1.7, false); P(c, [11.6, -38.4, 6.4, -36.8], null, INK, 1.7, false); glow(c, 5, -34.4, 10, '#7af0c0', 0.35);
      P(c, [3, -22.6, -2.6, -25.4, -2.6, -19.6], '#7a2a2a', INK, 1.1); P(c, [3, -22.6, 8.6, -25.4, 8.6, -19.6], '#7a2a2a', INK, 1.1); E(c, 3, -22.6, 1.5, 1.6, '#a83a3a', INK, 0.9);
      c.save(); c.translate(0, -42); c.rotate(-0.16); RR(c, -9, -1.4, 18, 2.8, 1.2, '#17151f', INK, 1.3); RR(c, -5.6, -10, 11.2, 9.4, 1, '#17151f', INK, 1.5); P(c, [-5.4, -3, 5.4, -3], null, '#7a2a2a', 2, false); c.restore();
      limb(c, [11, -23, 18, -18, 18, -12 + w * 0.5], suit, 4.6); P(c, [18, -9, 24, -21 + w * 0.5], null, INK, 4.6, false); P(c, [18, -9, 24, -21 + w * 0.5], null, BONE, 2.4, false); E(c, 24.6, -22.4 + w * 0.5, 2.6, 2.3, BONE, INK, 1.2); E(c, 18.4, -11 + w * 0.5, 3, 3, sk, INK, 1.4); c.restore();
    },
    // gallows crow: knows everybody's last words, repeats them at bad moments
    gcrow(c, col, t) {
      const f = sin(t * 13), y = -20 + sin(t * 6.5) * 2, bl = '#2a2c40', dk = '#171826', hi = '#4c5878'; c.save(); c.translate(0, y);
      const wing = (s, q, fill) => { body(c, (k) => { k.moveTo(-3, -5); k.quadraticCurveTo(-6 * s, -14 - q * 12, -20 * s - 3, -13 - q * 15); k.lineTo(-17 * s - 3, -8 - q * 10); k.lineTo(-19 * s - 4, -5 - q * 8); k.lineTo(-14 * s - 3, -2 - q * 5); k.lineTo(-14 * s - 4, 2 - q * 3); k.quadraticCurveTo(-6, 4, 4, 1); }, fill, (k) => { line(k, [-3, -4, -16 * s - 3, -10 - q * 12], hi, 1.1); line(k, [-3, -1, -14 * s - 3, -4 - q * 7], hi, 0.9); }, 1.6); };
      wing(-0.8, f, dk); P(c, [-8, 0, -21, 1 + f, -19, 4 + f, -22, 6 + f, -7, 6], dk, INK, 1.5);
      for (const x of [0, 4]) { P(c, [x, 6, x - 1, 11], null, INK, 2, false); P(c, [x - 3, 12.4, x - 1, 11, x + 2, 12.6], null, '#a8842e', 1.4, false); }
      body(c, (k) => { k.moveTo(-10, 2); k.bezierCurveTo(-8, -8, 4, -10, 9, -5); k.bezierCurveTo(10, 4, 2, 9, -10, 2); }, bl, (k) => { E(k, 1, 5, 9, 3.4, dk, null); }, 1.7);
      body(c, (k) => { k.moveTo(3, -4); k.bezierCurveTo(1, -14, 9, -17, 13, -13); k.quadraticCurveTo(16, -9, 11, -3); }, bl, (k) => { E(k, 7, -13, 4, 1.6, hi, null); }, 1.7); P(c, [13, -13.4, 24, -8.4, 13.4, -8.2], '#c9a24a', INK, 1.3); P(c, [13.4, -8.6, 20.6, -7 + Math.abs(f) * 1.4, 12.6, -6], '#a07a30', INK, 1.1);
      E(c, 10.4, -11.4, 2.2, 2.2, '#120e18', null); E(c, 10.8, -11.4, 1.3, 1.3, '#7af0c0', null); glow(c, 10.8, -11.4, 8, '#7af0c0', 0.5);
      P(c, [2.4, -5.6, 11, -1.6], null, INK, 3.8, false); P(c, [2.4, -5.6, 11, -1.6], null, '#c9b48a', 2, false); P(c, [8, -2.6, 7, 6], null, INK, 3, false); P(c, [8, -2.6, 7, 6], null, '#c9b48a', 1.5, false); wing(1, f, bl); c.restore();
    },
    // ---------------------------------------------------------------- the five guardians
    // the Carrion Mother: a crown of ribs, a stolen cloak, and the brood that lives in it
    ratmother(c, col, t) {
      const d = shade(col, 0.52), dk = shade(col, 0.34), pink = '#9c625c', b = sin(t * 2.4), w = sin(t * 5) * 1.2;
      curve(c, (k) => { k.moveTo(-15, -5); k.bezierCurveTo(-30, 2, -30, -12, -23, -13 + b); k.bezierCurveTo(-17, -14, -18, -5, -27, -3); }, pink, 3); 
      body(c, (k) => { k.moveTo(-19, -1); k.bezierCurveTo(-26, -20, -17, -35 + b, -3, -35 + b); k.bezierCurveTo(3, -35 + b, 6, -26, 5, -1); k.lineTo(0, -3); k.lineTo(-4, 0.6); k.lineTo(-9, -2.6); k.lineTo(-14, 1); }, '#4c2238', (k) => { E(k, -18, -12, 7, 20, '#331626', null); for (const x of [-14, -8, -2]) line(k, [x + 4, -30, x, -2], '#331626', 1.2); line(k, [-24, -4.6, -16, -6.6, -9, -5.4, -2, -7, 6, -5], '#b08a3a', 1.6); });
      body(c, (k) => { k.moveTo(-9, -1.4); k.bezierCurveTo(-14, -14, -8, -29, 4, -29 + b); k.bezierCurveTo(16, -28 + b, 19, -12, 13, -1.4); k.quadraticCurveTo(2, 2, -9, -1.4); }, d, (k) => { E(k, 4.6, -8, 9, 11 + b * 0.5, shade(col, 0.74), null); for (let i = 0; i < 4; i++) line(k, [-1 + i * 3.4, -5 - (i % 2) * 5, 0.4 + i * 3.4, -3 - (i % 2) * 5, 2 + i * 3.4, -5 - (i % 2) * 5], dk, 0.9); E(k, -10, -10, 5, 14, dk, null); line(k, [10, -20, 13, -12], '#8a1c22', 1.4); line(k, [7.4, -20, 10, -13], '#8a1c22', 1.1); });
      E(c, -5, -0.8, 6, 2.8, pink, INK, 1.6); E(c, 11, -0.8, 6, 2.8, pink, INK, 1.6); claws(c, -1.4, -0.6, 2.4, 1.8, 3, BONE, 2); claws(c, 14.6, -0.6, 2.4, 1.8, 3, BONE, 2);
      for (let i = 0; i < 6; i++) { const a = -0.3 - i * 0.44; P(c, [2 + cos(a) * 9, -27 + b + sin(a) * 5, 2 + cos(a + 0.2) * 17, -28 + b + sin(a + 0.2) * 11, 2 + cos(a - 0.45) * 9, -27 + b + sin(a - 0.45) * 5], shade(d, 0.8), INK, 1.3); }
      E(c, 0.6, -45 + b, 5.6, 6.4, d, INK, 1.9); E(c, 1, -44.4 + b, 3, 4, pink, null); P(c, [-4.6, -47 + b, -1.4, -45.6 + b, -4.8, -43.6 + b], '#4c4a52', null);
      body(c, (k) => { k.moveTo(-1, -31 + b); k.bezierCurveTo(-3, -43 + b, 7, -47 + b, 14, -42 + b); k.quadraticCurveTo(23, -37 + b, 29.6, -30.6 + b); k.quadraticCurveTo(29.6, -26 + b, 22, -25.6 + b); k.quadraticCurveTo(7, -20 + b, -1, -31 + b); }, shade(d, 1.12), (k) => { E(k, 15, -23.6 + b, 15, 4.4, dk, null); E(k, 8, -42 + b, 6, 2, shade(col, 0.8), null); line(k, [18, -38 + b, 22, -32 + b], '#8a1c22', 1.1); }); E(c, 13.4, -45.4 + b, 4.6, 5.4, shade(d, 1.05), INK, 1.8); E(c, 13.8, -44.8 + b, 2.3, 3.2, pink, null);
      P(c, [19.4, -26 + b, 20.4, -19 + b, 22, -25.8 + b], BONE, INK, 1); P(c, [22.4, -26 + b, 23.6, -19.8 + b, 25, -26 + b], BONE, INK, 1); E(c, 29.4, -30.4 + b, 2.2, 1.9, pink, INK, 1.2); for (const k of [-1, 0, 1]) line(c, [21, -28.6 + b, 13, -28.4 + b + k * 3], 'rgba(235,225,215,0.5)', 0.7); P(c, [8.6, -36.6 + b, 15.6, -33.4 + b, 10, -32.4 + b], '#ffd23a', INK, 1.1); E(c, 11.6, -33.8 + b, 0.7, 1.1, INK, null); P(c, [18.6, -33.4 + b, 23.4, -34.6 + b, 20.6, -31.4 + b], '#ffd23a', INK, 1.1); glow(c, 15, -33.6 + b, 10, '#ffb03a', 0.32);
      for (let i = 0; i < 5; i++) { const x = 1.6 + i * 3.1, y = -45.4 + b - sin((i + 0.5) / 5 * Math.PI) * 1.6, h = [6, 9, 12, 9, 6][i]; body(c, (k) => { k.moveTo(x - 1.5, y); k.quadraticCurveTo(x - 2 + (i - 2) * 0.8, y - h * 0.6, x + (i - 2) * 1.5, y - h); k.quadraticCurveTo(x + 1.6 + (i - 2) * 0.8, y - h * 0.5, x + 1.5, y); }, BONE, null, 1.2); } body(c, (k) => { k.moveTo(-0.6, -46.6 + b); k.quadraticCurveTo(7.6, -49.6 + b, 16, -46 + b); k.lineTo(15.6, -42.8 + b); k.quadraticCurveTo(7.6, -46 + b, -0.4, -43 + b); }, '#c89a34', (k) => { E(k, 7.6, -46.8 + b, 1.7, 1.6, '#c0283a', INK, 0.8); }, 1.5);
      limb(c, [-4, -22, -2, -14, 6, -12 + w], d, 3.4); limb(c, [13, -22, 19, -16, 14, -11.6 - w], d, 3.4); claws(c, 5, -11.6 + w, 0.6, 5, 3, BONE, 2.2); claws(c, 15, -11 - w, -0.6, 5, 3, BONE, 2.2);
      for (const [x, y, k] of [[-14, -4, 0], [-17, -13, 1], [-12, -27, 2]]) { const pop = Math.max(0, sin(t * 1.3 + k * 2.1)) * 2; E(c, x, y - pop, 3.8, 3.2, dk, INK, 1.3); E(c, x - 2, y - 3.4 - pop, 1.4, 1.5, pink, INK, 0.8); E(c, x + 1.8, y - 3.4 - pop, 1.4, 1.5, pink, INK, 0.8); E(c, x - 0.8, y - 0.4 - pop, 0.8, 0.8, '#ff5a3a', null); E(c, x + 1.8, y - 0.4 - pop, 0.8, 0.8, '#ff5a3a', null); }
    },
    // Knoll the Overgrown: a gardener under his own bed
    knoll(c, col, t) {
      const b = sin(t * 2.2), w = sin(t * 2.2 + 1), d = shade(col, 0.72), moss = '#4e6a3a', md = '#374c2b', sk = '#b0a27e', dun = '#6a553c', dud = '#47392a';
      for (const [x, k] of [[-8, -1], [8, 1]]) { limb(c, [x * 0.8, -12, x, -3], dud, 7); for (const q of [-1, 0, 1]) curve(c, (j) => { j.moveTo(x, -2); j.quadraticCurveTo(x + q * 5, -2, x + q * 7 + k * 2, 1); }, dud, 1.4); }
      limb(c, [22, 1, 27, -43 + b], WOOD, 2.6); for (const q of [-4.4, 0, 4.4]) limb(c, [27 + q, -44 + b, 28 + q, -57 + b], '#a4acba', 1.4); limb(c, [22.4, -43.6 + b, 31.6, -43.6 + b], '#a4acba', 1.8);
      limb(c, [-14, -28 + b, -22, -19 - w, -20, -9 - w], md, 6); for (const q of [-1, 0, 1]) limb(c, [-20, -9 - w, -21 + q * 3.4, -3 - w], sk, 1.5);
      body(c, (k) => { k.moveTo(-13, -5); k.bezierCurveTo(-22, -18, -18, -35 + b, -4, -38 + b); k.bezierCurveTo(12, -40 + b, 21, -29, 16, -14); k.lineTo(13, -5); k.quadraticCurveTo(0, -1, -13, -5); }, dun, (k) => { E(k, -14, -12, 9, 20, dud, null); line(k, [-6, -30, -5, -8], dud, 1.3); P(k, [-24, -42, 22, -42, 18, -26, 12, -29, 8, -22, 2, -28, -4, -21, -9, -27, -15, -19, -22, -24], moss, INK, 1.3); for (const [x, y] of [[-12, -30], [-3, -33], [9, -32], [4, -27]]) line(k, [x - 1.6, y, x, y - 2.6, x + 1.6, y], '#7a9a54', 1); RR(k, 2, -17, 9, 8, 1.4, dud, INK, 1.2); });
      curve(c, (k) => { k.moveTo(-12, -8); k.bezierCurveTo(-4, -16, 4, -4, 14, -12); }, '#5c7a40', 1.4); for (const [x, y] of [[-6, -11.6], [3, -9], [10, -10]]) P(c, [x, y, x - 1, y - 4.6, x + 3, y - 3], '#7a9a54', INK, 0.9);
      cap(c, -15, -33 + b, 7, d, -0.5); cap(c, -19, -25 + b, 4.4, d, -0.8); cap(c, 14.6, -34 + b, 4.6, d, 0.5); P(c, [3.6, -16, 6, -21, 8.4, -16], '#e8d8b0', INK, 0.9);
      E(c, 5, -37 + b, 9.4, 9, sk, INK, 2); E(c, 8, -34 + b, 2.6, 2.2, '#c08a70', INK, 1.2); E(c, 2.4, -38.4 + b, 2.6, 2.3, '#1c1612', null); E(c, 9.8, -39 + b, 2.2, 2.1, '#1c1612', null); E(c, 2.8, -38.2 + b, 1.2, 1.2, '#c8ff6a', null); E(c, 10, -38.8 + b, 1.1, 1.1, '#c8ff6a', null); glow(c, 6.4, -38.6 + b, 10, '#b8ff5a', 0.36);
      body(c, (k) => { k.moveTo(-3.6, -35 + b); k.quadraticCurveTo(5, -30 + b, 14, -34.4 + b); k.quadraticCurveTo(15.6, -24 + b, 11, -17 + b + w); k.quadraticCurveTo(9, -21 + b, 7, -14 + b + w); k.quadraticCurveTo(4, -20 + b, 1, -16.6 + b + w); k.quadraticCurveTo(-4, -24 + b, -3.6, -35 + b); }, moss, (k) => { for (const x of [0, 4, 8, 12]) line(k, [x, -32 + b, x - 0.6, -20 + b], md, 1.1); line(k, [4, -29.6 + b, 9.4, -29.8 + b], '#1c1612', 1.8); });
      cap(c, 3.4, -46.6 + b, 17.4, d, 0.06 + w * 0.015, shade(col, 1.3)); cap(c, -6, -60 + b, 4.6, d, -0.25); cap(c, 11, -60 + b, 3.4, d, 0.3); for (const x of [-10, 15]) line(c, [x, -44 + b, x - 0.6, -39 + b + w], '#7a9a54', 1.2);
      limb(c, [14, -28 + b, 22, -25 + b, 24.4, -21 + b], moss, 5.4); E(c, 24.6, -20.6 + b, 3.8, 3.6, sk, INK, 1.6); for (let i = 0; i < 4; i++) { const q = (t * 0.3 + i / 4) % 1; E(c, -12 + i * 9 + sin(t + i * 2) * 4, -44 - q * 18, 1.1, 1.1, `rgba(230,200,255,${0.8 * (1 - q)})`, null); }
    },
    // Foreman Brack: the seam grew over him and he kept the shift running
    brack(c, col, t) {
      const b = sin(t * 2.4), w = sin(t * 4) * 1.2, sh = shade(col, 0.82), dk = shade(col, 0.4), coat = '#4a4048', sk = '#c89878';
      for (const s of [-1, 1]) { limb(c, [s * 6, -12, s * 9, -3], '#342c36', 6.4); body(c, (k) => { k.moveTo(s * 9 - 6, 1); k.lineTo(s * 9 - 5, -5); k.lineTo(s * 9 + 4, -5); k.quadraticCurveTo(s * 9 + 8, -3, s * 9 + 8, 1); }, '#2a2024', null, 1.8); gem(c, s * 6 - 4, -8, 2.2, 7, s * 0.5 - 0.3, sh, 1.2); }
      gem(c, -15, -22 + b, 5, 20, -1.05, sh); gem(c, -13, -28 + b, 5.6, 25, -0.62, sh); gem(c, 10, -32 + b, 4.4, 17, 0.62, shade(col, 0.66)); gem(c, -5, -34 + b, 6, 27, -0.22, sh); gem(c, 3.4, -34 + b, 4.6, 20, 0.2, shade(col, 0.7)); glow(c, -5, -42 + b, 24, col, 0.3);
      // the pick arm
      c.save(); c.translate(-19, -13 + b); c.rotate(-0.5 + w * 0.05); limb(c, [0, 12, 0, -18], WOOD, 2.8); body(c, (k) => { k.moveTo(-13, -12); k.quadraticCurveTo(0, -25, 13, -13); k.quadraticCurveTo(0, -19, -13, -12); }, '#9aa2b2', null, 1.8); c.restore(); limb(c, [-12, -27 + b, -19, -21 + b, -18, -13 + b], coat, 5.4); E(c, -18, -12.4 + b, 3.8, 3.8, sk, INK, 1.7);
      body(c, (k) => { k.moveTo(-13, -8); k.bezierCurveTo(-19, -20, -16, -34 + b, -4, -36 + b); k.bezierCurveTo(10, -37 + b, 18, -29 + b, 15, -17); k.lineTo(13, -8); k.quadraticCurveTo(0, -4, -13, -8); }, coat, (k) => {
        E(k, -14, -14, 7, 16, '#352d36', null); P(k, [-1, -36, 8, -36, 9, -6, -2, -6], '#7a4a34', INK, 1.2); for (const y of [-26, -20, -14]) E(k, 3.4, y, 1.1, 1.1, '#d8b050', INK, 0.7);
        P(k, [20, -40, 6, -40, 9, -30, 5, -24, 11, -19, 9, -10, 20, -4], sh, INK, 1.4); P(k, [9, -30, 16, -34, 15, -22], shade(col, 1.35), null); P(k, [5, -24, 11, -19, 15, -22], shade(col, 1.1), null); P(k, [11, -19, 9, -10, 18, -8], dk, null); line(k, [-20, -10.6, 9, -10.6], '#241a16', 3.6); }); RR(c, -1.6, -13, 5.4, 5, 1, '#c8a050', INK, 1.2);
      // the arm that is no arm any more
      c.save(); c.translate(17, -26 + b); c.rotate(0.12 + w * 0.05); gem(c, 0, 2, 5, 12, 0.7, sh); P(c, [-3, -2, 5, -4, 10, 6, 3, 10, -4, 5], shade(col, 0.6), INK, 1.8); P(c, [-3, -2, 5, -4, 2, 4], shade(col, 1.2), null); c.translate(8, 9); const o = 0.16 + Math.max(0, sin(t * 3)) * 0.26;
      c.save(); c.rotate(-o); P(c, [-4, 0, 1, -11, 13, -13, 20, -5, 10, -5, 5, 1], sh, INK, 1.9); P(c, [-3, -1, 1, -10, 12, -12, 6, -6], shade(col, 1.4), null); for (let i = 0; i < 3; i++) P(c, [8 + i * 3.6, -5, 9.6 + i * 3.6, -1.6, 11 + i * 3.6, -5], shade(col, 1.6), INK, 0.8); c.restore();
      c.save(); c.rotate(o); P(c, [-4, 1, 5, 2, 12, 2, 19, 3, 11, 11, 0, 10], shade(col, 0.66), INK, 1.9); P(c, [-2, 2, 12, 3, 6, 6], sh, null); c.restore(); c.restore();
      E(c, 3, -39 + b, 9, 8.8, sk, INK, 2); P(c, [-6, -44 + b, 0, -42 + b, -1, -36 + b, -4, -32 + b, -8, -36 + b], sh, INK, 1.3); P(c, [-6, -43 + b, -1.4, -41.6 + b, -5, -36 + b], shade(col, 1.4), null);
      body(c, (k) => { k.moveTo(-5, -37 + b); k.quadraticCurveTo(3, -34 + b, 11.6, -37.4 + b); k.quadraticCurveTo(13, -26 + b, 5, -22.6 + b); k.quadraticCurveTo(-4, -26 + b, -5, -37 + b); }, '#5a4438', (k) => { for (const x of [-2, 2, 6, 9]) line(k, [x, -34 + b, x + 0.6, -26 + b], '#3c2c24', 1.1); line(k, [1.6, -32.6 + b, 7.4, -32.8 + b], INK, 1.7); }, 1.7); body(c, (k) => { k.moveTo(4.4, -36.6 + b); k.quadraticCurveTo(10, -36.8 + b, 13.6, -32.6 + b); k.quadraticCurveTo(8, -32.6 + b, 4.4, -34.4 + b); k.quadraticCurveTo(0, -32.4 + b, -4.6, -32.6 + b); k.quadraticCurveTo(-1, -36.8 + b, 4.4, -36.6 + b); }, '#6e5444', null, 1.2);
      line(c, [-2.6, -43 + b, 3, -40.8 + b], INK, 2.3); line(c, [6, -40.8 + b, 11, -43 + b], INK, 2.3); E(c, 0.8, -39.6 + b, 1.6, 1.4, '#ffe9a8', INK, 0.8); E(c, 8.4, -39.6 + b, 1.5, 1.4, '#ffe9a8', INK, 0.8); glow(c, 4.6, -39.6 + b, 8, '#ffb03a', 0.3);
      body(c, (k) => { k.moveTo(-6.6, -43 + b); k.quadraticCurveTo(-6, -53 + b, 3.6, -53 + b); k.quadraticCurveTo(13, -53 + b, 13.4, -43 + b); k.quadraticCurveTo(3, -46.4 + b, -6.6, -43 + b); }, '#8f7230', (k) => { E(k, -5, -45 + b, 5, 7, '#66501e', null); }, 1.9); line(c, [-8, -42.8 + b, 3, -45.6 + b, 15, -42.8 + b], INK, 3.8); line(c, [-7.6, -43 + b, 3, -45.8 + b, 14.6, -43 + b], '#b08c3c', 1.7); E(c, 6.6, -48.6 + b, 3.4, 3.4, '#fff0b8', INK, 1.4); glow(c, 7, -48.6 + b, 18, '#ffe08a', 0.5);
    },
    // Corvin the Ink Shade: collar, spectacles, and a very long memory
    corvin(c, col, t) {
      const b = sin(t * 2), w = sin(t * 3), d = shade(col, 0.52), dk = shade(col, 0.27), ink = '#0d0c1a', pg = '#e2d6b6';
      for (let i = 0; i < 5; i++) { const a = t * 0.8 + (i / 5) * TAU; if (sin(a) < 0) { c.save(); c.translate(cos(a) * 25, -27 + b + sin(a) * 7); c.rotate(sin(a * 2) * 0.4); P(c, [-3.4, -4.4, 3, -5, 3.6, 4, -3, 4.6], shade(pg, 0.6), INK, 1.1); c.restore(); } }
      E(c, 0, 0, 20, 5.4, ink, null); for (let i = 0; i < 4; i++) { const q = -15 + i * 10; curve(c, (k) => { k.moveTo(q * 0.6, -6); k.quadraticCurveTo(q, -1, q * 1.3 + sin(t * 3 + i) * 3, -2 - Math.abs(sin(t * 3 + i)) * 3); }, ink, 2); }
      const g = c.createLinearGradient(0, -34, 0, 0); g.addColorStop(0, d); g.addColorStop(0.7, dk); g.addColorStop(1, ink);
      limb(c, [-9, -31 + b, -18, -24 - w, -17, -15 - w], d, 4.6);
      body(c, (k) => { k.moveTo(-9, -35 + b); k.bezierCurveTo(-13, -22, -11, -12, -18 + w, 0); k.quadraticCurveTo(-12, -4, -9, 1.6); k.quadraticCurveTo(-4, -4, 0, 1); k.quadraticCurveTo(5, -4, 9, 1.6); k.quadraticCurveTo(12, -4, 18 - w, 0); k.bezierCurveTo(12, -12, 14, -22, 10, -35 + b); }, g, (k) => { P(k, [-3, -36, 5, -36, 7, 3, -4, 3], shade(d, 1.25), null); line(k, [-3, -34, -4, 2], ink, 1.2); line(k, [5, -34, 7, 2], ink, 1.2); for (const y of [-29, -24.6, -20.2, -15.8]) E(k, 1.2, y + b, 1.1, 1.1, '#c8b46a', INK, 0.6); E(k, -14, -14, 6, 18, 'rgba(8,7,18,0.5)', null); });
      line(c, [-6, -33 + b, 0, -22 + b, 6, -33 + b], '#c8b46a', 1.5); E(c, 0, -20.4 + b, 2.5, 2.9, '#c8b46a', INK, 1.1); E(c, 0, -20.4 + b, 1.1, 1.4, '#9be8ff', null);
      body(c, (k) => { k.moveTo(-6, -33 + b); k.quadraticCurveTo(-15, -38 + b, -15, -49 + b); k.quadraticCurveTo(-7, -46 + b, 0, -41 + b); k.quadraticCurveTo(8, -46 + b, 16, -48 + b); k.quadraticCurveTo(16, -38 + b, 7, -33 + b); }, dk, (k) => { line(k, [-13, -46 + b, -5, -35 + b], d, 1.6); line(k, [14.4, -45.6 + b, 6.4, -35 + b], d, 1.6); }, 1.9);
      body(c, (k) => { k.moveTo(-6.6, -46 + b); k.bezierCurveTo(-7, -56 + b, 9, -57 + b, 9.4, -46 + b); k.quadraticCurveTo(9.4, -39 + b, 4.6, -34 + b); k.lineTo(0.6, -33.6 + b); k.quadraticCurveTo(-5.6, -38 + b, -6.6, -46 + b); }, shade(col, 0.98), (k) => { E(k, -6, -42 + b, 4.4, 9, shade(col, 0.68), null); }, 1.9);
      body(c, (k) => { k.moveTo(-7.4, -42 + b); k.quadraticCurveTo(-11, -55 + b, -1, -59 + b); k.quadraticCurveTo(-1, -56 + b, 3, -57.6 + b); k.quadraticCurveTo(11, -57 + b, 10.4, -48 + b); k.quadraticCurveTo(6, -53 + b, 0, -52 + b); k.quadraticCurveTo(-5, -50 + b, -7.4, -42 + b); }, ink, (k) => { line(k, [-6, -52 + b, 0, -56 + b], shade(col, 0.8), 1.2); }, 1.6);
      for (const x of [-1.4, 6]) { E(c, x, -45.4 + b, 3.1, 3.1, '#d8f4ff', '#c8b46a', 1.4); E(c, x + 0.5, -45.2 + b, 1, 1.4, ink, null); } line(c, [1.8, -45.6 + b, 2.8, -45.6 + b], '#c8b46a', 1.3); glow(c, 2.4, -45.4 + b, 10, '#9be8ff', 0.18); line(c, [-4.4, -50 + b, 1.2, -48.8 + b], ink, 1.6); line(c, [4, -48.8 + b, 9, -50.4 + b], ink, 1.6);
      line(c, [0.4, -38.8 + b, 5, -39.2 + b], ink, 1.5); line(c, [-1.2, -42 + b, -1.8, -36 + b - w], ink, 1.3); line(c, [6.4, -42 + b, 6.6, -38 + b + w], ink, 1.3);
      c.save(); c.translate(-17, -15 - w); c.rotate(-0.12); P(c, [-9, -4, 0, -1, 0, 9, -9, 6], shade(pg, 0.86), INK, 1.5); P(c, [0, -1, 9, -4, 9, 6, 0, 9], pg, INK, 1.5); for (let i = 0; i < 3; i++) { line(c, [-7, -1 + i * 2.2, -2, 0.6 + i * 2.2], '#4a3a4a', 0.9); line(c, [2, 0.8 + i * 2.2, 7, -0.8 + i * 2.2], '#4a3a4a', 0.9); } c.restore();
      limb(c, [10, -31 + b, 18, -29 + b + w, 21, -24 + b + w], d, 4.6); E(c, 21.6, -23.4 + b + w, 2.9, 2.8, shade(col, 0.98), INK, 1.5); body(c, (k) => { const y = b + w; k.moveTo(19, -15 + y); k.quadraticCurveTo(21, -37 + y, 33, -48 + y); k.quadraticCurveTo(35, -36 + y, 27, -27 + y); k.quadraticCurveTo(23, -21 + y, 19, -15 + y); }, '#efeafc', (k) => { const y = b + w; line(k, [19, -15 + y, 32, -45 + y], '#8a84a4', 1.1); }, 1.6); E(c, 18.8, -13.6 + b + w, 1.3, 2, ink, null);
      for (let i = 0; i < 5; i++) { const a = t * 0.8 + (i / 5) * TAU; if (sin(a) >= 0) { c.save(); c.translate(cos(a) * 25, -27 + b + sin(a) * 7); c.rotate(sin(a * 2) * 0.4); P(c, [-3.8, -4.8, 3.4, -5.4, 4, 4.4, -3.4, 5], pg, INK, 1.2); for (let k = 0; k < 3; k++) line(c, [-2, -2.6 + k * 2.2, 2.2 - (k % 2), -2.8 + k * 2.2], '#4a3a4a', 0.8); c.restore(); } }
    },
    // Wolfram: a hundred years at one gate
    king(c, col, t) {
      const b = sin(t * 2.2), w = sin(t * 1.7) * 1.6, st = '#5c6374', dk = '#3b4050', hi = '#97a0b4', cl = shade(col, 0.36), cd = shade(col, 0.22), eye = col === '#7f86b8' ? '#c79aff' : shade(col, 1.5);
      body(c, (k) => { k.moveTo(-10, -37 + b); k.bezierCurveTo(-18, -24, -17, -12, -24 + w, 0); k.lineTo(-18 + w, -3); k.lineTo(-13 + w * 0.6, 1.4); k.lineTo(-8, -3); k.lineTo(-2, 1); k.lineTo(5, -3); k.lineTo(10, 1.4); k.lineTo(14, -3); k.lineTo(19 + w * 0.4, 0); k.bezierCurveTo(15, -12, 16, -24, 11, -37 + b); }, cd, (k) => { for (const x of [-14, -7, 9]) line(k, [x * 0.7, -34, x * 1.25, 0], shade(col, 0.13), 1.6); }, 2.1);
      for (const s of [-1, 1]) { RR(c, s * 6 - 4, -14, 8, 11, 2, dk, INK, 1.8); E(c, s * 6 + 0.6, -12.6, 4.2, 3, st, INK, 1.4); P(c, [s * 6 - 4.6, 1, s * 6 - 4, -3.6, s * 6 + 4, -3.6, s * 6 + 7.4, 1], st, INK, 1.7); }
      limb(c, [-11, -32 + b, -17, -24 + b, -14.6, -16 + b], dk, 4.8); E(c, -14.4, -15 + b, 3.8, 3.7, st, INK, 1.7);
      body(c, (k) => { k.moveTo(-9, -13 + b * 0.5); k.bezierCurveTo(-14, -22, -14, -33 + b, -9, -37 + b); k.lineTo(10, -37 + b); k.bezierCurveTo(15, -33 + b, 14, -22, 10, -13 + b * 0.5); k.quadraticCurveTo(0, -10, -9, -13 + b * 0.5); }, st, (k) => { E(k, -12, -23, 8, 17, dk, null); k.beginPath(); k.ellipse(6, -31 + b, 2.6, 5, -0.35, 0, TAU); k.fillStyle = hi; k.fill(); line(k, [0.8, -38, 0.8, -10], dk, 1.4); line(k, [-10, -20 + b, 0.8, -17 + b, 12, -20 + b], dk, 1.4); for (const [x, y] of [[-5, -27], [8, -23], [-3, -15]]) line(k, [x, y, x + 3, y + 3], '#7a5038', 1.5); });
      // the lantern of the Watch, cut into the breastplate
      P(c, [-2.6, -30 + b, 0.8, -33.6 + b, 4.2, -30 + b, 3.2, -23.6 + b, -1.6, -23.6 + b], '#1a1626', INK, 1.3); E(c, 0.8, -27 + b, 1.3, 2.2, eye, null); glow(c, 0.8, -27 + b, 7, eye, 0.5);
      P(c, [-7.4, -14 + b * 0.5, 9, -14 + b * 0.5, 8, -2, 5, -5.4, 1.6, -0.6, -2, -5, -6, -1.6], cl, INK, 1.7); line(c, [-7.2, -12 + b * 0.5, 8.8, -12 + b * 0.5], '#a8925a', 1.6);
      // beard and helm
      body(c, (k) => { k.moveTo(-5, -41 + b); k.lineTo(8, -41 + b); k.quadraticCurveTo(10, -31 + b, 6, -24 + b + w * 0.4); k.quadraticCurveTo(4, -28 + b, 2.4, -20.6 + b + w * 0.4); k.quadraticCurveTo(-1, -28 + b, -3, -25 + b + w * 0.4); k.quadraticCurveTo(-7, -33 + b, -5, -41 + b); }, '#b9bcc8', (k) => { for (const x of [-2.4, 1, 4.4]) line(k, [x, -39 + b, x + 0.6, -27 + b], '#878b9c', 1.1); }, 1.6);
      body(c, (k) => { k.moveTo(-10, -39 + b); k.bezierCurveTo(-13, -54 + b, -5, -58 + b, 1, -58 + b); k.bezierCurveTo(10, -58 + b, 14, -50 + b, 12, -39 + b); k.lineTo(8.6, -36 + b); k.lineTo(7.4, -43 + b); k.lineTo(-4, -43 + b); k.lineTo(-5, -36 + b); }, st, (k) => { E(k, -10, -46 + b, 6, 13, dk, null); k.beginPath(); k.ellipse(5, -53.6 + b, 3.6, 1.8, 0.4, 0, TAU); k.fillStyle = hi; k.fill(); }, 2); P(c, [-6, -48 + b, 11, -48.4 + b, 10, -42.6 + b, 3.6, -44 + b, 2.6, -39.6 + b, 1.2, -44 + b, -5, -42.4 + b], '#07060c', INK, 1.1); P(c, [-3.4, -46.4 + b, 0.6, -44.4 + b, -3, -44.2 + b], eye, null); P(c, [8.8, -46.8 + b, 4.4, -44.6 + b, 8.2, -44.4 + b], eye, null); glow(c, 2.6, -45.4 + b, 11, eye, 0.55);
      for (let i = 0; i < 5; i++) { const x = -8.6 + i * 4.9, y = -51.6 + b - [0, 2.4, 3.2, 2.4, 0][i], h = [8, 9, 12.6, 9, 8][i], k0 = (i - 2) * 0.7; if (i !== 1) P(c, [x - 1.9, y + 1, x + k0, y - h, x + 1.9, y + 1], '#7c8498', INK, 1.4); else P(c, [x - 1.9, y + 1, x - 1.6, y - 4, x + 0.4, y - 2.6, x + 1.9, y + 1], '#7c8498', INK, 1.4); } body(c, (k) => { k.moveTo(-11, -52 + b); k.quadraticCurveTo(1, -56.4 + b, 12.6, -52 + b); k.lineTo(12.4, -48.4 + b); k.quadraticCurveTo(1, -52.6 + b, -10.8, -48.4 + b); }, '#7c8498', null, 1.5);
      for (const x of [-11.6, 12.4]) { body(c, (k) => { k.moveTo(x - 7, -30 + b); k.quadraticCurveTo(x - 7, -39 + b, x, -39 + b); k.quadraticCurveTo(x + 7, -39 + b, x + 7, -30 + b); k.quadraticCurveTo(x, -27.6 + b, x - 7, -30 + b); }, st, (k) => { E(k, x - 5, -30 + b, 5, 7, dk, null); line(k, [x - 5, -33 + b, x + 6, -33 + b], dk, 1.2); }, 1.8); P(c, [x - 1.8, -38 + b, x + (x > 0 ? 2 : -2), -44 + b, x + 1.8, -38 + b], hi, INK, 1.1); }
      // the staff he has leaned on for a century
      limb(c, [21, 1, 21, -44 + b], '#4d4456', 2.4); P(c, [21, -44 + b, 21, -62 + b, 29, -64 + b, 31, -59 + b], null, INK, 4.6, false); P(c, [21, -44 + b, 21, -62 + b, 29, -64 + b, 31, -59 + b], null, '#4d4456', 2.2, false); c.save(); c.translate(31, -59 + b); c.rotate(sin(t * 1.9) * 0.12); P(c, [-6, 5, 0, 0, 6, 5], '#2f3140', INK, 1.5); RR(c, -5, 5, 10, 13, 1.6, '#241d38', INK, 1.7); flame(c, 0, 16, 0.85, '#b78cff', t); line(c, [-1.8, 5, -1.8, 18], INK, 0.9); line(c, [1.8, 5, 1.8, 18], INK, 0.9); P(c, [-6, 18, 6, 18, 4, 21, -4, 21], '#2f3140', INK, 1.4); glow(c, 0, 11, 24, '#b78cff', 0.55); c.restore();
      limb(c, [12, -31 + b, 19, -28 + b, 21, -24 + b], dk, 4.8); E(c, 21, -23.6 + b, 3.9, 3.8, st, INK, 1.7);
    },
  };
  /** How far a jaw hangs open. */
  function abs(t) { return Math.abs(sin(t * 4)) * 1.8; }
  function limbSoft(c, pts, col) { P(c, pts, null, rgba(INK, 0.75), 5.4, false); P(c, pts, null, col, 2.8, false); }
  return S;
}
