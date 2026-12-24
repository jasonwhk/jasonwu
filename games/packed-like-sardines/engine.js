/* Cut a board into rectangles so that each holds one cat and as many squares as the cat wants fish. */

/* '.' is an empty square, '6' a cat who wants 6, '8=2³' the same with other words on the tag, '9=?' a cat who won't say. */
export function read(L) {
  const rows = L.map.map(r => r.trim().split(/\s+/)), cats = [];
  rows.forEach((r, y) => r.forEach((c, x) => { if (c !== '.') { const [v, tag] = c.split('='); cats.push({ x, y, v: +v, tag: tag || v }); } }));
  return { w: rows[0].length, h: rows.length, cats };
}
export const area = r => r.w * r.h;
export const holds = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
export const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/* The cat a tin is right for, or -1. */
export function fits(P, r) { const inside = P.cats.filter(c => holds(r, c.x, c.y)); return inside.length === 1 && inside[0].v === area(r) ? P.cats.indexOf(inside[0]) : -1; }
export const solved = (P, tins) => tins.length === P.cats.length && tins.every(t => fits(P, t) >= 0) && tins.reduce((s, t) => s + area(t), 0) === P.w * P.h;

/* All ways to fill the board, up to a limit. */
export function solve(P, limit = 2) {
  const choices = P.cats.map(c => {
    const list = [];
    for (let w = 1; w <= Math.min(P.w, c.v); w++) { if (c.v % w) continue; const h = c.v / w; if (h > P.h) continue;
      for (let x = Math.max(0, c.x - w + 1); x <= Math.min(c.x, P.w - w); x++) for (let y = Math.max(0, c.y - h + 1); y <= Math.min(c.y, P.h - h); y++) { const r = { x, y, w, h }; if (fits(P, r) >= 0) list.push(r); } }
    return list;
  });
  const out = [], put = [];
  (function go(left) {
    if (out.length >= limit) return;
    if (!left.length) return void (solved(P, put) && out.push([...put]));
    let best = null; for (const i of left) { const ok = choices[i].filter(r => !put.some(p => meet(p, r))); if (!best || ok.length < best.ok.length) best = { i, ok }; if (!ok.length) return; }
    for (const r of best.ok) { put.push(r); go(left.filter(i => i !== best.i)); put.pop(); }
  })(P.cats.map((_, i) => i));
  return out;
}
