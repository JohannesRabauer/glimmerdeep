// Playing online, tested without a network: a host and three guests, each a whole game of its own in its own thread, joined by lines that are slow and lose things.
// All of them move in step, so a run always goes the same way. node test/net.mjs [seconds]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

if (!isMainThread) {
  const { pretendBrowser } = await import('./browser.mjs'), { nr } = workerData, br = pretendBrowser(); br.reseed(workerData.seed * 1000 + nr * 77);
  // everything that ends up in front of somebody's eyes is looked at: no text may still carry both languages
  const { boot } = await import('../src/game.js'), warned = []; console.warn = (...a) => warned.push(a.map((x) => (x && x.stack) || x).join(' ')); boot(); const FT = globalThis.FT, lines = new Map(); let out = [], greet = null, joined = null;
  const line = (id) => { const l = { id, lag: 0, open: true, onmsg: null, onend: null, send: (o) => { if (l.open) out.push([id, 0, JSON.stringify(o)]); }, fast: (o) => { if (l.open) out.push([id, 1, JSON.stringify(o)]); }, close: (last) => { if (!l.open) return; if (last) l.send(last); l.open = false; out.push([id, 2, '']); lines.delete(id); if (l.onend) l.onend(); } }; lines.set(id, l); return l; };
  FT.net.net = { makeCode: () => 'TESTTEST', pulse: () => () => {}, openRoom: async (c, onLine, st) => { greet = onLine; st(true); return { up: true, close() {} }; }, joinRoom: () => new Promise((ok, no) => { joined = { ok, no }; out.push(['?', 3, '']); }) };
  const D = await import('../src/data.js'), Net = await import('../src/net.js'), Sync = await import('../src/sync.js'), I = await import('../src/i18n.js'), T = await import('../src/tree.js'); const look = (s) => { if (/[\u0001-\u0003]|undefined|NaN/.test(String(s))) warned.push('shows ' + JSON.stringify(s)); }; for (const k of ['toast', 'banner']) { const was = FT.ui[k]; FT.ui[k] = (...a) => { a.forEach((x) => look(x ?? '')); box.said = a.join(' '); return was(...a); }; }
  const box = {}; // a place for the tests to keep things
  parentPort.on('message', async (m) => {
    try {
      let r;
      if (m.run) r = await new Function('FT', 'D', 'X', 'a', 'return (async()=>{' + m.run + '})()')(FT, D, { ...Net, ...Sync, ...I, ...T, box, store: br.store }, m.a);
      if (m.line) { const l = line(m.line); if (joined) { const j = joined; joined = null; j.ok(l); } else greet(l); await new Promise((ok) => setTimeout(ok, 0)); }
      if (m.got) for (const [id, k, s] of m.got) { const l = lines.get(id); if (!l) continue; if (k === 2) { l.open = false; lines.delete(id); if (l.onend) l.onend(); } else if (l.onmsg) l.onmsg(JSON.parse(s)); }
      if (m.tick && FT.G.mode === 'play') { FT.G.rt += m.tick; const h = FT.me, x = h.x, y = h.y, map = FT.G.map; FT.tick(m.tick); if (FT.me === h && FT.G.map === map && box.play && FT.net.guest) { box.frames = (box.frames || 0) + 1; if (Math.hypot(h.x - x, h.y - y) > 0.3 && !FT.net.led && !h.dash && !h.leap) box.jumps = (box.jumps || 0) + 1; if (h.a && !FT.net.led) box.pull = (box.pull || 0) + 1; } if (m.draw) { FT.paint(); look(FT.G.texts.map((t) => t.str).join()); FT.as(FT.me, () => { look(FT.api.promptText()); look(FT.api.questText()); }); } }
      await null; const o = out; out = []; parentPort.postMessage({ r, o, w: warned.splice(0), odd: br.odd.splice(0) });
    } catch (e) { parentPort.postMessage({ e: e.stack }); }
  });
  parentPort.postMessage({ ready: 1 });
} else {
  let checks = 0, bad = 0; const ok = (c, what) => { checks++; if (!c) { bad++; if (bad < 40) console.log('✗ ' + what); } };
  const peers = [], wires = new Map(); let clock = 0, seed = 7, lag = Number(process.argv[5]) || 0.05, jit = lag * 0.6, loss = Number(process.argv[6]) || 0.05, sent = { slow: 0, fast: 0, max: 0 }; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const call = (p, m) => new Promise((done) => { p.done = done; p.w.postMessage(m); });
  async function peer(nr) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { nr, seed: SEED } }), p = { nr, w, mail: [], asks: 0, last: 0 }; w.on('message', (m) => p.done(m)); w.on('error', (e) => { console.log('thread', nr, e); process.exit(1); }); await new Promise((d) => { p.done = d; }); peers.push(p); return p; }
  function take(p, a) {
    if (a.e) { ok(false, `player ${p.nr}: ${a.e}`); return undefined; } for (const w of a.w) ok(false, `player ${p.nr} warns: ${w}`); for (const w of a.odd) ok(false, `player ${p.nr} shows: ${w}`);
    for (const [id, k, s] of a.o) {
      if (k === 3) { p.asks++; continue; } const w = wires.get(id); if (!w) continue; const to = w.a === p ? w.b : w.a, n = s.length; if (p === peers[0]) { sent[k === 1 ? 'fast' : 'slow'] += n; sent.max = Math.max(sent.max, n); }
      if (w.cut) continue; if (k === 1 && rnd() < loss) continue; let at = clock + lag + rnd() * jit; if (k !== 1) { at = Math.max(at, w[to.nr] || 0); w[to.nr] = at; } to.mail.push([at, id, k, s]); if (k === 2) w.cut = true;
    } return a.r;
  }
  const run = async (p, code, a) => take(p, await call(p, { run: code, a }));
  async function step(n = 1, draw = false) {
    for (let i = 0; i < n; i++) { clock += 1 / 60; await Promise.all(peers.map(async (p) => { const now = p.mail.filter((m) => m[0] <= clock).sort((a, b) => a[0] - b[0]); if (now.length) p.mail = p.mail.filter((m) => m[0] > clock); p.ans = await call(p, { got: now.map((m) => m.slice(1)), tick: 1 / 60, draw: draw || i % 20 === 0 }); })); for (const p of peers) take(p, p.ans); await wire(); }
  }
  let wireN = 0; async function wire() { for (const p of peers) while (p.asks > 0 && !p.off) { p.asks--; const id = 'w' + ++wireN; wires.set(id, { a: peers[0], b: p, id }); p.wire = id; take(peers[0], await call(peers[0], { line: id })); take(p, await call(p, { line: id })); } }
  const cut = async (p) => { const w = wires.get(p.wire); w.cut = true; for (const q of [w.a, w.b]) { q.mail = q.mail.filter((m) => m[1] !== p.wire); take(q, await call(q, { got: [[p.wire, 2, '']] })); } };
  const wait = (s) => secs(s + (lag > 0.06 ? lag * 3 : 0)); const all = (code, a) => Promise.all(peers.map((p) => run(p, code, a))), secs = (s, d) => step(Math.round(s * 60), d);

  const CREW = (process.argv[3] || 'knight,sorc,rogue').split(','), SEED = Number(process.argv[4]) || 7; seed = SEED;
  const host = await peer(0), g1 = await peer(1), g2 = await peer(2), g3 = await peer(3), guests = [g1, g2, g3];
  await run(g2, `FT.changeLang('en')`); // one of them reads English
  await run(host, `FT.newGame(a, 0, 1); FT.P.flags.teach = 0; FT.enterTown(); while (FT.ui.blocking()) FT.ui.advance(); await FT.net.open('Resi')`, CREW[0]);
  const JOIN = `X.box.j = FT.joinWorld('TESTTEST', a[0], a[1], a[2], a[3]).then(() => (X.box.ok = 1), (e) => (X.box.bad = e.message)); 0`;
  await run(g1, `FT.newGame('necro', 0, 1, 'Ottilie'); FT.gainXp(9000); FT.P.gold = 500; FT.save(); FT.toTitle()`); await run(g1, JOIN, [0, null, 'Uwe']); await run(g2, JOIN, [0, CREW[1], 'Kim']); await run(g3, JOIN, [7, CREW[2], '', ' Ludo <b>']);
  await wire(); await secs(1);
  for (const p of guests) { const s = await run(p, `return { ok: X.box.ok, bad: X.box.bad, n: FT.heroes().length, nr: FT.me && FT.me.nr, mode: FT.G.mode, floor: FT.G.floor }`); ok(s.ok === 1 && s.n === 4 && s.mode === 'play' && s.floor === 0, `player ${p.nr} is in the village: ${JSON.stringify(s)}`); }
  const names = await run(g3, `return FT.net.party().map((h) => h.name)`); ok(names.length === 4 && names[0] === 'Resi' && names.includes('Uwe') && names.includes('Kim') && names.includes('Ludo b'), 'names: ' + names);

  /** Does every guest see what is really there? */
  const LOOK = `const G = FT.G, r = (v) => Math.round(v * 100) / 100; return { floor: G.floor, town: !!G.map.town, tiles: G.map.tiles.reduce((a, t, i) => (a * 31 + t + i) >>> 0, 7), props: G.props.map((p) => p.kind + (p.open ? 1 : 0) + (p.used ? 1 : 0)).sort().join(), foes: G.enemies.filter((e) => !e.dead).map((e) => [e.type, r(e.x), r(e.y), Math.ceil(e.hp), Math.ceil(e.maxHp)]).sort((a, b) => a[1] - b[1]), minions: G.minions.map((m) => m.type || m.ally).sort().join(), heroes: FT.heroes().map((h) => ({ nr: h.nr || 0, cls: h.cls, x: r(h.x), y: r(h.y), hp: Math.ceil(h.hp), dead: !!h.dead, lvl: h.level, eq: D.SLOTS.map((s) => h.equip[s] && h.equip[s].id).join() })).sort((a, b) => a.nr - b.nr), story: JSON.stringify([FT.lead.maxFloor, FT.lead.acts, FT.lead.q, FT.lead.qd, FT.lead.bid, FT.lead.built, FT.lead.comp, FT.lead.saved, FT.lead.kills]) }`;
  const SECRET = `return FT.heroes().map((h) => ({ nr: h.nr || 0, gold: h.gold, xp: h.xp, inv: h.inv.map((i) => i.id).join(), ranks: h.ranks.join(), load: h.load.join(), pot: h.potions, pts: h.points, dmg: Math.round(h.dmg) }))`;
  async function same(where, tol = 1.3) { // something may just be on its way: only what stays wrong is wrong
    for (let n = 0; ; n++) { const before = [checks, bad], was = console.log; if (n < 5) console.log = () => {}; await compare(where, tol); console.log = was; if (bad === before[1] || n === 5) return; [checks, bad] = before; await wait(0.35); }
  }
  async function compare(where, tol) {
    const h = await run(host, LOOK), hs = await run(host, SECRET);
    for (const p of guests) {
      if (p.off) continue; const g = await run(p, LOOK), nr = await run(p, `return FT.me.nr`), gs = (await run(p, SECRET)).find((q) => q.nr === nr), w = `${where}, player ${p.nr}: `;
      ok(g.floor === h.floor && g.tiles === h.tiles, w + 'the same floor'); ok(g.story === h.story, w + 'the same story ' + g.story + ' | ' + h.story); ok(g.props === h.props, w + 'the same things'); ok(g.minions === h.minions, w + `the same helpers ${g.minions} | ${h.minions}`);
      ok(Math.abs(g.foes.length - h.foes.length) <= 3, w + `as many enemies (${g.foes.length}/${h.foes.length})`);
      for (const a of h.heroes) { const b = g.heroes.find((q) => q.nr === a.nr); ok(b && b.cls === a.cls && b.lvl === a.lvl && b.eq === a.eq && b.dead === a.dead, w + 'hero ' + a.nr + ' ' + JSON.stringify([a, b])); if (b) ok(Math.hypot(a.x - b.x, a.y - b.y) < tol, w + `hero ${a.nr} stands at ${b.x},${b.y} instead of ${a.x},${a.y}`); }
      const a = hs.find((q) => q.nr === nr); for (const k in a) ok(a[k] === gs[k], w + `own ${k}: ${gs[k]} instead of ${a[k]}`);
    }
  }
  await same('village');
  // walking: a guest moves itself, the host follows
  await run(g1, `FT.keys.KeyD = true`); await secs(1.2); await run(g1, `FT.keys.KeyD = false`); await wait(0.6); await same('after a walk', 0.3);
  const went = await run(host, `const h = FT.heroes().find((q) => q.nr === 1); return Math.hypot(h.x - FT.G.map.start.x, h.y - FT.G.map.start.y)`); ok(went > 1, 'the guest really walked: ' + went);

  // down into the dungeons, all fighting
  const BOT = `if (!X.box.bot) { X.box.bot = 1; const tick = FT.tick; let n = 0; FT.tick = (dt) => { if (X.box.play && FT.G.mode === 'play' && FT.me) { n++; const me = FT.me; let e = null, d = 1e9; for (const q of FT.G.enemies) { if (q.dead || q.def.prop) continue; const l = Math.hypot(q.x - me.x, q.y - me.y); if (l < d) { d = l; e = q; } }
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) FT.keys[k] = false; FT.input.atk = false; if (e && !me.dead) { if (d > (D.CLASSES[me.cls].basic.kind === 'melee' ? 1.2 : 5)) { const w = n % 40 < 30; const dx = e.x - me.x, dy = e.y - me.y, sx = dx - dy, sy = dx + dy; if (w) { if (sx > 0.4) FT.keys.KeyD = true; if (sx < -0.4) FT.keys.KeyA = true; if (sy > 0.4) FT.keys.KeyS = true; if (sy < -0.4) FT.keys.KeyW = true; } else FT.keys['Key' + 'WASD'[Math.floor(n / 40) % 4]] = true; } if (d < 9) FT.input.atk = true; if (n % 50 === 0 && d < 7) FT.as(me, () => FT.cast(Math.floor(n / 50) % 4)); if (n % 170 === 0) FT.as(me, FT.dodge); if (me.hp < me.maxHp * 0.4) FT.as(me, FT.usePotion); } while (FT.ui.blocking()) { const m = FT.ui; m.advance(); m.close(); if (n % 3 === 0) break; } } tick(dt); }; } X.box.play = a; 0`;
  const LEVEL = `for (const h of FT.heroes()) FT.as(h, () => { h.maxFloor = Math.max(h.maxFloor, 26); FT.gainXp(60000 * a); h.points += 30; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) FT.rankUp ? FT.rankUp(i) : (h.ranks[i] = 4); FT.fillSlots(); FT.recalc(); h.hp = h.maxHp; })`;
  await run(host, LEVEL, 1); const played = Number(process.argv[2]) || 14;
  // into the thick of it, every time with other skills and other runes
  const THICK = `const l = FT.G.enemies.filter((e) => !e.dead && !e.def.prop); if (!l.length) return; const e = l[Math.floor(Math.random() * l.length)]; for (const h of FT.heroes()) { for (let n = 0; n < 60; n++) { const w = Math.random() * 7, d = 1 + Math.random() * 3, x = e.x + Math.cos(w) * d, y = e.y + Math.sin(w) * d; if (FT.clearSpot ? FT.walk(x, y) : 1) { h.x = x; h.y = y; break; } } const ids = X.SKILLS[h.cls].map((s) => s.id); for (const id of ids) h.runes[id] = Math.floor(Math.random() * (FT.RUNES[id].length + 1)); h.load = ids.sort(() => Math.random() - 0.5).slice(0, 4); h.ranks = h.ranks.map(() => 4); h.cds = [0, 0, 0, 0]; h.res = h.maxRes; FT.as(h, FT.recalc); if (!h.dead) h.hp = h.maxHp; } 0`;
  for (const f of [1, 6, 11, 16, 21, 5, 25]) {
    await run(host, `FT.G.freeze = 0; FT.lead.flags = { ...FT.lead.flags }; for (const h of FT.heroes()) { h.hp = h.maxHp; } FT.enterFloor(a)`, f); await wait(0.7); await same('floor ' + f + ' at the start');
    await all(BOT, true); for (let q = 0; q < played; q += 4) { await run(host, THICK); await secs(4); } await all(BOT, false); await all(`for (const k in FT.keys) FT.keys[k] = false; FT.input.atk = false; for (let i = 0; i < 60 && FT.ui.blocking(); i++) { FT.ui.advance(); FT.ui.close(); } 0`); await secs(2.2); await same('floor ' + f + ' after the fight', 1.6);
    const k = await run(host, `return { kills: FT.lead.kills, dead: FT.heroes().filter((h) => h.dead).length, foes: FT.G.enemies.length, hold: FT.net.hold }`); console.log('  floor', f, JSON.stringify(k), 'KB/s per guest', ((sent.slow + sent.fast) / 3 / 1024 / clock).toFixed(1), 'largest', sent.max);
  }
  // a guest uses everything there is to use; whatever opens, opens for the guest and not for the host
  const CLOSE = `for (let i = 0; i < 90 && FT.ui.blocking(); i++) { FT.ui.advance(); FT.ui.close(); } return FT.ui.blocking()`, seenKinds = new Set(), opened = [];
  for (const [go, what] of [['FT.lead.town = 0; FT.enterTown()', 'village'], ['FT.lead.town = 1; FT.enterTown()', 'mountain village'], ['FT.enterFloor(3)', 'floor 3'], ['FT.enterFloor(8)', 'floor 8'], ['FT.enterFloor(14)', 'floor 14'], ['FT.enterFloor(18)', 'floor 18']]) {
    await run(host, `FT.lead.acts = 5; FT.lead.maxFloor = 26; ${go}`); await wait(0.6); await all(CLOSE); await wait(0.3);
    const props = await run(host, `FT.G.enemies.length = 0; return FT.G.props.map((p, i) => [i, p.kind, p.id || '']).filter((p) => !['stairs', 'up', 'portal', 'well', 'dummy', 'cave'].includes(p[1]))`);
    for (const [i, kind, id] of props) {
      const key = what.slice(0, 5) + kind + id; if (seenKinds.has(key)) continue; seenKinds.add(key);
      const near = await run(host, `const p = FT.G.props[a], h = FT.heroes().find((q) => q.nr === 1); if (!p) return 0; for (let n = 0; n < 40; n++) { const w = n * 0.7, x = p.x + Math.cos(w) * (0.5 + n * 0.025), y = p.y + Math.sin(w) * (0.5 + n * 0.025); if (FT.walk(x, y)) { h.x = x; h.y = y; return 1; } } return 0`, i); if (!near) continue;
      await wait(0.4); const can = await run(g1, `const n = FT.me.near; if (n) FT.as(FT.me, FT.interact); return n && n.kind`); await wait(0.4); const g = await run(g1, 'return FT.ui.blocking()'), h = await run(host, 'return FT.ui.blocking()'); if (g) opened.push(can); if (can && !['mark', 'grave'].includes(can) && h && !g) ok(false, what + ' ' + kind + id + ' opened for the host');
      await run(g1, `if (FT.mini.active()) { for (let q = 0; q < 6; q++) FT.mini.tap(); } 0`); await wait(0.3); for (let q = 0; q < 3; q++) { await all(CLOSE); await wait(0.25); } await run(g1, `if (FT.mini.active()) FT.mini.cancel(); 0`); await wait(0.2);
    }
    await same('having used everything in ' + what);
  }
  console.log('  windows for the guest:', [...new Set(opened)].join(' ')); ok(new Set(opened).size >= 4, 'windows open for the guest');
  // the way on: with everybody close by at once, otherwise after a moment
  await run(host, 'FT.enterFloor(2)'); await wait(0.6); await run(host, `for (const h of FT.heroes()) { h.x = FT.lead.x; h.y = FT.lead.y; } 0`); await wait(0.4); await run(g1, 'FT.api.enterFloor(3)'); await wait(0.4); ok(await run(host, 'return FT.G.floor') === 3, 'all together: at once');
  await run(host, `const e = FT.G.map.exit || FT.G.enemies[0]; const h = FT.heroes()[1]; h.x = e.x; h.y = e.y; 0`); await wait(0.5); await run(g1, 'FT.api.enterTown()'); await wait(1); ok(await run(host, 'return FT.G.floor') === 3, 'far apart: not yet'); await secs(6); ok(await run(host, 'return FT.G.floor') === 0, 'but after six seconds'); await same('home again');
  // the bag, the shop and the skill book of a guest
  await run(host, `FT.enterTown(); for (const h of FT.heroes()) { h.gold = 90000; h.hp = h.maxHp; }`); await wait(0.7);
  await run(g1, `const A = FT.api; A.buyBag('weapon'); A.buyPotion(); A.pasUp(0); 0`); await wait(0.5); const bag = await run(g1, `return FT.me.inv.map((i) => i.id)`); ok(bag.length > 0, 'a guest can shop');
  await run(g1, `const it = FT.me.inv[0]; FT.api.equip(it); X.box.eq = it; 0`); await wait(0.4); ok(await run(g1, `return FT.me.equip[X.box.eq.slot].id === X.box.eq.id`), 'and put it on'); await same('after shopping');
  await run(g1, `FT.api.buyBag('ring'); FT.api.buyBag('weapon'); 0`); await wait(0.5); const g0 = await run(g1, `return FT.me.gold`); await run(g1, `FT.api.sellMany(new Set(FT.me.inv.map((i) => i.id)))`); await wait(0.4); { const q = await run(g1, `return [FT.me.inv.map((i) => i.id + ' ' + i.rar), FT.me.gold]`); ok(q[0].length === 0 && q[1] > g0, 'and sell the rest ' + JSON.stringify([g0, q])); }; await same('after selling');
  await run(g2, `FT.api.setRune(X.SKILLS[FT.me.cls][0].id, 1)`); await wait(0.4); await same('after a rune');
  // nonsense from a guest does no harm
  await run(g3, `for (const a of [['cast', 'x'], ['cast', 99, NaN, 3], ['equip', '__proto__'], ['floor', 1e9], ['floor', -1], ['constructor'], ['__proto__'], ['setSkill', 0, 'constructor'], ['setRune', '__proto__', 3], ['rankUp', -1], ['pasUp', 77], ['buyBag', 'toString'], ['buyOrder', null], ['sellMany', 5], ['sellMany', [{}, null]], ['build', '__proto__'], ['build', 'constructor'], ['qTake', '__proto__'], ['qClaim', 'constructor'], ['use', {}], ['dodge', 'a', 'b']]) FT.net.ask(...a); 0`); await wait(0.6); await same('after nonsense');
  // somebody drops out and comes back
  await run(host, `FT.enterFloor(7)`); await wait(0.7); await cut(g2); await secs(1.5); await same('after the line broke and came back'); ok(await run(host, `return FT.heroes().length`) === 4, 'four again');
  // a guest leaves, its hero is at home and richer than before
  const lv = await run(g1, `return { l: FT.me.level, g: FT.me.gold }`); await run(g1, `FT.toTitle()`); g1.off = true; await wait(0.5); const home = await run(g1, `const h = JSON.parse([...X.store.values()].find((v) => v.includes('heroes'))).heroes[0]; return { mode: FT.G.mode, l: h.level, g: h.gold, cls: h.cls, floor: h.maxFloor, acts: h.acts, name: h.name }`); ok(home.name === 'Ottilie', 'the hero keeps the own name: ' + home.name);
  ok(home.mode === 'title' && home.l === lv.l && home.g === lv.g && home.cls === 'necro' && home.floor < 7 && home.acts === 0, 'the hero is saved at home: ' + JSON.stringify([lv, home])); ok(await run(host, `return FT.heroes().length`) === 3, 'three are left'); await same('with three');
  // all down, all up
  { // a film before a guardian: everybody sees it, the world waits, and all come back together
    const FILM = 'return { film: FT.ui.film(), hold: FT.net.hold, floor: FT.G.floor }', everyone = [host, g2, g3], shut = () => Promise.all(everyone.map((g) => run(g, CLOSE)));
    await run(host, `FT.lead.acts = 0; for (const k in FT.lead.flags) if (/^(f_|pre)/.test(k)) delete FT.lead.flags[k]; FT.enterFloor(9); 0`); await wait(0.8); await shut(); await wait(0.5);
    await run(host, `const b = FT.G.boss; for (const h of FT.heroes()) { h.hp = h.maxHp; const p = FT.clearSpot(b.x + 2, b.y, 1, [b]); h.x = p.x; h.y = p.y; } 0`); await wait(1.2); for (const g of everyone) { const v = await run(g, FILM); ok(v.film && v.hold && v.floor === 9, 'the film runs for everybody and the world waits: ' + JSON.stringify(v)); }
    const before = await run(host, 'return FT.G.t'); await run(g2, 'FT.ui.escape(); 0'); await wait(0.4); ok(await run(host, 'return FT.G.t') === before && !(await run(g2, 'return FT.ui.film()')) && await run(g3, 'return FT.ui.film()'), 'a guest who skips it waits for the others');
    await run(host, 'FT.ui.escape(); 0'); await wait(0.6); for (const g of [g2, g3]) { const v = await run(g, 'return { film: FT.ui.film(), talk: FT.ui.blocking() }'); ok(!v.film && v.talk, 'over for everybody at once, and the guardian speaks ' + JSON.stringify(v)); } await shut(); await wait(0.5); ok(!(await run(host, 'return FT.net.hold')), 'and the fight begins');
  }
  await run(host, `for (const h of FT.heroes()) FT.as(h, () => { h.buffs = []; h.hurtT = 0; FT.hurtPlayer(1e9); }); 0`); await wait(0.6); ok(await run(g3, `return FT.ui.blocking() && FT.me.dead`), 'everybody is down'); await run(g3, `FT.ui.advance()`); await wait(1); ok(await run(host, `return FT.heroes().every((h) => !h.dead)`), 'one player gets everybody up'); await same('after getting up');
  // the host kicks one and closes the room
  await run(host, `FT.net.kick(FT.heroes().find((h) => h.tag === 'Kim').nr)`); await wait(0.6); ok(await run(g2, `return FT.G.mode`) === 'title', 'shown out'); g2.off = true; await run(host, `FT.net.close()`); await wait(0.6); ok(await run(g3, `return FT.G.mode`) === 'title', 'the room is closed'); g3.off = true;
  ok(await run(host, `return FT.heroes().length === 1 && !FT.net.on && FT.G.mode === 'play'`), 'the host plays on alone'); await secs(2);
  for (const p of guests) { const q = await run(p, 'return [X.box.frames, X.box.jumps || 0, X.box.pull || 0]'); console.log(`  player ${p.nr}: thrown about ${q[1]} times and pulled in ${((q[2] / q[0]) * 100).toFixed(1)} % of ${(q[0] / 60).toFixed(0)} s`); }
  console.log(bad ? `FAILED – ${bad} of ${checks} checks` : `OK – ${checks} checks passed`); process.exit(bad ? 1 : 0);
}
