/* node games/ducks-in-a-row/test.mjs : prints every row; no spare egg may be a right one. */
import { LEVELS } from './levels.js';
import { row, eggs } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const r = row(L), e = eggs(L), ok = r.length === L.n && L.gaps.every(g => g < L.n) && new Set(e).size === e.length && !L.more.some(m => L.gaps.some(g => r[g] === String(m))); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, r.map((v, j) => L.gaps.includes(j) ? `[${v}]` : v).join(' '), '| eggs', e.join(' ')); });
process.exit(bad ? 1 : 0);
