/* node games/keep-off-the-grass/test.js: a simple player that dodges and aims can clear every wave, and doing nothing loses. */
const E = require('./engine.js'), { WAVES } = require('./levels.js'); let bad = 0;
const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
function bot(g) {
  const danger = x => { let d = 0; for (const b of g.bombs) { const t = (E.G - 20 - b.y) / b.v; if (t > -.15 && t < .9 && Math.abs(b.x - x) < 30) d += 3 - 2 * t; } for (const a of g.folk) if (a.dive && !a.dive.back && a.y > 200 && Math.abs(a.x - x) < 48) d += 4; return d; };
  let goal = E.W / 2, best = 1e9; const lead = (x, y, v) => x + v * (E.G - 44 - y) / 520;
  const see = (x, y, v, w) => { const at = lead(x, y, v), c = Math.abs(at - g.x) - y * .25 - w; if (at > 14 && at < E.W - 14 && c < best) { best = c; goal = at; } };
  g.squads.forEach((s, n) => { const f = g.folk.filter(a => a.sq === n); for (const a of f) if (!a.dive) see(a.x, a.y, s.drop ? 0 : s.dir * 4 * 60 * g.w.pace * g.k / f.length, 0); });
  if (g.saucer) see(g.saucer.x, g.saucer.y, g.saucer.dir * 74, 60);
  if (g.coach) g.coach.win.forEach((h, i) => h > 0 && see(g.coach.x + (i - 3) * 27, g.coach.y, g.coach.dir * 60, 0));
  for (const d of g.drops) if (Math.abs(d.x - g.x) < 150) { goal = d.x; break; }
  let to = goal, cost = 1e9; for (let x = g.x - 70; x <= g.x + 70; x += 7) { if (x < 20 || x > 340) continue; const c = danger(x) * 100 + danger((x + g.x) / 2) * 40 + Math.abs(x - goal); if (c < cost) { cost = c; to = x; } }
  return { target: g.x + Math.max(-5, Math.min(5, to - g.x)), auto: true };
}
function play(wave, seed, who) { const g = E.create(wave, seed); let n = 0, low = 0; while (g.is === 'play' && n < 60 * 400) { E.step(g, who(g)); g.ev = []; n++; for (const a of g.folk) if (!a.dive) low = Math.max(low, a.y); } return { is: g.is, s: n / 60, lives: g.lives, score: g.score, low }; }
if (require.main === module) {
  for (let w = 0; w < WAVES.length * 2; w++) {
    const r = []; for (let s = 1; s <= 12; s++) r.push(play(w, s * 77, bot)); const won = r.filter(x => x.is === 'clear'), avg = k => (won.reduce((a, x) => a + x[k], 0) / (won.length || 1));
    ok(won.length >= (w < WAVES.length ? 6 : 1), `wave ${w + 1} ${WAVES[w % 12].t}: won ${won.length} of 12, ${avg('s').toFixed(0)} s, ${avg('lives').toFixed(1)} lives left, ${avg('score').toFixed(0)} points, came down to ${avg('low').toFixed(0)}`);
  }
  for (const w of [0, 3, 11]) { const r = play(w, 5, () => ({})); ok(r.is === 'over', `wave ${w + 1}: standing still loses after ${r.s.toFixed(0)} s`); }
  process.exit(bad ? 1 : 0);
}
module.exports = { bot, play };
