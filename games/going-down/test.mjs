/* node test.mjs: every guest can get home, in `best` rides. */
import { solve, press, sum } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => { const way = solve(L), ok = way?.length === L.best && !L.shut?.some(f => L.stops.includes(f)); if (!ok) bad++; let at = L.from; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `| ${way?.length} rides |`, way?.map(n => { const { to } = press(L, at, L.buttons[n]), s = sum(at, L.buttons[n], to); at = to; return s; }).join(', ')); });
process.exit(bad ? 1 : 0);
