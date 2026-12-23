/* node test.js: a robot demon with slow, human-like reactions plays every level, and doing nothing must not win. */
import { House, DT, W, LOW, check, wanted, arrival, isUp, energy } from './engine.js';
import { LEVELS } from './levels.js';
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LIMIT = 240, RUNS = +process.argv[2] || 12, median = a => a.sort((x, y) => x - y)[a.length >> 1];

function play(L, seed, robot) {
  const s = new House(L, seeded(seed)), start = s.m.reduce((q, m) => q + energy(m), 0); let aim = null, rest = 0, held = 0, phase = 0, since = 0;
  while (s.t < LIMIT) {
    if (robot && L.lid === 'hand') { // squeeze, let the heat out, expand
      if (phase === 0) { s.lid.want = LOW; if (s.lid.y >= LOW - .5) { phase = 1; since = s.t; } }
      else if (phase === 1 && !L.nodoor) { s.door.want = W / 2; s.door.hold = true; if (s.t - since > 6) { phase = 2; s.door.hold = false; s.lid.want = 0; since = s.t; } }
      else if (phase === 2 && s.t - since > 4) phase = 0;
    } else if (robot && L.ajar) s.door.hold = s.m.every(m => !isUp(m));
    else if (robot && L.goal.same) s.door.hold = true;
    else if (robot && !(Math.round(s.t / DT) % 12)) { // looks 20 times a second
      if (s.full() && !L.once) s.erase();
      if (aim) { s.door.hold = true; if (aim.m.pass || s.t > aim.t + .3) { if (!aim.m.pass || s.t > aim.t + .12) { s.door.hold = false; aim = null; rest = s.t + .25; } } }
      else if (s.t > rest) for (const m of s.m) {
        const a = arrival(m); if (!a || a.t > .3 || a.t < .12 || !wanted(s, m)) continue;
        if (s.m.some(o => { if (o === m) return false; const b = arrival(o); return b && b.t < a.t + .2 && Math.abs(b.x - a.x) < s.half + 4 && !wanted(s, o); })) continue;
        aim = { m, t: s.t + a.t }; s.door.want = a.x + (s.rnd() - .5) * 16; break;
      }
    }
    s.step(); s.events.length = 0;
    const g = check(s); held = g.every(q => q.ok) && !g[0].moving && (!s.door.open || L.goal.same) ? held + DT : 0;
    if (held > .5 || (L.ajar && held)) return { won: true, t: s.t, passed: s.passed, s };
  }
  return { won: false, t: s.t, s, drift: s.m.reduce((q, m) => q + energy(m), 0) / start };
}
let bad = 0;
for (const [i, L] of LEVELS.entries()) {
  const r = Array.from({ length: RUNS }, (_, k) => play(L, 100 * i + k, true)), won = r.filter(q => q.won), idle = play(L, 7 + i, false), star = won.filter(q => q.passed <= L.par).length;
  const need = L.once ? .5 : .9, ok = won.length >= need * RUNS && !idle.won && (!L.par || star);
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, `won ${won.length}/${RUNS}`, won.length ? `time ${median(won.map(q => q.t)).toFixed(0)} s, passed ${median(won.map(q => q.passed))}, star ${star}/${won.length}` : '', idle.won ? 'IDLE WINS' : `idle energy x${idle.drift.toFixed(4)}`);
  if (!won.length) { const u = r[0].s.room(true), c = r[0].s.room(false); console.log('     ends at', u.n, u.t, u.bar, c.n, c.t, c.bar, r[0].s.lid.y); }
}
process.exit(bad ? 1 : 0);
