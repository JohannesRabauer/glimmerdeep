// How bright does the hero get in a real fight? Lets a class fight, looks at the hero in every painted picture and keeps the brightest moments
// (import with ?debug, then lookhero('monk')). Pictures go to the little receiver on port 8793, like in lookscene.js.
const FT = window.FT, G = FT.G;
export async function lookhero(cls, floors = [2, 5], secs = 4, tag = 'hero', keep = 3) {
  const quiet = () => { for (let i = 0; i < 60 && FT.ui.blocking(); i++) { document.getElementById('storySkip')?.click(); FT.ui.advance(); FT.ui.close(); } }, all = [], why = {};
  FT.newGame(cls, 1); quiet(); document.getElementById('title').hidden = true; document.getElementById('hud').hidden = false; const P = FT.P; P.flags.teach = 0; for (let a = 0; a < 5; a++) for (const k of ['f_way', 'f_door', 'cut', 'oma', 'f_pre', 'f_hall']) P.flags[k + a] = 1; FT.gainXp(90000); P.points = 0; P.skSeen = 99; FT.fillSlots();
  const { rollItem } = await import('../src/data.js'); for (const s of ['weapon', 'hat', 'armor', 'charm']) P.equip[s] = rollItem(Math.random, 12, cls, { slot: s, minRar: 2 }); FT.recalc(); P.lvlT = 0;
  const look = document.getElementById('look'), top = document.getElementById('game'), o = document.createElement('canvas'), c = o.getContext('2d', { willReadFrequently: true }); o.width = 24; o.height = 34; const frames = [];
  for (const f of floors) {
    FT.kept.clear(); FT.enterFloor(f); quiet(); const near = G.enemies.filter((e) => !e.def.prop).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (near) { const at = FT.clearSpot(near.x, near.y, 1.5); P.x = at.x; P.y = at.y; G.cam.x = (P.x - P.y) * 32; G.cam.y = (P.x + P.y) * 16; }
    const n = Math.round(secs * 30); G.freeze = 0;
    for (let i = 0; i < n; i++) {
      P.hp = P.maxHp; P.res = P.maxRes; if (FT.ui.blocking()) quiet(); const e = G.enemies.filter((q) => !q.dead && !q.def.prop).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (e) { P.moveTo = { foe: null, x: e.x, y: e.y, left: 2 }; P.dirx = e.x - P.x; P.diry = e.y - P.y; } FT.keys.KeyF = true; if (i % 14 === 0) { P.cds.fill(0); FT.cast((i / 14) % 4); } if (i % 70 === 40) FT.dodge();
      FT.tick(1 / 30); G.rt += 1 / 30; if (i % 2) continue; FT.paint(); if (!FT.look.info().on) { await new Promise((r) => setTimeout(r, 20)); continue; }
      const k = look.width / top.clientWidth, z = G.zoom, hx = (top.clientWidth / 2 + ((P.x - P.y) * 32 - G.cam.x) * z), hy = top.clientHeight / 2 + 20 + ((P.x + P.y) * 16 - G.cam.y) * z; c.drawImage(look, (hx - 12 * z) * k, (hy - 42 * z) * k, 24 * z * k, 34 * z * k, 0, 0, 24, 34);
      const d = c.getImageData(0, 0, 24, 34).data; let s = 0, hot = 0; for (let j = 0; j < d.length; j += 4) { const l = d[j] * 0.21 + d[j + 1] * 0.72 + d[j + 2] * 0.07; s += l; if (l > 200) hot++; } const m = s / 816, b = P.buffs.map((q) => q.id + (q.invuln ? '*' : '')).join('+') || '-'; all.push([m, hot / 816]); const w = (why[b] ||= [0, 0, 0]); w[0]++; w[1] += m; w[2] += hot / 8.16;
      if (frames.length < keep || m > frames[frames.length - 1].m) { const p = document.createElement('canvas'), R = 150 * z; p.width = 360; p.height = 330; const q = p.getContext('2d'); q.drawImage(look, (hx - R) * k, (hy - R * 1.02) * k, R * 2 * k, R * 1.83 * k, 0, 0, 360, 330); const r = top.width / top.clientWidth; q.drawImage(top, (hx - R) * r, (hy - R * 1.02) * r, R * 2 * r, R * 1.83 * r, 0, 0, 360, 330); if (!frames.length || !frames.some((v) => Math.abs(v.i - i) < 12 && v.f === f && v.m >= m)) { for (let j = frames.length; j--;) if (Math.abs(frames[j].i - i) < 12 && frames[j].f === f) frames.splice(j, 1); frames.push({ m, i, f, p, b }); frames.sort((a, b2) => b2.m - a.m); frames.length = Math.min(frames.length, keep); } }
      if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0));
    }
  }
  FT.keys.KeyF = false; const w = document.createElement('canvas'); w.width = 360 * keep; w.height = 330; const x = w.getContext('2d'); frames.forEach((v, i) => { x.drawImage(v.p, i * 360, 0); x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(cls + ' ' + Math.round(v.m) + ' ' + v.b.slice(0, 40), i * 360 + 6, 16); });
  const blob = await new Promise((r) => w.toBlob(r, 'image/jpeg', 0.9)); await fetch('http://localhost:8793/' + tag + '_' + cls, { method: 'POST', body: blob, mode: 'no-cors' });
  all.sort((a, b) => a[0] - b[0]); const q = (p) => Math.round(all[Math.floor((all.length - 1) * p)][0]);
  return `${cls}: mean brightness median ${q(0.5)}, top 10% ${q(0.9)}, max ${q(1)}; washed out (>25% nearly white) ${Math.round((all.filter((v) => v[1] > 0.25).length / all.length) * 100)}% of ${all.length}; ` + Object.entries(why).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).slice(0, 5).map(([k, v]) => `${k}:${Math.round(v[1] / v[0])}(${v[0]})`).join(' ');
}
window.lookhero = lookhero;
