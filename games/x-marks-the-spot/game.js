import { kit, $, sound, tone, seeded, clamp } from '../math-kit/kit.js';
import { fits, solve, text, points, pt } from './engine.js';
import { LEVELS } from './levels.js';
import { chart, THINGS, parrot, chest, cross, hole } from './art.js';

const INK = '#2b1a0e', E = 34, W = 400;
let L, sol, at, holes, lift = 1, hints, lines;
const gap = () => (W - 2 * E) / (L.grid[1] - L.grid[0]);
const pos = ([x, y]) => [E + (x - L.grid[0]) * gap(), W - E - (y - L.grid[0]) * gap()];
const k = kit({
  id: 'treasure', levels: LEVELS, box: () => [W, W],
  start(l) {
    L = l; sol = solve(l)[0]; at = null; holes = []; hints = 0; lines = []; lift = 1;
    $('controls').innerHTML = `<ol id="clues">${l.clues.map(c => `<li>${text(l, c)}</li>`).join('')}</ol><button id="dig" class="main" disabled>Dig here</button>`; $('dig').onclick = dig;
  },
  hint() {
    if (hints < L.clues.length && L.clues.length > 1) { lines = L.clues.slice(0, ++hints); k.draw(); return hints < L.clues.length ? 'The dots mark every place that fits the first clue.' : 'And now only what fits all the clues so far.'; }
    lines = L.clues; k.draw(); return `Look at the dot: ${pt(sol)}.`;
  },
  draw,
});
function draw(v) {
  const [a, b] = L.grid, g = gap(), end = [E - 14, W - E + 14]; let s = chart(v, W, W, seeded(L.t.length + 3)), d = '';
  for (let i = a; i <= b; i++) { const [x] = pos([i, 0]), [, y] = pos([0, i]); d += `M${x} ${E}V${W - E}M${E} ${y}H${W - E}`; }
  const [ox, oy] = pos([0, 0]); s += `<path d="${d}" stroke="#a57a35" stroke-width="1.300" opacity=".6"/><path d="M${end[0]} ${oy}H${end[1]}l-8 -5M${end[1]} ${oy}l-8 5M${ox} ${end[1]}V${end[0]}l-5 8M${ox} ${end[0]}l5 8" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const label = (x, y, t, z = 14) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${z}" fill="${INK}" stroke="#f4d795" stroke-width="4" paint-order="stroke">${t}</text>`;
  for (let i = a; i <= b; i++) if (i) { const n = String(i).replace('-', '−'); s += label(pos([i, 0])[0], oy + 17, n) + label(ox - 13, pos([0, i])[1] + 5, n); } s += label(ox - 10, oy + 16, '0') + label(end[1] + 2, oy - 9, 'x', 18) + label(ox + 14, end[0] + 6, 'y', 18);
  if (lines.length && !k.won) for (const p of points(L)) if (lines.every(c => fits(L, c, p))) { const [x, y] = pos(p); s += `<circle class="hinted" cx="${x}" cy="${y}" r="7" fill="#e8412f"/>`; }
  const things = Object.entries(L.marks || {}).map(([n, p]) => [pos(p), `<circle r="4.500" fill="${INK}"/><g transform="scale(1.1)">${THINGS[n]}</g>`]); for (const p of holes) things.push([pos(p), hole]);
  for (const [[x, y], art] of things.sort((p, q) => p[0][1] - q[0][1])) s += `<g transform="translate(${x} ${y})">${art}</g>`;
  if (at) { const [x, y] = pos(at), left = x > W - 80; s += `<g transform="translate(${x} ${y})">${k.won ? `<g transform="scale(${1.3 * lift})">${chest}</g>` : cross}<g transform="${left ? 'scale(-1 1)' : ''} translate(${k.won ? 16 : 6} ${k.won ? -14 : -7 - 8 * (1 - lift)}) scale(1.15)">${parrot(k.won)}</g></g>`; }
  s += `<g class="tap" data-f="map" tabindex="0" role="application" aria-label="Map. Move the parrot with the arrow keys, dig with Enter.${at ? ` Now at ${pt(at)}.` : ''}"><rect x="${E - g / 2}" y="${E - g / 2}" width="${W - 2 * E + g}" height="${W - 2 * E + g}" fill="transparent"/><rect class="ring" x="8" y="8" width="${W - 16}" height="${W - 16}" fill="none" stroke="#e8412f" stroke-width="4"/></g>`;
  k.board.innerHTML = s; k.count(holes.length ? `${holes.length} ${holes.length === 1 ? 'hole' : 'holes'}` : '');
}
function go(p) {
  if (k.won) return; at = p.map(n => clamp(n, L.grid[0], L.grid[1])); $('dig').disabled = false; sound.tap(); for (const e of document.querySelectorAll('#clues li')) e.className = '';
  k.tween(160, t => { lift = t; k.draw(); });
}
function dig() {
  if (!at || k.won) return; const bad = L.clues.findIndex(c => !fits(L, c, at));
  if (bad < 0) { k.win(); return void k.tween(350, t => { lift = .4 + .6 * t; k.draw(); }); }
  sound.bad(); tone(120, { len: .2, vol: .12 }); if (!holes.some(p => p[0] === at[0] && p[1] === at[1])) holes.push(at); document.querySelectorAll('#clues li')[bad].className = 'no';
  k.tell(`Only sand at ${pt(at)}. ${L.clues.length > 1 ? 'The red clue does not fit.' : 'That is not the place.'}`); k.draw();
}
k.board.addEventListener('click', e => { const [x, y] = k.at(e), g = gap(); if (x < E - g || x > W - E + g || y < E - g || y > W - E + g) return; go([Math.round((x - E) / g) + L.grid[0], Math.round((W - E - y) / g) + L.grid[0]]); });
k.board.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); go(at ? [at[0] + d[0], at[1] + d[1]] : [0, 0]); } else if (e.key === 'Enter' && at) dig(); });
k.first();
