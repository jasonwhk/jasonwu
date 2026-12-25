// The physics. Angles are in degrees. A hand is a line, so 0 and 180 are the same setting.
// Each watch holds one photon of a pair in the state (|00> + |11>)/sqrt 2 and tests it along the hand.
// Quantum mechanics says: each answer alone is 50/50, and the two agree with probability cos²(a - b).
(function (root) {
  const D = Math.PI / 180, cos2 = d => Math.cos(d * D) ** 2;
  const mod = a => ((a % 180) + 180) % 180;
  const gap = (a, b) => { const d = mod(a - b); return Math.min(d, 180 - d); };

  // Every source answers a pair of hands with two yes/no answers (1 or 0).
  const sources = {
    // A real entangled pair. Whoever is asked first gets a fair coin; the other photon is then polarised to match.
    // Which one goes first makes no difference to the odds.
    real(a, b, r) { const x = r() < .5 ? 1 : 0; return [x, r() < cos2(a - b) ? x : 1 - x]; },
    // A fake with a shared plan: both carry the same secret angle and say yes when the hand is within 45° of it.
    // Agrees with a real pair at 0°, 45° and 90°, and follows a straight line in between.
    plan(a, b, r) { const s = r() * 180; return [+(gap(a, s) < 45), +(gap(b, s) < 45)]; },
    // Two ordinary photons, both polarised along the same random line, tested separately.
    twins(a, b, r) { const s = r() * 180; return [+(r() < cos2(a - s)), +(r() < cos2(b - s))]; },
    // Somebody tested a photon on the way with a hand at angle p. After that both are polarised along p or across it.
    tapped: p => (a, b, r) => { const s = p + (r() < .5 ? 0 : 90); return [+(r() < cos2(a - s)), +(r() < cos2(b - s))]; },
  };

  // Which answers win? x and y are the numbers of the cards, a and b the answers.
  const rules = {
    match: (x, y, a, b) => a === b,
    // Same question: same answer. Different questions: different answers.
    smooth: (x, y, a, b) => (x === y) === (a === b),
    // Same answer, except when both get the moon.
    moon: (x, y, a, b) => (a !== b) === (x === 1 && y === 1),
  };

  // One round of a level. s holds the player's settings.
  function round(L, s, r) {
    const n = L.cards.length, x = Math.floor(r() * n), y = L.together ? x : Math.floor(r() * n);
    const [a, b] = L.plan ? [s.plan[0][x], s.plan[1][y]] : (s.source || sources.real)(s.hands[0][x], s.hands[1][y], r);
    return { x, y, a, b, win: rules[L.rule || 'match'](x, y, a, b) };
  }

  // Rounds are sorted into rows: the lines of the score board.
  const rowOf = { match: () => 0, smooth: (x, y) => x === y ? 0 : 1, moon: (x, y) => 2 * x + y };
  const tally = L => ({ n: 0, win: 0, rows: Array.from({ length: { match: 1, smooth: 2, moon: 4 }[L.rule || 'match'] }, () => [0, 0]) });
  function count(L, t, o) {
    const row = t.rows[rowOf[L.rule || 'match'](o.x, o.y)];
    t.n++; row[0]++; if (o.win) { t.win++; row[1]++; }
    return t;
  }
  const rate = p => p[0] ? p[1] / p[0] : 0;

  // Has the level been solved by this tally?
  function solved(L, t) {
    const g = L.goal;
    if (L.rule === 'smooth') return rate(t.rows[0]) === 1 && rate(t.rows[1]) > g.over;
    const p = t.win / t.n;
    return g.over ? p > g.over : p >= g.from && p <= g.to;
  }
  const api = { cos2, mod, gap, sources, rules, round, tally, count, rate, solved };
  if (typeof module !== 'undefined') module.exports = api; else root.E = api;
})(this);
