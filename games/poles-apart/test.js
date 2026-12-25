/* node games/poles-apart/test.js : checks the physics, plays every solution, and tries every shorter letter to confirm the star is fair. */
import { LEVELS, casesOf } from './levels.js';
import { TURNS, matrix, run, start, step, meets, chances, spot, rotate, sq, apply, PLACES, basis } from './engine.js';
let bad = 0; const say = (ok, ...a) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', ...a); };
const near = (a, b) => Math.abs(a - b) < 1e-9;
{ // every stamp keeps the total chance at 1, and the turn drawn on the globe is the turn in the numbers
  const ids = n => ['H', 'X', 'Z', 'S', 'T', 'V', 'M', 'CZ', 'H1', 'V1', ...(n > 1 ? ['H2', 'X2'] : [])];
  let ok = true; for (const n of [1, 2, 3, 4]) for (const id of ids(n)) { const U = matrix(id, n); for (let j = 0; j < 1 << n; j++) for (let k = 0; k < 1 << n; k++) { let r = 0, i = 0; for (const row of U) { r += row[j][0] * row[k][0] + row[j][1] * row[k][1]; i += row[j][0] * row[k][1] - row[j][1] * row[k][0]; } if (!near(r, j === k) || !near(i, 0)) ok = false; } }
  say(ok, 'all stamps are unitary');
  ok = true; for (const id of [...Object.keys(TURNS), 'tilt', 'spin']) for (const s of Object.values(PLACES)) { const v = 1.234, t = TURNS[id] || { axis: id === 'tilt' ? [0, 1, 0] : [0, 0, 1], turn: v }, A = spot(apply(matrix(id, 1, { v }), s)), B = rotate(spot(s), t.axis, t.turn); if (!A.every((x, i) => near(x, B[i]))) ok = false; }
  say(ok, 'turns on the globe match the arrows');
  const grover = (n, k) => chances(run(0, ['H', ...Array(k).fill(['W', 'M']).flat()], n, { kind: 'fish', secret: 1 }))[1];
  ok = true; for (const n of [2, 3, 4]) for (let k = 0; k < 6; k++) if (!near(grover(n, k), Math.sin((2 * k + 1) * Math.asin(2 ** (-n / 2))) ** 2)) ok = false;
  say(ok, 'search matches the textbook formula; 8 igloos', [1, 2, 3].map(k => grover(3, k).toFixed(3)).join(' '), '; 16', [1, 2, 3, 4].map(k => grover(4, k).toFixed(3)).join(' '));
}
for (const [i, L] of LEVELS.entries()) {
  const cases = casesOf(L), v = (L.v || 0) * Math.PI / 180, o = c => ({ kind: L.walrus, secret: c.secret, v });
  const wins = ids => cases.every(c => meets(run(c.start, ids.filter(Boolean), L.n, o(c)), c.goal));
  const sol = L.slider ? L.slots : L.sol, used = sol.filter((s, k) => s && !L.slots[k]), left = { ...L.hand }; used.forEach(s => left[s]--);
  let ok = sol.length === L.slots.length && Object.values(left).every(x => x >= 0) && wins(sol) && !wins(L.slots.map(s => L.slider ? s : s));
  if (L.slider) ok = wins(L.slots) && !cases.every(c => meets(run(c.start, L.slots, L.n, { v: 0 }), c.goal));
  // breadth first over every way to fill the places
  let least = Infinity, count = 0; const best = [];
  if (!L.slider) {
    const go = (k, worlds, hand, m, path) => {
      if (m > L.par + 1) return;
      if (k === L.slots.length) { if (worlds.every((w, c) => meets(w, cases[c].goal))) { if (m < least) { least = m; best.length = 0; } if (m === least) best.push(path.join(' ')); count++; } return; }
      const put = (id, h, d) => go(k + 1, worlds.map((w, c) => step(w, id, L.n, o(cases[c]))), h, m + d, [...path, id]);
      if (L.slots[k]) return put(L.slots[k], hand, 0);
      for (const id in hand) if (hand[id]) put(id, { ...hand, [id]: hand[id] - 1 }, 1);
      if (L.slots.some(Boolean)) go(k + 1, worlds, hand, m, [...path, '-']); else go(L.slots.length, worlds, hand, m, path);
    };
    go(0, cases.map(c => start(c.start, L.n)), L.hand, 0, []);
    ok = ok && least === L.par;
  }
  say(ok, i + 1, L.t, L.slider ? '' : `par ${L.par}, least ${least}, ${count} ways; ${[...new Set(best)].slice(0, 6).join(' | ')}`);
}
process.exit(bad ? 1 : 0);
