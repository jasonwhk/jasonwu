import { kit, $, sound, tone, seeded } from '../math-kit/kit.js';
import { read, open, won, walk, answers, across, wood } from './engine.js';
import { LEVELS } from './levels.js';
import { water, island, sign, fox, geese, flame } from './art.js';

let P, at, from, burnt, past, planks, pick, building, busy = false, fire = '', step, left, hinted;
const save = () => past.push({ at, from, burnt: new Set(burnt), planks, bridges: P.bridges });
const k = kit({
  id: 'bridges', levels: LEVELS, box: () => [400, 430],
  start(L) { P = read(L); at = L.start || null; from = null; burnt = new Set(); past = []; planks = L.build || 0; pick = null; building = planks > 0; busy = false; fire = ''; step = null; left = false; hinted = null;
    $('controls').innerHTML = planks ? '<button id="build"></button>' : ''; if (planks) $('build').onclick = () => { if (busy || !planks) return; building = !building; pick = null; k.tell(building ? 'Tap the two islands you want to join.' : P.say); k.draw(); }; },
  canUndo: () => past.length > 0 && !busy,
  undo() { const q = past.pop(); P.bridges = q.bridges; ({ at, from, burnt, planks } = q); fire = ''; pick = hinted = null; building = planks > 0 && !burnt.size; },
  hint, draw,
  press(t) { if (t.dataset.n) tapIsland(t.dataset.n); else tapBridge(+t.dataset.b); },
});

/* The shape of a bridge: straight, or bowed when several join the same two islands. */
function shape(i) {
  const b = P.bridges[i], same = P.bridges.map((q, j) => j).filter(j => { const q = P.bridges[j]; return (q.a === b.a && q.b === b.b) || (q.a === b.b && q.b === b.a); }), n = same.indexOf(i), o = (n - (same.length - 1) / 2) * 62, [lo, hi] = b.a < b.b ? [b.a, b.b] : [b.b, b.a];
  const [x1, y1] = P.islands[lo], [x2, y2] = P.islands[hi], d = Math.hypot(x2 - x1, y2 - y1), c = [(x1 + x2) / 2 - (y2 - y1) / d * o, (y1 + y2) / 2 + (x2 - x1) / d * o];
  const on = t => [(1 - t) ** 2 * x1 + 2 * t * (1 - t) * c[0] + t * t * x2, (1 - t) ** 2 * y1 + 2 * t * (1 - t) * c[1] + t * t * y2];
  return { d: `M${x1} ${y1}Q${c[0]} ${c[1]} ${x2} ${y2}`, on: (t, start) => on(start === lo ? t : 1 - t), len: d };
}
function draw(v) {
  let s = water(v, seeded(3)) + '<g transform="translate(0 5)">'; const can = at && !k.won ? new Map(open(P, burnt, at)) : new Map(), count = Object.fromEntries(P.names.map(n => [n, 0]));
  P.bridges.forEach((b, i) => { if (!burnt.has(i)) { count[b.a]++; count[b.b]++; } });
  const art = P.bridges.map((b, i) => { const q = shape(i);
    if (burnt.has(i)) return `<path d="${q.d}" fill="none" stroke="#08262b" stroke-width="9" stroke-dasharray="3 15" opacity=".75"/>`;
    let g = `<path class="hit" d="${q.d}" fill="none" stroke="transparent" stroke-width="36"/><path d="${q.d}" fill="none" stroke="#08262b" stroke-width="22"/>` + (b.stone ? `<path d="${q.d}" fill="none" stroke="#b9c3c4" stroke-width="16"/><path d="${q.d}" fill="none" stroke="#74858a" stroke-width="16" stroke-dasharray="2.500 11"/>` : `<path d="${q.d}" fill="none" stroke="${b.built ? '#ffc04d' : '#c47f3c'}" stroke-width="16"/><path d="${q.d}" fill="none" stroke="#5b3212" stroke-width="16" stroke-dasharray="2 7"/>`);
    if (b.way) for (const t of [.42, .58]) { const [x, y] = q.on(t, b.a), [x2, y2] = q.on(t + .02, b.a); g += `<path d="M-7 -9L8 0L-7 9L-3 0Z" fill="#fff" stroke="#08262b" stroke-width="3" paint-order="stroke" transform="translate(${x} ${y}) rotate(${Math.atan2(y2 - y, x2 - x) * 180 / Math.PI}) scale(1.3)"/>`; }
    return `<g class="${can.has(i) ? 'tap' : ''} bridge ${hinted === i ? 'hinted' : ''}" data-b="${i}" data-f="b${i}" ${can.has(i) ? 'tabindex="0" role="button"' : 'role="img"'} aria-label="${b.stone ? 'Stone bridge' : 'Bridge'} ${b.a} to ${b.b}${b.way ? ', one way' : ''}">${g}</g>`; });
  s += art.filter((_, i) => burnt.has(i)).join('') + art.filter((_, i) => !burnt.has(i)).join('');
  P.names.forEach((n, i) => { const [x, y] = P.islands[n], start = !at || building;
    s += `<g class="tap island" data-n="${n}" data-f="n${n}" tabindex="0" role="button" aria-label="Island ${n}, ${count[n]} ${count[n] === 1 ? 'bridge' : 'bridges'}${P.home === n ? ', the den' : ''}${at === n ? ', Rosa is here' : ''}" transform="translate(${x} ${y})"><circle r="44" fill="transparent"/>${start || [...can.values()].includes(n) ? `<circle r="47" fill="none" stroke="#ffd45e" stroke-width="3" stroke-dasharray="6 8" opacity="${pick === n ? 1 : .75}"/>` : ''}${pick === n ? '<circle r="47" fill="#ffd45e" opacity=".4"/>' : ''}${island(i, P.home === n)}${from === n && at !== n ? `<g transform="translate(2 14)">${geese}</g>` : ''}</g>`; });
  if (fire) s += `<g pointer-events="none">${fire}</g>`;
  if (at) { const [x, y] = step || P.islands[at]; s += `<g pointer-events="none" transform="translate(${x - (step ? 0 : 6)} ${y + (step ? 6 : 24)})">${fox(left)}</g>`; }
  for (const n of P.names) s += `<g pointer-events="none">${sign(count[n], P.islands[n][0] + 28, P.islands[n][1] + 18)}</g>`;
  k.board.innerHTML = s + '</g>';
  const n = wood(P) - burnt.size; k.count(n === 1 ? '1 bridge to burn' : `${n} bridges to burn`);
  const b = $('build'); if (b) { b.textContent = !planks ? 'All bridges built' : building ? `Building: tap two islands (${planks} left)` : `Build a bridge (${planks} left)`; b.disabled = !planks; b.setAttribute('aria-pressed', building); }
}
function tapIsland(n) {
  if (busy || k.won) return; hinted = null;
  if (building) {
    if (!pick) { pick = n; sound.tap(); k.tell('And the other end?'); return k.draw(); } if (pick === n) { pick = null; return k.draw(); }
    save(); P.bridges = [...P.bridges, { a: pick, b: n, built: true }]; planks--; pick = null; building = planks > 0; [0, .13, .26].forEach(t => tone(240, { at: t, len: .07, type: 'square', vol: .06 }));
    k.tell(building ? 'And one more.' : at ? 'Built. Now run.' : 'Built. Now tap the island where Rosa starts.'); return k.draw();
  }
  if (!at) { save(); at = n; sound.tap(); k.tell('Off she goes. Tap an island or a bridge.'); return k.draw(); }
  if (n === at) return; const way = open(P, burnt, at).filter(q => q[1] === n).sort((a, b) => P.bridges[b[0]].way - P.bridges[a[0]].way)[0]; // an arrow first: it can't be used later in the other direction
  if (way) return cross(...way); k.tell(P.bridges.some((b, i) => !burnt.has(i) && (b.a === n && b.b === at) && b.way) ? 'That bridge only goes the other way.' : 'There is no bridge to that island from here.');
}
function tapBridge(i) { if (busy || k.won || building) return; if (!at) return void k.tell('First tap the island where Rosa starts.'); const to = across(P.bridges[i], at); if (to && !burnt.has(i)) cross(i, to); }

async function cross(i, to) {
  save(); busy = true; hinted = null; from ??= at; const q = shape(i), b = P.bridges[i], start = at; left = P.islands[to][0] < P.islands[start][0]; fire = '';
  tone(300, { len: .25, to: 420, vol: .06 });
  if (!await k.tween(Math.min(620, 180 + q.len * 1.500), t => { step = q.on(t, start); step[1] -= Math.abs(Math.sin(t * 9)) * 6; k.draw(); })) return;
  step = null; at = to; busy = false;
  if (!b.stone) { burnt.add(i); for (let n = 1; n < 6; n++) { const [x, y] = q.on(n / 6, start); fire += flame(x, y + 4, .75 + (n % 2) * .3, n * 60); } tone(110, { len: .5, type: 'sawtooth', to: 50, vol: .05 }); sound.good(burnt.size - 1); } else sound.tap();
  k.draw(); if (won(P, burnt, at)) return k.win();
  const n = wood(P) - burnt.size; if (!n) return k.tell('All burnt, but this is not her den. Undo, and end there.');
  if (!open(P, burnt, at).length) { sound.bad(); return k.tell(`No way out, and ${n} ${n === 1 ? 'bridge is' : 'bridges are'} still standing. Undo a few steps.`); }
  k.tell(P.say);
}
function hint() {
  if (busy) return; const Q = { ...P, build: planks };
  if (!at || planks) { const a = answers(Q, 1, at && burnt.size ? null : at)[0]; if (at && burnt.size && planks) return 'Build first, then run. Undo until you are back at the start.'; if (!a) return 'That can’t work any more. Undo a step.';
    if (planks) { building = true; pick = a.build[0][0]; k.draw(); hinted = null; k.board.querySelector(`[data-n="${a.build[0][1]}"]`)?.classList.add('hinted'); return 'Join these two islands. Both of them have an odd number.'; }
    k.board.querySelector(`[data-n="${a.at}"]`)?.classList.add('hinted'); return P.names.some(n => P.bridges.reduce((s, b) => s + (b.a === n) + (b.b === n), 0) % 2) ? 'This is a good place to start: the number of bridges is odd.' : 'All the numbers are even, so you can start here.'; }
  const way = walk(P, at, burnt); if (!way) return 'From here it can’t work any more. Undo a step.'; hinted = way[0]; k.draw(); return 'Take this bridge next.';
}
k.board.addEventListener('click', e => { const n = e.target.closest('.island'), b = e.target.closest('.bridge'); if (n) tapIsland(n.dataset.n); else if (b) tapBridge(+b.dataset.b); });
k.first();
