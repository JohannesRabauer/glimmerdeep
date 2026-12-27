// Glimmerdeep – HUD, menus, dialogs, title screen. Talks to the game through the api passed to initUI.
import { BAND, ENEMIES, deepOf, FLOORS_PER_ACT as FPA, MODES, CLASSES, CLASS_ORDER, HERO_NAMES, ACTS, RARITY, SLOTS, AFFIX, MAX_RANK, CAMPAIGN_FLOORS, floorOfPage, WAYS, zoneName, itemPower, itemPrice, potionPrice, bagPrice, temperPrice, orderPrice, xpNeed } from './data.js';
import * as STORY from './story.js';
import { tr, L, getLang } from './i18n.js';
import { drawMugshot, drawPortrait, drawCreature, wardenGear, itemIcon } from './sprites.js';
import { PASSIVES, PASSIVE_MAX, SKILLS, skillOf, runeOn } from './tree.js';
import { RUNES, SLOT_LEVEL, runeLevel } from './skills.js';
import { BOX, LAMPS, ROOTS, shy, treeArt } from './bough.js';
import { sfx, unlockAudio } from './audio.js';
import { FOLLOWERS, MAX_COMPANY } from './quests.js';
import { mini } from './mini.js';
import { BUILDS } from './tales.js';
import { paintScene } from './scenes.js';
import { REEL, stay } from './films.js';
import { BTN, BTN_NAME } from './pads.js';
import { cloud, guest } from './cloud.js';
import { cleanName, NAME_MAX } from './sync.js';
import { nameOf, rankOf } from './grudge.js';
import { SLIPS } from './slips.js';
import { legendOf } from './relics.js';
import { readCode, showCode } from './net.js';
import { sign, hasGlyph, carveAll } from './glyphs.js';

let A;
const pic = (it, c = 'pic') => `<img class="${c}" src="${itemIcon(it)}" alt="">`, slotPic = (s, cls) => pic({ slot: s, base: 0, rar: 0, cls }, 'pic inl');
const $ = (id) => document.getElementById(id);
/** Things ticked for selling (null while the backpack is open the normal way), and whether we are asking "really?". */
let bulk = null, bulkAsk = false;
let panel = null, dlg = null, st = null, sleeping = null, sel = null, bookTab = 'pages', shopGot = null, pickCls = null, pickName = '', typedName = false, renaming = -1, shown = [], titleView = 'main', sureDel = -1, sceneT = 0, typed = 0;
let who = false, joinCls = null, joinDev = null, joinOwn = false, joinHero = null; // whose bag is open, and what the second player has chosen
/** Two players: which of them opened what is on the screen (true = the second). Only their device runs it; null = everybody may, as with story scenes. */
let opener = null, hand = null;
let skSlot = 0, skSel = null, skFresh = 99, skPas = null, skLook = null; // skill tree: the slot and the skill in hand, the level it was last looked at, a trait instead of a skill, a rune that is only being read about
/** Playing online: what has been typed in on the way to somebody's room, why it did not work, and scenes that wait for the one before them. */
let nCode = '', nHero = null, nWhy = '', nBusy = false, queue = [], stale = false, held = false;
let shownT = 0, cues = [], reeling = false, lastA = 0; // the film that is running
let claimed = null, toastT = 0, frameN = 0, animT = 0;
const cache = new Map();
function set(el, key, val) { const k = el.id + key; if (cache.get(k) === val) return; cache.set(k, val); if (key === 'text') el.textContent = val; else if (key === 'html') el.innerHTML = val; else if (key === 'hidden') el.hidden = val; else el.style[key] = val; }
const pct = (v) => Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%';

export const ui = {
  dirty: true,
  blocking: () => !!(panel || dlg || st || sleeping || mini.active()),
  toast(msg, id) { const t = $('toast'); t.textContent = msg; if (id) t.insertAdjacentHTML('afterbegin', sign(id) + ' '); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); },
  banner(title, sub) { const b = $('banner'); b.children[0].textContent = title; b.children[1].textContent = sub || ''; b.classList.remove('run'); void b.offsetWidth; b.classList.add('run'); },
  loot(item, nr) {
    const P = A.getP(), better = isBetter(item, P);
    const d = document.createElement('div'); d.style.color = RARITY[item.rar].color; d.innerHTML = pic(item, 'pic inl'); d.append((better ? ' ⬆ ' : ' ') + A.nameOf(item) + (nr ? ' · ' + tr('p' + nr) : ''));
    const log = $(nr === 2 ? 'lootlog2' : 'lootlog'); log.appendChild(d); while (log.children.length > 6) log.firstChild.remove(); setTimeout(() => d.remove(), 4000); if (item.rar === 3) ui.toast('✦ ' + tr('leg_found', { s: A.nameOf(item) }));
  },
  /** Whose hand is on the thing that opens a dialogue or a mini-game right now (null: nobody's in particular). */
  hand(second) { hand = second; },
  own(second) { opener = second; },
  allows: (second) => !A.getMate() || opener == null || opener === second || !A.hasDevice(opener),
  busy() { ui.toast('✋ ' + tr('menu_busy', { p: tr(opener ? 'p2' : 'p1') })); sfx('no'); },
  dialog(lines, cb) { if (A.net.on && (dlg || st)) return void queue.push(() => ui.dialog(lines, cb)); dlg = { lines, i: 0, cb, hand, by: A.isMate() }; opener = hand; $('dialog').hidden = false; showLine(); },
  story(pages, cb, own) { if (A.net.on && (dlg || st)) return void queue.push(Object.assign(() => ui.story(pages, cb), { film: !cb && pages[0].film })); opener = null; st = { pages, i: 0, cb, own }; $('story').hidden = false; showStory(); reel(); },
  /** A film covers the whole screen, so nobody has to draw the world behind it. */
  film: () => !!(st && st.pages[st.i].film),
  /** Ends the film that is running: online, everybody comes back to the world together. */
  cut() { if (st && st.pages[st.i].film && !st.own) endStory(); else queue = queue.filter((q) => !q.film); },
  /** Everything new comes up out of the dark. */
  fade() { const f = $('fade'); f.classList.remove('run'); void f.offsetWidth; f.classList.add('run'); },
  asleep(cb, falls = 0, by = null) { // whoever falls for the third time on one floor is offered an easier level
    const easy = falls >= 2 && A.diffNow() > 0 ? MODES[A.diffNow() - 1] : null; opener = null; sleeping = cb; $('sleep').hidden = false; $('sleep').innerHTML = `<div class="card small center"><div class="big">💀</div><h2>${tr('asleep')}</h2><p class="quip">${by ? tr(by.n > 1 ? 'nem_again' : 'nem_new', { s: `<b>${L(nameOf(by))}</b>`, m: L(ENEMIES[by.t].name), r: L(rankOf(by)), n: by.n }) : tr('dq' + Math.floor(Math.random() * 8))}</p><p>${tr('asleep_sub')}</p><button class="btn go" data-act="wake">${tr('wake')}</button>${easy ? `<p><button class="btn small" data-act="easier">${tr('easier', { s: easy.icon + ' ' + L(easy.name) })}</button></p><p class="quip">${tr('easier_d')}</p>` : ''}</div>`; },
  /** Somebody else has got everybody up. */
  awake() { sleeping = null; $('sleep').hidden = true; },
  /** What a guest has bought has arrived. */
  got(it) { shopGot = it; stale = true; },
  /** The host has sent something new about this hero, or about the room. Open menus are drawn again as soon as no button is held down. */
  refresh() { ui.dirty = true; if (panel) stale = true; },
  netChanged() { document.body.classList.toggle('net', A.net.on); if (panel === 'room' || panel === 'menu') stale = true; },
  /** A guest stands in the host's world, or on a new floor of it. */
  arrive(first) { if (first) { queue = []; $('title').hidden = true; $('hud').hidden = false; cache.clear(); ui.netChanged(); } if (first || !['bag', 'skills', 'book', 'menu', 'room'].includes(panel)) { panel = null; $('modal').hidden = true; } ui.dirty = true; },
  page(idx) { sel = idx; ui.open('page'); },
  open(name, second, dev) { if (name === 'skills') A.learn('points'); opener = who = second ?? A.isMate(); if (name === 'join') { joinHero = null; joinDev = dev ?? null; joinCls = A.getP().mateCls || null; } panel = name; shopGot = null; claimed = null; if (name === 'bag') sel = null; if (name === 'skills') A.as(who, () => { const h = A.getP(); skSlot = 0; skPas = skLook = null; skSel = h.load[0]; skFresh = h.skSeen; h.skSeen = Math.max(h.skSeen, h.level); A.seen(); ui.dirty = true; }); bulk = null; bulkAsk = false; $('modal').hidden = false; render(); sfx('ui'); },
  close() { panel = null; $('modal').hidden = true; ui.dirty = true; },
  escape() { if (ui.blocking() && !ui.allows(A.kbSecond())) return ui.busy(); if (mini.active()) return mini.cancel(); if (st && st.pages[st.i].film) return endStory(); if (dlg || st || sleeping) return; if (panel) ui.close(); else ui.open('menu', A.kbSecond()); },
  advance() { if (!ui.allows(A.kbSecond())) return ui.busy(); if (mini.active()) mini.tap(); else if (dlg) nextLine(); else if (st) nextStory(); else if (sleeping) wake(); },
  /** The keyboard in menus: arrows (or WASD, Tab) move the light, Enter, Space or E press it, and I, K, L close what they opened. */
  key(e) {
    const c = e.code, lay = layer(); if (!lay || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.tagName === 'INPUT') { if (c === 'Enter' || c === 'NumpadEnter') { e.target.blur(); if (e.target.dataset.in === 'code') joinRoom(); else if (e.target.dataset.in === 'rename') titleAct('named'); } return; } // somebody is typing
    const dir = MENU_DIR[c], ok = c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'KeyE', title = lay === $('title'), page = lay === $('modal') && MENU_PAGE[c];
    if (!dir && !ok && !page && c !== 'Tab') return;
    if (title) { const f = document.activeElement; if (c === 'Tab' || (ok && f && f !== document.body && title && lay.contains(f) && f.matches(':focus-visible') && !document.body.classList.contains('keys'))) return; } // Tab works there as on any web page
    e.preventDefault(); if (!title && !ui.allows(A.kbSecond())) return ui.busy();
    if (mini.active() || dlg || st || sleeping) { if (ok) ui.advance(); return; }
    if (page) { if (panel === page) ui.close(); else if (['bag', 'skills', 'book'].includes(panel)) ui.open(page, A.kbSecond()); return; }
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    const lit = document.body.classList.contains('keys') && lay.querySelector('.padsel'); document.body.classList.add('keys');
    if (!lit) { remark(lay); return; } // the first press only shows where the light is
    if (c === 'Tab') { const l = choices(lay), i = l.indexOf(lit); mark(lay, l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length], true); return; }
    ui.pad({ dir, ay: 0, hit: (b) => ok && b === BTN.A }); const now = layer(); if (now && !now.querySelector('.padsel')) remark(now);
  },
  showTitle(why) { mini.close(); queue = []; document.body.classList.remove('net'); titleView = why || nCode ? 'online' : 'main'; nWhy = why || ''; nBusy = false; $('hud').hidden = true; $('title').hidden = false; panel = dlg = st = sleeping = null; $('modal').hidden = $('dialog').hidden = $('story').hidden = $('sleep').hidden = true; renderTitle(); },
  hud, minimap,
  cloudChanged() { if (!$('title').hidden && ['main', 'cloud'].includes(titleView)) renderTitle(); if (panel === 'menu' || panel === 'join') render(); $('bMenu').classList.toggle('warn', (cloud.on && !!cloud.problem) || (guest.in && !!guest.problem)); },
  padsChanged() { if (panel === 'join' || panel === 'menu') { joinDev = null; render(); } ui.dirty = true; },
  /** One frame of controller input while a menu, a dialog or the title screen is open. */
  pad(p) {
    const lay = layer(); if (!lay) return;
    if (mini.active()) { if (p.hit(BTN.A)) return mini.tap(); if (p.hit(BTN.B)) return mini.cancel(); if (p.hit(BTN.X)) { const h = lay.querySelector('[data-m=hold]'); if (h) h.click(); } return; }
    if (dlg) { if (p.hit(BTN.A)) nextLine(); return; }
    if (st) { if (p.hit(BTN.A)) nextStory(); else if (p.hit(BTN.START)) { sfx('ui'); endStory(); } return; }
    if (Math.abs(p.ay) > 0.2) { const box = lay === $('modal') ? $('modalBody') : lay; for (const el of [box, box.parentElement]) el.scrollTop += p.ay * 14; }
    let on = lay.querySelector('.padsel') || remark(lay);
    if (panel === 'bag' && lay === $('modal') && bagPad(p, on)) return;
    if (p.dir && on) { const to = neighbour(lay, on, p.dir); if (to) mark(lay, to, true); return; }
    if (p.hit(BTN.A) && on) { on.click(); const l2 = layer(); if (l2 === lay) remark(lay); return; }
    if ((p.hit(BTN.LB) || p.hit(BTN.RB)) && lay === $('modal')) { const tabs = [...lay.querySelectorAll('.tab')], i = tabs.findIndex((t) => t.classList.contains('on')); if (tabs.length) tabs[(i + (p.hit(BTN.RB) ? 1 : tabs.length - 1)) % tabs.length].click(); return; }
    if (p.hit(BTN.B) || ((p.hit(BTN.START) || p.hit(BTN.BACK)) && lay === $('modal'))) { if (lay === $('modal')) ui.close(); else if (lay === $('title')) { const b = lay.querySelector('[data-t=back]'); if (b) b.click(); } }
  },
};
// ------------------------------------------------------------------ menus by controller: one button is lit, the stick moves the light
const MENU_DIR = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }, MENU_PAGE = { KeyI: 'bag', KeyB: 'bag', KeyK: 'skills', KeyL: 'book' };
let padKey = null, padIdx = 0;
const layer = () => (mini.active() ? $('minigame') : sleeping ? $('sleep') : dlg ? $('dialog') : st ? $('story') : panel ? $('modal') : !$('title').hidden ? $('title') : null);
const choices = (lay) => [...lay.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null || (b.id === 'modalClose' && !b.disabled));
const keyOf = (b) => b.dataset.act || b.dataset.t || b.id;
function mark(lay, b, snd) { lay.querySelectorAll('.padsel').forEach((x) => x.classList.remove('padsel')); b.classList.add('padsel'); padKey = keyOf(b); padIdx = choices(lay).indexOf(b); b.scrollIntoView({ block: 'nearest' }); if (snd) sfx('ui'); if (panel === 'bag' && lay === $('modal')) look(b); return b; }
const itemOf = (b) => (b && b.classList.contains('it') && (b.dataset.act || '').startsWith('sel:') ? b.dataset.act.slice(4) : null);
/** Backpack by controller: whatever the light is on is explained at once, without a press. */
function look(b) {
  const id = itemOf(b); if (bulk || !id || id === sel) return; sel = id;
  $('modalBody').querySelectorAll('.it.sel').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); const side = $('bagSide'); if (side) side.innerHTML = A.as(who, () => bagSide(A.getP()));
}
/** One button each for the things people do in a backpack. Returns true if the press was used up. */
function bagPad(p, on) {
  const has = (a) => $('modalBody').querySelector(`[data-act="${a}"]:not([disabled])`);
  if (bulk) {
    if (p.hit(BTN.X)) { const b = has('bulkyes') || has('bulkask'); if (b) b.click(); return true; }
    if (p.hit(BTN.B)) { act(bulkAsk ? 'bulkno' : 'bulkoff'); remark($('modal')); return true; }
    return false;
  }
  const id = itemOf(on); if (!id) return false;
  const what = p.hit(BTN.A) ? 'equip' : p.hit(BTN.X) ? 'sell' : p.hit(BTN.Y) ? 'give' : ''; if (!what) return false;
  sel = id; const inBag = A.as(who, () => A.getP().inv.some((q) => q.id === id)); if (!inBag || (what === 'give' && !A.getMate())) { sfx('no'); return true; }
  const at = [...$('modalBody').querySelectorAll('.grid button.it')].indexOf(on); act(what);
  const left = $('modalBody').querySelectorAll('.grid button.it'); if (left.length) mark($('modal'), left[Math.max(0, Math.min(at, left.length - 1))]); else remark($('modal')); return true; // the light stays where it was, on whatever moved up
}
/** After a menu was drawn anew, light the same button again, or the one that took its place. */
function remark(lay) {
  const l = choices(lay); if (!l.length) return null;
  const b = l.find((x) => keyOf(x) === padKey) || (lay.dataset.pk === String(panel || titleView) && l[Math.min(padIdx, l.length - 1)]) || l.find((x) => x.classList.contains('it') && x.closest('.grid')) || l.find((x) => x.classList.contains('it')) || l.find((x) => x.classList.contains('go') && !/^(lang|toggle)/.test(keyOf(x))) || l.find((x) => x.id !== 'modalClose' && !x.classList.contains('tab') && !/^lang/.test(keyOf(x))) || l[0];
  lay.dataset.pk = String(panel || titleView); return mark(lay, b);
}
function neighbour(lay, on, dir) {
  const a = on.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
  for (const b of choices(lay)) {
    if (b === on) continue;
    const r = b.getBoundingClientRect(), gap = (p0, p1, q0, q1) => Math.max(0, q0 - p1, p0 - q1);
    const flat = dir === 'left' || dir === 'right', go = flat ? (dir === 'right' ? r.left + r.width / 2 - ax : ax - r.left - r.width / 2) : dir === 'down' ? r.top + r.height / 2 - ay : ay - r.top - r.height / 2;
    if (go < 6) continue;
    if (!flat && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > Math.min(a.height, r.height) * 0.5) continue; // same row
    const off = flat ? gap(a.top, a.bottom, r.top, r.bottom) * 6 + Math.abs(r.top + r.height / 2 - ay) * 0.3 : gap(a.left, a.right, r.left, r.right) * 2 + Math.abs(r.left + r.width / 2 - ax) * 0.3;
    if (flat && gap(a.top, a.bottom, r.top, r.bottom) > 0) continue;
    if (go + off < bs) { bs = go + off; best = b; }
  }
  return best;
}

function isBetter(item, P) { const cur = P.equip[item.slot]; return !cur || itemPower(item) > itemPower(cur); }
function wake() { const cb = sleeping; sleeping = null; $('sleep').hidden = true; if (cb) cb(); }

const filmName = (r) => (r.k ? tr('film_' + r.k, { s: L(r.name) }) : L(r.name || STORY.LIGHTS[r.a]));

// ------------------------------------------------------------------ dialog + story
function showLine() {
  const ln = dlg.lines[dlg.i];
  $('dlgName').textContent = L(STORY.NPCS[ln.who]);
  $('dlgText').textContent = L(ln);
  $('dialog').dataset.who = ln.who;
  $('dialog').classList.toggle('hero', ln.who === 'hero');
}
function nextLine() { sfx('ui'); if (++dlg.i >= dlg.lines.length) { const d = dlg; dlg = null; $('dialog').hidden = true; if (d.cb) { hand = d.hand; try { A.as(d.by, d.cb); } finally { hand = null; } } next(); } else showLine(); }
/** Online, a scene waits until the one before it has been read. */
function next() { if (queue.length && !dlg && !st) queue.shift()(); }
function showStory() {
  const p = st.pages[st.i], prev = st.pages[st.i - 1];
  const film = !!p.film; $('story').classList.toggle('film', film); shownT = 0; cues = film && Array.isArray(p.cue) ? p.cue.filter(Array.isArray).slice(0, 20) : [];
  if (!prev || prev.scene !== p.scene) { sceneT = 0; $('storyArt').classList.remove('in'); void $('storyArt').offsetWidth; $('storyArt').classList.add('in'); }
  typed = film ? 1e9 : 0; $('storyText').innerHTML = '<span></span><i></i>'; typeOn();
  $('storyDots').textContent = st.pages.map((_, i) => (i === st.i ? '●' : '○')).join(' ');
  $('storyNext').textContent = tr(st.i === st.pages.length - 1 ? 'start' : 'next');
  $('storySkip').textContent = tr('skip');
}
// the unread rest is laid out invisibly, so the lines do not jump while typing
function typeOn() { const s = L(st.pages[st.i]), e = $('storyText'); typed = Math.min(s.length, typed); e.children[0].textContent = s.slice(0, Math.floor(typed)); e.children[1].textContent = s.slice(Math.floor(typed)); }
/** Films move on by themselves, once there was time to read; the sounds come at their second. */
function tickFilm(dt) {
  const p = st.pages[st.i]; if (!p.film) return; shownT += dt;
  while (cues.length && cues[0][0] <= shownT) sfx(String(cues.shift()[1]));
  if (shownT >= stay(p, L(p))) { if (++st.i >= st.pages.length) endStory(); else showStory(); }
}
/** Paints the scene as often as the screen can show it. */
function reel() { if (!st) { reeling = false; return; } if (reeling === (reeling = true)) return; const go = () => { if (!st) { reeling = false; return; } requestAnimationFrame(go); paintStory(); }; requestAnimationFrame(go); }
/** How much light the pictures get: the setting for the game counts here too. */
const gfx = () => { const v = A.G.settings.gfx || 'auto'; return v === 'auto' && window.matchMedia('(pointer: coarse)').matches ? 'lite' : v; };
function paintStory() {
  const P = A.getP(); if (!P) return; const p = st.pages[st.i], more = { cls: P.cls, gear: P.equip, gfx: gfx() }, t = sceneT + Math.min(0.2, (performance.now() - lastA) / 1000);
  paintScene($('storyArt'), p.scene, t, p.film ? { ...p, ...more, crew: A.crew(), who: P.name || L(CLASSES[P.cls].name), calm: !A.G.settings.shake } : { ...more, lights: p.lights, close: p.close });
}
function endStory() { if (!st) return; const cb = st.cb; st = null; $('story').hidden = true; if (cb) cb(); next(); }
function nextStory() { const len = L(st.pages[st.i]).length; if (typed < len) { typed = len; return typeOn(); } sfx('ui'); if (++st.i >= st.pages.length) endStory(); else showStory(); }

// ------------------------------------------------------------------ hud
const buffIcon = (b) => { const id = b.id === 'form' ? b.form : b.id; return sign(hasGlyph(id) ? id : 'spark'); };
/** The first minutes: what to do next, ticked off for a moment once it was done. */
let hintId = null, hintT = 0;
const hintText = (id, dev) => { const k = 'h_' + id + '_' + dev, s = tr(k); return (s === k ? tr('h_' + id) : s).replace('{s}', A.eff(0) ? sign(A.eff(0).id) : ''); };
function showHint() {
  const h = ui.blocking() ? null : A.hint(), id = h && h[0], el = $('hint'), now = performance.now();
  if (hintId && id !== hintId && !ui.blocking()) { if (!hintT) { hintT = now; el.classList.add('ok'); } if (now - hintT < 900) return; }
  if (id) { hintId = id; hintT = 0; el.classList.remove('ok'); set(el, 'html', hintText(id, h[1]).replace(/\[(.+?)\]/g, '<kbd>$1</kbd>')); } else if (!ui.blocking()) { hintId = null; hintT = 0; }
  set(el, 'hidden', ui.blocking() || !id);
}
function hud(G, P, M) {
  frameN++; plate(0, G, M && P); plate(1, G, M); party();
  set($('hpFill'), 'height', pct(P.hp / P.maxHp)); set($('resFill'), 'height', pct(P.res / P.maxRes));
  const low = P.hp < P.maxHp * 0.35 ? 'orb hp low' : 'orb hp'; if (cache.get('orbc') !== low) { cache.set('orbc', low); $('orbHp').className = low; } set($('xpFill'), 'width', pct(P.xp / xpNeed(P.level)));
  set($('hpText'), 'text', String(Math.ceil(P.hp)));
  set($('lvl'), 'text', tr('level', { n: P.level })); set($('gold'), 'text', '🪙 ' + P.gold);
  const btns = $('actions').querySelectorAll('.sk');
  for (let i = 0; i < 4; i++) {
    const s = A.eff(i), b = btns[i], rank = s && P.ranks[i], it = s ? s.id : 'lock'; if (cache.get('ski' + i) !== it) { cache.set('ski' + i, it); b.children[0].innerHTML = sign(it); b.title = s ? L(s.name) : ''; }
    set(b.children[1], 'height', rank ? pct(P.cds[i] / (s.cd * (1 - P.s.cdr / 100))) : '0%');
    const cls = 'sk' + (!rank ? ' locked' : P.res < s.cost ? ' poor' : '') + (!G.floor ? ' off' : '');
    if (cache.get('skc' + i) !== cls) { cache.set('skc' + i, cls); b.className = cls; }
    const horde = rank && s.horde ? A.hordeCount() + '/' + A.hordeMax() : ''; if (cache.get('hrd' + i) !== horde) { cache.set('hrd' + i, horde); b.dataset.n = horde; }
  }
  set($('potN'), 'text', String(P.potions));
  const dw = P.dodgeCd > 0 ? 'wait' : ''; if (cache.get('dodgec') !== dw) { cache.set('dodgec', dw); $('bDodge').className = dw; }
  const pt = A.promptText();
  set($('prompt'), 'hidden', !pt || ui.blocking()); if (pt) { set($('prompt'), 'text', pt); const k = G.touch ? '' : document.body.classList.contains('pad') ? 'A' : 'E'; if (cache.get('pkey') !== k) { cache.set('pkey', k); $('prompt').dataset.key = k; } }
  showHint();
  const boss = G.boss && !G.boss.dead && G.boss.awake ? G.boss : null;
  set($('bossbar'), 'hidden', !boss);
  if (boss) { set($('bossName'), 'text', L(boss.def.name)); set($('bossFill'), 'width', pct(boss.hp / boss.maxHp)); }
  if (frameN % 12 === 0) {
    set($('placeName'), 'text', G.map.yard ? tr('yard') : !G.floor ? tr(P.town ? 'town1' : 'town') : (L((deepOf(G.floor) || { name: zoneName(G.floor) }).name)) + ' · ' + tr('floor', { n: G.floor }) + (A.lead().slips?.length ? ' · 📜' + A.lead().slips.length : ''));
    set($('quest'), 'text', '⭐ ' + A.questText());
    set($('buffs'), 'html', P.buffs.map((b) => `<span>${buffIcon(b, P)} ${Math.ceil(b.t)}</span>`).join(''));
    set($('bHome'), 'hidden', !G.floor);
  }
  if (ui.dirty || frameN % 90 === 0) {
    ui.dirty = false;
    $('bagDot').hidden = !P.inv.some((it) => isBetter(it, P));
    $('skDot').hidden = !A.skillNews(P);
    drawPortrait($('face'), 'hero', P.cls, 0, P.equip);
    const pads = document.body.classList.contains('pad') && P.aim === 'pad';
    $('bPot').lastElementChild.textContent = pads ? 'LT' : 'Q'; $('bDodge').lastElementChild.textContent = pads ? 'B' : 'SPACE';
    btns.forEach((b, i) => { b.lastElementChild.textContent = pads ? BTN_NAME[i] : i + 1; });
  }
}
// ------------------------------------------------------------------ two players: one plate each, the same size, left and right
const plates = [];
function buildPlates(hold) {
  for (const n of [0, 1]) {
    const box = document.createElement('div'); box.className = 'plate p' + (n + 1); box.hidden = true;
    box.innerHTML = `<div class="pbuffs"></div><div class="pname"><b></b><span></span><span class="pgold"></span></div><div class="bar xp"><i></i></div><div class="prow"><canvas width="112" height="112"></canvas><div class="porb hp"><i></i><b></b><span></span></div>${[0, 1, 2, 3].map((i) => `<button type="button" class="ps" data-i="${i}"><span></span><i></i><em></em></button>`).join('')}<button type="button" class="ps pot"><span>🧪</span><b></b><em></em></button><button type="button" class="ps roll"><span>👟</span><em></em></button><div class="porb res"><i></i><b></b></div></div>`;
    $('hud').append(box); const q = (s) => box.querySelector(s), mineOnly = (fn) => () => { if (A.kbSecond() === !!n) A.as(!!n, fn); };
    const p = { box, buffs: q('.pbuffs'), name: q('.pname b'), lvl: q('.pname span'), gold: q('.pgold'), xp: q('.xp i'), face: q('canvas'), orb: q('.porb.hp'), hp: q('.porb.hp i'), hpT: q('.porb.hp span'), res: q('.porb.res i'), sk: [...box.querySelectorAll('.ps[data-i]')], pot: q('.pot'), roll: q('.roll'), was: new Map() };
    p.sk.forEach((b, i) => hold(b, mineOnly(() => A.castNow(i)))); hold(p.pot, mineOnly(() => A.potionNow())); hold(p.roll, mineOnly(() => A.dodgeNow()));
    plates.push(p);
  }
}
function plate(n, G, h) {
  const p = plates[n], put = (k, el, prop, v) => { if (p.was.get(k) === v) return; p.was.set(k, v); if (prop === 'height' || prop === 'width' || prop === 'transform') el.style[prop] = v; else el[prop] = v; };
  put('hid', p.box, 'hidden', !h); if (!h) return;
  const c = CLASSES[h.cls], second = !!n;
  put('scale', p.box, 'transform', 'scale(' + Math.min(1.15, innerWidth / 1190).toFixed(3) + ')');
  put('cls', p.box, 'className', 'plate p' + (n + 1) + (h.dead ? ' down' : ''));
  put('orb', p.orb, 'className', 'porb hp' + (!h.dead && h.hp < h.maxHp * 0.35 ? ' low' : ''));
  put('hp', p.hp, 'height', pct(h.hp / h.maxHp)); put('hpT', p.hpT, 'textContent', String(Math.ceil(h.hp))); put('res', p.res, 'height', pct(h.res / h.maxRes)); put('xp', p.xp, 'width', pct(h.xp / xpNeed(h.level)));
  for (let i = 0; i < 4; i++) A.as(second, () => {
    const s = A.eff(i), r = s && h.ranks[i], b = p.sk[i]; put('ic' + i, b.children[0], 'innerHTML', sign(s ? s.id : 'lock')); put('ti' + i, b, 'title', s ? L(s.name) : '');
    put('cd' + i, b.children[1], 'height', r ? pct(h.cds[i] / (s.cd * (1 - h.s.cdr / 100))) : '0%');
    put('sc' + i, b, 'className', 'ps' + (!r ? ' locked' : h.res < s.cost ? ' poor' : '') + (!G.floor ? ' off' : ''));
    const horde = r && s.horde ? A.hordeCount() + '/' + A.hordeMax() : ''; if (p.was.get('n' + i) !== horde) { p.was.set('n' + i, horde); b.dataset.n = horde; }
  });
  put('potn', p.pot.children[1], 'textContent', String(h.potions)); put('roll', p.roll, 'className', 'ps roll' + (h.dodgeCd > 0 ? ' wait' : ''));
  if (frameN % 12 === 0) put('buffs', p.buffs, 'innerHTML', h.buffs.filter((b) => b.id !== 'up').map((b) => `<span>${buffIcon(b, h)} ${Math.ceil(b.t)}</span>`).join(''));
  if (frameN % 20 && !ui.dirty) return;
  const pad = h.aim === 'pad', better = h.inv.some((it) => isBetter(it, h)), pts = A.skillNews(h);
  put('name', p.name, 'textContent', tr('p' + (n + 1)) + ' · ' + (h.name || L(c.name))); put('lvl', p.lvl, 'textContent', tr('level', { n: h.level }) + (pts ? ' ✨' : '') + (better ? ' 🎒' : '')); put('gold', p.gold, 'textContent', '🪙 ' + h.gold);
  p.sk.forEach((b, i) => put('key' + i, b.children[2], 'textContent', pad ? BTN_NAME[i] : String(i + 1)));
  put('kp', p.pot.lastElementChild, 'textContent', pad ? 'LT' : 'Q'); put('kr', p.roll.lastElementChild, 'textContent', pad ? 'B' : 'SPACE');
  if (ui.dirty || frameN % 60 === 0) drawPortrait(p.face, 'hero', h.cls, 0, h.equip);
}
/** Online: who else is there, and how they are doing. */
const rows = [];
function party() {
  const box = $('party'); set(box, 'hidden', !A.net.on); if (!A.net.on || frameN % 6) return;
  const l = A.net.party().filter((h) => !h.me); while (rows.length < l.length) { const d = document.createElement('div'); d.className = 'mateRow'; d.innerHTML = '<canvas width="112" height="112"></canvas><div><b></b><span class="bar"><i></i></span></div>'; box.append(d); rows.push({ d, cv: d.querySelector('canvas'), n: d.querySelector('b'), hp: d.querySelector('i'), was: '' }); }
  rows.forEach((r, i) => {
    const h = l[i]; r.d.hidden = !h; if (!h) { r.was = ''; return; } r.n.textContent = h.name + ' · ' + h.level + (h.lost ? ' 📡' : h.dead ? ' 💔' : ''); r.hp.style.width = pct(h.hp); r.d.style.setProperty('--c', A.heroCol({ nr: h.nr })); r.d.classList.toggle('down', !!(h.dead || h.lost));
    const k = h.nr + h.cls + h.look; if (r.was !== k) { r.was = k; drawPortrait(r.cv, 'hero', h.cls, 0, h.equip); }
  });
}
function minimap(G, P, others, col) {
  const cv = $('mini'), c = cv.getContext('2d'), m = G.map;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.translate(cv.width / 2, cv.height / 2); c.scale(2.8, 1.4); c.rotate(Math.PI / 4); c.translate(-P.x, -P.y);
  const R = 30, px = Math.floor(P.x), py = Math.floor(P.y);
  c.fillStyle = 'rgba(200,180,150,0.7)';
  for (let y = Math.max(0, py - R); y <= Math.min(m.h - 1, py + R); y++) for (let x = Math.max(0, px - R); x <= Math.min(m.w - 1, px + R); x++) {
    const i = y * m.w + x; if (G.explored[i] && m.tiles[i]) c.fillRect(x, y, 1.08, 1.08);
  }
  const dot = (x, y, col, s) => { c.fillStyle = col; c.fillRect(x - s / 2, y - s / 2, s, s); };
  for (const p of G.props) if (G.explored[Math.floor(p.y) * m.w + Math.floor(p.x)]) {
    if (p.kind === 'stairs' || (p.kind === 'well' && P.acts >= 5) || p.kind === 'portal' || (p.kind === 'way' && p.goal)) dot(p.x, p.y, '#ffe14d', 3);
    else if (p.kind === 'up') dot(p.x, p.y, '#ffb87a', 2.6);
    else if (p.kind === 'way') dot(p.x, p.y, p.locked ? '#7a6a5a' : '#d8a860', 2.4);
    else if (p.kind === 'light') dot(p.x, p.y, '#ffffff', 3);
    else if (p.kind === 'npc') dot(p.x, p.y, '#7ee58a', 2);
    else if (p.kind === 'chest' && !p.open) dot(p.x, p.y, '#ff9a3d', 2);
    else if (p.kind === 'page') dot(p.x, p.y, '#b78cff', 2);
    else if ((p.kind === 'cage' && !p.open) || p.kind === 'relic' || (p.kind === 'wagon' && !p.done) || p.kind === 'board') dot(p.x, p.y, '#5ad0ff', 2.6);
    else if (p.kind === 'hen' || p.kind === 'herb') dot(p.x, p.y, '#ffffff', 1.4);
  }
  if (G.boss && !G.boss.dead && G.explored[Math.floor(G.boss.y) * m.w + Math.floor(G.boss.x)]) dot(G.boss.x, G.boss.y, '#ff5a6e', 4);
  for (const h of [...others, P]) { dot(h.x, h.y, '#000000', 4.4); dot(h.x, h.y, col(h), 2.8); }
}

// ------------------------------------------------------------------ panels
function itemCell(it, P, eq) {
  const up = !eq && isBetter(it, P) ? '<i class="up">⬆</i>' : '';
  if (bulk && !eq) { const on = bulk.has(it.id); return `<button class="it${on ? ' tick' : ''}" style="--rc:${RARITY[it.rar].color}" data-act="tick:${it.id}" aria-pressed="${on}">${pic(it)}${up}${on ? '<i class="ok">✓</i>' : ''}</button>`; }
  return `<button class="it${sel === it.id ? ' sel' : ''}" style="--rc:${RARITY[it.rar].color}" data-act="${bulk ? 'none' : 'sel:' + it.id}">${pic(it)}${up}</button>`;
}
/** The groups that can be ticked with one press. */
const bulkGroups = (P) => [['all', tr('sell_all'), P.inv], ['weak', tr('sell_weak'), P.inv.filter((q) => !isBetter(q, P))], ...RARITY.map((r, i) => ['r' + i, L(r.name), P.inv.filter((q) => q.rar === i), r.color])].filter((g) => g[2].length);
function bulkBox(P) {
  const ids = P.inv.filter((q) => bulk.has(q.id)), sum = ids.reduce((a, q) => a + itemPrice(q), 0), good = ids.filter((q) => isBetter(q, P)).length, n = ids.length;
  if (bulkAsk && n) return `<div class="detail"><h3>${tr(n === 1 ? 'sell_sure1' : 'sell_sure', { n, g: sum })}</h3>${good ? `<p class="warn">⬆ ${tr(good === 1 ? 'sell_good1' : 'sell_good', { n: good })}</p>` : ''}<div class="row"><button class="btn go" data-act="bulkyes">${tr('sell_yes')}</button><button class="btn" data-act="bulkno">${tr('sell_no')}</button></div></div>`;
  const chips = bulkGroups(P).map(([k, name, l, col]) => `<button class="btn small${l.every((q) => bulk.has(q.id)) ? ' go' : ''}"${col ? ` style="border-color:${col}"` : ''} data-act="group:${k}">${name} (${l.length})</button>`).join('');
  return `<p class="hint">${tr('sell_pick')}</p><div class="row wrap chips">${chips}</div><div class="row"><button class="btn go" data-act="bulkask"${n ? '' : ' disabled'}>${tr('sell')}: ${n} · +${sum} 🪙</button><button class="btn" data-act="bulkoff">${tr('sell_back')}</button></div>`;
}
function findItem(P, id) { return P.inv.find((q) => q.id === id) || SLOTS.map((s) => P.equip[s]).find((q) => q && q.id === id); }
/** What a legendary item does, and what people say about it. */
const legText = (it) => { const g = legendOf(it); return g ? `<p class="leg">✦ ${L(g.desc)}</p><p class="legsay">${L(g.say)}</p>` : ''; };
function detail(P) {
  const it = sel && findItem(P, sel);
  if (!it) return `<p class="hint">${tr('bag_hint')}</p>`;
  const eq = P.equip[it.slot] === it, cur = eq ? null : P.equip[it.slot];
  const keys = [...new Set([...Object.keys(it.aff), ...(cur ? Object.keys(cur.aff) : [])])];
  const rows = keys.map((k) => {
    const v = it.aff[k] || 0, d = cur ? v - (cur.aff[k] || 0) : 0;
    const diff = cur && d ? `<em class="${d > 0 ? 'pos' : 'neg'}">${d > 0 ? '+' : ''}${d}</em>` : '';
    return `<li>${v ? '+' + v + AFFIX[k].unit : '–'} ${L(AFFIX[k].name)} ${diff}</li>`;
  }).join('');
  const pw = itemPower(it), pd = cur ? pw - itemPower(cur) : 0;
  return `<div class="detail" style="--rc:${RARITY[it.rar].color}"><h3>${pic(it, 'pic big')} ${A.nameOf(it)}</h3>
    <p class="sub">${L(RARITY[it.rar].name)} · ${tr('slot_' + it.slot)} · ${tr('floor', { n: it.ilvl })}</p>
    <p class="pw">${tr('power')}: <b>${pw}</b> ${cur && pd ? `<em class="${pd > 0 ? 'pos' : 'neg'}">${pd > 0 ? '⬆ +' : '⬇ '}${pd}</em>` : ''}</p>
    ${legText(it)}<ul>${rows}</ul>
    <div class="row">${eq ? `<span class="tag">${tr('equipped')}</span>` : `<button class="btn go" data-act="equip">${tr('equip')}</button><button class="btn" data-act="sell">${tr('sell')} +${itemPrice(it)} 🪙</button>${A.getMate() ? `<button class="btn" data-act="give">${tr('give', { p: tr(who ? 'p1' : 'p2') })}</button>` : ''}`}</div></div>`;
}
const reward = (r) => ['🪙 ' + r.gold, r.point ? '✨ ' + tr('rew_point') : '', r.item ? '🎁 ' + tr('rew_item') : '', r.potions ? '🧪' : ''].filter(Boolean).join(' · ');
function questRow(P, id, board) {
  const d = A.qdef(id), n = P.q[id], on = n != null, ready = on && n >= d.n;
  return `<div class="shoprow qrow${ready ? ' ready' : ''}"><div><b>${d.icon} ${L(d.title)}</b><p>${L(d.text)}</p>${on ? `<span class="rk"><i style="width:${Math.min(100, (n / d.n) * 100)}%"></i><em>${n} / ${d.n}</em></span> ` : ''}<small>${reward(d.rew)}</small></div>${ready ? (board ? `<button class="btn go" data-act="claim|${id}">${tr('q_claim')}</button>` : `<small>${tr('q_toboard')}</small>`) : !on ? `<button class="btn go" data-act="take|${id}">${tr('q_take')}</button>` : ''}</div>`;
}
/** With two players: whose things these are, and a short way between backpack and skills. */
const whose = (page) => { if (!A.getMate()) return ''; const h = A.getP(); return `<p class="whose">${tr(who ? 'p2' : 'p1')} · ${esc(h.name) || L(CLASSES[h.cls].name)} · ${tr('level', { n: h.level })}</p>${page ? `<div class="tabs">${['bag', 'skills'].map((k) => `<button class="tab${page === k ? ' on' : ''}" data-act="go:${k}">${k === 'bag' ? '🎒' : '✨'} ${tr(k)}</button>`).join('')}</div>` : ''}`; };
const bagSide = (P) => (bulk ? bulkBox(P) : detail(P) + (P.inv.length ? `<button class="btn wide" data-act="bulkon">🪙 ${tr('sell_many')}</button>` : ''));
const devName = (d) => (d.id === 'kb' ? '⌨️ ' + tr('dev_kb') : '🎮 ' + tr('dev_pad', { n: d.n }));
/** One row of the settings: quieter, ten little bars to click on, louder. attr: 'data-act' in the game, 'data-t' on the title. */
const volRow = (k, attr) => { const S = A.G.settings, n = S[k] ? S[k + 'Vol'] ?? 8 : 0; return `<div class="setrow"><span>${tr(k)}</span><span class="vol"><button class="btn small" ${attr}="vol:${k}:${n - 1}" aria-label="${tr('quieter')}"${n ? '' : ' disabled'}>−</button><span class="bar">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}" ${attr}="vol:${k}:${i + 1}"></i>`).join('')}</span><button class="btn small" ${attr}="vol:${k}:${n + 1}" aria-label="${tr('louder')}"${n < 10 ? '' : ' disabled'}>+</button></span></div>`; };
/** The three levels of difficulty to choose from. */
const diffRow = (n, attr) => `<div class="diffs">${MODES.map((m, i) => `<button class="btn small${i === n ? ' go' : ''}" ${attr}="diff:${i}">${m.icon} ${L(m.name)}</button>`).join('')}</div><p class="hint">${L(MODES[n].desc)}</p>`;
/** Under the counter: legendary items to order, and old ones made as good as new. */
function counter(P) {
  const lv = A.tierNow(), old = SLOTS.map((s) => P.equip[s]).filter((it) => it && it.rar === 3 && it.ilvl < lv);
  const order = A.orderOpen() ? `<p>${tr('order_d')}</p><div class="row wrap">${SLOTS.map((s) => `<button class="btn" data-act="order:${s}"${P.gold < orderPrice(lv) ? ' disabled' : ''}>${slotPic(s, P.cls)} ${tr('slot_' + s)}</button>`).join('')}</div>` : `<p>🔒 ${tr('order_lock')}</p>`;
  return `<div class="shoprow col"><div><b>✦ ${tr('order')}${A.orderOpen() ? ` – ${orderPrice(lv)} 🪙` : ''}</b>${order}</div></div>${old.map((it) => `<div class="shoprow"><div><b>🔨 ${tr('temper')}: ${A.nameOf(it)}</b><p>${tr('temper_d', { a: itemPower(it), b: itemPower(A.tempered(it, lv)) })}</p></div><button class="btn go" data-act="temper:${it.slot}">${temperPrice(it, lv)} 🪙</button></div>`).join('')}`;
}
const PANELS = {
  join(P) {
    const dev = A.devices(), mates = P.mates || {}; if (!dev.some((d) => d.id === joinDev)) joinDev = dev.length ? dev.filter((d) => d.id !== 'kb').pop().id : null;
    const first = dev.filter((d) => d.id !== joinDev);
    const tabs = cloud.ready ? `<div class="tabs">${[0, 1].map((i) => `<button class="tab${!!i === joinOwn ? ' on' : ''}" data-act="jtab:${i}">${tr(i ? 'gu_own' : 'gu_here')}</button>`).join('')}</div>` : '', own = joinOwn && cloud.ready;
    const devs = dev.length ? `<h3 class="treeh">${tr('duo_dev')}</h3><div class="row wrap">${dev.map((d) => `<button class="btn${d.id === joinDev ? ' go' : ''}" data-act="jdev:${d.id}">${devName(d)}</button>`).join('')}</div><p class="hint">${tr('duo_rest', { d: first.length ? first.map(devName).join(', ') : '–' })}</p>` : `<p class="warn">🎮 ${tr('duo_nopad')}</p>`;
    const classes = (lvl) => `<div class="cards mini">${CLASS_ORDER.map((c) => `<button class="ccard${joinCls === c ? ' on' : ''}" data-act="jcls:${c}" style="--rc:${CLASSES[c].color}"><canvas width="96" height="96" data-hero="${c}"></canvas><b>${L(CLASSES[c].name)}</b>${lvl && mates[c] ? `<small>${tr('level', { n: Math.max(P.level, mates[c].level) })}</small>` : ''}</button>`).join('')}</div>${joinCls ? `<p class="points">${CLASSES[joinCls].icon} ${L(CLASSES[joinCls].blurb)}</p>` : ''}`;
    const go = (ok) => `<button class="btn go wide" data-act="join"${ok && joinDev != null ? '' : ' disabled'}>${tr('duo_go')}</button>`;
    if (!own) return ['🎮 ' + tr('duo'), `${tabs}<p class="hint">${tr('duo_d')}</p>${devs}<h3 class="treeh">${tr('duo_cls')}</h3>${classes(true)}${go(joinCls)}`];
    const note = guest.problem ? `<p class="warn">${tr({ same: 'gu_same', closed: 'cl_closed', newer: 'gu_newer' }[guest.problem] || 'cl_' + guest.problem)}</p>` : '', dis = guest.busy ? ' disabled' : '';
    if (!guest.in) return ['🎮 ' + tr('duo'), `${tabs}<p class="hint">${tr('gu_d')}</p>${note}<button class="gbtn" data-act="glogin"${dis}>${G_LOGO}<span>${tr(guest.busy ? 'cl_busy' : 'cl_google')}</span></button><p class="hint">${tr('gu_mouse')} <a href="privacy.html" target="_blank" rel="noopener">${tr('privacy')}</a></p>`];
    const list = guest.heroes().filter((x) => CLASSES[x.h.cls]);
    const rows = list.map(({ h, here }, i) => { const same = h.id === P.id; return `<div class="save${joinHero === i ? ' on' : ''}" style="--rc:${CLASSES[h.cls].color}"><canvas width="112" height="112" data-hero="${h.cls}"></canvas><div><b>${heroName(h)}</b><small>${heroKind(h)}</small><p>${played(h.time)}${h.last ? ' · ' + when(h.last) : ''}</p>${here ? `<small>${tr('gu_unsaved')}</small>` : same ? `<small>${tr('gu_busy')}</small>` : ''}</div><div class="sbtn"><button class="btn${joinHero === i ? ' go' : ''}" data-act="gpick:${i}"${same ? ' disabled' : ''}>${tr(joinHero === i ? 'gu_picked' : 'gu_pick')}</button></div></div>`; }).join('');
    return ['🎮 ' + tr('duo'), `${tabs}<div class="setrow"><span>${tr('cl_as', { s: esc(guest.who) })}</span><button class="btn small" data-act="glogin"${dis}>${tr('gu_other')}</button></div>${note}<h3 class="treeh">${tr('duo_cls')}</h3><div class="slots">${rows}</div><button class="btn wide${joinHero === 'new' ? ' go' : ''}" data-act="gpick:new">➕ ${tr('gu_new')}</button>${joinHero === 'new' ? classes(false) + (joinCls ? nameField('data-act') : '') : ''}${devs}<p class="hint">${tr('gu_rules')}</p>${go(joinHero === 'new' ? joinCls : joinHero != null)}`];
  },
  board(P) {
    const l = A.boardList(), got = claimed ? `<div class="page"><b>${claimed.icon} ${L(claimed.title)}</b><p>${L(claimed.done)}</p></div>` : '';
    const act = l.active.sort((a, b) => (P.q[b] >= A.qdef(b).n) - (P.q[a] >= A.qdef(a).n));
    const g = A.lead().grudge, bill = g ? `<div class="wanted"><canvas width="132" height="120" data-mob="${g.t}"></canvas><div><small>${tr('wanted')}</small><b>${L(nameOf(g))}</b><p>${L(ENEMIES[g.t].name)}, ${L(rankOf(g))}. ${tr(g.n > 1 ? 'wanted_n' : 'wanted_1', { n: g.n })} ${tr('wanted_f', { n: g.f })}</p><p class="quip">${tr('wanted_q' + (g.i % 4))}</p></div></div>` : '';
    return [tr(P.town ? 'board1' : 'board0'), `${bill}${got}${act.length ? `<h3 class="treeh">${tr('q_active')}</h3>` + act.map((id) => questRow(P, id, true)).join('') : ''}<h3 class="treeh">${tr('q_open')}</h3>${l.open.map((id) => questRow(P, id, true)).join('')}<p class="hint">${tr('q_hint')}</p>${(A.lead().closed || []).length ? `<h3 class="treeh">${tr('closed')}</h3><div class="closed">${A.lead().closed.slice().reverse().map((q) => `<div><canvas width="88" height="80" data-mob="${q.t}"></canvas><b>${L(nameOf(q))}</b><small>${tr('closed_f', { n: q.f })}</small></div>`).join('')}</div>` : ''}<h3 class="treeh">${tr('builds')} · 🪙 ${P.gold}</h3><p class="hint">${tr('builds_d')}</p>${BUILDS.map((b) => { const has = P.built.includes(b.id); return `<div class="shoprow${has ? ' ready' : ''}"><div><b>${b.icon} ${L(b.name)}</b><p>${L(has ? b.done : b.text)}</p><p class="perk">${L(b.perk)}</p></div>${has ? '<b class="tick">✓</b>' : `<button class="btn${P.gold >= b.cost ? ' go' : ''}" data-act="build:${b.id}">${b.cost} 🪙</button>`}</div>`; }).join('')}`];
  },
  slips() {
    const o = A.G.offer || { f: 0, l: [] }, have = A.lead().slips || [];
    return [tr('slips'), `<p class="quip">${tr('slips_q' + (o.f % 4))}</p><div class="slips">${o.l.map((id) => { const s = SLIPS[id]; return `<button class="slip" data-act="slip:${id}">${sign(s.icon)}<b>${L(s.name)}</b><span class="up">${L(s.plus)}</span><span class="dn">${L(s.minus)}</span></button>`; }).join('')}</div>${have.length ? `<p class="hint">${tr('slips_have')} ${have.map((id) => L(SLIPS[id].name)).join(', ')}</p>` : ''}<p class="hint">${tr('slips_d')}</p><button class="btn wide" data-act="slip:none">${tr('slips_none')}</button>`];
  },
  company(P) {
    const rows = Object.entries(FOLLOWERS).map(([id, f]) => {
      const inn = P.comp.includes(id), own = P.owned.includes(id), can = A.canHire(id);
      const lock = f.quest ? tr('hire_quest', { s: L(A.qdef(f.quest).title) }) : tr('hire_act', { n: f.need });
      return `<div class="shoprow${inn ? ' ready' : ''}${can ? '' : ' dim'}"><div><b>${f.icon} ${L(f.name)}</b><p>${can ? L(f.desc) : '🔒 ' + lock}</p></div>${can ? `<button class="btn${inn ? '' : ' go'}" data-act="hire:${id}">${inn ? tr('hire_out') : own || !f.cost ? tr('hire_in') : f.cost + ' 🪙'}</button>` : ''}</div>`;
    }).join('');
    return [tr('company'), `<p class="points">🪙 <b>${P.gold}</b> · ${tr('comp_n', { n: P.comp.length, m: MAX_COMPANY })}</p>${rows}<p class="hint">${tr('comp_hint')}</p>`];
  },
  bag(P) {
    const eq = SLOTS.map((s) => `<div class="slot"><small>${tr('slot_' + s)}</small>${P.equip[s] ? itemCell(P.equip[s], P, true) : `<span class="it none">${slotPic(s, P.cls).replace(" inl", "")}</span>`}</div>`).join('');
    let grid = P.inv.map((it) => itemCell(it, P)).join('');
    for (let i = P.inv.length; i < 24; i++) grid += '<span class="it none"></span>';
    const stats = `<div class="stats"><span>❤️ ${P.maxHp}</span><span>⚔️ ${Math.round(P.dmg)}</span><span>🛡️ ${P.s.armor}</span><span>🎯 ${Math.round(P.s.crit)}%</span><span>🪙 ${P.gold}</span></div>`;
    const adj = P.guest && P.adj ? `<p class="hint">${tr(P.adj > 0 ? 'gu_up' : 'gu_down')}</p>` : '';
    return [tr('bag') + (P.name && !A.getMate() ? ' · ' + P.name : ''), `${whose('bag')}<div class="bagcols"><div><div class="eq">${eq}</div>${stats}${adj}<div class="grid">${grid}</div></div><div id="bagSide">${bagSide(P)}</div></div><p class="padhelp">${tr(bulk ? 'pad_bulk' : A.getMate() ? 'pad_bag2' : 'pad_bag')}</p>`];
  },
  skills(P) {
    const c = CLASSES[P.cls], all = SKILLS[P.cls], open = (s) => P.level >= s.unlock, slotAt = (id) => P.load.indexOf(id);
    if (!P.ranks[skSlot]) skSlot = 0; if (!all.some((s) => s.id === skSel)) { skSel = P.load[skSlot]; skLook = null; }
    const pad = document.body.classList.contains('pad') && P.aim === 'pad', keys = pad ? BTN_NAME : [1, 2, 3, 4], fresh = (lv) => lv > skFresh && lv <= P.level, at100 = ([x, y]) => `left:${x / BOX[0] * 100}%;top:${y / BOX[1] * 100}%`;
    const plus = (a) => `<button class="btn go plus" data-act="${a}" aria-label="${tr('rank_up')}">+</button>`, pips = (r, m) => `<span class="pips">${Array.from({ length: m }, (_, i) => `<i${i < r ? ' class="on"' : ''}></i>`).join('')}</span>`;
    const slots = P.load.map((id, i) => {
      const s = id && P.ranks[i] ? A.effOf(id) : null, r = P.ranks[i], n = s && runeOn(P, id);
      if (!s) return `<div class="sslot dim"><span class="ring"><span>${sign('lock')}</span></span><small>${tr('locked', { n: SLOT_LEVEL[i] })}</small></div>`;
      return `<div class="sslot${skSlot === i ? ' on' : ''}"><button class="sbig" data-act="slot:${i}"><span class="ring" style="--p:${r / MAX_RANK * 100}%"><span>${sign(s.id)}</span><kbd>${keys[i]}</kbd>${n ? `<i class="gem g${n}"></i>` : ''}</span><b>${shy(L(s.name))}</b><small>${tr('rank', { n: r, m: MAX_RANK })}</small></button>${P.points > 0 && r < MAX_RANK ? plus('rank:' + i) : ''}</div>`;
    }).join('');
    const lamps = all.map((s, i) => { const at = slotAt(s.id), n = runeOn(P, s.id), news = fresh(s.unlock) || RUNES[s.id].some((r, k) => fresh(runeLevel(s, k + 1))); return `<button class="lamp${skPas == null && s.id === skSel ? ' on' : ''}${open(s) ? ' lit' : ''}${at >= 0 ? ' in' : ''}" style="${at100(LAMPS[i])}" data-act="skill:${s.id}"><span class="glass">${sign(s.id)}${at >= 0 ? `<kbd>${keys[at]}</kbd>` : ''}${n ? `<i class="gem g${n}"></i>` : ''}${news ? '<i class="dot"></i>' : ''}</span><b>${shy(L(s.name))}</b>${open(s) ? '' : `<small>${tr('level', { n: s.unlock })}</small>`}</button>`; }).join('');
    const roots = PASSIVES[P.cls].map((q, j) => `<div class="root${skPas === j ? ' on' : ''}${P.pas[j] ? ' lit' : ''}" style="${at100(ROOTS[j])}"><button data-act="trait:${j}"><span class="stone">${sign(P.cls + j)}</span><b>${shy(L(q.name))}</b>${pips(P.pas[j], PASSIVE_MAX)}</button>${P.points > 0 && P.pas[j] < PASSIVE_MAX ? plus('pas:' + j) : ''}</div>`).join('');
    let side;
    if (skPas != null) {
      const q = PASSIVES[P.cls][skPas], r = P.pas[skPas];
      side = `<div class="skhead"><span class="stone big">${sign(P.cls + skPas)}</span><div><b>${L(q.name)}</b><small>${tr('trait')} · ${tr('rank', { n: r, m: PASSIVE_MAX })}</small>${pips(r, PASSIVE_MAX)}</div></div><p class="skdesc">${L(q.desc)}</p>${r < PASSIVE_MAX ? `<button class="btn go wide" data-act="pas:${skPas}:up"${P.points > 0 ? '' : ' disabled'}>${tr(P.points > 0 ? 'rank_up' : 'no_points')}</button>` : `<p class="onkey">✓ ${tr('rank_max')}</p>`}`;
    } else {
      const s0 = all.find((s) => s.id === skSel), s = A.effOf(skSel), at = slotAt(skSel), n = runeOn(P, skSel), look = skLook ?? n;
      const lv = (k) => (k ? runeLevel(s0, k) : s0.unlock), ok = (k) => P.level >= Math.max(lv(k), s0.unlock), name = (k) => (k ? L(RUNES[skSel][k - 1].name) : tr('rune_none')), desc = (k) => (k ? L(RUNES[skSel][k - 1].desc) : L(s0.desc));
      const rune = (k) => `<button class="rune${n === k && open(s0) ? ' on' : ''}${look === k ? ' look' : ''}${ok(k) ? '' : ' dim'}" data-act="rune:${skSel}:${k}"><i class="gem g${k}"></i><span><b>${shy(name(k))}${k && fresh(lv(k)) ? ' <i class="dot"></i>' : ''}</b>${ok(k) ? '' : `<small>${tr('locked', { n: lv(k) })}</small>`}<em>${desc(k)}</em></span></button>`;
      const put = !open(s0) ? `<p class="hint">🔒 ${tr('locked', { n: s0.unlock })}</p>` : at === skSlot ? `<p class="onkey">✓ ${tr('on_key', { n: keys[at] })}</p>` : `<button class="btn go wide" data-act="put:${skSel}">${tr(at >= 0 ? 'swap_key' : 'put_key', { n: keys[skSlot], s: L(all.find((q) => q.id === P.load[skSlot]).name) })}</button>`;
      side = `<div class="skhead"><span class="glass big${open(s0) ? ' lit' : ''}">${sign(s0.id)}</span><div><b>${L(s0.name)}</b><small>${tr('cost', { n: s.cost })} · ${tr('cd', { n: s.cd })}</small></div></div>${put}${skSel === 'buddy' && at >= 0 ? `<p class="horde">${sign('bone')} ${tr('horde_now', { n: A.hordeMax() })}</p><p class="hint left">${tr('horde_who')}</p><div class="band">${BAND.map((b, i) => { const ok_ = P.level >= b.lv, come = ok_ && !(P.away & (1 << i)); return `<button class="guest${come ? ' on' : ''}" data-act="band:${i}" aria-pressed="${come}"${ok_ ? '' : ' disabled'}><img src="${guestFace(b.type)}" alt=""><span><b>${L(b.name)}</b><em>${ok_ ? L(b.desc) : tr('horde_from', { n: b.lv })}</em></span></button>`; }).join('')}</div>` : ''}<h3 class="treeh">${tr('runes')}</h3><div class="runes">${[0, 1, 2, 3, 4].map(rune).join('')}</div><p class="rdesc"><b>${name(look)}</b> ${desc(look)}</p>`;
    }
    const spent = P.ranks.some((r) => r > 1) || P.pas.some((r) => r > 0);
    return [tr('skills'), `${whose('skills')}<div class="sktree" style="--cls:${c.color || '#e8b04a'}"><p class="points"><span>${c.icon} ${L(c.name)} · ${tr('level', { n: P.level })}</span><b${P.points > 0 ? ' class="some"' : ''}>${tr('points', { n: P.points })}</b></p><div class="skcols"><div><div class="sslots">${slots}</div><div class="bough">${treeArt(all.map(open), all.map((s) => slotAt(s.id) >= 0), P.pas)}${lamps}${roots}</div></div><div id="skSide" data-id="${skPas ?? skSel}">${side}</div></div></div><p class="hint">${tr('rank_hint')}</p>${spent ? `<button class="btn wide" data-act="respec"${P.gold < A.respecCost() ? ' disabled' : ''}>${tr('respec', { n: A.respecCost() })}</button>` : ''}`];
  },
  book(P) {
    const tabs = ['quests', 'pages', 'films', 'world', 'controls'].map((t) => `<button class="tab${bookTab === t ? ' on' : ''}" data-act="tab:${t}">${tr(t)}</button>`).join('');
    let body = '';
    if (bookTab === 'quests') { const ids = Object.keys(P.q); body = (ids.length ? ids.map((id) => questRow(P, id, false)).join('') : `<p class="hint">${tr('q_none')}</p>`) + `<p class="hint">${tr('q_stats', { n: P.qd.length, b: P.bounties, s: P.saved.length })}</p>`; }
    else if (bookTab === 'pages') body = STORY.PAGES.map((p, i) => (P.pages.includes(i) ? `<div class="page"><b>${i + 1}. ${L(p.t)}</b><p>${L(p)}</p></div>` : `<div class="page dim"><b>${i + 1}. ???</b><p>${tr('page_missing', { n: floorOfPage(i) })}</p></div>`)).join('');
    else if (bookTab === 'films') body = `<p class="hint">${tr('films_d')}</p>` + ACTS.map((a, n) => { const l = REEL.filter((r) => r.act === n), got = l.filter((r) => r.seen(P)); return `<div class="page${got.length ? '' : ' dim'}"><b>${tr('act', { n: n + 1 })}</b><div class="films">${got.map((r) => `<button class="btn small" data-act="film:${r.id}">▶ ${filmName(r)}</button>`).join('')}</div>${got.length < l.length ? `<p>${tr('films_more', { n: l.length - got.length })}</p>` : ''}</div>`; }).join('');
    else if (bookTab === 'world') body = STORY.WORLD.map((p) => `<div class="page"><b>${L(p.t)}</b><p>${L(p)}</p></div>`).join('') + `<p class="hint">${tr('kills', { n: P.kills })}</p>`;
    else body = `<div class="page"><p>🖥️ ${tr('ctrl_pc')}</p></div><div class="page"><p>🎮 ${tr('ctrl_pad')}</p></div><div class="page"><p>📱 ${tr('ctrl_touch')}</p></div>`;
    return [tr('book'), `<div class="tabs">${tabs}</div>${body}`];
  },
  page(P) { const p = STORY.PAGES[sel]; return ['📜 ' + tr('page_found'), `<div class="page big"><b>${L(p.t)}</b><p>${L(p)}</p></div><button class="btn go wide" data-act="close">${tr('next')}</button>`]; },
  menu() {
    const S = A.G.settings, tog = (k) => `<div class="setrow"><span>${tr(k)}</span><button class="btn${S[k] ? ' go' : ''}" data-act="toggle:${k}">${tr(S[k] ? 'on' : 'off')}</button></div>`;
    const M = A.getMate(), mine = M && A.devices().find((d) => d.id === A.mateDev());
    const world = M ? '' : `<div class="setrow"><span>🌍 ${tr('net')}${A.net.on ? `<small class="sub"> ${A.net.party().length} / 4</small>` : ''}</span><button class="btn${A.net.on ? '' : ' go'}" data-act="go:room">${tr(A.net.on ? 'net_show' : 'net_invite')}</button></div>`;
    const duo = A.net.on ? '' : M ? `<div class="setrow"><span>${tr('p2')}: ${heroName(M)}<small class="sub"> ${mine ? devName(mine) : ''}</small></span><span><button class="btn" data-act="swapdev">⇄ ${tr('swapdev')}</button> <button class="btn" data-act="leave">${tr('p2_leave')}</button></span></div>` : A.G.touch ? '' : `<div class="setrow"><span>🎮 ${tr('duo')}</span><button class="btn go" data-act="opjoin">${tr('p2_add')}</button></div>`;
    const cl = cloud.on ? `<div class="setrow"><span>☁️ ${tr('cl_name')}<small class="sub"> ${cloudLine()}</small></span><button class="btn${cloud.problem ? ' go' : ''}" data-act="cloud"${cloud.busy ? ' disabled' : ''}>${tr('cl_now')}</button></div>` : '';
    const gu = M && M.guest ? `<div class="setrow"><span>☁️ ${tr('p2')}: ${esc(guest.who)}<small class="sub"> ${guest.problem ? tr(guest.problem === 'newer' ? 'gu_newer' : 'cl_' + guest.problem) : guest.saved ? tr('cl_last', { t: when(guest.saved) }) : ''}</small></span><button class="btn${guest.problem ? ' go' : ''}" data-act="guest"${guest.problem === 'newer' ? ' disabled' : ''}>${tr('cl_now')}</button></div>` : '';
    return [tr('menu'), `${A.net.guest || who ? '' : `<label class="setrow"><span>${tr('hero_name')}</span><input data-in="me" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(A.lead().name || '')}" placeholder="${L(CLASSES[A.lead().cls].name)}"></label>`}${duo}${world}${gu}${cl}<div class="setrow"><span>${tr('language')}</span><span><button class="btn${getLang() === 'de' ? ' go' : ''}" data-act="lang:de">Deutsch</button> <button class="btn${getLang() === 'en' ? ' go' : ''}" data-act="lang:en">English</button></span></div>${volRow('sound', 'data-act')}${volRow('music', 'data-act')}${A.net.guest ? '' : `<div class="setrow col"><span>${tr('diff')}</span><div>${diffRow(A.diffNow(), 'data-act')}</div></div>`}${tog('shake') + tog('calm')}${A.G.noGl ? '' : `<div class="setrow"><span>${tr('gfx')}</span><button class="btn" data-act="gfx">${tr('gfx_' + (S.gfx || 'auto'))}</button></div>`}
      <div class="setrow"><span>${tr('fullscreen')}</span><button class="btn" data-act="fs">⛶</button></div><button class="btn wide" data-act="title">${tr(A.net.guest ? 'net_leave_b' : 'totitle')}</button><p class="hint">${tr('credits')}</p>`];
  },
  /** The room for friends on other computers. */
  room() {
    const n = A.net, note = `<p class="hint">${tr('net_ip')} <a href="privacy.html" target="_blank" rel="noopener">${tr('privacy')}</a></p>`, title = '🌍 ' + tr('net');
    if (!n.on) return [title, `<p>${tr('net_host_d')}</p>${nameRow()}<button class="btn go wide" data-act="nopen">${tr('net_open')}</button>${note}`];
    const list = n.party().map((h) => `<div class="setrow mem" style="--c:${A.heroCol({ nr: h.nr })}"><span><i></i>${CLASSES[h.cls].icon} ${esc(h.name)}${h.me ? ` (${tr('net_you')})` : ''}<small class="sub"> ${tr('level', { n: h.level })}${h.lost ? ' · 📡 ' + tr('net_away') : h.lag ? ' · ' + tr('net_lag', { n: h.lag }) : ''}</small></span>${n.host && !h.me ? `<button class="btn small del" data-act="nkick:${h.nr}">${tr('net_kick')}</button>` : ''}</div>`).join('');
    if (n.guest) return [title, `<p class="hint">${tr('net_guest_d')}</p>${list}<button class="btn wide" data-act="title">${tr('net_leave_b')}</button>`];
    const full = n.party().length >= 4;
    return [title, `<p>${tr('net_share')}</p><div class="code">${showCode(n.code)}</div><button class="btn go wide" data-act="ncopy">${tr('net_copy')}</button><p class="${n.up === false ? 'warn' : 'hint'}">${tr(n.up === false ? 'net_norelay' : n.up ? (full ? 'net_isfull' : 'net_wait') : 'net_opening')}</p>${list}<button class="btn wide" data-act="nclose">${tr('net_close')}</button><p class="hint">${tr('net_rules')}</p>`];
  },
  home() { return ['🏠 ' + tr('home'), `<p>${tr('home_q')}</p><div class="row"><button class="btn go" data-act="home">${tr('yes')}</button><button class="btn" data-act="close">${tr('no')}</button></div>`]; },
  shop(P) {
    const bp = bagPrice(P.level), pp = potionPrice(P.maxFloor);
    const bags = SLOTS.map((s) => `<button class="btn" data-act="bag:${s}">${slotPic(s, P.cls)} ${tr('slot_' + s)}</button>`).join('');
    const got = shopGot ? `<div class="got" style="--rc:${RARITY[shopGot.rar].color}">${tr('you_got')} ${pic(shopGot, 'pic big')} <b>${A.nameOf(shopGot)}</b> (${L(RARITY[shopGot.rar].name)}, ${tr('power')} ${itemPower(shopGot)})${legText(shopGot)}</div>` : '';
    const quip = tr((P.town ? 'mara' : 'krimm') + (Math.floor(P.kills / 7 + P.gold) % 7)), [q1, q2] = getLang() === 'de' ? '„“' : '“”';
    return [tr(P.town ? 'shop1' : 'shop'), `${whose()}<p class="quip">${q1}${quip}${q2}</p><p class="points">🪙 <b>${P.gold}</b></p>
      <div class="shoprow"><div><b>🧪 ${tr('buy_potion')}</b><p>${tr('buy_potion_d', { n: P.potions, m: 5 })}</p></div><button class="btn go" data-act="potion">${pp} 🪙</button></div>
      <div class="shoprow col"><div><b>📦 ${tr('buy_bag')} – ${bp} 🪙</b><p>${tr(P.town ? 'buy_bag_d1' : 'buy_bag_d')}</p></div><div class="row wrap">${bags}</div>${got}</div>${counter(P)}${P.inv.length ? `<button class="btn wide" data-act="opsell">🪙 ${tr('sell_many')}</button>` : ''}<p class="hint">${tr('shop_sell')}</p>`];
  },
  way(P) {
    const i = A.G.way, a = ACTS[i], first = i * FPA + 1;
    return [WAYS[i].icon + ' ' + L(WAYS[i].name), `<button class="btn go wide" data-act="floor:${P.maxFloor}">▶ ${tr('well_continue', { n: P.maxFloor })}</button>
      <button class="btn wide act" data-act="floor:${first}" style="--rc:${a.light}"><b>${L(zoneName(first))}</b><small>${tr('way_again', { n: first })}</small></button>`];
  },
};
function render() {
  if (!panel) return;
  if (!A.getMate()) who = false;
  const [title, body] = A.as(who, () => PANELS[panel](A.getP()));
  $('modal').dataset.by = !A.getMate() || opener == null ? '' : opener ? '2' : '1'; $('modal').dataset.panel = panel;
  const s = $('skSide'), y = s && s.scrollTop, id = s && s.dataset.id; $('modalTitle').textContent = title; $('modalBody').innerHTML = body;
  if (y && $('skSide') && $('skSide').dataset.id === id) $('skSide').scrollTop = y; // the same skill as before: stay where the reader was
}
/** On a phone the explanation is below the tree: bring it into view, but only as far as needed. */
const showSide = () => { const s = $('skSide'); if (s.offsetLeft < 60) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
function act(a) { A.as(who, () => act1(a)); }
const nameRow = () => `<label class="setrow"><span>${tr('net_name')}</span><input data-in="name" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(A.G.settings.nick || '')}" placeholder="${tr('net_name_p')}"></label>`;
const invite = () => location.href.split('#')[0] + '#room=' + A.net.code;
/** Hands the link on: phones have a menu of their own for that, everywhere else it goes to the clipboard. */
function copyLink() {
  const url = invite(), ok = () => ui.toast('🔗 ' + tr('net_copied')); if (A.G.touch && navigator.share) return navigator.share({ title: 'Glimmerdeep', url }).catch(() => {});
  const by = () => { const i = document.createElement('input'); i.value = url; $('modalBody').append(i); i.select(); let done = false; try { done = document.execCommand('copy'); } catch { /* shown below */ } if (done) { i.remove(); ok(); } else i.readOnly = true; };
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, by); else by();
}
/** Off to a friend's world with the hero that was picked. */
async function joinRoom() {
  if (nBusy) return; const code = readCode(nCode), { heroes, free } = A.slots(); nWhy = !code ? 'code' : nHero == null || (nHero === 'new' && !pickCls) ? 'pick' : ''; if (nWhy) return renderTitle();
  nBusy = true; renderTitle(); let i = nHero, cls = null;
  try {
    if (i === 'new') { i = free; cls = pickCls; }
    else if (cloud.on && !cloud.synced && navigator.onLine !== false) { const id = heroes[i].id; let ok = true; try { ok = await cloud.sync(); } catch { /* then with what is here */ } if (!ok) { nBusy = false; titleView = 'cloud'; return renderTitle(); } i = A.slots().heroes.findIndex((h) => h && h.id === id); if (i < 0) throw new Error('pick'); }
    await A.joinWorld(code, i, cls, A.G.settings.nick, pickName); nBusy = false; nCode = ''; nHero = null; history.replaceState(null, '', location.href.split('#')[0]);
  } catch (e) { nBusy = false; nWhy = e.message; titleView = 'online'; renderTitle(); }
}
function act1(a) {
  const P = A.getP();
  if (a.startsWith('take|')) A.qTake(a.slice(5)); else if (a.startsWith('claim|')) { claimed = A.qClaim(a.slice(6)) || claimed; $('modalBody').scrollTop = 0; }
  const [cmd, arg, arg2] = a.split(':');
  switch (cmd) {
    case 'close': return ui.close();
    case 'go': return ui.open(arg, who);
    case 'give': { const it = findItem(P, sel); if (it) { A.give(it); sel = null; } break; }
    case 'opjoin': return ui.open('join');
    case 'jdev': joinDev = arg === 'kb' ? 'kb' : +arg; sfx('ui'); break;
    case 'jcls': joinCls = arg; suggest(arg); sfx('ui'); break;
    case 'dice': suggest(joinCls, true); sfx('ui'); break;
    case 'jtab': joinOwn = arg === '1'; joinHero = null; if (joinOwn) cloud.prepare().catch(() => {}); sfx('ui'); break;
    case 'glogin': joinHero = null; guest.login(); return;
    case 'gpick': joinHero = arg === 'new' ? 'new' : +arg; if (arg === 'new') { typedName = false; if (joinCls) suggest(joinCls); } sfx('ui'); break;
    case 'guest': A.save(); guest.renew().then((ok) => { if (ok) ui.toast('☁️ ' + tr('p2') + ': ' + tr('cl_done')); }); return;
    case 'join': if (joinOwn && cloud.ready) { const x = joinHero === 'new' ? null : guest.heroes().filter((q) => CLASSES[q.h.cls])[joinHero], c = joinCls, d = joinDev; if (d == null || (!x && !(joinHero === 'new' && c))) return; ui.close(); A.joinGuest(x && x.h, c, d, pickName); return; }
      if (joinCls && joinDev != null) { const c = joinCls, d = joinDev; ui.close(); A.join(c, d); } return;
    case 'nopen': A.net.open(A.G.settings.nick); sfx('ui'); break;
    case 'nclose': A.net.close(); sfx('ui'); break;
    case 'nkick': A.net.kick(+arg); sfx('ui'); break;
    case 'ncopy': copyLink(); return;
    case 'swapdev': A.swapControls(); if (opener != null) opener = !opener; sfx('ui'); break; // whoever has the menu open keeps it, only the hero changes
    case 'leave': A.leave(); break;
    case 'cloud': A.save(); (cloud.live && cloud.synced ? cloud.push() : cloud.renew()).then((ok) => { if (ok) ui.toast('☁️ ' + tr('cl_done')); }).catch(() => {}); return;
    case 'sel': sel = arg; sfx('ui'); break;
    case 'equip': { const it = findItem(P, sel); if (it) A.equip(it); break; }
    case 'sell': { const it = findItem(P, sel); if (it) { A.sell(it); sel = null; } break; }
    case 'opsell': ui.open('bag', who); bulk = new Set(); break;
    case 'bulkon': bulk = new Set(); sel = null; sfx('ui'); break;
    case 'bulkoff': bulk = null; sfx('ui'); break;
    case 'tick': if (!bulk.delete(arg)) bulk.add(arg); bulkAsk = false; sfx('ui'); break;
    case 'group': { const g = bulkGroups(P).find((x) => x[0] === arg); if (g) { const on = g[2].every((q) => bulk.has(q.id)); for (const q of g[2]) if (on) bulk.delete(q.id); else bulk.add(q.id); } bulkAsk = false; sfx('ui'); break; }
    case 'bulkask': bulkAsk = true; sfx('ui'); break;
    case 'bulkno': bulkAsk = false; sfx('ui'); break;
    case 'bulkyes': { const g = A.sellMany(bulk); bulk = null; bulkAsk = false; if (g) ui.toast('🪙 +' + g); break; }
    case 'none': return;
    case 'rank': A.rankUp(+arg); break;
    case 'hire': A.hire(arg); break;
    case 'build': { const b = A.build(arg); if (b) ui.toast(b.icon + ' ' + L(b.done)); break; }
    case 'slot': skSlot = +arg; skSel = P.load[skSlot]; skPas = skLook = null; sfx('ui'); break;
    case 'skill': skSel = arg; skPas = skLook = null; { const at = P.load.indexOf(arg); if (at >= 0) skSlot = at; } sfx('ui'); render(); showSide(); return;
    case 'trait': skPas = +arg; sfx('ui'); render(); showSide(); return;
    case 'put': A.setSkill(skSlot, arg); break;
    case 'band': A.setBand(+arg); break;
    case 'rune': { const s = skillOf(P.cls, arg); skLook = +arg2; if (P.level >= (skLook ? runeLevel(s, skLook) : s.unlock)) A.setRune(arg, skLook); else sfx('ui'); break; }
    case 'pas': A.pasUp(+arg); break;
    case 'respec': A.respec(); break;
    case 'film': { const r = REEL.find((q) => q.id === arg); if (!r) return; ui.close(); ui.story(r.pages, () => { bookTab = 'films'; ui.open('book', A.kbSecond()); }, true); return; }
    case 'tab': bookTab = arg; sfx('ui'); break;
    case 'lang': A.changeLang(arg); cache.clear(); ui.dirty = true; break;
    case 'toggle': A.setSetting(arg, !A.G.settings[arg]); sfx('ui'); break;
    case 'gfx': A.setSetting('gfx', nextGfx()); sfx('ui'); break;
    case 'vol': A.setVol(arg, +arg2); sfx('ui'); break;
    case 'diff': A.setDiff(+arg); break;
    case 'fs': if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); break;
    case 'title': ui.close(); return A.toTitle();
    case 'potion': A.buyPotion(); break;
    case 'bag': shopGot = A.buyBag(arg) || shopGot; break;
    case 'order': shopGot = A.buyOrder(arg) || shopGot; break;
    case 'temper': A.buyTemper(arg); break;
    case 'floor': ui.close(); return A.enterFloor(+arg, +arg === P.maxFloor ? '' : 'fresh');
    case 'home': ui.close(); return A.enterTown();
    case 'slip': return A.signSlip(arg);
  }
  // the panel is drawn once as() is over, so it may show the other hero
  ui.dirty = true; render();
}

// ------------------------------------------------------------------ title
const G_LOGO = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const when = (t) => new Date(t).toLocaleString(getLang(), { dateStyle: 'medium', timeStyle: 'short' });
const cloudLine = () => (cloud.busy ? tr('cl_busy') : cloud.problem ? tr('cl_' + cloud.problem) : cloud.saved ? tr('cl_last', { t: when(cloud.saved) }) : '');
const played = (s) => { const m = Math.round((s || 0) / 60), h = Math.floor(m / 60); return tr('slot_time', { t: h ? tr('t_h').replace('{h}', h).replace('{m}', m % 60) : tr('t_m', { m }) }); };
const FLAMES = ACTS.map((a) => a.light);
/** Where a saved hero goes on. */
const whereAt = (h) => (h.at ? tr('floor', { n: h.at.f }) : tr(h.town ? 'town1' : 'town'));
const heroKind = (h) => `${L(CLASSES[h.cls].name)} · ${tr('level', { n: h.level })}`;
/** The name for the page: saved games may come from anywhere. A hero without one is called what they are. */
const heroName = (h) => esc(cleanName(h.name)) || L(CLASSES[h.cls].name);
const heroLine = (h) => (cleanName(h.name) ? heroName(h) + ' · ' : '') + heroKind(h);
/** A name to start with, as long as the player has not typed one. */
function suggest(cls, dice) {
  if (typedName && !dice) return; const l = HERO_NAMES[cls].filter((n) => n !== pickName), used = new Set(shown.map((h) => h && h.name)), fresh = l.filter((n) => !used.has(n)), from = fresh.length ? fresh : l;
  pickName = from[Math.floor(Math.random() * from.length)]; if (dice) typedName = false;
}
const nameField = (attr) => `<div class="setrow"><span>${tr('hero_name')}</span><span class="namebox"><input data-in="hero" aria-label="${tr('hero_name')}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(pickName)}" placeholder="${tr('hero_noname')}"><button class="btn small" ${attr}="dice" title="${tr('hero_dice')}" aria-label="${tr('hero_dice')}">🎲</button></span></div>`;
const flames = (n) => `<span class="flames">${FLAMES.map((c, i) => `<i style="--f:${c}" class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
function renderTitle() {
  const t = $('title'), { heroes, order, last } = A.slots(), best = Math.max(0, ...heroes.map((h) => (h ? h.acts : 0)));
  const bg = `<canvas class="bg" data-lights="${best}"></canvas>`;
  const langs = `<div class="langs"><button class="btn small${getLang() === 'de' ? ' go' : ''}" data-t="lang:de">Deutsch</button><button class="btn small${getLang() === 'en' ? ' go' : ''}" data-t="lang:en">English</button></div>`;
  const back = `<button class="btn small backbtn" data-t="back">← ${tr('back')}</button>`;
  t.dataset.view = titleView; shown = heroes;
  if (titleView === 'main') {
    const h = heroes[last];
    t.innerHTML = `${bg}${langs}<div class="logo"><h1>${tr('title')}</h1><p>${tr('tagline')}</p></div>
      <nav class="tmenu">${h ? `<button class="btn go big" data-t="continue">${tr('continue')}<small>${heroLine(h)} · ${whereAt(h)}</small></button>` : ''}<button class="btn big${h ? '' : ' go'}" data-t="new">${tr('newgame')}</button>
      <div class="row">${h ? `<button class="btn" data-t="saves">${tr('slots')}</button>` : ''}<button class="btn" data-t="settings">${tr('menu')}</button></div><button class="btn" data-t="online">🌍 ${tr('net')}</button>${cloud.ready ? `<button class="btn" data-t="cloud">☁️ ${tr(cloud.on ? 'cl_name' : 'cl_offer')}${cloud.on ? `<small>${cloudLine()}</small>` : ''}</button>` : ''}</nav>
      <p class="credits">${tr('credits')}${cloud.ready ? ` <a href="privacy.html" target="_blank" rel="noopener">${tr('privacy')}</a>` : ''}</p>`;
  } else if (titleView === 'online') {
    const dis = nBusy ? ' disabled' : ''; if (nHero == null || (nHero !== 'new' && !heroes[nHero])) nHero = heroes[last] ? last : 'new';
    const cards = nHero === 'new' ? `<div class="cards mini">${CLASS_ORDER.map((c) => `<button class="ccard${pickCls === c ? ' on' : ''}" data-t="npick:${c}" style="--rc:${CLASSES[c].color}"><canvas width="96" height="96" data-hero="${c}"></canvas><b>${L(CLASSES[c].name)}</b></button>`).join('')}</div>${pickCls ? nameField('data-t') : ''}` : '';
    t.innerHTML = `${bg}${langs}<h2 class="choose">🌍 ${tr('net')}</h2>${nWhy ? `<p class="warn">${tr('nw_' + nWhy)}</p>` : ''}<div class="cinfo sets"><p>${tr('net_join_d')}</p>
      <label class="setrow"><span>${tr('net_code')}</span><input data-in="code" class="codein" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(nCode)}" placeholder="ABCD-EFGH"${dis}></label>${nameRow()}
      <h3>${tr('net_hero')}</h3><div class="row wrap">${order.map((i) => `<button class="btn small${nHero === i ? ' go' : ''}" data-t="nhero:${i}"${dis}>${CLASSES[heroes[i].cls].icon} ${heroName(heroes[i])} · ${tr('level', { n: heroes[i].level })}</button>`).join('')}<button class="btn small${nHero === 'new' ? ' go' : ''}" data-t="nhero:new"${dis}>➕ ${tr('gu_new')}</button></div>${cards}
      <button class="btn go wide" data-t="njoin"${dis}>${tr(nBusy ? 'net_joining' : 'net_go')}</button><p class="hint">${tr('net_own')}</p><p class="hint">${tr('net_ip')} <a href="privacy.html" target="_blank" rel="noopener">${tr('privacy')}</a></p></div><p class="hint sets">${tr('net_how')}</p>${back}`;
  } else if (titleView === 'cloud') {
    const q = cloud.questions[0], dis = cloud.busy ? ' disabled' : '';
    const card = (h, k) => `<div class="save" style="--rc:${CLASSES[h.cls].color}"><canvas width="112" height="112" data-hero="${h.cls}"></canvas><div><small>${tr(k ? 'cl_there' : 'cl_here')}</small><b>${heroName(h)}</b><small>${heroKind(h)}</small>${flames(h.acts)}<p>${played(h.time)}${h.last ? ' · ' + when(h.last) : ''}</p></div><div class="sbtn"><button class="btn go" data-t="clpick:${k}"${dis}>${tr('cl_keep')}</button></div></div>`;
    t.innerHTML = q ? `${bg}${langs}<h2 class="choose">${tr('cl_two')}</h2><p class="warn">${tr('cl_two_same')}</p><div class="slots">${card(q.local, 0)}${card(q.remote, 1)}</div>`
      : `${bg}${langs}<h2 class="choose">☁️ ${tr('cl_name')}</h2><div class="cinfo sets"><p>${tr('cl_text')}</p>${cloud.on ? `<p class="points">${cloud.who ? tr('cl_as', { s: esc(cloud.who) }) + '<br>' : ''}${cloudLine()}</p><button class="btn go wide" data-t="clsync"${dis}>${tr('cl_now')}</button><div class="row wrap"><button class="btn small" data-t="cloff"${dis}>${tr('cl_off')}</button><button class="btn small del" data-t="clerase"${dis}>${tr(sureDel === 'cloud' ? 'slot_sure' : 'cl_erase')}</button></div>` : `${cloud.problem ? `<p class="warn">${tr(cloud.problem === 'login' ? 'cl_closed' : 'cl_' + cloud.problem)}</p>` : ''}<button class="gbtn" data-t="clsync"${dis}>${G_LOGO}<span>${tr(cloud.busy ? 'cl_busy' : 'cl_google')}</span></button>`}<p class="hint"><a href="privacy.html" target="_blank" rel="noopener">${tr('privacy')}</a></p></div>${back}`;
  } else if (titleView === 'saves') {
    t.innerHTML = `${bg}${langs}<h2 class="choose">${tr('slots')}</h2><button class="btn go" data-t="new">➕ ${tr('gu_new')}</button><div class="slots">${order.map((i) => [heroes[i], i]).map(([h, i]) =>
      `<div class="save" style="--rc:${CLASSES[h.cls].color}"><canvas width="112" height="112" data-hero="${h.cls}" data-slot="${i}"></canvas><div>${renaming === i ? `<span class="namebox"><input data-in="rename" data-i="${i}" aria-label="${tr('hero_name')}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(cleanName(h.name))}" placeholder="${tr('hero_noname')}"><button class="btn small go" data-t="named">${tr('hero_ok')}</button></span>` : `<b>${heroName(h)} <button class="pen" data-t="rename:${i}" title="${tr('hero_rename')}" aria-label="${tr('hero_rename')}">✏️</button></b>`}<small>${heroKind(h)}</small>${flames(h.acts)}<p>${h.acts >= 5 ? tr('slot_done') : tr('act', { n: h.acts + 1 }) + (h.maxFloor ? ' · ' + tr('floor', { n: h.maxFloor }) : '')}${h.time ? ' · ' + played(h.time) : ''}</p>${h.last ? `<p class="seen">${when(h.last)}</p>` : ''}</div>${renaming === i ? '' : `<div class="sbtn"><button class="btn go" data-t="load:${i}">${tr('slot_play')}</button><button class="btn small del" data-t="del:${i}">${tr(sureDel === i ? 'slot_sure' : 'slot_del')}</button></div>`}</div>`).join('')}</div>${back}`;
  } else if (titleView === 'settings') {
    const S = A.G.settings;
    t.innerHTML = `${bg}${langs}<h2 class="choose">${tr('menu')}</h2><div class="cinfo sets">${volRow('sound', 'data-t')}${volRow('music', 'data-t')}${['shake', 'calm'].map((k) => `<div class="setrow"><span>${tr(k)}</span><button class="btn${S[k] ? ' go' : ''}" data-t="toggle:${k}">${tr(S[k] ? 'on' : 'off')}</button></div>`).join('')}${A.G.noGl ? '' : `<div class="setrow"><span>${tr('gfx')}</span><button class="btn" data-t="gfx">${tr('gfx_' + (S.gfx || 'auto'))}</button></div>`}<div class="setrow"><span>${tr('fullscreen')}</span><button class="btn" data-t="fs">⛶</button></div><p class="hint">${tr('ctrl_pc')}</p><p class="hint">🎮 ${tr('ctrl_pad')}</p><p class="hint">${tr('ctrl_touch')}</p></div>${back}`;
  } else {
    const cards = CLASS_ORDER.map((c) => `<button class="ccard${pickCls === c ? ' on' : ''}" data-t="pick:${c}" style="--rc:${CLASSES[c].color}"><canvas width="96" height="96" data-hero="${c}"></canvas><b>${L(CLASSES[c].name)}</b></button>`).join('');
    const c = pickCls && CLASSES[pickCls];
    const info = c ? `<div class="cinfo"><h3>${c.icon} ${L(c.name)}</h3><p>${L(c.blurb)}</p><div class="cskills">${SKILLS[pickCls].map((s) => `<span>${sign(s.id)} ${L(s.name)}</span>`).join('')}</div>${nameField('data-t')}${diffRow(pickDiff, 'data-t')}<button class="btn go big" data-t="start">${tr('start')}</button></div>` : '';
    t.innerHTML = `${bg}${langs}<h2 class="choose">${tr('choose')}</h2><div class="cards">${cards}</div>${info}${back}`;
  }
}
const nextGfx = () => { const l = ['auto', 'high', 'lite', 'off']; return l[(l.indexOf(A.G.settings.gfx || 'auto') + 1) % 4]; };
let pickDiff = 1, afterSync = null; // the hero to start with once the player has answered
/** Starts a saved game. With the backup on, both copies are compared first, so nobody plays on with an old one. */
function begin(id) {
  const start = () => { const l = A.slots().heroes, i = l.findIndex((h) => h && h.id === id); if (i < 0) { titleView = 'main'; return renderTitle(); } $('title').hidden = true; $('hud').hidden = false; ui.dirty = true; cache.clear(); A.continueGame(i); };
  if (!cloud.on || (cloud.synced && cloud.problem !== 'newer') || navigator.onLine === false) return start();
  cloud.sync().then((ok) => { if (ok) return start(); afterSync = id; titleView = 'cloud'; renderTitle(); }).catch(() => { start(); ui.toast('☁️ ' + tr('cl_later')); });
}
function titleAct(a) {
  const [cmd, arg] = a.split(':'), { heroes, last, free } = A.slots();
  unlockAudio(); sfx('ui');
  if (cmd !== 'del' && cmd !== 'clerase') sureDel = -1; if (cmd !== 'lang') renaming = -1;
  const go = () => { $('title').hidden = true; $('hud').hidden = false; ui.dirty = true; cache.clear(); };
  switch (cmd) {
    case 'lang': A.changeLang(arg); cache.clear(); return renderTitle();
    case 'new': pickCls = null; typedName = false; titleView = 'pick'; renderTitle(); $('title').scrollTop = 0; return;
    case 'dice': suggest(pickCls, true); return renderTitle();
    case 'rename': { renaming = +arg; renderTitle(); const i = $('title').querySelector('[data-in=rename]'); if (i) { i.focus(); i.select(); } return; }
    case 'named': renaming = -1; return renderTitle();
    case 'back': titleView = 'main'; nCode = nWhy = ''; if (nBusy) A.net.close(); nBusy = false; return renderTitle();
    case 'online': nWhy = ''; pickCls = null; typedName = false; titleView = 'online'; return renderTitle();
    case 'nhero': nHero = arg === 'new' ? 'new' : +arg; nWhy = ''; return renderTitle();
    case 'npick': pickCls = arg; suggest(arg); nWhy = ''; return renderTitle();
    case 'njoin': return void joinRoom();
    case 'vol': A.setVol(arg, +a.split(':')[2]); return renderTitle();
    case 'diff': pickDiff = +arg; return renderTitle();
    case 'saves': case 'settings': titleView = cmd; return renderTitle();
    case 'toggle': A.setSetting(arg, !A.G.settings[arg]); return renderTitle();
    case 'gfx': A.setSetting('gfx', nextGfx()); return renderTitle();
    case 'fs': return fullscreen();
    case 'pick': pickCls = arg; suggest(arg); renderTitle(); { const b = $('title').querySelector('.cinfo'); if (b) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return;
    case 'del': if (sureDel !== +arg) { sureDel = +arg; return renderTitle(); } sureDel = -1; A.deleteSlot(+arg); if (!A.slots().heroes.some(Boolean)) titleView = 'main'; return renderTitle();
    case 'continue': return begin(heroes[last].id);
    case 'load': return begin(heroes[+arg].id);
    case 'cloud': titleView = 'cloud'; cloud.prepare().catch(() => {}); return renderTitle();
    case 'clsync': cloud.sync().then((ok) => { if (!ok) { titleView = 'cloud'; renderTitle(); } }).catch(() => {}); return;
    case 'clpick': cloud.answer(arg === '1').then((ok) => { if (ok && afterSync) { const id = afterSync; afterSync = null; begin(id); } else renderTitle(); }).catch(() => { afterSync = null; renderTitle(); }); return;
    case 'cloff': return cloud.off();
    case 'clerase': if (sureDel !== 'cloud') { sureDel = 'cloud'; return renderTitle(); } sureDel = -1; cloud.erase().catch(() => {}); return;
    case 'start': if (pickCls) { go(); A.newGame(pickCls, free, pickDiff, pickName); }
  }
}
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }

/** A small picture of everybody the bone caller can raise. */
const faceOf = new Map();
function guestFace(type) {
  let u = faceOf.get(type); if (u) return u; const k = document.createElement('canvas'); k.width = k.height = 104; const c = k.getContext('2d'); c.lineJoin = c.lineCap = 'round'; c.translate(type === 'skelly' ? 50 : type === 'bhound' ? 42 : 48, type === 'gcrow' ? 92 : 98); c.scale(2, 2);
  drawCreature(c, type, '#fff', 0.7); if (type === 'skelly') wardenGear(c, 0.2, 1, 1, 0); u = k.toDataURL(); faceOf.set(type, u); return u;
}
export function initUI(api) {
  A = api; carveAll(document.body);
  const hold = (el, on, off) => { el.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); on(e); }); if (off) for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, off); };
  const acts = $('actions');
  for (let i = 3; i >= 0; i--) { const b = document.createElement('button'); b.className = 'sk'; b.dataset.i = i; b.innerHTML = `<span></span><i id="cdv${i}"></i><em>${i + 1}</em>`; acts.prepend(b); }
  acts.querySelectorAll('.sk').forEach((b) => hold(b, () => A.cast(+b.dataset.i)));
  hold($('bPot'), () => A.usePotion());
  hold($('bDodge'), () => A.dodge());
  hold($('bAtk'), () => { A.input.atk = true; $('bAtk').classList.add('down'); }, () => { A.input.atk = false; $('bAtk').classList.remove('down'); });
  hold($('prompt'), () => A.interact());
  for (const [id, name] of [['bBag', 'bag'], ['bSkills', 'skills'], ['bBook', 'book'], ['bMenu', 'menu'], ['bHome', 'home']]) $(id).onclick = () => ui.open(name, A.kbSecond());
  buildPlates(hold);
  // mouse and touch belong to one of the two players as well; clicks made by the game itself (controller) are not trusted events and pass
  for (const ev of ['pointerdown', 'click']) document.addEventListener(ev, (e) => { if (!e.isTrusted || !ui.blocking() || ui.allows(A.kbSecond()) || !e.target.closest('#modal, #dialog, #minigame')) return; e.stopPropagation(); e.preventDefault(); if (ev === 'click') ui.busy(); }, true);
  $('modalClose').onclick = () => ui.close();
  $('modal').addEventListener('click', (e) => { if (e.target === $('modal')) return ui.close(); const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act); });
  $('sleep').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset?.act === 'easier') A.setDiff(A.diffNow() - 1); wake(); });
  $('dialog').addEventListener('click', () => nextLine());
  $('storyArt').addEventListener('click', () => { if (st && st.pages[st.i].film) nextStory(); });
  $('storyNext').onclick = () => nextStory(); $('storySkip').onclick = () => { sfx('ui'); endStory(); };
  $('title').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) titleAct(b.dataset.t); });
  document.addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  document.addEventListener('input', (e) => { const k = e.target.dataset.in; if (k === 'code') nCode = e.target.value; else if (k === 'name') A.G.settings.nick = e.target.value; else if (k === 'hero') { pickName = e.target.value; typedName = !!pickName.trim(); } });
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.in; if (k === 'name') A.setSetting('nick', cleanName(e.target.value)); else if (k === 'rename') A.renameSlot(+e.target.dataset.i, e.target.value); else if (k === 'me') { A.rename(e.target.value); e.target.value = A.lead().name; } });
  document.addEventListener('pointerdown', () => { held = true; }, true); for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => setTimeout(() => { held = false; }, 30), true);
  const invited = () => { const c = readCode((location.hash.match(/room=.+/i) || [''])[0]); if (!c) return; nCode = showCode(c); if (!$('title').hidden) { titleView = 'online'; renderTitle(); } }; // somebody came by an invitation
  window.addEventListener('hashchange', invited); invited();
  // a short buzz on every button press on phones
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.target.closest('button') && navigator.vibrate && e.isTrusted) navigator.vibrate(8); }, true);
  // small animated portraits (title parade, class cards, dialog, story)
  lastA = performance.now();
  setInterval(() => {
    animT += 0.05; if (stale && !held) { stale = false; if (panel && (panel !== 'room' || !(document.activeElement && document.activeElement.tagName === 'INPUT'))) { render(); if (document.body.classList.contains('pad') || document.body.classList.contains('keys')) remark($('modal')); } }
    if (!$('title').hidden) $('title').querySelectorAll('canvas[data-hero]').forEach((cv) => { const r = cv.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) drawPortrait(cv, 'hero', cv.dataset.hero, animT, cv.dataset.slot ? (shown[cv.dataset.slot] || {}).equip : null, !cv.dataset.slot); });
    if (panel === 'board') $('modal').querySelectorAll('canvas[data-mob]').forEach((cv) => drawMugshot(cv, ENEMIES[cv.dataset.mob], animT));
    if (panel === 'join') $('modal').querySelectorAll('canvas[data-hero]').forEach((cv) => drawPortrait(cv, 'hero', cv.dataset.hero, animT, null));
    const P = A.getP(), dt = Math.min(0.2, (performance.now() - lastA) / 1000); lastA = performance.now(); sceneT += dt;
    if (!$('title').hidden) { const bg = $('title').querySelector('.bg'), nav = $('title').querySelector('.tmenu'); if (bg) paintScene(bg, 'title', animT * 0.8, { lights: Number(bg.dataset.lights), menu: nav ? nav.offsetTop : 1e9, gfx: gfx() }); }
    if (dlg && P) drawPortrait($('dlgFace'), $('dialog').dataset.who, P.cls, animT, P.equip);
    if (st && P) { const p = st.pages[st.i]; if (typed < L(p).length) { typed += dt * 48; typeOn(); } tickFilm(dt); }
  }, 50);
}
