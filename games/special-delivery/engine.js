/* The physics. Lengths are in light-seconds and times in seconds, so the speed of light is 1.
   Light does 30 km/h here, so one light-second is 25/3 m and one block (25 m) is 3 light-seconds.
   x runs east and z runs south. Nothing in this file is rounded or simplified to look nicer. */
export const LS = 25 / 3, B = 3, NX = 12, NZ = 6, BRIDGES = [1, 4, 6, 9, 11];
export const TOP = 2.65; // the lever ends at this rapidity, which is 99% of the speed of light
const PUSH = 3, BRAKE = 6, R = .35; // rapidity per second on your watch; corner radius
export const GREEN = [500, 565];
export const gamma = b => 1 / Math.sqrt(1 - b * b);
export const add = (a, b) => (a + b) / (1 + a * b);
/* How many times faster light waves arrive when you ride at velocity b and the lamp is in direction n. */
export const doppler = (bx, bz, nx, nz) => { const l = Math.hypot(nx, nz) || 1; return gamma(Math.hypot(bx, bz)) * (1 + (bx * nx + bz * nz) / l); };

/* Where things are "now" for someone moving at velocity w who is next to the rider.
   u: velocity of the thing, d: how far it is from the rider at the same moment for the town.
   Returns its place, and the matrix that turns its own shape (measured at rest) into the shape seen from w. */
const squeeze = v => { const q = v[0] * v[0] + v[1] * v[1]; if (q < 1e-12) return [1, 0, 0, 1]; const k = (Math.sqrt(1 - q) - 1) / q; return [1 + k * v[0] * v[0], k * v[0] * v[1], k * v[0] * v[1], 1 + k * v[1] * v[1]]; };
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
export function look(w, u, d) {
  const S = squeeze(w), k = 1 / (1 - w[0] * u[0] - w[1] * u[1]), lag = (w[0] * d[0] + w[1] * d[1]) * k, X = d[0] + u[0] * lag, Z = d[1] + u[1] * lag;
  return { x: S[0] * X + S[1] * Z, z: S[2] * X + S[3] * Z, lag, m: mul(S, mul([1 + u[0] * w[0] * k, u[0] * w[1] * k, u[1] * w[0] * k, 1 + u[1] * w[1] * k], squeeze(u))) };
}

/* ---------- Streets ---------- */
/* Points are [x, z] in blocks. At least one of the two is a whole number, because they lie on a street. */
const whole = n => Math.abs(n - Math.round(n)) < 1e-6;
export const PARK = [7, 4]; // two blocks wide, so the street in its middle is missing
export function open(x, z, dx, dz) {
  const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X > NX || Z > NZ) return false;
  if (dx) return true; const top = Math.min(z, Z);
  return top === 2 ? BRIDGES.includes(x) : !(x === PARK[0] + 1 && top === PARK[1]);
}
function near(p) { // the crossings next to a point, as [x, z, distance, dir]
  const [x, z] = p, out = [];
  if (whole(x) && whole(z)) { [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b], k) => open(Math.round(x), Math.round(z), a, b) && out.push([Math.round(x) + a, Math.round(z) + b, 1, k])); }
  else if (whole(z)) out.push([Math.ceil(x), Math.round(z), Math.ceil(x) - x, 0], [Math.floor(x), Math.round(z), x - Math.floor(x), 2]);
  else out.push([Math.round(x), Math.ceil(z), Math.ceil(z) - z, 1], [Math.round(x), Math.floor(z), z - Math.floor(z), 3]);
  return out;
}
const way = (a, b) => Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? (b[0] > a[0] ? 0 : 2) : b[1] > a[1] ? 1 : 3;
const sameStretch = (a, b) => [0, 1].some(k => { const o = 1 - k; return whole(a[k]) && Math.abs(a[k] - b[k]) < 1e-6 && Math.floor(Math.min(a[o], b[o]) + 1e-6) + 1 >= Math.max(a[o], b[o]) - 1e-6 && (whole(a[o]) && whole(b[o]) ? open(...(a[o] < b[o] ? a : b).map(Math.round), k ? 1 : 0, k ? 0 : 1) : true); });
export function route(a, b, dir = -1) { // shortest way, with as few corners as possible
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return [];
  if (sameStretch(a, b)) return [b];
  const best = new Map(), todo = [{ p: a, d: 0, dir, from: null }]; let end = null;
  while (todo.length) {
    let i = 0; for (let j = 1; j < todo.length; j++) if (todo[j].d < todo[i].d) i = j;
    const n = todo.splice(i, 1)[0]; if (end && n.d >= end.d) break;
    const key = n.p.join() + '/' + n.dir; if (best.has(key)) continue; best.set(key, 1);
    if (n.from && sameStretch(n.p, b)) { const k = way(n.p, b), d = Math.hypot(b[0] - n.p[0], b[1] - n.p[1]), q = { p: b, d: n.d + d + (k !== n.dir && d ? .02 : 0), from: n }; if (!end || q.d < end.d) end = q; }
    for (const [x, z, d, k] of near(n.p)) todo.push({ p: [x, z], d: n.d + d + (n.dir >= 0 && k !== n.dir ? .02 : 0), dir: k, from: n });
  }
  const out = []; for (let n = end; n && n.from; n = n.from) out.unshift(n.p); return out.filter((p, i) => !i || p.join() !== out[i - 1].join());
}
export function snap(x, z) { // the street point nearest to a place, crossings preferred
  x = Math.max(0, Math.min(NX, x)); z = Math.max(0, Math.min(NZ, z));
  const X = Math.round(x), Z = Math.round(z); if (Math.hypot(x - X, z - Z) < .3) return [X, Z];
  let p = Math.abs(z - Z) < Math.abs(x - X) ? [x, Z] : [X, z];
  if (p[0] === X && !whole(z) && !open(X, Math.floor(z), 0, 1)) p = [x, Z];
  return p.map(v => Math.round(v * 4) / 4);
}

/* ---------- The ride: a line with round corners ---------- */
export function pave(pts, sharp = []) {
  const p = pts.map(q => [q[0] * B, q[1] * B]), out = [], stops = []; let s = 0, cut = 0;
  const legs = p.slice(1).map((q, i) => { const l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return { l, dx: (q[0] - p[i][0]) / l, dz: (q[1] - p[i][1]) / l }; });
  legs.forEach((a, i) => {
    const n = legs[i + 1], dot = n ? a.dx * n.dx + a.dz * n.dz : 0; let r = 0;
    if (n && Math.abs(dot) < .5 && !sharp.includes(i + 1)) r = Math.min(R, a.l / 2, n.l / 2);
    const len = a.l - cut - r; if (len > 1e-9) { out.push({ s, len, x: p[i][0] + a.dx * cut, z: p[i][1] + a.dz * cut, dx: a.dx, dz: a.dz }); s += len; }
    if (r) { const turn = Math.sign(a.dx * n.dz - a.dz * n.dx), l = r * Math.PI / 2; out.push({ s, len: l, r, turn, x: p[i + 1][0] - a.dx * r, z: p[i + 1][1] - a.dz * r, dx: a.dx, dz: a.dz }); s += l; }
    else if (!n || dot < -.5 || sharp.includes(i + 1)) stops.push(s);
    cut = r;
  });
  return { bits: out, stops, len: s };
}
export function along(path, s) {
  let b = path.bits[0]; for (const q of path.bits) if (q.s <= s + 1e-9) b = q;
  const d = Math.min(b.len, Math.max(0, s - b.s)); if (!b.r) return { x: b.x + b.dx * d, z: b.z + b.dz * d, dx: b.dx, dz: b.dz, bit: b };
  const a = d / b.r, c = Math.cos(a), k = Math.sin(a), nx = -b.dz * b.turn, nz = b.dx * b.turn;
  return { x: b.x + b.dx * b.r * k + nx * b.r * (1 - c), z: b.z + b.dz * b.r * k + nz * b.r * (1 - c), dx: b.dx * c + nx * k, dz: b.dz * c + nz * k, bit: b };
}

/* ---------- One delivery run ---------- */
export class Run {
  constructor(L) {
    this.L = L; this.t = 0; this.tau = 0; this.phi = 0; this.lever = 0; this.s = 0; this.road = 0; this.gone = 0; this.top = 0; this.used = 0;
    this.pts = [L.start]; this.sharp = []; this.path = null; this.x = L.start[0] * B; this.z = L.start[1] * B; const ns = whole(L.start[0]) && !whole(L.start[1]); this.dx = ns ? 0 : L.face || 1; this.dz = ns ? -1 : 0;
    this.on = false; this.status = 'ride'; this.why = null; this.halt = null; this.started = false;
    this.goals = (L.goals || []).map(g => ({ ...g, done: false })); this.lamps = (L.lamps || []).map(q => ({ ...q, seen: 0 })); this.bangs = (L.bangs || []).map(q => ({ ...q, tau: null }));
    this.fit = null; this.thrown = null; this.soon = null;
  }
  get b() { return Math.tanh(this.phi); }
  get v() { return [this.dx * this.b, this.dz * this.b]; }
  get left() { return this.L.battery ? Math.max(0, this.L.battery - this.used) : Infinity; }
  local(x, z, w = this.v) { return this.t + w[0] * (x - this.x) + w[1] * (z - this.z); } // what a town clock at x, z shows "now"
  plan(p) { // add a point to the ride
    const n = this.pts.length, last = this.pts[n - 1], more = route(last, p, n > 1 ? way(this.pts[n - 2], last) : -1); if (!more.length) return false;
    if (this.path && this.path.len - this.s < R + .05 && this.path.len - this.s > 1e-6 || this.s > 0 && this.path && this.path.len - this.s <= 1e-6) this.sharp.push(n - 1);
    this.pts.push(...more); this.path = pave(this.pts, this.sharp); return true;
  }
  clear() { this.pts = [[this.x / B, this.z / B].map(v => Math.round(v * 1e6) / 1e6)]; this.sharp = []; this.path = null; this.s = 0; this.halt = null; }
  stop() { // brake as soon as possible, but not in the middle of a corner
    if (!this.path || this.phi < 1e-6) { this.clear(); return; }
    let s = this.s + (Math.cosh(this.phi) - 1) / BRAKE + 1e-4; const q = along(this.path, Math.min(s, this.path.len)).bit; if (q.r) s = q.s + q.len + 1e-6;
    this.halt = Math.min(s, this.path.len);
  }
  step(dtau) { // dtau: seconds on the watch of the rider
    while (dtau > 1e-12) { const d = Math.min(dtau, 1 / 300); this.tick(d); dtau -= d; }
  }
  tick(d) {
    const L = this.L; this.started = true;
    let want = 0;
    if (this.path && this.s < this.path.len - 1e-7) {
      const stop = this.halt ?? this.path.stops.find(q => q > this.s + 1e-6) ?? this.path.len, room = Math.max(0, stop - this.s);
      want = Math.min(this.halt == null ? this.lever : TOP, L.max ? Math.atanh(L.max) : TOP, Math.acosh(1 + BRAKE * room));
      if (this.halt != null) want = Math.min(want, this.phi);
      if (room < 1e-3) { this.s = stop + (this.halt == null ? 1e-6 : 0); want = 0; this.phi = 0; }
    }
    const old = this.phi, g0 = Math.cosh(old);
    this.phi = want > old ? Math.min(want, old + PUSH * d) : Math.max(want, old - BRAKE * 1.02 * d);
    if (L.battery && this.phi > old) { const need = Math.cosh(this.phi) - g0; if (need > this.left) this.phi = Math.min(this.phi, Math.acosh(g0 + this.left)); this.used += Math.cosh(this.phi) - g0; }
    const m = (old + this.phi) / 2, x0 = this.x, z0 = this.z;
    this.tau += d; this.t += Math.cosh(m) * d; this.road += Math.tanh(m) * d; this.top = Math.max(this.top, this.b);
    if (this.path) {
      const step = Math.sinh(m) * d; this.s = Math.min(this.path.len, this.s + step); this.gone += step;
      const p = along(this.path, this.s); this.x = p.x; this.z = p.z; if (this.phi > 1e-6) { this.dx = p.dx; this.dz = p.dz; }
      if (this.halt != null && this.phi < 1e-6) this.clear();
      else if (this.path.len - this.s < 2e-3 && this.phi < 1e-3) { this.x = this.pts.at(-1)[0] * B; this.z = this.pts.at(-1)[1] * B; this.phi = 0; this.clear(); }
    }
    if (this.status === 'ride') this.rules(x0, z0);
  }
  lose(why, data) { this.status = 'lost'; this.why = why; this.data = data; }
  rules(x0, z0) {
    const L = this.L, v = this.v, t = this.t, tau = this.tau;
    for (const q of this.lamps) if (!q.seen && Math.abs(this.z - q.at[1] * B) < .3 && (x0 - q.at[0] * B) * (this.x - q.at[0] * B) <= 0 && this.x !== x0) {
      q.seen = q.nm / doppler(v[0], v[1], v[0], v[1]); if (q.seen < GREEN[0] || q.seen > GREEN[1]) return this.lose('lamp', q);
    }
    if (L.ladder && this.fit == null) { // both doors shut for a moment when the middle of the ladder is in the middle of the shed
      const l = L.ladder / Math.cosh(this.phi), a = L.shed[0] * B, b = L.shed[1] * B, mid = this.x - l / 2, c = (a + b) / 2;
      this.soon = v[0] > .02 ? t + (c - mid) / v[0] : null;
      if (mid >= c) { this.fit = l <= b - a; this.fitLen = l; this.shut = t; if (!this.fit) return this.lose('ladder', l); }
    }
    for (const e of this.bangs) if (e.tau == null && this.local(e.at[0] * B, e.at[1] * B) >= e.t) e.tau = tau;
    if (L.bangs && this.bangs.every(e => e.tau != null)) {
      const d = this.bangs[1].tau - this.bangs[0].tau; this.apart = d;
      return L.apart(d) ? this.win() : this.lose('bangs', d);
    }
    const th = this.thrown;
    if (L.tram) { this.tram = L.tram.x * B + L.tram.v * t; if (th && th.x + th.v * (t - th.t) >= this.tram) return this.win(); if (this.tram > L.tram.end * B) return this.lose('tram'); }
    if (L.mat && th && t - th.t > 1.2) return Math.abs(th.v) > .06 ? this.lose('slide', th.v) : th.x + th.v * 1.2 < L.mat[0] * B || th.x > L.mat[1] * B ? this.lose('mat') : this.win();
    if (L.road && this.road > L.road) return this.lose('road');
    for (const g of this.goals) {
      if (g.done) continue;
      if (Math.hypot(this.x - g.at[0] * B, this.z - g.at[1] * B) < .05 && this.gone > .2) {
        const early = g.own && tau < g.own[0] || g.town && t < g.town[0] || g.younger && t - tau < g.younger || L.fast && this.top < L.fast;
        if (early) g.early = { tau, t }; else { g.done = true; g.tau = tau; g.t = t; continue; }
      }
      if (g.own && tau > g.own[1]) return this.lose('own', g);
      if (g.town && t > g.town[1]) return this.lose('town', g);
    }
    if (this.goals.length && this.goals.every(g => g.done)) this.win();
  }
  throw() { const q = this.L.throw; if (!q || this.thrown || !this.started || this.status !== 'ride') return; this.thrown = { x: this.x, z: this.z, t: this.t, v: add(this.b, q) * this.dx, from: this.b }; }
  win() { this.status = 'won'; this.best = !this.L.bonus || !!this.L.bonus.ok(this); }
}
