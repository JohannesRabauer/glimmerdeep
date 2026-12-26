// Glimmerdeep – procedural dungeon generation (pure, testable in Node).
import { HOMES, homeTown } from './quests.js';
import { ACTS, WAYS, WILDS, WILD_FLOORS, isWild, actOfFloor, isBossFloor, CAMPAIGN_FLOORS, FLOORS_PER_ACT, tierOf } from './data.js';

export function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** How far around every way out of a floor nothing else may stand. */
export const QUIET = 5;

/** tiles: 0 = wall/void, 1 = floor, 2 = floor that is blocked (town furniture) */
export function generate(floor, seed) {
  const rnd = rng32(seed);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const boss = isBossFloor(floor), wild = isWild(floor);
  const W = boss ? 42 : 52, H = W;
  const tiles = new Uint8Array(W * H);
  const rooms = [];
  const overlaps = (r) => rooms.some((o) => r.x < o.x + o.w + 2 && o.x < r.x + r.w + 2 && r.y < o.y + o.h + 2 && o.y < r.y + r.h + 2);
  const add = (r) => { r.cx = r.x + r.w / 2; r.cy = r.y + r.h / 2; rooms.push(r); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tiles[y * W + x] = 1; };

  if (boss) add({ x: ri(3, W - 17), y: ri(3, H - 17), w: 13, h: 13, arena: true });
  const want = boss ? 7 : wild ? 9 : 11 + Math.min(4, Math.floor(tierOf(floor) / 4));
  for (let i = 0; i < 400 && rooms.length < want; i++) {
    const [lo, hi] = wild ? [8, 13] : boss ? [5, 9] : [[5, 9], [6, 10], [4, 7], [7, 10], [8, 11]][actOfFloor(floor)];
    const w = ri(lo, hi), h = ri(lo, hi);
    const r = { x: ri(2, W - w - 3), y: ri(2, H - h - 3), w, h };
    if (!overlaps(r)) add(r);
  }

  // connect with a minimum spanning tree, plus a couple of loops
  const cw = wild ? 4 : 2;
  const carve = (x, y) => { for (let dy = 0; dy < cw; dy++) for (let dx = 0; dx < cw; dx++) { const xx = x + dx, yy = y + dy; if (xx > 0 && yy > 0 && xx < W - 1 && yy < H - 1) tiles[yy * W + xx] = 1; } };
  const link = (a, b) => {
    let x = Math.floor(a.cx), y = Math.floor(a.cy);
    const tx = Math.floor(b.cx), ty = Math.floor(b.cy);
    const xFirst = rnd() < 0.5;
    const goX = () => { while (x !== tx) { carve(x, y); x += Math.sign(tx - x); } };
    const goY = () => { while (y !== ty) { carve(x, y); y += Math.sign(ty - y); } };
    if (xFirst) { goX(); goY(); } else { goY(); goX(); }
    carve(x, y);
  };
  const d2 = (a, b) => (a.cx - b.cx) ** 2 + (a.cy - b.cy) ** 2;
  const inTree = [0];
  while (inTree.length < rooms.length) {
    let best = null;
    for (const i of inTree) for (let j = 0; j < rooms.length; j++) {
      if (inTree.includes(j)) continue;
      const d = d2(rooms[i], rooms[j]);
      if (!best || d < best.d) best = { i, j, d };
    }
    link(rooms[best.i], rooms[best.j]);
    inTree.push(best.j);
  }
  for (let k = 0; k < (!boss && !wild && actOfFloor(floor) === 2 ? 6 : 2) && rooms.length > 3; k++) {
    const a = rooms[ri(0, rooms.length - 1)], b = rooms[ri(0, rooms.length - 1)];
    if (a !== b && !a.arena && !b.arena) link(a, b);
  }

  const small = [], big = [];
  const style = wild || boss ? '' : ['', 'cave', 'mine', 'library', 'hall'][actOfFloor(floor)];
  if (style === 'cave') for (let pass = 0; pass < 2; pass++) { // the grotto has no straight walls
    const more = [];
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { if (tiles[y * W + x]) continue; let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tiles[(y + dy) * W + x + dx] === 1) n++; if (n >= 3 && rnd() < 0.55) more.push(y * W + x); }
    for (const k of more) tiles[k] = 1;
  }
  if (style === 'library' || style === 'hall') { // shelves in rows, or pillars; always a way around each of them
    const sx = style === 'library' ? 2 : 3, sy = 3, clear = [];
    for (const r of rooms) for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
      if ((x - r.x) % sx !== 1 || (y - r.y) % sy !== 1 || (Math.abs(x - Math.floor(r.cx)) <= 1 && Math.abs(y - Math.floor(r.cy)) <= 1)) continue;
      let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (tiles[(y + dy) * W + x + dx] !== 1) { ok = false; break; }
      if (ok) clear.push(y * W + x);
    }
    for (const k of clear) tiles[k] = 0;
  }
  if (wild) {
    // open country: soften the edges, then scatter single trees and rocks that can never close a path
    for (let pass = 0; pass < 2; pass++) {
      const add1 = [];
      for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
        if (tiles[y * W + x]) continue;
        let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tiles[(y + dy) * W + x + dx] === 1) n++;
        if (n >= 4 && rnd() < 0.8) add1.push(y * W + x);
      }
      for (const k of add1) tiles[k] = 1;
    }
    const centre = (x, y) => rooms.some((r) => Math.abs(x - Math.floor(r.cx)) <= 1 && Math.abs(y - Math.floor(r.cy)) <= 1);
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      if (rnd() > 0.07 || centre(x, y)) continue;
      let ok = true; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) if (tiles[(y + dy) * W + x + dx] !== 1) { ok = false; break; }
      if (ok) tiles[y * W + x] = 0;
    }
    // Whatever stands alone in the open is either small, and then you walk right over it, or it is big enough to see that you cannot.
    const outer = new Uint8Array(W * H), group = (from, seen) => { const q = [from]; seen[from] = 1; for (let k = 0; k < q.length; k++) { const cx = q[k] % W, cy = (q[k] / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, y = cy + dy, n = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && !tiles[n] && !seen[n]) { seen[n] = 1; q.push(n); } } } return q; };
    group(0, outer);
    for (let i = 0; i < tiles.length; i++) { if (tiles[i] || outer[i]) continue; const g = group(i, outer); if (g.length > 3) continue; const h = (((i % W) * 73856093) ^ (((i / W) | 0) * 19349663)) >>> 0; if (h % 10 < 6) for (const k of g) { tiles[k] = 1; small.push(k); } else big.push(...g); }
  }
  // distances for picking start and exit
  const bfs = (sx, sy) => {
    const dist = new Int16Array(W * H).fill(-1);
    const q = [sy * W + sx]; dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], cx = c % W, cy = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = (cy + dy) * W + cx + dx;
        if (tiles[n] === 1 && dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); }
      }
    }
    return dist;
  };
  const roomDist = (dist, r) => dist[Math.floor(r.cy) * W + Math.floor(r.cx)];
  let startRoom, exitRoom;
  if (boss) {
    exitRoom = rooms[0];
    const dist = bfs(Math.floor(exitRoom.cx), Math.floor(exitRoom.cy));
    startRoom = rooms.slice(1).reduce((a, b) => (roomDist(dist, b) > roomDist(dist, a) ? b : a));
  } else {
    startRoom = rooms[0];
    const dist = bfs(Math.floor(startRoom.cx), Math.floor(startRoom.cy));
    exitRoom = rooms.slice(1).reduce((a, b) => (roomDist(dist, b) > roomDist(dist, a) ? b : a));
  }
  startRoom.start = true; exitRoom.exit = true;
  // Nobody climbs stairs in a meadow: out here the ways in and out are gaps in the edge of the clearing, with a trodden path. Only the last one is a door, into the dungeon.
  const gates = {}, road = new Set();
  if (wild) {
    const on = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && tiles[y * W + x] === 1, door = (floor - 1) % FLOORS_PER_ACT === WILD_FLOORS - 1;
    const gate = (r, need) => { let best = null; const mx = Math.floor(r.cx), my = Math.floor(r.cy);
      for (const [dx, dy] of [[-1, 0], [0, -1]]) for (let o = -3; o <= 3; o++) { let x = mx + (dy ? o : 0), y = my + (dx ? o : 0); const two = (k) => [on(x + dx * k, y + dy * k), on(x + dx * k + (dy ? -1 : 0), y + dy * k + (dx ? -1 : 0))]; if (two(0).includes(false) || two(1).includes(false) && two(-3).includes(false)) continue; let n = 0; while (n < 14 && !two(1).includes(false)) { x += dx; y += dy; n++; }
        let deep = 0; while (deep < 5 && x + dx * (deep + 1) > 0 && y + dy * (deep + 1) > 0 && !two(deep + 1).includes(true)) deep++; if (deep < need || two(-3).includes(false) || two(-2).includes(false) || two(-1).includes(false)) continue; const cost = Math.abs(o) * 1.5 + n - Math.min(deep, 4) * 2; if (!best || cost < best.cost) best = { cost, x, y, dx, dy, deep }; }
      return best; };
    const lay = (g, len) => { const w2 = g.dx ? -W : -1; for (let k = -len; k <= 0; k++) for (const s of [0, w2]) { const i = (g.y + g.dy * k) * W + g.x + g.dx * k + s; if (tiles[i] === 1) road.add(i); } };
    const open = (g) => { const w2 = g.dx ? -W : -1; for (let k = 1; k <= Math.min(4, g.deep - 1); k++) for (const s of [0, w2]) { const i = (g.y + g.dy * k) * W + g.x + g.dx * k + s; tiles[i] = 2; road.add(i); } };
    const put = (g) => ({ x: g.dx ? g.x + 0.35 : g.x, y: g.dx ? g.y : g.y + 0.35, ax: g.dx ? 'y' : 'x' });
    const a = gate(startRoom, 2) || gate(startRoom, 1), b = gate(exitRoom, 2) || gate(exitRoom, 1);
    if (a) { lay(a, 8); open(a); gates.up = put(a); gates.from = [a.x - a.dx * 3, a.y - a.dy * 3]; }
    if (b) { lay(b, 8); if (!door) open(b); }
    gates.exit = { ...(b ? put(b) : { x: Math.floor(exitRoom.cx) + 0.5, y: Math.floor(exitRoom.cy) + 0.5, ax: 'y' }), door };
  }

  // populate
  const act = ACTS[actOfFloor(floor)];
  const fInAct = (floor - 1) % FLOORS_PER_ACT;
  // each floor of an act brings one more kind of creature
  const roster = floor <= CAMPAIGN_FLOORS ? act.mobs.slice(0, 3 + fInAct) : act.mobs;
  const spawns = [], props = [];
  const used = new Set();
  const spot = (r, margin = 1) => {
    for (let i = 0; i < 30; i++) {
      const x = ri(r.x + margin, r.x + r.w - 1 - margin), y = ri(r.y + margin, r.y + r.h - 1 - margin);
      const k = y * W + x;
      if (!used.has(k) && tiles[k] === 1) { used.add(k); return { x: x + 0.5, y: y + 0.5 }; }
    }
    // crowded room: take any free tile in it, then any free tile elsewhere, but never one that is taken
    for (const q of [r, ...rooms.filter((o) => o !== r && !o.start && !o.exit), ...rooms]) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const k = y * W + x; if (!used.has(k) && tiles[k] === 1) { used.add(k); return { x: x + 0.5, y: y + 0.5 }; } }
    return { x: r.cx, y: r.cy };
  };
  // Nothing happens around the ways out: no creatures, no chests, nobody to talk to. The way back up lies a few steps from where you arrive.
  const [sx0, sy0] = gates.from || [Math.floor(startRoom.cx), Math.floor(startRoom.cy)], open9 = (x, y) => { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tiles[(y + dy) * W + x + dx] === 1) n++; return n; };
  let up = null, ub = -1; const fromStart = bfs(sx0, sy0);
  for (let y = sy0 - 3; y <= sy0 + 3; y++) for (let x = sx0 - 3; x <= sx0 + 3; x++) { const d = Math.hypot(x - sx0, y - sy0), way = x > 0 && y > 0 && x < W - 1 && y < H - 1 ? fromStart[y * W + x] : -1; if (d < 2 || way < 0 || way > 7) continue; const v = open9(x, y) - (x + y - sx0 - sy0) * 0.4 - Math.abs(d - 2.4); if (v > ub || !up) { ub = v; up = { x: x + 0.5, y: y + 0.5 }; } }
  if (gates.up) up = gates.up; else if (wild && up) up.ax = 'y'; const way = gates.exit || { x: Math.floor(exitRoom.cx) + 0.5, y: Math.floor(exitRoom.cy) + 0.5 };
  const quiet = (cx, cy, R) => { for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, cx + R); x++) if (Math.hypot(x - cx, y - cy) <= R) used.add(y * W + x); };
  quiet(sx0, sy0, QUIET); if (!boss) quiet(Math.floor(way.x), Math.floor(way.y), QUIET); for (const i of road) used.add(i);
  let normal = rooms.filter((r) => !r.start && !r.arena && (boss || !r.exit)); if (normal.length < 3) normal = rooms.filter((r) => !r.start && !r.arena);
  for (const r of normal) {
    const n = Math.round((r.w * r.h) / 9) + ri(1, 3) + Math.min(3, Math.floor(tierOf(floor) / 5));
    const main = roster[ri(0, roster.length - 1)];
    for (let i = 0; i < n; i++) {
      const type = rnd() < 0.6 ? main : roster[ri(0, roster.length - 1)];
      spawns.push({ ...spot(r), type });
    }
    if (floor > 1 && rnd() < 0.3) spawns.push({ ...spot(r), type: main, elite: true });
    if (rnd() < 0.4) props.push({ ...spot(r), kind: 'chest' });
    const pots = ri(1, 3);
    for (let i = 0; i < pots; i++) spawns.push({ ...spot(r, 0), type: 'pot' });
  }
  // the middle floor of every act is held by a champion
  if (!boss && (fInAct === 4 || fInAct === 6) && normal.length) { const big = normal.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a)); spawns.push({ ...spot(big), type: roster[roster.length - 1], elite: true, champ: true }); }
  if (normal.length) {
    const pr = normal[ri(0, normal.length - 1)];
    props.push({ ...spot(pr), kind: 'page' });
    if (rnd() < 0.6) props.push({ ...spot(normal[ri(0, normal.length - 1)]), kind: 'shrine' });
    if (floor <= CAMPAIGN_FLOORS) {
      // somebody who went missing is held here, and the things that took them stay close
      if (fInAct === 1 || fInAct === 5) { const cr = normal[ri(0, normal.length - 1)]; props.push({ ...spot(cr), kind: 'cage', slot: fInAct === 1 ? 0 : 1 }); spawns.push({ ...spot(cr), type: roster[0], elite: true }); for (let i = 0; i < 3; i++) spawns.push({ ...spot(cr), type: roster[ri(0, roster.length - 1)] }); }
      if (!wild && !boss) props.push({ ...spot(normal[ri(0, normal.length - 1)]), kind: 'relic' });
      if (fInAct === 0) props.push({ ...spot(normal[ri(0, normal.length - 1)], 2), kind: 'wagon' });
    }
    if (wild) {
      for (let i = 0; i < 5; i++) props.push({ ...spot(normal[ri(0, normal.length - 1)]), kind: 'herb' });
      props.push({ ...spot(normal[ri(0, normal.length - 1)], 2), kind: 'pond' });
      if (fInAct === 1 && floor <= CAMPAIGN_FLOORS) props.push({ ...spot(normal[ri(0, normal.length - 1)], 2), kind: 'camp' });
    }
  }
  const out = {
    w: W, h: H, tiles, rooms, floor, boss: null, exit: null, up, spawns, props,
    start: { x: sx0 + 0.5, y: sy0 + 0.5 },
  };
  if (wild) { const taken = new Set(props.map((p) => Math.floor(p.y) * W + Math.floor(p.x))); if (up) taken.add(Math.floor(up.y) * W + Math.floor(up.x)); out.small = new Map(small.filter((i) => !taken.has(i)).map((i) => [i, { k: 0 }])); out.big = new Set(big); }
  if (road.size) { out.road = road; for (const i of road) out.small.delete(i); }
  if (wild) { out.wild = true; out.nature = WILDS[actOfFloor(floor)].nature; out.sky = WILDS[actOfFloor(floor)].sky; }
  if (boss) out.boss = { x: exitRoom.cx, y: exitRoom.cy, type: act.boss, room: exitRoom };
  else out.exit = way;
  return out;
}

const TOWN1 = [
  '########################',
  '#......................#',
  '#.T....T.............T.#',
  '#...HH....HH.....HH....#',
  '#...HH....HH.....HH....#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#.T.........L..........#',
  '#.....B..........S.....#',
  '#......................#',
  '#......................#',
  '#..HH..............HH..#',
  '#..HH..............HH..#',
  '#...........W..........#',
  '#....................C.#',
  '#......T........T......#',
  '#.T..................T.#',
  '#......................#',
  '########################',
];
const TOWN2 = [
  '########################',
  '#..R................R..#',
  '#....HH....HH....HH....#',
  '#....HH....HH....HH....#',
  '#......................#',
  '#.K..................K.#',
  '#......................#',
  '#..HH......W.......S...#',
  '#..HH..................#',
  '#......................#',
  '#.........B............#',
  '#......................#',
  '#.K......HH..........K.#',
  '#........HH............#',
  '#......................#',
  '#..R.............C.....#',
  '#......................#',
  '#.R.................R..#',
  '#......................#',
  '########################',
];
/** Opens the fence for every way out of this village and lays a trodden path from there to the middle. */
function openWays(map, acts) {
  const { w, h, tiles } = map; map.road = new Set();
  WAYS.forEach((g, act) => {
    if (g.town !== map.which) return;
    const locked = acts < act, cx = Math.floor(g.x), cy = Math.floor(g.y);
    const gap = g.ax === 'y' ? [cy * w + cx, (cy - 1) * w + cx] : [cy * w + cx, cy * w + cx - 1];
    for (const i of gap) { tiles[i] = locked ? 2 : 1; map.road.add(i); }
    map.props.push({ kind: 'way', way: act, ax: g.ax, x: g.x, y: g.y, locked, goal: acts === act });
    // shortest walk to the middle, turning as rarely as possible
    const inward = g.ax === 'y' ? (g.x < w / 2 ? 1 : -1) : w, goal = Math.floor(map.start.y) * w + Math.floor(map.start.x), from = gap[0] + inward;
    const D = new Int32Array(w * h).fill(-1), q = [goal]; D[goal] = 0;
    for (let k = 0; k < q.length; k++) for (const s of [1, -1, w, -w]) { const n = q[k] + s; if (tiles[n] === 1 && D[n] < 0) { D[n] = D[q[k]] + 1; q.push(n); } }
    let c = from, dir = inward;
    while (D[c] > 0) { map.road.add(c); if (D[c + dir] !== D[c] - 1) dir = [1, -1, w, -w].find((s) => D[c + s] === D[c] - 1); c += dir; }
  });
  return map;
}
/** The training yard: a round meadow with straw men, and a way back. */
export function yardMap() {
  const W = 23, H = 23, tiles = new Uint8Array(W * H), c = 11.5, props = [{ kind: 'portal', x: 11.5, y: 18.5 }], spawns = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - c, y + 0.5 - c) < 8.6 + Math.sin(x * 2.1 + y * 1.3) * 0.5) tiles[y * W + x] = 1;
  for (const [x, y] of [[8.5, 8.5], [11.5, 7], [14.5, 8.5]]) spawns.push({ type: 'dummy', x, y });
  for (const [x, y] of [[5.5, 11.5], [6.3, 12.7], [5.2, 13.6], [17.5, 11.5], [16.7, 12.7], [17.8, 13.6]]) spawns.push({ type: 'strawrat', x, y });
  return { w: W, h: H, tiles, rooms: [], floor: 1, wild: true, nature: 'tree', yard: true, spawns, props, start: { x: 11.5, y: 14.5 }, exit: null, boss: null };
}
export function townMap(which = 0, acts = 5) {
  const people = HOMES.map(([x, y], i) => ({ kind: 'npc', id: 'v' + i, x, y, saved: i })).filter((p) => homeTown(p.saved) === which);
  const TOWN = which ? TOWN2 : TOWN1;
  const H = TOWN.length, W = TOWN[0].length;
  const tiles = new Uint8Array(W * H);
  const props = [];
  let hi = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = TOWN[y][x];
    tiles[y * W + x] = c === '#' ? 0 : c === '.' ? 1 : 2;
    if (c === 'T') props.push({ kind: 'tree', x: x + 0.5, y: y + 0.5 });
    if (c === 'L') props.push({ kind: 'lantern', x: x + 0.5, y: y + 0.5 });
    if (c === 'W') props.push({ kind: 'well', x: x + 0.5, y: y + 0.5 });
    if (c === 'S') props.push({ kind: 'stall', x: x + 0.5, y: y + 0.5 });
    if (c === 'B') props.push({ kind: 'board', x: x + 0.5, y: y + 0.5 });
    if (c === 'C') props.push({ kind: 'cart', x: x + 0.5, y: y + 0.5 });
    if (c === 'R') props.push({ kind: 'rock', x: x + 0.5, y: y + 0.5 });
    if (c === 'K') props.push({ kind: 'brazier', x: x + 0.5, y: y + 0.5 });
    if (c === 'H' && TOWN[y - 1][x] !== 'H' && TOWN[y][x - 1] !== 'H') props.push({ kind: 'house', x: x + 1, y: y + 1, v: hi++ });
  }
  props.push(which ? { kind: 'dummy', x: 14.5, y: 12.5 } : { kind: 'dummy', x: 17.5, y: 13.5 });
  if (which) {
    props.push({ kind: 'npc', id: 'mara', x: 19.5, y: 8.6 }, { kind: 'npc', id: 'wirt', x: 10.5, y: 14.6 }, { kind: 'npc', id: 'brakka', x: 6.5, y: 10.5 });
    props.push(...people);
    return openWays({ w: W, h: H, tiles, rooms: [], floor: 0, town: true, which, spawns: [], props, start: { x: 12.5, y: 9.5 }, exit: null, boss: null }, acts);
  }
  props.push(...people);
  props.push({ kind: 'pond', x: 20.5, y: 6.5 }); tiles[6 * W + 20] = 2;
  props.push({ kind: 'npc', id: 'brakka', x: 5.5, y: 15.5 });
  props.push({ kind: 'npc', id: 'oma', x: 10.5, y: 9.5 });
  props.push({ kind: 'npc', id: 'krims', x: 16.5, y: 10.6 });
  props.push({ kind: 'npc', id: 'ratqueen', x: 7.5, y: 8.5, act: 0 });
  props.push({ kind: 'npc', id: 'knollo', x: 8.5, y: 13.5, act: 1 });
  props.push({ kind: 'npc', id: 'crab', x: 15.5, y: 14.5, act: 2 });
  props.push({ kind: 'npc', id: 'kleckso', x: 15.5, y: 6.5, act: 3 });
  props.push({ kind: 'npc', id: 'king', x: 12.5, y: 5.5, act: 4 });
  return openWays({ w: W, h: H, tiles, rooms: [], floor: 0, town: true, which: 0, spawns: [], props, start: { x: 12.5, y: 11.5 }, exit: null, boss: null }, acts);
}
