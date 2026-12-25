/* A case is numbers n, one sign per gap (? while it is empty) and brackets as [first, last] number. */
export const signs = L => L.gaps ? [...L.gaps] : L.n.slice(1).map(() => '?');
export function tokens(n, ops, br) { const t = []; n.forEach((v, i) => { for (const b of br) if (b[0] === i) t.push('('); t.push(v); for (const b of br) if (b[1] === i) t.push(')'); if (i < ops.length) t.push(ops[i]); }); return t; }
const calc = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
/* One step of the calculation: innermost bracket first, then × and ÷, then + and −, always from the left. Returns the new list and where it worked. */
export function step(t) {
  let a = -1, b = t.length; for (let i = 0; i < t.length; i++) { if (t[i] === '(') a = i; if (t[i] === ')') { b = i; break; } }
  if (b === t.length) a = -1; if (b - a === 2) return { t: [...t.slice(0, a), t[a + 1], ...t.slice(b + 1)], from: a, to: b };
  let at = -1; for (let i = a + 1; i < b && at < 0; i++) if (t[i] === '×' || t[i] === '÷') at = i; for (let i = a + 1; i < b && at < 0; i++) if (t[i] === '+' || t[i] === '−') at = i;
  let v = calc[t[at]](t[at - 1], t[at + 1]); if (Math.abs(v - Math.round(v)) < 1e-9) v = Math.round(v);
  const alone = t[at - 2] === '(' && t[at + 2] === ')', k = alone ? 1 : 0; return { t: [...t.slice(0, at - 1 - k), v, ...t.slice(at + 2 + k)], from: at - 1 - k, to: at + 1 + k };
}
export function steps(t) { const all = []; while (t.length > 1) { const s = step(t); all.push({ t, from: s.from, to: s.to }); t = s.t; } return { all, value: t[0] }; }
export const value = (n, ops, br) => steps(tokens(n, ops, br)).value;
/* Every way to put up to L.br brackets around two or more numbers, but not around everything. */
export function brackets(L) {
  const m = L.n.length, one = []; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) if (b - a < m - 1) one.push([a, b]); const all = [[]]; if (L.br) for (const p of one) all.push([p]);
  if (L.br > 1) one.forEach((p, i) => one.slice(i + 1).forEach(q => { if (!cross(p, q)) all.push([p, q]); })); return all;
}
export const cross = (p, q) => p[0] < q[0] ? q[0] <= p[1] && p[1] < q[1] : p[0] > q[0] ? p[0] <= q[1] && q[1] < p[1] : false;
export function solve(L) {
  const out = [], base = signs(L), go = (i, ops) => { if (i === base.length) { for (const br of brackets(L)) { const v = value(L.n, ops, br); if (Math.abs(v - L.want) < 1e-9) out.push({ ops, br }); } return; } for (const o of base[i] === '?' ? L.use : [base[i]]) go(i + 1, [...ops, o]); };
  go(0, []); return out.sort((a, b) => a.br.length - b.br.length);
}
