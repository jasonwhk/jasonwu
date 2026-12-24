/* node test.mjs: every level can be won, never by pressing Go straight away. */
import { solutions, ride, write } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => { const s = solutions(L), start = Object.fromEntries(Object.entries(L.dials).map(([k, q]) => [k, q.at])), ok = s.length > 0 && !ride(L, start).ok; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `| ${s.length} answers:`, s.slice(0, 3).map(p => write(L, p)).join('  or  ')); });
process.exit(bad ? 1 : 0);
