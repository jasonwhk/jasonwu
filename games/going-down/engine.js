/* A lift whose few buttons do sums. '+5' and '-3' add, 'x2' doubles the floor number, '/2' halves it, 'x-1' swaps plus and minus. */
export function press(L, at, b) {
  let to; if (b === 'x-1') to = -at; else if (b[0] === 'x') to = at * +b.slice(1); else if (b[0] === '/') to = at / +b.slice(1); else to = at + +b;
  to += 0; if (!Number.isInteger(to)) return { why: 'half' }; if (to > L.top) return { why: 'top' }; if (to < L.bottom) return { why: 'bottom' }; if (L.shut?.includes(to)) return { why: 'shut', to }; return { to };
}
/* The shortest list of button numbers that visits every floor in `stops`, in any order. */
export function solve(L, at = L.from, left = L.stops) {
  let row = [{ at, left: left.filter(f => f !== at), way: [] }]; const id = q => `${q.at}|${q.left}`, seen = new Set([id(row[0])]); if (!row[0].left.length) return [];
  while (row.length) { const next = []; for (const q of row) for (let i = 0; i < L.buttons.length; i++) { const { to, why } = press(L, q.at, L.buttons[i]); if (why || to === q.at) continue; const n = { at: to, left: q.left.filter(f => f !== to), way: [...q.way, i] }; if (!n.left.length) return n.way; if (!seen.has(id(n))) { seen.add(id(n)); next.push(n); } } row = next; }
  return null;
}
export const show = n => n < 0 ? `−${-n}` : String(n);
export const label = b => b === 'x-1' ? '× (−1)' : b[0] === 'x' ? `× ${b.slice(1)}` : b[0] === '/' ? `÷ ${b.slice(1)}` : b[0] === '+' ? `+ ${b.slice(1)}` : `− ${b.slice(1)}`;
/* The sum behind a ride, as a line of text. */
export const sum = (at, b, to) => `${show(at)} ${label(b)} = ${show(to)}`;
