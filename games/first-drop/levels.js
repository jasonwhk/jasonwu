/* n: the track's points from left to right. A point with lo and hi can be moved by the player, y is where it begins.
   loop: height of a loop standing at that point (round: a plain circle). gates: speed signs in km/h, at point n or at the end.
   loss: metres of height that friction takes per metre of track. spring: the start is a spring instead of a hill.
   sol: one solution, used by Hint. All levels are checked by solving them with the real physics. */
export const CHAPTERS = ['Height and speed', 'What riders feel', 'Loops', 'Friction', 'Springs', 'Grand finale'];
export const LEVELS = [
  { ch: 0, t: 'The first hill', say: 'The car has no engine. Pull the start high enough to get it over the hill.',
    n: [{ x: 0, y: 12, lo: 8, hi: 25 }, { x: 34, y: 4 }, { x: 70, y: 18 }, { x: 108, y: 4 }], sol: [21],
    why: 'Rolling down turns height into speed. Rolling up turns speed back into height. The car can never climb above the line where it began.' },
  { ch: 0, t: 'Balloon hunt', say: 'Bend the track so the car pops all three balloons.',
    n: [{ x: 0, y: 26 }, { x: 34, y: 14, lo: 2, hi: 28 }, { x: 66, y: 10, lo: 2, hi: 28 }, { x: 98, y: 14, lo: 2, hi: 28 }, { x: 132, y: 4 }],
    balloons: [[34, 5.6], [66, 21.6], [98, 9.6]], sol: [4.5, 20.5, 8.5],
    why: 'The yellow part above the track is speed waiting to become height again. It is thickest in the valleys and thinnest on the hills.' },
  { ch: 0, t: 'Speed trap', say: 'Pass the sign in the valley at 70 to 74 km/h. Only the drop decides the speed.',
    n: [{ x: 0, y: 28 }, { x: 38, y: 16, lo: 2, hi: 24 }, { x: 84, y: 14 }, { x: 128, y: 6 }], gates: [{ n: 1, lo: 70, hi: 74 }], sol: [7.5],
    why: 'A fall of 20 metres always gives about 71 km/h. Twice the speed needs four times the fall.' },
  { ch: 0, t: 'Same height, same speed', say: 'Two signs, one speed: 60 to 64 km/h at both. The start can move too.',
    n: [{ x: 0, y: 16, lo: 10, hi: 32 }, { x: 34, y: 11 }, { x: 68, y: 20 }, { x: 104, y: 4, lo: 2, hi: 22 }, { x: 142, y: 11 }], gates: [{ n: 1, lo: 60, hi: 64 }, { n: 3, lo: 60, hi: 64 }], sol: [26, 11],
    why: 'Without friction the route does not matter. At the same height the car always has the same speed, hill in between or not.' },

  { ch: 1, t: 'Keep the wheels down', say: 'This hill throws the car into the air. Make it gentler, but keep the start where it is.',
    n: [{ x: 0, y: 24 }, { x: 36, y: 2.5, lo: 2, hi: 18 }, { x: 72, y: 13, lo: 4, hi: 23 }, { x: 108, y: 2.5, lo: 2, hi: 18 }, { x: 142, y: 5 }], balloons: [[72, 15.1]], sol: [8, 14, 8],
    why: 'Over a hill the car wants to fly on in a curve. If the track bends away faster than the car falls, the wheels lift off.' },
  { ch: 1, t: 'Float', say: 'Let the riders float for 0.9 seconds on the middle hill, below 0.35 g, without leaving the track.',
    n: [{ x: 0, y: 26 }, { x: 40, y: 8, lo: 2, hi: 22 }, { x: 80, y: 11, lo: 4, hi: 24 }, { x: 120, y: 8, lo: 2, hi: 22 }, { x: 154, y: 5 }], float: { n: 2, t: .9 }, sol: [2.5, 16.5, 3.5],
    why: 'When the track follows the path of a thrown ball, track and riders fall together. The seat stops pushing and they feel weightless.' },
  { ch: 1, t: 'Heavy valley', say: 'Too much force hurts. Reach the station with no more than 4 g, and pass the sign at 80 km/h or more.',
    n: [{ x: 0, y: 30 }, { x: 30, y: 26, lo: 2, hi: 28 }, { x: 62, y: 6, lo: 2, hi: 24 }, { x: 94, y: 25, lo: 2, hi: 26 }, { x: 128, y: 20 }], gates: [{ n: 2, lo: 80 }], gmax: 4, sol: [12, 5, 12],
    why: 'In a valley the track has to push the car upwards. Twice the speed needs four times the push, so fast valleys must be wide.' },

  { ch: 2, t: 'Upside down', say: 'The loop is too tall for this start. Shrink it until the car stays on, but reach the balloon.',
    n: [{ x: 0, y: 23 }, { x: 46, y: 3, loop: 22, lo: 8, hi: 24 }, { x: 96, y: 5 }], balloons: [[46, 17.4]], sol: [15.5],
    why: 'At the top the car needs speed left over, or it falls before it gets round. Reaching the height of the top is not enough.' },
  { ch: 2, t: 'Why loops are not round', say: 'This loop is a perfect circle, and it crushes the riders. Change its shape to stay under 5 g.',
    n: [{ x: 0, y: 23, lo: 10, hi: 30 }, { x: 50, y: 3, loop: 15, round: true, swap: true }, { x: 104, y: 5 }], gmax: 5, sol: [23], drop: true,
    why: 'A round loop needs about 6 g at the bottom just to get over the top. Real loops are teardrops: wide where the car is fast, tight where it is slow.' },
  { ch: 2, t: 'Two loops', say: 'Pop both balloons and get through both loops on the same start.',
    n: [{ x: 0, y: 20, lo: 12, hi: 32 }, { x: 44, y: 3, loop: 10, lo: 8, hi: 24 }, { x: 98, y: 7, loop: 20, lo: 8, hi: 24 }, { x: 146, y: 5 }], balloons: [[44, 17.9], [98, 16.9]], gmax: 5, sol: [23.5, 16, 11],
    why: 'What counts is the height of the top above the ground, not the size of the loop. Both tops use up the same store of energy.' },

  { ch: 3, t: 'The line sinks', say: 'Now there is friction. The car loses a little height with every metre, so later hills must be lower.',
    n: [{ x: 0, y: 26 }, { x: 34, y: 5 }, { x: 64, y: 22, lo: 6, hi: 26 }, { x: 94, y: 6 }, { x: 124, y: 22, lo: 6, hi: 26 }, { x: 156, y: 5 }], loss: .06, balloons: [[64, 19.6], [124, 14.6]], sol: [18.5, 13.5],
    why: 'Friction turns motion into heat in the wheels and rails. The energy is not gone, but the car cannot use it to climb any more.' },
  { ch: 3, t: 'The short way', say: 'Reach the high station. Every extra metre of track costs height, so waste none.',
    n: [{ x: 0, y: 26 }, { x: 32, y: 4, lo: 2, hi: 24 }, { x: 62, y: 21, lo: 2, hi: 24 }, { x: 92, y: 4, lo: 2, hi: 24 }, { x: 126, y: 14.5 }], loss: .095, sol: [18, 17, 14],
    why: 'With friction the route does matter. A long track with big hills loses more than a short flat one between the same two points.' },
  { ch: 3, t: 'Loop before it is too late', say: 'Friction eats the loop\'s speed. Set the hill and the loop so the car makes both.',
    n: [{ x: 0, y: 30 }, { x: 36, y: 6 }, { x: 68, y: 23, lo: 8, hi: 26 }, { x: 116, y: 3, loop: 19, lo: 8, hi: 22 }, { x: 160, y: 4 }], loss: .06, balloons: [[68, 18.6], [116, 15.9]], sol: [17.5, 14],
    why: 'This is why real coasters put the tallest hill and the biggest loop first, and only small ones near the end.' },

  { ch: 4, t: 'Pull and let go', say: 'No start hill here. Pull the spring back to shoot the car over the hill and into the station at 40 km/h or less.',
    n: [{ x: 0, y: 4 }, { x: 20, y: 4, flat: true }, { x: 62, y: 16 }, { x: 100, y: 13 }], spring: [2, 9, 3], gates: [{ hi: 40 }], sol: [5.5],
    why: 'A squeezed spring stores energy just as a hill does. Pull it twice as far and it stores four times as much.' },
  { ch: 4, t: 'Twice the pull', say: 'Two metres of pull is worth 2 metres of height. Set the pull, then let the hilltops touch both balloons.',
    n: [{ x: 0, y: 3 }, { x: 18, y: 3, flat: true }, { x: 56, y: 10, lo: 4, hi: 30 }, { x: 90, y: 5 }, { x: 124, y: 10, lo: 4, hi: 30 }, { x: 156, y: 4 }], spring: [2, 9, 4], balloons: [[56, 22.1], [124, 20.6]], gmax: 6, sol: [21, 19.5, 6.5],
    why: 'Pulls of 2, 4 and 6 metres lift the car 2, 8 and 18 metres. Watch the line jump: that is what "squared" looks like.' },
  { ch: 4, t: 'Launched loop', say: 'Shoot through the loop, pop the balloon, and stay under 5 g.',
    n: [{ x: 0, y: 3 }, { x: 44, y: 3, loop: 9, lo: 8, hi: 26 }, { x: 88, y: 8, lo: 3, hi: 24 }, { x: 122, y: 6 }], spring: [2, 9, 4], loss: .04, balloons: [[44, 19.4], [88, 12.1]], gmax: 5, sol: [17.5, 11, 7],
    why: 'Launch coasters do this with magnets or squeezed air. They reach full speed on the flat, and then the same rules apply.' },

  { ch: 5, t: 'Parking on the hill', say: 'Arrive softly, at 25 km/h or less, without brakes. Something on the way can take the speed out.',
    n: [{ x: 0, y: 24 }, { x: 40, y: 3, loop: 10, lo: 8, hi: 24 }, { x: 82, y: 6 }, { x: 118, y: 8, lo: 3, hi: 26 }], loss: .035, gates: [{ hi: 25 }], balloons: [[40, 17.9]], sol: [15.5, 17.5],
    why: 'Speed can be parked as height. Many real stations sit a little uphill, so arriving cars slow down and leaving cars get a free push.' },
  { ch: 5, t: 'The Big One', say: 'Everything at once: two loops, a floating hill, friction, and at most 6 g.',
    n: [{ x: 0, y: 24, lo: 16, hi: 38 }, { x: 46, y: 8, loop: 22, lo: 8, hi: 26 }, { x: 98, y: 9, lo: 3, hi: 26 }, { x: 144, y: 3, loop: 18, lo: 8, hi: 22 }, { x: 188, y: 5 }], loss: .045, float: { n: 2, t: .5 }, balloons: [[46, 22.4], [144, 14.9]], gmax: 6, sol: [34, 14.5, 17, 14],
    why: 'Height, speed, springs, heat: one amount of energy that only changes its form. You have just used the most trusted law in physics.' },
];
/* The free track at the end. */
export const FREE = { free: true, ch: 5, t: 'Your own coaster', say: 'Pull anything anywhere. There is nothing to win here, only a good ride.',
  n: [{ x: 0, y: 27, lo: 4, hi: 40 }, { x: 40, y: 3, loop: 18, lo: 8, hi: 30 }, { x: 80, y: 8, lo: 2, hi: 36 }, { x: 112, y: 17, lo: 2, hi: 36 }, { x: 146, y: 5, lo: 2, hi: 36 }, { x: 188, y: 4, loop: 13, lo: 8, hi: 30 }, { x: 238, y: 11, lo: 2, hi: 36 }, { x: 288, y: 5, lo: 2, hi: 30 }], loss: 0 };

/* The settings a level starts with: one number per point, plus the spring's pull at the end. */
export const begin = L => [...L.n.map(n => n.loop || n.y), ...(L.spring ? [L.spring[2]] : [])];
/* Which of those numbers the player can change. */
export const free = L => [...L.n.map((n, i) => n.lo === undefined ? -1 : i), ...(L.spring ? [L.n.length] : [])].filter(i => i >= 0);
export const solve = L => { const v = begin(L); free(L).forEach((i, j) => v[i] = L.sol[j]); return v; };
