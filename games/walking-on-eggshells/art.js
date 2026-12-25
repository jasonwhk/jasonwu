// All the pictures. Everything is drawn in crumbs (see engine.js) on a canvas that is already scaled.
import { W, H, TALL } from './engine.js';

export const INK = '#3b1630';
export const LOOKS = {
  berry: { wall: '#0f747b', motif: '#1a848a', sponge: '#f7cf78', crumb: '#dfa84a', light: '#ffe5a6', cream: '#fff4e0', jam: '#d92b4b', icing: '#ff86a6', shine: '#ffb9cb', cut: '#d99a3e' },
  choc: { wall: '#c4533a', motif: '#d0624a', sponge: '#7a4128', crumb: '#5c2c1a', light: '#96573a', cream: '#ffe9cf', jam: '#ffb52e', icing: '#40201a', shine: '#74443a', cut: '#4a2114' },
  lemon: { wall: '#6b3a7c', motif: '#7a488c', sponge: '#ffe27a', crumb: '#e8bd3f', light: '#fff2b0', cream: '#ffffff', jam: '#f59a1b', icing: '#fffbe9', shine: '#ffffff', cut: '#dda92f' },
  mint: { wall: '#234a8f', motif: '#2f589f', sponge: '#a9d877', crumb: '#7eb650', light: '#cdeca4', cream: '#fff6e6', jam: '#e8536b', icing: '#5a2c22', shine: '#8d5545', cut: '#6da243' },
  white: { wall: '#a92f4e', motif: '#b63d5c', sponge: '#fbdcb0', crumb: '#e9b87c', light: '#fff0d6', cream: '#ff9db4', jam: '#e2486b', icing: '#fffaf2', shine: '#ffffff', cut: '#dba768' },
};
const SPRINKLES = ['#fff3a0', '#5fd3e0', '#ffffff', '#ff5d73', '#8ee07a'];
const rng = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const TAU = Math.PI * 2;

// The wall behind everything, tiled with whisks and eggs, and the cupboard the level sits in.
export function wallpaper(c, look, x0, y0, x1, y1) {
  c.fillStyle = look.wall; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = c.fillStyle = look.motif; c.lineWidth = 1.5; c.lineCap = 'round';
  for (let j = Math.floor(y0 / 25); j * 25 < y1 + 20; j++) for (let i = Math.floor(x0 / 40) - 1; i * 40 < x1 + 40; i++) {
    const x = i * 40 + (j & 1 ? 20 : 0) + 10, y = j * 25 + 12;
    c.save(); c.translate(x, y);
    if ((i + j * 2) % 3 === 0) { c.beginPath(); shell(c, 0, 5, .95); c.fill(); }
    else {
      c.rotate(.6); c.beginPath(); c.moveTo(0, 9); c.lineTo(0, 2);
      for (const w of [1.4, 4.6]) { c.moveTo(0, 2); c.bezierCurveTo(-w * 1.5, -4, -w, -10, 0, -10); c.bezierCurveTo(w, -10, w * 1.5, -4, 0, 2); }
      c.stroke();
    }
    c.restore();
  }
}
export function cupboard(c, y1) {
  for (const s of [-1, 1]) {
    const x = s < 0 ? -6 : W;
    c.fillStyle = '#fff3dc'; c.fillRect(x, -400, 6, 400 + y1);
    c.fillStyle = '#e9c894'; c.fillRect(s < 0 ? -1.2 : W, -400, 1.2, 400 + y1);
    c.fillStyle = INK; c.fillRect(s < 0 ? -6.6 : W + 6, -400, .6, 400 + y1);
  }
}

function outline(c, b) {
  const [k, x, y, w, h] = b;
  c.beginPath();
  if (k === '/') { c.moveTo(x, y + h); c.lineTo(x + w, y); c.lineTo(x + w, y + h); }
  else if (k === '\\') { c.moveTo(x, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); }
  else c.roundRect(x, y, w, h, [x <= 0 ? 0 : 1.6, x + w >= W ? 0 : 1.6, 1, 1]);
  c.closePath();
}

export function cake(c, level, look) {
  level.blocks.forEach((b, n) => {
    const [k, x, y, w, h] = b, r = rng(n * 977 + Math.abs(x) * 31 + y + 7);
    if (k === 'p') return;
    if (k === 'a') { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = look.cut; c.fillRect(x - 1.4, y - 1.4, w + 2.8, h + 2.8); c.globalCompositeOperation = 'destination-out'; c.fillRect(x, y, w, h); c.restore(); return; }
    if (k === 'j') return jelly(c, b);
    c.save(); outline(c, b); c.clip();
    c.fillStyle = look.sponge; c.fillRect(x, y, w, h);
    for (let i = 0; i < w * h / 11; i++) {
      c.fillStyle = r() < .6 ? look.crumb : look.light;
      c.beginPath(); c.ellipse(x + r() * w, y + r() * h, .35 + r() * .7, .3 + r() * .4, r() * 3, 0, TAU); c.fill();
    }
    if (k === 'c') for (let v = 14; v < h - 5; v += 16) {
      wave(c, x, y + v, w, 2.6, look.cream, r); wave(c, x, y + v + 2.2, w, 1.3, look.jam, r);
    }
    if (k === 'c') {
      // Icing that runs over the edge in drips.
      const thick = Math.min(4.2, h / 3);
      c.fillStyle = look.icing; c.beginPath(); c.moveTo(x - 2, y - 1); c.lineTo(x + w + 2, y - 1); c.lineTo(x + w + 2, y + thick);
      for (let px = x + w + 1; px > x - 4;) { const s = 3.2 + r() * 3, d = thick + (r() < .5 ? r() * 2 : 2 + r() * Math.min(5, h / 4)); c.bezierCurveTo(px, y + d + 1.4, px - s, y + d + 1.4, px - s, y + thick - .6); px -= s; const gap = 1 + r() * 2; c.lineTo(px - gap, y + thick - .8); px -= gap; }
      c.lineTo(x - 2, y - 1); c.fill();
      c.fillStyle = look.shine; c.fillRect(x, y, w, .9);
      for (let i = 0; i < w / 5; i++) { c.save(); c.translate(x + 1.5 + r() * (w - 3), y + 1.9 + r() * 1.4); c.rotate(r() * 3); c.fillStyle = SPRINKLES[Math.floor(r() * 5)]; c.beginPath(); c.roundRect(-1.1, -.4, 2.2, .8, .4); c.fill(); c.restore(); }
    } else {
      c.strokeStyle = look.icing; c.lineWidth = 5; c.beginPath();
      if (k === '/') { c.moveTo(x, y + h); c.lineTo(x + w, y); } else { c.moveTo(x, y); c.lineTo(x + w, y + h); } c.stroke();
    }
    c.restore();
  });
}
function wave(c, x, y, w, t, fill, r) {
  const a = r() * 9; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y);
  for (let i = 0; i <= w + 4; i += 4) c.lineTo(x + i, y + Math.sin(i * .21 + a) * .5);
  for (let i = w + 4; i >= 0; i -= 4) c.lineTo(x + i, y + t + Math.sin(i * .27 + a) * .5);
  c.fill();
}
function jelly(c, [, x, y, w, h]) {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, [4, 4, 0, 0]); c.clip();
  c.fillStyle = '#e8274c'; c.fillRect(x, y, w, h);
  c.fillStyle = '#ff6d84'; for (let i = 3; i < w; i += 9) { c.beginPath(); c.roundRect(x + i, y + 2.6, 3, h, 1.5); c.fill(); }
  c.fillStyle = '#ffc2cb'; c.beginPath(); c.roundRect(x + 2.5, y + 1, w - 5, 1.2, .6); c.fill();
  c.restore();
}

export function china(c, level) {
  for (const [k, x, y, w, h] of level.blocks) {
    if (k !== 'p') continue;
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, 1.6); c.clip();
    c.fillStyle = '#f7f9ff'; c.fillRect(x, y, w, h);
    c.fillStyle = '#d5def5'; c.fillRect(x, y + h - 1.6, w, 1.6);
    c.strokeStyle = '#2b55bd'; c.fillStyle = '#2b55bd'; c.lineWidth = .7;
    c.strokeRect(x + 1.7, y + 1.7, w - 3.4, h - 3.4);
    const nx = Math.max(1, Math.round((w - 4) / 11)), ny = Math.max(1, Math.round((h - 4) / 11)), s = Math.min(1, (Math.min(w, h) - 4) / 9);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const px = x + 2 + (w - 4) * (i + .5) / nx, py = y + 2 + (h - 4) * (j + .5) / ny;
      for (let p = 0; p < 5; p++) { const a = p / 5 * TAU - 1.57; c.beginPath(); c.ellipse(px + Math.cos(a) * 1.9 * s, py + Math.sin(a) * 1.9 * s, 1.5 * s, .85 * s, a, 0, TAU); c.fill(); }
      c.fillStyle = '#f7b500'; c.beginPath(); c.arc(px, py, .8 * s, 0, TAU); c.fill(); c.fillStyle = '#2b55bd';
      if (i) { c.beginPath(); c.arc(x + 2 + (w - 4) * i / nx, py, .5, 0, TAU); c.fill(); }
    }
    c.restore();
  }
}

// Cuts a dug bit out of the cake picture and leaves a darker crumbly rim.
export function cut(c, ev, look) {
  const [x, y, w, h] = ev.shape === 'dig' ? [ev.px - 4, ev.py - .2, 9, 1.4] : [ev.d > 0 ? ev.px : ev.px - 5, ev.py - 12, 6, 12];
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = look.cut;
  const j = Math.random() * .7;
  if (ev.shape === 'dig') c.fillRect(x - 1.1 - j, y, w + 2.2 + j * 2, h + 1); else c.fillRect(x - 1, y - 1.1 - j, w + 2, h + 1.1 + j);
  c.globalCompositeOperation = 'destination-out'; c.fillRect(x, y, w, h);
  c.restore();
}
export function biscuit(c, ev) {
  const x = ev.d > 0 ? ev.px - 1 : ev.px - 6, y = ev.py - 2;
  c.fillStyle = '#8a4a1c'; c.beginPath(); c.roundRect(x, y, 8, 2, .7); c.fill();
  c.fillStyle = '#f0b45a'; c.beginPath(); c.roundRect(x + .25, y + .2, 7.5, 1.4, .5); c.fill();
  c.fillStyle = '#a9642a'; for (let i = 0; i < 3; i++) c.fillRect(x + 1.6 + i * 2.2, y + .7, .6, .5);
}

export function tea(c, [x, y, w, h], t) {
  c.fillStyle = '#b5510f'; c.beginPath(); c.moveTo(x, y + h);
  for (let i = 0; i <= w; i += 2) c.lineTo(x + i, y + Math.sin(i * .35 + t * 2.2) * .7);
  c.lineTo(x + w, y + h); c.fill();
  c.strokeStyle = '#f3a23c'; c.lineWidth = 1.1; c.beginPath();
  for (let i = 0; i <= w; i += 2) c.lineTo(x + i, y + .5 + Math.sin(i * .35 + t * 2.2) * .7);
  c.stroke();
  c.save(); c.translate(x + w * .5 + Math.sin(t * .7) * w * .14, y + .6); c.rotate(Math.sin(t) * .1); // a slice of lemon
  c.fillStyle = '#ffd91f'; c.beginPath(); c.ellipse(0, 0, 6, 1.9, 0, 0, TAU); c.fill(); c.fillStyle = '#fff7b8'; c.beginPath(); c.ellipse(0, -.2, 4.8, 1.3, 0, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.3; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const p = (t * .22 + i / 3) % 1; c.globalAlpha = Math.sin(p * Math.PI); c.beginPath(); for (let k = 0; k < 7; k += .4) c.lineTo(x + w * (.25 + i * .25) + Math.sin(k * .9 + t * 2 + i) * 1.6, y - 4 - p * 16 - k * 1.8); c.stroke(); }
  c.globalAlpha = 1;
}

export function candle(c, q, t) {
  c.save(); c.translate(q.x, q.y);
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-1.6, -10, 3.2, 10.5, .6); c.fill();
  c.strokeStyle = '#ff4f7b'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-1.6, -1.2 - i * 3); c.lineTo(1.6, -3 - i * 3); } c.stroke();
  c.strokeStyle = INK; c.lineWidth = .5; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -11.4); c.stroke();
  const f = Math.sin(t * 13 + q.x) * .5, g = c.createRadialGradient(0, -14, 1, 0, -14, 13);
  g.addColorStop(0, 'rgba(255,214,92,.55)'); g.addColorStop(1, 'rgba(255,214,92,0)'); c.fillStyle = g; c.fillRect(-13, -27, 26, 26);
  for (const [s, col] of [[1, '#ff8a1f'], [.55, '#fff2a0']]) { c.fillStyle = col; c.beginPath(); c.moveTo(f * s, -10.8 - 8 * s); c.bezierCurveTo(3.4 * s, -13.4, 2.8 * s, -10.6, 0, -10.6); c.bezierCurveTo(-2.8 * s, -10.6, -3.4 * s, -13.4, f * s, -10.8 - 8 * s); c.fill(); }
  c.restore();
}

// Adds an egg shape to the path, 9 tall at scale 1, sitting on y.
function shell(c, x, y, s) {
  c.moveTo(x, y); c.bezierCurveTo(x + 5.4 * s, y, x + 4.6 * s, y - 9.4 * s, x, y - 9.4 * s); c.bezierCurveTo(x - 4.6 * s, y - 9.4 * s, x - 5.4 * s, y, x, y);
}
const SHELLS = ['#fff6e3', '#f3c9a0', '#fff6e3', '#d8ecea', '#ffe3cf', '#f7dcae'];

// One egg. o: { d, state, t, phase, parasol, climber, fork, id, n }
export function egg(c, x, y, o) {
  const walking = o.state === 'walk', step = o.phase || 0, fall = o.state === 'fall';
  c.save(); c.translate(x, y); if (o.d < 0) c.scale(-1, 1);
  if (o.state === 'climb') { c.translate(1.5, 0); c.rotate(-.25); }
  const float = fall && o.parasol;
  // Legs.
  const boots = o.climber ? '#d8142f' : '#ff9a1f';
  c.lineCap = 'round'; c.lineWidth = 1.25; c.strokeStyle = o.climber ? '#d8142f' : '#ef7f10';
  for (const s of [-1, 1]) {
    const a = walking ? Math.sin(step * 1.05 + (s > 0 ? Math.PI : 0)) : fall ? Math.sin(o.t * 22 + s) * .8 : o.state === 'climb' ? Math.sin(o.t * 12 + s * 1.5) : 0;
    const fx = s * 1.5 + a * 1.9, fy = -.6 - Math.max(0, walking || o.state === 'climb' ? Math.cos(step * 1.05 + (s > 0 ? Math.PI : 0)) : fall ? 1 : 0) * 1;
    c.beginPath(); c.moveTo(s * 1.4, -3); c.lineTo(fx, fy); c.lineTo(fx + 1.4, fy); c.stroke();
    if (o.climber) { c.fillStyle = boots; c.beginPath(); c.ellipse(fx + .5, fy - .1, 1.6, 1, 0, 0, TAU); c.fill(); }
  }
  const bob = walking ? Math.abs(Math.sin(step * 1.05)) * .7 : o.state === 'dig' || o.state === 'tunnel' || o.state === 'build' ? Math.abs(Math.sin(o.t * 9)) * .6 : 0;
  c.translate(0, -1.9 - bob); c.rotate(walking ? Math.sin(step * 1.05) * .09 : 0);
  if (float) { // a paper parasol
    c.strokeStyle = '#8a4a1c'; c.lineWidth = .7; c.beginPath(); c.moveTo(2.6, -3); c.lineTo(2.6, -15); c.stroke();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff3a0' : '#ff4f7b'; c.beginPath(); c.moveTo(2.6, -18.6); const out = [-8, -4, 4, 8][i], inn = [-4, 0, 0, 4][i]; c.quadraticCurveTo(2.6 + out, -17.2, 2.6 + out, -13); c.lineTo(2.6 + inn, -13); c.quadraticCurveTo(2.6 + inn, -17.2, 2.6, -18.6); c.closePath(); c.fill(); }
  } else if (o.parasol) { c.strokeStyle = '#ff4f7b'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-3.6, -1); c.lineTo(-5.2, -7.5); c.stroke(); c.strokeStyle = '#8a4a1c'; c.lineWidth = .6; c.beginPath(); c.moveTo(-5.2, -7.5); c.lineTo(-5.6, -10); c.stroke(); }
  // Shell.
  c.fillStyle = SHELLS[o.id % SHELLS.length]; c.beginPath(); shell(c, 0, 0, 1); c.fill();
  c.save(); c.clip(); c.fillStyle = 'rgba(120,50,60,.18)'; c.beginPath(); c.rect(-6, -12, 12, 14); shell(c, .9, -.9, 1.03); c.fill('evenodd');
  if (o.id % 3 === 1) { c.fillStyle = '#b86d3f'; for (const [a, b] of [[-2.6, -6], [-1.8, -2], [2.4, -1.6], [.2, -8.3], [-3.2, -3.8]]) { c.beginPath(); c.arc(a, b, .42, 0, TAU); c.fill(); } }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = .65; c.beginPath(); shell(c, 0, 0, 1); c.stroke();
  // Face: eyes shut, except when there is something to be afraid of.
  c.lineWidth = .6;
  if (fall && !o.parasol) {
    c.fillStyle = '#fff'; for (const e of [.2, 2.7]) { c.beginPath(); c.arc(e, -5.7, 1.1, 0, TAU); c.fill(); c.stroke(); } c.fillStyle = INK; for (const e of [.3, 2.8]) { c.beginPath(); c.arc(e, -5.4, .45, 0, TAU); c.fill(); }
    c.beginPath(); c.ellipse(1.5, -3, .8, 1.1, 0, 0, TAU); c.fill();
  } else {
    c.beginPath(); c.arc(.2, -5.6, .85, .2, Math.PI - .2); c.stroke(); c.beginPath(); c.arc(2.8, -5.6, .8, .2, Math.PI - .2); c.stroke();
    c.beginPath(); c.arc(1.5, -4, .9, .3, Math.PI - .3); c.stroke();
    c.fillStyle = 'rgba(255,90,110,.45)'; c.beginPath(); c.arc(-1.1, -4.2, .8, 0, TAU); c.fill();
  }
  // Tools.
  if (o.state === 'stop') {
    c.fillStyle = '#f7f9ff'; c.beginPath(); c.moveTo(-4.9, -3.4); c.lineTo(4.9, -3.4); c.quadraticCurveTo(4.4, .4, 1.2, .5); c.lineTo(3, 1.9); c.lineTo(-3, 1.9); c.lineTo(-1.2, .5); c.quadraticCurveTo(-4.4, .4, -4.9, -3.4); c.fill(); c.stroke();
    c.strokeStyle = '#2b55bd'; c.lineWidth = .9; c.beginPath(); c.moveTo(-4.4, -2); c.lineTo(4.4, -2); c.stroke();
    c.strokeStyle = '#ef7f10'; c.lineWidth = 1.2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3.8, -4.6); c.lineTo(s * 6, -7.4); c.stroke(); }
  } else if (o.state === 'dig') {
    const a = Math.sin(o.t * 12); c.save(); c.translate(3, -1); c.rotate(a * .35); c.strokeStyle = '#8fa0ad'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -5); c.lineTo(0, 1); c.stroke(); c.fillStyle = '#e3ebf0'; c.lineWidth = .5; c.strokeStyle = INK; c.beginPath(); c.ellipse(0, 2.2, 1.6, 2.2, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
  } else if (o.state === 'tunnel' || o.fork) {
    const a = o.state === 'tunnel' ? Math.sin(o.t * 14) * 1.6 : 0; c.save(); c.translate(3.4 + a, -3); if (o.state !== 'tunnel') c.rotate(-1);
    for (const [col, w] of [[INK, 1.5], ['#e3ebf0', .85]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); for (const f of [-1.4, 0, 1.4]) { c.moveTo(3, f); c.lineTo(5.8, f); } c.moveTo(3, -1.4); c.lineTo(3, 1.4); c.stroke(); } c.restore();
  } else if (o.state === 'build') {
    c.fillStyle = '#5fd3e0'; c.strokeStyle = INK; c.lineWidth = .5; c.beginPath(); c.roundRect(-7, -7, 3.6, 6, .5); c.fill(); c.stroke(); c.fillStyle = '#f0b45a'; c.beginPath(); c.roundRect(2, -3 + Math.sin(o.t * 9) * .8, 6, 1.6, .5); c.fill(); c.stroke();
  } else if (o.state === 'shrug') { c.fillStyle = '#ffe14d'; c.strokeStyle = INK; c.lineWidth = .5; c.beginPath(); c.roundRect(-.9, -17, 1.8, 4, .8); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -11.4, .9, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}

export function chick(c, x, y, s = 1, hat = true, flap = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = INK; c.lineWidth = .6; c.fillStyle = '#ffd22e'; c.beginPath(); c.arc(0, -4, 4, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(-3.2, -3.4 - flap, 1.6, 1, -.5 - flap * .3, 0, TAU); c.fill(); c.stroke();
  if (hat) { c.fillStyle = '#fff6e3'; c.beginPath(); c.arc(0, -5.4, 4.1, Math.PI, 0); c.lineTo(2.6, -4.6); c.lineTo(1.2, -5.6); c.lineTo(-.4, -4.4); c.lineTo(-2, -5.6); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = INK; for (const e of [.6, 2.8]) { c.beginPath(); c.arc(e, -3.8, .55, 0, TAU); c.fill(); }
  c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(1, -2.9); c.lineTo(3.2, -2.9); c.lineTo(2.1, -1.5); c.fill();
  c.restore();
}

export function nestBack(c, [x, y], t) {
  const g = c.createRadialGradient(x, y - 6, 2, x, y - 6, 34);
  g.addColorStop(0, 'rgba(255,226,120,.75)'); g.addColorStop(1, 'rgba(255,226,120,0)'); c.fillStyle = g; c.fillRect(x - 34, y - 40, 68, 40);
  c.fillStyle = '#8c5a1c'; c.beginPath(); c.ellipse(x, y - 6.4, 13, 3, 0, 0, TAU); c.fill();
}
export function nestFront(c, [x, y], home, t) {
  const r = rng(x + 5), n = Math.min(home, 5);
  for (let i = 0; i < n; i++) { const k = [0, -1, 1, -2, 2][i]; chick(c, x + k * 4.7, y - 5 - Math.abs(Math.sin(t * 4 + i * 1.7)) * 1.4 + Math.abs(k) * .3, .82, i % 2 === 0); }
  c.fillStyle = '#d99a34'; c.beginPath(); c.moveTo(x - 13.5, y - 6.6); c.quadraticCurveTo(x, y - 2.6, x + 13.5, y - 6.6); c.quadraticCurveTo(x + 11, y, x + 6, y); c.lineTo(x - 6, y); c.quadraticCurveTo(x - 11, y, x - 13.5, y - 6.6); c.fill();
  c.lineWidth = .7; c.lineCap = 'round';
  for (let i = 0; i < 34; i++) { const a = r() * 2 - 1, b = r(); c.strokeStyle = ['#ffd873', '#a86c1e', '#f2bd55'][i % 3]; const px = x + a * (12 - b * 5), py = y - 1 - (1 - b) * 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 3.5 * (r() < .5 ? -1 : 1), py - 1.4 + r() * 1.6); c.stroke(); }
}

// Mother hen, on a little shelf. squeeze goes from 1 to 0 after an egg is laid.
export function hen(c, [x, y], squeeze, d, t) {
  c.save(); c.translate(x, y - 9);
  c.fillStyle = '#fff3dc'; c.strokeStyle = INK; c.lineWidth = .7;
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s < 0 ? -15 : 5.4, 0, 9.6, 2.6, .8); c.fill(); c.stroke(); }
  c.scale(d * (1 + squeeze * .14), 1 - squeeze * .16);
  c.fillStyle = '#7c2418'; c.beginPath(); c.moveTo(-6, -5); c.quadraticCurveTo(-17, -9, -14.5, -20); c.quadraticCurveTo(-11, -17, -10, -14); c.quadraticCurveTo(-9.5, -18, -8, -18.6); c.lineTo(-3, -8); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#d9622b'; c.beginPath(); c.moveTo(-10.5, -6); c.bezierCurveTo(-11, 1.6, 10.5, 1.8, 10.4, -7); c.bezierCurveTo(10.5, -12, 9.6, -20, 6, -20); c.bezierCurveTo(1.5, -20, 3.5, -12, -2, -11); c.bezierCurveTo(-6, -10.6, -9.6, -11, -10.5, -6); c.fill(); c.stroke();
  c.fillStyle = '#b8481d'; c.beginPath(); c.moveTo(-6.5, -7.4); c.bezierCurveTo(-2, -9, 3, -8, 3.4, -5.6); c.bezierCurveTo(2, -1.6, -5, -1.4, -6.5, -7.4); c.fill(); c.stroke();
  c.fillStyle = '#e8203a'; for (const [a, b, q] of [[3.6, -20.4, 1.6], [5.9, -21.6, 1.9], [8, -20.2, 1.4]]) { c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(9.4, -13, 1.2, 2, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffb01f'; c.beginPath(); c.moveTo(9, -17.4); c.lineTo(13.2, -15.8); c.lineTo(9.2, -14.6); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(6.8, -17, 1.8, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK;
  if (squeeze > .3 || t % 4 < .12) { c.fillStyle = '#d9622b'; c.beginPath(); c.arc(6.8, -17, 1.8, 0, TAU); c.fill(); c.beginPath(); c.moveTo(5.2, -17); c.lineTo(8.4, -17); c.stroke(); } else { c.beginPath(); c.arc(7.3, -16.8, .8, 0, TAU); c.fill(); }
  c.restore();
}

// What is left of an egg that didn't make it. a is its age in seconds.
export function mess(c, m) {
  const a = m.age; c.save(); c.globalAlpha = Math.max(0, Math.min(1, (7 - a) / 1.5)); c.translate(m.x, m.y);
  if (m.type === 'splat') {
    const s = Math.min(1, a * 9); c.scale(s * 1.15, 1);
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = .5; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-8, -2, -4, -1.7); c.quadraticCurveTo(0, -3, 4, -1.7); c.quadraticCurveTo(8.6, -2, 8, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffb81f'; c.beginPath(); c.ellipse(0, -2, 3, 2.1, 0, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = '#fff6e3'; for (const k of [-1, 1]) { const h = Math.max(0, Math.sin(Math.min(1, a * 1.6) * Math.PI)) * 9; c.save(); c.translate(k * (4 + Math.min(1, a * 1.6) * 5), -.6 - h); c.rotate(k * a * (h ? 5 : 0)); c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(0, -3.6, 2, 0); c.lineTo(.7, -.8); c.lineTo(-.6, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  } else if (m.type === 'toast' && a < 1.8) {
    c.fillStyle = 'rgba(60,40,50,.75)'; for (let i = 0; i < 6; i++) { const q = a * 1.1 - i * .07; if (q > 0 && q < 1.4) { c.globalAlpha = 1 - q / 1.4; c.beginPath(); c.arc(Math.sin(i * 2.4) * 5 * q + Math.sin(a * 3 + i), -6 - q * 20, 1.6 + q * 3, 0, TAU); c.fill(); } }
  } else if (m.type === 'plop' && a < 1.2) {
    c.fillStyle = '#f3a23c'; for (let i = 0; i < 9; i++) { const v = -30 - (i * 37 % 20), px = (i - 4) * 5 * a; c.beginPath(); c.arc(px, -4 + v * a + 60 * a * a, 1.2, 0, TAU); c.fill(); }
  }
  c.restore();
}
export { TALL };
