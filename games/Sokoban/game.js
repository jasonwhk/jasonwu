'use strict';
const $ = id => document.getElementById(id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
let best = load('sokoban', {}), n = Math.min(ROOMS.length - 1, load('sokoban-room', 0)), W, H, wall, goal, man, crates, past, moves, pushes, face = [0, 1], route = [], anim = null, won = false, inside;
const key = (x, y) => y * W + x;

function open(i) {
  n = i; save('sokoban-room', n); const rows = ROOMS[n].map; W = Math.max(...rows.map(r => r.length)); H = rows.length; wall = new Set(); goal = new Set(); crates = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => { const k = key(x, y); if (c === '#') wall.add(k); if ('.*+'.includes(c)) goal.add(k); if ('$*'.includes(c)) crates.push({ x, y }); if ('@+'.includes(c)) man = { x, y }; }));
  inside = new Set([key(man.x, man.y)]); const q = [man]; while (q.length) { const p = q.pop(); for (const [dx, dy] of Object.values(DIRS)) { const a = { x: p.x + dx, y: p.y + dy }, k = key(a.x, a.y); if (!wall.has(k) && !inside.has(k)) { inside.add(k); q.push(a); } } }
  past = []; moves = pushes = 0; route = []; anim = null; won = false; face = [0, 1]; $('done').hidden = true; toggle(false); size(); hud();
}
const crateAt = (x, y) => crates.find(c => c.x === x && c.y === y), blocked = (x, y) => wall.has(key(x, y)) || crateAt(x, y);
function step(dx, dy) {
  if (won) return false; if (anim) finish(); face = [dx, dy]; const x = man.x + dx, y = man.y + dy; if (wall.has(key(x, y))) return false;
  const c = crateAt(x, y); if (c && blocked(x + dx, y + dy)) { bump = 1; tone(90, .08, .12); return false; }
  past.push({ man: { ...man }, crates: crates.map(c => ({ ...c })), moves, pushes, face });
  anim = { t: 0, man: { ...man }, crate: c, dx, dy }; man = { x, y }; moves++;
  if (c) { c.x += dx; c.y += dy; pushes++; const on = goal.has(key(c.x, c.y)); on ? (tone(523, .14, .1), tone(784, .2, .08, .07)) : scrape(); } else tone(190 + moves % 2 * 30, .03, .05);
  hud(); if (crates.every(c => goal.has(key(c.x, c.y)))) win(); return true;
}
let bump = 0;
const finish = () => { anim = null; };
function undo() { const p = past.pop(); if (!p) return; ({ man, crates, moves, pushes, face } = p); route = []; anim = null; won = false; $('done').hidden = true; hud(); }
function win() {
  won = true; route = []; const old = best[n], r = ROOMS[n].least, rec = !old || pushes < old; if (rec) { best[n] = pushes; save('sokoban', best); } hud();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, .1, .25 + i * .1));
  setTimeout(() => { if (!won) return; $('done').querySelector('h2').textContent = pushes <= r ? 'Perfect!' : 'All stored away'; $('done').querySelector('p').textContent = pushes <= r ? `${pushes} pushes. Nobody can do it with fewer.` : `${pushes} pushes. It can be done with ${r}.`; $('next').textContent = n + 1 < ROOMS.length ? 'Next room' : 'Back to room 1'; $('done').hidden = false; if (matchMedia('(pointer:fine)').matches) $('next').focus(); }, calm ? 200 : 800);
}
function hud() {
  $('info').textContent = `Room ${n + 1}: ${pushes} push${pushes === 1 ? '' : 'es'}, ${moves} step${moves === 1 ? '' : 's'}${best[n] ? `. Your best ${best[n]}` : ''}`;
  $('undo').disabled = $('reset').disabled = !past.length;
}
function toggle(on) {
  $('rooms').hidden = !on; $('list').setAttribute('aria-expanded', on); if (!on) return;
  $('rooms').querySelector('ol').innerHTML = ROOMS.map((r, i) => `<li><button type="button" data-i="${i}" ${i === n ? 'aria-current="true"' : ''} class="${best[i] ? best[i] <= r.least ? 'best' : 'solved' : ''}" aria-label="Room ${i + 1}, ${best[i] ? `solved in ${best[i]} pushes` : 'not solved yet'}">${i + 1}<small>${best[i] ? best[i] <= r.least ? 'perfect' : best[i] + ' / ' + r.least : ''}</small></button></li>`).join('');
}
function walkTo(x, y) { // shortest way around the crates; a crate next to you gets pushed
  const c = crateAt(x, y), dx = x - man.x, dy = y - man.y; if (Math.abs(dx) + Math.abs(dy) === 1) return step(dx, dy); if (c || blocked(x, y)) return;
  const from = new Map([[key(man.x, man.y), null]]), q = [man]; while (q.length) { const p = q.shift(); if (p.x === x && p.y === y) { route = []; let k = p; while (from.get(key(k.x, k.y))) { const b = from.get(key(k.x, k.y)); route.unshift([k.x - b.x, k.y - b.y]); k = b; } return; } for (const [a, b] of Object.values(DIRS)) { const m = { x: p.x + a, y: p.y + b }, k = key(m.x, m.y); if (!from.has(k) && !blocked(m.x, m.y)) { from.set(k, p); q.push(m); } } }
  tone(90, .08, .1);
}

/* ---------- drawing: straight down, but walls and crates have a front ---------- */
const cv = $('room'), g = cv.getContext('2d'); const T = .24; // how high the walls stand
let S = 40, ox = 0, oy = 0, still;
function size() {
  const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d;
  S = Math.floor(Math.min((r.width - 16) / W, (r.height - 16) / (H + T), 84)); ox = (r.width - S * W) / 2; oy = (r.height - S * (H - T)) / 2;
  still = document.createElement('canvas'); still.width = cv.width; still.height = cv.height; const s = still.getContext('2d'); s.setTransform(d, 0, 0, d, 0, 0); floor(s); g.setTransform(d, 0, 0, d, 0, 0);
}
function floor(s) {
  s.translate(ox, oy); s.scale(S, S); let seed = n + 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const solid = (x, y) => wall.has(key(x, y)) && x >= 0 && x < W; let touch = new Set(); for (const k of inside) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = k + a * W + b; if (wall.has(q)) touch.add(q); }
  for (const k of inside) { const x = k % W, y = k / W | 0; // boards
    for (let i = 0; i < 3; i++) { s.fillStyle = ['#c98f55', '#c1864c', '#cf9760', '#bb8047'][(rnd() * 4) | 0]; s.fillRect(x, y + i / 3, 1.01, .34); s.fillStyle = '#8f5d3066'; s.fillRect(x, y + i / 3, 1.01, .02); if (rnd() < .35) s.fillRect(x + rnd() * .9, y + i / 3, .02, .33); }
    if (wall.has(k - W)) { const f = s.createLinearGradient(0, y, 0, y + .5); f.addColorStop(0, '#3b1d0c90'); f.addColorStop(1, '#3b1d0c00'); s.fillStyle = f; s.fillRect(x, y, 1, .5); }
    if (goal.has(k)) { s.fillStyle = '#7fa05a'; s.fillRect(x + .07, y + .07, .86, .86); s.fillStyle = '#92b56b'; for (let i = 0; i < 9; i++) s.fillRect(x + .07, y + .09 + i * .095, .86, .045); s.fillStyle = '#d8412f'; s.fillRect(x + .07, y + .07, .07, .86); s.fillRect(x + .86, y + .07, .07, .86); s.fillStyle = '#fff4d6'; s.beginPath(); s.arc(x + .5, y + .5, .2, 0, 7); s.fill(); s.fillStyle = '#d8412f'; s.beginPath(); s.arc(x + .5, y + .5, .13, 0, 7); s.fill(); } }
  for (const k of [...touch].sort((a, b) => a - b)) { const x = k % W, y = k / W | 0, front = !solid(x, y + 1) || !touch.has(k + W);
    s.fillStyle = '#2a333f'; s.fillRect(x, y - T, 1.01, 1.01); // roof tiles on top of the wall
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { s.fillStyle = '#46566a'; s.beginPath(); s.arc(x + (i + .5) / 3, y - T + j / 3 + .06, .155, 0, Math.PI); s.fill(); s.fillStyle = '#5f738b'; s.beginPath(); s.arc(x + (i + .5) / 3, y - T + j / 3 + .04, .1, 0, Math.PI); s.fill(); }
    if (front) { s.fillStyle = '#f6ecd6'; s.fillRect(x, y + 1 - T, 1.01, T); s.fillStyle = '#2b1a10'; s.fillRect(x, y + .97 - T, 1.01, .05); s.fillRect(x, y + .95, 1.01, .05); s.fillRect(x + .47, y + 1 - T, .06, T); } }
}
function crate(x, y, on, lift) {
  g.save(); g.translate(x, y - lift); g.fillStyle = '#2b130860'; g.beginPath(); g.ellipse(.52, .93 + lift, .47, .13, 0, 0, 7); g.fill();
  const a = on ? ['#ffcf6b', '#eeb045', '#b97a1f', '#c98a2a'] : ['#e9b678', '#d59b58', '#8f5a2a', '#a86f38'];
  g.fillStyle = a[3]; g.beginPath(); g.roundRect(.07, .5, .86, .44, .04); g.fill(); g.fillStyle = a[2]; g.fillRect(.07, .56, .86, .035); g.fillRect(.07, .73, .86, .025); for (const q of [.07, .2, .775, .905]) g.fillRect(q, .56, .025, .38);
  g.fillStyle = a[1]; g.beginPath(); g.roundRect(.07, -.18, .86, .74, .04); g.fill(); g.fillStyle = a[0]; for (let i = 0; i < 4; i++) g.fillRect(.1 + i * .205, -.15, .185, .68); g.fillStyle = a[1]; g.fillRect(.07, -.08, .86, .1); g.fillRect(.07, .36, .86, .1); g.fillStyle = a[2]; for (const p of [.15, .85]) for (const q of [-.03, .41]) { g.beginPath(); g.arc(p, q, .022, 0, 7); g.fill(); }
  g.fillStyle = on ? '#d8412f' : '#7a4a20'; g.beginPath(); g.arc(.5, .19, .15, 0, 7); g.fill(); g.fillStyle = a[0]; g.font = '.2px "Dela Gothic One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('倉', .5, .195);
  g.restore();
}
function keeper(x, y, walk, push, now) {
  const [fx, fy] = face, sw = Math.sin(walk * Math.PI * 2) * .07, hop = Math.abs(Math.sin(walk * Math.PI)) * .05 + (won && !calm ? Math.abs(Math.sin(now / 130)) * .16 : 0), blob = (c, p) => { g.fillStyle = c; g.beginPath(); p(); g.fill(); };
  g.save(); g.translate(x + .5, y + .5); blob('#2b130860', () => g.ellipse(0, .4, .28, .1, 0, 0, 7)); g.translate(0, -hop);
  for (const s of [-1, 1]) blob('#26354d', () => g.roundRect(s * .11 - .07, .2 + s * sw, .14, .2, .05));
  const arm = s => { const ax = won ? s * .3 : fx ? fx * (push ? .34 : .1) : s * .25, ay = won ? -.36 : fy < 0 && push ? -.2 : push && fy > 0 ? .28 : .1 + s * sw * .8; g.lineCap = 'round'; g.lineWidth = .13; g.strokeStyle = '#1b4f9c'; g.beginPath(); g.moveTo(s * .2, -.04); g.lineTo(ax, ay); g.stroke(); blob('#f2c199', () => g.arc(ax, ay, .062, 0, 7)); };
  if (fy < 0) { arm(-1); arm(1); }
  blob('#2563bd', () => g.roundRect(-.24, -.14, .48, .42, .1)); if (fy >= 0) { g.fillStyle = '#fff4d6'; g.beginPath(); g.moveTo(-.07 + fx * .1, -.14); g.lineTo(.07 + fx * .1, -.14); g.lineTo(fx * .1, .08); g.fill(); } else blob('#fff4d6', () => g.arc(0, .04, .09, 0, 7)); g.fillStyle = '#d8412f'; g.fillRect(-.24, .13, .48, .07);
  blob('#f2c199', () => g.ellipse(0, -.32, .23, .215, 0, 0, 7)); 
  if (fy < 0) blob('#2b1a10', () => g.ellipse(0, -.33, .235, .22, 0, 0, 7)); else { blob('#2b1a10', () => { g.ellipse(-fx * .06, -.38, .24, .2, 0, Math.PI, 0); }); const blink = now % 3700 < 110; for (const s of [-1, 1]) { const ex = s * (fx ? .06 : .085) + fx * .1; if (blink || won) { g.strokeStyle = '#2b1a10'; g.lineWidth = .025; g.beginPath(); g.arc(ex, -.28, .032, won ? Math.PI : 0, won ? 0 : Math.PI); g.stroke(); } else blob('#2b1a10', () => g.arc(ex, -.29, .032, 0, 7)); blob('#ee8f7a', () => g.arc(ex + s * .06, -.215, .035, 0, 7)); } }
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-.245, -.47, .49, .1, .04); g.fill(); g.fillStyle = '#d8412f'; if (fy >= 0) { g.beginPath(); g.arc(fx * .12, -.42, .035, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(0, -.42); g.lineTo(-.12, -.3); g.lineTo(-.04, -.28); g.lineTo(0, -.4); g.lineTo(.07, -.27); g.lineTo(.13, -.31); g.fill(); }
  if (fy >= 0) { arm(-1); arm(1); } g.restore();
}
let last = 0, stride = 0, idle = 0;
function frame(now) {
  const dt = Math.min(60, now - last); last = now;
  if (anim) { anim.t += dt / (calm ? 1 : route.length ? 85 : 120); if (anim.t >= 1) { anim = null; idle = 0; } }
  if (!anim && route.length && !won) step(...route.shift()); if (!anim && held) step(...held);
  bump = Math.max(0, bump - dt / 160); const e = anim ? 1 - Math.min(1, anim.t) : 0; if (anim) stride += dt / 240; else if ((idle += dt) > 80) stride = 0;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(still, 0, 0); g.restore(); g.save(); g.translate(ox, oy); g.scale(S, S);
  const all = crates.map(c => { const m = anim && anim.crate === c; return { y: c.y - (m ? anim.dy * e : 0), x: c.x - (m ? anim.dx * e : 0), c }; }); const m = { x: man.x - (anim ? anim.dx * e : 0) + face[0] * bump * .08, y: man.y - (anim ? anim.dy * e : 0) + face[1] * bump * .08 }; all.push(m); all.sort((a, b) => a.y - b.y || (a.c ? -1 : 1));
  for (const o of all) o.c ? crate(o.x, o.y, goal.has(key(o.c.x, o.c.y)) && !(anim && anim.crate === o.c && e > .3), won && !calm ? Math.max(0, Math.sin(now / 160 + o.x)) * .06 : 0) : keeper(o.x, o.y, stride, anim?.crate || bump, now);
  // walls in front hide what is behind them
  const d = cv.width / cv.clientWidth; for (const o of all) { const x = Math.floor(o.x), y = Math.ceil(o.y) + 1; for (const q of [x, x + 1]) if (wall.has(key(q, y))) { const sx = (ox + q * S) * d, sy = (oy + (y - T) * S) * d; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, sx, sy, S * d, S * T * d, sx, sy, S * d, S * T * d); g.restore(); } }
  g.restore(); requestAnimationFrame(frame);
}

/* ---------- sound ---------- */
let ac; const audio = () => { try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch {} };
function tone(f, len, v, wait = 0) { const a = audio(); if (!a) return; const t = a.currentTime + wait, o = a.createOscillator(), q = a.createGain(); o.type = 'triangle'; o.frequency.value = f; q.gain.setValueAtTime(v, t); q.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(q).connect(a.destination); o.start(t); o.stop(t + len); }
let hiss; function scrape() { const a = audio(); if (!a) return; if (!hiss) { hiss = a.createBuffer(1, a.sampleRate * .16, a.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / d.length * Math.PI); } const s = a.createBufferSource(), f = a.createBiquadFilter(), q = a.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = 420; q.gain.value = .35; s.connect(f).connect(q).connect(a.destination); s.start(); }

/* ---------- keys, taps, swipes ---------- */
let held = null; const K = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) { if (e.code === 'KeyZ') { e.preventDefault(); undo(); } return; }
  if (e.code === 'Escape') return toggle(false); if (!$('rooms').hidden) return;
  const d = K[e.code]; if (d) { e.preventDefault(); if (!e.repeat) { route = []; step(...DIRS[d]); clearTimeout(rep); rep = setTimeout(() => held = DIRS[d], 230); } } else if (e.code === 'KeyU' || e.code === 'KeyZ' || e.code === 'Backspace') { e.preventDefault(); undo(); } else if (e.code === 'KeyR') open(n);
});
let rep = 0; const let_go = () => { clearTimeout(rep); held = null; }; addEventListener('keyup', let_go); addEventListener('blur', let_go);
let p = null;
cv.addEventListener('pointerdown', e => { toggle(false); p = { x: e.clientX, y: e.clientY, far: false }; });
addEventListener('pointermove', e => { if (!p) return; const x = e.clientX - p.x, y = e.clientY - p.y, need = p.far ? S * .8 : 24; if (Math.max(Math.abs(x), Math.abs(y)) < need) return; route = []; Math.abs(x) > Math.abs(y) ? step(Math.sign(x), 0) : step(0, Math.sign(y)); p = { x: e.clientX, y: e.clientY, far: true }; });
addEventListener('pointerup', e => { if (p && !p.far) { const r = cv.getBoundingClientRect(); walkTo(Math.floor((e.clientX - r.left - ox) / S), Math.floor((e.clientY - r.top - oy) / S)); } p = null; }); addEventListener('pointercancel', () => p = null);
$('undo').onclick = undo; $('reset').onclick = () => open(n); $('next').onclick = () => { open((n + 1) % ROOMS.length); $('next').blur(); }; $('list').onclick = () => toggle($('rooms').hidden);
$('rooms').onclick = e => { const b = e.target.closest('button'); if (b) open(+b.dataset.i); };
addEventListener('resize', size); document.fonts?.load('20px "Dela Gothic One"', '倉');
open(n); requestAnimationFrame(frame);
