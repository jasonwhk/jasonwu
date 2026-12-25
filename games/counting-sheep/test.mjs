/* node games/counting-sheep/test.mjs : the lists against numbers worked out by hand, and no possibility twice. */
import { LEVELS } from './levels.js';
const WANT = [6, 6, 12, 8, 24, 18, 12, 10, 6, 8, 12, 20, 20, 6, 15, 8, 30, 9, 13, 15];
let bad = 0;
LEVELS.forEach((L, i) => { const n = new Set(L.all.map(String)).size, ok = n === L.all.length && n === WANT[i]; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, n, L.all.length); });
process.exit(bad ? 1 : 0);
