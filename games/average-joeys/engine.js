const sorted = v => [...v].sort((a, b) => a - b), sum = v => v.reduce((a, b) => a + b, 0);
export const TOP = 10;
export const stats = {
  mean: v => sum(v) / v.length,
  median: v => { const s = sorted(v), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; },
  mode: v => { const c = {}; for (const x of v) c[x] = (c[x] || 0) + 1; const m = Math.max(...Object.values(c)), best = Object.keys(c).filter(x => c[x] === m); return m > 1 && best.length === 1 ? +best[0] : null; },
  range: v => Math.max(...v) - Math.min(...v), highest: v => Math.max(...v),
  spread: v => { const m = stats.mean(v); return sum(v.map(x => Math.abs(x - m))) / v.length; },
  below: v => { const m = stats.mean(v); return v.filter(x => x < m - 1e-9).length; }, above: v => { const m = stats.mean(v); return v.filter(x => x > m + 1e-9).length; },
  different: v => new Set(v).size,
};
export const met = (v, [name, want]) => { const x = stats[name](v); return x !== null && Math.abs(x - want) < 1e-9; };
export const solved = (L, v) => L.goals.every(g => met(v, g));
/* All solutions, up to max. ? in the level is a joey that can be moved. */
export function solve(L, max = 1e9) { const out = [], v = [...L.v], go = i => { if (out.length >= max) return; if (i === v.length) { if (solved(L, v)) out.push([...v]); return; } if (L.v[i] !== null) return go(i + 1); for (let h = 0; h <= TOP; h++) { v[i] = h; go(i + 1); } v[i] = null; }; go(0); return out; }
