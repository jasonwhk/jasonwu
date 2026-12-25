/* node games/down-for-the-count/test.js [shift]: a robot that taps no faster than a person plays every shift, to see that it can be won. */
import { start, retry, step, tap, tilt, misty, KINDS, OUT, DT } from './engine.js';
import { LEVELS } from './levels.js';
/* It looks at the room every `lat` seconds and makes one tap. */
function robot(s, lat) {
  const me = s.me; if (me.todo.length) return; const due = [...s.empty, ...s.coins.filter(() => s.guests.every(g => g.x < .8))].map(e => ({ lane: e.lane, in: (1 - e.x) / (s.back * (1 - tilt(s) * .42)) })).filter(e => e.in > -.05).sort((a, b) => a.in - b.in);
  if (due[0] && due[0].in < lat * 2.2 + .15) { if (due[0].lane !== me.lane) return tap(s, due[0].lane); if (due[0].in < lat) { const o = want(s, me.lane); if (o > 0) tap(s, me.lane); return; } }
  let best = 0, lane = -1; for (let i = 0; i < s.L.lanes; i++) { const w = want(s, i) + (i === me.lane ? .15 : 0); if (want(s, i) > 0 && w > best) { best = w; lane = i; } } if (lane >= 0) tap(s, lane);
}
function want(s, lane) {
  const wait = s.guests.filter(g => g.lane === lane && g.mode === 'wait').sort((a, b) => b.x - a.x), sent = s.full.filter(f => f.lane === lane).length + (s.me.lane === lane && s.me.pour > 0 ? 1 : 0), g = wait[sent]; if (!g) return 0;
  const t = .13 + (1 - g.x) / OUT; if (misty(g, t) || misty(g, t - .3) || misty(g, t + .3)) return 0; return .1 + g.x * KINDS[g.kind].walk;
}
const only = +process.argv[2]; let bad = 0;
for (let i = 0; i < LEVELS.length; i++) if (!only || only === i + 1) {
  const out = []; for (const lat of [.45, .33, .25]) {
    let lost = 0, time = 0, clean = 0; const why = {}, RUNS = 20; for (let r = 0; r < RUNS; r++) { const s = start(LEVELS[i], i * 100 + r); let t = 0, n = lat, hits = 0; while (t < 400) { t += DT; if ((n -= DT) <= 0) { robot(s, lat); n = lat; } step(s); s.events.length = 0; if (s.over) { if (s.over.won) break; hits++; why[s.over.why] = (why[s.over.why] || 0) + 1; retry(s); } } if (!s.over?.won) { console.log('FAIL shift', i + 1, 'never ended'); bad++; } if (s.gone !== LEVELS[i].n) { console.log('FAIL shift', i + 1, 'lost a guest'); bad++; } lost += hits; time += t; if (!hits) clean++; }
    if (lat === .25 && !clean) { bad++; console.log('FAIL shift', i + 1, 'was never won without a mishap'); } out.push(`${lat}s: ${(time / RUNS).toFixed(0)} s, ${(lost / RUNS).toFixed(1)} lost, ${clean} clean ${JSON.stringify(why)}`);
  }
  console.log(`${i + 1} ${LEVELS[i].t}\n   ${out.join('\n   ')}`);
}
console.log(bad ? bad + ' problems' : 'all fine'); process.exit(bad ? 1 : 0);
