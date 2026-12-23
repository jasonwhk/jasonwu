'use strict';
/* The carols. One entry per sung line: notes, then its syllables.
   Notes: a small letter is the octave below middle C, a capital the octave
   from middle C, a capital with ' the octave above; the number is the length
   in beats, r is a rest. Syllables: "-" at the end joins it to the next one,
   "_" carries the last syllable on. Chords: one per bar; "F,G" changes inside it. */
const SONGS = [
  { id: 'jingle', title: 'Jingle Bells', bpm: 184, bar: 4, style: 'stride', bells: true,
    chords: 'C C C F F G7 G7 C C C C F F G7 G7 C C C C C F C D7 G7 C C C C F C G7 C',
    lines: [
      ['g1 E1 D1 C1 g3', 'Dash- ing through the snow'],
      ['g.5 g.5 g1 E1 D1 C1 a4', 'In a one horse o- pen sleigh'],
      ['a1 F1 E1 D1 b4', "O'er the fields we go"],
      ['G1 G1 F1 D1 E4', 'Laugh- ing all the way'],
      ['g1 E1 D1 C1 g4', 'Bells on bob- tails ring'],
      ['g1 E1 D1 C1 a3', 'Mak- ing spi- rits bright'],
      ['a1 a1 F1 E1 D1 G1 G1 G1 G1', 'What fun it is to ride and sing a'],
      ['A1 G1 F1 D1 C2 G2', 'sleigh- ing song to- night! Oh,'],
      ['E1 E1 E2 E1 E1 E2', 'jin- gle bells, jin- gle bells,'],
      ['E1 G1 C1.5 D.5 E4', 'jin- gle all the way!'],
      ['F1 F1 F1.5 F.5 F1 E1 E1', 'Oh what fun it is to ride'],
      ['E.5 E.5 E1 D1 D1 E1 D2 G2', 'in a one horse o- pen sleigh, hey!'],
      ['E1 E1 E2 E1 E1 E2', 'Jin- gle bells, jin- gle bells,'],
      ['E1 G1 C1.5 D.5 E4', 'jin- gle all the way!'],
      ['F1 F1 F1.5 F.5 F1 E1 E1', 'Oh what fun it is to ride'],
      ['E.5 E.5 G1 G1 F1 D1 C4', 'in a one horse o- pen sleigh!'],
    ] },
  { id: 'silent', title: 'Silent Night', bpm: 92, bar: 3, style: 'roll',
    chords: 'C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C',
    lines: [
      ['G1.5 A.5 G1 E3 G1.5 A.5 G1 E3', 'Si- _ lent night, ho- _ ly night,'],
      ["D'2 D'1 B3 C'2 C'1 G3", 'all is calm, all is bright.'],
      ["A2 A1 C'1.5 B.5 A1 G1.5 A.5 G1 E3", 'Round yon vir- _ gin moth- er and child,'],
      ["A2 A1 C'1.5 B.5 A1 G1.5 A.5 G1 E3", 'ho- ly in- fant so ten- der and mild,'],
      ["D'2 D'1 F'1.5 D'.5 B1 C'3 E'3", 'sleep in heav- en- ly peace, _'],
      ["C'1.5 G.5 E1 G1.5 F.5 D1 C6", 'sleep _ in heav- en- ly peace.'],
    ] },
  { id: 'wish', title: 'We Wish You a Merry Christmas', bpm: 144, bar: 3, pickup: 1, style: 'waltz',
    chords: 'C F D7 G7 E7 Am F,G7 C C G7 D7 G C G7 F,G7 C C F D7 G7 E7 Am F,G7 C',
    lines: [
      ['g1 C1 C.5 D.5 C.5 b.5 a1 a1', 'We wish you a mer- ry Christ- mas,'],
      ['a1 D1 D.5 E.5 D.5 C.5 b1 g1', 'we wish you a mer- ry Christ- mas,'],
      ['g1 E1 E.5 F.5 E.5 D.5 C1 a1', 'we wish you a mer- ry Christ- mas'],
      ['g.5 g.5 a1 D1 b1 C2', 'and a hap- py New Year!'],
      ['g1 C1 C1 C1 b2', 'Good ti- dings we bring'],
      ['b1 C1 b1 a1 g2', 'to you and your kin,'],
      ['D1 E1 D1 C1 G1 g1', 'good ti- dings for Christ- mas'],
      ['g.5 g.5 a1 D1 b1 C2', 'and a hap- py New Year!'],
      ['g1 C1 C.5 D.5 C.5 b.5 a1 a1', 'We wish you a mer- ry Christ- mas,'],
      ['a1 D1 D.5 E.5 D.5 C.5 b1 g1', 'we wish you a mer- ry Christ- mas,'],
      ['g1 E1 E.5 F.5 E.5 D.5 C1 a1', 'we wish you a mer- ry Christ- mas'],
      ['g.5 g.5 a1 D1 b1 C3', 'and a hap- py New Year!'],
    ] },
  { id: 'joy', title: 'Joy to the World', bpm: 148, bar: 4, style: 'stride',
    chords: 'C C C,G7 C F G7 C C C C C C C G7 G7 C,F C,F C,G7 C',
    lines: [
      ["C'2 B1.5 A.5 G3 F1 E2 D2 C3", 'Joy to the world, the Lord is come!'],
      ["G1 A3 A1 B3 B1 C'3", 'Let earth re- ceive her King!'],
      ["C'1 C'1 B1 A1 G1 G1.5 F.5 E1", 'Let ev- _ ery _ heart _ _'],
      ["C'1 C'1 B1 A1 G1 G1.5 F.5 E1", 'pre- pare _ Him _ room, _ _'],
      ['E1 E1 E1 E1 E.5 F.5 G3', "and heav'n and na- ture _ sing,"],
      ['F.5 E.5 D1 D1 D1 D.5 E.5 F3', "and _ heav'n and na- ture _ sing,"],
      ["E.5 D.5 C1 C'2 A1 G1.5 F.5 E1 F1 E2 D2 C4", "and _ heav- en and heav- en and na- _ ture sing!"],
    ] },
  { id: 'tanne', title: 'O Tannenbaum', bpm: 100, bar: 3, pickup: 1, style: 'waltz', lang: 'de',
    chords: 'C C G7 C C G7 G7 C C C G7 C C C G7 C C G7 G7 C C C G7 C',
    lines: [
      ['g1 C.75 C.25 C1.5 D.5 E.75 E.25 E1.5', 'O Tan- nen- baum, o Tan- nen- baum,'],
      ['E.5 D.5 E.5 F1 b1 D1 C1', 'wie treu sind dei- ne Blät- ter!'],
      ['r.5 G.5 G.5 E.5 A1.5 G.5 G.5 F.5 F1.5', 'Du grünst nicht nur zur Som- mer- zeit,'],
      ['F.5 F.5 D.5 G1.5 F.5 F.5 E.5 E1', 'nein, auch im Win- ter, wenn es schneit.'],
      ['g1 C.75 C.25 C1.5 D.5 E.75 E.25 E1.5', 'O Tan- nen- baum, o Tan- nen- baum,'],
      ['E.5 D.5 E.5 F1 b1 D1 C1', 'wie treu sind dei- ne Blät- ter!'],
      ['g1 C.75 C.25 C1.5 D.5 E.75 E.25 E1.5', 'O Tan- nen- baum, o Tan- nen- baum,'],
      ['E.5 D.5 E.5 F1 b1 D1 C1', 'du kannst mir sehr ge- fal- len!'],
      ['r.5 G.5 G.5 E.5 A1.5 G.5 G.5 F.5 F1.5', 'Wie oft hat nicht zur Weih- nachts- zeit'],
      ['F.5 F.5 D.5 G1.5 F.5 F.5 E.5 E1', 'ein Baum von dir mich hoch er- freut!'],
      ['g1 C.75 C.25 C1.5 D.5 E.75 E.25 E1.5', 'O Tan- nen- baum, o Tan- nen- baum,'],
      ['E.5 D.5 E.5 F1 b1 D1 C2', 'du kannst mir sehr ge- fal- len!'],
    ] },
  { id: 'king', title: 'Good King Wenceslas', bpm: 138, bar: 4, style: 'stride',
    chords: 'C C F,G7 C C C F,G7 C C G7,C F,G7 C G7 C,G7 C,G7 C,F C',
    lines: [
      ['C1 C1 C1 D1 C1 C1 g2', 'Good King Wen- ces- las looked out'],
      ['a1 g1 a1 b1 C2 C2', 'on the feast of Ste- phen,'],
      ['C1 C1 C1 D1 C1 C1 g2', 'when the snow lay round a- bout,'],
      ['a1 g1 a1 b1 C2 C2', 'deep and crisp and e- ven.'],
      ['G1 F1 E1 D1 E1 D1 C2', 'Bright- ly shone the moon that night,'],
      ['a1 g1 a1 b1 C2 C2', 'though the frost was cru- el,'],
      ['g1 g1 a1 b1 C1 C1 D2', 'when a poor man came in sight,'],
      ['G1 F1 E1 D1 C2 F2 C4', "gath- 'ring win- ter fu- _ el."],
    ] },
];

/* Turns a carol into timed notes (in beats) and its accompaniment. */
function readSong(song) {
  const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const pickup = song.pickup || 0, notes = [], lines = [];
  let at = 0;
  song.lines.forEach(([tune, text], line) => {
    const words = text.split(' '); let w = 0;
    for (const token of tune.split(' ')) {
      const [, letter, high, len] = /^([a-grA-G])('?)([\d.]+)$/.exec(token);
      if (letter !== 'r') {
        const low = letter === letter.toLowerCase();
        notes.push({ at, len: +len, midi: 60 + SEMI[letter.toLowerCase()] - (low ? 12 : 0) + (high ? 12 : 0), line, word: w++ });
      }
      at += +len;
    }
    lines.push(words);
    if (w !== words.length) console.error(song.title, 'line', line + 1, 'has', w, 'notes and', words.length, 'syllables');
  });
  const chords = song.chords.split(' '), end = pickup + chords.length * song.bar;
  if (Math.abs(end - at) > song.bar - .01 && Math.abs(end - at) !== 0) console.error(song.title, 'has', at, 'beats of tune and', end, 'of chords');
  const chordAt = beat => {
    const b = beat - pickup; if (b < 0) return null;
    const parts = chords[Math.min(chords.length - 1, Math.floor(b / song.bar))].split(',');
    return parts[b % song.bar >= (song.bar === 3 ? 1 : 2) ? parts.length - 1 : 0];
  };
  const tones = name => {
    const [, root, minor, seven] = /^([A-G])(m?)(7?)$/.exec(name), r = SEMI[root.toLowerCase()];
    return { bass: 36 + r + (r < 5 ? 12 : 0), set: [0, minor ? 3 : 4, 7].concat(seven ? 10 : []).map(x => (x + r) % 12) };
  };
  const near = pc => 52 + ((pc - 52) % 12 + 12) % 12; // chord notes sit just under the tune
  const back = [];
  for (let b = pickup; b < end - song.bar; b++) {
    const { bass, set } = tones(chordAt(b)), k = (b - pickup) % song.bar;
    const chord = level => { for (const pc of set) back.push({ at: b, midi: near(pc), len: .9, level }); };
    if (song.style === 'roll') {
      if (k === 0) back.push({ at: b, midi: bass, len: 3, level: .5 });
      const v = [set[2], set[0], set[1], set[0], set[1], set[0]];
      for (const h of [0, 1]) if (k || h) back.push({ at: b + h / 2, midi: near(v[k * 2 + h]), len: 1.2, level: .26 });
    } else if (k === 0) back.push({ at: b, midi: bass, len: 1.4, level: .55 });
    else if (song.style === 'stride' && k === 2) back.push({ at: b, midi: chordAt(b) === chordAt(b - 2) ? (bass > 42 ? bass - 5 : bass + 7) : bass, len: 1.4, level: .5 });
    else chord(.24);
  }
  const last = tones(chordAt(end - song.bar));
  back.push({ at: end - song.bar, midi: last.bass, len: 5, level: .55 });
  last.set.forEach((pc, i) => back.push({ at: end - song.bar + i * .12, midi: near(pc), len: 5, level: .34 }));
  back.sort((a, b) => a.at - b.at);
  return { notes, lines, back, end: Math.max(end, at), chordTones: b => { const c = chordAt(b); return c ? tones(c).set : []; } };
}
