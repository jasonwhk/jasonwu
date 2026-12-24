/* Twenty games of Multiball. After changing a number here, or anything in engine.js, run: node games/multiball/test.js
   Pieces are [kind, x, y, options]; the kinds are explained in engine.js. `s` is one solution, used by Hint and by the test. */
const grid = (k, x0, dx, nx, y0, dy, ny, o) => Array.from({ length: nx * ny }, (_, i) => [k, x0 + dx * (i % nx), y0 + dy * Math.floor(i / nx), o]);
const parked = (k, n, o) => Array.from({ length: n }, (_, i) => [k, i % 2 ? W - 16 - 26 * (i >> 2) : 16 + 26 * (i >> 2), (i >> 1) % 2 ? 424 : 398, { move: true, ...o }]);
const W = 360, ALL = { t: 1, r: 1, b: 1, l: 1 }, POT = { t: 1, r: 1, b: 0, l: 1 };

/* Two reactors: a small one with a single rod, and the big one with three. */
const small = []; for (const x of [70, 130, 230, 290]) small.push(...grid('u', x, 0, 1, 70, 95, 4)); for (const x of [30, 100, 150, 210, 260, 330]) small.push(...grid('h', x, 0, 1, 117 - (x % 60 === 30 ? 25 : 0), 95, 4));
const mid = [50, 137, 223, 310], big = []; for (const x of mid) big.push(...grid('u', x, 0, 1, 65, 100, 4)); for (const x of [22, 50, 78, 112, 137, 162, 198, 223, 248, 282, 310, 338]) for (let j = 0; j < 4; j++) big.push(['h', x, 115 + j * 100 - (j === 3 ? 8 : 0) - (mid.includes(x) ? 0 : 18)]);
const rod1 = y => [{ x: 180, y, w: 14 }], rod3 = y => [{ x: 93, y }, { x: 180, y }, { x: 267, y }];
const boil = (p, lo, hi, k = 'h') => { let i = 0; const n = p.filter(q => q[0] === k).length; return p.map(q => q[0] === k ? [q[0], q[1], q[2], { at: lo + (hi - lo) * ((i++ * 7) % n) / n }] : q); };
const steam = [...small, ...boil([[100, 60], [260, 60], [40, 165], [320, 165], [100, 260], [260, 260], [150, 215]].map(a => ['w', ...a]), 9, 34, 'w')];

export const CHAPTERS = ['Falling apart', 'One ball, many balls', 'Keep the pier lit', 'What can go wrong'];
export const LEVELS = [
  { ch: 0, kind: 'half', t: 'Half past gone', n: 64, cols: 8, half: 7, stop: 32, near: 3,
    say: 'These atoms are unstable. Press Start, then press Stop when half of them are gone.',
    fact: 'Nobody can tell which atom goes next. Yet half of a big crowd is always gone after the same time: the half-life.' },
  { ch: 0, kind: 'half', t: 'Lights out', n: 100, cols: 10, half: 6, dark: 1, periods: 3, stop: 13, near: 6,
    say: 'Count the seconds until half are gone. Then it goes dark. Stop when only one in eight is left.',
    fact: 'After one half-life a half is left, then a quarter, then an eighth. It never takes the same bite in atoms, only in share.' },
  { ch: 0, kind: 'fake', t: 'Spot the fake', trays: [0, 0, 0], lives: [5700], left: [31, 15, 29], claims: ['Ship plank, 5,700 years', 'Mummy slipper, 11,400 years', 'Bowling pin, 17,100 years'], answer: 2,
    say: 'All three had 60 carbon-14 atoms when new. Half are gone after 5,700 years. Tap the one whose label lies.',
    fact: 'The pin still has half its carbon-14, so it is 5,700 years old, not 17,100. Museums date wood and bone like this.' },
  { ch: 0, kind: 'half', t: 'Battery for a space probe', trays: [2, 2, 2], lives: [6, 20, 200], names: ['6 s', '20 s', '200 s'], need: [[0, 6.5], [1.5, 6.5], [4, 3], [9, 1.1], [30, .66], [32, .66]], end: 30,
    say: 'Tap the trays to change their atoms, then press Start. Launch needs a lot of power, and it must last to the end.',
    fact: 'Short half-life: bright, but soon gone. Long half-life: lasts, but dim. The Voyager probes have flown on decaying plutonium since 1977.' },

  { ch: 1, kind: 'chain', t: 'Split one', rails: { t: 0, r: 1, b: 0, l: 1 }, goal: 5, shots: 8, par: 6, three: .4,
    p: [['u', 180, 230], ['u', 60, 110], ['u', 300, 70], ['u', 320, 270], ['u', 110, 40], ['b', 150, 140], ['b', 168, 140], ['b', 186, 140], ['b', 276, 160], ['b', 294, 160], ['b', 312, 160], ['b', 250, 330], ['b', 268, 330], ['b', 286, 330]],
    say: 'Drag to aim, then shoot. A slow ball is a neutron, and it splits a uranium atom. The side walls bounce.',
    fact: 'Each split threw out two or three new balls. They were so fast that they just bounced off the other atoms.' },
  { ch: 1, kind: 'chain', t: 'Slow down', rails: POT, burst: 3, shots: 3, par: 2, goal: 12, p: [...grid('u', 55, 83, 4, 60, 62, 4), ...parked('h', 6)], s: [[97, 153], [180, 153], [263, 153], [97, 91], [263, 91], [180, 215]],
    say: 'Fast balls split nothing. Drag the blue posts between the atoms to slow the balls down. Split 12 atoms.',
    fact: 'Now each split leads to more splits. That is a chain reaction, and the stuff that slows the balls is called a moderator.' },
  { ch: 1, kind: 'chain', t: 'Ping-pong or bowling', rails: POT, burst: 3, shots: 3, par: 2, goal: 13, p: [...grid('u', 55, 83, 4, 60, 62, 4), ...parked('h', 7), ...[[97, 60], [263, 60], [97, 184], [263, 184], [180, 122], [97, 280], [263, 280]].map(a => ['l', ...a, { move: true }])], s: [[97, 91], [180, 91], [263, 91], [97, 153], [180, 153], [263, 153], [97, 215]],
    say: 'The grey posts are lead, the blue ones hydrogen. Watch which slows a ball down, and move them. Split 13.',
    fact: 'A ball bounces off heavy lead at full speed. Hydrogen weighs the same as the ball, so it takes speed away. Water is full of hydrogen.' },
  { ch: 1, kind: 'chain', t: 'Critical mass', rails: { t: 0, r: 0, b: 0, l: 0 }, burst: 5, shots: 3, par: 1, goal: 12,
    p: [...[[30, 30], [105, 30], [180, 30], [255, 30], [330, 30], [30, 110], [330, 110], [30, 190], [330, 190], [30, 270], [330, 270], [30, 350], [105, 350], [255, 350], [330, 350]].map(a => ['u', ...a, { move: true }]), ...grid('h', 100, 40, 5, 110, 40, 5)],
    s: Array.from({ length: 15 }, (_, i) => [120 + 40 * (i % 4), 130 + 40 * (i >> 2)]),
    say: 'No walls here, so balls fly away and are lost. Drag the atoms to where a ball will find them. Split 12.',
    fact: 'Spread out, uranium does nothing. Packed together, enough balls stay inside. That amount is called the critical mass.' },
  { ch: 1, kind: 'chain', t: 'Two mirrors', rails: { t: 0, r: 0, b: 0, l: 0 }, pick: 2, burst: 5, shots: 3, par: 2, goal: 14, p: [...grid('u', 36, 52, 4, 36, 52, 4), ...grid('h', 62, 52, 3, 62, 52, 3)], sr: { t: 1, l: 1 },
    say: 'You may close two of the four walls. Tap a wall to close it. Then split 14.',
    fact: 'Real reactors have walls like this too, made of water, graphite or beryllium. They send lost neutrons back in.' },
  { ch: 1, kind: 'chain', t: 'Firebreak', rails: POT, burst: 5, shots: 3, par: 1, goal: 11, save: 3, aim: -1.92,
    p: [...grid('u', 36, 50, 3, 40, 56, 5), ...grid('h', 61, 50, 2, 40, 56, 5), ...grid('h', 36, 50, 3, 68, 56, 4), ['u', 300, 60, { save: true }], ['u', 330, 130, { save: true }], ['u', 290, 200, { save: true }], ['h', 320, 95], ['h', 300, 160], ['h', 330, 190], ['h', 275, 120], ...parked('b', 10)],
    s: Array.from({ length: 10 }, (_, i) => [200, 18 + 24 * i]),
    say: 'Black posts are boron: they swallow balls. Split 11 on the left, but keep the three ringed atoms whole.',
    fact: 'Boron swallows neutrons and nothing else happens. Put it on a stick and you have a control rod.' },

  { ch: 2, kind: 'run', t: 'First light', p: small, rails: ALL, rods: rod1(300), need: [[0, 26], [9, 26]], wide: .42, hold: 12, par: 36, trip: 75,
    say: 'Launch some balls. Drag the boron rod up for more balls, down for fewer. Keep the power in the blue band.',
    fact: 'When every split leads to exactly one more, the power stays level. Engineers call that critical, and it is a good word.' },
  { ch: 2, kind: 'run', t: 'Popcorn rush', p: small, rails: ALL, rods: rod1(300), loop: true, need: [[0, 20], [14, 20, 'Lamps'], [22, 42, ''], [36, 42, 'Popcorn'], [44, 20, ''], [48, 20]], wide: .42, hold: 26, par: 52, trip: 100,
    say: 'The popcorn machine is about to start. Follow the blue band, and move the rod before you need it.',
    fact: 'The power reacts late, so you have to think ahead. Reactor crews do exactly that when a city wakes up.' },
  { ch: 2, kind: 'run', t: 'Nobody comes late', p: small, rails: ALL, rods: rod1(300), late: 0, need: [[0, 30], [9, 30]], wide: .4, hold: 14, par: 38, trip: 75,
    say: 'Until now some balls came out seconds late and calmed things down. Tonight all come at once.',
    fact: 'Much twitchier! In a real reactor less than 1 ball in 100 comes late, and without those few nobody could steer it.' },
  { ch: 2, kind: 'run', t: 'Hands off', p: boil(small, 18, 62), rails: ALL, rods: rod1(300), need: [[0, 34], [9, 34]], wide: .45, hands: true, reset: true, hold: 12, par: 78, trip: 100,
    say: 'The blue posts are water. Too much heat boils them away. Find a spot where you can let go for 12 seconds.',
    fact: 'More heat, less water, fewer slow balls, less heat. This reactor calms itself, and most real ones are built that way.' },
  { ch: 2, kind: 'run', t: 'Three rods', p: big, rails: ALL, rods: rod3(300), even: true, need: [[0, 45], [9, 45]], wide: .4, hold: 14, par: 45, trip: 110,
    say: 'Three rods now. Reach the band and keep all three lamps lit, so that no corner gets too hot or too cold.',
    fact: 'One hot corner can damage the fuel while the total looks fine. Big reactors have dozens of rods to even it out.' },

  { ch: 3, kind: 'run', t: 'Poison', p: small, rails: ALL, rods: rod1(290), xenon: .2, loop: true, need: [[0, 40], [16, 40, 'Big wheel'], [20, 14, ''], [32, 14, 'Break'], [38, 40, ''], [52, 40, 'Big wheel'], [54, 40]], wide: .42, hold: 26, par: 75, trip: 95,
    say: 'Split atoms leave xenon behind, the dark clouds. It swallows slow balls. Watch it pile up during the break.',
    fact: 'Xenon builds up when the power drops and burns off when it climbs. In 1986 a crew at Chernobyl pulled out too many rods to fight it.' },
  { ch: 3, kind: 'run', t: 'The bad machine', p: steam, rails: ALL, rods: rod1(330), need: [[0, 26], [9, 26]], wide: .4, start: 14, hold: 14, par: 50, trip: 60,
    say: 'Here the water only swallows balls, and something else slows them. Heat boils it away, and then what?',
    fact: 'More heat, less water, more balls, more heat. Chernobyl was built like this. The reactors of its kind that still run were changed after the accident.' },
  { ch: 3, kind: 'run', t: 'Used up', p: small.map((q, i) => q[0] === 'u' && i % 2 ? ['g', q[1], q[2]] : q), rails: ALL, rods: rod1(200), charge: 80, breed: .2, start: 14, need: [[0, 22], [9, 22]], wide: .45, hold: 36, par: 60, trip: 75,
    say: 'Fuel wears out. But a grey atom that catches a ball turns into new fuel. Keep going for 36 seconds.',
    fact: 'Grey uranium-238 turns into plutonium, which splits too. In a normal reactor about a third of the power comes from it.' },
  { ch: 3, kind: 'cool', t: 'Off is not off', p: small, rails: ALL, rods: rod1(434), frags: 330, half: 11, kick: 5.2, temp0: 300, max: 1000, cool: .16, battery: 9, end: 50,
    say: 'The chain has stopped, but broken atoms still give off heat. Hold Pump to cool. The battery lasts 9 seconds.',
    fact: 'Rods cannot stop this heat, only time can. At Fukushima the chain stopped at once, but the pumps lost their power.' },
  { ch: 3, kind: 'run', t: 'Saturday night', p: big, rails: ALL, rods: rod3(300), xenon: .12, loop: true, need: [[0, 25], [12, 25, 'Lamps'], [20, 60, ''], [36, 60, 'Bumper cars'], [42, 38, ''], [54, 38, 'Slow dance'], [62, 70, ''], [76, 70, 'Fireworks'], [84, 25, ''], [90, 25]], wide: .38, hold: 60, par: 88, trip: 125,
    say: 'The whole pier is open and everybody wants something. Keep it lit for 60 seconds.',
    fact: 'You ran a reactor for a night. Real ones do it for years, with these same rods, water and late balls. Thanks from the pier!' },
];
export const FREE = { free: true, kind: 'run', t: 'Your own table', p: big, rails: ALL, rods: rod3(300), trip: 170, say: 'No task here. Launch balls, move the rods, tap a wall to open it, and see what the crowd does.' };
