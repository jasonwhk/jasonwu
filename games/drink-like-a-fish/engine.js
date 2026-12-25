/* A move is [from, to]. T is the tap, D the drain, numbers are jugs. A jug is always poured until it is empty or the other one is full. */
export const start = L => L.fill ? [...L.fill] : L.jugs.map(() => 0);
export function pour(L, s, from, to) {
  const t = [...s]; if (from === to) return null;
  if (from === 'T') { if (!L.tap || to === 'D' || s[to] === L.jugs[to]) return null; t[to] = L.jugs[to]; return t; }
  if (from === 'D' || to === 'T' || !s[from]) return null; if (to === 'D') { if (!L.tap) return null; t[from] = 0; return t; }
  const n = Math.min(s[from], L.jugs[to] - s[to]); if (!n) return null; t[from] -= n; t[to] += n; return t;
}
/* Which jug serves which fish; null as long as one of them has to wait. */
export function serve(L, s) { const free = s.map((_, i) => i), out = []; for (const w of L.want) { const i = free.findIndex(j => s[j] === w); if (i < 0) return null; out.push(free.splice(i, 1)[0]); } return out; }
export function solve(L, from = start(L)) {
  const names = [...(L.tap ? ['T'] : []), ...L.jugs.keys(), ...(L.tap ? ['D'] : [])], seen = new Set([String(from)]); let row = [[from, []]];
  while (row.length) { const next = []; for (const [s, way] of row) { if (serve(L, s)) return way; for (const a of names) for (const b of names) { const t = pour(L, s, a, b); if (t && !seen.has(String(t))) { seen.add(String(t)); next.push([t, [...way, [a, b]]]); } } } row = next; }
  return null;
}
