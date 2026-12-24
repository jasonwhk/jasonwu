/* node test.mjs: measures every figure. The angles that are written down must be the real ones, and so must equal and parallel lines. */
import { angle, asked, dir } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const { p, marks, ask, ticks = [], arrows = [], corner = [], lines } = L.fig, wrong = [], len = l => Math.hypot(p[l[0]][0] - p[l[1]][0], p[l[0]][1] - p[l[1]][1]);
  for (const [v, a, b, w] of marks) if (Math.abs(angle(p[v], p[a], p[b]) - parseInt(w)) > .01) wrong.push(`${v} is ${angle(p[v], p[a], p[b]).toFixed(2)}, not ${w}`);
  for (const [v, a, b] of corner) if (Math.abs(angle(p[v], p[a], p[b]) - 90) > .01) wrong.push('no right angle');
  if (ticks.some(l => Math.abs(len(l) - len(ticks[0])) > .001)) wrong.push('sides differ'); if (arrows.length && Math.abs(dir(p[arrows[0][0]], p[arrows[0][1]]) - dir(p[arrows[1][0]], p[arrows[1][1]])) > .001) wrong.push('not parallel');
  if (lines.some(l => !p[l[0]] || !p[l[1]])) wrong.push('missing point'); const real = angle(...ask.map(n => p[n])), x = asked(L); if (Math.abs(real - x) > .01) wrong.push(`? is ${real}`); if (!L.why.includes(String(x))) wrong.push(`${x} is not in the text`);
  if (wrong.length) bad++; console.log(wrong.length ? 'FAIL' : 'ok  ', i + 1, L.t, `| ${x}°`, wrong.join(', '));
});
process.exit(bad ? 1 : 0);
