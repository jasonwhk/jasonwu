// Run with: node games/long-dog/test.js   A bot with human-sized mistakes plays every level a few times.
import { Game, W, DOG, DT } from './engine.js';
import { LEVELS, ENDLESS } from './levels.js';
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function play(L, n, seed, cap = 900) {
  const rand = seeded(seed), g = new Game(L, n, seeded(seed + 99)); let aim = 0, down = false;
  while (g.state === 'play' && g.t < cap) {
    const b = g.balls.filter(b => b.on === null && b.vy > 0).sort((p, q) => q.y - p.y)[0];
    if (g.balls.some(b => b.on !== null)) g.launch();
    if (b) { if (!down) { aim = (rand() - .5) * g.w * .95; down = true; } if (b.y > DOG - 220) { const to = b.x + aim; g.want += Math.max(-520 * DT, Math.min(520 * DT, to - g.want)); } } else down = false;
    g.step(); g.ev.length = 0;
    for (const b of g.balls) if (!(b.x >= 0 && b.x <= W && b.y > 0)) throw Error(`${L.t}: ball left the field`);
  }
  return g;
}
let bad = 0;
LEVELS.forEach((L, i) => {
  for (const r of L.map) if (r.length !== 12 || /[^pwymbrogckG#!?.]/.test(r)) { bad++; console.log('Bad row in', L.t, r); }
  const runs = Array.from({ length: 12 }, (_, s) => play(L, i, s * 31 + i)), won = runs.filter(g => g.state === 'won'), stuck = runs.filter(g => g.state === 'play').length;
  if (!won.length || stuck) bad++;
  console.log(`${String(i + 1).padStart(2)} ${L.t.padEnd(22)} won ${won.length}/12, ${stuck} stuck, ${won.length ? Math.round(won.reduce((a, g) => a + g.t, 0) / won.length) : '-'} s, ${(runs.reduce((a, g) => a + g.lost, 0) / 12).toFixed(1)} balls lost`);
});
const e = Array.from({ length: 6 }, (_, s) => play(ENDLESS, 4, s, 3000)); console.log('Bottomless Tin:', e.map(g => `${Math.round(g.t)} s ${g.score}`).join(', '));
if (e.some(g => g.state === 'play')) { bad++; console.log('The tin never ends'); }
process.exit(bad ? 1 : 0);
