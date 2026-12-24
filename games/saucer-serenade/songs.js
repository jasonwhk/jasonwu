'use strict';
/* Each phrase: notes as name, octave (4 unless given) and length in beats, then chords with the beat they fall on.
   key moves the whole song by that many semitones so that it sits well on the staff of the sky. */
const SONGS = [
  { id: 'silent', title: 'Silent Night', bpm: 84, key: -2, phrases: [
    ['G:1.5 A:.5 G:1 E:3 G:1.5 A:.5 G:1 E:3', 'C@0 C@6'],
    ['D5:2 D5:1 B:3 C5:2 C5:1 G:3', 'G7@0 C@6'],
    ['A:2 A:1 C5:1.5 B:.5 A:1 G:1.5 A:.5 G:1 E:3', 'F@0 C@6'],
    ['D5:2 D5:1 F5:1.5 D5:.5 B:1 C5:3 E5:3', 'G7@0 C@6'],
    ['C5:1.5 G:.5 E:1 G:1.5 F:.5 D:1 C:5', 'C@0 G7@3 C@6']] },
  { id: 'lullaby', title: 'Brahms’ Lullaby', bpm: 76, key: 0, phrases: [
    ['E:.5 E:.5 G:1.5 E:.5 E:1 G:3', 'C@1 C@4'],
    ['E:.5 G:.5 C5:1 B:1.5 A:.5 A:1 G:2', 'C@1 F@4 C@5'],
    ['D:.5 E:.5 F:1 D:1 D:.5 E:.5 F:3', 'G7@1 G7@4'],
    ['D:.5 F:.5 B:.5 A:.5 G:1 B:1 C5:3', 'G7@1 C@4']] },
  { id: 'grace', title: 'Amazing Grace', bpm: 80, key: 0, phrases: [
    ['D:1 G:2 B:.5 G:.5 B:2 A:1 G:2 E:1 D:3', 'G@1 G@4 C@7 G@10'],
    ['D:1 G:2 B:.5 G:.5 B:2 A:1 D5:5', 'G@1 Em@4 D@7'],
    ['B:1 D5:2 B:.5 G:.5 B:2 A:1 G:2 E:1 D:3', 'G@1 G@4 C@7 G@10'],
    ['D:1 G:2 B:.5 G:.5 B:2 A:1 G:5', 'Em@1 D@4 G@7']] },
  { id: 'sleeves', title: 'Greensleeves', bpm: 116, key: 0, phrases: [
    ['A:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B:1 G:1.5 A:.5 B:1', 'Am@1 C@4 G@7 G@10'],
    ['C5:2 A:1 A:1.5 G#:.5 A:1 B:2 G#:1 E:3', 'Am@0 F@3 E@6 E@9'],
    ['A:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B:1 G:1.5 A:.5 B:1', 'Am@1 C@4 G@7 G@10'],
    ['C5:1.5 B:.5 A:1 G#:1.5 F#:.5 G#:1 A:5', 'Am@0 E@3 Am@6']] },
  { id: 'syne', title: 'Auld Lang Syne', bpm: 88, key: 5, phrases: [
    ['G3:1 C:1.5 C:.5 C:1 E:1 D:1.5 C:.5 D:1 E:1', 'C@1 G7@5'],
    ['C:1.5 C:.5 E:1 G:1 A:4', 'C@0 F@4'],
    ['A:1 G:1.5 E:.5 E:1 C:1 D:1.5 C:.5 D:1 E:1', 'C@1 G7@5'],
    ['C:1.5 A3:.5 A3:1 G3:1 C:4', 'F@0 G7@2 C@4']] },
  { id: 'swan', title: 'Swan Lake', bpm: 92, key: 0, phrases: [
    ['E5:2 A:.5 B:.5 C5:.5 D5:.5 E5:1.5 C5:.5 E5:1.5 C5:.5', 'Am@0 Am@4'],
    ['E5:1.5 A:.5 C5:.5 A:.5 F:.5 C5:.5 A:4', 'Am@0 F@2 Am@4'],
    ['E5:2 A:.5 B:.5 C5:.5 D5:.5 E5:1.5 C5:.5 E5:1.5 C5:.5', 'Am@0 Am@4'],
    ['E5:1.5 A:.5 C5:.5 A:.5 F:.5 C5:.5 A:4', 'Am@0 F@2 Am@4']] },
];
const CHORDS = { C: [48, 55, 60, 64], F: [41, 57, 60, 65], G: [43, 55, 59, 62], G7: [43, 53, 59, 62], D: [38, 54, 57, 62], E: [40, 56, 59, 64], Am: [45, 57, 60, 64], Em: [40, 55, 59, 64] };
{
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const s of SONGS) s.phrases = s.phrases.map(([notes, chords]) => {
    let at = 0; const list = notes.split(' ').map(w => { const [, l, sharp, o, d] = w.match(/^([A-G])(#?)(\d?):([\d.]+)$/); const n = { at, len: +d, midi: N[l] + (sharp ? 1 : 0) + 12 * (+(o || 4) + 1) + s.key }; at += n.len; return n; });
    return { notes: list, len: at, chords: chords.split(' ').map(c => { const [name, b] = c.split('@'); return { at: +b, tones: CHORDS[name].map(m => m + s.key) }; }) };
  });
}
