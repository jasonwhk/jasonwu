'use strict';
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Six birds on a pentatonic scale, so every random song sounds like a tune.
   x is across the stage, wire 0 is the lowest; bigger birds sing lower. */
const BIRDS = [
  { name: 'Low red bird',      midi: 72, wire: 0, x: .24, size: 1.12, body: '#e4483f', shade: '#b52c34', belly: '#ffd9b0', tuft: 0 },
  { name: 'Orange bird',       midi: 74, wire: 0, x: .74, size: 1.04, body: '#f58a2c', shade: '#c9621a', belly: '#fff0c4', tuft: 1 },
  { name: 'Yellow bird',       midi: 76, wire: 1, x: .26, size: .96, body: '#ffd23e', shade: '#dc9f1c', belly: '#fff8dc', tuft: 2 },
  { name: 'White bird',        midi: 79, wire: 1, x: .76, size: .9, body: '#fbf6ea', shade: '#cfc4b4', belly: '#ffffff', tuft: 0 },
  { name: 'Blue bird',         midi: 81, wire: 2, x: .26, size: .84, body: '#3a6fd8', shade: '#264da3', belly: '#d9ecff', tuft: 1 },
  { name: 'High pink bird',    midi: 84, wire: 2, x: .74, size: .78, body: '#f279ad', shade: '#c64c84', belly: '#ffe6ee', tuft: 2 },
];
const TUFTS = ['', '<path d="M56 24 C50 10 60 4 62 4 C60 12 68 14 70 27Z"/>', '<path d="M52 24 L48 9 L58 18 L61 5 L67 19 L76 13 L72 28Z"/>'];
function birdSvg(b) {
  return `<svg viewBox="0 0 100 100"><circle class="halo" cx="50" cy="54" r="52" fill="#fffbe0"/>
  <g class="body"><g stroke="#4a3a35" stroke-width="3.5" stroke-linecap="round"><path d="M46 84V98M58 84V98"/></g>
  <path d="M30 62 L1 80 L9 90 L38 80Z" fill="${b.shade}"/><g fill="${b.shade}">${TUFTS[b.tuft]}</g>
  <path d="M20 62C18 36 36 20 56 22C78 24 86 44 82 62C78 82 62 88 48 88C32 88 21 78 20 62Z" fill="${b.body}"/>
  <path d="M46 87C64 90 78 80 82 62C82 56 82 54 81 51C70 50 52 62 46 87Z" fill="${b.belly}"/>
  <path d="M24 54C36 44 56 52 58 66C50 80 30 78 24 54Z" fill="${b.shade}"/>
  <path class="lo" d="M78 47 L95 51 L76 57Z" fill="#c9721a"/><path class="up" d="M79 38 L100 47 L78 51Z" fill="#f7a62b"/>
  <circle cx="66" cy="39" r="7.5" fill="#fff"/><circle cx="68" cy="39.5" r="4.6" fill="#1b1a24"/><circle cx="69.6" cy="37.6" r="1.6" fill="#fff"/></g></svg>`;
}

/* ---------- Sound: a whistle that slides up into the note ---------- */
let ctx, out;
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function chirp(i, len = .34) {
  audio();
  const f = 440 * 2 ** ((BIRDS[i].midi - 69) / 12), t = ctx.currentTime + .005;
  for (const [mult, level] of [[1, .6], [2, .12], [3, .03]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f * mult * .88, t);
    o.frequency.exponentialRampToValueAtTime(f * mult, t + .035);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .02);
    g.gain.setTargetAtTime(0, t + len * .55, len * .22);
    o.connect(g).connect(out); o.start(t); o.stop(t + len * 2);
  }
}
function squawk() {
  audio();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(110, t + .35);
  g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .4);
  o.connect(g).connect(out); o.start(t); o.stop(t + .42);
}

/* ---------- Stage ---------- */
const els = BIRDS.map((b, i) => {
  const e = document.createElement('button');
  e.className = 'bird'; e.setAttribute('aria-label', `${b.name}, key ${i + 1}`); e.innerHTML = birdSvg(b);
  $('birds').append(e); return e;
});
let flock = 6;
function layout() {
  const W = $('stage').clientWidth, H = $('stage').clientHeight;
  const base = Math.min(W * .34, H * .29, 190), span = Math.min(W, H * 1.7);
  const wireY = w => H * (.88 - w * .3), sag = Math.min(16, H * .03);
  const y = (w, x) => wireY(w) + sag * 4 * x * (1 - x);
  let s = `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset="1" stop-color="var(--glow)"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/><circle cx="${W * .5}" cy="${H * .62}" r="${Math.min(W, H) * .2}" fill="var(--sun)"/>
    <path d="M0 ${H * .72} Q${W * .2} ${H * .58} ${W * .45} ${H * .72} T${W} ${H * .64} V${H} H0Z" fill="var(--far)"/>
    <path d="M0 ${H * .88} Q${W * .3} ${H * .74} ${W * .62} ${H * .88} T${W} ${H * .82} V${H} H0Z" fill="var(--near)"/>
    <path d="M0 ${H * .97} Q${W * .5} ${H * .92} ${W} ${H * .97} V${H} H0Z" fill="var(--ground)"/>`;
  const pole = Math.max(9, base * .08);
  for (const x of [pole * .9, W - pole * .9]) {
    s += `<rect x="${x - pole / 2}" y="${wireY(2) - base * .3}" width="${pole}" height="${H}" fill="#5b3f36"/><rect x="${x}" y="${wireY(2) - base * .3}" width="${pole / 2}" height="${H}" fill="#432c28"/>`;
    for (const w of [0, 1, 2]) s += `<rect x="${x - pole * 1.5}" y="${wireY(w) - 1}" width="${pole * 3}" height="${pole * .7}" fill="#432c28"/><circle cx="${x}" cy="${wireY(w) - 3}" r="${pole * .4}" fill="#e9f4f2"/>`;
  }
  for (const w of [0, 1, 2]) s += `<path d="M0 ${wireY(w)} Q${W / 2} ${wireY(w) + sag * 2} ${W} ${wireY(w)}" fill="none" stroke="#2b2430" stroke-width="3"/>`;
  $('scene').innerHTML = s;
  BIRDS.forEach((b, i) => {
    const d = base * b.size, x = .5 + (b.x - .5) * span / W, e = els[i];
    e.hidden = i >= flock;
    e.style.cssText = `width:${d}px;height:${d}px;left:${x * W - d / 2}px;top:${y(b.wire, x) - d * .97}px`;
  });
}
function sing(i, show = true, len) {
  chirp(i, len);
  if (!show) return;
  const e = els[i]; e.classList.add('sing');
  clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('sing'), Math.max(180, (len || .34) * 800));
  if (calm.matches) return;
  const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  n.setAttribute('viewBox', '0 0 26 34'); n.setAttribute('class', 'note');
  n.innerHTML = '<ellipse cx="9" cy="27" rx="8" ry="6" transform="rotate(-20 9 27)"/><path d="M14 27V3L25 9V14L17 10V27Z"/>';
  n.style.left = e.offsetLeft + e.offsetWidth * .85 + 'px'; n.style.top = e.offsetTop - 4 + 'px';
  $('stage').append(n); setTimeout(() => n.remove(), 900);
}

/* ---------- Game ---------- */
const MODES = {
  watch: { label: 'Watch and listen', sub: 'Birds move' },
  ear: { label: 'By ear', sub: 'Birds sit still' },
  duo: { label: 'Two players', sub: 'Take turns' },
};
let best = { watch: 0, ear: 0 };
try { best = { ...best, ...JSON.parse(localStorage.getItem('birds-on-a-wire')) }; } catch {}
let mode = null, state = 'idle', song = [], step = 0, tries = 0, replays = 0, player = 0, run = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const beat = () => Math.max(300, 560 - song.length * 14);

function say(t) { $('msg').textContent = t; }
function hud() {
  $('score').textContent = mode === 'duo' ? `Song: ${song.length} ${song.length === 1 ? 'note' : 'notes'}`
    : mode ? `Song: ${song.length}   Tries left: ${tries}   Best: ${best[mode]}`
    : best.watch || best.ear ? `Best: ${best.watch} watching, ${best.ear} by ear` : 'The birds sing. You sing it back.';
}
function menu() {
  $('menu').innerHTML = mode
    ? `<button data-a="again" ${state === 'turn' && step === 0 && replays > 0 && song.length ? '' : 'disabled'}>Hear it again</button><button data-a="quit">Stop</button>`
    : Object.entries(MODES).map(([k, m]) => `<button data-a="${k}">${m.label}<small>${m.sub}</small></button>`).join('')
      + (song.length ? '<button data-a="mine">Play the song<small>The one you just had</small></button>' : '');
}
function draw() { hud(); menu(); }
function setFlock(n) {
  if (n === flock) return false;
  const grew = n > flock; flock = n; layout();
  if (grew && mode) { const e = els[n - 1]; e.classList.add('new'); setTimeout(() => e.classList.remove('new'), 700); }
  return grew;
}
function nextNote() { // mostly small steps, never three of the same in a row
  const last = song.at(-1)?.i, prev = song.at(-2)?.i;
  let i;
  do {
    i = last === undefined || Math.random() < .35 ? Math.floor(Math.random() * flock) : last + [-2, -1, 1, 2][Math.floor(Math.random() * 4)];
  } while (i < 0 || i >= flock || (i === last && i === prev));
  return { i, d: song.length % 4 === 2 ? .5 : song.length % 4 === 3 ? 1.5 : 1 };
}
async function perform(show, id) {
  for (const [k, n] of song.entries()) {
    if (id !== run) return false;
    sing(n.i, show || (mode === 'ear' && k === 0), Math.min(.42, beat() * n.d / 1000));
    await wait(beat() * n.d);
  }
  return id === run;
}
async function start(m) {
  audio(); const id = ++run;
  mode = m; song = []; tries = 3; player = 0; state = 'busy';
  setFlock(m === 'duo' ? 6 : 4);
  if (m === 'duo') {
    state = 'turn'; step = 0; replays = 0;
    say('Player 1: tap any bird to start the song.'); draw(); return;
  }
  say('Listen…'); draw(); await wait(700); if (id === run) round(id);
}
async function round(id) {
  state = 'busy'; step = 0; replays = 1;
  const arrived = setFlock(song.length >= 9 ? 6 : song.length >= 5 ? 5 : 4);
  song.push(nextNote());
  say(arrived ? 'A new bird has landed. Listen…' : 'Listen…'); draw();
  if (arrived) { await wait(700); if (id !== run) return; sing(flock - 1); await wait(900); if (id !== run) return; }
  if (await perform(mode === 'watch', id)) myTurn();
}
function myTurn() {
  state = 'turn'; step = 0;
  say(mode === 'ear' && song.length > 1 ? 'Your turn. The first bird moved, find the rest by ear.' : 'Your turn.'); draw();
}
async function replay(id) {
  state = 'busy'; step = 0; say('Listen…'); draw(); await wait(300);
  if (id === run && await perform(mode === 'watch', id)) myTurn();
}
function tap(i) {
  if (state === 'busy') return;
  if (state === 'idle') { sing(i); return; }
  const id = run;
  if (mode === 'duo' && step === song.length) { // add one note, pass the phone
    sing(i); song.push({ i, d: 1 }); step = 0; player = 1 - player; draw();
    say(`Player ${player + 1}: repeat the song, then add a note.`); return;
  }
  if (song[step].i === i) {
    sing(i); step++;
    if (step < song.length) { if (step === 1) menu(); if (mode !== 'duo') say(`${step} of ${song.length}`); return; }
    if (mode === 'duo') { say(`Right! Player ${player + 1}: now add a new note.`); menu(); return; }
    state = 'busy';
    const record = song.length > best[mode];
    if (record) { best[mode] = song.length; try { localStorage.setItem('birds-on-a-wire', JSON.stringify(best)); } catch {} }
    say(record && song.length > 3 ? 'Right! That is your longest song yet.' : 'Right!'); draw();
    setTimeout(() => id === run && round(id), 1000); return;
  }
  miss(i, id);
}
async function miss(i, id) {
  state = 'busy'; squawk(); tries--;
  const e = els[i], right = els[song[step].i];
  e.classList.add('oops'); setTimeout(() => e.classList.remove('oops'), 600);
  if (mode === 'duo') return over(`Player ${2 - player} wins with a song of ${song.length} ${song.length === 1 ? 'note' : 'notes'}!`);
  if (tries <= 0) return over(song.length > 1 ? `You sang ${song.length - 1} ${song.length === 2 ? 'note' : 'notes'}. Play again?` : 'Not this time. Play again?');
  say(`Not that one. ${tries} ${tries === 1 ? 'try' : 'tries'} left.`); draw();
  await wait(700); if (id !== run) return;
  right.classList.add('sing'); chirp(song[step].i); await wait(500); right.classList.remove('sing');
  await wait(400); if (id === run) replay(id);
}
function over(text) { run++; mode = null; state = 'idle'; step = 0; setFlock(6); say(text); draw(); }

$('menu').onclick = async e => {
  const a = e.target.closest('button')?.dataset.a;
  if (!a) return;
  if (a === 'quit') { song = []; over('Tap a bird to hear it, or choose a game.'); }
  else if (a === 'again') { replays--; replay(run); }
  else if (a === 'mine') {
    audio(); const id = ++run; state = 'busy'; await perform(true, id); if (id === run) state = 'idle';
  } else start(a);
};
els.forEach((e, i) => {
  e.addEventListener('pointerdown', ev => { if (ev.button <= 0) tap(i); });
  e.addEventListener('click', ev => { if (ev.detail === 0) tap(i); }); // keyboard and screen readers
  e.addEventListener('contextmenu', ev => ev.preventDefault());
});
addEventListener('keydown', e => { const i = +e.key - 1; if (!e.repeat && i >= 0 && i < flock) tap(i); });
for (const ev of ['pointerup', 'click']) addEventListener(ev, () => ctx && audio());
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'busy' && mode) { song.pop(); over('Paused while you were away. Choose a game.'); } });
if (self !== top) $('back').hidden = true;
const ro = new ResizeObserver(layout); ro.observe($('stage'));
layout(); say('Tap a bird to hear it, or choose a game.'); draw();
}
