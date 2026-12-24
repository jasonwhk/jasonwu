/* node test.mjs: every level has a right answer that is not everything, and long runs agree with the odds. */
import { answers, setup, draw } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const a = answers(L), S = setup(L, L.dial ? a[0] : undefined), n = 200000, hits = S.odds.map(() => 0); for (let j = 0; j < n; j++) draw(S).hit.forEach((h, q) => { if (h) hits[q]++; });
  const far = S.odds.some((p, q) => Math.abs(hits[q] / n - p) > .006), ok = a.length > 0 && (L.dial ? !a.includes(L.dial.at) : a.length === 1) && !far; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, L.dial ? `| dial ${a.join(' or ')}` : `| hamster ${a[0] + 1}`, '|', S.odds.map(p => (p * 100).toFixed(1) + '%').join('  '));
});
process.exit(bad ? 1 : 0);
