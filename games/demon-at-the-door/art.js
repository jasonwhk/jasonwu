/* Draws the house like a coloured woodcut: black ink, flat colour, gouged lines. Units are those of engine.js. */
import { W, H, BEAM, TALL, MID, isUp } from './engine.js';
export const INK = '#16110f', RED = '#e2391b', YELLOW = '#ffc62e', PALE = '#fdf6e6';
const TAU = 2 * Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ramp = stops => { const c = stops.map(([x, h]) => [x, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))]); return v => { let i = 1; while (i < c.length - 1 && v > c[i][0]) i++; const [a, p] = c[i - 1], [b, q] = c[i], f = clamp((v - a) / (b - a), 0, 1); return `rgb(${p.map((x, k) => Math.round(x + (q[k] - x) * f)).join()})`; }; };
export const speedColour = ramp([[30, '#2340b4'], [75, '#3f8fe0'], [120, '#c9ecf2'], [165, '#ffe27a'], [215, '#ff9d2b'], [290, '#e2391b']]);
const wall = ramp([[-200, '#7fb0e8'], [-80, '#a9d3ee'], [20, '#e6e4cf'], [130, '#fcc98a'], [350, '#f79a5c'], [900, '#ef7350']]);
const shade = ramp([[-200, '#5b8fd0'], [-80, '#86bbe0'], [20, '#cfcbae'], [130, '#f0ab62'], [350, '#e87a3c'], [900, '#d9502f']]);
const digits = ramp([[-200, '#1d3f86'], [-80, '#2f6296'], [20, '#6d6749'], [130, '#93500f'], [350, '#8a2f0c'], [900, '#6d1707']]);
const noise = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- Night outside: drawn once for each size ---------- */
export function night(g, w, h, house) {
  g.fillStyle = '#122a4a'; g.fillRect(0, 0, w, h);
  const s = house.s, gouge = (x, y, l, t) => { g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y - t, x + l, y); g.quadraticCurveTo(x, y + t, x - l, y); g.fill(); };
  g.fillStyle = '#24497a'; for (let i = 0; i < w * h / 1500 / s; i++) gouge(noise(i) * w, noise(i + 900) * h, (8 + 16 * noise(i + 50)) * s, 1.5 * s);
  const right = w - house.x - W * s, side = Math.max(house.x, right);
  g.fillStyle = PALE; for (let i = 0; i < 40; i++) { const x = noise(i + 300) * w, y = noise(i + 400) * h * .8, r = (2.5 + 4 * noise(i + 70)) * s; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos(k * TAU / 8) * (k % 2 ? r * .3 : r), y + Math.sin(k * TAU / 8) * (k % 2 ? r * .3 : r)); g.fill(); }
  if (side > 60 * s) { // room for a moon
    const x = right > 60 * s ? w - right / 2 + 6 * s : house.x / 2, y = 90 * s, r = Math.min(34 * s, side * .3);
    g.fillStyle = '#122a4a'; g.beginPath(); g.arc(x, y, r * 1.25, 0, TAU); g.fill();
    g.fillStyle = PALE; g.beginPath(); g.arc(x, y, r, -1.95, 1.2); g.arc(x - r * .42, y + r * .16, r * .95, 1.02, -1.77, true); g.fill();
  }
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, h); const base = house.y + TALL * s; for (let x = 0; x <= w; x += 6) g.lineTo(x, base - (18 + 14 * Math.sin(x / 70 / s) + 7 * Math.sin(x / 23 / s + 1)) * s); g.lineTo(w, h); g.fill();
  if (!house.sky) { // the roof
    const x = house.x, y = house.y - 7 * s, W1 = W * s, o = 16 * s, up = 120 * s; g.fillStyle = RED; g.strokeStyle = INK; g.lineWidth = 5 * s; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - o, y); g.lineTo(x + W1 * .18, y - up); g.lineTo(x + W1 * .82, y - up); g.lineTo(x + W1 + o, y); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.lineWidth = 2.5 * s; for (let r = 0; r < 7; r++) for (let i = -1; i < 20; i++) { g.beginPath(); g.arc(x + (i + (r % 2) / 2) * 20 * s, y - r * 18 * s - 18 * s, 10 * s, 0, Math.PI); g.stroke(); } g.restore();
  }
}

/* ---------- One room ---------- */
function room(g, up, t, now, sky) {
  const y = up ? 0 : H + BEAM, T = t === null ? 20 : t; g.fillStyle = wall(T); g.fillRect(0, y, W, H); g.save(); g.beginPath(); g.rect(0, y, W, H); g.clip();
  g.strokeStyle = shade(T); g.fillStyle = shade(T); g.lineWidth = 1.6;
  if (up) { g.beginPath(); for (let x = 45; x < W; x += 45) { g.moveTo(x, y); g.lineTo(x, y + H); } for (let i = 0; i < 26; i++) { const x = 45 * Math.floor(noise(i) * 8) + 8 + 28 * noise(i + 9), a = y + noise(i + 30) * H; g.moveTo(x, a); g.lineTo(x, a + 14 + 22 * noise(i + 5)); } g.stroke(); }
  else { g.beginPath(); for (let r = 0; r < 5; r++) { const a = y + r * 34; g.moveTo(0, a); g.lineTo(W, a); for (let x = r % 2 ? 30 : 60; x < W; x += 60) { g.moveTo(x, a); g.lineTo(x, a + 34); } } for (let i = 0; i < 24; i++) { const x = noise(i + 60) * W, a = y + noise(i + 90) * H; g.moveTo(x, a); g.lineTo(x + 9, a - 3); } g.stroke(); }
  if (T < 0) { // icicles and frost
    const f = clamp(-T / 170, .1, 1); g.fillStyle = '#f2fbff'; g.strokeStyle = '#3e74b4'; g.beginPath(); g.moveTo(0, y - 3); for (let i = 0; i <= 24; i++) { const x = i * 15; g.lineTo(x, y + 3 + 2 * f); g.lineTo(x + 7.5, y + 5 + (10 + 44 * noise(i + (up ? 7 : 40))) * f); } g.lineTo(W + 9, y - 3); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-3, y + H + 3); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + H - (5 + 5 * Math.sin(x / 31) + 3 * Math.sin(x / 13)) * f * 1.6); g.lineTo(W + 3, y + H + 3); g.fill(); g.stroke();
  }
  if (T > 60) { // flames along the floor
    const f = clamp((T - 30) / 330, .15, 1); for (const [col, k] of [['#e2391b', 1], ['#ffc62e', .55]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-9, y + H); for (let i = 0; i < 21; i++) { const x = i * 18, h = (16 + 34 * noise(i + (up ? 3 : 80))) * f * k * (1 + .22 * Math.sin(now * 5 + i * 1.9)); g.quadraticCurveTo(x - 4, y + H - h * .4, x + 3 + 3 * Math.sin(now * 3 + i), y + H - h); g.quadraticCurveTo(x + 7, y + H - h * .4, x + 9, y + H); } g.fill(); }
  }
  g.restore();
}
function number(g, text, sub, y, t) {
  if (!text && !sub) return; g.fillStyle = digits(t === null ? 20 : t); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `700 76px "Grenze Gotisch", serif`; g.fillText(text, W / 2, y + 100); if (sub) { g.font = `600 19px Gabarito, sans-serif`; g.fillText(sub, W / 2, y + 127); }
}

/* ---------- A molecule with a face: asleep when slow, wild when fast ---------- */
export function molecule(g, m, o = {}) {
  const v = Math.hypot(m.vx, m.vy) || .01, r = m.r, ux = m.vx / v, uy = m.vy / v;
  if (v > 60) { g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); const l = Math.min(26, v * .075); for (const q of [-.55, 0, .55]) { const sx = m.x - uy * r * q - ux * (r + 3), sy = m.y + ux * r * q - uy * (r + 3), k = q ? .6 : 1; g.moveTo(sx, sy); g.lineTo(sx - ux * l * k, sy - uy * l * k); } g.stroke(); }
  g.fillStyle = speedColour(v); g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.arc(m.x, m.y, r, 0, TAU); g.fill(); g.stroke();
  const f = r / 9, x = m.x + ux * 1.6 * f, y = m.y + uy * 1.2 * f; g.lineWidth = 1.5; g.lineCap = 'round';
  if (v < 80) { g.strokeStyle = v < 60 ? '#fff' : INK; g.beginPath(); for (const q of [-3.2, 3.2]) { g.moveTo(x + (q - 1.7) * f, y - .5 * f); g.quadraticCurveTo(x + q * f, y + 1.6 * f, x + (q + 1.7) * f, y - .5 * f); } g.stroke(); }
  else if (v < 200) { g.fillStyle = INK; g.beginPath(); g.arc(x - 3 * f, y - f, 1.35 * f, 0, TAU); g.arc(x + 3 * f, y - f, 1.35 * f, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y + f, 2.4 * f, .5, Math.PI - .5); g.stroke(); }
  else { for (const q of [-3.1, 3.1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + q * f, y - 1.6 * f, 2.7 * f, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x + (q + ux) * f, y + (uy - 1.6) * f, 1.2 * f, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(x, y + 4 * f, 2 * f, 1.7 * f, 0, 0, TAU); g.fill(); }
  if (o.ring) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(m.x, m.y, r + 6, 0, TAU); g.stroke(); g.strokeStyle = YELLOW; g.lineWidth = 3.4; g.beginPath(); g.arc(m.x, m.y, r + 6, 0, TAU); g.stroke(); }
}

/* ---------- The demon. x, y is the point between his feet ---------- */
export function demon(g, x, y, o = {}) {
  const now = o.now || 0, run = o.run || 0, hop = o.happy ? Math.abs(Math.sin(now * 7)) * 11 : run ? Math.abs(Math.sin(now * 22)) * 4 : 0, side = o.side || 1;
  g.save(); g.translate(x, y - hop); g.scale(side, 1); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.fillStyle = RED;
  g.lineWidth = 5; const legs = () => { g.beginPath(); g.moveTo(-4, -11); g.lineTo(-5 - run * 4 * Math.sin(now * 22), -2); g.moveTo(4, -11); g.lineTo(5 + run * 4 * Math.sin(now * 22), -2); g.stroke(); }; legs();
  g.lineWidth = 6.5; g.beginPath(); g.moveTo(5, -13); g.quadraticCurveTo(17, -8, 15, -21 + 2 * Math.sin(now * 3)); g.stroke(); g.strokeStyle = RED; g.lineWidth = 2.6; g.stroke(); // tail
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(15, -30 + 2 * Math.sin(now * 3)); g.lineTo(10, -20 + 2 * Math.sin(now * 3)); g.lineTo(20, -20 + 2 * Math.sin(now * 3)); g.closePath(); g.fill(); g.stroke();
  const hand = o.open ? [-15, -5] : o.happy ? [-13, -32] : [-12, -14]; g.lineWidth = 6.5; const arm = () => { g.beginPath(); g.moveTo(-5, -19); g.lineTo(...hand); if (o.happy) { g.moveTo(5, -19); g.lineTo(12, -30); } g.stroke(); };
  arm(); g.strokeStyle = RED; g.lineWidth = 2.8; arm(); g.strokeStyle = INK; g.lineWidth = 2.2;
  g.beginPath(); g.ellipse(0, -15, 8, 8.5, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = PALE; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 3.5, -37); g.quadraticCurveTo(q * 6, -47, q * 13, -47); g.quadraticCurveTo(q * 12, -39, q * 8.5, -34); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = RED; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 9, -32); g.lineTo(q * 17, -33); g.lineTo(q * 10, -26); g.closePath(); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(0, -29, 11.5, 10, 0, 0, TAU); g.fill(); g.stroke();
  const l = o.look || [0, 0]; for (const q of [-4.3, 4.3]) { g.fillStyle = YELLOW; g.beginPath(); g.ellipse(q, -30.5, 3.6, 4, 0, 0, TAU); g.fill(); g.lineWidth = 1.4; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(q + l[0] * 1.7 * side, -30.5 + l[1] * 1.9, 1.7, 0, TAU); g.fill(); }
  g.lineWidth = 1.7; g.beginPath(); g.arc(0, -26.5, 4.6, .35, Math.PI - .35); g.stroke();
  if (o.book) { g.lineWidth = 2; g.fillStyle = PALE; g.save(); g.translate(9, -13); g.rotate(-.15); g.fillRect(-5, -7, 12, 14); g.strokeRect(-5, -7, 12, 14); g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i < 4 * o.book; i++) { g.moveTo(-2.5, -4 + i * 2.8); g.lineTo(4.5, -4 + i * 2.8); } g.stroke(); g.restore(); }
  g.restore();
}

/* ---------- Everything ---------- */
export function draw(g, s, o) { // o: now, numbers {up,down}, rings, happy, swing (0 shut, 1 open), bar (hide number)
  const { L, door, lid } = s, now = o.now;
  if (L.sky) { g.save(); g.beginPath(); g.rect(-8, -200, W + 16, H + 200); g.restore(); } else room(g, true, o.tUp, now);
  room(g, false, o.tDown, now);
  g.fillStyle = wall(((o.tUp ?? 20) + (o.tDown ?? 20)) / 2); g.fillRect(0, H, W, BEAM);
  if (o.up) number(g, o.up[0], o.up[1], lid.y * .5 - (lid.y > 60 ? 4 : 0), o.tUp); if (o.down) number(g, o.down[0], o.down[1], H + BEAM, o.tDown);
  if (L.lid) { // lid with its rod or weight
    g.fillStyle = '#3a2a22'; g.fillRect(0, 0, W, lid.y); g.fillStyle = '#5a4132'; for (let y = lid.y - 24; y > -20; y -= 22) for (let x = (Math.round((lid.y - y) / 22) % 2) * 20 - 20; x < W; x += 40) g.fillRect(x + 2, Math.max(0, y), 36, Math.min(3, y + 3));
    g.fillStyle = L.lid === 'hand' ? YELLOW : '#a8a08e'; g.strokeStyle = INK; g.lineWidth = 2.5; g.fillRect(0, lid.y - 13, W, 13); g.strokeRect(-3, lid.y - 13, W + 6, 13);
    if (L.lid === 'hand') { const y = lid.y + 13; g.fillStyle = PALE; g.beginPath(); g.roundRect(W / 2 - 34, y - 12, 68, 26, 13); g.fill(); g.stroke(); g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(W / 2 - 16, y + 2); g.lineTo(W / 2 - 9, y - 5); g.lineTo(W / 2 - 2, y + 2); g.moveTo(W / 2 + 2, y); g.lineTo(W / 2 + 9, y + 7); g.lineTo(W / 2 + 16, y); g.stroke(); }
    else { g.fillStyle = INK; g.beginPath(); g.moveTo(W / 2 - 40, lid.y - 13); g.lineTo(W / 2 - 28, lid.y - 45); g.lineTo(W / 2 + 28, lid.y - 45); g.lineTo(W / 2 + 40, lid.y - 13); g.fill(); g.fillStyle = PALE; g.font = '700 22px "Grenze Gotisch", serif'; g.textAlign = 'center'; g.fillText('1 ton', W / 2, lid.y - 21); }
    if (L.goal?.lift) { const y = L.goal.lift; for (const q of [0, W]) { const d = q ? -1 : 1; g.fillStyle = YELLOW; g.lineWidth = 2; g.beginPath(); g.moveTo(q, y - 11); g.lineTo(q + d * 24, y); g.lineTo(q, y + 11); g.closePath(); g.fill(); g.stroke(); } g.setLineDash([7, 6]); g.strokeStyle = YELLOW; g.lineWidth = 2.5; g.beginPath(); g.moveTo(26, y); g.lineTo(W - 26, y); g.stroke(); g.setLineDash([]); }
  }
  /* beam and door */
  const h = s.half, a = door.x - h, b = door.x + h, all = L.ajar === 'all', w = o.swing;
  const plank = (x, y, l) => { if (l <= 0) return; g.fillStyle = '#6b3d22'; g.fillRect(x, y, l, BEAM); g.fillStyle = '#935a33'; g.fillRect(x, y + 3, l, 4); };
  if (all) { const l = W / 2 * (1 - w); plank(0, H, l); plank(W - l, H, l); g.strokeStyle = INK; g.lineWidth = 2.5; if (l > 1) { g.strokeRect(-3, H, l + 3, BEAM); g.strokeRect(W - l, H, l + 3, BEAM); } else { g.setLineDash([4, 8]); g.beginPath(); g.moveTo(0, MID); g.lineTo(W, MID); g.stroke(); g.setLineDash([]); } }
  else {
    plank(0, H, a); plank(b, H, W - b); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(-3, H, a + 3, BEAM); g.strokeRect(b, H, W - b + 3, BEAM);
    if (!L.nodoor) for (const d of [1, -1]) { g.save(); g.translate(d > 0 ? a : b, MID); g.rotate(d * w * 1.45); g.fillStyle = YELLOW; g.lineWidth = 2.2; g.fillRect(d > 0 ? 0 : -h, -4, h, 8); g.strokeRect(d > 0 ? 0 : -h, -4, h, 8); g.restore(); }
    else { plank(a, H, b - a); g.fillStyle = INK; g.beginPath(); g.arc(door.x, MID + 1, 5, 0, TAU); g.fill(); }
  }
  /* where the ringed ones will arrive */
  if (o.rings) for (const { m, at } of o.rings) if (at) { g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = YELLOW; const up = isUp(m), y = up ? H : H + BEAM, d = up ? -1 : 1; g.beginPath(); g.moveTo(at.x, y); g.lineTo(at.x - 8, y + d * 13); g.lineTo(at.x + 8, y + d * 13); g.closePath(); g.fill(); g.stroke(); }
  const ringed = new Set(o.rings?.map(r => r.m));
  if (!o.hideDemon) { const sd = door.x + h + 16 > W - 12 ? -1 : 1; demon(g, all ? W - 22 : door.x + sd * (h + 15), H, { now, side: sd, open: door.open && !all, happy: o.happy, run: Math.abs(door.want - door.x) > 3 ? 1 : 0, look: o.look, book: L.lines ? s.lines / L.lines + .01 : 0 }); }
  for (const m of s.m) molecule(g, m, { ring: ringed.has(m) });
  /* frame of timber */
  g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = 'miter'; const T = L.sky ? H + BEAM / 2 : -6; g.beginPath(); if (L.sky) { g.moveTo(-6, H); g.lineTo(-6, TALL + 6); g.lineTo(W + 6, TALL + 6); g.lineTo(W + 6, H); } else g.rect(-6, T, W + 12, TALL + 12); g.stroke();
  g.strokeStyle = YELLOW; g.lineWidth = 2; g.stroke();
}

/* ---------- The row of speeds under the house ---------- */
export function speeds(g, w, h, s) {
  g.clearRect(0, 0, w, h); const pad = 40, n = Math.floor((w - 2 * pad) / 13), top = 340, up = Array(n).fill(0), down = Array(n).fill(0), y = h / 2, r = 5;
  g.strokeStyle = '#8fc0ae'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(pad, y); g.lineTo(w - pad, y); g.stroke();
  const bin = m => Math.min(n - 1, Math.floor(Math.hypot(m.vx, m.vy) / top * n)), count = {}; let most = 1; for (const m of s.m) { const k = bin(m) + (isUp(m) ? 'u' : 'd'); most = Math.max(most, count[k] = (count[k] || 0) + 1); }
  const gap = most > 1 ? Math.min(11, (y - 14) / (most - 1)) : 0;
  for (const m of s.m) { const v = Math.hypot(m.vx, m.vy), i = bin(m), u = isUp(m), k = u ? up[i]++ : down[i]++; g.fillStyle = speedColour(v); g.beginPath(); g.arc(pad + i * 13 + 6.5, u ? y - 7 - k * gap : y + 7 + k * gap, r, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.3; g.stroke(); }
}
