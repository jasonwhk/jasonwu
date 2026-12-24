'use strict';
const $ = id => document.getElementById(id), N = 20;
const load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const SPEED = { slow: ['Slow', 190], normal: ['Normal', 130], fast: ['Fast', 90] };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let speed = SPEED[load('snake-speed')] ? load('snake-speed') : 'normal', fence = load('snake-fence', '1') === '1';
$('speed').insertAdjacentHTML('beforeend', Object.entries(SPEED).map(([k, v]) => `<label><input type="radio" name="speed" value="${k}" ${k === speed ? 'checked' : ''}>${v[0]}</label>`).join(''));
$('fence').checked = fence;
const bestKey = () => fence ? 'snake-best' : 'snake-best-open';

let snake, prev, dir, turns, fruit, gold, score, state = 'menu', step = 0, grow, bits = [], t0 = 0, tongue = 0, bulge = [];
const same = (a, b) => a.x === b.x && a.y === b.y;
const KINDS = ['apple', 'strawberry', 'pear', 'blueberry', 'plum'];
function empty() { const out = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!snake.some(s => s.x === x && s.y === y) && !(fruit && fruit.x === x && fruit.y === y)) out.push({ x, y }); return out[Math.random() * out.length | 0]; }
const plant = () => { const f = empty(); fruit = f && { ...f, k: KINDS[Math.random() * KINDS.length | 0], age: 0 }; };
function fresh() { snake = [0, 1, 2, 3].map(i => ({ x: 10 - i, y: 10 })); prev = snake.map(s => ({ ...s })); dir = { x: 1, y: 0 }; turns = []; score = grow = 0; gold = null; fruit = null; bulge = []; step = 0; plant(); }
function start() { fresh(); state = 'play'; $('card').hidden = true; $('pause').hidden = false; hud(); tone(440, .1); }
function hud() { $('score').textContent = score; const b = +load(bestKey(), 0); $('best').textContent = b ? `best ${b}` : ''; }
function card(title, note, go) { $('title').textContent = title; $('note').textContent = note; $('go').textContent = go; $('card').hidden = false; $('pause').hidden = true; }
function pause() { if (state !== 'play') return; state = 'pause'; card('Paused', `${score} so far.`, 'Keep going'); $('speed').disabled = $('fence').disabled = true; }
function resume() { state = 'play'; $('card').hidden = true; $('pause').hidden = false; $('speed').disabled = $('fence').disabled = false; }
function end(won) {
  state = 'over'; const b = +load(bestKey(), 0), rec = score > b; if (rec) save(bestKey(), score); hud();
  if (won) [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, .12, i * .1)); else { tone(150, .35, .2, 0, 'sawtooth'); tone(95, .4, .2, .1, 'sawtooth'); }
  setTimeout(() => { if (state === 'over') { card(won ? 'The garden is full!' : score ? `${score} point${score > 1 ? 's' : ''}` : 'Ouch!', rec ? 'That is your best yet.' : b ? `Your best is ${b}.` : 'Swipe earlier than you think.', 'Play again'); } }, calm ? 100 : 700);
}
function turn(x, y) {
  if (state === 'menu') return; if (state !== 'play') return;
  const from = turns.at(-1) || dir; if (x === -from.x && y === -from.y || x === from.x && y === from.y || turns.length > 2) return; turns.push({ x, y });
}
function tick() {
  dir = turns.shift() || dir;
  let h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  if (!fence) h = { x: (h.x + N) % N, y: (h.y + N) % N };
  const body = grow ? snake : snake.slice(0, -1);
  if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || body.some(s => same(s, h))) return end(false);
  prev = snake.map(s => ({ ...s })); snake.unshift(h);
  if (grow) { grow--; prev.push({ ...prev.at(-1) }); } else snake.pop();
  bulge = bulge.map(b => b + 1).filter(b => b < snake.length);
  const eat = (f, n, notes) => { score += n; grow++; bulge.push(0); burst(f, f.k === 'gold' ? '#ffd23f' : '#ffffff'); notes.forEach((q, i) => tone(q, .12, .1, i * .06)); hud(); };
  if (fruit && same(h, fruit)) { eat(fruit, 1, [523, 784]); plant(); if (!fruit) return end(true); if (score % 6 === 0 && !gold) { const g = empty(); if (g) gold = { ...g, k: 'gold', age: 0, left: 45 }; } }
  if (gold) { if (same(h, gold)) { eat(gold, 3, [659, 880, 1175]); gold = null; } else if (--gold.left < 0) gold = null; }
}
function burst(f, c) { if (!calm) for (let i = 0; i < 14; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 5; bits.push({ x: f.x + .5, y: f.y + .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, c }); } }

/* ---------- drawing ---------- */
const cv = $('game'), g = cv.getContext('2d'); let C = 20, ox = 0, oy = 0, W = 0, H = 0, lawn;
function size() {
  const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d;
  C = Math.floor(Math.min(W - 28, H - 34) / N * 2) / 2; ox = (W - C * N) / 2; oy = Math.max(16, (H - C * N) * (H > W ? .35 : .5));
  lawn = document.createElement('canvas'); lawn.width = cv.width; lawn.height = cv.height; const l = lawn.getContext('2d'); l.scale(d, d); garden(l); g.setTransform(d, 0, 0, d, 0, 0);
}
function garden(l) {
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, S = C * N;
  l.fillStyle = '#7cc94b'; l.fillRect(0, 0, W, H);
  l.fillStyle = '#6cb93e'; for (let i = 0; i < W * H / 1500; i++) { const x = rnd() * W, y = rnd() * H; l.beginPath(); l.moveTo(x - 4, y); l.quadraticCurveTo(x - 3, y - 6, x - 5, y - 9); l.quadraticCurveTo(x, y - 6, x, y); l.quadraticCurveTo(x + 2, y - 6, x + 5, y - 8); l.quadraticCurveTo(x + 4, y - 3, x + 3, y); l.fill(); }
  for (let i = 0; i < W * H / 5200; i++) { const x = rnd() * W, y = rnd() * H, r = 3 + rnd() * 3; if (x > ox - 22 && x < ox + S + 22 && y > oy - 22 && y < oy + S + 22) continue; l.fillStyle = ['#fff', '#ff8fab', '#ffd23f', '#b79cff'][rnd() * 4 | 0]; for (let k = 0; k < 5; k++) { l.beginPath(); l.arc(x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * .72, 0, 7); l.fill(); } l.fillStyle = '#f29f05'; l.beginPath(); l.arc(x, y, r * .6, 0, 7); l.fill(); }
  l.fillStyle = '#4b8f2b55'; l.beginPath(); l.roundRect(ox - 8, oy - 2, S + 20, S + 18, 14); l.fill();
  l.save(); l.beginPath(); l.roundRect(ox - 6, oy - 6, S + 12, S + 12, 10); l.clip(); l.fillStyle = '#a9dc62'; l.fillRect(ox - 6, oy - 6, S + 12, S + 12); l.fillStyle = '#9ad353'; for (let y = 0; y < N; y++) for (let x = y % 2; x < N; x += 2) l.fillRect(ox + x * C, oy + y * C, C, C); l.restore();
  if (fence) { const n = Math.round(S / 26), post = (x, y, w, h) => { l.fillStyle = '#c9a06a'; l.beginPath(); l.roundRect(x + 1.500, y + 2, w, h, 3); l.fill(); l.fillStyle = '#fff6df'; l.beginPath(); l.roundRect(x, y, w, h, 3); l.fill(); };
    for (const y of [oy - 10, oy + S + 3]) { post(ox - 10, y, S + 20, 6); } for (const x of [ox - 10, ox + S + 3]) post(x, oy - 10, 6, S + 19);
    for (let i = 0; i <= n; i++) { const p = i * S / n; post(ox + p - 4, oy - 14, 8, 13); post(ox + p - 4, oy + S, 8, 13); if (i && i < n) { post(ox - 12, oy + p - 4, 11, 8); post(ox + S + 1, oy + p - 4, 11, 8); } } }
  else { l.setLineDash([2, 10]); l.lineCap = 'round'; l.lineWidth = 5; l.strokeStyle = '#fff'; l.beginPath(); l.roundRect(ox - 5, oy - 5, S + 10, S + 10, 10); l.stroke(); }
}
function food(f, now) {
  f.age = Math.min(1, f.age + .06); const hop = calm ? 1 : 1 + Math.sin(now / 260) * .06, s = C * .5 * (calm ? 1 : 1 - Math.pow(1 - f.age, 3)) * hop, x = ox + (f.x + .5) * C, y = oy + (f.y + .5) * C;
  if (f.k === 'gold' && f.left < 12 && !calm && now % 300 < 120) return;
  g.fillStyle = '#4b8f2b50'; g.beginPath(); g.ellipse(x, y + s * .85, s * .8, s * .28, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.scale(s, s);
  const blob = (c, p) => { g.fillStyle = c; g.beginPath(); p(); g.fill(); }, shine = () => blob('#ffffff90', () => g.ellipse(-.35, -.2, .16, .28, .5, 0, 7)), leaf = () => { g.strokeStyle = '#6b3f1d'; g.lineWidth = .14; g.beginPath(); g.moveTo(0, -.6); g.quadraticCurveTo(0, -.95, .15, -1.1); g.stroke(); blob('#2f8f3a', () => { g.moveTo(.1, -.8); g.quadraticCurveTo(.45, -1.25, .85, -.95); g.quadraticCurveTo(.5, -.6, .1, -.8); }); };
  if (f.k === 'apple' || f.k === 'gold') { blob(f.k === 'gold' ? '#ffc21c' : '#e5383b', () => { g.moveTo(0, -.55); g.bezierCurveTo(.9, -1, 1.2, .2, .55, .8); g.quadraticCurveTo(.25, 1, 0, .85); g.quadraticCurveTo(-.25, 1, -.55, .8); g.bezierCurveTo(-1.2, .2, -.9, -1, 0, -.55); }); leaf(); shine(); }
  else if (f.k === 'strawberry') { blob('#f0324b', () => { g.moveTo(0, 1); g.bezierCurveTo(-1.2, .3, -1, -.75, 0, -.6); g.bezierCurveTo(1, -.75, 1.2, .3, 0, 1); }); g.fillStyle = '#ffd98a'; for (const [a, b] of [[-.4, -.1], [.1, 0], [.5, -.15], [-.15, .4], [.3, .4]]) { g.beginPath(); g.ellipse(a, b, .06, .1, 0, 0, 7); g.fill(); } blob('#2f8f3a', () => { g.moveTo(0, -1); for (const [a, b] of [[.25, -.7], [.75, -.75], [.4, -.45], [0, -.25], [-.4, -.45], [-.75, -.75], [-.25, -.7]]) g.lineTo(a, b); }); }
  else if (f.k === 'pear') { blob('#d9d23a', () => { g.moveTo(0, -.85); g.bezierCurveTo(.5, -.85, .35, -.2, .7, .15); g.bezierCurveTo(1, .8, .4, 1, 0, .95); g.bezierCurveTo(-.4, 1, -1, .8, -.7, .15); g.bezierCurveTo(-.35, -.2, -.5, -.85, 0, -.85); }); leaf(); shine(); }
  else if (f.k === 'blueberry') { blob('#3d56c9', () => g.arc(0, .1, .85, 0, 7)); blob('#24358c', () => { for (let i = 0; i < 10; i++) g.lineTo(Math.cos(i * .628) * (i % 2 ? .18 : .42), -.1 + Math.sin(i * .628) * (i % 2 ? .18 : .42)); }); shine(); }
  else { blob('#8b3fae', () => g.ellipse(0, .1, .78, .88, 0, 0, 7)); g.strokeStyle = '#642a82'; g.lineWidth = .1; g.beginPath(); g.moveTo(.05, -.7); g.quadraticCurveTo(.4, .1, .05, .95); g.stroke(); leaf(); shine(); }
  g.restore();
}
function points(k) { // where every part of the snake is between two steps
  return snake.map((s, i) => { let p = prev[i] || s, dx = s.x - p.x, dy = s.y - p.y; if (Math.abs(dx) > 1) dx -= Math.sign(dx) * N; if (Math.abs(dy) > 1) dy -= Math.sign(dy) * N; return { x: p.x + dx * k + .5, y: p.y + dy * k + .5 }; });
}
function paintSnake(k, now) {
  const P = points(k), runs = [[]], n = P.length; // the body runs through the middle of cells, so corners stay round
  const path = []; path.push(P[0]); for (let i = 1; i < n; i++) path.push(i < n - 1 ? { x: snake[i].x + .5, y: snake[i].y + .5 } : P[i]);
  for (let i = 0; i < n; i++) { const a = path[i - 1], b = path[i]; if (a && (Math.abs(a.x - b.x) > 5 || Math.abs(a.y - b.y) > 5)) { const mv = { x: Math.abs(a.x - b.x) > 5 ? Math.sign(a.x - b.x) * N : 0, y: Math.abs(a.y - b.y) > 5 ? Math.sign(a.y - b.y) * N : 0 }; runs.at(-1).push({ x: b.x + mv.x, y: b.y + mv.y, i }); runs.push([{ x: a.x - mv.x, y: a.y - mv.y, i: i - 1 }]); } runs.at(-1).push({ ...b, i }); }
  g.save(); g.beginPath(); g.rect(ox - 6, oy - 6, C * N + 12, C * N + 12); g.clip(); g.translate(ox, oy); g.scale(C, C);
  const dots = []; for (const r of runs) for (let i = 0; i < r.length - 1; i++) for (let s = 0; s < 8; s++) { const a = r[i], b = r[i + 1], u = s / 8, m1 = i ? { x: (r[i - 1].x + a.x) / 2, y: (r[i - 1].y + a.y) / 2 } : a, m2 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; // curve through the midpoints
    const q = v => [(1 - v) ** 2 * m1.x + 2 * v * (1 - v) * a.x + v * v * m2.x, (1 - v) ** 2 * m1.y + 2 * v * (1 - v) * a.y + v * v * m2.y]; const [x, y] = q(u); dots.push([x, y, a.i + u]); if (i === r.length - 2 && s === 7) for (let e = 0; e <= 4; e++) dots.push([m2.x + (b.x - m2.x) * e / 4, m2.y + (b.y - m2.y) * e / 4, a.i + 1 + e / 5]); }
  const rad = i => { const t = Math.min(1, (n - i) / 3.2); let r = .39 * (.35 + .65 * t); for (const b of bulge) r += .1 * Math.exp(-((i - b - k) ** 2) * 2); return i < .3 ? Math.max(r, .4) : r; };
  g.fillStyle = '#4b8f2b60'; for (const [x, y, i] of dots) { g.beginPath(); g.arc(x + .06, y + .16, rad(i), 0, 7); g.fill(); }
  const dead = state === 'over';
  for (let j = dots.length - 1; j >= 0; j--) { const [x, y, i] = dots[j]; g.fillStyle = dead ? '#7b6f9e' : '#4336b8'; g.beginPath(); g.arc(x, y, rad(i), 0, 7); g.fill(); }
  for (let j = dots.length - 1; j >= 0; j--) { const [x, y, i] = dots[j]; g.fillStyle = Math.floor(i * 1.0 + 1) % 3 === 0 ? (dead ? '#e8dcc0' : '#ffb627') : dead ? '#9288b5' : '#6a5cf0'; g.beginPath(); g.arc(x - .03, y - .04, rad(i) * .82, 0, 7); g.fill(); }
  // head
  const h = P[0]; let a = Math.atan2(dir.y, dir.x); g.translate(h.x, h.y); g.rotate(a);
  if (!dead && (tongue = now % 2300) < 260) { g.strokeStyle = '#e5383b'; g.lineWidth = .09; g.lineCap = 'round'; g.beginPath(); g.moveTo(.4, 0); g.lineTo(.78, 0); g.lineTo(.95, -.13); g.moveTo(.78, 0); g.lineTo(.95, .13); g.stroke(); }
  g.fillStyle = dead ? '#7b6f9e' : '#4336b8'; g.beginPath(); g.ellipse(.1, 0, .53, .47, 0, 0, 7); g.fill(); g.fillStyle = dead ? '#9288b5' : '#6a5cf0'; g.beginPath(); g.ellipse(.08, 0, .46, .4, 0, 0, 7); g.fill();
  g.fillStyle = '#ff9db5'; for (const s of [-1, 1]) { g.beginPath(); g.arc(.36, s * .27, .07, 0, 7); g.fill(); }
  const f = gold || fruit, la = f ? Math.atan2(f.y + .5 - h.y, f.x + .5 - h.x) - a : 0;
  for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(.12, s * .25, .17, 0, 7); g.fill(); if (dead) { g.strokeStyle = '#20153f'; g.lineWidth = .06; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(.04, s * .25 - q * .08); g.lineTo(.2, s * .25 + q * .08); } g.stroke(); } else { g.fillStyle = '#20153f'; g.beginPath(); g.arc(.12 + Math.cos(la) * .07, s * .25 + Math.sin(la) * .07, .095, 0, 7); g.fill(); } }
  g.restore();
}
let last = 0;
function frame(now) {
  const dt = Math.min(100, now - last); last = now; const ms = SPEED[speed][1];
  if (state === 'play') { step += dt; while (step >= ms && state === 'play') { step -= ms; tick(); } }
  if (state === 'over') step = Math.min(step, ms);
  g.clearRect(0, 0, W, H); g.drawImage(lawn, 0, 0, W, H); if (fruit) food(fruit, now); if (gold) food(gold, now + 400);
  paintSnake(state === 'over' ? 1 : Math.min(1, step / ms), now);
  bits = bits.filter(b => (b.life -= dt / 1000) > 0); for (const b of bits) { b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000; g.globalAlpha = b.life * 2; g.fillStyle = b.c; g.beginPath(); g.arc(ox + b.x * C, oy + b.y * C, C * .13, 0, 7); g.fill(); } g.globalAlpha = 1;
  requestAnimationFrame(frame);
}
let ac; function tone(f, len, v = .1, wait = 0, type = 'triangle') { try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + wait, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + len); } catch {} }

const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return; if (KEYS[e.code] && state === 'play') { e.preventDefault(); if (!e.repeat) turn(...KEYS[e.code]); }
  else if ((e.code === 'Space' || e.code === 'KeyP') && state === 'play') { e.preventDefault(); pause(); } else if ((e.code === 'Space' || e.code === 'KeyP') && !$('card').hidden && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); $('go').click(); } else if (e.code === 'KeyR' && state !== 'menu') { if (state === 'pause') resume(); start(); }
});
let p = null; // a swipe turns as soon as it is clear, and one touch can turn several times
addEventListener('pointerdown', e => { if (!e.target.closest('button,a,#card')) p = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (!p) return; const x = e.clientX - p[0], y = e.clientY - p[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; Math.abs(x) > Math.abs(y) ? turn(Math.sign(x), 0) : turn(0, Math.sign(y)); p = [e.clientX, e.clientY]; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => p = null);
$('go').onclick = () => state === 'pause' ? resume() : start(); $('pause').onclick = pause;
$('speed').onchange = e => { speed = e.target.value; save('snake-speed', speed); };
$('fence').onchange = e => { fence = e.target.checked; save('snake-fence', fence ? 1 : 0); size(); hud(); };
document.addEventListener('visibilitychange', () => document.hidden && pause()); addEventListener('blur', pause); addEventListener('resize', size);
fresh(); snake = [[14, 3], [13, 3], [12, 3], [11, 3], [10, 3], [9, 3], [9, 2], [8, 2], [7, 2], [6, 2], [5, 2], [5, 3], [4, 3]].map(([x, y]) => ({ x, y })); prev = snake.map(s => ({ ...s })); fruit = { x: 16, y: 3, k: 'apple', age: 0 };
$('note').textContent = matchMedia('(pointer: coarse)').matches ? 'Swipe anywhere to steer.' : 'Steer with the arrow keys. Space pauses.'; hud(); size(); requestAnimationFrame(frame);
