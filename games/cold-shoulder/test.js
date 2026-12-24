/* node games/cold-shoulder/test.js: plays the solution of every level, then counts how many other flings win.
   Add a level number to scan only that one. */
import { Sim } from './engine.js';
import { LEVELS } from './levels.js';
export const play = (L, s) => { const m = new Sim(L); let k = 0, w = s[0]?.[3] || 0, guard = 0; while (m.status === 'go' && guard++ < 480 * 40) { while (k < s.length && w <= 1e-9) { m.fling(s[k][0], s[k][1], s[k][2]); k++; w = s[k]?.[3] || 0; } w -= 1 / 480; m.step(); } return m; };
const only = +process.argv[2] || 0; let bad = 0;
for (const [i, L] of LEVELS.entries()) {
  if (L.open || (only && only !== i + 1)) continue; const m = play(L, L.s), max = L.max || 6; let more = '';
  if (L.s.length === 1 && !L.live) {
    const wins = []; let n = 0; const who = L.balls.map((b, j) => b.sling || b.load ? j : -1).filter(j => j >= 0);
    for (const j of who) for (let v = 1; v <= max; v++) for (const a of L.balls[j].dir !== undefined ? [L.balls[j].dir] : Array.from({ length: 360 }, (_, q) => q - 180)) { n++; const q = play(L, [[j, v, a]]); if (q.status === 'won') wins.push([j, v, a, q.fish]); }
    const by = {}; for (const [j, v, a, f] of wins) (by[j + '@' + v] ||= []).push(a + (f ? 'f' : '')); more = `${wins.length}/${n} ` + JSON.stringify(by).slice(0, 700);
  }
  const ok = m.status === 'won' && (!L.fish || more.includes('f')); if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, m.status, m.why, m.t.toFixed(1) + 's', L.fish ? 'fish ' + m.fish : '', more);
}
process.exit(bad ? 1 : 0);
