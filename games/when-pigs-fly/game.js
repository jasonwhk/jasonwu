import { world, start, step, pilot, turn, build, vx, BELLY } from './engine.js';
import { LEVELS, CHAPTERS, openSky } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, shapes: {}, far: 0, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('when-pigs-fly') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('when-pigs-fly', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, rush, rushF, beep = 0;
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = save.sound ? .5 : 0; out.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); rushF = ac.createBiquadFilter(); n.buffer = b; n.loop = true; rushF.type = 'bandpass'; rushF.frequency.value = 500; rushF.Q.value = .7; rush = ac.createGain(); rush.gain.value = 0; n.connect(rushF).connect(rush).connect(out); n.start();
}
function note(f, at = 0, len = .3, vol = .2, type = 'sine', to) { if (!ac || !save.sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
const oink = (at = 0, k = 1) => { note(210 * k, at, .12, .16, 'sawtooth', 330 * k); note(300 * k, at + .13, .16, .16, 'sawtooth', 170 * k); };
const SOUNDS = { launch: () => { note(110, 0, .35, .4, 'triangle', 420); oink(.25); }, apple: () => { note(700, 0, .12, .2, 'triangle', 1100); note(1400, .08, .3, .12); }, stall: () => { note(330, 0, .16, .13, 'square'); note(330, .22, .16, .13, 'square'); }, touch: () => note(120, 0, .3, .5, 'triangle', 60), crash: () => { note(150, 0, .4, .6, 'triangle', 40); note(420, .03, .5, .2, 'sawtooth', 60); oink(.5, 1.35); }, loop: () => { oink(0, 1.2); [660, 880, 1175].forEach((f, i) => note(f, i * .09, .4, .16)); }, turn: () => note(260, 0, .3, .08, 'sine', 340), won: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, i * .12, .6, .2)); oink(.6, 1.1); } };

/* ---------- A flight ---------- */
let n, level, land, ground, s, shape, mode, demo = false, orders = [0, 0], stick = 0, braking = false, keys = {}, trail = [], bits = [], pop = [], seeds = [], chute = null, time = 0, told = 0, prev, mapPic, warn = 0, extra = [];
const PARTS = { b: ['Wing length', 6, 16, .5, v => `${v} m`], c: ['Wing width', .7, 1.8, .05, v => `${Math.round(v * 100)} cm`], k: ['Wing curve', 0, 1, .05, v => v < .2 ? 'flat' : v < .6 ? 'some' : 'deep'], n: ['Nose turnips', 0, 1, .05, v => `${Math.round(v * 20)}`] };

function open(i) {
  n = clamp(i | 0, 0, LEVELS.length); save.at = n; keep(); level = LEVELS[n] || openSky(); land = world(level); ground = art.Ground(level, land, n); shape = { ...level.ship, ...(level.tune ? save.shapes[n] : null) }; endDemo();
  $('sliders').innerHTML = (level.tune || []).map(k => { const [long, a, b, st] = PARTS[k], t = level.tune.length > 3 ? long.split(' ')[1].replace(/^./, q => q.toUpperCase()) : long; return `<label><span>${t} <b id="v-${k}"></b></span><input type="range" id="r-${k}" min="${a}" max="${b}" step="${st}"></label>`; }).join(''); $('sliders').className = level.tune?.length > 3 ? 'four' : '';
  for (const k of level.tune || []) $(`r-${k}`).oninput = e => { audio(); shape[k] = +e.target.value; save.shapes[n] = Object.fromEntries(level.tune.map(q => [q, shape[q]])); keep(); reshape(); };
  $('turn').hidden = !level.turns; $('brake').hidden = !level.brake; $('buttons').hidden = !level.turns && !level.brake; $('show').hidden = !!level.free; drawMap(); hangar();
}
function hangar() { /* back on the ramp */
  mode = 'ramp'; orders = [0, 0]; stick = 0; braking = false; trail = []; bits = []; pop = []; chute = null; extra = []; told = 0; acc = 0; $('hangar').hidden = false; $('controls').hidden = true; reshape();
  $('name').textContent = level.free ? level.t : `${n + 1}. ${level.t}`; $('msg').textContent = level.free && save.far ? `${level.say} Your best is ${km(save.far)}.` : level.say; $('medal').hidden = $('after').hidden = true; $('card').classList.remove('away'); label(); goals(); aim(true);
}
const km = m => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`;
function reshape() { const use = demo ? { ...level.ship, ...level.fit } : shape; s = start(level, land, use); prev = { x: s.x, y: s.y }; for (const k of level.tune || []) { $(`r-${k}`).value = use[k]; $(`v-${k}`).textContent = PARTS[k][4](use[k]); } }
function launch() { if (mode !== 'ramp') return; audio(); mode = 'fly'; $('hangar').hidden = true; $('controls').hidden = false; fitSmoke(); $('card').classList.add('away'); SOUNDS.launch(); label(); goals(); }
function label() { document.body.dataset.mode = mode; $('map').style.opacity = mode === 'fly' ? 1 : 0; }
function goals(text) {
  const a = s.apples.length && !level.free ? `Apples ${s.apples.filter(o => o.got).length}/${s.apples.length}` : level.free ? km(s.x - level.start[0]) : '', q = level.need === 'loop' ? (s.loops ? 'Loop done' : 'Fly a loop') : level.need === 'stall' ? (s.caught ? 'Stall caught' : 'Stall the wing') : '';
  const line = text || [q, a].filter(Boolean).join('   '); if ($('goals').textContent !== line) $('goals').textContent = line; $('goals').classList.toggle('warn', !!text); $('goals').style.opacity = mode === 'fly' ? 1 : 0;
}
function endDemo() { demo = false; $('show').textContent = 'Show me'; $('show').setAttribute('aria-pressed', false); }
const WHY = { hard: ['Bump!', 'That was too hard. Raise the nose a little just before you touch the ground.'], nose: ['Nose first', 'Level out before you touch the ground.'], thing: ['That was in the way', 'Look at the map at the top to see what is coming.'], wingtip: ['Caught a wing', 'A turn needs height below you. Turn earlier, or higher up.'], water: ['Splash!', 'The field is on dry land.'], steep: ['Too steep', 'Nobody can land on a slope like that.'], short: ['Too short', 'A soft landing, but the field is further on.'], long: ['Too far', 'A soft landing, but past the field. Come in lower, and a little slower.'], away: ['Off the map', 'The field was behind you.'], undone: ['Nice landing', ''] };
function finish() {
  const won = s.over === 'won', all = s.apples.every(o => o.got), eaten = s.apples.filter(o => o.got).length, watched = demo; mode = 'over'; stick = 0; braking = false; label(); goals(); if (watched) endDemo(); const far = Math.max(0, s.x - level.start[0]);
  if (won && !watched && !level.free) { save.done[n] = Math.max(save.done[n] || 0, all ? 2 : 1); keep(); } const best = level.free && won && far > save.far; if (best) { save.far = far; keep(); }
  let [t, m] = WHY[s.why || s.over] || ['', '']; if (s.over === 'undone') m = level.need === 'loop' ? 'But you did not fly a full loop yet. Dive first, then hold the stick up.' : 'But you did not stall yet. High up, hold the stick up until the glider drops.'; if (s.why === 'thing' && s.x > level.field[1] + 20) m = 'You flew past the field. Come down earlier.';
  if (won) { t = watched ? 'That is one way to do it' : level.free ? km(far) : n === LEVELS.length - 1 ? 'Pigs can fly!' : 'Lovely landing'; m = level.free ? (best ? 'Your longest flight yet.' : `Your best is ${km(save.far)}.`) : level.why; } else if (level.free) m += ` You got ${km(far)} before that.`;
  $('name').textContent = t; $('msg').textContent = m; $('medal').hidden = !won || watched || level.free; $('medal').textContent = all ? '★ Every apple caught' : `${eaten} of ${s.apples.length} apples. Catch them all for a star.`;
  const last = n === LEVELS.length - 1; $('next').hidden = !won || watched || level.free; $('next').textContent = last ? 'Open sky' : 'Next flight'; $('again').textContent = watched ? 'Your turn' : won ? 'Fly again' : 'Try again'; $('after').hidden = false; $('card').classList.remove('away');
}

/* ---------- Stick, buttons and keys ---------- */
const mine = () => { audio(); if (demo && mode === 'fly') { endDemo(); hangar(); return false; } return true; };
function hold(el, reach, go) {
  let id = null, y0 = 0; el.addEventListener('pointerdown', e => { if (id !== null || mode !== 'fly' || go && !go(e)) return; e.preventDefault(); if (!mine()) return; id = e.pointerId; y0 = e.clientY; try { el.setPointerCapture(id); } catch {} });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) stick = clamp((y0 - e.clientY) / reach, -1, 1); }); const up = e => { if (e.pointerId === id) { id = null; stick = 0; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
hold($('stick'), 52); hold($('view'), 85);
const doTurn = () => { if (mode === 'fly' && mine()) { if (!turn(s) && !s.turn) note(140, 0, .1, .1, 'square'); } };
$('turn').onpointerdown = e => { e.preventDefault(); doTurn(); }; $('turn').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) doTurn(); } };
{ const b = $('brake'), on = v => () => { if (mode === 'fly' && (!v || mine())) braking = v; }; b.onpointerdown = e => { on(true)(); try { b.setPointerCapture(e.pointerId); } catch {} }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = b.onblur = on(false); b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(true)(); } }; b.onkeyup = on(false); }
$('view').oncontextmenu = $('stick').oncontextmenu = $('buttons').oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.target.matches?.('input')) { if (k === 'Enter') launch(); return; } if (['ArrowUp', 'ArrowDown', 'b'].includes(k)) { e.preventDefault(); if (mode === 'fly' && mine()) keys[k] = true; }
  if (k === 't' && !e.repeat && level.turns) doTurn(); if (k === 'Enter' && !e.target.matches?.('button, a')) { if (mode === 'ramp') launch(); else if (mode === 'over') ($('next').hidden ? $('again') : $('next')).click(); } if (k === 'r') hangar();
});
addEventListener('keyup', e => { delete keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; }); const letGo = () => { keys = {}; stick = 0; braking = false; }; addEventListener('blur', letGo);

/* ---------- Camera and painting ---------- */
const view = $('view'), c = view.getContext('2d'), mapC = $('map').getContext('2d'), sm = $('smoke').getContext('2d'); let W = 0, H = 0, dpr = 1, cam = { x: 0, y: 0, w: 1, h: 1, z: 10 }, acc = 0;
const fit = el => { const r = el.getBoundingClientRect(), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w && (el.width !== w || el.height !== h)) { el.width = w; el.height = h; } return [r.width, r.height]; };
function measure() { dpr = Math.min(devicePixelRatio || 1, 2.5); [W, H] = fit(view); fit($('map')); drawMap(); }
const fitSmoke = () => fit($('smoke'));
function aim(now, dt = 0) {
  const hi = Math.max(0, s.y - land.h(s.x)), wide = clamp(Math.min(W / 50, H / 40), 6, 18), close = clamp(Math.min(W / 21, H / 21), 13, 34), covered = mode === 'fly' ? 0 : ($('card').offsetTop + $('card').offsetHeight) * (W > 900 ? .2 : 1), room = Math.max(150, H - covered);
  let z = mode === 'ramp' ? Math.min(close, room / 13) : wide * clamp(H * .62 / wide / Math.max(1, hi + 6), .62, 1), tx = s.x, ty = s.y; const at = mode === 'fly' ? .46 : (covered + room * .52) / H;
  if (mode === 'fly') { tx += clamp(vx(s) * 1.05, -W / z * .27, W / z * .27); ty += clamp(s.v * .5, -7, 5); } if (mode === 'over' && chute) ty = s.y + 4;
  const k = now ? 1 : 1 - Math.exp(-dt * (mode === 'fly' ? 2.6 : 3.4)); cam.z += (z - cam.z) * k; z = cam.z; cam.w = W / 2 / z; cam.h = H / 2 / z; const kx = now ? 1 : 1 - Math.exp(-dt * 4.5); cam.x += (tx - cam.x) * kx; let gy = ty - cam.h + at * H / z; if (mode === 'fly') gy = Math.max(gy, Math.min(land.h(tx), s.y) + cam.h * .62 - 4); cam.y += (gy - cam.y) * (now ? 1 : 1 - Math.exp(-dt * 4));
}
function draw(x, y) {
  const t = calm ? 0 : time, real = [s.x, s.y], z = cam.z * dpr, px = 1 / cam.z, L = cam.x - cam.w - 2, R = cam.x + cam.w + 2; s.x = x; s.y = y; c.setTransform(dpr, 0, 0, dpr, 0, 0); art.sky(c, W, H, cam, land, t);
  c.setTransform(z, 0, 0, z, (W / 2 - cam.x * cam.z) * dpr, (H / 2 + cam.y * cam.z) * dpr); c.lineCap = c.lineJoin = 'round';
  const seen = (level.things || []).filter(o => o[1] > L - 25 && o[1] < R + 25); for (const o of seen) if (o[0] !== 'cow' && o[0] !== 'sheep' && o[0] !== 'boat' && o[0] !== 'bridge') art.thing(c, o, land, level, time);
  ground.draw(c, L, R); art.ponds(c, level, land, t); art.lifts(c, level, land, cam, time); for (const o of seen) if (o[0] === 'cow' || o[0] === 'sheep' || o[0] === 'boat' || o[0] === 'bridge') art.thing(c, o, land, level, time);
  art.field(c, level, land, t); if (level.start[0] > L - 20) art.ramp(c, level, land);
  /* seeds in the air show which way it moves */
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6 * px; c.beginPath(); for (const q of seeds) { c.moveTo(q.x, -q.y); c.lineTo(q.x - (q.w[0] || .6) * .22, -q.y + q.w[1] * .3 + .01); } c.stroke();
  if (trail.length > 1) for (const [col, w] of [['rgba(255,255,255,.95)', 2.6], ['#e63b2e', 4]]) { c.strokeStyle = col; c.lineWidth = w * px; c.setLineDash(w > 3 ? [] : [7 * px, 7 * px]); c.beginPath(); let on = false; for (let i = 0; i < trail.length; i++) { const p = trail[i]; if (p.x < L - 9 || p.x > R + 9 || (w > 3 && !p.torn)) { on = false; continue; } on ? c.lineTo(p.x, -p.y) : c.moveTo(p.x, -p.y); on = true; } c.stroke(); c.setLineDash([]); }
  for (const o of s.apples) if (!o.got && o.x > L - 4 && o.x < R + 4) art.apple(c, o.x, o.y, t);
  if (s.over !== 'crash') {
    const look = { mood: s.over === 'won' ? 1 : 0, scared: s.torn > .5 || s.v < -13 || s.brake > .5 && s.v < -9 };
    if (mode === 'fly' && !s.ground) { /* behind the glider, so that Truffle keeps a clear view */ const m = s.g.m * 9.81, u = 5.2, V = Math.max(1, s.V), ux = s.u / V * Math.cos(s.psi) * s.d, uy = (s.v - s.w[1]) / V, b = Math.cos(s.bank), l = clamp((s.lift || m) / m, -3, 3.6) * u, name = n < 4; if (V > 1) { art.arrow(c, s.x, -s.y - 2.8, -uy * s.d * l * b, -Math.abs(ux) * l * b, '#fff', px, name && 'lift'); art.arrow(c, s.x, -s.y + 1.4, 0, u, '#ffa3b8', px, name && 'weight'); const d = clamp((s.drag || 0) / m * 4, 0, 1.6) * u; art.arrow(c, s.x - ux * 7, -s.y + uy * 7, -ux * d, uy * d, '#ff8f3a', px, name && 'drag'); } }
    art.glider(c, s, time, look);
    if (mode === 'ramp' && level.tune?.includes('n')) { /* where the weight sits against the wing */ const q = s.g.cg * art.SIZE * 2.6, Y = -s.y + 3.4; c.lineWidth = 3 * px; for (const [X, col, tx] of [[s.x + .5, '#fff', 'wing'], [s.x + .5 + q, '#ffa3b8', 'weight']]) { art.arrow(c, X, tx === 'wing' ? Y + 2.6 : Y, 0, tx === 'wing' ? -2.4 : 2.4, col, px, tx); } }
  }
  for (const b of bits) { c.save(); c.translate(b.x, -b.y); c.rotate(b.a); c.fillStyle = b.col; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.strokeStyle = art.INK; c.lineWidth = .12; if (b.w > 1) c.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore(); }
  if (chute) art.parachute(c, chute.x, chute.y, time);
  for (const p of pop) { c.globalAlpha = 1 - p.l; c.strokeStyle = '#fff'; c.lineWidth = .4; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 1.4 + p.l * 2.6; c.moveTo(p.x + Math.cos(a) * r, -p.y + Math.sin(a) * r); c.lineTo(p.x + Math.cos(a) * (r + 1), -p.y + Math.sin(a) * (r + 1)); } c.stroke(); c.globalAlpha = 1; }
  if (mode === 'fly' && !level.free) { /* the way to the field while it is out of sight */ const [a, b] = level.field, d = a > R - 3 ? 1 : b < L + 3 ? -1 : 0; if (d) { const X = d > 0 ? R - 2 - 26 * px : L + 2 + 26 * px, Y = -cam.y + cam.h - 34 * px; c.fillStyle = art.INK; c.beginPath(); c.roundRect(X - 40 * px * (d > 0 ? 1.35 : .5), Y - 15 * px, 74 * px, 30 * px, 15 * px); c.fill(); c.fillStyle = '#fff'; c.font = `700 ${15 * px}px Gabarito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${Math.round(d > 0 ? a - s.x : s.x - b)} m`, X - (d > 0 ? 23 : -23) * px, Y); c.fillStyle = art.SUN; c.beginPath(); const e = X + (d > 0 ? 13 : -13) * px; c.moveTo(e + 6 * px * d, Y); c.lineTo(e - 5 * px * d, Y - 7 * px); c.lineTo(e - 5 * px * d, Y + 7 * px); c.fill(); } }
  [s.x, s.y] = real;
}

/* ---------- The map of the whole flight ---------- */
let mapView;
function drawMap() {
  const el = $('map'); if (!level || !el.width) return; const w = el.width, h = el.height, x0 = level.start[0] - 15, x1 = level.free ? Math.max(600, 0) : Math.min(land.end, Math.max(level.field[1], level.field[0]) + 60), top = Math.max(level.start[1], ...(level.lifts || []).filter(q => q.x < x1 && q.w > 0).map(q => q.top), ...level.apples.filter(a => a[0] < x1).map(a => a[1])) + 14; mapView = { x0, x1, w, h, top };
  mapPic = document.createElement('canvas'); mapPic.width = w; mapPic.height = h; paintMap(mapPic.getContext('2d'), x0, x1);
}
function paintMap(m, x0, x1) {
  const { w, h, top } = mapView, X = x => (x - x0) / (x1 - x0) * w, Y = y => h - 5 * dpr - (y + 3) / (top + 3) * (h - 9 * dpr); m.clearRect(0, 0, w, h); m.fillStyle = 'rgba(23,50,77,.82)'; m.fillRect(0, 0, w, h);
  for (const q of level.lifts || []) { m.fillStyle = q.w > 0 ? 'rgba(255,226,90,.75)' : 'rgba(120,150,255,.5)'; const y = Y(Math.min(top, q.top)); m.fillRect(X(q.x - q.r * .7), y, X(q.x + q.r * .7) - X(q.x - q.r * .7), h - y); }
  m.fillStyle = '#6fd05a'; for (const o of level.things || []) { const x = X(o[1]), k = o[3] || 1; if (o[0] === 'tree' || o[0] === 'poplar') { m.beginPath(); m.ellipse(x, Y(land.h(o[1]) + 5.5 * k), Math.max(2 * dpr, X(2.7 * k) - X(0)), Y(0) - Y(4.5 * k), 0, 0, 7); m.fill(); } }
  m.fillStyle = '#fff'; for (const o of level.things || []) { const y = land.h(o[1]); if (o[0] === 'church') m.fillRect(X(o[1]) - 2 * dpr, Y(y + 19), 4 * dpr, Y(0) - Y(19)); if (o[0] === 'mill') m.fillRect(X(o[1]) - 2 * dpr, Y(y + 11), 4 * dpr, Y(0) - Y(11)); if (o[0] === 'shed') m.fillRect(X(o[1] - 9), Y(y + o[2] + 4), X(18) - X(0), Y(0) - Y(4)); if (o[0] === 'bridge') m.fillRect(X(o[1] - o[2] / 2), Y(o[3] + 3), X(o[2]) - X(0), Y(0) - Y(3)); if (o[0] === 'balloon') { m.beginPath(); m.arc(X(o[1]), Y(land.h(o[1]) + o[2]), 3.5 * dpr, 0, 7); m.fill(); } }
  m.beginPath(); m.moveTo(0, h); for (let i = 0; i <= 160; i++) { const x = x0 + (x1 - x0) * i / 160; m.lineTo(X(x), Y(land.h(x))); } m.lineTo(w, h); m.fillStyle = '#4db35a'; m.fill(); for (const [a, b] of level.ponds || []) { m.fillStyle = '#4db5ff'; m.fillRect(X(a), Y(0), X(b) - X(a), h); }
  if (!level.free) { m.strokeStyle = '#fff'; m.lineWidth = 4 * dpr; m.lineCap = 'butt'; m.beginPath(); for (let i = 0; i <= 8; i++) { const x = level.field[0] + (level.field[1] - level.field[0]) * i / 8; m.lineTo(X(x), Y(land.h(x))); } m.stroke(); }
}
function liveMap() {
  if (!mapView) return; let { x0, x1, w, h, top } = mapView; if (level.free) { x0 = Math.max(level.start[0] - 15, s.x - 200); x1 = x0 + 700; paintMap(mapC, x0, x1); } else { mapC.clearRect(0, 0, w, h); mapC.drawImage(mapPic, 0, 0); }
  const X = x => (x - x0) / (x1 - x0) * w, Y = y => h - 5 * dpr - (y + 3) / (top + 3) * (h - 9 * dpr); mapC.fillStyle = '#ff6a55'; for (const o of s.apples) if (!o.got) { mapC.beginPath(); mapC.arc(X(o.x), Y(o.y), 2.6 * dpr, 0, 7); mapC.fill(); }
  mapC.strokeStyle = 'rgba(255,255,255,.8)'; mapC.lineWidth = 1.3 * dpr; mapC.beginPath(); for (const p of trail) mapC.lineTo(X(p.x), Y(p.y)); mapC.stroke(); mapC.fillStyle = art.PINK; mapC.strokeStyle = '#fff'; mapC.lineWidth = 1.6 * dpr; mapC.beginPath(); mapC.arc(X(s.x), Math.max(5 * dpr, Y(s.y)), 4.2 * dpr, 0, 7); mapC.fill(); mapC.stroke();
}

/* ---------- Numbers under the picture ---------- */
let shown = '';
function gauges() {
  const kmh = v => `${Math.round(v * 3.6)} km/h`, g = s.g; let a;
  if (mode === 'ramp') { const m = g.margin, word = m < 0 ? ['Tips over', 'bad'] : m < .13 ? ['Twitchy', 'bad'] : m < .62 ? ['Steady', 'good'] : ['Nose heavy', 'bad']; a = [['Weight', `${Math.round(g.m)} kg`], ['Slowest', kmh(g.slowest)], ['Glide', `${g.glide.toFixed(0)} to 1`], ['Balance', ...word]]; }
  else { const deg = s.al * 57.3, max = g.stall * 57.3; a = [['Speed', kmh(s.V), s.V < g.slowest * 1.05 && !s.ground ? 'bad' : ''], ['Height', `${Math.max(0, s.y - BELLY - land.h(s.x)).toFixed(0)} m`], ['Lift/weight', Math.max(0, s.ground ? 0 : s.pull).toFixed(1)], ['Angle', `${s.ground ? 0 : Math.round(deg)}°`, deg > max && !s.ground ? 'bad' : '']]; }
  const html = a.map(([t, v, k]) => `<div class="${k || ''}"><dt>${t}</dt><dd>${v}</dd></div>`).join(''); if (html !== shown) $('gauges').innerHTML = shown = html;
}
function panel() {
  $('stick').querySelector('i').style.transform = `translateY(${-s.e * 22}px)`; $('stick').setAttribute('aria-valuenow', Math.round(s.e * 100)); $('turn').classList.toggle('on', !!s.turn); $('brake').classList.toggle('on', s.brake > .3);
  const el = $('smoke'); if (!el.width) fitSmoke(); if (el.width) { sm.setTransform(dpr, 0, 0, dpr, 0, 0); art.smoke(sm, el.width / dpr, el.height / dpr, s.g, s.ground ? 0 : s.al, s.ground ? 0 : s.torn, s.V, calm ? 0 : time); } const bad = s.torn > .5 && !s.ground; $('flow').textContent = bad ? 'Stalled' : 'Smooth air'; $('flow').parentElement.classList.toggle('bad', bad);
}

/* ---------- Clock ---------- */
const DT = 1 / 120, pressed = () => { const v = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0); return v ? v * .85 : Math.sign(stick) * Math.abs(stick) ** 1.3; };
function smash() { const col = ['#fffdf5', '#e63b2e', '#fffdf5', '#e0a25f', '#ffd42e', '#e63b2e']; for (let i = 0; i < 16; i++) bits.push({ x: s.x, y: s.y + 1, vx: vx(s) * .25 + (Math.random() - .5) * 14, vy: 4 + Math.random() * 11, a: Math.random() * 6, s: (Math.random() - .5) * 12, w: 1.2 + Math.random() * 3.4, h: .5 + Math.random() * .8, col: col[i % 6], l: 0 }); if (level.load?.[2] === 'pumpkin') for (let i = 0; i < 12; i++) bits.push({ x: s.x, y: s.y + 1, vx: (Math.random() - .5) * 18, vy: 5 + Math.random() * 9, a: 0, s: 4, w: .9, h: .9, col: '#ff9a3a', l: 0 }); chute = { x: s.x, y: s.y + 7, vx: 1.2 * s.d }; }
let ended = 0;
function tick(i) {
  prev.x = s.x; prev.y = s.y; if (mode !== 'fly') return; if (s.over) { ended += DT; if (ended > (s.over === 'crash' ? 1.1 : .5)) finish(); return; } ended = 0;
  if (demo) { if (i % 2 === 0) { orders = pilot(s); if (orders[2]) turn(s); } } else orders = [pressed(), braking || keys.b]; step(s, DT, orders[0], orders[1]);
  if (Math.round(s.t / DT) % 8 === 0) { trail.push({ x: s.x, y: s.y, torn: s.torn > .5 }); if (trail.length > 1800) trail.shift(); }
  for (const [what, x, y] of s.events.splice(0)) { SOUNDS[what]?.(); if (what === 'apple') pop.push({ x, y, l: 0 }); if (what === 'crash') smash(); if (what === 'touch' || what === 'won') for (let q = 0; q < 14; q++) bits.push({ x: x + Math.random() * 3, y: y - .5, vx: (Math.random() - .5) * 7 + s.gs * .3, vy: 2 + Math.random() * 5, a: 0, s: 5, w: .28, h: .7, col: ['#6fd05a', '#f7cd55'][q % 2], l: 0 }); if (what === 'stall') warn = 1.6; if (what === 'loop') pop.push({ x, y, l: 0 }); }
}
function breeze(dt) {
  while (seeds.length < 42) seeds.push({ x: cam.x + (Math.random() * 2 - 1) * cam.w, y: cam.y + (Math.random() * 2 - 1) * cam.h, w: [0, 0] });
  for (const q of seeds) { q.w = land.air(q.x, q.y); q.x += (q.w[0] + .25) * dt; q.y += (q.w[1] - .1) * dt; if (Math.abs(q.x - cam.x) > cam.w * 1.1) { q.x = cam.x + Math.sign(cam.x - q.x) * cam.w * (.7 + Math.random() * .38); q.y = cam.y + (Math.random() * 2 - 1) * cam.h; } if (Math.abs(q.y - cam.y) > cam.h * 1.1 || q.y < land.h(q.x)) { q.y = Math.max(land.h(q.x) + 1, cam.y + (Math.random() * 2 - 1) * cam.h); q.x = cam.x + (Math.random() * 2 - 1) * cam.w; } }
}
let then = 0;
function frame(now) {
  const dt = Math.min(.1, (now - then) / 1000 || 0); then = now;
  if (!document.querySelector('dialog[open]')) {
    acc += dt; time += dt; let i = 0; while (acc >= DT) { acc -= DT; tick(i++); } breeze(dt); for (const p of pop) p.l += dt * 1.9; pop = pop.filter(p => p.l < 1);
    for (const b of bits) { b.l += dt; b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt; const g = land.h(b.x) + .2; if (b.y < g) { b.y = g; b.vy *= -.3; b.vx *= .5; b.s *= .4; } } bits = bits.filter(b => b.l < 6 && (b.w > 1 || b.l < 2.5)); if (chute) { const g = land.h(chute.x) + 1.7; chute.y = Math.max(g, chute.y - 2.4 * dt); if (chute.y > g) chute.x += chute.vx * dt; }
    warn = Math.max(0, warn - dt); if (mode === 'fly') goals(warn > 0 && !demo && level.need !== 'stall' ? 'Stall! Nose down' : ''); aim(false, dt); const a = acc / DT; draw(prev.x + (s.x - prev.x) * a, prev.y + (s.y - prev.y) * a); gauges(); if (mode !== 'ramp') panel(); if (mode === 'fly') liveMap();
    if (rush) { const q = ac.currentTime, on = mode === 'fly' && !s.over; rush.gain.setTargetAtTime(on ? clamp((s.V / 22) ** 2 * .2 + s.torn * .12 + s.brake * .1, 0, .55) : 0, q, .08); rushF.frequency.setTargetAtTime(260 + s.V * 26, q, .1); if (on && level.turns && !s.ground && s.v > .4 && (beep -= dt) < 0) { note(560 + s.v * 90, 0, .1, .05); beep = clamp(.55 - s.v * .07, .16, .5); } }
  } else if (rush) rush.gain.value = 0;
  requestAnimationFrame(frame);
}

/* ---------- Buttons ---------- */
$('launch').onclick = launch; $('next').onclick = () => { audio(); open(n + 1); }; $('again').onclick = () => { audio(); hangar(); }; $('retry').onclick = () => { audio(); endDemo(); hangar(); };
$('show').onclick = () => { audio(); if (demo) { endDemo(); hangar(); return; } demo = true; hangar(); $('show').textContent = 'Stop'; $('show').setAttribute('aria-pressed', true); launch(); };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); audio(); if (out) out.gain.value = save.sound ? .5 : 0; soundLabel(); }; soundLabel();
$('levelsB').onclick = () => {
  letGo(); $('list').innerHTML = CHAPTERS.map((t, ch) => `<h3>${t}</h3><div>${LEVELS.map((l, i) => l.ch === ch ? `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}${save.done[i] > 1 ? ' star' : ''}" ${i === n ? 'aria-current="true"' : ''} aria-label="Flight ${i + 1}, ${l.t}${['', ', done', ', done with a star'][save.done[i] || 0]}">${i + 1}</button>` : '').join('')}</div>`).join('') + `<h3>For fun</h3><div><button class="wide" data-n="${LEVELS.length}">Open sky${save.far ? `, best ${km(save.far)}` : ''}</button></div>`; $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('[data-n]'); if (b) { $('levels').close(); open(+b.dataset.n); } };
$('helpB').onclick = () => { letGo(); $('help').showModal(); const el = $('lesson'), [w, h] = fit(el), q = el.getContext('2d'), g = build(); for (const [i, al, torn] of [[0, .09, 0], [1, .42, 1]]) { q.setTransform(dpr, 0, 0, dpr, i * w / 2 * dpr, 0); q.save(); q.beginPath(); q.rect(0, 0, w / 2, h); q.clip(); art.smoke(q, w / 2, h, g, al, torn, 15, 1.3); q.restore(); } };
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
new ResizeObserver(() => { const r = $('stage').getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { measure(); aim(true); } fitSmoke(); }).observe($('stage'));
document.addEventListener('visibilitychange', () => { then = 0; letGo(); if (document.hidden) ac?.suspend(); else if (ac) ac.resume(); });

measure(); open(save.at); requestAnimationFrame(t => { then = t; frame(t); });
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { open, launch, LEVELS, get s() { return s; }, get mode() { return mode; }, cam, run(sec) { for (let i = 0; i < sec * 120 && mode === 'fly'; i++) tick(i); aim(true); draw(s.x, s.y); }, set stick(v) { stick = v; } };
