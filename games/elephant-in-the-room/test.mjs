/* node test.mjs: every balance can be solved in `best` moves, and it stays level all the way. */
import { read, solve, moves, answer, level, write } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  let S = read(L.eq); const way = solve(S), states = [S]; for (const m of way || []) { S = moves(S).find(q => q[0] === m)[1]; states.push(S); }
  const x = answer(S), ok = way?.length === L.best && x > 0 && Number.isInteger(x) && states.every(T => level(T, x)); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `| x = ${x}, ${way?.length} moves |`, states.map(write).join('  →  '));
});
process.exit(bad ? 1 : 0);
