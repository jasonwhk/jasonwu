/* Everything that is drawn with a pen: lambs, yarn, the moor. One unit is a tenth of the moor's width. */
export const INK = '#2a1538', WOOL = '#fff8ee', T = Math.PI * 2;
export const DYE = ['#ff4545', '#2fcf63', '#3f7bff'], NOT = ['#2ee3ea', '#ff62d6', '#ffdc2b'];
const DARK = ['#c4203a', '#13984f', '#2350d0'], NOTDARK = ['#0fa9c4', '#cf32ac', '#e6a60a'], PALE = ['#ff8f83', '#86eb9c', '#8db4ff'], NOTPALE = ['#a6fbf6', '#ffa6ea', '#fff08a'];
export const dye = q => (q.a ? NOT : DYE)[q.c]; const dark = q => (q.a ? NOTDARK : DARK)[q.c], pale = q => (q.a ? NOTPALE : PALE)[q.c];
export const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const dot = (g, x, y, a, b = a, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, T); };
const fill = (g, c) => { g.fillStyle = c; g.fill(); }, line = (g, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
function cloud(g, r, n, b, sq = .92) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * T + .2; g.moveTo(Math.cos(a) * r + b, Math.sin(a) * r * sq); g.arc(Math.cos(a) * r, Math.sin(a) * r * sq, b, 0, T); } g.moveTo(r, 0); g.ellipse(0, 0, r, r * sq, 0, 0, T); }

/* o: look [x, y], mood '' | 'pull' | 'worry' | 'happy' | 'sleep', t: clock, letters, blink */
export function lamb(g, q, x, y, r, o = {}) {
  const m = o.mood || '', t = (o.t || 0) + (q.id || 0) * 1.7, look = o.look || [0, 0], skin = q.a ? '#fff0dc' : '#3b2536', line2 = q.a ? '#e0bd9c' : '#23131f', hop = m === 'happy' ? Math.abs(Math.sin(t * 7)) * .22 : 0;
  g.save(); g.translate(x, y); g.scale(r, r); g.lineCap = g.lineJoin = 'round';
  if (!o.flat) { dot(g, 0, 1.0, .82 - hop * .5, .2); fill(g, '#1f0c2c55'); }
  g.translate(0, -hop); g.rotate(o.lean || Math.sin(t * 1.3) * .025);
  for (const lx of [-.42, .42]) { g.beginPath(); g.moveTo(lx, .6); g.lineTo(lx + (m === 'pull' ? Math.sin(t * 22) * .09 : 0), .98); line(g, INK, .3); line(g, skin, .2); }
  cloud(g, .64, 9, .32); line(g, INK, .13); fill(g, dye(q)); g.save(); cloud(g, .64, 9, .32); g.clip(); dot(g, -.22, -.24, 1.02, .98); g.globalCompositeOperation = 'source-over'; g.fillStyle = dark(q); g.beginPath(); g.rect(-2, -2, 4, 4); g.ellipse(-.2, -.22, 1.02, .98, 0, 0, T, true); g.fill('evenodd');
  g.strokeStyle = pale(q); g.lineWidth = .075; for (const [a, b, s] of [[-.66, -.3, .15], [-.38, -.68, .14], [-.72, .16, .12], [.1, -.8, .13]]) { g.beginPath(); g.arc(a, b, s, 2.6, 5.6); g.stroke(); } g.restore();
  /* ears: up for up quarks, down for down quarks */
  const flap = Math.sin(t * 2.1) * .06 + (m === 'pull' ? .12 : 0);
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(.33, q.f === 'u' ? -.3 : -.2); g.rotate(q.f === 'u' ? -.98 + flap : .72 - flap); dot(g, .42, 0, .46, .18); line(g, INK, .12); fill(g, skin); dot(g, .44, .01, .29, .085); fill(g, '#ff9db0'); g.restore(); }
  if (q.a) for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(.16, -.5); g.bezierCurveTo(.18, -.98, .62, -.92, .56, -.62); g.bezierCurveTo(.5, -.5, .38, -.58, .42, -.68); line(g, INK, .25); line(g, '#c9b6d8', .14); g.restore(); }
  dot(g, 0, -.02, .42, .5); line(g, INK, .1); fill(g, skin); g.save(); g.translate(0, -.46); g.scale(1, .72); g.beginPath(); for (const [a, b] of [[-.24, .02], [0, -.08], [.24, .02]]) { g.moveTo(a + .2, b); g.arc(a, b, .2, 0, T); } fill(g, dye(q)); g.restore();
  const lx = Math.max(-1, Math.min(1, look[0])) * .05, ly = Math.max(-1, Math.min(1, look[1])) * .05, shut = m === 'sleep' || (Math.sin(t * .9) > .985);
  for (const s of [-1, 1]) { const ex = s * .18 + lx, ey = -.08 + ly; if (shut || m === 'happy') { g.beginPath(); g.arc(ex, ey + (m === 'happy' ? .05 : -.03), .085, m === 'happy' ? Math.PI * 1.1 : .2, m === 'happy' ? Math.PI * 1.9 : 2.9); line(g, q.a ? INK : '#fff', .055); } else { dot(g, ex, ey, m === 'worry' || m === 'pull' ? .135 : .115, m === 'worry' ? .15 : .125); fill(g, '#fff'); if (q.a) line(g, INK, .035); dot(g, ex + lx * 1.1, ey + ly * 1.1, .062); fill(g, INK); } }
  g.beginPath(); g.moveTo(-.06 + lx, .17 + ly); g.lineTo(.06 + lx, .17 + ly); g.lineTo(lx, .23 + ly); g.closePath(); fill(g, q.a ? '#e8798f' : '#ff9db0');
  if (m === 'worry' || m === 'pull') { dot(g, lx, .34 + ly, .085, .07); fill(g, q.a ? '#8c2f45' : '#120811'); } else { g.beginPath(); g.arc(lx, .23 + ly, .1, .5, 2.64); line(g, q.a ? line2 : '#cfa9b6', .04); }
  if (o.letters) { const s = 'RGB'[q.c]; dot(g, 0, .72, .27); fill(g, '#fff'); line(g, INK, .06); g.fillStyle = INK; g.font = '700 .4px DynaPuff, sans-serif'; g.textAlign = 'center'; g.fillText(s, 0, .86); if (q.a) { g.beginPath(); g.moveTo(-.12, .53); g.lineTo(.12, .53); line(g, INK, .05); } }
  g.restore();
}

/* A string of yarn from colour to colour; tight 0 (slack) to 1 (about to snap) */
export function yarn(g, x0, y0, x1, y1, c0, c1, tight = 0, t = 0, w = .32) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy); if (d < .05) return; const nx = -dy / d, ny = dx / d, wide = w * (1 - .55 * tight), hum = tight > .55 ? (tight - .55) * .2 : 0, n = Math.max(6, Math.ceil(d * 9)); g.lineCap = 'round'; g.lineJoin = 'round';
  const at = (s, o) => { const v = o + Math.sin(s * Math.PI) * Math.sin(t * 60 + s * 9) * hum; return [x0 + dx * s + nx * v, y0 + dy * s + ny * v]; }, path = f => { g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(i / n, f(i / n))); };
  const c = g.createLinearGradient(x0, y0, x1, y1); c.addColorStop(0, c0); c.addColorStop(1, c1);
  if (tight > .5) { path(() => 0); line(g, `rgba(255,150,40,${(tight - .5) * 1.1})`, wide + .5 * (tight - .3)); }
  path(() => 0); line(g, INK, wide + .13); line(g, c, wide); g.strokeStyle = '#2a153866'; g.lineWidth = .05; g.beginPath(); const step = .24 * (1 + tight); for (let s = step / 2; s < d; s += step) { const [a, b] = at(s / d, 0), k = wide * .42; g.moveTo(a + nx * k - dx / d * .07, b + ny * k - dy / d * .07); g.lineTo(a - nx * k + dx / d * .07, b - ny * k + dy / d * .07); } g.stroke();
  if (tight > .5) { path(() => 0); line(g, `rgba(255,120,20,${(tight - .5) * .9})`, wide * .5); }
}
export function knot(g, x, y, r = .26) { dot(g, x, y, r); line(g, INK, .12); fill(g, WOOL); g.strokeStyle = '#d9c4d8'; g.lineWidth = .05; for (const a of [.4, 1.5, 2.6]) { dot(g, x, y, r * .8, r * .3, a); g.stroke(); } }
/* A gluon: a ball that leaves colour c, in a ring of anticolour d */
export function gluon(g, x, y, r, c, d, t = 0) { dot(g, x, y, r); line(g, INK, r * .34); fill(g, NOT[d]); g.save(); g.translate(x, y); g.rotate(t * 3); dot(g, 0, 0, r * .62); fill(g, DYE[c]); line(g, INK, r * .13); g.strokeStyle = PALE[c]; g.lineWidth = r * .1; for (const a of [0, 1.05, 2.1]) { dot(g, 0, 0, r * .5, r * .2, a); g.stroke(); } g.restore(); }

/* A proton (orange bell) or a neutron (grey bell): white wool with three coloured quarks looking out */
export function nucleon(g, p, x, y, r, turn = 0, far = 0) {
  g.save(); g.translate(x, y); g.scale(r, r); cloud(g, .68, 9, .3, 1); line(g, INK, .16); fill(g, WOOL); g.save(); cloud(g, .68, 9, .3, 1); g.clip(); g.beginPath(); g.rect(-2, -2, 4, 4); g.ellipse(-.18, -.2, 1, 1, 0, 0, T, true); g.fillStyle = '#e3cfe0'; g.fill('evenodd'); g.restore();
  if (!far) for (let i = 0; i < 3; i++) { const a = turn + i * T / 3 - 1.57; dot(g, Math.cos(a) * .53, Math.sin(a) * .53, .19); line(g, INK, .07); fill(g, DYE[i]); }
  dot(g, 0, 0, far ? .62 : .34); line(g, INK, .1); fill(g, p ? '#ff8a1f' : '#b9adc6'); if (p) { g.beginPath(); g.moveTo(-.17, 0); g.lineTo(.17, 0); g.moveTo(0, -.17); g.lineTo(0, .17); line(g, '#fff', .12); } g.restore();
}
const PACK = { 1: [[0, 0]], 2: [[-.46, 0], [.46, 0]], 3: [[0, -.54], [.48, .28], [-.48, .28]], 4: [[0, -.76], [.5, 0], [0, .76], [-.5, 0]] };
export const pack = A => PACK[A] || Array.from({ length: A }, (_, i) => { const r = .54 * Math.sqrt(i + .4), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; });
export const isP = (i, Z, A) => Math.floor((i + 1) * Z / A) > Math.floor(i * Z / A);
export function nucleus(g, Z, N, x, y, turn = 0, r = .52) { const A = Z + N, c = Math.cos(turn), s = Math.sin(turn); pack(A).forEach(([a, b], i) => nucleon(g, isP(i, Z, A), x + (a * c - b * s) * r / .52, y + (a * s + b * c) * r / .52, r, turn + i)); }

/* The heather moor at sunset. The sky ends at y = 1.3. */
export function moor(g, x0, y0, x1, y1, seed = 1, sky = 1.35) {
  const a = g.createLinearGradient(0, Math.min(y0, -1), 0, sky); a.addColorStop(0, '#ff7a4d'); a.addColorStop(1, '#ffc46b'); g.fillStyle = a; g.fillRect(x0, y0, x1 - x0, sky - y0);
  dot(g, 7.7, sky > 2 ? 8 : .75, sky > 2 ? 1.6 : .95); fill(g, '#ffe9b0');
  const ridge = (h, amp, f, c, p) => { g.beginPath(); g.moveTo(x0, sky + .3); for (let x = x0; x <= x1 + .2; x += .2) g.lineTo(x, sky - h - amp * Math.sin(x * f + p) - amp * .4 * Math.sin(x * f * 2.7 + p)); g.lineTo(x1, sky + .3); fill(g, c); };
  ridge(.62, .3, .7, '#d9607a', 1); ridge(.3, .2, 1.1, '#a5477f', 3); ridge(.04, .05, 1.7, '#6f3a78', 0);
  const m = g.createLinearGradient(0, sky, 0, y1); m.addColorStop(0, '#6f3a78'); m.addColorStop(.35, '#5a2f6c'); m.addColorStop(1, '#432257'); g.fillStyle = m; g.fillRect(x0, sky, x1 - x0, y1 - sky);
  g.lineCap = 'round'; const area = (x1 - x0) * (y1 - sky); for (let i = 0; i < area * .22; i++) { dot(g, x0 + rnd(i * 3 + seed) * (x1 - x0), sky + .5 + rnd(i * 3 + 1 + seed) * (y1 - sky), .5 + rnd(i) * 1.1, .16 + rnd(i + 5) * .22); fill(g, i % 2 ? '#7a42851f' : '#2f154422'); }
  for (let i = 0; i < area * .5; i++) { const x = x0 + rnd(i * 5 + 11 + seed) * (x1 - x0), y = sky + .45 + rnd(i * 5 + 12 + seed) * (y1 - sky), s = .1 + .09 * (y - sky) / 10 + rnd(i) * .06; for (let k = -2; k < 3; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * s * .7, y - s * (2.1 - Math.abs(k) * .45)); line(g, '#3a6b4f99', .04); dot(g, x + k * s * .7, y - s * (2.1 - Math.abs(k) * .45), .045 + s * .15); fill(g, ['#c46fd0aa', '#e58ad0aa', '#9a56b8aa'][(i + k + 9) % 3]); } }
}
export function stones(g, pts, wide, glow) { // a dry stone wall around a group
  const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); }; g.lineJoin = g.lineCap = 'round';
  path(); line(g, '#22102f', wide + .34); path(); line(g, '#8f86a6', wide + .2); g.setLineDash([.34, .06]); path(); line(g, '#b9b1cb', wide + .14); g.setLineDash([]); path(); line(g, '#22102f', wide - .22); path(); const c = glow ? '#fff3dc' : '#5b3a70'; line(g, c, wide - .3); path(); fill(g, c);
}
export function fence(g, x, y, w, h) { const rail = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); line(g, INK, .24); line(g, '#e9b872', .13); }; g.lineCap = 'round'; g.fillStyle = '#ffffff14'; g.fillRect(x, y, w, h); for (const k of [0, .28]) { rail(x, y - k, x + w, y - k); } rail(x, y, x, y + h); rail(x + w, y, x + w, y + h); for (const [a, b] of [[x, y], [x + w / 2, y], [x + w, y], [x, y + h / 2], [x + w, y + h / 2], [x, y + h], [x + w, y + h]]) { g.beginPath(); g.moveTo(a, b + .12); g.lineTo(a, b - .5); line(g, INK, .34); line(g, '#c98a45', .21); } }
export function hedge(g, y, x0, x1) { for (const [c, o, r] of [[INK, .1, .5], ['#1f7a55', 0, .43], ['#36a56a', -.14, .28]]) { g.beginPath(); for (let x = x0 - .3, i = 0; x < x1 + .5; x += .46, i++) { const b = r * (.85 + rnd(i) * .3); g.moveTo(x + b, y + o); g.arc(x, y + o + (i % 2) * .08, b, 0, T); } fill(g, c); } }
export function arrow(g, x, y, dx, dy, w, c, edge = INK) { const d = Math.hypot(dx, dy); if (d < .1) return; const ux = dx / d, uy = dy / d, h = Math.min(w * 3, d), p = () => { g.beginPath(); g.moveTo(x - uy * w / 2, y + ux * w / 2); g.lineTo(x + dx - ux * h - uy * w / 2, y + dy - uy * h + ux * w / 2); g.lineTo(x + dx - ux * h - uy * w * 1.4, y + dy - uy * h + ux * w * 1.4); g.lineTo(x + dx, y + dy); g.lineTo(x + dx - ux * h + uy * w * 1.4, y + dy - uy * h - ux * w * 1.4); g.lineTo(x + dx - ux * h + uy * w / 2, y + dy - uy * h - ux * w / 2); g.lineTo(x + uy * w / 2, y - ux * w / 2); g.closePath(); }; g.lineJoin = 'round'; p(); line(g, edge, .12); fill(g, c); }
