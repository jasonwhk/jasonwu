/* Pim, the guests and the furniture. The stage is 360 wide and 420 high, with x = 0 in the middle. */
export const INK = '#3b0f26', GOLD = '#ffc93c', BLUE = '#8fe0ff';
const TAU = Math.PI * 2;
const fill = (c, col, d) => { c.fillStyle = col; c.fill(typeof d === 'string' ? new Path2D(d) : d); };
const line = (c, col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const oval = (c, col, x, y, rx, ry = rx, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), a, 0, TAU); c.fill(); };
const box = (c, col, x, y, w, h, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const at = (c, x, y, a, s, f) => { c.save(); c.translate(x, y); if (a) c.rotate(a); if (s !== 1) c.scale(s, s); f(); c.restore(); };
const grad = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };

/* ---------- Rooms, drawn once per size ---------- */
const WALLS = {
  dining: { wall: '#cf3352', pat: '#b92544', low: '#7d1535', rail: '#ffd9a0', floor: '#4e0f2a', plank: '#3f0a21' },
  hall: { wall: '#e98f2e', pat: '#dc7d1f', low: '#8c3a18', rail: '#ffe7b0', floor: '#5a2212', plank: '#4a1a0d' },
  bar: { wall: '#12798a', pat: '#0d6a7a', low: '#0a4a58', rail: '#ffcf7a', floor: '#0b2f3a', plank: '#08262f' },
  laundry: { wall: '#93d3b8', pat: '#7fc4a8', low: '#3f8a78', rail: '#f6fff2', floor: '#2c5b56', plank: '#244c48' },
};
function motif(c, kind, x, y, col) {
  if (kind === 'dining') at(c, x, y, 0, 1, () => { fill(c, col, 'M0-24C10-14 12-6 0 4C-12-6-10-14 0-24ZM-3 6C-18 2-20-10-14-16C-14-6-8 0-3 6ZM3 6C18 2 20-10 14-16C14-6 8 0 3 6ZM0 8C6 12 6 18 0 24C-6 18-6 12 0 8Z'); });
  else if (kind === 'hall') { box(c, col, x - 11, y - 30, 22, 60); oval(c, '#f6ab4e', x + 26, y, 4, 7); }
  else if (kind === 'bar') { c.strokeStyle = col; c.lineWidth = 3; for (const r of [24, 15, 6]) { c.beginPath(); c.arc(x, y + 14, r, Math.PI, TAU); c.stroke(); } }
  else { c.strokeStyle = col; c.lineWidth = 2.5; c.strokeRect(x - 26, y - 15, 26, 30); c.strokeRect(x, y - 15, 26, 30); }
}
export function room(c, name, v) {
  const [x0, y0, x1, y1] = v, W = WALLS[name], w = x1 - x0;
  if (name === 'garden' || name === 'storm') return outside(c, name, v);
  box(c, W.wall, x0, y0, w, y1 - y0);
  const dx = 52, dy = name === 'bar' ? 24 : name === 'hall' ? 60 : name === 'laundry' ? 30 : 56;
  for (let j = Math.floor(y0 / dy); j * dy < 330; j++) for (let i = Math.floor(x0 / dx); i * dx < x1 + dx; i++) motif(c, name, i * dx + (j % 2 && name !== 'hall' ? dx / 2 : 0), j * dy, W.pat);
  // Extra furniture for wide screens
  for (const s of [-1, 1]) { const x = s * 262; if (Math.abs(x) + 60 < Math.max(-x0, x1)) { box(c, W.rail, x - 50, 60, 100, 170, 50); box(c, '#1d2b52', x - 41, 69, 82, 152, 41); oval(c, '#fff3c4', x + 12 * s, 112, 15); oval(c, '#1d2b52', x + 12 * s + 7, 107, 13); for (const [a, b] of [[-20, 150], [15, 175], [-8, 195], [-22, 105]]) oval(c, '#fff', x + a, b, 1.6); box(c, W.rail, x - 2.5, 66, 5, 158); box(c, W.rail, x - 42, 146, 84, 5); box(c, W.rail, x - 58, 226, 116, 9, 4); } }
  const g = c.createRadialGradient(20, 150, 30, 20, 150, 330); g.addColorStop(0, '#fff2b83a'); g.addColorStop(1, '#fff2b800'); c.fillStyle = g; c.fillRect(x0, y0, w, y1 - y0);
  // Panelling, floor, ceiling
  box(c, W.low, x0, 292, w, 78); box(c, W.rail, x0, 286, w, 7); box(c, '#0002', x0, 293, w, 5);
  for (let i = Math.floor(x0 / 72); i * 72 < x1; i++) { box(c, '#0002', i * 72 + 8, 306, 56, 46, 3); box(c, W.low, i * 72 + 10, 309, 54, 43, 3); }
  box(c, W.floor, x0, 366, w, y1 - 366); for (let i = 0, y = 378; y < y1; i++, y += 16 + i * 5) box(c, W.plank, x0, y, w, 3); box(c, W.rail, x0, 361, w, 6);
  box(c, W.rail, x0, y0, w, 14 - y0); box(c, '#0000001f', x0, 14, w, 5); box(c, '#fff5', x0, 6, w, 3);
}
function outside(c, name, [x0, y0, x1, y1]) {
  const w = x1 - x0, storm = name === 'storm';
  c.fillStyle = storm ? grad(c, 0, y0, 0, 400, '#1b2540', '#3f5674', '#7c8f9c') : grad(c, 0, y0, 0, 380, '#10264d', '#1f5a80', '#58a3a0'); c.fillRect(x0, y0, w, y1 - y0);
  if (storm) { for (const [x, y, r] of [[-150, 30, 50], [-90, 12, 60], [-10, 0, 56], [80, 10, 64], [160, 30, 52], [-240, 20, 70], [250, 14, 74], [350, 30, 60], [-340, 34, 60]]) oval(c, '#141c33', x, y0 + y, r * 1.3, r * .7); }
  else {
    oval(c, '#fff3c422', -110, 74, 52); oval(c, '#fff3c4', -110, 74, 34); oval(c, '#eadca0', -120, 66, 7); oval(c, '#eadca0', -100, 86, 5); oval(c, '#eadca0', -98, 64, 3.5);
    for (let i = 0; i < 46; i++) oval(c, '#fff', x0 + (i * 137.5 % w), y0 + (i * 71 % 240), i % 5 ? 1 : 1.8);
  }
  fill(c, storm ? '#2b3a4b' : '#1c5560', `M${x0} 330Q${x0 / 2} 270 0 325Q${x1 / 2} 285 ${x1} 320V${y1}H${x0}Z`);
  if (!storm) {
    // The hotel's garden side
    box(c, '#a02345', 104, 40, Math.max(90, x1 - 104), 345); fill(c, '#4e0f2a', `M92 44L112 ${y0 - 10}H${x1}V44Z`); box(c, '#ffd9a0', 96, 40, x1 - 96, 7);
    for (let y = 60; y < 380; y += 14) for (let x = 108 + (y % 28 ? 0 : 12); x < x1; x += 26) box(c, '#8d1c3b', x, y, 14, 4, 1);
    box(c, '#ffd9a0', 115, 66, 58, 74, 5); box(c, '#ffd9a0', 110, 137, 68, 8, 3); box(c, '#1d1230', 121, 72, 46, 62, 2);
    for (let x = 230; x < x1; x += 95) { box(c, '#ffd9a0', x, 66, 58, 74, 5); box(c, x % 2 ? '#ffc93c' : '#1d1230', x + 6, 72, 46, 62, 2); }
  }
  for (let i = Math.floor(x0 / 46); i * 46 < x1 + 40; i++) oval(c, storm ? '#1d2c33' : '#0f4a45', i * 46, 362 + (i % 2) * 6, 34, 30);
  fill(c, storm ? '#24352f' : '#1d6b4c', `M${x0} 372Q0 356 ${x1} 372V${y1}H${x0}Z`); fill(c, storm ? '#1b2925' : '#175a40', `M${x0} 398Q0 384 ${x1} 402V${y1}H${x0}Z`);
}

/* ---------- Pim ---------- */
export function pim(c, x, y, s, o = {}) {
  const t = o.t || 0, puff = o.blow || 0, sing = o.sing, b = Math.sin(t * 2) * 3;
  at(c, x, y + (o.still ? 0 : b), o.a || 0, s, () => {
    if (o.squash) c.scale(1 + o.squash * .16, 1 - o.squash * .24);
    if (!o.still) oval(c, '#0002', 0, 58 - b, 24, 4);
    const w = i => Math.sin(t * 4 + i * 1.7) * 3, body = new Path2D(`M-29 4C-30-26-18-42 1-42C21-42 31-26 30 4C30 18 33 28 ${35 + w(0)} 40C27 ${45 + w(1)} 23 34 17 34C11 34 11 ${46 + w(2)} 3 ${46 + w(2)}C-5 ${46 + w(2)}-4 35-11 35C-18 35-20 ${46 + w(3)}-28 ${44 + w(3)}C-36 ${42 + w(3)}-29 20-29 4Z`);
    c.fillStyle = '#fffaf0'; c.fill(body); c.save(); c.clip(body); oval(c, '#cfdcf2', -34, 14, 24, 60, .15); c.restore();
    const look = o.look || 0, ey = -13;
    if (o.glad) line(c, INK, 3.4, 'M-6-11Q-1-18 4-11M14-11Q19-18 24-11');
    else if (sing || puff > .1) line(c, INK, 3.4, 'M-6-13Q-1-9 4-13M14-13Q19-9 24-13');
    else { oval(c, INK, look * 3, ey, 4.4, 6.6); oval(c, INK, 18 + look * 3, ey, 4.4, 6.6); oval(c, '#fff', 1.4 + look * 3, ey - 2.6, 1.6); oval(c, '#fff', 19.4 + look * 3, ey - 2.6, 1.6); }
    const ch = 6 + puff * 5; oval(c, '#ff9fb2', -8, 0, ch, ch * .7); oval(c, '#ff9fb2', 26, 0, ch * .9, ch * .7);
    if (sing) oval(c, INK, 10, 4, 6 + Math.sin(t * 20), 8); else if (puff > .1) oval(c, INK, 13, 3, 3.6, 4); else if (o.glad) { fill(c, INK, 'M1-2H19Q17 11 10 11Q3 11 1-2Z'); oval(c, '#ff7088', 10, 7, 4.5, 3); } else if (o.sad) line(c, INK, 3, 'M5 5Q10 0 15 5'); else line(c, INK, 3, 'M5 0Q10 5 15 0');
    const u = o.glad ? -22 : puff * -6; line(c, '#fffaf0', 10, `M27 12Q38 14 ${42} ${8 + u}`); if (o.glad) line(c, '#fffaf0', 10, 'M-26 12Q-38 8-40-12');
    if (o.scarf) { line(c, '#1b8f86', 9, 'M-26 16Q0 27 29 15'); line(c, '#1b8f86', 8, 'M20 19L24 34'); }
  });
}
export function breath(c, x, y, p, tx) { // the puff itself crossing the room
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.globalAlpha = Math.max(0, 1 - p) * .9;
  [-26, -8, 12, 30].forEach((o, i) => { const a = x + (tx - x) * Math.max(0, p * 1.3 - .35 - i * .04), b = x + (tx - x) * Math.min(1, p * 1.5); if (b <= a) return; c.lineWidth = 5 - i * .6; c.beginPath(); c.moveTo(a, y + o * (.3 + p) - p * 60); c.quadraticCurveTo((a + b) / 2, y + o * (.3 + p) - 14 - p * 60, b, y + o * (.5 + p) - p * 70); c.stroke(); });
  c.restore();
}

/* ---------- Guests ---------- */
const GUESTS = [{ skin: '#f6c39b', hair: '#6b3a1e', cap: '#2f6fb5', stash: 1 }, { skin: '#8a5434', hair: '#24140f', cap: '#ffc93c', curls: 1 }, { skin: '#ffd9bd', hair: '#d8d3cc', cap: '#1b8f86', spec: 1 }, { skin: '#d99c68', hair: '#c2451f', cap: '#7a3a8c', bun: 1 }];
export function guest(c, x, y, n, o = {}) {
  const g = GUESTS[n % 4], t = o.t, up = o.up || 0;
  if (!up) return at(c, x, y, -.28, 1, () => { // asleep on their side
    const br = Math.sin(t * 1.6);
    if (g.bun) oval(c, g.hair, 16, -18, 9); oval(c, g.hair, 3, -5, 21, 20); oval(c, g.skin, -1, 0, 19, 18); oval(c, g.skin, -19, 3, 5, 4);
    fill(c, g.cap, 'M-15-13C-8-34 14-32 21-8C28-6 40-2 42 12C34 6 26 6 18 3C10-12-4-16-15-13Z'); oval(c, '#fff', 42, 13, 5.5); line(c, '#fff', 6, 'M-15-12C-5-17 11-13 18 3');
    const peek = o.wake > .55; line(c, INK, 2.4, 'M-14-3Q-10 0-6-3'); if (peek) { oval(c, '#fff', 4, -2, 5); oval(c, INK, 3, -2, 2.4); } else line(c, INK, 2.4, 'M1-3Q5 0 9-3');
    if (g.spec) { c.strokeStyle = INK; c.lineWidth = 1.8; for (const a of [-10, 5]) { c.beginPath(); c.arc(a, -3, 7, 0, TAU); c.stroke(); } }
    if (g.stash) fill(c, g.hair, 'M-5 7C-12 5-16 9-18 13C-10 14-7 12-4 10C0 13 5 14 10 11C7 7 0 5-5 7Z'); else oval(c, '#7c2b2b', -8, 11, 2.6 + br * .8, 2 + br * .8);
    c.fillStyle = '#fff'; c.font = '900 17px Londrina, sans-serif'; for (let i = 0; i < 3; i++) { const p = (t * .35 + i / 3) % 1; c.globalAlpha = Math.sin(p * Math.PI); c.fillText('z', -18 + p * 16, -24 - p * 42); } c.globalAlpha = 1;
  });
  const j = Math.abs(Math.sin(up * 7)) * 22 * Math.exp(-up * .8), sh = Math.sin(up * 50) * 1.6 * Math.exp(-up); // wide awake
  at(c, x + sh, y - 24 - j, 0, 1, () => {
    line(c, '#fff6e4', 13, 'M-14 32Q-34 22-30-6M14 32Q34 22 32-6'); oval(c, g.skin, -30, -10, 8); oval(c, g.skin, 32, -10, 8); box(c, '#fff6e4', -20, 20, 40, 60, 14); line(c, g.cap, 3, 'M-8 30V70M8 30V70');
    at(c, 6 + up * 4, -50 - Math.min(1, up * 3) * 26, .3 + up * .4, 1, () => { fill(c, g.cap, 'M-17 6C-13-18 10-26 26-14C20-10 18-2 17 6Z'); oval(c, '#fff', 27, -13, 5.5); line(c, '#fff', 6, 'M-16 6H16'); });
    fill(c, g.hair, 'M-20 0L-28-22L-15-18L-14-38L-3-24L6-42L11-23L25-33L20-15L29-12L20 2Z'); oval(c, g.skin, 0, 0, 20, 22);
    for (const a of [-8, 8]) { oval(c, '#fff', a, -5, 7.4, 8.6); oval(c, INK, a - 1, -4, 2.6); if (g.spec) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(a, -5, 9, 0, TAU); c.stroke(); } }
    oval(c, '#7c1f2b', 0, 13, 6.5, 7); if (g.stash) fill(c, g.hair, 'M0 4C-9 1-14 6-18 2C-16 11-6 11 0 8C6 11 16 11 18 2C14 6 9 1 0 4Z');
  });
}
export function bed(c, x, y, o) {
  box(c, '#0003', x - 86, y + 74, 180, 10, 5);
  box(c, '#5b2a1c', x + 66, y - 26, 16, 104, 8); oval(c, '#ffc93c', x + 74, y - 28, 8); box(c, '#5b2a1c', x - 86, y + 10, 13, 68, 6); oval(c, '#ffc93c', x - 80, y + 8, 7);
  box(c, '#fff6e4', x - 74, y + 20, 142, 26, 8); fill(c, '#fff', `M${x + 14} ${y + 24}Q${x + 8} ${y - 2} ${x + 38} ${y}Q${x + 72} ${y - 4} ${x + 66} ${y + 24}Z`);
  if (!o.up) guest(c, x + 36, y - 4, o.n, o); else guest(c, x + 26, y - 6, o.n, o);
  const br = o.up ? 0 : Math.sin(o.t * 1.6) * 2;
  fill(c, '#1b8f86', `M${x - 76} ${y + 60}V${y + 18}C${x - 60} ${y - 4 - br} ${x - 14} ${y - 10 - br} ${x + 20} ${y + 16}L${x + 24} ${y + 60}Z`); fill(c, '#156f68', `M${x - 76} ${y + 60}V${y + 40}Q${x - 20} ${y + 30} ${x + 23} ${y + 42}V${y + 60}Z`);
  line(c, '#ffd9a0', 7, `M${x + 19} ${y + 14}Q${x + 25} ${y + 36} ${x + 23} ${y + 58}`); box(c, '#5b2a1c', x - 80, y + 56, 152, 13, 4);
}

/* ---------- Things that swing ---------- */
export function rod(c, px, py, L, a, col = '#ffe7b0', w = 3) { c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = w + 2.5; const x = px + Math.sin(a) * L, y = py + Math.cos(a) * L; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); return [x, y]; }
export const RADIUS = { lamp: 25, chandelier: 42, clock: 24, bell: 22, weight: 23 };
export function bob(c, kind, x, y, a, o = {}) {
  at(c, x, y, -a, 1, () => {
    if (kind === 'lamp' || kind === 'chandelier') { const g = c.createRadialGradient(0, 14, 4, 0, 14, 74); g.addColorStop(0, '#fff3b0aa'); g.addColorStop(1, '#fff3b000'); c.fillStyle = g; c.fillRect(-76, -62, 152, 152); }
    if (kind === 'lamp') { const k = o.tint ? ['#1b8f86', '#136b65', '#3fb8ab'] : ['#ffc93c', '#e79a1c', '#ffe48a']; oval(c, '#fffbe0', 0, 11, 10, 11); fill(c, k[0], 'M-25 12C-24-8-10-18 0-18C10-18 24-8 25 12Z'); fill(c, k[1], 'M-25 12C-24-8-12-17-3-18C-12-8-14 2-14 12Z'); line(c, k[2], 4, 'M-24 12H24'); box(c, INK, -5, -23, 10, 8, 3); }
    if (kind === 'chandelier') {
      line(c, '#ffc93c', 5, 'M0-30V6M-36-6Q-34 14 0 12Q34 14 36-6M-18-10Q-18 6 0 8Q18 6 18-10'); oval(c, '#e79a1c', 0, -8, 8, 11); oval(c, '#ffe48a', 2, -11, 3, 5);
      for (const q of [-36, -18, 18, 36]) { const h = Math.abs(q) > 20 ? -6 : -10; box(c, '#fff6e4', q - 4, h - 16, 8, 16, 2); fill(c, '#ff9b2e', `M${q} ${h - 32}Q${q + 7} ${h - 19} ${q} ${h - 16}Q${q - 7} ${h - 19} ${q} ${h - 32}Z`); oval(c, '#fff3b0', q, h - 19, 2, 3.5); }
      for (const q of [-27, -14, 0, 14, 27]) fill(c, '#d9f4ff', `M${q} ${13 - Math.abs(q) * .1}l5 8l-5 8l-5-8Z`);
    }
    if (kind === 'clock') { oval(c, INK, 0, 0, 26); oval(c, '#ffc93c', 0, 0, 23); oval(c, '#e79a1c', -3, 2, 16); oval(c, '#ffe48a', 5, -7, 6, 5, .6); }
    if (kind === 'bell') { const k = o.done ? ['#ffc93c', '#e79a1c', '#ffe48a'] : ['#dfe7ee', '#a9b8c6', '#fff']; oval(c, INK, 0, 23, 6); fill(c, INK, 'M-26 20C-18 14-20-20 0-22C20-20 18 14 26 20Z'); fill(c, k[0], 'M-22 17C-15 10-17-17 0-19C17-17 15 10 22 17Z'); fill(c, k[1], 'M-22 17C-15 10-17-17-2-19C-9-10-8 8-11 17Z'); line(c, k[2], 3, 'M8-10Q10-2 11 7'); }
    if (kind === 'weight') { const s = .72 + (o.m || 5) * .055; c.scale(s, s); oval(c, INK, 0, 0, 29); oval(c, '#56616e', 0, 0, 26); oval(c, '#7c8997', 7, -9, 10, 8, .5); c.fillStyle = '#fff'; c.font = '900 25px Londrina, sans-serif'; c.textAlign = 'center'; c.fillText(o.m, 0, 10); }
  });
}
export function gong(c, x, y, ring, floor) {
  if (floor) { // on a post in the garden, on a cord indoors
    line(c, INK, 8, `M${x + 12} ${y - 36}V${floor}`); line(c, '#ffd9a0', 4, `M${x + 12} ${y - 36}V${floor}`); line(c, INK, 7, `M${x - 1} ${y - 36}H${x + 14}`); line(c, '#ffd9a0', 3.4, `M${x - 1} ${y - 36}H${x + 14}`); line(c, INK, 2, `M${x} ${y - 35}V${y - 24}`);
  } else { line(c, INK, 3, `M${x} 14V${y - 28}`); box(c, INK, x - 7, 10, 14, 9, 4); }
  at(c, x, y - 34, Math.sin((ring || 0) * 26) * .3 * Math.exp(-(ring || 9) * 2), 1, () => { oval(c, INK, 0, 34, 12, 29); oval(c, '#ffc93c', -1, 34, 9.5, 26); oval(c, '#e79a1c', 0, 34, 5, 13); oval(c, '#ffe48a', -4, 24, 2.4, 7); });
  if (ring && ring < 1.2) { c.strokeStyle = '#fff'; c.lineWidth = 3; for (const k of [0, .25]) { const p = ring - k; if (p <= 0) continue; c.globalAlpha = Math.max(0, 1 - p); c.beginPath(); c.ellipse(x, y, 16 + p * 60, 32 + p * 60, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
}
export function cat(c, x, y, t, awake) {
  box(c, INK, x - 19, y + 13, 50, 8, 2); box(c, '#ffd9a0', x - 17, y + 14, 46, 4, 1); line(c, INK, 4, `M${x + 22} ${y + 20}V${y + 32}`);
  if (awake) { fill(c, '#26202b', `M${x - 10} ${y + 13}C${x - 14} ${y - 26} ${x + 22} ${y - 30} ${x + 22} ${y + 13}Z`); line(c, '#26202b', 7, `M${x + 20} ${y + 8}Q${x + 36} ${y - 6} ${x + 28} ${y - 28}`); fill(c, '#26202b', `M${x - 14} ${y - 26}L${x - 12} ${y - 40}L${x - 3} ${y - 32}L${x + 6} ${y - 40}L${x + 8} ${y - 24}Q${x + 6} ${y - 8} ${x - 3} ${y - 8}Q${x - 14} ${y - 10} ${x - 14} ${y - 26}Z`); oval(c, '#d8ff5e', x - 8, y - 22, 4); oval(c, '#d8ff5e', x + 2, y - 22, 4); oval(c, INK, x - 8, y - 22, 1.4, 3.4); oval(c, INK, x + 2, y - 22, 1.4, 3.4); return; }
  const b = Math.sin(t * 2); oval(c, '#26202b', x + 7, y + 4 - b * .5, 21, 11 + b * .6); oval(c, '#26202b', x - 7, y + 5, 10, 8.5); fill(c, '#26202b', `M${x - 15} ${y + 1}L${x - 15} ${y - 9}L${x - 7} ${y - 3}L${x} ${y - 9}L${x} ${y + 2}Z`); line(c, '#8fe0ff', 1.8, `M${x - 13} ${y + 5}q2 2 4 0M${x - 6} ${y + 5}q2 2 4 0`); line(c, '#3d3546', 5, `M${x + 24} ${y + 6}Q${x + 14} ${y + 16} ${x} ${y + 11}`);
}
export function clockCase(c, x) { // drawn behind the pendulum
  box(c, INK, x - 92, 12, 184, 356, 12); box(c, '#6e2f17', x - 87, 17, 174, 350, 9); box(c, '#3a1409', x - 77, 48, 154, 218, 10); box(c, '#0003', x - 77, 48, 22, 218, 8); box(c, '#8a4222', x - 72, 282, 144, 74, 6); box(c, '#6e2f17', x - 62, 291, 124, 56, 4);
}
export function clockFace(c, x, t) { oval(c, INK, x, 46, 37); oval(c, '#ffc93c', x, 46, 34); oval(c, '#fff6e4', x, 46, 28); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; oval(c, INK, x + Math.sin(a) * 23, 46 - Math.cos(a) * 23, i % 3 ? 1.5 : 2.8); } line(c, INK, 4, `M${x} 46L${x - 6} 31`); line(c, INK, 3, `M${x} 46L${x + 1} 25`); oval(c, INK, x, 46, 3.5); }

/* ---------- Laundry ---------- */
export function machine(c, x, y, ph, on) {
  const s = Math.sin(ph), beat = Math.pow(Math.max(0, Math.cos(ph)), 8); at(c, x + s * (on ? 4 : 2.5), y, s * .02, 1, () => {
    box(c, '#0003', -48, 92, 100, 8, 4); box(c, INK, -48, -4, 96, 98, 10); box(c, '#fdfdf6', -45, -1, 90, 92, 8); box(c, '#d5e2e4', -45, -1, 20, 92, 8); box(c, '#cf3352', -45, 8, 90, 13); oval(c, '#fff', 30, 14, 4); oval(c, '#ffc93c', 16, 14, 4);
    oval(c, INK, 0, 55, 30); oval(c, '#ffd9a0', 0, 55, 27); oval(c, '#12798a', 0, 55, 21); at(c, 0, 55, ph, 1, () => { oval(c, '#ffc93c', 9, 4, 8, 6); oval(c, '#fff', -7, 6, 8, 7); oval(c, '#e98f2e', 0, -10, 9, 6); }); oval(c, '#fff8', -8, 46, 5, 8, .7);
  });
  if (beat > .02) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.globalAlpha = beat; for (const d of [-1, 1]) { c.beginPath(); c.arc(x + d * 44, y + 50, 14 + beat * 5, d < 0 ? Math.PI * .7 : -Math.PI * .3, d < 0 ? Math.PI * 1.3 : Math.PI * .3); c.stroke(); } c.globalAlpha = 1; }
}
export function spring(c, x, y0, y1, n) { for (let k = 0; k < n; k++) { const a = x + (k - (n - 1) / 2) * 15; let d = `M${a} ${y0}`; for (let i = 0; i <= 10; i++) d += `L${a + (i % 2 ? 6 : -6)} ${y0 + 8 + (y1 - y0 - 16) * i / 10}`; d += `L${a} ${y1}`; line(c, INK, 5, d); line(c, '#fff6e4', 2.6, d); } box(c, INK, x - 34, y1 - 3, 68, 7, 3); }
export function boots(c, x, y, m) { for (let i = 0; i < m; i++) { const col = ['#cf3352', '#2f6fb5', '#ffc93c'][i >> 1]; at(c, x + (i - (m - 1) / 2) * 15 - 3, y + 4, 0, .8, () => { fill(c, INK, 'M-9-3H11V22C20 24 25 28 25 36H-9Z'); fill(c, col, 'M-6 0H8V24C17 26 21 29 22 33H-6Z'); box(c, '#fff6', -6, 0, 14, 5); }); } }
export function drum(c, x, y, ring) { const d = ring && ring < .5 ? Math.sin(ring * 60) * 3 * (1 - ring * 2) : 0; line(c, INK, 5, `M${x - 30} ${y + 30}L${x - 40} 366M${x + 30} ${y + 30}L${x + 40} 366`); box(c, INK, x - 42, y, 84, 42, 8); box(c, '#cf3352', x - 39, y + 6, 78, 33, 6); for (let i = -3; i < 3; i++) line(c, '#ffd9a0', 2.4, `M${x + i * 13} ${y + 8}L${x + i * 13 + 6.5} ${y + 37}L${x + i * 13 + 13} ${y + 8}`); oval(c, INK, x, y + 3, 43, 9); oval(c, '#fff6e4', x, y + 2 + d, 39, 6.5); }

/* ---------- Glass and jelly ---------- */
export function counter(c, x0, x1, y1) { box(c, '#7d1535', x0, 326, x1 - x0, y1 - 326); for (let i = Math.floor(x0 / 60); i * 60 < x1; i++) { box(c, '#5f0d27', i * 60 + 5, 346, 50, 62, 6); box(c, '#8f1b3f', i * 60 + 9, 350, 42, 54, 5); } box(c, INK, x0, 318, x1 - x0, 17); box(c, '#ffd9a0', x0, 316, x1 - x0, 13); box(c, '#fff0cf', x0, 316, x1 - x0, 4); }
export function ware(c, b, x, y, o) {
  const real = b.c === 'jelly', a = Math.min(1, b.a), w = Math.sin(b.ph) * a;
  oval(c, '#0002', x, y + 3, 24, 5);
  if (b.keep) { fill(c, INK, `M${x} ${y + 31}C${x - 18} ${y + 20} ${x - 11} ${y + 9} ${x} ${y + 16}C${x + 11} ${y + 9} ${x + 18} ${y + 20} ${x} ${y + 31}Z`); fill(c, BLUE, `M${x} ${y + 28}C${x - 14} ${y + 20} ${x - 9} ${y + 11.5} ${x} ${y + 18.5}C${x + 9} ${y + 11.5} ${x + 14} ${y + 20} ${x} ${y + 28}Z`); }
  if (real) {
    const h = b.h, k = [['#ff5a86', '#d93465', '#ffb3c7'], ['#ff8a1f', '#d9660b', '#ffd09a'], ['#8bd450', '#5fa82c', '#d3f7ad']][b.tint || 0], W = 27;
    oval(c, INK, x, y, 38, 6); oval(c, '#fffaf0', x, y - 2, 36, 5);
    if (b.broken) { fill(c, k[0], `M${x - 40} ${y + 2}Q${x - 34} ${y - 16} ${x - 14} ${y - 10}Q${x} ${y - 24} ${x + 16} ${y - 10}Q${x + 38} ${y - 14} ${x + 40} ${y + 2}Z`); oval(c, '#c8102e', x + 26, y - 10, 6); return; }
    const s = w * h * .42, m = s * .32, d = `M${x - W} ${y - 3}C${x - W + m * .4} ${y - h * .4} ${x - W * .8 + m} ${y - h * .7} ${x - W * .62 + s} ${y - h}Q${x + s} ${y - h - 9} ${x + W * .62 + s} ${y - h}C${x + W * .8 + m} ${y - h * .7} ${x + W + m * .4} ${y - h * .4} ${x + W} ${y - 3}Z`;
    fill(c, k[0], d); c.save(); c.clip(new Path2D(d)); line(c, k[1], 17, `M${x - W} ${y}C${x - W + m * .4} ${y - h * .4} ${x - W * .8 + m} ${y - h * .7} ${x - W * .62 + s} ${y - h}`); c.restore(); line(c, k[2], 4, `M${x + W * .5 + m * .5} ${y - h * .4}Q${x + W * .42 + m} ${y - h * .66} ${x + W * .32 + s * .85} ${y - h * .86}`); oval(c, '#c8102e', x + s * 1.06, y - h - 9, 7); oval(c, '#fff', x + s * 1.06 + 2, y - h - 11, 1.8); return;
  }
  if (b.broken) { const k = b.c === 'vase' ? '#2f6fb5' : '#e6faff'; for (let i = 0; i < 7; i++) fill(c, k, `M${x - 22 + i * 7} ${y + 2}l${3 + i % 3 * 2}-${6 + i * 5 % 9}l5 ${5 + i * 3 % 7}Z`); return; }
  const sx = 1 + w * .3, sy = 1 - w * .07; c.save(); c.translate(x, y);
  if (b.c === 'vase') {
    c.scale(sx, sy); const d = 'M-13-2C-30-20-24-46-9-54L-13-68H13L9-54C24-46 30-20 13-2Z'; fill(c, b.tint ? '#ffd9a0' : '#f4fbff', d); c.save(); c.clip(new Path2D(d)); oval(c, '#0002', -24, -28, 14, 44); c.restore(); const k = b.tint ? '#cf3352' : '#2f6fb5'; line(c, k, 3.5, 'M-20-40Q0-33 20-40M-20-14Q0-7 20-14M-12-67H12'); for (const q of [-13, 0, 13]) { oval(c, k, q, -25, 4, 5.5); } line(c, INK, 1.8, d);
  } else {
    const wide = b.c === 'wine' ? 21 : 17, top = b.c === 'wine' ? -78 : -88; line(c, '#e6faff', 4, 'M0-4V-34'); oval(c, '#e6faff', 0, -2, 16, 3.6); c.translate(0, -32); c.scale(sx, sy); const h = top + 32, d = `M0 0C${-wide * 1.3}-6 ${-wide * 1.15} ${h * .6} ${-wide * .86} ${h}H${wide * .86}C${wide * 1.15} ${h * .6} ${wide * 1.3}-6 0 0Z`;
    fill(c, '#e6faff66', d); c.save(); c.clip(new Path2D(d)); box(c, b.c === 'wine' ? '#d01f49' : '#ffd86b', -40, h * .55, 80, 60); box(c, '#fff5', -40, h * .55, 80, 3); c.restore(); line(c, '#f2fdff', 2.6, d); oval(c, '#ffffff55', 0, h, wide * .86, 3.4); line(c, '#fff', 3, `M${wide * .62} ${h * .8}Q${wide * .8} ${h * .5} ${wide * .7} ${h * .35}`);
  }
  c.restore();
  if (b.cap) at(c, x, y - (b.c === 'vase' ? 66 : b.c === 'wine' ? 76 : 86), 0, 1, () => { fill(c, INK, 'M-21 6C-21-20-9-27 0-27C9-27 21-20 21 6Z'); fill(c, '#8d5fd0', 'M-18 3C-18-18-8-24 0-24C8-24 18-18 18 3Z'); line(c, '#cdb3f5', 3, 'M-9-17V0M0-22V0M9-17V0'); box(c, INK, -22, -2, 44, 13, 6); box(c, '#fff6e4', -20, 0, 40, 9, 4); oval(c, '#fff6e4', 0, -28, 7); });
  if (a > .3) { c.strokeStyle = b.keep ? BLUE : GOLD; c.lineWidth = 2.6; c.globalAlpha = Math.min(1, a * 1.4 - .3); for (const s of [-1, 1]) for (const r of [31, 39]) { c.beginPath(); c.arc(x, y - 56, r, s < 0 ? Math.PI - .4 : -.4, s < 0 ? Math.PI + .4 : .4); c.stroke(); } c.globalAlpha = 1; }
}

/* ---------- The hotel in the storm ---------- */
export function hotel(c, sway, th, ropeL, o) {
  const x = 25, base = 384, n = 6, h = 48, off = q => sway * Math.pow(q / n, 1.35), top = base - n * h;
  for (let i = 0; i < n; i++) {
    const a = off(i), b = off(i + 1), y = base - i * h; fill(c, INK, `M${x - 98 + a} ${y + 1}H${x + 98 + a}L${x + 98 + b} ${y - h}H${x - 98 + b}Z`); fill(c, '#c52c4c', `M${x - 94 + a} ${y}H${x + 94 + a}L${x + 94 + b} ${y - h}H${x - 94 + b}Z`); fill(c, '#9d1f3d', `M${x - 94 + a} ${y}H${x - 78 + a}L${x - 78 + b} ${y - h}H${x - 94 + b}Z`);
    fill(c, '#ffd9a0', `M${x - 97 + b} ${y - h}H${x + 97 + b}V${y - h + 5}H${x - 97 + b}Z`);
    const m = (a + b) / 2; for (const s of [-1, 1]) { const q = x + s * 68 + m; box(c, '#ffd9a0', q - 16, y - 38, 32, 32, 4); box(c, '#ffe27a', q - 12.5, y - 34.5, 25, 25, 2); const e = Math.sin(o.t * 9 + i * 2 + s) * (o.glad ? 3 : 0); if ((i * 3 + s) % 4) { oval(c, INK, q, y - 13 + e, 9, 7); oval(c, INK, q, y - 21 + e, 6); if (o.glad) line(c, INK, 3, `M${q - 7} ${y - 13 + e}L${q - 10} ${y - 27 + e}M${q + 7} ${y - 13 + e}L${q + 10} ${y - 27 + e}`); } }
  }
  // The open lift shaft with the ball
  let l = `M${x - 42 + off(n)} ${top + 6}`, r = ''; for (let i = n; i >= 1; i--) l += `L${x - 42 + off(i - .1)} ${base - i * h + 5}`; l += `L${x - 42 + off(1)} ${base - h}H${x + 42 + off(1)}`; for (let i = 1; i <= n; i++) r += `L${x + 42 + off(i - .1)} ${base - i * h + 5}`; fill(c, '#2a0a1b', l + r + 'Z');
  const dx = off(1); box(c, INK, x - 20, base - 36, 40, 37, 4); box(c, '#ffd9a0', x - 17, base - 33, 34, 33, 3); box(c, '#1b8f86', x - 13, base - 29, 26, 29, 2); oval(c, '#ffc93c', x + 8, base - 13, 2.4);
  const tx = x + off(n); fill(c, INK, `M${tx - 110} ${top + 3}L${tx - 66} ${top - 42}H${tx + 66}L${tx + 110} ${top + 3}Z`); fill(c, '#4a5a78', `M${tx - 100} ${top - 1}L${tx - 63} ${top - 38}H${tx + 63}L${tx + 100} ${top - 1}Z`); fill(c, '#374561', `M${tx - 100} ${top - 1}L${tx - 63} ${top - 38}H${tx - 40}L${tx - 66} ${top - 1}Z`);
  box(c, INK, tx - 46, top - 32, 92, 25, 5); c.fillStyle = '#ffe27a'; c.font = '900 21px Londrina, sans-serif'; c.textAlign = 'center'; c.fillText('HOTEL', tx, top - 12); c.textAlign = 'left';
  const [bx, by] = rod(c, tx, top + 6, ropeL, th, '#ffe7b0', 3); oval(c, INK, bx, by, 17); oval(c, '#ffc93c', bx, by, 14.5); oval(c, '#e79a1c', bx - 3, by + 3, 9); oval(c, '#ffe48a', bx + 4, by - 5, 4);
  return [tx, top - 40];
}
export function frame(c, x, y, ground) { line(c, INK, 11, `M${x} ${y}L${x - 74} ${ground}M${x} ${y}L${x + 74} ${ground}`); line(c, '#e98f2e', 6, `M${x} ${y}L${x - 74} ${ground}M${x} ${y}L${x + 74} ${ground}`); line(c, INK, 8, `M${x - 45} ${y + (ground - y) * .61}H${x + 45}`); line(c, '#e98f2e', 4, `M${x - 45} ${y + (ground - y) * .61}H${x + 45}`); }
export { line, oval, box, fill };
