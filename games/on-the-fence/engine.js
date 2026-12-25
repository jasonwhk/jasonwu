/* A map is a list of rows. # is grass in the field of the solution and s a sheep, both inside.
   . is grass outside, o a pond, t a tree, w a wolf. */
export function read(L) {
  const w = L.map[0].length, h = L.map.length, cells = L.map.flatMap((r, y) => [...r].map((c, x) => ({ x, y, c, i: y * w + x })));
  const best = new Set(cells.filter(q => '#s'.includes(q.c)).map(q => q.i)), sheep = cells.filter(q => q.c === 's').map(q => q.i);
  return { w, h, cells, sheep, wolves: cells.filter(q => q.c === 'w').map(q => q.i), blocked: new Set(cells.filter(q => 'otw'.includes(q.c)).map(q => q.i)), answer: best, area: best.size, fence: edges({ w, h }, best).length };
}
export const near = (M, i) => { const x = i % M.w, y = (i - x) / M.w; return [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]].map(([a, b]) => a < 0 || b < 0 || a >= M.w || b >= M.h ? -1 : b * M.w + a); };
/* Every side of a square with field on one side only: [cell, side], side 0 to 3 from the top clockwise. */
export const edges = (M, on) => [...on].flatMap(i => near(M, i).flatMap((j, d) => on.has(j) ? [] : [[i, d]]));
export function parts(M, on) { const left = new Set(on); let n = 0; while (left.size) { n++; const q = [left.values().next().value]; left.delete(q[0]); while (q.length) for (const j of near(M, q.pop())) if (left.delete(j)) q.push(j); } return n; }
export const solved = (M, on) => on.size === M.area && edges(M, on).length === M.fence && M.sheep.every(i => on.has(i)) && parts(M, on) === 1;
