/* node --experimental-default-type=module test.js: the autopilot dives every cave, and doing nothing must not win. */
import { carve, start, step, pilot, pressure } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const field = carve(L), idle = start(L, field), s = start(L, field); let deep = 0; const hits = [];
  while (!idle.over && idle.t < 60) step(idle, 1 / 60, 0);
  while (!s.over && s.t < 240) { step(s, 1 / 60, pilot(s)); deep = Math.max(deep, pressure(s.y)); for (const e of s.events.splice(0)) if (e[0] === 'bump') hits.push(`${e[1].toFixed(0)},${e[2].toFixed(0)}`); }
  const ok = s.over === 'won' && idle.over !== 'won'; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, '|', s.over, s.t.toFixed(0) + 's', 'bumps', s.bumps, hits.join(' '), 'air', s.air.toFixed(1), 'deepest', deep.toFixed(1), 'bar', ok ? '' : `leg ${s.leg} ${L.way[s.leg]} at ${s.x.toFixed(1)},${s.y.toFixed(1)} want ${JSON.stringify(s.want)} cargo ${JSON.stringify(s.cargo.map(c => [c.x, c.y.toFixed(1), c.got]))}`);
});
process.exit(bad ? 1 : 0);
