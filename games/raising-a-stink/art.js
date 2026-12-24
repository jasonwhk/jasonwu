// Everything that is drawn: grass, skunks, pinwheels, the fence and the cover.
import { dice } from './engine.js';

export const C = { ink: '#2b1233', pink: '#ff8db5', rose: '#c2185b', lime: '#c9ee72', lime2: '#b8e25d', tall: '#0f8a5f', deep: '#0a6b52', tip: '#3fb56b', fur: '#241a33', fur2: '#3a2b50', white: '#fff', stink: '#ffd52e', stink2: '#eda900' };
const NUM = ['', '#1546c4', '#c2185b', '#6a1b9a', '#a03a00', '#00585c', '#2b1233', '#2b1233', '#2b1233'];
const TAU = Math.PI * 2;
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, f, turn = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fill(); };
const line = (c, w, color, draw) => { c.lineWidth = w; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.beginPath(); draw(c); c.stroke(); };

function blade(c, x, y, h, lean, w, f) {
  c.fillStyle = f; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .6 + lean * .3, y - h * .6, x + lean, y - h); c.quadraticCurveTo(x + w * .9 + lean * .3, y - h * .5, x + w, y); c.fill();
}
export function flower(c, x, y, r, kind) {
  const [petal, heart, n] = [['#ff5a5f', C.ink, 4], ['#fff', '#ffc21a', 8], ['#ffd52e', '#e07b00', 6], ['#b79bff', '#fff3a8', 5]][kind];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + kind; oval(c, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .55, r * (n > 6 ? .24 : .42), petal, a); }
  disc(c, x, y, r * .3, heart);
}

/** One square of tall grass, one unit wide. It sticks out a little at the top. */
export function tall(c, seed) {
  const r = dice(seed * 7717 + 3);
  c.fillStyle = C.deep; c.beginPath(); c.roundRect(.02, .04, .96, .95, .16); c.fill();
  c.fillStyle = C.tall; c.beginPath(); c.roundRect(.02, .02, .96, .88, .16); c.fill();
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) {
    const x = .14 + k * .18 + (r() - .5) * .09, y = .36 + row * .27;
    blade(c, x, y, .24 + r() * .13, (r() - .5) * .14, .045, [C.tip, '#2aa268', '#5cc774'][Math.floor(r() * 3)]);
  }
  if (seed % 3 === 0) flower(c, .26 + r() * .48, .3 + r() * .4, .13, Math.floor(r() * 4));
}

export function number(c, n) {
  c.save(); c.scale(.01, .01); // text measures badly at a size below one pixel
  c.fillStyle = NUM[n]; c.font = '400 62px Chango, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const m = c.measureText(n); c.fillText(n, 50, 50 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); c.restore();
}

export function pinwheel(c, turn = 0) {
  oval(c, .54, .9, .16, .05, '#053d3555');
  line(c, .06, '#fff', p => { p.moveTo(.5, .42); p.lineTo(.5, .9); });
  c.save(); c.translate(.5, .4); c.rotate(turn);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = '#ff3d7f'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.34); c.quadraticCurveTo(.3, -.34, .24, -.1); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.34); c.lineTo(.11, -.13); c.closePath(); c.fill();
    c.rotate(Math.PI / 2);
  }
  disc(c, 0, 0, .055, C.stink); c.restore();
}

/** A skunk in a unit square. mood: 'sleep' curled up, 'awake' cross with the tail up. */
export function skunk(c, mood, wag = 0) {
  if (mood === 'sleep') {
    oval(c, .5, .86, .44, .08, '#1c5a3a44');
    // the back, then the tail wrapped around the front
    c.fillStyle = C.fur; c.beginPath(); c.moveTo(.1, .8); c.bezierCurveTo(.0, .3, .32, .16, .56, .2); c.bezierCurveTo(.9, .24, 1.0, .56, .9, .82); c.closePath(); c.fill();
    line(c, .11, '#fff', p => { p.moveTo(.25, .4); p.bezierCurveTo(.42, .22, .72, .24, .84, .54); });
    // head
    disc(c, .1 + .02, .47, .065, C.fur); disc(c, .4, .41, .065, C.fur); disc(c, .4, .415, .03, '#ff9dbf');
    oval(c, .27, .59, .22, .19, C.fur2);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(.24, .405); c.quadraticCurveTo(.34, .38, .32, .46); c.lineTo(.235, .63); c.quadraticCurveTo(.2, .5, .24, .405); c.fill();
    line(c, .028, '#fff', p => { p.arc(.14, .575, .045, .25, 2.9); p.moveTo(.4, .59); p.arc(.355, .575, .045, .25, 2.9); });
    disc(c, .235, .67, .035, '#ff7aa8');
    // tail
    line(c, .27, C.fur, p => { p.moveTo(.86, .66); p.bezierCurveTo(.86, .9, .56, .84, .4, .8); });
    line(c, .12, '#fff', p => { p.moveTo(.86, .64); p.bezierCurveTo(.86, .87, .56, .82, .37, .79); });
  } else {
    oval(c, .5, .93, .36, .06, '#1c5a3a44');
    c.save(); c.translate(.62, .72); c.rotate(wag);
    line(c, .3, C.fur, p => { p.moveTo(0, 0); p.bezierCurveTo(.3, -.1, .22, -.42, .1, -.52); });
    line(c, .13, '#fff', p => { p.moveTo(.06, -.04); p.bezierCurveTo(.26, -.14, .2, -.4, .08, -.54); });
    c.restore();
    oval(c, .46, .72, .25, .22, C.fur); oval(c, .46, .76, .13, .15, '#fff');
    disc(c, .3, .92, .06, C.fur); disc(c, .6, .92, .06, C.fur);
    disc(c, .21, .29, .075, C.fur); disc(c, .59, .29, .075, C.fur); disc(c, .21, .295, .035, '#ff9dbf'); disc(c, .59, .295, .035, '#ff9dbf');
    oval(c, .4, .44, .27, .22, C.fur2);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(.33, .235); c.quadraticCurveTo(.4, .2, .47, .235); c.lineTo(.42, .47); c.lineTo(.38, .47); c.closePath(); c.fill();
    disc(c, .29, .44, .065, '#fff'); disc(c, .51, .44, .065, '#fff'); disc(c, .305, .45, .032, C.ink); disc(c, .495, .45, .032, C.ink);
    line(c, .035, C.fur, p => { p.moveTo(.21, .355); p.lineTo(.345, .405); p.moveTo(.59, .355); p.lineTo(.455, .405); });
    disc(c, .4, .53, .038, '#ff7aa8'); line(c, .025, '#fff', p => { p.moveTo(.35, .605); p.quadraticCurveTo(.4, .57, .45, .605); });
  }
}

export function puff(c, x, y, r) { // a cloud of stink, light from the top left
  for (const [f, k, d] of [[C.stink2, 1, 0], [C.stink, .86, -.1]]) for (const [a, b, s] of [[0, 0, .72], [-.55, .12, .5], [.55, .1, .52], [-.22, -.42, .5], [.32, -.38, .46], [.05, .42, .5]]) disc(c, x + (a + d) * r, y + (b + d) * r, r * s * k, f);
}
export function zzz(c, x, y, s, t = 0) {
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) { c.font = `400 ${s * (.6 + i * .32)}px Chango, sans-serif`; c.fillText('z', x + i * s * .72 + Math.sin(t + i) * s * .08, y - i * s * .74); }
}

export function lawn(c, x, y, w, h, u, wide) { // cut grass in mower stripes
  c.fillStyle = C.lime; c.fillRect(x, y, w * u, h * u); c.fillStyle = C.lime2;
  if (wide) for (let j = 1; j < h; j += 2) c.fillRect(x, y + j * u, w * u, u); else for (let i = 1; i < w; i += 2) c.fillRect(x + i * u, y, u, h * u);
  c.strokeStyle = '#7fae3466'; c.lineWidth = 1; c.beginPath();
  for (let i = 1; i < w; i++) { c.moveTo(x + i * u, y); c.lineTo(x + i * u, y + h * u); }
  for (let j = 1; j < h; j++) { c.moveTo(x, y + j * u); c.lineTo(x + w * u, y + j * u); }
  c.stroke();
}
/** A white picket fence, seen from the front, from x0 to x1 standing on y. */
export function fence(c, x0, x1, y, h) {
  const n = Math.max(3, Math.round((x1 - x0) / (h * .52))), p = (x1 - x0) / n, w = p * .66;
  for (const [f, d] of [['#d9547f', h * .07], ['#fff', 0]]) {
    c.fillStyle = f; c.fillRect(x0 + d, y - h * .72 + d, x1 - x0, h * .13); c.fillRect(x0 + d, y - h * .34 + d, x1 - x0, h * .13);
    c.beginPath();
    for (let i = 0; i < n; i++) { const a = x0 + i * p + (p - w) / 2 + d; c.moveTo(a, y + d * .4); c.lineTo(a, y - h * .8 + d); c.lineTo(a + w / 2, y - h + d); c.lineTo(a + w, y - h * .8 + d); c.lineTo(a + w, y + d * .4); }
    c.fill();
  }
}

/** The cover: a skunk asleep in the last tall grass, with the mower stripes stopping just short of it. */
export function scene(c, W, H, { base = H * .6, size = Math.min(W * .74, H * .36, 400), x = W / 2, t = 0 } = {}) {
  const r = dice(11), top = base - size * .42;
  c.fillStyle = C.pink; c.fillRect(0, 0, W, H);
  disc(c, x + size * .1, top - size * .1, size * .78, '#ffb0cb');
  fence(c, -10, W + 10, top + 6, size * .4);
  for (let i = -14; i < 14; i++) { // stripes that run towards us
    c.fillStyle = i % 2 ? C.lime2 : C.lime; c.beginPath(); const a = size * .16, b = size * .62;
    c.moveTo(x + i * a, top); c.lineTo(x + (i + 1) * a + 1, top); c.lineTo(x + (i + 1) * b + 1, H); c.lineTo(x + i * b, H); c.fill();
  }
  const patch = (y, n, h, spread) => { for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, k = 1 - u * u * .55; blade(c, x + u * spread, y + (r() - .5) * size * .05, h * k * (.75 + r() * .5), (r() - .5) * size * .16 + u * size * .1, size * .024, [C.tall, C.deep, C.tip, '#2aa268'][Math.floor(r() * 4)]); } };
  oval(c, x, base + size * .05, size * .8, size * .13, C.deep);
  patch(base - size * .06, 70, size * .62, size * .7);
  c.save(); c.translate(x - size * .5, base - size * .87 + Math.sin(t * 1.6) * size * .006); c.scale(size, size); skunk(c, 'sleep'); c.restore();
  patch(base + size * .08, 80, size * .3, size * .76); patch(base + size * .14, 60, size * .2, size * .68);
  for (let i = 0; i < 9; i++) { const u = (i + .5) / 9 * 2 - 1; flower(c, x + u * size * .7, base - size * (.02 + r() * .16) + Math.abs(u) * size * .05, size * (.045 + r() * .02), i % 4); }
  zzz(c, x + size * .3, base - size * .74, size * .11, t * 1.3);
}
