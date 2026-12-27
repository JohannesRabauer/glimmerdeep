/**
 * Who is made of what: puts heroes, monsters, helpers and villagers together from the models in models.js, dyes them and decides which movement they are in.
 * Every function answers false if there is no model (yet), then sprites.js draws as before.
 */
import { show, has, modelOf, models } from './models.js';

const Q = Math.PI / 4, shade = (h, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join(''), mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** Without a direction (portraits, films) somebody looks at us, turned a little to the side he faces. */
const side = (face) => Q + 0.55 * Math.sign(face || 1);
const len = (m, clip) => modelOf(m).clips[clip]?.d || 1;

// ---------------------------------------------------------------- people
/** Grown-up proportions on the models of the packs, which have big heads and short legs. See reshape() in models.js: sideways, up, front to back. */
const build = (o = {}) => { const { wide = 1, arm = 1, thick = 1, leg = 1, head = 1, deep = 1 } = o; return { hips: [1.02 * wide, 1.15, 0.92], spine: [1 * wide, 1.2, 0.9 * deep], chest: [1.1 * wide, 1.15, 0.92 * deep], upperarm: [1.2 * arm, 0.84 * thick, 0.84 * thick], lowerarm: [1.2 * arm, 0.84 * thick, 0.84 * thick], wrist: [1, 0.84 * thick, 0.84 * thick], hand: [0.78, 0.78, 0.78], 'handslot.r': [0.72, 0.8, 1.12], 'handslot.l': [0.85, 0.85, 0.85], head: [0.72 * head, 0.78 * head, 0.76 * head], upperleg: [0.92 * thick, 1.85 * leg, 0.9 * thick], lowerleg: [0.88 * thick, 1.85 * leg, 0.88 * thick], foot: [0.88, 1, 0.95] }; };
const MANLY = build(), SLIM = build({ wide: 0.88, thick: 0.84, head: 0.95, arm: 0.94, deep: 0.94 }), BULKY = build({ wide: 1.14, thick: 1.14, arm: 1.05, deep: 1.1, head: 0.98 }), KID = build({ head: 1.3, leg: 0.78, arm: 0.9, wide: 0.92 }), GAUNT = build({ wide: 0.92, thick: 0.76, arm: 1.12, leg: 0.96 }), WEAR = 0.45, GROW = 1.03, worn = (h) => mix(h, '#3a3434', 0.24);
const SET = { mage: 'mage_', rogue: 'rogue_', knight: 'knight_', barb: 'barbarian_' }, LIMBS = ['ArmLeft', 'ArmRight', 'Body', 'LegLeft', 'LegRight'];
const body = (set) => LIMBS.map((l) => SET[set] + l);
/** Clothes: cloth, trim, trousers and boots of the four suits. */
const suit = (set, C, o = {}) => {
  const cloth = o.cloth || C.cloth, dark = o.dark || shade(cloth, 0.6), trim = o.trim || C.trim, boot = o.boot || mix(C.shoe || '#2c2420', '#5a4030', 0.5), skin = C.skin;
  const d = { mage: { 8: cloth, 3: mix(trim, '#9a9aa8', 0.35), 4: mix(trim, '#c8c8d0', 0.4), 5: o.belt || '#8a5a34', 19: boot, 15: dark, 23: skin }, rogue: { 8: cloth, 9: mix(cloth, '#ffffff', 0.12), 5: o.leather || '#7a5034', 6: o.leather || '#6a4630', 21: o.leather || '#6a4630', 19: dark, 15: boot, 0: skin }, knight: o.metal ? { 3: o.metal, 7: mix(o.metal, '#ffffff', 0.35), 10: mix(o.metal, '#ffffff', 0.2), 8: cloth, 6: mix(cloth, '#5a4030', 0.35), 15: shade(cloth, 0.75) } : { 3: cloth, 7: mix(trim, cloth, 0.35), 10: mix(trim, cloth, 0.4), 8: trim, 6: '#5a4030', 15: dark }, barb: { 8: cloth, 9: cloth, 6: o.leather || '#6a4630', 7: dark, 19: dark, 23: mix(dark, '#8a7a6a', 0.5), 10: o.fur || '#b8aa94', 15: boot } }[set], out = {};
  for (const p of body(set)) out[p] = d; return out;
};
const HAND = {
  necro: [['skStaff'], ['wScythe']], knight: [['1H_Sword'], ['1H_Axe']], monk: [['wWraps'], ['wClaws']], sorc: [['mageStaff'], ['wOrb']], shifter: [['wRoot'], ['wTotem']], rogue: [['2H_Crossbow'], ['Knife', 'Knife_Offhand']], ninja: [['wKatana'], ['wKama']],
};
const HERO_SUIT = { necro: 'mage', knight: 'knight', monk: 'mage', sorc: 'mage', shifter: 'barb', rogue: 'rogue', ninja: 'rogue' };
const known = new Map();
/** What a hero of this class looks like in this gear. looks: {aL, hL, wB}, the kinds of armour, hat and weapon; glows: their colours, if they glow. */
export function heroFigure(cls, C, looks, glows) {
  C = { ...C, cloth: worn(C.cloth), trim: worn(C.trim), ...(C.cape ? { cape: worn(C.cape) } : {}) };
  const { aL, hL, wB } = looks, { wg, ag, hg, cg } = glows, id = ['h', cls, C.cloth, C.hair, aL, hL, wB, wg, ag, hg, cg].join(); let f = known.get(id); if (f) return f; if (known.size > 200) known.clear();
  let set = HERO_SUIT[cls], o = {}; const parts = [], dye = {}, add = (n, d) => { parts.push(n); if (d) dye[n] = d; };
  if (aL === 0) { set = 'rogue'; o = { cloth: mix('#6a4a30', C.cloth, 0.25), leather: '#4a3222', dark: C.cloth }; } else if (aL === 1) { set = 'knight'; o = { metal: '#747c8c', cloth: C.cloth }; } else if (aL === 3) { set = 'knight'; o = { metal: '#a4aebe', cloth: C.cloth }; }
  parts.push(...body(set)); Object.assign(dye, suit(set, C, o)); if (ag && (aL === 1 || aL === 3)) for (const p of body(set)) dye[p] = { ...dye[p], 8: ag, 10: mix(o.metal, ag, 0.35) };
  if (aL === 3) add('spikes', { 2: ag ? mix('#8c96a8', ag, 0.3) : '#8c96a8' });
  const cape = aL === 2 ? shade(C.cloth, 0.55) : C.cape; if (cape) add('knight_Cape', { 8: aL === 2 && ag ? mix(cape, ag, 0.3) : cape });
  // head
  const hood = hL === 0, helm = hL === 1, horns = hL === 3, eye = '#1c1a20';
  if (cls === 'ninja' && !hood) { add('rogue_Head', { 0: C.skin, 1: C.cloth, 3: C.cloth }); if (!helm) add('maskFace', { 29: mix(C.cloth, '#3a3e58', 0.4), 28: C.trim }); }
  else if (hood) add('rogue_Head_Hooded', { 0: cls === 'ninja' ? C.cloth : C.skin, 8: C.cloth, 9: mix(C.cloth, '#ffffff', 0.1), 1: C.hair });
  else if (cls === 'knight') add('knight_Head', { 0: C.skin, 1: C.hair });
  else if (cls === 'monk') add('barbarian_Head', { 0: C.skin, 1: C.hair });
  else if (cls === 'shifter') add('barbarian_Head', { 0: C.skin, 1: C.hair });
  else if (cls === 'sorc') { add('mage_Head', { 0: C.skin, 1: C.hair, 9: C.cloth }); if (!helm) add('hairLong', { 31: C.hair }); }
  else { add('rogue_Head', { 0: C.skin, 1: C.hair }); if (!helm) add(cls === 'necro' ? 'hairLong' : 'tail', { 31: C.hair }); }
  if (helm) add('knight_Helmet', { 3: hg ? mix('#8c94a4', hg, 0.35) : '#8c94a4' }); else if (horns) add('horned', { 1: hg || '#d8a63c' }); else if (hL === 2) add('circlet', { 30: hg || '#d8d0c0' });
  else if (hL < 0) { if (cls === 'shifter') add('barbarian_Hat', { 7: C.fur || '#5a4636' }); if (C.band) add('band', { 28: C.band }); if (cls === 'sorc' && !C.plain) add('mage_Hat', { 9: C.cloth, 5: C.trim }); }
  // hands
  const w = HAND[cls][wB], steel = wg ? mix('#c4ccd8', wg, 0.55) : '#b4bcc8'; for (const n of w) add(n, { 2: steel, 11: steel, 10: steel, ...(wg ? { 30: wg, 22: wg, 18: cls === 'sorc' ? wg : steel } : cls === 'sorc' ? { 22: '#6ac8ff', 30: '#b78cff' } : {}) });
  if (C.shield) add('Badge_Shield', { 8: C.cloth }); if (cg !== undefined) add('amulet', { 30: cg || '#e8e0d0' });
  if (!/hood/i.test(parts.join()) && !dye.maskFace) parts.push('sockets'); f = { id, m: 'man', parts, dye, build: cls === 'shifter' || cls === 'monk' ? BULKY : cls === 'knight' ? MANLY : SLIM, grit: WEAR }; known.set(id, f); return f;
}
const SWING = { knight: ['slice', 'chop', 'sweep'], monk: ['punch', 'punch2', 'kick'], shifter: ['slice', 'chop', 'sweep'] };
/** o: as in drawHero, plus yaw, dead (0..1), whirl (turns), leap, hurt. Answers false if it cannot. */
export function hero(c, cls, C, o, looks, glows) {
  if (!has('man')) return false; const t = o.t || 0, yaw = o.yaw ?? side(o.face), f = o.figure || heroFigure(cls, C, looks, glows), far = looks.wB === 0;
  let clip, at; const stepped = (n) => (o.go ? tread(o.go, 'man', n, (o.size || 1) * GROW) : t * 1.45), pair = looks.wB === 1 && (cls === 'rogue' || cls === 'ninja'), bow = cls === 'rogue' && far, wand = cls === 'sorc' || (cls === 'necro' && far), scythe = cls === 'necro' && !far;
  const atk = bow ? 'shoot' : wand ? 'cast' : scythe ? 'slice2' : pair ? (o.combo % 2 ? 'stab' : 'dual') : (SWING[cls] || SWING.knight)[(o.combo || 0) % 3];
  if (o.dead != null) { clip = 'die'; at = o.dead; } else if (o.whirl != null) { clip = 'spin'; at = 0.4; } else if (o.leap) { clip = 'jump'; at = t / len('man', 'jump'); }
  else if (o.atk > 0) { const q = bow ? 0.1 + o.atk * 0.5 : wand ? 0.12 + o.atk * 0.6 : 0.16 + o.atk * 0.62; clip = o.moving ? atk + '+run' : atk; at = o.moving ? [q, stepped('run')] : q; }
  else if (o.hurt > 0) { clip = 'hit'; at = 1 - o.hurt; } else if (o.pose) { clip = o.pose; at = t / len('man', clip); }
  else { clip = o.moving ? (cls === 'ninja' ? 'run2' : 'run') : bow && !o.calm ? 'aim' : cls === 'monk' ? 'fists' : 'idle'; at = o.moving ? stepped(clip) : t / len('man', clip); }
  return show(c, f, clip, at, yaw + (o.whirl != null ? o.whirl * Math.PI * 2 : 0), (o.size || 1) * GROW);
}

// ---------------------------------------------------------------- monsters
const sk = (n, ...p) => p.map((x) => 'sk' + n + '_' + x), BONES = (n) => sk(n, 'ArmLeft', 'ArmRight', 'Body', 'LegLeft', 'LegRight', 'Jaw').concat('embers'), of = (parts, dye, b = MANLY) => ({ m: 'man', parts, dye, build: b, grit: WEAR });
const all = (parts, d) => Object.fromEntries(parts.map((p) => [p, d]));
const MAN = { idle: 'idle', run: 'walk', atk: 'chop', die: 'die' }, GRIM = { idle: 'idleS', run: 'shamble', atk: 'slice', die: 'die' }, rags = (col, skin, dark = '#3a3230') => ({ ...all(body('barb'), { 6: skin, 9: skin, 8: col, 10: mix(col, '#3a3230', 0.4), 7: dark, 19: skin, 23: skin, 15: dark }) });
/**
 * f: figure, s: size, g: lights [height, radius, colour, strength], a: clips, spd: how fast it walks, fly: height it floats at, alpha
 * d(col): dyes that depend on the colour of the kind
 */
const CAST = {
  rat: { f: { m: 'rat', parts: ['body'] }, s: 0.9, d: (c) => ({ body: { 0: shade(c, 0.62), 1: mix(c, '#c08078', 0.5) } }) },
  bat: { f: { m: 'bat', parts: ['body'] }, s: 1.02, lift: 0.3, g: [0.72, 12, '#ff3a3a', 0.3] },
  spider: { f: { m: 'spider', parts: ['body'] }, s: 0.95, d: (c) => ({ body: { 0: shade(c, 0.55) } }), g: [0.3, 10, '#ff3a2a', 0.35] },
  puff: { f: { m: 'puff', parts: ['body'], line: 0.7 }, s: 0.95, g: [0.5, 26, '#ff8a2a', 0.6] },
  shroom: { f: of([...body('barb'), 'skMinion_Head', 'embers', 'rotCap', 'shelves'], { ...rags('#4a3a30', '#6a6a50', '#2e2620'), skMinion_Head: { 9: '#a89c78' }, embers: { 30: '#d8ff6a' } }, GAUNT), s: 1.08, a: { idle: 'idleS', run: 'shamble', atk: 'punch', die: 'die2' }, spd: 1.5, g: [0.95, 9, '#d8ff6a', 0.25] },
  spitter: { f: { m: 'spitter', parts: ['body'] }, s: 0.95, g: [0.5, 11, '#d8a8ff', 0.35] },
  blob: { f: { m: 'slime', parts: ['meal', 'body'], ghost: 0.8 }, s: 0.95, d: (c) => ({ body: { 26: mix(shade(c, 0.6), '#7a7a3a', 0.35) } }), g: [0.35, 16, '#9aff6a', 0.22] },
  beetle: { f: { m: 'beetle', parts: ['body'] }, s: 0.86, g: [0.32, 8, '#ffc040', 0.3] },
  crab: { f: { m: 'crab', parts: ['body'] }, s: 0.84, g: [0.6, 8, '#ffd040', 0.25] },
  crystal: { f: of(['golem']), s: 1.02, a: { idle: 'fists', run: 'walk', atk: 'punch', die: 'die' }, g: [0.45, 22, '#8cdcff', 0.4] },
  shardling: { f: { m: 'shardling', parts: ['body'] }, s: 0.92, g: [0.5, 22, '#ff9ad5', 0.4] },
  book: { f: { m: 'book', parts: ['body'] }, s: 0.92, g: [0.6, 14, '#b070ff', 0.35] },
  inkling: { f: { m: 'ink', parts: ['body'] }, s: 0.98, g: [0.5, 12, '#9ab0ff', 0.3] },
  ghost: { f: { m: 'man', parts: ['shroud'], ghost: 0.84, build: GAUNT }, s: 1.0, lift: 0.12, a: { idle: 'idleS', run: 'idleS', atk: 'cast', die: 'die' }, g: [0.85, 18, '#a8d8ff', 0.4], d: () => ({ shroud: { 26: '#9aa8c4' } }) },
  sheep: { f: { m: 'bull', parts: ['body', 'wool'] }, s: 0.86, d: () => ({ body: { 0: '#5e586a', 1: '#d8c8a0', 2: '#3c3646', 3: '#d8c8a0', 30: '#c07aff' } }), g: [0.62, 12, '#c070ff', 0.45, 0.72] },
  imp: { f: { m: 'imp', parts: ['body'] }, s: 0.92, g: [0.8, 11, '#ffb83c', 0.35] },
  cloud: { f: { m: 'man', parts: ['shroud', 'storm'], ghost: 0.92, build: GAUNT, dye: { shroud: { 26: '#4a5474', 30: '#d8f4ff' } } }, s: 0.98, lift: 0.14, a: { idle: 'idleS', run: 'idleS', atk: 'raise', die: 'die' }, g: [0.7, 26, '#9ad8ff', 0.42] },
  pillow: { f: of([...body('knight'), 'knight_Helmet', 'void', 'plume', 'wHalberd', 'spikes'], { ...all(body('knight'), { 3: '#59606e', 7: '#7c8494', 10: '#6c7484', 8: '#7a2a2a', 6: '#3a2c24' }), knight_Helmet: { 3: '#667080', 7: '#7c8698' }, spikes: { 2: '#667080' } }), s: 1.04, a: { idle: 'idle', run: 'walk', atk: 'chop2', die: 'die2' }, g: [0.93, 12, '#ff6a4a', 0.35] },
  ghoul: { f: of([...body('barb'), 'skRogue_Head', 'ghoulFace'], { ...rags('#4a3a34', '#7c8c68'), skRogue_Head: { 9: '#8a9a74' } }), s: 0.98, a: { idle: 'idleS', run: 'shamble', atk: 'punch', die: 'die2' }, spd: 1.4, g: [0.9, 9, '#ff5a3a', 0.25] },
  leech: { f: { m: 'leech', parts: ['body'] }, s: 0.95 },
  worm: { f: { m: 'sporeworm', parts: ['body'] }, s: 1.0, g: [1.05, 13, '#c8ff6a', 0.4] },
  miner: { f: of([...body('barb'), 'barbarian_Head', 'miner', 'crystals', 'wPick', 'glowEyes'], { ...rags('#4a4652', '#8a96a8'), barbarian_Head: { 0: '#9cb0c4', 1: '#5a7a94' }, glowEyes: { 30: '#c8f4ff' } }), s: 1.02, a: { ...GRIM, atk: 'chop' }, g: [1.05, 18, '#ffe9a8', 0.35] },
  mimic: { f: { m: 'mimic', parts: ['body'] }, s: 0.98, g: [0.5, 10, '#ffb03a', 0.3] },
  scribe: { f: of(['robe', ...body('mage').slice(0, 3), 'rogue_Head_Hooded', 'glowEyes', 'wQuill', 'wBook'], { ...suit('mage', { cloth: '#2c3c62', trim: '#6a7a9a', skin: '#7aa0a4', shoe: '#1c2030' }), robe: { 26: '#263456' }, rogue_Head_Hooded: { 0: '#7ea6a8', 8: '#2c3c62', 9: '#34466e', 1: '#1c2a3a' }, glowEyes: { 30: '#9af0ff' } }), s: 1.0, slow: 1, a: { idle: 'idleS', run: 'walk', atk: 'cast', die: 'die' }, g: [0.88, 13, '#7ad8ff', 0.35] },
  hound: { f: { m: 'wolf', parts: ['body', 'fangs'] }, s: 0.98, d: () => ({ body: { 0: '#443a56', 1: '#1c1822', 2: '#5e5074', 30: '#ff9aff' } }), g: [0.7, 12, '#e080ff', 0.45, 0.62] },
  eye: { f: { m: 'eye', parts: ['body'] }, s: 0.9, g: [0.68, 20, '#ffc84a', 0.42] },
  thief: { f: of([...body('rogue'), 'rogue_Head_Hooded', 'glowEyes', 'sack'], { ...suit('rogue', { cloth: '#4a5a38', trim: '#8a7a4a', skin: '#8a7a5a' }), rogue_Head_Hooded: { 0: '#241c22', 8: '#3e4c30', 9: '#4a5a38', 1: '#241c22', 2: '#241c22' }, glowEyes: { 30: '#ffe14d' } }), s: 0.86, a: { idle: 'idle', run: 'run2', atk: 'chop', die: 'die' }, spd: 1.6, g: [0.7, 24, '#ffd84d', 0.35] },
  sporecap: { f: { m: 'sporecap', parts: ['body'] }, s: 0.92, g: [0.45, 24, '#d070ff', 0.5] },
  dummy: { f: of([...body('barb'), 'skMinion_Head', 'straw'], { ...all(body('barb'), { 6: '#c8a458', 8: '#d8b868', 9: '#d8b868', 7: '#a8843c', 10: '#e8d490', 19: '#c8a458', 23: '#e8d490', 15: '#a8843c' }), skMinion_Head: { 9: '#d8b868' }, straw: { 27: '#5a4030' } }), s: 1.0, a: { idle: 'T', run: 'T', atk: 'T', die: 'die' } },
  // guardians
  ratmother: { f: { m: 'rat', parts: ['body', 'crown', 'scars'] }, s: 1.08, d: (c) => ({ body: { 0: shade(c, 0.55), 1: '#b07870' } }), g: [0.36, 7, '#ff4030', 0.4, 0.5] },
  knoll: { f: of([...body('barb'), 'barbarian_Head', 'shroomCap', 'longBeard', 'wFork', 'glowEyes'], { ...suit('barb', { cloth: '#3a5a34', trim: '#6a8a4a', skin: '#8aa070', shoe: '#3a2a20' }, { fur: '#7a8a5a', dark: '#4a3a28' }), barbarian_Head: { 0: '#9ab07c', 1: '#5a7a44' }, longBeard: { 31: '#5a7a44' }, glowEyes: { 30: '#d8ff6a' } }), s: 1.1, a: { idle: 'idle', run: 'walk', atk: 'chop2', die: 'die2' }, g: [0.9, 12, '#c8ff5a', 0.3] },
  brack: { f: of([...body('barb'), 'barbarian_Head', 'miner', 'beard', 'crabArmor'], { ...suit('barb', { cloth: '#4a3a30', trim: '#8a6a4a', skin: '#c08a64', shoe: '#2c2018' }), barbarian_Head: { 0: '#c8906a', 1: '#8a3a20' }, beard: { 31: '#8a3a20' } }), s: 1.14, a: { idle: 'fists', run: 'walk', atk: 'punch', die: 'die2' }, g: [1.05, 18, '#ffe080', 0.4] },
  corvin: { f: of(['robe', ...body('mage').slice(0, 3), 'mage_Head', 'collar', 'pages', 'feathers', 'wQuill', 'glowEyes'], { ...suit('mage', { cloth: '#24244a', trim: '#8a8ab0', skin: '#5c78a8', shoe: '#101018' }), robe: { 26: '#1c1c38' }, mage_Head: { 0: '#6484b4', 1: '#12121e', 9: '#24244a' }, glowEyes: { 30: '#ffe070' } }), s: 1.08, lift: 0.08, a: { idle: 'idle', run: 'idle', atk: 'cast', die: 'die' }, g: [0.88, 11, '#ffe070', 0.3] },
  king: { f: of([...BONES('Warrior'), 'skWarrior_Head', 'crown', 'longBeard', 'knight_Cape', 'wLampKing', 'spikes', 'collar'], { ...all(BONES('Warrior').slice(0, 5), { 3: '#4c5068', 4: '#3a3c50', 9: '#8488a0', 18: '#3a2a5c', 6: '#3a3040', 7: '#34303c' }), skWarrior_Head: { 9: '#8c90a8' }, skWarrior_Jaw: { 9: '#8c90a8' }, embers: { 30: '#b48cff' }, longBeard: { 31: '#b8bacc' }, knight_Cape: { 8: '#3a2a5c' }, spikes: { 2: '#4c5068' }, collar: { 26: '#2c2444' } }), s: 1.08, a: { idle: 'idle', run: 'walk', atk: 'chop2', die: 'die2' }, g: [1.36, 24, '#a070ff', 0.55, 0.29, -0.29] },
  // villagers with a skin of their own, and the dead
  oma: { f: of(['robe', ...body('mage').slice(0, 3), 'mage_Calm', 'scarfHead', 'wLampStaff', 'bun'], { ...suit('mage', { cloth: '#4a3c58', trim: '#8a7a96', skin: '#d8c0ac', shoe: '#2c2420' }), robe: { 26: '#3a3044' }, mage_Calm: { 0: '#dcc4b0', 1: '#d4d4dc', 9: '#4a3c58' }, scarfHead: { 27: '#33293e' }, bun: { 31: '#33293e' } }), s: 0.98, g: [1.32, 22, '#ffb040', 0.5, 0.07, -0.29] },
  krims: { f: of([...body('barb'), 'mole', 'miner', 'moleHands'], rags('#5a4430', '#4a382c')), s: 0.94, g: [1.06, 14, '#ffe090', 0.4] },
  mara: { f: of(['robe', ...body('mage').slice(0, 3), 'mole', 'moleHands', 'scarfHead', 'apron', 'wBook'], { ...suit('mage', { cloth: '#2f5a6a', trim: '#e0d8c8', skin: '#7c7f8c', shoe: '#2c2420' }), robe: { 26: '#2f5a6a' }, mole: { 26: '#7c808e', 24: '#9a98a0' } }), s: 0.92 },
  dog: { f: { m: 'dog', parts: ['body'] }, s: 0.86 },
  skelly: { f: of([...BONES('Minion'), 'skMinion_Head', 'skBlade'], { embers: { 30: '#7af0c0' } }), s: 0.98, a: GRIM },
  bhound: { f: { m: 'bonehound', parts: ['body'] }, s: 0.92, g: [0.78, 9, '#7af0c0', 0.4, 0.83] },
  lampghost: { f: { m: 'man', parts: ['shroud', 'wLantern'], ghost: 0.88, build: GAUNT, dye: { shroud: { 26: '#3f8a7c', 30: '#c8ffe8' } } }, s: 0.98, lift: 0.1, a: { idle: 'idleS', run: 'idleS', atk: 'cast', die: 'die' }, g: [0.3, 30, '#7af0c0', 0.5, 0.05, -0.27] },
  feaster: { f: of([...body('knight').filter((n) => !/Body/.test(n)), 'belly', 'skRogue_Head', 'ghoulFace', 'topHat', 'wBone'], { ...all(body('knight'), { 3: '#24212c', 7: '#33303c', 10: '#24212c', 6: '#1c1a22', 15: '#1c1a22' }), skRogue_Head: { 9: '#9ab4a0' }, ghoulFace: { 30: '#7af0c0', 26: '#8aa490' } }), s: 1.04, a: { idle: 'idleS', run: 'walk', atk: 'chop', die: 'die' }, g: [0.9, 10, '#7af0c0', 0.3] },
  panda: { f: { m: 'brute', parts: ['body', 'panda'] }, s: 0.98, slam: 1, g: [1.12, 16, '#ff4a1e', 0.4, 0.3] },
  firefox: { f: { m: 'fox', parts: ['body', 'fangs'], dye: { body: { 30: '#ffb41e' }, fangs: { 30: '#ffb41e', 1: '#241612' } } }, s: 1.12, g: [0.7, 10, '#ffb41e', 0.4, 0.62] },
  hen: { f: { m: 'hen', parts: ['body'] }, s: 0.9 },
  gcrow: { f: { m: 'crow', parts: ['body'] }, s: 0.98, lift: 0.25, g: [0.6, 9, '#7af0c0', 0.35, 0.26] },
};
const dyed = new Map();
function castFigure(shape, col) {
  const k = CAST[shape], id = shape + (k.d ? col : ''); let f = dyed.get(id); if (!f) { if (dyed.size > 300) dyed.clear(); f = { grit: 0.4, ...k.f, id, dye: k.d ? { ...k.f.dye, ...k.d(col) } : k.f.dye }; dyed.set(id, f); } return f;
}
/** Has it a way of falling down, or does it just drop? */
export const falls = (shape) => { const k = CAST[shape]; return knows(shape) && !!(k.a ? k.a.die : modelOf(k.f.m).clips.die); };
export const knows = (shape) => !!CAST[shape] && has(CAST[shape].f.m);
/**
 * How far one round of a movement carries a figure of size 1, in tiles: measured from the feet that touch the ground. Next to it how many rounds a second it can manage.
 * The feet follow the ground that was really covered. Without this everybody slides.
 */
const STEP = { man: { walk: [0.7, 2], shamble: [0.69, 2], run: [2.8, 2.4], run2: [2.03, 2.6] }, rat: { run: [1.79, 3.4] }, spider: { run: [0.55, 4.6] }, wolf: { run: [1.6, 3], walk: [0.54, 2.6] }, fox: { run: [1.57, 3], walk: [0.6, 2.6] }, dog: { run: [1.16, 3], walk: [0.45, 2.6] }, bonehound: { run: [1.58, 3], walk: [0.56, 2.6] }, bull: { run: [1.34, 2.8] }, imp: { run: [1.73, 2.8], walk: [0.81, 2] }, brute: { run: [2.53, 2.2], walk: [1.2, 1.8] }, beetle: { run: [0.42, 5.5] }, crab: { run: [0.5, 5] }, slime: { run: [0.85, 2.8] }, spitter: { run: [0.8, 2.8] }, ink: { run: [0.95, 2.4] }, leech: { run: [0.95, 4] }, mimic: { run: [0.95, 3.4] }, sporeworm: { run: [0.75, 1.9] }, hen: { run: [0.5, 5] } };
/** g: from gait(). Where in the movement somebody is who has come this far. */
function tread(g, m, clip, s) {
  const [far, most] = STEP[m]?.[clip] || [1, 2]; if (g.trod !== g.t) { const dt = Math.max(0, Math.min(0.1, g.t - (g.trod ?? g.t))); g.trod = g.t; g.ph = (g.ph ?? g.run) + dt * Math.min(most, Math.max(0.4, g.v / (far * s))); } return g.ph;
}
/** Faster than a brisk walk? Then run. Changes its mind only when it is worth it. */
const hurries = (g, s, from) => { const v = g.v / s; g.quick = v > (g.quick ? from * 0.75 : from); return g.quick; };
/** o: {scale, face, yaw, go: from gait() when it walks through the world, moving, atk 0..1, dead 0..1, still, extra: parts, dye, grey}. light(y, r, colour, strength, x) paints a light. */
export function creature(c, shape, col, t, o = {}, light = null) {
  if (!knows(shape)) return false; const k = CAST[shape], base = castFigure(shape, col), a = k.a, m = modelOf(k.f.m), s = (o.scale || 1) * k.s * (k.f.m === 'man' ? GROW : 1), pick = (n) => (a ? a[n] : m.clips[n] ? n : n === 'run' && m.clips.run ? 'run' : 'idle');
  if (shape === 'dummy') { const ok = show(c, base, 'T', 0, o.yaw ?? side(o.face) + 0.12 * Math.sin(t * 2), s); return ok; }
  const f = o.extra || o.grey ? alter(base, o) : base; let clip = pick('idle'), at = t / len(k.f.m, clip);
  if (o.dead != null) { clip = pick('die'); at = o.dead; if (clip === 'idle') at = 0; } else if (o.atk > 0 && !(o.slam && m.clips.slam) && o.go && o.moving && k.f.m === 'man' && !k.slow && hurries(o.go, s, 1.35)) { clip = pick('atk') + '+run2'; at = [0.1 + o.atk * 0.8, tread(o.go, 'man', 'run2', s)]; } else if (o.atk > 0) { clip = o.slam && m.clips.slam ? 'slam' : pick('atk'); at = clip === 'idle' ? at : 0.1 + o.atk * 0.8; } else if (o.moving) {
    clip = pick('run'); let legs = clip; if (o.go && STEP[k.f.m]?.[clip]) { if (k.f.m === 'man') { if (!k.slow && clip !== 'run2' && hurries(o.go, s, 1.35)) { legs = 'run2'; clip = clip === 'shamble' ? 'shamble+run2' : 'run2'; } } else if (m.clips.walk && !hurries(o.go, s, k.f.m === 'brute' ? 2.2 : 1.6)) legs = clip = 'walk'; at = tread(o.go, k.f.m, legs, s); if (legs !== clip) at = [at, at]; }
    else at = (t / len(k.f.m, clip)) * (k.spd || 1);
  }
  if (o.still) at = 0; if (k.lift && o.dead == null) { c.save(); c.translate(0, -k.lift * 39 * s); }
  const ok = show(c, f, clip, at, o.yaw ?? side(o.face), s); if (ok && light && k.g && o.dead == null) { const [y, r, q, p, z = 0.12, x = 0] = k.g, w = o.yaw ?? side(o.face), X = z * Math.sin(w) + x * Math.cos(w), Z = z * Math.cos(w) - x * Math.sin(w); light((X - Z) * 32 * s, ((X + Z) * 16 - y * 39) * s, r * s, q, p); }
  if (k.lift && o.dead == null) c.restore(); return ok;
}
function alter(f, o) { const id = f.id + '~' + (o.extra ? o.extra.id : '') + (o.grey ? 'g' : ''); let q = dyed.get(id); if (!q) { q = { ...f, id, ...(o.extra ? { parts: [...f.parts.filter((p) => !(o.extra.drop || []).includes(p)), ...o.extra.parts], dye: { ...f.dye, ...o.extra.dye } } : {}), ...(o.grey ? { tint: '#7c7884', tintA: 0.8, cold: 1 } : {}) }; dyed.set(id, q); } return q; }
/** What the horde was buried in: six looks, by a number from 0 to 1. */
const BURIED = [{ parts: ['skWarrior_Helmet'] }, { parts: ['skMage_Hat'], dye: { skMage_Hat: { 18: '#3a3f60', 9: '#3a3f60', 5: '#a8842e' } } }, { parts: ['skRogue_Hood', 'skRogue_Cape'], dye: { skRogue_Hood: { 18: '#6a2a3a' }, skRogue_Cape: { 18: '#5a2434' } } }, { parts: ['skShield'] }, { parts: ['skAxe'], drop: ['skBlade'] }, { parts: ['band', 'skMinion_Cloak'] }].map((q, i) => ({ ...q, id: 'b' + i }));
export const buried = (seed) => BURIED[Math.floor(seed * 6) % 6];
export const LAMPLESS = { id: 'nolamp', parts: [], drop: ['wLampKing'] };
export const GIANT = { id: 'giant', parts: ['ribs', 'skAxe'], drop: ['skBlade'] };
/** The people of both villages, from their entry in sprites.js. */
export function folk(c, id, f, t, yaw) {
  let q = dyed.get('v:' + id); if (!q) {
    const long = f.wear === 'dress' || f.wear === 'robe', set = f.face === 'bush' || f.wear === 'tunic' ? 'barb' : f.wear === 'shirt' ? 'rogue' : 'mage', C = { cloth: worn(f.top), trim: f.over ? f.col : mix(f.top, '#e0d8c8', 0.4), skin: f.skin, shoe: '#3a2a20' }, parts = body(set), dye = suit(set, C, { dark: f.legs || shade(f.top, 0.7), fur: f.col, leather: f.over === 'vest' ? f.col : undefined }), add = (n, d) => { parts.push(n); if (d) dye[n] = d; };
    if (long) { parts.splice(3, 2); add('robe', { 26: f.top }); } const beard = f.face === 'bush' || f.face === 'tache' || f.hair === 'sides' || f.hair === 'none';
    if (beard) add('barbarian_Calm', { 0: f.skin, 1: f.hc }); else if (f.hair === 'short') add('knight_Calm', { 0: f.skin, 1: f.hc }); else if (f.hair === 'mop') add('mage_Calm', { 0: f.skin, 1: f.hc, 9: f.top }); else { add(f.hair === 'braids' ? 'rogue_Calm' : 'mage_Calm', { 0: f.skin, 1: f.hc, 9: f.top }); if (f.hair === 'bun') add('bun', { 31: f.hc }); else add('hairLong', { 31: f.hc }); }
    if (f.over === 'apron') add('apron', { 25: f.col }); if (f.over === 'shawl' || f.over === 'scarf') add('collar', { 26: f.col }); if (f.over === 'plate') add('spikes', { 2: f.col });
    const hat = { flour: ['cap', '#efe9dc'], cap: ['cap', f.hatc], post: ['cap', '#33405a'], straw: ['straw', '#d9b65e'], helmet: ['miner'] }[f.hat]; if (hat) add(hat[0], hat[1] && { 27: hat[1] });
    const tool = { pick: 'wPick', book: 'wBook', list: 'wBook', slate: 'wBook', spear: 'wHalberd', lamp: 'wLantern', mug: 'wMug' }[f.prop]; if (tool) add(tool, tool === 'wLantern' ? { 30: '#ffc050' } : null); parts.push('sockets'); q = { id: 'v:' + id, m: 'man', parts, dye, build: f.s < 0.8 ? KID : set === 'barb' ? BULKY : long ? SLIM : MANLY, grit: WEAR * 0.8 }; dyed.set('v:' + id, q);
  }
  return show(c, q, 'idle', (t + id.charCodeAt(1) * 0.37) / 1.07, yaw ?? Q + 0.25, f.s * 0.97 * GROW);
}
/** Something that stands about. Things keep to the lines of the ground: yaw 0 looks down to the left, PI / 2 down to the right. */
export function thing(c, m, o = {}) {
  if (!has(m)) return false; const id = 't:' + m + (o.id || ''); let f = dyed.get(id); if (!f) { f = { id, m, parts: o.parts || Object.keys(modelOf(m).parts), dye: o.dye, dim: o.dim || 0.5 }; dyed.set(id, f); }
  const was = models.front; if (o.iso) models.front = false; try { return show(c, f, '', 0, o.yaw || 0, o.s || 1); } finally { models.front = was; }
}
/** Where a point of such a thing is on the screen. */
export const onThing = (yaw, x, y, z) => { const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = z * Math.cos(yaw) - x * Math.sin(yaw); const e = models.front ? 0.2 : Math.PI / 6; return [(X - Z) * 32, (X + Z) * 32 * Math.sin(e) - y * 45.25 * Math.cos(e)]; };
export { CAST, STEP };
export const spare = () => ({ known: known.size, dyed: dyed.size });
