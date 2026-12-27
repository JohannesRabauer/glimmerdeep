// What goes into the game, and from which pack. Everything is CC0, see models/CREDITS.md.
import fs from 'node:fs';
import { horrors } from './horrors.mjs';
import { people, own, boneHound, ratFace, wolfFace, ramWool, pandaFace, pandaFur, standing } from './bodies.mjs';
export const folders = (s) => { const kk = (n) => { const d = `${s}/${n}/addons`; return `${d}/${fs.readdirSync(d)[0]}`; }; return { adv: kk('Character-Pack-Adventures-1.0'), skel: kk('Character-Pack-Skeletons-1.0'), dun: kk('Dungeon-Remastered-1.0') + '/Assets/gltf', hal: kk('Halloween-Bits-1.0') + '/Assets/gltf', um: `${s}/q/um`, an: `${s}/q/an`, ez: `${s}/q/ez` }; };
const A = 'adv:Characters/gltf/', K = 'skel:Characters/gltf/', W = 'skel:Assets/gltf/Skeleton_', low = (n) => n.replace(/^(Knight|Mage|Rogue|Barbarian|Skeleton)_/, (m) => m.toLowerCase());
/** Turns a round, friendly head into a hard one: narrow eyes under a low brow, the smile gone, longer face, narrower jaw. beard: shadow of a beard. */
const grim = (beard, hair = 0.62, hood = false, mood = 1) => (c, p, s) => {
  if (hood && s > 2) return undefined;
  const [x, y, z] = p, ax = Math.abs(x);
  if (s === 2 && z > 0.18) { const d = Math.sign(x), cx = 0.083 * d; p[0] = cx + (x - cx) * 0.95; p[1] = 0.862 + (y - 0.868) * (0.42 + (1 - mood) * 0.26) + (ax - 0.083) * 0.32 * mood; p[2] = z + 0.004; }
  else if (s === 1 && z > 0.17 && y > 0.885 && y < 0.99 && ax < 0.17 && ax > 0.015) { p[1] = y - 0.03 * mood + (ax - 0.08) * 0.12 * mood; p[2] = z + 0.012; }
  else if (s === 0) { if (z > 0.19 && y > 0.725 && y < 0.79 && ax > 0.03 && ax < 0.13) p[1] = y - (ax - 0.03) * (0.13 + 0.32 * mood); if (ax < 0.03 && z > 0.25) { p[2] = z + 0.012; p[1] = y - 0.012; } }
  else if (s === 1 && y > 1.03) p[1] = 1.03 + (y - 1.03) * hair;
  if (hood) return undefined; const low = Math.max(0, Math.min(1, (0.86 - p[1]) / 0.2)); p[0] *= 1 - low * 0.2; if (p[1] < 0.8) p[1] -= (0.8 - p[1]) * 0.28; if (p[1] > 0.78 && p[1] < 0.86 && ax > 0.15) p[0] *= 1.03;
  if (s === 0 && beard && p[1] < 0.775 && z > -0.05) return { c: c.map((v, e) => v * [0.62, 0.6, 0.64][e]) };
};
const skull = (c, p) => { const y = p[1]; if (y > 1) p[1] = 1 + (y - 1) * 0.7; p[0] *= y < 0.86 ? 0.78 : 0.88; if (y < 0.82) p[1] = y - (0.82 - y) * 0.35; };
const man = {
  file: A + 'Knight.glb', swatch: 1, k: 0.54, name: low, parts: /^(?!Rectangle|Round_|Spike_|2H_|Knight_Head)/, build: (...a) => ({ ...people(...a), ...standing(...a) }),
  more: [{ file: A + 'Knight.glb', parts: /Knight_Head/, name: low, paint: grim(1) }, { file: A + 'Mage.glb', parts: /Mage_Head$/, name: low, paint: grim(0) }, { file: A + 'Rogue.glb', parts: /Rogue_Head$/, name: low, paint: grim(0) }, { file: A + 'Barbarian.glb', parts: /Barbarian_Head$/, name: low, paint: grim(0) }, ...['Knight', 'Mage', 'Rogue', 'Barbarian'].map((n) => ({ file: A + n + '.glb', parts: new RegExp(n + '_Head$'), name: (x) => x.toLowerCase().replace('head', 'Calm'), paint: grim(0, 0.75, false, 0) })), { file: A + 'Mage.glb', parts: /^(?!Spellbook|.H_|Mage_Hat|Mage_Head)/, name: low }, { file: A + 'Mage.glb', parts: /Mage_Hat/, name: low, paint: (c, p) => { p[0] *= 0.74; p[2] = (p[2] - 0.02) * 0.74; p[1] = 0.96 + (p[1] - 0.96) * 0.85; } }, { file: A + 'Rogue.glb', parts: /^(?!1H_|Throw|Rogue_Head)/, name: low }, { file: A + 'Rogue_Hooded.glb', parts: /Hooded/, name: low, paint: grim(0, 1, true) }, { file: A + 'Barbarian.glb', parts: /^(?!Mug|1H_Axe_Off|2H_|Barbarian_Round|Barbarian_Head)/, name: low },
    ...['Mage', 'Minion', 'Rogue', 'Warrior'].map((n) => ({ file: K + 'Skeleton_' + n + '.glb', parts: /^(?!.*(Eyes|Head|Jaw)$)/, name: (x) => x.replace('Skeleton_', 'sk') })), ...['Mage', 'Minion', 'Rogue', 'Warrior'].map((n) => ({ file: K + 'Skeleton_' + n + '.glb', parts: /(Head|Jaw)$/, name: (x) => x.replace('Skeleton_', 'sk'), paint: skull })),
    ...[['Blade', 'skBlade', 'r'], ['Axe', 'skAxe', 'r'], ['Shield_Small_A', 'skShield', 'l'], ['Shield_Large_A', 'skShieldL', 'l']].map(([f, n, h]) => ({ file: W + f + '.gltf', on: 'handslot.' + h, name: () => n })),
    { file: W + 'Staff.gltf', on: 'handslot.r', up: 1, t: [-0.29, 0.44, 0.07], s: [0.52, 0.52, 0.52], name: () => 'skStaff' }, { file: 'adv:Assets/gltf/staff.gltf', on: 'handslot.r', up: 1, t: [-0.29, 0.47, 0.07], s: [0.52, 0.52, 0.52], name: () => 'mageStaff' }],
  clips: {
    idle: ['Idle', 10], idle2: ['2H_Melee_Idle', 10], fists: ['Unarmed_Idle', 10], aim: ['2H_Ranged_Aiming', 10], run: ['Running_A', 20], run2: ['Running_B', 20], walk: ['Walking_A', 15], shamble: ['Walking_D_Skeletons', 12, undefined, undefined, K + 'Skeleton_Minion.glb'], idleS: ['Idle_Combat', 10, undefined, undefined, K + 'Skeleton_Minion.glb'],
    chop: ['1H_Melee_Attack_Chop'], slice: ['1H_Melee_Attack_Slice_Diagonal'], sweep: ['1H_Melee_Attack_Slice_Horizontal'], chop2: ['2H_Melee_Attack_Chop'], slice2: ['2H_Melee_Attack_Slice'], spin: ['2H_Melee_Attack_Spinning', 15], dual: ['Dualwield_Melee_Attack_Slice'], stab: ['Dualwield_Melee_Attack_Stab'],
    punch: ['Unarmed_Melee_Attack_Punch_A'], punch2: ['Unarmed_Melee_Attack_Punch_B'], kick: ['Unarmed_Melee_Attack_Kick'], shoot: ['2H_Ranged_Shoot'], throw: ['Throw'], cast: ['Spellcast_Shoot'], raise: ['Spellcast_Raise'], jump: ['Jump_Idle', 10], die: ['Death_A'], die2: ['Death_B'], hit: ['Hit_A'], cheer: ['Cheer', 12], sit: ['Sit_Floor_Idle', 5], block: ['Blocking', 8],
  },
};
const near = (c, h, d = 60) => { const q = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < d; }, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
/** New colours for the cheerful originals: [which colour (or a test), new colour, field, glow]. Light and dark stay as they are. */
const paint = (...rules) => (c, p) => { for (const [a, to, s = 0, e = 0, keep = 0.85] of rules) if (typeof a === 'function' ? a(c, p) : near(c, a)) { const q = rgb(to), k = e ? 1 : 1 - keep + keep * Math.min(1.7, lum(c) / Math.max(12, typeof a === 'function' ? lum(c) : lum(rgb(a)))); return { c: q.map((x) => Math.min(255, x * k)), s, e }; } return { s: 1 }; };
const white = (c) => Math.min(...c) > 125 && Math.max(...c) - Math.min(...c) < 28, black = (c) => Math.max(...c) < 58;
const CB = { idle: ['Idle', 10], run: ['Walk', 15], atk: ['Bite_Front'], die: ['Death'] }, CF = { idle: ['Flying_Idle', 12], run: ['Fast_Flying', 15], atk: ['Punch'], die: ['Death'] }, CG = { idle: ['Idle', 10], run: ['Run', 18], walk: ['Walk', 12], atk: ['Punch'], die: ['Death'] };
const four = (f, tall, more = {}) => ({ file: 'an:' + f + '.gltf', tall, mid: 'Torso', clips: { idle: ['Idle', 8], run: ['Gallop', 18], walk: ['Walk', 12], atk: ['Attack'], die: ['Death'] }, paint: (c, p, s) => (Math.max(...c) < 40 && s === EYES[f] ? { e: 255, s: 30 } : null), ...more }), EYES = { Wolf: 3, Fox: 3, ShibaInu: 9, Bull: 9 };
const beasts = {
  rat: { file: 'ez:Rat.glb', tall: 0.56, midZ: 0.35, build: ratFace, clips: { idle: ['Rat_Idle', 8], run: ['Rat_Run', 20], atk: ['Rat_Attack'], die: ['Rat_Death'] } },
  spider: { file: 'ez:Spider.glb', tall: 0.46, clips: { idle: ['Spider_Idle', 6], run: ['Spider_Walk', 18], atk: ['Spider_Attack'], die: ['Spider_Death'] }, paint: (c, p, s) => (s === 1 ? { c: rgb('#ff4a30'), e: 235, s: 30 } : null) },
  wolf: four('Wolf', 0.86, { build: wolfFace }), fox: four('Fox', 0.86, { build: wolfFace }), dog: four('ShibaInu', 0.8), bull: four('Bull', 0.95, { build: ramWool, clips: { idle: ['Idle', 8], run: ['Gallop', 18], atk: ['Attack_Headbutt'], die: ['Death'] } }), bonehound: four('Wolf', 0.86, { bare: 1, build: boneHound }),
  imp: { cut: (p) => p[1] > 0.88 && Math.abs(p[0]) < 0.2 && Math.abs(p[2]) < 0.25, file: 'um:Big/Demon.gltf', tall: 1.0, parts: /^Demon/, clips: CG, paint: (c, p) => (black(c) ? (p[2] > 0.17 && p[1] > 0.7 && p[1] < 0.86 && Math.abs(p[0]) < 0.17 ? { c: [30, 10, 20], e: 255, s: 29 } : { c: [218, 206, 178], s: 3 }) : white(c) ? (p[1] > 0.72 ? ((p[1] = 0.766 + (p[1] - 0.768) * 0.45 + (Math.abs(p[0]) - 0.13) * 0.45), { c: [255, 205, 70], e: 245, s: 30 }) : { c: [240, 230, 205], s: 3 }) : { c: [lum(c) * 1.7 + 20, lum(c) * 1.0 + 8, lum(c) * 2.0 + 28], s: 26 }) },
  brute: { file: 'um:Big/Yeti.gltf', tall: 1.32, build: pandaFace, clips: { ...CG, slam: ['Punch'] }, paint: pandaFur },
  ...own, ...horrors,
};
export const RIGS = { people: { man }, beasts };
export { THINGS } from './things.mjs';
