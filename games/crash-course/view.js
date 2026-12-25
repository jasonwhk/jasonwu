'use strict';
/* Everything that is drawn: the stickers, the detector and the charts. */
const View = (() => {
const { TAU, R } = Lab;
const C = { ink: '#1b1f4b', pink: '#ffb0bf', rose: '#ff94a8', red: '#e23a2e', deep: '#b8261f', blue: '#2f55d4', steel: '#dfe5f2', dim: '#b9c3dc', gold: '#ffc233', amber: '#e79a12', teal: '#27b9ae', sea: '#148d86', white: '#fffdf8', magenta: '#d6006c' };

/* ---------- Stickers ---------- */
const round = (cx, cy, pts) => 'M' + pts.map(([a, r]) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`).join('L') + 'Z';
const star = (n, a, b) => round(50, 50, Array.from({ length: n * 2 }, (_, i) => [i * Math.PI / n - Math.PI / 2, i % 2 ? b : a]));
const blob = r => `M50 ${50 - r}C${50 + r * .62} ${50 - r} ${50 + r} ${50 - r * .55} ${50 + r} 50C${50 + r} ${50 + r * .62} ${50 + r * .55} ${50 + r} 50 ${50 + r}C${50 - r * .62} ${50 + r} ${50 - r} ${50 + r * .55} ${50 - r} 50C${50 - r} ${50 - r * .55} ${50 - r * .62} ${50 - r} 50 ${50 - r}Z`;
const tri = r => { const p = [-90, 30, 150].map(d => [50 + Math.cos(d * Math.PI / 180) * r, 54 + Math.sin(d * Math.PI / 180) * r]), m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], f = v => v.map(x => x.toFixed(1)).join(' '); let s = ''; p.forEach((v, i) => { const u = p[(i + 2) % 3], w = p[(i + 1) % 3]; s += (i ? 'L' : 'M') + f(m(v, u, .3)) + 'Q' + f(v) + ' ' + f(m(v, w, .3)); }); return s + 'Z'; };
const box = (r, k = .35) => `M${50 - r + r * k} ${50 - r}H${50 + r - r * k}Q${50 + r} ${50 - r} ${50 + r} ${50 - r + r * k}V${50 + r - r * k}Q${50 + r} ${50 + r} ${50 + r - r * k} ${50 + r}H${50 - r + r * k}Q${50 - r} ${50 + r} ${50 - r} ${50 + r - r * k}V${50 - r + r * k}Q${50 - r} ${50 - r} ${50 - r + r * k} ${50 - r}Z`;
const drop = 'M50 12C62 24 80 38 80 60C80 78 74 88 68 82C63 77 59 79 56 84C53 89 47 89 44 84C41 79 37 77 32 82C26 88 20 78 20 60C20 38 38 24 50 12Z';
const crown = 'M20 62L14 30L32 44L50 18L68 44L86 30L80 62C84 78 68 88 50 88C32 88 16 78 20 62Z';
const shapes = { 'e-': [blob(33), 52], 'mu-': [box(36, .7), 52], 'tau-': [box(41, .45), 50], ve: [drop, 56], vm: [drop, 56], vt: [drop, 56], u: [tri(38), 58], d: [tri(38), 58], c: [tri(43), 58], s: [tri(41), 58], b: [tri(46), 58], t: [tri(52), 60], ph: [star(12, 44, 32), 50], g: [star(8, 43, 34), 50], 'W-': [box(38, .25), 48], Z: [box(38, .25), 48], H: [crown, 62], p: [blob(41), 0], n: [blob(41), 0], 'pi+': [blob(35), 0], 'pi-': [blob(35), 0], pi0: [blob(35), 0] };
const eye = (x, y, r, dx = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + dx}" cy="${y + r * .12}" r="${r * .56}" fill="${C.ink}"/><circle cx="${x + dx + r * .2}" cy="${y - r * .14}" r="${r * .18}" fill="#fff"/>`;
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const tash = y => `<path d="M50 ${y}C45 ${y - 6} 36 ${y - 4} 32 ${y + 2}C29 ${y + 6} 25 ${y + 5} 23 ${y + 2}C24 ${y + 12} 42 ${y + 13} 50 ${y + 5}C58 ${y + 13} 76 ${y + 12} 77 ${y + 2}C75 ${y + 5} 71 ${y + 6} 68 ${y + 2}C64 ${y - 4} 55 ${y - 6} 50 ${y}Z" fill="${C.ink}"/>`;
function face(k, y, anti) {
  const m = d => anti ? tash(y + 9) : line(d);
  if (k === 'e-') return eye(42, y - 5, 7, 1.5) + eye(58, y - 5, 7, 1.5) + m(`M43 ${y + 8}Q50 ${y + 15} 57 ${y + 8}`);
  if (k === 'mu-') return line(`M30 ${y - 16}L44 ${y - 11}M70 ${y - 16}L56 ${y - 11}`, 4) + eye(39, y - 4, 7) + eye(61, y - 4, 7) + m(`M40 ${y + 13}H60`);
  if (k === 'tau-') return eye(35, y - 8, 9, -2) + eye(65, y - 8, 9, -2) + m(`M34 ${y + 16}Q50 ${y + 8} 66 ${y + 16}`) + (anti ? '' : `<path d="M44 ${y + 12}l4 9l5 -9z" fill="#fff"/>`);
  if (k[0] === 'v') return line(`M33 ${y - 6}Q39 ${y} 45 ${y - 6}M55 ${y - 6}Q61 ${y} 67 ${y - 6}`) + (anti ? tash(y + 6) : `<ellipse cx="50" cy="${y + 8}" rx="4" ry="5.5" fill="${C.ink}"/>`);
  if (k === 'ph') return `<path d="M26 ${y - 11}H74L71 ${y + 3}Q61 ${y + 9} 54 ${y - 2}Q50 ${y - 6} 46 ${y - 2}Q39 ${y + 9} 29 ${y + 3}Z" fill="${C.ink}"/><path d="M33 ${y - 7}l7 0l-5 7zM59 ${y - 7}l7 0l-5 7z" fill="#fff" opacity=".7"/>` + line(`M40 ${y + 13}Q51 ${y + 21} 61 ${y + 11}`);
  if (k === 'g') return `<path d="M22 ${y - 1}a7 7 0 1 1 12 5a7 7 0 1 1 12 0a7 7 0 1 1 12 0a7 7 0 1 1 12 0a7 7 0 1 0 9 -4" transform="translate(0 16)" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` + eye(41, y - 9, 8, 2) + eye(59, y - 9, 8, -2);
  if (k === 'W-') return line(`M29 ${y - 13}l12 5M71 ${y - 13}l-12 5`, 4) + eye(37, y - 1, 6) + eye(63, y - 1, 6) + `<path d="M34 ${y + 13}H66V${y + 23}H34Z" fill="#fff"/>` + line(`M34 ${y + 13}H66V${y + 23}H34ZM42 ${y + 13}v10M50 ${y + 13}v10M58 ${y + 13}v10`, 2.5);
  if (k === 'Z') return line(`M30 ${y - 4}h14M56 ${y - 4}h14`, 5) + line(`M44 ${y + 12}Q50 ${y + 8} 58 ${y + 12}`);
  if (k === 'H') return eye(39, y - 1, 7, 1) + eye(61, y - 1, 7, 1) + `<path d="M36 ${y + 9}Q50 ${y + 25} 64 ${y + 9}Z" fill="${C.ink}"/><path d="M39 ${y + 10.5}H61L59 ${y + 13.5}H41Z" fill="#fff"/>` + [[14, 30], [50, 18], [86, 30]].map(([x, z]) => `<circle cx="${x}" cy="${z}" r="6" fill="${C.gold}"/>`).join('');
  const look = { u: 2.5, d: -2.5, c: 0, s: -3, b: 0, t: 0 }[k] || 0;
  return eye(42, y - 3, 6.5, look) + eye(58, y - 3, 6.5, look) + (k === 't' ? line(`M34 ${y - 14}l12 4M66 ${y - 14}l-12 4`, 4) + line(`M42 ${y + 13}Q50 ${y + 8} 58 ${y + 13}`) : k === 'd' ? line(`M44 ${y + 12}Q50 ${y + 7} 56 ${y + 12}`) : k === 's' ? line(`M43 ${y + 10}q3.5 -5 7 0t7 0`) : line(`M43 ${y + 8}Q50 ${y + 15} 57 ${y + 8}`));
}
function inner(id) {
  const p = P[id], k = p.of || id, [d, y] = shapes[k], uid = 'c' + id.replace(/\W/g, m => m === '+' ? 'P' : m === '-' ? 'M' : 'A');
  let s = `<path d="${d}" transform="translate(1.5 4)" fill="${C.ink}" stroke="${C.ink}" stroke-width="11" stroke-linejoin="round" opacity=".28"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width="11" stroke-linejoin="round"/><clipPath id="${uid}"><path d="${d}"/></clipPath><path d="${d}" fill="${p.c}"/><g clip-path="url(#${uid})"><path d="M-10 -10H110V110H-10ZM44 -14A56 56 0 1 0 44.100 -14Z" fill-rule="evenodd" fill="${C.ink}" opacity=".16"/><ellipse cx="34" cy="26" rx="13" ry="6" transform="rotate(-35 34 26)" fill="#fff" opacity=".45"/></g>`;
  if (p.bag) { const at = p.bag.length === 3 ? [[50, 31], [31, 60], [69, 60]] : [[34, 50], [66, 50]]; p.bag.forEach((q, i) => { const [x, yy] = at[i], z = .5; s += `<g transform="translate(${x - 50 * z} ${yy - 55 * z}) scale(${z})"><path d="${shapes[q][0]}" fill="${P[q].c}" stroke="#fff" stroke-width="5"/>${eye(42, 55, 7)}${eye(58, 55, 7)}${line('M44 68Q50 73 56 68', 4)}</g>`; }); if (p.anti) s += `<g transform="translate(0 6)">${tash(70)}</g>`; }
  else s += face(k, y, p.anti);
  if (Math.abs(p.q) === 1) s += `<circle cx="80" cy="80" r="16" fill="${C.ink}" stroke="#fff" stroke-width="4"/><path d="M72 80H88${p.q > 0 ? 'M80 72V88' : ''}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  return s;
}
const memo = {}, imgs = {}; let made = 0;
/* clip paths need an id of their own in every copy, or a hidden copy breaks the others */
const own = s => { const u = 'k' + ++made; return s.replace(/id="c\w+"/, `id="${u}"`).replace(/url\(#c\w+\)/, `url(#${u})`); };
const svg = (id, alt = true) => `<svg viewBox="-6 -6 112 114" ${alt ? `role="img" aria-label="${P[id].n}"` : 'aria-hidden="true"'}>${own(memo[id] ||= inner(id))}</svg>`;
let ready = () => {};
function img(id) { if (!imgs[id]) { const i = imgs[id] = new Image(); i.onload = () => ready(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="224" height="228" viewBox="-6 -6 112 114">${memo[id] ||= inner(id)}</svg>`); } return imgs[id]; }
function sticker(g, id, x, y, s, rot = 0) { const i = img(id); if (!i.complete || !i.naturalWidth || s < 1) return; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(i, -s / 2, -s / 2, s, s * 1.018); g.restore(); }

/* ---------- Detector ---------- */
const poly = (g, r, n = 12, off = Math.PI / 12) => { g.beginPath(); for (let i = 0; i <= n; i++) g[i ? 'lineTo' : 'moveTo'](Math.cos(off + i * TAU / n) * r, Math.sin(off + i * TAU / n) * r); };
const flat = Math.cos(Math.PI / 12);
function detector(g, S) { // S: radius in px, the origin is the middle
  g.lineJoin = 'round';
  g.fillStyle = C.rose; poly(g, S * 1.05); g.translate(S * .012, S * .03); g.fill(); g.translate(-S * .012, -S * .03);
  g.fillStyle = C.red; poly(g, S / flat); g.fill();
  /* the iron, with three rings of muon chambers let into it */
  for (const [r, w] of [[.842, .02], [.903, .02], [.964, .02]]) for (let i = 0; i < 12; i++) {
    g.save(); g.rotate(i * TAU / 12); const h = r * Math.tan(Math.PI / 12) - .028;
    g.fillStyle = C.deep; g.fillRect((r - w / 2) * S + S * .008, -h * S + S * .008, w * S, 2 * h * S);
    g.fillStyle = '#f7c9c4'; g.fillRect((r - w / 2) * S, -h * S, w * S, 2 * h * S); g.restore();
  }
  g.strokeStyle = C.deep; g.lineWidth = Math.max(1, S * .007); g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12; g.moveTo(Math.cos(a) * R.coil * S, Math.sin(a) * R.coil * S); g.lineTo(Math.cos(a) * S / flat, Math.sin(a) * S / flat); } g.stroke();
  const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * S, 0, TAU); g.fill(); };
  const ring = (r, c, w) => { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.arc(0, 0, r * S, 0, TAU); g.stroke(); };
  disc(R.coil, C.dim); ring((R.coil + R.hcal) / 2 + .008, C.steel, .03); ring((R.coil + R.hcal) / 2 + .012, '#fff', .008);
  disc(R.hcal, C.gold); disc(R.ecal, C.teal); 
  g.strokeStyle = C.amber; g.lineWidth = S * .008; g.beginPath(); for (let i = 0; i < 36; i++) { const a = i * TAU / 36; g.moveTo(Math.cos(a) * R.ecal * S, Math.sin(a) * R.ecal * S); g.lineTo(Math.cos(a) * R.hcal * S, Math.sin(a) * R.hcal * S); } g.stroke();
  ring(.665, C.amber, .006);
  g.strokeStyle = C.sea; g.lineWidth = S * .006; g.beginPath(); for (let i = 0; i < 72; i++) { const a = i * TAU / 72; g.moveTo(Math.cos(a) * R.track * S, Math.sin(a) * R.track * S); g.lineTo(Math.cos(a) * R.ecal * S, Math.sin(a) * R.ecal * S); } g.stroke();
  disc(R.track, C.white); for (let i = 1; i < 8; i++) ring(i * .056 + .02, '#e8e3f0', .004);
}
const LAYERS = [1, 2, 3, 4, 5, 6, 7].map(i => i * .056 + .02).concat(.45);

const splat = (g, x, y, dir, len, wide, n, seed) => { // a shower: spikes that fan out from where the particle hit
  const r = Lab.rng(seed); g.beginPath(); g.moveTo(x, y);
  for (let i = 0; i <= n * 2; i++) { const f = i / n - 1, a = dir + f * wide, l = i % 2 ? len * (1 - .45 * f * f) * (.8 + .35 * r()) : len * .42 * (1 - .3 * Math.abs(f)); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
  g.closePath();
};
/* t: { id, pts, end }, grow 0 to 1, o: { colour, wide, ghost } */
function track(g, S, t, grow, o = {}) {
  const p = P[t.id], n = Math.max(1, Math.floor(t.pts.length * Math.min(1, grow))), pts = t.pts, last = pts[pts.length - 1], dir = Math.atan2(last[1] - pts[Math.max(0, pts.length - 9)][1], last[0] - pts[Math.max(0, pts.length - 9)][0]);
  if (p.stop === 'none' && !o.ghost) return;
  const draw = () => { g.beginPath(); for (let i = 0; i < n; i++) g[i ? 'lineTo' : 'moveTo'](pts[i][0] * S, pts[i][1] * S); };
  g.lineCap = g.lineJoin = 'round';
  if (p.q && !o.dots) {
    if (o.sel) { draw(); g.strokeStyle = C.gold; g.lineWidth = S * .05; g.stroke(); }
    draw(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(4, S * .026); g.stroke();
    draw(); g.strokeStyle = o.colour || C.ink; g.lineWidth = Math.max(2, S * .013); g.stroke();
  } else if (o.ghost && !p.q) { draw(); g.setLineDash([S * .012, S * .035]); g.strokeStyle = o.colour || C.magenta; g.lineWidth = Math.max(2, S * .013); g.stroke(); g.setLineDash([]); }
  if (p.q) { g.fillStyle = o.colour || C.ink; for (const r of LAYERS) { const i = pts.findIndex(q => Math.hypot(...q) >= r); if (i >= 0 && i < n) { g.beginPath(); g.arc(pts[i][0] * S, pts[i][1] * S, Math.max(2.2, S * .013), 0, TAU); g.fill(); } } }
  if (p.stop === 'mu') for (const r of [.842, .903, .964]) { const i = pts.findIndex(q => Math.hypot(...q) >= r); if (i >= 0 && i < n) { g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = Math.max(1.2, S * .008); g.beginPath(); g.arc(pts[i][0] * S, pts[i][1] * S, Math.max(3.5, S * .022), 0, TAU); g.fill(); g.stroke(); } }
  if (grow >= 1 && (p.stop === 'ecal' || p.stop === 'hcal')) {
    const e = p.stop === 'ecal', big = Math.min(1, .72 + t.p / 90) * (t.jet != null ? .8 : 1), hit = Lab.at(pts, (e ? R.track : R.ecal) + .004), pop = Math.min(1, (grow - 1) * 5 + .3);
    if (!e && p.q) { splat(g, ...Lab.at(pts, R.track).map(v => v * S), dir, S * .05, .3, 2, 3); g.fillStyle = '#fff'; g.fill(); }
    const shower = k => splat(g, hit[0] * S, hit[1] * S, dir, S * (e ? .088 : .128) * big * pop * k, e ? 1.15 : 1.05, e ? 5 : 6, Math.round(t.p * 7 + 5));
    if (o.sel) { shower(1); g.strokeStyle = C.ink; g.lineWidth = Math.max(9, S * .06); g.stroke(); }
    shower(1); g.strokeStyle = o.sel ? C.gold : '#fff'; g.lineWidth = Math.max(4, S * .026); g.stroke(); g.fillStyle = C.magenta; g.fill(); shower(.5); g.fillStyle = '#ff9bd0'; g.fill();
  }
}
function arrow(g, x0, y0, x1, y1, w, c, edge = '#fff') {
  const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), h = Math.min(w * 3.2, L * .6); if (L < 3) return;
  g.save(); g.translate(x0, y0); g.rotate(a); g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L - h, -w / 2); g.lineTo(L - h, -h * .55); g.lineTo(L, 0); g.lineTo(L - h, h * .55); g.lineTo(L - h, w / 2); g.lineTo(0, w / 2); g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = w * .75; g.stroke(); g.fillStyle = c; g.fill(); g.restore();
}
function tag(g, s, x, y, px, bg = C.ink, fg = '#fff') { g.font = `700 ${px}px Instrument, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width + px * .9, h = px * 1.5; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = fg; g.fillText(s, x, y + px * .06); }
function bang(g, r, seed, c) { const q = Lab.rng(seed); g.beginPath(); for (let i = 0; i < 28; i++) { const a = i * TAU / 28, l = i % 2 ? r * .55 : r * (.8 + q() * .4); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.fillStyle = c; g.fill(); }
return { C, svg, img, sticker, detector, track, arrow, tag, bang, onReady: f => { ready = f; } };
})();
