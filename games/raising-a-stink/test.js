// node games/raising-a-stink/test.js
// Checks that every lawn can be finished without guessing, plays lawns with hints alone, and tries the rules.
import assert from 'node:assert/strict';
import { Lawn, LAWNS, hide, fair, net } from './engine.js';

for (const [kind, size] of Object.entries(LAWNS)) {
  let tries = 0, worst = 0; const N = kind === 'meadow' ? 60 : 200;
  for (let s = 1; s <= N; s++) {
    const start = (s * 7919) % (size.w * size.h), t = performance.now(), r = hide(size, start, s * 977);
    worst = Math.max(worst, performance.now() - t); tries += r.tries;
    assert(r.fair, `${kind} ${s} needs a guess`);
    assert.equal(r.skunk.reduce((a, b) => a + b, 0), size.n);
    assert(![start, ...net(size.w, size.h)[start]].some(i => r.skunk[i]), 'the first cut opens a patch');
    // Play it only by following hints
    const L = new Lawn(kind, s * 977); if (kind !== 'daily') L.cut(start);
    for (let k = 0; L.state === 'play'; k++) {
      assert(k < 2000); const h = L.hint(); assert(h, `${kind} ${s}: no hint`);
      for (const i of h.skunks) { assert(L.skunk[i]); L.flag(i); }
      for (const i of h.safe) { assert(!L.skunk[i]); L.cut(i); }
    }
    assert.equal(L.state, 'won');
  }
  console.log(`${size.t}: ${N} lawns, all without guessing. ${(tries / N).toFixed(1)} tries each, slowest ${worst.toFixed(0)} ms`);
}

const L = new Lawn('front', 5); L.cut(33);
const bad = L.skunk.indexOf(1), good = [...L.open.keys()].find(i => !L.open[i] && !L.skunk[i]);
L.flag(good); assert.equal(L.hint().rule, 'wrong'); assert.deepEqual(L.cut(good), [], 'a marked square is not cut'); L.flag(good);
const copy = Lawn.from(JSON.parse(JSON.stringify(L))); assert.deepEqual(copy.num, L.num); assert.deepEqual(copy.open, L.open);
L.cut(bad); assert.equal(L.state, 'stink'); assert.equal(L.left, L.n - 1); L.goOn(); assert.equal(L.state, 'play');
const M = new Lawn('front', 9); M.cut(0);
const at = [...M.num.keys()].find(i => M.open[i] && M.num[i] === 1 && M.near[i].some(j => !M.open[j] && !M.skunk[j]));
assert.equal(M.around(at), null); M.flag(M.near[at].find(j => M.skunk[j])); assert(M.around(at).length > 0); assert.notEqual(M.state, 'stink');
const a = new Lawn('daily', 20261224), b = new Lawn('daily', 20261224); assert.deepEqual(a.skunk, b.skunk);
const D = Lawn.from(JSON.parse(JSON.stringify(a))); assert.equal(D.kind, 'daily'); assert.equal(D.n, LAWNS.daily.n);
assert(!fair({ w: 2, h: 2, n: 1 }, Uint8Array.from([0, 1, 0, 0]), 0), 'a pure guess is not fair');
console.log('Rules fine.');
