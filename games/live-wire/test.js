/* node test.js: lays the stored answer of every level and checks that it wins, that it fits on the spool, and that it starts unsolved. */
const Grid = require('./engine.js'), LEVELS = require('./levels.js');
let bad = 0;
const near = (name, a, b) => { const ok = Math.abs(a - b) < .01 * Math.abs(b); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, a.toFixed(3), 'expected', b); };
LEVELS.forEach((l, n) => {
  const s = new Set(l.s.flatMap(Grid.path)), old = new Set((l.old || []).flatMap(Grid.path)), no = Grid.taken(l, l.parts);
  const lies = [...s, ...old].every(k => { const [a, b, c, d] = Grid.ends(k); return !no.has(k) && c <= l.cols && d <= l.rows && a >= 0 && b >= 0; });
  const wrong = Grid.judge(l, s), ok = !wrong && lies && s.size <= l.cable && old.size <= l.cable && Grid.judge(l, old);
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', n + 1, l.t, 'cable', s.size, '/', l.cable, wrong || '', lies ? '' : 'cable where none can go');
});
const run = (parts, ...paths) => Grid.solve(parts, new Set(paths.flatMap(Grid.path)));
const S = { k: 'src', x: 0, y: 3, w: 1, v: 240 }, R = (x, y, r) => ({ k: 'res', x, y, r });
let r = run([S, R(0, 1, 20), R(1, 1, 40)], '03 01', '21 23 13');
near('series 20 + 40, amps', Math.abs(r.parts[0].i), 4);
r = run([S, R(0, 1, 120), R(0, 2, 120)], '03 01', '13 11');
near('parallel 120 and 120, amps', Math.abs(r.parts[0].i), 4);
r = run([S, { k: 'trafo', x: 0, y: 2, n: .1 }, R(1, 2, 2.4)], '03 02', '13 33 30 00 01', '11 21 22');
near('transformer, volts out', r.parts[1].v2, 24); near('amps out', r.parts[1].i2, 10); near('amps in', r.parts[1].i, 1);
process.exit(bad ? 1 : 0);
