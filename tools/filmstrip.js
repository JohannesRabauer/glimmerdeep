// Shows a film as a strip of pictures, to look at it without waiting. Open the game with ?debug, then:
//   const { strip } = await import('/tools/filmstrip.js'); strip('pre0');            // one film, one row per shot
//   strip('pre0', { w: 375, h: 560, at: [1, 3, 5], crew: ['knight', 'necro'] });      // on a phone, at these seconds, with friends
import { REEL, stay } from '../src/films.js';
import { paintShot } from '../src/shots.js';
export function strip(ids, { w = 480, h = 236, at = [0.6, 1.8, 3.2, 5], cls = 'knight', crew = [], who = 'Eisenwächter', cols = 0 } = {}) {
  document.getElementById('strip')?.remove(); const box = document.createElement('div'); box.id = 'strip'; box.style.cssText = `position:fixed;inset:0;z-index:99;background:#222;overflow:auto;display:grid;gap:4px;grid-template-columns:repeat(${cols || at.length},1fr);align-content:start`; let ms = 0, n = 0;
  for (const id of [].concat(ids)) for (const p of REEL.find((r) => r.id === id).pages) for (const t of at) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.style.width = '100%'; const t0 = performance.now(); paintShot(cv.getContext('2d'), w, h, Math.min(t, stay(p, p.de)), { ...p, cls, gear: {}, crew: [cls, ...crew].map((c) => ({ cls: c, gear: {} })), who }); ms += performance.now() - t0; n++; box.append(cv); }
  document.body.append(box); return { pictures: n, msEach: +(ms / n).toFixed(1) };
}
