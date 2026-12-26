// Glimmerdeep – duty slips: before every floor of the Abyss a hero may sign one of three, each a gift with a nuisance attached. They add up until the hero goes home. (Pure, testable in Node.)
const l = (de, en) => ({ de, en });
/** hp, dmg, xp, gold, luck work like a difficulty (see MODES); my*: what it does to the hero; the rest are switches game.js asks for. */
export const SLIPS = {
  overtime: { icon: 'u_gear', name: l('Überstunden', 'Overtime'), plus: l('40 % mehr Erfahrung', '40 % more experience'), minus: l('Gegner halten 30 % mehr aus', 'Enemies have 30 % more health'), xp: 1.4, hp: 1.3 },
  hazard: { icon: 'insult', name: l('Gefahrenzulage', 'Hazard Pay'), plus: l('Deutlich bessere Funde', 'Much better finds'), minus: l('Gegner schlagen 20 % härter zu', 'Enemies hit 20 % harder'), luck: 0.35, dmg: 1.2 },
  nose: { icon: 'debt', name: l('Goldene Nase', 'Golden Nose'), plus: l('Doppeltes Gold', 'Double gold'), minus: l('Auf jeder Ebene wartet ein Dieb', 'A thief waits on every floor'), gold: 2, thief: 1 },
  understaffed: { icon: 'head', name: l('Personalmangel', 'Short-Staffed'), plus: l('Ein Drittel weniger Gegner', 'A third fewer enemies'), minus: l('Wer noch da ist, ist oft ein Anführer', 'Whoever still shows up is often a champion of their kind'), few: 1 },
  outing: { icon: 'herd', name: l('Betriebsausflug', 'Company Outing'), plus: l('25 % mehr Gold und Erfahrung', '25 % more gold and experience'), minus: l('Alle haben jemanden mitgebracht', 'Everybody has brought somebody along'), gold: 1.25, xp: 1.25, more: 1 },
  candles: { icon: 'u_candle', name: l('Rauchverbot', 'No Open Flames'), plus: l('20 % mehr Erfahrung, bessere Funde', '20 % more experience, better finds'), minus: l('In den Gängen ist das Licht aus', 'The lights are out in the corridors'), xp: 1.2, luck: 0.2, dark: 1 },
  glass: { icon: 'ninja1', name: l('Volles Risiko', 'All In'), plus: l('Du schlägst 35 % härter zu', 'You hit 35 % harder'), minus: l('Du hast ein Viertel weniger Leben', 'You have a quarter less health'), myDmg: 1.35, myHp: 0.75 },
  padded: { icon: 'lid', name: l('Arbeitsschutz', 'Health and Safety'), plus: l('30 % mehr Leben', '30 % more health'), minus: l('Du triffst 12 % schwächer', 'You hit 12 % weaker'), myHp: 1.3, myDmg: 0.88 },
  boots: { icon: 'u_boot', name: l('Dienstschuhe', 'Company Boots'), plus: l('Du läufst 15 % schneller', 'You run 15 % faster'), minus: l('Die anderen haben sie auch', 'So does everybody else'), myMove: 15, fast: 1.15 },
  dry: { icon: 'u_potion', name: l('Trockene Baustelle', 'Dry Office'), plus: l('15 % mehr kritische Treffer', '15 % more critical hits'), minus: l('Heiltränke heilen nur halb so viel', 'Potions heal only half as much'), myCrit: 15, dry: 1 },
  print: { icon: 'u_scroll', name: l('Kleingedrucktes', 'Small Print'), plus: l('Zwei Zettel auf einmal', 'Two slips at once'), minus: l('Welche, steht im Kleingedruckten', 'Which ones is in the small print'), print: 1 },
};
export const IDS = Object.keys(SLIPS);
export const cleanSlips = (v) => (Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string' && Object.hasOwn(SLIPS, id) && !SLIPS[id].print))] : []);
/** Three that are not signed yet, or as many as there are. */
export function offer(have, rnd = Math.random) { const l0 = IDS.filter((id) => !have.includes(id)).map((id) => [rnd(), id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), real = l0.filter((id) => !SLIPS[id].print); return real.length < 2 ? real : l0.slice(0, 3); }
/** What is signed after choosing this one. */
export function sign(have, id, rnd = Math.random) {
  if (!Object.hasOwn(SLIPS, id) || have.includes(id)) return have; if (!SLIPS[id].print) return [...have, id];
  let out = have; for (let i = 0; i < 2; i++) { const l0 = IDS.filter((q) => !SLIPS[q].print && !out.includes(q)); if (l0.length) out = [...out, l0[Math.floor(rnd() * l0.length)]]; } return out;
}
export const has = (have, k) => !!have && have.some((id) => SLIPS[id]?.[k]);
export const times = (have, k) => (have || []).reduce((a, id) => a * (SLIPS[id]?.[k] || 1), 1);
export const plus = (have, k) => (have || []).reduce((a, id) => a + (SLIPS[id]?.[k] || 0), 0);
/** What a hero earns adds up instead of multiplying, or ten slips would be worth more than the whole campaign. */
const extra = (have, k) => 1 + (have || []).reduce((a, id) => a + ((SLIPS[id]?.[k] || 1) - 1), 0);
/** The difficulty the player has chosen, with the signed slips on top. */
export const fuse = (m, have) => ({ ...m, hp: m.hp * times(have, 'hp'), dmg: m.dmg * times(have, 'dmg'), xp: m.xp * extra(have, 'xp'), gold: m.gold * extra(have, 'gold'), luck: m.luck + plus(have, 'luck') });
