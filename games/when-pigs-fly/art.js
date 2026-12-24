/* Everything that is drawn. World metres with y up go in; the canvas is set up so that y points down, so every height is drawn at -y. */
export const INK = '#17324d', RED = '#e63b2e', PINK = '#ffa3b8', SUN = '#ffd42e';
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
function dice(seed) { let q = seed * 9301 + 49297; return (a = 0, b = 1) => { q = (q * 16807 + 11) % 2147483647; return a + q / 2147483647 * (b - a); }; }
const poly = (c, p, f) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
const ball = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); };
const oval = (c, x, y, a, b, f, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fillStyle = f; c.fill(); };
const box = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };

/* ---------- Sky, clouds and far hills. cam: {x, y, w, h} centre and half size in metres, y up ---------- */
let skyC, skyH, skyG;
export function sky(c, W, H, cam, land, t) {
  if (skyC !== c || skyH !== H) { skyC = c; skyH = H; skyG = c.createLinearGradient(0, 0, 0, H); skyG.addColorStop(0, '#2f9be6'); skyG.addColorStop(.55, '#86d3f5'); skyG.addColorStop(1, '#e4f6ee'); }
  c.fillStyle = skyG; c.fillRect(0, 0, W, H);
  const u = clamp(Math.max(W, H * 1.2) / 100, 3, 8), lift = cam.y * .16 * u * .5, wrap = (x, L) => ((x % L) + L) % L;
  for (const [x, y, s, p] of [[10, 20, 1, .12], [62, 34, .7, .08], [105, 14, 1.25, .15], [150, 40, .62, .07], [196, 16, .85, .1]]) cloud(c, wrap(x * u * 1.1 - cam.x * p * u * .5 - t * u * .15, Math.max(W + 60 * u, 175 * u)) - 22 * u, y / 100 * H + lift * .5, s * u * 9);
  const base = H * .74 + lift, far = (amp, f, p, y, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 48; i++) { const x = i / 48 * W, q = (x / u + cam.x * p) * f; c.lineTo(x, base + y * u - (Math.sin(q) + Math.sin(q * 2.3 + 1) * .45 + Math.sin(q * .37 + 2) * .9) * amp * u); } c.lineTo(W, H); c.fill(); };
  far(3.2, .06, .1, -4, '#9ed4de'); far(3, .075, .2, 1.5, '#7cc3b4'); far(2.6, .1, .34, 8, '#62b482');
}
export function cloud(c, x, y, s) {
  const puffs = [[-1.5, 0, .55], [-.8, -.4, .8], [.2, -.65, 1], [1.1, -.25, .78], [1.75, .05, .5]]; c.beginPath(); for (const [a, b, r] of puffs) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, 7); } c.rect(x - 1.5 * s, y - .1 * s, 3.25 * s, .65 * s); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.moveTo(x - 1.9 * s, y + .3 * s); c.quadraticCurveTo(x - .2 * s, y - .15 * s, x + 2.1 * s, y + .3 * s); c.quadraticCurveTo(x + 1.9 * s, y + .56 * s, x + 1.6 * s, y + .55 * s); c.lineTo(x - 1.6 * s, y + .55 * s); c.fillStyle = '#cfe6f7'; c.fill();
}

/* ---------- The patchwork of fields: rows of cells that follow the ground and grow towards the viewer ---------- */
const FIELDS = ['#f9d423', '#5fbf4d', '#a9d84e', '#3fa34f', '#f2b632', '#83cc4a', '#d9e06a', '#4db35a'], DARK = '#8a4a2f';
export function Ground(L, land, seed) {
  const r = dice(seed + 3), depth = [0, 7, 19, 40, 80, 170], from = land.from - 160, to = land.end + 160, cells = [], hedges = [];
  const at = (x, d) => [x - d * .55 + Math.sin(x * .02 + d) * d * .06, -land.h(x) * Math.exp(-d / 130) + d * (1 + .1 * Math.sin(x * .017 + d * .2))];
  for (let i = 0; i < 5; i++) {
    const d0 = depth[i], d1 = depth[i + 1], cut = [from]; const forced = i ? [] : (L.lifts || []).filter(q => q.w > 0).flatMap(q => [q.x - q.r * .75, q.x + q.r * .75]).concat(L.free ? [] : L.field).sort((a, b) => a - b);
    while (cut.at(-1) < to) { const x = cut.at(-1), want = x + r(26, 48) * (1 + i * .35), stop = forced.find(q => q > x + 1); cut.push(stop && want > stop - 12 ? stop : want); }
    let last = -1; for (let k = 0; k < cut.length - 1; k++) {
      const a = cut[k], b = cut[k + 1], m = (a + b) / 2, warm = !i && (L.lifts || []).some(q => q.w > 0 && Math.abs(m - q.x) < q.r * .75), mown = !i && !L.free && m > L.field[0] && m < L.field[1]; let col; do col = Math.floor(r(0, FIELDS.length)); while (col === last); last = col;
      const n = Math.max(3, Math.ceil((b - a) / 5)), p = new Path2D(), rows = new Path2D(); for (let q = 0; q <= n; q++) { const [x, y] = at(mix(a, b, q / n), d0); q ? p.lineTo(x, y) : p.moveTo(x, y); } for (let q = n; q >= 0; q--) p.lineTo(...at(mix(a, b, q / n), d1)); p.closePath();
      const kind = mown ? 3 : warm ? 1 : Math.floor(r(0, 3)), gap = (warm ? 2.6 : 3.4) * (1 + i * .6); if (kind === 1 || kind === 3) for (let x = a + gap; x < b - 1; x += gap) { rows.moveTo(...at(x, d0)); rows.lineTo(...at(x, (d0 + d1) / 2)); rows.lineTo(...at(x, d1)); } if (kind === 2) for (let q = 1; q < 5; q++) for (let e = 0; e <= n; e++) { const v = at(mix(a, b, e / n), mix(d0, d1, q / 5)); e ? rows.lineTo(...v) : rows.moveTo(...v); }
      cells.push({ a: a - d1, b: b + d1, p, rows: kind ? rows : null, w: gap * (kind === 3 ? 1 : .3), ink: mown ? 'rgba(255,255,255,.16)' : warm ? 'rgba(60,20,10,.4)' : 'rgba(20,70,40,.17)', col: mown ? '#6fd05a' : warm ? DARK : FIELDS[col] });
      const h = new Path2D(); h.moveTo(...at(a, d0)); h.lineTo(...at(a, (d0 + d1) / 2)); h.lineTo(...at(a, d1)); if (i || r() < .4) hedges.push({ a: a - d1, b: a + d1, p: h, w: .7 + i * .45, dots: Array.from({ length: 5 }, (_, q) => [...at(a, mix(d0, d1, (q + r(.1, .9)) / 5)), (.5 + i * .42) * r(.8, 1.5)]) });
    }
    if (i) for (let a = from; a < to; a += 60) { const h = new Path2D(); for (let q = 0; q <= 12; q++) { const v = at(a + q * 5, d0); q ? h.lineTo(...v) : h.moveTo(...v); } hedges.push({ a: a - d1, b: a + 60, p: h, w: .5 + i * .45, dots: Array.from({ length: 6 }, () => [...at(a + r(0, 60), d0), (.45 + i * .42) * r(.8, 1.5)]) }); }
  }
  const lip = []; for (let a = from; a < to; a += 40) { const p = new Path2D(); for (let q = 0; q <= 16; q++) { const x = a + q * 2.5; q ? p.lineTo(x, -land.h(x) + .25) : p.moveTo(x, -land.h(x) + .25); } lip.push({ a, b: a + 40, p }); }
  const deep = -Math.min(...L.land.map(p => p[1])) + 170;
  return { draw(c, x0, x1) {
    box(c, x0, deep - 60, x1 - x0, 400, '#3fa34f'); c.lineCap = c.lineJoin = 'round';
    for (const q of cells) if (q.b > x0 && q.a < x1) { c.fillStyle = q.col; c.fill(q.p); c.strokeStyle = q.col; c.lineWidth = .3; c.stroke(q.p); if (q.rows) { c.strokeStyle = q.ink; c.lineWidth = q.w; c.lineCap = 'butt'; c.stroke(q.rows); c.lineCap = 'round'; } }
    for (const q of hedges) if (q.b > x0 && q.a < x1) { c.strokeStyle = '#1f7a48'; c.lineWidth = q.w; c.stroke(q.p); for (const [x, y, R] of q.dots) ball(c, x, y - R * .3, R, '#1f7a48'); for (const [x, y, R] of q.dots) ball(c, x - R * .25, y - R * .6, R * .55, '#37985a'); }
    c.strokeStyle = '#2c8a49'; c.lineWidth = .6; for (const q of lip) if (q.b > x0 && q.a < x1) c.stroke(q.p);
  } };
}
export function ponds(c, L, land, t) {
  for (const [a, b] of L.raft ? [[L.ponds[0][0], L.ponds[1][1]]] : L.ponds || []) {
    const top = Math.max(land.h(a), land.h(b)) > -1.5 ? .5 : 1, m = (a + b) / 2, d = Math.min(26, 7 + (b - a) * .1); c.beginPath(); c.moveTo(a, top); c.lineTo(b, top); c.bezierCurveTo(b + 6, d * .6, b - (b - a) * .2, d, m - 6, d); c.bezierCurveTo(a, d, a - 14, d * .5, a, top); c.fillStyle = '#2f8fe0'; c.fill(); c.save(); c.clip();
    box(c, a - 20, top, b - a + 40, 1.6, '#8fd6f7'); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .28; c.beginPath(); for (let x = a + 3, i = 0; x < b; x += 5.3, i++) { const y = top + 3 + i * 7 % 5 * d * .17, q = Math.sin(t * .8 + i) * 1.2; c.moveTo(x + q, y); c.quadraticCurveTo(x + q + 1.3, y - .7, x + q + 2.6, y); } c.stroke(); c.restore();
  }
}

/* ---------- What stands on the land. Each one is drawn with its foot at 0,0 ---------- */
const leaf = (c, x, y, r) => { ball(c, x, y, r, '#2a8f4c'); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); ball(c, x - r * .3, y - r * .32, r * .85, '#46b45c'); ball(c, x - r * .5, y - r * .5, r * .42, '#74cf6a'); c.restore(); };
const THINGS = {
  tree(c, k) { c.scale(k, k); box(c, -.35, -4, .7, 4.3, '#7a4a2e'); leaf(c, 1.3, -4.6, 1.7); leaf(c, -1.3, -4.9, 1.8); leaf(c, 0, -6.6, 2.4); },
  poplar(c, k) { c.scale(k, k); box(c, -.25, -2, .5, 2.2, '#7a4a2e'); oval(c, 0, -7, 1.35, 5.8, '#22794a'); oval(c, -.35, -7.2, .75, 4.8, '#3da05a'); },
  barn(c) { box(c, -6, -5, 12, 5.2, '#c23a2b'); box(c, 0, -5, 6, 5.2, '#a52c24'); poly(c, [[-7, -4.7], [-4.8, -7.6], [4.8, -7.6], [7, -4.7]], '#5b3a4a'); poly(c, [[-7, -4.7], [-4.8, -7.6], [-3, -7.6], [-4.6, -4.7]], '#7c5364'); box(c, -4.6, -3.6, 3.4, 3.8, '#fff3da'); c.strokeStyle = '#c23a2b'; c.lineWidth = .3; c.beginPath(); c.moveTo(-4.6, -3.6); c.lineTo(-1.2, .2); c.moveTo(-1.2, -3.6); c.lineTo(-4.6, .2); c.stroke(); box(c, 1.6, -3.4, 1.8, 1.6, '#ffe08a'); },
  shed(c, k, h) { for (const x of [-8, 0, 8]) { box(c, x - .35, -h, .7, h + .4, '#8a5534'); box(c, x + .05, -h, .3, h + .4, '#6d3f27'); } poly(c, [[-10, -h], [-7.5, -h - 4], [7.5, -h - 4], [10, -h]], '#c23a2b'); poly(c, [[-10, -h], [-7.5, -h - 4], [-5, -h - 4], [-7, -h]], '#e25a43'); box(c, -10, -h - .5, 20, .8, '#fff3da'); for (let x = -6; x < 7; x += 3) { c.strokeStyle = 'rgba(90,20,20,.35)'; c.lineWidth = .15; c.beginPath(); c.moveTo(x, -h - 4); c.lineTo(x * 1.15, -h - .5); c.stroke(); } },
  church(c, k) { box(c, 0, -5, 13, 5.3, '#fbf1dd'); poly(c, [[-.5, -5], [1.5, -8], [12, -8], [14, -5]], '#d1583a'); for (const x of [4.2, 7.2, 10.2]) { box(c, x, -3.6, 1, 2.4, '#4a7fa8'); ball(c, x + .5, -3.6, .5, '#4a7fa8'); } c.scale(1, k); box(c, -2.4, -13, 4.8, 13.3, '#fffaf0'); box(c, .6, -13, 1.8, 13.3, '#e6d7bd'); poly(c, [[-2.9, -13], [0, -19.6], [2.9, -13]], '#d1583a'); poly(c, [[-2.9, -13], [0, -19.6], [-.6, -13]], '#ea7a55'); ball(c, 0, -10.6, 1.1, INK); ball(c, 0, -10.6, .85, '#fff'); c.strokeStyle = INK; c.lineWidth = .18; c.beginPath(); c.moveTo(0, -11.2); c.lineTo(0, -10.6); c.lineTo(.45, -10.4); c.stroke(); box(c, -.7, -2.4, 1.4, 2.6, '#7a4a2e'); },
  mill(c, k, h, t, wind) { poly(c, [[-2.4, .3], [-1.5, -9], [1.5, -9], [2.4, .3]], '#fffaf0'); poly(c, [[.4, .3], [.3, -9], [1.5, -9], [2.4, .3]], '#e6d7bd'); poly(c, [[-1.9, -8.8], [0, -11.4], [1.9, -8.8]], '#b8452f'); box(c, -.6, -2, 1.2, 2.3, '#7a4a2e'); c.translate(0, -9.2); c.rotate(t * (.35 + Math.abs(wind) * .22) * (wind < 0 ? -1 : 1)); for (let i = 0; i < 4; i++) { c.rotate(PI / 2); box(c, -.12, -5.4, .24, 5.4, '#7a4a2e'); box(c, .12, -5.3, 1, 3.9, '#fff'); c.strokeStyle = '#b9a88c'; c.lineWidth = .1; c.strokeRect(.12, -5.3, 1, 3.9); } ball(c, 0, 0, .4, INK); },
  cow(c, k, h, t) { c.scale(1.25, 1.25); box(c, -1.1, -.9, .3, 1, '#fff'); box(c, -.6, -.9, .3, 1, '#d8d8e2'); box(c, .5, -.9, .3, 1, '#fff'); box(c, .95, -.9, .3, 1, '#d8d8e2'); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-1.3, -2.1, 2.7, 1.4, .5); c.fill(); oval(c, -.5, -1.7, .5, .35, INK); oval(c, .6, -1.2, .35, .3, INK); const n = Math.sin(t * .7) > .3 ? .8 : 0; oval(c, 1.7, -1.9 + n, .5, .38, '#fff'); oval(c, 2, -1.8 + n, .25, .28, PINK); ball(c, 1.65, -2 + n, .08, INK); oval(c, 1.3, -2.2 + n, .25, .12, INK, .4); },
  sheep(c, k, h, t) { box(c, -.5, -.6, .2, .7, INK); box(c, .4, -.6, .2, .7, INK); for (const [x, y, r] of [[-.6, -1, .5], [0, -1.25, .6], [.6, -1, .5], [0, -.8, .55]]) ball(c, x, y, r, '#fffaf0'); oval(c, 1.05, -1.15, .36, .28, INK, .3); },
  boat(c, k, h, t) { c.translate(Math.sin(t * .3) * 2, 3.4 + Math.sin(t) * .12); c.scale(1.3, 1.3); poly(c, [[-2.4, -.9], [2.6, -.9], [1.8, .3], [-1.8, .3]], RED); box(c, -.1, -6, .2, 5.2, '#7a4a2e'); poly(c, [[.3, -5.8], [2.6, -1.4], [.3, -1.4]], '#fff'); poly(c, [[-.3, -5.2], [-1.9, -1.4], [-.3, -1.4]], SUN); },
  crowd(c, k, h, t) { const a = ['#ffd42e', '#fff', '#e63b2e', '#9b6bd3', '#2f8fe0', '#ff8f3a']; for (let i = 0; i < 9; i++) { const x = -8 + i * 2, y = -Math.abs(Math.sin(t * 3 + i * 1.7)) * .5; c.fillStyle = a[i % 6]; c.beginPath(); c.roundRect(x - .5, y - 1.6, 1, 1.9, .4); c.fill(); ball(c, x, y - 2, .48, i % 3 ? '#ffd9b8' : '#a86b43'); } },
  fair(c, k, h, t) { for (const [x, w, a, b] of [[0, 14, RED, '#fff'], [18, 10, '#9b6bd3', SUN]]) { box(c, x - w / 2, -4, w, 4.3, '#fff3da'); const n = 6; for (let i = 0; i < n; i++) { const q = i / n, e = (i + 1) / n; poly(c, [[x, -10], [x - w * .58 + w * 1.16 * q, -4], [x - w * .58 + w * 1.16 * e, -4]], i % 2 ? b : a); ball(c, x - w * .58 + w * 1.16 * (i + .5) / n, -4, w * .097, i % 2 ? b : a); } box(c, x - .12, -12.5, .24, 2.6, INK); poly(c, [[x, -12.5], [x + 2.6, -11.8 + Math.sin(t * 4) * .2], [x, -11.1]], a); } c.translate(-10, 0); THINGS.crowd(c, 1, 0, t); },
  balloon(c, k, h, t) { c.translate(0, -h); c.strokeStyle = INK; c.lineWidth = .15; c.beginPath(); c.moveTo(-1.6, 5.4); c.lineTo(-.9, 8.4); c.moveTo(1.6, 5.4); c.lineTo(.9, 8.4); c.stroke(); box(c, -1.1, 8.2, 2.2, 1.7, '#b9793f'); c.beginPath(); c.moveTo(-1.7, 5.6); c.bezierCurveTo(-4, 3.4, -6, 2, -6, -.4); c.arc(0, -.4, 6, PI, 0); c.bezierCurveTo(6, 2, 4, 3.4, 1.7, 5.6); c.fillStyle = '#ff8f3a'; c.fill(); c.save(); c.clip(); oval(c, 0, -.4, 3.7, 7, SUN); oval(c, 0, -.4, 1.4, 7, RED); c.fillStyle = 'rgba(120,30,60,.16)'; c.beginPath(); c.ellipse(4.5, 1, 4, 8, .2, 0, 7); c.fill(); c.restore(); },
};
export function thing(c, o, land, L, t) {
  if (o[0] === 'bridge') { const [, x, w, y] = o; c.save(); c.translate(x, 0); for (const q of [-w / 2 + 1.5, w / 2 - 1.5]) { box(c, q - 1.5, -y, 3, y + 6, '#d9c7a8'); box(c, q + .3, -y, 1.2, y + 6, '#bfa884'); } box(c, -w / 2 - 14, -y - 2.6, w + 28, 2.6, '#efe0c4'); box(c, -w / 2 - 14, -y - .7, w + 28, .7, '#bfa884'); for (let q = -w / 2 - 12; q < w / 2 + 13; q += 3.4) box(c, q, -y - 3.8, .5, 1.3, '#d9c7a8'); box(c, -w / 2 - 14, -y - 4.1, w + 28, .45, '#efe0c4'); c.restore(); return; }
  c.save(); c.translate(o[1], -land.h(o[1]) + .2); THINGS[o[0]](c, o[3] || 1, o[2] || 0, t + o[1], L.wind || 0); c.restore();
}
export function field(c, L, land, t) {
  if (L.free) return; const [a, b] = L.field;
  if (L.raft) { c.save(); box(c, a, -.2, b - a, 1.5, '#b9793f'); c.fillStyle = '#8a5534'; for (let x = a + 1; x < b; x += 2.4) { c.beginPath(); c.arc(x, 1.3, 1.1, 0, 7); c.fill(); } box(c, a, -.2, b - a, .5, '#e0a25f'); c.restore(); }
  for (const [x, d] of [[a, -1], [b, 1]]) {
    const y = -land.h(x), s = L.raft ? 0 : d; c.strokeStyle = INK; c.lineWidth = .22; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 6.4); c.stroke(); const f = Math.sin(t * 3 + x) * .3, w = (L.wind || 1) < 0 ? -1 : 1; c.beginPath(); c.moveTo(x, y - 6.4); c.quadraticCurveTo(x + 1.8 * w, y - 6.4 + f, x + 3.6 * w, y - 5.3 + f); c.quadraticCurveTo(x + 1.8 * w, y - 4.6 - f, x, y - 4.2); c.fillStyle = RED; c.fill();
    if (!L.raft) { const g = x + s * 1.8, z = -land.h(g) - 1.1; ball(c, g, z, 1.4, '#e0a52a'); ball(c, g - .15, z - .15, 1.1, '#f7cd55'); c.strokeStyle = '#c98f1f'; c.lineWidth = .16; c.beginPath(); for (let i = 0; i < 22; i++) { const q = i * .55, R = .1 + i * .042; c.lineTo(g - .1 + Math.cos(q) * R, z - .1 + Math.sin(q) * R); } c.stroke(); }
  }
}
export function ramp(c, L, land) {
  const [x, y] = L.start, g = land.h(x), top = -y + 1.35; c.strokeStyle = '#8a5534'; c.lineCap = 'round'; c.lineWidth = .45; c.beginPath(); for (const q of [-4, 0, 4]) { c.moveTo(x + q, top); c.lineTo(x + q * 1.15, -land.h(x + q * 1.15) + .3); } c.moveTo(x - 4, top); c.lineTo(x, -g + .2); c.moveTo(x, top); c.lineTo(x + 4.6, -land.h(x + 4.6) + .2); c.stroke(); c.strokeStyle = '#e0a25f'; c.lineWidth = .5; c.beginPath(); c.moveTo(x - 6, top); c.lineTo(x + 5.6, top); c.stroke();
}

/* ---------- Moving air ---------- */
export function lifts(c, L, land, cam, t) {
  for (const q of L.lifts || []) {
    if (q.x + q.r * 1.4 < cam.x - cam.w || q.x - q.r * 1.4 > cam.x + cam.w) continue; const up = q.w > 0, R = q.r * 1.15, y0 = land.h(q.x), top = Math.min(q.top, cam.y + cam.h + 12), g = c.createLinearGradient(q.x - R, 0, q.x + R, 0), rgb = up ? '255,240,120' : '52,70,170'; g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.3, `rgba(${rgb},${up ? .4 : .3})`); g.addColorStop(.7, `rgba(${rgb},${up ? .4 : .3})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(q.x - R, -top, R * 2, top - y0 + 1);
    c.lineCap = c.lineJoin = 'round'; const high = q.top - y0; for (let i = 0; i < 16; i++) { const e = ((i * .618 + t * q.w * .9 / high) % 1 + 1) % 1, y = y0 + e * high, x = q.x + Math.sin(i * 2.4) * q.r * .75 + Math.sin(t + i) * 1.5; if (Math.abs(y - cam.y) > cam.h + 6) continue; c.globalAlpha = Math.sin(e * PI) * .95; const s = up ? -1 : 1; c.strokeStyle = up ? '#fff' : '#33409c'; c.lineWidth = .55; c.beginPath(); c.moveTo(x - 1.7, y * -1 - s * 1.2); c.lineTo(x, -y + s * .5); c.lineTo(x + 1.7, -y - s * 1.2); c.stroke(); } c.globalAlpha = 1;
    if (up) { cloud(c, q.x, -q.top - 7, q.r * .42); c.strokeStyle = INK; c.lineWidth = .35; for (let i = 0; i < 3; i++) { const a = t * .7 + i * 2.1, x = q.x + Math.cos(a) * q.r * .5, y = -(q.top - 14 - i * 9 + Math.sin(a) * 2), f = Math.sin(t * 5 + i) * .25; c.beginPath(); c.moveTo(x - 1.6, y - .6 - f); c.quadraticCurveTo(x - .6, y - .9, x, y); c.quadraticCurveTo(x + .6, y - .9, x + 1.6, y - .6 - f); c.stroke(); } }
  }
}
export function apple(c, x, y, t) { c.save(); c.translate(x, -y + Math.sin(t * 2 + x) * .25); c.rotate(Math.sin(t * 1.6 + x) * .12); ball(c, 0, 0, 2.35, 'rgba(255,255,255,.45)'); ball(c, -.45, .1, 1.05, RED); ball(c, .45, .1, 1.05, RED); oval(c, 0, .45, 1.1, .9, RED); oval(c, .75, .4, .5, .75, '#b8242a', -.3); oval(c, -.75, -.25, .28, .42, '#ff9a86', .4); c.strokeStyle = '#6d3f27'; c.lineWidth = .25; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -.7); c.quadraticCurveTo(0, -1.3, .25, -1.6); c.stroke(); oval(c, .75, -1.35, .55, .27, '#3da05a', -.4); c.restore(); }

/* ---------- The glider, a small solid model seen a little from above ---------- */
export const SIZE = 1.6;
function frame3(s) {
  const H = (s.d > 0 ? 0 : PI) + s.psi, ch = Math.cos(H), sh = Math.sin(H), ct = Math.cos(s.th), st = Math.sin(s.th), F = [ct * ch, st, ct * sh], R0 = [-sh, 0, ch], U0 = [R0[1] * F[2] - R0[2] * F[1], R0[2] * F[0] - R0[0] * F[2], R0[0] * F[1] - R0[1] * F[0]], cb = Math.cos(s.bank), sb = Math.sin(s.bank);
  const U = U0.map((v, i) => v * cb + R0[i] * sb), R = R0.map((v, i) => v * cb - U0[i] * sb), at = (f, u, r) => { const X = F[0] * f + U[0] * u + R[0] * r, Y = F[1] * f + U[1] * u + R[1] * r, Z = F[2] * f + U[2] * u + R[2] * r; return [(X - Z * .4) * SIZE, -(Y - Z * .56) * SIZE]; };
  return { at, ch, sh, near: R[2] > 0 ? 1 : -1, top: U[1] + U[2] * .56 > 0 };
}
function flat(c, pts, fill, line = INK) { poly(c, pts, fill); c.strokeStyle = line; c.lineWidth = .16; c.lineJoin = 'round'; c.stroke(); }
export function glider(c, s, t, look = {}) {
  const g = s.g, V = frame3(s), at = V.at, flex = g.b * .5 * (.045 + .035 * clamp(s.pull, -1, 5)); c.save(); c.translate(s.x, -s.y); c.lineJoin = c.lineCap = 'round';
  const half = sg => { /* one wing: a front strip, a back strip and a red tip */
    const n = 4, row = (q, e) => { const w = g.c * (1 - .38 * e * e), up = flex * e * e + .42; return at(.35 + g.c * .32 - q * w - e * .15, up + Math.sin(Math.min(1, q * 1.25) * PI * .8) * w * (.05 + g.k * .16), sg * e * g.b / 2); };
    const strip = (q0, q1, e0, e1) => { const p = []; for (let i = 0; i <= n; i++) p.push(row(q0, mix(e0, e1, i / n))); for (let i = n; i >= 0; i--) p.push(row(q1, mix(e0, e1, i / n))); return p; };
    const a = V.top ? '#fffdf5' : '#d9cfe0', b = V.top ? '#e9dfe6' : '#c3b6cf'; flat(c, strip(0, 1, 0, 1), a); poly(c, strip(.42, 1, 0, 1), b); poly(c, strip(0, 1, .78, 1), RED); poly(c, strip(.42, 1, .78, 1), '#bd2a2a'); poly(c, strip(0, 1, .3, .38), RED); poly(c, strip(.42, 1, .3, .38), '#bd2a2a');
    if (s.torn > .4) { c.strokeStyle = RED; c.lineWidth = .12; for (let i = 1; i < 5; i++) { const [x, y] = row(1, i / 5); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(t * 40 + i * 2) * .5 - V.ch * .9, y - .5 + Math.cos(t * 33 + i) * .4); c.stroke(); } }
    if (s.brake > .05) for (const e of [.45, .6]) { const [x0, y0] = row(.45, e), [x1, y1] = row(.45, e + .13), k = s.brake * .85 * SIZE; flat(c, [[x0, y0], [x1, y1], [x1 - V.ch * .1, y1 - k], [x0 - V.ch * .1, y0 - k]], SUN); }
  };
  const tail = sg => { const bend = s.e * .5, e = 1.55; flat(c, [at(-2.95, .3, 0), at(-3.1, .34, sg * e), at(-3.6, .34, sg * e), at(-3.6, .3, 0)], '#fffdf5'); flat(c, [at(-3.6, .3, 0), at(-3.6, .34, sg * e), at(-4.05, .34 + bend, sg * e * .92), at(-4.05, .3 + bend, 0)], RED); };
  const body = [[2.35, -.05, .3], [1.9, -.08, .5], [1.1, -.1, .66], [.2, -.05, .68], [-.8, .03, .52], [-2, .13, .32], [-3.6, .2, .18]];
  const hull = (grow, col, du = 0, k = 1) => { c.fillStyle = c.strokeStyle = col; for (let i = 0; i < body.length - 1; i++) { const [a, ua, ra] = body[i], [b, ub, rb] = body[i + 1], [x0, y0] = at(a, ua + du, 0), [x1, y1] = at(b, ub + du, 0), A = Math.atan2(y1 - y0, x1 - x0) + PI / 2, r0 = ra * SIZE * k + grow, r1 = rb * SIZE * k + grow; c.beginPath(); c.arc(x0, y0, r0, 0, 7); c.arc(x1, y1, r1, 0, 7); c.fill(); poly(c, [[x0 + Math.cos(A) * r0, y0 + Math.sin(A) * r0], [x1 + Math.cos(A) * r1, y1 + Math.sin(A) * r1], [x1 - Math.cos(A) * r1, y1 - Math.sin(A) * r1], [x0 - Math.cos(A) * r0, y0 - Math.sin(A) * r0]], col); } };
  const put = (f, u, fn) => { const [x, y] = at(f, u, 0); c.save(); c.translate(x, y); c.rotate(-s.th * (V.ch >= 0 ? 1 : -1)); c.scale(SIZE, SIZE); fn(); c.restore(); };
  half(-V.near); tail(-V.near);
  const kind = g.load[2]; if (kind) put(kind === 'goats' ? -1.5 : kind === 'pumpkin' ? -.75 : kind === 'pie' ? -1.5 : 1.75, .5, () => load(c, kind, V.ch, t));
  const nips = Math.round(g.n * 5); for (let i = 0; i < nips; i++) put(1.45 + i % 3 * .4, .55 + (i > 2 ? .38 : 0), () => { ball(c, 0, 0, .3, INK); ball(c, 0, 0, .24, '#fff3f8'); c.beginPath(); c.arc(0, 0, .24, PI, 0); c.fillStyle = '#c04fa0'; c.fill(); oval(c, -.08, -.38, .07, .2, '#3da05a', -.4); oval(c, .08, -.38, .07, .2, '#3da05a', .4); });
  if (!look.empty) put(.45, .75, () => pig(c, V.ch, V.sh, t, { ...look, wind: clamp(s.V / 18, .2, 1.6) }));
  hull(.16, INK); hull(0, '#e63b2e'); hull(0, '#bd2a2a', -.22, .62); hull(0, '#ff6a50', .24, .3);
  { const [x, y] = at(-3.5, .2, 0), a = at(-2.9, .3, 0), b = at(-3.7, 1.5, 0), d = at(-4.1, 1.45, 0), e = at(-3.95, .15, 0); flat(c, [a, b, d, e], '#e63b2e'); poly(c, [[(b[0] + a[0]) / 2, (b[1] + a[1]) / 2], b, d, [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2]], SUN); }
  if (Math.abs(V.ch) > .3) { const [x, y] = at(-.55, -.05, 0); c.save(); c.translate(x, y); c.rotate(-s.th * (V.ch >= 0 ? 1 : -1)); c.fillStyle = '#fff'; c.font = '1px "Bagel Fat One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.scale(Math.abs(V.ch) * 1.15, 1.15); c.fillText('20', 0, .06); c.restore(); }
  half(V.near); tail(V.near); c.restore();
}
function load(c, kind, ch, t) {
  if (kind === 'pumpkin') { ball(c, 0, -.35, 1.08, INK); for (const [x, r] of [[-.5, .55], [.5, .55], [0, .62]]) oval(c, x, -.35, r, .95, x ? '#ef7d1f' : '#ff9a3a'); box(c, -.12, -1.65, .24, .45, '#3a8a4c'); }
  if (kind === 'churn') { c.fillStyle = INK; c.beginPath(); c.roundRect(-.6, -1.35, 1.2, 1.7, .3); c.fill(); c.fillStyle = '#d7e3ee'; c.beginPath(); c.roundRect(-.5, -1.05, 1, 1.35, .25); c.fill(); box(c, .15, -1, .3, 1.2, '#a9bccd'); box(c, -.38, -1.28, .76, .28, '#eef4f8'); }
  if (kind === 'goats') for (let i = 0; i < 3; i++) { const x = (i - 1) * .72, y = -.35 - Math.abs(Math.sin(t * 2 + i)) * .12, f = ch >= 0 ? 1 : -1, w = ['#fff', '#c98f5a', '#8d8fa3'][i]; oval(c, x, y, .43, .52, INK); oval(c, x, y, .35, .44, w); oval(c, x + .22 * f, y + .1, .22, .17, '#ffe3d3'); ball(c, x + .1 * f, y - .1, .07, INK); c.strokeStyle = '#6d5a4a'; c.lineWidth = .1; c.beginPath(); c.moveTo(x - .12, y - .42); c.quadraticCurveTo(x - .3 * f, y - .8, x - .5 * f, y - .72); c.stroke(); }
  if (kind === 'pie') { oval(c, 0, 0, .8, .32, INK); oval(c, 0, -.05, .72, .26, '#d7e3ee'); c.beginPath(); c.ellipse(0, -.1, .66, .55, 0, PI, 0); c.fillStyle = '#e0a25f'; c.fill(); c.strokeStyle = '#b9793f'; c.lineWidth = .1; c.beginPath(); for (const x of [-.25, 0, .25]) { c.moveTo(x, -.45); c.lineTo(x, -.25); } c.stroke(); }
}
/* Truffle. ch and sh say which way she looks: 1, 0 is right, 0, 1 is at you. */
export function pig(c, ch, sh, t, look = {}) {
  const f = ch >= 0 ? 1 : -1, w = look.wind ?? .3; c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#2f6fd6'; c.lineWidth = .3; c.beginPath(); c.moveTo(-.15 * ch, .1); for (let i = 1; i <= 5; i++) c.lineTo(-.15 * ch - i * .36 * ch * Math.min(1.1, w + .25), .1 + (1 - Math.min(1, w)) * i * .16 + Math.sin(t * 9 - i * 1.1) * .1 * i * .5); c.stroke();
  oval(c, 0, .35, .62, .62, INK); oval(c, 0, .35, .53, .53, '#f58ba4'); c.strokeStyle = '#2f6fd6'; c.lineWidth = .34; c.beginPath(); c.moveTo(-.38, .02); c.quadraticCurveTo(0, .24, .38, .02); c.stroke();
  ball(c, 0, -.6, .85, INK); const ear = (x, k) => { poly(c, [[x - .26, -1.05], [x + .26, -1.12], [x + .2 * k, -1.72]], '#f58ba4'); c.strokeStyle = INK; c.lineWidth = .12; c.stroke(); }; ear(-.42 - ch * .08, -1); ear(.42 - ch * .14, 1);
  ball(c, 0, -.6, .76, PINK); c.save(); c.beginPath(); c.arc(0, -.6, .76, 0, 7); c.clip(); oval(c, -.1, .1, .9, .4, '#f58ba4'); c.restore();
  if (sh < -.6) { c.strokeStyle = '#6d3f27'; c.lineWidth = .16; c.beginPath(); c.moveTo(-.72, -.75); c.lineTo(.72, -.75); c.stroke(); return; }
  const cx = ch * .3; c.strokeStyle = '#6d3f27'; c.lineWidth = .16; c.beginPath(); c.moveTo(-.74, -.72); c.quadraticCurveTo(0, -.9, .74, -.72); c.stroke();
  for (const q of [-1, 1]) { const x = cx + q * (.17 + .12 * Math.abs(sh)); ball(c, x, -.78, .27, INK); ball(c, x, -.78, .21, '#e8fbff'); if (look.mood === -1) { c.strokeStyle = INK; c.lineWidth = .08; c.beginPath(); c.moveTo(x - .1, -.88); c.lineTo(x + .1, -.68); c.moveTo(x + .1, -.88); c.lineTo(x - .1, -.68); c.stroke(); } else if (look.mood === 1) { c.strokeStyle = INK; c.lineWidth = .09; c.beginPath(); c.arc(x, -.72, .12, PI, 0); c.stroke(); } else ball(c, x + ch * .06, -.76, look.scared ? .06 : .11, INK); }
  const sx = ch * .62; oval(c, sx, -.4, .33 - Math.abs(ch) * .05, .27, INK); oval(c, sx, -.4, .26 - Math.abs(ch) * .04, .2, '#ff87a3'); oval(c, sx - .08, -.4, .045, .08, '#a33a5a'); oval(c, sx + .08, -.4, .045, .08, '#a33a5a');
  c.strokeStyle = INK; c.lineWidth = .09; c.beginPath(); if (look.scared || look.mood === -1) { c.ellipse(ch * .4, -.05, .13, .11, 0, 0, 7); c.fillStyle = '#a33a5a'; c.fill(); } else { c.moveTo(ch * .15, -.12); c.quadraticCurveTo(ch * .42, .1, ch * .62, -.08); } c.stroke(); oval(c, -ch * .28 + (Math.abs(ch) < .4 ? .5 : 0), -.35, .15, .1, '#ff7d9b');
}
export function parachute(c, x, y, t) { c.save(); c.translate(x, -y); c.rotate(Math.sin(t * 1.8) * .16); c.scale(1.6, 1.6); c.strokeStyle = INK; c.lineWidth = .08; c.beginPath(); for (const q of [-1.7, -.6, .6, 1.7]) { c.moveTo(q, -3.1); c.lineTo(0, 0); } c.stroke(); c.beginPath(); c.moveTo(-2, -3); c.bezierCurveTo(-1.8, -5.3, 1.8, -5.3, 2, -3); for (let i = 0; i < 4; i++) c.quadraticCurveTo(1.5 - i, -3.45, 1 - i, -3); c.fillStyle = RED; c.fill(); c.strokeStyle = INK; c.lineWidth = .14; c.stroke(); for (const [a, b] of [[-1.1, -3.7], [-.1, -4.2], [.9, -3.7], [0, -3.4]]) ball(c, a, b, .2, '#fff'); pig(c, .3, .9, t, { mood: 0, wind: .1 }); c.restore(); }

/* ---------- Arrows for the three forces ---------- */
export function arrow(c, x, y, dx, dy, col, px, name) {
  const n = Math.hypot(dx, dy); if (n < .8) return; const a = Math.atan2(dy, dx), w = 5.5 * px, h = Math.min(n * .5, 13 * px); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -w / 2); c.lineTo(n - h, -w / 2); c.lineTo(n - h, -w * 1.4); c.lineTo(n, 0); c.lineTo(n - h, w * 1.4); c.lineTo(n - h, w / 2); c.lineTo(0, w / 2); c.closePath(); c.strokeStyle = INK; c.lineWidth = 3.4 * px; c.lineJoin = 'round'; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
  if (name) { c.font = `700 ${15 * px}px Gabarito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const X = x + dx + Math.cos(a) * 14 * px * (Math.abs(dx) > Math.abs(dy) ? 2 : 1), Y = y + dy + Math.sin(a) * 12 * px; c.lineWidth = 4 * px; c.strokeStyle = INK; c.strokeText(name, X, Y); c.fillStyle = '#fff'; c.fillText(name, X, Y); }
}

/* ---------- The smoke window: air streaming past the wing, worked out with Joukowski's circle ---------- */
export function smoke(c, W, H, g, al, torn, V, t) {
  const S = Math.min(W / 4.6, H / 3.1), X0 = W / S / 2 + .15, k = .04 + g.k * .16, cx = -.1, R = Math.hypot(1 - cx, k), A = clamp(al, -.6, .75), ca = Math.cos(A), sa = Math.sin(A), beta = Math.asin(k / R), gam = 2 * R * Math.sin(A + beta) * (1 - .75 * torn), X = W / 2, Y = H * .52;
  c.fillStyle = INK; c.fillRect(0, 0, W, H); const scr = (x, y) => [X + (x * ca + y * sa) * S, Y - (y * ca - x * sa) * S], n = Math.ceil(H / S / .32) + 2; c.lineCap = 'round'; c.lineJoin = 'round';
  const z = (a, b) => { const q = a * a + b * b; return [a + a / q, b - b / q]; };
  for (let i = 0; i < n; i++) {
    /* start upstream, in the wing's own frame, and follow the flow on the circle's plane */
    const h = (i - (n - 1) / 2) * .33 + .12, zx = -X0 * ca - h * sa, zy = -X0 * sa + h * ca; const p = (zx * zx - zy * zy) / 4 - 1, q = zx * zy / 2, m = Math.hypot(p, q), sr = Math.sqrt((m + p) / 2), si = Math.sign(q || 1) * Math.sqrt((m - p) / 2), s = zx * sr + zy * si > 0 ? 1 : -1; let a = zx / 2 + s * sr, b = zy / 2 + s * si; const pts = [];
    for (let e = 0; e < 260; e++) {
      const u = a - cx, v = b - k, r2 = u * u + v * v; /* dw/dζ = e^(-iA) - R² e^(iA)/ζ² + i gam/ζ */
      const u2 = u * u - v * v, v2 = 2 * u * v, d = r2 * r2; let wr = ca - R * R * (ca * u2 + sa * v2) / d + gam * v / r2, wi = -sa - R * R * (sa * u2 - ca * v2) / d + gam * u / r2;
      const r = a * a + b * b, r4 = r * r, zr = 1 - (a * a - b * b) / r4, zi = 2 * a * b / r4, zz = zr * zr + zi * zi + 1e-4; const vr = (wr * zr + wi * zi) / zz, vi = -(wi * zr - wr * zi) / zz, sp = Math.hypot(vr, vi) + 1e-6, ds = .05; const ex = vr / sp * ds, ey = vi / sp * ds; a += (ex * zr + ey * zi) / zz; b += (ey * zr - ex * zi) / zz;
      const o = Math.hypot(a - cx, b - k); if (o < R * 1.015) { a = cx + (a - cx) / o * R * 1.015; b = k + (b - k) / o * R * 1.015; }
      const [x, y] = z(a, b); pts.push([x, y]); if (x * ca + y * sa > X0) break;
    }
    const over = pts.find(([x]) => x > -1)?.[1] ?? 0, above = over > (k * .5), near = clamp(1.25 - Math.abs(over) * .9, 0, 1); c.beginPath(); pts.forEach(([x, y], j) => { let [sx, sy] = scr(x, y); if (above && torn > .02) { const past = Math.max(0, x + 1.5); sy -= S * torn * past * near * .26; const wob = torn * Math.min(1, past) * near * S * .13; sx += Math.sin(t * 9 + j * .33 + i * 2) * wob; sy += Math.cos(t * 11 + j * .41 + i) * wob; } j ? c.lineTo(sx, sy) : c.moveTo(sx, sy); });
    c.strokeStyle = above ? '#fff' : '#9fd8ff'; c.globalAlpha = .95; c.lineWidth = Math.max(1.6, S * .075); c.setLineDash([S * .75, S * .28]); c.lineDashOffset = -t * S * (.6 + V * .13); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  if (torn > .05) { c.strokeStyle = '#ff8f7d'; c.globalAlpha = Math.min(1, torn * 1.2); c.lineWidth = Math.max(1.8, S * .09); for (let i = 0; i < 4; i++) { const e = (i / 4 + t * .55) % 1, [x, y] = scr(-.7 + e * 3.4, .5 + e * .25 + (i % 2) * .18), r = S * (.14 + e * .2); c.beginPath(); for (let q = 0; q < 14; q++) { const w = q * .5 + t * 9, o = r * (1 - q / 16); c.lineTo(x + Math.cos(w) * o, y + Math.sin(w) * o); } c.stroke(); } c.globalAlpha = 1; }
  c.beginPath(); for (let i = 0; i <= 60; i++) { const q = i / 60 * PI * 2, [x, y] = z(cx + Math.cos(q) * R, k + Math.sin(q) * R); c.lineTo(...scr(x, y)); } c.closePath(); c.fillStyle = torn > .5 ? '#ff5a45' : SUN; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.2, S * .05); c.stroke();
}
