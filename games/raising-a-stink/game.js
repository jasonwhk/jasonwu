import { Lawn, LAWNS } from './engine.js';
import { C, tall, number, pinwheel, skunk, puff, zzz, lawn, fence, flower, scene } from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/* ---------- What is remembered on this device ---------- */
let save = { sound: true, best: {}, won: {}, daily: null, game: null };
try { save = { ...save, ...JSON.parse(localStorage.getItem('raising-a-stink') || '{}') }; } catch {}
const keep = () => { if (L) save.game = L.state === 'play' || L.state === 'stink' ? L.toJSON() : null; try { localStorage.setItem('raising-a-stink', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, noise;
function wake() {
  if (!save.sound) return;
  ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
  if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
}
function env(node, at, len, vol) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(0.0001, at + len); node.connect(g).connect(ac.destination); node.start(at); node.stop(at + len + .02); }
function tone(f, to, len, vol, type = 'triangle', wait = 0) { if (!save.sound || !ac) return; const o = ac.createOscillator(), at = ac.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len); env(o, at, len, vol); }
function hiss(f, len, vol, wait = 0) { if (!save.sound || !ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), at = ac.currentTime + wait; s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; s.connect(b); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .015); g.gain.exponentialRampToValueAtTime(0.0001, at + len); b.connect(g).connect(ac.destination); s.start(at); s.stop(at + len + .02); }
const snd = {
  mow: n => { hiss(3200, .1 + Math.min(n, 40) * .012, .3); if (n > 4) tone(92, 80, .2 + Math.min(n, 40) * .012, .1, 'sawtooth'); },
  mark: on => on ? tone(520, 780, .11, .2) : tone(600, 380, .1, .16),
  no: () => tone(190, 150, .1, .16),
  stink: () => { tone(150, 60, .7, .3, 'sawtooth'); hiss(900, 1.1, .5); hiss(420, .9, .4, .1); },
  won: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .22, .2, 'triangle', .25 + i * .11)),
};

/* ---------- The lawn ---------- */
let L = null, tool = 'mow', cursor = -1, showCursor = false, seen = new Map(), bits = [], tip = null, stinkAt = -1e9, wonAt = 0, markAt = new Map(), now = 0;
const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const START = 'Tap anywhere to start. The first cut is always safe.';

function begin(kind) {
  L = new Lawn(kind, kind === 'daily' ? today() : Math.random() * 2 ** 32 >>> 0);
  enter(); say(kind === 'daily' ? 'The same lawn for everybody today. The first cut is done.' : START); keep();
}
function enter() {
  seen = new Map(); bits = []; tip = null; markAt = new Map(); stinkAt = wonAt = -1e9; cursor = (L.w >> 1) + L.w * (L.h >> 1); showCursor = false;
  $('cover').hidden = true; $('game').hidden = false; setTool('mow'); buttons(); hud(); size(); center(); $('stage').focus({ preventScroll: true });
}
function setTool(t) { tool = t; $('mow').setAttribute('aria-pressed', t === 'mow'); $('flag').setAttribute('aria-pressed', t === 'mark'); }
function buttons() {
  const over = L.state === 'won' || L.state === 'stink'; $('tools').hidden = over; $('after').hidden = !over;
  $('nose').hidden = L.state !== 'stink'; $('next').textContent = L.kind === 'daily' ? L.state === 'won' ? 'Pick another lawn' : 'Try again' : 'New lawn';
}
function hud() { $('left').textContent = L.left; $('left').setAttribute('aria-label', `${L.left} skunks not marked`); $('time').textContent = clock(L.t); }

const middle = i => { const [a, b] = spot(i); return [cam.x + (a + .5) * cam.u, cam.y + (b + .5) * cam.u]; };
function reveal(from, cells) { // the cut spreads out from where you tapped
  const [fx, fy] = spot(from);
  for (const i of cells) { const [a, b] = spot(i); seen.set(i, now + (calm ? 0 : Math.hypot(a - fx, b - fy) * 42)); }
}
function clip(i, n) { const [a, b] = spot(i); for (let k = 0; k < n; k++) bits.push({ x: a + .5, y: b + .5, vx: (Math.random() - .5) * 5, vy: -Math.random() * 5 - 1, r: Math.random() * 6, t: 0, f: [C.tip, C.tall, '#5cc774'][k % 3] }); }

function act(i, mark) {
  if (!L || L.state === 'won' || L.state === 'stink') return;
  tip = null;
  if (mark && !L.open[i]) {
    if (L.state === 'new') { say('Make the first cut before you mark skunks.'); snd.no(); return; }
    if (L.awake[i]) return;
    L.flag(i); markAt.set(i, now); snd.mark(L.mark[i]); say(''); hud(); keep(); return poke();
  }
  let cells;
  if (L.open[i]) {
    if (!L.num[i]) return poke();
    cells = L.around(i);
    if (!cells) {
      const n = L.near[i].filter(j => L.mark[j] || L.awake[j]).length, tallOnes = L.near[i].filter(j => !L.open[j] && !L.awake[j] && !L.mark[j]);
      if (tallOnes.length) { say(n > L.num[i] ? `Too many marks around this ${L.num[i]}.` : `${L.num[i] === 1 ? '1 skunk touches' : `${L.num[i]} skunks touch`} this square${n ? `, ${n} marked so far` : ''}.`); tip = { why: [i], safe: [], skunks: [], t: now, brief: true }; }
      snd.no(); return poke();
    }
  } else if (L.mark[i]) { say('This square is marked. Hold it to take the pinwheel away.'); snd.no(); return poke(); }
  else cells = L.cut(i);
  say('');
  if (L.state === 'stink') return stink();
  if (cells.length) { reveal(i, cells); snd.mow(cells.length); }
  if (L.state === 'won') won();
  hud(); keep(); poke();
}
function stink() { stinkAt = now; snd.stink(); say(L.woken > 1 ? `Another one! That makes ${L.woken}.` : 'You woke a skunk!'); hud(); keep(); buttons(); poke(); setTimeout(() => $('after').contains(document.activeElement) || $('stage').focus({ preventScroll: true }), 0); }
function won() {
  wonAt = now; snd.won(); const k = L.kind, clean = !L.woken, t = Math.floor(L.t), old = save.best[k];
  save.won[k] = (save.won[k] || 0) + 1; let text = `All mown in ${clock(t)}, and nobody woke up.`;
  if (!clean) text = `All mown in ${clock(t)}, with ${L.woken === 1 ? 'one stink' : `${L.woken} stinks`} on the way.`;
  else if (k !== 'daily') { if (!old || t < old) { save.best[k] = t; if (old) text = `All mown in ${clock(t)}. Your best time yet!`; } else text += ` Your best is ${clock(old)}.`; }
  if (k === 'daily' && save.daily?.day !== L.seed) save.daily = { day: L.seed, t, clean };
  say(text); buttons();
  for (let n = 0; n < (calm ? 0 : 70); n++) bits.push({ x: Math.random() * cols(), y: Math.random() * rows() * .7, vx: (Math.random() - .5) * 3, vy: -2 - Math.random() * 5, r: Math.random() * 6, t: -Math.random() * .8, k: n % 4 });
}
function hint() {
  if (!L || !['new', 'play'].includes(L.state)) return;
  if (L.state === 'new') return say(START);
  const h = L.hint(); if (!h) return;
  tip = { ...h, t: now }; L.t += 15; L.hints++; hud(); keep();
  const one = h.safe.length === 1, n = h.why.length ? L.num[h.why[0]] : 0;
  say({
    wrong: 'Nobody sleeps under this pinwheel. Take it away.',
    full: `This ${n} already has all its skunks. ${one ? 'The ringed square is' : 'The ringed squares are'} safe to mow.`,
    all: `This ${n} needs every tall square around it. ${h.skunks.length === 1 ? 'Mark the ringed one.' : 'Mark the ringed ones.'}`,
    pair: `Compare the two numbers. ${h.safe.length ? `The ringed ${one ? 'square is' : 'squares are'} safe to mow.` : `${h.skunks.length === 1 ? 'A skunk sleeps' : 'Skunks sleep'} in the ringed ${h.skunks.length === 1 ? 'square' : 'squares'}.`}`,
    'none left': 'All skunks are found. Mow the rest!', 'only skunks': 'Only skunks are left in the tall grass.',
  }[h.rule]);
  if (h.rule === 'pair' && h.safe.length) tip.skunks = [];
  show((h.safe[0] ?? h.skunks[0])); poke();
}

/* ---------- Where things are on the screen ---------- */
const view = $('view'), ctx = view.getContext('2d'); let W = 0, H = 0, D = 1, turned = false, cam = { x: 0, y: 0, u: 40 }, fit = 40, sprites = [], spriteU = 0;
const cols = () => turned ? L.h : L.w, rows = () => turned ? L.w : L.h; // a wide screen gets the lawn on its side
const spot = i => turned ? [i / L.w | 0, i % L.w] : [i % L.w, i / L.w | 0];
const EDGE = 12, TOP = 30, LOW = 14;
function size() {
  const r = $('stage').getBoundingClientRect(); if (!r.width || !L) return;
  W = r.width; H = r.height; D = Math.min(3, devicePixelRatio || 1); view.width = Math.round(W * D); view.height = Math.round(H * D);
  turned = W > H; fit = Math.min((W - EDGE * 2) / cols(), (H - TOP - LOW) / rows(), 74); cam.u = Math.max(fit, 31); if (cam.u > fit) cam.u = Math.max(cam.u, 39); hold(); poke();
}
function hold() { // the lawn stays in view: centred when it fits, else no further than its fence
  const w = cols() * cam.u, h = rows() * cam.u;
  cam.x = w + EDGE * 2 <= W + 1 ? (W - w) / 2 : clamp(cam.x, W - EDGE - w, EDGE);
  cam.y = h + TOP + LOW <= H + 1 ? TOP + (H - TOP - LOW - h) / 2 : clamp(cam.y, H - LOW - h, TOP);
}
function center() { cam.x = (W - cols() * cam.u) / 2; cam.y = (H - rows() * cam.u) / 2; hold(); }
function show(i) { if (i === undefined) return; const [x, y] = middle(i), m = cam.u * 1.6; cam.x += Math.max(0, m - x) - Math.max(0, x - W + m); cam.y += Math.max(0, m + TOP / 2 - y) - Math.max(0, y - H + m); hold(); }
function zoom(k, x, y) { const u = clamp(cam.u * k, Math.min(fit, 60), Math.max(fit, 64)), q = u / cam.u; cam.x = x - (x - cam.x) * q; cam.y = y - (y - cam.y) * q; cam.u = u; hold(); poke(); }

/* ---------- Drawing ---------- */
function sprite(u) {
  if (spriteU === u) return; spriteU = u; const px = Math.ceil(u * D);
  sprites = Array.from({ length: 12 }, (_, k) => { const c = sprites[k] || document.createElement('canvas'); c.width = px; c.height = Math.ceil(px * 1.12); const g = c.getContext('2d'); g.scale(px, px); g.translate(0, .12); tall(g, k); return c; });
}
const unit = (i, draw, k = 1, lift = 0) => { const [a, b] = spot(i); ctx.save(); ctx.translate(cam.x + (a + .5) * cam.u, cam.y + (b + .5 - lift) * cam.u); ctx.scale(cam.u * k, cam.u * k); ctx.translate(-.5, -.5); draw(ctx); ctx.restore(); };
const pop = t => t >= .25 ? 1 : 1 + Math.sin(t / .25 * Math.PI) * .28;

function draw() {
  const u = cam.u, w = cols(), h = rows(); let busy = bits.length > 0;
  sprite(u); ctx.setTransform(D, 0, 0, D, 0, 0); ctx.fillStyle = C.pink; ctx.fillRect(0, 0, W, H);
  const x0 = cam.x, y0 = cam.y, x1 = x0 + w * u, y1 = y0 + h * u;
  fence(ctx, x0 - 8, x1 + 8, y0 + 2, 26);
  ctx.fillStyle = '#d9547f'; ctx.fillRect(x0 - 5, y0, x1 - x0 + 14, h * u + 9); ctx.fillStyle = '#fff'; ctx.fillRect(x0 - 8, y0 - 3, x1 - x0 + 16, h * u + 9);
  lawn(ctx, x0, y0, w, h, u, turned);
  const inView = i => { const [x, y] = middle(i); return x > -u && y > -u && x < W + u && y < H + u; };
  const standing = [], all = [];
  for (let i = 0; i < L.total; i++) {
    const at = seen.get(i); if (at > now) busy = true;
    if (at <= now && !L.cutDone?.has(i)) { (L.cutDone ||= new Set()).add(i); if (inView(i) && !calm) { clip(i, seen.size > 30 ? 2 : 4); busy = true; } }
    if (at <= now - 400) seen.delete(i);
    if (!inView(i)) continue;
    const up = (!L.open[i] || at > now) && !L.awake[i] && !(L.state === 'won' && !L.open[i] && now - wonAt > 250); if (up) standing.push(i); else all.push(i);
  }
  ctx.fillStyle = '#4d8f2a66'; for (const i of standing) { const [x, y] = middle(i); ctx.beginPath(); ctx.roundRect(x - u * .46, y - u * .4, u * 1.02, u * 1.02, u * .16); ctx.fill(); }
  for (const i of all) {
    if (L.open[i]) { if (L.num[i]) unit(i, c => number(c, L.num[i])); }
    else if (L.awake[i]) { if (!(L.state === 'stink' && i === L.hit)) unit(i, c => skunk(c, 'awake'), .95); }
    else { const t = (now - wonAt - 250) / 1000; if (t < .3) busy = true; unit(i, c => skunk(c, 'sleep'), .96 * pop(t)); }
  }
  const order = turned ? standing.sort((a, b) => spot(a)[1] - spot(b)[1]) : standing;
  for (const i of order) { const [x, y] = middle(i); ctx.drawImage(sprites[(Math.imul(i + 1 + L.seed % 97, 0x9e3779b1) >>> 16) % 12], x - u / 2, y - u * .62, u, u * 1.12); }
  for (const i of standing) if (L.mark[i]) { const t = (now - (markAt.get(i) ?? -1e9)) / 1000; if (t < .6) busy = true; unit(i, c => pinwheel(c, t < .6 && !calm ? (1 - t / .6) ** 2 * 9 : i % 5 * .3), 1.02 * pop(t), .04); }

  if (tip) {
    const age = (now - tip.t) / 1000, beat = calm ? 0 : Math.sin(age * 6) * .03; if (age < 6) busy = true;
    const ring = (i, color, k) => { const [x, y] = middle(i), s = u * k; for (const [lw, f] of [[6, C.ink], [3.5, color]]) { ctx.lineWidth = lw; ctx.strokeStyle = f; ctx.beginPath(); ctx.roundRect(x - s / 2, y - s / 2, s, s, u * .2); ctx.stroke(); } };
    if (tip.brief) { ctx.globalAlpha = .55; ctx.fillStyle = '#fff'; for (const j of L.near[tip.why[0]]) if (!L.open[j] && !L.mark[j] && !L.awake[j]) { const [x, y] = middle(j); ctx.beginPath(); ctx.roundRect(x - u * .44, y - u * .44, u * .88, u * .88, u * .16); ctx.fill(); } ctx.globalAlpha = 1; if (age > .7) tip = null; }
    else { for (const i of tip.why) ring(i, '#fff', .92); for (const i of [...tip.safe, ...tip.skunks]) ring(i, C.stink, .9 + beat); }
  }
  if (showCursor && L.state !== 'won') { const [x, y] = middle(cursor); for (const [lw, f] of [[7, '#fff'], [4, C.rose]]) { ctx.lineWidth = lw; ctx.strokeStyle = f; ctx.beginPath(); ctx.roundRect(x - u / 2, y - u / 2, u, u, u * .18); ctx.stroke(); } }
  for (const b of bits) {
    if (b.t < 0) continue; const x = cam.x + b.x * u, y = cam.y + b.y * u, s = Math.min(u, 48);
    if (b.k !== undefined) flower(ctx, x, y, s * .2, b.k); else { ctx.save(); ctx.translate(x, y); ctx.rotate(b.r + b.t * 7); ctx.fillStyle = b.f; ctx.fillRect(-s * .1, -s * .025, s * .2, s * .05); ctx.restore(); }
  }
  if (L.state === 'won') { const left = all.filter(i => !L.open[i]); left.forEach((i, k) => { if (k % 4 === 0) { const [x, y] = middle(i); zzz(ctx, x + u * .1, y - u * .42, u * .22, calm ? 0 : now / 700 + k); } }); if (!calm) busy = true; }
  if (L.state === 'stink') {
    const t = calm ? 9 : (now - stinkAt) / 1000, [x, y] = middle(L.hit), grow = 1 - Math.exp(-t * 3.2), s = clamp(Math.min(W, H) * .5, 130, 260), cx = clamp(x, s * .62, W - s * .62), cy = clamp(y, s * .75, H - s * .6);
    for (let k = 0; k < 13; k++) { const a = k * 2.4 + .3, d = grow * s * (.32 + k * .055), r = s * (.2 + k % 3 * .05) * grow; puff(ctx, cx + Math.cos(a) * d + Math.sin(t * .9 + k) * 4, cy - s * .08 + Math.sin(a) * d * .85 + Math.cos(t * .8 + k) * 4, r); }
    const k = Math.min(1, t * 5) * (t < .35 ? 1 + Math.sin(t / .35 * Math.PI) * .2 : 1);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s * k, s * k); ctx.translate(-.5, -.52); skunk(ctx, 'awake', calm ? 0 : Math.sin(t * 7) * .09 * Math.exp(-t * .3)); ctx.restore(); if (!calm) busy = true;
  }
  return busy;
}

/* ---------- The clock ---------- */
let frame = 0, last = 0; const poke = () => { if (!frame && L && !$('game').hidden) { last = performance.now(); frame = requestAnimationFrame(tick); } };
function tick(t) {
  frame = 0; now = t; const dt = clamp((t - last) / 1000, 0, .05); last = t;
  for (const b of bits) { b.t += dt; if (b.t > 0) { b.vy += dt * 14; b.x += b.vx * dt; b.y += b.vy * dt; } } bits = bits.filter(b => b.t < (b.k === undefined ? .6 : 2.2));
  if (draw()) { frame = requestAnimationFrame(tick); }
}
let beat = performance.now();
setInterval(() => { const t = performance.now(), dt = (t - beat) / 1000; beat = t; if (!L || L.state !== 'play' || $('game').hidden || document.hidden || $('help').open) return; L.t = Math.min(L.t + Math.min(dt, 1), 5999); const s = clock(L.t); if ($('time').textContent !== s) { $('time').textContent = s; if (Math.floor(L.t) % 5 === 0) keep(); } }, 200);

/* ---------- Fingers, mouse and keys ---------- */
const stage = $('stage'), touches = new Map(); let press = null, pinch = 0;
const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function under(x, y) { const a = Math.floor((x - cam.x) / cam.u), b = Math.floor((y - cam.y) / cam.u); return a < 0 || b < 0 || a >= cols() || b >= rows() ? -1 : turned ? b + a * L.w : a + b * L.w; }
const drop = () => { if (press) clearTimeout(press.timer); press = null; };
stage.addEventListener('pointerdown', e => {
  wake(); showCursor = false; now = performance.now(); const [x, y] = at(e); touches.set(e.pointerId, [x, y]); stage.setPointerCapture(e.pointerId);
  if (touches.size > 1) { drop(); const [a, b] = [...touches.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
  const i = under(x, y); drop(); press = { x, y, i, moved: false, done: false };
  if (e.button === 2) { press.done = true; if (i >= 0) act(i, true); return; }
  if (e.button) { press.done = true; return; }
  if (i >= 0) press.timer = setTimeout(() => { if (press && !press.moved && !L.open[i]) { press.done = true; now = performance.now(); act(i, tool === 'mow'); } }, 330);
});
stage.addEventListener('pointermove', e => {
  const old = touches.get(e.pointerId); if (!old) return; const p = at(e); touches.set(e.pointerId, p);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); cam.x += (p[0] - old[0]) / 2; cam.y += (p[1] - old[1]) / 2; if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return; }
  if (!press || press.done) return;
  if (!press.moved && Math.hypot(p[0] - press.x, p[1] - press.y) > 11) { press.moved = true; clearTimeout(press.timer); }
  if (press.moved) { cam.x += p[0] - old[0]; cam.y += p[1] - old[1]; hold(); poke(); }
});
function up(e, ok) {
  if (!touches.delete(e.pointerId)) return; pinch = 0; const p = press; if (touches.size) return; drop();
  if (ok && p && !p.done && p.i >= 0) { now = performance.now(); wake(); if (!p.moved || under(...at(e)) === p.i && Math.hypot(at(e)[0] - p.x, at(e)[1] - p.y) < 16) act(p.i, tool === 'mark'); }
}
stage.addEventListener('pointerup', e => up(e, true)); stage.addEventListener('pointercancel', e => up(e, false));
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) zoom(Math.exp(-e.deltaY * .01), ...at(e)); else { cam.x -= e.deltaX; cam.y -= e.deltaY; hold(); poke(); } }, { passive: false });
for (const n of ['touchstart', 'gesturestart']) stage.addEventListener(n, e => e.preventDefault(), { passive: false }); // no loupe or page zoom on iPhone

const about = i => { const [a, b] = spot(i), what = L.open[i] ? L.num[i] ? `${L.num[i]}` : 'mown, no skunks around' : L.awake[i] ? 'a skunk that is awake' : L.mark[i] ? 'marked' : 'tall grass'; return `Row ${b + 1}, column ${a + 1}: ${what}.`; };
stage.addEventListener('keydown', e => {
  if (!L || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; now = performance.now();
  if (move) { const [a, b] = spot(cursor), x = clamp(a + (showCursor ? move[0] : 0), 0, cols() - 1), y = clamp(b + (showCursor ? move[1] : 0), 0, rows() - 1); cursor = turned ? y + x * L.w : x + y * L.w; showCursor = true; show(cursor); say(about(cursor)); poke(); }
  else if (k === ' ' || k === 'Enter') { wake(); if (!e.repeat) { if (!showCursor) { showCursor = true; poke(); } else act(cursor, false); } }
  else if (/^[mf]$/i.test(k)) { wake(); if (showCursor) act(cursor, true); } else if (/^h$/i.test(k)) hint(); else return;
  e.preventDefault();
});

/* ---------- Buttons, cover and help ---------- */
$('mow').onclick = () => setTool('mow'); $('flag').onclick = () => setTool('mark'); $('hint').onclick = () => { wake(); now = performance.now(); hint(); };
$('next').onclick = () => { wake(); if (L.kind === 'daily' && L.state === 'won') cover(); else begin(L.kind); };
$('nose').onclick = () => { wake(); L.goOn(); say('Nose held. Mind the others.'); if (L.state === 'won') { now = performance.now(); won(); } hud(); buttons(); keep(); poke(); stage.focus({ preventScroll: true }); };
$('lawns').onclick = cover; $('helpB').onclick = () => { $('help').showModal(); $('help').scrollTop = 0; }; $('close').onclick = () => $('help').close();
$('help').onclick = e => { if (e.target === $('help')) $('help').close(); };
$('again').onclick = () => { $('help').close(); begin(L.kind); };
const sound = () => { $('sound').setAttribute('aria-pressed', save.sound); $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; }; sound();
$('sound').onclick = () => { save.sound = !save.sound; sound(); keep(); if (save.sound) { wake(); snd.mark(1); } };

function cover() {
  keep(); $('game').hidden = true; $('cover').hidden = false; const g = save.game, day = today(), d = save.daily?.day === day ? save.daily : null;
  const old = g && !(g.kind === 'daily' && g.seed !== day) && g.state !== 'new' ? g : null, items = [];
  if (old) items.push(['go on', 'Keep mowing', `${LAWNS[old.kind].t}, ${clock(old.t)}`]);
  for (const k of old ? ['daily', 'front', 'back', 'meadow'] : ['front', 'back', 'meadow', 'daily']) { const Z = LAWNS[k]; items.push([k, Z.t, k === 'daily' ? d ? `Done in ${clock(d.t)}` : `${Z.n} skunks` : `${Z.n} skunks${save.best[k] ? `, best ${clock(save.best[k])}` : ''}`]); }
  $('pick').replaceChildren(...items.map(([k, t, s], n) => { const b = document.createElement('button'), m = document.createElement('small'); if (!n) b.className = 'main'; b.append(t); m.textContent = s; b.append(m); b.onclick = () => { wake(); if (k === 'go on') resume(old); else begin(k); }; return b; }));
  $('pick').classList.toggle('five', items.length > 4); paint();
}
function resume(o) { L = Lawn.from(o); enter(); if (L.state === 'stink') { stinkAt = -1e9; say('You woke a skunk!'); } else say('Where were we?'); poke(); }
function paint(t = 0) {
  if ($('cover').hidden) return; const c = $('scene'), w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  const above = document.querySelector('h1 + p').getBoundingClientRect().bottom, below = $('pick').firstChild.getBoundingClientRect().top, room = Math.max(90, below - above), s = Math.min(w * .78, room / 1.22, 460);
  scene(g, w, h, { size: s, base: below - s * .2 - Math.max(0, room - s * 1.22) * .35, t });
}
addEventListener('resize', () => { size(); paint(); }); new ResizeObserver(size).observe(stage);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); addEventListener('pagehide', keep);

function pictures() {
  const set = (c, draw) => { c.width = c.height = 156; const g = c.getContext('2d'); g.scale(156, 156); draw(g); };
  set($('wheel'), g => pinwheel(g, .3));
  const grass = g => { g.fillStyle = C.lime; g.fillRect(0, 0, 1, 1); };
  const K = { tall: g => { grass(g); tall(g, 3); }, number: g => { grass(g); number(g, 2); }, wheel: g => { grass(g); tall(g, 1); pinwheel(g, .3); }, done: g => { grass(g); number(g, 1); g.strokeStyle = C.rose; g.lineWidth = .06; g.strokeRect(.03, .03, .94, .94); }, skunk: g => { grass(g); skunk(g, 'awake'); } };
  for (const c of document.querySelectorAll('[data-k]')) set(c, K[c.dataset.k]);
}
cover(); pictures();
document.fonts.load('400 20px Chango', '0123456789z').then(() => { pictures(); paint(); poke(); }).catch(() => {});
if (new URLSearchParams(location.search).has('debug')) window.stinkGame = { get L() { return L; }, begin, act, hint, middle, scene, poke, get cam() { return cam; }, get turned() { return turned; } };
