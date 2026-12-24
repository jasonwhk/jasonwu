/* node test.mjs: every table can be served, and the cook allows no more cuts than needed. */
import { PIE, plan, want, text } from './engine.js';
import { LEVELS, read } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => { const w = L.want.map(read).map(want), cuts = plan(Array(L.pies).fill(PIE), w, L.knives, 7), ok = cuts?.length === L.cuts && w.every(Number.isInteger); if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `| cuts ${L.cuts}, needs ${cuts?.length}`, cuts?.map(c => `${text(c[0])} in ${c[1]}`).join(', '), '| left', text(L.pies * PIE - w.reduce((a, b) => a + b))); });
process.exit(bad ? 1 : 0);
