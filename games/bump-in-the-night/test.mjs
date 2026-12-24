/* node games/bump-in-the-night/test.mjs  plays every level the way the hint says, and tries the obvious wrong ways too. */
import { make, pilot, STEP } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0; const check = (ok, t) => { if (!ok) { bad++; console.log('  FAILED:', t); } };
const run = (L, dial, caps, act, max = 120) => { const s = make(L, dial, caps), p = act ? act(s) : pilot(s); while (s.status === 'play' && s.t < max) { p(); s.step(); } return s; };
LEVELS.forEach((q, i) => {
  const L = q.endless ? { ...q, seed: 7 } : q, s = run(L, L.s, L.hats);
  console.log(`${i + 1}. ${L.t}: ${s.status} ${s.why || ''} after ${s.t.toFixed(1)} s, used ${(+s.used || 0).toFixed(1)}, hits ${s.hits}, stars ${s.status === 'won' ? s.stars(1) : '-'}`);
  if (L.endless) return check(s.status === 'over' && s.hits > 5, 'the pilot should ring some bells');
  check(s.status === 'won' && s.stars(1) === 3, 'the hint should win with three stars');
  if (L.puff && !L.dials) check(run(L, L.s, [], s => () => s.puff(), 40).status !== 'won', 'blowing all the time should not win');
  if (L.dials) {
    const vals = d => Array.from({ length: Math.round((d.max - d.min) / d.step) + 1 }, (_, n) => +(d.min + n * d.step).toFixed(2)), wins = [], [a, b] = L.dials; let n = 0;
    for (const x of vals(a)) for (const y of b ? vals(b) : [0]) { n++; const w = run(L, b ? { [a.key]: x, [b.key]: y } : { [a.key]: x }); if (w.status === 'won') wins.push(b ? x + '/' + y : x); }
    console.log('   wins with', wins.join(' '), `(${wins.length} of ${n})`); check(wins.length < n * .35, 'too many settings win');
    const st = L.dials.reduce((o, d) => ({ ...o, [d.key]: d.at }), {}); check(run(L, st).status !== 'won', 'the first setting should not win');
  }
  if (L.legato) check(run(L, {}, [], s => () => { s.on = true; s.want = 420 + s.t * 40; }).status === 'lost', 'creeping past the vases should break one');
  if (L.caps) check(run(L, {}, []).status === 'lost', 'without hats a vase should break');
  if (L.kind === 'pump') check(run(L, {}, [], s => () => s.crouch(Math.floor(s.t * 1.3) % 2 === 1), 60).status !== 'won', 'random pumping should not win');
});
console.log(bad ? `${bad} checks failed` : 'All good'); process.exitCode = bad ? 1 : 0;
