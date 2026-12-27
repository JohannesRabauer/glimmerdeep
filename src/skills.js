// Glimmerdeep – the second half of every hero's skills, and the runes. Pure data, testable in Node.
// Every hero knows eight skills and carries four. Every skill takes one of four runes, and a rune does not polish
// a skill, it turns it into something else: set = replace values, mul = multiply, add = add. `type` and `v` decide
// which piece of code in powers.js (or the big switch in game.js) runs it.
const sk = (id, icon, unlock, cost, cd, type, de, en, dde, den, o = {}) => ({ id, icon, unlock, cost, cd, type, name: { de, en }, desc: { de: dde, en: den }, ...o });
const r = (de, en, dde, den, mod) => ({ name: { de, en }, desc: { de: dde, en: den }, ...mod });
const TURN = Math.PI * 2;

/** Slots open one after the other; the first skills fill them by themselves. */
export const SLOT_LEVEL = [1, 2, 5, 8];
/** So many levels after the skill itself its runes turn up. */
export const RUNE_AFTER = [2, 5, 9, 14];
export const runeLevel = (s, n) => s.unlock + RUNE_AFTER[n - 1];

export const EXTRA = {
  necro: [
    sk('teeth', '🦷', 3, 22, 3.5, 'shot', 'Klappergebiss', 'Chattering Teeth', 'Fünf Gebisse ohne Besitzer hüpfen los und suchen sich selbst jemanden zum Reinbeißen.', 'Five sets of teeth without an owner hop off and find somebody to bite on their own.', { count: 5, spread: 2.6, mult: 0.75, speed: 7, seek: 7, life: 2.6, pierce: 2, re: 0.4, vis: 'teeth', color: '#f4ecd8', size: 0.22, knock: 0.2 }),
    sk('strings', '🎭', 6, 32, 11, 'charm', 'Marionettenfäden', 'Puppet Strings', 'Ein Gegner hängt plötzlich an deinen Fäden und kämpft für dich. Wenn du loslässt, sackt er übel zusammen.', 'One enemy finds itself on your strings and fights for you. When you let go, it drops hard.', { n: 1, dur: 6, mult: 1.5, color: '#c99bff' }),
    sk('coffin', '⚰️', 11, 30, 8, 'drop', 'Sarg frei Haus', 'Coffin Delivery', 'Ein Sarg kracht vom Himmel. Er bleibt eine Weile stehen, und Gegner gehen lieber auf ihn los als auf dich.', 'A coffin crashes down from above. It stays for a while, and enemies would rather go for it than for you.', { range: 7, radius: 2, mult: 3, stun: 1.2, dur: 4 }),
    sk('dance', '💃', 15, 40, 14, 'dance', 'Totentanz', 'Dance of the Dead', 'Rund um dich beginnt der Boden zu spielen, und alles muss tanzen. Wer tanzt, schlägt nicht zu, aber jeder Takt tut weh.', 'The floor around you strikes up a tune and everything has to dance. Dancers can’t hit you, and every beat hurts them.', { radius: 3.4, dur: 4, mult: 0.62 }),
  ],
  knight: [
    sk('anvil', '⛓️', 3, 26, 8, 'orbit', 'Amboss an der Kette', 'Anvil on a Chain', 'Du schwingst einen Amboss um dich herum. Er fragt nicht, wer da steht.', 'You swing an anvil around you. It doesn’t ask who is in the way.', { count: 1, orad: 1.45, ospd: 5.2, dur: 4.2, mult: 1.35, knock: 1.7, size: 0.5, vis: 'anvil', color: '#ffcf9a', chain: 1 }),
    sk('strip', '👕', 6, 24, 12, 'strip', 'Rüstung sprengen', 'Blow the Armour', 'Deine Rüstung fliegt in Stücken davon und trifft alles ringsum. Danach bist du schnell und leicht, aber auch schlecht geschützt.', 'Your armour flies off in pieces and hits everything around. Afterwards you are light and fast, and rather badly protected.', { count: 14, mult: 1.6, speed: 10, dur: 6, buff: { haste: 0.4, speed: 0.3, vuln: 0.3 }, knock: 0.8, el: null }),
    sk('insult', '🗯️', 11, 20, 13, 'taunt', 'Beleidigung', 'Insult', 'Du sagst etwas über ihre Mütter. Alle in Hörweite stürzen sich auf dich, und je mehr es sind, desto härter schlägst du zu.', 'You say something about their mothers. Everyone in earshot goes for you, and the more there are, the harder you hit.', { radius: 6.5, dur: 7, per: 0.09, mult: 0.8 }),
    sk('bridge', '🌉', 15, 38, 10, 'bridge', 'Zugbrücke', 'Drawbridge', 'Vor dir fällt eine Zugbrücke herunter. Eine echte, aus Eiche, mit Beschlägen.', 'A drawbridge drops in front of you. A real one, oak, with iron fittings.', { len: 6.5, wide: 1.15, mult: 3.6, stun: 0.9 }),
  ],
  monk: [
    sk('tea', '🫖', 3, 24, 11, 'tea', 'Teezeremonie', 'Tea Ceremony', 'Du stellst eine Kanne auf. In ihrem Dampf heilen deine Wunden, Gegner verbrühen sich daran.', 'You set down a teapot. Its steam closes your wounds and scalds your enemies.', { radius: 2.6, dur: 6, mult: 0.42, heal: 0.03 }),
    sk('pass', '🤫', 6, 22, 5, 'pass', 'Stille Post', 'Pass It On', 'Ein Schlag, der weitergesagt wird. Er springt von Gegner zu Gegner und wird jedes Mal schlimmer.', 'A blow that gets passed on. It jumps from enemy to enemy, and gets worse with every telling.', { hops: 6, mult: 1.05, step: 0.22, range: 7 }),
    sk('head', '🙃', 11, 34, 12, 'float', 'Kopfstand', 'Headstand', 'Du stellst die Welt auf den Kopf. Gegner fallen nach oben und kurz darauf wieder herunter.', 'You turn the world upside down. Enemies fall up, and a moment later they fall back down.', { radius: 3.6, dur: 1.9, mult: 3 }),
    sk('beside', '🧘', 15, 28, 15, 'spirit', 'Außer sich', 'Beside Yourself', 'Dein Körper bleibt sitzen und wird verprügelt, dein Geist zieht los. Am Ende reißt es dich zurück, mitten durch alle hindurch.', 'Your body stays sitting and takes the beating while your spirit sets off. At the end you are yanked back, straight through everyone.', { dur: 5, mult: 2.4, buff: { dmg: 0.35, speed: 0.35 } }),
  ],
  sorc: [
    sk('cloud', '🌩️', 3, 28, 12, 'cloud', 'Wolke an der Leine', 'Cloud on a Leash', 'Eine kleine Gewitterwolke trottet dir hinterher und schlägt nach allem, was dir zu nahe kommt.', 'A small thundercloud trots along behind you and snaps at anything that gets too close.', { n: 1, dur: 9, rate: 0.75, mult: 1.75, range: 5.5, el: 'shock' }),
    sk('die', '🎲', 6, 24, 5, 'dice', 'Wilder Würfel', 'Wild Die', 'Du wirfst einen riesigen Würfel. Bei einer Eins passiert fast nichts. Bei einer Sechs passiert zu viel.', 'You throw an enormous die. Roll a one and hardly anything happens. Roll a six and far too much does.', { range: 7, radius: 2.3, mult: 1.9, n: 1, lo: 1 }),
    sk('frog', '🐸', 11, 34, 16, 'frog', 'Wetterfrosch', 'Weather Frog', 'Ein Frosch mit Diplom. Mit jedem Quaken wechselt er das Wetter: Blitz, Hagel, Feuerregen oder Sonnenschein, der dich heilt.', 'A frog with a diploma. Every croak changes the weather: lightning, hail, raining fire, or sunshine that heals you.', { dur: 11, rate: 1.2, mult: 1.6 }),
    sk('loop', '⏪', 15, 30, 16, 'loop', 'Zeitschleife', 'Time Loop', 'Vier Sekunden lang zählt nichts. Dann stehst du wieder am Anfang, mit dem Leben von vorhin, und ein Teil deines Schadens passiert noch einmal.', 'For four seconds nothing counts. Then you are back where you started, with the health you had, and part of the damage you did happens again.', { dur: 4, radius: 3.4, mult: 1, echo: 0.6 }),
  ],
  shifter: [
    sk('hex', '🐔', 3, 26, 10, 'hex', 'Hühnerfluch', 'Fowl Curse', 'Aus Gegnern werden Hühner. Sie rennen gackernd herum, tun niemandem etwas und stecken Treffer schlecht weg.', 'Enemies turn into chickens. They run around clucking, harm nobody and don’t take hits well.', { range: 6.5, radius: 2.6, dur: 4, mult: 0.8 }),
    sk('hive', '🐝', 6, 28, 11, 'hive', 'Bienenstock', 'Beehive', 'Du wirfst einen Bienenstock. Die Bienen sind schlecht gelaunt und finden jeden.', 'You throw a beehive. The bees are in a foul mood and will find anyone.', { range: 6.5, dur: 6.5, rate: 0.3, mult: 0.62, el: 'poison' }),
    sk('herd', '🐗', 11, 34, 9, 'herd', 'Wilde Jagd', 'Stampede', 'Eine Rotte Geisterkeiler bricht hervor und rennt alles um, was in Blickrichtung steht.', 'A sounder of ghost boars breaks loose and runs down everything in front of you.', { count: 7, wide: 5, speed: 9.5, life: 1.15, mult: 1.7, knock: 2.2, size: 0.42, vis: 'boar', color: '#a8ffb0' }),
    sk('tongue', '👅', 15, 20, 6, 'tongue', 'Froschzunge', 'Frog Tongue', 'Deine Zunge schnappt sich einen Gegner. Du verschluckst ihn und spuckst ihn den anderen vor die Füße.', 'Your tongue snaps up an enemy. You swallow it and spit it out at the feet of the others.', { range: 7.5, mult: 4, radius: 1.8 }),
  ],
  rogue: [
    sk('cards', '🃏', 3, 16, 2.4, 'cards', 'Kartentrick', 'Card Trick', 'Zieh zwei Karten: Herz heilt dich, Pik schneidet tief, Karo bringt Gold, Kreuz betäubt.', 'Draw two cards: hearts heal you, spades cut deep, diamonds pay out, clubs stun.', { count: 2, spread: 0.24, mult: 1.5, speed: 13, vis: 'card', color: '#fff4e0' }),
    sk('jack', '🎁', 6, 24, 8, 'box', 'Springteufel', 'Jack-in-the-Box', 'Eine Kiste mit Kurbel. Sie dudelt so grässlich, dass jeder sie kaputt machen will. Dann springt sie auf.', 'A box with a crank. The tune is so awful that everyone wants to smash it. Then it pops.', { range: 5, fuse: 2.2, radius: 2.5, mult: 4, knock: 1.6 }),
    sk('debt', '🧾', 11, 22, 9, 'debt', 'Schuldschein', 'IOU', 'Ein Gegner steht bei dir in der Kreide. Nach fünf Sekunden zahlt er drei Viertel von allem, was du ihm angetan hast, noch einmal. Stirbt er vorher, zahlen die Nachbarn.', 'One enemy is in your debt. After five seconds it pays three quarters of everything you did to it all over again. If it dies first, the neighbours pay.', { range: 8, n: 1, dur: 5, rate: 0.75, mult: 2.6 }),
    sk('hatch', '🚪', 15, 30, 10, 'hatch', 'Falltür', 'Trapdoor', 'Unter deinen Gegnern geht eine Klappe auf. Sie fallen hinein und kommen kurz darauf von oben wieder an.', 'A hatch opens under your enemies. They fall in, and shortly afterwards arrive again from above.', { range: 7, radius: 2.1, mult: 3.3, away: 1.5 }),
  ],
  ninja: [
    sk('wire', '🧵', 3, 20, 7, 'wire', 'Seidendraht', 'Silk Wire', 'Du spannst einen Draht, den man erst sieht, wenn man drinhängt. Wer hindurchläuft, schneidet sich.', 'You stretch a wire that nobody sees until they are caught in it. Whoever runs through it gets cut.', { len: 6, dur: 7, mult: 1.3, el: 'bleed' }),
    sk('origami', '🕊️', 6, 24, 6, 'shot', 'Origami', 'Origami', 'Fünf gefaltete Kraniche steigen auf, kreisen kurz und stürzen sich dann auf deine Gegner. Papierschnitte sind die schlimmsten.', 'Five folded cranes rise up, circle for a moment and dive at your enemies. Paper cuts are the worst kind.', { count: 5, spread: 5, mult: 1.3, speed: 8, seek: 6, life: 2.4, pierce: 1, vis: 'crane', color: '#fff6ea', size: 0.2, knock: 0.1 }),
    sk('late', '🌸', 11, 28, 7, 'cut', 'Verspäteter Schnitt', 'The Late Cut', 'Du läufst durch deine Gegner hindurch, und nichts geschieht. Dann steckst du die Klinge weg.', 'You run straight through your enemies and nothing happens. Then you sheathe your blade.', { dist: 5.5, mult: 3.1, delay: 0.9, n: 1 }),
    sk('steal', '🌘', 15, 30, 12, 'steal', 'Schattendieb', 'Shadow Thief', 'Du ziehst einem Gegner den Schatten unter den Füßen weg. Der Schatten kämpft für dich, sein Besitzer ist nur noch halb so stark.', 'You pull an enemy’s shadow out from under its feet. The shadow fights for you, and its owner is only half as strong.', { range: 7.5, n: 1, life: 9, mult: 1.8 }),
  ],
};

export const RUNES = {
  // ---------------------------------------------------------------- necro
  buddy: [
    r('Knochenschützen', 'Bone Archers', 'Deine Gebeinwächter bekommen Bögen. Sie halten Abstand, gehen aber schnell kaputt.', 'Your bone wardens get bows. They keep their distance but break easily.', { set: { minion: 'archer' } }),
    r('Sprengknochen', 'Blast Bones', 'Zwei Diener mehr, und jeder zerplatzt, wenn er fällt. Lange halten sie nicht.', 'Two more minions, and each one bursts when it falls. They don’t last long.', { set: { boom: 2.4, hpMul: 0.5 }, add: { max: 2 } }),
    r('Alle in einem', 'All in One', 'Die ganze Schar steckt in einem einzigen, riesigen Wächter. Er trifft alles auf einmal, kann aber nur an einem Ort sein.', 'The whole horde goes into a single huge warden. It hits everything at once but can only be in one place.', { set: { fuse: 1 } }),
    r('Leibgarde', 'Bodyguard', 'Fast die Hälfte von allem, was dich trifft, stecken deine Diener ein. Dafür schlagen sie schwächer zu.', 'Your minions take almost half of everything that hits you. In return they hit less hard.', { set: { guard: 0.45, hpMul: 1.35 }, mul: { mult: 0.75 } }),
  ],
  boo: [
    r('Leichenexplosion', 'Corpse Explosion', 'Der Schrei lässt alle Leichen in der Nähe platzen. Ohne Leichen ist er nur laut.', 'The scream makes every corpse nearby burst. Without corpses it’s just loud.', { set: { corpse: 1 }, mul: { mult: 0.6, cd: 0.8 } }),
    r('Seelenraub', 'Soul Theft', 'Niemand rennt weg. Jeder getroffene Gegner heilt dich.', 'Nobody runs. Every enemy hit heals you.', { set: { drain: 0.045, fear: 0 } }),
    r('Schlaflied', 'Lullaby', 'Statt zu schreien, singst du. Gegner schlafen ein, bis jemand sie trifft, und dieser eine Treffer sitzt.', 'You sing instead of screaming. Enemies fall asleep until something hits them, and that one hit really lands.', { set: { fear: 0, sleep: 5, mult: 0, el: null, slow: 0 }, add: { radius: 1.2 }, mul: { cd: 1.3 } }),
    r('Totenchor', 'Choir of the Dead', 'Dein eigener Schrei ist nur noch ein Krächzen, aber jeder deiner Diener schreit mit.', 'Your own scream is barely a croak, but every one of your minions joins in.', { set: { choir: 1.9 }, mul: { mult: 0.55, radius: 0.75 } }),
  ],
  spear: [
    r('Splitterspeer', 'Splinter Spear', 'Drei schwächere Speere, die sich auffächern.', 'Three weaker spears that fan out.', { set: { count: 3, spread: 0.42 }, mul: { mult: 0.62 } }),
    r('Pfählung', 'Impale', 'Der Speer bleibt im ersten Gegner stecken und nagelt ihn fest.', 'The spear stays in the first enemy and pins it to the spot.', { set: { pierce: 0, stun: 2 }, mul: { mult: 1.9 } }),
    r('Rückgrat', 'Backbone', 'Der Speer kehrt um und kommt zu dir zurück. Wer ihm zweimal im Weg steht, hat Pech gehabt.', 'The spear turns around and comes back to you. Anyone in its way twice is out of luck.', { set: { back: 1, tear: 0 }, mul: { mult: 0.72, speed: 0.85 } }),
    r('Knochenhecke', 'Bone Hedge', 'Wo der Speer fliegt, wachsen Knochen aus dem Boden und bleiben stehen. Der Speer selbst trifft kaum noch.', 'Bones grow out of the ground along the spear’s path and stay there. The spear itself hardly hits any more.', { set: { hedge: 1 }, mul: { mult: 0.45, cd: 2 } }),
  ],
  giant: [
    r('Zwillingskoloss', 'Twin Colossus', 'Zwei Kolosse, jeder deutlich schwächer.', 'Two colossi, each a good deal weaker.', { set: { max: 2, count: 2, hpMul: 0.6 }, mul: { mult: 0.6 } }),
    r('Seuchenkoloss', 'Plague Colossus', 'Der Koloss vergiftet alles um sich herum und hält mehr aus. Zuschlagen kann er nicht mehr richtig.', 'The colossus poisons everything around it and takes more punishment. It no longer hits very hard.', { set: { aura: 'poison', hpMul: 1.6 }, mul: { mult: 0.55 } }),
    r('Selbst hinein', 'Climb Inside', 'Du kletterst in den Koloss und schlägst selbst zu. Zaubern geht von da drin auch, weglaufen nicht so gut.', 'You climb into the colossus and do the hitting yourself. You can still cast from in there, but running away is another matter.', { set: { type: 'form', form: 'bone', dur: 11 } }),
    r('Fallobst', 'Windfall', 'Der Koloss fällt vom Himmel, trifft einmal gewaltig und zerbricht. Dafür kommt bald der nächste.', 'The colossus falls from the sky, lands one tremendous blow and shatters. But the next one won’t be long.', { set: { type: 'drop', v: 'smash', range: 7, radius: 2.8, stun: 1.2, mult: 5.2, cd: 9, cost: 40, dur: 0 } }),
  ],
  teeth: [
    r('Milchzähne', 'Milk Teeth', 'Vierzehn winzige Zähnchen. Einzeln lächerlich.', 'Fourteen tiny teeth. Laughable one at a time.', { set: { count: 14, spread: 5.5, size: 0.13, pierce: 0 }, mul: { mult: 0.46 } }),
    r('Weisheitszahn', 'Wisdom Tooth', 'Ein einziger, gewaltiger Backenzahn. Langsam, stur und sehr schmerzhaft.', 'One single, enormous molar. Slow, stubborn and extremely painful.', { set: { count: 1, vis: 'tooth', size: 0.45, explode: 2.1, speed: 4.5, stun: 1 }, mul: { mult: 4.2, cd: 1.3 } }),
    r('Karies', 'Caries', 'Die Gebisse beißen kaum zu, aber jeder Biss vergiftet und das Gift sammelt sich.', 'The teeth barely bite, but every bite poisons and the poison adds up.', { set: { el: 'poison', pierce: 4 }, mul: { mult: 0.5 } }),
    r('Zahnfee', 'Tooth Fairy', 'Für jeden Biss gibt es Glut zurück und manchmal eine Münze. Weh tut es dafür weniger.', 'Every bite pays you back in ember, and sometimes with a coin. It hurts less, though.', { set: { fx: 'fairy' }, mul: { mult: 0.7 } }),
  ],
  strings: [
    r('Puppentheater', 'Puppet Theatre', 'Drei Gegner auf einmal, aber nur für kurze Zeit.', 'Three enemies at once, but only for a short while.', { set: { n: 3, dur: 3.6 }, mul: { mult: 0.75 } }),
    r('Voodoo', 'Voodoo', 'Die Puppe rührt sich nicht. Aber was du ihr antust, spüren alle um sie herum. Geht auch mit Endgegnern.', 'The puppet doesn’t move. But whatever you do to it, everyone around it feels. Works on bosses too.', { set: { v: 'voodoo', dur: 6 }, mul: { cd: 0.9 } }),
    r('Reißleine', 'Ripcord', 'Kurze Vorstellung: Am Ende explodiert die Puppe.', 'A short performance: at the end the puppet explodes.', { set: { v: 'burst', dur: 2.6 }, mul: { mult: 1.7 } }),
    r('Stellvertreter', 'Stand-in', 'Solange die Puppe tanzt, geht der größte Teil deiner Wunden an sie. Kämpfen kann sie nebenher nicht.', 'While the puppet dances, most of your wounds go to it instead. It can’t fight at the same time.', { set: { v: 'soak', dur: 7 } }),
  ],
  coffin: [
    r('Probeliegen', 'Trying It Out', 'Du steigst selbst hinein. Drinnen kann dir nichts passieren, und du schläfst dich gesund. Tun kannst du dabei nichts.', 'You climb in yourself. Nothing can get at you in there and you sleep yourself healthy. You can’t do anything else, of course.', { set: { v: 'nap', dur: 2.6, heal: 0.4 }, mul: { cd: 2 } }),
    r('Familiengruft', 'Family Vault', 'Fünf kleinere Särge in einer Reihe. Keiner bleibt stehen.', 'Five smaller coffins in a row. None of them stay.', { set: { v: 'row', n: 5, radius: 1.3, dur: 0, stun: 0.5 }, mul: { mult: 0.6 } }),
    r('Expressversand', 'Express Shipping', 'Der Sarg kommt nicht von oben, er rutscht. Und zwar durch alle durch.', 'The coffin doesn’t come from above, it slides. Right through everybody.', { set: { type: 'shot', vis: 'coffin', size: 0.55, speed: 10, pierce: 99, knock: 2.6, recoil: 0.3, color: '#b98a5a', stun: 0.4 }, mul: { mult: 0.82, cd: 0.7 } }),
    r('Untermieter', 'Lodgers', 'Der Aufprall ist harmlos, aber drinnen war noch jemand. Vier Skelette helfen dir eine Weile.', 'The impact is harmless, but somebody was still in there. Four skeletons help you for a while.', { set: { v: 'lodgers', n: 4, life: 9, dur: 1 }, mul: { mult: 0.3, cd: 1.35 } }),
  ],
  dance: [
    r('Polonaise', 'Conga Line', 'Die Musik kommt mit dir mit. Der Kreis ist dafür kleiner.', 'The music comes along with you. The circle is smaller, though.', { set: { follow: 1 }, mul: { radius: 0.78 } }),
    r('Pogo', 'Mosh Pit', 'Kein Reigen, sondern Geschubse. Gegner fliegen quer durcheinander, tanzen aber nur kurz.', 'No gentle circle, just shoving. Enemies fly all over the place, but not for long.', { set: { pogo: 1, dur: 2.6 }, mul: { mult: 1.5 } }),
    r('Letzter Walzer', 'Last Waltz', 'Die Takte tun kaum weh. Der Schlussakkord schon.', 'The beats hardly hurt. The final chord does.', { set: { finale: 7 }, mul: { mult: 0.4, cd: 1.1 } }),
    r('Freier Eintritt', 'Free Entry', 'Die Toten am Boden tanzen mit und bleiben danach noch eine Weile bei dir.', 'The dead on the floor join in and stay with you for a while afterwards.', { set: { corpses: 5 }, mul: { mult: 0.65 } }),
  ],
  // ---------------------------------------------------------------- knight
  spin: [
    r('Feuerwirbel', 'Fire Whirl', 'Ein weiterer Kreis, der alles in Brand setzt. Zurückgeworfen wird niemand mehr.', 'A wider circle that sets everything on fire. It no longer throws anyone back.', { set: { el: 'burn', knock: 0.1 }, add: { radius: 0.7 }, mul: { mult: 0.85 } }),
    r('Sog', 'Undertow', 'Der Wirbel zieht Gegner zu dir heran, statt sie wegzuwerfen.', 'The whirl drags enemies towards you instead of throwing them away.', { set: { knock: -1.3 }, add: { radius: 0.5 }, mul: { mult: 1.2, cd: 1.15 } }),
    r('Kreisel', 'Spinning Top', 'Du hörst einfach nicht mehr auf. Drei Sekunden lang drehst du dich durch den Raum, jeder Hieb für sich ist schwach.', 'You just don’t stop. For three seconds you spin across the room, though each blow on its own is weak.', { set: { turns: 18 }, mul: { mult: 2.7, cd: 2.2, cost: 1.6 } }),
    r('Losgelassen', 'Let Go', 'Mitten im Schwung lässt du die Klinge los. Sie zieht immer größere Kreise, bis sie weg ist.', 'You let go of the blade in mid-swing. It flies in wider and wider circles until it’s gone.', { set: { type: 'orbit', count: 1, orad: 1.2, ogrow: 1.35, ospd: 7, dur: 3.2, vis: 'blade', size: 0.45, color: '#dfe8ff', knock: 0.6 }, mul: { mult: 0.55, cd: 1.3 } }),
  ],
  rush: [
    r('Rammbock', 'Battering Ram', 'Ein kürzerer, schwererer Stoß. Wer im Weg steht, sieht lange Sterne.', 'A shorter, heavier shove. Anyone in the way sees stars for quite a while.', { set: { stun: 2, dist: 3.4 }, mul: { mult: 1.5, cd: 1.2 } }),
    r('Hin und zurück', 'There and Back', 'Du stürmst los und sofort wieder zurück.', 'You charge off and straight back again.', { set: { twice: 1, plow: 0 }, mul: { mult: 0.85 } }),
    r('Heiße Sohlen', 'Hot Soles', 'Der Boden hinter dir brennt. Mitgeschoben wird niemand.', 'The ground burns behind you. Nobody gets pushed along.', { set: { flame: 1, plow: 0, knock: 0.4 }, mul: { mult: 0.6, cd: 1.1 } }),
    r('Abrissbirne', 'Wrecking Ball', 'Am Ende fliegen alle, die du eingesammelt hast, quer durch den Raum. Auf dem Weg dahin passiert ihnen wenig.', 'At the end everyone you picked up flies across the room. Not much happens to them on the way.', { set: { hurl: 3.4 }, mul: { mult: 0.6, cd: 1.3 } }),
  ],
  lid: [
    r('Dornenschild', 'Thorn Shield', 'Wer dich schlägt, bekommt es zurück. Geschosse prallen nicht mehr ab.', 'Anyone who hits you gets hurt too. Shots no longer bounce off.', { set: { buff: { shield: 0.35, thorns: 1.6, burst: { radius: 2.8, mult: 1.4 } } } }),
    r('Bollwerk', 'Bulwark', 'Hält länger und heilt dich. Am Ende kommt nichts mehr heraus.', 'Lasts longer and heals you. Nothing comes out at the end any more.', { set: { healPct: 0.18, buff: { shield: 0.35, reflect: 1 } }, add: { dur: 3 } }),
    r('Schildkröte', 'Turtle', 'Du ziehst den Kopf ein und kommst nicht von der Stelle. Dafür kommt fast nichts durch, und das Ende ist ein Knall.', 'You pull your head in and can’t move an inch. Hardly anything gets through, and it ends with a bang.', { set: { dur: 3.6, buff: { shield: 0.05, reflect: 1, speed: -1, burst: { radius: 3.8, mult: 4 } } } }),
    r('Scherbenspiegel', 'Broken Mirror', 'Bei jedem Treffer, den du einsteckst, fliegen Splitter in alle Richtungen. Der Schild schluckt dafür weniger.', 'Every hit you take sends splinters flying in all directions. The shield swallows less, though.', { set: { buff: { shield: 0.6, mirror: 0.4 } }, add: { dur: 2 } }),
  ],
  gong: [
    r('Nachbeben', 'Aftershock', 'Der erste Schlag ist schwächer, der zweite trifft alle, die gerade wieder aufstehen.', 'The first blow is weaker, the second catches everyone just getting back up.', { set: { after: 1.1, afterK: 1.1 }, mul: { mult: 0.72 } }),
    r('Gewitter', 'Thunderstorm', 'Viel größer und voller Blitze. Betäubt wird kaum noch jemand.', 'Much bigger and full of lightning. Hardly anyone gets stunned any more.', { set: { stun: 0.4 }, add: { radius: 1.4 }, mul: { mult: 1.05 } }),
    r('Mittagsglocke', 'Dinner Bell', 'Es gibt Essen! Alle in weitem Umkreis kommen angeflogen und stehen dann benommen vor dir. Weh tut das kaum.', 'Dinner is served! Everyone far around comes flying in and ends up dazed in front of you. It hardly hurts.', { set: { pull: 7, stun: 1.6, knock: 0 }, mul: { mult: 0.35, cd: 0.75, cost: 0.7 } }),
    r('Zwölf Uhr', 'Twelve O’Clock', 'Zwölf leise Schläge, einer nach dem anderen, und du kannst dabei herumlaufen.', 'Twelve quiet strokes, one after the other, and you can walk around while it rings.', { set: { peal: 12, gap: 0.45, stun: 0.25, radius: 2.7, thunder: 0, knock: 0.2 }, mul: { mult: 0.16 } }),
  ],
  anvil: [
    r('Zwei Ambosse', 'Two Anvils', 'An jedem Ende der Kette hängt einer. Beide sind kleiner.', 'One on each end of the chain. Both are smaller.', { set: { count: 2, size: 0.38 }, mul: { mult: 0.62 } }),
    r('Frisch aus der Esse', 'Straight from the Forge', 'Der Amboss glüht noch. Er zündet alles an, schubst aber niemanden mehr weg.', 'The anvil is still glowing. It sets everything alight but no longer pushes anyone away.', { set: { el: 'burn', knock: 0, vis: 'hot' }, mul: { mult: 0.8 } }),
    r('Lange Kette', 'Long Chain', 'Der Amboss kreist weit draußen und trifft härter. Direkt neben dir trifft er niemanden.', 'The anvil circles far out and hits harder. It won’t hit anyone standing right next to you.', { set: { orad: 3.6, ospd: 3.9 }, mul: { mult: 1.45 } }),
    r('Kette gerissen', 'Snapped Chain', 'Nach zwei Runden reißt die Kette. Wohin du gerade schaust, da schlägt es ein.', 'After two rounds the chain snaps. It lands wherever you happen to be looking.', { set: { snap: 4.2, dur: 1.9 }, mul: { mult: 0.9 } }),
  ],
  strip: [
    r('Magnetismus', 'Magnetism', 'Die Teile kommen zu dir zurück und schützen dich danach sogar besser. Schneller wirst du so nicht.', 'The pieces come back to you and protect you even better afterwards. You don’t get any faster this way.', { set: { back: 1, buff: { shield: 0.55 }, dur: 5 }, mul: { mult: 0.7 } }),
    r('In Unterwäsche', 'Down to the Undies', 'Du ziehst wirklich alles aus. Zwölf Sekunden lang bist du rasend schnell, und jeder Kratzer zählt.', 'You really do take everything off. For twelve seconds you are blindingly fast, and every scratch counts.', { set: { buff: { haste: 0.7, speed: 0.5, crit: 15, vuln: 0.7 }, dur: 12 }, mul: { cd: 1.5 } }),
    r('Rostige Teile', 'Rusty Parts', 'Seit Jahren nicht geölt. Die Stücke treffen schwach, aber die Wunden entzünden sich.', 'Not oiled in years. The pieces hit weakly, but the wounds go bad.', { set: { el: 'poison', pierce: 3 }, mul: { mult: 0.6 } }),
    r('Schrottregen', 'Scrap Rain', 'Deine Rüstung fliegt hoch und kommt über deinen Gegnern wieder herunter.', 'Your armour goes up, and comes down on top of your enemies.', { set: { v: 'rain', range: 7, radius: 2.6 }, mul: { mult: 1.15 } }),
  ],
  insult: [
    r('Unter der Gürtellinie', 'Below the Belt', 'So gemein, dass ihnen die Knie weich werden. Sie treffen nur noch halb so hart, du aber auch nicht härter.', 'So mean that their knees go weak. They only hit half as hard, but you don’t hit any harder either.', { set: { v: 'weak', per: 0 }, mul: { mult: 1.4 } }),
    r('Selbstironie', 'Self-Deprecation', 'Du machst einen Witz auf eigene Kosten. Sie kringeln sich vor Lachen, und dir geht es gleich besser.', 'You tell a joke at your own expense. They double up laughing, and you feel better at once.', { set: { v: 'joke', per: 0, heal: 0.05, mult: 0 } }),
    r('Duell', 'Duel', 'Du meinst nur den Größten von ihnen. Der ist jetzt fällig, die anderen halten lieber Abstand.', 'You only mean the biggest one. He’s got it coming now, and the others would rather keep their distance.', { set: { v: 'duel', per: 0, solo: 0.35 } }),
    r('Zugabe', 'Encore', 'Weniger Wut pro Gegner, aber jeder, der umfällt, verlängert den Auftritt.', 'Less anger per enemy, but everyone who drops extends the show.', { set: { encore: 0.9 }, mul: { per: 0.65 } }),
  ],
  bridge: [
    r('Fallgitter', 'Portcullis', 'Kein Holz von oben, sondern Eisen von unten. Wer auf der Linie steht, hängt fest.', 'No timber from above, but iron from below. Anyone on the line is stuck there.', { set: { v: 'gate', stun: 2.8 }, mul: { mult: 0.5 } }),
    r('Katapult', 'Catapult', 'Die Brücke klappt nach oben und wirft alle über deinen Kopf hinweg hinter dich.', 'The bridge snaps upwards and throws everyone over your head to land behind you.', { set: { v: 'toss' }, mul: { mult: 0.85, cd: 0.8 } }),
    r('Burggraben', 'Moat', 'Wo die Brücke lag, bleibt eiskaltes Wasser stehen. Der Aufprall ist schwächer.', 'Freezing water stays where the bridge came down. The impact is weaker.', { set: { v: 'moat' }, mul: { mult: 0.6 } }),
    r('Roter Teppich', 'Red Carpet', 'Die Brücke bleibt liegen. Solange du darauf stehst, triffst du härter und heilst.', 'The bridge stays down. As long as you stand on it, you hit harder and heal.', { set: { v: 'carpet' }, mul: { mult: 0.55, cd: 1.2 } }),
  ],
  // ---------------------------------------------------------------- monk
  flurry: [
    r('Trommelfeuer', 'Drumfire', 'Doppelt so viele Schläge, jeder etwas schwächer. Der Windstoß am Ende fällt aus.', 'Twice as many blows, each a little weaker. No gust at the end.', { set: { finish: null }, add: { hits: 6 }, mul: { mult: 0.68 } }),
    r('Glühende Fäuste', 'Burning Fists', 'Jeder Schlag setzt Gegner in Brand, trifft aber schwächer.', 'Every blow sets enemies on fire but lands more softly.', { set: { el: 'burn' }, mul: { mult: 0.72 } }),
    r('Fernfaust', 'Mail-Order Fists', 'Deine Fäuste fliegen los, du bleibst stehen. Praktisch, aber mit weniger Wumms.', 'Your fists fly off while you stay put. Handy, but with less oomph.', { set: { fists: 1, finish: null }, add: { hits: 1 }, mul: { mult: 0.92 } }),
    r('Die Ohrfeige', 'The Slap', 'Kein Hagel. Du holst weit aus, und dann kommt eine einzige Ohrfeige.', 'No hail of blows. You draw your arm all the way back, and then comes a single slap.', { set: { hits: 1, finish: null, windup: 0.45, knock1: 5, range: 2.7, arc: 1.7 }, mul: { mult: 5.6 } }),
  ],
  kick: [
    r('Kettentritt', 'Chain Kick', 'Tötet der Tritt, ist er sofort wieder bereit. Sonst dauert es länger als vorher.', 'If the kick kills, you can use it again at once. If not, it takes longer than before.', { set: { reset: 1 }, mul: { cd: 1.4 } }),
    r('Druckwelle', 'Shockwave', 'Der Tritt selbst ist halb so stark, aber wo du landest, bebt der Boden.', 'The kick itself is half as strong, but the ground shakes where you land.', { set: { endNova: { radius: 2.4, mult: 2, knock: 1.4 } }, mul: { mult: 0.5 } }),
    r('Querschläger', 'Ricochet', 'Du prallst ab und fliegst zum Nächsten weiter, bis zu fünfmal.', 'You bounce off and fly on to the next one, up to five times.', { set: { hop: 5, knock: 0.8 }, mul: { mult: 0.62, cd: 1.3 } }),
    r('Drachenschweif', 'Dragon’s Tail', 'Du ziehst eine Feuerspur hinter dir her. Umgeworfen wird dabei niemand.', 'You drag a trail of fire behind you. It doesn’t knock anyone over.', { set: { flame: 1, el: 'burn', knock: 0.2 }, mul: { mult: 0.7 } }),
  ],
  breath: [
    r('Kampfrausch', 'Battle Trance', 'Du heilst weniger, schlägst danach aber eine Weile deutlich härter zu.', 'You heal less, but hit much harder for a while afterwards.', { set: { heal: 0.18, buff: { regen: 1, dmg: 0.4 }, dur: 7 } }),
    r('Atemtechnik', 'Breath Control', 'Kurze Züge: halb so viel Heilung, doppelt so oft.', 'Short breaths: half the healing, twice as often.', { set: { heal: 0.17 }, mul: { cd: 0.48, cost: 0.65 } }),
    r('Schluckauf', 'Hiccups', 'Fünfmal, und du weißt nie genau, wann. Jeder Hickser haut um, was neben dir steht.', 'Five of them, and you never quite know when. Each one knocks over whatever is next to you.', { set: { v: 'hiccup', heal: 0.05, exhale: { radius: 2.6, mult: 1.2, knock: 1.4 } } }),
    r('Luft anhalten', 'Hold Your Breath', 'Vier Sekunden lang spürst du kaum etwas. Dann muss alles auf einmal raus. Heilung gibt es keine.', 'For four seconds you hardly feel a thing. Then it all has to come out at once. No healing, though.', { set: { v: 'hold', heal: 0, dur: 4, buff: { shield: 0.3 }, exhale: { radius: 4.4, mult: 4.6, knock: 3 } } }),
  ],
  quake: [
    r('Frostbeben', 'Frost Quake', 'Statt Felsen kommt Eis aus dem Boden und friert alles ein. Der Stoß ist schwächer.', 'Ice comes out of the ground instead of rock and freezes everything. The shock is weaker.', { set: { freeze: 2, color: '#9be0ff', knock: 0.2 }, mul: { mult: 0.65 } }),
    r('Erdspalter', 'Earthsplitter', 'Ein größerer Kreis, und Gegner fliegen viel weiter. Betäubt sind sie nicht mehr.', 'A bigger circle, and enemies fly much further. They are no longer stunned.', { set: { stun: 0 }, add: { radius: 1.2, knock: 1.4 } }),
    r('Stepptanz', 'Tap Dance', 'Sieben schnelle kleine Stampfer, während du weiterläufst.', 'Seven quick little stamps while you keep walking.', { set: { peal: 7, gap: 0.26, radius: 2.1, stomp: 0, stun: 0.2, knock: 0.3 }, mul: { mult: 0.26 } }),
    r('Bauchklatscher', 'Belly Flop', 'Du wirfst dich mitten hinein. Ein einziger Einschlag, der härteste, den du hast.', 'You throw yourself right into the middle. One single impact, the hardest you’ve got.', { set: { type: 'blink', leap: 1, range: 6, nova: { radius: 2.2, mult: 4.6, knock: 2, stun: 1 }, stomp: 0 } }),
  ],
  tea: [
    r('Grüner Tee', 'Green Tea', 'Macht wach statt gesund: Im Dampf greifst du viel schneller an.', 'Wakes you up instead of healing you: you attack much faster in the steam.', { set: { v: 'green', heal: 0 } }),
    r('Kochend heiß', 'Boiling Hot', 'Du wirfst die Kanne. Der Tee ist danach natürlich weg.', 'You throw the pot. The tea is gone after that, of course.', { set: { v: 'throw', range: 7, mult: 3.2, radius: 2.4 }, mul: { cd: 0.65 } }),
    r('Einladung', 'Invitation', 'Gegner kommen zum Tee, setzen sich und schlafen ein. Der Dampf tut ihnen nichts mehr.', 'Enemies come for tea, sit down and nod off. The steam no longer hurts them.', { set: { v: 'guests', mult: 0, dur: 7 }, mul: { heal: 0.5 } }),
    r('Thermoskanne', 'Thermos', 'Du nimmst die Kanne mit. Unterwegs dampft sie nur noch ein bisschen.', 'You take the pot along. On the move it only steams a little.', { set: { v: 'carry' }, mul: { radius: 0.75, heal: 0.6, mult: 0.75 } }),
  ],
  pass: [
    r('Gerücht', 'Rumour', 'Der Schlag macht viel länger die Runde, wird dabei aber nicht schlimmer.', 'The blow makes the rounds for much longer but doesn’t get any worse.', { set: { hops: 13, step: 0 }, mul: { mult: 0.85 } }),
    r('Missverständnis', 'Misunderstanding', 'Bei jedem kommt etwas anderes an: mal Feuer, mal Gift, mal Eis, mal Blitz. Der Schlag selbst ist schwächer.', 'Everyone hears something different: fire, poison, ice or lightning. The blow itself is weaker.', { set: { mix: 1 }, mul: { mult: 0.8 } }),
    r('Gute Nachrichten', 'Good News', 'Am Ende kommt die Botschaft zu dir zurück. Jede Station heilt dich ein wenig.', 'In the end the message comes back to you. Every stop along the way heals you a little.', { set: { mend: 0.025 }, mul: { mult: 0.75 } }),
    r('Pointe', 'Punchline', 'Unterwegs passiert nichts. Der Letzte in der Reihe bekommt alles.', 'Nothing happens along the way. The last in line gets all of it.', { set: { punch: 1.15 } }),
  ],
  head: [
    r('Mondlandung', 'Moon Landing', 'Gegner schweben doppelt so lang und stoßen in der Luft zusammen. Der Aufprall ist sanfter.', 'Enemies float for twice as long and bump into each other in the air. The landing is softer.', { set: { v: 'moon', dur: 3.9 }, mul: { mult: 0.65 } }),
    r('Zimmerdecke', 'Low Ceiling', 'Es geht schnell hoch, bis der Kopf anstößt, und schnell wieder herunter. Zwei Treffer, kaum Verschnaufpause.', 'Up they go until their heads hit the ceiling, then straight back down. Two hits, hardly any breathing space.', { set: { v: 'ceiling', dur: 0.7 }, mul: { mult: 0.6, cd: 0.8 } }),
    r('Federleicht', 'Light as a Feather', 'Nur du hebst ab. Geschosse gehen unter dir durch, und du bist schnell. Die Gegner bleiben, wo sie sind.', 'Only you take off. Shots pass beneath you and you are fast. Your enemies stay where they are.', { set: { v: 'feather', dur: 5, buff: { ghost: 1, speed: 0.4, haste: 0.3 }, mult: 1.2 } }),
    r('Punktlandung', 'Pinpoint Landing', 'Alle kommen an derselben Stelle herunter. Je mehr es sind, desto schlimmer. Bei einem allein lohnt es sich kaum.', 'They all come down in the same place. The more there are, the worse it gets. With just one it’s hardly worth it.', { set: { v: 'point' }, mul: { mult: 0.55 } }),
  ],
  beside: [
    r('Schlafwandler', 'Sleepwalker', 'Dein Körper steht auf und kämpft mit. Dein Geist wird davon nicht stärker.', 'Your body gets up and joins the fight. That doesn’t make your spirit any stronger.', { set: { v: 'walker', buff: { speed: 0.25 }, dur: 8 } }),
    r('Großes Ego', 'Big Ego', 'Der Körper platzt, sobald du zurück bist. Dafür bist du unterwegs nicht stärker.', 'Your body blows up the moment you are back. But you aren’t any stronger in the meantime.', { set: { v: 'ego', buff: { speed: 0.35 } }, mul: { mult: 1.7 } }),
    r('Kein Zurück', 'No Way Back', 'Du bleibst, wo du bist, und der Körper bleibt länger sitzen. Der große Schlag fällt aus.', 'You stay where you are, and your body stays sitting for longer. There is no big finish.', { set: { v: 'stay', dur: 8 }, mul: { cd: 0.85 } }),
    r('Nirwana', 'Nirvana', 'Vier Sekunden lang kann dir nichts etwas anhaben. Deine Schläge sind dann allerdings auch nur ein Hauch.', 'For four seconds nothing can touch you. Then again, your blows are no more than a breath either.', { set: { v: 'nirvana', dur: 4, buff: { invuln: 1, speed: 0.4, dmg: -0.5 } }, mul: { cd: 1.25 } }),
  ],
  // ---------------------------------------------------------------- sorc
  fire: [
    r('Dreifachfeuer', 'Triple Fire', 'Drei kleinere Feuerbälle statt einem.', 'Three smaller fireballs instead of one.', { set: { count: 3, spread: 0.38 }, mul: { mult: 0.55 } }),
    r('Inferno', 'Inferno', 'Eine viel größere Explosion, auf die du länger warten musst.', 'A much bigger explosion that you have to wait longer for.', { add: { explode: 1.1 }, mul: { mult: 1.7, cd: 2, cost: 1.3 } }),
    r('Schneeball', 'Snowball', 'Ja, Schnee. Er rollt gemächlich los und wird mit jedem Schritt größer. Aus der Nähe geworfen ist er ein Witz.', 'Yes, snow. It rolls off at its leisure and gets bigger with every yard. Thrown from up close it’s a joke.', { set: { vis: 'snow', el: 'chill', explode: 0, pierce: 99, speed: 6, size: 0.2, grow: 0.42, growD: 2.2, ground: 0, color: '#e8f6ff', knock: 1, life: 1.9 }, mul: { mult: 1 } }),
    r('Feuerwerk', 'Fireworks', 'Der Ball platzt in zehn bunte Funken, und keiner weiß, wo sie hinfliegen.', 'The ball bursts into ten colourful sparks, and nobody knows where they’ll go.', { set: { burst: 10, ground: 0, explode: 1.1 }, mul: { mult: 0.55 } }),
  ],
  frost: [
    r('Tiefer Frost', 'Deep Frost', 'Friert länger ein und trifft härter, aber der Kreis ist enger.', 'Freezes for longer and hits harder, but the circle is tighter.', { set: { freeze: 2.8 }, mul: { mult: 1.6, radius: 0.75 } }),
    r('Eisschild', 'Ice Shield', 'Niemand erfriert. Das Eis legt sich um dich und hält die Hälfte ab.', 'Nobody freezes. The ice wraps around you and keeps half of it out.', { set: { buff: { shield: 0.5 }, dur: 5, freeze: 0 } }),
    r('Schneekugel', 'Snow Globe', 'Du stülpst eine Schneekugel über deine Gegner. Darin schneit es, und heraus kommt so schnell keiner.', 'You put a snow globe over your enemies. It snows in there, and nobody gets out in a hurry.', { set: { type: 'globe', range: 7, radius: 2.4, dur: 4.5, mult: 0.42 } }),
    r('Eiswürfel', 'Ice Cubes', 'Die Gefrorenen rutschen quer durch den Raum und zerschellen an der nächsten Wand. Das Eis hält nur kurz.', 'The frozen slide across the room and shatter against the nearest wall. The ice doesn’t hold for long.', { set: { knock: 2.6, freeze: 0.9, slide: 3 }, mul: { mult: 0.7 } }),
  ],
  blink: [
    r('Donnerknall', 'Thunder Crack', 'Wo du verschwindest, schlägt ein Blitz ein. Der Weg selbst ist ungefährlich.', 'Lightning strikes where you vanish. The way itself does no harm.', { set: { originNova: { radius: 2.4, mult: 2.8, el: 'shock', color: '#ffe86a' }, line: null } }),
    r('Flimmern', 'Flicker', 'Kurze Sprünge, fast ohne Pause und fast umsonst.', 'Short hops, almost without a break and almost for free.', { set: { range: 3.6 }, mul: { cd: 0.35, cost: 0.5 } }),
    r('Steckdose', 'Power Socket', 'An der alten Stelle bleibt eine Spule stehen und verteilt eine Weile Stromschläge.', 'A coil stays behind at the old spot and hands out electric shocks for a while.', { set: { coil: 5, line: null }, mul: { cd: 1.6 } }),
    r('Platztausch', 'Trading Places', 'Du tauschst mit einem Gegner den Platz. Der steht dann da, wo es eben noch brenzlig war, und ist verwirrt.', 'You trade places with an enemy. It ends up where things were just getting hairy, and is thoroughly confused.', { set: { swap: 2.2, line: null, range: 9 }, mul: { cd: 1.1 } }),
  ],
  meteor: [
    r('Dauerregen', 'Downpour', 'Größer und viel länger, aber jeder Stern ist kleiner.', 'Bigger and much longer, but every star is smaller.', { add: { dur: 3, radius: 0.8 }, mul: { mult: 0.72 } }),
    r('Einschlag', 'Impact', 'Statt vieler Sterne kommt ein einziger, und zwar mit Ansage.', 'One star instead of many, and it takes its time arriving.', { set: { impact: 4.2 } }),
    r('Wunschstern', 'Wishing Star', 'Ein kleiner Stern, und du hast einen Wunsch frei: Leben, Glut, Gold oder richtig viel Schaden. Welchen, entscheidet der Stern.', 'One small star, and you get a wish: health, ember, gold or a great deal of damage. The star decides which.', { set: { type: 'wish', mult: 2.6, radius: 2.2 }, mul: { cd: 0.5, cost: 0.6 } }),
    r('Eigener Himmel', 'Your Own Sky', 'Der Sternenregen zieht mit dir mit. Er ist kleiner, und du stehst mittendrin.', 'The shower of stars comes along with you. It’s smaller, and you are standing right in it.', { set: { follow: 1, dur: 5 }, mul: { mult: 0.62, radius: 0.9 } }),
  ],
  cloud: [
    r('Regenschirm', 'Umbrella', 'Die Wolke fängt Geschosse ab, die auf dich zufliegen. Blitzen tut sie nur noch selten.', 'The cloud catches shots that come your way. It hardly ever bothers with lightning.', { set: { v: 'umbrella', rate: 1.5 } }),
    r('Schlechte Laune', 'Bad Mood', 'Jeder Blitz ist stärker als der davor. Ab und zu trifft einer dich.', 'Every bolt is stronger than the one before. Now and then one of them hits you.', { set: { v: 'mood' }, mul: { mult: 0.72 } }),
    r('Schäfchenwolken', 'Flock of Clouds', 'Drei kleine Wolken, die sich schnell verziehen.', 'Three little clouds that soon drift off.', { set: { n: 3, dur: 5 }, mul: { mult: 0.68 } }),
    r('Schneewolke', 'Snow Cloud', 'Es schneit statt zu blitzen. Gegner frieren nach und nach ein, Schaden macht das kaum.', 'It snows instead of thundering. Enemies slowly freeze solid, but it does little damage.', { set: { el: 'chill', rate: 0.5 }, mul: { mult: 0.42 } }),
  ],
  die: [
    r('Gezinkt', 'Loaded Die', 'Nur Vieren, Fünfen und Sechsen. Damit es nicht auffällt, wartest du länger.', 'Nothing but fours, fives and sixes. You wait longer so nobody notices.', { set: { lo: 4 }, mul: { cd: 1.75 } }),
    r('Pasch', 'Doubles', 'Zwei kleinere Würfel. Zeigen beide dasselbe, zählt alles dreifach.', 'Two smaller dice. If both show the same, everything counts three times.', { set: { v: 'pair', n: 2 }, mul: { mult: 0.47 } }),
    r('Alles oder nichts', 'All or Nothing', 'Sechsen sind verheerend, Einsen treffen dich selbst. Dazwischen passiert wenig.', 'Sixes are devastating, ones hit you instead. Not much happens in between.', { set: { v: 'risk' } }),
    r('Fünf auf einen Streich', 'Five at Once', 'Eine Handvoll kleiner Würfel, die überall hinrollen.', 'A handful of small dice that roll all over the place.', { set: { v: 'five', n: 5, radius: 1.5 }, mul: { mult: 0.36 } }),
  ],
  frog: [
    r('Dauergewitter', 'Constant Thunder', 'Der Frosch kann nur noch Blitz, den aber schnell.', 'The frog only does lightning now, but he does it quickly.', { set: { v: 'storm', rate: 0.75 }, mul: { mult: 0.75 } }),
    r('Regenbogen', 'Rainbow', 'Lange passiert wenig. Zum Abschied kommt das ganze Wetter auf einmal.', 'Not much happens for a while. Then, as a farewell, all the weather comes at once.', { set: { v: 'rainbow', dur: 7 }, mul: { mult: 0.5 } }),
    r('Quacksalber', 'Quack Doctor', 'Er macht nur noch Sonnenschein. Er heilt dich gründlich und tut keinem etwas.', 'He only does sunshine now. He heals you thoroughly and harms nobody.', { set: { v: 'doctor', rate: 1.4 } }),
    r('Riesenkröte', 'Giant Toad', 'Keine Meteorologie, nur Hunger. Sie schnappt zu, und angeschlagene Gegner verschluckt sie ganz.', 'No meteorology, just hunger. It snaps at things, and swallows wounded enemies whole.', { set: { v: 'toad', rate: 1.1 }, mul: { mult: 1.3 } }),
  ],
  loop: [
    r('Zweite Chance', 'Second Chance', 'Du kehrst nicht zurück. Stirbst du aber in den nächsten zwölf Sekunden, stehst du mit halbem Leben wieder da.', 'You don’t go back. But if you die within the next twelve seconds, you are up again with half your health.', { set: { v: 'second', dur: 12 }, mul: { cd: 2.8 } }),
    r('Zeitraffer', 'Fast Forward', 'Sechs Sekunden lang geht alles schneller, auch deine Abklingzeiten. Das kostet dich ein Stück Leben.', 'For six seconds everything goes faster, your cooldowns included. It costs you a slice of health.', { set: { v: 'fast', dur: 6 } }),
    r('Zeitlupe', 'Slow Motion', 'Eine Blase, in der Gegner und Geschosse nur noch kriechen. Zurück geht es für niemanden.', 'A bubble in which enemies and shots can only crawl. Nobody gets to go back.', { set: { v: 'slow', dur: 6, range: 7 }, mul: { cd: 0.85 } }),
    r('Déjà-vu', 'Déjà Vu', 'Was du zuletzt gezaubert hast, passiert noch zweimal, etwas schwächer und ganz umsonst.', 'Whatever you cast last happens two more times, a little weaker and completely free.', { set: { v: 'deja', echo: 0.7 }, mul: { cd: 0.75 } }),
  ],
  // ---------------------------------------------------------------- shifter
  panda: [
    r('Dickes Fell', 'Thick Hide', 'Du bleibst viel länger ein Panda und hältst mehr aus, schlägst aber gemütlicher zu.', 'You stay a panda for much longer and take more punishment, but you hit at a more leisurely pace.', { set: { formDmg: -0.2, formBuff: { shield: 0.4 } }, add: { dur: 9 } }),
    r('Bärenzorn', 'Bear Rage', 'Ein sehr wütender, sehr kurzer Panda.', 'A very angry, very brief panda.', { set: { formDmg: 0.6, dur: 9 } }),
    r('Winterschlaf', 'Hibernation', 'Du rollst dich zusammen und schläfst dich gesund. Wer dich weckt, hört das Brüllen, und es ist lauter als sonst.', 'You curl up and sleep yourself healthy. When you wake, there’s the roar, and it’s louder than usual.', { set: { v: 'sleep', nap: 3, dur: 9 }, mul: { cd: 1.25 } }),
    r('Pandakugel', 'Panda Ball', 'Laufen ist überschätzt. Du kannst fast ununterbrochen rollen, und jede Rolle walzt nieder. Deine Pranken sind dafür schwächer.', 'Walking is overrated. You can roll almost without a break, and every roll flattens people. Your paws are weaker, though.', { set: { formDmg: -0.35, formBuff: { ball: 1 } } }),
  ],
  vines: [
    r('Giftdornen', 'Venom Thorns', 'Mehr Gift, längere Ranken, aber sie ziehen niemanden mehr heran.', 'More venom, longer vines, but they no longer pull anyone in.', { set: { pull: 0 }, add: { dur: 2.5 }, mul: { mult: 1.25 } }),
    r('Wurzelgriff', 'Root Grip', 'Die Ranken halten Gegner zuerst fest. Danach verdorren sie schnell.', 'The vines pin enemies in place at first. After that they wither quickly.', { set: { root: 2, dur: 2.6 }, mul: { mult: 1.1 } }),
    r('Fleischfresser', 'Man-Eater', 'Eine einzige Pflanze mit sehr vielen Zähnen. Sie beißt hart zu, aber nur, wer nahe genug steht.', 'A single plant with a great many teeth. It bites hard, but only those who stand close enough.', { set: { type: 'plant', rate: 0.62, dur: 8, mult: 1.35, radius: 2.5 }, mul: { cd: 1.1 } }),
    r('Liane', 'Liana', 'Kein Garten, nur eine Ranke. Du schwingst dich daran zu deinen Gegnern hinüber und triffst alle auf dem Weg.', 'No garden, just one vine. You swing across to your enemies on it and hit everyone on the way.', { set: { type: 'dash', dist: 7, mult: 1.7, knock: 1.8, air: 1, pull: 0 }, mul: { cd: 0.65 } }),
  ],
  fox: [
    r('Langer Lauf', 'Long Run', 'Du bleibst viel länger ein Fuchs, beißt aber weniger fest zu.', 'You stay a fox for much longer but don’t bite as hard.', { set: { formDmg: -0.15 }, add: { dur: 8 } }),
    r('Raubtier', 'Predator', 'Ein kurzer Jagdrausch: Jeder Biss sitzt tiefer, aber dein Fell hält nichts ab.', 'A brief hunting frenzy: every bite goes deeper, but your fur stops nothing.', { set: { formDmg: 0.55, formBuff: { vuln: 0.25 }, dur: 9 } }),
    r('Rudel', 'Skulk', 'Zwei Geisterfüchse jagen mit. Du selbst beißt schwächer zu.', 'Two ghost foxes join the hunt. Your own bite is weaker.', { set: { pack: 2, formDmg: -0.2 } }),
    r('Neun Schwänze', 'Nine Tails', 'Fuchsfeuer kreisen um dich und verbrennen, was du nicht beißt. Die Gestalt hält kürzer.', 'Fox fires circle around you and burn whatever you don’t bite. The form doesn’t last as long.', { set: { tails: 4, dur: 9 } }),
  ],
  flop: [
    r('Krater', 'Crater', 'Ein viel größerer Einschlag, nach dem du länger Luft holen musst.', 'A much bigger impact that leaves you needing longer to catch your breath.', { set: { novaAdd: { radius: 1.2, mult: 0.9 } }, mul: { cd: 1.45 } }),
    r('Sprungkraft', 'Spring Heels', 'Kleine Sprünge, dafür ständig.', 'Small jumps, but all the time.', { set: { novaAdd: { radius: -0.5, mult: -1.1, stun: -0.8 } }, mul: { cd: 0.42, cost: 0.6 } }),
    r('Känguru', 'Kangaroo', 'Drei Sätze hintereinander, jeder zum nächsten Gegner. Keiner davon ist besonders schwer.', 'Three bounds in a row, each to the next enemy. None of them is especially heavy.', { set: { again: 2, novaAdd: { mult: -0.9, stun: -0.9 } }, mul: { cd: 1.15 } }),
    r('Maulwurf', 'Mole', 'Du springst nicht, du gräbst. Unter der Erde trifft dich nichts, und wo du auftauchst, fliegt alles hoch.', 'You don’t jump, you dig. Nothing can hit you underground, and where you come up, everything goes flying.', { set: { type: 'mole', dur: 1.8, radius: 2.7, mult: 3.6, stun: 1.2, knock: 1.2 }, mul: { cd: 1.15 } }),
  ],
  hex: [
    r('Eierbomben', 'Egg Bombs', 'Vor Schreck legt jedes Huhn ein Ei. Besser nicht danebenstehen. Die Verwandlung hält nur kurz.', 'Every chicken lays an egg in fright. Best not to stand next to it. The change doesn’t last long.', { set: { v: 'egg', dur: 2.4 }, mul: { mult: 1.3 } }),
    r('Prachthuhn', 'Prize Hen', 'Nur ein einziges Huhn, dafür klappt es auch bei den Großen, und zwar lange.', 'Just one chicken, but it works on the big ones too, and it lasts.', { set: { v: 'prize', n: 1, dur: 9 }, mul: { mult: 2, cd: 1.1 } }),
    r('Hahnenkampf', 'Cockfight', 'Die Hühner gehen aufeinander los statt wegzulaufen. Es werden aber nur zwei.', 'The chickens go for each other instead of running away. There are only two of them, though.', { set: { v: 'cock', n: 2, dur: 5 }, mul: { mult: 1.3 } }),
    r('Brathähnchen', 'Roast Chicken', 'Die Hühner brennen, und wer als Huhn stirbt, macht dich satt.', 'The chickens are on fire, and any that die as a chicken fill you up.', { set: { v: 'roast', dur: 3 }, mul: { mult: 0.6 } }),
  ],
  hive: [
    r('Honigfalle', 'Honey Trap', 'Der Stock platzt sofort. Im Honig kleben Gegner fest, und du darfst naschen. Stechen tut nichts mehr.', 'The hive bursts at once. Enemies get stuck in the honey and you get to snack. Nothing stings any more.', { set: { v: 'honey', radius: 2.7, mult: 0.35, heal: 0.028 } }),
    r('Hornissen', 'Hornets', 'Wenige, aber große. Und sie meinen es persönlich.', 'Only a few, but big ones. And they take it personally.', { set: { rate: 1, big: 1 }, mul: { mult: 3.5 } }),
    r('Auf dem Kopf', 'Wear It', 'Du setzt dir den Stock auf. Die Bienen kommen überallhin mit, und ab und zu stechen sie auch dich.', 'You put the hive on your head. The bees come along everywhere, and now and then they sting you too.', { set: { v: 'hat' }, add: { dur: 2 } }),
    r('Bienenkönigin', 'Queen Bee', 'Am Anfang sind es wenige. Aber wenn eine Biene jemanden erledigt, werden es drei mehr.', 'There are only a few to begin with. But whenever a bee finishes somebody off, there are three more.', { set: { fx: 'queen', rate: 0.42 }, mul: { mult: 1.15 } }),
  ],
  herd: [
    r('Schildkröten', 'Tortoises', 'Sehr, sehr langsam. Sie schieben alles vor sich her und fangen Geschosse ab.', 'Very, very slow. They push everything along in front of them and catch incoming shots.', { set: { count: 4, wide: 4, speed: 2.3, life: 5.5, vis: 'turtle', knock: 0.6, re: 0.7, guard: 1, size: 0.5 }, mul: { mult: 0.34 } }),
    r('Hasen', 'Hares', 'Sechzehn Hasen rennen in alle Richtungen und prallen von den Wänden ab. Ein Plan ist nicht erkennbar.', 'Sixteen hares run off in all directions and bounce off the walls. There doesn’t seem to be a plan.', { set: { count: 16, fan: TURN, bounce: 4, vis: 'hare', size: 0.2, speed: 10, life: 1.8, pierce: 3, knock: 0.2 }, mul: { mult: 0.42 } }),
    r('Ein Elefant', 'One Elephant', 'Nur einer. Das reicht. Er braucht aber freie Bahn.', 'Just the one. That’ll do. He does need a clear run, though.', { set: { count: 1, vis: 'elephant', size: 1.15, speed: 7, life: 1.7, knock: 3.2, stun: 1.2 }, mul: { mult: 2.1, cd: 1.25 } }),
    r('Mittendrin', 'In the Thick of It', 'Du rennst vorneweg. Unterwegs kann dir nichts passieren, aber es kommen weniger Keiler mit.', 'You run at the front. Nothing can hurt you on the way, but fewer boars come along.', { set: { ride: 6.5, count: 5, wide: 3.4 }, mul: { mult: 0.85 } }),
  ],
  tongue: [
    r('Verdauung', 'Digestion', 'Du behältst ihn drin. Schwache Gegner werden zu Lebensenergie, zähe spuckst du aus, ohne dass viel passiert.', 'You keep it down. Weak enemies turn into health, tough ones you spit out again without much happening.', { set: { v: 'digest', heal: 0.16 }, mul: { mult: 0.7, cd: 1.3 } }),
    r('Drei Zungen', 'Three Tongues', 'Du holst drei Gegner auf einmal heran. Verschluckt wird keiner.', 'You pull in three enemies at once. Nobody gets swallowed.', { set: { v: 'three', n: 3, stun: 1.3 }, mul: { mult: 0.55 } }),
    r('Speichelfluss', 'Drool', 'Es kommt mehr heraus als nur der Gegner. Die Pfütze ist giftig, der Aufprall dafür schwächer.', 'More comes out than just the enemy. The puddle is poisonous, though the impact is weaker.', { set: { v: 'drool' }, mul: { mult: 0.65 } }),
    r('Verkehrte Welt', 'Wrong Way Round', 'Er ist zu schwer, also fliegst du. Du landest mit beiden Füßen auf ihm. Geht auch bei Endgegnern.', 'It’s too heavy, so you do the flying. You land on it with both feet. Works on bosses too.', { set: { v: 'reverse' }, mul: { mult: 0.95 } }),
  ],
  // ---------------------------------------------------------------- rogue
  fan: [
    r('Bolzenhagel', 'Bolt Storm', 'Elf Bolzen, breit gestreut und jeder schwächer. Aus der Nähe tut das weh, von weitem kaum.', 'Eleven bolts in a wide spread, each one weaker. That hurts up close and hardly at all from afar.', { set: { count: 11, spread: 1.2 }, mul: { mult: 0.7 } }),
    r('Giftbolzen', 'Venom Bolts', 'Die Bolzen gehen durch und vergiften, richten aber selbst wenig an.', 'The bolts go straight through and poison people, but do little themselves.', { set: { el: 'poison', pierce: 3, recoil: 0 }, mul: { mult: 0.55 } }),
    r('Ringsherum', 'All Around', 'Sechzehn Bolzen in jede Richtung. Gut, wenn du umzingelt bist, sonst Verschwendung.', 'Sixteen bolts in every direction. Good when you’re surrounded, a waste otherwise.', { set: { count: 16, spread: TURN * 15 / 16, recoil: 0 }, mul: { mult: 0.95 } }),
    r('Seilbolzen', 'Rope Bolts', 'Die Bolzen hängen an einem Seil. Wen sie treffen, den zieht es zu den anderen.', 'The bolts are tied to a rope. Whoever they hit gets pulled in with the rest.', { set: { fx: 'tie', knock: 0, pierce: 1, recoil: 0 }, mul: { mult: 0.72 } }),
  ],
  roll: [
    r('Fußangeln', 'Caltrop Trail', 'Wo du losrollst, bleiben Krähenfüße liegen. Deine Schüsse danach sind nichts Besonderes.', 'You leave caltrops behind where you start your roll. Your shots afterwards are nothing special.', { set: { trail: 1, after_buff: null } }),
    r('Flinke Füße', 'Quick Feet', 'Kürzere Rollen, aber fast sofort wieder bereit.', 'Shorter rolls, but ready again almost at once.', { set: { dist: 3.2 }, mul: { cd: 0.42, cost: 0.7 } }),
    r('Taschendiebin', 'Pickpocket', 'Du rollst durch die Gegner hindurch und nimmst mit, was locker sitzt: Gold und Glut.', 'You roll right through your enemies and take whatever isn’t nailed down: gold and ember.', { set: { pick: 1, mult: 0.7, after_buff: null } }),
    r('Pappkameradin', 'Cardboard Cutout', 'Du lässt eine Pappfigur von dir stehen. Sie sieht dir ähnlich genug, bis sie platzt.', 'You leave a cardboard cutout of yourself. The likeness is good enough, right up until it bursts.', { set: { cutout: 3, after_buff: null }, mul: { cd: 1.9 } }),
  ],
  marbles: [
    r('Brandsatz', 'Firebomb', 'Statt Krähenfüßen brennt der Boden. Stolpern tut darüber niemand.', 'Sets the ground on fire instead of scattering caltrops. Nobody trips over that.', { set: { el: 'burn', vis: 'flames', trip: 0, slow: 0 }, mul: { mult: 1.6 } }),
    r('Minenfeld', 'Minefield', 'Größer und viel länger, aber jede einzelne Spitze ist stumpfer.', 'Bigger and much longer, but every single spike is blunter.', { add: { radius: 1.3, dur: 4 }, mul: { mult: 0.7 } }),
    r('Schmierseife', 'Soft Soap', 'Keine Spitzen, nur Seife. Gegner schlittern unkontrolliert durch die Gegend und in die nächste Wand.', 'No spikes, just soap. Enemies go sliding all over the place and into the nearest wall.', { set: { v: 'soap', trip: 0, el: null, vis: 'soap' }, mul: { mult: 1.3 } }),
    r('Loch in der Tasche', 'Hole in the Pocket', 'Beim Laufen verlierst du sieben Sekunden lang Krähenfüße. Wer dir nachläuft, merkt es.', 'For seven seconds you drop caltrops as you run. Anyone chasing you will notice.', { set: { type: 'leak', dur: 7 }, mul: { mult: 0.85 } }),
  ],
  luck: [
    r('Eiskalt', 'Stone Cold', 'Die Welt bleibt viel länger langsam, aber du triffst nicht besser als sonst.', 'The world stays slow for much longer, but your aim is no better than usual.', { set: { buff: { cold: 1, haste: 0.15 } }, add: { dur: 5 } }),
    r('Routine', 'Routine', 'Kurz und oft statt lang und selten.', 'Short and often instead of long and seldom.', { mul: { cd: 0.45, dur: 0.5, cost: 0.6 } }),
    r('Heißes Blut', 'Hot Blood', 'Die Welt bleibt, wie sie ist, aber du wirst doppelt so schnell. Leider auch leichtsinnig.', 'The world stays as it is, but you go twice as fast. Sadly you also get careless.', { set: { buff: { haste: 0.7, speed: 0.4, crit: 20, vuln: 0.35 } }, add: { dur: 1 } }),
    r('Alles auf Rot', 'All on Red', 'Jeder Schuss ist eine Wette: Manche gehen daneben, manche treffen dreifach.', 'Every shot is a bet: some miss completely, some hit three times as hard.', { set: { buff: { gamble: 1, haste: 0.2 } }, add: { dur: 2 } }),
  ],
  cards: [
    r('Volle Hand', 'Full Hand', 'Fünf Karten auf einmal, jede schwächer.', 'Five cards at once, each one weaker.', { set: { count: 5, spread: 0.7 }, mul: { mult: 0.68, cost: 1.4, cd: 1.3 } }),
    r('Ass im Ärmel', 'Ace Up the Sleeve', 'Drei Karten lang tust du harmlos. Die vierte ist das Ass.', 'You act innocent for three cards. The fourth is the ace.', { set: { v: 'ace', count: 1 }, mul: { mult: 0.9, cd: 0.8 } }),
    r('Kartenhaus', 'House of Cards', 'Die Karten kreisen um dich und schneiden jeden, der zu nahe kommt. Werfen kannst du sie nicht mehr.', 'The cards circle around you and cut anyone who gets too close. You can’t throw them any more.', { set: { type: 'orbit', count: 6, orad: 1.45, ospd: 4.4, dur: 5, fx: 'suit', size: 0.24, knock: 0.2 }, mul: { mult: 0.36, cd: 3.2, cost: 1.5 } }),
    r('Zweiundfünfzig aufheben', 'Fifty-Two Pickup', 'Du wirfst das ganze Spiel in die Luft. Eine Karte trifft kaum, sechsundzwanzig schon.', 'You throw the whole deck in the air. One card hardly hurts, twenty-six do.', { set: { v: 'deck', count: 26, spread: TURN }, mul: { mult: 0.6, cd: 2.6, cost: 2 } }),
  ],
  jack: [
    r('Schachtel in Schachtel', 'Box in a Box', 'In der Kiste ist noch eine Kiste. Und darin noch eine. Jede knallt etwas leiser.', 'There is another box inside the box. And another inside that. Each one goes off a little more quietly.', { set: { v: 'nest', fuse: 1.6 }, mul: { mult: 0.6 } }),
    r('Geburtstag', 'Birthday', 'Konfetti! Gold! Alle stehen da und staunen. Verletzt wird kaum jemand.', 'Confetti! Gold! Everyone just stands there gaping. Hardly anyone gets hurt.', { set: { v: 'party', stun: 2.6, knock: 0 }, mul: { mult: 0.3 } }),
    r('Boxhandschuh', 'Boxing Glove', 'An der Feder sitzt ein Boxhandschuh. Er haut alle quer durch den Raum, die Explosion ist schwächer.', 'There’s a boxing glove on the spring. It punches everyone across the room, though the blast is weaker.', { set: { knock: 5 }, mul: { mult: 0.7, cd: 0.8 } }),
    r('Lange Lunte', 'Long Fuse', 'Es dauert ewig, bis sie aufspringt. Dann gibt es allerdings auch keine Kiste mehr, und sonst auch nicht viel.', 'It takes forever to pop. When it does, there is no box left, and not much else either.', { set: { fuse: 4.6 }, add: { radius: 0.7 }, mul: { mult: 1.75 } }),
  ],
  debt: [
    r('Wucher', 'Usury', 'Acht Sekunden Laufzeit und sagenhafte Zinsen. Solange die Schuld wächst, richtest du an ihm weniger an.', 'Eight seconds, and a scandalous rate of interest. While the debt grows, you do less damage to that enemy.', { set: { rate: 1.7, dur: 8, dull: 0.65 } }),
    r('Ratenzahlung', 'Instalments', 'Er zahlt jede Sekunde ein bisschen, dafür insgesamt weniger.', 'It pays a little every second, but less in total.', { set: { v: 'rates', rate: 0.6, dur: 6 } }),
    r('Erbschuld', 'Inherited Debt', 'Stirbt der Schuldner, erbt der Nächste alles, und die Uhr läuft von vorn. Der Zinssatz ist niedriger.', 'If the debtor dies, the next one inherits everything and the clock starts again. The rate is lower.', { set: { v: 'heir', rate: 0.6 } }),
    r('Sammelklage', 'Class Action', 'Alle in der Nähe des Gegners stehen in der Kreide, mit bescheidenen Zinsen.', 'Everyone near that enemy is in your debt, at a modest rate.', { set: { n: 7, rate: 0.36 }, mul: { mult: 0.6 } }),
  ],
  hatch: [
    r('Gleicher Ausgang', 'Same Way Out', 'Alle fallen an derselben Stelle wieder heraus, aufeinander. Einer allein fällt weich.', 'They all fall out again in the same place, on top of each other. One on its own has a soft landing.', { set: { v: 'pile' }, mul: { mult: 0.62 } }),
    r('Bodenlos', 'Bottomless', 'Angeschlagene Gegner kommen nicht zurück. Alle anderen landen sanfter.', 'Wounded enemies don’t come back. Everyone else has a softer landing.', { set: { v: 'deep' }, mul: { mult: 0.62 } }),
    r('Notausgang', 'Emergency Exit', 'Die Klappe ist für dich. Du verschwindest und tauchst mit einem Knall anderswo auf.', 'The hatch is for you. You disappear and turn up somewhere else with a bang.', { set: { v: 'exit' }, mul: { cd: 0.8, mult: 0.8 } }),
    r('Fundgrube', 'Lost and Found', 'Wer fällt, verliert Gold und manchmal einen Heiltrank. Du brauchst länger, bis die nächste Klappe fertig ist.', 'Whoever falls drops gold and sometimes a potion. It takes you longer to build the next hatch.', { set: { v: 'finds' }, mul: { cd: 1.35, mult: 0.85 } }),
  ],
  // ---------------------------------------------------------------- ninja
  stars: [
    r('Sternenfächer', 'Star Fan', 'Sechs Sterne statt drei, jeder etwas leichter.', 'Six stars instead of three, each a bit lighter.', { set: { count: 6, spread: 0.8 }, mul: { mult: 0.68 } }),
    r('Giftklingen', 'Venom Blades', 'Die Sterne vergiften und gehen durch viele Gegner hindurch, prallen aber nicht mehr ab.', 'The stars poison enemies and pass through a lot of them, but no longer bounce.', { set: { el: 'poison', bounce: 0 }, add: { pierce: 4 }, mul: { mult: 0.65 } }),
    r('Kreissäge', 'Buzz Saw', 'Ein Stern, so groß wie ein Wagenrad. Er lässt sich Zeit und sägt sich durch alles hindurch.', 'One star the size of a cartwheel. It takes its time and saws its way through everything.', { set: { count: 1, size: 0.6, speed: 3.2, life: 3.4, pierce: 999, re: 0.3, bounce: 2, vis: 'saw' }, mul: { mult: 0.48, cd: 1.9 } }),
    r('Umlaufbahn', 'Orbit', 'Die Sterne kreisen um dich, statt davonzufliegen.', 'The stars circle around you instead of flying off.', { set: { type: 'orbit', count: 4, orad: 1.7, ospd: 6.5, dur: 5, size: 0.24, knock: 0.1, bounce: 0 }, mul: { mult: 0.22, cd: 2.8, cost: 1.4 } }),
  ],
  hop: [
    r('Schattenstoß', 'Shadow Strike', 'Der Einschlag am Ziel ist viel größer, der Weg dorthin harmlos.', 'The strike at the far end is much bigger, the way there is harmless.', { set: { line: null, novaAdd: { radius: 0.9, mult: 1.2 } } }),
    r('Hinterhalt', 'Ambush', 'Kein Hieb beim Auftauchen, aber danach landest du eine Weile fast nur Volltreffer.', 'No strike when you reappear, but for a while afterwards almost every hit is a critical hit.', { set: { buff: { crit: 70 }, dur: 3.5, nova: null } }),
    r('Strohpuppe', 'Straw Doll', 'An deiner Stelle bleibt eine Puppe stehen. Gegner fallen darauf herein, bis sie hochgeht.', 'A doll is left standing in your place. Enemies fall for it until it goes off.', { set: { doll: 2.4, line: null, nova: null }, mul: { cd: 1.5 } }),
    r('Fangspiel', 'Tag', 'Du springst von einem zum nächsten, viermal hintereinander. Wohin, bestimmst du dabei nicht mehr.', 'You jump from one to the next, four times in a row. You no longer decide where to.', { set: { type: 'tag', n: 4, mult: 1.05, range: 6 }, mul: { cd: 1.35 } }),
  ],
  smoke: [
    r('Giftwolke', 'Poison Cloud', 'Der Rauch vergiftet, statt zu betäuben. Unverwundbar bist du darin nicht mehr.', 'The smoke poisons instead of stunning. You are no longer untouchable in it.', { set: { cloud: 1.5, stun: 0, buff: { speed: 0.3 } } }),
    r('Dichter Rauch', 'Thick Smoke', 'Du bleibst doppelt so lange unverwundbar, wirfst die Bombe aber viel seltener.', 'You stay untouchable for twice as long but get to throw the bomb far less often.', { add: { dur: 2 }, mul: { cd: 1.6 } }),
    r('Pfefferbombe', 'Pepper Bomb', 'Alle müssen niesen und schleudern sich dabei selbst gegen Wände und Kollegen. Schutz bietet das keinen.', 'Everyone has to sneeze, and they fling themselves into walls and each other. It won’t protect you, though.', { set: { v: 'pepper', stun: 0, buff: null }, mul: { mult: 1.6 } }),
    r('Niemand da', 'Nobody Here', 'Du wirst unsichtbar. Gegner suchen dich, und dein erster Hieb trifft dreieinhalbmal so hart. Danach sehen sie dich wieder.', 'You turn invisible. Enemies look around for you, and your first strike hits three and a half times as hard. After that they can see you again.', { set: { v: 'gone', stun: 0, dur: 5, buff: { stealth: 3.5, speed: 0.3 } } }),
  ],
  twins: [
    r('Drei Schatten', 'Three Shadows', 'Einer mehr, aber alle drei sind schwächer.', 'One more, but all three are weaker.', { set: { count: 3, max: 3 }, mul: { mult: 0.78 } }),
    r('Zäher Schatten', 'Stubborn Shadow', 'Nur einer, dafür hält er doppelt so lang und schlägt doppelt so hart zu.', 'Just the one, but it lasts twice as long and hits twice as hard.', { set: { count: 1, max: 1, life: 20, hpMul: 2.5 }, mul: { mult: 2 } }),
    r('Schattentheater', 'Shadow Theatre', 'Die Schatten kämpfen kaum. Aber sooft du eine Fähigkeit einsetzt, schlagen sie dort zu, wo sie gerade stehen.', 'The shadows hardly fight. But whenever you use a skill, they strike wherever they happen to be standing.', { set: { mimic: 1.7, life: 12 }, mul: { mult: 0.4 } }),
    r('Drei in einem', 'Three in One', 'Die Schatten bleiben in dir. Jeder deiner Hiebe kommt noch zweimal hinterher.', 'The shadows stay inside you. Every one of your strikes is followed by two more.', { set: { type: 'buff', dur: 8, buff: { echo: 2 } } }),
  ],
  wire: [
    r('Spinnennetz', 'Spider’s Web', 'Fünf kurze Drähte von einem Punkt aus. Sie reißen früher.', 'Five short wires from a single point. They snap sooner.', { set: { v: 'web', len: 2.9, range: 6, dur: 4.5 }, mul: { mult: 0.5 } }),
    r('Unter Strom', 'Live Wire', 'Wer hängen bleibt, bekommt einen Schlag, und der springt über. Schneiden tut der Draht kaum.', 'Whoever gets caught gets a shock, and it jumps across. The wire hardly cuts at all.', { set: { el: 'shock' }, mul: { mult: 0.55 } }),
    r('Wäscheleine', 'Clothesline', 'Auf Halshöhe gespannt. Gegner liegen auf dem Rücken, bluten aber nicht.', 'Strung up at neck height. Enemies end up flat on their backs, but they don’t bleed.', { set: { knock: 1.8, stun: 1.3, el: null }, mul: { mult: 0.7 } }),
    r('Zuziehen', 'Pull Tight', 'Kaum gespannt, ziehst du die Schlinge zu. Alle landen vor deinen Füßen.', 'No sooner is it up than you pull the noose tight. Everyone ends up at your feet.', { set: { v: 'tight', dur: 0.9 }, mul: { mult: 2.2 } }),
  ],
  origami: [
    r('Papierflieger', 'Paper Plane', 'Ein einziger, perfekt gefalteter Flieger. Er geht durch alle hindurch, aber nur geradeaus.', 'One single, perfectly folded plane. It goes through everyone, but only in a straight line.', { set: { count: 1, seek: 0, vis: 'plane', speed: 14, life: 1.4, pierce: 99, size: 0.42 }, mul: { mult: 3, cd: 0.8 } }),
    r('Papiertiger', 'Paper Tiger', 'Er schlägt zu wie ein echter. Einstecken kann er wie Papier.', 'It hits like a real one. It takes hits like paper.', { set: { type: 'summon', minion: 'tiger', max: 1, count: 1, life: 11, mult: 2.4 }, mul: { cd: 2 } }),
    r('Briefbomben', 'Letter Bombs', 'Vier Umschläge mit deiner Unterschrift. Sie sind langsam, aber sie explodieren.', 'Four envelopes signed by you. They are slow, but they explode.', { set: { count: 4, vis: 'letter', explode: 1.4, speed: 5.5, life: 3 }, mul: { mult: 0.8 } }),
    r('Schwarmschutz', 'Paper Shield', 'Die Kraniche bleiben bei dir und fangen Geschosse ab. Angreifen tun sie nur, wer zu nahe kommt.', 'The cranes stay with you and catch incoming shots. They only attack whoever gets too close.', { set: { type: 'orbit', orad: 1.35, ospd: 3.6, dur: 7, guard: 1, seek: 0 }, mul: { mult: 0.28, cd: 2 } }),
  ],
  late: [
    r('Drei Schnitte', 'Three Cuts', 'Es bleibt nicht bei einem. Jeder einzelne ist schwächer.', 'It doesn’t stop at one. Each of them is weaker.', { set: { n: 3 }, mul: { mult: 0.42 } }),
    r('Viel später', 'Much Later', 'Drei Sekunden Stille. Bis dahin haben sie dich fast vergessen.', 'Three seconds of silence. By then they have almost forgotten you.', { set: { delay: 3 }, mul: { mult: 1.55 } }),
    r('Kirschblüten', 'Cherry Blossom', 'Der Schnitt ist nur ein Hauch, aber die Blütenblätter bleiben in der Luft hängen, und sie sind scharf.', 'The cut is no more than a breath, but the petals hang in the air, and they are sharp.', { set: { v: 'petals' }, mul: { mult: 0.45 } }),
    r('Alles auf einmal', 'Everything at Once', 'Du bleibst stehen. Der Schnitt geht durch jeden, den du sehen kannst, aber nicht sehr tief.', 'You stay where you are. The cut goes through everyone in sight, but not very deep.', { set: { v: 'all', radius: 6 }, mul: { mult: 0.8, cd: 1.3 } }),
  ],
  steal: [
    r('Taschenformat', 'Pocket Size', 'Vier kleine Schatten von vier Gegnern. Schwächlinge, aber viele.', 'Four little shadows from four enemies. Weaklings, but there are plenty of them.', { set: { n: 4, life: 7 }, mul: { mult: 0.42 } }),
    r('Festgenagelt', 'Nailed Down', 'Du nagelst den Schatten am Boden fest. Der Gegner kommt nicht weg und steckt Treffer schlecht weg. Mitkämpfen tut niemand.', 'You nail the shadow to the floor. The enemy can’t get away and takes hits badly. Nobody joins your side.', { set: { v: 'nail', dur: 4, mult: 1.8 }, mul: { cd: 0.75 } }),
    r('Schattenmahlzeit', 'Shadow Meal', 'Du isst ihn. Das heilt und macht stark. Schmecken tut es nicht.', 'You eat it. It heals you and makes you strong. It doesn’t taste good.', { set: { v: 'eat', heal: 0.16, dur: 7, buff: { dmg: 0.3 } } }),
    r('Der Größte', 'The Biggest One', 'Nur der Schatten des Stärksten ist gut genug. Er ist riesig und teuer.', 'Only the shadow of the strongest will do. It is huge, and expensive.', { set: { v: 'big', life: 13 }, mul: { mult: 1.9, cost: 1.5, cd: 1.35 } }),
  ],
};

/** Things a knight says. Nothing here would get past Hedda. */
export const INSULTS = [
  { de: 'Eure Königin putzt sich mit Kanalwasser!', en: 'Your queen washes in the gutter!' }, { de: 'Ich habe Suppe gesehen, die gefährlicher war!', en: 'I’ve seen soup more dangerous than you!' },
  { de: 'Hat euch jemand so gemacht, oder war das ein Unfall?', en: 'Did somebody make you like that, or was it an accident?' }, { de: 'Sogar die Hühner im Dorf lachen über euch!', en: 'Even the chickens back home laugh at you!' },
  { de: 'Ihr riecht wie Montag!', en: 'You smell like a Monday!' }, { de: 'Ich kämpfe heute mit der schwachen Hand!', en: 'I’m using my weak hand today!' },
];
export const JOKES = [
  { de: 'Ich trage den Helm nur, damit mir keiner die Haare richtet.', en: 'I only wear the helmet so nobody fixes my hair.' }, { de: 'Ich habe mich hier unten schon dreimal verlaufen. Heute.', en: 'I’ve got lost down here three times. Today.' },
  { de: 'Mein Pferd hat gekündigt.', en: 'My horse handed in its notice.' }, { de: 'Ich dachte, das hier sei der Weinkeller.', en: 'I thought this was the wine cellar.' },
];
