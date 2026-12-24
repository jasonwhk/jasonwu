// Everything you see: the sky, the beach, crabs, castles, rain and parasols.
import { CRABS, CASTLES } from './engine.js';
const TAU = Math.PI * 2, INK = '#16323f';
export const PAIRS = [['#ff4b3e', '#fff1d6'], ['#ffc21f', '#fff8e6'], ['#ff86b4', '#fff1f4'], ['#ff7a1a', '#ffe3b0'], ['#ffffff', '#ff4b3e']];
// Each pair of showers has its own weather: sky from top to bottom, cloud, sea, sea foam.
const SKIES = [
  { sky: ['#0b5563', '#0f6c78', '#17858c', '#2a9f9f'], cloud: ['#083f4b', '#0a4a57'], sea: '#0c6f86', foam: '#5fc7c6' },
  { sky: ['#5a2350', '#7a2c5b', '#a03c62', '#c9565f'], cloud: ['#421a40', '#4e1f49'], sea: '#51336f', foam: '#c98ab0' },
  { sky: ['#18234f', '#203069', '#2a4085', '#3853a0'], cloud: ['#101838', '#141e45'], sea: '#1b2c63', foam: '#7f97dc' },
  { sky: ['#33501f', '#456628', '#5c7d30', '#7b953b'], cloud: ['#263d19', '#2c461c'], sea: '#2f5c4c', foam: '#a5c08a' },
  { sky: ['#6b2416', '#87301a', '#a8421f', '#c95a27'], cloud: ['#501a12', '#5d1f14'], sea: '#5e2b3a', foam: '#d99a78' },
  { sky: ['#33363d', '#434750', '#565b66', '#6c737f'], cloud: ['#26282e', '#2c2f36'], sea: '#39454f', foam: '#9fb0ba' },
];
const S = { lit: '#ffdf9c', mid: '#f3c274', dark: '#d2924a', deep: '#8b5328', beach: '#ffe2a6', beach2: '#f7cd84', wet: '#dba766' };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const ease = t => 1 - (1 - Math.min(1, t)) ** 3;

export function parasol(c, x, y, r, [a, b], turn = 0, n = 12) {
  if (r < .5) return;
  c.save(); c.translate(x, y); c.rotate(turn);
  for (let i = 0; i < n; i++) {
    const p = i / n * TAU, q = (i + 1) / n * TAU, m = (p + q) / 2, e = .93 * r;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(p) * e, Math.sin(p) * e);
    c.quadraticCurveTo(Math.cos(m) * r * 1.1, Math.sin(m) * r * 1.1, Math.cos(q) * e, Math.sin(q) * e); c.closePath();
    c.fillStyle = i % 2 ? b : a; c.fill();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(m) * r * 1.015, Math.sin(m) * r * 1.015);
    c.quadraticCurveTo(Math.cos(m + .16) * r * 1.03, Math.sin(m + .16) * r * 1.03, Math.cos(q) * e, Math.sin(q) * e); c.closePath();
    c.fillStyle = '#5a1a2e24'; c.fill();
  }
  c.beginPath(); c.arc(0, 0, r * .1, 0, TAU); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(-r * .025, -r * .025, r * .04, 0, TAU); c.fillStyle = '#fff'; c.fill();
  c.restore();
}
// A closed parasol, tip up, standing on (0, 0).
function folded(c, u, [a, b], h = 19) {
  c.fillStyle = INK; c.fillRect(-.6 * u, -h * .34 * u, 1.2 * u, h * .34 * u); c.fillRect(-.5 * u, -h * 1.06 * u, u, 3 * u);
  const w = h * .165 * u, top = -h * u, bot = -h * .27 * u;
  c.fillStyle = a; c.beginPath(); c.moveTo(0, top); c.quadraticCurveTo(-w * 1.15, (top + bot) / 2, -w, bot); c.lineTo(w, bot); c.quadraticCurveTo(w * 1.15, (top + bot) / 2, 0, top); c.fill();
  c.fillStyle = b; c.beginPath(); c.moveTo(0, top); c.quadraticCurveTo(-w * .4, (top + bot) / 2, -w * .35, bot); c.lineTo(w * .35, bot); c.quadraticCurveTo(w * .4, (top + bot) / 2, 0, top); c.fill();
}

function tower(c, x, w, h, { roof, teeth = 3, win = 1, door } = {}) {
  const l = x - w / 2, t = w * .05;
  c.fillStyle = S.lit; c.beginPath(); c.moveTo(l - t, 0); c.lineTo(l, -h); c.lineTo(l + w, -h); c.lineTo(l + w + t, 0); c.fill();
  c.fillStyle = S.mid; c.beginPath(); c.moveTo(x + w * .08, 0); c.lineTo(x + w * .08, -h); c.lineTo(l + w, -h); c.lineTo(l + w + t, 0); c.fill();
  c.fillStyle = S.dark; c.beginPath(); c.moveTo(x + w * .34, 0); c.lineTo(x + w * .34, -h); c.lineTo(l + w, -h); c.lineTo(l + w + t, 0); c.fill();
  if (roof === 'cone' || roof === 'swirl') {
    const k = roof === 'cone' ? w * 1.15 : w * 1.35;
    c.fillStyle = S.mid; c.beginPath(); c.moveTo(l - w * .14, -h); c.lineTo(x, -h - k); c.lineTo(l + w * 1.14, -h); c.fill();
    c.fillStyle = S.deep + 'aa'; c.beginPath(); c.moveTo(x + w * .1, -h); c.lineTo(x, -h - k); c.lineTo(l + w * 1.14, -h); c.fill();
    if (roof === 'swirl') { c.strokeStyle = S.deep; c.lineWidth = w * .07; for (let i = 1; i < 4; i++) { const y = -h - k * i / 4, q = w * .64 * (1 - i / 4); c.beginPath(); c.moveTo(x - q, y + 1); c.quadraticCurveTo(x, y + w * .22, x + q, y - 1); c.stroke(); } }
  } else {
    const n = teeth * 2 - 1, g = w * 1.16 / n;
    c.fillStyle = S.mid; c.fillRect(l - w * .08, -h - w * .06, w * 1.16, w * .12);
    for (let i = 0; i < n; i += 2) { c.fillStyle = i > n / 2 ? S.dark : S.lit; c.fillRect(l - w * .08 + i * g, -h - w * .24, g, w * .24); }
  }
  c.fillStyle = S.deep;
  if (win) for (let i = 0; i < win; i++) { const y = -h * .74 + i * h * .3, a = w * .1; c.beginPath(); c.arc(x - w * .06, y, a, Math.PI, 0); c.lineTo(x - w * .06 + a, y + a * 2); c.lineTo(x - w * .06 - a, y + a * 2); c.fill(); }
  if (door) { const a = w * door; c.beginPath(); c.arc(x, -a * 1.3, a, Math.PI, 0); c.lineTo(x + a, 0); c.lineTo(x - a, 0); c.fill(); }
}
function flag(c, x, y, h, col, t, u) {
  c.strokeStyle = INK; c.lineWidth = 1.1 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
  const w = Math.sin(t * 5 + x) * 1.2 * u; c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + 5 * u, y - h + 1 * u + w, x + 10 * u, y - h + 3 * u + w); c.lineTo(x, y - h + 6.5 * u); c.fill();
}
function shell(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r * .7); c.arc(x, y, r, Math.PI * .95, Math.PI * .05); c.fill(); c.strokeStyle = '#0003'; c.lineWidth = r * .14; for (const a of [-.9, -.3, .3, .9]) { c.beginPath(); c.moveTo(x, y + r * .6); c.lineTo(x + Math.sin(a) * r * .85, y - Math.cos(a) * r * .85); c.stroke(); } }
const HOUSES = [
  (c, u, t) => { tower(c, 0, 26 * u, 17 * u, { win: 0, door: .16, teeth: 5 }); tower(c, -9 * u, 11 * u, 28 * u, {}); tower(c, 9 * u, 11 * u, 34 * u, { win: 2 }); flag(c, 9 * u, -36 * u, 14 * u, '#ff4b3e', t, u); },
  (c, u, t) => { tower(c, 0, 24 * u, 14 * u, { win: 0, teeth: 4 }); tower(c, 0, 14 * u, 30 * u, { roof: 'swirl', win: 1, door: .24 }); flag(c, 0, -47 * u, 9 * u, '#ffc21f', t, u); shell(c, -9 * u, -7 * u, 3 * u, '#ff9fbb'); shell(c, 9.5 * u, -7 * u, 3 * u, '#ff9fbb'); },
  (c, u, t) => { tower(c, -8 * u, 12 * u, 20 * u, { roof: 'cone' }); tower(c, 8 * u, 13 * u, 26 * u, { teeth: 3, door: .22 }); c.strokeStyle = S.deep; c.lineWidth = 1.6 * u; c.save(); c.translate(8 * u, -40 * u); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 13 * u); c.stroke(); c.rotate(t * 2.2); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.fillStyle = i % 2 ? '#ff4b3e' : '#ffc21f'; c.beginPath(); c.moveTo(0, 0); c.lineTo(8 * u, 0); c.lineTo(5 * u, 5 * u); c.fill(); } c.restore(); },
  (c, u, t) => { tower(c, 0, 28 * u, 11 * u, { win: 0, teeth: 5 }); tower(c, 0, 20 * u, 22 * u, { win: 0, teeth: 4, door: .18 }); tower(c, 0, 12 * u, 33 * u, { win: 1 }); flag(c, 0, -35 * u, 13 * u, '#ff86b4', t, u); },
  (c, u) => { tower(c, 0, 15 * u, 36 * u, { win: 2, door: .24, teeth: 3 }); tower(c, -11 * u, 9 * u, 16 * u, { roof: 'cone', win: 0 }); tower(c, 11 * u, 9 * u, 16 * u, { roof: 'cone', win: 0 }); c.save(); c.translate(0, -38 * u); c.rotate(.12); c.fillStyle = '#d8854a'; c.fillRect(-.9 * u, -3 * u, 1.8 * u, 5 * u); c.fillStyle = '#ff4b3e'; c.beginPath(); c.roundRect(-3.4 * u, -14 * u, 6.8 * u, 12 * u, [3.4 * u, 3.4 * u, u, u]); c.fill(); c.fillStyle = '#ffffff66'; c.fillRect(-1.8 * u, -11.5 * u, 1.3 * u, 7 * u); c.restore(); },
  (c, u, t) => { tower(c, -8 * u, 12 * u, 31 * u, { roof: 'cone', win: 2 }); tower(c, 8 * u, 13 * u, 19 * u, { door: .2, win: 0 }); shell(c, 8 * u, -26 * u, 5.5 * u, '#ff86b4'); flag(c, -8 * u, -44 * u, 9 * u, '#ff7a1a', t, u); },
];

function castle(c, o, x, y, u, t, hop) {
  c.save(); c.translate(x, y - hop);
  const k = o.up ? 1 : ease(o.age / .55);
  if (!o.up) { // a wet heap
    c.save(); c.scale(1.08, (.3 + .7 * k) * 1.4);
    c.fillStyle = S.dark; c.beginPath(); c.moveTo(-17 * u, 1 * u); c.bezierCurveTo(-15 * u, -7 * u, -9 * u, -5 * u, -7 * u, -10 * u); c.bezierCurveTo(-4 * u, -15 * u, 1 * u, -12 * u, 3 * u, -8 * u); c.bezierCurveTo(8 * u, -9 * u, 13 * u, -5 * u, 17 * u, 1 * u); c.fill();
    c.fillStyle = S.deep + '66'; c.beginPath(); c.moveTo(0, u); c.bezierCurveTo(3 * u, -5 * u, 9 * u, -6 * u, 17 * u, u); c.fill(); c.restore();
    c.save(); c.translate(-3 * u, -15 * u * k); c.rotate(-.7); flag(c, 0, 0, 10 * u, '#fff1d6', 0, u); c.restore();
  }
  if (o.up || k < 1) {
    let sx = 1, sy = 1;
    if (!o.up) { sx = 1 + k * .35; sy = 1 - k; } else if (o.age < .7) { const q = o.age / .7; sy = 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2; sx = 2 - sy; }
    c.scale(sx, Math.max(0, sy)); HOUSES[o.i](c, u, t);
  }
  c.restore();
}

function crab(c, k, x, y, u, t, look, happy) {
  c.save(); c.translate(x, y); const down = k.wet ? 7 * u : 0, R = '#ff6338', D = '#c93a22';
  if (k.wet) { c.fillStyle = '#2f7f9a'; c.beginPath(); c.ellipse(0, 1 * u, 21 * u, 4.5 * u, 0, 0, TAU); c.fill(); c.beginPath(); c.rect(-40 * u, -60 * u, 80 * u, 61 * u); c.clip(); }
  c.translate(0, down - k.kick * -2 * u - (happy ? Math.abs(Math.sin(t * 9 + k.i)) * 5 * u : 0));
  c.strokeStyle = D; c.lineWidth = 2.4 * u; c.lineCap = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 9 * u, -5 * u); c.quadraticCurveTo(s * (15 + i * 2) * u, (-9 + i * 3) * u, s * (15.5 + i * 1.6) * u - s * i * 3 * u, 1 * u); c.stroke(); }
  // The left claw waves, the right one throws.
  const claw = (s, a) => { c.save(); c.translate(s * 12 * u, -9 * u); c.rotate(a); c.strokeStyle = D; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -6 * u); c.stroke(); c.fillStyle = R; c.beginPath(); c.arc(0, -10 * u, 5 * u, -Math.PI / 2 + .45, -Math.PI / 2 - .45 + TAU); c.lineTo(0, -10 * u); c.fill(); c.restore(); };
  const w = happy ? Math.sin(t * 12) * .4 : Math.sin(t * 2 + k.i) * .08;
  claw(-1, -.45 + w); const arm = k.aim * .5 * (k.kick ? 1 : .3) + .25;
  if (k.stock > 0 && !k.wet) { c.save(); c.translate(12 * u, -9 * u); c.rotate(arm); c.translate(0, -8 * u - k.kick * 6 * u); folded(c, u, PAIRS[k.hue % PAIRS.length], 21); c.restore(); }
  claw(1, arm);
  for (const s of [-1, 1]) {
    const ex = s * 5 * u, ey = -21 * u; c.strokeStyle = D; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(s * 4 * u, -12 * u); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, 3.9 * u, 0, TAU); c.fill();
    const a = Math.atan2(look[1] - y, look[0] - x); c.fillStyle = INK; c.beginPath(); c.arc(ex + Math.cos(a) * 1.5 * u, ey + Math.sin(a) * 1.5 * u, 2 * u, 0, TAU); c.fill();
    if (k.wet) { c.fillStyle = R; c.beginPath(); c.arc(ex, ey, 4.1 * u, Math.PI, 0); c.fill(); }
  }
  c.fillStyle = R; c.beginPath(); c.ellipse(0, -7.5 * u, 14 * u, 8.5 * u, 0, 0, TAU); c.fill();
  c.fillStyle = D; c.beginPath(); c.ellipse(0, -7.5 * u, 14 * u, 8.5 * u, 0, .25, Math.PI - .25); c.quadraticCurveTo(0, 1.2 * u - 3 * u, 13.5 * u, -5.4 * u); c.fill();
  c.fillStyle = '#ffb08a'; for (const p of [[-6, -12], [-2, -13.6], [-8.6, -9.4]]) { c.beginPath(); c.arc(p[0] * u, p[1] * u, 1.1 * u, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 1.3 * u; c.beginPath(); if (k.wet) c.arc(0, -4.5 * u, 2.5 * u, Math.PI, 0); else c.arc(0, -8.5 * u, 3 * u, .3, Math.PI - .3); c.stroke();
  c.restore();
}

function raindrop(c, d, u, t) {
  const a = Math.atan2(d.vy, d.vx) - Math.PI / 2, r = d.r;
  if (d.kind === 'cloud') {
    c.save(); c.translate(d.x, d.y + Math.sin(d.t * 6) * 1.5 * u);
    c.fillStyle = '#ffe14d'; c.beginPath(); c.moveTo(-1 * u, 5 * u); c.lineTo(5 * u, 5 * u); c.lineTo(2 * u, 11 * u); c.lineTo(5.5 * u, 11 * u); c.lineTo(-3 * u, 21 * u); c.lineTo(-.5 * u, 13.5 * u); c.lineTo(-4 * u, 13.5 * u); c.fill();
    c.fillStyle = '#f3ecff'; for (const p of [[-9, 1, 7], [-3, -5, 8.5], [6, -3, 7.5], [11, 2, 5.5], [0, 2, 8]]) { c.beginPath(); c.arc(p[0] * u, p[1] * u, p[2] * u, 0, TAU); c.fill(); }
    c.fillStyle = '#bba9e6'; c.beginPath(); c.ellipse(1 * u, 6.5 * u, 14 * u, 3 * u, 0, 0, Math.PI); c.fill();
    c.fillStyle = c.strokeStyle = '#3a1f66'; c.lineWidth = 1.9 * u; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 4.4 * u, 0, 1.9 * u, 0, TAU); c.fill(); c.beginPath(); c.moveTo(s * 7.5 * u, -5 * u); c.lineTo(s * 2 * u, -2.8 * u); c.stroke(); }
    c.restore(); return;
  }
  c.save(); c.translate(d.x, d.y); c.rotate(a); const big = d.kind === 'big', q = big ? 1 + Math.sin(d.t * 14) * .08 : 1; c.scale(q, 2 - q);
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -r * 2.5); c.bezierCurveTo(r * .35, -r * 1.3, r * 1.12, -r * .8, r * 1.12, r * .05); c.arc(0, r * .05, r * 1.12, 0, Math.PI); c.bezierCurveTo(-r * 1.12, -r * .8, -r * .35, -r * 1.3, 0, -r * 2.5); c.fill();
  c.fillStyle = '#9fe3f7'; c.beginPath(); c.arc(0, r * .05, r * .84, 0, TAU); c.fill();
  c.rotate(-a); c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * .36, r * .08, r * .19, 0, TAU); c.fill(); }
  if (big) { c.strokeStyle = INK; c.lineWidth = r * .14; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * .68, -r * .4); c.lineTo(s * r * .15, -r * .16); c.stroke(); } c.beginPath(); c.arc(0, r * .72, r * .24, Math.PI * 1.1, -.1 * Math.PI); c.stroke(); }
  c.restore();
}

function gull(c, g, u) {
  c.save(); c.translate(g.x, g.y); c.scale(g.s, 1); if (g.gone) c.rotate(Math.sin(g.gone * 18) * .25);
  const f = Math.sin(g.t * (g.gone ? 30 : 11));
  const wing = (col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(-5 * u, -1 * u); c.quadraticCurveTo(-6 * u + k * u, -14 * f * u, -16 * u + k * u, -19 * f * u); c.quadraticCurveTo(3 * u + k * u, -15 * f * u, 6 * u, -1 * u); c.fill(); };
  wing('#c8d3dc', 5);
  c.strokeStyle = '#ffe9c4'; c.lineWidth = 1 * u;
  if (!g.gone) { const tip = g.drops ? 0 : .5; c.save(); c.translate(1 * u, 6 * u); c.beginPath(); c.arc(0, 6 * u, 5.4 * u, Math.PI, 0); c.stroke(); c.translate(0, 6 * u); c.rotate(tip); c.fillStyle = '#ff4b3e'; c.beginPath(); c.moveTo(-6 * u, 0); c.lineTo(6 * u, 0); c.lineTo(4.4 * u, 10 * u); c.lineTo(-4.4 * u, 10 * u); c.fill(); c.fillStyle = g.drops ? '#9fe3f7' : '#a32a22'; c.beginPath(); c.ellipse(0, 0, 6 * u, 1.8 * u, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-19 * u, -1 * u); c.quadraticCurveTo(-6 * u, -7 * u, 6 * u, -5 * u); c.arc(11 * u, -4 * u, 5 * u, -2.4, 1.6); c.quadraticCurveTo(0, 9 * u, -19 * u, -1 * u); c.fill();
  wing('#e9eff3', 0);
  c.fillStyle = '#ffb01f'; c.beginPath(); c.moveTo(15 * u, -6 * u); c.lineTo(23 * u, (g.gone ? -7 : -3) * u); c.lineTo(15 * u, -3.4 * u); c.fill(); if (g.gone) { c.beginPath(); c.moveTo(15 * u, -3.4 * u); c.lineTo(21 * u, 1 * u); c.lineTo(14 * u, -1 * u); c.fill(); }
  c.fillStyle = INK; c.beginPath(); c.arc(12 * u, -5.5 * u, 1.3 * u, 0, TAU); c.fill();
  c.restore();
}

export class View {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.bits = []; this.words = []; this.shake = 0; this.fade = 1; this.sky = 0; this.time = 0; this.aim = null; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  size(W, H, dpr) { this.dpr = dpr; this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); this.back = null; this.old = null; }
  weather(n) { const k = Math.floor((Math.max(1, n) - 1) / 2) % SKIES.length; if (k !== this.sky) { this.old = this.back; this.fade = 0; this.sky = k; this.back = null; } }

  paint({ W, H, u, ground }) {
    const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height; const c = cv.getContext('2d'), P = SKIES[this.sky], r = rnd(77); c.scale(this.dpr, this.dpr);
    const sea = ground - 54 * u; c.fillStyle = P.sky[0]; c.fillRect(0, 0, W, H);
    for (let i = 1; i < 4; i++) { // broad brush bands
      const y = sea * [0, .3, .56, .8][i], a = (9 + i * 3) * u, L = (150 + i * 40) * u; c.fillStyle = P.sky[i]; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, y + Math.sin(x / L * TAU + i * 2.1) * a + Math.sin(x / L * 2.7 * TAU + i) * a * .3); c.lineTo(W + 8, H); c.fill();
    }
    for (const [k, y, s] of [[1, 11, 25], [0, 0, 23]]) { c.fillStyle = P.cloud[k]; for (let x = -10 * u; x < W + 30 * u; x += 27 * u) { c.beginPath(); c.arc(x + r() * 10 * u, (y - 6 + r() * 8) * u, (s - 6 + r() * 11) * u, 0, TAU); c.fill(); } }
    c.fillStyle = P.sea; c.fillRect(0, sea, W, H - sea); c.strokeStyle = P.foam; c.lineCap = 'round';
    for (let i = 0; i < W / (9 * u); i++) { const q = r(), y = sea + (4 + q * 40) * u, x = r() * W, l = (5 + q * 12) * u; c.globalAlpha = .35 + q * .4; c.lineWidth = (1 + q) * u; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 2.4 * u, x + l, y); c.stroke(); } c.globalAlpha = 1;
    // A sailing boat going home.
    c.save(); c.translate(W * .56, sea + 3 * u); c.scale(u, u); c.fillStyle = '#fff1d6'; c.beginPath(); c.moveTo(0, -17); c.lineTo(9, -3); c.lineTo(0, -3); c.fill(); c.fillStyle = '#ff4b3e'; c.beginPath(); c.moveTo(-1.5, -14); c.lineTo(-7, -3); c.lineTo(-1.5, -3); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-10, -1.5); c.lineTo(11, -1.5); c.lineTo(7, 3); c.lineTo(-7, 3); c.fill(); c.restore();
    const dune = (o, a) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, ground + o * u + Math.sin(x / W * TAU * 1.5 + a) * 2 * u); c.lineTo(W + 8, H); c.fill(); };
    c.fillStyle = '#fff'; dune(-10.5, .6); c.fillStyle = S.wet; dune(-8.5, .6); c.fillStyle = S.beach; dune(-4, 0); c.fillStyle = S.beach2; dune(56, 2);
    for (let i = 0; i < W / u * .35; i++) { c.fillStyle = r() < .5 ? S.beach2 : S.wet; c.beginPath(); c.arc(r() * W, ground + (2 + r() * 62) * u, (.5 + r() * .6) * u, 0, TAU); c.fill(); }
    const star = (x, y, s, col, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.strokeStyle = col; c.lineJoin = 'round'; c.lineWidth = s * .35; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU, m = i % 2 ? s * .42 : s; c.lineTo(Math.sin(q) * m, -Math.cos(q) * m); } c.closePath(); c.fill(); c.stroke(); c.restore(); };
    star(W * .255, ground + 40 * u, 7 * u, '#ff9468', .3); shell(c, W * .335, ground + 26 * u, 5 * u, '#ff9fbb'); shell(c, W * .67, ground + 44 * u, 6 * u, '#fff8ea'); star(W * .765, ground + 24 * u, 5.5 * u, '#ffb03b', .9);
    return cv;
  }

  splash(x, y, n, u, col = ['#fff', '#9fe3f7']) { if (this.calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = -Math.PI * (.12 + Math.random() * .76), v = (60 + Math.random() * 150) * u; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (1.2 + Math.random() * 2.6) * u, t: 0, T: .5 + Math.random() * .4, col: col[i % col.length] }); } }
  event(e, g) {
    const { u } = g.L;
    if (e.type === 'points') this.words.push({ x: e.x, y: e.y, t: 0, text: '+' + e.points, big: Math.min(e.chain, 6) });
    if (e.type === 'stop') this.splash(e.x, e.y, 5, u);
    if (e.type === 'land') this.splash(e.x, e.y, 10, u);
    if (e.type === 'ruin') { this.splash(e.x, e.y, 22, u, [S.mid, S.dark, '#9fe3f7']); this.shake = 1; }
    if (e.type === 'soak') { this.splash(e.x, e.y, 20, u); this.shake = .6; }
    if (e.type === 'squawk') this.words.push({ x: e.x, y: g.gulls.find(k => k.x === e.x)?.y - 26 * u || 60, t: 0, text: 'Oi!', big: 4 });
    if (e.type === 'rebuild') this.splash(g.x(CASTLES[e.i]), g.L.ground, 18, u, [S.lit, S.mid]);
    if (e.type === 'count' && e.castle !== undefined) this.words.push({ x: g.x(CASTLES[e.castle]), y: g.L.ground - 54 * u, t: 0, text: '+' + e.points, big: 0 });
    if (e.type === 'wave') this.weather(e.n);
  }

  draw(g, dt, cover) {
    const { c } = this, { W, H, u, ground } = g.L, t = this.time += dt;
    c.setTransform(1, 0, 0, 1, 0, 0); this.back ||= this.paint(g.L); c.drawImage(this.back, 0, 0);
    if (this.fade < 1) { this.fade += dt; if (this.old && this.fade < 1) { c.globalAlpha = 1 - this.fade; c.drawImage(this.old, 0, 0); c.globalAlpha = 1; } }
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.shake = Math.max(0, this.shake - dt * 2.5); if (this.shake && !this.calm) c.translate(Math.sin(t * 70) * this.shake * 4 * u, Math.cos(t * 57) * this.shake * 2 * u);
    cover?.(c, g.L, t);

    // trails
    c.lineCap = 'round';
    for (const d of g.drops) { const q = c.createLinearGradient(d.x0, d.y0, d.x, d.y); q.addColorStop(0, '#ffffff00'); q.addColorStop(1, '#ffffff8c'); c.strokeStyle = q; c.lineWidth = d.r * .55; c.beginPath(); c.moveTo(d.kind === 'cloud' ? d.x : d.x0, d.kind === 'cloud' ? d.y - 40 * u : d.y0); c.lineTo(d.x, d.y); c.stroke(); }
    const low = g.drops.length ? g.drops.reduce((a, b) => a.y > b.y ? a : b) : null, party = g.phase === 'tally' && g.standing > 0;
    for (const k of g.castles) {
      const x = g.x(k.f), hit = g.phase === 'tally' && k.up && g.steps && !g.steps.some(s => s.castle === k.i);
      castle(c, k, x, ground, u, t, hit ? Math.abs(Math.sin(t * 8 + k.i)) * 3 * u : 0);
    }
    for (const k of g.crabs) {
      const x = g.x(k.f); k.hue = (g.wave || 1) * 7 + k.i + k.stock - 1;
      crab(c, k, x, ground + 3 * u, u, t, low ? [low.x, low.y] : [x + Math.sin(t * .7 + k.i) * 40, ground - 90 * u], party && !k.wet);
      // The top one of the pile is the one in its claw.
      for (let i = 0; i < k.stock - 1; i++) { c.save(); c.translate(x + ((i % 5) - 2) * 7.4 * u + (i > 4 ? 0 : 0), ground + (i > 4 ? 28 : 50) * u); folded(c, u, PAIRS[((g.wave || 1) * 7 + k.i + i) % PAIRS.length], 19); c.restore(); }
      if (k.wet) { c.fillStyle = '#c9975a'; for (let i = 0; i < 10; i++) { c.beginPath(); c.ellipse(x + ((i % 5) - 2) * 7.4 * u, ground + (i > 4 ? 26 : 48) * u, 2 * u, 1 * u, 0, 0, TAU); c.fill(); } }
    }
    for (const s of g.shots) {
      c.setLineDash([1 * u, 6 * u]); c.strokeStyle = '#ffffffb0'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(s.x0, s.y0); c.lineTo(s.x, s.y); c.stroke(); c.setLineDash([]);
      c.strokeStyle = PAIRS[s.hue % PAIRS.length][0]; c.lineWidth = 2.2 * u; const m = 4.5 * u; c.beginPath(); c.moveTo(s.tx - m, s.ty - m); c.lineTo(s.tx + m, s.ty + m); c.moveTo(s.tx + m, s.ty - m); c.lineTo(s.tx - m, s.ty + m); c.stroke();
      c.save(); c.translate(s.x, s.y); c.rotate(Math.atan2(s.vx, -s.vy)); c.translate(0, 8 * u); folded(c, u, PAIRS[s.hue % PAIRS.length], 24); c.restore();
    }
    for (const b of g.tops) if (!b.splash) parasol(c, b.x, b.y, b.r, PAIRS[b.hue % PAIRS.length], b.hue + b.t * .9);
    for (const b of g.tops) if (b.splash) { // a crown of water
      const a = Math.min(1, (g.life(b) - b.t) * 5); c.globalAlpha = a * .4; c.fillStyle = '#c9f3ff'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.globalAlpha = a; c.fillStyle = '#fff';
      for (let i = 0; i < 10; i++) { const q = i / 10 * TAU + b.x; c.beginPath(); c.arc(b.x + Math.cos(q) * b.r * .94, b.y + Math.sin(q) * b.r * .94, (i % 2 ? 2 : 3.2) * u, 0, TAU); c.fill(); } c.globalAlpha = 1;
    }
    for (const d of g.drops) raindrop(c, d, u, t);
    for (const k of g.gulls) gull(c, k, u);
    for (const b of this.bits) { b.t += dt; b.vy += 420 * u * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = Math.max(0, Math.min(1, (b.T - b.t) * 5)); c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); }
    this.bits = this.bits.filter(b => b.t < b.T); c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const w of this.words) { w.t += dt; const s = (13 + w.big * 2.2) * Math.max(1, u * .9); c.globalAlpha = Math.min(1, (1 - w.t) * 4); c.font = `800 ${s}px Gabarito, sans-serif`; c.lineWidth = s * .28; c.strokeStyle = INK; const x = Math.max(34 * u, Math.min(W - 34 * u, w.x)), y = Math.max(16 * u, w.y - ease(w.t) * 20 * u); c.strokeText(w.text, x, y); c.fillStyle = w.big > 1 ? '#ffd84a' : '#fff'; c.fillText(w.text, x, y); }
    this.words = this.words.filter(w => w.t < .98); c.globalAlpha = 1;
    if (this.aim) { const [x, y] = this.aim; for (const [w, col] of [[5, INK], [2.4, '#fff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, 13, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * 8, y + b * 8); c.lineTo(x + a * 20, y + b * 20); } c.stroke(); } }
  }
}
// Small portraits for the help page.
export function portrait(cv, kind) {
  const d = Math.min(3, devicePixelRatio || 1), s = 60; cv.width = cv.height = s * d; const c = cv.getContext('2d'); c.scale(d, d); c.translate(s / 2, s / 2);
  const at = { x: 0, y: 0, vx: 0, vy: 1, t: 0 };
  if (kind === 'top') parasol(c, 0, 0, 25, PAIRS[0], .2);
  if (kind === 'drop') raindrop(c, { ...at, y: 7, r: 11, kind }, 1, 0);
  if (kind === 'big') raindrop(c, { ...at, y: 9, r: 15, kind }, 1, 0);
  if (kind === 'cloud') raindrop(c, { ...at, y: -4, r: 13, kind }, 1.35, 0);
  if (kind === 'gull') gull(c, { x: -2, y: 0, s: 1, t: .1, drops: 1, gone: 0 }, 1.15);
  if (kind === 'crab') crab(c, { i: 0, stock: 1, kick: 0, aim: 0, hue: 6 }, -3, 22, 1.2, 0, [0, -200]);
}
