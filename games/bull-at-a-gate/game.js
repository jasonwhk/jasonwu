import { Game, DT } from './engine.js';
import { LEVELS, CHAPTERS, endless } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LAST = LEVELS.length;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, ranch: 0, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('bull-at-a-gate') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('bull-at-a-gate', JSON.stringify(save)); } catch {} };

/* ---------- A field ---------- */
let g, L, theme, crops, ranch = 0, mode = 'ready', now = 0, bits = [], pops = [], shake = 0, step = 0, grown = 0, grow = null;
function open(n, lives) {
  save.at = clamp(n | 0, 0, LAST); keep(); if (save.at < LAST) ranch = 0; L = LEVELS[save.at] || endless(ranch);
  const ch = save.at === LAST ? ranch % 4 : save.at >> 2; theme = art.THEMES[ch]; crops = CHAPTERS[ch].crops;
  for (const [k, v] of Object.entries({ page: theme.page, text: theme.text, dim: theme.dim })) document.documentElement.style.setProperty('--' + k, v); document.querySelector('meta[name=theme-color]').content = theme.page;
  document.documentElement.style.setProperty('--red', ch === 2 ? '#ffc62e' : '#d3282f'); $('go').style.color = ch === 2 ? '#47152b' : '';
  build(lives); say(L.say); bits = []; pops = []; grow = null; mode = 'ready'; $('card').hidden = true;
}
function build(lives = 3) { // the field takes the shape of the screen
  const w = Math.max(200, stage.clientWidth - 28), h = Math.max(150, stage.clientHeight - 30), a = clamp(w / h, .56, 2.6), H = Math.round(Math.sqrt(2900 / a)); g = new Game(L, Math.round(2900 / H), H, Math.random, lives); shown = -1; hud(); measure();
}
const say = t => { if ($('say').textContent !== t) $('say').textContent = t; };
let shown = -1;
function hud() {
  const key = g.lives * 1000 + Math.floor(g.pct); if (key === shown) return; shown = key; const p = Math.floor(g.pct);
  $('name').textContent = L.endless ? `Endless ranch, ${L.t.toLowerCase()}` : `${save.at + 1}. ${L.t}`; $('won').style.width = p + '%'; $('flag').style.left = L.goal + '%'; $('pct').textContent = `${p}% of ${L.goal}%`;
  const n = Math.max(3, g.lives); while ($('lives').children.length > n) $('lives').lastChild.remove(); while ($('lives').children.length < n) { const q = document.createElement('canvas'); q.width = 75; q.height = 69; const c = q.getContext('2d'); c.scale(1.5, 1.5); c.translate(19, 58); art.beaver(c); $('lives').append(q); }
  [...$('lives').children].forEach((q, i) => q.classList.toggle('off', i >= g.lives)); $('lives').setAttribute('aria-label', `${g.lives} ${g.lives === 1 ? 'beaver' : 'beavers'} left`);
}
const WHY = { bull: 'He went right through your fence', goat: 'You stood still, and the goat ate your fence', hen: 'Pecked by a hen' };
function card(kind, title, text, go, again) {
  $('cardT').textContent = title; $('cardP').textContent = text; $('go').textContent = go; $('again').hidden = !again; $('card').hidden = false; $('go').focus({ preventScroll: true });
  const q = $('cast'), w = q.clientWidth, h = q.clientHeight, c = q.getContext('2d'); q.width = w * 3; q.height = h * 3; c.scale(3, 3); c.fillStyle = kind === 'lost' ? '#e38f4f' : '#8fd0f5'; c.fillRect(0, 0, w, h); const y = h - 14, z = h / 128;
  if (kind !== 'lost') { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(w * .5, h * .42, 30 * z, 0, 7); c.fill(); }
  c.fillStyle = c.createPattern(art.crop(kind === 'lost' ? 'grove' : crops[0], 144), 'repeat'); c.save(); c.translate(0, y - 14 * z); c.scale(1 / 3, 1 / 3); c.fillRect(0, 0, w * 3, h * 3); c.restore();
  const put = (x, s, f) => { c.save(); c.translate(x, y); c.scale(s * z, Math.abs(s) * z); f(); c.restore(); };
  if (kind === 'won') { put(w * .16, .95, () => art.BUILD.mill(c, .4)); put(w * .47, 1.45, () => art.beaver(c, { happy: true })); put(w * .8, -1.15, () => art.bull(c, { mode: 'dizzy', t: .3 })); }
  else if (kind === 'lost') { put(w * .7, -1.6, () => art.bull(c, { mode: 'charge', step: 1.2 })); put(w * .26, 1.35, () => { c.rotate(-.25); art.beaver(c, { sad: true }); }); }
  else { put(w * .3, 1.4, () => art.beaver(c, { build: true, t: .02 })); put(w * .74, -1.35, () => art.bull(c, { mode: 'sleep' })); }
}
function pause(on = true) { if (on ? mode !== 'play' : mode !== 'paused') return; mode = on ? 'paused' : 'play'; if (on) card('pause', 'Siesta', '', 'Go on'); else { $('card').hidden = true; stage.focus({ preventScroll: true }); } }
function finish() {
  const p = Math.floor(g.pct);
  if (g.state === 'won') {
    if (L.endless) { save.ranch = Math.max(save.ranch, ranch + 1); keep(); const extra = ranch % 3 === 2; card('won', `Field ${ranch + 1} is yours`, `${p}% fenced off.${extra ? '\nA new beaver joins you.' : ''}`, 'Next field'); return; }
    const s = 1 + !g.lost + (g.pct >= L.goal + 10); save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep();
    card('won', save.at === LAST - 1 ? 'The ranch is yours!' : ['Land ho!', 'Good fences!', 'What a field!'][s - 1], `${'★'.repeat(s)}${'☆'.repeat(3 - s)}\n${p}% fenced off${g.lost ? '' : ', no beaver lost'}.`, save.at === LAST - 1 ? 'Endless ranch' : 'Next field', true);
  } else {
    if (L.endless) { save.ranch = Math.max(save.ranch, ranch); keep(); card('lost', 'The bull keeps the rest', `${WHY[g.why]}.\nYou won ${ranch} ${ranch === 1 ? 'field' : 'fields'}. Your best is ${save.ranch}.`, 'Start again'); }
    else card('lost', 'Out of beavers', `${WHY[g.why]}.\n${p}% fenced off, ${L.goal}% needed.`, 'Try again');
  }
}
$('go').onclick = () => { wake(); if (mode === 'paused') return pause(false); if (g.state === 'won') { if (L.endless) { ranch++; open(LAST, g.lives + (ranch % 3 === 0)); } else open(save.at + 1); } else { ranch = 0; open(save.at); } stage.focus({ preventScroll: true }); };
$('again').onclick = () => { wake(); open(save.at); stage.focus({ preventScroll: true }); };

/* ---------- Hands: swipe to turn, tap to stop ---------- */
const stage = $('stage'); let held = null;
function steer(d) { if (mode === 'over' || mode === 'paused') return; if (mode === 'ready') mode = 'play'; g.steer(d); }
stage.addEventListener('pointerdown', e => { wake(); if (e.target.closest('button') || held) return; try { stage.setPointerCapture(e.pointerId); } catch {} held = { id: e.pointerId, x: e.clientX, y: e.clientY, d: -1, moved: 0 }; });
stage.addEventListener('pointermove', e => {
  if (!held || held.id !== e.pointerId) return; const x = e.clientX - held.x, y = e.clientY - held.y, a = Math.abs(x), b = Math.abs(y); held.moved = Math.max(held.moved, a, b); if (Math.max(a, b) < 13) return;
  held.x = e.clientX; held.y = e.clientY; if (Math.max(a, b) < 1.3 * Math.min(a, b)) return; const d = a > b ? (x > 0 ? 0 : 2) : y > 0 ? 1 : 3; if (d !== held.d) { held.d = d; steer(d); }
});
const up = e => { if (held?.id !== e.pointerId) return; if (held.moved < 8 && e.type === 'pointerup' && mode === 'play') g.stop(); held = null; wake(); };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('contextmenu', e => e.preventDefault());
const KEYS = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3, d: 0, s: 1, a: 2, w: 3 };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key in KEYS) { e.preventDefault(); wake(); if (!e.repeat) steer(KEYS[e.key]); }
  if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); if (mode === 'play') g.stop(); }
  if ((e.key === 'p' || e.key === 'Escape') && !e.repeat) pause(mode === 'play');
});
addEventListener('blur', () => pause()); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- Sound: everything is made here, no files ---------- */
let ac, out, noise;
function wake() {
  if (!save.sound) return;
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .5; out.connect(v).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
const on = () => save.sound && ac?.state === 'running';
function tone(f, to, len, vol, type = 'sine', at = 0) { if (!on()) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
function hiss(f, len, vol, q = 1.2, at = 0) { if (!on()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(out); s.start(t, Math.random() * .15, len); }
const strings = new Map();
function pluck(m, at = 0, vol = .4) { // a nylon string: noise that goes round a short loop and softens
  if (!on()) return; let b = strings.get(m);
  if (!b) { const r = ac.sampleRate, n = Math.round(r / (440 * 2 ** ((m - 69) / 12))), len = Math.round(r * 1.3); b = ac.createBuffer(1, len, r); const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) d[i] = (d[i] + d[i - 1]) / 2; for (let i = n; i < len; i++) d[i] = .4975 * (d[i - n] + d[Math.max(0, i - n - 1)]); for (let i = 0; i < 2000; i++) d[len - 1 - i] *= i / 2000; strings.set(m, b); }
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; v.gain.value = vol; s.connect(v).connect(out); s.start(ac.currentTime + at);
}
const CHORDS = [[52, 56, 59, 64, 68, 71], [53, 57, 60, 65, 69, 72], [55, 59, 62, 67, 71, 74], [57, 60, 64, 69, 72, 76]], strum = (k, at = 0, gap = .028) => CHORDS[k % 4].forEach((m, i) => pluck(m, at + i * gap, .42));
let taps = 0;
const moo = (f, at = 0) => { tone(f, f * 1.25, .25, .3, 'sawtooth', at); tone(f * 1.25, f * .75, .6, .3, 'sawtooth', at + .22); };
const SOUND = {
  tap: () => { if (++taps % 3 === 0) { tone(900 + (taps % 2) * 160, 500, .05, .16, 'triangle'); hiss(2400, .03, .25); } }, start: () => { taps = 0; tone(300, 500, .08, .2, 'triangle'); },
  close: e => { strum(g.regions.length - 1); if (e.pct > 15) { strum(g.regions.length, .28); strum(g.regions.length + 1, .5); } hiss(500, .12, .6); },
  snort: () => { hiss(700, .16, .9, .8); hiss(600, .22, .9, .8, .24); }, charge: () => [0, .1, .2, .3, .4].forEach((a, i) => tone(110, 55, .09, .45, 'sine', a)), bonk: () => { tone(170, 60, .25, .7); hiss(400, .15, .8); [1400, 1700, 1500].forEach((f, i) => tone(f, f, .12, .05, 'sine', .15 + i * .12)); },
  hurt: e => { if (e.why === 'hen') [0, .1, .2].forEach(a => tone(900, 600, .07, .3, 'square', a)); else { hiss(1500, .25, 1.2, .6); hiss(700, .4, 1, .6, .08); if (e.why === 'bull') moo(130, .2); else [0, .12, .24, .36].forEach(a => tone(420, 380, .09, .25, 'sawtooth', a)); } },
  goat: () => [0, .11, .22, .33].forEach(a => tone(430, 390, .08, .2, 'sawtooth', a)), crow: () => { tone(620, 900, .12, .14, 'sawtooth'); tone(900, 700, .3, .14, 'sawtooth', .13); }, pen: e => moo(e.calf ? 260 : 120, .3),
  treat: () => [64, 68, 71, 76].forEach((m, i) => pluck(m + 12, .25 + i * .07, .5)), won: () => { [0, 1, 2, 1, 0].forEach((k, i) => strum(k, .5 + i * .2, .02)); [76, 77, 76, 74, 72, 71, 69, 68].forEach((m, i) => pluck(m, 1.5 + i * .09, .5)); }, lost: () => [64, 62, 60, 59].forEach((m, i) => pluck(m - 12, .7 + i * .22, .6)),
};

/* ---------- What the rules report ---------- */
const COUNT = { siesta: 'Siesta! He sleeps', corn: 'Corn! The hens are busy', churro: 'Churros! You run faster' };
function burst(x, y, cols, n, v = 14) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 240; i++) { const a = Math.random() * 6.28, s = Math.random() * v; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .4, a: a * 3, r: .16 + Math.random() * .3, t: .5 + Math.random() * .6, c: cols[i % cols.length] }); } }
function report() {
  for (const e of g.ev) {
    SOUND[e.t]?.(e);
    if (e.t === 'close') { paint(true); grow = { x: e.x, y: e.y, t: 0 }; const r = g.regions.at(-1), q = r.squares[0]; pops.push({ x: q.x + q.s / 2, y: q.y + q.s / 2, t: 1.5, s: `+${e.pct < 1 ? e.pct.toFixed(1) : Math.round(e.pct)}%`, z: e.pct > 12 ? 1.5 : 1 }); burst(e.x, e.y, ['#fff3d6', '#c98b4a'], 8); if (mode === 'play') say(''); }
    if (e.t === 'bonk') { burst(e.x, e.y, ['#fff3d6', theme.clod], 10, 9); shake = calm ? 0 : .6; }
    if (e.t === 'charge') say('');
    if (e.t === 'treat') { pops.push({ x: e.x, y: e.y - 3, t: 2, s: COUNT[e.k], z: .8 }); burst(e.x, e.y, ['#ffd23f', '#d3282f', '#fff'], 14); }
    if (e.t === 'pen') pops.push({ x: e.x, y: e.y - 4, t: 2, s: e.calf ? 'Calf fenced in!' : 'One bull less!', z: .9 });
    if (e.t === 'goat') say('Keep moving! The goat eats your fence while you stand still.');
    if (e.t === 'hurt') { if (held) held.d = -1; burst(e.x, e.y, ['#fff3d6', '#c98b4a', '#ffd23f'], 26, 20); for (let i = 0; i < g.line.length; i += 2) burst(...g.line[i], ['#fff3d6', '#c98b4a'], 2, 12); shake = calm ? 0 : 1; say(WHY[e.why] + '.'); }
    if (e.t === 'won') { for (let i = 0; i < 9; i++) burst(Math.random() * g.W, Math.random() * g.H, ['#ff86ad', '#ffd23f', '#5aa9f5', '#fff'], 9, 18); mode = 'over'; setTimeout(ended, 2000, g); }
    if (e.t === 'lost') { mode = 'over'; setTimeout(ended, 1300, g); }
  }
  g.ev.length = 0; hud();
}
const ended = q => { if (q === g && $('card').hidden) finish(); };

/* ---------- Drawing ---------- */
const cv = $('view'), c = cv.getContext('2d'), sheet = () => document.createElement('canvas'); let v = {}, land = sheet(), spare = sheet(), old = null, mills = [];
function measure() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || !g) return; const d = Math.min(3, devicePixelRatio || 1), u = Math.max(2, Math.floor(Math.min((w - 26) / g.W, (h - 30) / (g.H + 1)) * d));
  v = { w, h, d, u, x: Math.round((w * d - u * g.W) / 2), y: Math.round((h * d - u * g.H) / 2 + u * .6) }; cv.width = Math.round(w * d); cv.height = Math.round(h * d); v.tiles = {}; paint();
}
const tile = (c, k) => v.tiles[k] ||= c.createPattern(art.crop(k, v.u * 6), 'repeat');
const cropOf = id => id === 1 ? 'grove' : crops[(id - 2) % crops.length];
function paint(keepOld) { // the ground, everything that grows on it and the fence, on one sheet
  const { u } = v, { W, H, own } = g, m = u * 2; if (!u) return; [land, spare] = [spare, land]; old = keepOld ? spare : null; land.width = W * u + m * 2; land.height = H * u + m * 2; const p = land.getContext('2d'); p.translate(m, m);
  p.fillStyle = theme.verge; p.beginPath(); p.roundRect(-u * .9, -u * .9, (W + 1.8) * u, (H + 1.8) * u, u * 1.4); p.fill();
  const s = p.createLinearGradient(0, 0, W * u * .4, H * u); s.addColorStop(0, theme.soil[0]); s.addColorStop(1, theme.soil[1]); p.fillStyle = s; p.fillRect(0, 0, W * u, H * u);
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; p.fillStyle = theme.clod;
  for (let i = 0; i < 90; i++) { const x = (.02 + r() * .96) * W * u, y = (.03 + r() * .95) * H * u, k = r(); if (k < .5) { p.beginPath(); p.ellipse(x, y, u * .5 * k + u * .1, u * .25 * k + u * .08, 0, 0, 7); p.fill(); } else if (k < .8) for (const o of [-.45, .1]) { p.beginPath(); p.ellipse(x + o * u, y, u * .2, u * .36, o * .5, 0, 7); p.fill(); } else { p.strokeStyle = theme.night ? '#a9b0ea' : '#a88a2e'; p.lineWidth = u * .14; p.lineCap = 'round'; p.beginPath(); for (const o of [-.6, 0, .6]) { p.moveTo(x, y); p.lineTo(x + o * u, y - u * (1.1 - Math.abs(o) * .5)); } p.stroke(); } }
  const ids = [...new Set(own)].filter(Boolean);
  for (const id of ids) { p.fillStyle = tile(p, cropOf(id)); p.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (own[y * W + x] === id) { const a = x; while (x + 1 < W && own[y * W + x + 1] === id) x++; p.rect(a * u, y * u, (x + 1 - a) * u, u); } p.fill(); }
  if (theme.night) { p.fillStyle = `rgba(24, 24, 104, ${theme.night})`; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (own[y * W + x]) { const a = x; while (x + 1 < W && own[y * W + x + 1]) x++; p.fillRect(a * u, y * u, (x + 1 - a) * u, u); } }
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : own[y * W + x], path = new Path2D(), fence = [];
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) for (const [d, a, b] of [[0, at(x, y - 1), at(x, y)], [1, at(x - 1, y), at(x, y)]]) if (a !== b) { const e = [[x * u, y * u], [(x + !d) * u, (y + d) * u]]; if (a === 0 || b === 0) fence.push(e); else if (a > 0 && b > 0) { path.moveTo(...e[0]); path.lineTo(...e[1]); } }
  p.lineCap = 'round'; p.strokeStyle = theme.night ? '#8d8fc4' : '#f2dca6'; p.lineWidth = u * .5; p.stroke(path); // paths between fields
  const all = new Path2D(), sh = new Path2D(), o = u * .28; for (const [a, b] of fence) { all.moveTo(...a); all.lineTo(...b); sh.moveTo(a[0] + o, a[1] + o); sh.lineTo(b[0] + o, b[1] + o); }
  p.strokeStyle = '#0000003a'; p.lineWidth = u * .5; p.stroke(sh); p.strokeStyle = '#a4662c'; p.lineWidth = u * .56; p.stroke(all); p.strokeStyle = '#fff3d6'; p.lineWidth = u * .26; p.stroke(all);
  const posts = new Set(); for (const [a, b] of fence) for (const [x, y] of [a, b]) { const i = Math.round(x / u), j = Math.round(y / u); if ((i + j) % 3 === 0) posts.add(j * 1000 + i); } for (const k of [...posts].sort((a, b) => a - b)) art.post(p, (k % 1000) * u, Math.floor(k / 1000) * u, u);
  mills = []; for (const f of g.regions) for (const [i, q] of f.squares.entries()) { const k = q.s >= 15 && !i ? 'mill' : q.s >= 10 && i < 2 ? 'finca' : q.s >= 7 ? 'tree' : q.s >= 5 ? ((f.id + i) % 2 ? 'donkey' : 'scarecrow') : null; if (!k) continue; const z = Math.min(q.s, 17) * u * .82 / 100; mills.push({ k, id: f.id, x: (q.x + q.s / 2) * u, y: (q.y + q.s / 2) * u + z * 42, z }); }
  mills.sort((a, b) => a.y - b.y);
}
const at = (x, y, z, f, flip = 1) => { c.save(); c.translate(x * v.u, y * v.u); c.scale(z * flip, z); f(); c.restore(); };
function draw() {
  const { u } = v; if (!u) return; const m = u * 2; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.translate(v.x + (shake > 0 ? Math.sin(now * 80) * shake * u * .4 : 0), v.y);
  if (grow && old) { const k = grow.t / .55; c.drawImage(old, -m, -m); c.save(); c.beginPath(); c.arc(grow.x * u, grow.y * u, k * k * Math.hypot(g.W, g.H) * u, 0, 7); c.clip(); c.drawImage(land, -m, -m); c.restore(); } else c.drawImage(land, -m, -m);
  mills.forEach((q, i) => { c.save(); c.translate(q.x, q.y); const k = grow && q.id === g.regions.length + 1 ? Math.sin(Math.min(1, grow.t / .55) * 2) * 1.1 : 1; c.scale(q.z * Math.min(1.1, k), q.z * k); art.BUILD[q.k](c, calm ? .4 : now * .7 + i); c.restore(); });
  const q = g.pig, [px, py] = g.pos(q), z = u / 10.5, hold = g.hold > 0 || g.state === 'lost';
  if (g.line.length && !hold) { const pts = [...g.line, [px, py]].map(([x, y]) => [x * u, y * u]); art.rail(c, pts, u * 1.15, ['#ffffff', '#d3282f', '#0000003a']); g.line.forEach(([x, y], i) => { if (i % 3 === 0) art.post(c, x * u, y * u, u, ['#fff', '#8f1720']); }); }
  const cast = [];
  for (const b of g.beasts) { const asleep = g.siesta > 0 && b.mode !== 'penned', md = asleep ? 'sleep' : b.mode === 'penned' ? 'walk' : b.mode; cast.push([b.y + 1.2, () => at(b.x, b.y + 1.5, z * (b.calf ? .78 : 1.12), () => art.bull(c, { mode: md, calf: b.calf, step: b.step || 0, t: calm ? 0 : now }), b.face)]); if (asleep) cast.push([b.y + 1.3, () => { c.fillStyle = '#fff'; c.strokeStyle = '#47152b'; for (let i = 0; i < 3; i++) { const k = (now * .6 + i / 3) % 1; c.globalAlpha = 1 - k; c.font = `400 ${u * (1.4 + k * 1.6)}px Ranchers, Impact, sans-serif`; c.lineWidth = u * .3; const X = (b.x + b.face * 3 + k * 2) * u, Y = (b.y - 2 - k * 4) * u; c.strokeText('Z', X, Y); c.fillText('Z', X, Y); } c.globalAlpha = 1; }]); }
  for (const t of g.treats) cast.push([t.y - 2, () => at(t.x, t.y, z * .85 * Math.min(1, t.t * 4 + .3), () => art.treat(c, t.k, calm ? 0 : now))]);
  for (const h of g.hens) { const [x, y] = g.where(h), up = h.fly ? Math.sin(Math.min(1, h.fly.t / h.fly.len) * Math.PI) * 4 : 0; cast.push([y, () => at(x, y + .3 - up, z * .92, () => art.hen(c, { rooster: h.rooster, fly: !!h.fly, peck: g.corn > 0, step: g.t * 16, t: now }), h.face)]); }
  if (g.goat && !hold) { const i = Math.min(g.line.length - 1, Math.floor(g.goat.p)), a = g.line[i], b = g.line[i + 1] || [px, py], k = g.goat.p - Math.floor(g.goat.p), x = a[0] + (b[0] - a[0]) * k; cast.push([a[1], () => at(x, a[1] + (b[1] - a[1]) * k + .4, z * .85, () => art.goat(c, { step: q.halt ? now * 12 : 0, t: now }), b[0] < a[0] ? -1 : 1)]); }
  if (!(g.safe > 0 && !hold && !calm && now % .24 < .1)) cast.push([py + .1, () => hold ? at(px, py - Math.sin(clamp(1.1 - g.hold, 0, 1) * Math.PI) * 5, z, () => { c.rotate(calm ? 0 : (1.1 - Math.max(0, g.hold)) * 6); art.beaver(c, { sad: true }); }, q.face) : at(px, py + .4 - (g.state === 'won' && !calm ? Math.abs(Math.sin(now * 9)) * 2 : 0), z, () => art.beaver(c, { step, build: g.line.length > 0 && !q.halt, happy: g.state === 'won', t: now }), q.face)]);
  for (const [, f] of cast.sort((a, b) => a[0] - b[0])) f();
  if (mode === 'ready' && save.at < LAST) { const k = calm ? .5 : now * .8 % 1; c.globalAlpha = Math.sin(k * Math.PI); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = u * .7; c.lineCap = c.lineJoin = 'round'; const X = px * u, Y = (py - 7 - k * 6) * u; c.beginPath(); c.moveTo(X, Y + u * 5); c.lineTo(X, Y); c.moveTo(X - u * 1.6, Y + u * 1.7); c.lineTo(X, Y); c.lineTo(X + u * 1.6, Y + u * 1.7); c.stroke(); c.globalAlpha = 1; }
  for (const b of bits) { c.globalAlpha = Math.min(1, b.t * 3); c.fillStyle = b.c; c.save(); c.translate(b.x * u, b.y * u); c.rotate(b.a); c.fillRect(-b.r * u * 1.6, -b.r * u * .6, b.r * u * 3.2, b.r * u * 1.2); c.restore(); }
  c.textAlign = 'center'; c.lineJoin = 'round'; for (const b of pops) { c.globalAlpha = Math.min(1, b.t * 3); c.font = `400 ${Math.round(u * 3.1 * b.z)}px Ranchers, Impact, sans-serif`; const half = c.measureText(b.s).width / 2, X = clamp(b.x * u, half, g.W * u - half), Y = (Math.max(4, b.y) + 1 - (calm ? 0 : (2 - b.t) * 1.6)) * u; c.lineWidth = u * .9; c.strokeStyle = '#47152b'; c.strokeText(b.s, X, Y); c.fillStyle = '#fff'; c.fillText(b.s, X, Y); } c.globalAlpha = 1;
}
function advance(dt) {
  now += dt; if (mode !== 'ready') { grown += dt; while (grown >= DT) { g.step(DT); grown -= DT; if (g.ev.length) report(); } }
  if (!g.pig.halt && g.hold <= 0) step += dt * 17; for (const b of g.beasts) b.step = (b.step || 0) + (b.moving || 0) * (b.mode === 'charge' ? 2.2 : 3) * Math.min(1, dt * 120 / 2) * .9;
  for (const b of g.beasts) if (mode === 'play' && b.mode === 'charge' && Math.random() < .5) bits.push({ x: b.x - b.face * 2, y: b.y + 1.4, vx: -b.face * 3, vy: -3, a: 0, r: .3, t: .4, c: '#fff3d6' });
  shake = Math.max(0, shake - dt * 3); if (grow && (grow.t += dt) > .55) grow = old = null;
  for (const b of bits) { b.t -= dt; b.vy += 30 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt; } bits = bits.filter(b => b.t > 0); for (const b of pops) b.t -= dt; pops = pops.filter(b => b.t > 0);
}
let last = 0; const test = location.hash === '#test';
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (mode === 'paused' || test || document.querySelector('dialog[open]')) return; advance(dt); draw(); }
new ResizeObserver(() => { if (mode === 'ready' && g) build(g.lives); else measure(); draw(); }).observe(stage);

/* ---------- Dialogs ---------- */
$('list').innerHTML = CHAPTERS.map((h, i) => `<h3>${h.t}</h3><div>${LEVELS.slice(i * 4, i * 4 + 4).map((l, j) => `<button data-n="${i * 4 + j}">${i * 4 + j + 1}<span></span></button>`).join('')}</div>`).join('') + `<button class="wide" data-n="${LAST}">Endless ranch</button>`;
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); $('levels').close(); ranch = 0; open(+b.dataset.n); stage.focus({ preventScroll: true }); } };
$('levelsB').onclick = () => { for (const b of $('list').querySelectorAll('button')) { const n = +b.dataset.n, s = save.stars[n] || 0; b.toggleAttribute('aria-current', n === save.at); if (n === LAST) b.textContent = 'Endless ranch' + (save.ranch ? `, best ${save.ranch}` : ''); else { b.classList.toggle('done', s > 0); b.lastChild.textContent = '★'.repeat(s); b.setAttribute('aria-label', `${n + 1}. ${LEVELS[n].t}, ${s} of 3 stars`); } } pause(); $('levels').showModal(); };
$('helpB').onclick = () => { pause(); $('help').showModal(); };
for (const [t, f] of [
  ['<b>The bull</b> tramples any fence that is not finished. He stamps before he charges, and he is dizzy after he hits something.', c => { c.scale(.95, .95); art.bull(c); }],
  ['<b>Calves</b> do the same, but you can fence them in.', c => { c.scale(.85, .85); art.bull(c, { calf: true }); }],
  ['<b>Hens</b> walk along the fence and peck. You are safe from them while you build. The brown rooster comes after you.', c => { c.scale(1.05, 1.05); art.hen(c); }],
  ['<b>The goat</b> comes when you stand still in the field, and eats your fence from the other end.', c => art.goat(c)],
  ['<b>Sombrero:</b> the bull sleeps for 6 seconds.', c => { c.translate(0, -24); art.treat(c, 'siesta'); }], ['<b>Corn:</b> the hens are busy for 9 seconds.', c => { c.translate(0, -24); art.treat(c, 'corn'); }], ['<b>Churros:</b> you run faster for 9 seconds.', c => { c.translate(0, -24); art.treat(c, 'churro'); }],
]) { const li = document.createElement('li'), q = sheet(), x = q.getContext('2d'); q.width = 192; q.height = 168; x.scale(2.4, 2.4); x.translate(37, 63); f(x); li.append(q, Object.assign(document.createElement('span'), { innerHTML: t })); $('legend').append(li); }
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close();
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d) d.close(); };
const label = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); label(); wake(); }; label();

open(save.at); requestAnimationFrame(frame); document.fonts?.load('20px Ranchers');
if (test) window.game = { get g() { return g; }, get mode() { return mode; }, open, advance, draw, steer };
