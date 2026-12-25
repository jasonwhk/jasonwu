'use strict';
/* Checks every street, then lets a robot play each one several times. Run: node games/block-party/test.js [street] */
const E = require('./engine.js'), Streets = require('./streets.js'), DT = 1 / 60, only = +process.argv[2] || 0, RUNS = 8;
let bad = 0; const fail = (...a) => { bad++; console.log('  PROBLEM', ...a); };
const copy = S => ({ ...S, cells: new Map([...S.cells].map(([k, c]) => [k, { ...c }])), lifts: new Map(S.lifts), foes: S.foes.map(f => ({ ...f, hop: f.hop && { ...f.hop } })), hero: { ...S.hero, hop: S.hero.hop && { ...S.hero.hop } }, events: [] });

// the cost of walking to a roof; parties on the way cost extra when a hop spoils them
function plan(S, r, x, goal) {
  const { need, rule } = S.street, open = [[0, r, x]], seen = new Map([[E.key(r, x), 0]]); let first = true;
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [c, a, b] = open.shift(), k0 = E.key(a, b);
    if (!first && (goal ? k0 === goal : S.cells.get(k0).n < need)) return [c, k0]; first = false;
    for (const [i, j] of E.DIRS) { const k = E.key(a + i, b + j), q = S.cells.get(k); if (!q) continue; const d = c + 1 + (q.n === need && rule === 'undo' ? 3 : 0); if (k === goal || d < (seen.get(k) ?? 1e9)) { seen.set(k, d); open.push([d, a + i, b + j]); } }
  }
  return [0, null];
}
const missing = S => [...S.cells.values()].reduce((a, c) => a + S.street.need - c.n, 0);
function think(S, dice) {
  let best = null, top = -1e9; const at = E.where(S.hero);
  if (!S.goal || S.cells.get(S.goal).n === S.street.need) S.goal = plan(S, at.r, at.x)[1]; // keep one goal until it is reached
  for (const m of [null, ...E.DIRS]) {
    if (m && !E.leads(S, ...m)) continue; const q = copy(S), lives = q.lives; if (m) E.move(q, ...m);
    let t = 0; for (; t < .95 && q.lives === lives && q.state !== 'won'; t += DT) E.tick(q, DT);
    let v = dice() * 1.5 - (q.lives < lives ? 1000 : 0) + (q.state === 'won' ? 1e4 : 0) - missing(q) * 3 - (q.state === 'play' ? (q.cells.get(S.goal)?.n === S.street.need ? 0 : plan(q, E.where(q.hero).r, E.where(q.hero).x, S.goal)[0]) : 12) - (m ? 0 : 3);
    for (const f of q.foes) if (f.kind === 'hippo' && q.state === 'play') { const d = Math.hypot(f.r - q.hero.r, f.x - q.hero.x); if (d < 3) v -= (3 - d) * 4; }
    if (v > top) { top = v; best = m; }
  }
  return best;
}
Streets.forEach((st, i) => {
  if (only && only !== i + 1) return;
  const S = E.create(st, { seed: 1 }), cells = [...S.cells.values()], odd = (S.home.r + S.home.x) % 2;
  if (E.distances(S, S.home.r, S.home.x).size !== cells.length) fail(st.name, 'has blocks out of reach');
  for (const c of [...cells, ...S.lifts.values()]) if ((c.r + c.x) % 2 !== odd) fail(st.name, 'has something between two places at', c.r, c.x);
  for (const l of S.lifts.values()) if (!E.DIRS.some(([a, b]) => E.has(S, l.r + a, l.x + b))) fail(st.name, 'has a crane out of reach');
  if (st.hippos && !S.lifts.size) fail(st.name, 'has a hippo but no crane');
  let time = 0, lost = 0, won = 0, asleep = 0, rides = 0;
  for (let run = 1; run <= RUNS; run++) {
    const s = E.create(st, { seed: run * 7919, lives: 99 }); let d = run * 31; const dice = () => (d = d * 16807 % 2147483647) / 2147483647; let wait = 0;
    while (s.t < 240 && s.state !== 'won') { if (s.state === 'play' && !s.hero.hop && (wait -= DT) <= 0) { const m = think(s, dice); if (m) E.move(s, ...m); wait = .12; } s.events = []; E.tick(s, DT); for (const e of s.events) { if (e.type === 'goodnight') asleep++; if (e.type === 'ride') rides++; } }
    if (s.state === 'won') { won++; time += s.t; } lost += 99 - s.lives;
  }
  if (won < RUNS) fail(st.name, 'finished', won, 'of', RUNS);
  console.log(`${String(i + 1).padStart(2)} ${st.name.padEnd(17)} ${String(cells.length).padStart(2)} blocks  ${Math.round(time / (won || 1))} s  lives lost ${(lost / RUNS).toFixed(1)}  rides ${(rides / RUNS).toFixed(1)}  hippos fooled ${(asleep / RUNS).toFixed(1)}`);
});
console.log(bad ? `${bad} problems` : 'every street can be finished'); process.exit(bad ? 1 : 0);
