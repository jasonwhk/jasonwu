// Twelve safes in three places. See sim.js for what the settings do. loot is the picture in art.js.
const PLACES = [
  { name: 'The Baron’s study', maker: 'GRABB & SONS', door: ['#b3262e', '#7d121d', '#d9545a'], wall: ['#f0c9a0', '#e4b184'], floor: '#5a2230' },
  { name: 'The night train', maker: 'MIDNIGHT EXPRESS', door: ['#12808a', '#07515b', '#48b0b5'], wall: ['#f3b7a6', '#e39c8b'], floor: '#3b2740' },
  { name: 'The lighthouse', maker: 'STORM & PROOF', door: ['#efaa1c', '#b87208', '#ffd062'], wall: ['#5aa7c7', '#4590b2'], floor: '#17405a' }
];
const LEVELS = [
  { name: 'The practice safe', loot: 'cuckoo', item: 'The town clock’s cuckoo', back: 'The clock can say more than “tick” again.', n: 40, k: 2, tol: 2, warm: 1, par: 20, tip: 'The ticks get lower as you come close. At the right number you hear a deep click: stop, then turn back the other way.' },
  { name: 'Desk drawer', loot: 'triangle', item: 'The orchestra’s triangle', back: 'The percussionist wept, then dinged.', n: 40, k: 3, tol: 1.9, warm: 1, par: 28, tip: 'Three numbers now. If you go past a click, back up a little and creep up on it again.' },
  { name: 'Behind the portrait', loot: 'shoe', item: 'One left shoe', back: 'Its dancer has been turning in circles for a month.', n: 40, k: 3, tol: 1.8, warm: 1, fakes: 1, par: 30, tip: 'This lock has false numbers. A true click is deep. A false one is a thin, high tink. Turn straight past those.' },
  { name: 'The dog’s corner', loot: 'recipe', item: 'Grandma’s pudding recipe', back: 'The secret was twice the pudding.', n: 40, k: 3, tol: 1.8, fakes: 1, dog: 1, par: 32, tip: 'The ticks no longer change as you get close. And Biscuit is asleep here: rattle the dial too fast and he wakes up.' },
  { name: 'Luggage van', loot: 'whistle', item: 'The stationmaster’s whistle', back: 'No train has left on time without it. Or with it.', n: 40, k: 3, tol: 1.7, warm: 1, guard: [11, 2.6], par: 40, tip: 'The guard walks the corridor. When you hear footsteps, stop. Don’t move the dial until his torch has passed.' },
  { name: 'Dining car', loot: 'queen', item: 'A white chess queen', back: 'Two old friends can finally finish the game from 1987.', n: 40, k: 4, tol: 1.6, fakes: 2, par: 38, tip: 'Two false numbers for every true one. Take your time and listen.' },
  { name: 'The long tunnel', loot: 'bulb', item: 'The village light bulb', back: 'It had been very dark. The reviews are glowing.', n: 40, k: 3, tol: 1.7, warm: 1, fakes: 1, dark: 1, par: 32, tip: 'No light in the tunnel. Forget the numbers and use your ears.' },
  { name: 'The mail coach', loot: 'cake', item: 'A slice of wedding cake', back: 'Saved for the tenth anniversary. Smells like it, too.', n: 40, k: 4, tol: 1.6, fakes: 1, guard: [12, 2.8], par: 52, tip: 'Four numbers, false clicks, and the guard is on his rounds again.' },
  { name: 'The keeper’s locker', loot: 'ship', item: 'A ship in a bottle', back: 'The captain is still inside and has questions.', n: 60, k: 3, tol: 1.7, warm: 1, fakes: 1, par: 40, tip: 'A finer dial with sixty numbers. The clicks sit closer together, so finish each number slowly.' },
  { name: 'The trick lock', loot: 'book', item: 'An overdue library book', back: 'The fine is now larger than the library.', n: 40, k: 4, tol: 1.6, fakes: 2, relock: 1, par: 42, tip: 'Turn back on a false number and this lock throws out the last true one you found.' },
  { name: 'Below the stairs', loot: 'teeth', item: 'The mayor’s false teeth', back: 'The speech can go ahead. Sorry, everyone.', n: 40, k: 4, tol: 1.6, fakes: 1, dark: 1, dog: 1, par: 42, tip: 'Dark again, and Biscuit has followed you. Slow hands, sharp ears.' },
  { name: 'The Baron’s own', loot: 'key', item: 'The key to the town', back: 'Everything is back where it belongs. The Baron is safe and sound, and very cross.', n: 60, k: 5, tol: 1.6, fakes: 2, relock: 1, guard: [13, 2.8], dog: 1, par: 90, tip: 'Five numbers and every trick he knows. The lighthouse beam comes round too: when it does, keep still.' }
];
// Endless night: safe number i, getting harder
const nightSafe = i => { const r = Math.random, c = LEVELS[Math.floor(r() * 12)]; return { name: 'Safe ' + (i + 1), loot: c.loot, item: c.item, back: '', n: i > 5 && r() < .35 ? 60 : 40, k: i < 2 ? 2 : i < 7 ? 3 : 4, tol: Math.max(1.3, 1.9 - i * .05), warm: i < 3, fakes: Math.min(2, i / 2 | 0), relock: i > 4 && r() < .4, dog: i > 1 && r() < .5, guard: i > 2 && r() < .5 ? [12, 2.6] : null, dark: i > 3 && r() < .3, par: 0, tip: '' }; };
if (typeof module !== 'undefined') module.exports = { LEVELS, PLACES, nightSafe };
