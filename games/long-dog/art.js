import { W, FLOOR, DOG, BW, BH, R } from './engine.js';
const TAU = Math.PI * 2;
export const THEMES = [
  { back: '#0e6a5a', print: '#157868', wall: '#ffb3c4', stripe: '#ffa3b8', post: '#fff0e4', edge: '#e7a08f', tiles: ['#fff0e4', '#e8452f'] },
  { back: '#1d4fa6', print: '#275bb5', wall: '#ffb938', stripe: '#ffac1c', post: '#e9f4ff', edge: '#8fb4e0', tiles: ['#e9f4ff', '#17386f'] },
  { back: '#8ccbe8', print: '#9ed5ee', wall: '#e8452f', stripe: '#dc3a25', post: '#fff6d8', edge: '#e2b24e', tiles: ['#fff6d8', '#2b7a5f'] },
  { back: '#17204f', print: '#202b62', wall: '#33408c', stripe: '#2d397f', post: '#ffcf56', edge: '#c98a1e', tiles: ['#8a93cf', '#262f6b'] },
];
const ICING = { p: '#ff86ad', w: '#fffaf0', y: '#ffd23f', m: '#8fe3c3', b: '#5aa9f5', r: '#ee3b3b', o: '#ff9130', g: '#46b04a', c: '#6b3a22', k: '#33222c' };
const SHADE = { p: '#e55f8b', w: '#e3d3bd', y: '#eaaa17', m: '#5cc09b', b: '#3482d2', r: '#bf2020', o: '#dd6b12', g: '#2c8432', c: '#4a2513', k: '#1b0f17' };
export const crumb = k => k === 'G' ? '#b8692c' : k === '!' ? '#e8f4ff' : k === '?' ? '#ffcf33' : ICING[k] || '#cfd6dc';

const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const line = (c, pts, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
function bone(c, x, y, s, f) { c.fillStyle = f; c.beginPath(); for (const [a, b] of [[-9, -3.4], [-9, 3.4], [9, -3.4], [9, 3.4]]) { c.moveTo(x + (a + 4.6) * s, y + b * s); c.arc(x + a * s, y + b * s, 4.6 * s, 0, TAU); } c.rect(x - 9 * s, y - 3.6 * s, 18 * s, 7.2 * s); c.fill(); }

/* ---------- Biscuits, drawn once per size ---------- */
let sprites = {}, res = 0;
function sprite(key, w, h, draw) {
  if (!sprites[key]) { const k = document.createElement('canvas'); k.width = Math.ceil(w * res); k.height = Math.ceil(h * res); const c = k.getContext('2d'); c.scale(res, res); draw(c); sprites[key] = k; }
  return sprites[key];
}
export function setRes(r) { if (r !== res) { res = r; sprites = {}; } }
export function biscuit(c, q, x, y, seed) {
  const v = seed % 3, key = q.k + v + (q.hp < 2 && q.k === 'G' ? 'x' : '');
  c.drawImage(sprite(key, BW, BH, d => face(d, q.k, v, q.hp)), x, y, BW, BH);
}
function face(c, k, v, hp) {
  const w = BW - 2, h = BH - 2; c.translate(1, 1);
  if (k === '#') {
    box(c, 0, 0, w, h, 2.5); c.fillStyle = '#6d7985'; c.fill(); box(c, 0, 0, w, h - 2, 2.5); c.fillStyle = '#c5ced6'; c.fill(); box(c, 3, 3, w - 6, h - 7.5, 1.5); c.fillStyle = '#98a4af'; c.fill();
    line(c, [[6, 5], [13, 5]], 1.4, '#e6ecf0'); return;
  }
  if (k === '!') {
    box(c, 1, 0, w - 2, h, 3); c.fillStyle = '#8e9aa8'; c.fill(); box(c, 3.5, 0, w - 7, h, 1); c.fillStyle = '#e8242f'; c.fill();
    c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 3.4 : 6.6; c.lineTo(w / 2 + Math.cos(a) * r * 1.25, h / 2 + Math.sin(a) * r); } c.fill(); dot(c, w / 2, h / 2, 2, '#e8242f'); return;
  }
  if (k === '?') {
    box(c, 0, 0, w, h, 2.5); c.fillStyle = '#d99a00'; c.fill(); box(c, 0, 0, w, h - 2, 2.5); c.fillStyle = '#ffcf33'; c.fill();
    c.fillStyle = '#e8242f'; c.fillRect(w / 2 - 2, 0, 4, h - 1); c.fillRect(0, h / 2 - 2.6, w, 3.4);
    c.beginPath(); c.ellipse(w / 2 - 4, h / 2 - 1, 4.4, 2.7, .5, 0, TAU); c.ellipse(w / 2 + 4, h / 2 - 1, 4.4, 2.7, -.5, 0, TAU); c.fill(); dot(c, w / 2, h / 2 - .8, 1.9, '#a50f1c'); return;
  }
  // a petit beurre with a wavy edge
  const g = k === 'G', base = g ? '#8f4a1b' : k === 'c' || k === 'k' ? '#3b1d10' : '#c07a30';
  c.fillStyle = base; c.beginPath(); c.roundRect(1, 1, w - 2, h - 2, 2); c.fill();
  for (let i = 0; i < 7; i++) { dot(c, 2.6 + i * (w - 5.2) / 6, 1.8, 1.8, base); dot(c, 2.6 + i * (w - 5.2) / 6, h - 1.8, 1.8, base); }
  for (let i = 0; i < 4; i++) { dot(c, 1.8, 2.6 + i * (h - 5.2) / 3, 1.8, base); dot(c, w - 1.8, 2.6 + i * (h - 5.2) / 3, 1.8, base); }
  if (g) {
    box(c, 2, 1.6, w - 4, h - 4.4, 2); c.fillStyle = '#bd6f30'; c.fill(); c.setLineDash([2.6, 2]); box(c, 4, 3.6, w - 8, h - 8.2, 1.5); c.strokeStyle = '#ffe9cf'; c.lineWidth = 1.2; c.stroke(); c.setLineDash([]);
    if (hp < 2) { line(c, [[8 + v * 3, 0], [11 + v * 2, 5], [8 + v * 3, 8.5], [13 + v * 2, h]], 1.8, '#4e240a'); line(c, [[11 + v * 2, 5], [19, 3.5]], 1.3, '#4e240a'); }
    return;
  }
  box(c, 2.2, 1.8, w - 4.4, h - 4, 3.4); c.fillStyle = SHADE[k]; c.fill(); box(c, 2.2, 1.6, w - 4.4, h - 5.4, 3.4); c.fillStyle = ICING[k]; c.fill();
  line(c, [[5.4, 4.3], [9 + v * 2, 4.3]], 1.5, k === 'c' || k === 'k' ? '#ffffff3a' : '#ffffffb0');
  if (v === 1) for (const [x, y] of [[9, 8.4], [15, 6.4], [20.4, 8.6]]) dot(c, x, y, 1, SHADE[k]);
  if (v === 2) line(c, [[7, 9], [10.3, 7], [13.6, 9], [16.9, 7], [20.2, 9]], 1.1, SHADE[k]);
}

/* ---------- Long Dog. x is his middle, y the top of his back. He looks towards f (1 right, -1 left) ---------- */
export function dog(c, x, y, w, f, o = {}) {
  const { run = 0, wag = 0, dips = [], mood = 'happy', honey = false, look = [0, -1], blink = false, hot = false } = o, BROWN = '#a8481a', DARK = '#6e2a0c', TAN = '#e8994e';
  const T = 18, L = w - 15; // body from 0 to L, head beyond
  c.save(); c.translate(x, y); c.scale(f, 1); c.translate(-w / 2, 0);
  const dip = u => dips.reduce((a, d) => { const e = (d.x * f + w / 2 - u) / 15; return a + d.a * Math.exp(-e * e); }, 0);
  // legs behind, then in front
  const leg = (u, ph, col) => { const a = Math.sin(run + ph) * (o.fast || 0) * .75, lx = u + Math.sin(a) * 9, ly = T - 1 + Math.cos(a) * 11; line(c, [[u, T - 4], [lx, ly]], 6, col); line(c, [[lx, ly + .4], [lx + 3.4, ly + .6]], 4.6, col === DARK ? '#a85d24' : TAN); };
  leg(9, Math.PI, DARK); leg(L - 6, 0, DARK);
  // tail
  c.strokeStyle = BROWN; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(5, 6); c.quadraticCurveTo(-3, 3 + wag * 2, -6 + wag * 3, -9); c.stroke();
  // body
  c.fillStyle = BROWN; c.beginPath(); c.moveTo(0, 9);
  c.quadraticCurveTo(0, dip(4), 8, dip(8)); for (let u = 10; u <= L - 2; u += 4) c.lineTo(u, dip(u)); c.lineTo(L + 3, 0);
  c.quadraticCurveTo(L + 7, T + 1, L - 6, T + 1); c.lineTo(8, T); c.quadraticCurveTo(0, T, 0, 9); c.fill();
  c.fillStyle = TAN; c.beginPath(); c.moveTo(12, T); c.quadraticCurveTo(w / 2 - 6, T - 6, L - 3, T + .6); c.closePath(); c.fill();
  if (honey) { c.fillStyle = '#ffb412'; c.beginPath(); c.moveTo(4, dip(4) + 2); for (let u = 6; u <= L - 4; u += 4) c.lineTo(u, dip(u) - 1.6); for (let u = L - 4, i = 0; u > 4; u -= 9, i++) c.quadraticCurveTo(u - 4.5, 8 + (i % 2) * 5, Math.max(4, u - 9), 4); c.fill(); }
  leg(14, 0, BROWN); leg(L - 12, Math.PI, BROWN);
  // head
  c.translate(L + 1, 4 + dip(L) * .6);
  line(c, [[-3, -1], [0, 10]], 4.4, '#ffcf33'); // collar
  c.fillStyle = BROWN; c.beginPath(); c.ellipse(4, -1, 9, 8.4, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(6, -6); c.quadraticCurveTo(17, -4, 21, 0); c.quadraticCurveTo(23, 5, 17, 6.4); c.lineTo(4, 7); c.fill();
  c.fillStyle = TAN; c.beginPath(); c.moveTo(20.6, 2.4); c.quadraticCurveTo(12, 1.2, 8, 5); c.quadraticCurveTo(12, 8, 17, 6.4); c.quadraticCurveTo(21, 5.6, 20.6, 2.4); c.fill();
  dot(c, 20.4, -.8, 2.9, hot ? '#e8242f' : '#23120c');
  if (mood === 'bark') { c.fillStyle = '#7d1420'; c.beginPath(); c.moveTo(19, 4); c.lineTo(9, 5); c.lineTo(17, 12); c.closePath(); c.fill(); line(c, [[9, 6], [16, 12]], 3, TAN); }
  else if (mood === 'happy') { c.fillStyle = '#ff7f96'; c.beginPath(); c.ellipse(13, 8.4, 2.6, 4, .1, 0, TAU); c.fill(); }
  if (blink || mood === 'sad') line(c, [[5.6, -3.4], [10, mood === 'sad' ? -2 : -3.4]], 1.6, '#23120c');
  else { dot(c, 7.8, -4, 3.3, '#fff'); dot(c, 7.8 + look[0] * f * 1.4, -4 + look[1] * 1.4, 1.9, '#23120c'); }
  // ear
  const flap = (o.ear || 0); c.save(); c.translate(-1, -6); c.rotate(.18 + flap); c.fillStyle = DARK; c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(-9, 11, -4, 16); c.quadraticCurveTo(3, 18, 4.4, 9); c.quadraticCurveTo(5, 1, 1, -1); c.fill(); c.restore();
  c.restore();
}

export function ball(c, x, y, spin, hot, k = 1) {
  if (hot) { dot(c, x, y, R * 1.5 * k, '#ff7a1a66'); }
  dot(c, x, y, R * k, '#a3bd0d'); dot(c, x - .4, y - .6, R * .9 * k, hot ? '#ff5a1f' : '#dcf53a');
  c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = '#fff'; c.lineWidth = 1.4 * k; c.beginPath(); c.arc(-R * 1.25 * k, 0, R * .95 * k, -.85, .85); c.stroke(); c.beginPath(); c.arc(R * 1.25 * k, 0, R * .95 * k, Math.PI - .85, Math.PI + .85); c.stroke(); c.restore();
}

export function treat(c, k, x, y, a = 0) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(a) * .16);
  dot(c, 0, 1.4, 14.5, '#00000030'); dot(c, 0, 0, 14.5, k === 'lettuce' ? '#ffd9d9' : '#fff');
  if (k === 'sausage') { c.lineCap = 'round'; c.strokeStyle = '#c2371f'; c.lineWidth = 7; c.beginPath(); c.arc(0, -8, 11, .6, Math.PI - .6); c.stroke(); c.strokeStyle = '#f08a5d'; c.lineWidth = 1.7; c.beginPath(); c.arc(0, -9.5, 11, .9, Math.PI - 1.1); c.stroke(); }
  if (k === 'balls') { for (const [u, v] of [[-5.4, 4], [5.4, 4], [0, -5.4]]) ball(c, u, v, .5, false, .78); }
  if (k === 'bark') { c.fillStyle = '#7d1420'; c.beginPath(); c.moveTo(-9, -1); c.lineTo(0, -7); c.lineTo(0, 7); c.fill(); for (const r of [4, 8]) { c.strokeStyle = '#e8452f'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r + 1, -.8, .8); c.stroke(); } }
  if (k === 'cushion') { c.fillStyle = '#7a4fd0'; c.beginPath(); c.moveTo(-10, -5); c.quadraticCurveTo(0, -9, 10, -5); c.quadraticCurveTo(7, 0, 10, 6); c.quadraticCurveTo(0, 9, -10, 6); c.quadraticCurveTo(-7, 0, -10, -5); c.fill(); dot(c, 0, 0, 1.8, '#ffcf33'); }
  if (k === 'honey') { box(c, -7, -5, 14, 14, 4); c.fillStyle = '#ffb412'; c.fill(); box(c, -7.5, -9, 15, 5, 1.6); c.fillStyle = '#e8452f'; c.fill(); c.fillStyle = '#fff6d8'; c.fillRect(-7, -.5, 14, 5.5); }
  if (k === 'chilli') { c.fillStyle = '#e8242f'; c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(3, -9, 5, -1); c.quadraticCurveTo(6, 6, 9, 8); c.quadraticCurveTo(-5, 10, -6, -6); c.fill(); line(c, [[-3, -6], [-5, -10]], 2.6, '#2c8432'); }
  if (k === 'nap') { c.strokeStyle = '#1d4fa6'; for (const [u, v, s] of [[-6, 0, 6.6], [2.5, -6.5, 5]]) line(c, [[u, v], [u + s, v], [u, v + s], [u + s, v + s]], 2.4, '#1d4fa6'); }
  if (k === 'lettuce') { for (const [u, v, r] of [[-5, 2, 5], [5, 2, 5], [0, -4, 6], [-6, -3, 4], [6, -3, 4]]) dot(c, u, v, r, '#4fae3c'); line(c, [[0, 9], [0, -5]], 2.4, '#d6f0a8'); line(c, [[-5, 0], [0, 4], [5, 0]], 1.6, '#d6f0a8'); }
  if (k === 'bone') bone(c, 0, 0, .78, '#e2a65a');
  c.restore();
}

export function cat(c, q, t, blink) {
  c.save(); c.translate(q.x, q.y); c.scale(q.d, 1); const a = q.cross > 0 ? Math.sin(t * 40) * 1.2 : 0; c.translate(a, 0); const G = '#5d6275', D = '#40445a';
  const s = Math.sin(t * 7);
  c.strokeStyle = G; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-20, -12); c.bezierCurveTo(-31, -14, -25, -28, -31, -30 + Math.sin(t * 3) * 3); c.stroke();
  for (const [u, p] of [[-15, 1], [-9, -1], [8, 1], [14, -1]]) line(c, [[u, -9], [u + s * p * 3, -2.4]], 5, p > 0 ? G : D);
  box(c, -22, -20, 40, 14, 7); c.fillStyle = G; c.fill(); for (const u of [-12, -5, 2]) line(c, [[u, -19], [u, -14]], 2.4, D);
  c.fillStyle = G; c.beginPath(); c.moveTo(11, -21); c.lineTo(12, -31); c.lineTo(18, -26); c.lineTo(23, -26); c.lineTo(28, -31); c.lineTo(29, -21); c.fill(); c.beginPath(); c.ellipse(20, -18.5, 10, 8.6, 0, 0, TAU); c.fill();
  if (q.cross > 0) { line(c, [[13, -23], [18, -20.5]], 1.9, '#ffe14a'); line(c, [[27, -23], [22, -20.5]], 1.9, '#ffe14a'); c.fillStyle = '#7d1420'; c.beginPath(); c.ellipse(20.5, -13.8, 3.4, 2.6, 0, 0, TAU); c.fill(); }
  else { for (const u of [16, 24]) { if (blink) line(c, [[u - 2, -20], [u + 2, -20]], 1.4, D); else { dot(c, u, -20, 2.6, '#ffe14a'); c.fillStyle = '#16121c'; c.fillRect(u - .7, -22, 1.5, 4); } } dot(c, 20.4, -16.4, 1.5, '#ff9bb0'); }
  c.restore();
}

export function bark(c, x, y, k) { c.save(); c.translate(x, y); for (let i = 0; i < 3; i++) { c.strokeStyle = ['#fff', '#ffcf33', '#ff7a1a'][i]; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, 8 + i * 6, 11 - i * 2.4, -Math.PI / 2 - .9, -Math.PI / 2 + .9); c.stroke(); } c.restore(); }
export function cushion(c, t) {
  const y = FLOOR - 9; for (let i = 0; i < 4; i++) { const x = 2 + i * 89; c.fillStyle = i % 2 ? '#7a4fd0' : '#ff86ad'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 44, y - 6, x + 88, y); c.quadraticCurveTo(x + 84, y + 6, x + 88, y + 12); c.quadraticCurveTo(x + 44, y + 15, x, y + 12); c.quadraticCurveTo(x + 4, y + 6, x, y); c.fill(); dot(c, x + 44, y + 4, 2.4, '#ffcf33'); }
}

/* ---------- The room: wallpaper, dresser, floor. Drawn once per level and size ---------- */
export function room(c, th, vw, vh, ox, oy, shelf) { // vw, vh: the visible size in units; ox, oy: where the field starts
  c.fillStyle = th.wall; c.fillRect(0, 0, vw, vh); c.fillStyle = th.stripe; for (let x = ox % 44 - 44; x < vw; x += 44) c.fillRect(x, 0, 22, vh);
  const side = ox - 14;
  if (side > 120) for (const s of [0, 1]) { // family portraits
    const cx = s ? vw - side / 2 : side / 2, fw = Math.min(side - 44, 230), fh = 120;
    for (const [i, y] of [[0, oy + 60], [1, oy + 270]]) {
      c.fillStyle = '#00000022'; c.fillRect(cx - fw / 2 + 5, y + 7, fw, fh); c.fillStyle = th.post; c.fillRect(cx - fw / 2, y, fw, fh); c.fillStyle = th.edge; c.fillRect(cx - fw / 2 + 8, y + 8, fw - 16, fh - 16); c.fillStyle = th.back; c.fillRect(cx - fw / 2 + 11, y + 11, fw - 22, fh - 22);
      c.save(); c.beginPath(); c.rect(cx - fw / 2 + 11, y + 11, fw - 22, fh - 22); c.clip();
      const n = s * 2 + i;
      if (n === 0) { dog(c, cx, y + 62, Math.min(150, fw - 60), 1, { look: [.5, 0] }); }
      if (n === 1) bone(c, cx, y + fh / 2, Math.min(4, fw / 46), '#fff0e4');
      if (n === 2) { c.translate(cx - 6, y + 98); c.scale(2.3, 2.3); cat(c, { x: 0, y: 0, d: 1, cross: 0 }, 0); }
      if (n === 3) dog(c, cx + fw / 2 - 40, y + 62, 420, 1, { look: [.5, 0] });
      c.restore();
    }
  }
  // floor
  const fy = oy + FLOOR, ts = 30; for (let r = 0, y = fy; y < vh; y += ts * .72, r++) for (let x = (ox % ts) - ts * 2, i = 0; x < vw; x += ts, i++) { c.fillStyle = th.tiles[(i + r) % 2]; c.fillRect(x, y, ts + .5, ts * .72 + .5); }
  c.fillStyle = th.edge; c.fillRect(0, fy - 5, vw, 5);
  // dresser
  c.fillStyle = th.edge; c.fillRect(ox - 11, 0, W + 22, fy + 4); c.fillStyle = th.post; c.fillRect(ox - 8, 0, W + 16, fy + 1); c.fillStyle = th.back; c.fillRect(ox, oy, W, FLOOR);
  c.save(); c.beginPath(); c.rect(ox, oy, W, FLOOR); c.clip();
  for (let r = 0; r < 12; r++) for (let i = 0; i < 6; i++) { c.save(); c.translate(ox + i * 72 + (r % 2 ? 36 : 0), oy + 22 + r * 46); c.rotate(-.45); bone(c, 0, 0, .95, th.print); c.restore(); }
  c.fillStyle = '#0000001c'; c.fillRect(ox, oy, W, 7); c.fillRect(ox, oy, 4, FLOOR); c.fillRect(ox, oy + DOG + 20, W, 12);
  if (shelf) { c.fillStyle = th.post; c.fillRect(ox, oy + shelf, W, 3); c.fillStyle = th.edge; c.fillRect(ox, oy + shelf + 3, W, 1.6); }
  c.restore();
}
