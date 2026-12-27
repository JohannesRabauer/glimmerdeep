// Glimmerdeep – recorded voices (sounds/voices.mp3; sources in sounds/CREDITS.md). Who has none, or while the file is still on its way, uses the throat from voices.js.
import { CUTS } from './cuts.js';
const MAN = { ho: 'm01 m03 m11 m14 m13', big: 'm05 m10 m02 m12', ow: 'm02 m04 m06 m08 m09', ouch: 'm07 m10 m15', dead: 'm15 m05' };
// the women shout short and hard, like somebody swinging something heavy: brief efforts, pitched up, a little quieter than the men
const WOMAN = { ho: 'm11 m02 m14', big: 'm03 m14 m13', ow: 'm02 m08 m09', ouch: 'm04 m07', dead: 'm15' }, SOFT = 0.75;
/** throat: [how fast it is played, { feeling: which takes }] */
export const WHO = {
  h_necro: [1.12, WOMAN], h_sorc: [1.24, WOMAN], h_rogue: [1.18, WOMAN], h_knight: [0.77, MAN], h_monk: [0.88, MAN], h_shifter: [0.82, MAN], h_ninja: [1, MAN],
  ghoul: [0.92, { see: 'monster_20 monster_07', atk: 'roar_02 grunt_05 monster_15', hurt: 'grunt_03 hurt_05', die: 'die_03 die_02' }],
  hound: [0.8, { see: 'snarl2 snarl1', atk: 'barking_01 barking_02 snarl2', hurt: 'hurt_01 hurt_03', die: 'howl' }],
  crystal: [0.66, { see: 'monster_09', atk: 'grunt_08 monster_07', hurt: 'grunt_08', die: 'roar_06' }],
  shroom: [0.8, { see: 'troll_01', atk: 'troll_03 grunt_01', hurt: 'grunt_02', die: 'troll_02' }],
  spitter: [0.95, { see: 'burble_02', atk: 'spit_01 spit_02 spit_03', hurt: 'slime_07', die: 'burble_01' }],
  blob: [0.88, { see: 'slime_01', atk: 'slime_02 slime_03', hurt: 'slime_07 slime_08', die: 'slime_06' }],
  inkling: [1.15, { see: 'slime_06', atk: 'spit_02 slime_02', hurt: 'slime_03', die: 'burble_02' }],
  leech: [1.3, { see: 'slime_07', atk: 'eat_02', hurt: 'slime_03', die: 'slime_08' }],
  worm: [0.7, { see: 'monster_12', atk: 'roar_04', hurt: 'monster_15', die: 'roar_05' }],
  spider: [1, { see: 'bug_02 bug_03', atk: 'bug_07 bug_05', hurt: 'bug_09', die: 'bug_05' }],
  beetle: [0.84, { see: 'bug_10 bug_04', atk: 'bug_08', hurt: 'bug_06', die: 'bug_13' }],
  crab: [0.66, { see: 'bug_13', atk: 'bug_12 bug_04', hurt: 'bug_11', die: 'bug_05' }],
  miner: [0.9, { see: 'grunt_01 grunt_04', atk: 'troll_03 grunt_05', hurt: 'hurt_05', die: 'die_03' }],
  mimic: [0.82, { see: 'monster_10', atk: 'monster_03 eat_01', hurt: 'hurt_04', die: 'monster_06' }],
  imp: [1.45, { atk: 'monster_08', hurt: 'hurt_02', die: 'die_01' }],
  thief: [1.1, { see: 'ooh', hurt: 'hurt_03', die: 'die_01' }],
  sheep: [0.9, { atk: 'grunt_09', die: 'monster_06' }],
  scribe: [0.85, { see: 'burble_01', die: 'burble_02' }],
  ratqueen: [0.72, { see: 'scream_02 snarl4', atk: 'snarl2 monster_19', hurt: 'monster_18', die: 'scream_01' }],
  knollo: [0.6, { see: 'roar_05', atk: 'roar_04 troll_01', hurt: 'troll_02', die: 'roar_06' }],
  crabking: [0.74, { see: 'snarl6', atk: 'snarl5 snarl2', hurt: 'roar_03', die: 'snarl7' }],
  kleckso: [0.64, { see: 'burble_01', atk: 'monster_17 spit_02', hurt: 'slime_02', die: 'burble_01' }],
  king: [0.76, { see: 'snarl9', atk: 'snarl3 snarl4', hurt: 'monster_09', die: 'snarl8' }],
  panda: [0.76, { see: 'snarl4', atk: 'roar_02 snarl3', hurt: 'monster_09', die: 'roar_06' }],
  fox: [1.28, { see: 'barking_02', atk: 'barking_01', hurt: 'hurt_03', die: 'howl' }],
};
// how loud each feeling is; the takes themselves all have the same strength
const FEEL = { see: 1, atk: 1.06, hurt: 0.7, die: 1.26, idle: 0.4, ho: 0.5, big: 0.85, ow: 0.85, ouch: 1.15, dead: 1.25 }, BIG = /^(ratqueen|knollo|crabking|kleckso|king)$/;
let tape = null, asked = false; const before = new Map();
/** Fetches the recordings once. */
export async function loadTakes(ac) { if (asked) return; asked = true; try { const r = await fetch(new URL('../sounds/voices.mp3', import.meta.url)); if (!r.ok) throw new Error(r.status); tape = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('voices.mp3', e.message || e); } }
export const takesReady = () => !!tape;
/** Plays a recorded voice. Returns how many seconds it takes, 0 if there is none for this. */
export function take(ac, out, who, act) {
  const w = tape && Object.hasOwn(WHO, who) ? WHO[who] : null, l = w && (w[1][act] || (act === 'idle' && w[1].see)); if (!l) return 0;
  const all = l.split(' '), key = who + act; let n = all[Math.floor(Math.random() * all.length)]; if (all.length > 1 && n === before.get(key)) n = all[(all.indexOf(n) + 1) % all.length]; before.set(key, n); const c = CUTS[n]; if (!c) return 0;
  const s = ac.createBufferSource(), g = ac.createGain(), rate = w[0] * (0.94 + Math.random() * 0.12) * (act === 'idle' || act === 'dead' ? 0.92 : 1), t = ac.currentTime; s.buffer = tape; s.playbackRate.value = rate; g.gain.value = 0.62 * FEEL[act] * (BIG.test(who) ? 2.1 : w[1] === WOMAN ? SOFT : 1) * (0.88 + Math.random() * 0.24);
  s.connect(g); g.connect(out); s.start(t, Math.max(0, c[0] - 0.02), c[1] + 0.09); return c[1] / rate;
}
