'use strict';
/* Physics for Crash Course. Energies in GeV with c = 1, so mass, energy and momentum share one unit.
   Every collision is flat: all momentum lies in the plane of the screen, and the sums are exact in that plane. */
const Lab = (() => {
const parts = typeof P !== 'undefined' ? P : require('./particles.js').P;
const TAU = Math.PI * 2;
/* radii of the layers, in units of the whole detector */
const R = { track: .465, ecal: .59, hcal: .755, coil: .81, out: 1 };

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
const energy = t => Math.hypot(t.p, parts[t.id].m);
const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a <= -Math.PI ? a + TAU : a; };

/* The way of one particle. The magnetic field points out of the screen, so with y down plus turns clockwise and
   minus the other way, on a circle with a radius that grows with momentum. Behind the coil the field runs back
   through the iron, so a muon bends the other way there, more weakly. */
function path(t, curve, far) {
  const q = t.q ?? parts[t.id].q, stop = parts[t.id].stop, pts = [[0, 0]], ds = .01;
  const end = far || { ecal: R.track + .03, hcal: R.ecal + .03, mu: .985 }[stop] || .985;
  let x = 0, y = 0, a = t.phi; const k = q * curve / Math.max(t.p, .001);
  for (let i = 0; i < 500; i++) {
    const r = Math.hypot(x, y); if (r >= end) break;
    a += (r < R.coil ? k : -.45 * k) * ds; x += Math.cos(a) * ds; y += Math.sin(a) * ds; pts.push([x, y]);
  }
  return pts;
}
const at = (pts, r) => pts.find(p => Math.hypot(...p) >= r) || pts[pts.length - 1];

const sum = ts => ts.reduce((s, t) => [s[0] + t.p * Math.cos(t.phi), s[1] + t.p * Math.sin(t.phi)], [0, 0]);
const missing = ts => { const [x, y] = sum(ts.filter(t => parts[t.id].stop !== 'none')); return [-x, -y]; };
/* What the pair weighed before it fell apart: m² = (sum of energies)² - (sum of momenta)² */
const mass = ts => { const E = ts.reduce((s, t) => s + energy(t), 0), [x, y] = sum(ts); return Math.sqrt(Math.max(0, E * E - x * x - y * y)); };

/* Momenta that add up to zero for given kinds, with well separated tracks. A jet entry is 'jet'. */
function balanced(ids, seed, { lo = 12, hi = 60, curve = 20, gap = .5 } = {}) {
  const r = rng(seed), n = ids.length;
  for (let tries = 0; tries < 20000; tries++) {
    const off = r() * TAU, phis = ids.map((_, i) => off + (i + (r() - .5) * .7) * TAU / n); if (n === 2) phis[1] = phis[0] + Math.PI; let p = ids.map(() => lo + r() * (hi - lo));
    if (n === 2) p[1] = p[0]; else for (let i = 0; i < 60; i++) {
      let a = 0, b = 0, c = 0, x = 0, y = 0; phis.forEach((f, j) => { const C = Math.cos(f), S = Math.sin(f); a += C * C; b += C * S; c += S * S; x += p[j] * C; y += p[j] * S; });
      const D = a * c - b * b; if (Math.abs(D) < 1e-6) break; const l = (c * x - b * y) / D, m = (a * y - b * x) / D;
      p = p.map((v, j) => v - l * Math.cos(phis[j]) - m * Math.sin(phis[j])); if (i < 50) p = p.map(v => Math.min(hi, Math.max(lo, v)));
    }
    if (p.some(v => v < lo * .9 || v > hi * 1.1)) continue;
    const ts = ids.map((id, i) => ({ id, p: p[i], phi: phis[i] })); if (Math.hypot(...sum(ts)) > .01) continue;
    const ends = ts.map(t => { if (t.id === 'jet' || !parts[t.id].q) return t.phi; const [x, y] = at(path(t, curve), R.track); return Math.atan2(y, x); });
    if (ends.every((a, i) => ends.every((b, j) => j <= i || Math.abs(wrap(a - b)) > gap))) return ts;
  }
  throw Error('no event for ' + ids + ' ' + seed);
}
/* A quark or gluon never comes out alone. It turns into a spray of particles that share its momentum. */
function spray(jet, r) {
  const kinds = ['pi+', 'pi-', 'ph', 'pi+', 'pi-', 'n'], n = 5, w = [], a = [];
  for (let i = 0; i < n; i++) { w.push(.5 + r()); a.push((i - 2) * .075 + (r() - .5) * .05); }
  const x = w.reduce((s, v, i) => s + v * Math.cos(a[i]), 0), y = w.reduce((s, v, i) => s + v * Math.sin(a[i]), 0), k = jet.p / Math.hypot(x, y), turn = Math.atan2(y, x);
  return w.map((v, i) => ({ id: kinds[(i + (jet.k || 0)) % 6], p: v * k, phi: jet.phi + a[i] - turn, jet: jet.phi }));
}
const spread = (ts, seed) => { const r = rng(seed + 99); return ts.flatMap((t, i) => t.id === 'jet' ? spray({ ...t, k: i }, r) : [t]); };

/* Two particles from something of mass m that moves with momentum q in direction dir. th: angle of the split at rest. */
function decay(ids, m, q, dir, th) {
  const g = Math.sqrt(1 + q * q / m / m), b = q / m;
  return [0, 1].map(i => { const c = Math.cos(th + i * Math.PI), s = Math.sin(th + i * Math.PI), x = m / 2 * (g * c + b), y = m / 2 * s; return { id: ids[i], p: Math.hypot(x, y), phi: dir + Math.atan2(y, x) }; });
}

/* The books of nature. Counts before and after must match. */
const BOOKS = [['q', 'Charge'], ['B', 'Heavy family'], ['e', 'Electron family'], ['u', 'Muon family']];
const count = (ids, k) => Math.round(ids.reduce((s, id) => s + parts[id][k], 0) * 3) / 3 || 0;
function broken(from, to) {
  const bad = BOOKS.filter(([k]) => count(from, k) !== count(to, k)).map(b => b[0]);
  if (from.length === 1 && to.reduce((s, id) => s + parts[id].m, 0) >= parts[from[0]].m) bad.push('m');
  return bad;
}

/* What an electron and a positron can turn into, lightest first. need: total energy. */
const PAIRS = [[['ph', 'ph'], 0], [['e-', 'e+']], [['mu-', 'mu+']], [['pi-', 'pi+']], [['p', 'p~']], [['tau-', 'tau+']], [['W-', 'W+']], [['Z', 'H']], [['t', 't~']]].map(([ids, need]) => ({ ids, need: need ?? ids.reduce((s, id) => s + parts[id].m, 0) }));
const heaviest = total => PAIRS.filter(o => o.need <= total).pop();
/* momentum of each of two particles made from a total energy */
const split = (total, a, b) => { const A = parts[a].m, B = parts[b].m; return Math.sqrt(Math.max(0, (total ** 2 - (A + B) ** 2) * (total ** 2 - (A - B) ** 2))) / 2 / total; };

/* The Z peak: how many are made at a total energy, for a mass of 91.19 and a width of 2.50 GeV */
const peak = E => { const M = 91.188, G = 2.495, s = E * E; return s * G * G / ((s - M * M) ** 2 + s * s * G * G / M / M); };

/* Collisions that end in two photons. share: sideways part of the photon's momentum over the mass, 0 to ½.
   A thing without spin sends its photons out evenly in all directions; ordinary pairs mostly stay near the beam. */
function photons(B, run) {
  const r = rng(B.seed * 1000 + run), out = [], poisson = l => Math.max(0, Math.round(l + Math.sqrt(l) * gauss(r)));
  const span = 1 - Math.exp(-(B.hi - B.lo) / B.fall);
  for (let i = poisson(B.rate); i > 0; i--) { const m = B.lo - B.fall * Math.log(1 - r() * span); let c; do c = Math.tanh(r() * 2.3); while (r() > (1 + c * c) / 2); out.push([m, Math.sqrt(1 - c * c) / 2]); }
  if (B.signal) for (let i = poisson(B.signal); i > 0; i--) { const c = r(); out.push([B.at + gauss(r) * 1.7, Math.sqrt(1 - c * c) / 2]); }
  return out;
}
/* share of ordinary pairs that pass the cut */
const passes = cut => { const F = c => 2 * Math.atanh(c) - c, top = Math.tanh(2.3); return Math.min(1, F(Math.min(top, Math.sqrt(1 - 4 * cut * cut))) / F(top)); };
const expected = (B, runs, cut, a, b) => { const e = m => Math.exp(-(m - B.lo) / B.fall); return runs * B.rate * passes(cut) * (e(a) - e(b)) / (1 - e(B.hi)); };
/* How surprising is the count in a window if nothing new is there? In sigmas. */
const sigma = (n, b) => b < 1 ? 0 : n <= b ? -Math.sqrt(2 * Math.max(0, n * Math.log((n || 1) / b) - n + b)) : Math.sqrt(2 * (n * Math.log(n / b) - n + b));

return { TAU, R, rng, energy, wrap, path, at, sum, missing, mass, balanced, spread, decay, BOOKS, count, broken, PAIRS, heaviest, split, peak, photons, passes, expected, sigma };
})();
if (typeof module !== 'undefined') module.exports = Lab;
