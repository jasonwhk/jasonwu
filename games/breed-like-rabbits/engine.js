/* A hutch is a list of exponents, one per base. Multiplying adds them, dividing subtracts them. */
export const mix = (a, b, op) => a.map((x, i) => op === '÷' ? x - b[i] : x + b[i]);
export const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
export const amount = (L, h) => h.reduce((v, e, i) => v * L.base[i] ** e, 1);
export const ops = L => L.div ? ['×', '÷'] : ['×'];
/* Fewest matings from a set of hutches, as [first, second, sign]. */
export function solve(L, have = L.have, max = 7) {
  const dist = h => Math.max(...h.map((x, i) => Math.abs(L.want[i] - x)));
  const go = (set, way, left) => {
    if (set.some(h => same(h, L.want))) return way; if (!left) return null;
    const top = Math.max(...set.flat().map(Math.abs)); if (Math.max(...L.want.map(Math.abs)) > top * 2 ** left + 1e-9) return null;
    for (let a = set.length - 1; a >= 0; a--) for (let b = a; b >= 0; b--) for (const op of ops(L)) for (const [p, q] of op === '÷' && a !== b ? [[a, b], [b, a]] : [[a, b]]) {
      const h = mix(set[p], set[q], op); if (set.some(s => same(s, h)) || (left === 1 && !same(h, L.want))) continue; const r = go([...set, h], [...way, [p, q, op]], left - 1); if (r) return r;
    }
    return null;
  };
  for (let d = 0; d <= max; d++) { const r = go(have, [], d); if (r) return r; } return null;
}
