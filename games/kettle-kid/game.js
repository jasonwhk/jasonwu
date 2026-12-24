// Kettle Kid: screens, drawing, music and controls. The rules live in sim.js, the levels in levels.js, the pictures in art.js.
{
const { KEY, T, ROWS, build, start, step, isPlat, isItem, BOSSES } = Sim;
const $ = id => document.getElementById(id), W = 160, H = 144, HUD = 16;
const MAPS = LEVELS.map(build), WORLDS = ['GARDEN', 'CELLAR', 'ROOFTOPS'];
const PALETTES = [
  { n: 'POND', c: ['#d7e08a', '#97ad3f', '#47692f', '#14301f'] }, { n: 'POCKET', c: ['#e8e8dc', '#a9a99c', '#5c5c55', '#17171a'] },
  { n: 'JAM', c: ['#ffe6dc', '#f39aa0', '#a83a62', '#33122f'] }, { n: 'ICE', c: ['#e6f7f7', '#84c5d8', '#3a679f', '#141c46'] } ];

// ---------- progress (this browser only) ----------
const STORE = 'kettlekid.v1';
let save = { open: 0, spoons: Array(9).fill(0), best: Array(9).fill(0), lives: 5, cubes: 0, pal: 0, sound: true, at: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch {} };
const count = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), allSpoons = () => save.spoons.reduce((n, b) => n + count(b), 0);

// ---------- a four-shade screen ----------
const ctx = $('lcd').getContext('2d'), img = ctx.createImageData(W, H), out = new Uint32Array(img.data.buffer), buf = new Uint8Array(W * H);
let lut = [];
const setPalette = () => { lut = PALETTES[save.pal].c.map(h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }); $('glass').style.background = PALETTES[save.pal].c[0]; };
const px = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = c; };
const rect = (x, y, w, h, c) => { x = Math.floor(x); y = Math.floor(y); for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) buf[j * W + i] = c; };
const box = (x, y, w, h, a = 0, b = 3) => { rect(x, y, w, h, b); rect(x + 1, y + 1, w - 2, h - 2, a); };
const FONT = {}; '0:3E5149453E 1:00427F4000 2:4261514946 3:2141454B31 4:1814127F10 5:2745454539 6:3C4A494930 7:0171090503 8:3649494936 9:064949291E A:7E1111117E B:7F49494936 C:3E41414122 D:7F4141221C E:7F49494941 F:7F09090901 G:3E4149497A H:7F0808087F I:00417F4100 J:2040413F01 K:7F08142241 L:7F40404040 M:7F020C027F N:7F0408107F O:3E4141413E P:7F09090906 Q:3E4151215E R:7F09192946 S:4649494931 T:01017F0101 U:3F4040403F V:1F2040201F W:3F4038403F X:6314081463 Y:0708700807 Z:6151494543 .:0060600000 -:0808080808 !:00005F0000 /:2010080402 >:0041221408 <:0814224100 ?:0201510906 \':0005030000 ,:0050300000'
  .split(' ').forEach(e => FONT[e[0]] = e.slice(2).match(/../g).map(v => parseInt(v, 16)));
FONT[':'] = [0, 0x36, 0x36, 0, 0];
const text = (s, x, y, c = 3) => { for (const ch of String(s)) { (FONT[ch] || []).forEach((col, i) => { for (let j = 0; j < 7; j++) if (col >> j & 1) px(x + i, y + j, c); }); x += 6; } };
const mid = (s, y, c) => text(s, Math.round(80 - String(s).length * 3), y, c);
const fat = (s, x, y, k, face, edge) => { const dots = f => { let X = x; for (const ch of s) { (FONT[ch] || []).forEach((col, i) => { for (let j = 0; j < 7; j++) if (col >> j & 1) f(X + i * k, y + j * k); }); X += 6 * k; } }; dots((a, b) => rect(a - 1, b - 1, k + 2, k + 4, edge)); dots((a, b) => rect(a, b, k, k, face)); };
const clock = f => { const s = f / 60; return `${s / 60 | 0}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
// flip: 1 faces left, 2 is upside down. halo: a light rim, so dark creatures show up on dark ground.
function draw(name, x, y, { flip = 0, halo = false, map = null } = {}) {
  const a = ART[name]; x = Math.round(x); y = Math.round(y);
  const w = Math.max(...a.map(r => r.length)), get = (i, j) => { const r = a[flip & 2 ? a.length - 1 - j : j]; return r && r[flip & 1 ? w - 1 - i : i]; }, on = v => v !== undefined && v !== '.';
  for (let j = -1; j <= a.length; j++) for (let i = -1; i <= w; i++) { const v = get(i, j); if (on(v)) { if (y + j >= HUD) px(x + i, y + j, map ? map[v] : +v); } else if (halo && y + j >= HUD && (on(get(i - 1, j)) || on(get(i + 1, j)) || on(get(i, j - 1)) || on(get(i, j + 1)))) px(x + i, y + j, 0); }
}

// ---------- scenery ----------
const SKY = { garden: 0, cellar: 3, snow: 0, night: 3 };
function backdrop(name, cx, t) {
  rect(0, HUD, W, H - HUD, SKY[name]); const wrap = (v, m) => ((v % m) + m) % m;
  if (name === 'garden') {
    for (let i = 0; i < 4; i++) { const x = wrap(i * 71 - cx * .15 - t * .03, 260) - 40, y = 26 + i * 19 % 34; rect(x + 8, y - 3, 10, 3, 1); rect(x + 4, y, 20, 2, 1); rect(x, y + 2, 28, 3, 1); }
    for (let x = 0; x < W; x++) { const w = x + cx * .25, y = 112 - Math.sin(w * .031) * 13 - Math.sin(w * .073) * 5 | 0; rect(x, y, 1, H, 1); if (hash(w | 0) % 5 === 0) px(x, y + 4 + hash((w | 0) + 7) % 16, 0); }
    for (let i = 0; i < 5; i++) { const x = wrap(i * 62 - cx * .45, 310) - 30, h = 28 + hash(i) % 26, y = 134 - h; rect(x + 5, y, 2, h, 2); rect(x + 1, y + h / 2, 4, 2, 2); rect(x + 7, y + h / 2 + 5, 4, 2, 2); for (const [a, b] of [[0, -4], [8, -4], [0, 3], [8, 3], [4, -7], [4, 6]]) rect(x + a, y + b, 4, 4, 1); rect(x + 4, y - 3, 4, 6, 2); }
  } else if (name === 'cellar') {
    for (let y = HUD; y < H; y++) for (let x = 0; x < W; x++) { const w = x + (cx * .3 | 0), r = y >> 3; if ((y & 7) === 0 || (w + (r & 1) * 8) % 16 === 0) if (hash((w >> 4) + r * 57) % 3 === 0) px(x, y, 2); }
    for (let s = 0; s < 3; s++) { const x0 = wrap(s * 120 - cx * .5, 360) - 70, y = 62 + (s % 2) * 30; rect(x0, y, 64, 3, 2); for (let j = 0; j < 4; j++) { const x = x0 + 4 + j * 15, h = 10 + hash(s * 9 + j) % 7; rect(x, y - h, 10, h, 2); rect(x + 1, y - h - 2, 8, 2, 1); rect(x + 2, y - h + 4, 6, 4, 3); } }
  } else {
    const n = name === 'night'; if (n) { for (let i = 0; i < 30; i++) px(wrap(hash(i) % 200 - cx * .04, 200), 19 + hash(i + 50) % 60, i % 3 ? 2 : 0); for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (i * i + j * j < 82 && (i - 4) ** 2 + (j + 3) ** 2 > 62) px(126 + i, 36 + j, 0); }
    for (let i = 0; i < 7; i++) { const x = wrap(i * 44 - cx * .3, 308) - 46, w = 34, y = 84 + hash(i) % 18; for (let j = 0; j < 14; j++) rect(x + 14 - j * 1.2, y + j, 6 + j * 2.4, 1, n ? 2 : 1); rect(x, y + 14, w, 70, n ? 2 : 1); rect(x + 24, y + 1, 5, 11, n ? 2 : 1); for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) if (hash(i * 7 + a + b * 3) % 3) rect(x + 6 + a * 14, y + 20 + b * 13, 6, 7, n ? 1 : 0); }
    for (let i = 0; i < 26; i++) { const x = wrap(hash(i) % 170 - cx * .8 + Math.sin(t / 40 + i) * 5, 170), y = HUD + (hash(i + 31) + t * (.3 + i % 3 * .14)) % 128; px(x, y, n ? 1 : 2); if (i % 4 === 0) px(x + 1, y, n ? 1 : 2); }
  }
}
function drawTiles(S, cx, t) {
  const L = S.L, dark = SKY[L.theme] === 3, c0 = Math.floor(cx / T);
  for (let c = c0; c <= c0 + 20; c++) for (let r = 0; r < ROWS; r++) {
    const v = S.grid[r * L.cols + c]; if (!v || c < 0 || c >= L.cols) continue;
    let ch = String.fromCharCode(v), x = c * T - cx, y = r * T + HUD; const b = S.bumps.find(b => b.cx === c && b.cy === r); if (b) y -= Math.round(Math.sin(b.n / 10 * Math.PI) * 4);
    if (ch === 'Z') continue;
    if (ch === 'o') { draw('cube', x, y + (Math.sin(t / 14 + c) > .6 ? -1 : 0), { halo: dark }); continue; }
    if (ch === 'G') { draw('spoon', x, y + Math.round(Math.sin(t / 12) * 1.4), { halo: true }); if (t % 40 < 6) rect(x + 5, y - 1, 2, 2, dark ? 0 : 2); continue; }
    if (ch === '#' || ch === 'I') { // ground: a lit top edge and speckled fill
      const top = r === 0 || !'#I'.includes(String.fromCharCode(S.grid[(r - 1) * L.cols + c]));
      if (ch === 'I') { rect(x, y, 8, 8, dark ? 2 : 2); if ((c + r) % 2) rect(x, y + 3, 8, 1, 3); else { rect(x + 3, y, 1, 8, 3); rect(x, y + 7, 8, 1, 3); } if (top) { rect(x, y, 8, 3, 0); rect(x, y - 1, 8, 1, dark ? 0 : 3); rect(x + hash(c) % 5, y + 3, 3, 1 + hash(c + 5) % 2, 0); } }
      else if (L.theme === 'cellar') { rect(x, y, 8, 8, 1); rect(x + (r & 1) * 4, y, 1, 8, 2); rect(x, y + 7, 8, 1, 2); if (top) { rect(x, y, 8, 2, 0); rect(x, y + 2, 8, 1, 2); } }
      else { rect(x, y, 8, 8, 2); for (let i = 0; i < 3; i++) px(x + hash(c * 9 + r * 77 + i) % 8, y + hash(c * 5 + r * 31 + i * 3) % 8, i ? 1 : 3); if (top) { rect(x, y, 8, 1, 3); rect(x, y + 1, 8, 2, 1); for (let i = 0; i < 8; i += 2) px(x + i, y + 3, 1); if (hash(c) % 3 === 0) { rect(x + 3, y - 3, 1, 3, 3); px(x + 2, y - 2, 3); px(x + 4, y - 3, 3); } } }
      continue;
    }
    const n = 'P1*'.includes(ch) ? '?' : ch; draw('t' + n, x, y, { halo: dark && (ch === '^' || ch === '='), map: ch === 'S' && L.theme === 'cellar' ? [1, 2, 2, 3] : ch === '?' || n === '?' ? (t >> 3) % 6 === 0 ? [0, 0, 2, 3] : null : null });
  }
  if (L.check && !(L.check - cx > 170) && L.check - cx > -20) { const x = L.check - cx, gy = floorAt(L, L.check) + HUD; rect(x + 3, gy - 30, 2, 30, dark ? 0 : 3); const up = S.passed; for (let i = 0; i < 12; i++) rect(x + 5 + i, gy - (up ? 30 : 14) + i / 2 + Math.sin(t / 9 + i / 3), 1, 9 - i / 1.6, up ? (dark ? 0 : 3) : dark ? 1 : 2); }
  if (L.finish) { const x = L.finish - cx, y = L.finishY + HUD; if (x < 170) stove(x, y, t, S.win > 0, dark); }
}
const floorAt = (L, x) => { let r = ROWS - 1; const c = x / T | 0; while (r > 0 && L.grid[r * L.cols + c] && L.grid[r * L.cols + c] !== 61) r--; return (r + 1) * T; };
function stove(x, y, t, hot, dark) {
  if (dark) rect(x - 3, y - 25, 34, 25, 0);
  box(x - 2, y - 24, 32, 24, 1); rect(x - 2, y - 24, 32, 4, 3); box(x + 3, y - 15, 22, 12, hot || t % 30 < 22 ? 0 : 1); for (let i = 0; i < 4; i++) { const h = 3 + (hash((t >> 2) + i * 9) % 6); rect(x + 5 + i * 5, y - 4 - h, 3, h, 2); } rect(x + 2, y - 18, 24, 1, 3);
  rect(x + 22, y - 70, 7, 46, dark ? 0 : 3); rect(x + 24, y - 70, 3, 46, 2); rect(x + 20, y - 72, 11, 3, dark ? 0 : 3);
}
function kettle(x, y, p, t) {
  const big = p.form > 0, name = big ? 'big' : 'small', a = ART[name], w = 16, left = p.face < 0, dead = p.dead;
  if (p.inv && t % 6 < 3 && !dead) return;
  const phase = p.walk / 5 % 2 | 0, run = p.ground && Math.abs(p.vx) > .15, feet = 2, bob = run && phase ? 1 : 0;
  const bx = Math.round(x + 4 - w / 2), by = Math.round(y - feet - a.length) + 0 + bob, map = p.spice && t % 8 < 4 ? [3, 2, 1, 0] : p.form === 2 ? [1, 2, 2, 3] : null;
  const f = (dx, dy) => { rect(bx + dx, y - feet + dy, 4, 2, 3); };
  if (y > HUD) { if (!p.ground) { f(left ? 8 : 3, 0); f(left ? 3 : 9, -1); } else if (run) { f(phase ? 3 : 5, 0); f(phase ? 10 : 8, phase ? 0 : -1); } else { f(3, 0); f(9, 0); } }
  draw(name, bx, by, { flip: (left ? 1 : 0) | (dead ? 2 : 0), halo: true, map });
}

// ---------- sound ----------
let ac, master, noiseBuf, nextNote = 0, beat = 0, tune = null;
const NOTE = n => 440 * 2 ** ((n - 69) / 12);
function wake() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = save.sound ? .5 : 0; master.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
}
function tone(f0, f1, dur, vol = .12, type = 'square', at = 0) { if (!ac || ac.state !== 'running') return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
function hiss(dur, vol, freq, at = 0) { if (!ac || ac.state !== 'running') return; const t = at || ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur); }
const arp = (notes, gap = .07, vol = .1) => { if (ac) notes.forEach((n, i) => tone(NOTE(n), NOTE(n), .13, vol, 'square', ac.currentTime + i * gap + .01)); };
const SFX = {
  jump: () => tone(210, 620, .16, .08), land: () => hiss(.05, .08, 300), cube: () => arp([83, 90], .06, .07), bump: () => tone(180, 90, .09, .12, 'triangle'), bonk: () => tone(140, 80, .07, .12, 'triangle'), break: () => { hiss(.2, .3, 700); tone(240, 60, .12, .1); },
  grow: () => tone(260, 900, .35, .07), power: () => arp([67, 71, 74, 79, 83, 86], .055), life: () => arp([76, 79, 88, 84, 86, 91], .08), spice: () => arp([72, 76, 79, 84, 88, 91], .04), spoon: () => arp([79, 83, 86, 91, 95], .07), stomp: () => { tone(320, 90, .12, .12); hiss(.06, .15, 500); }, zap: () => tone(700, 120, .18, .1),
  kick: () => tone(420, 200, .08, .12), hurt: () => tone(600, 140, .35, .11, 'sawtooth'), die: () => arp([71, 77, 0, 77, 76, 74, 72, 67, 64, 60], .11), spring: () => tone(180, 1100, .28, .09), puff: () => hiss(.18, .25, 2400), hover: () => hiss(.12, .1, 3200), shatter: () => hiss(.12, .18, 4200), throw: () => tone(500, 260, .09, .05),
  thud: () => { hiss(.25, .4, 120); tone(90, 40, .2, .2, 'triangle'); }, bosshit: () => { tone(500, 100, .25, .14, 'sawtooth'); hiss(.15, .2, 900); }, bossdead: () => { for (let i = 0; i < 7; i++) if (ac) hiss(.25, .3, 300 + i * 200, ac.currentTime + i * .15); }, check: () => arp([79, 84, 88], .08), blip: () => tone(700, 700, .05, .06), ok: () => arp([79, 86], .06),
  win: () => { tone(500, 2100, 1.1, .07, 'sine'); hiss(1.3, .16, 5000); if (ac) [72, 76, 79, 84, 0, 79, 84, 88].forEach((n, i) => n && tone(NOTE(n), NOTE(n), .2, .09, 'square', ac.currentTime + 1 + i * .12)); } };
// Original tunes in eighth notes; the bass gives one root per four notes.
const TUNES = {
  title: { bpm: 132, lead: [67, 0, 72, 76, 0, 74, 72, 0, 69, 0, 72, 77, 0, 76, 74, 0, 71, 0, 74, 79, 0, 77, 76, 74, 76, 0, 72, 0, 67, 0, 0, 0], bass: [48, 48, 41, 41, 43, 43, 48, 43] },
  garden: { bpm: 164, lead: [76, 0, 79, 0, 76, 74, 72, 0, 74, 0, 77, 0, 74, 72, 71, 0, 72, 74, 76, 0, 81, 0, 79, 76, 77, 0, 74, 0, 79, 0, 0, 0, 76, 0, 79, 0, 84, 83, 81, 0, 81, 0, 77, 0, 81, 79, 77, 0, 76, 0, 72, 76, 74, 0, 71, 74, 72, 0, 67, 0, 72, 0, 0, 0], bass: [48, 48, 43, 43, 45, 45, 41, 43, 48, 45, 41, 41, 48, 43, 48, 43] },
  cellar: { bpm: 126, lead: [57, 0, 0, 60, 0, 63, 62, 0, 57, 0, 0, 64, 0, 63, 60, 0, 58, 0, 0, 62, 0, 65, 64, 0, 56, 0, 59, 0, 62, 0, 65, 64, 69, 0, 0, 72, 0, 71, 69, 0, 65, 0, 0, 69, 0, 68, 65, 0, 64, 0, 62, 0, 60, 0, 59, 0, 57, 0, 0, 0, 0, 0, 0, 0], bass: [33, 33, 33, 36, 34, 34, 32, 32, 33, 33, 29, 29, 28, 28, 33, 28] },
  snow: { bpm: 150, lead: [74, 0, 78, 81, 0, 78, 83, 81, 79, 0, 76, 79, 0, 76, 74, 0, 73, 0, 76, 79, 0, 81, 79, 76, 78, 0, 74, 0, 69, 0, 0, 0, 83, 0, 79, 83, 0, 86, 83, 81, 81, 0, 78, 81, 0, 85, 83, 78, 79, 0, 78, 76, 0, 74, 73, 76, 74, 0, 0, 69, 74, 0, 0, 0], bass: [38, 38, 40, 40, 45, 45, 38, 45, 43, 43, 42, 42, 40, 45, 38, 38] },
  boss: { bpm: 184, lead: [64, 64, 0, 67, 0, 70, 69, 67, 64, 64, 0, 67, 0, 63, 62, 63, 64, 64, 0, 67, 0, 70, 71, 74, 76, 0, 75, 0, 74, 73, 71, 70], bass: [40, 40, 43, 42, 40, 40, 46, 47] },
  spice: { bpm: 220, lead: [72, 76, 79, 76, 72, 76, 79, 84, 74, 77, 81, 77, 74, 77, 81, 86], bass: [48, 48, 50, 50] } };
TUNES.night = { ...TUNES.snow, bpm: 162, lead: TUNES.snow.lead.map(n => n && n - 5), bass: TUNES.snow.bass.map(n => n - 5) };
const music = n => { if (tune !== n) { tune = n; beat = 0; nextNote = 0; } };
function playMusic() {
  if (!tune || !ac || ac.state !== 'running' || !save.sound) return;
  const M = TUNES[tune], d = 30 / M.bpm; if (nextNote < ac.currentTime) nextNote = ac.currentTime + .05;
  while (nextNote < ac.currentTime + .14) {
    const i = beat % M.lead.length, n = M.lead[i], b = M.bass[(i >> 2) % M.bass.length] + (i % 4 === 2 ? 7 : i & 1 ? 12 : 0);
    if (n) { tone(NOTE(n), NOTE(n), d * 1.5, .05, 'square', nextNote); tone(NOTE(n), NOTE(n), d, .016, 'square', nextNote + d * .75); }
    if (i % 2 === 0 || tune === 'boss') tone(NOTE(b), NOTE(b), d * 1.1, .15, 'triangle', nextNote);
    hiss(i % 4 === 2 ? .09 : .025, i % 4 === 2 ? .08 : .03, i % 4 === 2 ? 1800 : 7000, nextNote);
    beat++; nextNote += d;
  }
}

// ---------- the game ----------
let scene = 'title', t = 0, sel = 0, lv = 0, S = null, cam = 0, shake = 0, bits = [], pops = [], form = 0, flag = false, held = 0, last = 0, spent = 0, tally = null, hint = null, demoAt = 0, lockCam = 0;
const go = s => { scene = s; t = 0; sel = 0; };
const theme = () => LEVELS[lv].theme;
function load(checked) { S = start(MAPS[lv], { form, check: checked, spoons: held }); S.cubes = 0; bits = []; pops = []; shake = 0; lockCam = S.lock; cam = Math.max(0, Math.min(MAPS[lv].width - W, S.p.x - 60)); }
function enter(i) { lv = i; save.at = i; flag = false; held = 0; spent = 0; form = allSpoons() === 27 ? Math.max(form, 1) : form; keep(); go('card'); music(null); }
const spray = (n, x, y, v, c, up = 1.6) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * v, vy: -Math.random() * up, n: 16 + Math.random() * 14, c }); if (bits.length > 80) bits.splice(0, bits.length - 80); };
const float = (s, x, y) => pops.push({ s, x, y, n: 45 });
const extra = () => { save.lives = Math.min(99, save.lives + 1); SFX.life(); };
function play(k, quiet) {
  const dark = SKY[S.L.theme] === 3, dust = dark ? 1 : 2, before = S.cubes; step(S, k);
  for (const e of S.ev) {
    if (!quiet && SFX[e.type]) SFX[e.type]();
    if (e.type === 'break') for (const s of [-1, 1]) for (const v of [1.4, 2.6]) bits.push({ x: e.x + s * 3, y: e.y + 4, vx: s * .9, vy: -v, n: 60, c: dark ? 0 : 3, big: 1 });
    if (e.type === 'pop') bits.push({ x: e.x - 4, y: e.y - 8, vx: 0, vy: -2.2, n: 22, art: 'cube' });
    if (e.type === 'stomp' || e.type === 'land') spray(4, e.x, e.y + 2, 2, dust, .8); if (e.type === 'hover') spray(3, e.x, e.y, 1, dark ? 0 : 1, -1);
    if (e.type === 'shatter') spray(6, e.x, e.y, 2.4, dark ? 0 : 2); if (e.type === 'spoon') { spray(12, e.x, e.y, 3, dark ? 0 : 3); float('SPOON!', e.x, e.y - 8); }
    if (e.type === 'power' && S.p.form === 2 && !quiet && !save.told) { save.told = 1; hint = { s: ['B PUFFS STEAM', 'HOLD A TO FLOAT'], n: 300 }; } if (e.type === 'chain') float('+' + (e.data - 1), e.x, e.y); if (e.type === 'thud' || e.type === 'bossdead') shake = 10; if (e.type === 'bosshit') { shake = 5; spray(10, e.x, e.y, 4, dark ? 0 : 2); }
    if (e.type === 'life') { float('1UP', e.x, e.y - 8); if (!quiet) save.lives = Math.min(99, save.lives + 1); } if (e.type === 'check') { float('SAVED', e.x, e.y - 34); if (!quiet) flag = true; }
    if (!quiet && (e.type === 'win' || e.type === 'die' || e.type === 'bossdead')) music(null); if (!quiet && e.type === 'boss') music('boss');
  }
  if (!quiet) { held = S.spoons; form = S.p.form; const got = S.cubes - before; save.cubes += got; if (save.cubes >= 100) { save.cubes -= 100; extra(); float('1UP', S.p.x, S.p.y - 24); } if (!S.p.dead && !S.win && !S.bossDead) music(S.p.spice > 60 ? 'spice' : S.lock ? 'boss' : S.L.theme); }
  if (S.p.spice && S.f % 3 === 0) spray(1, S.p.x + 4, S.p.y - 6, 1.5, dark ? 0 : 3, .5);
  for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += b.big ? .15 : .06; b.n--; } bits = bits.filter(b => b.n > 0); for (const p of pops) { p.y -= .4; p.n--; } pops = pops.filter(p => p.n > 0);
  const want = S.lock ? S.lock : Math.max(0, Math.min(S.L.width - W, S.p.x - 62 + S.p.face * 10 + S.p.vx * 8)); if (!S.p.dead) cam += Math.max(-3, Math.min(3, (want - cam) * .09)); if (S.lock && Math.abs(cam - S.lock) < 1) cam = S.lock; shake *= .88;
}
const LOOK = { a: 'ant', r: 'roly', w: 'wasp', h: 'lemon', s: 'pin', i: 'icicle', l: 'leaper', t: 'snowman', b: 'snow', A: 'lemonking', Q: 'queen', N: 'frost' };
function drawEnt(e, cx, dark) {
  if (!e.on && e.x - cx > W + 20) return; let x = e.x - cx, y = e.y - e.h + HUD; if (x > W + 4 || x < -40) return;
  if (isPlat(e.t)) { if (e.t === 'D' && e.st > 1 && e.st < 27) x += e.st & 2 ? 1 : 0; if (dark) rect(x - 1, y - 1, e.w + 2, 7, 0); box(x, y, e.w, 5, 1); for (let i = 4; i < e.w; i += 8) px(x + i, y + 2, 3); if (e.t === 'D') for (let i = 1; i < e.w - 1; i += 2) px(x + i, y + 4, 0); return; }
  let name = LOOK[e.t] || e.t; const o = { flip: e.dir < 0 ? 1 : 0, halo: true }, a = ART[name];
  if (e.t === 'a' || e.t === 'w') name += (e.n >> (e.t === 'w' ? 1 : 3)) & 1; if (e.t === 'r') name = e.st ? 'ball' : name + (e.n >> 3 & 1); if (e.t === 'r' && e.st === 2) o.flip = e.n >> 2 & 3; if (e.t === 'J') name = e.st > 5 ? 'spring1' : 'spring';
  if (e.t === 'l') { if (e.st === 0) return; if (e.vy > 0) o.flip |= 2; } if (e.t === 'i') { o.flip = 0; if (e.st && e.n < 22 && e.n >= 0) x += e.n & 2 ? 1 : 0; }
  if (isItem(e.t)) { if (e.st > 0) { const top = y + HUD * 0; const lim = Math.ceil((e.y0 - 7) / 8) * 8 + HUD; const art = ART[name]; for (let j = 0; j < 8; j++) if (top + j < lim) for (let i = 0; i < 8; i++) { const v = art[j][i]; if (v !== '.') px(x + i, top + j, +v); } return; } o.flip = 0; }
  if (e.dead && e.how === 'squash') { const art = ART[name]; const w = art[0].length; for (let j = 0; j < 3; j++) for (let i = 0; i < w; i++) { const v = art[Math.floor(j * art.length / 3)][i]; px(x + i, y + e.h - 3 + j, v === '.' ? (j === 2 ? 3 : 0) : +v); } return; }
  if (e.dead) o.flip |= 2; if (BOSSES.includes(e.t) && e.inv % 8 > 3) o.map = [3, 2, 1, 0];
  const art = ART[name], aw = Math.max(...art.map(r => r.length)); draw(name, x + (e.w - aw) / 2, e.y + HUD - art.length, o);
}
function drawPlay() {
  const L = S.L, dark = SKY[L.theme] === 3, cx = Math.max(0, Math.round(cam) + (shake > 1 ? (S.f & 2 ? 1 : -1) : 0));
  backdrop(L.theme, cx, S.f); drawTiles(S, cx, S.f);
  const behind = S.ents.filter(e => isPlat(e.t)), front = S.ents.filter(e => !isPlat(e.t)); for (const e of behind) drawEnt(e, cx, dark); for (const e of front) drawEnt(e, cx, dark);
  const p = S.p; let x = p.x - cx, y = Math.round(p.y) + HUD;
  if (S.win && L.finish) { const k = Math.min(1, S.winT / 34), tx = L.finish + 6 - cx, ty = L.finishY - 24 + HUD; x += (tx - x) * k; y = Math.round(y + (ty - y) * k - Math.sin(k * Math.PI) * 14); if (k === 1) { p.vx = 0; p.ground = true; if (S.winT % 4 === 0) bits.push({ x: L.finish + 18, y: L.finishY - 34, vx: .5 + Math.random() * .6, vy: -.9, n: 30, c: dark ? 0 : 1, big: 1 }); } }
  else if (S.win && S.winT % 4 === 0) bits.push({ x: p.x + 4 + p.face * 9, y: p.y - 10, vx: p.face * .6, vy: -.9, n: 30, c: dark ? 0 : 1, big: 1 });
  kettle(x, y, p, S.f);
  for (const b of bits) if (b.y + HUD > HUD) b.art ? draw(b.art, b.x - cx, b.y + HUD, { halo: true }) : rect(b.x - cx, b.y + HUD, b.big ? 3 : 1 + (b.n > 12), b.big ? 3 : 1 + (b.n > 12), b.c);
  for (const o of pops) { const X = o.x - cx - o.s.length * 3; rect(X - 2, o.y + HUD - 2, o.s.length * 6 + 3, 11, 0); text(o.s, X, o.y + HUD | 0); }
}
function hud() {
  rect(0, 0, W, HUD, 0); rect(0, HUD - 1, W, 1, 3); draw2('life', 3, 3); text(save.lives, 13, 4); draw2('cube', 32, 3); text(String(save.cubes).padStart(2, '0'), 42, 4);
  for (let i = 0; i < 3; i++) if (held >> i & 1) draw2('spoon', 62 + i * 10, 3); else rect(64 + i * 10, 6, 3, 3, 1);
  const boss = S.lock && S.ents.find(e => BOSSES.includes(e.t)); if (boss && !boss.dead) { box(97, 4, 58, 7); rect(98, 5, 56 * Math.max(0, boss.hp) / 12, 5, 2); }
  else { const s = Math.ceil(S.time / 60); if (s > 30 || S.f % 30 < 20) text('T' + s, 134 - (s > 99 ? 0 : -6), 4); text(`${(lv / 3 | 0) + 1}-${lv % 3 + 1}`, 104, 4, 2); }
}
const draw2 = (n, x, y) => ART[n].forEach((r, j) => [...r].forEach((v, i) => v !== '.' && px(x + i, y + j, +v)));
const menu = (list, x, y) => list.forEach((s, i) => { if (i === sel) text('>', x, y + i * 13); text(s, x + 9, y + i * 13); });
const choose = (n, hit) => { if (hit & (KEY.U | KEY.D)) { sel = (sel + (hit & KEY.U ? n - 1 : 1)) % n; SFX.blip(); } return hit & (KEY.A | KEY.START); };
const demoKeys = []; for (const [k, n] of DEMO) for (let i = 0; i < n; i++) demoKeys.push(k);
function demo() { const f = form, h = held, l = lv; lv = 0; form = 0; held = 0; load(false); form = f; held = h; lv = l; demoAt = 0; }

function tick(k) {
  const hit = k & ~last; last = k; t++; buf.fill(0);
  if (hit & KEY.SEL) { save.pal = (save.pal + 1) % PALETTES.length; setPalette(); keep(); SFX.blip(); }
  if (scene === 'title') {
    if (t === 1) demo(); if (demoAt >= demoKeys.length || S.p.dead > 100 || S.win) demo(); play(demoKeys[demoAt++], true); drawPlay();
    rect(0, 0, W, 55, 3); rect(0, 55, W, 1, 0); rect(0, 56, W, 2, 3); fat('KETTLE', 6, 3, 3, 0, 2); fat('KID', 102, 29, 3, 0, 2);
    for (let i = 0; i < 5; i++) { const n = (t / 2 + i * 13) % 64; rect(92 - n, 41 - Math.sin(n / 9 + i) * 3, 1 + n / 12, 1 + n / 12, n > 44 ? 2 : 1); }
    rect(0, 128, W, 16, 3); if (t % 60 < 42) mid('PRESS START', 133, 0);
    if (t > 10 && hit & (KEY.START | KEY.A)) { SFX.ok(); go('map'); sel = Math.min(save.at, save.open); }
    music('title');
  } else if (scene === 'map') {
    music('title'); const d = hit & KEY.R ? 1 : hit & KEY.L ? -1 : hit & KEY.D ? 3 : hit & KEY.U ? -3 : 0; if (d && sel + d >= 0 && sel + d <= Math.min(8, save.open)) { sel += d; SFX.blip(); } else if (d) SFX.bonk();
    rect(0, 0, W, 15, 3); text('WHERE TO?', 5, 4, 0); text(`${allSpoons()}/27`, 122, 4, 0); draw2b('spoon', 111, 3);
    for (let i = 0; i < 9; i++) { const x = 52 + i % 3 * 35, y = 20 + (i / 3 | 0) * 32, open = i <= save.open, on = i === sel; if (i % 3 === 0) { text(WORLDS[i / 3].slice(0, 7), 4, y + 6); rect(52, y + 11, 90, 2, 1); }
      if (on) rect(x - 3, y - 3 + (t >> 4 & 1) * 0, 32, 29, 3); box(x, y, 26, 23, open ? on ? 0 : 1 : 0, open ? 3 : 1); if (open) { text(`${(i / 3 | 0) + 1}-${i % 3 + 1}`, x + 4, y + 4); for (let j = 0; j < 3; j++) rect(x + 5 + j * 6, y + 15, 4, 4, save.spoons[i] >> j & 1 ? 3 : on ? 1 : 0); } else { rect(x + 9, y + 10, 8, 7, 1); rect(x + 10, y + 6, 6, 1, 1); rect(x + 10, y + 6, 1, 4, 1); rect(x + 15, y + 6, 1, 4, 1); } }
    rect(0, 116, W, 1, 3); text(LEVELS[sel].name, 5, 121); text(save.best[sel] ? 'BEST ' + clock(save.best[sel]) : 'NOT CLEARED YET', 5, 132, 2); draw2('life', 134, 129); text(save.lives, 144, 131);
    if (t > 8 && hit & (KEY.A | KEY.START)) { SFX.ok(); enter(sel); } else if (hit & KEY.B) go('title');
  } else if (scene === 'card') {
    rect(0, 0, W, H, 3); mid(`WORLD ${(lv / 3 | 0) + 1}-${lv % 3 + 1}`, 42, 1); mid(LEVELS[lv].name, 56, 0); const p = { form, face: 1, ground: true, vx: 1, walk: t * .8 }; kettle(58, 96, p, t); text('X', 78, 88, 0); text(save.lives, 88, 88, 0);
    if (LEVELS[lv].boss) mid('BOSS AHEAD', 112, 1); else if (lv === 0) { mid('A JUMP    B RUN', 112, 1); mid('HIT BLOCKS FROM BELOW', 124, 1); } if (t > 90 || t > 15 && hit & (KEY.A | KEY.START)) { load(flag); go('play'); music(theme()); }
  } else if (scene === 'play') {
    if (hit & KEY.START && !S.p.dead && !S.win) { SFX.blip(); go('pause'); } else {
      if (S.win) S.winT = (S.winT || 0) + 1; play(k & 63);
      if (S.over) { spent += S.f; form = 0; save.lives--; keep(); if (save.lives <= 0) { go('over'); music(null); arp([67, 64, 60, 55], .16); } else go('card'); }
      else if (S.win > 0 && S.winT > 190) clear();
    }
    if (scene === 'play' || scene === 'pause') { drawPlay(); hud(); if (hint) { box(28, 20, 104, 25); mid(hint.s[0], 24); mid(hint.s[1], 34); if (scene === 'play' && --hint.n <= 0) hint = null; } } else rect(0, 0, W, H, 3);
  } else if (scene === 'pause') {
    drawPlay(); hud(); box(40, 44, 80, 62); mid('PAUSED', 50); const ok = choose(3, hit); menu(['PLAY ON', 'RESTART', 'MAP'], 50, 65);
    if (hit & KEY.START) go('play'); else if (ok) { SFX.ok(); if (sel === 0) go('play'); else if (sel === 1) enter(lv); else { go('map'); sel = lv; } }
  } else if (scene === 'clear') {
    drawPlay(); hud(); box(12, 24, 136, 100); mid(LEVELS[lv].name, 31); mid('PIPING HOT!', 43, 2); text('TIME   ' + clock(tally.time), 28, 59); text('BEST   ' + clock(save.best[lv]), 28, 71); if (tally.record && t % 40 < 28) text('NEW', 122, 71); text('SPOONS', 28, 86); for (let i = 0; i < 3; i++) { box(70 + i * 16, 83, 13, 13); if (save.spoons[lv] >> i & 1) draw2('spoon', 72 + i * 16, 85); }
    if (t % 50 < 38) mid('PRESS A', 108); if (t > 25 && hit & (KEY.A | KEY.START)) { SFX.ok(); if (lv === 8) { go('end'); music('title'); } else { const n = lv + 1; go('map'); sel = n; } }
  } else if (scene === 'over') {
    rect(0, 0, W, H, 3); mid('GONE COLD', 46, 0); mid('YOUR MAP AND SPOONS', 70, 1); mid('ARE SAFE', 81, 1); if (t % 50 < 38) mid('PRESS A TO WARM UP', 108, 0);
    if (t > 40 && hit & (KEY.A | KEY.START)) { save.lives = 5; save.cubes = 0; keep(); go('map'); sel = lv; }
  } else if (scene === 'end') {
    backdrop('night', t * .3, t); rect(0, 0, W, HUD, 3); rect(0, 120, W, 24, 0); rect(0, 119, W, 1, 3); stove(66, 120, t, true, true); kettle(72, 96, { form: 1, face: 1, ground: true, vx: 0, walk: 0 }, t); for (let i = 0; i < 6; i++) { const n = (t / 2 + i * 9) % 54; rect(90 + n * .7, 84 - n + Math.sin(n / 6 + i) * 3, 2 + n / 14, 2 + n / 14, n > 38 ? 1 : 0); }
    const s = ['THE TOWN IS WARM AGAIN', 'TEA FOR EVERYONE!', allSpoons() === 27 ? 'ALL 27 SPOONS! BRAVO' : `${allSpoons()} OF 27 SPOONS FOUND`][Math.min(2, t / 170 | 0)]; mid(s, 129);
    if (t > 60 && hit & (KEY.A | KEY.START)) { go('map'); sel = 8; }
  }
  blit();
}
const draw2b = (n, x, y) => ART[n].forEach((r, j) => [...r].forEach((v, i) => v !== '.' && px(x + i, y + j, 3 - v)));
function clear() {
  const time = spent + S.f; tally = { time, record: !save.best[lv] || time < save.best[lv] }; if (tally.record) save.best[lv] = time; save.spoons[lv] |= held; save.open = Math.max(save.open, Math.min(8, lv + 1)); save.at = Math.min(8, lv + 1); keep(); go('clear');
}
function blit() { for (let i = 0; i < buf.length; i++) out[i] = lut[buf[i]]; ctx.putImageData(img, 0, 0); }

// ---------- controls: keyboard, touch and gamepad ----------
const MAP = { ArrowLeft: KEY.L, KeyA: KEY.L, ArrowRight: KEY.R, KeyD: KEY.R, ArrowUp: KEY.U, KeyW: KEY.U, ArrowDown: KEY.D, KeyS: KEY.D, KeyX: KEY.A, KeyK: KEY.A, Space: KEY.A, KeyZ: KEY.B, KeyJ: KEY.B, ShiftLeft: KEY.B, Enter: KEY.START, Escape: KEY.START, KeyC: KEY.SEL };
let board = 0, tapped = 0; const fingers = new Map();
addEventListener('keydown', e => { const k = MAP[e.code]; if (!k || e.metaKey || e.ctrlKey || (e.target.closest?.('#sound,a') && /Space|Enter/.test(e.code))) return; e.preventDefault(); wake(); if (!e.repeat) { board |= k; tapped |= k; } });
addEventListener('keyup', e => { board &= ~(MAP[e.code] || 0); });
const mid2 = id => { const r = $(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };
const near = (id, x, y, slack) => { const [a, b, w] = mid2(id); return Math.hypot(x - a, y - b) < w / 2 * slack; };
// The pad favours left and right, so a thumb that drifts up or down keeps running.
function padKeys(x, y) { const [a, b, w] = mid2('pad'), dx = x - a, dy = y - b; if (Math.hypot(dx, dy) < w * .07) return 0; return Math.abs(dy) > Math.abs(dx) * 1.7 ? dy < 0 ? KEY.U : KEY.D : dx < 0 ? KEY.L : KEY.R; }
// A thumb laid across both buttons presses both, as on the real thing.
const abKeys = (x, y) => (near('a', x, y, 1.7) ? KEY.A : 0) | (near('b', x, y, 1.7) ? KEY.B : 0);
function press(x, y) {
  const inside = (id, m) => { const r = $(id).getBoundingClientRect(); return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
  if (inside('start', 6)) return ['', KEY.START]; if (inside('select', 6)) return ['', KEY.SEL];
  const k = abKeys(x, y); if (k) return ['ab', k]; if (inside('pad', 34)) return ['pad', padKeys(x, y)]; return ['', inside('glass', 0) ? KEY.START : 0];
}
const shell = $('console');
shell.addEventListener('pointerdown', e => { if (e.target.closest('#sound,a')) return; e.preventDefault(); wake(); const [zone, k] = press(e.clientX, e.clientY); fingers.set(e.pointerId, { zone, k }); tapped |= k; });
addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f || !f.zone) return; const n = f.zone === 'pad' ? padKeys(e.clientX, e.clientY) : abKeys(e.clientX, e.clientY); tapped |= n & ~f.k; f.k = n; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { fingers.delete(e.pointerId); wake(); });
for (const n of ['touchstart', 'touchmove', 'dblclick', 'contextmenu']) shell.addEventListener(n, e => { if (!e.target.closest?.('#sound,a')) e.preventDefault(); }, { passive: false });
function pads() { let k = 0; try { for (const g of navigator.getGamepads?.() || []) if (g) { const b = i => g.buttons[i]?.pressed; if (b(14) || g.axes[0] < -.4) k |= KEY.L; if (b(15) || g.axes[0] > .4) k |= KEY.R; if (b(12) || g.axes[1] < -.6) k |= KEY.U; if (b(13) || g.axes[1] > .6) k |= KEY.D; if (b(0)) k |= KEY.A; if (b(1) || b(2) || b(7)) k |= KEY.B; if (b(9)) k |= KEY.START; if (b(8)) k |= KEY.SEL; } } catch {} return k; }
const label = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); wake(); if (master) master.gain.value = save.sound ? .5 : 0; label(); });
const letGo = () => { board = 0; fingers.clear(); if (scene === 'play' && !S.p.dead && !S.win) go('pause'); };
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); ac?.suspend(); } });

// The picture is scaled by whole device pixels, so every dot is the same size.
function fit() { const b = $('bezel').getBoundingClientRect(), d = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min((b.width - 16) / W, (b.height - 14) / H) * d)) / d; $('glass').style.width = W * k + 'px'; $('glass').style.height = H * k + 'px'; $('glass').style.setProperty('--dot', k + 'px'); }
const seen = new ResizeObserver(fit); seen.observe($('bezel')); fit();
let then = 0, owed = 0, auto = true;
function loop(now) {
  requestAnimationFrame(loop); if (!auto) return; owed = Math.min(owed + (now - then) / 1000, .1); then = now;
  while (owed >= Sim.DT) {
    owed -= Sim.DT; let k = board | tapped | pads(); tapped = 0; for (const f of fingers.values()) k |= f.k; tick(k);
    for (const [id, v] of [['a', KEY.A], ['b', KEY.B], ['start', KEY.START], ['select', KEY.SEL]]) $(id).classList.toggle('on', !!(k & v));
    $('pad').dataset.dir = k & KEY.L ? 'l' : k & KEY.R ? 'r' : k & KEY.U ? 'u' : k & KEY.D ? 'd' : '';
  }
  playMusic();
}
setPalette(); label();
globalThis.KettleKid = { tick, save, enter, get S() { return S; }, get scene() { return scene; }, set auto(v) { auto = v; }, set form(v) { form = v; } };   // for play-testing
requestAnimationFrame(n => { then = n; loop(n); });
}
