import { Game, W, H, WET, FUSE, RED, NAMES, at, xOf, yOf } from './engine.js';
import { STREETS, DISTRICTS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fmt = n => n.toLocaleString('en');
let save = { best: 0, far: 1, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('paint-the-town-red') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('paint-the-town-red', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, noise;
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function note(f, at = 0, len = .2, vol = .2, type = 'sine', to, dull) { if (!ac || !save.sound) return; const t = Math.max(ac.currentTime, ac.currentTime + at), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); let last = o; if (dull) { last = ac.createBiquadFilter(); last.type = 'lowpass'; last.frequency.value = dull; o.connect(last); } last.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
function hiss(f, len, vol, to = f, at = 0, type = 'bandpass') { if (!ac || !save.sound) return; const t = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(b).connect(g).connect(out); n.start(t, Math.random() * .5); n.stop(t + len); }
const pluck = (f, at, len = .25, vol = .16) => { note(f, at, len, vol, 'triangle'); note(f * 2, at, len * .5, vol * .3, 'square', 0, 2200); };
let rung = 0, rungAt = 0;
const SOUND = {
  drop: () => { note(190, 0, .09, .4, 'triangle', 110); note(1250, .01, .1, .05, 'square', 900); }, burst: e => { hiss(1500, .38, 1.1, 180, 0, 'lowpass'); note(130, 0, .22, .6, 'sine', 42); hiss(2600, .25, .25, 700, .06); },
  house: () => { const now = ac?.currentTime || 0; rung = now - rungAt < .5 ? rung + 1 : 0; rungAt = now; pluck(440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, rung)] / 12), rung * .05, .3, .12); }, scrub: () => { for (let i = 0; i < 3; i++) hiss(2600, .09, .25, 3800, i * .11); note(330, .3, .25, .15, 'triangle', 220); },
  item: () => [659, 831, 988, 1319].forEach((f, i) => pluck(f, i * .06, .2, .16)), kick: () => { note(240, 0, .1, .4, 'triangle', 420); hiss(1200, .08, .4); }, clunk: () => note(420, 0, .08, .15, 'square', 260, 1800),
  splat: e => { hiss(900, .2, .8, 300); [1, 1.26, 1.5, 2].forEach((m, i) => pluck(330 * m, .05 + i * .06, .18, .16)); if (e.last) [523, 659, 784, 1047].forEach((f, i) => pluck(f, .4 + i * .11, .3, .2)); }, umbrella: () => { hiss(700, .18, .7, 2200); note(500, 0, .15, .15, 'square', 250, 1600); },
  aim: () => note(780, 0, .3, .1, 'square', 1040, 2500), bump: () => { note(110, 0, .18, .6, 'triangle', 60); hiss(500, .1, .5); }, coat: () => { hiss(1500, .2, .6, 500); pluck(494, .08); pluck(659, .16); }, life: () => [523, 659, 784, 1047, 1319].forEach((f, i) => pluck(f, i * .09, .25, .2)),
  caught: e => { e.by === 'red' || e.by === 'blue' ? hiss(1200, .35, .9, 200, 0, 'lowpass') : hiss(800, .12, .8, 300); [587, 554, 523, 494, 466, 440].forEach((f, i) => note(f / 2, .25 + i * .12, .16, .13, 'sawtooth', 0, 1500)); }, clear: () => [440, 554, 659, 880, 659, 880, 1109].forEach((f, i) => pluck(f, .2 + i * .12, i === 6 ? .7 : .22, .2)),
  street: () => [440, 440, 659, 554].forEach((f, i) => pluck(f, .1 + [0, .24, .36, .6][i], .25, .15)), bird: () => { for (let i = 0; i < 3; i++) note(420, i * .16, .13, .14, 'sine', 330); }, over: () => [440, 415, 392, 370, 349, 330].forEach((f, i) => note(f / 2, i * .2, .28, .14, 'sawtooth', 0, 1400)), return: () => note(700, 0, .5, .12, 'sawtooth', 500, 2400)
};
/* A sly habanera in A minor. It turns to major and hurries for the last houses. */
const n = k => 220 * 2 ** (k / 12), ROOTS = [0, 0, 0, 0, -5, -5, 0, 0], TUNE = [12, null, 11, 10, null, 9, 8, null, 7, null, null, 7, 8, 7, 5, null, 4, null, 5, 7, null, 5, 4, null, 3, null, 0, 3, 7, null, null, null, 12, null, 11, 10, null, 9, 8, 7, 8, null, 7, 5, null, 4, 5, null, 8, 7, 5, 4, null, 2, -1, null, 0, null, 7, null, 0, null, null, null];
let beat = 0, nextAt = 0;
function band() {
  if (!ac || !save.sound) return; const now = ac.currentTime; if (nextAt < now) nextAt = now + .05; const last = g.grey <= 4, step = last ? .125 : .15;
  while (nextAt < now + .12) { const t = nextAt - now, i = beat++ % 64, root = ROOTS[i >> 3], s = i % 8, third = last ? 4 : 3; // bass: long, short, long, long
    if (s === 0) note(n(root - 12), t, .3, .22, 'triangle'); if (s === 3) note(n(root - 5), t, .16, .15, 'triangle'); if (s === 4) note(n(root - 5), t, .2, .17, 'triangle'); if (s === 6) note(n(root + third - 12), t, .2, .17, 'triangle'); if (s === 3 || s === 6) { note(n(root + 12 + (root ? 4 : third)), t, .05, .028, 'square', 0, 1800); hiss(5200, .04, .07, 5200, t); }
    let m = TUNE[i]; if (m !== null) { if (last && (m === 3 || m === 8)) m++; note(n(m), t, step * 1.6, .05, 'square', 0, 1300); note(n(m) * 1.004, t, step * 1.5, .035, 'sawtooth', 0, 1700); } nextAt += step; }
}

/* ---------- The screen ---------- */
const cv = $('view'), c = cv.getContext('2d'), SIDE = .8, TOP = 1, WIDE = W + .6, TALL = H + .8;
let g = new Game(), mode = 'menu', from = 1, u = 20, dpr = 1, ground, stain, sprites = new Map(), dressed, drips = [], stamps = [], pops = [], dancers = [], pop = new Map(), clock = 0, walk = 0, shake = 0, told = new Set();
const sheet = (w, h) => { const l = document.createElement('canvas'); l.width = Math.max(1, Math.round(w)); l.height = Math.max(1, Math.round(h)); return l; };
function size() { dpr = Math.min(3, devicePixelRatio || 1); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; u = Math.max(4, Math.floor(Math.min(cv.width / WIDE, cv.height / TALL))); dressed = null; button(); }
function dress() {
  const D = g.district; dressed = g.ground; sprites.clear(); ground = sheet(WIDE * u, TALL * u); const k = ground.getContext('2d'); k.fillStyle = D.rim; k.beginPath(); k.roundRect(0, 0, ground.width, ground.height, u * .35); k.fill(); k.setTransform(u, 0, 0, u, SIDE * u, TOP * u); k.save(); k.beginPath(); k.rect(-.5, -.5, W, H); k.clip(); art.road(k, D, W, H, g.ground); k.restore();
  stain = sheet(W * u, H * u); for (const s of stamps) stamp(s); document.documentElement.style.setProperty('--page', D.page); document.querySelector('meta[name=theme-color]').content = D.page;
}
function sprite(key, draw) { let s = sprites.get(key); if (!s) { s = sheet(1.2 * u, 1.6 * u); const k = s.getContext('2d'); k.setTransform(u, 0, 0, u, .6 * u, u); draw(k); sprites.set(key, s); } return s; }
const put = (s, x, y) => c.drawImage(s, (x - .6) * u, (y - 1) * u);
function stamp({ x, y, paint, seed }) { const k = stain.getContext('2d'), r = art.seeded(seed); k.setTransform(u, 0, 0, u, u / 2, u / 2); k.fillStyle = art.PAINT[paint][0]; k.globalAlpha = .5; k.beginPath(); for (let i = 0; i < 5; i++) { const s = .16 + r() * .2, a = x + (r() - .5) * .6, b = y + (r() - .5) * .6; k.moveTo(a + s, b); k.arc(a, b, s, 0, 7); } for (let i = 0; i < 6; i++) { const s = .03 + r() * .05, a = x + (r() - .5) * 1.1, b = y + (r() - .5) * 1.1; k.moveTo(a + s, b); k.arc(a, b, s, 0, 7); } k.fill(); k.globalAlpha = 1; }
const say = t => { $('msg').textContent = t; };
const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
function hud() { const left = g.grey, free = g.me.max - g.tins.filter(t => t.by.me).length; set('score', fmt(g.score)); set('street', `${g.street}. ${g.level.name}`); set('left', left ? left === 1 ? '1 house left' : left + ' houses left' : 'All red!'); set('lives', String(g.lives)); set('free', String(free)); $('drop').classList.toggle('none', free < 1 && mode === 'play'); }
function button() { const l = $('dropC'), k = l.getContext('2d'), s = l.clientWidth || 94; l.width = l.height = s * dpr; k.scale(s * dpr, s * dpr); art.tin(k, .5, .55, .8, 1); }

const drip = (x, y, paint, force, up = .5) => { const a = Math.random() * 6.283, v = force * (.3 + Math.random()); drips.push({ x, y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: force * up * (.5 + Math.random()), r: .04 + Math.random() * .07, paint, life: 1.2 }); };
const GOODS = { tin: g => `An extra tin. You can have ${g.me.max} out at once.`, reach: () => 'Runnier paint. It goes one square further.', skates: () => 'Skates. You are faster now.', boots: () => 'Boots. Walk into a tin to kick it.', coat: () => 'A raincoat. It saves you once.', cake: () => 'Cake! 200 points.' };
const MEET = { r: 'Raccoons scrub your houses grey again.', a: 'Armadillos roll at you in a straight line.', h: 'The heron’s umbrella takes one splash.', p: 'Pigeons fly over everything but houses.', P: 'The peacock wants this street blue. Splash him three times.' };
function hear(e) {
  SOUND[e.type]?.(e);
  if (e.type === 'street') { drips = []; stamps = []; dancers = []; pop.clear(); dressed = null; save.far = Math.max(save.far, Math.min(STREETS.length, g.street)); keep(); }
  if (e.type === 'go') { beat = 0; const fresh = [...new Set(g.level.crew)].find(k => MEET[k] && !told.has(k)); if (fresh) { told.add(fresh); say(MEET[fresh]); } else if (g.street === 1) say('Drop a tin next to a grey house, then get around a corner.'); else if (g.street % 16 === 5) say('Paint flies over the canal.'); else if (g.street % 16 === 9) say('Tins roll down steep streets.'); else say(''); }
  if (e.type === 'burst') { for (const [x, y] of e.cells) { const s = { x, y, paint: e.paint, seed: Math.random() * 1e9 | 0 }; stamps.push(s); if (stain && dressed === g.ground) stamp(s); if (!calm) for (let i = 0; i < 3; i++) drip(x, y, e.paint, 2.2); } shake = Math.max(shake, .16); }
  if (e.type === 'crate') for (let i = 0; i < 7; i++) { drip(e.x, e.y, 0, 2.4, 1); }
  if (e.type === 'house') { pop.set(at(e.x, e.y), .4); } if (e.type === 'scrub') { pop.set(at(e.x, e.y), .3); say('A raccoon has scrubbed a house.'); }
  if (e.type === 'item') { pops.push({ x: e.x, y: e.y, t: 1, s: fmt(e.points) }); say(GOODS[e.got](g)); }
  if (e.type === 'umbrella') say('There goes the umbrella.');
  if (e.type === 'splat') { dancers.push({ ...e, t: 0 }); if (e.points) pops.push({ x: e.x, y: e.y - .4, t: 1.2, s: fmt(e.points) }); say(e.kind === 'P' ? e.last ? 'The peacock goes home in a huff.' : 'The peacock needs a bath. He will be back.' : `That ${NAMES[e.kind]} looks better already.`); }
  if (e.type === 'coat') { say('The raincoat saved you.'); for (let i = 0; i < 12; i++) drip(e.x, e.y, 1, 3, 1); } if (e.type === 'life') say('You get an extra life.');
  if (e.type === 'caught') { say(e.by === 'red' ? 'That was your own paint.' : e.by === 'blue' ? 'You are blue all over.' : e.by === 'a' ? 'Flattened by an armadillo.' : `The ${NAMES[e.by]} got you.`); shake = .3; }
  if (e.type === 'back') say(g.lives === 1 ? 'Last life. Be careful.' : `${g.lives} lives left.`); if (e.type === 'bird') say(e.first ? 'You are taking your time. Here come the pigeons.' : 'Another pigeon.'); if (e.type === 'return') say('The peacock is back.');
  if (e.type === 'clear') say(e.bonus ? `The whole street is red. ${fmt(e.bonus)} points for being quick.` : 'The whole street is red.');
  if (e.type === 'over') { const record = g.score > save.best; save.best = Math.max(save.best, g.score); keep(); mode = 'over'; from = Math.floor((Math.min(STREETS.length, g.street) - 1) / 4) * 4 + 1; panel(record ? 'A new best score' : 'Washed out', `You made ${fmt(g.score)} points and got to street ${g.street}, ${g.level.name}.${record ? '' : ` Your best is ${fmt(save.best)}.`}`, 'Play again'); say(''); }
}

/* ---------- Drawing ---------- */
function draw() {
  if (dressed !== g.ground) dress(); const D = g.district, ox = Math.round((cv.width - WIDE * u) / 2), oy = Math.round((cv.height - TALL * u) / 2), jig = shake > 0 && !calm ? shake * u * .3 : 0, m = g.me;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.save(); c.translate(ox + Math.round(Math.sin(clock * 70) * jig), oy + Math.round(Math.cos(clock * 53) * jig)); c.drawImage(ground, 0, 0); c.translate(SIDE * u, TOP * u);
  c.save(); c.scale(u, u); if (D.water) art.ripples(c, D, W, H, g.ground, calm ? 0 : clock); c.restore(); c.drawImage(stain, -u / 2, -u / 2); c.save(); c.scale(u, u);
  for (const t of g.tins) { const { arms } = g.splash(Math.round(t.x), Math.round(t.y), t.reach); c.fillStyle = '#fff'; c.strokeStyle = art.PAINT[t.paint][1]; c.lineWidth = .035; [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b], d) => { for (let i = 1; i <= arms[d]; i++) for (const q of [-.25, .25]) { const s = .055 + .03 * Math.max(0, Math.sin(clock * 9 - i * 1.4 - q * 2)); c.beginPath(); c.arc(Math.round(t.x) + a * (i + q), Math.round(t.y) + b * (i + q), s, 0, 7); c.fill(); c.stroke(); } }); } // shows where the paint will go
  for (const [k, item] of g.items) art.good(c, item, xOf(k), yOf(k) + (calm ? 0 : Math.sin(clock * 3 + k) * .04), .95);
  for (const b of g.blasts) art.wave(c, b, WET); c.restore();

  const list = []; for (const [k, h] of g.houses) list.push([h.y - .02, () => { const s = sprite('h' + h.look + h.paint, q => art.house(q, D, h.look, h.paint)), p = pop.get(k) || 0; if (p > 0 && !calm) { c.save(); c.translate(h.x * u, (h.y + .45) * u); const j = Math.sin(p * 22) * p * .35; c.scale(1 - j, 1 + j); c.drawImage(s, -.6 * u, -1.45 * u); c.restore(); } else put(s, h.x, h.y); }]);
  g.ground.forEach((t, k) => { if (t === 'o') list.push([yOf(k), () => put(sprite('o', q => art.statue(q, D)), xOf(k), yOf(k))]); }); for (const k of g.crates.keys()) list.push([yOf(k) - .01, () => put(sprite('c' + k % 2, q => art.crate(q, D, k)), xOf(k), yOf(k))]);
  const unit = f => { c.save(); c.scale(u, u); f(); c.restore(); }; for (const t of g.tins) list.push([t.y, () => unit(() => art.tin(c, t.x, t.y - Math.max(0, .12 - t.age) * 4, .98, t.paint, { t: t.t, clock: calm ? 0 : clock }))]);
  for (const e of g.crew) if (e.mode !== 'bath' && !(e.safe > 0 && Math.floor(clock * 12) % 2)) list.push([e.y + (e.kind === 'p' ? .6 : .01), () => unit(() => art.rival(c, e.kind, e.x, e.y - .1, 1.02, { face: e.face, t: clock * (e.mode === 'charge' ? 16 : 10) + e.id * 2, going: e.going && g.state !== 'ready', mode: e.mode, umbrella: e.umbrella }))]);
  if (g.state !== 'over' && !(m.safe > 0 && g.state === 'play' && Math.floor(clock * 10) % 2)) list.push([m.y + .02, () => unit(() => { const hit = g.state === 'hit', wet = hit && (g.hitBy === 'red' || g.hitBy === 'blue'); art.carmine(c, m.x, m.y - .1, 1.06, { face: hit || g.state === 'clear' ? 1 : m.face, t: g.state === 'clear' ? clock * 14 : m.going ? walk : clock * 10, going: m.going && !hit, coat: m.coat, sad: hit ? 1 : 0, cheer: g.state === 'clear' ? 1 : 0, wet: wet ? art.PAINT[g.hitBy === 'red' ? 1 : 2][0] : null }); })]);
  list.sort((a, b) => a[0] - b[0]); for (const [, f] of list) f();

  c.save(); c.scale(u, u);
  if (g.state === 'play' && g.grey <= 4) for (const h of g.houses.values()) if (h.paint !== RED) { const y = h.y - 1.15 - (calm ? 0 : Math.abs(Math.sin(clock * 5)) * .16); c.fillStyle = '#ffd23f'; c.strokeStyle = '#22242c'; c.lineWidth = .06; c.lineJoin = 'round'; c.beginPath(); c.moveTo(h.x - .2, y); c.lineTo(h.x + .2, y); c.lineTo(h.x, y + .26); c.closePath(); c.stroke(); c.fill(); }
  for (const d of dancers) { const k = Math.min(1, d.t * 5), y = d.y - .1 - Math.abs(Math.sin(d.t * 7)) * .35; c.globalAlpha = Math.min(1, (1.5 - d.t) * 3); art.rival(c, d.kind, d.x, y, .8 + k * .4, { face: Math.floor(d.t * 5) % 2 ? 1 : -1, t: d.t * 20, wet: d.paint }); c.globalAlpha = 1; }
  for (const d of drips) { c.fillStyle = d.paint ? art.PAINT[d.paint][d.r > .08 ? 0 : 1] : `hsl(${D.crateCol[0]} ${D.crateCol[1]}% ${D.crateCol[2] - (d.r > .07 ? 0 : 16)}%)`; c.beginPath(); if (d.paint) c.arc(d.x, d.y - d.z, d.r, 0, 7); else c.rect(d.x - d.r, d.y - d.z - d.r, d.r * 2.2, d.r * 1.4); c.fill(); }
  for (const p of pops) label(p.s, Math.max(.3, Math.min(W - 1.3, p.x)), p.y - (1 - p.t) * .9, .62, Math.min(1, p.t * 3));
  if (g.state === 'ready' && mode === 'play') { label(g.level.name, W / 2 - .5, 4.6, Math.min(1.25, 15 / g.level.name.length), 1); label(`Street ${g.street}, ${D.name}`, W / 2 - .5, 5.75, .58, 1); }
  if (g.state === 'clear') label('All red!', W / 2 - .5, 5, 1.5, 1); c.restore(); c.restore();
}
function label(s, x, y, k, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(k / 20, k / 20); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '400 20px Modak, Impact, sans-serif'; c.strokeStyle = '#22242c'; c.lineWidth = 6; c.strokeText(s, 0, 0); c.fillStyle = '#fff'; c.fillText(s, 0, 0); c.restore(); }

function cast() { // on the menu: Carmine walks past a row of grey houses, and they turn red behind him
  const l = $('cast'), k = l.getContext('2d'), w = l.clientWidth, h = l.clientHeight; if (!w || !h) return; if (l.width !== Math.round(w * dpr)) { l.width = Math.round(w * dpr); l.height = Math.round(h * dpr); }
  const s = h / 2.05, long = w / s, T = calm ? long * .62 : clock * 1.25 % (long + 7), D = DISTRICTS[0]; k.setTransform(s * dpr, 0, 0, s * dpr, 0, 0); k.fillStyle = '#d9dade'; k.fillRect(0, 0, long + 1, 3); k.fillStyle = '#c2c5cc'; k.fillRect(0, 1.36, long + 1, 1); const last = Math.min(1, Math.max(0, (long + 6.2 - T) * 2));
  for (let i = 0; i * 1.02 < long + .5; i++) { const x = .5 + i * 1.02 + (long % 1.02 - 1.02) / 2, red = T - 1.5 > x && last > 0; k.save(); k.translate(x, 1.02); art.house(k, D, (i * 5 + 1) % 6, red ? 1 : 0); k.restore(); }
  if (T - .9 < long + 1) { art.tin(k, T - 1.35, 1.62, .55, 1, { t: 1, clock }); art.carmine(k, T - .5, 1.52, .98, { face: 0, t: clock * 13, going: !calm }); }
}

/* ---------- The loop ---------- */
let last = 0;
function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); requestAnimationFrame(frame); }
function tick(dt) {
  if (mode !== 'pause') clock += dt;
  if (mode === 'play') { const parts = Math.ceil(dt / .017); for (let i = 0; i < parts; i++) g.step(dt / parts); if (g.me.going) walk += dt * (13 + g.me.skates * 1.5); if (g.state === 'play') band(); }
  while (g.events.length) { const e = g.events.shift(); if (e.type === 'caught') g.hitBy = e.by; hear(e); }
  if (mode !== 'pause') { shake = Math.max(0, shake - dt); for (const [k, t] of pop) t > dt ? pop.set(k, t - dt) : pop.delete(k); for (const d of drips) { d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 9 * dt; d.life -= dt; if (d.z < 0) d.life = 0; } drips = drips.filter(d => d.life > 0); for (const p of pops) p.t -= dt * .9; pops = pops.filter(p => p.t > 0); for (const d of dancers) d.t += dt; dancers = dancers.filter(d => d.t < 1.5); }
  hud(); draw(); if (!$('panel').hidden) cast();
}

/* ---------- Menus ---------- */
function panel(title, text, go, focus = true) {
  $('panel').hidden = false; $('panelT').textContent = title; $('panelP').textContent = text; $('go').textContent = go; $('pause').disabled = true; letGo();
  const box = $('from'), top = Math.floor((save.far - 1) / 4); box.replaceChildren(); box.hidden = mode === 'pause' || top < 1; if (from > top * 4 + 1) from = top * 4 + 1;
  for (let i = 0; i <= top; i++) { const b = document.createElement('button'); b.textContent = DISTRICTS[i].name; b.setAttribute('aria-pressed', from === i * 4 + 1); b.onclick = () => { from = i * 4 + 1; for (const [j, e] of [...box.children].entries()) e.setAttribute('aria-pressed', j === i); if (mode === 'menu') { g = new Game({ street: from }); g.events = []; } }; box.append(b); }
  if (focus) $('panelT').focus({ preventScroll: true });
}
function begin() {
  audio(); $('panel').hidden = true; $('pause').disabled = false; if (document.activeElement !== document.body) document.activeElement.blur(); if (mode === 'pause') { mode = 'play'; return; }
  g = new Game({ street: from }); mode = 'play'; drips = []; pops = []; dancers = []; told = new Set(); say(matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to walk. The button drops a tin.' : 'Walk with the arrow keys, drop tins with space.');
}
function pause() { if (mode !== 'play') return; mode = 'pause'; panel('Paused', 'The paint is waiting. So is the council.', 'Carry on'); }
$('go').onclick = begin; $('pause').onclick = pause;
const mute = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); mute(); audio(); };
$('helpB').onclick = () => { $('help').showModal(); for (const l of document.querySelectorAll('#help li canvas')) { l.width = l.height = 58 * dpr; const k = l.getContext('2d'); k.scale(58 * dpr / 1.3, 58 * dpr / 1.3); if (l.dataset.good) art.good(k, l.dataset.good, .65, .65, 1.4); else art.rival(k, l.dataset.rival, l.dataset.rival === 'h' ? .62 : .64, l.dataset.rival === 'h' ? .82 : .74, l.dataset.rival === 'h' ? .84 : 1.05, { going: false, umbrella: true, t: 1 }); } };
document.querySelector('.close').onclick = () => $('help').close(); $('help').onclick = e => { if (e.target === $('help')) $('help').close(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend(); } else if (ac) ac.resume(); });

/* ---------- Steering: a thumb stick that appears wherever the thumb lands ---------- */
const stick = $('stick'), LEASH = 34; let thumb = null;
const drop = () => { if (mode === 'play') g.drop(); };
function letGo() { thumb = null; stick.hidden = true; g.me.hold = g.me.hold2 = null; }
function place() { stick.style.left = thumb.x + 'px'; stick.style.top = thumb.y + 'px'; stick.firstChild.style.transform = `translate(${thumb.dx}px, ${thumb.dy}px)`; }
$('drop').addEventListener('pointerdown', e => { e.preventDefault(); $('drop').classList.add('down'); drop(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('drop').addEventListener(t, () => $('drop').classList.remove('down')); $('drop').addEventListener('click', e => { if (e.detail === 0) drop(); }); // a click without a pointer comes from a keyboard or a screen reader
addEventListener('pointerdown', e => { if (mode !== 'play' || e.target.closest('button, a, dialog, #panel') || (e.pointerType === 'mouse' && e.button)) return; if (thumb) { drop(); return; } thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: performance.now(), far: 0 }; stick.hidden = false; place(); });
addEventListener('pointermove', e => {
  if (!thumb || e.pointerId !== thumb.id) return; let x = e.clientX - thumb.x, y = e.clientY - thumb.y; const d = Math.hypot(x, y); thumb.far = Math.max(thumb.far, d); if (d > LEASH) { const k = 1 - LEASH / d; thumb.x += x * k; thumb.y += y * k; x -= x * k; y -= y * k; } thumb.dx = x; thumb.dy = y; place(); if (d < 9) { g.me.hold = g.me.hold2 = null; return; }
  const h = x > 0 ? 0 : 2, v = y > 0 ? 1 : 3, a = Math.abs(x), b = Math.abs(y), side = g.me.hold === null ? a > b : g.me.hold % 2 ? a > b * 1.2 : a * 1.2 > b; g.me.hold = side ? h : v; g.me.hold2 = Math.min(a, b) > Math.max(a, b) * .4 ? side ? v : h : null;
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (thumb?.id !== e.pointerId) return; const tap = t === 'pointerup' && thumb.far < 7 && performance.now() - thumb.at < 220; letGo(); if (tap) drop(); });
const KEYS = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3, KeyD: 0, KeyS: 1, KeyA: 2, KeyW: 3 }; let down = [];
const steer = () => { g.me.hold = down[0] ?? null; g.me.hold2 = down.find(d => d % 2 !== down[0] % 2) ?? null; };
addEventListener('keydown', e => {
  if ($('help').open || e.metaKey || e.ctrlKey || e.altKey) return; const d = KEYS[e.code]; if (d !== undefined && mode === 'play') { e.preventDefault(); if (!e.repeat) { down = [d, ...down.filter(q => q !== d)]; steer(); } return; }
  if (e.code === 'Space' && mode === 'play' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) drop(); } else if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'play') pause(); else if ((e.code === 'Enter' || e.code === 'KeyP' || e.code === 'Space') && mode !== 'play' && !e.repeat && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); begin(); }
});
addEventListener('keyup', e => { const d = KEYS[e.code]; if (d !== undefined && down.includes(d)) { down = down.filter(q => q !== d); if (mode === 'play') steer(); } }); addEventListener('blur', () => { down = []; letGo(); });

new ResizeObserver(size).observe($('stage')); mute(); size(); g.events = [];
panel('Too grey for Carmine', 'Drop paint tins, run for cover and turn every house in town red.', 'Start', false);
if (/[?&]test/.test(location.search)) window.game = { get g() { return g; }, set g(v) { g = v; }, Game, art, tick, begin, set mode(m) { mode = m; }, hide: () => { $('panel').hidden = true; } }; // for checks: step the clock by hand
else requestAnimationFrame(frame);
