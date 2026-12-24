/* node test.mjs: every table can be packed in exactly one way. */
import { read, solve } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => { const P = read(L), n = solve(P).length, even = L.map.every(r => r.trim().split(/\s+/).length === P.w), ok = n === 1 && even; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `| ${P.w} x ${P.h}, ${P.cats.length} cats`, n === 1 ? '' : `${n} ways`); });
process.exit(bad ? 1 : 0);
