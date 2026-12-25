/* node games/x-marks-the-spot/test.mjs : exactly one place on the map may fit all clues. */
import { LEVELS } from './levels.js';
import { solve, text } from './engine.js';
let bad = 0;
LEVELS.forEach((L, i) => { const s = solve(L), ok = s.length === 1 && L.clues.every(c => solve({ ...L, clues: L.clues.filter(d => d !== c) }).length > 1); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, JSON.stringify(s), '|', L.clues.map(c => text(L, c)).join(' ; ')); });
process.exit(bad ? 1 : 0);
