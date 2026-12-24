import { W, H, FAST, LIMIT, band, need } from './engine.js';
export const C = { ink: '#2a0a2e', plum: '#521a55', pink: '#d6116b', yellow: '#ffc21a', amber: '#ffae0d', orange: '#f4741f', cream: '#fff3d6', blue: '#1b45d1', ice: '#9fdcff', grey: '#8d8495' };
const T = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };
const ring = (g, x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, T); g.stroke(); };
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export function blades(g, x, y, r, c, turn = 0) { g.fillStyle = c; for (let i = 0; i < 3; i++) { const a = turn + i * T / 3 - Math.PI / 2; g.beginPath(); g.arc(x, y, r, a - T / 12, a + T / 12); g.arc(x, y, r * .32, a + T / 12, a - T / 12, true); g.fill(); } disc(g, x, y, r * .19, c); }

/* ---------- The painted wood, drawn once per level ---------- */
export function field(g, t) {
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 16); g.clip(); g.fillStyle = C.yellow; g.fillRect(0, 0, W, H);
  // rainbow stripes that sweep up from the plunger and around
  [[C.orange, 300], [C.pink, 274], [C.cream, 248], [C.yellow, 222]].forEach(([c, r]) => { g.fillStyle = c; g.globalAlpha = c === C.yellow ? 1 : .42; g.beginPath(); g.moveTo(180 - r * .62, H); g.lineTo(180 - r * .62, 215); g.arc(180, 215, r * .62, Math.PI, 0); g.lineTo(180 + r * .62, H); g.fill(); if (c !== C.yellow) { g.globalAlpha = 1; g.fillStyle = C.yellow; g.beginPath(); const q = r - 20; g.moveTo(180 - q * .62, H); g.lineTo(180 - q * .62, 215); g.arc(180, 215, q * .62, Math.PI, 0); g.lineTo(180 + q * .62, H); g.fill(); } });
  g.globalAlpha = 1; blades(g, 180, 215, 122, C.amber); g.globalAlpha = .5; ring(g, 180, 215, 131, 3, C.orange); g.globalAlpha = 1;
  g.fillStyle = C.amber; for (const [x, y, r] of [[36, 36, 20], [324, 36, 20], [34, 400, 20], [326, 400, 20]]) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * T / 16, q = i % 2 ? r * .3 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
  g.restore();
}
/* Walls: a rubber rail bounces, an open side is a dark gutter with arrows. */
export function walls(g, t, now, ask) {
  const side = { t: [0, 0, W, 0], b: [0, H, W, H], l: [0, 0, 0, H], r: [W, 0, W, H] };
  for (const k in side) {
    const [x, y, u, v] = side[k], out = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[k]; g.lineCap = 'round';
    if (t.rails[k]) { for (const [c, w, o] of [[C.ink, 11, 0], [C.cream, 7, 0], [C.pink, 2.5, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + (k === 't' || k === 'b' ? 8 : 0), y + (k === 'l' || k === 'r' ? 8 : 0)); g.lineTo(u - (k === 't' || k === 'b' ? 8 : 0), v - (k === 'l' || k === 'r' ? 8 : 0)); g.stroke(); } }
    else {
      g.strokeStyle = C.ink; g.lineWidth = 9; g.setLineDash([]); g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); g.fillStyle = ask && Math.sin(now * 5) > -.2 ? C.yellow : C.orange;
      const n = 7; for (let i = 1; i < n; i++) { const px = x + (u - x) * i / n, py = y + (v - y) * i / n; g.beginPath(); g.moveTo(px + out[0] * 4, py + out[1] * 4); g.lineTo(px - out[0] * 3 + out[1] * 5, py - out[1] * 3 + out[0] * 5); g.lineTo(px - out[0] * 3 - out[1] * 5, py - out[1] * 3 - out[0] * 5); g.fill(); }
    }
  }
}
export function piece(g, p, now = 0) {
  const { x, y, r, k } = p, f = p.flash || 0;
  if (k === 'u' || k === 'g') {
    if (p.dead) { const a = (x * 7 + y * 3) % T, d = 5; for (const s of [0, Math.PI]) { g.fillStyle = C.plum; g.globalAlpha = .85; g.beginPath(); g.arc(x + Math.cos(a + s) * d, y + Math.sin(a + s) * d, r * .55, 0, T); g.fill(); g.globalAlpha = 1; disc(g, x + Math.cos(a + s) * d, y + Math.sin(a + s) * d, r * .2, C.orange); } return; }
    disc(g, x + 2, y + 3.5, r + .5, 'rgba(42,10,46,.35)'); disc(g, x, y, r, C.ink); disc(g, x, y, r - 1.6, k === 'g' ? '#d8d2dc' : C.cream);
    const cap = p.off ? C.plum : k === 'g' ? C.grey : C.pink; disc(g, x, y, r - 4, cap); if (k === 'u' && !p.off) blades(g, x, y, r - 5.6, C.yellow, (x + y) * .01); if (k === 'g') { disc(g, x, y, r - 9, '#d8d2dc'); if (p.turn) { g.strokeStyle = C.pink; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 5, -T / 4, -T / 4 + T * (1 - p.turn / 3)); g.stroke(); } }
    if (Number.isFinite(p.charge) && !p.off && k === 'u' && p.full) { g.strokeStyle = C.orange; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, r + 1, -T / 4, -T / 4 + T * clamp(p.charge / p.full, 0, 1)); g.stroke(); }
    if (f > 0) { g.globalAlpha = f; disc(g, x, y, r - 1.6, '#fff'); ring(g, x, y, r + (1 - f) * 20, 4 * f, '#fff'); g.globalAlpha = 1; }
    if (p.save) { g.setLineDash([5, 4]); ring(g, x, y, r + 5, 2.4, C.blue); g.setLineDash([]); }
    for (let i = 0, n = Math.min(p.frag || 0, 21); i < n; i++) { const a = i * 2.4 + x, q = 3 + 2.1 * Math.sqrt(i); disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 1.7, i % 2 ? '#fff' : C.yellow); }
  } else if (k === 'h' || k === 'w') {
    if (p.off) { g.globalAlpha = .55; for (let i = 0; i < 3; i++) disc(g, x + (i - 1) * 4, y - ((now * 9 + i * 4) % 12), 2.6, '#fff'); g.globalAlpha = 1; return; }
    disc(g, x + 1.5, y + 2.5, r, 'rgba(42,10,46,.35)'); if (k === 'w') { disc(g, x, y, r, '#0c7f86'); disc(g, x, y, r - 2, f > .3 ? '#fff' : '#58d3cf'); disc(g, x, y, 2, C.ink); } else { disc(g, x, y, r, C.blue); disc(g, x, y, r - 2.6, f > .3 ? '#fff' : C.ice); }
  } else if (k === 'l') {
    g.fillStyle = 'rgba(42,10,46,.35)'; hex(g, x + 2, y + 3, r); g.fillStyle = '#4b4453'; hex(g, x, y, r); g.fillStyle = '#a79fae'; hex(g, x, y, r - 2.5); g.fillStyle = '#cbc5d0'; hex(g, x, y, r - 6);
  } else if (k === 'b') { disc(g, x + 1.5, y + 2.5, r, 'rgba(42,10,46,.35)'); disc(g, x, y, r, C.ink); ring(g, x, y, r - 3, 1.6, f > .1 ? C.yellow : '#8a5d8c'); }
}
function hex(g, x, y, r) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * T / 6) * r, y + Math.sin(i * T / 6) * r); g.fill(); }
export function ball(g, b) {
  const v = Math.hypot(b.vx, b.vy);
  if (b.ray) { g.strokeStyle = C.orange; g.globalAlpha = clamp(1 - b.age / 26, 0, 1); g.lineWidth = 2.5; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .03, b.y - b.vy * .03); g.stroke(); g.globalAlpha = 1; return; }
  if (v > LIMIT) { const q = .075 * v / FAST, tx = b.x - b.vx * q, ty = b.y - b.vy * q; g.lineCap = 'round'; g.strokeStyle = C.pink; g.lineWidth = 5; g.beginPath(); g.moveTo(tx, ty); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo((tx + b.x) / 2, (ty + b.y) / 2); g.lineTo(b.x, b.y); g.stroke(); disc(g, b.x, b.y, 3.6, '#fff'); }
  else { disc(g, b.x, b.y, 4.9, '#fff'); disc(g, b.x, b.y, 3.9, C.blue); disc(g, b.x - 1.2, b.y - 1.3, 1.2, '#fff'); }
}
export function rod(g, q, state, picked) {
  const y = q.y; g.fillStyle = 'rgba(42,10,46,.3)'; g.fillRect(q.x - q.w + 3, 0, q.w * 2, y + 4); box(g, q.x - q.w, -8, q.w * 2, y + 12, 5, C.ink); g.save(); g.beginPath(); g.rect(q.x - q.w + 3, 0, q.w * 2 - 6, y); g.clip();
  g.strokeStyle = q.flash > 0 ? '#c07ac0' : '#7d4a80'; g.lineWidth = 3; for (let s = y % 22 - 22; s < y; s += 22) { g.beginPath(); g.moveTo(q.x - q.w, s + 6 + q.w * .8); g.lineTo(q.x + q.w, s + 6 - q.w * .8); g.stroke(); } g.restore();
  const c = { ok: C.yellow, cold: C.ice, hot: '#ff4a2e' }[state] || C.yellow; disc(g, q.x + 2, y + 3, 17, 'rgba(42,10,46,.35)'); disc(g, q.x, y, 17, picked ? '#fff' : C.ink); disc(g, q.x, y, 14, c); g.fillStyle = C.ink; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(q.x, y + s * 9.5); g.lineTo(q.x - 5.5, y + s * 3); g.lineTo(q.x + 5.5, y + s * 3); g.fill(); }
}
export function cloud(g, q, now) { const k = clamp(q.age * 2, 0, 1), w = Math.sin(now * 2 + q.x) * 1.2; g.fillStyle = C.ink; g.globalAlpha = .82; for (const [dx, dy, r] of [[-5, 2, 6], [5, 2, 6], [0, -4 + w, 7]]) { g.beginPath(); g.arc(q.x + dx, q.y + dy, r * k, 0, T); g.fill(); } g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(q.x - 4, q.y - 2, 2.6, 2.6); g.fillRect(q.x + 1.6, q.y - 2, 2.6, 2.6); }
export function launcher(g, a, long, now) {
  const x = W / 2, y = H - 12; if (a !== null) { g.save(); g.setLineDash([2, 9]); g.lineDashOffset = -now * 22; g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); g.stroke(); g.restore(); }
  disc(g, x, y, 12, C.ink); g.save(); g.translate(x, y); g.rotate((a ?? -Math.PI / 2) + Math.PI / 2); g.fillStyle = C.cream; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 4); g.lineTo(-6, 4); g.fill(); g.restore();
}

/* ---------- The lights: the table is dim until the balls light it ---------- */
const dim = document.createElement('canvas'); dim.width = 90; dim.height = 110; let glow;
export function lights(g, list, dark) {
  if (dark < .02) return; const d = dim.getContext('2d'); if (!glow) { glow = document.createElement('canvas'); glow.width = glow.height = 64; const q = glow.getContext('2d'), a = q.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#000'); a.addColorStop(.35, 'rgba(0,0,0,.7)'); a.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); }
  d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, 90, 110); d.fillStyle = `rgba(52,8,84,${dark})`; d.fillRect(0, 0, 90, 110); d.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, a] of list) { d.globalAlpha = clamp(a, 0, 1); d.drawImage(glow, (x - r) / 4, (y - r) / 4, r / 2, r / 2); }
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 16); g.clip(); g.imageSmoothingEnabled = true; g.drawImage(dim, 0, 0, W, H); g.restore();
}

/* ---------- The backglass: score reels, and a strip that shows what is wanted next ---------- */
const FACE = 'Righteous, sans-serif';
export function reels(g, x, y, h, text) { const w = h * .66; [...text].forEach((c, i) => { box(g, x + i * (w + 2), y, w, h, 3, C.cream); g.fillStyle = 'rgba(42,10,46,.16)'; g.fillRect(x + i * (w + 2), y, w, h * .14); g.fillRect(x + i * (w + 2), y + h * .86, w, h * .14); g.fillStyle = C.ink; g.font = `${h * .78}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x + i * (w + 2) + w / 2, y + h * .54); }); return text.length * (w + 2); }
export function words(g, s, x, y, size, c = C.cream, align = 'left', face = 'Gabarito, sans-serif') { g.font = `600 ${size}px ${face}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y); }
/* log: [[t, value], ...] so far. top: the value at the upper edge. lo/hi: functions of time, the band. ahead: seconds shown to the right of now. */
export function strip(g, x, y, w, h, o) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 5); g.clip(); g.fillStyle = '#3a1140'; g.fillRect(x, y, w, h);
  const span = o.back + o.ahead, X = t => x + (t - o.t + o.back) / span * w, Y = v => y + h - 3 - clamp(v / o.top, 0, 1.05) * (h - 8), n = Math.ceil(w / 4);
  const ts = Array.from({ length: n + 1 }, (_, i) => o.t - o.back + span * i / n).filter(t => t >= 0);
  if (o.lo) { g.fillStyle = '#2f6bff'; g.beginPath(); for (const t of ts) g.lineTo(X(t), Y(o.hi(t))); for (const t of [...ts].reverse()) g.lineTo(X(t), Y(o.lo(t))); g.fill(); }
  if (o.top && o.max) { g.fillStyle = '#ff4a2e'; g.fillRect(x, y, w, Math.max(4, Y(o.max) - y)); }
  g.strokeStyle = C.yellow; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); for (const [t, v] of o.log) if (t > o.t - o.back - 1) g.lineTo(X(t), Y(v)); g.stroke(); const nx = X(o.t); if (o.v !== null) { disc(g, nx, Y(o.v), 5, C.ink); disc(g, nx, Y(o.v), 4, '#fff'); }
  for (const [t, s] of o.names || []) { const px = X(t); if (px > nx + 8 && px < x + w) { g.font = '600 13px Gabarito, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(s, Math.min(px, x + w - g.measureText(s).width - 4), y + h - 5); } }
  g.restore();
}
