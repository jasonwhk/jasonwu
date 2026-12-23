'use strict';
/* The rabbit is a wave. This solves the Schrodinger equation for it on a grid, in units where
   hbar, the mass and one cell are 1: i dψ/dt = -½∇²ψ + Vψ. ψ = re + i·im, and |ψ|² is the chance per cell.
   re and im take turns, half a step apart (Visscher's method), which keeps the total chance at 1. */
const Quantum = (() => {
const DT = .4;

class Wave {
  /* set: { angle, speed, size, slide, gates: [open], watch } are the things a player can change */
  constructor(L, set = {}) {
    this.L = L; const W = this.W = L.W || 180, H = this.H = L.H || 200, n = W * H;
    this.re = new Float32Array(n); this.im = new Float32Array(n); this.V = new Float32Array(n); this.M = new Uint8Array(n);
    this.set = { angle: 0, speed: 0, size: L.size || 10, slide: L.slide ? L.slide.at : 0, gates: (L.gates || []).map(g => !!g.open), watch: false, ...set };
    this.t = 0; this.free = 0; this.count = 0;
    /* woods at the edges swallow the wave: [left, top, right, bottom] depths */
    if (L.woods) { const [l, u, r, d] = L.woods; this.fade = new Float32Array(n).fill(1); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = Math.max(1 - x / l, 1 - y / u, 1 - (W - 1 - x) / r, 1 - (H - 1 - y) / d); if (q > 0) this.fade[y * W + x] = 1 - .05 * q * q; } }
    this.build();
    if (L.atom) this.steps = atomSteps(this, L.atom);
    if (L.atom) { this.re.set(this.steps[0]); this.start = [L.atom[0], L.atom[1]]; }
    else if (L.room) this.fill(L.room, set.speed ? this.set : null);
    else this.place(L.start[0], L.start[1]);
  }
  build() {
    const { L, W, H, V, M, set } = this;
    V.fill(0); M.fill(1);
    const box = (a, f) => { for (let y = Math.max(0, a[1]); y < Math.min(H, a[1] + a[3]); y++) for (let x = Math.max(0, a[0]); x < Math.min(W, a[0] + a[2]); x++) f(y * W + x); };
    for (const [x0, y0, w, h, v] of L.drops || []) box([x0, y0, w, h], i => { V[i] = v; });
    for (const [bx, by, r, h] of L.hills || []) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) V[y * W + x] += h * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (r * r));
    if (L.atom) { const [ax, ay, r, h] = L.atom; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) V[y * W + x] -= h / (1 + Math.exp((Math.hypot(x - ax, y - ay) - r) / 1.2)); }
    for (const a of L.thin || []) box(a, i => { V[i] = a[4]; });
    if (L.slide) box(this.slideBox(), i => { V[i] = L.slide.r[4]; });
    for (const a of L.hedges || []) box(a, i => { M[i] = 0; });
    if (L.paint) L.paint.forEach((k, j) => { if (k) box([j % 36 * 5, (j / 36 | 0) * 5, 5, 5], k === 1 ? i => { M[i] = 0; } : i => { V[i] = .12; }); });
    (L.gates || []).forEach((g, j) => { if (!set.gates[j]) box(g.r, i => { M[i] = 0; }); });
    box([0, 0, W, 1], i => { M[i] = 0; }); box([0, H - 1, W, 1], i => { M[i] = 0; }); box([0, 0, 1, H], i => { M[i] = 0; }); box([W - 1, 0, 1, H], i => { M[i] = 0; });
  }
  slideBox() { const r = [...this.L.slide.r]; r[this.L.slide.axis === 'x' ? 0 : 1] = Math.round(this.set.slide); return r; }
  gate(j, open) { this.set.gates[j] = open; this.build(); this.mask(); this.norm(); }
  mask() { const { re, im, M } = this; for (let i = 0; i < M.length; i++) if (!M[i]) re[i] = im[i] = 0; }
  /* A fresh packet at one place, thrown with the current angle and speed. */
  place(cx, cy) {
    const { W, H, re, im, set } = this, s = set.size, kx = Math.cos(set.angle) * set.speed, ky = Math.sin(set.angle) * set.speed;
    this.start = [cx, cy]; this.two = null;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const dx = x - cx, dy = y - cy, a = Math.exp(-(dx * dx + dy * dy) / (4 * s * s)), p = kx * dx + ky * dy; re[i] = a * Math.cos(p); im[i] = a * Math.sin(p); }
    this.mask(); this.norm(); this.half();
  }
  /* The calmest wave that fits a room, or a packet moving down a corridor. */
  fill([x0, y0, w, h, c, s], go) {
    const { W, re, im } = this; re.fill(0); im.fill(0); this.two = null; this.start = [x0 + w / 2, c || y0 + h / 2];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const a = Math.sin(Math.PI * (x - x0 + 1) / (w + 1)) * (s ? Math.exp(-((y - c) ** 2) / (4 * s * s)) : Math.sin(Math.PI * (y - y0 + 1) / (h + 1))), p = go ? Math.sin(go.angle) * go.speed * (y - this.start[1]) : 0;
      re[y * W + x] = a * Math.cos(p); im[y * W + x] = a * Math.sin(p);
    }
    this.mask(); this.norm(); this.half();
  }
  half() { this.kick(this.im, this.re, -DT / 2, this.push()); }
  sum(f) { const { re, im, two, W } = this; let s = 0; for (let i = 0; i < re.length; i++) { let p = re[i] * re[i] + im[i] * im[i]; if (two) p += two.re[i] * two.re[i] + two.im[i] * two.im[i]; if (p && (!f || f(i % W, (i / W) | 0))) s += p; } return s; }
  norm() { const { re, im, two } = this, k = Math.sqrt((1 - this.free) / (this.sum() || 1)); for (const a of two ? [re, im, two.re, two.im] : [re, im]) for (let i = 0; i < a.length; i++) a[i] *= k; }
  /* light shakes the wave from side to side, once per period */
  push() { const s = this.light; return s && s.on ? s.force * Math.sin(s.phase || 0) : 0; }
  kick(A, B, dt, F) {
    const { W, H, V, M } = this, mid = W / 2;
    for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) if (M[i]) A[i] += dt * ((2 + V[i] + F * (x - mid)) * B[i] - .5 * (B[i - 1] + B[i + 1] + B[i - W] + B[i + W]));
  }
  step() {
    const { L, set, light } = this, F = this.push();
    if (set.watch && !this.two) this.two = { re: new Float32Array(this.re.length), im: new Float32Array(this.re.length) };
    this.kick(this.re, this.im, DT, F); this.kick(this.im, this.re, -DT, F);
    if (this.two) {
      /* An open eye at a door: whatever passes there is turned into a second wave that cannot interfere with the first. */
      const T = this.two; this.kick(T.re, T.im, DT, F); this.kick(T.im, T.re, -DT, F);
      if (set.watch) { const [x0, y0, w, h] = L.owl.r, c = Math.cos(L.owl.turn * DT), s = Math.sin(L.owl.turn * DT); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = y * this.W + x; for (const k of ['re', 'im']) { const a = this[k][i], b = T[k][i]; this[k][i] = c * a - s * b; T[k][i] = s * a + c * b; } } }
    }
    if (this.fade) { const { re, im, fade } = this; for (let i = 0; i < fade.length; i++) if (fade[i] < 1) { re[i] *= fade[i]; im[i] *= fade[i]; } if (++this.count % 20 === 0) this.free = Math.max(0, 1 - this.sum()); }
    if (light && light.on) light.phase = (light.phase || 0) + light.colour * DT;
    this.t += DT;
  }
  run(t) { for (let n = Math.round(t / DT); n > 0; n--) this.step(); }
  inside([x0, y0, w, h]) { const { re, im, two, W } = this; let s = 0; for (let y = y0; y < y0 + h; y++) for (let i = y * W + x0, e = i + w; i < e; i++) { s += re[i] * re[i] + im[i] * im[i]; if (two) s += two.re[i] * two.re[i] + two.im[i] * two.im[i]; } return s; }
  /* how much of the wave is in each of the atom's steps */
  rungs() { const { re, im } = this; return this.steps.map(e => { let a = 0, b = 0; for (let i = 0; i < e.length; i++) { a += e[i] * re[i]; b += e[i] * im[i]; } return a * a + b * b; }); }
  chance() {
    const { L } = this;
    if (L.goal === 'free') return this.free + this.sum((x, y) => Math.hypot(x - L.atom[0], y - L.atom[1]) > L.atom[2] * 2.2);
    if (L.goal === 'rung') return this.rungs()[L.rung];
    const on = (L.nest || []).reduce((a, r) => a + this.inside(r), 0);
    if (!L.past) return on;
    const past = this.inside(L.past); return on / Math.max(past, .12); // only the rabbits that got through count
  }
  /* Looking: one place, picked with the chance the wave gives it. */
  find(rand = Math.random) {
    const { re, im, two, W } = this; let u = rand() * (this.sum() + this.free) - this.free; if (u < 0) return null; // gone into the woods
    for (let i = 0; i < re.length; i++) { u -= re[i] * re[i] + im[i] * im[i]; if (two) u -= two.re[i] * two.re[i] + two.im[i] * two.im[i]; if (u <= 0) return [i % W, (i / W) | 0]; }
    return this.start;
  }
  /* Asking only "is it in this room?" keeps the part of the wave that fits the answer. */
  peek(r, rand = Math.random) {
    const { re, im, W, H } = this, yes = rand() < this.inside(r);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if ((x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) !== yes) re[i] = im[i] = 0;
    this.norm(); return yes;
  }
}

/* The three lowest steps of the round hollow that light from the side can reach, found by letting a trial wave calm down. */
const cache = new Map();
function atomSteps(w, a) {
  const key = [w.W, w.H, ...a].join(); if (cache.has(key)) return cache.get(key);
  const { W, H, M } = w, out = []; out.energy = [];
  for (const shape of [() => 1, x => x, (x, y) => x * x - y * y]) {
    let e = new Float32Array(W * H), f = new Float32Array(W * H), E = 0;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const X = x - a[0], Y = y - a[1]; if (M[i]) e[i] = shape(X, Y) * Math.exp(-(X * X + Y * Y) / (a[2] * a[2])); }
    for (let n = 0; n < 1500; n++) {
      f.set(e); w.kick(f, e, -.3, 0);
      if (n % 25 === 24) { let s = 0, d = 0; for (let i = 0; i < f.length; i++) { s += f[i] * f[i]; d += f[i] * e[i]; } let q = 0; for (let i = 0; i < e.length; i++) q += e[i] * e[i]; E = (1 - d / q) / .3; s = 1 / Math.sqrt(s); for (let i = 0; i < f.length; i++) f[i] *= s; }
      [e, f] = [f, e];
    }
    out.push(e); out.energy.push(E);
  }
  cache.set(key, out); return out;
}
return { Wave, DT };
})();
if (typeof module !== 'undefined') module.exports = Quantum;
