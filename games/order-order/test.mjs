/* node games/order-order/test.mjs : every level needs a solution, and brackets must really be needed where they are allowed. */
import { LEVELS } from './levels.js';
import { solve, signs, tokens } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const s = solve(L), ok = s.length && signs(L).length === L.n.length - 1 && (!L.br || s[0].br.length === L.br); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, L.want, '|', s.length, s.slice(0, 5).map(q => tokens(L.n, q.ops, q.br).join(' ')).join(' | ')); });
process.exit(bad ? 1 : 0);
