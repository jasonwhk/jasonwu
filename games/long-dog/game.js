import { Game, W, FLOOR, DOG, R, BW, BH, DT } from './engine.js';
import { LEVELS, ENDLESS, CHAPTERS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TREATS = {
  sausage: ['Sausage', 'a longer dog'], balls: ['More balls', 'each one becomes three'], bark: ['Bark', 'his voice breaks biscuits'], cushion: ['Cushion', 'saves one dropped ball'], honey: ['Honey', 'the ball sticks until you let go'],
  chilli: ['Chilli', 'burns through everything but trays'], nap: ['Nap', 'the ball slows down'], bone: ['Bone', 'one more ball in reserve'], lettuce: ['Lettuce', 'a shorter dog, so avoid it'],
};

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, best: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('long-dog') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('long-dog', JSON.stringify(save)); } catch {} };

/* ---------- Level ---------- */
const LAST = LEVELS.length;
let g, L, theme, paused = false, started = false, bits = [], pops = [], dips = [], strays = [], face = 1, run = 0, now = 0, sad = 0, barked = 0, shake = 0, roomy = null, said = 0;
function open(n) {
  save.at = clamp(n | 0, 0, LAST); keep(); L = LEVELS[save.at] || ENDLESS; theme = art.THEMES[save.at === LAST ? 1 : Math.floor(save.at / 5)];
  g = new Game(L, save.at === LAST ? 4 : save.at); g.x = g.want = W / 2; paused = started = false; bits = []; pops = []; dips = []; strays = []; sad = 0; held = null;
  $('name').textContent = L.endless ? L.t : `${save.at + 1}. ${L.t}`; $('card').hidden = true; say(L.say); roomy = null; hud();
}
const say = t => { if ($('say').textContent !== t) $('say').textContent = t; };
let hudWas = '';
function hud() {
  const key = g.lives + '/' + g.score; if (key === hudWas) return; hudWas = key; $('score').textContent = g.score;
  $('lives').innerHTML = Array.from({ length: Math.max(3, g.lives) }, (_, i) => `<i${i < g.lives ? '' : ' class="off"'}></i>`).join(''); $('lives').setAttribute('aria-label', `${g.lives} ${g.lives === 1 ? 'ball' : 'balls'} left`);
}
function card(title, text, go, again) { say(''); $('cardT').textContent = title; $('cardP').textContent = text; $('go').textContent = go; $('again').hidden = !again; $('card').hidden = false; $('go').focus({ preventScroll: true }); }
function pause(on = true) { if (g.state !== 'play' || !started || paused === on) return; paused = on; held = null; if (on) card('Good boy. Stay!', '', 'Go on'); else { $('card').hidden = true; $('stage').focus({ preventScroll: true }); } }
function finish() {
  const old = save.best[save.at] || 0, best = g.score > old; if (best) save.best[save.at] = g.score;
  const record = best && old ? `\nThat beats your best of ${old}.` : old ? `\nYour best is ${old}.` : '';
  if (g.state === 'won') {
    const star = !g.lost; save.done[save.at] = Math.max(save.done[save.at] || 0, star ? 2 : 1); keep();
    card(save.at === LAST - 1 ? 'Happy birthday, Long Dog!' : star ? 'Not one dropped!' : 'All gone!', `${star ? '★ ' : ''}${g.score} points.${record}`, save.at === LAST - 1 ? 'Bottomless Tin' : 'Next level', true);
  } else { keep(); card(L.endless ? 'The tin wins' : 'Out of balls', `${L.endless ? '' : `${g.left} ${g.left === 1 ? 'biscuit' : 'biscuits'} to go. `}${g.score} points.${record}`, 'Try again'); }
}
$('go').onclick = () => { wake(); if (paused) pause(false); else { open(g.state === 'won' ? save.at + 1 : save.at); $('stage').focus({ preventScroll: true }); } };
$('again').onclick = () => { wake(); open(save.at); $('stage').focus({ preventScroll: true }); };

/* ---------- Hands ---------- */
const stage = $('stage'), keys = new Set(); let held = null;
const toss = () => { if (paused || g.state !== 'play') return; if (g.launch()) { started = true; say(''); } };
stage.addEventListener('pointerdown', e => { wake(); if (e.target.closest('button') || paused || g.state !== 'play' || (held && held.id !== e.pointerId)) return; try { stage.setPointerCapture(e.pointerId); } catch {} held = { id: e.pointerId, x: e.clientX, from: g.want }; });
stage.addEventListener('pointermove', e => {
  if (paused || g.state !== 'play') return;
  if (e.pointerType === 'mouse') { g.want = (e.clientX - stage.getBoundingClientRect().left) / view.s - view.ox; return; }
  if (!held || held.id !== e.pointerId) return;
  g.want += (e.clientX - held.x) / view.s * 1.25; held.x = e.clientX; g.want = clamp(g.want, g.w / 2, W - g.w / 2);
});
const up = e => { if (held && held.id === e.pointerId) { held = null; if (e.type === 'pointerup') { wake(); toss(); } } };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys.add(e.key); e.preventDefault(); }
  if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); wake(); if (!e.repeat) toss(); }
  if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) pause(!paused);
});
addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => { keys.clear(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- Sound: everything is made here, no files ---------- */
let ac, out, noise, lastWall = 0;
function wake() {
  if (!save.sound) return;
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .5; out.connect(v).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
const on = () => save.sound && ac?.state === 'running';
function tone(f, to, len, vol, type = 'sine', at = 0) { if (!on()) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
function hiss(f, len, vol, q = 1.2, at = 0) { if (!on()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(out); s.start(t, Math.random() * .2, len); }
const scale = [0, 2, 4, 7, 9], pitch = n => 330 * 2 ** ((scale[n % 5] + 12 * Math.floor(n / 5)) / 12);
const woof = (f = 1) => { tone(420 * f, 170 * f, .13, .5, 'sawtooth'); hiss(900 * f, .1, .5, 2); };
const SOUND = {
  crunch: e => { hiss(1900 + Math.random() * 900, .07, .8); hiss(3600, .05, .35, 1, .025); tone(pitch(Math.min(e.n, 14)), pitch(Math.min(e.n, 14)), .16, .16, 'triangle'); },
  crack: () => { hiss(1300, .06, .7); tone(210, 150, .07, .3, 'triangle'); }, clang: () => { tone(1250, 1230, .25, .1, 'square'); tone(1870, 1850, .2, .1); },
  burst: () => { hiss(500, .4, 1.4, .5); tone(150, 40, .35, .7); hiss(5000, .5, .3, .6, .05); }, back: () => tone(190, 300, .1, .45), throw: () => tone(260, 620, .14, .3), boing: () => { tone(120, 420, .3, .5, 'triangle'); },
  wall: () => { if (now - lastWall > .05) { lastWall = now; tone(480, 440, .04, .09, 'triangle'); } },
  bark: () => woof(), meow: () => { tone(620, 940, .14, .22, 'sawtooth'); tone(940, 480, .3, .2, 'sawtooth', .13); }, eat: e => { if (e.k === 'lettuce') tone(300, 140, .35, .3, 'sawtooth'); else [0, 1, 2].forEach(i => { hiss(1200, .05, .5, 1, i * .07); tone(pitch(5 + i * 2), pitch(5 + i * 2), .12, .22, 'triangle', i * .07); }); },
  lost: () => { tone(520, 420, .25, .3); tone(420, 230, .5, .3, 'sine', .22); }, won: () => { [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(pitch(n), pitch(n), .3, .25, 'triangle', i * .09)); setTimeout(woof, 650); }, over: () => [4, 2, 1, 0].forEach((n, i) => tone(pitch(n) / 2, pitch(n) / 2, .35, .3, 'triangle', .3 + i * .2)),
};

/* ---------- What the rules report: crumbs, points, moods ---------- */
function crumbs(x, y, col, n, v = 120) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 260; i++) bits.push({ x: x + (Math.random() - .5) * BW * .8, y: y + (Math.random() - .5) * BH * .6, vx: (Math.random() - .5) * v * 1.6, vy: -Math.random() * v, a: Math.random() * 6, r: 1.2 + Math.random() * 2.4, t: 1.4, c: i % 3 ? col : '#c07a30' }); }
const pop = (x, y, t, big) => pops.push({ x: clamp(x, 40, W - 40), y, t: 1, s: t, big });
function report() {
  for (const e of g.ev) {
    SOUND[e.t]?.(e);
    if (e.t === 'crunch') { crumbs(e.x, e.y, art.crumb(e.k), 8); if (e.pts > 30) pop(e.x, e.y, e.pts); }
    if (e.t === 'crack') crumbs(e.x, e.y, '#b8692c', 4, 60);
    if (e.t === 'burst') { crumbs(e.x, e.y, '#e8f4ff', 34, 300); shake = calm ? 0 : 1; }
    if (e.t === 'back') dips.push({ x: e.o, a: 7, v: 0 });
    if (e.t === 'meow') pop(e.x, e.y - 6, 'Mrow!', true);
    if (e.t === 'bark') barked = .25;
    if (e.t === 'eat') { pop(e.x, DOG - 34, TREATS[e.k][0] + (e.k === 'lettuce' ? '. Yuck!' : '!'), true); crumbs(e.x, DOG, '#ffcf33', 6, 90); if (e.k === 'lettuce') sad = 1; }
    if (e.t === 'gone') strays.push({ x: e.x, y: FLOOR - R, vx: e.vx * .5, vy: -110, t: 2.5 });
    if (e.t === 'boing') crumbs(e.x, e.y - 8, '#fff', 16, 110);
    if (e.t === 'lost') { sad = 1.4; if (g.state === 'play') { say('Dropped it! Let go to throw again.'); said = now; } }
    if (e.t === 'won') { for (let i = 0; i < 8; i++) crumbs(30 + i * 43, 230, ['#ff86ad', '#ffd23f', '#5aa9f5', '#8fe3c3'][i % 4], 10, 260); setTimeout(ended, 700, g); }
    if (e.t === 'over') setTimeout(ended, 900, g);
  }
  g.ev.length = 0; hud();
}
const ended = q => { if (q === g && $('card').hidden) finish(); };

/* ---------- Drawing ---------- */
const cv = $('view'), c = cv.getContext('2d'), view = { s: 1, ox: 0, oy: 10 };
function measure() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; view.d = Math.min(3, devicePixelRatio || 1); view.s = Math.min(w / 376, h / 552); view.w = w; view.h = h; view.ox = (w / view.s - W) / 2; cv.width = Math.round(w * view.d); cv.height = Math.round(h * view.d); art.setRes(view.s * view.d); roomy = null; }
new ResizeObserver(() => { measure(); draw(); }).observe(stage);
function draw() {
  if (!view.w) return; const k = view.s * view.d;
  if (!roomy) { roomy = document.createElement('canvas'); roomy.width = cv.width; roomy.height = cv.height; const r = roomy.getContext('2d'); r.scale(k, k); art.room(r, theme, view.w / view.s, view.h / view.s, view.ox, view.oy, g.cat ? g.cat.y : 0); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(roomy, 0, 0);
  c.setTransform(k, 0, 0, k, view.ox * k, (view.oy + (shake > 0 ? Math.sin(now * 70) * shake * 3 : 0)) * k);
  c.save(); c.beginPath(); c.rect(0, 0, W, view.h); c.clip();
  for (let r = 0; r < g.rows.length; r++) { const x = g.rowX(r), y = g.rowY(r); for (let i = 0; i < 12; i++) { const q = g.rows[r][i]; if (!q) continue; const j = q.hit > 0 ? Math.sin(q.hit * 30) * 1.6 * q.hit : 0; art.biscuit(c, q, x + i * BW + j, y, i * 7 + (r - g.added) * 5 + 3000); } }
  if (g.cushion) art.cushion(c, now);
  if (g.cat) art.cat(c, g.cat, calm ? 0 : now, now % 4 < .12);
  c.restore();
  for (const q of g.barks) art.bark(c, q.x, q.y);
  const b = g.balls.reduce((a, b) => !a || b.y > a.y ? b : a, null), dx = b ? b.x - g.x : 0, dy = b ? b.y - DOG : -1, dl = Math.hypot(dx, dy) || 1;
  const speed = Math.min(1, Math.abs(g.v) / 220), won = g.state === 'won';
  c.fillStyle = '#0000002e'; c.beginPath(); c.ellipse(g.x, FLOOR + 1.5, g.w / 2, 3.2, 0, 0, 7); c.fill();
  art.dog(c, g.x, DOG - (won && !calm ? Math.abs(Math.sin(now * 9)) * 12 : 0), g.w, face, { run, fast: speed, wag: Math.sin(now * (won ? 26 : 11)) * (sad > 0 ? .1 : 1), dips, honey: g.honey > 0, hot: g.chilli > 0, mood: sad > 0 || g.state === 'lost' ? 'sad' : barked > 0 ? 'bark' : 'happy', look: [dx / dl, dy / dl], blink: now % 3.7 < .11, ear: clamp(-Math.abs(g.v) / 700, -.8, 0) + dips.reduce((a, d) => a - d.a * .04, 0) });
  if (g.honey > 0 && g.honey < 3 && now % .4 < .2) { c.fillStyle = '#ffb412'; c.beginPath(); c.arc(g.x, DOG + 24, 2.4, 0, 7); c.fill(); }
  for (const q of g.treats) art.treat(c, q.k, q.x, q.y, now * 6);
  for (const q of g.balls) art.ball(c, q.x, q.y, q.x * .05 + q.y * .03, g.chilli > 0);
  for (const q of strays) { c.globalAlpha = Math.min(1, q.t); art.ball(c, q.x, q.y, q.x * .15, false); } c.globalAlpha = 1;
  for (const q of bits) { c.globalAlpha = Math.min(1, q.t * 2); c.fillStyle = q.c; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillRect(-q.r, -q.r * .7, q.r * 2, q.r * 1.4); c.restore(); }
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const q of pops) { c.globalAlpha = Math.min(1, q.t * 3); c.font = `400 ${q.big ? 20 : 15}px Bagel, sans-serif`; const y = q.y - (1 - q.t) * 26; c.lineWidth = 4.5; c.strokeStyle = '#3a1408'; c.strokeText(q.s, q.x, y); c.fillStyle = '#fff'; c.fillText(q.s, q.x, y); } c.globalAlpha = 1;
}
function tick(dt) { // everything that only decorates
  now += dt; sad -= dt; barked -= dt; shake = Math.max(0, shake - dt * 4);
  if (Math.abs(g.v) > 45) face = Math.sign(g.v); run += Math.abs(g.v) * dt * .11;
  for (const d of dips) { d.v += (-d.a * 420 - d.v * 14) * dt; d.a += d.v * dt; d.t = (d.t || 0) + dt; } dips = dips.filter(d => d.t < .6);
  for (const q of bits) { q.t -= dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.vx * dt * .08; if (q.y > FLOOR + 4 && q.vy > 0) { q.y = FLOOR + 4; q.vy *= -.3; q.vx *= .6; } } bits = bits.filter(q => q.t > 0);
  for (const q of pops) q.t -= dt * 1.1; pops = pops.filter(q => q.t > 0);
  for (const q of strays) { q.t -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > FLOOR + 6) { q.y = FLOOR + 6; q.vy *= -.5; } } strays = strays.filter(q => q.t > 0);
  for (const row of g.rows) for (const q of row) if (q?.hit > 0) q.hit -= dt * 3;
}
let last = 0, debt = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (paused || document.querySelector('dialog[open]')) return;
  advance(dt); draw();
}
function advance(dt) {
  const k = keys.has('ArrowRight') - keys.has('ArrowLeft'); if (k) g.want = clamp(g.want + k * 520 * dt, g.w / 2, W - g.w / 2);
  for (debt += dt; debt >= DT; debt -= DT) g.step();
  if (g.ev.length) report(); tick(dt);
}

/* ---------- Dialogs ---------- */
$('list').innerHTML = CHAPTERS.map((n, i) => `<h3>${n}</h3><div>${LEVELS.slice(i * 5, i * 5 + 5).map((l, j) => `<button data-n="${i * 5 + j}" aria-label="${i * 5 + j + 1}. ${l.t}">${i * 5 + j + 1}</button>`).join('')}</div>`).join('') + `<button class="wide" data-n="${LAST}">${ENDLESS.t}</button>`;
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); $('levels').close(); open(+b.dataset.n); stage.focus({ preventScroll: true }); } };
$('levelsB').onclick = () => { for (const b of $('list').querySelectorAll('button')) { const n = +b.dataset.n, d = save.done[n]; b.classList.toggle('done', n < LAST && !!d); b.classList.toggle('star', d > 1); b.toggleAttribute('aria-current', n === save.at); if (n === LAST) b.textContent = ENDLESS.t + (save.best[n] ? `, best ${save.best[n]}` : ''); } pause(); $('levels').showModal(); };
$('helpB').onclick = () => { pause(); $('help').showModal(); };
for (const [k, [n, t]] of Object.entries(TREATS)) { const li = document.createElement('li'), q = document.createElement('canvas'); q.width = q.height = 132; q.style.width = q.style.height = '44px'; const x = q.getContext('2d'); x.scale(4, 4); art.treat(x, k, 16.5, 16, 0); li.append(q, Object.assign(document.createElement('span'), { innerHTML: `<b>${n}</b>: ${t}` })); $('legend').append(li); }
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close();
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d) d.close(); };
const label = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); label(); wake(); }; label();

open(save.at); measure(); requestAnimationFrame(frame); document.fonts?.load('20px Bagel');
if (location.hash === '#test') window.dog = { get g() { return g; }, open, advance, draw, get paused() { return paused; } };
