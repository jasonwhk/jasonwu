// Cut to the Quick: the fighters. Everybody is drawn facing right with the feet at 0,0 and about 180 high; the game mirrors whoever stands on the right.
const Art = (() => {
const INK = '#1c1826', PAPER = '#f6ecd6';
const cache = new Map(), path = d => cache.get(d) || cache.set(d, new Path2D(d)).get(d);
let c, flat = null; // flat: one colour for everything, used for the silhouettes
const col = f => flat || f;
function P(d, fill, lw = 3, line = INK) { const p = path(d); if (fill) { c.fillStyle = col(fill); c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = col(line); c.stroke(p); } }
function E(x, y, rx, ry, fill, lw = 3, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); if (fill) { c.fillStyle = col(fill); c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = col(INK); c.stroke(); } }
function eye(x, y, r, mood, iris) {
  if (flat) return; if (mood === 'hurt') { c.lineWidth = 2.6; c.strokeStyle = INK; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y); c.lineTo(x - r, y + r); c.stroke(); return; }
  if (mood === 'shut') { c.lineWidth = 2.8; c.strokeStyle = INK; c.beginPath(); c.arc(x, y - 1, r, .2, 2.9); c.stroke(); return; }
  E(x, y, r, r * 1.1, iris || INK, iris ? 2 : 0); if (iris) E(x + 1, y, r * .42, r * .6, INK, 0); else E(x + r * .3, y - r * .4, r * .3, r * .3, '#fff', 0);
  c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.moveTo(x - r - 3, y - r - 4); c.lineTo(x + r + 3, y - r + 1); c.stroke();
}
// heads: 0,0 is the middle of the skull, the nose points right
const shiba = (coat, light) => m => {
  P('M-20 -12 L-22 -42 L2 -25Z', coat); P('M4 -24 L14 -45 L22 -16Z', coat); P('M9 -26 L14 -36 L18 -20Z', light, 0);
  P('M-27 2 C-28 -20 -10 -30 6 -28 C20 -26 26 -14 27 -4 C38 -2 45 3 43 9 C40 17 26 21 12 23 C-10 26 -26 18 -27 2Z', coat);
  P('M-20 13 C-8 6 4 12 14 4 C22 -2 34 0 41 5 C42 12 30 19 12 21.500 C-4 24 -14 20 -20 13Z', light, 0); P('M20 13 C28 14 35 12 40 9', 0, 2.4); E(41, 3, 4.500, 4, INK, 0); E(10, -17, 4, 2.600, light, 0, .3); eye(13, -5, 4, m); };
const HEAD = {
  mame: shiba('#e08a3c', '#fbeed8'), kuro: shiba('#3d3a4a', '#f1dcc0'),
  ponta(m) { E(-14, -23, 9, 9, '#5b4636'); E(12, -25, 8, 8, '#5b4636'); P('M-30 2 C-30 -20 -12 -28 4 -28 C22 -28 28 -12 30 -2 C40 0 44 6 41 11 C36 20 20 24 4 24 C-18 24 -30 16 -30 2Z', '#a98a66'); P('M-4 -6 C6 -14 22 -12 26 -4 C24 6 10 12 0 8 C-6 5 -8 -1 -4 -6Z', '#4a382d', 0); P('M12 11 C22 2 36 1 41 7 C40 16 24 22 10 21Z', '#eadbc0', 0); P('M20 15 C28 17 34 15 38 12', 0, 2.4); E(40, 5, 4.500, 4, INK, 0); E(13, -3, 6, 6, '#fff', 0); eye(14, -3, 3.500, m); },
  gama(m) { P('M-34 8 C-34 -10 -22 -18 -8 -18 C10 -20 36 -10 42 4 C44 16 28 24 4 24 C-18 24 -34 20 -34 8Z', '#7f9a4a'); P('M-22 20 C-4 12 24 14 40 8 C38 18 22 23 4 23 C-8 23 -16 22 -22 20Z', '#e7dfae', 0); P('M-10 12 C8 16 28 12 42 4', 0, 2.800); E(6, -17, 12, 11, '#7f9a4a'); E(-20, -4, 3, 2.500, '#5f7836', 0); E(-26, 6, 2.500, 2, '#5f7836', 0); eye(8, -17, 7, m, '#f0c23a'); },
  tsuru(m) { P('M-12 44 C-18 20 -14 6 -12 -4 C-10 -22 10 -26 20 -14 L64 -4 L20 2 C10 12 8 26 14 46Z', '#fbf7ee'); P('M-13 44 C-18 20 -14 6 -11 -4 C-4 4 -4 24 -2 45Z', INK, 0); P('M20 -13 L64 -4 L20 2 C23 -4 23 -9 20 -13Z', '#c9a75c'); P('M-9 -13 C-2 -25 12 -23 18 -15 C10 -13 0 -11 -9 -13Z', '#d3342a', 2.400); eye(10, -7, 3.200, m); },
  saru(m) { E(-22, 0, 8, 9, '#dba287'); P('M-28 4 C-32 -20 -14 -34 6 -31 C26 -30 32 -12 30 2 C30 18 16 26 2 26 C-16 27 -26 18 -28 4Z', '#b9a58c'); P('M2 -12 C10 -20 26 -16 28 -6 C38 2 38 14 28 19 C14 24 4 18 3 8 C-4 2 -4 -7 2 -12Z', '#d9685a', 2.400); P('M16 14 C24 16 31 14 34 10', 0, 2.400); E(33, 1, 1.600, 1.600, INK, 0); eye(15, -5, 3.600, m); },
  kame(m) { P('M-16 40 C-22 20 -24 0 -14 -12 C-2 -26 26 -22 34 -6 C40 4 36 14 24 18 C10 20 6 30 8 42Z', '#8fae7d'); P('M16 17 C22 22 22 40 14 50 C8 40 6 26 6 18Z', '#fbf7ee', 2.400); P('M18 8 C26 9 33 7 36 3', 0, 2.400); if (!flat) { P('M4 -14 C12 -20 24 -16 26 -8 C18 -12 10 -10 4 -14Z', '#fbf7ee', 2); } eye(16, -4, 3.600, m === 'ready' ? 'shut' : m); },
  kitsune(m) { P('M-20 -10 L-20 -50 L2 -24Z', '#f8f2e6'); P('M2 -24 L16 -51 L22 -14Z', '#f8f2e6'); P('M7 -26 L15 -41 L18 -19Z', '#d3342a', 0); P('M-26 2 C-26 -20 -8 -28 8 -26 C20 -23 26 -13 30 -6 L56 7 C52 13 38 16 22 19 C-2 25 -26 20 -26 2Z', '#f8f2e6'); P('M30 14 C40 13 48 11 54 8', 0, 2.200); E(55, 6, 3.500, 3.200, INK, 0); P('M20 -14 L30 -18', 0, 3, '#d3342a'); P('M-6 8 L10 11 M-6 14 L9 15', 0, 2.200, '#d3342a'); eye(15, -4, 3.200, m); },
  inoshishi(m) { P('M-20 -14 L-26 -38 L-2 -26Z', '#5a3b32'); P('M-32 4 C-34 -20 -14 -32 6 -30 C24 -28 32 -14 38 -8 L52 -6 L52 14 L36 16 C28 26 10 30 -8 28 C-24 26 -32 18 -32 4Z', '#7a5244'); P('M42 -8 C50 -11 58 -8 58 4 C58 15 50 17 44 14Z', '#d99a86'); E(50, 0, 2, 3, INK, 0); E(50, 9, 2, 2.600, INK, 0); P('M28 18 C30 8 36 2 42 -2 C42 8 38 16 34 20Z', '#fff6e0', 2.400); P('M-10 -30 L-18 -44 M-20 -20 L-34 -30', 0, 3.500, '#3a2620'); eye(16, -7, 4, m); },
  karasu(m) { P('M-28 4 C-30 -18 -12 -30 6 -28 C22 -26 26 -16 28 -9 C46 -8 60 2 64 14 C50 10 36 14 24 14 C10 26 -26 26 -28 4Z', '#2b2a3c', 3, flat ? INK : '#0f0d18'); P('M26 -9 C46 -8 60 2 64 14 C50 9 36 13 24 13 C28 6 29 -2 26 -9Z', '#e3a02c'); P('M26 3 C38 4 50 7 62 13', 0, 2.200); eye(12, -8, 5, m, '#f6d34a'); },
};
// what each fighter loses when beaten. Drawn in head space.
const PROP = {
  mame() { P('M-38 -20 C-20 -32 -6 -44 0 -52 C8 -44 22 -32 42 -20 C20 -12 -16 -12 -38 -20Z', '#d9b25a'); P('M0 -51 L-18 -16 M0 -51 L2 -14 M0 -51 L22 -16', 0, 1.800, '#8d6a2a'); },
  kuro() { P('M-29 -14 C-10 -22 12 -22 27 -10 L28 -3 C10 -14 -10 -13 -29 -5Z', '#d3342a'); P('M-28 -10 L-50 -18 L-46 -8Z M-28 -8 L-52 2 L-40 6Z', '#d3342a'); },
  ponta() { P('M-46 -14 C-24 -44 22 -46 46 -14 C24 -6 -22 -6 -46 -14Z', '#d9b25a'); P('M-2 -38 L-26 -10 M0 -38 L0 -8 M2 -38 L26 -10 M-30 -24 C-10 -18 10 -18 30 -24', 0, 1.800, '#8d6a2a'); },
  gama() { P('M-52 -26 C-44 -60 30 -66 56 -28 C44 -34 36 -30 28 -24 C16 -32 -4 -32 -12 -22 C-24 -32 -40 -32 -52 -26Z', '#3f8f5b'); P('M0 -56 C-14 -46 -26 -38 -34 -30 M0 -56 C0 -46 0 -38 2 -30 M0 -56 C16 -50 30 -42 38 -32', 0, 2, '#1f5a3a'); },
  tsuru() { P('M-22 60 L-6 -58', 0, 5); P('M-68 -36 C-52 -76 -2 -88 34 -62 C46 -54 54 -42 58 -28 C36 -36 -30 -44 -68 -36Z', '#d3342a'); P('M-8 -76 C-26 -66 -38 -52 -44 -39 M-8 -76 C-8 -62 -6 -48 -4 -38 M-8 -76 C10 -66 24 -50 32 -33', 0, 2.200, '#f6ecd6'); },
  saru() { P('M-20 -30 C-8 -42 14 -42 26 -28 L24 -18 C10 -28 -8 -28 -20 -20Z', '#fdfaf2'); P('M-6 -38 L-10 -25 M4 -39 L4 -26', 0, 2.600, '#4a7fb0'); },
  kame() { P('M-16 -20 C-26 -30 -20 -48 4 -48 C26 -48 32 -32 22 -20Z', '#7b4a3a'); P('M24 -38 L42 -46 L40 -36 L26 -28Z', '#7b4a3a'); P('M-18 -42 C-14 -66 20 -66 24 -42', 0, 4); E(3, -50, 5, 4, '#c98b4a', 2.400); P('M-16 -34 L22 -34', 0, 2.400, '#c98b4a'); },
  kitsune() { c.save(); c.translate(-18, -18); c.rotate(-.5); P('M-18 -14 L-14 -34 L-2 -20 L10 -34 L14 -14 C16 6 4 20 -2 22 C-10 20 -20 6 -18 -14Z', '#d3342a'); P('M-12 -6 L-5 -2 M8 -6 L1 -2 M-8 8 C-4 12 0 12 4 8', 0, 2.600, '#f6ecd6'); c.restore(); },
  inoshishi() { P('M-36 0 C-40 -34 -14 -48 8 -44 C28 -40 34 -26 34 -15 L-6 -14 L-16 14 L-42 18Z', '#34466f'); P('M-38 4 L-14 6 M-37 -8 L-10 -7', 0, 2.400, '#e3b23c'); P('M10 -38 C-6 -52 -8 -72 2 -86 C2 -68 10 -58 20 -56 C32 -58 38 -68 40 -84 C48 -68 40 -48 26 -38Z', '#e3b23c'); E(18, -40, 6, 6, '#d3342a', 2.400); },
  karasu() { P('M-12 -28 L-6 -52 L14 -52 L20 -28 C10 -33 -2 -33 -12 -28Z', '#d3342a'); P('M-20 -20 C-4 -30 14 -30 27 -18', 0, 3, '#f6ecd6'); },
};
const TAIL = {
  mame() { P('M-22 -84 C-56 -84 -66 -118 -42 -126 C-22 -130 -16 -108 -30 -106 C-24 -100 -16 -94 -14 -88Z', '#e08a3c'); P('M-42 -122 C-28 -124 -24 -112 -32 -109', 0, 4, '#fbeed8'); },
  kuro() { P('M-22 -84 C-56 -84 -66 -118 -42 -126 C-22 -130 -16 -108 -30 -106 C-24 -100 -16 -94 -14 -88Z', '#3d3a4a'); },
  ponta() { P('M-22 -80 C-60 -60 -92 -76 -96 -96 C-84 -112 -46 -112 -20 -92Z', '#a98a66'); P('M-84 -108 C-76 -96 -78 -84 -84 -74 C-92 -80 -96 -90 -96 -96 C-94 -102 -90 -106 -84 -108Z', '#4a382d', 0); P('M-62 -109 C-54 -96 -56 -82 -62 -69', 0, 9, '#4a382d'); },
  kame() { P('M-8 -74 C-60 -60 -74 -110 -48 -138 C-32 -152 -8 -146 0 -132Z', '#4f6f4a'); P('M-52 -90 L-34 -96 L-28 -118 L-44 -132 M-34 -96 L-14 -84 M-28 -118 L-8 -124', 0, 2.600); },
  kitsune() { P('M-20 -82 C-62 -60 -108 -84 -104 -132 C-92 -116 -84 -118 -76 -120 C-58 -120 -36 -108 -18 -94Z', '#f8f2e6'); P('M-104 -132 C-92 -116 -84 -118 -76 -120 C-78 -108 -86 -100 -100 -100 C-104 -110 -105 -122 -104 -132Z', '#d3342a', 0); P('M-22 -86 C-50 -78 -72 -84 -88 -98', 0, 2.200); },
  karasu() { P('M4 -128 C-30 -150 -74 -150 -104 -124 L-88 -116 L-100 -98 L-80 -98 L-86 -78 L-64 -84 L-60 -62 L-20 -80Z', '#2b2a3c', 3, flat ? INK : '#0f0d18'); P('M-20 -122 C-44 -126 -66 -122 -80 -112 M-20 -108 C-40 -108 -54 -104 -64 -96', 0, 2.200, '#5b5a78'); },
  saru() { P('M-22 -82 C-44 -84 -52 -98 -44 -108', 0, 9); P('M-22 -82 C-44 -84 -52 -98 -44 -108', 0, 4, '#b9a58c'); },
  tsuru() { P('M-20 -92 C-50 -96 -70 -84 -84 -62 C-60 -64 -40 -62 -20 -74Z', INK, 0); }, inoshishi() {}, gama() {},
};
// robe, trousers, sash, paw, sheath; s = size, hy = how much higher the head sits
const LOOK = {
  mame: ['#2f5d9b', '#22304f', '#f6ecd6', '#fbeed8', '#a32a22', 1, 0], kuro: ['#d9cfb8', '#6b2b33', '#1c1826', '#3d3a4a', '#22304f', 1, 0],
  ponta: ['#8a9a4b', '#5b4636', '#d9b25a', '#4a382d', '#2f3a2a', 1.06, 0], gama: ['#7a5a94', '#3c3158', '#e7dfae', '#7f9a4a', '#27203c', 1.02, -6],
  tsuru: ['#f1e6d2', '#8f2b3d', '#1c1826', '#fbf7ee', '#5b1d2a', 1, 30], saru: ['#3d8a8a', '#e9dfc8', '#d9685a', '#dba287', '#1f4a4a', .98, 0],
  kame: ['#c9803c', '#6a4426', '#f6ecd6', '#8fae7d', '#3d2716', .96, 14], kitsune: ['#e9853a', '#7c2d2a', '#f6ecd6', '#f8f2e6', '#1c1826', 1.02, 2],
  inoshishi: ['#a32a22', '#34466f', '#e3b23c', '#7a5244', '#1c1826', 1.18, 0], karasu: ['#e6e0ee', '#3f3a63', '#d3342a', '#e3a02c', '#0f0d18', 1.08, 0] };
const KAMON = '#f6ecd6';
function sheath(x0, y0, x1, y1, k) { c.lineCap = 'round'; for (const [w, f] of [[10, INK], [5.500, k]]) { c.lineWidth = w; c.strokeStyle = col(f); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 5, x1, y1); c.stroke(); } }
function hilt(x, y, a) { c.save(); c.translate(x, y); c.rotate(a); P('M0 -3.500 L27 -3.500 L27 3.500 L0 3.500Z', '#e9dfc8', 2.600); P('M5 -3 L11 3 M11 -3 L5 3 M15 -3 L21 3 M21 -3 L15 3', 0, 1.600); E(0, 0, 3, 7, '#e3b23c', 2.400); c.restore(); }
function sword(x, y, a, len = 118) { c.save(); c.translate(x, y); c.rotate(a); P('M-24 -3.500 L2 -3.500 L2 3.500 L-24 3.500Z', '#e9dfc8', 2.600); P(`M4 -3.500 C${len * .5} -9 ${len * .8} -7 ${len} 0 C${len * .7} 0 ${len * .4} -1 4 3.500Z`, '#f4f7fb', 2.400); E(3, 0, 3, 8, '#e3b23c', 2.400); c.restore(); }
function head(who, x, y, r, mood, hat) { const L = LOOK[who]; c.save(); c.translate(x, y - L[6]); c.rotate(r); if (who === 'tsuru' && hat) PROP.tsuru(); HEAD[who](mood); if (hat && who !== 'tsuru') PROP[who](); c.restore(); }
// pose: ready, twitch, cut, down. o: { t, hat, flat }
function fighter(ctx, who, pose, o = {}) {
  c = ctx; flat = o.flat || null; const L = LOOK[who], [robe, legs, sash, paw, saya, s] = L, b = Math.sin((o.t || 0) * 2.1) * 1.3, hat = o.hat !== false; c.save(); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
  const torso = () => { P('M-24 -76 C-32 -102 -24 -126 -6 -136 L22 -134 C36 -118 32 -94 26 -76Z', robe); P('M4 -136 L20 -112 L26 -84 M22 -134 L14 -120', 0, 2.600); if (!flat) { E(-8, -110, 6, 6, KAMON, 0); E(-8, -110, 2.500, 2.500, robe, 0); } P('M-26 -86 L28 -86 L28 -74 L-26 -74Z', sash); };
  if (pose === 'cut') {
    P('M-22 -64 L26 -68 C48 -50 70 -26 84 -3 L38 -3 L14 -32 L-42 -3 L-98 -3 C-70 -24 -42 -44 -22 -64Z', legs); P('M20 -60 L58 -6 M-14 -56 L-70 -6 M6 -58 L14 -34', 0, 2); E(74, -3, 14, 5.500, paw); E(-84, -3, 14, 5.500, paw);
    c.save(); c.translate(0, 14); c.rotate(.26); c.translate(-14, 4); TAIL[who](); sheath(10, -80, -72, -70, saya); torso(); c.restore();
    head(who, 48 + (who === 'tsuru' ? 6 : 0), -124, .16, 'fierce', hat); sword(92, -96, -.42); P('M26 -114 C46 -120 66 -112 84 -104 L88 -90 C72 -76 50 -74 36 -84Z', robe); E(90, -96, 8, 7.500, paw);
  } else if (pose === 'down') {
    sword(36, -5, .02, 100); c.save(); c.translate(-6, 40); c.rotate(.1); TAIL[who](); sheath(14, -82, -66, -58, saya); torso(); c.restore();
    P('M-34 -46 L30 -46 C54 -34 66 -16 62 -2 L-60 -2 C-64 -18 -50 -36 -34 -46Z', legs); P('M-14 -42 L-30 -6 M8 -42 L14 -6', 0, 2); head(who, 24, -102, .3, 'hurt', hat); P('M8 -88 C24 -86 34 -70 36 -48 L20 -40 C8 -52 2 -70 8 -88Z', robe); E(30, -40, 7.500, 7, paw);
  } else {
    const tw = pose === 'twitch' ? 1 : 0; c.save(); c.translate(tw * 7, 0); P('M-26 -80 L28 -80 C36 -56 54 -26 64 -3 L18 -3 L4 -40 L-16 -3 L-70 -3 C-54 -30 -38 -56 -26 -80Z', legs); P('M18 -74 L44 -6 M-16 -72 L-46 -6 M4 -72 L4 -42', 0, 2); E(46, -3, 13, 5.500, paw); E(-50, -3, 13, 5.500, paw);
    c.translate(0, b); c.save(); c.translate(0, -80); c.rotate(.07 + tw * .12); c.translate(0, 80); TAIL[who](); sheath(14, -83, -76, -58, saya); torso(); hilt(20, -86, -.3); head(who, 22, -152 + b * .4, 0, tw ? 'fierce' : 'ready', hat); P('M2 -128 C20 -130 32 -118 36 -102 L46 -92 L28 -76 C10 -82 -4 -104 2 -128Z', robe); E(40, -90, 8, 7.500, paw); c.restore(); c.restore(); }
  c.restore(); flat = null;
}
// the hat in two halves, k seconds after it was cut. Drawn where the head of the kneeling fighter is.
function halves(ctx, who, k) { c = ctx; flat = null; const L = LOOK[who], s = L[5]; c.save(); c.scale(s, s); c.lineJoin = c.lineCap = 'round'; const floor = 60;
  for (const d of [-1, 1]) { c.save(); const y = Math.min(floor + L[6], -70 * k + 330 * k * k), rest = y >= floor + L[6] ? 1 : 0, kk = rest ? .7 : k; c.translate(24 + d * (6 + 74 * Math.min(kk, .75)), -108 - L[6] + y); c.rotate(d * Math.min(kk, .7) * 1.5); c.translate(0, 26); c.beginPath(); if (d < 0) { c.moveTo(-100, -120); c.lineTo(14, -120); c.lineTo(-10, 80); c.lineTo(-100, 80); } else { c.moveTo(100, -120); c.lineTo(14, -120); c.lineTo(-10, 80); c.lineTo(100, 80); } c.clip(); PROP[who](); c.restore(); } c.restore(); }
function face(ctx, who, x, y, s, f, mood = 'ready') { c = ctx; flat = f || null; c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = c.lineCap = 'round'; const L = LOOK[who]; P('M-60 90 C-58 44 -32 26 -6 22 L20 22 C44 34 56 56 58 90Z', L[0]); P('M-4 24 L22 60 L34 90 M20 24 L12 44', 0, 2.600); head(who, 0, L[6] * .55, 0, mood, true); c.restore(); flat = null; }
function mat(ctx, k) { c = ctx; flat = null; c.save(); c.lineJoin = 'round'; P('M-34 0 L34 0 L26 -14 L-26 -14Z', '#6a4426'); const roll = () => { P('M-17 -14 L-17 -150 C-17 -158 17 -158 17 -150 L17 -14Z', '#d9c07a'); P('M-17 -40 L17 -40 M-17 -84 L17 -84 M-17 -126 L17 -126', 0, 4, '#8d6a2a'); P('M-7 -24 L-7 -148 M6 -20 L6 -146', 0, 1.400, '#a98a4a'); E(0, -152, 17, 5, '#efe0a8'); };
  if (k == null) roll(); else { for (const top of [0, 1]) { c.save(); if (top) { const y = Math.min(70, 300 * k * k); c.translate(50 * Math.min(k, .5), y); c.rotate(Math.min(k, .5) * 2.4); } c.beginPath(); if (top) { c.moveTo(-60, -70); c.lineTo(60, -110); c.lineTo(60, -200); c.lineTo(-60, -200); } else { c.moveTo(-60, -70); c.lineTo(60, -110); c.lineTo(60, 20); c.lineTo(-60, 20); } c.clip(); roll(); c.restore(); } } c.restore(); }
return { fighter, halves, face, mat, INK, PAPER, LOOK };
})();
