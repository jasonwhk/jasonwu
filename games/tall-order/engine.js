/* A plan is a list of rows of digits, the number of blocks on each square. o is water, nothing can stand there.
   The front giraffe stands below the plan, the side giraffe to the right of it. */
export function read(L) {
  const n = L.plan.length, cells = L.plan.flatMap((r, y) => [...r].map((c, x) => ({ x, y, i: y * n + x, wet: c === 'o' }))), sol = L.plan.join('').split('').map(c => +c || 0);
  return { n, cells, sol, top: L.top || 4, front: front(n, sol), side: side(n, sol), total: sum(sol) };
}
export const sum = h => h.reduce((a, b) => a + b, 0);
const range = n => [...Array(n).keys()];
export const front = (n, h) => range(n).map(x => Math.max(...range(n).map(y => h[y * n + x])));
/* From the right hand side, the front row is on the left. */
export const side = (n, h) => range(n).map(k => Math.max(...range(n).map(x => h[(n - 1 - k) * n + x])));
const same = (a, b) => a.every((v, i) => v === b[i]);
export const solved = (M, h) => sum(h) === M.total && same(front(M.n, h), M.front) && same(side(M.n, h), M.side);
/* The highest each square can be, and with that the largest number of blocks. */
export const roof = M => M.cells.map(q => q.wet ? 0 : Math.min(M.front[q.x], M.side[M.n - 1 - q.y]));
/* The smallest number of blocks: every tower of the views has to stand somewhere, and one tower can serve both. */
export function least(M) {
  const cap = roof(M), lines = [...M.front.map((h, x) => ({ h, at: q => q.x === x })), ...M.side.map((h, k) => ({ h, at: q => q.y === M.n - 1 - k }))].filter(l => l.h); let best = 1e9;
  const go = (i, h) => { const s = sum(h); if (s >= best) return; while (i < lines.length && M.cells.some(q => lines[i].at(q) && h[q.i] === lines[i].h)) i++; if (i === lines.length) { best = s; return; } for (const q of M.cells) if (lines[i].at(q) && cap[q.i] >= lines[i].h) { const t = [...h]; t[q.i] = lines[i].h; go(i + 1, t); } };
  go(0, M.cells.map(() => 0)); return best;
}
