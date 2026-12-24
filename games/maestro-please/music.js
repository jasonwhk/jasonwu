'use strict';
/* The four pieces, arranged for penguins. One beat = one swing of the baton; div says how many written beats fit in it.
   A part is notes (name, octave, length; R is a rest; + stacks notes) from a beat on, played by a section on an instrument.
   tempo: [beat, beats a minute], joined by straight lines. loud: from which beat on soft, loud or free. cues: who comes in when. */
const PIECES = (() => {
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = w => { const [, l, s, o] = w.match(/^([A-G])([#b]?)(-?\d)$/); return N[l] + (s === '#' ? 1 : s === 'b' ? -1 : 0) + 12 * (+o + 1); };
  const times = (n, s) => Array(n).fill(s).join(' ');
  const joy1 = 'F#4:1 F#4:1 G4:1 A4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 D4:1 E4:1 F#4:1 F#4:1.5 E4:.5 E4:2', joy2 = 'F#4:1 F#4:1 G4:1 A4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 D4:1 E4:1 F#4:1 E4:1.5 D4:.5 D4:2', joyB = 'E4:1 E4:1 F#4:1 D4:1 E4:1 F#4:.5 G4:.5 F#4:1 D4:1 E4:1 F#4:.5 G4:.5 F#4:1 E4:1 D4:1 E4:1 A3:2';
  const joyBass1 = 'D3:2 D3:2 A2:2 A2:2 B2:2 B2:2 A2:2 A2:2', joyBass2 = 'D3:2 D3:2 A2:2 A2:2 B2:2 G2:2 A2:2 D3:2', joyBassB = 'A2:2 D3:2 A2:2 D3:2 A2:2 B2:2 E3:2 A2:2';
  const joy = {
    id: 'joy', title: 'Ode to Joy', by: 'Beethoven', count: 4, tempo: [[0, 96], [64, 96]], loud: [[0, 'soft'], [32, 'free'], [48, 'loud']], cues: [[16, 'winds'], [32, 'brass'], [48, 'drums']],
    parts: [
      ['strings', 'strings', 0, joy1, -12, .8], ['strings', 'pizz', 16, joyBass2, 0, .9], ['strings', 'strings', 16, 'A3+F#3:4 G3+E3:4 F#3+D3:4 G3+E3:2 F#3+D3:2', 0, .45],
      ['strings', 'strings', 32, joyB, 0, .7], ['strings', 'pizz', 32, joyBassB, 0, .9], ['strings', 'strings', 48, joy2, 12, .7], ['strings', 'strings', 48, joyBass2, 0, .7],
      ['winds', 'winds', 16, joy2, 12, .75], ['winds', 'winds', 32, joyB, 12, .5], ['winds', 'winds', 48, 'A5+F#5:4 G5+E5:4 F#5+D5:4 G5+C#5:2 F#5+D5:2', 0, .4],
      ['brass', 'brass', 32, 'C#4+A3:2 D4+A3:2 C#4+A3:2 D4+A3:2 C#4+A3:2 D#4+B3:2 E4+B3:2 C#4+A3:2', 0, .5], ['brass', 'brass', 48, joy2, 12, .7], ['brass', 'brass', 48, 'D4+A3:4 C#4+A3:4 D4+B3:4 C#4+A3:2 D4+A3:2', 0, .5],
      ['drums', 'timpani', 48, 'D3:1 R:1 D3:1 R:1 A2:1 R:1 A2:1 R:1 D3:1 R:1 D3:1 R:1 A2:.5 A2:.5 A2:1 D3:2', 0, .9], ['drums', 'cymbal', 48, '49:8 49:6 49:2', 0, .5]],
    end: 64,
  };
  /* Blue Danube, in C: one swing to the bar */
  const blue = ['C4:1 C4:1 E4:1 G4:1 G4:7 R:1', 'C4:1 C4:1 E4:1 G4:1 G4:7 R:1', 'B3:1 B3:1 D4:1 A4:1 A4:7 R:1', 'B3:1 B3:1 D4:1 A4:1 A4:7 R:1', 'C4:1 C4:1 E4:1 G4:1 C5:7 R:1', 'C4:1 C4:1 E4:1 G4:1 C5:7 R:1', 'D4:1 D4:1 F4:1 A4:1 A4:4 F#4:1 G4:1 E5:4 C5:1 E5:1 E5:2 D5:1 A4:2 G4:1 C5:2'].join(' ');
  const plink = [['G5+E5', 'E5+C5'], ['G5+E5', 'F5+D5'], ['A5+F5', 'F5+D5'], ['A5+F5', 'E5+C5'], ['C6+G5', 'G5+E5'], ['C6+G5', 'A5+F5']].map(([a, b]) => `R:3 R:1 ${a}:1 ${a}:1 R:1 ${b}:1 ${b}:1 R:3`).join(' ') + ' R:21 E5+C5:3';
  const roots = 'CCCC CCGG GGGG GGCC CCCC CCFF DDDC CCGC'.replace(/ /g, '').split(''), fill = { C: ['C3', 'G3+E4'], G: ['G2', 'F3+D4'], F: ['F2', 'A3+C4'], D: ['F2', 'A3+D4'] };
  const waltz = roots.map(r => `${fill[r][0]}:1 ${fill[r][1]}:1 ${fill[r][1]}:1`).join(' ');
  const horns2 = roots.map(r => ({ C: 'E4+C4', G: 'F4+B3', F: 'F4+C4', D: 'F4+A3' })[r] + ':2.8 R:.2').join(' ');
  const danube = {
    id: 'danube', title: 'The Blue Danube', by: 'Strauss', count: 3, div: 3, tempo: [[0, 48], [12, 52], [24, 62], [64, 62]], loud: [[0, 'soft'], [16, 'free'], [36, 'loud']], cues: [[8, 'winds'], [20, 'drums'], [32, 'brass']],
    parts: [
      ['strings', 'strings', -1, blue, 0, .75], ['strings', 'pizz', 0, waltz, 0, .6], ['strings', 'strings', 95, blue, 12, .65], ['strings', 'pizz', 96, waltz, 0, .7],
      ['winds', 'winds', 24, plink.split(' ').slice(18).join(' '), 0, .5], ['winds', 'winds', 96, plink, 0, .5], ['winds', 'winds', 95, blue, 0, .4],
      ['drums', 'triangle', 60, times(12, '81:3'), 0, .3], ['drums', 'timpani', 96, roots.map(r => ({ C: 'C3', G: 'G2', F: 'F2', D: 'A2' })[r] + ':3').join(' '), 0, .7], ['drums', 'cymbal', 96, '49:12 49:12 49:12 49:12 49:12 49:12 49:21 49:3', 0, .4],
      ['brass', 'brass', 96, horns2, 0, .5]],
    end: 64,
  };
  /* Can-can, in C: one swing to the bar of two */
  const can = 'C5:2 D5:.5 F5:.5 E5:.5 D5:.5 G5:1 G5:1 G5:.5 A5:.5 E5:.5 F5:.5 D5:1 D5:1 D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 C6:.5 B5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:.5 C5:2 D5:.5 F5:.5 E5:.5 D5:.5 G5:1 G5:1 G5:.5 A5:.5 E5:.5 F5:.5 D5:1 D5:1 D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 G5:.5 D5:.5 E5:.5 C5:1 R:1';
  const oom = ['C', 'G', 'C', 'C', 'G', 'G', 'C', 'G', 'C', 'G', 'C', 'C', 'G', 'G', 'G', 'C'].map(r => `${r === 'C' ? 'C3' : 'G2'}:.5 ${r === 'C' ? 'E4+G3' : 'F4+B3'}:.5 ${r === 'C' ? 'G2' : 'D3'}:.5 ${r === 'C' ? 'E4+G3' : 'F4+B3'}:.5`).join(' ');
  const fan = 'C4+E4:1 C4+E4:1 D4+F4:1 D4+F4:1 E4+G4:1 E4+G4:1 E4+G4:1 E4+G4:1 D4+F4:1 D4+F4:1 D4+F4:1 D4+F4:1 E4+G4:1 E4+G4:1 D4+F4:1 D4+F4:1', march = times(16, '36:.5 38:.5 36:.5 38:.5');
  const cancan = {
    id: 'cancan', title: 'Can-Can', by: 'Offenbach', count: 4, div: 2, tempo: [[0, 72], [32, 74], [64, 88]], loud: [[0, 'soft'], [16, 'loud'], [32, 'soft'], [48, 'loud']], cues: [[16, 'strings'], [32, 'winds'], [40, 'drums'], [48, 'brass']],
    parts: [
      ['winds', 'winds', 0, can, 0, .7], ['strings', 'pizz', 0, oom, 0, .7], ['strings', 'strings', 32, can, 0, .7], ['strings', 'pizz', 32, oom, 0, .8], ['winds', 'winds', 32, fan + ' ' + fan, 12, .3],
      ['winds', 'winds', 64, can, 5, .7], ['strings', 'pizz', 64, oom, 5, .7], ['drums', 'snare', 80, times(8, '36:.5 38:.5 36:.5 38:.5'), 0, .45],
      ['strings', 'strings', 96, can, 0, .65], ['strings', 'pizz', 96, oom, 0, .8], ['winds', 'winds', 96, can, 12, .45], ['brass', 'brass', 96, can, 0, .5], ['brass', 'brass', 96, fan + ' ' + fan, 0, .4], ['drums', 'snare', 96, march, 0, .5], ['drums', 'cymbal', 96, '49:8 49:8 49:8 49:7 49:1', 0, .5]],
    end: 64,
  };
  /* In the Hall of the Mountain King, in A minor */
  const king = 'A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:1 D#4:.5 B3:.5 D#4:1 D4:.5 Bb3:.5 D4:1 A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 G4:.5 E4:.5 C4:.5 E4:.5 G4:2', step2 = times(8, 'A2:1 E3:1'), hits = 'A4+C5+E5:.5 R:3.5 A4+C5+E5:.5 R:3.5 A4+C5+E5:2';
  const off = times(16, 'R:.5 C4+E4:.5');
  const hall = {
    id: 'hall', title: 'Mountain King', by: 'Grieg', count: 4, tempo: [[0, 84], [16, 90], [48, 124], [80, 168], [90, 168]], loud: [[0, 'soft'], [32, 'free'], [48, 'loud']], cues: [[16, 'winds'], [48, 'drums'], [64, 'brass']],
    parts: [
      ['strings', 'pizz', 0, king, 0, 1], ['strings', 'pizz', 0, step2, -12, .5], ['winds', 'winds', 16, king, 12, .7], ['strings', 'pizz', 16, step2, 0, .8],
      ['strings', 'strings', 32, king, 7, .7], ['strings', 'pizz', 32, step2, 7, .8], ['winds', 'winds', 32, off, 7, .35],
      ['strings', 'strings', 48, king, 12, .75], ['strings', 'pizz', 48, step2, 0, .9], ['winds', 'winds', 48, off, 12, .4], ['drums', 'timpani', 48, times(8, 'A2:1 E3:1'), 0, .7],
      ['strings', 'strings', 64, king, 12, .7], ['strings', 'pizz', 64, step2, 0, .9], ['winds', 'winds', 64, king, 24, .5], ['brass', 'brass', 64, king, 12, .7], ['drums', 'timpani', 64, times(8, 'A2:1 E3:1'), 0, .8], ['drums', 'cymbal', 64, times(8, 'R:1 49:1'), 0, .4],
      ['strings', 'strings', 80, hits, 0, .7], ['winds', 'winds', 80, hits, 12, .5], ['brass', 'brass', 80, hits, 0, .6], ['drums', 'timpani', 80, 'A2:4 A2:4 A2:2', 0, 1], ['drums', 'cymbal', 80, '49:4 49:4 49:2', 0, .6]],
    end: 90,
  };
  for (const p of [joy, danube, cancan, hall]) {
    const d = p.div || 1; p.notes = [];
    for (const [who, voice, at, text, up, level] of p.parts) { let b = at; for (const w of text.split(' ')) { const [n, l] = w.split(':'); if (n !== 'R') for (const q of n.split('+')) p.notes.push({ at: b / d, len: +l / d, who, voice, midi: /^\d+$/.test(q) ? +q : midi(q) + up, level }); b += +l; } }
    p.notes.sort((a, b) => a.at - b.at);
  }
  return [joy, danube, cancan, hall];
})();
if (typeof module !== 'undefined') module.exports = PIECES;
