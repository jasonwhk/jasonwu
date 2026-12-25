'use strict';
/* node games/light-eater/test.js  Checks the physics against known results, then plays every level. */
const B = require('./engine.js'), { LEVELS, play } = require('./levels.js');
let bad = 0; const check = (ok, t) => { if (!ok) { bad++; console.log('WRONG  ' + t); } }, near = (a, b, e, t) => check(Math.abs(a - b) <= e, `${t}: ${a}, should be ${b}`);

/* How far light turns when it passes at distance b, coming from very far away. */
const bend = b => { const r = 4000, p = B.send(1, -r, b, 0, 1, { far: r * 1.0001, time: 1e9 }).pts, e = p[p.length - 1]; return Math.abs(e.a - p[0].a) - Math.PI + Math.asin(b / r) + Math.asin(b / e.r); };
near(bend(100), 2 / 100 + 15 * Math.PI / 64 * 4 / 1e4 / 1, .0003, 'weak bending of light');
near(bend(2.61), -Math.log(2.61 / 2.598076 - 1) + Math.log(216 * (7 - 4 * Math.sqrt(3))) - Math.PI, .03, 'strong bending of light');
const aimed = b => B.send(1, -400, b, 0, 1, { far: 401, time: 1e9 }).how;
check(aimed(2.58) === 'eaten' && aimed(2.62) === 'away', 'light is eaten within 2.598 times his size');
const lap = B.send(1, 5, 0, 90, B.roundSpeed(5, 1), { laps: 3, time: 1e9 });
near(lap.min, 5, 1e-3, 'a circle stays a circle'); near(lap.T / 3, 2 * Math.PI * Math.sqrt(250), .05, 'time for a lap'); near(lap.pts[lap.pts.length - 1].own / lap.T, B.circling(5, 1), 1e-4, 'clock on a circle');
{ const q = new B.Fall(1, 5, 0, 0, 0); while (q.s[0] > 1) q.step(.001); near(q.own, 5 ** 1.5 * (Math.acos(Math.sqrt(.2)) + Math.sqrt(.16)), .003, 'own time of a fall to the edge'); }
{ const w = B.send(1, 400, 0, 90, B.roundSpeed(400, 1) * .9, { maxPeaks: 1, time: 1e9, far: 1e4, h: 20 }), a = (400 + w.min) / 2, e = (400 - w.min) / (400 + w.min); near(Math.abs(w.peaks[0].a) - 2 * Math.PI, 3 * Math.PI / (a * (1 - e * e)), .006, 'slow turning of an orbit, as for Mercury'); }
const kept = r => B.send(1, r, 0, 90, B.roundSpeed(r, 1), { laps: 15, nudge: .0005, time: 1e4 }).how === 'laps';
check(kept(3.1) && !kept(2.8), 'the last stable circle is at three times his size');
{ const f = r => B.follow(B.Fall.flash(1, r, 0, 0), { far: 6, time: 200 }).how; check(f(1.001) === 'away' && f(.999) !== 'away', 'light gets out from outside the edge only'); }

LEVELS.forEach((L, n) => {
  for (const what of ['sol', 'best']) {
    if (!L[what] || L.free) { if (what === 'sol' && !L.free) check(false, `${n + 1}. ${L.t} has no solution`); continue; }
    const sides = new Set(); let r, w;
    for (const p of L[what]) { r = play(L, p); if (L.memory) for (const q of r.ways) if (q.hit) sides.add(B.side(q)); w = L.win(r, L, sides); }
    check(w === true, `${n + 1}. ${L.t}, ${what}: ${w}`);
    if (what === 'best') check(L.cherry.ok(r, L[what].length), `${n + 1}. ${L.t}: no cherry`);
  }
  if (L.cherry) check(!!L.best, `${n + 1}. ${L.t}: cherry without a solution`);
  if (!L.free && L.dials.length) check(L.win(play(L, Object.fromEntries(L.dials.map(d => [d[0], d[4]]))), L, new Set) !== true, `${n + 1}. ${L.t} is already solved at the start`);
});
console.log(bad ? `${bad} wrong` : `All good: physics and ${LEVELS.length - 1} levels`); process.exitCode = bad ? 1 : 0;
