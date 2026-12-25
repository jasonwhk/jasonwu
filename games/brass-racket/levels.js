// Brass Racket: the four missions.
// ground: corners [x, y] of the floor, left to right. y = 400 means a hole up to the next corner. Two corners at one x make a step.
// plats: [x, y, width], can be jumped up through. ents: [kind, x, y or null for the floor, what it drops].
// holds: the view stops at x until the waves are beaten. A wave is words like "b>T": kind, side it comes from (> right, < left, ^ sky), drop.
//   Kinds: b bugler, d drummer, c cymbal player, t tuba, p umbrella, k piano tank, h harp copter. Drops: T I N weapons, + bombs.
//   The floor must be whole from a hold's x to x + 420. The last hold is the boss, 420 before the end.
const LEVELS = [
{ name: 'Harbour alarm', place: 'Quayside, 6 AM', scene: 'harbour', song: 'harbour', boss: 'oompah', bossName: 'Big Oompah', w: 2900,
  ground: [[0, 180], [420, 180], [480, 172], [760, 172], [820, 180], [1010, 180], [1010, 400], [1050, 180], [1700, 180], [1760, 168], [1980, 168], [1980, 180], [2160, 180], [2160, 400], [2204, 180], [2900, 180]],
  plats: [[560, 128, 90], [1240, 134, 84], [1840, 122, 80]],
  ents: [['bug', 300], ['crate', 350, null, 'T'], ['bug', 440], ['bug', 540], ['bug', 600, 128], ['cap', 634, 128, 'bomb'], ['barrel', 700], ['drum', 730], ['bug', 745],
    ['bug', 1110], ['bug', 1150], ['barrel', 1190], ['bug', 1204], ['cap', 1290, 134, 'I'], ['drum', 1300, 134], ['cym', 1330], ['bug', 1370], ['barrel', 1390], ['tub', 1420],
    ['crate', 1720, null, 'cake'], ['bug', 1800], ['drum', 1870, 122], ['cap', 1900, 122, 'T'], ['cym', 1930], ['bug', 2060], ['bug', 2090], ['tub', 2140], ['cap', 2270, null, 'bomb'], ['crate', 2330, null, 'T'], ['bug', 2380], ['drum', 2420], ['cym', 2450], ['tub', 2520]],
  holds: [{ x: 830 - 260, waves: ['b> b> b<', 'd> b> b<+', 'c> b< p^ b>'] }, { x: 1230, waves: ['b> d> b<', 'c> p^ p^', 'h>', 'b> b< d> t>T'] }, { x: 2480, boss: true }] },
{ name: 'Canyon overdue', place: 'Red Shelf Canyon, noon', scene: 'canyon', song: 'canyon', boss: 'boomer', bossName: 'The Boom Balloon', w: 3300,
  ground: [[0, 184], [260, 184], [340, 166], [520, 166], [600, 184], [1160, 184], [1230, 164], [1420, 164], [1480, 176], [1560, 184], [2160, 184], [2220, 170], [2400, 170], [2460, 184], [3300, 184]],
  plats: [[380, 122, 74], [1280, 118, 90], [2260, 124, 90]],
  ents: [['bug', 320], ['bug', 400, 122], ['cap', 430, 122, 'I'], ['drum', 480], ['crate', 520, null, 'bomb'], ['tub', 570], ['car', 690],
    ['bug', 1210], ['bug', 1240], ['cym', 1290], ['cap', 1330, 118, 'fix'], ['drum', 1350, 118], ['barrel', 1400], ['pia', 1470], ['bug', 1530],
    ['tub', 2190], ['bug', 2260], ['drum', 2300, 124], ['cap', 2330, 124, 'N'], ['cym', 2360], ['barrel', 2420], ['bug', 2440], ['crate', 2520, null, 'fix'], ['cop', 2620, 60], ['bug', 2650], ['bug', 2680], ['drum', 2720], ['pia', 2760, null, 'T'], ['cap', 2830, null, 'bomb']],
  holds: [{ x: 660, waves: ['b> b> b> b<', 'c> d> b< b>', 'k>'] }, { x: 1620, waves: ['h>', 'b> b< c> d>', 'k> p^ p^', 'h< b> b>+'] }, { x: 2880, boss: true }] },
{ name: 'Night express', place: 'On the roof of the 23:15', scene: 'train', song: 'train', boss: 'squeeze', bossName: 'Squeezebox', w: 3080,
  ground: [[0, 172], [470, 172], [470, 400], [504, 172], [1020, 172], [1020, 400], [1056, 158], [1220, 158], [1220, 172], [1540, 172], [1540, 400], [1580, 172], [2090, 172], [2090, 400], [2128, 160], [2420, 160], [2420, 172], [2560, 172], [2560, 400], [2600, 172], [3080, 172]],
  plats: [[250, 126, 80], [1360, 124, 96], [2200, 112, 86]],
  ents: [['bug', 260], ['bug', 290, 126], ['cap', 316, 126, 'T'], ['cym', 360], ['bug', 420],
    ['bug', 1100], ['cym', 1150], ['drum', 1180], ['crate', 1250, null, 'I'], ['bug', 1300], ['cap', 1420, 124, 'bomb'], ['drum', 1390, 124], ['cym', 1440], ['tub', 1500],
    ['bug', 2170], ['bug', 2210], ['drum', 2230, 112], ['cap', 2264, 112, 'N'], ['tub', 2330], ['cym', 2380], ['bug', 2450], ['bug', 2500], ['cap', 2620, null, 'T']],
  holds: [{ x: 540, waves: ['b< b> p^ p^', 'c> c< d>', 'h> b> b<T'] }, { x: 1620, waves: ['p^ p^ p^', 'c> c< d> d<', 'h> h<', 'b> b< t> d<+'] }, { x: 2660, boss: true }] },
{ name: 'Closing night', place: 'The Grand Opera, snowing', scene: 'opera', song: 'opera', boss: 'organ', bossName: 'The Grand Organ', w: 3700,
  ground: [[0, 182], [380, 182], [380, 176], [420, 176], [420, 170], [640, 170], [700, 182], [1240, 182], [1240, 176], [1280, 176], [1280, 170], [1600, 170], [1600, 400], [1640, 170], [1760, 170], [1820, 182], [2600, 182], [2600, 176], [2640, 176], [2640, 170], [2960, 170], [3020, 182], [3700, 182]],
  plats: [[470, 124, 90], [1360, 124, 100], [2700, 122, 96]],
  ents: [['bug', 300], ['cym', 340], ['bug', 440], ['drum', 490, 124], ['cap', 530, 124, 'T'], ['tub', 590], ['bug', 640],
    ['cym', 1300], ['bug', 1330], ['drum', 1390, 124], ['cap', 1430, 124, 'N'], ['pia', 1530], ['crate', 1700, null, 'cake'], ['cym', 1720], ['tub', 1800], ['bug', 1840],
    ['bug', 2560], ['drum', 2590], ['cym', 2660], ['cap', 2760, 122, 'I'], ['drum', 2730, 122], ['tub', 2860], ['pia', 2940], ['cap', 3060, null, 'bomb'], ['crate', 3110, null, 'T'], ['crate', 3140, null, 'cake'], ['cym', 3190], ['bug', 3230]],
  holds: [{ x: 720, waves: ['b> b< d> d<', 'c> c< p^ p^T', 'k> b<'] }, { x: 1840 + 60, waves: ['h> p^ p^', 'c> c> d> b<', 'k> d<+ b<', 'h> h< t>I'] }, { x: 3280, boss: true }] },
];
if (typeof module !== 'undefined') module.exports = LEVELS;
