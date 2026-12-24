// Everything that gets drawn. Stones are painted once and then cut out of that picture.
export const INK = '#152347', SKY = '#bfd9ee', RED = '#e0391f';
const TAU = Math.PI * 2;
export const STONE = {
  agate: { skin: ['#7d7f9c', '#6a6c8b', '#9092ad', '#5c5e7d'], rind: '#4a4c6b', bands: ['#1c4f9c', '#e9f4fb', '#3f86cf', '#12346f', '#8cc4ea', '#ffffff', '#2a66b5'], core: '#d3ecf9', gem: '#2a74d0' },
  carnelian: { skin: ['#a5806f', '#8f6b5c', '#b99483', '#7c594c'], rind: '#6b3f31', bands: ['#a81e12', '#f58a2c', '#d9401a', '#ffd9a0', '#c22c14', '#ff9f3d', '#fff0d2'], core: '#ffc56e', gem: '#ee5a1c' },
  malachite: { skin: ['#6e8a7c', '#5b7769', '#83a090', '#4b6558'], rind: '#23493a', bands: ['#0b6b48', '#35b57c', '#0a4f38', '#7fdcab', '#148a5c', '#063f2d', '#4fc890'], core: '#0a4f38', gem: '#0f9a63' },
  amethyst: { skin: ['#8d7a92', '#79667e', '#a18ea6', '#66556b'], rind: '#4c3556', bands: ['#cfc6e6', '#8a5cc4', '#f3ecfb', '#6b36ab'], core: '#3a1268', gem: '#8a3fd1' },
  tourmaline: { skin: ['#7c8c72', '#69795f', '#92a288', '#58674f'], rind: '#1f5a35', bands: ['#1f8a4c', '#5fc07a', '#eafbe6', '#ffd3df', '#ff8fb0', '#f25a8c'], core: '#e2336f', gem: '#ea3d7a' },
  iron: { skin: ['#6b5b58', '#594a48', '#7f6e6a', '#493c3b'], rind: '#2f2626', bands: ['#8f98a8'], core: '#8f98a8', gem: '#e8b32c' },
  opal: { skin: ['#b9a58f', '#a5917b', '#cbb8a3', '#8f7c68'], rind: '#7a6552', bands: ['#f7f4ff'], core: '#f7f4ff', gem: '#26c0c0' },
};
const random = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const trace = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); };

function reach(outline, a) { // distance from the middle to the edge at an angle
  const dx = Math.cos(a), dy = Math.sin(a);
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i], q = outline[(i + 1) % outline.length], ex = q.x - p.x, ey = q.y - p.y;
    const den = dx * ey - dy * ex, t = (p.x * ey - p.y * ex) / den, u = (p.x * dy - p.y * dx) / den;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) return t;
  }
  return 1;
}
function rings(c, src, rand, list, from, to, wild) {
  const ph = [rand() * TAU, rand() * TAU, rand() * TAU], ox = (rand() - .5) * src.R * .4, oy = (rand() - .5) * src.R * .4;
  const n = 72, edge = Array.from({ length: n }, (_, i) => reach(src.outline, i / n * TAU));
  const ring = t => {
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, m = (1 - t) * wild;
      const r = edge[i] * t * (1 + m * (.5 * Math.sin(a * 3 + ph[0]) + .35 * Math.sin(a * 5 + ph[1]) + .22 * Math.sin(a * 9 + ph[2])));
      c.lineTo(Math.cos(a) * r + ox * (1 - t), Math.sin(a) * r + oy * (1 - t));
    }
    c.closePath();
  };
  let t = from, i = 0;
  while (t > to) { ring(t); c.fillStyle = list[i++ % list.length]; c.fill(); t -= .035 + rand() * .085; }
  ring(to);
  return { x: ox * (1 - to), y: oy * (1 - to), r: src.R * to };
}
function crystals(c, rand, x, y, r, colors, n) {
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < n; i++) {
    const a = (i + lap / 2 + rand() * .4) / n * TAU, out = r * 1.12, len = r * (lap ? .75 : .5) * (.6 + rand() * .5), wide = r * 2.6 / n;
    const cx = Math.cos(a), cy = Math.sin(a), tip = out - len;
    for (const s of [-1, 1]) {
      c.fillStyle = colors[(lap * 2 + (s > 0 ? 1 : 0)) % colors.length];
      c.beginPath(); c.moveTo(x + cx * tip, y + cy * tip);
      c.lineTo(x + cx * out - cy * wide * s, y + cy * out + cx * wide * s); c.lineTo(x + cx * out, y + cy * out); c.fill();
    }
  }
}
const faces = new WeakMap();
function face(src, k) { // the polished inside of a whole rock
  const old = faces.get(src);
  if (old && old.k === k) return old.canvas;
  const S = src.R * 2 + 6, canvas = sheet(S * k, S * k), c = canvas.getContext('2d'), st = STONE[src.kind], rand = random(src.seed), R = src.R;
  c.scale(k, k); c.translate(S / 2, S / 2);
  c.fillStyle = st.bands[0]; c.fillRect(-S, -S, S * 2, S * 2);
  if (src.kind === 'iron') {
    c.fillStyle = '#aab2c0'; c.fillRect(-S, -S, S * 2, S * 2);
    const base = rand() * 3;
    for (let set = 0; set < 3; set++) {
      c.save(); c.rotate(base + set * 1.05);
      for (let y = -R; y < R; y += 3 + rand() * 9) {
        c.fillStyle = ['#d9dee6', '#7c8596', '#f3f5f8', '#5d6577', '#c3cad5'][rand() * 5 | 0];
        const x = -R + rand() * R; c.fillRect(x, y, R * (.5 + rand() * 1.2), 1.2 + rand() * 2.6);
      }
      c.restore();
    }
    for (let i = 0; i < 5; i++) { c.fillStyle = '#e8b32c'; c.beginPath(); c.ellipse((rand() - .5) * R * 1.3, (rand() - .5) * R * 1.3, 3 + rand() * 4, 2 + rand() * 3, rand() * 3, 0, TAU); c.fill(); }
  } else if (src.kind === 'opal') {
    c.fillStyle = '#eef0ff'; c.fillRect(-S, -S, S * 2, S * 2);
    const cols = ['#2fd0c0', '#ff8a5c', '#7ae36a', '#5b8cff', '#ff6fa8', '#ffe066', '#ffffff', '#b8f0ff'];
    for (let i = 0; i < 90; i++) {
      const x = (rand() - .5) * R * 2.2, y = (rand() - .5) * R * 2.2, r = 4 + rand() * 8, turn = rand() * 3;
      c.globalAlpha = .85; c.fillStyle = cols[rand() * 8 | 0]; c.beginPath();
      for (let j = 0; j < 5; j++) { const a = turn + j / 5 * TAU, q = r * (.6 + rand() * .6); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.fill();
    }
    c.globalAlpha = 1;
  } else if (src.kind === 'malachite') {
    rings(c, src, rand, st.bands, .96, .55, .5);
    c.fill();
    for (let e = 0; e < 5; e++) {
      const a = e / 5 * TAU + rand(), d = e ? R * .45 : 0, x = Math.cos(a) * d, y = Math.sin(a) * d, s = 1 + rand() * .4;
      for (let r = R * .4 * s, i = e; r > 1; r -= 1.6 + rand() * 3, i++) { c.fillStyle = st.bands[i % 7]; c.beginPath(); c.ellipse(x, y, r, r * .82, a, 0, TAU); c.fill(); }
    }
  } else if (src.kind === 'amethyst') {
    const m = rings(c, src, rand, st.bands, .95, .74, .25);
    c.fillStyle = st.core; c.fill();
    crystals(c, rand, m.x, m.y, m.r * .98, ['#7a35c2', '#b27be6', '#9a55da', '#e2c8fa'], 15);
  } else if (src.kind === 'tourmaline') {
    const m = rings(c, src, rand, st.bands, .96, .5, .08);
    c.fillStyle = st.core; c.fill();
    c.strokeStyle = '#ffffff50'; c.lineWidth = .8;
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = m.r * rand(); c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); }
  } else {
    const m = rings(c, src, rand, st.bands, .95, .24, 1);
    c.fillStyle = st.core; c.fill();
    c.save(); c.clip(); crystals(c, rand, m.x, m.y, m.r, [st.bands[0], '#ffffff', st.bands[2], st.core], 9); c.restore();
  }
  faces.set(src, { k, canvas });
  return canvas;
}
function rough(c, rock) { // the dull outside of a rock nobody has hit yet
  const st = STONE[rock.kind], rand = random(rock.src.seed + 7), R = rock.r, pts = rock.poly, n = pts.length;
  const mid = pts.map((p, i) => { const q = pts[(i + 1) % n], t = .45 + rand() * .22; return { x: (p.x + q.x) / 2 * t, y: (p.y + q.y) / 2 * t }; });
  const fill = (list, i) => { trace(c, list); c.fillStyle = c.strokeStyle = st.skin[i]; c.fill(); c.lineWidth = .6; c.stroke(); };
  fill(mid, 0);
  pts.forEach((p, i) => { fill([p, pts[(i + 1) % n], mid[i]], rand() * 4 | 0); fill([p, mid[i], mid[(i + n - 1) % n]], rand() * 4 | 0); });
  const hub = { x: (rand() - .5) * R * .3, y: (rand() - .5) * R * .3 };
  mid.forEach((p, i) => fill([hub, p, mid[(i + 1) % n]], rand() * 4 | 0));
  // a crack that lets the colour show
  const a = rand() * TAU, len = R * .62, bits = [];
  for (let i = 0; i <= 5; i++) bits.push({ x: Math.cos(a) * (i / 5 * 2 - 1) * len + (rand() - .5) * 7, y: Math.sin(a) * (i / 5 * 2 - 1) * len + (rand() - .5) * 7 });
  const nx = -Math.sin(a), ny = Math.cos(a), gap = i => 3.4 * Math.sin(i / 5 * Math.PI);
  trace(c, [...bits.map((p, i) => ({ x: p.x + nx * gap(i), y: p.y + ny * gap(i) })), ...bits.map((p, i) => ({ x: p.x - nx * gap(i), y: p.y - ny * gap(i) })).reverse()]);
  c.fillStyle = st.gem; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
}
const cache = new WeakMap();
function picture(rock, k) {
  const old = cache.get(rock.poly);
  if (old && old.k === k) return old.canvas;
  const S = rock.r * 2 + 6, canvas = sheet(S * k, S * k), c = canvas.getContext('2d'), st = STONE[rock.kind];
  c.scale(k, k); c.translate(S / 2, S / 2); c.lineJoin = 'round';
  c.save(); trace(c, rock.poly); c.clip();
  if (rock.whole) rough(c, rock);
  else {
    const f = rock.src.R + 3;
    c.drawImage(face(rock.src, k), -rock.ox - f, -rock.oy - f, f * 2, f * 2);
    rock.poly.forEach((p, i) => {
      const q = rock.poly[(i + 1) % rock.poly.length];
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y);
      c.strokeStyle = p.cut ? '#ffffffd0' : st.rind; c.lineWidth = p.cut ? 4.5 : 7; c.stroke();
    });
  }
  c.restore();
  trace(c, rock.poly); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
  cache.set(rock.poly, { k, canvas });
  return canvas;
}
export function drawRock(c, rock, k) {
  const f = rock.r + 3;
  c.save(); c.rotate(rock.a); c.drawImage(picture(rock, k), -f, -f, f * 2, f * 2);
  if (rock.dent) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-f * .5, -f * .1); c.lineTo(-f * .15, f * .08); c.lineTo(f * .1, -f * .12); c.lineTo(f * .5, f * .1); c.stroke(); }
  c.restore();
}

// The cutter's boat, nose to the right, seen from above with its mole at the wheel.
export function drawShip(c, thrust, t) {
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 1.5;
  if (thrust) {
    const f = 11 + Math.sin(t * 50) * 3 + Math.sin(t * 31) * 2;
    c.fillStyle = '#ff9d1e'; c.beginPath(); c.moveTo(-9, -5); c.lineTo(-10 - f, 0); c.lineTo(-9, 5); c.fill();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.moveTo(-9, -2.6); c.lineTo(-10 - f * .5, 0); c.lineTo(-9, 2.6); c.fill();
  }
  c.fillStyle = '#8e1f12';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(1, 6 * s); c.lineTo(-13, 12.5 * s); c.lineTo(-9, 4 * s); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = RED; c.beginPath(); c.moveTo(13, 0); c.quadraticCurveTo(5, -9, -10, -6.5); c.lineTo(-10, 6.5); c.quadraticCurveTo(5, 9, 13, 0); c.fill(); c.stroke();
  c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(18, 0); c.lineTo(9, -4.4); c.lineTo(9, 4.4); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#e8f6ff'; c.beginPath(); c.arc(-1.5, 0, 5.6, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#4b3a3f'; c.beginPath(); c.ellipse(-2, 0, 4.2, 3.8, 0, 0, TAU); c.fill();
  c.fillStyle = '#ff9fb0'; c.beginPath(); c.ellipse(2.4, 0, 1.7, 1.2, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffd24a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(-.4, 1.9 * s, 1.25, 0, TAU); c.fill(); }
}
export function drawBird(c, b) {
  const flap = Math.sin(b.t * 13);
  c.save(); c.scale(b.dir, 1); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 1.5;
  c.fillStyle = '#0d5f6b'; c.beginPath(); c.moveTo(-9, -3); c.lineTo(-38, 1); c.lineTo(-35, 6); c.lineTo(-9, 5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#10131f'; c.beginPath(); c.ellipse(0, 0, 14, 9, -.12, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(1, 5, 9, 4.4, -.1, 0, TAU); c.fill();
  c.fillStyle = '#10131f'; c.beginPath(); c.arc(14, -5, 6.4, 0, TAU); c.fill();
  c.fillStyle = '#3a3f4e'; c.beginPath(); c.moveTo(19, -7); c.lineTo(28, -3.4); c.lineTo(19, -2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(16, -6.5, 2, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(16.6, -6.4, 1, 0, TAU); c.fill();
  c.fillStyle = '#ffffff40'; c.beginPath(); c.arc(17, -5, 12.5, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.arc(17, -5, 13.8, 0, TAU); c.stroke();
  c.lineWidth = 1.5; c.fillStyle = '#1a4fa0'; c.beginPath(); c.moveTo(6, -3); c.lineTo(-8, -3 - flap * 21); c.lineTo(-17, -2 - flap * 15); c.lineTo(-7, 1); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(4, -3); c.lineTo(-5, -3 - flap * 11); c.lineTo(-6, -1); c.closePath(); c.fill();
  b.loot.slice(0, 6).forEach((kind, i) => { c.save(); c.translate(-6 + i % 3 * 8, 14 + (i / 3 | 0) * 8); drawGem(c, kind, .62); c.restore(); });
  c.restore();
}
export function drawGem(c, kind, s = 1) {
  const col = STONE[kind].gem, p = [[-8, -3], [-4.5, -7], [4.5, -7], [8, -3], [0, 8]];
  c.save(); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = col; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#ffffffb8'; c.beginPath(); c.moveTo(-4.5, -7); c.lineTo(4.5, -7); c.lineTo(2.6, -3); c.lineTo(-2.6, -3); c.fill();
  c.fillStyle = '#ffffff60'; c.beginPath(); c.moveTo(-8, -3); c.lineTo(-2.6, -3); c.lineTo(0, 8); c.fill();
  c.restore();
}

// A star chart, printed in ink.
const FIGURES = [ // pickaxe, lantern, mole, ring
  { p: [[0, .25], [.25, .05], [.55, 0], [.85, .12], [1, .32], [.5, .12], [.42, .5], [.33, .95]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7]] },
  { p: [[.5, 0], [.3, .2], [.7, .2], [.2, .45], [.8, .45], [.3, .85], [.7, .85], [.5, .55]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6]] },
  { p: [[0, .55], [.18, .35], [.45, .22], [.75, .28], [.95, .5], [.8, .75], [.5, .8], [.2, .72], [.38, .98], [.68, .98]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [7, 8], [5, 9]] },
  { p: [[.5, 0], [.28, .12], [.72, .12], [.5, .34], [.2, .5], [.8, .5], [.25, .8], [.75, .8], [.5, .95]], l: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 7], [6, 8], [7, 8]] },
];
export function paintSky(w, h, k) {
  const canvas = sheet(w * k, h * k), c = canvas.getContext('2d'), rand = random(41);
  c.scale(k, k); c.fillStyle = SKY; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#a6c7e2'; c.lineWidth = 1.2;
  const px = w * .5, py = h * 1.25, far = Math.hypot(w, h) * 1.3;
  for (let r = 170; r < far; r += 170) { c.beginPath(); c.arc(px, py, r, 0, TAU); c.stroke(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(px + Math.cos(a) * 170, py + Math.sin(a) * 170); c.lineTo(px + Math.cos(a) * far, py + Math.sin(a) * far); c.stroke(); }
  const star = (x, y, r) => { c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 2 ? r * .42 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
  c.fillStyle = '#7fa6c9';
  for (let i = 0; i < w * h / 2600; i++) { c.beginPath(); c.arc(rand() * w, rand() * h, .6 + rand() * .9, 0, TAU); c.fill(); }
  const cols = Math.max(2, Math.round(w / 260)), rows = Math.max(2, Math.round(h / 270));
  for (let i = 0; i < cols * rows; i++) {
    const f = FIGURES[(i + (i / cols | 0)) % 4], s = 105 + rand() * 30, x = (i % cols + .5) * w / cols - s / 2 + (rand() - .5) * 40, y = ((i / cols | 0) + .5) * h / rows - s / 2 + (rand() - .5) * 40;
    const at = f.p.map(p => [x + p[0] * s, y + p[1] * s]);
    c.strokeStyle = '#8fb3d3'; c.lineWidth = 1.2; c.setLineDash([2, 4]);
    for (const [a, b] of f.l) { c.beginPath(); c.moveTo(...at[a]); c.lineTo(...at[b]); c.stroke(); }
    c.setLineDash([]); c.fillStyle = '#6f98bf'; at.forEach(p => star(p[0], p[1], 3 + rand() * 2.6));
  }
  return canvas;
}
// Draws something at every place it shows in a sky that wraps round.
export function wrapped(c, g, o, r, draw) {
  for (const dx of [0, g.w, -g.w]) for (const dy of [0, g.h, -g.h]) {
    const x = o.x + dx, y = o.y + dy;
    if (x > -r && x < g.w + r && y > -r && y < g.h + r) { c.save(); c.translate(x, y); draw(); c.restore(); }
  }
}
