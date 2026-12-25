// goal is the share of the field to fence off, in percent. cut takes corners out of the field, as fractions of its width and height.
// crops: what grows on the land you win, in turn. The names are in art.js.
export const CHAPTERS = [
  { t: 'Morning', crops: ['lavender', 'sunflower', 'cabbage', 'poppy'] },
  { t: 'Siesta time', crops: ['wheat', 'orange', 'lavender', 'vine'] },
  { t: 'Sundown', crops: ['blossom', 'vine', 'sunflower', 'melon'] },
  { t: 'Full moon', crops: ['poppy', 'cabbage', 'blossom', 'wheat'] },
];
export const LEVELS = [
  { t: 'One bull, no manners', goal: 60, bulls: 1, pace: .75, aim: .2, say: 'Swipe into the field to build a fence. Reach another fence to win the land.' },
  { t: 'Hen party', goal: 65, bulls: 1, hens: 1, pace: .8, aim: .25, say: 'Hens peck. When one comes along the fence, get out of its way.' },
  { t: 'Free churros', goal: 70, bulls: 1, hens: 1, pace: .85, aim: .3, treats: 1, say: 'Fence in a treat and you get what it does.' },
  { t: 'The missing corner', goal: 70, bulls: 1, hens: 2, pace: .9, aim: .35, treats: 1, cut: [[0, 0, .42, .34]], say: 'He stamps before he charges. Watch which way he looks.' },
  { t: 'Bring your calf to work', goal: 70, bulls: 1, calves: 1, hens: 1, pace: .9, aim: .35, treats: 1, say: 'The calf breaks fences too, but you can fence it in.' },
  { t: 'Bottleneck', goal: 72, bulls: 1, hens: 2, pace: .95, aim: .4, treats: 1, cut: [[0, .4, .3, .6], [.7, .4, 1, .6]], say: 'Fence off the half he is not in.' },
  { t: 'Early bird', goal: 72, bulls: 1, hens: 1, rooster: 1, pace: .95, aim: .4, treats: 1, say: 'The rooster turns around when that is the shorter way to you.' },
  { t: 'Two of them', goal: 75, bulls: 2, hens: 1, pace: .85, aim: .35, treats: 1, say: 'Get a fence between them, and the smaller part is yours, bull and all.' },
  { t: 'The step', goal: 75, bulls: 1, calves: 1, hens: 2, pace: 1, aim: .5, treats: 1, cut: [[0, 0, .33, .5], [.33, 0, .66, .25]], say: 'A bull that hits a fence is dizzy for a moment. Use it.' },
  { t: 'Playground', goal: 75, bulls: 1, calves: 3, hens: 1, pace: .95, aim: .4, treats: 1, say: 'Three calves, one tired mother.' },
  { t: 'Crossroads', goal: 75, bulls: 1, hens: 2, rooster: 1, pace: 1, aim: .5, treats: 1, cut: [[0, 0, .28, .28], [.72, 0, 1, .28], [0, .72, .28, 1], [.72, .72, 1, 1]], say: 'Win the four arms first, or go for the middle.' },
  { t: 'Family business', goal: 75, bulls: 2, calves: 1, hens: 2, pace: .95, aim: .45, treats: 1, say: 'Two bulls again. Between them is a very good place for a fence.' },
  { t: 'Night shift', goal: 78, bulls: 1, hens: 2, rooster: 1, pace: 1.15, aim: .6, treats: 1, say: 'He does not sleep well at full moon.' },
  { t: 'The keyhole', goal: 78, bulls: 1, calves: 2, hens: 2, pace: 1.1, aim: .55, treats: 1, cut: [[0, .52, .32, 1], [.68, .52, 1, 1]], say: 'Small pieces are safe. Big pieces are quick.' },
  { t: 'Cockfight', goal: 78, bulls: 1, calves: 1, rooster: 3, pace: 1.1, aim: .6, treats: 1, say: 'Three roosters, and none of them likes you.' },
  { t: 'The whole ranch', goal: 80, bulls: 2, calves: 2, hens: 2, rooster: 1, pace: 1.1, aim: .6, treats: 1, say: 'Everybody is here. Good luck.' },
];
const SHAPES = [null, null, LEVELS[3].cut, LEVELS[5].cut, null, LEVELS[8].cut, LEVELS[10].cut, null, LEVELS[13].cut];
export const endless = n => ({ t: `Field ${n + 1}`, endless: true, goal: Math.min(82, 65 + n * 2), bulls: n % 4 === 3 ? 2 : 1, calves: n > 1 ? n % 3 : 0, hens: Math.min(3, 1 + (n >> 2)), rooster: Math.min(2, n >> 1 & 1 + (n > 7)), pace: Math.min(1.5, .85 + n * .04), aim: Math.min(.85, .3 + n * .04), treats: 1, cut: SHAPES[n % SHAPES.length], say: n ? '' : 'Every field makes them quicker. You get a new beaver after every third field.' });
