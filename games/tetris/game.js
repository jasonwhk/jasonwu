'use strict';
const $ = id => document.getElementById(id);
const COLS = 10, ROWS = 22, HIDDEN = 2;
const SHAPES = {
  I: ['....', '####', '....', '....'], O: ['##', '##'], T: ['.#.', '###', '...'], S: ['.##', '##.', '...'],
  Z: ['##.', '.##', '...'], J: ['#..', '###', '...'], L: ['..#', '###', '...'],
};
// Light, base and shade of each piece.
const PAINT = {
  I: ['#8ff3ff', '#21c1e6', '#0d86b5'], O: ['#fff19a', '#ffc928', '#d68f0a'], T: ['#eab4ff', '#b655f0', '#7c29b8'],
  S: ['#b8f59a', '#4fc55a', '#23893e'], Z: ['#ffb0a3', '#f5473f', '#b41f33'], J: ['#a9c6ff', '#3f74f2', '#2348b8'], L: ['#ffd3a0', '#ff8a2b', '#c85a0c'],
};
// How a turning piece may slide to fit (the standard rotation system, y pointing up).
const KICK = {
  '01': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]], '10': [[0,0],[1,0],[1,-1],[0,2],[1,2]], '12': [[0,0],[1,0],[1,-1],[0,2],[1,2]], '21': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '23': [[0,0],[1,0],[1,1],[0,-2],[1,-2]], '32': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]], '30': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]], '03': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
};
const KICK_I = {
  '01': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]], '10': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]], '12': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]], '21': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
  '23': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]], '32': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]], '30': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]], '03': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
};
const TURNS = {};
for (const t in SHAPES) {
  TURNS[t] = [SHAPES[t].map(r => [...r].map(c => c === '#'))];
  for (let i = 1; i < 4; i++) { const p = TURNS[t][i - 1], n = p.length; TURNS[t][i] = p.map((r, y) => r.map((_, x) => p[n - 1 - x][y])); }
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

/* ---------- game state ---------- */
let grid, bag, queue, cur, held, canHold, score, lines, level, startLevel, combo, b2b, mode = 'endless';
let state = 'menu', fall = 0, lock = 0, resets = 0, clearing = null, clock = 0, bits = [], thud = 0, soft = false;
const cells = p => { const out = []; TURNS[p.t][p.r].forEach((row, y) => row.forEach((on, x) => on && out.push([p.x + x, p.y + y]))); return out; };
const free = p => cells(p).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || !grid[y][x]));
const draw7 = () => { const a = Object.keys(SHAPES); for (let i = 6; i; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function nextType() { while (queue.length < 6) queue.push(...draw7()); return queue.shift(); }
function spawn(t) {
  cur = { t, r: 0, x: t === 'O' ? 4 : 3, y: 0 };
  fall = 0; lock = 0; resets = 0;
  if (!free(cur)) return over();
  if (free({ ...cur, y: cur.y + 1 })) cur.y++;
  side();
}
function begin(m) {
  mode = m; grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  queue = []; held = null; canHold = true; score = lines = clock = 0; combo = -1; b2b = false; clearing = null; bits = [];
  startLevel = m === 'sprint' ? 1 : +$('start').value; level = startLevel; state = 'play';
  $('menu').close(); $('lvLabel').textContent = m === 'sprint' ? 'Time' : 'Level';
  sky(level); spawn(nextType()); tone(330, .08); hud();
}
const gravity = () => Math.pow(.8 - (Math.min(level, 20) - 1) * .007, Math.min(level, 20) - 1) * 1000;
function moved() { if (resets < 15) { lock = 0; resets++; } }
function shift(d) { if (state !== 'play' || clearing) return false; const p = { ...cur, x: cur.x + d }; if (!free(p)) return false; cur = p; moved(); tone(220, .025, .04); return true; }
function turn(d) {
  if (state !== 'play' || clearing || cur.t === 'O') return;
  const r = (cur.r + d + 4) % 4;
  for (const [dx, dy] of (cur.t === 'I' ? KICK_I : KICK)['' + cur.r + r]) {
    const p = { ...cur, r, x: cur.x + dx, y: cur.y - dy };
    if (free(p)) { cur = p; moved(); tone(392, .04, .05); return; }
  }
}
function down(byHand) { const p = { ...cur, y: cur.y + 1 }; if (!free(p)) return false; cur = p; fall = 0; lock = 0; if (byHand) { score++; hud(); } return true; }
const landing = () => { const p = { ...cur }; while (free({ ...p, y: p.y + 1 })) p.y++; return p; };
function drop() {
  if (state !== 'play' || clearing) return;
  const p = landing(); score += 2 * (p.y - cur.y);
  if (!calm) for (const [x, y] of cells(p)) bits.push({ x: x + .5, y: y - HIDDEN, vx: 0, vy: 0, life: .22, streak: p.y - cur.y, c: PAINT[cur.t][0] });
  cur = p; thud = 1; settle();
}
function hold() {
  if (state !== 'play' || clearing || !canHold) return;
  const t = held; held = cur.t; spawn(t || nextType()); canHold = false; side(); tone(494, .06, .06);
}
function settle() {
  let out = true;
  for (const [x, y] of cells(cur)) { if (y >= 0) grid[y][x] = cur.t; if (y >= HIDDEN) out = false; }
  tone(110, .09, .16, 'triangle');
  if (out) return over();
  canHold = true;
  const full = grid.map((r, y) => r.every(Boolean) ? y : -1).filter(y => y >= 0);
  if (!full.length) { combo = -1; spawn(nextType()); return hud(); }
  combo++;
  const four = full.length === 4, bonus = four && b2b;
  score += ([0, 100, 300, 500, 800][full.length] * (bonus ? 1.5 : 1) + 50 * combo) * level;
  b2b = four; lines += full.length;
  const up = mode === 'sprint' ? 1 : Math.max(startLevel, startLevel + Math.floor(lines / 10));
  const empty = grid.every((r, y) => full.includes(y) || r.every(c => !c));
  shout(empty ? 'All clear!' : up > level ? 'Level ' + up : four ? (bonus ? 'Tetris again!' : 'Tetris!') : combo > 1 ? combo + ' in a row' : '');
  if (empty) score += 2000 * level;
  if (up > level) { level = up; sky(level); }
  full.forEach((y, i) => { tone([523, 659, 784, 1047][i], .22, .12, 'triangle', i * .06); if (!calm) for (let x = 0; x < COLS; x++) for (let k = 0; k < 3; k++) bits.push({ x: x + Math.random(), y: y - HIDDEN + Math.random(), vx: (Math.random() - .5) * 9, vy: -Math.random() * 9, life: .5 + Math.random() * .5, c: PAINT[grid[y][x]][k % 2] }); });
  cur = null; clearing = { rows: full, t: 0 }; hud();
}
function cleared() {
  for (const y of clearing.rows) { grid.splice(y, 1); grid.unshift(Array(COLS).fill(null)); }
  clearing = null;
  if (mode === 'sprint' && lines >= 40) return finish();
  spawn(nextType());
}
const time = ms => `${ms / 60000 | 0}:${String(ms / 1000 % 60 | 0).padStart(2, '0')}.${ms / 100 % 10 | 0}`;
function finish() {
  state = 'menu'; const best = +load('tetris-sprint', 0), t = Math.round(clock), rec = !best || t < best;
  if (rec) save('tetris-sprint', t);
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, .12, 'triangle', i * .1));
  menu(time(t), rec ? 'Your fastest 40 lines so far.' : `Your fastest is ${time(best)}.`);
}
function over() {
  if (state !== 'play') return;
  state = 'menu'; [330, 277, 220, 165].forEach((f, i) => tone(f, .3, .12, 'triangle', i * .14));
  if (mode === 'sprint') return menu('Topped out', `${lines} of 40 lines.`);
  const best = +load('tetris-high-score', 0), rec = score > best; if (rec) save('tetris-high-score', score);
  menu(score.toLocaleString('en'), rec ? 'A new best score!' : `Your best is ${best.toLocaleString('en')}.`);
}
function menu(title, note, paused) {
  $('title').textContent = title; $('title').style.fontSize = title.length > 8 ? '32px' : ''; $('note').textContent = note; $('resume').hidden = !paused;
  $('endless').textContent = paused ? 'Start again' : 'Play'; $('endless').className = paused ? '' : 'main';
  if (!$('menu').open) $('menu').showModal();
}
function pause() { if (state === 'play') { state = 'pause'; menu('Paused', `${lines} lines, ${score.toLocaleString('en')} points`, true); } else if (state === 'pause') resume(); }
function resume() { state = 'play'; $('menu').close(); last = performance.now(); }
function shout(s) { if (!s) return; const e = $('shout'); e.textContent = s; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function hud() { $('score').textContent = score.toLocaleString('en'); $('lines').textContent = mode === 'sprint' ? `${lines}/40` : lines; if (mode !== 'sprint') $('level').textContent = level; }

/* ---------- drawing ---------- */
const ctx = $('board').getContext('2d');
let S = 30, dpr = 1;
function fit(c) { const r = c.getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [w, h]; }
function block(g, x, y, s, t, a = 1) {
  const [hi, mid, lo] = PAINT[t], e = s * .13, p = s * .03, r = s * .16;
  g.globalAlpha = a; g.save(); g.beginPath(); g.roundRect(x + p, y + p, s - 2 * p, s - 2 * p, r); g.clip();
  g.fillStyle = mid; g.fillRect(x, y, s, s);
  g.fillStyle = hi; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x + s - e, y + e); g.lineTo(x + e, y + e); g.lineTo(x + e, y + s - e); g.lineTo(x, y + s); g.fill();
  g.fillStyle = lo; g.beginPath(); g.moveTo(x + s, y + s); g.lineTo(x, y + s); g.lineTo(x + e, y + s - e); g.lineTo(x + s - e, y + s - e); g.lineTo(x + s - e, y + e); g.lineTo(x + s, y); g.fill();
  g.fillStyle = '#ffffff40'; g.beginPath(); g.ellipse(x + s * .36, y + s * .33, s * .17, s * .09, -.6, 0, 7); g.fill();
  g.restore(); g.globalAlpha = 1;
}
function draw(dt) {
  const [w, h] = fit($('board')); S = w / COLS;
  ctx.clearRect(0, 0, w, h); ctx.save();
  if (thud > 0) { ctx.translate(0, Math.sin(thud * Math.PI) * S * .12); thud = calm ? 0 : Math.max(0, thud - dt / 120); }
  ctx.fillStyle = '#150e33d9'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, S * .3); ctx.fill();
  ctx.fillStyle = '#ffffff0b'; for (let x = 0; x < COLS; x += 2) ctx.fillRect(x * S, 0, S, h);
  if (grid) {
    const t = clearing ? clearing.t : 0;
    grid.forEach((row, y) => { if (y < HIDDEN) return; const on = clearing && clearing.rows.includes(y);
      row.forEach((c, x) => { if (!c) return; const gone = on && t * COLS > Math.abs(x - 4.5) * 2; if (!gone) block(ctx, x * S, (y - HIDDEN) * S, S, c); });
      if (on) { ctx.fillStyle = `rgba(255,255,255,${.75 * (1 - t)})`; ctx.fillRect(0, (y - HIDDEN) * S, w, S); } });
    if (cur) {
      const g = landing(); ctx.lineWidth = S * .07; ctx.strokeStyle = PAINT[cur.t][0]; ctx.fillStyle = PAINT[cur.t][1] + '38';
      for (const [x, y] of cells(g)) if (y >= HIDDEN) { ctx.beginPath(); ctx.roundRect(x * S + S * .08, (y - HIDDEN) * S + S * .08, S * .84, S * .84, S * .14); ctx.fill(); ctx.stroke(); }
      for (const [x, y] of cells(cur)) if (y >= HIDDEN) block(ctx, x * S, (y - HIDDEN) * S, S, cur.t, lock > 0 ? 1 - .25 * Math.min(1, lock / 500) : 1);
    }
  }
  const d = dt / 1000;
  bits = bits.filter(b => (b.life -= d) > 0);
  for (const b of bits) { ctx.fillStyle = b.c; if (b.streak !== undefined) { ctx.globalAlpha = b.life * 1.6; ctx.fillRect((b.x - .4) * S, (b.y - b.streak) * S, S * .8, b.streak * S); } else { b.x += b.vx * d; b.y += b.vy * d; b.vy += 26 * d; ctx.globalAlpha = Math.min(1, b.life * 2); ctx.fillRect(b.x * S, b.y * S, S * .2, S * .2); } }
  ctx.globalAlpha = 1; ctx.restore();
}
function little(g, t, cx, cy, s, a) { const m = TURNS[t][0], pts = []; m.forEach((r, y) => r.forEach((v, x) => v && pts.push([x, y]))); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const mx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, my = (Math.min(...ys) + Math.max(...ys) + 1) / 2; for (const [x, y] of pts) block(g, cx + (x - mx) * s, cy + (y - my) * s, s, t, a); }
function side() {
  let c = $('hold'), g = c.getContext('2d'), [w, h] = fit(c); g.clearRect(0, 0, w, h); if (held) little(g, held, w / 2, h / 2, Math.min(w / 4.4, h / 2.4), canHold ? 1 : .4);
  c = $('next'); g = c.getContext('2d'); [w, h] = fit(c); g.clearRect(0, 0, w, h); const n = innerWidth <= 640 ? 3 : 4;
  while (queue && queue.length < n) queue.push(...draw7());
  if (queue) for (let i = 0; i < n; i++) little(g, queue[i], w / 2, h * (i + .5) / n, Math.min(w / 4.4, h / n / 2.7) * (i ? .86 : 1), 1);
}

/* ---------- the sky climbs with the level: dawn, day, dusk, night, space ---------- */
const SKIES = [
  ['#6b4bb0', '#ff8f6b', '#ffd98a', '#7a3d78', .30, '#fff0b8'], ['#3f8fe0', '#8fd6f5', '#fdf0c4', '#3a7d8c', .16, '#fffbe0'], ['#2478d4', '#5fc2f0', '#c9f0f2', '#2c7f74', .07, '#ffffff'],
  ['#3c6fc9', '#f7b267', '#ffe0a1', '#4a5b8f', .22, '#fff0b8'], ['#4b2f8f', '#f0596b', '#ffb35c', '#4a2360', .36, '#ffd37a'], ['#251a63', '#7a3da0', '#f07a8e', '#2a1450', .47, '#ff9d6e'],
  ['#0d1240', '#26308a', '#5f58b8', '#141041', 9, ''], ['#080a2c', '#171d5e', '#3b2f86', '#0c0a2e', 9, ''], ['#05051c', '#160f45', '#51226e', '#0a0626', 9, ''], ['#04030f', '#0c0a2c', '#2a1150', '#070414', 9, ''],
];
function sky(lv) {
  const c = $('sky'), w = c.width = innerWidth, h = c.height = innerHeight, g = c.getContext('2d'), i = Math.min(9, (lv - 1) % 10), k = SKIES[i];
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, k[0]); G.addColorStop(.6, k[1]); G.addColorStop(1, k[2]); g.fillStyle = G; g.fillRect(0, 0, w, h);
  if (i >= 5) for (let n = 0; n < 40 + i * 40; n++) { g.globalAlpha = .3 + rnd() * .7; g.fillStyle = '#fff'; g.beginPath(); g.arc(rnd() * w, rnd() * h * .85, rnd() * 1.5 + .3, 0, 7); g.fill(); }
  g.globalAlpha = 1; const R = Math.max(70, Math.min(w, h) * .13);
  if (k[4] < 1) { const x = w * .8, y = h * (.12 + k[4] * 1.2), a = g.createRadialGradient(x, y, R * .3, x, y, R * 4); a.addColorStop(0, k[5]); a.addColorStop(1, k[5] + '00'); g.globalAlpha = .55; g.fillStyle = a; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.fillStyle = k[5]; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  else { const x = w * .82, y = h * .2; g.fillStyle = i === 8 ? '#f2b27a' : '#f4ecff'; g.beginPath(); g.arc(x, y, R * .8, 0, 7); g.fill(); g.fillStyle = '#0000001c'; for (const [a, b, r] of [[-.3, -.2, .2], [.25, .15, .27], [-.1, .4, .13]]) { g.beginPath(); g.arc(x + a * R, y + b * R, r * R, 0, 7); g.fill(); } if (i === 8) { g.strokeStyle = '#ffe2b8'; g.lineWidth = 9; g.beginPath(); g.ellipse(x, y, R * 1.5, R * .35, -.35, 2.7, 6.75); g.stroke(); } }
  if (i < 6) { g.fillStyle = i < 3 ? '#ffffffd0' : '#ffffff50'; for (let n = 0; n < 6; n++) { const x = rnd() * w, y = h * (.12 + rnd() * .45), s = 26 + rnd() * 38; g.beginPath(); for (const [a, r] of [[-1.5, .6], [-.6, 1], [.5, .85], [1.4, .55]]) g.arc(x + a * s, y, r * s, Math.PI, 0); g.fill(); } }
  for (let l = 0; l < 3; l++) { g.globalAlpha = .45 + l * .275; g.fillStyle = k[3]; g.beginPath(); g.moveTo(0, h); const b = h * (.74 + l * .09); for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, b + Math.sin(x / (190 - l * 30) + l * 2 + 1) * h * .045 + Math.sin(x / 71 + l) * h * .012); g.lineTo(w, h); g.fill(); }
  g.globalAlpha = 1; document.querySelector('meta[name=theme-color]').content = k[0];
}

/* ---------- sound ---------- */
let ac, loud = load('tetris-sound', '1') === '1';
function tone(f, len, vol = .08, type = 'square', wait = 0) {
  if (!loud) return; try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { return; }
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const showSound = () => { $('sound').textContent = loud ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', loud); };

/* ---------- keys: hold a direction and it repeats ---------- */
const DO = { left: () => shift(-1), right: () => shift(1), cw: () => turn(1), ccw: () => turn(-1), drop, hold };
let dir = 0, das = 0;
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'cw', KeyW: 'cw', KeyX: 'cw', KeyZ: 'ccw', Space: 'drop', KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold' };
const steer = a => { DO[a](); if (a === 'left' || a === 'right') { dir = a === 'left' ? -1 : 1; das = -170; } };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (state !== 'menu') { e.preventDefault(); if (!e.repeat) pause(); } return; }
  if (state !== 'play') return;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') { soft = true; e.preventDefault(); } else if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) steer(KEYS[e.code]); }
});
addEventListener('keyup', e => { if (e.code === 'ArrowDown' || e.code === 'KeyS') soft = false; const k = KEYS[e.code]; if (k === 'left' && dir < 0 || k === 'right' && dir > 0) dir = 0; });
for (const b of $('pad').children) { b.addEventListener('pointerdown', e => { e.preventDefault(); steer(b.dataset.do); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => dir = 0); b.addEventListener('click', e => { if (!e.detail) DO[b.dataset.do](); }); }
/* fingers: drag to move, pull down to lower, flick down to drop, flick up to hold, tap to turn */
let f = null;
$('play').addEventListener('pointerdown', e => { if (state !== 'play' || e.target.closest('button')) return; if (e.target.id === 'hold') return hold(); f = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, go: 0, trail: [] }; });
addEventListener('pointermove', e => {
  if (!f || state !== 'play') return; const s = S / dpr * .9;
  while (e.clientX - f.x > s) { f.x += s; f.go = 1; shift(1); } while (f.x - e.clientX > s) { f.x -= s; f.go = 1; shift(-1); }
  f.trail.push([e.clientY, e.timeStamp]); if (f.trail.length > 5) f.trail.shift();
  const v = (e.clientY - f.trail[0][0]) / Math.max(1, e.timeStamp - f.trail[0][1]);
  if (v < .9) while (e.clientY - f.y > s && !clearing && cur) { f.y += s; f.go = 1; down(true); }
});
addEventListener('pointerup', e => {
  if (!f) return; const dx = e.clientX - f.x0, dy = e.clientY - f.y0, ms = e.timeStamp - f.t, [y0, t0] = f.trail[0] || [e.clientY, 0], v = (e.clientY - y0) / Math.max(1, e.timeStamp - t0);
  if (Math.hypot(dx, dy) < 12 && ms < 350) turn(e.clientX < $('board').getBoundingClientRect().left + $('board').clientWidth * .35 ? -1 : 1);
  else if (dy > 50 && v > .7 && Math.abs(dy) > Math.abs(dx)) drop(); else if (dy < -45 && ms < 400 && Math.abs(dy) > Math.abs(dx)) hold();
  f = null;
});
addEventListener('pointercancel', () => f = null);

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(60, now - last); last = now;
  if (state === 'play') {
    clock += dt; if (mode === 'sprint') $('level').textContent = time(clock);
    if (clearing) { clearing.t += dt / 260; if (clearing.t >= 1) cleared(); }
    else if (cur) {
      if (dir) { das += dt; while (das > 45) { das -= 45; if (!shift(dir)) break; } }
      fall += dt; const g = soft ? Math.min(45, gravity()) : gravity();
      while (cur && fall >= g) { const rest = fall - g; if (!down(soft)) { fall = 0; break; } fall = rest; }
      if (cur && !free({ ...cur, y: cur.y + 1 })) { lock += dt; if (lock > 500) settle(); } else lock = 0;
    }
  }
  draw(dt); requestAnimationFrame(frame);
}
$('start').innerHTML = Array.from({ length: 15 }, (_, i) => `<option>${i + 1}</option>`).join('');
$('endless').onclick = () => begin('endless'); $('sprint').onclick = () => begin('sprint'); $('resume').onclick = resume; $('pause').onclick = pause;
$('sound').onclick = e => { loud = !loud; save('tetris-sound', loud ? 1 : 0); showSound(); e.currentTarget.blur(); };
$('menu').addEventListener('cancel', e => { e.preventDefault(); if (state === 'pause') resume(); });
addEventListener('blur', () => { soft = false; dir = 0; if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
addEventListener('resize', () => { sky(level || 1); side(); });
$('how').textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to move, tap to turn, flick down to drop, flick up to hold.' : 'Arrow keys move and turn, space drops, C holds, P pauses.';
showSound(); sky(1);
/* something to look at behind the menu */
grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
['LL..JJJ.SS', 'LTTTOOJSSZ', 'LITZOO.LZZ', 'III.IISSZT'].forEach((r, i) => [...r].forEach((c, x) => { if (c !== '.') grid[18 + i][x] = c; }));
const top0 = +load('tetris-high-score', 0); menu('Tetris', top0 ? `Your best is ${top0.toLocaleString('en')}.` : 'Fill a row and it disappears.');
document.fonts?.ready.then(side); requestAnimationFrame(frame);
