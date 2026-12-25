import { kit, $, sound, tone, seeded } from '../math-kit/kit.js';
import { mix, same, amount, solve } from './engine.js';
import { LEVELS } from './levels.js';
import { meadow, rabbit, hutch, carrot, INK } from './art.js';

let L, set, op, pick, pop = 1, tip;
const slots = () => L.have.length + L.best;
const num = e => (e === .5 ? '½' : String(e).replace('-', '−'));
/* A power as SVG text: base with raised exponent, factors with exponent 0 left out. */
function power(h, z) { const f = L.base.map((b, i) => [b, h[i]]).filter(q => q[1] !== 0 || L.base.length === 1); return (f.length ? f : [[1, 1]]).map(([b, e], i) => `${i ? `<tspan font-size="${z * .7}"> · </tspan>` : ''}<tspan>${b}</tspan>${e === 1 && L.base.length > 1 ? '' : `<tspan dy="${-z * .42}" font-size="${z * .66}">${num(e)}</tspan><tspan dy="${z * .42}" font-size="1">&#8203;</tspan>`}`).join(''); }
function count(h) { const v = amount(L, h); if (Math.abs(v - Math.round(v)) < 1e-9) return Math.round(v).toLocaleString('en-US'); return v < 1 ? `1/${Math.round(1 / v)}` : `about ${v.toFixed(2)}`; }
const k = kit({
  id: 'rabbits', levels: LEVELS, box: () => [400, 400], canUndo: () => set.length > L.have.length, press: el => tapped(+el.dataset.f),
  start(l) { L = l; set = l.have.map(h => [...h]); op = '×'; pick = null; pop = 1; tip = null; $('controls').innerHTML = l.div ? '<div id="sign" role="group" aria-label="Sign"><button data-o="×" aria-pressed="true">× times</button><button data-o="÷" aria-pressed="false">÷ divided by</button></div>' : ''; },
  undo() { set.pop(); pick = tip = null; },
  hint() { const w = solve(L, set, slots() - set.length); pick = null; if (!w) return 'It can’t work any more with the hutches that are left. Undo a step.'; const [a, b, o] = w[0]; tip = [a, b]; k.draw(); return a === b ? `Use the blinking hutch twice${L.div ? `, with ${o}` : ''}.` : o === '÷' ? `Divide hutch ${a + 1} by hutch ${b + 1}.` : 'Multiply the two blinking hutches.'; },
  draw,
});
function draw(v) {
  const n = slots(), per = n <= 3 ? n : 4, rows = Math.ceil(n / per), z = n <= 3 ? 1.35 : 1.04; let s = meadow(v, 112, seeded(5));
  s += `<g transform="translate(66 88) scale(1.75)">${rabbit('#fff', k.won)}</g><g transform="translate(66 46)"><path d="M-46 8Q0 22 46 8Q30 -2 24 -3Q20 -24 0 -24Q-20 -24 -24 -3Q-30 -2 -46 8Z" fill="#ffd23f" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M-24 -2Q0 6 24 -2" fill="none" stroke="#ff5fa8" stroke-width="6"/></g>`;
  s += `<path d="M330 88V126M170 88V126" stroke="${INK}" stroke-width="9"/><rect x="134" y="12" width="250" height="82" rx="12" fill="#fff" stroke="${INK}" stroke-width="2.500"/><g transform="translate(160 50) scale(1.05)">${carrot}</g><text x="272" y="34" text-anchor="middle" font-size="15" fill="#7a4fb0">Wanted</text><text x="272" y="64" text-anchor="middle" font-size="29" fill="${INK}">${power(L.want, 29)}</text><text x="272" y="85" text-anchor="middle" font-size="15" fill="${INK}">${rabbits(L.want)}</text>`;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), m = r < rows - 1 ? per : n - per * (rows - 1), x = 200 + (i % per - (m - 1) / 2) * (n <= 3 ? 128 : 97), y = rows > 1 ? 188 + r * 132 : 236, h = set[i], goal = h && same(h, L.want), look = !h ? 'free' : pick === i ? 'pick' : goal ? 'goal' : '', q = i === set.length - 1 && set.length > L.have.length ? pop : 1;
    s += h ? `<g class="tap ${tip?.includes(i) ? 'hinted' : ''}" data-f="${i}" tabindex="0" role="button" aria-label="Hutch ${i + 1}: ${L.base.map((b, j) => `${b} to the ${num(h[j])}`).join(' times ')}, ${count(h)}" transform="translate(${x} ${y}) scale(${z * q})">${hutch(amount(L, h), look, k.won)}<rect x="-41" y="21" width="82" height="44" rx="8" fill="#fff" stroke="${INK}" stroke-width="2.500"/><text y="44" text-anchor="middle" font-size="${L.base.length > 2 ? 17 : 22}" fill="${INK}">${power(h, L.base.length > 2 ? 17 : 22)}</text><text y="60" text-anchor="middle" font-size="13" fill="#7a4fb0">${count(h)}</text><rect class="ring" x="-46" y="-50" width="92" height="118" rx="16" fill="none" stroke="#ffd23f" stroke-width="4"/></g>` : `<g transform="translate(${x} ${y}) scale(${z})">${hutch(0, 'free')}<text y="12" text-anchor="middle" font-size="15" fill="#c79fd0">free</text></g>`;
  }
  k.board.innerHTML = s; const f = n - set.length; k.count(`${f} ${f === 1 ? 'hutch' : 'hutches'} free`);
}
const rabbits = h => { const c = count(h); return c === '1' ? '1 rabbit' : c.startsWith('1/') ? `${c} of a rabbit` : `${c} rabbits`; };
function tapped(i) {
  if (k.won) return; tip = null; if (set.length >= slots()) { sound.bad(); return k.tell('All hutches are full. Undo a step and try another way.'); }
  if (pick === null) { pick = i; sound.tap(); k.tell(`Now tap the second hutch, or the same one again.`); return k.draw(); }
  const h = mix(set[pick], set[i], op), old = set.findIndex(q => same(q, h)); pick = null; if (old >= 0) { sound.bad(); k.tell('You already have that many rabbits in a hutch.'); return k.draw(); }
  set.push(h); if (same(h, L.want)) k.win(); else { k.tell(set.length >= slots() ? 'All hutches are full, but the right one is not there. Undo a step and try another way.' : L.say); [0, 4, 7].forEach((n, j) => tone(330 * 2 ** (n / 12), { at: j * .05, len: .12 })); }
  k.tween(260, t => { pop = .3 + .7 * t; k.draw(); });
}
$('controls').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; op = b.dataset.o; for (const x of document.querySelectorAll('[data-o]')) x.setAttribute('aria-pressed', x === b); sound.tap(); });
k.board.addEventListener('click', e => { const t = e.target.closest('.tap'); if (t) tapped(+t.dataset.f); else if (pick !== null) { pick = null; k.tell(L.say); k.draw(); } });
k.first();
