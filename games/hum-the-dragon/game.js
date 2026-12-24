'use strict';
{
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
Sound.load({ koto: [50, 57, 64, 71, 78], drum: [43, 50] });

/* ---------- Flights. A tune is written as note names with their length in beats. ---------- */
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const read = text => { let at = 0; return text.trim().split(/\s+/).map(w => { const [, l, s, o, d] = w.match(/^([A-GR])(#?)(\d?):([\d.]+)$/), n = { at, len: +d, midi: l === 'R' ? null : NOTE[l] + (s ? 1 : 0) + 12 * (+(o || 4) + 1) }; at += n.len; return n; }).filter(n => n.midi !== null); };
const waves = () => Array.from({ length: 44 }, (_, i) => ({ at: i * .75, len: .5, midi: 64 + 5 * Math.sin(i / 44 * TAU * 3) * Math.min(1, i / 8), slide: true }));
const FLIGHTS = [
  { id: 'waves', title: 'First Wind', sub: 'Slide up and down', bpm: 60, notes: waves() },
  { id: 'mary', title: 'Little Lamb', sub: 'Four notes', bpm: 72, notes: read('E:1 D:1 C:1 D:1 E:1 E:1 E:2 D:1 D:1 D:2 E:1 G:1 G:2 E:1 D:1 C:1 D:1 E:1 E:1 E:1 E:1 D:1 D:1 E:1 D:1 C:4') },
  { id: 'jingle', title: 'Jingle Bells', sub: 'Five notes', bpm: 84, notes: read('E:1 E:1 E:2 E:1 E:1 E:2 E:1 G:1 C:1.5 D:.5 E:4 F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:1 E:1 D:1 D:1 E:1 D:2 G:2 E:1 E:1 E:2 E:1 E:1 E:2 E:1 G:1 C:1.5 D:.5 E:4 F:1 F:1 F:1.5 F:.5 F:1 E:1 E:1 E:1 G:1 G:1 F:1 D:1 C:4') },
  { id: 'twinkle', title: 'Twinkle, Twinkle', sub: 'One big jump', bpm: 76, notes: read('C:1 C:1 G:1 G:1 A:1 A:1 G:2 F:1 F:1 E:1 E:1 D:1 D:1 C:2 G:1 G:1 F:1 F:1 E:1 E:1 D:2 G:1 G:1 F:1 F:1 E:1 E:1 D:2 C:1 C:1 G:1 G:1 A:1 A:1 G:2 F:1 F:1 E:1 E:1 D:1 D:1 C:3') },
  { id: 'jasmine', title: 'Jasmine Flower', sub: 'A whole octave', bpm: 70, notes: read('E:1 E:.5 G:.5 A:.5 C5:.5 C5:.5 A:.5 G:1 G:.5 A:.5 G:2 E:1 E:.5 G:.5 A:.5 C5:.5 C5:.5 A:.5 G:1 G:.5 A:.5 G:2 G:1 G:1 G:1 E:.5 G:.5 A:1 A:1 G:2 E:1 D:.5 E:.5 G:1 E:.5 D:.5 C:1 C:.5 D:.5 C:3') },
  { id: 'wild', title: 'Wild Flight', sub: 'Never ends', bpm: 74, notes: [] },
];

let saved = { way: 'voice', best: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('hum-the-dragon')) }; } catch {}
const save = () => { try { localStorage.setItem('hum-the-dragon', JSON.stringify(saved)); } catch {} };
let micGone = '';

/* ---------- Stage ---------- */
const view = $('view'), g = view.getContext('2d'), back = document.createElement('canvas');
let W = 1, H = 1, dpr = 1, S = 1, headX = 0, speed = 0, far = [], clouds = [];
function layout() {
  W = view.clientWidth || 1; H = view.clientHeight || 1; dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [view, back]) { c.width = W * dpr; c.height = H * dpr; }
  S = clamp(Math.min(W / 430, H / 640), .62, 1.25); headX = Math.min(W * .4, 420); speed = clamp(W * .24, 105, 210);
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  far = [0, 1, 2].map(k => Array.from({ length: 9 }, () => .4 + rnd() * .6));
  clouds = Array.from({ length: 7 }, (_, i) => ({ x: i / 7 + rnd() * .08, y: .16 + rnd() * .62, s: .6 + rnd() * .8, v: .16 + rnd() * .2 }));
  const c = back.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#ffc531'); sky.addColorStop(.6, '#ffd763'); sky.addColorStop(1, '#ff9f57'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const r = Math.min(W * .3, H * .24), x = W * .7, y = H * .4; c.fillStyle = '#fff1bd'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = '#ffe493'; c.beginPath(); c.arc(x, y, r, .3, 2.4); c.arc(x - r * .1, y - r * .14, r * .98, 2.35, .32, true); c.fill();
}
const yOf = off => H * (.5 - clamp(off, -13, 13) / 13 * .33); // off: semitones above the middle of the tune
function range(c, k, shift) { // one row of peaks, moving slower the farther away
  const step = [190, 240, 320][k] * S, base = H * [.86, .93, 1.0][k], tall = H * [.24, .2, .15][k], col = [['#ff8a4c', '#ffa262'], ['#ee5f3a', '#f97b48'], ['#c5362f', '#da4a35']][k], first = Math.floor(shift / step) - 1;
  for (let i = first; i * step - shift < W + step; i++) {
    const h = tall * far[k][((i % 9) + 9) % 9], x = i * step - shift, w = step * .95;
    c.fillStyle = col[0]; c.beginPath(); c.moveTo(x - w, base); c.bezierCurveTo(x - w * .5, base - h * .2, x - w * .3, base - h, x, base - h); c.bezierCurveTo(x + w * .3, base - h, x + w * .5, base - h * .2, x + w, base); c.fill();
    c.fillStyle = col[1]; c.beginPath(); c.moveTo(x, base - h); c.bezierCurveTo(x + w * .3, base - h, x + w * .5, base - h * .2, x + w, base); c.bezierCurveTo(x + w * .3, base - h * .15, x + w * .22, base - h * .6, x, base - h); c.fill();
  }
  c.fillStyle = col[0]; c.fillRect(0, base - 1, W, H - base + 1);
}
function cloud(c, x, y, s) { // curled paper-cut cloud
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#fff6de';
  c.beginPath(); c.roundRect(-74, 0, 148, 24, 12); c.fill(); c.beginPath(); c.arc(-26, -6, 28, 0, TAU); c.arc(18, -14, 36, 0, TAU); c.arc(52, 4, 20, 0, TAU); c.fill();
  c.strokeStyle = '#f4b65c'; c.lineWidth = 5; c.lineCap = 'round'; for (const [a, b, r] of [[-26, -4, 15], [18, -12, 21]]) { c.beginPath(); for (let t = 0; t < 8.6; t += .3) { const q = r * (1 - t / 11); c.lineTo(a + Math.cos(t + 2.6) * q, b + Math.sin(t + 2.6) * q); } c.stroke(); }
  c.restore();
}
/* Lanterns are drawn once each, then stamped. */
const lamps = [0, 1].map(lit => {
  const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'); x.translate(90, 84); x.scale(1.5, 1.5);
  if (lit) { const h = x.createRadialGradient(0, 0, 8, 0, 0, 56); h.addColorStop(0, '#fffbe0'); h.addColorStop(.5, '#fff3b0b0'); h.addColorStop(1, '#fff3b000'); x.fillStyle = h; x.fillRect(-60, -56, 120, 120); }
  x.strokeStyle = '#8d1226'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, -34); x.lineTo(0, -22); x.stroke();
  x.strokeStyle = '#ffd34d'; x.lineWidth = 3; for (const d of [-5, 0, 5]) { x.beginPath(); x.moveTo(d * .6, 22); x.lineTo(d, 40); x.stroke(); }
  x.fillStyle = lit ? '#ff7a2f' : '#d3203a'; x.beginPath(); x.ellipse(0, 0, 25, 20, 0, 0, TAU); x.fill();
  x.fillStyle = lit ? '#fff0a0' : '#ef4454'; x.beginPath(); x.ellipse(0, 0, 15, 20, 0, 0, TAU); x.fill();
  x.fillStyle = lit ? '#fffce8' : '#d3203a'; x.beginPath(); x.ellipse(0, 0, 6, 20, 0, 0, TAU); x.fill();
  x.fillStyle = '#ffd34d'; x.beginPath(); x.roundRect(-11, -24, 22, 7, 2); x.roundRect(-11, 17, 22, 7, 2); x.fill();
  return c;
});
function lantern(c, x, y, lit, s = 1) { const z = 120 * S * s; c.drawImage(lamps[lit ? 1 : 0], x - z / 2, y - z * .467, z, z); }

/* ---------- The dragon: every point of the body follows the path of the head ---------- */
const trail = []; // [time, y]
let wing = 0;
function bodyAt(t) { // height of the path at an earlier time
  let i = trail.length - 1; while (i > 0 && trail[i][0] > t) i--;
  const a = trail[i], b = trail[i + 1]; if (!a) return H / 2; if (!b) return a[1];
  return a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1);
}
function dragon(c, now, y, mouth, long) {
  const gap = 9 * S, pts = []; let n = long;
  const soft = s => (bodyAt(now - s / speed) + bodyAt(now - (s + 9) / speed) + bodyAt(now - (s + 18) / speed)) / 3; // rounds off sudden dives
  for (let s = 0, d = gap, ly = soft(0), i = 0; i <= n && s < headX + 90; s += 2) { // points sit evenly along the path, however steep it is
    const h = soft(s); d += Math.hypot(2, h - ly); ly = h;
    while (d >= gap && i <= n) { d -= gap; pts.push([headX - s, h + Math.sin(now * 4 - i * .3) * Math.min(9, i * .8) * S]); i++; }
  }
  n = pts.length - 1;
  const thick = i => 21 * S * (i < 5 ? .72 + i * .056 : 1 - .82 * ((i - 5) / Math.max(1, long - 5)) ** 1.6);
  const dir = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; return Math.atan2(a[1] - b[1], a[0] - b[0]); };
  c.lineCap = c.lineJoin = 'round';
  if (n === long) { const [x, yy] = pts[n], a = dir(n); c.save(); c.translate(x, yy); c.rotate(a); c.fillStyle = '#ff6a2b'; for (const [q, l] of [[-.5, 34], [0, 46], [.5, 34]]) { c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(-l * .5 * S, -14 * S + q * 30 * S, -l * S, q * 44 * S); c.quadraticCurveTo(-l * .4 * S, 12 * S + q * 20 * S, 4, 0); c.fill(); } c.restore(); }
  const leg = i => { if (i > n) return; const [x, yy] = pts[i], k = Math.sin(now * 5 + i) * 7 * S, t = thick(i); c.strokeStyle = '#0a6b5e'; c.lineWidth = 11 * S; c.beginPath(); c.moveTo(x, yy + t * .5); c.quadraticCurveTo(x + 10 * S, yy + t + 14 * S, x - 8 * S + k, yy + t + 20 * S); c.stroke(); c.strokeStyle = '#ffd34d'; c.lineWidth = 4 * S; for (const q of [-9, 0, 9]) { c.beginPath(); c.moveTo(x - 8 * S + k, yy + t + 21 * S); c.lineTo(x - 4 * S + k + q * S, yy + t + 31 * S); c.stroke(); } };
  leg(11); leg(Math.floor(long * .62));
  for (let i = n; i > 2; i -= 2) { const [x, yy] = pts[i], a = dir(i), t = thick(i); c.save(); c.translate(x, yy); c.rotate(a); c.fillStyle = i % 4 < 2 ? '#ff6a2b' : '#ff8d2e'; c.beginPath(); c.moveTo(9 * S, -t * .7); c.quadraticCurveTo(0, -t - 6 * S, -10 * S, -t - 13 * S); c.quadraticCurveTo(-7 * S, -t, -9 * S, -t * .6); c.fill(); c.restore(); }
  const tube = (color, k, dy) => { c.fillStyle = color; for (let i = n; i >= 0; i--) { const [x, yy] = pts[i], t = thick(i), a = dir(i); c.beginPath(); c.arc(x - Math.sin(a) * t * dy, yy + Math.cos(a) * t * dy, t * k, 0, TAU); c.fill(); } };
  tube('#08705f', 1, 0); tube('#fff1c4', .66, .4); tube('#12a184', .82, -.18);
  c.strokeStyle = '#08705f'; c.lineWidth = 2.4 * S;
  for (let i = n - 1; i > 3; i -= 2) { const [x, yy] = pts[i], t = thick(i), a = dir(i); if (t < 7 * S) continue; c.save(); c.translate(x, yy); c.rotate(a); for (const q of [-.52, .0]) { c.beginPath(); c.arc(0, t * q, t * .28, 1.7, 4.6); c.stroke(); } c.restore(); }
  // head
  c.save(); c.translate(pts[0][0], pts[0][1]); c.rotate(clamp(dir(2), -.7, .7)); c.scale(S * 1.12, S * 1.12);
  const flap = Math.sin(now * 7) * 5;
  c.fillStyle = '#ff6a2b'; for (const [a, l] of [[-2.55, 44], [-2.95, 52], [2.95, 50], [2.5, 38]]) { c.save(); c.rotate(a + flap * .012); c.beginPath(); c.moveTo(6, -11); c.quadraticCurveTo(l * .6, -11, l, flap * .6); c.quadraticCurveTo(l * .5, 8, 6, 11); c.fill(); c.restore(); }
  c.strokeStyle = '#fff1bd'; c.lineWidth = 6; c.beginPath(); c.moveTo(-6, -18); c.quadraticCurveTo(-14, -36, -32, -42); c.moveTo(-18, -34); c.lineTo(-18, -46); c.moveTo(8, -20); c.quadraticCurveTo(4, -36, -10, -48); c.stroke();
  const jaw = 5 + mouth * 13;
  c.save(); c.translate(2, 8); c.rotate(mouth * .42); c.fillStyle = '#08705f'; c.beginPath(); c.moveTo(-12, -4); c.lineTo(46, -4); c.quadraticCurveTo(52, 6, 40, 10); c.quadraticCurveTo(10, 18, -12, 8); c.fill(); c.fillStyle = '#e8274b'; c.beginPath(); c.ellipse(22, -2, 20, 4 + mouth * 3, 0, 0, TAU); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(-4, 11); c.quadraticCurveTo(-2, 26, -18, 32); c.quadraticCurveTo(-18, 20, -14, 8); c.fill(); c.restore();
  c.fillStyle = '#12a184'; c.beginPath(); c.moveTo(-22, 8); c.quadraticCurveTo(-28, -24, 4, -26); c.quadraticCurveTo(22, -25, 28, -12); c.quadraticCurveTo(40, -20, 54, -12); c.quadraticCurveTo(62, 2, 52, 8); c.quadraticCurveTo(20, 12, -22, 8); c.fill();
  c.fillStyle = '#3cc7a4'; c.beginPath(); c.ellipse(46, -8, 10, 6, .2, 0, TAU); c.fill(); c.fillStyle = '#08705f'; c.beginPath(); c.arc(50, -9, 2.6, 0, TAU); c.fill();
  c.fillStyle = '#fff'; for (const x of [44, 32, 20]) { c.beginPath(); c.moveTo(x - 5, 7); c.lineTo(x, 15); c.lineTo(x + 4, 7); c.fill(); }
  c.beginPath(); c.arc(8, -14, 11, 0, TAU); c.fill(); c.fillStyle = '#40101c'; c.beginPath(); c.arc(11, -13, 5.6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(13, -15.5, 2, 0, TAU); c.fill();
  c.strokeStyle = '#ff6a2b'; c.lineWidth = 6; c.beginPath(); c.moveTo(-4, -27); c.quadraticCurveTo(8, -33, 20, -25); c.stroke();
  c.strokeStyle = '#ffd34d'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(48, 2); c.bezierCurveTo(66, 10, 58, 30 + flap, 34, 34 + flap); c.moveTo(52, -8); c.bezierCurveTo(74, -20, 78, 2 + flap, 92, -12 + flap); c.stroke();
  c.restore();
}

/* ---------- A flight ---------- */
let state = 'menu', way = 'hand', trip = null, clock = 0, last = 0, y = 300, aim = 300, open = 0, sung = null, quiet = 0, sparks = [], held = 0, long = 44, hum = null;
const fly = id => FLIGHTS.find(f => f.id === id);
function build(f) {
  const sec = 60 / f.bpm, all = f.notes.map(n => n.midi), lo = Math.min(...all), hi = Math.max(...all);
  const t = { f, sec, lamps: [], caught: 0, passed: 0, missed: 0, run: 0, until: 0, wild: f.id === 'wild', mid: f.id === 'wild' ? 67 : (lo + hi) / 2 };
  f.notes.forEach(n => string(t, n));
  t.end = t.until + 1.4; return t;
}
function string(t, n) { // a long note is a string of lanterns
  const from = n.at * t.sec, len = n.len * t.sec, many = Math.max(1, Math.round(len * .82 / .4));
  for (let k = 0; k < many; k++) t.lamps.push({ t: from + k * .4, midi: n.midi, off: n.midi - t.mid, first: k === 0 });
  t.until = Math.max(t.until, from + len);
}
function grow(t) { // the endless flight writes its own tunes
  const scale = [60, 62, 64, 67, 69, 72, 74]; t.step ??= 3; t.beat ??= 0;
  while (t.until < clock + 12) {
    t.sec = 60 / Math.min(150, 74 + t.passed * .22); const start = t.until, len = [1, 1, 1, 2, .75][Math.floor(Math.random() * 5)];
    t.step = clamp(t.step + [-2, -1, -1, 1, 1, 2, 3, -3][Math.floor(Math.random() * 8)], 0, 6);
    string(t, { at: start / t.sec, len, midi: scale[t.step] }); if (++t.beat % 8 === 0) t.until += 1.1;
  }
  t.lamps = t.lamps.filter(l => l.t > clock - 4); t.end = Infinity;
}
async function begin(id) {
  const f = fly(id); say('Lighting the lanterns…'); await Sound.wake();
  way = 'hand'; hum = null;
  if (saved.way === 'voice') {
    try { if (!Voice.on) await Voice.start(Sound.ctx); way = 'voice'; }
    catch (e) { micGone = e.name === 'NotFoundError' ? 'No microphone found, so steer with a finger, the mouse or the arrow keys.' : 'The microphone is off here, so steer with a finger, the mouse or the arrow keys.'; saved.way = 'hand'; menu(); return; }
  }
  trip = build(f); trail.length = 0; sparks = []; y = aim = H / 2; sung = null; clock = 0; long = 34;
  if (way === 'voice') { state = 'tune'; hum = []; Voice.floor = .006; hint('Hum a note that feels easy'); }
  else takeoff();
  show(); tally();
}
function takeoff() {
  state = 'fly'; clock = -3.4; last = performance.now(); trail.length = 0;
  hint(way === 'voice' ? 'Hum higher to climb, lower to dive' : 'Slide up and down to steer');
  const first = trip.f.notes[0]?.midi; if (first && trip.f.id !== 'waves') [0, .7].forEach(d => pluck(first, .6, Sound.now + .3 + d)); // the note to start on
  setTimeout(() => { if (state === 'fly') hint(''); }, 4200);
}
let shiftBy = 0; // voice mode moves the tune to where the voice is comfortable
const pluck = (midi, level, at) => Sound.play('koto', midi + (way === 'voice' ? shiftBy : 0), { level: level * (way === 'voice' ? .55 : 1), at, len: 1.2 });
function listen(dt) {
  const v = Voice.read();
  if (state === 'tune') {
    if (v.midi !== null) { hum.push(v); if (hum.length > 1 && Math.abs(v.midi - hum[hum.length - 2].midi) > 2) hum = [v]; aim = H * .5; open = 1; held += dt; } else { held = 0; if (hum.length && Math.random() < .1) hum.shift(); }
    if (hum.length > 12 && held > .7) {
      const mid = hum.slice(4).map(h => h.midi).sort((a, b) => a - b)[Math.floor((hum.length - 4) / 2)], loud = hum.reduce((a, h) => a + h.loud, 0) / hum.length;
      const all = trip.f.notes.map(n => n.midi), low = all.length ? Math.min(...all) : 60, high = all.length ? Math.max(...all) : 74;
      shiftBy = mid - (low + (high - low) * .4); Voice.floor = loud * .16; held = 0; takeoff(); // an easy hum sits a little below the middle
    }
    return;
  }
  if (v.midi === null) { quiet += dt; open = Math.max(0, open - dt * 6); if (quiet > .45) aim += H * .05 * dt; return; } // silence: glide on, sinking slowly
  quiet = 0; open = Math.min(1, open + dt * 8);
  let off = v.midi - shiftBy - trip.mid; const next = trip.lamps.find(l => l.t > clock - .1);
  if (next) while (off - next.off > 8.5) off -= 12; if (next) while (off - next.off < -8.5) off += 12; // singing an octave away is fine
  sung = off; aim = yOf(off);
}
function step(dt) {
  if (way === 'voice') listen(dt);
  else { const k = (keys.up ? -1 : 0) + (keys.down ? 1 : 0); if (k) aim = clamp(aim + k * H * .75 * dt, H * .1, H * .9); open = Math.max(0, open - dt * 3); }
  const before = y; y += (aim - y) * (1 - Math.exp(-dt * (way === 'voice' ? 13 : 20)));
  if (state === 'tune') { clock += dt; trail.push([clock, y + Math.sin(clock * 2) * 14]); return; }
  clock += dt; trail.push([clock, y]); while (trail.length > 900) trail.shift();
  if (trip.wild) grow(trip);
  for (const l of trip.lamps) {
    if (l.done || l.t - clock > .12) continue;
    const reach = (way === 'voice' ? 1.75 : 1.6) * H * .33 / 13 + 13 * S, ly = yOf(l.off);
    if (l.t > clock - .13 && Math.abs(y - ly) < reach) {
      l.done = l.lit = true; l.up = 0; trip.caught++; trip.passed++; trip.run++; open = 1; long = Math.min(90, 34 + trip.caught * .6);
      if (l.first || trip.f.id === 'waves' || !trip.lastLit) pluck(l.midi, .75); trip.lastLit = true;
      if (trip.run && trip.run % 20 === 0) Sound.play('drum', 43, { level: .8 });
      if (!calm) for (let i = 0; i < 6; i++) sparks.push({ x: headX + 30 * S, y: ly, vx: (Math.random() - .5) * 190, vy: (Math.random() - .7) * 170, a: 1 }); tally();
    } else if (l.t < clock - .13) { l.done = true; trip.passed++; trip.missed++; trip.run = 0; trip.lastLit = false; tally(); if (trip.wild && trip.missed >= 12) return finish(); }
  }
  if (clock > trip.end) finish();
}
function tally() { $('count').textContent = trip.wild ? `${trip.caught} lanterns\n${12 - trip.missed} misses left` : `${trip.caught} of ${trip.lamps.length} lanterns`; }
const hint = t => { $('hint').textContent = t; }, say = t => { $('note').textContent = t; };
function show() {
  $('menu').hidden = state !== 'menu'; $('play').hidden = !['tune', 'fly'].includes(state); $('end').hidden = !['paused', 'end'].includes(state);
}
const star = on => `<svg viewBox="-26 -30 52 62" aria-hidden="true"><path d="M0-28V-20M-5 20-6 30M5 20 6 30M0 20V31" stroke="${on ? '#e79a10' : '#d9c9a4'}" stroke-width="3" fill="none"/><ellipse rx="23" ry="18" fill="${on ? '#d3203a' : '#e6d8b6'}"/><ellipse rx="13" ry="18" fill="${on ? '#ff7a2f' : '#efe4c8'}"/><ellipse rx="5" ry="18" fill="${on ? '#fff0a0' : '#e6d8b6'}"/><path d="M-10-21H10M-10 19H10" stroke="${on ? '#ffc21f' : '#d9c9a4'}" stroke-width="6"/></svg>`;
const grade = p => p >= .9 ? 3 : p >= .7 ? 2 : p >= .4 ? 1 : 0;
function finish() {
  state = 'end'; Voice.stop(); const t = trip, id = t.f.id, share = t.caught / t.lamps.length, stars = grade(share), old = saved.best[id] || 0, value = t.wild ? t.caught : Math.floor(share * 100);
  const record = value > old; if (record) { saved.best[id] = value; save(); }
  $('verdict').textContent = t.wild ? `${t.caught} lanterns!` : ['A bumpy flight', 'Off the ground!', 'High and bright!', 'King of the sky!'][stars];
  $('stars').innerHTML = t.wild ? '' : [1, 2, 3].map(i => star(i <= stars)).join(''); $('stars').setAttribute('aria-label', t.wild ? '' : `${stars} of 3 stars`);
  $('detail').textContent = (t.wild ? 'The wind got too strong.' : `You lit ${t.caught} of ${t.lamps.length} lanterns.`) + (record && old ? ' Your best yet.' : '');
  const next = FLIGHTS[FLIGHTS.indexOf(t.f) + 1];
  buttons([['Fly again', () => begin(id)], ...(next && stars > 1 ? [['Next flight', () => begin(next.id)]] : []), ['All flights', menu]]);
  if (stars > 1) [0, 4, 7, 12].forEach((d, i) => Sound.play('koto', 60 + d, { at: Sound.now + .15 + i * .13, level: .6 })); show();
}
function pause() { if (state !== 'fly' && state !== 'tune') return; if (state === 'tune') { menu(); return; } state = 'paused'; $('verdict').textContent = 'Paused'; $('stars').textContent = ''; $('detail').textContent = trip.f.title; buttons([['Fly on', () => { Sound.wake(); state = 'fly'; last = performance.now(); show(); }], ['All flights', menu]]); show(); }
function buttons(list) { const box = $('endButtons'); box.textContent = ''; for (const [label, act] of list) { const b = document.createElement('button'); b.textContent = label; b.onclick = act; box.append(b); } }
function menu() {
  state = 'menu'; trip = null; Voice.stop(); trail.length = 0; clock = 0; long = 44; way = 'hand'; hint('');
  say(micGone || (saved.way === 'voice' ? 'Hum high and the dragon climbs. Hum low and it dives. Catch the lanterns.' : 'Slide up and down with a finger or the mouse, or use the arrow keys.'));
  $('wayVoice').setAttribute('aria-pressed', saved.way === 'voice'); $('wayHand').setAttribute('aria-pressed', saved.way !== 'voice');
  $('songs').innerHTML = FLIGHTS.map(f => { const b = saved.best[f.id]; return `<button data-f="${f.id}">${f.title}<small>${b === undefined ? f.sub : f.id === 'wild' ? `Best: ${b} lanterns` : `Best: ${b}%`}</small></button>`; }).join('');
  show();
}
$('wayVoice').onclick = () => { saved.way = 'voice'; micGone = ''; save(); menu(); };
$('wayHand').onclick = () => { saved.way = 'hand'; micGone = ''; save(); menu(); };
$('songs').onclick = e => { const b = e.target.closest('button'); if (b) begin(b.dataset.f); };
$('pause').onclick = pause;

/* ---------- Steering by hand ---------- */
const keys = {};
let grab = null;
view.addEventListener('pointerdown', e => { if (way !== 'hand' || state !== 'fly') return; view.setPointerCapture(e.pointerId); grab = { y: e.clientY, aim }; if (e.pointerType === 'mouse') aim = e.clientY; });
view.addEventListener('pointermove', e => { if (way !== 'hand' || state !== 'fly') return; if (e.pointerType === 'mouse') aim = clamp(e.clientY, H * .1, H * .9); else if (grab) aim = clamp(grab.aim + (e.clientY - grab.y) * 1.25, H * .1, H * .9); });
for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, () => { grab = null; });
addEventListener('keydown', e => { if (e.key === 'ArrowUp') keys.up = true; else if (e.key === 'ArrowDown') keys.down = true; else if (e.key === 'Escape') pause(); else return; if (state === 'fly') e.preventDefault(); });
addEventListener('keyup', e => { if (e.key === 'ArrowUp') keys.up = false; if (e.key === 'ArrowDown') keys.down = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- Drawing ---------- */
function draw(now) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const roam = (calm && state === 'menu' ? 0 : now) * speed;
  clouds.forEach((c, i) => { if (i % 2) return; const w = W + 260; cloud(g, ((c.x * w - roam * c.v) % w + w) % w - 130, c.y * H, c.s * S * .8); });
  for (let k = 0; k < 3; k++) range(g, k, roam * [.12, .24, .45][k] + 5000 * k);
  clouds.forEach((c, i) => { if (!(i % 2)) return; const w = W + 260; cloud(g, ((c.x * w - roam * c.v * 2) % w + w) % w - 130, H * (.8 + c.y * .16), c.s * S * 1.15); });
  if (state === 'menu') {
    const mid = H * (W > 760 ? .42 : .37); trail.length = 0; for (let i = 0; i < 70; i++) { const t = now - 7 + i * .1; trail.push([t, mid + Math.sin(t * 1.5) * H * .055]); } trail.push([now, mid + Math.sin(now * 1.5) * H * .055]);
    for (let i = 0; i < 9; i++) { const t = Math.floor(now / .9 + i - 3) * .9, x = headX + (t - now) * speed, ly = mid + Math.sin(t * 1.5) * H * .055; if (t > now + .1) lantern(g, x, ly, false); }
    dragon(g, now, 0, .3 + .3 * Math.sin(now * 3), 44); return;
  }
  const t = trip, sy = l => yOf(l.off);
  g.strokeStyle = '#8d1226'; g.lineWidth = 2; let prev = null; // the string the lanterns hang from
  for (const l of t.lamps) { const x = headX + 30 * S + (l.t - clock) * speed; if (x > W + 80) break; if (x > -80) { if (prev && !l.first && !l.lit) { g.beginPath(); g.moveTo(prev, sy(l) - 26 * S); g.quadraticCurveTo((prev + x) / 2, sy(l) - 17 * S, x, sy(l) - 26 * S); g.stroke(); } } prev = l.lit ? null : x; }
  for (const l of t.lamps) {
    const x = headX + 30 * S + (l.t - clock) * speed; if (x > W + 80) break; if (l.lit) l.up += 1 / 60; if (x < -160 || l.up > 1.6) continue;
    if (!l.lit) { if (l.done) g.globalAlpha = .45; lantern(g, x, sy(l), false, .8); g.globalAlpha = 1; }
  }
  if (state === 'paused' || state === 'end') { if (!trail.length) trail.push([clock, y]); }
  for (const l of t.lamps) if (l.lit && l.up < 1.6) { g.globalAlpha = clamp(1.6 - l.up, 0, 1); lantern(g, headX + 30 * S + (l.t - clock) * speed * .8, sy(l) - l.up * l.up * 130 * S - l.up * 40, true, 1 - l.up * .25); g.globalAlpha = 1; }
  dragon(g, clock, y, open, Math.round(long));
  for (const s of sparks) { g.globalAlpha = s.a; g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(s.x, s.y, 4.5 * S * s.a, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
let idle = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; idle += dt;
  if (state === 'fly' || state === 'tune') step(dt);
  for (const s of sparks) { s.x += (s.vx - speed) * dt; s.y += s.vy * dt; s.vy += 260 * dt; s.a -= dt * 1.7; } sparks = sparks.filter(s => s.a > 0);
  draw(state === 'menu' ? (calm ? 3 : idle + 3) : clock);
}
if (self !== top) $('back').hidden = true;
const ro = new ResizeObserver(layout); ro.observe(view); layout(); menu(); requestAnimationFrame(frame);
}
