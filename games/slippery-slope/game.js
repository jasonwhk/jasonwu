import { kit, $, sound, tone, seeded, clamp } from '../math-kit/kit.js';
import { KINDS, curve, ride, solutions, steps, show, write } from './engine.js';
import { LEVELS } from './levels.js';
import { peaks, cup, snowman, sid, fog } from './art.js';

const U = 50, INK = '#14284b';
let L, p, past, rider = null, busy = false, taken, seen, tries;
const X = x => (x + L.size) * U, Y = y => (L.size - y) * U;

const k = kit({
  id: 'slope', levels: LEVELS,
  box: l => [l.size * 2 * U + 40, l.size * 2 * U + 40],
  start(l) {
    L = l; p = Object.fromEntries(Object.entries(L.dials).map(([n, q]) => [n, q.at])); past = []; rider = null; busy = false; taken = new Set(); seen = !L.fog; tries = 0;
    let html = '';
    for (const part of KINDS[L.kind].form.split(/(\{\w[+-]?\})/)) {
      const m = part.match(/\{(\w)([+-]?)\}/); if (!m) { html += `<span>${part}</span>`; continue; }
      const q = L.dials[m[1]], fixed = q.min === q.max; html += fixed ? `<span>${word(m[1], m[2])}</span>` : `<div class="dial" data-q="${m[1]}" data-s="${m[2]}"><button data-d="1" aria-label="More">+</button><output></output><button data-d="-1" aria-label="Less">−</button></div>`;
    }
    $('controls').innerHTML = `<div id="eq">${html}</div><button id="go" class="main">Go, Sid!</button>`; $('go').onclick = go;
  },
  canUndo: () => past.length > 0 && !busy,
  undo() { p = past.pop(); },
  hint() {
    if (busy) return; const s = solutions(L).sort((a, b) => off(a) - off(b))[0], n = Object.keys(p).find(n => p[n] !== s[n]); if (!n) return 'That’s it. Press Go.';
    past.push({ ...p }); p[n] = s[n]; k.draw(); const left = off(s); return `One number is right now: ${write(L, p)}. ${left ? `${left} still to change.` : 'Press Go.'}`;
  },
  draw,
});
const off = s => Object.keys(p).filter(n => p[n] !== s[n]).length;
/* A number as it stands in the equation: with its sign, and the other way round after a minus. */
const word = (n, s) => { if (!s) return show(p[n]); const v = s === '-' ? -p[n] : p[n]; return `${v < 0 ? '−' : '+'} ${show(Math.abs(v))}`; };

function trackPath() { const f = curve(L, p); let d = '', pen = false; const far = L.size * 3; for (let x = -L.size - 9; x <= L.size + 9; x += .05) { const y = f(x); if (Math.abs(y) > far) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true; } return d; }
function draw(v) {
  const S = L.size, W = S * 2 * U; let s = peaks(v, seeded(11)) + (L.fog ? fog(v) : '') + '<g transform="translate(20 20)">', grid = '', nums = '';
  for (let i = -S; i <= S; i++) { grid += `M${X(i)} 0V${W}M0 ${Y(i)}H${W}`; if (i) { nums += `<text x="${X(i)}" y="${Y(0) + 19}" text-anchor="middle">${show(i)}</text>`; nums += `<text x="${X(0) - 8}" y="${Y(i) + 6}" text-anchor="end">${show(i)}</text>`; } }
  s += `<path d="${grid}" stroke="${INK}" stroke-opacity=".17" stroke-width="1.5"/><path d="M${X(0)} -8V${W}M0 ${Y(0)}H${W + 8}" stroke="${INK}" stroke-width="3"/><path d="M${X(0)} -18l-7 13h14ZM${W + 18} ${Y(0)}l-13 -7v14Z" fill="${INK}"/><g font-size="17" fill="${INK}" stroke="#fff" stroke-opacity=".7" stroke-width="4" paint-order="stroke">${nums}<text x="${W - 2}" y="${Y(0) - 12}" text-anchor="middle" font-size="22">x</text><text x="${X(0) + 14}" y="8" font-size="22">y</text></g>`;
  if (seen) { const d = trackPath(); s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`; }
  for (const [x, y] of L.snow || []) s += snowman(X(x), Y(y));
  L.cocoa.forEach(([x, y], i) => { s += cup(X(x), Y(y), taken.has(i)); });
  s += '<g id="sid"></g></g>'; k.board.innerHTML = s; place();
  k.board.setAttribute('aria-label', `Graph from −${S} to ${S}. Cups at ${L.cocoa.map(c => `${show(c[0])}, ${show(c[1])}`).join('; ')}.${L.snow ? ` Snowmen at ${L.snow.map(c => c.map(show).join(', ')).join('; ')}.` : ''}`);
  for (const el of document.querySelectorAll('.dial')) { const n = el.dataset.q, q = L.dials[n], flip = el.dataset.s === '-', now = p[n]; el.querySelector('output').textContent = word(n, el.dataset.s); const [up, down] = el.querySelectorAll('button'); up.disabled = busy || (flip ? now <= q.min : now >= q.max); down.disabled = busy || (flip ? now >= q.max : now <= q.min); }
  if ($('go')) $('go').disabled = busy;
  k.count(`${taken.size} of ${L.cocoa.length} cups`);
}
/* Sid waits where the track comes in on the left, or in the corner if there is fog. */
function place() {
  const g = $('sid'); if (!g) return; let q = rider;
  if (!q) { const f = curve(L, p); let x = -L.size + .9; if (seen) { while (x < L.size && Math.abs(f(x)) > L.size - 1.2) x += .05; if (x >= L.size) x = -L.size + .9; } q = { x, y: seen ? clamp(f(x), -L.size, L.size) : -L.size + .3, a: seen ? slope(f, x) : 0 }; }
  g.innerHTML = `<g transform="translate(${X(q.x)} ${Y(q.y)}) rotate(${q.a}) translate(0 -4) scale(.82)">${sid(q.mood)}</g>`;
}
const slope = (f, x) => clamp(-Math.atan((f(x + .02) - f(x - .02)) / .04) * 180 / Math.PI, -78, 78);

async function go() {
  if (busy || k.won) return; busy = true; seen = true; taken.clear(); tries++; const r = ride(L, p), f = curve(L, p), way = []; let len = 0;
  for (let x = -L.size - .6; x <= L.size + .6; x += .03) { const y = f(x), out = Math.abs(y) > L.size + 1.5; len += out ? .006 : Math.min(1.2, Math.hypot(.03, f(x + .03) - y)); way.push([len, x, y]); if (r.crash !== null && x >= r.crash) break; }
  k.draw(); tone(220, { len: 1, to: 520, type: 'sawtooth', vol: .025 }); let i = 0;
  const fine = await k.tween(clamp(len * 150, 700, 3600), t => {
    while (i < way.length - 1 && way[i][0] < t * len) i++; const [, x, y] = way[i]; rider = { x, y, a: slope(f, x) };
    let more = false; L.cocoa.forEach((c, j) => { if (r.got[j] && !taken.has(j) && x >= c[0]) { taken.add(j); sound.good(taken.size - 1); more = true; } }); more ? k.draw() : place();
  }, t => t);
  if (!fine) return;
  if (r.crash !== null) { sound.bad(); const at = { ...rider }; if (!await k.tween(700, t => { rider = { x: at.x + t * .7, y: at.y + Math.sin(t * 3.1) * 1.4 - t, a: at.a + t * 330, mood: 'oh' }; place(); })) return; }
  busy = false; rider = null; if (r.ok) { k.draw(); k.win(); return; }
  if (L.fog && r.crash === null) seen = true; taken.clear(); k.draw();
  const miss = L.cocoa[r.got.indexOf(false)], y = miss && f(miss[0]);
  k.tell(r.crash !== null ? 'Sorry, snowman. Find a track that keeps away from them.' : `Missed one. At x = ${show(miss[0])} the track is at ${Math.abs(y) > 99 ? 'the clouds' : show(Math.round(y * 100) / 100)}, but the cup is at ${show(miss[1])}.`);
}
$('controls').addEventListener('click', e => {
  const b = e.target.closest('.dial button'); if (!b || busy || k.won) return; const n = b.parentNode.dataset.q, q = L.dials[n], all = steps(q), flip = b.parentNode.dataset.s === '-' ? -1 : 1, i = clamp(all.indexOf(p[n]) + b.dataset.d * flip, 0, all.length - 1);
  past.push({ ...p }); p = { ...p, [n]: all[i] }; if (L.fog) seen = false; tone(330 + i * 28, { len: .07, vol: .1 }); k.draw();
});
k.first();
