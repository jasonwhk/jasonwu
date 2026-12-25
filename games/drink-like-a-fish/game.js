import { kit, sound, tone } from '../math-kit/kit.js';
import { start, pour, serve, solve } from './engine.js';
import { LEVELS } from './levels.js';
import { bar, jug, faucet, drain, fish } from './art.js';

const INK = '#063b42', H = 400, BAR = 366, RED = ['#ff8f2e', '#e0425a'];
let L, s, show, past, pick, busy, stream, tip;
const k = kit({
  id: 'jugs', levels: LEVELS, box: () => [400, H], canUndo: () => past.length && !busy, press: el => choose(el.dataset.f),
  start(l) { L = l; s = start(l); show = [...s]; past = []; pick = null; busy = false; stream = null; tip = null; },
  undo() { s = past.pop(); show = [...s]; pick = tip = null; },
  hint() { if (busy) return; const [a, b] = solve(L, s)[0], n = x => x === 'T' ? 'the tap' : x === 'D' ? 'the drain' : `the ${L.jugs[x]} litre jug`; pick = null; tip = [String(a), String(b)]; k.draw(); return a === 'T' ? `Fill ${n(b)} from the tap.` : b === 'D' ? `Empty ${n(a)} into the drain.` : `Pour ${n(a)} into ${L.jugs[a] === L.jugs[b] ? 'the other one' : n(b)}.`; },
  draw,
});
const spot = i => { const n = L.jugs.length, gap = Math.min(128, 372 / n); return 190 + (i - (n - 1) / 2) * gap; };
function draw(v) {
  const top = Math.max(...L.jugs), u = Math.min(26, (L.tap ? 176 : 206) / top), w = L.jugs.length > 3 ? 48 : 62, happy = k.won; let q = bar(v, BAR);
  L.want.forEach((a, i) => { const x = L.want.length > 1 ? 70 + i * 196 : 150; q += `<g transform="translate(${x} 50) scale(1.15)">${fish(RED[i], happy, i === 1)}</g><g transform="translate(${x + 47} 20)"><path d="M0 14Q0 0 14 0H64Q78 0 78 14V28Q78 42 64 42H16L-6 48L2 34Q0 32 0 28Z" fill="#fff" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><text x="39" y="29" text-anchor="middle" font-size="23" fill="${INK}">${a} l</text></g>`; });
  const spotFor = (id, x, y, art, name, on) => `<g class="tap ${tip?.includes(id) ? 'hinted' : ''}" data-f="${id}" tabindex="0" role="button" aria-label="${name}" transform="translate(${x} ${y})">${art}<rect x="-42" y="-34" width="84" height="74" fill="transparent"/><rect class="ring" x="-42" y="-34" width="84" height="74" rx="10" fill="none" stroke="#e0425a" stroke-width="4"/></g>`;
  if (L.tap) q += spotFor('T', 46, 136, faucet(pick === 'T'), 'Water tap') + spotFor('D', 352, 140, drain, 'Drain');
  L.jugs.forEach((cap, i) => {
    const x = spot(i), on = pick === String(i), h = cap * u;
    q += `<g class="tap ${tip?.includes(String(i)) ? 'hinted' : ''}" data-f="${i}" tabindex="0" role="button" aria-label="Jug for ${cap} litres, ${s[i]} inside" transform="translate(${x} ${BAR - (on ? 12 : 0)})">${jug(cap, show[i], u, on, w)}<text y="${-Math.min(h / 2, 60) + 8}" text-anchor="middle" font-size="26" fill="${INK}" stroke="#fff" stroke-width="5" paint-order="stroke">${Math.round(show[i])}</text><rect x="${-w / 2 - 14}" y="${-h - 30}" width="${w + 38}" height="${h + 56}" fill="transparent"/><rect class="ring" x="${-w / 2 - 10}" y="${-h - 24}" width="${w + 34}" height="${h + 28}" rx="10" fill="none" stroke="#e0425a" stroke-width="4"/></g><text x="${x}" y="${BAR + 28}" text-anchor="middle" font-size="16" fill="#fff">${cap} litres</text>`;
  });
  if (stream) q += `<path d="${stream}" fill="none" stroke="#27b8d8" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`;
  k.board.innerHTML = q; k.count(`${past.length} ${past.length === 1 ? 'move' : 'moves'}, best ${L.best}`);
}
async function choose(id) {
  if (busy || k.won) return; tip = null;
  if (pick === null) { if (id === 'D') { k.tell('First tap the jug that you want to empty.'); return k.draw(); } if (id !== 'T' && !s[id]) { k.tell('This jug is empty. ' + (L.tap ? 'Tap the water tap first, then the jug.' : 'Tap a jug with water in it first.')); return k.draw(); } pick = id; sound.tap(); k.tell(id === 'T' ? 'Now tap a jug to fill it.' : `Now tap where the water should go${L.tap ? ': another jug or the drain' : ''}.`); return k.draw(); }
  if (pick === id) { pick = null; k.tell(L.say); return k.draw(); }
  const from = pick === 'T' ? 'T' : +pick, to = id === 'D' || id === 'T' ? id : +id, t = pour(L, s, from, to); pick = null;
  if (!t) { sound.bad(); k.tell(id === 'T' ? 'The tap only gives water.' : 'That is not possible, the jug is already full.'); return k.draw(); }
  past.push(s); const old = s; s = t; busy = true; k.tell(L.say); const X = a => a === 'T' ? 61 : a === 'D' ? 352 : spot(a), a = [X(from) + (from === 'T' ? 0 : 0), from === 'T' ? 158 : 190], b = [X(to), to === 'D' ? 132 : BAR - 24];
  stream = from === 'T' ? `M${a[0]} 162Q${b[0]} 150 ${b[0]} 200V${b[1]}` : `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} 146 ${b[0]} ${to === 'D' ? 132 : 196}${to === 'D' ? '' : `V${b[1]}`}`;
  tone(300, { len: .5, to: 700, type: 'sine', vol: .1 });
  if (!await k.tween(520, p => { show = old.map((n, i) => n + (t[i] - n) * p); k.draw(); })) return;
  stream = null; busy = false; if (serve(L, s)) { k.win(); sound.good(3); } k.draw();
}
k.board.addEventListener('click', e => { const t = e.target.closest('.tap'); if (t) choose(t.dataset.f); else if (pick !== null) { pick = null; k.tell(L.say); k.draw(); } });
k.first();
