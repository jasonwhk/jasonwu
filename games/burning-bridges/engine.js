/* Islands and bridges. 'AB' is a bridge that burns behind you, 'A>B' one that only goes from A to B, 'A=B' a stone one that never burns. */
export function read(L) {
  return { ...L, names: Object.keys(L.islands), bridges: L.bridges.map(b => ({ a: b[0], b: b.at(-1), way: b.includes('>'), stone: b.includes('=') })) };
}
export const wood = P => P.bridges.filter(b => !b.stone).length;
/* The island at the other end if bridge b can be crossed from `at`, or null. */
export const across = (b, at) => b.a === at ? b.b : b.b === at && !b.way ? b.a : null;
export const open = (P, burnt, at) => P.bridges.map((b, i) => [i, burnt.has(i) ? null : across(b, at)]).filter(q => q[1]);
export const won = (P, burnt, at) => burnt.size === wood(P) && (!P.home || P.home === at);

/* Euler's rule: without stone bridges, either no island is odd, or two are and she stands on one of them (and ends on the other). */
function possible(P, at, burnt) {
  if (P.bridges.some(b => b.stone)) return true; const n = {}; P.bridges.forEach((b, i) => { if (!burnt.has(i)) for (const e of [b.a, b.b]) n[e] = (n[e] || 0) + 1; });
  const odd = Object.keys(n).filter(e => n[e] % 2); return odd.length ? odd.length === 2 && odd.includes(at) && (!P.home || (odd.includes(P.home) && P.home !== at)) : !P.home || P.home === at;
}
/* A way to burn everything from here, as bridge numbers, or null. */
export function walk(P, at, burnt = new Set()) {
  if (!possible(P, at, burnt)) return null; const seen = new Set(), way = [], gone = new Set(burnt);
  const go = at => {
    if (won(P, gone, at)) return true; const key = at + [...gone].sort((a, b) => a - b).join(); if (seen.has(key)) return false; seen.add(key);
    for (const [i, to] of open(P, gone, at)) { const stone = P.bridges[i].stone; if (!stone) gone.add(i); way.push(i); if (go(to)) return true; way.pop(); if (!stone) gone.delete(i); }
    return false;
  };
  return go(at) ? way : null;
}
/* Places to stand and bridges to build that make it work: [{ at, build: ['AB', ...], way }]. */
export function answers(P, limit = 1, at = P.start, left = P.build || 0) {
  const out = [], pairs = P.names.flatMap((a, i) => P.names.slice(i + 1).map(b => a + b));
  (function add(n, from, build) {
    if (out.length >= limit) return;
    if (!n) { const Q = { ...P, bridges: [...P.bridges, ...build.map(b => ({ a: b[0], b: b[1], built: true }))] }; for (const s of at ? [at] : P.names) { const way = walk(Q, s); if (way) { out.push({ at: s, build, way }); if (out.length >= limit) return; } } return; }
    for (let i = from; i < pairs.length; i++) add(n - 1, i, [...build, pairs[i]]);
  })(left, 0, []);
  return out;
}
