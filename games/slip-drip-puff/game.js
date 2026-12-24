import { start, copy, near, shut, DO, cannot, solve, GOALS, ICE, WATER, STEAM } from './engine.js';
import { LEVELS, CHAPTERS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('slip-drip-puff') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('slip-drip-puff', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, noise;
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = save.sound ? .5 : 0; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function note(f, at = 0, len = .2, vol = .2, type = 'sine', to) { if (!ac || !save.sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
function hiss(f, len = .2, vol = .2, to = f) { if (!ac || !save.sound) return; const t = ac.currentTime, n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.Q.value = 1.4; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(b).connect(g).connect(out); n.start(t); n.stop(t + len); }
const SOUND = {
  slide: () => hiss(2600, .12, .12, 3600), step: () => vis.ph === STEAM ? hiss(900, .16, .16, 1400) : note(420 + Math.random() * 80, 0, .09, .22, 'sine', 780), fall: () => {}, rise: () => hiss(700, .14, .1, 1500),
  land: () => vis.ph === ICE ? (note(210, 0, .12, .4, 'triangle', 120), note(1900, 0, .07, .08)) : vis.ph === WATER ? note(620, 0, .12, .25, 'sine', 260) : hiss(1200, .12, .08, 600),
  heat: e => { note(240 + e * 42, 0, .1, .16, 'sine', 340 + e * 60); hiss(500, .1, .1, 900); }, cool: e => note(1500 - e * 60, 0, .13, .12, 'triangle'),
  turn: ph => (ph === STEAM ? [523, 698, 880, 1175] : ph === ICE ? [1568, 1319, 2093] : [440, 587, 740]).forEach((f, i) => note(f, i * .05, .26, .16, ph === ICE ? 'triangle' : 'sine')),
  ember: () => { note(330, 0, .1, .2, 'triangle'); note(494, .07, .2, .2, 'triangle'); }, frost: () => { note(1760, 0, .15, .12); note(2349, .06, .25, .12); }, melt: () => { hiss(3200, .3, .2, 800); note(700, 0, .2, .18, 'sine', 250); },
  bloom: () => [659, 831, 988].forEach((f, i) => note(f, i * .07, .4, .16)), pop: () => { note(160, 0, .3, .5, 'square', 60); hiss(1500, .5, .4, 5000); note(1200, .05, .5, .12, 'sine', 1800); }, burst: () => { hiss(500, .35, .5, 120); note(130, 0, .3, .5, 'triangle', 50); },
  lost: () => { note(400, 0, .5, .3, 'sine', 90); hiss(900, .5, .2, 200); }, won: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * .1, .5, .18)); if (goalAt(s) === 'W') { note(1480, .2, .8, .12, 'square'); note(1760, .2, .8, .1, 'square'); } }, no: () => note(150, 0, .12, .3, 'triangle', 110),
};

/* ---------- The puzzle ---------- */
let n, L, s, vis, past = [], queue = [], now = null, next = null, steps = 0, blooms = [], bits = [], lids = [], wonAt = 0, tip = '', helped = false, notice = 0, shake = 0;
const goalAt = o => o.g.flat().find(c => c in GOALS);
const look = () => ({ x: s.x, y: s.y, ph: s.ph, e: s.e, hot: s.hot, cold: s.cold, g: s.g.map(r => r.slice()), sq: 0, eye: 0 });
function open(i) { n = clamp(i | 0, 0, LEVELS.length - 1); save.at = n; keep(); L = LEVELS[n]; restart(); measure(); }
function restart() { s = start(L); past = []; blooms = []; steps = 0; helped = false; reset(); say(`${n + 1}. ${L.t}`, L.say); }
function reset() { vis = look(); queue = []; now = next = null; bits = []; lids = []; wonAt = 0; tip = ''; hold = null; $('pad').hidden = false; $('after').hidden = true; base = null; pads(); }
function say(a, b) { $('name').textContent = a; $('msg').textContent = b; }
const NO = { ember: 'You have no embers left. Heating is free next to an orange stove tile.', frost: 'You have no frost left. Cooling is free next to a snowflake tile.', room: 'There is no room to do that here.', steam: 'You are all steam already.', ice: 'You are frozen solid already.' };
function act(a, first = true) {
  if (s.over) return false; if (now || queue.length) { next = first ? a : next; return false; }
  const why = a === 'h' ? cannot(s, true) : a === 'c' ? cannot(s, false) : ''; if (why) { if (first) { SOUND.no(); nudge(NO[why]); } return false; }
  const was = copy(s), log = DO[a](s); vis.eye = a === 'l' ? -1 : a === 'r' ? 1 : vis.eye; if (!log.length) { if (first) { SOUND.no(); shake = 1; const c = s.g[s.y][s.x + (a === 'l' ? -1 : 1)], x = WHY[s.ph + c]; if (x) nudge(x); } return false; }
  if (first || a === 'l' || a === 'r') past.push({ s: was, steps, blooms: blooms.slice(), helped }); if (a === 'l' || a === 'r') steps++; if (tip && tip !== a) tip = ''; if (a === 'l' || a === 'r') tip = '';
  if (notice) { notice = 0; say(`${n + 1}. ${L.t}`, L.say); } queue = log; return true;
}
const WHY = { '0=': 'Ice is too solid for a grate.', '0%': 'Only steam gets through cloth.', '1%': 'Drops are far too big for the holes in cloth. Steam gets through.', '0x': 'Only water can get into a crack.', '2x': 'Only water can get into a crack.', '1o': 'Cold water is at 0 °C too, so it cannot melt ice. You need some spare heat.', '0o': 'Ice cannot melt ice.' };
function nudge(t) { notice = 1; $('msg').textContent = t; }
function undo() { if (!past.length) return; const p = past.pop(); s = p.s; steps = p.steps; blooms = p.blooms; helped = p.helped; const eye = vis.eye; reset(); vis.eye = eye; notice = 0; say(`${n + 1}. ${L.t}`, L.say); }

const TIME = { slide: .062, step: .12, fall: .075, rise: .105, heat: .1, cool: .1, turn: .14, melt: .12, bloom: .25, pop: .25, burst: .25, ember: 0, frost: 0, lost: .3, won: .1 };
function begin(ev) {
  const [k, x, y, a, b] = ev; now = { k, x, y, fx: vis.x, fy: vis.y, t: 0, len: TIME[k] * (calm && a === undefined ? .7 : 1) }; const spray = (m, f) => { for (let i = 0; i < m; i++) bits.push({ x: x + .5, y: y + .5, vx: (Math.random() - .5) * 5, vy: (Math.random() - .6) * 5, l: 0, ...f }); };
  const moving = ['slide', 'step', 'fall', 'rise'].includes(k); if (vis.air && !['fall', 'rise', 'ember', 'frost'].includes(k)) land(); if (k === 'fall' || k === 'rise') vis.air = 1;
  if (moving) { if (k !== 'fall' && (k !== 'slide' || !vis.slid)) SOUND[k](); vis.slid = k === 'slide'; } else SOUND[k]?.(a);
  if (k === 'heat') { vis.e = a; if (!b) vis.hot--; } if (k === 'cool') { vis.e = a; if (!b) vis.cold--; }
  if (k === 'melt') { vis.e = a; spray(8, { col: '#bfeefb', r: .07, g: 9 }); } if (k === 'turn') { vis.ph = a; vis.sq = -.8; spray(7, { col: a === STEAM ? '#fff' : a === ICE ? '#dffaff' : art.AQUA, r: .08, g: a === STEAM ? -3 : 6 }); }
  if (k === 'ember') vis.hot++; if (k === 'frost') vis.cold++; if (k === 'bloom') { blooms.push([x, y]); spray(10, { col: '#ffd83d', r: .05, g: 2 }); }
  if (k === 'pop') { lids.push({ x, y, l: 0 }); spray(12, { col: '#fff', r: .1, g: -2 }); } if (k === 'burst') spray(14, { col: '#e2795a', r: .1, g: 12 }); if (k === 'lost') spray(12, { col: '#c8f6ff', r: .07, g: 9 }); if (k === 'won') spray(18, { col: '#ffd83d', r: .07, g: 5 });
  if (['ember', 'frost', 'melt', 'bloom', 'pop', 'burst'].includes(k)) { vis.g[y][x] = '.'; base = null; } if (!moving) pads();
}
function land() { vis.air = 0; vis.sq = vis.ph === ICE ? .35 : 1; SOUND.land(); }
function advance(dt) {
  while (dt > 0) {
    if (!now) { if (!queue.length) break; begin(queue.shift()); }
    const left = now.len - now.t, d = Math.min(left, dt); now.t += d; dt -= d; const k = now.len ? now.t / now.len : 1;
    if (['slide', 'step', 'fall', 'rise'].includes(now.k)) { const q = now.k === 'step' ? k * k * (3 - 2 * k) : k; vis.x = now.fx + (now.x - now.fx) * q; vis.y = now.fy + (now.y - now.fy) * q; }
    if (now.t >= now.len - 1e-6) { now = null; if (!queue.length) settled(); }
  }
}
function settled() {
  if (vis.air) land(); vis.slid = false; vis.x = s.x; vis.y = s.y; vis.e = s.e; vis.ph = s.ph; pads();
  if (s.over === 'lost') { hold = null; say('Mixed into the pool', 'Water joins water, and then you cannot tell which kilogram was you. Ice floats on top instead. Undo to try again.'); tip = 'undo'; pads(); }
  if (s.over === 'won') win(); else if (next) { const a = next; next = null; act(a); }
}
function win() {
  wonAt = time; hold = null; const best = steps <= L.par, star = best && !helped; save.done[n] = Math.max(save.done[n] || 0, star ? 2 : 1); keep();
  say(star ? '★ As few steps as possible' : helped ? 'Home, with a little help' : best ? 'Home' : `Home in ${steps} steps, star for ${L.par}`, L.why); $('pad').hidden = true; $('after').hidden = false; $('next').textContent = n === LEVELS.length - 1 ? 'All puzzles' : 'Next puzzle';
}
function hint() {
  if (s.over || now || queue.length) return; const r = solve(s); helped = true; if (!r) { nudge(r === null ? 'There is no way home from here any more. Undo a few steps.' : 'I cannot see that far from here. Try a few steps first.'); tip = 'undo'; pads(); return; }
  tip = r.way[0]; const many = r.way.match(/^(.)\1*/)[0].length; nudge(tip === 'l' ? 'Go left.' : tip === 'r' ? 'Go right.' : tip === 'h' ? `Heat${many > 1 ? `, ${many} lumps` : ''}.` : `Cool${many > 1 ? `, ${many} lumps` : ''}.`); pads();
}

/* ---------- Panel ---------- */
let dotAt = -1;
$('ticks').innerHTML = [...Array(6)].map((_, i) => `<circle cx="${80 + 21 * (i + 1)}" cy="18" r="1.8"/>`).join('');
function pads() {
  const v = vis; $('heat').lastChild.textContent = near(s, 'S') ? 'free' : `${v.hot} ember${v.hot === 1 ? '' : 's'}`; const here = v.g[s.y][s.x]; $('cool').lastChild.textContent = here === 't' ? 'to the tulip' : near(s, 'F') ? 'free' : `${v.cold} frost`;
  $('heat').classList.toggle('no', !!cannot(s, true)); $('cool').classList.toggle('no', !!cannot(s, false)); for (const [k, id] of [['l', 'left'], ['r', 'right'], ['h', 'heat'], ['c', 'cool'], ['undo', 'undo']]) $(id).classList.toggle('tip', tip === k); $('undo').style.outline = tip === 'undo' ? '3px solid #ffc93d' : '';
  $('temp').textContent = v.e < 2 ? '0 °C' : '100 °C'; const litres = v.e === 0 ? '1.09 litres' : v.e <= 2 ? (v.e === 2 ? '1.04 litres' : '1 litre') : `${(Math.round((v.e - 2) / 7 * 167) * 10).toLocaleString('en')} litres`; $('vol').textContent = litres;
}
function meter(dt) { const e = vis.e, to = e <= 1 ? e * 36 : e <= 2 ? 36 + (e - 1) * 48.2 : 84.2 + (e - 2) * 21; if (Math.abs(to - dotAt) < .01) return; dotAt += (to - dotAt) * (1 - Math.exp(-dt * 14)); if (Math.abs(to - dotAt) < .2) dotAt = to; const p = $('curve').getPointAtLength(dotAt); $('dot').setAttribute('cx', p.x); $('dot').setAttribute('cy', p.y); $('way').style.strokeDasharray = `${dotAt} 999`; }

/* ---------- Painting ---------- */
const view = $('view'), c = view.getContext('2d'); let W = 0, H = 0, dpr = 1, size = 40, ox = 0, oy = 0, base = null, time = 0;
function measure() {
  const r = $('stage').getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 3); view.width = Math.round(W * dpr); view.height = Math.round(H * dpr);
  const w = L.map[0].length, h = L.map.length; size = Math.min(W / (w - 1.1), H / (h - 1.1), 92); ox = (W - w * size) / 2; oy = (H - h * size) / 2; base = null;
}
const wall = ch => '#SF'.includes(ch);
/* Walls and the space behind them only change when something breaks, so they are painted once. */
function paint() {
  base = document.createElement('canvas'); base.width = view.width; base.height = view.height; const b = base.getContext('2d'), g = vis.g, h = g.length, w = g[0].length, k = size * dpr / 100, X = ox * dpr, Y = oy * dpr, cell = (x, y) => b.setTransform(k, 0, 0, k, X + x * 100 * k, Y + y * 100 * k), ch = (x, y) => g[y]?.[x] ?? '#';
  const sky = b.createLinearGradient(0, Y, 0, Y + h * 100 * k); sky.addColorStop(0, '#2347b4'); sky.addColorStop(1, '#101f66'); b.fillStyle = sky; b.fillRect(0, 0, base.width, base.height);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!wall(ch(x, y))) { cell(x, y); b.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,20,.05)'; b.fillRect(0, 0, 100, 100); for (const [t, col] of [['S', '255,116,23'], ['F', '150,240,255']]) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (ch(x + dx, y + dy) === t) { const q = b.createRadialGradient(50 + dx * 60, 50 + dy * 60, 5, 50 + dx * 60, 50 + dy * 60, 105); q.addColorStop(0, `rgba(${col},.75)`); q.addColorStop(1, `rgba(${col},0)`); b.fillStyle = q; b.fillRect(0, 0, 100, 100); } }
  const x0 = Math.floor(-ox / size) - 1, y0 = Math.floor(-oy / size) - 1;
  for (let y = y0; y <= h - y0; y++) for (let x = x0; x <= w - x0; x++) if (wall(ch(x, y))) { cell(x, y); if (!wall(ch(x, y + 1))) { b.fillStyle = '#8fa6da'; b.fillRect(0, 100, 100, 13); b.fillStyle = 'rgba(5,10,50,.35)'; b.fillRect(0, 113, 100, 12); } if (!wall(ch(x - 1, y))) { b.fillStyle = 'rgba(5,10,50,.35)'; b.fillRect(-9, 0, 9, 100); } }
  for (let y = y0; y <= h - y0; y++) for (let x = x0; x <= w - x0; x++) if (wall(ch(x, y))) { cell(x, y); art.tile(b, x + n * 5, y, ch(x, y)); }
  // a dark edge around the way through, so it reads at a glance
  b.strokeStyle = '#14246a'; b.lineWidth = 7; b.lineCap = 'round'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!wall(ch(x, y))) { cell(x, y); b.beginPath(); if (wall(ch(x - 1, y))) { b.moveTo(0, 0); b.lineTo(0, 100); } if (wall(ch(x + 1, y))) { b.moveTo(100, 0); b.lineTo(100, 100); } if (wall(ch(x, y - 1))) { b.moveTo(0, 0); b.lineTo(100, 0); } if (wall(ch(x, y + 1))) { b.moveTo(0, 100); b.lineTo(100, 100); } b.stroke(); }
}
function draw() {
  if (!base) paint(); const t = calm ? 0 : time, k = size * dpr / 100, X = ox * dpr, Y = oy * dpr, cell = (x, y) => c.setTransform(k, 0, 0, k, X + x * 100 * k, Y + y * 100 * k), g = vis.g; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0); c.lineCap = c.lineJoin = 'round';
  // a pool is painted behind and in front of the ice, which floats with 92% of it under water
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === '~') { cell(x, y); art.pool(c, t, x, g[y - 1][x] !== '~'); }
  const won = wonAt ? clamp((time - wonAt) * 2.5, 0, 1) : 0, closed = g.some(r => r.includes('t')); let goalPos;
  for (const [x, y] of blooms) { cell(x, y); art.tulip(c, true, t, x + y); }
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) { const a = g[y][x]; if (a === '.' || wall(a)) continue; cell(x, y); if (a in GOALS) { goalPos = [x, y]; if (a === 'W' || !won) art.goal(c, a, t, won, closed); } else if (a === '*') art.ember(c, t); else if (a === '+') art.frost(c, t + x); else if (a === 't') art.tulip(c, false); else if (a === 'o') art.block(c); else if (a === '^') art.lid(c); else if (a === 'x') { art.cracked(c); } }
  if (!(wonAt && 'IVT'.includes(goalAt(s))) && s.over !== 'lost' || now || queue.length) { cell(vis.x + (shake > 0 ? Math.sin(shake * 20) * .05 : 0), vis.y); const beads = near(s, 'S') && vis.ph !== STEAM; art.pip(c, vis.ph, vis.e, t, { sq: vis.sq + Math.sin(time * 2.6) * (vis.ph === ICE || calm ? 0 : .06), look: vis.eye, mood: wonAt ? 1 : 0, sink: vis.sink ? vis.sink * (93 + Math.sin(t * 2) * 1.5) : 0 }); if (beads && !calm) shine(t); }
  if (won && goalPos && goalAt(s) !== 'W') { cell(goalPos[0], goalPos[1] - Math.sin(won * Math.PI) * .25); art.goal(c, goalAt(s), t, won, false); cell(goalPos[0] + .5, goalPos[1] - .35 - won * .3); c.fillStyle = '#ff3f6c'; c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-30, -8, -18, -30, 0, -14); c.bezierCurveTo(18, -30, 30, -8, 0, 12); c.fill(); }
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) { const a = g[y][x]; if (!'=%~'.includes(a)) continue; cell(x, y); if (a === '=') art.grate(c); if (a === '%') { c.globalAlpha = Math.abs(vis.x - x) + Math.abs(vis.y - y) < .8 ? .6 : 1; art.cloth(c, t); c.globalAlpha = 1; } if (a === '~') { c.globalAlpha = .4; art.pool(c, t, x, g[y - 1][x] !== '~'); c.globalAlpha = 1; } }
  for (const l of lids) { cell(l.x + l.l * .9, l.y - 2.6 * l.l + 4 * l.l * l.l); c.globalAlpha = clamp(2 - l.l * 1.6, 0, 1); art.lid(c, l.l * 7); c.globalAlpha = 1; }
  for (const b of bits) { cell(b.x, b.y); c.globalAlpha = 1 - b.l; c.fillStyle = b.col; c.beginPath(); c.arc(0, 0, b.r * 100 * (b.g < 0 ? 1 + b.l * 1.5 : 1), 0, 7); c.fill(); } c.globalAlpha = 1;
}
function shine(t) { c.strokeStyle = 'rgba(255,190,90,.9)'; c.lineWidth = 4; for (const x of [18, 82]) { c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(x + Math.sin(t * 6 + i) * 3, 24 - i * 3); c.stroke(); } }

/* ---------- Clock ---------- */
let then = 0, hold = null;
function frame(at) {
  const dt = Math.min(.06, (at - then) / 1000 || 0); then = at; time += dt;
  if (!document.querySelector('dialog[open]')) {
    if (hold && !now && !queue.length && !s.over && !next) { hold.wait -= dt; if (hold.wait <= 0 && !hold.stop) { const ph = s.ph, e = s.e; act(hold.a, false); hold.wait = hold.a === 'h' || hold.a === 'c' ? .03 : .02; if ((hold.a === 'h' || hold.a === 'c') && (s.ph !== ph || s.e === 2 && e !== 2)) hold.stop = true; if (hold.a === 'l' || hold.a === 'r') if (s.ph === ICE) hold.stop = true; } }
    advance(dt); vis.sq *= Math.exp(-dt * 11); { const f = vis.ph === ICE && s.over !== 'lost' && vis.g[Math.round(vis.y) + 1]?.[Math.round(vis.x)] === '~' && vis.y % 1 < .01 ? 1 : 0; vis.sink = f + ((vis.sink || 0) - f) * Math.exp(-dt * 16); if (!f && vis.sink < .01) vis.sink = 0; } shake = Math.max(0, shake - dt * 4); for (const b of bits) { b.l += dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; } bits = bits.filter(b => b.l < 1); for (const l of lids) l.l += dt * 1.1; lids = lids.filter(l => l.l < 1.2);
    if (!calm && vis.ph === WATER && vis.e > 2 && Math.random() < dt * (vis.e - 1) * 2) bits.push({ x: vis.x + .3 + Math.random() * .4, y: vis.y + .2, vx: 0, vy: -1, l: .2, col: 'rgba(255,255,255,.8)', r: .07, g: -1.5 }); draw(); meter(dt);
  }
  requestAnimationFrame(frame);
}

/* ---------- Buttons ---------- */
const press = (a, id) => { audio(); const ph = s.ph, e = s.e, busy = now || queue.length; act(a); hold = { a, id, wait: a === 'h' || a === 'c' ? .16 : .2, stop: !busy && ((a === 'h' || a === 'c') ? s.ph !== ph || s.e === 2 && e !== 2 : s.ph === ICE) }; }, release = id => { if (hold && (id === undefined || hold.id === id)) hold = null; };
for (const [id, a] of [['left', 'l'], ['right', 'r'], ['cool', 'c'], ['heat', 'h']]) { const el = $(id); el.onpointerdown = e => { if (e.button) return; try { el.setPointerCapture(e.pointerId); } catch {} press(a, e.pointerId); }; el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => release(e.pointerId); el.oncontextmenu = e => e.preventDefault(); el.onclick = e => { if (!e.detail && !e.pointerType) { audio(); act(a); } }; }
let swipe = null; view.onpointerdown = e => { audio(); swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }; }; view.onpointerup = e => { if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null; if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) act(dx < 0 ? 'l' : 'r'); }; view.oncontextmenu = e => e.preventDefault();
const KEYS = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'h', ArrowDown: 'c', a: 'l', d: 'r', w: 'h', s: 'c' };
addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (KEYS[k]) { e.preventDefault(); if (!e.repeat) press(KEYS[k], k); } else if (k === 'z') { audio(); undo(); } else if (k === 'r') restart(); else if (k === 'n' && s.over === 'won') $('next').click(); });
addEventListener('keyup', e => release(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => release());
$('undo').onclick = () => { audio(); undo(); }; $('retry').onclick = $('again').onclick = () => { audio(); restart(); }; $('hint').onclick = () => { audio(); hint(); }; $('next').onclick = () => { audio(); n === LEVELS.length - 1 ? $('levelsB').click() : open(n + 1); };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); audio(); if (out) out.gain.value = save.sound ? .5 : 0; soundLabel(); }; soundLabel();
$('levelsB').onclick = () => { release(); $('list').innerHTML = CHAPTERS.map((t, ch) => `<h3>${t}</h3><div>${LEVELS.map((l, i) => l.ch === ch ? `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}${save.done[i] > 1 ? ' star' : ''}" ${i === n ? 'aria-current="true"' : ''} aria-label="Puzzle ${i + 1}, ${l.t}${['', ', done', ', done with a star'][save.done[i] || 0]}">${i + 1}</button>` : '').join('')}</div>`).join(''); $('levels').showModal(); };
$('list').onclick = e => { const b = e.target.closest('[data-n]'); if (b) { $('levels').close(); open(+b.dataset.n); } };
const THINGS = [['Grate', 'Holds ice back.', c => art.grate(c)], ['Pool', 'Ice floats across, because ice takes up more room than the water it came from. Water mixes in and is gone.', c => art.pool(c, 0, 1, true)], ['Block of ice', 'Melts if you have a lump of heat to spare. Steam has eight.', c => art.block(c)], ['Frozen tulip', 'Stand on it and press Cool. Your heat goes into the tulip. Wake them all before you go home.', c => art.tulip(c, false)], ['Cracked wall', 'Go in as water and freeze. Ice needs 9% more room, so the wall bursts.', c => art.cracked(c)], ['Lid', 'Boil right under it. Steam needs 1,670 times more room, so the lid flies off.', c => art.lid(c)], ['Cloth', 'Its holes let steam through, but not drops.', c => art.cloth(c, 0)]];
$('things').innerHTML = THINGS.map(([a, b]) => `<li><canvas></canvas><b>${a}</b><span>${b}</span></li>`).join('');
$('helpB').onclick = () => { release(); $('help').showModal(); const go = (el, f) => { el.width = el.height = 174; const q = el.getContext('2d'); q.scale(1.5, 1.5); q.translate(8, 8); q.lineCap = q.lineJoin = 'round'; f(q); }; document.querySelectorAll('#three canvas').forEach(el => go(el, q => art.pip(q, +el.dataset.ph, [0, 1, 9][el.dataset.ph], 0))); document.querySelectorAll('#things canvas').forEach((el, i) => go(el, THINGS[i][2])); };
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
new ResizeObserver(() => { const r = $('stage').getBoundingClientRect(); if (Math.abs(r.width - W) > .5 || Math.abs(r.height - H) > .5) { measure(); draw(); } }).observe($('stage'));
document.addEventListener('visibilitychange', () => { then = 0; release(); if (document.hidden) ac?.suspend(); else ac?.resume(); });

open(save.at); requestAnimationFrame(t => { then = t; frame(t); });
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { open, act, undo, LEVELS, get s() { return s; }, get busy() { return !!(now || queue.length); }, skip(sec = 9) { advance(sec); } };
