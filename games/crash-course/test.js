/* node test.js: checks the collisions, the books, the peak and both bump hunts. */
const Lab = require('./engine.js'), { LEVELS } = require('./levels.js'), { P, ALBUM } = require('./particles.js');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t); };
const near = (a, b, e) => Math.abs(a - b) < e, level = k => LEVELS.filter(l => l.k === k);
for (const L of LEVELS) for (const r of L.rounds || []) if (r.seed) { const o = L.k === 'id' ? { lo: 10, hi: 30, gap: r.gap || .5, curve: 20 } : L.k === 'jets' ? { lo: 32, hi: 70, gap: .95, curve: L.curve } : { lo: 18, hi: 60, gap: .8, curve: L.curve }; ok(Math.hypot(...Lab.sum(Lab.spread(Lab.balanced(r.ids, r.seed, o), r.seed))) < .1, `${L.t}: ${r.ids.join(' ')} cancels`); }
/* minus turns to its left, plus to its right, as seen from the middle (y points down) */
for (const id of ['e-', 'mu+']) { const [x, y] = Lab.at(Lab.path({ id, p: 20, phi: 0 }, 20), .4); ok(P[id].q < 0 ? y < 0 : y > 0, `${id} turns the right way`); }
for (const L of level('rules')) for (const r of L.rounds) {
  const left = Lab.broken(r.from, [...r.to, ...r.ans]).filter(k => k !== 'm'); ok(!left.length, `${L.t}: ${r.from.join(' + ')} > ${[...r.to, ...r.ans].join(' + ')}`);
  const all = r.ans.length === 1 ? r.pick.map(p => [p]) : r.pick.flatMap((p, i) => r.pick.slice(i).map(q => [p, q])), fit = all.filter(a => !Lab.broken(r.from, [...r.to, ...a]).some(k => L.books.includes(k))); ok(fit.length === 1, `  only one answer (${fit.join(' / ')})`);
}
ok(level('fakes')[0].list.map(([a, b]) => +!Lab.broken(a, b).length).join('') === '10010101', 'fakes are fakes');
for (const r of level('pair')[0].rounds) { const a = [...Lab.decay(r.z, P.Z.m, r.q, r.dir, r.th), ...r.rest], hits = []; a.forEach((x, i) => a.slice(i + 1).forEach(y => { const m = Lab.mass([x, y]); if (P[x.id].q + P[y.id].q === 0 && near(m, P.Z.m, 6)) hits.push(m); })); ok(hits.length === 1 && near(hits[0], P.Z.m, .1) && Math.hypot(...Lab.sum(a)) < .3, `one pair weighs ${hits.map(h => h.toFixed(2))}`); }
let top = 0; for (let e = 86; e < 96; e += .01) if (Lab.peak(e) > Lab.peak(top || 86)) top = e; ok(near(top, 91.19, .05), `the peak is at ${top.toFixed(2)}`);
for (const [E, id] of [[.2, 'e-'], [.22, 'mu-'], [161, 'W-'], [217, 'Z'], [346, 't']]) ok(Lab.heaviest(E).ids[0] === id, `${E} GeV pays for ${id}`);
const hunt = (B, runs, cut, at) => { let n = 0; for (let i = 1; i <= runs; i++) for (const [m, c] of Lab.photons(B, i)) if (c >= cut && Math.abs(m - at) < B.w / 2) n++; return Lab.sigma(n, Lab.expected(B, runs, cut, at - B.w / 2, at + B.w / 2)); };
const [luck, higgs] = level('bump').map(l => l.B);
ok(hunt(luck, 2, 0, 750) > 3.5 && hunt(luck, 6, 0, 750) < 2, `luck fades: ${[1, 2, 3, 4, 5, 6, 7, 8].map(n => hunt(luck, n, 0, 750).toFixed(1)).join(' ')}`);
ok(hunt(higgs, 7, .33, 125) >= 5 && hunt(higgs, 6, 0, 125) < 5, `the Higgs grows: ${[2, 4, 6, 8, 10, 12].map(n => hunt(higgs, n, .33, 125).toFixed(1)).join(' ')}, without a cut ${hunt(higgs, 12, 0, 125).toFixed(1)}`);
{ let most = 0; for (let a = 102.5; a < 158; a += .5) if (Math.abs(a - 125) > 6) for (let c = 0; c <= .45; c += .03) most = Math.max(most, hunt(higgs, 12, c, a)); ok(most < 5, `nothing else reaches five sigma (${most.toFixed(1)})`); }
{ const got = LEVELS.flatMap(l => l.give); ok(ALBUM.every(id => got.filter(g => g === id).length === 1), 'every sticker can be won once'); }
process.exit(bad ? 1 : 0);
