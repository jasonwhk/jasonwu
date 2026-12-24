import { W, H, build, judge, settle, rest, leave, half, dir, up, pool, PLATE } from './engine.js';
import { LEVELS, FREE, CHAPTERS } from './levels.js';
import { SLIDES, slide, INK, PINK, BUTTER, AQUA, CREAM, CORAL, PLUM } from './slides.js';

const $ = id => document.getElementById(id), T = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NIGHT = '#26092f', KEY = 'moth-picture-show';
let save = { done: [], at: 0, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* first visit, or storage is off */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fine without */ } };

let L, no, pic, vals, S, Q, won = 0, film = null, drag = null, glide = null, fresh = true, sel = -1, said = '', saidAt = 0, talker = 2;

/* ---------- sound ---------- */
let ac, hum;
function wake() {
  if (!save.sound) return;
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    hum = { g, o: [220, 220, 330].map((f, i) => { const o = ac.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; o.connect(g); o.start(); return o; }) };
  }
  if (ac.state === 'suspended') ac.resume();
}
/* Two notes that only agree when the picture is sharp. */
function tune() {
  if (!hum) return;
  const on = drag && save.sound && !L.free, b = clamp(Q.blur, 0, 1.6), now = ac.currentTime;
  hum.g.gain.setTargetAtTime(on ? .035 : 0, now, .06);
  hum.o[1].frequency.setTargetAtTime(220 * (1 + b * .1), now, .04); hum.o[2].frequency.setTargetAtTime(330 * (1 - b * .07), now, .04);
}
function note(f, at, len = .5, vol = .12, type = 'triangle') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05);
}
function flutter(at, len) {
  const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.max(0, Math.sin(t * 95) + .7 * Math.sin(t * 121 + 1)) * Math.sin(Math.PI * i / n); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'bandpass'; f.frequency.value = 900; g.gain.value = .22; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + at);
}
const play = what => {
  if (!save.sound || !ac) return;
  if (what === 'win') { [[523, 0], [659, .16], [784, .32], [1047, .48], [784, .8], [1047, .96]].forEach(([f, t]) => { note(f, t, .7); note(f / 2, t, .5, .05, 'sine'); }); flutter(.3, 2.2); }
  if (what === 'click') note(660, 0, .08, .05, 'square');
};

/* ---------- the picture on the cloth ---------- */
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mips = [256, 128, 64, 32].map(s => canvas(s)), tints = ['#f00', '#0f0', '#00f'].map(() => [256, 128, 64, 32].map(s => canvas(s)));
let inkKey = '';
function load(i, split) {
  const key = i + '|' + split; if (key === inkKey) return; inkKey = key;
  const shrink = set => set.slice(1).forEach((c, k) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.width); g.imageSmoothingQuality = 'high'; g.drawImage(set[k], 0, 0, c.width, c.width); });
  const g = mips[0].getContext('2d'); g.clearRect(0, 0, 256, 256); slide(g, i, 128, 128, 126); shrink(mips);
  if (split) tints.forEach((set, k) => { const q = set[0].getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 256, 256); q.drawImage(mips[0], 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = ['#f00', '#0f0', '#00f'][k]; q.fillRect(0, 0, 256, 256); q.globalCompositeOperation = 'destination-in'; q.drawImage(mips[0], 0, 0); shrink(set); });
}
const soft = canvas(8), still = canvas(8), STILL = still.getContext('2d', { willReadFrequently: true });
const size = (c, w, h) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };
/* Draw what the rays make: every copy is the picture as seen through one spot of the lens. */
function project(g, x, y, w, h, k) {
  const split = !!S.colours; load(pic, split);
  if (!S.lamp.fan) {
    const R = Q.looks[0].rows, r = S.lamp.r * k;
    for (let j = 0; j < R.length - 1; j++) {
      const a = R[j], b = R[j + 1]; if (!a.part || !b.part || Math.abs(a.y - b.y) > S.lamp.r * .2) continue;
      const sa = (1 - a.s) * 128, sb = (1 - b.s) * 128, ya = y - a.y * k, yb = y - b.y * k, hh = Math.abs(yb - ya);
      g.save(); g.translate(x, Math.min(ya, yb)); if ((sb - sa) * (yb - ya) < 0) { g.translate(0, hh); g.scale(1, -1); }
      g.drawImage(mips[0], 0, Math.min(sa, sb), 256, Math.abs(sb - sa), -r, -.4, r * 2, hh + .8); g.restore();
    }
    return;
  }
  if (!Q.cov) return;
  const list = split ? Q.looks : [Q.looks[0]], worst = Math.max(...list.map(l => l.spread)) * k, q = Math.min(1, 9 / (worst + .01)), wide = q < 1;
  // Wide blurs are added up as plain numbers on a small picture with a margin, because canvas rounding would leave blotches.
  const W2 = wide ? w * 1.5 : w, H2 = wide ? h * 1.5 : h, bw = Math.max(12, Math.ceil(W2 * q)), bh = Math.max(12, Math.ceil(H2 * q)), qx = bw / W2, sum = wide && new Float32Array(bw * bh * 3);
  size(soft, bw, bh); const s = soft.getContext('2d'); s.globalAlpha = 1; s.globalCompositeOperation = 'source-over'; s.fillStyle = '#000'; s.fillRect(0, 0, bw, bh); s.globalCompositeOperation = 'lighter';
  list.forEach((l, i) => {
    const r = Math.max(.5, Math.abs(l.m) * k * qx), blur = l.spread * k * qx, n = blur < .4 ? 1 : wide ? 64 : 30, set = split ? tints[i] : mips, img = set.find((c, j) => c.width / 2 <= r * 2 || j === 3), cy = bh / 2 - l.c * Q.sign * k * qx, light = Math.min(1, l.cov * 1.2);
    const put = (c, x, y) => { c.save(); c.translate(x, y); if (l.m * Q.sign < 0) c.rotate(Math.PI); c.drawImage(img, -r, -r, r * 2, r * 2); c.restore(); };
    let px; if (wide) { size(still, bw, bh); STILL.fillStyle = '#000'; STILL.fillRect(0, 0, bw, bh); put(STILL, bw / 2, cy); px = STILL.getImageData(0, 0, bw, bh).data; }
    s.globalAlpha = light / n;
    for (let c = 0; c < n; c++) {
      const a = c * 2.39996, d = n > 1 ? blur * Math.sqrt((c + .5) / n) : 0, ox = Math.cos(a) * d, oy = Math.sin(a) * d;
      if (!wide) { put(s, bw / 2 + ox, cy + oy); continue; }
      const mx = Math.round(ox), my = Math.round(oy);
      for (let yy = Math.max(0, my); yy < Math.min(bh, bh + my); yy++) for (let xx = Math.max(0, mx), o = (yy * bw + xx) * 3, p = ((yy - my) * bw + xx - mx) * 4, e = Math.min(bw, bw + mx); xx < e; xx++, o += 3, p += 4) { sum[o] += px[p] * light / n; sum[o + 1] += px[p + 1] * light / n; sum[o + 2] += px[p + 2] * light / n; }
    }
  });
  if (wide) { const out = s.createImageData(bw, bh), d = out.data; for (let i = 0, o = 0; i < d.length; i += 4, o += 3) { const j = Math.random() - .5; d[i] = sum[o] + j; d[i + 1] = sum[o + 1] + j; d[i + 2] = sum[o + 2] + j; d[i + 3] = 255; } s.putImageData(out, 0, 0); }
  g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(soft, x - W2 / 2, y - H2 / 2, W2, H2); g.restore();
}

/* ---------- the house ---------- */
const COATS = [['#fff6df', PINK], ['#8fd8cf', '#2f8f95'], [BUTTER, CORAL], ['#e9b7e8', PLUM], ['#ffb39a', '#c4475a'], ['#cfe58a', '#5c9c4e'], ['#fff6df', '#6a86c9']];
function moth(g, x, y, s, [a, b], flap, hop, look) {
  g.save(); g.translate(x, y - hop); g.scale(s, s); g.lineCap = 'round';
  for (const k of [-1, 1]) {
    g.save(); g.scale(k, 1); g.rotate(-flap);
    g.fillStyle = b; g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(26, -22, 38, 4, 40, 40); g.lineTo(2, 40); g.closePath(); g.fill();
    g.fillStyle = a; g.beginPath(); g.moveTo(9, -12); g.bezierCurveTo(24, -10, 30, 8, 32, 28); g.quadraticCurveTo(18, 20, 9, 24); g.closePath(); g.fill();
    g.fillStyle = b; g.beginPath(); g.arc(21, 9, 5, 0, T); g.fill();
    g.restore();
  }
  g.fillStyle = a; g.beginPath(); g.ellipse(0, 12, 9, 30, 0, 0, T); g.fill();
  g.translate(look, 0);
  g.strokeStyle = INK; g.lineWidth = 2.6;
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 5, -34); g.quadraticCurveTo(k * 9, -52, k * 22, -55); for (let i = 1; i < 5; i++) { const px = k * (5 + i * 3.6), py = -39 - i * 4; g.moveTo(px, py); g.lineTo(px + k * 6, py + 4); } g.stroke(); }
  g.fillStyle = a; g.beginPath(); for (let i = 0; i <= 22; i++) { const q = i * T / 22, r = i % 2 ? 15 : 17.5; g.lineTo(Math.cos(q) * r * 1.08, -24 + Math.sin(q) * r); } g.fill();
  g.restore();
}
function remark() {
  if (film) return '';
  const far = SLIDES[pic].far;
  if (won) return far[2];
  if (Q.cov < .15) return 'It’s dark in here.';
  if (S.lamp.fan) { if (Q.blur > 1.5) return 'Has it started?'; if (Q.blur > .42) return far[0]; if (Q.blur > .13 || !Q.sharp) return far[1]; }
  else if (Q.blur > .3) return 'Why is it in slices?';
  else if (!Q.seen) return 'Half of it is missing!';
  if (!Q.right) return 'It’s upside down!';
  if (L.sized && !Q.fits) return Q.size > L.screen.want ? 'Too big for the ring!' : 'I can’t see from here. Bigger!';
  if (!Q.centred) return Math.abs(Q.c) + S.lamp.r > L.screen.S ? 'It’s falling off the screen!' : 'Put it in the ring!';
  return far[2];
}
function fit(c) { const d = Math.min(devicePixelRatio || 1, 2.5), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h]; }
let backdrop = canvas(8), backKey = '';
function house(now) {
  const [g, w, h] = fit($('house')); if (w < 10 || h < 10) return;
  const seat = clamp(h * .2, 34, 96), ch = Math.min(h - seat - Math.max(14, h * .06), w * .8 / 1.18), cw = Math.min(w * .84, ch * 1.5), cx = w / 2, cy = (h - seat) / 2 + 4;
  const key = [w, h, $('house').width].join();
  if (key !== backKey) {
    backKey = key; backdrop.width = $('house').width; backdrop.height = $('house').height;
    const b = backdrop.getContext('2d'), d = backdrop.width / w; b.scale(d, d);
    b.fillStyle = '#d62a6d'; b.fillRect(0, 0, w, h);
    const f = clamp(w / 16, 22, 54);
    for (let x = 0; x < w + f; x += f) { const q = b.createLinearGradient(x, 0, x + f, 0); q.addColorStop(0, '#8f1450'); q.addColorStop(.35, '#ee4b86'); q.addColorStop(.6, '#d62a6d'); q.addColorStop(1, '#8f1450'); b.fillStyle = q; b.fillRect(x, 0, f + 1, h); }
    const q = b.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#35123f66'); q.addColorStop(.3, '#35123f00'); q.addColorStop(.7, '#35123f22'); q.addColorStop(1, '#35123fdd'); b.fillStyle = q; b.fillRect(0, 0, w, h);
    b.fillStyle = '#35123f88'; b.beginPath(); b.roundRect(cx - cw / 2 - 4, cy - ch / 2 + 2, cw + 16, ch + 12, 14); b.fill();
    b.fillStyle = BUTTER; b.beginPath(); b.roundRect(cx - cw / 2 - 7, cy - ch / 2 - 7, cw + 14, ch + 14, 13); b.fill();
    b.fillStyle = '#f5b13c'; b.beginPath(); b.roundRect(cx - cw / 2 - 3.5, cy - ch / 2 - 3.5, cw + 7, ch + 7, 10); b.fill();
    b.fillStyle = '#1d0826'; b.beginPath(); b.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 7); b.fill();
  }
  g.drawImage(backdrop, 0, 0, w, h);
  g.save(); g.beginPath(); g.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 7); g.clip();
  const alive = won ? (now - won) / 1000 : 0;
  if (film) {
    const t = (now - film.t0) / 1000, r = Math.min(cw, ch) * .48, open = calm ? 1 : clamp(Math.min(t / .35, (film.len - t) / .35), 0, 1);
    slide(g, film.set[film.i], cx, cy, Math.max(.1, r * open), calm ? 0 : t);
  } else {
    const k = ch / 2 / S.screen.S;
    if (won) { // solved: move in on the picture and let it come alive
      const e = calm ? 1 : (1 - Math.cos(Math.PI * clamp((alive - .5) / .9, 0, 1))) / 2, r0 = S.lamp.fan ? Q.size : S.lamp.r, full = ch * .47, rx = r0 * k + (full - r0 * k) * e, ry = Q.size * k + (full - Q.size * k) * e;
      g.save(); g.translate(cx, cy - Q.c * k * (1 - e)); g.scale(1, ry / rx); slide(g, pic, 0, 0, rx, calm ? 0 : alive); g.restore();
    } else project(g, cx, cy, cw, ch, k);
    if (!won && !L.free && (L.sized || !S.lamp.fan)) { g.strokeStyle = '#ffc93c'; g.lineWidth = 3; g.setLineDash(L.sized ? [] : [9, 7]); g.beginPath(); g.arc(cx, cy, L.screen.want * k + 3, 0, T); g.stroke(); g.setLineDash([]); }
  }
  g.restore();
  // the audience
  const s = seat / 62, n = Math.max(5, Math.min(7, Math.round(w / (72 * s)))), gap = w / n, party = won && !calm ? Math.max(0, 1 - alive / 4) : 0, t = calm ? 0 : now / 1000;
  const spots = []; for (let i = 0; i < n; i++) spots.push([gap * (i + .5) + Math.sin(i * 5) * gap * .08, h - seat * .42 + (i % 2) * seat * .12]);
  spots.forEach(([x, y], i) => moth(g, x, y, s, COATS[i % 7], party ? Math.abs(Math.sin(t * 17 + i)) * .7 * Math.min(1, party * 2) : .03 + .03 * Math.sin(t * 1.3 + i * 2), party * Math.abs(Math.sin(t * 5 + i * 1.7)) * seat * .35, Math.sin(t * .5 + i * 2.2) * 2));
  // what they say
  const line = remark();
  if (line !== said && now - saidAt > 450) { said = line; saidAt = now; talker = (talker + 2) % n; if (line) $('heard').textContent = line; }
  if (said && !(won && alive > 3.5)) {
    const [mx, my] = spots[Math.min(talker, n - 1)], fs = clamp(h * .075, 16, 24); g.font = `600 ${fs}px "Sansita Swashed", Georgia, serif`;
    const bw = g.measureText(said).width + fs * 1.3, bh = fs * 1.6, bx = clamp(mx - bw / 2, 8, w - bw - 8), by = my - 56 * s - bh, pop = calm ? 1 : clamp((now - saidAt) / 140, .6, 1);
    g.save(); g.translate(mx, by + bh); g.scale(pop, pop); g.translate(-mx, -by - bh);
    g.fillStyle = CREAM; g.beginPath(); g.roundRect(bx, by, bw, bh, bh / 2); g.fill(); g.beginPath(); g.moveTo(mx - 7, by + bh - 3); g.lineTo(mx + 7, by + bh - 3); g.lineTo(mx, by + bh + 8); g.fill();
    g.fillStyle = INK; g.textBaseline = 'middle'; g.fillText(said, bx + fs * .65, by + bh / 2 + 1); g.restore();
  }
}

/* ---------- the bench ---------- */
const mixed = s => { const hex = a => [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), a = hex(s > 0 ? PINK : AQUA), b = hex(BUTTER), k = Math.abs(s); return `rgb(${a.map((v, i) => Math.round(b[i] + (v - b[i]) * k))})`; };
let U = 1, OX = 0, OY = 0;
const part = k => k.of === 'lamp' ? S.lamp : k.of === 'water' ? S.water : S.glass[k.of];
const ofPart = of => L.knobs.map((k, i) => i).filter(i => L.knobs[i].of === of);
/* Where the round turning knob of a part sits. */
function handle(of) {
  if (of === 'lamp') { const [x, y] = dir(S.lamp.a); return [S.lamp.x + x * 25, S.lamp.y + y * 25]; }
  const g = S.glass[of], r = (g.pts ? Math.min(19, Math.max(...g.pts.map(p => Math.abs(p[1])))) : g.h + PLATE * .6) + 9, u = up(g.a); return [clamp(g.x + u[0] * r, 8, W - 8), clamp(g.y + u[1] * r, 8, H - 8)];
}
function lensPath(g, L_) { g.beginPath(); for (const s of [-1, 1]) for (let i = 0; i <= 14; i++) { const h = (i / 7 - 1) * L_.h * s; g.lineTo(s * half(L_, h), h); } g.closePath(); }
function grip(g, x, y, ang, on) {
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = on ? CREAM : BUTTER; g.beginPath(); g.moveTo(-7, 0); g.lineTo(-2.6, -3.4); g.lineTo(-2.6, 3.4); g.moveTo(7, 0); g.lineTo(2.6, -3.4); g.lineTo(2.6, 3.4); g.fill(); g.restore();
}
function bench() {
  const [g, w, h] = fit($('bench')); U = Math.min(w / W, h / H); OX = (w - W * U) / 2; OY = (h - H * U) / 2;
  g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); g.translate(OX, OY); g.scale(U, U); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = '#35123f'; for (let x = 6; x < W; x += 12) for (let y = 9; y < H; y += 12) g.fillRect(x - .4, y - .4, .8, .8);
  const has = key => L.knobs.some(k => k.key === key), W_ = S.water;
  if (W_) { g.fillStyle = '#1f6f86'; g.fillRect(W_.x0, W_.y, W_.x1 - W_.x0, W_.y1 - W_.y); g.fillStyle = '#8fe6e6'; g.fillRect(W_.x0, W_.y - .5, W_.x1 - W_.x0, 1); }
  // rail for lenses
  if (S.glass.some(q => q.h) && !L.free && !L.eye) { g.fillStyle = '#5c2a6b'; g.fillRect(8, S.glass[0].y + 32, 164, 2); }
  if (L.eye) { const x0 = 128, x1 = S.screen.x, m = (x0 + x1) / 2, r = (x1 - x0) / 2 + 3; g.fillStyle = '#fff6df22'; g.strokeStyle = CREAM; g.lineWidth = 1.6; g.beginPath(); g.arc(m, S.screen.y, r, -Math.PI + .62, Math.PI - .62); g.fill(); g.stroke(); g.strokeStyle = CORAL; g.lineWidth = 3; g.beginPath(); g.arc(m, S.screen.y, r - 1, -.55, .55); g.stroke(); }
  // light
  g.save(); g.globalCompositeOperation = 'lighter';
  const run = (r, col, lw, al) => { g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = al; g.beginPath(); r.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const place = s => S.lamp.flip ? -s : s;
  if (S.colours) for (let c = 0; c < 3; c++) for (const u of [-1, -.6, .6, 1]) run(leave(S, 0, u, c), ['#ff4a4a', '#46e06a', '#5a8cff'][c], .75, .9);
  else if (S.lamp.fan) for (const s of [-1, 0, 1]) for (const u of [-1, -.5, 0, .5, 1]) run(leave(S, s, u), mixed(place(s)), .7, .85);
  else { const n = 15; g.lineCap = 'butt'; for (let i = 0; i < n; i++) { const s = -1 + 2 * (i + .5) / n; run(leave(S, s, 0), mixed(place(s)), S.lamp.r * 2 / n * .92, .72); } }
  g.restore();
  // walls and screen
  for (const [a, b, c, d] of S.walls) { g.strokeStyle = '#a86a8f'; g.lineWidth = 4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.strokeStyle = '#d99ab4'; g.lineWidth = 1; g.beginPath(); g.moveTo(a - 1.5, b); g.lineTo(c - 1.5, d); g.stroke(); }
  g.lineCap = 'round';
  if (!L.eye) { const c = S.screen, u = up(c.a), n = dir(c.a), on = (r, col, lw, o = 0) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(c.x - u[0] * r + n[0] * o, c.y - u[1] * r + n[1] * o); g.lineTo(c.x + u[0] * r + n[0] * o, c.y + u[1] * r + n[1] * o); g.stroke(); }; on(c.S, CREAM, 2.4, 1.2); if (!L.free && (!S.lamp.fan || L.sized)) on(c.want, '#ffb81f', 2, 3.2); }
  // glass
  S.glass.forEach((q, i) => {
    const mine = ofPart(i), on = drag?.of === i || L.knobs[sel]?.of === i; g.save(); g.translate(q.x, q.y); g.rotate(q.a * Math.PI / 180);
    if (q.pts) { g.beginPath(); q.pts.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = q.n === 'heavy' ? '#ff9dc455' : '#9ff0f055'; g.fill(); g.strokeStyle = '#d8ffff'; g.lineWidth = on ? 1.8 : 1; g.stroke(); }
    else {
      lensPath(g, q); g.fillStyle = q.n === 'flintC' ? '#ff9dc477' : '#9ff0f066'; g.fill(); g.strokeStyle = q.n === 'flintC' ? '#ffd3e6' : '#d8ffff'; g.lineWidth = on ? 1.8 : 1; g.stroke();
      if (!L.eye || !q.fixed) for (const s of [-1, 1]) { g.fillStyle = '#c77a3a'; g.beginPath(); g.roundRect(-1.6, s > 0 ? q.h + .3 : -q.h - PLATE - .3, 3.2, PLATE, 1); g.fill(); g.fillStyle = '#ffc27a'; g.fillRect(-1.2, s > 0 ? q.h + .8 : -q.h - PLATE + .2, .8, PLATE - 1.2); }
      if (!L.free && !L.eye) { g.fillStyle = '#c77a3a'; g.fillRect(-.9, q.h + PLATE, 1.8, 32 - q.h - PLATE); g.beginPath(); g.roundRect(-6, 30, 12, 5, 1.5); g.fill(); }
    }
    g.restore();
    const keys = mine.map(j => L.knobs[j].key);
    if (won) return;
    if (keys.includes('x') && !L.free) q.pts ? grip(g, q.x, Math.min(H - 6, q.y + Math.max(...q.world.map(p => p[1] - q.y)) + 6), 0, on) : grip(g, q.x, q.y + 38.5, 0, on);
  });
  // the lantern
  const l = S.lamp; g.save(); g.translate(l.x, l.y); g.rotate(l.a * Math.PI / 180);
  const r = Math.max(l.r + 2, 8);
  g.fillStyle = '#c9427b'; g.beginPath(); g.roundRect(-15, -r, 12, r * 2, 2.5); g.fill(); g.fillStyle = '#ff7fae'; g.fillRect(-14, -r + 1.5, 9.5, 1.6); g.fillStyle = '#7d1c4b'; g.beginPath(); g.moveTo(-3, -r + 1); g.lineTo(0, -l.r - 1.2); g.lineTo(0, l.r + 1.2); g.lineTo(-3, r - 1); g.fill();
  g.fillStyle = BUTTER; g.beginPath(); g.arc(-9, 0, 3.4, 0, T); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(-9, 0, 1.7, 0, T); g.fill();
  for (const s of [-1, 0, 1]) { g.fillStyle = mixed(place(s)); g.beginPath(); g.arc(0, -s * l.r, 1.6, 0, T); g.fill(); }
  g.restore();
  if (won) return;
  // grips
  for (const of of new Set(L.knobs.filter(k => k.key === 'a').map(k => k.of))) {
    if (L.free && drag?.of !== of && L.knobs[sel]?.of !== of) continue;
    const [x, y] = handle(of), p = part({ of }), on = drag?.of === of && drag.turn; g.strokeStyle = '#ffdf6b99'; g.lineWidth = .8; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, 6, 0, T); g.fill(); g.fillStyle = on ? CREAM : BUTTER; g.beginPath(); g.arc(x, y, 4.8, 0, T); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, 2.5, -2.4, 1.6); g.stroke(); g.fillStyle = INK; g.beginPath(); g.moveTo(x - 2.2, y + 1.2); g.lineTo(x + .8, y + 1.3); g.lineTo(x - .4, y + 4); g.fill();
  }
  if (L.knobs.some(k => k.of === 'lamp' && k.key === 'y')) grip(g, l.x - 9, l.y - r - 9, Math.PI / 2, drag?.of === 'lamp' && !drag.turn);
  if (L.knobs.some(k => k.of === 'water')) { g.fillStyle = INK; g.beginPath(); g.arc(160, W_.y, 9, 0, T); g.fill(); grip(g, 160, W_.y, Math.PI / 2, drag); }
}

/* ---------- play ---------- */
function refresh() { S = build(L, vals); Q = judge(L, S); fresh = true; }
function set(i, v) { vals[i] = rest(L.knobs[i], v); const el = document.querySelector(`#knobs input[data-i="${i}"]`); if (el && document.activeElement !== el) el.value = vals[i]; else if (el && !el.matches(':active')) el.value = vals[i]; }
function open(i) {
  no = i; L = i === 'free' ? FREE : LEVELS[i]; pic = i === 'free' ? (save.done.length ? save.done[save.done.length - 1] : 0) : i; vals = L.knobs.map(k => k.go);
  won = 0; film = null; drag = glide = null; sel = -1; said = ''; saidAt = 0; if (i !== 'free') { save.at = i; keep(); }
  document.body.classList.toggle('free', i === 'free'); document.querySelector('footer').style.minHeight = '';
  $('name').textContent = (i === 'free' ? '' : i + 1 + '. ') + L.t; $('msg').textContent = L.say;
  $('knobs').hidden = false; $('act').hidden = true; $('hint').disabled = false;
  const box = $('knobs'); box.textContent = ''; const row = document.createElement('div'); row.className = 'row';
  L.knobs.forEach((k, j) => {
    if (k.key === 'flip') { const b = document.createElement('button'); b.textContent = k.l; b.onclick = () => flipIt(j); row.append(b); return; }
    const lab = document.createElement('label'), r = document.createElement('input'); if (k.key !== 'p') lab.className = 'drag';
    lab.append(k.l, r); r.type = 'range'; r.min = k.min; r.max = k.max; r.step = (k.max - k.min) / 400; r.value = vals[j]; r.dataset.i = j; r.id = 'knob' + j;
    r.oninput = () => { if (won) return; wake(); glide = null; sel = j; drag = { of: k.of, bySlider: 1 }; vals[j] = rest(k, +r.value); refresh(); };
    r.onchange = () => { drag = null; done(); }; r.onfocus = () => { sel = j; fresh = true; }; r.onblur = () => { sel = -1; fresh = true; };
    box.append(lab);
  });
  if (i === 'free') { const a = document.createElement('button'), b = document.createElement('button'); a.textContent = 'Next slide'; a.onclick = () => { const set_ = save.done.length ? save.done : [0]; pic = set_[(set_.indexOf(pic) + 1) % set_.length]; fresh = true; };
    let beam = false; b.textContent = 'Straight beam'; b.onclick = () => { beam = !beam; b.textContent = beam ? 'Fan of light' : 'Straight beam'; FREE.lamp.fan = beam ? 0 : 11; refresh(); }; FREE.lamp.fan = 11; row.append(a, b); }
  if (row.children.length) box.append(row);
  document.querySelector('footer').scrollTop = 0;
  refresh();
}
function flipIt(j) { if (won) return; wake(); play('click'); vals[j] = 1 - vals[j]; refresh(); done(); }
/* The player let go: if the answer is close, glide there and win. */
function done() {
  if (won || L.free) return; const best = settle(L, vals); if (!best) return;
  glide = { from: [...vals], to: best, t0: performance.now() };
}
function win() {
  won = performance.now(); play('win'); if (!save.done.includes(no)) { save.done.push(no); save.done.sort((a, b) => a - b); } keep();
  const f = document.querySelector('footer'); f.style.minHeight = f.offsetHeight + 'px';
  $('name').textContent = SLIDES[no].line; $('msg').textContent = L.why; $('knobs').hidden = true; $('act').hidden = false; $('hint').disabled = true;
  $('next').textContent = save.done.length === LEVELS.length && no === LEVELS.length - 1 ? 'Watch the whole film' : no === LEVELS.length - 1 ? 'Next missing picture' : 'Next picture'; fresh = true;
}
function show() {
  const set_ = save.done.length ? save.done : [0]; film = { set: set_, i: -1, t0: 0, len: 0 }; won = 0; drag = glide = null;
  $('knobs').hidden = true; $('act').hidden = false; $('hint').disabled = true; $('next').textContent = 'Stop the film'; $('msg').textContent = ''; wake(); reel(performance.now());
}
function reel(now) {
  film.i++; if (film.i >= film.set.length) { film.i--; film.over = true; film.t0 = now; film.len = 1e9; $('msg').textContent = film.set.length === LEVELS.length ? 'That was the whole film. The moths want to see it again.' : 'The rest is still in the box, waiting for you.'; $('next').textContent = 'Back to the bench'; play('win'); return; }
  film.t0 = now; film.len = 2.2 + SLIDES[film.set[film.i]].line.length * .045; $('name').textContent = SLIDES[film.set[film.i]].line;
  if (save.sound && ac) [0, 4, 7].forEach((n, k) => note(262 * 2 ** (([0, 5, 7, 9][film.i % 4] + n) / 12), k * .22, .9, .07));
}

/* ---------- hands ---------- */
const world = e => { const r = $('bench').getBoundingClientRect(); return [(e.clientX - r.left - OX) / U, (e.clientY - r.top - OY) / U]; };
$('bench').addEventListener('pointerdown', e => {
  wake(); if (won || film) return; const [x, y] = world(e); let best = null, bd = 1e9;
  const l = S.lamp, f = L.knobs.findIndex(k => k.key === 'flip'); if (f >= 0 && Math.hypot(x - l.x + 5, y - l.y) < 17) { flipIt(f); return; }
  L.knobs.forEach((k, i) => {
    if (k.key === 'flip' || k.key === 'p') return; const p = part(k); let d, turn = false;
    const only = ofPart(k.of).every(j => L.knobs[j].key === 'a');
    if (k.of === 'water') d = Math.abs(y - p.y);
    else if (k.key === 'a') { const [hx, hy] = handle(k.of); d = Math.hypot(x - hx, y - hy) - 9; if (L.free && L.knobs[sel]?.of !== k.of) d = 1e9; if (only) d = Math.min(d, Math.max(0, Math.hypot(x - p.x, y - p.y) - 12)); turn = true; }
    else d = Math.max(0, (p.h ? Math.hypot(x - p.x, Math.max(0, Math.abs(y - p.y) - p.h - 8)) - 6 : Math.hypot(x - p.x, y - p.y) - 10));
    if (d < bd) { bd = d; best = { of: k.of, turn, i }; }
  });
  if (!best || bd > (L.free ? 16 : 70)) { sel = -1; fresh = true; return; }
  e.preventDefault(); $('bench').setPointerCapture(e.pointerId); glide = null; const p = part(best);
  drag = { ...best, id: e.pointerId, x, y, x0: p.x, y0: p.y, raw: p.a || 0, ang: Math.atan2(y - p.y, x - p.x) }; sel = best.i; fresh = true;
});
$('bench').addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return; const [x, y] = world(e);
  if (drag.turn) { const p = part(drag), a = Math.atan2(y - p.y, x - p.x); let d = (a - drag.ang) * 180 / Math.PI; d -= 360 * Math.round(d / 360); drag.ang = a; drag.raw += d; const k = L.knobs[drag.i]; if (k.max - k.min >= 360) drag.raw -= 360 * Math.round(drag.raw / 360); else drag.raw = clamp(drag.raw, k.min - 20, k.max + 20); set(drag.i, drag.raw); }
  else for (const j of ofPart(drag.of)) { const k = L.knobs[j]; if (k.key === 'x') set(j, drag.x0 + x - drag.x); if (k.key === 'y') set(j, drag.y0 + y - drag.y); }
  refresh();
});
for (const n of ['pointerup', 'pointercancel']) $('bench').addEventListener(n, e => { if (drag?.id === e.pointerId) { drag = null; fresh = true; done(); } });

$('next').onclick = () => {
  if (film) { open(no); return; }
  if (save.done.length === LEVELS.length && no === LEVELS.length - 1) { show(); return; }
  let i = no + 1; if (i >= LEVELS.length) i = LEVELS.findIndex((_, j) => !save.done.includes(j)); open(i);
};
$('reset').onclick = () => open(no);
$('hint').onclick = () => {
  if (won || film) return; if (L.free) { $('msg').textContent = 'Put the bulging lens in the light, then the prism right behind it.'; return; }
  wake(); play('click'); const i = L.knobs.findIndex((k, j) => k.key === 'flip' ? vals[j] !== k.sol : Math.abs(vals[j] - k.sol) > (k.max - k.min) * .012);
  if (i < 0) { done(); return; } const to = [...vals]; to[i] = L.knobs[i].sol; glide = { from: [...vals], to, t0: performance.now(), slow: 1 };
};
const listing = () => {
  const box = $('list'); box.textContent = ''; let i = 0;
  for (const [name, n] of CHAPTERS) {
    const h = document.createElement('h3'), set_ = document.createElement('div'); h.textContent = name; set_.className = 'set';
    for (const end = i + n; i < end; i++) { const j = i, b = document.createElement('button'), ok = save.done.includes(j); b.setAttribute('aria-label', `${j + 1}, ${LEVELS[j].t}${ok ? ', found' : ''}`); if (j === no) b.setAttribute('aria-current', 'true'); if (ok) { const c = canvas(140); slide(c.getContext('2d'), j, 70, 70, 70, 0); b.append(c); } else b.textContent = j + 1; b.onclick = () => { $('levels').close(); open(j); }; set_.append(b); }
    box.append(h, set_);
  }
  $('film').hidden = !save.done.length; $('film').textContent = save.done.length === LEVELS.length ? 'Watch the film' : 'Watch the film so far';
};
$('levelsB').onclick = () => { listing(); $('levels').showModal(); };
$('helpB').onclick = () => $('help').showModal();
$('film').onclick = () => { $('levels').close(); show(); };
$('free').onclick = () => { $('levels').close(); open('free'); };
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
const label = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); label(); if (save.sound) { wake(); play('click'); } };

/* ---------- the clock ---------- */
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (glide) {
    const k = clamp((now - glide.t0) / (glide.slow ? 700 : 260), 0, 1), e = k * k * (3 - 2 * k); vals = glide.from.map((v, i) => L.knobs[i].key === 'flip' ? glide.to[i] : v + (glide.to[i] - v) * e);
    if (k === 1) glide = null;
    document.querySelectorAll('#knobs input').forEach(r => { r.value = vals[r.dataset.i]; }); refresh();
    if (!glide) { if (Q.ok && !L.free) win(); else done(); }
  }
  if (film && !film.over && now - film.t0 > film.len * 1000) reel(now);
  tune();
  if (!fresh && now - last < (won || film ? 30 : 48)) return; // the audience only fidgets, so it needs few frames
  last = now; if (fresh) { bench(); fresh = false; } house(now);
}
new ResizeObserver(() => { fresh = true; }).observe($('bench'));
label(); open(clamp(save.at | 0, 0, LEVELS.length - 1)); requestAnimationFrame(frame);
document.fonts?.load('600 18px "Sansita Swashed"').then(() => { fresh = true; });
