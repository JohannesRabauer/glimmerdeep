// Glimmerdeep – up to four players on their own computers in one world.
// One of them is the host: the world lives in the host's browser, exactly as if they were playing alone. Guests send what they want to do and get told
// what is there. Every guest moves their own hero themselves, so walking feels the same as at home; everything else is decided by the host.
// game.js hands in its tools (K). Whatever comes in over the line was written by somebody else's computer and is checked before it is used.
import { CLASSES, ENEMIES, BOSSES, MINIONS, SLOTS, AFFIX, BASES, MAX_RANK } from './data.js';
import { FOLLOWERS, QUESTS } from './quests.js';
import { BUILDS } from './tales.js';
import { SKILLS, PASSIVE_MAX } from './tree.js';
import { RUNES } from './skills.js';
import { NPCS } from './story.js';
import { getLang, pick, mixed } from './i18n.js';
import * as net from './net.js';

export const VERSION = 2; // goes up whenever two versions of the game would no longer understand each other
export const MOST = 4;
const RATE = 1 / 15, AROUND = 19, WAIT = 60, own = Object.hasOwn;

// ------------------------------------------------------------------ what comes from outside
const int = (v, a, b, d = a) => (Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d);
export const NAME_MAX = 16;
export const cleanName = (s) => [...String(typeof s === 'string' ? s : '').normalize('NFC').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
/** An item as the game would have made it, or null. */
export function cleanItem(it) {
  if (!it || typeof it !== 'object' || !SLOTS.includes(it.slot) || typeof it.id !== 'string' || !/^[\w-]{1,30}$/.test(it.id)) return null;
  const cls = own(CLASSES, it.cls) ? it.cls : 'knight', rar = int(it.rar, 0, 3), aff = {};
  for (const k in it.aff || {}) if (own(AFFIX, k) && Number.isFinite(it.aff[k])) aff[k] = int(it.aff[k], 0, 20000);
  const o = { id: it.id, slot: it.slot, rar, ilvl: int(it.ilvl, 1, 999, 1), aff, base: int(it.base, 0, (it.slot === 'weapon' ? CLASSES[cls].weapons : BASES[it.slot]).length - 1), cls };
  if (Number.isInteger(it.leg) && it.leg >= 0 && it.leg < 40) o.leg = it.leg; if (it.adj === null || own(AFFIX, it.adj ?? '')) o.adj = it.adj; return o;
}
/** The hero somebody brings along, or null. Only what a hero carries around with them; nothing about their story. */
export function cleanHero(h) {
  if (!h || typeof h !== 'object' || !own(CLASSES, h.cls) || typeof h.id !== 'string' || !/^[\w-]{1,40}$/.test(h.id)) return null;
  const list = (l, n, fn) => Array.from({ length: n }, (_, i) => fn(Array.isArray(l) ? l[i] : undefined)), ids = SKILLS[h.cls].map((s) => s.id), o = { id: h.id, cls: h.cls };
  o.level = int(h.level, 1, 300); o.xp = int(h.xp, 0, 1e9); o.gold = int(h.gold, 0, 1e9); o.potions = int(h.potions, 0, 5); o.points = int(h.points, 0, 999); o.skSeen = int(h.skSeen, 0, 300); o.away = int(h.away, 0, 31);
  o.ranks = list(h.ranks, 4, (v) => int(v, 0, MAX_RANK)); o.pas = list(h.pas, 3, (v) => int(v, 0, PASSIVE_MAX)); o.load = list(h.load, 4, (v) => (ids.includes(v) ? v : null));
  o.runes = {}; for (const id of ids) if (h.runes && own(h.runes, id)) o.runes[id] = int(h.runes[id], 0, RUNES[id].length);
  o.equip = {}; for (const s of SLOTS) { const it = cleanItem(h.equip && h.equip[s]); o.equip[s] = it && it.slot === s ? it : null; }
  o.inv = (Array.isArray(h.inv) ? h.inv : []).slice(0, 24).map(cleanItem).filter(Boolean); return o;
}
/** What a guest is told about the host's story: numbers stay numbers and names stay names, so nothing can hide in them that the menus would take for a part of the page. */
export function cleanWorld(w) {
  const o = {}, id = (v) => typeof v === 'string' && /^[\w:-]{1,48}$/.test(v), known = (v) => { if (!id(v)) return false; if (!v.startsWith('b:')) return QUESTS.some((q) => q.id === v); const [, mob, n, a] = v.split(':'); return own(ENEMIES, mob) && +n > 0 && +a >= 0 && +a < 5; };
  const list = (l, ok) => (Array.isArray(l) ? [...new Set(l.slice(0, 200).filter(ok))] : []), upto = (n) => (v) => Number.isInteger(v) && v >= 0 && v < n;
  if (!w || typeof w !== 'object') return o; for (const [k, max] of [['maxFloor', 9999], ['acts', 5], ['kills', 1e9], ['town', 1], ['bounties', 1e6], ['diff', 2]]) if (own(w, k)) o[k] = int(w[k], 0, max, 0);
  if (own(w, 'pages')) o.pages = list(w.pages, upto(25)); if (own(w, 'saved')) o.saved = list(w.saved, upto(40)); if (own(w, 'comp')) o.comp = list(w.comp, (v) => own(FOLLOWERS, v)); if (own(w, 'owned')) o.owned = list(w.owned, (v) => own(FOLLOWERS, v)); if (own(w, 'built')) o.built = list(w.built, (v) => BUILDS.some((b) => b.id === v)); if (own(w, 'qd')) o.qd = list(w.qd, known);
  if (own(w, 'bid')) o.bid = known(w.bid) ? w.bid : null; if (own(w, 'q')) { o.q = {}; for (const k in w.q || {}) if (known(k)) o.q[k] = int(w.q[k], 0, 1e6, 0); }
  if (own(w, 'flags')) { o.flags = {}; for (const k of Object.keys(w.flags || {}).slice(0, 400)) if (id(k) && k !== '__proto__' && w.flags[k]) o.flags[k] = 1; } return o;
}
const WHY = ['closed', 'full', 'version', 'same', 'hero', 'kicked', 'lost'];
const lines = (l) => (Array.isArray(l) ? l.slice(0, 60).filter((x) => x && typeof x.de === 'string' && typeof x.en === 'string') : []);

// ------------------------------------------------------------------ what goes out
const num = (v) => Math.round(v * 100) / 100;
/** Numbers short, holes closed: ready to be sent. */
function tidy(v, d = 0) { if (typeof v === 'number') return Number.isFinite(v) ? num(v) : 0; if (v == null || typeof v === 'string' || typeof v === 'boolean') return v ?? null; if (typeof v !== 'object' || d > 5 || v instanceof Set || v instanceof Map) return null; if (Array.isArray(v)) return v.map((x) => tidy(x, d + 1)); const o = {}; for (const k in v) if (typeof v[k] !== 'function' && v[k] !== undefined) o[k] = tidy(v[k], d + 1); return o; }
const NOT = { s: 'dmg d0 growD hit ht knock stun pierce re spec fx orbit bounce elc own burst tt pt', z: 'dmg tick trip own rooted', w: 'dmg own', p: 'quiet a gone', t: 'tick own did fly', i: 'own carry' };
const SKIP = Object.fromEntries(Object.entries(NOT).map(([k, v]) => [k, new Set(v.split(' '))]));
const CLOCK = { p: new Set(['t']), z: new Set(['t']), t: new Set(['t']), w: new Set(['t']), i: new Set(['t', 'x', 'y', 'z']) }; // runs by itself on the other side
const BITS = ['burnT', 'poisT', 'slowT', 'frzT', 'stunT', 'sleepT', 'charmT', 'hexT', 'voodoo', 'vulnT', 'weakT', 'curseT', 'stag', 'zT'];
const E_KEYS = ['type', 'boss', 'x', 'y', 'r', 'hp', 'maxHp', 'elite', 'champ', 'mod', 'face', 'awake', 't', 'shell', 'poisC', 'strings'], E_LIVE = ['r', 'maxHp', 'mod', 'elite', 'shell', 'poisC', 'strings'];
const M_KEYS = ['type', 'ally', 'i', 'x', 'y', 'r', 'hp', 'maxHp', 'horde', 'sid', 'seed', 'rise', 'dur', 'look', 'cls', 'shape', 'sc', 'sit', 'fuse', 'life', 'face', 't', 'hero', 'say', 'sayT'], M_LIVE = ['r', 'maxHp', 'look', 'sc'];
const WORLD = ['maxFloor', 'acts', 'pages', 'flags', 'kills', 'town', 'comp', 'owned', 'saved', 'q', 'qd', 'bid', 'bounties', 'built', 'diff'];
const PRIVATE = ['xp', 'gold', 'potions', 'ranks', 'points', 'inv', 'load', 'runes', 'skSeen', 'pas', 'away', 'dmg', 's', 'adj'];
const RAW = ['fx', 'texts', 'flashes', 'waves', 'marks', 'gusts', 'decals', 'corpses'];

export function syncer(K) {
  const { G, dist, as } = K, S = { role: null, code: '', up: null, why: '', lag: 0 };
  const ids = new WeakMap(), told = new WeakSet(); let seq = 0;
  const idOf = (o) => { let n = ids.get(o); if (!n) ids.set(o, (n = ++seq)); return n; };
  let room = null, stopPulse = null, acc = 0, slowT = 0, notes = [], busy = 0, epoch = 0, map = null, heard = '', shadows = {}, publicOf = new Map(), glob = '', cbN = 0, down = null, soon = [], frameNo = 0;
  Object.defineProperties(S, { on: { get: () => !!S.role }, host: { get: () => S.role === 'host' }, guest: { get: () => S.role === 'guest' } });
  const guests = () => K.crew.filter((h) => h.net), live = () => guests().filter((h) => h.net.line);
  const say = (h, ...u) => { if (h.net && h.net.line) h.net.out.push(u); };
  const everyone = (...u) => { for (const h of live()) say(h, ...u); };

  // ================================================================ host: effects, as calls of the function that made them
  /** Forgets what has just been put into the lists, so it is not sent as it is. */
  const sweep = (fn) => { for (const k of RAW) { const l = G[k]; for (let i = l.length - 1; i >= 0; i--) { if (told.has(l[i])) continue; told.add(l[i]); if (fn) fn(k, l[i], i); } } };
  const collect = () => sweep((k, o) => { if (notes.length < 260) notes.push({ n: '+' + k, a: [o.gear ? { ...o, gear: null } : o], x: o.x, y: o.y }); });
  /** Runs an effect and notes it down for the others. at: [x, y], or the hero it is about. */
  function play(name, fn, args, at, only) {
    if (busy) return fn(...args); collect(); busy++;
    try { return fn(...args); } finally { busy--; sweep(); if (notes.length < 260 || only) notes.push({ n: name, a: args, x: at ? at.x : undefined, y: at ? at.y : undefined, p: K.P ? K.P.nr || 0 : 0, only: only ? (K.P ? K.P.nr || 0 : 0) : undefined }); }
  }
  /** Effects every computer makes for itself. */
  S.quiet = (fn) => { if (!S.host) return fn(); collect(); busy++; try { fn(); } finally { busy--; sweep(); } };
  /** Something every computer makes for itself: not sent. */
  S.mute = (o) => { if (S.host) told.add(o); return o; };
  S.prop = (id) => G.props.find((p) => ids.get(p) === id);
  const effects = {};
  /** Wraps an effect: at home it just runs, as host the others see it too. enc makes the arguments fit to be sent; where: 'xy' (the first two are a place), 'P' (at the hero), 'only' (for that hero alone). */
  S.shared = (name, fn, where = 'xy', enc) => { effects[name] = { fn, where }; return function (...a) { if (S.role !== 'host') return fn(...a); return play(name, fn, enc ? enc(...a) : a, where === 'xy' ? { x: a[0], y: a[1] } : where === 'e' ? a[0] : K.P, where === 'only'); }; };
  /** Is the hero the game is acting for somewhere else than the one on this screen? */
  S.away = () => !!S.role && K.P && K.me && K.P !== K.me && dist(K.P, K.me) > 11;
  S.note = (name, only) => { if (S.host && !busy && K.P && notes.length < 260) notes.push({ n: '~', a: [name], x: K.P.x, y: K.P.y, only: only ? K.P.nr || 0 : undefined }); };

  // ================================================================ host: what is where
  const pack = (key, o) => {
    if (key === 'e') { const r = {}; for (const k of E_KEYS) if (o[k] !== undefined && o[k] !== null) r[k] = k === 'strings' ? 1 : tidy(o[k]); if (o.move) r.move = beam(o.move); return r; }
    if (key === 'm') { const r = {}; for (const k of M_KEYS) if (o[k] !== undefined && o[k] !== null) r[k] = tidy(o[k]); r.own = o.own ? o.own.nr || 0 : 0; if (o.gear) r.gear = r.own; return r; }
    const r = {}, skip = SKIP[key]; for (const k in o) { if (skip.has(k)) continue; const v = o[k], t = typeof v; if (t === 'number') { if (Number.isFinite(v)) r[k] = num(v); } else if (t === 'string' || t === 'boolean') r[k] = v; else if (k === 'lines' || k === 'item') r[k] = tidy(v); }
    if (key === 't' && o.follow && o.own) r.own = o.own.nr || 0; if (key === 'i' && o.own) r.own = o.own.nr || 0; return r;
  };
  const beam = (m) => { const o = {}; for (const k in m) if (typeof m[k] !== 'object') o[k] = tidy(m[k]); delete o.snd; delete o.hit; delete o.spit; return o; };
  const LISTS = { e: () => G.enemies.filter((e) => !e.dead), m: () => G.minions, s: () => G.shots, p: () => G.props, z: () => G.zones, w: () => G.warns, t: () => G.things, i: () => G.pickups };
  function changes(key) {
    const sh = (shadows[key] ||= new Map()), add = [], mod = [], del = [], seen = new Set();
    for (const o of LISTS[key]()) {
      const id = idOf(o); seen.add(id); let s = sh.get(id);
      if (!s) { const r = pack(key, o); sh.set(id, (s = { o, last: r, at: G.t, x: o.x, y: o.y, vx: o.vx, vy: o.vy, r: o.r })); add.push([id, r, o]); continue; }
      const d = {}; let n = 0; const put = (k, v) => { d[k] = v; n++; };
      if (key === 's') { // flies on by itself on the other side; only a turn has to be told
        const t = G.t - s.at, off = Math.hypot(o.x - s.x - s.vx * t, o.y - s.y - s.vy * t); if (off > 0.3 || Math.abs(o.r - s.r) > 0.15) { Object.assign(d, { x: num(o.x), y: num(o.y), vx: num(o.vx), vy: num(o.vy), r: num(o.r), life: num(o.life) }); n = 1; s.at = G.t; s.x = o.x; s.y = o.y; s.vx = o.vx; s.vy = o.vy; s.r = o.r; }
      } else if (key === 'e') { for (const k of E_LIVE) { const v = k === 'strings' ? (o.strings ? 1 : 0) : tidy(o[k] ?? null); if (v !== (s.last[k] ?? (k === 'strings' ? 0 : null))) { s.last[k] = v; put(k, v); } } const b = o.move ? beam(o.move) : null, j = JSON.stringify(b); if (j !== (s.mv ?? JSON.stringify(s.last.move ?? null))) { s.mv = j; put('move', b); } }
      else if (key === 'm') { for (const k of M_LIVE) { const v = tidy(o[k] ?? null); if (v !== (s.last[k] ?? null)) { s.last[k] = v; put(k, v); } } if (o.sayT > (s.said ?? s.last.sayT ?? 0) + 0.3) { put('say', o.say); put('sayT', num(o.sayT)); } s.said = o.sayT || 0; }
      else if (key !== 'w') { const r = pack(key, o), ck = CLOCK[key]; for (const k in r) if (!ck.has(k) && k !== 'item' && k !== 'lines' && r[k] !== s.last[k]) put(k, r[k]); for (const k in s.last) if (!(k in r) && !ck.has(k)) put(k, null); s.last = r; }
      if (n) mod.push([id, d, o]);
    }
    for (const id of sh.keys()) if (!seen.has(id)) { sh.delete(id); del.push(id); }
    return { add, mod, del };
  }
  /** Loot is for the one it belongs to; nobody else even hears of it. */
  const mine = (key, h) => (q) => key !== 'i' || !q[2].own || q[2].own === h;
  const mapNow = () => { const m = G.map; return { kind: m.town ? 'town' : m.yard ? 'yard' : 'floor', f: G.floor, seed: m.seed || 0, which: m.which || 0, acts: K.lead.acts, seen: bits(G.explored) }; };
  const bits = (a) => { let s = ''; for (let i = 0; i < a.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) if (a[i + j]) b |= 1 << j; s += String.fromCharCode(b); } return btoa(s); };
  const world = () => { const o = {}; for (const k of WORLD) o[k] = K.lead[k]; return o; };
  const secret = (h) => { const o = {}; for (const k of PRIVATE) o[k] = h[k]; return o; };
  const face = (h) => ({ nr: h.nr || 0, name: h.tag || h.name || '', cls: h.cls, level: h.level, equip: h.equip, maxHp: h.maxHp, maxRes: h.maxRes, lost: h.net && !h.net.line ? 1 : 0, box: h.box ? tidy(h.box) : null, buffs: h.buffs.map((b) => { const o = {}; for (const k in b) if (k !== 't' && k !== 'got' && typeof b[k] !== 'object' && typeof b[k] !== 'function') o[k] = tidy(b[k]); o.end = Math.round((G.t + b.t) * 2) / 2; return o; }) });
  const place = (h) => { const o = { nr: h.nr || 0, x: num(h.x), y: num(h.y), hp: h.hp, res: h.res, dead: !!h.dead }; return o; };
  const globals = () => ({ hold: S.hold ? 1 : 0, ink: G.ink > 0 ? Math.round((G.t + G.ink) * 2) / 2 : 0, lights: G.lights, ev: G.event ? { kind: G.event.kind, n: G.event.n, lit: G.event.lit || 0, end: G.event.end, speed: G.event.speed } : null, dps: G.map && G.map.yard && G.yard ? G.yard.dps : 0, way: G.way ?? 0 });

  /** Everything there is, for somebody who has just come in or for everybody on a new floor. */
  function whole(h) {
    const o = { k: 's', ep: epoch, map: mapNow(), t: num(G.t), at: G.event ? num(G.event.at || 0) : 0, w: world(), g: globals(), h: K.heroes().map(face), pos: K.heroes().map(place), y: secret(h), l: {} };
    for (const key in LISTS) { const sh = shadows[key]; o.l[key] = [...sh].map(([id, s]) => [id, pack(key, s.o), s.o]).filter(mine(key, h)).map((q) => [q[0], q[1]]); } return o;
  }
  function flush() {
    const l = live(); collect(); if (!l.length) { notes = []; return; } const fresh = map !== G.map; if (fresh) { map = G.map; epoch++; shadows = {}; notes = []; for (const h of guests()) h.net.tp++; }
    const w = JSON.stringify(world()), g = JSON.stringify(globals()), diff = {}; for (const key in LISTS) diff[key] = changes(key);
    const faces = []; for (const h of K.heroes()) { const f = face(h), j = JSON.stringify(f); if (publicOf.get(h) !== j) { publicOf.set(h, j); faces.push(f); } }
    for (const h of l) {
      const n = h.net, y = JSON.stringify(secret(h)), out = { k: 'r', ep: epoch };
      if (fresh || n.fresh) { n.fresh = false; n.was = y; Object.assign(out, whole(h)); if (n.hello) { out.you = h.nr; out.lead = { cls: K.lead.cls, id: 'host' }; n.hello = false; } }
      else {
        if (w !== heard) out.w = JSON.parse(w); if (g !== glob) out.g = JSON.parse(g); if (y !== n.was) { out.y = JSON.parse(y); n.was = y; } if (faces.length) out.h = faces;
        for (const key in diff) { const d = diff[key], f = mine(key, h), r = {}; const a = d.add.filter(f), m = d.mod.filter(f); if (a.length) r.a = a.map((q) => [q[0], q[1]]); if (m.length) r.m = m.map((q) => [q[0], q[1]]); if (d.del.length) r.d = d.del; if (r.a || r.m || r.d) (out.l ||= {})[key] = r; }
        const c = notes.filter((q) => (q.only === undefined || q.only === h.nr) && (q.x === undefined || Math.hypot(q.x - h.x, q.y - h.y) < AROUND)); if (c.length) out.c = c.map((q) => { const a = tidy(q.a); while (a.length && a[a.length - 1] === null) a.pop(); return q.p ? [q.n, a, q.p] : [q.n, a]; });
      }
      if (n.gone.length) { out.x = n.gone; n.gone = []; } if (n.out.length) { out.u = tidy(n.out); n.out = []; }
      if (Object.keys(out).length > 2) n.line.send(out);
      n.line.fast(quick(h));
    }
    heard = w; glob = g; notes = [];
  }
  /** Where everybody is right now. If one of these gets lost the next one makes up for it. */
  function quick(h) {
    const near = (o) => Math.abs(o.x - h.x) < AROUND && Math.abs(o.y - h.y) < AROUND, r1 = (v) => Math.round(v * 10) / 10;
    const e = []; for (const o of G.enemies) if (!o.dead && near(o)) { let b = (o.face > 0 ? 1 : 0) | (o.awake ? 2 : 0) | (o.state === 'wind' ? 4 : 0) | (o.state === 'cwind' ? 8 : 0) | (o.liftT > 0 ? 16 : 0) | (o.sq > 0.4 ? 32 : 0); BITS.forEach((k, i) => { if (o[k] > 0) b |= 64 << i; }); const q = [idOf(o), num(o.x), num(o.y), Math.ceil(o.hp), b]; if (o.liftT > 0) q.push(Math.round(o.z || 0)); e.push(q); }
    const m = []; for (const o of G.minions) if (near(o)) m.push([idOf(o), num(o.x), num(o.y), Math.ceil(o.hp), (o.face > 0 ? 1 : 0) | (o.mv ? 2 : 0) | (o.atk > 0.4 ? 4 : 0) | (o.rage > 0 ? 8 : 0), o.downT > 0 ? Math.ceil(o.downT) : 0, o.atk > 0.4 && o.ha != null ? r1(o.ha) : 0]);
    const l = K.heroes().map((o) => { const d = o.dash, q = o.leap, s = d ? ['d', r1(Math.max(0, d.left)), r1(d.len || 3.2), d.roll ? 1 : 0, d.air ? 1 : 0] : q ? ['l', num(q.t), num(q.dur), q.h || 0] : o.whirl ? ['w', num(o.whirl.t), num(o.whirl.dur)] : 0;
      return [o.nr || 0, num(o.x), num(o.y), Math.ceil(o.hp), Math.round(o.res), (o.face > 0 ? 1 : 0) | (o.moving ? 2 : 0) | (o.dead ? 4 : 0) | (o.hurtT > 0 ? 8 : 0) | (o.burnT > 0 ? 16 : 0) | (o.poisT > 0 ? 32 : 0) | (o.chillT > 0 ? 64 : 0) | (o.held > 0 ? 128 : 0) | (o.zT > 0 ? 256 : 0), r1(o.atk), o.combo || 0, num(Math.max(0, o.slamT || 0)), num(Math.atan2(o.diry, o.dirx)), o.dead ? num(o.rev || 0) : num(Math.max(0, o.lvlT || 0)), s]; });
    const n = h.net; return { k: 'f', n: ++frameNo, ep: epoch, t: num(G.t), at: G.event ? num(G.event.at || 0) : 0, tp: n.tp, c: [...h.cds.map(num), num(Math.max(0, h.dodgeCd || 0)), num(Math.max(0, h.potCd || 0))], f: h.dash || h.leap || h.held > 0 || h.dead || h.rec || h.box === 'none' ? 1 : 0, h: l, e, m };
  }

  // ================================================================ host: guests come, act and go
  const no = (l, why) => l.close({ k: 'no', why });
  function greet(l) {
    let h = null; l.onend = () => { if (h && h.net.line === l) lost(h); };
    l.onmsg = (m) => {
      if (h) { if (h.net.line === l) try { hear(h, m); } catch (e) { console.warn('guest', e); } return; }
      if (m.k !== 'hi') return; if (m.v !== VERSION) return no(l, 'version'); if (!S.host || G.mode !== 'play') return no(l, 'closed');
      const c = cleanHero(m.hero), key = String(m.key || '').slice(0, 40); if (!c) return no(l, 'hero'); if (out.has(key) || out.has(c.id)) return no(l, 'kicked');
      const was = K.heroes().find((o) => o.id === c.id); if (was && !(was.net && key && was.net.key === key)) return no(l, 'same');
      if (!was && K.crew.length >= MOST - 1) return no(l, 'full');
      if (was) { h = was; const old = h.net.line; h.net.line = l; if (old) old.close(); h.net.lostT = 0; } else h = arrive(c, key, l, cleanName(m.name));
      Object.assign(h.net, { fresh: true, hello: true, out: [], lang: m.lang === 'en' ? 'en' : 'de', seq: 0 }); h.net.tp++; langs(); K.toast('🌍 ' + K.tr('net_came', { p: K.called(h) })); K.changed(); flush();
    };
  }
  function arrive(c, key, line, name) {
    const h = K.runtime(Object.assign(K.newHero(c.cls), c)); h.guest = true; h.nr = [1, 2, 3].find((n) => !K.crew.some((o) => o.nr === n)); h.tag = name;
    h.net = { line, key, tp: 0, seq: 0, x: 0, y: 0, auto: 1, atk: null, out: [], gone: [], cbs: new Map(), lostT: 0 }; h.aim = 'net'; K.sharing(h, false); K.crew = [...K.crew, h];
    as(h, () => { K.fillSlots(); K.recalc(); h.hp = h.maxHp; h.res = h.maxRes; K.beside(h, K.lead); }); G.enemies.forEach(K.toughen); return h;
  }
  const langs = () => { mixed.on = S.host && guests().some((h) => h.net.lang !== getLang()); };
  /** The line is gone. The hero stays for a while, unhurt, in case the player comes back. */
  function lost(h) { h.net.line = null; h.net.lostT = WAIT; h.net.atk = null; h.net.cbs.clear(); K.toast('📡 ' + K.tr('net_lost', { p: K.called(h) })); K.changed(); }
  function remove(h, note = 'net_left') { const l = h.net.line; h.net.line = null; K.gone(h); for (const o of guests()) o.net.gone.push(h.nr); publicOf.delete(h); langs(); if (l) l.close({ k: 'no', why: note === 'net_kicked' ? 'kicked' : 'closed' }); K.toast('🌍 ' + K.tr(note, { p: K.called(h) })); K.changed(); }
  const out = new Set(); // who has been shown out does not come back into this room
  S.kick = (nr) => { const h = guests().find((o) => o.nr === nr); if (h) { out.add(h.net.key); out.add(h.id); remove(h, 'net_kicked'); } };
  function hear(h, m) {
    const n = h.net;
    if (m.k === 'i') { if (m.ep !== epoch || !(m.n > n.seq)) return; n.seq = m.n; n.auto = m.au ? 1 : 0; if (Number.isFinite(m.mx + m.my)) { n.mx = m.mx; n.my = m.my; } n.atk = m.a ? 1 : null; if (Number.isFinite(m.d)) n.d = m.d; n.heardT = G.t; if (m.tp === n.tp && Number.isFinite(m.x + m.y)) { n.x = m.x; n.y = m.y; n.go = 1; n.moving = !!m.m; } return; }
    if (m.k === 'cb') { const f = n.cbs.get(m.id); if (f) { n.cbs.delete(m.id); as(h, () => f(m.v === true || m.v === false ? m.v : null)); } return; }
    if (m.k === 'bye') return remove(h); if (m.k === 'lang') { n.lang = m.v === 'en' ? 'en' : 'de'; return langs(); }
    if (m.k === 'do' && Array.isArray(m.a) && typeof m.a[0] === 'string' && own(K.deeds, m.a[0])) { if (m.a[0] === 'wake') return S.wake(); if (!S.hold) as(h, () => { const r = K.deeds[m.a[0]](...m.a.slice(1, 6)); if (r && r.got) say(h, 'got', r.got); }); }
  }
  /** A guest's hero on the host's side: goes where the guest says it is. */
  S.walk = (h, dt, speed) => {
    const n = h.net; if (n.ex !== undefined && Math.hypot(h.x - n.ex, h.y - n.ey) > 0.02 && !(n.rolled > G.t && n.go && Math.hypot(h.x - n.x, h.y - n.y) < 1.6)) { n.tp++; n.go = 0; } // something has thrown or carried it off: the guest has to take that over first
    h.moving = false; if (n.d !== undefined && !n.atk) { h.dirx = Math.cos(n.d); h.diry = Math.sin(n.d); }
    if (n.go) { const dx = n.x - h.x, dy = n.y - h.y, d = Math.hypot(dx, dy); if (d > 0.01) { if (d > 2.5) { if (K.canStand(n.x, n.y, h.r * 0.9) && d < 9) { h.x = n.x; h.y = n.y; } else { n.tp++; n.go = 0; } } else { const l = Math.min(d, speed * dt * (d > 0.6 ? 2 : 1.25)); K.stepTo(h, n.x, n.y, l, h.r * 0.98); if (!n.atk) K.faceTo(h, dx, dy); } h.moving = d > 0.03; } else h.moving = n.moving; }
    n.ex = h.x; n.ey = h.y; if (!n.atk || G.t - (n.heardT ?? 0) > 0.6) return null; if (n.auto) return K.getAim(); return { a: Math.atan2(n.my - h.y, n.mx - h.x), x: n.mx, y: n.my };
  };
  /** Dashes, leaps and the like: where the hero ends up is not where the guest thinks it is. */
  S.moved = (h) => { h.net.ex = NaN; h.net.go = 0; };

  // ================================================================ host: messages, windows and scenes
  const far = () => S.host && K.P && K.P.net;
  const ask = (h, cb) => { if (!cb) return 0; const id = ++cbN; h.net.cbs.set(id, cb); if (h.net.cbs.size > 12) h.net.cbs.delete(h.net.cbs.keys().next().value); return id; };
  /** Runs cb once: when the host has closed the window, or after a while, so nobody waits for somebody who has gone to make tea. */
  const once = (cb, t) => { let done = false; const f = () => { if (done) return; done = true; cb(); }; soon.push({ t, f }); return f; };
  S.tell = (m) => { everyone('toast', m); K.screen.toast(pick(m)); };
  S.announce = (a, b) => { everyone('banner', a, b || ''); K.screen.banner(pick(a), pick(b || '')); };
  /** A scene everybody sees. Each closes it for themselves; the world goes on once the host has. */
  S.sayAll = (l, cb, hold) => { everyone('dialog', l, 0); if (hold) S.holdT = 14; const f = once(() => { S.holdT = 0; if (cb) as(K.lead, cb); }, 30); as(K.lead, () => K.screen.dialog(l, f)); };
  /** A film: the world waits, and when the host's is over it is over for everybody, so all are back in the world at the same moment. */
  S.film = (pages, cb) => { everyone('story', pages); S.holdT = 60; const f = once(() => { S.holdT = 0; everyone('cut'); K.screen.cut(); if (cb) as(K.lead, cb); }, 60); K.screen.story(pages, f); };
  S.ui = {
    toast: (m) => (far() ? say(K.P, 'toast', m) : K.screen.toast(pick(m))), banner: (a, b) => (far() ? say(K.P, 'banner', a, b || '') : K.screen.banner(pick(a), pick(b || ''))),
    loot: (it, nr) => (far() ? say(K.P, 'loot', it) : K.screen.loot(it, nr)), dialog: (l, cb) => (far() ? say(K.P, 'dialog', l, ask(K.P, cb)) : K.screen.dialog(l, cb)),
    story: (p, cb) => { everyone('story', p); K.screen.story(p, once(() => { if (cb) as(K.lead, cb); }, 120)); },
    open: (name, ...r) => (far() ? say(K.P, 'open', name, G.way ?? 0) : K.screen.open(name, ...r)), page: (i) => (far() ? say(K.P, 'page', i) : K.screen.page(i)),
    hand: (v) => { if (!far()) K.screen.hand(v); }, own: (v) => { if (!far()) K.screen.own(v); },
    asleep: (cb, n) => { const f = (down = once(() => { down = null; K.screen.awake(); everyone('awake'); as(K.lead, cb); }, 15)); everyone('asleep'); K.screen.asleep(f, n); },
  };
  S.wake = () => { if (down) down(); };
  S.mini = (kind, args, cb) => { if (!far()) return false; say(K.P, 'mini', kind, args, ask(K.P, cb)); return true; };

  // ================================================================ host: start, every frame, end
  /** The code stays the same when the page is loaded again, so guests find their way back; closing the room ends it. */
  const roomCode = () => { try { const c = net.readCode(sessionStorage.getItem('gd-room')) || net.makeCode(); sessionStorage.setItem('gd-room', c); return c; } catch { return net.makeCode(); } };
  S.open = async (name) => {
    if (S.on || K.mate || !K.lead) return; S.role = 'host'; S.code = roomCode(); out.clear(); S.up = null; S.why = ''; S.hold = false; S.holdT = 0; map = G.map; epoch = 1; shadows = {}; publicOf = new Map(); heard = glob = ''; notes = []; soon = []; down = null; K.lead.nr = 0; K.lead.tag = cleanName(name); sweep();
    for (const key in LISTS) changes(key); stopPulse = S.net.pulse(K.background); K.changed();
    try { const r = await S.net.openRoom(S.code, greet, (up) => { S.up = up; K.changed(); }); if (!S.host) r.close(); else room = r; } catch (e) { console.warn('room', e); S.up = false; S.why = 'relay'; K.changed(); }
  };
  S.net = net; // tests put their own in here
  S.tickHost = (dt) => {
    for (const q of soon) { q.t -= dt; if (q.t <= 0) q.f(); } if (soon.length) soon = soon.filter((q) => q.t > 0); if (S.holdT > 0) S.holdT -= dt;
    S.hold = S.holdT > 0 || !!down;
    for (const h of guests()) if (!h.net.line && (h.net.lostT -= dt) <= 0) remove(h);
    acc += dt; if (acc >= RATE) { acc = Math.min(RATE, acc - RATE); flush(); }
  };
  S.close = () => {
    if (S.guest) return quit(); if (!S.host) return; for (const h of guests()) { const l = h.net.line; h.net.line = null; if (l) l.close({ k: 'no', why: 'closed' }); K.gone(h); }
    try { sessionStorage.removeItem('gd-room'); } catch { /* was never kept */ } if (room) room.close(); room = null; if (stopPulse) stopPulse(); stopPulse = null; S.role = null; S.hold = false; S.code = ''; mixed.on = false; soon = []; K.lead.nr = K.lead.tag = undefined; K.changed();
  };
  S.party = () => (S.on ? K.heroes().map((h) => ({ nr: h.nr || 0, name: h.tag || h.name || CLASSES[h.cls].name[getLang()], cls: h.cls, level: h.level, equip: h.equip, look: SLOTS.map((s) => (h.equip[s] ? h.equip[s].id : '-')).join(), hp: h.hp / h.maxHp, dead: h.dead, me: h === K.me, lost: h.net ? !h.net.line : !!h.lost, lag: h.net && h.net.line ? Math.round(h.net.line.lag) : S.guest && h === K.lead && lineG ? Math.round(lineG.lag) : 0 })) : []);

  // ================================================================ guest
  let lineG = null, home = null, key = '', nr = 0, obj = {}, sentN = 0, inT = 0, gotN = 0, gapT = 0, tpNow = -1, t0 = 0, trying = 0, playedS = 0, epG = 0, dodgeT = 0, gap = RATE;
  /** Proof that a returning guest is the one who was there before, even after the page has been loaded again. */
  const ticket = (code) => { let k = ''; try { k = sessionStorage.getItem('gd-' + code) || ''; } catch { /* not allowed here */ } if (!k) k = net.makeCode() + net.makeCode(); try { sessionStorage.setItem('gd-' + code, k); } catch { /* only for this visit then */ } return k; };
  const hello = () => lineG.send({ k: 'hi', v: VERSION, name: S.name, lang: getLang(), key, hero: home });
  const attach = (l) => { lineG = l; l.onmsg = (m) => { try { take(m); } catch (e) { console.warn('host', e); } }; l.onend = () => { if (lineG === l) dropped(); }; hello(); };
  /** Goes to somebody's room with a saved hero (a plain copy). Resolves when the world is there, throws the reason otherwise. */
  S.join = async (code, hero, name) => {
    if (S.on) throw new Error('closed'); home = JSON.parse(JSON.stringify(hero)); S.name = cleanName(name) || cleanName(hero.name); key = ticket(code); S.code = code; S.role = 'guest'; S.hold = false; S.why = ''; playedS = 0; trying = 0;
    try { const l = await S.net.joinRoom(code); if (!S.guest) { l.close(); throw new Error('closed'); } await new Promise((ok, bad) => { S.enter = { ok, bad }; attach(l); setTimeout(() => bad(new Error('blocked')), 12000); }); } catch (e) { S.enter = null; S.role = null; const l = lineG; lineG = null; if (l) l.close(); throw e; }
    S.enter = null; stopPulse = S.net.pulse(K.background);
  };
  function dropped() {
    lineG = null; if (S.enter) return S.enter.bad(new Error(S.why || 'blocked')); if (!S.guest) return; S.hold = true; if (S.why) return quit(S.why);
    S.keep(); K.screen.toast('📡 ' + K.plain('net_again')); trying = 1; const until = Date.now() + (WAIT - 8) * 1000;
    const go = async () => { while (S.guest && !lineG && Date.now() < until) { try { const l = await S.net.joinRoom(S.code, 12000); if (!S.guest) return l.close(); home = S.record(); attach(l); return; } catch { await new Promise((r) => setTimeout(r, 1500)); } } if (S.guest && !lineG) quit('lost'); }; go();
  }
  function quit(why) { const l = lineG; if (K.me) S.keep(); lineG = null; S.role = null; S.hold = false; if (stopPulse) stopPulse(); stopPulse = null; if (l) l.close(l.open ? { k: 'bye' } : undefined); K.leftWorld(why); }
  /** This player's hero as it should be saved at home: what it carries is new, its own story stays as it was. */
  S.record = () => { const h = K.me, o = { ...home }; if (h) for (const k of [...PRIVATE.slice(0, 11), 'cls', 'level', 'equip']) o[k] = h[k]; o.time = (home.time || 0) + Math.round(playedS); o.last = Date.now(); return JSON.parse(JSON.stringify(o)); };
  S.keep = () => { if (S.guest && K.me && !S.enter) K.keepHero(S.record()); };
  S.ask = (...a) => { if (lineG && !S.hold || a[0] === 'wake' && lineG) lineG.send({ k: 'do', a: tidy(a) }); };
  S.language = () => { if (S.host) langs(); else if (lineG) lineG.send({ k: 'lang', v: getLang() }); };

  // ---------------------------------------------------------------- guest: what the host tells
  const MAKE = {
    e: (r) => { const def = r.boss ? own(BOSSES, r.type) && BOSSES[r.type] : own(ENEMIES, r.type) && ENEMIES[r.type]; return def && { slowT: 0, stunT: 0, flash: 0, sq: 0, state: 'idle', kx: 0, ky: 0, ...r, def }; },
    m: (r) => { const f = r.ally && own(FOLLOWERS, r.ally) ? FOLLOWERS[r.ally] : null, def = f || (own(MINIONS, r.type) && MINIONS[r.type]); if (!def) return null; const o = { flash: 0, atk: 0, downT: 0, sayT: 0, ...r, f, def, own: byNr(r.own) }; if (r.gear != null) o.gear = o.own.equip; if (o.cls && !own(CLASSES, o.cls)) o.cls = o.own.cls; return o; },
    s: (r) => ({ life: 1, r: 0.18, vx: 0, vy: 0, ...r }), p: (r) => (r.kind === 'npc' && !own(NPCS, r.id) ? null : { ...r }), z: (r) => ({ ...r, own: null }), w: (r) => ({ ...r }), t: (r) => ({ ...r, own: r.own != null ? byNr(r.own) : null }),
    i: (r) => { const o = { ...r, own: r.own != null ? byNr(r.own) : null }; if (r.kind === 'item' && !(o.item = cleanItem(r.item))) return null; return o; },
  };
  const FIELD = { e: 'enemies', m: 'minions', s: 'shots', p: 'props', z: 'zones', w: 'warns', t: 'things', i: 'pickups' };
  const byNr = (n) => K.heroes().find((h) => h.nr === n) || K.lead;
  function put(key, id, r) { if (!r || typeof r !== 'object') return; delete r.def; const o = MAKE[key](r); if (!o) return; o.nid = id; obj[key].set(id, o); G[FIELD[key]].push(o); if (key === 'e' && o.boss) G.boss = o; if (key === 'p' && r.kind) o.nid = id; }
  function drop(key, id) { const o = obj[key].get(id); if (!o) return; obj[key].delete(id); if (key === 'e' || key === 'm') o.dead = true; G[FIELD[key]] = G[FIELD[key]].filter((q) => q !== o); }
  function meet(f) { // a hero as everybody may see it
    if (!f || !own(CLASSES, f.cls) || !Number.isInteger(f.nr) || f.nr < 0 || f.nr >= MOST) return; let h = K.heroes().find((o) => o.nr === f.nr);
    if (!h) { h = K.runtime(K.newHero(f.cls)); h.nr = f.nr; if (f.nr) { h.guest = true; K.sharing(h, false); K.crew = [...K.crew, h]; } }
    h.cls = f.cls; h.tag = cleanName(f.name); h.level = int(f.level, 1, 300); for (const s of SLOTS) h.equip[s] = cleanItem(f.equip && f.equip[s]); h.maxHp = int(f.maxHp, 1, 1e9); h.maxRes = int(f.maxRes, 1, 1e6); h.lost = !!f.lost; h.box = typeof f.box === 'string' ? f.box : null;
    h.buffs = (Array.isArray(f.buffs) ? f.buffs : []).slice(0, 30).filter((b) => b && typeof b === 'object').map((b) => ({ ...b, t: Math.max(0.1, (+b.end || 0) - G.t) })); return h;
  }
  function takeWorld(w) { Object.assign(K.lead, cleanWorld(w)); }
  function takeOwn(y) { const c = cleanHero({ ...y, id: 'x', cls: K.me.cls, level: K.me.level, equip: K.me.equip }); for (const k of PRIVATE.slice(0, 11)) K.me[k] = c[k]; K.me.dmg = +y.dmg || 0; K.me.adj = int(y.adj, -1, 1, 0); for (const k in K.me.s) if (y.s && Number.isFinite(y.s[k])) K.me.s[k] = y.s[k]; K.refresh(); }
  function takeGlobals(g) { S.hold = !!g.hold; G.ink = g.ink ? Math.max(0, g.ink - G.t) : 0; G.lights = int(g.lights, 0, 5, 0); G.way = int(g.way, 0, 4, 0); if (G.yard) G.yard.dps = int(g.dps, 0, 1e12, 0); K.event(g.ev && typeof g.ev === 'object' ? g.ev : null); }
  function take(m) {
    if (m.k === 'no') { S.why = WHY.includes(m.why) ? m.why : 'closed'; return lineG && lineG.close(); }
    if (m.k === 'f') return quickIn(m);
    if (m.k === 's') {
      const first = m.you !== undefined; epG = m.ep;
      if (first) { nr = m.you; const lead = K.runtime(K.newHero(own(CLASSES, m.lead && m.lead.cls) ? m.lead.cls : 'knight')); lead.nr = 0; lead.id = 'host'; lead.s = zero(); K.begin(lead); }
      G.t = m.t; takeWorld(m.w); K.crew = K.crew.filter((h) => m.h.some((f) => f && f.nr === h.nr)); for (const f of m.h) meet(f); if (first) { const me = byNr(nr); me.s = zero(); me.id = home.id; K.setMe(me); }
      gotN = 0; tpNow = -1; obj = {}; K.build(m.map); // the same seed makes the same floor
      for (const key in FIELD) { obj[key] = new Map(); G[FIELD[key]] = []; for (const [id, r] of (m.l && m.l[key]) || []) put(key, id, r); }
      for (const p of m.pos || []) { const h = K.heroes().find((o) => o.nr === p.nr); if (h && Number.isFinite(p.x + p.y)) { h.x = p.x; h.y = p.y; h.hp = p.hp; h.res = p.res; h.dead = p.dead; h.a = null; } }
      takeOwn(m.y); takeGlobals(m.g); if (G.event) G.event.at = m.at; K.settled(first); trying = 0; if (S.enter) S.enter.ok(); S.keep();
    } else if (m.k === 'r') {
      if (!K.me) return; if (m.w) takeWorld(m.w); if (m.h) for (const f of m.h) meet(f); if (m.x) for (const n of m.x) { const h = K.crew.find((o) => o.nr === n); if (h && h !== K.me) K.crew = K.crew.filter((o) => o !== h); }
      if (m.l) for (const key in FIELD) { const d = m.l[key]; if (!d) continue; for (const id of d.d || []) { const o = obj[key].get(id); if (o && key === 'e') { o.dead = true; if (o === G.boss) G.boss.dead = true; } drop(key, id); } for (const [id, r] of d.a || []) put(key, id, r); for (const [id, r] of d.m || []) { const o = obj[key].get(id); if (!o || !r) continue; delete r.def; delete r.own; delete r.item; if (key === 'p' || key === 't' || key === 'z') { if (Number.isFinite(r.x)) o.x = r.x; } for (const k in r) if (r[k] === null) delete o[k]; else o[k] = r[k]; } }
      if (m.g) takeGlobals(m.g); if (m.y) takeOwn(m.y); if (m.c) for (const q of m.c) effect(q);
    }
    if (m.u) for (const u of m.u) window_(u);
  }
  const zero = () => ({ dmg: 0, hp: 0, armor: 0, crit: 5, haste: 0, move: 0, cdr: 0, gold: 0, leech: 0 });
  function effect([n, a, p]) {
    if (!Array.isArray(a)) return; if (n === '~') return K.sound(a[0]);
    if (n[0] === '+') { const k = n.slice(1), o = a[0]; if (!RAW.includes(k) || !o || typeof o !== 'object' || (k === 'waves' && !G.settings.shake)) return; for (const q in o) if (o[q] === null) delete o[q]; if (o.gear) o.gear = null; if (G[k].length < 700) G[k].push(o); return; }
    if (!own(effects, n)) return; const f = effects[n], v = a.map((x) => (x === null ? undefined : x)); if (n === 'text') v[2] = pick(String(v[2])); as(byNr(p || 0), () => f.fn(...v));
  }
  const cb = (id) => (v) => { if (id && lineG) lineG.send({ k: 'cb', id, v: v ?? null }); };
  function window_(u) {
    const [n, a, b, c] = u, U = K.screen;
    switch (n) {
      case 'toast': return U.toast(pick(String(a))); case 'banner': return U.banner(pick(String(a)), pick(String(b || '')));
      case 'loot': { const it = cleanItem(a); if (it) U.loot(it); return; } case 'got': { const it = cleanItem(a); if (it) U.got(it); return; }
      case 'dialog': { const l = lines(a).filter((x) => own(NPCS, x.who)); if (l.length) U.dialog(l, cb(b)); else cb(b)(null); return; }
      case 'story': { const l = lines(a).filter((x) => typeof x.scene === 'string'); if (l.length) U.story(l); return; } case 'cut': return U.cut();
      case 'open': if (['shop', 'board', 'company', 'way'].includes(a)) { G.way = int(b, 0, 4, 0); U.open(a); } return;
      case 'page': return U.page(int(a, 0, 24)); case 'asleep': return U.asleep(() => S.ask('wake'), 0); case 'awake': return U.awake();
      case 'mini': return K.minis(a, Array.isArray(b) ? b : [], cb(c));
    }
  }
  function quickIn(m) {
    if (m.ep !== epG || !(m.n > gotN) || !K.me) return; gotN = m.n; gap = gap * 0.85 + Math.min(0.25, Math.max(0.03, gapT)) * 0.15; gapT = 0; if (Math.abs(m.t - G.t) > 0.4) G.t = m.t; if (G.event) G.event.at = m.at;
    const aim = (o, x, y) => { if (!Number.isFinite(x + y)) return; if (Math.hypot(x - o.x, y - o.y) > 4) { o.x = x; o.y = y; o.a = null; } else o.a = { x0: o.x, y0: o.y, x, y, t: 0 }; };
    for (const [id, x, y, hp, b, z] of m.e) { const o = obj.e.get(id); if (!o) continue; aim(o, x, y); if (hp < o.hp - 0.5) { o.flash = 1; o.sq = Math.max(o.sq || 0, 0.7); } o.hp = hp; o.face = b & 1 ? 1 : -1; o.awake = !!(b & 2); o.state = b & 4 ? 'wind' : b & 8 ? 'cwind' : 'idle'; o.liftT = b & 16 ? 0.3 : 0; o.z = z || 0; if (b & 32) o.sq = Math.max(o.sq || 0, 0.6); BITS.forEach((k, i) => { o[k] = b & (64 << i) ? 0.4 : 0; }); }
    for (const [id, x, y, hp, b, dn, ha] of m.m) { const o = obj.m.get(id); if (!o) continue; aim(o, x, y); if (hp < o.hp - 0.5) o.flash = 1; o.hp = hp; o.face = b & 1 ? 1 : -1; o.mv = b & 2 ? 1 : 0; if (b & 4) { if (!o.hit) o.atk = 1; o.hit = 1; o.ha = ha; } else o.hit = 0; o.rage = b & 8 ? 1 : 0; o.downT = dn; }
    for (const q of m.h) {
      const [n, x, y, hp, res, b, atk, combo, slam, dir, rev, sp] = q, h = K.heroes().find((o) => o.nr === n); if (!h) continue; const me = h === K.me, forced = me && (m.f || tpNow !== m.tp);
      h.hp = hp; h.dead = !!(b & 4); h.hurtT = b & 8 ? 0.2 : 0; h.burnT = b & 16 ? 0.3 : 0; h.poisT = b & 32 ? 0.3 : 0; h.chillT = b & 64 ? 0.3 : 0; h.held = b & 128 ? 0.2 : 0; if (b & 256 && !(h.zT > 0)) h.zT = 0.3; if (h.dead) h.rev = rev; else h.lvlT = rev; h.combo = combo; if (slam > 0) h.slamT = slam;
      if (me) h.res = Math.abs(h.res - res) > 6 ? res : h.res + (res - h.res) * 0.3; else { h.res = res; h.face = b & 1 ? 1 : -1; h.moving = !!(b & 2); h.dirx = Math.cos(dir); h.diry = Math.sin(dir); }
      if (atk > (h.atk || 0) + 0.2) h.atk = atk;
      const ghost = me && dodgeT > 0; // rolling already, the host will say the same in a moment
      if (!ghost) { h.dash = Array.isArray(sp) && sp[0] === 'd' ? { left: sp[1], len: sp[2] || 1, roll: sp[3], air: sp[4], far: 1 } : null; h.leap = Array.isArray(sp) && sp[0] === 'l' ? { t: sp[1], dur: sp[2] || 1, h: sp[3], far: 1 } : null; h.whirl = Array.isArray(sp) && sp[0] === 'w' ? { t: sp[1], dur: sp[2] || 1 } : null; }
      if (!me) aim(h, x, y); else if (forced && !ghost) { aim(h, x, y); h.moveTo = null; }
      if (me && !ghost) { tpNow = m.tp; S.led = !!m.f; }
    }
    if (m.c) { K.me.cds = m.c.slice(0, 4).map((v) => +v || 0); K.me.dodgeCd = Math.max(dodgeT > 0 ? K.me.dodgeCd : 0, +m.c[4] || 0); K.me.potCd = +m.c[5] || 0; }
  }
  /** Moves everything between where it was and where it was last seen. */
  S.tickGuest = (dt, aim) => {
    gapT += dt; playedS += dt; if (dodgeT > 0) dodgeT -= dt; const D = gap * 1.15, glide = (o) => { const a = o.a; if (!a) return; a.t += dt; const k = Math.min(1, a.t / D); o.x = a.x0 + (a.x - a.x0) * k; o.y = a.y0 + (a.y - a.y0) * k; if (k >= 1) o.a = null; };
    for (const o of G.enemies) glide(o); for (const o of G.minions) glide(o); for (const h of K.heroes()) if (h !== K.me || S.led || dodgeT <= 0) glide(h);
    inT += dt; if (inT < 1 / 25 || !lineG || !K.me) return; inT = 0; const h = K.me, o = { k: 'i', n: ++sentN, ep: epG, tp: tpNow, x: num(h.a ? h.a.x : h.x), y: num(h.a ? h.a.y : h.y), d: num(Math.atan2(h.diry, h.dirx)), m: h.moving ? 1 : 0 }; if (aim) { o.a = 1; if (aim.auto) o.au = 1; else { o.mx = num(aim.x); o.my = num(aim.y); } } lineG.fast(o);
  };
  /** The roll starts at once, not only when the host has heard of it. */
  S.roll = (t = 0.35) => { dodgeT = t; };
  Object.defineProperty(S, 'rolling', { get: () => dodgeT > 0 }); Object.defineProperty(S, 'trying', { get: () => !!trying });
  S.flush = flush;
  return S;
}
