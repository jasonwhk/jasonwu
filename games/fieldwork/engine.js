'use strict';
/* The physics. No drawing in here, so it also runs in Node.
   The dish is 100 wide and 112 high, x to the right, y down. Units are made up, the laws are not:
   a = q/m (E + v x B), with 1/r² charges, uniform fields between plates and inside magnets.
   A level: guns [x, y, degrees, kind, speed], cups [x, y, kind], rings [x, y, kind], walls [x, y, w, h] and pieces p.
   Pieces: k 'q' charge, 'b' magnet (radius r, or w and h), 'e' plates (w, h, dir). s is the sign: + charge, field towards you, or field along dir. */
const Field = (() => {
  const W = 100, H = 112, K = 12000, BALL = 5, CUP = 5.5, RING = 5, SPEED = 40, STEP = .25, FAR = 620;
  // q charge, m mass. Electron and positron weigh the same; lithium ions weigh 6 to 7.
  const KINDS = {
    e: { q: -1, m: 1, name: 'electron', many: 'electrons' },
    p: { q: 1, m: 1, name: 'positron', many: 'positrons' },
    n: { q: 0, m: 1, name: 'neutron', many: 'neutrons' },
    l6: { q: 1, m: 6 / 6.5, name: 'lithium-6 ion', many: 'lithium-6 ions' },
    l7: { q: 1, m: 7 / 6.5, name: 'lithium-7 ion', many: 'lithium-7 ions' },
  };
  const DIR = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
  const inside = (p, x, y) => p.r ? (x - p.x) ** 2 + (y - p.y) ** 2 < p.r * p.r : Math.abs(x - p.x) < p.w / 2 && Math.abs(y - p.y) < p.h / 2;

  /* Electric field, potential of the charges, and magnetic field at a point. */
  function at(ps, x, y, out) {
    let ex = 0, ey = 0, v = 0, b = 0;
    for (const p of ps) {
      if (p.k === 'q') {
        const dx = x - p.x, dy = y - p.y, r = Math.max(BALL, Math.hypot(dx, dy)), g = K * p.s * (p.f || 1) / (r * r * r);
        ex += g * dx; ey += g * dy; v += g * r * r;
      } else if (inside(p, x, y)) {
        if (p.k === 'b') b += p.s * p.f; else { const d = DIR[p.dir]; ex += d[0] * p.s * p.f; ey += d[1] * p.s * p.f; }
      }
    }
    out.ex = ex; out.ey = ey; out.v = v; out.b = b;
    return out;
  }

  /* Follow one particle: half an electric push, the magnetic turn, the other half. The turn cannot change the speed. */
  function fly(level, ps, gun) {
    const kind = gun[3], { q, m } = KINDS[kind], c = q / m, a = gun[2] * Math.PI / 180, v0 = gun[4] || SPEED;
    let vx = Math.cos(a) * v0, vy = Math.sin(a) * v0, x = gun[0] + Math.cos(a) * 6, y = gun[1] + Math.sin(a) * 6, t = 0, go = 0;
    const pts = [x, y, 0], f = {}, balls = ps.filter(p => p.k === 'q'), rings = new Set();
    let end = 'lost', cup = -1;
    for (let n = 0; go < FAR; n++) {
      const v = Math.hypot(vx, vy), dt = Math.min(STEP / v, 4 * STEP / v0);
      at(ps, x + vx * dt / 2, y + vy * dt / 2, f);
      const kx = c * f.ex * dt / 2, ky = c * f.ey * dt / 2, w = c * f.b * dt, co = Math.cos(w), si = Math.sin(w);
      const ux = vx + kx, uy = vy + ky, nx = ux * co - uy * si + kx, ny = ux * si + uy * co + ky;
      x += (vx + nx) / 2 * dt; y += (vy + ny) / 2 * dt; go += Math.hypot(vx + nx, vy + ny) / 2 * dt;
      vx = nx; vy = ny; t += dt;
      let stop = false;
      if (x < 0 || y < 0 || x > W || y > H) { end = 'out'; stop = true; }
      for (const p of balls) if ((x - p.x) ** 2 + (y - p.y) ** 2 < BALL * BALL) { end = 'ball'; stop = true; }
      for (const r of level.walls || []) if (x > r[0] && y > r[1] && x < r[0] + r[2] && y < r[1] + r[3]) { end = 'wall'; stop = true; }
      (level.cups || []).forEach((u, i) => { if ((x - u[0]) ** 2 + (y - u[1]) ** 2 < CUP * CUP) { end = 'cup'; cup = i; stop = true; } });
      (level.rings || []).forEach((u, i) => { if (u[2] === kind && (x - u[0]) ** 2 + (y - u[1]) ** 2 < (RING - .6) ** 2) rings.add(i); });
      if (stop || n % 4 === 3) pts.push(x, y, t);
      if (stop) break;
    }
    return { kind, pts, t, end, cup, rings, go, speed: Math.hypot(vx, vy) };
  }

  function run(level, ps) {
    const beams = level.guns.map(g => fly(level, ps, g)), cups = new Set(), rings = new Set();
    for (const b of beams) {
      if (b.cup >= 0 && level.cups[b.cup][2] === b.kind) cups.add(b.cup);
      b.rings.forEach(r => rings.add(r));
    }
    return { beams, cups, rings, won: cups.size + rings.size > 0 && cups.size === (level.cups || []).length && rings.size === (level.rings || []).length };
  }

  /* May piece i of ps stand at x, y? Charges need room; magnets and plates may lie anywhere their middle is in the dish. */
  function fits(level, ps, i, x, y) {
    const p = ps[i];
    if (p.k === 'b' || p.k === 'e') return x >= 8 && y >= 8 && x <= W - 8 && y <= H - 8;
    if (x < 6 || y < 6 || x > W - 6 || y > H - 6) return false;
    const near = (a, b, d) => (x - a) ** 2 + (y - b) ** 2 < d * d;
    return !ps.some((o, j) => j !== i && o.k === 'q' && near(o.x, o.y, 2 * BALL + .5)) && !level.guns.some((g, j) => !(p.k === 'gun' && p.n === j) && near(g[0], g[1], 12)) &&
      !(level.cups || []).some(c => near(c[0], c[1], BALL + CUP + .5)) &&
      !(level.walls || []).some(r => near(Math.max(r[0], Math.min(x, r[0] + r[2])), Math.max(r[1], Math.min(y, r[1] + r[3])), BALL + .3));
  }
  return { W, H, K, BALL, CUP, RING, SPEED, KINDS, DIR, at, run, fits };
})();
if (typeof module !== 'undefined') module.exports = Field;
