/* Every function returns the full list of possibilities, in an order that shows the groups. The answer of a level is the length of its list. */
export const product = (...sets) => sets.reduce((all, set) => all.flatMap(a => [...set].map(x => [...a, x])), [[]]);
export const orders = s => { const l = [...s]; if (l.length < 2) return [l]; const out = [], seen = new Set(); l.forEach((x, i) => { if (seen.has(x)) return; seen.add(x); for (const r of orders(l.filter((_, j) => j !== i))) out.push([x, ...r]); }); return out; };
export const choose = (s, n) => { const l = [...s]; if (!n) return [[]]; return l.flatMap((x, i) => choose(l.slice(i + 1), n - 1).map(r => [x, ...r])); };
export const paths = (a, b, wolf) => orders('R'.repeat(a) + 'U'.repeat(b)).filter(p => { let x = 0, y = 0; return !wolf || !p.some(d => { d === 'R' ? x++ : y++; return x === wolf[0] && y === wolf[1]; }); });
export const hops = n => n === 0 ? [[]] : [1, 2].filter(h => h <= n).flatMap(h => hops(n - h).map(r => [h, ...r]));
export const shares = (n, k) => k === 1 ? [[n]] : Array.from({ length: n + 1 }, (_, i) => n - i).flatMap(i => shares(n - i, k - 1).map(r => [i, ...r]));
export const pairs = s => { const [a, ...l] = [...s]; return !a ? [[]] : l.flatMap((b, i) => pairs(l.filter((_, j) => j !== i)).map(r => [a + b, ...r])); };
