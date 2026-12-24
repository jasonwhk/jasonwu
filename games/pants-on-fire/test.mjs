/* node games/pants-on-fire/test.mjs : every level needs exactly one solution. */
import { LEVELS } from './levels.js';
import { solve, words } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const all = solve(L.says), ok = all.length === 1 && L.t && L.say && L.why; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, '|', all.map(w => Object.entries(w).map(([x, h]) => x + (h ? '+' : '-')).join(' ')).join(' / '), '|', Object.entries(L.says).map(([x, s]) => `${x}: ${words(s, x)}`).join(' '));
});
process.exit(bad ? 1 : 0);
