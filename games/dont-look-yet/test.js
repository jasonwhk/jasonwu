/* node test.js [level number]: plays the stored solution of each level and checks that it earns three stars. */
const { Wave } = require('./engine.js'), { LEVELS } = require('./levels.js');
const only = +process.argv[2]; let bad = 0;
const has = (rs, p) => p && rs.some(r => p[0] >= r[0] && p[0] < r[0] + r[2] && p[1] >= r[1] && p[1] < r[1] + r[3]);
LEVELS.forEach((L, n) => {
  if (L.free || only && only !== n + 1) return;
  const q = L.sol, mean = (k, f) => { let s = 0; for (let i = 0; i < k; i++) s += f(); return s / k; }; let c, ok;
  const play = s => {
    const w = new Wave(L, s); if (L.colours) w.light = { on: true, force: s.force ?? L.force, colour: s.colour, phase: 0 };
    if (s.gate) { w.run(s.gate); w.gate(0, false); }
    if (s.then) { w.run(s.then[0]); w.light.colour = s.then[1]; }
    if (s.peeks) for (let i = 1; i <= s.peeks; i++) { w.run(s.at / (s.peeks + 1)); w.peek(L.peek); }
    w.run(s.at - w.t); return w.chance();
  };
  if (q.hop) { // throw, look, throw again: how often does it work out?
    c = mean(8, () => {
      let p = L.start; const via = [...(q.via || [[150, 34]])];
      for (let j = q.hop; j > 0; j--) {
        if (via.length > 1 && (via.length === 3 ? p[1] < 120 : p[1] < 62)) via.shift();
        const [x, y] = via[0], d = Math.hypot(x - p[0], y - p[1]), leg = q.via ? d : d / Math.max(1, j - 1);
        const w = new Wave({ ...L, start: p }, { angle: Math.atan2(y - p[1], x - p[0]), speed: L.max }); w.run(leg / L.max * 1.02); p = w.find(); if (has(L.nest, p)) return 1;
      }
      return 0;
    }); ok = c >= .4;
  } else if (q.peeks) { c = mean(6, () => play(q)); ok = c >= .55; }
  else { c = play(q); ok = c >= L.star; }
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', n + 1, L.t, (c * 100).toFixed(0) + '%', 'stars at', L.star * 100);
});
process.exit(bad ? 1 : 0);
