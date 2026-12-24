/* The rugs. at(d, r) says where flowers are woven in: d is the distance to the middle column (0 to 7), r the row (1 to 15).
   worms are the lengths of the crawlers, group by group: the next group comes when the last one is nearly gone. pace is cells per second, shell makes every segment take two hits. */
const RUGS = [
  { t: 'Hallway runner', say: 'Clear every bug off the rug.', at: (d, r) => r % 4 === 2 && d % 4 === 2 || r % 4 === 0 && d % 4 === 0 && r < 15, worms: [[10], [12]], pace: 5.2, spider: 14 },
  { t: 'Diamonds', say: 'Spiders eat flowers. Up close they are worth more.', at: (d, r) => (d + Math.abs(r - 8)) % 7 === 5 && (d + r) % 2 === 1, worms: [[12], [8, 6], [10]], pace: 5.6, spider: 11 },
  { t: 'Two of them', say: 'Beetles sow flowers when the bottom of the rug gets bare.', at: (d, r) => (d === 3 || d === 6) && r % 3 === 1 || d === 0 && r % 5 === 3 || d === 1 && r % 5 === 4, worms: [[8, 7], [14], [6, 6, 3]], pace: 5.6, spider: 11, beetle: 5 },

  { t: 'Tree of life', say: 'Scorpions dye flowers black. A crawler that touches one runs straight down.', at: (d, r) => d === 0 && r > 2 && r % 2 === 1 || d === (r % 5) + 1 && r > 1, worms: [[12], [5, 5, 5], [16]], pace: 6, spider: 10, beetle: 5, scorpion: 13 },
  { t: 'Zigzag', say: 'It splits where you hit it.', at: (d, r) => [2, 6, 10, 14].some(k => r === k + Math.abs(d % 4 - 2) - 1) && d % 2 === 0 || r % 4 === 3 && d === 5, worms: [[10, 3, 3], [9, 9], [12, 4]], pace: 6.2, spider: 10, beetle: 5, scorpion: 12 },
  { t: 'Family outing', say: 'Heads everywhere.', at: (d, r) => (d * 3 + r * 2) % 11 === 4, worms: [[6, 1, 1, 1, 1, 1, 1], [4, 4, 4, 4], [1, 1, 10, 1, 1]], pace: 6.4, spider: 9, beetle: 6, scorpion: 12 },

  { t: 'Medallion', say: 'Aim for the golden one.', at: (d, r) => Math.round(Math.hypot(d, r - 8)) === 6 || Math.round(Math.hypot(d, r - 8)) === 2 && (d + r) % 2 === 0, worms: [[14], [7, 7], [6, 6, 6], [16]], pace: 6.8, spider: 9, beetle: 6, scorpion: 11 },
  { t: 'Garden paths', say: 'Mind the straight bits.', at: (d, r) => (d === 1 || d === 5) && r % 3 !== 0 && r > 1 && r < 14, worms: [[9, 9], [6, 6, 6], [12, 8]], pace: 6.8, spider: 8, beetle: 6, scorpion: 11 },
  { t: 'Hard backs', say: 'These have shells. Hit every piece twice.', at: (d, r) => r % 5 === 2 && d % 3 === 1 || r % 5 === 4 && d % 3 === 0, worms: [[9], [6, 6], [12]], pace: 5.6, shell: true, spider: 9, beetle: 6, scorpion: 11 },

  { t: 'Stars at night', say: 'The spiders are awake.', at: (d, r) => (d + r) % 5 === 0 && (d - r + 20) % 3 !== 0, worms: [[12, 4], [8, 8, 2], [15, 1, 1]], pace: 7.2, spider: 5, beetle: 7, scorpion: 10 },
  { t: 'Everybody', say: 'They all heard about the rug.', at: (d, r) => r % 4 === 1 && d % 2 === 1 || r % 8 === 3 && d === 0, worms: [[7, 6, 5, 2, 1], [1, 1, 1, 1, 1, 1, 1], [5, 5, 5, 5]], pace: 7, spider: 7, beetle: 7, scorpion: 10 },
  { t: 'The long one', say: 'Twenty-four pieces, twice. Good luck.', at: (d, r) => Math.abs(d - 3) + Math.abs((r + 1) % 8 - 4) === 3 || d === 7 && r % 8 === 3, worms: [[24], [8, 8, 8], [24]], pace: 7.4, spider: 7, beetle: 7, scorpion: 9 }
];
const ROOMS = ['Hall', 'Parlour', 'Library', 'Bedroom'];
if (typeof module !== 'undefined') module.exports = { RUGS, ROOMS };
