// Glimmerdeep – brings two copies of the saved games together: the one on this device and the one in Google Drive.
// Rule: nothing is ever thrown away silently. Where only one side has moved on, that side wins; otherwise the player is asked.
const byId = (list) => new Map((list || []).map((h, slot) => [h && h.id, { h, slot }]).filter(([id]) => id));

/**
 * local, remote: {heroes: [hero|null, …], gone: {heroId: time}}; base: {heroId: hero.last} as of the last time both were equal.
 * Returns {heroes, gone, ask}; every entry of ask is {slot, local, remote}, and heroes[slot] holds the local one until the player has chosen.
 */
export function merge(local, remote, base = {}) {
  const gone = { ...(remote.gone || {}) };
  for (const [id, t] of Object.entries(local.gone || {})) gone[id] = Math.max(gone[id] || 0, t);
  const L = byId(local.heroes), R = byId(remote.heroes), heroes = Array(Math.max((local.heroes || []).length, (remote.heroes || []).length)).fill(null), ask = [], later = [];
  const alive = (e) => (e && !(gone[e.h.id] >= (e.h.last || 0)) ? e : null);
  const put = (h, want) => { const free = heroes.indexOf(null); heroes[!heroes[want] ? want : free < 0 ? heroes.length : free] = h; }; // everybody finds a place
  const only = [];
  for (const id of new Set([...L.keys(), ...R.keys()])) {
    const l = alive(L.get(id)), r = alive(R.get(id));
    if (!l && !r) continue;
    if (l && r) {
      const a = l.h.last || 0, b = r.h.last || 0;
      const pick = a === b || base[id] === b ? l.h : base[id] === a ? r.h : null;
      put(pick || l.h, l.slot); if (!pick) later.push({ id, remote: r.h });
    } else if (l) put(l.h, l.slot); else only.push(r);
  }
  for (const q of later) ask.push({ slot: heroes.findIndex((h) => h && h.id === q.id), local: L.get(q.id).h, remote: q.remote });
  for (const r of only) put(r.h, r.slot); // heroes this device has never seen; those that were here already keep their places
  return { heroes, gone, ask };
}
/** Applies one answer. The chosen version is the newest from here on. */
export function choose(m, q, takeRemote, now = Date.now()) {
  const win = takeRemote ? q.remote : q.local, lose = takeRemote ? q.local : q.remote;
  m.heroes[q.slot] = { ...win, last: Math.max(now, (lose.last || 0) + 1, (win.last || 0) + 1) };
  m.ask = m.ask.filter((x) => x !== q);
}
