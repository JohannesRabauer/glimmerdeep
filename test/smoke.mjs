// Smoke tests for the parts that run without a browser: data, texts and dungeon generation.
// Run with: node test/smoke.mjs
import assert from 'node:assert/strict';
import { BAND, bandOf, hordeSize, headShare, HORDE_MAX, ACTS, CLASSES, CLASS_ORDER, ENEMIES, BOSSES, MINIONS, SLOTS, rollItem, itemName, itemPower, itemPrice, isBossFloor, xpNeed } from '../src/data.js';
import { generate, townMap, rng32 } from '../src/dungeon.js';
import { UI } from '../src/i18n.js';
import * as STORY from '../src/story.js';

let checks = 0;
const ok = (cond, msg) => { checks++; assert.ok(cond, msg); };
const both = (o, where) => ok(o && typeof o.de === 'string' && o.de.length > 0 && typeof o.en === 'string' && o.en.length > 0, 'missing de/en text: ' + where);

// --- texts -----------------------------------------------------------------
for (const [k, v] of Object.entries(UI)) ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], 'UI string ' + k);
for (const [k, v] of Object.entries(STORY.NPCS)) both(v, 'npc ' + k);
const T = await import('../src/tales.js');
const SCN = [...(await import('node:fs')).readFileSync(new URL('../src/scenes.js', import.meta.url), 'utf8').matchAll(/^  (\w+)\(c, w, h, t/gm)].map((m) => m[1]);
const full = { saved: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], owned: ['tovin'], qd: ['hens'] };
for (const p of [...T.INTRO, ...T.HOMECOMING.flat(), ...T.ending(full), ...T.ending({ saved: [1] }), ...T.ending({})]) { both(p, 'scene page'); ok(SCN.includes(p.scene), 'scene is painted: ' + p.scene); }
{ // films: every shot is painted, every line has both languages, every sound exists
  const F = await import('../src/films.js'), fs = await import('node:fs'), { SHOT_NAMES } = await import('../src/shots.js'), snd = fs.readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  ok(F.REEL.length === 25 && new Set(F.REEL.map((r) => r.id)).size === 25, 'five films for every act');
  for (const r of F.REEL) { if (r.name) both(r.name, r.id); ok(!r.seen({ acts: 0, flags: {} }) && r.seen({ acts: 5, flags: {} }) && r.seen({ acts: 0, flags: { ['f_' + r.id]: 1 } }), 'shows up in the chronicle: ' + r.id); for (const p of r.pages) { ok(SHOT_NAMES.includes(p.scene), 'shot is painted: ' + p.scene); if (p.title) both(p.title, r.id + ' title'); else if (p.scene !== 'burst') both(p, r.id); for (const l of ['de', 'en']) { const s = F.stay(p, p[l]); ok(s >= 4 && s < 13, r.id + ': time to read'); } for (const [at, name] of p.cue || []) ok(snd.includes(`case '${name}'`) && at < F.stay(p, p.en), 'sound ' + name); } }
  for (const b of ACTS.map((a) => a.boss)) ok(F.BEFORE[b] && F.AFTER[b], 'films for ' + b); ok(new Set(SHOT_NAMES).size === SHOT_NAMES.length, 'shots');
}
ok(T.HOMECOMING.length === 4 && T.NOTES.length === 5, 'a homecoming for every flame but the last, a note for every act');
for (const t of [...T.TALES, ...T.CAMP]) for (const l of t.lines) { both(l, 'tale ' + t.id); ok(STORY.NPCS[l.who], 'speaker exists: ' + l.who); }
for (const t of T.TALES) { ok(STORY.NPCS[t.npc], 'tale ' + t.id); t.when({ acts: 5, saved: [], owned: [], qd: [], flags: {} }); }
ok(new Set([...T.TALES, ...T.CAMP].map((t) => t.id)).size === T.TALES.length + T.CAMP.length, 'tale ids are unique');
T.DUOS.forEach((d) => { both(d.say, 'duo'); both(d.reply, 'duo'); });
for (const b of T.BUILDS) { both(b.name, b.id); both(b.text, b.id); both(b.done, b.id); both(b.perk, b.id); }
STORY.OMA.forEach((lines, i) => lines.forEach((ln, j) => { both(ln, `oma ${i}/${j}`); ok(STORY.NPCS[ln.who], 'speaker ' + ln.who); }));
ok(STORY.OMA.length === ACTS.length + 1, 'one granny talk per story stage');
ok(STORY.PAGES.length === 25, '25 lost pages');
STORY.PAGES.forEach((p, i) => { both(p, 'page ' + i); both(p.t, 'page title ' + i); });
STORY.WORLD.forEach((p, i) => { both(p, 'world ' + i); both(p.t, 'world title ' + i); });
ok(STORY.LIGHTS.length === ACTS.length, 'one dreamlight per act');

// --- data ------------------------------------------------------------------
ok(CLASS_ORDER.length === 7, 'seven classes');
for (const id of CLASS_ORDER) {
  const c = CLASSES[id];
  both(c.name, 'class ' + id); both(c.blurb, 'class blurb ' + id);
  ok(c.skills.length === 4, id + ' has four skills');
  ok(c.skills[0].unlock === 1, id + ' starts with a skill');
  for (const s of c.skills) { both(s.name, 'skill ' + s.id); both(s.desc, 'skill desc ' + s.id); ok(s.cost > 0 && s.cd > 0, 'skill numbers ' + s.id); if (s.minion) ok(MINIONS[s.minion], 'minion ' + s.minion); if (s.form) ok(c.forms[s.form], 'form ' + s.form); }
  ok(c.weapons.length > 0, id + ' has weapon names');
}
// --- skills and runes ------------------------------------------------------
{
  const { SKILLS, runeOn, newAt, effSkill } = await import('../src/tree.js'), { RUNES, SLOT_LEVEL, runeLevel, INSULTS, JOKES } = await import('../src/skills.js'), { POW } = (await import('../src/powers.js')).powers({ G: {}, EL: {}, MINIONS });
  const OLD = ['raise', 'nova', 'shot', 'melee', 'dash', 'leap', 'blink', 'buff', 'heal', 'minion', 'zone', 'meteor', 'form', 'warns', 'rain'], src = (await import('node:fs')).readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'), ids = new Set();
  ok(SLOT_LEVEL.length === 4 && SLOT_LEVEL[0] === 1, 'four slots, one from the start');
  for (const id of CLASS_ORDER) {
    ok(SKILLS[id].length === 8, id + ' can learn eight skills'); ok(SLOT_LEVEL.every((lv, i) => SKILLS[id].filter((s) => s.unlock <= lv).length > i), id + ' has something for every slot when it opens');
    for (const s of SKILLS[id]) {
      ok(!ids.has(s.id), 'skill id used once: ' + s.id); ids.add(s.id); both(s.name, 'skill ' + s.id); both(s.desc, 'skill desc ' + s.id);
      const known = (q, w) => ok(POW[q.type] || src.includes(`case '${q.type}'`), `type ${q.type} of ${w}`); known(s, s.id);
      ok(RUNES[s.id] && RUNES[s.id].length === 4, s.id + ' has four runes'); ok(new Set(RUNES[s.id].map((r) => r.name.de)).size === 4, 'rune names of ' + s.id);
      RUNES[s.id].forEach((r, n) => { const w = `rune ${n + 1} of ${s.id}`; both(r.name, w); both(r.desc, w + ' desc'); const e = effSkill(s, r); known(e, w); ok(JSON.stringify(e) !== JSON.stringify(s), w + ' changes something'); ok(e.cost >= 0 && e.cd > 0 && Object.values(e).every((v) => typeof v !== 'number' || Number.isFinite(v)), w + ' numbers'); if (e.minion) ok(MINIONS[e.minion], w + ' minion'); if (e.form && e.type === 'form') ok(CLASSES[id].forms[e.form], w + ' form');
        ok(!runeOn({ cls: id, level: runeLevel(s, n + 1) - 1, runes: { [s.id]: n + 1 } }, s.id) && runeOn({ cls: id, level: runeLevel(s, n + 1), runes: { [s.id]: n + 1 } }, s.id) === n + 1, w + ' opens in time'); });
    }
    let total = 0; for (let l = 1; l <= 40; l++) total += newAt(id, l).length; ok(total === 40, id + ' learns everything by level 40'); for (let l = 2; l <= 8; l++) ok(newAt(id, l).length, `${id} learns something on level ${l}`);
  }
  ok(Object.keys(RUNES).length === 56, 'runes for 56 skills');
  { const { LAMPS, ROOTS, BOX, shy, treeArt } = await import('../src/bough.js'), { PASSIVES } = await import('../src/tree.js'); ok(LAMPS.length === 8 && ROOTS.length === 3 && [...LAMPS, ...ROOTS].every(([x, y]) => x >= BOX[0] * 0.12 && x <= BOX[0] * 0.88 && y > 30 && y < BOX[1] - 60), 'a place in the tree for every skill and trait');
    for (const c of Object.keys(SKILLS)) for (const s of [...SKILLS[c], ...PASSIVES[c]]) for (const l of ['de', 'en']) { const n = shy(s.name[l]); ok(n.replace(/\u00AD/g, '') === s.name[l] && n.split(/[ \u00AD-]/).every((w) => w.length <= 11), 'the name fits under its lantern: ' + s.name[l]); }
    const art = treeArt(Array(8).fill(true), Array(8).fill(true), [1, 1, 1]); ok(!/NaN|undefined/.test(art) && art.match(/class="on"/g).length === 11, 'the tree lights up'); } for (const l of [INSULTS, JOKES]) l.forEach((x, i) => both(x, 'one-liner ' + i));
}
ok(hordeSize(1, 1) === 1 && hordeSize(2, 1) === 2 && hordeSize(3, 1) === 3, 'the horde starts with one and grows with the first levels');
for (let l = 1; l < 80; l++) for (let r = 1; r <= 10; r++) { const n = hordeSize(l, r); ok(n >= 1 && n <= HORDE_MAX && hordeSize(l + 1, r) >= n && hordeSize(l, r + 1) >= n, `horde at ${l}/${r}`); ok(n === HORDE_MAX || (n + 1) * headShare(n + 1) > n * headShare(n), 'one more is always better'); }
for (const b of BAND) { both(b.name, 'guest ' + b.type); both(b.desc, 'guest desc ' + b.type); ok(MINIONS[b.type], 'guest ' + b.type); }
ok(bandOf(3, 1).join() === 'skelly,skelly,skelly' && bandOf(3, 3).includes('bhound') && new Set(bandOf(7, 14)).size === 5, 'new guests come as soon as they may'); ok(bandOf(4, 20, 31).length === 4 && bandOf(6, 20, 1 | 4).every((t) => t !== 'skelly' && t !== 'lampghost') && bandOf(5, 2, 1).every((t) => t === 'skelly'), 'who is told to stay at home does, but somebody always comes');
for (let l = 1; l < 40; l++) for (let a = 0; a < 32; a++) ok(bandOf(12, l, a).length === 12 && bandOf(12, l, a).every((t) => BAND.find((b) => b.type === t).lv <= l), `band at ${l}/${a}`);
ok(CLASSES.shifter.forms.panda, 'the shapeshifter can become a panda');
for (const a of ACTS) {
  both(a.name, 'act ' + a.id);
  for (const m of a.mobs) ok(ENEMIES[m], 'enemy ' + m);
  ok(BOSSES[a.boss], 'boss ' + a.boss);
  both(STORY.NPCS[a.boss], 'boss npc ' + a.boss);
  for (const saved of [[], [3, 5, 9]]) STORY.bossPost(a.boss, saved).forEach((ln) => { both(ln, 'after the fight ' + a.boss); ok(STORY.NPCS[ln.who], 'speaker ' + ln.who); });
  STORY.townBoss(a.boss, 5).forEach((ln) => both(ln, 'after the story ' + a.boss));
  ok(STORY.BRACK_JOST.length === 3 && STORY.BRACK_JOST.every((x) => x.de && x.en), 'Brack knows about Jost');
  ok(STORY.BOSS_PRE[a.boss] && STORY.BOSS_POST[a.boss] && STORY.TOWN_BOSS[a.boss], 'boss dialogs ' + a.boss);
  for (const p of BOSSES[a.boss].patterns) if (p.t === 'summon') ok(ENEMIES[p.type], 'boss summon ' + p.type);
}
for (const [k, e] of Object.entries(ENEMIES)) { both(e.name, 'enemy ' + k); if (e.split) ok(ENEMIES[e.split], 'split ' + e.split); }
for (let l = 1; l < 40; l++) ok(xpNeed(l + 1) > xpNeed(l), 'xp curve rises');

// --- items -----------------------------------------------------------------
const rnd = rng32(42);
const seenRar = new Set();
for (let i = 0; i < 3000; i++) {
  const cls = CLASS_ORDER[i % 7], it = rollItem(rnd, 1 + (i % 20), cls);
  seenRar.add(it.rar);
  ok(SLOTS.includes(it.slot), 'slot');
  for (const lang of ['de', 'en']) { const n = itemName(it, lang); ok(n && !n.includes('undefined'), 'item name ' + n); }
  ok(itemPower(it) > 0 && itemPrice(it) > 0, 'item power and price');
}
{ // legendary items: all texts are there, all of them can drop, old saved ones still mean the same
  const { LEGENDS, SIGNATURE, legendOf, legCount } = await import('../src/relics.js'), { temper } = await import('../src/data.js'), ids = new Set();
  const all = [...Object.values(LEGENDS).flat(), ...CLASS_ORDER.map((c) => SIGNATURE[c])];
  for (const g of all) { ok(!ids.has(g.id), 'legend id used once: ' + g.id); ids.add(g.id); both(g, 'legend ' + g.id); both(g.desc, 'legend desc ' + g.id); both(g.say, 'legend saying ' + g.id); }
  ok(['oath', 'shift', 'crown', 'drown', 'relief', 'shard', 'fang', 'ember'].every((id, i) => LEGENDS[SLOTS[i >> 1]][i % 2].id === id), 'legendary items in old saves keep their names');
  const got = new Set(); for (let i = 0; i < 4000; i++) { const it = rollItem(rnd, 1 + (i % 20), CLASS_ORDER[i % 7], { minRar: 3 }), g = legendOf(it); ok(g, 'a legendary item is one'); got.add(g.id); const p = itemPower(it); temper(it, 21); ok(itemPower(it) >= p && it.ilvl === 21, 'reworking never makes it worse'); }
  ok(got.size === all.length, 'every legendary item can drop');
  const have = SLOTS.flatMap((s) => Array.from({ length: legCount(s) }, (_, i) => s + i)).filter((k) => k !== 'hat3');
  ok(rollItem(rnd, 5, 'monk', { slot: 'hat', minRar: 3, have }).leg === 3, 'rather one the hero has not got yet');
}
ok(seenRar.size === 4, 'all rarities drop');
ok(rollItem(rnd, 5, 'monk', { slot: 'hat', minRar: 2 }).rar >= 2, 'minimum rarity is respected');

// --- dungeons --------------------------------------------------------------
function reach(map, sx, sy) {
  const seen = new Uint8Array(map.w * map.h), q = [Math.floor(sy) * map.w + Math.floor(sx)];
  seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h];
    for (const n of [c - 1, c + 1, c - map.w, c + map.w]) if (map.tiles[n] === 1 && !seen[n]) { seen[n] = 1; q.push(n); }
  }
  return (x, y) => seen[Math.floor(y) * map.w + Math.floor(x)] === 1;
}
for (let floor = 1; floor <= 46; floor++) {
  for (let seed = 1; seed <= 24; seed++) {
    const map = generate(floor, seed * 7919 + floor);
    const at = `floor ${floor} seed ${seed}`;
    const r = reach(map, map.start.x, map.start.y);
    ok(r(map.start.x, map.start.y), 'start is walkable, ' + at);
    if (isBossFloor(floor)) { ok(map.boss && !map.exit, 'boss floor has a boss, ' + at); ok(r(map.boss.x, map.boss.y), 'boss reachable, ' + at); ok(Math.hypot(map.boss.x - map.start.x, map.boss.y - map.start.y) > 8, 'boss is not next to the start, ' + at); }
    else { ok(map.exit && !map.boss, 'normal floor has stairs, ' + at); ok(r(map.exit.x, map.exit.y), 'stairs reachable, ' + at); }
    ok(map.spawns.filter((s) => s.type !== 'pot').length >= 6, 'enough enemies, ' + at);
    for (const s of map.spawns) { ok(ENEMIES[s.type], 'spawn type ' + s.type); ok(r(s.x, s.y), 'spawn reachable, ' + at); ok(Math.hypot(s.x - map.start.x, s.y - map.start.y) > 2, 'no spawn on the start, ' + at); }
    const calm = (o, d) => ![...map.props, ...map.spawns].some((p) => Math.hypot(p.x - o.x, p.y - o.y) < d);
    if (map.exit) ok(calm(map.exit, 4.5), 'nothing happens near the stairs, ' + at);
    if (map.wild) { ok(map.exit.ax && map.up.ax, 'no stairs in the open, ' + at); ok(!!map.exit.door === ((floor - 1) % 9 === 1), 'only the last stretch of a land ends at a door, ' + at); }
    ok(map.up && r(map.up.x, map.up.y) && calm(map.up, 1.8), 'a quiet way back up, ' + at); { const d = Math.hypot(map.up.x - map.start.x, map.up.y - map.start.y); ok(d > 1.75 && d < 4.5, 'the way up is near the start, not on it, ' + at); }
    for (const p of map.props) ok(r(p.x, p.y), p.kind + ' reachable, ' + at);
    ok(map.props.filter((p) => p.kind === 'page').length === 1, 'one dream page spot, ' + at);
    if (map.wild) { for (const i of map.small.keys()) ok(map.tiles[i] === 1, 'small growth can be walked over, ' + at); for (const i of map.big) ok(!map.tiles[i] && !map.small.has(i), 'a big tree blocks, ' + at); for (const p of map.props) ok(!map.small.has(Math.floor(p.y) * map.w + Math.floor(p.x)), 'nothing stands in the growth, ' + at); }
    for (let x = 0; x < map.w; x++) ok(!map.tiles[x] && !map.tiles[(map.h - 1) * map.w + x], 'closed border, ' + at);
    for (let y = 0; y < map.h; y++) ok(!map.tiles[y * map.w] && !map.tiles[y * map.w + map.w - 1], 'closed border, ' + at);
  }
}
{ const y = (await import('../src/dungeon.js')).yardMap(), r = reach(y, y.start.x, y.start.y); for (const s of [...y.spawns, ...y.props]) ok(r(s.x, s.y), 'the training yard can be walked: ' + (s.type || s.kind)); for (const w of [0, 1]) { const m = townMap(w, 5), d = m.props.find((p) => p.kind === 'dummy'); ok(d && reach(m, m.start.x, m.start.y)(d.x, d.y), 'the straw man can be reached'); } }
const a = generate(4, 123), b = generate(4, 123);
ok(a.tiles.join() === b.tiles.join(), 'same seed gives the same dungeon');
const Q = await import('../src/quests.js');
const town = townMap();
{
  const t1 = townMap(1), r1 = reach(t1, t1.start.x, t1.start.y);
  for (const p of t1.props) if (p.kind === 'npc') ok(r1(p.x, p.y), 'npc reachable in Greystone: ' + p.id);
  for (const k of ['well', 'board', 'cart', 'stall']) ok(town.props.some((p) => p.kind === k) && t1.props.some((p) => p.kind === k), 'both villages have a ' + k);
}
ok(Q.PEOPLE.length === 10 && Q.HOMES.length === 10, 'ten missing people with a home');
Q.PEOPLE.forEach((p, i) => { both(p.name, 'person ' + i); both(p.free, 'freed ' + i); both(p.home, 'home ' + i); both(p.late, 'late ' + i); ok(Q.homeLine(i, 5) === p.late && Q.homeLine(i, 4) === p.home, 'they have something new to say once the story is over ' + i); });
ok(STORY.omaFor({ acts: 2, saved: [5] })[1].de.includes('Jost') && STORY.omaFor({ acts: 2, saved: [] }) === STORY.OMA[2], 'Hedda knows that Jost is back');
ok(STORY.bossPost('knollo', [3]).length === 4 && STORY.bossPost('king', [9]).length === 7 && STORY.bossPost('king', []) === STORY.BOSS_POST.king, 'the guardians hear who is home');
ok(new Set(Q.QUESTS.map((x) => x.id)).size === Q.QUESTS.length, 'quest ids are unique');
for (const x of Q.QUESTS) { both(x.title, x.id); both(x.text, x.id); both(x.done, x.id); ok(x.ev !== 'kill' || ACTS[x.act].mobs.includes(x.of), 'quest monster lives in that act: ' + x.id); }
for (const x of Q.QUESTS.filter((x) => x.ev === 'rescue')) ok(x.n === 2 && Q.rescueOf(x).every((i) => Q.PEOPLE[i]), 'rescue quest is about two real people: ' + x.id);
ok(new Set(Q.QUESTS.filter((x) => x.ev === 'rescue').flatMap(Q.rescueOf)).size === Q.PEOPLE.length, 'everybody missing belongs to exactly one quest');
for (const k in Q.TALK) Q.TALK[k].forEach((l) => both(l, 'talk ' + k));
for (const id in Q.FOLLOWERS) { const f = Q.FOLLOWERS[id]; both(f.name, id); both(f.desc, id); both(f.boss, id); f.lines.forEach((l) => both(l, id)); ok(!f.quest || Q.QUESTS.some((x) => x.id === f.quest), 'unlock quest exists: ' + id); }
const tr = reach(town, town.start.x, town.start.y);
for (const p of town.props) if (p.kind === 'npc') ok(tr(p.x, p.y), 'npc reachable in town: ' + p.id);
for (const b of T.BUILDS) { ok(tr(b.x, b.y), 'building stands on free ground: ' + b.id); ok(!town.props.some((p) => Math.hypot(p.x - b.x, p.y - b.y) < 0.9), 'building blocks nobody: ' + b.id); }
{ // every land has its own gate
  const { WAYS } = await import('../src/data.js');
  ok(WAYS.length === ACTS.length, 'one way out per act');
  WAYS.forEach((g, i) => {
    both(g.name, 'way ' + i); both(g.to, 'way to ' + i);
    for (const acts of [0, 1, 2, 3, 4, 5]) {
      const m = townMap(g.town, acts), r = reach(m, m.start.x, m.start.y), p = m.props.find((q) => q.kind === 'way' && q.way === i), at = Math.floor(g.y) * m.w + Math.floor(g.x);
      ok(p && p.locked === acts < i && p.goal === (acts === i), 'gate state ' + i + '/' + acts);
      ok((m.tiles[at] === 1) === !p.locked, 'a locked gate is shut ' + i + '/' + acts);
      if (!p.locked) ok(r(g.x, g.y), 'gate reachable ' + i + '/' + acts);
      ok(!m.props.some((q) => q !== p && Math.hypot(q.x - g.x, q.y - g.y) < 2), 'nobody blocks gate ' + i);
      ok(m.road.size > 8, 'a path leads to the gates');
    }
  });
}
ok(town.props.some((p) => p.kind === 'well') && town.props.some((p) => p.kind === 'lantern'), 'town has a well and a lantern');

{ // two copies of the saved games, on this device and in Google Drive
  const { merge, choose } = await import('../src/merge.js');
  const h = (id, last, lv = 1) => ({ id, last, level: lv }), side = (heroes, gone = {}) => ({ heroes: [0, 1, 2].map((i) => heroes[i] || null), gone }), ids = (m) => m.heroes.map((x) => (x ? x.id + x.last : '-')).join();
  let m = merge(side([h('a', 5)]), side([])); ok(ids(m) === 'a5,-,-' && !m.ask.length, 'first backup keeps the local hero');
  m = merge(side([]), side([null, h('a', 5)])); ok(ids(m) === '-,a5,-', 'a new device gets the hero in the same slot');
  m = merge(side([h('a', 5)]), side([h('a', 9)]), { a: 5 }); ok(ids(m) === 'a9,-,-' && !m.ask.length, 'only the other device moved on');
  m = merge(side([h('a', 9)]), side([h('a', 5)]), { a: 5 }); ok(ids(m) === 'a9,-,-' && !m.ask.length, 'only this device moved on');
  m = merge(side([h('a', 9)]), side([h('a', 8)]), { a: 5 }); ok(m.ask.length === 1 && m.ask[0].slot === 0, 'both moved on: ask');
  choose(m, m.ask[0], true, 20); ok(ids(m) === 'a20,-,-' && !m.ask.length && !m.gone.a, 'the chosen version is the newest');
  m = merge(side([h('a', 5)]), side([h('b', 6)])); ok(ids(m) === 'a5,b6,-' && !m.ask.length, 'different heroes in one slot both survive');
  m = merge(side([h('a', 5)], { b: 7 }), side([h('a', 5), h('b', 6)])); ok(ids(m) === 'a5,-,-' && m.gone.b === 7, 'a deleted hero stays deleted');
  m = merge(side([h('a', 5)], { b: 7 }), side([h('a', 5), h('b', 9)])); ok(ids(m) === 'a5,b9,-', 'played after the deletion: comes back');
  m = merge(side([h('a', 1), h('b', 2), h('c', 3)]), side([h('d', 4)])); ok(!m.ask.length && ids(m) === 'a1,b2,c3,d4', 'four heroes: room for all');
  m = merge(side([h('a', 1), h('b', 2), h('c', 3)]), side([h('d', 4), h('e', 5), h('f', 6)])); ok(!m.ask.length && ids(m) === 'a1,b2,c3,d4,e5,f6', 'six heroes: room for all');
  m = merge({ heroes: Array.from({ length: 40 }, (_, i) => h('l' + i, i + 1)) }, { heroes: Array.from({ length: 60 }, (_, i) => h('r' + i, i + 1)) }); ok(!m.ask.length && m.heroes.filter(Boolean).length === 100 && m.heroes[39].id === 'l39', 'a hundred heroes');
  m = merge({ heroes: [] }, { heroes: [] }); ok(m.heroes.length === 0 && !m.ask.length, 'nobody at all');
  // random histories: no hero may vanish without a question or a deletion
  let seed = 1; const r = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let k = 0; k < 3000; k++) {
    const mk = () => side([0, 1, 2].map(() => (r(3) ? h('abcdef'[r(6)], 1 + r(6)) : null)).filter((x, i, l) => !x || l.findIndex((y) => y && y.id === x.id) === i), r(3) ? {} : { ['abcdef'[r(6)]]: r(7) });
    const l = mk(), q = mk(), x = merge(l, q, r(2) ? { a: r(6), b: r(6) } : {}), have = new Set(x.heroes.filter(Boolean).map((y) => y.id));
    ok(have.size === x.heroes.filter(Boolean).length, 'no hero twice');
    for (const y of [...l.heroes, ...q.heroes]) if (y) ok(have.has(y.id) || x.gone[y.id] >= y.last || x.ask.some((z) => z.remote.id === y.id), 'no hero lost silently');
    for (const z of x.ask) ok(x.heroes[z.slot] && z.local && z.remote, 'every question is complete');
  }
}
{ // every text the guest screens ask for exists
  const { tr } = await import('../src/i18n.js');
  for (const k of ['home', 'wait', 'newer', 'same', 'busy', 'unsaved', 'pick', 'picked', 'new', 'other', 'up', 'down', 'own', 'here', 'd', 'mouse', 'rules']) ok(tr('gu_' + k) && tr('gu_' + k) !== 'gu_' + k, 'text gu_' + k);
  for (const w of ['mara', 'krimm']) for (let i = 0; i < 7; i++) ok(tr(w + i) && tr(w + i) !== w + i, 'shop line ' + w + i);
  for (const k of ['login', 'error', 'newer', 'popup', 'closed']) ok(tr('cl_' + k) !== 'cl_' + k && tr('cl_' + k), 'text cl_' + k);
}
{ // music: every score fits its bars, every place and guardian has a piece
  const { THEMES } = await import('../src/music.js'); for (const id of ['title', 'town', 'town1', 'cellar', 'grotto', 'mines', 'library', 'castle', 'boss0', 'boss1', 'boss2', 'boss3', 'boss4']) ok(THEMES[id], 'piece ' + id);
  for (const [id, t] of Object.entries(THEMES)) for (const [v, s] of Object.entries(t)) if (typeof s === 'string') for (const b of s.split('|')) ok(b.length === t.bar && /^[0-9a-ex.]+$/.test(b), `score of ${id}, ${v}: ${b}`);
}
{ const { eventOf, isWild, CAMPAIGN_FLOORS } = await import('../src/data.js'); let n = 0; for (let f = 1; f <= 90; f++) { const v = eventOf(f); ok(!v || (!isBossFloor(f) && !isWild(f)), 'no special rules on floor ' + f); if (v && f <= CAMPAIGN_FLOORS) n++; } ok(n === 14, 'two unusual floors in every act, three from the second on'); }
{ const { MODES } = await import('../src/data.js'); ok(MODES.length === 3 && MODES[1].hp === 1 && MODES[1].dmg === 1, 'the middle difficulty changes nothing'); for (const m of MODES) { both(m.name, 'difficulty'); both(m.desc, 'difficulty text'); } }
{ // playing online: whatever comes from somebody else's computer is made harmless, and what is real stays as it is
  const { cleanHero, cleanItem, cleanName, cleanWorld } = await import('../src/sync.js'), { makeCode, readCode, showCode, packet, packets } = await import('../src/net.js'), { tr, tr2, L2, pick, mixed, setLang, getLang } = await import('../src/i18n.js'), D = await import('../src/data.js');
  const evil = '<img src=x onerror=alert(1)>', dirty = (o) => /[<>]/.test(JSON.stringify(o)), junk = [null, undefined, 5, evil, NaN, -1, 1e99, [], [evil], {}, { [evil]: evil }, true, '__proto__', 'constructor'];
  for (const k of ['level', 'xp', 'gold', 'potions', 'ranks', 'points', 'equip', 'inv', 'load', 'runes', 'pas', 'skSeen', 'id', 'cls']) for (const v of junk) { const h = cleanHero({ id: 'h1', cls: 'knight', [k]: v }); ok(!h || (!dirty(h) && Number.isInteger(h.level) && h.level > 0 && h.ranks.every(Number.isInteger) && h.inv.every(Boolean) && Object.hasOwn(D.CLASSES, h.cls)), 'hero with a strange ' + k); }
  for (const k of ['maxFloor', 'acts', 'pages', 'flags', 'kills', 'town', 'comp', 'owned', 'saved', 'q', 'qd', 'bid', 'bounties', 'built', 'diff']) for (const v of [...junk, 'b:' + evil + ':3:1', 'b:constructor:3:1']) { const w = cleanWorld({ [k]: v }); ok(!dirty(w) && Object.getPrototypeOf(w) === Object.prototype, 'story with a strange ' + k); }
  for (const v of junk) { ok(cleanWorld(v), 'no story at all'); ok(!dirty(cleanItem(v)), 'no item'); ok(!dirty(cleanName(v)) && cleanName(v).length <= 16, 'name'); }
  for (let i = 0; i < 300; i++) for (const cls of Object.keys(D.CLASSES)) { const it = D.rollItem(Math.random, 1 + (i % 60), cls), c = cleanItem(JSON.parse(JSON.stringify(it))); ok(c && JSON.stringify(Object.entries(c.aff).sort()) === JSON.stringify(Object.entries(it.aff).sort()) && c.base === it.base && c.rar === it.rar && c.leg === it.leg && c.ilvl === it.ilvl && c.adj === it.adj, 'a real item goes through unchanged: ' + JSON.stringify([it, c])); }
  const story = { maxFloor: 7, acts: 1, pages: [0, 3], flags: { mara: 1, 'c_x': 1 }, kills: 9, town: 0, comp: ['runa'], owned: ['runa'], saved: [1], q: { 'b:rat:20:0': 3 }, qd: [], bid: 'b:rat:20:0', bounties: 2, built: [], diff: 1 }; { const mob = Object.keys(D.ENEMIES)[0], s = JSON.parse(JSON.stringify(story).replaceAll('b:rat', 'b:' + mob)); ok(JSON.stringify(cleanWorld(s)) === JSON.stringify(cleanWorld(cleanWorld(s))) && Object.keys(cleanWorld(s).q).length === 1 && cleanWorld(s).bid && Object.keys(cleanWorld(s)).length === 15, 'a real story goes through unchanged'); }
  for (let i = 0; i < 200; i++) { const c = makeCode(); ok(readCode(c) === c && readCode(' ' + showCode(c).toLowerCase() + ' ') === c && readCode('https://a.b/c/?x=1#room=' + c) === c, 'code ' + c); } for (const c of ['', 'abc', 'ABCDEFG0', evil, null]) ok(readCode(c) === '', 'no code: ' + c);
  { const a = packet(0x30, [1, 2, 3], new Uint8Array(300)), b = packet(0xc0), all = new Uint8Array([...a, ...b]); for (let i = 0; i <= all.length; i += 7) { const [l1, rest] = packets(all.slice(0, i)), [l2] = packets(new Uint8Array([...rest, ...all.slice(i)])); ok(l1.length + l2.length === 2 && [...l1, ...l2][0][1].length === 303, 'packets cut at ' + i); } }
  const was = getLang(); for (const l of ['de', 'en']) { setLang(l); mixed.on = false; ok(tr2('floor', { n: 3 }) === tr('floor', { n: 3 }), 'one language: as always'); mixed.on = true; const s = tr2('net_came', { p: L2({ de: 'Mönch', en: 'Monk' }) }) + ' ' + tr2('floor', { n: 3 }); setLang(l === 'de' ? 'en' : 'de'); ok(pick(s) === (l === 'de' ? 'Monk is here. ' : 'Mönch ist da. ') + tr('floor', { n: 3 }), 'everybody reads their own language: ' + pick(s)); } mixed.on = false; setLang(was);
  const src = (await import('node:fs')).readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8'); for (const w of ['code', 'pick', 'relay', 'nobody', 'blocked', 'version', 'closed', 'full', 'same', 'hero', 'kicked', 'lost']) ok(tr('nw_' + w) !== 'nw_' + w, 'reason ' + w); for (const [, k] of src.matchAll(/tr\('(net\w*)'/g)) ok(tr(k) !== k, 'text ' + k);
}
{ // the village talks about it once, and once more when it is over
  const GR = await import('../src/grudge.js'), h = { flags: {}, grudge: null }; ok(GR.gossip(h) === null, 'no news'); for (let i = 0; i < GR.NAMES.length; i++) for (const n of [1, 2, 3, 12]) { h.grudge = { t: 'rat', i, n, f: 3 }; const l = GR.gossip(h); ok(l && l.every((q) => q.who && !/\{/.test(q.de + q.en)) && l.some((q) => q.de.includes(GR.NAMES[i].de) && q.en.includes(GR.NAMES[i].en)), 'news about ' + i); for (const q of l) both(q, 'news'); ok(GR.gossip(h) === null, 'told only once'); }
  h.grudge = null; h.flags.nemw = 3; ok(GR.gossip(h) && GR.gossip(h) === null, 'and once when it is over');
}
{ // duty slips: whatever is signed stays harmless data, and nothing makes a floor impossible
  const SL = await import('../src/slips.js'), { hasGlyph } = await import('../src/glyphs.js'); for (const [id, s] of Object.entries(SL.SLIPS)) { both(s.name, id); both(s.plus, id); both(s.minus, id); ok(hasGlyph(s.icon), 'sign of ' + id); }
  ok(SL.cleanSlips(['overtime', 'overtime', 'constructor', 'print', 5, null]).join() === 'overtime' && !SL.cleanSlips('x').length, 'slips are cleaned');
  for (let i = 0; i < 300; i++) { let have = []; for (let f = 0; f < 14; f++) { const l = SL.offer(have); ok(l.length <= 3 && !l.some((q) => have.includes(q)), 'offer'); if (!l.length) break; have = SL.sign(have, l[i % l.length]); ok(new Set(have).size === have.length && !have.includes('print'), 'signed'); } const m = SL.fuse({ hp: 1, dmg: 1, xp: 1, gold: 1, luck: 0 }, have); ok(m.hp < 1.5 && m.dmg < 1.5 && m.xp < 4 && m.gold < 4 && SL.times(have, 'myHp') > 0.7, 'all of them together'); }
}
{ // whoever brings a hero down gets a name: what is saved of it survives anything, and nobody is promoted into hitting harder
  const GR = await import('../src/grudge.js'); for (const o of [...GR.NAMES, ...GR.RANKS]) both(o, 'grudge'); for (const v of [null, 5, 'x', {}, { t: 'constructor' }, { t: 'pot' }, { t: 'nobody' }]) ok(GR.cleanGrudge(v) === null, 'no grudge');
  const g = GR.cleanGrudge({ t: 'rat', i: 999, n: -3, f: '<b>' }); ok(g && GR.nameOf(g) && GR.rankOf(g) && g.n === 1 && g.f === 1, 'grudge is cleaned'); for (let i = 0; i < 9; i++) both(GR.greeting({ ...g, n: 1 + i }), 'greeting');
  for (const elite of [false, true]) { const e = GR.promote({ r: 0.3, hp: 10, maxHp: 100, dmg: 7, elite }, g, ['fire']); ok(e.hp > 100 && e.hp === e.maxHp && e.dmg === 7 && e.elite && e.mod, 'promotion'); } ok(GR.turnsUp(g, 1) && GR.turnsUp(g, 4) && !GR.turnsUp({ ...g, f: 9 }, 4), 'turns up');
}
{ // recorded voices: every take is on the tape, belongs to somebody known, and the tape gets published
  const { WHO } = await import('../src/takes.js'), { CUTS } = await import('../src/cuts.js'), { THROATS } = await import('../src/voices.js'), fs = await import('node:fs'), at = (p) => new URL('../' + p, import.meta.url);
  for (const [who, [rate, feel]] of Object.entries(WHO)) { ok(THROATS.includes(who) && rate > 0.3 && rate < 2, 'throat ' + who); for (const l of Object.values(feel)) for (const n of l.split(' ')) ok(CUTS[n]?.[1] > 0.05, 'take ' + n); }
  let end = 0; for (const [n, [from, len]] of Object.entries(CUTS)) { ok(from >= end, 'takes do not overlap: ' + n); end = from + len; } ok(fs.statSync(at('sounds/voices.mp3')).size > 1e5, 'the tape is there');
  for (const f of fs.readdirSync(at('.github/workflows'))) { const y = fs.readFileSync(at('.github/workflows/' + f), 'utf8'); if (y.includes('_site/')) ok(/cp -r .*\bsounds\b.*_site/.test(y), 'the tape is published'); }
}
{ // 3D models: the files are whole, small enough and published, and everybody the game knows is made of parts that exist
  const fs = await import('node:fs'), zlib = await import('node:zlib'), at = (p) => new URL('../' + p, import.meta.url), { CAST, STEP, heroFigure } = await import('../src/cast.js'), book = {};
  for (const n of ['people', 'beasts', 'things']) {
    const raw = fs.readFileSync(at('models/' + n + '.bin')), b = zlib.gunzipSync(raw), l = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + l).toString()); ok(raw.length < 2e6, n + ' stays small');
    for (const [k, m] of Object.entries(head)) { ok(!book[k], 'model name is used once: ' + k); book[k] = m; for (const [p, q] of Object.entries(m.parts)) ok(q.n > 0, 'part has corners: ' + k + '.' + p); }
  }
  for (const [shape, k] of Object.entries(CAST)) {
    const m = book[k.f.m]; ok(m, 'model of ' + shape); for (const p of k.f.parts) ok(m.parts[p], shape + ' is made of ' + p);
    for (const c of Object.values(k.a || {})) for (const x of c.split('+')) ok(x === 'T' || m.clips[x], shape + ' moves: ' + x); for (const p of Object.keys({ ...k.f.dye, ...(k.d ? k.d('#aa8866') : {}) })) ok(m.parts[p], shape + ' is dyed: ' + p);
  }
  // whoever walks repeats the movement and keeps pace with the ground, or it slides
  for (const [shape, k] of Object.entries(CAST)) { const m = book[k.f.m], run = k.a ? k.a.run : m.clips.run ? 'run' : null, idle = k.a ? k.a.idle : 'idle'; if (idle !== 'T') ok(m.clips[idle].loop, shape + ' does not freeze while standing'); if (run && run !== 'T') { ok(m.clips[run].loop, shape + ' does not freeze while walking'); if (run !== idle) ok(STEP[k.f.m]?.[run]?.[0] > 0, shape + ' has a length of step'); } }
  for (const c of ['run', 'run2', 'walk', 'shamble', 'fists']) ok(book.man.clips[c].loop, 'people repeat: ' + c); for (const [m, l] of Object.entries(STEP)) for (const c in l) ok(book[m].clips[c]?.loop, m + ' repeats: ' + c);
  for (const [k, e] of [...Object.entries(ENEMIES), ...Object.entries(BOSSES), ...Object.entries(MINIONS)]) if (e.shape && e.shape !== 'pot') ok(CAST[e.shape], 'cast in 3D: ' + k + ' (' + e.shape + ')');
  ok(fs.readFileSync(at('models/CREDITS.md'), 'utf8').includes('CC0'), 'the makers are named');
  for (const f of fs.readdirSync(at('.github/workflows'))) { const y = fs.readFileSync(at('.github/workflows/' + f), 'utf8'); if (y.includes('_site/')) ok(/cp -r .*\bmodels\b.*_site/.test(y), 'the models are published'); }
}
console.log(`OK – ${checks} checks passed`);
