// Sets up the same fights again and again, to compare pictures of the painter (src/look.js). Open the game with ?debug and import this file:
// scene('keller'), scene('ufer'), scene('dorf'), scene('mine'), scene('pass'), scene('pilz'), scene('archiv'), scene('schloss'), scene('halle').
const FT = window.FT, G = FT.G;
export async function scene(name, cls = 'knight', skill = 1) {
  G.freeze = 0; const quiet = () => { for (let i = 0; i < 60 && FT.ui.blocking(); i++) { document.getElementById('storySkip')?.click(); FT.ui.advance(); FT.ui.close(); } };
  FT.newGame(cls, 2); quiet(); document.getElementById('title').hidden = true; document.getElementById('hud').hidden = false; const P = FT.P; P.flags.teach = 0; for (let a = 0; a < 5; a++) for (const k of ['f_way', 'f_door', 'cut', 'oma', 'f_pre', 'f_hall']) P.flags[k + a] = 1; P.flags.grey = P.flags.carter = 1; FT.gainXp(400000); P.skSeen = 99; P.points = 0;
  const { rollItem } = await import('../src/data.js'); for (const slot of ['weapon', 'hat', 'armor', 'charm']) P.equip[slot] = rollItem(Math.random, 20, cls, { slot, minRar: 3 }); FT.recalc(); P.hp = P.maxHp;
  const f = { keller: 5, ufer: 29, mine: 23, pass: 38, wald: 11, feld: 1, schloss: 43, hang: 20, pilz: 15, archiv: 33 }[name]; if (!f) { P.acts = 2; FT.enterTown(); quiet(); P.lvlT = 0; G.fx.length = G.flashes.length = 0; G.freeze = 1e9; return 'dorf'; }
  P.acts = Math.floor((f - 1) / 9); let best = null, bs = -1;
  for (let k = 0; k < 14; k++) { FT.kept.clear(); G.floor = 0; FT.enterFloor(f); quiet(); if (!G.map.wild) { for (const r of G.map.rooms) { let t = 0; for (let y = r.y - 1; y < r.y + r.h; y++) for (let x = r.x - 1; x < r.x + r.w; x++) if (G.torch[y * G.map.w + x]) t++; if (r.w >= 7 && r.h >= 7 && t > bs && G.map.tiles[Math.floor(r.cy) * G.map.w + Math.floor(r.cx)] === 1) { bs = t; best = r; } } if (bs >= 3 && G.map.rooms.includes(best)) break; bs = -1; } else { best = G.map.rooms[4]; break; } }
  best = G.map.rooms.includes(best) ? best : G.map.rooms.find((r) => r.w > 6) || G.map.rooms[1]; const at = FT.clearSpot(best.cx, best.cy, 0); P.x = at.x; P.y = at.y; G.explored.fill(1); G.enemies = G.enemies.filter((e) => Math.hypot(e.x - P.x, e.y - P.y) > 7);
  const { ACTS } = await import('../src/data.js'); const mobs = ACTS[P.acts].mobs; let n = 0; for (const [dx, dy, el] of [[2, 0.4], [1.6, -1.9], [-2.2, 1.2], [0.6, 2.3], [-1.6, -2.1, 1], [2.9, 2], [-3, -0.4]]) { const x = P.x + dx, y = P.y + dy; if (!FT.walk(x, y)) continue; const e = FT.mkEnemy(mobs[n++ % Math.min(5, mobs.length)], x, y, !!el); e.awake = true; e.face = dx - dy > 0 ? -1 : 1; G.enemies.push(e); }
  G.cam.x = (P.x - P.y) * 32; G.cam.y = (P.x + P.y) * 16; for (let i = 0; i < 6; i++) FT.tick(1 / 30); P.lvlT = 0; G.fx.length = G.flashes.length = 0; G.pickups.length = 0; for (const e of G.enemies) if (Math.hypot(e.x - P.x, e.y - P.y) < 6) { e.hp = e.maxHp = 1e7; e.dmg = 1; } FT.cast(skill); for (let i = 0; i < 10; i++) { P.hp = P.maxHp; FT.tick(1 / 30); } G.texts.length = 0; for (const f of G.flashes) f.t = Math.max(f.t, f.dur * 0.7); G.freeze = 1e9; document.getElementById('banner')?.setAttribute('hidden', ''); return `${name}: floor ${f}, ${G.enemies.length} enemies`;
}
window.scene = scene;
/** Paints the scene and sends the picture to a little receiver on this computer (port 8793). sky: a name from SKIES, or 'plain' for the picture without the painter. */
export async function shot(tag, sky = null, bolt = 0, frames = 40, gfx = 'high') {
  const g = document.getElementById('game'), o = document.createElement('canvas'); o.width = g.width; o.height = g.height; const c = o.getContext('2d'), plain = sky === 'plain'; G.settings.gfx = plain ? 'off' : gfx; if (!plain) FT.look.sky(sky);
  for (let i = 0; i < 400; i++) { FT.paint(); if (plain || FT.look.info().on) break; await new Promise((r) => setTimeout(r, 100)); }
  for (let i = 0; i < frames; i++) { G.rt += 1 / 60; if (i === frames - 1) FT.look.bolt(bolt); FT.paint(); } c.fillStyle = '#000'; c.fillRect(0, 0, o.width, o.height); if (!plain) c.drawImage(document.getElementById('look'), 0, 0, o.width, o.height); c.drawImage(g, 0, 0);
  const b = await new Promise((r) => o.toBlob(r, 'image/jpeg', 0.92)); await fetch('http://localhost:8793/' + tag, { method: 'POST', body: b, mode: 'no-cors' });
  const t = performance.now(); if (!plain) for (let i = 0; i < 10; i++) { FT.paint(); FT.look.finish(); } return Math.round((performance.now() - t) / 10);
}
window.shot = shot;
