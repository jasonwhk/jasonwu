import { Game, COLS, ROWS, H, HEAD, MOUTH, MAX, COLOURS } from './engine.js';
import { LEVELS, ENDLESS, CHAPTERS } from './levels.js';
import * as Art from './art.js';
const $ = id => document.getElementById(id), cv = $('view'), g = cv.getContext('2d'), TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)');

let save = { at: 0, stars: {}, sound: true, best: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('spitting-distance') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('spitting-distance', JSON.stringify(save)); } catch {} };

/* ---------- Sound: a small charango, panpipes, and a llama ---------- */
let ac, hiss;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function tone(f, at = 0, len = .2, type = 'triangle', vol = .15, to = f, soft = .006) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + soft); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
function breath(at, len, f, vol, q = 1) {
  if (!ac || !save.sound) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + at; s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random() * .5, len + .02);
}
const SCALE = [440, 523.25, 587.33, 659.25, 783.99], note = i => SCALE[i % 5] * 2 ** Math.floor(i / 5), pluck = (i, at) => { tone(note(i), at, .22, 'triangle', .13); tone(note(i) * 2.003, at, .1, 'sawtooth', .02); }, pipe = (i, at, len) => { tone(note(i), at, len, 'sine', .15, note(i), .04); breath(at, len * .6, note(i) * 2, .05, 3); };
const sfx = {
  spit: () => { breath(0, .1, 1500, .5, .8); tone(300, 0, .09, 'square', .05, 900); }, stick: () => { tone(170, 0, .07, 'sine', .22, 110); breath(0, .05, 500, .15); }, swap: () => { pluck(2, 0); pluck(4, .06); },
  bell: () => [1, 2.76, 5.4].forEach((m, i) => tone(660 * m, 0, 1.1 - i * .3, 'sine', .14 / (i + 1))), squeak: at => { tone(900, at, .13, 'sine', .12, 2100); tone(1000, at + .15, .13, 'sine', .12, 2300); }, thud: () => { tone(95, 0, .22, 'triangle', .3, 45); breath(0, .1, 250, .25); },
  win: () => [[0, 0, .2], [2, .2, .2], [3, .4, .2], [4, .6, .35], [3, .95, .15], [5, 1.1, .7]].forEach(([i, t, l]) => { pipe(i, t, l); pluck(i, t); }), lose: () => [[3, 0], [2, .22], [1, .44], [0, .66]].forEach(([i, t]) => pipe(i, t, .3)),
};

/* ---------- Playing ---------- */
let L, game, angle = 0, aiming = false, fly = null, bits = [], falls = [], words = [], bumps = [], herd = [], now = 0, down = 0, slide = 0, spat = 9, glad = -9, saved = 0, toss = 9, flip = 1, wait = null, lastSwap = 9, thud = false;
const pieces = new WeakMap(); let count = 0; const skin = q => { let s = pieces.get(q); if (s == null) pieces.set(q, s = count++); return s; };
function start(n) {
  if (n != null) save.at = Math.max(0, Math.min(LEVELS.length, n)); keep(); L = LEVELS[save.at] || ENDLESS; game = new Game(L); fly = wait = null; bits = []; falls = []; words = []; bumps = []; herd = []; saved = down = slide = 0; glad = -9; toss = 0; aiming = false; angle = 0; thud = false;
  $('end').hidden = true; $('say').textContent = L.say; bar(); place();
}
function bar() {
  $('name').textContent = game.endless ? L.t : `${save.at + 1}. ${L.t}`; const n = game.shots, p = L.par, q = Math.round(p * 1.5), s = n === 1 ? '1 shot' : `${n} shots`;
  $('count').textContent = game.endless ? `Score ${game.score}${save.best ? `, best ${save.best}` : ''}` : n <= p ? `${s}, 3 stars up to ${p}` : n <= q ? `${s}, 2 stars up to ${q}` : s;
}
function spit() {
  if (fly || wait || game.status !== 'play') return; wake(); const t = game.trace(angle); if (!t.cell) return; $('say').textContent = '';
  fly = { ...t, k: game.now, i: 0, x: t.path[0][0], y: t.path[0][1], a: 0 }; spat = 0; sfx.spit(); for (let i = 0; i < 7; i++) bits.push({ x: fly.x, y: fly.y, vx: Math.sin(angle) * (3 + Math.random() * 5) + (Math.random() - .5) * 3, vy: -Math.cos(angle) * (3 + Math.random() * 5), t: 0, end: .35, drop: true });
}
function swap() { if (fly || wait || game.status !== 'play' || game.now === game.next) return; wake(); game.swap(); toss = 0; lastSwap = 0; sfx.swap(); }
const yarn = (e, wait) => { for (let i = 0; i < 13; i++) { const a = Math.random() * TAU, v = 1.5 + Math.random() * 5; bits.push({ x: e.x + Math.cos(a) * .2, y: e.y + Math.sin(a) * .2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, t: -wait, end: .5 + Math.random() * .45, k: e.k, a, s: (Math.random() - .5) * 14, c: Math.random() * 1.6 - .8 }); } };
function arrive() {
  const { cell } = fly; fly = null; const e = game.land(cell), all = [...e.popped, ...e.fell]; toss = 0; bumps.push({ x: e.at.x, y: e.at.y, t: 0 }); sfx.stick();
  e.popped.forEach((q, i) => { const w = q.d * .05; q.wait = w; q.pop = true; falls.push({ ...q, t: -w, seed: i }); yarn(q, w); if (i < 14) pluck(Math.round(q.d) + (i % 2) * 2, w); }); if (e.rang) sfx.bell();
  const w0 = e.popped.length ? .14 : 0; let pigs = 0; e.fell.forEach((q, i) => { falls.push({ ...q, t: -w0 - Math.random() * .08, vx: (q.x - e.at.x) * .5 + (Math.random() - .5) * 1.6, vy: -1.2, a: 0, s: (Math.random() - .5) * 7, seed: i, hits: 0 }); if (q.k === 'G') sfx.squeak(w0 + .15 + .12 * pigs++); });
  saved += pigs; const n = e.fell.length, big = all.length; if (big) glad = now; const say = pigs > 1 ? `${pigs} guinea pigs!` : pigs ? 'Guinea pig!' : e.dyed ? 'All of them!' : n >= 4 ? `${n} down!` : big >= 7 ? `${big} at once!` : ''; if (say || game.endless && e.points) words.push({ t: 0, x: Math.max(2.4, Math.min(COLS - 2.4, e.at.x)), y: Math.min(ROWS * H - .6, e.at.y + .3), s: say, p: game.endless ? '+' + e.points : '' });
  if (e.came) { thud = true; if (game.endless) slide = H; } if (e.clean) slide = 4 * H; bar();
  if (game.status === 'won') { const s = game.stars(); save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep(); setTimeout(sfx.win, 350); wait = { t: 1.5, s }; }
  if (game.status === 'lost') { if (game.endless) { save.old = save.best; save.best = Math.max(save.best, game.score); keep(); } wait = { t: 1.7, lost: .45 }; }
}
function finish() {
  const s = wait.s, lost = !s, last = save.at === LEVELS.length - 1; wait = { done: true }; $('endS').innerHTML = lost ? '' : Art.starRow(s); $('again').textContent = 'Again';
  if (game.endless) { $('endT').textContent = 'Snowed under'; $('endP').textContent = `You scored ${game.score}. ${game.score > (save.old || 0) ? 'That is your best yet.' : `Your best is ${save.best}.`}`; $('next').textContent = 'All levels'; }
  else if (lost) { $('endT').textContent = 'Snowed under'; $('endP').textContent = 'The pompoms crossed the white stitches. The llama is fine, just very fluffy.'; $('next').textContent = 'Skip level'; }
  else { $('endT').textContent = ['', 'All clear', 'Well spat!', 'Perfect spit!'][s]; const n = saved, q = Math.round(L.par * 1.5); $('endP').textContent = `${game.shots === 1 ? 'One shot' : game.shots + ' shots'}${n ? `, ${n === 1 ? 'one guinea pig' : n + ' guinea pigs'} safe` : ''}. ${s === 3 ? 'It does not get much tidier.' : s === 2 ? `Three stars need ${L.par} or fewer.` : `Two stars need ${q} or fewer.`}`; $('next').textContent = last ? 'Endless' : 'Next level'; }
  bar(); $('end').hidden = false; (lost ? $('again') : $('next')).focus({ preventScroll: true });
}
$('again').onclick = () => { wake(); start(); cv.focus({ preventScroll: true }); };
$('next').onclick = () => { wake(); if (game.endless) menu(); else { start(save.at + 1); cv.focus({ preventScroll: true }); } };

/* ---------- The picture ---------- */
let W = 0, Hh = 0, dpr = 1, d = 40, ox = 0, oy = 0, back, sprites = {}, GROUND = HEAD.y + 1.42; const BEAM = .46;
const X = x => ox + x * d, Y = y => oy + y * d;
function sprite(k, seed) { const v = k === 'G' ? seed % 3 : COLOURS.includes(k) || k === 'x' ? seed % 4 : 0, id = k + v; if (sprites[id]) return sprites[id]; const c = document.createElement('canvas'), s = Math.ceil(d * dpr * 1.16); c.width = c.height = s; const q = c.getContext('2d'); q.translate(s / 2, s / 2); q.scale(d * dpr, d * dpr); Art.piece(q, k, v + 1); return sprites[id] = c; }
function put(k, seed, x, y, size = 1, a = 0) { const s = 1.16 * d * size; g.save(); g.translate(X(x), Y(y)); if (a) g.rotate(a); g.drawImage(sprite(k, seed), -s / 2, -s / 2, s, s); g.restore(); }
function resize() {
  const r = cv.getBoundingClientRect(); W = r.width; Hh = r.height; if (!W || !Hh) return; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
  d = Math.min(W / (COLS + .3), Hh / (GROUND + BEAM + .22)); ox = (W - COLS * d) / 2; oy = Hh - (GROUND + .22) * d; sprites = {};
  back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; const b = back.getContext('2d'); b.scale(dpr, dpr); Art.cloth(b, W, Hh, dpr, ox, COLS * d); Art.hills(b, W, Y(GROUND), Hh, d, X(COLS / 2)); place();
}
function place() { $('say').style.top = Y((Math.max(game?.grid.length || 0, 5) + 1.1) * H + .3) + 'px'; }
const ease = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));

function guide() {
  const { path, cell } = game.trace(angle), k = game.now; let left = 11, n = 0; const off = (now * 1.6) % .42; g.fillStyle = '#fff';
  for (let i = 1, carry = off; i < path.length && left > 0; i++) { const [a, b] = path[i - 1], [p, q] = path[i], l = Math.hypot(p - a, q - b); let s = carry; for (; s < l && left - s > 0; s += .42) { g.globalAlpha = Math.min(1, (left - s) / 4); g.beginPath(); g.arc(X(a + (p - a) * s / l), Y(b + (q - b) * s / l), .065 * d, 0, TAU); g.fill(); n++; } carry = s - l; left -= l; }
  if (left > 0 && cell) { g.globalAlpha = .9; g.strokeStyle = Art.HUE[k]; g.lineWidth = .07 * d; g.beginPath(); g.arc(X(game.x(...cell)), Y(game.y(cell[0])), .44 * d, 0, TAU); g.stroke(); } g.globalAlpha = 1;
}
function llama(dt, danger) {
  const play = game.status === 'play', hold = aiming && !fly, mood = game.status === 'lost' ? 'worried' : now - glad < 1.1 || game.status === 'won' ? 'happy' : danger ? 'worried' : 'calm', hop = game.status === 'won' && !calm.matches ? Math.abs(Math.sin(now * 7)) * .22 : 0;
  const hx = HEAD.x, hy = HEAD.y - hop, a = angle, rec = Math.exp(-spat * 9) * .16, bx = hx - Math.sin(a) * .28, by = GROUND - .42 - hop * .6; flip = ease(flip, a < -.02 ? -1 : a > .02 ? 1 : Math.sign(flip), dt, 16);
  g.fillStyle = 'rgba(90,40,0,.3)'; g.beginPath(); g.ellipse(X(hx), Y(GROUND + .04), 1.45 * d, .13 * d, 0, 0, TAU); g.fill();
  for (const [x, w] of [[-.85, 0], [-.5, 1], [.5, 1], [.85, 0]]) { g.fillStyle = w ? '#dba968' : '#b98343'; g.fillRect(X(hx + x - .12), Y(GROUND - .4 - hop), .24 * d, (.4 + hop * .3) * d); g.fillStyle = '#4a2a1c'; g.fillRect(X(hx + x - .12), Y(GROUND - .09 - hop * .7), .24 * d, .1 * d); }
  put('x', 1, hx + 1.12, by - .22, .5); for (const [x, y, s] of [[-.8, 0, 1.05], [.8, 0, 1.05], [-.4, -.12, 1.2], [.4, -.12, 1.2], [0, -.02, 1.25]]) put('x', x * 5 + 9 | 0, hx + x, by + y, s);
  { // the saddle blanket
    g.save(); g.translate(X(hx), Y(by)); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(.36 * d, -.72 * d); g.quadraticCurveTo(.98 * d, -.72 * d, 1.12 * d, -.2 * d); g.lineTo(1.08 * d, .24 * d); g.lineTo(.42 * d, .28 * d); g.closePath(); g.save(); g.clip(); Art.band(g, 0, .3 * d, -.8 * d, .3 * d, 1.2 * d); Art.band(g, 1, .6 * d, -.8 * d, .3 * d, 1.2 * d); Art.band(g, 2, .9 * d, -.8 * d, .3 * d, 1.2 * d); g.restore(); g.restore(); } g.restore();
  }
  for (let i = 0; i <= 6; i++) { const t = i / 6, u = 1 - t, x = u * u * hx + 2 * u * t * (hx - Math.sin(a) * .34) + t * t * (bx + Math.sin(a) * .12), y = u * u * (by - .1) + 2 * u * t * (by - .6) + t * t * (hy + .12); put('x', i, x, y, .86 - t * .16); }
  g.save(); g.translate(X(hx - Math.sin(a) * rec), Y(hy + Math.cos(a) * rec)); g.scale(d, d); g.rotate(a - Math.PI / 2); g.scale(1, flip || .01); Art.head(g, { wool: sprite('x', 2), puff: hold ? .8 + .2 * Math.sin(now * 9) : 0, open: spat < .16 ? 1 : 0, mood, blink: now % 3.7 < .12, ear: Math.sin(now * 2.1) * .06 - Math.exp(-spat * 6) * .5 }); g.restore();
  if (play && !fly) { const t = Math.min(1, toss / .16), m = MOUTH - .06; const tx = hx + Math.sin(a) * m, ty = hy - Math.cos(a) * m, q = t < 1 ? 1 - t : 0; put(game.now, 1, tx + (HX - tx) * q, ty + (HELP - .7 - ty) * q - Math.sin(t * Math.PI) * .5, .9 + .1 * t, a); }
}
const HX = 6.55, HELP = GROUND - .42;
function helper() { // the guinea pig that hands over the next pompom
  const j = lastSwap < .3 && !calm.matches ? Math.sin(lastSwap / .3 * Math.PI) * .3 : 0; g.save(); g.translate(X(HX), Y(HELP - j)); g.scale(d * 1.05, d * 1.05); Art.pig(g, 3, { happy: now - glad < 1.1 }); g.restore(); if (game.status === 'play') put(game.next, 2, HX, HELP - .74 - j + Math.sin(now * 3) * .015, .78);
}
function draw(dt) {
  if (!back) return; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const low = Math.max(-1, ...game.grid.map((r, i) => r.some(q => q && q.k !== 'O') ? i : -1)) + game.drop, danger = low >= ROWS - 2 && game.status === 'play', shake = game.left < 2 && game.status === 'play' && !calm.matches ? Math.sin(now * 38) * .022 : 0, dy = (down - game.drop - 0) * H - slide;
  // white stitches: nothing may cross them
  g.strokeStyle = danger && now % .5 < .25 ? '#ffc21a' : 'rgba(255,243,220,.75)'; g.lineWidth = Math.max(1.5, .05 * d); g.setLineDash([.22 * d, .16 * d]); g.beginPath(); g.moveTo(X(0), Y(ROWS * H + .16)); g.lineTo(X(COLS), Y(ROWS * H + .16)); g.stroke(); g.setLineDash([]);
  if (aiming && !fly && !wait && game.status === 'play') guide();
  const hung = []; for (const { r, c, q } of game.cells()) { let x = game.x(r, c) + shake, y = game.y(r) + dy; for (const b of bumps) { const ex = x - b.x, ey = y - b.y, l = Math.hypot(ex, ey); if (l < 2.6 && l > .01) { const m = .11 * Math.exp(-b.t * 9) * Math.sin(b.t * 30 + .6) * (1 - l / 2.6); x += ex / l * m; y += ey / l * m; } } hung.push([x, y, q]); }
  g.fillStyle = 'rgba(70,0,30,.28)'; for (const [x, y] of hung) { g.beginPath(); g.arc(X(x + .05), Y(y + .09), .47 * d, 0, TAU); g.fill(); }
  for (const [x, y, q] of hung) { const s = skin(q); if (q.k === 'S') put('S', 0, x, y, 1, Math.sin(now * 2 + x) * .08); else put(q.k, s, x, y); }
  const by = Y(down * H) - BEAM * d; if (by > 0) { const h = .866 * d; for (let y = by - h, i = 0; y > -h; y -= h, i++) Art.band(g, i + 1, X(0), y, COLS * d, h + .5, true); } Art.beam(g, X(0) - .12 * d, by, (COLS + .24) * d, BEAM * d, d, game.left, game.every());
  helper(); llama(dt, danger); herd.forEach((q, i) => { const run = Math.abs(q.x - q.to) > .05, j = run ? Math.abs(Math.sin(now * 16 + i)) * .12 : now - glad < 1 && !calm.matches ? Math.abs(Math.sin(now * 9 + i)) * .16 : 0; g.save(); g.translate(X(q.x), Y(GROUND - .26 - j)); g.scale(.68 * d, .68 * d); Art.pig(g, q.seed, { happy: !run }); g.restore(); });
  if (fly) put(fly.k, 1, fly.x, fly.y, 1, fly.a);
  for (const q of falls) if (q.pop) { if (q.t < 0) put(q.k, q.seed, q.x, q.y, 1 + Math.max(0, .12 + q.t) * .8); } else if (q.k === 'G') { g.save(); g.translate(X(q.x), Y(q.y)); g.rotate(q.a * .3); g.scale(d, d); Art.pig(g, q.seed, { wide: true }); g.restore(); } else { g.globalAlpha = q.rest ? 1 : Math.max(0, Math.min(1, (2.2 - q.t) * 3)); put(q.k, q.seed, q.x, q.y, 1, q.a); g.globalAlpha = 1; }
  g.lineCap = 'round'; for (const b of bits) if (b.t > 0) { const u = 1 - b.t / b.end; g.globalAlpha = Math.min(1, u * 2); if (b.drop) { g.fillStyle = '#e8f7ff'; g.beginPath(); g.arc(X(b.x), Y(b.y), .06 * d, 0, TAU); g.fill(); continue; } g.save(); g.translate(X(b.x), Y(b.y)); g.rotate(b.a); g.strokeStyle = Art.HUE[b.k]; g.lineWidth = .06 * d; g.beginPath(); g.moveTo(-.15 * d, 0); g.quadraticCurveTo(0, b.c * .22 * d, .15 * d, 0); g.stroke(); g.restore(); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.lineJoin = 'round'; for (const w of words) { const s = Math.min(1, w.t * 7), y = Y(w.y - w.t * .7); g.globalAlpha = Math.min(1, (1.5 - w.t) * 3); [w.s, w.p].filter(Boolean).forEach((t, i) => { g.font = `${(i ? .5 : .72) * d * (.6 + .4 * s)}px Barrio, Impact, sans-serif`; g.strokeStyle = '#4a0620'; g.lineWidth = .16 * d; g.strokeText(t, X(w.x), y + i * .62 * d); g.fillStyle = '#ffd44a'; g.fillText(t, X(w.x), y + i * .62 * d); }); g.globalAlpha = 1; }
}
function step(dt) {
  now += dt; spat += dt; toss += dt; lastSwap += dt; for (const k of held) { angle = Math.max(-MAX, Math.min(MAX, angle + k * dt * Math.min(1.5, .25 + heldFor * 1.6))); aiming = true; } heldFor = held.size ? heldFor + dt : 0;
  if (fly) { let go = 24 * dt; while (go > 0 && fly) { const q = fly.path[fly.i + 1]; if (!q) { arrive(); break; } const l = Math.hypot(q[0] - fly.x, q[1] - fly.y); if (l <= go) { [fly.x, fly.y] = q; fly.i++; go -= l; } else { fly.x += (q[0] - fly.x) * go / l; fly.y += (q[1] - fly.y) * go / l; go = 0; } } if (fly) fly.a += dt * 9; }
  const was = down; down = ease(down, game.drop, dt, 11); slide = ease(slide, 0, dt, 11); if (thud) { thud = false; sfx.thud(); }
  for (const q of falls) { q.t += dt; if (q.pop || q.t < 0) continue; q.vy += 26 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.s * dt; if (q.x < .5 || q.x > COLS - .5) { q.vx *= -.6; q.x = Math.max(.5, Math.min(COLS - .5, q.x)); }
    const floor = GROUND - .42 - (q.rest || 0); if (q.y > floor && q.vy > 0) { q.y = floor; q.vy *= -.42; if (Math.abs(q.vy) < 1) { q.vy = 0; if (q.rest) q.vx *= .8; } q.s = q.vx * 2; if (q.k === 'G' && ++q.hits > 1) { q.gone = true; const n = herd.length; herd.push({ x: q.x, to: .42 + n * .56 - (n > 4 ? 2.52 : 0), seed: q.seed }); } } }
  falls = falls.filter(q => !q.gone && (q.pop ? q.t < 0 : q.t < 2.2 || q.k === 'G' || q.rest)); herd.forEach(q => { const m = q.to - q.x; q.x += Math.sign(m) * Math.min(Math.abs(m), 5 * dt); });
  for (const b of bits) { b.t += dt; if (b.t < 0) continue; b.vx *= 1 - 3 * dt; b.vy += 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.s) b.a += b.s * dt; } bits = bits.filter(b => b.t < b.end); for (const b of bumps) b.t += dt; bumps = bumps.filter(b => b.t < .6); for (const w of words) w.t += dt; words = words.filter(w => w.t < 1.5);
  if (wait && !wait.done) { wait.t -= dt; if (wait.lost && (wait.lost -= dt) <= 0) { wait.lost = 0; sfx.lose(); for (const { r, c, q } of game.cells()) if (q.k !== 'O') { falls.push({ k: q.k, x: game.x(r, c), y: game.y(r), t: -Math.random() * .3, vx: (Math.random() - .5) * 3, vy: 0, a: 0, s: (Math.random() - .5) * 8, seed: skin(q), hits: -99, rest: Math.random() * 1.1 }); game.grid[r][c] = null; } } if (wait.t <= 0) finish(); }
}

/* ---------- Hands ---------- */
let touch = null; const held = new Set(); let heldFor = 0;
const point = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / d, (e.clientY - r.top - oy) / d]; }, onPig = ([x, y]) => Math.abs(x - HX) < .85 && y > HELP - 1.3;
function aim(p) { const x = p[0] - HEAD.x, y = HEAD.y - p[1]; aiming = y > -.35 && Math.hypot(x, y) > .75; if (aiming) angle = Math.max(-MAX, Math.min(MAX, Math.atan2(x, y))); }
cv.addEventListener('pointerdown', e => { if (touch != null || e.button) return; wake(); touch = e.pointerId; try { cv.setPointerCapture(touch); } catch {} const p = point(e); touch = { id: e.pointerId, pig: onPig(p) }; if (!touch.pig) aim(p); });
cv.addEventListener('pointermove', e => { if (touch ? e.pointerId !== touch.id || touch.pig : e.pointerType !== 'mouse') return; const p = point(e); if (!touch && onPig(p)) aiming = false; else aim(p); cv.style.cursor = !touch && onPig(p) ? 'pointer' : ''; });
cv.addEventListener('pointerup', e => { if (e.pointerId !== touch?.id) return; const p = point(e), pig = touch.pig; touch = null; if (pig) { if (onPig(p)) swap(); return; } aim(p); if (aiming) spit(); if (e.pointerType !== 'mouse') aiming = false; });
cv.addEventListener('pointercancel', () => { touch = null; aiming = false; }); cv.addEventListener('pointerleave', () => { if (!touch) aiming = false; });
addEventListener('keydown', e => { if ($('menu').open || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('a, button')) return; const k = e.key; if (k === 'ArrowLeft') held.add(-1); else if (k === 'ArrowRight') held.add(1); else if (k === ' ' || k === 'ArrowUp' || k === 'Enter') { if (!e.repeat) spit(); } else if (k === 's' || k === 'S' || k === 'ArrowDown') { if (!e.repeat) swap(); } else if (k === 'r' || k === 'R') start(); else return; e.preventDefault(); });
addEventListener('keyup', e => { if (e.key === 'ArrowLeft') held.delete(-1); if (e.key === 'ArrowRight') held.delete(1); }); addEventListener('blur', () => held.clear());

/* ---------- Menu ---------- */
function menu() {
  $('list').innerHTML = CHAPTERS.map((c, i) => `<div class="row"><span>${c}</span>${LEVELS.slice(i * 5, i * 5 + 5).map((l, j) => { const n = i * 5 + j; return `<button data-n="${n}" aria-label="${n + 1}. ${l.t}, ${save.stars[n] || 0} of 3 stars"${n === save.at ? ' aria-current="true"' : ''}>${n + 1}${Art.starRow(save.stars[n] || 0)}</button>`; }).join('')}</div>`).join('');
  $('endless').textContent = `Endless: ${ENDLESS.t}${save.best ? `, best ${save.best}` : ''}`; held.clear(); aiming = false; sound(); $('menu').showModal();
}
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }, shut = () => $('menu').close();
$('menuB').onclick = menu; $('list').onclick = e => { const b = e.target.closest('button'); if (b) { shut(); wake(); start(+b.dataset.n); } }; $('endless').onclick = () => { shut(); wake(); start(LEVELS.length); }; $('restart').onclick = () => { shut(); start(); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); sound(); wake(); if (save.sound) sfx.swap(); }; document.querySelector('.close').onclick = shut; $('menu').onclick = e => { if (e.target === $('menu')) shut(); };
document.querySelectorAll('#who li').forEach(li => { const c = document.createElement('canvas'), s = document.createElement('span'); s.append(...li.childNodes); c.width = c.height = 144; const q = c.getContext('2d'); q.translate(72, 72); q.scale(124, 124); Art.piece(q, li.dataset.k, 1); li.append(c, s); });

let last = 0; function frame(t) { const dt = Math.min(.04, (t - last) / 1000 || 0); last = t; if (!document.hidden) { if (!$('menu').open) step(dt); draw(dt); } requestAnimationFrame(frame); }
start(save.at); resize(); new ResizeObserver(resize).observe(cv); requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('debug')) window.play = { get game() { return game; }, start, set angle(a) { angle = a; aiming = true; }, spit, get busy() { return !!fly || !!wait; } };
