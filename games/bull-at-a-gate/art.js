// All drawing. Animals stand on (0, 0), face right and are about 60 units long; the caller scales them.
export const THEMES = [
  { page: '#ffc62e', text: '#47152b', dim: '#dd9c10', soil: ['#f0a765', '#e38f4f'], clod: '#c9743a', verge: '#2f7d4c', night: 0 },
  { page: '#1764c9', text: '#ffffff', dim: '#0d4796', soil: ['#f6cd7c', '#ecb45f'], clod: '#d2913f', verge: '#2f7d4c', night: 0 },
  { page: '#d9402c', text: '#ffffff', dim: '#9c2314', soil: ['#f2a06f', '#d8695a'], clod: '#b54a45', verge: '#4a6b3a', night: 0 },
  { page: '#232a72', text: '#ffffff', dim: '#4a53ad', soil: ['#7f86c9', '#6268b0'], clod: '#4b5198', verge: '#1c4a55', night: .34 },
];
const T = Math.PI * 2;
const oval = (c, x, y, a, b, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, T); c.fill(); };
const shape = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => p.length === 2 ? c[i ? 'lineTo' : 'moveTo'](...p) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p)); c.closePath(); c.fill(); };
const stroke = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => p.length === 2 ? c[i ? 'lineTo' : 'moveTo'](...p) : c.quadraticCurveTo(...p)); c.stroke(); };
const noise = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/* ---------- Crops, seen from above: one tile of 48 units that repeats ---------- */
const CROPS = {
  lavender: c => { fill(c, '#8f7a4e'); for (let r = 0; r < 4; r++) { const y = r * 12 + 6; for (let i = 0; i < 8; i++) { oval(c, i * 6 + 3, y + 1.5, 4.4, 4.4, '#54379c'); } for (let i = 0; i < 16; i++) oval(c, i * 3 + 1.5, y - 1 + noise(i + r * 20) * 3 - 1.5, 1.7, 1.7, noise(i * 3 + r) > .5 ? '#8d6be0' : '#b79bff'); } },
  sunflower: c => { fill(c, '#2f7a35'); grid(c, 4, 4, true, (x, y, i) => { for (let k = 0; k < 8; k++) oval(c, x + Math.cos(k / 8 * T + i) * 3.6, y + Math.sin(k / 8 * T + i) * 3.6, 2.3, 1.5, k % 2 ? '#ffd21f' : '#ffb70f', k / 8 * T + i); oval(c, x, y, 2.6, 2.6, '#6b3410'); oval(c, x - .6, y - .6, 1.1, 1.1, '#9a5520'); }); },
  cabbage: c => { fill(c, '#7a4a2c'); grid(c, 4, 4, false, (x, y, i) => { oval(c, x + .8, y + 1.2, 5.2, 5, '#53301b'); for (let k = 0; k < 6; k++) oval(c, x + Math.cos(k / 6 * T + i) * 2.4, y + Math.sin(k / 6 * T + i) * 2.4, 2.9, 2.6, k % 2 ? '#4fb06a' : '#3d9a5b'); oval(c, x, y, 2.6, 2.6, '#a5dd8c'); oval(c, x - .4, y - .4, 1.3, 1.3, '#d6f3b3'); }); },
  poppy: c => { fill(c, '#5f9a3a'); for (let i = 0; i < 60; i++) { const x = noise(i) * 48, y = noise(i + 70) * 48; c.fillStyle = i % 2 ? '#4a8430' : '#78b24a'; c.fillRect(x, y, 1.2, 4); } for (let i = 0; i < 15; i++) { const x = 4 + noise(i + 200) * 40, y = 4 + noise(i + 300) * 40, r = 2.3 + noise(i) * 1.3; oval(c, x + .6, y + .9, r, r, '#3c6a24'); oval(c, x, y, r, r * .92, i % 3 ? '#ee2f2a' : '#ff5a3d'); oval(c, x, y, r * .3, r * .3, '#2a0a12'); } },
  wheat: c => { fill(c, '#e5b02c'); for (let r = 0; r < 6; r++) { c.fillStyle = '#d69d20'; c.fillRect(0, r * 8 + 6, 48, 2); for (let i = 0; i < 12; i++) { const x = i * 4 + (r % 2) * 2; stroke(c, i % 3 ? '#ffd95e' : '#fff0a0', 1.3, [[x, r * 8 + 6], [x + 1.4, r * 8 + .8]]); } } },
  orange: c => { fill(c, '#b98a4e'); grid(c, 3, 3, false, (x, y, i) => { oval(c, x + 1.6, y + 2.2, 7, 6.6, '#80592f'); oval(c, x, y, 6.6, 6.4, '#1f7a3f'); oval(c, x - 1.4, y - 1.6, 4.4, 4, '#35984f'); for (let k = 0; k < 5; k++) oval(c, x + Math.cos(k * 1.3 + i) * 4, y + Math.sin(k * 1.3 + i) * 3.8, 1.3, 1.3, '#ff8a1c'); }); },
  vine: c => { fill(c, '#a8683f'); for (let r = 0; r < 3; r++) { const y = r * 16 + 8; c.fillStyle = '#74421f'; c.fillRect(0, y + 3, 48, 3); for (let i = 0; i < 8; i++) oval(c, i * 6 + 3, y + noise(i + r * 9) * 2 - 1, 4.2, 4.4, i % 2 ? '#3f8f3c' : '#5aac45'); for (let i = 0; i < 6; i++) { const x = i * 8 + 4; oval(c, x, y + 1.5, 1.4, 1.4, '#6a1f6e'); oval(c, x + 2, y + 2, 1.4, 1.4, '#8c3491'); oval(c, x + 1, y + 3.6, 1.4, 1.4, '#6a1f6e'); } } },
  blossom: c => { fill(c, '#86ad4c'); grid(c, 3, 3, true, (x, y, i) => { oval(c, x + 1.6, y + 2.4, 6.8, 6.2, '#5d8433'); for (let k = 0; k < 6; k++) oval(c, x + Math.cos(k / 6 * T + i) * 3.6, y + Math.sin(k / 6 * T + i) * 3.4, 3.2, 3.2, k % 2 ? '#f79ac0' : '#ffb9d4'); oval(c, x - .8, y - .8, 2.8, 2.6, '#fff0f6'); }); },
  melon: c => { fill(c, '#4a8f3f'); for (let i = 0; i < 26; i++) oval(c, noise(i + 40) * 48, noise(i + 90) * 48, 3, 2.2, i % 2 ? '#3a7a35' : '#69ae4c', i); grid(c, 3, 3, true, (x, y, i) => { oval(c, x + .8, y + 1.4, 5, 3.9, '#2b5a28', i); oval(c, x, y, 4.8, 3.6, '#c9e86a', i); c.save(); c.translate(x, y); c.rotate(i); for (const k of [-1.9, 0, 1.9]) stroke(c, '#5c9a2e', .9, [[-3.8, k * .7], [0, k * 1.25, 3.8, k * .7]]); c.restore(); }); },
  grove: c => { fill(c, '#d9b777'); grid(c, 3, 3, true, (x, y, i) => { oval(c, x + 1.8, y + 2.4, 5.6, 5, '#b18d50'); oval(c, x, y, 5.4, 5, '#5f7f4e'); oval(c, x - 1.3, y - 1.4, 3.4, 3, '#88a46d'); }); },
};
const fill = (c, col) => { c.fillStyle = col; c.fillRect(0, 0, 48, 48); };
const grid = (c, nx, ny, stagger, f) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const w = 48 / nx, h = 48 / ny, x = (i + .5) * w + (stagger && j % 2 ? w / 2 : 0); f(x, (j + .5) * h, i + j * nx); if (x + w / 2 > 48) f(x - 48, (j + .5) * h, i + j * nx); } };
export const crop = (k, px) => { const q = document.createElement('canvas'); q.width = q.height = px; const c = q.getContext('2d'); c.scale(px / 48, px / 48); CROPS[k](c); return q; };

/* ---------- Things that get built on big fields: 100 wide, standing on y = 0 ---------- */
export const BUILD = {
  mill(c, a = 0) { oval(c, 14, 0, 50, 9, '#00000030'); shape(c, '#fff6e2', [[-28, 0], [-20, -66], [20, -66], [28, 0]]); shape(c, '#dcc7b4', [[6, 0], [6, -66], [20, -66], [28, 0]]); shape(c, '#2360c4', [[-28, 0], [-26.6, -11], [26.6, -11], [28, 0]]); shape(c, '#6b3a22', [[-25, -64], [0, -96], [25, -64]]); shape(c, '#4a2413', [[5, -64], [0, -96], [25, -64]]); shape(c, '#7a3c1c', [[-8, 0], [-8, -20], [0, -30, 8, -20], [8, 0]]); oval(c, -9, -46, 4, 5, '#3a2a3a'); this.sails(c, a); },
  sails(c, a) { c.save(); c.translate(0, -66); c.rotate(a); for (let i = 0; i < 4; i++) { c.rotate(T / 4); c.fillStyle = '#fffaf0'; c.fillRect(3, -44, 11, 34); c.strokeStyle = '#7a3c1c'; c.lineWidth = 2; c.strokeRect(3, -44, 11, 34); for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(3, -44 + k * 8.5); c.lineTo(14, -44 + k * 8.5); c.stroke(); } stroke(c, '#5a2a12', 3, [[0, 0], [0, -46]]); } oval(c, 0, 0, 4.5, 4.5, '#3a1a0c'); c.restore(); },
  finca(c) { oval(c, 8, 0, 58, 9, '#00000030'); c.fillStyle = '#fffaf0'; c.fillRect(-46, -40, 66, 40); c.fillStyle = '#e4d2c4'; c.fillRect(20, -56, 28, 56); c.fillStyle = '#fffaf0'; c.fillRect(20, -56, 16, 56); shape(c, '#d4502c', [[-52, -38], [-42, -58], [18, -58], [24, -38]]); shape(c, '#e8703f', [[-52, -38], [-46, -50], [21, -50], [24, -38]]); shape(c, '#d4502c', [[15, -55], [34, -74], [53, -55]]); shape(c, '#a83a1f', [[34, -74], [53, -55], [36, -55]]); c.fillStyle = '#2360c4'; shape(c, '#2360c4', [[-20, 0], [-20, -18], [-12, -27, -4, -18], [-4, 0]]); for (const [x, y] of [[-38, -28], [4, -28], [27, -44]]) { c.fillStyle = '#4a2a3a'; c.fillRect(x, y, 9, 11); c.fillStyle = '#2f8f4a'; c.fillRect(x - 1, y + 9, 11, 4); oval(c, x + 2, y + 9, 2, 2, '#ff4a6a'); oval(c, x + 7, y + 9, 2, 2, '#ff4a6a'); } },
  tree(c) { oval(c, 10, 0, 36, 8, '#00000030'); stroke(c, '#6b3a1c', 11, [[0, -2], [1, -40]]); oval(c, 0, -56, 40, 33, '#17663a'); oval(c, -8, -62, 30, 24, '#2b8c49'); oval(c, -14, -70, 15, 10, '#52b160'); for (const [x, y] of [[-28, -50], [-10, -42], [10, -56], [26, -48], [-16, -66], [14, -74], [-2, -58]]) { oval(c, x, y, 5.4, 5.4, '#ff8412'); oval(c, x - 1.5, y - 1.7, 1.8, 1.8, '#ffd08a'); } },
  donkey(c) { oval(c, 0, 0, 40, 6, '#00000030'); for (const x of [-22, -12, 12, 21]) stroke(c, '#6d6474', 7, [[x, -24], [x, -3]]); oval(c, -2, -34, 31, 17, '#9a90a2'); oval(c, -4, -27, 25, 9, '#c4bcc8'); stroke(c, '#6d6474', 3, [[-32, -38], [-40, -24]]); oval(c, -40, -22, 3.4, 5, '#3d3444'); shape(c, '#9a90a2', [[14, -40], [26, -66], [40, -62], [30, -30]]); oval(c, 37, -62, 14, 9, '#9a90a2', .4); oval(c, 45, -57, 7, 6.5, '#ded8e0', .4); stroke(c, '#7d7386', 6, [[28, -68], [22, -88]]); stroke(c, '#9a90a2', 6, [[33, -69], [34, -91]]); oval(c, 36, -65, 2, 2.4, '#1f1626'); stroke(c, '#3d3444', 4, [[26, -66], [14, -42]]); },
  scarecrow(c) { oval(c, 4, 0, 20, 5, '#00000030'); stroke(c, '#6b3a1c', 6, [[0, 0], [0, -50]]); stroke(c, '#6b3a1c', 5, [[-32, -48], [32, -48]]); shape(c, '#2360c4', [[-26, -56], [26, -56], [28, -42], [14, -40], [17, -14], [-17, -14], [-14, -40], [-28, -42]]); oval(c, 0, -68, 13, 13, '#f4d9a0'); oval(c, 0, -76, 24, 5, '#c9861c'); shape(c, '#f0b53a', [[-12, -76], [-9, -92], [9, -92], [12, -76]]); oval(c, -5, -67, 2, 2, '#3a1a0c'); oval(c, 5, -67, 2, 2, '#3a1a0c'); stroke(c, '#3a1a0c', 2, [[-6, -61], [0, -57, 6, -61]]); },
};

/* ---------- The fence ---------- */
export function rail(c, pts, u, col = ['#fff3d6', '#c98b4a', '#0000003a']) { // pts are nodes in pixels, u is a cell
  if (pts.length < 2) return; const run = (o, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + o, y + o)); c.stroke(); };
  c.lineCap = c.lineJoin = 'round'; run(u * .28, u * .5, col[2]); run(0, u * .52, col[1]); run(-u * .05, u * .24, col[0]);
}
export function post(c, x, y, u, col = ['#fffdf4', '#a4662c']) { c.fillStyle = col[1]; c.beginPath(); c.roundRect(x - u * .36, y - u * .44, u * .72, u * .84, u * .2); c.fill(); c.fillStyle = col[0]; c.beginPath(); c.roundRect(x - u * .36, y - u * .52, u * .72, u * .56, u * .2); c.fill(); }

/* ---------- Animals ---------- */
export function bull(c, o = {}) { // step, mode, calf, t
  const { step = 0, mode = 'walk', t = 0 } = o, run = mode === 'charge', low = run || mode === 'paw', col = o.calf ? ['#b5532a', '#8a3a1a', '#d97b45'] : ['#4a2230', '#2f121e', '#6e3a48'], nap = mode === 'sleep';
  oval(c, 0, 0, 33, 6, '#00000038'); const k = run ? 13 : 7, leg = (x, p, col) => { const a = nap ? 0 : Math.sin(step + p) * k, l = Math.max(0, Math.cos(step + p)) * (run ? 6 : 3); stroke(c, col, 7.5, [[x, -20], [x + a * .4, -11 - l, x + a, -3 - l]]); stroke(c, '#170810', 6, [[x + a - 1, -2 - l], [x + a + 2, -2 - l]]); };
  if (nap) c.translate(0, 8);
  if (!nap) { leg(-17, 2.4, col[1]); leg(15, 5.4, col[1]); }
  const tail = Math.sin(t * 5) * 5; stroke(c, col[1], 3, run ? [[-27, -34], [-40, -46, -46, -36 + tail]] : [[-27, -34], [-37, -30, -35 + tail * .5, -14]]); run ? oval(c, -46, -36 + tail, 3.6, 3, col[1]) : oval(c, -35 + tail * .5, -13, 3, 4.4, col[1]);
  shape(c, col[0], [[-29, -32], [-28, -45, -10, -43], [2, -43, 8, -50], [20, -58, 28, -44], [33, -28, 22, -17], [0, -10, -22, -15], [-31, -20, -29, -32]]);
  shape(c, col[1], [[-28, -24], [0, -19, 28, -28], [28, -20, 22, -17], [0, -10, -22, -15], [-27, -18, -28, -24]]);
  shape(c, col[2], [[-22, -39], [-8, -42, 4, -41], [12, -49, 20, -48], [10, -40, 2, -37], [-12, -36, -22, -39]]);
  if (!nap) { const paw = mode === 'paw' ? Math.sin(t * 18) : 0; leg(-22, 0, col[0]); if (mode === 'paw') stroke(c, col[0], 7.5, [[20, -20], [26, -12, 20 - paw * 7, -6 + paw * 3]]); else leg(20, 3.1, col[0]); }
  c.save(); c.translate(27, low ? -29 : nap ? -20 : -40 + Math.sin(step * 2) * .8); c.rotate(low ? .5 : nap ? .35 : mode === 'dizzy' ? Math.sin(t * 9) * .25 : 0);
  const hn = o.calf ? .35 : 1; stroke(c, '#d9c9a8', 5 * (.5 + hn / 2), [[1, -9], [8 * hn, -14 - 4 * hn, 4 + 10 * hn, -13 - 12 * hn]]); stroke(c, '#fff8e4', 5.4 * (.5 + hn / 2), [[-4, -9], [-10 * hn - 2, -15 * hn - 5, -2 - 3 * hn, -13 - 14 * hn]]);
  shape(c, col[1], [[-7, -6], [-17, -10, -18, -2], [-12, 1, -6, 0]]);
  shape(c, col[0], [[-9, -9], [0, -15, 9, -8], [17, -1, 17, 6], [15, 13, 6, 11], [-8, 8, -9, -9]]);
  oval(c, 13, 6, 7.4, 6.4, o.calf ? '#f3c9a8' : '#c98e8c', .2); oval(c, 11.4, 4, 1.4, 1.8, '#3a1420'); oval(c, 16.4, 4.4, 1.2, 1.8, '#3a1420'); if (!o.calf) { c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.arc(14.5, 9, 3.4, -.3, 3.5); c.stroke(); }
  if (o.calf) oval(c, 2, -9, 4, 3, '#f7dcc0');
  if (nap) stroke(c, '#fff', 1.6, [[0, -3], [3, -1, 6, -3]]); else if (mode === 'dizzy') { c.strokeStyle = '#fff'; c.lineWidth = 1.7; for (const x of [0, 7]) { c.beginPath(); for (let i = 0; i < 14; i++) c.lineTo(x + Math.cos(i * .9 + t * 8) * i * .28, -4 + Math.sin(i * .9 + t * 8) * i * .28); c.stroke(); } }
  else { oval(c, 1.5, -4, 3.7, 3.7, '#fff'); oval(c, 7.4, -3.4, 3.2, 3.4, '#fff'); oval(c, 2.6, -3.4, 1.6, 1.7, '#150408'); oval(c, 8.2, -2.8, 1.5, 1.6, '#150408'); if (!o.calf) { shape(c, col[0], [[-3, -10], [6, -9], [5, -5], [-3, -7]]); shape(c, col[0], [[5, -9], [12, -8], [11, -5], [5, -4.5]]); } }
  c.restore();
  if (mode === 'dizzy') for (let i = 0; i < 4; i++) { const a = t * 5 + i * T / 4; star(c, 30 + Math.cos(a) * 17, -62 + Math.sin(a) * 5, 4.4, '#fff06a'); }
}
export function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * T - T / 4, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
export function beaver(c, o = {}) { // step, build, sad, happy, t
  const { step = 0, t = 0 } = o, bob = Math.abs(Math.sin(step)) * 2; oval(c, 0, 0, 22, 5, '#00000038');
  c.save(); c.translate(-14, -8 - bob); c.rotate(-.35 + Math.sin(step * 1.0) * .14); shape(c, '#6b3a22', [[2, -6], [-14, -13, -26, -7], [-32, 0, -26, 7], [-14, 11, 2, 5]]); c.strokeStyle = '#a4683f'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-8 - i * 5, -8); c.lineTo(-13 - i * 4, 7); c.moveTo(-13 - i * 4, -8); c.lineTo(-8 - i * 5, 7); c.stroke(); } c.restore();
  oval(c, -6 + Math.sin(step) * 5, -2.5, 6.5, 3.6, '#e0812c'); oval(c, 7 - Math.sin(step) * 5, -2.5, 6.5, 3.6, '#f0983d');
  c.translate(0, -bob); shape(c, '#a55a2c', [[-17, -10], [-19, -32, -2, -38], [16, -38, 17, -18], [17, -3, 0, -3], [-15, -2, -17, -10]]); oval(c, 6, -13, 9.5, 10, '#e9b684'); shape(c, '#7f3f1c', [[-17, -10], [-18, -20, -14, -26], [-13, -8, 2, -3], [-15, -2, -17, -10]]);
  shape(c, '#d3282f', [[-6, -27], [6, -21, 17, -26], [18, -22], [9, -17], [6, -10], [2, -18], [-7, -23]]);
  c.save(); c.translate(6, -36); oval(c, -10, -5, 4.4, 4.4, '#7f3f1c'); oval(c, 0, 0, 14.5, 12.5, '#b96a36'); oval(c, 8, 4, 8.6, 6.6, '#edc296'); oval(c, 13, -.5, 4, 3, '#3a1420'); c.fillStyle = '#fffdf4'; c.fillRect(7.4, 8.4, 3.6, 5.6); c.fillRect(11.4, 8.4, 3.4, 5.2);
  if (o.sad) { stroke(c, '#2a0d16', 1.9, [[0, -5], [5, -1]]); stroke(c, '#2a0d16', 1.9, [[5, -5], [0, -1]]); } else { oval(c, 3, -3, 2.8, 3.3, '#fff'); oval(c, 3.9, -2.7, 1.7, 2.1, '#2a0d16'); oval(c, 9.8, -4.6, 1.7, 2.3, '#2a0d16'); }
  c.save(); c.rotate(-.12); oval(c, 0, -9, 21, 4.8, '#d99a24'); shape(c, '#ffcf52', [[-12, -9], [-10, -23, 0, -22], [10, -23, 12, -9]]); shape(c, '#d3282f', [[-12, -9], [-11.4, -13.4], [11.4, -13.4], [12, -9]]); oval(c, 0, -8.2, 21, 2.6, '#f4b93a'); c.restore(); c.restore();
  const h = o.build ? Math.sin(t * 24) * .8 - .5 : o.happy ? -1.6 + Math.sin(t * 12) * .3 : .3; c.save(); c.translate(10, -20); c.rotate(h); stroke(c, '#7f3f1c', 6, [[0, 0], [10, 2]]); stroke(c, '#f0c987', 3.4, [[10, 6], [13, -15]]); c.fillStyle = '#59626e'; c.beginPath(); c.roundRect(5, -22, 17, 8.6, 2); c.fill(); c.fillStyle = '#9aa5b3'; c.fillRect(6, -21, 15, 3); c.restore();
}
export function hen(c, o = {}) { // step, rooster, peck, fly, t
  const { step = 0, t = 0, rooster } = o, col = rooster ? ['#c8481c', '#8a2a10', '#f0913a'] : ['#fffaf0', '#d8c8c4', '#ffffff']; if (!o.fly) { oval(c, 0, 0, 14, 3.6, '#00000038'); for (const p of [0, 3.14]) { const a = Math.sin(step + p) * 5; stroke(c, '#f2a02a', 2.6, [[p ? 3 : -2, -10], [(p ? 3 : -2) + a, -1.5], [(p ? 6 : 1) + a, -1]]); } }
  if (rooster) for (const [x, y, q] of [[-26, -34, '#16624f'], [-29, -26, '#1f8a6b'], [-27, -18, '#16624f']]) stroke(c, q, 5, [[-9, -18], [-20, y - 6, x, y + 8]]); else shape(c, col[1], [[-8, -14], [-22, -34], [-15, -33], [-10, -30], [0, -18]]);
  shape(c, col[0], [[-15, -20], [-13, -7, 1, -7], [15, -8, 14, -24], [14, -36, 7, -37], [2, -34, 2, -26], [-8, -22, -15, -20]]);
  const w = o.fly ? Math.sin(t * 34) * 10 : 0; shape(c, col[1], [[-11, -18], [-4, -22 - w, 5, -18], [2, -9 - w * 1.4, -9, -11 - w * .6]]);
  c.save(); c.translate(8, -34); if (o.peck) { c.rotate(1 + Math.sin(t * 14) * .5); } for (const [x, y] of [[-4, -8], [0, -10], [4, -8.4]]) oval(c, x, y, 2.9, 3.7, '#e3242b'); oval(c, 0, -2, 7.4, 7.2, col[0]); shape(c, '#ffb01f', [[5, -5], [14, -1], [5, 2]]); oval(c, 5.4, 4, 2.1, 3.4, '#e3242b'); oval(c, 2.4, -3.4, 1.9, 2.1, '#2a0d16'); stroke(c, '#2a0d16', 1.5, [[-1, -7.2], [5, -5.4]]); c.restore();
}
export function goat(c, o = {}) {
  const { step = 0, t = 0 } = o; oval(c, 0, 0, 24, 4.6, '#00000038'); for (const [x, p] of [[-13, 0], [-6, 3], [8, 2], [14, 5]]) stroke(c, '#c9beb8', 4.4, [[x, -14], [x + Math.sin(step + p) * 5, -2]]); oval(c, 0, -21, 20, 11.5, '#f6f0ea'); oval(c, -2, -15, 16, 6, '#d8cdc6'); stroke(c, '#f6f0ea', 4, [[-18, -26], [-24, -33]]);
  c.save(); c.translate(19, -32); stroke(c, '#a48a6a', 4, [[-3, -6], [-12, -13, -14, -4]]); shape(c, '#d8cdc6', [[-5, -3], [-14, 2], [-6, 3]]); shape(c, '#f6f0ea', [[-9, 8], [-8, -9, 2, -9], [12, -5, 15, 3], [13, 9, 4, 8], [-2, 14, -9, 8]]); const j = Math.sin(t * 16) * 1.6; oval(c, 9, 7.5 + j, 5.4, 3, '#d8cdc6'); stroke(c, '#c98b4a', 3, [[10, 6], [22, 8 + j]]); shape(c, '#c9beb8', [[4, 9 + j], [9, 10 + j], [5, 19 + j]]); oval(c, 3, -2, 2.6, 2.6, '#ffd23f'); c.fillStyle = '#2a0d16'; c.fillRect(.8, -2.8, 4.4, 1.5); c.restore();
}
export function treat(c, k, t = 0) { // about 40 wide, centred
  const y = Math.sin(t * 3) * 2; oval(c, 0, 17, 14, 4, '#0000002e'); c.save(); c.translate(0, y); oval(c, 0, 0, 20, 20, '#fffaf0'); c.lineWidth = 2.6; c.strokeStyle = '#d3282f'; c.beginPath(); c.arc(0, 0, 18.4, 0, T); c.stroke();
  if (k === 'churro') { for (const [x, a] of [[-6, -.3], [4, .25]]) { c.save(); c.translate(x, 2); c.rotate(a); stroke(c, '#a4591a', 7.5, [[0, -13], [0, 9]]); stroke(c, '#e09a3f', 5, [[-.5, -13], [-.5, 9]]); for (let i = 0; i < 5; i++) stroke(c, '#fff3d0', 1.4, [[-3, -10 + i * 4.4], [3, -12 + i * 4.4]]); c.restore(); } }
  if (k === 'siesta') { oval(c, 0, 6, 16, 5.4, '#c9861c'); shape(c, '#ffc93f', [[-9, 6], [-7, -13, 0, -12], [7, -13, 9, 6]]); shape(c, '#d3282f', [[-8.8, 4], [-8.2, 0], [8.2, 0], [8.8, 4]]); oval(c, 0, 7, 16, 3, '#ffdf7a'); }
  if (k === 'corn') { c.rotate(.5); shape(c, '#ffd21f', [[-6, 7], [-7, -13, 0, -15], [7, -13, 6, 7]]); for (let i = 0; i < 5; i++) for (let j = -1; j < 2; j++) oval(c, j * 3.6, -9 + i * 3.6, 1.5, 1.4, '#f0980f'); shape(c, '#2f8f4a', [[0, 14], [-12, 8, -9, -5], [-4, 4, 0, 6], [4, 4, 9, -5], [12, 8, 0, 14]]); }
  c.restore();
}
