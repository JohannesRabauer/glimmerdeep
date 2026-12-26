// Paints every scene of the title, the intro and the films onto one sheet, to judge the light (src/limelight.js). Open the game with ?debug and import this file.
const { paintScene, SCENE_NAMES } = await import('/src/scenes.js');
export async function sheet(list, w = 480, h = 300, cols = 4, base = {}) {
  const out = document.createElement('canvas'); out.width = w * cols; out.height = h * Math.ceil(list.length / cols); const c = out.getContext('2d'), cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:-1`; document.body.append(cv);
  const ms = []; for (const [i, q] of list.entries()) { const o = { cls: ['knight', 'necro', 'monk', 'sorc', 'shifter', 'rogue', 'ninja'][i % 7], lights: 3, ...base, ...q }; for (let n = 0; n < 40; n++) { const a = performance.now(); paintScene(cv, q.scene, q.t ?? 6, o); if (n) { ms.push(performance.now() - a); break; } await new Promise((r) => setTimeout(r, n || i ? 0 : 900)); } const x = (i % cols) * w, y = Math.floor(i / cols) * h; c.drawImage(cv, x, y, w, h); c.fillStyle = '#fff'; c.font = '12px sans-serif'; c.fillText(q.scene + (q.film ? ' ' + (q.a ?? '') : ''), x + 6, y + 14); if (!i) await new Promise((r) => setTimeout(r, 800)); }
  cv.remove(); return { out, ms: ms.map((v) => +v.toFixed(1)) };
}
export const scenes = () => SCENE_NAMES.map((scene) => ({ scene }));
export async function send(name, out) { const b = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.88)); await fetch('http://localhost:8793/' + name, { method: 'POST', body: b, mode: 'no-cors' }); }
