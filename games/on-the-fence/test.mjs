/* node games/on-the-fence/test.mjs : the field on every map has to be a valid solution. */
import { LEVELS } from './levels.js';
import { read, solved } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const M = read(L), ok = L.map.every(r => r.length === M.w) && M.sheep.length && solved(M, M.answer) && L.why; if (!ok) bad++; const u = L.unit || 1; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, 'area', M.area * u * u, 'fence', M.fence * u, '|', L.why); });
process.exit(bad ? 1 : 0);
