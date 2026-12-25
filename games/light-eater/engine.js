'use strict';
/* Free fall around a black hole that does not spin, from Einstein's equations (the Schwarzschild solution), with nothing approximated
   but the step size. Units: one patch of cloth is one light second, times are seconds, speeds are fractions of the speed of light.
   m is the size of the edge (the Schwarzschild radius), about 1 patch for 100,000 suns.
   The map shows circles at their true circumference. The clock T is the one of the wall far away. It is set (Gullstrand and Painlevé)
   so that falling through the edge happens at a finite time, which the usual far-away clock cannot show. For anything that sits still,
   and for every round trip, both give the same number of seconds.
   Works in the browser and in Node (test.js). */
const Bent = (() => {
  const SUNS = 101500, G = 9.80665, RAD = Math.PI / 180, { sqrt, abs, sin, cos, hypot, atan2, log, PI } = Math;

  /* Rate of a clock that sits still at r, and of one that circles freely at r. */
  const still = (r, m) => sqrt(Math.max(0, 1 - m / r));
  const circling = (r, m) => sqrt(Math.max(0, 1 - 1.5 * m / r));
  /* Speed of a free circle, as measured by somebody sitting there. */
  const roundSpeed = (r, m) => sqrt(m / 2 / (r - m));
  /* Length of a string from the edge up to r. Longer than r - m, because the cloth dips. */
  const depth = (r, m) => r <= m ? 0 : sqrt(r * (r - m)) + m * log(sqrt(r / m) + sqrt(r / m - 1));
  /* Wavelength seen by somebody sitting at b for light sent by somebody sitting at a. */
  const stretched = (nm, a, b, m) => nm * still(b, m) / still(a, m);
  /* How much harder one end of a noodle of one metre is pulled than the other, in g, while it falls. */
  const tide = (r, m) => m / (r * r * r) / G;

  /* A body or a flash of light in free fall. s = [r, dr, angle, T], all by its own clock (for light, by a convenient step). */
  class Fall {
    /* r, a: where. dir: direction on the map, in radians from straight out, anticlockwise. v: speed for somebody sitting there, 1 for light. */
    constructor(m, r, a, dir, v) {
      const f = 1 - m / r, out = cos(dir) / sqrt(f), side = sin(dir), n = hypot(out, side), g = v < 1 ? 1 / sqrt(1 - v * v) : 1, u = v < 1 ? g * v : 1;
      this.m = m; this.k = v < 1 ? 1 : 0; this.E = sqrt(f) * g; this.L = r * u * side / n;
      this.s = [r, u * out / n * sqrt(f), a, 0]; this.own = 0;
    }
    /* Light sent straight out by something that is itself falling, even from inside the edge. */
    static flash(m, r, a, T) { const q = Object.create(Fall.prototype); q.m = m; q.k = 0; q.L = 0; q.ray = true; q.s = [r, 1 - sqrt(m / r), a, T]; q.own = 0; return q; }
    rate([r, w]) {
      const { m, k, L, E } = this, b = sqrt(m / r);
      if (this.ray) return [1 - b, 0, 0, 1];
      const kk = k + L * L / (r * r), T = w < 0 ? (E * E + b * b * kk) / (E - b * w) : (E + b * w) / (1 - b * b);
      return [w, -k * m / (2 * r * r) + L * L / (r * r * r) - 1.5 * m * L * L / (r * r * r * r), L / (r * r), T];
    }
    step(h) {
      const s = this.s, at = (q, e) => s.map((x, i) => x + q[i] * e), a = this.rate(s), b = this.rate(at(a, h / 2)), c = this.rate(at(b, h / 2)), d = this.rate(at(c, h));
      for (let i = 0; i < 4; i++) s[i] += h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
      this.own += h * this.k;
    }
    /* A step that moves it by about a hundredth of its distance. */
    stride() { const [r, w, , ] = this.s; if (this.ray) return .02 * r; return .012 * r / Math.max(.05, hypot(w, this.L / r)) * (r < 1.2 * this.m ? .5 : 1); }
    /* A sneeze: a small push towards the middle. The spin stays, the energy follows. */
    nudge(dw) { const s = this.s; s[1] += dw; this.E = sqrt(s[1] * s[1] + (1 - this.m / s[0]) * (this.k + this.L * this.L / (s[0] * s[0]))); }
  }

  const near = (p, q, c) => { const dx = q.x - p.x, dy = q.y - p.y, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / l)) : 0; return hypot(p.x + dx * t - c.x, p.y + dy * t - c.y); };

  /* Follow one thing until it is eaten, lands in a target, leaves the table or time is up. Returns its whole way. */
  function follow(q, o) {
    const hx = o.hx || 0, hy = o.hy || 0, a0 = q.s[2], far = o.far || 13, r0 = q.s[0], P = () => ({ T: q.s[3], x: hx + q.s[0] * cos(q.s[2]), y: hy + q.s[0] * sin(q.s[2]), r: q.s[0], a: q.s[2], own: q.own });
    const way = { pts: [P()], how: 'time', hit: null, passed: [], min: r0, turns: 0, peaks: [], laps: 0, start: r0 };
    let last = way.pts[0], w = q.s[1], lap = 0, out = false;
    for (let i = 0; i < 60000; i++) {
      q.step(o.h || q.stride()); let p = P();
      if (!(p.r > (o.deep || q.ray ? .3 : .97) * q.m)) { way.how = 'eaten'; if (p.r > 0 && p.T < last.T + 2) way.pts.push(p); break; }
      way.pts.push(p); way.min = Math.min(way.min, p.r); way.turns = abs(p.a - a0) / (2 * PI);
      if (w > 0 && q.s[1] <= 0 && way.min < p.r * .999) way.peaks.push(p); w = q.s[1];
      for (const c of o.pass || []) if (!way.passed.includes(c) && near(last, p, c) < c.d) { way.passed.push(c); c.once && c.once(p); }
      let done = false;
      if (p.T > (o.wait || 0)) for (const c of o.targets || []) if (near(last, p, c) < c.d) { way.how = 'hit'; way.hit = c; done = true; break; }
      last = p; if (done) break;
      if (o.nudge && way.turns >= lap + 1) { lap++; q.nudge(-o.nudge); }
      way.laps = Math.floor(way.turns + 1e-6);
      if (o.laps && way.turns >= o.laps) { way.how = 'laps'; break; }
      if (o.back && q.s[1] < 0 && p.r <= r0) { way.how = 'back'; break; }
      if (o.outAt && way.min < o.outAt * .999 && p.r > o.outAt && q.s[1] > 0) { way.how = 'out'; break; }
      if (o.maxPeaks && way.peaks.length >= o.maxPeaks) { way.how = 'peaks'; break; }
      if (p.r > far) { way.how = 'away'; break; }
      if (p.T > (o.time || 400)) break;
    }
    way.T = way.pts[way.pts.length - 1].T;
    return way;
  }

  /* Send light or a pea from a point on the table in a direction on the map. */
  function send(m, x, y, deg, v, o = {}) {
    const dx = x - (o.hx || 0), dy = y - (o.hy || 0), r = hypot(dx, dy), a = atan2(dy, dx);
    if (r <= m * 1.001) return { pts: [{ T: 0, x, y, r, a, own: 0 }, { T: .1, x, y, r, a, own: 0 }], how: 'eaten', hit: null, passed: [], min: 0, turns: 0, peaks: [], laps: 0, T: .1 };
    return follow(new Fall(m, r, a, deg * RAD - a, v), o);
  }
  /* The place at time T on a way that follow() returned. */
  function at(way, T) {
    const p = way.pts; let lo = 0, hi = p.length - 1; if (T >= p[hi].T) return p[hi]; if (T <= p[0].T) return p[0];
    while (hi - lo > 1) { const k = lo + hi >> 1; if (p[k].T <= T) lo = k; else hi = k; }
    const A = p[lo], B = p[hi], u = (T - A.T) / (B.T - A.T || 1), q = { i: lo }; for (const k of ['T', 'x', 'y', 'r', 'a', 'own']) q[k] = A[k] + (B[k] - A[k]) * u; return q;
  }
  /* How far a beam would have passed from his middle if nothing bent it, in units of his size. */
  const off = r => { const [p, q] = r.ways[0].pts, dx = q.x - p.x, dy = q.y - p.y; return ((r.hx - p.x) * dy - (r.hy - p.y) * dx) / hypot(dx, dy) / r.m; };
  /* Which way round him something went. */
  const side = w => Math.sign(w.pts[w.pts.length - 1].a - w.pts[0].a);
  return { SUNS, off, side, RAD, still, circling, roundSpeed, depth, stretched, tide, Fall, follow, send, at };
})();
if (typeof module !== 'undefined') module.exports = Bent;
