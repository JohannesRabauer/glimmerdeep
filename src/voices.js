// Glimmerdeep – throats. Every kind of monster and every hero gets a voice made of a humming string, breath, a growl and a mouth that shapes both. No recordings.
// f: pitch at the start, in the middle, at the end. d: seconds. w: wave. g: growl [how fast, how deep]. b: breath. m: the mouth, [frequency, sharpness, strength] each. n: how often in a row, gap: how far apart. x: how rough. v: how loud. add: what else can be heard, [kind, frequency, seconds, strength, delay].
const V = {
  puff: { f: [700, 1250, 500], d: 0.16, w: 'sine', b: 0.3, m: [[1200, 2, 1], [2600, 3, 0.5]], v: 0.4 },
  rat: { f: [1500, 2100, 1300], d: 0.13, w: 'sawtooth', g: [55, 0.5], b: 0.25, m: [[1900, 5, 1], [3400, 6, 0.7]], n: 2, gap: 0.1, v: 0.5 },
  bat: { f: [3200, 4300, 2700], d: 0.06, w: 'sawtooth', b: 0.5, m: [[3700, 6, 1], [5600, 5, 0.5]], n: 4, gap: 0.055, v: 0.42 },
  spider: { f: [210, 160, 120], d: 0.34, w: 'square', g: [38, 0.95], b: 1.5, m: [[2800, 1.5, 1], [5200, 2, 0.8]], v: 0.42, add: [['click', 2600, 0.02, 0.5, 0], ['click', 2100, 0.02, 0.5, 0.07], ['click', 2900, 0.02, 0.5, 0.12]] },
  shroom: { f: [120, 95, 66], d: 0.6, w: 'sawtooth', g: [17, 0.6], b: 0.7, m: [[380, 4, 1], [820, 5, 0.6]], x: 3, v: 0.75 },
  spitter: { f: [180, 240, 90], d: 0.42, w: 'sawtooth', g: [26, 0.9], b: 0.8, m: [[520, 3, 1], [1250, 5, 0.5]], x: 2, v: 0.6, add: [['drop', 340, 0.09, 0.4, 0.12], ['drop', 460, 0.08, 0.35, 0.22]] },
  blob: { f: [90, 170, 70], d: 0.36, w: 'sine', g: [13, 0.8], b: 0.2, m: [[320, 3, 1.2], [700, 6, 0.5]], v: 0.85, add: [['drop', 210, 0.12, 0.6, 0.02], ['drop', 300, 0.1, 0.5, 0.13], ['drop', 180, 0.14, 0.5, 0.24]] },
  beetle: { f: [230, 260, 190], d: 0.36, w: 'square', g: [31, 1], b: 0.6, m: [[1500, 4, 1], [2700, 5, 0.8]], v: 0.42, add: [['click', 1700, 0.03, 0.4, 0]] },
  crystal: { f: [64, 58, 44], d: 0.75, w: 'sawtooth', g: [22, 0.8], b: 1.4, m: [[240, 2, 1.2], [600, 3, 0.6]], x: 5, v: 0.8, add: [['ring', 1870, 0.4, 0.16, 0.03], ['ring', 2630, 0.3, 0.1, 0.12]] },
  shardling: { f: [1300, 1700, 900], d: 0.2, w: 'triangle', g: [44, 0.7], b: 0.4, m: [[1800, 3, 1], [4200, 5, 0.5]], v: 0.4, add: [['ring', 3100, 0.3, 0.16, 0], ['ring', 3900, 0.25, 0.12, 0.05]] },
  crab: { f: [150, 130, 95], d: 0.34, w: 'square', g: [24, 1], b: 1, m: [[900, 3, 1], [2300, 4, 0.8]], x: 2, v: 0.5, add: [['click', 900, 0.05, 0.8, 0], ['click', 800, 0.05, 0.8, 0.11]] },
  book: { f: [130, 175, 85], d: 0.36, w: 'sawtooth', g: [29, 0.9], b: 1.2, m: [[640, 3, 1], [1700, 3, 0.8]], x: 2, v: 0.5, add: [['flap', 2400, 0.05, 0.5, 0], ['flap', 2000, 0.05, 0.45, 0.07], ['flap', 2600, 0.05, 0.4, 0.14]] },
  inkling: { f: [140, 210, 90], d: 0.45, w: 'sine', g: [19, 0.9], b: 0.6, m: [[430, 3, 1.2], [950, 6, 0.6]], v: 0.75, add: [['drop', 500, 0.08, 0.45, 0.05], ['drop', 390, 0.1, 0.45, 0.16], ['drop', 620, 0.07, 0.35, 0.26]] },
  ghost: { f: [430, 620, 300], d: 1.1, w: 'triangle', g: [5.5, 0.35], b: 0.7, m: [[640, 4, 1], [1150, 5, 0.7], [2500, 6, 0.3]], v: 0.55 },
  sheep: { f: [170, 185, 130], d: 0.62, w: 'sawtooth', g: [8.5, 0.75], b: 0.4, m: [[680, 5, 1], [1650, 6, 0.8], [2500, 7, 0.4]], x: 2.5, v: 0.62 },
  imp: { f: [520, 700, 420], d: 0.1, w: 'sawtooth', g: [60, 0.4], b: 0.35, m: [[950, 5, 1], [2300, 6, 0.8]], n: 4, gap: 0.095, v: 0.5 },
  cloud: { f: [52, 44, 34], d: 1, w: 'sawtooth', g: [11, 0.7], b: 2.4, m: [[180, 1.5, 1.2], [420, 2, 0.7]], x: 2, v: 0.75, add: [['click', 4200, 0.03, 0.5, 0.05], ['click', 3600, 0.03, 0.4, 0.16]] },
  pillow: { f: [105, 95, 72], d: 0.6, w: 'sawtooth', g: [23, 0.45], b: 0.6, m: [[420, 9, 1.2], [1040, 10, 0.9], [2050, 12, 0.5]], x: 2, v: 0.62, add: [['ring', 640, 0.5, 0.12, 0]] },
  ghoul: { f: [120, 175, 78], d: 0.7, w: 'sawtooth', g: [27, 0.75], b: 0.9, m: [[560, 3, 1], [1080, 5, 0.8], [2400, 6, 0.35]], x: 4, v: 0.72 },
  leech: { f: [310, 480, 190], d: 0.24, w: 'sine', g: [33, 0.9], b: 0.8, m: [[720, 3, 1], [1900, 4, 0.6]], v: 0.6, add: [['drop', 700, 0.06, 0.4, 0.05]] },
  worm: { f: [80, 110, 55], d: 0.75, w: 'sawtooth', g: [15, 0.9], b: 1.1, m: [[300, 2.5, 1.2], [760, 4, 0.6]], x: 3, v: 0.8 },
  miner: { f: [98, 120, 74], d: 0.42, w: 'sawtooth', g: [48, 0.3], b: 0.35, m: [[480, 5, 1.1], [900, 6, 0.8], [2400, 8, 0.3]], x: 2.5, v: 0.72 },
  mimic: { f: [95, 135, 60], d: 0.52, w: 'sawtooth', g: [25, 0.8], b: 0.7, m: [[430, 3, 1.1], [980, 4, 0.7]], x: 4, v: 0.72, add: [['click', 420, 0.07, 1, 0], ['click', 360, 0.07, 1, 0.16]] },
  scribe: { f: [190, 170, 120], d: 0.7, w: 'triangle', g: [12, 0.7], b: 2, m: [[600, 4, 1], [1500, 5, 0.9], [3300, 5, 0.6]], v: 0.55, add: [['drop', 420, 0.08, 0.35, 0.2], ['drop', 540, 0.08, 0.3, 0.42]] },
  hound: { f: [150, 235, 95], d: 0.3, w: 'sawtooth', g: [42, 0.6], b: 0.7, m: [[620, 3, 1.1], [1300, 4, 0.8]], x: 5, n: 2, gap: 0.24, v: 0.7 },
  eye: { f: [260, 390, 250], d: 0.7, w: 'sine', g: [21, 0.8], b: 0.15, m: [[420, 3, 1.1], [800, 5, 0.6]], v: 0.55 },
  thief: { f: [390, 520, 330], d: 0.09, w: 'sawtooth', g: [40, 0.2], b: 0.5, m: [[760, 5, 1], [1900, 6, 0.8]], n: 5, gap: 0.1, v: 0.5 },
  sporecap: { f: [500, 800, 380], d: 0.14, w: 'triangle', b: 0.5, m: [[900, 3, 1], [2000, 4, 0.5]], n: 2, gap: 0.13, v: 0.45 },
  panda: { f: [92, 128, 64], d: 0.7, w: 'sawtooth', g: [30, 0.7], b: 0.8, m: [[440, 3, 1.2], [960, 4, 0.8], [2100, 5, 0.3]], x: 5, v: 0.95 },
  fox: { f: [420, 640, 330], d: 0.2, w: 'sawtooth', g: [46, 0.4], b: 0.5, m: [[1100, 4, 1], [2300, 5, 0.7]], x: 2, n: 2, gap: 0.17, v: 0.5 },
  gcrow: { f: [640, 760, 480], d: 0.22, w: 'sawtooth', g: [70, 0.7], b: 0.8, m: [[1250, 4, 1], [2400, 5, 0.8]], x: 4, n: 2, gap: 0.28, v: 0.42 },
  // the five guardians
  ratqueen: { f: [210, 330, 130], d: 1.2, w: 'sawtooth', g: [36, 0.8], b: 0.9, m: [[900, 3, 1], [2200, 4, 0.9], [3500, 5, 0.5]], x: 6, v: 0.9 },
  knollo: { f: [66, 88, 44], d: 1.5, w: 'sawtooth', g: [16, 0.7], b: 1, m: [[330, 2.5, 1.2], [740, 4, 0.8]], x: 5, v: 1.1 },
  crabking: { f: [84, 110, 56], d: 1.25, w: 'sawtooth', g: [29, 0.7], b: 0.8, m: [[460, 3, 1.2], [1050, 4, 0.9], [2300, 5, 0.4]], x: 6, v: 1, add: [['click', 700, 0.08, 1, 0], ['click', 620, 0.08, 1, 0.2]] },
  kleckso: { f: [150, 260, 90], d: 1.3, w: 'sawtooth', g: [13, 0.8], b: 1.3, m: [[520, 3, 1.1], [1400, 5, 0.8]], x: 3, v: 0.95, add: [['drop', 380, 0.12, 0.5, 0.1], ['drop', 300, 0.14, 0.5, 0.4], ['drop', 450, 0.1, 0.5, 0.7]] },
  king: { f: [58, 72, 38], d: 1.7, w: 'sawtooth', g: [21, 0.6], b: 1, m: [[380, 4, 1.2], [860, 5, 0.9], [2100, 6, 0.4]], x: 6, v: 1.15, add: [['ring', 220, 1.6, 0.3, 0]] },
  // the heroes: one throat each, used sparingly
  h_necro: { f: [205, 222, 160], d: 0.18, w: 'sawtooth', b: 0.8, m: [[680, 6, 1], [1240, 8, 0.7], [2750, 9, 0.35]], v: 0.46 },
  h_knight: { f: [112, 126, 88], d: 0.2, w: 'sawtooth', g: [62, 0.3], b: 0.5, m: [[600, 5, 1], [1040, 7, 0.8], [2450, 9, 0.4]], x: 2, v: 0.56 },
  h_monk: { f: [138, 165, 108], d: 0.17, w: 'sawtooth', g: [75, 0.2], b: 0.55, m: [[720, 5, 1], [1180, 7, 0.8], [2600, 9, 0.4]], x: 2, v: 0.56 },
  h_sorc: { f: [235, 275, 200], d: 0.17, w: 'sawtooth', b: 0.55, m: [[780, 6, 1], [1350, 8, 0.7], [2900, 9, 0.4]], v: 0.46 },
  h_shifter: { f: [150, 185, 105], d: 0.2, w: 'sawtooth', g: [48, 0.45], b: 0.6, m: [[640, 5, 1], [1120, 6, 0.8], [2500, 8, 0.4]], x: 3, v: 0.54 },
  h_rogue: { f: [205, 230, 168], d: 0.15, w: 'sawtooth', b: 0.7, m: [[700, 6, 1], [1280, 8, 0.7], [2800, 9, 0.4]], v: 0.46 },
  h_ninja: { f: [165, 178, 132], d: 0.12, w: 'sawtooth', b: 1.3, m: [[640, 6, 1], [1250, 8, 0.7], [2700, 9, 0.4]], v: 0.42 },
};
// what the same throat does with a feeling: pitch, length, strength, how far it falls at the end, repeats
const ACT = { see: [1, 1.15, 0.85, 1, 1], atk: [1.12, 0.75, 1, 1, 1], hurt: [1.32, 0.42, 0.85, 0.85, 0.5], die: [0.98, 1.5, 1.05, 0.55, 0.5], idle: [0.86, 1, 0.45, 0.9, 0.6], ho: [1, 1, 0.7, 0.9, 1], big: [1.18, 2, 1, 0.85, 1], ow: [1.25, 1.15, 0.95, 0.68, 1], ouch: [1.4, 1.9, 1.1, 0.55, 1], dead: [1.12, 5, 1.1, 0.42, 1] };
let hiss = null; const bends = new Map();
function rough(x) { let c = bends.get(x); if (!c) { c = new Float32Array(257); for (let i = 0; i < 257; i++) { const v = i / 128 - 1; c[i] = Math.tanh(v * (1 + x * 1.6)) / Math.tanh(1 + x * 1.6); } bends.set(x, c); } return c; }
function wind(ac) { if (!hiss || hiss.sampleRate !== ac.sampleRate) { hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; return s; }
function extra(ac, out, t, [kind, fr, d, v, wait], k) {
  t += wait; const g = ac.createGain(); fr *= k * (0.92 + Math.random() * 0.16); g.connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (kind === 'click' || kind === 'flap') { const s = wind(ac), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = kind === 'flap' ? 0.8 : 6; s.connect(f); f.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * (kind === 'flap' ? 0.7 : 1.8), t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.start(t, Math.random()); s.stop(t + d + 0.02); return; }
  for (const m of kind === 'ring' ? [1, 2.76] : [1]) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(fr * m, t); if (kind === 'drop') o.frequency.exponentialRampToValueAtTime(fr * 2.1, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.02); }
}
/** Lets a throat speak. Returns how many seconds it takes, 0 if there is no such throat. */
export function utter(ac, out, who, act, delay = 0) {
  const v = V[who], a = ACT[act]; if (!v || !a) return 0; const own = 0.93 + Math.random() * 0.14, k = a[0] * own, n = Math.max(1, Math.round((v.n || 1) * a[4])), d = Math.max(0.085, v.d * a[1] * (0.9 + Math.random() * 0.2)), gap = (v.gap || d) * (act === 'die' ? 1.4 : 1); let t0 = ac.currentTime + 0.005 + delay;
  for (let i = 0; i < n; i++, t0 += gap) {
    const mouth = ac.createGain(), env = ac.createGain(), end = t0 + d, f = v.f.map((q) => q * k * (1 + i * 0.03)); mouth.gain.value = 1;
    // the string: two of them, slightly apart, with a trembling pitch
    const pitch = new Float32Array(24); for (let q = 0; q < 24; q++) { const p = q / 23, base = p < 0.35 ? f[0] + (f[1] - f[0]) * (p / 0.35) : f[1] + (f[2] * a[3] - f[1]) * ((p - 0.35) / 0.65); pitch[q] = Math.max(24, base * (1 + (Math.random() - 0.5) * 0.07)); }
    const growl = ac.createGain(); growl.gain.value = 1 - (v.g ? v.g[1] * 0.5 : 0); growl.connect(mouth);
    if (v.g) { const l = ac.createOscillator(), lg = ac.createGain(); l.type = v.g[0] > 14 ? 'sawtooth' : 'sine'; l.frequency.value = v.g[0] * (0.9 + Math.random() * 0.2); lg.gain.value = v.g[1] * 0.5; l.connect(lg); lg.connect(growl.gain); l.start(t0); l.stop(end + 0.05); }
    for (const det of [1, 1.013]) { const o = ac.createOscillator(), og = ac.createGain(); og.gain.value = 0.42; o.type = v.w; o.frequency.setValueCurveAtTime(det === 1 ? pitch : pitch.map((q) => q * det), t0, d); o.connect(og); og.connect(growl); o.start(t0); o.stop(end + 0.05); }
    const s = wind(ac), sg = ac.createGain(); sg.gain.value = (v.b || 0) * 0.42; s.connect(sg); sg.connect(growl); s.start(t0, Math.random() * 1.5); s.stop(end + 0.05);
    // the mouth opens and closes while it sounds
    const sum = ac.createGain(); sum.gain.value = 1; for (const [fr, Q, vol] of v.m) { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.Q.value = Q; const w = 0.94 + Math.random() * 0.12; b.frequency.setValueAtTime(fr * w * 0.72, t0); b.frequency.linearRampToValueAtTime(fr * w * 1.1, t0 + d * 0.32); b.frequency.linearRampToValueAtTime(fr * w * 0.66, end); bg.gain.value = vol * Math.sqrt(Q) * 0.62; mouth.connect(b); b.connect(bg); bg.connect(sum); }
    let tail = sum; if (v.x) { const w = ac.createWaveShaper(); w.curve = rough(v.x); sum.connect(w); tail = w; } tail.connect(env); env.connect(out);
    const vol = v.v * a[2] * 0.5 * (0.85 + Math.random() * 0.3), up = Math.min(0.05, d * 0.18); env.gain.setValueAtTime(0.0001, t0); env.gain.linearRampToValueAtTime(vol, t0 + up); env.gain.setValueAtTime(vol, t0 + d * 0.45); env.gain.exponentialRampToValueAtTime(0.0008, end);
  }
  if (v.add && act !== 'idle') for (const e of v.add) extra(ac, out, ac.currentTime + 0.005 + delay, e, own); return n * gap + d;
}
export const THROATS = Object.keys(V), ACTS_OF = Object.keys(ACT);
