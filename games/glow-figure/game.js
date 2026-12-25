import { kit, $, sound, tone, seeded } from '../math-kit/kit.js';
import { value, start, tap, ways, solved, rules, lit } from './engine.js';
import { LEVELS } from './levels.js';
import { night, shelf, jar, wire, bat } from './art.js';

let L, s, glow = 1, hot = [], tip = null, tries;
const nice = n => { const a = Math.abs(n), w = Math.floor(a), f = { .25: '¼', .5: '½', .75: '¾' }[a - w] || ''; return (n < 0 ? '−' : '') + (w || !f ? w : '') + f; };
const k = kit({
  id: 'glow', levels: LEVELS, box: () => [400, 400], press: el => push(+el.dataset.f),
  start(l) { L = l; s = start(l); glow = 1; hot = []; tip = null; tries = 0; $('controls').innerHTML = l.dark ? '<button id="check" class="main">Check</button>' : ''; if (l.dark) $('check').onclick = check; },
  hint() { const w = ways(L, s)[0], i = w.findIndex(Boolean); if (i < 0) return 'The lights are right. Press Check.'; tip = i; k.draw(); return `Tap the jar with the blinking label${w[i] > 1 ? ' twice' : ''}.`; },
  draw,
});
function rowsOf(n) { return n > 5 ? [[...Array(Math.ceil(n / 2)).keys()], [...Array(Math.floor(n / 2)).keys()].map(i => i + Math.ceil(n / 2))] : [[...Array(n).keys()]]; }
function draw(v) {
  let q = night(v, seeded(9)); const R = rowsOf(L.jars.length), sum = value(L, s);
  q += `<g transform="translate(${R.length > 1 ? 112 : 130} 60)">${bat(L.ask === 'most' ? 'max' : L.ask || nice(L.want), k.won)}</g>`;
  const show = !L.dark || k.won; q += `<g transform="translate(312 ${R.length > 1 ? 84 : 92})"><rect x="-68" y="-34" width="136" height="68" rx="16" fill="#0b1230" stroke="#e9ff70" stroke-width="3"/><text y="-13" text-anchor="middle" font-size="15" fill="#aebcf0">Your lights</text><text y="22" text-anchor="middle" font-size="33" fill="${k.won ? '#e9ff70' : '#fff'}">${show ? nice(sum) : '?'}</text></g>`;
  R.forEach((row, r) => {
    const gap = Math.min(94, 388 / row.length), y = R.length > 1 ? 246 + r * 126 : 318, x0 = 200 - gap * (row.length - 1) / 2, z = R.length > 1 ? 1 : Math.min(1.15, gap / 72); q += shelf(x0 - gap / 2 + 3, y, gap * row.length - 6);
    for (const i of row) { const x = x0 + (i - row[0]) * gap; for (const j of L.wires?.[i] || []) q += wire(x + 6, x0 + (j - row[0]) * gap - 6, y + 12); }
    for (const i of row) { const x = x0 + (i - row[0]) * gap, d = s[i], g = hot.includes(i) ? glow : 1; q += `<g class="tap" data-f="${i}" tabindex="0" role="button" aria-label="Jar ${L.mask && !k.won ? i + 1 : nice(L.jars[i])}: ${{ 0: 'dark', 1: 'light', 2: 'two lights', '-1': 'shadow' }[d]}" transform="translate(${x} ${y - 1}) scale(${z})">${jar(d, L.mask && !k.won ? '?' : nice(L.jars[i]), g, tip === i)}<rect class="ring" x="-38" y="-95" width="76" height="97" rx="10" fill="none" stroke="#fff" stroke-width="3"/><rect x="-39" y="-100" width="78" height="104" fill="transparent"/></g>`; }
  });
  k.board.innerHTML = q; k.count(tries ? `${tries} ${tries === 1 ? 'miss' : 'misses'}` : L.max ? `${lit(s)} of ${L.max} lights` : '');
}
async function push(i) {
  if (k.won) return; s = tap(L, s, i); tip = null; hot = [i, ...(L.wires?.[i] || [])]; s[i] ? tone(s[i] < 0 ? 250 : 520 + 70 * (L.jars.length - i), { len: .25 }) : tone(200, { len: .1, vol: .1 });
  if (!L.dark && solved(L, s)) k.win(); else k.tell(value(L, s) === L.want && !rules(L, s) ? 'The sum is right, but two neighbours are arguing.' : L.max && lit(s) > L.max ? `Only ${L.max} lights, please.` : L.ask === 'most' && lit(s) === L.max ? 'Three lights, but there is a bigger number.' : L.say);
  k.tween(220, t => { glow = t; k.draw(); });
}
function check() { if (k.won) return; if (solved(L, s)) { k.win(); return k.draw(); } tries++; sound.bad(); const v = value(L, s); k.tell(`Your lights make ${nice(v)}. That is too ${v > L.want ? 'much' : 'little'}.`); k.draw(); }
k.board.addEventListener('click', e => { const t = e.target.closest('.tap'); if (t) push(+t.dataset.f); });
k.first();
