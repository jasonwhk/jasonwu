/* A small, exact simulator for one to four qubits.
   A state is a list of 2^n complex numbers [re, im], one arrow per outcome. Tern 1 is the first bit of the outcome, 0 is the bear and 1 is the penguin.
   A world is a list of { p, a }: usually one state, more once somebody has looked and we do not know what they saw. */
const R = Math.SQRT1_2, cis = t => [Math.cos(t), Math.sin(t)];
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sq = a => a[0] * a[0] + a[1] * a[1];

/* One tern: [name, matrix, axis of the turn on the globe, angle]. */
export const TURNS = {
  X: { m: [[0, 0], [1, 0], [1, 0], [0, 0]], axis: [1, 0, 0], turn: Math.PI },
  Z: { m: [[1, 0], [0, 0], [0, 0], [-1, 0]], axis: [0, 0, 1], turn: Math.PI },
  H: { m: [[R, 0], [R, 0], [R, 0], [-R, 0]], axis: [R, 0, R], turn: Math.PI },
  S: { m: [[1, 0], [0, 0], [0, 0], [0, 1]], axis: [0, 0, 1], turn: Math.PI / 2 },
  T: { m: [[1, 0], [0, 0], [0, 0], [R, R]], axis: [0, 0, 1], turn: Math.PI / 4 },
  V: { m: [[.5, .5], [.5, -.5], [.5, -.5], [.5, .5]], axis: [1, 0, 0], turn: Math.PI / 2 },
};
/* The two stamps with a slider: tilt (away from the bear) and spin (round the globe). */
export function turnOf(id, v = 0) {
  if (id === 'tilt') { const c = Math.cos(v / 2), s = Math.sin(v / 2); return { m: [[c, 0], [-s, 0], [s, 0], [c, 0]], axis: [0, 1, 0], turn: v }; }
  if (id === 'spin') return { m: [[1, 0], [0, 0], [0, 0], cis(v)], axis: [0, 0, 1], turn: v };
  return TURNS[id];
}
/* The full matrix of a one-tern turn on tern q of n. */
function onOne(m, q, n) {
  const N = 1 << n, bit = 1 << (n - 1 - q);
  return Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i & ~bit) === (j & ~bit) ? m[(i & bit ? 2 : 0) + (j & bit ? 1 : 0)] : [0, 0]));
}
const times = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => add(s, mul(x, B[k][j])), [0, 0])));
const diag = d => d.map((x, i) => d.map((_, j) => i === j ? [x, 0] : [0, 0]));
export const ones = x => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
/* Which arrows the walrus turns round. 'fish': s is the igloo with the fish. 'listen': s says which terns he listens to. 'pair': s is a pair of yes or no, one for each igloo. */
export function walrus(kind, s, n) {
  return Array.from({ length: 1 << n }, (_, i) => (kind === 'fish' ? i === s : kind === 'listen' ? ones(i & s) % 2 : s >> (1 - i) & 1) ? -1 : 1);
}
/* Stamp ids: X, H, ... act on every tern, X1, H2, ... on one. CZ, M (mirror) and W (walrus) act on the flock. */
export function matrix(id, n, o = {}) {
  if (id === 'W') return diag(walrus(o.kind, o.secret, n));
  if (id === 'M') { const N = 1 << n; return Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => [2 / N - (i === j ? 1 : 0), 0])); }
  if (id === 'CZ') return diag(Array.from({ length: 1 << n }, (_, i) => i === (1 << n) - 1 ? -1 : 1));
  const q = /\d$/.test(id) ? +id.slice(-1) - 1 : -1, { m } = turnOf(id.replace(/\d$/, ''), o.v);
  if (q >= 0) return onOne(m, q, n);
  return Array.from({ length: n }, (_, k) => onOne(m, k, n)).reduce(times);
}
export const apply = (U, a) => U.map(r => r.reduce((s, x, j) => add(s, mul(x, a[j])), [0, 0]));
export const basis = (i, n) => Array.from({ length: 1 << n }, (_, k) => [k === i ? 1 : 0, 0]);
/* Named places on the globe for one tern. */
export const PLACES = { bear: [[1, 0], [0, 0]], penguin: [[0, 0], [1, 0]], palm: [[R, 0], [R, 0]], volcano: [[R, 0], [-R, 0]], lighthouse: [[R, 0], [0, R]], tent: [[R, 0], [0, -R]] };
export const start = (s, n) => [{ p: 1, a: typeof s === 'string' ? PLACES[s].map(x => [...x]) : basis(s || 0, n) }];
export function step(world, id, n, o) {
  if (id === 'L') return world.flatMap(b => b.a.map((x, i) => ({ p: b.p * sq(x), a: basis(i, n) }))).filter(b => b.p > 1e-9);
  const U = matrix(id, n, o); return world.map(b => ({ p: b.p, a: apply(U, b.a) }));
}
export const run = (s, ids, n, o) => ids.reduce((w, id) => step(w, id, n, o), start(s, n));
export const chances = w => w[0].a.map((_, i) => w.reduce((s, b) => s + b.p * sq(b.a[i]), 0));
/* Where a single tern is on the globe: x to the palm, y to the lighthouse, z to the bear. */
export function spot([a, b]) { const c = mul([a[0], -a[1]], b); return [2 * c[0], 2 * c[1], sq(a) - sq(b)]; }
/* How surely two states can be the same: 1 means only an overall turn of all arrows apart, which nobody can ever notice. */
export const overlap = (a, b) => sq(a.reduce((s, x, i) => add(s, mul([x[0], -x[1]], b[i])), [0, 0]));
export function rotate(p, k, t) {
  const c = Math.cos(t), s = Math.sin(t), d = (1 - c) * (p[0] * k[0] + p[1] * k[1] + p[2] * k[2]);
  return [p[0] * c + (k[1] * p[2] - k[2] * p[1]) * s + k[0] * d, p[1] * c + (k[2] * p[0] - k[0] * p[2]) * s + k[1] * d, p[2] * c + (k[0] * p[1] - k[1] * p[0]) * s + k[2] * d];
}
/* Does a finished world meet its goal? Goals: { p: [outcome, chance, slack] }, { min: [outcome, chance] }, { at: place }, { flat: true }. */
export function meets(w, g) {
  const c = chances(w);
  if (g.p) return Math.abs(c[g.p[0]] - g.p[1]) <= g.p[2];
  if (g.min) return c[g.min[0]] >= g.min[1];
  if (g.at) return w.length === 1 && overlap(w[0].a, PLACES[g.at]) > .999;
  return c.every(x => Math.abs(x - 1 / c.length) < .001);
}
