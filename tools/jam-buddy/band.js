'use strict';
/* What the band plays. arrange() turns a song into a list of notes; app.js plays or records that list.

   Patterns are one bar of sixteenth notes (16 characters in 4/4, 12 in 3/4); a longer one runs over two bars.
   Drums:  1 to 9 is how hard. Each line: [sound, 4/4, 3/4, least busy level, most busy level].
   Bass:   R root, 5 fifth, 3 third, 7 seventh, 8 octave, a a step into the next chord. Counted from the chord's start.
   Chords: 1 to 9 is how hard. */
const BAND = {
  lofi: {
    name: 'Lo-fi', bpm: 78, swing16: .07, dull: 3800, dust: true, keys: 'rhodes', bass: 'upright', ring: 1,
    mix: { drums: 1.2, bass: .5, keys: .28 },
    drums: [
      ['std-36', '9.........8.....', '9...........', 0, 0], ['std-36', '9......5..8.....', '9.....5.....', 1, 1], ['std-36', '9..5...5..8....4', '9..5..5.....', 2, 2],
      ['std-38', '....8.......8...', '........8...', 0, 2], ['std-38', '.......2.2.....2', '.....2....2.', 2, 2],
      ['std-42', '5...4...5...4...', '5...4...4...', 0, 0], ['std-42', '5.3.5.3.5.3.5.3.', '5.3.5.3.5.3.', 1, 1], ['std-42', '5.335.3.5.335.33', '5.335.3.5.33', 2, 2],
    ],
    fill: [['std-38', '..3.5.57'], ['std-36', '9.......']],
    lines: [['R...............', 'R...........'], ['R......R..5...a.', 'R.....5...a.'], ['R..R...8..5.7.a.', 'R..R..5.7.a.']],
    comp: [['7...............', '7...........'], ['7......5........', '7.....5.....'], ['7..4...5..4.....', '7..4..5.....']],
  },
  bossa: {
    name: 'Bossa', bpm: 126, keys: 'nylon', bass: 'upright', ring: .9,
    mix: { drums: .95, bass: .5, keys: .7 },
    drums: [
      ['std-36', '7.....5.7.....5.', '7.....5.....', 0, 2],
      ['std-37', '7.....7.....7.......7.....7.....', '....6.....6.', 1, 2],
      ['std-70', '6.3.5.3.6.3.5.3.', '6.3.5.3.5.3.', 0, 1], ['std-70', '6253525362535253', '625352535253', 2, 2],
      ['std-63', '............5.5.', '........5.5.', 2, 2], ['std-64', '......6.........', '..6.........', 2, 2],
      ['std-44', '....4.......4...', '....4.......', 0, 2],
    ],
    fill: [['std-63', '5.5..5..'], ['std-64', '......7.']],
    lines: [['R.......5.......', 'R.......5...'], ['R.....5.5.....R.', 'R.....5.5...'], ['R.....5.5...R.a.', 'R.....5.8.a.']],
    comp: [['7.......6.......', '7.......5...'], ['7.....6.....6.......6...6.....6.', '7.....6...5.'], ['7...5.6...5.6.....5.6...6...5.6.', '7...5.6...5.']],
  },
  rock: {
    name: 'Rock', bpm: 118, crash: 'std-49', keys: 'drive', bass: 'finger', ring: 1, power: true,
    mix: { drums: .9, bass: .5, keys: .42 },
    drums: [
      ['pow-36', '9.......9.......', '9...........', 0, 0], ['pow-36', '9.......9.8.....', '9.....7.....', 1, 1], ['pow-36', '9.8....89.8...8.', '9.8...8.....', 2, 2],
      ['pow-38', '....9.......9...', '....8...9...', 0, 2],
      ['std-42', '6...6...6...6...', '6...6...6...', 0, 0], ['std-42', '7.5.7.5.7.5.7.5.', '7.5.7.5.7.5.', 1, 1], ['std-46', '7...7...7...7...', '7...7...7...', 2, 2],
    ],
    fill: [['pow-38', '9.8.....'], ['pow-50', '....8.8.'], ['pow-43', '......89'], ['pow-36', '9...9...']],
    lines: [['R.......R.......', 'R.......R...'], ['R.R.R.R.R.R.R.R.', 'R.R.R.R.R.R.'], ['R.R.R.R.R.R.5.a.', 'R.R.R.R.5.a.']],
    comp: [['8...............', '8...........'], ['8.....7.8.......', '8.....7.....'], ['8.7.7.8.7.7.8.7.', '8.7.7.8.7.7.']],
  },
  swing: {
    name: 'Swing', bpm: 132, swing8: .16, keys: 'piano', bass: 'upright', ring: .5,
    mix: { drums: 1.15, bass: .55, keys: 1 }, walk: true,
    drums: [
      ['std-51', '7...7.4.7...7.4.', '7...7.4.7...', 1, 2], ['std-44', '....7.......7...', '....6.......', 0, 2],
      ['brush-40', '5...6...5...6...', '5...5...5...', 0, 1], ['std-36', '3...3...3...3...', '4...........', 1, 2],
      ['brush-38', '......4.......6.', '......5.....', 2, 2], ['brush-39', '..............5.....4...........', '..........4.', 2, 2],
    ],
    fill: [['brush-38', '6.4.6.7.'], ['pow-50', '....5...'], ['std-36', '......7.']],
    lines: [['R.......5.......', 'R.......5...'], null, null],
    comp: [['6...............', '6...........'], ['7.....6.........', '7.....6.....'], ['7.....6.......5.....6.....6.....', '7.....6...5.']],
  },
  funk: {
    name: 'Funk', bpm: 102, swing16: .025, crash: 'std-49', keys: 'clean', bass: 'finger', chop: .16, ring: 1,
    mix: { drums: .95, bass: .5, keys: 1 },
    drums: [
      ['std-36', '9.........9.....', '9.....8.....', 0, 0], ['std-36', '9.8....8..9.....', '9.8...8.....', 1, 1], ['std-36', '9.8....8..9..8..', '9.8...8..7..', 2, 2],
      ['pow-38', '....9.......9...', '....9...8...', 0, 2], ['std-38', '.......3.3.....3', '..3....3..3.', 1, 2],
      ['std-42', '7.5.7.5.7.5.7.5.', '7.5.7.5.7.5.', 0, 0], ['std-42', '7464746474647.64', '7464746474.4', 1, 2], ['std-46', '.............6..', '..........5.', 1, 2],
      ['std-39', '....6.......6...', '....6.......', 2, 2],
    ],
    fill: [['pow-38', '9..7.789'], ['pow-36', '9.8...8.']],
    lines: [['R.........R.....', 'R.......5...'], ['R..R..8...5.7.a.', 'R..R..8.7.a.'], ['R.RR..8.R.757.8a', 'R.RR..8.7.8a']],
    comp: [['....6.......6...', '....6...6...'], ['..6..6....6..6..', '..6..6..6...'], ['.46..64.4.6.464.', '.46..64.4.6.']],
  },
  reggae: {
    name: 'Reggae', bpm: 76, swing16: .03, keys: 'clean', bass: 'finger', chop: .3, ring: 1,
    mix: { drums: 1.2, bass: .6, keys: .8 },
    drums: [
      ['std-36', '........9.......', '........9...', 0, 1], ['std-36', '8...8...9...8...', '8...8...8...', 2, 2],
      ['std-37', '........8.......', '........8...', 0, 2], ['std-37', '...4..4......4..', '...4..4.....', 2, 2],
      ['std-42', '....6.......6...', '....6...6...', 0, 0], ['std-42', '6.4.6.4.6.4.6.4.', '6.4.6.4.6.4.', 1, 2], ['std-46', '..............4.', '..........4.', 1, 2],
    ],
    fill: [['pow-50', '7.77....'], ['pow-43', '.....78.'], ['std-36', '........']],
    lines: [['R.......5.......', 'R.......5...'], ['R...R.5...8.5.3.', 'R...R.5.3...'], ['R..RR.5...8.7.5a', 'R..RR.5.3.5a']],
    comp: [['....7.......7...', '....7...7...'], ['....8.5.....8.5.', '....8.5.8...'], ['..5.8.5...5.8.5.', '..5.8.5.8.5.']],
  },
};
// Recorded notes each instrument has; the ones between are made from the nearest.
const NOTES = { rhodes: [54,59,64,69,74,79], nylon: [54,59,64,69,74,79], clean: [54,59,64,69,74,79], piano: [54,60,66,72,78],
  drive: [40,44,48,52,56,60], finger: [28,32,36,40,44,48,52], upright: [28,32,36,40,44,48,52] };
const COUNT = 'std-37';
const soundsFor = (id, keys) => [...new Set([COUNT, ...(BAND[id].crash ? [BAND[id].crash] : []), ...BAND[id].drums.map(l => l[0]), ...BAND[id].fill.map(l => l[0]),
  ...NOTES[BAND[id].bass].map(n => `${BAND[id].bass}-${n}`), ...NOTES[keys].map(n => `${keys}-${n}`)])];

function chance(...seed) { // the same small variation each time for the same place in the song
  let h = 2166136261; for (const s of seed) h = Math.imul(h ^ (s + 1), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296;
}
const songBeats = chords => chords.reduce((s, c) => s + c.beats, 0);

// pass counts how often the song has gone round. Returns [{ at (beats), part, inst, midi, level, len (beats) }], in order.
function arrange(chords, id, energy, meter, pass, keys = BAND[id].keys) {
  const st = BAND[id], out = [], total = songBeats(chords), bar = meter * 4, three = meter === 3;
  const late = [0, (st.swing16 || 0) + (st.swing8 || 0) / 2, st.swing8 || 0, (st.swing16 || 0) + (st.swing8 || 0) / 2];
  const time = step => step / 4 + late[mod(step, 4)];
  const starts = []; chords.reduce((s, c) => (starts.push(s), s + c.beats), 0);

  /* Drums: a fill over the last two beats of the song and of every eighth bar */
  const steps = total * 4, fills = [];
  if (energy && total >= meter * 2) {
    for (let b = 8 * bar; b < steps; b += 8 * bar) fills.push(b - 8);
    fills.push(steps - 8);
  }
  const filling = s => fills.find(f => s >= f && s < f + 8);
  const hit = (inst, s, v, n) => out.push({ at: time(s), part: 'drums', inst, level: (v / 9) ** 1.5 * (.9 + .2 * chance(pass, s, n)), len: 0 });
  st.drums.forEach(([inst, four, waltz, lo, hi], n) => {
    if (energy < lo || energy > hi) return;
    const p = three ? waltz : four;
    for (let s = 0; s < steps; s++) { const v = p[s % p.length]; if (v !== '.' && filling(s) === undefined) hit(inst, s, +v, n); }
  });
  for (const f of fills) st.fill.forEach(([inst, p], n) => [...p].forEach((v, k) => v !== '.' && hit(inst, f + k, +v, 20 + n)));
  if (st.crash && energy) for (const s of [...(pass ? [0] : []), ...fills.map(f => f + 8)]) if (s < steps) hit(st.crash, s, 7, 40);

  /* Bass */
  const low = pc => 31 + mod(pc - 31, 12); // G1 to F sharp 2: a phone can still sound it
  chords.forEach((c, i) => {
    const sh = shape(c), next = chords[(i + 1) % chords.length], len = c.beats * 4, from = starts[i] * 4;
    const root = low(c.root + sh[c.bass]), base = low(c.root), target = low(next.root + shape(next)[next.bass]);
    const near = iv => { const n = base + iv; return n > 48 ? n - 12 : n; };
    const third = sh.find(x => [2,3,4,5].includes(x)) ?? 7, fifth = sh.find(x => [6,7,8].includes(x)) ?? 7, sev = sh.find(x => [9,10,11].includes(x)) ?? fifth;
    const lead = () => { const by = target > root ? -1 : 1; return target === root ? near(fifth) : target + by * (chance(pass, i, 7) < .3 ? 2 : 1); };
    const seq = [];
    if (st.walk && energy) {
      const paths = [[third, fifth, sev], [fifth, 12, sev], [third, fifth, 12], [12, fifth, third]];
      for (let b = 0; b < c.beats; b++) {
        const path = paths[Math.floor(chance(pass, i, b >> 2) * 4)];
        seq.push([b * 4, b % 4 === 0 && b < c.beats - 1 || c.beats === 1 ? root : b === c.beats - 1 ? lead() : near(path[(b % 4 + 2) % 3])]);
        if (energy === 2 && b % 4 === 1 && chance(pass, i, b, 3) < .5) seq.push([b * 4 + 2, root]);
      }
    } else {
      const p = st.lines[energy][+three];
      for (let s = 0; s < len; s++) {
        const k = p[s % bar]; if (k === '.') continue;
        const last = s >= len - 4, n = k === 'R' ? root : k === '8' ? near(12) : k === '3' ? near(third) : k === '5' ? near(fifth) : k === '7' ? near(sev) : last ? lead() : near(fifth);
        seq.push([s, n]);
      }
    }
    seq.forEach(([s, midi], k) => {
      const until = k + 1 < seq.length ? seq[k + 1][0] : len, at = time(from + s);
      out.push({ at, part: 'bass', inst: st.bass, midi, level: (s ? .8 : .95) * (.93 + .14 * chance(pass, from + s, 50)), len: (until - s) / 4 * (st.swing8 ? .92 : .86) });
    });
  });

  /* Chords */
  const p = st.comp[energy][+three], power = keys === 'drive';
  let before = null;
  chords.forEach((c, i) => {
    const hand = before = voice(c, before), len = c.beats * 4, from = starts[i] * 4, hits = [];
    let notes = hand;
    if (power) { const r = 40 + mod(c.root - 40, 12), f = shape(c).find(x => [6,7,8].includes(x)) ?? 7; notes = [r, r + f, r + 12]; }
    for (let s = 0; s < len; s++) { const v = p[(from + s) % p.length]; if (v !== '.') hits.push([s, +v]); }
    if (!hits.length || !st.chop && hits[0][0]) hits.unshift([0, 6]); // every chord is heard as it arrives
    hits.forEach(([s, v], k) => {
      const until = k + 1 < hits.length ? hits[k + 1][0] : len, room = (until - s) / 4;
      const long = st.chop ? Math.min(st.chop, room) : Math.min(room * .97, st.ring < 1 && k + 1 < hits.length ? room * st.ring : room);
      const strum = keys === 'rhodes' || keys === 'piano' ? .008 : .02, up = s % 4 === 2 && keys !== 'rhodes';
      (up ? [...notes].reverse() : notes).forEach((midi, j) => out.push({ at: time(from + s) + j * strum, part: 'keys', inst: keys, midi, first: !j,
        level: (v / 9) ** 1.3 * (.92 + .16 * chance(pass, from + s, j)) * (3.4 / (notes.length + .4)) ** .5, len: Math.max(.08, long) }));
    });
  });
  return out.filter(e => e.at < total).sort((a, b) => a.at - b.at);
}
