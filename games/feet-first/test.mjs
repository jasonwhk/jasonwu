/* node games/feet-first/test.mjs: plays every level with the pilot, checks that doing nothing does not win, and that slow reactions still do on the wire. */
import { make, pilot, STEP, wrap } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
const play = (sim, act, late = 0) => { let n = 0; const every = Math.round((1 / 60 + late) / STEP); while (sim.status === 'go' && sim.t < 90) { if (act && n++ % every === 0) act(); sim.step(); } return sim; };
for (const [i, L] of LEVELS.entries()) {
  const pole = L.picks ? 'low' : undefined, s = make(L, pole), ok1 = play(s, pilot(s)), idle = play(make(L, L.picks ? 'long' : pole));
  let ok, more = '';
  if (L.endless) { ok = s.x > 60; more = 'walked ' + s.x.toFixed(0); }
  else ok = s.status === 'won' && idle.status !== 'won' && s.stars() === 3;
  if (L.kind === 'wire') {
    more += ` tilt ${s.top.toFixed(0)}`;
    for (const late of [.15, .25, .35]) { const q = make(L, pole); play(q, pilot(q), late); more += ` | ${late}s late: ${q.status} ${q.x.toFixed(0)}m ${q.top.toFixed(0)}`; }
    if (L.picks) for (const p of L.picks) { const q = make(L, p); play(q, pilot(q), .25); more += ` | ${p}: ${q.status} at ${q.x.toFixed(0)}`; if ((q.status === 'won') !== (p === 'low')) ok = false; }
  } else if (L.kind === 'turn') more = `err ${s.err.toFixed(0)} moves ${s.moves}`;
  else more = `err ${s.err.map(e => e.toFixed(0))} top speed ${(s.peak / 360).toFixed(2)}/s, sweep ${(L.mom / L.in - L.mom / L.out).toFixed(0)}`;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, s.status, s.why || '', `${s.t.toFixed(1)}s`, `${s.stars()} stars,`, 'idle', idle.status, more);
}
process.exit(bad ? 1 : 0);
