/* node games/sweet-revenge/test.js: checks every maze, then lets a careful robot play them all to see that they can be won. */
import { Game, DIRS, W, H } from './engine.js';
import { PARTIES } from './levels.js';
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
for (const { name, maze } of PARTIES) {
  const open = (x, y) => maze[y]?.[(x + W) % W] === '.', cells = []; if (maze.length !== H || maze.some(r => r.length !== W)) fail(name, 'size');
  for (let y = 0; y < H; y++) { if (maze[y] !== [...maze[y]].reverse().join('')) fail(name, 'row', y, 'is not the same left and right'); for (let x = 0; x < W; x++) if (open(x, y)) cells.push([x, y]); }
  for (const [x, y] of cells) { if (Object.values(DIRS).filter(([a, b]) => open(x + a, y + b)).length < 2) fail(name, 'dead end', x, y); if (open(x + 1, y) && open(x, y + 1) && open(x + 1, y + 1)) fail(name, 'open square', x, y); }
  const seen = new Set([cells[0] + '']), q = [cells[0]]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of Object.values(DIRS)) { const n = [(x + a + W) % W, y + b]; if (open(...n) && !seen.has(n + '')) { seen.add(n + ''); q.push(n); } } } if (seen.size !== cells.length) fail(name, 'has parts you cannot reach');
  for (const [x, y] of [[1, 3], [17, 3], [1, 19], [17, 19], [9, 7], [9, 13]]) if (!open(x, y)) fail(name, 'needs a path at', x, y);
}
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* The robot looks for the nearest sweet by a way on which no child can get there first. */
function robot(g) {
  const m = g.me, flood = from => { const d = new Map(), q = [...from]; for (const [x, y, n] of q) d.set(y * W + x, n); for (let i = 0; i < q.length; i++) { const [x, y, n] = q[i]; for (const [a, b] of Object.values(DIRS)) { const u = (x + a + W) % W, v = y + b, k = v * W + u; if (g.open(u, v) && !d.has(k)) { d.set(k, n + 1); q.push([u, v, n + 1]); } } } return d; };
  const near = flood(g.kids.filter(k => k.mode === 'out' && !(k.scared && g.hot > 1)).map(k => { const [x, y] = g.pos(k); return [(Math.round(x) + W) % W, Math.round(y), 0]; }));
  const prey = new Set(g.hot > 1.5 ? g.kids.filter(k => k.mode === 'out' && k.scared).map(k => k.y * W + k.x) : []);
  const [px, py] = g.pos(m), sx = (Math.round(px) + W) % W, sy = Math.round(py), q = [[sx, sy, 0, null]], seen = new Set([sy * W + sx]); let best = null, brave = null, far = -1, safest = null;
  for (let i = 0; i < q.length; i++) { const [x, y, n, first] = q[i], k = y * W + x, room = (near.get(k) ?? 99) - n; if (n && room < 2) continue; if (n && (g.sweets.has(k) || prey.has(k)) && room > 2) { best = first; break; } if (n && !brave && g.sweets.has(k)) brave = first; if (n && room + n * .3 > far) { far = room + n * .3; safest = first; }
    for (const [name, [a, b]] of Object.entries(DIRS)) { const u = (x + a + W) % W, v = y + b, key = v * W + u; if (g.open(u, v) && !seen.has(key)) { seen.add(key); q.push([u, v, n + 1, first || name]); } } }
  if (g.sweets.size !== g.had) { g.had = g.sweets.size; g.dull = 0; } else g.dull++;
  const go = best || (g.dull > 60 && brave) || safest; if (go) g.steer(go); // after six seconds without a sweet it takes a risk, or it would hide for ever
}
const RUNS = 12, only = +process.argv[2]; // add a party number to play only that one
for (let party = only || 1; party <= (only || 10); party++) {
  let won = 0, hits = 0, time = 0; for (let r = 0; r < RUNS; r++) { const g = new Game({ party, random: seeded(party * 100 + r) }); g.lives = 99; let t = 0, n = 0; while (g.party === party && t < 600) { if (g.state === 'play' && n++ % 6 === 0) robot(g); g.step(1 / 60); t += 1 / 60; } if (g.party > party) { won++; time += t; } hits += 99 - g.lives; if (!Number.isFinite(g.pos(g.me)[0])) fail('lost position'); }
  if (won < RUNS) fail('party', party, 'was only finished', won, 'of', RUNS, 'times'); console.log(`party ${party} ${PARTIES[(party - 1) % PARTIES.length].name}: finished ${won}/${RUNS}, ${(time / Math.max(1, won)).toFixed(0)} s, hit ${(hits / RUNS).toFixed(1)} times`);
}
console.log(bad ? bad + ' problems' : 'all fine'); process.exit(bad ? 1 : 0);
