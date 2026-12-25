import { kit, $, sound, tone, seeded, clamp } from '../math-kit/kit.js';
import { stats, met, solved, solve, TOP } from './engine.js';
import { LEVELS } from './levels.js';
import { outback, joey, INK } from './art.js';

const G = 352, U = 27, NAME = { mean: 'Mean', median: 'Median', mode: 'Mode', range: 'Range', highest: 'Highest', spread: 'Spread', below: 'Below average', above: 'Above average', different: 'Different' };
let L, v, show, past, drag = null, tip, hintSol;
const nice = x => x === null ? 'none' : Number.isInteger(x) ? String(x) : (Math.abs(x * 2 - Math.round(x * 2)) < 1e-9 ? x.toFixed(1) : `≈ ${x.toFixed(1)}`);
const k = kit({
  id: 'joeys', levels: LEVELS, box: () => [400, 400], canUndo: () => past.length, press: el => { const i = +el.dataset.f; save(); set(i, (v[i] + 1) % (TOP + 1)); },
  start(l) { L = l; v = l.v.map(h => h ?? 0); show = [...v]; past = []; drag = tip = hintSol = null; $('controls').innerHTML = `<div id="goals" aria-live="polite">${l.goals.map(() => '<p></p>').join('')}</div>`; },
  undo() { v = past.pop(); show = [...v]; tip = null; },
  hint() { const same = s => s.filter((h, i) => h === v[i]).length; hintSol = solve(L).reduce((a, s) => !a || same(s) > same(a) ? s : a, null); const i = hintSol.findIndex((h, j) => h !== v[j]); if (i < 0) return; tip = [i, hintSol[i]]; k.draw(); return `In one solution, joey number ${i + 1} jumps ${hintSol[i] ? hintSol[i] : 'not at all, so 0'}.`; },
  draw,
});
const gap = () => Math.min(92, 366 / v.length), X = i => 212 + (i - (v.length - 1) / 2) * gap(), Y = h => G - h * U;
function draw(w) {
  let s = outback(w, G, seeded(8)), d = ''; for (let h = 1; h <= TOP; h++) d += `M28 ${Y(h)}H396`; s += `<path d="${d}" stroke="${INK}" stroke-width="1.200" stroke-dasharray="3 6" opacity=".45"/>`; for (let h = 0; h <= TOP; h++) s += `<text x="15" y="${Y(h) + 5}" text-anchor="middle" font-size="14" fill="${INK}">${h}</text>`;
  const z = Math.min(1, gap() / 62);
  if (tip) s += `<rect class="hinted" x="${X(tip[0]) - gap() / 2 + 4}" y="${Y(tip[1]) - 5}" width="${gap() - 8}" height="10" rx="5" fill="#d4142a"/>`;
  if (k.won) { const m = Y(stats.mean(v)); s += `<path d="M28 ${m}H396" stroke="#fff" stroke-width="7"/><path d="M28 ${m}H396" stroke="#1d6b52" stroke-width="4"/>`; }
  v.forEach((h, i) => { const free = L.v[i] === null, x = X(i), y = Y(show[i]); s += `<g ${free ? `class="tap" data-f="${i}" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${h}"` : ''} aria-label="Joey ${i + 1}, height ${h}"><ellipse cx="${x}" cy="${G + 8}" rx="${Math.max(9, 22 - show[i])}" ry="5" fill="${INK}" opacity=".35"/>${show[i] > .4 ? `<path d="M${x} ${G + 2}V${y + 5}" stroke="${free ? '#d4142a' : '#2563a8'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/>` : ''}<g transform="translate(${x} ${y}) scale(${z})">${joey(free ? '#e2382b' : '#2f74c0', k.won, h)}${free && !k.won ? `<path d="M-9 -82L0 -91L9 -82" fill="none" stroke="${h < TOP ? '#d4142a' : 'none'}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<rect class="ring" x="-28" y="-80" width="58" height="84" rx="10" fill="none" stroke="#fff" stroke-width="4"/></g></g>`; });
  k.board.innerHTML = s;
  document.querySelectorAll('#goals p').forEach((p, i) => { const g = L.goals[i], ok = met(v, g); p.className = ok ? 'ok' : ''; p.innerHTML = `${NAME[g[0]]}<b>${nice(g[1])}</b>${ok ? 'done' : `now ${nice(stats[g[0]](v))}`}`; });
}
const save = () => { past.push([...v]); if (past.length > 100) past.shift(); };
function set(i, h) {
  if (k.won || v[i] === h) return; const from = show[i]; v[i] = h; tip = null; k.tell(L.say); tone(220 * 2 ** (h / 12 * 1.5), { len: .12, vol: .12 });
  if (solved(L, v)) { drag = null; k.win(); } k.tween(170, t => { show = show.map((q, j) => j === i ? from + (v[i] - from) * t : v[j]); k.draw(); });
}
const reach = e => clamp(Math.round((G - k.at(e)[1] - 26) / U), 0, TOP);
k.board.addEventListener('pointerdown', e => { if (k.won) return; const [x] = k.at(e), i = v.findIndex((_, j) => Math.abs(X(j) - x) <= gap() / 2); if (i < 0) return; if (L.v[i] !== null) { k.tell('The blue joeys stay where they are.'); return; } save(); drag = i; set(i, reach(e)); });
addEventListener('pointermove', e => { if (drag !== null && e.buttons) set(drag, reach(e)); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (drag !== null && past.length && String(past.at(-1)) === String(v)) { past.pop(); k.draw(); } drag = null; });
k.board.addEventListener('keydown', e => { const t = e.target.closest('.tap'), d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (t && d) { e.preventDefault(); const i = +t.dataset.f; save(); set(i, clamp(v[i] + d, 0, TOP)); } });
k.first();
