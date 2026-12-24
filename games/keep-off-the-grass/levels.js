/* Twelve waves in three places. After the last one they start again, faster.
   rows: one letter per tourist, top row first. h hat, r rubber ring, c camera, p parasol (takes two potatoes), d diver (leaves the group).
   squads: groups that march on their own; x is the left edge, dir the way they set off.
   pace: tourists that step per tick, bombs: most litter in the air at once, every: seconds between two pieces of litter. */
const PLACES = ['Front garden', 'Back garden', 'Bowling green'];
const WAVES = [
  { t: 'The first visitors', say: 'Stay out of the way of their litter.', pace: .85, bombs: 2, every: 1.3, squads: [{ y: 74, rows: ['ccccccc', 'rrrrrrr', 'hhhhhhh', 'hhhhhhh'] }] },
  { t: 'They told their friends', say: 'Hit the saucer and it drops a present.', pace: 1, bombs: 3, every: 1.1, squads: [{ y: 62, rows: ['cccccccc', 'rrrrrrrr', 'rrrrrrrr', 'hhhhhhhh', 'hhhhhhhh'] }] },
  { t: 'Parasol weather', say: 'A parasol takes one potato, its owner the next.', pace: 1, bombs: 3, every: 1.05, squads: [{ y: 70, rows: ['..cccc..', '.rrrrrr.', 'hhhhhhhh', 'pp.pp.pp'] }] },
  { t: 'The first coach', say: 'Empty every window.', boss: { hp: 2, v: 46, every: .8, bombs: 4 } },

  { t: 'Two tour groups', say: 'They can’t agree on a direction.', pace: .55, bombs: 4, every: .95, squads: [{ y: 62, x: 6, dir: 1, rows: ['ccccccc', 'rrrrrrr'] }, { y: 136, x: 112, dir: -1, rows: ['hhhhhhh', 'phhphhp'] }] },
  { t: 'Last one in', say: 'Divers jump out of the group.', pace: .95, bombs: 3, every: 1.1, dive: 3.4, squads: [{ y: 84, rows: ['dd.dd.dd', 'rrrrrrrr', 'hhhhhhhh', 'hh.hh.hh'] }] },
  { t: 'Human pyramid', say: 'Well, not human.', pace: 1.05, bombs: 4, every: .9, dive: 4.5, squads: [{ y: 74, rows: ['...dd...', '..cccc..', '.rrrrrr.', '.pppppp.', 'hhhhhhhh'] }] },
  { t: 'The coach is back', say: 'This one has a diving board.', boss: { hp: 2, v: 56, every: .75, bombs: 4, dive: 4 } },

  { t: 'Shade for everyone', say: 'Work your way in from one side.', pace: 1.1, bombs: 4, every: .9, squads: [{ y: 90, rows: ['cccccccc', 'rrrrrrrr', 'pppppppp', 'pppppppp'] }] },
  { t: 'Three families', say: 'Watch all three.', pace: .5, bombs: 5, every: .8, dive: 4, squads: [{ y: 74, x: 6, dir: 1, rows: ['ddcc', 'rrrr'] }, { y: 134, x: 208, dir: -1, rows: ['rrrr', 'pppp'] }, { y: 194, x: 90, dir: 1, rows: ['hhhh', 'hhhh'] }] },
  { t: 'Bank holiday', say: 'Everybody is here.', pace: 1.2, bombs: 5, every: .75, dive: 3.6, squads: [{ y: 78, rows: ['dcccccd', 'rrrrrrr', 'prprprp', 'hhhhhhh', 'phhphhp'].map(r => r + r[0]) }] },
  { t: 'The double decker', say: 'Send them home.', boss: { hp: 3, v: 64, every: .6, bombs: 6, dive: 3.2 } }
];
/* The hedges, 14 by 10 leaves each: a duck, a cat, a squirrel and a teapot. */
const HEDGES = [
  ['..####........', '.######.......', '########......', '..#####.......', '...#####....##', '..############', '.#############', '.#############', '..############', '...#########..'],
  ['.#...#........', '.#####......##', '#######.....##', '#######......#', '.######......#', '..##########.#', '..############', '..###########.', '..###########.', '..###.....###.'],
  ['........####..', '..##...######.', '.####..#######', '######.###.###', '######..##.###', '..####....####', '.############.', '.###########..', '..#########...', '.###########..'],
  ['......##......', '....######....', '#...######...#', '##.########.##', '##############', '.##########..#', '.#############', '..########.#..', '..########....', '...######.....']
];
if (typeof module !== 'undefined') module.exports = { PLACES, WAVES, HEDGES };
