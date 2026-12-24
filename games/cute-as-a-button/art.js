/* Everything that is drawn. Pieces are drawn around 0,0 in a cell that is 1 wide; people stand on 0,0 and are about 100 tall. */
const TAU = Math.PI * 2;
export const INK = '#1d2350', THREAD = ['#f0333f', '#ffc21f', '#2c86f2', '#27a852', '#ff74b4', '#fbf6ea'];
const DARK = ['#a3122a', '#c97f00', '#134fae', '#0f6b34', '#cb3a80', '#b9b0a0'], LIGHT = ['#ff7d78', '#ffe27a', '#7fbcff', '#7ad98f', '#ffb5d8', '#ffffff'];
export const NAMES = ['round red', 'yellow flower', 'square blue', 'green triangle', 'pink heart', 'white star'];

function shape(g, k, r) {
  g.beginPath();
  if (k === 0) g.arc(0, 0, r, 0, TAU);
  if (k === 1) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - TAU / 4; g.arc(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .42, a - 1.25, a + 1.25); } g.closePath(); }
  if (k === 2) { const s = r * .88; g.roundRect(-s, -s, s * 2, s * 2, r * .3); }
  if (k === 3) { const p = [[0, -r * 1.12], [r * 1.12, r * .82], [-r * 1.12, r * .82]]; g.moveTo(-r * .56, -r * .15); p.forEach((q, i) => g.arcTo(...q, ...p[(i + 1) % 3], r * .34)); g.closePath(); }
  if (k === 4) { g.moveTo(0, r * 1.02); g.bezierCurveTo(-r * .5, r * .72, -r * 1.12, r * .2, -r * 1.06, -r * .36); g.bezierCurveTo(-r * 1, -r * 1.02, -r * .24, -r * 1.12, 0, -r * .52); g.bezierCurveTo(r * .24, -r * 1.12, r * 1, -r * 1.02, r * 1.06, -r * .36); g.bezierCurveTo(r * 1.12, r * .2, r * .5, r * .72, 0, r * 1.02); }
  if (k === 5) { const p = Array.from({ length: 10 }, (_, i) => { const a = i * TAU / 10 - TAU / 4, q = i % 2 ? r * .62 : r * 1.2; return [Math.cos(a) * q, Math.sin(a) * q + r * .05]; }); g.moveTo((p[9][0] + p[0][0]) / 2, (p[9][1] + p[0][1]) / 2); p.forEach((q, i) => g.arcTo(...q, ...p[(i + 1) % 10], i % 2 ? r * .12 : r * .2)); g.closePath(); }
}
const HOLES = [[[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1.1, 0], [1.1, 0]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[0, -.9], [-1.1, 1.1], [1.1, 1.1]], [[-1.15, -.5], [1.15, -.5]], [[0, -1.1], [-1, .6], [1, .6]]];
function button(g, k, r = .37) {
  g.save(); g.translate(.02, .06); shape(g, k, r); g.fillStyle = '#0006'; g.fill(); g.restore();
  g.save(); g.translate(0, .028); shape(g, k, r); g.fillStyle = DARK[k]; g.fill(); g.restore();
  g.save(); g.translate(0, -.012); shape(g, k, r); const f = g.createLinearGradient(0, -r, 0, r); f.addColorStop(0, LIGHT[k]); f.addColorStop(.45, THREAD[k]); f.addColorStop(1, THREAD[k]); g.fillStyle = f; g.fill(); g.clip();
  g.translate(0, k === 3 ? .035 : 0); shape(g, k, r * .7); g.fillStyle = DARK[k]; g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; g.translate(0, .022); shape(g, k, r * .7); g.fillStyle = THREAD[k]; g.fill(); g.restore();
  for (const [x, y] of HOLES[k]) { const hx = x * r * .2, hy = y * r * .2 + (k === 3 ? .06 : .01); g.fillStyle = LIGHT[k]; g.beginPath(); g.arc(hx, hy + .012, r * .115, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(hx, hy, r * .115, 0, TAU); g.fill(); }
  g.strokeStyle = '#ffffffd0'; g.lineWidth = .035; g.lineCap = 'round'; g.beginPath(); if (k === 0) g.arc(0, -.012, r * .85, 3.5, 4.4); else if (k === 2) { g.moveTo(-r * .72, -r * .3); g.lineTo(-r * .72, -r * .62); g.quadraticCurveTo(-r * .7, -r * .74, -r * .56, -r * .74); g.lineTo(-r * .2, -r * .74); } else if (k === 4) g.arc(-r * .5, -r * .36, r * .4, 3.1, 4.5); else if (k === 1) g.arc(-r * .52, -r * .32, r * .3, 3, 4.4); else if (k === 3) { g.moveTo(-r * .52, -r * .02); g.lineTo(-r * .2, -r * .58); } else { g.moveTo(-r * .3, -r * .42); g.lineTo(-r * .1, -r * .85); } g.stroke();
}
function zip(g, k) { // runs left to right
  g.fillStyle = '#0005'; g.fillRect(-.47, -.1, .94, .27); g.fillStyle = DARK[k]; g.fillRect(-.47, -.135, .94, .27); g.fillStyle = LIGHT[k]; g.fillRect(-.47, -.135, .94, .03); g.fillRect(-.47, .105, .94, .03);
  g.fillStyle = INK; g.fillRect(-.47, -.075, .94, .15); g.fillStyle = '#ffe08a'; for (let i = 0; i < 12; i++) g.fillRect(-.46 + i * .078, i % 2 ? -.062 : -.018, .05, .08);
  g.fillStyle = '#c88a12'; g.beginPath(); g.roundRect(.1, -.115, .2, .23, .05); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.roundRect(.1, -.125, .2, .21, .05); g.fill(); g.beginPath(); g.roundRect(-.12, -.06, .27, .11, .05); g.fill(); g.fillStyle = '#a96d00'; g.beginPath(); g.arc(-.06, -.005, .026, 0, TAU); g.fill();
}
function cushion(g, k) {
  g.save(); g.translate(.02, .06); shape(g, k, .4); g.fillStyle = '#0006'; g.fill(); g.restore(); g.save(); shape(g, k, .41); const f = g.createRadialGradient(-.12, -.16, .02, 0, 0, .5); f.addColorStop(0, LIGHT[k]); f.addColorStop(.5, THREAD[k]); f.addColorStop(1, DARK[k]); g.fillStyle = f; g.fill(); g.clip();
  g.strokeStyle = DARK[k]; g.lineWidth = .028; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; g.beginPath(); g.moveTo(0, .02); g.quadraticCurveTo(Math.cos(a + .5) * .2, Math.sin(a + .5) * .2, Math.cos(a) * .5, Math.sin(a) * .5); g.stroke(); } g.restore();
  [[-.26, -.3, 1], [.05, -.42, 2], [.32, -.26, 4], [.34, .12, 5], [-.36, .06, 3]].forEach(([x, y, c], i) => { if (c === k) c = 0; g.strokeStyle = '#eef1fa'; g.lineWidth = .028; g.beginPath(); g.moveTo(x * .45, y * .45); g.lineTo(x, y); g.stroke(); g.fillStyle = DARK[c]; g.beginPath(); g.arc(x, y + .012, .07, 0, TAU); g.fill(); g.fillStyle = THREAD[c]; g.beginPath(); g.arc(x, y - .004, .064, 0, TAU); g.fill(); g.fillStyle = '#fffc'; g.beginPath(); g.arc(x - .02, y - .025, .02, 0, TAU); g.fill(); });
}
function spool(g) {
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(.03, .37, .33, .08, 0, 0, TAU); g.fill();
  const wood = (y, h) => { g.fillStyle = '#9c5a1e'; g.beginPath(); g.roundRect(-.33, y + .025, .66, h, .05); g.fill(); g.fillStyle = '#eeb469'; g.beginPath(); g.roundRect(-.33, y, .66, h - .01, .05); g.fill(); g.fillStyle = '#ffdca0'; g.fillRect(-.27, y + .02, .36, .022); };
  [0, 1, 3, 2, 4].forEach((k, i) => { const y = -.27 + i * .11; g.fillStyle = THREAD[k]; g.beginPath(); g.roundRect(-.29, y, .58, .118, .055); g.fill(); g.fillStyle = DARK[k]; g.fillRect(-.27, y + .088, .54, .022); g.fillStyle = LIGHT[k]; g.fillRect(-.22, y + .022, .2, .024); }); wood(-.39, .13); wood(.26, .13);
  g.strokeStyle = THREAD[0]; g.lineWidth = .035; g.lineCap = 'round'; g.beginPath(); g.moveTo(.28, -.2); g.bezierCurveTo(.48, -.16, .36, .06, .44, .14); g.stroke();
}
function thimble(g) {
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(.03, .33, .34, .08, 0, 0, TAU); g.fill(); const f = g.createLinearGradient(-.3, 0, .3, 0); f.addColorStop(0, '#8d9abf'); f.addColorStop(.3, '#ffffff'); f.addColorStop(.6, '#c3cde6'); f.addColorStop(1, '#6d7aa6');
  g.fillStyle = f; g.beginPath(); g.moveTo(-.29, .24); g.lineTo(-.2, -.22); g.quadraticCurveTo(-.17, -.38, 0, -.38); g.quadraticCurveTo(.17, -.38, .2, -.22); g.lineTo(.29, .24); g.closePath(); g.fill(); g.beginPath(); g.roundRect(-.34, .2, .68, .14, .06); g.fill();
  g.fillStyle = '#5c6892'; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { g.beginPath(); g.arc((c - 2 + (r % 2) * .5) * (.075 + r * .008), -.24 + r * .1, .017, 0, TAU); g.fill(); } g.fillStyle = '#e8405a'; g.fillRect(-.27, .135, .54, .045);
}
function knot(g) {
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(.03, .1, .42, .36, 0, 0, TAU); g.fill(); const line = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; for (const [x, y, rx, ry, a] of [[0, 0, .33, .29, 0], [-.1, .03, .2, .3, .5], [.12, -.02, .21, .3, -.6], [0, .1, .32, .16, .15], [-.02, -.12, .3, .15, -.2], [.03, .02, .15, .12, .8]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(-.3, .2); g.quadraticCurveTo(-.46, .26, -.42, .4); g.moveTo(.3, -.2); g.quadraticCurveTo(.46, -.24, .4, -.4); g.stroke(); };
  g.fillStyle = '#4b5273'; g.beginPath(); g.ellipse(0, 0, .35, .32, 0, 0, TAU); g.fill(); line(.115, '#4b5273'); line(.07, '#b4bcd6'); line(.02, '#e6eafa');
}
export function moth(g, t, a = 1) {
  const f = .72 + .28 * Math.sin(t * 9); g.save(); g.globalAlpha *= a; g.fillStyle = '#0004'; g.beginPath(); g.ellipse(.03, .3, .3 * f, .07, 0, 0, TAU); g.fill();
  for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); g.fillStyle = '#c59a62'; g.beginPath(); g.ellipse(.2, .14, .2, .17, .5, 0, TAU); g.fill(); g.fillStyle = '#f3dcae'; g.beginPath(); g.moveTo(.02, .02); g.bezierCurveTo(.1, -.34, .4, -.46, .48, -.28); g.bezierCurveTo(.5, -.05, .3, .12, .02, .1); g.fill(); g.fillStyle = '#8a4f3d'; g.beginPath(); g.arc(.29, -.17, .075, 0, TAU); g.fill(); g.fillStyle = '#fff7e2'; g.beginPath(); g.arc(.29, -.17, .034, 0, TAU); g.fill(); g.restore(); }
  g.fillStyle = '#7b4a35'; g.beginPath(); g.ellipse(0, .06, .085, .25, 0, 0, TAU); g.fill(); g.fillStyle = '#a56c4d'; g.beginPath(); g.arc(0, -.15, .115, 0, TAU); g.fill(); g.strokeStyle = '#7b4a35'; g.lineWidth = .03; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .04, -.24); g.quadraticCurveTo(s * .08, -.38, s * .19, -.4); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * .05, -.16, .045, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(s * .045, -.15, .024, 0, TAU); g.fill(); } g.restore();
}
function sewn(g) { for (const [w, c, d] of [[.12, '#0007', .02], [.09, '#fffaf0', 0], [.03, '#c9bfae', .012]]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.38, -.38 + d); g.lineTo(.38, .38 + d); g.moveTo(.38, -.38 + d); g.lineTo(-.38, .38 + d); g.stroke(); } }
export function piece(g, { t, k, s, tied }) {
  if (t === 'o') return spool(g); if (t === 'c') return thimble(g); if (t === 'k') return knot(g); if (t === 'm') return moth(g, 0);
  if (s === 'b') cushion(g, k); else button(g, k); if (s === 'h') zip(g, k); if (s === 'v') { g.save(); g.rotate(TAU / 4); zip(g, k); g.restore(); } if (tied) sewn(g);
}

/* ---------- Cloth ---------- */
export const CLOTHS = { denim: ['#2b4a86', '#1d3569'], cord: ['#7d3358', '#5f2342'], velvet: ['#1f5a63', '#123f48'], tweed: ['#6a4a3a', '#4d3428'], tartan: ['#8a2433', '#5e1524'], silk: ['#4a3a94', '#332672'], jar: ['#39415f', '#272d47'] };
const weave = {
  denim(g, w, h, d) { g.strokeStyle = '#ffffff14'; g.lineWidth = d * .035; for (let x = -h; x < w; x += d * .11) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); } g.setLineDash([d * .16, d * .1]); g.strokeStyle = '#f0a93a'; g.lineWidth = d * .045; g.strokeRect(d * .1, d * .1, w - d * .2, h - d * .2); g.setLineDash([]); },
  cord(g, w, h, d) { for (let x = 0; x < w; x += d / 6) { g.fillStyle = '#0000002e'; g.fillRect(x, 0, d * .05, h); g.fillStyle = '#ffffff17'; g.fillRect(x + d * .08, 0, d * .04, h); } },
  velvet(g, w, h, d) { for (let i = 0; i < 5; i++) { const x = w * (.05 + i * .23), f = g.createLinearGradient(x, 0, x + w * .2, 0); f.addColorStop(0, '#fff0'); f.addColorStop(.5, '#ffffff1c'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(x, 0, w * .2, h); } },
  tweed(g, w, h, d) { g.lineWidth = d * .045; for (let c = 0, x = 0; x < w; x += d / 4, c++) { g.strokeStyle = c % 2 ? '#ffffff1f' : '#00000033'; for (let y = -d / 4; y < h; y += d / 8) { g.beginPath(); g.moveTo(x, y + (c % 2 ? d / 4 : 0)); g.lineTo(x + d / 4, y + (c % 2 ? 0 : d / 4)); g.stroke(); } } },
  tartan(g, w, h, d) { for (let i = -1; i * d * 2 < Math.max(w, h); i++) { const p = i * d * 2 + d; for (const [o, s, c] of [[0, .7, '#0b2a2440'], [.32, .06, '#ffd35a80'], [1.2, .12, '#0b2a2440'], [1.45, .04, '#ffffff50']]) { g.fillStyle = c; g.fillRect(p + o * d, 0, s * d, h); g.fillRect(0, p + o * d, w, s * d); } } },
  silk(g, w, h, d) { g.strokeStyle = '#ffffff1c'; g.fillStyle = '#ffffff16'; g.lineWidth = d * .04; for (let y = 0; y <= h / d; y++) for (let x = 0; x <= w / d; x++) { g.save(); g.translate(x * d, y * d); g.beginPath(); g.moveTo(0, -d * .5); g.quadraticCurveTo(d * .1, -d * .1, d * .5, 0); g.quadraticCurveTo(d * .1, d * .1, 0, d * .5); g.quadraticCurveTo(-d * .1, d * .1, -d * .5, 0); g.quadraticCurveTo(-d * .1, -d * .1, 0, -d * .5); g.stroke(); g.beginPath(); g.arc(d / 2, d / 2, d * .1, 0, TAU); g.fill(); g.restore(); } },
  jar(g, w, h, d) { g.fillStyle = '#ffffff12'; for (let x = d * .25; x < w; x += d / 2) g.fillRect(x, 0, d * .03, h); },
};
export function cloth(g, off, W, H, d, name) { // off tells which cells are missing; edges are cut with pinking shears
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !off[y * W + x], z = d * .11, n = 5, p = new Path2D();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
    const X = x * d, Y = y * d; p.rect(X - .3, Y - .3, d + .6, d + .6);
    const edge = (ax, ay, dx, dy, ox, oy) => { p.moveTo(ax, ay); for (let i = 0; i < n; i++) { p.lineTo(ax + dx * (i + .5) / n + ox * z, ay + dy * (i + .5) / n + oy * z); p.lineTo(ax + dx * (i + 1) / n, ay + dy * (i + 1) / n); } p.closePath(); };
    if (!on(x, y - 1)) edge(X, Y, d, 0, 0, -1); if (!on(x, y + 1)) edge(X + d, Y + d, -d, 0, 0, 1); if (!on(x - 1, y)) edge(X, Y + d, 0, -d, -1, 0); if (!on(x + 1, y)) edge(X + d, Y, 0, d, 1, 0);
  }
  g.save(); g.translate(d * .06, d * .13); g.fillStyle = '#0a3b3a66'; g.fill(p); g.restore(); g.save(); g.clip(p); const [a, b] = CLOTHS[name], f = g.createLinearGradient(0, 0, W * d, H * d); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(-d, -d, (W + 2) * d, (H + 2) * d); weave[name](g, W * d, H * d, d);
  g.fillStyle = '#0000001c'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2) g.fillRect(x * d, y * d, d, d); g.restore();
}
const wobble = (g, r, n, amp, seed) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = r * (1 + amp * Math.sin(i * 2.4 + seed) * (i % 2 ? 1 : -.6)), s = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** .55; g.lineTo(Math.cos(a) * q * s, Math.sin(a) * q * s); } g.closePath(); };
export function hole(g, deep, seed) {
  g.strokeStyle = '#ffffffb0'; g.lineWidth = .03; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + seed, s = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** .55, q = .4 * s, w = q + .05 + .05 * Math.abs(Math.sin(i * 5 + seed)); g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a + .06) * w, Math.sin(a + .06) * w); g.stroke(); }
  wobble(g, .42, 22, .05, seed); g.fillStyle = deep ? '#090c22' : '#0b5a58'; g.fill(); g.save(); g.clip(); g.translate(.02, .07); wobble(g, .42, 22, .05, seed); g.fillStyle = deep ? '#5a1030' : '#8fe3cf'; g.fill(); if (deep) { g.translate(0, .02); wobble(g, .33, 18, .07, seed + 2); g.fillStyle = '#090c22'; g.fill(); } g.restore();
}
export function darn(g, seed) { // the mended patch
  const k = seed % 5, a = (seed * 7 % 5 - 2) * .025; g.save(); g.rotate(a); g.fillStyle = THREAD[k]; g.globalAlpha = .7; g.beginPath(); g.roundRect(-.44, -.44, .88, .88, .06); g.fill(); g.beginPath(); g.roundRect(-.4, -.4, .8, .8, .04); g.globalAlpha = .9; g.strokeStyle = '#fff6df'; g.lineWidth = .035; g.setLineDash([.09, .07]); g.stroke(); g.setLineDash([]); g.restore();
}

/* ---------- People ---------- */
const E = (g, c, x, y, rx, ry = rx, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const P = (g, c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); }, S = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
function eyes(g, l, r, y, q, { t, look = [0, 0], happy }, white = '#fff') {
  const shut = t % 4.3 < .13; for (const x of [l, r]) { if (happy) { S(g, INK, q * .42, `M${x - q * .8} ${y + q * .3}Q${x} ${y - q * .9} ${x + q * .8} ${y + q * .3}`); continue; } if (shut) { S(g, INK, q * .4, `M${x - q * .8} ${y}H${x + q * .8}`); continue; } E(g, white, x, y, q); E(g, INK, x + look[0] * q * .4, y + look[1] * q * .4, q * .56); E(g, '#fff', x + look[0] * q * .4 - q * .18, y + look[1] * q * .4 - q * .22, q * .18); }
}
const mouth = (g, x, y, w, o, c = INK) => o.happy ? (P(g, c, `M${x - w} ${y}Q${x} ${y + w * 1.9} ${x + w} ${y}Z`), E(g, '#ff7d8f', x, y + w * .62, w * .42, w * .26)) : S(g, c, 2.4, o.sad ? `M${x - w * .7} ${y + 3}Q${x} ${y - 2} ${x + w * .7} ${y + 3}` : `M${x - w * .7} ${y}Q${x} ${y + 4} ${x + w * .7} ${y}`);
function coat(g, name, w, h, o, neck = 13) { // the garment, with fewer holes the closer you are to done
  const [a, b] = CLOTHS[name]; P(g, a, `M${-w} 0Q${-w} ${-h * .8} ${-neck} ${-h}H${neck}Q${w} ${-h * .8} ${w} 0Z`); P(g, b, `M${w * .35} 0Q${w * .6} ${-h * .6} ${neck} ${-h}Q${w} ${-h * .8} ${w} 0Z`);
  [[-.5, .3], [.12, .55], [-.18, .2], [.55, .28], [-.42, .62]].forEach(([x, y], i) => { const on = o.done * 5 > i; if (on) { g.save(); g.translate(x * w, -y * h); g.rotate(i - 2); g.fillStyle = THREAD[(i + 1) % 5]; g.fillRect(-4.5, -4.5, 9, 9); g.strokeStyle = '#fff6df'; g.lineWidth = 1; g.setLineDash([2, 1.6]); g.strokeRect(-3.4, -3.4, 6.8, 6.8); g.setLineDash([]); g.restore(); } else { E(g, '#0b1030', x * w, -y * h, 5, 4, i); S(g, '#ffffff90', 1, `M${x * w - 6} ${-y * h - 2}l-2 -2M${x * w + 5} ${-y * h + 2}l3 1`); } });
}
const folk = {
  Hedgehog(g, o) { let d = 'M0 -88'; for (let i = 0; i <= 20; i++) { const a = -Math.PI * 1.13 + i / 20 * Math.PI * 1.26, q = i % 2 ? 31 : 45; d += `L${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q - 50).toFixed(1)}`; } P(g, '#5b3a33', 'M-41 -36' + d.slice(6) + 'Z'); coat(g, o.cloth, 36, 34, o); E(g, '#f4cfa0', 0, -47, 25, 23); E(g, '#5b3a33', -20, -65, 6); E(g, '#5b3a33', 20, -65, 6); E(g, '#ffe8c9', 0, -40, 15, 12); eyes(g, -10, 10, -54, 6, o); E(g, INK, 0, -43, 5.5, 4.5); E(g, '#ff9d8a', -17, -43, 4.5, 3); E(g, '#ff9d8a', 17, -43, 4.5, 3); mouth(g, 0, -35, 6, o); },
  Giraffe(g, o) { P(g, '#ffc64a', 'M-12 0L-10 -62H12L16 0Z'); for (const [x, y] of [[-5, -36], [6, -48], [7, -28]]) E(g, '#c0692a', x, y, 4.5, 5.5, x); coat(g, o.cloth, 32, 20, o, 16); const [a, b] = CLOTHS[o.cloth]; g.fillStyle = a; for (const y of [-19, -29, -39]) { g.beginPath(); g.roundRect(-17, y - 6, 35, 11, 5); g.fill(); S(g, b, 1.6, `M-14 ${y + 4}H15`); } S(g, '#c0692a', 4, 'M-7 -88V-101M9 -88V-101'); E(g, '#7a3c18', -7, -102, 4.5); E(g, '#7a3c18', 9, -102, 4.5); P(g, '#ffc64a', 'M-15 -84Q-34 -94 -32 -79Q-26 -72 -14 -76ZM17 -84Q36 -94 34 -79Q28 -72 16 -76Z'); P(g, '#ffc64a', 'M-16 -80Q-14 -93 1 -93Q17 -93 18 -80L14 -52H-12Z'); E(g, '#ffe2a3', 1, -54, 16, 11); E(g, '#c0692a', -4, -87, 5, 3); eyes(g, -9, 11, -76, 6, o); E(g, '#7a3c18', -5, -58, 2); E(g, '#7a3c18', 7, -58, 2); mouth(g, 1, -52, 6, o); },
  Flamingo(g, o) { coat(g, o.cloth, 34, 28, o); S(g, '#ff6f91', 13, 'M2 -26C-20 -44 22 -56 4 -78'); S(g, '#ff93ad', 4, 'M-2 -30C-20 -46 18 -56 2 -76'); E(g, '#ff6f91', 0, -82, 16, 14); P(g, '#ffd9df', 'M-10 -86Q-34 -84 -34 -66Q-32 -56 -27 -62Q-26 -72 -8 -74Z'); P(g, INK, 'M-33 -72Q-36 -60 -31 -56Q-25 -58 -27 -66Z'); P(g, '#ff476f', 'M4 -95Q12 -108 16 -96Q26 -102 20 -89Z'); eyes(g, -5, 7, -86, 5.5, o); if (o.happy) E(g, '#ff476f', 9, -77, 4, 2.6); },
  Rhino(g, o) { coat(g, o.cloth, 44, 34, o, 20); P(g, '#fff', 'M-13 -34H13L0 -14Z'); P(g, THREAD[0], 'M0 -29L-13 -36V-21ZM0 -29L13 -36V-21Z'); E(g, '#8d9bb8', -26, -78, 8, 12, -.5); E(g, '#8d9bb8', 26, -78, 8, 12, .5); E(g, '#e9a3b4', -26, -77, 4, 7, -.5); E(g, '#e9a3b4', 26, -77, 4, 7, .5); E(g, '#9facc8', 0, -62, 27, 23); E(g, '#b9c4da', 0, -45, 23, 14); P(g, '#fff3d6', 'M-9 -54Q-4 -72 3 -84Q6 -66 9 -54Q0 -49 -9 -54Z'); P(g, '#fff3d6', 'M-4 -76Q0 -84 1 -90Q5 -82 5 -76Z'); eyes(g, -17, 17, -66, 5.5, o); E(g, '#66738f', -10, -45, 2.6); E(g, '#66738f', 10, -45, 2.6); mouth(g, 0, -40, 8, o); if (o.happy) { E(g, INK, 0, -89, 20, 4); P(g, INK, 'M-12 -90V-108H12V-90Z'); g.fillStyle = THREAD[0]; g.fillRect(-12, -97, 24, 4); } },
  Sheep(g, o) { coat(g, o.cloth, 38, 32, o); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; E(g, '#fffaf0', Math.cos(a) * 21, -58 + Math.sin(a) * 20, 12); } E(g, '#fffaf0', 0, -58, 24); P(g, '#4a4158', 'M-16 -64Q-40 -72 -38 -58Q-30 -50 -15 -56ZM16 -64Q40 -72 38 -58Q30 -50 15 -56Z'); P(g, '#4a4158', 'M-15 -66Q0 -74 15 -66Q18 -40 0 -34Q-18 -40 -15 -66Z'); eyes(g, -7, 7, -58, 5.5, o); mouth(g, 0, -44, 5, o, '#fff'); for (const x of [-8, 0, 8]) E(g, '#fffaf0', x, -74, 8); if (o.happy) { P(g, '#8a8fa8', 'M-26 -72L-22 -100L-6 -82H6L22 -100L26 -72Q0 -86 -26 -72Z'); P(g, '#ffb3c4', 'M-20 -80L-19 -91L-12 -83ZM20 -80L19 -91L12 -83Z'); } },
  Emperor(g, o) { E(g, INK, 0, -46, 31, 44); coat(g, o.cloth, 38, 36, o); P(g, '#ffc21f', 'M-38 0Q-38 -28 -13 -36L-6 -36Q-26 -24 -26 0Z'); P(g, '#ffc21f', 'M38 0Q38 -28 13 -36L6 -36Q26 -24 26 0Z'); P(g, '#fbf6ea', 'M-17 -70Q-12 -80 0 -72Q12 -80 17 -70Q20 -46 0 -40Q-20 -46 -17 -70Z'); E(g, '#ffb52e', -23, -54, 5, 9, .2); E(g, '#ffb52e', 23, -54, 5, 9, -.2); eyes(g, -8, 8, -66, 5.5, o, '#dfe8ff'); P(g, '#ff8a1f', o.happy ? 'M-8 -58Q0 -64 8 -58L0 -46Z' : 'M-8 -58Q0 -63 8 -58Q0 -51 -8 -58Z'); P(g, '#ffc21f', 'M-18 -84L-22 -106L-10 -96L0 -110L10 -96L22 -106L18 -84Z'); P(g, '#d98e00', 'M-18 -84L-19 -89H19L18 -84Z'); E(g, THREAD[0], 0, -96, 3.5); E(g, THREAD[2], -12, -92, 2.5); E(g, THREAD[2], 12, -92, 2.5); },
  jar(g, o) { const n = Math.min(70, o.count / 3 | 0); E(g, '#0a3b3a55', 2, 0, 38, 6); g.save(); g.beginPath(); g.roundRect(-34, -82, 68, 82, 12); g.fillStyle = '#e4fbf6'; g.fill(); g.clip(); for (let i = 0; i < n; i++) { const r = i / 7 | 0, c = i % 7; g.save(); g.translate(-29 + c * 9.6 + (r % 2) * 3 - 1, -5 - r * 7.4 + Math.sin(i * 5) * 1.5); g.rotate(i * 2.3); g.scale(14, 14); shape(g, i * 7 % 6, .4); g.fillStyle = THREAD[i * 7 % 6]; g.fill(); g.lineWidth = .06; g.strokeStyle = DARK[i * 7 % 6]; g.stroke(); g.restore(); } g.restore(); S(g, '#ffffff', 3, 'M-26 -70V-22'); S(g, '#5fb9ac', 3, 'M-34 -70V-12Q-34 0 -22 0H22Q34 0 34 -12V-70Q34 -82 22 -82H-22Q-34 -82 -34 -70'); g.fillStyle = THREAD[0]; g.beginPath(); g.roundRect(-30, -97, 60, 16, 4); g.fill(); g.fillStyle = DARK[0]; g.fillRect(-30, -86, 60, 5); },
};
export function customer(g, who, o) { g.save(); const b = Math.sin(o.t * (o.happy ? 9 : 1.8)) * (o.happy ? 3 : .8); g.translate(0, o.happy ? -Math.abs(b) : 0); g.scale(1, 1 + (o.happy ? 0 : b * .006)); folk[who](g, o); g.restore(); }

export function webster(g, o) { // the tailor, around 0,0; about 90 wide
  const { t, happy, sad } = o, sway = Math.sin(t * 1.7) * 2, up = happy ? 1 : 0; g.lineCap = 'round';
  const leg = (s, i) => { const y = -8 + i * 7, lift = up * (14 + Math.sin(t * 14 + i * 2 + s) * 5), kx = s * (31 + (i % 2) * 3), ky = y - 14 + i * 7 - lift * .6, fx = s * (38 - i * 3 + (i === 0 ? 2 : 0)), fy = y + 9 + i * 6 - lift + Math.sin(t * 2 + i + s) * 1.4; S(g, '#3f1d63', 5.5, `M${s * 14} ${y}Q${kx} ${ky} ${fx} ${fy}`); S(g, '#8b52c9', 2, `M${s * 16} ${y - 1}Q${kx} ${ky - 1.5} ${fx} ${fy - 1}`); E(g, '#ffc21f', fx, fy, 3.4); return [fx, fy]; };
  let hand; for (let i = 3; i >= 0; i--) { leg(-1, i); const q = leg(1, i); if (!i) hand = q; }
  let d = ''; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, q = i % 2 ? 22 : 26; d += `${i ? 'L' : 'M'}${(Math.cos(a) * q * 1.04).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; } P(g, '#6b34a8', d + 'Z'); E(g, '#8b52c9', -5, -7, 15, 12); E(g, '#6b34a8', -2, -2, 17, 14);
  S(g, '#d18e00', 6.5, 'M-20 13Q0 25 20 13'); S(g, '#ffc21f', 5, 'M-20 12Q0 24 20 12M-8 18L-11 34'); S(g, INK, 1, 'M-15 14l-1 3M-8 16.500l-1 3M0 17v3M8 16.500l1 3M15 14l1 3M-11 24l3 .7M-12 29l3 .7');
  E(g, '#fff', -9, -4, 9); E(g, '#fff', 9, -4, 9); eyes(g, -9, 9, -4, 8, o); g.strokeStyle = INK; g.lineWidth = 2.2; for (const x of [-9, 9]) { g.beginPath(); g.arc(x, -4, 9.4, 0, TAU); g.stroke(); } S(g, INK, 2.2, 'M-1 -5h2'); E(g, INK, -12, -18, 2.2); E(g, INK, 12, -18, 2.2); E(g, INK, -5, -20, 1.7); E(g, INK, 5, -20, 1.7);
  mouth(g, 0, 8, 4.500, { happy, sad }); const [hx, hy] = hand; g.save(); g.translate(hx, hy); g.rotate(.5 + sway * .05); S(g, '#e9eefc', 2.2, 'M0 8V-17'); S(g, THREAD[0], 1.4, 'M0 -15Q10 -8 4 2Q-2 10 6 16'); g.restore();
}
export function gold(on) { return `<svg viewBox="0 0 40 40" aria-hidden="true">${on ? '<circle cx="20" cy="22" r="16" fill="#a96d00"/><circle cx="20" cy="19.500" r="16" fill="#ffc21f"/><circle cx="20" cy="20" r="11" fill="#e39c00"/><circle cx="20" cy="21" r="10.500" fill="#ffd354"/><g stroke="#1d2350" stroke-width="2.600" stroke-linecap="round"><path d="M16.500 17.500l7 7M23.500 17.500l-7 7"/></g>' : '<circle cx="20" cy="20" r="15" fill="none" stroke="#1d235066" stroke-width="2.500" stroke-dasharray="5 4"/><path d="M13 20h14" stroke="#1d235066" stroke-width="2.500" stroke-linecap="round"/>'}</svg>`; }
