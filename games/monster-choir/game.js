'use strict';
{
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));

const CHOIRS = { 3: [0, 4, 7], 5: [0, 2, 4, 7, 9], 8: [0, 2, 4, 5, 7, 9, 11, 12] };
const LEVELS = [
  { id: 'trio', name: 'Trio', about: 'Three monsters', n: 3 },
  { id: 'trio-dark', name: 'Trio in the dark', about: 'The lights go out while they sing', n: 3, dark: true },
  { id: 'five', name: 'Quintet', about: 'Five monsters', n: 5 },
  { id: 'back', name: 'Back to front', about: 'Sing it back from the last note to the first', n: 5, back: true },
  { id: 'five-dark', name: 'Quintet in the dark', about: 'Five monsters, and only your ears', n: 5, dark: true },
  { id: 'eight', name: 'Full choir', about: 'A whole scale of monsters', n: 8 },
  { id: 'new', name: 'Never the same', about: 'A brand new song every round', n: 5, fresh: true, dark: true },
  { id: 'eight-dark', name: 'Midnight mass', about: 'The full choir in the dark', n: 8, dark: true },
];
const GOALS = [4, 6, 8], LAST = 12;

/* ---------- Voices: a buzz shaped by three vowel resonances ---------- */
const VOWELS = [[430, 820, 2500], [500, 900, 2500], [600, 1000, 2600], [750, 1150, 2700], [800, 1250, 2800], [650, 1700, 2700], [530, 1850, 2700], [420, 2050, 2900]];
let ctx, out, noise;
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx.state === 'running' ? Promise.resolve() : Promise.race([ctx.resume().catch(() => {}), wait(1000)]);
}
function sing(midi, vowel, len) {
  const t = ctx.currentTime + .015, f = 440 * 2 ** ((midi - 69) / 12), g = ctx.createGain(), o = ctx.createOscillator(), body = ctx.createOscillator();
  const vib = ctx.createOscillator(), deep = ctx.createGain();
  o.type = 'sawtooth'; body.type = 'triangle'; o.frequency.value = body.frequency.value = f;
  vib.frequency.value = 5.4; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(14, t + .35);
  vib.connect(deep); deep.connect(o.detune); deep.connect(body.detune);
  VOWELS[vowel].forEach((hz, i) => {
    const b = ctx.createBiquadFilter(), a = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = [5, 8, 10][i]; a.gain.value = [1.1, .7, .3][i];
    o.connect(b).connect(a).connect(g);
  });
  const low = ctx.createGain(); low.gain.value = .5; body.connect(low).connect(g);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .045); g.gain.setValueAtTime(.55, t + len); g.gain.setTargetAtTime(0, t + len, .05);
  g.connect(out);
  for (const x of [o, body, vib]) { x.start(t); x.stop(t + len + .4); }
  o.onended = () => g.disconnect();
}
function hiss(at, len, hz, level) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = .9; g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
  s.connect(b).connect(g).connect(out); s.start(at, Math.random() * .4, len);
}
const clap = many => { for (let i = 0; i < many; i++) hiss(ctx.currentTime + Math.random() * many / 45, .05, 900 + Math.random() * 1200, .22); };
const splat = () => { hiss(ctx.currentTime, .22, 320, 1); hiss(ctx.currentTime + .03, .12, 900, .4); };

/* ---------- Monsters, drawn 100 wide with their feet at 0 ---------- */
const INK = '#2a0a14';
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y + r * .12}" r="${r * .48}" fill="${INK}"/><circle cx="${x + r * .18}" cy="${y - r * .12}" r="${r * .16}" fill="#fff"/>`;
const mouth = (x, y, w, teeth) => `<g class="mouth"><path class="shut" d="M${x - w} ${y}Q${x} ${y + w * .6} ${x + w} ${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><g class="open"><ellipse cx="${x}" cy="${y + 5}" rx="${w * .8}" ry="${w * .95}" fill="${INK}"/><ellipse cx="${x}" cy="${y + 5 + w * .55}" rx="${w * .48}" ry="${w * .32}" fill="#ff6f7d"/>${teeth ? `<path d="M${x - w * .5} ${y + 5 - w * .74}l${w * .2} ${w * .4}l${w * .2} ${-w * .5}ZM${x + w * .5} ${y + 5 - w * .74}l${-w * .2} ${w * .4}l${-w * .2} ${-w * .5}Z" fill="#fff"/>` : ''}</g></g>`;
const shade = d => `<path class="deco" d="${d}" fill="${INK}" opacity=".13"/>`;
const MONSTERS = [
  { c: '#5b6ee8', h: 128, art: c => `<path class="deco" d="M20 -112Q2 -128 8 -146Q26 -140 34 -122ZM80 -112Q98 -128 92 -146Q74 -140 66 -122Z" fill="#fff1c9"/><path class="body" d="M2 0V-72Q4 -128 50 -128T98 -72V0Z" fill="${c}"/>${shade('M70 -122Q98 -108 98 -72V0H74Q92 -60 70 -122Z')}${eye(31, -86, 14)}${eye(69, -86, 14)}${mouth(50, -52, 22, true)}` },
  { c: '#f58a2c', h: 116, art: c => `<path class="body" d="M4 0Q-4 -60 12 -92L20 -84L28 -108L38 -98L50 -118L62 -98L72 -108L80 -84L88 -92Q104 -60 96 0Z" fill="${c}"/>${shade('M80 -84L88 -92Q104 -60 96 0H76Q94 -44 80 -84Z')}${eye(50, -70, 21)}${mouth(50, -32, 18)}` },
  { c: '#39b58f', h: 112, art: c => `<path class="deco" d="M34 -100L28 -126M66 -100L72 -126" stroke="${c}" stroke-width="6"/><circle class="deco" cx="28" cy="-128" r="8" fill="#ffd23e"/><circle class="deco" cx="72" cy="-128" r="8" fill="#ffd23e"/><path class="body" d="M4 0Q10 -36 6 -62Q8 -108 50 -108T94 -62Q90 -36 96 0Z" fill="${c}"/>${shade('M68 -104Q94 -92 94 -62Q90 -36 96 0H74Q86 -50 68 -104Z')}${eye(26, -70, 11)}${eye(50, -78, 12)}${eye(74, -70, 11)}${mouth(50, -42, 20, true)}` },
  { c: '#ffd23e', h: 104, art: c => `<path class="deco" d="M10 -76Q-14 -98 -2 -112Q16 -110 28 -92ZM90 -76Q114 -98 102 -112Q84 -110 72 -92Z" fill="#e8a51f"/><path class="body" d="M6 0V-52Q6 -102 50 -102T94 -52V0Q83 -10 72 0Q61 -10 50 0Q39 -10 28 0Q17 -10 6 0Z" fill="${c}"/>${shade('M68 -98Q94 -88 94 -52V0Q86 -9 76 -5Q88 -50 68 -98Z')}${eye(34, -66, 13)}${eye(66, -66, 13)}${mouth(50, -38, 17)}` },
  { c: '#b98cf5', h: 100, art: c => `<path class="deco" d="M50 -92Q40 -120 56 -128Q52 -112 62 -94Z" fill="#fff1c9"/><path class="body" d="M10 0Q0 -96 50 -98Q100 -96 90 0Z" fill="${c}"/>${shade('M66 -95Q98 -80 90 0H72Q88 -52 66 -95Z')}${eye(50, -66, 18)}${mouth(50, -30, 17, true)}` },
  { c: '#ff8fb8', h: 92, art: c => `<path class="body" d="M8 0Q0 -30 10 -44Q4 -66 22 -74Q28 -94 50 -92Q72 -94 78 -74Q96 -66 90 -44Q100 -30 92 0Z" fill="${c}"/>${shade('M78 -74Q96 -66 90 -44Q100 -30 92 0H74Q86 -36 78 -74Z')}${eye(36, -58, 12)}${eye(64, -58, 12)}${mouth(50, -34, 16)}` },
  { c: '#58c4ef', h: 86, art: c => `<path class="deco" d="M24 -72L18 -100L44 -82ZM76 -72L82 -100L56 -82Z" fill="#2f97c4"/><path class="body" d="M12 0V-44Q14 -86 50 -86T88 -44V0Z" fill="${c}"/>${shade('M66 -83Q88 -72 88 -44V0H70Q82 -40 66 -83Z')}${eye(38, -56, 11)}${eye(62, -56, 11)}${mouth(50, -34, 14, true)}` },
  { c: '#c8e04a', h: 78, art: c => `<path class="deco" d="M50 -74V-98" stroke="#8ea627" stroke-width="6"/><circle class="deco" cx="50" cy="-100" r="9" fill="#ff8fb8"/><path class="body" d="M14 0Q6 -76 50 -78Q94 -76 86 0Z" fill="${c}"/>${shade('M64 -75Q92 -62 86 0H70Q82 -40 64 -75Z')}${eye(50, -50, 16)}${mouth(50, -22, 14)}` },
];
// Lowest and biggest at the back left, highest and smallest at the front right.
const SEATS = {
  3: [[10, 420, 1.28, 0], [144, 420, 1.2, 2], [272, 420, 1.12, 5]],
  5: [[44, 250, 1.4, 0], [214, 250, 1.4, 1], [8, 425, 1.26, 3], [142, 425, 1.2, 4], [272, 425, 1.16, 6]],
  8: [[4, 245, .98, 0], [102, 245, .98, 1], [200, 245, .98, 2], [298, 245, .96, 3], [4, 425, 1, 4], [104, 425, 1, 5], [204, 425, .98, 6], [302, 425, .94, 7]],
};
const curtain = (w, h) => `<rect width="${w}" height="${h}" fill="#8f1428"/>` + Array.from({ length: 10 }, (_, i) => `<path d="M${i * w / 10} 0H${(i + .55) * w / 10}Q${(i + .75) * w / 10} ${h / 2} ${(i + .5) * w / 10} ${h}H${i * w / 10}Z" fill="#a81b30"/>`).join('');
const top = w => `<path d="M0 0H${w}V26${Array.from({ length: 5 }, (_, i) => `Q${w - (i + .5) * w / 5} 66 ${w - (i + 1) * w / 5} 26`).join('')}Z" fill="#d8364a"/><path d="M${w} 26${Array.from({ length: 5 }, (_, i) => `Q${w - (i + .5) * w / 5} 66 ${w - (i + 1) * w / 5} 26`).join('')}" fill="none" stroke="#ffd23e" stroke-width="5"/>`;
const monster = (k, x, y, s) => `<g class="in"><g transform="translate(${x} ${y}) scale(${s})">${MONSTERS[k].art(MONSTERS[k].c)}</g></g>`;
const splash = (x, y) => `<g class="splat" transform="translate(${x} ${y})" pointer-events="none"><path d="M-30 -6Q-40 -26 -18 -24Q-10 -42 6 -28Q28 -36 26 -14Q42 -2 24 8Q24 28 6 20Q-8 36 -18 16Q-38 14 -30 -6Z" fill="#e8321f"/><path d="M-12 -8Q-4 -18 6 -10M-4 6Q6 10 12 0" stroke="#ff9a7a" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;

/* ---------- The show ---------- */
let best = {};
try { best = JSON.parse(localStorage.getItem('monster-choir')) || {}; } catch {}
let game = null, turn = 0, open = false;
const say = t => { $('msg').textContent = t; };
const seat = i => $('scene').querySelector(`[data-i="${i}"]`);
function drawScene() {
  const { def } = game;
  $('scene').innerHTML = curtain(400, 460) + top(400) + (def.n > 3 ? '<path d="M0 238H400V300H0Z" fill="#7a4a2c"/><path d="M0 238H400V248H0Z" fill="#b87645"/>' : '')
    + '<path d="M0 412H400V460H0Z" fill="#7a4a2c"/><path d="M0 412H400V423H0Z" fill="#b87645"/><rect id="dark" width="400" height="460" fill="#12040a"/>'
    + SEATS[def.n].map(([x, y, s, k], i) => `<g class="m" data-i="${i}" role="button" tabindex="0" aria-label="Monster ${i + 1}">${monster(k, x, y, s)}<rect x="${x - 2}" y="${y - (def.n === 3 ? 260 : 165)}" width="${100 * s + 4}" height="${(def.n === 3 ? 270 : 175)}" fill="transparent"/></g>`).join('');
}
function drawRow() {
  const { song, got, slips } = game;
  $('beads').innerHTML = song.map((_, i) => `<i class="${i < got ? 'on' : ''}"></i>`).join('');
  $('beads').setAttribute('aria-label', `${got} of ${song.length} notes`);
  $('tomatoes').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 28 28" opacity="${i < 3 - slips ? 1 : .22}"><circle cx="14" cy="16" r="10.5" fill="#ff6a4d"/><path d="M14 9L7 6L12 6L14 1L16 6L21 6Z" fill="#8fd06a"/></svg>`).join('');
  $('tomatoes').setAttribute('aria-label', `${3 - slips} tomatoes left`);
}
const quiet = () => $('scene').querySelectorAll('.sing').forEach(e => e.classList.remove('sing'));
const clocks = {};
function voice(i, len) {
  const { def, root } = game, el = seat(i);
  sing(root + CHOIRS[def.n][i], SEATS[def.n][i][3], len);
  el.classList.remove('sing'); void el.getBoundingClientRect(); el.classList.add('sing');
  clearTimeout(clocks[i]); clocks[i] = setTimeout(() => el.classList.remove('sing'), len * 1000);
}
// The next note stays near the last one, so that it sounds like a tune.
function nextNote(song, n) {
  if (!song.length) return n === 3 ? rnd(3) : [0, 2, 4][rnd(3)] % n;
  const last = song.at(-1), stuck = song.at(-2) === last;
  for (;;) {
    const d = [0, 1, 1, 1, 2, 2, 3][rnd(7)] * (rnd(2) ? 1 : -1), to = last + d;
    if (to >= 0 && to < n && !(stuck && !d)) return to;
  }
}
function grow() {
  const { def } = game, len = game.song.length + 1;
  if (def.fresh) { game.song = []; while (game.song.length < len) game.song.push(nextNote(game.song, def.n)); }
  else game.song.push(nextNote(game.song, def.n));
}
async function perform(lead) {
  const mine = ++turn, { def, song } = game; open = false; game.got = 0; drawRow();
  $('scene').querySelectorAll('.splat').forEach(e => e.remove());
  await audio(); if (mine !== turn) return;
  if (lead) { await wait(lead); if (mine !== turn) return; }
  $('scene').classList.toggle('night', !!def.dark);
  say(def.dark ? 'Lights out. Listen.' : 'Listen.');
  await wait(550);
  const beat = Math.max(360, 600 - song.length * 20);
  for (const i of song) { if (mine !== turn) return; voice(i, beat / 1000 * .8); await wait(beat); }
  if (mine !== turn) return;
  await wait(120); $('scene').classList.remove('night'); quiet(); open = true;
  say(def.back ? 'Your turn. Start with the last note.' : 'Your turn.');
}
async function tap(i) {
  if (!open) return;
  const { def, song } = game, mine = turn;
  await audio(); if (mine !== turn || !open) return;
  voice(i, .42);
  if (i !== (def.back ? song.at(-1 - game.got) : song[game.got])) {
    open = false; game.slips++; splat(); drawRow();
    const [x, y, s, k] = SEATS[def.n][i];
    seat(i).insertAdjacentHTML('beforeend', splash(x + 50 * s, y - MONSTERS[k].h * s * .55));
    say(game.slips < 3 ? 'Splat. Not that one. Listen again.' : 'Splat. That was the last tomato.');
    await wait(1300); if (mine !== turn) return;
    return game.slips < 3 ? perform() : finish();
  }
  game.got++; drawRow();
  if (game.got < song.length) return;
  open = false; game.done = song.length; clap(6 + song.length * 4);
  say(song.length === 1 ? 'Yes. Now it grows.' : `${song.length} notes, all yours.`);
  await wait(420); if (mine !== turn) return;
  $('scene').querySelectorAll('.m').forEach(e => e.classList.add('joy'));
  await wait(1100); if (mine !== turn) return;
  $('scene').querySelectorAll('.joy').forEach(e => e.classList.remove('joy'));
  if (song.length >= LAST) return finish();
  grow(); perform(100);
}
function start(i) {
  game = { i, def: LEVELS[i], song: [], got: 0, slips: 0, done: 0, root: (LEVELS[i].n === 8 ? 53 : 55) + rnd(5) };
  $('menu').hidden = $('out').hidden = $('end').hidden = true; $('game').hidden = $('leave').hidden = $('msg').hidden = $('row').hidden = false;
  $('where').textContent = game.def.name; $('scene').classList.remove('night'); scrollTo(0, 0);
  drawScene(); grow(); grow(); perform(200);
}
const starsFor = n => GOALS.filter(g => n >= g).length;
const star = '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/>';
const stars = n => `<div class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'got' : ''}">${star}</svg>`).join('')}</div>`;
function finish() {
  const { i, def, done } = game, s = starsFor(done), before = best[def.id] || 0, next = s && LEVELS[i + 1];
  if (done > before) { best[def.id] = done; try { localStorage.setItem('monster-choir', JSON.stringify(best)); } catch {} }
  turn++; open = false; if (s) clap(60);
  $('msg').hidden = $('row').hidden = true; $('end').hidden = false;
  $('end').innerHTML = `<b tabindex="-1">${done >= LAST ? 'Standing ovation' : s ? 'Take a bow' : 'Tough crowd'}</b>${stars(s)}<p>${done ? `You sang ${done} notes in a row.` : 'The song got away this time.'} ${before && done > before ? `Your best was ${before}.` : before > done ? `Your best is ${before}.` : ''}${s < 3 ? ` The next star is at ${GOALS[s]}.` : ''}</p>`
    + `<div>${next ? `<button class="go" data-do="next">Next show: ${next.name}</button>` : ''}<button data-do="again" class="${next ? '' : 'go'}">Sing again</button></div>`;
  $('end').onclick = e => { const a = e.target.closest('button')?.dataset.do; if (a) start(a === 'next' ? i + 1 : i); };
  $('end').querySelector('b').focus({ preventScroll: true }); scrollTo(0, 0);
}
function menu() {
  turn++; open = false; game = null;
  $('menu').hidden = $('out').hidden = false; $('game').hidden = $('leave').hidden = true; $('where').textContent = '';
  const next = Math.max(0, LEVELS.findIndex(l => !starsFor(best[l.id] || 0)));
  $('levels').innerHTML = LEVELS.map((l, i) => `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span>${stars(starsFor(best[l.id] || 0))}</button></li>`).join('');
  scrollTo(0, 0);
}
const hit = e => { const m = e.target.closest('.m'); if (m) tap(+m.dataset.i); };
$('scene').addEventListener('pointerdown', e => { if (e.isPrimary && !e.button) hit(e); });
$('scene').addEventListener('click', e => { if (!e.detail) hit(e); }); // screen readers click without a pointer
$('scene').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e); } });
addEventListener('keydown', e => { if (game && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && e.key >= '1' && e.key <= String(game.def.n)) tap(+e.key - 1); });
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); };
$('leave').onclick = menu;
$('poster').innerHTML = curtain(400, 210) + top(400) + '<path d="M0 190H400V210H0Z" fill="#7a4a2c"/><path d="M0 190H400V196H0Z" fill="#b87645"/>'
  + [[0, 6, .98], [3, 106, .98], [4, 204, 1], [2, 302, .94]].map(([k, x, s], i) => `<g class="m ${i !== 1 ? 'sing' : ''}">${monster(k, x, 196, s)}</g>`).join('');
menu();
}
