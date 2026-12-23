/* All drawing. Everything is in metres; the caller scales the canvas. */
import { CELL, HALF, noise, bagVolume } from './engine.js';
export const INK = '#3a1440', M = 12;
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const WATER = [[-1, '#a6f5e2'], [12, '#4fd3cd'], [28, '#1e9fb9'], [46, '#1a6499'], [64, '#1d3f7c'], [90, '#1a2759']];
const ROCK = ['#ffb09b', '#ff9a8c', '#fb8482', '#ee6c7c', '#d95a7f', '#bd4c81', '#9c3f7c', '#7a3372', '#5c2963', '#472253'];
function rand(seed) { let s = seed * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const blob = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

/* ---------- Outline of a grid of heights, as smooth closed curves ---------- */
export function outline(nx, ny, val, x0, y0, cell) {
  const next = new Map(), v = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? -1 : val(i, j) || 1e-4, pts = new Map();
  const edge = (i, j, side) => { // crossing on the top (0) or left (1) edge of a square, shared with its neighbour
    const key = (j + 2) * (nx + 4) * 2 + (i + 2) * 2 + side; if (!pts.has(key)) { const a = v(i, j), b = side ? v(i, j + 1) : v(i + 1, j), t = a / (a - b); pts.set(key, [x0 + (i + (side ? 0 : t)) * cell, y0 + (j + (side ? t : 0)) * cell]); } return key;
  };
  for (let j = -1; j < ny; j++) for (let i = -1; i < nx; i++) {
    const a = v(i, j) > 0, b = v(i + 1, j) > 0, c = v(i + 1, j + 1) > 0, d = v(i, j + 1) > 0, k = a | b << 1 | c << 2 | d << 3; if (!k || k === 15) continue;
    const T = () => edge(i, j, 0), R = () => edge(i + 1, j, 1), B = () => edge(i, j + 1, 0), L = () => edge(i, j, 1), go = (p, q) => next.set(p, q);
    if (a && !d) go(R0(k, 'L', T, R, B, L), L()); if (b && !a) go(R0(k, 'T', T, R, B, L), T()); if (c && !b) go(R0(k, 'R', T, R, B, L), R()); if (d && !c) go(R0(k, 'B', T, R, B, L), B());
  }
  const loops = []; while (next.size) { const first = next.keys().next().value, loop = []; let at = first; while (next.has(at)) { loop.push(pts.get(at)); const to = next.get(at); next.delete(at); at = to; } if (loop.length > 5) loops.push(loop); }
  const path = new Path2D();
  for (const l of loops) { const n = l.length, mid = i => [(l[i][0] + l[(i + 1) % n][0]) / 2, (l[i][1] + l[(i + 1) % n][1]) / 2]; path.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) path.quadraticCurveTo(...l[i], ...mid(i)); path.closePath(); }
  return { path, loops };
}
/* For a boundary line that ends on one side of a square, the side it came in from: walk round the open corners. */
function R0(k, end, T, R, B, L) {
  const open = [k & 1, k & 2, k & 4, k & 8], first = { L: 0, T: 1, R: 2, B: 3 }[end], leave = [T, R, B, L]; let i = first;
  while (open[(i + 1) % 4]) i = (i + 1) % 4; return leave[i]();
}

/* ---------- The rock, painted once per level ---------- */
const FOSSILS = [
  c => { c.beginPath(); for (let a = 0; a < TAU * 2.6; a += .15) c.lineTo(Math.cos(a) * a * .12, Math.sin(a) * a * .12); c.stroke(); for (let a = TAU * 1.6; a < TAU * 2.6; a += .35) { c.beginPath(); c.moveTo(Math.cos(a) * (a - TAU) * .13, Math.sin(a) * (a - TAU) * .13); c.lineTo(Math.cos(a) * a * .115, Math.sin(a) * a * .115); c.stroke(); } },
  c => { c.beginPath(); c.moveTo(-2, 0); c.lineTo(1.4, 0); c.moveTo(-2, 0); c.lineTo(-2.8, -.8); c.moveTo(-2, 0); c.lineTo(-2.8, .8); for (let x = -1.4; x < 1.2; x += .45) { const h = .95 - Math.abs(x) * .3; c.moveTo(x - .3, -h); c.lineTo(x, 0); c.lineTo(x - .3, h); } c.stroke(); c.beginPath(); c.moveTo(1.3, -.8); c.quadraticCurveTo(2.9, -.5, 2.9, .1); c.quadraticCurveTo(2.2, .8, 1.3, .7); c.closePath(); c.moveTo(2.25, -.1); c.arc(2.1, -.1, .15, 0, TAU); c.stroke(); },
  c => { c.beginPath(); c.ellipse(0, 0, 1, 1.5, 0, 0, TAU); c.moveTo(-.35, -.7); c.lineTo(-.3, 1.35); c.moveTo(.35, -.7); c.lineTo(.3, 1.35); for (let y = -.6; y < 1.3; y += .32) { c.moveTo(-.93, y); c.lineTo(.93, y); } c.moveTo(-1, -.3); c.quadraticCurveTo(0, -1.1, 1, -.3); c.stroke(); },
  c => { c.lineWidth = .42; c.beginPath(); c.moveTo(-1.4, 0); c.lineTo(1.4, 0); c.stroke(); for (const [x, y] of [[-1.6, -.3], [-1.6, .3], [1.6, -.3], [1.6, .3]]) blob(c, x, y, .42); },
  c => { c.beginPath(); c.moveTo(-1.8, -.9); c.quadraticCurveTo(-.6, -1.9, .8, -.8); c.lineTo(2.9, -.2); c.lineTo(2.8, .5); c.lineTo(.4, .5); c.lineTo(-.6, 1.3); c.lineTo(-1.9, .5); c.closePath(); c.moveTo(.1, -.5); c.arc(-.3, -.5, .4, 0, TAU); for (let x = .8; x < 2.7; x += .4) { c.moveTo(x, .5); c.lineTo(x + .18, .95); c.lineTo(x + .36, .5); } c.stroke(); },
];
const CORAL = [
  (c, h, r) => { c.lineCap = 'round'; const arm = (x, y, a, l, w) => { if (l < .28) return; const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); arm(X, Y, a - .3 - r() * .4, l * .72, w * .75); arm(X, Y, a + .3 + r() * .4, l * .72, w * .75); }; arm(0, .3, 0, h * .42, h * .15); },
  (c, h) => { for (const [x, k] of [[-.5, .7], [0, 1], [.5, .6]]) { c.lineWidth = h * .24; c.lineCap = 'round'; c.beginPath(); c.moveTo(x * h * .55, .3); c.lineTo(x * h * .75, -h * k * .8); c.stroke(); } },
  (c, h) => { c.beginPath(); c.ellipse(0, .2, h * .75, h * .6, 0, Math.PI, TAU); c.fill(); c.globalAlpha = .35; c.strokeStyle = INK; c.lineWidth = .09; for (const k of [.25, .5]) { c.beginPath(); c.ellipse(0, .2, h * k, h * .6, 0, Math.PI, TAU); c.stroke(); } },
];
const strata = (x, k) => (noise(x * .045 + k * 7, k * 3.1) - .5) * 9 + (noise(x * .2, k * 9) - .5) * 1.6;

export function Cave(level, field, scale, seed) {
  const { w, y0, y1 } = level, W = w + 2 * M, H = y1 - y0 + 2 * M; scale = Math.min(scale, Math.sqrt(9e6 / (W * H)));
  const el = document.createElement('canvas'); el.width = Math.ceil(W * scale); el.height = Math.ceil(H * scale);
  const c = el.getContext('2d'), r = rand(seed + 1); c.setTransform(scale, 0, 0, scale, M * scale, (M - y0) * scale);
  c.fillStyle = ROCK[0]; c.fillRect(-M, y0 - M, W, H);
  for (let k = 1; k < 20; k++) {
    const y = -8 + k * 4.7, fill = ROCK[clamp(Math.floor(k / 1.9), 0, 9)], edge = () => { c.beginPath(); for (let x = -M; x <= w + M; x += 1.5) c.lineTo(x, y + strata(x, k)); }; if (y > y1 + M + 6) break;
    edge(); c.lineTo(w + M, y1 + M); c.lineTo(-M, y1 + M); c.fillStyle = fill; c.fill();
    c.globalAlpha = k % 2 ? .18 : .1; c.fillStyle = k % 2 ? '#fff' : INK; c.fill(); c.globalAlpha = .35; edge(); c.strokeStyle = k % 2 ? '#ffe3d3' : INK; c.lineWidth = .14; c.stroke(); c.globalAlpha = 1;
  }
  c.fillStyle = INK; c.globalAlpha = .13; for (let n = 0; n < W * H / 9; n++) { const x = r() * W - M, y = r() * H + y0 - M; c.beginPath(); c.ellipse(x, y, .1 + r() * .25, .08 + r() * .1, 0, 0, TAU); c.fill(); } c.globalAlpha = 1;
  const { path, loops } = outline(field.nx, field.ny, (i, j) => field.d[j * field.nx + i], 0, y0, CELL);
  /* fossils, wherever there is room for them */
  const used = []; for (let n = 0; n < 900 && used.length < 16; n++) {
    const x = r() * (w + 12) - 6, y = r() * (y1 - y0 + 10) + y0 - 5; if ((level.sea && y < 4) || used.some(p => Math.hypot(p[0] - x, p[1] - y) < 13)) continue;
    const inside = x > 0 && x < w && y > y0 && y < y1; if (inside && field.at(x, y) > -4) continue;
    used.push([x, y]); c.save(); c.translate(x, y); c.rotate((r() - .5) * 2.4); const k = 1 + r() * .5; c.scale(k, k); c.strokeStyle = c.fillStyle = '#fff0dc'; c.globalAlpha = .62; c.lineWidth = .17; c.lineJoin = c.lineCap = 'round'; FOSSILS[(used.length + seed) % 5](c); c.restore();
  }
  /* corals and kelp grow where the floor faces up */
  const floor = [], kelp = []; for (const l of loops) for (let i = 3; i < l.length - 3; i += 3) { const [x, y] = l[i], a = l[i - 3], b = l[i + 3]; if (y > (level.sea ? 1.5 : -99) && Math.abs(a[1] - b[1]) < Math.abs(a[0] - b[0]) * .8 && field.at(x, y - 1.5) > .8) floor.push([x, y]); }
  const colours = ['#ffe07a', '#fff4e6', '#ff4f7b', '#8df0d2', '#ff9d3c', '#c79bff']; let last = -9;
  c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = 'rgba(58,20,64,.42)'; c.stroke(path); c.lineWidth = 1.1; c.strokeStyle = '#ffd9c2'; c.stroke(path);
  c.globalCompositeOperation = 'destination-out'; c.fill(path); if (level.sea) c.fillRect(-M, y0 - M, W, -2.5 - y0 + M); c.globalCompositeOperation = 'source-over';
  for (const [x, y] of floor) { if (Math.abs(x - last) < 1.6 || r() < .35 || (level.cargo || []).some(q => Math.abs(q[1] - x) < 3.5)) continue; last = x; if (r() < .25) { kelp.push([x, y, 2.2 + r() * 2.2, r() * 6]); continue; }
    c.save(); c.translate(x, y); c.rotate((r() - .5) * .3); c.fillStyle = c.strokeStyle = colours[Math.floor(r() * 6)]; CORAL[Math.floor(r() * 3)](c, 1 + r() * 1.1, r); c.restore(); }
  if (level.sea) for (let x = -M + 3; x < w + M; x += 4 + r() * 6) { // palms on the shore
    if (x > 0 && x < w && field.at(x, -1) > -1.2) continue; const h = 3.5 + r() * 3, lean = (r() - .5) * 2; c.strokeStyle = '#8a3f63'; c.lineWidth = .4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, -2.2); c.quadraticCurveTo(x, -2 - h * .6, x + lean, -2.2 - h); c.stroke();
    c.strokeStyle = '#17876f'; c.lineWidth = .45; for (const a of [-2.7, -2.1, -1, -.4, .1, 3.1]) { c.beginPath(); c.moveTo(x + lean, -2.2 - h); c.quadraticCurveTo(x + lean + Math.cos(a) * 1.4, -2.9 - h + Math.sin(a) * .9, x + lean + Math.cos(a) * 2.3, -1.8 - h + Math.sin(a) * .5); c.stroke(); }
  }
  /* far walls behind the water, in two depths */
  const far = [0, 1].map(n => { const g = 1.5, nx = Math.ceil(W / g) + 1, ny = Math.ceil(H / g) + 1; return outline(nx, ny, (i, j) => noise(i * g * (.075 + n * .03) + seed * 5 + n * 40, j * g * .05 + n * 9 + seed) - .52 - (level.sea && j * g < M - y0 + 7 ? 1 : 0), -M, y0 - M, g).path; });
  return { el, scale, kelp, far, W, H };
}

/* ---------- Water ---------- */
export function water(c, level, cave, cam, t) { // cam: x, y, half width, half height in metres
  const { y0, y1 } = level, top = cam.y - cam.h, L = cam.x - cam.w, g = c.createLinearGradient(0, WATER[0][0], 0, WATER[5][0]);
  for (const [y, col] of WATER) g.addColorStop((y + 1) / 91, col); c.fillStyle = g; c.fillRect(L, top, cam.w * 2, cam.h * 2);
  for (let i = 0; i < 2; i++) { const k = i ? .12 : .25; c.save(); c.translate((cam.x - level.w / 2) * k, (cam.y - (y0 + y1) / 2) * k); c.fillStyle = i ? 'rgba(20,40,110,.2)' : 'rgba(20,60,120,.13)'; c.fill(cave.far[i]); c.restore(); }
  (level.layers || []).forEach(([y, d], i) => {
    const to = level.layers[i + 1]?.[0] ?? y1 + M; if (d <= 1.001) { c.fillStyle = 'rgba(214,255,150,.34)'; c.fillRect(L, y0 - M, cam.w * 2, to - y0 + M); }
    if (d > 1.03) { c.fillStyle = d > 1.1 ? 'rgba(88,20,120,.5)' : 'rgba(70,40,150,.34)'; c.fillRect(L, y, cam.w * 2, to - y); }
  });
  if (level.sea) { c.save(); c.globalAlpha = .13; c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const x = i * 11 - 6 + Math.sin(t * .2 + i) * 2, w = 2 + i % 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w * 2.2 - 9, 26); c.lineTo(x - 10, 26); c.fill(); } c.restore(); }
  c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 46; i++) { const u = noise(i, 3.5) * 997, v = noise(i, 8.5) * 991, x = L + ((u - L * .9 + t * .25) % (cam.w * 2) + cam.w * 2) % (cam.w * 2), y = top + ((v - top * .9 - t * .15) % (cam.h * 2) + cam.h * 2) % (cam.h * 2); c.beginPath(); c.arc(x, y, .05 + (i % 4) * .025, 0, TAU); c.fill(); }
}
const surface = (c, a, b, y, t, col, w = .22) => { c.beginPath(); for (let x = a; x <= b + .5; x += .7) c.lineTo(x, y + Math.sin(x * .9 + t * 1.6) * .13 + Math.sin(x * .37 - t) * .1); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
export function air(c, level, cam, t) { // sky, air pockets and the lines between waters
  const L = cam.x - cam.w, R = cam.x + cam.w;
  if (level.sea) {
    const g = c.createLinearGradient(0, -26, 0, 0); g.addColorStop(0, '#ffd98f'); g.addColorStop(1, '#fff3d0'); c.fillStyle = g; c.fillRect(L, -60, cam.w * 2, 60); c.fillStyle = '#fff'; blob(c, 44, -9, 3);
    for (const [x, y, k] of [[8, -10, 1], [60, -7, 1.3], [92, -11, 1], [124, -8, 1.2]]) { const X = x + Math.sin(t * .05 + x) * 3; c.beginPath(); c.roundRect(X - 4 * k, y, 8 * k, 1.1, .55); c.roundRect(X - 2 * k, y - .9, 5 * k, 1.1, .55); c.fill(); }
    surface(c, L, R, 0, t, '#fff');
  }
  for (const [a, b, y] of level.pockets || []) { c.fillStyle = '#ffe9c4'; c.fillRect(a, y - 14, b - a, 14); surface(c, a, b, y, t, '#fff'); }
  (level.layers || []).slice(1).forEach(([y, d]) => { surface(c, L, R, y, t, d > 1.1 ? '#e6b8ff' : 'rgba(255,255,255,.75)', .2); surface(c, L, R, y + .55, t + 2, 'rgba(255,255,255,.28)', .14); });
}
export function kelp(c, cave, t) { c.lineCap = 'round'; for (const [x, y, h, p] of cave.kelp) for (const k of [-.4, .3]) { c.strokeStyle = k < 0 ? '#0f8a78' : '#26b48e'; c.lineWidth = .32; c.beginPath(); c.moveTo(x + k, y + .4); const s = Math.sin(t * .9 + p + k * 2) * .6; c.bezierCurveTo(x + k + s * .4, y - h * .3, x + k - s, y - h * .7, x + k + s, y - h * (1 + k * .3)); c.stroke(); } }

/* ---------- Animals ---------- */
export function fish(c, x, y, dir, t, col) { c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = col; const w = Math.sin(t * 9 + x) * .12; c.beginPath(); c.ellipse(0, 0, .55, .27, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-.4, 0); c.lineTo(-.85, -.28 + w); c.lineTo(-.85, .28 + w); c.fill(); c.fillStyle = INK; blob(c, .32, -.05, .06); c.restore(); }
const ANIMAL = {
  turtle(c, t) {
    const f = Math.sin(t * 1.6) * .35; c.fillStyle = '#8bd66a'; for (const [x, y, a, k] of [[1.2, .5, .9 + f, 1.7], [-1.5, .5, 2.2 - f, 1.1]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(k / 2, 0, k * .62, .36, 0, 0, TAU); c.fill(); c.restore(); }
    c.beginPath(); c.ellipse(2.5, -.25, .8, .58, -.15, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-2, .1); c.lineTo(-2.7, .4); c.lineTo(-1.9, .5); c.fill(); c.fillStyle = '#fff1c9'; c.beginPath(); c.ellipse(0, .3, 1.9, .55, 0, 0, TAU); c.fill();
    c.fillStyle = '#e8842c'; c.beginPath(); c.moveTo(-2.2, .35); c.quadraticCurveTo(-1.6, -1.5, .2, -1.5); c.quadraticCurveTo(1.9, -1.4, 2.1, .35); c.closePath(); c.fill(); c.strokeStyle = '#ffd37a'; c.lineWidth = .15; c.beginPath(); c.moveTo(-1.1, .3); c.lineTo(-.7, -.6); c.lineTo(.7, -.6); c.lineTo(1.1, .3); c.moveTo(-.7, -.6); c.lineTo(-1, -1.1); c.moveTo(.7, -.6); c.lineTo(1, -1.2); c.stroke();
    c.fillStyle = INK; blob(c, 2.75, -.38, .12); c.strokeStyle = INK; c.lineWidth = .08; c.beginPath(); c.arc(2.8, -.15, .25, .2, 1.4); c.stroke();
  },
  octopus(c, t) {
    c.strokeStyle = '#ff6a4d'; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .5, s = Math.sin(t * 1.5 + i) * .35; c.lineWidth = .42; c.beginPath(); c.moveTo(x * .8, .5); c.bezierCurveTo(x * 1.2, 1.2, x * 1.9 + s, 1.3, x * 2 + s, 2); c.quadraticCurveTo(x * 2 + s, 2.4, x * 2.3 + s * 1.6 + Math.sign(x) * .3, 2.2); c.stroke(); }
    c.fillStyle = '#ff6a4d'; c.beginPath(); c.moveTo(-1.2, .7); c.bezierCurveTo(-2, -2.6, 2, -2.6, 1.2, .7); c.quadraticCurveTo(0, 1.3, -1.2, .7); c.fill(); c.fillStyle = '#ffa587'; blob(c, -.7, -1.1, .2); blob(c, -.3, -1.45, .13); blob(c, .6, -1.35, .16);
    c.fillStyle = '#fff'; blob(c, -.45, -.15, .36); blob(c, .45, -.15, .36); c.fillStyle = INK; blob(c, -.38, -.12, .18); blob(c, .38, -.12, .18); c.strokeStyle = INK; c.lineWidth = .09; c.beginPath(); c.arc(0, .3, .25, .3, 2.8); c.stroke();
  },
  seahorse(c, t) {
    c.translate(0, Math.sin(t * 1.3) * .2); c.lineCap = 'round'; c.strokeStyle = '#ffd23f'; c.lineWidth = 1; c.beginPath(); c.moveTo(-.2, -1.1); c.bezierCurveTo(-1.1, -.3, .5, .5, -.1, 1.4); c.stroke(); c.lineWidth = .55; c.beginPath(); c.moveTo(-.1, 1.4); c.bezierCurveTo(-.4, 2.3, -1.5, 2.2, -1.2, 1.5); c.stroke();
    c.fillStyle = '#ff9d3c'; c.beginPath(); c.moveTo(.5, -.1); c.quadraticCurveTo(1.5, -.4 + Math.sin(t * 14) * .2, 1.2, .7); c.lineTo(.4, .6); c.fill(); c.fillStyle = '#ffd23f'; blob(c, -.35, -1.6, .72); c.beginPath(); c.roundRect(-2, -1.75, 1.5, .42, .2); c.fill();
    c.strokeStyle = '#ff9d3c'; c.lineWidth = .22; for (const [x, y] of [[-.7, -2.35], [-.25, -2.5], [.2, -2.25]]) { c.beginPath(); c.moveTo(x * .6, -2); c.lineTo(x, y); c.stroke(); } c.lineWidth = .11; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-.65 + i * .12, -.6 + i * .5); c.lineTo(.15 + i * .06, -.5 + i * .5); c.stroke(); } c.fillStyle = '#fff'; blob(c, -.5, -1.7, .26); c.fillStyle = INK; blob(c, -.56, -1.7, .14);
  },
};
export function animal(c, who, x, y, face, t) { c.save(); c.translate(x, y); if (who === 'turtle') c.scale(face, 1); else if (who === 'seahorse') c.scale(-face, 1); ANIMAL[who](c, t); c.restore(); }

/* ---------- Things to find ---------- */
export function pearl(c, x, y, t) { c.save(); c.translate(x, y + Math.sin(t * 2 + x) * .12); c.fillStyle = 'rgba(255,255,255,.2)'; blob(c, 0, 0, 1.15 + Math.sin(t * 3 + x) * .1); c.fillStyle = '#ffd9e6'; blob(c, 0, 0, .68); c.fillStyle = '#fff'; blob(c, -.08, -.08, .54); c.fillStyle = '#ffc3da'; c.beginPath(); c.arc(0, 0, .5, .3, 1.7); c.fill(); c.restore(); }
export function ring(c, o, t) { c.save(); c.translate(o.x, o.y); c.strokeStyle = o.got ? 'rgba(255,255,255,.25)' : '#fff'; c.lineWidth = .22; c.setLineDash([1.1, .75]); c.lineDashOffset = -t * .6; c.beginPath(); c.arc(0, 0, 4.2, 0, TAU); c.stroke(); c.setLineDash([]); if (o.t && !o.got) { c.strokeStyle = '#ffe14d'; c.lineWidth = .55; c.beginPath(); c.arc(0, 0, 4.2, -Math.PI / 2, -Math.PI / 2 + TAU * o.t / o.secs); c.stroke(); } c.restore(); }
export function cargo(c, kind, x, y, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.lineJoin = 'round';
  if (kind === 'iron') { c.fillStyle = '#5a5f78'; c.beginPath(); c.roundRect(-1, -.35, 2, 1.1, .12); c.fill(); c.fillStyle = '#787f9c'; c.beginPath(); c.moveTo(-1, -.3); c.quadraticCurveTo(-1, -.8, -.5, -.8); c.lineTo(.5, -.8); c.quadraticCurveTo(1, -.8, 1, -.3); c.fill(); c.fillStyle = '#ffcf4a'; c.fillRect(-.65, -.8, .22, 1.55); c.fillRect(.43, -.8, .22, 1.55); c.fillRect(-.2, -.45, .4, .4); }
  if (kind === 'anchor') { c.strokeStyle = '#4b4f69'; c.lineWidth = .36; c.lineCap = 'round'; c.beginPath(); c.arc(0, -.85, .25, 0, TAU); c.moveTo(0, -.6); c.lineTo(0, .9); c.moveTo(-.65, -.25); c.lineTo(.65, -.25); c.moveTo(-1.15, .15); c.quadraticCurveTo(-.95, .95, 0, .95); c.quadraticCurveTo(.95, .95, 1.15, .15); c.stroke(); }
  if (kind === 'barrel') { c.fillStyle = '#ff9d3c'; c.beginPath(); c.moveTo(-1, -.75); c.quadraticCurveTo(0, -1.02, 1, -.75); c.quadraticCurveTo(1.3, 0, 1, .75); c.quadraticCurveTo(0, 1.02, -1, .75); c.quadraticCurveTo(-1.3, 0, -1, -.75); c.fill(); c.strokeStyle = '#fff3df'; c.lineWidth = .2; for (const k of [-.6, .6]) { c.beginPath(); c.moveTo(k, -.88); c.quadraticCurveTo(k * 1.35, 0, k, .88); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-.45, -.6, .9, .22); }
  c.restore();
}
export function dock(c, x, y, floor, ready, t) {
  c.save(); c.translate(x, y); c.fillStyle = '#c9b6d8'; for (const k of [-3.6, 3.6]) c.fillRect(k - .3, 2.6, .6, Math.max(0, floor - y - 2.2));
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-5.2, -3.1, 10.4, 6, 2.6); c.fill(); c.fillStyle = '#e7d9ee'; c.beginPath(); c.roundRect(-5.2, 1.7, 10.4, 1.2, [0, 0, 1.2, 1.2]); c.fill(); c.fillStyle = '#ff4f7b'; c.fillRect(-4.8, -2.35, 9.6, .3);
  c.fillStyle = ready ? '#ffe9a6' : '#56407a'; c.beginPath(); c.roundRect(-4.4, -1.85, 8.8, 3.7, 1.5); c.fill(); c.fillStyle = ready ? '#fff6d3' : '#6b5490'; for (let i = -1; i < 2; i++) { c.beginPath(); c.roundRect(i * 2.6 - .8, -1.4, 1.6, .5, .25); c.fill(); }
  c.fillStyle = INK; c.fillRect(-.12, -4, .24, 1); const on = ready && t % 1 < .6; c.fillStyle = on ? '#8dff9d' : ready ? '#2faa55' : '#ff4f7b'; blob(c, 0, -4.1, .42); if (on) { c.globalAlpha = .25; blob(c, 0, -4.1, 1.2); }
  c.restore();
}

/* ---------- The submarine and its captain ---------- */
export function sub(c, s, t, look) { // look: face (-1..1, eased turn), tilt, prop angle, mood
  const L = s.level.sub, up = s.tower * .4, bag = bagVolume(s);
  c.save(); c.translate(s.x, s.y); c.rotate(look.tilt); 
  for (const k of s.held) { const x = k.ox * look.face, y = k.oy; if (k.kind !== 'barrel') { c.strokeStyle = INK; c.lineWidth = .16; c.beginPath(); c.moveTo(x - .5, HALF - .2); c.lineTo(x, y - .7); c.lineTo(x + .5, HALF - .2); c.stroke(); } cargo(c, k.kind, x, y); }
  if (L.bag) {
    const r = Math.max(.42, Math.cbrt(3 * bag / 4 / Math.PI) * 1.22), y = -3.1 - r * .4, x = .3 * look.face; c.strokeStyle = '#fff'; c.lineWidth = .1; c.beginPath(); for (const k of [-.7, 0, .7]) { c.moveTo(x + k * r, y + r * .5); c.lineTo(x + k * .4, -1.6); } c.stroke();
    c.save(); c.translate(x, y); c.fillStyle = '#ff4f7b'; c.beginPath(); c.ellipse(0, 0, r, r * 1.08, 0, 0, TAU); c.fill(); c.clip(); c.fillStyle = '#fff'; for (const k of [-.62, 0, .62]) { c.beginPath(); c.ellipse(k * r, 0, r * .15, r * 1.1, 0, 0, TAU); c.fill(); } c.fillStyle = 'rgba(58,20,64,.2)'; c.beginPath(); c.ellipse(-.1 * r, .95 * r, r * 1.1, r * .6, 0, 0, TAU); c.fill(); c.restore();
  }
  c.scale(look.face || .01, 1);
  /* propeller and fins */
  c.fillStyle = '#ff9d3c'; const q = Math.abs(Math.cos(look.prop)) * .95 + .12; c.beginPath(); c.ellipse(-3.25, 0, .16, q, 0, 0, TAU); c.fill(); c.fillStyle = INK; c.fillRect(-3.35, -.13, .6, .26);
  c.fillStyle = '#e2a800'; c.beginPath(); c.moveTo(-1.9, -.7); c.lineTo(-3.05, -1.5); c.lineTo(-2.9, 0); c.lineTo(-3.05, 1.5); c.lineTo(-1.9, .7); c.fill();
  /* tower: slides out to take up more room */
  if (L.tower) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-.75, -1.95 - up, 2.1, 1.4 + up, .3); c.fill(); c.fillStyle = '#ff4f7b'; for (let y = 0; y < 5; y++) { const Y = -1.55 - up + y * .5; if (Y < -1.35) c.fillRect(-.75, Y, 2.1, .16); } }
  c.fillStyle = '#e2a800'; c.beginPath(); c.roundRect(-.95, L.tower ? -1.5 : -2.05, 2.5, 1.4, .35); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(-.95, L.tower ? -1.5 : -2.05, 1.9, 1.4, .35); c.fill();
  c.strokeStyle = INK; c.lineWidth = .15; c.lineCap = 'round'; const py = L.tower ? -1.95 - up : -2.05; if (!L.bag) { c.beginPath(); c.moveTo(.3, py); c.lineTo(.3, py - .75); c.lineTo(.75, py - .75); c.stroke(); }
  /* hull */
  const hull = () => { c.beginPath(); c.moveTo(-2.7, 0); c.bezierCurveTo(-2.7, -1.1, -1.5, -1.3, 0, -1.3); c.bezierCurveTo(1.9, -1.3, 2.95, -.95, 2.95, 0); c.bezierCurveTo(2.95, .95, 1.9, 1.3, 0, 1.3); c.bezierCurveTo(-1.5, 1.3, -2.7, 1.1, -2.7, 0); };
  hull(); c.fillStyle = '#ffd23f'; c.fill(); c.save(); hull(); c.clip(); c.fillStyle = '#f0b400'; c.beginPath(); c.ellipse(.1, 1.75, 3.4, 1.35, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.roundRect(-1.7, -1.07, 2.6, .2, .1); c.fill();
  /* window into the tank: a piston with water above it */
  if (L.tank) { const h = 1.15, f = s.tank / L.tank[0]; c.fillStyle = INK; c.beginPath(); c.roundRect(-2.05, -.62, 2.5, h + .2, .2); c.fill(); c.fillStyle = '#ffe9c4'; c.fillRect(-1.95, -.52, 2.3, h); c.fillStyle = '#1fb1cf'; c.fillRect(-1.95, -.52, 2.3, h * f); c.fillStyle = '#ff4f7b'; c.fillRect(-1.95, -.6 + h * f, 2.3, .16); c.fillRect(-.88, -.5 + h * f, .16, h * (1 - f)); }
  else { c.fillStyle = INK; for (const x of [-1.7, -.8, .1]) blob(c, x, 0, .36); c.fillStyle = '#ffe9c4'; for (const x of [-1.7, -.8, .1]) blob(c, x, 0, .25); }
  c.restore();
  /* the captain, an otter behind glass */
  c.fillStyle = INK; blob(c, 1.72, -.05, 1.02); c.fillStyle = '#c9f7ef'; blob(c, 1.72, -.05, .88); c.save(); c.beginPath(); c.arc(1.72, -.05, .88, 0, TAU); c.clip(); c.translate(1.72, .12 + clamp(s.vy * .06, -.12, .12));
  c.fillStyle = '#6e3826'; blob(c, -.6, -.3, .14); blob(c, .6, -.3, .14); c.fillStyle = '#8a4b33'; c.beginPath(); c.ellipse(0, 0, .7, .55, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, 1, .7, .55, 0, 0, TAU); c.fill(); c.fillStyle = '#f7dcb8'; c.beginPath(); c.ellipse(.04, .19, .46, .29, 0, 0, TAU); c.fill();
  c.fillStyle = INK; const e = clamp(s.vy * .06, -.08, .08), blink = t % 4.1 < .13; for (const x of [-.24, .3]) { if (blink) c.fillRect(x - .1, -.12, .2, .05); else { blob(c, x, -.12 + e, .1); c.fillStyle = '#fff'; blob(c, x + .03, -.15 + e, .035); c.fillStyle = INK; } } c.beginPath(); c.ellipse(.05, .08, .13, .09, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(58,20,64,.6)'; c.lineWidth = .035; c.beginPath(); for (const k of [-1, 1]) for (const q of [-.06, .08]) { c.moveTo(.05 + k * .25, .2 + q * .5); c.lineTo(.05 + k * .66, .16 + q * 2); } c.stroke(); c.strokeStyle = INK; c.lineWidth = .06; c.beginPath(); if (look.mood > 0) c.arc(.05, .2, .17, .2, 2.9); else if (look.mood < 0) { c.arc(.05, .4, .13, 3.5, 5.9); } else { c.moveTo(-.07, .3); c.quadraticCurveTo(.05, .36, .17, .3); } c.stroke(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .1; c.beginPath(); c.arc(1.72, -.05, .7, -2.7, -1.9); c.stroke();
  c.fillStyle = '#fff'; blob(c, 2.55, .82, .24); c.restore();
}
export function beam(c, s, look) { const k = clamp((s.y - 14) / 30, 0, 1) * .34, f = look.face; if (k <= 0) return; const x = s.x + 2.6 * f, y = s.y + .8, g = c.createLinearGradient(x, 0, x + 17 * f, 0); g.addColorStop(0, `rgba(255,244,190,${k})`); g.addColorStop(1, 'rgba(255,244,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - .15); c.lineTo(x + 17 * f, y - 4); c.lineTo(x + 17 * f, y + 6); c.lineTo(x, y + .2); c.fill(); }

/* Two arrows, weight down and buoyancy up. They leave out the first 17 tonnes so that small differences show. */
export function forces(c, s, W, B, up, down) {
  const arrow = (y, len, dir, col) => { const n = Math.max(.9, len), x = s.x; c.beginPath(); c.moveTo(x - .24, y); c.lineTo(x - .24, y + dir * (n - .8)); c.lineTo(x - .72, y + dir * (n - .8)); c.lineTo(x, y + dir * n); c.lineTo(x + .72, y + dir * (n - .8)); c.lineTo(x + .24, y + dir * (n - .8)); c.lineTo(x + .24, y); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = .28; c.stroke(); c.fillStyle = col; c.fill(); };
  const len = f => clamp((f - 17) * .8, .9, 6.5); arrow(s.y - up, len(B), -1, '#fff'); arrow(s.y + down, len(W), 1, '#ff4f7b');
}

