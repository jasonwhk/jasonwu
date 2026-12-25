import { kit, $, sound, tone, seeded, clamp } from '../math-kit/kit.js';
import { LEVELS } from './levels.js';
import { picture, night, bed, at, INK } from './art.js';

let L, mix, ex, value, shown, tries;
const k = kit({
  id: 'sheep', levels: LEVELS, box: () => [400, 400], press: other,
  start(l) {
    L = l; value = 0; shown = 0; tries = 0; ex = 0; const rnd = seeded(LEVELS.indexOf(l) + 5); mix = l.all.map(p => [rnd(), p]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    $('controls').innerHTML = '<div id="dial"><button data-d="-10">−10</button><button data-d="-1">−1</button><output aria-live="polite">0</output><button data-d="1">+1</button><button data-d="10">+10</button></div><button id="ask">That many!</button>';
    $('dial').onclick = e => { const d = e.target.dataset.d; if (d && !k.won) turn(+d); }; $('ask').onclick = ask;
  },
  hint: () => L.tip, draw,
});
function turn(d) { value = clamp(value + d, 0, 99); $('dial').querySelector('output').textContent = value; tone(300 + value * 8, { len: .05, vol: .1 }); }
function other() { if (k.won) return; ex = (ex + 1) % mix.length; sound.tap(); k.draw(); }
function draw(v) {
  let s = night(v, seeded(3)); const n = L.all.length;
  if (!k.won) {
    const [w, h, g] = picture(L, mix[ex]), z = Math.min(270 / w, 128 / h, 2.4);
    s += at(200, 334, bed) + `<g fill="#cfc4ff" stroke="${INK}" stroke-width="3"><circle cx="150" cy="262" r="7"/><circle cx="138" cy="240" r="11"/></g><g class="tap" data-f="cloud" tabindex="0" role="button" aria-label="Show another example"><path d="M58 196Q14 192 22 148Q-2 108 40 84Q40 38 92 42Q124 4 178 22Q232 -4 268 30Q324 14 344 60Q392 70 382 118Q402 160 356 182Q336 220 288 206Q240 230 198 212Q146 232 110 208Q76 218 58 196Z" fill="#cfc4ff" stroke="${INK}" stroke-width="3"/><path class="ring" d="M50 200H350" stroke="#ffd23c" stroke-width="6" stroke-linecap="round"/>${at(200, 112, g, z)}</g>`;
    k.count(tries ? `${tries} wrong ${tries === 1 ? 'guess' : 'guesses'}` : '');
  } else {
    const c = L.cols, r = Math.ceil(n / c), [w, h] = picture(L, L.all[0]), z = Math.min(384 / c / (w + 8), 384 / r / (h + 8), 1.7), W = z * (w + 8), H = z * (h + 8);
    L.all.slice(0, shown).forEach((p, i) => { const x = 200 + (i % c - (c - 1) / 2) * W, y = 200 + ((i / c | 0) - (r - 1) / 2) * H; s += `<rect x="${x - W / 2 + 2}" y="${y - H / 2 + 2}" width="${W - 4}" height="${H - 4}" rx="8" fill="#cfc4ff"/>` + at(x, y, picture(L, p)[2], z); });
    k.count(`${shown} of ${n}`);
  }
  k.board.innerHTML = s;
}
async function ask() {
  if (k.won) return; const n = L.all.length;
  if (value !== n) { tries++; sound.bad(); k.draw(); return k.tell(value ? `${value} is too ${value < n ? 'few' : 'many'}. Tap the cloud to see other examples.` : 'Set your number first. Tap the cloud to see other examples.'); }
  const l = L; k.win(); let last = 0;
  await k.tween(Math.min(2200, 120 * n), t => { if (L !== l) return; shown = Math.max(1, Math.round(t * n)); if (shown !== last) { last = shown; k.draw(); } });
}
k.board.addEventListener('click', e => { if (e.target.closest('.tap')) other(); });
k.first();
