/* The guessing round between two places: garlic goes into five of six glasses, they are shuffled, and one is still good to drink. */
import * as art from './art.js';
const ease = k => k * k * (3 - 2 * k), DROP = 1.9;
export function bonusStart(n) {
  const good = Math.floor(Math.random() * 6), swaps = [], order = [0, 1, 2, 3, 4, 5]; let last = '';
  while (swaps.length < 4 + n * 2) { const a = Math.floor(Math.random() * 6), b = (a + 1 + Math.floor(Math.random() * 3)) % 6, key = [a, b].sort() + ''; if (key !== last) { swaps.push([a, b]); last = key; } }
  if (!swaps.some(p => p.includes(good))) swaps[1] = [good, (good + 2) % 6];
  return { t: 0, good, swaps, order, each: .62 - n * .07, picked: -1, since: 0, sel: 2, phase: 'garlic' };
}
/* order[i] is the glass that stands in place i. */
export function bonusStep(b, dt, say) {
  b.t += dt; if (b.phase === 'garlic') { const was = b.t - dt; for (let i = 0; i < 6; i++) if (i !== b.good && was < .4 + i * .13 + .3 && b.t >= .4 + i * .13 + .3) say('plop'); if (b.t > DROP + .3) { b.phase = 'shuffle'; b.t = 0; b.n = 0; } }
  else if (b.phase === 'shuffle') { if (b.t >= b.each) { const [x, y] = b.swaps[b.n];[b.order[x], b.order[y]] = [b.order[y], b.order[x]]; b.t = 0; b.n++; say('swap'); if (b.n === b.swaps.length) b.phase = 'pick'; } }
  else if (b.phase === 'done') b.since += dt;
}
export function bonusPick(b, i) { if (b.phase !== 'pick' || i < 0 || i > 5) return null; b.picked = i; b.phase = 'done'; b.since = 0; return b.order[i] === b.good; }
export const slot = (i, l, r) => l + (r - l) * (i + .5) / 6;
export function bonusDraw(c, b, l, r, y, s, keys) {
  const at = {}; b.order.forEach((g, i) => { at[g] = { x: slot(i, l, r), y: 0, z: 0 }; });
  if (b.phase === 'shuffle' && b.n < b.swaps.length) { const [p, q] = b.swaps[b.n], k = ease(Math.min(1, b.t / b.each)), xp = slot(p, l, r), xq = slot(q, l, r); at[b.order[p]] = { x: xp + (xq - xp) * k, y: Math.sin(k * Math.PI) * 26, z: 1 }; at[b.order[q]] = { x: xq + (xp - xq) * k, y: -Math.sin(k * Math.PI) * 34, z: -1 }; }
  const all = [0, 1, 2, 3, 4, 5].sort((u, v) => at[u].z - at[v].z);
  for (const g of all) {
    const p = at[g], mine = b.phase === 'done' && b.order[b.picked] === g, up = mine ? Math.min(1, b.since * 5) * 16 : 0;
    if (b.phase === 'garlic' && g !== b.good) { const k = (b.t - .4 - g * .13) / .3; if (k < 1) art.garlic(c, p.x, y - 118 * s + Math.max(0, k) ** 2 * 100 * s, s * .8); }
    art.glass(c, p.x, y + p.y - up, true, 0, s);
    if (b.phase === 'done' && b.since > .35 && g !== b.good) art.garlic(c, p.x, y + p.y - up - 22 * s, s * .62);
    if (b.phase === 'pick' && keys && b.order[b.sel] === g) { c.fillStyle = art.BONE; c.beginPath(); c.moveTo(p.x, y + 26); c.lineTo(p.x - 9, y + 40); c.lineTo(p.x + 9, y + 40); c.fill(); }
  }
}
