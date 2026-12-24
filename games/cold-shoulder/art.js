/* Everything you see on the ice. One world unit is one puffin ring. */
export const INK = '#2a1a52', RING = { p: '#ff4b3e', s: '#2b7bff', w: '#00a58a', b: '#a9622b', hug: '#ff8fc0', earth: '#2a1a52' };
const T = Math.PI * 2, { sin, cos, max, min, abs, hypot } = Math;
export const rnd = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const el = (g, x, y, a, b, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, T); if (fill) { g.fillStyle = fill; g.fill(); } };
const line = (g, w, c, ...pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };

/* ---------- The still parts, painted once per level ---------- */
function floe(g, [x, y, w, h, r = 1], seed, grow = 0) {
  const pts = [], P = 2 * (w + h) - 8 * r + T * r, n = Math.round(P / .55); x -= grow; y -= grow; w += 2 * grow; h += 2 * grow; r += grow;
  const cs = [[x + w - r, y + r, -T / 4], [x + w - r, y + h - r, 0], [x + r, y + h - r, T / 4], [x + r, y + r, T / 2]], sides = [h - 2 * r, w - 2 * r, h - 2 * r, w - 2 * r], out = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  cs.forEach(([cx, cy, a], i) => { const k = max(3, Math.round(r / .3)); for (let j = 0; j <= k; j++) { const q = a + j / k * T / 4; pts.push([cx + r * cos(q), cy + r * sin(q)]); } const e = pts.at(-1), m = Math.floor(sides[i] / .6); for (let j = 1; j < m; j++) pts.push([e[0] + out[i][0] * sides[i] * j / m, e[1] + out[i][1] * sides[i] * j / m]); });
  pts.forEach((p, i) => { p[0] += (rnd(seed + i * 2.3) - .5) * .13; p[1] += (rnd(seed + i * 5.1 + 9) - .5) * .13; });
  g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? g.quadraticCurveTo(p[0], p[1], mx, my) : g.moveTo(mx, my); }); const p = pts[0], q = pts[1]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); g.closePath();
}
export function background(g, L, x0, y0, x1, y1) {
  const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, '#ffb067'); s.addColorStop(.55, '#ff8061'); s.addColorStop(1, '#ee5277'); g.fillStyle = s; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.lineCap = g.lineJoin = 'round';
  const n = Math.round((x1 - x0) * (y1 - y0) / 1.6); for (let i = 0; i < n; i++) { const x = x0 + rnd(i) * (x1 - x0), y = y0 + rnd(i + 500) * (y1 - y0), w = .2 + rnd(i + 90) * .7; g.globalAlpha = .5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - .09, x + w, y); g.lineWidth = .06; g.strokeStyle = i % 4 ? '#ffc58d' : '#d63f73'; g.stroke(); } g.globalAlpha = 1;
  /* little floes and bergs, only out at sea */
  for (let i = 0; i < 46; i++) { const x = x0 + rnd(i + 31) * (x1 - x0), y = y0 + rnd(i + 77) * (y1 - y0), r = .25 + rnd(i + 5) * .5; if (L.ice.some(([X, Y, w, h]) => x > X - r - .7 && x < X + w + r + .7 && y > Y - r - .7 && y < Y + h + r + .9)) continue;
    if (r > .6) { const b = r * 1.9; el(g, x, y + b * .32, b * .8, b * .2, '#d8456f66'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - b * .7, y + b * .3); g.lineTo(x - b * .4, y - b * .4); g.lineTo(x - b * .05, y - b * .15); g.lineTo(x + b * .2, y - b * .8); g.lineTo(x + b * .7, y + b * .3); g.fill(); g.fillStyle = '#a893e6'; g.beginPath(); g.moveTo(x + b * .2, y - b * .8); g.lineTo(x + b * .7, y + b * .3); g.lineTo(x + b * .15, y + b * .3); g.lineTo(x + b * .3, y - b * .1); g.fill(); }
    else { floe(g, [x - r, y - r * .6 + .1, r * 2, r * 1.2, r * .5], i); g.fillStyle = '#a893e6'; g.fill(); floe(g, [x - r, y - r * .6, r * 2, r * 1.2, r * .5], i); g.fillStyle = '#fff'; g.fill(); } }
  L.ice.forEach((q, i) => { floe(g, [q[0], q[1] + .3, q[2], q[3], q[4]], i * 40, .22); g.fillStyle = '#ffd3a3'; g.fill(); });
  L.ice.forEach((q, i) => { floe(g, [q[0], q[1] + .3, q[2], q[3], q[4]], i * 40, .05); g.fillStyle = '#8f79d8'; g.fill(); floe(g, [q[0], q[1] + .14, q[2], q[3], q[4]], i * 40, .05); g.fillStyle = '#b9a8ee'; g.fill(); });
  L.ice.forEach((q, i) => { floe(g, q, i * 40, .05); g.save(); g.clip(); const c = g.createLinearGradient(q[0], q[1], q[0] + q[2], q[1] + q[3]); c.addColorStop(0, '#fff'); c.addColorStop(1, '#e6e1ff'); g.fillStyle = c; g.fillRect(q[0] - 1, q[1] - 1, q[2] + 2, q[3] + 2);
    for (let k = 0; k < q[2] * q[3] * .5; k++) { const x = q[0] + rnd(k + i * 9 + 3) * q[2], y = q[1] + rnd(k + 200) * q[3], a = rnd(k + 60) * .9 - 1.2, l = .3 + rnd(k + 14) * 1.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * l * .5 + .1, y + sin(a) * l * .5, x + cos(a) * l, y + sin(a) * l); g.lineWidth = .035; g.strokeStyle = k % 3 ? '#cfc6f7' : '#fff'; g.stroke(); } g.restore(); });
  for (const [x, y, r] of L.rugs || []) { el(g, x + .06, y + .09, r + .1, r + .1, '#c4b6f2'); for (let i = 0; i < r * 34; i++) { const a = i / (r * 34) * T; line(g, .05, '#5a35c9', x + cos(a) * r, y + sin(a) * r, x + cos(a) * (r + .13), y + sin(a) * (r + .13)); } ['#5a35c9', '#ffd23f', '#5a35c9', '#8f6bf0'].forEach((c, i) => el(g, x, y, r * [1, .86, .76, .5][i], r * [1, .86, .76, .5][i], c)); }
  for (const [x, y, w, h, v] of L.cracks || []) {
    g.save(); g.beginPath(); L.ice.forEach(q => g.rect(q[0] - .2, q[1] - .2, q[2] + .4, q[3] + .5)); g.clip(); const up = [], dn = [], k = Math.round(w / .4); for (let i = 0; i <= k; i++) { up.push([x + w * i / k, y + (rnd(i + x) - .5) * .22]); dn.push([x + w * (k - i) / k, y + h + (rnd(i + 40 + x) - .5) * .22]); }
    const path = (o, p) => { g.beginPath(); [...up.map(q => [q[0], q[1] + o]), ...dn].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = p; g.fill(); }; path(0, '#8f79d8'); path(.24, '#f0607a'); line(g, .05, '#ffb58d', x + w * .4, y + h * .6, x + w * .58, y + h * .6); line(g, .05, '#ffb58d', x + w * .5, y + h * .78, x + w * .75, y + h * .78); g.restore();
    const ice = L.ice.find(q => x < q[0] + q[2] && x + w > q[0]), sx = ice[0] + ice[2] - .42, sy = y + h + .62; line(g, .1, INK, sx, sy, sx, sy + .65); el(g, sx, sy, .4, .4, '#fff'); el(g, sx, sy, .35, .35, '#2458e6'); g.fillStyle = '#fff'; g.font = '400 .46px "Bagel Fat One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(v, sx, sy + .17);
  }
  for (const [x, y, w, h] of L.block || []) { floe(g, [x + .22, y + .3, w, h, .4], 5, .05); g.fillStyle = '#c4b6f2'; g.fill(); floe(g, [x, y, w, h, .45], 8, .03); g.fillStyle = '#8f79d8'; g.fill(); floe(g, [x, y - .28, w, h - .05, .45], 8, .03); g.fillStyle = '#cbbff7'; g.fill(); floe(g, [x, y - .28, w - .16, h - .2, .42], 8); g.fillStyle = '#fff'; g.fill(); }
  if (!L.block) for (const w of L.walls || []) { line(g, .42, '#c4b6f2', w[0] + .12, w[1] + .2, w[2] + .12, w[3] + .2); line(g, .4, '#ffc21a', ...w); g.setLineDash([.32, .5]); g.lineCap = 'butt'; line(g, .4, INK, ...w); g.setLineDash([]); g.lineCap = 'round'; const v = w[0] === w[2]; line(g, .07, '#ffffff99', w[0] - (v ? .1 : 0), w[1] - (v ? 0 : .1), w[2] - (v ? .1 : 0), w[3] - (v ? 0 : .1)); }
  for (const [x, y, r = 1] of L.tubs || []) { el(g, x + .22, y + .28, r * 1.04, r * 1.04, '#c4b6f2'); el(g, x, y, r, r, '#7b3f1d'); for (let i = 0; i < 22; i++) { const a = i / 22 * T; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .97, a + .02, a + T / 22 - .02); g.fillStyle = i % 2 ? '#c97a3d' : '#b86a30'; g.fill(); } el(g, x, y, r * .8, r * .8, '#7b3f1d'); el(g, x, y, r * .77, r * .77, '#0e8fae'); el(g, x + .03, y + .06, r * .72, r * .7, '#35c6d8'); }
}

/* ---------- Animals ---------- */
const eyes = (g, x, y, r, mood, wide = 1) => {
  for (const s of [-1, 1]) { const X = s * x; if (mood === 'ouch') { line(g, r * .55, INK, X - s * r, y - r, X + s * r * .7, y, X - s * r, y + r); continue; }
    if (mood === 'happy' || mood === 'sleep') { g.beginPath(); g.arc(X, y + (mood === 'happy' ? r * .5 : -r * .3), r * 1.05, mood === 'happy' ? T / 2 : 0, mood === 'happy' ? T : T / 2); g.lineWidth = r * .55; g.strokeStyle = INK; g.stroke(); continue; }
    const k = mood === 'whee' ? 1.35 : 1; if (wide) el(g, X, y, r * 1.5 * k, r * 1.6 * k, '#fff'); el(g, X, y, r * k * (wide ? .85 : 1), r * k * (wide ? .95 : 1.1), INK); el(g, X - r * .28, y - r * .4, r * .34, r * .34, '#fff'); }
};
function wear(g, goal, R, y) {
  if (goal === 'tub') { g.beginPath(); g.arc(0, y, R * 1.06, T * .52, T * .98); g.quadraticCurveTo(0, y - R * .5, -R * 1.05, y - R * .12); g.fillStyle = '#ffd21f'; g.fill(); for (const [a, b] of [[-.55, -.5], [0, -.78], [.55, -.5]]) el(g, a * R, y + b * R, R * .13, R * .13, '#fff'); g.beginPath(); g.moveTo(-R * 1.05, y - R * .14); g.quadraticCurveTo(0, y - R * .55, R * 1.05, y - R * .14); g.lineWidth = R * .16; g.strokeStyle = '#f0a400'; g.stroke(); }
  if (goal === 'nap') { g.beginPath(); g.moveTo(-R, y - R * .3); g.quadraticCurveTo(-R * .5, y - R * 1.6, R * .5, y - R * 1.45); g.quadraticCurveTo(R * 1.5, y - R * 1.2, R * 1.45, y - R * .2); g.quadraticCurveTo(R * 1.1, y - R * .8, R * .95, y - R * .3); g.quadraticCurveTo(0, y - R * .8, -R, y - R * .3); g.fillStyle = '#7a4df0'; g.fill(); g.beginPath(); g.moveTo(-R, y - R * .25); g.quadraticCurveTo(0, y - R * .75, R, y - R * .25); g.lineWidth = R * .24; g.strokeStyle = '#fff'; g.stroke(); el(g, R * 1.45, y - R * .1, R * .24, R * .24, '#fff'); }
  if (goal === 'swim') { g.beginPath(); g.moveTo(-R, y - R * .1); g.quadraticCurveTo(0, y - R * .5, R, y - R * .1); g.lineWidth = R * .13; g.strokeStyle = '#ff2f7d'; g.stroke(); }
}
const goggles = (g, x, y, r) => { for (const s of [-1, 1]) { el(g, s * x, y, r * 1.9, r * 1.8, '#ff2f7d'); el(g, s * x, y, r * 1.45, r * 1.35, '#c9f6ff'); } line(g, r * .7, '#ff2f7d', -x * .35, y, x * .35, y); };
function face(g, b, mood) {
  const swim = b.goal === 'swim';
  if (b.k === 'p') {
    const y = -.3, R = .43; el(g, 0, y, R, R * .98, '#241a3d'); for (const s of [-1, 1]) el(g, s * .2, y + .03, .23, .31, '#fff', s * .3);
    wear(g, b.goal, R, y); if (swim) goggles(g, .19, y - .02, .085); eyes(g, .19, y - .02, .075, mood, 0);
    g.beginPath(); g.moveTo(-.18, y + .16); g.quadraticCurveTo(0, y - .22, .18, y + .16); g.quadraticCurveTo(.1, y + .36, 0, y + .44); g.quadraticCurveTo(-.1, y + .36, -.18, y + .16); g.fillStyle = '#ff6a13'; g.fill(); g.beginPath(); g.moveTo(-.17, y + .13); g.quadraticCurveTo(0, y - .22, .17, y + .13); g.quadraticCurveTo(0, y - .02, -.17, y + .13); g.fillStyle = '#3d4d80'; g.fill(); g.beginPath(); g.moveTo(-.165, y + .17); g.quadraticCurveTo(0, y + .02, .165, y + .17); g.lineWidth = .045; g.strokeStyle = '#ffd23f'; g.stroke(); line(g, .025, '#b83a08', -.1, y + .28, 0, y + .24, .1, y + .28);
    if (mood === 'whee') el(g, 0, y + .36, .06, .08, '#8c1f3c');
  } else if (b.k === 's') {
    const y = -.28, R = .47; el(g, 0, y, R, R * .92, '#93a4c4'); el(g, -.16, y - .22, .12, .06, '#b4c2dc', -.5); wear(g, b.goal, R, y); if (swim) goggles(g, .22, y - .03, .1); eyes(g, .22, y - .03, .1, mood, 0);
    for (const s of [-1, 1]) { el(g, s * .11, y + .19, .15, .12, '#e9eefa'); for (const k of [-.03, .05]) line(g, .018, '#5b6b90', s * .17, y + .2 + k, s * .42, y + .17 + k * 2.4); } el(g, 0, y + .11, .08, .055, INK); if (mood === 'whee' || mood === 'happy') el(g, 0, y + .32, .07, .06, '#c2355f');
  } else {
    const y = -.24, R = .5; el(g, 0, y, R * 1.04, R * .92, '#a85f4c'); el(g, -.18, y - .26, .14, .06, '#c57f68', -.4); wear(g, b.goal, R, y); if (swim) goggles(g, .2, y - .08, .07); eyes(g, .2, y - .08, .065, mood); for (const s of [-1, 1]) { if (mood === '' || mood === 'whee') line(g, .045, '#7c4033', s * .11, y - .2, s * .28, y - .23); g.beginPath(); g.moveTo(s * .07, y + .26); g.lineTo(s * .22, y + .26); g.quadraticCurveTo(s * .22, y + .52, s * .13, y + .68); g.quadraticCurveTo(s * .05, y + .5, s * .07, y + .26); g.fillStyle = '#fffdf0'; g.fill(); }
    for (const s of [-1, 1]) { el(g, s * .16, y + .2, .23, .17, '#e0a88f'); for (const [a, c] of [[.1, .16], [.2, .13], [.27, .2], [.15, .25]]) el(g, s * a, y + c, .016, .016, '#7c4033'); } el(g, 0, y + .08, .1, .07, INK);
  }
}
const BODY = { p: ['#241a3d', '#fff', '#241a3d', '#ff7a1a'], s: ['#93a4c4', '#d3dcee', '#7f91b5', '#7f91b5'], w: ['#a85f4c', '#c98771', '#93503f', '#93503f'] };
export function animal(g, b, o = {}) {
  const { mood = '', t = 0, tub, squash = 0, sq = 0 } = o, [skin, belly, arm, foot] = BODY[b.k], hug = b.hug, flap = mood === 'whee' ? sin(t * 22 + b.i) * .16 : 0;
  g.save(); g.scale(b.r, b.r); if (squash) { g.rotate(sq); g.scale(1 - squash, 1 + squash * .8); g.rotate(-sq); }
  if (tub) { el(g, 0, .3, .62, .3, '#d6fbff88'); el(g, 0, .15, .5, .42, skin); face(g, b, 'happy'); g.restore(); return; }
  const c = hug ? RING.hug : RING[b.k];
  if (hug) { g.fillStyle = '#e8619f'; for (let i = 0; i < 18; i++) { const a = i / 18 * T; el(g, cos(a) * .85 + .02, sin(a) * .85 + .03, .17, .17, '#e8619f'); } for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * T; el(g, cos(a) * .82, sin(a) * .82, .165, .165, i % 2 ? '#ffa5cd' : c); } }
  else { el(g, 0, 0, 1, 1, c); el(g, .05, .07, .97, .95, '#00000022'); el(g, -.02, -.03, .95, .94, c); g.lineWidth = .3; g.lineCap = 'butt'; g.strokeStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, .81, i * T / 4 + .5, i * T / 4 + 1.05); g.stroke(); } g.lineCap = 'round'; g.beginPath(); g.arc(-.02, -.03, .86, T * .55, T * .72); g.lineWidth = .06; g.strokeStyle = '#ffffffcc'; g.stroke(); }
  el(g, 0, 0, .63, .63, hug ? '#c94a86' : '#00000030'); el(g, .02, .04, .6, .59, '#b9a8ee');
  for (const s of [-1, 1]) { el(g, s * .24, .74, b.k === 'p' ? .17 : .22, b.k === 'p' ? .1 : .13, foot, s * .35); if (hug) { g.save(); g.translate(s * .5, .02); g.rotate(s * (-.55 + sin(t * 5 + b.i) * .1 + flap)); el(g, s * .3, 0, .36, .13, arm); el(g, s * .58, 0, .11, .12, '#ffd9ea'); g.restore(); } else { g.save(); g.translate(s * .5, .1); g.rotate(s * (mood === 'whee' ? -.7 + flap : .75)); el(g, s * .22, 0, .3, .12, arm); g.restore(); } }
  el(g, 0, .2, .55, .52, skin); el(g, 0, .3, .4, .4, belly); if (b.k === 'w') for (const y of [.42, .54]) { g.beginPath(); g.arc(0, y - .3, .34, .5, T / 2 - .5); g.lineWidth = .03; g.strokeStyle = '#a85f4c'; g.stroke(); } if (b.k === 's') for (const [x, y] of [[-.42, .3], [.44, .18], [.38, .42]]) el(g, x, y, .06, .05, '#6d7fa6');
  if (hug) { g.save(); g.translate(0, .32); g.scale(.2, .2); g.beginPath(); g.moveTo(0, .8); g.bezierCurveTo(-1.6, -.4, -.8, -1.4, 0, -.5); g.bezierCurveTo(.8, -1.4, 1.6, -.4, 0, .8); g.fillStyle = '#ff2f7d'; g.fill(); g.restore(); }
  face(g, b, mood); g.restore();
}
export function barrel(g, r = .6, turn = 0) { g.save(); g.scale(r, r); g.rotate(turn); el(g, 0, 0, 1, 1, '#5b3014'); el(g, 0, 0, .9, .9, '#c07a38'); for (const x of [-.45, 0, .45]) line(g, .05, '#8f5320', x, -.8 * (1 - abs(x) * .3), x, .8 * (1 - abs(x) * .3)); g.beginPath(); g.arc(0, 0, .82, 0, T); g.lineWidth = .1; g.strokeStyle = '#6f7a95'; g.stroke(); g.translate(0, .02); g.scale(.55, .55); fish(g, '#e9f7ff', '#8fb7d9'); g.restore(); }
export function fish(g, c = '#00a58a', d = '#04705f') { g.beginPath(); g.moveTo(-.8, 0); g.quadraticCurveTo(-.2, -.6, .45, -.05); g.lineTo(.85, -.38); g.quadraticCurveTo(.7, 0, .85, .38); g.lineTo(.45, .05); g.quadraticCurveTo(-.2, .6, -.8, 0); g.fillStyle = c; g.fill(); g.beginPath(); g.arc(-.6, 0, .3, -.8, .8); g.lineWidth = .07; g.strokeStyle = d; g.stroke(); el(g, -.52, -.09, .07, .07, INK); }
export const shadow = (g, b, lift = 0) => { g.save(); g.translate(b.x + .18 * b.r + lift, b.y + .26 * b.r + lift * 1.4); el(g, 0, 0, b.r * 1.02, b.r * 1.02, '#7f66d455'); g.restore(); };
export function sling(g, b, back, deg) { /* two posts beside the animal, with the rubber behind it */
  const a = deg * Math.PI / 180, nx = -sin(a), ny = cos(a), R = b.r + .2, dx = cos(a), dy = sin(a), post = s => [b.x + nx * R * s + dx * .12, b.y + ny * R * s + dy * .12], [p, q] = [post(-1), post(1)];
  return { rubber() { const e = b.r + back; g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(b.x - nx * b.r * 1.1 - dx * e * .6, b.y - ny * b.r * 1.1 - dy * e * .6, b.x - dx * (e + .04), b.y - dy * (e + .04)); g.quadraticCurveTo(b.x + nx * b.r * 1.1 - dx * e * .6, b.y + ny * b.r * 1.1 - dy * e * .6, ...q); g.lineWidth = .13; g.strokeStyle = '#7a2b10'; g.stroke(); }, posts() { for (const [x, y] of [p, q]) { el(g, x + .1, y + .14, .17, .17, '#7f66d455'); el(g, x, y, .17, .17, '#7a4320'); el(g, x - .02, y - .03, .12, .12, '#d08a4a'); } } };
}
export function arrow(g, x, y, dx, dy, w, c, edge) { const l = hypot(dx, dy); if (l < .05) return; const ux = dx / l, uy = dy / l, h = min(l * .6, w * 1.1 + .12), s = l - h, k = w * .95 + .06; g.beginPath(); for (const [a, b] of [[0, w / 2], [s, w / 2], [s, k], [l, 0], [s, -k], [s, -w / 2], [0, -w / 2]]) g.lineTo(x + ux * a - uy * b, y + uy * a + ux * b); g.closePath(); if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = '#fff'; g.stroke(); } g.fillStyle = c; g.fill(); }
export const dot = el;
