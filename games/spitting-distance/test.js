/* node games/spitting-distance/test.js [runs]
   Four processes share the work. Checks every level's rows and lets a simple player with a slightly shaky aim play each one many times. */
import { Game, COLS, COLOURS, MAX, random } from './engine.js';
import { LEVELS, ENDLESS } from './levels.js';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const runs = +process.argv[2] || 30, part = process.argv[3], PARTS = 4, ANGLES = Array.from({ length: 79 }, (_, i) => -MAX + i * MAX / 39); let bad = 0;
const fail = (...a) => { bad++; console.log('FAIL', ...a); };

function value(g) { // how good does the board look?
  if (g.status === 'won') return 1e6; if (g.status === 'lost') return -1e6; let v = 0;
  for (const { r, c, q } of g.cells()) { if (q.k === 'O') continue; v -= 10 + r * .6; if (COLOURS.includes(q.k)) for (const [a, b] of g.near(r, c)) if (g.at(a, b)?.k === q.k) v += 1.4; }
  return v;
}
function play(level, seed, limit = 120) {
  const g = new Game(level, seed), rnd = random(seed + 7);
  while (g.status === 'play' && g.shots < limit) {
    let best = null;
    for (const swap of [false, true]) { if (swap && g.now === g.next) continue; const done = new Map(); for (const a of ANGLES) { const { cell } = g.trace(a); if (!cell || done.has(cell + '')) continue; done.set(cell + '', 1); const h = g.copy(); h.rnd = () => .5; if (swap) h.swap(); h.land(cell); const v = value(h); if (!best || v > best.v) best = { v, a, swap }; } }
    if (best.swap) g.swap(); g.land(g.trace(best.a + (rnd() - .5) * .03).cell);
  }
  return g;
}
if (part == null) { // hand out the levels and print the answers in order
  const all = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise(done => { let s = ''; const p = spawn(process.execPath, [fileURLToPath(import.meta.url), runs, i]); p.stdout.on('data', d => s += d); p.stderr.pipe(process.stderr); p.on('close', code => done([s, code])); })));
  console.log(all.flatMap(q => q[0].trimEnd().split('\n')).sort().join('\n')); bad = all.some(q => q[1]); console.log(bad ? 'There are problems' : 'All good'); process.exit(bad ? 1 : 0);
}
LEVELS.forEach((l, i) => {
  if (i % PARTS != part) return;
  l.rows.forEach((r, j) => { if (r.length !== COLS - (j & 1)) fail(i + 1, l.t, 'row', j, 'has', r.length); if (/[^ywtplnGOBS.]/.test(r)) fail(i + 1, 'letter in', r); });
  const g = new Game(l, 1), o = { fell: [] }; g.loose(o); if (o.fell.length) fail(i + 1, l.t, 'hangs on nothing:', JSON.stringify(o.fell.map(e => [e.r, e.c, e.k])));
  for (const e of g.cells()) if (COLOURS.includes(e.q.k)) { const k = e.q.k; if (g.cells().filter(q => q.q.k === k).length < 1) fail('alone', k); }
  const all = Array.from({ length: runs }, (_, s) => play(l, s * 101 + i)), won = all.filter(q => q.status === 'won').map(q => q.shots).sort((a, b) => a - b), p = f => won[Math.floor(won.length * f)];
  if (won.length < runs * .5) fail(l.t, 'is too hard'); if (won.length && !won.some(n => n <= l.par)) fail(l.t, 'three stars look impossible');
  console.log(String(i + 1).padStart(2), l.t.padEnd(20), `won ${String(Math.round(won.length / runs * 100)).padStart(3)}%  shots ${won[0]} / ${p(.35)} / ${p(.5)} / ${won.at(-1)}  par ${l.par}`);
});
const e = Array.from({ length: 2 }, (_, s) => play(ENDLESS, +part * 2 + s, 400)); console.log('Endless: shots', e.map(g => g.shots).join(' '), ' score', e.map(g => g.score).join(' '));
process.exit(bad ? 1 : 0);
