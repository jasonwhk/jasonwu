import { kit, $, sound, tone, calm } from '../math-kit/kit.js';
import { PIE, text, want, plan, share } from './engine.js';
import { LEVELS, read } from './levels.js';
import { pie, plate, guest, room, cloth, sector } from './art.js';

const T = Math.PI * 2, TABLE = 118, SERVE = 250;
let L, wishes, pieces, cuts, past, sel, drag = null, ids, wide = false;
const copy = () => ({ pieces: pieces.map(p => ({ ...p })), cuts, sel });
const on = g => pieces.filter(p => p.at === g).sort((a, b) => a.since - b.since), got = g => on(g).reduce((s, p) => s + p.size, 0);

const k = kit({
  id: 'crust', levels: LEVELS,
  box: (_, aspect) => { wide = aspect > 1; return wide ? [Math.max(420, L.pies * 135), 408] : [400, L.pies > 2 ? 505 : 430]; },
  start(l) {
    L = l; wishes = L.want.map(read); ids = 0; cuts = L.cuts; past = []; drag = null;
    pieces = Array.from({ length: L.pies }, (_, i) => ({ id: ids++, size: PIE, pie: i, a: 0, at: -1, since: 0 })); sel = L.pies === 1 ? 0 : null;
    $('controls').innerHTML = `<div id="knives">${L.knives.map(n => `<button data-cut="${n}">Cut in ${n}</button>`).join('')}</div>`;
  },
  canUndo: () => past.length > 0,
  undo() { ({ pieces, cuts, sel } = past.pop()); },
  hint, draw, press(t) { if (t.dataset.g) serve(+t.dataset.g); else pick(+t.dataset.p); },
});
const spots = () => wide || L.pies < 3 ? { r: Math.min(78, 400 / L.pies / 2 - 8), at: i => [k.view.x + k.view.w / 2 + (i - (L.pies - 1) / 2) * (Math.min(78, 400 / L.pies / 2 - 8) * 2 + 14), SERVE + (wide ? 68 : 90)] }
  : { r: 55, at: i => [200 + (i === 2 && L.pies === 3 ? 0 : i % 2 ? 72 : -72), SERVE + 64 + (i >> 1) * 122] };
const seat = g => { const w = Math.min(130, (wide ? k.view.w - 20 : 400) / wishes.length); return [k.view.x + k.view.w / 2 + (g - (wishes.length - 1) / 2) * w, w]; };

function draw(v) {
  const { r, at } = spots(); let s = room(v, TABLE), over = ''; const R = Math.min(40, seat(0)[1] / 2 - 4);
  wishes.forEach((w, g) => {
    const [x] = seat(g), full = got(g) === want(w), k2 = Math.min(1.08, R / 36);
    s += `<g transform="translate(${x} ${TABLE - 24}) scale(${k2})">${guest(g, full)}</g>`;
  });
  s += `<rect x="${v.x}" y="${TABLE}" width="${v.w}" height="${SERVE - TABLE}" fill="#fff6ef"/><rect x="${v.x}" y="${TABLE}" width="${v.w}" height="6" fill="#ecd3c6"/>` + cloth(v, SERVE - 22);
  wishes.forEach((w, g) => {
    const [x, W] = seat(g), need = want(w), have = got(g), q = R * .8; let a = 0, inner = '';
    inner += `<path d="${sector(q, 0, T * Math.min(1, need / PIE))}" fill="#f8d4c8" stroke="#dba394" stroke-width="1.500" stroke-dasharray="4 3"/>`;
    for (const p of on(g)) { const lift = Math.floor(a / PIE + 1e-9) * 7; inner += `<g class="tap piece" data-p="${p.id}" data-f="p${p.id}" tabindex="0" role="button" aria-label="Piece of ${text(p.size)}, take it back" transform="translate(0 ${-lift})">${drag?.id === p.id && drag.moved ? '' : pie(q, T * a / PIE, T * (a + p.size) / PIE)}</g>`; a += p.size; }
    s += `<g class="tap guest" data-g="${g}" data-f="g${g}" tabindex="0" role="button" aria-label="Guest ${g + 1} wants ${w.w}, has ${have ? text(have) : 'nothing'}"><rect x="${x - W / 2}" y="${TABLE - 90}" width="${W}" height="${SERVE - TABLE + 66}" fill="transparent"/><g transform="translate(${x} ${TABLE + 46})">${plate(R)}${inner}</g><text x="${x}" y="${TABLE + 107}" text-anchor="middle" font-size="${wishes.length > 4 ? 19 : 23}" fill="${have === need ? '#1d7a4c' : '#3b1420'}">${w.w}${have === need ? ' ✓' : ''}</text></g>`;
  });
  for (let i = 0; i < L.pies; i++) { const [x, y] = at(i); s += `<g transform="translate(${x} ${y})"><circle r="${r}" cy="4" fill="#3b142030"/><circle r="${r}" fill="#cfd6d8" stroke="#8b979c" stroke-width="2"/></g>`; }
  for (const p of pieces) if (p.at < 0) {
    const [x, y] = at(p.pie), lifted = drag?.id === p.id && drag.moved, a = T * p.a / PIE, b = T * (p.a + p.size) / PIE; if (lifted) continue;
    const art = `<g class="tap piece" data-p="${p.id}" data-f="p${p.id}" tabindex="0" role="button" aria-label="${p.size === PIE ? 'Whole pie' : `Piece of ${text(p.size)}`}${p.id === sel ? ', picked' : ''}" transform="translate(${x} ${y})">${pie(r - 4, a, b, p.id === sel)}</g>`;
    if (p.id === sel) over = art + label(p, x, y, r); else s += art;
  }
  s += over;
  if (drag?.moved) { const p = pieces[pieces.findIndex(p => p.id === drag.id)], h = T * p.size / PIE / 2; s += `<g transform="translate(${drag.x} ${drag.y - 14})" pointer-events="none">${pie(r - 4, -h, h, true)}</g>` + `<g pointer-events="none">${tag(text(p.size), drag.x, drag.y - r - 26)}</g>`; }
  k.board.innerHTML = s;
  k.count(cuts === 1 ? '1 cut left' : `${cuts} cuts left`);
  const p = pieces.find(p => p.id === sel); for (const b of document.querySelectorAll('#knives button')) b.disabled = !cuts || !p || p.at >= 0;
}
const tag = (t, x, y) => `<g transform="translate(${x} ${y})"><rect x="${-9 - t.length * 6.500}" y="-17" width="${18 + t.length * 13}" height="30" rx="15" fill="#3b1420"/><text y="6" text-anchor="middle" font-size="21" fill="#ffe3da">${t}</text></g>`;
const label = (p, x, y, r) => { const m = T * (p.a + p.size / 2) / PIE, d = p.size === PIE ? 0 : r * .62; return `<g pointer-events="none">${tag(text(p.size), x + Math.sin(m) * d, y - Math.cos(m) * d)}</g>`; };

function pick(id) {
  const p = pieces.find(p => p.id === id); if (!p || k.won) return;
  if (p.at >= 0) { past.push(copy()); p.at = -1; sel = id; sound.tap(); } else { sel = sel === id && L.pies > 1 ? null : id; sound.tap(); }
  k.draw();
}
function serve(g, id = sel) {
  const p = pieces.find(p => p.id === id); if (k.won) return;
  if (!p || p.at >= 0) return void k.tell(got(g) === want(wishes[g]) ? 'This guest is happy.' : `${wishes[g].w} for this guest. First tap a piece, or drag it here.`);
  if (got(g) + p.size > want(wishes[g])) { sound.bad(); k.draw(); return void k.tell(`${got(g) ? `${text(got(g))} + ${text(p.size)} = ${text(got(g) + p.size)}. ` : ''}That is more than ${wishes[g].w}.`); }
  past.push(copy()); p.at = g; p.since = past.length; sel = null;
  const now = got(g), parts = on(g).map(q => text(q.size)).join(' + '), done = wishes.filter((w, i) => got(i) === want(w)).length;
  now === want(wishes[g]) ? sound.good(done - 1) : sound.tap();
  k.tell(on(g).length > 1 ? `${parts} = ${text(now)}${now === want(wishes[g]) && text(now) !== wishes[g].w ? ` = ${wishes[g].w}` : ''}` : now === want(wishes[g]) ? `Exactly ${wishes[g].w}.` : `${text(now)} so far. This guest wants ${wishes[g].w}.`);
  k.draw(); if (done === wishes.length) k.win();
}
function cut(n) {
  const p = pieces.find(p => p.id === sel); if (!p || !cuts || k.won) return;
  if (p.size % n || p.size / n < 60) return void k.tell('That piece is too small to cut again.');
  past.push(copy()); cuts--; const made = Array.from({ length: n }, (_, i) => ({ id: ids++, size: p.size / n, pie: p.pie, a: p.a + i * p.size / n, at: -1, since: 0 }));
  pieces = pieces.flatMap(q => q === p ? made : [q]); sel = made[0].id; tone(1500, { len: .07, to: 500, type: 'sawtooth', vol: .05 });
  k.tell(`${text(p.size)} cut in ${n}: every piece is ${text(p.size / n)} of a pie.`); k.draw();
}
function hint() {
  const w = wishes.map(want), way = plan(pieces.map(p => p.size), w, L.knives, cuts);
  if (!way) return 'With these pieces it can’t work any more. Undo a cut and try another way.';
  if (way.length) { const c = pieces.find(p => p.size === way[0][0]); if (c.at >= 0) return `One of the pieces of ${text(c.size)} has to be cut again. Take it back first.`; sel = c.id; k.draw(); return `Cut this piece of ${text(c.size)} in ${way[0][1]}.`; }
  const who = share(pieces.map(p => p.size), w), sums = w.map((_, g) => pieces.filter((_, i) => who[i] === g).map(p => text(p.size)).join(' + ')), g = w.findIndex((v, i) => got(i) !== v);
  return `No more cuts needed. ${wishes[g].w} can be ${sums[g]}.`;
}

const board = k.board;
document.querySelector('footer').addEventListener('click', e => { const b = e.target.closest('[data-cut]'); if (b) cut(+b.dataset.cut); });
board.addEventListener('pointerdown', e => {
  if (drag || k.won) return; const p = e.target.closest('.piece'), g = e.target.closest('.guest'), [x, y] = k.at(e);
  drag = { p: e.pointerId, id: p ? +p.dataset.p : null, g: g ? +g.dataset.g : null, x0: x, y0: y, x, y, moved: false }; try { board.setPointerCapture(e.pointerId); } catch {}
});
board.addEventListener('pointermove', e => { if (!drag || drag.p !== e.pointerId || drag.id == null) return; [drag.x, drag.y] = k.at(e); if (!drag.moved && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < 9) return; drag.moved = true; k.draw(); });
board.addEventListener('pointerup', e => {
  if (!drag || drag.p !== e.pointerId) return; const d = drag; drag = null;
  if (!d.moved) { if (d.id != null) { const p = pieces.find(p => p.id === d.id), s = pieces.find(p => p.id === sel); if (p.at >= 0 && s && s.at < 0) serve(p.at); else pick(d.id); } else if (d.g != null) serve(d.g); return; }
  const p = pieces.find(p => p.id === d.id), g = d.y < SERVE - 10 ? wishes.findIndex((_, i) => { const [x, w] = seat(i); return Math.abs(d.x - x) <= w / 2; }) : -1;
  if (g >= 0 && g !== p.at) { if (p.at >= 0) { past.push(copy()); p.at = -1; } sel = p.id; serve(g, p.id); } else if (g < 0 && p.at >= 0) pick(p.id); else { sel = p.at < 0 ? p.id : sel; k.draw(); }
});
board.addEventListener('pointercancel', () => { drag = null; k.draw(); });
k.first();
