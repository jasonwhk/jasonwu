'use strict';
{
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Tunes: rows of "pitch:beats", pitch in semitones from the key note, one beat if left out ---------- */
const TUNES = [
  ['Twinkle Twinkle', 120, '0 0 7 7 9 9 7:2', '5 5 4 4 2 2 0:2'],
  ['Ode to Joy', 126, '4 4 5 7 7 5 4 2', '0 0 2 4 4:1.5 2:.5 2:2'],
  ['Frère Jacques', 126, '0 2 4 0', '0 2 4 0', '4 5 7:2 4 5 7:2'],
  ['Jingle Bells', 168, '4 4 4:2 4 4 4:2', '4 7 0:1.5 2:.5 4:4'],
  ['Mary Had a Little Lamb', 132, '4 2 0 2 4 4 4:2', '2 2 2:2 4 7 7:2'],
  ['London Bridge', 120, '7:1.5 9:.5 7 5 4 5 7:2', '2 4 5:2 4 5 7:2'],
  ['When the Saints', 168, '0 4 5 7:5', '0 4 5 7:5', '0 4 5 7:2 4:2 0:2 4:2 2:4'],
  ['Joy to the World', 116, '12 11:.75 9:.25 7:1.5 5:.5 4 2 0:1.5', '7:.5 9:1.5 9:.5 11:1.5 11:.5 12:2'],
  ['Happy Birthday', 116, '-5:.75 -5:.25 -3 -5 0 -1:2', '-5:.75 -5:.25 -3 -5 2 0:2'],
  ['Silent Night', 104, '7:1.5 9:.5 7 4:3 7:1.5 9:.5 7 4:3', '14:2 14 11:3 12:2 12 7:3'],
  ['Row, Row, Row Your Boat', 176, '0:1.5 0:1.5 0 2:.5 4:1.5', '4 2:.5 4 5:.5 7:3'],
  ['Old MacDonald', 152, '0 0 0 -5 -3 -3 -5:2', '4 4 2 2 0:3'],
].map(([name, bpm, ...rows]) => ({ name, beat: 60 / bpm, rows: rows.map(r => r.split(' ').map(x => { const [p, d = 1] = x.split(':'); return { p: +p, d: +d }; })) }));
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const inKey = p => SCALE.includes(((p % 12) + 12) % 12);
const LEVELS = [
  { id: 'rotten', name: 'Rotten', about: 'Tunes you know, and one awful note', how: 'far' },
  { id: 'near', name: 'A bit off', about: 'The wrong note is right next door', how: 'near' },
  { id: 'sly', name: 'Sly worms', about: 'The wrong note still fits the key', how: 'key' },
  { id: 'two', name: 'Two worms', about: 'Two bad apples in every crate', how: 'key', worms: 2 },
  { id: 'fresh', name: 'Fresh fruit', about: 'New tunes. Hear it right once, then find the change', how: 'key', fresh: true },
];
const N = 8;

/* ---------- Sound: a wooden marimba ---------- */
let ctx, out;
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ctx.destination);
  }
  return ctx.state === 'running' ? Promise.resolve() : Promise.race([ctx.resume().catch(() => {}), wait(1000)]);
}
function knock(midi) {
  const t = ctx.currentTime + .01, f = 440 * 2 ** ((midi - 69) / 12);
  for (const [m, a, d] of [[1, .55, .34], [2, .1, .2], [3.98, .16, .07], [9.6, .05, .025]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .003); g.gain.setTargetAtTime(0, t + .004, d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d * 7); o.onended = () => g.disconnect();
  }
}
function crunch() {
  for (let i = 0; i < 3; i++) {
    const t = ctx.currentTime + i * .05, len = .05, b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = 1300; g.gain.value = .3;
    s.connect(f).connect(g).connect(out); s.start(t);
  }
}

/* ---------- Apples ---------- */
const STEM = '<path d="M50 30Q48 16 56 8" fill="none" stroke="#5b3216" stroke-width="5" stroke-linecap="round"/><path d="M55 21Q66 4 86 10Q78 28 55 21Z" fill="#6fae3a"/>';
const BODY = 'M50 28Q60 20 74 24Q94 32 92 58Q88 90 64 94Q56 95 50 91Q44 95 36 94Q12 90 8 58Q6 32 26 24Q40 20 50 28Z';
const APPLES = {
  whole: `<path d="${BODY}" fill="#d9262e"/><path d="M74 24Q94 32 92 58Q88 90 64 94Q56 95 50 91Q84 84 74 24Z" fill="#a3181f"/><path d="M22 40Q17 48 19 60" fill="none" stroke="#ff9a8f" stroke-width="6" stroke-linecap="round"/>${STEM}`,
  bitten: `<path d="M50 28Q60 20 74 24Q86 29 90 40Q74 44 78 56Q66 62 76 74Q72 82 80 84Q74 92 64 94Q56 95 50 91Q44 95 36 94Q12 90 8 58Q6 32 26 24Q40 20 50 28Z" fill="#fff0c4"/><path d="M50 28Q60 20 74 24Q80 27 84 31Q66 36 68 52Q56 62 66 76Q62 86 66 93Q56 95 50 91Q44 95 36 94Q12 90 8 58Q6 32 26 24Q40 20 50 28Z" fill="#d9262e"/><path d="M22 40Q17 48 19 60" fill="none" stroke="#ff9a8f" stroke-width="6" stroke-linecap="round"/>${STEM}`,
  rotten: `<path d="${BODY}" fill="#9a8a2e"/><path d="M74 24Q94 32 92 58Q88 90 64 94Q56 95 50 91Q84 84 74 24Z" fill="#6f6220"/><circle cx="50" cy="60" r="15" fill="#3a1212"/>${STEM}<g class="worm"><path d="M46 66Q50 40 34 34Q18 28 16 12" fill="none" stroke="#ff8fb0" stroke-width="15" stroke-linecap="round"/><path d="M40 46L50 40M28 38L34 27" stroke="#d9668a" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="9" r="5" fill="#fff"/><circle cx="22" cy="9" r="5" fill="#fff"/><circle cx="11" cy="9" r="2.4" fill="#3a1212"/><circle cx="21" cy="9" r="2.4" fill="#3a1212"/><path d="M12 18Q17 22 22 17" fill="none" stroke="#3a1212" stroke-width="2.4" stroke-linecap="round"/></g>`,
};
const apple = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${APPLES[k]}</svg>`;

/* ---------- Crates ---------- */
function newTune() {
  // A walk through the scale that starts on a strong note and comes home.
  const deg = [[0, 2, 4][rnd(3)]], at = d => SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), turns = [[1, 1, 1, 1, 1, 1, 2], [1.5, .5, 1, 1, 1, 1, 2], [1, .5, .5, 1, 1, 1, 1, 2]];
  const rows = [turns[rnd(3)], turns[rnd(3)]], n = rows[0].length + rows[1].length;
  while (deg.length < n - 1) { const s = [1, 1, 1, 2, 2, 3][rnd(6)] * (rnd(2) ? 1 : -1), d = deg.at(-1) + s; if (d >= -2 && d <= 8) deg.push(d); }
  deg[n - 2] = [1, -1][rnd(2)]; deg.push(0);
  let i = 0; return { name: '', beat: .5, rows: rows.map(r => r.map(d => ({ p: at(deg[i++]), d }))) };
}
function spoil(p, how) {
  let list;
  if (how === 'far') list = [-6, -5, -4, 4, 5, 6].filter(d => !inKey(p + d));
  else if (how === 'near') list = [-1, 1].filter(d => !inKey(p + d));
  else list = [-4, -3, -2, 2, 3, 4].filter(d => inKey(p + d));
  if (!list.length) list = [-3, 3, -2, 2].filter(d => !inKey(p + d)); // no black key right next to this note
  return p + list[rnd(list.length)];
}
let best = {};
try { best = JSON.parse(localStorage.getItem('bad-apple')) || {}; } catch {}
let game = null, q = null, turn = 0, busy = false;
const say = t => { $('msg').textContent = t; };
const boxes = () => {
  $('crates').innerHTML = Array.from({ length: N }, (_, i) => { const r = game.log[i];
    return `<svg viewBox="0 0 44 32"><path d="M3 10H41V30H3Z" fill="${r === undefined ? '#8fdadb' : '#d9995a'}"/><path d="M3 10H41V30H3ZM3 20H41" fill="none" stroke="${r === undefined ? '#2f9da1' : '#7a4a1f'}" stroke-width="2.5"/>${r === undefined ? '' : `<g fill="${r ? '#d1232a' : '#9a8a2e'}"><circle cx="12" cy="7" r="6"/><circle cx="22" cy="6" r="6"/><circle cx="32" cy="7" r="6"/></g>`}</svg>`; }).join('');
  $('crates').setAttribute('aria-label', `Crate ${Math.min(N, game.log.length + 1)} of ${N}`);
};
const btn = i => $('crate').querySelector(`[data-i="${i}"]`);
function start(i) {
  game = { i, def: LEVELS[i], log: [], deck: shuffle([...TUNES]) };
  $('menu').hidden = $('out').hidden = $('end').hidden = true; $('game').hidden = $('leave').hidden = $('msg').hidden = $('hear').hidden = $('crate').hidden = false;
  $('where').textContent = game.def.name; scrollTo(0, 0); ask();
}
function ask() {
  const { def, deck, log } = game, tune = def.fresh ? newTune() : deck[log.length], notes = tune.rows.flat();
  const bad = [];
  // Never the first note, and not a very short one: those are over before you can point at them.
  while (bad.length < (def.worms || 1)) { const k = 1 + rnd(notes.length - 1); if (notes[k].d >= .5 && !bad.some(b => Math.abs(b - k) < 3)) bad.push(k); }
  const low = Math.min(...notes.map(n => n.p)), high = Math.max(...notes.map(n => n.p));
  q = { tune, notes, bad, found: [], slips: 0, done: false, key: Math.round(68 - (low + high) / 2) + rnd(5) - 2, wrong: notes.map((n, k) => bad.includes(k) ? spoil(n.p, def.how) : n.p) };
  let k = 0;
  // On a phone a long row becomes two, so that the apples stay big enough for a thumb.
  const rows = tune.rows.flatMap(r => innerWidth < 760 && r.length > 5 ? [r.slice(0, Math.ceil(r.length / 2)), r.slice(Math.ceil(r.length / 2))] : [r]);
  $('crate').innerHTML = rows.map(r => `<ol>${r.map(() => `<button class="apple" data-i="${k}" aria-label="Note ${++k}">${apple('whole')}</button>`).join('')}</ol>`).join('');
  $('hear').textContent = 'Play it again'; busy = false; boxes(); play(def.fresh);
}
async function run(pitches, mine) {
  for (let k = 0; k < q.notes.length; k++) {
    if (mine !== turn) return false;
    knock(q.key + pitches[k]);
    const b = btn(k); b.classList.remove('play'); void b.offsetWidth; b.classList.add('play');
    await wait(q.notes[k].d * q.tune.beat * 1000);
  }
  return mine === turn;
}
const right = () => q.notes.map(n => n.p);
// While looking, worms that were found already play the right note.
const current = () => q.wrong.map((p, k) => q.found.includes(k) ? q.notes[k].p : p);
async function play(first) {
  const mine = ++turn; await audio(); if (mine !== turn) return;
  if (first) {
    busy = true; say('This is how it should sound.');
    if (!await run(right(), mine)) return;
    await wait(700); if (mine !== turn) return;
    busy = false;
  }
  if (!q.slips && !q.found.length) say(q.bad.length > 1 ? `${q.tune.name}. Tap the two bad apples.` : q.tune.name ? `${q.tune.name}. Tap the bad apple.` : 'And now with a worm. Tap the apple that changed.');
  await run(current(), mine);
}
async function tap(i) {
  if (busy) return;
  await audio();
  const b = btn(i);
  if (q.done || q.found.includes(i) || b.classList.contains('fine')) return knock(q.key + (q.done ? q.notes[i].p : current()[i]));
  const mine = ++turn;
  if (!q.bad.includes(i)) {
    q.slips++; b.classList.add('fine'); b.innerHTML = apple('bitten'); b.setAttribute('aria-label', `Note ${i + 1}, a good apple`);
    crunch(); say('Crunch. That one was fine. Listen again.');
    await wait(1100); return mine === turn && play();
  }
  q.found.push(i); b.classList.add('bad'); b.innerHTML = apple('rotten'); b.setAttribute('aria-label', `Note ${i + 1}, a bad apple`);
  knock(q.key + q.wrong[i]);
  if (q.found.length < q.bad.length) { say('Got a worm. One more is hiding.'); await wait(1200); return mine === turn && play(); }
  q.done = true; game.log.push(q.slips ? 0 : 1); boxes();
  $('hear').textContent = game.log.length < N ? 'Next crate' : 'See the harvest';
  say(q.slips ? 'There it is. This is how it goes.' : 'Straight to the worm. This is how it goes.');
  await wait(1000); if (mine === turn) await run(right(), mine);
}
const star = '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/>';
const stars = n => `<div class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'got' : ''}">${star}</svg>`).join('')}</div>`;
function finish() {
  turn++;
  const { i, def, log } = game, good = log.reduce((a, b) => a + b, 0), s = good === N ? 3 : good >= 6 ? 2 : good >= 4 ? 1 : 0, next = s && LEVELS[i + 1];
  if (!(best[def.id] >= s)) { best[def.id] = s; try { localStorage.setItem('bad-apple', JSON.stringify(best)); } catch {} }
  $('msg').hidden = $('hear').hidden = $('crate').hidden = true; $('end').hidden = false;
  $('end').innerHTML = `<b tabindex="-1">${['Wormy harvest', 'Fair harvest', 'Good harvest', 'Perfect harvest'][s]}</b>${stars(s)}<p>${good} of ${N} crates without biting a good apple.</p>`
    + `<div>${next ? `<button class="go" data-do="next">Next orchard: ${next.name}</button>` : ''}<button data-do="again" class="${next ? '' : 'go'}">Pick again</button></div>`;
  $('end').onclick = e => { const a = e.target.closest('button')?.dataset.do; if (a) start(a === 'next' ? i + 1 : i); };
  $('end').querySelector('b').focus({ preventScroll: true }); scrollTo(0, 0);
}
function menu() {
  turn++; game = null;
  $('menu').hidden = $('out').hidden = false; $('game').hidden = $('leave').hidden = true; $('where').textContent = '';
  const next = Math.max(0, LEVELS.findIndex(l => !best[l.id]));
  $('levels').innerHTML = LEVELS.map((l, i) => `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span>${stars(best[l.id] || 0)}</button></li>`).join('');
  scrollTo(0, 0);
}
$('crate').onclick = e => { const b = e.target.closest('.apple'); if (b) tap(+b.dataset.i); };
$('hear').onclick = () => { if (!q.done) { if (!busy) play(); } else game.log.length < N ? ask() : finish(); };
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); };
$('leave').onclick = menu;
const put = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${APPLES[k]}</g>`;
$('poster').innerHTML = `<circle cx="200" cy="150" r="140" fill="#ffd84a"/><path d="M0 178Q90 130 200 160T400 146V230H0Z" fill="#5d9c3c"/>`
  + put('whole', 36, 62, .95) + put('whole', 268, 58, .98) + put('whole', 94, 34, .92) + put('whole', 206, 30, .94) + put('rotten', 138, 48, 1.3)
  + `<path d="M22 146H378V230H22Z" fill="#d9995a"/><path d="M22 146H378V152H22ZM22 188H378V194H22Z" fill="#e9b57a"/><path d="M22 182H378V188H22Z" fill="#8a5527"/><path d="M22 146H46V230H22ZM354 146H378V230H354Z" fill="#b87539"/><g fill="#7a4a1f"><circle cx="34" cy="164" r="3.5"/><circle cx="34" cy="210" r="3.5"/><circle cx="366" cy="164" r="3.5"/><circle cx="366" cy="210" r="3.5"/></g>`;
menu();
}
