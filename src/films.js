// Glimmerdeep – the films: short moving scenes at the turning points of the story. Texts, order and sounds; the pictures are in shots.js.
// A shot: { scene, a: act, de, en, min: seconds it stays at least, title: big letters in the picture, cue: [[second, sound], …] }
const s = (scene, a, de, en, o = {}) => ({ film: 1, scene, a, de, en, ...o });
const T = (de, en, de2, en2) => ({ de, en, sub: { de: de2, en: en2 } });

/** The way into each act: the open country above, and later the door that leads down. */
export const WAY = [
  [s('land', 0, 'Hinter dem Feldtor fängt das Korn an. Es steht noch. Es ist nur nicht mehr gelb.', 'The grain begins just past the field gate. It’s still standing. It just isn’t yellow any more.', { title: T('Faulfelder', 'Blighted Fields', 'Erster Akt', 'Act One'), min: 7, cue: [[0.2, 'gust'], [1.6, 'slam']] }),
    s('land', 0, 'Niemand hat die Vogelscheuchen umgedreht. Sie schauen trotzdem alle ins Dorf.', 'Nobody has turned the scarecrows round. They’re all facing the village anyway.', { cue: [[1, 'gust']] })],
  [s('land', 1, 'Hinter den Brettern riecht es nach Keller. Dabei stehst du unter freiem Himmel.', 'Behind the boards it smells like a cellar. You’re standing outdoors.', { title: T('Pilzwald', 'Fungal Woods', 'Zweiter Akt', 'Act Two'), min: 7, cue: [[0.2, 'gust'], [1.6, 'slam']] }),
    s('land', 1, 'Hier ist Knoll entlanggegangen. In seinen Fußspuren wachsen jetzt Pilze.', 'Knoll came this way. There are mushrooms growing in his footprints.', { cue: [[1, 'poof']] })],
  [s('land', 2, 'An der letzten Kurve hält der Fuhrmann an. Weiter fährt er nicht, sagt er. Er sagt es sehr leise.', 'At the last bend the carter stops. This is as far as he goes, he says. He says it very quietly.', { title: T('Scherbenhang', 'Shard Slopes', 'Dritter Akt', 'Act Three'), min: 7, cue: [[0.2, 'gust'], [1.6, 'slam']] }),
    s('land', 2, 'Am Hang klirrt es. Dabei geht gar kein Wind.', 'Something is tinkling up on the slope. There’s no wind.', { cue: [[0.8, 'ice'], [2.6, 'ice']] })],
  [s('land', 3, 'Am Landungssteg brennt eine Lampe. Dort hat seit sechzig Jahren niemand mehr eine angezündet.', 'There’s a lamp burning on the landing stage. Nobody has lit one there for sixty years.', { title: T('Ertrunkenes Ufer', 'Drowned Shore', 'Vierter Akt', 'Act Four'), min: 7, cue: [[0.2, 'gust'], [1.6, 'slam']] }),
    s('land', 3, 'Früher hatte das Archiv einen Vorplatz mit Bänken. Die Bänke schwimmen noch.', 'The archive used to have a courtyard with benches. The benches are still afloat.', { cue: [[1.2, 'thud']] })],
  [s('land', 4, 'Hinter Graustein hört die Straße auf, und der Schnee fängt an. Vor hundert Jahren ist hier Wolfram gegangen.', 'Beyond Greystone the road stops and the snow begins. Wolfram came this way a hundred years ago.', { title: T('Frostpass', 'Frost Pass', 'Letzter Akt', 'The Last Act'), min: 7, cue: [[0.2, 'gust'], [1.6, 'slam'], [4, 'gust']] }),
    s('land', 4, 'Im Schnee sind Fußspuren. Sie führen alle nur in eine Richtung.', 'There are footprints in the snow. They all go the same way.', { cue: [[0.6, 'gust']] })],
];
export const DOOR = [
  [s('door', 0, 'Jemand hat die Kellertür von außen verriegelt. Die Kratzspuren sind innen.', 'Somebody has bolted the cellar door from the outside. The scratches are on the inside.', { title: T('Fäulniskeller', 'Rot Cellars', '', ''), min: 7, cue: [[0.8, 'chest'], [2, 'slam']] })],
  [s('door', 1, 'Da unten ist es warm und feucht. Irgendetwas atmet, und es hat keine Lunge.', 'It’s warm down there, and damp. Something is breathing, and it hasn’t got any lungs.', { title: T('Sporengrotte', 'Spore Grotto', '', ''), min: 7, cue: [[0.8, 'inhale'], [2, 'slam'], [4.4, 'inhale']] })],
  [s('door', 2, 'Am Förderkorb hängen zwölf Jacken. Die Schicht wollte abends wieder oben sein.', 'There are twelve jackets hanging by the lift. The shift meant to be back up by evening.', { title: T('Scherbenminen', 'Shard Mines', '', ''), min: 7, cue: [[0.8, 'clang'], [2, 'slam']] })],
  [s('door', 3, 'Das Wasser geht dir bis zu den Knien. Am Eingang hängt noch das Schild: Ruhe bitte.', 'The water comes up to your knees. The sign is still up by the door: Silence, please.', { title: T('Versunkenes Archiv', 'Sunken Archive', '', ''), min: 7, cue: [[0.8, 'poof'], [2, 'slam']] })],
  [s('door', 4, 'Vierhundertzwölf Stufen. Vierzehn Wächter sind sie hinabgestiegen und wieder herauf. Der fünfzehnte nur hinab.', 'Four hundred and twelve steps. Fourteen watchmen went down them and came back up. The fifteenth only went down.', { title: T('Wachtfeste', 'Watch Keep', '', ''), min: 7, cue: [[0.8, 'stairs'], [2, 'slam']] })],
];
const face = (a, t) => s('face', a, '', '', { title: t, min: 5, cue: [[0.1, 'inhale'], [1.5, 'roar'], [1.55, 'quake']] });
/** Before a guardian. What they have to say comes right after it. */
export const BEFORE = {
  ratqueen: [
    s('hall', 0, 'Hinter der letzten Tür ist es so warm wie in einer Backstube.', 'Behind the last door it’s as warm as a bakery.', { cue: [[0.3, 'chest']] }),
    s('eyes', 0, 'Erst siehst du zwei Augen. Dann hörst du auf zu zählen.', 'At first you see two eyes. Then you stop counting.', { min: 6, cue: [[0.8, 'paw'], [2.2, 'paw'], [3.4, 'paw']] }),
    face(0, T('Die Aasmutter', 'The Carrion Mother', 'Königin der Brut', 'Queen of the Brood'))],
  knollo: [
    s('hall', 1, 'Mitten in der Grotte hat jemand ein Beet angelegt. Mit Schnur und Stöckchen, ganz gerade.', 'Somebody has laid out a vegetable bed in the middle of the grotto. With string and little sticks, dead straight.', { cue: [[0.3, 'inhale']] }),
    s('bed', 1, 'Der Spaten steckt noch in der Erde. Die Hand am Griff gehört zum Beet.', 'The spade is still in the ground. The hand on the handle belongs to the bed.', { min: 6, cue: [[1.6, 'raise'], [4.2, 'raise']] }),
    face(1, T('Knoll', 'Knoll', 'der Überwucherte', 'the Overgrown'))],
  crab: [
    s('hall', 2, 'Im tiefsten Stollen brennt noch Licht. Die Schicht steht am Flöz und arbeitet nicht.', 'There’s still a light in the deepest tunnel. The shift is standing at the seam. Nobody is working.', { cue: [[0.3, 'clang']] }),
    s('shift', 2, 'Keiner dreht sich um. Dann doch. Einer.', 'Nobody turns round. Then one of them does.', { min: 6.5, cue: [[0.8, 'ice'], [3.6, 'clang'], [4.6, 'shatter']] }),
    face(2, T('Steiger Brack', 'Foreman Brack', 'der Scherbenpanzer', 'the Shardshell'))],
  kleckso: [
    s('hall', 3, 'Zwischen den Regalen kratzt eine Feder. Der Mann, dem sie gehört, ist seit sechzig Jahren tot.', 'A quill is scratching somewhere between the shelves. The man it belongs to has been dead for sixty years.', { cue: [[0.4, 'tick'], [0.9, 'tick'], [1.3, 'tick'], [2.1, 'tick'], [2.5, 'tick']] }),
    s('book', 3, 'Er trägt gerade jemanden in sein Verzeichnis ein. Der Name kommt dir bekannt vor.', 'He’s entering somebody in his register. The name looks familiar.', { min: 7, cue: [[0.7, 'tick'], [1.1, 'tick'], [1.6, 'tick'], [2, 'tick'], [2.6, 'tick'], [3.1, 'tick'], [4.4, 'poof']] }),
    face(3, T('Corvin', 'Corvin', 'der Tintenschatten', 'the Ink Shade'))],
  king: [
    s('hall', 4, 'Am Ende der Treppe steht ein Tor, so hoch wie eine Kirche. Davor steht ein Mann.', 'At the bottom of the stairs there’s a gate as tall as a church. A man is standing in front of it.', { min: 7, cue: [[0.3, 'stairs']] }),
    s('wall', 4, 'Er ritzt noch den Strich für heute fertig. Dann dreht er sich um.', 'He finishes scratching today’s line into the wall. Then he turns round.', { n: 4, min: 6.5, cue: [[0.8, 'swing'], [2, 'swing'], [4.2, 'order']] }),
    face(4, T('Wolfram', 'Wolfram', 'der letzte Nachtwächter', 'the last Night Watchman'))],
};
const burst = (a) => s('burst', a, '', '', { min: 4.6, cue: [[0.2, 'inhale'], [1.9, 'thunder'], [2, 'level']] });
/** After the fight, while the guardian is becoming somebody again. */
export const AFTER = {
  ratqueen: [burst(0), s('brood', 0, 'Die Kleinen kommen aus den Ecken und legen sich zu ihr, bis man den Boden nicht mehr sieht.', 'The little ones come out of the corners and lie down beside her, until you can’t see the floor.', { min: 6, cue: [[1, 'paw'], [2.4, 'paw']] })],
  knollo: [burst(1), s('bloom', 1, 'Erst fallen die Blüten ab, dann die Ranken. Darunter steht ein Mann mit Erde unter den Fingernägeln.', 'First the blossoms drop off, then the vines. Underneath stands a man with dirt under his fingernails.', { min: 6, cue: [[1, 'poof']] })],
  crab: [burst(2), s('shell', 2, 'Der Panzer springt. Darin holt jemand Luft.', 'The shell splits. Somebody inside it takes a breath.', { min: 6, cue: [[0.7, 'shatter'], [1.9, 'shatter'], [3.2, 'inhale']] })],
  kleckso: [burst(3), s('quiet', 3, 'Die Feder hört auf zu kratzen. Im ganzen Archiv tropft nur noch das Wasser.', 'The quill stops scratching. All you can hear in the archive now is water dripping.', { min: 6, cue: [[1, 'tick'], [2.8, 'tick'], [4.6, 'tick']] })],
  king: [burst(4), s('staff', 4, 'Der Stab fällt auf den Stein. Hundert Jahre lang hat er ihn nicht losgelassen.', 'The staff falls on the stone. He hasn’t let go of it in a hundred years.', { min: 6, cue: [[1.5, 'clang'], [1.9, 'clang']] })],
};
/** When the flame is picked up, and what somebody far below is doing meanwhile. */
export const FLAME = [
  [s('lift', 0, 'Die Herdflamme wiegt fast nichts. Zum ersten Mal seit einem Monat hast du warme Hände.', 'The Hearth Flame weighs next to nothing. For the first time in a month, your hands are warm.', { min: 6, cue: [[0.8, 'raise'], [2, 'win']] }),
    s('wall', 0, 'Weit unten ritzt jemand einen Strich in eine Wand. Er macht das schon ziemlich lange.', 'Far below, somebody scratches a line into a wall. He’s been doing it for quite a while.', { n: 0, min: 6, cue: [[1, 'swing'], [2.2, 'swing']] })],
  [s('lift', 1, 'Die Saatflamme kitzelt. Als du nach unten schaust, wächst aus deinem Stiefel ein Blatt.', 'The Seed Flame tickles. When you look down, there’s a leaf growing out of your boot.', { min: 6, cue: [[0.8, 'raise'], [2, 'win']] }),
    s('wall', 1, 'Weit unten ist eine Wand voll. Er fängt die nächste an.', 'Far below, a wall is full. He starts on the next one.', { n: 1, min: 6, cue: [[1.4, 'swing'], [2.6, 'swing']] })],
  [s('lift', 2, 'Die Schmiedeflamme summt. Im ganzen Stollen summen die Nägel mit.', 'The Forge Flame hums. All along the tunnel, the nails hum with it.', { min: 6, cue: [[0.8, 'raise'], [2, 'win']] }),
    s('wall', 2, 'Weit unten hält jemand inne. Er glaubt, er hört Schritte auf der Treppe. Das glaubt er seit neunzig Jahren.', 'Far below, somebody stops and listens. He thinks he can hear footsteps on the stairs. He’s been thinking that for ninety years.', { n: 2, min: 7, cue: [[0.8, 'swing'], [3.4, 'thud'], [4.2, 'thud']] })],
  [s('lift', 3, 'Die Gedenkflamme zeigt dir den Tag, an dem du geschworen hast. Du hattest ganz vergessen, dass es geregnet hat.', 'The Memory Flame shows you the day you took your oath. You’d forgotten that it rained.', { min: 6.5, cue: [[0.8, 'raise'], [2, 'win']] }),
    s('wall', 3, 'Weit unten greift jemand nach seinem Stab. Vier Flammen sind fort. Die fünfte gibt er nicht her.', 'Far below, somebody reaches for his staff. Four flames are gone. He isn’t giving up the fifth.', { n: 3, min: 6.5, cue: [[1.2, 'clang'], [3.4, 'order']] })],
  [s('lift', 4, 'Die Wachflamme ist die kleinste von allen. Trotzdem bist du auf einmal kein bisschen müde mehr.', 'The Watch Flame is the smallest of the five. All of a sudden you’re not the least bit tired.', { min: 6, cue: [[0.8, 'raise'], [2, 'win']] }),
    s('eye', 4, 'Hinter dem Tor macht etwas sehr Großes das Auge zu.', 'Behind the gate, something very large closes its eye.', { min: 7, cue: [[0.6, 'boss'], [4, 'sleep']] })],
];
const GUARD = ['ratqueen', 'knollo', 'crab', 'kleckso', 'king'];
/** Everything that can be watched again in the chronicle, act by act. seen(P): whether this hero has got that far. */
export const REEL = GUARD.flatMap((g, a) => [
  { id: 'way' + a, pages: WAY[a], name: WAY[a][0].title }, { id: 'door' + a, pages: DOOR[a], name: DOOR[a][0].title },
  { id: 'pre' + a, pages: BEFORE[g], name: BEFORE[g][2].title, k: 'before' }, { id: 'post' + a, pages: AFTER[g], name: BEFORE[g][2].title, k: 'after' },
  { id: 'flame' + a, pages: FLAME[a], name: null, a },
].map((r) => ({ ...r, act: a, seen: (P) => P.acts > a || !!P.flags['f_' + r.id] })));
/** How long a shot stays if nobody presses anything: long enough to read it slowly. */
export const stay = (p, text) => Math.max(p.min || 5.5, 1.8 + text.length / 13);
