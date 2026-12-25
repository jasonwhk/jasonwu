import { Game, DIRS, W, H, HUSH, BLAST } from './engine.js';
import { LEVELS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, fmt = n => n.toLocaleString('en');
let save = { best: 0, far: 1, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('keep-it-down') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('keep-it-down', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, noise;
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function note(f, at = 0, len = .2, vol = .2, type = 'sine', to, dull) { if (!ac || !save.sound) return; const t = Math.max(ac.currentTime, ac.currentTime + at), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); let last = o; if (dull) { last = ac.createBiquadFilter(); last.type = 'lowpass'; last.frequency.value = dull; o.connect(last); } last.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
function hiss(f, len, vol, to = f, at = 0, q = 1) { if (!ac || !save.sound) return; const t = Math.max(ac.currentTime, ac.currentTime + at), n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(b).connect(g).connect(out); n.start(t, Math.random() * .5); n.stop(t + len); }
const chime = (fs, gap, len, vol = .18, type = 'triangle') => fs.forEach((f, i) => note(f, i * gap, len, vol, type));
const SOUND = {
  dig: () => { hiss(420 + Math.random() * 200, .1, .5, 220); note(95 + Math.random() * 20, 0, .08, .2, 'triangle', 60); }, shh: () => hiss(5200, .2, .55, 3600, 0, .7), hushed: e => note(520 - e.n * 70, 0, .16, .2, 'sine', 420 - e.n * 70),
  sleep: () => { chime([523, 440, 349, 262], .1, .3, .16, 'sine'); hiss(300, .5, .4, 180, .45); }, wobble: () => { for (let i = 0; i < 4; i++) note(110 + (i % 2) * 25, i * .1, .08, .3, 'triangle'); }, fall: () => note(700, 0, .5, .12, 'sine', 160), bonk: () => { note(240, 0, .14, .4, 'square', 90, 900); hiss(800, .08, .6); },
  land: e => { hiss(260, .3, 1.2, 90); note(70, 0, .3, .6, 'triangle', 35); if (e.n) chime([392, 494, 587, 784, 988].slice(0, e.n + 2), .08, .25); }, puff: () => note(180, 0, .7, .12, 'sawtooth', 420, 900), blast: () => { for (const f of [233, 294, 349]) note(f, 0, .5, .16, 'sawtooth', f * .97, 2600); },
  opal: e => chime(e.all ? [784, 988, 1175, 1568, 1976] : [1175, 1568], .07, .25, .16), snack: () => chime([523, 659, 784, 1047], .07, .22), served: () => note(1047, 0, .4, .14, 'sine'), life: () => chime([523, 659, 784, 1047, 1319], .09, .3), emerge: () => note(150, 0, .4, .25, 'triangle', 320), burrow: () => hiss(300, .12, .22, 160),
  caught: () => { chime([784, 740, 698, 659, 622], .12, .2, .14, 'square'); hiss(2500, .4, .6, 5000); }, clear: () => chime([392, 330, 262, 330, 262, 196], .28, .7, .15, 'sine'), over: () => chime([330, 294, 262, 196], .28, .4, .18), left: () => chime([392, 330], .12, .2)
};
/* The band. Every kind of neighbour plays its own part, so the music thins out as they fall asleep. Whoever is in the earth sounds muffled. */
const hz = k => 196 * 2 ** (k / 12), BASS = [0, 0, 0, 0, 5, 5, 0, 0], TUNE = [0, null, 3, 5, null, 5, 7, null, 10, null, 7, 5, null, 3, 5, null, 0, null, 3, 5, null, 5, 7, 8, 7, 5, 3, null, 0, null, null, null], PIPES = [12, null, 12, 15, null, null, 12, null, 10, null, 7, null, 10, null, null, null];
let beat = 0, next = 0;
function band() {
  if (!ac || !save.sound) return; const now = ac.currentTime; if (next < now) next = now + .05;
  const part = kind => { const all = g.foes.filter(f => f.kind === kind && f.state !== 'sleep' && f.state !== 'flat' && !f.hush); return all.length ? all.some(f => f.state !== 'sneak') ? 2 : 1 : 0; }, mole = part('mole'), frog = part('frog'), echidna = part('echidna'), pace = g.leaving > 9 || g.time > 60 ? .115 : .145;
  while (next < now + .12) {
    const at = next - now, i = beat++ % 32, root = BASS[Math.floor(beat % 64 / 8)] || 0;
    if (mole) { const d = mole > 1 ? 0 : 200, v = mole > 1 ? 1 : .7; if (i % 8 === 0 || i % 8 === 3 || i % 16 === 14) note(130, at, .16, .42 * v, 'sine', 45, d); if (i % 8 === 4) mole > 1 ? hiss(1900, .11, .4, 1200, at) : note(180, at, .1, .2, 'triangle', 120, 300); if (i % 2 === 0 && mole > 1) hiss(8000, .035, .16, 8000, at); }
    if (frog && TUNE[i] !== null) note(hz(TUNE[i] + root) * 2, at, pace * 1.3, .055, 'sawtooth', 0, frog > 1 ? 2300 : 420);
    if (echidna) { if (i % 8 === 0) for (const k of [0, 7]) note(hz(k), at, pace * 8.6, .035, 'sawtooth', 0, echidna > 1 ? 1300 : 300); const p = PIPES[i % 16]; if (p !== null) note(hz(p + root) * 2, at, pace * 1.7, .03, 'square', 0, echidna > 1 ? 3000 : 400); }
    if ((mole || frog || echidna) && i % 4 === 0) note(hz(root + (i % 8 ? 7 : 0)) / 2, at, pace * 3, .16, 'triangle'); next += pace;
  }
}
let cricket = 0;
function crickets(dt) { if ((cricket -= dt) > 0) return; cricket = .9 + Math.random() * .8; for (let i = 0; i < 3; i++) note(4300, i * .06, .04, .035, 'sine'); }

/* ---------- The screen ---------- */
const cv = $('view'), c = cv.getContext('2d');
let g = new Game(), mode = 'menu', from = 1, u = 20, dpr = 1, wide = 0, high = 0, ox = 0, oy = 0, earth, backdrop, dressed = '', place, bits = [], pops = [], notes = [], clock = 0, walk = 0, shake = 0, black = 0, told = new Set();
function size() { dpr = Math.min(3, devicePixelRatio || 1); wide = cv.clientWidth; high = cv.clientHeight; cv.width = Math.round(wide * dpr); cv.height = Math.round(high * dpr); u = Math.max(4, Math.floor(Math.min(cv.width / W, cv.height / (H - .5 + art.SKY)))); ox = Math.round((cv.width - W * u) / 2 + u / 2); oy = Math.round(cv.height - (H - .5) * u); dressed = ''; lives(); draw(); }
function dress() {
  dressed = g.night + '/' + g.level.name; place = art.PLACES[Math.floor((g.night - 1) / 3) % art.PLACES.length]; earth = art.ground(place, g.night, u); art.tunnels(earth, u, g, place);
  backdrop = document.createElement('canvas'); backdrop.width = cv.width; backdrop.height = cv.height; const k = backdrop.getContext('2d'); k.translate(ox, oy); k.scale(u, u); const x0 = -ox / u, x1 = x0 + cv.width / u; art.sky(k, place, x0, x1, -oy / u); k.fillStyle = place.page; k.fillRect(x0, .5, x1 - x0, H); k.fillStyle = place.grass; k.fillRect(x0, .5, x1 - x0, .12);
  k.fillStyle = place.hole; k.fillRect(-.5, .55, W, H); k.globalAlpha = .1; place.earth.forEach((col, i) => { k.fillStyle = col; k.fillRect(-.5, .5 + i * 3.5, W, 3.5); }); k.globalAlpha = 1; art.bedroom(k, g.home.x, g.home.y);
  for (const p of ['page', 'edge']) document.documentElement.style.setProperty('--' + p, place[p]); document.querySelector('meta[name=theme-color]').content = place.page;
}
function lives() { const l = $('lives'), k = l.getContext('2d'), n = Math.min(6, g.lives - (mode === 'menu' || mode === 'over' ? 0 : 1)); l.width = l.clientWidth * dpr; l.height = l.clientHeight * dpr; const s = l.height * .98; for (let i = 0; i < n; i++) art.cup(k, s * (.42 + i * .95), l.height * .6, s); l.setAttribute('aria-label', n === 1 ? '1 cup of tea left' : n + ' cups of tea left'); }
const say = t => { $('msg').textContent = t; };
function hud() { const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; set('score', fmt(g.score)); set('best', fmt(Math.max(save.best, g.score))); set('nightN', 'Night ' + g.night); set('night', g.level.name); }

function crumbs(x, y, many, force, cols) { for (let i = 0; i < many; i++) { const a = Math.random() * 6.283, v = force * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - force * .4, r: .04 + Math.random() * .08, f: cols[i % cols.length], life: .5 + Math.random() * .5 }); } }
const soil = y => [place.earth[Math.max(0, Math.min(3, Math.floor((y - .5) / 3.5)))]], pop = (e, s) => pops.push({ x: e.x, y: e.y, t: 1, s });
const NAME = { mole: 'The mole', frog: 'The frog', echidna: 'The echidna' }, INTRO = { mole: 'Moles sneak through the earth.', frog: 'Frogs blast sideways through earth.', echidna: 'Echidnas dig straight towards you.' };
function hear(e) {
  SOUND[e.type]?.(e);
  if (e.type === 'dig') crumbs(e.x, e.y, 5, 2.2, soil(e.y)); if (e.type === 'burrow') crumbs(e.x, e.y, 4, 1.8, soil(e.y));
  if (e.type === 'sleep') { pop(e, fmt(e.points)); say(`${NAME[e.kind]} is fast asleep.`); } if (e.type === 'opal') { pop(e, fmt(e.points)); say(e.all ? 'Every opal! A bonus for that.' : 'An opal.'); }
  if (e.type === 'land') { shake = .3; crumbs(e.x, e.y + .2, 16, 4, ['#8c86a6', '#564f6b', '#c4bfd6']); if (e.n) { pop(e, fmt(e.points)); say(e.n > 1 ? `${e.n} at once!` : 'Bonk.'); } }
  if (e.type === 'served') say(`${{ toast: 'Toast', carrot: 'A carrot', cocoa: 'Cocoa', cheese: 'Cheese', pie: 'A pie', pudding: 'Pudding' }[e.name]} for ${fmt(e.points)} points, in the bedroom.`); if (e.type === 'snack') { pop(e, fmt(e.points)); say('Delicious.'); }
  if (e.type === 'life') { say('An extra cup of tea.'); lives(); } if (e.type === 'leave') say(`${NAME[e.kind]} is going home.`); if (e.type === 'left') say(`${NAME[e.kind]} has gone home.`);
  if (e.type === 'caught') { shake = .4; say({ rock: 'That one was for the neighbours.', blast: 'Right in the ear.', foe: `${NAME[e.kind]} wants Nora to dance.` }[e.by]); } if (e.type === 'clear') { say('Good night, Nora.'); notes = []; }
  if (e.type === 'night') { save.far = Math.max(save.far, g.night); keep(); bits = []; for (const f of g.foes) if (!told.has(f.kind) && mode === 'play') { told.add(f.kind); if (g.night > 1) say(INTRO[f.kind]); } } if (e.type === 'go') { beat = 0; lives(); if (!g.dropped && g.night === 1 && !told.has('go')) { told.add('go'); say(touch ? 'Drag to dig. Hold Shh! to shush.' : 'Arrow keys to dig. Hold space to shush.'); } }
  if (e.type === 'over') { const record = g.score > save.best; save.best = Math.max(save.best, g.score); keep(); mode = 'over'; lives(); panel(g.score && record ? 'A new best score' : 'No sleep tonight', `You made ${fmt(g.score)} points and got to night ${g.night}. The party goes on.`, 'Try again'); say(''); }
}

/* ---------- Drawing ---------- */
function zeds(x, y, t, col = '#fff') { c.fillStyle = col; for (let i = 0; i < 3; i++) { const q = (t * .6 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); letter('Z', x + .3 + q * .7, y - .35 - q * 1.2, .22 + q * .34, col); } c.globalAlpha = 1; }
function letter(s, x, y, k, col, edge) { c.save(); c.translate(x, y); c.scale(k / 20, k / 20); c.font = '400 20px Modak, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (edge) { c.strokeStyle = edge; c.lineWidth = 6; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }
function draw() {
  if (dressed !== g.night + '/' + g.level.name) dress(); const m = g.me, jig = shake > 0 && !calm ? shake * u * .3 : 0, asleep = g.state === 'clear' && g.timer < 2.6;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(backdrop, 0, 0); c.translate(ox + Math.sin(clock * 60) * jig, oy + Math.cos(clock * 47) * jig); c.drawImage(earth, -u / 2, -u / 2); c.save(); c.scale(u, u);
  for (const o of g.opals) art.opal(c, o.x, o.y, 1, calm ? 0 : clock + o.x); if (g.snack && (g.snack.t > 2 || Math.floor(g.snack.t * 5) % 2)) art.snack(c, g.snack.name, g.snack.x, g.snack.y, 1.15 + (calm ? 0 : Math.sin(clock * 5) * .06));
  for (const n of notes) art.note(c, n.x, n.y, n.k, n.col, Math.min(1, n.life) * .9, n.two);
  for (const f of g.foes) {
    const still = g.state === 'ready' || g.state === 'caught', shut = f.state === 'sleep' ? 1 : f.hush / HUSH, o = { face: f.face, t: clock * (f.state === 'puff' ? 0 : 15) + f.home.x, shut, flat: f.state === 'flat', puff: f.state === 'puff' ? 1 : f.state === 'blast' ? .5 : 0, tilt: f.dy && f.state === 'walk' && !f.leave ? f.dy * f.face * .3 : 0 };
    if (f.state === 'sneak') { art.sneaking(c, f, clock); continue; }
    if (f.state === 'emerge') { const q = 1 - f.t / .8; c.fillStyle = place.hole; c.beginPath(); c.arc(f.x, f.y, .46, 0, 7); c.fill(); art.foe(c, f.kind, f.x, f.y, .5 + q * .6, { ...o, tilt: (1 - q) * 5 }); continue; }
    if (f.state === 'blast') gust(f); const hop = still || f.hush || f.state !== 'walk' || calm ? 0 : Math.abs(Math.sin(clock * 11 + f.home.x)) * .06; art.foe(c, f.kind, f.x + (f.state === 'puff' && !calm ? Math.sin(clock * 50) * .03 : 0), f.y - hop + .03, 1.1, o);
    if (f.state === 'sleep') zeds(f.x, f.y, clock); else if (f.hush) for (let i = 0; i < HUSH; i++) { c.fillStyle = i < f.hush ? '#7be0c6' : '#ffffff55'; c.beginPath(); c.arc(f.x - .3 + i * .2, f.y - .56, .07, 0, 7); c.fill(); }
  }
  for (const r of g.rocks) { const w = (r.state === 'wobble' || r.held) && !calm ? Math.sin(clock * 38) * (r.held ? .035 : .08) : 0; art.rock(c, r.x + w * .5, r.y, 1.04, w); }
  if (g.wave) { const w = g.wave, a = Math.atan2(w.dy, w.dx); c.strokeStyle = '#a8ffe8'; c.lineCap = 'round'; c.lineWidth = .09; for (let i = 0; i < 6; i++) { const d = .5 + i * .52; if (d > w.len + .2) break; const r = .12 + i * .035; c.globalAlpha = Math.min(1, (.26 - w.t) / .1); c.beginPath(); c.arc(w.x + w.dx * (d - r * .5), w.y + w.dy * (d - r * .5), r, a - .95, a + .95); c.stroke(); } letter('Shh', Math.max(.2, Math.min(W - 1.2, m.x + (w.dx || .9) * .55)), m.y - .62, .62, '#c9fff0', '#2a1020'); c.globalAlpha = 1; }
  const out = g.state === 'caught', hop = out && !calm ? Math.abs(Math.sin(clock * 9)) * .3 : 0; art.nora(c, m.x, m.y - hop, 1.13, { face: m.face, dy: out || asleep || g.state === 'over' ? 0 : m.dy * m.face, t: out ? clock * 14 : walk, dig: m.digging && m.going, shush: g.wave ? 1 : 0, awake: out || g.state === 'over', sleep: asleep }); if (asleep) zeds(m.x + .1, m.y, clock);
  for (const b of bits) { c.globalAlpha = Math.min(1, b.life * 3); c.fillStyle = b.f; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (black > 0) { c.fillStyle = '#060a1c'; c.globalAlpha = black * .55; c.fillRect(-ox / u - 1, -oy / u - 1, cv.width / u + 2, cv.height / u + 2); c.globalAlpha = 1; art.nora(c, m.x, m.y, 1.13, { face: m.face, sleep: asleep, t: walk }); if (asleep) zeds(m.x + .1, m.y, clock); }
  for (const p of pops) { c.globalAlpha = Math.min(1, p.t * 3); letter(p.s, Math.max(.8, Math.min(W - 1.8, p.x)), p.y - .4 - (1 - p.t) * 1.1, .85, '#ffe27a', '#2a1020'); } c.globalAlpha = 1;
  if (g.state === 'ready' && mode === 'play') { letter('Night ' + g.night, 6, 4.6, 1.9, '#fff0d6', '#2a1020'); letter(g.level.name, 6, 6, Math.min(1.1, 21 / g.level.name.length), '#7be0c6', '#2a1020'); } if (g.state === 'clear' && g.timer < 2.3) letter('Silence.', 6, m.y < 8 ? m.y + 3 : m.y - 3, 2, '#fff0d6', '#2a1020');
  c.restore();
}
function gust(f) { const q = 1 - f.t / .55, len = f.len || BLAST; c.strokeStyle = '#ffe27a'; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = .5 + (i + (q * 3) % 1) * len / 5, r = .16 + a * .1; if (a > len + .2) continue; c.globalAlpha = .95 - i * .1; c.lineWidth = .13; c.beginPath(); c.arc(f.x + f.face * (a - r * .6), f.y, r, f.face > 0 ? -1 : Math.PI - 1, f.face > 0 ? 1 : Math.PI + 1); c.stroke(); } c.globalAlpha = 1; }

function cast() { // the band marches past, and Nora marches after it
  const l = $('cast'), k = l.getContext('2d'), w = l.clientWidth, h = l.clientHeight; if (!w) return; if (l.width !== Math.round(w * dpr)) { l.width = Math.round(w * dpr); l.height = Math.round(h * dpr); }
  const s = h / 1.75, long = w / s, y = .98, T = calm ? 0 : clock % 9, x = calm ? long - .9 : -1 + T / 9 * (long + 7); k.setTransform(s * dpr, 0, 0, s * dpr, 0, 0); k.clearRect(0, 0, long + 1, 2); k.fillStyle = '#ec7a3c'; k.fillRect(0, 1.42, long + 1, 1); k.fillStyle = '#f5ab45'; k.beginPath(); k.rect(0, 0, long + 1, .2); for (let i = 0; i < long + 1; i += .5) { k.moveTo(i, .18); k.arc(i + .25, .18, .25, 0, Math.PI); } k.fill();
  const gap = calm ? 1.12 : 1.3; ['mole', 'frog', 'echidna'].forEach((n, i) => { const a = x - i * gap; art.foe(k, n, a, y - (calm ? 0 : Math.abs(Math.sin(clock * 9 + i)) * .1), 1.2, { t: clock * 15 + i }); if (!calm) { const q = (clock * .8 + i * .37) % 1; art.note(k, a + .1, y - .5 - q * .4, .45, art.COLOUR[n], 1 - q, i % 2); } }); art.nora(k, x - 3 * gap - (calm ? 0 : .5), y + .02, 1.25, { t: clock * 13 });
}

/* ---------- The loop ---------- */
let last = 0, held = false, tap = false, stick = null; const keys = [];
function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); requestAnimationFrame(frame); }
function tick(dt) {
  if (mode !== 'pause') clock += dt;
  if (mode === 'play') {
    const parts = Math.ceil(dt / .017), m = g.me, before = { x: m.x, y: m.y }, digs = g.foes.filter(f => f.digging).map(f => [f, { x: f.x, y: f.y }]), falls = g.rocks.filter(r => r.state === 'fall').map(r => [r, { x: r.x, y: r.y }]), night = g.night;
    for (let i = 0; i < parts; i++) { g.want = stick?.dir || keys.at(-1) || null; if (g.state === 'play') { if (tap) { g.shh = true; if (m.wait <= 0 && !g.wave) tap = false; } else g.shh = held ? 'held' : false; } g.step(dt / parts); }
    if (g.night === night && g.me === m) { if (dressed && m.y > 0 && (m.x !== before.x || m.y !== before.y)) dug(before, m); for (const [f, a] of digs) dug(a, f); for (const [r, a] of falls) dug(a, r.state === 'gone' ? r : { x: r.x, y: Math.min(r.y, deepest(r)) }); }
    if (g.me.going) walk += dt * 17; if (g.state === 'play') { band(); if (Math.random() < dt * 5) { const all = g.awake().filter(f => !f.hush && f.state !== 'sneak'), f = all[Math.floor(Math.random() * all.length)]; if (f && notes.length < 20) notes.push({ x: f.x + Math.random() * .4 - .2, y: f.y - .4, k: .45 + Math.random() * .25, col: art.COLOUR[f.kind], life: 1.4, two: Math.random() < .5, s: Math.random() * 6 }); } } else if (g.state === 'clear' && g.timer < 1.6) crickets(dt);
  }
  while (g.events.length) hear(g.events.shift());
  if (mode !== 'pause') { black += ((g.state === 'clear' && mode === 'play' ? 1 : 0) - black) * Math.min(1, dt * 3); if (black < .01) black = 0; shake = Math.max(0, shake - dt); for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 12 * dt; b.life -= dt; } bits = bits.filter(b => b.life > 0); for (const p of pops) p.t -= dt * .8; pops = pops.filter(p => p.t > 0); for (const n of notes) { n.y -= dt * .8; n.x += Math.sin(clock * 4 + n.s) * dt * .5; n.life -= dt; } notes = notes.filter(n => n.life > 0); }
  hud(); draw(); if (!$('panel').hidden) cast();
}
const deepest = r => { let y = Math.floor(r.y); while (g.at(r.x, y + 1)) y++; return y; }, dug = (a, b) => { if (dressed === g.night + '/' + g.level.name && (a.x === b.x || a.y === b.y || Math.hypot(a.x - b.x, a.y - b.y) < 1)) art.carve(earth, u, a.y < .3 ? { x: a.x, y: Math.max(a.y, b.y > .3 ? .3 : a.y) } : a, b, place); };

/* ---------- Menus ---------- */
function panel(title, text, go, focus = true) {
  $('panel').hidden = false; $('panelT').textContent = title; $('panelP').textContent = text; $('go').textContent = go; const box = $('from'), top = Math.min(LEVELS.length, save.far); box.replaceChildren(); box.hidden = mode === 'pause' || top < 2; from = Math.min(from, top); const label = document.createElement('span'); label.textContent = 'Start at night'; box.append(label);
  for (let i = 1; i <= top; i++) { const b = document.createElement('button'); b.textContent = i; b.setAttribute('aria-pressed', i === from); b.onclick = () => { from = i; for (const e of box.querySelectorAll('button')) e.setAttribute('aria-pressed', e === b); if (mode === 'menu') { g = new Game({ night: i }); g.events = []; } }; box.append(b); }
  $('pause').disabled = $('shh').disabled = true; held = tap = false; stick = null; keys.length = 0; if (focus) $('panelT').focus({ preventScroll: true });
}
function begin() {
  audio(); $('panel').hidden = true; $('pause').disabled = $('shh').disabled = false; if (document.activeElement !== document.body) document.activeElement.blur();
  if (mode === 'pause') { mode = 'play'; return; } g = new Game({ night: from }); mode = 'play'; dressed = ''; bits = []; pops = []; notes = []; told = new Set(); black = 0; say(''); lives();
}
function pause() { if (mode !== 'play') return; mode = 'pause'; panel('Paused', 'The band is having a short break too.', 'Carry on'); }
$('go').onclick = begin; $('pause').onclick = pause;
const mute = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); mute(); audio(); };
$('helpB').onclick = () => { pause(); $('help').showModal(); for (const l of document.querySelectorAll('#who canvas')) { l.width = l.height = 66 * dpr; const k = l.getContext('2d'), s = 66 * dpr / 1.3, w = l.dataset.who; k.scale(s, s); k.translate(.65, .65); if (w === 'hush') art.nora(k, 0, .03, 1.1, { shush: 1 }); else if (w === 'rock') art.rock(k, 0, 0, 1.05); else if (w === 'opal') art.opal(k, 0, 0, 1.5, 0); else art.foe(k, w, 0, .03, 1.1); } };
document.querySelector('.close').onclick = () => $('help').close(); $('help').onclick = e => { if (e.target === $('help')) $('help').close(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend(); } else if (ac && mode !== 'menu') ac.resume(); });

/* ---------- Steering: a joystick that appears under the thumb, and a tap to shush ---------- */
const shh = $('shh'); shh.addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); held = tap = true; shh.classList.add('on'); shh.setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) shh.addEventListener(t, () => { held = false; shh.classList.remove('on'); });
shh.addEventListener('keydown', e => { if (e.code === 'Enter' && mode === 'play') tap = true; });
addEventListener('pointerdown', e => { if (e.target.closest('button, a, dialog, #panel') || mode !== 'play' || stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), dir: null, moved: false }; });
addEventListener('pointermove', e => {
  if (!stick || e.pointerId !== stick.id) return; let x = e.clientX - stick.x, y = e.clientY - stick.y; const d = Math.hypot(x, y); if (d < 13) return; stick.moved = true;
  const flat = stick.dir === 'left' || stick.dir === 'right', across = Math.abs(x) > Math.abs(y) * (stick.dir ? flat ? .8 : 1.25 : 1); stick.dir = across ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up'; if (d > 40) { stick.x += x * (1 - 40 / d); stick.y += y * (1 - 40 / d); }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (stick?.id !== e.pointerId) return; if (t === 'pointerup' && !stick.moved && performance.now() - stick.at < 300) tap = true; stick = null; });
document.addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' }, lift = k => { const i = keys.indexOf(k); if (i >= 0) keys.splice(i, 1); };
addEventListener('keydown', e => {
  if ($('help').open || e.metaKey || e.ctrlKey || e.altKey) return; const k = KEYS[e.code], button = e.target.tagName === 'BUTTON';
  if (mode === 'play') { if (k) { if (!e.repeat) { lift(k); keys.push(k); } e.preventDefault(); } else if (e.code === 'Space' && !(button && e.target !== shh)) { if (!e.repeat) held = tap = true; e.preventDefault(); } else if (e.code === 'KeyP' || e.code === 'Escape') { pause(); e.preventDefault(); } }
  else if (!button && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyP')) { begin(); e.preventDefault(); }
});
addEventListener('keyup', e => { if (KEYS[e.code]) lift(KEYS[e.code]); if (e.code === 'Space') held = false; }); addEventListener('blur', () => { keys.length = 0; held = false; stick = null; });

new ResizeObserver(size).observe($('stage')); mute(); size(); g.events = []; $('shh').disabled = true;
panel('Nora wants to sleep', 'The neighbours are having a party underground. Dig over there and shush them, or drop a rock on the whole band.', 'Start', false);
if (/[?&]test/.test(location.search)) window.game = { get g() { return g; }, set g(v) { g = v; dressed = ''; }, tick, begin, set mode(m) { mode = m; }, hide: () => { $('panel').hidden = true; } }; // for checks: step the clock by hand
else requestAnimationFrame(frame);
