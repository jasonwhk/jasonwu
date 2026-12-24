/* Every flight. Metres, x to the right and y up.
   land: points of the ground, start: where the glider hangs on its ramp, field: the bales to land between.
   ship: b wing length, c wing width, k wing curve (0 to 1), n nose weight (0 to 1). tune: which of these the player may change, fit: values that work.
   load: [kg, metres ahead of the wing, picture]. wind: m/s, to the right is positive. lifts: rising (w > 0) or sinking air, r is half its width.
   things: [picture, x, size or height, scale]. way: what "Show me" does, see pilot() in engine.js. */
const SHIP = { b: 10, c: 1.1, k: .3, n: .6 };
export const CHAPTERS = ['Lift', 'Wings', 'Balance', 'Drag and speed', 'Rising air'];
export const LEVELS = [
  { ch: 0, t: 'First hop', say: 'Truffle built a glider. Launch it, then hold the stick down to dip the nose and up to raise it. Land between the hay bales.',
    why: 'A wing pushes air down, and the air pushes the wing up. That push is lift, and it only comes while the glider keeps moving.',
    ship: SHIP, land: [[-60, 19], [10, 19], [45, 5], [90, 1], [160, 0], [460, 0]], start: [6, 22.5], field: [165, 285], apples: [[60, 20], [110, 14], [155, 9]],
    things: [['barn', -22], ['tree', 345], ['tree', 357, 0, 1.2], ['cow', 120], ['sheep', 318], ['poplar', 390], ['poplar', 397], ['cow', 135]], way: [[60, 20], [110, 14], [155, 9], ['land', 172]]},
  { ch: 0, t: 'Up is not free', say: 'You have no engine. Dip the nose to gain speed, then spend that speed to climb again. Catch the apples on the way.',
    why: 'Height and speed are two forms of the same energy. A glider can swap one for the other, but the air keeps a little each time.',
    ship: SHIP, land: [[-60, 44], [10, 44], [50, 14], [110, 6], [200, 8], [300, 2], [640, 0]], start: [6, 47.5], field: [390, 500], apples: [[70, 29], [130, 34], [200, 21], [265, 24], [330, 14]],
    things: [['tree', -20], ['tree', 100, 0, .9], ['sheep', 140], ['sheep', 148], ['mill', 228, 0], ['cow', 350], ['tree', 560], ['poplar', 580]], way: [[70, 29], [130, 34], [200, 21], [265, 24], [330, 14], ['land']]},
  { ch: 0, t: 'Too greedy', say: 'Hold the stick up until the wing lets go and the glider drops. That is a stall. Let go of the stick to catch it, then land.',
    why: 'Point a wing too steeply into the air and the air can no longer follow its top side. The smoke tears off and the lift falls away. Nose down fixes it.',
    need: 'stall', ship: SHIP, land: [[-60, 74], [12, 74], [50, 30], [110, 8], [190, 2], [760, 0]], start: [6, 77.5], field: [370, 590], apples: [[330, 22]],
    things: [['church', -45], ['tree', 150], ['sheep', 220], ['cow', 285], ['tree', 640], ['tree', 655, 0, 1.3]], way: [['stall'], [330, 22], ['land']]},
  { ch: 0, t: 'Over the hedge', say: 'Clear the trees, then come down in a short field. Fly slowly with the nose a little up, but keep away from the stall.',
    why: 'Slow air gives less lift, so a slow wing has to meet it at a steeper angle. Pilots call that the angle of attack, and it runs out at the stall.',
    ship: SHIP, land: [[-60, 32], [10, 32], [46, 8], [100, 2], [500, 0]], start: [6, 35.5], field: [300, 392], apples: [[90, 30], [170, 21], [250, 13.5]], ponds: [[402, 440]],
    things: [['tree', 240, 0, .9], ['tree', 249, 0, .8], ['tree', 258, 0, .85], ['cow', 150], ['sheep', 330], ['poplar', 455], ['barn', -26]], way: [[90, 30], [170, 21], [250, 13.5], ['land', 304]]},

  { ch: 1, t: 'The pumpkin', say: 'The pumpkin weighs as much as Truffle. Give the glider wider wings before you launch, or it will come down too fast to stop.',
    why: 'More wing holds up more weight at the same speed. With small wings a heavy glider still flies, but it has to go much faster.',
    ship: { ...SHIP, c: .8 }, tune: ['c'], fit: { c: 1.8 }, load: [75, 0, 'pumpkin'], push: 13.5, land: [[-60, 28], [10, 28], [40, 10], [90, 4], [440, 0]], start: [6, 31.5], field: [240, 300], apples: [[80, 23], [140, 16], [190, 9]], ponds: [[306, 350]],
    things: [['barn', -30], ['sheep', 110], ['cow', 160], ['tree', 370], ['tree', 382, 0, 1.2]], way: [[80, 23], [140, 16], [190, 9], ['land', 242]]},
  { ch: 1, t: 'Across the lake', say: 'It is a long way over the water. Stretch the wings and glide gently.',
    why: 'Air slips around the tips of a wing and makes a whirl that drags on it. Long, narrow wings lose less to their tips. That is why an albatross has them.',
    ship: { ...SHIP, b: 7 }, tune: ['b'], fit: { b: 16 }, land: [[-60, 32], [10, 32], [30, 12], [52, -1], [80, -3], [470, -3], [496, 0], [700, 0]], start: [6, 35.5], field: [502, 590], apples: [[130, 29], [270, 21], [410, 12]], ponds: [[55, 490]],
    things: [['tree', -20], ['boat', 200], ['boat', 350], ['tree', 640], ['tree', 650], ['cow', 545]], way: [[130, 29], [270, 21], [410, 12], ['land']]},
  { ch: 1, t: 'Into the wind', say: 'A stiff wind blows against you. Big slow wings would hardly get anywhere, so make them small and fast.',
    why: 'The wing only feels the air around it. Against the wind you still fly at your usual speed, but the ground passes much more slowly.',
    ship: { ...SHIP, c: 1.8 }, tune: ['c'], fit: { c: .7 }, wind: -8.5, reach: 6, land: [[-60, 46], [10, 46], [55, 12], [120, 3], [480, 0]], start: [6, 49.5], field: [305, 380], apples: [[100, 38], [180, 27], [260, 14]],
    things: [['mill', -30], ['tree', 90], ['mill', 215], ['sheep', 180], ['poplar', 410], ['poplar', 418], ['poplar', 426]], way: [[100, 38], [180, 27], [260, 14], ['land']]},
  { ch: 1, t: 'Raft landing', say: 'The raft is short, so touch down as slowly as you can. More curve lets the wing fly slower, and the length and width still count.',
    why: 'A curved wing bends more air downward, so it can carry you at a lower speed. Airliners do the same when their flaps slide out for landing.',
    ship: { ...SHIP, k: 0 }, tune: ['b', 'c', 'k'], fit: { b: 12, c: 1.7, k: 1 }, land: [[-60, 26], [10, 26], [34, 6], [54, -1], [80, -3], [240, -3], [242, 0], [286, 0], [288, -3], [350, -3], [390, 6], [440, 8]], start: [6, 29.5], field: [242, 286], raft: true, apples: [[90, 20], [150, 13], [205, 6]], ponds: [[55, 241.4], [286.6, 368]],
    things: [['barn', -30], ['boat', 150], ['tree', 400], ['tree', 412, 0, 1.2]], way: [[90, 20], [150, 13], [205, 6], ['land', 246]]},

  { ch: 2, t: 'Wobbly', say: 'This nose is too light, so every wobble grows. Put turnips in the nose until the balance reads steady.',
    why: 'When the weight sits ahead of the wing, a gust that lifts the nose also makes the tail push it back down. The glider corrects itself, like a dart.',
    ship: { ...SHIP, n: 0 }, tune: ['n'], fit: { n: .62 }, land: [[-60, 48], [10, 48], [55, 16], [120, 5], [260, 1], [680, 0]], start: [6, 51.5], field: [390, 510], apples: [[100, 43], [210, 32], [330, 19]],
    things: [['barn', -28], ['cow', 130], ['tree', 180], ['tree', 192, 0, .8], ['sheep', 380], ['tree', 570]], way: [[100, 43], [210, 32], [330, 19], ['land']]},
  { ch: 2, t: 'Milk run', say: 'The milk churn rides up front and pulls the nose down. Take turnips out until the glider can climb over the trees.',
    why: 'A little nose weight keeps you steady, too much makes you a brick. The tail is a lever, and it can only lift so much.',
    ship: { ...SHIP, n: 1 }, tune: ['n'], fit: { n: .15 }, load: [40, 2.4, 'churn'], land: [[-60, 39], [10, 39], [50, 12], [100, 4], [560, 0]], start: [6, 42.5], field: [355, 430], apples: [[70, 28], [120, 32], [200, 23], [290, 12]],
    things: [['barn', -30], ['tree', 138, 0, 1.9], ['tree', 152, 0, 1.6], ['cow', 90], ['sheep', 230], ['tree', 490], ['tree', 502]], way: [[70, 28], [120, 32], [200, 23], [290, 12], ['land']]},
  { ch: 2, t: 'Three goats', say: 'Three goats sit in the tail. You need nose weight to balance them, and enough wing to carry it all.',
    why: 'Balance and lift are separate questions. First put the middle of the weight just ahead of the wing, then check that the wing is big enough.',
    ship: { ...SHIP, c: .8, n: .3 }, tune: ['c', 'n'], fit: { c: 1.7, n: .95 }, load: [46, -1.5, 'goats'], push: 14, land: [[-60, 42], [10, 42], [55, 14], [110, 5], [250, 1], [560, 0]], start: [6, 45.5], field: [375, 478], apples: [[100, 37], [210, 26], [320, 13]], ponds: [[486, 520]],
    things: [['tree', -25], ['cow', 120], ['tree', 250, 0, .8], ['sheep', 180], ['tree', 530]], way: [[100, 37], [210, 26], [320, 13], ['land', 378]]},
  { ch: 2, t: 'Loop the loop', say: 'Dive until you are really fast, then hold the stick up all the way round. A heavy nose turns too slowly, and a very light one stalls the wing.',
    why: 'Most of the time lift holds you up. In a loop it pulls you around the circle, so at the bottom the wing carries several times your weight.',
    need: 'loop', ship: { ...SHIP, n: 1 }, tune: ['n'], fit: { n: .65 }, land: [[-60, 112], [12, 112], [46, 60], [104, 14], [190, 2], [860, 0]], start: [6, 115.5], field: [390, 680], apples: [[104, 81], [350, 30]],
    things: [['church', -45], ['crowd', 372], ['balloon', 270, 92], ['tree', 740], ['tree', 752, 0, 1.2], ['cow', 330]], way: [['loop', 29], [350, 30], ['land']]},

  { ch: 3, t: 'Down the well', say: 'The field is right below you. Open the air brakes to come down steeply without racing.',
    why: 'Drag pulls back against your motion. The brakes stir up the air on purpose, and that takes away the energy a dive would turn into speed.',
    brake: true, ship: SHIP, land: [[-60, 62], [12, 62], [34, 26], [62, 3], [100, 0], [250, 0], [285, 22], [307, 58], [380, 66]], start: [6, 65.5], field: [165, 238], apples: [[55, 54], [95, 36], [135, 17]],
    things: [['tree', -20], ['tree', 90, 0, .8], ['sheep', 125], ['sheep', 132], ['tree', 335], ['tree', 347, 0, 1.2]], way: [[55, 54], [95, 36], [135, 17], ['land', 172]]},
  { ch: 3, t: 'Under the bridge', say: 'Dive under the bridge, then use the speed to zoom up over the church.',
    why: 'Speed is worth more the more you have. At twice the speed you carry four times the energy, so you can climb four times as high.',
    ship: { ...SHIP, n: .5 }, land: [[-60, 64], [12, 64], [46, 20], [82, 2], [105, -2], [130, 2], [165, 4], [250, 2], [640, 0]], start: [6, 67.5], field: [380, 490], apples: [[108, 9], [192, 31], [310, 16]], ponds: [[92, 118]],
    things: [['bridge', 108, 34, 18], ['church', 192, 0, .85], ['cow', 165], ['tree', 260], ['sheep', 350], ['tree', 560], ['poplar', 575]], way: [[62, 28], [84, 13], [108, 9], [128, 11], [162, 27], [192, 31], [310, 16], ['land']]},
  { ch: 3, t: 'Barnstorming', say: 'Both ends of the big barns are open. Fly low through them, hop the hedge in between and stop before the pond.',
    why: 'Drag grows with the square of your speed. Flying twice as fast through the same air costs four times the push.',
    brake: true, ship: { ...SHIP, b: 8, c: 1.3 }, land: [[-60, 54], [10, 54], [45, 14], [80, 1], [520, 0]], start: [6, 57.5], field: [232, 320], apples: [[105, 6.5], [160, 13], [215, 6]], ponds: [[330, 375]],
    things: [['shed', 105, 12], ['tree', 160, 0, .75], ['shed', 215, 11.5], ['cow', 130], ['sheep', 185], ['sheep', 292], ['tree', 380]], way: [[60, 25], [84, 9], [105, 6.5], [120, 7.5], [142, 13], [160, 13.5], [176, 12], [198, 6.4], [215, 6], ['land', 262]]},

  { ch: 4, t: 'Warm field', say: 'The sun heats the dark field and the air above it rises. Fly into it and tap Turn again and again to stay inside.',
    why: 'Warm air is lighter than cool air, so it floats up. Inside it you still sink through the air, but the air carries you up faster than that.',
    turns: true, ship: { b: 13, c: 1.2, k: .4, n: .6 }, land: [[-60, 38], [10, 38], [50, 10], [110, 2], [330, 2], [390, 34], [440, 40], [500, 28], [560, 22], [960, 20]], start: [6, 41.5], field: [720, 830], lifts: [{ x: 190, r: 48, w: 4.2, top: 135 }], apples: [[190, 45], [275, 86], [450, 64]],
    things: [['tree', -20], ['cow', 100], ['tree', 300], ['tree', 425], ['tree', 438, 0, 1.2], ['tree', 452], ['sheep', 640], ['poplar', 890]], way: [['up', 190, 90], [275, 86], [450, 64], ['land']]},
  { ch: 4, t: 'Hill wind', say: 'Wind that meets a hill has nowhere to go but up. Turn back and forth in front of the slope until you are high enough to cross.',
    why: 'Gulls hang above cliffs this way without a single wingbeat. The hill bends the wind upward, and the closer you stay, the better it lifts.',
    turns: true, ship: { b: 13, c: 1.1, k: .3, n: .6 }, wind: 8, reach: 70, land: [[-60, 60], [10, 60], [45, 22], [90, 5], [135, 5], [272, 60], [315, 63], [390, 60], [540, 58], [860, 58]], start: [6, 63.5], field: [520, 740], apples: [[130, 49], [310, 87], [400, 78]],
    things: [['mill', -30], ['sheep', 105], ['sheep', 117], ['cow', 135], ['sheep', 345], ['cow', 420], ['poplar', 790]], way: [[130, 49], ['up', 195, 88], [310, 87], [400, 78], ['land']]},
  { ch: 4, t: 'Sinking feeling', say: 'Where some air rises, other air sinks. Do not creep through the blue patches. Dip the nose and dash.',
    why: 'Sinking air takes height for every second you stay in it, so the fast way out is the cheap one. In rising air it is the other way round, so slow down.',
    ship: { b: 13, c: 1, k: .3, n: .6 }, land: [[-60, 70], [12, 70], [55, 24], [120, 6], [640, 0], [860, 0]], start: [6, 73.5], field: [590, 700], lifts: [{ x: 130, r: 38, w: -4.6, top: 140 }, { x: 250, r: 34, w: 4.6, top: 120 }, { x: 360, r: 40, w: -4.6, top: 140 }, { x: 470, r: 30, w: 3.2, top: 90 }], apples: [[130, 53], [250, 44], [360, 32], [470, 20]],
    things: [['barn', -30], ['cow', 190], ['tree', 300], ['tree', 410, 0, .8], ['sheep', 520], ['poplar', 710]], way: [[130, 53], [250, 44], [360, 32], [470, 20], ['land']] },
  { ch: 4, t: 'Stepping stones', say: 'One warm field is not enough for this trip. Climb, glide to the next, and climb again. Shape the wings for a long way.',
    why: 'Glider pilots and storks both cross whole countries like this, from one warm patch to the next, with nothing but sunshine for fuel.',
    turns: true, ship: SHIP, tune: ['b', 'c'], fit: { b: 16, c: 1.1 }, land: [[-60, 40], [10, 40], [50, 12], [110, 3], [300, 2], [520, 6], [780, 2], [900, 0], [1460, 0]], start: [6, 43.5], field: [1250, 1360], lifts: [{ x: 180, r: 44, w: 4, top: 100 }, { x: 400, r: 46, w: -3, top: 130 }, { x: 640, r: 44, w: 4.2, top: 105 }, { x: 860, r: 40, w: -2.6, top: 130 }], apples: [[265, 88], [420, 66], [725, 88], [900, 60]],
    things: [['tree', -25], ['church', 330], ['cow', 100], ['tree', 500], ['tree', 512, 0, 1.3], ['mill', 760], ['sheep', 1060], ['sheep', 1070], ['tree', 1420], ['balloon', 520, 98]], way: [['up', 180, 92], [265, 88], [420, 66], ['up', 640, 95], [725, 88], [900, 60], ['land']]},
  { ch: 4, t: 'When pigs fly', say: 'They said Truffle would win the county fair when pigs fly. Take a pie along, cross the mountain, and prove them right.',
    why: 'Lift from the wings, a nose that finds its balance, height traded for speed, and warm air for fuel. That is everything a glider needs.',
    turns: true, brake: true, ship: { ...SHIP, n: .2 }, tune: ['b', 'c', 'k', 'n'], fit: { b: 15, c: 1.25, k: .4, n: .8 }, load: [20, -1.6, 'pie'], wind: 5, reach: 45,
    land: [[-60, 46], [10, 46], [50, 14], [110, 3], [320, 4], [420, 26], [520, 92], [556, 106], [580, 102], [640, 54], [720, 16], [800, 8], [1290, 6]], start: [6, 49.5], field: [1020, 1120], fair: 1150, lifts: [{ x: 210, r: 46, w: 4.2, top: 145 }, { x: 640, r: 46, w: -5, top: 200 }], apples: [[130, 38], [304, 124], [470, 116], [556, 122], [780, 42]],
    things: [['barn', -30], ['cow', 100], ['tree', 300], ['tree', 312, 0, 1.2], ['tree', 690], ['tree', 704, 0, 1.3], ['fair', 1165], ['balloon', 730, 105]], way: [[130, 38], ['up', 200, 130], [304, 124], [470, 116], [556, 122], [780, 42], ['land']]},
];

/* Open sky: the land goes on for ever, a little different every day. */
export function openSky(seed = Math.floor(Date.now() / 864e5)) {
  let q = seed * 7919 % 2147483647 || 1; const r = (a, b) => { q = q * 48271 % 2147483647; return a + q / 2147483647 * (b - a); };
  const land = [[-60, 60], [12, 60], [60, 16], [120, 4]], lifts = [], apples = [], things = [['barn', -30], ['cow', 150]]; let x = 120;
  for (let i = 0; i < 60; i++) {
    const far = 230 + i * 5 + r(-20, 30), warm = x + r(60, 80); lifts.push({ x: warm, r: r(34, 40), w: r(3.6, 4.4), top: r(105, 145) }, { x: warm + r(105, 135), r: r(42, 52), w: -r(2.8, 3.6 + i * .06), top: 160 });
    for (let k = 1; k <= 3; k++) land.push([x + far * k / 3, k === 3 ? r(0, 8) : r(0, k === 2 ? 26 : 8)]); apples.push([warm, r(45, 90)], [warm + far * .5, r(35, 60)]);
    things.push([['tree', 'cow', 'sheep', 'poplar'][i % 4], warm - 38], ['tree', x + far * .62, 0, r(.8, 1.4)], ['tree', x + far * .67, 0, r(.8, 1.4)], [['church', 'mill', 'barn'][i % 3], x + far * .84]); x += far;
  }
  return { t: 'Open sky', free: true, ch: 9, say: 'Go as far as you can. Climb over the dark fields and land softly wherever you like. The land changes every day.', turns: true, brake: true, tune: ['b', 'c', 'k', 'n'], ship: { b: 14, c: 1.2, k: .4, n: .6 }, land, start: [6, 63.5], field: [40, x], lifts, apples, things, way: [] };
}
