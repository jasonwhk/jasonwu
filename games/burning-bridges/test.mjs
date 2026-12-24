/* node test.mjs: every map has a way to burn all the bridges. Also says where one can start and how often a careless fox gets stuck. */
import { read, answers, walk, open, won } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0;
LEVELS.forEach((L, i) => {
  const P = read(L), a = answers(P)[0], signs = P.names.map(n => n + P.bridges.reduce((s, b) => s + (b.a === n) + (b.b === n), 0)).join(' '); if (!a) bad++; let stuck = 0;
  if (a) { const Q = { ...P, bridges: [...P.bridges, ...a.build.map(b => ({ a: b[0], b: b[1] }))] }; for (let n = 0; n < 300; n++) { let at = a.at; const burnt = new Set(); for (let s = 0; s < 80 && !won(Q, burnt, at); s++) { const o = open(Q, burnt, at); if (!o.length) break; const [b, to] = o[Math.random() * o.length | 0]; if (!Q.bridges[b].stone) burnt.add(b); at = to; } if (!won(Q, burnt, at)) stuck++; } }
  console.log(a ? 'ok  ' : 'FAIL', i + 1, L.t, '|', signs, '| starts', P.start || P.names.filter(n => answers({ ...P, start: n }).length).join(''), '| build', a?.build.join(' ') || '-', `| stuck ${Math.round(stuck / 3)}%`);
});
process.exit(bad ? 1 : 0);
