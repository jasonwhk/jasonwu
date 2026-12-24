/* node --experimental-default-type=module test.js: three made-up players try every opponent. Beginners should win the first match, and it should get harder from there. */
import { Match, RIVALS, predict, LINE, STEP, W, R } from './engine.js';
const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* Pass an opponent's id to try only that one */
const only = process.argv[2];
const PEOPLE = { beginner: { v: 11, err: 1.05, slow: .34 }, fair: { v: 16, err: .78, slow: .26 }, good: { v: 24, err: .56, slow: .2 } }, N = 120; let bad = 0; const table = {};
for (const [who, h] of Object.entries(PEOPLE)) for (const r of RIVALS) {
  if (only && r.id !== only) continue;
  let won = 0, time = 0, hits = 0, far = 0;
  for (let n = 0; n < N; n++) {
    const rnd = seeded(n * 97 + 5), m = new Match({ rival: r, rnd }); let wait = 0, seen = null, g = 0; m.p[0].top = h.v;
    while (m.over === null && m.t < 900) {
      const b = m.balls.filter(b => b.vy > 0 && !b.held).sort((a, b) => b.y - a.y)[0], key = b && m.state === 'rally' ? b.by + ':' + m.hits : null; if (key !== seen) { seen = key; wait = h.slow; g = (rnd() + rnd() + rnd() - 1.5) * 1.15; }
      /* people do not foresee a swerve or see through a cloud, so they correct late */
      if (key && (wait -= STEP) < 0 && !(r.dark && b.y < 10.6)) m.p[0].want = predict({ ...b, c: b.c * .6 }, LINE[0]) + g * h.err * Math.pow(b.s / 10, 1.35) + Math.sin(m.hits * 2.4) * .7;
      m.step(STEP); for (const q of m.balls) if (!(q.x > -.01 && q.x < W + .01) || Number.isNaN(q.y)) far++; for (const e of m.events) if (e.type === 'point') hits += e.hits; m.events.length = 0;
    }
    if (m.over === null || far) bad++; won += m.over === 0; time += m.t;
  }
  (table[r.id] ||= {})[who] = `${Math.round(won / N * 100)}% ${Math.round(time / N)}s`; (table[r.id].w ||= []).push(won / N);
}
for (const [id, t] of Object.entries(table)) console.log(id.padEnd(8), 'beginner', t.beginner.padEnd(10), 'fair', t.fair.padEnd(10), 'good', t.good);
const { doris, frieda } = table;
if (doris?.w[0] < .6 || frieda?.w[2] < .4 || frieda?.w[0] > .35 || bad) { console.log('FAIL', bad); process.exit(1); }
