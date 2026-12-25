// Run with: node games/bull-at-a-gate/test.js   A cautious bot fences every field a few times, on a phone shape and a wide one.
import { Game, DX, DY, DT } from './engine.js';
import { LEVELS, endless } from './levels.js';
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function plan(g, rand) { // in, along and back out: the best of some tries, or nothing if the bulls are too close
  const q = g.pig, ins = [0, 1, 2, 3].filter(d => g.edge(q.x, q.y, d) === 2); let best = null;
  for (const a of ins) for (let i = 0; i < 6; i++) {
    const k = 3 + Math.floor(rand() * 13), m = 4 + Math.floor(rand() * 18), b = (a + (rand() < .5 ? 1 : 3)) % 4; let x = q.x, y = q.y, n = 0, done = false, risk = 1e9; const turns = [];
    for (const [d, len] of [[a, k], [b, m], [(a + 2) % 4, 99]]) { if (done) break; turns.push([x, y, d]); for (let j = 0; j < len && !done; j++) { x += DX[d]; y += DY[d]; n++; for (const e of g.beasts) if (e.mode !== 'penned') risk = Math.min(risk, Math.hypot(e.x - x, e.y - y) - n * .22); if (g.active(x, y)) done = true; } }
    const s = done && risk > 4 ? k * m / (n + 6) : 0; if (s > (best?.s || 0)) best = { s, turns };
  }
  return best;
}
function check(g, name) {
  let n = 0; for (const v of g.own) n += !v; const b = g.beasts.find(b => !b.calf && b.mode !== 'penned'); if (!g.free(Math.floor(b.x), Math.floor(b.y))) throw Error(name + ': a bull got out');
  for (const c of g.beasts) if (c.mode !== 'penned' && !g.free(Math.floor(c.x), Math.floor(c.y)) && g.state === 'play') throw Error(name + ': a calf got out');
  if (g.total - n !== g.claimed) throw Error(name + ': the land does not add up'); if (g.state === 'play' && !g.active(g.pig.x, g.pig.y)) throw Error(name + ': the beaver left the fence');
}
function play(L, W, H, seed, cap = 600) {
  const rand = seeded(seed), g = new Game(L, W, H, seeded(seed + 99)); let todo = [];
  const q = g.pig, near = h => Math.hypot(h.x - q.x, h.y - q.y), decide = g.decide.bind(g);
  g.decide = () => { // think at every node, just before the beaver chooses
    if (!g.line.length && !todo.length) {
      const h = g.hens.filter(h => !h.fly).sort((a, b) => near(a) - near(b))[0], flee = h && near(h) < 5;
      const p = plan(g, rand); if (p && (!flee || p.s > 0)) todo = p.turns;
      else if (flee) { const o = [0, 1, 2, 3].filter(d => g.edge(q.x, q.y, d) === 1).sort((a, b) => Math.hypot(h.x - q.x - DX[b], h.y - q.y - DY[b]) - Math.hypot(h.x - q.x - DX[a], h.y - q.y - DY[a])); g.steer(o[0]); }
    }
    if (todo.length && q.x === todo[0][0] && q.y === todo[0][1]) g.steer(todo.shift()[2]);
    return decide();
  };
  while (g.state === 'play' && g.t < cap) {
    if (g.hold > 0) todo = []; else if (q.halt && !g.line.length) q.halt = false;
    g.step(); for (const e of g.ev) if (e.t === 'close') { todo = []; check(g, L.t); } g.ev.length = 0;
  }
  return g;
}
let bad = 0; const N = 12;
for (const [i, L] of [...LEVELS, endless(12)].entries()) for (const [W, H] of [[42, 70], [70, 42]]) {
  const runs = Array.from({ length: N }, (_, s) => play(L, W, H, s * 31 + i)), won = runs.filter(g => g.state === 'won'); if (!won.length) bad++;
  console.log(`${String(i + 1).padStart(2)} ${L.t.padEnd(24)} ${W}x${H} won ${won.length}/${N}, ${runs.filter(g => g.state === 'play').length} unfinished, ${won.length ? Math.round(won.reduce((a, g) => a + g.t, 0) / won.length) : '-'} s, ${(runs.reduce((a, g) => a + g.lost, 0) / N).toFixed(1)} beavers lost`);
}
process.exit(bad ? 1 : 0);
