import { kit, $, sound, tone } from '../math-kit/kit.js';
import { read, answer, moves, solve, canSplit, split, whole, write } from './engine.js';
import { LEVELS } from './levels.js';
import { elephant, part, weight, balloons, flyer, crate, room, stand, pan, reveal } from './art.js';

const Y = 352, INK = '#2b1238';
let L, S, past, tilt, hinted;
const k = kit({
  id: 'elephant', levels: LEVELS, box: () => [400, 440],
  start(l) { L = l; S = read(l.eq); past = []; tilt = 0; hinted = null; $('controls').innerHTML = '<p id="eq" aria-live="polite"></p><div id="ops"></div>'; },
  canUndo: () => past.length > 0, undo() { S = past.pop(); hinted = null; },
  hint() { const way = solve(S); if (!way) return 'This is getting out of hand. Undo a few steps.'; hinted = way[0]; k.draw(); return tip(way[0]); },
  draw, press: t => go(t.dataset.m),
});
function tip(m) {
  const [what, q] = m.split(' '); if (what === 'split') return `Everything here can be shared in ${q}.`; if (what === 'whole') return `Make the elephant whole: ${S.den} times everything.`; if (what === 'crate') return 'Open these crates.';
  if (what === 'n') return S[q].n < 0 ? 'Let these balloons go.' : 'Take this weight off both sides.'; return S[q].x < 0 ? 'Let this elephant balloon go.' : 'Send this elephant home, and one from the other side.';
}
/* Everything on one pan, in rows from the bottom up, balloons last. */
function load(q) {
  const p = S[q], sum = [], up = [], w = Math.trunc(p.x / S.den), f = p.x % S.den;
  if (p.crate) for (let i = 0; i < p.crate.k; i++) sum.push([crate(p.crate.n), 'crate ' + q, `Closed crate with x ${p.crate.n < 0 ? 'minus' : 'plus'} ${Math.abs(p.crate.n)}`]);
  for (let i = 0; i < Math.abs(w); i++) (w > 0 ? sum : up).push([w > 0 ? elephant() : flyer(S.den), 'x ' + q, w > 0 ? 'Elephant in a box' : 'Balloon as strong as an elephant']);
  for (let i = 0; i < Math.abs(f); i++) (f > 0 ? sum : up).push([f > 0 ? part(S.den) : flyer(S.den, true), 'part ' + q, `${f < 0 ? 'Balloon as strong as p' : 'P'}art of an elephant, 1/${S.den}`]);
  if (p.n > 0) sum.push([weight(p.n), 'n ' + q, `Weight, ${p.n} tonnes`]); if (p.n < 0) up.push([balloons(-p.n), 'n ' + q, `Balloons, minus ${-p.n} tonnes`]);
  const rows = []; for (const list of [sum, up]) { let row = null; for (const t of list) { if (!row || row.w + t[0][0] > 184) rows.push(row = { w: 0, h: 0, list: [] }); row.list.push(t); row.w += t[0][0]; row.h = Math.max(row.h, t[0][1]); } } return rows;
}
function draw(v) {
  const x = answer(S), done = x !== null && k.won, a = tilt * Math.PI / 180, dy = Math.sin(a) * 100; let s = room(v, 412) + stand(tilt, Y);
  for (const [q, cx, d] of [['l', 100, -dy], ['r', 300, dy]]) {
    let y = 0, inner = pan; const alone = done && S[q].x === S.den && !S[q].n;
    const rows = load(q), H = rows.reduce((n, r) => n + r.h, 0), z = Math.min(1.25, 322 / H, 184 / Math.max(1, ...rows.map(r => r.w)));
    if (alone) inner += reveal(0, -2, x); else for (const row of rows) { let at = -row.w / 2; for (const [[w, , art], m, label] of row.list) { inner += `<g class="tap thing ${hinted === m ? 'hinted' : ''}" data-m="${m}" data-f="${m}${at | 0}" tabindex="0" role="button" aria-label="${label}, ${q === 'l' ? 'left' : 'right'} side" transform="translate(${(at + w / 2) * z} ${y * z - 1}) scale(${z})"><rect x="${-w / 2}" y="${-row.h}" width="${w}" height="${row.h}" fill="transparent"/>${art}</g>`; at += w; } y -= row.h; }
    s += `<g transform="translate(${cx} ${Y - 18 + d})">${inner}</g>`;
  }
  k.board.innerHTML = s; k.board.setAttribute('aria-label', `Balance: ${write(S)}`); if ($('eq')) $('eq').textContent = write(S);
  const ops = $('ops'); if (ops) { const list = [2, 3, 5].filter(n => canSplit(S, n)).map(n => [`split ${n}`, `Share in ${n}`]); if (S.den > 1) list.push(['whole', `${S.den} times everything`]); ops.innerHTML = list.map(([m, t]) => `<button data-m="${m}" class="${hinted === m ? 'hinted' : ''}">${t}</button>`).join('') || '<button disabled>Nothing to share yet</button>'; }
  k.count(`${past.length} ${past.length === 1 ? 'move' : 'moves'}, best ${L.best}`);
}
async function go(m) {
  if (k.won) return; const to = moves(S).find(q => q[0] === m); if (!to) return;
  if (Math.max(Math.abs(to[1].l.x), Math.abs(to[1].r.x)) > 12 * S.den || Math.max(Math.abs(to[1].l.n), Math.abs(to[1].r.n)) > 99) return void k.tell('There is no room for any more. Try something else.');
  const before = write(S); past.push(S); S = to[1]; hinted = null; const what = m.split(' ')[0];
  what === 'split' || what === 'whole' ? sound.good(past.length) : tone(what === 'crate' ? 200 : 330, { len: .16, to: what === 'crate' ? 120 : 480 });
  const x = answer(S); if (x !== null) { k.win(`${L.why}${past.length > L.best ? ` (You took ${past.length} moves, ${L.best} are enough.)` : ''}`); tilt = 0; k.draw(); return; }
  k.tell(`${before} is now ${write(S)}. Still level.`); k.draw(); await k.tween(600, t => { tilt = Math.sin(t * 9.42) * 3.5 * (1 - t); k.draw(); }, t => t); 
}
k.board.addEventListener('click', e => { const t = e.target.closest('.thing'); if (t) go(t.dataset.m); });
document.querySelector('footer').addEventListener('click', e => { const b = e.target.closest('#ops [data-m]'); if (b) go(b.dataset.m); });
k.first();
