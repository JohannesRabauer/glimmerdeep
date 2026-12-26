// Plays a while in the open browser window and reports how fast the painter is there (import it with ?debug, then call lookplay()).
const FT = window.FT, G = FT.G;
export async function lookplay(floors = [0, 1, 5, 14, 23, 29, 37, 41], secs = 3, cls = 'sorc', gfx = 'auto') {
  G.settings.gfx = gfx; FT.look.sky(null); const quiet = () => { for (let i = 0; i < 60 && FT.ui.blocking(); i++) { document.getElementById('storySkip')?.click(); FT.ui.advance(); FT.ui.close(); } }, out = [];
  FT.newGame(cls, 0); quiet(); document.getElementById('title').hidden = true; document.getElementById('hud').hidden = false; FT.gainXp(200000); FT.P.points = 0; FT.P.acts = 4; G.freeze = 0;
  for (const f of floors) {
    if (f) FT.enterFloor(f); else FT.enterTown(); quiet(); const t0 = performance.now(), d = []; let last = 0, plain = 0, k = 0;
    while (performance.now() - t0 < secs * 1000) { const t = await new Promise(requestAnimationFrame); if (last) d.push(t - last); last = t; if (!FT.look.info().on) plain++; const P = FT.P; P.hp = P.maxHp; P.flags.teach = 0; if (FT.ui.blocking()) quiet(); const e = G.enemies.filter((q) => !q.dead).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (e && k++ % 20 === 0) { P.moveTo = { foe: null, x: e.x, y: e.y, left: 2 }; FT.cast((k / 20) % 4 | 0); } }
    d.sort((a, b) => a - b); out.push(`${f}: median ${d[d.length >> 1].toFixed(1)} ms, slowest 5% ${d[Math.floor(d.length * 0.95)].toFixed(1)} ms, plain ${plain}/${d.length}, scale ${FT.look.info().scale} ${FT.look.info().built}, foes ${G.enemies.length}`);
  }
  return out;
}
window.lookplay = lookplay;
