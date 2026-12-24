/* A balance. Each pan is { x, n, crate }: x elephants (counted in parts of 1/den), n tonnes, both negative for balloons,
   and perhaps crate { k, x, n }: k closed crates that each hold x elephants and n tonnes. */
export function read(text) {
  const den = +(text.match(/x\/(\d)/)?.[1] || 1);
  const side = s => {
    const out = { x: 0, n: 0, crate: null };
    s = s.replace(/\s/g, '').replace(/(\d+)\(x([+-]\d+)\)/, (_, k, n) => { out.crate = { k: +k, x: den, n: +n }; return ''; });
    for (const t of s.match(/[+-]?[^+-]+/g) || []) { if (t.includes('/')) out.x += t[0] === '-' ? -1 : 1; else if (t.includes('x')) { const c = t.replace('x', ''); out.x += den * (c === '' || c === '+' ? 1 : c === '-' ? -1 : +c); } else out.n += +t; }
    return out;
  };
  const [l, r] = text.split('='); return { l: side(l), r: side(r), den };
}
const both = (S, f) => ({ ...S, l: f(S.l), r: f(S.r) });
export const addX = (S, v) => both(S, p => ({ ...p, x: p.x + v }));
export const addN = (S, v) => both(S, p => ({ ...p, n: p.n + v }));
export const unpack = (S, side) => { const p = S[side], c = p.crate; return { ...S, [side]: { x: p.x + c.k * c.x, n: p.n + c.k * c.n, crate: null } }; };
export const canSplit = (S, k) => ['l', 'r'].every(q => { const p = S[q]; return p.x % k === 0 && p.n % k === 0 && (!p.crate || p.crate.k % k === 0); }) && [S.l, S.r].some(p => p.x || p.n || p.crate);
export const split = (S, k) => both(S, p => { const c = p.crate, q = { x: p.x / k, n: p.n / k, crate: c && { ...c, k: c.k / k } }; return q.crate?.k === 1 ? { x: q.x + c.x, n: q.n + c.n, crate: null } : q; }); // a crate that is left alone opens by itself
/* den times everything, so that every part of an elephant becomes a whole one. */
export const whole = S => { const q = S.den; return { den: 1, ...Object.fromEntries(['l', 'r'].map(s => { const p = S[s]; return [s, { x: p.x, n: p.n * q, crate: p.crate && { k: p.crate.k * q, x: p.crate.x / q, n: p.crate.n } }]; })) }; };
/* The answer if one elephant stands alone, or null. */
export function answer(S) { for (const [a, b] of [[S.l, S.r], [S.r, S.l]]) if (a.x === S.den && !a.n && !a.crate && !b.x && !b.crate) return b.n; return null; }
export const key = S => JSON.stringify([S.l, S.r, S.den]);
/* Everything a player can do, as [name, new state]. */
export function moves(S) {
  const out = []; for (const q of ['l', 'r']) { const p = S[q]; if (p.crate) out.push(['crate ' + q, unpack(S, q)]); if (p.n) out.push(['n ' + q, addN(S, -p.n)]); const w = Math.trunc(p.x / S.den), part = p.x % S.den; if (w) out.push(['x ' + q, addX(S, -Math.sign(w) * S.den)]); if (part) out.push(['part ' + q, addX(S, -Math.sign(part))]); }
  for (const k of [2, 3, 5]) if (canSplit(S, k)) out.push(['split ' + k, split(S, k)]); if (S.den > 1) out.push(['whole', whole(S)]);
  return out;
}
export function solve(S) {
  let row = [{ S, way: [] }]; const seen = new Set([key(S)]); if (answer(S) !== null) return [];
  for (let d = 0; d < 14 && row.length; d++) { const next = []; for (const q of row) for (const [name, T] of moves(q.S)) { if (Math.max(Math.abs(T.l.x), Math.abs(T.r.x)) > 12 * T.den) continue; const way = [...q.way, name]; if (answer(T) !== null) return way; const id = key(T); if (!seen.has(id)) { seen.add(id); next.push({ S: T, way }); } } row = next; }
  return null;
}
export function write(S) {
  const side = p => { const parts = []; if (p.crate) parts.push([1, `${p.crate.k === 1 ? '' : p.crate.k}(x ${p.crate.n < 0 ? '−' : '+'} ${Math.abs(p.crate.n)})`]);
    const w = Math.trunc(p.x / S.den), f = p.x % S.den; if (w) parts.push([w, `${Math.abs(w) === 1 ? '' : Math.abs(w)}x`]); if (f) parts.push([f, Math.abs(f) === 1 ? `x/${S.den}` : `${Math.abs(f)}x/${S.den}`]); if (p.n) parts.push([p.n, String(Math.abs(p.n))]);
    parts.sort((a, b) => (a[0] < 0) - (b[0] < 0)); return parts.length ? parts.map(([s, t], i) => i ? ` ${s < 0 ? '−' : '+'} ${t}` : `${s < 0 ? '−' : ''}${t}`).join('') : '0'; };
  return `${side(S.l)} = ${side(S.r)}`;
}
/* Does this weight for one elephant keep the balance level? */
export const level = (S, x) => { const w = p => p.x / S.den * x + p.n + (p.crate ? p.crate.k * (p.crate.x / S.den * x + p.crate.n) : 0); return Math.abs(w(S.l) - w(S.r)) < 1e-9; };
