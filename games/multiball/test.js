/* node games/multiball/test.js [level]: a robot with human-like reactions plays every level, and doing nothing must not win. */
import { Table, DT, need } from './engine.js';
import { LEVELS } from './levels.js';
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const RUNS = +process.argv[3] || 16, median = a => a.sort((x, y) => x - y)[a.length >> 1];

function run(L, seed, robot) {
  const r = seeded(seed), t = new Table(L, r); t.go(); const end = 200, seen = []; let mean = 0, n = 0, late = 0;
  while (t.t < end && !t.tilt) {
    if (robot && !(Math.round(t.t / DT) % 30)) { // looks four times a second, and what it sees is a quarter second old
      seen.push({ p: t.power, z: [...t.zones] }); const s = seen.at(-2) || seen[0], old = seen.at(-9) || seen[0];
      if (t.balls.length + t.late.length < 5 && t.power < 6) t.shoot(-Math.PI / 2 + (r() - .5));
      const goal = need(L, t.t + 3), lg = x => Math.log(Math.max(x, 2)), rate = (lg(s.p) - lg(old.p)) / 2, err = lg(s.p) - lg(goal);
      const calm = L.hands && Math.abs(err) < .33;
      if (!calm) t.rods.forEach((q, i) => { const tilt = t.rods.length > 1 ? lg(s.z[i]) - lg(s.p / 3) : 0, move = 22 * err + 70 * rate + 9 * tilt; q.want = Math.max(0, Math.min(425, q.want + Math.max(-60, Math.min(60, move)) + (r() - .5) * 6)); });
    }
    t.step(); t.events.length = 0; mean += t.power; n++; if (t.held >= L.hold) return { won: true, t: t.t, mean: mean / n };
  }
  return { won: false, t: t.t, tilt: t.tilt, held: t.held, mean: mean / n };
}
function chain(L, seed, robot) {
  const r = seeded(seed), t = new Table(L, r); if (robot && L.s) t.p.filter(p => p.move).slice(0, L.s.length).forEach((p, i) => { [p.x, p.y] = L.s[i]; }); if (robot && L.sr) Object.assign(t.rails, L.sr);
  let used = 0; for (; used < L.shots && t.splits < L.goal;) {
    let a = L.aim || -Math.PI / 2; if (L.burst) a += (r() - .5) * .4; else if (robot) a = bank(L, t) + (r() - .5) * .03; else a += (r() - .5) * 2;
    t.shoot(a); used++; const e = t.t + 30; while (!t.over() && t.t < e) { t.step(); t.events.length = 0; }
  }
  const saved = t.p.filter(p => p.save && !p.dead).length; return { won: t.splits - (L.save ? L.save - saved : 0) >= L.goal && (!L.save || saved === L.save), t: t.t, used, splits: t.splits };
}
function bank(L, t) { // first aim that hits something still whole
  const off = Math.random() * 3; for (let i = 0; i < 300; i++) { const a = -.12 - ((i * .01 + off) % 2.9), q = new Table(L, () => .5); q.p.forEach((p, j) => { p.dead = t.p[j].dead; }); q.shoot(a); const b = q.balls[0]; while (!q.splits && q.balls.length && q.t < 12) q.step(); if (q.splits) { const w = new Table(L, () => .5); w.p.forEach((p, j) => { p.dead = t.p[j].dead; }); w.shoot(a + .02); while (!w.splits && w.balls.length && w.t < 12) w.step(); if (w.splits) return a + .01; } } return -1.5;
}
function half(L, seed, robot) {
  const t = new Table(L, seeded(seed)); t.go();
  if (L.trays) { t.trays = robot ? [0, 1, 1] : [2, 2, 2]; t.fill(); while (t.t < L.end && !t.tilt) t.step(); return { won: !t.tilt, t: t.t }; }
  if (!L.dark) { while (t.left > (robot ? L.stop + 1 : -1) && t.t < 99) t.step(); return { won: Math.abs(t.left - L.stop) <= L.near, t: t.t }; }
  let one = 0; while (t.t < 99) { t.step(); if (!one && t.left <= L.n / 2) one = t.t; if (robot && one && t.t > one * L.periods) break; } return { won: Math.abs(t.left - L.stop) <= L.near, t: t.t };
}
function cool(L, seed, robot) { const t = new Table(L, seeded(seed)); t.go(); while (t.t < L.end && !t.tilt) { if (robot === 'hold') t.pump = true; else if (robot) t.pump = t.temp > L.max * (t.pump ? .62 : .8); t.step(); t.events.length = 0; } return { won: !t.tilt, t: t.t, battery: t.battery }; }

const PLAY = { run, chain, half, cool }; let bad = 0; const only = +process.argv[2];
for (const [i, L] of LEVELS.entries()) {
  if ((only && only !== i + 1) || L.kind === 'fake') continue;
  const r = Array.from({ length: RUNS }, (_, k) => PLAY[L.kind](L, 1000 * i + k, true)), won = r.filter(q => q.won), idle = Array.from({ length: RUNS }, (_, k) => PLAY[L.kind](L, 1000 * i + k, false)).filter(q => q.won).length;
  const least = L.kind === 'chain' ? .5 : .7, ok = won.length >= RUNS * least && idle <= RUNS * .25; if (!ok) bad++;
  const star = won.filter(q => L.kind === 'chain' ? q.used <= L.par : L.par ? q.t <= L.par : 1).length;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `robot ${won.length}/${RUNS}, star ${star}, idle ${idle}, time ${median(r.map(q => q.t)).toFixed(0)}`, L.kind === 'run' ? `tilts ${r.filter(q => q.tilt).length} mean ${median(r.map(q => q.mean)).toFixed(0)} held ${r.filter(q => !q.won).map(q => q.held.toFixed(0))}` : L.kind === 'chain' ? `splits ${r.map(q => q.splits)}` : L.kind === 'cool' ? `battery ${r.map(q => q.battery.toFixed(0))} always on: ${Array.from({ length: RUNS }, (_, k) => cool(L, k, 'hold')).filter(q => q.won).length}` : '');
}
process.exitCode = bad ? 1 : 0;
