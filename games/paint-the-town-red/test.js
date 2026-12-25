/* node games/paint-the-town-red/test.js [games per street] [first street] [last street]: checks every street, then lets a careful robot play them all to see that they can be won. */
import { Game, DIRS, W, H, at, xOf, yOf, RED } from './engine.js';
import { STREETS } from './levels.js';
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
for (const { name, map, crew } of STREETS) {
  if (map.length !== H || map.some(r => r.length !== W)) fail(name, 'size', map.map(r => r.length).join()); const get = (x, y) => map[y]?.[x] ?? '#', dry = (x, y) => !'#o~'.includes(get(x, y));
  const seen = new Set(), q = [[0, 0]]; if (map[0][0] !== 'S') fail(name, 'start'); while (q.length) { const [x, y] = q.pop(); if (seen.has(at(x, y)) || !dry(x, y)) continue; seen.add(at(x, y)); for (const [a, b] of DIRS) q.push([x + a, y + b]); }
  map.forEach((r, y) => [...r].forEach((c, x) => { if (dry(x, y) && !seen.has(at(x, y))) fail(name, 'cannot walk to', x, y);
    if (c === '#') { let ok = false; for (const [a, b] of DIRS) { const u = x + a, v = y + b; if (dry(u, v)) ok = true; else if (get(u, v) === '~') for (const [c, d] of DIRS) for (let i = 1; i <= 2; i++) { const t = get(u + c * i, v + d * i); if ('#o'.includes(t)) break; if (t !== '~') ok = true; } } if (!ok) fail(name, 'cannot paint', x, y); } }));
  if ([...crew].filter(c => c === 'P').length !== map.join('').split('P').length - 1) fail(name, 'peacocks');
}
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function robot(g) {
  const m = g.me, x = Math.round(m.x), y = Math.round(m.y), off = new Set(); for (const e of g.crew) if (e.kind !== 'P' && e.mode !== 'bath') { for (const [u, v] of [[e.x, e.y], [e.tx, e.ty]]) { off.add(at(Math.round(u), Math.round(v))); for (const [a, b] of DIRS) { const p = Math.round(u) + a, q = Math.round(v) + b; if (p >= 0 && q >= 0 && p < W && q < H) off.add(at(p, q)); } } }
  const plan = g.think(m, off); let go = plan.go;
  if (go === null && off.has(at(x, y)) && !plan.drop) { const D = g.danger(); go = [0, 1, 2, 3].filter(d => g.open(x + DIRS[d][0], y + DIRS[d][1]) && !D.has(at(x + DIRS[d][0], y + DIRS[d][1]))).sort((a, b) => off.has(at(x + DIRS[a][0], y + DIRS[a][1])) - off.has(at(x + DIRS[b][0], y + DIRS[b][1])))[0] ?? null; }
  if (plan.drop) g.drop(); if (go === null) { const a = x - m.x, b = y - m.y; go = Math.abs(a) > .06 ? (a > 0 ? 0 : 2) : Math.abs(b) > .06 ? (b > 0 ? 1 : 3) : null; } m.hold = go; m.hold2 = null;
}
if (globalThis.process?.argv[1]?.endsWith('test.js')) {
  const many = +process.argv[2] || 12, from = +process.argv[3] || 1, to = +process.argv[4] || STREETS.length; let total = 0;
  for (let n = from; n <= to; n++) {
    let won = 0, time = 0, lost = {}; for (let i = 0; i < many; i++) { const g = new Game({ street: n, random: seeded(n * 1000 + i) }); let t = 0; while (g.state !== 'over' && g.state !== 'clear' && t < 420) { if (g.state === 'play') robot(g); g.step(1 / 60); t += 1 / 60; for (const e of g.events.splice(0)) if (e.type === 'caught') lost[e.by] = (lost[e.by] || 0) + 1; const m = g.me; if (!Number.isFinite(m.x) || m.x < -.01 || m.y < -.01 || m.x > W - .99 || m.y > H - .99 || '#o~'.includes(g.ground[at(Math.round(m.x), Math.round(m.y))])) { fail(STREETS[n - 1].name, 'walked into something', m.x, m.y); break; } } if (g.state === 'clear') { won++; time += g.time; } else if (t >= 420) lost.stuck = (lost.stuck || 0) + 1; }
    if (!won) fail(STREETS[n - 1].name, 'was never won'); total += won; console.log(String(n).padStart(2), STREETS[n - 1].name.padEnd(17), `won ${won}/${many}`, `about ${Math.round(time / Math.max(1, won))} s`, 'caught by', JSON.stringify(lost));
  }
  console.log(bad ? `${bad} problems` : 'All fine'); process.exit(bad ? 1 : 0);
}
