/* Everything that is drawn. One unit is one tile, and a tile's middle is on whole numbers. Animals look to the right. */
import { W, H } from './engine.js';
const TAU = Math.PI * 2, INK = '#2a1020', sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
export const SKY = 1; // tiles of sky above the surface at least
export const PLACES = [
  { page: '#10233f', edge: '#24426b', sky: ['#0b1a33', '#1d4a70'], hill: '#0d2f4d', grass: '#7f9b45', earth: ['#f5ab45', '#ec7a3c', '#cf4b3c', '#97304a'], hole: '#2a1020' },
  { page: '#3b1d45', edge: '#613468', sky: ['#2b1438', '#a4456a'], hill: '#58265a', grass: '#c9a24a', earth: ['#f7e2b8', '#efc188', '#e0946d', '#b9615f'], hole: '#33162c' },
  { page: '#0c3037', edge: '#1d5458', sky: ['#07222b', '#1e6b66'], hill: '#0d4448', grass: '#d2d861', earth: ['#b8cc62', '#7bab58', '#46865c', '#275f58'], hole: '#0e2526' },
  { page: '#1d1542', edge: '#3a2d74', sky: ['#120c2e', '#4a3a9c'], hill: '#251a58', grass: '#e88fb4', earth: ['#a9c3f0', '#7a99e0', '#5670c6', '#3d4b9c'], hole: '#150f33' }
];
const blob = (c, x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const shape = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const at = (c, x, y, sx, sy, a, f) => { c.save(); c.translate(x, y); if (a) c.rotate(a); c.scale(sx, sy); f(); c.restore(); };
const seeds = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/* ---------- The earth ---------- */
const edgeAt = (n, x) => n * 3.5 + .5 + Math.sin(x * .9 + n * 2) * .16 + Math.sin(x * 2.3 + n) * .06;
const bone = (c, x, y, a, k) => at(c, x, y, k, k, a, () => { c.fillRect(-.3, -.07, .6, .14); for (const s of [-1, 1]) { blob(c, s * .32, -.09, .1); blob(c, s * .32, .09, .1); } });
const BURIED = [
  (c, k) => bone(c, 0, 0, .4, k), (c, k) => { c.lineWidth = .09 * k; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .34, r = .03 + i * .0095; c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); } c.stroke(); }, // a bone, an ammonite
  (c, k) => { c.beginPath(); c.roundRect(-.12 * k, -.34 * k, .28 * k, .5 * k, .05); c.roundRect(-.12 * k, .02 * k, .56 * k, .22 * k, .1 * k); c.fill(); }, // a boot
  (c, k) => { c.lineWidth = .06 * k; line(c, -.4 * k, 0, .3 * k, 0); for (let i = 0; i < 5; i++) line(c, (-.3 + i * .12) * k, (-.2 + i * .03) * k, (-.3 + i * .12) * k, (.2 - i * .03) * k); shape(c, .26 * k, 0, .5 * k, -.2 * k, .5 * k, .2 * k); blob(c, -.42 * k, 0, .13 * k); }, // a fish
  (c, k) => { c.lineWidth = .07 * k; c.beginPath(); c.arc(0, -.12 * k, .16 * k, 0, TAU); c.stroke(); line(c, 0, .04 * k, 0, .42 * k); line(c, 0, .38 * k, .14 * k, .38 * k); line(c, 0, .26 * k, .12 * k, .26 * k); } // a key
];
export function ground(place, night, u) { // the earth without any tunnels, from the middle of row 0 down
  const l = sheet(W * u, H * u), c = l.getContext('2d'), rnd = seeds(night * 77 + 5), { earth } = place; c.scale(u, u); c.translate(.5, .5);
  for (let n = 0; n < 4; n++) { c.fillStyle = earth[n]; c.beginPath(); c.moveTo(-1, H); c.lineTo(-1, n ? edgeAt(n, -1) : .5); if (n) for (let x = -1; x <= W; x += .25) c.lineTo(x, edgeAt(n, x)); else c.lineTo(W, .5); c.lineTo(W, H); c.fill(); }
  const tint = y => earth[Math.min(3, Math.floor((y - .5) / 3.5) + 1)] || INK;
  c.globalAlpha = .38; for (let i = 0; i < 190; i++) { const x = rnd() * W - .5, y = .8 + rnd() * (H - 1.4); c.fillStyle = y > 11 ? INK : tint(y); if (i % 4) blob(c, x, y, .03 + rnd() * .05, .025 + rnd() * .03, rnd() * 3); else { c.beginPath(); c.roundRect(x, y, .3 + rnd() * .35, .05, .025); c.fill(); } }
  c.globalAlpha = .3; for (let i = 0; i < 6; i++) { const x = .6 + rnd() * (W - 2.2), y = 1.6 + i * 2.2 + rnd() * .8; c.fillStyle = c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; at(c, x, y, 1, 1, rnd() * 1.4 - .7, () => BURIED[(night + i) % 5](c, .85 + rnd() * .3)); }
  c.globalAlpha = 1; c.fillStyle = place.grass; c.beginPath(); c.rect(-1, .5, W + 1, .12); for (let x = -.5; x < W; x += .23) { c.moveTo(x, .6); c.arc(x + .115, .6, .115, 0, Math.PI); } c.fill();
  return l;
}
const R = .45, rim = ({ hole, earth }) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hole.slice(i, i + 2), 16) * .6 + parseInt(earth[3].slice(i, i + 2), 16) * .4).toString(16).padStart(2, '0')).join('');
export function carve(l, u, a, b, place) { // take a tunnel from a to b out of the earth, with a darker rim
  const c = l.getContext('2d'); c.save(); c.setTransform(u, 0, 0, u, u / 2, u / 2); c.lineCap = 'round'; const go = r => { c.lineWidth = r * 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + 1e-4, b.y); c.stroke(); };
  c.globalCompositeOperation = 'source-atop'; c.strokeStyle = rim(place); go(R + .05); c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; go(R); c.restore();
}
export function tunnels(l, u, g, place) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g.at(x, y) && y) { carve(l, u, { x, y }, { x, y }, place); if (g.joined(x, y, 1, 0) && x < W - 1) carve(l, u, { x, y }, { x: x + 1, y }, place); } else if (!y && g.joined(x, 0, 0, 1)) carve(l, u, { x, y: .3 }, { x, y: 1 }, place); for (let y = 1; y < H - 1; y++) for (let x = 0; x < W; x++) if (g.joined(x, y, 0, 1)) carve(l, u, { x, y }, { x, y: y + 1 }, place); }
export function sky(c, place, x0, x1, top) { // from top (less than 0) down to the grass
  const g = c.createLinearGradient(0, top, 0, .5); g.addColorStop(0, place.sky[0]); g.addColorStop(1, place.sky[1]); c.fillStyle = g; c.fillRect(x0, top, x1 - x0, .52 - top);
  const rnd = seeds(11); c.fillStyle = '#fff0d6'; for (let i = 0; i < 70; i++) { const x = x0 + rnd() * (x1 - x0), y = .1 - rnd() * 7; if (y > top) { c.globalAlpha = .4 + rnd() * .6; blob(c, x, y, .03 + rnd() * .025); } } c.globalAlpha = 1;
  const my = Math.max(top + .75, -2.4); blob(c, 10.6, my, .52); c.fillStyle = place.sky[0]; c.globalAlpha = .18; blob(c, 10.45, my - .1, .13); blob(c, 10.8, my + .15, .09); c.globalAlpha = 1;
  c.fillStyle = place.hill; blob(c, 2.5, .75, 4.6, .8); blob(c, 9.5, .8, 5.5, .65); c.strokeStyle = place.hill; c.lineCap = 'round';
  for (const [x, k] of [[1.1, 1.1], [4.4, .75], [8.2, .85], [12.1, 1.2]]) { c.lineWidth = .11 * k; line(c, x, .5, x + .08 * k, -.35 * k); c.lineWidth = .06 * k; line(c, x + .06 * k, -.1 * k, x - .3 * k, -.6 * k); line(c, x + .08 * k, -.3 * k, x + .4 * k, -.75 * k); for (const [a, b, r] of [[-.35, -.7, .3], [.45, -.85, .34], [.05, -1, .32]]) blob(c, x + a * k, b * k, r * k, r * .6 * k); }
}
export function bedroom(c, x, y) { // an empty bed and a lamp
  c.save(); c.translate(x, y); c.fillStyle = '#ffd98a'; c.globalAlpha = .16; blob(c, 1.02, -.1, .42); c.globalAlpha = 1; c.fillStyle = '#7d4a4a'; c.beginPath(); c.roundRect(-1.4, -.16, .09, .54, .04); c.roundRect(-.62, .02, .09, .36, .04); c.roundRect(-1.38, .16, .84, .11, .03); c.fill();
  c.fillStyle = '#fff0d6'; c.beginPath(); c.roundRect(-1.3, -.02, .27, .17, .08); c.fill(); c.fillStyle = '#4fae9d'; c.beginPath(); c.roundRect(-1.06, .0, .46, .2, .06); c.fill(); c.fillStyle = '#c9f2e5'; c.fillRect(-.94, 0, .07, .2); c.fillRect(-.78, 0, .07, .2);
  c.fillStyle = '#7d4a4a'; c.fillRect(1, -.02, .05, .38); c.beginPath(); c.roundRect(.88, .33, .29, .06, .03); c.fill(); c.fillStyle = '#ffd98a'; shape(c, .93, -.28, 1.12, -.28, 1.22, 0, .83, 0); c.restore();
}

/* ---------- Nora ---------- */
export function nora(c, x, y, k, o = {}) { // face, dx, dy, t (steps), dig, shush, awake, sleep
  const { face = 1, dy = 0, t = 0, dig = 0, shush = 0, awake = 0, sleep = 0 } = o, FUR = '#d3a06c', DARK = '#a87447', LIGHT = '#ecc592', PINK = '#ff8fa8';
  c.save(); c.translate(x, y); c.scale(face * k, k); if (dy) c.rotate(dy * Math.PI / 2); if (sleep) c.translate(0, .06);
  const s = Math.sin(t), step = (px, a) => { const q = Math.sin(t + a); c.fillStyle = DARK; c.beginPath(); c.roundRect(px - .07 + q * .05, .12, .14, .22, .05); c.fill(); c.fillStyle = PINK; blob(c, px + .03 + q * .07, .34 - Math.max(0, q) * .05, .12, .07); };
  if (!sleep) { step(-.24, 0); step(.14, 2.4); }
  c.fillStyle = FUR; at(c, -.1, .04 + (sleep ? .06 : Math.abs(s) * .02), 1, 1, 0, () => { c.beginPath(); c.moveTo(-.38, .12); c.bezierCurveTo(-.42, -.3, -.12, -.36, .1, -.32); c.bezierCurveTo(.42, -.28, .4, .26, .2, .26); c.lineTo(-.24, .26); c.bezierCurveTo(-.34, .26, -.37, .2, -.38, .12); c.fill(); c.fillStyle = LIGHT; blob(c, -.02, .19, .24, .075); });
  if (!sleep) { step(-.12, 3.1); }
  if (dig) { c.fillStyle = DARK; at(c, .3, .16, 1, 1, Math.sin(t * 1.6) * .9 - .2, () => { c.beginPath(); c.roundRect(-.05, -.07, .27, .14, .06); c.fill(); c.fillStyle = PINK; blob(c, .22, 0, .09, .1); }); } else if (!sleep) step(.24, 5.4);
  at(c, .22, -.05 + (sleep ? .14 : s * .012), 1, 1, sleep ? .12 : shush ? -.08 : 0, () => {
    c.fillStyle = DARK; shape(c, -.15, -.16, -.1, -.36, .02, -.2); c.fillStyle = FUR; blob(c, 0, 0, .25, .225); c.fillStyle = LIGHT; blob(c, .1, .08, .15, .11); c.fillStyle = '#6a3430'; c.beginPath(); c.roundRect(.12, -.07, .15, .13, .06); c.fill(); c.fillStyle = '#b06a5c'; blob(c, .18, -.04, .035, .018);
    if (awake) { c.fillStyle = '#fff'; blob(c, .03, -.06, .085); c.fillStyle = INK; blob(c, .04, -.06, .035); c.fillStyle = '#6a3430'; blob(c, .11, .14, .05, .055); }
    else if (sleep) { c.strokeStyle = INK; c.lineWidth = .035; c.lineCap = 'round'; c.beginPath(); c.arc(.03, -.05, .055, .2, 2.9); c.stroke(); }
    else { c.fillStyle = '#fff'; blob(c, .04, -.05, .07); c.fillStyle = INK; blob(c, .06, -.035, .037); c.fillStyle = DARK; c.beginPath(); c.arc(.04, -.05, .078, Math.PI * .95, Math.PI * 2.05); c.fill(); }
    if (shush) { c.fillStyle = '#6a3430'; blob(c, .16, .125, .045, .05); }
    if (!awake) at(c, -.03, -.15, 1, 1, -.18, () => { const sway = s * .03; c.save(); c.beginPath(); c.moveTo(-.21, .05); c.bezierCurveTo(-.16, -.2, -.02, -.28, -.2, -.3); c.bezierCurveTo(-.36, -.31, -.42, -.12, -.46 + sway, .04); c.lineTo(-.38 + sway, .06); c.bezierCurveTo(-.34, -.08, -.32, -.14, -.24, -.12); c.moveTo(-.21, .05); c.bezierCurveTo(-.2, -.24, .12, -.34, .19, .05); c.closePath(); c.clip(); c.fillStyle = '#7be0c6'; c.fillRect(-.6, -.4, 1, .6); c.fillStyle = '#fff'; for (let i = -6; i < 5; i++) { c.save(); c.translate(i * .13, 0); c.rotate(.25); c.fillRect(0, -.6, .055, 1.1); c.restore(); } c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-.24, .0, .46, .085, .04); c.fill(); blob(c, -.42 + sway, .09, .075); });
  });
  c.restore();
}

/* ---------- The neighbours ---------- */
function lids(c, x, y, r, shut, skin) { c.fillStyle = '#fff'; blob(c, x, y, r); c.fillStyle = INK; blob(c, x + r * .3, y, r * .5); if (shut > 0) { c.save(); c.beginPath(); c.arc(x, y, r * 1.08, 0, TAU); c.clip(); c.fillStyle = skin; c.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4 * shut); c.restore(); if (shut >= .95) { c.strokeStyle = INK; c.lineWidth = r * .4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * .7, .3, 2.84); c.stroke(); } } }
const FOES = {
  mole(c, { t, shut }) { // a marsupial mole really has no eyes to speak of, so the sleep shows in the head and the sticks
    const hit = shut ? 0 : Math.max(0, Math.sin(t)), hit2 = shut ? 0 : Math.max(0, -Math.sin(t)); c.fillStyle = '#e8a92c'; blob(c, -.2, .32, .1, .06); blob(c, .04, .33, .1, .06);
    c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(-.4, .3); c.bezierCurveTo(-.5, -.35, -.02, -.5, .16, -.22); c.bezierCurveTo(.28, 0, .22, .33, .05, .33); c.closePath(); c.fill(); c.fillStyle = '#ffe79a'; blob(c, -.05, .14, .15, .17);
    at(c, .1, -.16 + shut * .07, 1, 1, shut * .35, () => { c.fillStyle = '#ff7f96'; c.beginPath(); c.roundRect(-.02, -.09, .22, .17, .07); c.fill(); c.fillStyle = '#c94a66'; blob(c, .15, -.01, .02); blob(c, .1, -.01, .02); c.strokeStyle = '#d6352f'; c.lineWidth = .085; line(c, -.29, -.08, -.03, -.17); });
    c.fillStyle = '#d6352f'; c.fillRect(.13, .08, .34, .22); c.fillStyle = '#fff0d6'; blob(c, .3, .3, .17, .055); blob(c, .3, .08, .17, .055); c.strokeStyle = '#ffcf4a'; c.lineWidth = .025; line(c, .14, .12, .22, .3, .3, .13, .38, .3, .46, .12);
    c.lineCap = 'round'; for (const [px, h, r] of [[.02, hit, .24], [.12, hit2, .38]]) { c.strokeStyle = '#fff'; c.lineWidth = .045; line(c, px, -.02 - h * .14, r, .05 - h * .27); c.fillStyle = '#ff7f96'; blob(c, px, -.02 - h * .14, .065); }
  },
  frog(c, { t, shut, puff = 0 }) {
    const G = '#58c052', D = '#38934a'; c.fillStyle = D; blob(c, -.3, .22, .16, .13, -.5); c.beginPath(); c.roundRect(-.36, .29, .3, .08, .04); c.roundRect(.02, .29, .24, .08, .04); c.fill(); c.fillStyle = G; blob(c, -.08, .08 + shut * .03, .34, .27);
    c.fillStyle = '#d9f0a3'; blob(c, .04, .17, .2, .15); blob(c, .13, .02, .1 + puff * .15, .09 + puff * .16); c.fillStyle = G; blob(c, -.12, -.2 + shut * .03, .13); blob(c, .1, -.2 + shut * .03, .12); lids(c, -.1, -.21 + shut * .03, .085, puff ? .45 : shut, D); lids(c, .13, -.21 + shut * .03, .08, puff ? .45 : shut, D);
    const a = shut ? .5 : Math.sin(t * .5) * .1 - puff * .12; at(c, .16, .04, 1, 1, a, () => { c.strokeStyle = '#ffc93c'; c.lineCap = 'butt'; c.lineWidth = .055; line(c, .04, 0, .3, 0); c.beginPath(); c.roundRect(.1, .0, .14, .1, .04); c.stroke(); c.fillStyle = '#ffc93c'; shape(c, .26, -.03, .42, -.13, .42, .13, .26, .03); c.fillStyle = '#b97b12'; blob(c, .42, 0, .035, .13); }); c.fillStyle = D; blob(c, .27, .12, .07, .06);
  },
  echidna(c, { t, shut }) {
    c.fillStyle = '#8d5a4a'; c.beginPath(); c.roundRect(-.3, .24, .15, .13, .05); c.roundRect(.02, .24, .15, .13, .05); c.fill();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const a = Math.PI * (1.04 + (i + r * .5) / 8.6 * .86), q = .44 - r * .1, w = .085, x = -.08, y = .16; c.fillStyle = i + r & 1 ? '#fff0d6' : '#e2b98a'; shape(c, x + Math.cos(a) * q, y + Math.sin(a) * q * (1 - shut * .12), x + Math.cos(a - w * 1.6) * q * .6, y + Math.sin(a - w * 1.6) * q * .6, x + Math.cos(a + w * 1.6) * q * .6, y + Math.sin(a + w * 1.6) * q * .6); }
    c.fillStyle = '#a56a55'; c.beginPath(); c.moveTo(-.34, .3); c.bezierCurveTo(-.36, .02, -.1, -.12, .08, -.06); c.bezierCurveTo(.2, -.04, .24, .04, .46, .09); c.bezierCurveTo(.5, .12, .48, .15, .44, .15); c.bezierCurveTo(.28, .16, .2, .3, .06, .3); c.closePath(); c.fill(); c.fillStyle = INK; blob(c, .46, .11, .03); lids(c, .15, .03, .065, shut, '#7e4b3c');
    const b = shut ? .8 : 1 + Math.sin(t) * .1; c.strokeStyle = '#fff'; c.lineWidth = .045; c.lineCap = 'round'; line(c, -.14, .1, -.3, -.4); line(c, -.05, .08, -.1, -.46); line(c, .02, .1, .1, -.36); c.fillStyle = '#ffb347'; for (const [x, y] of [[-.3, -.4], [-.1, -.46], [.1, -.36]]) blob(c, x, y, .035);
    c.save(); c.beginPath(); c.ellipse(-.05, .15, .2 * b, .13 * b, -.1, 0, TAU); c.clip(); c.fillStyle = '#e0357a'; c.fillRect(-.4, -.1, .8, .5); c.fillStyle = '#5b1b6e'; for (const x of [-.18, -.03, .12]) c.fillRect(x, -.1, .05, .5); c.fillRect(-.4, .13, .8, .05); c.fillStyle = '#ffd23f'; for (const x of [-.1, .05]) c.fillRect(x, -.1, .015, .5); c.restore(); c.strokeStyle = '#5b1b6e'; c.lineWidth = .04; line(c, .12, .18, .3, .18, .36, .14);
  }
};
export const foe = (c, kind, x, y, k, o = {}) => at(c, x, y, k * (o.face || 1), k, o.tilt || 0, () => { if (o.flat) { c.translate(0, .3); c.scale(1.3, .28); c.translate(0, -.2); } FOES[kind](c, { t: 0, shut: 0, ...o }); });
export function note(c, x, y, k, col, a = 1, two) { c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(k, k); c.fillStyle = c.strokeStyle = col; c.lineWidth = .07; c.lineCap = 'butt'; blob(c, -.1, .2, .12, .09, -.4); if (two) { blob(c, .24, .14, .12, .09, -.4); line(c, 0, .2, 0, -.26); line(c, .34, .14, .34, -.32); c.lineWidth = .13; line(c, -.035, -.24, .375, -.31); } else { line(c, 0, .2, 0, -.3); c.beginPath(); c.moveTo(0, -.32); c.quadraticCurveTo(.04, -.14, .22, -.08); c.quadraticCurveTo(.14, -.02, 0, -.12); c.fill(); } c.restore(); }
export const COLOUR = { mole: '#ffcf4a', frog: '#7be06f', echidna: '#ff8cc0' };
export function sneaking(c, f, t) { // a note with eyes, on its way through the earth
  const w = Math.sin(t * 5) * .06; c.fillStyle = INK; c.globalAlpha = .88; blob(c, f.x, f.y + w, .43); c.globalAlpha = 1; note(c, f.x - .08, f.y - .02 + w, .95, COLOUR[f.kind], 1, true); const y = f.y + .04 + w; for (const s of [-.12, .13]) { c.fillStyle = '#fff'; blob(c, f.x + s, y, .1, .115); c.fillStyle = INK; blob(c, f.x + s + (f.face || 1) * .03, y + .01, .05); }
}

/* ---------- Things ---------- */
export function rock(c, x, y, k = 1, a = 0) { at(c, x, y, k, k, a, () => { c.fillStyle = '#564f6b'; c.beginPath(); c.moveTo(-.45, .2); c.lineTo(-.4, -.18); c.lineTo(-.16, -.42); c.lineTo(.2, -.4); c.lineTo(.44, -.12); c.lineTo(.45, .24); c.lineTo(.24, .43); c.lineTo(-.26, .43); c.closePath(); c.fill(); c.fillStyle = '#8c86a6'; shape(c, -.45, .2, -.4, -.18, -.16, -.42, .2, -.4, .1, -.06, -.2, .12); c.fillStyle = '#c4bfd6'; shape(c, -.16, -.42, .2, -.4, .1, -.06, -.1, -.14); c.fillStyle = '#6f6888'; shape(c, .1, -.06, .2, -.4, .44, -.12, .45, .24, .22, .16); }); }
export function opal(c, x, y, k, t) { at(c, x, y, k, k, 0, () => { const T = ['#7ff0e0', '#ff9ad0', '#ffe27a', '#8fb4ff', '#b6ff9a', '#ffffff'], p = i => { const a = i / 6 * TAU - .5; return [Math.cos(a) * .3, Math.sin(a) * .25]; }; c.fillStyle = INK; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(p(i)[0] * 1.28, p(i)[1] * 1.3); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = T[(i + Math.floor(t * 2)) % 6]; shape(c, -.03, -.03, ...p(i), ...p(i + 1)); } c.fillStyle = '#fff'; blob(c, -.08, -.09, .05, .035, -.5); }); }
export function cup(c, x, y, k) { at(c, x, y, k, k, 0, () => { c.strokeStyle = '#fff0d6'; c.lineWidth = .08; c.beginPath(); c.arc(.3, .02, .13, -1.5, 1.6); c.stroke(); c.fillStyle = '#fff0d6'; c.beginPath(); c.moveTo(-.34, -.16); c.lineTo(.32, -.16); c.bezierCurveTo(.32, .2, .16, .3, 0, .3); c.bezierCurveTo(-.18, .3, -.34, .2, -.34, -.16); c.fill(); c.fillStyle = '#7be0c6'; c.fillRect(-.32, -.02, .625, .08); c.lineWidth = .05; c.lineCap = 'round'; for (const s of [-.12, .1]) { c.beginPath(); c.moveTo(s, -.26); c.quadraticCurveTo(s + .08, -.34, s, -.42); c.quadraticCurveTo(s - .06, -.48, s, -.54); c.stroke(); } }); }
export function snack(c, name, x, y, k = 1) {
  at(c, x, y, k, k, 0, () => {
    if (name === 'toast') { c.fillStyle = '#a65a24'; c.beginPath(); c.roundRect(-.28, -.18, .56, .5, .06); c.fill(); blob(c, -.16, -.17, .17, .14); blob(c, .16, -.17, .17, .14); c.fillStyle = '#f6c572'; c.beginPath(); c.roundRect(-.21, -.15, .42, .4, .04); c.fill(); blob(c, -.12, -.16, .11, .09); blob(c, .12, -.16, .11, .09); c.fillStyle = '#fff3a8'; at(c, 0, .04, 1, 1, .3, () => c.fillRect(-.09, -.07, .18, .14)); }
    if (name === 'carrot') { c.strokeStyle = '#58c052'; c.lineWidth = .07; c.lineCap = 'round'; line(c, .14, -.14, .16, -.4); line(c, .14, -.14, .36, -.32); line(c, .14, -.14, .4, -.14); c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(-.36, .36); c.quadraticCurveTo(-.24, .02, .02, -.2); c.quadraticCurveTo(.18, -.28, .24, -.12); c.quadraticCurveTo(.22, .06, -.36, .36); c.fill(); c.strokeStyle = '#d3601a'; c.lineWidth = .035; line(c, -.02, -.06, .06, .02); line(c, -.16, .12, -.08, .18); }
    if (name === 'cocoa') { c.strokeStyle = '#d6352f'; c.lineWidth = .08; c.beginPath(); c.arc(.24, .08, .13, -1.5, 1.6); c.stroke(); c.fillStyle = '#d6352f'; c.beginPath(); c.roundRect(-.28, -.16, .52, .5, .09); c.fill(); c.fillStyle = '#6b3420'; blob(c, -.02, -.16, .26, .08); c.fillStyle = '#fff'; blob(c, -.1, -.2, .09, .07); blob(c, .07, -.19, .09, .07); }
    if (name === 'cheese') { c.fillStyle = '#ffcf4a'; shape(c, -.36, .06, .26, -.28, .36, .06); c.fillRect(-.36, .04, .72, .26); c.fillStyle = '#e2a020'; c.fillRect(-.36, .04, .72, .04); blob(c, -.16, .2, .07); blob(c, .14, .17, .06); blob(c, .16, -.08, .06, .045); }
    if (name === 'pie') { c.fillStyle = '#b96a2c'; shape(c, -.34, .06, .34, .06, .24, .34, -.24, .34); c.fillStyle = '#f0b566'; c.beginPath(); c.ellipse(0, .06, .38, .27, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#7c2f4c'; for (const s of [-.14, 0, .14]) blob(c, s, -.06, .03, .07, s); }
    if (name === 'pudding') { c.fillStyle = '#fff'; blob(c, 0, .3, .38, .07); c.fillStyle = '#ffd98a'; shape(c, -.2, -.16, .2, -.16, .3, .28, -.3, .28); c.fillStyle = '#a4501f'; blob(c, 0, -.16, .2, .08); c.beginPath(); c.roundRect(-.2, -.16, .1, .2, .05); c.roundRect(.04, -.16, .1, .27, .05); c.fill(); c.fillStyle = '#d6352f'; blob(c, 0, -.27, .08); }
  });
}
