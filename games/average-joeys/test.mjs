/* node games/average-joeys/test.mjs : every level needs a solution, and it must not be solved from the start. */
import { LEVELS } from './levels.js';
import { solve, solved } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const s = solve(L), ok = s.length && !solved(L, L.v.map(h => h ?? 0)); if (!ok) bad++; const u = [...new Set(s.map(v => [...v].sort((a, b) => a - b).join(' ')))]; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, u.length, u.slice(0, 5).join(' | ')); });
process.exit(bad ? 1 : 0);
