import { kit, $, sound, tone, seeded } from '../math-kit/kit.js';
import { use, step, solve, trouble, key, isMirror } from './engine.js';
import { LEVELS } from './levels.js';
import { shoe, print, crab, parasol, glass, grip, wave, beach } from './art.js';

let L, shoes, past, busy = false, hinted = -1;
const U = 50, turned = [0, 90, 180, 270];
const k = kit({
  id: 'flip', levels: LEVELS,
  box: l => [l.w * 100 + 170, l.h * 100 + 190],
  start(l) { L = l; shoes = l.shoes; past = []; busy = false; hinted = -1; },
  canUndo: () => past.length > 0 && !busy,
  undo() { shoes = past.pop(); hinted = -1; },
  hint() { if (busy) return; const way = solve(L, shoes); if (!way) return 'From here it can’t work any more. Undo a move.'; hinted = way[0]; k.draw(); return `Try ${what(L.tools[way[0]])}. ${way.length === 1 ? 'That is the last move.' : `From here it takes ${way.length} moves.`}`; },
  draw, press(t) { go(+t.dataset.t); },
});
const what = t => ({ v: 'the upright mirror', h: 'the level mirror', d: 'the slanted mirror', u: 'the slanted mirror', r: `the parasol that makes ${t.q === 2 ? 'half a turn' : `a quarter turn ${t.q === 1 ? 'right' : 'left'}`}`, s: 'the wave' })[t.k];
const pose = s => `translate(${s.x * U} ${s.y * U}) rotate(${turned[s.d]}) ${s.left ? '' : 'scale(-1 1)'}`;
const letter = s => { const a = turned[s.d] * Math.PI / 180, o = 6; return `<text x="${s.x * U + Math.sin(a) * o}" y="${s.y * U - Math.cos(a) * o + 13}" text-anchor="middle" font-size="36" fill="#fff" stroke="#3b1a78" stroke-width="7" paint-order="stroke">${s.left ? 'L' : 'R'}</text>`; };

/* Where a mirror's line enters and leaves the beach, a little outside it. */
function line(t) {
  const W = L.w * 100, H = L.h * 100, o = 52; if (t.k === 'v') return [t.at * U, -o, t.at * U, H + 24]; if (t.k === 'h') return [-o, t.at * U, W + 24, t.at * U];
  const c = t.at * U, inside = (x, y) => x >= -o && y >= -o && x <= W + o && y <= H + o, p = [];
  const on = t.k === 'd' ? x => x + c : x => c - x; for (let x = -o; x <= W + o; x += 2) if (inside(x, on(x))) p.push([x, on(x)]);
  return [...p[0], ...p.at(-1)];
}
function draw(v) {
  const W = L.w * 100, H = L.h * 100; let s = `<g transform="translate(85 95)">${beach({ x: v.x - 85, y: v.y - 95, w: v.w, h: v.h }, W, H, seeded(L.w * 9 + L.h))}`, dots = '';
  for (let x = 1; x < L.w; x++) for (let y = 1; y < L.h; y++) dots += `M${x * 100 - 7} ${y * 100}h14M${x * 100} ${y * 100 - 7}v14`; s += `<path d="${dots}" stroke="#b87a1e" stroke-width="4"/>`;
  const done = key(shoes) === key(L.prints);
  for (const p of L.prints) s += `<g transform="${pose(p)}">${print(p.left, done)}</g>${letter(p)}`;
  (L.rocks || []).forEach((r, i) => { s += crab(r[0] * 100 + 50, r[1] * 100 + 50, i); });
  let top = '', waves = 0; const nw = L.tools.filter(t => t.k === 's').length;
  L.tools.forEach((t, i) => {
    let art; if (isMirror(t)) { const [a, b, c, d] = line(t), turn = Math.atan2(d - b, c - a) * 180 / Math.PI - 90; art = `<path d="M${a} ${b}L${c} ${d}" stroke="transparent" stroke-width="44"/>${glass(a, b, c, d)}<g transform="translate(${a} ${b})">${grip(turn)}</g>`; }
    else if (t.k === 'r') art = `<g transform="translate(${t.x * U} ${t.y * U})">${parasol(t.q)}</g>`;
    else { const x = t.dx > 0 ? -44 : t.dx < 0 ? W + 44 : W / 2 + 100, y = t.dy > 0 ? -50 : t.dy < 0 ? H + 50 : H / 2 + 50; art = `<g transform="translate(${x} ${y})">${wave(t.dx > 0 ? 0 : t.dx < 0 ? 180 : t.dy > 0 ? 90 : -90, Math.abs(t.dx + t.dy))}</g>`; waves++; }
    const g = `<g class="tap tool ${i === hinted ? 'hinted' : ''}" data-t="${i}" data-f="t${i}" tabindex="0" role="button" aria-label="Use ${what(t)}">${art}</g>`; t.k === 'r' ? top += g : s += g;
  });
  s += `<g id="shoes" pointer-events="none">${shoes.map(q => `<g transform="${pose(q)}">${shoe(q.left)}</g>${letter(q)}`).join('')}</g>${top}</g>`;
  k.board.innerHTML = s; k.count(`${past.length} ${past.length === 1 ? 'move' : 'moves'}, best ${L.best}`);
  k.board.setAttribute('aria-label', `Beach. ${shoes.map((q, i) => say('Shoe', q)).join(' ')} ${L.prints.map(q => say('Print', q)).join(' ')}`);
}
const say = (n, q) => `${n}: ${q.left ? 'left' : 'right'}, heel in column ${(q.x + 1) / 2}, row ${(q.y + 1) / 2}, toes ${['up', 'right', 'down', 'left'][q.d]}.`;

/* The shoes on their way: a mirror squashes them flat and out the other side, a parasol swings them round. */
function between(t, f) {
  if (t.k === 's') return `translate(${t.dx * 100 * f} ${t.dy * 100 * f})`;
  if (t.k === 'r') return `rotate(${(t.q === 3 ? -90 : t.q * 90) * f} ${t.x * U} ${t.y * U})`;
  const c = t.at * U; if (t.k === 'v') return `matrix(${1 - 2 * f} 0 0 1 ${2 * c * f} 0)`; if (t.k === 'h') return `matrix(1 0 0 ${1 - 2 * f} 0 ${2 * c * f})`;
  return t.k === 'd' ? `matrix(${1 - f} ${f} ${f} ${1 - f} ${-c * f} ${c * f})` : `matrix(${1 - f} ${-f} ${-f} ${1 - f} ${c * f} ${c * f})`;
}
async function fly(t, back) {
  const g = $('shoes'), flips = isMirror(t); let side = null;
  return k.tween(back ? 330 : 430, f => { if (back) f = 1 - f; const over = flips && f > .5; if (over !== side) { side = over; g.innerHTML = shoes.map(q => `<g transform="${pose(q)}">${shoe(over ? !q.left : q.left)}</g>`).join(''); } g.setAttribute('transform', between(t, f)); });
}
async function go(i) {
  if (busy || k.won) return; const t = L.tools[i], next = shoes.map(s => use(t, s)), wrong = next.map(s => trouble(L, s)).find(Boolean); busy = true; hinted = -1;
  tone(isMirror(t) ? 640 : t.k === 'r' ? 380 : 260, { len: .28, to: isMirror(t) ? 900 : t.k === 'r' ? 560 : 420, vol: .1 });
  if (!await fly(t)) return;
  if (wrong) { sound.bad(); k.tell(wrong === 'sea' ? 'Splash! That lands in the sea. Back it comes.' : 'Ouch! A crab is sitting there. Back it comes.'); if (!await k.wait(260) || !await fly(t, true)) return; busy = false; k.draw(); return; }
  past.push(shoes); shoes = next; busy = false; k.draw(); sound.tap(); if (key(shoes) === key(L.prints)) k.win(past.length > L.best ? `${L.why} You needed ${past.length} moves; it can be done in ${L.best}.` : L.why); else k.tell(L.say);
}
k.board.addEventListener('click', e => { const t = e.target.closest('.tool'); if (t) go(+t.dataset.t); });
k.first();
