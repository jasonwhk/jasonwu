'use strict';
/* The twenty streets. Seen from above and in front: # is a block, @ the block where Tilda starts, L a crane.
   Each row is one storey lower than the row above it, and she hops diagonally, so blocks sit on every other place.
   rule: once = one hop starts the party, twice = two hops, undo = hopping on a party again takes it one step back. */
const Streets = (() => {
  const P5 = ['....@....', '...#.#...', '..#.#.#..', '.#.#.#.#.', '#.#.#.#.#'];
  const P6 = ['.....@.....', '....#.#....', '...#.#.#...', 'L.#.#.#.#.L', '.#.#.#.#.#.', '#.#.#.#.#.#'];
  const list = [
    ['Quiet Street', 1, '', P5],
    ['Hush Lane', 1, '', P6],
    ['Sweetheart Close', 1, '', ['...@...#...', 'L.#.#.#.#.L', '.#.#.#.#.#.', '..#.#.#.#..', '...#.#.#...', '....#.#....']],
    ['Diamond Row', 1, '', ['.....@.....', '....#.#....', '...#.#.#...', '..#.#.#.#..', '.L.#.#.#.L.', '....#.#....', '.....#.....']],
    ['Whisper Court', 2, '', ['.....@.....', '....#.#....', '...#.#.#...', '..#.L...#..', '.#.#...#.#.', '#.#.#.#.#.#']],
    ['Late Street', 2, '', ['#.#.@.#.#', '.#.#.#.#.', 'L.#.#.#.L', '...#.#...', '..#.#.#..', '.#.#.#.#.']],
    ['Crooked Lane', 2, '', ['@.#.#.L..', '.#.#.#...', '..#.#.#..', '...#.#.#.', '..#.#.#..', '.#.#.#...', '#.#.#.L..']],
    ['Butterfly Walk', 2, '', ['@.#.L...#.#', '.#.#...#.#.', '..#.#.#.#..', '...#.#.#...', '..#.#.#.#..', '.#.#...#.#.', '#.#.....#.#']],
    ['Tiptoe Terrace', 1, 'undo', ['....@....', '...#.#...', 'L.#.#.#.L', '.#.#.#.#.', '#.#.#.#.#']],
    ['Bow Tie Bridge', 1, 'undo', ['.@.....#.', '#.#.L.#.#', '.#.#.#.#.', '#.#.#.#.#', '.#.....#.']],
    ['Crown Place', 1, 'undo', ['..#...@...#..', '.L.#.#.#.#.L.', '..#.#.#.#.#..', '...#.#.#.#...', '..#.#.#.#.#..']],
    ['Polo Square', 1, 'undo', ['...@.#...', '..#.#.#..', '.#.#.#.#.', '#.#.L.#.#', '.#.#.#.#.', '..#.#.#..', '...#.#...']],
    ['Sleepy Hill', 2, '', P6],
    ['Pine Street', 2, '', ['....@....', '...#.#...', '..#.#.#..', '.L.#.#.L.', '..#.#.#..', '.#.#.#.#.', '....#....']],
    ['Valley Road', 2, '', ['#.......@', '.#.....#.', '#.#.L.#.#', '.#.#.#.#.', 'L.#.#.#.L', '...#.#...']],
    ['Pillow Park', 2, '', ['..@.#.#..', '.#.#.#.#.', '#.#.L.#.#', '.#.#.#.#.', '#.#.#.#.#', '.#.....#.']],
    ['Snore Heights', 2, 'undo', ['......@......', '.....#.#.....', '....#.#.#....', '...#.#.#.#...', 'L.#.#.#.#.#.L', '.#.#.#.#.#.#.', '#.#.#.#.#.#.#']],
    ['Yawning Gap', 2, 'undo', ['#.#.#.@.#', '.#.#.#.#.', '#.#...#.#', '.#.L.L.#.', '#.#...#.#', '.#.#.#.#.', '..#.#.#..']],
    ['Moonlight Mews', 2, 'undo', ['.....@.....', '....#.#....', '...#.#.#...', 'L.#.#.#.#.L', '.#.#.L.#.#.', '#.#.....#.#']],
    ['Sunrise Square', 2, 'undo', ['#...@...#', '.#.#.#.#.', '#.#.L.#.#', '.#.#.#.#.', '#.#.#.#.#', '.#.#.#.#.', '..#.#.#..']],
  ];
  // what turns up: seconds between arrivals, seconds per hop, how many at once, and the chance of each kind
  return list.map(([name, need, rule, rows], i) => {
    const hard = i / 19;
    return {
      name, need, rule: rule || 'keep', rows, hood: i / 4 | 0,
      every: 3.4 - 1.3 * hard, beat: .86 - .22 * hard, max: 2 + Math.round(hard * 3), hippos: i < 1 ? 0 : i < 13 ? 1 : 2,
      odds: { balloon: 5, duvet: i < 1 ? 0 : 3, tortoise: i < 3 ? 0 : 1.6, lolly: i < 2 ? 0 : .8 },
    };
  });
})();
if (typeof module !== 'undefined') module.exports = Streets;
