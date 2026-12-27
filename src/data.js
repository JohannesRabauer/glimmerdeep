// Glimmerdeep – game data: acts, classes, skills, enemies, bosses, items.
// Pure data and formulas, no DOM access, so Node can test it.
import { legendOf, legCount } from './relics.js';

export const INK = '#1c2444';
export const FLOORS_PER_ACT = 9;
export const CAMPAIGN_FLOORS = 45;
/** The first floors of every act lie under the open sky. */
export const WILD_FLOORS = 2;
export const isWild = (f) => f >= 1 && f <= CAMPAIGN_FLOORS && (f - 1) % FLOORS_PER_ACT < WILD_FLOORS;
/** Five lost pages per act: on which floors of an act they lie (0 = first floor). */
const PAGE_SPOTS = [1, 3, 4, 6, 8];
/** The page that lies on a campaign floor, or -1. */
export const pageOfFloor = (f) => { if (f < 1 || f > CAMPAIGN_FLOORS) return -1; const p = PAGE_SPOTS.indexOf((f - 1) % FLOORS_PER_ACT); return p < 0 ? -1 : Math.floor((f - 1) / FLOORS_PER_ACT) * 5 + p; };
export const floorOfPage = (i) => Math.floor(i / 5) * FLOORS_PER_ACT + PAGE_SPOTS[i % 5] + 1;
/** How strong a floor is. The campaign has more floors than it has steps of strength, so two floors share roughly one step. */
export const TIER_STEP = 0.58;
export const tierOf = (f) => 1 + (Math.max(1, f) - 1) * TIER_STEP;

export const ACTS = [
  { id: 'cellar', name: { de: 'Fäulniskeller', en: 'Rot Cellars' },
    pal: { kind: 'cellar', bg: '#17121f', f1: '#c9a37a', f2: '#bd9770', deco: '#a88360', wt: '#8a6850', wl: '#6b4e3b', wr: '#553d2e' },
    mobs: ['dust', 'rat', 'bat', 'spider', 'ghoul'], boss: 'ratqueen', light: '#ffd84d' },
  { id: 'grotto', name: { de: 'Sporengrotte', en: 'Spore Grotto' },
    pal: { kind: 'grotto', bg: '#0d1c1c', f1: '#6fb59a', f2: '#64a98f', deco: '#4f937b', wt: '#3f7d74', wl: '#2f615b', wr: '#254d49' },
    mobs: ['hopshroom', 'leech', 'puffer', 'slime', 'beetle', 'worm'], boss: 'knollo', light: '#7ee58a' },
  { id: 'mines', name: { de: 'Scherbenminen', en: 'Shard Mines' },
    pal: { kind: 'mines', bg: '#10122b', f1: '#8f9bd6', f2: '#8490cb', deco: '#b9c3f5', wt: '#5d66a8', wl: '#454c85', wr: '#363c6b' },
    mobs: ['gemling', 'shard', 'crab', 'bat', 'miner', 'mimic'], boss: 'crab', light: '#ff6b6b' },
  { id: 'library', name: { de: 'Versunkenes Archiv', en: 'Sunken Archive' },
    pal: { kind: 'library', bg: '#1a1024', f1: '#b58fc2', f2: '#aa84b8', deco: '#8f6a9e', wt: '#7b4f6b', wl: '#5e3a52', wr: '#4a2d41' },
    mobs: ['book', 'inky', 'ghost', 'dust', 'scribe'], boss: 'kleckso', light: '#5bc8ff' },
  { id: 'castle', name: { de: 'Wachtfeste', en: 'Watch Keep' },
    pal: { kind: 'castle', bg: '#0b0d26', f1: '#7d83c9', f2: '#7379bf', deco: '#f5e08a', wt: '#4b4f96', wl: '#383b75', wr: '#2b2e5e' },
    mobs: ['sheep', 'nightimp', 'cloud', 'pillowknight', 'hound', 'eye'], boss: 'king', light: '#b78cff' },
];
export const TOWN_PAL = { kind: 'hedge', bg: '#12243a', f1: '#8fd47a', f2: '#86cc72', deco: '#f7e36b', wt: '#4fa35c', wl: '#3a8548', wr: '#2e6b3a' };

export const TOWN2_PAL = { kind: 'drystone', bg: '#14161c', f1: '#9a968c', f2: '#908c82', deco: '#c8c0a8', wt: '#6a6a72', wl: '#55555e', wr: '#44444c' };
/** The land above each depth: what you cross before you find the way down. */
export const WILDS = [
  { name: { de: 'Faulfelder', en: 'Blighted Fields' }, nature: 'tree', sky: ['40,30,20', 0.12, 'pollen'], pal: { bg: '#0d120c', f1: '#7f9a58', f2: '#76904f', deco: '#c9b65a', wt: '#3a5a34', wl: '#2e4a2a', wr: '#243c22' } },
  { name: { de: 'Pilzwald', en: 'Fungal Woods' }, nature: 'shroom', sky: ['20,34,40', 0.26, 'spore'], pal: { bg: '#0c1014', f1: '#5f8f86', f2: '#58867d', deco: '#d07ad0', wt: '#3a5a5a', wl: '#2e4a4a', wr: '#243c3c' } },
  { name: { de: 'Scherbenhang', en: 'Shard Slopes' }, nature: 'rock', sky: ['30,30,50', 0.08, 'dust'], pal: { bg: '#101014', f1: '#9a968c', f2: '#908c82', deco: '#7ad8ff', wt: '#6a6a72', wl: '#55555e', wr: '#44444c' } },
  { name: { de: 'Ertrunkenes Ufer', en: 'Drowned Shore' }, nature: 'pillar', sky: ['14,24,46', 0.32, 'rain'], pal: { bg: '#0a0e16', f1: '#7f8fa0', f2: '#768698', deco: '#4a6a8a', wt: '#4a5a6a', wl: '#3c4a5a', wr: '#303c4a' } },
  { name: { de: 'Frostpass', en: 'Frost Pass' }, nature: 'pine', sky: ['40,60,90', 0.1, 'snow'], pal: { bg: '#10141c', f1: '#d8e2ea', f2: '#ccd8e2', deco: '#9ab8d0', wt: '#8a9aa8', wl: '#6a7a88', wr: '#566472' } },
];
/** How each land is reached: which village, where its gate stands, and along which axis the gap in the fence runs. */
export const WAYS = [
  { town: 0, x: 0.9, y: 10, ax: 'y', icon: '🌾', name: { de: 'Feldtor', en: 'Field Gate' }, to: { de: 'Zum Feldtor', en: 'To the field gate' } },
  { town: 0, x: 14, y: 0.9, ax: 'x', icon: '🍄', name: { de: 'Waldweg', en: 'Forest Path' }, to: { de: 'Zum Waldweg', en: 'To the forest path' } },
  { town: 1, x: 0.9, y: 10, ax: 'y', icon: '⛏️', name: { de: 'Minenstraße', en: 'Mine Road' }, to: { de: 'Zur Minenstraße', en: 'To the mine road' } },
  { town: 0, x: 23.1, y: 10, ax: 'y', icon: '⚓', name: { de: 'Landungssteg', en: 'Landing Stage' }, to: { de: 'Zum Landungssteg', en: 'To the landing stage' } },
  { town: 1, x: 14, y: 0.9, ax: 'x', icon: '🏔️', name: { de: 'Passweg', en: 'Pass Road' }, to: { de: 'Zum Passweg', en: 'To the pass road' } },
];
/** Below the campaign the Dark stops borrowing other people's cellars and does its own decorating. Floors take turns. fire: what burns in the torches, air: see SKIES in look.js. */
export const DEEPS = [
  { name: { de: 'Schwelende Tiefe', en: 'The Smoulder' }, fire: '#ff5a34', light: '#ff4a28', air: { amb: 1.35, ambc: [1.2, 0.5, 0.5], ember: 1, mote: 0.5, motec: [1.4, 0.45, 0.2], fog: 0.9, warm: 0.5, cool: 0 } },
  { name: { de: 'Wo es zurückschaut', en: 'Where It Looks Back' }, fire: '#c07aff', light: '#a058ff', air: { amb: 1.6, ambc: [0.85, 0.5, 1.4], mote: 1.4, motec: [1, 0.45, 1.6], fog: 1.3, wet: 0.7, cool: 0.4 } },
  { name: { de: 'Ertrunkenes Licht', en: 'Drowned Light' }, fire: '#5ae8ff', light: '#38c0f0', air: { amb: 1.6, ambc: [0.36, 0.9, 1.25], drip: 1, wet: 1, mote: 0.7, motec: [0.3, 1.1, 1.4], fog: 0.8, cool: 0.8 } },
  { name: { de: 'Das grüne Schweigen', en: 'The Green Hush' }, fire: '#9aff5a', light: '#6ae040', air: { amb: 1.5, ambc: [0.62, 1.05, 0.5], mote: 1.2, motec: [0.7, 1.4, 0.3], fog: 1.7, wet: 0.45, cool: 0 } },
];
export const deepOf = (f) => (f > CAMPAIGN_FLOORS ? DEEPS[(f - CAMPAIGN_FLOORS - 1) % DEEPS.length] : null);
export const zoneName = (f) => (isWild(f) ? WILDS[actOfFloor(f)] : ACTS[actOfFloor(f)]).name;
export const actOfFloor = (f) => Math.floor((f - 1) / FLOORS_PER_ACT) % ACTS.length;
export const isBossFloor = (f) => f % FLOORS_PER_ACT === 0;
/** Two floors of every act play by other rules: on one the lights are out, on the other the Dark comes after you. From the second act on there is a third, right before the guardian: a lantern that wants to be watched. */
export const eventOf = (f) => {
  if (isBossFloor(f) || isWild(f)) return null; const i = (f - 1) % FLOORS_PER_ACT, odd = actOfFloor(f) % 2;
  if (f > CAMPAIGN_FLOORS) return [null, 'dark', 'vigil', 'chase', null][(f * 7) % 5];
  return i === 3 ? (odd ? 'chase' : 'dark') : i === 5 ? (odd ? 'dark' : 'chase') : i === 7 && f > FLOORS_PER_ACT ? 'vigil' : null;
};
/** Good gear comes quickly in the first act, so the Dark has to catch up quickly too: grows over the first six floors, stays for the act, then lets go of a part of it again. */
const swell = (f, k) => 1 + k * Math.min(1, (Math.max(1, f) - 1) / 5) * (1 - 0.4 * Math.max(0, Math.min(1, (f - 10) / 8)));
/** Acts three and four used to be a stroll between a tense start and a hard end: slightly harder blows there, coming and going over five floors. */
const midway = (f) => 1 + 0.06 * Math.max(0, Math.min(1, (f - 15) / 5, (40 - f) / 5));
export const hpScale = (f) => HARD.hp * swell(f, HARD.hpUp) * Math.pow(1.15, tierOf(f) - 1);
/** Blows climb over the whole first act instead of jumping: whoever is still learning the game should not find its hardest part there. */
const climb = (f) => 1 + 0.6 * Math.min(1, (Math.max(1, f) - 1) / 8) - 0.09 * Math.max(0, Math.min(1, (f - 10) / 8));
/** The first three floors are for learning the keys: blows land softer there. */
const gentle = (f) => Math.min(1, 0.35 + 0.2 * f);
export const dmgScale = (f) => gentle(f) * midway(f) * HARD.dmg * climb(f) * Math.pow(1.135, tierOf(f) - 1);
/** How tough the Dark is overall (guardians hit hard enough on their own and get less of it), and what it adds against a second player: more health, harder blows. */
/** How dangerous the player wants it. hp, dmg: what it does to enemies; xp, gold, luck: what it is worth. A saved hero without one plays the middle one. */
export const MODES = [
  { icon: '🕯️', hp: 0.75, dmg: 0.55, xp: 1, gold: 1, luck: 0, name: { de: 'Laternenschein', en: 'Lantern Light' }, desc: { de: 'Für die Geschichte. Gegner sind schwächer.', en: 'For the story. Enemies are weaker.' } },
  { icon: '🔥', hp: 1, dmg: 1, xp: 1, gold: 1, luck: 0, name: { de: 'Wachdienst', en: 'On Duty' }, desc: { de: 'So ist es gedacht.', en: 'The way it’s meant to be.' } },
  { icon: '💀', hp: 1.45, dmg: 1.4, xp: 1.15, gold: 1.4, luck: 0.15, name: { de: 'Letzte Stunde', en: 'The Last Hour' }, desc: { de: 'Gegner sind viel stärker. Dafür gibt es mehr Erfahrung, Gold und bessere Funde.', en: 'Enemies are much stronger, but you get more experience, gold and better finds.' } },
];
export const HARD = { hp: 1.3, dmg: 1.55, hpUp: 0.45, bossHp: 0.72, bossDmg: 0.68, duoHp: 0.85, duoBoss: 0.9, duoDmg: 1.25, moreDmg: 0.35 };
export const xpScale = (f) => Math.pow(1.12, tierOf(f) - 1);
export const xpNeed = (lvl) => Math.round(30 * Math.pow(lvl, 1.7));
export const rankMult = (rank) => 1 + 0.15 * (rank - 1);
// the necromancer's horde: one more for each of the first five levels, then every fourth, and one for every second rank of the skill
export const HORDE_MAX = 16;
export const hordeSize = (level, rank) => Math.min(HORDE_MAX, Math.min(5, level) + Math.floor(Math.max(0, level - 5) / 4) + Math.floor(rank / 2));
/** What a single one is worth in a horde of n. All of them together still get stronger with every new one. */
export const headShare = (n) => 1.15 * Math.max(1, n) ** -0.35;
export const MAX_RANK = 10;

// ---------------------------------------------------------------- enemies
// ai: chase | shoot | charge | cast | none
export const ENEMIES = {
  dust: { name: { de: 'Irrglut', en: 'Ember Wisp' }, shape: 'puff', color: '#b9b3c4', r: 0.28, hp: 10, dmg: 3, speed: 3.0, ai: 'chase', xp: 3 },
  rat: { name: { de: 'Aasratte', en: 'Carrion Rat' }, shape: 'rat', color: '#a98b7a', r: 0.36, hp: 24, dmg: 4, speed: 2.6, ai: 'chase', xp: 6 },
  bat: { name: { de: 'Blutfledermaus', en: 'Blood Bat' }, shape: 'bat', color: '#8a6fb5', r: 0.3, hp: 15, dmg: 4, speed: 3.5, ai: 'chase', fly: 1, xp: 5 },
  spider: { name: { de: 'Gruftspinne', en: 'Crypt Spider' }, shape: 'spider', color: '#6d5a8c', r: 0.36, hp: 22, dmg: 5, speed: 2.1, ai: 'shoot', pcol: '#e8e8f0', el: 'chill', xp: 8 },
  hopshroom: { name: { de: 'Pilzwirt', en: 'Fungal Husk' }, shape: 'shroom', color: '#e8605a', r: 0.36, hp: 28, dmg: 5, speed: 2.6, ai: 'chase', xp: 7 },
  puffer: { name: { de: 'Fäulnisspucker', en: 'Rot Spitter' }, shape: 'spitter', color: '#b07be0', r: 0.36, hp: 22, dmg: 5, speed: 1.9, ai: 'shoot', pcol: '#d8a8ff', el: 'poison', xp: 8 },
  slime: { name: { de: 'Säureschlick', en: 'Acid Ooze' }, shape: 'blob', color: '#7fdc6a', r: 0.42, hp: 32, dmg: 5, speed: 2.1, ai: 'chase', split: 'slimelet', xp: 8 },
  slimelet: { name: { de: 'Schlickbrut', en: 'Ooze Spawn' }, shape: 'blob', color: '#a4ec8f', r: 0.26, hp: 9, dmg: 3, speed: 3.0, ai: 'chase', xp: 2 },
  beetle: { name: { de: 'Panzerkäfer', en: 'Ironshell Beetle' }, shape: 'beetle', color: '#f2b53a', r: 0.38, hp: 30, dmg: 7, speed: 2.2, ai: 'charge', xp: 9 },
  gemling: { name: { de: 'Kristallgolem', en: 'Crystal Golem' }, shape: 'crystal', color: '#7cc7ff', r: 0.4, hp: 46, dmg: 6, speed: 2.1, ai: 'chase', xp: 9 },
  shard: { name: { de: 'Scherbling', en: 'Shardling' }, shape: 'shardling', color: '#ff9ad5', r: 0.32, hp: 22, dmg: 5, speed: 2.2, ai: 'shoot', pcol: '#ffc4e6', xp: 8 },
  crab: { name: { de: 'Stollenkriecher', en: 'Mine Crawler' }, shape: 'crab', color: '#ff7d5c', r: 0.4, hp: 34, dmg: 7, speed: 2.3, ai: 'charge', xp: 9 },
  book: { name: { de: 'Fluchfoliant', en: 'Cursed Tome' }, shape: 'book', color: '#c96a5a', r: 0.3, hp: 16, dmg: 4, speed: 3.6, ai: 'chase', fly: 1, xp: 5 },
  inky: { name: { de: 'Tintengrauen', en: 'Ink Horror' }, shape: 'inkling', color: '#4a4a7a', r: 0.36, hp: 26, dmg: 5, speed: 2.0, ai: 'shoot', pcol: '#6a6ab0', xp: 8 },
  ghost: { name: { de: 'Klageschatten', en: 'Wailing Shade' }, shape: 'ghost', color: '#dfe8ff', r: 0.36, hp: 28, dmg: 8, speed: 2.0, ai: 'cast', fly: 1, xp: 10 },
  sheep: { name: { de: 'Albwidder', en: 'Nightmare Ram' }, shape: 'sheep', color: '#f4f0ff', r: 0.42, hp: 52, dmg: 6, speed: 2.3, ai: 'chase', xp: 10 },
  nightimp: { name: { de: 'Nachtmahr', en: 'Nightmare Imp' }, shape: 'imp', color: '#8d5ad6', r: 0.3, hp: 24, dmg: 5, speed: 3.7, ai: 'chase', xp: 7 },
  cloud: { name: { de: 'Sturmgeist', en: 'Storm Wraith' }, shape: 'cloud', color: '#8f96b8', r: 0.4, hp: 30, dmg: 8, speed: 1.9, ai: 'cast', fly: 1, xp: 10 },
  pillowknight: { name: { de: 'Hohler Wächter', en: 'Hollow Guard' }, shape: 'pillow', color: '#ffb3c8', r: 0.4, hp: 42, dmg: 7, speed: 2.3, ai: 'charge', xp: 10 },
  ghoul: { name: { de: 'Gruftfresser', en: 'Crypt Ghoul' }, shape: 'ghoul', color: '#8fa07c', r: 0.38, hp: 34, dmg: 7, speed: 2.5, ai: 'chase', xp: 9 },
  leech: { name: { de: 'Blutegel', en: 'Blood Leech' }, shape: 'leech', color: '#a04858', r: 0.28, hp: 14, dmg: 4, speed: 3.9, ai: 'chase', xp: 5 },
  worm: { name: { de: 'Sporenwurm', en: 'Spore Worm' }, shape: 'worm', color: '#c8a070', r: 0.4, hp: 40, dmg: 7, speed: 1.3, ai: 'shoot', pcol: '#b8ff5a', el: 'poison', xp: 10 },
  miner: { name: { de: 'Glitzernder Hauer', en: 'Glittering Miner' }, shape: 'miner', color: '#9ad8ff', r: 0.38, hp: 44, dmg: 8, speed: 2.2, ai: 'charge', xp: 10 },
  mimic: { name: { de: 'Truhenbeißer', en: 'Chest Biter' }, shape: 'mimic', color: '#8a5a34', r: 0.38, hp: 50, dmg: 9, speed: 2.9, ai: 'chase', xp: 12 },
  scribe: { name: { de: 'Ertrunkener Schreiber', en: 'Drowned Scribe' }, shape: 'scribe', color: '#5a6a9a', r: 0.36, hp: 32, dmg: 8, speed: 1.9, ai: 'cast', xp: 10 },
  hound: { name: { de: 'Schattenhund', en: 'Shadow Hound' }, shape: 'hound', color: '#b78cff', r: 0.38, hp: 36, dmg: 7, speed: 3.8, ai: 'chase', xp: 10 },
  eye: { name: { de: 'Wachauge', en: 'Watching Eye' }, shape: 'eye', color: '#e0a83e', r: 0.34, hp: 26, dmg: 8, speed: 1.8, ai: 'shoot', pcol: '#ffd84d', fly: 1, xp: 10 },
  thief: { name: { de: 'Schatzdieb', en: 'Treasure Thief' }, shape: 'thief', color: '#5a6a4a', r: 0.32, hp: 150, dmg: 0, speed: 3.15, ai: 'thief', xp: 40 },
  sporecap: { name: { de: 'Sporenkapsel', en: 'Spore Cap' }, shape: 'sporecap', color: '#b060d8', r: 0.34, hp: 26, dmg: 0, speed: 0, ai: 'bomb', xp: 0 },
  inkcopy: { name: { de: 'Corvin?', en: 'Corvin?' }, shape: 'corvin', color: '#6a6ab0', r: 0.95, hp: 16, dmg: 6, speed: 2, ai: 'shoot', pcol: '#4a4a7a', xp: 0 },
  // the training yard: the big ones never give in, the rats fall over and get up again
  dummy: { name: { de: 'Strohmann', en: 'Straw Man' }, shape: 'dummy', color: '#d8b868', r: 0.46, hp: 9000, dmg: 0, speed: 0, ai: 'dummy', xp: 0, yard: 1 },
  strawrat: { name: { de: 'Strohratte', en: 'Straw Rat' }, shape: 'rat', color: '#d8b868', r: 0.36, hp: 24, dmg: 0, speed: 0, ai: 'dummy', xp: 0, yard: 1 },
  pot: { name: { de: 'Urne', en: 'Urn' }, shape: 'pot', color: '#c98a52', r: 0.3, hp: 1, dmg: 0, speed: 0, ai: 'none', xp: 0, prop: 1 },
};

// boss patterns: radial | spread | charge | summon | blasts | blink
export const BOSSES = {
  ratqueen: { name: { de: 'Die Aasmutter, Königin der Brut', en: 'The Carrion Mother, Queen of the Brood' }, short: { de: 'Die Aasmutter', en: 'The Carrion Mother' },
    shape: 'ratmother', color: '#c9a08a', crown: 1, r: 0.9, hp: 620, dmg: 7, speed: 2.4, xp: 90, pcol: '#ffd84d', gap: 3.2,
    patterns: [{ t: 'charge' }, { t: 'spread', n: 5, arc: 0.9, speed: 5.5 }, { t: 'summon', type: 'dust', n: 4 }] },
  knollo: { name: { de: 'Knoll, der Überwucherte', en: 'Knoll the Overgrown' }, short: { de: 'Knoll', en: 'Knoll' },
    shape: 'knoll', color: '#d9534f', crown: 0, r: 1.0, hp: 700, dmg: 8, speed: 1.6, xp: 110, pcol: '#d8a8ff', gap: 3.0,
    patterns: [{ t: 'radial', n: 12, speed: 4.2 }, { t: 'blasts', n: 4, radius: 1.3, delay: 1.1 }, { t: 'summon', type: 'hopshroom', n: 3 }, { t: 'radial', n: 16, speed: 3.6 }] },
  crab: { name: { de: 'Steiger Brack, der Scherbenpanzer', en: 'Foreman Brack the Shardshell' }, short: { de: 'Brack', en: 'Brack' },
    shape: 'brack', color: '#ff6b5c', crown: 0, r: 1.05, hp: 780, dmg: 9, speed: 2.2, xp: 130, pcol: '#9be0ff', gap: 2.8,
    patterns: [{ t: 'charge' }, { t: 'spread', n: 7, arc: 1.3, speed: 6 }, { t: 'blasts', n: 5, radius: 1.3, delay: 1.0 }, { t: 'charge' }, { t: 'summon', type: 'shard', n: 2 }] },
  kleckso: { name: { de: 'Corvin, der Tintenschatten', en: 'Corvin the Ink Shade' }, short: { de: 'Corvin', en: 'Corvin' },
    shape: 'corvin', color: '#6a6ab0', crown: 0, r: 0.95, hp: 820, dmg: 9, speed: 2.0, xp: 150, pcol: '#4a4a7a', gap: 2.7, fly: 1,
    patterns: [{ t: 'blink' }, { t: 'radial', n: 14, speed: 4.4 }, { t: 'blasts', n: 6, radius: 1.3, delay: 1.0 }, { t: 'summon', type: 'book', n: 4 }, { t: 'spread', n: 7, arc: 1.2, speed: 6 }] },
  king: { name: { de: 'Wolfram, der gefallene Nachtwächter', en: 'Wolfram the Fallen Night Watchman' }, short: { de: 'Wolfram', en: 'Wolfram' },
    shape: 'king', color: '#7f86b8', crown: 1, r: 1.15, hp: 1150, dmg: 10, speed: 2.0, xp: 250, pcol: '#b78cff', gap: 2.6,
    patterns: [{ t: 'radial', n: 16, speed: 4.2 }, { t: 'charge' }, { t: 'blasts', n: 7, radius: 1.4, delay: 1.0 }, { t: 'summon', type: 'nightimp', n: 3 }, { t: 'spread', n: 9, arc: 1.5, speed: 6 }, { t: 'blink' }, { t: 'summon', type: 'sheep', n: 2 }] },
};

// ---------------------------------------------------------------- classes
// skill types: shot | melee | nova | blast | dash | buff | summon | form | heal | zone | blink
const sk = (o) => o;
export const CLASSES = {
  necro: {
    name: { de: 'Knochenruferin', en: 'Bonecaller' }, icon: '💀', color: '#9b6bd6',
    blurb: { de: 'Weckt die toten Wächter von einst und lässt sie für sich kämpfen. Hält selbst lieber Abstand.', en: 'Wakes the dead watchmen of old and lets them do the fighting. Prefers to stay well back herself.' },
    hp: 85, res: 110, dmg: 9, speed: 3.5,
    basic: { type: 'shot', rate: 0.48, range: 7.5, speed: 10, vis: 'bone', color: '#f4f0e0' },
    forms: { bone: { basic: { type: 'melee', rate: 0.85, range: 2.3, arc: 2.4, mult: 1, slam: { radius: 2, mult: 3, knock: 1.5, stun: 0.4 } }, buff: { shield: 0.45, speed: -0.15 } } },
    skills: [
      sk({ id: 'buddy', icon: '💀', unlock: 1, cost: 25, cd: 3, type: 'summon', minion: 'skelly', max: 0, mult: 0.6, horde: 1,
        name: { de: 'Totenschar', en: 'Raise the Dead' }, desc: { de: 'Holt deine ganze Schar auf einmal aus der Erde, am liebsten aus den Leichen, die herumliegen. Anfangs folgt dir ein einziger Wächter. Mit Stufe und Rang werden es mehr, und bald kommen auch andere: Hunde, Geister und schlimmere Gäste. Stehen schon alle, schickst du sie auf dein Ziel.', en: 'Raise your whole horde at once, from any corpses lying around if it can. You start with a single warden. Levels and ranks bring more of them, and before long others come too: hounds, ghosts and worse company. If they are all standing already, this sends them at your target.' } }),
      sk({ id: 'boo', icon: '👻', unlock: 2, cost: 30, cd: 7, type: 'nova', radius: 3, mult: 1.6, slow: 3, fear: 1.6, el: 'curse',
        name: { de: 'Totenschrei', en: 'Death Wail' }, desc: { de: 'Ein Schrei aus dem Grab. Wer ihn hört, rennt davon und ist verflucht. Deine Toten hören ihn auch und geraten in Raserei.', en: 'A scream from the grave. Whoever hears it runs, cursed. Your dead hear it too, and go berserk.' } }),
      sk({ id: 'spear', icon: '🦴', unlock: 5, cost: 22, cd: 2.5, type: 'shot', mult: 2.6, speed: 13, pierce: 9, el: 'curse', size: 0.3, vis: 'bone', color: '#fff7d6', knock: 1.1, tear: 1, recoil: 0.35,
        name: { de: 'Knochenspeer', en: 'Bone Spear' }, desc: { de: 'Ein Speer aus Knochen reißt den Boden auf, schleudert alles in seiner Bahn beiseite und zersplittert an der Wand.', en: 'A spear of bone tears up the floor, hurls aside everything in its path and splinters against the wall.' } }),
      sk({ id: 'giant', icon: '🗿', unlock: 8, cost: 60, cd: 25, type: 'summon', minion: 'bonegiant', max: 1, mult: 1.8,
        name: { de: 'Gebeinkoloss', en: 'Bone Colossus' }, desc: { de: 'Ein Koloss aus den Knochen vieler Toter bricht aus dem Boden. Wo er hinschlägt, fliegen Steine, und wo er geht, bebt es.', en: 'A colossus made from the bones of many dead breaks out of the ground. Stones fly where it strikes, and you can feel every step it takes.' } }),
    ],
    weapons: [{ de: 'Knochenstab', g: 'm', en: 'Bone Staff' }, { de: 'Sense', g: 'f', en: 'Scythe' }],
  },
  knight: {
    name: { de: 'Eisenwächter', en: 'Iron Warden' }, icon: '🛡️', color: '#e05a4f',
    blurb: { de: 'Kämpft mit Klinge und Schild und geht keinen Schritt zurück. Steht meistens da, wo es am lautesten ist.', en: 'Blade, shield and not one step back. Always standing wherever it’s worst.' },
    hp: 130, res: 80, dmg: 12, speed: 3.4,
    basic: { type: 'melee', rate: 0.42, range: 1.7, arc: 2.2 },
    skills: [
      sk({ id: 'spin', icon: '🌀', unlock: 1, cost: 17, cd: 3.4, type: 'nova', radius: 2.35, mult: 2.8, knock: 1.5, turns: 3,
        name: { de: 'Wirbelhieb', en: 'Whirl Strike' }, desc: { de: 'Drei volle Drehungen mit der Klinge. Der Wind fegt Geschosse aus der Luft, und der letzte Schwung wirft alle zurück.', en: 'Three full turns of the blade. The wind sweeps shots out of the air, and the last swing throws everyone back.' } }),
      sk({ id: 'rush', icon: '💨', unlock: 2, cost: 17, cd: 5, type: 'dash', dist: 5, mult: 2, knock: 1.5, plow: 1,
        name: { de: 'Sturmangriff', en: 'Shield Charge' }, desc: { de: 'Stürmt vor, pflügt den Boden auf und schiebt mit dem Schild alle vor sich her. An der Wand wird es für sie eng.', en: 'Charge ahead, ploughing up the ground and shoving everyone along on your shield. If there is a wall at the end, so much the worse for them.' } }),
      sk({ id: 'lid', icon: '🛡️', unlock: 5, cost: 25, cd: 14, type: 'buff', dur: 5, buff: { shield: 0.3, reflect: 1, burst: { radius: 2.8, mult: 1.4 } },
        name: { de: 'Schildwall', en: 'Shield Wall' }, desc: { de: 'Hebt den Schild: Geschosse prallen ab und fliegen zurück, Schläge richten viel weniger aus. Am Ende entlädt sich alles, was der Schild geschluckt hat.', en: 'Raise your shield: shots bounce back and blows do far less. When it ends, everything the shield has swallowed comes back out.' } }),
      sk({ id: 'gong', icon: '🔔', unlock: 8, cost: 40, cd: 12, type: 'nova', radius: 3.4, mult: 2.9, stun: 2.2, big: 1, el: 'shock', thunder: 1, knock: 0.9,
        name: { de: 'Donnerschlag', en: 'Thunderclap' }, desc: { de: 'Schmettert die Waffe auf den Schild. Der Boden reißt, der Himmel antwortet mit Blitzen, und wer noch steht, ist betäubt.', en: 'Slam your weapon against your shield. The ground cracks, the sky answers with lightning, and anyone still standing is stunned.' } }),
    ],
    weapons: [{ de: 'Langschwert', g: 'n', en: 'Longsword' }, { de: 'Streitaxt', g: 'f', en: 'War Axe' }],
  },
  monk: {
    name: { de: 'Faustmönch', en: 'Fist Monk' }, icon: '👊', color: '#f29a3a',
    blurb: { de: 'Braucht keine Klinge. Seine Fäuste treffen schneller, als ein Gegner zählen kann.', en: 'Doesn’t need a blade. His fists land faster than you can count.' },
    hp: 110, res: 90, dmg: 8, speed: 3.9,
    basic: { type: 'melee', rate: 0.26, range: 1.5, arc: 1.8 },
    skills: [
      sk({ id: 'flurry', icon: '👊', unlock: 1, cost: 20, cd: 4, type: 'melee', range: 1.9, arc: 2.0, mult: 0.8, hits: 6, finish: { range: 4, arc: 1.1, mult: 1.5, knock: 2 },
        name: { de: 'Schlaghagel', en: 'Hail of Blows' }, desc: { de: 'Sechs Schläge in einem Atemzug. Der letzte trifft nur die Luft, und die wirft alles um, was vor dir steht.', en: 'Six blows in a single breath. The last one hits nothing but air, and the air knocks down everything in front of you.' } }),
      sk({ id: 'kick', icon: '🦶', unlock: 2, cost: 18, cd: 5, type: 'dash', dist: 4.5, mult: 2.0, knock: 3, air: 1,
        name: { de: 'Sprungtritt', en: 'Flying Kick' }, desc: { de: 'Springt mit dem Fuß voran in die Gegner und schießt sie wie Kugeln in die Nächsten.', en: 'Leap feet first into your enemies and send them flying into the ones behind.' } }),
      sk({ id: 'breath', icon: '🍃', unlock: 5, cost: 30, cd: 15, type: 'heal', heal: 0.35, buff: { regen: 4 }, dur: 5, exhale: { radius: 3.4, mult: 1.3, knock: 2 },
        name: { de: 'Innere Ruhe', en: 'Inner Calm' }, desc: { de: 'Einatmen: Deine Wunden schließen sich, und der Sog zieht Gegner heran. Ausatmen: Der Windstoß fegt sie weg, mitsamt ihren Geschossen.', en: 'Breathe in: your wounds close and the pull drags enemies closer. Breathe out: the blast sweeps them away, along with their shots.' } }),
      sk({ id: 'quake', icon: '💥', unlock: 8, cost: 40, cd: 11, type: 'nova', radius: 3.2, mult: 2.9, stun: 1.8, knock: 1.5, big: 1, stomp: 3,
        name: { de: 'Erdstoß', en: 'Earthshaker' }, desc: { de: 'Springt hoch und stampft auf. In drei Ringen brechen Felsen aus dem Boden, werfen Gegner zurück und betäuben sie.', en: 'Jump and stamp down hard. Rock breaks out of the ground in three rings, throwing enemies back and stunning them.' } }),
    ],
    weapons: [{ de: 'Faustbandagen', g: 'f', en: 'Fist Wraps' }, { de: 'Eisenhandschuhe', g: 'f', en: 'Iron Gauntlets' }],
  },
  sorc: {
    name: { de: 'Sturmmagierin', en: 'Storm Mage' }, icon: '✨', color: '#4aa8ff',
    blurb: { de: 'Wirft mit Blitz, Feuer, Frost und Sternen. Auf Abstand verheerend, aus der Nähe schnell umgepustet.', en: 'Lightning, fire, frost and falling stars. Devastating at range, fragile up close.' },
    hp: 90, grow: 17.5, res: 130, dmg: 13.5, speed: 3.5,
    basic: { type: 'shot', rate: 0.45, range: 8, speed: 11, vis: 'spark', color: '#9be0ff', el: 'shock', elc: 0.14, mult: 1.2 },
    skills: [
      sk({ id: 'fire', icon: '🔥', unlock: 1, cost: 22, cd: 2.2, type: 'shot', el: 'burn', mult: 2.1, speed: 9, explode: 1.7, size: 0.32, vis: 'fire', color: '#ff8a3a', ground: 1, recoil: 0.3,
        name: { de: 'Feuerball', en: 'Fireball' }, desc: { de: 'Ein Feuerball mit Rückstoß. Wo er einschlägt, fliegen Trümmer, und der Boden brennt noch eine Weile weiter.', en: 'A fireball with a kick to it. Debris flies where it hits, and the ground keeps burning for a while.' } }),
      sk({ id: 'frost', icon: '❄️', unlock: 2, cost: 28, cd: 8, type: 'nova', radius: 3.2, mult: 1.8, slow: 4, freeze: 1.6, color: '#9be0ff',
        name: { de: 'Frostnova', en: 'Frost Nova' }, desc: { de: 'Eis bricht rings um dich aus dem Boden. Gegner erstarren, und auf der Eisfläche kommt danach kaum einer voran.', en: 'Ice breaks out of the ground all around you. Enemies freeze solid, and hardly anyone gets far on the sheet of ice it leaves behind.' } }),
      sk({ id: 'blink', icon: '🌟', unlock: 5, cost: 20, cd: 5, type: 'blink', range: 6, line: { mult: 1.9, el: 'shock' },
        name: { de: 'Blitzsprung', en: 'Lightning Step' }, desc: { de: 'Du wirst zum Blitz und schlägst woanders wieder ein. Durch alles, was dazwischen steht, fährst du hindurch.', en: 'You turn into lightning and strike somewhere else. You go straight through anything standing in between.' } }),
      sk({ id: 'meteor', icon: '🌠', unlock: 8, cost: 50, cd: 12, type: 'zone', range: 7, radius: 2.6, dur: 3.5, mult: 1.45, vis: 'stars', el: 'burn',
        name: { de: 'Sternenfall', en: 'Starfall' }, desc: { de: 'Reißt Sterne vom Himmel. Jeder schlägt einen Krater, und an der Stelle bleibt kaum ein Stein auf dem anderen.', en: 'Pull stars out of the sky. Each one leaves a crater, and there is not much left of the spot afterwards.' } }),
    ],
    weapons: [{ de: 'Sturmstab', g: 'm', en: 'Storm Staff' }, { de: 'Runenzepter', g: 'n', en: 'Rune Sceptre' }],
  },
  shifter: {
    name: { de: 'Gestaltwandler', en: 'Shapeshifter' }, icon: '🐼', color: '#58b368',
    blurb: { de: 'Hat zwei Tiere in sich: einen Panda, den so schnell nichts umwirft, und einen Fuchs, den keiner einholt.', en: 'Carries two beasts inside him: a panda built like a boulder and a fox that’s very hard to catch.' },
    hp: 100, res: 100, dmg: 9, speed: 3.6,
    basic: { type: 'shot', rate: 0.44, range: 7, speed: 10, vis: 'leaf', color: '#8fe07a', mult: 1.2 },
    forms: {
      panda: { basic: { type: 'melee', rate: 0.52, range: 2.1, arc: 2.6, mult: 2.1, knock: 1.1, slam: { radius: 2.2, mult: 1.35, knock: 1.6, stun: 0.6 } }, buff: { shield: 0.5, regen: 2, speed: -0.08 } },
      fox: { basic: { type: 'melee', rate: 0.2, range: 1.5, arc: 1.8, mult: 0.8, pounce: 4 }, buff: { speed: 0.5, crit: 25 } },
    },
    skills: [
      sk({ id: 'panda', icon: '🐼', unlock: 1, cost: 30, cd: 16, type: 'form', form: 'panda', dur: 14,
        name: { de: 'Pandagestalt', en: 'Panda Form' }, desc: { de: 'Die Verwandlung beginnt mit einem Brüllen, vor dem alles flieht. Danach schlagen die Pranken links, rechts und dann beide in den Boden. Auch die Rolle walzt nieder, was im Weg steht.', en: 'The change starts with a roar that sends everything running. Then the paws come: left, right, and both into the ground. Even your roll flattens whatever is in the way.' } }),
      sk({ id: 'vines', icon: '🌿', unlock: 2, cost: 25, cd: 8, type: 'zone', range: 6.5, radius: 2.3, dur: 4, mult: 0.7, slow: 1, vis: 'vines', el: 'poison', pull: 1.5,
        name: { de: 'Dornenranken', en: 'Thorn Vines' }, desc: { de: 'Wurzeln brechen durch den Boden, packen Gegner und schleifen sie in die Dornen.', en: 'Roots break through the floor, grab enemies and drag them into the thorns.' } }),
      sk({ id: 'fox', icon: '🦊', unlock: 5, cost: 30, cd: 16, type: 'form', form: 'fox', dur: 12,
        name: { de: 'Fuchsgestalt', en: 'Fox Form' }, desc: { de: 'Verwandelt dich in einen Fuchs. Aus vier Schritten Entfernung springst du Gegnern an die Kehle, und was du beißt, blutet.', en: 'Turn into a fox. You leap at throats from four paces away, and what you bite keeps bleeding.' } }),
      sk({ id: 'flop', icon: '🤸', unlock: 8, cost: 35, cd: 9, type: 'blink', range: 5.5, nova: { radius: 2.6, mult: 2.8, stun: 1.2, knock: 1.2 }, leap: 1,
        name: { de: 'Wuchtsprung', en: 'Crushing Leap' }, desc: { de: 'Springt über alles hinweg und kracht mit vollem Gewicht in den Boden. Ein Panda wiegt dabei deutlich mehr.', en: 'Jump over everything and crash into the ground with your full weight. As a panda, that is a good deal more weight.' } }),
    ],
    weapons: [{ de: 'Dornenstab', g: 'm', en: 'Thorn Staff' }, { de: 'Knochentotem', g: 'n', en: 'Bone Totem' }],
  },
  rogue: {
    name: { de: 'Schurkin', en: 'Rogue' }, icon: '🎯', color: '#3fb8a0',
    blurb: { de: 'Handarmbrust, Krähenfüße und ein loses Mundwerk. Schießt aus der Ferne und ist weg, bevor jemand zurückschlägt.', en: 'Hand crossbow, caltrops and a big mouth. Hits what she likes and is gone before it can hit back.' },
    hp: 95, grow: 18.5, res: 100, dmg: 9.8, speed: 3.9,
    basic: { type: 'shot', rate: 0.32, range: 8, speed: 13, vis: 'pebble', color: '#d9d2c0' },
    skills: [
      sk({ id: 'fan', icon: '🎯', unlock: 1, cost: 20, cd: 3, type: 'shot', count: 5, spread: 0.7, mult: 1.3, speed: 12, vis: 'pebble', color: '#ffe9a8', knock: 0.9, recoil: 0.7,
        name: { de: 'Bolzenfächer', en: 'Fan of Bolts' }, desc: { de: 'Fünf Bolzen auf einmal. Der Rückstoß wirft dich nach hinten, die Bolzen werfen Gegner gegen die Wand.', en: 'Five bolts at once. The recoil throws you back, and the bolts throw enemies against the wall.' } }),
      sk({ id: 'roll', icon: '🤸', unlock: 2, cost: 15, cd: 4, type: 'dash', dist: 4.5, mult: 0, after_buff: { dur: 1.6, crit: 60 },
        name: { de: 'Ausweichrolle', en: 'Dodge Roll' }, desc: { de: 'Rollt blitzschnell aus der Gefahr. Nichts trifft dich dabei, und die ersten Schüsse danach sitzen.', en: 'Roll out of danger. Nothing can hit you, and your first shots afterwards hit where it hurts.' } }),
      sk({ id: 'marbles', icon: '🔮', unlock: 5, cost: 25, cd: 9, type: 'zone', range: 0, radius: 2.6, dur: 5, mult: 0.8, slow: 1, vis: 'marbles', el: 'bleed', trip: 1,
        name: { de: 'Krähenfüße', en: 'Caltrops' }, desc: { de: 'Streut Krähenfüße um dich aus. Wer hineintritt, stürzt, blutet und kommt kaum voran.', en: 'Scatter caltrops around you. Anyone who steps in them falls over, bleeds and can barely move.' } }),
      sk({ id: 'luck', icon: '🍀', unlock: 8, cost: 40, cd: 18, type: 'buff', dur: 7, buff: { crit: 45, haste: 0.3, cold: 1 },
        name: { de: 'Kaltes Blut', en: 'Cold Blood' }, desc: { de: 'Dein Puls wird ruhig, und die Welt wird langsam. Gegner und Geschosse kriechen, du nicht.', en: 'Your pulse slows down, and so does the world. Enemies and shots crawl. You don’t.' } }),
    ],
    weapons: [{ de: 'Handarmbrust', g: 'f', en: 'Hand Crossbow' }, { de: 'Wurfmesser', g: 'f', en: 'Throwing Knives' }],
  },
  ninja: {
    name: { de: 'Schattenläufer', en: 'Shadowrunner' }, icon: '🥷', color: '#5a5f8a',
    blurb: { de: 'Kommt aus dem Schatten, schlägt zu und ist wieder verschwunden, ehe jemand „Da!“ rufen kann.', en: 'Quiet and very fast. Walks through shadows where others just see a wall.' },
    hp: 95, res: 100, dmg: 10, speed: 4.1,
    basic: { type: 'melee', rate: 0.3, range: 1.6, arc: 2.0 },
    skills: [
      sk({ id: 'stars', icon: '✴️', unlock: 1, cost: 18, cd: 2.5, type: 'shot', count: 3, spread: 0.35, mult: 1.5, speed: 13, pierce: 2, vis: 'star', color: '#dfe8ff', bounce: 1,
        name: { de: 'Wurfsterne', en: 'Throwing Stars' }, desc: { de: 'Drei Wurfsterne, die mehrere Gegner durchschlagen und von Wänden zurückkommen.', en: 'Three throwing stars that cut through several enemies and come back off the walls.' } }),
      sk({ id: 'hop', icon: '🌑', unlock: 2, cost: 20, cd: 5, type: 'blink', range: 6, nova: { radius: 1.9, mult: 1.6 }, line: { mult: 1.2 },
        name: { de: 'Schattenschritt', en: 'Shadow Step' }, desc: { de: 'Verschwindet im Schatten und taucht anderswo mit einem Hieb wieder auf. Wer dazwischen stand, merkt es zu spät.', en: 'Vanish into the shadows and reappear elsewhere with a strike. Whoever stood in between finds out too late.' } }),
      sk({ id: 'smoke', icon: '💨', unlock: 5, cost: 25, cd: 12, type: 'nova', radius: 3, mult: 0.6, stun: 2.5, buff: { invuln: 1 }, dur: 2, color: '#b8b8c8', smoke: 1,
        name: { de: 'Rauchbombe', en: 'Smoke Bomb' }, desc: { de: 'Dichter Rauch löscht fast alle Fackeln, betäubt Gegner und nimmt ihnen die Sicht. Für einen Moment kann dir nichts etwas anhaben.', en: 'Thick smoke chokes the torches, stuns enemies and leaves them groping about. For a moment nothing can hurt you.' } }),
      sk({ id: 'twins', icon: '👥', unlock: 8, cost: 45, cd: 20, type: 'summon', minion: 'shadow', max: 2, count: 2, mult: 1.0, life: 10,
        name: { de: 'Doppelgänger', en: 'Shadow Doubles' }, desc: { de: 'Zwei Schatten lösen sich von dir und kämpfen eine Weile mit. Sie springen Gegnern direkt in den Rücken.', en: 'Two shadows peel away from you and fight for a while. They step straight behind your enemies’ backs.' } }),
    ],
    weapons: [{ de: 'Katana', g: 'n', en: 'Katana' }, { de: 'Zwillingssicheln', g: 'f', en: 'Twin Sickles' }],
  },
};
/** Suggestions for whoever cannot think of a name. */
export const HERO_NAMES = {
  necro: ['Ottilie', 'Edda', 'Rosamund', 'Wilma', 'Selma', 'Morwen'], knight: ['Kunibert', 'Bruno', 'Konrad', 'Gerold', 'Emil', 'Gernot'], monk: ['Fiete', 'Oskar', 'Benno', 'Ignaz', 'Ruben', 'Poldi'],
  sorc: ['Ida', 'Tilda', 'Luzie', 'Romy', 'Thea', 'Hilda'], shifter: ['Balduin', 'Moritz', 'Pelle', 'Anton', 'Ludo', 'Eberhard'], rogue: ['Jule', 'Lotte', 'Wanda', 'Mina', 'Rosa', 'Fenja'], ninja: ['Kasimir', 'Silas', 'Jaro', 'Leander', 'Vico', 'Nepomuk'],
};
export const CLASS_ORDER = ['necro', 'knight', 'monk', 'sorc', 'shifter', 'rogue', 'ninja'];

/** Who follows the bone caller. lv: from which level, w: how many of them for each one of the others. */
export const BAND = [
  { type: 'skelly', lv: 1, w: 2, name: { de: 'Gebeinwächter', en: 'Bone Warden' }, desc: { de: 'Steht vorn und haut zu.', en: 'Stands in front and hits things.' } },
  { type: 'bhound', lv: 3, w: 1, name: { de: 'Knochenhund', en: 'Bone Hound' }, desc: { de: 'Springt die Schützen in der letzten Reihe an und wirft sie um.', en: 'Leaps at the shooters in the back row and knocks them over.' } },
  { type: 'lampghost', lv: 6, w: 1, name: { de: 'Laternengeist', en: 'Lantern Ghost' }, desc: { de: 'Hält Abstand und wirft Irrlichter, die ihr Ziel suchen und verfluchen.', en: 'Keeps its distance and throws wisps that seek their target and curse it.' } },
  { type: 'feaster', lv: 10, w: 1, name: { de: 'Leichenschmaus', en: 'Funeral Guest' }, desc: { de: 'Frisst Leichen und wird davon satt, dick und stärker.', en: 'Eats corpses and gets full, fat and stronger.' } },
  { type: 'gcrow', lv: 14, w: 1, name: { de: 'Galgenkrähe', en: 'Gallows Crow' }, desc: { de: 'Hackt nach Augen, damit Gegner schwächer zuschlagen. Nach dem Kampf holt sie dir Gold und Tränke.', en: 'Goes for the eyes, so enemies hit less hard. After a fight it fetches your gold and potions.' } },
];
/** The n who come: everybody unlocked and not told to stay at home (away: one bit each), the wardens twice as often. Somebody always comes. */
export function bandOf(n, level, away = 0) {
  const all = BAND.filter((b) => b.lv <= level), some = all.filter((b) => !(away & (1 << BAND.indexOf(b)))), l = some.length ? some : all.slice(0, 1), sum = l.reduce((a, b) => a + b.w, 0), got = l.map(() => 0), out = [];
  for (let i = 1; i <= n; i++) { let k = 0; for (let q = 1; q < l.length; q++) if ((l[q].w * i) / sum - got[q] > (l[k].w * i) / sum - got[k] + 1e-9) k = q; got[k]++; out.push(l[k].type); }
  return out;
}
export const MINIONS = {
  // dmg: what a blow is worth compared to a warden's
  bhound: { hp: 0.36, speed: 6, r: 0.28, rate: 0.7, range: 1.2, dmg: 0.75, leap: 1 },
  lampghost: { hp: 0.32, speed: 3.9, r: 0.26, rate: 1.4, range: 5.5, dmg: 0.85, shot: 1, wisp: 1, fly: 1 },
  feaster: { hp: 0.8, speed: 3.7, r: 0.32, rate: 1, range: 1.3, dmg: 1.45, eats: 1 },
  gcrow: { hp: 0.36, speed: 5.6, r: 0.24, rate: 0.6, range: 1.2, dmg: 0.75, fly: 1, peck: 1, fetch: 1 },
  skelly: { hp: 0.45, speed: 4.3, r: 0.26, rate: 0.8, range: 1.2 },
  archer: { hp: 0.32, speed: 4.0, r: 0.26, rate: 1.0, range: 6, shot: 1 },
  bonegiant: { hp: 1.6, speed: 3.3, r: 0.5, rate: 1.2, range: 1.7, slam: 1 },
  shadow: { hp: 0.6, speed: 4.6, r: 0.3, rate: 0.4, range: 1.3, blink: 1 },
  shade: { hp: 0.8, speed: 4.4, r: 0.3, rate: 0.7, range: 1.3 },
  tiger: { hp: 0.28, speed: 5.4, r: 0.36, rate: 0.55, range: 1.4 },
  fox: { hp: 0.4, speed: 5.6, r: 0.28, rate: 0.5, range: 1.2 },
  decoy: { hp: 1, speed: 0, r: 0.34, rate: 9, range: 0, taunt: 1, pull: 3, still: 1 }, // stands there and is hated
};

// ---------------------------------------------------------------- items
export const SLOTS = ['weapon', 'hat', 'armor', 'charm'];
export const SLOT_ICON = { weapon: '⚔️', hat: '🪖', armor: '🛡️', charm: '📿' };
export const RARITY = [
  { id: 'common', name: { de: 'Gewöhnlich', en: 'Common' }, color: '#e9edf5', w: 60, mult: 1, aff: [0, 0] },
  { id: 'magic', name: { de: 'Magisch', en: 'Magic' }, color: '#6ec3ff', w: 28, mult: 1.25, aff: [1, 2] },
  { id: 'rare', name: { de: 'Selten', en: 'Rare' }, color: '#ffe14d', w: 10, mult: 1.55, aff: [3, 3] },
  { id: 'legend', name: { de: 'Legendär', en: 'Legendary' }, color: '#ff9a3d', w: 2, mult: 2.0, aff: [3, 4] },
];
export const BASES = {
  hat: [{ de: 'Kapuze', g: 'f', en: 'Hood' }, { de: 'Eisenhelm', g: 'm', en: 'Iron Helm' }, { de: 'Stirnreif', g: 'm', en: 'Circlet' }, { de: 'Hörnerhelm', g: 'm', en: 'Horned Helm' }],
  armor: [{ de: 'Lederwams', g: 'n', en: 'Leather Jerkin' }, { de: 'Kettenhemd', g: 'n', en: 'Chain Mail' }, { de: 'Wachmantel', g: 'm', en: 'Watch Cloak' }, { de: 'Plattenharnisch', g: 'm', en: 'Plate Cuirass' }],
  charm: [{ de: 'Amulett', g: 'n', en: 'Amulet' }, { de: 'Siegelring', g: 'm', en: 'Signet Ring' }, { de: 'Talisman', g: 'm', en: 'Talisman' }, { de: 'Runenstein', g: 'm', en: 'Rune Stone' }],
};
export { LEGENDS, SIGNATURE, legendOf } from './relics.js';
// affixes: value(ilvl) and weight for the "power" number
export const AFFIX = {
  dmg: { v: (l) => 3 + 1.2 * l, w: 1, unit: '%', name: { de: 'Schaden', en: 'Damage' }, adj: { de: 'Wuchtig', en: 'Savage' } },
  hp: { v: (l) => 6 + 3.5 * l, w: 0.3, unit: '', name: { de: 'Leben', en: 'Health' }, adj: { de: 'Zäh', en: 'Stalwart' } },
  armor: { v: (l) => 4 + 2 * l, w: 0.6, unit: '', name: { de: 'Rüstung', en: 'Armour' }, adj: { de: 'Gehärtet', en: 'Hardened' } },
  crit: { v: (l) => 3 + 0.4 * l, w: 1.5, unit: '%', name: { de: 'Volltreffer', en: 'Crit Chance' }, adj: { de: 'Tödlich', en: 'Deadly' } },
  haste: { v: (l) => 3 + 0.5 * l, w: 1.2, unit: '%', name: { de: 'Angriffstempo', en: 'Attack Speed' }, adj: { de: 'Rasch', en: 'Swift' } },
  move: { v: (l) => 3 + 0.3 * l, w: 0.8, unit: '%', name: { de: 'Lauftempo', en: 'Move Speed' }, adj: { de: 'Rastlos', en: 'Restless' } },
  cdr: { v: (l) => 3 + 0.4 * l, w: 1, unit: '%', name: { de: 'Kürzere Abklingzeit', en: 'Cooldown Reduction' }, adj: { de: 'Wachsam', en: 'Vigilant' } },
  gold: { v: (l) => 10 + 2 * l, w: 0.2, unit: '%', name: { de: 'Mehr Gold', en: 'More Gold' }, adj: { de: 'Gierig', en: 'Greedy' } },
  leech: { v: (l) => 1 + 0.25 * l, w: 3, unit: '', name: { de: 'Leben pro Treffer', en: 'Health per Hit' }, adj: { de: 'Blutdürstig', en: 'Bloodthirsty' } },
};
export const AFFIX_KEYS = Object.keys(AFFIX);
const PRIMARY = { weapon: ['dmg', (l) => 8 + 7 * l], hat: ['hp', (l) => 12 + 7 * l], armor: ['armor', (l) => 8 + 4 * l] };

let itemSeq = 1;
/** Rolls an item. rng: () => [0,1). opts: {slot, minRar, luck (0..1 shifts toward rare)} */
export function rollItem(rng, ilvl, cls, opts = {}) {
  const slot = opts.slot || SLOTS[Math.floor(rng() * SLOTS.length)];
  const weights = RARITY.map((r, i) => (i === 0 ? r.w * (1 - (opts.luck || 0)) : r.w * (1 + 3 * (opts.luck || 0))));
  let roll = rng() * weights.reduce((a, b) => a + b, 0), rar = 0;
  for (let i = 0; i < weights.length; i++) { roll -= weights[i]; if (roll <= 0) { rar = i; break; } }
  rar = Math.max(rar, opts.minRar || 0);
  const R = RARITY[rar];
  const item = { id: Date.now().toString(36) + '-' + (itemSeq++), slot, rar, ilvl, aff: {} };
  const jitter = () => 0.85 + rng() * 0.3;
  if (PRIMARY[slot]) { const [k, f] = PRIMARY[slot]; item.aff[k] = Math.round(f(ilvl) * R.mult * jitter()); }
  let n = R.aff[0] + Math.floor(rng() * (R.aff[1] - R.aff[0] + 1));
  if (slot === 'charm') n += 1;
  const pool = AFFIX_KEYS.filter((k) => !(k in item.aff));
  let first = null;
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    item.aff[k] = Math.max(1, Math.round(AFFIX[k].v(ilvl) * R.mult * jitter()));
    if (!first) first = k;
  }
  const nBase = slot === 'weapon' ? CLASSES[cls].weapons.length : BASES[slot].length;
  item.base = Math.floor(rng() * nBase);
  item.cls = cls;
  if (rar === 3) { const have = opts.have || [], l = Array.from({ length: legCount(slot) }, (_, i) => i), fresh = l.filter((i) => !have.includes(slot + i)); item.leg = (fresh.length ? fresh : l)[Math.floor(rng() * (fresh.length || l.length))]; } // rather one the hero hasn't got yet
  else item.adj = first;
  return item;
}
export function itemName(item, lang) {
  const leg = legendOf(item); if (leg) return leg[lang];
  const b = item.slot === 'weapon' ? CLASSES[item.cls].weapons[item.base] : BASES[item.slot][item.base];
  const adj = item.adj ? AFFIX[item.adj].adj : { de: 'Schlicht', en: 'Plain' };
  if (lang === 'en') return adj.en + ' ' + b.en;
  return adj.de + { m: 'er', f: 'e', n: 'es' }[b.g] + ' ' + b.de;
}
export function itemPower(item) {
  let p = 0;
  for (const k in item.aff) p += item.aff[k] * AFFIX[k].w;
  return Math.round(p);
}
export const itemPrice = (item) => Math.round((3 + item.ilvl * 1.5) * [1, 2, 4, 8][item.rar]);
/** An item brought up to another level keeps what it is; only the numbers grow. */
export function temper(item, lv) {
  const base = PRIMARY[item.slot];
  for (const k in item.aff) { const f = base && base[0] === k ? base[1] : AFFIX[k].v; item.aff[k] = Math.max(item.aff[k], Math.round((item.aff[k] * f(lv)) / f(item.ilvl))); }
  item.ilvl = lv; return item;
}
export const temperPrice = (item, lv) => Math.round(itemPrice(item) * 0.6 + 40 * (lv - item.ilvl) + 12 * lv);
export const orderPrice = (lv) => Math.round((500 + 30 * lv + 9 * lv * lv) / 50) * 50;
export const potionPrice = (maxFloor) => 12 + 4 * Math.max(1, maxFloor);
export const bagPrice = (level) => 50 + 40 * level;
