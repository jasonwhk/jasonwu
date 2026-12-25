/* node --experimental-default-type=module test.js [level]: plays the solution of every level, and checks that doing nothing is not enough. */
import { fresh, tick, follow } from './engine.js';
import { LEVELS } from './levels.js';
const play = (L) => { const g = fresh(L), s = { i: 0, t: 0 }; while (!g.over && g.t < 3000) { follow(g, s); tick(g); g.events.length = 0; } return { g, steps: s.i }; };
const only = +process.argv[2]; let bad = 0;
LEVELS.forEach((L, i) => {
  if (only && only !== i + 1) return;
  const { g, steps } = play(L), idle = play({ ...L, sol: [] }).g.home, ok = g.home >= L.need && steps === L.sol.length && idle < L.need;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${i + 1} ${L.t}: ${g.home} of ${L.eggs} home, needs ${L.need}, ${steps} of ${L.sol.length} steps${idle ? `, ${idle} home with no jobs at all` : ''}`);
});
process.exit(bad ? 1 : 0);
