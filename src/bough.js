// Glimmerdeep – the skill tree as a picture: two pairs of boughs for eight lanterns, three roots for the traits.
// Only draws. Everything is measured in a box of 400 by 374, and the buttons on top of it use the same numbers in percent.
export const BOX = [400, 374];
/** Where the lanterns hang, in the order they are learned: from the trunk outwards, first below, then above. */
export const LAMPS = [[143, 182], [257, 182], [48, 182], [352, 182], [143, 66], [257, 66], [48, 66], [352, 66]];
export const ROOTS = [[70, 296], [200, 296], [330, 296]];
const R = 30, f = (n) => Math.round(n * 10) / 10;

// Long names have to fit under a small lantern, and not every browser knows where German words may be broken.
const PARTS = 'Gebein|wächter Toten|schrei Klapper|gebiss Knochen|speer Marionetten|fäden Gebein|koloss Wirbel|hieb Sturm|angriff Schild|wall Donner|schlag Thunder|clap Beleidi|gung Draw|bridge Schlag|hagel Sprung|tritt Tee|zeremonie Earth|shaker Blitz|sprung Sternen|fall Wetter|frosch Zeit|schleife Panda|gestalt Dornen|ranken Hühner|fluch Fuchs|gestalt Bienen|stock Wucht|sprung Frosch|zunge Bolzen|fächer Ausweich|rolle Karten|trick Krähen|füße Spring|teufel Schuld|schein Wurf|sterne Schatten|schritt Seiden|draht Rauch|bombe Doppel|gänger Ver|späteter Schatten|dieb Toten|wacht Death|watch Lebens|kraft Elementar|meisterin Elementa|list Konzen|tration Schwach|stelle Gnaden|stoß Chatter|ing Knochen|schützen Spreng|knochen Leichen|explosion Splitter|speer Zwillings|koloss Seuchen|koloss Weisheits|zahn Puppen|theater Stell|vertreter Familien|gruft Express|versand Scherben|spiegel Mittags|glocke Drachen|schweif Earth|splitter Bauch|klatscher Miss|verständnis Mis|understanding Schlaf|wandler Dreifach|feuer Schäfchen|wolken Dauer|gewitter Fleisch|fresser Bienen|königin Speichel|fluss Taschen|diebin Papp|kameradin Zweiund|fünfzig Sternen|fächer Schatten|theater Papier|flieger Schwarm|schutz Taschen|format Schatten|mahlzeit'.split(' ').map((w) => [w.replace('|', ''), w.replace('|', '\u00AD')]);
const soft = new Map(PARTS);
/** The name with places where it may be broken. */
export const shy = (name) => name.replace(/[^ -]+/g, (w) => soft.get(w) || w);

/** The bough a lantern hangs on: a curve from the trunk, cut off right above the lantern. */
function bough([x, y]) {
  const s = x < 200 ? -1 : 1, b = y - 46, far = Math.abs(x - 200), A = [200, b + 34], B = [200 + s * 60, b - 4], C = [200 + s * 176, b + 6];
  let t = 0.5; for (let i = 0; i < 20; i++) { const q = 120 * t * (1 - t) + 176 * t * t; t += (far - q) / 220; }
  const mix = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], m = mix(A, B), e = mix(m, mix(B, C));
  return { from: A, mid: m, end: e, all: `M${A} Q${B} ${C}` };
}
const vein = (l) => { const g = bough(l); return `M200 268 C197 ${f((268 + g.from[1]) / 2)} 203 ${f(g.from[1] + 14)} ${g.from.map(f)} Q${g.mid.map(f)} ${g.end.map(f)} L${l[0]} ${l[1] - R}`; };
const stars = Array.from({ length: 34 }, (_, i) => { const a = Math.sin(i * 91.7) * 4375.5, b = Math.sin(i * 47.3) * 2731.1, u = (n) => n - Math.floor(n); return `<circle cx="${f(u(a) * 400)}" cy="${f(u(b) * 240)}" r="${f(0.5 + u(a * 7) * 0.8)}" opacity="${f(0.25 + u(b * 3) * 0.5)}"/>`; }).join('');
const crown = Array.from({ length: 58 }, (_, i) => { const u = (n) => { const q = Math.sin(i * n) * 9123.7; return q - Math.floor(q); }, low = i > 33, x = low ? (i % 2 ? u(3.1) * 130 : 400 - u(3.1) * 130) : u(3.1) * 400, y = (low ? 136 : 14) + (u(5.7) - 0.5) * 26 + Math.abs(x - 200) * 0.06; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(9 + u(8.3) * 13)}" opacity="${f(0.45 + u(2.2) * 0.55)}"/>`; }).join('');

/** open: for each skill whether it is learned. on: which of them are in use. pas: ranks of the three traits. */
export function treeArt(open, on, pas) {
  const wood = [4, 5, 0, 1].map((i) => bough(LAMPS[i])), roots = ROOTS.map(([x, y]) => `M200 252 Q${x === 200 ? 200 : f(200 + (x - 200) * 0.45)} 276 ${x} ${y - 20}`);
  const both = (c, wide, thin) => wood.map((w) => `<path d="${w.all}" stroke="${c}" stroke-width="${thin}"/><path d="M${w.from} Q${w.mid.map(f)} ${w.end.map(f)}" stroke="${c}" stroke-width="${wide}"/>`).join('') + roots.map((d) => `<path d="${d}" stroke="${c}" stroke-width="${wide}"/>`).join('');
  const trunk = 'M180 278 C190 236 186 200 189 158 C191 110 194 74 197 34 L204 34 C206 74 209 110 211 158 C214 200 210 236 220 278 Z';
  const cord = LAMPS.map((l) => { const e = bough(l).end; return `<path d="M${e.map(f)} L${l[0]} ${l[1] - R}"/>`; }).join('');
  return `<svg class="art" viewBox="0 0 ${BOX.join(' ')}" aria-hidden="true"><g fill="#fff">${stars}</g><g class="crown">${crown}</g>`
    + `<path d="M0 264 Q100 250 200 260 T400 262 V374 H0 Z" fill="#0f0b13"/><g fill="none" stroke-linecap="round"><g>${both('#07050a', 13, 8)}</g><path d="${trunk}" fill="#3a2a22" stroke="#07050a" stroke-width="3"/>${both('#4a352a', 8, 4)}<path d="M193 262 C199 210 194 160 199 60 M206 258 C203 214 207 180 204 120" stroke="#241812" stroke-width="2"/><g stroke="#8a6a3a" stroke-width="1.6">${cord}</g>`
    + `<g class="veins">${LAMPS.map((l, i) => (open[i] ? `<path class="${on[i] ? 'on' : ''}" d="${vein(l)}"/>` : '')).join('')}${roots.map((d, i) => (pas[i] ? `<path class="on" d="${d}"/>` : '')).join('')}</g></g></svg>`;
}
