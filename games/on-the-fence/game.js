import { kit, $, sound, tone, seeded } from '../math-kit/kit.js';
import { read, near, edges, parts, solved } from './engine.js';
import { LEVELS } from './levels.js';
import { S, meadow, tile, pond, tree, sheep, wolf, fence } from './art.js';

const P = 13; // room around the map, so that a fence at the edge fits
let L, M, on, past, paint = null, tip = null;
const k = kit({
  id: 'fence', levels: LEVELS, box: l => [l.map[0].length * S + 2 * P, l.map.length * S + 2 * P], canUndo: () => past.length, press: el => { save(); flip(+el.dataset.f); },
  start(l) { L = l; M = read(l); on = new Set(); past = []; tip = null; $('controls').innerHTML = '<div id="want" aria-live="polite"><p id="area"></p><p id="len"></p></div>'; },
  undo() { on = past.pop(); tip = null; },
  hint() {
    const wrong = [...on].find(i => !M.answer.has(i)), i = wrong ?? [...M.answer].find(i => !on.has(i)); if (i === undefined) return; tip = i; k.draw();
    return wrong !== undefined ? 'I would leave the blinking square out. There may be other ways, too.' : 'The blinking square can be part of the field.';
  },
  draw,
});
function draw(v) {
  let s = `<g transform="translate(${P} ${P})">` + meadow({ ...v, x: v.x - P, y: v.y - P }, M.w, M.h, seeded(L.t.length * 7 + M.w)); const u = L.unit || 1, E = edges(M, on);
  for (const q of M.cells) s += tile(q.x, q.y, on.has(q.i));
  for (const q of M.cells) if (q.c === 'o') { // the corners of a pond are only round where the pond ends
    const n = near(M, q.i).map(j => j >= 0 && M.cells[j].c === 'o'), a = q.x * S, b = q.y * S, r = 22, c = (p, z) => p || z ? 0 : r, [tl, tr, br, bl] = [c(n[3], n[0]), c(n[0], n[1]), c(n[1], n[2]), c(n[2], n[3])];
    s += pond(q.x, q.y, `M${a + tl} ${b}H${a + S - tr}q${tr} 0 ${tr} ${tr}V${b + S - br}q0 ${br} ${-br} ${br}H${a + bl}q${-bl} 0 ${-bl} ${-bl}V${b + tl}q0 ${-tl} ${tl} ${-tl}Z`);
  }
  if (tip !== null) s += `<rect class="hinted" x="${tip % M.w * S + 5}" y="${Math.floor(tip / M.w) * S + 5}" width="${S - 10}" height="${S - 10}" rx="10" fill="#ff7043"/>`;
  const F = E.map(([i, d]) => fence(i % M.w, Math.floor(i / M.w), d)).sort(); s += F.map(f => f[0]).join('') + F.map(f => f[1]).join('');
  for (const q of M.cells) { const a = { s: sheep(k.won), w: wolf, t: tree }[q.c]; if (a) s += `<g transform="translate(${q.x * S + 30} ${q.y * S + 30})">${a}</g>`; }
  for (const q of M.cells) if (!M.blocked.has(q.i)) s += `<g class="tap" data-f="${q.i}" tabindex="0" role="button" aria-label="Row ${q.y + 1}, column ${q.x + 1}${q.c === 's' ? ', sheep' : ''}, ${on.has(q.i) ? 'inside' : 'outside'}"><rect x="${q.x * S}" y="${q.y * S}" width="${S}" height="${S}" fill="transparent"/><rect class="ring" x="${q.x * S + 4}" y="${q.y * S + 4}" width="${S - 8}" height="${S - 8}" fill="none" stroke="#1b2a4e" stroke-width="4"/></g>`;
  k.board.innerHTML = s + '</g>';
  const a = $('area'), f = $('len'); if (!a) return; const A = on.size * u * u, n = E.length * u;
  a.innerHTML = `Area<b>${A} of ${M.area * u * u}${u > 1 ? ' m²' : ''}</b>`; f.innerHTML = `Fence<b>${n} of ${M.fence * u}${u > 1 ? ' m' : ''}</b>`; a.className = on.size === M.area ? 'ok' : ''; f.className = E.length === M.fence ? 'ok' : '';
}
const save = () => { past.push(new Set(on)); if (past.length > 200) past.shift(); };
function flip(i, to = !on.has(i)) {
  if (k.won || M.blocked.has(i) || on.has(i) === to) return; to ? on.add(i) : on.delete(i); tip = null; tone(to ? 330 + on.size * 14 : 230, { len: .07, vol: .1 });
  if (solved(M, on)) { k.win(); paint = null; }
  else if (on.size === M.area && edges(M, on).length === M.fence) k.tell(parts(M, on) > 1 ? 'The numbers fit, but it has to be one single field.' : 'The numbers fit, but a sheep is still outside.');
  else k.tell(L.say); k.draw();
}
const cell = e => { const [x, y] = k.at(e).map(n => Math.floor((n - P) / S)); return x < 0 || y < 0 || x >= M.w || y >= M.h ? -1 : y * M.w + x; };
k.board.addEventListener('pointerdown', e => { const i = cell(e); if (k.won || i < 0 || M.blocked.has(i)) return; save(); paint = !on.has(i); flip(i, paint); });
addEventListener('pointermove', e => { if (paint === null || !e.buttons) return; const i = cell(e); if (i >= 0) flip(i, paint); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { paint = null; });
k.first();
