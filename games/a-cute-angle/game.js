import { kit, $, sound, tone, seeded, clamp } from '../math-kit/kit.js';
import { asked, dir, turn } from './engine.js';
import { LEVELS } from './levels.js';
import { jungle, branch, kiki, fly } from './art.js';

const INK = '#0c2a20', D = Math.PI / 180;
let L, val, busy, tongue, eaten, tries, hints, buzz;
const k = kit({
  id: 'angle', levels: LEVELS, box: () => [400, 345],
  start(l) {
    L = l; val = 90; busy = eaten = false; tongue = null; tries = hints = 0; buzz = [0, 0];
    $('controls').innerHTML = '<div id="dial"><button data-d="-10">−10</button><button data-d="-1">−1</button><output aria-live="polite"></output><button data-d="1">+1</button><button data-d="10">+10</button></div><button id="snap" class="main">Snap!</button>'; $('snap').onclick = snap;
  },
  hint() { if (busy) return; const x = asked(L); if (hints++) return `It is ${x}°. ${L.why.split('. ')[0]}.`; const lo = Math.floor((x - 4) / 10) * 10; return `It is ${x < 90 ? 'acute, less than 90°' : 'obtuse, more than 90°'}: somewhere between ${lo}° and ${lo + 20}°. Another hint tells you all.`; },
  draw,
});
/* Fits the figure into the clearing. Turns y round, because on the screen it goes down. */
function place() {
  const { p, circle } = L.fig, all = Object.values(p).flatMap(q => [q]); if (circle) { const [x, y] = p[circle[0]], r = circle[1]; all.push([x - r, y - r], [x + r, y + r]); }
  const xs = all.map(q => q[0]), ys = all.map(q => q[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], z = Math.min(300 / (x1 - x0 || 1), 236 / (y1 - y0 || 1));
  const f = q => [200 + (q[0] - (x0 + x1) / 2) * z, 174 - (q[1] - (y0 + y1) / 2) * z]; return { f, z, at: Object.fromEntries(Object.entries(p).map(([n, q]) => [n, f(q)])) };
}
const out = (v, deg, r) => [v[0] + Math.cos(deg * D) * r, v[1] - Math.sin(deg * D) * r];
function wedge(v, from, sweep, r, more) { const a = out(v, from, r), b = out(v, from + sweep, r); return `<path d="M${v}L${a}A${r} ${r} 0 0 ${sweep > 0 ? 0 : 1} ${b}Z" ${more}/>`; }
function draw(v) {
  const F = L.fig, { at, z } = place(), full = asked(L); let s = jungle(v, seeded(21));
  if (F.circle) { const [x, y] = at[F.circle[0]], r = F.circle[1] * z; s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${F.clock ? '#fff' : '#ffffff80'}" stroke="${INK}" stroke-width="${F.clock ? 7 : 4}"/>`; if (F.clock) for (let i = 1; i < 13; i++) { const q = out([x, y], 90 - i * 30, r - 18); s += `<text x="${q[0]}" y="${q[1] + 7}" text-anchor="middle" font-size="20" fill="${INK}">${i}</text>`; } if (F.dot) s += `<circle cx="${x}" cy="${y}" r="6" fill="${INK}"/>`; }
  s += branch(F.lines.map(l => `M${at[l[0]]}L${at[l[1]]}`).join(''));
  for (const l of F.ticks || []) { const [a, b] = [at[l[0]], at[l[1]]], t = Math.atan2(b[1] - a[1], b[0] - a[0]) / D; s += `<path d="M0 -10V10" stroke="${INK}" stroke-width="7" transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) rotate(${t})"/><path d="M0 -9V9" stroke="#fff" stroke-width="3" transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) rotate(${t})"/>`; }
  for (const l of F.arrows || []) { const [a, b] = [at[l[0]], at[l[1]]], [lo, hi] = a[0] < b[0] ? [a, b] : [b, a]; s += `<path d="M-7 -10L8 0L-7 10" fill="none" stroke="${INK}" stroke-width="5" transform="translate(${lo[0] * .75 + hi[0] * .25} ${lo[1] * .75 + hi[1] * .25})"/>`; }
  for (const [o, a, b] of F.corner || []) { const q = at[o], r = 20, A = dir(F.p[o], F.p[a]), B = dir(F.p[o], F.p[b]), c = out(q, A, r), d = out(q, B, r); s += `<path d="M${c}L${[c[0] + d[0] - q[0], c[1] + d[1] - q[1]]}L${d}" fill="none" stroke="${INK}" stroke-width="3.500"/>`; }
  for (const [o, a, b, w] of F.marks) { const A = dir(F.p[o], F.p[a]), t = turn(F.p[o], F.p[a], F.p[b]), n = parseInt(w), q = out(at[o], A + t * n / 2, Math.min(74, Math.max(48, 17 / Math.sin(n / 2 * D)))); s += wedge(at[o], A, t * n, 27, `fill="#ffd34d" stroke="${INK}" stroke-width="2.500"`) + `<text x="${q[0]}" y="${q[1] + 7}" text-anchor="middle" font-size="20" fill="${INK}" stroke="#d9f7c9" stroke-width="5" paint-order="stroke">${w}</text>`; }
  const [o, a, b] = F.ask, V = at[o], A = dir(F.p[o], F.p[a]), t = turn(F.p[o], F.p[a], F.p[b]), mid = A + t * full / 2, end = at[b], len = Math.hypot(end[0] - V[0], end[1] - V[1]), reach = Math.min(len * .68, 150), q = out(V, mid, Math.min(80, Math.max(50, 17 / Math.sin(full / 2 * D))));
  s += wedge(V, A, t * full, 32, `fill="#ff4f9a" fill-opacity=".85" stroke="${INK}" stroke-width="2.500"`) + `<text x="${q[0]}" y="${q[1] + 9}" text-anchor="middle" font-size="${k.won ? 24 : 30}" fill="#b0104f" stroke="#d9f7c9" stroke-width="6" paint-order="stroke">${k.won ? full + '°' : '?'}</text>`;
  if (tongue) { const e = out(V, A + t * val, reach * tongue); s += `<path d="M${V}L${e}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${V}L${e}" stroke="#ff4f9a" stroke-width="6" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="8" fill="#ff4f9a" stroke="${INK}" stroke-width="2.500"/>`; }
  const m = ((mid % 360) + 360) % 360, left = m > 90 && m < 270, tilt = clamp(left ? 180 - m : m > 180 ? m - 360 : m, -65, 65); // she looks into the angle
  if (!eaten) { const f = out(V, dir(F.p[o], F.p[b]), reach); s += `<g transform="translate(${f[0] + buzz[0]} ${f[1] + buzz[1]})">${fly}</g>`; }
  s += `<g transform="translate(${V}) ${left ? 'scale(-1 1)' : ''} rotate(${-tilt}) scale(.8)">${kiki(k.won ? 'joy' : '', k.won ? '#ff8f3a' : undefined)}</g>`;
  k.board.innerHTML = s; k.board.setAttribute('aria-label', `Figure. Known angles: ${F.marks.map(q => q[3]).join(', ') || 'none'}.`);
  const d = $('dial'); if (d) { d.querySelector('output').textContent = `${val}°`; for (const e of d.querySelectorAll('button')) e.disabled = busy; $('snap').disabled = busy; }
  k.count(tries ? `${tries} ${tries === 1 ? 'miss' : 'misses'}` : '');
}
async function snap() {
  if (busy || k.won) return; busy = true; const x = asked(L), hit = val === x; tone(300, { len: .16, to: 900, vol: .1 });
  if (!await k.tween(200, t => { tongue = Math.max(.01, t); k.draw(); })) return;
  if (hit) { eaten = true; sound.good(3); } else { sound.bad(); tries++; if (!await k.tween(500, t => { buzz = [Math.sin(t * 25) * 7 * (1 - t), -Math.abs(Math.sin(t * 13)) * 12 * (1 - t)]; k.draw(); })) return; }
  if (!await k.tween(260, t => { tongue = 1 - t; k.draw(); })) return; tongue = null; busy = false; buzz = [0, 0];
  if (hit) { k.win(); return k.draw(); } k.draw(); const by = Math.abs(val - x); k.tell(`${val}° is too ${val > x ? 'wide' : 'narrow'}${by <= 3 ? ', but only by a whisker' : ''}. ${L.say}`);
}
document.querySelector('footer').addEventListener('click', e => { const b = e.target.closest('#dial button'); if (!b || busy || k.won) return; val = clamp(val + +b.dataset.d, 1, 179); tone(240 + val * 3, { len: .05, vol: .09 }); k.draw(); });
k.first();
