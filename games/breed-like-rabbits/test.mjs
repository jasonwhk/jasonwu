/* node games/breed-like-rabbits/test.mjs : best has to be the fewest matings. */
import { LEVELS } from './levels.js';
import { solve, mix, amount } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const w = solve(L), ok = w && w.length === L.best; if (!ok) bad++; const h = L.have.map(x => [...x]); for (const [a, b, o] of w || []) h.push(mix(h[a], h[b], o)); console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, w?.length, h.map(x => x.join(',')).join(' | '), '=', amount(L, L.want)); });
process.exit(bad ? 1 : 0);
