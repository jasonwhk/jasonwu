/* The curves a track can have. In `form`, {m} is a plain number, {b+} a number that is added, and {h-} one that is subtracted. */
export const KINDS = {
  line: { form: 'y = {m} x {b+}', f: p => x => p.m * x + p.b },
  vee: { form: 'y = {a} |x {h-}| {k+}', f: p => x => p.a * Math.abs(x - p.h) + p.k },
  bowl: { form: 'y = {a} (x {h-})² {k+}', f: p => x => p.a * (x - p.h) ** 2 + p.k },
  roots: { form: 'y = {a} (x {r-}) (x {s-})', f: p => x => p.a * (x - p.r) * (x - p.s) },
  cube: { form: 'y = {a} (x {h-})³ {k+}', f: p => x => p.a * (x - p.h) ** 3 + p.k },
  wave: { form: 'y = {a} sin({n} x) {k+}', f: p => x => p.a * Math.sin(p.n * x) + p.k },
  grow: { form: 'y = {g}ˣ {k+}', f: p => x => p.g ** x + p.k },
};
export const NEAR = .22, CRASH = .6;
export const curve = (L, p) => KINDS[L.kind].f(p);
/* Every x from left to right where the track is on the map. */
export function ride(L, p) {
  const f = curve(L, p), got = L.cocoa.map(([x, y]) => Math.abs(f(x) - y) < NEAR);
  /* The first snowman the track comes too close to. */
  let crash = null;
  for (let x = -L.size; x <= L.size && crash === null; x += .02) { const y = f(x); if (Math.abs(y) <= L.size + 1 && (L.snow || []).some(s => Math.hypot(s[0] - x, s[1] - y) < CRASH)) crash = x; }
  return { got, crash, ok: crash === null && got.every(Boolean) };
}
export const steps = q => { const out = []; for (let i = 0, v = q.min; v <= q.max + 1e-9; v = q.min + ++i * q.step) out.push(+v.toFixed(4)); return out; };
export function solutions(L) {
  const names = Object.keys(L.dials), out = [];
  (function go(i, p) { if (i === names.length) { if (ride(L, p).ok) out.push({ ...p }); return; } for (const v of steps(L.dials[names[i]])) go(i + 1, { ...p, [names[i]]: v }); })(0, {});
  return out;
}
export const show = v => { const s = Math.abs(v), w = Math.floor(s + 1e-9), r = s - w, f = r < .01 ? '' : { .25: '¼', .5: '½', .75: '¾', .2: '⅕', .1: '⅒' }[+r.toFixed(2)] ?? r.toFixed(2).slice(1); return (v < 0 ? '−' : '') + (w || !f ? w : '') + f; };
export const write = (L, p) => KINDS[L.kind].form.replace(/\{(\w)([+-]?)\}/g, (_, q, s) => s ? (() => { const v = s === '-' ? -p[q] : p[q]; return `${v < 0 ? '−' : '+'} ${show(Math.abs(v))}`; })() : show(p[q]));
