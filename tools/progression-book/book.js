'use strict';
/* The progressions, and how each one becomes notes for two hands.
   A bar is [degree, quality, shift]: the degree of the key's own scale the chord is built on,
   its quality, and how far its root is moved from that scale (-1 is a half step down). */
const GROUPS = [
  ['Start here', [
    { id: 'three-chords', name: 'Three chords', mode: 'major', bars: [[1,''],[4,''],[5,''],[1,'']],
      about: 'The three major chords of a key. Folk songs, carols and early rock and roll are full of them.' },
    { id: 'four-chord-pop', name: 'Four-chord pop', mode: 'major', bars: [[1,''],[5,''],[6,'m'],[4,'']],
      about: 'Probably the most used loop in pop. The verse of Let It Be starts with it.' },
    { id: 'fifties', name: 'The fifties one', mode: 'major', bars: [[1,''],[6,'m'],[4,''],[5,'']],
      about: 'Doo-wop ballads run on this. Stand by Me uses it from start to finish.' },
    { id: 'minor-three', name: 'Three chords, minor', mode: 'minor', bars: [[1,'m'],[4,'m'],[5,''],[1,'m']],
      about: 'The minor twin of the first page. The third chord is major, so look out for its raised note.' },
  ]],
  ['Pop and rock', [
    { id: 'minor-pop', name: 'Minor pop', mode: 'minor', bars: [[1,'m'],[6,''],[3,''],[7,'']],
      about: 'Four-chord pop begun on its minor chord, which makes it darker. Zombie by The Cranberries loops it.' },
    { id: 'rock-loop', name: 'Rock loop', mode: 'major', bars: [[1,''],[7,'',-1],[4,''],[1,'']],
      about: 'The second chord is borrowed from outside the key. The verse of Sweet Child o’ Mine is built on it.' },
    { id: 'royal-road', name: 'Royal road', mode: 'major', bars: [[4,'maj7'],[5,'7'],[3,'m7'],[6,'m7']],
      about: 'A favourite of Japanese pop. It never quite comes home, so it wants to go round again.' },
    { id: 'bittersweet', name: 'Bittersweet', mode: 'major', bars: [[1,''],[3,''],[4,''],[4,'m']],
      about: 'One note drops by a half step between the last two chords, and the mood turns. Creep repeats it all the way through.' },
  ]],
  ['Old and long', [
    { id: 'andalusian', name: 'Andalusian steps', mode: 'minor', bars: [[1,'m'],[7,''],[6,''],[5,'']],
      about: 'The left hand walks down four steps. You know it from flamenco and Hit the Road Jack.' },
    { id: 'canon', name: 'Pachelbel’s canon', mode: 'major', bars: [[1,''],[5,''],[6,'m'],[3,'m'],[4,''],[1,''],[4,''],[5,'']],
      about: 'Eight chords from the 1600s that pop songs still borrow. The original is in D major.' },
    { id: 'folia', name: 'La Folia', mode: 'minor', bars: [[1,'m'],[5,''],[1,'m'],[7,''],[3,''],[7,''],[1,'m'],[5,'']],
      about: 'An old dance that Corelli and Vivaldi wrote variations on. It is usually in D minor and in three beats; here it has four.' },
    { id: 'rising-sun', name: 'Rising sun', mode: 'minor', bars: [[1,'m'],[3,''],[4,''],[6,''],[1,'m'],[3,''],[5,''],[5,'']],
      about: 'The opening lines of House of the Rising Sun. The song sways in 6/8; here it has four plain beats.' },
  ]],
  ['Blues and jazz', [
    { id: 'blues', name: 'Twelve-bar blues', mode: 'major', bars: [[1,'7'],[1,'7'],[1,'7'],[1,'7'],[4,'7'],[4,'7'],[1,'7'],[1,'7'],[5,'7'],[4,'7'],[1,'7'],[5,'7']],
      about: 'Three seventh chords over twelve bars. The last bar leads you back to the top.' },
    { id: 'two-five-one', name: 'Two five one', mode: 'major', bars: [[2,'m7'],[5,'7'],[1,'maj7'],[1,'maj7']],
      about: 'The most common move in jazz. Learn it in one key, then change the key below.' },
    { id: 'turnaround', name: 'Turnaround', mode: 'major', bars: [[1,'maj7'],[6,'m7'],[2,'m7'],[5,'7']],
      about: 'Jazz tunes use it to get from the end back to the beginning. Blue Moon opens with it.' },
    { id: 'falling-leaves', name: 'Falling leaves', mode: 'minor', bars: [[4,'m7'],[7,'7'],[3,'maj7'],[6,'maj7'],[2,'m7♭5'],[5,'7'],[1,'m'],[1,'m']],
      about: 'Each root is a fourth above the one before, almost all the way round the key. Autumn Leaves is the famous one.' },
  ]],
];
const BOOK = GROUPS.flatMap(g => g[1]);

const mod = (a, n) => ((a % n) + n) % n;
const LETTERS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11];
// Quality: [half steps, letters] above the root for each note of the chord.
const QUALITY = {
  '': [[0,0],[4,2],[7,4]], m: [[0,0],[3,2],[7,4]],
  7: [[0,0],[4,2],[7,4],[10,6]], maj7: [[0,0],[4,2],[7,4],[11,6]],
  m7: [[0,0],[3,2],[7,4],[10,6]], 'm7♭5': [[0,0],[3,2],[6,4],[10,6]],
};
/* A written note is { p, acc }. p counts letters upward from C0, so middle C is 28.
   A key is its signature: the number of sharps, or of flats when below zero. */
const midi = n => 12 + Math.floor(n.p / 7) * 12 + NATURAL[mod(n.p, 7)] + n.acc;
const signs = acc => (acc < 0 ? '♭' : '♯').repeat(Math.abs(acc));
const nameOf = n => LETTERS[mod(n.p, 7)] + signs(n.acc);
const SHARPS = [3,0,4,1,5,2,6]; // letters in the order that sharps are added; flats come from the other end
const inKey = (letter, key) => { const i = SHARPS.indexOf(letter); return i < key ? 1 : i >= 7 + key ? -1 : 0; };
const tonic = (key, mode) => mod(key * 4 + (mode === 'minor' ? 5 : 0), 7);
const keyName = (key, mode) => { const p = tonic(key, mode); return nameOf({ p, acc: inKey(p, key) }) + ' ' + mode; };

const ROMAN = ['I','II','III','IV','V','VI','VII'];
function roman([deg, q, shift = 0]) {
  const minor = q[0] === 'm' && q !== 'maj7';
  const r = minor ? ROMAN[deg - 1].toLowerCase() : ROMAN[deg - 1];
  return signs(shift) + r + (minor ? q.slice(1) : q);
}
// The left hand plays the root. The right hand plays three notes: the triad, or the 3rd, 5th and 7th of a seventh chord.
function voice(prog, key) {
  let before = null;
  return prog.bars.map(bar => {
    const [deg, q, shift = 0] = bar, letter = mod(tonic(key, prog.mode) + deg - 1, 7), acc = inKey(letter, key) + shift;
    const root = { p: letter, acc }, at = midi(root);
    const tones = QUALITY[q].map(([semi, up]) => { const p = letter + up; return { p, acc: at + semi - midi({ p, acc: 0 }) }; });
    const hand = tones.length > 3 ? tones.slice(1) : tones;
    let best, low = Infinity;
    for (let turn = 0; turn < 3; turn++) for (const oct of [21, 28, 35]) {
      const notes = hand.map((n, i) => ({ p: n.p + oct + (i < turn ? 7 : 0), acc: n.acc })).sort((a, b) => a.p - b.p);
      if (midi(notes[0]) < 58 || midi(notes[2]) > 78) continue;
      // Stay near the chord before and near the middle of the treble staff. The first chord likes to sit on its root.
      const mid = notes.reduce((a, n) => a + midi(n), 0) / 3;
      let cost = Math.abs(mid - 66) * (before ? .5 : 1) + (before ? 0 : turn * 3);
      if (before) notes.forEach((n, i) => { cost += Math.abs(midi(n) - midi(before[i])); });
      if (cost < low) { low = cost; best = notes; }
    }
    before = best;
    return { name: nameOf(root) + q, roman: roman(bar), right: best, left: { p: 17 + mod(letter - 17, 7), acc } };
  });
}
