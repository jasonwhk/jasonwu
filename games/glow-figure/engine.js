/* Every jar counts its number times its light. A level can change the kinds of light (digits) and which jars a tap changes (wires). */
export const digits = L => L.digits || [0, 1];
export const value = (L, s) => L.jars.reduce((a, w, i) => a + w * s[i], 0);
export const start = L => L.jars.map(() => 0);
/* A tap moves a jar, and all jars wired to it, on to the next kind of light. */
export function tap(L, s, i, n = 1) { const d = digits(L), t = [...s]; for (const j of [i, ...(L.wires?.[i] || [])]) t[j] = d[(d.indexOf(t[j]) + n) % d.length]; return t; }
export const lit = s => s.filter(Boolean).length;
export const rules = (L, s) => (!L.max || lit(s) <= L.max) && (!L.apart || s.every((d, i) => !d || !s[i + 1]));
export const solved = (L, s) => value(L, s) === L.want && rules(L, s);
/* All ways from s to a solution, as numbers of taps per jar. */
export function ways(L, s = start(L)) {
  const all = [], n = digits(L).length, go = (i, t, way) => { if (i === t.length) { if (solved(L, t)) all.push(way); return; } for (let k = 0; k < n; k++) go(i + 1, tap(L, t, i, k), [...way, k]); };
  go(0, s, []); return all;
}
