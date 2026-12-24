// Plays the game with made-up players and checks the rules. Run: node games/rain-check/test.js
import assert from 'node:assert/strict';
import { Game, plan, STOCK } from './engine.js';

const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// think: seconds between throws. miss: how far off the aim is, in parasol radii.
function play(W, H, seed, { think, miss }, maxWave = 30) {
  const r = seeded(seed), g = new Game(W, H, r), dt = 1 / 60; let wait = 0, time = 0; g.start();
  while (g.phase !== 'over' && g.wave < maxWave && time < 7200) {
    time += dt; wait -= dt; g.update(dt); g.events.length = 0;
    if (g.phase !== 'play' || wait > 0) continue;
    const { R, H, ground } = g.L, lead = .55, seen = [...g.drops.filter(d => d.y > H * .12 && !d.aimed), ...g.gulls.filter(x => !x.gone && !x.aimed && x.drops)].sort((a, b) => b.y - a.y);
    if (!seen.length) continue;
    const d = seen[0], at = o => [o.x + o.vx * lead, o.y + (o.vy || 0) * lead], [x, y] = at(d);
    if (!g.fire(x + (r() - .5) * 2 * miss * R, y + (r() - .5) * 2 * miss * R)) continue;
    for (const o of seen) { const [a, b] = at(o); if (Math.hypot(a - x, b - y) < R * .8) o.aimed = true; }
    d.aimed = true; d.kind === 'cloud' && (d.aimed = r() < .5); wait = think * (.7 + r() * .6);
    assert(g.crabs.every(c => c.stock >= 0 && c.stock <= STOCK));
  }
  return { wave: g.wave, score: g.score, time };
}

const mid = a => a.sort((x, y) => x - y)[a.length >> 1], sizes = { phone: [390, 720], small: [320, 500], desktop: [1400, 830], landscape: [844, 340] };
const players = { beginner: { think: 1.3, miss: 1.1 }, fair: { think: .75, miss: .7 }, good: { think: .5, miss: .4 }, robot: { think: .2, miss: .1 } }, med = {};
for (const [size, [W, H]] of Object.entries(sizes)) for (const [name, p] of Object.entries(players)) {
  const runs = Array.from({ length: 15 }, (_, i) => play(W, H, i + 1, p));
  med[size + name] = mid(runs.map(r => r.wave));
  console.log(size.padEnd(10), name.padEnd(9), 'wave', String(med[size + name]).padStart(2), ' score', String(mid(runs.map(r => r.score))).padStart(7), ' minutes', (mid(runs.map(r => r.time)) / 60).toFixed(1));
}
for (const size in sizes) assert(med[size + 'beginner'] >= 3 && med[size + 'beginner'] < med[size + 'fair'] && med[size + 'fair'] < med[size + 'good'] && med[size + 'good'] < 30, size + ': ' + JSON.stringify(med));

// Doing nothing never costs more than three castles in one wave, so nobody is out before wave two.
for (let s = 0; s < 50; s++) { const g = new Game(390, 720, seeded(s)); g.start(); while (g.phase === 'play') g.update(1 / 60); assert.equal(g.phase, 'tally'); assert(g.standing >= 3); }
// A parasol opened on a drop stops it, and its splash takes a neighbour along for double points.
{ const g = new Game(390, 720, seeded(1)); g.start(); g.queue = []; const R = g.L.R;
  for (const x of [200 + R * .8, 200 + R * 1.3]) { const d = g.drop(x, 300, 'drop'); d.vx = d.vy = 0; }
  g.fire(200, 300, 1); for (let i = 0; i < 90; i++) g.update(1 / 60);
  assert.equal(g.drops.length, 0); assert.equal(g.score, 25 + 50); assert.equal(g.crabs[1].stock, STOCK - 1); }
// Turning the phone keeps every drop on course.
{ const g = new Game(390, 720, seeded(2)); g.start(); g.queue = []; const d = g.drop(50, 0, 'drop'); for (let i = 0; i < 60; i++) g.update(1 / 60);
  g.resize(800, 340); while (!d.dead) g.update(1 / 60); assert(Math.abs(d.x - g.x(d.f)) < 6); }
console.log('All good.');
