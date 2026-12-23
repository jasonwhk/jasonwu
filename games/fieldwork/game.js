'use strict';
{
const $ = id => document.getElementById(id);
const { W, H, BALL, CUP, RING, KINDS, DIR } = Field;
const INK = '#17161c', RED = '#d3261d', BLUE = '#1b45c4', GREEN = '#1f7a55';
const COLOUR = { e: BLUE, p: RED, n: '#5d5b66', l6: '#e0620d', l7: '#9c1a86' };
const SIGN = { e: '−', p: '+', n: 'n', l6: '6', l7: '7' };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FREE = LEVELS.length; // the level number of the free table

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true, forces: false, table: null };
try { save = { ...save, ...JSON.parse(localStorage.getItem('fieldwork') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('fieldwork', JSON.stringify(save)); } catch {} };

/* ---------- Drawing the pieces: centred on 0,0, in dish units ---------- */
const mark = (s, r, c = '#fff', w = 1.5) => `<path d="M${-r} 0H${r}${s > 0 ? `M0 ${-r}V${r}` : ''}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const text = (t, size, c) => `<text y="${size * .35}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${c}">${t}</text>`;
const screw = (x, y) => `<g transform="translate(${x} ${y})"><circle r="1.5" fill="#b9b5ab" stroke="${INK}" stroke-width=".4"/><path d="M-.8 -.8L.8 .8" stroke="${INK}" stroke-width=".5"/></g>`;
const corners = (x, y) => screw(-x, -y) + screw(x, -y) + screw(-x, y) + screw(x, y);
function dots(p) { // the closer together, the stronger the field
  const gap = 9.5 / Math.sqrt(p.f), hw = (p.r || p.w / 2), hh = (p.r || p.h / 2), nx = Math.floor(hw / gap), ny = Math.floor(hh / gap);
  let o = '';
  for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
    const x = i * gap, y = j * gap;
    if (p.r ? Math.hypot(x, y) > p.r - 2.4 : Math.abs(x) > hw - 2.2 || Math.abs(y) > hh - 2.2) continue;
    o += p.s > 0 ? `<circle cx="${x}" cy="${y}" r=".95" fill="${GREEN}"/>` : `<path d="M${x - 1} ${y - 1}l2 2m0 -2l-2 2" stroke="#fff" stroke-width=".75" stroke-linecap="round"/>`;
  }
  return o;
}
const ART = {
  q: p => `${p.to ? '<ellipse cx=".7" cy="1.1" rx="5.4" ry="5.3" fill="#17161c40"/>' : `<rect x="-6.6" y="-6.6" width="13.2" height="13.2" rx="1.5" fill="#dcd7ca" stroke="${INK}" stroke-width=".5"/>${corners(5, 5)}`}<circle r="${BALL}" fill="${p.s > 0 ? RED : BLUE}"/><path d="M-3.5 -1.6A3.9 3.9 0 0 1 -1.2 -3.7" stroke="#fff" stroke-width=".9" stroke-linecap="round" fill="none" opacity=".75"/>${mark(p.s, 2.3)}<circle class="edge" r="6.8"/>`,
  b: p => {
    const shape = (g, a) => p.r ? `<circle r="${p.r + g}" ${a}/>` : `<rect x="${-p.w / 2 - g}" y="${-p.h / 2 - g}" width="${p.w + 2 * g}" height="${p.h + 2 * g}" rx="2" ${a}/>`;
    return shape(0, `fill="${p.s > 0 ? '#b9e2c8' : GREEN}" fill-opacity="${p.s > 0 ? .8 : .82}" stroke="${INK}" stroke-width="1.1"`) + dots(p) + (p.to ? '' : corners((p.r || p.w / 2) * .7, (p.r || p.h / 2) * .7)) + shape(1.8, 'class="edge"');
  },
  e: p => {
    const [dx, dy] = DIR[p.dir], a = p.w / 2, b = p.h / 2, side = dx ? b : a, n = Math.floor(2 * side / 4.6);
    let o = `<rect x="${-a}" y="${-b}" width="${p.w}" height="${p.h}" fill="#ffc62e" fill-opacity=".28"/>`;
    for (const z of [-1, 1]) { // the field runs from the plus plate to the minus plate
      const s = -z * p.s, px = dx * z * a, py = dy * z * b;
      for (let i = 0; i < n; i++) {
        const k = (i - (n - 1) / 2) * 2 * side / n;
        o += `<g transform="translate(${px + (dy ? k : 0)} ${py + (dx ? k : 0)})"><rect x="-1.75" y="-1.75" width="3.5" height="3.5" rx=".9" fill="${s > 0 ? RED : BLUE}"/>${mark(s, .95, '#fff', .65)}</g>`;
      }
    }
    return o + (p.to ? '' : corners(a - 4, b - 4)) + `<rect class="edge" x="${-a - 3}" y="${-b - 3}" width="${p.w + 6}" height="${p.h + 6}" rx="2"/>`;
  },
  gun: kinds => `<path d="M-5.4 -3.6H1L6 -2.3V2.3L1 3.6H-5.4A1.6 1.6 0 0 1 -7 2V-2A1.6 1.6 0 0 1 -5.4 -3.6Z" fill="${INK}"/>${kinds.map((k, i) => `<rect x="4.4" y="${-2.3 + i * 4.6 / kinds.length}" width="1.6" height="${4.6 / kinds.length}" fill="${COLOUR[k]}"/>`).join('')}<circle class="edge" r="8"/>`,
  gunMark: kinds => { const k = [...new Set(kinds)]; return k.length > 1 ? '' : `<circle r="2.9" fill="#fff"/>${text(SIGN[k[0]], 5, COLOUR[k[0]])}`; },
  cup: k => `<circle r="${CUP}" fill="#fff" stroke="${INK}" stroke-width="1"/><circle class="fill" r="4" fill="${COLOUR[k]}" fill-opacity=".14" stroke="${COLOUR[k]}" stroke-width="1.3"/>${text(SIGN[k], 6, COLOUR[k])}`,
  ring: k => `<circle r="${RING}" fill="${COLOUR[k]}" fill-opacity="0" stroke="#fff" stroke-width="2.6"/><circle class="fill" r="${RING}" fill="${COLOUR[k]}" fill-opacity="0" stroke="${COLOUR[k]}" stroke-width="1.5" stroke-dasharray="3.4 1.836"/>`,
  wall: w => `<rect x="${w[0]}" y="${w[1]}" width="${w[2]}" height="${w[3]}" rx="1" fill="#6d6a75" stroke="${INK}" stroke-width=".9"/><path d="M${w[0] + 1.4} ${w[1] + 1.4}h${w[2] - 2.8}" stroke="#a5a2ad" stroke-width=".9" stroke-linecap="round"/>`,
};

/* ---------- The level in the dish ---------- */
const board = $('board');
let level, ps, past, won, live, seen, ghosts, at0;
const copy = list => list.map(p => ({ ...p }));
const NAMES = { q: p => p.s > 0 ? 'Plus ball' : 'Minus ball', b: p => `Magnet, field ${p.s > 0 ? 'towards you' : 'away from you'}`, e: p => `Charged plates, field ${{ r: ['left', 'right'], l: ['right', 'left'], u: ['down', 'up'], d: ['up', 'down'] }[p.dir][p.s > 0 ? 1 : 0]}`, gun: p => `Gun, ${KINDS[p.kind].many}` };

function start(n) {
  save.at = Math.max(0, Math.min(FREE, n | 0)); keep();
  const free = save.at === FREE;
  level = free ? { t: 'Free table', guns: [], cups: [], rings: [], walls: [], say: 'Add what you like and see what happens. Tap a gun or plates to turn them. Drag things off the dish to remove them.' } : LEVELS[save.at];
  ps = free ? copy(save.table || [{ k: 'gun', kind: 'e', x: 20, y: 98, a: -90, to: 1 }, { k: 'q', x: 60, y: 48, s: 1, to: 1 }]) : copy(level.p);
  past = []; won = false; ghosts = []; at0 = 0; ripple = null;
  $('name').textContent = free ? level.t : `${save.at + 1}. ${level.t}`;
  $('add').hidden = !free; $('reset').textContent = free ? 'Clear' : 'Reset';
  live = null; build(); settle();
}

/* Draw everything once. Moving a piece afterwards only changes its place. */
function build() {
  if (save.at === FREE) level.guns = ps.filter(p => p.k === 'gun').map((p, n) => { p.n = n; return [p.x, p.y, p.a, p.kind]; });
  const spots = {};
  if (save.at !== FREE) for (const g of level.guns) (spots[g.slice(0, 3)] ||= []).push(g[3]);
  const piece = (p, i) => `<g data-i="${i}" ${p.to ? 'class="free" tabindex="0" role="button"' : 'role="img"'}></g>`, of = f => ps.map((p, i) => f(p) ? piece(p, i) : '').join('');
  board.innerHTML = `<clipPath id="in"><rect width="${W}" height="${H}" rx="5"/></clipPath><rect x="-1.5" y="-1.5" width="${W + 3}" height="${H + 3}" rx="6.5" fill="none" stroke="${INK}" stroke-width="3"/>
    <g clip-path="url(#in)">${level.walls.map(ART.wall).join('')}${of(p => p.k === 'e')}${of(p => p.k === 'b')}</g>
    ${level.rings.map((r, i) => `<g class="ring" data-g="r${i}" role="img" transform="translate(${r[0]} ${r[1]})">${ART.ring(r[2])}</g>`).join('')}
    ${level.cups.map((c, i) => `<g class="cup" data-g="c${i}" role="img" transform="translate(${c[0]} ${c[1]})">${ART.cup(c[2])}</g>`).join('')}
    ${Object.entries(spots).map(([k, kinds]) => { const [x, y, a] = k.split(','); return `<g role="img" aria-label="Gun, ${kinds.map(q => KINDS[q].many).join(' and ')}" transform="translate(${x} ${y})"><g transform="rotate(${a})">${ART.gun(kinds)}</g>${ART.gunMark(kinds)}</g>`; }).join('')}
    ${of(p => p.k === 'gun')}<g id="ghosts"></g>${of(p => p.k === 'q')}`;
  ps.forEach((p, i) => { paint(i); place(i); });
  if (save.at === 0 && !save.done[0]) board.querySelector('.free').firstElementChild.classList.add('nudge');
  physics();
}
const el = i => board.querySelector(`[data-i="${i}"]`);
function paint(i) {
  const p = ps[i];
  el(i).innerHTML = `<g>${p.k === 'gun' ? `<g transform="rotate(${p.a})">${ART.gun([p.kind])}</g>${ART.gunMark([p.kind])}` : ART[p.k](p)}</g>`;
}
function place(i) {
  const p = ps[i], g = el(i);
  g.setAttribute('transform', `translate(${p.x} ${p.y})`);
  g.setAttribute('aria-label', `${NAMES[p.k](p)}, ${Math.round(p.x)} across, ${Math.round(p.y)} down${p.to ? '' : ', bolted down'}`);
}

/* Work out the field and the beams again after any change. */
function physics() {
  if (save.at === FREE) for (const p of ps) if (p.k === 'gun') level.guns[p.n] = [p.x, p.y, p.a, p.kind];
  seen = Field.run(level, ps);
  const lit = new Set([...[...seen.cups].map(i => 'c' + i), ...[...seen.rings].map(i => 'r' + i)]);
  for (const g of board.querySelectorAll('[data-g]')) {
    const id = g.dataset.g, on = lit.has(id), cup = id[0] === 'c', kind = level[cup ? 'cups' : 'rings'][id.slice(1)][2];
    g.querySelector('.fill').setAttribute('fill-opacity', on ? (cup ? 1 : .3) : (cup ? .14 : 0));
    if (cup) g.querySelector('text').setAttribute('fill', on ? '#fff' : COLOUR[kind]);
    g.setAttribute('aria-label', `${cup ? 'Cup' : 'Ring'} for ${KINDS[kind].many}, ${on ? 'reached' : 'not reached'}`);
    if (live && on && !live.has(id)) chime(lit.size - 1);
  }
  live = lit;
  aim(); wake();
}

const tell = t => { $('msg').textContent = t; };
function settle() { // after a move is finished, not in the middle of a drag
  const before = won;
  won = seen.won;
  if (won && !save.done[save.at]) { save.done[save.at] = 1; keep(); }
  if (won && !before) { fanfare(); if (!calm.matches) ripple = { t: performance.now(), from: level.cups[0] }; wake(); }
  if (won) { ghosts = []; showGhosts(); }
  tell(won ? level.why : level.say);
  $('next').hidden = !won; $('undo').hidden = $('reset').hidden = won; $('hint').hidden = won || save.at === FREE; $('next').textContent = save.at < FREE - 1 ? 'Next level' : 'Free table';
  $('undo').disabled = !past.length; $('reset').disabled = save.at !== FREE && !past.length;
  if (save.at === FREE) { save.table = copy(ps); keep(); }
}
const remember = () => { past.push(copy(ps)); if (past.length > 200) past.shift(); };

function flip(i) {
  const p = ps[i];
  if (p.k === 'gun') p.a = (p.a + 30) % 360;
  else if (save.at === FREE && p.k === 'e') { p.dir = { r: 'd', d: 'l', l: 'u', u: 'r' }[p.dir]; [p.w, p.h] = [p.h, p.w]; } else p.s = -p.s;
  click(); paint(i); place(i); physics();
}
function moveTo(i, x, y) { // as close to x, y as there is room for
  const p = ps[i], g = ghosts.find(g => g.i === i);
  if (g && Math.hypot(x - g.x, y - g.y) < 2.5) { x = g.x; y = g.y; } // the hint holds on to its piece
  x = Math.max(6, Math.min(W - 6, x)); y = Math.max(6, Math.min(H - 6, y));
  const ok = [[x, y], [x, p.y], [p.x, y]].find(([a, b]) => Field.fits(level, ps, i, a, b));
  if (!ok || (ok[0] === p.x && ok[1] === p.y)) return false;
  [p.x, p.y] = ok; place(i); physics();
  return true;
}

/* ---------- Drag to move, tap to flip ---------- */
let drag = null;
const spot = e => { const m = board.getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
function pick(x, y) { // balls and guns first with some room for a finger, then what lies under them
  const best = (list, d) => list.filter(o => o.d < d).sort((a, b) => a.d - b.d)[0];
  const small = ps.map((p, i) => ({ i, p, d: Math.hypot(x - p.x, y - p.y) })), balls = small.filter(o => o.p.to && (o.p.k === 'q' || o.p.k === 'gun'));
  const flat = small.filter(o => o.p.k === 'b' || o.p.k === 'e').map(o => ({ ...o, d: o.p.r ? Math.max(0, o.d - o.p.r) : Math.hypot(Math.max(0, Math.abs(x - o.p.x) - o.p.w / 2), Math.max(0, Math.abs(y - o.p.y) - o.p.h / 2)) })).filter(o => o.p.to);
  return best(balls, 8) || best(flat, .01) || best(balls, 12) || best(flat, 4) || small.find(o => !o.p.to && (o.p.k === 'q' ? o.d < 7 : o.p.r ? o.d < o.p.r : Math.abs(x - o.p.x) < o.p.w / 2 && Math.abs(y - o.p.y) < o.p.h / 2));
}
board.addEventListener('pointerdown', e => {
  if (drag) return;
  audio();
  const at = spot(e), o = pick(at.x, at.y);
  if (!o) return;
  if (!o.p.to) { if (!won) tell('That one is bolted down. It cannot be moved or flipped.'); return; }
  drag = { id: e.pointerId, i: o.i, dx: o.p.x - at.x, dy: o.p.y - at.y, x: e.clientX, y: e.clientY, moved: false, was: copy(ps) };
  el(o.i).classList.add('held');
  try { board.setPointerCapture(e.pointerId); } catch {}
});
board.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  if (!drag.moved) { drag.moved = true; board.querySelector('.nudge')?.classList.remove('nudge'); }
  drag.at = spot(e);
});
function followDrag() { // once per frame is enough
  if (!drag?.at) return;
  const at = drag.at; drag.at = null;
  moveTo(drag.i, at.x + drag.dx, at.y + drag.dy);
  drag.off = save.at === FREE && (at.x < -2 || at.y < -2 || at.x > W + 2 || at.y > H + 2);
  el(drag.i).style.opacity = drag.off ? .3 : '';
}
board.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  followDrag();
  const d = drag; drag = null;
  el(d.i).classList.remove('held');
  past.push(d.was);
  if (d.off) { ps.splice(d.i, 1); build(); } else if (!d.moved) flip(d.i);
  settle();
});
board.addEventListener('pointercancel', e => {
  if (!drag || e.pointerId !== drag.id) return;
  ps = drag.was; drag = null; build(); settle();
});
board.addEventListener('keydown', e => {
  const g = e.target.closest('.free'); if (!g) return;
  const i = +g.dataset.i, by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], k = e.shiftKey ? 6 : 1.5;
  const del = save.at === FREE && (e.key === 'Delete' || e.key === 'Backspace');
  if (!by && !del && e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault(); audio(); remember();
  if (del) { ps.splice(i, 1); build(); } else if (!by) flip(i); else if (!moveTo(i, ps[i].x + by[0] * k, ps[i].y + by[1] * k)) past.pop();
  settle();
});

/* ---------- Buttons ---------- */
$('undo').onclick = () => { ps = past.pop(); build(); showGhosts(); settle(); };
$('reset').onclick = () => { if (save.at === FREE) { remember(); ps = []; build(); settle(); } else start(save.at); };
$('next').onclick = () => start(save.at + 1);
$('hint').onclick = () => { // show where one piece could go
  const i = ps.findIndex((p, i) => p.to && !ghosts.some(g => g.i === i) && (Math.hypot(p.x - p.to[0], p.y - p.to[1]) > 1 || p.s !== p.to[2]));
  const g = i >= 0 ? { i, x: ps[i].to[0], y: ps[i].to[1], s: ps[i].to[2] } : ghosts[ghosts.length - 1];
  if (!g) return;
  if (i >= 0) ghosts.push(g);
  showGhosts();
  const thing = { q: 'ball', b: 'magnet', e: 'plates' }[ps[g.i].k];
  tell(`Bring the ${thing} to the dashed outline${ps[g.i].s !== g.s ? `, and tap ${ps[g.i].k === 'e' ? 'them' : 'it'} once to flip` : ''}. ${ps.filter(p => p.to).length > 1 ? 'Each hint shows one more piece.' : 'There are other answers too.'}`);
};
function showGhosts() {
  const box = $('ghosts'); if (!box) return;
  box.innerHTML = ghosts.map(g => { const p = ps[g.i], a = `fill="none" stroke="${INK}" stroke-width="1.1" stroke-dasharray="2.4 1.8"`;
    return `<g class="ghost" transform="translate(${g.x} ${g.y})">${p.k === 'q' ? `<circle r="6.4" ${a}/>` : p.r ? `<circle r="${p.r}" ${a}/>` : `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" ${a}/>`}${p.k === 'e' ? '' : `<circle r="2.6" fill="#fff"/>${p.k === 'q' ? mark(g.s, 1.5, INK, .9) : g.s > 0 ? `<circle r="1" fill="${INK}"/>` : `<path d="M-1.1 -1.1l2.2 2.2m0 -2.2l-2.2 2.2" stroke="${INK}" stroke-width=".8"/>`}`}</g>`; }).join('');
}
$('add').onclick = e => {
  const k = e.target.dataset.add; if (!k) return;
  audio();
  const guns = ps.filter(p => p.k === 'gun').length;
  if (ps.length >= 14 || (k === 'gun' && guns >= 4)) { tell(k === 'gun' && guns >= 4 ? 'Four guns is the most.' : 'The dish is full. Drag something off it first.'); return; }
  const p = { q: { k, s: ps.filter(p => p.k === 'q').length % 2 ? 1 : -1 }, b: { k, r: 18, f: 2, s: 1 }, e: { k, w: 34, h: 26, dir: 'r', f: 50, s: 1 }, gun: { k, a: -90, kind: ['e', 'p', 'n', 'e'][guns] } }[k];
  remember(); ps.push({ ...p, to: 1, x: -99, y: -99 });
  const i = ps.length - 1; if (k === 'gun') ps[i].n = guns;
  for (let n = 0; n < 400; n++) {
    const x = k === 'gun' ? 10 + Math.random() * 80 : 18 + Math.random() * 64, y = k === 'gun' ? 98 - n / 5 : 18 + Math.random() * 60;
    if (Field.fits(level, ps, i, x, y)) { ps[i].x = Math.round(x); ps[i].y = Math.round(y); break; }
  }
  if (ps[i].x < 0) ps = past.pop(); else click();
  build(); settle();
};
$('forces').onclick = () => { save.forces = !save.forces; keep(); forcesLabel(); wake(); if (save.forces) tell('Black arrows are electric pushes, green arrows are magnetic ones. Longer means stronger.'); else settle(); };
const forcesLabel = () => $('forces').setAttribute('aria-pressed', save.forces);
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); chime(1); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };

$('levelsB').onclick = () => {
  $('list').innerHTML = [...new Set(LEVELS.map(l => l.ch))].map(ch => `<h3>${ch}</h3><div>${LEVELS.map((l, i) => l.ch !== ch ? '' :
    `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}" ${i === save.at ? 'aria-current="true"' : ''} aria-label="Level ${i + 1}, ${l.t}${save.done[i] ? ', solved' : ''}">${i + 1}</button>`).join('')}</div>`).join('');
  $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } };
$('freeB').onclick = () => { $('levels').close(); start(FREE); };
$('helpB').onclick = () => { $('help').showModal(); $('help').scrollTop = 0; };
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d || e.target.classList.contains('close')) d.close(); };
$('parts').innerHTML = [
  [ART.gun(['e']) + ART.gunMark(['e']), 9, 'Gun. Shoots a steady beam. The sign shows the charge of its particles. The dots on the beam are spaced by speed.'],
  [ART.cup('e'), 9, 'Cup. Fill it with particles of its own colour.'],
  [ART.ring('e'), 9, 'Ring. The beam has to pass through it on the way.'],
  [`<g transform="translate(-6)">${ART.q({ s: 1, to: 1 })}</g><g transform="translate(6)">${ART.q({ s: -1, to: 1 })}</g>`, 13, 'Charged ball. Opposite charges attract, like charges repel. Drag it to move it, tap it to flip it.'],
  [ART.e({ w: 20, h: 14, dir: 'd', s: 1, to: 1 }), 13, 'Plates. The field between them is the same everywhere, from plus to minus. Beams pass through.'],
  [`<g transform="translate(-6.5)">${ART.b({ r: 9, f: 3, s: 1, to: 1 })}</g><g transform="translate(8.5 4)">${ART.b({ r: 9, f: 3, s: -1, to: 1 })}</g>`, 19, 'Magnet, seen from above. Dots point at you, crosses away. It bends moving charges sideways. More dots mean a stronger field.'],
  ['<path d="M-7 -5l5 1M1 -4l5 -1M-7 1l5 0M1 1l5 0M-7 6l5 -1M1 5l5 1" stroke="#17161c" stroke-width="1.2" stroke-linecap="round"/>', 9, 'Seeds. They line up with the electric field, and turn red near plus and blue near minus. They ignore magnets.'],
].map(([art, r, s]) => `<li><svg viewBox="${-r} ${-r} ${2 * r} ${2 * r}" width="60" height="60" aria-hidden="true">${art}</svg><span>${s}</span></li>`).join('');

/* ---------- The seeds ---------- */
const GAP = 2.35, seeds = [];
{ let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let y = GAP / 2, j = 0; y < H; y += GAP * .87, j++) for (let x = GAP / 2 + (j % 2) * GAP / 2; x < W; x += GAP) { const rest = rnd() * Math.PI; seeds.push({ x: x + (rnd() - .5) * 1.3, y: y + (rnd() - .5) * 1.3, rest, a: rest, to: rest, lag: .7 + rnd() * .8, len: .85 + rnd() * .4, look: 0 }); } }
const TINT = ['#1b45c4', '#1a3180', '#2b2a33', '#8a231f', '#d3261d'], LOOK = [.2, .42, .72, 1];
let ripple = null, still = false, awake = false;
function aim() { // every seed gets the direction of the field where it lies
  const f = {};
  for (const s of seeds) {
    Field.at(ps, s.x, s.y, f);
    const e = Math.hypot(f.ex, f.ey), k = e / (e + 5), a = Math.atan2(f.ey, f.ex) * 2; // doubled, because a seed has no front or back
    s.to = Math.atan2(Math.sin(a) * k + Math.sin(2 * s.rest) * (1 - k) * .3, Math.cos(a) * k + Math.cos(2 * s.rest) * (1 - k) * .3) / 2;
    const v = f.v / (Math.abs(f.v) + 420);
    s.look = Math.max(0, Math.min(4, Math.round(v * 2.9 + 2))) * 4 + Math.min(3, Math.floor(e / (e + 14) * 4.6));
  }
  still = false;
}
const sc = $('seeds').getContext('2d'), bc = $('beams').getContext('2d');
let scale = 1;
function size() {
  const box = $('dish').getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  for (const c of [$('seeds'), $('beams')]) { c.width = Math.max(1, Math.round(box.width * dpr)); c.height = Math.max(1, Math.round(box.height * dpr)); }
  scale = $('seeds').width / 106; still = false; wake();
}
new ResizeObserver(size).observe($('dish'));
function drawSeeds(now, dt) {
  let moving = false;
  const groups = new Map();
  for (const s of seeds) {
    let d = (s.to - s.a) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI;
    if (Math.abs(d) > .004) { s.a += calm.matches ? d : d * Math.min(1, dt * 9 * s.lag); moving = true; }
    let a = s.a, look = s.look;
    if (ripple) { // a win sends a wave out from the cup
      const p = ((now - ripple.t) / 1000 - Math.hypot(s.x - ripple.from[0], s.y - ripple.from[1]) / 95) / .8;
      if (p > 0 && p < 1) { a += Math.PI * p * p * (3 - 2 * p); look = (look & 28) | 3; }
    }
    let g = groups.get(look); if (!g) groups.set(look, g = []);
    const x = Math.cos(a) * s.len, y = Math.sin(a) * s.len; g.push(s.x - x, s.y - y, s.x + x, s.y + y);
  }
  if (ripple) { moving = true; if (now - ripple.t > 2600) ripple = null; }
  sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, sc.canvas.width, sc.canvas.height);
  sc.setTransform(scale, 0, 0, scale, 3 * scale, 3 * scale);
  sc.fillStyle = '#fffaf0'; sc.fillRect(-1, -1, W + 2, H + 2);
  sc.lineCap = 'round'; sc.lineWidth = .52;
  for (const [look, g] of groups) {
    sc.strokeStyle = TINT[look >> 2]; sc.globalAlpha = LOOK[look & 3]; sc.beginPath();
    for (let i = 0; i < g.length; i += 4) { sc.moveTo(g[i], g[i + 1]); sc.lineTo(g[i + 2], g[i + 3]); }
    sc.stroke();
  }
  sc.globalAlpha = 1; still = !moving;
}

/* ---------- The beams: one dot leaves the gun at every tick, so fast stretches have wide gaps ---------- */
const TICK = .115;
function arrow(x, y, ax, ay, c) {
  const a = Math.hypot(ax, ay); if (a < 2) return;
  const n = 15 * a / (a + 70), ux = ax / a, uy = ay / a, ex = x + ux * n, ey = y + uy * n, h = Math.min(2.2, n * .5);
  for (const [w, s] of [[2, '#fffaf0'], [.9, c]]) {
    bc.strokeStyle = s; bc.lineWidth = w; bc.beginPath(); bc.moveTo(x, y); bc.lineTo(ex, ey);
    bc.moveTo(ex - (ux + uy * .7) * h, ey - (uy - ux * .7) * h); bc.lineTo(ex, ey); bc.lineTo(ex - (ux - uy * .7) * h, ey - (uy + ux * .7) * h); bc.stroke();
  }
}
function drawBeams(now) {
  bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, bc.canvas.width, bc.canvas.height);
  bc.setTransform(scale, 0, 0, scale, 3 * scale, 3 * scale);
  bc.save(); bc.beginPath(); bc.rect(0, 0, W, H); bc.clip();
  bc.lineCap = bc.lineJoin = 'round';
  for (const [w, a] of [[3, .8], [.8, .75]]) for (const b of seen.beams) {
    bc.strokeStyle = w === 3 ? '#fffaf0' : COLOUR[b.kind]; bc.globalAlpha = a; bc.lineWidth = w; bc.beginPath();
    for (let i = 0; i < b.pts.length; i += 3) bc.lineTo(b.pts[i], b.pts[i + 1]);
    bc.stroke();
  }
  bc.globalAlpha = 1;
  if (save.forces) for (const b of seen.beams) {
    const P = b.pts, f = {}, { q, m } = KINDS[b.kind]; let go = 4;
    for (let i = 3; i < P.length; i += 3) {
      go += Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2]); if (go < 9) continue; go = 0;
      const dt = P[i + 2] - P[i - 1], vx = (P[i] - P[i - 3]) / dt, vy = (P[i + 1] - P[i - 2]) / dt; Field.at(ps, P[i], P[i + 1], f);
      arrow(P[i], P[i + 1], q / m * f.ex, q / m * f.ey, INK); arrow(P[i], P[i + 1], -q / m * f.b * vy, q / m * f.b * vx, GREEN);
    }
  }
  seen.beams.forEach((b, n) => {
    const P = b.pts; let i = 3;
    bc.fillStyle = COLOUR[b.kind]; bc.beginPath();
    for (let t = calm.matches ? 0 : (now / 1000 + n * TICK / 2) % TICK; t < b.t; t += TICK) {
      while (i < P.length - 3 && P[i + 2] < t) i += 3;
      const k = Math.max(0, Math.min(1, (t - P[i - 1]) / (P[i + 2] - P[i - 1]))), x = P[i - 3] + (P[i] - P[i - 3]) * k, y = P[i - 2] + (P[i + 1] - P[i - 2]) * k;
      bc.moveTo(x + 1.05, y); bc.arc(x, y, 1.05, 0, 7);
    }
    bc.fill();
  });
  bc.restore();
}
let last = 0;
function frame(now) {
  awake = false;
  if (document.hidden) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  followDrag();
  if (!still) drawSeeds(now, dt);
  drawBeams(now);
  if (!calm.matches || drag || !still) wake();
}
function wake() { if (!awake) { awake = true; requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', wake);

/* ---------- Sound ---------- */
let ctx;
function audio() {
  if (!save.sound) return;
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {}
}
function tone(f, at, len, vol, type = 'triangle') {
  if (!ctx || !save.sound) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
const NOTE = [392, 493.88, 587.33, 783.99];
const click = () => { tone(240, 0, .06, .16, 'square'); tone(120, .02, .07, .12, 'square'); };
const chime = n => tone(NOTE[Math.max(0, Math.min(3, n))], 0, .5, .18);
const fanfare = () => [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => tone(f, .12 + i * .07, .9, .13));

soundLabel(); forcesLabel();
start(save.at);
}
