/* Pieces of pie are whole numbers of crumbs, so that nothing is ever rounded. */
export const PIE = 3600;
export const gcd = (a, b) => b ? gcd(b, a % b) : a;
export const frac = n => { const g = gcd(n, PIE); return [n / g, PIE / g]; };
export const text = n => { const [a, b] = frac(n); return b === 1 ? String(a) : a > b ? `${Math.floor(a / b)} ${a % b}/${b}` : `${a}/${b}`; };
export const want = g => PIE * g.n / g.d;

/* Share pieces out so that every wish is met exactly. Returns which guest gets each piece (-1: left over), or null. */
export function share(pieces, wishes) {
  const order = pieces.map((p, i) => i).sort((a, b) => pieces[b] - pieces[a]), left = [...wishes], who = Array(pieces.length).fill(-1);
  let spare = pieces.reduce((s, p) => s + p, 0) - wishes.reduce((s, p) => s + p, 0); if (spare < 0) return null;
  const go = i => {
    if (i === order.length) return left.every(v => !v);
    const p = pieces[order[i]], tried = new Set();
    for (let g = 0; g < left.length; g++) { if (left[g] < p || tried.has(left[g])) continue; tried.add(left[g]); left[g] -= p; who[order[i]] = g; if (go(i + 1)) return true; left[g] += p; who[order[i]] = -1; }
    if (spare >= p) { spare -= p; if (go(i + 1)) return true; spare += p; }
    return false;
  };
  return go(0) ? who : null;
}
/* The shortest list of cuts [piece size, parts] after which everything can be shared, within `max` cuts. */
export function plan(pieces, wishes, knives, max) {
  let row = [{ p: [...pieces].sort((a, b) => b - a), cuts: [] }]; const seen = new Set();
  for (let n = 0; n <= max; n++) {
    const next = [];
    for (const s of row) { if (share(s.p, wishes)) return s.cuts; if (n === max) continue;
      for (const size of new Set(s.p)) for (const k of knives) { if (size % k || size / k < 60) continue; const p = [...s.p]; p.splice(p.indexOf(size), 1); for (let i = 0; i < k; i++) p.push(size / k); p.sort((a, b) => b - a); const key = p.join(); if (!seen.has(key)) { seen.add(key); next.push({ p, cuts: [...s.cuts, [size, k]] }); } } }
    row = next;
  }
  return null;
}
