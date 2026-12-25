import { kit, $, sound, tone } from '../math-kit/kit.js';
import { read, front, side, sum, solved, roof } from './engine.js';
import { LEVELS } from './levels.js';
import { FRONT, SIDE, sky, giraffe, block } from './art.js';

const INK = '#3b1a5a';
let L, M, h, past, tip;
const k = kit({
  id: 'views', levels: LEVELS, box: () => [400, 418], canUndo: () => past.length, press: el => add(+el.dataset.f),
  start(l) { L = l; M = read(l); h = M.sol.map(() => 0); past = []; tip = null; $('controls').innerHTML = '<p id="sum" aria-live="polite"></p>'; },
  undo() { h = past.pop(); tip = null; },
  hint() {
    const cap = roof(M), over = M.cells.find(q => h[q.i] > cap[q.i]); if (over) { tip = over.i; k.draw(); return `The blinking square is too high. One of the giraffes sees only ${cap[over.i]} there.`; }
    const q = M.cells.find(q => h[q.i] !== M.sol[q.i]); if (!q) return; tip = q.i; k.draw(); return `In one solution, the blinking square has ${M.sol[q.i] || 'no'} block${M.sol[q.i] === 1 ? '' : 's'}.`;
  },
  draw,
});
/* The card of a giraffe: the picture it wants, with what it sees now drawn in. */
function card(x, y, want, now, paint, name) {
  const n = want.length, u = n > 3 ? 21 : 24, W = 132, H = 168, x0 = x + (W - n * u) / 2, base = y + H - 14, ok = want.every((v, i) => v === now[i]); let s = `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="12" fill="#fff" stroke="${INK}" stroke-width="2.500"/><g transform="translate(${x + 24} ${y + 58}) scale(.82)">${giraffe(paint, ok)}</g><text x="${x + 52}" y="${y + 27}" font-size="17" fill="${INK}">${name}</text><text x="${x + 52}" y="${y + 47}" font-size="16" fill="${ok ? '#1c7a3a' : '#7a2fb8'}">${ok ? 'happy' : 'waiting'}</text>`;
  s += `<path d="M${x0 - 8} ${base}H${x0 + n * u + 8}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  want.forEach((v, i) => { for (let j = 0; j < Math.max(v, now[i]); j++) { const real = j < v, there = j < now[i]; s += `<rect x="${x0 + i * u + 1}" y="${base - (j + 1) * u + 1}" width="${u - 2}" height="${u - 2}" rx="3" fill="${real ? paint : 'none'}" fill-opacity="${there ? 1 : .28}" stroke="${real ? INK : '#d4142a'}" stroke-width="${real ? 1.500 : 3}" ${real ? '' : 'stroke-dasharray="4 3"'}/>`; } });
  return s;
}
function draw(v) {
  const n = M.n, a = n > 3 ? 31 : n > 2 ? 38 : 50, b = a * .52, c = n > 3 ? 25 : 30, X = 130, Y0 = n > 2 ? 104 : 118; let s = sky(v);
  const at = (x, y, z) => [X + (x - y) * a, Y0 + (x + y) * b - z * c];
  s += `<path d="M${at(0, 0, 0)}L${at(n, 0, 0)}L${at(n, n, 0)}L${at(0, n, 0)}Z" fill="#a8dc7a" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>`;
  for (const q of M.cells) {
    s += `<path d="M${at(q.x, q.y, 0)}L${at(q.x + 1, q.y, 0)}L${at(q.x + 1, q.y + 1, 0)}L${at(q.x, q.y + 1, 0)}Z" fill="${q.wet ? '#5cc3f0' : 'none'}" stroke="${INK}" stroke-opacity=".35" stroke-width="1.500"/>`;
    if (h[q.i]) { let t = ''; for (let z = 1; z <= h[q.i]; z++) { const [x, y] = at(q.x, q.y, z); t += block(x, y, a, b, c, z === h[q.i]); } s += `<g data-c="${q.i}">${t}</g>`; }
  }
  s += card(262, 6, M.front, front(n, h), FRONT, 'Front') + card(262, 182, M.side, side(n, h), SIDE, 'Side');
  const u = n > 3 ? 39 : n > 2 ? 48 : 60, px = 128 - n * u / 2 - 8, py = 392 - n * u; // the plan
  s += `<rect x="${px - 5}" y="${py - 5}" width="${n * u + 10}" height="${n * u + 10}" rx="6" fill="${INK}"/><path d="M${px} ${py + n * u + 9}h${n * u}" stroke="${FRONT}" stroke-width="7" stroke-linecap="round"/><path d="M${px + n * u + 9} ${py}v${n * u}" stroke="${SIDE}" stroke-width="7" stroke-linecap="round"/>`;
  s += `<text x="${px + n * u / 2}" y="${py + n * u + 24}" text-anchor="middle" font-size="14" fill="${INK}">Front</text><text transform="translate(${px + n * u + 25} ${py + n * u / 2}) rotate(-90)" text-anchor="middle" font-size="14" fill="${INK}">Side</text>`;
  for (const q of M.cells) { const x = px + q.x * u, y = py + q.y * u, H = h[q.i]; s += q.wet ? `<rect x="${x + 1.500}" y="${y + 1.500}" width="${u - 3}" height="${u - 3}" rx="4" fill="#5cc3f0"/><path d="M${x + u * .25} ${y + u * .5}q${u * .125} -6 ${u * .25} 0t${u * .25} 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : `<g class="tap" data-f="${q.i}" tabindex="0" role="button" aria-label="Row ${q.y + 1}, column ${q.x + 1}: ${H} blocks"><rect class="${tip === q.i ? 'hinted' : ''}" x="${x + 1.500}" y="${y + 1.500}" width="${u - 3}" height="${u - 3}" rx="4" fill="${tip === q.i ? '#ff8fc0' : H ? '#ffe27a' : '#d3f0b8'}"/><rect class="ring" x="${x + 4}" y="${y + 4}" width="${u - 8}" height="${u - 8}" fill="none" stroke="#7a2fb8" stroke-width="4"/><text x="${x + u / 2}" y="${y + u / 2 + 8}" text-anchor="middle" font-size="23" fill="${INK}">${H || ''}</text></g>`; }
  k.board.innerHTML = s; const e = $('sum'); if (e) { const t = sum(h); e.textContent = `${t} of ${M.total} blocks`; e.className = t === M.total ? 'ok' : ''; }
}
function add(i) {
  if (k.won || M.cells[i].wet) return; past.push([...h]); h[i] = (h[i] + 1) % (M.top + 1); tip = null; h[i] ? tone(200 + h[i] * 90, { len: .1, type: 'square', vol: .05 }) : tone(180, { len: .15, to: 100 });
  if (solved(M, h)) k.win(); else k.tell(sum(h) > M.total && front(M.n, h).every((v, i) => v === M.front[i]) && side(M.n, h).every((v, i) => v === M.side[i]) ? 'Both giraffes are happy, but that is more blocks than you may use.' : L.say); k.draw();
}
k.board.addEventListener('click', e => { const t = e.target.closest('.tap'), c = e.target.closest('[data-c]'); if (t) add(+t.dataset.f); else if (c) add(+c.dataset.c); });
k.first();
