// Glimmerdeep – optional backup of the saved games in the player's own Google Drive.
// The game asks for one permission only (drive.appdata): a hidden folder that belongs to this game. It cannot see any other file.
// Nothing is loaded from Google before the player opens the backup page or has switched the backup on.
import { merge, choose } from './merge.js';

// public by design: Google only accepts it from the game's own web address
export const CLIENT_ID = '196182038823-gv02bttt1nke5rm2jc68ptoh7h6sjkrg.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata', KEY = 'funkeltief-cloud', FILE = 'funkeltief-save.json'; // the game's old name, kept so existing backups are found
const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3';
const EVERY = 60e3; // at most one upload a minute while playing

let H = null, st = {}, tok = null, script = null, timer = 0, lastUp = 0, busy = null, pend = null;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage may be unavailable */ } };
const tell = () => H && H.changed();

export const cloud = {
  get ready() { return !!(CLIENT_ID || (window.FT && window.FT.clientId)); },
  get on() { return !!st.on && this.ready; },
  get live() { return !!tok && tok.until > Date.now(); },
  get busy() { return !!busy; },
  get who() { return st.name || st.email || ''; },
  get saved() { return st.saved || 0; },
  /** 'newer' = another device has saved in the meantime, 'login' = Google wants to be asked again, 'error' = no connection */
  problem: '',
  synced: false, // this visit has compared both copies
  get questions() { return pend ? pend.m.ask : []; },

  /** hooks: {read() -> {heroes, gone}, write({heroes, gone}), playing(), changed()} */
  init(hooks) { H = hooks; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { st = {}; } if (this.on) this.prepare(); },
  /** Fetches Google's login script early, so the login window opens right on the click. */
  prepare() {
    if (!this.ready) return Promise.reject(new Error('off'));
    if (!script) script = new Promise((ok, no) => {
      if (window.google && window.google.accounts) return ok();
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok(); s.onerror = () => { script = null; no(new Error('net')); }; document.head.append(s);
    });
    script.catch(() => {}); return script;
  },
  /** Compares both copies. Call it from a click: Google may want to open its window. True = done, false = the player has to choose. */
  sync() { return run(async () => {
    await login();
    const f = await find(), remote = f ? await call(`${API}/files/${f.id}?alt=media`) : { heroes: [], gone: {} };
    if (!remote || !Array.isArray(remote.heroes)) throw new Error('format');
    const m = merge(H.read(), remote, st.base);
    pend = { m, f, same: f && !m.ask.length && JSON.stringify([m.heroes, m.gone]) === JSON.stringify([remote.heroes, remote.gone]) };
    if (m.ask.length) return false;
    return finish();
  }); },
  answer(takeRemote) { if (!pend || !pend.m.ask.length) return Promise.resolve(true); choose(pend.m, pend.m.ask[0], takeRemote); if (pend.m.ask.length) { tell(); return Promise.resolve(false); } return run(finish); },
  /** The game has saved on this device: carry it over soon. */
  touch() { if (this.on && this.synced && !timer) timer = setTimeout(() => { timer = 0; this.push().catch(() => {}); }, Math.max(1500, lastUp + EVERY - Date.now())); },
  /** From the menu of a running game: log in again and carry on uploading, as long as no other device was faster. */
  renew() { return run(async () => { await login(); const f = await find(); if (!this.synced) { if (f && f.md5Checksum !== st.md5) { problem('newer'); return false; } this.synced = true; } if (f && f.md5Checksum !== st.md5) { problem('newer'); return false; } await upload(H.read(), f); return true; }); },
  /** Uploads without asking anybody, or leaves it for later. */
  push() {
    if (!this.on || !this.synced || pend) return Promise.resolve(false);
    if (!this.live) { problem('login'); return Promise.resolve(false); }
    return run(async () => {
      const f = await find();
      if (f && f.md5Checksum !== st.md5) { problem('newer'); return false; } // never write over what another device has saved
      await upload(H.read(), f); return true;
    });
  },
  /** Forgets the login on this device. The copy in Drive stays. */
  off() { clearTimeout(timer); timer = 0; tok = null; pend = null; st = { base: st.base }; this.synced = false; this.problem = ''; keep(); tell(); }, // the last common state stays, so logging in again asks nothing it need not ask
  /** Deletes the copy in Drive and forgets the login. */
  erase() { return run(async () => { await login(); for (const f of await list()) await call(`${API}/files/${f.id}`, { method: 'DELETE' }); this.off(); return true; }); },
};

function problem(p) { if (cloud.problem !== p) { cloud.problem = p; tell(); if (p && H.warn) H.warn(p); } }
/** One thing at a time; errors become a state the menu can show. */
function run(fn) {
  const job = (busy || Promise.resolve()).catch(() => {}).then(fn);
  const mine = job.finally(() => { if (busy === mine) busy = null; tell(); }); busy = mine; tell();
  return mine.catch((e) => { if (e.message === 'login' || e.message === 'popup') { tok = null; problem(e.message); } else problem('error'); throw e; });
}
async function finish() {
  const { m, f, same } = pend; pend = null;
  if (H.playing()) { problem('newer'); return false; } // a running game is never swapped out from under the player
  H.write({ heroes: m.heroes, gone: m.gone });
  if (same) { note(m, f); } else await upload(m, f);
  st.on = true; cloud.synced = true; keep(); return true;
}
function note(d, f) { st.base = {}; for (const h of d.heroes) if (h) st.base[h.id] = h.last || 0; st.md5 = f.md5Checksum; st.saved = Date.now(); keep(); problem(''); }
async function upload(d, f) {
  const data = { v: 1, heroes: d.heroes, gone: d.gone }; lastUp = Date.now();
  note(data, await write(data, f, tok));
}
// ------------------------------------------------------------------ Google itself; `t` is the login the call is made with
async function write(data, f, t) {
  const body = JSON.stringify(data);
  if (f) return call(`${UP}/files/${f.id}?uploadType=media&fields=id,md5Checksum`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }, t);
  const b = 'funkeltief' + Math.random().toString(36).slice(2);
  return call(`${UP}/files?uploadType=multipart&fields=id,md5Checksum`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--` }, t);
}
const list = async (t = tok) => (await call(`${API}/files?spaces=appDataFolder&orderBy=createdTime&fields=files(id,md5Checksum)&q=${encodeURIComponent(`name='${FILE}'`)}`, {}, t)).files || [];
const find = async (t = tok) => (await list(t))[0] || null;
const about = async (t = tok) => (await call(`${API}/about?fields=user(displayName,emailAddress,permissionId)`, {}, t)).user;
async function call(url, o = {}, t = tok) {
  const r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + t.token }, signal: AbortSignal.timeout(12000) });
  if (r.status === 401) throw new Error('login');
  if (!r.ok) throw new Error('http ' + r.status);
  return r.status === 204 ? null : r.json();
}
/** Opens Google's window. Browsers only allow that right after a click or a key, not after a controller button. */
async function ask(opt) {
  await cloud.prepare();
  const oa = window.google.accounts.oauth2;
  return new Promise((ok, no) => {
    oa.initTokenClient({
      client_id: CLIENT_ID || window.FT.clientId, scope: SCOPE, prompt: '', ...opt,
      callback: (r) => (r.access_token && oa.hasGrantedAllScopes(r, SCOPE) ? ok({ token: r.access_token, until: Date.now() + (Number(r.expires_in) - 60) * 1000 }) : no(new Error('login'))),
      error_callback: (e) => no(new Error(e && e.type === 'popup_failed_to_open' ? 'popup' : 'login')),
    }).requestAccessToken();
  });
}
async function login() {
  if (cloud.live) return;
  tok = await ask(st.email ? { hint: st.email } : {});
  if (!st.email) try { const u = await about(); st.name = u.displayName; st.email = u.emailAddress; } catch { /* only used for display and to skip the account picker */ }
}

// ------------------------------------------------------------------ the second player's own account
// A guest brings one hero from their own Drive and takes it home again. Until the way home has worked, a copy waits on this device.
const WAIT = 'funkeltief-guest';
const waiting = () => { try { return JSON.parse(localStorage.getItem(WAIT)) || {}; } catch { return {}; } };
const setWaiting = (w) => { try { if (Object.keys(w).length) localStorage.setItem(WAIT, JSON.stringify(w)); else localStorage.removeItem(WAIT); } catch { /* storage may be unavailable */ } };
let g = null; // {t, u, f, data, id, slot, base, rec, timer, last, job, stop}

export const guest = {
  problem: '', busy: false, saved: 0,
  get in() { return !!g; },
  get who() { return g ? g.u.displayName || g.u.emailAddress || '' : ''; },
  /** Lets the second player choose their account. Call it from a click. */
  async login() {
    if (this.busy) return false;
    this.busy = true; this.problem = ''; tell();
    try {
      const t = await ask({ prompt: 'select_account' }), u = await about(t);
      if (cloud.on && u.emailAddress === st.email) { this.problem = 'same'; return false; } // both would write into the same file
      const f = await find(t), data = f ? await call(`${API}/files/${f.id}?alt=media`, {}, t) : { v: 1, heroes: [], gone: {} };
      if (!data || !Array.isArray(data.heroes)) throw new Error('format');
      g = { t, u, f, data }; return true;
    } catch (e) { this.problem = e.message === 'login' ? 'closed' : e.message === 'popup' ? 'popup' : 'error'; return false; } finally { this.busy = false; tell(); }
  },
  /** The heroes to choose from: {h, here}. `here` marks a version that never reached the Drive and clashes with the one there. */
  heroes() {
    if (!g) return [];
    const w = waiting(), out = [], gone = g.data.gone || {};
    for (const h of g.data.heroes) if (h) { const p = w[h.id]; if (p && p.pid === g.u.permissionId && p.hero.last !== h.last) { if (p.base === (h.last || 0)) out.push({ h: p.hero }); else out.push({ h }, { h: p.hero, here: true }); } else out.push({ h }); }
    for (const id in w) if (w[id].pid === g.u.permissionId && !g.data.heroes.some((h) => h && h.id === id) && !(gone[id] >= w[id].hero.last)) out.push({ h: w[id].hero, here: true });
    return out;
  },
  /** From now on this hero is the one that gets saved. */
  take(h) { const old = g.data.heroes.find((x) => x && x.id === h.id); Object.assign(g, { id: h.id, base: old ? old.last || 0 : null, rec: null, stop: false }); this.problem = ''; },
  /** The game has saved: keep a copy here and carry it over soon. */
  put(rec) {
    if (!g || g.id !== rec.id) return;
    g.rec = rec; const w = waiting(); w[rec.id] = { pid: g.u.permissionId, base: g.base, hero: rec }; setWaiting(w);
    const me = g; if (!me.timer) me.timer = setTimeout(() => { me.timer = 0; send(me); }, Math.max(1500, (me.last || 0) + EVERY - Date.now()));
  },
  push() { return g && g.rec ? send(g) : Promise.resolve(false); },
  /** From the menu: ask Google again if needed, then save right away. */
  async renew() {
    const me = g; if (!me) return false;
    try { if (me.t.until <= Date.now() || this.problem === 'login') me.t = await ask({ hint: me.u.emailAddress }); } catch (e) { gproblem(me, e.message === 'popup' ? 'popup' : 'login'); return false; }
    return send(me);
  },
  /** The guest leaves: one last upload, then the login is forgotten. Resolves to '' if everything arrived, otherwise to the reason. */
  end() { const me = g; g = null; this.problem = ''; if (!me) return Promise.resolve(''); clearTimeout(me.timer); return me.rec ? send(me).then((ok) => (ok ? '' : me.stop ? 'newer' : 'wait')) : Promise.resolve(''); },
};
function gproblem(me, p) { if (g !== me || guest.problem === p) return; guest.problem = p; tell(); if (p && H.warn) H.warn(p, true); }
function send(me) { const job = (me.job || Promise.resolve()).then(() => carry(me)).catch((e) => { gproblem(me, e.message === 'login' ? 'login' : 'error'); return false; }); me.job = job; return job; }
async function carry(me) {
  const rec = me.rec; if (me.stop) return false; if (me.base === rec.last) return true;
  if (me.t.until <= Date.now()) throw new Error('login');
  me.last = Date.now();
  const f = await find(me.t); let d = me.data;
  if (f && (!me.f || f.md5Checksum !== me.f.md5Checksum)) d = await call(`${API}/files/${f.id}?alt=media`, {}, me.t); else if (!f) d = { v: 1, heroes: [], gone: d.gone || {} };
  let i = d.heroes.findIndex((h) => h && h.id === me.id); const cur = d.heroes[i];
  if (i < 0) i = d.heroes.findIndex((h) => !h); if (i < 0) i = d.heroes.length;
  // played on or deleted somewhere else in the meantime: leave the Drive alone, the copy here waits for a decision
  if (cur ? (cur.last || 0) !== me.base : me.base != null) { me.stop = true; gproblem(me, 'newer'); return false; }
  const data = { ...d, heroes: [...d.heroes] }; data.heroes[i] = rec;
  me.f = await write(data, f, me.t); me.data = data; me.base = rec.last;
  const w = waiting(); if (w[rec.id]) { if (w[rec.id].hero.last === rec.last) delete w[rec.id]; else w[rec.id].base = rec.last; setWaiting(w); }
  if (g === me) { guest.saved = Date.now(); if (guest.problem) guest.problem = ''; tell(); }
  return true;
}
