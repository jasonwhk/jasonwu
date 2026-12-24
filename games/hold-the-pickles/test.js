/* node --experimental-default-type=module test.js [stage]: looks for a way to the top of every stage, with a search that only presses the buttons a player has. */
import { world, start, step, copy, yAt } from './engine.js';
import { LEVELS } from './levels.js';
const MOVES = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [0, 0, 1], [-1, 0, 1], [1, 0, 1]], HOLD = 14;
export function solve(L, { shift = 0, seed = 1, width = 90, max = 90 } = {}) {
  const w = world(L), way = L.way.map(([x, p]) => p === 'lift' ? { x, lift: true } : { x, y: yAt(w.plats[p], x) }), tail = []; for (let i = way.length - 1, d = 0; i >= 0; i--) { tail[i] = d; if (i) d += way[i].lift || way[i - 1].lift ? 60 : Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y); }
  const cost = q => { const h = q.s.h; for (;;) { const g = way[q.at]; if (q.at >= way.length - 1) break; if (g.lift ? h.car >= 0 && Math.abs(h.x - g.x) < 14 : Math.abs(h.x - g.x) < 5 && Math.abs(h.y - g.y) < 1.5 && (h.on >= 0 || h.ladder >= 0)) q.at++; else break; } const g = way[q.at]; return tail[q.at] + (g.lift ? 20 + Math.abs(h.x - g.x) : Math.hypot(h.x - g.x, h.y - g.y)) + (!g.lift && h.y > Math.max(g.y, way[q.at - 1]?.y ?? 0) + 14 ? 150 : 0) + q.s.left * 60 - q.s.score * .004; };
  let beam = [{ s: start(w, shift, seed), at: 0, log: null }], dead = 0, tried = 0;
  for (let k = 0; k < max * 120 / HOLD; k++) {
    const next = new Map();
    for (const q of beam) for (const m of MOVES) {
      const s = copy(q.s); for (let i = 0; i < HOLD && !s.over; i++) step(s, { x: m[0], y: m[1], jump: !!m[2] && i === 0 }); tried++;
      if (s.over === 'won') return { won: true, t: s.t, score: s.score, dead: dead / tried, log: { m, up: q.log } }; if (s.over) { dead++; continue; }
      const n = { s, at: q.at, log: { m, up: q.log } }; n.c = cost(n); const key = `${Math.round(s.h.x / 3)},${Math.round(s.h.y / 4)},${n.at},${s.h.vy < 0}`, old = next.get(key); if (!old || old.c > n.c) next.set(key, n);
    }
    beam = [...next.values()].sort((a, b) => a.c - b.c).slice(0, width); if (!beam.length) return { won: false, why: 'everybody died', dead: dead / tried };
  }
  const b = beam[0]; return { won: false, why: `stuck at ${b.s.h.x.toFixed(0)}, ${b.s.h.y.toFixed(0)} on the way to point ${b.at}`, dead: dead / tried };
}
export function moves(r) { const out = []; for (let l = r.log; l; l = l.up) out.push(l.m); return out.reverse(); }
if (import.meta.url === `file://${process.argv[1]}`) {
  const { Worker, isMainThread, workerData, parentPort } = await import('node:worker_threads'), only = +process.argv[2];
  if (isMainThread) {
    const { availableParallelism } = await import('node:os'), jobs = LEVELS.flatMap((L, i) => only && only !== i + 1 ? [] : [[0, 1], [0, 2], [3, 3]].map(([shift, seed]) => ({ i, shift, seed }))); let bad = 0;
    await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => { while (jobs.length) { const [line, won] = await new Promise((yes, no) => new Worker(new URL(import.meta.url), { workerData: jobs.shift() }).on('message', yes).on('error', no)); if (!won) bad++; console.log(line); } }));
    process.exit(bad ? 1 : 0);
  } else { const { i, shift, seed } = workerData, r = solve(LEVELS[i], { shift, seed }); parentPort.postMessage([`${r.won ? 'ok  ' : 'FAIL'} ${i + 1} ${LEVELS[i].t}, shift ${shift + 1}: ${r.won ? `${r.t.toFixed(0)} s, ${r.score} points` : r.why}, risk ${(r.dead * 100).toFixed(0)}%`, r.won]); }
}
