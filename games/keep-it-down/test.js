/* node --experimental-default-type=module games/keep-it-down/test.js [night]: checks every map, then lets a robot play each night to see that it can be won. */
import { Game, DIRS, W, H, HUSH } from './engine.js';
import { LEVELS } from './levels.js';
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
for (const { name, map } of LEVELS) {
  if (map.length !== H - 1 || map.some(r => r.length !== W)) fail(name, 'size', map.length, map.map(r => r.length).join()); if (map.join('').split('N').length !== 2) fail(name, 'needs one bedroom');
  map.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'R' && !'.o'.includes(map[y + 1]?.[x] ?? 'x')) fail(name, 'rock without earth under it', x, y); }));
  const g = new Game(), far = (g.start(LEVELS.findIndex(l => l.name === name) + 1), g.far(g.home.x, g.home.y)); for (const f of g.foes) if (far[f.home.y * W + f.home.x] >= 0) fail(name, 'a neighbour is in her bedroom');
}
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* The robot digs to the nearest neighbour, turns to face it and shushes. It steps out of a frog's row and away from anyone too close. */
function robot(g) {
  const m = g.me, x = m.last.x, y = m.last.y, awake = g.awake(); g.shh = false; g.want = null; if (!awake.length) return;
  const seen = f => { if (f.state === 'sneak') return null; for (const [n, [dx, dy]] of Object.entries(DIRS)) { const a = (f.x - m.x) * dx + (f.y - m.y) * dy, b = Math.abs((f.x - m.x) * dy) + Math.abs((f.y - m.y) * dx); if (a > 0 && a < 3.2 && b < .4 && g.reach(m.x, m.y, dx, dy, 3.3) > a - .3) return { n, a, dx, dy }; } return null; };
  const rock = g.rocks.find(r => (r.state !== 'still' || r.held) && r.x === Math.round(m.x) && r.y < m.y); if (rock) { g.want = ['left', 'right'].find(n => g.at(x + DIRS[n][0], y)) || (x > 6 ? 'left' : 'right'); return; }
  const list = awake.map(f => ({ f, s: seen(f) })).filter(o => o.s).sort((a, b) => a.s.a - b.s.a), t = list[0];
  const blow = awake.find(f => (f.state === 'puff' || f.state === 'blast') && Math.abs(f.y - m.y) < .7 && Math.abs(f.x - m.x) < 4); if (blow && !(t && t.f === blow && t.s.a < 2.6 && blow.state === 'puff')) { g.want = y > 1 && !g.rockAt(x, y - 1) ? 'up' : 'down'; return; }
  const close = awake.filter(f => !f.hush && Math.hypot(f.x - m.x, f.y - m.y) < (f.state === 'sneak' ? 1.6 : 1.3) && !(t && t.f === f && t.s.a > .75 && m.dx === t.s.dx && m.dy === t.s.dy));
  if (close.length) { let best = -1; for (const [n, [dx, dy]] of Object.entries(DIRS)) { const u = x + dx, v = y + dy; if (u < 0 || u >= W || v < 0 || v >= H || g.rockAt(u, v) || g.rocks.some(r => r.x === u && r.y < v && r.state !== 'still')) continue; const room = Math.min(...awake.filter(f => !f.hush).map(f => Math.hypot(f.x - m.x - dx * 1.5, f.y - m.y - dy * 1.5))) + (g.way(x, y, dx, dy) ? .5 : 0) + (g.fled === n ? .4 : 0); if (room > best) { best = room; g.want = n; } } g.fled = g.want; return; }
  if (t) { if (m.dx === t.s.dx && m.dy === t.s.dy) g.shh = true; else g.want = t.s.n; return; }
  const cost = new Float32Array(W * H).fill(1e9), first = new Array(W * H), q = [[0, x, y, null]]; cost[y * W + x] = 0; let to = null;
  const up = awake.filter(f => f.state !== 'sneak'), goal = (up.length ? up : awake).reduce((a, b) => Math.hypot(b.x - m.x, b.y - m.y) < Math.hypot(a.x - m.x, a.y - m.y) ? b : a), gx = Math.max(0, Math.min(W - 1, Math.round(goal.x))), gy = Math.round(goal.y);
  while (q.length) { q.sort((a, b) => a[0] - b[0]); const [c, a, b, f] = q.shift(); if (a === gx && b === gy) { to = f; break; } if (c > cost[b * W + a]) continue; for (const [n, [dx, dy]] of Object.entries(DIRS)) { const u = a + dx, v = b + dy; if (u < 0 || u >= W || v < 0 || v >= H || g.rockAt(u, v)) continue; const k = v * W + u, e = c + (g.way(a, b, dx, dy) ? 1 : 1.4) + (g.rockAt(u, v - 1) ? 4 : 0); if (e < cost[k]) { cost[k] = e; q.push([e, u, v, f || n]); } } }
  g.want = to;
}
// Now and then the robot itself gets stuck in front of a frog, so two lost games in twenty are fine.
const RUNS = 20, only = +process.argv[2];
for (let night = only || 1; night <= (only || 24); night++) {
  let won = 0, time = 0; const hits = {}; let clean = 0;
  for (let r = 0; r < RUNS; r++) { const g = new Game({ night, random: seeded(night * 100 + r) }); g.lives = 30; let t = 0, n = 0, h = 0; while (g.night === night && g.state !== 'over' && t < 600) { if (g.state === 'play' && n++ % 5 === 0) robot(g); g.step(1 / 60); t += 1 / 60; for (const e of g.events) if (e.type === 'caught') { h++; const k = e.kind ? e.kind + (e.by === 'blast' ? "'s trumpet" : '') : e.by; hits[k] = (hits[k] || 0) + 1; } g.events = []; if (!Number.isFinite(g.me.x + g.me.y)) { fail('lost position'); break; } } if (g.night > night) { won++; time += t; } if (h < 3) clean++; }
  if (won < RUNS - 2) fail('night', night, 'was only finished', won, 'of', RUNS, 'times'); console.log(`night ${night} ${LEVELS[(night - 1) % LEVELS.length].name}: ${won}/${RUNS}, ${(time / Math.max(1, won)).toFixed(0)} s, within three cups of tea ${clean}/${RUNS}`, JSON.stringify(hits));
}
console.log(bad ? bad + ' problems' : 'all fine'); process.exit(bad ? 1 : 0);
