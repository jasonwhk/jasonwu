import { LEVELS, FREE, CHAPTERS, casesOf } from './levels.js';
import { start, step, chances, meets, spot, rotate, turnOf, sq, add, mul, matrix, PLACES } from './engine.js';
import * as A from './art.js';

const $ = id => document.getElementById(id), cv = $('view'), c = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { X: 'half turn', V: 'quarter turn', H: 'swap', Z: 'half spin', S: 'quarter spin', T: 'eighth spin', CZ: 'pair', M: 'mirror', W: 'walrus', L: 'a look', tilt: 'tilt', spin: 'spin' };
const ABOUT = {
  X: 'Half a turn over the front, so the bear and the penguin swap. Also called NOT.', V: 'Half of an X. Also called the square root of NOT.', H: 'Swaps the bear with the palm and the penguin with the volcano.',
  Z: 'Half way round the globe. It turns the penguin’s arrow round.', S: 'A quarter of the way round.', T: 'An eighth of the way round.',
  CZ: 'For two or more terns. Turns the arrow round where all of them are at the penguin.', W: 'The walrus knows a secret. He turns some arrows round, and that is one question.', M: 'Flips every arrow over the average of them all. Long arrows can grow, the rest shrink.', L: 'The seal looks. The tern goes to a pole at once, by chance.',
};
const wait = ms => new Promise(r => setTimeout(r, ms)), pct = x => `${Math.round(x * 100)}%`, base = id => id.replace(/\d$/, ''), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
let save = { done: {}, sound: true, at: 0 }; try { save = { ...save, ...JSON.parse(localStorage.polesApart || '{}') }; } catch {}
const keep = () => { try { localStorage.polesApart = JSON.stringify(save); } catch {} };

let L, at, slots, aim, k, val, cases, worlds = [], ids = [], pos = 0, t0 = 0, playing = false, mode = 'play', land = null, tally = null, happy = null, shown = true, token = 0, W = 0, H = 0, yaw = .62, tip = .24, now = 0, icons = {};
const globe = () => L.n === 1 && L.view !== 'igloos', opts = q => ({ kind: L.walrus, secret: q.secret, v: val * Math.PI / 180 });
const isFish = () => L.walrus === 'fish';

/* Sound */
let ac; const wake = () => { if (!save.sound) return; ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); };
function note(f, d = .15, o = {}) { if (!save.sound || !ac) return; const s = ac.currentTime + (o.at || 0), q = ac.createOscillator(), g = ac.createGain(); q.type = o.type || 'triangle'; q.frequency.setValueAtTime(f, s); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(o.v || .12, s + .012); g.gain.exponentialRampToValueAtTime(.0005, s + d); q.connect(g).connect(ac.destination); q.start(s); q.stop(s + d + .02); }
const SND = { X: [330, 660], V: [330, 495], H: [294, 587], Z: [440, 392], S: [440, 415], T: [440, 428], M: [523, 262], W: [130, 82], L: [700, 200], CZ: [392, 311] };
const chirp = id => { const [a, b] = SND[base(id)] || [400, 500]; note(a, .3, { to: b, type: base(id) === 'W' ? 'sawtooth' : 'triangle', v: base(id) === 'W' ? .07 : .11 }); };
const cheer = () => [523, 659, 784, 1047].forEach((f, i) => note(f, .32, { at: i * .09 }));

/* State */
function compute() {
  ids = slots.map((id, i) => ({ id, i })).filter(s => s.id);
  worlds = [start(cases[k].start, L.n)]; for (const s of ids) worlds.push(step(worlds.at(-1), s.id, L.n, opts(cases[k])));
}
const finish = q => ids.reduce((w, s) => step(w, s.id, L.n, opts(q)), start(q.start, L.n));
function play(from = 0) { pos = Math.min(from, ids.length); playing = pos < ids.length; t0 = performance.now(); if (playing) chirp(ids[pos].id); mark(); }
const time = id => calm ? 120 : base(id) === 'M' ? 950 : L.n > 1 && /^H/.test(id) || L.view === 'igloos' && id === 'H' ? 1000 : 620;
const mark = () => [...$('slots').children].forEach((li, i) => li.firstChild.classList.toggle('now', playing && ids[pos]?.i === i));

function load(i) {
  at = i; save.at = i; keep(); L = i < LEVELS.length ? LEVELS[i] : FREE[i - LEVELS.length]; token++;
  slots = [...L.slots]; aim = -1; k = 0; val = L.slider ? (L.slider === 'spin' ? 0 : 30) : 0; cases = casesOf(L); mode = 'play'; land = tally = happy = null; shown = !L.blind; yaw = .62; tip = .24;
  $('name').textContent = i < LEVELS.length ? `${i + 1}. ${L.t}` : L.t; tell(L.say); $('range').value = val;
  document.documentElement.style.setProperty('--foot', L.slots.length > 5 ? '384px' : '322px');
  fresh(); play(0); resize();
}
const tell = s => { $('msg').textContent = s; $('info').scrollTop = 0; };
function fresh() { compute(); hand(); letter(); tabs(); }
const left = id => L.hand[id] - slots.filter((s, i) => s === id && !L.slots[i]).length;
function hand() {
  const won = mode === 'won', focus = document.activeElement?.dataset?.id;
  $('hand').hidden = won || !!L.slider; $('slide').hidden = won || !L.slider; $('slideL').textContent = L.slider === 'tilt' ? `Tilt ${val}° away from the bear` : `Spin ${val}°`;
  $('go').textContent = won ? (at + 1 < LEVELS.length ? 'Next' : 'Levels') : L.goal?.at ? 'Land' : L.many ? 'Send 100' : at >= LEVELS.length ? 'Look' : 'Deliver'; $('go').className = won ? 'next' : ''; $('go').disabled = mode === 'fly';
  if (L.slider) return;
  if ($('hand').dataset.for !== String(at)) {
    $('hand').dataset.for = at; $('hand').replaceChildren(...Object.keys(L.hand).map(id => { const b = document.createElement('button'), m = document.createElement('img'), n = document.createElement('i'); b.dataset.id = id; m.src = A.stamp(id, L.n); m.alt = `Stamp ${id}`; b.append(m, NAMES[base(id)], n); b.onclick = () => put(id); return b; })); $('hand').scrollLeft = 0;
  }
  for (const b of $('hand').children) { const n = left(b.dataset.id); b.lastChild.textContent = n; b.lastChild.hidden = at >= LEVELS.length; b.disabled = !n || mode === 'fly'; }
  if (focus) [...$('hand').children].find(b => b.dataset.id === focus)?.focus();
}
function letter() {
  $('slots').replaceChildren(...slots.map((id, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), stuck = !!L.slots[i]; b.className = (id ? 'full ' : '') + (stuck ? 'stuck ' : '') + (!id && i === target() && !stuck ? 'aim' : ''); b.disabled = stuck || mode === 'fly';
    if (id) { const m = document.createElement('img'); m.src = A.stamp(id, L.n); m.alt = ''; b.append(m); } b.setAttribute('aria-label', id ? `${i + 1}: ${id}, ${NAMES[base(id)]}${stuck ? ', fixed' : ', take off'}` : `${i + 1}: empty`);
    b.onclick = () => id ? drop(i) : (aim = i, letter()); li.append(b); return li;
  }));
}
const target = () => aim >= 0 && !slots[aim] ? aim : slots.indexOf('');
function edit() { if (mode === 'won') mode = 'play'; land = tally = happy = null; if (L.blind) shown = false; tell(L.say); fresh(); }
function put(id) { wake(); const i = target(); if (i < 0 || mode === 'fly' || left(id) < 1) { if (i < 0) tell('The letter is full. Tap a stamp on it to take it off.'); return; } slots[i] = id; aim = -1; const n = slots.slice(0, i).filter(Boolean).length, last = !slots.slice(i + 1).some(Boolean); edit(); note(180, .07, { type: 'square', v: .05 }); play(last ? n : 0); }
function drop(i) { wake(); if (mode === 'fly') return; slots[i] = ''; aim = i; const last = !slots.slice(i + 1).some(Boolean); edit(); note(260, .06, { v: .06 }); play(last ? ids.length : 0); }
function tabs() {
  const box = $('cases'); box.hidden = isFish() || cases.length < 2; if (box.hidden) { box.replaceChildren(); return; }
  box.replaceChildren(...cases.map((q, i) => {
    const b = document.createElement('button'), to = document.createElement('span'), good = meets(finish(q), q.goal); to.className = 'to'; b.setAttribute('aria-pressed', i === k);
    const goal = q.goal.at ? [q.goal.at] : q.goal.min[0].toString(2).padStart(L.n, '0').split('').map(x => x === '1' ? 'penguin' : 'bear'), img = p => { const m = document.createElement('img'); m.src = icons[p]; m.alt = p; return m; }, tick = document.createElement('b'); tick.textContent = good ? '✓' : '';
    if (/^[01]+$/.test(q.l)) { const f = document.createElement('span'); f.className = 'to'; f.append(...[...q.l].map(x => img(x === '1' ? 'penguin' : 'bear'))); b.append(f); to.append('→', ...goal.map(img), tick); } else { b.append(q.l); to.append('→', ...goal.map(img), tick); }
    b.append(to); b.onclick = () => { if (mode !== 'fly') pick(i); }; return b;
  }));
}
function pick(i) { wake(); k = i; land = tally = happy = null; compute(); tabs(); play(0); }

/* Delivery */
const draw1 = p => { let r = Math.random(); for (let i = 0; i < p.length; i++) if ((r -= p[i]) < 0) return i; return p.length - 1; };
const who = i => [...i.toString(2).padStart(L.n, '0')].map(x => x === '1' ? 'penguin' : 'bear').join(', ');
async function deliver() {
  wake(); if (mode === 'won') return at + 1 < LEVELS.length ? load(at + 1) : openLevels(); if (mode === 'fly') return;
  const my = ++token, gone = () => my !== token, real = at < LEVELS.length, all = real && cases.every(q => meets(finish(q), q.goal));
  mode = 'fly'; land = tally = happy = null; hand(); letter();
  if (cases.length > 1) { k = Math.floor(Math.random() * cases.length); compute(); tabs(); }
  if (L.blind) { shown = true; tell('The snow clears so you can watch.'); play(0); } else if (playing || cases.length > 1) play(calm ? ids.length : 0);
  while (playing) { await wait(60); if (gone()) return; }
  const q = cases[k], p = chances(worlds.at(-1)), g = q.goal;
  if (g?.at) {
    if (all) { land = { at: g.at, t: now }; await wait(800); if (gone()) return; happy = g.at; return win(); }
    mode = 'play'; tell(meets(worlds.at(-1), g) ? 'Right this time, but not for every start. See the ticks on the buttons.' : `She is not at the ${g.at} yet. Follow the dotted line to see where each stamp takes her.`); hand(); letter(); return;
  }
  if (L.many) {
    tally = p.map(() => 0); const shots = Array.from({ length: 100 }, () => draw1(p));
    for (let i = 0; i < 100; i++) { tally[shots[i]]++; if (i % 4 === 0) { land = { i: shots[i], t: now - 1, quick: true }; note(500 + 260 * shots[i], .05, { v: .035 }); await wait(calm ? 5 : 60); if (gone()) return; } }
    const sum = L.n === 1 ? `The penguin got ${tally[1]} and the bear ${tally[0]}. ` : `They got ${tally.join(', ')} letters. `;
    if (all) return win(sum); mode = 'play'; tell(sum + (g.flat ? 'Every igloo should get about 25.' : `The bear’s chance should be ${pct(g.p[0] ? 1 - g.p[1] : g.p[1])}.`)); hand(); letter(); return;
  }
  const i = draw1(p); land = { i, t: now }; note(880, .5, { to: 330, v: .07 }); await wait(calm ? 200 : 900); if (gone()) return;
  const hit = real && (g.min[0] === i); if (L.n === 1) happy = i ? 'penguin' : 'bear';
  if (!real) { mode = 'play'; tell(isFish() ? `She landed at ${who(i)}. ${i === q.secret ? 'That is where the fish is!' : 'No fish there.'} The chance was ${pct(p[i])}.` : `The ${who(i)} got the letter. The chance was ${pct(p[i])}.`); note(i ? 300 : 200, .2); hand(); letter(); return; }
  if (hit && all) return win(isFish() ? 'Fish! ' : cases.length > 1 && !/^[01]/.test(q.l) ? `It was “${q.l.toLowerCase()}”, and your letter told you. ` : '');
  mode = 'play'; note(220, .3, { to: 140 });
  tell(hit ? `Lucky! ${all || p[i] > .999 ? 'It works this time' : `The chance was only ${pct(p[i])}`}, but it has to work every time.` : all ? `Bad luck. That happens 1 time in ${Math.round(1 / (1 - p[g.min[0]]))}, even with the right stamps. Deliver again.` : isFish() ? `No fish here. The chance of finding it was ${pct(p[q.secret])}.` : `The letter went to the ${who(i)}. It should go to the ${who(g.min[0])}.`);
  if (L.blind) shown = true; hand(); letter();
}
function win(pre = '') {
  mode = 'won'; const n = slots.filter((s, i) => s && !L.slots[i]).length, star = !L.par || n <= L.par; save.done[at] = Math.max(save.done[at] || 0, star ? 2 : 1); keep(); cheer();
  hand(); letter(); tell(pre + L.fact + (star ? '' : ` (It can be done with ${L.par} stamps.)`));
}

/* Picture */
function resize() { const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); snow = null; }
let snow = null;
const text = (s, x, y, size, o = {}) => { c.font = `${o.w || 400} ${size}px ${o.f || '"Fugaz One"'}, sans-serif`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; if (o.o !== 0) { c.lineJoin = 'round'; c.lineWidth = o.o || size * .24; c.strokeStyle = o.s || '#fff'; c.strokeText(s, x, y); } c.fillStyle = o.c || A.C.ink; c.fillText(s, x, y); };
const slerp = (a, b, t) => { let d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])); if (d < -.999) return rotate(a, Math.abs(a[2]) > .9 ? [0, 1, 0] : [0, 0, 1], Math.PI * t); const o = Math.acos(d); if (o < 1e-3) return b; return a.map((x, i) => (x * Math.sin((1 - t) * o) + b[i] * Math.sin(t * o)) / Math.sin(o)); };
let face = 1, prev = null;
function drawGlobe(f) {
  A.sky(c, W, H, calm ? 0 : now);
  const low = $('cases').hidden ? 0 : 50, r = Math.min(W * .33, (H - low) / 3.2), cam = { x: W / 2, y: (H - low) / 2, r, yaw, tip };
  const w = worlds[pos], id = playing && ids[pos].id, turn = id && id !== 'L' ? turnOf(id, val * Math.PI / 180) : null;
  let birds = w.map(b => ({ p: b.p, v: turn ? rotate(spot(b.a), turn.axis, turn.turn * ease(f)) : spot(b.a) })); if (birds.length > 2) { const c1 = chances(w); birds = birds.length > 4 ? c1.map((p, i) => ({ p, v: [0, 0, i ? -1 : 1] })).filter(b => b.p > .001) : birds; }
  const trail = []; for (let s = 0; s <= pos && s < ids.length; s++) { if (ids[s].id === 'L') { trail.length = 0; continue; } const q = turnOf(ids[s].id, val * Math.PI / 180), e = s < pos ? 1 : playing ? ease(f) : 0, a = spot(worlds[s][0].a), n = Math.ceil(q.turn * e * 16); if (worlds[s].length < 2) for (let i = 0; i <= n; i++) trail.push(rotate(a, q.axis, q.turn * e * i / (n || 1)).map(x => x * 1.12)); }
  let high = 1.2;
  if (land) { const t = Math.min(1, (now - land.t) / (calm ? .1 : .8)), to = land.at ? A.AT[land.at] : [0, 0, land.i ? -1 : 1]; birds = [{ p: 1, v: slerp(birds[0].v, to, ease(t)) }]; high = 1.2 + .3 * Math.sin(Math.PI * t) + t * (land.at ? -.05 : .1); }
  A.planet(c, cam, now, happy, near => {
    c.setLineDash([r * .02, r * .075]); c.lineCap = 'round'; c.lineWidth = r * .04; c.strokeStyle = near ? '#fff' : '#ffffff88'; A.ring(c, cam, trail, near); c.stroke(); c.setLineDash([]);
    if (cases[k].goal.at && mode !== 'won') { const v = A.AT[cases[k].goal.at], q = A.project(cam, v); if (q[2] >= 0 === near || near) { c.globalAlpha = q[2] < 0 ? .75 : 1; c.beginPath(); c.arc(q[0], q[1], r * (.27 + .03 * Math.sin(now * 4)), 0, 7); c.strokeStyle = A.C.yellow; c.lineWidth = r * .05; c.stroke(); c.globalAlpha = 1; } }
    for (const b of birds) {
      const q = A.project(cam, b.v.map(x => x * high)), ghost = near && q[2] < 0; if (!near && q[2] >= 0) continue; if (b.p > .99) q[0] -= r * (land && !land.at ? .62 : .5) * b.v[2] ** 12; // she stands beside the animal, not on it
      const g = A.project(cam, b.v); if (near && !ghost) { c.beginPath(); c.ellipse(g[0], g[1], r * .1, r * .06, 0, 0, 7); c.fillStyle = '#2b174255'; c.fill(); }
      if (prev && Math.abs(q[0] - prev) > .4) face = q[0] > prev ? 1 : -1; prev = q[0];
      const s = r * .5 * (q[2] >= 0 ? 1 : .82) * (.45 + .55 * Math.sqrt(b.p)); c.save(); c.globalAlpha = ghost ? .5 : b.p < .99 ? .85 : 1; c.translate(q[0], q[1] + (calm ? 0 : Math.sin(now * 2.2) * r * .02)); c.scale(s * (birds.length > 1 ? 1 : face), s); A.tern(c, calm ? .3 : now, A.C.red, playing || land ? 1 : .6); c.restore();
    }
  });
  const p = playing && !(id === 'L') ? birds.reduce((s, b) => [s[0] + b.p * (1 + b.v[2]) / 2, s[1] + b.p * (1 - b.v[2]) / 2], [0, 0]) : chances(w), big = Math.min(60, r * .36);
  const lab = (i, x, y) => text(tally ? `${tally[i]}` : pct(p[i]), x, y, big);
  const side = land && !tally ? null : r * .72; if (side) { const B = A.project(cam, [0, 0, 1.36]), P = A.project(cam, [0, 0, -1.36]); lab(0, B[0] + side, Math.max(big * .7, B[1])); lab(1, P[0] + side, P[1]); }
  if (id === 'L') { const s = r * .9; c.save(); c.translate(W - s * .6, H + s * .75 - s * 1 * Math.sin(Math.PI * Math.min(1, f * 1.1))); c.scale(s, s); A.seal(c); c.restore(); }
  cv.setAttribute('aria-label', `Globe. Bear ${pct(p[0])}, penguin ${pct(p[1])}.`);
}
function layout() {
  const N = 1 << L.n, low = $('cases').hidden ? 4 : 54, h = H - low; let best = { r: 0 };
  for (const cols of [1, 2, 4, 8].filter(x => x <= N && x <= 4 && (N < 3 || x > 1))) { const rows = N / cols, cw = Math.min(W / cols, 260), ch = h / rows, lab = Math.max(17, Math.min(46, ch * .2)), r = Math.min(cw * .43, (ch - lab - 5) / 2.42); if (r > best.r) best = { r, cols, cw, ch, lab }; }
  const b = best, x0 = W / 2 - b.cw * b.cols / 2; return { ...b, at: Array.from({ length: N }, (_, i) => [x0 + b.cw * (i % b.cols + .5), b.ch * Math.floor(i / b.cols) + (b.ch - b.lab - b.r * 2.42) / 2 + b.r * 1.12 + 2]) };
}
/* The small arrows that H adds up at igloo i, longest story short: one from every igloo that leads here. */
const chain = (a, U, i) => a.map((x, j) => mul(U[i][j], x)).filter(x => sq(x) > 1e-6);
let memo = {};
const mat = id => { const o = opts(cases[k]), key = [id, L.n, o.kind, o.secret, o.v].join(); return memo[key] ??= matrix(id, L.n, o); };
function drawIgloos(f) {
  if (!snow) { snow = document.createElement('canvas'); snow.width = cv.width; snow.height = cv.height; const s = snow.getContext('2d'); s.scale(cv.width / W, cv.height / H); A.snowfield(s, W, H); }
  c.drawImage(snow, 0, 0, W, H);
  const B = layout(), { r } = B, w = worlds[pos], id = playing ? ids[pos].id : '', g = base(id), next = id && worlds[pos + 1], old = !playing && pos ? ids[pos - 1].id : '', N = 1 << L.n, mixes = x => /^[HXV]/.test(x);
  const p = chances(w), pn = next && chances(next), e = ease(f), lw = Math.max(2.2, r * .07);
  B.at.forEach(([x, y], i) => {
    A.igloo(c, x, y, r, false);
    if (!shown) { const s = r * .16; for (let j = 0; j < 7; j++) { c.beginPath(); c.arc(x + r * .75 * Math.sin(j * 2.4 + i), y + r * .7 * Math.cos(j * 3.1 + i * 2), s * (1 + (j % 3) * .5), 0, 7); c.fillStyle = '#ffffff'; c.fill(); } text('?', x, y, r * .9, { c: '#7d98c9', o: 0 }); }
    else {
      const disc = (q, al = 1) => { if (q < 1e-5) return; c.globalAlpha = al; c.beginPath(); c.arc(x, y, r * Math.sqrt(q), 0, 7); c.fillStyle = A.C.yellow; c.fill(); c.strokeStyle = '#c98a00'; c.lineWidth = Math.max(1, r * .025); c.stroke(); c.globalAlpha = 1; };
      const arr = (a, al = 1, col = A.C.ink, lwd = lw, ox = 0, oy = 0) => { c.globalAlpha = al; A.arrow(c, x + ox * r, y - oy * r, a[0] * r, a[1] * r, lwd, col); c.globalAlpha = 1; };
      const links = (a, U, t, al) => { const L1 = chain(a, U, i), sum = L1.reduce(add, [0, 0]), ref = sq(sum) > 1e-6 ? sum : L1[0]; if (L1.length < 2) return; let o = [0, 0]; L1.forEach((v, j) => { const q = Math.max(0, Math.min(1, t * L1.length - j)); const against = v[0] * ref[0] + v[1] * ref[1] < -1e-9, m = against ? .11 / Math.hypot(...v) : 0; if (q > 0) arr([v[0] * q, v[1] * q], al, against ? A.C.red : A.C.blue, lw * .8, o[0] - v[1] * m, o[1] + v[0] * m); o = add(o, v); }); };
      if (!next || w.length > 1 || g === 'L') { disc(next ? p[i] + (pn[i] - p[i]) * e : p[i]); if (mixes(old) && worlds[pos - 1].length === 1 && w.length === 1) links(worlds[pos - 1][0].a, mat(old), 1, .5); for (const b of w) arr(b.a[i], w.length > 1 ? Math.sqrt(b.p) : 1); }
      else {
        const a = w[0].a[i], z = next[0].a[i];
        if (g === 'M') { const m = w[0].a.reduce(add, [0, 0]).map(v => v / N), q = f < .4 ? 0 : ease((f - .4) / .6), v = [a[0] + (z[0] - a[0]) * q, a[1] + (z[1] - a[1]) * q]; disc(sq(v)); arr(v); const l = Math.hypot(...m) || 1, u = [-m[1] / l * r * .5, m[0] / l * r * .5]; c.beginPath(); c.moveTo(x + m[0] * r - u[0], y - m[1] * r + u[1]); c.lineTo(x + m[0] * r + u[0], y - m[1] * r - u[1]); c.strokeStyle = '#e86a12'; c.lineWidth = lw; c.stroke(); }
        else if (mixes(id)) { const U = mat(id); if (f < .7) { disc(p[i], .35); arr(a, .3); links(w[0].a, U, f / .6, 1); } else { const q = ease((f - .7) / .3); links(w[0].a, U, 1, 1 - q * .5); disc(sq(z) * q * q); arr([z[0] * q, z[1] * q]); } }
        else { let d = Math.atan2(z[1], z[0]) - Math.atan2(a[1], a[0]); d = (d + 4 * Math.PI + 1e-6) % (2 * Math.PI) - 1e-6; const l = Math.hypot(...a), o = Math.atan2(a[1], a[0]) + d * e; disc(p[i]); arr([l * Math.cos(o), l * Math.sin(o)]); }
      }
    }
    const s = Math.min(B.lab * 1.02, B.cw * .8 / (L.n * .84 + 1.6)), num = shown ? tally ? `${tally[i]}` : pct(next && f > .8 ? pn[i] : p[i]) : '', ty = y + r * 1.22 + B.lab / 2 + 1, hw = L.n * s * .84, tw = num ? s * 1.75 : 0;
    A.heads(c, i, L.n, x - tw / 2, ty, s); if (num) text(num, x + hw / 2 + 2, ty, s * .72, { a: 'center', w: 400 });
    if (isFish() && shown && cases[k].secret === i || L.walrus === 'pair' && cases[k].secret >> (1 - i) & 1) { const q = Math.max(24, r * .62); c.save(); c.translate(x + r * .82, y - r * .72); c.rotate(-.3 + (calm ? 0 : .08 * Math.sin(now * 3))); c.scale(q, q); A.fish(c); c.restore(); }
  });
  if (land) { const t = Math.min(1, (now - land.t) / (calm ? .1 : .8)), [x, y] = B.at[land.i]; for (let q = L.n - 1; q >= 0; q--) { const u = ease(Math.max(0, Math.min(1, t * 1.15 - q * .05))), s = Math.max(L.n > 2 ? 26 : 40, Math.min(72, r * 1.1)); c.save(); c.translate(-60 + (x + 60) * u + (q - (L.n - 1) / 2) * s * .55, y - r * .1 - Math.sin(Math.PI * u) * H * .16 + (q % 2) * s * .22 - (1 - u) * 20); c.scale(s, s); A.tern(c, calm ? .3 : now + q * .2, A.FLOCK[q]); c.restore(); } if (L.n === 1 && happy) { const s = r * 1.0; c.save(); c.translate(Math.max(r * .5, x - r * .95), y + r * 1.2); c.scale(s, s); A[happy](c, true, now); c.restore(); } }
  if (g === 'W' || g === 'L') { const s = Math.min(130, H * .42); c.save(); c.translate(W / 2, H + s * .9 - s * 1.0 * Math.min(1, Math.sin(Math.PI * f) * 1.7) - ($('cases').hidden ? 0 : 40)); c.scale(s, s); (g === 'W' ? A.walrus : A.seal)(c, now); c.restore(); }
  cv.setAttribute('aria-label', shown ? `Igloos. ${p.map((q, i) => `${who(i)}: ${pct(q)}`).join('; ')}. ${isFish() ? `The fish is at ${who(cases[k].secret)}.` : ''}` : 'Igloos under snow');
}
let raf; function frame(ms) {
  raf = requestAnimationFrame(frame); now = ms / 1000; let f = 0;
  if (playing) { f = (ms - t0) / time(ids[pos].id); if (f >= 1) { pos++; f = 0; t0 = ms; playing = pos < ids.length; if (playing) chirp(ids[pos].id); mark(); } f = Math.max(0, f); }
  if (W && L) (globe() ? drawGlobe : drawIgloos)(f);
}

/* Fingers and keys */
let drag = null;
cv.addEventListener('pointerdown', e => { wake(); drag = { x: e.clientX, y: e.clientY, yaw, tip }; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => { if (!drag || !globe()) return; const r = Math.min(W * .33, H / 3.2); yaw = drag.yaw - (e.clientX - drag.x) / r; tip = Math.max(-.7, Math.min(.9, drag.tip + (e.clientY - drag.y) / r)); });
cv.addEventListener('pointerup', e => { if (!drag) return; const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y); drag = null; if (globe() || moved > 12 || !isFish() || mode === 'fly' || !shown) return; const b = cv.getBoundingClientRect(), B = layout(); B.at.forEach(([x, y], i) => { if (Math.abs(e.clientX - b.left - x) < B.cw / 2 && Math.abs(e.clientY - b.top - y - B.lab / 2) < B.ch / 2 && i !== k) pick(i); }); });
cv.addEventListener('pointercancel', () => drag = null);
cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); if (globe()) { yaw += d[0] * .2; tip = Math.max(-.7, Math.min(.9, tip - d[1] * .15)); } else if (isFish() && shown && mode !== 'fly') pick((k + d[0] + d[1] * layout().cols + cases.length) % cases.length); });
$('range').addEventListener('input', e => { wake(); val = +e.target.value; if (mode === 'fly') { e.target.value = val; return; } edit(); play(ids.length); note(220 + val * 1.6, .04, { v: .03 }); });
$('go').onclick = deliver; $('replay').onclick = () => { wake(); if (mode !== 'fly') { land = tally = happy = null; if (L.blind && mode !== 'won') return tell('It is snowing. You can only watch while you deliver.'); play(0); } };
$('clear').onclick = () => { wake(); load(at); };
$('hint').onclick = () => { wake(); if (mode !== 'fly') { if (mode === 'won') return; tell(L.hint || 'No goal here. Try H, walrus, mirror, or whatever you like.'); } };
$('sound').onclick = () => { save.sound = !save.sound; keep(); label(); wake(); note(660, .15); }; const label = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
function openLevels() {
  const list = $('list'); list.replaceChildren(); const group = (t, items, cls) => { const h = document.createElement('h3'), d = document.createElement('div'); h.textContent = t; d.className = cls || ''; d.append(...items.map(([i, s, name]) => { const b = document.createElement('button'); b.textContent = s; b.className = save.done[i] ? save.done[i] > 1 ? 'done star' : 'done' : ''; if (!cls) b.setAttribute('aria-label', `Level ${i + 1}: ${name}${save.done[i] ? ', done' : ''}`); if (i === at) b.setAttribute('aria-current', 'true'); b.onclick = () => { $('levels').close(); load(i); }; return b; })); list.append(h, d); };
  CHAPTERS.forEach((t, q) => group(t, LEVELS.map((l, i) => [i, i + 1, l.t, l.c]).filter(l => l[3] === q))); group('No goal, just fly', FREE.map((l, i) => [LEVELS.length + i, l.t, l.t]), 'free'); $('levels').showModal();
}
$('levelsB').onclick = openLevels; $('helpB').onclick = () => $('help').showModal();
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { t0 = performance.now(); raf = requestAnimationFrame(frame); } });
new ResizeObserver(resize).observe(cv);
label();
(async () => {
  try { await Promise.all(['22px "Fugaz One"', '700 21px Gabarito'].map(f => document.fonts.load(f))); } catch {}
  for (const q of ['bear', 'penguin']) icons[q] = A.icon(A[`${q}Head`]); for (const q of ['palm', 'volcano', 'lighthouse', 'tent']) icons[q] = A.placeIcon(q);
  $('stamps').append(...Object.keys(ABOUT).map(id => { const p = document.createElement('p'), m = document.createElement('img'), s = document.createElement('span'); m.src = A.stamp(id, 1); m.alt = id; s.textContent = ABOUT[id]; p.append(m, s); return p; }));
  const i = +new URLSearchParams(location.search).get('level'); load(i > 0 && i <= LEVELS.length + FREE.length ? i - 1 : Math.min(save.at || 0, LEVELS.length + FREE.length - 1)); raf = requestAnimationFrame(frame);
})();
