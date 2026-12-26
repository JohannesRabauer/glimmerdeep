// Playtest bot. Open the game with ?debug, then load this file from the browser console:
//   await import('/tools/bot.js'); botLive()   // or botRun(120) to fast-forward two minutes
// It walks to enemies, fights, loots, equips better gear, spends points and takes the stairs.
const FT = window.FT;
// same weights as the game's own "power" number
const W8 = { dmg: 1, hp: 0.3, armor: 0.6, crit: 1.5, haste: 1.2, move: 0.8, cdr: 1, gold: 0.2, leech: 3 };
const log = (window.botLog = []);
function nextStep(G, P, tx, ty) {
  const m = G.map, W = m.w, start = Math.floor(P.y) * W + Math.floor(P.x), goal = Math.floor(ty) * W + Math.floor(tx);
  if (start === goal) return [tx, ty];
  const prev = new Int32Array(W * m.h).fill(-1), q = [goal]; prev[goal] = goal;
  for (let h = 0; h < q.length; h++) {
    const c = q[h];
    if (c === start) break;
    for (const n of [c - 1, c + 1, c - W, c + W]) if (m.tiles[n] === 1 && prev[n] < 0) { prev[n] = c; q.push(n); }
  }
  if (prev[start] < 0) return null;
  const n = prev[start];
  return [(n % W) + 0.5, Math.floor(n / W) + 0.5];
}
// how the bot plays; see STYLES
window.STYLES = {
  thorough: {}, // clears every room
  rush: { rush: 1 }, // straight for the stairs, fights only what stands in the way
  careful: { dodge: 1, potion: 0.55, skills: 1 }, // steps out of red circles, drinks early
  clumsy: { idle: 0.3, duty: 0.55, potion: 0.22, lazyGear: 1 }, // stands around, misses, forgets potions
  quester: { quests: 1, dodge: 1, skills: 1 }, // does everything on the board
};
let ST = {};
/** What the bot carries. null: whatever the game hands out. 'random': something else on every level.
 *  'mix': one random set of eight skills in order of preference and one rune each, kept for the whole campaign. Or { load: [ids], runes: { id: n } }. */
window.botLoad = null;
const shuffled = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
function outfit(P) {
  const all = FT.SKILLS[P.cls]; if (window.botLoad === 'mix' && !P.botMix) P.botMix = { load: shuffled(all.map((s) => s.id)), runes: Object.fromEntries(all.map((s) => [s.id, Math.ceil(Math.random() * 4)])) };
  const w = window.botLoad === 'random' ? { load: shuffled(all.map((s) => s.id)), runes: Object.fromEntries(all.map((s) => [s.id, Math.floor(Math.random() * 5)])) } : window.botLoad === 'mix' ? P.botMix : window.botLoad;
  for (const s of all) { let n = w.runes[s.id] || 0; while (n && FT.runeOn({ ...P, runes: { [s.id]: n } }, s.id) !== n) n--; FT.setRune(s.id, n); }
  const l = [...w.load, ...all.map((s) => s.id)].filter((id, i, a) => a.indexOf(id) === i && all.find((s) => s.id === id).unlock <= P.level); l.slice(0, 4).forEach((id, i) => { if (P.ranks[i]) FT.setSkill(i, id); });
}
const qlog = (window.botQuests = {});
let lastFloor = -1, minHp = 1, bossT = 0, bossMin = 1, goal = null;
function botTick() {
  const G = FT.G, P = FT.P, k = FT.keys;
  if (!P) return;
  if (G.offer) { const l = [...document.querySelectorAll('.slip')]; if (l.length) l[Math.floor(Math.random() * l.length)].click(); } // the Abyss wants a signature
  // click through dialogs and overlays
  if (!document.getElementById('dialog').hidden) document.getElementById('dialog').click();
  if (!document.getElementById('story').hidden) document.getElementById('storySkip').click();
  const wake = document.getElementById('sleep').hidden ? null : document.querySelector('#sleep [data-act]'); if (wake) { log.push(`floor ${G.floor}: died at level ${P.level}`); wake.click(); }
  const close = document.getElementById('modal'); if (!close.hidden) document.getElementById('modalClose').click();
  if (G.paused || !G.floor) return;
  minHp = Math.min(minHp, P.hp / P.maxHp);
  if (G.boss && G.boss.awake && !G.boss.dead && !bossT) { bossT = G.t; bossMin = 1; }
  if (bossT) { bossMin = Math.min(bossMin, P.hp / P.maxHp); if (!G.boss || G.boss.dead) { log.push(`  boss on floor ${G.floor} took ${Math.round(G.t - bossT)}s, lowest health ${Math.round(bossMin * 100)}%, potions left ${P.potions}`); bossT = 0; } }
  if (G.floor !== lastFloor) { lastFloor = G.floor; log.push(`floor ${G.floor} at ${Math.round(G.t)}s, level ${P.level}, hp ${P.maxHp}, dmg ${Math.round(P.dmg)}, gold ${P.gold}, potions ${P.potions}, lowest health before: ${Math.round(minHp * 100)}%`); minHp = 1; }
  G.touch = true;
  // gear and skills
  for (const it of [...P.inv]) { const cur = P.equip[it.slot]; const pw = (x) => Object.entries(x.aff).reduce((a, [k, v]) => a + v * (W8[k] || 1), 0); if (!cur || pw(it) > pw(cur)) { document.getElementById('bBag').click(); document.querySelector(`[data-act="sel:${it.id}"]`).click(); document.querySelector('[data-act=equip]').click(); document.getElementById('modalClose').click(); return; } }
  if (P.inv.length > 18) { document.getElementById('bBag').click(); for (const a of ['bulkon', 'group:r0', 'bulkask', 'bulkyes', 'bulkoff']) { const b = document.querySelector(`[data-act="${a}"]`); if (b && !b.disabled) b.click(); } const first = document.querySelector('.grid [data-act^=sel]'); if (first) { first.click(); const s = document.querySelector('[data-act=sell]'); if (s) s.click(); } document.getElementById('modalClose').click(); return; }
  if (P.points > 0) { document.getElementById('bSkills').click(); const b = document.querySelector('[data-act^=rank]') || document.querySelector('[data-act^=pas]'); if (b) b.click(); document.getElementById('modalClose').click(); if (!b) P.points = 0; return; }
  if (window.botLoad && P.botLv !== P.level) { P.botLv = P.level; outfit(P); }
  if (ST.idle && (G.t % 7) / 7 < ST.idle) { FT.joy.on = false; FT.input.atk = false; return; } // looking around, reading, scratching
  if (ST.dodge && P.dodgeCd <= 0 && G.warns.some((w) => !w.friendly && w.t > w.delay * 0.4 && Math.hypot(w.x - P.x, w.y - P.y) < w.r + 0.2)) FT.dodge();
  if (P.hp < P.maxHp * (ST.potion || 0.4)) document.getElementById('bPot').dispatchEvent(new PointerEvent('pointerdown'));
  // pick a target and stick with it until it is gone, so two targets can never pull the bot back and forth
  const alive = (e) => e && !e.dead && G.enemies.includes(e);
  let near = null, nd = 1e9;
  for (const e of G.enemies) { if (e.dead || e.def.prop) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < nd) { nd = d; near = e; } }
  if (near && near.awake && nd < (ST.rush ? 2.2 : 6)) goal = { e: near };
  if (goal && goal.o && G.near === goal.o) { document.getElementById('prompt').dispatchEvent(new PointerEvent('pointerdown')); if (goal.o.kind !== 'pond' || !(P.q.fish < 4)) goal = null; return; }
  const stale = !goal || goal.floor !== G.floor || (goal.e ? !alive(goal.e) : goal.p ? !(G.pickups.includes(goal.p) && !goal.p.warned) : goal.o ? (goal.o.open || goal.o.lit || goal.o.used || goal.o.wave || !G.props.includes(goal.o)) : true) || G.t - goal.t > 40;
  if (stale) {
    const p = G.pickups.find((p) => p.kind !== 'heart' && p.kind !== 'potion' && !p.warned && (!p.own || p.own === P)); // with two players, only what is meant for this one
    const want = (p) => ST.quests && ((p.kind === 'cage' && !p.open) || (p.kind === 'wagon' && !p.wave) || p.kind === 'relic' || (p.kind === 'herb' && P.q.herbs < 6) || (p.kind === 'pond' && P.q.fish < 4));
    const o = G.props.find(want) || G.props.find((p) => (p.kind === 'chest' && !p.open) || (p.kind === 'lamp' && !p.lit) || p.kind === 'page' || p.kind === 'light' || (p.kind === 'shrine' && !p.used));
    if (ST.rush) goal = near && near.awake && nd < 2.6 ? { e: near } : G.boss && !G.boss.dead ? { e: G.boss } : (() => { const l = G.props.find((q) => q.kind === 'light'); return l ? { o: l } : null; })();
    else goal = near && (near.awake || nd < 5) ? { e: near } : p ? { p } : o ? { o } : near ? { e: near } : null;
    if (goal) { goal.floor = G.floor; goal.t = G.t; }
  } else if (goal.floor == null) { goal.floor = G.floor; goal.t = G.t; }
  if (G.event && G.event.kind === 'chase' && !(near && nd < 1.6)) goal = null; // run for it
  if (G.event && G.event.kind === 'vigil' && G.event.on) { const l = G.props.find((p) => p.kind === 'lamp'); if (l && Math.hypot(l.x - P.x, l.y - P.y) > 2.6) goal = { o: l, floor: G.floor, t: G.t }; } // keep to the light
  let tx, ty, fight = false, best = goal && goal.e, bd = best ? Math.hypot(best.x - P.x, best.y - P.y) : 1e9;
  if (goal) { const g = goal.e || goal.p || goal.o; tx = g.x; ty = g.y; fight = !!goal.e; }
  else { const s = G.props.find((p) => p.kind === 'stairs') || G.props.find((p) => p.kind === 'portal'); if (!s) return; tx = s.x; ty = s.y; if (G.near === s) { document.getElementById('prompt').dispatchEvent(new PointerEvent('pointerdown')); return; } }
  const ranged = false;
  const step = (fight && bd < 1.3) || ranged ? null : nextStep(G, P, tx, ty);
  const dx = step ? step[0] - P.x : 0, dy = step ? step[1] - P.y : 0, sx = dx - dy, sy = dx + dy;
  const len = Math.hypot(dx, dy); FT.joy.on = len > 0.01; if (FT.joy.on) { FT.joy.x = (dx - dy) / 2 / len; FT.joy.y = (dx + dy) / 4 / len; const n = Math.hypot(FT.joy.x, FT.joy.y); FT.joy.x /= n; FT.joy.y /= n; }
  FT.input.atk = fight && bd < 7 && (!ST.duty || (G.t % 2) / 2 < ST.duty);
  if (ST.duty && (G.t % 3) > 1) return;
  if (ST.skills && fight && bd < 5) { for (let i = 3; i >= 0; i--) FT.cast(i); return; }
  if (fight && bd < 4) for (let i = 0; i < 4; i++) if (P.ranks[i] && P.res >= 60) FT.cast(i); else if (P.ranks[i] && i === 0) FT.cast(0);
}
// live mode: watch the bot play
window.botLive = () => (window.bot = setInterval(botTick, 60));
// fast-forward mode: simulate the given number of game seconds at once (needs ?debug)
window.botRun = (seconds) => { for (let t = 0; t < seconds; t += 1 / 15) { botTick(); FT.tick(1 / 30); FT.tick(1 / 30); } return log; };
// plays the whole story from a fresh game of the given class and returns the log
window.botCampaign = (cls, maxMinutes = 90) => {
  document.querySelector('[data-t=new]').click(); const slot = document.querySelector('[data-t="slot:2"]'); if (slot) slot.click();
  document.querySelector('[data-t="pick:' + cls + '"]').click(); document.querySelector('[data-t=start]').click();
  document.getElementById('storySkip').click(); FT.enterFloor(1);
  for (let i = 0; i < maxMinutes; i++) { botRun(60); if (!FT.G.floor) { if (FT.P.acts >= 5) break; FT.enterFloor(FT.P.acts * 9 + 1); } }
  return { cls, acts: FT.P.acts, level: FT.P.level, minutes: Math.round(FT.G.t / 60), kills: FT.P.kills, pages: FT.P.pages.length, log };
};
const raf = () => new Promise((r) => { const m = new MessageChannel(); m.port1.onmessage = () => r(); m.port2.postMessage(0); });
/** Plays a campaign in the given style without freezing the page. Returns minutes per act, deaths, bosses and quest times. */
window.botStyle = async (cls, style, comp = false, untilAct = 5) => {
  ST = window.STYLES[style]; FT.mini.auto = (k) => (k === 'fish' ? Math.random() < 0.8 : true);
  document.getElementById('modalClose').click(); if (!document.querySelector('[data-t=new]')) { document.getElementById('bMenu').click(); document.querySelector('[data-act=title]').click(); }
  document.querySelector('[data-t=new]').click(); const slot = document.querySelector('[data-t^="slot:"]'); if (slot) (document.querySelector('[data-t="slot:2"]') || slot).click();
  document.querySelector('[data-t="pick:' + cls + '"]').click(); document.querySelector('[data-t=start]').click(); document.getElementById('storySkip').click(); if (window.botDiff != null) FT.setDiff(window.botDiff);
  const l0 = log.length, t0 = FT.G.t, acts = [], qs = {}; let at = t0, a = 0, fl = 0, fs = t0, stuck = '', combat = 0, ticks = 0;
  const town = () => {
    const P = FT.P;
    if (comp) { P.gold += 0; for (const id of ['runa', 'bertram', 'keks', 'ilse', 'tovin', 'nessa']) if (!P.comp.includes(id) && P.comp.length < 3) FT.hire(id); }
    if (ST.quests) for (const tn of [0, 1]) {
      if (tn && P.acts < 2) continue; P.town = tn;
      for (const id of Object.keys(P.q)) if (P.q[id] >= FT.qdef(id).n) { FT.qClaim(id); if (qs[id]) qs[id].claimed = 1; }
      for (const id of FT.boardList().open) { FT.qTake(id); qs[id] = { t: FT.G.t }; if (id === 'hens' || id === 'pig') P.q[id] = FT.qdef(id).n; }
    }
    for (const b of ['beds', 'bench', 'mill', 'bath', 'school', 'statue']) FT.build(b);
    P.town = 0; FT.enterFloor(P.acts * 9 + 1);
  };
  FT.enterTown(); town();
  for (let i = 0; i < 4000; i++) {
    botRun(8); const P = FT.P, G = FT.G; ticks++; if (G.enemies.some((e) => e.awake && !e.dead)) combat++;
    for (const id in qs) if (!qs[id].done && P.q[id] >= FT.qdef(id).n) qs[id].done = G.t;
    if (P.acts > a) { acts.push(Math.round((G.t - at) / 60)); at = G.t; a = P.acts; if (a >= untilAct) break; }
    if (!G.floor) town(); // bosses hand back the flame, then it is home and on to the next act
    if (G.floor !== fl) { fl = G.floor; fs = G.t; } else if (G.t - fs > 1500) { stuck = ' STUCK on ' + fl; break; }
    if (i % 3 === 0) await raf();
  }
  const lg = log.slice(l0), P = FT.P;
  for (const id in qs) (qlog[id] = qlog[id] || []).push(qs[id].done ? Math.round((qs[id].done - qs[id].t) / 60) : -1);
  return [cls, style, comp ? 'comp' : 'solo', '| min', Math.round((FT.G.t - t0) / 60), '=', acts.join('+'), '| lvl', P.level, 'kills', P.kills, 'pages', P.pages.length, 'gold', P.gold, '| fighting', Math.round((combat / ticks) * 100) + '%', '| deaths', lg.filter((l) => l.includes('died')).length, '| bosses', lg.filter((l) => l.includes('boss on')).map((l) => l.match(/took (\d+)s, lowest health (\d+)%/).slice(1, 3).join('s/')).join(' ') + stuck].join(' ');
};
// one-line summary of a whole campaign: lowest health per floor, and per boss "seconds/lowest health"
window.botReport = (cls, maxMinutes = 60) => {
  const r = botCampaign(cls, maxMinutes), P = FT.P;
  const lows = r.log.filter((l) => l.includes('before:')).map((l) => l.match(/before: (\d+)/)[1]);
  const bosses = r.log.filter((l) => l.includes('boss on')).map((l) => l.match(/took (\d+)s, lowest health (\d+)%/).slice(1, 3).join('s/') + '%');
  return JSON.stringify({ cls, acts: r.acts, level: r.level, minutes: r.minutes, pages: r.pages, deaths: r.log.filter((l) => l.includes('died')).length, floorLows: lows.join(','), bosses: bosses.join(' '), gold: P.gold, potions: P.potions, hp: P.maxHp });
};
/** How hard the first act is: the usual summary, the lowest health on every floor in percent, and how many potions were left on arriving there. */
window.botHard = async (cls, style = 'careful', acts = 1) => { const n = log.length, s = await window.botStyle(cls, style, false, acts), l = log.slice(n).join('\n'); return s + ' | lowest ' + [...l.matchAll(/before: (\d+)/g)].map((m) => m[1]).join(',') + ' | potions ' + [...l.matchAll(/potions (\d+)/g)].map((m) => m[1]).join(''); };
/** Several campaigns in a row: await camps([['sorc', 'careful', 'mix'], ['rogue', 'clumsy', 'random', 1]]) – class, style, what to carry (see botLoad), acts, difficulty (0 to 2). Also collects loot and creatures that ended up in a wall. */
window.camps = async (list) => {
  const out = (window.out = []); window.errs = window.errs || []; window.walled = 0;
  const w = setInterval(() => { const G = FT.G; if (G.floor) for (const q of [...G.pickups.map((p) => ({ x: p.tx ?? p.x, y: p.ty ?? p.y })), ...G.enemies.filter((e) => !e.dead)]) if (!FT.walk(q.x, q.y)) window.walled++; }, 200);
  for (const [c, st, load, acts, diff] of list) { window.botLoad = load; window.botDiff = diff; try { const r = await window.botHard(c, st, acts || 5); out.push(r.replace(/ \| lowest .*/, '').replace(/kills.*?fighting/, '') + ' | ' + FT.P.load.map((i) => i + (FT.P.runes[i] || 0)).join(' ')); } catch (e) { out.push(c + ' ' + e.stack.slice(0, 300)); } }
  clearInterval(w); return out;
};
