// A walk through all areas: one picture per floor from the middle of a fight (import with ?debug, then looktour()). Pictures go to the receiver on port 8793, like in lookscene.js.
const FT = window.FT, G = FT.G;
export async function looktour(floors, cls = 'knight', tag = 'tour', secs = 1.6) {
  const quiet = () => { for (let i = 0; i < 60 && FT.ui.blocking(); i++) { document.getElementById('storySkip')?.click(); FT.ui.advance(); FT.ui.close(); } };
  FT.newGame(cls, 1); quiet(); document.getElementById('title').hidden = true; document.getElementById('hud').hidden = false; const P = FT.P; P.flags.teach = 0; for (let a = 0; a < 5; a++) for (const k of ['f_way', 'f_door', 'cut', 'oma', 'f_pre', 'f_hall']) P.flags[k + a] = 1; FT.gainXp(90000); P.points = 0; P.skSeen = 99; FT.fillSlots(); P.acts = 4;
  const { rollItem } = await import('../src/data.js'); for (const s of ['weapon', 'hat', 'armor', 'charm']) P.equip[s] = rollItem(Math.random, 12, cls, { slot: s, minRar: 2 }); FT.recalc(); P.lvlT = 0;
  const look = document.getElementById('look'), top = document.getElementById('game'), out = [];
  for (const f of floors) {
    FT.kept.clear(); if (f) FT.enterFloor(f); else FT.enterTown(); quiet(); const e = G.boss || G.enemies.filter((e) => !e.def.prop).sort((a, b) => (b.elite || 0) - (a.elite || 0))[0]; if (e) { const at = FT.clearSpot(e.x, e.y, 2); P.x = at.x; P.y = at.y; G.cam.x = (P.x - P.y) * 32; G.cam.y = (P.x + P.y) * 16; }
    for (let i = 0; i < secs * 30; i++) { P.hp = P.maxHp; P.res = P.maxRes; if (FT.ui.blocking()) quiet(); if (i % 20 === 10 && e) { P.cds.fill(0); FT.cast((i / 20 | 0) % 4); } FT.tick(1 / 30); G.rt += 1 / 30; }
    for (let i = 0; i < 90; i++) { G.rt += 0.05; FT.paint(); if (FT.look.info().on && i > 45) break; if (i % 12 === 0 || !FT.look.info().on) await new Promise((r) => setTimeout(r, 25)); }
    const p = document.createElement('canvas'); p.width = 800; p.height = Math.round(800 * top.clientHeight / top.clientWidth); const c = p.getContext('2d'); c.drawImage(look, 0, 0, p.width, p.height); c.drawImage(top, 0, 0, p.width, p.height); c.fillStyle = '#fff'; c.font = '16px sans-serif'; c.fillText('floor ' + f, 8, 20);
    await fetch(`http://localhost:8793/${tag}_${String(f).padStart(2, '0')}`, { method: 'POST', mode: 'no-cors', body: await new Promise((r) => p.toBlob(r, 'image/jpeg', 0.86)) }); out.push(f);
  }
  return out;
}
window.looktour = looktour;
