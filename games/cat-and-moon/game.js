'use strict';
{
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ratio: how far the moon's note lies from the true string. far: how badly the string starts out, in cents.
const LEVELS = [
  { id: 'same', name: 'Moonlight', about: 'The same note. Watch the string wobble', ratio: 1, far: [60, 220], show: true },
  { id: 'ears', name: 'Eyes shut', about: 'The same note, by ear alone', ratio: 1, far: [50, 200] },
  { id: 'hair', name: 'A whisker off', about: 'Nearly right is not right', ratio: 1, far: [12, 30], strict: true },
  { id: 'octave', name: 'Low moon', about: 'The moon hums an octave below', ratio: 1 / 2, far: [40, 160] },
  { id: 'fifth', name: 'Real fiddler', about: 'A fifth apart, the way fiddles are tuned', ratio: 2 / 3, far: [40, 130] },
  { id: 'memory', name: 'Cloudy night', about: 'The moon hums once, then hides', ratio: 1, far: [60, 240], alone: true, kind: true },
];
const STRINGS = [['G', 196], ['D', 293.66], ['A', 440], ['E', 659.26]];

/* ---------- Two steady voices ---------- */
let ctx, out, cat, moon;
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.threshold.value = -12; out.connect(ctx.destination);
    const voice = (harmonics, cut) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics)));
      f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0;
      o.connect(f).connect(g).connect(out); o.start(); return { o, g };
    };
    cat = voice([0, 1, .7, .55, .3, .28, .16, .12, .1, .06], 4200);
    moon = voice([0, 1, .5, .34, .1, .06], 2600); // enough overtones to beat against the string an octave or a fifth away
  }
  return ctx.state === 'running' ? Promise.resolve() : Promise.race([ctx.resume().catch(() => {}), wait(1000)]);
}
const level = (v, x, time = .06) => { if (ctx) { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setTargetAtTime(x, ctx.currentTime, time); } };
const hush = () => { if (ctx) { level(cat, 0, .04); level(moon, 0, .04); } };
const CAT = .26, MOON = .3;

/* ---------- The cat ---------- */
const INK = '#22103f', LINE = d => `<path d="${d}" fill="none" stroke="#fff3c4" stroke-width="4.5" stroke-linecap="round"/>`;
const FACES = {
  listen: LINE('M-42 -8Q-30 2 -18 -8') + LINE('M18 -8Q30 2 42 -8') + LINE('M-10 28Q-5 34 0 28Q5 34 10 28'),
  bliss: LINE('M-44 0Q-30 -18 -16 0') + LINE('M16 0Q30 -18 44 0') + '<path d="M-20 24Q0 34 20 24Q18 50 0 50T-20 24Z" fill="#ff7a4f"/>',
  good: '<g fill="#fff3c4"><ellipse cx="-30" cy="-6" rx="14" ry="16"/><ellipse cx="30" cy="-6" rx="14" ry="16"/></g><g fill="#22103f"><ellipse cx="-30" cy="-5" rx="6" ry="13"/><ellipse cx="30" cy="-5" rx="6" ry="13"/></g>' + LINE('M-16 26Q-8 38 0 28Q8 38 16 26'),
  sour: '<g fill="#fff3c4"><ellipse cx="-30" cy="-4" rx="14" ry="11"/><ellipse cx="30" cy="-4" rx="14" ry="11"/></g><g fill="#22103f"><circle cx="-26" cy="-3" r="5"/><circle cx="34" cy="-3" r="5"/><path d="M-48 -18H-12V-7H-48ZM12 -18H48V-7H12Z"/></g>' + LINE('M-14 34Q0 26 14 34'),
  yowl: LINE('M-42 -16L-22 -6L-42 4') + LINE('M42 -16L22 -6L42 4') + '<path d="M-24 40Q-22 20 0 20T24 40Q12 34 0 34T-24 40Z" fill="#ff7a4f"/>' + LINE('M-24 41Q0 30 24 41'),
};
const catHead = mood => {
  const flat = mood === 'yowl';
  return `<g><path d="${flat ? 'M-66 -26L-104 -34L-54 -62ZM66 -26L104 -34L54 -62Z' : 'M-70 -22L-74 -92L-22 -60ZM70 -22L74 -92L22 -60Z'}" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${flat ? '' : '<path d="M-60 -40L-63 -72L-38 -56ZM60 -40L63 -72L38 -56Z" fill="#ff9d7e"/>'}`
    + `<path d="M-80 6Q-82 -60 0 -62Q82 -60 80 6Q76 62 0 62Q-76 62 -80 6Z" fill="${INK}"/>${FACES[mood]}<path d="M-8 12H8L0 21Z" fill="#ff9d7e"/>`
    + `<path d="M-54 20L-104 12M-54 28L-102 34M54 20L104 12M54 28L102 34" stroke="#8d74bd" stroke-width="3" stroke-linecap="round"/></g>`;
};
const SKY = '<rect width="400" height="240" fill="#c9b2fb"/><g fill="#fff"><circle cx="40" cy="38" r="4"/><circle cx="92" cy="92" r="3"/><circle cx="352" cy="52" r="4"/><circle cx="318" cy="22" r="3"/><circle cx="28" cy="150" r="3"/><circle cx="372" cy="138" r="3"/></g>';
const MOON_ART = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff3c4"/><path d="M${x + r * .5} ${y - r * .87}A${r} ${r} 0 0 1 ${x + r * .3} ${y + r * .95}Q${x + r * 1.05} ${y} ${x + r * .5} ${y - r * .87}Z" fill="#f3dc94"/><g fill="#f3dc94"><circle cx="${x - r * .62}" cy="${y - r * .3}" r="${r * .13}"/><circle cx="${x - r * .3}" cy="${y - r * .72}" r="${r * .08}"/><circle cx="${x + r * .45}" cy="${y - r * .58}" r="${r * .1}"/></g>`;
const CLOUD = '<g fill="#fff"><path d="M-20 150Q-24 112 20 112Q40 78 82 100Q124 84 130 120Q164 124 156 152Z"/><path d="M250 92Q246 62 280 62Q300 34 336 52Q374 44 376 76Q420 80 412 104H262Q250 104 250 92Z"/></g>';
const drawCat = mood => {
  $('cat').innerHTML = SKY + MOON_ART(200, 112, 108) + (game?.def.alone && mood === 'listen' && !moonOut ? CLOUD : '')
    + `<path d="M120 240Q124 176 200 176T280 240Z" fill="${INK}"/><g transform="translate(200 132)"><g class="${mood === 'listen' ? '' : 'react'}">${catHead(mood)}</g></g>`;
};

/* ---------- The neck ---------- */
const yOf = i => 24 + i * 34;
function drawNeck() {
  const { k, off } = game;
  $('neck').innerHTML = `<rect width="400" height="150" fill="#3b1d6e"/><path d="M0 0H400V7H0Z" fill="#5a35a0"/><path d="M62 7H70V150H62Z" fill="#fff3c4"/>`
    + STRINGS.map(([n], i) => `<g opacity="${i === k || off[i] !== undefined ? 1 : .4}"><circle cx="31" cy="${yOf(i)}" r="16" fill="${i === k ? '#ff7a4f' : '#8a66d6'}"/><path class="${i === k ? 'peg' : ''}" d="M-12 0H12" transform="translate(31 ${yOf(i)}) rotate(-20)" stroke="#22103f" stroke-width="5" stroke-linecap="round"/><path ${i === k ? 'id="string"' : ''} d="M70 ${yOf(i)}H400" fill="none" stroke="${i === k ? '#ff9d7e' : '#efe6ff'}" stroke-width="${5 - i * .8}"/><text x="384" y="${yOf(i) - 6}" text-anchor="end" font-size="16" font-weight="700" fill="#efe6ff">${n}</text></g>`).join('');
}
function shake(now) {
  if (!game || game.k > 3) return;
  const s = $('string'), y = yOf(game.k), [, hz] = STRINGS[game.k];
  if (s) {
    // On the first night the string swells and fades exactly as fast as the two notes beat.
    const beat = Math.abs(hz * (2 ** (game.cents / 1200) - 1));
    const a = !sounding ? 0 : game.def.show && !moonOut ? 11 * Math.abs(Math.cos(Math.PI * beat * now / 1000)) + 1 : 5;
    const w = calm.matches ? 0 : a * Math.cos(now / 16);
    s.setAttribute('d', `M70 ${y}Q235 ${(y + w * 2).toFixed(1)} 400 ${y}`);
    $('neck').querySelector('.peg').setAttribute('transform', `translate(31 ${y}) rotate(${(game.turned * 1.2 - 20).toFixed(1)})`);
  }
  requestAnimationFrame(shake);
}

/* ---------- Playing ---------- */
let best = {};
try { best = JSON.parse(localStorage.getItem('cat-and-moon')) || {}; } catch {}
let game = null, turn = 0, sounding = false, moonOut = false, busy = false;
const say = t => { $('msg').textContent = t; };
const hz = () => STRINGS[game.k][1] * 2 ** (game.cents / 1200);
const word = c => Math.abs(c) < 1 ? 'spot on' : `${Math.abs(c).toFixed()} ${Math.abs(c).toFixed() === '1' ? 'cent' : 'cents'} ${c > 0 ? 'sharp' : 'flat'}`;
function drawScores() {
  $('scores').innerHTML = STRINGS.map(([n], i) => `<li class="${i === game.k ? 'now' : ''}">${game.off[i] === undefined ? n : `${n} ${Math.abs(game.off[i]) < 1 ? '0' : (game.off[i] > 0 ? '+' : '−') + Math.abs(game.off[i]).toFixed()}`}</li>`).join('');
}
function pitch(time = .012) { cat.o.frequency.setTargetAtTime(hz(), ctx.currentTime, time); }
async function begin() {
  const mine = ++turn, { def, k } = game, [lo, hi] = def.far;
  game.cents = (lo + Math.random() * (hi - lo)) * (rnd(2) ? 1 : -1); game.turned = 0;
  moonOut = def.alone; sounding = false; busy = true;
  hush(); drawNeck(); drawScores(); drawCat('listen');
  $('lock').textContent = 'In tune'; $('moon').disabled = false;
  await audio(); if (mine !== turn) return;
  cat.o.frequency.setValueAtTime(hz(), ctx.currentTime); moon.o.frequency.setValueAtTime(STRINGS[k][1] * def.ratio, ctx.currentTime);
  say(`${def.alone ? 'Remember the moon’s note.' : 'First the moon.'}`);
  level(moon, MOON); await wait(def.alone ? 2200 : 1300); if (mine !== turn) return;
  both(); busy = false;
  say(def.alone ? 'Now slide the string to where the moon was.'
    : def.show ? 'Slide sideways until the string stops swelling.'
    : def.id === 'octave' ? 'An octave apart. Slide until they melt together.'
    : def.id === 'fifth' ? 'A fifth apart. Slide until nothing wobbles.' : 'Slide until the wobble stops.');
}
function both() {
  moonOut = false; sounding = true; drawCat('listen');
  level(cat, CAT); level(moon, game.def.alone ? 0 : MOON);
}
async function moonAlone() {
  if (busy || !game || game.k > 3 || game.k in game.off) return;
  const mine = ++turn; await audio(); if (mine !== turn) return;
  moonOut = true; sounding = false; drawCat('listen'); level(cat, 0); level(moon, MOON);
  await wait(1600); if (mine !== turn) return;
  if (game.def.alone) { level(moon, 0); await wait(250); if (mine !== turn) return; }
  both();
}
function slide(by) {
  if (busy || !game || game.k > 3 || game.k in game.off) return;
  if (moonOut) { turn++; both(); }
  if (ctx.state !== 'running') audio();
  const c = Math.max(-420, Math.min(420, game.cents + by)); game.turned += c - game.cents; game.cents = c; pitch();
}
const limits = def => def.kind ? [8, 18, 40] : def.strict ? [2, 4, 8] : [3, 7, 15];
async function lock() {
  if (!game) return;
  if (busy) return;
  if (game.k in game.off) { game.k++; return game.k > 3 ? finish() : begin(); }
  if (moonOut) both();
  const mine = ++turn, { def, k } = game, c = game.cents, a = Math.abs(c), [l3, l2, l1] = limits(def);
  busy = true; game.off[k] = c; drawScores();
  drawCat(a <= l3 ? 'bliss' : a <= l2 ? 'good' : a <= l1 ? 'sour' : 'yowl');
  $('moon').disabled = true; $('lock').textContent = k < 3 ? 'Next string' : 'See how you did';
  const w = word(c);
  say(a < 1 ? 'Spot on. The cat is purring.' : `${w[0].toUpperCase() + w.slice(1)}. ${a <= l3 ? 'The cat is purring.' : 'Listen, now it slides to the true note.'}`);
  if (def.alone) level(moon, MOON);
  await wait(a <= l3 ? 300 : 1000); if (mine !== turn) return;
  game.cents = 0; pitch(.18); busy = false;
  await wait(2200); if (mine !== turn) return;
  sounding = false; hush();
}
const star = '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/>';
const stars = n => `<div class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'got' : ''}">${star}</svg>`).join('')}</div>`;
function start(i) {
  game = { i, def: LEVELS[i], k: 0, off: {}, cents: 0, turned: 0 };
  $('menu').hidden = $('out').hidden = $('end').hidden = true;
  $('game').hidden = $('leave').hidden = $('msg').hidden = $('keys').hidden = false; $('neck').style.display = '';
  $('where').textContent = game.def.name; scrollTo(0, 0);
  begin(); requestAnimationFrame(shake);
}
function finish() {
  turn++; hush(); sounding = false;
  const { i, def, off } = game, mean = Object.values(off).reduce((a, c) => a + Math.abs(c), 0) / 4, s = limits(def).filter(l => mean <= l).length, next = s && LEVELS[i + 1];
  if (!(best[def.id] >= s)) { best[def.id] = s; try { localStorage.setItem('cat-and-moon', JSON.stringify(best)); } catch {} }
  drawScores(); drawCat(['yowl', 'sour', 'good', 'bliss'][s]);
  $('msg').hidden = $('keys').hidden = true; $('neck').style.display = 'none'; $('end').hidden = false;
  $('end').innerHTML = `<b tabindex="-1">${['The cat left', 'Not bad', 'Lovely', 'Over the moon'][s]}</b>${stars(s)}<p>You were ${mean < 10 ? mean.toFixed(1) : mean.toFixed()} cents off on average. One piano key to the next is 100.${s < 3 ? ` For ${s ? 'another' : 'a'} star, get within ${limits(def)[2 - s]}.` : ''}</p>`
    + `<div>${next ? `<button class="go" data-do="next">Next night: ${next.name}</button>` : ''}<button data-do="again" class="${next ? '' : 'go'}">Tune again</button></div>`;
  $('end').onclick = e => { const a = e.target.closest('button')?.dataset.do; if (a) start(a === 'next' ? i + 1 : i); };
  $('end').querySelector('b').focus({ preventScroll: true }); scrollTo(0, 0);
}
function menu() {
  turn++; hush(); sounding = false; game = null;
  $('menu').hidden = $('out').hidden = false; $('game').hidden = $('leave').hidden = true; $('where').textContent = '';
  const next = Math.max(0, LEVELS.findIndex(l => !best[l.id]));
  $('levels').innerHTML = LEVELS.map((l, i) => `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span>${stars(best[l.id] || 0)}</button></li>`).join('');
  scrollTo(0, 0);
}
let from = null;
$('neck').addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; from = e.clientX; try { $('neck').setPointerCapture(e.pointerId); } catch {} });
$('neck').addEventListener('pointermove', e => { if (from === null || !e.isPrimary) return; slide((e.clientX - from) * .8); from = e.clientX; });
for (const t of ['pointerup', 'pointercancel']) $('neck').addEventListener(t, () => { from = null; });
$('less').onclick = () => slide(-1); $('more').onclick = () => slide(1);
$('moon').onclick = moonAlone; $('lock').onclick = lock;
addEventListener('keydown', e => {
  if (!game || !$('end').hidden) return;
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { e.preventDefault(); slide(d * (e.shiftKey ? 10 : 2)); }
});
// Nobody wants a cat that keeps playing in a hidden tab.
document.addEventListener('visibilitychange', () => {
  if (!game || !ctx) return;
  if (document.hidden) hush(); else if (sounding) { audio(); level(cat, CAT); if (!game.def.alone) level(moon, MOON); }
});
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); };
$('leave').onclick = menu;
$('poster').innerHTML = SKY.replace('height="240"', 'height="230"') + MOON_ART(262, 118, 104)
  + `<path d="M58 240Q70 172 150 172T244 240Z" fill="${INK}"/><g transform="translate(150 128)">${catHead('bliss')}</g>`
  + `<g transform="translate(262 196) rotate(-24)"><path d="M-66 0Q-66 -30 -38 -28Q-24 -26 -14 -16Q0 -28 18 -22Q36 -14 36 0T18 22Q0 28 -14 16Q-24 26 -38 28Q-66 30 -66 0Z" fill="#e0452b"/><path d="M20 -5H124V5H20Z" fill="#3b1d6e"/><path d="M124 -8Q142 -12 142 0T124 8Z" fill="#a83320"/><path d="M-50 -4H124M-50 4H124" stroke="#fff3c4" stroke-width="1.6"/><path d="M-22 -14V14" stroke="#3b1d6e" stroke-width="5"/></g><path d="M196 236L300 92" stroke="#7a4a2c" stroke-width="5" stroke-linecap="round"/><circle cx="238" cy="196" r="17" fill="${INK}"/>`;
menu();
}
