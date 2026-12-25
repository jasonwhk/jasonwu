/* node games/strings-attached/test.js : a robot solves every level, and checks the rules of the real particles */
import { parse, white, thirds, charge, name, solveBunch, solveThrows, Moor, Pot, hold, HILL, STABLE } from './engine.js';
import { LEVELS, FREE } from './levels.js';
let bad = 0; const ok = (t, v, more = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', t, more); }, DT = 1 / 120;

for (const [s, n, q] of [['ru gu bd', 'Proton', '+1'], ['ru gd bd', 'Neutron', '0'], ['ru gu bu', 'Delta ++', '+2'], ['rd gd bd', 'Delta −', '−1'], ['ru ~rd', 'Pion +', '+1'], ['rd ~ru', 'Pion −', '−1'], ['ru ~ru', 'Pion 0', '0'], ['~ru ~gu ~bd', 'Antiproton', '−1'], ['~ru ~gd ~bd', 'Antineutron', '0']]) { const p = parse(s); ok(n, white(p) && name(p) === n && charge(thirds(p)) === q, charge(thirds(p))); }
ok('two different colours are not white', !white(parse('ru gu')) && !white(parse('ru')) && !white(parse('ru ~gu')) && !white(parse('ru ru gu')));

/* Each act takes one lamb of a given kind and yanks it or carries it */
function yank(m, q) { m.grab(q); const h = m.herd(q), n = m.snaps, x = q.x < 5 ? 9.3 : .7, y = h.y < 6.6 ? (m.L.hedge ? h.y : 11) : (m.L.hedge ? h.y : 2); for (let i = 0; i < 400 && m.snaps === n; i++) { m.to(x, y); m.step(DT); } m.drop(); for (let i = 0; i < 160; i++) m.step(DT); return m.snaps > n; }
function carry(m, q, to, v = 1.8) { m.grab(q); const n = m.snaps, j = m.joins; for (let i = 0; i < 2400 && m.held && m.joins === j; i++) { const [x, y] = to(), d = Math.hypot(x - m.aim[0], y - m.aim[1]); if (d < .05 && i > 1200) break; const s = Math.min(d, v * DT); if (d > .001) m.to(m.aim[0] + (x - m.aim[0]) / d * s, m.aim[1] + (y - m.aim[1]) / d * s); m.step(DT); } m.drop(); for (let i = 0; i < 160; i++) m.step(DT); return m.snaps === n; }
const lamb = (m, herd, f, a = false) => m.herds.find(h => name(h.q) === herd).q.find(q => q.f === f && q.a === a);
const PULL = {
  'Just one, please': m => yank(m, m.lambs[0]),
  'Easy does it': m => carry(m, m.lambs[0], () => [5, 3.2]),
  'Lambs from nowhere': m => { for (let i = 0; i < 9 && !m.done(); i++) yank(m, m.lambs[i % m.lambs.length]); return true; },
  'Change of sheep': m => yank(m, lamb(m, 'Proton', 'u')),
  'Put it back': m => { const p = lamb(m, 'Neutron', 'd'); return carry(m, lamb(m, 'Pion +', 'd', true), () => [p.x, p.y]); },
  'The pion post': m => { yank(m, lamb(m, 'Proton', 'u')); const n = m.herds.find(h => h.side === 1).q.find(q => q.f === 'd'); return carry(m, lamb(m, 'Pion +', 'd', true), () => [n.x, n.y]); },
};
LEVELS.forEach((L, i) => {
  const t = `${i + 1} ${L.t}`;
  if (L.kind === 'bunch') { const q = parse(L.lambs), s = solveBunch(q, L.loose ? null : L.orders); ok(t, s, s && s.map(b => name(b)).join(', ')); }
  if (L.kind === 'throw') { const s = solveThrows(L); ok(t, s && s.length <= L.max && s.length > 1, s ? `${s.length} throws of ${L.max}` : ''); }
  if (L.kind === 'pull') { const m = new Moor(L), did = PULL[L.t](m); ok(t, did && m.done(), `${m.herds.map(h => name(h.q))} snaps ${m.snaps} joins ${m.joins} ${m.t.toFixed(1)} s`); ok('   colour stays white, charge stays', m.herds.every(h => white(h.q)) && thirds(m.lambs) === thirds(new Moor(L).lambs)); const idle = new Moor(L); for (let k = 0; k < 600; k++) idle.step(DT); ok('   not won by waiting', !idle.done()); }
  if (L.kind === 'pot') { const run = (s, f = 1) => { const p = new Pot(L); for (const [n, a, b, wait = 0] of s) { const b0 = p.b.find(q => q.id === n); let w = wait; while (w > 0) { p.step(DT); w -= DT; } const v = Math.hypot(a, b), k = L.max / v * f; p.fling(b0, a * k, b * k); if (s.at(-1)[0] === n) for (let k = 0; k < 900 && !p.done(); k++) p.step(DT); else for (let k = 0; k < 240 && !p.events.some(e => e.type === 'stick'); k++) p.step(DT); } return p; }; const p = run(L.s); ok(t, p.done(), p.b.map(b => `${b.Z},${b.N}`).join(' ')); if (L.goal !== 'Deuterium') ok('   too slow does not work', !run(L.s, .4).done()); }
  if (L.kind === 'glue') ok(t, L.stages.every(([Z]) => hold(Z, 0) === 'push' && hold(Z, STABLE[Z][0]) === 'ok' && hold(Z, 160) === 'spill'));
  if (L.kind === 'hill') ok(t, L.quiz.every(q => q.ans === 'leave' ? HILL.every(h => h[1] <= q.B + .01) : q.to.every(p => p[1] > q.B)));
});
{ const m = new Moor(FREE); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 300; k++) { const q = m.lambs[rnd() * m.lambs.length | 0]; m.grab(q); m.to(rnd() * 10, 2 + rnd() * 9); for (let i = 0; i < 30; i++) m.step(DT); m.drop(); } ok('open moor: 300 random tugs', m.herds.every(h => white(h.q) && h.q.length < 4) && m.lambs.every(q => isFinite(q.x + q.y)) && thirds(m.lambs) === 3, `${m.lambs.length} lambs`); }
process.exitCode = bad ? 1 : 0;
