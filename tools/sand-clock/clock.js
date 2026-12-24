'use strict';
{
const $ = id => document.getElementById(id), cv = $('room'), g = cv.getContext('2d');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('sandclock.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('sandclock.' + k, JSON.stringify(v)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PICKS = [[60, 1], [120, 2], [180, 3], [300, 5], [600, 10], [900, 15]], STEPS = []; for (let s = 5; s <= 3600; s += s < 60 ? 5 : s < 180 ? 15 : s < 600 ? 30 : s < 1200 ? 60 : 300) STEPS.push(s);
const SANDS = [ // wall, table, and the layers of sand
  { name: 'Desert', wall: '#1f5c5a', deep: '#123c3b', table: '#7c3f22', c: ['#f6c667', '#e8913f', '#f9dfa0', '#cf5f38'] },
  { name: 'Coral', wall: '#28396e', deep: '#17234c', table: '#6a3b2c', c: ['#ff8a7a', '#ffd0b8', '#e8486a', '#fff0dc'] },
  { name: 'Lagoon', wall: '#8a3b2a', deep: '#5a2114', table: '#4c2a20', c: ['#6fe0cf', '#1fa3a8', '#d6fff0', '#2b6fb0'] },
  { name: 'Volcano', wall: '#a8801f', deep: '#5c420a', table: '#5d3018', c: ['#3a3038', '#6d5560', '#e8562c', '#201a22'] },
];
let dur = load('seconds', 180), sand = SANDS[load('sand', 0)] ? load('sand', 0) : 0, quiet = load('quiet', false);
if (!(dur >= 5 && dur <= 3600)) dur = 180;

/* ---------- the glass, as a grid of grains ---------- */
const W = 129, H = 285, MX = 64, MY = 142, inside = new Uint8Array(W * H), cell = new Uint8Array(W * H), BIG = 60, NECK = 2.3;
const half = y => { const a = Math.min(1, Math.abs(y - MY) / (MY - 1)), f = Math.pow(Math.sin(Math.min(1, a / .72) * Math.PI / 2), 1.3); return NECK + (BIG - NECK) * f * (a > .72 ? Math.sqrt(1 - ((a - .72) / .28) ** 2 * .4) : 1); };
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (Math.abs(x - MX) <= half(y)) inside[y * W + x] = 1;
const TOTAL = (() => { let n = 0; for (let y = 0; y < MY; y++) for (let x = 0; x < W; x++) n += inside[y * W + x]; return Math.round(n * .6); })();
// value of a grain: which layer it belongs to (1..4), times 8, plus a shade
const grain = i => (Math.min(11, Math.floor(i / TOTAL * 12 + Math.random() * .16)) % 4) * 8 + 1 + (Math.random() * 7 | 0);
function fillBottom() { cell.fill(0); let n = 0; for (let y = H - 1; y > MY && n < TOTAL; y--) for (let k = 0; k < W && n < TOTAL; k++) { const x = MX + (k % 2 ? 1 : -1) * ((k + 1) >> 1), i = y * W + x; if (x >= 0 && x < W && inside[i]) cell[i] = grain(n++); } }
const count = up => { let n = 0; for (let i = up ? 0 : (MY + 1) * W, e = up ? (MY + 1) * W : W * H; i < e; i++) if (cell[i]) n++; return n; };
// one step of falling. (dx, dy) is where down is; grains never cross the neck here
let odd = 0;
function fall(dx, dy) {
  odd ^= 1; const down = dy * W + dx, s1 = dx * W - dy, sx = -dy || 0; const neck = MY * W, row0 = dy ? 1 : 0;
  const move = i => {
    const v = cell[i]; if (!v) return; let j = i + down; const ok = k => inside[k] && !cell[k] && !(k >= neck && k < neck + W);
    if (ok(j)) { cell[j] = v; cell[i] = 0; return; } const s = Math.random() < .5 ? s1 : -s1; if (ok(j + s) && inside[i + s]) { cell[j + s] = v; cell[i] = 0; } else if (ok(j - s) && inside[i - s]) { cell[j - s] = v; cell[i] = 0; } else if (Math.random() < .22) { if (ok(i + s) && ok(j + 2 * s)) { cell[j + 2 * s] = v; cell[i] = 0; } else if (ok(i - s) && ok(j - 2 * s)) { cell[j - 2 * s] = v; cell[i] = 0; } }
  };
  if (dy) for (let k = 1; k < H - 1; k++) { const y = dy > 0 ? H - 1 - k : k; for (let q = 1; q < W - 1; q++) move(y * W + (odd ? q : W - 1 - q)); }
  else for (let k = 1; k < W - 1; k++) { const x = dx > 0 ? W - 1 - k : k; for (let q = 1; q < H - 1; q++) move((odd ? q : H - 1 - q) * W + x); }
}
// let one grain through the neck. If none waits there and we must not be late, take one from the top of the heap
function pass(must) {
  let from = -1; for (let y = MY - 1; y > MY - 3 && from < 0; y--) for (let k = 0; k < 5; k++) { const x = MX + (k % 2 ? 1 : -1) * ((k + 1) >> 1), i = y * W + x; if (cell[i]) { from = i; break; } }
  if (from < 0 && must) for (let i = 0; i < MY * W; i++) if (cell[i]) { from = i; break; }
  if (from < 0) return 0; for (let y = MY + 1; y < H - 1; y++) for (let k = 0; k < 5; k++) { const x = MX + (Math.random() * 5 | 0) - 2, i = y * W + x; if (inside[i] && !cell[i]) { cell[i] = cell[from]; cell[from] = 0; return 1; } } return 0;
}
// many grains at once, each followed until it lies still (after the page was asleep)
function rush(n) { while (n-- > 0) { let from = -1; for (let i = 0; i < MY * W; i++) if (cell[i]) { from = i; break; } if (from < 0) return; const v = cell[from]; cell[from] = 0; let x = MX, y = MY + 1; for (let k = 0; k < 900; k++) { const d = (y + 1) * W + x, f = i => inside[i] && !cell[i]; if (f(d)) y++; else { const s = Math.random() < .5 ? 1 : -1; if (f(d + s)) { x += s; y++; } else if (f(d - s)) { x -= s; y++; } else break; } } cell[y * W + x] = v; } }

/* ---------- time ---------- */
let state = 'ready', left = 0, end = 0, start = 0, base = 0, angle = 0, goal = 0, spin = 0, hold = null, top = 0, passed = 0, FALL = .7;
const now = () => performance.now() / 1000;
function set(s) { state = s; $('pause').disabled = s !== 'run' && s !== 'pause'; $('pause').textContent = s === 'pause' ? 'Carry on' : 'Pause'; wake(s === 'run'); }
let sleepLock; async function wake(on) { try { if (on && !sleepLock) sleepLock = await navigator.wakeLock?.request('screen'); else if (!on && sleepLock) { const l = sleepLock; sleepLock = null; await l.release(); } } catch { sleepLock = null; } }
function begin() { // called once the glass stands upright again
  top = count(1); passed = 0; left = dur * top / TOTAL; start = now(); if (top > 0) set('run'); else { set('ready'); left = dur; }
}
function ready() { fillBottom(); angle = goal = 0; left = dur; set('ready'); }
function turn() { audio(); if (hold || goal !== angle) return; if (state === 'pause') left = 0; goal = angle + Math.PI; set('turn'); if (calm) { settleTurn(); } }
function settleTurn() { // half a turn puts the last grain first
  angle = goal; const n = Math.round(angle / Math.PI) % 2; if (n) cell.reverse(); angle = goal = 0; begin(); }
function pause() { if (state === 'run') { left -= now() - start; base = passed; set('pause'); } else if (state === 'pause') { start = now(); top = count(1); passed = 0; set('run'); } }
function pick(s) { dur = s; save('seconds', s); ready(); buttons(); }
function finish() { left = 0; set('done'); bell(); document.title = 'Time is up'; }

/* ---------- each moment ---------- */
let last = 0, acc = 0;
function tick(ms) {
  requestAnimationFrame(tick); const t = ms / 1000, dt = Math.min(.05, t - last || 0); last = t;
  if (state === 'turn' && !hold && goal !== angle) { spin += dt / 1.15; const e = spin < .5 ? 4 * spin ** 3 : 1 - (-2 * spin + 2) ** 3 / 2; angle = from + (goal - from) * e; if (spin >= 1) { spin = 0; settleTurn(); } } else if (!hold) { spin = 0; from = angle; }
  // which way is down, seen from inside the glass
  const q = ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4, D = [[0, 1], [1, 0], [0, -1], [-1, 0]][q]; const fast = state === 'run' ? Math.max(240, Math.min(900, TOTAL / left0() * 1.6)) : 240;
  acc = Math.min(18, acc + dt * fast);
  let due = 0; if (state === 'run') { const el = now() - start; due = Math.min(top, Math.ceil(top * el / Math.max(.5, left - FALL))) - passed; if (due > top * .06 + 40 && el > 1) { rush(due); passed += due; due = 0; } if (el >= left && passed >= top) finish(); }
  const n = Math.floor(acc); acc -= n; for (let i = 0; i < n; i++) { if (due > 0) { for (let k = Math.ceil(due / (n - i)); k > 0; k--) { const el = now() - start, r = pass(el > left - FALL || due > top * .03 + 6); if (!r) break; passed += r; due -= r; } } fall(D[0], D[1]); }
  draw(); label(); hiss(state === 'run');
}
let from = 0; const left0 = () => Math.max(1, left);
const clock = s => { s = Math.max(0, Math.ceil(s - .001)); return s >= 3600 ? '60:00' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; }; let shown = '';
function label() { const s = clock(state === 'run' ? left - (now() - start) : state === 'turn' ? dur * count(q180()) / TOTAL : left); if (s !== shown) { shown = s; $('time').textContent = s; $('time').className = s.length > 4 ? 'long' : ''; if (state === 'run') document.title = s + ' Sand Clock'; } }
const q180 = () => Math.cos(angle) > 0 ? 1 : 0;

/* ---------- drawing ---------- */
const img = document.createElement('canvas'); img.width = W; img.height = H; const ig = img.getContext('2d'), data = ig.createImageData(W, H), px = new Uint32Array(data.data.buffer), lut = new Uint32Array(40); let back, S = 2, cx, cy, w, h, d;
function colours() { const c = SANDS[sand]; for (let l = 0; l < 4; l++) for (let s = 0; s < 8; s++) { const n = parseInt(c.c[l].slice(1), 16), k = .86 + s * .04, f = v => Math.min(255, v * k) | 0; lut[l * 8 + s] = 255 << 24 | f(n & 255) << 16 | f(n >> 8 & 255) << 8 | f(n >> 16); } const r = document.documentElement.style; r.setProperty('--wall', c.wall); r.setProperty('--deep', c.deep); document.querySelector('meta[name=theme-color]').content = c.wall; size(); }
function size() {
  d = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; const tall = h > w && w <= 760, foot = tall ? document.querySelector('main').offsetHeight + 8 : 0, room = h - foot; S = Math.min((room - (tall ? 70 : 90)) / (H + 34), (tall ? w * .8 : w * .42) / 170); cx = tall ? w / 2 : w * .31; cy = tall ? room / 2 + 12 : h * .49;
  back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; const b = back.getContext('2d'); b.scale(d, d); const c = SANDS[sand]; b.fillStyle = c.wall; b.fillRect(0, 0, w, h);
  // evening sun through a window
  b.save(); b.globalAlpha = .2; b.fillStyle = '#ffe2a0'; b.transform(1, .12, -.32, 1, cx + S * 40, cy - S * 150); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) b.fillRect(i * S * 78 - S * 70, j * S * 92, S * 72, S * 86); b.restore();
  const ty = cy + S * (H / 2 + 6); b.fillStyle = c.table; b.fillRect(0, ty, w, h); b.fillStyle = '#ffffff1c'; b.fillRect(0, ty, w, Math.max(2, S * 1.5)); b.strokeStyle = '#0000001f'; b.lineWidth = S * .8; for (let i = 0; i < 9; i++) { const y = ty + S * (9 + i * i * 1.6 + i * 6); b.beginPath(); b.moveTo(0, y); for (let x = 0; x <= w + 40; x += 40) b.lineTo(x, y + Math.sin(x * .006 + i * 2) * S * 2); b.stroke(); }
  b.save(); b.translate(cx - S * 30, ty + S * 12); b.scale(1, .13); const G = b.createRadialGradient(0, 0, S * 30, 0, 0, S * 130); G.addColorStop(0, '#0009'); G.addColorStop(1, '#0000'); b.fillStyle = G; b.beginPath(); b.arc(0, 0, S * 130, 0, 7); b.fill(); b.restore();
}
function outline(p, o = 0) { p.beginPath(); for (let y = 0; y <= H; y += 3) p.lineTo(half(y) + o, y - MY); for (let y = H; y >= 0; y -= 3) p.lineTo(-half(y) - o, y - MY); p.closePath(); }
function wood(x, y, ww, hh, r) { const G = g.createLinearGradient(x, 0, x + ww, 0); G.addColorStop(0, '#5e2c12'); G.addColorStop(.25, '#c9773a'); G.addColorStop(.42, '#e79a55'); G.addColorStop(.75, '#96501f'); G.addColorStop(1, '#4c220d'); g.fillStyle = G; g.beginPath(); g.roundRect(x, y, ww, hh, r); g.fill(); }
function post(x) { const y = MY; wood(x - 3, -y, 6, 2 * y, 2); for (const [a, r] of [[-.86, 5], [-.42, 4.4], [0, 6.4], [.42, 4.4], [.86, 5]]) wood(x - r, a * y - r * .7, 2 * r, r * 1.4, r * .6); }
function draw() {
  for (let i = 0; i < px.length; i++) px[i] = cell[i] ? lut[cell[i]] : 0; ig.putImageData(data, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); g.translate(cx, cy); g.rotate(angle); g.scale(S, S);
  post(-73); post(73); outline(g, 1.5); g.fillStyle = '#ffffff17'; g.fill();
  g.imageSmoothingEnabled = false; g.drawImage(img, -MX - .5, -MY - .5); g.save(); outline(g, 1.5); g.clip();
  // roundness: darker to the sides, and the shine of the glass
  const G = g.createLinearGradient(-BIG, 0, BIG, 0); G.addColorStop(0, '#0007'); G.addColorStop(.22, '#0000'); G.addColorStop(.7, '#0000'); G.addColorStop(1, '#0006'); g.fillStyle = G; g.fillRect(-MX, -MY, W, H);
  g.lineCap = 'round'; for (const s of [-1, 1]) { g.strokeStyle = '#ffffff8c'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, s * 86, 48, 44, 0, Math.PI * .83, Math.PI * 1.17); g.stroke(); g.strokeStyle = '#ffffff40'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, s * 86, 51, 48, 0, -.5, .55); g.stroke(); } g.restore();
  outline(g, 1.8); g.strokeStyle = '#ffffff70'; g.lineWidth = 1.6; g.stroke();
  for (const s of [-1, 1]) { const y = s > 0 ? MY - 2 : -MY - 8; wood(-84, y, 168, 10, 4); wood(-76, s > 0 ? MY - 7 : -MY + 1, 152, 6, 2); wood(-10, -4 * 0 - 3.4, 20, 6.8, 3); }
}

/* ---------- sound ---------- */
let A, noise, ng; function audio() { if (A) { A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; noise = A.createBufferSource(); noise.buffer = b; noise.loop = true; const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .7; ng = A.createGain(); ng.gain.value = 0; noise.connect(f).connect(ng).connect(A.destination); noise.start(); }
function hiss(on) { if (ng) ng.gain.setTargetAtTime(on && !quiet ? .014 : 0, A.currentTime, .12); }
function bell() { if (!A || quiet) return; for (let k = 0; k < 3; k++) for (const [m, v, l] of [[1, .3, 3.4], [2.01, .16, 2.4], [2.76, .12, 1.6], [5.4, .05, .7]]) { const o = A.createOscillator(), q = A.createGain(), t = A.currentTime + k * .95; o.frequency.value = 523 * m; q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(v, t + .006); q.gain.exponentialRampToValueAtTime(.0004, t + l); o.connect(q).connect(A.destination); o.start(t); o.stop(t + l); } }

/* ---------- hands ---------- */
const at = e => Math.atan2(e.clientY - cy, e.clientX - cx);
cv.addEventListener('pointerdown', e => { if (hold || state === 'turn' || Math.hypot(e.clientX - cx, e.clientY - cy) > S * 175) return; audio(); try { cv.setPointerCapture(e.pointerId); } catch {} hold = { id: e.pointerId, a: at(e), b: 0, was: state, x: e.clientX, y: e.clientY, far: 0 }; });
cv.addEventListener('pointermove', e => { if (!hold || e.pointerId !== hold.id) return; hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.x, e.clientY - hold.y)); if (hold.far < 8) return; if (state === 'run') { left -= now() - start; } if (state !== 'turn') set('turn'); let k = at(e) - hold.a; k = Math.atan2(Math.sin(k), Math.cos(k)); angle += k; hold.a = at(e); });
function drop(e) { if (!hold || e.pointerId !== hold.id) return; const q = hold; hold = null; if (q.far < 8) return; from = angle; goal = Math.round(angle / Math.PI) * Math.PI; spin = .35; from = (angle - goal * .256) / (1 - .256) || angle; if (Math.abs(goal - angle) < .001) goal += 1e-4; }
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.target === $('any')) return; const k = e.key.toLowerCase(); if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); turn(); } else if (k === 'p') pause(); else if (k === 'r') ready(); });
$('turn').onclick = turn; $('pause').onclick = () => { audio(); pause(); };
$('sound').onclick = () => { quiet = !quiet; save('quiet', quiet); audio(); buttons(); };
$('any').max = STEPS.length - 1; $('any').oninput = e => pick(STEPS[+e.target.value]);
for (const [s, m] of PICKS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = s; b.innerHTML = `${m}<b style="font-weight:inherit"> min</b>`; b.setAttribute('aria-label', m + (m > 1 ? ' minutes' : ' minute')); b.onclick = () => { audio(); pick(s); }; $('picks').append(b); }
SANDS.forEach((s, i) => { const b = document.createElement('button'), c = document.createElement('i'); b.type = 'button'; b.setAttribute('aria-label', s.name + ' sand'); c.style.background = `linear-gradient(${s.c[2]} 25%,${s.c[1]} 25% 50%,${s.c[0]} 50% 75%,${s.c[3]} 75%)`; b.append(c); b.onclick = () => { sand = i; save('sand', i); colours(); buttons(); }; $('sands').append(b); });
function buttons() { for (const b of $('picks').children) b.setAttribute('aria-pressed', +b.dataset.s === dur); [...$('sands').children].forEach((b, i) => b.setAttribute('aria-pressed', i === sand)); $('sound').textContent = quiet ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', !quiet); let n = 0; STEPS.forEach((s, i) => { if (Math.abs(s - dur) < Math.abs(STEPS[n] - dur)) n = i; }); $('any').value = n; $('any').setAttribute('aria-valuetext', clock(dur)); }
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'run') wake(true); });
ready(); buttons(); colours(); document.fonts?.ready.then(size); requestAnimationFrame(tick);
}
