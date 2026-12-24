'use strict';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return localStorage.getItem('familyDice.' + k) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('familyDice.' + k, v); } catch {} };
/* ---------- small vectors ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / Math.hypot(...a));
const qm = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const spin = (ax, t) => { const s = Math.sin(t / 2); return [Math.cos(t / 2), ax[0] * s, ax[1] * s, ax[2] * s]; };
const rot = (q, v) => { const u = [q[1], q[2], q[3]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[0])), cross(u, t)); };
const toward = (a, b) => { const c = dot(a, b); if (c < -.9999) return spin(unit(cross(a, Math.abs(a[0]) < .9 ? [1, 0, 0] : [0, 1, 0])), Math.PI); const x = cross(a, b), q = [1 + c, ...x], l = Math.hypot(...q); return q.map(v => v / l); };

/* ---------- the solids: corners are enough, the flat sides are found from them ---------- */
const P = (1 + Math.sqrt(5)) / 2, pm = [-1, 1];
const CORNERS = {
  2: Array.from({ length: 40 }, (_, i) => { const a = (i >> 1) * Math.PI / 10; return [Math.cos(a), Math.sin(a), i % 2 ? .11 : -.11]; }),
  4: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], 6: pm.flatMap(x => pm.flatMap(y => pm.map(z => [x, y, z]))), 8: [0, 1, 2].flatMap(i => pm.map(s => [0, 1, 2].map(j => j === i ? s : 0))),
  10: [...Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), (i % 2 ? 1 : -1) * .1056]), [0, 0, 1], [0, 0, -1]],
  12: [...pm.flatMap(x => pm.flatMap(y => pm.map(z => [x, y, z]))), ...pm.flatMap(a => pm.flatMap(b => [[0, a / P, b * P], [a / P, b * P, 0], [a * P, 0, b / P]]))],
  20: pm.flatMap(a => pm.flatMap(b => [[0, a, b * P], [a, b * P, 0], [a * P, 0, b]])),
};
const HUE = { 2: ['#ffd86b', '#8a5200'], 4: ['#ff9f43', '#5b1d00'], 6: ['#fff7e6', '#c02032'], 8: ['#5ec8f2', '#07304f'], 10: ['#c58cff', '#2f0a5c'], 12: ['#ff7d9c', '#5b0424'], 20: ['#f04b43', '#fff3d9'] };
const SOLID = {};
for (const k in CORNERS) {
  const v = CORNERS[k].map(p => mul(p, 1 / Math.max(...CORNERS[k].map(q => Math.hypot(...q))))), faces = [];
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) for (let c = b + 1; c < v.length; c++) {
    let n = cross(sub(v[b], v[a]), sub(v[c], v[a])); if (Math.hypot(...n) < 1e-6) continue; n = unit(n); let d = dot(n, v[a]); if (d < 0) { n = mul(n, -1); d = -d; }
    if (v.some(p => dot(n, p) > d + 1e-3) || faces.some(f => dot(f.n, n) > .9999)) continue;
    const on = v.filter(p => dot(n, p) > d - 1e-3), mid = mul(on.reduce(add), 1 / on.length), x = unit(sub(on[0], mid)), y = cross(n, x);
    on.sort((p, q) => Math.atan2(dot(sub(p, mid), y), dot(sub(p, mid), x)) - Math.atan2(dot(sub(q, mid), y), dot(sub(q, mid), x))); faces.push({ n, c: on, mid });
  }
  const out = []; const pool = (+k === 2 ? faces.filter(f => f.c.length > 4) : faces).slice(); // opposite sides add up, as on real dice
  const total = pool.length; let lo = 1, hi = total; while (pool.length) { const f = pool.shift(), j = pool.findIndex(g => dot(f.n, g.n) < -.99); f.v = lo % 2 ? lo : hi + 0; if (j >= 0) { const g = pool.splice(j, 1)[0]; f.v = lo % 2 ? lo : total + 1 - lo; g.v = total + 1 - f.v; out.push(f, g); lo++; } else { f.v = lo++; out.push(f); } }
  SOLID[k] = { faces, sides: out, r: { 2: .82, 4: 1.12, 6: 1.0, 8: 1.02, 10: 1.0, 12: .98, 20: 1.04 }[k], in: Math.min(...faces.map(f => dot(f.n, f.mid))) };
}

/* ---------- settings (same storage as before) ---------- */
let max = Math.min(20, Math.max(2, +load('max', 6) || 6)), many = Math.min(6, Math.max(1, +load('many', 2) || 2)), past = []; try { past = JSON.parse(load('history', '[]')).filter(x => typeof x === 'number' || Array.isArray(x)).slice(0, 8); } catch {}
const kind = () => [2, 4, 6, 8, 10, 12, 20].find(k => k >= max);
const random = n => { const lim = Math.floor(4294967296 / n) * n, b = new Uint32Array(1); do crypto.getRandomValues(b); while (b[0] >= lim); return b[0] % n + 1; };
let dice = [], rolling = false;
/* the view: looking down at the table, a little from the front */
const EYE = unit([0, -.42, 1]), light = unit([-.5, .45, .9]);
const cam = p => [p[0], p[1] * EYE[2] - p[2] * EYE[1] * 1, 0]; // screen right, screen up
function rest(k, value) { // turn the wanted side up and the number upright
  const s = SOLID[k], f = k === 4 ? null : s.sides.find(f => f.v === value), up = [0, 0, 1];
  if (k === 4) { const base = s.faces.find(f => f.v === value), q = toward(base.n, [0, 0, -1]); return qm(spin(up, Math.random() * 6.28), q); }
  let q = toward(f.n, up); const w = rot(q, textUp(f, k)); q = qm(spin(up, Math.atan2(w[0], w[1]) + (Math.random() - .5) * .5), q); return q;
}
const textUp = (f, k) => k === 6 || k === 2 ? unit(sub(mul(add(f.c[0], f.c[1]), .5), f.mid)) : unit(sub(k === 10 ? f.c.reduce((a, b) => Math.abs(b[2]) > Math.abs(a[2]) ? b : a) : f.c[0], f.mid));
function places(n) { const { w, h } = box, wide = w > h * 1.15, cols = n < 3 ? (wide ? n : 1) : n < 5 ? (n === 3 ? (wide ? 3 : 2) : wide ? 4 : 2) : wide ? 3 : 2, rows = Math.ceil(n / cols), cell = Math.min(w / cols, h / rows); box.R = Math.min(cell * .4, 125); return Array.from({ length: n }, (_, i) => { const r = i / cols | 0, inRow = r === rows - 1 ? n - r * cols : cols; return [(i % cols - (inRow - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell]; }); }
function set(roll) {
  const k = kind(), at = places(many); dice.length = Math.min(dice.length, many);
  for (let i = 0; i < many; i++) { let d = dice[i]; if (!d || d.k !== k || d.v > max) d = dice[i] = { k, v: roll ? 1 : Math.min(max, [5, 3, 6, 2, 4, 1][i]), keep: false }, d.q = rest(k, d.v); [d.x, d.y] = at[i];
    if (roll && !d.keep) { d.v = random(max); d.q = rest(k, d.v); const a = Math.random() * 6.28; d.t = calm ? 1 : -i * .05; d.ms = 950 + Math.random() * 350; d.ax = unit([Math.random() - .5, Math.random() - .5, .3]); d.turns = 9 + Math.random() * 7; d.from = [Math.cos(a) * box.w * .5, -box.h * .75]; d.hits = 0; } }
}
function throwDice() {
  if (rolling) return; if (dice.length === many && dice.every(d => d.keep)) dice.forEach(d => d.keep = false);
  rolling = true; $('sum').textContent = ''; $('roll').disabled = true; set(true);
}
function landed() {
  rolling = false; $('roll').disabled = false; const v = dice.map(d => d.v), s = v.reduce((a, b) => a + b); past.unshift(many === 1 ? v[0] : v); past = past.slice(0, 8); save('history', JSON.stringify(past)); save('last', s); show();
  if (v.every(x => x === max)) [523, 659, 784].forEach((f, i) => ping(f, i * .08));
}
function show() {
  const v = dice.map(d => d.v); $('sum').textContent = !past.length || rolling ? '' : max === 2 ? '' : many > 1 || kind() === 4 ? v.reduce((a, b) => a + b) : '';
  $('past').textContent = past.length ? 'Last: ' + past.map(p => Array.isArray(p) ? p.reduce((a, b) => a + b) : p).join(', ') : 'Tap the table to throw. Tap a die to keep it.';
  $('max').textContent = `1 to ${max}`; $('many').textContent = many === 1 ? '1 die' : `${many} dice`; $('maxDown').disabled = max <= 2; $('maxUp').disabled = max >= 20; $('less').disabled = many <= 1; $('more').disabled = many >= 6;
  $('kinds').innerHTML = [2, 4, 6, 8, 10, 12, 20].map(k => `<button type="button" data-k="${k}" aria-pressed="${k === max}">${k === 2 ? 'Coin' : k}</button>`).join('');
}
function change() { if (rolling) return; save('max', max); save('many', many); set(false); past.length && ($('sum').textContent = ''); show(); $('sum').textContent = ''; }

/* ---------- drawing ---------- */
const cv = $('table'), g = cv.getContext('2d'), box = { w: 300, h: 300, R: 80 }; let W, H;
function size() { const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); box.w = W - 48; box.h = H - (H > 300 ? 100 : 50); set(false); }
const shade = (hex, l) => { const n = parseInt(hex.slice(1), 16), f = c => Math.round(l > 1 ? c + (255 - c) * (l - 1) : c * l); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
function pose(d) { // where a die is during its throw
  const s = SOLID[d.k], R = box.R * s.r; if (d.t === undefined || d.t >= 1) return { x: d.x, y: d.y, z: 0, q: d.q, R };
  const t = Math.max(0, d.t), e = 1 - (1 - t) ** 2.4, hop = t < .4 ? Math.sin((t + .12) / .52 * Math.PI) * 1.9 : t < .7 ? Math.sin((t - .4) / .3 * Math.PI) * .75 : t < .88 ? Math.sin((t - .7) / .18 * Math.PI) * .22 : 0;
  return { x: d.from[0] + (d.x - d.from[0]) * e, y: d.from[1] + (d.y - d.from[1]) * e, z: Math.max(0, hop) * R, q: qm(spin(d.ax, (1 - t) ** 2 * d.turns), d.q), R };
}
function die(d) {
  const p = pose(d), s = SOLID[d.k], [base, ink] = HUE[d.k], flat = d.t === undefined || d.t >= 1, floor = d.k === 2 ? .11 : s.in; const cx = W / 2 + p.x, cy = (H - (H > 300 ? 50 : 0)) / 2 - p.y - p.z * .55;
  const pr = v => { const z = v[2]; return [cx + v[0] * p.R, cy - (v[1] * .93 + z * .36) * p.R + .36 * floor * p.R * 0]; };
  // shadow, thrown to the lower right
  const sh = p.z * .5 + p.R * .12; g.fillStyle = `rgba(4,44,33,${.5 - Math.min(.3, p.z / p.R * .15)})`; const hull = s.faces.flatMap(f => f.c).map(v => { const r = rot(p.q, v), k = (r[2] + floor) * .55; return [cx + (r[0] + k) * p.R + sh, H * 0 + cy + p.z * .55 - (r[1] * .93 - floor * .36 - k * .55) * p.R + sh * .5]; }); path(convex(hull)); g.fill();
  if (d.keep) { g.strokeStyle = '#ffc53d'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy + p.R * .15, p.R * 1.17, p.R * 1.12, 0, 0, 7); g.stroke(); }
  for (const f of s.faces) {
    const n = rot(p.q, f.n), see = n[2] * .93 - n[1] * .36; if (see <= .015) continue; const c = f.c.map(v => pr(rot(p.q, v))), l = Math.max(0, dot(n, light));
    path(c); g.fillStyle = shade(base, .5 + l * .62); g.fill(); g.strokeStyle = shade(base, .72 + l * .62); g.lineWidth = Math.max(1, p.R * .028); g.lineJoin = 'round'; g.stroke();
    if (!f.v) continue; const m = rot(p.q, f.mid), o = pr(m), text = (t, at, up, size) => { const u = rot(p.q, up), r = cross(u, n), O = pr(rot(p.q, at)), X = pr(add(rot(p.q, at), r)), Y = pr(add(rot(p.q, at), u)); g.save(); g.transform((X[0] - O[0]) / 100, (X[1] - O[1]) / 100, -(Y[0] - O[0]) / 100, -(Y[1] - O[1]) / 100, O[0], O[1]); g.fillStyle = shade(ink, .8 + l * .25); g.font = `${size}px "Rammetto One",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, 0, size * .36); if ((t === 6 || t === 9) && d.k > 6) g.fillRect(-size * .3, size * .5, size * .6, size * .1); g.restore(); };
    if (d.k === 4) { for (const v of f.c) { const val = s.faces.find(q => !q.c.includes(v)).v; if (val <= max) text(val, add(f.mid, mul(sub(v, f.mid), .48)), unit(sub(v, f.mid)), 34); } }
    else if (f.v > max) { text('★', f.mid, textUp(f, d.k), 26); }
    else if (d.k === 6) { const u = textUp(f, 6), r = cross(u, f.n), a = .3; const pips = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] }[f.v]; g.fillStyle = shade(f.v === 1 ? '#c02032' : '#2a1420', .8 + l * .3); for (const [a1, b1] of pips) { const pt = add(f.mid, add(mul(r, a1 * a), mul(u, b1 * a))); g.beginPath(); const rr = f.v === 1 ? .17 : .115; for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8; g.lineTo(...pr(rot(p.q, add(pt, add(mul(r, Math.cos(w) * rr), mul(u, Math.sin(w) * rr)))))); } g.fill(); } }
    else if (d.k === 2) { text(f.v, f.mid, textUp(f, 2), 95); g.strokeStyle = shade('#c98a1b', .7 + l * .5); g.lineWidth = p.R * .05; path(f.c.map(v => pr(rot(p.q, add(f.mid, mul(sub(v, f.mid), .82)))))); g.stroke(); }
    else text(f.v, d.k === 10 ? add(f.mid, mul(textUp(f, 10), -.02)) : f.mid, textUp(f, d.k), { 8: 52, 10: 40, 12: 44, 20: 31 }[d.k]);
  }
}
function path(c) { g.beginPath(); c.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); }
function convex(p) { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = q => { const o = []; for (const c of q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (c[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (c[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(c); } o.pop(); return o; }; return [...half(p), ...half(p.slice().reverse())]; }
let last = 0, dirty = 2;
function frame(now) {
  const dt = Math.min(50, now - last); last = now; let busy = false;
  for (const d of dice) if (d.t !== undefined && d.t < 1) { const b = d.t; d.t += dt / d.ms; busy = true; for (const h of [.4, .7, .88]) if (b < h && d.t >= h) knock(1.1 - h); if (d.t >= 1) d.t = 1; }
  g.clearRect(0, 0, W, H); const G = g.createRadialGradient(W * .4, H * .3, 20, W * .5, H * .5, Math.max(W, H) * .75); G.addColorStop(0, '#1f9a79'); G.addColorStop(1, '#0c5e4900'); g.fillStyle = G; g.fillRect(14, 14, W - 28, H - 28);
  g.save(); g.beginPath(); g.rect(14, 14, W - 28, H - 28); g.clip(); [...dice].sort((a, b) => pose(b).y - pose(a).y).forEach(die); g.restore();
  if (rolling && !busy) landed(); requestAnimationFrame(frame);
}
/* ---------- sound ---------- */
let ac, clack; function audio() { try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch {} }
function knock(v) { const a = audio(); if (!a) return; if (!clack) { clack = a.createBuffer(1, a.sampleRate * .06, a.sampleRate); const d = clack.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 9); } const s = a.createBufferSource(), f = a.createBiquadFilter(), q = a.createGain(); s.buffer = clack; s.playbackRate.value = .8 + Math.random() * .5; f.type = 'bandpass'; f.frequency.value = 1300 + Math.random() * 900; f.Q.value = 1.6; q.gain.value = v * .8; s.connect(f).connect(q).connect(a.destination); s.start(); navigator.vibrate?.(8); }
function ping(f, w) { const a = audio(); if (!a) return; const t = a.currentTime + w, o = a.createOscillator(), q = a.createGain(); o.frequency.value = f; o.type = 'triangle'; q.gain.setValueAtTime(.12, t); q.gain.exponentialRampToValueAtTime(.0001, t + .4); o.connect(q).connect(a.destination); o.start(t); o.stop(t + .4); }

$('roll').onclick = throwDice; $('maxDown').onclick = () => { max--; change(); }; $('maxUp').onclick = () => { max++; change(); }; $('less').onclick = () => { many--; change(); }; $('more').onclick = () => { many++; change(); };
$('kinds').onclick = e => { const b = e.target.closest('button'); if (b && !rolling) { max = +b.dataset.k; change(); $('kinds').querySelector(`[data-k="${max}"]`).focus(); } };
cv.addEventListener('click', e => { if (rolling) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left - W / 2, y = (H - (H > 300 ? 50 : 0)) / 2 - (e.clientY - r.top); const d = many > 1 && past.length && dice.find(d => Math.hypot(d.x - x, d.y - y) < box.R); if (d) { d.keep = !d.keep; ping(d.keep ? 660 : 440, 0); } else throwDice(); });
addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A' && !e.repeat) { e.preventDefault(); throwDice(); } });
addEventListener('resize', size); show(); size(); requestAnimationFrame(frame);
