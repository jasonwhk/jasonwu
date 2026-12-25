/* node games/drink-like-a-fish/test.mjs : checks that every level can be solved and that best is the fewest moves. */
import { LEVELS } from './levels.js';
import { solve } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const w = solve(L), ok = w && w.length === L.best && L.why; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, w?.length, w?.map(m => m.join('>')).join(' ')); });
process.exit(bad ? 1 : 0);
