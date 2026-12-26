// Glimmerdeep – what the skills and the weapons sound like. T(frequency, seconds, wave, strength, slide, delay), N(seconds, frequency, strength, filter, slide, delay): see audio.js.
const seq = (n, fn) => { for (let i = 0; i < n; i++) fn(i, Math.random()); };
export const SKILL = {
  // necromancer: bones, breath, wood
  buddy: (T, N) => { N(0.5, 180, 0.4, 'lowpass', 2.4); T(58, 0.6, 'sawtooth', 0.12, 1.5); seq(6, (i, r) => N(0.035, 1500 + r * 1400, 0.22, 'bandpass', 0.7, 0.12 + i * 0.06 + r * 0.02)); },
  boo: (T, N) => { T(520, 1, 'triangle', 0.14, 0.4); T(548, 1.05, 'sawtooth', 0.05, 0.38); T(260, 1, 'sine', 0.2, 0.45); N(1, 1100, 0.24, 'bandpass', 0.3); },
  teeth: (T, N) => { seq(9, (i, r) => { N(0.022, 2200 + r * 1500, 0.3, 'bandpass', 0.8, i * 0.055); T(900 + r * 300, 0.02, 'square', 0.05, 0.8, i * 0.055); }); },
  spear: (T, N) => { N(0.05, 1900, 0.35, 'bandpass', 0.5); N(0.32, 900, 0.26, 'bandpass', 4.5, 0.03); T(150, 0.25, 'triangle', 0.2, 2.2, 0.02); },
  strings: (T, N) => { [392, 466, 587, 698].forEach((f, i) => { T(f, 0.5, 'triangle', 0.13, 0.985, i * 0.07); N(0.015, 3400, 0.12, 'highpass', 0.8, i * 0.07); }); T(98, 0.8, 'sine', 0.2, 0.9); },
  giant: (T, N) => { N(1.1, 130, 0.6, 'lowpass', 1.8); T(38, 1.1, 'sine', 0.5, 1.35); seq(8, (i, r) => N(0.07, 500 + r * 900, 0.3, 'bandpass', 0.5, 0.1 + i * 0.09)); N(0.25, 200, 0.6, 'lowpass', 0.4, 0.85); },
  coffin: (T, N) => { T(900, 0.42, 'sine', 0.12, 0.35); N(0.22, 340, 0.6, 'lowpass', 0.4, 0.4); T(62, 0.3, 'sine', 0.5, 0.6, 0.4); N(0.09, 1300, 0.3, 'bandpass', 0.5, 0.42); N(0.3, 700, 0.12, 'bandpass', 2.4, 0.62); },
  dance: (T, N) => { [220, 262, 330, 262, 220, 330].forEach((f, i) => { T(f, 0.14, 'triangle', 0.16, 0.98, i * 0.1); N(0.025, 1900, 0.24, 'bandpass', 0.7, i * 0.1 + 0.05); }); },
  // knight: iron
  spin: (T, N) => { seq(3, (i) => { N(0.2, 480, 0.3, 'bandpass', 4, i * 0.13); T(1500 + i * 180, 0.16, 'triangle', 0.035, 0.9, i * 0.13); }); T(70, 0.4, 'sine', 0.25, 0.7); },
  rush: (T, N) => { N(0.4, 200, 0.4, 'lowpass', 3.4); seq(4, (i) => T(74, 0.07, 'sine', 0.35, 0.6, i * 0.075)); T(610, 0.3, 'square', 0.03, 0.96); },
  anvil: (T, N) => { seq(7, (i, r) => N(0.03, 2600 + r * 900, 0.2, 'bandpass', 0.8, i * 0.045)); T(523, 0.9, 'triangle', 0.13, 0.995, 0.3); T(1391, 0.7, 'sine', 0.09, 0.998, 0.3); N(0.1, 700, 0.35, 'lowpass', 0.4, 0.3); },
  lid: (T, N) => { N(0.1, 900, 0.4, 'lowpass', 0.4); T(330, 0.7, 'triangle', 0.18, 0.99); T(884, 0.55, 'sine', 0.11, 0.995); T(1460, 0.4, 'sine', 0.06, 0.995); },
  strip: (T, N) => { N(0.14, 3400, 0.3, 'highpass', 0.6); seq(6, (i, r) => T(700 + r * 1100, 0.22, 'triangle', 0.09, 0.97, 0.05 + i * 0.06)); T(66, 0.3, 'sine', 0.4, 0.5); },
  gong: (T, N) => { [98, 147.5, 233, 318, 421].forEach((f, i) => T(f, 1.9 - i * 0.22, i ? 'sine' : 'triangle', 0.24 / (1 + i * 0.5), 0.992)); N(0.09, 1500, 0.4, 'lowpass', 0.3); N(0.8, 5200, 0.1, 'highpass', 0.5, 0.03); },
  insult: (T, N) => { T(233, 0.16, 'sawtooth', 0.2, 1.05); T(185, 0.42, 'sawtooth', 0.22, 0.8, 0.17); N(0.4, 700, 0.12, 'bandpass', 0.6, 0.1); },
  bridge: (T, N) => { seq(10, (i, r) => N(0.03, 1900 + r * 700, 0.2, 'bandpass', 0.8, i * 0.04)); N(0.3, 200, 0.7, 'lowpass', 0.4, 0.42); T(50, 0.4, 'sine', 0.5, 0.6, 0.42); N(0.2, 900, 0.2, 'bandpass', 0.5, 0.44); },
  // brawler: fists and breath
  flurry: (T, N) => { seq(5, (i, r) => { N(0.08, 800 + r * 500, 0.24, 'bandpass', 3, i * 0.08); N(0.05, 420, 0.3, 'lowpass', 0.4, i * 0.08 + 0.05); }); },
  kick: (T, N) => { N(0.28, 420, 0.32, 'bandpass', 5.5); T(120, 0.25, 'triangle', 0.18, 2.4); N(0.09, 500, 0.4, 'lowpass', 0.3, 0.22); },
  tea: (T, N) => { N(0.7, 2600, 0.12, 'bandpass', 1.5); T(1180, 0.6, 'sine', 0.05, 1.25); seq(5, (i, r) => T(420 + r * 260, 0.08, 'sine', 0.13, 1.8, 0.1 + i * 0.09)); },
  breath: (T, N) => { N(0.9, 600, 0.22, 'bandpass', 1.9); [262, 392, 523].forEach((f, i) => T(f, 1.1, 'sine', 0.12, 1, 0.08 + i * 0.12)); },
  pass: (T, N) => { T(330, 0.14, 'triangle', 0.18, 1.5); T(494, 0.2, 'triangle', 0.16, 1.3, 0.12); N(0.25, 1500, 0.14, 'bandpass', 2.5, 0.05); },
  quake: (T, N) => { N(0.9, 150, 0.7, 'lowpass', 0.4); T(41, 0.9, 'sine', 0.6, 0.6); seq(6, (i, r) => N(0.09, 380 + r * 700, 0.24, 'bandpass', 0.5, 0.08 + i * 0.08)); },
  head: (T, N) => { T(196, 0.35, 'triangle', 0.18, 2); T(294, 0.4, 'sine', 0.13, 1.9, 0.08); N(0.35, 500, 0.15, 'bandpass', 3); },
  beside: (T, N) => { T(440, 0.9, 'sine', 0.12, 1.02); T(446, 0.9, 'sine', 0.12, 1.5); N(0.8, 2200, 0.12, 'bandpass', 0.4); },
  // sorcerer: elements
  fire: (T, N) => { N(0.55, 420, 0.42, 'bandpass', 2.6); N(0.4, 190, 0.35, 'lowpass', 1.6); seq(5, (i, r) => N(0.025, 2600 + r * 1800, 0.14, 'bandpass', 0.7, 0.05 + r * 0.4)); T(88, 0.35, 'sawtooth', 0.09, 0.6); },
  frost: (T, N) => { N(0.5, 5200, 0.2, 'highpass', 0.6); seq(8, (i, r) => T(1500 + i * 190 + r * 160, 0.24, 'triangle', 0.065, 0.96, i * 0.028)); T(80, 0.35, 'sine', 0.35, 0.55); },
  cloud: (T, N) => { N(1.1, 170, 0.5, 'lowpass', 0.7); T(45, 0.9, 'sine', 0.35, 0.8); N(0.06, 4600, 0.26, 'highpass', 0.5, 0.25); N(0.05, 5200, 0.22, 'highpass', 0.5, 0.36); },
  blink: (T, N) => { N(0.09, 5600, 0.42, 'highpass', 0.35); T(1900, 0.14, 'sawtooth', 0.09, 0.08); T(240, 0.16, 'square', 0.07, 5, 0.09); N(0.2, 700, 0.24, 'lowpass', 0.3, 0.08); },
  die: (T, N) => { [0, 0.09, 0.16, 0.215, 0.26, 0.29].forEach((t, i) => { N(0.03, 1500 + (i % 3) * 420, 0.32 - i * 0.03, 'bandpass', 0.7, t); T(520 + (i % 2) * 140, 0.03, 'square', 0.05, 0.8, t); }); T(784, 0.4, 'triangle', 0.13, 1, 0.38); },
  meteor: (T, N) => { T(1300, 0.85, 'sine', 0.1, 0.16); N(0.85, 2400, 0.22, 'bandpass', 0.16); N(0.6, 200, 0.3, 'lowpass', 1.5, 0.2); },
  frog: (T, N) => { seq(2, (i) => { seq(5, (k) => T(150 + k * 9 + i * 40, 0.035, 'sawtooth', 0.22, 1.1, i * 0.24 + k * 0.03)); }); N(0.1, 900, 0.14, 'bandpass', 0.5); },
  loop: (T, N) => { [880, 740, 622, 523, 440].forEach((f, i) => T(f, 0.2, 'triangle', 0.12, 1.06, i * 0.075)); N(0.5, 700, 0.18, 'bandpass', 4); seq(4, (i) => N(0.012, 3600, 0.2, 'bandpass', 1, i * 0.12)); },
  // shapeshifter: animals
  panda: (T, N) => { N(0.3, 160, 0.5, 'lowpass', 0.6); T(48, 0.5, 'sine', 0.45, 0.7); },
  vines: (T, N) => { N(0.6, 420, 0.28, 'bandpass', 1.8); seq(8, (i, r) => N(0.03, 1100 + r * 1500, 0.24, 'bandpass', 0.6, i * 0.06 + r * 0.03)); T(90, 0.5, 'triangle', 0.16, 1.5); },
  hex: (T, N) => { [0, 0.11, 0.2].forEach((t, i) => T(620 + i * 90, 0.08, 'sawtooth', 0.12, 0.72, t)); T(760, 0.32, 'sawtooth', 0.14, 1.5, 0.31); N(0.3, 2400, 0.1, 'bandpass', 0.6, 0.3); },
  fox: (T, N) => { T(740, 0.1, 'sawtooth', 0.14, 1.5); T(860, 0.14, 'sawtooth', 0.14, 0.6, 0.12); N(0.3, 900, 0.16, 'bandpass', 2.2); },
  hive: (T, N) => { [178, 191, 207, 223].forEach((f, i) => T(f, 1.1, 'sawtooth', 0.06, 1.12, i * 0.05)); N(0.9, 3000, 0.06, 'bandpass', 1.3); },
  flop: (T, N) => { N(0.35, 260, 0.3, 'bandpass', 4); T(70, 0.35, 'sine', 0.25, 2.2); },
  herd: (T, N) => { seq(14, (i, r) => { T(56 + r * 26, 0.08, 'sine', 0.36, 0.6, i * 0.06 + r * 0.02); N(0.05, 260 + r * 200, 0.22, 'lowpass', 0.5, i * 0.06); }); T(210, 0.3, 'sawtooth', 0.12, 1.4, 0.2); },
  tongue: (T, N) => { T(170, 0.16, 'sine', 0.35, 4.2); N(0.05, 1900, 0.32, 'bandpass', 0.4, 0.15); T(420, 0.16, 'sine', 0.2, 0.4, 0.17); },
  // rogue: string, steel, trickery
  fan: (T, N) => { seq(3, (i) => { N(0.03, 2400, 0.32, 'bandpass', 0.5, i * 0.03); N(0.18, 1500 + i * 300, 0.16, 'bandpass', 2.6, 0.02 + i * 0.03); }); T(196, 0.22, 'triangle', 0.18, 0.92); },
  roll: (T, N) => { N(0.28, 520, 0.28, 'bandpass', 2.6); N(0.07, 240, 0.35, 'lowpass', 0.5, 0.2); },
  cards: (T, N) => { seq(9, (i, r) => N(0.022, 2800 + i * 260, 0.26, 'bandpass', 0.7, i * 0.03)); T(1175, 0.25, 'triangle', 0.08, 1.01, 0.28); },
  marbles: (T, N) => { seq(10, (i, r) => T(2100 + r * 1700, 0.09, 'triangle', 0.075, 0.97, i * 0.035 + r * 0.03)); N(0.1, 4200, 0.14, 'highpass', 0.7); },
  jack: (T, N) => { [523, 587, 659, 523].forEach((f, i) => T(f, 0.1, 'triangle', 0.14, 1, i * 0.1)); T(140, 0.3, 'sine', 0.3, 5, 0.42); N(0.08, 1200, 0.22, 'bandpass', 0.5, 0.42); },
  luck: (T, N) => { T(62, 0.16, 'sine', 0.55, 0.6); T(58, 0.2, 'sine', 0.5, 0.6, 0.2); N(0.7, 4200, 0.09, 'highpass', 0.7, 0.05); T(1244, 0.6, 'sine', 0.06, 0.99, 0.1); },
  debt: (T, N) => { seq(4, (i) => N(0.05, 3300 + (i % 2) * 800, 0.18, 'bandpass', 1.3, i * 0.07)); N(0.07, 420, 0.5, 'lowpass', 0.4, 0.34); T(1568, 0.3, 'triangle', 0.1, 1, 0.38); T(2093, 0.3, 'triangle', 0.08, 1, 0.43); },
  hatch: (T, N) => { N(0.04, 1500, 0.35, 'bandpass', 0.6); T(210, 0.35, 'sawtooth', 0.07, 1.6, 0.03); N(0.2, 240, 0.55, 'lowpass', 0.4, 0.3); T(500, 0.5, 'sine', 0.1, 0.25, 0.32); },
  // ninja: air
  stars: (T, N) => { seq(4, (i, r) => { N(0.1, 3400 + r * 1200, 0.18, 'bandpass', 1.8, i * 0.035); T(2300 + i * 210, 0.09, 'triangle', 0.045, 1.2, i * 0.035); }); },
  hop: (T, N) => { N(0.3, 2600, 0.24, 'bandpass', 0.16); T(300, 0.28, 'sine', 0.2, 0.2); N(0.14, 500, 0.2, 'bandpass', 4, 0.22); },
  wire: (T, N) => { T(1400, 0.5, 'sawtooth', 0.045, 1.35); T(2110, 0.45, 'triangle', 0.08, 1.3); N(0.35, 5200, 0.12, 'highpass', 1.3); },
  smoke: (T, N) => { N(0.06, 1100, 0.45, 'lowpass', 0.3); N(1, 900, 0.32, 'lowpass', 0.3, 0.03); N(0.7, 3600, 0.1, 'bandpass', 0.5, 0.05); },
  origami: (T, N) => { seq(5, (i, r) => N(0.04, 2600 + r * 1600, 0.24, 'bandpass', 1.4, i * 0.05)); seq(5, (i) => N(0.07, 700, 0.16, 'bandpass', 1.8, 0.3 + i * 0.075)); },
  twins: (T, N) => { N(0.4, 700, 0.24, 'bandpass', 3); T(330, 0.4, 'triangle', 0.12, 1.25); T(330, 0.4, 'triangle', 0.12, 0.8, 0.06); },
  late: (T, N) => { N(0.09, 3800, 0.22, 'bandpass', 2.2); T(2637, 0.9, 'sine', 0.07, 0.998, 0.08); N(0.16, 1400, 0.34, 'bandpass', 3.5, 0.62); T(120, 0.2, 'sine', 0.35, 0.5, 0.68); },
  steal: (T, N) => { N(0.6, 1900, 0.28, 'bandpass', 0.14); T(420, 0.6, 'sawtooth', 0.05, 0.3); T(58, 0.5, 'sine', 0.35, 1.4, 0.15); },
};
/** An ordinary swing or shot, by who holds the weapon. */
export const WEAPON = {
  necro: (T, N, r) => { N(0.13, 900 + r * 300, 0.16, 'bandpass', 2.4); T(240 + r * 40, 0.14, 'triangle', 0.09, 0.5); N(0.02, 1900, 0.16, 'bandpass', 0.7); },
  knight: (T, N, r) => { N(0.19, 360 + r * 120, 0.28, 'bandpass', 4.6); T(1250 + r * 250, 0.13, 'triangle', 0.028, 0.93, 0.03); },
  monk: (T, N, r) => { N(0.1, 620 + r * 260, 0.24, 'bandpass', 3.4); },
  sorc: (T, N, r) => { N(0.16, 1800 + r * 700, 0.13, 'bandpass', 0.5); T(660 + r * 160, 0.16, 'triangle', 0.08, 0.55); T(1320 + r * 200, 0.1, 'sine', 0.04, 0.6); },
  shifter: (T, N, r) => { N(0.15, 430 + r * 200, 0.24, 'bandpass', 3.6); T(110, 0.1, 'triangle', 0.09, 0.7); },
  rogue: (T, N, r) => { N(0.025, 2600 + r * 500, 0.24, 'bandpass', 0.6); T(185 + r * 25, 0.13, 'triangle', 0.13, 0.9); N(0.15, 1500, 0.12, 'bandpass', 2.4, 0.015); },
  ninja: (T, N, r) => { N(0.09, 1500 + r * 700, 0.2, 'bandpass', 3.2); T(2500 + r * 400, 0.06, 'triangle', 0.025, 1.2); },
};
/** What a blow lands on. */
export const BODY = {
  bone: (T, N, r) => { N(0.03, 1700 + r * 900, 0.3, 'bandpass', 0.6); N(0.03, 2400, 0.16, 'bandpass', 0.6, 0.035); },
  stone: (T, N, r) => { N(0.05, 2900, 0.2, 'bandpass', 0.5); T(1150 + r * 500, 0.13, 'triangle', 0.075, 0.96); },
  metal: (T, N, r) => { T(860 + r * 320, 0.24, 'triangle', 0.09, 0.985); T(2050 + r * 500, 0.14, 'sine', 0.05, 0.99); N(0.03, 3600, 0.16, 'highpass', 0.7); },
  wet: (T, N, r) => { N(0.09, 420 + r * 260, 0.34, 'lowpass', 0.35); T(170 + r * 90, 0.09, 'sine', 0.2, 2.1, 0.015); },
  paper: (T, N, r) => { N(0.07, 2600 + r * 900, 0.24, 'bandpass', 0.6); },
  air: (T, N, r) => { N(0.16, 1300 + r * 500, 0.16, 'bandpass', 0.3); },
};
export const MADE_OF = { crystal: 'stone', shardling: 'stone', crab: 'stone', beetle: 'stone', crabking: 'stone', pillow: 'metal', miner: 'bone', mimic: 'bone', ghoul: 'bone', king: 'metal', blob: 'wet', inkling: 'wet', leech: 'wet', worm: 'wet', spitter: 'wet', shroom: 'wet', sporecap: 'wet', kleckso: 'wet', knollo: 'wet', eye: 'wet', book: 'paper', scribe: 'paper', ghost: 'air', cloud: 'air', puff: 'air' };
