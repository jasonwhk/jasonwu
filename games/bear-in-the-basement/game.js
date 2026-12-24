'use strict';
{
Sound.bank('piano', [42,48,54,60,66,72,78]);
Sound.bank('bass', [36,40,44,48,52]);

/* ---------- Chords, written like C, Am or C/E: the part after the slash is the bear's note ---------- */
function read(text) {
  const [top, low] = text.split('/'), minor = top.endsWith('m'), root = parse(top.replace('m', ''));
  const mice = [[0,0], [2,minor ? 3 : 4], [4,7]].map(([l, h]) => { const pc = mod(root.pc + h, 12); return { pc, name: spell(root.letter + l, pc) }; });
  const bass = low ? { pc: parse(low).pc, name: low } : mice[0];
  return { text, top, mice, bass, part: mice.findIndex(m => m.pc === bass.pc) };
}
const inverted = top => { const c = read(top), i = rnd(3); return i ? `${top}/${c.mice[i].name}` : top; };
const WHITE = [0,2,4,5,7,9,11], ALL = [...Array(12).keys()];
const deck = (list, n) => { const out = []; while (out.length < n) { const s = shuffle(list); if (list.length > 1 && s[0] === out[out.length - 1]) s.push(s.shift()); out.push(...s); } return out.slice(0, n); };
const STEPS = ['Am Am/G Am/F Am/E','G G/F G/E G/D','F F/E F/D F/C','C/G C/F C/E C/D','Em/B Em/A Em/G Em/F','C C/D C/E C/F','Dm Dm/E Dm/F Dm/G','Am/E Am/F Am/G Am'];
const LINES = ['C G/B Am G','F C/E Dm C','C C/E F G','Am Em/G F C/E','Dm C/E F G','G D/F♯ Em D','C G/B Gm/B♭ F/A','Am E/G♯ G D/F♯'];
const TOPS = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B','Cm','C♯m','Dm','E♭m','Em','Fm','F♯m','Gm','G♯m','Am','B♭m','Bm'];
// make: returns the rounds. A round is a list of chords that are heard in a row.
const LEVELS = [
  { id: 'root', name: 'Down the ladder', about: 'C, F or G. The bear plays the root', live: [0,5,7], make: () => deck(['C','F','G'], 8).map(c => [c]), ask: 'Hear the mice, then listen below them. Is the bear on C, F or G?' },
  { id: 'one', name: 'One chord, three floors', about: 'The mice stay on C. The bear moves', live: [0,4,7], names: true, make: () => deck(['C','C/E','C/G'], 8).map(c => [c]), ask: 'The mice always sing C. Is the bear on C, E or G?' },
  { id: 'white', name: 'All the white keys', about: 'Six chords, always the root', live: WHITE, make: () => deck(['C','Dm','Em','F','G','Am'], 9).map(c => [c]), ask: 'Any white key now. The bear plays the note that the chord is named after.' },
  { id: 'inv', name: 'Restless bear', about: 'He copies one of the mice, but which?', live: WHITE, names: true, make: () => deck(['C','Dm','Em','F','G','Am'], 9).map(c => [inverted(c)]), ask: 'The bear plays the same note as one of the mice, only lower.' },
  { id: 'steps', name: 'Down the stairs', about: 'The chord stays, the bear walks four steps', live: WHITE, names: true, make: () => shuffle(STEPS).slice(0, 4).map(r => r.split(' ')), ask: 'The bear walks four notes, one step at a time. Follow him.' },
  { id: 'odd', name: 'His own idea', about: 'Notes that none of the mice sing', live: WHITE, names: true, make: () => shuffle(['C/D','F/G','G/A','Am/D','Em/A','Dm/G','F/D','C/A','G/C','Dm/E','C/F','Am/G']).slice(0, 9).map(c => [c]), ask: 'This time none of the mice has the bear’s note.' },
  { id: 'black', name: 'Every key', about: 'Any chord, black keys too', live: ALL, names: true, make: () => shuffle(TOPS).slice(0, 9).map(c => [inverted(c)]), ask: 'He plays one of the mice’s notes again, on all twelve keys.' },
  { id: 'line', name: 'A real bass line', about: 'Four chords in a row, one bass note each', live: ALL, names: true, make: () => shuffle(LINES).slice(0, 4).map(r => r.split(' ')), ask: 'Four chords. Find the bear’s note for each one, in order.' },
];

/* ---------- Playing ---------- */
let G = null;
const LOW = 48;
const keys = Keyboard($('keys'), m => tap(m));
const say = t => { $('msg').textContent = t; };
const bass = (pc, after = 0, length = 1.900) => { // an octave lower than the keys show, with the octave above it for phone speakers
  Sound.note(LOW - 12 + pc, { from: 'bass', after, length, level: .95 }); Sound.note(LOW + pc, { from: 'bass', after, length, level: .5 });
};
const mice = (c, after = 0, length = 1.900) => Sound.chord(voicing(c.mice.map(m => m.pc), 70), { after, length, level: .36 });
function begin(level) {
  const rounds = level.make().map(r => r.map(read));
  G = { level, rounds, r: 0, k: 0, done: [], total: rounds.reduce((n, r) => n + r.length, 0), run: 0 };
  keyset(); fresh(); round(level.ask);
}
const keyset = () => keys.set(LOW, LOW + 11, { live: G.level.live.map(p => LOW + p), names: Object.fromEntries(WHITE.map((p, i) => [LOW + p, LETTERS[i]])) });
const now = () => G.rounds[G.r][G.k];
function fresh() { G.missed = 0; G.helped = false; G.found = false; dots(G.done, G.total); }
function round(text) { say(text); draw(); again(); }
function draw(extra = {}) {
  const W = $('scene').clientWidth, H = $('scene').clientHeight; if (!W || !G) return;
  const c = now(), k = Math.min(H / 400, W / 396), y = H - 150 * k, open = G.found || G.level.names;
  $('scene').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('scene').innerHTML = ground(W, H, y, k) + `<g id="house" transform="translate(${W / 2} ${y}) scale(${k})">${house({ mice: open ? c.mice.map(m => m.name) : undefined, bear: G.found ? c.bass.name : '?', chord: G.found ? c.text : '', glad: G.found, ...extra })}</g>`;
}
function perform(who) { // who moves: mice, bear or both
  const h = $('house'); if (!h) return;
  h.setAttribute('class', ''); void h.getBoundingClientRect();
  h.setAttribute('class', `${who !== 'bear' ? 'sing' : ''} ${who !== 'mice' ? 'hum' : ''}`);
}
async function ready() { const g = G, mine = ++g.run; Sound.wake(); await Sound.loaded(); if (G !== g || g.run !== mine) return false; Sound.hush(); return () => G === g && g.run === mine; }
async function again() { // one chord, or the whole line when nothing of it has been found yet
  const ok = await ready(); if (!ok) return;
  const g = G, line = g.k ? [now()] : g.rounds[g.r];
  for (const c of line) {
    const step = line.length > 1 ? .9 : 1.900;
    mice(c, 0, step); bass(c.bass.pc, 0, step); 
    if (line.length > 1) draw({ mice: c.mice.map(m => m.name) });
    perform('both');
    if (line.length > 1) { await wait(950); if (!ok()) return; }
  }
  if (line.length > 1) draw();
}
async function solo() {
  const g = G; if (g.found) return;
  const ok = await ready(); if (!ok) return;
  if (!g.helped && !g.missed) say('Here he is alone. That is a hint, so this one won’t count as clean.');
  g.helped = true; bass(now().bass.pc); perform('bear');
}
const WHERE = ['the mouse on the left','the mouse in the middle','the mouse on the right'];
function praise(c) {
  if (c.part === 0) return `${c.bass.name}, the root of ${c.top}. The chord stands firmly.`;
  if (c.part === 1) return `${c.bass.name}, the third of ${c.top}. Written ${c.text}, and it wants to move on.`;
  if (c.part === 2) return `${c.bass.name}, the fifth of ${c.top}. Written ${c.text}, and it floats a little.`;
  return `${c.bass.name}, which isn’t in ${c.top} at all. Written ${c.text}.`;
}
async function tap(m) {
  const g = G; if (!g || g.found) return;
  const c = now(), pc = m - LOW, ok = await ready(); if (!ok || g.found) return;
  if (pc !== c.bass.pc) {
    g.missed++; bass(pc, 0, 1);
    keys.mark(m, 'bad', 500);
    const who = c.mice.findIndex(x => x.pc === pc), way = c.bass.pc > pc ? 'higher' : 'lower', far = Math.abs(c.bass.pc - pc);
    if (g.missed > 2) { keys.mark(LOW + c.bass.pc, 'hint'); say(`It is ${c.bass.name}, the yellow key. Play it and listen.`); }
    else say(`${who >= 0 && g.level.names ? `That is ${WHERE[who]}. ` : ''}The bear is ${far < 3 ? 'a little' : far > 6 ? 'a lot' : ''} ${way}.`.replace(/ +/g, ' '));
    return;
  }
  g.found = true; g.done.push(g.missed || g.helped ? 'slip' : 'ok'); dots(g.done, g.total);
  keyset(); keys.mark(m, 'good');
  draw({ sing: true }); say(praise(c));
  mice(c); bass(pc); perform('both');
  const last = g.k === g.rounds[g.r].length - 1;
  await wait(last ? 2300 : 1500); if (G !== g) return;
  keys.clear();
  if (!last) { g.k++; fresh(); draw(); say('And the next note?'); again(); }
  else if (++g.r < g.rounds.length) { g.k = 0; fresh(); round(g.rounds[g.r].length > 1 ? 'The next four. Listen first.' : 'Which note is the bear playing?'); }
  else end(g);
}
function end(g) {
  const n = g.done.filter(d => d === 'ok').length, off = g.total - n, got = off < 2 ? 3 : off <= g.total * .4 ? 2 : 1;
  $('full').innerHTML = poster(true);
  P.finish({ got, title: ['', 'Rumbling along', 'Good low ears', 'Bear approved'][got], tell: `${n} of ${g.total} bass notes found at the first try.${got < 2 ? ' Hum the lowest thing you hear, then look for it on the keys.' : ''}` });
}
$('again').addEventListener('click', () => G && !G.found && again());
$('solo').addEventListener('click', () => G && solo());
const seen = new ResizeObserver(() => G && draw()); seen.observe($('scene'));
$('poster').innerHTML = poster();
const P = Pages({ store: 'bear-in-the-basement', levels: LEVELS, word: 'levels', star: STAR, start: begin, stop: () => { G = null; } });
P.menu();
}
