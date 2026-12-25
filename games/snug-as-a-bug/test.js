/* node games/snug-as-a-bug/test.js: a simple player that dodges and aims can clear every rug, and doing nothing loses. */
const E = require('./engine.js'), { RUGS } = require('./levels.js'); let bad = 0;
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
function bot(g) {
  const bugs = []; for (const w of g.worms) for (const s of w.segs) { const q = E.pos(w, s), r = w.p < 1 ? 1 : 0; bugs.push({ x: q.x, y: q.y, vx: (s.c - s.pc) * E.C * g.pace * r, vy: (s.r - s.pr) * E.C * g.pace * r }); }
  if (g.spider) bugs.push({ ...g.spider, big: 1 }); if (g.beetle) bugs.push({ x: g.beetle.x, y: g.beetle.y, vx: 0, vy: g.beetle.v });
  const fear = (x, y) => { let d = 0; for (const b of bugs) for (const t of [0, .12, .25, .4]) { const a = Math.max(Math.abs(b.x + b.vx * t - x), Math.abs(b.y + b.vy * t - y)); if (a < 20) d += (20 - a) * (1.2 - t); } return d; };
  let goal = E.W / 2, best = 1e9; for (const b of bugs) if (b.y > 0 && b.y < g.y - 14) { const t = (g.y - b.y) / 340, at = b.x + b.vx * t, c = Math.abs(at - g.x) - b.y * .5; if (at > 4 && at < E.W - 4 && c < best) { best = c; goal = at; } }
  for (const d of g.drops) if (d.y > 120) goal = d.x;
  let to = { x: g.x, y: g.y }, cost = 1e9; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const x = g.x + i * 7, y = g.y + j * 7; if (x < 7 || x > E.W - 7 || y < E.ZONE * E.C + 6 || y > E.H - 8) continue; const c = fear(x, y) * 8 + Math.abs(x - goal) + Math.abs(y - (E.H - 20)) * .3; if (c < cost) { cost = c; to = { x, y }; } }
  const dx = to.x - g.x, dy = to.y - g.y, m = Math.hypot(dx, dy) || 1, v = Math.min(3, m); return { to: { x: g.x + dx / m * v, y: g.y + dy / m * v }, fire: true };
}
function play(wave, seed, who) { const g = E.create(wave, seed); let n = 0; while (g.is === 'play' && n < 60 * 300) { E.step(g, who(g)); g.ev = []; n++; } return { is: g.is, s: n / 60, lives: g.lives, score: g.score }; }
if (require.main === module) {
  RUGS.forEach((w, i) => { const f = E.create(i, 1).cells.flat().filter(Boolean).length; ok(f >= 20 && f <= 60, `rug ${i + 1} ${w.t}: ${f} flowers`); });
  for (let w = 0; w < RUGS.length * 2; w++) {
    const r = []; for (let s = 1; s <= 12; s++) r.push(play(w, s * 77, bot)); const won = r.filter(x => x.is === 'clear'), avg = k => won.reduce((a, x) => a + x[k], 0) / (won.length || 1);
    ok(won.length >= (w < RUGS.length ? 6 : 2), `rug ${w + 1} ${RUGS[w % 12].t}: won ${won.length} of 12, ${avg('s').toFixed(0)} s, ${avg('lives').toFixed(1)} lives left, ${avg('score').toFixed(0)} points`);
  }
  for (const w of [0, 5, 11]) { const r = play(w, 5, () => ({})); ok(r.is === 'over', `rug ${w + 1}: sitting still loses after ${r.s.toFixed(0)} s`); }
  process.exit(bad ? 1 : 0);
}
module.exports = { bot, play };
