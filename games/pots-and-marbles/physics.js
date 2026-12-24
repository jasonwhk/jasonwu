'use strict';
/* The kitchen in numbers, on a board 400 wide and 640 high. A marble meets three kinds of things:
   spoon  a bar of half length h at an angle, with a round bowl at one end
   pot    a saucepan hung upside down: a flat bottom to bounce on, with the pan below it
   glass  the same, but narrow and tall
   sponge a bar that swallows most of the bounce
   All of them spring back a little harder than real ones, so that a tune keeps going. */
const Kitchen = (() => {
  const R = 9, G = 900, DT = 1 / 240;
  const KIND = {
    spoon: { r: 7, spring: 330, keep: .74 }, pot: { r: 8, spring: 380, keep: .82 },
    glass: { r: 6, spring: 350, keep: .78 }, sponge: { r: 13, spring: 0, keep: .12 },
  };
  /* The round shapes a thing is made of: [x1, y1, x2, y2, radius] */
  function shapes(p) {
    if (p.k === 'pot' || p.k === 'glass') { // (x, y) is the middle of the flat side, the rest hangs below it
      const [w, d] = p.k === 'pot' ? [25, 24] : [13, 32], c = Math.cos(p.a), s = Math.sin(p.a), r = KIND[p.k].r, at = (u, v) => [p.x + c * u - s * v, p.y + s * u + c * v];
      const [a, b, e, f] = [at(-w, 0), at(w, 0), at(w, d), at(-w, d)]; return [[...a, ...b, r], [...b, ...e, r], [...f, ...a, r], [...f, ...e, r]];
    }
    const h = p.k === 'sponge' ? 30 : 40, c = Math.cos(p.a), s = Math.sin(p.a), bar = [p.x - c * h, p.y - s * h, p.x + c * h, p.y + s * h, KIND[p.k].r];
    return p.k === 'sponge' ? [bar] : [bar, [p.x + c * (h - 5), p.y + s * (h - 5), p.x + c * (h - 5), p.y + s * (h - 5), 13]];
  }
  const solid = things => things.map(p => ({ p, s: shapes(p) }));
  const marble = (x, y, vx = 0, vy = 0) => ({ x, y, vx, vy, t: 0, on: null });
  /* Moves the marble one tick; tells onHit(thing, speed) what it struck. */
  function tick(m, solids, onHit) {
    m.vy += G * DT; m.x += m.vx * DT; m.y += m.vy * DT; m.t += DT;
    let touching = null;
    for (const { p, s } of solids) for (const [x1, y1, x2, y2, r] of s) {
      const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((m.x - x1) * dx + (m.y - y1) * dy) / l)) : 0;
      const ex = m.x - x1 - dx * k, ey = m.y - y1 - dy * k, d = Math.sqrt(ex * ex + ey * ey); if (d >= r + R || d === 0) continue;
      const nx = ex / d, ny = ey / d, vn = m.vx * nx + m.vy * ny; m.x += nx * (r + R - d); m.y += ny * (r + R - d); touching = p;
      if (vn >= 0) continue;
      const kind = KIND[p.k], out = kind.spring ? Math.max(kind.spring, -vn * kind.keep) : -vn > 60 ? -vn * kind.keep : 0;
      m.vx += nx * (out - vn); m.vy += ny * (out - vn);
      const v = Math.sqrt(m.vx * m.vx + m.vy * m.vy); if (v > 760) { m.vx *= 760 / v; m.vy *= 760 / v; }
      if (m.on !== p && onHit) onHit(p, -vn);
    }
    m.on = touching;
  }
  const JAR = 588; // height of the jar's mouth
  const inJar = (m, jar) => m.y > JAR && m.y < JAR + 30 && Math.abs(m.x - jar) < 28;
  /* Runs a whole marble at once. */
  function run(things, from, jar, { path = 0, limit = 14 } = {}) {
    const solids = solid(things), m = marble(from.x, from.y), hits = [], line = []; let i = 0;
    while (m.t < limit && m.y < 640 && m.x > -30 && m.x < 430) {
      tick(m, solids, p => hits.push({ p, t: m.t, x: m.x, y: m.y }));
      if (path && i++ % path === 0) line.push([m.x, m.y, m.t]);
      if (jar !== null && inJar(m, jar)) return { hits, line, home: true, t: m.t, x: m.x };
    }
    return { hits, line, home: false, t: m.t, x: m.x, y: m.y };
  }
  return { R, DT, JAR, KIND, shapes, solid, marble, tick, inJar, run };
})();
if (typeof module !== 'undefined') module.exports = Kitchen;
