'use strict';
// Looks for a way to every bowl on every day of two weeks, on the narrowest screen. Run: node games/nine-lives/test.js
const E = require('./engine.js'), DT = 1 / 60, MOVES = [null, [0, 1], [-1, 0], [1, 0], [0, -1]];
let bad = 0;
for (let day = 0; day < 14; day++) for (const start of [0, 5.3]) {
  const first = E.create(day); first.nextGuest = 1e9; first.kitten = null; first.t = start;
  let edge = [first]; const seen = new Set(), found = {};
  for (let step = 0; step < 200 && Object.keys(found).length < 5; step++) {
    const next = [];
    for (const s of edge) for (const m of MOVES) {
      const n = { ...s, cat: { ...s.cat }, fed: [...s.fed], events: [] }; if (m) E.move(n, ...m);
      for (let i = 0; i < 9 && n.state === 'play'; i++) E.tick(n, DT);
      if (n.state === 'eat') { found[n.home] ??= n.t - start; continue; } if (n.state !== 'play') continue;
      const key = step + '|' + n.cat.row + '|' + Math.round(n.cat.x * 5); if (!seen.has(key)) { seen.add(key); next.push(n); }
    }
    edge = next;
  }
  const times = E.HOMES.map((_, i) => found[i]?.toFixed(1) ?? 'none'); if (times.includes('none')) bad++;
  console.log(`week ${1 + (day / 7 | 0)} ${E.DAYS[day % 7].padEnd(9)} seconds to each bowl: ${times.join('  ')}`);
}
console.log(bad ? `${bad} runs with a bowl out of reach` : 'every bowl can be reached'); process.exit(bad ? 1 : 0);
