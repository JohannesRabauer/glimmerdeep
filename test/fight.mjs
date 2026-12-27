// Plays the real game without a browser: old saved games, real fights with every class, every rune and every guardian.
import { pretendBrowser } from './browser.mjs';
const web = pretendBrowser(), KEY = 'funkeltief-save-v1';
const { boot, newGame, continueGame, setSetting, setVol } = await import('../src/game.js');
const { CLASS_ORDER, MODES, setLang } = { ...(await import('../src/data.js')), ...(await import('../src/i18n.js')) };
let checks = 0, bad = 0; const mishaps = []; { const say = console.error; console.error = (...a) => { if (String(a[0]).startsWith('Glimmerdeep, ')) mishaps.push(String(a[0]).slice(0, 200)); say(...a); }; } // the game goes on after a mistake while drawing, the test does not
const ok = (c, msg) => { checks++; if (!c) { bad++; if (bad < 40) console.error('✗ ' + msg); } };
const attempt = (what, fn) => { try { return fn(); } catch (e) { ok(false, `${what}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); } };
boot(); const FT = globalThis.FT, G = FT.G;
/** Clicks away everything that is open: scenes, dialogs, windows. */
const quiet = () => { for (let i = 0; i < 80 && FT.ui.blocking(); i++) { for (const id of ['storySkip', 'sleepBtn']) for (const f of document.getElementById(id).on.click || []) f({ target: { closest: () => 1 } }); for (const f of document.getElementById('sleep').on.click || []) f({ target: { closest: () => 1 } }); FT.ui.advance(); FT.ui.close(); } };
const sane = (what) => { const P = FT.P; for (const k of ['hp', 'maxHp', 'res', 'x', 'y', 'xp', 'gold', 'level']) ok(Number.isFinite(P[k]), `${what}: ${k} is ${P[k]}`); for (const e of G.enemies) if (!Number.isFinite(e.hp + e.x + e.y + e.dmg)) { ok(false, `${what}: ${e.type} has hp ${e.hp}, dmg ${e.dmg}, at ${e.x}/${e.y}`); break; } };
const run = (sec, each) => { for (let i = 0; i < sec * 30; i++) { if (each) each(i); FT.tick(1 / 30); if (FT.ui.blocking()) quiet(); } };
const hero = (cls, lv, diff) => { newGame(cls, 0, diff); quiet(); const P = FT.P; for (let i = 0; i < 9; i++) P.flags['cut' + i] = 1; P.level = lv; P.ranks = [3, 3, 3, 3]; FT.fillSlots(); FT.recalc(); P.hp = P.maxHp; return P; };
const enter = (f) => { FT.kept.clear(); FT.enterFloor(f); quiet(); };

// ---------------------------------------------------------------- saved games of every age
const item = { slot: 'weapon', cls: 'knight', rar: 3, ilvl: 5, dmg: 20, aff: { dmg: 5 }, leg: 0, id: 'x1' };
const base = { cls: 'knight', level: 9, xp: 10, gold: 321, potions: 2, ranks: [2, 1, 1, 0], points: 1, equip: { weapon: item }, inv: [], acts: 1, flags: {}, kills: 50 };
const cases = [
  ['one hero, 15 floors', { hero: { ...base, maxFloor: 5, pages: [0, 3], picks: [1, 0, 0, 0] } }, 13],
  ['three heroes, 25 floors', { heroes: [{ ...base, sv: 2, maxFloor: 6, pages: [1], picks: [2, 1, 0, 0] }, null, null] }, 9 + 3],
  ['35 floors', { heroes: [{ ...base, sv: 3, maxFloor: 8, pages: [], picks: [] }] }, 9 + 3],
  ['before the runes', { heroes: [{ ...base, sv: 4, maxFloor: 12, pages: [], picks: [1, 1, 1, 0], mates: { monk: { level: 5, ranks: [1, 1, 0, 0], picks: [1, 0, 0, 0] } } }] }, 12],
  ['before difficulty and volume', { settings: { sound: true, music: false, shake: true }, heroes: [{ ...base, sv: 5, maxFloor: 20, pages: [], load: ['spin', 'rush', 'anvil', null], runes: { spin: 2 }, skSeen: 1 }] }, 20],
  ['with something unknown in it', { heroes: [{ ...base, sv: 5, maxFloor: 10, pages: [], load: ['nosuchskill', 'rush', null, null], runes: { nosuchskill: 9 }, equip: { weapon: { ...item, leg: 99 } }, diff: 7 }] }, 10],
];
for (const [name, data, floor] of cases) attempt(name, () => {
  web.store.clear(); web.store.set(KEY, JSON.stringify(data)); boot(); continueGame(0); quiet(); const P = FT.P;
  ok(P.level === 9 && P.gold === 321 && P.kills === 50, name + ': level, gold and kills are still there'); ok(P.maxFloor === floor, `${name}: deepest floor is ${P.maxFloor}, not ${floor}`); ok(P.equip.weapon && P.equip.weapon.id === 'x1', name + ': weapon is still there'); ok(P.load.some(Boolean), name + ': has skills');
  enter(P.maxFloor); P.hp = P.maxHp; run(2, (i) => { if (i % 10 === 0) for (let s = 0; s < 4; s++) FT.cast(s); }); sane(name); FT.save();
  const again = JSON.parse(web.store.get(KEY)); ok(again.heroes[0].sv === 5 && again.heroes[0].maxFloor >= floor, name + ': is saved in the new form'); FT.toTitle(); continueGame(0); quiet(); ok(FT.P.maxFloor >= floor && FT.P.level >= 9, name + ': can be opened again'); FT.toTitle();
});
attempt('many heroes with names', () => {
  web.store.clear(); boot(); const all = () => JSON.parse(web.store.get(KEY)).heroes, A = FT.api, kinds = ['necro', 'knight', 'monk', 'sorc', 'shifter', 'rogue', 'ninja'];
  for (let i = 0; i < 30; i++) { newGame(kinds[i % 7], A.slots().free, 1, 'Held ' + i); quiet(); FT.toTitle(); } ok(all().filter(Boolean).length === 30, 'thirty heroes'); ok(all()[29].name === 'Held 29' && A.slots().last === 29 && A.slots().order[0] === 29, 'each with a name, the last one in front');
  A.deleteSlot(4); ok(A.slots().free === 4 && all()[5].name === 'Held 5', 'a deleted hero leaves a gap'); A.renameSlot(5, '  <i>Zoë   von & zu Unendlichkeit'); ok(all()[5].name === 'iZoë von zu Unen', 'renamed: ' + all()[5].name);
  continueGame(5); quiet(); ok(FT.P.name === all()[5].name, 'the name is there in the game'); A.rename('Berta'); ok(all()[5].name === 'Berta', 'renamed in the game');
  const d = JSON.parse(web.store.get(KEY)); [d.heroes[5], d.heroes[6]] = [d.heroes[6], d.heroes[5]]; web.store.set(KEY, JSON.stringify(d)); FT.save(); ok(all()[6].name === 'Berta' && all()[5].name === 'Held 6', 'nobody is saved over somebody else'); FT.toTitle();
  const n = JSON.parse(web.store.get(KEY)); n.heroes[6].name = { x: 1 }; web.store.set(KEY, JSON.stringify(n)); continueGame(6); quiet(); ok(FT.P.name === '', 'a strange name is none'); FT.toTitle();
});
for (const junk of ['', '{', 'null', '[]', '{"heroes":[]}']) attempt('broken save ' + junk, () => { web.store.clear(); web.store.set(KEY, junk); boot(); ok(FT !== null, 'starts with a broken save'); });
web.store.clear(); boot();
setVol('music', 0); ok(!G.settings.music && G.settings.musicVol > 0, 'volume 0 switches music off and remembers the level'); setVol('music', 14); ok(G.settings.music && G.settings.musicVol === 10, 'volume stops at 10'); setSetting('sound', false);

// ---------------------------------------------------------------- films: every shot can be painted at any time, on any screen; and each is shown once, at its place in the story
{ const { REEL } = await import('../src/films.js'), { paintShot } = await import('../src/shots.js'), cv = document.createElement('canvas'), odd = new Set(), c = new Proxy(cv.getContext('2d'), { get: (t, k) => { const v = t[k]; return typeof v === 'function' || typeof v === 'object' ? (...a) => { if (a.some((x) => typeof x === 'number' && !Number.isFinite(x)) || ((k === 'arc' && a[2] < 0) || (k === 'createRadialGradient' && (a[2] < 0 || a[5] < 0)))) odd.add(k + ' ' + a); return k === 'measureText' ? { width: 10 } : v(...a); } : v; }, set: (t, k, v) => { t[k] = v; return true; } });
  for (const r of REEL) for (const p of r.pages) for (const [w, h] of [[1280, 600], [375, 600], [740, 250]]) for (let t = 0; t < 14; t += 0.7) attempt(`film ${r.id}, ${p.scene} at ${t}`, () => paintShot(c, w, h, t, { ...p, cls: 'knight', gear: {}, crew: [{ cls: 'knight' }, { cls: 'necro' }, { cls: 'monk' }, { cls: 'sorc' }], who: 'Eisenwächter', calm: t > 7 }));
  ok(!odd.size, 'films draw with real numbers: ' + [...odd].slice(0, 5).join(' | ')); }
attempt('films in the story', () => {
  const P = hero('knight', 40, 1), seen = [], tell = FT.ui.story; FT.ui.story = (p, cb, o) => { seen.push(p[0].film ? p[0].scene + p[0].a : 'tale'); return tell(p, cb, o); };
  for (let a = 0; a < 5; a++) { P.acts = a; for (const f of [1, 2, 3, 9]) enter(a * 9 + f); const b = G.boss; seen.length = seen.length; const at = FT.clearSpot(b.x + 2, b.y, 1); P.x = at.x; P.y = at.y; run(2, () => { P.hp = P.maxHp; }); ok(P.flags['pre' + b.type] === 1, 'guardian ' + a + ' has spoken'); FT.hitEnemy(b, 1e9); b.hp = Math.min(b.hp, 1); for (let i = 0; i < 40 && !b.dead; i++) { FT.hitEnemy(b, 1e9); run(0.2, () => { P.hp = P.maxHp; }); } run(3, () => { P.hp = P.maxHp; }); const l = G.props.find((p) => p.kind === 'light'); ok(l, 'the flame lies there after the films, act ' + a); if (l) { P.x = l.x; P.y = l.y; run(4, () => { P.hp = P.maxHp; }); } ok(P.acts === a + 1, 'the flame is taken, act ' + a); }
  FT.ui.story = tell; const want = [0, 1, 2, 3, 4].flatMap((a) => ['land' + a, 'door' + a, 'hall' + a, 'burst' + a, 'lift' + a]); ok(seen.filter((x) => x !== 'tale').join() === want.join(), 'every film once and in order: ' + seen.join()); });

// ---------------------------------------------------------------- the bone caller's horde: everybody comes, who is sent home goes, the guest eats, the crow fetches, the hound leaps
attempt('a mixed horde', () => {
  const P = hero('necro', 16, 1); P.maxFloor = 12; enter(11); const kinds = () => [...new Set(G.minions.filter((m) => m.horde).map((m) => m.type))].sort().join(), call = () => { P.cds[0] = 0; P.res = P.maxRes; FT.cast(0); run(1.5); }; const foes = G.enemies.filter((e) => !e.def.prop && !e.boss); G.enemies = [];
  call(); ok(kinds() === 'bhound,feaster,gcrow,lampghost,skelly' && FT.hordeCount() === FT.hordeMax(), 'all five kinds: ' + kinds()); FT.api.setBand(0); FT.api.setBand(4); ok(P.away === 17, 'two stay at home'); call(); ok(kinds() === 'bhound,feaster,lampghost' && FT.hordeCount() === FT.hordeMax(), 'they are replaced: ' + kinds() + ' ' + FT.hordeCount());
  for (const i of [1, 2, 3]) FT.api.setBand(i); ok(P.away === 23, 'the last one cannot be sent away: ' + P.away); FT.save(); ok(JSON.parse(web.store.get(KEY)).heroes[0].away === 23, 'the choice is saved');
  P.away = 0; call(); const eater = G.minions.find((m) => m.type === 'feaster'), was = eater.maxHp; G.corpses.push({ shape: 'rat', color: '#888', sc: 1, x: eater.x + 0.3, y: eater.y, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, t: 0, face: 1, n: 0, rest: 1 }); run(3); ok(eater.fat === 1 && eater.maxHp > was, 'the funeral guest has eaten');
  const at = FT.clearSpot(P.x + 4, P.y, 0.3), gold = P.gold; G.pickups = [{ kind: 'gold', val: 7, x: at.x, y: at.y, tx: at.x, ty: at.y, z: 0, t: 1, down: 1 }]; run(9); ok(P.gold >= gold + 7, 'the crow has brought the coin');
  let leapt = 0; for (const e of foes.slice(0, 6)) { const s = FT.clearSpot(P.x + 4, P.y + 1, 0.4); e.x = s.x; e.y = s.y; e.awake = true; G.enemies.push(e); } run(6, () => { P.hp = P.maxHp; if (G.minions.some((m) => m.lp)) leapt = 1; }); ok(leapt, 'the hound has leapt'); sane('horde');
  for (let r = 1; r <= 4; r++) { P.runes.buddy = r; call(); run(3, () => { P.hp = P.maxHp; }); ok(FT.hordeCount() > 0, 'horde with rune ' + r); } enter(12); run(1); sane('horde on the next floor'); FT.toTitle();
});
// ---------------------------------------------------------------- walking: a hero who was thrown into a corner of the wall can always walk on
attempt('out of the wall', () => {
  const P = hero('rogue', 16, 1); enter(12); G.enemies = []; const m = G.map; let tried = 0, held = 0;
  for (let i = 0; i < m.tiles.length && tried < 400; i++) {
    const x = i % m.w, y = Math.floor(i / m.w); if (m.tiles[i] !== 1 || m.tiles[i - 1] === 1) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [0, -1]]) {
      if (m.tiles[i + dx + dy * m.w] !== 1) continue; tried++; P.x = x + 0.242; P.y = y + 0.242; const tx = x + dx + 0.5 - P.x, ty = y + dy + 0.5 - P.y; // the stick points to the middle of the next tile
      FT.joy.on = true; const jx = (tx - ty) / 2, jy = (tx + ty) / 4, n = Math.hypot(jx, jy); FT.joy.x = jx / n; FT.joy.y = jy / n; run(0.3); if (Math.hypot(P.x - x - 0.242, P.y - y - 0.242) < 0.3) held++;
    }
  }
  FT.joy.on = false; ok(tried > 50, 'there are corners to try'); ok(!held, `the hero is stuck in ${held} of ${tried} corners`);
});

// ---------------------------------------------------------------- closing the game on a floor and opening it again
{ const reopen = () => { FT.save(); FT.toTitle(); continueGame(0); quiet(); return FT.P; }, alive = () => G.enemies.filter((e) => !e.dead);
  attempt('going on in the middle of a watch', () => { let P = hero('monk', 30, 1); P.acts = 1; enter(17); const l = G.props.find((p) => p.kind === 'lamp'); for (let i = 0; i < 9; i++) { P.x = l.x + 1; P.y = l.y; P.hp = P.maxHp; run(1); } const lit = G.event.lit; ok(lit > 2, 'the watch has begun'); P = reopen(); ok(G.event?.kind === 'vigil' && G.event.lit === lit && G.props.some((p) => p.kind === 'lamp' && !p.lit), 'the watch goes on where it stopped: ' + G.event?.lit + ' of ' + lit); });
  for (const f of [1, 3, 5, 9, 14, 21, 32, 40, 45, 46, 54, 60]) attempt('going on, floor ' + f, () => {
    let P = hero('sorc', 30, 1); P.acts = Math.min(5, Math.floor((f - 1) / 9)); enter(f); const m = G.map, w = `floor ${f}: `;
    const victims = alive().filter((e) => !e.boss && e.type !== 'thief').slice(0, 5); for (const e of victims) { e.def = { ...e.def, split: null }; for (let i = 0; i < 9 && !e.dead; i++) FT.hitEnemy(e, 1e9); } run(0.2, () => { P.hp = P.maxHp; });
    const hurtOne = alive().find((e) => !e.boss && !e.def.prop); if (hurtOne) hurtOne.hp = Math.round(hurtOne.maxHp / 2); const chest = G.props.find((p) => p.kind === 'chest'); if (chest) chest.open = true;
    G.pickups.push({ kind: 'item', item: { ...item, slot: 'charm', id: 'lying' }, x: P.x, y: P.y, tx: P.x, ty: P.y, z: 0, t: 0 }); const far = m.rooms.find((r) => m.tiles[Math.floor(r.cy) * m.w + Math.floor(r.cx)] === 1 && !(G.boss && Math.hypot(r.cx - G.boss.x, r.cy - G.boss.y) < 15) && FT.walk(r.cx - 0.4, r.cy - 0.4) && FT.walk(r.cx + 0.4, r.cy + 0.4)); if (far) { P.x = far.cx; P.y = far.cy; } P.hp = Math.round(P.maxHp * 0.7);
    const was = { n: alive().filter((e) => e.type !== 'sporecap').length, elite: alive().map((e) => e.mod || '').sort().join(), props: G.props.length, open: G.props.filter((p) => p.open).length, seen: G.explored.reduce((a, b) => a + b, 0), x: P.x, y: P.y, dark: G.event?.kind === 'dark' };
    P = reopen(); ok(G.floor === f && G.map !== m, w + 'goes on there, not on floor ' + G.floor); ok(G.map.seed === m.seed && G.map.tiles.join() === m.tiles.join(), w + 'same layout');
    ok(alive().length === was.n, `${w}${alive().length} enemies instead of ${was.n}`); ok(alive().map((e) => e.mod || '').sort().join() === was.elite, w + 'elites kept their traits'); ok(G.props.length === was.props && G.props.filter((p) => p.open).length === was.open, w + 'props and opened chests');
    ok(!hurtOne || alive().some((e) => e.type === hurtOne.type && Math.abs(e.hp / e.maxHp - 0.5) < 0.02 + 0.5 / e.maxHp), w + 'the wounded one is still wounded'); ok(G.pickups.some((p) => p.item?.id === 'lying') || P.inv.some((i) => i.id === 'lying'), w + 'loot still lies there'); ok(G.pickups.every((p) => p.kind !== 'item' || /^#[0-9a-f]{6}$/i.test(p.color)), w + 'and has its colour, or the picture stays black'); for (let i = 0; i < 3; i++) FT.paint(); ok(G.explored.reduce((a, b) => a + b, 0) >= was.seen, w + 'map still known');
    ok(!far || Math.hypot(P.x - was.x, P.y - was.y) < 1, w + 'at the same place'); ok(Math.abs(P.hp / P.maxHp - 0.7) < 0.05, w + 'no healing: ' + P.hp / P.maxHp); ok(!!G.boss === !!m.boss && (G.event?.kind === 'dark') === was.dark, w + 'guardian and event'); run(3); sane(w);
    P.hp = 0; P.dead = true; FT.save(); P = reopen(); ok(G.floor === f && P.hp === P.maxHp && Math.hypot(P.x - G.map.start.x, P.y - G.map.start.y) < 1, w + 'a fallen hero starts at the entrance'); });
  attempt('going on after a guardian', () => { let P = hero('knight', 40, 1); P.acts = 1; enter(18); const b = G.boss; b.dead = true; P = reopen(); ok(G.boss.dead && !alive().some((e) => e.boss), 'it stays dead'); const l = G.props.find((p) => p.kind === 'light'); ok(l, 'its flame waits'); if (l) { P.x = l.x; P.y = l.y; run(4, () => { P.hp = P.maxHp; }); ok(P.acts === 2, 'and can be taken'); P = reopen(); ok(P.acts === 2 && G.props.some((p) => p.kind === 'portal') && !G.props.some((p) => p.kind === 'light'), 'once, and the way home stays open'); } });
  attempt('going on elsewhere', () => { const P = hero('monk', 10, 1); enter(4); FT.enterTown(); quiet(); reopen(); ok(G.floor === 0 && G.map.town, 'from the village'); FT.enterYard(); quiet(); reopen(); ok(G.floor === 0 && G.map.town, 'from the yard'); ok(FT.P.level === 10, 'hero intact'); });
  for (const [what, at] of [['another layout', { sum: 1 }], ['an unknown creature', { foes: [{ t: 'nosuch', x: 1, y: 1 }] }], ['a floor never reached', { f: 44 }], ['no seed', { seed: null }]]) attempt('going on with ' + what, () => { hero('rogue', 10, 1); enter(4); FT.save(); FT.toTitle(); const d = JSON.parse(web.store.get(KEY)); Object.assign(d.heroes[0].at, at); web.store.set(KEY, JSON.stringify(d)); continueGame(0); quiet(); ok(G.floor === 0 && G.map.town && FT.P.level === 10, 'back to the village with ' + what); run(1); sane(what); }); }

// ---------------------------------------------------------------- fights
for (const cls of CLASS_ORDER) attempt('fight ' + cls, () => {
  const P = hero(cls, 16, 1); enter(12); const foes = G.enemies.filter((e) => !e.def.prop).slice(0, 6); G.enemies = foes; foes.forEach((e, i) => { const p = FT.clearSpot(P.x + 1.6, P.y, 0.4); e.x = p.x; e.y = p.y; e.awake = true; }); let won = 0;
  const xp = P.xp + P.level * 1e6; let t = 0; while (G.enemies.some((e) => foes.includes(e) && !e.dead) && t < 90) { run(0.5, (i) => { if (P.dead) return; P.hp = P.maxHp; const e = foes.filter((q) => !q.dead).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (e) { if (Math.hypot(e.x - P.x, e.y - P.y) > 4) { P.x = e.x; P.y = e.y; } P.dirx = Math.sign(e.x - P.x) || 1; P.diry = 0; } FT.keys.KeyF = true; if (i % 8 === 0) for (let s = 0; s < 4; s++) FT.cast(s); }); t += 0.5; }
  FT.keys.KeyF = false; ok(t < 90, `${cls} beats six enemies (took ${t} s)`); ok(P.xp + P.level * 1e6 > xp, cls + ' learns from it'); sane('fight ' + cls);
});
for (const cls of CLASS_ORDER) { const P = attempt('hero ' + cls, () => hero(cls, 40, 1)); for (const s of FT.SKILLS[cls]) for (let r = 0; r <= 4; r++) attempt(`${cls} ${s.id}, rune ${r}`, () => {
  enter(12); const near = G.enemies.filter((e) => !e.def.prop).slice(0, 5); G.enemies = near; for (const e of near) { const p = FT.clearSpot(P.x + 1.5, P.y, 0.4); e.x = p.x; e.y = p.y; e.awake = true; }
  P.load[0] = s.id; P.runes[s.id] = r; P.dirx = 1; P.diry = 0; P.res = 999; P.cds = [0, 0, 0, 0]; P.hp = P.maxHp; FT.cast(0); run(3, () => { P.hp = P.maxHp; }); sane(`${cls} ${s.id}, rune ${r}`); }); }

// ---------------------------------------------------------------- guardians, unusual floors, difficulty
for (let a = 0; a < 5; a++) attempt('guardian ' + a, () => {
  const P = hero('knight', 10 + a * 7, 1); enter(9 * (a + 1)); const b = G.boss; ok(b, 'there is a guardian on floor ' + 9 * (a + 1)); P.x = b.x + 2; P.y = b.y; b.awake = true; b.hp = b.maxHp * 0.7; FT.tick(1 / 30); ok(b.mvN === 1, b.type + ' uses its special move'); run(8, () => { P.hp = P.maxHp; P.dead = false; }); sane(b.type);
  b.hp = b.maxHp * 0.7; b.move = null; b.shell = 0; P.hp = 1; FT.hurtPlayer(1e6); ok(P.dead, 'the hero can fall'); run(3); ok(!FT.P.dead && FT.P.hp > 1, 'and gets up again'); ok(b.hp === b.maxHp && !b.move, b.type + ' starts over after that');
  FT.P.acts = a; FT.hitEnemy(b, 1e9, {}); run(4); ok(b.dead, b.type + ' can be beaten'); const l = G.props.find((p) => p.kind === 'light'); ok(l, b.type + ' leaves the flame'); if (l) { FT.P.x = l.x; FT.P.y = l.y; run(0.3); FT.interact(); run(0.3); } ok(FT.P.acts > a, `act ${a + 1} is done`);
});
attempt('dark floor', () => { const P = hero('rogue', 20, 1); enter(4); ok(G.event && G.event.kind === 'dark', 'floor 4 is dark'); G.enemies = []; for (const l of G.props.filter((p) => p.kind === 'lamp')) { ok(FT.walk(l.x, l.y), 'lantern can be reached'); P.x = l.x; P.y = l.y; run(0.2); } ok(!G.event && G.props.some((p) => p.rich), 'light brings a chest'); });
attempt('vigil', () => {
  const P = hero('knight', 30, 1); enter(17); const v = G.event, l = G.props.find((p) => p.kind === 'lamp'); ok(v && v.kind === 'vigil' && l && FT.walk(l.x, l.y), 'floor 17 has a lantern to watch'); G.enemies = []; run(2); ok(v.t === 0, 'nothing happens far away');
  const stay = (s) => { for (let i = 0; i < s && G.event === v; i++) { P.x = l.x + 1; P.y = l.y; P.hp = P.maxHp; G.pickups.length = 0; run(1); } }; stay(10); ok(v.lit > 3 && G.enemies.length > 3, 'the light brings company'); ok(!/undefined|NaN/.test(FT.fate.quest()), 'quest line');
  const lit = v.lit; P.x = G.map.start.x; P.y = G.map.start.y; for (let i = 0; i < 3; i++) { P.hp = P.maxHp; run(1); } ok(v.lit - lit < 2, 'nobody there, no progress'); stay(40); ok(!G.event && l.lit && G.props.some((p) => p.kind === 'chest' && p.rich), 'watch over'); });
attempt('chase', () => { const P = hero('rogue', 20, 1); enter(6); ok(G.event && G.event.kind === 'chase', 'the Dark comes on floor 6'); G.enemies = []; ok(!/undefined|NaN/.test(FT.fate.quest()), 'quest line'); const v = G.event; run(30); ok(P.hp < P.maxHp || v.falls > 0, 'standing still hurts'); v.at = -17; P.x = G.map.exit.x; P.y = G.map.exit.y; run(0.2); ok(!G.event, 'the stairs are the way out'); });
attempt('thief', () => { const P = hero('rogue', 20, 1); enter(3); G.enemies = []; const e = FT.mkEnemy('thief', P.x + 1, P.y); G.enemies.push(e); const n = () => G.pickups.length; FT.hitEnemy(e, e.maxHp * 0.5, {}); ok(n() >= 4, 'the thief loses gold'); const was = n(); FT.hitEnemy(e, 1e9, {}); run(0.2); ok(e.dead && n() + 0 >= was || P.gold > 0, 'and drops the rest'); });
attempt('difficulty', () => { const hp = MODES.map((m, i) => { hero('knight', 10, i); G.floor = 10; return FT.mkEnemy('hopshroom', 5, 5).hp; }); ok(hp[0] < hp[1] && hp[1] < hp[2], 'enemies get stronger: ' + hp); hero('knight', 10, 1); enter(10); const e = G.enemies.find((q) => !q.def.prop), h = e.maxHp; FT.setDiff(2); ok(e.maxHp > h, 'changes at once'); FT.setDiff(1); ok(Math.abs(e.maxHp - h) <= 1, 'and back'); });
attempt('growth', () => { const P = hero('rogue', 20, 1); let over = 0, round = 0; for (const f of [1, 2, 10, 11, 19, 20, 28, 29, 37, 38]) { enter(f); G.enemies = []; const m = G.map, xy = (i) => [(i % m.w) + 0.5, Math.floor(i / m.w) + 0.5], walkTo = (sx, sy, sec = 1.6) => { G.enemies = []; P.hp = P.maxHp; P.x = sx; P.y = sy; P.moveTo = null; FT.joy.on = true; FT.joy.x = 0.894; FT.joy.y = 0.447; run(sec); FT.joy.on = false; return P.x - sx; };
  for (const i of [...m.small.keys()].slice(0, 4)) { const [x, y] = xy(i); if (!FT.walk(x - 1, y) || !FT.walk(x + 1, y)) continue; over++; ok(walkTo(x - 1, y) > 1.4, `floor ${f}: the hero walks over small growth`); }
  for (const i of [...m.big].slice(0, 4)) { const [x, y] = xy(i); let free = true; for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) if ((a || b) && !FT.walk(x + a, y + b)) free = false; if (!free) continue; round++; ok(walkTo(x - 1.1, y + 0.1) > 1.4, `floor ${f}: the hero gets round a tree`); P.buffs = [{ id: 'shrine', t: 9, dur: 9, speed: 0.3 }]; ok(walkTo(x - 1.1, y + 0.1, 0.8) > 1.4, `floor ${f}: a fast hero gets round a tree`); P.buffs = []; } }
  ok(over > 8 && round > 4, `enough growth to test (${over}, ${round})`); });
attempt('yard', () => { const P = hero('monk', 10, 1), g = P.gold; FT.enterYard(); quiet(); const e = G.enemies.find((q) => q.def.yard); for (let i = 0; i < 10; i++) { FT.hitEnemy(e, 50, {}); run(0.3); } ok(G.yard.dps > 50, 'the yard counts damage'); ok(P.gold === g, 'and pays nothing'); });
attempt('windows', () => { hero(CLASS_ORDER[4], 30, 1); for (const l of ['de', 'en']) { setLang(l); for (const w of ['menu', 'bag', 'skills', 'book']) { FT.ui.open(w); FT.ui.close(); } } });
ok(!web.odd.length, 'broken texts on screen: ' + [...new Set(web.odd)].slice(0, 5).join(' // '));

ok(!mishaps.length, 'while drawing: ' + mishaps.slice(0, 3).join(' // '));
if (bad) { console.error(`${bad} of ${checks} checks failed`); process.exit(1); }
console.log(`OK – ${checks} checks passed`); process.exit(0);
