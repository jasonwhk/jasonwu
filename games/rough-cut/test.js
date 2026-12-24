// node games/rough-cut/test.js : checks the cutting, then lets a simple pilot play.
import { newGame, step, cutRock, makeRock, near, KINDS, kindsFor } from './engine.js';
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL', what); } };

for (let i = 0; i < 4000; i++) {
  const rock = makeRock('agate', 46, { x: 0, y: 0 }), a = Math.random() * 7;
  const { parts } = cutRock(rock, a, (Math.random() - .5) * 80, (Math.random() - .5) * 80);
  check(Math.abs(parts[0].area + parts[1].area - rock.area) < 1e-6 * rock.area, 'the pieces add up to the rock');
  check(Math.min(parts[0].area, parts[1].area) > rock.area * .12, 'no crumbs');
  for (const p of parts) for (const q of cutRock(p, a + 1, 0, 0).parts) check(q.area > 300 && q.poly.length > 2, 'second cuts are real pieces');
}
for (let w = 1; w < 60; w++) check(kindsFor(w).every(k => KINDS[k]), 'wave ' + w + ' has stones');

function play(w, h, seconds) {
  const g = newGame(w, h), dt = 1 / 60;
  const seen = {};
  for (let t = 0; t < seconds && !g.over; t += dt) {
    const input = {}, s = g.ship;
    if (s) {
      const list = [...g.rocks, ...(g.bird ? [{ ...g.bird, vx: 0, vy: 0, r: 15 }] : [])].map(r => ({ r, dx: near(r.x - s.x, w), dy: near(r.y - s.y, h) }));
      list.forEach(o => { o.d = Math.hypot(o.dx, o.dy) - o.r.r; });
      list.sort((p, q) => p.d - q.d);
      const n = list[0];
      if (n) {
        const lead = (n.d + n.r.r) / 440;
        input.aim = Math.atan2(n.dy + (n.r.vy - s.vy * .6) * lead, n.dx + (n.r.vx - s.vx * .6) * lead);
        input.fire = Math.abs(near(input.aim - s.a, Math.PI * 2)) < .12;
        input.jump = n.d < 14;
      }
    }
    step(g, input, dt);
    for (const e of g.ev.splice(0)) seen[e.type] = (seen[e.type] || 0) + 1;
    check(g.rocks.every(r => Number.isFinite(r.x + r.y + r.a) && r.area > 0), 'rocks stay real');
    check(g.rocks.length < 80, 'the sky does not overflow');
    if (bad > 5) break;
  }
  return { wave: g.wave, score: g.score, gems: g.gemCount, t: g.t, seen };
}
for (const [name, w, h] of [['phone', 420, 620], ['desktop', 930, 560]]) {
  const runs = Array.from({ length: 16 }, () => play(w, h, 600)), by = k => runs.map(r => r[k]).sort((a, b) => a - b);
  console.log(name, ['wave', 'score', 'gems', 't'].map(k => `${k} ${Math.round(by(k)[2])}/${Math.round(by(k)[8])}/${Math.round(by(k)[14])}`).join('  '), JSON.stringify(runs[0].seen));
  check(by('wave')[8] >= 3, 'the pilot gets past the first waves on a ' + name);
}
console.log(bad ? bad + ' problems' : 'All good');
process.exit(bad ? 1 : 0);
