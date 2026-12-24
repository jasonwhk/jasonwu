/* Everything that is drawn. One unit is one tile, and a tile's middle is on whole numbers. */
import { W, H } from './engine.js';
const TAU = Math.PI * 2, INK = '#3a1030', sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const FRINGE = ['#ff3f86', '#ffd23f', '#18b8bd', '#ff7a2e', '#8a4bf0'], EMBER = ['#e3170a', '#ff5a1f', '#ff8a1f', '#ffc21f', '#ff5a1f'];
const blob = (c, x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };

/* ---------- The maze ---------- */
export function board(level, u) { // u is the size of a tile in real pixels; the outer walls are cut in half
  const { maze, floor, floor2, wall, edge } = level, out = sheet((W - 1) * u, (H - 1) * u), c = out.getContext('2d'), solid = (x, y) => maze[y]?.[x] === '#';
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  c.scale(u, u); c.fillStyle = floor; c.fillRect(0, 0, W, H); c.fillStyle = floor2;
  for (let i = 0; i < 420; i++) { c.save(); c.translate(rnd() * W, rnd() * H); c.rotate(rnd() * 6); if (i % 3) c.fillRect(-.12, -.05, .24, .1); else blob(c, 0, 0, .08); c.restore(); }
  const layer = tint => {
    const l = sheet(out.width, out.height), g = l.getContext('2d'), i = .13, a = .5 - i; g.scale(u, u); g.fillStyle = wall[0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!solid(x, y)) continue;
      g.beginPath(); g.roundRect(x - a, y - a, 2 * a, 2 * a, .27); g.fill(); const r = solid(x + 1, y), d = solid(x, y + 1); if (r) g.fillRect(x, y - a, 1, 2 * a); if (d) g.fillRect(x - a, y, 2 * a, 1); if (r && d && solid(x + 1, y + 1)) g.fillRect(x, y, 1, 1); }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(6.6, 8.6, 4.8, 2.8, .4); g.fill(); g.fillRect(8.45, 7.4, 1.1, 1.6); // the room with the cake
    g.globalCompositeOperation = 'source-atop'; if (tint) { g.fillStyle = tint; g.fillRect(-1, -1, W + 2, H + 2); return l; }
    for (let n = Math.ceil(H / .46); n >= 0; n--) { const y = n * .46 - .5, col = wall[n % 3]; g.fillStyle = edge + '55'; for (const pass of [0, 1]) { if (pass) g.fillStyle = col; g.beginPath(); g.rect(-1, y - .5, W + 2, .5); for (let x = -.5 + (n % 2) * .14; x < W; x += .28) { g.moveTo(x + .14, y); g.arc(x, y + (pass ? 0 : .06), .14, 0, Math.PI); } g.fill(); } }
    return l;
  };
  const top = layer(), under = layer(edge); c.setTransform(1, 0, 0, 1, 0, 0); for (const k of [.17, .11, .05]) c.drawImage(under, 0, k * u); c.drawImage(top, 0, 0);
  c.scale(u, u); cake(c, 9, 10.75); c.lineWidth = .07; ['#ff3f86', '#ffd23f', '#18b8bd', '#ff7a2e', '#8a4bf0', '#ff3f86'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.roundRect(8.47 + i * .18, 7.75, .15, .62 + (i % 2) * .12, .05); c.fill(); }); c.fillStyle = edge; c.beginPath(); c.roundRect(8.35, 7.62, 1.3, .17, .08); c.fill();
  return out;
}
function cake(c, x, y) {
  c.save(); c.translate(x, y); c.fillStyle = INK; c.beginPath(); c.roundRect(-1.02, -.27, 2.04, .83, .2); c.roundRect(-.75, -.86, 1.5, .8, .2); c.fill(); c.fillStyle = '#fff7e6'; c.beginPath(); c.roundRect(-.95, -.2, 1.9, .69, .14); c.fill(); c.fillStyle = '#ffb7cf'; c.beginPath(); c.roundRect(-.68, -.79, 1.36, .62, .14); c.fill();
  c.fillStyle = '#e0246f'; for (let i = 0; i < 7; i++) blob(c, -.81 + i * .27, -.16, .135, .15); c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) blob(c, -.54 + i * .27, -.74, .135, .13);
  for (let i = 0; i < 3; i++) { c.fillStyle = FRINGE[i + 2]; c.fillRect(-.45 + i * .4, -1.18, .1, .4); c.fillStyle = '#ffb01f'; blob(c, -.4 + i * .4, -1.29, .09, .14); } c.restore();
}

/* ---------- Sweets ---------- */
export function sweet(u, col) { const n = Math.ceil(u), l = sheet(n, n), c = l.getContext('2d'); c.scale(n, n); c.translate(.5, .5); c.scale(1.18, 1.18); c.rotate(-.5); c.fillStyle = col; c.beginPath(); c.moveTo(-.29, -.13); c.lineTo(0, 0); c.lineTo(-.29, .13); c.closePath(); c.moveTo(.29, -.13); c.lineTo(0, 0); c.lineTo(.29, .13); c.closePath(); c.fill(); blob(c, 0, 0, .155); c.fillStyle = '#fff'; c.globalAlpha = .75; blob(c, -.04, -.05, .055); return l; }
export function chilli(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-.35); const p = new Path2D('M-.28 -.3C-.02 -.42 .22 -.28 .2 0C.18 .3 -.08 .5 -.4 .5C-.2 .38 -.12 .24 -.16 .04C-.2 -.08 -.32 -.14 -.28 -.3Z'); c.strokeStyle = '#fff'; c.lineWidth = .22; c.lineJoin = 'round'; c.stroke(p); c.strokeStyle = INK; c.lineWidth = .09; c.stroke(p); c.fillStyle = '#e3170a'; c.fill(p); c.fillStyle = '#ff8a6b'; blob(c, .06, -.08, .045, .13, -.1); c.strokeStyle = '#1f7a2e'; c.lineCap = 'round'; c.lineWidth = .15; line(c, -.2, -.3, .1, -.32); c.lineWidth = .09; line(c, -.06, -.33, -.02, -.52); c.restore(); }

export function treat(c, name, x, y, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; const shape = (d, f) => { const p = new Path2D(d); c.strokeStyle = INK; c.lineWidth = .13; c.stroke(p); c.fillStyle = f; c.fill(p); };
  if (name === 'cupcake') { shape('M-.36 .05H.36L.25 .55H-.25Z', '#18b8bd'); shape('M-.45 .08C-.52 -.2 -.25 -.2 -.25 -.3C-.2 -.6 .2 -.6 .25 -.3C.25 -.2 .52 -.2 .45 .08Z', '#ffb7cf'); c.fillStyle = '#e3170a'; blob(c, 0, -.55, .12); }
  if (name === 'ice lolly') { shape('M-.07 .3H.07V.68H-.07Z', '#e8b878'); shape('M-.3 .36V-.3C-.3 -.7 .3 -.7 .3 -.3V.36Z', '#ff3f86'); c.fillStyle = '#ffd23f'; c.fillRect(-.3, -.12, .6, .24); c.fillStyle = '#18b8bd'; c.fillRect(-.3, .12, .6, .24); }
  if (name === 'doughnut') { c.fillStyle = INK; blob(c, 0, 0, .56); c.fillStyle = '#e8a95a'; blob(c, 0, 0, .49); c.fillStyle = '#ff7ab0'; blob(c, 0, -.03, .42); c.fillStyle = INK; blob(c, 0, 0, .17); ['#fff', '#ffd23f', '#18b8bd'].forEach((f, i) => { c.fillStyle = f; for (let j = 0; j < 3; j++) { const a = i * .7 + j * 2.09; blob(c, Math.cos(a) * .3, Math.sin(a) * .3 - .03, .045); } }); }
  if (name === 'watermelon') { shape('M-.6 -.2H.6C.55 .3 .25 .5 0 .5S-.55 .3 -.6 -.2Z', '#2f9a3f'); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -.2, .5, 0, Math.PI); c.fill(); c.fillStyle = '#ff3b4e'; c.beginPath(); c.arc(0, -.2, .43, 0, Math.PI); c.fill(); c.fillStyle = INK; for (const [a, b] of [[-.2, -.06], [0, .06], [.2, -.06]]) blob(c, a, b, .035, .055); }
  if (name === 'pineapple') { shape('M0 -.25L-.32 -.52L-.1 -.48L0 -.78L.1 -.48L.32 -.52Z', '#2f9a3f'); c.fillStyle = INK; blob(c, 0, .16, .4, .5); c.fillStyle = '#ffc21f'; blob(c, 0, .16, .33, .43); c.strokeStyle = '#d98200'; c.lineWidth = .05; for (const i of [-1, 0, 1]) { line(c, -.2, .1 + i * .2, .2, .3 + i * .16); line(c, .2, .1 + i * .2, -.2, .3 + i * .16); } }
  if (name === 'crown') { shape('M-.5 .4L-.58 -.32L-.24 0L0 -.5L.24 0L.58 -.32L.5 .4Z', '#ffc21f'); c.fillStyle = '#e0246f'; for (const i of [-.28, 0, .28]) blob(c, i, .22, .08); }
  c.restore();
}

/* ---------- The piñata ---------- */
const rr = (p, ...a) => p.roundRect(...a);
export function pinata(c, x, y, k, o = {}) { // o: face, tilt, t (walk), hot, eat
  const { face = 1, tilt = 0, t = 0, hot = 0, eat = 0, sad = 0 } = o; c.save(); c.translate(x, y - Math.abs(Math.sin(t)) * .07 * k); c.scale(k * face, k); c.rotate(tilt); c.lineJoin = c.lineCap = 'round';
  const p = new Path2D(), sw = Math.sin(t) * .13; rr(p, -.6, -.12, 1.08, .58, .2); for (const [i, d] of [[-.56, sw], [-.3, -sw], [.08, sw], [.3, -sw]]) { p.moveTo(i, .3); p.lineTo(i + .2, .3); p.lineTo(i + .2 + d, .82); p.lineTo(i + d, .82); p.closePath(); }
  p.moveTo(.08, .1); p.lineTo(.14, -.66); p.lineTo(.5, -.7); p.lineTo(.48, .2); p.closePath(); rr(p, .14, -.8, .74, .44, .17); p.moveTo(.16, -.7); p.lineTo(.04, -1.16); p.lineTo(.3, -.76); p.closePath(); p.moveTo(.3, -.72); p.lineTo(.32, -1.2); p.lineTo(.48, -.72); p.closePath();
  c.strokeStyle = INK; c.lineWidth = .1; line(c, -.12, -.1, -.12, -.42, -.02, -.5); c.strokeStyle = '#e8c48a'; c.lineWidth = .045; line(c, -.12, -.1, -.12, -.42, -.02, -.5); // the cut rope
  const wag = Math.sin(t * .7) * .1; c.strokeStyle = INK; c.lineWidth = .24; line(c, -.6, 0, -.82, .16 + wag); c.strokeStyle = hot ? '#ffc21f' : '#8a4bf0'; c.lineWidth = .13; line(c, -.6, 0, -.82, .16 + wag);
  c.strokeStyle = INK; c.lineWidth = .16; c.stroke(p); c.save(); c.clip(p); const cols = hot ? EMBER : FRINGE;
  for (let n = 12; n >= 0; n--) { const v = -1.2 + n * .17; c.fillStyle = cols[n % 5]; c.beginPath(); c.rect(-1, v - .2, 2.2, .2); for (let i = -1 + (n % 2) * .06; i < 1; i += .12) { c.moveTo(i + .06, v); c.arc(i, v, .06, 0, Math.PI); } c.fill(); } c.restore();
  c.fillStyle = '#fff'; blob(c, .47, -.62, .145, .16); c.fillStyle = INK; blob(c, .52, -.6, .075, .09); c.fillStyle = '#fff'; blob(c, .54, -.64, .028); c.fillStyle = INK; blob(c, .8, -.64, .03);
  c.strokeStyle = INK; c.lineWidth = .06; if (eat > .5) { c.beginPath(); c.moveTo(.9, -.52); c.lineTo(.62, -.46); c.lineTo(.88, -.38); c.fill(); } else line(c, .64, sad ? -.44 : -.47, .84, sad ? -.49 : -.46);
  if (hot) { c.lineWidth = .08; line(c, .32, -.82, .6, -.72); const f = .8 + .2 * Math.sin(t * 3 + x * 9); for (const [f2, l, w] of [['#ff5a1f', .62, .19], ['#ffd23f', .4, .11]]) { c.fillStyle = f2; c.beginPath(); c.moveTo(.88, -.48); c.quadraticCurveTo(1.1, -.48 - w * 1.5, .92 + l * f, -.5); c.quadraticCurveTo(1.1, -.48 + w * 1.5, .88, -.44); c.fill(); } }
  c.restore();
}

/* ---------- The children ---------- */
const LOOKS = [
  { shirt: '#e3202f', hair: '#2a1512', skin: '#c98556' }, { shirt: '#0f8f4d', hair: '#5a2d12', skin: '#e9b487' }, { shirt: '#6a35d9', hair: '#1c1220', skin: '#8f5733' }, { shirt: '#f07a10', hair: '#7a4315', skin: '#f3c79c' }];
export function kid(c, i, x, y, k, o = {}) { // o: face, t, scared (1 or 2 for blinking), float, cheer, swing
  const L = LOOKS[i], { face = 1, t = 0, scared = 0, float = 0, cheer = 0, swing = 0 } = o, blue = scared && !float, shirt = blue ? (scared > 1 ? '#fff' : '#3f7dff') : L.shirt, hair = blue ? '#17307e' : L.hair, skin = blue ? '#bcd7ff' : L.skin, up = scared || float || cheer;
  const hop = float ? Math.sin(t * .6) * .08 : cheer ? -Math.abs(Math.sin(t)) * .3 : -Math.abs(Math.sin(t)) * .08, shake = blue ? Math.sin(t * 5) * .03 : 0; c.save(); c.translate(x + shake * k, y + hop * k); c.scale(k * face, k); if (i === 3) c.scale(.88, .88); c.lineJoin = c.lineCap = 'round';
  if (float) { [[-.42, -1.55, '#ff3f86'], [.36, -1.62, '#18b8bd'], [-.02, -1.9, '#ffd23f']].forEach(([a, b, f]) => { c.strokeStyle = INK; c.lineWidth = .05; line(c, .02, -.72, a, b + .3); c.fillStyle = INK; blob(c, a, b, .33, .38); c.fillStyle = f; blob(c, a, b, .27, .32); c.fillStyle = '#fff'; blob(c, a - .1, b - .12, .05, .08, .5); }); }
  const limbs = (w, f) => { c.strokeStyle = f; c.lineWidth = w; const s = Math.sin(t) * .13; if (float) { line(c, -.1, .55, -.16, .8); line(c, .12, .55, .2, .78); } else { line(c, -.13, .5, -.13 - s, .78); line(c, .13, .5, .13 + s, .78); } };
  const arms = (w, f) => { c.strokeStyle = f; c.lineWidth = w; if (float) { line(c, -.18, .28, 0, -.66); line(c, .18, .28, .04, -.66); } else if (up) { line(c, -.2, .3, -.52, -.12); line(c, .2, .3, .52, -.12); } else { line(c, .16, .32, .5, .12 + swing * .3); line(c, -.16, .32, .44, .2 + swing * .3); } };
  limbs(.27, INK); arms(.25, INK); limbs(.13, blue ? '#17307e' : '#2d3d8f');
  c.fillStyle = INK; c.beginPath(); c.roundRect(-.31, .1, .62, .56, .18); c.fill(); c.fillStyle = shirt; c.beginPath(); c.roundRect(-.24, .14, .48, .45, .13); c.fill(); if (!blue) { c.fillStyle = '#fff'; c.globalAlpha = .85; c.fillRect(-.24, .36, .48, .08); c.globalAlpha = 1; }
  if (!up) { c.save(); c.translate(.5, .12 + swing * .3); c.rotate(.3 + Math.sin(t * .5) * .16 + swing * 1.1); c.fillStyle = INK; c.beginPath(); c.roundRect(-.1, -1.02, .2, 1.18, .1); c.fill(); for (let j = 0; j < 6; j++) { c.fillStyle = j % 2 ? '#fff' : L.shirt; c.fillRect(-.045, -.96 + j * .18, .09, .18); } c.restore(); }
  arms(.12, skin);
  // hair behind, head, hair in front
  const buns = f => { c.fillStyle = f; const g = f === INK ? .07 : 0; if (i === 0) { blob(c, -.33, -.62, .15 + g); blob(c, .33, -.62, .15 + g); } if (i === 1) for (const [a, b] of [[-.26, -.56], [-.09, -.68], [.1, -.68], [.27, -.56]]) blob(c, a, b, .12 + g); if (i === 2) for (const [a, b] of [[-.4, -.36], [-.42, -.08], [.4, -.36], [.42, -.08], [-.26, -.6], [.26, -.6], [0, -.68]]) blob(c, a, b, .17 + g); if (i === 3) { c.strokeStyle = f; c.lineWidth = .09 + g * 1.6; c.beginPath(); c.arc(.05, -.74, .1, 2, 6.6); c.stroke(); } };
  buns(INK); c.fillStyle = INK; blob(c, 0, -.22, .47, .44); buns(hair); c.fillStyle = hair; blob(c, 0, -.24, .4, .38); c.fillStyle = skin; blob(c, 0, -.15, .37, .3);
  const band = up ? -.42 : -.21; c.fillStyle = INK; c.beginPath(); c.roundRect(-.45, band - .13, .9, .25, .08); c.fill(); c.fillStyle = shirt; c.beginPath(); c.roundRect(-.4, band - .085, .8, .16, .05); c.fill(); c.strokeStyle = INK; c.lineWidth = .16; line(c, -.42, band, -.62, band - .1); line(c, -.42, band, -.6, band + .12); c.strokeStyle = shirt; c.lineWidth = .08; line(c, -.42, band, -.62, band - .1); line(c, -.42, band, -.6, band + .12);
  if (up) { for (const a of [-.14, .14]) { c.fillStyle = '#fff'; blob(c, a, -.18, .1, .12); c.fillStyle = INK; blob(c, a + .02, -.17, .05, .06); } c.fillStyle = INK; if (cheer) { c.beginPath(); c.arc(0, -.03, .14, 0, Math.PI); c.fill(); } else blob(c, 0, .02, .08, .1); }
  else { c.strokeStyle = INK; c.lineWidth = .06; c.beginPath(); c.arc(.03, -.05, .11, .2, Math.PI - .3); c.stroke(); }
  c.restore();
}
