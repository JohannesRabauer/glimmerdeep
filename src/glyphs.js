// Glimmerdeep – the signs of the skills: carved into a dark stone, lit from within. Drawn by hand as vectors, so they are sharp at any size.
// Each sign is a list of strokes on a field of 64 by 64: F = glowing area, L = glowing line (width), D = dark area on top, K = dark line on top; the last entry may be a transform.
const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, os = (...l) => l.map((q) => o(...q)).join('');
const F = (d, tr) => ['F', d, 0, tr], L = (d, w = 4.5, tr) => ['L', d, w, tr], D = (d, tr) => ['D', d, 0, tr], K = (d, w = 2.4, tr) => ['K', d, w, tr];
const turn = (n, fn, x = 32, y = 32, a = 360 / n, from = 0) => Array.from({ length: n }, (_, i) => fn(`rotate(${from + i * a} ${x} ${y})`));
const BONE = '#f0e2bc', RED = '#ff6a55', STEEL = '#ffc27a', FIRE = '#ff9a3c', ICE = '#7fd4ff', BOLT = '#ffe066', LEAF = '#8fe05c', DUSK = '#b79aff', TEAL = '#5fe0c4', ROSE = '#ff9ec4', GOLD = '#ffd058';
const SHIELD = 'M32 7l21 8c1 20-5 33-21 42C16 48 10 35 11 15z', HEART = 'M32 55C7 38 8 13 22 11c6 0 9 4 10 9 1-5 4-9 10-9 14 2 15 27-10 44z', EYE = 'M5 32C16 15 48 15 59 32 48 49 16 49 5 32z', PAW = 'M32 29c9 0 15 8 14 15-1 8-8 8-14 8s-13 0-14-8c-1-7 5-15 14-15z' + os([14, 27, 5.5], [25, 16, 6], [39, 16, 6], [50, 27, 5.5]), FLAME = 'M34 5c2 13 17 18 17 33a19 19 0 0 1-38 0c0-8 4-12 8-18 1 6 3 8 6 9-1-9 1-17 7-24z', HOLE = 'M32 35c4 5 7 8 7 12a7 7 0 0 1-14 0c0-4 4-7 7-12z', DROP = 'M32 6c10 14 17 22 17 32a17 17 0 0 1-34 0C15 28 22 20 32 6z', SKULL = [F('M32 8C17 8 10 18 10 29c0 7 3 11 8 14v10h28V43c5-3 8-7 8-14C54 18 47 8 32 8z'), D(os([23, 29, 6], [41, 29, 6]) + 'M32 36l-3.5 7h7z'), K('M26 46v7M32 46v7M38 46v7')], AIM = [L(o(32, 32, 18), 4.5), F(o(32, 32, 6.5)), L('M32 5v11M32 48v11M5 32h11M48 32h11', 4.5)];
const SIGNS = {
  // necromancer
  buddy: [BONE, ...SKULL],
  boo: [DUSK, F('M32 7c-12 0-19 9-19 21v27l7-6 6 7 6-7 6 7 6-7 7 6V28C51 16 44 7 32 7z'), D('M20 20l9 5-2 5c-5 1-8-4-7-10zM44 20l-9 5 2 5c5 1 8-4 7-10zM32 33c4 0 6 4 6 8s-3 7-6 7-6-3-6-7 2-8 6-8z')],
  teeth: [BONE, F('M7 12h50v9l-5 11-5.5-11L41 32l-4.500-11L32 32l-4.500-11L23 32l-5.500-11L12 32 7 21z'), F('M7 54h50v-8l-5-9-5.500 9-5.500-9-4.500 9L32 37l-4.500 9-4.500-9-5.500 9-5.500-9-5 9z')],
  spear: [BONE, L('M46 18L9 55', 3.6), F('M61 3L34 9l8 7-3 9 9-3 7 8z'), L('M31 20l1 12 12 1M22 29l1 12 12 1M13 38l1 12 12 1', 3.4), K('M56 8L45 19', 2.2)],
  strings: [DUSK, L('M13 13h38M32 7v12', 5), L('M15 14v20M32 18v14M49 14v20', 1.8), F(o(32, 36, 5.5)), L('M15 35l17 11 17-11M32 42v9M32 50l-8 8M32 50l8 8', 4)],
  giant: [BONE, F('M23 7h18v13H23zM9 23h46l-5 18H14zM16 44h12v13H14zM36 44h12l2 13H36z'), D('M26 12h5v4h-5zM34 12h5v4h-5z'), K('M32 25l-3 7 6 3-3 6M17 30h7M41 33h8')],
  coffin: [STEEL, F('M23 6h18l10 15-8 37H21L13 21z'), K('M25 11h14l6 11-6 31H25L19 22z', 2), D('M30 18h4v7h7v4h-7v14h-4V29h-7v-4h7z')],
  dance: [BONE, F(o(32, 14, 7)), D(os([29.500, 13, 1.700], [35, 13, 1.700])), L('M32 23v15M32 26L19 15M32 26l15-7M32 38l-11 8 4 10M32 38l12 5-1 12', 4.5), L('M8 30a25 25 0 0 0 6 20M56 32a25 25 0 0 1-6 18', 2.6)],
  // knight
  spin: [STEEL, ...turn(3, (r) => F('M35 27C30 12 40 5 58 10 48 13 43 20 42 31z', r)), F(o(32, 32, 5))],
  rush: [STEEL, F('M27 13l15-6 15 6c1 19-3 34-15 44C30 47 26 32 27 13z'), K('M42 14v35M31 26h22'), L('M5 20h15M3 32h16M7 44h16', 4)],
  anvil: [STEEL, F('M8 27h48c-2 9-9 11-16 12v6h8v11H16V45h8v-6C14 38 9 34 8 27z'), L(os([32, 19, 4.500], [32, 10, 4.500]), 2.8)],
  lid: [STEEL, F(SHIELD), K('M32 15l14 5c0 14-4 22-14 29-10-7-14-15-14-29z', 2.6), D('M32 21l3 7 7 3-7 3-3 8-3-8-7-3 7-3z')],
  strip: [RED, F('M17 9l9 5h12l9-5 10 12-8 7v28H15V28l-8-7z'), D('M35 14l-9 16 8 3-7 23 17-27-8-3 6-12z')],
  gong: [BOLT, L(o(32, 32, 17), 4.5), F('M36 17L23 35h7l-3 13 14-18h-8z'), L('M8 17c-4 10-4 20 0 30M56 17c4 10 4 20 0 30', 3.6)],
  insult: [RED, F('M6 10h52v31H35L21 57V41H6z'), K('M16 19l9 13M25 19l-9 13M35 18v9M35 32v1M46 18v9M46 32v1', 4)],
  bridge: [STEEL, F('M7 11h5v5h4v-5h6v45H7zM42 11h5v5h4v-5h6v45H42z'), L('M20 46h24', 6), L('M20 24l11 20M44 24L33 44', 2.4), K('M12 26h5M47 26h5', 3)],
  // brawler
  flurry: [FIRE, F('M16 25c0-5 6-6 8-3 1-5 8-5 9 0 2-4 8-3 9 2 4-2 8 0 8 5v12c0 10-7 16-17 16S16 51 16 41z'), K('M24 22v10M33 22v10M42 25v8M16 37h15c6 0 6 8 0 8h-6'), L('M7 12l7 7M32 4v8M57 12l-7 7', 4)],
  kick: [FIRE, F('M12 10l16-4 8 22 18 6c6 3 5 12-1 12H28c-5 0-7-4-8-8z'), K('M17 22l14-4'), L('M5 33l8 4M5 44l12 3M10 56l16-1', 4)],
  tea: [LEAF, F('M16 28h28c4 15-2 26-14 26S12 43 16 28zM43 34c7 0 6-8 13-10-1 12-5 18-14 20zM20 25c2-7 18-7 20 0z'), L('M16 32c-11-2-11 15 1 14', 4), L('M25 14c-4-4 4-5 0-10M35 14c-4-4 4-5 0-10', 2.8)],
  breath: [TEAL, F('M32 8c9 11 9 27 0 38-9-11-9-27 0-38zM9 22c13 2 19 12 20 26C16 47 9 37 9 22zM55 22c-13 2-19 12-20 26 13-1 20-11 20-26z'), L('M13 56h38', 3.6)],
  pass: [TEAL, F(os([13, 32, 7.500], [51, 15, 6], [51, 49, 6])), L('M22 28l19-9M22 36l19 9', 4), K('M10 32h6', 2.6)],
  quake: [FIRE, F('M24 5h16v14h9L32 36 15 19h9z'), F('M5 41h21l6 7-5 4 7 6H15L5 48zM59 41H37l-3 5 8 4-3 8h11l9-10z')],
  head: [FIRE, F(o(32, 48, 8.500) + 'M25 20h14l2 19H23z'), L('M25 36L13 45l2 12M39 36l12 9-2 12M28 20L20 5M36 20l12-6-3-9', 5), D(os([29, 50, 1.700], [35, 50, 1.700])), K('M29 45q3-3 6 0', 1.8)],
  beside: [TEAL, F(o(24, 17, 7.500) + 'M24 27c-9 0-12 8-12 16l-7 11h38l-7-11c0-8-3-16-12-16z'), L('M38 9a8 8 0 0 1 4 15c7 2 9 10 9 18l7 12h-8', 3)],
  // sorcerer
  fire: [FIRE, F('M41 6c15 11 18 30 7 41S17 57 11 45C6 34 13 25 20 20c-1 6 1 9 4 10 0-11 8-20 17-24z'), D('M35 27c7 7 8 14 2 19s-14 1-13-7c3 2 6 2 7 0 1-4 1-8 4-12z')],
  frost: [ICE, ...turn(6, (r) => L('M32 32V7M32 17l-7-6M32 17l7-6', 3.6, r)), F('M32 24l7 4v8l-7 4-7-4v-8z')],
  cloud: [BOLT, F('M17 33C7 33 6 20 16 19c1-10 16-13 20-5 10-3 17 6 13 13-1 4-5 6-8 6z'), F('M31 35l-9 12h7l-4 12 14-16h-8l5-8z'), L('M49 35c7 6-1 11 4 21', 2.6)],
  blink: [BOLT, F('M39 4L14 36h14l-6 24 27-35H34z'), L('M6 18h12M3 28h9M52 40h8M46 50h10', 3)],
  die: [ROSE, F('M32 6l24 12v27L32 58 8 45V18z'), K('M9 18l23 12 23-12M32 30v27', 2.6), D(os([32, 18, 3], [16, 32, 2.800], [24, 47, 2.800], [20, 39.500, 2.800], [40, 44, 2.800], [48, 34, 2.800]))],
  meteor: [FIRE, F(o(23, 42, 14) + 'M31 25L58 5 41 34zM16 26L31 5l-4 20zM39 45l20-15-15 23z'), D(os([19, 39, 3.500], [28, 46, 2.600], [27, 36, 1.800]))],
  frog: [LEAF, F('M10 25a9 9 0 0 1 17-6h10a9 9 0 0 1 17 6c6 5 6 17 2 23-5 8-43 8-48 0-4-6-4-18 2-23z'), D(os([19, 23, 4], [45, 23, 4])), K('M13 40c11 9 27 9 38 0', 3)],
  loop: [ICE, L('M15 20a21 21 0 1 1-3 19', 4.8), F('M7 8l3 20 17-10z'), L('M25 23h15L25 43h15z', 3)],
  // shapeshifter
  panda: [BONE, F(os([32, 35, 21], [14, 16, 8.500], [50, 16, 8.500])), D('M17 28l12 5-3 9c-7 1-11-6-9-14zM47 28l-12 5 3 9c7 1 11-6 9-14zM28 43h8l-4 5z'), K('M23 53l4-3h10l4 3', 2.6)],
  vines: [LEAF, L('M12 58C5 38 30 41 30 28S47 21 44 6', 5), F('M18 43L5 38l14-5zM28 37l14 6-7-12zM36 23L24 14l5 13zM45 16l13 0-11-9z')],
  hex: [ROSE, F('M20 27c0-11 9-16 17-13 9 2 11 11 9 19l9 4-10 4c-1 10-7 16-17 16S9 47 11 36c7 1 9-3 9-9zM25 14c-3-7 3-10 6-5 1-6 8-5 7 1 5-2 7 3 3 6z'), D(o(36, 24, 3)), K('M18 43c4 6 12 6 15 0', 2.6)],
  fox: [FIRE, F('M8 7l16 11h16L56 7c3 18 0 29-9 37L32 58 17 44C8 36 5 25 8 7z'), D('M16 28l12 5-9 4zM48 28l-12 5 9 4z' + o(32, 51, 3.500)), K('M14 16l5 7M50 16l-5 7')],
  hive: [GOLD, F('M32 6c7 0 11 4 12 10 7 2 8 9 6 13 5 5 4 14-1 17-3 7-9 12-17 12s-14-5-17-12c-5-3-6-12-1-17-2-4-1-11 6-13 1-6 5-10 12-10z'), K('M17 18h30M13 30h38M15 45h34', 2.6), D(o(32, 38, 5))],
  flop: [LEAF, F(PAW, 'translate(0 -4)'), L('M5 57h16M27 57h10M43 57h16', 4)],
  herd: [STEEL, F('M6 12c6-3 13-2 17 3h18c4-5 11-6 17-3-2 5-4 8-7 10 3 14-5 24-10 27-3 6-15 6-18 0-5-3-13-13-10-27-3-2-5-5-7-10z'), D('M16 25l11 6-8 3zM48 25l-11 6 8 3z'), K('M22 45c0-9 20-9 20 0s-20 9-20 0z', 2.4), D(os([28.500, 45, 2.300], [35.500, 45, 2.300])), F('M20 42c-8 0-12-6-11-14-7 10-3 24 11 23zM44 42c8 0 12-6 11-14 7 10 3 24-11 23z')],
  tongue: [ROSE, F('M3 7h17c5 8 5 18 0 26H3z'), L('M14 21c18 0 16 22 31 22 11 0 14-10 10-16s-14-2-10 5', 7), D(o(12, 13, 3))],
  // rogue
  fan: [TEAL, ...turn(3, (r) => F('M32 3l8 14h-5v26h5l-8 9-8-9h5V17h-5z', r), 32, 62, 27, -27)],
  roll: [TEAL, L('M51 35a19 19 0 1 1-8-18', 5.5), F('M36 4l20 7-12 16z' + o(32, 33, 6.500))],
  cards: [ROSE, F('M10 12h24v36H10z', 'rotate(-13 22 30)'), D('M28 14h28v40H28z', 'rotate(11 42 34)'), F('M30 16h24v36H30z', 'rotate(11 42 34)'), D('M42 24l7 10-7 10-7-10z', 'rotate(11 42 34)')],
  marbles: [TEAL, F('M31 3l8 24 22 19-25-6-3 21-5-20-25 8 21-20z'), K('M33 32l6-5M33 32l3 8M33 32l-5 9M33 32l-9-3', 2.2)],
  jack: [ROSE, F('M12 39h40v19H12z'), L('M32 39l-10-4 20-5-20-5 20-5-10-4', 3), F(o(32, 13, 7) + 'M20 5l9 2-5 8zM44 5l-9 2 5 8z'), D(os([29.500, 12, 1.500], [34.500, 12, 1.500])), K('M12 45h40', 2.6)],
  luck: [RED, F(DROP), D('M32 24l3 8 8 3-8 3-3 9-3-9-8-3 8-3z')],
  debt: [GOLD, F('M13 6h32v41c0 5 3 10 9 10H23c-7 0-10-5-10-10z'), K('M20 15h18M20 23h18M20 31h10', 3), D(o(37, 40, 5.500))],
  hatch: [DUSK, F('M20 24L26 5h27l-7 19z'), K('M30 10h16l-3 9', 2.4), F('M4 45l14-18h28l14 18v9H4z'), D('M14 44l9-12h18l9 12z')],
  // ninja
  stars: [ICE, F('M32 3l8 21 21 8-21 8-8 21-8-21-21-8 21-8z'), D(o(32, 32, 5.500))],
  hop: [DUSK, F('M38 5a27 27 0 1 0 19 37A23 23 0 0 1 38 5z'), F('M48 13l3 8 8 3-8 3-3 8-3-8-8-3 8-3z')],
  wire: [ICE, F('M4 4l17 5-12 12zM60 60l-17-5 12-12z'), L('M13 13l38 38', 2.8), L('M9 50C26 48 26 26 52 12M20 58c8-16 26-14 36-32', 2.4)],
  smoke: [DUSK, F(os([20, 39, 13], [38, 28, 16], [47, 45, 11], [31, 49, 9])), K('M29 33c1-11 18-9 16 2-1 7-10 6-10 0M14 41c0-6 9-6 9 0', 2.8)],
  origami: [BONE, F('M3 24l23 9L45 5l4 25 12 5-14 4-11 17-9-13-16 3 9-10z'), K('M26 33l10 22M26 33l21 6M45 5L35 35', 2.2)],
  twins: [DUSK, F('M23 6c9 0 13 7 13 16l9 34H3l7-34C10 13 14 6 23 6z'), D('M15 21l16 0-2 7H17z'), F(os([19.500, 24.500, 1.700], [26.500, 24.500, 1.700])), L('M41 8c8 1 11 8 11 15l7 33h-8', 3)],
  late: [ROSE, ...turn(5, (r) => F('M32 30c-10-6-9-17-3-24l3 4 3-4c6 7 7 18-3 24z', r)), K('M4 58L60 8', 6), L('M6 58L60 10', 2.6)],
  steal: [DUSK, F(EYE), D(o(32, 32, 11)), F('M36 23a9.500 9.500 0 1 0 5 13 8 8 0 0 1-5-13z'), L('M12 54l6-7M32 59v-7M52 54l-6-7', 3.6)],
  // traits: three to a class
  necro0: [BONE, L('M18 18l28 28M46 18L18 46', 6.5), F(os([12, 17, 5], [17, 12, 5], [47, 12, 5], [52, 17, 5], [12, 47, 5], [17, 52, 5], [47, 52, 5], [52, 47, 5]))], necro1: [ICE, F('M19 34h26v9c0 9-6 14-13 14s-13-5-13-14z'), L('M21 36V18M28.500 34V9M36 34V9M43 36V18M20 44l-10-11', 5.4), K('M24 45h16', 2.6)], necro2: [RED, F('M10 8h44l-6 25-8-14H24l-8 14zM32 28c6 9 9 13 9 19a9 9 0 0 1-18 0c0-6 3-10 9-19z')],
  knight0: [STEEL, F(SHIELD), K('M11 22h42M13 35h38M20 47h24M32 8v14M24 22v13M40 22v13M32 35v12', 2.4)], knight1: [STEEL, F('M12 7h40v20H12z', 'rotate(28 32 32)'), L('M32 26v32', 7, 'rotate(28 32 32)'), K('M20 7v20M44 7v20', 2.4, 'rotate(28 32 32)')], knight2: [RED, F(FLAME), D(HOLE)],
  monk0: [FIRE, L('M11 10l19 22-19 22M32 10l19 22-19 22', 7)], monk1: [RED, F(HEART), K('M9 32h13l4-9 7 18 5-9h17', 3)], monk2: [FIRE, ...AIM],
  sorc0: [ICE, F('M19 8h26l14 16-27 34L5 24z'), K('M6 24h52M19 8l7 16 6 33 6-33 7-16', 2.2)], sorc1: [LEAF, F('M25 5h14v5h-2v13l16 26c3 5 0 9-5 9H16c-5 0-8-4-5-9l16-26V10h-2z'), D('M21 40h22l6 10c1 2 0 3-2 3H17c-2 0-3-1-2-3z'), F(os([27, 47, 3], [36, 45, 2.200], [40, 49, 1.600]))], sorc2: [GOLD, F('M12 6h40v8L37 32l15 18v8H12v-8l15-18L12 14z'), K('M20 15h24M23 49h18', 3)],
  shifter0: [RED, F(HEART), K('M23 22l18 17M41 22L23 39', 4)], shifter1: [FIRE, F(PAW, 'translate(8 1) scale(.92)'), L('M3 40h9M2 50h12M3 30h5', 3.4)], shifter2: [LEAF, F('M15 5h34c3 23-5 41-20 54C19 45 12 28 15 5z'), D('M31 17c5 8 8 11 8 16a8 8 0 0 1-16 0c0-5 3-8 8-16z')],
  rogue0: [GOLD, F(EYE), D(o(32, 32, 11)), F('M32 22c5 6 5 14 0 20-5-6-5-14 0-20z')], rogue1: [TEAL, L('M5 22h33a8 8 0 1 0-8-9M5 34h46a8 8 0 1 1-8 9M5 46h19a6 6 0 1 1-6 7', 4.8)], rogue2: [GOLD, F(o(33, 18, 14)), K(o(33, 18, 8.500), 2.6), F('M5 40c9-7 16-5 22-1h13c6 0 6 8 0 8H29h13l11-8c6-1 7 5 4 8L43 59H5z')],
  ninja0: [ICE, ...AIM], ninja1: [RED, F('M32 2l8 14v22H24V16zM13 38h38v7H13zM28 45h8v15h-8z'), K('M32 12v24', 2.4)], ninja2: [DUSK, F('M20 7h18v26l16 7c6 4 5 14 1 14H20z'), K('M20 45h34M29 14h9', 2.6), L('M15 12L3 8M14 23H3M15 34L4 39', 4)],
  // the buttons and what the menus count
  u_bag: [FIRE, F('M17 24c0-13 30-13 30 0 8 4 9 12 9 22 0 9-3 12-9 12H17c-6 0-9-3-9-12 0-10 1-18 9-22z'), L('M24 15c0-12 16-12 16 0', 4), K('M12 35h40M20 25v9M44 25v9M20 43h24v11H20z', 2.6), D('M29 32h6v7h-6z')],
  u_star: [GOLD, F('M32 3c3 16 7 21 26 27-19 5-23 11-26 30-3-19-7-25-26-30C25 24 29 19 32 3z'), F('M53 4c1 6 2 8 8 9-6 2-7 4-8 10-1-6-2-8-8-10 6-1 7-3 8-9z')],
  u_book: [BONE, F('M31 16C24 9 14 9 4 12v39c10-3 20-3 27 4zM33 16c7-7 17-7 27-4v39c-10-3-20-3-27 4z'), K('M10 21c6-1 10 0 15 3M10 30c6-1 10 0 15 3M10 39c6-1 10 0 15 3M54 21c-6-1-10 0-15 3M54 30c-6-1-10 0-15 3M54 39c-6-1-10 0-15 3', 2.4)],
  u_home: [STEEL, F('M32 6l27 24-5 5-3-2v24H13V33l-3 2-5-5zM43 7h7v10l-7-6z'), D('M27 57V42c0-7 10-7 10 0v15z'), D(o(32, 28, 4))],
  u_gear: [STEEL, ...turn(8, (r) => F('M27 14l2-11h6l2 11z', r)), F(o(32, 32, 20)), D(o(32, 32, 8.5))],
  u_potion: [RED, F('M25 5h14v5h-3v13c10 3 16 10 16 19 0 10-8 16-20 16s-20-6-20-16c0-9 6-16 16-19V10h-3z'), K('M15 38c6-4 11 4 17 0s11 4 17 0', 2.6), D(os([25, 47, 2.6], [37, 50, 2]))],
  u_boot: [TEAL, F('M20 7h20v24c4 6 18 6 18 17v7H18c2-16 3-30 2-48z'), K('M20 15h20M28 24h12M29 31h11M18 49h40', 2.6), L('M3 22h10M1 33h12M4 44h9', 3.6)],
  u_swords: [STEEL, F('M7 5l10 1 32 33-7 7L9 15zM57 5L47 6 15 39l7 7 33-31z'), L('M38 52l14-14M12 38l14 14M48 48l9 9M16 48l-9 9', 5)],
  u_coin: [GOLD, F(o(32, 32, 26)), K(o(32, 32, 19), 2.6), D('M32 19c6 5 7 9 7 14a7 7 0 0 1-14 0c0-5 1-9 7-14z')],
  u_heart: [RED, F(HEART)], u_candle: [BONE, F('M22 28h20v30H22zM12 54h40v5H12z'), F('M32 3c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z'), K('M26 28v8M36 28v13', 2.6)],
  u_hood: [DUSK, F('M32 5c15 0 23 10 23 25 0 17-9 28-23 28S9 47 9 30C9 15 17 5 32 5z'), D('M14 27c11-6 25-6 36 0l-2 10c-10 4-22 4-32 0z'), F('M20 30l9 3-7 2zM44 30l-9 3 7 2z')],
  u_globe: [ICE, F(o(32, 32, 26)), K('M6 32h52M32 6c-14 14-14 38 0 52M32 6c14 14 14 38 0 52M11 19h42M11 45h42', 2.4)], u_cloud: [ICE, F('M18 50C5 50 3 34 15 31 15 14 38 11 42 26c14-4 22 8 17 17-2 5-6 7-11 7z')],
  u_gift: [ROSE, F('M7 20h50v11H7zM11 34h42v24H11z'), F('M32 20C20 20 14 8 23 6c6 0 8 7 9 14 1-7 3-14 9-14 9 2 3 14-9 14z'), K('M32 20v38', 5)], u_box: [STEEL, F('M8 18h48v38H8zM14 7h36l6 9H8z'), K('M8 18h48M26 30h12', 3)],
  u_scroll: [BONE, F('M14 8h36c7 0 7 9 0 9h-2v30c7 0 6 10 0 10H14c-7 0-7-10 0-10h2V17c-8 0-8-9-2-9z'), K('M23 23h18M23 31h18M23 39h12', 2.8)], u_key: [GOLD, L(o(20, 32, 11), 7), L('M32 32h27M50 32v10M58 32v8', 6)],
  // what else shows up beside them
  lock: ['#9a90a6', F('M12 29h40v28H12z'), L('M20 29v-8a12 12 0 0 1 24 0v8', 5.5), D(o(32, 41, 4.500) + 'M30 42h4v8h-4z')], shrine: [FIRE, F(FLAME), D(HOLE)], rest: [FIRE, F('M34 3c2 10 13 14 13 26a15 15 0 0 1-30 0c0-6 3-9 6-14 1 4 3 6 5 7-1-7 1-13 6-19z'), L('M8 56l48-10M8 46l48 10', 5.5)], carpet: [RED, F('M12 8h40v44l-7-5-6 6-7-6-7 6-6-6-7 5z'), D('M32 17l9 12-9 12-9-12z')], bone: [BONE, ...SKULL], spark: [GOLD, F('M32 4l7 21 21 7-21 7-7 21-7-21-21-7 21-7z')],
};
const seen = new Map();
/** The address of a sign, ready for an <img>. dim: carved, but not lit. */
export function glyph(id, dim = false) {
  const key = id + (dim ? '-' : ''); let url = seen.get(key); if (url) return url; const [col, ...parts] = SIGNS[id] || SIGNS.spark;
  const draw = (paint, lw) => parts.map(([k, d, w, tr]) => (k === 'D' || k === 'K' ? '' : `<path d="${d}"${tr ? ` transform="${tr}"` : ''} ${k === 'F' ? `fill="${paint}" stroke="${paint}" stroke-width="${lw}"` : `fill="none" stroke="${paint}" stroke-width="${w + lw}"`}/>`)).join('');
  const body = parts.map(([k, d, w, tr]) => { const p = k === 'D' || k === 'K' ? 'url(#d)' : 'url(#g)', a = `d="${d}"${tr ? ` transform="${tr}"` : ''}`; return k === 'F' || k === 'D' ? `<path ${a} fill="${p}"/>` : `<path ${a} fill="none" stroke="${p}" stroke-width="${w}"/>`; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="14" y1="4" x2="46" y2="60"><stop offset="0" stop-color="#fffbe9"/><stop offset=".42" stop-color="${col}"/><stop offset="1" stop-color="${mixed(col)}"/></linearGradient><linearGradient id="d" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="64"><stop offset="0" stop-color="#0d0910"/><stop offset="1" stop-color="#2a1a22"/></linearGradient><filter id="b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.4"/></filter></defs><g stroke-linecap="round" stroke-linejoin="round" transform="translate(5 5) scale(.844)"${dim ? ' opacity=".6"' : ''}>${dim ? '' : `<g filter="url(#b)" opacity=".6">${draw(col, 3)}</g>`}<g transform="translate(0 1.600)">${draw('#0b070c', 5)}</g>${body}</g></svg>`;
  url = 'data:image/svg+xml,' + encodeURIComponent(svg); seen.set(key, url); return url;
}
function mixed(c) { const v = parseInt(c.slice(1), 16), f = (n, k) => Math.round(((v >> n) & 255) * k); return `rgb(${f(16, 0.78)},${f(8, 0.52)},${f(0, 0.55)})`; }
export const hasGlyph = (id) => Object.hasOwn(SIGNS, id), GLYPHS = Object.keys(SIGNS);
/** What used to be an emoji. Texts keep them as short names for a sign; on the page they are carved like everything else. */
const FOR = { '🎒': 'u_bag', '✨': 'u_star', '⭐': 'u_star', '🌟': 'u_star', '📖': 'u_book', '📕': 'u_book', '🏠': 'u_home', '⚙': 'u_gear', '🧪': 'u_potion', '👟': 'u_boot', '🥾': 'u_boot', '⚔': 'u_swords', '🪙': 'u_coin', '💰': 'u_coin', '❤': 'u_heart', '💚': 'u_heart', '💔': 'shifter0', '🛡': 'lid', '👊': 'flurry', '🐼': 'panda', '🦊': 'fox', '🎯': 'ninja0', '🥷': 'u_hood', '💀': 'buddy', '☠': 'buddy', '🕯': 'u_candle', '🔥': 'shrine', '🏮': 'shrine', '🌍': 'u_globe', '☁': 'u_cloud', '🎁': 'u_gift', '📦': 'u_box', '📜': 'u_scroll', '🗝': 'u_key', '🔓': 'u_key', '🔒': 'lock', '🔨': 'anvil' };
const PICT = new RegExp('(' + Object.keys(FOR).join('|') + ')\\uFE0F?', 'gu');
function carve(n) {
  if (n.nodeType === 1) { if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT)$/.test(n.tagName)) return; for (const q of [...n.childNodes]) carve(q); return; }
  if (n.nodeType !== 3 || !n.parentNode) return; const parts = n.data.split(PICT); if (parts.length < 2) return; const f = document.createDocumentFragment();
  parts.forEach((p, i) => { if (!(i % 2)) { if (p) f.append(p); return; } const im = new Image(); im.className = 'sign'; im.alt = p; im.draggable = false; im.src = glyph(FOR[p]); f.append(im); }); n.replaceWith(f);
}
/** Watches the page and swaps every emoji that has a sign. */
export function carveAll(root) { if (typeof MutationObserver === 'undefined') return; carve(root); new MutationObserver((l) => { for (const m of l) if (m.type === 'characterData') carve(m.target); else m.addedNodes.forEach(carve); }).observe(root, { childList: true, subtree: true, characterData: true }); }
/** The sign as a picture inside text. */
export const sign = (id, cls = 'sign') => `<img class="${cls}" src="${glyph(id)}" alt="" draggable="false">`;
