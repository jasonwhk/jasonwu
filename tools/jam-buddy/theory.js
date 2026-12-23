'use strict';
/* Chords and songs. Names, voicings and the link format match tools/chord-composer/app.js: keep them in step. */
const mod = (a, n) => ((a % n) + n) % n;
const FIFTHS = ['C','G','D','A','E','B','G♭','D♭','A♭','E♭','B♭','F'];
const MINORS = ['Am','Em','Bm','F♯m','C♯m','G♯m','E♭m','B♭m','Fm','Cm','Gm','Dm'];
const pcOf = slot => mod(slot * 7, 12);
const slotOf = (pc, minor) => mod(pc * 7 - (minor ? 3 : 0), 12);
const colour = c => `oklch(${c.minor ? '.76 .115' : '.84 .125'} ${slotOf(c.root, c.minor) * 30 + 30})`;
const TYPES = ['sus2','sus4','dim','dim7','aug','6','7','maj7','add9','9','11','13'];
const SHAPES = {
  '': [0,4,7], sus2: [0,2,7], sus4: [0,5,7], dim: [0,3,6], dim7: [0,3,6,9], aug: [0,4,8],
  6: [0,4,7,9], 7: [0,4,7,10], maj7: [0,4,7,11], add9: [0,4,7,14],
  9: [0,4,7,10,14], 11: [0,7,10,14,17], 13: [0,4,10,14,21],
};
const NO_THIRD = ['sus2','sus4','dim','dim7','aug'];
function shape(c) {
  if (c.minor && c.type === '11') return [0,3,7,10,14,17];
  const s = SHAPES[c.type];
  return c.minor && !NO_THIRD.includes(c.type) ? s.map(i => i === 4 ? 3 : i) : s;
}
const STEPS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11];
const DEGREE = { 0:0, 2:1, 3:2, 4:2, 5:3, 6:4, 7:4, 8:4, 9:5, 10:6, 11:6, 14:1, 17:3, 21:5 };
function rootName(c, key) {
  let n = (c.minor ? MINORS : FIFTHS)[slotOf(c.root, c.minor)].replace('m', '');
  if (n === 'G♭' && key >= 2 && key <= 5) n = 'F♯';
  if (n === 'G♯' && key >= 6 && key <= 9) n = 'A♭';
  if (n === 'C♯' && key >= 7 && key <= 9) n = 'D♭';
  return n;
}
function noteName(c, interval, key) {
  const letter = mod(STEPS.indexOf(rootName(c, key)[0]) + (c.type === 'dim7' && interval === 9 ? 6 : DEGREE[interval]), 7);
  const off = mod(c.root + interval - NATURAL[letter] + 6, 12) - 6;
  return STEPS[letter] + (off > 0 ? '♯' : '♭').repeat(Math.abs(off));
}
function chordName(c, key) {
  const t = c.type;
  return rootName(c, key) + (c.minor && !NO_THIRD.includes(t) ? 'm' : '') + (c.minor && t === 'maj7' ? '(maj7)' : t)
    + (c.bass ? '/' + noteName(c, shape(c)[c.bass], key) : '');
}
// The inversion that moves least from the chord before it.
function voice(c, before) {
  const pcs = [...new Set(shape(c).map(i => mod(c.root + i, 12)))].sort((a, b) => a - b);
  let best, low = Infinity;
  for (let i = 0; i < pcs.length; i++) for (const oct of [48, 60, 72]) {
    const notes = pcs.map((_, k) => pcs[(i + k) % pcs.length] + oct + (i + k >= pcs.length ? 12 : 0));
    if (notes[0] < 55 || notes.at(-1) > 79) continue;
    const mid = notes.reduce((a, b) => a + b) / notes.length;
    let cost = Math.abs(mid - 65) * (before ? .6 : 2);
    if (before) for (const n of notes) cost += Math.min(...before.map(b => Math.abs(b - n)));
    if (cost < low) { low = cost; best = notes; }
  }
  return best;
}

const chord = (root, minor = false, type = '', beats = 4) => ({ root, minor, type, beats, bass: 0 });
// Semitones above the key's major root: [offset, minor, type, beats]
const STARTERS = {
  pop: ['Pop: I V vi IV', [[0],[7],[9,1],[5]]],
  lofi: ['Lo-fi: ii V I vi', [[2,1,'9'],[7,0,'13'],[0,0,'maj7'],[9,1,'7']]],
  fifties: ['Fifties: I vi IV V', [[0],[9,1],[5],[7]]],
  sad: ['Minor pop: vi IV I V', [[9,1],[5],[0],[7]]],
  jazz: ['Jazz: ii V I', [[2,1,'7'],[7,0,'7'],[0,0,'maj7',8]]],
  blues: ['Twelve-bar blues', [[0,0,'7',16],[5,0,'7',8],[0,0,'7',8],[7,0,'7'],[5,0,'7'],[0,0,'7',8]]],
  andalus: ['Andalusian: vi V IV III', [[9,1],[7],[5],[4]]],
  waltz: ['Waltz: I vi ii V', [[0,0,'',3],[9,1,'',3],[2,1,'',3],[7,0,'7',3]]],
};
const starter = (id, key) => STARTERS[id][1].map(([o, m, t, b]) => chord(mod(pcOf(key) + o, 12), !!m, t || '', b || 4));

const PLAYING = ['hold','roll','pulse','broken','pop','waltz'], MAX = 64;
const encode = s => `c${s.key.toString(16)}-${s.bpm}-${PLAYING.indexOf(s.style)}${+s.loop}-` + s.chords.map(c =>
  c.root.toString(16) + (c.minor ? 'm' : 'M') + (TYPES.indexOf(c.type) + 1).toString(16) + c.beats.toString(36) + c.bass).join('');
// A composer link, with the band's style and energy after it when it comes from here: ...-lofi1
function decode(text) {
  const m = /(?:^|#)c([0-9ab])-(\d{2,3})-([0-5])([01])-((?:[0-9ab][mM][0-9a-c][1-9a-g][0-5])+)(?:-([a-z]+)([0-2]))?\s*$/.exec(text || '');
  if (!m || m[5].length > MAX * 5) return null;
  const chords = m[5].match(/.{5}/g).map(s => {
    const c = chord(parseInt(s[0], 16), s[1] === 'm', TYPES[parseInt(s[2], 16) - 1] || '', parseInt(s[3], 36));
    c.bass = Math.min(+s[4], shape(c).length - 1);
    return c;
  });
  return { song: { key: parseInt(m[1], 16), bpm: Math.min(180, Math.max(40, +m[2])), style: PLAYING[m[3]], loop: m[4] === '1', chords },
    band: m[6], energy: m[7] };
}
// "Am F C/E G7", with spaces, bars or commas between the chords.
function readChords(text) {
  const words = text.trim().split(/[\s|,]+/).filter(Boolean), chords = [];
  for (const w of words) {
    const m = /^([A-Ga-g])([#♯b♭]?)(maj7|M7|Δ|min|m(?!aj)|-)?(.*?)(?:\/([A-Ga-g])([#♯b♭]?))?$/.exec(w);
    if (!m) return null;
    const pc = (l, a) => mod(NATURAL[STEPS.indexOf(l.toUpperCase())] + (!a ? 0 : '#♯'.includes(a) ? 1 : -1), 12);
    const seventh = /^(maj7|M7|Δ)$/.test(m[3] || '');
    let type = seventh ? 'maj7' : m[4].replace(/[()]/g, '').replace(/^M7$/, 'maj7').replace(/^sus$/, 'sus4').replace(/^(°|o)/, 'dim').replace(/^\+$/, 'aug');
    if (seventh && m[4] || type && !TYPES.includes(type)) return null;
    const c = chord(pc(m[1], m[2]), !!m[3] && !seventh, type);
    if (m[5]) { const at = shape(c).findIndex(i => mod(c.root + i, 12) === pc(m[5], m[6])); if (at < 0) return null; c.bass = Math.min(at, 5); }
    chords.push(c);
  }
  return chords.length && chords.length <= MAX ? chords : null;
}
// The key whose seven notes hold most of the chords' notes; the first chord breaks ties.
function guessKey(chords) {
  const score = k => chords.reduce((s, c) => s + shape(c).filter(i => [0,2,4,5,7,9,11].includes(mod(c.root + i - pcOf(k), 12))).length / shape(c).length, 0)
    + (chords[0].root === mod(pcOf(k) + (chords[0].minor ? 9 : 0), 12) ? .5 : 0);
  return FIFTHS.map((_, k) => k).sort((a, b) => score(b) - score(a))[0];
}
const guessMeter = chords => chords.every(c => c.beats % 3 === 0) && !chords.every(c => c.beats % 4 === 0) ? 3 : 4;
