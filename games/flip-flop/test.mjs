/* node test.mjs: every beach can be solved, in as many moves as `best` says. */
import { solve, trouble } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => { const way = solve(L), ok = way?.length === L.best && [...L.shoes, ...L.prints].every(s => !trouble(L, s)); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, '|', way?.map(n => L.tools[n].k + n).join(' ')); });
process.exit(bad ? 1 : 0);
