// Glimmerdeep – what makes a floor different from the last one, and the one move every guardian keeps for later.
// game.js hands in its tools (K). G.event = { kind: 'dark' | 'chase' | 'vigil', … } while something is going on.
export function events(K) {
  const { G, rnd, TAU, dist, walk, canStand, los, nav, fieldTo, clearSpot, mkEnemy, enemyShot, hurtPlayer, heroes, as, ring, burst, flash, shake, sfx, text, dust, fxp, heal, drop, dropGold, dropItem, tr, toast, banner, S } = K;
  const LAMPS = 5;
  /** A vigil: so many seconds inside the light, counted in twentieths (what the others online get to see), and how far the light reaches. */
  const VIGIL = 26, PARTS = 20, REACH = 3.6;
  const watched = () => G.props.find((p) => p.kind === 'lamp');
  /** Where the rooms are, the ones far from the start first. */
  const rooms = () => { const s = G.map.start; return G.map.rooms.filter((r) => Math.hypot(r.cx - s.x, r.cy - s.y) > 6 && walk(r.cx, r.cy)).sort((a, b) => Math.hypot(b.cx - s.x, b.cy - s.y) - Math.hypot(a.cx - s.x, a.cy - s.y)); };
  const front = (x, y) => { const v = G.event, d = v.D[Math.floor(y) * G.map.w + Math.floor(x)]; return d < 0 ? 99 : d - v.at; };

  /** Called once when a floor is entered for the first time. */
  function start(kind, thief) {
    G.event = null; const m = G.map;
    if (kind === 'dark') {
      G.torch.fill(0); const l = rooms().sort(() => rnd() - 0.5).slice(0, LAMPS);
      for (const r of l) { const p = clearSpot(r.cx, r.cy, 0.5, G.props); G.props.push({ kind: 'lamp', x: p.x, y: p.y }); }
      G.event = { kind, n: l.length };
    } else if (kind === 'vigil') {
      const l = rooms(), r = l[Math.min(1, l.length - 1)]; if (r) { const p = clearSpot(r.cx, r.cy, 0.5, G.props); G.props.push({ kind: 'lamp', x: p.x, y: p.y }); G.event = { kind, n: PARTS, lit: 0, t: 0, next: 0 }; }
    } else if (kind === 'chase' && m.exit) {
      const D = Int16Array.from(fieldTo(m.start.x, m.start.y)), end = D[Math.floor(m.exit.y) * m.w + Math.floor(m.exit.x)];
      G.enemies = G.enemies.filter((e) => e.def.prop || e.champ || rnd() < 0.55);
      G.event = { kind, D, at: -17, end, speed: 1.25, falls: 0, tick: 0, snd: 2 };
    }
    if (thief) { const l = rooms().slice(0, 4), r = l[Math.floor(rnd() * l.length)]; if (r) { const p = clearSpot(r.cx, r.cy, 0.5); G.enemies.push(mkEnemy('thief', p.x, p.y)); } }
  }
  /** It is over and the floor is a floor like any other. */
  function calm(won) {
    const v = G.event; if (!v) return; G.event = null; const P = K.P, k = v.kind === 'dark' ? 'ev_lit' : v.kind === 'vigil' ? 'ev_held' : 'ev_away';
    if (won) {
      sfx('win'); shake(0.3); flash(P.x, P.y, 420, '#ffe0a0', 1); ring(P.x, P.y, 5, '#ffe0a0', 0.8);
      const c = clearSpot(P.x, P.y, 1.4, [...heroes(), ...G.props]); G.props.push({ kind: 'chest', x: c.x, y: c.y, rich: 1 });
      banner(tr(k), tr(k + '_d'));
    } else toast('🌘 ' + tr('ev_letgo'));
  }
  function tick(dt) {
    const v = G.event; if (!v) return;
    if (v.kind === 'dark') {
      for (const p of G.props) if (p.kind === 'lamp' && !p.lit) for (const h of heroes()) if (!h.dead && dist(p, h) < 1.3) {
        p.lit = 1; sfx('chest'); flash(p.x, p.y, 340, '#ffd080', 0.8); ring(p.x, p.y, 3, '#ffd080', 0.6); burst(p.x, p.y, '#ffd080', 12); as(h, () => heal(h.maxHp * 0.12));
        v.lit = (v.lit || 0) + 1; if (v.lit >= v.n) return as(h, () => calm(true)); toast('🏮 ' + tr('ev_lamp', { n: v.lit, m: v.n })); break;
      }
      return;
    }
    if (v.kind === 'vigil') return vigil(v, dt);
    v.at += v.speed * dt; v.tick -= dt; v.snd -= dt;
    if (v.snd <= 0) { v.snd = 5; sfx('wail'); }
    const m = G.map; for (const h of heroes()) if (!h.dead && dist(h, m.exit) < 3 && front(h.x, h.y) > 0) return as(h, () => calm(true));
    if (v.tick <= 0) {
      v.tick = 0.5;
      for (const h of heroes()) if (!h.dead && front(h.x, h.y) <= 0) { as(h, () => { hurtPlayer((h.maxHp * 0.07 * (100 + h.s.armor)) / 100); burst(h.x, h.y, '#5a2a8a', 6, false); }); if (G.event !== v) return; }
      for (let i = 0; i < v.D.length; i++) if (G.torch[i] && v.D.length && nearDark(i)) G.torch[i] = 0;
    }
    if (v.at > v.end + 30) v.at = v.end + 30;
  }
  /** The lantern only burns while somebody stands in its light, and the Dark has nothing against sending everybody it has. */
  function vigil(v, dt) {
    const p = watched(); if (!p) { G.event = null; return; } const by = heroes().filter((h) => !h.dead && dist(p, h) < REACH);
    if (!v.t && !v.on) { if (!by.some((h) => dist(p, h) < 1.6)) return; v.on = 1; sfx('gong'); flash(p.x, p.y, 380, '#ffd080', 0.9); ring(p.x, p.y, REACH, '#ffd080', 0.8); toast('🏮 ' + tr('ev_vigil_go')); }
    if (!by.length) return; v.t += dt; v.lit = Math.min(PARTS, Math.floor((v.t / VIGIL) * PARTS)); v.next -= dt;
    if (v.t >= VIGIL) {
      p.lit = 1; for (const e of G.enemies) if (!e.dead && !e.def.prop && !e.boss && dist(e, p) < 8) { e.stunT = Math.max(e.stunT || 0, 2.5); burst(e.x, e.y, '#ffd080', 6); }
      for (let i = 0; i < 3; i++) ring(p.x, p.y, REACH + i * 2.4, '#ffd080', 0.5 + i * 0.25); for (const h of heroes()) if (!h.dead) as(h, () => heal(h.maxHp * 0.3)); return as(by[0], () => calm(true));
    }
    if (v.next > 0) return; v.next = 3.6; const here = G.enemies.filter((e) => !e.dead && !e.def.prop && dist(e, p) < 9).length; if (here > 9 || VIGIL - v.t < 3) return;
    const kinds = [...new Set(G.map.spawns.map((s) => s.type))].filter((t) => t !== 'thief'); if (!kinds.length) return; const n = 3 + Math.floor(v.t / 9), afar = (d) => d.ai === 'shoot' || d.ai === 'cast', near = kinds.filter((t) => !afar(K.ENEMIES[t])); let far = G.enemies.filter((e) => !e.dead && afar(e.def) && dist(e, p) < 9).length; // never a whole firing squad: whoever stands in the light has nowhere to hide
    for (let i = 0, tries = 0; i < n && tries < 40; tries++) {
      const a = rnd() * TAU, r = 5 + rnd() * 2.5, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!canStand(x, y, 0.4) || !los(p.x, p.y, x, y)) continue; i++;
      let t = kinds[Math.floor(rnd() * kinds.length)]; if (afar(K.ENEMIES[t]) && ++far > 3) { if (!near.length) return; t = near[Math.floor(rnd() * near.length)]; }
      const e = mkEnemy(t, x, y, i === 1 && v.t > VIGIL * 0.55 && !v.big && (v.big = 1)); e.awake = true; e.cd = 0.7 + i * 0.55 + rnd() * 0.4; G.enemies.push(e); burst(x, y, '#5a2a8a', 10, false); dust(x, y, 0.6, 5);
    }
    sfx('wail');
  }
  const nearDark = (i) => { const v = G.event, w = G.map.w; for (const j of [i - 1, i + 1, i - w, i + w]) if (v.D[j] >= 0 && v.D[j] < v.at) return true; return false; };
  /** For a guest, whose world is run by somebody else: only what can be seen moves on. */
  function drift(dt) { const v = G.event; if (!v || v.kind !== 'chase' || !v.D) return; v.at += v.speed * dt; v.tick -= dt; if (v.tick <= 0) { v.tick = 0.5; for (let i = 0; i < v.D.length; i++) if (G.torch[i] && nearDark(i)) G.torch[i] = 0; } }
  /** Everybody has fallen and starts again: the Dark gives them another try, and after the third it loses interest. */
  function fell() { const v = G.event; if (v && v.kind === 'chase') { if (++v.falls > 2) calm(false); else v.at = -17; } }
  function quest() {
    const v = G.event; if (!v) return ''; if (v.kind === 'dark') return tr('q_lamps', { n: v.lit || 0, m: v.n }); if (v.kind === 'vigil') { const p = watched(), n = Math.round(((v.lit || 0) / PARTS) * 100); return tr(!p || (!n && dist(p, K.P) > REACH) ? 'q_vigil0' : dist(p, K.P) > REACH ? 'q_vigil1' : 'q_vigil', { n }); }
    const n = Math.max(0, Math.round(front(K.P.x, K.P.y))); return n ? tr('q_chase', { n }) : tr('q_chase0');
  }
  /** The Dark on the floor, drawn right above the tiles. */
  function drawFloor(c, x0, x1, y0, y1) {
    const v = G.event; if (v && v.kind === 'vigil') return drawVigil(c, v); if (!v || v.kind !== 'chase') return; const w = G.map.w;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = v.D[y * w + x]; if (d < 0) continue; const q = v.at - d; if (q < -1.5) continue;
      const k = Math.min(1, (q + 1.5) / 3), sx = (x - y) * 32, sy = (x + y) * 16;
      c.globalAlpha = 0.86 * k; S.poly(c, [sx, sy, sx + 33, sy + 16.5, sx, sy + 33, sx - 33, sy + 16.5], '#0c0418', null);
      if (q < 3) for (let i = 0; i < 2; i++) { const a = G.t * 1.7 + x * 3 + y * 5 + i * 2.6, up = ((G.t * 0.8 + x * 0.37 + y * 0.61 + i * 0.5) % 1); c.globalAlpha = 0.5 * k * (1 - up); S.ell(c, sx + Math.sin(a) * 15, sy + 14 - up * 34, 13 - up * 7, 9 - up * 4, i ? '#7a3ad0' : '#2c1050', null); }
    }
    c.globalAlpha = 1;
  }

  /** The circle of light on the floor, and how much of the watch is over running around its rim. */
  function drawVigil(c, v) {
    const p = watched(); if (!p) return; const [x, y] = S.iso(p.x, p.y), rx = REACH * 45, ry = REACH * 22.5, q = (v.lit || 0) / PARTS, on = v.on || q > 0, inn = dist(p, K.P) < REACH;
    c.save(); c.globalAlpha = on ? (inn ? 0.16 : 0.07) + Math.sin(G.t * 4) * 0.02 : 0.05; S.ell(c, x, y, rx, ry, '#ffc870', null); c.globalAlpha = on ? 0.55 : 0.3; S.ell(c, x, y, rx, ry, null, inn ? '#ffd890' : '#8a90c0', 2.5);
    if (q > 0) { c.globalAlpha = 1; c.lineCap = 'round'; for (const [w, col] of [[8, 'rgba(255,170,60,0.35)'], [4, '#ffe2a0']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + q * TAU); c.stroke(); } }
    c.restore();
  }

  // ---------------------------------------------------------------- the thief
  function thief(e, dt, sp) {
    const P = K.P; e.out = (e.out ?? 34) - dt;
    if (e.out <= 0) { e.dead = true; e.noLoot = true; burst(e.x, e.y, '#8a8c9c', 16, false); dust(e.x, e.y, 1, 10); sfx('poof'); toast('💨 ' + tr('thief_gone')); return; }
    if (rnd() < dt * 5) fxp({ k: 'p', x: e.x, y: e.y, z: 14, vx: rnd() - 0.5, vy: rnd() - 0.5, vz: 40, dur: 0.5, color: '#ffd84d', size: 2, glow: 1 });
    e.go = (e.go || 0) - dt;
    if (!e.aim || e.go <= 0 || dist(e, e.aim) < 0.8 || (dist(P, e.aim) < 4 && dist(P, e.aim) < dist(e, e.aim))) {
      let best = null, bs = -1e9; for (const r of G.map.rooms) { if (!walk(r.cx, r.cy)) continue; const q = { x: r.cx, y: r.cy }, a = Math.atan2(q.y - e.y, q.x - e.x) - Math.atan2(P.y - e.y, P.x - e.x), s = dist(q, P) - Math.cos(a) * 9 + rnd() * 6 - (dist(q, e) < 2 ? 20 : 0); if (s > bs) { bs = s; best = q; } }
      e.aim = best; e.go = 5;
    }
    if (e.aim) nav(e, e.aim.x, e.aim.y, sp, dt);
  }
  /** It loses something with every tenth of its health. */
  function thiefHit(e) { const k = Math.floor((e.hp / e.maxHp) * 10); while ((e.kLast ?? 10) > k && (e.kLast ?? 10) > 0) { e.kLast = (e.kLast ?? 10) - 1; dropGold(e.x, e.y, 1.6); } }
  function thiefLoot(e) { for (let i = 0; i < 9; i++) dropGold(e.x, e.y, 2.4); dropItem(e.x, e.y, { minRar: 2, luck: 0.6, each: 1 }); drop('potion', e.x, e.y); toast('💰 ' + tr('thief_got')); }

  // ---------------------------------------------------------------- the guardians
  const call = (e, id, col) => { text(e.x, e.y, tr('mv_' + id), col, true); sfx('roar'); shake(0.35); ring(e.x, e.y, 4, col, 0.6); };
  const MOVES = {
    /** A tide of rats, three rows deep, each with one gap. */
    ratqueen(e) {
      call(e, 'tide', '#ffd84d'); const own = K.P;
      for (let n = 0; n < 3; n++) G.sched.push({ own, t: 0.8 + n * 1.15, fn: () => {
        if (e.dead) return; const a = Math.atan2(own.y - e.y, own.x - e.x), gap = Math.floor(rnd() * 8) - 4; sfx('gust'); e.slamT = 0.3;
        for (let i = -6; i <= 6; i++) { if (i === gap || i === gap + 1) continue; const x = e.x - Math.sin(a) * i * 0.7, y = e.y + Math.cos(a) * i * 0.7; if (!walk(x, y)) continue; enemyShot({ ...e, x, y, def: e.def }, a, 5.2, e.dmg * 0.75, '#c9a08a'); const s = G.shots[G.shots.length - 1]; s.vis = 'rat'; s.r = 0.26; s.life = 2.6; }
      } });
    },
    /** Fat spores around the hero. Pop them before they pop. */
    knollo(e) {
      call(e, 'spores', '#d8a8ff'); const P = K.P; let n = 0;
      for (let i = 0; i < 30 && n < 5; i++) { const a = rnd() * TAU, r = 2.2 + rnd() * 2.6, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!canStand(x, y, 0.4) || G.enemies.some((o) => !o.dead && Math.hypot(o.x - x, o.y - y) < 1.2)) continue; n++; const k = mkEnemy('sporecap', x, y), w = { x, y, r: 2.1, t: 0, delay: 5 + n * 0.25, dmg: e.dmg * 1.5, el: 'poison' }; k.awake = true; k.noLoot = true; k.warn = w; G.warns.push(w); G.enemies.push(k); dust(x, y, 0.6, 6); }
    },
    /** Shuts the shell. Whoever keeps hitting gets the splinters. Then it has to catch its breath. */
    crab(e) { call(e, 'shell', '#9be0ff'); e.move = { k: 'shell', t: 3.6 }; e.shell = 1; },
    /** Ink in the lamps, and four Corvins where there was one. */
    kleckso(e) {
      call(e, 'ink', '#8a8ad8'); G.ink = 8; const P = K.P, l = [];
      for (let i = 0; i < 40 && l.length < 4; i++) { const a = rnd() * TAU, r = 3 + rnd() * 2, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (canStand(x, y, 0.5) && l.every((q) => Math.hypot(q.x - x, q.y - y) > 2)) l.push({ x, y }); }
      burst(e.x, e.y, '#2a2a4a', 20, false); const own = l.pop(); if (own) { e.x = own.x; e.y = own.y; }
      for (const q of l) { const k = mkEnemy('inkcopy', q.x, q.y); k.r = e.r; k.awake = true; k.noLoot = true; k.out = 9; k.dmg = e.dmg * 0.5; G.enemies.push(k); burst(q.x, q.y, '#2a2a4a', 14, false); }
    },
    /** The night watchman turns his lantern on you, and it burns. Stay close to him and walk along with it. */
    king(e) { call(e, 'lamp', '#e8d0ff'); const P = K.P, s = rnd() < 0.5 ? 1 : -1; e.move = { k: 'beam', t: 5.4, a: Math.atan2(P.y - e.y, P.x - e.x) + s * 2, s, hit: 0 }; },
  };
  /** Returns true while a guardian is busy with its special move. */
  function boss(e, dt) {
    const m = e.move; if (e.mvCd > 0) e.mvCd -= dt;
    if (!m) {
      const q = e.hp / e.maxHp, step = q < 0.35 ? 2 : q < 0.72 ? 1 : 0;
      if (MOVES[e.type] && (step > (e.mvN || 0) || (step === 2 && !(e.mvCd > 0)))) { e.mvN = step; e.mvCd = 24; e.pt = Math.max(e.pt, 2.6); MOVES[e.type](e); return !!e.move; }
      return false;
    }
    m.t -= dt;
    if (m.k === 'shell') { m.spit = (m.spit || 0) - dt; if (m.t <= 0) { e.move = null; e.shell = 0; e.stunT = 2.6; e.vulnT = 2.6; text(e.x, e.y, tr('mv_open'), '#ffe14d', true); sfx('shatter'); } }
    if (m.k === 'beam') {
      const wait = m.t > 4.6; if (!wait) m.a += m.s * 1.15 * dt; let l = 0.6; while (l < 11 && walk(e.x + Math.cos(m.a) * l, e.y + Math.sin(m.a) * l)) l += 0.25; m.len = l; m.wait = wait; m.hit -= dt;
      if (!wait) { m.snd = (m.snd || 0) - dt; if (m.snd <= 0) { m.snd = 0.45; sfx('gust'); } for (const h of heroes()) { const dx = h.x - e.x, dy = h.y - e.y, along = dx * Math.cos(m.a) + dy * Math.sin(m.a), off = Math.abs(dy * Math.cos(m.a) - dx * Math.sin(m.a)); if (!h.dead && !(h.beamT > G.t) && along > 0 && along < l && off < 0.42) { h.beamT = G.t + 0.5; as(h, () => hurtPlayer(e.dmg * 1.25)); } } }
      if (m.t <= 0) e.move = null;
    }
    return true;
  }
  /** Something hits a guardian that has shut its shell. Returns what gets through. */
  function shell(e, dmg) { const m = e.move; if (m && !(m.spit > 0)) { m.spit = 0.3; const P = K.P; sfx('clang'); enemyShot(e, Math.atan2(P.y - e.y, P.x - e.x) + (rnd() - 0.5) * 0.5, 6, e.dmg * 0.6, '#9be0ff'); } return dmg * 0.15; }
  /** Violet light along the edge of the Dark, so everybody can see where it is. */
  function glow(L_, cx, cy) {
    const v = G.event; if (v && v.kind === 'vigil') { const p = watched(); if (p && (v.on || v.lit)) { const [x, y] = S.iso(p.x, p.y), k = Math.sin(G.t * 11) * 0.03 + Math.sin(G.t * 5.3) * 0.03; L_(x, y - 30, 330 * (0.72 + 0.28 * ((v.lit || 0) / PARTS) + k), '#ffc060', 1, 1.2); } return; } if (!v || v.kind !== 'chase') return; const w = G.map.w, h = G.map.h;
    for (let y = Math.max(0, cy - 15); y < Math.min(h, cy + 16); y++) for (let x = Math.max(0, cx - 15); x < Math.min(w, cx + 16); x++) { const d = v.D[y * w + x]; if (d < 0 || (x + y) % 2 || Math.abs(v.at - d) > 1) continue; L_((x - y) * 32, (x + y) * 16 + 16, 80, '#8a4aff', 0.4, 0.7); }
  }
  function drawBeam(c) {
    for (const e of G.enemies) if (e.shell && !e.dead) { const [x, y] = S.iso(e.x, e.y), p = 1 + Math.sin(G.t * 9) * 0.03; c.globalAlpha = 0.28; S.ell(c, x, y - 26, 66 * p, 50 * p, '#7ac8ff', null); c.globalAlpha = 0.9; S.ell(c, x, y - 26, 66 * p, 50 * p, null, '#d8f2ff', 3); c.globalAlpha = 1; }
    for (const e of G.enemies) { const m = e.move; if (e.dead || !m || m.k !== 'beam' || !m.len) continue; const [ax, ay] = S.iso(e.x, e.y), [bx, by] = S.iso(e.x + Math.cos(m.a) * m.len, e.y + Math.sin(m.a) * m.len);
      c.globalCompositeOperation = 'lighter'; if (m.wait) { c.globalAlpha = 0.5; S.poly(c, [ax, ay - 20, bx, by - 10], null, '#b78cff', 2, false); } else for (const [w, a, col] of [[34, 0.22, '#8a5ae0'], [17, 0.5, '#d0a8ff'], [6, 0.95, '#ffffff']]) { c.globalAlpha = a; S.poly(c, [ax, ay - 20, bx, by - 10], null, col, w + Math.sin(G.t * 40) * 2, false); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  return { start, tick, drift, calm, fell, quest, front, drawFloor, drawBeam, glow, thief, thiefHit, thiefLoot, boss, shell };
}
