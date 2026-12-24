import { kit, $, sound, tone, seeded } from '../math-kit/kit.js';
import { press as ride, solve, sum, show, label } from './engine.js';
import { LEVELS } from './levels.js';
import { world, GUESTS, car, barrier } from './art.js';

const INK = '#43180a', T = 12, H = 446;
let L, at, left, past, pos, busy, scene, seenView;
const fh = () => H / (L.top - L.bottom + 1), Y = f => T + (L.top - f + .5) * fh();
const k = kit({
  id: 'lift', levels: LEVELS, box: () => [400, 470],
  start(l) { L = l; at = pos = l.from; left = [...l.stops]; past = []; busy = false; seenView = null; $('controls').innerHTML = `<div id="lift" role="group" aria-label="Lift buttons">${l.buttons.map((b, i) => `<button data-i="${i}">${label(b)}</button>`).join('')}</div>`; },
  canUndo: () => past.length > 0 && !busy, undo() { ({ at, left } = past.pop()); pos = at; },
  hint() { if (busy) return; const way = solve(L, at, left); if (!way) return 'From here it can’t work any more. Undo a ride.'; const b = document.querySelector(`#lift [data-i="${way[0]}"]`); b.animate?.([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 400, iterations: 3 }); return `Press ${label(L.buttons[way[0]])}. From here it takes ${way.length} ${way.length === 1 ? 'ride' : 'rides'}.`; },
  draw,
});
function draw(v) {
  if (seenView !== v) { seenView = v; scene = world(v, Y(0) + fh() / 2, seeded(8)); } // the scenery only changes with the screen
  const h = fh(), roof = T; let s = scene + `<path d="M66 ${roof}L200 ${roof - 26 < v.y ? v.y + 2 : roof - 26}L334 ${roof}Z" fill="#7c2d12" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="78" y="${T}" width="244" height="${H}" fill="#fff4dc" stroke="${INK}" stroke-width="4"/>`;
  for (let f = L.top; f >= L.bottom; f--) {
    const y = Y(f), i = L.stops.indexOf(f), wait = left.includes(f), low = f < 0, shut = L.shut?.includes(f);
    s += `<rect x="80" y="${y - h / 2}" width="80" height="${h}" fill="${f === 0 ? '#bfe3b4' : low ? '#efc79b' : '#fff4dc'}"/><rect x="240" y="${y - h / 2}" width="80" height="${h}" fill="${i >= 0 ? wait ? '#ffd76a' : '#5b6b8c' : f === 0 ? '#bfe3b4' : low ? '#efc79b' : '#fff4dc'}"/><path d="M80 ${y + h / 2}H320" stroke="${INK}" stroke-width="${f === 0 ? 4 : 1.500}"/><text x="120" y="${y + Math.min(h * .36, 7)}" text-anchor="middle" font-size="${Math.min(h * .95, 21)}" fill="${INK}">${show(f)}</text>`;
    if (shut) s += barrier(242, y - h / 2 + 2, 76, h - 4);
  }
  s += `<rect x="162" y="${T + 2}" width="76" height="${H - 4}" fill="#5a2d1a"/><path d="M200 ${T}V${Y(pos) - 24}" stroke="#ffc64a" stroke-width="3"/>`;
  [...L.stops.entries()].sort((a, b) => b[0] % 2 - a[0] % 2).forEach(([i, f]) => { const y = Y(f), wait = left.includes(f), aside = i % 2 && left.some(g => g !== f && Math.abs(g - f) * h < 40) ? 36 : 0; s += `<g transform="translate(${wait ? 346 + aside : 280} ${y})">${wait ? `<path d="M${-28 - aside} 0L-10 -8V8Z" fill="#fff" stroke="${INK}" stroke-width="2.500"/><circle r="20" fill="#fff" stroke="${INK}" stroke-width="2.500"/><path d="M-17 0L-10 -5V5Z" fill="#fff"/>` : ''}<g transform="scale(${wait ? .95 : Math.min(1, h / 24)})">${GUESTS[i % 4](!wait)}</g>${wait ? '' : `<text x="22" y="2" font-size="15" fill="#fff">z z</text>`}</g>`; });
  s += `<g transform="translate(200 ${Y(pos)})">${car}</g>`;
  k.board.innerHTML = s; k.board.setAttribute('aria-label', `Hotel from floor ${show(L.bottom)} to ${show(L.top)}. The lift is on floor ${show(at)}. Guests for ${left.map(show).join(', ') || 'no floor'}.${L.shut ? ` Closed: ${L.shut.map(show).join(', ')}.` : ''}`);
  k.count(`${past.length} ${past.length === 1 ? 'ride' : 'rides'}, best ${L.best}`);
}
async function go(i) {
  if (busy || k.won) return; const b = L.buttons[i], r = ride(L, at, b);
  if (r.why) { sound.bad(); const to = b === 'x-1' ? -at : b[0] === 'x' ? at * +b.slice(1) : b[0] === '/' ? at / +b.slice(1) : at + +b;
    return void k.tell(r.why === 'half' ? `${show(at)} is odd, so you would end up between two floors.` : r.why === 'shut' ? `${sum(at, b, to)}, and the painter is busy there.` : `${sum(at, b, to)}, but the hotel ${r.why === 'top' ? `ends at ${show(L.top)}` : `only goes down to ${show(L.bottom)}`}.`); }
  if (r.to === at) return void k.tell(`${sum(at, b, at)}. That takes you nowhere.`);
  past.push({ at, left }); busy = true; const from = at, far = Math.abs(r.to - from); tone(260 + from * 12, { len: .12 + far * .05, to: Math.max(80, 260 + r.to * 12), vol: .09 });
  if (!await k.tween(220 + far * 55, t => { pos = from + (r.to - from) * t; k.draw(); })) return;
  at = pos = r.to; busy = false; const out = left.includes(at); left = left.filter(f => f !== at); k.draw(); out ? sound.good(L.stops.length - left.length) : sound.tap();
  if (!left.length) return k.win(`${L.why}${past.length > L.best ? ` (${past.length} rides, but ${L.best} are enough.)` : ''}`);
  k.tell(`${sum(from, b, at)}.${out ? ' Good night!' : ''} Still waiting: ${left.map(show).join(', ')}.`);
}
document.querySelector('footer').addEventListener('click', e => { const b = e.target.closest('#lift button'); if (b) go(+b.dataset.i); });
k.first();
