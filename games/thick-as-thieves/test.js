// node games/thick-as-thieves/test.js   Checks the odds and that every level can be won, but not by luck.
const E = require('./engine.js'), LEVELS = require('./levels.js'), r = Math.random;
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const src = s => Array.isArray(s) ? E.sources[s[0]](s[1]) : E.sources[s];
const N = 200000, near = (p, q) => Math.abs(p - q) < .006;

const want = {
  real: d => E.cos2(d),
  plan: d => 1 - E.gap(d, 0) / 90,
  twins: d => .5 + Math.cos(2 * d * Math.PI / 180) / 4,
};
for (const k in want) for (const [a, b] of [[0, 0], [10, 32.5], [50, 80], [100, 55], [20, 80], [170, 80]]) {
  let same = 0, A = 0, B = 0;
  for (let i = 0; i < N; i++) { const [x, y] = src(k)(a, b, r); same += x === y; A += x; B += y; }
  ok(near(same / N, want[k](a - b)) && near(A / N, .5) && near(B / N, .5), `${k} ${a}/${b}: match ${(100 * same / N).toFixed(1)}%, yes ${(100 * A / N).toFixed(1)}% and ${(100 * B / N).toFixed(1)}%`);
}
// No signalling: what Toes sees doesn't depend on Fingers' hand.
for (const a of [0, 30, 45, 90]) { let y = 0; for (let i = 0; i < N; i++) y += src('real')(a, 15, r)[1]; ok(near(y / N, .5), `Toes says yes ${(100 * y / N).toFixed(1)}% with Fingers at ${a}`); }
// The limits quoted in the texts, exactly.
const bits = n => Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (_, j) => i >> j & 1));
ok(Math.max(...bits(3).map(p => { let d = 0; for (const x of [0, 1, 2]) for (const y of [0, 1, 2]) if (x !== y) d += p[x] !== p[y]; return d / 6; })) === 2 / 3, 'best plan with A, B, C differs 2 in 3 times');
ok(Math.max(...bits(4).map(p => { let w = 0; for (const x of [0, 1]) for (const y of [0, 1]) w += E.rules.moon(x, y, p[x], p[2 + y]); return w / 4; })) === .75, 'best sun and moon plan wins 75%');
let best = 0; const p2 = (x, y, d) => x && y ? 1 - E.cos2(d) : E.cos2(d);
for (let f = 0; f < 180; f += 2.5) for (let s = 0; s < 180; s += 2.5) for (let t = 0; t < 180; t += 2.5) best = Math.max(best, (p2(0, 0, s) + p2(0, 1, t) + p2(1, 0, f - s) + p2(1, 1, f - t)) / 4);
ok(Math.abs(best - (2 + Math.SQRT2) / 4) < 1e-9, `best watches win ${(100 * best).toFixed(2)}%`);

const play = (L, s) => { const t = E.tally(L); for (let i = 0; i < L.n; i++) E.count(L, t, E.round(L, s, r)); return E.solved(L, t); };
LEVELS.forEach((L, i) => {
  if (!L.goal || !L.sol) return;
  const real = src('real'), tries = 300; let w = 0, l = 0, duds = 0;
  for (let k = 0; k < tries; k++) {
    w += play(L, { hands: L.sol, plan: L.sol, source: real });
    l += play(L, { hands: L.hands, plan: L.plan, source: real });
    if (L.pick) for (const s of L.pick.src) if (s !== 'real') duds += play(L, { hands: L.sol, source: src(s) });
  }
  ok(w / tries > .97 && (L.far || l === 0) && !duds, `${i + 1} ${L.name}: solution wins ${(100 * w / tries).toFixed(0)}%, start wins ${l}${L.pick ? ', duds win ' + duds : ''}`);
});
process.exit(bad ? 1 : 0);
