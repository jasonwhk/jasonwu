import { start, retry, step, tap, tilt, tunnel, misty, KINDS, DT } from './engine.js';
import { LEVELS, PLACES } from './levels.js';
import { bonusStart, bonusStep, bonusPick, bonusDraw } from './bonus.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, EXTRA = 15000, num = v => v.toLocaleString('en');

/* ---------- What is remembered on this device ---------- */
let save = { open: 1, best: 0, tops: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('down-for-the-count') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('down-for-the-count', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac;
function audio() { if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
function note(f, at = 0, len = .12, vol = .1, type = 'triangle', to) { if (!ac || !save.sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .03); }
const tune = (list, gap, vol = .09, type) => list.forEach((f, i) => f && note(f, i * gap, gap * 1.4, vol, type));
const SOUNDS = {
  run: () => note(330, 0, .05, .05, 'square', 440), pour: () => note(260, 0, .14, .1, 'sine', 620), slide: () => note(900, 0, .3, .035, 'sawtooth', 300), catch: () => { note(1175, 0, .08, .08); note(140, .06, .12, .1, 'sine', 90); }, clink: () => { note(2093, 0, .12, .07, 'sine'); note(3136, .03, .18, .05, 'sine'); },
  happy: () => note(1300, 0, .16, .05, 'square', 2300), back: () => note(1568, 0, .06, .05, 'sine'), drop: () => note(1800, 0, .3, .05, 'sine', 500), coin: () => {}, enter: () => note(98, 0, .1, .06, 'triangle', 80),
  lost: () => { for (let i = 0; i < 7; i++) note(1400 + i * 310 % 1300, i * .025, .12, .06, 'square'); for (let i = 0; i < 6; i++) note(520 - i * 55, .3 + i * .075, .07, .12, 'triangle'); }, won: () => tune([392, 466, 587, 784, 587, 784, 932], .1), life: () => tune([784, 988, 1175, 1568], .08), whistle: () => { for (const f of [622, 740, 932]) { note(f, 0, .28, .04, 'square'); note(f, .34, .6, .04, 'square'); } },
  plop: () => note(500, 0, .12, .1, 'sine', 160), swap: () => note(300, 0, .07, .06, 'triangle', 420), right: () => tune([523, 659, 784, 1046, 1318], .08), wrong: () => note(240, 0, .5, .09, 'sawtooth', 90),
};
/* A late bar in A minor, and Bach on the organ while the guests dance. */
const BASS = [110, 0, 165, 0, 131, 0, 165, 156, 147, 0, 220, 0, 165, 0, 208, 0], LEAD = [0, 0, 0, 440, 0, 523, 0, 0, 0, 0, 587, 0, 523, 494, 0, 415], BACH = [[880, .5], [784, .5], [880, 5], [0, 2], [784, .7], [698, .7], [659, .7], [587, .7], [554, 2], [587, 5]], KNEES = [147, 440, 220, 440, 147, 440, 220, 440, 110, 392, 165, 392, 147, 349, 220, 349]; let beat = 0, nextBeat = 0;
function music(dt) {
  nextBeat -= dt; if (nextBeat > 0) return; const hop = s.dance > 0, gap = hop ? .13 : .2 - n * .004; nextBeat = Math.max(0, nextBeat + (hop ? gap : gap * (beat % 2 ? .8 : 1.2))); if (hop) { if (s.dance < 3.4) { const f = KNEES[beat % 16]; note(f, 0, .12, .07, 'square'); note(f * 1.5, 0, .1, .03, 'square'); } } else { const f = BASS[beat % 16], g = beat % 64 > 31 && LEAD[beat % 16]; if (f) note(f, 0, .2, .11); if (g) note(g, 0, .22, .035, 'square'); } beat++;
}
function organ() { let t = 0; for (const [f, l] of BACH) { if (f) for (const [m, v] of [[1, .05], [.5, .05], [2, .025]]) note(f * m, t, l * .09 + .05, v, 'square'); t += l * .085; } }

/* ---------- One shift ---------- */
let typing = false; addEventListener('keydown', () => { typing = true; }, true); addEventListener('pointerdown', () => { typing = false; }, true);
let n = 0, round = 0, s, mode = 'ready', lives = 3, total = 0, given = 0, over = 0, clock = 0, pops = [], bits = [], bats = [], born = new Map(), whistled = 0, bonus = null, dark = 0;
function open(i, fresh, seed = Date.now() & 0xfffff) { n = i; s = start(LEVELS[n], seed, round); pops = []; bits = []; bats = []; born.clear(); over = 0; whistled = 0; bonus = null; if (fresh) { lives = 3; total = 0; given = 0; } measure(); hud(); }
function card(title, text, go, more = true) { $('name').textContent = title; $('msg').textContent = text; $('go').textContent = go; $('more').hidden = !more; $('card').classList.remove('away'); if (typing) $('go').focus({ preventScroll: true }); }
const hide = () => { $('card').classList.add('away'); document.activeElement?.blur?.(); };
function ready() { mode = 'ready'; card(LEVELS[n].t, `${PLACES[LEVELS[n].place].t}, shift ${n + 1} of ${LEVELS.length}. ${round && n === 0 ? 'Everyone is a bit faster tonight.' : LEVELS[n].say}`, 'Start'); }
function play() { audio(); mode = 'play'; hide(); then = 0; nextBeat = 0; }
let held; function pause() { if (mode !== 'play' && mode !== 'bonus') return; held = mode; mode = 'pause'; card('Paused', bonus ? 'The garlic round' : `${LEVELS[n].t}, shift ${n + 1}`, 'Carry on'); }
$('go').onclick = () => {
  audio(); if (mode === 'ready') play(); else if (mode === 'pause') { mode = held; hide(); then = 0; } else if (mode === 'lost') { retry(s); born.clear(); over = 0; play(); } else if (mode === 'out') { open(n, true); play(); }
  else if (mode === 'askBonus') { mode = 'bonus'; hide(); } else if (mode === 'won') { if (n === LEVELS.length - 1) { round++; open(0); ready(); } else if (!bonus && n % 3 === 2) { bonus = bonusStart((n - 2) / 3); mode = 'askBonus'; hud(); card('The garlic round', 'Five of these six glasses get garlic. Keep your eye on the one that doesn’t.', 'Watch closely', false); } else { open(n + 1); ready(); } }
};
const WHY = { guest: ['He took a rib', 'A guest got all the way to your end.'], empty: ['Smashed', 'An empty glass fell off the counter.'], full: ['What a waste', 'Nobody was there to catch that full glass.'] };
function finish() {
  if (s.over.won) {
    const tip = 500 + 500 * lives; total += s.score + tip; save.tops[n] = Math.max(save.tops[n] || 0, s.score + tip); save.open = Math.max(save.open, Math.min(LEVELS.length, n + 2)); s.score = 0; record(); extra(); mode = 'won'; hud();
    if (n === LEVELS.length - 1) card('Good morning', `The sun is up, the guests are gone and Slim can lie down. You have ${num(total)} points.`, 'Work a faster night'); else card(['All served', 'Down they went', 'That’s the last one'][n % 3], `Tips for this shift: ${num(tip)}.`, n % 3 === 2 ? 'Carry on' : 'Next shift', false);
  } else { const [a, b] = WHY[s.over.why]; if (lives > 0) { mode = 'lost'; card(a, `${b} ${lives === 1 ? 'You have one rib left.' : `You have ${lives} ribs left.`}`, 'Pull yourself together', false); } else { const all = total + s.score, was = save.best; record(); mode = 'out'; card('Down for the count', `${b} You scored ${num(all)}. ${all > was ? 'That is your best so far.' : `Your best is ${num(was)}.`}`, `Play shift ${n + 1} again`); } }
}
function record() { save.best = Math.max(save.best, total + s.score); keep(); }
function extra() { if (total + s.score >= (given + 1) * EXTRA) { given++; lives++; SOUNDS.life(); pop(s.me.y, 1, 'Extra rib'); } }
const RIB = '<svg viewBox="0 0 24 14"><path d="M5 1.6a3 3 0 0 0-2.8 3.9A3 3 0 1 0 6.900 9.200h10.200a3 3 0 1 0 4.700-3.700A3 3 0 1 0 17.100 4.800H6.900A3 3 0 0 0 5 1.600z" fill="#fff4dc"/></svg>'; let shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud() { put('score', num(total + s.score)); put('left', s.line.length + s.guests.length); if (shown.lives !== lives) { shown.lives = lives; $('lives').innerHTML = lives > 4 ? `${RIB}<b>${lives}</b>` : RIB.repeat(lives); $('lives').setAttribute('aria-label', `${lives} ${lives === 1 ? 'rib' : 'ribs'}`); } }

/* ---------- Taps and keys ---------- */
const view = $('view');
view.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); const r = view.getBoundingClientRect(), x = (e.clientX - r.left) / z, y = (e.clientY - r.top) / z;
  if (mode === 'bonus') choose(Math.floor((x - G.l) / (G.r - G.l) * 6)); else if (mode === 'play' && !s.over) tap(s, clamp(Math.floor((y - G.top) / 140), 0, s.L.lanes - 1));
});
view.oncontextmenu = e => e.preventDefault(); $('stage').addEventListener('touchstart', e => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });
function choose(i) { const ok = bonusPick(bonus, clamp(i, 0, 5)); if (ok === null) return; SOUNDS[ok ? 'right' : 'wrong'](); if (ok) { total += 3000; lives++; hud(); keep(); } }
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, up = k === 'ArrowUp' || k === 'w', down = k === 'ArrowDown' || k === 's', side = (k === 'ArrowRight' || k === 'd') - (k === 'ArrowLeft' || k === 'a');
  if (k === 'p' || k === 'Escape') { if (mode === 'play' || mode === 'bonus') pause(); else if (mode === 'pause' && k === 'p') $('go').click(); return; }
  if (mode === 'bonus') { if (side) bonus.sel = clamp(bonus.sel + side, 0, 5); if (k === ' ' || k === 'Enter') choose(bonus.sel); if (side || k === ' ') e.preventDefault(); return; } if (mode !== 'play' || s.over) return;
  const goal = s.me.todo.findLast(a => a >= 0) ?? s.me.lane; if (up || down) { const to = (goal + (up ? -1 : 1) + s.L.lanes) % s.L.lanes; tap(s, to); e.preventDefault(); } if (k === ' ') { if (!e.repeat) tap(s, goal); e.preventDefault(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend(); } else if (ac) ac.resume(); });

/* ---------- Painting ---------- */
const c = view.getContext('2d'), still = document.createElement('canvas'); let W = 0, H = 0, dpr = 1, z = 1, G = { l: 0, r: 350, end: 258, top: 0, w: 350, h: 560 };
const X = f => G.l + 24 + f * (G.end - G.l - 38), Y = lane => G.top + lane * 140;
function measure() {
  const r = $('stage').getBoundingClientRect(); if (!r.width || !r.height || !s) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 3); const vw = Math.round(W * dpr), vh = Math.round(H * dpr); if (view.width !== vw || view.height !== vh) { view.width = still.width = vw; view.height = still.height = vh; }
  const L = s.L.lanes; z = Math.min(H / (L * 140), W / 345); const w = W / z, h = H / z, wide = matchMedia('(orientation: landscape) and (max-height: 520px)').matches ? Math.min(860, (W - 244) / z) : Math.min(w, 860), l = (w - wide) / 2; G = { l, r: l + wide, end: l + wide - 96, top: h - L * 140, w, h }; paint();
}
const place = q => q.setTransform(z * dpr, 0, 0, z * dpr, 0, 0);
/* The parts that never move. The roof and the train have moving parts behind them, so their walls stay clear. */
function paint() {
  const q = still.getContext('2d'), p = s.L.place, K = art.LOOKS[p]; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, still.width, still.height); place(q); if (p !== 'roof') { q.fillStyle = K.wall; q.fillRect(-9, -9, G.w + 18, G.h + 18); }
  if (p !== 'roof' && G.top > 0) { q.fillStyle = K.floor; q.fillRect(0, 0, G.w, G.top); q.fillStyle = K.dark; for (let x = G.l - 30; x < G.w; x += 46) { q.beginPath(); q.arc(x + 23, G.top, 23, Math.PI, 0); q.fill(); } q.fillStyle = K.floor; q.fillRect(0, G.top - 4, G.w, 4); if (G.top > 60) for (let k = 0; k < 5; k++) { const x = G.l + 58 + k * (G.r - G.l - 116) / 4, len = 18 + k * 37 % 29; q.fillStyle = art.INK; q.fillRect(x - .7, 0, 1.4, G.top - 68 + len); q.save(); q.translate(x, G.top - 62 + len); q.rotate(Math.PI); art.littleBat(q, 0, 0, 1.65 + k * .02, 1); q.fillStyle = art.GOLD; for (const e of [-2, 2]) { q.beginPath(); q.arc(e, -1, 1.2, 0, 7); q.fill(); } q.restore(); } }
  for (let i = 0; i < s.L.lanes; i++) { art.lane(q, p, i, Y(i), G.l, G.r, G.end); art.door(q, G.l, Y(i), p); }
}
const poseNow = () => { const m = s.me, t = s.t; if (s.over?.won) return ['cheer', 0]; if (m.pour > 0) return ['pour', 1]; if (m.y !== m.lane) return ['run', 0]; if (t - m.poured < .2) return ['slide', (t - m.poured) / .2]; if (t - m.caught < .3) return ['catch', (t - m.caught) / .3]; return [s.dance > 0 ? 'cheer' : 'stand', 0]; };
function people(i, t) {
  const y = Y(i) + art.TOPY, edge = s.L.place === 'roof' ? art.dawn(day()) : art.LOOKS[s.L.place].wall; c.save(); c.beginPath(); c.rect(G.l - 40, y - 140, G.w, 141); c.clip();
  const list = s.guests.filter(g => g.lane === i).sort((a, b) => a.x - b.x);
  for (const g of list) { if (!born.has(g.id)) born.set(g.id, clock); const k = Math.min(1, (clock - born.get(g.id)) * 3), back = g.mode === 'drink' && g.x > g.to; art.guest(c, g.kind, X(g.x) - (1 - k) * 34, y + 4, { t: calm ? 0 : t + g.id * .37, near: g.x, drink: g.mode === 'drink' ? g.sip / KINDS[g.kind].drink : -1, back, dance: s.dance > 0 && g.mode === 'wait', mist: misty(g), edge }); }
  c.restore(); for (const g of list) if (g.mode === 'wait' && g.x > .72 && !s.dance && s.t % .5 < .36) art.cry(c, X(g.x) - 20, y - 78, calm ? 0 : t);
}
function glasses(t) {
  for (const f of s.full) art.glass(c, X(f.x), Y(f.lane) + art.TOPY + 1, true, .1); for (const e of s.empty) { const o = Math.max(0, e.x - 1); art.glass(c, X(e.x) + o * 150, Y(e.lane) + art.TOPY + 1 + o * 60, false, calm ? 0 : Math.sin(t * 22) * .09 + o * 9); }
  for (const e of s.coins) { const o = Math.max(0, e.x - 1); art.coin(c, X(e.x), Y(e.lane) + art.TOPY + 1 + o * o * 3500, X(e.x) / 11); }
}
const day = () => s.L.place !== 'roof' ? 0 : clamp(((n - 9) + (s.L.n - s.line.length - s.guests.length) / s.L.n) / 3);
function draw() {
  const t = clock, p = s.L.place, K = art.LOOKS[p]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = K.floor; c.fillRect(0, 0, view.width, view.height); place(c); c.lineCap = c.lineJoin = 'round';
  if (bonus) return drawBonus(t, K); const lean = p === 'ship' && !calm ? tilt(s) * -.026 : 0; if (lean) { c.translate(G.w / 2, G.h / 2); c.rotate(lean); c.scale(1.045, 1.045); c.translate(-G.w / 2, -G.h / 2); }
  if (p === 'roof') { const d = day(); c.fillStyle = art.dawn(d); c.fillRect(0, 0, G.w, G.h); const sy = Y(0) + 104 - d * 84, col = d > .5 ? '#fff0b0' : art.BONE; c.fillStyle = d > .45 ? col : 'transparent'; c.beginPath(); c.arc(G.end - 40, sy, 34, 0, 7); c.fill(); if (d <= .45) { c.fillStyle = art.BONE; c.beginPath(); c.arc(G.end - 50, Y(0) + 44 + d * 90, 24, 0, 7); c.fill(); } for (let i = 0; i < s.L.lanes; i++) art.skyline(c, Y(i), G.l, G.r, i, d); }
  { const m = c.getTransform(); c.save(); if (!lean) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still, 0, 0); } else { c.setTransform(m); c.drawImage(still, 0, 0, G.w, G.h); } c.restore(); }
  if (p === 'train') for (let i = 0; i < s.L.lanes; i++) art.windows(c, Y(i), G.l, G.r, calm ? 0 : t, i);
  if (p === 'train' || p === 'ship') for (let i = 0; i < s.L.lanes; i++) art.door(c, G.l, Y(i), p);
  for (let i = 0; i < s.L.lanes; i++) { people(i, t); art.tomato(c, G.r - 32, Y(i) + art.FLOOR, s.me.pour > 0 && s.me.lane === i ? t : 0); }
  if (p === 'ship') { const a = calm ? tilt(s) * -.5 : tilt(s) * -.55; for (let i = 0; i < s.L.lanes; i++) { c.save(); c.translate(G.end - 6, Y(i) + 2); c.rotate(a); c.fillStyle = art.INK; c.fillRect(-1, 0, 2, 16); c.beginPath(); c.roundRect(-7, 14, 14, 19, 4); c.fill(); c.fillStyle = art.GOLD; c.beginPath(); c.roundRect(-4.5, 17, 9, 12, 3); c.fill(); c.restore(); } }
  dark = tunnel(s); if (dark > 0 || (dark < 0 && !calm && s.t % .3 < .1)) { c.fillStyle = `rgba(16,8,24,${dark > 0 ? dark * .86 : .35})`; c.fillRect(-20, -20, G.w + 40, G.h + 40); if (dark > 0) for (const g of s.guests) { const x = X(g.x), y = Y(g.lane) + art.TOPY - { count: 56, bat: 31, granny: 38, baron: 61, misty: 59 }[g.kind]; if (misty(g)) continue; c.globalAlpha = dark; c.fillStyle = g.x > .72 ? art.RED : art.GOLD; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * 5.4, y, 3.6, clock * .7 % 3 < .1 ? .6 : 4, 0, 0, 7); c.fill(); } c.globalAlpha = 1; } }
  glasses(t); sides();
  const sx = G.end + 27, my = Y(s.me.y) + art.FLOOR;
  if (s.over && !s.over.won) { art.heap(c, sx, my, over); if (s.over.why === 'guest') { const x = X(1) + 4, y = Y(s.over.lane) + art.TOPY - 96 - Math.abs(Math.sin(over * 9)) * 6; c.strokeStyle = art.INK; c.lineWidth = 9; c.beginPath(); c.arc(x, y + 14, 16, 3.7, 5.7); c.stroke(); c.strokeStyle = art.BONE; c.lineWidth = 5.5; c.stroke(); } } else { const [w, k] = poseNow(); art.slim(c, sx, my, w, k, calm ? 0 : t, false); }
  for (const b of bits) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.col; c.beginPath(); c.moveTo(-b.r, b.r); c.lineTo(0, -b.r * 1.3); c.lineTo(b.r, b.r * .6); c.fill(); c.restore(); }
  for (const b of bats) art.littleBat(c, b.x, b.y, t, .8);
  c.font = '400 21px Piedra, Impact, sans-serif'; c.textAlign = 'center'; for (const q of pops) { c.globalAlpha = Math.min(1, 3 - q.l * 3); c.lineWidth = 4.5; c.strokeStyle = art.INK; const x = clamp(q.x, G.l + 34, G.r - 40), y = Math.max(20, q.y - q.l * 22); c.strokeText(q.text, x, y); c.fillStyle = q.gold ? art.GOLD : art.BONE; c.fillText(q.text, x, y); } c.globalAlpha = 1;
}
const sides = () => { if (G.l > 0) { c.fillStyle = art.INK; c.fillRect(-30, -30, G.l + 30, G.h + 60); c.fillRect(G.r, -30, G.l + 40, G.h + 60); } };
function drawBonus(t, K) {
  const y = G.h * (G.h < 640 ? .66 : .62), k = Math.min(1.75, (G.r - G.l) / 6 / 24); c.fillStyle = K.wall; c.fillRect(0, 0, G.w, G.h); c.fillStyle = K.dark; c.beginPath(); c.arc(G.w / 2, y, Math.min(G.w * .46, G.h * .56), Math.PI, 0); c.fill(); c.fillStyle = K.front; c.fillRect(0, y + 6, G.w, G.h); c.fillStyle = K.trim; for (let x = G.w / 2 - 460; x < G.w; x += 76) { c.beginPath(); c.roundRect(x, y + 62, 60, G.h, 5); c.fill(); } c.fillStyle = art.INK; c.fillRect(0, y - 2, G.w, 46); c.fillStyle = art.BONE; c.fillRect(0, y - 1, G.w, 40);
  const done = bonus.phase === 'done', ok = done && bonus.order[bonus.picked] === bonus.good; c.save(); c.translate(G.w / 2, y + 2); c.scale(1.5, 1.5); c.beginPath(); c.rect(-200, -300, 400, 299); c.clip(); art.slim(c, 0, 34, done ? (ok ? 'cheer' : 'stand') : 'stand', 0, calm ? 0 : t, false); c.restore();
  bonusDraw(c, bonus, G.l + 4, G.r - 4, y + 24, k, typing); const text = { garlic: 'Garlic in five of them', shuffle: 'Keep your eye on it', pick: 'Which one is good to drink?', done: ok ? '3,000 points and a spare rib' : 'Garlic. Never mind' }[bonus.phase]; c.font = '400 27px Piedra, Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = art.INK; c.strokeText(text, G.w / 2, Math.max(34, y - 238)); c.fillStyle = art.BONE; c.fillText(text, G.w / 2, Math.max(34, y - 238)); sides();
}

/* ---------- Clock ---------- */
const pop = (lane, x, text, gold) => pops.push({ x: X(x) + (x === 1 ? 30 : 10), y: Y(lane) + (x === 1 ? 22 : 40), text, gold, l: 0 });
const smash = (lane, x, full) => { for (let i = 0; i < 14; i++) bits.push({ x: X(x), y: Y(lane) + art.TOPY - 10, vx: (Math.random() - .5) * 220, vy: -60 - Math.random() * 150, a: Math.random() * 6, r: 2 + Math.random() * 4, col: full && i % 3 ? art.RED : art.BONE, l: 0 }); };
function tell([what, lane, x, pts, kind]) {
  if (what !== 'enter' || s.t < 99) SOUNDS[what]?.(); if (pts) pop(lane, x, String(pts), what === 'coin'); if (what === 'happy') bats.push({ x: X(0) + 6, y: Y(lane) + 60, l: 0 }); if (what === 'coin') { organ(); beat = 0; }
  if (what === 'lost') { lives--; navigator.vibrate?.(60); if (kind !== 'guest') smash(lane, kind === 'full' ? 0 : 1.1, kind === 'full'); }
}
function run() { step(s); if (s.events.length) s.events.splice(0).forEach(tell); if (tunnel(s) < 0 && s.t - whistled > 6) { whistled = s.t; SOUNDS.whistle(); } }
let then = 0, acc = 0;
function tick(dt) {
  if (document.querySelector('dialog[open]') || mode === 'pause') return; clock += dt;
  if (mode === 'play') { acc += dt; while (acc >= DT) { acc -= DT; if (!s.over) run(); } if (s.over) { over += dt; if (over > (s.over.won ? 1.5 : 1.6)) finish(); } else { music(dt); extra(); } hud(); }
  else if (mode === 'bonus') { bonusStep(bonus, dt, w => SOUNDS[w]()); if (bonus.since > 2.3) { open(n + 1); ready(); } } else if (s.over) over += dt;
  for (const p of pops) p.l += dt; pops = pops.filter(p => p.l < 1); for (const b of bits) { b.l += dt; b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += 7 * dt; } bits = bits.filter(b => b.l < 1.3); for (const b of bats) { b.l += dt; b.x += (14 + Math.sin(b.l * 7) * 40) * dt; b.y -= 95 * dt; } bats = bats.filter(b => b.l < 1.1);
}
const TEST = /[?&]test\b/.test(location.search);
function frame(now) { const dt = then ? Math.min(.05, (now - then) / 1000) : 0; then = now; tick(dt); if (W) draw(); requestAnimationFrame(frame); }

/* ---------- Buttons and dialogs ---------- */
$('pause').onclick = pause;
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); audio(); }; soundLabel();
$('levelsB').onclick = () => { $('list').innerHTML = LEVELS.map((l, i) => `${i % 3 ? '' : `<h3>${PLACES[l.place].t}</h3>`}<button data-n="${i}" ${i < save.open ? '' : 'disabled'}><span>${i + 1}. ${l.t}</span><small>${i < save.open ? (save.tops[i] ? num(save.tops[i]) : '') : 'Not reached yet'}</small></button>`).join(''); $('best').textContent = `${save.best ? `Your best score is ${num(save.best)}. ` : ''}Picking a shift starts a new game there.`; $('levels').showModal(); };
$('list').onclick = e => { const b = e.target.closest('[data-n]'); if (b && !b.disabled) { $('levels').close(); round = 0; open(+b.dataset.n, true); ready(); } };
$('helpB').onclick = () => $('help').showModal();
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
new ResizeObserver(measure).observe($('stage'));

open(Math.min(save.open, LEVELS.length) - 1, true); ready(); if (!TEST) requestAnimationFrame(frame);
/* ?test stops the clock, so that a script can step it with window.game.tick(seconds) and then draw. */
if (TEST) window.game = { open, ready, play, tick, draw, tap: i => tap(s, i), bonus(k) { bonus = bonusStart(k); mode = 'bonus'; hide(); }, choose, get b() { return bonus; }, get s() { return s; }, get mode() { return mode; }, get lives() { return lives; }, set lives(v) { lives = v; }, G: () => G };
