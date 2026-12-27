// Glimmerdeep – game loop, combat, AI, input and rendering.
import { HARD, MODES, eventOf,
  ACTS, TOWN_PAL, CLASSES, ENEMIES, BOSSES, MINIONS, BAND, bandOf, RARITY, INK, CAMPAIGN_FLOORS, deepOf, MAX_RANK, tierOf, pageOfFloor, isWild, WILDS, WILD_FLOORS, SLOTS, WAYS, TOWN2_PAL, zoneName, FLOORS_PER_ACT,
  actOfFloor, isBossFloor, hpScale, dmgScale, xpScale, xpNeed, rankMult, hordeSize, headShare,
  rollItem, itemName, itemPrice, potionPrice, bagPrice, temper, temperPrice, orderPrice,
} from './data.js';
import { generate, townMap, yardMap } from './dungeon.js';
import { FOLLOWERS, homeLine, MAX_COMPANY, PEOPLE, QUESTS, questDef, rescueOf, TALK } from './quests.js';
import * as TALES from './tales.js';
import { WAY, DOOR, BEFORE, AFTER, FLAME } from './films.js';
import { mini, lockGame, fishGame, pigGame } from './mini.js';
import { PASSIVES, PASSIVE_MAX, SKILLS, skillOf, runeOn, newAt, effSkill } from './tree.js';
import { RUNES, SLOT_LEVEL, runeLevel } from './skills.js';
import { powers } from './powers.js';
import { relics, legendOf } from './relics.js';
import { events } from './events.js';
import { drawThing, drawOdd, drawLook, FLAT } from './oddities.js';
import * as S from './sprites.js';
import { lift, slab, crackLines, drawMark, drawSpike, drawForce } from './force.js';
import { MADE_OF } from './clangour.js';
import * as GR from './grudge.js';
import * as SL from './slips.js';
import { glyph } from './glyphs.js';
import { sfx as sound, audio, unlockAudio, setMusic, setVolume } from './audio.js';
import * as STORY from './story.js';
import { tr2 as tr, L2 as L, tr as plain, L as Lone, pick, setLang, getLang } from './i18n.js';
import { ui as screen, initUI } from './ui.js';
import { syncer, cleanName } from './sync.js';
import { readPads, BTN } from './pads.js';
import { cloud, guest } from './cloud.js';
import { pack, sumOf, unpackBits } from './resume.js';

const KEY = 'funkeltief-save-v1'; // the game's old name: renaming this would lose every saved hero
const TAU = Math.PI * 2;
const HERO_KEYS = ['id', 'name', 'cls', 'level', 'xp', 'gold', 'potions', 'ranks', 'points', 'equip', 'inv', 'maxFloor', 'acts', 'pages', 'flags', 'kills', 'drought', 'sv', 'load', 'runes', 'skSeen', 'pas', 'away', 'urns', 'town', 'comp', 'owned', 'saved', 'q', 'qd', 'bid', 'bounties', 'built', 'time', 'last', 'mates', 'mateCls', 'diff', 'at', 'grudge', 'slips', 'closed'];
export const INV_MAX = 24, POTION_MAX = 5;

export const G = {
  mode: 'title', paused: false, t: 0, rt: 0, floor: 0, map: null, tiles: null, explored: null, edge: null, dist: null,
  enemies: [], shots: [], minions: [], pickups: [], props: [], zones: [], warns: [], fx: [], texts: [], sched: [], decals: [], flashes: [], corpses: [], waves: [], marks: [], gusts: [], things: [], kick: { x: 0, y: 0 }, punch: 0, torch: null, streak: 0, streakT: 0,
  boss: null, cam: { x: 0, y: 0 }, trauma: 0, freeze: 0, near: null, lights: 0, zoom: 1, touch: false,
  settings: { sound: true, music: true, soundVol: 8, musicVol: 8, shake: true }, flowT: 0, saveT: 0, mapT: 0,
};
export let P = null; // the hero the code is acting for right now; outside of as() always the player at this screen

// ------------------------------------------------------------------ two players
// `lead` owns the saved game. Everybody else is in `crew`: own hero, own bag, but everything about the world is read from and written to the lead.
// `mate` is the second player at the same screen, if there is one, and then the only one in the crew. Players on other computers are in the crew as well, see sync.js.
let lead = null, mate = null, crew = [];
// `me` is only set for a guest in somebody else's world: the hero of this screen, while `lead` is the host's.
let me = null;
const mine = () => me || lead;
/** The interface. While others are playing along online, whatever is meant for one of them opens on their screen, see sync.js. */
const ui = new Proxy(screen, { get: (t, k) => (net.host && k in net.ui ? net.ui[k] : t[k]) });
/** News for everybody, not only for the one who caused it. */
const tell = (m) => (net.host ? net.tell(m) : ui.toast(m)), announce = (a, b) => (net.host ? net.announce(a, b) : ui.banner(a, b)), sayAll = (l, cb, hold) => (net.host ? net.sayAll(l, cb, hold) : ui.dialog(l, cb));
/** Clicks and refusals are for the player they belong to; everything else is heard by whoever is near. */
function sfx(id) {
  if (!net.on) return sound(id); const own = id === 'ui' || id === 'no'; if (own && P && P !== mine()) return net.note(id, true);
  if (!own) net.note(id); if (!net.away()) sound(id);
}
const SHARED = ['gold', 'maxFloor', 'acts', 'pages', 'flags', 'kills', 'drought', 'urns', 'town', 'comp', 'owned', 'saved', 'q', 'qd', 'bid', 'bounties', 'built', 'time', 'diff'];
const MATE_KEYS = ['cls', 'level', 'xp', 'potions', 'ranks', 'points', 'equip', 'inv', 'load', 'runes', 'skSeen', 'pas', 'away'];
// A guest is a second player with a hero from their own account: own gold, and nothing about their own story changes while they help out here.
const GUEST_KEYS = [...MATE_KEYS, 'gold'];
function guestRecord() { const h = { ...mate.home }; for (const k of GUEST_KEYS) h[k] = mate[k]; h.time = (mate.home.time || 0) + (lead.time || 0) - mate.t0; h.last = Date.now(); return JSON.parse(JSON.stringify(h)); }
/** Gold that is found or earned: two purses are both filled, a shared one once. */
function earn(n) { P.gold += n; const own = P.guest ? P : lead; for (const h of heroes()) if (h !== own && (h === lead || h.guest)) h.gold += n; }
export const heroes = () => (crew.length ? [lead, ...crew] : lead ? [lead] : []);
/** The hero something belongs to; what belongs to nobody (any more) is the lead's. */
const whose = (h) => (h && crew.includes(h) ? h : lead);
/** Runs fn with P pointing at hero h. */
export function as(h, fn) { const was = P; P = h; try { return fn(); } finally { if (G.mode === 'play') P = was; } }
const other = (h) => (h === lead ? mate : lead);
/** The nearest hero still on their feet, whoever that is; if nobody is, the nearest one lying there. */
function nearHero(o) { if (!crew.length) return lead; let best = null, bd = 1e9; for (const h of heroes()) { const d = dist(o, h) + (h.dead || lost(h) ? 1e6 : 0); if (d < bd) { bd = d; best = h; } } return best || lead; }
/** A player whose connection has broken down: the hero waits for a while, and nothing touches it. */
const lost = (h) => !!h.net && !h.net.line;
/** The nearest of the others who can still help. */
function helper(h) { let best = null, bd = 1e9; for (const o of heroes()) if (o !== h && !o.dead && !lost(o)) { const d = dist(o, h); if (d < bd) { bd = d; best = o; } } return best; }
/** Who a creature is after. It does not change its mind at every step. */
function preyOf(e) { if (!crew.length) return lead; const h = nearHero(e); if (e.prey && !e.prey.dead && !lost(e.prey) && (e.prey === lead || crew.includes(e.prey)) && dist(e, e.prey) < dist(e, h) + 1.5) return e.prey; return (e.prey = h); }
// input: `mateDev` is 'kb' or the number of a controller; the first player has everything else
let mateDev = null, padList = [];
const NOKEYS = {};
/** Floors that were left on foot or by the way home, as they were: whatever lies there still lies there when you come back. */
const kept = new Map();
const kbHero = () => (mate && mateDev === 'kb' ? mate : mine());
const padHero = (i) => (mate && mateDev === i ? mate : mine());
const autoAim = () => (P.net ? !!P.net.auto : G.touch || P.aim === 'pad');

let cvs, ctx, dpr = 1, W = 0, H = 0, lastT = 0;
const keys = {};
const mouse = { x: 0, y: 0, l: false, r: false };
const joy = { on: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
export const input = { atk: false };
const rnd = Math.random;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ save
let slot = 0, unsaved = false; // the place of this hero in the list; whether the player has been told that saving does not work
function loadRaw() {
  let d; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { d = {}; }
  if (!Array.isArray(d.heroes)) d.heroes = [d.hero || null];
  delete d.hero;
  return d;
}
function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); unsaved = false; } catch { if (!unsaved && G.mode === 'play') ui.toast('⚠️ ' + tr('save_full')); unsaved = true; } }
/** The first empty place; there is always one more. */
const freeSlot = (d) => { const i = d.heroes.findIndex((h) => !h); return i < 0 ? d.heroes.length : i; };
/** Where this hero belongs. Another window of the game may have put somebody else there in the meantime. */
const seat = (d, id) => { const i = d.heroes.findIndex((h) => h && h.id === id); return i >= 0 ? i : d.heroes[slot] ? freeSlot(d) : slot; };
/** The saved heroes for the title screen, `order` with the one played last in front, and the place for a new one. */
export function slots() { const d = loadRaw(), order = d.heroes.map((h, i) => i).filter((i) => d.heroes[i]).sort((a, b) => (d.heroes[b].last || 0) - (d.heroes[a].last || 0)), last = d.heroes[d.slot] ? d.slot : order[0] ?? -1; return { heroes: d.heroes, order, last, free: freeSlot(d) }; }
/** Gives a saved hero another name. It counts as the newer version, so the backup takes it over as well. */
export function renameSlot(i, name) { const d = loadRaw(), h = d.heroes[i], n = cleanName(name); if (!h || (h.name || '') === n) return; h.name = n; h.last = (h.last || 0) + 1; store(d); cloud.touch(); }
export function deleteSlot(i) { const d = loadRaw(), h = d.heroes[i]; if (h && h.id) (d.gone || (d.gone = {}))[h.id] = Date.now(); d.heroes[i] = null; store(d); cloud.touch(); }
export function save() {
  if (net.guest) net.keep(); // the world belongs to the host, only the hero is ours
  const data = Object.assign(loadRaw(), { v: 2, lang: getLang(), settings: G.settings });
  if (lead && !net.guest) {
    if (mate && mate.guest) guest.put(guestRecord()); else if (mate) { const m = {}; for (const k of MATE_KEYS) m[k] = mate[k]; (lead.mates || (lead.mates = {}))[mate.cls] = m; lead.mateCls = mate.cls; }
    lead.last = Date.now(); if (G.mode === 'play') lead.at = pack(G, lead); slot = seat(data, lead.id); const h = (data.heroes[slot] = {}); for (const k of HERO_KEYS) h[k] = lead[k]; data.slot = slot;
  }
  store(data); cloud.touch();
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function newHero(cls) {
  return { id: newId(), name: '', cls, level: 1, xp: 0, gold: 0, potions: 3, ranks: [1, 0, 0, 0], points: 0, equip: { weapon: null, hat: null, armor: null, charm: null }, inv: [], maxFloor: 0, acts: 0, pages: [], flags: {}, kills: 0, sv: 5, town: 0, comp: [], owned: [], saved: [], q: {}, qd: [], bid: null, bounties: 0, built: [], time: 0, last: 0, load: [CLASSES[cls].skills[0].id, null, null, null], runes: {}, skSeen: 1, pas: [0, 0, 0], away: 0, urns: 0, drought: 0 };
}
function runtime(h) {
  Object.assign(h, { x: 0, y: 0, r: 0.3, hp: 1, res: 0, face: 1, dirx: 1, diry: 0, cds: [0, 0, 0, 0], basicCd: 0, atk: 0, buffs: [], dash: null, potCd: 0, moving: false, hurtT: 0, dead: false, moveTo: null, s: {} });
  return h;
}
export function recalc() {
  const c = CLASSES[P.cls];
  const s = { dmg: 0, hp: 0, armor: 0, crit: 5, haste: 0, move: 0, cdr: 0, gold: 0, leech: 0 };
  for (const k in P.equip) { const it = P.equip[k]; if (it) for (const a in it.aff) s[a] += it.aff[a]; }
  // passives from the skill tree
  const pvv = {}, ps = PASSIVES[P.cls];
  (P.pas || []).forEach((r, j) => { if (!r) return; for (const k in ps[j].eff) { const v = ps[j].eff[k]; if (k === 'el') pvv.el = { id: v[0], ch: v[1] * r }; else pvv[k] = (pvv[k] || 0) + v * r; } });
  for (const id of P.built || []) { const b = TALES.BUILDS.find((x) => x.id === id); if (b) for (const k in b.eff) pvv[k] = (pvv[k] || 0) + b.eff[k]; } // what the village has built
  P.pv = pvv;
  for (const k of ['armor', 'crit', 'haste', 'move', 'cdr', 'gold']) s[k] += pvv[k] || 0;
  s.cdr = Math.min(50, s.cdr);
  P.s = s; P.lg = new Set(Object.values(P.equip).map((it) => legendOf(it)?.id).filter(Boolean));
  P.maxHp = Math.round((c.hp + (c.grow || 14) * (P.level - 1) + s.hp) * (1 + (pvv.hp || 0)));
  P.maxRes = c.res + (pvv.res || 0);
  P.dmg = c.dmg * (1 + 0.08 * (P.level - 1)) * (1 + s.dmg / 100) * (1 + (pvv.dmg || 0));
  if (P.guest) matchLead(c, s);
  const sl = lead?.slips; if (sl?.length) { P.maxHp = Math.round(P.maxHp * SL.times(sl, 'myHp')); P.dmg *= SL.times(sl, 'myDmg'); s.move += SL.plus(sl, 'myMove'); s.crit += SL.plus(sl, 'myCrit'); }
  P.hp = Math.min(P.hp, P.maxHp);
  if (P === lead) for (const h of crew) if (h.guest) as(h, () => { const k = P.hp / P.maxHp; recalc(); if (!P.dead) P.hp = Math.max(1, Math.round(P.maxHp * k)); });
}
/** A guest fights about as strongly as the first player, whatever level they come with, so both have something to do. */
function matchLead(c, s) {
  const l = CLASSES[lead.cls], d = P.dmg, h = P.maxHp, wd = c.dmg * (lead.dmg / l.dmg), wh = c.hp + Math.max(0, lead.maxHp - l.hp);
  P.dmg = clamp(d, wd * 0.85, wd * 1.2); P.maxHp = Math.round(clamp(h, wh * 0.85, wh * 1.2)); s.armor = Math.round(clamp(s.armor, lead.s.armor * 0.8, lead.s.armor * 1.5 + 25));
  P.adj = P.dmg > d * 1.02 ? 1 : P.dmg < d * 0.98 ? -1 : 0;
}

// ------------------------------------------------------------------ start / travel
export function newGame(cls, i = 0, diff = 1, name = '') {
  slot = i; if (loadRaw().heroes[i]) deleteSlot(i);
  mate = null; crew = []; kept.clear(); G.floor = 0; lead = P = runtime(newHero(cls)); lead.name = cleanName(name); lead.flags.teach = 1; lead.diff = diff; strolled = 0;
  recalc(); P.hp = P.maxHp; P.res = P.maxRes;
  G.mode = 'play';
  enterTown(true);
  save();
  ui.story(TALES.INTRO, () => { ui.fade(); ui.banner(tr('town'), tr('town_sub')); });
}
/** Brings heroes from older versions up to date. */
function migrate(h) {
  h.name = cleanName(h.name);
  if (!h.sv) { // saves from the 15-floor campaign: move floors and pages to where they are now
    const f = h.maxFloor || 0, a = Math.floor((f - 1) / 3);
    h.maxFloor = f < 1 ? 0 : f > 15 ? f + 10 : a * 5 + ((f - 1) % 3 === 2 ? 5 : ((f - 1) % 3) + 1);
    h.pages = (h.pages || []).map((i) => (i >= 12 ? 20 + (i - 12) * 2 : Math.floor(i / 3) * 5 + (i % 3 === 2 ? 4 : i % 3)));
    h.sv = 2;
  }
  if (h.sv === 2) { // saves from the 25-floor campaign: the pages keep their numbers, the floors move
    const f = h.maxFloor || 0;
    h.maxFloor = f < 1 ? 0 : f > 25 ? f + 10 : Math.floor((f - 1) / 5) * 7 + [1, 2, 4, 6, 7][(f - 1) % 5];
    h.sv = 3;
  }
  if (h.sv === 3) { // saves from the 35-floor campaign: two floors of open country now come before every depth
    const f = h.maxFloor || 0;
    h.maxFloor = f < 1 ? 0 : f > 35 ? f + 10 : Math.floor((f - 1) / 7) * 9 + ((f - 1) % 7) + 3;
    h.sv = 4;
  }
  if (h.sv === 4) { newSkills(h); for (const c in h.mates || {}) newSkills({ cls: c }, h.mates[c]); h.sv = 5; }
  if (h.grudge) h.grudge = GR.cleanGrudge(h.grudge); if (h.closed) h.closed = Array.isArray(h.closed) ? h.closed.slice(-12).map(GR.cleanGrudge).filter(Boolean) : []; if (h.slips) h.slips = h.at && h.at.f > CAMPAIGN_FLOORS ? SL.cleanSlips(h.slips) : []; return h;
}
/** Heroes from before the runes: the ranks stay with the slots, and the specialisation they had is now a rune. */
function newSkills(h, r = h) {
  const old = CLASSES[r.cls || h.cls].skills, rk = r.ranks || [1, 0, 0, 0], pk = r.picks || [];
  r.load = old.map((s, i) => (rk[i] ? s.id : null)); r.runes = {}; old.forEach((s, i) => { if (pk[i]) r.runes[s.id] = pk[i]; }); r.skSeen = 1; delete r.picks;
}
/** Opens the slots this hero is old enough for and puts something into the empty ones. */
function fillSlots() {
  SLOT_LEVEL.forEach((lv, i) => {
    if (P.level < lv) return; if (!P.ranks[i]) P.ranks[i] = 1; if (P.load[i] && skillOf(P.cls, P.load[i])) return;
    const free = [CLASSES[P.cls].skills[i], ...SKILLS[P.cls]].find((s) => s.unlock <= P.level && !P.load.includes(s.id)); P.load[i] = free ? free.id : null;
  });
}
export function continueGame(i = 0) {
  slot = i;
  mate = null; crew = []; kept.clear(); G.floor = 0; lead = P = runtime(Object.assign(newHero('knight'), migrate(loadRaw().heroes[i])));
  recalc(); P.hp = P.maxHp; P.res = P.maxRes;
  G.map = null; G.mode = 'play';
  if (!resume(P.at)) enterTown();
}
/** Back to the floor the game was closed on, as it was. False if it cannot be built again; then the village it is. */
function resume(at) {
  const f = at && at.f; if (!Number.isInteger(f) || f < 1 || f > P.maxFloor || !Number.isInteger(at.seed)) return false;
  const map = generate(f, at.seed), a = actOfFloor(f); map.seed = at.seed;
  if (sumOf(map) !== at.sum || at.foes.some((q) => !ENEMIES[q.t]) || !!map.boss !== !!at.boss) return false;
  G.floor = f; G.lights = P.acts; loadMap(map, map.wild ? WILDS[a].pal : ACTS[a].pal); unpackBits(at.seen, G.explored);
  for (const q of at.foes) {
    const e = mkEnemy0(q.t, q.x, q.y, q.el, q.ch); if (ELITE_MODS[q.mod]) { e.mod = q.mod; if (e.mod === 'swift') e.speed *= 1.35; }
    if (q.hp) e.hp = Math.max(1, Math.round(e.maxHp * q.hp)); if (q.wag) e.wag = 1; if (q.no) e.noLoot = true; if (q.nem && P.grudge) { e.nem = P.grudge; e.maxHp = q.mh || e.maxHp; e.hp = q.hp ? Math.max(1, Math.round(e.maxHp * q.hp)) : e.maxHp; } if (q.k != null) e.kLast = q.k; G.enemies.push(e);
  }
  G.props = at.props.map((p) => ({ ...p })); for (const { x, y, ...p } of at.loot) if (p.kind !== 'item' || (p.item && RARITY[p.item.rar])) G.pickups.push({ ...p, ...(p.item ? { color: itemCol(p.item) } : {}), x, y, tx: x, ty: y, z: 0, t: 0 });
  if (map.boss) { G.boss = mkBoss(map.boss.type, map.boss.x, map.boss.y); if (at.boss === 1) G.enemies.push(G.boss); else { G.boss.dead = true; G.boss.hp = 0; G.boss.x = at.boss.x; G.boss.y = at.boss.y; leaveLight(); } }
  if (at.vigil && at.props.some((p) => p.kind === 'lamp')) { const lit = clamp(Math.floor(at.vigil) || 1, 1, 20) - 1; G.event = { kind: 'vigil', n: 20, lit, t: (lit / 20) * 26, on: lit > 0 ? 1 : 0, next: 2 }; }
  if (at.dark) { G.event = { kind: 'dark', n: at.dark.n, lit: at.dark.lit }; G.torch.fill(0); }
  // where the hero stood, unless that was in the middle of a guardian's hall or the hero had just fallen
  if (at.hp > 0 && canStand(at.x, at.y, P.r) && !(at.boss === 1 && Math.hypot(at.x - G.boss.x, at.y - G.boss.y) < 14)) { P.x = at.x; P.y = at.y; }
  if (at.hp > 0) P.hp = Math.max(1, Math.round(P.maxHp * clamp(at.hp, 0.5, 1))); P.cocoa = clamp(at.cocoa | 0, 0, 6);
  [G.cam.x, G.cam.y] = S.iso(P.x, P.y); addBuff('up', 3, { invuln: 1 }); // a moment to find one's bearings
  spawnCompany(); reveal(); arrive(f); return true;
}
export function toTitle() { if (net.guest) return net.close(); save(); net.close(); cloud.push().catch(() => {}); guest.end(); G.mode = 'title'; P = lead = mate = null; crew = []; mateDev = null; document.body.classList.remove('duo'); ui.showTitle(); }

/** The second player steps in: with the hero of that class they played before, or a new one at the same level. */
export function join(cls, device, own) {
  if (crew.length || !lead || net.on) return;
  const old = own || (lead.mates || {})[cls];
  mate = runtime(Object.assign(newHero(cls), old || {})); mateDev = device; crew = [mate];
  if (own) { mate.guest = true; mate.home = JSON.parse(JSON.stringify(own)); mate.t0 = lead.time || 0; }
  sharing(mate, !own);
  mate.aim = device === 'kb' ? 'kb' : 'pad'; if (device === 'kb') lead.aim = 'pad';
  as(mate, () => {
    if (!own) while (P.level < lead.level) { P.level++; P.points++; }
    fillSlots();
    if (!old && lead.maxFloor > 1) for (const slot of ['weapon', 'hat', 'armor', 'charm']) P.equip[slot] = rollItem(rnd, Math.round(tierOf(lead.maxFloor)), cls, { slot, minRar: 1 });
    recalc(); P.hp = P.maxHp; P.res = P.maxRes; beside(P, lead);
    flash(P.x, P.y, 260, '#5ab0ff', 0.7); burst(P.x, P.y, '#9be8ff', 18);
  });
  document.body.classList.add('duo'); ui.dirty = true; sfx('level'); ui.banner(called(mate), tr('p2_joined')); G.enemies.forEach(toughen); save();
}
/** From now on this hero lives in the world of the lead: `purse` if they even share their gold. */
function sharing(h, purse) { for (const k of SHARED) if (purse || k !== 'gold') Object.defineProperty(h, k, { configurable: true, enumerable: true, get: () => lead[k], set: (v) => { lead[k] = v; } }); }
/** The second player brings a hero of their own: one from their account, or a new one of class cls. */
export function joinGuest(h, cls, device, name) {
  if (crew.length || !lead || !guest.in || (h && (!CLASSES[h.cls] || h.id === lead.id))) return sfx('no');
  const own = h ? migrate(JSON.parse(JSON.stringify(h))) : newHero(cls);
  if (!h) own.name = cleanName(name);
  guest.take(own); join(own.cls, device, own); guest.push();
}
export function leave() {
  if (!mate) return;
  save(); const home = mate.guest; if (home) guest.end().then((why) => ui.toast('☁️ ' + tr(why ? 'gu_' + why : 'gu_home')));
  gone(mate); mate = null; mateDev = null; document.body.classList.remove('duo');
  ui.dirty = true; if (!home) ui.toast(tr('p2_left'));
}
/** A hero leaves the world: what they have summoned goes with them, what is still in the air belongs to the lead. */
function gone(h) {
  G.minions = G.minions.filter((m) => m.own !== h); burst(h.x, h.y, '#9be8ff', 14);
  for (const o of [...G.shots, ...G.zones, ...G.sched, ...G.things]) if (o.own === h) o.own = lead;
  crew = crew.filter((o) => o !== h); for (const p of G.pickups) if (!crew.length || p.own === h) p.own = null;
  G.enemies.forEach(toughen); if (lead.dead && !crew.some((o) => !o.dead)) standUp(lead, 0.4);
}
/** Both players trade their input devices. */
export function swapControls() {
  if (!mate) return;
  if (mateDev === 'kb') { const p = padList.find((q) => q.i === lastPad) || padList[0]; if (!p) return sfx('no'); mateDev = p.i; } else mateDev = 'kb';
  mate.aim = mateDev === 'kb' ? 'kb' : 'pad'; lead.aim = mateDev === 'kb' ? 'pad' : 'kb';
}
function beside(h, o) { h.x = o.x; h.y = o.y; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.6, x = o.x + Math.cos(a) * 0.9, y = o.y + Math.sin(a) * 0.9; if (canStand(x, y, 0.3)) { h.x = x; h.y = y; break; } } h.dash = null; h.moveTo = null; }
/** Everybody to the lead. */
const gather = () => { for (const h of crew) beside(h, lead); };
function standUp(h, part) { h.dead = false; h.downT = 0; h.rev = 0; h.hp = Math.max(1, Math.round(h.maxHp * part)); h.res = h.maxRes; h.burnT = h.poisT = h.chillT = 0; h.hurtT = 0; as(h, () => addBuff('up', 1.6, { invuln: 1 })); }
/** A fallen hero gets up when somebody stays close for a moment, or alone after a while. */
function updateDown(dt) {
  const o = helper(P); if (!o) return;
  P.downT -= dt;
  if (dist(P, o) < 1.5) P.rev = (P.rev || 0) + dt / 2.2; else P.rev = Math.max(0, (P.rev || 0) - dt * 0.5);
  if (P.rev < 1 && P.downT > 0) return;
  const helped = P.rev >= 1; if (!helped && dist(P, o) > 5) beside(P, o);
  standUp(P, helped ? 0.5 : 0.3); ring(P.x, P.y, 1.8, '#7ee58a', 0.5); flash(P.x, P.y, 220, '#7ee58a', 0.5); sfx('skill'); if (net.host) tell('💚 ' + tr('net_up', { p: called(P) })); else ui.toast('💚 ' + tr('p2_up'));
}
const spread = (x, y) => Math.max(Math.abs((x[0] - y[0]) * G.zoomBase * 0.62) / (W * 0.72), Math.abs((x[1] - y[1]) * G.zoomBase * 0.62) / (H * 0.56));
/** Both heroes share one screen: nobody walks out of it, and whoever stands still is fetched. */
function leash(h, ox, oy, dt) {
  const o = other(h); if (!o || o.dead || h.dead) return;
  h.still = Math.hypot(h.x - ox, h.y - oy) > 1.2 * dt ? 0 : (h.still || 0) + dt; // really covering ground, not just pushing against a wall
  const at = S.iso(o.x, o.y), now = spread(S.iso(h.x, h.y), at);
  if (now <= 1 || now <= spread(S.iso(ox, oy), at)) { h.pull = 0; return; }
  if (!h.dash && !h.leap) { h.x = ox; h.y = oy; }
  h.pull = (h.pull || 0) + dt;
  if (now > 1.6 || (h.pull > 0.9 && o.still > 0.5 && !o.pull) || h.pull > 3) { h.pull = 0; burst(o.x, o.y, '#9be8ff', 8, false); beside(o, h); burst(o.x, o.y, '#9be8ff', 8, false); }
}
/** Give an item to the other player. */
export function give(item) {
  const o = other(P), i = P.inv.indexOf(item); if (!o || i < 0) return;
  if (o.inv.length >= INV_MAX) { sfx('no'); return ui.toast('🎒 ' + tr('bagfull')); }
  P.inv.splice(i, 1); o.inv.push(item); sfx('item'); save();
}

/** A flame that was won stays where the guardian fell until somebody takes it. */
function leaveLight() { if (G.boss && G.boss.dead && storyBoss() && !G.props.some((p) => p.kind === 'light')) { const a = actOfFloor(G.floor); G.props.push({ kind: 'light', x: G.boss.x, y: G.boss.y, color: ACTS[a].light, act: a }); } }
/** Remembers the floor that is being left. Creatures go back to their places, a guardian recovers. */
function keepFloor() {
  const f = G.floor; if (!f || !G.map || G.map.town || G.map.yard) return;
  leaveLight();
  const alive = G.enemies.filter((e) => !e.dead && e.hp > 0);
  for (const e of alive) { settle(e, true); if (e.boss) { e.hp = e.maxHp; e.x = G.map.boss.x; e.y = G.map.boss.y; } }
  kept.set(f, { map: G.map, pal: G.pal, enemies: alive, pickups: G.pickups.filter((p) => !p.got), props: G.props, boss: G.boss, explored: G.explored, event: G.event && G.event.kind === 'chase' ? null : G.event });
  for (const k of kept.keys()) if (Math.abs(k - f) > FLOORS_PER_ACT) kept.delete(k);
}
/** A free place near (x, y), at least `min` steps of space away from it and from everything in `from`. */
function clearSpot(x, y, min, from = []) {
  const F = fieldTo(x, y), w = G.map.w; let best = null, bs = -1e9;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const q = { x: Math.floor(x) + dx + 0.5, y: Math.floor(y) + dy + 0.5 }, d = Math.hypot(q.x - x, q.y - y);
    if (d < min || !canStand(q.x, q.y, 0.35)) continue; const way = F[Math.floor(q.y) * w + Math.floor(q.x)]; if (way < 0 || way > 12) continue;
    const v = Math.min(3.2, ...from.map((o) => dist(o, q))) * 3 - d - way * 0.2; if (v > bs) { bs = v; best = q; }
  }
  return best || { x, y };
}
function loadMap(map, pal, at) {
  ui.fade();
  if (net.host) screen.arrive(); G.map = map; G.tiles = S.makeTiles(pal, map.wild ? map.nature : null); G.pal = pal;
  G.explored = new Uint8Array(map.w * map.h);
  G.edge = new Uint8Array(map.w * map.h);
  fields.clear();
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (map.tiles[y * map.w + x]) continue;
    let e = 0;
    const er = map.wild ? 3 : 1; for (let dy = -er; dy <= er && !e; dy++) for (let dx = -er; dx <= er; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < map.w && yy < map.h && map.tiles[yy * map.w + xx]) { e = 1; break; } }
    const fl = (xx, yy) => xx >= 0 && yy >= 0 && map.tiles[yy * map.w + xx] > 0;
    G.edge[y * map.w + x] = e ? (map.big && map.big.has(y * map.w + x) ? 3 : fl(x - 1, y) || fl(x, y - 1) || fl(x - 1, y - 1) ? 2 : 1) : 0;
  }
  // wall torches: on tall walls that face a floor tile to the south (left face) or east (right face)
  G.torch = new Int8Array(map.w * map.h);
  if (!map.town && !map.wild) for (let y = 0; y < map.h - 1; y++) for (let x = 0; x < map.w - 1; x++) {
    const i = y * map.w + x;
    if (G.edge[i] !== 1) continue;
    const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    if (h % 5) continue;
    if (map.tiles[i + map.w] === 1) G.torch[i] = -1; else if (map.tiles[i + 1] === 1) G.torch[i] = 1;
  }
  const along = G.minions.filter((m) => !m.ally && !m.def.still && m.hp > 0 && m.life > 0 && heroes().includes(m.own));
  G.enemies = []; G.shots = []; G.minions = along; G.pickups = []; G.zones = []; G.warns = []; G.fx = []; G.texts = []; G.sched = []; G.decals = []; G.flashes = []; G.corpses = []; G.waves = []; G.marks = []; G.gusts = []; G.things = []; G.streak = 0;
  G.props = map.props.map((p) => ({ ...p }));
  G.boss = null; G.near = null; G.event = null; G.ink = 0;
  for (const h of heroes()) {
    if (h.dead) standUp(h, 0.5);
    h.x = (at || map.start).x; h.y = (at || map.start).y; h.dash = h.leap = h.order = h.whirl = null; h.moveTo = null; h.near = null; h.cocoa = 0; h.buffs = h.buffs.filter((b) => !b.form); letGo(h);
  }
  gather();
  // whatever a hero has summoned follows through every gate and staircase, in a ring around its master
  along.forEach((m, i) => { const a = i * 2.4 + 0.8, d = 0.9 + (i % 3) * 0.35; m.x = m.own.x + Math.cos(a) * d; m.y = m.own.y + Math.sin(a) * d; if (!canStand(m.x, m.y, m.r)) { m.x = m.own.x; m.y = m.own.y; } m.px = m.x; m.py = m.y; m.back = m.jam = 0; m.cd = 0.4; });
  const [cx, cy] = S.iso(P.x, P.y); G.cam.x = cx; G.cam.y = cy;
  mouse.l = mouse.r = false; input.atk = false;
  reveal();
}
export function enterTown(first) {
  if (P !== lead) return as(lead, () => enterTown(first));
  keepFloor();
  const yard = G.map && G.map.yard, back = !yard && G.floor && G.floor <= CAMPAIGN_FLOORS ? WAYS[actOfFloor(G.floor)] : null;
  G.floor = 0; G.lights = P.acts; G.offer = null; if (lead.slips?.length) { lead.slips = []; for (const h of heroes()) as(h, recalc); }
  if (P.acts < 2) P.town = 0;
  const tm = townMap(P.town || 0, P.acts); tm.town = true; tm.which = P.town || 0;
  // whoever comes home walks in through the gate they left by
  if (back && back.town === (P.town || 0)) tm.start = back.ax === 'x' ? { x: back.x, y: 3.2 } : { x: back.x < 12 ? 3 : tm.w - 3, y: back.y };
  if (yard) { const d = tm.props.find((p) => p.kind === 'dummy'); tm.start = { x: d.x, y: d.y + 1.3 }; }
  loadMap(tm, P.town ? TOWN2_PAL : TOWN_PAL);
  G.explored.fill(1); countRescued();
  G.props = G.props.filter((p) => (p.act == null || P.acts > p.act) && (p.saved == null || P.saved.includes(p.saved)));
  for (const p of G.props) if (p.kind === 'cart') p.goal = P.acts < 5 && WAYS[P.acts].town !== (P.town || 0);
  spawnHens(); if (!P.town) placeBuilds();
  for (const h of heroes()) { h.hp = h.maxHp; h.res = h.maxRes; } spawnCompany();
  // a flame has come home: show what it changes, once
  if (P.acts >= 1 && P.acts <= 4 && !P.town && !P.flags['cut' + P.acts] && !P.flags['oma' + P.acts]) { P.flags['cut' + P.acts] = 1; const n = P.acts; ui.story(TALES.HOMECOMING[n - 1], () => announce(tr('town'), tr('home_sub' + n))); }
  if (P.town && !P.flags.grey) { P.flags.grey = 1; G.sched.push({ own: P, t: 1.2, fn: () => sayAll(TALK.grey) }); }
  else if (!P.town && P.acts >= 2 && !P.flags.carter) { P.flags.carter = 1; G.sched.push({ own: P, t: 1.2, fn: () => sayAll(TALK.carter) }); }
  if (!first) { announce(tr(P.town ? 'town1' : 'town'), tr(P.town ? 'town1_sub' : 'town_sub')); save(); }
}
/** Behind the village: straw men to try out skills, runes and gear on. No experience, no loot, no danger. */
export function enterYard() {
  if (P !== lead) return as(lead, enterYard);
  G.floor = Math.max(1, P.maxFloor - (isBossFloor(P.maxFloor) ? 1 : 0));
  const map = yardMap(); loadMap(map, WILDS[0].pal); G.explored.fill(1);
  for (const s of map.spawns) { const e = mkEnemy(s.type, s.x, s.y); e.home = s; G.enemies.push(e); }
  G.yard = { sum: [], dps: 0, t: 0 }; spawnCompany(); sfx('stairs'); announce(tr('yard'), tr('yard_sub'));
}
/** Straw men stay where they are and rats get up again; counts what the heroes deal. */
function tickYard(dt) {
  const y = G.yard; y.t += dt; y.sum = y.sum.filter((q) => y.t - q.t < 5); const span = y.sum.length ? Math.max(1, y.t - y.sum[0].t) : 1; y.dps = Math.round(y.sum.reduce((a, q) => a + q.d, 0) / span);
  for (const e of G.enemies) {
    if (e.dead) { if ((e.goneT = (e.goneT || 0) + dt) > 3) { const k = mkEnemy(e.type, e.home.x, e.home.y); k.home = e.home; G.enemies.push(k); e.home = null; burst(k.x, k.y, '#d8b868', 6, false); } continue; }
    if (e.type === 'dummy' && !(e.liftT > 0)) { e.kx = e.ky = 0; e.x += (e.home.x - e.x) * Math.min(1, dt * 6); e.y += (e.home.y - e.y) * Math.min(1, dt * 6); }
    e.calm = (e.calm || 0) + dt; if (e.calm > 4) e.hp = e.maxHp;
  }
  G.enemies = G.enemies.filter((e) => !e.dead || e.home);
}
/** `from`: 'below' when climbing back up, 'fresh' to forget how the act was left. */
export function enterFloor(f, from) {
  if (P !== lead) return as(lead, () => enterFloor(f, from));
  keepFloor(); if (from === 'fresh') kept.clear();
  if (kept.has(f)) return backTo(f, from);
  G.floor = f;
  P.maxFloor = Math.max(P.maxFloor, f);
  const a = actOfFloor(f), act = ACTS[a];
  const seed = (Math.random() * 2 ** 31) | 0, map = generate(f, seed); map.seed = seed;
  loadMap(map, map.wild ? WILDS[a].pal : act.pal);
  const sl = P.slips || [], few = SL.has(sl, 'few'), more = SL.has(sl, 'more'), fast = SL.times(sl, 'fast');
  for (const s of map.spawns) {
    if (few && !s.elite && !s.champ && !ENEMIES[s.type].prop && rnd() < 0.36) continue; G.enemies.push(mkEnemy(s.type, s.x, s.y, s.elite || (few && !ENEMIES[s.type].prop && rnd() < 0.16), s.champ));
    if (more && !s.elite && !s.champ && !ENEMIES[s.type].prop && rnd() < 0.45) { const at = clearSpot(s.x, s.y, 0.7); G.enemies.push(mkEnemy(s.type, at.x, at.y)); }
  }
  if (fast > 1) for (const e of G.enemies) e.speed *= fast;
  G.props = G.props.filter((p) => p.kind !== 'page' || (pageOfFloor(f) >= 0 && !P.pages.includes(pageOfFloor(f))));
  const story = f <= CAMPAIGN_FLOORS;
  G.props = G.props.filter((p) => { if (p.kind === 'cage') { p.v = a * 2 + p.slot; p.who = 'v' + p.v; return story && !P.saved.includes(p.v); } return p.kind !== 'relic' || (story && P.q['relic' + a] === 0); });
  spawnCompany();
  for (const p of G.props) if (p.kind === 'chest' && f > 1 && rnd() < 0.28) p.cursed = 1;
  const gate = (g) => (g.ax ? { ax: g.ax, way: a, gate: g.door ? 'door' : 'path' } : {});
  if (map.exit) G.props.push({ kind: 'stairs', x: map.exit.x, y: map.exit.y, ...gate(map.exit) });
  if (map.up) G.props.push({ kind: 'up', x: map.up.x, y: map.up.y, home: (f - 1) % FLOORS_PER_ACT === 0, ...gate(map.up) });
  if (map.boss) { G.boss = mkBoss(map.boss.type, map.boss.x, map.boss.y); G.enemies.push(G.boss); }
  const g = !solo() ? null : P.grudge; if (g && !map.boss && GR.turnsUp(g, f)) { // somebody has been waiting for this
    const far = G.enemies.filter((e) => !e.def.prop && !e.champ && Math.hypot(e.x - map.start.x, e.y - map.start.y) > 11), o = far[Math.floor(Math.random() * far.length)];
    if (o) { G.enemies.splice(G.enemies.indexOf(o), 1, GR.promote(mkEnemy(g.t, o.x, o.y, true), g, Object.keys(ELITE_MODS))); g.f = f; }
  }
  fate.start(SL.has(sl, 'dark') && !map.boss && !map.wild ? 'dark' : eventOf(f), !map.boss && f > 2 && (f === 5 && !P.flags.thief || rnd() < 0.16 || SL.has(sl, 'thief'))); if (f === 5) P.flags.thief = 1;
  arrive(f); const ev = G.event; if (ev) { const k = 'ev_' + (ev.kind === 'chase' && f > CAMPAIGN_FLOORS ? 'walk' : ev.kind); announce(tr(k), tr(k + '_d')); }
}
function backTo(f, from) {
  const k = kept.get(f), down = k.props.find((p) => p.kind === 'stairs'); G.floor = f; P.maxFloor = Math.max(P.maxFloor, f);
  loadMap(k.map, k.pal);
  if (from === 'below' && down) { const at = clearSpot(down.x, down.y, 2); for (const h of heroes()) { h.x = at.x; h.y = at.y; } gather(); for (const m of G.minions) { m.x = m.own.x; m.y = m.own.y; m.px = m.x; m.py = m.y; } const [cx, cy] = S.iso(P.x, P.y); G.cam.x = cx; G.cam.y = cy; }
  G.enemies = k.enemies; G.pickups = k.pickups; G.props = k.props; G.boss = k.boss; G.explored = k.explored; G.event = k.event; if (k.event && k.event.kind === 'dark') G.torch.fill(0);
  for (const p of G.pickups) if (p.own && !heroes().includes(p.own)) p.own = null;
  for (const e of G.enemies) { e.prey = e.by = null; toughen(e); }
  spawnCompany(); reveal(); arrive(f);
}
function arrive(f) {
  const a = actOfFloor(f), act = ACTS[a], map = G.map;
  sfx('stairs');
  const depth = f > CAMPAIGN_FLOORS, n = (f - 1) % FLOORS_PER_ACT, own = !depth && lead.acts === a;
  const place = () => announce(L((deepOf(f) || { name: zoneName(f) }).name), tr('floor', { n: f }) + (map.boss ? ' · ' + L(BOSSES[act.boss].short) : '')), again = () => { const ev = G.event, k = ev && 'ev_' + ev.kind; if (ev) announce(tr(k), tr(k + '_d')); else place(); };
  place();
  if (own && n === 0) film('way' + a, WAY[a], again); else if (own && n === WILD_FLOORS) film('door' + a, DOOR[a], again);
  save();
}
export const storyBoss = () => G.floor <= CAMPAIGN_FLOORS && isBossFloor(G.floor) && P.acts === actOfFloor(G.floor);

// ------------------------------------------------------------------ map helpers
function walk(x, y) { const m = G.map, tx = Math.floor(x), ty = Math.floor(y); return tx >= 0 && ty >= 0 && tx < m.w && ty < m.h && m.tiles[ty * m.w + tx] === 1; }
function canStand(x, y, r) { return walk(x - r, y - r) && walk(x + r, y - r) && walk(x - r, y + r) && walk(x + r, y + r); }
/** Small growth ducks under whoever walks over it and gets up again. */
function tickSprouts(dt) {
  const m = G.map; if (!m.small) return; for (const q of m.small.values()) if (q.k > 0) q.k = Math.max(0, q.k - dt * 2.2);
  const press = (o, hero) => { if (o.dead) return; const i = Math.floor(o.y) * m.w + Math.floor(o.x), q = m.small.get(i); if (!q || Math.hypot((i % m.w) + 0.5 - o.x, Math.floor(i / m.w) + 0.5 - o.y) > 0.5) return; if (hero && q.k < 0.2) { sfx('tick'); if (m.nature === 'shroom') burst(o.x, o.y, '#c070e0', 5); else dust(o.x, o.y, 0.3, 3); } q.k = 1; };
  for (const h of heroes()) press(h, true); for (const e of G.enemies) press(e); for (const n of G.minions) press(n);
}
function drawSprout(c, it) {
  const k = it.q.k * it.q.k * (3 - 2 * it.q.k), stiff = G.map.nature === 'rock' || G.map.nature === 'pillar'; c.save(); c.translate(it.x, it.y + 16);
  if (stiff) c.scale(0.7, 0.5 - k * 0.08); else { c.transform(1, 0, Math.sin(G.t * 1.3 + it.x) * 0.05 + Math.sin(G.t * 16) * 0.2 * k * (1 - k), 1, 0, 0); c.scale(1 + k * 0.25, 1 - k * 0.65); }
  S.drawTile(c, G.tiles.sprout, -33, -S.LOW - 17); c.restore();
}
/** A hero who runs straight into a single tree or rock is led around it on the shorter side. */
function roundTree(h, dx, dy, r) {
  const m = G.map; if (!m.big || !m.big.size) return; const a = Math.abs(dx) > Math.abs(dy) * 3, b = Math.abs(dy) > Math.abs(dx) * 3; if (!a && !b) return;
  const l = Math.hypot(dx, dy), far = r + Math.max(0.1, l + 0.01), tx = Math.floor(h.x + (a ? Math.sign(dx) * far : 0)), ty = Math.floor(h.y + (b ? Math.sign(dy) * far : 0)); // whoever takes long steps stops further away
  for (const o of [0, -1, 1]) { const x = tx + (b ? o : 0), y = ty + (a ? o : 0); if (!m.big.has(y * m.w + x)) continue; const s = a ? Math.sign(h.y - y - 0.5) || 1 : Math.sign(h.x - x - 0.5) || 1; for (const q of [l, l / 2, l / 4]) if (canStand(a ? h.x : h.x + s * q, a ? h.y + s * q : h.y, r)) { if (a) h.y += s * q; else h.x += s * q; break; } return; }
}
function moveEnt(e, dx, dy, r) {
  let moved = false;
  if (dx && canStand(e.x + dx, e.y, r)) { e.x += dx; moved = true; }
  if (dy && canStand(e.x, e.y + dy, r)) { e.y += dy; moved = true; }
  return moved;
}
function los(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.1); // fine steps: a shot must not count as possible when it would clip a corner
  for (let i = 1; i < n; i++) if (!walk(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
  return true;
}
// Path fields: how many steps every walkable tile is away from one tile. The map never changes, so a field stays valid;
// the last few are kept because many creatures head for the same place.
const fields = new Map(), FIELDS = 96;
function fieldTo(x, y) {
  const m = G.map, s = Math.floor(y) * m.w + Math.floor(x);
  let D = fields.get(s); if (D) { fields.delete(s); fields.set(s, D); return D; }
  if (fields.size >= FIELDS) { const k = fields.keys().next().value; D = fields.get(k); fields.delete(k); } else D = new Int16Array(m.w * m.h);
  D.fill(-1); fields.set(s, D); if (m.tiles[s] !== 1) return D;
  if (queue.length < D.length) queue = new Int32Array(D.length);
  let h = 0, t = 0; queue[t++] = s; D[s] = 0;
  while (h < t) {
    const c = queue[h++], d = D[c] + 1, cx = c % m.w;
    if (cx > 0 && m.tiles[c - 1] === 1 && D[c - 1] < 0) { D[c - 1] = d; queue[t++] = c - 1; }
    if (cx < m.w - 1 && m.tiles[c + 1] === 1 && D[c + 1] < 0) { D[c + 1] = d; queue[t++] = c + 1; }
    if (c >= m.w && m.tiles[c - m.w] === 1 && D[c - m.w] < 0) { D[c - m.w] = d; queue[t++] = c - m.w; }
    if (c < m.w * (m.h - 1) && m.tiles[c + m.w] === 1 && D[c + m.w] < 0) { D[c + m.w] = d; queue[t++] = c + m.w; }
  }
  return D;
}
let queue = new Int32Array(64 * 64);
/** Steps from a creature to a place, -1 if there is no way. */
const stepsTo = (e, x, y) => fieldTo(x, y)[Math.floor(e.y) * G.map.w + Math.floor(e.x)];
/** The one body size used for everything that moves a creature. Mixing sizes leaves it wedged in a wall. Heroes walk with their full size. */
const bodyR = (e) => (e.cls ? e.r : Math.min(e.r, 0.42) * 0.8);
/** Is there room for the whole body all the way along this line? */
function clearWay(x0, y0, x1, y1, r) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.15);
  for (let i = 1; i <= n; i++) if (!canStand(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r)) return false;
  return true;
}
/** Nobody is held, boxed in or shared with any more. */
const letGo = (h) => { h.held = 0; h.box = h.soak = h.loop = null; };
/** Whatever put it there: a creature that overlaps a wall is moved to the nearest spot where it fits. */
function freeBody(e) {
  const r = bodyR(e); if (canStand(e.x, e.y, r)) return;
  const cx = Math.floor(e.x), cy = Math.floor(e.y), q = r + 0.002; let bx = P.x, by = P.y;
  for (let R = 1, bd = 1e9; R < 9 && bd === 1e9; R++) for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (!walk(x + 0.5, y + 0.5)) continue;
    const nx = clamp(e.x, x + q, x + 1 - q), ny = clamp(e.y, y + q, y + 1 - q), d = Math.hypot(nx - e.x, ny - e.y); if (d < bd) { bd = d; bx = nx; by = ny; }
  }
  e.x = bx; e.y = by;
}
/** One step towards a point. Blocked on one side, it slides along the wall with the full step instead of creeping. */
function stepTo(e, tx, ty, len, r) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 1e-4) return;
  const l = Math.min(len, d), sx = (dx / d) * l, sy = (dy / d) * l, x = canStand(e.x + sx, e.y, r); if (x) e.x += sx;
  const y = canStand(e.x, e.y + sy, r); if (y) e.y += sy;
  if (!x && Math.abs(dy) > 0.02) { const k = Math.sign(dy) * Math.min(Math.abs(ty - e.y), len - Math.abs(y ? sy : 0)); if (canStand(e.x, e.y + k, r)) e.y += k; }
  else if (!y && Math.abs(dx) > 0.02) { const k = Math.sign(dx) * Math.min(Math.abs(tx - e.x), len - Math.abs(x ? sx : 0)); if (canStand(e.x + k, e.y, r)) e.x += k; }
}
/** Walks to a place around every corner: straight if there is room, otherwise along the path field, cutting corners only where the body fits. */
function nav(e, tx, ty, sp, dt) {
  const r = bodyR(e), m = G.map; let gx = tx, gy = ty;
  if (e.strict > 0) e.strict -= dt;
  if (e.slim > 0) e.slim -= dt; // jammed in a doorway, away from the fight: squeezes past the others for a moment
  if (e.strict > 0 || !clearWay(e.x, e.y, tx, ty, r)) {
    const F = fieldTo(tx, ty); let c = Math.floor(e.y) * m.w + Math.floor(e.x);
    for (let i = 0; i < 9 && F[c] > 0; i++) {
      const want = F[c] - 1; c = F[c - 1] === want ? c - 1 : F[c + 1] === want ? c + 1 : F[c - m.w] === want ? c - m.w : c + m.w;
      const x = (c % m.w) + 0.5, y = Math.floor(c / m.w) + 0.5;
      if (i && (e.strict > 0 || !clearWay(e.x, e.y, x, y, r))) break;
      gx = x; gy = y;
    }
  }
  faceTo(e, gx - e.x, gy - e.y); stepTo(e, gx, gy, sp * dt, r);
  // no headway for a while: go tile by tile through the middle until it is out of there
  if (!(G.t - e.nvT < 0.3)) { e.nvS = G.t; e.nvX = e.x; e.nvY = e.y; e.jam = 0; }
  e.nvT = G.t;
  if (G.t - e.nvS > 0.7) { if (Math.hypot(e.x - e.nvX, e.y - e.nvY) < sp * 0.12) { e.strict = 1.2; e.jam++; if (Math.hypot(tx - e.x, ty - e.y) > 3) e.slim = 1.6; } else e.jam = 0; e.nvS = G.t; e.nvX = e.x; e.nvY = e.y; }
}
function reveal() { for (const h of heroes()) revealAt(h); }
function revealAt(h) {
  const m = G.map, R = m.wild ? 13 : 7, px = Math.floor(h.x), py = Math.floor(h.y);
  for (let y = Math.max(0, py - R); y <= Math.min(m.h - 1, py + R); y++) for (let x = Math.max(0, px - R); x <= Math.min(m.w - 1, px + R); x++) {
    if ((x - px) ** 2 + (y - py) ** 2 <= R * R + 2) G.explored[y * m.w + x] = 1;
  }
}
const seen = (x, y) => G.explored[Math.floor(y) * G.map.w + Math.floor(x)] === 1;

// ------------------------------------------------------------------ fx
/** Words and numbers that rise from the spot. Quick small hits on the same creature add up to one growing number, and whatever comes up beside something fresh takes the row above it. */
function text(x, y, str, color, big) {
  const ox = (rnd() - 0.5) * 20, s = pick(String(str)), num = !big && /^-?\d+$/.test(s); let row = 0;
  for (const o of G.texts) {
    if (o.t > 0.34 || Math.abs(o.x - x) + Math.abs(o.y - y) > 0.9) continue;
    if (num && o.sum && o.color === color && Math.abs(o.x - x) + Math.abs(o.y - y) < 0.35 && o.n < 8) { o.sum += Number(s); o.str = String(o.sum); o.n++; o.t = Math.min(o.t, 0.12); o.pop = 1; return; }
    if (o.row !== 7) row = Math.max(row, (o.row || 0) + 1);
  }
  G.texts.push({ x, y, str: s, color, big, t: 0, ox, sum: num ? Number(s) : 0, n: 1, row: big && /^[^\d+-]/.test(s) ? 7 : row > 4 ? 0 : row }); // words stand above all the numbers
}
function ring(x, y, r, color, dur = 0.35) { G.fx.push({ k: 'ring', x, y, r, color, t: 0, dur }); }
let wave = (x, y, pow, r, sp = 11) => { if (G.settings.shake) G.waves.push({ x, y, t: 0, pow, r, sp }); };
function burst(x, y, color, n = 8, starry = true) {
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, sp = 1 + rnd() * 3; G.fx.push({ k: 'p', x, y, z: 10 + rnd() * 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + rnd() * 60, t: 0, dur: 0.5 + rnd() * 0.3, color, star: starry && i % 2 === 0, size: 2.5 + rnd() * 3 }); }
}
function shake(a) { if (net.away()) return; G.trauma = Math.min(1, G.trauma + a); }
/** A short burst of light at a world position. */
function flash(x, y, r, color, dur = 0.25) { G.flashes.push({ x, y, r, color, t: 0, dur }); }
// ------------------------------------------------------------------ force: what a heavy blow does to the place it happens in
/** Shakes the hand that did it: the controller of this hero, or the phone. */
function rumble(k) {
  if (!G.settings.shake) return;
  if (P.aim === 'pad') { for (const p of padList) { if (padHero(p.i) !== P) continue; const g = navigator.getGamepads()[p.i], v = g && g.vibrationActuator; if (v && v.playEffect) { const r = v.playEffect('dual-rumble', { duration: 70 + k * 190, strongMagnitude: Math.min(1, k * 0.8), weakMagnitude: Math.min(1, k * 0.55) }); if (r && r.catch) r.catch(() => {}); } } }
  else if (G.touch && P === mine() && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(Math.round(12 + k * 55));
}
/** Pushes the camera along a blow; it swings back by itself. */
function kick(a, k) { if (!G.settings.shake || (net.on && P !== mine())) return; const dx = Math.cos(a), dy = Math.sin(a); G.kick.x += (dx - dy) * 9 * k; G.kick.y += (dx + dy) * 4.5 * k; }
const fxp = (o) => { if (G.fx.length < 520) { const q = { t: 0, vx: 0, vy: 0, vz: 0, z: 0, ...o }; G.fx.push(o.own1 ? net.mute(q) : q); } };
const dustCol = () => (G.map.wild ? S.shade(G.pal.f1, 1.25) : '#a89a88');
function dust(x, y, r, n, col = dustCol(), a) { for (let i = 0; i < n; i++) { const an = (i / n) * TAU + rnd() * 0.5, sp = r * (1.6 + rnd()); fxp({ k: 'dust', x: x + Math.cos(an) * 0.2, y: y + Math.sin(an) * 0.2, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, size: 9 + rnd() * 9 + r * 2, dur: 0.55 + rnd() * 0.45, color: col, a }); } }
function debris(x, y, n, pow = 1, col) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, sp = (1 + rnd() * 3.4) * pow; fxp({ k: 'rock', x, y, z: 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 70 + rnd() * 110 * pow, dur: 0.8 + rnd() * 0.6, size: 1.6 + rnd() * 3.2 * Math.min(1.3, pow), rot: rnd() * TAU, vr: (rnd() - 0.5) * 22, color: col || (rnd() < 0.5 ? '#6b6158' : '#4a423c') }); } }
function spike(x, y, mat, h, w, dur = 0.9, lean) { if (walk(x, y)) fxp({ k: 'spike', x, y, mat, h, w, dur: dur * (0.85 + rnd() * 0.3), lean: lean ?? (rnd() - 0.5) * 0.7 }); }
function mark(k, x, y, r, dur = 14, o = {}) { if (!walk(x, y)) return; G.marks.push({ k, x, y, r, t: 0, dur, s: rnd() * 50, ...o }); if (G.marks.length > 34) G.marks.shift(); }
function crack(x, y, r, o = {}) { mark('crack', x, y, r, 18, { lines: crackLines(x, y, r, walk, o.dir), glow: o.glow }); }
/** Moving air: lights gutter, bodies of the dead roll, sparks and dust are carried off. */
function gust(x, y, r, k, o = {}) {
  G.gusts.push({ x, y, r: r * 1.8, t: 0, dur: 0.5 + k * 0.5, k });
  if (!o.quiet) fxp({ k: 'wind', x, y, r: r * 1.15, dur: 0.38 + k * 0.16, n: 6 + Math.round(k * 5), s: rnd() * 90, spin: o.spin ?? 1, in: o.in, color: o.color || '#dfe8f4' });
  for (const f of G.fx) if ((f.k === 'p' || f.k === 'dust' || f.k === 'rock') && Math.hypot(f.x - x, f.y - y) < r) { const d = Math.hypot(f.x - x, f.y - y) || 1, q = ((o.in ? -4 : 5) * k) / Math.max(0.6, d); f.vx += (f.x - x) * q; f.vy += (f.y - y) * q; }
  for (const b of G.corpses) { const d = Math.hypot(b.x - x, b.y - y) || 0.1; if (d > r) continue; const q = ((o.in ? -5 : 7) * k * (1 - d / (r * 1.2))) / d; b.vx += (b.x - x) * q; b.vy += (b.y - y) * q; if (k > 0.35) { b.vz = 60 + 130 * k * (1 - d / (r * 1.2)); b.z = Math.max(b.z, 1); b.vr = (rnd() - 0.5) * 16; b.n = 0; } b.rest = 0; }
}
/** Something heavy comes down: the floor ripples outwards, cracks, throws up stone and dust, and the blow is felt in the hand. */
function impact(x, y, k, o = {}) {
  if (G.settings.shake) { if (G.waves.length > 9) G.waves.shift(); G.waves.push({ x, y, t: 0, pow: k, r: 2.2 + k * 3.4, sp: 11 }); if (!net.away()) G.punch = Math.max(G.punch, k * 0.045); }
  shake(0.12 + k * 0.42); rumble(k); if (k >= 0.35) G.freeze = Math.max(G.freeze, 0.02 + k * 0.045);
  if (k >= 0.4 && !o.soft) { crack(x, y, 0.6 + k * 1.05, { glow: o.glow }); debris(x, y, Math.round(5 + k * 11), 0.7 + k * 0.6, o.stone); }
  dust(x, y, 0.8 + k * 1.5, Math.round(5 + k * 8), o.dust); gust(x, y, 1.6 + k * 2.6, k * 0.75, { quiet: k < 0.5 });
  sfx(k >= 0.75 ? 'quake' : k >= 0.35 ? 'slam' : 'thud');
}
/** Clears hostile shots out of the air. */
function sweep(x, y, r) { for (const s of G.shots) if (s.side === 'e' && s.life > 0 && Math.hypot(s.x - x, s.y - y) < r) { s.life = -2; burst(s.x, s.y, s.color, 3, false); } }
function scare(x, y, r, dur) { for (const e of G.enemies) if (!e.dead && !e.boss && !e.def.prop && Math.hypot(e.x - x, e.y - y) < r + e.r) { e.fearT = Math.max(e.fearT || 0, e.elite ? dur * 0.5 : dur); if (e.state !== 'idle') e.state = 'idle'; } }
function image(o, form, dur = 0.28) { fxp({ k: 'image', x: o.x, y: o.y, cls: P.cls, form, face: P.face, way: Math.atan2(P.dirx, P.diry), gear: P.equip, dur }); }
/** Everything between two points that a skill passes through. */
function along(x0, y0, x1, y1, w, fn) { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1; for (const e of G.enemies) { if (e.dead) continue; const q = clamp(((e.x - x0) * dx + (e.y - y0) * dy) / l2, 0, 1); if (Math.hypot(e.x - x0 - dx * q, e.y - y0 - dy * q) < w + e.r) fn(e); } }
// what flies out of a creature when it is hit: blood, or whatever it is made of
const GORE = { puff: '#4a4450', blob: null, crystal: null, book: '#c8bc9a', ghost: '#9be8ff', cloud: '#8f96b8', pillow: '#8a8fa0', shroom: '#9ad04a', pot: '#6a5038', skelly: '#e9e2cf', spitter: '#9ad04a', sporecap: '#d8a8ff', knoll: '#9ad04a', shardling: null, brack: null, inkling: '#1c1a34', corvin: '#1c1a34' };
function gore(e, n, big) {
  const g = GORE[e.def.shape], col = g === null ? e.def.color : g || '#8a1420', bleeds = g === undefined;
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, sp = 1 + rnd() * 3.5; G.fx.push({ k: 'p', x: e.x, y: e.y, z: 10 + rnd() * 12, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 30 + rnd() * 70, t: 0, dur: 0.45 + rnd() * 0.3, color: bleeds && i % 3 === 0 ? '#c0202e' : col, size: 2 + rnd() * 2.5 }); }
  if (bleeds && (big || rnd() < 0.2)) decal(e.x + (rnd() - 0.5) * 0.8, e.y + (rnd() - 0.5) * 0.8, big ? 0.17 + rnd() * 0.1 : 0.06 + rnd() * 0.06, '#5a0c14');
  else if (big && g !== 'pot') decal(e.x, e.y, 0.18, col);
}
/** Sparks flying on along a blow, and a white cross where it landed. */
function sparks(e, ang, crit) {
  for (let i = 0; i < (crit ? 8 : 3); i++) { const a2 = ang + (rnd() - 0.5) * 1.3, sp = 3 + rnd() * 6; G.fx.push({ k: 'p', x: e.x, y: e.y, z: 12 + rnd() * 10, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, vz: 20 + rnd() * 50, t: 0, dur: 0.2 + rnd() * 0.16, color: '#fff2c0', size: 1.5 + rnd() * 2, glow: 1 }); }
  G.fx.push({ k: 'hit', x: e.x, y: e.y, a: ang, t: 0, dur: crit ? 0.16 : 0.11, big: crit, z: 14 * (e.r / 0.36) });
}
/** What the hero at this screen feels of a blow. */
function pain(big) { if (net.on && P !== mine()) return; G.hurtFlash = 1; if (G.touch && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(big ? 60 : 25); }
const emberFx = (e) => G.fx.push(net.mute({ k: 'p', x: e.x + (rnd() - 0.5) * e.r, y: e.y + (rnd() - 0.5) * e.r, z: 8 + rnd() * 20, vx: 0, vy: 0, vz: 40 + rnd() * 30, t: 0, dur: 0.45, color: rnd() < 0.5 ? '#ffb030' : '#ff5a1a', size: 2 + rnd() * 2.5, float: 1, glow: 1 }));
const venomFx = (e) => G.fx.push(net.mute({ k: 'p', x: e.x + (rnd() - 0.5) * e.r, y: e.y + (rnd() - 0.5) * e.r, z: 10 + rnd() * 16, vx: 0, vy: 0, vz: 16, t: 0, dur: 0.6, color: e.poisC, size: 2 + rnd() * 2, float: 1 }));
/** A rare weapon glimmers. */
function glowFx(dt) {
  const wpn = P.equip.weapon;
  if (wpn && wpn.rar >= 2 && !curForm() && rnd() < dt * (wpn.rar === 3 ? 14 : 6)) G.fx.push(net.mute({ k: 'p', x: P.x + P.face * 0.12 + (rnd() - 0.5) * 0.3, y: P.y - P.face * 0.12 + (rnd() - 0.5) * 0.3, z: 22 + rnd() * 22, vx: 0, vy: 0, vz: 18, t: 0, dur: 0.5, color: S.itemGlow(wpn), size: 1.6 + rnd() * 1.6, star: wpn.rar === 3, glow: 1, float: 1 }));
}
function decal(x, y, r, color) { if (!walk(x, y)) return; G.decals.push({ x, y, r, color, a: 0.55 + rnd() * 0.2, s: rnd() }); if (G.decals.length > 60) G.decals.shift(); }

// ------------------------------------------------------------------ buffs / stats
function B(k) { let v = 0; for (const b of P.buffs) if (b[k]) v += b[k]; return v; }
export function curForm() { for (const b of P.buffs) if (b.form) return b.form; return null; }
function addBuff(id, dur, data) { P.buffs = P.buffs.filter((b) => b.id !== id); P.buffs.push({ id, t: dur, dur, ...data }); }
function heal(n) { if (P.dead) return; P.hp = Math.min(P.maxHp, P.hp + n); }
/** The level-up moment: time stops for a beat, a pillar of fire rises through the hero and a shockwave throws everything back. */
function levelUpFx() {
  sfx('level'); P.lvlT = 1.8; G.freeze = Math.max(G.freeze, 0.14); shake(0.45);
  flash(P.x, P.y, 400, '#ffd070', 1.1);
  ring(P.x, P.y, 1.6, '#ffffff', 0.35); ring(P.x, P.y, 3.4, '#ffc040', 0.6); ring(P.x, P.y, 5.2, '#ff7a2a', 0.9);
  for (let i = 0; i < 34; i++) { const a = rnd() * TAU, r = rnd() * 0.9; G.fx.push({ k: 'p', x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, z: rnd() * 20, vx: 0, vy: 0, vz: 60 + rnd() * 110, t: 0, dur: 0.8 + rnd() * 0.8, color: i % 3 ? '#ffd060' : '#fff4c0', star: i % 4 === 0, size: 2 + rnd() * 3, float: 1, glow: 1 }); }
  burst(P.x, P.y, '#ffb030', 20);
  for (const e of G.enemies) { if (e.dead || e.def.prop) continue; const d = dist(e, P); if (d < 4.2) { const k = ((4.4 - d) * 3) / Math.max(0.3, d); if (!e.boss) { e.kx = (e.x - P.x) * k; e.ky = (e.y - P.y) * k; e.stunT = Math.max(e.stunT, 1.2); } e.flash = 0.2; } }
  if (G.touch && P === mine() && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([30, 40, 80]);
  ui.banner(tr('lvlup', { n: P.level }), tr('lvlup_sub'));
}
function gainXp(n) { for (const h of heroes()) as(h, () => gainXp1(n)); }
function gainXp1(n) {
  P.xp += Math.round(n);
  while (P.xp >= xpNeed(P.level)) {
    P.xp -= xpNeed(P.level); P.level++; P.points++;
    fillSlots(); for (const q of newAt(P.cls, P.level)) ui.toast(q.r ? '◆ ' + tr('newrune', { r: L(q.r.name), s: L(q.s.name) }) : tr('newskill', { s: L(q.s.name) }), q.r ? null : q.s.id);
    recalc(); if (P.dead) { ui.dirty = true; continue; } P.hp = P.maxHp; P.res = P.maxRes;
    levelUpFx(); if (P.cls === 'necro') { const n = hordeMax(); if (n > 1 && n > hordeMax(P.level - 1)) ui.toast('💀 ' + tr('horde_grows', { n })); for (const b of BAND) if (b.lv > 1 && b.lv === P.level) ui.toast('💀 ' + tr('horde_new', { s: L(b.name) })); }
    ui.dirty = true;
  }
}

// ------------------------------------------------------------------ elements
export const EL = { burn: '#ff7a2a', poison: '#8fe04a', chill: '#9be0ff', curse: '#b78cff', shock: '#ffe86a', bleed: '#e0354a' };
const W_EL = { dmg: 'burn', hp: 'poison', crit: 'shock', haste: 'chill', move: 'chill', cdr: 'curse', leech: 'bleed' };
/** The element a weapon strikes with; plain weapons have none. */
export const weaponEl = (w) => (!w || !w.rar ? null : w.leg != null ? ['burn', 'chill'][w.leg % 2] : W_EL[w.adj] || null);
export const ELITE_MODS = {
  fire: { el: 'burn', col: '#ff7a2a', sign: 'shrine' }, frost: { el: 'chill', col: '#9be0ff', sign: 'frost' }, venom: { el: 'poison', col: '#8fe04a', sign: 'u_potion' },
  storm: { el: 'shock', col: '#ffe86a', sign: 'cloud' }, swift: { col: '#ffffff', sign: 'u_boot' }, vamp: { col: '#e0354a', sign: 'necro2' },
};
/** A passive value of the hero (filled in by recalc from the skill tree). */
const pv = (k) => (P && P.pv && P.pv[k]) || 0;
function freeze(e, dur) { e.frzT = e.boss ? dur * 0.25 : dur; e.stunT = Math.max(e.stunT, e.frzT); e.chillN = 0; burst(e.x, e.y, '#d8f4ff', 6, false); sfx('freeze'); }
function applyEl(e, el, pow) {
  if (!el || e.dead || e.def.prop) return;
  const sd = 1 + pv('statusDmg');
  switch (el) {
    case 'burn': e.burnT = 3.2; e.burnD = Math.max(e.burnD || 0, pow * 0.3 * sd); break;
    case 'bleed': case 'poison': e.poisT = 5; e.poisN = Math.min(5, (e.poisN || 0) + 1); e.poisD = pow * 0.14 * sd; e.poisC = EL[el]; break;
    case 'chill': e.slowT = Math.max(e.slowT, 2.5); e.chillN = (e.chillN || 0) + 1; e.chillT = 3; if (e.chillN >= 3 && !(e.frzT > 0)) freeze(e, 1.8); break;
    case 'curse': e.curseT = 6; break;
    case 'shock': {
      e.stunT = Math.max(e.stunT, e.boss ? 0.1 : 0.35); flash(e.x, e.y, 110, EL.shock, 0.15);
      let n = 0;
      for (const o of G.enemies) {
        if (o === e || o.dead || o.def.prop || n >= 2 || Math.hypot(o.x - e.x, o.y - e.y) > 3.6) continue;
        n++; G.fx.push({ k: 'bolt', x: e.x, y: e.y, x2: o.x, y2: o.y, color: EL.shock, t: 0, dur: 0.16, seed: rnd() * 99 });
        hitEnemy(o, pow * 0.45 * sd, { dot: true, col: EL.shock, fx: e.x, fy: e.y });
      }
      break; }
  }
}

// ------------------------------------------------------------------ enemies
/** The more people come along, the more the Dark puts up against them. */
/** The difficulty of the running game. */
export const mode = () => { const m = MODES[lead?.diff ?? 1] || MODES[1]; return lead?.slips?.length ? SL.fuse(m, lead.slips) : m; };
/** What the difficulty does to health ('hp') or damage ('dmg') on floor f. The hardest level only bares its teeth after a few floors, when the hero has something to answer with. */
const modeOf = (m, k, f) => (m[k] > 1 ? 1 + (m[k] - 1) * Math.min(1, 0.25 + f / 10) : m[k]);
const tough = (k, f) => modeOf(mode(), k, f);
/** Can be changed at any time; whoever is still standing changes along with it. */
export function setDiff(n) {
  const was = mode(); lead.diff = n; const now = mode(); kept.clear();
  if (!G.map?.yard) for (const e of G.enemies) if (!e.dead && !e.def.prop) { const f = G.floor, k = modeOf(now, 'hp', f) / modeOf(was, 'hp', f); e.hp = Math.max(1, Math.round(e.hp * k)); e.maxHp = Math.max(1, Math.round(e.maxHp * k)); e.dmg *= modeOf(now, 'dmg', f) / modeOf(was, 'dmg', f); }
  sfx('ui'); save();
}
const crowd = (boss) => 1 + (boss ? 0.06 : 0.12) * (P && P.comp ? P.comp.length : 0) + crew.length * (boss ? HARD.duoBoss : HARD.duoHp);
/** How much harder everything hits when there is more than one to hit. */
const crowdDmg = () => (crew.length ? HARD.duoDmg + HARD.moreDmg * (crew.length - 1) : 1);
/** Fits a creature that is already there to the number of players, when somebody joins, leaves or comes back. */
function toughen(e) {
  if (e.dead || !e.many || e.def.prop) return;
  const c = as(lead, () => crowd(e.boss)), d = crowdDmg(), k = c / e.many; e.many = c; e.hp = Math.max(1, Math.round(e.hp * k)); e.maxHp = Math.max(1, Math.round(e.maxHp * k)); e.dmg *= d / e.duo; e.duo = d;
}
function mkEnemy(type, x, y, elite, champ) {
  const e = mkEnemy0(type, x, y, elite, champ);
  if (elite && !e.def.prop) { const ks = Object.keys(ELITE_MODS); e.mod = ks[Math.floor(rnd() * ks.length)]; if (e.mod === 'swift') e.speed *= 1.35; }
  return e;
}
function mkEnemy0(type, x, y, elite, champ) {
  const d = ENEMIES[type], f = Math.max(1, G.floor);
  const hp = Math.round(d.hp * (d.prop ? 1 : hpScale(f) * crowd() * (d.yard ? 1 : tough('hp', f))) * (champ ? 10 : elite ? 3.5 : 1)), duo = crowdDmg();
  return { many: crowd(), duo, type, def: d, champ: !!champ, x, y, hx0: x, hy0: y, r: d.r * (champ ? 1.7 : elite ? 1.35 : 1), hp, maxHp: hp, dmg: d.dmg * 2.5 * duo * tough('dmg', f) * dmgScale(f) * (champ ? 1.6 : elite ? 1.4 : 1), speed: d.speed * (elite ? 1.1 : 1), ai: d.ai, t: rnd() * 10, cd: 0.6 + rnd(), state: 'idle', st: 0, awake: false, slowT: 0, stunT: 0, flash: 0, kx: 0, ky: 0, face: 1, elite: !!elite };
}
// measured with nine bot campaigns: the first four guardians were too tame, the last one a wall
const BOSS_DMG = [1.1, 1.24, 1.2, 1.15, 0.86];
function mkBoss(type, x, y) {
  const d = BOSSES[type], f = G.floor, a = actOfFloor(f), main = f <= CAMPAIGN_FLOORS;
  const hp = Math.round(d.hp * 6.4 * HARD.bossHp * (main && a === 4 ? 0.88 : 1) * hpScale(f) * crowd(true) * tough('hp', f)), duo = crowdDmg();
  return { many: crowd(true), duo, type, def: d, boss: true, x, y, r: d.r, hp, maxHp: hp, dmg: d.dmg * 1.9 * HARD.bossDmg * duo * tough('dmg', f) * dmgScale(f) * (main ? BOSS_DMG[a] : 1), speed: d.speed, ai: 'boss', t: 0, cd: 1, pt: 2, pi: 0, state: 'idle', st: 0, awake: false, slowT: 0, stunT: 0, flash: 0, kx: 0, ky: 0, face: 1 };
}
function faceTo(e, dx, dy) { const s = dx - dy; if (Math.abs(s) > 0.02) e.face = s > 0 ? 1 : -1; }
/** Straight ahead, for backing off. Everything that wants to arrive somewhere uses nav(). */
function steer(e, tx, ty, sp, dt) { faceTo(e, tx - e.x, ty - e.y); stepTo(e, tx, ty, sp * dt, bodyR(e)); }
/** Forgets the hero: back to where it came from, asleep. If that would happen in view, it stays where it is. */
function settle(e, always) {
  e.awake = false; e.state = 'idle'; e.st = 0; e.charmT = e.hexT = e.voodoo = e.vulnT = e.weakT = e.sleepT = e.liftT = e.zT = 0; e.debt = e.last = null; e.farT = 0; e.kx = e.ky = 0; e.slam = 0; e.burnT = e.poisT = e.curseT = e.chillT = e.stunT = e.stag = e.fearT = 0; e.poisN = e.chillN = 0;
  if (e.hx0 != null && (always || (dist(e, P) > 14 && Math.hypot(e.hx0 - P.x, e.hy0 - P.y) > 14))) { e.x = e.hx0; e.y = e.hy0; }
}
function hurt(tgt, dmg, src) {
  if (tgt === P) {
    const before = P.hp; hurtPlayer(dmg, src);
    if (src && P.hp < before) {
      if (src.mod === 'vamp' && !src.dead) { const h = Math.round(src.maxHp * 0.08); src.hp = Math.min(src.maxHp, src.hp + h); text(src.x, src.y, '+' + h, '#e0354a'); }
      const th = B('thorns') + pv('thorns'); if (th > 0 && !src.dead && src.def) hitEnemy(src, P.dmg * th, { dot: true, col: '#ffd84d' });
    }
  } else { tgt.hp -= dmg; tgt.flash = 1; }
}
function enemyShot(e, a, speed, dmg, color) {
  G.shots.push({ el: e.def.el || (e.mod && ELITE_MODS[e.mod].el), x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 0.17, dmg, side: 'e', life: 3.4, color: color || '#ff8a8a', vis: 'orb', from: e });
}
function melee(e, tgt, d, dt) {
  if (e.state === 'wind') {
    e.st -= dt;
    if (e.st <= 0) { e.state = 'idle'; if (dist(e, tgt) < e.r + tgt.r + 0.8) hurt(tgt, e.dmg, e); e.cd = 1.15 + rnd() * 0.4; }
    return true;
  }
  if (d <= e.r + tgt.r + 0.35) { if (e.cd <= 0) { e.state = 'wind'; e.st = 0.3; if (maybe(0.55)) cry(e, 'atk'); } return true; }
  return false;
}
/** Everything that takes a creature out of its own hands: in the air, asleep, a chicken, on strings. True if it has no say in the matter right now. */
function odd(e, dt) {
  if (e.weakT > 0) e.weakT -= dt; if (e.vulnT > 0) e.vulnT -= dt; if (e.voodoo > 0) e.voodoo -= dt; if (e.zT > 0) e.zT -= dt; if (e.slideT > 0) e.slideT -= dt;
  if (e.liftT > 0) {
    if (!(e.liftD > 0)) e.liftD = e.liftT; e.liftT -= dt; if (e.fly) moveEnt(e, e.fly.vx * dt, e.fly.vy * dt, bodyR(e));
    const q = 1 - Math.max(0, e.liftT) / e.liftD; e.z = e.falling ? 95 * (1 - q * q) : 62 * Math.min(1, Math.sin(Math.PI * q) * 1.7);
    if (e.liftT <= 0) { e.z = e.liftD = e.falling = 0; e.fly = null; freeBody(e); const f = e.onLand; e.onLand = null; if (f) f(e); }
    return true;
  }
  if (e.sleepT > 0) { e.sleepT -= dt; return true; }
  if (e.hexT > 0) { e.hexT -= dt; if (e.hexT <= 0) burst(e.x, e.y, '#ffffff', 6, false); if (e.stunT > 0) { e.stunT -= dt; return true; } if (!(e.charmT > 0)) { e.wt = (e.wt || 0) - dt; if (e.wt <= 0) { e.wt = 0.3 + rnd() * 0.5; e.wa = rnd() * TAU; } faceTo(e, Math.cos(e.wa), Math.sin(e.wa)); if (!moveEnt(e, Math.cos(e.wa) * 2.6 * dt, Math.sin(e.wa) * 2.6 * dt, bodyR(e))) e.wt = 0; return true; } }
  if (e.charmT > 0) { // fights for whoever holds the strings
    e.charmT -= dt; e.pcd = (e.pcd || 0) - dt; let q = null, qd = 9; for (const o of G.enemies) { if (o === e || o.dead || o.def.prop || friend(o)) continue; const d = dist(o, e); if (d < qd) { qd = d; q = o; } }
    if (q && e.puppetD) { if (qd > e.r + q.r + 0.45) nav(e, q.x, q.y, Math.max(3, e.speed * 1.4), dt); else if (e.pcd <= 0) { e.pcd = 0.65; e.sq = 1; faceTo(e, q.x - e.x, q.y - e.y); sfx('hit'); hitEnemy(q, e.puppetD, { dot: true, fx: e.x, fy: e.y }); } } else if (dist(e, P) > 2.5) nav(e, P.x, P.y, e.speed, dt);
    return true;
  }
  return false;
}
/** On strings and for that reason not to be hit by the one who holds them. */
const friend = (e) => e.charmT > 0 && !(e.hexT > 0);
function updateEnemy(e, dt) {
  if (!(e.weakT > 0)) return updateEnemy1(e, dt);
  const d = e.dmg; e.dmg *= e.boss ? 0.75 : 0.5; try { updateEnemy1(e, dt); } finally { e.dmg = d; }
}
function updateEnemy1(e, dt) {
  e.t += dt; e.flash = Math.max(0, e.flash - dt * 5);
  e.sq = Math.max(0, (e.sq || 0) - dt * 7);
  if (e.kx || e.ky) {
    const sp = Math.hypot(e.kx, e.ky), ox = e.x, oy = e.y;
    moveEnt(e, e.kx * dt, e.ky * dt, bodyR(e));
    // thrown against a wall: it hurts, and it takes a moment to get up again
    if (sp > 6 && e.slam > 0 && Math.hypot(e.x - ox, e.y - oy) < sp * dt * 0.45) {
      const d = e.slam; e.slam = 0; e.kx = e.ky = 0; e.stunT = Math.max(e.stunT, 0.8); e.sq = 1;
      shake(0.22); sfx('slam'); debris(e.x, e.y, 5, 0.8); dust(e.x, e.y, 0.7, 5); flash(e.x, e.y, 80, '#ffe9c0', 0.12); if (G.settings.shake) G.waves.push({ x: e.x, y: e.y, t: 0, pow: 0.3, r: 1.8, sp: 11 });
      hitEnemy(e, d, { dot: true, col: '#ffb060' }); if (e.dead) return;
    }
    const k = Math.exp((e.slideT > 0 ? -1.2 : -7) * dt); e.kx *= k; e.ky *= k; if (Math.abs(e.kx) + Math.abs(e.ky) < 0.15) { e.kx = e.ky = 0; e.slam = 0; }
  }
  if (e.ai === 'none') return;
  freeBody(e);
  // burning, poisoned, chilled, frozen, cursed
  if (e.burnT > 0 || e.poisT > 0) {
    e.dotT = (e.dotT || 0) - dt;
    if (e.dotT <= 0) {
      e.dotT = 0.5;
      if (e.burnT > 0) hitEnemy(e, e.burnD * 0.5, { dot: true, col: EL.burn });
      if (!e.dead && e.poisT > 0) hitEnemy(e, e.poisD * e.poisN * 0.5, { dot: true, col: e.poisC });
      if (e.dead) return;
    }
  }
  if (e.burnT > 0) { e.burnT -= dt; if (rnd() < dt * 10) emberFx(e); }
  if (e.poisT > 0) { e.poisT -= dt; if (e.poisT <= 0) e.poisN = 0; if (rnd() < dt * 5) venomFx(e); }
  if (e.curseT > 0) e.curseT -= dt;
  if (e.chillT > 0) { e.chillT -= dt; if (e.chillT <= 0) e.chillN = 0; }
  if (e.frzT > 0) e.frzT -= dt;
  if (odd(e, dt)) return;
  if (e.stag > 0) { e.stag -= dt; if (e.stunT <= 0) return; }
  if (e.stunT > 0) { e.stunT -= dt; return; }
  if (e.fearT > 0) { e.fearT -= dt; steer(e, e.x * 2 - P.x, e.y * 2 - P.y, e.speed * 1.15, dt); return; }
  const slow = e.slowT > 0 ? 0.5 : 1; e.slowT -= dt;
  const gone = B('stealth') > 0; let tgt = P, d = gone ? 9 : dist(e, P);
  for (const m of G.minions) { if (m.downT > 0) continue; const dm = dist(e, m) - (m.def.taunt ? m.def.pull || 1.5 : 0); if (dm < d - 0.4 && (dist(e, m) < 1.5 || los(e.x, e.y, m.x, m.y))) { d = dm; tgt = m; } }
  if (tgt !== P) d = dist(e, tgt);
  if (P.dead) return;
  if (gone && tgt === P) { if (e.awake && !e.boss) { e.state = 'idle'; e.wt = (e.wt || 0) - dt; if (e.wt <= 0) { e.wt = 0.5 + rnd(); e.wa = rnd() * TAU; } faceTo(e, Math.cos(e.wa), Math.sin(e.wa)); moveEnt(e, Math.cos(e.wa) * e.speed * 0.5 * dt, Math.sin(e.wa) * e.speed * 0.5 * dt, bodyR(e)); } return; }
  if (!e.awake) { if (dist(e, P) < 7 && (e.boss || los(e.x, e.y, P.x, P.y) || dist(e, P) < 3.5)) wake(e); else return; }
  // too far behind for too long: it gives up
  if (e.type === 'inkcopy' && (e.out -= dt) <= 0) { e.dead = true; burst(e.x, e.y, '#2a2a4a', 14, false); return; }
  if (!e.boss && !e.wag && e.ai !== 'thief' && e.ai !== 'bomb') { const far = dist(e, P) > 16 || stepsTo(e, P.x, P.y) > 32; e.farT = far ? (e.farT || 0) + dt : 0; if (e.farT > 4) return settle(e); }
  e.cd -= dt;
  if (e.mod === 'storm') { e.mt = (e.mt ?? 2.5) - dt; if (e.mt <= 0) { e.mt = 4.5; for (let i = 0; i < 6; i++) enemyShot(e, e.t + (i * TAU) / 6, 4, e.dmg * 0.6, EL.shock); sfx('shoot'); } }
  if (e.mod === 'swift') e.cd -= dt * 0.5; if (maybe(dt * (e.boss ? 0.09 : 0.05))) cry(e, 'idle');
  const sp = e.speed * slow;
  const go = () => nav(e, tgt.x, tgt.y, sp, dt), sees = d < 1.5 || los(e.x, e.y, tgt.x, tgt.y);
  switch (e.ai) {
    case 'chase': if (!melee(e, tgt, d, dt)) go(); break;
    case 'shoot': case 'cast':
      e.peek = sees ? (e.peek || 0) - dt : 0.8; // comes all the way round the corner, so it does not block those behind it
      if (d > 6 || !sees || (e.peek > 0 && d > 2.8)) go();
      else if (d < 2.8) steer(e, e.x * 2 - tgt.x, e.y * 2 - tgt.y, sp * 0.7, dt);
      else faceTo(e, tgt.x - e.x, tgt.y - e.y);
      if (d < 7 && sees && e.cd <= 0) {
        cry(e, 'atk'); if (e.ai === 'shoot') { enemyShot(e, Math.atan2(tgt.y - e.y, tgt.x - e.x), 5, e.dmg, e.def.pcol); e.cd = 2.2 + rnd(); }
        else { G.warns.push({ x: tgt.x, y: tgt.y, r: 1.2, t: 0, delay: 0.95, dmg: e.dmg, from: e }); e.cd = 3 + rnd(); }
      }
      break;
    case 'charge':
      if (e.state === 'cwind') { e.st -= dt; if (e.st <= 0) { e.state = 'dash'; e.st = 0.45; e.hitP = false; } break; }
      if (e.state === 'dash') {
        const ok = moveEnt(e, e.dx * 9 * slow * dt, e.dy * 9 * slow * dt, bodyR(e));
        if (!e.hitP && dist(e, tgt) < e.r + tgt.r + 0.25) { hurt(tgt, e.dmg * 1.3, e); e.hitP = true; }
        e.st -= dt; if (e.st <= 0 || !ok) { e.state = 'idle'; e.cd = 2.4 + rnd(); }
        break;
      }
      if (d < 5 && d > 1.4 && e.cd <= 0 && los(e.x, e.y, tgt.x, tgt.y)) { e.state = 'cwind'; e.st = 0.6; cry(e, 'atk'); e.dx = (tgt.x - e.x) / d; e.dy = (tgt.y - e.y) / d; faceTo(e, e.dx, e.dy); break; }
      if (!melee(e, tgt, d, dt) && (d > 2.2 || !sees)) go();
      break;
    case 'boss': bossAI(e, tgt, d, dt, sp); break;
    case 'thief': fate.thief(e, dt, sp); break;
    case 'bomb': if (e.warn && e.warn.t > e.warn.delay - 1) e.sq = 0.6 + Math.sin(e.t * 30) * 0.4; if (e.warn && e.warn.t >= e.warn.delay - 0.03) { e.dead = true; burst(e.x, e.y, '#b060d8', 14, false); sfx('slam'); } break;
  }
}
/** Shows a film to everybody, once per hero's story; the world waits for it. Afterwards, or at once if it was seen before, cb. */
function film(id, pages, cb) {
  if (lead.flags['f_' + id]) { if (cb && !/^(way|door)/.test(id)) cb(); return; }
  lead.flags['f_' + id] = 1; if (net.host) net.film(pages, cb); else ui.story(pages, cb);
}
/** A monster makes itself heard. The boss of the third act is a crab too, but a bigger one. */
const throat = (e) => (e.type === 'crab' && e.boss ? 'crabking' : e.boss ? e.type : e.def.shape === 'corvin' ? 'scribe' : e.def.shape);
/** Dice of their own, so that sounds never change how a fight goes. */
let die = 7; const maybe = (p) => (die = (die * 16807) % 2147483647) / 2147483647 < p;
const cry = (e, act) => { if (!e.def.prop && !e.def.yard && !(e.hexT > 0)) sfx('v.' + throat(e) + '.' + act); };
function wake(e) {
  if (e.boss) banter(true);
  e.awake = true; cry(e, 'see'); if (e.nem) { ui.toast('☠ ' + L(GR.nameOf(e.nem)) + ': „' + L(GR.greeting(e.nem)) + '“'); flash(e.x, e.y, 200, '#ff4a3a', 0.5); shake(0.2); }
  if (!e.boss) return;
  sfx('boss'); shake(0.5);
  if (storyBoss() && !P.flags['pre' + e.type]) { P.flags['pre' + e.type] = 1; film('pre' + actOfFloor(G.floor), BEFORE[e.type], () => sayAll(STORY.BOSS_PRE[e.type], undefined, true)); }
}
function bossAI(e, tgt, d, dt, sp) {
  const def = e.def; if (e.state === 'idle' && fate.boss(e, dt)) return;
  if (e.state === 'cwind') { e.st -= dt; if (e.st <= 0) { e.state = 'dash'; e.st = 0.6; e.hitP = false; } return; }
  if (e.state === 'dash') {
    const ok = moveEnt(e, e.dx * 11 * dt, e.dy * 11 * dt, 0.4);
    if (!e.hitP && dist(e, P) < e.r + 0.5) { hurtPlayer(e.dmg * 1.6); e.hitP = true; }
    e.st -= dt; if (e.st <= 0 || !ok) e.state = 'idle';
    return;
  }
  if (!melee(e, tgt, d, dt)) nav(e, tgt.x, tgt.y, sp, dt);
  e.pt -= dt;
  if (e.pt > 0) return;
  e.pt = def.gap * (e.hp < e.maxHp / 2 ? 0.7 : 1);
  const p = def.patterns[e.pi++ % def.patterns.length];
  const aim = Math.atan2(P.y - e.y, P.x - e.x);
  const radial = (n, speed) => { const a0 = rnd() * TAU; for (let i = 0; i < n; i++) enemyShot(e, a0 + (i * TAU) / n, speed, e.dmg * 0.8, def.pcol); sfx('shoot'); };
  switch (p.t) {
    case 'radial': radial(p.n, p.speed); break;
    case 'spread': for (let i = 0; i < p.n; i++) enemyShot(e, aim + (i / (p.n - 1) - 0.5) * p.arc, p.speed, e.dmg * 0.8, def.pcol); sfx('shoot'); break;
    case 'charge': e.state = 'cwind'; e.st = 0.75; e.dx = Math.cos(aim); e.dy = Math.sin(aim); faceTo(e, e.dx, e.dy); break;
    case 'summon': {
      const alive = G.enemies.filter((o) => !o.def.prop && !o.boss).length;
      for (let i = 0; i < p.n && alive + i < 9; i++) {
        const a = rnd() * TAU, x = e.x + Math.cos(a) * 2.2, y = e.y + Math.sin(a) * 2.2;
        if (!canStand(x, y, 0.4)) continue;
        const k = mkEnemy(p.type, x, y); k.awake = true; k.noLoot = true; G.enemies.push(k); burst(x, y, '#b9b3c4', 5, false);
      }
      break; }
    case 'blasts': for (let i = 0; i < p.n; i++) { const a = rnd() * TAU, rr = i ? 1 + rnd() * 2.6 : 0; G.warns.push({ x: P.x + Math.cos(a) * rr, y: P.y + Math.sin(a) * rr, r: p.radius, t: 0, delay: p.delay + i * 0.14, dmg: e.dmg * 1.3 }); } break;
    case 'blink': {
      for (let i = 0; i < 12; i++) { const a = rnd() * TAU, rr = 2.5 + rnd() * 1.5, x = P.x + Math.cos(a) * rr, y = P.y + Math.sin(a) * rr; if (canStand(x, y, 0.5)) { burst(e.x, e.y, def.pcol, 10); e.x = x; e.y = y; burst(x, y, def.pcol, 10); break; } }
      radial(10, 4.5); break; }
  }
}

function hitEnemy(e, dmg, o = {}) {
  if (e.dead) return;
  const direct = !o.dot;
  let crit = false;
  if (direct && !e.def.prop && rnd() * 100 < P.crit) { dmg *= 2 + pv('critDmg'); crit = true; }
  dmg *= 1 + 0.15 * (P.cocoa || 0); dmg *= relic.dmg(e); if (direct && P.lg.size) { o = { ...o }; dmg *= relic.first(e, o); }
  if (direct && !e.def.prop && P.buffs.length) {
    const st = P.buffs.find((b) => b.stealth); if (st) { if (st.used == null) { st.used = G.t; st.t = Math.min(st.t, 0.12); } dmg *= st.stealth; }
    if (B('gamble')) { const q = rnd(); if (q < 0.35) { dmg *= 0.05; o = { ...o, col: '#8a8f9c' }; } else if (q > 0.65) { dmg *= 3; o = { ...o, col: '#ff5a6e' }; } }
    const ec = B('echo'); if (ec) for (let k = 1; k <= ec; k++) G.sched.push({ own: P, t: k * 0.11, fn: () => { if (!e.dead) { fxp({ k: 'claw', x: e.x, y: e.y, a: rnd() * TAU, range: 0.8, arc: 2.4, flip: k % 2 ? 1 : -1, dur: 0.18, color: '#8a7ac0' }); hitEnemy(e, dmg * 0.36, { dot: true, col: '#b8a8e8' }); } } });
  }
  if (e.sleepT > 0) { dmg *= 2.4; e.sleepT = 0; crit = true; }
  if (e.vulnT > 0) dmg *= 1.4;
  if (e.hexT > 0) dmg *= 1.3;
  if (e.curseT > 0) dmg *= 1.3;
  if (e.frzT > 0 && direct) dmg *= 1.3;
  if (direct && e.hp < e.maxHp * 0.35) dmg *= 1 + pv('execute');
  dmg = Math.max(1, Math.round(dmg * (0.9 + rnd() * 0.2)));
  const fx = o.fx ?? P.x, fy = o.fy ?? P.y, dd = Math.hypot(e.x - fx, e.y - fy) || 1, nx = (e.x - fx) / dd, ny = (e.y - fy) / dd;
  // remembered for the corpse: which way the last blow went and how hard it was
  e.hx = nx; e.hy = ny; e.hpow = Math.min(3, (dmg / Math.max(1, e.maxHp)) * 3 + Math.abs(o.knock || 0) + (crit ? 0.6 : 0));
  if (e.debt) { if (e.debt.dull) dmg = Math.max(1, Math.round(dmg * e.debt.dull)); e.debt.sum += Math.min(dmg, e.hp); }
  if (P.loop) P.loop.sum += Math.min(dmg, e.hp);
  if (e.shell && !e.dead) dmg = Math.max(1, Math.round(fate.shell(e, dmg)));
  if (e.def.yard) { G.yard?.sum.push({ t: G.yard.t, d: Math.min(dmg, e.type === 'dummy' ? 1e9 : e.hp) }); e.calm = 0; if (e.type === 'dummy') e.hp = Math.max(e.hp, e.maxHp * 0.3 + dmg); }
  e.hp -= dmg; e.by = P; e.flash = 1; if (direct) e.sq = 1;
  if (e.voodoo > 0 && !o.vd) { let n = 0; for (const q of G.enemies) if (q !== e && !q.dead && !q.def.prop && n < 7 && dist(q, e) < 3.8) { n++; if (rnd() < 0.5) fxp({ k: 'bolt', x: e.x, y: e.y, x2: q.x, y2: q.y, color: EL.curse, dur: 0.14, seed: rnd() * 99 }); hitEnemy(q, dmg * 0.6, { dot: true, vd: 1, col: EL.curse, fx: e.x, fy: e.y }); } }
  if (e.type === 'thief') fate.thiefHit(e);
  if (!e.awake) wake(e);
  if (!e.def.prop) {
    text(e.x, e.y, dmg, o.col || (crit ? '#ffe14d' : '#ffffff'), crit);
    if (direct || G.t - (G.dotSfx || 0) > 0.14) { sfx(crit ? 'crit' : direct ? 'hit' : 'tick'); if (!direct) G.dotSfx = G.t; else { const b = MADE_OF[throat(e)]; if (b) sfx('b.' + b); if (e.hp > 0 && maybe(crit ? 0.6 : 0.28)) cry(e, 'hurt'); } }
    if (P.s.leech && direct) heal(P.s.leech); if (direct) relic.hit(e, dmg, crit);
    if (direct) {
      // impact: a beat of hitstop, and sparks
      if (G.t - (G.hsT ?? -1) > 0.1) { G.hsT = G.t; G.freeze = Math.max(G.freeze, crit ? 0.07 : 0.03); }
      shake(crit ? 0.2 : 0.05);
      sparks(e, Math.atan2(ny, nx), crit);
    }
    if (crit) {
      flash(e.x, e.y, 90, '#ffe9a0', 0.18);
      const wg = S.itemGlow(P.equip.weapon);
      if (wg || P.cls === 'sorc') G.fx.push({ k: 'bolt', x: P.x, y: P.y, x2: e.x, y2: e.y, color: wg || '#9be8ff', t: 0, dur: 0.14, seed: rnd() * 99 });
    }
    gore(e, crit ? 6 : direct ? 3 : 1);
    if (o.el) applyEl(e, o.el, P.dmg);
    else if (direct) {
      const w = P.equip.weapon, we = weaponEl(w);
      if (we && rnd() < 0.2 + (w.rar === 3 ? 0.15 : 0)) applyEl(e, we, P.dmg);
      const pe = P.pv && P.pv.el; if (pe && rnd() < pe.ch) applyEl(e, pe.id, P.dmg);
    }
    if (e.dead) return;
  }
  // everything recoils a little; a heavy blow sends them stumbling, and into a wall if one is in the way
  if (direct && !e.boss && e.ai !== 'none') {
    const kb = ((o.knock ?? 0.15) * (o.knock > 0 ? 1 + pv('knock') : 1)) / (e.champ ? 2.2 : e.elite ? 1.5 : 1);
    e.kx += nx * kb * 6; e.ky += ny * kb * 6;
    const m = Math.hypot(e.kx, e.ky); if (m > 15) { e.kx *= 15 / m; e.ky *= 15 / m; }
    if (kb >= 0.9) { e.stag = Math.max(e.stag || 0, 0.3 + kb * 0.2); e.slam = dmg * (0.4 + pv('slam')); }
  }
  if (o.slow) e.slowT = Math.max(e.slowT, o.slow);
  if (o.stun) e.stunT = Math.max(e.stunT, e.boss ? o.stun * 0.3 : o.stun);
  if (o.freeze) freeze(e, o.freeze);
  if (e.hp <= 0) kill(e);
}
const STREAKS = [5, 10, 20, 35, 50, 75, 100];
function kill(e) {
  if (e.dead) return;
  e.dead = true; if (e.last) { const f = e.last; e.last = null; f(e); }
  for (const b of P.buffs) if (b.encore) b.t = Math.min(b.dur + 6, b.t + b.encore);
  gore(e, e.boss ? 46 : e.elite ? 20 : 12, true); ring(e.x, e.y, e.r * 2.2, e.boss ? '#ffffff' : 'rgba(255,255,255,0.5)');
  if (e.boss || e.elite) flash(e.x, e.y, e.boss ? 420 : 160, e.boss ? e.def.pcol : '#ffd84d', e.boss ? 0.8 : 0.3);
  sfx(e.def.prop ? 'break' : 'poof'); cry(e, 'die');
  if (e.def.prop) { P.urns = (P.urns || 0) + 1; urnJoke(); if (rnd() < 0.5) dropGold(e.x, e.y, 1); else if (rnd() < 0.12) drop('heart', e.x, e.y); return; }
  if (e.warn) { e.warn.friendly = 1; e.warn.t = e.warn.delay; }
  if (e.def.yard) { relic.kill(e); if (pv('lifeOnKill')) heal(P.maxHp * pv('lifeOnKill')); return; }
  P.kills++; relic.kill(e); qEvent('kill', e.type); if (e.champ) qEvent('champ');
  if (e.elite && rnd() < 0.3) banter();
  G.freeze = Math.max(G.freeze, e.boss ? 0.14 : e.elite ? 0.09 : 0.04); shake(e.elite ? 0.3 : 0.1);
  // what is left of it
  if (e.frzT > 0) { // frozen things shatter
    sfx('shatter'); flash(e.x, e.y, 130, '#d8f4ff', 0.2);
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU, sp = 2 + rnd() * 6; G.fx.push({ k: 'p', x: e.x, y: e.y, z: 6 + rnd() * 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + rnd() * 90, t: 0, dur: 0.5 + rnd() * 0.4, color: i % 2 ? '#d8f4ff' : '#9be0ff', size: 2.5 + rnd() * 3, star: i % 3 === 0 }); }
    for (const o of G.enemies) if (!o.dead && !o.def.prop && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 2) applyEl(o, 'chill', P.dmg);
  } else if (!e.boss) {
    const pw = 2.2 + (e.hpow || 0) * 3.4;
    G.corpses.push({ shape: e.def.shape, color: e.burnT > 0 ? '#3a2a24' : e.def.color, sc: e.r / 0.36, x: e.x, y: e.y, z: e.def.fly ? 9 : 0, vx: (e.hx || 0) * pw + (rnd() - 0.5), vy: (e.hy || 0) * pw + (rnd() - 0.5), vz: 70 + (e.hpow || 0) * 50, rot: 0, vr: (rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 7), t: 0, face: e.face, n: 0 });
    if (G.corpses.length > 36) G.corpses.shift();
  }
  if (e.burnT > 0) for (const o of G.enemies) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 1.7) applyEl(o, 'burn', P.dmg);
  if (e.curseT > 0) { // a curse does not die with its bearer
    ring(e.x, e.y, 2.2, EL.curse, 0.4); flash(e.x, e.y, 150, EL.curse, 0.25);
    for (const o of G.enemies) if (!o.dead && !o.def.prop && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 2.2) { o.curseT = 6; hitEnemy(o, e.maxHp * 0.12, { dot: true, col: EL.curse, fx: e.x, fy: e.y }); }
  }
  if (e.mod && ELITE_MODS[e.mod].el && e.mod !== 'storm') G.warns.push({ x: e.x, y: e.y, r: 1.7, t: 0, delay: 1.0, dmg: e.dmg, el: ELITE_MODS[e.mod].el });
  const lk = pv('lifeOnKill'); if (lk) heal(P.maxHp * lk);
  // kill streaks
  G.streak = G.streakT > 0 ? G.streak + 1 : 1; G.streakT = 2.8;
  if (STREAKS.includes(G.streak)) { text(P.x, P.y, tr('streak' + G.streak), '#ff9a3a', true); sfx('streak'); flash(P.x, P.y, 200, '#ff9a3a', 0.4); dropGold(P.x, P.y, G.streak / 4); }
  if (P.kills === 500 || P.kills === 2000) ui.toast('💀 ' + tr('kills' + P.kills));
  const xp = (e.boss ? e.def.xp : e.def.xp * (e.champ ? 14 : e.elite ? 4 : 1)) * xpScale(G.floor) * mode().xp;
  if (e.def.split) for (let i = 0; i < 2; i++) { const k = mkEnemy(e.def.split, e.x + (rnd() - 0.5) * 0.6, e.y + (rnd() - 0.5) * 0.6); k.awake = true; if (canStand(k.x, k.y, 0.25)) G.enemies.push(k); }
  if (e.nem) settled(e);
  if (!e.noLoot) loot(e);
  gainXp(e.noLoot ? xp * 0.4 : xp);
  if (e.boss) bossDown(e);
}
/** Nobody has ever found anything good in an urn. People keep checking. */
function urnJoke() { if (P.urns === 50 || P.urns === 250 || P.urns === 1000) ui.toast('🏺 ' + tr('urns' + P.urns)); }
/** Corpses fly, bounce off walls and the floor, and come to rest on their side. */
function updateCorpses(dt) {
  for (const b of G.corpses) {
    b.t += dt; if (b.rest) continue;
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    if (walk(nx, b.y)) b.x = nx; else { b.vx *= -0.45; b.vr *= -0.6; }
    if (walk(b.x, ny)) b.y = ny; else { b.vy *= -0.45; b.vr *= -0.6; }
    b.z += b.vz * dt; b.vz -= 420 * dt; b.rot += b.vr * dt;
    if (b.z <= 0) {
      b.z = 0;
      if (b.n++ < 1 && b.vz < -90) { b.vz *= -0.32; b.vx *= 0.6; b.vy *= 0.6; b.vr *= 0.5; burst(b.x, b.y, '#8a7a66', 3, false); sfx('thud'); }
      else { b.vz = 0; const f = Math.exp(-8 * dt); b.vx *= f; b.vy *= f; const want = (b.vr < 0 ? -1 : 1) * Math.PI / 2; b.rot += (want - b.rot) * Math.min(1, dt * 14); if (Math.hypot(b.vx, b.vy) < 0.5) { b.rest = 1; b.rot = want; if (rnd() < 0.5) decal(b.x, b.y, 0.2 + rnd() * 0.12, '#5a0c14'); } }
    }
  }
  if (G.corpses.length && G.corpses[0].t > 16) G.corpses.shift();
}
function dropGold(x, y, mult) { if (G.map.yard) return; drop('gold', x, y, { val: Math.max(1, Math.round((1.5 + rnd() * 3) * (1 + tierOf(G.floor) * 0.2) * mult * mode().gold * (1 + P.s.gold / 100))) }); }
const itemCol = (it) => legendOf(it)?.col || RARITY[it.rar].color;
/** The legendary items a hero has already. */
const haves = (h) => [...h.inv, ...Object.values(h.equip)].filter((q) => q && q.leg != null).map((q) => q.slot + q.leg);
/** With several players every find belongs to one of them from the start, to whoever has found least so far. `opts.each`: something for everybody. */
function dropItem(x, y, opts = {}) {
  let who = heroes();
  if (crew.length && !opts.each) {
    const lot = [], n = crew.length > 1 && rnd() < (crew.length - 1) * 0.4 ? 2 : 1; // three or four share more than one find now and then
    for (let i = 0; i < n; i++) { const rest = who.filter((h) => !lot.includes(h)), lo = Math.min(...rest.map((h) => h.found || 0)), l = rest.filter((h) => (h.found || 0) === lo), h = l.length > 1 ? l[Math.floor(rnd() * l.length)] : l[0]; h.found = lo + 1; lot.push(h); }
    who = lot;
  }
  for (const h of who) { const it = rollItem(rnd, Math.round(tierOf(G.floor)), h.cls, { ...opts, luck: (opts.luck || 0) + mode().luck, have: haves(h) }); if (it.rar === 3) { sfx('streak'); flash(x, y, 260, itemCol(it), 0.7); ring(x, y, 2.4, itemCol(it), 0.8); shake(0.15); } drop('item', x, y, { item: it, color: itemCol(it), own: crew.length ? h : null }); }
}
function loot(e) {
  if (e.type === 'thief') return fate.thiefLoot(e);
  if (e.boss) { for (let i = 0; i < 3; i++) dropItem(e.x, e.y, { minRar: i ? 1 : 2, luck: 0.4, each: 1 }); for (let i = 0; i < 6; i++) dropGold(e.x, e.y, 2.5); drop('potion', e.x, e.y); return; }
  if (e.champ) { dropItem(e.x, e.y, { minRar: 2, luck: 0.5, each: 1 }); dropItem(e.x, e.y, { minRar: 1, luck: 0.3 }); for (let i = 0; i < 4; i++) dropGold(e.x, e.y, 3); drop('potion', e.x, e.y); return; }
  if (e.elite) { dropItem(e.x, e.y, { minRar: 1, luck: 0.3 }); dropGold(e.x, e.y, 3); return; }
  P.drought++;
  if (rnd() < 0.07 || P.drought > 22) { dropItem(e.x, e.y); P.drought = 0; }
  if (rnd() < 0.4) dropGold(e.x, e.y, 1);
  if (rnd() < 0.035) drop('potion', e.x, e.y);
  else if (rnd() < 0.05) drop('heart', e.x, e.y);
}
function drop(kind, x, y, data = {}) {
  if (!walk(x, y)) { const q = { x, y, r: 0.2 }; freeBody(q); x = q.x; y = q.y; } // whatever fell into a wall lands in front of it
  let px = x, py = y;
  for (let i = 0; i < 6; i++) { const a = rnd() * TAU, r = 0.3 + rnd() * 0.8; if (walk(x + Math.cos(a) * r, y + Math.sin(a) * r) && los(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r)) { px = x + Math.cos(a) * r; py = y + Math.sin(a) * r; break; } }
  G.pickups.push({ kind, x, y, tx: px, ty: py, z: 0, t: 0, ...data });
}
function bossDown(e) {
  shake(1); G.freeze = 0.12; sfx('win');
  G.enemies.forEach((o) => { if (!o.boss && !o.def.prop && o.awake && !o.dead) { o.noLoot = true; o.hp = 0; } });
  G.shots = G.shots.filter((s) => s.side !== 'e'); G.warns = [];
  const a = actOfFloor(G.floor);
  if (storyBoss()) {
    for (const h of heroes()) if (!h.guest) h.points++; ui.dirty = true; // a guest earns this one in their own story
    G.sched.push({ own: P, t: 1.2, fn: () => film('post' + a, AFTER[e.type], () => sayAll(STORY.bossPost(e.type, P.saved), () => { G.props.push({ kind: 'light', x: e.x, y: e.y, color: ACTS[a].light, act: a }); ring(e.x, e.y, 3, ACTS[a].light, 0.8); })) });
  } else {
    const s = clearSpot(e.x, e.y, 3.5, heroes()); G.props.push({ kind: 'stairs', ...s });
    G.props.push({ kind: 'portal', ...clearSpot(e.x, e.y, 3.5, [...heroes(), s]) });
  }
}

// ------------------------------------------------------------------ player combat
/** The hero's own voice; as an animal it is the animal's. */
const BEAST = { panda: 'panda', fox: 'fox', bone: 'pillow' }, FEEL = { ho: 'idle', big: 'atk', ow: 'hurt', ouch: 'see', dead: 'die' };
const groan = (act) => { const f = BEAST[curForm()]; sfx(f ? 'v.' + f + '.' + FEEL[act] : 'h.' + P.cls + '.' + act); };
export function hurtPlayer(dmg, src) {
  if (P.dead || !G.floor || lost(P) || B('invuln') || P.leap || (P.dash && P.dash.inv)) return;
  dmg *= 100 / (100 + P.s.armor);
  dmg *= 1 - 0.1 * (P.cocoa || 0); dmg *= 1 + B('vuln');
  const guards = G.minions.filter((m) => m.own === P && m.guard && !(m.rise > 0)); if (guards.length) { const m = guards[Math.floor(rnd() * guards.length)]; m.hp -= dmg * m.guard * 0.6; m.flash = 1; dmg *= 1 - m.guard; }
  if (P.soak) { const e = P.soak.e; if (e.dead || !G.enemies.includes(e)) P.soak = null; else { G.fx.push({ k: 'bolt', x: P.x, y: P.y, x2: e.x, y2: e.y, color: EL.curse, t: 0, dur: 0.2, seed: rnd() * 99 }); hitEnemy(e, dmg * P.soak.k * 2, { dot: true, col: EL.curse }); dmg *= 1 - P.soak.k; } }
  if (B('mirror')) { const k = B('mirror'); sfx('shatter'); for (let i = 0; i < 9; i++) playerShot((i / 9) * TAU + rnd() * 0.3, { speed: 10, dmg: P.dmg * k, range: 4.5, vis: 'plate', color: '#dff4ff', size: 0.16, knock: 0.3, pierce: 1 }); }
  for (const b of P.buffs) { if (b.burst) { b.got = Math.min(P.maxHp, (b.got || 0) + dmg); dust(P.x, P.y, 0.5, 3); rumble(0.3); } if (b.shield) dmg *= b.shield; }
  dmg = Math.max(1, Math.round(relic.hurt(dmg)));
  P.hp -= dmg; P.hurtT = 0.25; const foe = src && (src.def ? src : src.from); if (foe) P.foe = foe;
  text(P.x, P.y, '-' + dmg, '#ff5a5a', false); shake(0.28); sfx('hurt'); if (P.hp > 0) groan(dmg > P.maxHp * 0.15 ? 'ouch' : 'ow');
  const el = src && (src.el || (src.mod && ELITE_MODS[src.mod].el) || (src.def && src.def.el));
  if (el === 'burn') { P.burnT = 3; P.burnD = dmg * 0.1; } else if (el === 'poison') { P.poisT = 5; P.poisD = dmg * 0.07; } else if (el === 'chill') P.chillT = 2.5;
  gore({ x: P.x, y: P.y, def: { shape: 'hero' } }, 4);
  pain(dmg > P.maxHp * 0.15);
  if (P.hp <= 0 && relic.save()) return;
  const again = P.hp <= 0 && P.buffs.find((b) => b.second);
  if (again) { P.buffs = P.buffs.filter((b) => b !== again); P.hp = Math.round(P.maxHp * 0.5); addBuff('up', 1.5, { invuln: 1 }); sfx('win'); flash(P.x, P.y, 320, '#ffe9a8', 0.6); novaAt(P.x, P.y, 3.4, P.dmg * 3, { color: '#ffe9a8', knock: 2.2, big: 1, weight: 1 }); text(P.x, P.y, '⏪', '#ffe9a8', true); return; }
  if (P.hp <= 0) {
    letGo(P); if (helper(P)) { // somebody is still standing
      P.hp = 0; P.dead = true; P.downT = 20; P.rev = 0; P.buffs = []; P.dash = P.leap = P.whirl = null; sfx('sleep'); groan('dead'); shake(0.5); gore({ x: P.x, y: P.y, def: { shape: 'hero' } }, 14, true);
      if (net.host) tell('💔 ' + tr('net_down', { p: called(P) })); else ui.toast('💔 ' + tr('p2_down')); return;
    }
    P.hp = 0; P.dead = true; sfx('sleep'); groan('dead'); shake(0.8); G.freeze = 0.2; gore({ x: P.x, y: P.y, def: { shape: 'hero' } }, 14, true); const won = remember(P.foe); P.foe = null;
    ui.asleep(() => {
      for (const h of heroes()) { h.dead = false; h.downT = 0; h.hp = h.maxHp; h.res = h.maxRes; h.x = G.map.start.x; h.y = G.map.start.y; h.buffs = []; h.dash = h.leap = h.whirl = h.order = null; h.burnT = h.poisT = h.chillT = 0; }
      gather();
      G.shots = []; G.warns = []; G.minions = []; G.things = []; spawnCompany();
      // defiance: every death on the same floor makes the hero a bit stronger, so nobody gets stuck
      for (const h of heroes()) h.cocoa = Math.min(6, (h.cocoa || 0) + 1); tell('🔥 ' + tr('cocoa', { n: P.cocoa })); flash(P.x, P.y, 260, '#ff8a3a', 0.8);
      if (G.boss && !G.boss.dead) { G.boss.hp = G.boss.maxHp; settle(G.boss); G.boss.x = G.map.boss.x; G.boss.y = G.map.boss.y; }
      if (won) won(); for (const e of G.enemies) if (!e.boss && !e.def.prop) settle(e, true);
      fate.fell(); G.ink = 0; if (G.boss) { G.boss.move = null; G.boss.shell = 0; G.boss.mvN = 0; } G.enemies = G.enemies.filter((e) => e.type !== 'sporecap' && e.type !== 'inkcopy');
      G.zones = []; P.moveTo = null; mouse.l = mouse.r = false; input.atk = false;
    }, P.cocoa || 0, won && lead.grudge);
  }
}
const solo = () => !net.host && !net.guest;
/** The Dark remembers who brought a hero down. The promotion itself comes when the hero gets up again. One at a time: whoever has a name keeps the job until somebody deeper down does better. */
function remember(e) {
  if (!e || !solo() || e.boss || !e.def || e.def.prop || e.def.yard || !G.floor || G.yard || e.type === 'inkcopy' || e.type === 'sporecap') return null;
  const old = lead.grudge; if (old && !e.nem && G.enemies.some((o) => o.nem && !o.dead)) return null;
  if (e.nem) { e.nem.n++; e.nem.f = G.floor; return () => { e.maxHp = Math.round(e.maxHp * 1.12); e.hp = e.maxHp; save(); }; }
  const g = (lead.grudge = GR.newGrudge(e.type, G.floor)); return () => { if (!e.dead && G.enemies.includes(e)) GR.promote(e, g, Object.keys(ELITE_MODS)); save(); };
}
/** The bill is paid: it leaves behind what it had been saving up. */
function settled(e) {
  const g = e.nem; if (lead.grudge === g) { lead.grudge = null; lead.flags.nemw = g.i + 1; lead.closed = [...(lead.closed || []), { ...g, f: G.floor }].slice(-12); } ui.toast('☠ ' + L(GR.nameOf(g)) + ': „' + L(GR.lastWords()) + '“'); sfx('win'); flash(e.x, e.y, 300, '#ffd84d', 0.6); ring(e.x, e.y, 3, '#ffd84d', 0.5);
  dropItem(e.x, e.y, { minRar: Math.min(3, 1 + g.n), luck: 0.5 }); dropGold(e.x, e.y, 5 + 2 * Math.min(5, g.n));
}
function nearestEnemy(range) {
  let best = null, bd = range, pot = null, pd = 2.6;
  for (const e of G.enemies) {
    if (e.dead || friend(e)) continue;
    const d = dist(e, P) - e.r;
    if (e.def.prop) { if (d < pd) { pd = d; pot = e; } continue; }
    if (d < bd && (d < 2 || los(P.x, P.y, e.x, e.y))) { bd = d; best = e; }
  }
  return best || pot;
}
function getAim(range = 8.5) {
  if (P.net && !P.net.auto) return { a: Math.atan2(P.net.my - P.y, P.net.mx - P.x), x: P.net.mx, y: P.net.my };
  if (P.aim === 'pad' && P.pad && Math.hypot(P.pad.ax, P.pad.ay) > 0.35) { // the right stick aims by hand
    const vx = P.pad.ax + 2 * P.pad.ay, vy = 2 * P.pad.ay - P.pad.ax, a = Math.atan2(vy, vx), d = 6 * Math.min(1, Math.hypot(P.pad.ax, P.pad.ay)); return { a, x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d };
  }
  if (!autoAim()) { const [wx, wy] = toWorld(mouse.x, mouse.y); return { a: Math.atan2(wy - P.y, wx - P.x), x: wx, y: wy }; }
  const e = nearestEnemy(range);
  if (e) return { a: Math.atan2(e.y - P.y, e.x - P.x), x: e.x, y: e.y, e };
  return { a: Math.atan2(P.diry, P.dirx), x: P.x + P.dirx * 4, y: P.y + P.diry * 4 };
}
function faceAim(a) { P.dirx = Math.cos(a); P.diry = Math.sin(a); faceTo(P, P.dirx, P.diry); }
/** o.seek: turns after enemies. o.back: comes back. o.re: may hit the same one again after so many seconds. o.orbit: circles its owner. o.fx: something in powers.js happens on a hit. */
function playerShot(a, { speed, size, range, x = P.x + Math.cos(a) * 0.4, y = P.y + Math.sin(a) * 0.4, ...o }) {
  const life = o.life || (range || 9) / speed;
  G.shots.push({ pierce: 0, explode: 0, color: '#fff', bounce: 0, ...o, vis: o.vis || 'orb', own: P, x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: size || 0.18, side: 'p', life, life0: life, hit: new Set(), seed: rnd() * 9 });
}
function meleeHit(a, range, arc, dmg, knock, el) {
  G.fx.push({ k: 'slash', x: P.x, y: P.y, a, range, arc, t: 0, dur: 0.18, color: S.itemGlow(P.equip.weapon) || '#ffffff' });
  let n = 0;
  for (const e of G.enemies) {
    if (e.dead || friend(e)) continue;
    const d = dist(e, P);
    if (d > range + e.r) continue;
    let da = Math.atan2(e.y - P.y, e.x - P.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (d < 0.8 + e.r || Math.abs(da) < arc / 2) { hitEnemy(e, dmg, { knock, el }); n++; }
  }
  if (n) { kick(a, 0.18 + Math.min(0.5, knock * 0.3)); rumble(0.12 + knock * 0.2); }
  return n;
}
function novaAt(x, y, r, dmg, o) {
  ring(x, y, r, o.color || '#ffffff', 0.4); flash(x, y, r * 90, o.color || '#ffffff', 0.3); if (o.big) { impact(x, y, o.weight || 0.8, { glow: o.color || '#ffd070' }); burst(x, y, o.color || '#ffe14d', 10); } else if (o.knock > 0) gust(x, y, r, 0.4, { quiet: r < 2 });
  let n = 0;
  for (const e of G.enemies) if (!e.dead && !friend(e) && Math.hypot(e.x - x, e.y - y) < r + e.r) { if (!e.def.prop) n++; hitEnemy(e, dmg, { knock: o.knock, slow: o.slow, stun: o.stun, el: o.el, freeze: o.freeze, fx: o.knock < 0 ? e.x * 2 - x : x, fy: o.knock < 0 ? e.y * 2 - y : y }); }
  return n;
}
function basicAttack(aim) {
  const c = CLASSES[P.cls], form = curForm();
  const b = form ? c.forms[form].basic : c.basic;
  if (P.basicCd > 0) return;
  P.basicCd = b.rate / (1 + P.s.haste / 100 + B('haste'));
  P.atk = 1; faceAim(aim.a);
  const dmg = P.dmg * (b.mult || 1) * (1 + B('dmg'));
  if (form) relic.basic(aim.a, dmg, null);
  if (form === 'panda') return paw(aim.a, b, dmg);
  if (form === 'bone') { P.slamT = 0.42; sfx('swing'); G.sched.push({ own: P, t: 0.16, fn: () => { if (P.dead || curForm() !== 'bone') return; novaAt(P.x + Math.cos(aim.a) * 1.2, P.y + Math.sin(aim.a) * 1.2, b.slam.radius, dmg * b.slam.mult, { knock: b.slam.knock, stun: b.slam.stun, color: '#7af0c0', big: 1, weight: 0.7 }); } }); return; }
  if (form === 'fox') return bite(aim, b, dmg);
  const shot = b.type === 'melee' ? null : { speed: b.speed, dmg, range: b.range, vis: b.vis, color: b.color, el: b.el, elc: b.elc };
  if (maybe(0.3)) groan('ho'); if (!shot) { sfx('w.' + P.cls); meleeHit(aim.a, b.range, b.arc, dmg, b.knock || 0.25); } else { sfx('w.' + P.cls); playerShot(aim.a, shot); }
  relic.basic(aim.a, dmg, shot);
}
/** The panda: left, right, then both paws into the ground. */
function paw(a, b, dmg) {
  P.combo = ((P.combo || 0) % 3) + 1;
  if (P.combo < 3) {
    sfx('paw'); fxp({ k: 'claw', x: P.x, y: P.y, a, range: b.range, arc: b.arc, flip: P.combo === 1 ? 1 : -1, big: 1, dur: 0.24, color: '#ff8a4a' });
    if (meleeHit(a, b.range, b.arc, dmg, b.knock)) { shake(0.16); G.freeze = Math.max(G.freeze, 0.05); }
    return;
  }
  P.slamT = 0.42; P.basicCd *= 1.35;
  G.sched.push({ own: P, t: 0.17, fn: () => { if (P.dead || curForm() !== 'panda') return; const x = P.x + Math.cos(a) * 0.9, y = P.y + Math.sin(a) * 0.9; novaAt(x, y, b.slam.radius, dmg * b.slam.mult, { knock: b.slam.knock, stun: b.slam.stun, color: '#ff9a5a', big: 1, weight: 0.75 }); } });
}
/** The fox: from a few steps away it leaps at the throat, up close it bites and tears. */
function bite(aim, b, dmg) {
  const t = aim.e || G.enemies.find((e) => !e.dead && !e.def.prop && Math.hypot(e.x - aim.x, e.y - aim.y) < 1 + e.r), d = t ? dist(t, P) - t.r : 0;
  const cut = (k) => { fxp({ k: 'claw', x: P.x, y: P.y, a: Math.atan2(P.diry, P.dirx), range: b.range, arc: b.arc, flip: (P.combo = -(P.combo || 1)) > 0 ? 1 : -1, dur: 0.16, color: '#ff5a3a' }); meleeHit(Math.atan2(P.diry, P.dirx), b.range, b.arc, dmg * k, 0.2, rnd() < 0.3 ? 'bleed' : undefined); };
  sfx('swing');
  if (d > 1.1 && d < b.pounce && los(P.x, P.y, t.x, t.y)) { dust(P.x, P.y, 0.6, 5); P.dash = { dx: P.dirx, dy: P.diry, left: d - 0.5, dmg: 0, hit: new Set(), pounce: () => { cut(1.7); kick(Math.atan2(P.diry, P.dirx), 0.4); dust(P.x, P.y, 0.5, 4); } }; }
  else cut(1);
}
/** A skill as this hero has it, with its rune. */
export const effOf = (id) => { const n = runeOn(P, id); return effSkill(skillOf(P.cls, id), n ? RUNES[id][n - 1] : null); };
/** What is in slot i, or nothing. */
export const eff = (i) => (P.ranks[i] && P.load[i] ? effOf(P.load[i]) : null);
const slotOf = (id) => P.load.indexOf(id);
// ------------------------------------------------------------------ playing online, see sync.js
/** What a guest may ask for. It happens on the host's computer, for the guest's hero (P). */
const thing = (id) => P.inv.find((q) => q.id === id), whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const deeds = {
  cast(i, x, y) { if (!whole(i, 0, 3)) return; P.net.auto = Number.isFinite(x + y) ? 0 : 1; if (!P.net.auto) { P.net.mx = x; P.net.my = y; } cast(i); },
  dodge(x, y) { const d = Math.hypot(x, y); if (!(d > 0.01)) return; P.net.dx = x / d; P.net.dy = y / d; dodge(); if (P.dash) P.net.rolled = G.t + 0.9; },
  potion: () => usePotion(),
  use(id) { const p = net.prop(id); if (p && USABLE(p) && dist(p, P) < 2.6) { P.near = p; interact(); } },
  equip(id) { const it = thing(id); if (it) equip(it); }, sell(id) { const it = thing(id); if (it) sell(it); }, sellMany(l) { if (Array.isArray(l)) sellMany(new Set(l)); },
  rankUp(i) { if (whole(i, 0, 3)) rankUp(i); }, pasUp(i) { if (whole(i, 0, 2)) pasUp(i); }, respec: () => respec(), setSkill(i, id) { if (whole(i, 0, 3)) setSkill(i, id); }, setRune(id, n) { if (whole(n, 0, 9)) setRune(id, n); }, setBand(i) { if (whole(i, 0, BAND.length - 1)) setBand(i); }, seen() { P.skSeen = Math.max(P.skSeen, P.level); },
  buyPotion: () => { buyPotion(); }, buyBag: (s) => (SLOTS.includes(s) ? { got: buyBag(s) } : null), buyOrder: (s) => (SLOTS.includes(s) ? { got: buyOrder(s) } : null), buyTemper(s) { if (SLOTS.includes(s)) buyTemper(s); },
  build(id) { const b = build(id); if (b) tell(b.icon + ' ' + L(b.done)); }, qTake: (id) => { if (typeof id === 'string' && boardList().open.includes(id)) qTake(id); }, qClaim: (id) => { if (typeof id === 'string') qClaim(id); }, hire: () => ui.toast('🤝 ' + tr('net_hire')),
  floor(f, from) { if (whole(f, 1, Math.max(P.maxFloor, P.acts * FLOORS_PER_ACT + 1))) travel(() => enterFloor(f, from === 'fresh' ? 'fresh' : '')); }, home: () => { if (G.floor) travel(() => enterTown()); }, wake() {},
};
const net = syncer({ G, dist, as, heroes, tr, plain, deeds, toast: (m) => tell(m), screen, runtime, newHero, sharing, fillSlots, recalc, beside, called, toughen, gone, canStand, stepTo, faceTo, getAim, background,
  get P() { return P; }, get lead() { return lead; }, get mate() { return mate; }, get me() { return mine(); }, get crew() { return crew; }, set crew(l) { crew = l; },
  sound: (id) => { if (typeof id === 'string') sound(id); }, changed: () => { ui.dirty = true; screen.netChanged(); }, refresh: () => screen.refresh(),
  minis: (kind, a, cb) => (kind === 'lock' ? lockGame(clamp(a[0] | 0, 0, 4), cb) : kind === 'fish' ? fishGame(cb) : kind === 'pig' ? pigGame(cb) : cb(null)),
  begin(h) { mate = null; crew = []; me = null; kept.clear(); G.floor = 0; G.paused = false; lead = P = h; G.mode = 'play'; }, setMe(h) { me = P = h; h.aim = document.body.classList.contains('pad') ? 'pad' : 'kb'; },
  /** Builds the floor the host is on. */
  build(m) {
    let map, pal; const f = clamp(m.f | 0, 0, 9999);
    if (m.kind === 'town') { map = townMap(m.which ? 1 : 0, clamp(m.acts | 0, 0, 5)); map.town = true; pal = m.which ? TOWN2_PAL : TOWN_PAL; G.floor = 0; }
    else if (m.kind === 'yard') { map = yardMap(); pal = WILDS[0].pal; G.floor = Math.max(1, f); G.yard = { sum: [], dps: 0, t: 0 }; } else { G.floor = Math.max(1, f); const a = actOfFloor(G.floor); map = generate(G.floor, m.seed | 0); pal = map.wild ? WILDS[a].pal : ACTS[a].pal; }
    G.minions = []; loadMap(map, pal); unpackBits(m.seen, G.explored);
  },
  settled(first) { P = me; [G.cam.x, G.cam.y] = S.iso(me.x, me.y); reveal(); screen.arrive(first); },
  event(ev) { const v = G.event; if (!ev || !['dark', 'chase', 'vigil'].includes(ev.kind)) G.event = null; else if (v && v.kind === ev.kind) Object.assign(v, ev); else { G.event = { at: -17, tick: 0, speed: 1.25, ...ev }; if (ev.kind === 'dark') G.torch.fill(0); else if (ev.kind === 'chase') G.event.D = Int16Array.from(fieldTo(G.map.start.x, G.map.start.y)); } },
  keepHero(r) { const d = loadRaw(); slot = seat(d, r.id); const h = (d.heroes[slot] = {}); for (const k of HERO_KEYS) if (r[k] !== undefined) h[k] = r[k]; d.slot = slot; store(d); cloud.touch(); },
  leftWorld(why) { G.mode = 'title'; P = lead = mate = me = null; crew = []; G.paused = false; cloud.push().catch(() => {}); screen.showTitle(why); } });
/** Takes a saved hero (the one in slot i) or a new one of class cls to a friend's world. */
export async function joinWorld(code, i, cls, name, heroName) {
  const h = cls ? newHero(cls) : migrate(loadRaw().heroes[i]); if (cls) { h.name = cleanName(heroName); h.flags.teach = 1; h.diff = 1; } slot = i; await net.join(code, h, name);
}
/** What the messages call a hero: the player's name online, the hero's own name, or else what the hero is. */
function called(h) { return h.tag || h.name || L(CLASSES[h.cls].name); }
/** Leaves the floor. If the others are not close by they get a moment to finish what they are doing. */
/** On the way to a new floor of the Abyss there is paperwork. Online the host's guests would only see a menu they cannot answer, so there it is left out. */
function descend(f) {
  if (G.offer && G.offer.f === f) return ui.open('slips'); // whoever walks away and comes back finds the same three
  const l = f > CAMPAIGN_FLOORS && solo() && P === lead && !kept.has(f) ? SL.offer(lead.slips || []) : []; if (!l.length) return travel(() => enterFloor(f));
  G.offer = { f, l }; ui.open('slips');
}
/** id: what was signed, or null for going down without. */
function signSlip(id) {
  const o = G.offer; if (!o) return; G.offer = null; ui.close(); const was = lead.slips || [];
  if (o.l.includes(id)) { lead.slips = SL.sign(was, id); for (const h of heroes()) as(h, recalc); sfx('order'); const neu = lead.slips.filter((q) => !was.includes(q)); ui.toast('📜 ' + neu.map((q) => L(SL.SLIPS[q].name)).join(' + ')); }
  enterFloor(o.f);
}
function travel(go) {
  if (!net.on || heroes().every((h) => h === P || h.dead || lost(h) || dist(h, P) < 7)) return go(); if (G.leave) return;
  G.leave = { t: 6, go, map: G.map }; tell('🚪 ' + tr('net_leave', { p: called(P) }));
}
// what can be seen and heard by the others as well
ring = net.shared('ring', ring); burst = net.shared('burst', burst); flash = net.shared('flash', flash); text = net.shared('text', text); wave = net.shared('wave', wave); dust = net.shared('dust', dust); debris = net.shared('debris', debris); spike = net.shared('spike', spike); mark = net.shared('mark', mark); crack = net.shared('crack', crack); gust = net.shared('gust', gust); impact = net.shared('impact', impact); decal = net.shared('decal', decal);
gore = net.shared('gore', gore, 'e', (e, n, big) => [{ x: e.x, y: e.y, def: { shape: e.def.shape, color: e.def.color } }, n, big]); sparks = net.shared('sparks', sparks, 'e', (e, a, c) => [{ x: e.x, y: e.y, r: e.r }, a, c]); image = net.shared('image', image, 'e', (o, form, dur) => [{ x: o.x, y: o.y }, form, dur]);
shake = net.shared('shake', shake, 'P'); kick = net.shared('kick', kick, 'only'); rumble = net.shared('rumble', rumble, 'only'); pain = net.shared('pain', pain, 'only');
const pw = powers({ G, rnd, TAU, EL, MINIONS, L, dist, walk, canStand, los, moveEnt, bodyR, freeBody, text, ring, burst, shake, flash, rumble, kick, fxp, dust, debris, spike, mark, crack, gust, impact, sweep, scare, image, along, addBuff, heal, applyEl, freeze, hitEnemy, novaAt, playerShot, nearestEnemy, drop, dropGold, sfx, wake, wave, heroes, as, getAim, pv, friend, get P() { return P; }, fire: (s, i, m, aim) => fire(s, i, m, aim, 1) });
const fate = events({ ENEMIES, G, rnd, TAU, dist, walk, canStand, los, nav, fieldTo, clearSpot, mkEnemy, enemyShot, hurtPlayer, heroes, as, ring, burst, flash, shake, sfx, text, dust, fxp, heal, drop, dropGold, dropItem, tr, S, toast: (s) => tell(s), banner: (a, b) => announce(a, b), get P() { return P; } });
const relic = relics({ G, rnd, TAU, L, dist, los, text, ring, burst, flash, sfx, fxp, addBuff, heal, applyEl, hitEnemy, novaAt, playerShot, getAim, curForm, foes: pw.foes, spawn: pw.spawn, get P() { return P; }, fire: (s, i, m, aim) => fire(s, i, m, aim, 1) });
const handAim = () => P.aim === 'pad' && !!P.pad && Math.hypot(P.pad.ax, P.pad.ay) > 0.35;
export function cast(i) {
  if (!P || P.dead || G.paused || !G.floor || P.held > 0) return;
  const s = eff(i), rank = P.ranks[i];
  if (!s) { ui.toast('🔒 ' + tr('locked', { n: SLOT_LEVEL[i] })); sfx('no'); return; }
  if (P.cds[i] > 0) return;
  const cost = relic.cost(s.cost); if (P.res < cost) { ui.toast(tr('nores')); sfx('no'); return; }
  if (P.dash || P.leap) return;
  if (net.guest) { const by = !autoAim() || handAim(), aim = getAim(); net.ask('cast', i, ...(by ? [aim.x, aim.y] : [])); P.res -= cost; P.cds[i] = s.cd * (1 - P.s.cdr / 100); P.atk = 1; faceAim(aim.a); return; }
  if (P === lead) learn('skill');
  P.res -= cost; P.cds[i] = s.cd * (1 - P.s.cdr / 100);
  if (s.type !== 'loop') P.lastCast = { s, i };
  const m = rankMult(rank); for (const q of G.minions) if (q.own === P && q.mimic && !(q.rise > 0)) { q.atk = 1; novaAt(q.x, q.y, 1.7, P.dmg * q.mimic * m, { color: '#8a7ac0', knock: 0.3 }); }
  fire(s, i, m, getAim()); relic.cast(s, i, m);
}
/** Several blows of the same kind one after the other, wherever the hero happens to be by then. */
function peal(s, dmg) { for (let k = 0; k < s.peal; k++) G.sched.push({ own: P, t: k * s.gap, fn: () => { if (P.dead) return; P.atk = 1; sfx(s.id === 'gong' ? 'clang' : 'thud'); wave(P.x, P.y, 0.3, s.radius + 0.5); if (s.id === 'quake') for (let q = 0; q < 4; q++) spike(P.x + Math.cos(q * 1.6 + k) * s.radius * 0.7, P.y + Math.sin(q * 1.6 + k) * s.radius * 0.7, 'rock', 12 + rnd() * 10, 5, 0.6); novaAt(P.x, P.y, s.radius, dmg, { knock: s.knock, stun: s.stun, el: s.el, color: s.color || (s.id === 'gong' ? '#ffe86a' : '#ffb060') }); } }); }
/** A jump that ends in a crash, and with s.again another one after it. */
function leapAt(a, d, s, m, again) {
  while (d > 0 && !canStand(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, P.r)) d -= 0.25;
  d = Math.max(0, d); dust(P.x, P.y, 1, 9); impact(P.x, P.y, 0.25); const heavy = curForm() === 'panda';
  P.leap = { dx: Math.cos(a) * d, dy: Math.sin(a) * d, t: 0, dur: again ? 0.34 : 0.48, h: again ? 58 : 78, land: () => {
    if (s.buff) addBuff(s.id, s.dur, s.buff); P.slamT = 0.3; novaAt(P.x, P.y, s.nova.radius * (heavy ? 1.3 : 1), P.dmg * s.nova.mult * m * (1 + B('dmg')), { ...s.nova, color: '#ffc080', big: 1, weight: heavy ? 1.5 : 1.15 }); for (let q = 0; q < 9; q++) { const b = (q / 9) * TAU; spike(P.x + Math.cos(b) * s.nova.radius * 0.8, P.y + Math.sin(b) * s.nova.radius * 0.8, 'rock', 16 + rnd() * 14, 7, 0.8, Math.cos(b) - Math.sin(b) > 0 ? 0.4 : -0.4); }
    if (again > 0) { const l = pw.foes(P.x, P.y, 6).filter((e) => los(P.x, P.y, e.x, e.y)), e = l.find((q) => dist(q, P) > 1.6) || l[0]; if (e) { const b = Math.atan2(e.y - P.y, e.x - P.x); faceAim(b); leapAt(b, Math.min(5.5, dist(e, P)), s, m, again - 1); } }
  } };
}
/** Turns into something else. */
function change(s, i, m, rank, aim) {
  const f = CLASSES[P.cls].forms[s.form], dur = s.dur * (1 + 0.06 * (rank - 1)), nap = s.v === 'sleep';
  P.buffs = P.buffs.filter((b) => !b.form); addBuff('form', dur, { ...f.buff, ...s.formBuff, form: s.form, dmg: (f.buff.dmg || 0) + (s.formDmg || 0) + (m - 1) * 0.2 }); burst(P.x, P.y, '#ffffff', 14, false); ring(P.x, P.y, 1.6, '#ffffff'); flash(P.x, P.y, 220, '#ffffff', 0.35); P.combo = 0;
  if (s.form === 'fox') { sfx('gust'); shake(0.2); rumble(0.5); gust(P.x, P.y, 3.5, 0.6, { spin: 3, color: '#ffb070' }); dust(P.x, P.y, 1.2, 10); for (let k = 0; k < (s.pack || 0); k++) pw.spawn('fox', P.x + (k ? 0.7 : -0.7), P.y + 0.5, { hp: P.maxHp * 0.4 * m, dmg: P.dmg * 0.55 * m, life: dur, sid: s.id }); if (s.tails) pw.POW.orbit({ s: { id: 'fox', count: s.tails, orad: 1.7, ospd: 4.2, dur, mult: 1, vis: 'foxfire', el: 'burn', elc: 0.5, knock: 0, size: 0.24, color: '#ffa04a' }, i, dmg: P.dmg * 0.55 * m, aim }); return; }
  // the roar comes first
  const big = nap ? 1.4 : 1; sfx(s.form === 'bone' ? 'raise' : 'roar'); P.slamT = 0.42; impact(P.x, P.y, big, { glow: s.form === 'bone' ? '#7af0c0' : '#ff7a3a' }); sweep(P.x, P.y, 5 * big); scare(P.x, P.y, 4.6 * big, 1.8 * big);
  for (let k = 0; k < 4; k++) G.sched.push({ own: P, t: 0.06 + k * 0.09, fn: () => { ring(P.x, P.y, (2 + k * 1.1) * big, s.form === 'bone' ? '#7af0c0' : '#ffb080', 0.4); shake(0.16); gust(P.x, P.y, 2.4 + k, 0.4, { quiet: k % 2 }); } }); novaAt(P.x, P.y, 2.4 * big, P.dmg * (nap ? 3.4 : 1.2) * m, { knock: 1.8, color: '#ffb080' });
}
/** The skill happens. Costs and cooldown have been dealt with; `free`: a copy that nobody paid for. */
function fire(s, i, m, aim, free) {
  const rank = P.ranks[i] || 1, k = P.dmg * m * (1 + B('dmg')), dmg = k * (s.mult || 0);
  P.atk = 1; faceAim(aim.a); sfx('s.' + s.id); if (!free && maybe(0.4)) groan(s.windup || s.type === 'dash' || s.type === 'nova' || s.type === 'blink' ? 'big' : 'ho');
  if (s.recoil) { P.rec = { x: -Math.cos(aim.a) * s.recoil, y: -Math.sin(aim.a) * s.recoil, t: 0.12 }; kick(aim.a + Math.PI, 0.7 * s.recoil); rumble(0.4 * s.recoil); fxp({ k: 'gale', x: P.x, y: P.y, a: aim.a, arc: 0.7, r: 2.2, s: rnd() * 90, dur: 0.24, color: s.color || '#fff2c0' }); dust(P.x, P.y, 0.5, 5); }
  if (pw.POW[s.type]) return pw.POW[s.type]({ s, i, aim, m, k, dmg, free });
  switch (s.type) {
    case 'shot': {
      const n = s.count || 1, knot = s.fx === 'tie' ? { all: [] } : undefined; if (s.hedge) pw.POW.hedge({ s, aim, k });
      for (let q = 0; q < n; q++) playerShot(aim.a + (n > 1 ? (q / (n - 1) - 0.5) * s.spread : 0), { speed: s.speed * (s.seek && n > 1 ? 0.85 + rnd() * 0.3 : 1), dmg, pierce: s.pierce, size: s.size, explode: s.explode, vis: s.vis, color: s.color, el: s.el, elc: s.elc, stun: s.stun, knock: s.knock, bounce: s.bounce, ground: s.ground, tear: s.tear, seek: s.seek, life: s.life, back: s.back, grow: s.grow, growD: s.growD, burst: s.burst, re: s.re, fx: s.fx, knot });
      break; }
    case 'melee': {
      const n = s.hits || 1;
      if (s.windup) { P.slamT = 0.42; P.held = s.windup; sfx('inhale'); G.sched.push({ own: P, t: s.windup, fn: () => { if (P.dead) return; P.atk = 1; const a = Math.atan2(P.diry, P.dirx), at = getAim(3); const b = at.e || !autoAim() ? at.a : a; faceAim(b); sfx('crit'); kick(b, 1.4); shake(0.45); rumble(1); G.freeze = Math.max(G.freeze, 0.09); fxp({ k: 'gale', x: P.x, y: P.y, a: b, arc: s.arc, r: s.range + 1, s: 5, dur: 0.3, color: '#ffe2b0' }); meleeHit(b, s.range, s.arc, dmg, s.knock1, s.el); } }); break; }
      if (s.fists) { for (let q = 0; q < n; q++) G.sched.push({ own: P, t: q * 0.09, fn: () => { if (P.dead) return; P.atk = 1; const g = getAim(); sfx('swing'); playerShot(g.a + (rnd() - 0.5) * 0.16, { speed: 14, range: 6.5, dmg, vis: 'fist', color: '#ffd9a0', size: 0.22, knock: 0.3, el: s.el }); } }); break; }
      for (let k = 0; k < n; k++) G.sched.push({ own: P, t: k * 0.07, fn: () => { if (P.dead) return; P.atk = 1; const a = Math.atan2(P.diry, P.dirx); meleeHit(a, s.range, s.arc, dmg, 0.15, s.el); fxp({ k: 'gale', x: P.x, y: P.y, a: a + (rnd() - 0.5) * 0.6, arc: 0.3, r: s.range, s: rnd() * 90, dur: 0.14, color: s.el ? EL[s.el] : '#ffd9a0' }); } });
      // the last one is not a blow but the air it pushes ahead of it
      if (s.finish) G.sched.push({ own: P, t: n * 0.07 + 0.1, fn: () => { if (P.dead) return; P.atk = 1; const a = Math.atan2(P.diry, P.dirx), f = s.finish; sfx('gust'); kick(a, 1.1); rumble(0.7); G.freeze = Math.max(G.freeze, 0.05); if (G.settings.shake) G.waves.push({ x: P.x, y: P.y, t: 0, pow: 0.5, r: f.range, sp: 15 }); fxp({ k: 'gale', x: P.x, y: P.y, a, arc: f.arc, r: f.range + 0.6, s: rnd() * 90, dur: 0.34, color: '#ffe2b0' }); gust(P.x + Math.cos(a) * f.range * 0.5, P.y + Math.sin(a) * f.range * 0.5, f.range * 0.6, 0.6, { quiet: 1 }); sweep(P.x + Math.cos(a) * f.range * 0.5, P.y + Math.sin(a) * f.range * 0.5, f.range * 0.6); meleeHit(a, f.range, f.arc, dmg * f.mult, f.knock, s.el); } });
      break; }
    case 'nova': {
      if (s.peal) { peal(s, dmg); break; }
      if (s.sleep) { sfx('order'); ring(P.x, P.y, s.radius, '#b8c8ff', 0.7); gust(P.x, P.y, s.radius, 0.3, { color: '#b8c8ff', spin: 0.6 }); for (const e of pw.foes(P.x, P.y, s.radius)) { if (!e.awake) wake(e); if (e.boss) { e.slowT = 4; e.weakT = 4; continue; } e.sleepT = s.sleep * (e.champ ? 0.5 : e.elite ? 0.7 : 1); e.state = 'idle'; } break; }
      if (s.v === 'pepper') { sfx('poof'); pw.POW.pepper({ s, dmg }); impact(P.x, P.y, 0.3, { soft: 1, dust: '#c8a06a' }); break; }
      if (s.pull && s.type === 'nova') { sfx('clang'); wave(P.x, P.y, 0.7, s.pull); ring(P.x, P.y, s.pull, '#ffe86a', 0.6); gust(P.x, P.y, s.pull, 0.6, { in: 1, color: '#ffe86a' }); for (const e of pw.foes(P.x, P.y, s.pull)) { if (!e.awake) wake(e); if (e.boss) continue; const d = dist(e, P); if (d > 1.4) { const q = Math.min(15, (d - 1.1) * 7.4) / d; e.kx = (P.x - e.x) * q; e.ky = (P.y - e.y) * q; e.stag = 0.4; } } G.sched.push({ own: P, t: 0.42, fn: () => { if (!P.dead) novaAt(P.x, P.y, s.radius, dmg, { stun: s.stun, el: s.el, color: '#ffe86a' }); } }); break; }
      if (s.turns) { // several full turns; the wind of the blade takes shots out of the air
        const gap = 0.17; P.whirl = { t: s.turns * gap, dur: s.turns * gap };
        for (let k = 0; k < s.turns; k++) G.sched.push({ own: P, t: k * gap, fn: () => { if (P.dead) return; const end = k === s.turns - 1; sfx('swing'); fxp({ k: 'slash', x: P.x, y: P.y, a: k * 2.1, range: s.radius * 0.85, arc: 5.6, dur: 0.2, color: s.el === 'burn' ? '#ff8a3a' : S.itemGlow(P.equip.weapon) || '#ffffff' }); gust(P.x, P.y, s.radius + 0.6, end ? 0.7 : 0.4, { spin: 3, in: s.knock < 0 }); sweep(P.x, P.y, s.radius + 0.4); dust(P.x, P.y, s.radius * 0.6, 7); novaAt(P.x, P.y, s.radius, dmg / s.turns, { ...s, big: 0, knock: end || s.knock < 0 ? s.knock * (s.knock < 0 ? 0.7 : 1) : 0.05 }); if (end) { kick(aim.a, 0.4); shake(0.25); rumble(0.6); } } });
        break;
      }
      if (s.stomp) { // up, down, and the ground breaks open in rings
        P.leap = { dx: 0, dy: 0, t: 0, dur: 0.34, h: 42, land: () => {
          impact(P.x, P.y, 1.05, { glow: s.color || '#ffb060' }); const x = P.x, y = P.y, mat = s.freeze ? 'ice' : 'rock';
          for (let k = 0; k < s.stomp; k++) G.sched.push({ own: P, t: k * 0.13, fn: () => {
            const r1 = (s.radius * (k + 1)) / s.stomp, r0 = (s.radius * k) / s.stomp, n = 5 + k * 5; if (k) { shake(0.22); sfx('slam'); }
            for (let i = 0; i < n; i++) { const a = (i / n) * TAU + k * 0.5 + rnd() * 0.2; spike(x + Math.cos(a) * r1 * 0.85, y + Math.sin(a) * r1 * 0.85, mat, 20 + rnd() * 18 + k * 5, 6 + rnd() * 4, 1.0, Math.cos(a) - Math.sin(a) > 0 ? 0.35 : -0.35); }
            for (const e of G.enemies) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (!e.dead && d < r1 && (k === 0 || d >= r0)) hitEnemy(e, dmg, { knock: s.knock, stun: s.stun, freeze: s.freeze, el: s.el, fx: x, fy: y }); }
            ring(x, y, r1, s.color || '#ffb060', 0.3);
          } });
        } };
        break;
      }
      if (s.thunder) { // the sky answers the blow
        impact(P.x, P.y, 1, { glow: '#ffe86a' }); sfx('thunder'); fxp({ k: 'sky', x: P.x, y: P.y, s: rnd() * 90, dur: 0.3, color: EL.shock, lw: 4 }); flash(P.x, P.y, 460, '#fff6c0', 0.3); sweep(P.x, P.y, s.radius);
        G.enemies.filter((e) => !e.dead && !e.def.prop && dist(e, P) < s.radius + 1.5).slice(0, 6).forEach((e, k) => G.sched.push({ own: P, t: 0.1 + k * 0.07, fn: () => { const x = e.x, y = e.y; fxp({ k: 'sky', x, y, s: rnd() * 90, dur: 0.22, color: EL.shock }); flash(x, y, 170, EL.shock, 0.2); crack(x, y, 0.6, { glow: EL.shock }); debris(x, y, 4, 0.8); shake(0.14); sfx('hit'); if (!e.dead) hitEnemy(e, dmg * 0.3, { dot: true, col: EL.shock }); } }));
      }
      if (s.id === 'frost') { sfx('ice'); mark('ice', P.x, P.y, s.radius, 7); G.zones.push({ own: P, x: P.x, y: P.y, r: s.radius, t: 0, dur: 4, tick: 0, quiet: 1, vis: 'ice' }); if (G.settings.shake) G.waves.push({ x: P.x, y: P.y, t: 0, pow: 0.5, r: s.radius + 1, sp: 12 }); rumble(0.6); shake(0.25); dust(P.x, P.y, s.radius * 0.7, 10, '#dff4ff'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = s.radius * Math.sqrt((i + 3) / 29), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; G.sched.push({ own: P, t: r * 0.05, fn: () => spike(x, y, 'ice', 12 + rnd() * 22, 4 + rnd() * 3, 1.5, (Math.cos(a) - Math.sin(a)) * 0.35) }); } }
      if (s.choir) { const l = G.minions.filter((q) => q.own === P && !q.ally && !q.def.still && !(q.rise > 0)), q = (k * s.choir) / Math.sqrt(Math.max(1, l.length)); l.forEach((o, n) => G.sched.push({ own: P, t: 0.1 + n * 0.04, fn: () => { o.atk = 1; ring(o.x, o.y, 1.8, '#b78cff', 0.4); novaAt(o.x, o.y, 1.8, q, { color: '#b78cff', el: 'curse' }); } })); }
      if (s.id === 'boo' && !s.fear) sfx('wail');
      if (s.fear) { // a scream that can be seen coming, and that the dead understand
        sfx('wail'); scare(P.x, P.y, s.radius, s.fear); for (let k = 0; k < 3; k++) G.sched.push({ own: P, t: k * 0.1, fn: () => { ring(P.x, P.y, s.radius * (0.7 + k * 0.25), '#b78cff', 0.45); gust(P.x, P.y, s.radius * (0.7 + k * 0.2), 0.45, { color: '#c9a8ff', spin: k % 2 ? -1 : 1 }); } });
        if (G.settings.shake) G.waves.push({ x: P.x, y: P.y, t: 0, pow: 0.55, r: s.radius + 1.5, sp: 9 }); rumble(0.6); for (const m of G.minions) if (m.own === P && !m.ally) m.rage = 5;
      }
      if (s.smoke) { impact(P.x, P.y, 0.45, { soft: 1, dust: '#9a9cac' }); G.gusts.push({ x: P.x, y: P.y, r: 7, t: 0, dur: 2.6, k: 1.3 }); G.zones.push({ own: P, x: P.x, y: P.y, r: s.radius, t: 0, dur: 3 + (s.dur || 0) * 0.4, tick: 0, quiet: 1, vis: 'smoke' }); sweep(P.x, P.y, s.radius); for (let i = 0; i < 16; i++) { const a = rnd() * TAU, r = rnd() * s.radius; fxp({ k: 'dust', x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, z: rnd() * 25, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, size: 22 + rnd() * 14, dur: 1.3, color: '#8a8c9c', a: 0.45 }); } }
      const n = novaAt(P.x, P.y, s.radius, dmg, { ...s, big: 0 });
      if (s.slide) for (const e of pw.foes(P.x, P.y, s.radius + 1)) if (e.frzT > 0 && !e.boss) { e.slideT = 1.1; e.slam = dmg * s.slide; }
      if (s.buff) addBuff(s.id, s.dur, s.buff);
      if (s.drain && n) { heal(P.maxHp * s.drain * n); text(P.x, P.y, '+' + Math.round(P.maxHp * s.drain * n), '#7ee58a'); }
      if (s.after) G.sched.push({ own: P, t: s.after, fn: () => { if (!P.dead) { impact(P.x, P.y, 0.7, { glow: '#ffe86a' }); novaAt(P.x, P.y, s.radius * 1.15, dmg * (s.afterK || 0.6), { ...s, big: 0 }); } } });
      if (s.corpse) { // every corpse nearby bursts
        let k = 0;
        for (const b of G.corpses) {
          if (k >= 8 || b.t >= 99 || Math.hypot(b.x - P.x, b.y - P.y) > s.radius + 2.5) continue;
          k++; b.t = 99; const bx = b.x, by = b.y;
          G.sched.push({ own: P, t: 0.08 * k, fn: () => { novaAt(bx, by, 1.8, dmg * 0.9, { color: '#c8ff9a', el: 'curse', knock: 1 }); gore({ x: bx, y: by, def: { shape: 'x' } }, 14, true); shake(0.2); sfx('poof'); } });
        }
        G.corpses = G.corpses.filter((b) => b.t < 99);
      }
      if (s.cloud) G.zones.push({ own: P, x: P.x, y: P.y, r: s.radius, t: 0, dur: 4, tick: 0, dmg: P.dmg * 0.3 * s.cloud * m, vis: 'goo', el: 'poison' });
      break; }
    case 'dash':
      if (s.trail) G.zones.push({ own: P, x: P.x, y: P.y, r: 2, t: 0, dur: 4, tick: 0, dmg: P.dmg * 0.5 * m, slow: 1, vis: 'marbles', el: 'bleed' });
      if (s.cutout) pw.decoy('cutout', P.x, P.y, s.cutout, { cls: P.cls, gear: P.equip, sid: s.id, face: P.face, onEnd: (q) => { burst(q.x, q.y, '#e8dcc0', 10, false); novaAt(q.x, q.y, 2.2, k * 1.8, { knock: 1.4, color: '#ffe9a8', big: 1, weight: 0.45 }); } });
      P.dash = { dx: Math.cos(aim.a), dy: Math.sin(aim.a), left: s.dist, dmg, knock: s.knock, hit: new Set(), inv: true, stun: s.stun, plow: s.plow, air: s.air, len: s.dist, twice: s.twice, flame: s.flame && k * 0.13, hop: s.hop, hurl: s.hurl, pick: s.pick, el: s.el, reset: s.reset ? i : -1, endNova: s.endNova ? { ...s.endNova, dmg: P.dmg * s.endNova.mult * m * (1 + B('dmg')) } : null };
      dust(P.x, P.y, 0.8, 8); gust(P.x, P.y, 1.6, 0.3, { quiet: 1 }); fxp({ k: 'gale', x: P.x, y: P.y, a: aim.a, arc: 0.5, r: s.dist, s: rnd() * 90, dur: 0.3, color: '#e8eef8' }); kick(aim.a, 0.5); rumble(0.35); if (s.after_buff) addBuff(s.id, s.after_buff.dur, s.after_buff);
      break;
    case 'buff': if (s.id === 'lid') { sfx('clang'); impact(P.x, P.y, 0.45); } else { sfx('gust'); gust(P.x, P.y, 4, 0.5, { in: 1, color: '#9be8ff' }); rumble(0.4); } addBuff(s.id, s.dur * (1 + 0.06 * (rank - 1)), s.buff); if (s.healPct) heal(P.maxHp * s.healPct); ring(P.x, P.y, 1.4, '#ffe14d'); flash(P.x, P.y, 160, '#ffe14d', 0.35); break;
    case 'heal': {
      const breath = () => { const f = s.exhale; sfx('gust'); wave(P.x, P.y, 0.7, f.radius + 1.5, 12); shake(0.35); rumble(0.7); gust(P.x, P.y, f.radius + 1, 1, { color: '#bff0c8' }); dust(P.x, P.y, f.radius * 0.7, 12); sweep(P.x, P.y, f.radius + 1); novaAt(P.x, P.y, f.radius, k * f.mult, { knock: f.knock, color: '#bff0c8' }); }, cure = () => { heal(P.maxHp * s.heal * m); text(P.x, P.y, '+' + Math.round(P.maxHp * s.heal * m), '#7ee58a'); };
      if (s.v === 'hiccup') { let t = 0.1; for (let q = 0; q < 5; q++) { G.sched.push({ own: P, t, fn: () => { if (P.dead) return; text(P.x, P.y, 'hic!', '#bff0c8', true); cure(); P.zT = 0.3; breath(); } }); t += 0.5 + rnd() * 1.3; } break; }
      if (s.v === 'hold') { sfx('inhale'); addBuff(s.id, s.dur, s.buff); gust(P.x, P.y, 4, 0.5, { in: 1, color: '#bff0c8' }); G.sched.push({ own: P, t: s.dur, fn: () => { if (!P.dead) { impact(P.x, P.y, 0.8, { soft: 1 }); breath(); } } }); break; }
      cure(); addBuff(s.id, s.dur, s.buff); burst(P.x, P.y, '#7ee58a', 12);
      if (s.exhale) { // in: everything is drawn closer. Out: everything goes.
        sfx('inhale'); gust(P.x, P.y, 4.5, 0.6, { in: 1, spin: -1.5, color: '#bff0c8' }); for (const e of G.enemies) if (!e.dead && !e.boss && !e.def.prop) { const d = dist(e, P); if (d < 4.5 && d > 1) { e.kx += ((P.x - e.x) / d) * 6; e.ky += ((P.y - e.y) / d) * 6; } }
        G.sched.push({ own: P, t: 0.42, fn: () => { if (!P.dead) breath(); } });
      }
      break; }
    case 'form':
      if (!s.nap) { change(s, i, m, rank, aim); break; }
      // first a nap, then the roar
      sfx('sleep'); P.held = s.nap; P.buffs = P.buffs.filter((b) => !b.form); addBuff('form', s.nap + 0.1, { form: s.form, shield: 0.35 }); dust(P.x, P.y, 0.7, 6);
      for (let q = 1; q <= 6; q++) G.sched.push({ own: P, t: (q / 6) * s.nap * 0.95, fn: () => { if (P.dead) return; heal(P.maxHp * 0.09); text(P.x + (q % 2) * 0.4, P.y, 'z', '#b8c8ff', q % 3 === 0); } });
      G.sched.push({ own: P, t: s.nap, fn: () => { if (!P.dead) change(s, i, m, rank, aim); } }); break;
    case 'summon': {
      if (s.horde) { raise(s, i, m, aim); break; }
      const max = s.max + (s.minion === 'skelly' ? Math.floor((rank - 1) / 2) : 0);
      for (let k = 0; k < (s.count || 1); k++) {
        const md = MINIONS[s.minion], a = rnd() * TAU;
        let x = P.x + Math.cos(a), y = P.y + Math.sin(a); if (!canStand(x, y, md.r)) { x = P.x; y = P.y; }
        const hp = P.maxHp * md.hp * m * (s.hpMul || 1) * (1 + pv('minion'));
        G.minions.push({ own: P, sid: s.id, mimic: s.mimic, boom: s.boom, aura: s.aura, type: s.minion, def: md, x, y, r: md.r, hp, maxHp: hp, dmg: P.dmg * s.mult * m * (1 + pv('minion')), life: s.life || 1e9, cd: 0, t: rnd(), flash: 0, face: P.face, atk: 0, rise: md.slam ? 0.8 : 0.35, dur: md.slam ? 0.8 : 0.35, seed: rnd() });
        if (md.slam) { dust(x, y, 1, 8); crack(x, y, 1.3, { glow: '#7af0c0' }); debris(x, y, 8, 0.7, '#d8cfb8'); shake(0.3); sfx('raise'); G.sched.push({ own: P, t: 0.8, fn: () => { novaAt(x, y, 2.4, dmg, { knock: 1.4, stun: 0.8, color: '#7af0c0', big: 1, weight: 0.95 }); for (let q = 0; q < 7; q++) spike(x + Math.cos(q * 0.9) * 1.5, y + Math.sin(q * 0.9) * 1.5, 'bone', 18 + rnd() * 16, 5); } }); }
        else { dust(x, y, 0.6, 6, '#3a3c52', 0.55); image(P, null, 0.4); }
      }
      const mine = G.minions.filter((q) => q.type === s.minion && q.own === P);
      while (mine.length > max) { const old = mine.shift(); G.minions.splice(G.minions.indexOf(old), 1); }
      break; }
    case 'zone': {
      let x = P.x, y = P.y;
      if (s.range) { const d = Math.min(s.range, Math.hypot(aim.x - P.x, aim.y - P.y)); x = P.x + Math.cos(aim.a) * d; y = P.y + Math.sin(aim.a) * d; }
      if (s.impact) { // one enormous rock
        G.fx.push({ k: 'fall', x, y, t: 0, dur: 0.7, color: '#ff8a3a' }); G.warns.push({ x, y, r: s.radius + 0.6, t: 0, delay: 0.7, dmg: 0, friendly: 1 });
        G.sched.push({ own: P, t: 0.7, fn: () => { novaAt(x, y, s.radius + 0.6, dmg * s.impact, { color: '#ff8a3a', el: 'burn', knock: 1.6, big: 1, weight: 1.4 }); mark('scorch', x, y, s.radius * 0.7, 16); debris(x, y, 16, 1.4, '#3a2a22'); G.zones.push({ own: P, x, y, r: s.radius * 0.8, t: 0, dur: 3, tick: 0.3, dmg: dmg * 0.25, vis: 'flames', el: 'burn' }); } });
        break;
      }
      G.zones.push({ own: P, follow: s.follow, soap: s.v === 'soap', x, y, r: s.radius, t: 0, dur: s.dur, tick: 0, dmg: dmg * 0.5, slow: s.slow, vis: s.vis, el: s.el, root: s.root, pull: s.pull, trip: s.trip ? new Set() : null });
      if (s.vis === 'vines') { impact(x, y, 0.55); sfx('raise'); for (let q = 0; q < 12; q++) { const a = q * 2.4, r = s.radius * Math.sqrt((q + 1) / 13); spike(x + Math.cos(a) * r, y + Math.sin(a) * r, 'root', 30 + rnd() * 30, 5 + rnd() * 3, 1.3); } }
      else if (s.vis === 'marbles') { for (let q = 0; q < 14; q++) { const a = rnd() * TAU, sp = s.radius * (0.8 + rnd()); fxp({ k: 'rock', x, y, z: 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 60 + rnd() * 50, dur: 0.6, size: 3, rot: 0, vr: 18, color: '#aab2c2' }); } sfx('clang'); }
      break; }
    case 'blink': {
      let d = Math.min(s.range, Math.hypot(aim.x - P.x, aim.y - P.y));
      if (s.leap) { // a real jump: up, over whatever stands there, and down with full weight
        leapAt(aim.a, d, s, m, s.again || 0); break;
      }
      if (s.swap) { // somebody else gets to stand here now
        const e = pw.foes(aim.x, aim.y, 1.8).find((q) => dist(q, P) < s.range && !q.boss) || pw.foes(P.x, P.y, s.range).filter((q) => !q.boss && los(P.x, P.y, q.x, q.y)).pop();
        if (e) { const x = P.x, y = P.y; if (!e.awake) wake(e); image(P, null, 0.4); for (let q = 0; q < 3; q++) G.fx.push({ k: 'bolt', x, y, x2: e.x, y2: e.y, color: '#9be8ff', t: 0, dur: 0.2 + q * 0.07, seed: rnd() * 99 }); P.x = e.x; P.y = e.y; e.x = x; e.y = y; if (!canStand(P.x, P.y, P.r)) freeBody(P); freeBody(e); e.state = 'idle'; sfx('thunder'); flash(P.x, P.y, 160, '#9be8ff', 0.3); hitEnemy(e, k * 3.2, { stun: s.swap, knock: 0, el: 'shock' }); for (const q of pw.foes(x, y, 2.2)) if (q !== e && !q.boss) { q.stunT = Math.max(q.stunT, s.swap * 0.6); } break; }
      }
      const sx0 = P.x, sy0 = P.y; image(P, null, 0.45); if (s.coil) pw.POW.coil({ x: sx0, y: sy0, k, dur: s.coil }); if (s.doll) pw.decoy('doll', sx0, sy0, s.doll, { sid: s.id, onEnd: (q) => { debris(q.x, q.y, 10, 0.8, '#d8b84a'); novaAt(q.x, q.y, 2.3, k * 2.6, { knock: 1.2, color: '#ffd84d', big: 1, weight: 0.5 }); } });
      while (d > 0 && !canStand(P.x + Math.cos(aim.a) * d, P.y + Math.sin(aim.a) * d, P.r)) d -= 0.25;
      burst(P.x, P.y, '#b78cff', 8); flash(P.x, P.y, 120, '#b78cff', 0.25);
      if (s.originNova) novaAt(P.x, P.y, s.originNova.radius, P.dmg * s.originNova.mult * m * (1 + B('dmg')), { ...s.originNova, big: 1 });
      if (s.buff) addBuff(s.id, s.dur, s.buff);
      if (d > 0) { P.x += Math.cos(aim.a) * d; P.y += Math.sin(aim.a) * d; }
      burst(P.x, P.y, '#b78cff', 8); flash(P.x, P.y, 140, '#b78cff', 0.3);
      gust(sx0, sy0, 1.8, 0.4, { in: 1 }); kick(aim.a, 0.8); rumble(0.5);
      if (s.line) { // whatever stood in between
        const shock = s.line.el === 'shock'; if (shock) { sfx('thunder'); for (let q = 0; q < 3; q++) G.fx.push({ k: 'bolt', x: sx0, y: sy0, x2: P.x, y2: P.y, color: '#9be8ff', t: 0, dur: 0.2 + q * 0.07, seed: rnd() * 99 }); mark('scorch', sx0, sy0, 0.5, 8); mark('scorch', P.x, P.y, 0.5, 8); crack((sx0 + P.x) / 2, (sy0 + P.y) / 2, 1, { dir: aim.a, glow: '#9be8ff' }); debris(P.x, P.y, 5, 0.7); }
        else for (let q = 1; q < 5; q++) image({ x: sx0 + ((P.x - sx0) * q) / 5, y: sy0 + ((P.y - sy0) * q) / 5 }, null, 0.18 + q * 0.06);
        along(sx0, sy0, P.x, P.y, 0.8, (e) => { hitEnemy(e, P.dmg * s.line.mult * m * (1 + B('dmg')), { el: s.line.el, stun: s.line.stun, knock: 0.3 }); fxp({ k: 'claw', x: e.x - Math.cos(aim.a) * 0.4, y: e.y - Math.sin(aim.a) * 0.4, a: aim.a, range: 0.8, arc: 2.6, flip: 1, dur: 0.2, color: shock ? '#9be8ff' : '#b78cff' }); });
      }
      if (s.nova) novaAt(P.x, P.y, s.nova.radius, P.dmg * s.nova.mult * m * (1 + B('dmg')), { ...s.nova, color: '#b78cff', big: 1, weight: 0.55 });
      break; }
  }
}
/** Puts a skill into a slot. If it is already in another one, the two trade places. Costs nothing, but in the dungeon it takes a moment to get used to. */
export function setSkill(i, id) {
  const s = skillOf(P.cls, id); if (!s || !P.ranks[i] || P.level < s.unlock || P.load[i] === id) return sfx('no');
  const j = slotOf(id), old = P.load[i]; P.load[i] = id; if (j >= 0) { P.load[j] = old; [P.cds[i], P.cds[j]] = [P.cds[j], P.cds[i]]; } else { dismiss(old); if (G.floor) P.cds[i] = Math.max(P.cds[i], Math.min(4, s.cd)); }
  sfx('item'); save();
}
/** n: 1 to 4, or 0 for the skill as it is. */
export function setRune(id, n) {
  const s = skillOf(P.cls, id); if (!s || (n && runeOn({ ...P, runes: { [id]: n } }, id) !== n)) return sfx('no'); if (runeOn(P, id) === n) return;
  P.runes[id] = n; const i = slotOf(id); if (i >= 0) { dismiss(id); if (G.floor) P.cds[i] = Math.max(P.cds[i], Math.min(4, s.cd)); }
  sfx(n ? 'level' : 'item'); if (n) flash(P.x, P.y, 200, '#ffd070', 0.5); save();
}
/** The bone caller decides who stays in the ground. One of them always has to come. */
export function setBand(i) {
  const b = BAND[i], away = P.away ^ (1 << i); if (P.cls !== 'necro' || !b || P.level < b.lv || !BAND.some((o, k) => o.lv <= P.level && !(away & (1 << k)))) return sfx('no');
  P.away = away; sfx('item'); save();
}
/** Whatever a skill has summoned goes when the skill does. */
function dismiss(id) { for (const m of G.minions) if (m.own === P && m.sid === id) { m.life = 0; m.onEnd = null; m.boom = 0; } G.shots = G.shots.filter((q) => !(q.orbit && q.own === P && q.sid === id)); }
/** Is there anything in the skill book nobody has looked at yet? */
export const skillNews = (h) => h.points > 0 || SKILLS[h.cls].some((s) => (s.unlock > h.skSeen && s.unlock <= h.level) || RUNES[s.id].some((r, n) => { const l = runeLevel(s, n + 1); return l > h.skSeen && l <= h.level; }));
/** How many dead this necromancer can hold at once. */
export function hordeMax(level = P.level) { const i = slotOf('buddy'), s = i < 0 ? null : eff(i); return s ? hordeSize(level, P.ranks[i]) + (s.max || 0) : 0; }
export const hordeCount = () => G.minions.reduce((n, m) => n + (m.own === P && m.horde ? 1 : 0), 0);
/** One spell fills the ranks: first from the bodies lying around, then from the ground. Everybody who stands is sent at the target. */
function raise(s, i, m, aim) {
  // with the rune "all in one" a single giant gets the strength of everybody
  const all = hordeMax(), one = s.fuse, max = one ? 1 : all, k = headShare(all), come = one ? ['bonegiant'] : bandOf(max, P.level, P.away).map((t) => (t === 'skelly' ? s.minion : t)), mine = [];
  for (const q of G.minions) if (q.own === P && q.horde) { const at = come.indexOf(q.type); if (at < 0) { q.life = 0; q.boom = 0; } else { come.splice(at, 1); mine.push(q); } } // whoever is no longer wanted lies down again
  const want = come.length, hpOf = (t) => P.maxHp * (one ? 0.45 * all * 0.75 : MINIONS[t].hp) * m * (0.55 + 0.45 * k) * (s.hpMul || 1) * (1 + pv('minion')), dmgOf = (t) => P.dmg * s.mult * k * m * (1 + pv('minion')) * (one ? 0.85 * all ** 0.85 : MINIONS[t].dmg || 1);
  for (const q of mine) { const r = q.hp / q.maxHp, f = 1 + (q.fat || 0) * FAT; q.maxHp = hpOf(q.type) * f; q.hp = q.maxHp * Math.min(1, r + 0.5); q.dmg = dmgOf(q.type) * f; q.boom = s.boom; q.guard = s.guard; q.rage = 4; }
  const e = aim.e || G.enemies.find((o) => !o.dead && !o.def.prop && Math.hypot(o.x - aim.x, o.y - aim.y) < 1.2 + o.r) || nearestEnemy(9), foe = e && !e.def.prop ? e : null;
  P.order = { e: foe, x: foe ? foe.x : aim.x, y: foe ? foe.y : aim.y, t: foe ? 6 : 2.5 };
  if (foe || !want) fxp({ k: 'ring', x: P.order.x, y: P.order.y, r: 1.3, color: '#7af0c0', dur: 0.6 });
  if (!want) { P.res = Math.min(P.maxRes, P.res + s.cost * 0.7); sfx('order'); rumble(0.3); shake(0.12); if (G.settings.shake) G.waves.push({ x: P.x, y: P.y, t: 0, pow: 0.35, r: 4, sp: 12 }); return; }
  const dead = G.corpses.filter((b) => b.rest && b.t < 15 && Math.hypot(b.x - P.x, b.y - P.y) < 7).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, want);
  shake(0.16 + want * 0.03); rumble(0.3 + want * 0.05); sfx('raise'); gust(P.x, P.y, 3, 0.35, { in: 1, color: '#7af0c0' });
  for (let n = 0; n < want; n++) {
    const type = come[n], md = MINIONS[type], hp = hpOf(type), b = dead[n], a = aim.a + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.62, d = 1.3 + (n % 3) * 0.45;
    let x = b ? b.x : P.x + Math.cos(a) * d, y = b ? b.y : P.y + Math.sin(a) * d; if (!canStand(x, y, md.r) || stepsTo({ x, y }, P.x, P.y) < 0) { x = P.x; y = P.y; }
    G.minions.push({ own: P, horde: 1, sid: s.id, guard: s.guard, boom: s.boom, type, def: md, x, y, r: md.r, hp, maxHp: hp, dmg: dmgOf(type), life: 1e9, cd: 0.1 + rnd() * 0.3, t: rnd() * 9, flash: 0, face: P.face, atk: 0, rise: 0.5 + n * 0.05, dur: 0.5, seed: rnd(), rage: 4 });
    G.sched.push({ own: P, t: n * 0.05, fn: () => { debris(x, y, 4, 0.55, b ? '#d8cfb8' : undefined); dust(x, y, 0.5, 4); mark('crack', x, y, 0.4, 3.5, { lines: crackLines(x, y, 0.42, walk), glow: '#7af0c0' }); flash(x, y, 90, '#7af0c0', 0.35); sfx('thud'); } });
  }
  G.corpses = G.corpses.filter((b) => !dead.includes(b)); const v = VOICE[come[Math.floor(Math.random() * want)]]; if (v) G.sched.push({ own: P, t: 0.45, fn: () => sfx(v + 'see') });
}
/** What one corpse adds to somebody who eats them, and how many fit in. */
const FAT = 0.06, FULL = 5, VOICE = { bhound: 'v.hound.', lampghost: 'v.ghost.', feaster: 'v.ghoul.', gcrow: 'v.gcrow.' };
function feast(m, dt) {
  m.full = (m.full || 0) - dt; if (m.full > 0) return null; const poor = m.hp < m.maxHp * 0.7; if (m.tgt ? !poor : m.fat >= FULL && m.hp > m.maxHp * 0.95) return null;
  let best = null, bd = m.tgt ? 1.2 : 5; for (const b of G.corpses) { if (!b.rest) continue; const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < bd) { bd = d; best = b; } } if (!best) return null; if (bd > 0.8) return best;
  G.corpses.splice(G.corpses.indexOf(best), 1); m.full = m.tgt ? 4 : 2.5; m.atk = 1; m.ha = Math.atan2(best.y - m.y, best.x - m.x); gore({ x: best.x, y: best.y, def: { shape: 'x' } }, 6); sfx('v.mimic.atk');
  if ((m.fat || 0) < FULL) { const f = (1 + ((m.fat || 0) + 1) * FAT) / (1 + (m.fat || 0) * FAT); m.fat = (m.fat || 0) + 1; m.maxHp *= f; m.dmg *= f; m.sc = 1 + m.fat * 0.07; } m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.35); return null;
}
/** The hound's leap: over everybody's heads and onto the one it wants. */
function leapOn(m, e, a, d) {
  let q = d - e.r - 0.2; while (q > 1 && !canStand(m.x + Math.cos(a) * q, m.y + Math.sin(a) * q, m.r)) q -= 0.25; if (q <= 1) return false;
  m.lt = 3.5; m.lp = { x0: m.x, y0: m.y, x1: m.x + Math.cos(a) * q, y1: m.y + Math.sin(a) * q, t: 0, d: 0.2 + q * 0.03, e, a }; faceTo(m, e.x - m.x, e.y - m.y); dust(m.x, m.y, 0.4, 3); if (maybe(0.4)) sfx('v.hound.atk'); return true;
}
function leaping(m, dt) {
  const l = m.lp, e = l.e; if (l.x != null && Math.hypot(m.x - l.x, m.y - l.y) > 1) { m.lp = null; return; } l.t += dt; const q = Math.min(1, l.t / l.d); m.x = l.x0 + (l.x1 - l.x0) * q; m.y = l.y0 + (l.y1 - l.y0) * q; l.x = m.x; l.y = m.y; m.mv = 1; if (q < 1) return;
  m.lp = null; m.cd = m.def.rate; m.atk = 1; m.ha = l.a; dust(m.x, m.y, 0.45, 5); if (!e.dead && dist(e, m) < e.r + 1.3) { hitEnemy(e, m.dmg * (e.boss ? 1 : 1.5), { dot: true, fx: m.x, fy: m.y }); e.sq = 1; if (!e.boss) { e.stag = Math.max(e.stag || 0, e.elite ? 0.3 : 0.7); e.kx += Math.cos(l.a) * 4; e.ky += Math.sin(l.a) * 4; } sfx('thud'); }
}
/** A quick roll out of harm's way. Nothing can hurt you while it lasts. */
export function dodge() {
  if (!P || P.dead || G.paused || !G.floor || P.dash || P.leap || P.held > 0 || P.dodgeCd > 0) return;
  let dx = P.dirx, dy = P.diry;
  if (P.net) { dx = P.net.dx; dy = P.net.dy; } else if (!autoAim() && !(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight)) { const [wx, wy] = toWorld(mouse.x, mouse.y), d = Math.hypot(wx - P.x, wy - P.y) || 1; dx = (wx - P.x) / d; dy = (wy - P.y) / d; }
  if (net.guest) { P.dash = { dx, dy, left: curForm() === 'fox' ? 4 : 3.2, len: 3.2, roll: 1 }; P.dodgeCd = 1.5; faceTo(P, dx, dy); dust(P.x, P.y, 0.5, 5); sfx('swing'); net.roll(); return net.ask('dodge', dx, dy); }
  if (P === lead) learn('dodge');
  const bear = curForm() === 'panda'; // half a ton of panda does not dodge, it rolls over people
  const ox = P.x, oy = P.y; P.dash = { dx, dy, left: curForm() === 'fox' ? 4 : 3.2, dmg: bear ? P.dmg * 1.4 * (1 + B('dmg')) : 0, knock: 1.6, hit: new Set(), inv: true, roll: 1 }; dust(P.x, P.y, bear ? 1 : 0.5, bear ? 9 : 5); if (bear) impact(P.x, P.y, 0.3); P.dodgeCd = B('ball') ? 0.12 : 1.5 * (1 - pv('dodge')); faceTo(P, dx, dy); sfx('swing'); relic.dodge(ox, oy);
}
export function usePotion() {
  if (!P || P.dead || G.paused) return;
  if (P.potions <= 0 || P.potCd > 0 || P.hp >= P.maxHp) { sfx('no'); return; }
  if (net.guest) { P.potCd = 4; return net.ask('potion'); }
  if (P === lead) learn('pot'); if (!G.map.yard) P.potions--; P.potCd = 4; const cup = SL.has(lead?.slips, 'dry') ? 0.25 : 0.5; heal(P.maxHp * cup); sfx('potion'); burst(P.x, P.y, '#e0354a', 10, false); text(P.x, P.y, '+' + Math.round(P.maxHp * cup), '#7ee58a'); flash(P.x, P.y, 120, '#ff4a5a', 0.3); relic.potion();
}

// ------------------------------------------------------------------ update
function updatePlayer(dt) {
  const c = CLASSES[P.cls];
  for (const b of P.buffs) b.t -= dt;
  for (const b of P.buffs) if (b.t <= 0 && b.burst && !P.dead) { // everything the shield has swallowed comes back out
    const k = Math.min(1, (b.got || 0) / (P.maxHp * 0.5)); fxp({ k: 'gale', x: P.x, y: P.y, a: Math.atan2(P.diry, P.dirx), arc: TAU, r: b.burst.radius + 1, s: rnd() * 90, dur: 0.32, color: '#ffe9a8' });
    novaAt(P.x, P.y, b.burst.radius, P.dmg * (b.burst.mult + k * 2.5), { knock: 1.2 + k, stun: 0.5, color: '#ffe9a8', big: 1, weight: 0.6 + k * 0.7 });
  }
  if (P.order) { P.order.t -= dt; if (P.order.e) { P.order.x = P.order.e.x; P.order.y = P.order.e.y; } if (P.order.t <= 0 || (P.order.e && P.order.e.dead)) P.order = null; }
  if (P.held > 0) P.held -= dt; if (P.zT > 0) P.zT -= dt; if (P.soak && ((P.soak.t -= dt) <= 0 || P.soak.e.dead)) P.soak = null;
  if (P.slamT > 0) P.slamT -= dt; if (P.whirl) { P.whirl.t -= dt; if (P.whirl.t <= 0) P.whirl = null; }
  if (P.buffs.some((b) => b.t <= 0)) { if (P.buffs.some((b) => b.t <= 0 && b.form)) burst(P.x, P.y, '#ffffff', 10, false); P.buffs = P.buffs.filter((b) => b.t > 0); }
  P.crit = P.s.crit + B('crit'); relic.tick(dt);
  P.res = Math.min(P.maxRes, P.res + 9 * dt);
  if (!P.dead) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * (0.008 + B('regen') / 100) * dt);
  if (P.burnT > 0 || P.poisT > 0) { P.dotT = (P.dotT || 0) - dt; if (P.dotT <= 0) { P.dotT = 0.5; const d = Math.round(((P.burnT > 0 ? P.burnD : 0) + (P.poisT > 0 ? P.poisD : 0)) * 0.5 + 0.5); if (!P.dead && d > 0) { P.hp = Math.max(1, P.hp - d); text(P.x, P.y, '-' + d, P.burnT > 0 ? EL.burn : EL.poison); } } }
  if (P.burnT > 0) P.burnT -= dt; if (P.poisT > 0) P.poisT -= dt; if (P.chillT > 0) P.chillT -= dt; if (P.dodgeCd > 0) P.dodgeCd -= dt;
  for (let i = 0; i < 4; i++) P.cds[i] = Math.max(0, P.cds[i] - dt * (1 + B('rush')));
  P.basicCd -= dt; P.potCd -= dt; P.hurtT -= dt; if (P.lvlT > 0) P.lvlT -= dt; P.atk = Math.max(0, P.atk - dt * 5);
  P.moving = false;
  if (P.dead) return updateDown(dt);
  glowFx(dt);
  if (P.rec) { P.rec.t -= dt; moveEnt(P, (P.rec.x * dt) / 0.12, (P.rec.y * dt) / 0.12, P.r); if (P.rec.t <= 0) P.rec = null; }
  if (P.held > 0) return;
  if (P.leap) {
    const l = P.leap, q = Math.min(dt, l.dur - l.t); l.t += dt; P.x += (l.dx * q) / l.dur; P.y += (l.dy * q) / l.dur; P.moving = true;
    if (l.t >= l.dur) { P.leap = null; if (!canStand(P.x, P.y, P.r)) freeBody(P); l.land(); }
    return;
  }
  if (P.dash) {
    const d = P.dash, step = Math.min(d.left, 15 * dt);
    const ok = moveEnt(P, d.dx * step, d.dy * step, P.r);
    d.im = (d.im || 0) - dt; if (d.im <= 0) { d.im = 0.045; if (!d.roll) image(P, curForm(), 0.2); fxp({ k: 'dust', x: P.x, y: P.y, vx: -d.dx, vy: -d.dy, size: 9, dur: 0.45, color: dustCol() }); if (d.flame) G.zones.push({ own: P, x: P.x, y: P.y, r: 0.8, t: 0, dur: 3.2, tick: 0.1, dmg: d.flame, vis: 'flames', el: 'burn' }); if (d.plow) { crack(P.x, P.y, 0.55, { dir: Math.atan2(d.dy, d.dx) }); debris(P.x, P.y, 2, 0.6); shake(0.06); } }
    if (d.plow) { // whoever is caught stays on the shield until something stops it
      for (const e of d.hit) if (!e.dead && !e.boss && e.ai !== 'none') { e.kx = e.ky = 0; e.stunT = Math.max(e.stunT, 0.3); moveEnt(e, P.x + d.dx * 0.75 - e.x, P.y + d.dy * 0.75 - e.y, bodyR(e)); }
      if (!ok || d.left - step <= 0) { const n = [...d.hit].filter((e) => !e.dead), a = Math.atan2(d.dy, d.dx); impact(P.x + d.dx * 0.5, P.y + d.dy * 0.5, ok ? 0.55 : 0.95); kick(a, 1); fxp({ k: 'gale', x: P.x, y: P.y, a, arc: 1, r: 2.6, s: rnd() * 90, dur: 0.26, color: '#ffe9c0' }); if (d.hurl) { for (const e of n) { hitEnemy(e, d.dmg * d.hurl, { knock: 0, stun: 0.3 }); if (!e.dead && !e.boss) { const b = a + (rnd() - 0.5) * 0.7; e.kx = Math.cos(b) * 17; e.ky = Math.sin(b) * 17; e.stag = 0.7; e.slam = d.dmg * 1.6; } } sfx('gust'); } else for (const e of n) hitEnemy(e, d.dmg * (ok ? 0.4 : 1), { knock: ok ? 2 : 0.3, stun: ok ? 0.4 : 1.4, dot: false }); }
    }
    d.left -= step; P.moving = true; if (d.track) { d.track.x = P.x; d.track.y = P.y; }
    if (d.dmg > 0) for (const e of G.enemies) if (!e.dead && !d.hit.has(e) && dist(e, P) < 1 + e.r) { d.hit.add(e); hitEnemy(e, d.dmg, { knock: d.knock, stun: d.stun, el: d.el }); if (d.pick && !e.def.prop) { dropGold(e.x, e.y, 0.5); P.res = Math.min(P.maxRes, P.res + 9); sfx('gold'); } if (e.dead && d.reset >= 0) P.cds[d.reset] = 0; }
    if (d.left <= 0 || !ok) { if (d.pounce) d.pounce(); if (d.air) impact(P.x, P.y, 0.4); if (d.endNova) novaAt(P.x, P.y, d.endNova.radius, d.endNova.dmg, { ...d.endNova, big: 1 }); P.dash = null;
      if (d.twice) { sfx('swing'); P.dash = { ...d, dx: -d.dx, dy: -d.dy, left: d.len - Math.max(0, d.left), twice: 0, im: 0, hit: new Set() }; faceAim(Math.atan2(-d.dy, -d.dx)); }
      else if (d.hop > 0 && d.hit.size) { const last = [...d.hit].pop(), e = pw.foes(P.x, P.y, 5.5).find((q) => q !== last && dist(q, P) > 0.8 && los(P.x, P.y, q.x, q.y)); if (e) { const a = Math.atan2(e.y - P.y, e.x - P.x), l = dist(e, P) + 0.3; sfx('swing'); faceAim(a); P.dash = { ...d, dx: Math.cos(a), dy: Math.sin(a), left: l, len: l, hop: d.hop - 1, im: 0, hit: new Set([last]) }; } }
    }
    return;
  }
  if (P.net) { const aim = net.walk(P, dt, speedOf()); if (aim && G.floor) basicAttack(aim); return; }
  control(dt);
}
const speedOf = () => CLASSES[P.cls].speed * (1 + P.s.move / 100) * Math.max(0, 1 + B('speed')) * (P.chillT > 0 ? 0.65 : 1);
/** Moves the hero of this screen as the keys, the mouse, the stick or the thumb say. */
function control(dt) {
  if (net.on && ui.blocking()) { P.moveTo = null; return; } // the world does not wait while somebody reads
  const c = CLASSES[P.cls]; let mx = 0, my = 0;
  const kb = P === kbHero(), k = kb ? keys : NOKEYS, pad = P.pad;
  if (k.KeyW || k.ArrowUp) my -= 1;
  if (k.KeyS || k.ArrowDown) my += 1;
  if (k.KeyA || k.ArrowLeft) mx -= 1;
  if (k.KeyD || k.ArrowRight) mx += 1;
  // keyboard diagonals follow the corridors; the stick follows the thumb exactly
  let jx = 0, jy = 0;
  if (P === mine() && joy.on && Math.hypot(joy.x, joy.y) > 0.18) { jx = joy.x; jy = joy.y; }
  else if (pad && Math.hypot(pad.x, pad.y) > 0.2) { jx = pad.x; jy = pad.y; }
  if (P.moveTo && (jx || jy || mx || my || (kb && (mouse.r || keys.KeyF)) || (P === mine() && input.atk) || (pad && pad.atk))) P.moveTo = null;
  const speed = speedOf();
  let wx = 0, wy = 0, attack = false, aim = null;
  if (jx || jy) { wx = jx + 2 * jy; wy = 2 * jy - jx; mx = 1; }
  else if (mx || my) { wx = mx + my; wy = my - mx; }
  if (kb && !autoAim()) {
    const [cx, cy] = toWorld(mouse.x, mouse.y);
    if (mouse.r || keys.KeyF) { attack = true; aim = getAim(); }
    else if (mouse.l) {
      let hov = null, hd = 1;
      for (const e of G.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - cx, e.y - cy) - e.r; if (d < hd) { hd = d; hov = e; } }
      const b = curForm() ? c.forms[curForm()].basic : c.basic;
      if (hov || keys.ShiftLeft || keys.ShiftRight) {
        const tx = hov ? hov.x : cx, ty = hov ? hov.y : cy;
        aim = { a: Math.atan2(ty - P.y, tx - P.x), x: tx, y: ty };
        const reach = (b.type === 'melee' ? b.range : b.range * 0.9) + (hov ? hov.r : 0) - 0.25;
        if (hov && dist(hov, P) > reach && !(mx || my)) { wx = tx - P.x; wy = ty - P.y; } else attack = true;
      } else if (!(mx || my) && Math.hypot(cx - P.x, cy - P.y) > 0.35) { wx = cx - P.x; wy = cy - P.y; }
    }
  } else if ((P === mine() && input.atk) || (pad && pad.atk) || k.KeyF) { attack = true; aim = getAim(); }
  if (P.moveTo && !mouse.l && !wx && !wy) { const hit = follow(speed, dt); if (hit) { attack = true; aim = hit; } }
  if (wx || wy) {
    const d = Math.hypot(wx, wy);
    if (!canStand(P.x, P.y, P.r)) freeBody(P); // whatever threw the hero into a wall: the next step leads out of it
    const slowAtk = attack ? 0.55 : 1; if (P === lead) stroll(speed * dt);
    const step = speed * slowAtk * dt; if (!moveEnt(P, (wx / d) * step, (wy / d) * step, P.r)) roundTree(P, (wx / d) * step, (wy / d) * step, P.r);
    P.moving = true; P.dirx = wx / d; P.diry = wy / d; if (!attack) faceTo(P, wx, wy);
    const f = curForm(); P.stepT = (P.stepT || 0) - dt;
    if (f && P.stepT <= 0) { if (f === 'panda') { P.stepT = 0.4; if (G.settings.shake) G.waves.push({ x: P.x, y: P.y, t: 0, pow: 0.2, r: 2, sp: 10 }); shake(0.07); rumble(0.12); dust(P.x, P.y, 0.5, 4); sfx('thud'); } else { P.stepT = 0.08; image(P, 'fox', 0.18); if (rnd() < 0.4) fxp({ k: 'dust', x: P.x, y: P.y, vx: -P.dirx, vy: -P.diry, size: 7, dur: 0.4, color: dustCol() }); } }
  }
  if (attack && G.floor) { if (net.guest) strike(aim); else basicAttack(aim); }
}
let struck = null;
/** A guest's blow: the arm moves at once, the rest is up to the host. */
function strike(aim) {
  struck = { auto: autoAim() && !handAim(), x: aim.x, y: aim.y }; faceAim(aim.a); if (P.basicCd > 0) return;
  const c = CLASSES[P.cls], b = curForm() ? c.forms[curForm()].basic : c.basic; P.basicCd = b.rate / (1 + P.s.haste / 100 + B('haste')); P.atk = 1;
}
const reachOf = (e) => { const c = CLASSES[P.cls], b = curForm() ? c.forms[curForm()].basic : c.basic; return (b.type === 'melee' ? b.range : b.range * 0.9) + e.r - 0.25; };
/** A click or a tap somewhere: walk there, and talk to, use or hit whatever was clicked. */
function order(mx, my) {
  if (G.mode !== 'play' || ui.blocking() || P.dead) return;
  const [cx, cy] = toWorld(mx, my), calm = !G.enemies.some((e) => e.awake && !e.dead && !e.def.prop && dist(e, P) < 8);
  if (G.touch && !calm) return; // in a fight a tap is a thumb looking for its place
  let foe = null, fd = 1; if (!G.touch) for (const e of G.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - cx, e.y - cy) - e.r; if (d < fd) { fd = d; foe = e; } }
  if (foe) { if (dist(foe, P) > reachOf(foe)) P.moveTo = { foe, x: foe.x, y: foe.y, left: 9 }; return; }
  let use = null, ud = 1e9;
  for (const p of G.props) { if (!USABLE(p)) continue; const [sx, sy] = S.iso(p.x, p.y), x = (mx - W / 2) / G.zoom + G.cam.x - sx, y = (my - H / 2 - 20) / G.zoom + G.cam.y - sy, wide = p.kind === 'npc' ? 22 : 34; if (Math.abs(x) < wide && y > -68 && y < 16 && Math.hypot(x, y + 24) < ud) { ud = Math.hypot(x, y + 24); use = p; } }
  const q = { x: use ? use.x : cx, y: use ? use.y : cy, r: 0.375 }; if (!canStand(q.x, q.y, bodyR(q))) freeBody(q);
  const steps = stepsTo(P, q.x, q.y); if (steps < 0 || (!use && dist(q, P) < 0.3)) return;
  P.moveTo = { use, x: q.x, y: q.y, left: 2 + (steps * 1.6) / CLASSES[P.cls].speed };
  if (!use) G.fx.push({ k: 'ring', x: q.x, y: q.y, r: 0.45, color: '#ffe9a0', t: 0, dur: 0.4 });
}
/** One step towards the place that was clicked. Returns an aim once a clicked enemy is within reach. */
function follow(speed, dt) {
  const o = P.moveTo, tx = o.foe ? o.foe.x : o.x, ty = o.foe ? o.foe.y : o.y, d = Math.hypot(tx - P.x, ty - P.y); o.left -= dt;
  if (o.left <= 0 || (o.foe && o.foe.dead) || (o.use && !USABLE(o.use))) { P.moveTo = null; return null; }
  if (o.foe && d <= reachOf(o.foe)) { P.moveTo = null; return { a: Math.atan2(ty - P.y, tx - P.x), x: tx, y: ty }; }
  if (o.use && dist(o.use, P) < 1.25) { P.moveTo = null; G.sched.push({ own: P, t: 0, fn: () => { if (P.dead) return; P.near = o.use; if (!fighting(P)) interact(); } }); return null; }
  if (d < 0.08) { P.moveTo = null; return null; }
  const x = P.x, y = P.y; nav(P, tx, ty, speed, dt);
  const wx = P.x - x, wy = P.y - y, l = Math.hypot(wx, wy); if (l > 1e-4) { P.moving = true; P.dirx = wx / l; P.diry = wy / l; faceTo(P, wx, wy); if (P === lead) stroll(l); }
  return null;
}
// ------------------------------------------------------------------ the first minutes: one short hint at a time, gone as soon as it was done once
const known = (id) => !lead.flags.teach || lead.flags['h_' + id];
export function learn(id) { if (!lead || net.guest || known(id) || (id === 'points' && !lead.points)) return; lead.flags['h_' + id] = 1; sfx('item'); }
let strolled = 0;
function stroll(l) { if (known('walk')) return; strolled += l; if (strolled > 1.6) { strolled = 0; learn('walk'); } }
/** What a new player should know right now, or null: [id, device]. */
export function hint() {
  const h = lead; if (!h || net.guest || !h.flags.teach || h.dead) return null;
  const dev = G.touch ? 'touch' : h.aim === 'pad' || (mate && mateDev === 'kb') ? 'pad' : 'kb';
  const say = (id) => [id, dev];
  if (!G.floor) { if (!known('walk')) return say('walk'); if (!h.flags.oma0) return say('talk'); return h.maxFloor ? null : say('gate'); }
  let foes = 0; for (const e of G.enemies) if (e.awake && !e.dead && !e.def.prop && dist(e, h) < 7) foes++;
  if (h.kills > 0) learn('atk');
  if (!known('pot') && h.hp < h.maxHp * 0.5 && h.potions > 0) return say('pot');
  if (foes) { if (!known('atk')) return say('atk'); if (!known('skill') && h.ranks[0]) return say('skill'); if (!known('dodge') && h.kills > 2) return say('dodge'); return null; }
  return !known('points') && h.points > 0 ? say('points') : null;
}
/** The thing in the village the story is waiting for. */
export function goalProp() {
  if (G.floor) return null; const st = Math.min(lead.acts, 5);
  if (!lead.flags['oma' + st]) return G.props.find((p) => p.id === 'oma') || G.props.find((p) => p.kind === 'cart') || null;
  return G.props.find((p) => p.goal) || null;
}
/** Followers stand up again after a while; they are too stubborn for anything else. */
function spawnCompany() {
  if (P !== lead) return as(lead, spawnCompany);
  G.minions = G.minions.filter((m) => !m.ally);
  (P.comp || []).forEach((id, i) => {
    const f = FOLLOWERS[id], hp = P.maxHp * f.hp, a = (i / 3) * TAU + 2;
    let x = P.x + Math.cos(a) * 1.1, y = P.y + Math.sin(a) * 1.1; if (!canStand(x, y, 0.25)) { x = P.x; y = P.y; }
    G.minions.push({ own: P, ally: id, f, i, type: 'ally', def: { range: f.range, rate: f.rate, speed: f.speed, shot: f.shot, taunt: f.taunt }, x, y, r: 0.3, hp, maxHp: hp, dmg: P.dmg * f.dmg, life: 1e9, cd: 0, t: rnd() * 9, flash: 0, face: 1, atk: 0, healT: 4, sayT: 0, say: '' });
  });
  G.banterT = 14 + rnd() * 20;
}
function banter(boss) {
  const up = G.minions.filter((m) => m.ally && !(m.downT > 0)); if (!up.length || (!boss && G.minions.some((m) => m.sayT > 0))) return;
  const open = G.map.wild || !G.floor, duo = !boss && rnd() < 0.45 && TALES.DUOS.filter((d) => !(open && d.under) && up.some((m) => m.ally === d.a) && up.some((m) => m.ally === d.b));
  if (duo && duo.length) {
    const d = duo[Math.floor(rnd() * duo.length)], say = (id, o) => { const m = G.minions.find((x) => x.ally === id && !(x.downT > 0)); if (m) { m.say = L(o); m.sayT = 3.4; } };
    say(d.a, d.say); G.sched.push({ own: P, t: 2.6, fn: () => say(d.b, d.reply) }); G.banterT = 34 + rnd() * 40; return;
  }
  const m = up[Math.floor(rnd() * up.length)];
  const lines = m.f.lines.filter((x) => !(open && m.f.under && m.f.under.includes(m.f.lines.indexOf(x))));
  m.say = L(boss ? m.f.boss : lines[Math.floor(rnd() * lines.length)]); m.sayT = 3.6; G.banterT = 30 + rnd() * 40;
}
export function hire(id) {
  const f = FOLLOWERS[id]; if (!f || !canHire(id)) return sfx('no');
  if (!P.owned.includes(id)) { if (P.gold < f.cost) { sfx('no'); return ui.toast(tr('nogold')); } P.gold -= f.cost; P.owned.push(id); }
  if (P.comp.includes(id)) P.comp = P.comp.filter((x) => x !== id);
  else if (P.comp.length >= MAX_COMPANY) { sfx('no'); return ui.toast(tr('comp_full')); }
  else P.comp.push(id);
  sfx('item'); spawnCompany(); save();
}
export const canHire = (id) => { const f = FOLLOWERS[id]; return (f.need == null || P.acts >= f.need) && (!f.quest || P.qd.includes(f.quest)); };

// ------------------------------------------------------------------ side quests
const mobName = (m) => ENEMIES[m].name;
export const qdef = (id) => questDef(id, mobName);
/** What hangs on the board of this village: open jobs, running ones, and always one bounty. */
export function boardList() {
  if (!P.bid) { const a = Math.min(P.acts, 4), mobs = ACTS[a].mobs; P.bid = 'b:' + mobs[Math.floor(rnd() * mobs.length)] + ':' + (15 + 5 * Math.floor(rnd() * 4)) + ':' + a; }
  const here = P.town || 0, open = QUESTS.filter((x) => x.town === here && P.acts >= x.act && P.q[x.id] == null && !P.qd.includes(x.id)).map((x) => x.id);
  return { active: Object.keys(P.q), open: P.q[P.bid] == null ? [...open, P.bid] : open };
}
export function qTake(id) { if (P.q[id] != null || !qdef(id)) return; P.q[id] = 0; countRescued(); sfx('item'); if (id === 'hens') spawnHens(); save(); }
/** Whoever is already home counts, no matter when the quest was accepted. */
function countRescued() { for (const id in P.q) { const d = qdef(id); if (d && d.ev === 'rescue') P.q[id] = Math.max(P.q[id], rescueOf(d).filter((i) => P.saved.includes(i)).length); } }
function qEvent(ev, of) {
  for (const id in P.q) {
    const d = qdef(id); if (!d || d.ev !== ev || P.q[id] >= d.n || (d.of != null && d.of !== of) || (ev === 'rescue' && !rescueOf(d).includes(of))) continue;
    P.q[id]++; const n = P.q[id];
    if (n >= d.n) { tell('✅ ' + L(d.title) + ' – ' + tr('q_ready')); sfx('skill'); } else if (d.n <= 6 || n % 5 === 0) tell(d.icon + ' ' + L(d.title) + ' ' + n + ' / ' + d.n);
  }
}
export function qClaim(id) {
  const d = qdef(id); if (!d || !(P.q[id] >= d.n)) return;
  delete P.q[id]; const r = d.rew;
  if (id === P.bid) { P.bid = null; P.bounties++; } else P.qd.push(id);
  earn(r.gold); for (const h of heroes()) { if (r.point && !h.guest) h.points += r.point; if (r.potions) h.potions = Math.max(h.potions, r.potions); }
  if (r.item) for (const h of heroes()) as(h, () => { const it = rollItem(rnd, Math.round(tierOf(Math.max(1, P.maxFloor))), P.cls, { minRar: r.item, luck: 0.5 }); P.inv.push(it); ui.loot(it, mate ? (h === mate ? 2 : 1) : 0); });
  gainXp(20 * xpScale(Math.max(1, P.maxFloor)) * 3); sfx('win'); ui.dirty = true; save();
  return d;
}
function spawnHens() { if (G.floor || P.town || P.q.hens == null) return; for (let i = P.q.hens; i < 5; i++) { let x, y, k = 0; do { x = 3 + rnd() * 18; y = 5 + rnd() * 12; } while (!canStand(x, y, 0.4) && k++ < 50); G.props.push({ kind: 'hen', x, y, face: 1, t: rnd() * 3, a: rnd() * TAU }); } }
function updateHen(p, d, dt) {
  p.t -= dt; let a = p.a, sp = 0;
  if (d < 2.8) { a = Math.atan2(p.y - P.y, p.x - P.x) + Math.sin(G.t * 5 + p.a) * 0.7; sp = 3.0; } else if (p.t < 0) { p.t = 1 + rnd() * 2; p.a = rnd() * TAU; } else if (p.t < 0.8) sp = 1.1;
  p.run = sp > 0; if (sp) { const ox = p.x, oy = p.y; moveEnt(p, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, 0.25); if (Math.abs(p.x - ox) > 0.001 || Math.abs(p.y - oy) > 0.001) faceTo(p, p.x - ox, p.y - oy); }
  if (d < 0.75) { p.gone = true; sfx('item'); burst(p.x, p.y, '#efe6d6', 14, false); text(p.x, p.y, tr('cluck'), '#ffffff'); qEvent('hen'); save(); }
}
function openCage(p) {
  const cb = playedBy((ok) => {
    if (ok) {
      p.open = true; const i = p.v; if (!P.saved.includes(i)) P.saved.push(i);
      flash(p.x, p.y, 240, '#ffe9a0', 0.6); burst(p.x, p.y, '#ffe9a0', 16); gainXp(40 * xpScale(G.floor)); dropGold(p.x, p.y, 8); save();
      ui.dialog([{ who: 'v' + i, ...PEOPLE[i].free }], () => { qEvent('rescue', i); tell('🏠 ' + tr('saved_n', { n: P.saved.length, m: PEOPLE.length })); });
    } else if (ok === false) { ui.toast('📎 ' + tr('lock_noise')); ambush(p, 3); }
  }); if (!net.mini('lock', [actOfFloor(G.floor)], cb)) lockGame(actOfFloor(G.floor), cb);
}
function ambush(p, n, tag) {
  const mobs = ACTS[actOfFloor(G.floor)].mobs;
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) {
    const a = rnd() * TAU, r = 2.4 + rnd() * 2.2, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!canStand(x, y, 0.35) || dist({ x, y }, P) < 1.2) continue;
    const e = mkEnemy(mobs[Math.floor(rnd() * Math.min(mobs.length, 4))], x, y, tag === 3 && i === 0); e.awake = true; e.stunT = 0.5; e.wag = tag ? 1 : 0; G.enemies.push(e); burst(x, y, '#b78cff', 5, false); break;
  }
  sfx('boss');
}
function updateWagon(p) {
  if (!p.wave || p.done || G.enemies.some((e) => e.wag && !e.dead)) return;
  if (p.wave < 3) { p.wave++; announce(tr('wave', { n: p.wave }), ''); ambush(p, 4 + p.wave, p.wave); return; }
  p.done = true; sfx('win'); flash(p.x, p.y, 260, '#ffd84d', 0.6); dropItem(p.x + 0.7, p.y + 0.7, { minRar: 1, luck: 0.6, each: 1 }); for (let i = 0; i < 6; i++) dropGold(p.x, p.y, 2.5); drop('potion', p.x + 0.5, p.y);
  tell('🛒 ' + tr('wagon_done')); qEvent('wagon'); save();
}
function goFishing(p) {
  const cb = playedBy((ok) => {
    if (ok == null) return;
    if (!ok) return ui.toast('🎣 ' + tr('fish_lost'));
    const k = rnd();
    if (k < 0.68) { heal(P.maxHp * 0.1); P.gold += 5 + 3 * P.acts; ui.toast('🐟 ' + tr('fish' + Math.floor(rnd() * 5))); qEvent('fish'); }
    else if (k < 0.82) ui.toast('🥾 ' + tr('boot' + Math.floor(rnd() * 3)));
    else if (k < 0.93) { P.potions = Math.min(5, P.potions + 1); ui.toast('🧪 ' + tr('fish_potion')); }
    else { const it = rollItem(rnd, Math.round(tierOf(Math.max(1, P.maxFloor))), P.cls, { minRar: 1, luck: 0.5 }); if (P.inv.length < INV_MAX) { P.inv.push(it); ui.loot(it); } ui.toast('✨ ' + tr('fish_item')); }
    ui.dirty = true; save();
  }); if (!net.mini('fish', [], cb)) fishGame(cb);
}
function playPig() {
  const stake = 20 + 20 * P.acts; if (P.gold < stake) { sfx('no'); return ui.toast(tr('nogold')); }
  const cb = playedBy((won) => { if (won == null) return; if (won) { P.gold += stake; sfx('win'); ui.toast('🎲 ' + tr('pig_won', { n: stake })); qEvent('pig'); } else { P.gold -= stake; sfx('no'); ui.toast('🎲 ' + tr('pig_lost', { n: stake })); } save(); }); if (!net.mini('pig', [], cb)) pigGame(cb);
}
/** Whom it follows. When its master is down it goes with whoever still stands. */
function masterOf(m) { if (!crew.length) return lead; const h = whose(m.own); return h.dead ? helper(h) || (mate ? lead : h) : h; }
function updateMinion(m, dt) {
  if (m.ally) {
    m.sayT -= dt;
    if (m.downT > 0) { m.downT -= dt; if (m.downT <= 0) { m.hp = m.maxHp * 0.6; ring(m.x, m.y, 1, '#7ee58a'); } if (dist(m, P) > 11) { m.x = P.x; m.y = P.y; } return; }
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.02 * dt);
    if (m.f.heals) { m.healT -= dt; if (m.healT <= 0 && P.hp < P.maxHp * 0.65 && !P.dead) { m.healT = 7; heal(P.maxHp * 0.12); ring(P.x, P.y, 1.2, '#7ee58a', 0.5); text(P.x, P.y, '+' + Math.round(P.maxHp * 0.12), '#7ee58a'); } }
    m.mv = Math.hypot(m.x - (m.px ?? m.x), m.y - (m.py ?? m.y)) > 0.004; m.px = m.x; m.py = m.y;
  }
  if (m.aura) { m.at = (m.at || 0) - dt; if (m.at <= 0) { m.at = 1; ring(m.x, m.y, 2.4, EL[m.aura], 0.5); for (const e of G.enemies) if (!e.dead && dist(e, m) < 2.4 + e.r) applyEl(e, m.aura, P.dmg); } }
  m.t += dt; if (m.rise > 0) { m.rise -= dt; return; } // still climbing out of the ground
  if (m.def.still) { m.life -= dt; m.flash = Math.max(0, m.flash - dt * 5); if (m.fuse) { m.tk = (m.tk || 0) - dt; if (m.tk <= 0) { m.tk = 0.14 + 0.2 * Math.min(1, m.life / m.fuse); sfx('tick'); } } return; }
  if (m.rage > 0) { m.rage -= dt; m.cd -= dt * 0.6; }
  m.life -= dt; m.cd -= dt; m.flash = Math.max(0, m.flash - dt * 5); m.atk = Math.max(0, m.atk - dt * 4);
  if (dist(m, P) > 11 || (m.jam >= 4 && stepsTo(m, P.x, P.y) > 4)) { m.x = P.x; m.y = P.y; m.jam = 0; }
  freeBody(m);
  // never lose the hero over a fight: too far behind, they break off and catch up first
  const way = stepsTo(m, P.x, P.y); if (way > 10 || way < 0) m.back = 1; else if (way < 5) m.back = 0;
  if (!m.ally) return hunt(m, dt, way);
  let tgt = null, bd = 7.5; const F = fieldTo(m.x, m.y);
  for (const e of G.enemies) { if (m.back || e.dead || e.def.prop || !e.awake || friend(e)) continue; const d = dist(e, m); if (d >= bd) continue; const w = F[Math.floor(e.y) * G.map.w + Math.floor(e.x)]; if (w >= 0 && w <= 12) { bd = d; tgt = e; } }
  if (tgt) {
    if (bd > m.def.range + tgt.r - 0.3 || (bd > 1.5 && !los(m.x, m.y, tgt.x, tgt.y))) nav(m, tgt.x, tgt.y, m.def.speed, dt);
    else if (m.cd <= 0) { m.cd = m.def.rate; m.atk = 1; faceTo(m, tgt.x - m.x, tgt.y - m.y); if (m.def.shot) { const a = Math.atan2(tgt.y - m.y, tgt.x - m.x); G.shots.push({ own: P, x: m.x, y: m.y, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, r: 0.16, dmg: m.dmg, side: 'p', life: 0.75, pierce: 0, explode: m.ally ? m.f.explode || 0 : 0, color: m.ally ? m.f.color : '#f4f0e0', vis: m.ally ? m.f.shot : 'bone', el: m.ally ? m.f.el : undefined, elc: 0.35, hit: new Set() }); sfx('shoot'); } else { hitEnemy(tgt, m.dmg, { dot: true, fx: m.x, fy: m.y, knock: 0.2 }); if (m.ally && m.f.el && rnd() < 0.3) applyEl(tgt, m.f.el, m.dmg); } }
  } else if (dist(m, P) > (m.ally ? 1.5 + m.i * 0.6 : 2.2) || way > 5) nav(m, P.x, P.y, m.def.speed * (m.back ? 1.45 : 1.15), dt);
}
/** The summoned do not wait to be attacked: they spread out ahead of their master, go for whatever they see, share out the targets and drag them down together. */
function hunt(m, dt, way) {
  if (m.lp) return leaping(m, dt); if (m.lt > 0) m.lt -= dt;
  const own = P, sp = m.def.speed * (m.rage > 0 ? 1.3 : 1), ord = own.order;
  m.think = (m.think ?? rnd() * 0.25) - dt; if (m.tgt && (m.tgt.dead || !G.enemies.includes(m.tgt) || m.back)) m.tgt = null;
  if (m.think <= 0 || (!m.tgt && m.think < 0.1)) {
    m.think = 0.28 + rnd() * 0.1; let best = null, bs = 1e9; const F = fieldTo(m.x, m.y);
    if (!m.back) for (const e of G.enemies) {
      if (e.dead || e.def.prop || friend(e) || e.sleepT > 0) continue; const d = dist(e, m), told = ord && (ord.e === e || Math.hypot(e.x - ord.x, e.y - ord.y) < 2.2);
      if (d > (told ? 12 : 8.5) || (!told && !e.awake && (dist(e, own) > 8 || !los(m.x, m.y, e.x, e.y)))) continue;
      const w = F[Math.floor(e.y) * G.map.w + Math.floor(e.x)]; if (w < 0 || w > 16) continue;
      let on = 0; for (const o of G.minions) if (o !== m && o.tgt === e) on++;
      const back = m.def.leap && d < 7 ? (e.def.ai === 'shoot' || e.def.ai === 'cast' ? 4 : 0) + d * 0.6 : 0, s = d - back + on * (e.boss || e.elite ? 0.25 : m.def.peck ? 1.8 : 0.9) - (told ? 7 : 0) - (dist(e, own) < 2.2 ? 1.5 : 0) + (m.tgt === e ? -0.8 : 0); if (s < bs) { bs = s; best = e; }
    }
    m.tgt = best;
  }
  const e = m.tgt, meal = m.def.eats && !m.back ? feast(m, dt) : null;
  if (e) {
    const d = dist(e, m), a = Math.atan2(e.y - m.y, e.x - m.x);
    if (m.def.blink && d > 2 && d < 7 && !(m.bt > 0) && los(m.x, m.y, e.x, e.y)) { m.bt = 1.4; const x = e.x + Math.cos(a) * (e.r + 0.6), y = e.y + Math.sin(a) * (e.r + 0.6); dust(m.x, m.y, 0.5, 5, '#3a3c52', 0.5); fxp({ k: 'image', x: m.x, y: m.y, cls: 'ninja', face: m.face, dur: 0.3 }); if (canStand(x, y, m.r)) { m.x = x; m.y = y; m.cd = 0; } }
    if (m.bt > 0) m.bt -= dt;
    if (m.def.leap && !(m.lt > 0) && d > 2.2 + e.r && d < 5.5 && los(m.x, m.y, e.x, e.y) && leapOn(m, e, a, d)) return;
    if (d > m.def.range + e.r - 0.3 || (d > 1.5 && !los(m.x, m.y, e.x, e.y))) { nav(m, e.x, e.y, sp, dt); m.mv = 1; tread(m, dt); return; }
    m.mv = 0;
    if (m.cd <= 0) {
      m.cd = m.def.rate * (0.85 + rnd() * 0.3); m.atk = 1; m.ha = a; faceTo(m, e.x - m.x, e.y - m.y);
      if (m.def.wisp) { G.shots.push({ own, x: m.x, y: m.y, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, r: 0.2, dmg: m.dmg * (e.boss ? 0.65 : 1), side: 'p', life: 1.5, pierce: 0, explode: 0, seek: 4, color: '#7af0c0', el: 'curse', elc: 0.3, hit: new Set() }); sfx('shoot'); }
      else if (m.def.shot) { G.shots.push({ own, x: m.x, y: m.y, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, r: 0.16, dmg: m.dmg * (e.boss ? 0.65 : 1), side: 'p', life: 0.75, pierce: 0, explode: 0, color: '#f4f0e0', vis: 'bone', elc: 0.35, hit: new Set() }); sfx('shoot'); }
      else if (m.def.slam) G.sched.push({ own, t: 0.16, fn: () => { const x = m.x + Math.cos(a) * 1.1, y = m.y + Math.sin(a) * 1.1; impact(x, y, 0.55, { glow: '#7af0c0' }); for (const o of G.enemies) if (!o.dead && Math.hypot(o.x - x, o.y - y) < 1.5 + o.r) { hitEnemy(o, m.dmg * (o === e ? 1 : 0.6), { dot: true, fx: m.x, fy: m.y }); if (!o.boss && !o.def.prop) { const q = o.elite ? 3 : 7; o.kx += Math.cos(a) * q; o.ky += Math.sin(a) * q; o.stag = Math.max(o.stag || 0, 0.35); } } } });
      else { hitEnemy(e, m.dmg * (e.boss && m.horde ? 0.65 : 1), { dot: true, fx: m.x, fy: m.y }); e.sq = Math.max(e.sq || 0, 0.6); if (m.def.peck && rnd() < 0.4) e.weakT = Math.max(e.weakT || 0, e.boss ? 0.8 : 2); if (!e.boss) { e.slowT = Math.max(e.slowT, 0.5); e.kx += Math.cos(a) * 0.9; e.ky += Math.sin(a) * 0.9; } }
    }
    return;
  }
  // nothing to kill: told to go somewhere, or out in front of the master in a loose line that never quite stands still
  let gx, gy; const coin = m.def.fetch && !m.back ? booty(m) : null, sight = meal || coin;
  if (sight) { gx = sight.x; gy = sight.y; }
  else if (ord && !m.back) { gx = ord.x + Math.cos(m.seed * TAU) * 1.2; gy = ord.y + Math.sin(m.seed * TAU) * 1.2; }
  else {
    const mates = G.minions.filter((o) => o.own === own && !o.ally && !o.def.still), n = mates.length, i = mates.indexOf(m), row = Math.floor(i / 6), in_ = Math.min(6, n - row * 6), da = Math.atan2(own.diry, own.dirx) - (own.fa ?? 0);
    if (i === 0) own.fa = (own.fa ?? 0) + Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 1.6);
    const a = (own.fa ?? 0) + (in_ > 1 ? ((i % 6) / (in_ - 1) - 0.5) * 2.7 : 0) + Math.sin(m.t * 0.5 + m.seed * 9) * 0.25, r = 2.3 + row * 1 + Math.sin(m.t * 0.7 + m.seed * 20) * 0.5;
    gx = own.x + Math.cos(a) * r; gy = own.y + Math.sin(a) * r;
  }
  if (!sight && (!canStand(gx, gy, m.r) || !los(own.x, own.y, gx, gy))) { gx = own.x; gy = own.y; }
  const d = Math.hypot(gx - m.x, gy - m.y), near = sight ? 0.2 : gx === own.x ? 1.4 : m.mv ? 0.25 : 0.7;
  m.mv = d > near ? 1 : 0; if (m.mv) { nav(m, gx, gy, Math.min(sp * (m.back ? 1.5 : 1.15), Math.max(1.6, d * 3)), dt); tread(m, dt); }
}
/** Gold and potions a crow can see. It picks them up and carries them home. */
function booty(m) {
  const own = P; if (m.prey && m.prey.carry === m) { const p = m.prey; if (p.got || dist(m, own) < 1.2) { p.carry = null; m.prey = null; } else { p.x = m.x; p.y = m.y; p.z = 16; return own; } }
  let best = null, bd = 8; for (const p of G.pickups) { if (!p.down || p.got || p.carry || (p.own && p.own !== own) || !(p.kind === 'gold' || (p.kind === 'potion' && own.potions < POTION_MAX)) || dist(p, own) < 2.4) continue; const d = dist(p, m); if (d < bd && dist(p, own) < 10 && stepsTo(p, own.x, own.y) >= 0) { bd = d; best = p; } }
  if (best && bd < 0.5) { best.carry = m; m.prey = best; sfx('v.gcrow.atk'); return own; } return best;
}
/** Something that heavy is felt when it walks. */
function tread(m, dt) { if (!m.def.slam) return; m.st = (m.st || 0) - dt; if (m.st > 0) return; m.st = 0.5; if (G.settings.shake) G.waves.push({ x: m.x, y: m.y, t: 0, pow: 0.22, r: 2.2, sp: 10 }); dust(m.x, m.y, 0.5, 4); if (dist(m, P) < 6) { shake(0.05); sfx('thud'); } }
function updateShots(dt) {
  for (const s of G.shots) as(whose(s.own), () => {
    if (s.orbit) { // goes round and round whoever sent it
      const o = s.orbit; o.a += o.w * dt; o.r += o.grow * dt; const ox = s.x, oy = s.y; s.x = P.x + Math.cos(o.a) * o.r; s.y = P.y + Math.sin(o.a) * o.r; s.vx = (s.x - ox) / Math.max(dt, 1e-3); s.vy = (s.y - oy) / Math.max(dt, 1e-3); if (P.dead) s.life = 0;
    } else {
      if (s.seek) { let q = null, qd = 7.5; for (const e of G.enemies) { if (e.dead || e.def.prop || friend(e) || !e.awake || s.hit.has(e)) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < qd && los(s.x, s.y, e.x, e.y)) { qd = d; q = e; } }
        if (q) { const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx); let da = Math.atan2(q.y - s.y, q.x - s.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); const b = a + clamp(da, -s.seek * dt, s.seek * dt); s.vx = Math.cos(b) * sp; s.vy = Math.sin(b) * sp; }
        if (!walk(s.x + s.vx * dt * 2, s.y)) s.vx *= -1; if (!walk(s.x, s.y + s.vy * dt * 2)) s.vy *= -1; }
      if (s.back && !s.ret && (s.life < s.life0 / 2 || !walk(s.x + s.vx * dt, s.y + s.vy * dt))) { s.ret = 1; s.life = 1.6; s.hit.clear(); }
      if (s.ret) { const d = dist(s, P) || 1, sp = Math.hypot(s.vx, s.vy); s.vx = ((P.x - s.x) / d) * sp; s.vy = ((P.y - s.y) / d) * sp; if (d < 0.5) { s.life = 0; sfx('tick'); } }
      if (s.grow) { s.r += s.grow * dt; s.d0 = s.d0 || s.dmg; s.dmg += s.d0 * s.growD * dt; }
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    s.life -= dt; if (s.guard) sweep(s.x, s.y, s.r + 0.4);
    if (s.beast) { s.pt = (s.pt || 0) - dt; if (s.pt <= 0) { s.pt = 0.09; dust(s.x, s.y, 0.3, 1); if (s.r > 0.9) { wave(s.x, s.y, 0.25, 2.2); shake(0.06); crack(s.x, s.y, 0.5); } } }
    if (!s.orbit && !s.ret && !walk(s.x, s.y)) {
      if (s.bounce > 0) { // comes back off the wall
        s.bounce--; const ox = s.x - s.vx * dt, oy = s.y - s.vy * dt; if (!walk(s.x, oy)) s.vx *= -1; if (!walk(ox, s.y)) s.vy *= -1; s.x = ox; s.y = oy; s.life = Math.max(s.life, 0.45); s.hit.clear(); sfx('tick'); burst(ox, oy, '#fff2c0', 4, false);
      } else s.life = -1;
    }
    if (s.tear && s.life > 0) { // rips the floor open as it goes
      s.tt = (s.tt || 0) - dt; if (s.tt <= 0) { s.tt = 0.07; const a = Math.atan2(s.vy, s.vx); crack(s.x, s.y, 0.5, { dir: a }); debris(s.x, s.y, 2, 0.5); fxp({ k: 'dust', x: s.x, y: s.y, vx: rnd() - 0.5, vy: rnd() - 0.5, size: 9, dur: 0.5, color: dustCol() }); }
    }
    if (s.side === 'p') {
      for (const e of G.enemies) {
        if (e.dead || Math.hypot(e.x - s.x, e.y - s.y) > s.r + e.r || friend(e)) continue;
        if (s.hit.has(e)) { if (!s.re || G.t - s.ht.get(e) < s.re) continue; }
        s.hit.add(e); if (s.re) (s.ht || (s.ht = new Map())).set(e, G.t);
        if (s.explode) { s.life = -1; break; }
        hitEnemy(e, s.dmg, { knock: s.knock ?? 0.2, fx: s.x - s.vx, fy: s.y - s.vy, stun: s.stun, el: s.el && rnd() < (s.elc ?? 1) ? s.el : undefined });
        if (s.fx && !e.def.prop) pw.HIT[s.fx](e, s);
        if (s.pierce-- <= 0) { s.life = -2; break; }
      }
      if (s.life <= 0 && s.burst) { for (let q = 0; q < s.burst; q++) { const a = (q / s.burst) * TAU + rnd() * 0.5; playerShot(a, { x: s.x - s.vx * dt * 2, y: s.y - s.vy * dt * 2, speed: 6 + rnd() * 5, dmg: s.dmg * 0.42, life: 0.35 + rnd() * 0.35, vis: 'orb', color: ['#ff5a6e', '#ffd84d', '#6ec3ff', '#7ee58a', '#ff9ae0'][q % 5], size: 0.14, knock: 0.1, el: q % 3 ? undefined : 'burn', pierce: 1 }); } sfx('streak'); }
      if (s.life === -1 && s.explode) { novaAt(s.x - s.vx * dt, s.y - s.vy * dt, s.explode, s.dmg, { color: s.color, el: s.el, knock: 0.9 }); const bx = s.x - s.vx * dt, by = s.y - s.vy * dt; if (s.ground) { impact(bx, by, 0.5, { glow: s.color, soft: 1 }); debris(bx, by, 7, 0.9, '#3a2a22'); mark('scorch', bx, by, s.explode * 0.62, 12); G.zones.push({ own: P, x: bx, y: by, r: s.explode * 0.75, t: 0, dur: 2.4, tick: 0.3, dmg: s.dmg * 0.09, vis: 'flames', el: 'burn' }); } else shake(0.25); burst(s.x, s.y, s.color, 12); flash(s.x, s.y, 200, s.color, 0.35); }
      else if (s.life === -1) { burst(s.x - s.vx * dt, s.y - s.vy * dt, s.color, 3, false); if (s.tear) { const bx = s.x - s.vx * dt * 2, by = s.y - s.vy * dt * 2; impact(bx, by, 0.45, { stone: '#e2d9c2' }); for (let i = 0; i < 4; i++) spike(bx + (rnd() - 0.5) * 0.8, by + (rnd() - 0.5) * 0.8, 'bone', 16 + rnd() * 16, 4); } }
    } else {
      const wall = heroes().find((h) => !h.dead && Math.hypot(h.x - s.x, h.y - s.y) < 1 && h.buffs.some((b) => b.reflect));
      if (wall) { Object.assign(s, { side: 'p', own: wall, vx: -s.vx * 1.4, vy: -s.vy * 1.4, dmg: wall.dmg * 1.3, life: 1.4, hit: new Set(), pierce: 1, explode: 0, knock: 0.6, color: '#fff2c0' }); sfx('clang'); burst(s.x, s.y, '#fff2c0', 6, false); return; }
      const hit = heroes().find((h) => !h.dead && Math.hypot(h.x - s.x, h.y - s.y) < s.r + h.r && !h.buffs.some((b) => b.ghost));
      if (hit) { as(hit, () => hurtPlayer(s.dmg, s)); s.life = -2; }
      else for (const m of G.minions) if (!(m.downT > 0) && Math.hypot(m.x - s.x, m.y - s.y) < s.r + m.r) { m.hp -= s.dmg; m.flash = 1; s.life = -2; break; }
    }
  });
  G.shots = G.shots.filter((s) => s.life > 0);
}
/** Everything the stranger skills leave standing around, see powers.js. */
function updateThings(dt) {
  for (const o of [...G.things]) as(whose(o.own), () => { o.t += dt; if (o.follow) { o.x = P.x; o.y = P.y; } if (o.step) o.step(dt, o); if (o.t >= o.dur && !o.over) { o.over = 1; if (o.end) o.end(o); } });
  if (G.things.some((o) => o.over)) G.things = G.things.filter((o) => !o.over);
}
const puff = (o) => fxp({ ...o, own1: 1 });
/** Smoke, flames and falling stars over a piece of ground. */
function zoneFx(z, dt) {
  if (z.vis === 'smoke' && rnd() < dt * 26) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * z.r; puff({ k: 'dust', x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, z: rnd() * 22, vx: Math.cos(a + 1.6) * 0.8, vy: Math.sin(a + 1.6) * 0.8, size: 17 + rnd() * 12, dur: 1.1, color: '#8a8c9c', a: 0.3 }); }
  if (z.vis === 'flames' && rnd() < dt * 26) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * z.r; puff({ k: 'p', x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, z: 2, vz: 45 + rnd() * 40, dur: 0.5, color: rnd() < 0.5 ? '#ffb030' : '#ff5a1a', size: 2.5 + rnd() * 3, float: 1, glow: 1 }); }
  if (z.vis === 'stars' && rnd() < dt * 10) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * z.r; { const fx = z.x + Math.cos(a) * r, fy = z.y + Math.sin(a) * r; G.fx.push(net.mute({ k: 'fall', x: fx, y: fy, t: 0, dur: 0.35, color: '#ff8a3a' })); G.sched.push({ own: P, t: 0.33, fn: () => net.quiet(() => { flash(fx, fy, 110, '#ff8a3a', 0.22); burst(fx, fy, '#ff8a3a', 4, false); if (!walk(fx, fy)) return; impact(fx, fy, 0.24); debris(fx, fy, 3, 0.7, '#3a2a22'); if (rnd() < 0.6) mark('scorch', fx, fy, 0.35 + rnd() * 0.2, 9); }) }); } }
}
function updateZones(dt) {
  for (const z of G.zones) as(whose(z.own), () => {
    z.t += dt; z.tick -= dt; if (z.follow) { z.x = P.x; z.y = P.y; }
    if (z.soap) for (const e of G.enemies) if (!e.dead && !e.boss && !e.def.prop && !friend(e) && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r && !(e.slideT > 0)) { if (!e.awake) wake(e); e.slideT = 0.9; const a = rnd() * TAU; e.kx = Math.cos(a) * 9; e.ky = Math.sin(a) * 9; e.slam = z.dmg * 5; e.stag = 0.8; hitEnemy(e, z.dmg * 1.5, { dot: true, fx: z.x, fy: z.y }); }
    zoneFx(z, dt);
    if (z.pull) for (const e of G.enemies) { if (e.dead || e.boss || e.def.prop) continue; const d = Math.hypot(e.x - z.x, e.y - z.y); if (d < z.r + 0.6 && d > 0.5) moveEnt(e, ((z.x - e.x) / d) * z.pull * dt, ((z.y - e.y) / d) * z.pull * dt, bodyR(e)); }
    if (z.trip) for (const e of G.enemies) if (!e.dead && !e.boss && !e.def.prop && !z.trip.has(e) && Math.hypot(e.x - z.x, e.y - z.y) < z.r) { z.trip.add(e); e.stunT = Math.max(e.stunT, 0.9); e.stag = 0.5; e.sq = 1; const m = Math.hypot(z.x - e.x, z.y - e.y) || 1; e.kx += ((z.x - e.x) / m) * 5; e.ky += ((z.y - e.y) / m) * 5; dust(e.x, e.y, 0.5, 4); sfx('thud'); }
    if (z.tick <= 0 && z.quiet) { z.tick = 0.4; for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) { e.slowT = Math.max(e.slowT, 0.6); if (z.vis === 'smoke' && !e.boss && rnd() < 0.35) e.stunT = Math.max(e.stunT, 0.4); } }
    else if (z.tick <= 0) { z.tick = 0.5; if (z.soap) return; if (z.vis === 'vines') for (let i = 0; i < 3; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * z.r; spike(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 'root', 26 + rnd() * 26, 5 + rnd() * 3, 1.1); } for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) hitEnemy(e, z.dmg, { dot: true, slow: z.slow ? 0.8 : 0, stun: z.root && !z.rooted ? z.root : 0, knock: 0, el: z.el, col: z.el ? EL[z.el] : undefined, fx: z.x, fy: z.y }); z.rooted = 1; }
  });
  G.zones = G.zones.filter((z) => z.t < z.dur);
  for (const w of G.warns) {
    w.t += dt;
    if (w.t >= w.delay && w.friendly) continue;
    if (w.t >= w.delay) {
      ring(w.x, w.y, w.r, '#ff4a4a', 0.3); burst(w.x, w.y, '#ff6a4a', 8, false); flash(w.x, w.y, w.r * 110, '#ff5a3a', 0.25);
      for (const h of heroes()) if (Math.hypot(h.x - w.x, h.y - w.y) < w.r + 0.1) as(h, () => hurtPlayer(w.dmg, w));
      for (const m of G.minions) if (Math.hypot(m.x - w.x, m.y - w.y) < w.r) { m.hp -= w.dmg; m.flash = 1; }
    }
  }
  G.warns = G.warns.filter((w) => w.t < w.delay);
}
function updatePickups(dt) {
  for (const p of G.pickups) as(taker(p), () => pickup(p, dt));
  G.pickups = G.pickups.filter((p) => !p.got);
}
/** The nearest hero, but healing goes to somebody who can use it. */
function taker(p) {
  if (!crew.length) return lead; if (p.own) return p.own;
  const use = p.kind === 'potion' ? (h) => h.potions < POTION_MAX : p.kind === 'heart' ? (h) => h.hp < h.maxHp : null, h = nearHero(p); if (!use || use(h)) return h;
  let best = h, bd = 1e9; for (const o of heroes()) if (!o.dead && use(o) && dist(o, p) < bd) { bd = dist(o, p); best = o; }
  return best;
}
function pickup(p, dt) {
    p.t += dt;
    if (p.t < 0.35) { const k = p.t / 0.35; p.x += (p.tx - p.x) * Math.min(1, dt * 12); p.y += (p.ty - p.y) * Math.min(1, dt * 12); p.z = Math.sin(k * Math.PI) * 18; return; }
    if (!p.down) { p.down = 1; p.x = p.tx; p.y = p.ty; } // land exactly on the spot that was checked, never in a wall
    if (p.carry) { if (p.carry.hp > 0 && p.carry.life > 0 && G.minions.includes(p.carry) && p.carry.prey === p) return; p.carry = null; }
    p.z = 0;
    const d = dist(p, P);
    const magnet = p.kind === 'gold' || (p.kind === 'heart' && P.hp < P.maxHp) || (p.kind === 'potion' && P.potions < POTION_MAX);
    if (magnet && d < 2.6) { p.x += ((P.x - p.x) / d) * 9 * dt; p.y += ((P.y - p.y) / d) * 9 * dt; }
    if (d > 0.6 || P.dead) return;
    if (p.kind === 'gold') { earn(p.val); relic.coin(); sfx('gold'); text(P.x, P.y, '+' + p.val, '#ffd84d'); p.got = 1; }
    else if (p.kind === 'heart') { if (P.hp < P.maxHp) { heal(P.maxHp * 0.2); sfx('potion'); p.got = 1; } }
    else if (p.kind === 'potion') { if (P.potions < POTION_MAX) { P.potions++; sfx('potion'); p.got = 1; ui.toast('🧪 ' + tr('gotpotion')); } }
    else if (p.kind === 'item') {
      if (P.inv.length < INV_MAX) { P.inv.push(p.item); p.got = 1; sfx('item'); ui.loot(p.item, mate ? (P === mate ? 2 : 1) : 0); ui.dirty = true; }
      else if (!p.warned || G.t - p.warned > 3) { p.warned = G.t; ui.toast('🎒 ' + (mate ? tr(P === mate ? 'p2' : 'p1') + ': ' : '') + tr('bagfull')); }
    }
}
/** What takes everybody to another floor. */
const LEAVE = (p) => p.kind === 'stairs' || p.kind === 'up' || p.kind === 'portal';
/** The button that also strikes must not send anybody down the stairs in the middle of a fight. */
const fighting = (h) => !!h.near && LEAVE(h.near) && G.enemies.some((e) => e.awake && !e.dead && !e.def.prop && dist(e, h) < 6.5);
const USABLE = (p) => p.kind === 'npc' || p.kind === 'well' || p.kind === 'way' || LEAVE(p) || p.kind === 'cart' || p.kind === 'dummy' || p.kind === 'board' || p.kind === 'pond' || (p.kind === 'camp' && !p.used) || (p.kind === 'cage' && !p.open) || (p.kind === 'wagon' && !p.wave);
function updateProps(dt) {
  for (const p of G.props) as(nearHero(p), () => touchProp(p, dt));
  if (G.props.some((p) => p.gone)) G.props = G.props.filter((p) => !p.gone);
  for (const h of heroes()) { h.near = null; let nd = 1.7; if (!h.dead) for (const p of G.props) { const d = dist(p, h); if (d < nd && USABLE(p)) { nd = d; h.near = p; } } }
  G.near = P.near || (mate && mate.near) || null;
}
function touchProp(p, dt) {
    const d = dist(p, P);
    if (p.kind === 'hen') return updateHen(p, d, dt);
    if (p.kind === 'wagon') updateWagon(p);
    if (p.kind === 'herb' && d < 0.9) { p.gone = true; sfx('item'); heal(P.maxHp * 0.1); burst(p.x, p.y, '#8fe04a', 8); qEvent('herb'); }
    if (p.kind === 'relic' && d < 0.9) { p.gone = true; sfx('win'); flash(p.x, p.y, 260, '#ffd070', 0.6); burst(p.x, p.y, '#ffd070', 18); qEvent('relic', actOfFloor(G.floor)); save(); }
    if (p.kind === 'chest' && p.cursed && !p.open && rnd() < 0.06) G.fx.push({ k: 'p', x: p.x + (rnd() - 0.5) * 0.5, y: p.y + (rnd() - 0.5) * 0.5, z: 10 + rnd() * 14, vx: 0, vy: 0, vz: 22, t: 0, dur: 0.8, color: EL.curse, size: 2 + rnd() * 2, float: 1, glow: 1 });
    if (p.kind === 'chest' && p.cursed && !p.open && d < 1) { // of course it was a trap
      const mobs = ACTS[actOfFloor(G.floor)].mobs, n = 5 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU, ex = p.x + Math.cos(a) * 2.2, ey = p.y + Math.sin(a) * 2.2; if (!canStand(ex, ey, 0.3)) continue; const e = mkEnemy(mobs[Math.floor(rnd() * Math.min(mobs.length, 4))], ex, ey, i === 0); e.awake = true; e.stunT = 0.6; G.enemies.push(e); burst(ex, ey, EL.curse, 6, false); }
      ring(p.x, p.y, 2.6, EL.curse, 0.5); flash(p.x, p.y, 220, EL.curse, 0.5); shake(0.3); sfx('boss'); tell('☠️ ' + tr('trap' + Math.floor(rnd() * 4)));
      dropItem(p.x, p.y, { minRar: 1, luck: 0.5, each: 1 });
    }
    if (p.kind === 'chest' && !p.open && d < 1) { p.open = true; sfx('chest'); burst(p.x, p.y, '#ffd84d', 12); flash(p.x, p.y, 150, '#ffd84d', 0.4); dropItem(p.x, p.y, p.rich ? { minRar: 1, luck: 0.8, each: 1 } : { luck: 0.3, each: 1 }); for (let i = 0; i < (p.rich ? 12 : 4); i++) dropGold(p.x, p.y, 1.5); if (rnd() < 0.3) drop('potion', p.x, p.y); }
    else if (p.kind === 'page' && d < 0.9) { p.gone = true; P.pages.push(pageOfFloor(G.floor)); sfx('item'); save(); ui.page(pageOfFloor(G.floor)); }
    else if (p.kind === 'shrine' && !p.used && d < 1) {
      p.used = true; sfx('chest'); burst(p.x, p.y, '#f7ffb0', 16); flash(p.x, p.y, 260, '#ffe9a0', 0.6);
      const k = Math.floor(rnd() * 3);
      addBuff('shrine', 45, [{ dmg: 0.4 }, { speed: 0.3 }, { regen: 3 }][k]);
      ui.toast('🏮 ' + tr(['shrine_dmg', 'shrine_speed', 'shrine_regen'][k]));
    } else if (p.kind === 'light' && d < 1) {
      p.gone = true; P.acts = Math.max(P.acts, p.act + 1); G.lights = P.acts; sfx('win'); burst(p.x, p.y, p.color, 30); shake(0.4); flash(p.x, p.y, 500, p.color, 1);
      tell('🔥 ' + tr('gotlight', { s: L(STORY.LIGHTS[p.act]) }));
      save();
      if (p.act === 4) G.sched.push({ own: P, t: 1.5, fn: () => film('flame4', FLAME[4], () => ui.story(TALES.ending(P), () => { lead.town = 0; enterTown(); })) });
      else G.sched.push({ own: P, t: 0.9, fn: () => film('flame' + p.act, FLAME[p.act]) }), G.props.push({ kind: 'portal', ...clearSpot(p.x, p.y, 2.6, [...heroes(), ...G.pickups]) });
    }
}
/** A small story this villager wants to tell. Hedda's briefing always comes first. */
export const taleOf = (id) => (id === 'oma' && !P.flags['oma' + Math.min(P.acts, 5)] ? null : TALES.taleFor(P, id));
/** A campfire: wounds close, and somebody says something they would not say in the tunnels. */
function rest(p) {
  const a = actOfFloor(G.floor), lines = [];
  if (!P.flags['note' + a]) { P.flags['note' + a] = 1; lines.push(TALES.NOTES[a]); }
  const talk = TALES.campFor(P); if (talk) { P.flags['c_' + talk.id] = 1; lines.push(...talk.lines); }
  p.used = true; if (!lines.length) lines.push({ who: 'hero', ...TALES.CAMP_LAST });
  ui.dialog(lines, () => { for (const h of heroes()) { if (h.dead) standUp(h, 1); h.hp = h.maxHp; h.res = h.maxRes; h.potions = Math.max(h.potions, 3); as(h, () => addBuff('rest', 120, { dmg: 0.15, regen: 1 })); } for (const m of G.minions) if (m.ally) { m.hp = m.maxHp; m.downT = 0; } flash(p.x, p.y, 300, '#ffb060', 1); burst(p.x, p.y, '#ffb060', 24); sfx('chest'); tell('🔥 ' + tr('rested')); save(); });
}
export function build(id) {
  const b = TALES.BUILDS.find((x) => x.id === id); if (!b || P.built.includes(id)) return null;
  if (P.gold < b.cost) { sfx('no'); ui.toast(tr('nogold')); return null; }
  P.gold -= b.cost; P.built.push(id); for (const h of heroes()) as(h, recalc); if (!P.town) placeBuilds(); sfx('win'); ui.dirty = true; save(); return b;
}
function placeBuilds() { for (const b of TALES.BUILDS) if (P.built.includes(b.id) && !G.props.some((p) => p.id === b.id)) G.props.push({ kind: 'built', id: b.id, x: b.x, y: b.y }); }
/** Out through one of the gates. Asks only if there is a floor to continue on. */
function takeWay(p) {
  if (p.locked) return ui.toast('🔒 ' + tr('way_locked', { s: L(STORY.LIGHTS[p.way - 1]) }));
  const first = p.way * FLOORS_PER_ACT + 1;
  if (P.maxFloor > first && actOfFloor(P.maxFloor) === p.way && P.acts === p.way) { G.way = p.way; ui.open('way'); } else { const how = P.acts === p.way ? '' : 'fresh'; travel(() => enterFloor(first, how)); }
}
/** Talking and opening things: what comes up belongs to the player who pressed the button. */
export function interact() { if (net.guest) { if (P.near && !P.dead) net.ask('use', P.near.nid); return; } ui.hand(mate ? P === mate : null); try { touch(); } finally { ui.hand(null); } }
/** A mini-game belongs to the hero who started it, and so does what comes of it. */
function playedBy(fn) { const h = P, s = mate ? h === mate : null; ui.own(s); return (r) => as(h, () => { ui.hand(s); try { fn(r); } finally { ui.hand(null); } }); }
function touch() {
  const p = P.near;
  if (!p || G.paused || P.dead) return;
  sfx('ui');
  const tale = p.kind === 'npc' && taleOf(p.id);
  if (tale) { P.flags['t_' + tale.id] = 1; ui.dialog(tale.lines, () => { sfx('item'); burst(p.x, p.y, '#ffd890', 12); gainXp(6 * xpScale(Math.max(1, P.maxFloor))); save(); }); return; }
  if (p.kind === 'camp') return rest(p);
  if (p.kind === 'well') { if (P.acts < 5) ui.toast('🕳️ ' + tr('well_deep')); else descend(Math.max(CAMPAIGN_FLOORS + 1, lead.maxFloor)); }
  else if (p.kind === 'way') takeWay(p);
  else if (p.kind === 'stairs') descend(G.floor + 1);
  else if (p.kind === 'portal' || (p.kind === 'up' && p.home)) travel(() => enterTown());
  else if (p.kind === 'up') travel(() => enterFloor(G.floor - 1, 'below'));
  else if (p.kind === 'cart') { if (P.acts < 2) ui.toast('🛒 ' + tr('cart_closed')); else travel(() => { lead.town = lead.town ? 0 : 1; sfx('stairs'); enterTown(); }); }
  else if (p.id === 'mara') { if (!P.flags.mara) { P.flags.mara = 1; ui.dialog(TALK.mara, () => ui.open('shop')); } else ui.open('shop'); }
  else if (p.kind === 'board') ui.open('board');
  else if (p.kind === 'dummy') travel(() => enterYard());
  else if (p.kind === 'pond') goFishing(p);
  else if (p.kind === 'cage') openCage(p);
  else if (p.kind === 'wagon') { p.wave = 1; announce(tr('wave', { n: 1 }), tr('wagon_go')); ambush(p, 5, 1); }
  else if (p.id === 'brakka') { if (!P.flags.brakka) { P.flags.brakka = 1; ui.dialog(TALK.brakka, () => ui.open('company')); } else ui.open('company'); }
  else if (p.id === 'wirt') { if (!P.flags.wirt) { P.flags.wirt = 1; ui.dialog(TALK.wirt, playPig); } else playPig(); }
  else if (p.saved != null) ui.dialog([{ who: p.id, ...homeLine(p.saved, P.acts) }]);
  else if (p.id === 'oma') { const st = Math.min(P.acts, 5), news = P.flags['oma' + st] && P === lead && GR.gossip(P); if (news) { ui.dialog(news, save); return; } ui.dialog(STORY.omaFor(P), () => { P.flags['oma' + st] = 1; save(); }); }
  else if (p.id === 'krims') { if (!P.flags.krims) { P.flags.krims = 1; ui.dialog(STORY.KRIMS, () => ui.open('shop')); } else ui.open('shop'); }
  else ui.dialog(STORY.townBoss(p.id, P.acts));
}
export const promptText = () => pick(prompt1()), questText = () => pick(quest1());
function prompt1() {
  const p = G.near; if (!p) return '';
  if (p.kind === 'well') return '🕳️ ' + tr(P.acts < 5 ? 'p_well0' : 'p_well');
  if (p.kind === 'way') return (p.locked ? '🔒' : WAYS[p.way].icon) + ' ' + L(WAYS[p.way].name) + ': ' + L(WILDS[p.way].name);
  if (p.kind === 'stairs') return p.gate === 'door' ? '🚪 ' + tr('p_door') : p.gate ? '🥾 ' + tr('p_path') : '⬇️ ' + tr('p_stairs');
  if (p.kind === 'up') return p.home ? '🏠 ' + tr('p_portal') : (p.gate ? '🥾 ' : '⬆️ ') + tr('p_up', { n: G.floor - 1 });
  if (p.kind === 'portal') return '🏠 ' + tr('p_portal');
  if (p.kind === 'cart') return '🛒 ' + tr(P.town ? 'p_cart0' : 'p_cart1');
  if (p.kind === 'board') return '📌 ' + tr('p_board');
  if (p.kind === 'dummy') return '🎯 ' + tr('p_yard');
  if (p.kind === 'camp') return '🔥 ' + tr('p_camp');
  if (p.kind === 'npc' && taleOf(p.id)) return '✦ ' + L(STORY.NPCS[p.id]) + ' ' + tr('p_tale');
  if (p.kind === 'pond') return '🎣 ' + tr('p_pond');
  if (p.kind === 'cage') return '🔓 ' + tr('p_cage', { s: L(STORY.NPCS[p.who]) });
  if (p.kind === 'wagon') return '🛒 ' + tr('p_wagon');
  if (p.id === 'wirt') return '🎲 ' + tr('p_pig', { n: 20 + 20 * P.acts });
  return '💬 ' + L(STORY.NPCS[p.id]);
}
function quest1() {
  if (!G.floor) {
    const st = Math.min(P.acts, 5);
    if (!P.flags['oma' + st]) return tr(P.town ? 'q_oma1' : 'q_oma');
    if (st >= 5) return tr('q_endless');
    return WAYS[st].town === (P.town || 0) ? L(WAYS[st].to) + ': ' + L(ACTS[st].name) : tr(P.town ? 'q_ride0' : 'q_ride1');
  }
  if (G.event) return fate.quest();
  if (G.map.yard) return tr('q_yard', { n: G.yard.dps.toLocaleString(getLang()) });
  if (G.props.some((p) => p.kind === 'light')) return tr('q_light');
  if (G.boss && !G.boss.dead) return tr('q_boss', { s: L(G.boss.def.short) });
  if (G.map.boss) return G.props.some((p) => p.kind === 'stairs') ? tr('q_stairs') : tr('q_home');
  if (G.map.wild) return tr(G.map.exit && G.map.exit.door ? 'q_door' : 'q_path');
  return tr('q_stairs');
}

/** Everything that is only there to be looked at. */
function tickFx(dt) {
  for (const w of G.waves) w.t += dt; if (G.waves.length) G.waves = G.waves.filter((w) => w.t * w.sp < w.r + 1.1);
  for (const m of G.marks) m.t += dt; if (G.marks.length && G.marks.some((m) => m.t >= m.dur)) G.marks = G.marks.filter((m) => m.t < m.dur);
  for (const g of G.gusts) g.t += dt; if (G.gusts.length) G.gusts = G.gusts.filter((g) => g.t < g.dur);
  for (const f of G.fx) { f.t += dt; if (f.k === 'dust') { f.x += f.vx * dt; f.y += f.vy * dt; const q = Math.exp(-4 * dt); f.vx *= q; f.vy *= q; } else if (f.k === 'p' || f.k === 'rock') { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (!f.float) f.vz -= 220 * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.4; if (f.k === 'rock') { f.vx *= 0.5; f.vy *= 0.5; if (f.vz < 25) f.vx = f.vy = f.vz = 0; } } } }
  G.fx = G.fx.filter((f) => f.t < f.dur);
  for (const f of G.flashes) f.t += dt;
  if (G.flashes.length) G.flashes = G.flashes.filter((f) => f.t < f.dur);
  G.hurtFlash = Math.max(0, (G.hurtFlash || 0) - dt * 2.5);
  for (const t of G.texts) { t.t += dt; if (t.pop > 0) t.pop = Math.max(0, t.pop - dt * 6); }
  G.texts = G.texts.filter((t) => t.t < 0.9);
}
/** A guest's side of the world: moves the own hero, and lets everything else run on until the host has news of it. */
function updateGuest(dt) {
  G.t += dt; for (const s of G.sched) { s.t -= dt; if (s.t <= 0) { s.done = 1; as(whose(s.own), s.fn); } } if (G.sched.some((s) => s.done)) G.sched = G.sched.filter((s) => !s.done);
  if (G.ink > 0) G.ink -= dt; fate.drift(dt); tickSprouts(dt); struck = null; const fade = (o, k, sp = 1) => { if (o[k] > 0) o[k] = Math.max(0, o[k] - dt * sp); };
  for (const h of heroes()) as(h, () => {
    for (const k of ['hurtT', 'lvlT', 'slamT', 'zT', 'basicCd', 'potCd', 'dodgeCd']) fade(h, k); fade(h, 'atk', 5); if (h.whirl) { fade(h.whirl, 't'); if (!h.whirl.t) h.whirl = null; } if (h.leap) h.leap.t = Math.min(h.leap.dur, h.leap.t + dt);
    for (const b of h.buffs) b.t -= dt; h.buffs = h.buffs.filter((b) => b.t > 0); if (!h.dead) glowFx(dt); if (h !== me) { if (h.dash) fade(h.dash, 'left', 15); return; }
    h.res = Math.min(h.maxRes, h.res + 9 * dt); for (let i = 0; i < 4; i++) h.cds[i] = Math.max(0, h.cds[i] - dt * (1 + B('rush')));
    if (h.dash && net.rolling) { const d = h.dash, l = Math.min(d.left, 15 * dt), ok = moveEnt(h, d.dx * l, d.dy * l, h.r); d.left -= l; h.moving = true; if (d.left <= 0 || !ok) h.dash = null; }
    else if (!h.dead && !net.led && !(h.held > 0) && !h.dash && !h.leap) { h.moving = false; if (!h.a) control(dt); }
  });
  net.tickGuest(dt, struck); G.flowT -= dt; if (G.flowT <= 0) { G.flowT = 0.2; reveal(); }
  const cold = heroes().some((h) => h.buffs.some((b) => b.cold)); G.cold = (G.cold || 0) + ((cold ? 1 : 0) - (G.cold || 0)) * Math.min(1, dt * 7);
  for (const e of G.enemies) { e.t += dt; fade(e, 'flash', 5); fade(e, 'sq', 7); if (e.burnT > 0 && rnd() < dt * 10) emberFx(e); if (e.poisT > 0 && rnd() < dt * 5) venomFx(e); const m = e.move; if (m && m.k === 'beam' && !m.wait) m.a += m.s * 1.15 * dt; }
  for (const m of G.minions) { m.t += dt; fade(m, 'flash', 5); fade(m, 'rise'); fade(m, 'atk', 4); fade(m, 'sayT'); if (m.life < 1e8) m.life -= dt; }
  for (const o of G.things) { o.t += dt; if (o.follow && o.own) { o.x = o.own.x; o.y = o.own.y; } }
  for (const z of G.zones) { z.t += dt; zoneFx(z, dt); } G.zones = G.zones.filter((z) => z.t < z.dur + 1); for (const w of G.warns) w.t = Math.min(w.delay, w.t + dt);
  for (const s of G.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
  for (const p of G.pickups) { p.t += dt; if (p.t < 0.35) { p.x += (p.tx - p.x) * Math.min(1, dt * 12); p.y += (p.ty - p.y) * Math.min(1, dt * 12); p.z = Math.sin((p.t / 0.35) * Math.PI) * 18; continue; } p.z = 0; const h = p.own || nearHero(p), d = dist(p, h); if (p.kind === 'gold' && d < 2.6 && d > 0.2 && !h.dead) { p.x += ((h.x - p.x) / d) * 9 * dt; p.y += ((h.y - p.y) / d) * 9 * dt; } }
  me.near = null; let nd = 1.7; if (!me.dead) for (const p of G.props) { const d = dist(p, me); if (d < nd && USABLE(p)) { nd = d; me.near = p; } } G.near = me.near;
  updateCorpses(dt); tickFx(dt); G.saveT += dt; if (G.saveT > 20) { G.saveT = 0; save(); }
}
function update(dt) {
  G.t += dt; P.time = (P.time || 0) + dt;
  for (const s of G.sched) { s.t -= dt; if (s.t <= 0) { s.done = 1; as(whose(s.own), s.fn); } }
  if (G.sched.some((s) => s.done)) G.sched = G.sched.filter((s) => !s.done);
  if (G.leave) { const l = G.leave; if (l.map !== G.map) G.leave = null; else if ((l.t -= dt) <= 0) { G.leave = null; l.go(); } }
  G.streakT -= dt; if (G.map.yard) tickYard(dt); fate.tick(dt); tickSprouts(dt); if (G.ink > 0) G.ink -= dt;
  for (const h of heroes()) as(h, () => { const ox = h.x, oy = h.y; updatePlayer(dt); if (mate) leash(h, ox, oy, dt); });
  G.flowT -= dt; if (G.flowT <= 0) { G.flowT = 0.2; reveal(); }
  // cold blood: for everybody else the world runs slower
  const cold = heroes().some((h) => h.buffs.some((b) => b.cold)), slowed = cold ? dt * 0.45 : dt; G.cold = (G.cold || 0) + ((cold ? 1 : 0) - (G.cold || 0)) * Math.min(1, dt * 7);
  for (const e of G.enemies) { if (e.dead) continue; const h = preyOf(e); if (e.awake || dist(e, h) < 12) as(h, () => updateEnemy(e, (e.boss && cold ? dt * 0.75 : slowed) * (e.timeT > 0 ? (e.boss ? 0.6 : 0.3) : 1))); if (e.timeT > 0) e.timeT -= dt; }
  if (cold) for (const s of G.shots) if (s.side === 'e') { s.x -= s.vx * (dt - slowed); s.y -= s.vy * (dt - slowed); }
  // keep enemies from stacking
  const act = G.enemies.filter((e) => e.awake && !e.dead && e.ai !== 'none' && !(e.liftT > 0));
  for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
    const a = act[i], b = act[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a.r + b.r) * 0.85;
    if (d < min && d > 0.001 && !(a.slim > 0) && !(b.slim > 0)) {
      const p = ((min - d) / d) * 0.5; if (!a.boss) moveEnt(a, -dx * p, -dy * p, bodyR(a)); if (!b.boss) moveEnt(b, dx * p, dy * p, bodyR(b));
      // a body thrown into another one knocks it over too
      const ka = Math.hypot(a.kx, a.ky), kb = Math.hypot(b.kx, b.ky);
      if (ka > 5 && kb < ka * 0.5 && !b.boss) { b.kx += a.kx * 0.55; b.ky += a.ky * 0.55; b.stag = Math.max(b.stag || 0, 0.3); b.sq = 1; a.kx *= 0.6; a.ky *= 0.6; }
      else if (kb > 5 && ka < kb * 0.5 && !a.boss) { a.kx += b.kx * 0.55; a.ky += b.ky * 0.55; a.stag = Math.max(a.stag || 0, 0.3); a.sq = 1; b.kx *= 0.6; b.ky *= 0.6; }
    }
  }
  for (const e of G.enemies) if (!e.dead && e.hp <= 0) as(whose(e.by), () => kill(e));
  G.enemies = G.enemies.filter((e) => !e.dead);
  for (const m of G.minions) as(masterOf(m), () => updateMinion(m, dt));
  // the summoned do not stand inside each other
  const crowdOf = G.minions.filter((m) => !m.ally && !m.def.still && !(m.rise > 0));
  for (let i = 0; i < crowdOf.length; i++) for (let j = i + 1; j < crowdOf.length; j++) { const a = crowdOf[i], b = crowdOf[j]; let dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) + Math.abs(dy) < 0.01) { dx = Math.cos(j * 2.4) * 0.02; dy = Math.sin(j * 2.4) * 0.02; } const d = Math.hypot(dx, dy), min = (a.r + b.r) * 0.95; if (d < min) { const p = ((min - d) / d) * 0.5; moveEnt(a, -dx * p, -dy * p, a.r * 0.8); moveEnt(b, dx * p, dy * p, b.r * 0.8); } }
  for (const m of G.minions) if (m.ally && m.hp <= 0) { m.hp = 1; m.downT = 12; burst(m.x, m.y, '#ffffff', 6, false); tell('💫 ' + tr('ally_down', { s: L(m.f.name) })); }
  G.banterT = (G.banterT ?? 20) - dt; if (G.banterT <= 0) banter();
  for (const m of G.minions) if (m.hp <= 0 || m.life <= 0) { if (m.hp <= 0 && heroes().includes(m.own)) as(m.own, () => relic.lost(m)); if (m.onEnd) as(heroes().includes(m.own) ? m.own : lead, () => m.onEnd(m)); if (m.def.still) dust(m.x, m.y, 0.5, 5); else if (m.type === 'shadow' || m.type === 'shade') dust(m.x, m.y, 0.6, 7, '#3a3c52', 0.5); else if (m.type === 'tiger' || m.type === 'fox') burst(m.x, m.y, m.type === 'fox' ? '#ffb070' : '#fff6ea', 9, false); else { debris(m.x, m.y, m.def.slam ? 18 : 6, m.def.slam ? 1.1 : 0.7, '#e2d9c2'); dust(m.x, m.y, 0.5, 4); if (m.def.slam) impact(m.x, m.y, 0.7); } if (m.boom) { novaAt(m.x, m.y, 1.9, m.dmg * m.boom, { color: '#fff7d6', knock: 1 }); sfx('poof'); } }
  G.minions = G.minions.filter((m) => m.hp > 0 && m.life > 0);
  updateThings(dt); updateShots(dt); updateZones(dt); updatePickups(dt); updateProps(dt); updateCorpses(dt);
  tickFx(dt);
  G.saveT += dt; if (G.saveT > 20) { G.saveT = 0; save(); }
}

// ------------------------------------------------------------------ render
const camAt = () => { const x = G.cam.x / 32, y = G.cam.y / 16; return [(x + y) / 2, (y - x) / 2]; };
/** Between both heroes, and further away the further they are apart. */
function moveCamera(dt) {
  const all = net.on ? [mine()] : heroes(), up = all.filter((h) => !h.dead), at = (up.length ? up : all).map((h) => S.iso(h.x, h.y));
  const px = at.reduce((a, q) => a + q[0], 0) / at.length, py = at.reduce((a, q) => a + q[1], 0) / at.length;
  let z = G.zoomBase;
  if (mate) { z *= 0.94; if (at.length > 1) z = Math.max(G.zoomBase * 0.62, Math.min(z, (W * 0.72) / (Math.abs(at[0][0] - at[1][0]) + 1), (H * 0.56) / (Math.abs(at[0][1] - at[1][1]) + 1))); }
  G.zoom += (z - G.zoom) * Math.min(1, dt * 4); if (Math.abs(z - G.zoom) < 0.002) G.zoom = z;
  G.cam.x += (px - G.cam.x) * Math.min(1, dt * 9); G.cam.y += (py - G.cam.y) * Math.min(1, dt * 9);
}
function toWorld(sx, sy) {
  const x = (sx - W / 2) / G.zoom + G.cam.x, y = (sy - H / 2 - 20) / G.zoom + G.cam.y;
  return [(x / 32 + y / 16) / 2, (y / 16 - x / 32) / 2];
}
const list = [];
/** An arrow at the edge of the picture, towards a goal that is out of sight. */
function pointTo(c, p, col = '#ffd24a') {
  const [sx, sy] = S.iso(p.x, p.y), x = (sx - G.cam.x) * G.zoom, y = (sy - 40 - G.cam.y) * G.zoom + 20, mx = W / 2 - 40, my = H / 2 - (mate ? 190 : 150); const lid = W < 640 ? 130 : Math.abs(x) > W / 2 - 270 ? 150 : 20; if (Math.abs(x) < W / 2 - 20 && y > lid - H / 2 && y < H / 2 - 60) return; // in plain sight, not behind the panels in the corners
  const k = Math.min(mx / Math.abs(x || 1), my / Math.abs(y || 1)), a = Math.atan2(y, x), b = Math.sin(G.rt * 5) * 4;
  c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.translate(W / 2 + x * k, H / 2 + y * k); c.rotate(a); c.translate(b, 0);
  c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -13); c.lineTo(-4, 0); c.lineTo(-10, 13); c.closePath(); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
}
const broken = new WeakSet();
function draw(dt) { S.models.front = false; S.newFrame(); try { paintWorld(dt); } finally { S.models.front = true; } } // the world is seen from above, portraits and films from the front
function paintWorld(dt) {
  if (G.eye) G.eye();
  const goal = goalProp(); for (const p of G.props) if (p.goal) p.quiet = !!goal && goal !== p; // one arrow at a time
  let c = ctx; const deep = deepOf(G.floor), m = G.map, look = G.look, solid = m.wild || m.town, tiles = look ? look.tiles() : G.tiles; // look: the painter that lights this picture, see look.js
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (look) c.clearRect(0, 0, W, H); else c.fillStyle = G.map.wild ? S.shade(S.grim(G.pal.f1, 0.8, 0.8), 0.42) : G.pal.bg; if (!look) c.fillRect(0, 0, W, H);
  moveCamera(dt);
  const sh = G.settings.shake ? G.trauma * G.trauma * 9 : 0;
  c.translate(W / 2 + Math.sin(G.rt * 51) * sh + clamp(G.kick.x, -26, 26), H / 2 + 20 + Math.sin(G.rt * 67) * sh + clamp(G.kick.y, -18, 18));
  c.scale(G.zoom * (1 + G.punch), G.zoom * (1 + G.punch)); c.translate(-G.cam.x, -G.cam.y); if (look) { look.begin(c.getTransform()); c = look.layer('marks'); }
  const hw = W / 2 / G.zoom + 70, hh = H / 2 / G.zoom + 90;
  const R = Math.ceil(Math.max(hw / 32, hh / 16) / 2) + 3;
  const [cx, cy] = camAt().map(Math.floor);
  const x0 = Math.max(0, cx - R), x1 = Math.min(m.w - 1, cx + R), y0 = Math.max(0, cy - R), y1 = Math.min(m.h - 1, cy + R);
  list.length = 0; const slabCol = S.shade(S.grim(G.pal.f1, 0.7, 0.7), m.wild ? 0.5 : 0.35);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * m.w + x;
    if (!G.explored[i]) continue;
    const sx = (x - y) * 32, sy = (x + y) * 16;
    if (Math.abs(sx - G.cam.x) > hw || Math.abs(sy - G.cam.y) > hh) continue;
    const up = G.waves.length ? lift(G.waves, x + 0.5, y + 0.5) : 0;
    if (m.tiles[i]) { if (look) { if (m.small && m.small.has(i)) list.push({ d: x + y + 1, k: 11, x: sx, y: sy - up, q: m.small.get(i) }); continue; } const h = ((x * 73856093) ^ (y * 19349663)) >>> 0; c.drawImage(G.tiles.floor[h % 9 === 0 ? 2 : h % 13 === 0 ? 3 : G.floor && h % 37 === 0 ? 4 : G.floor && !m.wild && h % 43 === 0 ? 5 : (x + y) & 1], sx - 33, sy - 1 - up); if (up > 1) slab(c, sx, sy, up, slabCol); if (m.road && m.road.has(i)) S.drawRoad(c, sx, sy, h, !m.wild && P.town); }
    else if (G.edge[i]) list.push({ d: x + y + 1, k: 0, x: sx, y: sy - up * 0.6, low: G.edge[i] === 2, big: G.edge[i] === 3, tx: x, ty: y, torch: G.torch[i] });
    if (m.small && m.small.has(i)) list.push({ d: x + y + 1, k: 11, x: sx, y: sy - up, q: m.small.get(i) });
  }
  for (const q of G.marks) drawMark(c, q);
  fate.drawFloor(c, x0, x1, y0, y1);
  // ground decals
  for (const d of G.decals) { const [dx, dy] = S.iso(d.x, d.y); c.globalAlpha = d.a; S.ell(c, dx, dy, d.r * 44, d.r * 21, d.color, null); S.ell(c, dx + d.r * 30 * (d.s - 0.5), dy + d.r * 16 * (d.s - 0.3), d.r * 15, d.r * 7, d.color, null); c.globalAlpha = 1; }
  for (const z of G.zones) {
    const [zx, zy] = S.iso(z.x, z.y), a = Math.min(1, (z.dur - z.t) * 2) * (z.vis === 'stars' ? 0.16 : z.vis === 'flames' ? 0.2 : 0.4);
    c.globalAlpha = a; S.ell(c, zx, zy, z.r * 45, z.r * 22.5, z.vis === 'vines' ? '#2c5a34' : z.vis === 'marbles' ? '#4a5060' : z.vis === 'ice' ? '#7cc4ea' : z.vis === 'smoke' ? '#3a3c48' : ZONE_COL[z.vis] || '#ff7a2a', z.vis === 'stars' ? '#ffb060' : z.vis === 'vines' || z.vis === 'marbles' ? 'rgba(255,255,255,0.5)' : null, 2); c.globalAlpha = 1;
    if (z.vis === 'petals') for (let i = 0; i < 9; i++) { const an = i * 2.4 + G.t * (0.5 + (i % 3) * 0.3), rr = z.r * (0.25 + ((i * 37) % 70) / 100); S.ell(c, zx + Math.cos(an) * rr * 45, zy + Math.sin(an) * rr * 22 - 12 - Math.sin(G.t * 3 + i) * 9, 3.4, 1.9, i % 2 ? '#ffc0dc' : '#ff9ac8', null); }
    if (z.vis === 'soap' || z.vis === 'steam' || z.vis === 'goo') for (let i = 0; i < 6; i++) { const q = (G.t * 0.7 + i / 6) % 1, an = i * 2.4, rr = z.r * (0.2 + ((i * 37) % 60) / 100); S.ell(c, zx + Math.cos(an) * rr * 45, zy + Math.sin(an) * rr * 22 - q * (z.vis === 'goo' ? 8 : 26), 3 + q * 3, 3 + q * 3, z.vis === 'goo' ? 'rgba(170,220,90,' + (0.5 * (1 - q)) + ')' : 'rgba(235,245,255,' + (0.35 * (1 - q)) + ')', z.vis === 'steam' ? null : 'rgba(255,255,255,0.4)', 1); }
    if (z.vis === 'vines' || z.vis === 'marbles') for (let i = 0; i < 9; i++) { const an = i * 2.4 + (z.vis === 'vines' ? Math.sin(G.t * 2 + i) * 0.2 : 0), rr = z.r * (0.25 + ((i * 37) % 60) / 100); if (z.vis === 'vines') S.poly(c, [zx + Math.cos(an) * rr * 45 - 3, zy + Math.sin(an) * rr * 22, zx + Math.cos(an) * rr * 45 + Math.sin(G.t * 3 + i) * 2, zy + Math.sin(an) * rr * 22 - 11, zx + Math.cos(an) * rr * 45 + 3, zy + Math.sin(an) * rr * 22], '#4a8a3a', S.INK, 1.3); else S.drawStar(c, zx + Math.cos(an) * rr * 45, zy + Math.sin(an) * rr * 22 - 2, 4.5, '#aab2c2', S.INK, 4, i); }
  }
  for (const w of G.warns) {
    const [wx, wy] = S.iso(w.x, w.y), k = w.t / w.delay;
    S.ell(c, wx, wy, w.r * 45, w.r * 22.5, 'rgba(255,60,40,0.2)', '#ff4a3a', 2.5);
    S.ell(c, wx, wy, w.r * 45 * k, w.r * 22.5 * k, 'rgba(255,80,40,0.45)', null);
  }
  for (const f of G.fx) if (f.k === 'ring') { const [fx, fy] = S.iso(f.x, f.y), k = f.t / f.dur; c.globalAlpha = 1 - k; S.ell(c, fx, fy, f.r * 45 * (0.3 + 0.7 * k), f.r * 22.5 * (0.3 + 0.7 * k), null, f.color, 5); c.globalAlpha = 1; }
  for (const o of G.things) if (FLAT.has(o.kind)) drawThing(c, o, G, 0); else if (o.kind !== 'none') list.push({ d: o.x + o.y + (o.hat ? 0.05 : 0), k: 10, o });
  for (const p of G.props) if (seen(p.x, p.y)) list.push({ d: p.x + p.y + ((p.kind === 'stairs' || p.kind === 'up') && !p.gate ? -0.6 : 0), k: 1, o: p });
  for (const e of G.enemies) if (seen(e.x, e.y)) list.push({ d: e.x + e.y, k: 2, o: e });
  for (const f of G.fx) if (f.k === 'spike' || f.k === 'image') list.push({ d: f.x + f.y - (f.k === 'image' ? 0.05 : 0), k: f.k === 'spike' ? 8 : 9, o: f });
  for (const mn of G.minions) list.push({ d: mn.x + mn.y, k: 3, o: mn });
  for (const b of G.corpses) if (seen(b.x, b.y)) list.push({ d: b.x + b.y - (b.rest ? 0.8 : 0), k: 7, o: b });
  for (const p of G.pickups) list.push({ d: p.x + p.y, k: 4, o: p });
  for (const s of G.shots) list.push({ d: s.x + s.y, k: 5, o: s });
  for (const h of heroes()) list.push({ d: h.x + h.y, k: 6, o: h });
  list.sort((a, b) => a.d - b.d); if (look) c = look.layer('stand');
  const one = (it, c) => { // whatever cannot be drawn is left out; everybody else stays visible
    if (it.o && broken.has(it.o)) return; const was = c.getTransform(); try { paintOne(it, c); } catch (e) { mishap(e, 'thing ' + it.k + ' ' + (it.o ? it.o.kind || it.o.type || it.o.cls || '' : '')); if (it.o && it.k !== 6) broken.add(it.o); c.setTransform(was); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  };
  const paintOne = (it, c) => {
    if (it.k === 11) return drawSprout(c, it);
    if (it.k === 0) {
      if (it.big) { const hid = heroes().some((h) => { const a = it.tx + 0.5 - h.x, b = it.ty + 0.5 - h.y; return a + b > 0 && a + b < 2.6 && Math.abs(a - b) < 1; }); it.hid = hid; c.globalAlpha = hid ? 0.5 : 1; S.drawTile(c, tiles.big, it.x - 33, it.y - S.WH - 1); c.globalAlpha = 1; return; }
      if (tiles.many) { // open country: every tree stands a little off, leans its own way and has its own shade; which shade comes in patches
        const h = ((it.tx * 73856093) ^ (it.ty * 19349663)) >>> 0, a = (h % 97) / 97, b = ((h >>> 7) % 89) / 89, flip = h & 1024 ? -1 : 1;
        if (it.low) { c.save(); c.translate(it.x + (a - 0.5) * 6, it.y + 16); c.scale(flip * (0.9 + b * 0.24), 0.86 + a * 0.34); S.drawTile(c, tiles.low, -33, -S.LOW - 17); c.restore(); return; }
        const patch = Math.sin(it.tx * 0.47 + it.ty * 0.21) + Math.sin(it.ty * 0.39 - it.tx * 0.17), v = h % 23 === 0 ? 6 : b < 0.24 ? (patch > 0 ? 4 : 5) : patch > 0.95 ? 2 : patch > 0.2 ? (a < 0.5 ? 3 : 0) : a < 0.5 ? 1 : 0, s = 0.86 + b * 0.32;
        if (tiles.ground) S.drawTile(c, tiles.ground, it.x - 33, it.y - S.WH - 1); c.save(); c.translate(it.x + (a - 0.5) * 20, it.y + 16 + (b - 0.5) * 9); c.transform(flip * s, 0, (a - 0.5) * 0.12, s * (0.94 + a * 0.14), 0, 0); S.drawTile(c, tiles.many[v], -33, -S.WH - 17); c.restore(); return;
      }
      if (it.low) S.drawTile(c, tiles.low, it.x - 33, it.y - S.LOW - 1);
      else { const h = ((it.x * 31 + it.y * 17) >>> 3) % 11; S.drawTile(c, tiles.walls[it.torch || h > 3 ? 0 : h > 1 ? 1 : 2] || tiles.wall, it.x - 33, it.y - S.WH - 1); if (it.torch) { c.save(); c.translate(it.x, it.y + 20); S.drawTorch(c, it.torch, G.t + it.x, deep?.fire); c.restore(); } }
      return;
    }
    if (it.k === 6) { const [px, py0] = S.iso(it.o.x, it.o.y), py = py0 - (G.waves.length ? lift(G.waves, it.o.x, it.o.y) : 0); if (crew.length) playerRing(c, it.o, px, py); as(it.o, () => drawPlayer(c, px, py)); return; }
    if (it.k === 10) return drawThing(c, it.o, G, 1);
    const o = it.o, [sx, sy] = S.iso(o.x, o.y);
    c.save(); c.translate(sx, sy - (G.waves.length ? lift(G.waves, o.x, o.y) : 0));
    if (it.k === 8) { drawSpike(c, o); c.restore(); return; }
    if (it.k === 9) { c.globalAlpha = 0.42 * (1 - o.t / o.dur); S.drawHero(c, o.cls, { t: G.t, moving: true, face: o.face, yaw: o.way, atk: 0.5, form: o.form, gear: o.gear }); c.globalAlpha = 1; c.restore(); return; }
    if (it.k === 1) { const alive = o.kind === 'npc' && S.people3D(); if (alive) S.gait(o, G.t); if (S.KEEP[o.kind] && !o.goal && !alive) S.kept(c, o, 1, S.KEEP[o.kind], (c) => S.drawProp(c, o, G.t, G), S.THING); else S.drawProp(c, o, G.t, G); if (o.kind === 'npc' && taleOf(o.id)) S.drawTaleMark(c, G.t + o.x); if (o.id === 'oma' && goal === o) S.goalMark(c, -70, G.t); }
    else if (it.k === 2) drawEnemy(c, o);
    else if (it.k === 3) drawMinion(c, o);
    else if (it.k === 7) drawCorpse(c, o);
    else if (it.k === 4) { if (o.own && crew.length) { const col = heroCol(o.own); S.ell(c, 0, 0, 13, 6.5, S.rgba(col, 0.28), col, 2); } S.drawPickup(c, o, G.t); }
    else { c.translate(0, -16); if (!drawOdd(c, o, G)) S.drawShot(c, o, G.t); }
    c.restore();
  };
  for (const it of list) {
    if (!look) one(it, c);
    else if (it.k !== 0 || solid) look.put(it, one);
    else { look.wall(it); if (it.torch) { c.save(); c.translate(it.x, it.y + 20); S.drawTorch(c, it.torch, G.t + it.x, deep?.fire); c.restore(); } }
  }
  if (look) look.gather();
  for (const o of G.things) drawThing(c, o, G, 2);
  if (look) c = look.layer('glow');
  // effects on top
  fate.drawBeam(c);
  for (const f of G.fx) {
    const k = f.t / f.dur; if (drawForce(c, f)) continue;
    if (f.k === 'p') { const [fx, fy] = S.iso(f.x, f.y); c.globalAlpha = 1 - k; if (f.glow) c.globalCompositeOperation = 'lighter'; if (f.star) S.drawStar(c, fx, fy - f.z, f.size + 1.5, f.color, null); else S.ell(c, fx, fy - f.z, f.size, f.size, f.color, null); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'tongue') { const [ax, ay] = S.iso(f.x, f.y), [bx, by] = S.iso(f.x2, f.y2), q = Math.sin(Math.PI * Math.min(1, k * 1.1 + 0.1)), ex = ax + (bx - ax) * q, ey = ay + (by - ay) * q; S.poly(c, [ax, ay - 24, ex, ey - 14], null, INK, 8, false); S.poly(c, [ax, ay - 24, ex, ey - 14], null, f.color, 5, false); S.ell(c, ex, ey - 14, 6, 5, f.color, INK, 1.4); }
    else if (f.k === 'cut') { const [ax, ay] = S.iso(f.x, f.y), [bx, by] = S.iso(f.x2, f.y2); c.globalAlpha = 1 - k; c.globalCompositeOperation = 'lighter'; S.poly(c, [ax, ay - 16, bx, by - 16], null, f.color, 9 * (1 - k) + 1, false); S.poly(c, [ax, ay - 16, bx, by - 16], null, '#ffffff', 2.5, false); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    else if (f.k === 'hit') { const [fx, fy] = S.iso(f.x, f.y), r = (f.big ? 26 : 15) * (0.4 + k * 0.9), ca = Math.cos(f.a), sa = Math.sin(f.a) * 0.5; const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; S.poly(c, [fx - ca * r * 1.5, fy - f.z - sa * r * 1.5, fx + ca * r * 1.5, fy - f.z + sa * r * 1.5], null, '#ffffff', f.big ? 4 : 2.5, false); S.poly(c, [fx + sa * r, fy - f.z - ca * r * 0.5, fx - sa * r, fy - f.z + ca * r * 0.5], null, '#fff2c0', f.big ? 3 : 2, false); S.glow(c, fx, fy - f.z, r * 1.2, '#fff2c0', 0.7); c.globalAlpha = 1; c.globalCompositeOperation = op; }
    else if (f.k === 'bolt') { const [ax, ay] = S.iso(f.x, f.y), [bx, by] = S.iso(f.x2, f.y2); c.globalAlpha = 1 - k; S.bolt(c, ax, ay - 22, bx, by - 14, f.color, f.seed, 2); c.globalAlpha = 1; }
    else if (f.k === 'slash') {
      c.globalAlpha = 0.8 * (1 - k); c.beginPath();
      for (let i = 0; i <= 8; i++) { const a = f.a - f.arc / 2 + (f.arc * i) / 8, [ax, ay] = S.iso(f.x + Math.cos(a) * f.range * (0.6 + 0.4 * k), f.y + Math.sin(a) * f.range * (0.6 + 0.4 * k)); c.lineTo(ax, ay - 14); }
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = f.color || '#ffffff'; c.lineWidth = 11 * (1 - k * 0.5); c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    } else if (f.k === 'fall') { const [fx, fy] = S.iso(f.x, f.y), q = 1 - k * k; fallingStar(c, fx + q * 74, fy - q * 250, 0.75 + 0.45 * k, f.color, k); }
  }
  if (look) { gatherLights(); look.render(lights, heroes()); c = ctx; c.globalAlpha = 1; danger(c); c.setTransform(look.view()); } else lighting(c);
  c.textAlign = 'center';
  for (const t of G.texts) {
    if (t.t < 0) continue;
    const [tx, ty] = S.iso(t.x, t.y), k = t.t / 0.9, pop = t.big ? 1 + Math.max(0, 0.25 - t.t) * 3 : 1 + (t.n > 1 ? 0.06 * t.n : 0) + (t.pop || 0) * 0.22, up = 46 + k * 34 + (t.row || 0) * 15;
    c.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
    c.font = `800 ${Math.round((t.big ? 21 : 14) * pop)}px "Trebuchet MS", "Segoe UI", sans-serif`;
    c.lineWidth = 4; c.strokeStyle = INK; c.strokeText(t.str, tx + t.ox, ty - up); c.fillStyle = t.color; c.fillText(t.str, tx + t.ox, ty - up);
  }
  c.globalAlpha = 1; if (goal && !ui.blocking()) pointTo(c, goal); if (net.on) for (const h of heroes()) if (h !== mine()) pointTo(c, h, heroCol(h));
  G.mapT -= dt; if (G.mapT <= 0) { G.mapT = 0.3; ui.minimap(G, P, heroes().filter((h) => h !== P), heroCol); }
}
// ------------------------------------------------------------------ lighting
// The scene is drawn fully lit, then covered with darkness that every light source cuts a hole into;
// coloured light is added on top.
let lcv = null, lctx = null;
const LS = 0.5, lights = [], ZONE_COL = { bones: '#6a6250', water: '#2a5a86', steam: '#8aa090', goo: '#5a8a2a', soap: '#a8c8e8', petals: '#6a3a56' };
const THING_LIGHT = { dance: ['#c9a8ff', 190], globe: ['#bfe4ff', 190], coil: ['#ffe86a', 150], cloud: ['#9be8ff', 90], bubble: ['#9be8ff', 200], clock: ['#9be8ff', 110], honey: ['#ffc040', 130], pot: ['#ffe0b0', 110], frog: ['#a8f0a0', 90], bridge: ['#ffd9a0', 120], plant: ['#7ad06a', 90] };
const L_ = (ix, iy, r, col, a = 1, add = 1, brief = false) => { lights.push({ x: ix, y: iy, r, col, a, add, brief }); };
function gatherLights() {
  lights.length = 0;
  const hw = W / 2 / G.zoom + 260, hh = H / 2 / G.zoom + 260, near = (x, y) => Math.abs(x - G.cam.x) < hw && Math.abs(y - G.cam.y) < hh;
  const fl = 1 + Math.sin(G.rt * 11) * 0.025 + Math.sin(G.rt * 23) * 0.02;
  const town = !G.floor;
  for (const P of heroes()) {
  const [px, py] = S.iso(P.x, P.y);
  L_(px, py - 22, (town ? 210 : G.event && G.event.kind === 'dark' ? 165 : G.ink > 0 ? 140 : 270) * fl, '#ffb070', 1, crew.length ? 0.2 : 0.3);
  const wg = S.itemGlow(P.equip.weapon); if (wg && P.equip.weapon.rar >= 2) L_(px + P.face * 24, py - 30, P.equip.weapon.rar === 3 ? 130 : 90, wg, 0.5, 0.45);
  for (const b of P.buffs) if (b.shield && !b.form) L_(px, py - 20, 110, '#9be0ff', 0.5);
  }
  const m = G.map;
  if (!town) {
    const [cx, cy] = camAt().map(Math.floor), R = mate ? 22 : 16, torchCol = deepOf(G.floor)?.light || '#ff9040';
    for (let y = Math.max(0, cy - R); y <= Math.min(m.h - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(m.w - 1, cx + R); x++) {
      const i = y * m.w + x, t = G.torch[i];
      if (!t || !G.explored[i]) continue;
      let air = 1; for (const g of G.gusts) if (Math.hypot(x - g.x, y - g.y) < g.r) air *= 1 - Math.min(0.85, g.k) * (1 - g.t / g.dur) * (0.75 + 0.25 * Math.sin(G.rt * 60 + i)); // a gust makes the flames duck
      const sx = (x - y) * 32 + t * 19, sy = (x + y) * 16 + 4;
      if (near(sx, sy)) L_(sx, sy, 175 * (0.5 + 0.5 * air) * (1 + Math.sin(G.rt * 9 + i) * 0.05), torchCol, 0.85 * air, 0.9 * air);
    }
  }
  if (G.event) fate.glow(L_, ...camAt().map(Math.floor));
  for (const f of G.fx) if (f.k === 'fall') { const [x, y] = S.iso(f.x, f.y), k = f.t / f.dur; if (near(x, y)) L_(x, y, 50 + 110 * k, f.color, 0.15 + 0.5 * k * k, 0.2 + 1.1 * k * k); }
  for (const p of G.props) {
    if (!seen(p.x, p.y)) continue;
    const [x, y] = S.iso(p.x, p.y); if (!near(x, y)) continue;
    switch (p.kind) {
      case 'portal': L_(x, y - 26, 210 + Math.sin(G.rt * 5) * 10, '#4ab0ff', 1, 1.6); break;
      case 'lamp': L_(x, y - 34, p.lit ? 300 * fl : 46, p.lit ? '#ffc870' : '#8a90c0', p.lit ? 1 : 0.6, p.lit ? 1.2 : 0.4); break;
      case 'stairs': if (p.gate) L_(x, y - 30, 150, '#ffb060', 0.8, 0.9); else L_(x, y, 110, '#8a9aff', 0.6, 0.8); break;
      case 'up': if (p.gate) L_(x, y - 34, 140, '#ffb060', 0.7, 0.9); else L_(x, y - 14, 100, '#ffd9a0', 0.55, 0.7); break;
      case 'shrine': if (!p.used) L_(x, y - 16, 150, '#ffd84d', 0.85, 1.2); break;
      case 'camp': L_(x, y - 14, p.used ? 90 : 240 * fl, '#ff9a48', p.used ? 0.4 : 1, 1.2); break;
      case 'page': L_(x, y - 20, 95, '#ffe0a0', 0.7, 0.8); break;
      case 'light': L_(x, y - 30, 260 + Math.sin(G.rt * 6) * 14, p.color, 1, 1.8); break;
      case 'chest': if (!p.open) L_(x, y - 10, 55, '#ffd84d', 0.35, 0.5); break;
      case 'lantern': L_(x, y - 64, 170 + G.lights * 75, '#ffd890', 0.45 + G.lights * 0.11, 0.4 + G.lights * 0.08); break;
      case 'house': L_(x - 33, y - 17, 150, '#ffb040', 0.75, 0.9); break;
      case 'well': L_(x, y - 12, 130, '#8a5aff', 0.7, 1.2); break;
      case 'way': L_(x, y - 34, p.goal ? 210 : 130, p.way === 4 ? '#a8d0ff' : '#ffb060', p.locked ? 0.3 : 0.8, 1); break;
      case 'stall': L_(x, y - 24, 120, '#ffb060', 0.6, 0.6); break;
      case 'npc': if (p.id === 'oma') L_(x + 14, y - 48, 150, '#ffb040', 0.85, 1); else if (p.id === 'krims') L_(x, y - 37, 90, '#ffd84d', 0.6, 0.8); else if (p.id === 'king') L_(x + 22, y - 60, 110, '#b78cff', 0.6, 1); break;
    }
  }
  for (const e of G.enemies) {
    if (e.dead || e.def.prop || !seen(e.x, e.y)) continue;
    const [x, y] = S.iso(e.x, e.y); if (!near(x, y)) continue;
    if (e.boss) L_(x, y - 30, 230, e.def.pcol, e.awake ? 0.85 : 0.5, 1.3);
    else if (e.burnT > 0) L_(x, y - 16, 90, '#ff7a2a', 0.6, 1.1);
    else if (e.elite) L_(x, y - 16, 95, e.mod ? ELITE_MODS[e.mod].col : '#ff7a3a', 0.55, 1);
    else if (e.def.shape === 'puff') L_(x, y - 12, 70, '#ff7a2a', 0.5, 1);
    else if (/^(crystal|shardling|sporecap|ghost|cloud)$/.test(e.def.shape)) L_(x, y - 18, 75, e.def.shape === 'ghost' || e.def.shape === 'cloud' ? '#9be8ff' : e.def.color, 0.45, 0.9);
    else L_(x, y - 16, 34, '#ffffff', 0.22, 0);
  }
  for (const mn of G.minions) { const [x, y] = S.iso(mn.x, mn.y); L_(x, y - 20, 60, '#7af0c0', 0.4, 0.3); }
  for (const s of G.shots) { const [x, y] = S.iso(s.x, s.y); if (near(x, y)) L_(x, y - 16, s.side === 'p' ? (s.explode ? 120 : 75) : 60, s.color, 0.7, 1.4); }
  for (const p of G.pickups) { const [x, y] = S.iso(p.x, p.y); if (!near(x, y)) continue; if (p.kind === 'item') L_(x, y - 12, 80, p.color, 0.7, 1.2); else if (p.kind === 'gold') L_(x, y - 8, 28, '#ffd84d', 0.35, 0.5); else L_(x, y - 8, 42, '#ff2a4a', 0.5, 0.9); }
  for (const z of G.zones) { const [x, y] = S.iso(z.x, z.y); L_(x, y, z.r * 62, z.vis === 'vines' ? '#5ad06a' : z.vis === 'marbles' || z.vis === 'smoke' ? '#aab2c2' : z.vis === 'ice' ? '#9be0ff' : ZONE_COL[z.vis] || '#ff7a2a', z.vis === 'smoke' ? 0.25 : 0.5, z.vis === 'stars' || z.vis === 'flames' ? 1.4 : 0.6); }
  for (const o of G.things) { const q = THING_LIGHT[o.kind]; if (q) { const [x, y] = S.iso(o.x, o.y); L_(x, y - 14, q[1], q[0], 0.55, 0.7); } }
  for (const w of G.warns) { const [x, y] = S.iso(w.x, w.y); L_(x, y, w.r * 70, '#ff3a2a', 0.3 + 0.4 * (w.t / w.delay), 1.2); }
  for (const f of G.flashes) { const [x, y] = S.iso(f.x, f.y), k = 1 - f.t / f.dur; L_(x, y - 14, f.r * (0.6 + 0.4 * k), f.color, k, 2.2 * k, true); }
}
function lighting(c) {
  gatherLights();
  const lw = Math.ceil(W * LS), lh = Math.ceil(H * LS);
  if (!lcv) { lcv = document.createElement('canvas'); lctx = lcv.getContext('2d'); }
  if (lcv.width !== lw || lcv.height !== lh) { lcv.width = lw; lcv.height = lh; }
  const l = lctx, town = !G.floor;
  const sky = G.map.sky, amb = town ? 0.66 - G.lights * 0.075 : sky ? sky[1] : G.ink > 0 ? 0.84 + 0.13 * Math.min(1, G.ink) : G.event ? (G.event.kind === 'dark' ? 0.965 : 0.88) : 0.84;
  l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, lw, lh);
  l.fillStyle = town ? `rgba(8,10,28,${amb})` : sky ? `rgba(${sky[0]},${amb})` : `rgba(4,3,10,${amb})`; l.fillRect(0, 0, lw, lh);
  if (sky) for (let i = 0; i < 4; i++) { // cloud shadows drifting over the land
    const cw = 900, cx = ((i * 520 + G.rt * 16 - G.cam.x) % 2080 + 2080) % 2080 - 500, cy = ((i * 397 - G.cam.y) % 1300 + 1300) % 1300 - 300, x = cx * LS, y = cy * LS, r = cw * 0.5 * LS;
    const g = l.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${sky[0]},0.26)`); g.addColorStop(0.6, `rgba(${sky[0]},0.16)`); g.addColorStop(1, `rgba(${sky[0]},0)`); l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
  }
  l.globalCompositeOperation = 'destination-out';
  const X = (ix) => (ix - G.cam.x) * G.zoom + W / 2, Y = (iy) => (iy - G.cam.y) * G.zoom + H / 2 + 20;
  for (const q of lights) {
    const x = X(q.x) * LS, y = Y(q.y) * LS, r = q.r * G.zoom * LS;
    const g = l.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${q.a})`); g.addColorStop(0.45, `rgba(0,0,0,${q.a * 0.62})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // vignette
  l.globalCompositeOperation = 'source-over';
  const vg = l.createRadialGradient(lw / 2, lh / 2, Math.min(lw, lh) * 0.35, lw / 2, lh / 2, Math.hypot(lw, lh) * 0.56);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, sky ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.6)'); l.fillStyle = vg; l.fillRect(0, 0, lw, lh);
  c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.drawImage(lcv, 0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  for (const q of lights) {
    if (!q.add) continue; let m = 0; for (const o of lights) if (o.add && o !== q && Math.abs(o.x - q.x) + Math.abs(o.y - q.y) < 90) m++; // many on one spot share the brightness instead of burning it white
    const x = X(q.x), y = Y(q.y), r = q.r * G.zoom * 0.8;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, S.rgba(q.col, (Math.min(0.5, 0.2 * q.a * q.add) * (sky ? 0.3 : 1)) / (1 + m * 0.45))); g.addColorStop(1, S.rgba(q.col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'source-over';
  if (sky) { // weather, wrapped around the screen and moving with the ground
    const k = sky[2], n = k === 'rain' ? 70 : k === 'snow' ? 80 : 26, t = G.rt;
    for (let i = 0; i < n; i++) {
      const vx = k === 'rain' ? 60 : k === 'dust' ? 40 : Math.sin(i) * 14 + 10, vy = k === 'rain' ? 620 : k === 'snow' ? 55 + (i % 5) * 14 : -6 - (i % 4) * 3;
      const x = (((i * 197.3 + t * vx + Math.sin(t + i) * 10 - G.cam.x * G.zoom) % W) + W) % W, y = (((i * 131.7 + t * vy - G.cam.y * G.zoom) % H) + H) % H;
      if (k === 'rain') { c.strokeStyle = 'rgba(190,215,240,0.32)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.6, y - 15); c.stroke(); }
      else { c.fillStyle = k === 'snow' ? 'rgba(255,255,255,0.75)' : k === 'spore' ? 'rgba(220,150,240,0.55)' : k === 'pollen' ? 'rgba(255,240,170,0.5)' : 'rgba(230,220,200,0.35)'; c.beginPath(); c.arc(x, y, k === 'snow' ? 1.3 + (i % 3) * 0.7 : 1.5, 0, TAU); c.fill(); }
    }
  }
  if (G.cold > 0.02) { c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(90,120,150,${(0.7 * G.cold).toFixed(3)})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(60,110,170,${(0.13 * G.cold).toFixed(3)})`; c.fillRect(0, 0, W, H); }
  danger(c); c.restore();
}
/** The screen edges pulse red when health is low or the hero was just hit. */
function danger(c) {
  const lost = heroes().every((h) => h.dead);
  if (cvs.classList.contains('dead') !== lost) cvs.classList.toggle('dead', lost);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const here = net.on ? [mine()] : heroes(), low = here.every((h) => h.dead) ? 0.8 : Math.max(G.hurtFlash * 0.5, here.some((h) => !h.dead && h.hp < h.maxHp * 0.35) ? 0.3 + Math.sin(G.rt * 6) * 0.12 : 0);
  if (low > 0.01) { const rg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.55); rg.addColorStop(0, 'rgba(120,0,10,0)'); rg.addColorStop(1, `rgba(150,0,14,${low})`); c.fillStyle = rg; c.fillRect(0, 0, W, H); }
}
/** With several players everyone stands on a ring of their colour; for the fallen it shows how far the rescue is. */
export const HERO_COL = ['#ffb040', '#5ab0ff', '#7ee58a', '#e58ae0'];
const heroCol = (h) => HERO_COL[h.nr ?? (h === lead ? 0 : 1)];
function playerRing(c, h, px, py) {
  const col = heroCol(h);
  c.globalAlpha = 0.75; S.ell(S.under(c), px, py, 17, 8, null, col, 2.2); c.globalAlpha = 1;
  if (net.on && h !== mine()) { c = S.over(c); const s = (h.tag || h.name || Lone(CLASSES[h.cls].name)) + (h.lost || lost(h) ? ' 📡' : ''); c.font = '700 11px "Trebuchet MS","Segoe UI",sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = INK; c.strokeText(s, px, py - 66); c.fillStyle = col; c.fillText(s, px, py - 66); c.save(); c.translate(px, py); hpBar(c, -62, h.hp / h.maxHp, 30, h.dead ? '#8a8a94' : '#ff6b7a'); c.restore(); }
  if (h.dead) { c.lineWidth = 5; c.strokeStyle = 'rgba(10,8,14,0.7)'; c.beginPath(); c.ellipse(px, py, 34, 17, 0, 0, TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#7ee58a'; c.beginPath(); c.ellipse(px, py, 34, 17, 0, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, Math.max(0.02, h.rev || 0))); c.stroke(); }
}
function drawPlayer(c, px, py) {
  if (P.box === 'none') return;
  c.save(); c.translate(px, py); if (P.zT > 0) c.translate(0, -Math.sin((P.zT / 0.3) * Math.PI) * 16);
  if (P.box) { S.shadow(c, 16); drawLook(c, { look: P.box, face: P.face, t: G.t, flash: 0 }, G); c.restore(); return; }
  if (B('under')) { S.ell(c, 0, 0, 17, 8, '#4a3a2c', INK, 1.5); S.ell(c, -5, -4, 8, 5, '#6a543e', INK, 1.2); S.ell(c, 5, -3, 9, 5, '#5a4634', INK, 1.2); c.restore(); return; }
  const form = curForm();
  for (const b of P.buffs) if (b.shield && !b.form) { c.globalAlpha = 0.5; S.ell(c, 0, -20, 24, 30, 'rgba(155,224,255,0.25)', '#9be0ff', 3); c.globalAlpha = 1; }
  if (B('invuln') || P.dead || B('spirit')) c.globalAlpha = G.look ? 0.66 : 0.45; if (B('stealth')) c.globalAlpha = G.look ? 0.4 : 0.22;
  if (B('ghost') && !B('invuln')) c.translate(0, -20 + Math.sin(G.t * 3) * 3);
  if (P.hurtT > 0) c.translate(Math.sin(G.rt * 90) * 2, 0);
  const solid = S.people3D(), way = solid && S.gait(P, G.rt, null, Math.atan2(P.dirx, P.diry)); // the model turns and falls by itself
  if (P.dead && solid) { P.fell = P.fell || G.rt; } else P.fell = 0;
  if (P.dead && !solid) { c.rotate(Math.PI / 2 * 0.9); c.translate(-14, 4); }
  if (P.chillT > 0) S.ell(c, 0, 0, 17, 8, 'rgba(155,224,255,0.2)', '#9be0ff', 2);
  if (P.poisT > 0) S.ell(c, 0, 0, 19, 9, null, '#8fe04a', 2);
  if (P.burnT > 0) { const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; S.glow(c, 0, -18, 28, '#ff7a2a', 0.5); c.globalCompositeOperation = op; }
  if (P.leap) { const q = P.leap.t / P.leap.dur, z = Math.sin(Math.PI * q) * P.leap.h; S.shadow(c, 13 * (1 - z / 220)); c.translate(0, -z); c.rotate((q - 0.5) * 0.5 * P.face); }
  if (P.dash && P.dash.air) c.translate(0, -Math.sin(Math.PI * (1 - Math.max(0, P.dash.left) / P.dash.len)) * 26);
  if (P.dash && P.dash.air) { c.translate(0, -18); c.rotate(-0.7 * P.face); c.translate(0, 18); }
  if (P.dash && P.dash.roll) { c.translate(0, -16); c.rotate((1 - P.dash.left / 3.2) * TAU * P.face); c.translate(0, 16); }
  const lv = P.lvlT > 0 ? P.lvlT / 1.8 : 0;
  if (lv > 0) { // pillar of fire behind the hero
    const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
    const c0 = c; c = S.lit(c); c.globalCompositeOperation = 'lighter'; const w = 26 * Math.min(1, lv * 2.2) * (1 + Math.sin(G.rt * 40) * 0.08), g = c.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, 'rgba(255,150,40,0)'); g.addColorStop(0.5, 'rgba(255,225,150,' + (0.75 * Math.min(1, lv * 1.6)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,150,40,0)');
    c.fillStyle = g; c.fillRect(-w, -620, w * 2, 626);
    S.ell(c, 0, 0, 34 * (1.6 - lv), 16 * (1.6 - lv), 'rgba(255,190,80,' + (0.45 * lv).toFixed(3) + ')', null); c.globalCompositeOperation = 'source-over'; c = c0;
    c.globalCompositeOperation = op;
    const sc = 1 + Math.sin(Math.min(1, (1 - lv) * 3) * Math.PI) * 0.28; c.scale(sc, sc);
  }
  const wh = P.whirl ? Math.cos((P.whirl.dur - P.whirl.t) * 37) : 1;
  if (form === 'bone') S.drawCreature(c, 'skelly', '#fff', P.moving || P.atk > 0 ? G.t : G.t * 0.15, { scale: 1.9, face: P.face, yaw: way ? way.a : undefined, go: way || undefined, moving: P.moving, atk: P.atk > 0 ? 1 - P.atk : 0, extra: S.GIANT });
  else S.drawHero(c, P.cls, { yaw: way ? way.a : undefined, go: way || undefined, dead: P.dead && solid ? Math.min(1, (G.rt - P.fell) / 0.8) : undefined, whirl: P.whirl ? (P.whirl.dur - P.whirl.t) * 2.6 : undefined, leap: P.leap || (P.dash && P.dash.air), hurt: P.hurtT > 0.12 ? P.hurtT * 3 : 0, slam: P.slamT > 0 ? 1 - P.slamT / 0.42 : 0, combo: P.combo, t: G.t, moving: P.moving && !P.whirl, face: P.whirl ? (Math.abs(wh) < 0.25 ? 0.25 * Math.sign(wh || 1) : wh) : P.face, atk: P.atk > 0 ? 1 - P.atk : 0, form, gear: P.equip });
  if (lv > 0) { const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, lv * 1.5) * 0.4; S.glow(c, 0, -22, 40, '#ffc850', 0.8); c.globalAlpha = 1; c.globalCompositeOperation = op; }
  c.restore();
}
function hpBar(c, y, k, w, col) { c = S.over(c); c.fillStyle = INK; c.fillRect(-w / 2 - 1.5, y - 1.5, w + 3, 7); c.fillStyle = '#3a2540'; c.fillRect(-w / 2, y, w, 4); c.fillStyle = col; c.fillRect(-w / 2, y, w * clamp(k, 0, 1), 4); }
/** A corpse is painted once: the creature without any light in it, grey and cold. */
const corpseArt = new Map();
function corpseSprite(shape, color) {
  const k = shape + color; let v = corpseArt.get(k); if (v) return v;
  if (corpseArt.size > 80) corpseArt.clear();
  v = document.createElement('canvas'); v.width = v.height = 192; const c = v.getContext('2d');
  c.translate(96, 140); c.scale(2, 2); S.drawCreature(c, shape, color, 0, {}); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, 192, 192); // no colour left
  c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(26,20,24,0.62)'; c.fillRect(0, 0, 192, 192); // and no glow
  // cut the outline back out: the fills above covered the whole square
  const o = document.createElement('canvas'); o.width = o.height = 192; const q = o.getContext('2d'); q.translate(96, 140); q.scale(2, 2); S.drawCreature(q, shape, color, 0, {});
  c.globalCompositeOperation = 'destination-in'; c.drawImage(o, 0, 0);
  corpseArt.set(k, v); return v;
}
function drawCorpse(c, b) {
  const a = Math.min(1, (16 - b.t) / 2);
  if (S.modelled(b.shape) && b.shape !== 'dummy') {
    c.globalAlpha = a; if (b.rest) S.ell(c, 0, 1, 15 * b.sc, 7 * b.sc, 'rgba(60,8,14,0.55)', null); else S.shadow(c, 10 * b.sc); const own = S.lies(b.shape); b.at ??= G.t; c.translate(0, -b.z); c.globalAlpha = a * (b.rest ? 0.86 : 1);
    if (!b.rest || !own) { if (b.rest) c.scale(1, 0.62); c.translate(0, -11 * b.sc); c.rotate(own ? b.rot * 0.7 : b.rot); c.translate(0, 11 * b.sc); }
    S.figure(c, b.shape, b.color, 0, { scale: b.sc, face: b.face || 1, yaw: b.yaw, dead: own ? Math.min(1, (G.t - b.at) * 1.6) : 0, grey: true, dark: true }); c.globalAlpha = 1; return;
  } c.globalAlpha = a;
  if (b.rest) S.ell(c, 0, 1, 15 * b.sc, 7 * b.sc, 'rgba(60,8,14,0.55)', null); else S.shadow(c, 10 * b.sc);
  c.globalAlpha = a * (b.rest ? 0.72 : 1);
  c.save(); c.translate(0, -b.z); if (b.rest) c.scale(1, 0.6); // flat on the ground
  c.translate(0, -(b.rest ? 4 : 11) * b.sc); c.rotate(b.rot); c.translate(0, 11 * b.sc); c.scale(b.sc * (b.face || 1) * 0.5, b.sc * 0.5);
  c.drawImage(corpseSprite(b.shape, b.color), -96, -140); c.restore(); c.globalAlpha = 1;
}
/** The hero this one has its eyes on. */
const nearest = (e) => { let b = null, q = 1e9; for (const h of heroes()) if (!h.dead) { const d = Math.hypot(h.x - e.x, h.y - e.y); if (d < q) { q = d; b = h; } } return b; };
function drawEnemy(c, e) {
  const d = e.def, sc = e.r / 0.36, mod = e.mod && ELITE_MODS[e.mod];
  const g = S.under(c); if (e.elite) S.ell(g, 0, 0, e.r * 50, e.r * 24, 'rgba(200,40,40,0.25)', mod ? mod.col : '#ffb84d', 2);
  if (e.curseT > 0) S.ell(g, 0, 0, e.r * 40, e.r * 19, 'rgba(120,60,200,0.25)', EL.curse, 1.5);
  if (d.shape !== 'pot') { S.shadow(c, e.r * 34); if (!e.elite) S.ell(g, 0, 0, e.r * 38, e.r * 18, null, e.awake ? 'rgba(255,84,66,0.75)' : 'rgba(255,150,120,0.3)', 1.6); }
  c.save();
  if (e.liftT > 0) c.translate(0, -(e.z || 0)); else if (e.zT > 0) c.translate(0, -Math.abs(Math.sin(G.t * 9 + e.x)) * 8);
  if (e.charmT > 0 && e.strings) for (let i = -1; i < 2; i++) S.poly(c, [i * 9, -18 * sc, i * 5 + Math.sin(G.t * 5) * 4, -170], null, 'rgba(230,215,255,0.65)', 1, false);
  if (d.fly) c.translate(0, -9 + Math.sin(e.t * 4) * 3);
  if (e.state === 'wind' && !S.modelled(d.shape)) c.translate(e.face * 6, -3);
  if (e.state === 'cwind') c.translate(Math.sin(G.rt * 70) * 2.5, 0);
  const sq = e.sq || 0; c.scale(1 + sq * 0.26, 1 - sq * 0.2);
  if (sq > 0 && e.hx != null) c.translate((e.hx - e.hy) * sq * 5, 0);
  if (e.stag > 0 && !(e.frzT > 0)) { c.translate(0, -11 * sc); c.rotate(Math.sin(G.rt * 26) * 0.22); c.translate(0, 11 * sc); }
  if (e.hexT > 0) { c.save(); c.scale(1.5, 1.5); S.drawProp(c, { kind: 'hen', x: 0, y: 0, face: e.face, run: 1, t: e.t }, G.t * 1.6 + e.x, G); c.restore(); }
  else { // a pack of the same kind shares four pictures, each in another phase, and whoever looks the other way is their mirror image; whoever is one of a kind has its own
    const still = e.stunT > 0 || e.sleepT > 0, n = e.hx0 == null ? -1 : Math.abs(Math.floor(e.hx0 * 7 + e.hy0 * 13)) % 4, t = still ? 0 : n < 0 ? e.t : G.t + n * 1.7;
    if (S.modelled(d.shape)) {
      const foe = e.awake && !(e.fearT > 0) ? nearest(e) : null, q = S.gait(e, G.t, foe), since = G.t - q.hit, atk = e.state === 'wind' ? 0.45 * (1 - Math.max(0, e.st) / 0.3) : e.state === 'cwind' ? 0.28 : since < 0.4 ? 0.45 + since * 1.35 : 0, o = { scale: sc, face: e.face, yaw: q.a, go: q, moving: q.v > 0.35 && !q.push, atk: still ? 0 : atk, still };
      S.figure(c, d.shape, d.color, still ? 0 : e.t, o); if (e.flash > 0) { const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = e.flash * 0.75; S.figure(c, d.shape, d.color, still ? 0 : e.t, { ...o, dark: true }); c.globalAlpha = 1; c.globalCompositeOperation = op; }
    } else { c.save(); c.scale(e.face, 1); S.kept(c, n < 0 && !still ? e : [d.shape, d.color, Math.round(sc * 9), still ? 's' : n].join(), sc * S.towerOf(d.shape), e.awake ? 26 : 60, (c) => S.drawCreature(c, d.shape, d.color, t, { scale: sc })); c.restore(); }
  }
  if (e.voodoo > 0) for (let i = 0; i < 4; i++) S.poly(c, [Math.cos(i * 1.7) * 16 * sc, -14 * sc + Math.sin(i * 1.7) * 15 * sc, Math.cos(i * 1.7) * 5 * sc, -14 * sc + Math.sin(i * 1.7) * 5 * sc], null, '#e8d8ff', 1.8, false);
  if (e.frzT > 0) { c.globalAlpha = 0.62; S.poly(c, [-13 * sc, 0, -15 * sc, -22 * sc, -6 * sc, -37 * sc, 7 * sc, -38 * sc, 15 * sc, -24 * sc, 13 * sc, 0], '#bfeaff', '#eafaff', 1.5); c.globalAlpha = 0.8; S.poly(c, [-8 * sc, -6 * sc, -4 * sc, -30 * sc], null, '#ffffff', 1.5, false); S.poly(c, [4 * sc, -10 * sc, 8 * sc, -26 * sc], null, '#ffffff', 1, false); c.globalAlpha = 1; }
  if (e.burnT > 0) { const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; S.glow(c, 0, -14 * sc, 22 * sc, '#ff7a2a', 0.5 + Math.sin(G.rt * 18) * 0.15); c.globalCompositeOperation = op; }
  if (e.poisT > 0) { c.globalAlpha = 0.25; S.ell(c, 0, -13 * sc, 12 * sc, 13 * sc, e.poisC, null); c.globalAlpha = 1; }
  if (e.flash > 0 && !S.modelled(d.shape)) { c.globalAlpha = e.flash * 0.55; S.ell(c, 0, -13 * sc, 13 * sc, 14 * sc, '#ffffff', null); c.globalAlpha = 1; }
  c.restore();
  const top = -(e.boss ? 52 : 34) * sc - (d.fly ? 9 : 0);
  if (e.vulnT > 0) S.ell(S.under(c), 0, 0, e.r * 44, e.r * 21, null, '#ff9a5a', 1.6);
  if (e.slowT > 0) S.ell(S.under(c), 0, 0, e.r * 34, e.r * 15, null, '#9be0ff', 2);
  c = S.over(c);
  if (e.state === 'cwind') { c.font = '800 20px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText('!', 0, top - 4); c.fillStyle = '#ff5a6e'; c.fillText('!', 0, top - 4); }
  if (e.stunT > 0) for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2.1; S.drawStar(c, Math.cos(a) * 12, top + 4 + Math.sin(a) * 4, 4, '#ffe14d', INK, 4); }
  if (e.sleepT > 0) { c.font = '700 13px "Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#b8c8ff'; for (let i = 0; i < 3; i++) { const q = (G.t * 0.6 + i / 3) % 1; c.globalAlpha = 1 - q; c.fillText('z', 8 + q * 10, top + 6 - q * 22); } c.globalAlpha = 1; }
  if (e.weakT > 0) { c.font = '700 11px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#b8a8e8'; c.fillText('▼', -13 * sc, top + 8); }
  if (!e.boss && !d.prop && e.hp < e.maxHp) hpBar(c, top, e.hp / e.maxHp, e.champ ? 56 : e.elite ? 40 : 28, e.elite ? '#ffd84d' : '#ff6b7a');
  if (e.elite && e.awake) { c.font = (e.champ ? '700 12px' : '700 10px') + ' "Trebuchet MS","Segoe UI",sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = INK; const nm = e.nem ? Lone(GR.nameOf(e.nem)) : Lone(d.name), big = e.nem || e.champ; if (e.nem) { c.font = '700 13px "Trebuchet MS","Segoe UI",sans-serif'; medals(c, top - 21, e.nem.n); } c.strokeText(nm, 0, top - 6); c.fillStyle = mod ? mod.col : '#ffb84d'; c.fillText(nm, 0, top - 6); const z = big ? 17 : 14; let sx = -c.measureText(nm).width / 2 - 3; for (const id of [mod && mod.sign, big && 'bone']) if (id) { sx -= z; seal(c, id, sx, top - 5 - z * 0.8, z); } }
  if (e.curseT > 0) seal(c, 'bone', 12 * sc - 7, top - 3, 14);
}
/** A falling star: a white-hot stone in front, a tail of flame behind it that tapers off along the way it came. */
function fallingStar(c, x, y, s, col, k) {
  const ux = 0.284, uy = -0.959, len = 78 * s * Math.min(1, 0.35 + k * 1.6); c.save(); c.globalCompositeOperation = 'lighter';
  for (const [w, l, cc, a] of [[9, 1, col, 0.5], [5.5, 0.72, col, 0.75], [2.6, 0.45, '#fff4d0', 0.95]]) {
    const r = w * s, ex = x + ux * len * l + Math.sin(G.t * 40 + x) * 2, ey = y + uy * len * l, g = c.createLinearGradient(x, y, ex, ey); g.addColorStop(0, S.rgba(cc, a)); g.addColorStop(1, S.rgba(cc, 0)); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - uy * r, y + ux * r); c.quadraticCurveTo(x - ux * r * 1.7, y - uy * r * 1.7, x + uy * r, y - ux * r); c.lineTo(ex, ey); c.closePath(); c.fill();
  }
  S.glow(c, x, y, 26 * s, col, 0.8); c.restore(); S.ell(c, x, y, 4.6 * s, 5 * s, '#fff6dc', null);
}
const seals = new Map();
/** A carved sign, painted into the world. The first time it is only ordered; a moment later it is there. */
function seal(c, id, x, y, z) {
  let im = seals.get(id); if (!im) { if (typeof Image === 'undefined') return; im = new Image(); im.src = glyph(id); seals.set(id, im); }
  if (im.complete && im.naturalWidth) c.drawImage(im, x, y, z, z);
}
/** One little star for every hero it has on its conscience. It is always the same hero. */
function medals(c, y, n) { n = Math.min(5, n); for (let i = 0; i < n; i++) S.drawStar(c, (i - (n - 1) / 2) * 11, y, 5, '#ffd84d', INK, 5); }
const BEASTLY = { bhound: 'bhound', lampghost: 'lampghost', feaster: 'feaster', gcrow: 'gcrow' };
function drawMinion(c, m) {
  if (m.ally) {
    const f = m.f, down = m.downT > 0;
    c.save(); if (down) { c.translate(0, -8); c.rotate(-Math.PI / 2 * m.face); c.translate(0, 14); c.globalAlpha = 0.75; }
    if (f.beast) { S.shadow(c, 10); if (m.atk > 0) c.translate(m.face * 5 * m.atk, 0); S.drawCreature(c, f.beast, f.tint, m.t, { scale: 0.8, face: m.face, yaw: S.gait(m, G.t).a, go: S.gait(m, G.t), moving: m.mv }); }
    else { c.scale(0.94, 0.94); S.drawHero(c, f.look, { pal: S.palOf(m.ally), t: m.t, moving: !down && m.mv, face: m.face, yaw: S.gait(m, G.t).a, go: S.gait(m, G.t), atk: m.atk > 0 ? 1 - m.atk : 0 }); }
    c.restore(); c = S.over(c);
    if (down) { c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffe14d'; c.fillText('💫 ' + Math.ceil(m.downT), 0, -26); return; }
    if (m.hp < m.maxHp * 0.98) hpBar(c, -56, m.hp / m.maxHp, 26, '#7ee58a');
    if (m.sayT > 0) {
      c.font = '600 12px "Trebuchet MS","Segoe UI",sans-serif'; c.textAlign = 'center';
      const words = pick(m.say).split(' '), ls = ['']; for (const w of words) { const q = ls[ls.length - 1]; if (c.measureText(q + ' ' + w).width > 150 && q) ls.push(w); else ls[ls.length - 1] = q ? q + ' ' + w : w; }
      const w = Math.max(...ls.map((s) => c.measureText(s).width)) + 16, h = ls.length * 15 + 9, y = -64 - h;
      c.globalAlpha = Math.min(1, m.sayT * 2); c.fillStyle = '#e8dcc0'; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-w / 2, y, w, h, 5); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-5, y + h - 1); c.lineTo(0, y + h + 7); c.lineTo(5, y + h - 1); c.fill(); c.fillStyle = '#2a2018'; ls.forEach((s, i) => c.fillText(s, 0, y + 16 + i * 15)); c.globalAlpha = 1;
    }
    return;
  }
  if (m.look || m.type === 'tiger' || m.type === 'fox') { if (m.rise > 0) c.globalAlpha = 0.3; if (m.atk > 0) c.translate(m.face * 6 * m.atk, 0); drawLook(c, m, G); c.globalAlpha = 1; if (m.hp < m.maxHp) hpBar(c, m.type === 'tiger' ? -44 : -52, m.hp / m.maxHp, 24, '#7ee58a'); return; }
  if (m.rise > 0) { // the ground gives it back bit by bit
    const q = clamp(1 - m.rise / m.dur, 0, 1), H0 = m.def.slam ? 74 : 40; if (m.type === 'shadow') c.globalAlpha = q * 0.6;
    S.ell(c, 0, 0, 15 * (m.def.slam ? 1.9 : 1), 7 * (m.def.slam ? 1.9 : 1), 'rgba(8,5,8,0.7)', null); c.beginPath(); c.rect(-70, -140, 140, 143); c.clip(); c.translate(Math.sin(G.rt * 55) * 1.3 * (1 - q), (1 - q) * H0);
    if (m.type === 'shadow') S.drawHero(c, 'ninja', { t: m.t, face: m.face }); else S.drawCreature(c, BEASTLY[m.type] || 'skelly', '#fff', m.t * 0.4, { scale: m.def.slam ? 1.9 : 0.95, face: m.face, yaw: S.gait(m, G.t).a, extra: BEASTLY[m.type] ? null : m.def.slam ? S.GIANT : m.horde ? S.buried(m.seed) : null }); c.globalAlpha = 1; return;
  }
  if (m.atk > 0 && m.ha != null) { const q = Math.sin(Math.min(1, m.atk) * Math.PI) * (m.def.slam ? 6 : 11); c.translate((Math.cos(m.ha) - Math.sin(m.ha)) * q, (Math.cos(m.ha) + Math.sin(m.ha)) * q * 0.5 - q * 0.5); }
  const go3 = S.gait(m, G.t, null, m.atk > 0 && m.ha != null ? Math.atan2(Math.cos(m.ha), Math.sin(m.ha)) : null), way = go3.a;
  if (m.type === 'shadow') { c.globalAlpha = 0.6; S.drawHero(c, 'ninja', { t: m.t, moving: true, face: m.face, yaw: way, go: go3, atk: m.atk > 0 ? 1 - m.atk : 0 }); c.globalAlpha = 1; }
  else { const other = BEASTLY[m.type], sc = m.type === 'bonegiant' ? 1.9 : (0.88 + (m.seed || 0) * 0.16) * (other ? 1.08 * (m.sc || 1) : 1); S.shadow(c, 11 * sc); if (m.rage > 0) { c.globalAlpha = Math.min(1, m.rage) * 0.7; S.ell(c, 0, 0, 13 * sc, 6 * sc, null, '#7af0c0', 1.8); S.glow(c, 0, -20 * sc, 20 * sc, '#7af0c0', 0.35); c.globalAlpha = 1; } c.save(); if (m.lp) c.translate(0, -Math.sin(Math.PI * Math.min(1, m.lp.t / m.lp.d)) * 26); c.scale(1 + m.flash * 0.15, 1 - m.flash * 0.1); const go = m.mv || m.atk > 0 || m.def.fly, gear = m.horde ? Math.floor(m.seed * 6) : -1; if (S.modelled(other || 'skelly')) S.figure(c, other || 'skelly', '#fff', G.t + (m.seed || 0) * 7, { scale: sc, face: m.face, yaw: way, go: go3, moving: go3.v > 0.35 && !go3.push, atk: m.atk > 0 ? 1 - Math.min(1, m.atk) : 0, extra: other ? null : m.type === 'bonegiant' ? S.GIANT : m.horde ? S.buried(m.seed) : null }); else { c.scale(m.face, 1); if (other) S.kept(c, [m.type, gear, !!go].join(), sc, go ? 26 : 60, (c) => S.drawCreature(c, other, '#fff', (G.t + gear * 1.3) * (go ? 1 : 0.3), { scale: sc })); else S.kept(c, [m.type, gear, !!go].join(), sc, go ? 26 : 60, (c) => { S.drawCreature(c, 'skelly', '#fff', (G.t + gear * 1.3) * (go ? 1 : 0.12), { scale: sc }); if (m.horde) S.wardenGear(c, m.seed, sc, sc, G.t + gear * 1.5); }); } c.restore(); if (m.hp < m.maxHp * (m.horde ? 0.6 : 1)) hpBar(c, -36 * sc, m.hp / m.maxHp, 24, '#7ee58a'); }
}

// ------------------------------------------------------------------ shop / inventory actions
export function equip(item) {
  const i = P.inv.indexOf(item); if (i < 0) return;
  const old = P.equip[item.slot];
  P.inv.splice(i, 1); if (old) P.inv.push(old);
  P.equip[item.slot] = item;
  const k = P.hp / P.maxHp; recalc(); P.hp = Math.max(1, Math.round(P.maxHp * k));
  sfx('item'); save();
}
export function sell(item) { const i = P.inv.indexOf(item); if (i < 0) return; P.inv.splice(i, 1); P.gold += itemPrice(item); sfx('gold'); save(); }
/** Sells several things at once and returns the gold they brought. Only what is really in the backpack counts. */
export function sellMany(ids) {
  const out = P.inv.filter((q) => ids.has(q.id)); if (!out.length) return 0;
  const sum = out.reduce((a, q) => a + itemPrice(q), 0);
  P.inv = P.inv.filter((q) => !ids.has(q.id)); P.gold += sum; sfx('gold'); save(); return sum;
}
export function pasUp(j) { if (P.points <= 0 || P.pas[j] >= PASSIVE_MAX) return sfx('no'); P.points--; P.pas[j]++; const hp = P.hp / P.maxHp; recalc(); P.hp = Math.max(P.hp, Math.round(P.maxHp * hp)); sfx('level'); save(); }
export const respecCost = () => 40 * P.level;
export function respec() {
  const spent = P.ranks.reduce((a, r) => a + Math.max(0, r - 1), 0) + P.pas.reduce((a, r) => a + r, 0);
  if (!spent || P.gold < respecCost()) return sfx('no');
  P.gold -= respecCost(); P.points += spent; P.ranks = P.ranks.map((r) => (r ? 1 : 0)); P.pas = [0, 0, 0]; recalc(); sfx('chest'); save();
}
export function rankUp(i) { if (P.points <= 0 || !P.ranks[i] || P.ranks[i] >= MAX_RANK) return sfx('no'); P.points--; P.ranks[i]++; sfx('level'); save(); }
export function buyPotion() {
  const price = potionPrice(P.maxFloor);
  if (P.potions >= POTION_MAX) return ui.toast(tr('potfull'));
  if (P.gold < price) { sfx('no'); return ui.toast(tr('nogold')); }
  P.gold -= price; P.potions++; sfx('potion'); save();
}
export function buyBag(slot) {
  const price = bagPrice(P.level);
  if (P.inv.length >= INV_MAX) return ui.toast('🎒 ' + tr('bagfull'));
  if (P.gold < price) { sfx('no'); return ui.toast(tr('nogold')); }
  P.gold -= price;
  const it = rollItem(rnd, Math.round(tierOf(P.maxFloor)), P.cls, { slot, luck: 0.6, have: haves(P) });
  P.inv.push(it); sfx('chest'); save();
  return it;
}
/** What Krimm keeps under the counter: a legendary item for the slot the hero names. */
export const orderOpen = () => P.maxFloor > FLOORS_PER_ACT;
export const tierNow = () => Math.round(tierOf(Math.max(1, P.maxFloor)));
export function buyOrder(slot) {
  const lv = tierNow(), price = orderPrice(lv); if (!orderOpen()) return;
  if (P.inv.length >= INV_MAX) return ui.toast('🎒 ' + tr('bagfull'));
  if (P.gold < price) { sfx('no'); return ui.toast(tr('nogold')); }
  P.gold -= price; const it = rollItem(rnd, lv, P.cls, { slot, minRar: 3, have: haves(P) }); P.inv.push(it); sfx('streak'); save(); return it;
}
/** Brings a legendary item the hero wears up to today's level. */
export function buyTemper(slot) {
  const it = P.equip[slot], lv = tierNow(); if (!it || it.rar !== 3 || it.ilvl >= lv) return;
  const price = temperPrice(it, lv); if (P.gold < price) { sfx('no'); return ui.toast(tr('nogold')); }
  P.gold -= price; temper(it, lv); recalc(); sfx('clang'); save(); return it;
}
export function setSetting(k, v) { G.settings[k] = v; setVolume(G.settings); save(); }
/** k: 'sound' or 'music', n: 0 (off) to 10. */
export function setVol(k, n) { n = clamp(n, 0, 10); G.settings[k] = n > 0; if (n) G.settings[k + 'Vol'] = n; setVolume(G.settings); save(); }
/** Which piece belongs to this moment. */
const ACT_MUSIC = ['cellar', 'grotto', 'mines', 'library', 'castle'];
function tune() {
  if (G.mode !== 'play' || !P) return 'title'; if (!G.floor || G.map.yard) return lead.town ? 'town1' : 'town';
  const a = actOfFloor(G.floor); return G.boss && G.boss.awake && !G.boss.dead ? 'boss' + a : ACT_MUSIC[a];
}
export function changeLang(l) { setLang(l); document.documentElement.lang = l; net.language(); save(); }
export const nameOf = (item) => itemName(item, getLang());

// ------------------------------------------------------------------ input + boot
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
  G.zoom = G.zoomBase = clamp(Math.min(W, H) / 520, 0.72, 1.5);
}
let press = null; // a mouse button or finger that has just gone down: let go at once, it is a click
let lastPad = -1;
/** Controllers: menus when one is open, otherwise the hero they belong to. */
function pollPads(dt) {
  const n = padList.length; padList = readPads(dt);
  if (n !== padList.length) ui.padsChanged(padList.length);
  for (const h of heroes()) h.pad = null;
  for (const p of padList) {
    if (p.used) { lastPad = p.i; unlockAudio(); if (!document.body.classList.contains('pad')) document.body.classList.add('pad'); }
    if (G.mode === 'play' && ui.blocking() && !ui.allows(padHero(p.i) === mate)) { p.lock = true; if (Object.values(BTN).some((b) => p.hit(b))) ui.busy(); continue; } // the other player has a menu open
    if (G.mode !== 'play' || ui.blocking()) { p.lock = true; ui.pad(p); continue; } // a button that closed a menu must be let go before it does anything else
    const h = padHero(p.i);
    if (p.used && h.aim !== 'pad') { h.aim = 'pad'; setTouch(false); }
    const atk = !p.lock && (p.now[BTN.RT] || (p.now[BTN.A] && (!h.near || fighting(h)))), old = h.pad;
    if (!old || Math.hypot(p.x, p.y) + Math.hypot(p.ax, p.ay) > Math.hypot(old.x, old.y) + Math.hypot(old.ax, old.ay)) h.pad = { x: p.x, y: p.y, ax: p.ax, ay: p.ay, atk: atk || !!(old && old.atk) }; else old.atk = old.atk || atk;
    if (p.hit(BTN.BACK)) { if (mate || net.on) ui.open('bag', h === mate); else ui.open('join', false, p.i); continue; }
    if (p.hit(BTN.START)) { ui.open('menu', h === mate); continue; }
    as(h, () => {
      if (p.hit(BTN.A) && h.near) { if (!fighting(h)) interact(); }
      else if (p.hit(BTN.B)) dodge();
      else if (p.hit(BTN.LT)) usePotion();
      else if (p.hit(BTN.UP)) ui.open('bag', h === mate); else if (p.hit(BTN.RIGHT)) ui.open('skills', h === mate); else if (p.hit(BTN.DOWN)) ui.open('book', h === mate); else if (p.hit(BTN.LEFT) && G.floor) ui.open('home', h === mate);
      else [BTN.X, BTN.Y, BTN.LB, BTN.RB].forEach((b, i) => { if (p.hit(b)) cast(i); });
    });
  }
}
/** What the second player could play with, given what the first one keeps. */
export const devices = () => [...padList.map((p, n) => ({ id: p.i, n: n + 1 })), ...(padList.length ? [{ id: 'kb' }] : [])];
function setTouch(v) { if (G.touch !== v) { G.touch = v; document.body.classList.toggle('touch', v); } }
let drawnT = 0;
/** One step of the world, wherever it lives. Online it does not wait for anybody's menu. */
function advance(dt) {
  G.paused = net.on ? net.hold : ui.blocking(); if (G.paused) for (const h of heroes()) h.moveTo = null;
  if (net.on) { G.freeze = 0; if (!G.paused) { if (net.guest) updateGuest(dt); else update(dt); } if (net.host) net.tickHost(dt); return; }
  if (!G.paused) { if (G.freeze > 0) G.freeze -= dt; else update(dt); }
}
/** Online, the world has to go on while this page is in the background, where the browser stops drawing. */
function background() { const now = performance.now(); if (now - drawnT < 200 || G.mode !== 'play' || !P) return; let dt = Math.min(0.5, (now - lastT) / 1000); lastT = now; while (dt > 0.001 && G.mode === 'play' && P) { advance(Math.min(0.05, dt)); dt -= 0.05; } }
let beatT = 0;
const told = new Set();
/** One thing going wrong must not take the picture with it: it is reported once, and the game goes on. */
function mishap(e, where) { const k = where + ': ' + ((e && e.stack) || e); if (told.size > 20 || told.has(k)) return; told.add(k); console.error('Glimmerdeep, ' + k); }
function frame(now) {
  requestAnimationFrame(frame);
  // every picture the screen can show, up to about 165 in a second. Behind an open menu, or while another window is being used, a few will do; whoever wants to spare the battery gets 60
  G.slow = G.mode === 'play' && !!P && !ui.film() && (ui.blocking() || !document.hasFocus()); G.beat?.(now - beatT); beatT = now; if (now - lastT < (G.slow ? 30 : G.settings.calm ? 14 : 4.8) && now >= lastT) return;
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now; drawnT = performance.now(); G.rt += dt;
  pollPads(dt); setMusic(tune());
  if (G.mode !== 'play' || !P) return;
  try { advance(dt); } catch (e) { mishap(e, 'step'); } if (G.mode !== 'play' || !P) return;
  G.trauma = Math.max(0, G.trauma - dt * 1.7); { const q = Math.exp(-11 * dt); G.kick.x *= q; G.kick.y *= q; G.punch *= Math.exp(-9 * dt); }
  if (!ui.film()) try { draw(dt); } catch (e) { mishap(e, 'picture'); } ui.hud(G, P, mate);
}
export function boot() {
  cvs = document.getElementById('game'); ctx = cvs.getContext('2d');
  const d = loadRaw();
  if (d.settings) Object.assign(G.settings, d.settings);
  audio.set = G.settings; setVolume(G.settings);
  if (d.heroes.some((h) => h && !h.id)) { for (const h of d.heroes) if (h && !h.id) h.id = newId(); store(d); } // saves from before every hero had a number
  setLang(d.lang || 'de'); // German unless the player picked English before
  document.documentElement.lang = getLang();
  resize(); window.addEventListener('resize', resize);
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) setTouch(true);
  /** For a guest a button only asks the host; `give` is what has to be sent along. */
  const far = (id, fn, give = (...a) => a) => (...a) => (net.guest ? void net.ask(id, ...give(...a)) : fn(...a)), it1 = (it) => [it.id];
  const api = { renameSlot, rename: (n) => { if (!lead || net.guest) return; lead.name = cleanName(n); ui.dirty = true; save(); }, signSlip, lead: () => lead, net, joinWorld, heroCol, crew: () => { const me = mine(); return [me, ...heroes().filter((h) => h !== me)].map((h) => ({ cls: h.cls, gear: h.equip })); }, diffNow: () => lead?.diff ?? 1, setDiff: (n) => { if (!net.guest) setDiff(n); }, setVol, buyOrder: far('buyOrder', buyOrder), buyTemper: far('buyTemper', buyTemper), seen: () => { if (net.guest) net.ask('seen'); }, tierNow, orderOpen, tempered: (it, lv) => temper({ ...it, aff: { ...it.aff } }, lv), hint, learn, hordeMax, hordeCount, slots, deleteSlot, build: far('build', build), mini, hire: far('hire', hire), canHire, boardList, qdef, qTake: far('qTake', qTake), qClaim: (id) => { if (!net.guest) return qClaim(id); net.ask('qClaim', id); return qdef(id); }, dodge: () => as(mine(), dodge), eff, pasUp: far('pasUp', pasUp), respec: far('respec', respec), respecCost, G, getP: () => P, getMate: () => mate, kbSecond: () => !!mate && mateDev === 'kb', hasDevice: (second) => (second ? mateDev === 'kb' || padList.some((q) => q.i === mateDev) : mateDev !== 'kb' || padList.length > 0), effOf, setSkill: far('setSkill', setSkill), setRune: far('setRune', setRune), setBand: far('setBand', setBand), skillNews, castNow: cast, potionNow: usePotion, dodgeNow: dodge, as: (second, fn) => as(second && mate ? mate : mine(), fn), isMate: () => !!mate && P === mate, join, joinGuest, leave, give, swapControls, devices, mateDev: () => mateDev, newGame, continueGame, toTitle, cast: (i) => as(mine(), () => cast(i)), usePotion: () => as(mine(), usePotion), interact: () => as(net.on ? mine() : kbHero().near ? kbHero() : lead.near ? lead : heroes().find((h) => h.near) || lead, interact), promptText, questText, equip: far('equip', equip, it1), sell: far('sell', sell, it1), sellMany: (ids) => { if (!net.guest) return sellMany(ids); net.ask('sellMany', [...ids]); return P.inv.reduce((a, q) => a + (ids.has(q.id) ? itemPrice(q) : 0), 0); }, rankUp: far('rankUp', rankUp), buyPotion: far('buyPotion', buyPotion), buyBag: far('buyBag', buyBag), enterFloor: far('floor', (f, from) => travel(() => enterFloor(f, from))), enterTown: far('home', () => travel(() => enterTown())), setSetting, changeLang, save, nameOf, input, curForm }; initUI(api);
  const mouseUsed = () => { document.body.classList.remove('pad', 'keys'); const h = kbHero(); if (h && (!mate || mateDev !== 'kb' || h === mate)) h.aim = 'kb'; };
  window.addEventListener('gamepaddisconnected', () => { if (mate && !ui.blocking()) { ui.open('menu'); ui.own(null); ui.toast('🎮 ' + tr('pad_lost')); } });
  window.addEventListener('keydown', (e) => {
    const menu = G.mode !== 'play' || ui.blocking();
    if (e.repeat && !(menu && /^(Arrow|Key[WASD]$|Tab)/.test(e.code))) { if (e.code === 'Space') e.preventDefault(); return; }
    if (!menu) keys[e.code] = true; unlockAudio();
    if (G.mode !== 'play') return ui.key(e);
    if (e.code === 'Escape') return ui.escape();
    if (menu) return ui.key(e);
    const h = kbHero(); if (h.aim !== 'kb') h.aim = 'kb';
    as(h, () => {
    if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= 4) cast(n - 1); }
    else if (e.code === 'KeyQ') usePotion();
    else if (e.code === 'KeyE' || e.code === 'Enter') interact();
    else if (e.code === 'KeyI' || e.code === 'KeyB') ui.open('bag', h === mate);
    else if (e.code === 'KeyK') ui.open('skills', h === mate);
    else if (e.code === 'KeyL') ui.open('book');
    else if (e.code === 'Space') { e.preventDefault(); dodge(); }
    });
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; joy.on = false; input.atk = false; });
  cvs.addEventListener('contextmenu', (e) => e.preventDefault());
  const joyEl = document.getElementById('joy'), knob = document.getElementById('joyKnob');
  cvs.addEventListener('pointerdown', (e) => {
    unlockAudio();
    press = { t: performance.now(), x: e.clientX, y: e.clientY, id: e.pointerId, far: 0 };
    if (e.pointerType === 'touch') {
      setTouch(true); if (lead && joy.on) press = null;
      if (!joy.on) { joy.on = true; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; joyEl.classList.add('on'); knob.style.transform = 'translate(-50%,-50%)'; }
      return;
    }
    setTouch(false); mouseUsed();
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (e.button) press = null; else if (kbHero()) kbHero().moveTo = null;
    if (e.button === 2) mouse.r = true;
    else if (e.button === 0) {
      const h = kbHero(), n = h && h.near;
      if (n && !fighting(h)) { const [wx, wy] = toWorld(mouse.x, mouse.y); if (Math.hypot(wx - n.x, wy - n.y) < 1.3) { press = null; return as(h, interact); } }
      mouse.l = true;
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      if (joy.on && e.pointerId === joy.id) { const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy), m = 46; const k = d > m ? m / d : 1; joy.x = (dx * k) / m; joy.y = (dy * k) / m; knob.style.transform = `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k}px))`; }
      return;
    }
    if (Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) > 3) mouseUsed();
    mouse.x = e.clientX; mouse.y = e.clientY;
  });
  const up = (e) => {
    const q = press; if (q && q.id === e.pointerId) { press = null; if (e.type === 'pointerup' && performance.now() - q.t < 300 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 12) as(kbHero(), () => order(q.x, q.y)); }
    if (e.pointerType === 'touch') { if (e.pointerId === joy.id) { joy.on = false; joy.x = joy.y = 0; joyEl.classList.remove('on'); } return; }
    if (e.button === 2) mouse.r = false; else mouse.l = false;
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  document.addEventListener('visibilitychange', () => { if (document.hidden && P) { save(); cloud.push().catch(() => {}); guest.push(); } });
  // developer hook for testing: open the page with ?debug
  if (location.search.includes('debug')) window.FT = { net, joinWorld, api, newGame, changeLang, rankUp, get lead() { return lead; }, advance, deeds, travel, get me() { return mine(); }, HARD, paint: () => draw(0.02), hordeMax, hordeCount, impact, eff, effOf, setSkill, setRune, SKILLS, RUNES, runeOn, fillSlots, migrate, pw, hitEnemy, mkEnemy, heroOf: () => P, cloud, guest, joinGuest, save, toTitle, recalc, build, ui, mini, qTake, qClaim, qdef, boardList, hire, dodge, usePotion, G, get P() { return P; }, get mate() { return mate; }, join, leave, as, heroes, interact, pollPads, kept, clearSpot, walk, swapControls, save, enterFloor, enterTown, cast, gainXp, keys, mouse, input, joy, hurtPlayer, enterYard, fate, setDiff, tune, eventOf, tick: (dt) => { pollPads(dt); if (net.on) return advance(dt); G.paused = ui.blocking(); if (!G.paused) update(dt); } };
  cloud.init({
    read: () => { const x = loadRaw(); return { heroes: x.heroes, gone: x.gone || {} }; },
    write: (x) => store(Object.assign(loadRaw(), { heroes: x.heroes, gone: x.gone })),
    playing: () => G.mode === 'play', changed: () => ui.cloudChanged(), warn: (p, second) => { if (G.mode === 'play') ui.toast('☁️ ' + (second ? tr('p2') + ': ' + tr(p === 'newer' ? 'gu_newer' : 'cl_' + p) : tr('cl_' + p))); },
  });
  ui.showTitle();
  requestAnimationFrame(frame);
}
