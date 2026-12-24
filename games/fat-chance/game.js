import { kit, $, sound, tone, clamp } from '../math-kit/kit.js';
import { setup, draw as roll, answers } from './engine.js';
import { LEVELS } from './levels.js';
import { tent, hamster, cheese, row, TEAM } from './art.js';

const INK = '#3a0a2a', TOP = 122;
let L, S, n, pick, at, show, running = false, seen, legs, joy;
const k = kit({
  id: 'chance', levels: LEVELS, box: () => [400, 494],
  start(l) {
    L = l; n = L.dial?.at; S = setup(L, n); pick = null; clear(); running = false; seen = false;
    $('controls').innerHTML = (L.dial ? '<div id="dial"><button data-d="-1" aria-label="Fewer">−</button><output></output><button data-d="1" aria-label="More">+</button></div>' : '') + '<button id="race" class="main"></button>'; $('race').onclick = race;
  },
  draw,
  hint() { if (running) return; seen = true; k.draw(); return S.all ? `Here are all ${S.all.length} ways it can go. Every way is equally likely, so count the colours.` : 'Here are the exact chances.'; },
  press(t) { choose(+t.dataset.r); },
});
function clear() { at = S.odds.map(() => 0); show = null; joy = []; legs = S.odds.map(() => 0); }
const odds = i => S.all ? `${S.all.filter(o => o.hit[i]).length} of ${S.all.length}` : `${(S.odds[i] * 100).toFixed(1)}%`;

function draw(v) {
  const N = S.racers.length, h = N === 3 ? 86 : 104; let s = tent(v);
  const set = L.bag ? L.bag(n) : L.set;
  s += show ? row(show, 200, set ? 95 : 74) + (set ? `<g transform="translate(70 16) scale(.65)">${row(set, 200, 50)}</g>` : '') : set ? row(set, 200, 72) : row(ready(), 200, 74);
  S.racers.forEach((r, i) => {
    const y = TOP + i * h, H = h - 8, x = 46 + at[i] / L.steps * 272, mine = pick === i;
    s += `<g class="${L.dial ? '' : 'tap '}lane" data-r="${i}" data-f="r${i}" ${L.dial ? '' : `tabindex="0" role="button" aria-pressed="${mine}"`} aria-label="Hamster ${i + 1}: ${r}${seen ? `, ${odds(i)}` : ''}"><rect class="track" x="8" y="${y}" width="384" height="${H}" rx="14" fill="${mine ? '#fff3a8' : '#f7d9a6'}" stroke="${mine ? '#fff' : INK}" stroke-width="${mine ? 6 : 3}"/>${mine ? `<rect x="8" y="${y}" width="384" height="${H}" rx="14" fill="none" stroke="${INK}" stroke-width="2"/>` : ''}
      <path d="M344 ${y + 26}V${y + H - 4}" stroke="${INK}" stroke-width="4" stroke-dasharray="5 5"/><rect x="16" y="${y + 6}" width="8" height="17" rx="3" fill="${TEAM[i]}" stroke="${INK}" stroke-width="1.500"/><text x="31" y="${y + 21}" font-size="17.500" fill="${INK}">${r}</text>${seen ? `<text x="382" y="${y + 21}" text-anchor="end" font-size="17.500" fill="#b0104f">${odds(i)}</text>` : ''}
      <g transform="translate(368 ${y + H - 6}) scale(.8)">${cheese}</g><g transform="translate(${x} ${y + H - 5}) scale(${N === 3 ? .7 : .93})">${hamster(i, legs[i], joy.includes(i) ? 'joy' : '')}</g></g>`;
  });
  if (seen) s += ways(TOP + N * h + 4, 494 - TOP - N * h - 12);
  k.board.innerHTML = s;
  const d = $('dial'); if (d) { d.querySelector('output').textContent = `${L.dial.name}: ${n}`; const [a, b] = d.querySelectorAll('button'); a.disabled = running || n <= L.dial.min; b.disabled = running || n >= L.dial.max; }
  const b = $('race'); if (b) { b.textContent = L.dial || pick !== null ? 'Race!' : 'Tap a hamster first'; b.disabled = running || (!L.dial && pick === null); }
  k.count(pick !== null ? `Your bet: ${pick + 1}` : '');
}
const ready = () => { const o = S.all ? S.all[Math.floor(S.all.length * .4)].show : [['n', '?', 'white']]; return o.map(t => t[0] === 'd' ? t : t[0] === 'n' ? ['n', '?', 'white'] : t); };
/* Every way it can go as a square in the colours of the hamsters that are right, or bars if there are too many ways to draw. */
function ways(y, H) {
  if (!S.all) return S.odds.map((p, i) => { const h = Math.min(30, H / S.odds.length - 6), Y = y + i * (h + 6); return `<rect x="10" y="${Y}" width="380" height="${h}" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.500"/><rect x="10" y="${Y}" width="${380 * p}" height="${h}" rx="6" fill="${TEAM[i]}" stroke="${INK}" stroke-width="2.500"/>`; }).join('') + `<path d="M200 ${y - 3}v${H}" stroke="${INK}" stroke-width="2.500" stroke-dasharray="4 4"/>`;
  const all = [...S.all].sort((a, b) => key(a) - key(b)), N = all.length; let cols = 1, c = 0; for (let q = 1; q <= N; q++) { const z = Math.min(380 / q, H / Math.ceil(N / q), 46); if (z > c + .01) { c = z; cols = q; } }
  const x0 = 200 - cols * c / 2, z = c - Math.max(1.5, c * .1);
  return all.map((o, i) => { const x = x0 + i % cols * c, Y = y + Math.floor(i / cols) * c, on = TEAM.filter((_, j) => o.hit[j]); return `<rect x="${x}" y="${Y}" width="${z}" height="${z}" rx="${z * .16}" fill="${on[0] || '#ffffff70'}" stroke="${INK}" stroke-width="${z > 14 ? 2 : 1}"/>${on[1] ? `<path d="M${x + z - 1} ${Y + 1}V${Y + z - 1}H${x + 1}Z" fill="${on[1]}"/>` : ''}`; }).join('');
}
const key = o => { const i = o.hit.indexOf(true); return i < 0 ? 9 : i + (o.hit.filter(Boolean).length > 1 ? .5 : 0); };

function choose(i) { if (running || k.won || L.dial) return; pick = i; clear(); sound.tap(); k.tell(L.say); k.draw(); }
async function race() {
  if (running || k.won || (!L.dial && pick === null)) return; clear(); running = true; const log = [], sum = S.odds.map(() => 0);
  while (Math.max(...sum) < L.steps && log.length < 3000) { const o = roll(S); o.hit.forEach((h, i) => { if (h) sum[i]++; }); log.push(o); }
  k.tell('And they’re off!'); k.draw(); let i = 0;
  if (!await k.tween(clamp(log.length * 110, 1500, 5200), t => {
    const to = Math.max(1, Math.ceil(t * log.length)), was = i; while (i < to) { log[i].hit.forEach((h, j) => { if (h) { at[j]++; legs[j] += 1.4; } }); show = log[i].show; i++; }
    if (i !== was) { if (log.length < 90 || i % 3 === 0) tone(260 + 340 * Math.max(...at) / L.steps, { len: .04, vol: .06 }); k.draw(); }
  }, t => t)) return;
  const first = at.map((a, j) => a >= L.steps ? j : -1).filter(j => j >= 0), good = answers(L), right = good.includes(L.dial ? n : pick); joy = first; running = false; seen = true; k.draw();
  const luck = first.length > 1 ? 'A dead heat! ' : !L.dial && right && first[0] !== pick ? `Hamster ${first[0] + 1} was lucky this time, but yours was the best bet. ` : '';
  if (right) return k.win(luck + L.why);
  sound.bad();
  if (!L.dial) { const lucky = first.includes(pick) ? 'Won by luck! ' : ''; return k.tell(`${lucky}Your hamster had ${odds(pick)}, but hamster ${good[0] + 1} has ${odds(good[0])}. ${lucky ? 'Which one is the better bet?' : 'Try the better bet.'}`); }
  if (L.goal === 'fair') return k.tell(`${odds(0)} against ${odds(1)}. That is not fair yet.`);
  if (L.goal === 'best') return k.tell(`Red has ${odds(0)} now. There is a better way to pack.`);
  k.tell(S.odds[0] > .5 ? `${odds(0)} is more than half. But would fewer guests do?` : `${odds(0)} is less than half. More guests, please.`);
}
document.querySelector('footer').addEventListener('click', e => { const b = e.target.closest('#dial button'); if (!b || running || k.won) return; n = clamp(n + +b.dataset.d, L.dial.min, L.dial.max); S = setup(L, n); seen = false; clear(); tone(300 + n * 14, { len: .06, vol: .1 }); k.draw(); });
k.board.addEventListener('click', e => { const t = e.target.closest('.lane'); if (t) choose(+t.dataset.r); });
k.first();
