// Glimmerdeep – synthesized sound effects, recorded voices (takes.js) and a dark generated ambience.
import { THEMES, band } from './music.js';
import { utter } from './voices.js';
import { take, loadTakes } from './takes.js';
import { SKILL, WEAPON, BODY } from './clangour.js';
import { LEVEL } from './levels.js';
let ac = null, master = null, wet = null, musicGain = null, fade = null;
export const audio = { sound: true, music: true, set: null };
let musicTimer = null, step = 0;

function ensure() {
  if (ac) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.5; plumb();
  musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(ac.destination);
  fade = ac.createGain(); fade.connect(musicGain); setVolume(audio.set || audio);
  return true;
}
/** Everything passes a limiter, so ten things at once do not crackle; a part of it goes through the hall of the place. */
function plumb() {
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 7; lim.attack.value = 0.003; lim.release.value = 0.16; master.connect(lim); lim.connect(ac.destination);
  const n = Math.round(ac.sampleRate * 1.5), buf = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = buf.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { const q = i / n; s += (Math.random() * 2 - 1 - s) * (0.55 - 0.4 * q); d[i] = s * (1 - q) ** 3.2; } }
  const hall = ac.createConvolver(); hall.buffer = buf; wet = ac.createGain(); wet.gain.value = 0.14; master.connect(wet); wet.connect(hall); hall.connect(lim);
}
export function unlockAudio() { if (ensure() && ac.state === 'suspended') ac.resume(); startMusic(); if (ac) loadTakes(ac); }

let bus = null; // where a sound goes on its way out: for named sounds a tap that brings them all to the loudness they should have
function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0, out = bus || master) {
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.02);
}
/** A burst of filtered noise: impacts, swings, flames. */
let noiseBuf = null;
function noise(dur, freq, vol = 0.2, type = 'lowpass', slide = 1, delay = 0, out = bus || master) {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = ac.currentTime + delay, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf; src.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t0); if (slide !== 1) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(out); src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
}
const last = {}; let quiet = 0, hush = 0;
const tap = (name) => { const g = ac.createGain(); g.gain.value = LEVEL[name] || (LEVEL[name.replace('.idle', '.see')] || 1) * 0.4; g.connect(master); return g; };
/** Names with a dot: s.fire (a skill), w.knight (a swing), b.stone (what was hit), v.rat.die (a monster), h.monk.ow (a hero). */
function named(name, now) {
  const [k, a, b] = name.split('.'), own = (o) => (Object.hasOwn(o, a) ? o[a] : null);
  if (k === 's' || k === 'w' || k === 'b') { const f = own(k === 's' ? SKILL : k === 'w' ? WEAPON : BODY); if (f) { bus = tap(name); try { f(tone, noise, Math.random()); } finally { bus = null; } } else if (k === 's') sfx('skill'); return; }
  // one voice at a time is a monster, eight are a railway station
  const must = b === 'die' || b === 'dead' || b === 'big' || b === 'ouch', hero = k === 'h'; if (now < (hero ? hush : quiet) && !must) return;
  const who = hero ? 'h_' + a : a, d = take(ac, master, who, b) || utter(ac, tap(name), who, b); if (hero) hush = now + d + (b === 'ho' ? 1.1 : 0.35); else quiet = now + Math.min(0.5, d * 0.6);
}
export function sfx(name) {
  if (!audio.sound || !ensure() || (ac.state !== 'running' && !trial)) return;
  const now = ac.currentTime;
  if (last[name] && now - last[name] < 0.045) return;
  last[name] = now; if (name.includes('.')) return named(name, now);
  if (LEVEL[name]) { bus = tap(name); try { plain(name); } finally { bus = null; } } else plain(name);
}
function plain(name) {
  const r = Math.random();
  switch (name) {
    case 'hit': noise(0.1, 1100 + r * 700, 0.3, 'lowpass', 0.25); tone(95 + r * 30, 0.1, 'square', 0.16, 0.45); tone(60, 0.09, 'sine', 0.3, 0.6); break;
    case 'tick': noise(0.05, 1800 + r * 600, 0.08, 'bandpass', 0.5); break;
    case 'slam': noise(0.2, 260, 0.45, 'lowpass', 0.4); tone(52, 0.25, 'sine', 0.5, 0.5); break;
    case 'thud': noise(0.1, 200, 0.2, 'lowpass', 0.5); tone(70, 0.1, 'sine', 0.2, 0.6); break;
    case 'break': noise(0.16, 2600, 0.22, 'highpass', 0.6); noise(0.12, 500, 0.2, 'lowpass', 0.4); break;
    case 'freeze': tone(1800, 0.25, 'triangle', 0.1, 0.5); noise(0.25, 5200, 0.1, 'highpass', 0.6); break;
    case 'shatter': noise(0.3, 4200, 0.3, 'highpass', 0.5); tone(2400, 0.12, 'triangle', 0.1, 0.4); tone(1500, 0.2, 'triangle', 0.08, 0.5, 0.05); break;
    case 'streak': tone(165, 0.5, 'sawtooth', 0.14, 1); tone(247, 0.5, 'sawtooth', 0.12, 1, 0.07); tone(330, 0.6, 'triangle', 0.18, 1, 0.14); break;
    case 'crit': noise(0.2, 3200, 0.4, 'lowpass', 0.12); tone(80, 0.25, 'sawtooth', 0.28, 0.45); tone(48, 0.3, 'sine', 0.5, 0.6); tone(1500, 0.12, 'triangle', 0.1, 0.5, 0.01); break;
    case 'shoot': noise(0.1, 2400 + r * 800, 0.12, 'bandpass', 0.4); tone(420 + r * 60, 0.07, 'triangle', 0.06, 0.5); break;
    case 'swing': noise(0.13, 700, 0.16, 'bandpass', 4); break;
    case 'poof': noise(0.26, 800, 0.34, 'lowpass', 0.18); tone(100, 0.24, 'sine', 0.3, 0.4); noise(0.12, 2400, 0.12, 'bandpass', 0.4, 0.02); break;
    case 'hurt': noise(0.14, 500, 0.3, 'lowpass', 0.4); tone(130, 0.2, 'sawtooth', 0.16, 0.5); break;
    case 'gold': tone(1500, 0.05, 'triangle', 0.07); tone(2100, 0.09, 'triangle', 0.07, 1, 0.045); break;
    case 'item': tone(440, 0.1, 'triangle', 0.16); tone(660, 0.1, 'triangle', 0.16, 1, 0.08); tone(880, 0.25, 'triangle', 0.14, 1, 0.16); break;
    case 'potion': noise(0.25, 1200, 0.1, 'bandpass', 2); tone(300, 0.22, 'sine', 0.16, 1.6); break;
    case 'skill': noise(0.25, 400, 0.18, 'bandpass', 6); tone(220, 0.25, 'sawtooth', 0.08, 2); break;
    case 'ui': noise(0.03, 3000, 0.1, 'highpass'); tone(240, 0.05, 'square', 0.05, 0.7); break;
    case 'no': tone(110, 0.12, 'square', 0.09, 0.8); break;
    case 'chest': noise(0.2, 300, 0.2, 'lowpass', 3); tone(330, 0.12, 'triangle', 0.16, 1, 0.1); tone(495, 0.3, 'triangle', 0.16, 1, 0.2); break;
    case 'level': // a deep hit, a roar of fire rising, then a held power chord with a bright ring on top
      tone(70, 0.9, 'sine', 0.5, 0.45); noise(0.35, 300, 0.4, 'lowpass', 0.3); noise(1.1, 250, 0.22, 'bandpass', 14, 0.05);
      [110, 165, 220, 277, 330].forEach((f, i) => { tone(f, 1.5, 'sawtooth', 0.07, 1, 0.22 + i * 0.05); tone(f * 2, 1.5, 'triangle', 0.1, 1, 0.22 + i * 0.05); });
      tone(880, 1.2, 'sine', 0.14, 1, 0.5); tone(1320, 1.4, 'sine', 0.1, 1, 0.62); tone(1760, 1.6, 'sine', 0.07, 1, 0.74); noise(0.9, 6000, 0.07, 'highpass', 1, 0.5); break;
    case 'quake': noise(0.5, 170, 0.6, 'lowpass', 0.35); tone(46, 0.55, 'sine', 0.6, 0.55); tone(31, 0.7, 'sine', 0.45, 0.8, 0.03); noise(0.45, 900, 0.1, 'bandpass', 0.4, 0.09); break;
    case 'roar': tone(92, 0.95, 'sawtooth', 0.26, 0.5); tone(97, 0.95, 'sawtooth', 0.22, 0.48); tone(61, 1.0, 'square', 0.12, 0.6); noise(0.95, 520, 0.36, 'bandpass', 0.45); noise(0.5, 1500, 0.1, 'bandpass', 0.5, 0.06); break;
    case 'paw': noise(0.17, 420, 0.3, 'bandpass', 3); tone(84, 0.16, 'sawtooth', 0.12, 0.6); break;
    case 'gust': noise(0.5, 260, 0.34, 'bandpass', 5); noise(0.4, 1400, 0.1, 'bandpass', 0.4, 0.1); tone(58, 0.3, 'sine', 0.3, 0.6); break;
    case 'inhale': noise(0.42, 1500, 0.2, 'bandpass', 0.25); break;
    case 'raise': noise(0.55, 240, 0.32, 'lowpass', 2.2); tone(54, 0.6, 'sawtooth', 0.12, 1.6); for (let i = 0; i < 4; i++) noise(0.05, 1700 + r * 900, 0.16, 'bandpass', 0.6, 0.08 + i * 0.09); break;
    case 'order': tone(98, 0.4, 'sawtooth', 0.16, 1.5); tone(147, 0.4, 'sawtooth', 0.12, 1.5, 0.03); noise(0.3, 350, 0.2, 'bandpass', 3); break;
    case 'wail': tone(620, 0.9, 'sawtooth', 0.07, 0.42); tone(655, 0.9, 'triangle', 0.12, 0.4); noise(0.9, 900, 0.2, 'bandpass', 0.35); tone(70, 0.6, 'sine', 0.25, 0.6); break;
    case 'thunder': noise(0.12, 5200, 0.42, 'highpass', 0.4); noise(1.1, 320, 0.5, 'lowpass', 0.2, 0.04); tone(40, 0.9, 'sine', 0.5, 0.6, 0.03); break;
    case 'ice': noise(0.35, 4600, 0.18, 'highpass', 0.7); for (let i = 0; i < 5; i++) tone(1500 + i * 260 + r * 200, 0.12, 'triangle', 0.07, 0.7, i * 0.035); tone(70, 0.3, 'sine', 0.3, 0.6); break;
    case 'clang': tone(720, 0.35, 'square', 0.06, 0.96); tone(1130, 0.45, 'triangle', 0.11, 0.98); noise(0.08, 3200, 0.2, 'highpass', 0.6); break;
    case 'boss': tone(55, 1.2, 'sawtooth', 0.3, 0.7); tone(58, 1.2, 'sawtooth', 0.25, 0.7); noise(1, 200, 0.3, 'lowpass', 0.5); break;
    case 'win': [220, 330, 440, 554, 660].forEach((f, i) => { tone(f, 0.7, 'triangle', 0.18, 1, i * 0.14); tone(f / 2, 0.7, 'sawtooth', 0.06, 1, i * 0.14); }); break;
    case 'sleep': tone(110, 1.4, 'sawtooth', 0.24, 0.4); tone(82, 1.6, 'sine', 0.3, 0.5, 0.1); noise(1.2, 400, 0.25, 'lowpass', 0.2); break; // death
    case 'stairs': noise(0.3, 300, 0.2, 'lowpass', 0.5); tone(98, 0.5, 'triangle', 0.2, 0.7); break;
  }
}

// the weather: rain and wind are two endless streams of noise, drops and thunder come on top
let sky = null, skyT = 0, skyTimer = null;
const DRY = { rain: 0, wind: 0, drip: 0, fire: 0, room: 0.14 };
/** What the air of a place sounds like: rain 0 to 1.7, wind 0 to 1, drip and fire 0 to 1, room: how much it echoes. Whoever wants it has to say so again and again; two seconds of silence and it stops. */
export function weatherSound(w) {
  if (!ac || ac.state !== 'running') return; skyT = performance.now(); sky ||= streams(); sky.want = { ...DRY, ...w }; blow(); skyTimer ||= setInterval(blow, 180);
}
function streams() {
  const loop = (type, freq, q, out) => { const n = ac.sampleRate * 3, buf = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = buf.getChannelData(k); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(0, Math.random() * 2); return { f, g }; };
  return { hiss: loop('bandpass', 5200, 0.35, master), patter: loop('bandpass', 1150, 0.6, master), rumble: loop('lowpass', 240, 0.4, master), wind: loop('bandpass', 330, 1.6, master), howl: loop('bandpass', 720, 7, master), want: DRY };
}
function blow() {
  if (!sky || ac.state !== 'running') return; const w = performance.now() - skyT > 2000 || document.hidden ? DRY : sky.want, t = ac.currentTime, on = audio.sound ? 1 : 0, set = (p, v, k = 0.5) => p.setTargetAtTime(v, t, k);
  const r = w.rain * on, gust = 0.55 + 0.45 * Math.sin(t * 0.31) * Math.sin(t * 0.83 + 1), a = w.wind * on * gust;
  set(sky.hiss.g.gain, 0.05 * r); set(sky.patter.g.gain, 0.075 * r); set(sky.rumble.g.gain, 0.1 * r); set(sky.wind.g.gain, 0.3 * a); set(sky.howl.g.gain, 0.16 * a * a); set(sky.wind.f.frequency, 240 + 260 * gust, 0.8); set(sky.howl.f.frequency, 480 + 520 * gust, 0.9); set(wet.gain, w.room, 0.6);
  if (!on) return; for (let i = 0; i < 3; i++) if (Math.random() < r * 0.5) noise(0.012 + Math.random() * 0.02, 1500 + Math.random() * 3800, 0.05 + Math.random() * 0.07, 'bandpass', 0.6, Math.random() * 0.18);
  if (Math.random() < w.drip * 0.09) { const f = 700 + Math.random() * 900; tone(f, 0.07, 'sine', 0.05, 1.7); tone(f * 1.5, 0.05, 'sine', 0.02, 1.6, 0.11); }
  if (Math.random() < w.fire * 0.4) noise(0.015, 1800 + Math.random() * 2600, 0.07, 'bandpass', 0.6);
}
/** Lightning was seen; k: how near. The thunder needs a moment to get here. */
export function thunder(k = 1) {
  if (!audio.sound || !ac || ac.state !== 'running') return; const d = 0.35 + (1 - k) * 1.6 + Math.random() * 0.7; if (k > 0.7) noise(0.18, 3200, 0.16, 'bandpass', 0.3, d);
  for (let i = 0; i < 5; i++) noise(0.9 + Math.random() * 1.3, 210 - i * 22, 0.42 * k * (1 - i * 0.12), 'lowpass', 0.45, d + 0.06 + i * (0.22 + Math.random() * 0.3)); tone(38, 2.2, 'sine', 0.3 * k, 0.7, d);
}
/** For the test sheet: plays into another context, e.g. one that only calculates. */
let trial = false;
export function audioInto(ctx) { trial = true; const was = [ac, master, wet, noiseBuf]; ac = ctx; noiseBuf = null; master = ac.createGain(); master.gain.value = 0.5; plumb(); quiet = hush = 0; for (const k in last) delete last[k]; return { go(name) { quiet = hush = 0; delete last[name]; name.includes('.') ? named(name, ac.currentTime) : sfx(name); }, end() { trial = false; [ac, master, wet, noiseBuf] = was; quiet = hush = 0; } }; }

// music: which piece plays depends on the place; see music.js
let piece = 'title', next = 0, play = null;
/** Changes the piece. The old one fades out within a breath. */
export function setMusic(id) {
  if (id === piece || !THEMES[id]) return; piece = id; if (!ac) return;
  const g = fade.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.0001, t + 0.5); g.setValueAtTime(0.0001, t + 0.75); g.linearRampToValueAtTime(1, t + 1.1); step = 0; next = t + 0.75;
}
export const musicNow = () => piece;
/** Takes over the settings: volume from 0 to 10, or off. */
export function setVolume(s) {
  audio.sound = s.sound; audio.music = s.music; if (!ac) return; const t = ac.currentTime;
  master.gain.setTargetAtTime(0.5 * loud(s.soundVol), t, 0.02); musicGain.gain.setTargetAtTime(s.music ? 0.3 * loud(s.musicVol) : 0, t, 0.05);
}
const loud = (v) => ((v ?? 8) / 8) ** 1.6;
function startMusic() {
  if (musicTimer || !ac) return; play = band(ac, fade); next = ac.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!audio.music || ac.state !== 'running' || document.hidden) { next = 0; return; }
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) { play(THEMES[piece], step++, next); next += 15 / THEMES[piece].bpm; }
  }, 100);
}
