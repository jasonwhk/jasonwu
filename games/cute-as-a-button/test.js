/* node games/cute-as-a-button/test.js [runs]
   Checks every level's map, plays each one many times with a simple player who only looks one move ahead, and checks the board after every move.
   Prints how often that player wins and how many moves it needs without a limit (10%, 50% and 80% of games), which is where par and moves in levels.js come from. */
import { Game, random } from './engine.js';
import { LEVELS, ENDLESS, CUSTOMERS } from './levels.js';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const runs = +process.argv[2] || 60, part = process.argv[3], PARTS = 4; let bad = 0;
const fail = (...a) => { bad++; console.log('FAIL', ...a); };

function value(g, was) { // how much closer to the end is this?
  const l = g.left(); let v = g.status === 'won' ? 1e4 : 0; v -= l.holes * 14 + (g.level.shoo ? l.moths * 40 : 0); for (const n of Object.values(l.want)) v -= n * 10;
  g.p.forEach((p, i) => { if (!p) v -= 3; else if (p.t === 'c') v -= 30 + (g.H - (i / g.W | 0)) * 8; else if (p.t === 'k' || p.tied) v -= 9; else if (p.t === 'o') v += 14; else if (p.s) v += 9; });
  return v + (g.score - was) * .02;
}
export function choose(g) { let best = null; for (const [a, b] of g.moves()) { const h = g.copy(random(5)); h.finale = () => {}; h.swap(a, b); const v = value(h, g.score); if (!best || v > best.v) best = { v, a, b }; } return best; }
function check(g, name) {
  const ids = new Set(); g.p.forEach((p, i) => { if (g.off[i] && p) fail(name, 'a button off the cloth'); if (p) { if (ids.has(p.id)) fail(name, 'the same button twice'); ids.add(p.id); } else if (!g.off[i] && g.status === 'play' && !g.shut(i)) fail(name, 'an empty cell', i); });
  if (g.status === 'play' && (g.groups().length || !g.moves().length)) fail(name, 'the board is not at rest');
}
function play(level, seed, limit) { const g = new Game(limit ? { ...level, moves: limit } : level, seed); while (g.status === 'play' && g.used < 400) { const m = choose(g); if (!g.swap(m.a, m.b)?.ok) fail(level.t, 'a move was refused'); check(g, level.t); } return g; }
if (part == null) {
  const all = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise(done => { let s = ''; const p = spawn(process.execPath, [fileURLToPath(import.meta.url), runs, i]); p.stdout.on('data', d => s += d); p.stderr.pipe(process.stderr); p.on('close', code => done([s, code])); })));
  console.log(all.flatMap(q => q[0].trimEnd().split('\n')).sort().join('\n')); bad = all.some(q => q[1]); console.log(bad ? 'There are problems' : 'All good'); process.exit(bad ? 1 : 0);
}
if (LEVELS.length !== CUSTOMERS.length * 5) fail('five levels each');
LEVELS.forEach((l, i) => {
  if (i % PARTS != part) return; const id = `${String(i + 1).padStart(2)}. ${l.t}`;
  for (const r of l.map) { if (r.length !== l.map[0].length) fail(id, 'uneven rows'); if (/[^.12xXkKmMc ]/.test(r)) fail(id, 'letter in', r); }
  if (l.map.length > 9 || l.map[0].length > 8) fail(id, 'too big'); for (const k of Object.keys(l.want || {})) if (!l.use.includes(k)) fail(id, 'wants a colour that never falls');
  const need = []; let won = 0; for (let s = 0; s < runs; s++) { const g = play(l, s + 1, 300); need.push(g.status === 'won' ? g.used : 999); if (l.moves && g.status === 'won' && g.used <= l.moves) won++; }
  need.sort((a, b) => a - b); const q = f => need[Math.floor(f * (runs - 1))]; console.log(id.padEnd(28), `needs ${q(.1)}/${q(.5)}/${q(.8)}`, l.moves ? `won ${Math.round(won / runs * 100)}% in ${l.moves}, par ${l.par}` : ''); if (l.moves && !won) fail(id, 'never won');
});
if (part == 0) { const n = []; for (let s = 0; s < runs; s++) n.push(play(ENDLESS, s + 1)); n.sort((a, b) => a.score - b.score); const m = n[runs >> 1]; console.log('Jar'.padEnd(28), `usual game: ${m.used} moves, ${m.score} points; best ${n.at(-1).used} moves, ${n.at(-1).score} points`); }
process.exitCode = bad ? 1 : 0;
