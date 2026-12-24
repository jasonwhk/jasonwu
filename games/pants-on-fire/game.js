import { kit, $, sound, tone, calm } from '../math-kit/kit.js';
import { solve, truth, words, clash, NAMES } from './engine.js';
import { LEVELS } from './levels.js';
import { sky, animal } from './art.js';

const INK = '#14213d', MARK = { u: ['?', '#fff', INK], h: ['Honest', '#1fa463', '#fff'], l: ['Liar', '#d4142a', '#fff'] };
let L, who, marks, sol, tries, burn = 0, given = new Set();
const k = kit({
  id: 'pants', levels: LEVELS, box: () => [400, 345], press: el => mark(el.dataset.f),
  start(l) {
    L = l; who = Object.keys(L.says); marks = Object.fromEntries(who.map(x => [x, 'u'])); sol = solve(L.says)[0]; tries = 0; burn++; given.clear();
    $('controls').innerHTML = '<button id="check" class="main">Check</button>'; $('check').onclick = check;
  },
  hint() {
    const x = who.find(x => marks[x] !== (sol[x] ? 'h' : 'l')); if (!x) return 'All your marks are right. Press Check.';
    marks[x] = sol[x] ? 'h' : 'l'; given.add(x); k.draw(); return `${NAMES[x]} is ${sol[x] ? 'honest' : 'a liar'}. Can you see why?`;
  },
  draw,
});
function wrap(text, max) { const out = ['']; for (const w of text.split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > max) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; }
function draw(v, now = 0) {
  const h = Math.min(104, 335 / who.length), top = (345 - h * who.length) / 2, z = Math.min(1.12, (h - 3) / 79); let s = sky(v);
  who.forEach((x, i) => {
    const y = top + i * h, m = y + h / 2, [tag, bg, fg] = MARK[marks[x]], said = words(L.says[x], x); let size = who.length > 4 ? 15.5 : 17, lines = wrap(said, Math.floor(208 / size / .475));
    if (lines.length * size * 1.16 > h - 28) { size = 14.5; lines = wrap(said, 30); }
    const mood = !k.won ? '' : sol[x] ? 'joy' : 'fire', bh = h - 8;
    s += `<g class="tap${given.has(x) && !k.won ? ' given' : ''}" data-f="${x}" tabindex="0" role="button" aria-label="${NAMES[x]} says: ${said} Marked: ${{ u: 'not yet', h: 'honest', l: 'liar' }[marks[x]]}"><rect x="2" y="${y}" width="396" height="${h}" fill="transparent"/>
      <g transform="translate(40 ${m + 5 * z}) scale(${z})">${animal(x, mood, 1 + Math.sin(now * 9 + i * 2) * .16)}</g>
      <path d="M90 ${m - bh / 2}H310V${m + bh / 2}H90V${m + 1}L74 ${m - 9}L90 ${m - 13}Z" fill="#fff" stroke="${INK}" stroke-width="2.800" stroke-linejoin="round"/>
      <text x="99" y="${m - bh / 2 + 17}" font-size="13" fill="#b80f22">${NAMES[x]}</text><text font-size="${size}" fill="${INK}">${lines.map((l, j) => `<tspan x="99" y="${m + 7 + (j - (lines.length - 1) / 2) * size * 1.16 + size * .35}">${l}</tspan>`).join('')}</text>
      <rect x="319" y="${m - 21}" width="75" height="42" rx="6" fill="${bg}" stroke="${INK}" stroke-width="2.800"/><text x="356.500" y="${m + (tag === '?' ? 9 : 6)}" text-anchor="middle" font-size="${tag === '?' ? 25 : 18}" fill="${fg}">${tag}</text></g>`;
  });
  k.board.innerHTML = s; k.count(tries ? `${tries} ${tries === 1 ? 'miss' : 'misses'}` : '');
}
function mark(x) { if (k.won) return; marks[x] = { u: 'h', h: 'l', l: 'u' }[marks[x]]; tone({ u: 300, h: 520, l: 220 }[marks[x]], { len: .08, vol: .12 }); k.draw(); }
$('board').addEventListener('click', e => { const t = e.target.closest('.tap'); if (t) mark(t.dataset.f); });
async function check() {
  if (k.won) return; const open = who.filter(x => marks[x] === 'u');
  if (open.length) { sound.tap(); return k.tell(`Decide about everybody first. ${open.map(x => NAMES[x]).join(' and ')} ${open.length > 1 ? 'are' : 'is'} still open.`); }
  const w = Object.fromEntries(who.map(x => [x, marks[x] === 'h'])), odd = clash(L.says, w);
  if (odd.length) { const x = odd[0], t = truth(L.says[x], w); tries++; sound.bad(); k.draw(); return k.tell(`With your marks, what ${NAMES[x]} says would be ${t ? 'true' : 'false'}. But you marked ${NAMES[x]} as ${w[x] ? 'honest' : 'a liar'}. That does not fit.`); }
  k.win(); k.draw(); tone(160, { len: .5, to: 60, type: 'sawtooth', vol: .08 }); if (calm.matches) return;
  const me = ++burn; for (let i = 0; i < 40 && me === burn; i++) if (!await k.tween(400, t => { if (me === burn) draw(k.view, (i + t) * .4); }, t => t)) return;
}
k.first();
