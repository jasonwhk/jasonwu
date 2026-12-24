import { Game, KIDS, W, H } from './engine.js';
import { PARTIES } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fmt = n => n.toLocaleString('en');
let save = { best: 0, far: 1, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('sweet-revenge') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('sweet-revenge', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, noise;
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function note(f, at = 0, len = .2, vol = .2, type = 'sine', to, dull) { if (!ac || !save.sound) return; const t = Math.max(ac.currentTime, ac.currentTime + at), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); let last = o; if (dull) { last = ac.createBiquadFilter(); last.type = 'lowpass'; last.frequency.value = dull; o.connect(last); } last.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
function hiss(f, len, vol, to = f, at = 0) { if (!ac || !save.sound) return; const t = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(b).connect(g).connect(out); n.start(t); n.stop(t + len); }
const brass = (f, at, len, vol = .13) => { note(f, at, len, vol, 'sawtooth', 0, 2400); note(f * 1.26, at, len, vol * .6, 'sawtooth', 0, 2000); };
let bite = 0;
const SOUND = {
  sweet: () => { bite ^= 1; note(bite ? 520 : 390, 0, .07, .16, 'triangle', bite ? 700 : 300); }, chilli: () => { hiss(500, .5, .5, 3000); [392, 523, 659, 784].forEach((f, i) => brass(f, i * .07, .16)); },
  caught: e => { [1, 1.25, 1.5, 2].forEach((m, i) => note(330 * m * (1 + e.points / 3200), i * .06, .16, .22, 'square', 0, 2600)); }, treat: () => [659, 784, 1047, 1319].forEach((f, i) => note(f, i * .07, .22, .2, 'triangle')), served: () => note(1047, 0, .3, .12, 'sine'),
  life: () => [523, 659, 784, 1047, 1319].forEach((f, i) => brass(f, i * .09, .2)), hit: () => { hiss(900, .12, .9, 300); note(150, 0, .2, .6, 'triangle', 60); hiss(3000, .5, .5, 6000, .42); [784, 740, 698, 659, 523].forEach((f, i) => brass(f / 2, .6 + i * .16, .2)); },
  clear: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => brass(f, i * .12, i === 6 ? .6 : .16)), party: () => [523, 523, 659, 784].forEach((f, i) => brass(f, .1 + [0, .16, .32, .56][i], i === 3 ? .5 : .14)), over: () => [523, 494, 440, 392].forEach((f, i) => brass(f / 2, i * .25, .3))
};
/* A small brass band: bass on the beat, chords after it, and a tune that hurries up as the sweets run out. */
const n = k => 392 * 2 ** (k / 12), CHORDS = [0, 0, 7, 7, 7, 7, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0], TUNE = [4, 4, 5, 7, 7, 5, 4, 2, 2, 2, 4, 5, 5, 4, 2, -1, 9, 9, 12, 9, 7, 4, 0, 4, 5, 2, -1, 2, 0, null, 0, null];
let beat = 0, next = 0;
function band() {
  if (!ac || !save.sound) return; const now = ac.currentTime; if (next < now) next = now + .05; const step = g.hot ? .125 : .155 + .055 * g.sweets.size / g.total;
  while (next < now + .12) { const at = next - now, i = beat++ % 32, root = CHORDS[i >> 1], low = g.hot ? -1 : 0;
    if (i % 2 === 0) note(n(root + low - (i % 4 ? 17 : 12) - (root > 5 ? 12 : 0)) / 2, at, .2, .2, 'triangle'); else { note(n(root + low - 12 + (g.hot ? 3 : 4)), at, .07, .045, 'square', 0, 1500); note(n(root + low - 5), at, .07, .045, 'square', 0, 1500); }
    const m = TUNE[i]; if (m !== null) note(n(m + low), at, step * .9, .05, 'sawtooth', 0, 1700); next += step; }
}

/* ---------- The screen ---------- */
const cv = $('view'), c = cv.getContext('2d'); let g = new Game(), mode = 'menu', from = 1, u = 20, dpr = 1, wide = 0, high = 0, layer, layerFor, sprites = [], bits = [], pops = [], clock = 0, walk = 0, eat = 0, shake = 0, told = new Set();
function size() { dpr = Math.min(3, devicePixelRatio || 1); wide = cv.clientWidth; high = cv.clientHeight; cv.width = wide * dpr; cv.height = high * dpr; u = Math.max(4, Math.floor(Math.min(wide / (W - 1), high / (H - 1)) * dpr)); layerFor = null; lives(); }
function dress() { const L = g.level; layerFor = L; layer = art.board(L, u); sprites = L.sweets.map(s => art.sweet(u, s)); for (const k of ['page', 'edge']) document.documentElement.style.setProperty('--' + k, L[k]); document.querySelector('meta[name=theme-color]').content = L.page; }
function lives() { const l = $('lives'), k = l.getContext('2d'), n = Math.min(6, g.lives - (mode === 'menu' || g.state === 'over' ? 0 : 1)); l.width = l.clientWidth * dpr; l.height = l.clientHeight * dpr; const s = Math.min(l.clientHeight / 2.35, l.clientWidth / Math.max(3, n) / 2) * dpr; for (let i = 0; i < n; i++) art.pinata(k, s * (.95 + i * 2), l.height * .56, s); l.setAttribute('aria-label', n === 1 ? '1 piñata left' : n + ' piñatas left'); }
const say = t => { $('msg').textContent = t; };
function hud() { const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; set('score', fmt(g.score)); set('best', fmt(Math.max(save.best, g.score))); set('partyN', 'Party ' + g.party); set('party', g.level.name); }

const COLS = ['#ff3f86', '#ffd23f', '#18b8bd', '#ff7a2e', '#8a4bf0', '#fff'];
function burst(x, y, many, force) { for (let i = 0; i < many; i++) { const a = Math.random() * 6.283, v = force * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - force * .5, r: Math.random() * 6, s: Math.random() * 12 - 6, f: COLS[i % 6], sweet: i % 2, life: 1 + Math.random() * .8 }); } }
const FIRST = ['Rosa runs straight after you.', 'Beto tries to head you off.', 'Lulu guards the chillies.', 'Tino is only three and gets lost.'];
function hear(e) {
  SOUND[e.type]?.(e);
  if (e.type === 'sweet') eat = 1; if (e.type === 'chilli') { say('Hot! Now you chase them.'); burst(e.x, e.y, 14, 4); }
  if (e.type === 'cool') say('The chilli has worn off.'); if (e.type === 'caught') { pops.push({ x: e.x, y: e.y, t: 1, s: fmt(e.points) }); burst(e.x, e.y, 16, 5); say(`${KIDS[e.kid]} floats back to the cake.`); }
  if (e.type === 'served') say(`${{ cupcake: 'A cupcake', 'ice lolly': 'An ice lolly', doughnut: 'A doughnut', watermelon: 'Some watermelon', pineapple: 'A pineapple', crown: 'A crown' }[g.treat.name]} for ${fmt(g.treat.points)} points, by the cake.`);
  if (e.type === 'treat') { pops.push({ x: e.x, y: e.y, t: 1, s: fmt(e.points) }); say('Delicious.'); } if (e.type === 'life') { say('You get an extra piñata.'); lives(); }
  if (e.type === 'hit') say(`${KIDS[e.kid]} got you.`); if (e.type === 'clear') { say('Every last sweet!'); }
  if (e.type === 'party') { save.far = Math.max(save.far, g.party); keep(); if (g.party > 1) say(`Next party: ${g.level.name.replace('The', 'the')}.`); } if (e.type === 'go') { beat = 0; lives(); }
  if (e.type === 'over') { const record = g.score > save.best; save.best = Math.max(save.best, g.score); keep(); mode = 'over'; lives(); panel(g.score && record ? 'A new best score' : 'The party is over', `You made ${fmt(g.score)} points and got to party ${g.party}, ${g.level.name.replace('The', 'the')}.`, 'Play again'); say(''); }
}

/* ---------- Drawing ---------- */
function draw() {
  if (layerFor !== g.level) dress(); const L = g.level, bw = (W - 1) * u, bh = (H - 1) * u, ox = Math.round((cv.width - bw) / 2), oy = Math.round((cv.height - bh) / 2), jig = shake > 0 && !calm ? shake * u * .3 : 0;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.save(); c.beginPath(); c.rect(ox, 0, bw, cv.height); c.clip(); c.translate(ox + Math.sin(clock * 60) * jig, oy + Math.cos(clock * 47) * jig); c.save(); c.beginPath(); c.roundRect(0, 0, bw, bh, wide > bw / dpr + 8 ? u * .4 : 0); c.clip(); c.drawImage(layer, 0, 0); c.restore();
  if (g.state === 'clear' && !calm && Math.floor(g.timer * 5) % 2) { c.fillStyle = '#ffffff55'; c.fillRect(0, 0, bw, bh); }
  c.save(); for (const [k, s] of g.sweets) if (s === 'sweet') { const x = k % W, y = (k - x) / W; c.drawImage(sprites[(x * 7 + y * 3) % sprites.length], Math.round((x - .5) * u), Math.round((y - .5) * u)); }
  c.scale(u, u); for (const [k, s] of g.sweets) if (s === 'chilli') { const x = k % W; art.chilli(c, x, (k - x) / W, calm ? 1.1 : 1.1 + Math.sin(clock * 6) * .12); }
  if (g.treat && (g.treat.t > 2 || Math.floor(g.treat.t * 5) % 2)) art.treat(c, g.treat.name, g.treat.x, g.treat.y, 1.05);
  const since = g.state === 'hit' ? 2.2 - g.timer : 0, gone = (g.state === 'hit' && since > .42) || g.state === 'over', scared = g.hot > 0 ? (g.hot < 2 && Math.floor(g.hot * 6) % 2 ? 2 : 1) : 0;
  if (gone && !g.popped && g.state === 'hit') { g.popped = true; const [x, y] = g.pos(g.me); burst(x, y, 60, 8); shake = .5; }
  const order = [...g.kids].sort((a, b) => g.pos(a)[1] - g.pos(b)[1]), twice = (x, f) => { f(x); if (x < 1) f(x + W); if (x > W - 2) f(x - W); };
  if (g.state !== 'clear') for (const k of order) if (k.mode !== 'float') { const [x, y] = g.pos(k), off = k.mode === 'pen'; twice(x, x => art.kid(c, k.i, x, y - .14, 1.08, { face: k.face, t: g.state === 'ready' ? 0 : clock * (off ? 5 : k.scared ? 8 : 13) + k.i, scared: k.scared ? scared : 0, cheer: gone ? 1 : 0, swing: g.state === 'hit' && since < .42 ? Math.min(1, since * 5) : 0 })); }
  if (!gone) { const [x, y] = g.pos(g.me), m = g.me; twice(x, x => art.pinata(c, x, y - .1, g.state === 'clear' ? 1.15 : .95, { face: m.face, tilt: m.going && m.dy ? m.dy * .3 : 0, t: walk, hot: g.hot > 0 && (g.hot > 1.4 || Math.floor(g.hot * 6) % 2), eat, sad: g.state === 'hit' })); }
  for (const k of order) if (k.mode === 'float') { const [x, y] = g.pos(k); art.kid(c, k.i, x, y, 1.08, { t: clock * 9, float: 1, scared: 1 }); }
  for (const b of bits) { c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.f; c.globalAlpha = Math.min(1, b.life * 2); if (b.sweet) { c.beginPath(); c.moveTo(-.28, -.13); c.lineTo(.28, .13); c.lineTo(.28, -.13); c.lineTo(-.28, .13); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 0, .15, 0, 7); c.fill(); } else c.fillRect(-.16, -.07, .32, .14); c.restore(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const p of pops) label(p.s, Math.max(1.6, Math.min(W - 2.6, p.x)), p.y - (1 - p.t) * 1.2, 1.15, Math.min(1, p.t * 3));
  if (g.state === 'ready' && mode === 'play') label('Ready?', 9, 13, 1.5, 1);
  c.restore(); c.restore();
}
function label(s, x, y, k, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(k / 20, k / 20); c.font = '400 20px "Chela One", Impact, sans-serif'; c.strokeStyle = '#3a1030'; c.lineWidth = 6; c.strokeText(s, 0, 0); c.fillStyle = '#ffd23f'; c.fillText(s, 0, 0); c.restore(); }

function cast() { // the parade on the menu: first they chase you, then you chase them
  const l = $('cast'), k = l.getContext('2d'), w = l.clientWidth, h = l.clientHeight; if (!w) return; if (l.width !== Math.round(w * dpr)) { l.width = Math.round(w * dpr); l.height = Math.round(h * dpr); }
  const s = h / 2.6, long = w / s, y = 1.5, T = calm ? 2.6 : clock % 11, back = T > 5.5; k.setTransform(s * dpr, 0, 0, s * dpr, 0, 0); k.clearRect(0, 0, long + 1, 4); k.fillStyle = '#ffb92e'; k.fillRect(0, 2.2, long + 1, 1);
  const span = long + 10, x = calm ? long - 1.1 : back ? long + 9 - (T - 5.5) / 5.5 * (span + 3) : -1 + T / 5.5 * span; const step = calm ? 1.45 : 1.6; for (let i = 3; i >= 0; i--) art.kid(k, i, x - 2.1 - i * step, y, 1.02, { t: clock * 11 + i, face: back ? -1 : 1, scared: back ? 1 : 0 }); art.pinata(k, x + (back ? 1.2 : 0), y, 1.15, { t: clock * 11, face: back ? -1 : 1, hot: back });
}

/* ---------- The loop ---------- */
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); requestAnimationFrame(frame);
}
function tick(dt) {
  if (mode !== 'pause') clock += dt;
  if (mode === 'play') { const parts = Math.ceil(dt / .017); for (let i = 0; i < parts; i++) g.step(dt / parts); if (g.state === 'play') { if (!g.freeze || g.freeze <= 0) walk += g.me.going ? dt * 15 : 0; band(); for (const k of g.kids) if (k.mode !== 'pen' && !told.has(k.i) && !g.hot && told.size === k.i) { told.add(k.i); if (k.i) say(FIRST[k.i]); } } else if (g.state === 'clear') walk += dt * 12; if (g.state === 'ready') g.popped = false; }
  while (g.events.length) hear(g.events.shift());
  if (mode !== 'pause') { eat = Math.max(0, eat - dt * 7); shake = Math.max(0, shake - dt); for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 12 * dt; b.vx *= 1 - dt; b.r += b.s * dt; b.life -= dt; } bits = bits.filter(b => b.life > 0); for (const p of pops) p.t -= dt * .9; pops = pops.filter(p => p.t > 0); }
  hud(); draw(); if (!$('panel').hidden) cast();
}

/* ---------- Menus ---------- */
function panel(title, text, go, focus = true) {
  $('panel').hidden = false; $('panelT').textContent = title; $('panelP').textContent = text; $('go').textContent = go; const box = $('from'), top = Math.min(PARTIES.length, save.far); box.replaceChildren(); box.hidden = mode === 'pause' || top < 2; from = Math.min(from, top);
  for (let i = 1; i <= top; i++) { const b = document.createElement('button'); b.textContent = PARTIES[i - 1].name; b.setAttribute('aria-pressed', i === from); b.onclick = () => { from = i; for (const [j, e] of [...box.children].entries()) e.setAttribute('aria-pressed', j + 1 === i); if (mode === 'menu') { g = new Game({ party: i }); g.events = []; } }; box.append(b); }
  $('pause').disabled = true; $('pause').textContent = 'Pause'; if (focus) $('panelT').focus({ preventScroll: true });
}
function begin() {
  audio(); $('panel').hidden = true; $('pause').disabled = false; if (document.activeElement !== document.body) document.activeElement.blur();
  if (mode === 'pause') { mode = 'play'; return; } g = new Game({ party: from }); mode = 'play'; bits = []; pops = []; told = new Set(); say(matchMedia('(pointer: coarse)').matches ? 'Swipe anywhere to turn.' : 'Turn with the arrow keys.'); lives();
}
function pause() { if (mode !== 'play') return; mode = 'pause'; panel('Paused', 'The children are holding still, more or less.', 'Carry on'); }
$('go').onclick = begin; $('pause').onclick = pause;
const mute = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); mute(); audio(); };
$('helpB').onclick = () => { pause(); $('help').showModal(); for (const l of document.querySelectorAll('#who canvas')) { l.width = l.height = 62 * dpr; const k = l.getContext('2d'); k.scale(62 * dpr / 2.3, 62 * dpr / 2.3); if (l.dataset.kid === 'hot') art.chilli(k, 1.2, 1.15, 1.7); else art.kid(k, +l.dataset.kid, 1.1, 1.3, 1.05); } };
document.querySelector('.close').onclick = () => $('help').close(); $('help').onclick = e => { if (e.target === $('help')) $('help').close(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend(); } else if (ac && mode !== 'menu') ac.resume(); });

/* ---------- Steering ---------- */
let hold = null; const steer = d => { if (mode === 'play') g.steer(d); };
addEventListener('pointerdown', e => { if (e.target.closest('button, a, dialog, #panel')) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!hold || e.pointerId !== hold.id) return; const x = e.clientX - hold.x, y = e.clientY - hold.y; if (Math.max(Math.abs(x), Math.abs(y)) < 16) return; steer(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up')); hold.x = e.clientX; hold.y = e.clientY; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (hold?.id === e.pointerId) hold = null; });
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
addEventListener('keydown', e => { if ($('help').open || e.metaKey || e.ctrlKey || e.altKey) return; if (KEYS[e.code]) { if (mode === 'play') { steer(KEYS[e.code]); e.preventDefault(); } } else if ((e.code === 'Space' || e.code === 'KeyP' || e.code === 'Escape') && e.target.tagName !== 'BUTTON') { if (mode === 'play') { pause(); e.preventDefault(); } else if (e.code !== 'Escape') { begin(); e.preventDefault(); } } else if (e.code === 'Enter' && mode !== 'play' && e.target.tagName !== 'BUTTON') begin(); });

new ResizeObserver(size).observe($('stage')); mute(); size(); g.events = [];
panel('You are the piñata', 'Eat every sweet before the children find you. A chilli makes you hot enough to chase them back.', 'Start', false);
if (/[?&]test/.test(location.search)) window.game = { get g() { return g; }, set g(v) { g = v; }, tick, begin, set mode(m) { mode = m; }, hide: () => { $('panel').hidden = true; } }; // for checks: step the clock by hand
else requestAnimationFrame(frame);
