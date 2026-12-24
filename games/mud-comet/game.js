// Mud Comet: screens, drawing, sound and controls. The riding itself lives in sim.js.
{
const { KEY, Racer, botInput, clamp, HUB } = Sim;
const $ = id => document.getElementById(id);
const W = 160, H = 144, HUD = 16;
const PAR = [29.6, 31.4, 31.1, 33.2, 29.4, 33.3, 34.2, 43.2];   // the computer rider's clean times
const LEVELS = [{ n: 'A', slack: 1.7, power: .88 }, { n: 'B', slack: 1.35, power: .94 }, { n: 'C', slack: 1.14, power: 1 }];
const PALETTES = [
  { n: 'POND', c: ['#d7e08a', '#97ad3f', '#47692f', '#14301f'] },
  { n: 'POCKET', c: ['#e8e8dc', '#a9a99c', '#5c5c55', '#17171a'] },
  { n: 'SUNSET', c: ['#ffe9c4', '#f5a35c', '#a83f4b', '#2c1638'] },
  { n: 'ICE', c: ['#e6f7f7', '#84c5d8', '#3a679f', '#141c46'] },
];

// ---------- saved settings, best times and ghosts (this browser only) ----------
const STORE = 'mudcomet.v1';
let save = { course: 0, level: 0, mode: 0, pal: 0, sound: true, best: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch {} };
const pack = rec => { const o = []; for (const k of rec) o.length && o.at(-1)[0] === k ? o.at(-1)[1]++ : o.push([k, 1]); return o; };
const unpack = o => o.flatMap(([k, n]) => Array(n).fill(k));

// ---------- a four-shade screen ----------
const ctx = $('lcd').getContext('2d'), img = ctx.createImageData(W, H), out = new Uint32Array(img.data.buffer), buf = new Uint8Array(W * H);
let lut = [];
const setPalette = () => { lut = PALETTES[save.pal].c.map(h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }); $('glass').style.background = PALETTES[save.pal].c[0]; };
const px = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = c; };
const rect = (x, y, w, h, c) => { for (let j = Math.max(0, y | 0); j < Math.min(H, (y | 0) + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(W, (x | 0) + w); i++) buf[j * W + i] = c; };
const frameBox = (x, y, w, h, a = 0, b = 3) => { rect(x, y, w, h, b); rect(x + 1, y + 1, w - 2, h - 2, a); };
const FONT = {}; '0:3E5149453E 1:00427F4000 2:4261514946 3:2141454B31 4:1814127F10 5:2745454539 6:3C4A494930 7:0171090503 8:3649494936 9:064949291E A:7E1111117E B:7F49494936 C:3E41414122 D:7F4141221C E:7F49494941 F:7F09090901 G:3E4149497A H:7F0808087F I:00417F4100 J:2040413F01 K:7F08142241 L:7F40404040 M:7F020C027F N:7F0408107F O:3E4141413E P:7F09090906 Q:3E4151215E R:7F09192946 S:4649494931 T:01017F0101 U:3F4040403F V:1F2040201F W:3F4038403F X:6314081463 Y:0708700807 Z:6151494543 .:0060600000 -:0808080808 !:00005F0000 /:2010080402 +:08083E0808 >:0041221408 <:0814224100 ?:0201510906 \':0005030000 ,:0050300000'
  .split(' ').forEach(e => FONT[e[0]] = e.slice(2).match(/../g).map(v => parseInt(v, 16)));
FONT[':'] = [0, 0x36, 0x36, 0, 0];
const text = (s, x, y, c = 3, back) => { s = String(s); if (back !== undefined) rect(x - 2, y - 2, s.length * 6 + 3, 11, back); for (const ch of s) { (FONT[ch] || []).forEach((col, i) => { for (let j = 0; j < 7; j++) if (col >> j & 1) px(x + i, y + j, c); }); x += 6; } };
const mid = (s, y, c, back) => text(s, Math.round(80 - String(s).length * 3), y, c, back);
const big = (s, x, y, c) => { for (const ch of s) { (FONT[ch] || []).forEach((col, i) => { for (let j = 0; j < 7; j++) if (col >> j & 1) for (let k = 0; k < 4; k++) rect(x + i * 3 + ((6 - j) * 3 + 3 - k) / 5, y + j * 4 + k, 4, 1, c); }); x += 19; } };
const line = (x0, y0, x1, y1, c, put = px) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { put(x0, y0, c); if (x0 === x1 && y0 === y1) break; const t = 2 * e; if (t >= dy) { e += dy; x0 += sx; } if (t <= dx) { e += dx; y0 += sy; } } };
const clock = t => { t = Math.max(0, t); return `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0')}`; };
const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };

// ---------- bike and rider: drawn from joints, so they stay crisp at every angle ----------
const S = 48, tile = new Int8Array(S * S);
const plot = (x, y, c) => { if (x > 0 && x < S - 1 && y > 0 && y < S - 1) tile[y * S + x] = c; };
const disc = (x, y, r, c) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1) plot(Math.round(x) + i, Math.round(y) + j, c); };
function drawBike(sx, sy, a, { shirt = 1, lean = 0, rider = true, spin = 0, ghost = false, helmet = 3 } = {}) {
  a = Math.round(a / (Math.PI / 20)) * (Math.PI / 20);
  const ca = Math.cos(a), sa = Math.sin(a), P = (x, y) => [24 + x * ca - y * sa, 24 - x * sa - y * ca];
  const seg = (p, q, c, fat) => { const [ax, ay] = P(...p), [bx, by] = P(...q); line(ax, ay, bx, by, c, plot); if (fat) { line(ax + 1, ay, bx + 1, by, c, plot); line(ax, ay + 1, bx, by + 1, c, plot); } };
  tile.fill(-1);
  for (const wx of [-8, 8]) { const [x, y] = P(wx, -4); disc(x, y, 4, 3); disc(x, y, 2, 0); plot(Math.round(x + Math.cos(spin) * 1.5), Math.round(y + Math.sin(spin) * 1.5), 2); plot(Math.round(x), Math.round(y), 3); }
  seg([-8, -4], [-1, -1], 3, 1); seg([8, -4], [5, 5], 3); seg([9, -4], [6, 5], 3);
  seg([-2, -3], [3, -2], 2, 1); seg([-1, 0], [4, 1], 3, 1); seg([0, 2], [4, 3], shirt ? 2 : 1, 1);
  seg([-10, 3], [-1, 2], 3, 1); seg([6, 2], [11, 1], 3); seg([5, 5], [4, 7], 3);
  if (rider) {
    const hx = -4 - Math.max(0, -lean) * 2, sh = [1 + lean * 3, 10 - Math.abs(lean)];
    seg([hx, 5], [2, 4], 3, 1); seg([2, 4], [0, -2], 3, 1);
    seg([hx, 5], sh, shirt, 1); seg([hx + 1, 5], [sh[0] + 1, sh[1]], shirt, 1); seg([hx + 2, 6], [sh[0] + 2, sh[1]], shirt); seg([hx - 1, 6], [sh[0] - 1, sh[1] + 1], 3);
    seg([sh[0] + 1, sh[1] - 1], [6, 6], 3, 1);
    const [x, y] = P(sh[0] + 2, sh[1] + 3); disc(x, y, 3, helmet); const [vx, vy] = P(sh[0] + 4, sh[1] + 3); disc(vx, vy, 1, helmet ? 0 : 3);
  }
  sx = Math.round(sx) - 24; sy = Math.round(sy) - 24;
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const i = y * S + x, c = tile[i];
    if (sy + y < HUD) continue;
    if (ghost) { if (c > 0 && (x + y & 1)) px(sx + x, sy + y, 2); }
    else if (c >= 0) px(sx + x, sy + y, c);
    else if (tile[i - 1] >= 0 || tile[i + 1] >= 0 || tile[i - S] >= 0 || tile[i + S] >= 0) px(sx + x, sy + y, 0);
  }
}

// ---------- scenery ----------
const THEMES = {
  hills: { sky: 0, far: 1, dirt: 2, spec: 3, edge: 3, lip: 1 }, desert: { sky: 0, far: 1, dirt: 1, spec: 2, edge: 3, lip: 0 },
  pines: { sky: 0, far: 1, dirt: 2, spec: 3, edge: 3, lip: 0 }, night: { sky: 3, far: 2, dirt: 1, spec: 2, edge: 0, lip: 0 },
  stadium: { sky: 0, far: 1, dirt: 2, spec: 1, edge: 3, lip: 0 } };
function backdrop(name, cx, cy, t) {
  const T = THEMES[name], hz = 100 - clamp((cy - 100) * .12, -14, 22) | 0;
  rect(0, HUD, W, H - HUD, T.sky);
  if (name === 'night') {
    for (let i = 0; i < 34; i++) px(hash(i) % 170 - (cx * .02 | 0) % 10, 18 + hash(i + 99) % 60, i % 3 ? 1 : 0);
    const bx = 122, by = 34; for (let i = 0; i < 46; i++) if (hash(i) % 46 > i) px(bx + 5 + i * .8, by - i * .42 + (hash(i * 7) % 5 - 2) * i / 30, i < 16 ? 0 : 1);
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 18) px(bx + i, by + j, 0);
  } else for (let i = 0; i < 4; i++) { const x = ((i * 67 - cx * .06) % 230 + 230) % 230 - 40, y = 26 + i * 17 % 30; rect(x + 9, y - 2, 8, 2, 1); rect(x + 6, y, 16, 2, 1); rect(x + 2, y + 2, 25, 2, 1); rect(x, y + 4, 30, 2, 1); }
  for (let x = 0; x < W; x++) {
    const w = x + cx * .18, v = x + cx * .4; let y;
    if (name === 'desert') y = hz - (Math.sin(w * .035) > .1 ? 26 : 6) - (Math.sin(w * .035) > .6 ? 8 : 0);
    else if (name === 'stadium') y = hz - 30;
    else if (name === 'night') y = hz - 6 - hash(w / 11 | 0) % 26;
    else y = hz - 14 - Math.sin(w * .03) * 9 - Math.sin(w * .071) * 4;
    rect(x, Math.max(HUD, y), 1, H, T.far);
    if (name === 'stadium') { for (let r = 0; r < 6; r++) { const h = hash((w | 0) / 4 + r * 911 | 0); if ((w & 3) < 3) rect(x, y + 3 + r * 5 - (h + (t >> 4)) % 2, 1, 3, h % 3 === 0 ? 2 : 0); } if ((w | 0) % 60 < 2) rect(x, y - 14, 1, 14, 2); if ((w | 0) % 60 < 9) rect(x, y - 18, 1, 4, 2); }
    if (name === 'night' && (w | 0) % 11 % 4 === 2) for (let r = 0; r < 4; r++) if (hash((w | 0) * 3 + r) % 3 === 0) rect(x, y + 4 + r * 6, 1, 2, 0);
    if (name === 'pines') { const k = v / 14 | 0, d = Math.abs(((v % 14) + 14) % 14 - 7), h = 24 + hash(k) % 14; if (d < 6) { const top = hz + 6 - h + d * 3 - (d * 3) % 5; rect(x, top, 1, H, (x & 1) && d > 3 ? 1 : 2); } }
    if (name === 'desert') { const k = v / 74 | 0, d = (v % 74 | 0) - 20 - hash(k) % 30, y0 = hz + 8; if (d >= 0 && d < 3) rect(x, y0 - 18, 1, 30, 2); if ((d >= -4 && d < 0) || (d >= 3 && d < 7)) rect(x, y0 - 7 - (d > 0 ? 4 : 0), 1, 2, 2); if (d === -4 || d === 6) rect(x, y0 - 13 - (d > 0 ? 3 : 0), 1, 7, 2); }
    if (name === 'hills') { const yy = hz + 2 - Math.abs(Math.sin(v * .02)) * 10; rect(x, yy, 1, H, 1); if (hash(v | 0) % 9 === 0) px(x, yy + 3 + hash((v | 0) + 5) % 12, 2); if (hash(v / 9 | 0) % 5 === 0) { const d = Math.abs((v % 9 | 0) - 4); rect(x, yy - 8 + d * d / 4, 1, 8 - d, 2); if (d === 0) rect(x, yy, 1, 3, 2); } }
  }
}
function world(c, cx, cy, t, taken) {
  const T = THEMES[c.theme]; cx = Math.round(cx); cy = Math.round(cy);
  for (const p of c.plats) if (p.x1 > cx && p.x0 < cx + W) {
    const y = p.y[0] - cy, x = p.x0 - cx, n = p.x1 - p.x0;
    for (let i = 8; i < n; i += 34) for (let j = y + 6; j < H; j++) { const gy = c.ground[p.x0 + i]; if (gy === gy && j > gy - cy) break; if (j >= HUD) { px(x + i, j, T.sky === 3 ? 1 : 2); px(x + i + 5, j, T.sky === 3 ? 1 : 2); if (j % 8 === 0) rect(x + i, j, 6, 1, T.sky === 3 ? 1 : 2); } }
    if (y > HUD - 6) { frameBox(x, y, n, 7, 1, 3); rect(x + 1, y + 1, n - 2, 2, 0); for (let i = 6; i < n; i += 12) px(x + i, y + 4, 3); }
  }
  for (const l of c.loops) if (l.x + 60 > cx && l.x - 40 < cx + W) for (let a = 0; a < 6.283; a += .012) {
    const nx = Math.sin(a), ny = Math.cos(a), bx = l.x + l.shift * a / 6.283 - cx, by = l.y - l.r - cy;
    for (let k = 0; k < 6; k++) { const y = by + ny * (l.r + k); if (y >= HUD) px(bx + nx * (l.r + k), y, k === 0 || k === 5 ? 3 : k === 1 ? 0 : (a * 12 | 0) & 1 ? 2 : 1); }
  }
  for (let x = 0; x < W; x++) {
    const wx = cx + x, g = c.ground[wx];
    if (g === g) {
      const y = Math.round(g) - cy, mud = c.muds.some(m => wx > m.x0 && wx < m.x1);
      for (let j = Math.max(HUD, y); j < H; j++) {
        const d = j - y; let s = T.dirt;
        if (mud && d < 7) s = d === 0 ? 3 : (wx + (t >> 3) + d * 3) % 9 < 2 ? 0 : 3;
        else if (d < 1) s = T.edge; else if (d < 3) s = T.lip;
        else { const h = hash((wx >> 1) * 131 + (j + cy >> 1) * 7919); if (h % 13 === 0 || (d > 22 && (wx + j + cy & 1)) || (d > 40)) s = T.spec; if ((wx % 24 < 1 || (d - 3) % 12 === 0) && d > 5 && h % 4 === 0) s = T.spec; }
        buf[j * W + x] = s;
      }
      if (!mud && hash(wx) % 7 === 0 && y - 2 >= HUD) { px(x, y - 1, T.edge); if (c.theme !== 'desert') px(x, y - 2, T.edge); }
    } else {
      const q = c.gaps.find(q => wx >= q.x0 && wx < q.x1); if (!q) continue;
      const y = q.y + 26 - cy; for (let j = Math.max(HUD, y - 4); j < H; j++) { const tooth = Math.abs((wx - q.x0) % 8 - 4) * 2; if (j - y + 4 >= tooth) buf[j * W + x] = 3; }
    }
  }
  for (const l of c.logs) if (Math.abs(l.x - cx - 80) < 90) { const x = l.x - cx, y = l.y - cy; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = i * i + j * j; if (d < 28 && y + j - 4 >= HUD) px(x + i, y + j - 4, d > 17 ? 3 : d > 8 ? 0 : d > 2 ? 2 : 0); } }
  c.items.forEach((it, i) => { const x = it.x - cx, y = it.y - cy + Math.round(Math.sin(t / 10 + i)); if (taken.has(i) || x < -8 || x > 168 || y < HUD + 6) return; frameBox(x - 6, y - 6, 13, 13); text(it.t, x - 2, y - 3, 3); });
  const fx = c.finish - cx; if (fx < W + 10 && fx > -20) { const y = c.ground[c.finish] - cy; rect(fx, y - 56, 2, 56, 3); for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) if (y - 56 + j >= HUD) px(fx + 2 + i, y - 56 + j + Math.sin(i / 4 + t / 8) * 1.5, (i >> 2) + (j >> 2) & 1 ? 3 : 0); }
}

// ---------- sound ----------
let ac, master, eng, engGain, noiseBuf, nextNote = 0, step = 0, tune = null;
const NOTE = n => 440 * 2 ** ((n - 69) / 12);
function wake() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = save.sound ? .5 : 0; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      eng = ac.createOscillator(); eng.type = 'square'; engGain = ac.createGain(); engGain.gain.value = 0; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; eng.connect(f).connect(engGain).connect(master); eng.start();
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
}
function tone(f0, f1, dur, vol = .12, type = 'square', at = 0) { if (!ac || ac.state !== 'running') return; const t = (at || ac.currentTime), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
function hiss(dur, vol, freq, at = 0) { if (!ac || ac.state !== 'running') return; const t = at || ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur); }
const arp = (notes, gap = .07, vol = .12) => { if (ac) notes.forEach((n, i) => tone(NOTE(n), NOTE(n), .13, vol, 'square', ac.currentTime + i * gap + .01)); };
const SFX = {
  nitro: () => { hiss(.5, .35, 1400); tone(160, 900, .4, .07, 'sawtooth'); }, item: () => arp([76, 83, 88]), loop: () => arp([72, 76, 79, 84, 88]), flip: () => arp([79, 84, 79, 88], .06), smooth: () => arp([84, 91], .05, .07),
  land: v => hiss(.12, .1 + .25 * v, 220), log: () => { hiss(.15, .3, 500); tone(180, 60, .15, .12); }, hop: () => tone(300, 500, .07, .06), crash: () => { hiss(.6, .5, 420); tone(300, 40, .5, .12); }, blip: () => tone(700, 700, .05, .07), ok: () => arp([79, 86], .06), beep: () => tone(440, 440, .14, .12), go: () => tone(880, 880, .4, .12) };
// Original tunes, eighth notes: lead, bass roots (one per bar).
const TUNES = {
  title: { bpm: 126, lead: [64, 0, 67, 71, 0, 72, 71, 67, 62, 0, 66, 69, 0, 71, 69, 66, 60, 0, 64, 67, 0, 69, 71, 72, 71, 0, 0, 69, 67, 66, 64, 0], bass: [40, 38, 36, 35] },
  race: { bpm: 158, lead: [69, 0, 72, 76, 0, 74, 72, 0, 67, 0, 71, 74, 0, 72, 71, 0, 65, 0, 69, 72, 0, 71, 69, 72, 76, 0, 76, 74, 72, 71, 68, 0, 69, 72, 76, 81, 0, 79, 76, 0, 74, 0, 79, 77, 76, 74, 71, 0, 72, 0, 77, 76, 0, 72, 69, 0, 71, 0, 68, 71, 76, 0, 0, 0], bass: [45, 43, 41, 40, 45, 43, 41, 40] } };
function music(name) { if (tune !== name) { tune = name; step = 0; nextNote = 0; } }
function playMusic() {
  if (!tune || !ac || ac.state !== 'running' || !save.sound) return;
  const T = TUNES[tune], d = 30 / T.bpm; if (nextNote < ac.currentTime) nextNote = ac.currentTime + .05;
  while (nextNote < ac.currentTime + .14) {
    const i = step % T.lead.length, n = T.lead[i], b = T.bass[(i >> 3) % T.bass.length] + (i & 1 ? 12 : 0);
    if (n) { tone(NOTE(n), NOTE(n), d * 1.5, .055, 'square', nextNote); tone(NOTE(n - 12), NOTE(n - 12), d, .02, 'square', nextNote + d * .5); }
    tone(NOTE(b), NOTE(b), d * .9, .15, 'triangle', nextNote);
    hiss(i % 4 === 2 ? .1 : .03, i % 4 === 2 ? .09 : .035, i % 4 === 2 ? 1800 : 6000, nextNote);
    step++; nextNote += d;
  }
}

// ---------- game state ----------
let scene = 'title', t = 0, row = 0, sel = 0, race = null, demo = null, keys = 0, last = 0;
const course = () => COURSES[save.course], bestKey = () => String(save.course), best = () => save.best[bestKey()];
const limit = () => Math.ceil(PAR[save.course] * LEVELS[save.level].slack);
function newRace(c, isDemo) {
  const r = { c, me: new Racer(c), rec: [], f: 0, cam: { x: 0, y: 100 }, bits: [], pop: null, count: isDemo ? 0 : 200, demo: isDemo, rival: null, ghost: null, spin: 0, shake: 0, limit: limit() };
  if (!isDemo && save.mode === 1) r.rival = new Racer(c, { power: LEVELS[save.level].power });
  if (!isDemo && save.mode === 0 && best()) { r.ghost = new Racer(c); r.ghostKeys = unpack(best().rec); }
  const m = r.me.centre(); r.cam.x = m.x - 48; r.cam.y = m.y - 98; return r;
}
const go = s => { scene = s; t = 0; sel = 0; music(s === 'title' || s === 'menu' ? 'title' : s === 'race' ? 'race' : null); };
const start = () => { race = newRace(course()); go('race'); music(null); };
function puff(r, n, x, y, vx, vy, c) { for (let i = 0; i < n; i++) r.bits.push({ x, y, vx: vx + Math.random() * 40 - 20, vy: vy - Math.random() * 40, life: 14 + Math.random() * 14, c }); if (r.bits.length > 90) r.bits.splice(0, r.bits.length - 90); }

function stepRace(r, inp) {
  if (r.count > 0) { r.count--; if (!r.demo && [180, 135, 90].includes(r.count)) SFX.beep(); if (r.count === 45 && !r.demo) { SFX.go(); music('race'); } }
  if (r.count < 45) {
    r.f++; if (!r.me.done && !r.demo) r.rec.push(inp & 63);
    r.me.step(inp);
    if (r.rival) r.rival.step(botInput(r.rival, r.f));
    if (r.ghost) r.ghost.step(r.ghostKeys[r.f - 1] || 0);
  }
  const m = r.me, p = m.centre(), night = THEMES[r.c.theme].sky === 3, dust = night ? 1 : 2;
  for (const e of m.ev) {
    if (!r.demo && SFX[e.type]) SFX[e.type](e.data);
    if (e.type === 'flip') r.pop = { s: e.data > 1 ? `${e.data} FLIPS! +${e.data}N` : 'FLIP! +1N', t: 70 };
    if (e.type === 'loop') r.pop = { s: 'LOOP! +1N', t: 60 };
    if (e.type === 'smooth') r.pop = { s: 'SMOOTH', t: 35 };
    if (e.type === 'item' && e.data === 'T') r.pop = { s: '+5 SEC', t: 50 };
    if (e.type === 'land') { puff(r, 6, p.x, p.y + 7, m.v * .3, 0, dust); r.shake = e.data * 3; }
    if (e.type === 'crash') { puff(r, 16, p.x, p.y, 20, -30, dust); r.shake = 6; }
    if (e.type === 'respawn') { r.cam.x = p.x - 48; r.cam.y = p.y - 98; }
  }
  if (m.burn) puff(r, 2, p.x - Math.cos(p.a) * 13, p.y + Math.sin(p.a) * 13, m.speed * .4, 10, r.f & 1 ? 0 : 3);
  else if (m.mode === 'ground' && inp & KEY.A && m.v > 20 && r.f % (m.inMud ? 2 : 6) === 0) puff(r, 1, p.x - 10, p.y + 7, m.v * .2, -10, m.inMud ? 3 : dust);
  for (const b of r.bits) { b.x += b.vx / 60; b.y += b.vy / 60; b.vy += 3; b.life--; } r.bits = r.bits.filter(b => b.life > 0);
  r.spin += (m.mode === 'air' ? 4 : m.v || 0) / 60 / 4 * 4; r.shake *= .85; if (r.pop && --r.pop.t <= 0) r.pop = null;
  const c = r.cam, tx = p.x - 48 + clamp(m.speed - 140, 0, 100) * .1; c.x += (tx - c.x) * .25;
  const sy = p.y - c.y; if (m.mode === 'air') { if (sy < 48) c.y += (sy - 48) * .3; if (sy > 106) c.y += sy - 106; } else c.y += (sy - 98) * .1;
  c.y = Math.max(c.y, p.y - 118); c.x = Math.max(0, c.x);
  if (ac && engGain) { const on = !r.demo && scene === 'race'; eng.frequency.setTargetAtTime(38 + m.speed * .42 + (inp & KEY.A ? 14 : 0) + (m.mode === 'air' ? 30 : 0), ac.currentTime, .03); engGain.gain.setTargetAtTime(on && m.mode !== 'crash' ? .07 : 0, ac.currentTime, .03); }
}
function drawRider(r, m, cx, cy, look) {
  const p = m.centre();
  if (m.mode === 'crash') {
    const k = 72 - m.crash, x = p.x - cx, y = p.y - cy; drawBike(x, y, p.a + k * .06, { ...look, rider: false });
    const rx = x + 8 + Math.min(k, 40) * .7, ry = y + 3 - Math.abs(Math.sin(k / 13)) * 18 * Math.exp(-k / 30), a = k * .25;
    if (ry > HUD + 5) { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 12) px(rx + i, ry + j, 3); line(rx, ry, rx + Math.cos(a) * 8, ry + Math.sin(a) * 8, 3); line(rx + 1, ry, rx + 1 + Math.cos(a + .6) * 8, ry + Math.sin(a + .6) * 8, 0); px(rx + 1, ry - 1, 0); }
    return;
  }
  const k = m.prev || 0; drawBike(p.x - cx, p.y - cy, p.a, { ...look, lean: k & KEY.L ? -1 : k & KEY.R ? 1 : 0, spin: r.spin });
}
function drawRace(r) {
  const m = r.me, sx = r.shake > .5 ? (r.f & 1 ? 1 : -1) : 0, cx = Math.max(0, r.cam.x + sx), cy = r.cam.y;
  backdrop(r.c.theme, cx, cy, r.f); world(r.c, cx, cy, r.f, m.taken);
  if (r.ghost && !r.ghost.done) drawRider(r, r.ghost, cx, cy, { ghost: true });
  if (r.rival) drawRider(r, r.rival, cx, cy, { shirt: 3, helmet: 0 });
  drawRider(r, m, cx, cy, { shirt: 0 });
  for (const b of r.bits) if (b.y - cy > HUD) rect(b.x - cx, b.y - cy, b.life > 14 ? 2 : 1, b.life > 14 ? 2 : 1, b.c);
  if (r.demo) return;
  const left = r.limit + m.bonus - m.frames / 60;
  rect(0, 0, W, HUD, 0); rect(0, HUD - 1, W, 1, 3);
  if (left > 10 || r.f % 30 < 20 || m.done) text(left.toFixed(1).padStart(4), 3, 4);
  frameBox(33, 2, 11, 11, 3, 3); text('N', 36, 4, 0); text(m.nitro, 47, 4);
  const bar = x => 60 + clamp(x / r.c.finish, 0, 1) * 90; rect(60, 8, 91, 1, 2); rect(150, 3, 1, 10, 3); rect(151, 3, 5, 4, 3);
  if (r.ghost) rect(bar(r.ghost.x) - 1, 9, 3, 3, 1); if (r.rival) { rect(bar(r.rival.x) - 1, 9, 3, 4, 3); px(bar(r.rival.x), 10, 0); } rect(bar(m.x) - 2, 3, 4, 5, 3);
  if (r.pop) mid(r.pop.s, 30, 3, 0);
  if (r.count > 0) {
    if (r.count > 45) { const n = Math.ceil((r.count - 45) / 45); if (n <= 3) { frameBox(68, 28, 24, 36); big(String(n), 71, 32, 3); } frameBox(4, 112, 152, 29); text('A GAS    B NITRO', 12, 117); text('< LEAN BACK  > FORWARD', 12, 128); }
    else { frameBox(54, 28, 52, 36); big('GO', 62, 32, 3); }
  }
}

const pick = (n, k) => { if (k & KEY.U) { sel = (sel + n - 1) % n; SFX.blip(); } if (k & KEY.D) { sel = (sel + 1) % n; SFX.blip(); } return k & (KEY.A | KEY.START); };
const options = (list, x, y) => list.forEach((s, i) => { if (i === sel) text('>', x, y + i * 12); text(s, x + 9, y + i * 12); });
function tick(k) {
  const hit = k & ~last; last = k; t++; buf.fill(0);
  if (hit & KEY.SEL) { save.pal = (save.pal + 1) % PALETTES.length; setPalette(); keep(); SFX.blip(); }
  if (scene !== 'race' && engGain) engGain.gain.setTargetAtTime(0, ac.currentTime, .03);
  if (scene === 'title') {
    if (!demo || demo.me.done || demo.f > 2400) demo = newRace(COURSES[(demo ? demo.i + 1 : 0) % 8], true), demo.i = COURSES.indexOf(demo.c);
    stepRace(demo, botInput(demo.me, demo.f)); drawRace(demo);
    rect(0, 0, W, 54, 3); rect(0, 54, W, 1, 0); rect(0, 55, W, 2, 3);
    big('MUD', 5, 4, 0); big('COMET', 62, 21, 0); for (let i = 0; i < 40; i++) { const w = 6 * (1 - i / 40); rect(58 - i * 1.4, 42 + i * .1, 2, Math.max(1, w), i % 3 ? 1 : 2); }
    rect(0, 126, W, 18, 3); if (t % 60 < 42) mid('PRESS START', 131, 0);
    if (t > 10 && hit & (KEY.START | KEY.A)) { SFX.ok(); go('menu'); }
  } else if (scene === 'menu') {
    const n = [2, 8, 3], f = ['mode', 'course', 'level'];
    if (hit & KEY.U) { row = (row + 2) % 3; SFX.blip(); } if (hit & KEY.D) { row = (row + 1) % 3; SFX.blip(); }
    const d = hit & KEY.R ? 1 : hit & KEY.L ? -1 : 0; if (d) { save[f[row]] = (save[f[row]] + d + n[row]) % n[row]; keep(); SFX.blip(); }
    rect(0, 0, W, 15, 3); mid('CHOOSE YOUR RACE', 4, 0);
    ['MODE', 'TRACK', 'LEVEL'].forEach((s, i) => { const y = 20 + i * 14; if (i === row) rect(2, y - 3, 156, 13, 1); text(s, 6, y); const v = [['SOLO', 'VS RIVAL'][save.mode], `${save.course + 1} ${course().name}`, LEVELS[save.level].n + ['  EASY', '  FAST', '  FIERCE'][save.level]][i]; text(v, 48, y); if (i === row) { text('<', 40, y); text('>', 150, y); } });
    const c = course(), T = THEMES[c.theme]; frameBox(3, 63, 154, 44, T.sky);
    let lo = 1e9, hi = -1e9; for (const y of c.ground) if (y === y) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const k2 = Math.min(26 / (hi - lo), .3), X = x => 4 + x / c.length * 152, Y = y => 101 - (hi - y) * k2;
    for (let x = 4; x < 156; x++) { const y = c.ground[Math.min(c.length - 1, (x - 4) / 152 * c.length | 0)]; if (y === y) { rect(x, Y(y), 1, 106 - Y(y) | 0, T.dirt); px(x, Y(y), T.edge); } }
    for (const l of c.loops) for (let a = 0; a < 6.3; a += .3) px(X(l.x) + Math.cos(a) * 4, Y(l.y) - 5 + Math.sin(a) * 4, T.sky === 3 ? 0 : 3);
    for (const p of c.plats) rect(X(p.x0), Y(p.y[0]) - 3, Math.max(2, (p.x1 - p.x0) / c.length * 152 | 0), 2, T.sky === 3 ? 0 : 3);
    text('LIMIT ' + clock(limit()), 6, 112); text(best() ? 'BEST  ' + clock(best().t) : 'BEST  -:--.--', 6, 122);
    if (t % 50 < 38) mid('A OR START TO RIDE', 134);
    if (t > 8 && hit & (KEY.A | KEY.START)) { SFX.ok(); start(); } else if (hit & KEY.B) go('title');
  } else if (scene === 'race') {
    if (hit & KEY.START && !race.me.done) { SFX.blip(); go('pause'); drawRace(race); return blit(); }
    stepRace(race, k & 63); drawRace(race);
    const m = race.me;
    if (m.done) { if (!race.end) { race.end = 1; finish(); } if (race.end++ > 80) go('result'); }
    else if (race.limit + m.bonus - m.frames / 60 <= 0) { race.over = true; arpOver(); go('result'); }
  } else if (scene === 'pause') {
    drawRace(race); frameBox(40, 44, 80, 60); mid('PAUSED', 49); const ok = pick(3, hit); options(['RIDE ON', 'RESTART', 'QUIT'], 50, 65);
    if (hit & KEY.START) { go('race'); } else if (ok) { SFX.ok(); if (sel === 0) go('race'); else if (sel === 1) start(); else go('menu'); }
    if (scene === 'race' && race.count > 45) music(null);
  } else if (scene === 'result') {
    drawRace(race); frameBox(14, 20, 132, 118); const m = race.me, my = m.frames / 60;
    if (race.over) { mid('TIME UP!', 28); mid('SPEND YOUR NITRO,', 46, 2); mid('IT IS QUICKER', 56, 2); }
    else {
      mid(race.rival ? race.won ? 'YOU WIN!' : 'RIVAL WINS' : race.record ? 'NEW BEST TIME!' : 'FINISHED!', 28);
      text('TIME  ' + clock(my), 26, 42); text(race.rival ? 'RIVAL ' + (race.rivalT ? clock(race.rivalT) : 'STILL OUT') : 'BEST  ' + clock(best().t), 26, 53);
      text(`FLIPS ${m.flips}  FALLS ${m.crashes}`, 26, 67);
    }
    const ok = pick(3, hit); options(['RACE AGAIN', 'NEXT TRACK', 'CHOOSE RACE'], 34, 90);
    if (t > 25 && ok) { SFX.ok(); if (sel === 0) start(); else if (sel === 1) { save.course = (save.course + 1) % 8; keep(); start(); } else go('menu'); }
  }
  blit();
}
const arpOver = () => arp([67, 64, 60, 55], .14);
function finish() {
  const r = race, time = r.me.frames / 60; music(null);
  r.rivalT = r.rival?.done ? r.rival.frames / 60 : 0; r.won = !r.rivalT || time <= r.rivalT;
  if (!best() || time < best().t) { r.record = true; save.best[bestKey()] = { t: time, rec: pack(r.rec) }; keep(); }
  r.rival && !r.won ? arpOver() : arp([72, 76, 79, 84, 79, 84, 88], .09);
}
function blit() { for (let i = 0; i < buf.length; i++) out[i] = lut[buf[i]]; ctx.putImageData(img, 0, 0); }

// ---------- controls: keyboard, touch and gamepad ----------
const MAP = { ArrowLeft: KEY.L, KeyA: KEY.L, ArrowRight: KEY.R, KeyD: KEY.R, ArrowUp: KEY.U, KeyW: KEY.U, ArrowDown: KEY.D, KeyS: KEY.D, KeyX: KEY.A, KeyK: KEY.A, Space: KEY.A, KeyZ: KEY.B, KeyJ: KEY.B, ShiftLeft: KEY.B, Enter: KEY.START, Escape: KEY.START, KeyC: KEY.SEL };
let board = 0, tapped = 0; const fingers = new Map();
addEventListener('keydown', e => { const k = MAP[e.code]; if (!k || e.metaKey || e.ctrlKey || (e.target.closest?.('#sound,a') && /Space|Enter/.test(e.code))) return; e.preventDefault(); wake(); board |= k; tapped |= k; });
addEventListener('keyup', e => { board &= ~(MAP[e.code] || 0); });
const near = (id, x, y, slack) => { const r = $(id).getBoundingClientRect(); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width / 2 * slack; };
function touchKeys(x, y) {
  const p = $('pad').getBoundingClientRect(), dx = x - p.left - p.width / 2, dy = y - p.top - p.height / 2;
  if (Math.abs(dx) < p.width * .72 && Math.abs(dy) < p.height * .72) { if (Math.hypot(dx, dy) < p.width * .1) return 0; return Math.abs(dx) > Math.abs(dy) ? dx < 0 ? KEY.L : KEY.R : dy < 0 ? KEY.U : KEY.D; }
  const inside = (id, m) => { const r = $(id).getBoundingClientRect(); return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
  if (inside('start', 0)) return KEY.START; if (inside('select', 0)) return KEY.SEL;
  // A thumb laid across both buttons presses both, as on the real thing.
  let k = (near('a', x, y, 1.7) ? KEY.A : 0) | (near('b', x, y, 1.7) ? KEY.B : 0); if (k) return k;
  return inside('start', 10) || inside('glass', 0) ? KEY.START : inside('select', 10) ? KEY.SEL : 0;
}
const down = $('console');
down.addEventListener('pointerdown', e => { if (e.target.closest('#sound,a')) return; e.preventDefault(); wake(); const k = touchKeys(e.clientX, e.clientY); fingers.set(e.pointerId, k); tapped |= k; });
addEventListener('pointermove', e => { const k = fingers.get(e.pointerId); if (k === undefined || k & (KEY.START | KEY.SEL)) return; const n = touchKeys(e.clientX, e.clientY) & 63; tapped |= n & ~k; fingers.set(e.pointerId, n); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { fingers.delete(e.pointerId); wake(); });
for (const n of ['touchstart', 'touchmove', 'dblclick', 'contextmenu']) down.addEventListener(n, e => { if (!e.target.closest?.('#sound,a')) e.preventDefault(); }, { passive: false });
function pads() { let k = 0; try { for (const g of navigator.getGamepads?.() || []) if (g) { const b = i => g.buttons[i]?.pressed; if (b(14) || g.axes[0] < -.4) k |= KEY.L; if (b(15) || g.axes[0] > .4) k |= KEY.R; if (b(12) || g.axes[1] < -.6) k |= KEY.U; if (b(13) || g.axes[1] > .6) k |= KEY.D; if (b(0) || b(7)) k |= KEY.A; if (b(1) || b(2)) k |= KEY.B; if (b(9)) k |= KEY.START; if (b(8)) k |= KEY.SEL; } } catch {} return k; }
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); wake(); if (master) master.gain.value = save.sound ? .5 : 0; soundLabel(); });
const letGo = () => { board = 0; fingers.clear(); if (scene === 'race' && !race.me.done) go('pause'); };
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); ac?.suspend(); } });

// The picture is scaled by whole device pixels, so every dot is the same size.
function fit() {
  const box = $('bezel').getBoundingClientRect(), d = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min((box.width - 16) / W, (box.height - 14) / H) * d)) / d;
  $('glass').style.width = W * k + 'px'; $('glass').style.height = H * k + 'px'; $('glass').style.setProperty('--dot', k + 'px');
}
const seen = new ResizeObserver(fit); seen.observe($('bezel')); fit();

let then = 0, owed = 0;
function loop(now) {
  requestAnimationFrame(loop); owed = Math.min(owed + (now - then) / 1000, .1); then = now;
  while (owed >= Sim.DT) {
    owed -= Sim.DT; let k = board | tapped | pads(); tapped = 0; for (const v of fingers.values()) k |= v; keys = k; tick(k);
    for (const [id, v] of [['a', KEY.A], ['b', KEY.B], ['start', KEY.START], ['select', KEY.SEL]]) $(id).classList.toggle('on', !!(k & v));
    $('pad').dataset.dir = k & KEY.L ? 'l' : k & KEY.R ? 'r' : k & KEY.U ? 'u' : k & KEY.D ? 'd' : '';
  }
  playMusic();
}
setPalette(); soundLabel(); music('title');
globalThis.MudComet = { tick, get race() { return race; }, get scene() { return scene; }, save };   // for play-testing
requestAnimationFrame(n => { then = n; loop(n); });
}
