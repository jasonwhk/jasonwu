/* Everything that is painted. The world is 224 x 256 units; the canvas is already scaled when these are called. */
import { yAt, ham, swing } from './engine.js';
export const INK = '#14342b';
const TAU = Math.PI * 2;
export const LOOKS = {
  alley: { sky: '#ff9fb2', far: '#fa8aa1', near: '#f0708c' }, kitchen: { sky: '#a9e6d2', far: '#93dac3', near: '#74c9ae' }, pantry: { sky: '#ffcb45', far: '#f8b92a', near: '#e59f17' },
  cold: { sky: '#bfe8fb', far: '#a5daf3', near: '#83c5e8' }, sunset: { sky: '#ff9a56', far: '#fb8443', near: '#e96a35' }, night: { sky: '#2c4a96', far: '#253f85', near: '#1c3170' },
};
const path = (c, f, s = INK, w = 1.1) => { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
const oval = (c, x, y, rx, ry, f, s, w, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); path(c, f, s, w); };
const box = (c, x, y, w, h, r, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); path(c, f, s, lw); };
const line = (c, pts, s = INK, w = 1.1) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

/* ---------- Behind the stage. V is the visible part of the world. ---------- */
export function backdrop(c, look, V) {
  const K = LOOKS[look], w = V.r - V.l, h = V.b - V.t; c.fillStyle = K.sky; c.fillRect(V.l, V.t, w, h); const from = Math.floor(V.l / 56) - 1, to = Math.ceil(V.r / 56);
  if (look === 'alley' || look === 'sunset' || look === 'night') {
    if (look !== 'alley') oval(c, look === 'night' ? 182 : 40, look === 'night' ? 44 : 128, look === 'night' ? 21 : 62, look === 'night' ? 21 : 62, look === 'night' ? '#fff3c4' : '#ffc062', null);
    if (look === 'night') { c.fillStyle = '#fff3c4'; for (let i = 0; i < 90; i++) { const x = V.l + hash(i) * w, y = V.t + hash(i + .5) * h * .8; c.beginPath(); c.arc(x, y, .5 + hash(i + .2) * .6, 0, TAU); c.fill(); } }
    for (let i = from; i <= to; i++) { const x = i * 56 + 8, top = 74 + hash(i + 3) * 70; c.fillStyle = K.far; c.fillRect(x, top, 46, V.b - top); /* water tanks and chimneys on the roofs */
      if (hash(i + 9) > .45) { c.beginPath(); c.moveTo(x + 10, top - 26); c.lineTo(x + 20, top - 35); c.lineTo(x + 30, top - 26); c.fill(); c.fillRect(x + 11, top - 26, 18, 16); c.fillRect(x + 13, top - 12, 2, 12); c.fillRect(x + 25, top - 12, 2, 12); } else c.fillRect(x + 28, top - 12, 8, 12);
      c.fillStyle = look === 'night' ? '#ffd76a' : K.sky; for (let r = 0; r < 9; r++) for (let q = 0; q < 3; q++) if (hash(i * 31 + r * 7 + q) > (look === 'night' ? .72 : .35)) c.fillRect(x + 7 + q * 13, top + 10 + r * 19, 7, 10); }
  } else if (look === 'kitchen') {
    c.strokeStyle = K.far; c.lineWidth = 1.2; c.beginPath(); for (let y = Math.floor(V.t / 14) * 14; y < V.b; y += 14) { c.moveTo(V.l, y); c.lineTo(V.r, y); const o = y / 14 & 1 ? 0 : 14; for (let x = Math.floor(V.l / 28) * 28 + o; x < V.r; x += 28) { c.moveTo(x, y); c.lineTo(x, y + 14); } } c.stroke();
    for (let i = from; i <= to; i++) { const x = i * 56 + 20, y = 22 + hash(i + 2) * 5; line(c, [[x, V.t], [x, y]], K.near, 2.4); if (i & 1) { oval(c, x, y + 15, 12, 12, K.near, null); oval(c, x, y + 15, 8.5, 8.5, K.far, null); } else { box(c, x - 11, y + 4, 22, 14, [1, 1, 6, 6], K.near, null); } }
  } else if (look === 'pantry') {
    for (let y = 40; y < V.b; y += 52) { c.fillStyle = K.near; c.fillRect(V.l, y, w, 3); for (let x = Math.floor(V.l / 19) * 19, i = 0; x < V.r; x += 19, i++) { const q = hash(x * 3 + y), tall = 15 + q * 13; c.fillStyle = K.far; if (q > .82) continue; c.beginPath(); c.roundRect(x + 2, y - tall, 14, tall, q > .4 ? [3, 3, 1, 1] : 6); c.fill(); if (q > .4) { c.fillStyle = K.near; c.fillRect(x + 3, y - tall - 2, 12, 3); c.fillStyle = K.sky; c.fillRect(x + 4, y - tall * .6, 10, tall * .3); } } }
  } else {
    c.fillStyle = K.far; for (let i = from; i <= to; i++) c.fillRect(i * 56, V.t, 1.6, h); for (let i = 0; i < 46; i++) { const x = V.l + hash(i) * w, y = V.t + hash(i + .3) * h, r = 2 + hash(i + .7) * 3.4; c.strokeStyle = '#e4f6ff'; c.lineWidth = .9; c.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + i; c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); }
  }
}

/* ---------- Things that stand still ---------- */
export function ladder(c, l) {
  const x = l.x, a = l.top, b = l.bot, gap = l.broken ? [a + (b - a) * .36, a + (b - a) * .7] : null; c.lineCap = 'butt';
  for (const [col, w] of [[INK, 3.4], ['#fffdf4', 1.6]]) {
    for (const [y0, y1] of gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]]) { line(c, [[x - 4.6, y0], [x - 4.6, y1]], col, w); line(c, [[x + 4.6, y0], [x + 4.6, y1]], col, w); }
    for (let y = b - 4; y > a + 2; y -= 5.2) if (!gap || y < gap[0] - .5 || y > gap[1] + 1) line(c, [[x - 4.4, y], [x + 4.4, y]], col, w === 3.4 ? 2.7 : 1.1);
  }
}
export function plat(c, p, look, i, L) {
  if (p.kind === 'pick') return; const { x0, x1, y0, y1 } = p, wide = x1 - x0, ground = y0 > 240; c.save(); c.translate(x0, y0); c.transform(1, (y1 - y0) / wide, 0, 1, 0, 0); c.lineJoin = 'round';
  if (ground) { c.fillStyle = INK; c.fillRect(-400, 0, wide + 800, 60); c.fillStyle = look === 'cold' ? '#eefaff' : look === 'kitchen' ? '#fffdf4' : '#2f8f5b'; c.fillRect(-400, 1.2, wide + 800, 5.6); if (look === 'kitchen') { c.fillStyle = '#e8432e'; for (let x = -400; x < wide + 400; x += 12) c.fillRect(x, 1.2, 6, 5.6); } }
  else if (p.kind === 'belt') box(c, 0, 0, wide, 8, 4, '#5c6f7c', INK, 1.2);
  else if (look === 'alley') { /* baguettes */ box(c, 0, 0, wide, 8, 4, '#f2b04a', INK, 1.2); c.save(); c.beginPath(); c.roundRect(.6, .6, wide - 1.2, 6.8, 3.6); c.clip(); c.fillStyle = '#d98a2b'; c.fillRect(0, 5.4, wide, 3); for (let x = 9; x < wide - 4; x += 15) line(c, [[x, 5.4], [x + 7, 1.6]], '#fff0c2', 2.2); c.restore(); }
  else if (look === 'sunset') { /* salami */ const l = x0 === 112, r = x1 === 112; box(c, 0, 0, wide, 8, [l ? 0 : 4, r ? 0 : 4, r ? 0 : 4, l ? 0 : 4], '#c92f3b', INK, 1.2); c.fillStyle = '#ffd3cf'; for (let k = 0; k < wide / 3.4; k++) { c.beginPath(); c.ellipse(3 + hash(k + i) * (wide - 6), 1.9 + hash(k + i + .4) * 4.4, .5 + hash(k) * .7, .5 + hash(k) * .5, 0, 0, TAU); c.fill(); } }
  else if (look === 'cold') { box(c, 0, 0, wide, 8, 2, '#5fb4e6', INK, 1.2); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(.6, .6); c.lineTo(wide - .6, .6); c.lineTo(wide - .6, 2.6); for (let x = wide - 4; x > 2; x -= 7) c.quadraticCurveTo(x + 2, 5.4, x - 1, 2.6); c.lineTo(.6, 2.6); c.fill(); }
  else if (look === 'night') { /* one floor of the club sandwich */ const lay = [...new Set(L.plats.map(q => q[1]))].sort((a, b) => b - a).indexOf(y0); if (lay > 0) filling(c, wide, lay, x0); }
  else { box(c, 0, 0, wide, 7, 1.5, look === 'pantry' ? '#1f8a70' : '#e8432e', INK, 1.2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(1.4, 1, wide - 2.8, 1.5); }
  c.restore();
}
function filling(c, w, k, x0) { /* toast on top, something tasty below; world x keeps the pieces in step */
  const f = ['', '#5fc24c', '#f04a34', '#ffc72e', '#f79db0'][k]; c.beginPath(); c.moveTo(0, 5); for (let x = 0; x < w; x += 2) c.lineTo(x, 9.6 + Math.sin((x + x0) * (k === 1 ? .8 : .33)) * (k === 3 ? .5 : 1.5)); c.lineTo(w, 9.6); c.lineTo(w, 5); c.closePath(); path(c, f, INK, 1);
  c.fillStyle = '#f7c877'; c.fillRect(0, 0, w, 6); c.fillStyle = '#c97c2c'; c.fillRect(0, 0, w, 1.8); line(c, [[0, 0], [w, 0]], INK, 1.1); line(c, [[0, 6.2], [w, 6.2]], INK, .8);
}
export function sandwichSides(c, L) { /* close the ends of each layer */ for (const y of [208, 172, 136, 100]) { const q = L.plats.filter(p => p[1] === y), a = Math.min(...q.map(p => p[0])), b = Math.max(...q.map(p => p[2])); line(c, [[a, y], [a, y + 9]]); line(c, [[b, y], [b, y + 9]]); } }
export function fryer(c, x, y, t, hot) {
  box(c, x - 9, y - 15, 18, 15, [1, 1, 4, 4], '#ffcf33', INK, 1.3); box(c, x - 10.5, y - 17.5, 21, 4, 2, '#e8432e', INK, 1.2); c.fillStyle = INK; c.font = '6px "Sonsie One"'; c.textAlign = 'center'; c.fillText('HOT', x, y - 4);
  for (let i = 0; i < 3; i++) { const q = (t * (hot ? 2 : .8) + i / 3) % 1; oval(c, x - 5 + i * 5, y - 18 - q * (hot ? 16 : 8), 2 * (1 - q) + .3, 2.4 * (1 - q) + .3, '#ff6a2b', null); }
}
export function shaft(c, l, V) { c.fillStyle = 'rgba(20,52,43,.13)'; c.fillRect(l.x - 2, l.top - 12, l.w + 4, V.b - l.top + 12); line(c, [[l.x + l.w / 2, l.top - 8], [l.x + l.w / 2, V.b]], INK, .9); box(c, l.x - 3, l.top - 16, l.w + 6, 8, 2, '#1f8a70', INK, 1.2); }
export function car(c, q) { box(c, q.x0, q.y, q.x1 - q.x0, 6, 2, '#fffdf4', INK, 1.3); c.fillStyle = '#e8432e'; const m = (q.x0 + q.x1) / 2, d = Math.sign(q.v); c.beginPath(); c.moveTo(m - 4, q.y + 3 - d * 1.4); c.lineTo(m + 4, q.y + 3 - d * 1.4); c.lineTo(m, q.y + 3 + d * 1.8); c.fill(); }
export function belt(c, p, t) { c.save(); c.beginPath(); c.roundRect(p.x0 + .6, p.y0 + .6, p.x1 - p.x0 - 1.2, 6.8, 3.4); c.clip(); const d = Math.sign(p.belt), o = ((t * p.belt) % 14 + 14) % 14; c.strokeStyle = '#ffcf33'; c.lineWidth = 1.7; c.beginPath(); for (let x = p.x0 - 14 + o; x < p.x1 + 14; x += 14) { c.moveTo(x - d * 1.8, p.y0 + 1.6); c.lineTo(x + d * 1.8, p.y0 + 4); c.lineTo(x - d * 1.8, p.y0 + 6.4); } c.stroke(); c.restore(); }
export function pick(c, x, y, out = 0) { /* a cocktail stick with an olive on top */ c.save(); c.translate(x, y - out * 60); c.rotate(out * 3); c.globalAlpha = 1 - out; c.fillStyle = '#c97c2c'; c.fillRect(-5, 0, 10, 6); line(c, [[0, -7], [0, 16]], INK, 2.6); line(c, [[0, -7], [0, 15]], '#ffe7a8', 1.3); oval(c, 0, -8.5, 4.4, 3.8, '#8fbf2f', INK, 1.1); oval(c, 1.7, -8.8, 1.3, 1.3, '#e8432e', null); c.restore(); }
export function rollingPin(c, x, y, a = 0) { c.save(); c.translate(x, y); c.rotate(a); box(c, -9.5, -1.2, 19, 2.4, 1.2, '#e8432e', INK, .9); box(c, -6, -2.9, 12, 5.8, 2, '#ffd79a', INK, 1.1); c.fillStyle = '#fff3d9'; c.fillRect(-4, -1.7, 8, 1.1); c.restore(); }
export function treat(c, q, t) {
  const y = q.y - 6 + Math.sin(t * 3 + q.x) * .8, x = q.x;
  if (q.kind === 'cherries') { line(c, [[x - 3, y + 2], [x + 1, y - 5], [x + 3, y + 1]], '#1f8a4c', 1.2); oval(c, x - 3.2, y + 2.6, 2.9, 2.9, '#e0223a', INK, 1); oval(c, x + 3, y + 1.8, 2.9, 2.9, '#e0223a', INK, 1); }
  else if (q.kind === 'cheese') { c.beginPath(); c.moveTo(x - 6, y + 4); c.lineTo(x + 6, y + 4); c.lineTo(x + 6, y - .5); c.lineTo(x - 6, y + .5); c.lineTo(x + 3, y - 4.5); c.lineTo(x + 6, y - .5); c.lineTo(x + 6, y + 4); c.closePath(); path(c, '#ffd23c', INK, 1); oval(c, x + 1, y + 2, 1.2, 1, '#d99a13', null); oval(c, x - 3, y + 2.3, .8, .7, '#d99a13', null); }
  else { for (const [col, w] of [[INK, 3.6], ['#b8621f', 1.9]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x - 2.5, y, 2.8, 3.4, 0, 0, TAU); c.moveTo(x + 5.3, y); c.ellipse(x + 2.5, y, 2.8, 3.4, 0, 0, TAU); c.stroke(); } }
}
export function sandwich(c, x, y, k = 1) { /* the stolen lunch */
  c.save(); c.translate(x, y); c.scale(k, k); box(c, -12, -1.8, 24, 1.8, .9, '#fffdf4', INK, 1); const toast = b => { box(c, -9, b - 3.6, 18, 3.6, 1.2, '#f7c877', INK, 1); c.fillStyle = '#c97c2c'; c.fillRect(-8, b - 3.1, 16, .9); }, leaf = b => { c.beginPath(); c.moveTo(-10, b - 2); for (let i = 0; i <= 10; i++) c.lineTo(-10 + i * 2, b + (i % 2 ? -.4 : .9)); c.lineTo(10, b - 2); c.closePath(); path(c, '#5fc24c', INK, .9); };
  toast(-1.8); box(c, -9.6, -7.6, 19.2, 2.4, 1, '#f04a34', INK, .9); leaf(-7.4); toast(-9.2); box(c, -9.8, -14.8, 19.6, 2.2, .8, '#ffc72e', INK, .9); box(c, -9.4, -16.8, 18.8, 2.2, 1, '#f79db0', INK, .9); toast(-16.6); line(c, [[0, -20], [0, -24]], INK, 1.6); oval(c, 0, -25, 3.2, 2.8, '#8fbf2f', INK, 1); oval(c, 1.2, -25.2, 1, 1, '#e8432e', null); c.restore();
}

/* ---------- Bruce ---------- */
/* pose: 'sit' | 'grab' | 'throw' | 'fall' | 'share' */
export function moose(c, x, y, face, t, pose, holds) {
  c.save(); c.translate(x, y); c.scale(face, 1); c.lineJoin = c.lineCap = 'round'; const B = '#8a4b2a', D = '#6d371c', bob = Math.sin(t * 2.4) * .6, arm = pose === 'grab' ? -1 : pose === 'throw' ? 1 : 0;
  oval(c, -9, -3, 9, 3.8, D, INK, 1.2); oval(c, 8, -3, 9, 3.8, D, INK, 1.2); /* feet */
  oval(c, 0, -13 + bob * .4, 15, 12.5, B, INK, 1.4); oval(c, 2, -10.5 + bob * .4, 9, 8.5, '#c98a57', null);
  /* the far arm */
  c.save(); c.translate(-11, -19); c.rotate(arm < 0 ? 1.2 : .5); oval(c, 0, 6, 4, 8, B, INK, 1.2); c.restore();
  c.save(); c.translate(3, -26 + bob); if (pose === 'fall') c.rotate(Math.sin(t * 9) * .2); /* antlers */
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(6, -5); c.beginPath(); c.moveTo(-1, 1); c.quadraticCurveTo(5, 1, 7, -3); c.lineTo(10, -1); c.lineTo(10.5, -5); c.lineTo(15, -4.5); c.lineTo(13.6, -9); c.lineTo(17, -11); c.lineTo(12, -13); c.lineTo(11, -16.5); c.lineTo(7.4, -12.5); c.quadraticCurveTo(3, -9, 3.4, -4.5); c.quadraticCurveTo(1, -4, -1, -3); c.closePath(); path(c, '#ffe7a8', INK, 1.2); c.restore(); }
  oval(c, -9.5, -1.5, 4.4, 2.3, B, INK, 1.1, -.4); oval(c, 9, -2, 4.4, 2.3, B, INK, 1.1, .4); /* ears */
  oval(c, 0, 0, 9, 8, B, INK, 1.4); oval(c, 3.4, 6.4 + (pose === 'sit' ? Math.sin(t * 9) * .5 : 0), 10, 6.8, '#b5703f', INK, 1.4);
  c.fillStyle = INK; for (const nx of [0, 7.6]) { c.beginPath(); c.ellipse(nx, 5, 1.3, 1.8, .2, 0, TAU); c.fill(); } c.beginPath(); if (pose === 'fall') oval(c, 4, 10, 2, 1.6, INK, null); else { c.arc(3.6, 7, 4.4, .35, 2.6); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); }
  for (const ex of [-2.4, 4.6]) { oval(c, ex, -2.6, 2.9, 3.2, '#fff', INK, 1); if (pose === 'fall') { line(c, [[ex - 1.4, -4], [ex + 1.4, -1.2]], INK, 1); line(c, [[ex - 1.4, -1.2], [ex + 1.4, -4]], INK, 1); } else oval(c, ex + .9, -2 + (arm > 0 ? .8 : 0), 1.3, 1.5, INK, null); }
  if (pose !== 'share' && pose !== 'fall') { line(c, [[-5.4, -7.4], [0, -5.6]], INK, 1.8); line(c, [[8, -7.2], [3, -5.6]], INK, 1.8); } c.restore();
  /* the napkin round his neck */
  c.beginPath(); c.moveTo(-8, -20 + bob); c.quadraticCurveTo(3, -14, 13, -19 + bob); c.lineTo(5, -6.5); c.closePath(); path(c, '#fffdf4', INK, 1.1); c.fillStyle = '#e8432e'; for (const [a, b] of [[-3, -16], [3, -15], [8, -15.6], [1, -12], [6, -11.8]]) c.fillRect(a, b + bob * .5, 2.6, 2.2);
  c.save(); c.translate(12, -18); c.rotate(arm < 0 ? .15 : arm > 0 ? -1.2 : -.35); oval(c, 0, 6.5, 4.2, 8.5, B, INK, 1.2); oval(c, 0, 13, 3.8, 3.2, D, INK, 1.1); c.restore();
  if (holds && arm < 0) { c.save(); c.translate(-14, -7); foe(c, { what: holds, x: 0, y: 6, a: 0, ladder: -1, dir: 1 }, t); c.restore(); } c.restore();
}

/* ---------- Olive ---------- */
/* mode: 'stand' | 'walk' | 'climb' | 'jump' | 'lost' | 'cheer' */
export function olive(c, h, mode, t) {
  c.save(); c.translate(h.x, h.y); if (mode === 'lost') { c.translate(0, -8); c.rotate(Math.min(t * 7, Math.PI / 2) * -h.face); c.translate(0, 8); } if (mode !== 'climb') c.scale(h.face, 1); c.lineCap = c.lineJoin = 'round';
  const s = Math.sin(h.walk * .42), SKIN = '#c97f4e', TOP = '#1d6fd1', APRON = '#fffdf4', HAIR = '#3a1712', w = 1;
  const leg = (x, dx, dy) => { line(c, [[x, -6], [x + dx, -1.4 + dy]], INK, 3.6); line(c, [[x, -6], [x + dx, -1.6 + dy]], '#243f8f', 1.9); box(c, x + dx - 1.6, -2.5 + dy, 4.4, 2.5, 1.1, '#e8432e', INK, .8); };
  if (mode === 'climb') { leg(-2, -.6, s * 1.8 - .8); leg(1.6, -.6, -s * 1.8 - .8); } else if (mode === 'jump') { leg(-1.6, -3, -1.6); leg(1.6, 1.8, -2.2); } else if (mode === 'walk') { leg(-1, s * 3, -Math.max(0, s) * .8); leg(1, -s * 3, -Math.max(0, -s) * .8); } else { leg(-1.8, 0, 0); leg(1.6, 0, 0); }
  const arm = (x, y, x1, y1) => { line(c, [[x, y], [x1, y1]], INK, 3.4); line(c, [[x, y], [x1, y1]], TOP, 1.8); oval(c, x1, y1, 1.5, 1.5, SKIN, INK, .8); };
  if (mode === 'climb') { arm(-3, -10, -4.4, -14 + s * 2); arm(3, -10, 4.4, -14 - s * 2); } else if (mode === 'cheer') { arm(-3, -10, -6, -15 + Math.sin(t * 12)); } else if (!h.pin) arm(-2.6, -10, mode === 'jump' ? -6 : -2.6 - s * 2.6, mode === 'jump' ? -13 : -6.6);
  box(c, -3.8, -12, 7.6, 7, 2.2, TOP, INK, w); if (mode !== 'climb') { box(c, -1.6, -10.4, 5.2, 6, 1.2, APRON, null); } else line(c, [[-3.4, -7.4], [3.4, -7.4]], APRON, 1.4);
  /* head, bun and paper hat */
  oval(c, -4.6, -16, 2.3, 2.3, HAIR, INK, .8); oval(c, 0, -15.4, 4.9, 4.7, mode === 'climb' ? HAIR : SKIN, INK, w);
  if (mode !== 'climb') { c.beginPath(); c.arc(0, -15.4, 4.4, Math.PI * .75, Math.PI * 1.75); c.quadraticCurveTo(-.6, -16.4, -2, -12.4); c.closePath(); path(c, HAIR, null); if (mode === 'lost') { line(c, [[1, -16], [2.4, -14.6]], INK, .8); line(c, [[2.4, -16], [1, -14.6]], INK, .8); } else { oval(c, 1.4, -15.3, .75, 1.1, INK, null); oval(c, 4, -15.3, .65, 1, INK, null); } c.beginPath(); c.arc(2.6, -13.6, 1.2, 0, Math.PI); c.strokeStyle = INK; c.lineWidth = .8; c.stroke(); }
  c.beginPath(); c.moveTo(-5.6, -18); c.lineTo(5.4, -18); c.lineTo(3.6, -22.6); c.quadraticCurveTo(0, -20.8, -4, -22.6); c.closePath(); path(c, '#fffdf4', INK, w); line(c, [[-4.6, -19.3], [4.4, -19.3]], '#e8432e', 1.2);
  if (h.pin && mode !== 'lost') { if (swing(h) === 'up') { arm(2, -10, 2.4, -15); rollingPin(c, 1.5, -25, 0); } else { arm(2, -10, 7, -8); rollingPin(c, 13, -6.4, Math.PI / 2.3); } } else if (mode === 'cheer') arm(3, -10, 6, -15 - Math.sin(t * 12)); else if (mode !== 'climb') arm(2.4, -10, mode === 'jump' ? 6 : 2.6 + s * 2.6, mode === 'jump' ? -12.4 : -6.4);
  c.restore();
}

/* ---------- What comes towards you ---------- */
export function foe(c, f, t, scared) {
  c.save(); c.translate(f.x, f.y - 6); c.lineJoin = 'round';
  if (f.what === 'barrel') {
    if (f.ladder >= 0) { box(c, -7, -5.4, 14, 10.8, 3.4, '#3fae49', INK, 1.3); line(c, [[-3.8, -5], [-3.8, 5]], '#ffd23c', 1.8); line(c, [[3.8, -5], [3.8, 5]], '#ffd23c', 1.8); }
    else { c.rotate(f.a); oval(c, 0, 0, 6, 6, '#ffd23c', INK, 1.3); oval(c, 0, 0, 4.2, 4.2, '#3fae49', INK, .9); line(c, [[-1.5, -3.7], [-1.5, 3.7]], '#1f7a35', .9); line(c, [[1.5, -3.7], [1.5, 3.7]], '#1f7a35', .9); oval(c, 0, 0, 1.2, 2.5, '#c5ec5b', INK, .7, .6); }
  } else if (f.what === 'bowl') { for (const k of [-1, 1]) { c.beginPath(); for (let i = 0; i <= 5; i++) c.lineTo(k * 2.4 + Math.sin(t * 5 + i + k) * 1, -2 - i * 1.7); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); } c.beginPath(); c.moveTo(-7, -2); c.quadraticCurveTo(-6, 6, 0, 6); c.quadraticCurveTo(6, 6, 7, -2); c.closePath(); path(c, '#fffdf4', INK, 1.2); oval(c, 0, -2, 7, 1.9, '#ff6a2b', INK, 1.1); line(c, [[-5, 1.8], [5, 1.8]], '#2a7bd0', 1.2); }
  else if (f.what === 'bagel') { c.rotate(f.a); oval(c, 0, 0, 6.2, 6.2, '#d98a2b', INK, 1.3); oval(c, 0, 0, 1.9, 1.9, INK, null); c.fillStyle = '#fff0c2'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(Math.cos(i * .9) * 4, Math.sin(i * .9) * 4, .6, 0, TAU); c.fill(); } }
  else { /* chili */ const s = Math.sin(t * 13 + f.id) * 1.2, col = scared ? '#fff0c2' : '#f0302b'; c.scale(f.dir || 1, 1); line(c, [[-2, 3], [-2.4 - s, 6]], INK, 1.5); line(c, [[2, 3], [2.4 + s, 6]], INK, 1.5); c.beginPath(); c.moveTo(-4.6, -3); c.quadraticCurveTo(-6, 3.4, 0, 4.4); c.quadraticCurveTo(6, 4.6, 8, .4); c.quadraticCurveTo(4.6, 1.4, 4.8, -3); c.quadraticCurveTo(0, -7, -4.6, -3); path(c, col, INK, 1.2); c.beginPath(); c.moveTo(-4, -4.2); c.quadraticCurveTo(-1, -10 + s * .4, 1.4, -9.4); c.quadraticCurveTo(1, -7, 4, -4.4); c.closePath(); path(c, '#3fae49', INK, 1); oval(c, -.6, -1.4, 1.5, 1.7, '#fff', INK, .7); oval(c, 3, -1.4, 1.5, 1.7, '#fff', INK, .7); oval(c, -.1, -1.1, .7, .8, INK, null); oval(c, 3.5, -1.1, .7, .8, INK, null); }
  c.restore();
}
export function hang(c, q, t) { const b = ham(q, t); line(c, [[q[0], q[1] - 1], [b.x, b.y]], INK, 1.8); c.save(); c.translate(b.x, b.y); c.rotate(-b.a); line(c, [[0, -9], [0, -4]], INK, 3.6); line(c, [[0, -9], [0, -4]], '#fff3d9', 1.8); oval(c, 0, 1, 5.6, 7.4, '#e8607a', INK, 1.3); oval(c, -1.4, 0, 1.6, 3.4, '#ffb9c4', null); c.restore(); }
export function star(c, x, y, r, f, a = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i & 1 ? r * .45 : r, g = a + i * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(g) * q, y + Math.sin(g) * q); } c.closePath(); path(c, f, INK, .9); }
