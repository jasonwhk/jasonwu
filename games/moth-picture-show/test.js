/* node --experimental-default-type=module test.js: every answer must win, no start may win,
   and each knob needs enough room around its answer to be set with a finger. */
import { build, judge, settle, rest } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const sol = L.knobs.map(k => k.sol), go = L.knobs.map(k => k.go), at = v => judge(L, build(L, v)), q = at(sol);
  const room = L.knobs.map((k, j) => { if (k.key === 'flip') return 1; let n = 0; for (let t = 0; t <= 120; t++) { const v = [...sol]; v[j] = k.min + (k.max - k.min) * t / 120; v[j] = rest(k, v[j]); if (settle(L, v)) n++; } return n / 121; });
  let luck = 0; for (let t = 0; t < 100; t++) if (settle(L, L.knobs.map(k => k.key === 'flip' ? +(Math.random() < .5) : rest(k, k.min + Math.random() * (k.max - k.min))))) luck++;
  const t0 = performance.now(); for (let n = 0; n < 5; n++) settle(L, go); const ms = (performance.now() - t0) / 5;
  const good = q.ok && !settle(L, go) && room.every(r => r > .035);
  if (!good) bad++;
  console.log(good ? 'ok  ' : 'FAIL', i + 1, L.t, '| blur', q.blur.toFixed(3), 'size', q.m.toFixed(1) + '/' + L.screen.want, 'off', q.c.toFixed(1), 'cov', q.cov.toFixed(2), q.seen ? '' : 'CUT', '| start blur', at(go).blur.toFixed(2), '| room', room.map(r => (r * 100).toFixed(1) + '%').join(' '), '| luck', (luck).toFixed(1) + '%', '| settle', ms.toFixed(1) + ' ms');
});
process.exit(bad ? 1 : 0);
