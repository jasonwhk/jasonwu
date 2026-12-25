/* Everything is drawn here. Animals stand on 0, 0 and are about 1 high. */
export const C = { ink: '#2b1742', blue: '#1f4fc4', red: '#e0263c', yellow: '#ffd23e', snow: '#ffffff', shade: '#c9def5', sea: '#13a9ab', deep: '#0b8290', far: '#0a9399' };
export const FLOCK = [C.red, C.blue, '#0b8a4b', '#a033c9'];
const TAU = Math.PI * 2;
const el = (c, x, y, a, b, f, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } };
const ink = (c, w = .045) => { c.strokeStyle = C.ink; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const path = (c, d, f) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } return p; };
const inkP = (c, p, w = .045) => { c.strokeStyle = C.ink; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
const eyes = (c, x, y, d, r, shut) => { for (const s of [-1, 1]) if (shut) { c.beginPath(); c.arc(x + s * d, y + r, r * 1.3, Math.PI * 1.1, Math.PI * 1.9); ink(c, .04); } else el(c, x + s * d, y, r, r * 1.2, C.ink); };

export function bearHead(c, happy) {
  for (const s of [-1, 1]) { el(c, s * .24, -.24, .1, .1, C.snow); ink(c); el(c, s * .24, -.24, .045, .045, '#f3a3a8'); }
  el(c, 0, 0, .34, .3, C.snow); ink(c);
  el(c, 0, .1, .16, .12, C.shade); eyes(c, 0, -.05, .14, .034, happy);
  el(c, 0, .05, .06, .042, C.ink); c.beginPath(); c.arc(0, .1, .06, .2, Math.PI - .2); ink(c, .032);
}
export function penguinHead(c, happy) {
  el(c, 0, 0, .31, .3, '#3a2a63'); ink(c);
  el(c, -.115, .03, .15, .18, C.snow); el(c, .115, .03, .15, .18, C.snow); eyes(c, 0, -.02, .115, .034, happy);
  c.beginPath(); c.moveTo(-.08, .07); c.lineTo(.08, .07); c.lineTo(0, .19); c.closePath(); c.fillStyle = '#ff9d1e'; c.fill(); ink(c, .035);
}
export function bear(c, happy, t = 0) {
  const up = happy ? Math.sin(t * 14) * .06 : 0;
  for (const s of [-1, 1]) { el(c, s * .2, -.06, .15, .09, C.snow); ink(c); }
  el(c, 0, -.32, .34, .32, C.snow); ink(c); el(c, 0, -.27, .19, .2, C.shade);
  for (const s of [-1, 1]) { c.save(); c.translate(s * .31, -.42); c.rotate(s * (happy ? -2.3 + up * 4 : -.35)); el(c, 0, .12, .09, .18, C.snow); ink(c); c.restore(); }
  c.save(); c.translate(0, -.78 - Math.abs(up)); bearHead(c, happy); c.restore();
  const p = path(c, 'M-.27-.57Q0-.44.27-.57L.25-.46Q0-.33-.25-.46Z', C.blue); inkP(c, p, .035); const q = path(c, 'M.1-.45L.24-.47L.27-.2L.13-.2Z', C.blue); inkP(c, q, .035);
}
export function penguin(c, happy, t = 0) {
  const up = happy ? Math.sin(t * 16) * .06 : 0;
  for (const s of [-1, 1]) { el(c, s * .13, -.03, .12, .055, '#ff9d1e'); ink(c); }
  el(c, 0, -.36, .29, .35, '#3a2a63'); ink(c); el(c, 0, -.31, .2, .27, C.snow);
  for (const s of [-1, 1]) { c.save(); c.translate(s * .26, -.52); c.rotate(s * (happy ? -1.9 + up * 5 : -.3)); el(c, 0, .16, .065, .2, '#3a2a63'); ink(c, .04); c.restore(); }
  c.save(); c.translate(0, -.8 - Math.abs(up)); penguinHead(c, happy); c.restore();
  const p = path(c, 'M-.24-.6Q0-.47.24-.6L.23-.49Q0-.36-.23-.49Z', C.red); inkP(c, p, .035); const q = path(c, 'M-.1-.48L-.23-.5L-.26-.24L-.12-.22Z', C.red); inkP(c, q, .035);
}
/* The tern flies to the right; its middle is on 0, 0. `mail` is the colour of the letter. */
export function tern(c, t, mail = C.red, w = 1) {
  const f = Math.sin(t * 9) * w;
  const back = `M.02-.03Q-.16 ${-.2 - .34 * f}-.52 ${-.24 - .5 * f}Q-.3 ${-.02 - .16 * f}-.16.04Z`;
  inkP(c, path(c, back, '#b9cdea'), .04);
  inkP(c, path(c, 'M-.32.03L-.78-.1L-.52.05L-.76.17L-.28.12Z', C.snow), .04);
  inkP(c, path(c, 'M.44-.02Q.38-.2.2-.17Q-.1-.14-.36.04Q-.1.2.14.15Q.4.12.44-.02Z', C.snow), .045);
  path(c, 'M.45-.03Q.4-.21.2-.17Q.1-.15.04-.12Q.24-.1.45-.03Z', C.ink);
  inkP(c, path(c, 'M.43-.05L.72.02L.42.05Z', C.red), .03);
  el(c, .31, -.035, .026, .026, C.snow);
  c.save(); c.translate(.66, .14); c.rotate(.12 + f * .06); c.beginPath(); c.rect(-.17, -.1, .34, .23); c.fillStyle = C.snow; c.fill(); ink(c, .035); c.beginPath(); c.moveTo(-.17, -.1); c.lineTo(0, .04); c.lineTo(.17, -.1); ink(c, .03); el(c, 0, .04, .05, .05, mail); c.restore();
  const front = `M.12.02Q-.04 ${-.12 - .5 * f}-.34 ${-.2 - .78 * f}Q-.24 ${.02 - .26 * f}-.14.08Q0 .1.12.02Z`;
  inkP(c, path(c, front, C.snow), .045);
}
export function walrus(c, t) { // a head out of the water, chin on 0, 0
  el(c, 0, -.42, .52, .46, '#a8553f'); ink(c, .04); el(c, -.12, -.6, .3, .2, '#bd6a50');
  eyes(c, 0, -.56, .2, .045); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .3, -.72); c.lineTo(s * .14, -.68 + .02 * Math.sin(t * 8)); ink(c, .045); }
  for (const s of [-1, 1]) { inkP(c, path(c, `M${s * .06}-.24L${s * .24}-.24Q${s * .23}.1 ${s * .12}.22Q${s * .06}.05 ${s * .06}-.24Z`, '#fff3cf'), .035); }
  for (const s of [-1, 1]) { el(c, s * .15, -.28, .2, .16, '#e8b79d'); ink(c, .04); for (let k = 0; k < 4; k++) el(c, s * (.08 + .05 * k), -.29 + (k % 2) * .06, .013, .013, C.ink); }
  el(c, 0, -.4, .08, .05, C.ink);
}
export function seal(c) {
  el(c, 0, -.36, .4, .42, '#7d8fb8'); ink(c, .04); el(c, -.1, -.54, .22, .17, '#93a4ca');
  for (const s of [-1, 1]) { el(c, s * .17, -.46, .1, .11, C.snow); ink(c, .035); el(c, s * .16, -.45, .05, .06, C.ink); c.beginPath(); for (const k of [-1, 1]) { c.moveTo(s * .16, -.22); c.lineTo(s * .44, -.24 + k * .06); } ink(c, .022); }
  el(c, 0, -.24, .17, .11, '#c4cfe8'); el(c, 0, -.3, .06, .04, C.ink);
}
export function fish(c) {
  inkP(c, path(c, 'M.2 0Q.05-.2-.16-.12Q-.26-.08-.3 0L-.46-.16L-.42 0L-.46.16L-.3 0Q-.26.08-.16.12Q.05.2.2 0Z', '#ff8a3c'), .045); inkP(c, path(c, 'M-.3 0Q-.1-.2.12-.16Q.36-.12.4 0Q.36.12.12.16Q-.1.2-.3 0Z', '#ff8a3c'), .045); el(c, .24, -.04, .03, .03, C.ink);
}
const SCENE = {
  palm(c) { inkP(c, path(c, 'M-.05 0Q.02-.4.1-.66L.17-.64Q.12-.36.08 0Z', '#b8743a')); for (const [x, y, q] of [[-.36, -.62, -.3], [-.22, -.92, -.1], [.28, -.98, .1], [.56, -.76, .2], [.46, -.5, .3]]) inkP(c, path(c, `M.13-.68Q${x * .4 + .06} ${y - .14} ${x} ${y}Q${x * .5 + .1} ${y + .1} .13-.68Z`, '#1fa25a'), .04); },
  lighthouse(c) { inkP(c, path(c, 'M-.19 0L-.12-.68L.12-.68L.19 0Z', C.snow)); path(c, 'M-.175-.14L-.155-.34L.155-.34L.175-.14Z', C.red); path(c, 'M-.138-.5L-.125-.64L.125-.64L.138-.5Z', C.red); inkP(c, path(c, 'M-.1-.7H.1V-.86H-.1Z', C.yellow)); inkP(c, path(c, 'M-.15-.86L0-1.02L.15-.86Z', C.red)); },
  volcano(c) { el(c, -.05, -.86, .13, .1, '#ffe9dd'); el(c, .1, -.98, .16, .12, '#ffe9dd'); inkP(c, path(c, 'M-.5 0Q-.24-.2-.14-.62H.16Q.24-.2.5 0Z', '#7a4a78')); path(c, 'M-.14-.62H.16Q.18-.5.1-.44Q.06-.3.0-.42Q-.06-.34-.11-.48Z', '#ff6a2b'); },
  tent(c) { inkP(c, path(c, 'M-.42 0L0-.66L.42 0Z', C.red)); inkP(c, path(c, 'M-.13 0L0-.4L.13 0Z', C.ink)); c.beginPath(); c.moveTo(0, -.66); c.lineTo(0, -.9); ink(c); path(c, 'M0-.9L.2-.82L0-.75Z', C.yellow); },
  bear, penguin,
};
export const AT = { bear: [0, 0, 1], penguin: [0, 0, -1], palm: [1, 0, 0], volcano: [-1, 0, 0], lighthouse: [0, 1, 0], tent: [0, -1, 0] };

/* The little planet. cam: { x, y, r, yaw, tip }. */
export function project(cam, p) {
  const { yaw, tip, x, y, r } = cam, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip);
  return [x + r * (p[1] * cy - p[0] * sy), y - r * (p[2] * ct - st * (p[0] * cy + p[1] * sy)), p[2] * st + ct * (p[0] * cy + p[1] * sy)];
}
const blob = (at, size, seed) => { // a wobbly round piece of land
  const u = Math.abs(at[2]) > .5 ? [1, 0, 0] : [0, 0, 1], v = [at[1] * u[2] - at[2] * u[1], at[2] * u[0] - at[0] * u[2], at[0] * u[1] - at[1] * u[0]];
  return Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, s = size * (1 + .1 * Math.sin(a * 3 + seed) + .07 * Math.sin(a * 5 + seed * 2) + .04 * Math.sin(a * 9)), c = Math.cos(s), q = Math.sin(s); return at.map((_, k) => at[k] * c + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * q); });
};
const LAND = Object.entries(AT).map(([k, at], i) => ({ k, at, p: blob(at, i < 2 ? .5 : .23, i * 1.7), f: i < 2 ? C.snow : '#ffe08a' }));
function land(c, cam, front) {
  for (const L of LAND) {
    const s = L.p.map(p => project(cam, p)); if (!s.some(q => front ? q[2] > 0 : q[2] < 0)) continue;
    c.beginPath(); for (const q of s) { let [x, y, d] = q; if (front ? d < 0 : d > 0) { const l = Math.hypot(x - cam.x, y - cam.y) || 1; x = cam.x + (x - cam.x) / l * cam.r; y = cam.y + (y - cam.y) / l * cam.r; } c.lineTo(x, y); }
    c.closePath(); c.fillStyle = front ? L.f : C.far; c.fill();
  }
}
export function ring(c, cam, pts, front) { let on = false; c.beginPath(); for (const p of pts) { const q = project(cam, p), v = front ? q[2] >= 0 : q[2] < 0; if (v) on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = v; } }
const circle = f => Array.from({ length: 73 }, (_, i) => f(i / 72 * TAU));
const EQ = circle(a => [Math.cos(a), Math.sin(a), 0]), MER = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4].map(m => circle(a => [Math.sin(a) * Math.cos(m), Math.sin(a) * Math.sin(m), Math.cos(a)]));
export function sprite(c, cam, k, t, happy, size = .5) {
  const p = AT[k], q = project(cam, p), o = project(cam, p.map(v => v * 1.2)), dx = o[0] - q[0], dy = o[1] - q[1] - cam.r * .07;
  c.save(); c.globalAlpha = q[2] < -.35 ? .5 : 1; c.translate(q[0], q[1]); c.rotate(Math.atan2(dx, -dy)); const s = cam.r * size * (p[2] ? 1 : .8); c.scale(s, s); SCENE[k](c, happy === k, t); c.restore();
}
/* mid draws what flies: it is called with false for the far side and true for the near side. */
export function planet(c, cam, t, happy, mid) {
  const { x, y, r } = cam, far = Object.keys(AT).filter(k => project(cam, AT[k])[2] < 0);
  for (const k of far) sprite(c, cam, k, t, happy);
  mid(false);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.fillStyle = C.deep; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.beginPath(); c.arc(x - r * .16, y - r * .16, r * 1.02, 0, TAU); c.fillStyle = C.sea; c.fill();
  land(c, cam, false);
  for (const k of far) if (!AT[k][2]) { const q = project(cam, AT[k]); c.save(); c.globalAlpha = .3; c.translate(q[0], q[1] + r * .1); c.scale(r * .4, r * .4); SCENE[k](c, false, t); c.restore(); }
  c.lineWidth = Math.max(1, r * .012); c.strokeStyle = '#ffffff55'; for (const m of [EQ, ...MER]) { ring(c, cam, m, true); c.stroke(); }
  c.strokeStyle = '#ffffff1c'; ring(c, cam, EQ, false); c.stroke();
  land(c, cam, true);
  c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); c.arc(x - r * .16, y - r * .16, r * 1.02, 0, TAU, true); c.fillStyle = '#2b174230'; c.fill('evenodd');
  c.restore();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = C.ink; c.lineWidth = r * .03; c.stroke();
  for (const k of Object.keys(AT)) if (!far.includes(k)) sprite(c, cam, k, t, happy);
  mid(true);
}
export function sky(c, w, h, t) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff6f4f'); g.addColorStop(1, '#ffb199'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  el(c, w * .84, h * .2, Math.min(w, h) * .13, Math.min(w, h) * .13, '#ffe08a');
  for (const [x, y, s, v] of [[.12, .22, 1, 3], [.9, .62, 1.25, 5], [.2, .78, .8, 4], [.62, .1, .6, 2]]) { const X = ((x * w + t * v) % (w + 160)) - 60, q = s * 26; c.fillStyle = '#ffd3c2'; c.beginPath(); c.arc(X, h * y, q * .6, 0, TAU); c.arc(X + q * .8, h * y - q * .35, q * .75, 0, TAU); c.arc(X + q * 1.7, h * y, q * .55, 0, TAU); c.rect(X, h * y, q * 1.7, q * .55); c.fill(); }
}
export function snowfield(c, w, h) {
  c.fillStyle = '#d5e6fa'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const y = h * (i + .3) / 8.5; c.beginPath(); c.moveTo(-20, y); c.bezierCurveTo(w * .3, y - 30 - i * 3, w * .6, y + 34, w + 20, y - 12 + (i % 3) * 14); c.lineTo(w + 20, y + 16 + (i % 2) * 12); c.bezierCurveTo(w * .6, y + 48, w * .3, y - 8, -20, y + 20); c.closePath(); c.fillStyle = i % 2 ? '#e6f0fd' : '#c6dbf5'; c.fill(); }
}
export function arrow(c, x, y, dx, dy, w, col, head = 1) { // from x, y; y points up
  const l = Math.hypot(dx, dy); if (l < 1.2) return; const a = Math.atan2(-dy, dx), k = Math.min(w * 2.6 * head, l * .6);
  c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(l - k, 0); c.stroke(); c.beginPath(); c.moveTo(l, 0); c.lineTo(l - k, -k * .62); c.lineTo(l - k, k * .62); c.closePath(); c.fill(); c.restore();
}
/* An igloo from above. Its roof is the dial: radius r stands for an arrow of length 1. */
export function igloo(c, x, y, r, hot) {
  const R = r * 1.1; c.save(); c.translate(x, y);
  el(c, R * .12, R * .14, R, R, '#9dbde4');
  c.beginPath(); c.roundRect(-R * .3, R * .7, R * .6, R * .5, R * .12); c.fillStyle = '#eaf3ff'; c.fill(); ink(c, Math.max(1.5, r * .04));
  el(c, 0, 0, R, R, C.snow); ink(c, Math.max(1.8, r * .05));
  c.strokeStyle = hot ? '#e0b93e' : C.shade; c.lineWidth = Math.max(1, r * .028);
  for (const [q, n, o] of [[.36, 5, .3], [.7, 9, 0], [1.02, 14, .2]]) { c.beginPath(); c.arc(0, 0, r * q, 0, TAU); c.stroke(); for (let i = 0; i < n; i++) { const a = o + i / n * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * q, Math.sin(a) * r * q); c.lineTo(Math.cos(a) * r * (q - .33), Math.sin(a) * r * (q - .33)); c.stroke(); } }
  c.restore();
}
export function heads(c, i, n, x, y, s) { for (let q = 0; q < n; q++) { c.save(); c.translate(x + (q - (n - 1) / 2) * s * .84, y); c.scale(s, s); (i >> (n - 1 - q) & 1 ? penguinHead : bearHead)(c); c.restore(); } }

/* Stamps. The yellow slice shows how far a turn goes, and its tilt shows round which axis. */
const FIELD = { X: C.red, V: C.red, H: C.blue, Z: '#0b8290', S: '#0b8290', T: '#0b8290', tilt: C.red, spin: '#0b8290', CZ: '#7a2f9c', M: '#e86a12', W: '#0d5f86', L: '#5a6796' };
const SLICE = { X: [1, 0, .5], V: [1, 0, .25], tilt: [1, 0, .25], Z: [.42, 0, .5], S: [.42, 0, .25], T: [.42, 0, .125], spin: [.42, 0, .25], H: [.42, -Math.PI / 4, .5] };
export function stamp(id, n, w = 104, h = 120) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), g = id.replace(/\d$/, ''), q = /\d$/.test(id) ? +id.slice(-1) : 0;
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i <= 8; i++) for (const y of [0, h]) { c.beginPath(); c.arc(i * w / 8, y, 4, 0, TAU); c.fill(); } for (let i = 0; i <= 9; i++) for (const x of [0, w]) { c.beginPath(); c.arc(x, i * h / 9, 4, 0, TAU); c.fill(); }
  c.globalCompositeOperation = 'source-over'; c.fillStyle = FIELD[g]; c.fillRect(10, 10, w - 20, h - 20); c.beginPath(); c.rect(10, 10, w - 20, h - 20); c.clip();
  if (SLICE[g]) {
    const [k, tilt, part] = SLICE[g], r = 25; c.save(); c.translate(w / 2, 40); el(c, 0, 0, r, r, '#ffffff'); c.rotate(tilt);
    if (k < 1) { c.beginPath(); c.moveTo(0, -r - 6); c.lineTo(0, r + 6); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke(); }
    el(c, 0, 0, r, r * k, k < 1 ? '#bfe3ea' : '#ffd9d3'); c.save(); c.scale(1, k); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + part * TAU); c.closePath(); c.restore(); c.fillStyle = C.yellow; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.restore();
  } else if (g === 'W') { c.translate(w / 2, 88); c.scale(78, 78); walrus(c, 0); return cv.toDataURL(); }
  else if (g === 'L') { c.translate(w / 2, 104); c.scale(100, 100); seal(c); return cv.toDataURL(); }
  else if (g === 'M') { c.fillStyle = '#ffffff'; c.fillRect(18, 38, w - 36, 5); for (const [x, a, b] of [[32, 26, 0], [52, 26, 0], [72, 0, 18]]) { arrow(c, x, 40, 0, a - b, 6, C.yellow); } }
  else if (g === 'CZ') { for (const s of [-1, 1]) { c.save(); c.translate(w / 2 + s * 19, 40); c.scale(46, 46); penguinHead(c); c.restore(); } }
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const name = { M: 'Mirror', tilt: 'Tilt', spin: 'Spin' }[g] || g;
  c.font = `${name.length > 2 ? 22 : 38}px "Fugaz One", sans-serif`; c.fillText(name, w / 2 - (q ? 11 : 0), 102 - (name.length > 2 ? 4 : 0));
  if (q) { el(c, w / 2 + 19, 89, 13, 13, '#fff'); c.fillStyle = FLOCK[q - 1]; c.font = '700 21px Gabarito, sans-serif'; c.fillText(q, w / 2 + 19, 96); }
  return cv.toDataURL();
}
export function icon(f, s = 64) { const cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d'); c.translate(s / 2, s * .54); c.scale(s * 1.2, s * 1.2); f(c); return cv.toDataURL(); }
export function placeIcon(k, s = 64) { const cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d'); c.translate(s / 2, s * .96); c.scale(s * .85, s * .85); SCENE[k](c); return cv.toDataURL(); }
