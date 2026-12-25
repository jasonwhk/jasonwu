/* node games/pie-in-the-sky/test.js: a pilot that looks ahead can finish every stage, and flying straight on loses. */
const E = require('./engine.js'), { STAGES } = require('./levels.js'); let bad = 0;
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
const near = (g, x, y) => {
  let d = 0; for (const s of g.shots) { const vx = Math.cos(s.a) * s.v, vy = Math.sin(s.a) * s.v; if (Math.abs(s.x - x) > 130 || Math.abs(s.y - y) > 170) continue;
    for (const t of [.05, .15, .28, .42]) { const r = Math.hypot(s.x + vx * t - x, s.y + vy * t - y); if (r < 20) d += (20 - r) * (.6 - t); } }
  for (const b of g.foes) if (b.wait <= 0) for (const t of [0, .15, .3]) { const r = Math.hypot(b.x + Math.cos(b.a) * b.v * t - x, b.y + Math.sin(b.a) * b.v * t - y); if (r < b.r + 22) d += (b.r + 22 - r) * .5; }
  const b = g.boss; if (b) { if (Math.hypot(b.x - x, (b.y - y) * .8) < 110) d += 8; if (b.mode === 'swoop' && b.line != null && !b.back) d += Math.max(0, 118 - Math.abs(b.x - x)) * .12; }
  return d;
};
function pilot(g) {
  const p = g.p; let gx = 180, gy = g.H * .76, best = 1e9;
  for (const b of g.foes) if (b.wait <= 0 && b.y < p.y - 40) { const c = Math.abs(b.x - p.x) - b.y * .2; if (c < best) { best = c; gx = b.x + Math.cos(b.a) * b.v * (p.y - b.y) / 560; } }
  if (g.boss) gx = g.boss.x; for (const d of g.gifts) if (d.y > 100) { gx = d.x; gy = Math.min(g.H - 60, d.y + 20); }
  gx = Math.max(24, Math.min(336, gx)); let to = p, cost = 1e9;
  for (const r of [0, 14, 30, 48]) for (let i = 0; i < (r ? 10 : 1); i++) { const x = p.x + Math.cos(i * .628) * r, y = p.y + Math.sin(i * .628) * r; if (x < 20 || x > 340 || y < g.H * .4 || y > g.H - 42) continue; const c = near(g, x, y) * 30 + Math.hypot(x - gx, (y - gy) * .6) * .5; if (c < cost) { cost = c; to = { x, y }; } }
  const d = Math.hypot(to.x - p.x, to.y - p.y), k = d > 5 ? 5 / d : 1;
  return { target: { x: p.x + (to.x - p.x) * k, y: p.y + (to.y - p.y) * k }, roll: near(g, p.x, p.y) > 5.5 && !p.safe };
}
function fly(stage, seed, who, o = {}) { const g = E.create(stage, { seed, H: 740, ...o }); let n = 0, most = 0, at = 0, big = 0, hits = 0, held = null; while (g.is === 'play' && n < 60 * 300) { if (n % 4 === 0 || !held) held = who(g); else held.roll = false; E.step(g, held); if (g.boss && !at) at = g.t; most = Math.max(most, g.shots.length); for (const e of g.ev) { if (e.e === 'splat') big++; if (e.e === 'ouch') hits++; } g.ev = []; n++; } return { g, s: g.t, at, most, big, hits, won: g.is === 'clear' }; }
if (require.main === module) {
  for (const hard of [0, 1]) STAGES.forEach((s, i) => {
    const r = []; for (let k = 1; k <= 12; k++) r.push(fly(i, k, pilot, { hard, power: i ? 2 : 1 })); const won = r.filter(x => x.won), avg = f => r.reduce((a, x) => a + f(x), 0) / r.length;
    ok(won.length >= (hard ? 2 : 6), `${s.t}${hard ? ' again' : ''}: won ${won.length} of 12, ${avg(x => x.s).toFixed(0)} s (boss at ${avg(x => x.at).toFixed(0)}), hit ${avg(x => x.hits).toFixed(1)} times, ${avg(x => x.big).toFixed(1)} giant pies, up to ${Math.max(...r.map(x => x.most))} shots, ${avg(x => x.g.pied / x.g.seen * 100).toFixed(0)}% pied, power ${avg(x => x.g.power).toFixed(1)}`);
  });
  for (const i of [0, 2, 4]) { const r = fly(i, 3, () => ({})); ok(!r.won, `${STAGES[i].t}: flying straight on loses after ${r.s.toFixed(0)} s`); }
  process.exit(bad ? 1 : 0);
}
module.exports = { pilot, fly };
