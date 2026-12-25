/* Twelve shifts in four places.
   lanes: counters, n: guests to serve, first: how many are in already, gap: seconds between two guests, crowd: most guests at once, walk: share of the counter walked per second,
   back: speed of the empty glasses, mix: who comes, as weights. */
export const PLACES = {
  crypt: { t: 'The crypt' },
  train: { t: 'The night train' },
  ship: { t: 'The ghost ship' },
  roof: { t: 'The rooftop' },
};
export const LEVELS = [
  { place: 'crypt', t: 'First night', lanes: 3, n: 12, first: 2, gap: 2.5, crowd: 3, walk: 0.04, back: 0.3, mix: { count: 1 }, say: 'Tap a counter to run there. Tap it again to send a tomato juice.' },
  { place: 'crypt', t: 'Granny’s bats', lanes: 4, n: 18, first: 3, gap: 2.2, crowd: 5, walk: 0.042, back: 0.31, mix: { count: 3, bat: 2, granny: 1 }, say: 'Bats are quick. Grannies tip: catch the gold coin and the organ plays.' },
  { place: 'crypt', t: 'The big Baron', lanes: 4, n: 20, first: 3, gap: 2.2, crowd: 5, walk: 0.043, back: 0.32, mix: { count: 4, bat: 2, granny: 1, baron: 2 }, say: 'The Baron is wide and very thirsty. One glass barely moves him.' },
  { place: 'train', t: 'All aboard', lanes: 4, n: 22, first: 3, gap: 2, crowd: 5, walk: 0.046, back: 0.33, mix: { count: 4, bat: 2, granny: 1, baron: 1 }, say: 'When the whistle blows, a tunnel is coming. Watch the eyes.' },
  { place: 'train', t: 'Dining car', lanes: 4, n: 25, first: 3, gap: 1.9, crowd: 6, walk: 0.048, back: 0.34, mix: { count: 4, bat: 3, granny: 1, baron: 2 }, say: 'More tunnels, more bats, same waiter.' },
  { place: 'train', t: 'Misty mountains', lanes: 4, n: 27, first: 3, gap: 1.9, crowd: 6, walk: 0.048, back: 0.35, mix: { count: 4, bat: 2, granny: 1, baron: 1, misty: 3 }, say: 'The Countess turns to mist now and then, and glasses fly right through her.' },
  { place: 'ship', t: 'Cast off', lanes: 4, n: 28, first: 3, gap: 1.8, crowd: 6, walk: 0.05, back: 0.35, mix: { count: 5, bat: 2, granny: 1, baron: 1 }, say: 'The deck tilts. Glasses slide faster downhill and slower uphill.' },
  { place: 'ship', t: 'High seas', lanes: 4, n: 31, first: 3, gap: 1.75, crowd: 7, walk: 0.05, back: 0.36, mix: { count: 4, bat: 3, granny: 1, baron: 2, misty: 1 }, say: 'Bigger waves tonight. Hold on to your ribs.' },
  { place: 'ship', t: 'Captain’s table', lanes: 4, n: 32, first: 4, gap: 1.75, crowd: 7, walk: 0.05, back: 0.37, mix: { count: 3, bat: 2, granny: 1, baron: 3, misty: 2 }, say: 'Every baron on the seven seas is here, and they are all thirsty.' },
  { place: 'roof', t: 'Five counters', lanes: 5, n: 33, first: 4, gap: 1.7, crowd: 7, walk: 0.05, back: 0.35, mix: { count: 5, bat: 3, granny: 1, baron: 1 }, say: 'Five counters up here, and still only one of you.' },
  { place: 'roof', t: 'Small hours', lanes: 5, n: 36, first: 4, gap: 1.65, crowd: 7, walk: 0.052, back: 0.36, mix: { count: 4, bat: 3, granny: 1, baron: 2, misty: 2 }, say: 'The sun is on its way. Keep pouring.' },
  { place: 'roof', t: 'Last orders', lanes: 5, n: 42, first: 4, gap: 1.55, crowd: 8, walk: 0.054, back: 0.37, mix: { count: 4, bat: 3, granny: 1, baron: 3, misty: 2 }, say: 'Everyone wants one more before sunrise.' },
];
