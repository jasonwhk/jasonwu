/* The rules of Strings Attached, without any drawing. A lamb is a quark: { c: colour 0 1 2, a: true for an antiquark, f: 'u' or 'd' }.
   After changing anything here or in levels.js run: node games/strings-attached/test.js */
export const W = 10, H = 12, R = .72;
export const COLOUR = ['red', 'green', 'blue'], ANTI = ['cyan', 'magenta', 'yellow'];
export const word = q => q.a ? `anti-${COLOUR[q.c]} (${ANTI[q.c]})` : COLOUR[q.c];
const { hypot, min, max, abs, sqrt, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));

/* "ru ~gd": a red up quark and an anti-green anti-down quark */
export const parse = s => s.trim().split(/\s+/).map((t, id) => { const a = t[0] === '~', k = a ? t.slice(1) : t; return { id, a, c: 'rgb'.indexOf(k[0]), f: k[1] || 'u' }; });
/* Colour cancels when red, green and blue each have the same surplus over their opposites */
export const surplus = qs => { const n = [0, 0, 0]; for (const q of qs) n[q.c] += q.a ? -1 : 1; return n; };
export const white = qs => { const n = surplus(qs); return qs.length > 1 && n[0] === n[1] && n[1] === n[2]; };
/* Electric charge, counted in thirds: up +2, down -1, and the opposite for antiquarks */
export const thirds = qs => qs.reduce((s, q) => s + (q.f === 'u' ? 2 : -1) * (q.a ? -1 : 1), 0);
export const charge = n => { const s = n > 0 ? '+' : n < 0 ? '−' : ''; n = abs(n); return n % 3 ? s + (n > 3 ? `${n / 3 | 0} ` : '') + (n % 3 === 1 ? '⅓' : '⅔') : s + n / 3; };
export function name(qs) {
  const u = qs.filter(q => q.f === 'u' && !q.a).length, d = qs.filter(q => q.f === 'd' && !q.a).length, U = qs.filter(q => q.f === 'u' && q.a).length, D = qs.filter(q => q.f === 'd' && q.a).length;
  if (qs.length === 2) return { '1001': 'Pion +', '0110': 'Pion −' }[`${u}${d}${U}${D}`] || 'Pion 0';
  if (qs.length === 3) return U + D ? ['Anti-Delta −', 'Antiproton', 'Antineutron', 'Anti-Delta +'][D] : ['Delta ++', 'Proton', 'Neutron', 'Delta −'][d];
  return { 4: 'Tetraquark', 5: 'Pentaquark' }[qs.length] || `Bunch of ${qs.length}`;
}
export const fits = (order, qs) => white(qs) && (typeof order === 'number' ? qs.length === order : name(qs) === order);

/* ---------- 1. Knitting lambs together ---------- */
/* Finds which lambs go where, or null. Used for hints and for the test. `loose` levels have no orders, only "nobody left over". */
export function solveBunch(qs, orders) {
  if (!orders) { // a trio or pair is always there while the whole flock is white
    if (!qs.length) return []; for (const n of [3, 2]) for (const s of picks(qs, n)) if (white(s)) { const r = solveBunch(qs.filter(q => !s.includes(q)), null); if (r) return [s, ...r]; } return null;
  }
  if (!orders.length) return qs.length ? null : []; const [o, ...rest] = orders;
  for (const s of picks(qs, typeof o === 'number' ? o : /Pion/.test(o) ? 2 : 3)) if (fits(o, s)) { const r = solveBunch(qs.filter(q => !s.includes(q)), rest); if (r) return [s, ...r]; }
  return null;
}
function* picks(a, n, from = 0) { if (!n) { yield []; return; } for (let i = from; i <= a.length - n; i++) for (const r of picks(a, n - 1, i + 1)) yield [a[i], ...r]; }

/* ---------- 2. Throwing gluons ---------- */
export const pensWhite = (L, c) => L.want ? c === L.want : L.pens.every(p => new Set(p.map(i => c[i])).size === 3);
export function moves(L, s) { // a throw along a rope swaps two colours; a gluon from outside turns `take` into `give`
  if (L.queue) { const g = L.queue[s.n]; return g ? [...s.c].flatMap((k, i) => k === g[1] ? [{ i, c: s.c.slice(0, i) + g[0] + s.c.slice(i + 1), n: s.n + 1 }] : []) : []; }
  return L.ropes.filter(([a, b]) => s.c[a] !== s.c[b]).map(([a, b]) => { const c = [...s.c]; [c[a], c[b]] = [c[b], c[a]]; return { a, b, c: c.join(''), n: s.n + 1 }; });
}
export function solveThrows(L, c = L.c, n = 0) {
  const seen = new Set([c + (L.queue ? n : '')]); let edge = [{ s: { c, n }, path: [] }];
  while (edge.length) { const next = []; for (const { s, path } of edge) { if (pensWhite(L, s.c) && (!L.queue || s.n === L.queue.length)) return path; for (const m of moves(L, s)) { const k = m.c + (L.queue ? m.n : ''); if (!seen.has(k)) { seen.add(k); next.push({ s: m, path: [...path, m] }); } } } edge = next; }
  return null;
}

/* ---------- 3. Pulling on strings ---------- */
/* Length of a string at rest and when it snaps: for a pair from lamb to lamb, for a trio from lamb to knot */
export const SNAP = { 2: [1.9, 4.4], 3: [1.15, 3.1] };
const PULL = 24, DRAG = 5.5, FINGER = 15;
export class Moor {
  constructor(L) {
    this.L = L; this.herds = []; this.events = []; this.t = this.snaps = this.joins = this.id = 0; this.held = null; this.queue = [...(L.queue || 'ud')]; this.spark = null; this.sparkT = 0;
    for (const [s, x, y] of L.herds) { const qs = parse(s); this.herds.push({ q: qs.map((q, i) => ({ ...q, id: this.id++, x: x + .95 * Math.cos(i / qs.length * 2 * PI - PI / 2), y: y + .95 * Math.sin(i / qs.length * 2 * PI - PI / 2), vx: 0, vy: 0 })), x, y, age: 9, side: this.side(y), flick: 1 + this.herds.length * .6 }); }
  }
  side(y) { return this.L.hedge ? y < this.L.hedge ? -1 : 1 : 0; }
  get lambs() { return this.herds.flatMap(h => h.q); }
  herd(q) { return this.herds.find(h => h.q.includes(q)); }
  peek() { return this.queue[0]; }
  knot(h) { // where the strings meet: the point with the shortest total string
    let x = 0, y = 0; for (const q of h.q) { x += q.x / h.q.length; y += q.y / h.q.length; } if (h.q.length !== 3) return [x, y];
    for (let k = 0; k < 14; k++) { let sx = 0, sy = 0, s = 0; for (const q of h.q) { const w = 1 / max(.05, hypot(q.x - x, q.y - y)); sx += q.x * w; sy += q.y * w; s += w; } x = sx / s; y = sy / s; } return [x, y];
  }
  stretch(q) { const h = this.herd(q); if (!h) return 0; const [x, y] = this.knot(h), d = hypot(q.x - x, q.y - y); const [rest, far] = SNAP[h.q.length]; return max(0, ((h.q.length === 2 ? 2 * d : d) - rest) / (far - rest)); }
  grab(q) { this.held = q; this.aim = [q.x, q.y]; } to(x, y) { this.aim = [x, y]; } drop() { this.held = null; this.spark = null; this.sparkT = 0; }
  step(dt) {
    this.t += dt; const all = this.lambs, top = 2.05;
    for (const h of this.herds) {
      h.age += dt; const [x, y] = this.knot(h); h.x = x; h.y = y;
      for (const q of h.q) { const dx = x - q.x, dy = y - q.y, d = hypot(dx, dy) || .01, f = PULL * min(1, d / .55); q.fx = f * dx / d; q.fy = f * dy / d; }
      if ((h.flick -= dt) < 0) this.flicker(h);
    }
    for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
      const a = all[i], b = all[j], same = this.herd(a) === this.herd(b), reach = same ? 2.35 : this.held ? 1.1 : 1.6; let dx = a.x - b.x, dy = a.y - b.y, d = hypot(dx, dy); if (d >= reach) continue; if (d < .01) { dx = .01; d = .01; }
      const f = (same ? 62 : 34) * (reach - d); a.fx += f * dx / d; a.fy += f * dy / d; b.fx -= f * dx / d; b.fy -= f * dy / d;
    }
    for (const h of this.herds) for (const q of h.q) {
      if (q === this.held) { const dx = this.aim[0] - q.x, dy = this.aim[1] - q.y, d = hypot(dx, dy), v = min(FINGER, d * 22); q.vx = d ? dx / d * v : 0; q.vy = d ? dy / d * v : 0; }
      else { const k = Math.exp(-DRAG * dt); q.vx = q.vx * k + q.fx * dt; q.vy = q.vy * k + q.fy * dt; }
      q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < R + .1 || q.x > W - R - .1) q.vx = 0; if (q.y < top || q.y > H - R - .1) q.vy = 0; q.x = clamp(q.x, R + .1, W - R - .1); q.y = clamp(q.y, top, H - R - .1);
      if (h.q.length === 3 && this.L.hedge) { h.side ||= this.side(h.y); const edge = this.L.hedge + h.side * (R + .25), over = (q.y - edge) * h.side; if (over < 0) { q.vy = 0; q.y += h.side * min(-over, 9 * dt); } } else h.side = 0;
    }
    if (this.held) { if (this.stretch(this.held) > 1 && all.length < 28) this.snap(this.held); else this.meet(dt); }
  }
  flicker(h) { // lambs in a herd swap colours all the time, and the herd stays white
    h.flick = 1.6 + (h.q[0].id * .37) % 1; if (h.q.length === 3) { const i = (h.turn = (h.turn || 0) + 1) % 3, a = h.q[i], b = h.q[(i + 1) % 3]; [a.c, b.c] = [b.c, a.c]; this.events.push({ type: 'gluon', a, b, c: b.c, d: a.c }); }
    else { const [a, b] = h.q, was = a.c; a.c = b.c = (a.c + 1) % 3; this.events.push({ type: 'gluon', a, b, c: was, d: a.c }); }
  }
  snap(q) {
    const h = this.herd(q), [kx, ky] = h.q.length === 2 ? (o => [o.x, o.y])(h.q.find(p => p !== q)) : this.knot(h), f = this.queue.shift(); this.queue.push(f); this.snaps++;
    const at = t => ({ x: q.x + (kx - q.x) * t, y: q.y + (ky - q.y) * t }), near = { id: this.id++, c: q.c, a: !q.a, f, ...at(.42), vx: 0, vy: 0, born: this.t }, far = { id: this.id++, c: q.c, a: q.a, f, ...at(.62), vx: 0, vy: 0, born: this.t };
    h.q[h.q.indexOf(q)] = far; h.age = 0; this.herds.push({ q: [q, near], ...at(.2), age: 0, side: 0, flick: 1.8 }); this.events.push({ type: 'snap', ...at(.5), near, far });
  }
  pairs() { // who in the held herd could cancel with a lamb outside it
    const h = this.held && this.herd(this.held), out = []; if (!h || h.age < .7) return out;
    for (const q of h.q) for (const g of this.herds) if (g !== h && g.age > .7 && (g.q.length === 2 || h.q.length === 2)) for (const p of g.q) if (p.f === q.f && p.a !== q.a) out.push({ q, p, d: hypot(p.x - q.x, p.y - q.y) });
    return out.sort((a, b) => a.d - b.d);
  }
  meet(dt) {
    const m = this.pairs()[0]; if (!m || m.d > 1.25) { this.spark = null; this.sparkT = 0; return; } this.spark = m; if (hypot(this.held.vx, this.held.vy) > 2.8) return; /* only passing by */ if ((this.sparkT += dt) > .45) this.join(m.q, m.p);
  }
  join(q, p) { // a quark meets its own antiquark: both vanish, and what is left is tied together
    let A = this.herd(q), B = this.herd(p); if (A.q.length === 2 && B.q.length === 3) { [A, B] = [B, A]; [q, p] = [p, q]; } if (B.q.length !== 2) return;
    const o = B.q.find(r => r !== p); o.c = q.c; A.q[A.q.indexOf(q)] = o; A.age = 0; A.side = A.q.length === 3 ? this.side(A.y) : 0; this.herds.splice(this.herds.indexOf(B), 1); this.joins++; this.spark = null; this.sparkT = 0;
    if (this.held === q || this.held === p) this.held = null; this.events.push({ type: 'join', x: (q.x + p.x) / 2, y: (q.y + p.y) / 2 });
  }
  done() {
    const g = this.L.goal, names = hs => hs.map(h => name(h.q)).sort().join(), want = a => [...a].sort().join(), calm = this.herds.every(h => h.age > .8);
    if (g.snaps) return this.snaps >= g.snaps; if (g.lambs) return this.lambs.length >= g.lambs; if (!calm) return false;
    if (g.pen) { const [x, y, w, h] = g.pen; return names(this.herds) === want(g.has) && this.lambs.every(q => q.x > x && q.x < x + w && q.y > y && q.y < y + h); }
    if (g.above) return names(this.herds.filter(h => h.y < this.L.hedge)) === want(g.above) && names(this.herds.filter(h => h.y >= this.L.hedge)) === want(g.below) && !this.held;
    return names(this.herds) === want(g.have);
  }
}

/* ---------- 4. Protons and neutrons ---------- */
/* Every proton pushes every other one, at any distance. The strong pull only starts when two surfaces nearly touch. */
export const NAMES = { '0,1': 'Neutron', '1,0': 'Proton', '1,1': 'Deuterium', '1,2': 'Tritium', '2,1': 'Helium-3', '2,2': 'Helium-4', '4,4': 'Beryllium-8', '6,6': 'Carbon-12' };
export const size = b => .52 * sqrt(b.Z + b.N) * (b.Z + b.N > 1 ? 1.08 : 1), GAP = .22;
const PUSH = 14, key = b => `${b.Z},${b.N}`;
/* What really happens when two nuclei touch. A list of what comes out; null means they do not stay together. */
export const REACT = { '0,1+1,0': [[1, 1]], '1,0+1,1': [[2, 1]], '0,1+1,1': [[1, 2]], '0,1+2,1': [[2, 2]], '2,1+2,1': [[2, 2], [1, 0], [1, 0]], '2,2+2,2': [[4, 4]], '2,2+4,4': [[6, 6]] };
export const BE8 = 3.2; // seconds in the game; really 0.0000000000000001 s
export class Pot {
  constructor(L) { this.L = L; this.id = 0; this.b = L.b.map(([Z, N, x, y, fixed]) => this.add(Z, N, x, y, { held: true, fixed })); this.events = []; this.t = this.shots = 0; this.quiet = 0; }
  add(Z, N, x, y, o) { return { id: this.id++, Z, N, x, y, vx: 0, vy: 0, turn: 0, spin: 0, age: 0, ...o }; }
  fling(b, vx, vy) { b.held = false; b.vx = vx; b.vy = vy; this.shots++; this.quiet = 0; this.events.push({ type: 'fling', b, v: hypot(vx, vy) }); }
  step(dt) {
    this.t += dt; this.quiet += dt; const B = this.b; for (const b of B) { b.age += dt; b.fx = b.fy = 0; }
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i], b = B[j]; if (!a.Z || !b.Z || (a.held && b.held)) continue; const dx = a.x - b.x, dy = a.y - b.y, d = max(.3, hypot(dx, dy)), f = PUSH * a.Z * b.Z / d ** 3; a.fx += f * dx; a.fy += f * dy; b.fx -= f * dx; b.fy -= f * dy; }
    for (const b of B) { if (b.held) continue; const m = b.Z + b.N, r = size(b); b.vx += b.fx / m * dt; b.vy += b.fy / m * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt; if (b.x < r && b.vx < 0 || b.x > W - r && b.vx > 0) { b.vx *= -.9; this.events.push({ type: 'wall', b }); } if (b.y < 1.5 + r && b.vy < 0 || b.y > H - r && b.vy > 0) { b.vy *= -.9; this.events.push({ type: 'wall', b }); } }
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i], b = B[j]; if (a.held && b.held) continue; if (hypot(a.x - b.x, a.y - b.y) < size(a) + size(b) + GAP && (a.vx - b.vx) * (a.x - b.x) + (a.vy - b.vy) * (a.y - b.y) < 0) { this.touch(a, b); return; } }
    for (const b of B) if (b.Z === 4 && b.age > BE8) { this.split(b, [[2, 2], [2, 2]], 3.2); this.events.push({ type: 'apart', x: b.x, y: b.y }); return; }
  }
  touch(a, b) {
    const [p, q] = [a, b].sort((s, t) => s.Z + s.N - t.Z - t.N || s.Z - t.Z), out = REACT[`${key(p)}+${key(q)}`], M = a.Z + a.N + b.Z + b.N, ma = a.Z + a.N, mb = M - ma, x = (a.x * ma + b.x * mb) / M, y = (a.y * ma + b.y * mb) / M, vx = (a.vx * ma + b.vx * mb) / M, vy = (a.vy * ma + b.vy * mb) / M;
    if (!out) { const dx = a.x - b.x, dy = a.y - b.y, d = hypot(dx, dy), v = 2 * ((a.vx - b.vx) * dx + (a.vy - b.vy) * dy) / d / M; a.vx -= v * mb * dx / d; a.vy -= v * mb * dy / d; b.vx += v * ma * dx / d; b.vy += v * ma * dy / d; a.held = b.held = false; this.events.push({ type: 'bounce', a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); return; }
    this.b = this.b.filter(c => c !== a && c !== b); const c = this.add(0, 0, x, y, { vx, vy, spin: (a.id % 2 ? 1 : -1) * 1.2, dir: Math.atan2(a.y - b.y, a.x - b.x) + PI / 2 }); this.split(c, out, 6.5, true); this.quiet = 0; this.events.push({ type: 'stick', x, y, made: NAMES[out[0].join()] || '' });
  }
  split(b, out, v, fresh) { // the pieces fly off so that momentum is kept
    this.b = this.b.filter(c => c !== b); const dir = b.dir ?? 1; const one = (k, vx, vy, off) => { const n = this.add(k[0], k[1], b.x + off * Math.cos(dir), b.y + off * Math.sin(dir), { vx: b.vx + vx, vy: b.vy + vy, spin: b.spin, turn: b.turn }); this.b.push(n); return n; };
    if (out.length === 1) one(out[0], 0, 0, 0); else if (fresh) { one(out[0], 0, 0, 0); one(out[1], v * Math.cos(dir), v * Math.sin(dir), 2); one(out[2], -v * Math.cos(dir), -v * Math.sin(dir), -2); } else { one(out[0], v * Math.cos(dir), v * Math.sin(dir), 1.3); one(out[1], -v * Math.cos(dir), -v * Math.sin(dir), -1.3); }
  }
  done() { return this.b.some(b => NAMES[key(b)] === this.L.goal); }
}

/* Neutron numbers of the stable nuclei of three elements (NNDC chart of nuclides) */
export const STABLE = { 8: [8, 9, 10], 26: [28, 30, 31, 32], 82: [122, 124, 125, 126] };
export function hold(Z, N) {
  const s = STABLE[Z]; if (s.includes(N)) return 'ok'; const lo = s[0], hi = s.at(-1);
  if (N > lo && N < hi) return 'nearly'; if (N < lo) return lo - N > Z * .11 + 1 ? 'push' : 'few'; return N - hi > Z * .2 + 2 ? 'spill' : 'many';
}
/* Binding energy per nucleon in MeV (AME2020, rounded) */
export const HILL = [[1, 0], [2, 1.112], [3, 2.827], [4, 7.074], [6, 5.332], [7, 5.606], [9, 6.463], [12, 7.680], [16, 7.976], [20, 8.032], [24, 8.261], [28, 8.448], [40, 8.551], [56, 8.790], [62, 8.795], [75, 8.701], [90, 8.710], [104, 8.587], [120, 8.505], [141, 8.326], [165, 8.147], [184, 8.005], [208, 7.867], [235, 7.591], [238, 7.570]];
