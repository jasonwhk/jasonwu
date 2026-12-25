import { Game, JAR, random } from './engine.js';
import { LEVELS, ENDLESS, CUSTOMERS } from './levels.js';
import * as Art from './art.js';
const $ = id => document.getElementById(id), cv = $('view'), g = cv.getContext('2d'), TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)'), { INK, THREAD } = Art;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);

let save = { at: 0, stars: {}, sound: true, best: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('cute-as-a-button') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('cute-as-a-button', JSON.stringify(save)); } catch {} };

/* ---------- Sound: plucked strings, zips and an old sewing machine ---------- */
let ac, hiss;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function tone(f, at = 0, len = .2, type = 'triangle', vol = .15, to = f, soft = .005) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + soft); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
function rustle(at, len, f, vol, q = 1, to = f) {
  if (!ac || !save.sound) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + at; s.buffer = hiss; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random() * .5, len + .02);
}
const SCALE = [392, 440, 493.88, 587.33, 659.25], note = i => SCALE[i % 5] * 2 ** Math.floor(i / 5), pluck = (i, at = 0, v = .16) => { tone(note(i), at, .24, 'triangle', v); tone(note(i) * 2, at, .1, 'sine', v * .5); rustle(at, .02, 2500, v * .6); };
const sfx = {
  swap: () => { rustle(0, .07, 900, .22, 1, 1800); tone(240, 0, .06, 'sine', .1, 320); }, nope: () => { tone(200, 0, .08, 'triangle', .14, 160); tone(170, .1, .1, 'triangle', .14, 130); },
  sew: n => { for (let i = 0; i < 4; i++) rustle(i * .032, .018, 3200, .16, 2); [0, 2, 4].forEach((k, i) => pluck(n * 2 + k, .1 + i * .045)); }, land: () => { rustle(0, .04, 500, .16); tone(150, 0, .05, 'sine', .1, 110); },
  zip: at => { for (let i = 0; i < 11; i++) rustle(at + i * .02, .02, 1400 + i * 330, .2, 5); }, pins: at => { rustle(at, .16, 700, .4, .7, 200); [9, 11, 12, 14].forEach((k, i) => tone(note(k), at + i * .02, .18, 'sine', .06)); }, spool: at => { for (let i = 0; i < 12; i++) tone(note(3 + i), at + i * .035, .16, 'triangle', .08); },
  ding: () => [1, 2.76, 5.4].forEach((m, i) => tone(1318 * m, 0, 1 - i * .3, 'sine', .12 / (i + 1))), moth: () => { for (let i = 0; i < 7; i++) rustle(i * .055, .035, 420 + (i % 2) * 160, .3, 2); }, made: at => { pluck(7, at, .1); pluck(11, at + .06, .1); },
  win: () => [[0, 0], [2, .13], [4, .26], [5, .39], [4, .58], [5, .71], [7, .84], [10, 1.05]].forEach(([i, t]) => { pluck(i, t); if (i > 4) pluck(i - 5, t, .1); }), lose: () => [[5, 0], [4, .2], [2, .4], [0, .62]].forEach(([i, t]) => tone(note(i) / 2, t, .32, 'triangle', .18)), snip: () => { rustle(0, .05, 5000, .3, 2); rustle(.09, .05, 4000, .3, 2); },
};

/* ---------- Playing: the engine works a move out at once, and the steps are played back one by one ---------- */
let L, game, V, holes, shown, tape, queue = [], step = null, st = 0, now = 0, calmSince = 0, sel = -1, cur = -1, keys = false, held = null, next = null, hint = null, ended = false, happy = -9, sadness = false, start0 = 0;
let flyers = [], bits = [], fx = [], words = [], sewing = [], bump = {}, look = [0, 0];
const X = i => i % game.W, Y = i => i / game.W | 0;
function sync() { V = new Map(); game.p.forEach((p, i) => { if (p) V.set(p.id, { ...p, x: X(i), y: Y(i), s1: 1 }); }); holes = [...game.hole]; const l = game.left(); shown = { holes: l.holes, thimbles: l.thimbles, moths: l.moths, ...l.want }; tape = game.tape; }
const viewAt = i => { for (const v of V.values()) if (!v.gone && Math.round(v.x) === X(i) && Math.round(v.y) === Y(i)) return v; };
function begin(n, seed) {
  if (n != null) save.at = clamp(n, 0, LEVELS.length); keep(); L = LEVELS[save.at] || ENDLESS; game = new Game(L, seed); queue = []; step = held = next = hint = null; sel = cur = -1; ended = sadness = false; happy = -9; flyers = []; bits = []; fx = []; words = []; sewing = []; bump = {}; sync(); darned.clear(); total = Math.max(1, sum(shown)); start0 = now; calmSince = now;
  $('end').hidden = true; $('name').textContent = L.jar ? L.t + '.' : `${save.at + 1}. ${L.t}.`; say(L.say || (L.shoo ? 'Shoo every moth and mend every hole.' : '')); place();
}
let total = 1; const darned = new Set(), sum = o => Object.values(o).reduce((a, b) => a + Math.max(0, b), 0);
const say = s => { $('say').textContent = s; };
function move(a, b) {
  if (ended || game.status !== 'play') return; if (step || queue.length) { next = [a, b]; return; } wake(); hint = null; sel = -1; const r = game.swap(a, b); if (!r) { sfx.nope(); return; } queue.push(...r.steps); if (r.ok) $('say').textContent = '';
}
const fallMs = t => .088 * t ** .78, PRAISE = ['', '', 'Neat!', 'Dapper!', 'Seamless!', 'Dressed to the nines!', 'Sew good it hurts!'];
function dust(x, y, k, n = 7) { if (calm.matches) n = 3; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1.5 + Math.random() * 4; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, t: 0, end: .4 + Math.random() * .4, k, a, s: (Math.random() - .5) * 14 }); } }
const start = { // how long each step takes, and what happens at its start
  nope(s) { sfx.nope(); return .28; },
  swap(s) { sfx.swap(); return .15; },
  clear(s) {
    s.wait = s.runs.length ? .13 : .02; let last = 0; for (const e of s.gone) { e.v = V.get(e.p.id); e.when = s.wait + e.at * .045; last = Math.max(last, e.when); } for (const e of [...s.untied, ...s.mended]) { e.when = s.wait + e.at * .045; last = Math.max(last, e.when); }
    for (const e of s.untied) e.v = viewAt(e.i);
    for (const f of s.fx) { f.when = s.wait + f.at * .045; const n = f.kind; if (n === 'spool' || n === 'all') sfx.spool(f.when); else if (n === 'b' || n === 'B') sfx.pins(f.when); else sfx.zip(f.when); }
    if (s.runs.length) { sfx.sew(Math.min(6, s.chain - 1)); for (const r of s.runs) sewing.push({ r, t: 0 }); }
    if (s.chain > 1 || s.gone.length > 11) { const c = s.gone.length ? s.gone[s.gone.length >> 1].i : 0, w = PRAISE[Math.min(6, Math.max(s.chain, s.gone.length > 20 ? 4 : 2))]; words.push({ x: clamp(X(c) + .5, 1.7, game.W - 1.7), y: clamp(Y(c) + .5, 1, game.H - .6), t: -s.wait, s: w }); happy = now + .3; }
    return last + .2;
  },
  fall(s) { for (const e of s.paths) { let v = V.get(e.p.id); if (!v) V.set(e.p.id, v = { ...e.p, s1: 1 }); [, v.x, v.y] = e.path[0]; e.v = v; } return fallMs(s.ticks) + .07; },
  thimble(s) { sfx.ding(); for (const e of s.at) e.v = V.get(e.p.id); return .5; },
  moth(s) { sfx.moth(); s.v = V.get(s.p.id); s.e = V.get(s.eaten.id); return .6; },
  finale(s) { happy = now + 1; words.push({ x: game.W / 2, y: game.H / 2, t: 0, s: 'All done!' }); sfx.made(0); return .55; },
  shuffle(s) { say('No moves left, so Webster shook the cloth.'); sfx.moth(); for (const e of s.to) { e.v = V.get(e.p.id); e.v.k = e.p.k; e.x = e.v.x; e.y = e.v.y; } return .7; },
};
const during = {
  nope(s, t) { const k = Math.sin(t * Math.PI) * .45, a = viewAt2(s, 'va', s.a), b = viewAt2(s, 'vb', s.b), dx = X(s.b) - X(s.a), dy = Y(s.b) - Y(s.a); if (a) { a.x = X(s.a) + dx * k; a.y = Y(s.a) + dy * k; } if (b && !b.tied && b.t !== 'k' && b.t !== 'm') { b.x = X(s.b) - dx * k; b.y = Y(s.b) - dy * k; } },
  swap(s, t) { const a = viewAt2(s, 'va', s.a), b = viewAt2(s, 'vb', s.b), k = ease(t); a.x = X(s.a) + (X(s.b) - X(s.a)) * k; a.y = Y(s.a) + (Y(s.b) - Y(s.a)) * k; b.x = X(s.b) + (X(s.a) - X(s.b)) * k; b.y = Y(s.b) + (Y(s.a) - Y(s.b)) * k; a.over = t < 1; },
  clear(s, t, sec) {
    for (const f of s.fx) if (!f.on && sec >= f.when) { f.on = true; fx.push({ ...f, t: 0 }); if (f.s) for (const e of s.gone) if (f.to.includes(e.i)) e.v.s = e.p.s; }
    for (const e of s.gone) { if (sec < e.when) continue; if (!e.on) { e.on = true; const v = e.v; v.gone = true; dust(v.x + .5, v.y + .5, v.t === 'b' ? v.k : v.t === 'o' ? 0 : 6); if (v.t === 'm') { shown.moths--; bump.moths = now; } if (e.want) { v.s1 = 0; flyers.push({ v: { ...v, s: '', tied: false }, x: v.x + .5, y: v.y + .5, to: v.k, t: 0 }); } } const u = (sec - e.when) / .18; if (!e.want) { e.v.s1 = u < .3 ? 1 + u * .5 : Math.max(0, 1.15 * (1 - (u - .3) / .7)); e.v.a = u * 1.4; } if (u >= 1) V.delete(e.v.id); }
    for (const e of s.untied) if (!e.on && sec >= e.when) { e.on = true; if (e.v) e.v.tied = false; sfx.snip(); dust(X(e.i) + .5, Y(e.i) + .5, 5, 5); }
    for (const e of s.mended) if (!e.on && sec >= e.when) { e.on = true; holes[e.i] = e.left; shown.holes--; bump.holes = now; if (!e.left) darned.add(e.i); dust(X(e.i) + .5, Y(e.i) + .5, e.i * 3 % 5, 4); }
  },
  fall(s, t, sec) { for (const { v, path } of s.paths) { let i = 0; while (i < path.length - 2 && fallMs(path[i + 1][0]) <= sec) i++; const [a, b] = [path[i], path[i + 1]], ta = fallMs(a[0]), tb = fallMs(b[0]), k = clamp((sec - ta) / (tb - ta), 0, 1); v.x = a[1] + (b[1] - a[1]) * k; v.y = a[2] + (b[2] - a[2]) * k; const end = sec - fallMs(path.at(-1)[0]); v.land = end > 0 ? end : 0; } },
  thimble(s, t) { for (const { i, v } of s.at) { v.out = true; v.y = Y(i) + t * t * 3.4; v.x = X(i); v.a = t * 1.1; v.s1 = 1; } },
  moth(s, t) { const k = ease(clamp((t - .15) / .6, 0, 1)); s.v.x = X(s.from) + (X(s.to) - X(s.from)) * k; s.v.y = Y(s.from) + (Y(s.to) - Y(s.from)) * k - Math.sin(k * Math.PI) * .5; s.v.over = true; if (s.e) s.e.s1 = 1 - clamp((t - .5) / .3, 0, 1); if (t > .4 && s.hole && !s.on) { s.on = true; holes[s.from] = 1; darned.delete(s.from); shown.holes++; bump.holes = now; dust(X(s.from) + .5, Y(s.from) + .5, 6, 8); } },
  finale(s, t) { s.set.forEach(({ i, s: z }, n) => { const v = viewAt(i); if (v && !v.s && t > n / s.set.length * .7) { v.s = z; v.pop = now; } }); tape = game.tape * (1 - t); },
  shuffle(s, t) { const k = ease(t); for (const e of s.to) { e.v.x = e.x + (X(e.i) - e.x) * k; e.v.y = e.y + (Y(e.i) - e.y) * k - Math.sin(k * Math.PI) * .6; e.v.a = Math.sin(t * Math.PI) * 2; } },
};
const viewAt2 = (s, key, i) => s[key] ||= viewAt(i);
const finish = {
  clear(s) { for (const e of s.gone) V.delete(e.p.id); for (const { i, p } of s.made) { V.set(p.id, { ...p, x: X(i), y: Y(i), s1: 1, pop: now }); sfx.made(0); if (s.tape) words.push({ x: clamp(X(i) + .5, 1, game.W - 1), y: Y(i) + .3, t: 0, s: `+${s.tape} cm`, small: true }); } },
  fall(s) { sfx.land(); for (const e of s.paths) { const [, x, y] = e.path.at(-1); e.v.x = x; e.v.y = y; e.v.land = 0; e.v.squash = now; } },
  thimble(s) { for (const e of s.at) { V.delete(e.p.id); shown.thimbles--; bump.thimbles = now; } happy = now + .2; },
  moth(s) { if (s.e) V.delete(s.e.id); s.v.over = false; }, shuffle(s) { for (const e of s.to) { e.v.a = 0; } },
};
function done() { // the whole move has been played
  calmSince = now; sync();
  if (game.status === 'won') { const s = game.stars(); save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep(); ended = { t: .9, s }; happy = now + 1e9; sfx.win(); }
  else if (game.status === 'lost') { ended = { t: .9, s: 0 }; sadness = true; sfx.lose(); if (L.jar) { ended.old = save.best; save.best = Math.max(save.best, game.score); keep(); } }
  else if (next) { const [a, b] = next; next = null; move(a, b); }
}
function card() {
  const s = ended.s, last = save.at === LEVELS.length - 1, who = CUSTOMERS[save.at / 5 | 0]?.who; ended.shown = true; $('endS').innerHTML = s ? [1, 2, 3].map(n => Art.gold(n <= s)).join('') : ''; $('again').textContent = 'Again';
  if (L.jar) { $('endT').textContent = 'Out of tape'; $('endP').textContent = `You scored ${game.score} with ${game.count} buttons. ${game.score > ended.old ? 'That is your best yet.' : `Your best is ${save.best}.`}`; $('next').textContent = 'Levels'; }
  else if (!s) { const l = game.left(), n = l.holes; $('endT').textContent = 'Out of tape'; $('endP').textContent = n ? `Only ${n === 1 ? 'one hole' : n + ' holes'} to go. ${who} is still a bit draughty.` : `So close. ${who} is still waiting.`; $('next').textContent = '5 cm more'; }
  else { $('endT').textContent = ['', 'It fits!', 'Looking sharp!', 'Cute as a button!'][s]; $('endP').textContent = `Done in ${game.used} cm of tape. ${s === 3 ? `${who} will not take it off.` : `Use ${s === 2 ? L.par : Math.round((L.par + L.moves) / 2)} or less for ${s === 2 ? 'three' : 'two'} gold buttons.`}`; $('next').textContent = last ? 'The button jar' : 'Next'; }
  $('end').hidden = false; $('next').focus({ preventScroll: true });
}
$('again').onclick = () => { wake(); begin(); cv.focus({ preventScroll: true }); };
$('next').onclick = () => { wake(); if (L.jar) return menu(); if (!ended.s) { $('end').hidden = true; ended = sadness = false; queue.push(...game.more()); tape = game.tape; sfx.swap(); calmSince = now; } else begin(save.at + 1); cv.focus({ preventScroll: true }); };

/* ---------- The picture ---------- */
let W = 0, Hh = 0, dpr = 1, d = 40, ox = 0, oy = 0, S = {}, tall = true, back, sprites = {};
const cell = i => [ox + (X(i) + .5) * d, oy + (Y(i) + .5) * d];
function pic(id, size, draw) { if (sprites[id]) return sprites[id]; const c = document.createElement('canvas'), n = Math.ceil(d * dpr * size); c.width = c.height = n; const q = c.getContext('2d'); q.translate(n / 2, n / 2); q.scale(d * dpr, d * dpr); draw(q); return sprites[id] = c; }
function put(p, x, y, size = 1, a = 0, sx = 1, sy = 1) { const s = 1.2 * d * size, c = pic(`${p.t}${p.k}${p.s}${p.tied ? 'x' : ''}`, 1.2, q => Art.piece(q, p)); g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(c, -s / 2, -s / 2, s, s); g.restore(); }
function place() {
  const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; Hh = r.height; dpr = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); const { W: C, H: R } = game; tall = Hh > W * .95;
  if (tall) { const min = Math.min(118, Hh * .19); d = Math.min((W - 26) / C, (Hh - min - 44) / R, 84); const spare = Hh - 44 - d * R, h = Math.min(170, spare); S = { x: Math.max(0, W / 2 - 230), w: Math.min(W, 460), y: Math.max(0, (spare - h) * .4), h }; ox = (W - C * d) / 2; oy = S.y + h + 36; }
  else { d = Math.min((Hh - 50) / R, (W * .6) / C, 84); const bw = C * d, sw = Math.min(W - bw - 40, 420), x = (W - bw - sw - 24) / 2; S = { x, w: sw, y: 0, h: Hh }; ox = x + sw + 24; oy = (Hh - R * d + 30) / 2; }
  sprites = {};
  back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; const b = back.getContext('2d'); b.scale(dpr, dpr); // the cutting mat, then the cloth
  b.fillStyle = '#8fe3cf'; b.fillRect(0, 0, W, Hh); for (let i = 0, x = ox % d - d; x < W + d; x += d / 2, i++) { b.fillStyle = i % 2 ? '#ffffff30' : '#ffffff70'; b.fillRect(x, 0, 1.5, Hh); } for (let i = 0, y = oy % d - d; y < Hh + d; y += d / 2, i++) { b.fillStyle = i % 2 ? '#ffffff30' : '#ffffff70'; b.fillRect(0, y, W, 1.5); }
  b.translate(ox, oy); Art.cloth(b, game.off, C, R, d, L.jar ? 'jar' : CUSTOMERS[save.at / 5 | 0].cloth); draw(0); // now, or the empty canvas shows for a moment
}
function drawTape() { // one centimetre for every swap that is left
  const w = game.W * d, max = L.jar ? JAR.cap : Math.max(L.moves, game.tape), u = (w - 46) / max, y = oy - 34, h = 24, len = Math.max(0, tape) * u, low = game.tape <= 5 && !ended;
  g.fillStyle = '#0a3b3a40'; g.beginPath(); g.roundRect(ox + 2, y + 4, len + 44, h, 4); g.fill(); g.fillStyle = low ? '#ff8a5c' : '#ffc21f'; g.beginPath(); g.roundRect(ox, y, len + 44, h, 4); g.fill(); g.fillStyle = INK;
  for (let i = 1; i <= Math.round(tape); i++) { const x = ox + len - (i - .5) * u; g.fillRect(x, y, 1.4, i % 5 ? 6 : 10); }
  g.fillStyle = '#dfe6f7'; g.beginPath(); g.roundRect(ox - 4, y - 1.5, 9, h + 3, 2); g.fill(); g.fillStyle = '#8693bb'; g.fillRect(ox + 2, y - 1.5, 2, h + 3);
  g.fillStyle = INK; g.beginPath(); g.roundRect(ox + len + 6, y - 3, 38, h + 6, 6); g.fill(); g.fillStyle = low ? '#ff9f78' : '#ffd35a'; g.font = '700 20px Gabarito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.round(tape), ox + len + 25, y + h / 2 + 1);
}
let tags = {};
function drawTags(cx, y, room) {
  const list = Object.entries(shown).filter(([k]) => L.jar ? false : k === 'holes' ? shown.holes || darned.size : k === 'thimbles' ? L.map.join('').includes('c') : k === 'moths' ? L.shoo : true), n = L.jar ? 1 : list.length, w = L.jar ? Math.min(120, room) : n > 2 ? 40 : 46, h = 66, gap = Math.min(8, (room - n * w) / Math.max(1, n - 1)); tags = {}; let x = cx - (n * w + (n - 1) * gap) / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tag = (x, i, key) => { const b = Math.max(0, 1 - (now - (bump[key] ?? -9)) * 4); g.save(); g.translate(x + w / 2, y); g.rotate(Math.sin(now * 1.3 + i * 2) * .035 + b * .1); g.scale(1 + b * .1, 1 + b * .1); g.strokeStyle = '#d81f3a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 7); g.quadraticCurveTo(-6, -12, 3, -22); g.stroke(); g.fillStyle = '#0a3b3a40'; g.beginPath(); g.roundRect(-w / 2 + 2, 4, w, h, 9); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(-w / 2, 0, w, h, 9); g.fill(); g.fillStyle = '#5fc4ae'; g.beginPath(); g.arc(0, 7, 3, 0, TAU); g.fill(); };
  if (L.jar) { tag(x, 0, 'score'); g.fillStyle = INK; g.font = '700 26px Gabarito, sans-serif'; g.fillText(game.score, 0, 29); g.font = '500 14px Gabarito, sans-serif'; g.fillText(save.best ? `Best ${save.best}` : 'Score', 0, 51); g.restore(); return; }
  list.forEach(([k, v], i) => { tag(x, i, k); tags[k] = [x + w / 2, y + 27]; const s = 30; g.save(); g.translate(0, 28); g.scale(s, s); if (k === 'holes') Art.hole(g, false, 1); else if (k === 'moths') Art.moth(g, now); else Art.piece(g, k === 'thimbles' ? { t: 'c' } : { t: 'b', k: +k }); g.restore();
    if (v > 0) { g.fillStyle = INK; g.font = '700 18px Gabarito, sans-serif'; g.fillText(v, 0, 55); } else { g.strokeStyle = '#148a4a'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-7, 54); g.lineTo(-2, 59); g.lineTo(8, 48); g.stroke(); } g.restore(); x += w + gap; });
}
function drawScene() {
  const glad = now < happy + .8, o = { t: now, look, happy: glad, sad: sadness, cloth: L.jar ? 'jar' : CUSTOMERS[save.at / 5 | 0].cloth, done: ended?.s ? 1 : 1 - sum(shown) / total, count: game.count }, who = L.jar ? 'jar' : CUSTOMERS[save.at / 5 | 0].who;
  let cs, cx, cy, ws, wx, wy; if (tall) { cs = S.h / 118; cx = S.x + 6 + 38 * cs; cy = oy - 34; ws = S.h / 132; wx = S.x + S.w - 6 - 48 * ws; wy = S.y + S.h * .52; } else { cs = Math.min(S.h / 200, S.w / 150); cx = S.x + S.w * .4; cy = S.h; ws = Math.min(S.h / 330, S.w / 210); wx = S.x + S.w - 52 * ws; wy = S.h * .2; }
  wy += Math.sin(now * 1.1) * 3 + (sadness ? 6 : 0) - (glad ? Math.abs(Math.sin(now * 8)) * 5 : 0); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx, 0); g.lineTo(wx, wy - 20 * ws); g.stroke(); g.save(); g.translate(wx, wy); g.scale(ws, ws); g.rotate(Math.sin(now * 1.1 + 1) * .04); Art.webster(g, { ...o, sad: sadness }); g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, W, cy); g.clip(); g.translate(cx, cy + 1); g.scale(cs, cs); Art.customer(g, who, o); g.restore();
  if (tall) { const l = cx + 40 * cs, r = wx - 42 * ws; drawTags((l + r) / 2, S.y + S.h * .5 - 30, r - l + 6); } else drawTags(S.x + S.w * .36, Math.max(28, S.h * .2 - 30), S.w * .62);
}
function drawFx(dt) {
  g.lineCap = 'round';
  for (const f of fx) {
    f.t += dt; const [x, y] = cell(f.i), u = f.t / .045, fade = clamp(1.6 - f.t * 3, 0, 1); g.globalAlpha = fade;
    const rail = (vert, off) => { const a = vert ? y : x, lo = (vert ? oy : ox), hi = lo + (vert ? game.H : game.W) * d, p = Math.max(lo, a - u * d), q = Math.min(hi, a + u * d), c = (vert ? x : y) + off * d, open = Math.min(1, f.t * 7) * d * .3; if (c < (vert ? ox : oy) || c > (vert ? ox + game.W * d : oy + game.H * d)) return; g.save(); if (vert) { g.translate(c, 0); g.rotate(TAU / 4); g.scale(1, -1); } else g.translate(0, c);
      g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(p, 0); g.quadraticCurveTo((p + q) / 2, -open * 2, q, 0); g.quadraticCurveTo((p + q) / 2, open * 2, p, 0); g.fill(); g.fillStyle = '#ffd24d'; for (let z = p; z < q; z += d * .13) { const k = (z - p) / Math.max(1, q - p), h = 4 * k * (1 - k) * open; g.fillRect(z, -h - d * .07, d * .07, d * .13); g.fillRect(z + d * .065, h - d * .06, d * .07, d * .13); } g.strokeStyle = '#a96d00'; g.lineWidth = 2; for (const e of [p, q]) { g.beginPath(); g.roundRect(e - d * .13, -d * .16, d * .26, d * .32, d * .08); g.fill(); g.stroke(); } g.restore(); };
    if (f.kind === 'h' || f.kind === 'H') for (const o of f.kind === 'H' ? [-1, 0, 1] : [0]) rail(false, o); if (f.kind === 'v' || f.kind === 'H') for (const o of f.kind === 'H' ? [-1, 0, 1] : [0]) rail(true, o);
    if (f.kind === 'b' || f.kind === 'B' || f.kind === 'all') { const big = f.kind === 'b' ? 1.7 : f.kind === 'B' ? 2.8 : 7, n = f.kind === 'b' ? 14 : 24, q = (1 - (1 - Math.min(1, f.t * 3)) ** 2) * big * d; for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, c = Math.cos(a), s = Math.sin(a); g.strokeStyle = '#eef1fa'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + c * q * .72, y + s * q * .72); g.lineTo(x + c * q, y + s * q); g.stroke(); g.fillStyle = THREAD[i % 6]; g.beginPath(); g.arc(x + c * q, y + s * q, d * .09, 0, TAU); g.fill(); } }
    if (f.kind === 'spool') f.to.forEach((j, i) => { const [a, b] = cell(j), k = clamp(f.t * 6 - i * .06, 0, 1); if (!k) return; const mx = (x + a) / 2 + (b - y) * .22, my = (y + b) / 2 - (a - x) * .22, at = q => [(1 - q) * (1 - q) * x + 2 * q * (1 - q) * mx + q * q * a, (1 - q) * (1 - q) * y + 2 * q * (1 - q) * my + q * q * b]; for (const [c, w] of [[INK, 5], [THREAD[f.k], 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let q = .1; q <= k + .001; q += .1) g.lineTo(...at(q)); g.stroke(); } });
  }
  g.globalAlpha = 1; fx = fx.filter(f => f.t < .54);
  for (const s of sewing) { s.t += dt; const [x0, y0] = cell(s.r[0]), [x1, y1] = cell(s.r.at(-1)), k = Math.min(1, s.t / .12), a = clamp(1.9 - s.t * 6, 0, 1), dx = Math.sign(x1 - x0) * d * .3, dy = Math.sign(y1 - y0) * d * .3; g.globalAlpha = a; const ex = x0 - dx + (x1 - x0 + 2 * dx) * k, ey = y0 - dy + (y1 - y0 + 2 * dy) * k; for (const [c, w] of [[INK, 6], ['#fff', 3.4]]) { g.setLineDash([d * .2, d * .13]); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0 - dx, y0 - dy); g.lineTo(ex, ey); g.stroke(); } g.setLineDash([]); } g.globalAlpha = 1; sewing = sewing.filter(s => s.t < .32);
  for (const b of bits) { b.t += dt; b.vy += 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt; const x = ox + b.x * d, y = oy + b.y * d, l = d * .11; g.globalAlpha = clamp((b.end - b.t) * 5, 0, 1); g.strokeStyle = THREAD[b.k] || '#c59a62'; g.lineWidth = d * .05; g.beginPath(); g.moveTo(x - Math.cos(b.a) * l, y - Math.sin(b.a) * l); g.quadraticCurveTo(x + Math.sin(b.a) * l, y - Math.cos(b.a) * l, x + Math.cos(b.a) * l, y + Math.sin(b.a) * l); g.stroke(); } g.globalAlpha = 1; bits = bits.filter(b => b.t < b.end);
  for (const w of words) { w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t * 6), s = (w.small ? 20 : Math.min(38, d * .82)) * (.6 + .4 * k + Math.sin(k * Math.PI) * .15), y = oy + w.y * d - w.t * 16; g.globalAlpha = clamp((1.05 - w.t) * 4, 0, 1); g.font = w.small ? `700 ${s}px Gabarito, sans-serif` : `400 ${s}px Lily, cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; const half = g.measureText(w.s).width / 2 + 8, x = clamp(ox + w.x * d, half, W - half); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 8; g.strokeText(w.s, x, y); g.fillStyle = w.small ? '#ffd35a' : '#fff'; g.fillText(w.s, x, y); } g.globalAlpha = 1; words = words.filter(w => w.t < 1.05);
  for (const f of flyers) { f.t += dt * 2; const k = ease(Math.min(1, f.t)), [tx, ty] = tags[f.to] || [W / 2, 0], x = ox + f.x * d, y = oy + f.y * d; put(f.v, x + (tx - x) * k + Math.sin(k * Math.PI) * 30, y + (ty - y) * k, 1 - k * .45, k * 5); if (f.t >= 1 && shown[f.to] > 0) { shown[f.to]--; bump[f.to] = now; } } flyers = flyers.filter(f => f.t < 1);
}
function ring(i, c) { const [x, y] = cell(i), s = d * .47; g.lineWidth = 3.4; g.lineCap = 'butt'; g.strokeStyle = INK; g.beginPath(); g.roundRect(x - s, y - s, s * 2, s * 2, d * .16); g.stroke(); g.setLineDash([d * .16, d * .1]); g.lineDashOffset = -now * 14; g.strokeStyle = c; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
function draw(dt) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  holes.forEach((h, i) => { if (!h && !darned.has(i)) return; const c = h ? pic(`hole${h}${i % 3}`, 1.1, q => Art.hole(q, h > 1, i % 3)) : pic(`darn${i % 5}${i * 7 % 5}`, 1.1, q => Art.darn(q, i)), [x, y] = cell(i), s = d * 1.1; g.drawImage(c, x - s / 2, y - s / 2, s, s); });
  g.save(); g.beginPath(); game.off.forEach((o, i) => { if (!o) g.rect(ox + X(i) * d - .5, oy + Y(i) * d - (Y(i) ? .5 : d * .1), d + 1, d + (Y(i) ? 1 : d * .1 + .5)); }); g.clip();
  const all = [...V.values()], one = v => {
    let x = ox + (v.x + .5) * d, y = oy + (v.y + .5) * d, a = v.a || 0, s = v.s1, sx = 1, sy = 1; if (v.t === 'm') { g.save(); g.translate(x, y); g.scale(d * s, d * s); Art.moth(g, now + v.id); g.restore(); return; }
    if (v.squash && now - v.squash < .16) { const k = Math.sin((now - v.squash) / .16 * Math.PI); sy = 1 - k * .13; sx = 1 + k * .08; y += k * d * .05; } if (v.pop && now - v.pop < .3) s *= 1 + Math.sin((now - v.pop) / .3 * Math.PI) * .3; if (v.s === 'b' || v.t === 'o') s *= 1 + Math.sin(now * 4 + v.id) * .02; if (now - start0 < .5 && !calm.matches) s *= clamp((now - start0) * 5 - (v.x + v.y) * .1, 0, 1);
    if (hint && !step) for (const [n, m] of [[0, 1], [1, 0]]) if (v === viewAt(hint[n])) { const k = Math.max(0, Math.sin(now * 5)) * .13; x += (X(hint[m]) - X(hint[n])) * k * d; y += (Y(hint[m]) - Y(hint[n])) * k * d; } if (held?.v === v) { x += held.dx; y += held.dy; s *= 1.1; } put(v, x, y, s, a, sx, sy);
  };
  for (const v of all) if (!v.over && !v.out && held?.v !== v) one(v); g.restore(); for (const v of all) if (v.over || v.out || held?.v === v) one(v);
  if (sel >= 0) ring(sel, '#fff'); if (keys && cur >= 0) ring(cur, '#ffc21f'); drawScene(); drawTape(); drawFx(dt);
}
function tick(dt) {
  now += dt; let left = dt * (next ? 1.6 : 1); if (!step) for (const v of V.values()) v.over = false;
  while (left > 0 && (step || queue.length)) {
    if (!step) { step = queue.shift(); st = 0; step.len = start[step.t](step); } const use = Math.min(left, step.len - st); st += use; left -= use; during[step.t](step, Math.min(1, st / step.len), st);
    if (st >= step.len - 1e-6) { const s = step; step = null; finish[s.t]?.(s); if (!queue.length) { if (s.t === 'nope') { calmSince = now; for (const v of [s.va, s.vb]) if (v) { v.x = Math.round(v.x); v.y = Math.round(v.y); } if (next) { const [a, b] = next; next = null; move(a, b); } } else done(); } }
  }
  if (step?.t !== 'finale' && !ended) tape += (game.tape - tape) * Math.min(1, dt * 10);
  if (ended && !ended.shown && (ended.t -= dt) <= 0) card(); if (!step && !ended && !hint && now - calmSince > 8) { const m = game.moves(); hint = m.sort((a, b) => worth(b) - worth(a))[0]; }
  draw(dt);
}
const worth = ([a, b]) => { const c = game.copy(random(5)), n = c.score; c.finale = () => {}; c.swap(a, b); return c.score - n - c.left().holes * 25; };
let last = 0; function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!window.paused) tick(dt); requestAnimationFrame(frame); }

/* ---------- Fingers and keys ---------- */
const at = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, c = Math.floor((x - ox) / d), q = Math.floor((y - oy) / d); look = [clamp((x - W * .5) / W * 2, -1, 1), clamp((y - S.h * .4) / Hh * 2, -1, 1)]; return { x, y, i: c >= 0 && q >= 0 && c < game.W && q < game.H && !game.off[q * game.W + c] ? q * game.W + c : -1 }; };
cv.onpointerdown = e => {
  if (e.button || ended || held) return; wake(); keys = false; const p = at(e); calmSince = now; hint = null; if (p.i < 0) { sel = -1; return; } if (sel >= 0 && game.near(sel).includes(p.i)) { move(sel, p.i); sel = -1; return; }
  held = { id: e.pointerId, i: p.i, x: p.x, y: p.y, dx: 0, dy: 0, v: null, was: sel === p.i }; if (!step) { const v = viewAt(p.i); if (v && !v.tied && v.t !== 'k' && v.t !== 'm') held.v = v; } sel = p.i; try { cv.setPointerCapture(e.pointerId); } catch {}
};
cv.onpointermove = e => {
  const p = at(e); if (!held || held.id !== e.pointerId) return; const x = p.x - held.x, y = p.y - held.y, across = Math.abs(x) > Math.abs(y), n = across ? x : y; held.dx = across ? clamp(x, -d * .4, d * .4) : 0; held.dy = across ? 0 : clamp(y, -d * .4, d * .4);
  if (Math.abs(n) > d * .38) { const i = held.i, c = X(i) + (across ? Math.sign(x) : 0), r = Y(i) + (across ? 0 : Math.sign(y)), j = r * game.W + c; held = null; sel = -1; if (c >= 0 && r >= 0 && c < game.W && r < game.H && !game.off[j]) move(i, j); }
};
cv.onpointerup = cv.onpointercancel = e => { if (held?.id !== e.pointerId) return; if (held.was) sel = -1; held = null; };
cv.onkeydown = e => {
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.metaKey || e.ctrlKey || ended) return; if (!dir && !' h'.includes(e.key.toLowerCase()) && e.key !== 'Enter' && e.key !== 'Escape') return; e.preventDefault(); wake(); calmSince = now;
  if (e.key === 'Escape') { sel = -1; return; } if (e.key.toLowerCase() === 'h') { calmSince = -99; return; } keys = true; hint = null; if (cur < 0) { cur = game.off.findIndex((o, i) => !o && Y(i) >= (game.H >> 1) && X(i) >= (game.W >> 1)); tell(); return; }
  if (!dir) { sel = sel === cur ? -1 : cur; tell(); return; } let c = X(cur), r = Y(cur), j; do { c += dir[0]; r += dir[1]; j = r * game.W + c; } while (c >= 0 && r >= 0 && c < game.W && r < game.H && game.off[j]); if (c < 0 || r < 0 || c >= game.W || r >= game.H) return; if (sel >= 0) { move(sel, j); sel = -1; } cur = j; tell();
};
function tell() { const p = game.p[cur], n = !p ? 'empty' : p.t === 'b' ? `${Art.NAMES[p.k]}${p.s === 'b' ? ' pincushion' : p.s ? ' zip' : ''}${p.tied ? ', sewn on' : ''}` : { o: 'spool', c: 'thimble', k: 'knot', m: 'moth' }[p.t]; say(`${n[0].toUpperCase() + n.slice(1)}${game.hole[cur] ? ' on a hole' : ''}${sel === cur ? ', picked up' : ''}.`); }

/* ---------- Menu ---------- */
function mini(c, size, draw) { c.width = c.height = size * 3; const q = c.getContext('2d'); q.scale(3, 3); draw(q); return c; }
function menu() {
  $('list').replaceChildren(...CUSTOMERS.map((c, n) => {
    const box = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b'), row = document.createElement('div'); box.className = 'shop'; row.className = 'row'; b.textContent = c.who; p.append(b, ` ${c.about}`); const won = [0, 1, 2, 3, 4].filter(i => save.stars[n * 5 + i]).length;
    box.append(mini(document.createElement('canvas'), 64, q => { q.translate(32, 64); q.scale(.56, .56); Art.customer(q, c.who, { t: 1, look: [0, 0], happy: won === 5, cloth: c.cloth, done: won / 5 }); }), p, row);
    for (let i = 0; i < 5; i++) { const k = n * 5 + i, q = document.createElement('button'), s = save.stars[k] || 0; q.textContent = k + 1; q.setAttribute('aria-label', `Level ${k + 1}, ${LEVELS[k].t}${s ? `, ${s} of 3 gold buttons` : ''}`); if (k === save.at) q.setAttribute('aria-current', 'true'); const m = document.createElement('span'); m.innerHTML = s ? Art.gold(true).repeat(s) : ''; q.append(m); q.onclick = () => { wake(); begin(k); $('menu').close(); }; row.append(q); }
    return box;
  }));
  $('endless').textContent = `The button jar, endless${save.best ? `. Best ${save.best}` : ''}`; $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('menu').showModal(); $('menu').scrollTop = 0;
}
for (const li of document.querySelectorAll('#who li')) { const k = li.dataset.k, c = mini(document.createElement('canvas'), 48, q => { q.translate(24, 24); q.scale(44, 44); if (k === '1') Art.hole(q, false, 1); else Art.piece(q, { h: { t: 'b', k: 1, s: 'h' }, b: { t: 'b', k: 0, s: 'b' }, x: { t: 'b', k: 4, tied: true } }[k] || { t: k }); }), s = document.createElement('span'); s.append(...li.childNodes); li.append(c, s); }
$('menuB').onclick = menu; $('endless').onclick = () => { wake(); begin(LEVELS.length); $('menu').close(); }; $('restart').onclick = () => { wake(); begin(); $('menu').close(); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); wake(); $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; if (save.sound) sfx.made(0); };
$('menu').querySelector('.close').onclick = () => $('menu').close(); $('menu').onclick = e => { if (e.target === $('menu')) $('menu').close(); }; $('menu').onclose = () => cv.focus({ preventScroll: true });

begin(); new ResizeObserver(place).observe(cv); document.fonts?.ready.then(place); requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('debug')) window.play = { random, begin, move, tick, get game() { return game; }, get busy() { return !!(step || queue.length); }, cell };
