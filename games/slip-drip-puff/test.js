/* node --experimental-default-type=module test.js: solves every puzzle, checks par, and checks that heat is never lost or made. */
import { start, solve, DO } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const s = start(L), r = solve(s), wrong = []; if (!r) wrong.push('cannot be solved'); else if (r.moves !== L.par) wrong.push(`par is ${r.moves}, not ${L.par}`);
  if (new Set(L.map.map(m => m.length)).size > 1) wrong.push('rows differ in length'); let free = 0;
  const held = q => q.e + q.hot - q.cold - q.g.flat().filter(c => c === 'o' || c === 't').length + q.g.flat().filter(c => c === '*').length - q.g.flat().filter(c => c === '+').length, all = held(s);
  for (const a of r?.way || '') { const log = DO[a](s); for (const e of log) if (e[4]) free += e[0] === 'heat' ? 1 : e[0] === 'cool' && e[4] !== 'tulip' ? -1 : 0; if (held(s) !== all + free) { wrong.push('heat does not add up'); break; } }
  if (s.over !== 'won') wrong.push(`ended ${s.over || 'nowhere'}`); if (wrong.length) bad++; console.log(wrong.length ? 'FAIL' : 'ok  ', i + 1, L.t, '|', r?.way, '| looked at', r?.looked, wrong.join(', '));
});
process.exit(bad ? 1 : 0);
