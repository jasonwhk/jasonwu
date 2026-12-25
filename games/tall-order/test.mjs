/* node games/tall-order/test.mjs : the plan of every level has to fit, and claims about most and least blocks have to be true. */
import { LEVELS } from './levels.js';
import { read, solved, roof, least, sum } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const M = read(L), max = sum(roof(M)), min = least(M), ok = L.plan.every(r => r.length === M.n) && solved(M, M.sol) && Math.max(...M.sol) <= M.top && (!L.most || M.total === max) && (!L.least || M.total === min); if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, '| front', M.front.join(''), 'side', M.side.join(''), 'blocks', M.total, 'of', min, 'to', max);
});
process.exit(bad ? 1 : 0);
