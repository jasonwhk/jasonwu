/* The physics behind the birds. Nothing in here draws. After changing anything run: node games/weak-at-the-knees/test.js */
export const MIN = 60, HOUR = 3600, DAY = 86400, YEAR = 3.156e7;

/* ---------- Atoms on the map: half-lives in seconds and what the weak force turns them into ('+' one more pink bird, '-' one fewer). No entry means it stays for good. ---------- */
export const NAMES = { 26: ['Fe', 'iron'], 27: ['Co', 'cobalt'], 28: ['Ni', 'nickel'], 29: ['Cu', 'copper'], 30: ['Zn', 'zinc'], 52: ['Te', 'tellurium'], 53: ['I', 'iodine'], 54: ['Xe', 'xenon'], 78: ['Pt', 'platinum'], 79: ['Au', 'gold'], 80: ['Hg', 'mercury'] };
export const DECAY = {
  'Fe59': [44.5 * DAY], 'Fe60': [2.62e6 * YEAR], 'Fe61': [5.98 * MIN], 'Co60': [5.271 * YEAR], 'Co61': [1.65 * HOUR], 'Co62': [1.5 * MIN], 'Ni63': [101 * YEAR], 'Ni65': [2.52 * HOUR], 'Cu64': [12.7 * HOUR, .385], 'Cu66': [5.12 * MIN], 'Zn65': [244 * DAY, 0],
  'Te129': [69.6 * MIN], 'Te131': [25 * MIN], 'Te132': [3.2 * DAY], 'Te133': [12.5 * MIN], 'I130': [12.4 * HOUR], 'I131': [8.02 * DAY], 'I132': [2.3 * HOUR], 'I133': [20.8 * HOUR], 'I134': [52.5 * MIN], 'Xe133': [5.25 * DAY],
  'Pt197': [19.9 * HOUR], 'Pt199': [30.8 * MIN], 'Au196': [6.17 * DAY, .07], 'Au198': [2.69 * DAY], 'Au199': [3.14 * DAY], 'Au200': [48.4 * MIN], 'Hg197': [64.9 * HOUR, 0],
};
export const nameOf = (z, n) => NAMES[z][0] + (z + n), life = (z, n) => DECAY[nameOf(z, n)]?.[0] ?? Infinity;
/** A flock of many equal atoms on the map. pop maps 'z,n' to a share between 0 and 1. */
export class Flock {
  constructor({ z, n, n1, z1 }) { this.z0 = z; this.n0 = n; this.n1 = n1; this.z1 = z1; this.reset(); }
  reset() { this.pop = { [`${this.z0},${this.n0}`]: 1 }; this.moves = 0; this.lost = 0; this.flow = []; }
  share(z, n) { return this.pop[`${z},${n}`] || 0; }
  /** Every atom swallows one grey bird. */
  add() { const next = {}; this.flow = []; for (const k in this.pop) { const [z, n] = k.split(',').map(Number), v = this.pop[k]; if (v < 1e-9) continue; if (n + 1 > this.n1) this.lost += v; else next[`${z},${n + 1}`] = v; this.flow.push([z, n, z, n + 1, v]); } this.pop = next; this.moves++; }
  /** Time passes and the weak force does its work. */
  wait(s, count = true) {
    const steps = 600, dt = s / steps, sum = {}; for (let i = 0; i < steps; i++) for (const k of Object.keys(this.pop).sort()) {
      const [z, n] = k.split(',').map(Number), d = DECAY[nameOf(z, n)]; if (!d) continue; const gone = this.pop[k] * (1 - 2 ** (-dt / d[0])), up = d[1] ?? 1; this.pop[k] -= gone;
      for (const [f, dz] of [[up, 1], [1 - up, -1]]) if (f) { const q = `${z + dz},${n - dz}`; this.pop[q] = (this.pop[q] || 0) + gone * f; const w = `${k},${q}`; sum[w] = (sum[w] || 0) + gone * f; }
    }
    this.flow = Object.entries(sum).filter(e => e[1] > .004).map(([w, v]) => [...w.split(',').map(Number), v]); if (count) this.moves++;
  }
}

/* ---------- Ledges: two birds fit on each, grey ledges at 1, 2, 3..., pink ones a bit higher because pink birds push each other away. ---------- */
export const LIFT = .35, height = (pink, i) => i + (pink ? LIFT : 0);
export class Ledges {
  constructor(p, n) { this.p = this.fill(p); this.n = this.fill(n); }
  fill(k) { return Array.from({ length: 6 }, (_, i) => Math.max(0, Math.min(2, k - 2 * i))); }
  count(pink) { return (pink ? this.p : this.n).reduce((a, b) => a + b, 0); }
  /** Where a bird from ledge i (1 to 6) would land on the other side, or 0 if there is no room lower down. */
  room(pink, i) { const to = pink ? this.n : this.p, j = to.findIndex(v => v < 2) + 1; return j && height(!pink, j) < height(pink, i) ? j : 0; }
  hop(pink, i) { const j = this.room(pink, i); if (!j) return 0; (pink ? this.p : this.n)[i - 1]--; (pink ? this.n : this.p)[j - 1]++; return j; }
  settled() { return ![true, false].some(pink => (pink ? this.p : this.n).some((v, i) => v && this.room(pink, i + 1))); }
}

/* ---------- Books: charge and lepton count must be the same before and after. ---------- */
export const LIGHT = { e: { name: 'Electron', q: -1, l: 1 }, p: { name: 'Positron', q: 1, l: -1 }, v: { name: 'Neutrino', q: 0, l: 1 }, a: { name: 'Antineutrino', q: 0, l: -1 } };
export const tally = (birds, light) => ({ q: birds.filter(b => b === 'p').length + light.reduce((s, k) => s + LIGHT[k].q, 0), l: light.reduce((s, k) => s + LIGHT[k].l, 0) });

/* ---------- The heavy messenger ---------- */
export const W_MEV = 80369, reach = mev => 197.327 / mev; /* in femtometres: hbar c over the rest energy */
export const NEUTRON_HALF = 878.4 * Math.LN2 / 60; /* minutes */
export const halfLife = gev => NEUTRON_HALF * (gev / (W_MEV / 1000)) ** 4; /* the rate goes with one over the fourth power of the W's mass */

/* ---------- Gnats ---------- */
export const LIGHT_YEAR = 9.461e15, through = metres => 2 ** (-metres / LIGHT_YEAR); /* about right for gnats from beta decay */
export const tank = { catches: size => Math.round(4 * size), noise: (size, depth) => Math.round(40 * size * Math.exp(-depth / 160)), cost: (size, depth) => Math.round(6 * size + .06 * depth) };
/** Cobalt-60: do more birds leave against the spin (true to nature)? spin 1: the front of the top moves right, so the spin points up. */
export const allowed = pic => pic.spin * pic.dir < 0;

/* ---------- The pond: hydrogen in the Sun ---------- */
export const KIND = { p: { r: 21, q: 1, m: 1 }, d: { r: 27, q: 1, m: 2 }, t: { r: 31, q: 2, m: 3 }, a: { r: 35, q: 2, m: 4 }, e: { r: 10, q: -1, m: .5 }, n: { r: 12, q: 0, m: 1 } };
export const HEAT = { pp: 1.44, dp: 5.49, tt: 12.86 }; /* MeV of heat and light from each step */
export class Pond {
  constructor(o = {}) { Object.assign(this, { w: 360, h: 400, hold: 1.4, drag: .7, hot: 0, push: 5.2e5, ...o }); this.b = []; this.pair = []; this.events = []; this.t = 0; }
  put(k, x, y, vx = 0, vy = 0) { const b = { k, x, y, vx, vy, r: KIND[k].r, age: 0, f: 0, g: 0, id: Math.random() }; this.b.push(b); return b; }
  drop(b) { this.b.splice(this.b.indexOf(b), 1); this.pair = this.pair.filter(q => q.a !== b && q.b !== b); }
  busy(b) { return this.pair.some(q => q.a === b || q.b === b); }
  step(dt) {
    this.t += dt; const { b } = this;
    for (const a of b) { a.age += dt; a.f = a.g = 0; }
    pairs: for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j]; if (this.busy(p) || this.busy(q)) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, need = (p.r + q.r) * .9, u = dx / d, v = dy / d;
      if (d < 130) { const f = this.push * KIND[p.k].q * KIND[q.k].q / (d * d) * (1 - d / 130); p.f -= f * u; p.g -= f * v; q.f += f * u; q.g += f * v; }
      if (d < need && this.meet(p, q, u, v, need - d)) break pairs; /* the list has changed, the rest can wait for the next step */
    }
    for (const q of [...this.pair]) { q.t -= dt; if (q.t <= 0) this.part(q); }
    for (const a of b) {
      if (this.busy(a)) continue; const m = KIND[a.k].m; a.vx += a.f / m * dt; a.vy += a.g / m * dt;
      if (this.hot) { a.vx += (Math.random() - .5) * this.hot * 14 * dt; a.vy += (Math.random() - .5) * this.hot * 14 * dt; const s = Math.hypot(a.vx, a.vy), w = this.hot / Math.sqrt(m), k = 1 + (w / (s || 1) - 1) * Math.min(1, dt * 1.5); a.vx *= k; a.vy *= k; } else { const k = Math.exp(-this.drag * dt); a.vx *= k; a.vy *= k; }
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (this.ring) { const dx = a.x - 180, dy = a.y - 200, d = Math.hypot(dx, dy), R = this.ring - a.r; if (d > R) { const u = dx / d, v = dy / d, o = a.vx * u + a.vy * v; a.x = 180 + u * R; a.y = 200 + v * R; if (o > 0) { a.vx -= 1.9 * o * u; a.vy -= 1.9 * o * v; } } }
      else { const r = a.r + 2, top = (this.top || 0) + r; if (a.x < r) { a.x = r; a.vx = Math.abs(a.vx); } if (a.x > this.w - r) { a.x = this.w - r; a.vx = -Math.abs(a.vx); } if (a.y < top) { a.y = top; a.vy = Math.abs(a.vy); } if (a.y > this.h - r) { a.y = this.h - r; a.vy = -Math.abs(a.vy); } }
    }
  }
  meet(p, q, u, v, deep) {
    const k = [p.k, q.k].sort().join(''), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    if ((k === 'pp' && !this.star) || k === 'ep') { this.pair.push({ a: p, b: q, t: this.hold, full: this.hold, u, v }); p.vx = p.vy = q.vx = q.vy = 0; this.events.push({ k: 'touch', what: k, x: mx, y: my }); return; }
    if (k === 'dp') { this.drop(p); this.drop(q); this.put('t', mx, my, (p.vx + q.vx) / 3, (p.vy + q.vy) / 3); this.events.push({ k: 'fuse', what: 'dp', x: mx, y: my }); return true; }
    if (k === 'tt') { this.drop(p); this.drop(q); this.put('a', mx, my); const s = this.hot ? 150 : 230; this.put('p', mx - v * 60, my + u * 60, -v * s, u * s); this.put('p', mx + v * 60, my - u * 60, v * s, -u * s); this.events.push({ k: 'fuse', what: 'tt', x: mx, y: my }); return true; }
    const a = KIND[p.k].m, b = KIND[q.k].m, rel = (q.vx - p.vx) * u + (q.vy - p.vy) * v; p.x -= u * deep / 2; p.y -= v * deep / 2; q.x += u * deep / 2; q.y += v * deep / 2;
    if (rel < 0) { const j = -2 * rel / (1 / a + 1 / b); p.vx -= j / a * u; p.vy -= j / a * v; q.vx += j / b * u; q.vy += j / b * v; }
  }
  part(q) { this.pair.splice(this.pair.indexOf(q), 1); const s = this.hot ? this.hot * 1.2 : 210; q.a.x -= q.u * 5; q.a.y -= q.v * 5; q.b.x += q.u * 5; q.b.y += q.v * 5; q.a.vx = -q.u * s; q.a.vy = -q.v * s; q.b.vx = q.u * s; q.b.vy = q.v * s; this.events.push({ k: 'part', what: q.a.k + q.b.k }); }
  /** The weak force acts on a touching pair: two pink birds become a pair of one pink and one grey, or a pink bird swallows an electron and turns grey. */
  turn(q) { const x = (q.a.x + q.b.x) / 2, y = (q.a.y + q.b.y) / 2, pp = q.a.k === 'p' && q.b.k === 'p'; this.drop(q.a); this.drop(q.b); const b = this.put(pp ? 'd' : 'n', x, y); this.events.push({ k: 'fuse', what: pp ? 'pp' : 'ep', x, y }); return b; }
  count(k) { return this.b.filter(a => a.k === k).length; }
}
