/* Run with: node games/special-delivery/test.js
   Checks the physics against known results and rides a winning route for every level. */
import { Run, gamma, look, add, doppler, along, route, B } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log('FAIL', t); } }, near = (a, b, e, t) => ok(Math.abs(a - b) < e, `${t}: ${a} should be ${b}`);

/* steady ride: your time is the town's time divided by gamma */
{ const r = new Run({ start: [0, 4] }); r.lever = Math.atanh(.8); r.plan([12, 4]); r.step(1); const t = r.t, u = r.tau, x = r.x, d = r.road; r.step(5);
  near((r.t - t) / (r.tau - u), gamma(.8), 1e-6, 'slow clock'); near((r.x - x) / (r.t - t), .8, 1e-6, 'speed'); near((r.road - d) / (r.x - x), 1 / gamma(.8), 1e-6, 'short street'); }
/* Lorentz transform by hand against look(), in random directions */
for (let i = 0; i < 300; i++) {
  const rnd = () => Math.random() * 2 - 1, vel = () => { const a = Math.random() * 7, b = Math.random() * .97; return [b * Math.cos(a), b * Math.sin(a)]; }, w = vel(), u = vel(), d = [rnd() * 9, rnd() * 9], p = [rnd(), rnd()], q = look(w, u, d);
  const boost = (v, t, x, z) => { const b2 = v[0] ** 2 + v[1] ** 2, g = gamma(Math.sqrt(b2)), dot = v[0] * x + v[1] * z, k = (g - 1) * dot / b2 - g * t; return [g * (t - dot), x + k * v[0], z + k * v[1]]; };
  /* a mark painted on the thing, at rest in its own frame: take two of its moments there, bring both to the town and then to w, and read off where it is at w's time 0 */
  const own = s => { const e = boost([-u[0], -u[1]], s, p[0], p[1]); return boost(w, e[0], e[1] + d[0], e[2] + d[1]); }, a = own(0), b = own(1), f = -a[0] / (b[0] - a[0]);
  near(q.x + q.m[0] * p[0] + q.m[1] * p[1], a[1] + f * (b[1] - a[1]), 1e-6, 'look x'); near(q.z + q.m[2] * p[0] + q.m[3] * p[1], a[2] + f * (b[2] - a[2]), 1e-6, 'look z');
}
near(add(.6, .5), 1.1 / 1.3, 1e-12, 'adding speeds'); near(doppler(.6, 0, 1, 0), 2, 1e-12, 'Doppler'); near(doppler(.6, 0, -1, 0), .5, 1e-12, 'Doppler behind');
/* every pair of crossings is connected by a street route */
for (let i = 0; i < 400; i++) { const p = () => [Math.floor(Math.random() * 13), Math.floor(Math.random() * 7)], a = p(), b = p(), r = route(a, b); let q = a; for (const n of r) { ok(Math.abs(n[0] - q[0]) + Math.abs(n[1] - q[1]) === 1, 'route ' + a + ' ' + b); q = n; } ok(r.length === 0 ? a.join() === b.join() : q.join() === b.join(), 'arrives ' + a + ' ' + b); }

export function ride(L, sol, toss) {
  const r = new Run(L), at = []; let k = 0;
  sol.forEach(([v, ...p]) => { p.forEach(q => r.plan(q)); at.push(r.path.len); });
  if (!sol.length) return r;
  while (r.status === 'ride' && r.tau < 90) { while (k < at.length - 1 && r.s >= at[k]) k++; r.lever = Math.atanh(sol[k][0]); if (toss && r.t >= toss && !r.thrown) r.throw(); r.step(1 / 60); if (!r.path && r.phi < 1e-6 && r.tau > 60) break; }
  return r;
}
LEVELS.forEach((L, i) => {
  if (L.free) return; const f = r => `${r.status} ${r.why || ''} town ${r.t.toFixed(1)} you ${r.tau.toFixed(1)} top ${r.top.toFixed(3)}`;
  const a = ride(L, L.sol, L.toss), b = ride(L, L.best, L.bestToss || L.toss), slow = ride(L, L.sol.map(q => [.35, ...q.slice(1)]), L.toss);
  console.log(String(i + 1).padStart(2), L.t.padEnd(26), '|', f(a), '|', f(b), b.best ? 'bonus' : 'NO BONUS', '| at 35%:', slow.status, slow.why || '');
  ok(a.status === 'won', L.t + ' solution'); ok(b.status === 'won' && b.best, L.t + ' bonus');
});
console.log(bad ? bad + ' problems' : 'All good'); process.exitCode = bad ? 1 : 0;
