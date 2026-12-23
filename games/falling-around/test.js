/* node test.js: flies the stored solution of every mission, and checks that doing nothing does not win. */
const Orbit = require('./engine.js'), { LEVELS } = require('./levels.js');
let bad = 0;
for (const [i, L] of LEVELS.entries()) {
  if (L.goal.kind === 'free') continue;
  const fly = sol => { const s = new Orbit.Sim(L); for (const [w, d] of sol) { s.advance(w); s.burn(d); s.settle(); } if (s.status === 'fly') s.advance(130); return s; };
  const s = fly(L.sol), idle = fly([]), used = L.sol.reduce((a, q) => a + Math.abs(q[1]), 0), ok = s.status === 'won' && idle.status !== 'won' && used < L.fuel;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, s.status, s.why, 'idle', idle.status, 'fuel', used.toFixed(3), '/', L.fuel, 't', s.s.t.toFixed(1), 'g', s.peak.toFixed(1));
}
process.exit(bad ? 1 : 0);
