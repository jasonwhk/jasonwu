/* Everything is painted like Italian majolica: cobalt brush lines on white glaze, with lemon, orange and green washes. One unit is one metre, y points down. */
export const C = { glaze: '#f5f9f9', ink: '#1d3796', deep: '#12235f', mid: '#5f82cf', pale: '#a9c2ec', sky: '#dfeaf8', lemon: '#f8c81c', gold: '#e9a515', orange: '#ea8425', rust: '#cb431a', green: '#2f7f45', leaf: '#7db555', skin: '#fbdcb4', night: '#1b2f86' };
const TAU = Math.PI * 2;
export const dice = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;

/* A brush stroke through some points: thin where it starts and ends, full in the middle. */
export function brush(g, p, w = .07, col = C.ink, taper = .3) {
  const q = [], n = p.length; if (n < 2) return;
  for (let i = 0; i < n - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)], m = n === 2 ? 5 : 7;
    for (let j = 0; j < m; j++) { const t = j / m, u = t * t, v = u * t, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v); q.push([f(0), f(1)]); }
  }
  q.push(p[n - 1]); const L = [], R = [], N = q.length - 1;
  for (let i = 0; i <= N; i++) {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, e = Math.min(i, N - i) / N, h = w / 2 * Math.min(1, taper + (1 - taper) * Math.sqrt(e * 4)) * (1 + .13 * Math.sin(i * 1.7 + p[0][0] * 9));
    L.push([q[i][0] - dy / l * h, q[i][1] + dx / l * h]); R.push([q[i][0] + dy / l * h, q[i][1] - dx / l * h]);
  }
  g.beginPath(); for (const z of L) g.lineTo(z[0], z[1]); for (const z of R.reverse()) g.lineTo(z[0], z[1]); g.closePath(); g.fillStyle = col; g.fill();
}
export const ring = (x, y, rx, ry = rx, a = 0, b = TAU, n = 12, tilt = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n, u = rx * Math.cos(t), v = ry * Math.sin(t); return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)]; });
const shape = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
/* A wash of glaze: flat colour that pools a little darker at its rim. */
export function wash(g, p, col, rim = .14, w = .16) {
  shape(g, p); g.fillStyle = col; g.fill(); if (!rim) return;
  g.save(); g.clip(); g.globalAlpha *= rim; g.strokeStyle = C.deep; g.lineWidth = w; g.stroke(); g.restore();
}
const dot = (g, x, y, r, col, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fillStyle = col; g.fill(); };
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function box(g, x, y, w, h, col, lw = .08, line = C.ink) { wash(g, rect(x, y, w, h), col); for (const [a, b] of [[[x, y - .04], [x, y + h]], [[x + w, y], [x + w, y + h]], [[x - .05, y], [x + w + .05, y]]]) brush(g, [a, [(a[0] + b[0]) / 2 + .02, (a[1] + b[1]) / 2], b], lw, line, .6); }

/* ---------- Food ---------- */
export function food(g, kind, turn = 0) {
  g.save(); g.rotate(turn);
  if (kind === 'popcorn') { for (const [x, y, r] of [[-.12, .05, .15], [.12, .06, .15], [0, -.12, .16], [.02, .14, .12]]) dot(g, x, y, r + .035, C.ink); for (const [x, y, r] of [[-.12, .05, .15], [.12, .06, .15], [0, -.12, .16], [.02, .14, .12]]) dot(g, x, y, r, '#fff'); dot(g, .02, .03, .07, C.lemon); }
  else if (kind === 'puff') { dot(g, 0, 0, .3, C.ink); dot(g, 0, 0, .26, '#f6c56a'); g.beginPath(); g.ellipse(0, .02, .27, .08, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(); dot(g, -.08, -.13, .05, '#fff'); dot(g, .08, -.16, .035, '#fff'); }
  else { dot(g, 0, 0, .28, C.deep); dot(g, 0, 0, .24, C.rust); dot(g, .03, .05, .17, '#b0340f'); dot(g, -.09, -.09, .06, '#ffb58c'); dot(g, .1, -.04, .03, C.leaf); dot(g, -.03, .11, .03, C.leaf); }
  g.restore();
}
export function splat(g, kind, seed) {
  const r = dice(seed + 7), col = kind === 'puff' ? '#fff3cf' : kind === 'popcorn' ? '#fff' : C.rust;
  g.globalAlpha = .88; dot(g, 0, 0, .3, col, .2);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = .2 + r() * .45; dot(g, Math.cos(a) * d, Math.sin(a) * d * .7, .04 + r() * .1, col); }
  if (kind !== 'meatball') brush(g, ring(0, 0, .34, .24, .4, 5.6), .04, C.mid); g.globalAlpha = 1;
}

/* ---------- Guests. The mouth is at 0, 0 and the head is about one metre in radius. ---------- */
const COAT = { curls: C.orange, cap: C.green, kid: C.lemon, kid2: C.leaf, scarf: C.ink, bald: C.rust, captain: '#fff', dog: C.orange };
export function person(g, look, o) { // o: open 0..1, lx, ly where the eyes point, chew, t, floor, splat, sleep
  const { open = 1, lx = -.7, ly = -.6, t = 0, floor = 1.9 } = o, dog = look === 'dog', hair = look === 'cap' || look === 'bald' ? '#e6ecf6' : look === 'kid' ? C.gold : C.deep, up = [0, -.12];
  if (floor > .7) { // shoulders and body, down to where they stand
    const b = Math.min(floor, 2.4), w = dog ? .62 : .92; wash(g, [[-.35, .55], [-w, 1.05], [-w - .05, b], [w + .05, b], [w, 1.05], [.35, .55]], COAT[look] || C.orange);
    brush(g, [[-.4, .6], [-w, 1.02], [-w - .05, b]], .08); brush(g, [[.4, .6], [w, 1.02], [w + .05, b]], .08);
    if (look === 'captain') { for (const y of [1.15, 1.45, 1.75]) if (y < b) brush(g, [[-w, y], [0, y + .06], [w, y]], .1); }
    else if (dog) dot(g, 0, 1.1, .16, C.lemon);
    else { wash(g, [[-.42, .62], [0, 1.25], [.42, .62]], '#fff', .1); brush(g, [[-.42, .66], [0, 1.25], [.42, .66]], .06); }
  }
  g.save(); g.translate(up[0], up[1]); g.rotate(-.16 * open + (o.chew ? .05 * Math.sin(t * 18) : 0));
  if (look === 'curls') for (let i = 0; i < 11; i++) { const a = -Math.PI * 1.17 + i * Math.PI * 1.34 / 10; dot(g, Math.cos(a) * .98, -.05 + Math.sin(a) * .98, .3, C.deep); brush(g, ring(Math.cos(a) * .98, -.05 + Math.sin(a) * .98, .16, .16, a, a + 4), .05, C.mid); }
  if (look === 'scarf') { wash(g, ring(0, -.03, 1.14, 1.12), C.green); brush(g, ring(0, -.03, 1.14, 1.12, 2.2, 7.2), .07); for (let i = 0; i < 9; i++) { const a = 3.3 + i * .37; dot(g, Math.cos(a) * 1.03, -.03 + Math.sin(a) * 1.02, .055, C.lemon); } }
  const skin = dog ? '#f3b56a' : C.skin, big = o.chew ? 1.07 : 1;
  if (!dog) for (const s of [-1, 1]) { dot(g, s * .93, .05, .2, C.ink); dot(g, s * .92, .05, .14, skin); }
  wash(g, ring(0, 0, .95 * big, .98), skin, .12); brush(g, ring(0, 0, .95 * big, .98, -.5, TAU - .4, 16), .085, C.ink, .4);
  if (dog) for (const s of [-1, 1]) { const e = [[s * .55, -.8], [s * 1.12, -.6], [s * 1.25, .2], [s * .95, .5], [s * .78, -.1]]; wash(g, e, '#a5551d'); brush(g, [...e, e[0]], .07); }
  for (const s of [-1, 1]) { g.globalAlpha = .6; dot(g, s * .64, .18, .2, '#f39a62', .16); g.globalAlpha = 1; }
  if (look === 'bald') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) brush(g, ring(s * (.93 - i * .05), -.25 - i * .16, .13, .13, 0, 5), .06, C.mid); brush(g, [[-.2, -.9], [0, -1.08], [.25, -.95]], .05); }
  if (look === 'kid' || look === 'kid2') { const h = [[-.9, -.25], [-.86, -.75], [-.4, -1.08], [.2, -1.1], [.75, -.82], [.92, -.25], [.55, -.6], [.2, -.62], [-.1, -.55], [-.5, -.62]]; wash(g, h, hair); brush(g, [h[0], h[1], h[2], h[3], h[4], h[5]], .07); brush(g, [[.05, -1.05], [.12, -1.35], [.4, -1.3]], .1, look === 'kid' ? C.ink : C.deep); }
  if (look === 'cap') { for (const s of [-1, 1]) dot(g, s * .86, -.32, .17, hair, .24); const h = [[-1.12, -.5], [-.85, -.95], [-.2, -1.18], [.5, -1.08], [.95, -.72], [.92, -.5]]; wash(g, h, C.mid); brush(g, h, .08); brush(g, [[-1.25, -.46], [-.4, -.62], [.95, -.5]], .15); }
  if (look === 'captain') { const h = [[-.92, -.55], [-1.12, -1.02], [0, -1.25], [1.12, -1.02], [.92, -.55]]; wash(g, h, '#fff', .1); brush(g, h, .08); wash(g, rect(-.92, -.72, 1.84, .22), C.ink, 0); dot(g, 0, -.85, .13, C.lemon); }
  /* eyes */
  const nap = o.sleep || o.chew;
  for (const s of [-1, 1]) {
    const x = s * .34, y = -.3 - .06 * open;
    if (nap) brush(g, o.chew ? [[x - .17, y + .04], [x, y - .12], [x + .17, y + .04]] : [[x - .17, y - .03], [x, y + .08], [x + .17, y - .03]], .07);
    else { dot(g, x, y, .21, C.ink); dot(g, x, y, .165, '#fff'); dot(g, x + lx * .07, y + ly * .07, .09, C.deep); }
    if (look !== 'dog' && look !== 'cap') brush(g, [[x - .2, y - .24], [x, y - .34 - .05 * open], [x + .2, y - .26]], .06, look === 'bald' ? C.mid : C.deep);
  }
  /* mouth */
  if (open > .12) {
    const rx = .25 + .24 * open, ry = .06 + .4 * open, y = .4;
    dot(g, 0, y, rx + .06, C.ink, ry + .06); dot(g, 0, y, rx, '#3a1238', ry); g.save(); g.beginPath(); g.ellipse(0, y, rx, ry, 0, 0, TAU); g.clip(); dot(g, .02, y + ry * .85, rx * .72, C.orange, ry * .5); g.fillStyle = '#fff'; g.fillRect(-rx * .6, y - ry, rx * 1.2, ry * .3); g.restore();
  } else if (o.chew) { const m = .05 * Math.sin(t * 18); brush(g, [[-.36, .34 + m], [0, .5 - m], [.36, .34 + m]], .08); dot(g, .55, .32, .24, skin); brush(g, ring(.55, .32, .24, .24, -1, 1.7), .06); }
  else brush(g, [[-.24, .42], [0, .47], [.24, .42]], .07);
  if (dog) { dot(g, 0, -.03, .2, C.deep, .14); dot(g, -.06, -.07, .05, '#fff'); }
  else { brush(g, [[-.07, -.22], [-.17, .02], [.04, .06]], .065); }
  if (look === 'cap' || look === 'captain') for (const s of [-1, 1]) brush(g, [[s * .02, .1], [s * .3, .06], [s * .56, .2]], .19, look === 'cap' ? '#fff' : C.deep, .4);
  if (look === 'cap') for (const s of [-1, 1]) brush(g, [[s * .02, .18], [s * .3, .16], [s * .58, .24]], .045, C.mid);
  if (o.splat) { g.translate(-.1, .05); g.scale(1.5, 1.7); splat(g, o.splat, 3); }
  g.restore();
}

/* ---------- Nonna. Her feet are at 0, 0 and the resting spoon ends at 1.1, -1.9. ---------- */
export function nonna(g, o = {}) {
  const { swing = 0, kind = 'meatball', full = true, t = 0, seat = false } = o, b = Math.sin(t * 2) * .015;
  if (!seat) { for (const s of [-.25, .22]) dot(g, s, -.05, .2, C.deep, .1); const k = [[-.36, -1.35], [-.62, -.7], [-.78, -.1], [0, -.02], [.78, -.1], [.6, -.7], [.36, -1.35]]; wash(g, k, C.ink, .3); for (const [x, y] of [[-.5, -.3], [-.48, -.75], [.52, -.35], [.46, -.8], [-.62, -.18]]) dot(g, x, y, .045, '#fff'); }
  else { wash(g, [[-.4, -1.3], [-.5, -.75], [.1, -.6], [.6, -.62], [.62, -.1], [.88, -.1], [.9, -.8], [.38, -1.3]], C.ink, .3); dot(g, .82, -.08, .2, C.deep, .1); }
  const a = seat ? [[-.28, -1.4], [-.3, -.85], [.3, -.78], [.32, -1.4]] : [[-.26, -1.4], [-.4, -.35], [0, -.22], [.42, -.35], [.28, -1.4]]; wash(g, a, '#fff', .1); brush(g, a, .05);
  if (!seat) { dot(g, .02, -.62, .13, C.lemon, .1); brush(g, [[.12, -.7], [.24, -.78], [.3, -.68]], .07, C.green); }
  g.save(); g.translate(0, b);
  wash(g, [[-.38, -1.3], [-.44, -1.8], [-.2, -2.02], [.22, -2.02], [.42, -1.8], [.38, -1.3]], C.leaf); brush(g, [[-.38, -1.3], [-.45, -1.78], [-.2, -2.02]], .07); brush(g, [[.38, -1.3], [.43, -1.75], [.22, -2.02]], .07);
  dot(g, -.42, -2.66, .25, C.ink); dot(g, -.42, -2.66, .2, '#e6ecf6'); brush(g, ring(-.42, -2.66, .11, .11, 0, 5), .04, C.mid); // bun
  wash(g, ring(.03, -2.4, .5, .5), '#e6ecf6'); brush(g, ring(.03, -2.4, .5, .5, 2, 6.4), .07);
  wash(g, ring(.1, -2.32, .42, .42), C.skin, .1); brush(g, ring(.1, -2.32, .42, .42, -.9, 2.4), .06);
  brush(g, [[-.3, -2.42], [-.05, -2.72], [.42, -2.6]], .13, '#e6ecf6'); brush(g, [[-.3, -2.38], [-.04, -2.65], [.42, -2.55]], .035, C.mid);
  for (const x of [.05, .36]) { dot(g, x, -2.38, .135, C.ink); dot(g, x, -2.38, .1, '#fff'); dot(g, x + .035, -2.4, .045, C.deep); } brush(g, [[-.08, -2.4], [-.28, -2.44]], .04);
  brush(g, [[.24, -2.32], [.36, -2.22], [.22, -2.18]], .05); g.globalAlpha = .6; dot(g, 0, -2.16, .09, '#f39a62'); g.globalAlpha = 1; brush(g, [[.05, -2.08], [.2, -2.01], [.36, -2.08]], .06, C.rust);
  g.restore();
  g.save(); g.translate(.12, -1.72); g.rotate(swing); // arm and spoon turn round the shoulder
  brush(g, [[.3, .22], [.6, .04], [.98, -.16]], .1, '#8a4a18', .8); brush(g, [[.32, .2], [.6, .02], [.96, -.17]], .05, C.orange, .8);
  dot(g, 1, -.13, .27, '#8a4a18', .17); dot(g, 1, -.16, .21, C.orange, .1);
  if (full) { g.save(); g.translate(.98, -.18 - .12); food(g, kind); g.restore(); }
  brush(g, [[0, 0], [.14, .24], [.38, .2]], .27, C.ink, .9); brush(g, [[0, 0], [.14, .24], [.38, .2]], .19, C.leaf, .9); dot(g, .4, .18, .13, C.ink); dot(g, .4, .18, .095, C.skin);
  g.restore();
}
export function pot(g, t = 0) { wash(g, [[-.42, -.5], [-.38, 0], [.38, 0], [.42, -.5]], C.rust); brush(g, [[-.42, -.5], [-.38, 0], [.38, 0], [.42, -.5]], .07); dot(g, 0, -.5, .47, C.ink, .12); dot(g, 0, -.5, .4, '#8a2a0d', .07); for (const s of [-1, 1]) brush(g, ring(s * .5, -.32, .1, .1, 0, 6), .05); for (const s of [-.15, .15]) brush(g, [[s, -.7], [s + .08 * Math.sin(t * 2 + s * 9), -.9], [s, -1.1]], .05, C.pale); }
export function vespa(g, t) {
  for (const x of [-.75, .95]) { dot(g, x, -.32, .34, C.deep); dot(g, x, -.32, .17, '#e6ecf6'); g.save(); g.translate(x, -.32); g.rotate(t * 13); brush(g, [[-.16, 0], [.16, 0]], .05); g.restore(); }
  const b = [[-1.35, -.45], [-1.2, -.95], [-.5, -1.1], [-.2, -.55], [.45, -.5], [.6, -1.35], [.85, -1.4], [.95, -.65], [1.25, -.45], [.8, -.6], [.5, -.25], [-.3, -.25], [-.5, -.6], [-1, -.6]];
  wash(g, b, C.lemon); brush(g, [...b, b[0]], .07); brush(g, [[.72, -1.4], [.66, -1.75], [.42, -1.8]], .09); dot(g, .86, -1.5, .14, C.ink); dot(g, .89, -1.5, .09, '#fff'); brush(g, [[-1.05, -1.12], [-.5, -1.2], [-.1, -1.08]], .17, C.rust, .7);
}
export function balloon(g, t) { // a lemon with a basket; the basket floor is at 0, 0
  for (const s of [-1, 1]) brush(g, [[s * .85, -.9], [s * 1.1, -3.4]], .05, C.ink, .9);
  const p = [[0, -3], [-1.5, -3.6], [-2.1, -4.9], [-1.5, -6.2], [-.5, -6.7], [0, -7.1], [.5, -6.7], [1.5, -6.2], [2.1, -4.9], [1.5, -3.6]], q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push(a, [(a[0] + b[0]) / 2 * 1.03, (a[1] + b[1]) / 2]); }
  wash(g, q, C.lemon, .12, .4); brush(g, [...q, q[0]], .1); for (const s of [-1, 0, 1]) brush(g, [[s * .3, -6.4], [s * 1.05, -4.9], [s * .4, -3.3]], .06, C.gold); brush(g, [[.1, -7], [.6, -7.5], [1.3, -7.3]], .22, C.green); 
}
export function basket(g) { wash(g, [[-1, -.95], [-.85, .1], [.85, .1], [1, -.95]], '#c9782c'); for (let i = 0; i < 4; i++) brush(g, [[-.95 + i * .03, -.8 + i * .24], [0, -.74 + i * .24], [.95 - i * .03, -.8 + i * .24]], .05, C.deep); brush(g, [[-1.05, -.95], [0, -.9], [1.05, -.95]], .13); }
export function boat(g, t) { const h = [[-1.7, 1.05], [-1.35, 2.15], [1.35, 2.15], [1.9, .95]]; wash(g, h, C.rust); wash(g, [[-1.66, 1.2], [-1.58, 1.45], [1.72, 1.42], [1.82, 1.15]], '#fff', 0); brush(g, h, .1); }
export function parasol(g) { brush(g, [[0, 1.1], [0, 2.4]], .05); }
export function net(g) { brush(g, [[-1.6, 0], [0, .28], [1.6, 0]], .08); for (let i = -4; i <= 4; i++) brush(g, [[i * .35, .02], [i * .35 + .2, .24]], .035); for (const s of [-1, 1]) brush(g, [[s * 1.6, -.1], [s * 1.6, .95]], .12, C.green, .8); }
export function bunch(g, t) { [[-.5, -2.6, C.rust], [.5, -2.7, C.lemon], [0, -3.3, C.green]].forEach(([x, y, c], i) => { const d = .06 * Math.sin(t * 1.5 + i); brush(g, [[0, -1.1], [x * .5, -1.8], [x + d, y + .6]], .035); wash(g, ring(x + d, y, .5, .62), c, .16); brush(g, ring(x + d, y, .5, .62, 0, 6.1), .06); }); }

/* ---------- Scenery, painted once per level ---------- */
const NIGHT = { moon: 1, space: 1 };
export const dark = L => !!NIGHT[L.world];
export const ground = L => ({ moon: '#22389a', space: '#22389a', mars: '#f8d3a4', jupiter: '#fbe3a6' })[L.world] || C.glaze;

export function wall(g, w, seed) { // drawn with its foot at y = 0, x from 0 to w.w
  const { w: W, h: H, kind } = w, r = dice(seed + 3);
  const windows = (col, skipTop = 0) => { const n = Math.max(1, Math.round(W / 1.5)); for (let y = -H + .8 + skipTop; y < -1; y += 1.8) for (let i = 0; i < n; i++) { const x = (i + .5) * W / n; if (x < .3) continue; wash(g, rect(x - .27, y, .54, .85), C.ink, 0); wash(g, rect(x - .2, y + .06, .4, .73), '#cfe0f7', 0); for (const s of [-1, 1]) wash(g, rect(x + (s < 0 ? -.55 : .3), y, .25, .85), col, 0); } };
  if (kind === 'church') {
    box(g, 0, -H + 2.7, W, H - 2.7, C.glaze); box(g, .15, -H + 1.9, W - .3, .9, C.lemon); const d = ring(W / 2, -H + 1.95, W / 2 - .25, 1.75, Math.PI, TAU); wash(g, d, C.leaf); brush(g, d, .09); for (const k of [.35, 0, -.35]) brush(g, [[W / 2 + k * 2, -H + 1.9], [W / 2 + k * 1.6, -H + 1], [W / 2, -H + .2]], .06, C.green); brush(g, [[W / 2, -H + .25], [W / 2, -H]], .08);
    wash(g, ring(W / 2, -H + 3.9, .5, .5), C.ink, 0); wash(g, ring(W / 2, -H + 3.9, .38, .38), C.lemon, 0); const D = [[W / 2 - .5, 0], [W / 2 - .5, -1.3], [W / 2, -1.9], [W / 2 + .5, -1.3], [W / 2 + .5, 0]]; wash(g, D, C.rust); brush(g, D, .08);
  } else if (kind === 'arch') { // the road goes under it, on two thin legs behind the lane
    const y = 5 - w.y; g.save(); g.globalAlpha = .35; for (const x of [.1, W - .4]) wash(g, rect(x, 0, .3, w.y), C.mid, 0); g.restore(); box(g, 0, -H, W, H, C.lemon); brush(g, ring(W / 2, 0, W / 2 - .15, .5, Math.PI, TAU), .08); box(g, .5, -H + .55, W - 1, 1.5, '#fff'); wash(g, ring(W / 2, -H + 1.3, .42, .42), C.rust, .1); brush(g, ring(W / 2, -H + 1.3, .42, .42, 0, 6), .06); void y;
  } else if (kind === 'well') { box(g, 0, -H, W, H, '#e3e9f4'); for (let y = -H + .5, k = 0; y < 0; y += .5, k++) { brush(g, [[.05, y], [W - .05, y]], .045, C.mid, .7); brush(g, [[W * (k % 2 ? .35 : .65), y - .48], [W * (k % 2 ? .35 : .65), y - .03]], .045, C.mid, .7); } box(g, -.06, -H, W + .12, .3, C.lemon); }
  else if (kind === 'rock' || kind === 'post') { if (kind === 'post') { box(g, 0, -H, W, H, C.glaze); windows(C.leaf); box(g, -.05, -H, W + .1, .28, C.orange); } else { const n = 6, p = [[0, 0]]; for (let i = 0; i <= n; i++) p.push([r() * .12, -H * i / n]); p[n + 1] = [0, -H]; p.push([W, -H]); for (let i = n - 1; i >= 0; i--) p.push([W - r() * .12, -H * i / n]); wash(g, p, '#df7638', .1); for (let y = -H + .55, i = 0; y < -.3; y += .85, i++) { wash(g, [[.12, y], [W - .13, y - .12], [W - .13, y + .16], [.12, y + .3]], i % 2 ? '#f3b27c' : '#c9562a', 0); } wash(g, rect(-.05, -H, W + .1, .3), '#f8d3a4', 0); brush(g, [...p, p[0]], .08, '#7c2a12'); } }
  else if (kind === 'lander') { const p = [[.35, -H + 1.3], [0, -H + 3], [W, -H + 3], [W - .35, -H + 1.3]]; for (const s of [0, 1]) { brush(g, [[s ? W - .25 : .25, -H + 2.8], [s ? W - .1 : .1, 0]], .14, '#dfe8fb', .8); dot(g, s ? W - .1 : .1, -.06, .3, '#dfe8fb', .1); } wash(g, rect(.15, -H + 2.9, W - .3, H - 4.2), C.lemon); brush(g, [[.15, -H + 2.9], [.15, -1.3], [W - .15, -1.3], [W - .15, -H + 2.9]], .08, '#fff'); wash(g, p, '#e6ecf6'); brush(g, [...p, p[0]], .09, '#fff'); wash(g, rect(.4, -H, W - .8, 1.4), '#e6ecf6'); brush(g, [[.4, -H + 1.3], [.4, -H], [W - .4, -H], [W - .4, -H + 1.3]], .09, '#fff'); dot(g, W / 2, -H + .7, .3, C.ink); }
  else if (kind === 'cloud') { for (let y = 0; y > -H + .6; y -= .8) for (const s of [0, 1]) { const x = s ? W - .62 : .62; dot(g, x, y - .2, .66, '#c26a1d', .62); } for (let y = 0; y > -H + .6; y -= .8) for (const s of [0, 1]) { const x = s ? W - .62 : .62; dot(g, x, y - .2, .58, '#fff', .54); brush(g, ring(x, y - .2, .34, .32, 2.4, 6.6), .06, C.orange); } wash(g, rect(.5, -H + .2, W - 1, H - .2), '#fff', 0); for (let y = -H + 1; y < -.4; y += 1.1) brush(g, ring(W / 2, y, .3, .28, 2.4, 7), .06, C.orange); }
  else if (kind === 'metal') { box(g, 0, -H, W, H, '#dfe8fb', .08, '#fff'); for (let y = -H + .4; y < -.2; y += .9) { dot(g, .2, y, .07, C.mid); dot(g, W - .2, y, .07, C.mid); } brush(g, [[W / 2, -H + .2], [W / 2, -.2]], .1, C.lemon); }
  else if (kind === 'balcony') { box(g, 0, -H, W, H, C.lemon); for (const x of [.3, W - .9]) brush(g, [[x, .02], [x + .1, .5], [x - .25, .9]], .13, C.ink); }
  else { // houses
    const col = { home: C.orange, house: C.lemon, low: '#f7b48a', home2: C.leaf }[kind] || C.lemon, shut = { home: C.green, house: C.green, low: C.ink, home2: C.rust }[kind], roof = kind !== 'low' || H > 4;
    box(g, 0, -H, W, H, col); windows(shut, .35);
    if (roof) { wash(g, rect(-.12, -H, W + .24, .42), C.rust); for (let x = -.12; x < W; x += .4) brush(g, ring(x + .2, -H + .36, .2, .2, Math.PI, TAU, 5), .05, C.deep); brush(g, [[-.15, -H], [W + .15, -H]], .08); }
    else { box(g, -.08, -H, W + .16, .26, '#fff'); for (let x = .3; x < W; x += .55) { brush(g, [[x, -H + .3], [x + .05, -H + .8]], .12, C.green); } }
  }
}
function hillTown(g, x0, x1, base, s, r) { // far away, in pale blue only
  for (let row = 3; row >= 0; row--) for (let x = x0 + (row % 2) * .9; x < x1; x += 1.5 + r() * 1.1) {
    const u = (x - x0) / (x1 - x0), lift = s > 0 ? u : 1 - u, w = 1.5 + r() * .9, h = 1.5 + r() * 1.3, y = base - row * 1.25 * (lift * 1.5) - .1, c = ['#e9f0fb', '#dbe6f8', '#f3f7fd'][Math.floor(r() * 3)];
    if (row && lift < .22 * row) continue; if (r() < .13) { const d = ring(x + w / 2, y - h, w * .4, w * .5, Math.PI, TAU); wash(g, d, '#c9d9f4', 0); brush(g, d, .05, C.pale); }
    wash(g, rect(x, y - h, w, h + .6), c, 0); brush(g, [[x, y + .4], [x, y - h]], .045, C.pale); brush(g, [[x - .08, y - h], [x + w + .08, y - h]], .07, C.pale); brush(g, [[x + w, y - h], [x + w, y + .4]], .045, C.pale);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) wash(g, rect(x + w * (.22 + i * .4), y - h + .3 + j * .7, .2, .34), C.pale, 0);
  }
}
function cloud(g, x, y, s) { for (const [a, b, r] of [[0, 0, .7], [1, -.28, .85], [2, .02, .62]]) dot(g, x + a * s, y + b * s, r * s, C.sky); for (const [a, b, r, p] of [[0, 0, .5, 2.2], [1, -.28, .62, 2.6], [2, .02, .42, 3]]) brush(g, ring(x + a * s, y + b * s, r * s, r * s, p, p + 4.2), .06 * s + .02, C.pale); }
export function sun(g, r = 1.2) {
  for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * TAU / 16); if (i % 2) brush(g, [[r * 1.12, 0], [r * 1.35, r * .1], [r * 1.55, -r * .08], [r * 1.85, .02]], r * .17, C.orange); else { wash(g, [[r * 1.08, -r * .2], [r * 1.75, 0], [r * 1.08, r * .2]], C.lemon, 0); } g.restore(); }
  wash(g, ring(0, 0, r, r, 0, TAU, 28), C.lemon, .1); brush(g, ring(0, 0, r, r, 0, 6.2, 22), .07, C.rust);
  for (const s of [-1, 1]) { brush(g, [[s * r * .52, -r * .2], [s * r * .34, -r * .32], [s * r * .15, -r * .2]], r * .06, C.rust); dot(g, s * r * .33, -r * .13, r * .09, C.rust, r * .06); g.globalAlpha = .7; dot(g, s * r * .55, r * .2, r * .17, C.orange); g.globalAlpha = 1; } brush(g, [[r * .02, -r * .16], [-r * .1, r * .14], [r * .08, r * .18]], r * .06, C.rust); brush(g, [[-r * .32, r * .36], [0, r * .56], [r * .32, r * .36]], r * .09, C.rust);
}
export function lemons(g, flip = 1) { // a branch hanging in from a corner
  g.save(); g.scale(flip, 1); brush(g, [[-.4, -.1], [1.2, .55], [2.6, .5], [3.7, 1]], .1, '#6d4a1c');
  for (const [x, y, a, s] of [[.5, .3, 1.2, 1], [1, .5, -.7, .9], [1.5, .55, .9, 1.1], [2.1, .5, -.6, 1], [2.6, .55, .8, .9], [3.1, .7, -.4, .9], [3.6, .95, .5, .9], [.2, .1, 2.1, .9]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); const l = [[0, 0], [.3, -.2], [.7, -.18], [1, 0], [.7, .18], [.3, .2]]; wash(g, l, x * 10 % 2 > 1 ? C.leaf : C.green, .1); brush(g, [[0, 0], [.5, .02], [1, 0]], .04, C.deep); g.restore(); }
  for (const [x, y, a] of [[1.25, 1.15, 1.5], [2.35, 1.1, 1.8]]) { g.save(); g.translate(x, y); g.rotate(a); const p = [[-.52, 0], [-.36, -.24], [0, -.34], [.36, -.24], [.56, 0], [.36, .24], [0, .34], [-.36, .24]]; wash(g, p, C.lemon, .12); brush(g, [...p, p[0]], .055); dot(g, -.1, -.14, .07, '#fff'); g.restore(); }
  g.restore();
}
const star = (g, x, y, r, col) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, k = i % 2 ? .5 : 1; brush(g, [[x - Math.cos(a) * r * k, y - Math.sin(a) * r * k], [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]], r * .28, col, .05); } };

/* The whole still picture. X from a to b in metres, sky up to `top`, ground at 0. */
export function backdrop(g, L, a, b, top) {
  const r = dice((L.t.length * 97 + (L.seed || 0) * 13 + 5) % 9999 + 1), mid = (a + b) / 2, W = L.world || 'earth';
  g.fillStyle = ground(L); g.fillRect(a - 1, -top - 1, b - a + 2, top + 8);
  if (W === 'earth') {
    cloud(g, 5.2, -top + 3.1, .8); cloud(g, 10.5, -top + 5.2, .62); for (let x = 19; x < b; x += 6) cloud(g, x, -top + 3 + r() * 4, .7); for (let x = -4; x > a; x -= 6) cloud(g, x, -top + 3 + r() * 4, .7);
    if (L.sea) { for (let y = -3.1, i = 0; y < 2; y += .42, i++) for (let x = a - r() * 2; x < b; x += 1.7 + r()) brush(g, [[x, y], [x + .4, y - .13], [x + .85, y], [x + 1.2, y - .1]], .05 + i * .011, i < 4 ? C.pale : i < 8 ? C.mid : C.ink); }
    else { for (let y = -2.6; y < 0; y += .4) for (let x = a - r(); x < b; x += 1.8 + r()) brush(g, [[x, y], [x + .4, y - .1], [x + .9, y]], .05, C.pale); hillTown(g, 5.5, Math.max(b + 1, 17), -.2, 1, r); if (a < -4) hillTown(g, a - 1, -3, -.2, -1, r); }
  } else if (W === 'moon' || W === 'space') {
    for (let i = 0; i < (b - a) * 2.2; i++) star(g, a + r() * (b - a), -top + r() * (top + (W === 'space' ? 2 : -3)), .08 + r() * .2, r() < .25 ? C.lemon : '#cfdcf8');
    const e = [W === 'moon' ? 12 : 4.5, W === 'moon' ? -top + 4.6 : -top + 3.2, W === 'moon' ? 1.7 : 1.5]; g.save(); g.translate(e[0], e[1]); wash(g, ring(0, 0, e[2], e[2], 0, TAU, 28), '#7ea6e8', .2, .4); wash(g, ring(-.4, -.4, .7, .5, 0, TAU, 9), C.leaf, 0); wash(g, ring(.6, .5, .6, .35, 0, TAU, 9), C.leaf, 0); brush(g, [[-1.2, .2], [-.2, .05], [.9, -.2]], .16, '#fff'); brush(g, ring(0, 0, e[2], e[2], 0, 6.1, 20), .08, '#fff'); g.restore();
    if (W === 'moon') { const h = []; for (let x = a - 1; x <= b + 2; x += 2) h.push([x, -1 - 1.3 * Math.abs(Math.sin(x * .33))]); wash(g, [...h, [b + 2, 1], [a - 1, 1]], '#3f59b8', 0); brush(g, h, .09, '#cfdcf8'); }
    else { for (const y of [-top + .4, 0]) { g.fillStyle = '#3f59b8'; g.fillRect(a, y < -2 ? y - 3 : y, b - a, 3); } for (let x = Math.floor(a); x < b; x += 2) { dot(g, x, .5, .1, '#cfdcf8'); } }
  } else if (W === 'mars') {
    g.save(); g.translate(5.6, -top + 2.8); g.globalAlpha = .75; sun(g, .55); g.restore(); const h = []; for (let x = a - 1; x <= b + 2; x += 1.5) h.push([x, -1.4 - 4.2 * Math.exp(-(((x - 11) / 3.6) ** 2)) - .5 * Math.sin(x)]); wash(g, [...h, [b + 2, 1], [a - 1, 1]], '#f0aa68', 0); brush(g, h, .08, '#c9682f');
    for (let i = 0; i < 22; i++) { const x = a + r() * (b - a), y = -top + r() * top * .8; brush(g, [[x, y], [x + 1, y - .18], [x + 2, y + .08]], .06, '#eda263'); }
  } else {
    for (let y = -top, i = 0; y < 0; y += 1.15, i++) { const c = ['#f6cf80', '#fdf0cc', '#efb060', '#fae0a4'][i % 4], p = []; for (let x = a - 1; x <= b + 1; x += 1.2) p.push([x, y + .22 * Math.sin(x * .8 + i * 2)]); wash(g, [...p, [b + 1, y + 1.7], [a - 1, y + 1.7]], c, 0); brush(g, p, .06, '#d98f3c'); }
    const e = ring(11, -top + 4.4, 2, 1, 0, TAU, 24); wash(g, e, '#d95f2a'); brush(g, ring(11, -top + 4.4, 2, 1, 0, 6), .1, '#8d2f12'); brush(g, ring(11, -top + 4.4, 1.3, .55, 0, 5.4), .1, '#f8c9a0');
  }
}
/* The band of tiles along the bottom. One full pattern is one big tile long. */
export function band(g, L, a, b, tile) {
  if (L.sea) return; const H = 3, s = tile / 2, n = dark(L), base = n ? '#f5f9f9' : { mars: '#c9562a', jupiter: '#fff' }[L.world] || C.lemon, line = L.world === 'mars' ? '#7c2a12' : C.ink;
  g.fillStyle = base; g.fillRect(a, 0, b - a, H);
  for (let x = Math.floor(a / s) * s; x < b; x += s) { const m = x + s / 2, y = .62 * Math.max(1, s * .8), q = s * .44; wash(g, [[m - q, y], [m, y - q * .9], [m + q, y], [m, y + q * .9]], (Math.round(x / s) & 1) ? C.ink : C.green, 0); wash(g, [[m - q * .5, y], [m, y - q * .45], [m + q * .5, y], [m, y + q * .45]], '#fff', 0); dot(g, x, y - q * .55, s * .07, C.rust); dot(g, x, y + q * .55, s * .07, C.rust); }
  brush(g, [[a - 1, 0], [(a + b) / 2, .03], [b + 1, 0]], .14, line, .9);
}
