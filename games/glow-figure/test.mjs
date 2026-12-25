/* node games/glow-figure/test.mjs : every level needs exactly one pattern of lights. */
import { LEVELS } from './levels.js';
import { ways, tap, start } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const w = ways(L), s = w[0]?.reduce((t, n, j) => tap(L, t, j, n), start(L)), ok = w.length === 1 && (L.ask !== 'most' || ![...Array(4)].some((_, d) => ways({ ...L, want: L.want + d + 1 }).length)); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, L.want, 'lights', s?.join(' '), 'taps', w.map(q => q.join('')).join(' ')); });
process.exit(bad ? 1 : 0);
