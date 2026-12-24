import { kit, $, sound, seeded, tone, clamp } from '../math-kit/kit.js';
import { read, solve, fits, solved, meet, holds, area } from './engine.js';
import { LEVELS } from './levels.js';
import { cat, tin, sea, PAINT } from './art.js';

let P, tins, past, drag = null, cur = null, anchor = null, sum = '';
const box = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1 });
const right = t => fits(P, t) >= 0;

const k = kit({
  id: 'sardines', levels: LEVELS,
  box: () => [P.w * 100 + 60, P.h * 100 + 60],
  start(L) { P = read(L); tins = []; past = []; drag = anchor = cur = null; $('controls').innerHTML = '<p id="sum" aria-live="polite"></p>'; },
  canUndo: () => past.length > 0,
  undo() { tins = past.pop(); },
  hint() {
    const way = solve(P, 1)[0], next = way.map(r => [r, tins.some(t => same(t, r))]).filter(q => !q[1]).sort((a, b) => area(a[0]) - area(b[0]))[0];
    if (!next) return; put(next[0]); return k.won ? '' : `Here is one: ${area(next[0])} fish, ${next[0].w} × ${next[0].h}.`;
  },
  draw(v) {
    const live = drag ? box(drag.a, drag.b) : anchor && cur ? box(anchor, cur) : null; let s = sea(v, seeded(5)), W = P.w * 100, H = P.h * 100;
    s += `<g transform="translate(30 30)"><rect x="-20" y="-12" width="${W + 40}" height="${H + 40}" rx="22" fill="#0b5f66"/><rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" rx="22" fill="#d92b2b"/><rect x="-6" y="-6" width="${W + 12}" height="${H + 12}" rx="10" fill="#fff0c9"/>`;
    for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if ((x + y) % 2) s += `<rect x="${x * 100}" y="${y * 100}" width="100" height="100" fill="#ffe0a0"/>`;
    for (const t of tins) if (!live || !meet(live, t)) s += tin(t, right(t), PAINT[Math.max(0, fits(P, t)) % PAINT.length], P.cats);
    if (live) s += `<g opacity=".92">${tin(live, right(live), PAINT[Math.max(0, fits(P, live)) % PAINT.length], P.cats)}</g>`;
    P.cats.forEach((c, i) => { s += cat(c.x * 100 + 50, c.y * 100 + 52, i, c.tag, tins.some(t => holds(t, c.x, c.y) && right(t))); });
    if (cur) s += `<rect x="${cur[0] * 100 + 3}" y="${cur[1] * 100 + 3}" width="94" height="94" rx="12" fill="none" stroke="#0c3240" stroke-width="7"/>`;
    k.board.innerHTML = s + '</g>';
    if (live) sum = `${live.w} × ${live.h} = ${area(live)}`;
    const el = $('sum'); if (el) { el.textContent = sum; el.className = live && !right(live) ? 'no' : ''; }
    k.count(`${tins.filter(right).length} of ${P.cats.length} cats`);
  },
});
const same = (a, b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

function put(r) {
  past.push(tins); tins = [...tins.filter(t => !meet(t, r)), r]; sum = `${r.w} × ${r.h} = ${area(r)}`;
  right(r) ? sound.good(tins.filter(right).length - 1) : tone(200, { len: .12 });
  k.draw(); if (solved(P, tins)) k.win();
}
function take(x, y) { const t = tins.find(t => holds(t, x, y)); if (!t) return false; past.push(tins); tins = tins.filter(q => q !== t); sum = ''; sound.tap(); k.draw(); return true; }

const cell = e => { const [x, y] = k.at(e); return [Math.floor((x - 30) / 100), Math.floor((y - 30) / 100)]; };
const inside = c => c[0] >= 0 && c[1] >= 0 && c[0] < P.w && c[1] < P.h;
const board = k.board;
board.addEventListener('pointerdown', e => { const c = cell(e); if (k.won || drag || !inside(c)) return; cur = anchor = null; drag = { id: e.pointerId, a: c, b: c, moved: false }; try { board.setPointerCapture(e.pointerId); } catch {} if (!tins.some(t => holds(t, ...c))) k.draw(); });
board.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return; const c = cell(e), b = [clamp(c[0], 0, P.w - 1), clamp(c[1], 0, P.h - 1)];
  if (b[0] !== drag.b[0] || b[1] !== drag.b[1]) { drag.b = b; drag.moved = true; tone(300 + area(box(drag.a, b)) * 22, { len: .05, vol: .07 }); k.draw(); }
});
board.addEventListener('pointerup', e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (!d.moved) { if (!take(...d.a)) { sum = ''; k.draw(); } } else if (area(box(d.a, d.b)) > 1) put(box(d.a, d.b)); else { sum = ''; k.draw(); } });
board.addEventListener('pointercancel', () => { drag = null; k.draw(); });
board.addEventListener('keydown', e => {
  if (k.won) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (m) { e.preventDefault(); cur = cur ? [clamp(cur[0] + m[0], 0, P.w - 1), clamp(cur[1] + m[1], 0, P.h - 1)] : [0, 0]; k.draw(); }
  else if ((e.key === ' ' || e.key === 'Enter') && cur) { e.preventDefault(); if (anchor) { const r = box(anchor, cur); anchor = null; if (area(r) > 1) put(r); else k.draw(); } else if (!take(...cur)) { anchor = cur; k.draw(); } }
  else if (e.key === 'Escape') { anchor = null; k.draw(); }
});
k.first();
