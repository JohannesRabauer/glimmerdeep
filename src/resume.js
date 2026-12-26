// Glimmerdeep – the floor a hero was on when the game was closed, small enough to be saved with the hero (pure, testable in Node).
// The layout is not stored: the same seed builds the same floor again. `sum` tells whether it really is the same one,
// because a newer version of the game may build it differently.
import { CAMPAIGN_FLOORS } from './data.js';

const r2 = (n) => Math.round(n * 100) / 100;
const flat = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => k !== 'nid' && (typeof v === 'string' || typeof v === 'boolean' || Number.isFinite(v))));
/** Called up in the middle of a fight; they do not outlast it. */
const BRIEF = ['inkcopy', 'sporecap'];

export function sumOf(map) { let s = 7; for (const t of map.tiles) s = (Math.imul(s, 31) + t) | 0; return s; }
export function packBits(a) { let s = ''; for (let i = 0; i < a.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) if (a[i + j]) b |= 1 << j; s += String.fromCharCode(b); } return btoa(s); }
export function unpackBits(str, a) { const b = atob(str); for (let i = 0; i < a.length; i++) a[i] = (b.charCodeAt(i >> 3) >> (i & 7)) & 1; }

/** What is worth remembering, or null where the village is the right place to go on (village, training yard, after the ending). */
export function pack(G, hero) {
  const m = G.map, b = G.boss; if (!G.floor || !m || m.town || m.yard || !Number.isInteger(m.seed)) return null;
  if (G.floor === CAMPAIGN_FLOORS && b && b.dead && hero.acts > 4 && !G.props.some((p) => p.kind === 'portal')) return null;
  return {
    f: G.floor, seed: m.seed, sum: sumOf(m), x: r2(hero.x), y: r2(hero.y), hp: hero.dead ? 0 : r2(hero.hp / hero.maxHp), cocoa: hero.cocoa || 0, seen: packBits(G.explored),
    foes: G.enemies.filter((e) => !e.dead && e.hp > 0 && !e.boss && !BRIEF.includes(e.type)).map((e) => {
      const o = { t: e.type, x: r2(e.hx0 ?? e.x), y: r2(e.hy0 ?? e.y) }, hp = r2(e.hp / e.maxHp); if (hp < 1) o.hp = Math.max(0.01, hp);
      if (e.elite) o.el = 1; if (e.champ) o.ch = 1; if (e.mod) o.mod = e.mod; if (e.wag) o.wag = 1; if (e.noLoot) o.no = 1; if (e.nem) { o.nem = 1; o.mh = e.maxHp; } if (e.kLast != null) o.k = e.kLast; return o;
    }),
    props: G.props.filter((p) => !p.gone).map(flat),
    loot: G.pickups.filter((p) => !p.got).map((p) => { const o = { kind: p.kind, x: r2(p.tx), y: r2(p.ty) }; if (p.val != null) o.val = p.val; if (p.item) o.item = p.item; return o; }),
    boss: b ? (b.dead ? { x: r2(b.x), y: r2(b.y) } : 1) : 0,
    vigil: G.event && G.event.kind === 'vigil' ? 1 + (G.event.lit || 0) : 0,
    dark: G.event && G.event.kind === 'dark' ? { n: G.event.n, lit: G.event.lit || 0 } : 0,
  };
}
