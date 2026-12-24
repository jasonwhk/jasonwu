/* node games/open-wide/test.mjs: checks the flight against school formulas, plays the stored solution of every level, and checks that the opening settings do not win. */
import { Sim, run, settle, guest, WORLDS, FOODS } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0; const say = (ok, ...t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', ...t); };
{ // no air: x = vx t, y = vy t - g t^2 / 2
  const s = run(new Sim({ from: [0, 1.9], eat: [], w: 99 }), 8, 10), b = s.last[0], T = b.time, y = 1.9 + 10 * T - 4.9 * T * T;
  say(Math.abs(b.x - 8 * T) < 1e-6 && Math.abs(b.y - y) < 1e-6, 'free flight matches the formula', T.toFixed(3));
  const f = new Sim({ from: [0, 80], eat: [], bare: true, air: true, food: 'popcorn' }); f.fling(0, 0); for (let i = 0; i < 2400; i++) f.step();
  say(Math.abs(-f.balls[0].vy - Math.sqrt(9.8 / FOODS.popcorn.k)) < .01, 'popcorn top speed', (-f.balls[0].vy).toFixed(2));
}
for (const [i, L] of LEVELS.entries()) {
  if (L.endless) continue;
  const s = new Sim(L); for (const [a, b, f, w] of L.sol) run(s, ...settle(L, a, b), f || undefined, w);
  const o = run(new Sim(L), ...settle(L, ...L.start));
  say(s.status === 'won' && s.stars() === 3 && o.status !== 'won', i + 1, L.t, s.status, s.throws, 'throws', s.last[0].time.toFixed(2) + ' s', '| opening settings:', o.last.map(b => b.end).join());
}
let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, seen = {};
for (let n = 0; n < 200; n++) { const L = guest(n % 12, rnd); seen[L.world] = (seen[L.world] || 0) + 1; if (run(new Sim(L), ...L.sol[0]).status !== 'won') say(false, 'guest', n, JSON.stringify(L)); }
say(Object.keys(seen).length === 4, '200 random guests can all be fed', JSON.stringify(seen));
process.exit(bad ? 1 : 0);
