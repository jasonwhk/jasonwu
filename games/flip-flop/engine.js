/* Flip-flops on a beach. Positions count half squares, so 0, 2, 4 are lines between squares and 1, 3, 5 are middles.
   A shoe lies on two squares: x, y is its heel, d where the toes point (0 up, 1 right, 2 down, 3 left), left = is it a left shoe.
   Tools: v and h mirrors at x or y = at, diagonal mirrors d (y = x + at) and u (x + y = at), turns r around x, y by q quarters
   clockwise, and waves s that push by dx, dy squares. */
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const isMirror = t => 'vhdu'.includes(t.k);
export function move(t, x, y) {
  if (t.k === 'v') return [2 * t.at - x, y];
  if (t.k === 'h') return [x, 2 * t.at - y];
  if (t.k === 'd') return [y - t.at, x + t.at];
  if (t.k === 'u') return [t.at - y, t.at - x];
  if (t.k === 's') return [x + 2 * t.dx, y + 2 * t.dy];
  let a = x - t.x, b = y - t.y; for (let i = 0; i < t.q; i++) [a, b] = [-b, a]; return [t.x + a, t.y + b];
}
export const toes = s => [s.x + 2 * DIR[s.d][0], s.y + 2 * DIR[s.d][1]];
export function use(t, s) {
  const [x, y] = move(t, s.x, s.y), [a, b] = move(t, ...toes(s));
  return { x, y, d: DIR.findIndex(v => v[0] * 2 === a - x && v[1] * 2 === b - y), left: isMirror(t) ? !s.left : s.left };
}
/* What is wrong with a landing: 'sea', 'rock', or nothing. */
export function trouble(L, s) {
  for (const [x, y] of [[s.x, s.y], toes(s)]) { if (x < 0 || y < 0 || x > 2 * L.w || y > 2 * L.h) return 'sea'; if ((L.rocks || []).some(r => r[0] * 2 + 1 === x && r[1] * 2 + 1 === y)) return 'rock'; }
  return null;
}
const name = s => `${s.x},${s.y},${s.d},${s.left ? 'L' : 'R'}`;
export const key = shoes => shoes.map(name).sort().join(' ');
export const step = (L, shoes, t) => { const next = shoes.map(s => use(t, s)); return next.some(s => trouble(L, s)) ? null : next; };
/* The shortest list of tool numbers from these shoes to the prints. */
export function solve(L, shoes = L.shoes, goal = key(L.prints)) {
  let row = [{ shoes, way: [] }]; const seen = new Set([key(shoes)]); if (key(shoes) === goal) return [];
  while (row.length) { const next = []; for (const s of row) for (let i = 0; i < L.tools.length; i++) { const to = step(L, s.shoes, L.tools[i]); if (!to) continue; const id = key(to); if (id === goal) return [...s.way, i]; if (!seen.has(id)) { seen.add(id); next.push({ shoes: to, way: [...s.way, i] }); } } row = next; }
  return null;
}
