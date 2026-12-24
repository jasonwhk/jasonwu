/* node --experimental-default-type=module test.js: the pilot flies every level, and neither doing nothing nor the wrong wings may win (except that the first hop forgives everything). */
import { world, start, step, pilot, turn } from './engine.js';
import { LEVELS, openSky } from './levels.js';
const DT = 1 / 120; let bad = 0; const loud = process.argv[2];
function fly(L, shape, auto) { const s = start(L, world(L), shape); let log = '', c = [0, 0, 0], i = 0; while (!s.over && s.t < 240) { if (auto && i++ % 2 === 0) { c = pilot(s); if (c[2]) turn(s); } step(s, DT, c[0], c[1]); if (loud && Math.round(s.t * 120) % 60 === 0) log += `${s.t.toFixed(1)} x${s.x.toFixed(0)} y${s.y.toFixed(0)} V${s.V.toFixed(0)} al${(s.al * 57).toFixed(0)} e${s.e.toFixed(1)} leg${s.leg}${s.turn ? 'T' : ''}${s.brake > .5 ? 'B' : ''}\n`; } s.log = log; return s; }
const tell = s => `${s.over || 'timeout'} ${s.why} x${s.x.toFixed(0)}`;
LEVELS.forEach((L, i) => {
  if (loud && +loud !== i + 1) return;
  const s = fly(L, L.fit, true), idle = fly(L, L.fit, false), as = L.tune ? fly(L, {}, true) : null, eaten = s.apples.filter(o => o.got).length, ok = s.over === 'won' && eaten === s.apples.length && (idle.over !== 'won' || !i) && as?.over !== 'won'; if (!ok) bad++; if (loud) console.log(s.log);
  console.log(ok ? 'ok  ' : 'FAIL', i + 1, L.t, '|', tell(s), s.t.toFixed(0) + 's', `apples ${s.apples.map(o => +o.got).join('')} leg ${s.leg}/${L.way.length} touch ${s.touch?.toFixed(0)} at ${s.landing?.toFixed(1)} stalls ${s.stalls}`, '| idle', tell(idle), as ? '| as built ' + tell(as) : '');
});
for (let d = 0; d < 20 && !loud; d++) { const L = openSky(20000 + d), w = world(L); for (const o of L.apples) if (o[1] < w.h(o[0]) + 6) { bad++; console.log('apple in the ground', d, o); } }
process.exit(bad ? 1 : 0);
