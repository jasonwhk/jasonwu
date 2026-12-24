/* Everything is drawn in units of one pompom, so a pompom has radius .5 around 0,0. */
import { random } from './engine.js';
const TAU = Math.PI * 2;
export const HUE = { y: '#ffc21a', w: '#fff6e6', t: '#19bccb', p: '#ff9ccb', l: '#93d63c', n: '#26309a', x: '#e8bd86', G: '#f6e3c4', B: '#ffc21a', S: '#ffc21a' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), RGB = Object.fromEntries(Object.entries(HUE).map(([k, v]) => [k, rgb(v)])), ORANGE = rgb('#f0660c'), ROSE = rgb('#e2307f'), WHITE = rgb('#ffffff'), GREEN = rgb('#1c7a35'), SUN = rgb('#ffc21a');
/* Each colour is also wound in its own pattern, so nobody has to tell them apart by colour alone. */
const WIND = {
  y: (x, y) => x * x + y * y < .3 ? ORANGE : RGB.y, w: () => RGB.w, t: (x, y) => Math.abs(y + x * .3) < .26 ? WHITE : RGB.t, p: (x, y) => x * y > 0 ? ROSE : RGB.p, x: () => RGB.x,
  l: (x, y) => [0, 1, 2].some(i => (x - .52 * Math.cos(i * TAU / 3 - .5)) ** 2 + (y - .52 * Math.sin(i * TAU / 3 - .5)) ** 2 < .075) ? GREEN : RGB.l, n: (x, y) => { const r = Math.hypot(x, y); return r < .3 || r > .72 ? RGB.n : SUN; },
};
export function pompom(g, k, seed = 1) {
  const r = random(seed * 97 + k.charCodeAt(0)), wind = WIND[k], tint = (c, l) => `rgb(${c.map(v => Math.max(0, Math.min(255, l > 0 ? v + (255 - v) * l : v * (1 + l) + (l < 0 ? 6 : 0))) | 0)})`;
  g.lineCap = 'round'; g.fillStyle = tint(RGB[k], -.35); g.beginPath(); g.arc(0, 0, .46, 0, TAU); g.fill();
  for (let i = 0; i < 620; i++) {
    const q = Math.sqrt(1 - i / 620 * .97 * r() ** .3), a = r() * TAU, x = q * Math.cos(a), y = q * Math.sin(a), light = -(x * .35 + y * .75) * .34 - q * q * .1 + (r() - .5) * .3 + .02, s = .5 * (.93 + r() * .09), b = a + (r() - .5) * .8;
    g.strokeStyle = tint(wind(x, y), light); g.lineWidth = .026 + r() * .016; g.beginPath(); g.moveTo(x * s - .1 * Math.cos(b), y * s - .1 * Math.sin(b)); g.lineTo(x * s, y * s); g.stroke();
  }
}
const dot = (g, x, y, r, c, ry = r, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, a, 0, TAU); g.fill(); };
const line = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };

export function pig(g, seed = 1, o = {}) { // a guinea pig from the front, with a knitted hat
  const brown = ['#8a4a20', '#4a2a1c', '#b5672a'][seed % 3], hat = ['#19bccb', '#93d63c', '#ff9ccb'][seed % 3];
  dot(g, -.2, .43, .11, '#f0a58f', .06); dot(g, .2, .43, .11, '#f0a58f', .06);
  dot(g, -.38, -.1, .12, brown, .09, -.5); dot(g, .38, -.1, .12, brown, .09, .5); dot(g, 0, .06, .45, '#fdf0d8', .4);
  g.save(); g.beginPath(); g.ellipse(0, .06, .45, .4, 0, 0, TAU); g.clip(); dot(g, -.36, .02, .27, brown, .38, .2); dot(g, .36, .02, .27, brown, .38, -.2); g.restore();
  g.fillStyle = hat; g.beginPath(); g.moveTo(-.34, -.14); g.quadraticCurveTo(-.24, -.44, 0, -.47); g.quadraticCurveTo(.24, -.44, .34, -.14); g.quadraticCurveTo(0, -.25, -.34, -.14); g.fill();
  line(g, [[-.27, -.24], [-.17, -.31], [-.09, -.26], [0, -.34], [.09, -.26], [.17, -.31], [.27, -.24]], '#a80f3c', .035); dot(g, 0, -.47, .07, '#ffc21a');
  const e = o.wide ? .085 : .065; for (const s of [-1, 1]) { if (o.happy) line(g, [[s * .25, .03], [s * .19, -.03], [s * .13, .03]], '#2a1210', .035); else { dot(g, s * .19, .01, e, '#2a1210'); dot(g, s * .19 + .02, -.015, .02, '#fff'); } }
  dot(g, 0, .13, .05, '#e2708a', .035); line(g, [[-.06, .21], [0, .17], [.06, .21]], '#6b3323', .025); g.fillStyle = '#fff'; g.fillRect(-.03, .2, .06, .07);
}
function bell(g) {
  dot(g, 0, .33, .1, '#7a4305'); line(g, [[-.07, -.4], [0, -.47], [.07, -.4]], '#b56a08', .06);
  g.fillStyle = '#f2a90f'; g.beginPath(); g.moveTo(-.44, .28); g.quadraticCurveTo(-.27, .12, -.27, -.12); g.quadraticCurveTo(-.25, -.4, 0, -.4); g.quadraticCurveTo(.25, -.4, .27, -.12); g.quadraticCurveTo(.27, .12, .44, .28); g.quadraticCurveTo(0, .4, -.44, .28); g.fill();
  g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(-.2, .2); g.quadraticCurveTo(-.17, .05, -.18, -.12); g.quadraticCurveTo(-.15, -.3, -.02, -.33); g.quadraticCurveTo(-.09, -.1, -.06, .22); g.fill();
  line(g, [[-.35, .2], [0, .28], [.35, .2]], '#a85f05', .045); line(g, [[-.27, -.06], [0, -.01], [.27, -.06]], '#a85f05', .03);
}
function tassel(g) {
  const c = ['#ffc21a', '#fff6e6', '#19bccb', '#ff9ccb', '#93d63c', '#26309a']; for (let i = 0; i < 26; i++) { const u = (i % 13 - 6) / 6, r = i > 12 ? .04 : 0; line(g, [[u * .13, -.12], [u * .3, .12 + r], [u * .34, .44 - Math.abs(u) * .06 - r]], c[(i * 5 + (i > 12 ? 2 : 0)) % 6], .062); }
  dot(g, 0, -.24, .22, '#ffc21a', .2); for (let i = -2; i < 3; i++) line(g, [[i * .08, -.41 + Math.abs(i) * .03], [i * .1, -.08]], '#e58a06', .025); line(g, [[-.17, -.06], [.17, -.06]], '#26309a', .09); line(g, [[-.15, -.06], [.15, -.06]], '#fff6e6', .025);
}
function button(g) {
  dot(g, .02, .05, .47, 'rgba(60,0,25,.45)'); dot(g, 0, 0, .46, '#5b2e14'); dot(g, 0, -.02, .44, '#a4632c'); dot(g, 0, 0, .33, '#7a4319'); dot(g, 0, .02, .32, '#935625'); g.strokeStyle = 'rgba(255,235,200,.55)'; g.lineWidth = .035; g.lineCap = 'round'; g.beginPath(); g.arc(0, -.01, .39, 3.5, 5.2); g.stroke();
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dot(g, x * .11, y * .11, .06, '#3a1a0a'); line(g, [[-.11, -.11], [.11, .11]], '#fff6e6', .055); line(g, [[.11, -.11], [-.11, .11]], '#fff6e6', .055);
}
export const piece = (g, k, seed) => k === 'G' ? pig(g, seed) : k === 'B' ? bell(g) : k === 'S' ? tassel(g) : k === 'O' ? button(g) : pompom(g, k, seed);

/* The head looks along +x. o: puff 0 to 1, open 0 to 1, mood (calm, happy, worried), blink */
export function head(g, o) {
  const wool = '#f2d3a2', dark = '#8d5526', skin = '#fbe6c6';
  for (const [x, a, c] of [[-.2, -.25, '#d9ac70'], [-.02, .12, wool]]) { g.save(); g.translate(x, -.36); g.rotate(a + (o.mood === 'worried' ? -.7 : 0) + o.ear); g.fillStyle = c; g.beginPath(); g.moveTo(-.13, .1); g.quadraticCurveTo(-.2, -.42, .04, -.6); g.quadraticCurveTo(.2, -.3, .12, .1); g.fill(); g.fillStyle = '#e58a8a'; g.beginPath(); g.moveTo(-.05, .02); g.quadraticCurveTo(-.08, -.3, .03, -.44); g.quadraticCurveTo(.1, -.2, .06, .02); g.fill(); line(g, [[-.03, -.52], [-.14, -.4]], '#a80f3c', .05); dot(g, -.17, -.36, .085, '#19bccb'); g.restore(); }
  g.drawImage(o.wool, -.62, -.56, 1.02, 1.02);
  const p = o.puff * .1; g.fillStyle = skin; g.beginPath(); g.moveTo(.02, -.2); g.quadraticCurveTo(.4, -.24, .62, -.17); g.quadraticCurveTo(.8, -.12, .78, .02); g.lineTo(.74, .06); g.lineTo(.76, .1 + o.open * .1); g.quadraticCurveTo(.7, .24 + o.open * .1 + p, .4, .26 + p); g.quadraticCurveTo(0, .32, -.04, .1); g.fill();
  if (o.puff > .02) dot(g, .36, .1, .16 + p, '#ffd9b0', .13 + p); dot(g, .34, .13, .09, 'rgba(240,120,120,.5)', .06);
  if (o.open > .1) dot(g, .7, .07, .06 + .05 * o.open, '#5b1a1a', .05 + .07 * o.open); else if (o.puff < .1) line(g, o.mood === 'happy' ? [[.74, .06], [.6, .13], [.46, .06]] : o.mood === 'worried' ? [[.74, .08], [.62, .05], [.52, .13]] : [[.76, .05], [.62, .09], [.5, .07]], dark, .035);
  line(g, [[.7, -.08], [.74, -.05]], dark, .04);
  if (o.blink || o.mood === 'happy') line(g, o.mood === 'happy' ? [[.08, -.1], [.16, -.18], [.24, -.1]] : [[.08, -.13], [.16, -.1], [.24, -.13]], '#2a1210', .045); else { const w = o.mood === 'worried' ? 1.35 : 1; dot(g, .16, -.13, .085 * w, '#2a1210', .1 * w); dot(g, .19, -.17, .032, '#fff'); line(g, [[.08, -.21], [.02, -.26]], '#2a1210', .03); }
  dot(g, -.02, -.4, .15, wool); dot(g, .1, -.37, .12, wool); dot(g, .02, -.33, .14, '#f8e0b6');
}

/* Woven bands: small charts, one letter for each thread crossing. */
const BANDS = [
  ['#1b2261', { a: '#ffc21a', b: '#fff3dc', c: '#19bccb' }, ['....a....', '...aba...', '..ab.ba..', '.ab.c.ba.', 'ab.ccc.ba', '.ab.c.ba.', '..ab.ba..', '...aba...']],
  ['#ffc21a', { a: '#a80f3c', b: '#1b2261', c: '#fff3dc' }, ['aa.....bb', '.aa...bb.', '..aa.bb..', '...acb...', '..bb.aa..', '.bb...aa.', 'bb.....aa', '.c.....c.']],
  ['#0d6f7a', { a: '#fff3dc', b: '#ff9ccb', c: '#ffc21a' }, ['a...c...a', 'aa.ccc.aa', 'aaa.c.aaa', 'aa.bbb.aa', 'a.bb.bb.a', '.bb.c.bb.', 'a.bb.bb.a', 'aa.bbb.aa']],
];
export function band(g, n, x, y, w, h, across) { // charts run along the band
  const [ground, col, chart] = BANDS[(n % 3 + 3) % 3], u = (across ? h : w) / 9; g.fillStyle = ground; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const len = across ? w : h; for (let i = 0; i * u < len; i++) for (let j = 0; j < 9; j++) { const c = col[chart[i % 8][j]]; if (!c) continue; g.fillStyle = c; if (across) g.fillRect(x + i * u, y + j * u, u + .3, u * .86); else g.fillRect(x + j * u, y + i * u, u + .3, u * .86); } g.restore();
}
export function cloth(g, W, H, dpr, x0, fw) { // the blanket: calm in the middle, bands to the left and right
  g.fillStyle = '#b01340'; g.fillRect(0, 0, W, H); const s = fw / 16; for (let i = 0; i < 16; i += 2) { g.fillStyle = 'rgba(90,0,35,.1)'; g.fillRect(x0 + i * s, 0, s, H); }
  const edge = (from, dir) => { let x = from, n = 0; const end = dir < 0 ? 0 : W; while (dir < 0 ? x > end : x < end) { const left = Math.abs(end - x), w = n % 2 ? Math.max(20, s * 1.5) : Math.min(left < 40 ? left : 1e9, Math.max(14, s)); if (n % 2) { g.fillStyle = ['#d62a6a', '#6d0a2c', '#e8620e'][(n >> 1) % 3]; g.fillRect(dir < 0 ? x - w : x, 0, w, H); } else band(g, n / 2, dir < 0 ? x - w : x, 0, w, H); x += dir * w; n++; } };
  edge(x0, -1); edge(x0 + fw, 1);
  const p = document.createElement('canvas'), q = Math.max(2, Math.round(1.5 * dpr)); p.width = p.height = q * 4; const c = p.getContext('2d'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 4 < 2 ? 'rgba(255,220,220,.055)' : 'rgba(50,0,20,.085)'; c.fillRect(i * q, j * q, q, q); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(p, 'repeat'); g.fillRect(0, 0, W * dpr, H * dpr); g.restore();
}
/* Felt hills with a stitched edge. y is the height of the ground. */
export function hills(g, W, y, H, d, cx) {
  const felt = (pts, col, thread) => { const path = off => { g.beginPath(); pts.forEach(([a, b], i) => { const x = cx + a * d, z = y - b * d + off; if (!i) g.moveTo(x, z); else g.lineTo(x, z); }); }; g.lineJoin = 'round'; path(0); g.lineTo(W + 60, H + 60); g.lineTo(-60, H + 60); g.closePath(); g.fillStyle = 'rgba(60,0,25,.35)'; g.save(); g.translate(0, -.05 * d); g.fill(); g.restore(); g.fillStyle = col; g.fill(); path(.1 * d); g.strokeStyle = thread; g.lineWidth = Math.max(1.2, .035 * d); g.setLineDash([.14 * d, .1 * d]); g.stroke(); g.setLineDash([]); };
  const n = Math.ceil(W / d / 2) + 2, r = random(5), peaks = [], low = [];
  for (let i = -n; i <= n; i += 1.6) { peaks.push([i, .75 + r() * .3], [i + .8, 1.45 + r() * .5]); } for (let i = -n; i <= n; i += .25) low.push([i, .5 + .28 * Math.sin(i * .8 + 1) + .1 * Math.sin(i * 1.9)]);
  felt(peaks, '#1b2261', '#8f9be8'); peaks.forEach(([a, b], i) => { if (i % 2) { const x = cx + a * d, z = y - b * d; g.fillStyle = '#fff3dc'; g.beginPath(); g.moveTo(x, z); g.lineTo(x + .27 * d, z + .27 * d); g.lineTo(x + .1 * d, z + .22 * d); g.lineTo(x, z + .36 * d); g.lineTo(x - .12 * d, z + .22 * d); g.lineTo(x - .27 * d, z + .27 * d); g.fill(); } });
  felt(low, '#0b6a63', '#7fe0c8'); felt([[-n, 0], [n, 0]], '#e39a17', '#fff0c0');
}
export function beam(g, x, y, w, h, d, left, all) { // wood, with one yellow peg for every shot left
  g.fillStyle = 'rgba(60,0,25,.35)'; g.fillRect(x, y + h, w, .1 * d); g.fillStyle = '#7a4319'; g.fillRect(x, y, w, h); g.fillStyle = '#a8662e'; g.fillRect(x, y, w, h * .62); g.fillStyle = 'rgba(255,230,190,.35)'; g.fillRect(x, y + h * .1, w, h * .1);
  const gap = Math.min(.62 * d, w / (all + 1)), x0 = x + w / 2 - gap * (all - 1) / 2; for (let i = 0; i < all; i++) { dot(g, x0 + i * gap, y + h * .5, h * .27, '#4a2208'); if (i < left) { dot(g, x0 + i * gap, y + h * .47, h * .25, left < 3 ? '#fff' : '#ffc21a'); dot(g, x0 + i * gap - h * .07, y + h * .39, h * .08, '#fff8dc'); } }
}
export const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.8 -3.3L9.2 -2.7L4.4 1.7L5.8 8.2L0 4.9L-5.8 8.2L-4.4 1.7L-9.2 -2.7L-2.8 -3.3Z" fill="${i < n ? '#ffb300' : 'none'}" stroke="${i < n ? '#a85f05' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .45}"/>`).join('') + '</svg>';
