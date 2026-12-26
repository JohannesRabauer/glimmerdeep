// Glimmerdeep – the Dark remembers: whoever brings a hero down gets a name, a promotion and an opinion of itself. (Pure, testable in Node.)
import { ENEMIES } from './data.js';

const l = (de, en) => ({ de, en });
export const NAMES = [
  l('Knirsch', 'Gnash'), l('Der alte Zwick', 'Old Nipper'), l('Schnapp', 'Snatch'), l('Frau Beißinger', 'Mrs Bitewell'), l('Pech', 'Bad Luck'), l('Grummel', 'Grumble'), l('Onkel Aua', 'Uncle Ouch'), l('Klaue', 'Claw'),
  l('Das Fräulein Gram', 'Miss Woe'), l('Rumms', 'Thud'), l('Stiller Holger', 'Quiet Howard'), l('Ratzeputz', 'Clean Sweep'), l('Der Neue', 'The New One'), l('Gerda', 'Gertrude'), l('Zappenduster', 'Lights Out'), l('Sense', 'Curtains'),
];
/** By the number of times it has won. Nothing is as good for a career as a fallen hero. */
export const RANKS = [l('frisch befördert', 'newly promoted'), l('jetzt mit eigenem Büro', 'now with an office'), l('Abteilungsleitung', 'head of department'), l('Mitglied der Geschäftsführung', 'member of the board'), l('steht in den Liedern', 'sung about')];
const MEET = [
  [l('Du? Ich hab dich doch schon mal umgehauen.', 'You? I’m sure I knocked you over once already.'), l('Ach, mein Beförderungsgrund!', 'Ah, the reason for my promotion!'), l('Ich hab den anderen von dir erzählt. Sie haben gelacht.', 'I told the others about you. They laughed.'), l('Diesmal hab ich Publikum mitgebracht.', 'I’ve brought an audience this time.')],
  [l('Zweimal schon. Wir sollten uns duzen.', 'Twice now. We should be on first-name terms.'), l('Von deinem letzten Besuch hab ich mir einen Stuhl gekauft.', 'Your last visit bought me a chair.'), l('Du bist gut für mich. Wirklich.', 'You’re good for me. Truly.')],
  [l('Ich hab einen Kalender. Da stehst nur du drin.', 'I keep a calendar. You’re the only thing in it.'), l('Meine Mutter fragt schon nach dir.', 'My mother has started asking after you.'), l('Sollen wir einen festen Termin ausmachen?', 'Shall we make this a regular appointment?')],
];
const LAST = [l('Das gibt einen Eintrag in die Akte.', 'This is going on my record.'), l('Und das kurz vor der Pause.', 'And right before my break, too.'), l('Sag den anderen, es waren mehrere.', 'Tell the others there were several of you.'), l('Ich will mit der Leitung sprechen.', 'I want to speak to the management.'), l('Na gut. Unentschieden.', 'Fine. Call it a draw.')];

const any = (a) => a[Math.floor(Math.random() * a.length)];
/** What is saved with a hero: { t: kind, i: name, n: how often it has won, f: floor }. Anything that does not look like that is dropped. */
export function cleanGrudge(g) {
  if (!g || typeof g !== 'object' || !Object.hasOwn(ENEMIES, g.t) || ENEMIES[g.t].prop || ENEMIES[g.t].yard) return null; const int = (v, a, b) => (Number.isInteger(v) ? Math.max(a, Math.min(b, v)) : a);
  return { t: g.t, i: int(g.i, 0, NAMES.length - 1), n: int(g.n, 1, 99), f: int(g.f, 1, 9999) };
}
export const newGrudge = (type, f) => ({ t: type, i: Math.floor(Math.random() * NAMES.length), n: 1, f });
export const nameOf = (g) => NAMES[g.i];
export const rankOf = (g) => RANKS[Math.min(RANKS.length, g.n) - 1];
export const greeting = (g) => any(MEET[Math.min(MEET.length, g.n) - 1]);
export const lastWords = () => any(LAST);
/** The promotion: more health and a trait, but never a harder blow. Whoever has just been beaten should not be punished for it, only teased. */
export function promote(e, g, mods) {
  const was = e.elite; e.nem = g; e.elite = true; if (!was) e.r *= 1.35; if (!e.mod) e.mod = any(mods);
  e.maxHp = Math.round(e.maxHp * (was ? 1.25 : 2.6) * (1 + 0.12 * Math.min(5, g.n - 1))); e.hp = e.maxHp; return e;
}
/** Does it turn up on this floor? On its own always; further down every second time, and nobody waits for longer than three floors. */
export const turnsUp = (g, f) => f === g.f || (f > g.f && (f - g.f >= 3 || Math.random() < 0.5));
