/* node games/trip-trap/test.js: every level can be solved for its price, the bets come out as promised, and simple bridges match the sums. */
const B = require('./engine.js'), LEVELS = require('./levels.js'); let bad = 0;
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
const plan = (l, s) => { let ms = []; for (const m of B.read(l.fix || '')) ms = B.add(l, ms, { ...m, fixed: true }); for (const m of B.read(s)) ms = B.add(l, ms, m); return ms; };
LEVELS.forEach((l, i) => {
  if (l.free) return; const ms = plan(l, l.s || ''), s = B.run(l, ms), name = `${i + 1} ${l.t}`;
  if (l.bet) { ok(s.first && l.ans.includes(B.id(ms[s.first.i])), `${name}: the right piece snaps first`); return; }
  ok(s.is === 'won' && !s.first && B.cost(ms) <= l.kr && ms.every(m => m.fixed || B.fits(l, m)), `${name}: ${s.is} for ${B.cost(ms)} of ${l.kr} kr`);
  if (l.fix || i === 1) { const s = B.run(l, plan(l, i === 1 ? 'r0,0,2,0 r2,0,4,0' : '')); ok(s.is !== 'won', `${name}: fails when nothing is added`); }
});
/* Two props at 45 degrees under a weight P each carry P / √2. A rope pair does the same, pulled. */
const near = (a, b, t) => ok(Math.abs(a / b - 1) < .06, `${t}: ${a.toFixed(0)} and should be ${b.toFixed(0)}`);
const force = (l, s, i, who) => { const ms = plan(l, s), r = B.build(l, ms, [who]); let m = 0; while (r.is === 'run') { B.step(r); if (Math.abs(r.who[0].x - l.w / 2) < .01) m = r.es[i].s; } return m; };
const own = 14 * 2 + 8 * 2.83; near(-force({ w: 4, pins: [[0, -2], [4, -2]] }, 'r0,0,2,0 r2,0,4,0 t0,-2,2,0 t4,-2,2,0', 2, { who: 'kid', kg: 300 }), (300 * (1 - .09) + own) / Math.SQRT2, 'prop under 300 kilos');
near(force({ w: 4, pins: [[0, 2], [4, 2]] }, 'r0,0,2,0 r2,0,4,0 c0,2,2,0 c4,2,2,0', 2, { who: 'kid', kg: 300 }), (300 * .91 + 14 * 2 + 2 * 2.83) / Math.SQRT2, 'rope over 300 kilos');
process.exit(bad ? 1 : 0);
