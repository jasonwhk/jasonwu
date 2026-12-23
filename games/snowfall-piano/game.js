'use strict';
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* slack is how far off (in seconds) a tap may be and still catch a flake */
const LEVELS = {
  easy: { label: 'Easy', sub: 'Tap anywhere', tempo: .72, slack: .24, fall: 2.6, any: true },
  medium: { label: 'Medium', sub: 'Tap the right key', tempo: .78, slack: .19, fall: 2.4 },
  hard: { label: 'Hard', sub: 'Full speed, pairs', tempo: 1, slack: .14, fall: 1.9, pairs: true },
};
const CLOSE = .075; // a tap this near counts as right on time

/* ---------- Sound: piano samples, with a plain tone if they cannot load ---------- */
const SAMPLES = [42, 48, 54, 60, 63, 66, 69, 72, 75], files = {}, buffers = {};
for (const n of SAMPLES) files[n] = fetch(`piano/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
let ctx, out, ready, voices = [];
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -14; squeeze.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = 1.1; out.connect(squeeze);
    ready = Promise.all(SAMPLES.map(async n => {
      const data = await files[n];
      if (data) await new Promise(done => ctx.decodeAudioData(data, b => { buffers[n] = b; done(); }, done));
    }));
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ready;
}
function note(midi, level, len, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, g = ctx.createGain();
  const n = SAMPLES.reduce((a, b) => Math.abs(b - midi) < Math.abs(a - midi) ? b : a);
  let src;
  if (buffers[n]) { src = ctx.createBufferSource(); src.buffer = buffers[n]; src.playbackRate.value = 2 ** ((midi - n) / 12); }
  else { src = ctx.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((midi - 69) / 12); level *= .4; }
  g.gain.setValueAtTime(level, t); g.gain.setTargetAtTime(0, t + len, .16);
  src.connect(g).connect(out); src.start(t); src.stop(t + len + 1);
  voices.push({ g, src }); src.onended = () => { voices = voices.filter(v => v.src !== src); };
}
function hush() { for (const { g, src } of voices) { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, .05); src.stop(ctx.currentTime + .3); } catch {} } }
let hiss;
function sleighbell(level, delay = 0) {
  if (!ctx) return;
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + delay, src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = hiss; g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0008, t + .14);
  for (const f of [5400, 7900]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 14; src.connect(b).connect(g); }
  g.connect(out); src.start(t);
}

/* ---------- What is remembered ---------- */
let saved = { song: 'jingle', level: 'easy', best: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('snowfall-piano')) }; } catch {}
if (!LEVELS[saved.level]) saved.level = 'easy';
const save = () => { try { localStorage.setItem('snowfall-piano', JSON.stringify(saved)); } catch {} };

/* ---------- Stage ---------- */
const view = $('view'), g2 = view.getContext('2d'), back = document.createElement('canvas');
let W = 0, H = 0, dpr = 1, keyTop = 0, boardX = 0, boardW = 0, whites = [], blacks = [], tree, puffs = [], sky = [];
const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
function setKeys(lo, hi) {
  while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
  const list = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) list.push(m);
  while (list.length < 8) { let m = list.at(-1) + 1; if (isBlack(m)) m++; list.push(m); }
  whites = list.map(midi => ({ midi, down: 0, snow: 0 }));
  blacks = list.slice(0, -1).flatMap((m, i) => isBlack(m + 1) ? [{ midi: m + 1, edge: i + 1, down: 0 }] : []);
}
const laneW = () => boardW / whites.length;
const laneX = i => boardX + (i + .5) * laneW();

/* Flakes are drawn once, then stamped. */
const flakes = [0, 1, 2].map(kind => {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const x = c.getContext('2d'); x.translate(80, 80); x.lineCap = 'round'; x.strokeStyle = '#fff';
  const halo = x.createRadialGradient(0, 0, 8, 0, 0, 78); halo.addColorStop(0, '#0d3140c0'); halo.addColorStop(.75, '#0d314090'); halo.addColorStop(1, '#0d314000');
  x.fillStyle = halo; x.fillRect(-80, -80, 160, 160);
  for (let a = 0; a < 6; a++) {
    x.lineWidth = 8; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -60);
    for (const [y, l] of [[[-30, 17], [-46, 12]], [[-22, 13], [-40, 20]], [[-34, 21]]][kind]) { x.moveTo(-l, y - l * .7); x.lineTo(0, y); x.lineTo(l, y - l * .7); }
    x.stroke();
    if (kind === 2) { x.beginPath(); x.arc(0, -64, 7, 0, 7); x.fillStyle = '#fff'; x.fill(); }
    x.rotate(Math.PI / 3);
  }
  x.lineWidth = 6; x.beginPath(); for (let a = 0; a < 7; a++) x.lineTo(Math.sin(a * Math.PI / 3) * 18, -Math.cos(a * Math.PI / 3) * 18); x.fillStyle = '#d5302f'; x.fill(); x.stroke();
  return c;
});

function layout() {
  W = view.clientWidth; H = view.clientHeight; if (!W || !H) return;
  dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [view, back]) { c.width = W * dpr; c.height = H * dpr; }
  const keyH = clamp(H * .25, 118, 240);
  keyTop = H - keyH; boardW = Math.min(W, 960); boardX = (W - boardW) / 2;
  document.body.style.setProperty('--keys', keyH + 'px');
  sky = Array.from({ length: Math.min(70, W * H / 9000) }, () => ({ x: Math.random(), y: Math.random(), r: .7 + Math.random() * 1.3, v: .012 + Math.random() * .02 }));
  paintBack();
}
function paintBack() {
  const c = back.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const base = keyTop, grad = (y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  c.fillStyle = grad(0, base * .8, '#0d3140', '#175364', '#4c8b92', '#f0a884'); c.fillRect(0, 0, W, H);
  c.fillStyle = '#e8f5f5'; for (let i = 0; i < 40; i++) c.fillRect(rnd() * W, rnd() * base * .42, 1.6, 1.6);
  const mx = W * .84, my = base * .27, mr = clamp(W * .06, 20, 38); // moon
  c.fillStyle = '#ffffff16'; c.beginPath(); c.arc(mx, my, mr * 2, 0, 7); c.fill();
  c.fillStyle = '#fdf3dc'; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill();
  c.fillStyle = '#efdcc0'; for (const [x, y, r] of [[-.35, -.2, .2], [.2, .35, .26], [.35, -.35, .13]]) { c.beginPath(); c.arc(mx + x * mr, my + y * mr, r * mr, 0, 7); c.fill(); }
  // mountains: lit from the moon's side
  const peaks = W < 700 ? [[-.02, .5, .36], [.42, .57, .3], [.98, .47, .4]] : [[.02, .5, .2], [.24, .58, .16], [.44, .52, .2], [.7, .57, .17], [.93, .48, .22]];
  for (const [x, y, w] of peaks) {
    const px = x * W, py = y * base, half = w * W, foot = base * .8;
    c.fillStyle = '#c9dfe2'; c.beginPath(); c.moveTo(px - half, foot); c.lineTo(px, py); c.lineTo(px + half, foot); c.fill();
    c.fillStyle = '#6d9fac'; c.beginPath(); c.moveTo(px - half, foot); c.lineTo(px, py); c.lineTo(px - half * .1, py + (foot - py) * .34); c.lineTo(px + half * .06, py + (foot - py) * .5); c.lineTo(px - half * .16, foot); c.fill();
  }
  const hill = (y, dip, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y - dip, W * .55, y + dip, W, y - dip * .4); c.lineTo(W, H); c.lineTo(0, H); c.fill(); };
  const fir = (x, y, h, dark, lit, snow) => {
    c.fillStyle = '#3d2a26'; c.fillRect(x - h * .04, y - h * .1, h * .08, h * .1);
    for (let i = 0; i < 3; i++) {
      const t = y - h * (.42 + i * .29), b = y - h * (.07 + i * .25), w = h * (.31 - i * .075);
      c.fillStyle = dark; c.beginPath(); c.moveTo(x, t); c.quadraticCurveTo(x - w * .4, b - h * .1, x - w, b); c.quadraticCurveTo(x, b + h * .05, x + w, b); c.quadraticCurveTo(x + w * .4, b - h * .1, x, t); c.fill();
      c.fillStyle = lit; c.beginPath(); c.moveTo(x, t); c.quadraticCurveTo(x + w * .4, b - h * .1, x + w, b); c.quadraticCurveTo(x + w * .5, b + h * .02, x + w * .2, b + h * .01); c.fill();
      if (snow) { c.fillStyle = snow; c.beginPath(); c.moveTo(x, t); c.quadraticCurveTo(x + w * .4, b - h * .1, x + w, b); c.quadraticCurveTo(x + w * .45, b - h * .055, x + w * .1, t + h * .1); c.fill(); }
    }
  };
  hill(base * .76, base * .03, '#8fbac2');
  for (let i = 0, n = Math.ceil(W / 24); i < n; i++) fir((i + rnd() * .8) * W / n, base * (.765 + rnd() * .025), base * (.07 + rnd() * .055), '#1b4c55', '#235c64');
  hill(base * .82, -base * .03, '#c3dce0');
  const house = (x, y, s, wall, shade) => {
    c.fillStyle = shade; c.fillRect(x, y - s * .55, s * .42, s * .57);
    c.fillStyle = wall; c.fillRect(x + s * .42, y - s * .55, s * .7, s * .57);
    c.fillStyle = shade; c.beginPath(); c.moveTo(x, y - s * .55); c.lineTo(x + s * .21, y - s * .95); c.lineTo(x + s * .42, y - s * .55); c.fill();
    c.fillStyle = '#5b3a35'; c.fillRect(x + s * .78, y - s * 1.12, s * .13, s * .3);
    c.fillStyle = '#f4f9fb'; c.beginPath(); c.moveTo(x + s * .2, y - s * 1.0); c.lineTo(x + s * .98, y - s * 1.0); c.lineTo(x + s * 1.2, y - s * .5); c.lineTo(x + s * .44, y - s * .5); c.fill();
    c.fillRect(x + s * .76, y - s * 1.16, s * .17, s * .07);
    c.lineWidth = s * .07; c.strokeStyle = '#dcebee'; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * .04, y - s * .5); c.lineTo(x + s * .21, y - s * .98); c.stroke();
    c.fillStyle = '#ffd98a'; for (const [a, b, w] of [[.12, .42, .17], [.52, .4, .17], [.83, .4, .17]]) { c.fillRect(x + s * a, y - s * b, s * w, s * .2); }
    c.fillStyle = '#ffd98a40'; c.beginPath(); c.ellipse(x + s * .75, y + s * .08, s * .5, s * .06, 0, 0, 7); c.fill();
    c.strokeStyle = shade; c.lineWidth = Math.max(1, s * .02); for (const a of [.605, .915]) { c.beginPath(); c.moveTo(x + s * a, y - s * .4); c.lineTo(x + s * a, y - s * .2); c.stroke(); }
  };
  const hs = clamp(W * .15, 46, 110), mid = W / 2;
  house(Math.max(6, mid - hs * 4.3), base * .835, hs * .8, '#e8c9a0', '#b98f73');
  house(Math.max(W * .13, mid - hs * 3.1), base * .87, hs, '#d5604f', '#97403f');
  house(Math.min(W * .73, mid + hs * 2.1), base * .865, hs * .95, '#f0dcb4', '#bd9b80');
  if (W > 700) { house(mid + hs * 3.6, base * .84, hs * .8, '#7fa9a8', '#4f7c80'); house(mid - hs * 5.6, base * .85, hs * .75, '#8c6c8a', '#644b68'); }
  hill(base * .9, base * .025, grad(base * .88, base, '#f4f9fb', '#b9d5dc'));
  c.fillStyle = '#9cc0ca'; c.beginPath(); c.moveTo(0, base * .98); c.quadraticCurveTo(W * .3, base * .93, W, base * .99); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  // the tree
  const h = Math.min(base * .56, W * .92), ty = base * .945; tree = { x: mid, y: ty, h };
  c.fillStyle = '#9fc3cc'; c.beginPath(); c.ellipse(mid - h * .1, ty, h * .36, h * .035, 0, 0, 7); c.fill();
  c.fillStyle = '#4a2f29'; c.fillRect(mid - h * .035, ty - h * .1, h * .07, h * .1);
  for (let i = 0; i < 5; i++) {
    const b = ty - h * (.07 + i * .165), t = b - h * .29, w = h * (.36 - i * .066), pts = 6;
    const skirt = () => { c.beginPath(); c.moveTo(mid, t); c.quadraticCurveTo(mid - w * .35, b - h * .1, mid - w, b); for (let k = 1; k <= pts; k++) { const x = mid - w + 2 * w * k / pts; c.quadraticCurveTo(x - w / pts, b + h * (k % 2 ? .05 : .035), x, b - (k === pts ? 0 : h * .006)); } c.quadraticCurveTo(mid + w * .35, b - h * .1, mid, t); };
    skirt(); c.fillStyle = grad(t, b, '#1d6a55', '#0b3f39'); c.fill();
    c.save(); skirt(); c.clip();
    c.fillStyle = '#2c8767'; c.beginPath(); c.moveTo(mid, t); c.quadraticCurveTo(mid + w * .5, b - h * .06, mid + w * 1.05, b + h * .05); c.lineTo(mid + w * .5, b + h * .05); c.quadraticCurveTo(mid + w * .3, b - h * .08, mid, t); c.fill();
    c.strokeStyle = '#f4f9fb'; c.lineCap = 'round'; c.lineWidth = h * .02; c.beginPath(); c.moveTo(mid + w * .99, b - h * .004); c.quadraticCurveTo(mid + w * .5, b - h * .055, mid + w * .3, b - h * .12); c.stroke();
    c.restore();
  }
}
const LAMPS = ['#ff5a4d', '#ffd45c', '#7fe3ff', '#ff9ec4', '#fff3cf'];
/* Lamp i of n, from the lowest branch to the tip, wound round like a string of lights. */
function lamp(i, n) {
  const up = 1 - Math.sqrt(1 - (i + .5) / n * .985), y = tree.y - tree.h * (.1 + up * .82), half = tree.h * .265 * (1 - up) + tree.h * .012;
  const wind = up * 7.5 % 1, x = (Math.floor(up * 7.5) % 2 ? 1 - wind : wind) * 2 - 1;
  return [tree.x + x * half, y + tree.h * .035 * (1 - x * x) * (1 - up)];
}

/* ---------- The round ---------- */
let state = 'menu', round = null, clock = 0, last = 0;
const song = () => SONGS.find(s => s.id === saved.song) || SONGS[0];
function newRound(s, levelName) {
  const level = LEVELS[levelName], read = readSong(s), sec = 60 / (s.bpm * level.tempo);
  const midis = read.notes.map(n => n.midi); setKeys(Math.min(...midis), Math.max(...midis));
  const lane = m => whites.findIndex(k => k.midi === m);
  const notes = read.notes.map((n, i) => ({ ...n, t: n.at * sec, dur: n.len * sec, lane: lane(n.midi), kind: i % 3, tune: true }));
  if (level.pairs) for (const n of notes.slice()) { // on long notes a second flake falls on a chord note nearby
    if (n.len < 2) continue;
    const tones = read.chordTones(n.at);
    const other = [-2, -3, -4, 2, 3, 4].map(d => n.lane + d).find(l => whites[l] && tones.includes(whites[l].midi % 12));
    if (other !== undefined) notes.push({ ...n, lane: other, midi: whites[other].midi, tune: false });
  }
  notes.sort((a, b) => a.t - b.t);
  const beats = s.bar, count = [];
  for (let b = beats; b > 0; b--) count.push({ t: -b * sec, bell: .5 });
  const backing = read.back.map(b => ({ t: b.at * sec, midi: b.midi, len: b.len * sec, level: b.level }));
  if (s.bells) for (let b = 0; b < read.end; b++) backing.push({ t: b * sec, bell: b % 2 ? .22 : .12 });
  const events = [...count, ...backing].sort((a, b) => a.t - b.t);
  return { s, level, levelName, notes, events, next: 0, lines: read.lines, line: -1, end: read.end * sec, caught: 0, close: 0, streak: 0, longest: 0, lit: [], starts: -Math.max(beats * sec, level.fall) - .3 };
}
async function start() {
  $('note').textContent = 'Tuning the piano…';
  await Promise.race([audio(), new Promise(r => setTimeout(r, 6000))]);
  hush(); round = newRound(song(), saved.level); clock = round.starts; last = performance.now();
  puffs = []; state = 'play'; show(); words(); tally();
}
function show() {
  $('menu').hidden = state !== 'menu'; $('play').hidden = state !== 'play' && state !== 'paused'; $('end').hidden = state !== 'end' && state !== 'paused';
  $('top').style.visibility = $('words').style.visibility = state === 'paused' ? 'hidden' : '';
  document.body.classList.toggle('playing', state !== 'menu');
}
function tally() { $('count').textContent = `${round.caught} of ${round.notes.length} lamps lit` + (round.streak >= 5 ? `\n${round.streak} in a row` : ''); }
function words() {
  const on = round.notes.filter(n => n.tune && n.t <= clock + .05).at(-1), next = round.notes.find(n => n.tune && n.t > clock);
  const line = on && !(next && next.line > on.line && next.t - clock < .9) ? on.line : (next || on).line;
  if (line !== round.line) {
    round.line = line; const p = $('words'); p.textContent = ''; p.lang = round.s.lang || 'en';
    round.lines[line].forEach((w, i, all) => {
      const e = document.createElement('span'); e.textContent = w === '_' ? '' : w.replace(/-$/, ''); p.append(e);
      const joined = w.endsWith('-') || (w === '_' && all.slice(0, i).reverse().find(x => x !== '_')?.endsWith('-')) || (all[i + 1] === '_');
      if (!joined) p.append(' ');
    });
  }
  const upto = on && on.line === line ? on.word : -1;
  [...$('words').children].forEach((e, i) => e.classList.toggle('on', i <= upto));
}
function pause() { if (state !== 'play') return; state = 'paused'; hush(); $('verdict').textContent = 'Paused'; $('detail').textContent = `${round.s.title}, ${round.level.label.toLowerCase()}`; buttons([['Go on', resume], ['Choose a carol', menu]]); show(); }
function resume() { audio(); clock -= 1.2; last = performance.now(); state = 'play'; round.next = round.events.findIndex(e => e.t >= clock); if (round.next < 0) round.next = round.events.length; round.line = -1; show(); }
function finish() {
  state = 'end'; const { caught, notes, close, longest, s, levelName } = round, share = caught / notes.length, key = s.id + '/' + levelName, old = saved.best[key] || 0;
  const pct = Math.floor(share * 100), record = pct > old; if (record) { saved.best[key] = pct; save(); }
  $('verdict').textContent = share === 1 ? 'Every lamp is lit!' : share >= .9 ? 'What a tree!' : share >= .6 ? 'It glows!' : share >= .3 ? 'A cosy glimmer' : 'The snow won this time';
  $('detail').textContent = `${caught} of ${notes.length} flakes caught, ${close} right on time. Longest run: ${longest}.` + (record && old ? ' Your best yet.' : share < .9 ? ' Catch 90% to light the star.' : '');
  buttons([['Play again', start], ['Choose a carol', menu]]); show();
}
function buttons(list) { const box = $('endButtons'); box.textContent = ''; for (const [label, act] of list) { const b = document.createElement('button'); b.textContent = label; b.onclick = act; box.append(b); } }
function menu() {
  state = 'menu'; round = null; hush(); setKeys(60, 72); $('note').textContent = 'Catch the snowflakes on the keys and light the tree.';
  $('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<button data-level="${k}" aria-pressed="${k === saved.level}">${l.label}<small>${l.sub}</small></button>`).join('');
  $('songs').innerHTML = SONGS.map(s => { const b = saved.best[s.id + '/' + saved.level]; return `<button data-song="${s.id}"${s.lang ? ` lang="${s.lang}"` : ''}>${s.title}${b === undefined ? '' : `<small lang="en">Best: ${b}%</small>`}</button>`; }).join('');
  show();
}
$('levels').onclick = e => { const l = e.target.closest('button')?.dataset.level; if (l) { saved.level = l; save(); menu(); $('levels').querySelector(`[data-level=${l}]`).focus({ preventScroll: true }); } };
$('songs').onclick = e => { const s = e.target.closest('button')?.dataset.song; if (s) { saved.song = s; save(); start(); } };
$('pause').onclick = pause;

/* ---------- Playing ---------- */
function press(x, y) { // where on the stage a finger came down
  if (state === 'paused') return;
  const at = clamp((x - boardX) / laneW(), 0, whites.length - .001), lane = Math.floor(at);
  if (state !== 'play') {
    if (y < keyTop) return;
    const black = y < keyTop + (H - keyTop) * .56 && blacks.find(b => Math.abs(at - b.edge) < .3), key = black || whites[lane];
    audio().then(() => note(key.midi, .8, .9)); key.down = 1; return;
  }
  if (!round.level.any && y < keyTop - (H - keyTop) * .4) return;
  tap(lane, at - lane < .3 ? lane - 1 : at - lane > .7 ? lane + 1 : lane);
}
/* beside is the neighbour key when the finger landed near the edge: small phones get the benefit of the doubt */
function tap(lane, beside = lane) {
  audio(); const r = round, now = clock + (performance.now() - last) / 1000;
  const open = r.notes.filter(n => !n.done && Math.abs(n.t - now) <= r.level.slack);
  const hit = r.level.any ? open[0] : open.find(n => n.lane === lane) || open.find(n => n.lane === beside);
  if (!hit) {
    if (r.level.any) return;
    whites[lane].down = 1; note(whites[lane].midi, .22, .15); r.streak = 0; tally(); return;
  }
  hit.done = 'caught'; r.caught++; r.streak++; r.longest = Math.max(r.longest, r.streak);
  const spotOn = Math.abs(hit.t - now) <= CLOSE; if (spotOn) r.close++;
  whites[hit.lane].down = 1; whites[hit.lane].snow = 0;
  note(hit.midi, hit.tune ? .95 : .6, Math.max(.25, hit.dur * .95));
  r.lit.push(performance.now()); puff(laneX(hit.lane), spotOn); tally();
}
function puff(x, big) {
  if (calm.matches) { puffs.push({ x, y: keyTop - 6, vx: 0, vy: 0, life: 1, r: laneW() * .4, ring: true }); return; }
  puffs.push({ x, y: keyTop - 6, vx: 0, vy: 0, life: 1, r: laneW() * .5, ring: true, big });
  for (let i = 0; i < (big ? 14 : 7); i++) { const a = -Math.PI * Math.random(), v = 60 + Math.random() * 130; puffs.push({ x, y: keyTop - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, r: 1.5 + Math.random() * 2.5 }); }
}
view.addEventListener('pointerdown', e => { if (e.button > 0) return; const b = view.getBoundingClientRect(); press(e.clientX - b.left, e.clientY - b.top); });
for (const type of ['touchstart', 'contextmenu']) view.addEventListener(type, e => e.preventDefault(), { passive: false });
const KEYS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'];
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') { if (state === 'play') pause(); else if (state === 'paused') resume(); return; }
  const i = KEYS.indexOf(e.code);
  if (state === 'play') { if (e.code === 'Space') e.preventDefault(); if (i >= 0 && i < whites.length) tap(i); else if (round.level.any && e.code === 'Space') tap(0); }
  else if (state !== 'paused' && i >= 0 && i < whites.length) press(laneX(i), H - 4);
});
for (const type of ['pointerup', 'click']) addEventListener(type, () => ctx && audio());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const typing = matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- Drawing ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (now - (frame.was || now)) / 1000); frame.was = now;
  if (state === 'play') {
    clock += Math.max(0, now - last) / 1000; last = Math.max(last, now);
    const r = round;
    while (r.next < r.events.length && r.events[r.next].t < clock + .1) { // the accompaniment, a little ahead
      const e = r.events[r.next++], wait = e.t - clock; if (wait < -.15) continue;
      if (e.bell) sleighbell(e.bell, Math.max(0, wait)); else note(e.midi, e.level * .75, e.len, Math.max(0, wait));
    }
    for (const n of r.notes) if (!n.done && clock - n.t > r.level.slack) { n.done = 'missed'; r.streak = 0; whites[n.lane].snow = Math.min(3, whites[n.lane].snow + 1); tally(); }
    words(); if (clock > r.end + 1.4) finish();
  }
  if (W) draw(now, dt);
}
function draw(now, dt) {
  const c = g2; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  // far snow, small and slow so it is never mistaken for a flake to catch
  c.fillStyle = '#ffffff90'; for (const s of sky) { if (!calm.matches) { s.y += s.v * dt; if (s.y > 1) { s.y = 0; s.x = Math.random(); } } c.fillRect((s.x + Math.sin(s.y * 14) * .008) * W, s.y * keyTop, s.r * 1.5, s.r * 1.5); }
  // lamps
  const total = round ? round.notes.length : 60, lit = round ? round.lit.length : 0, r0 = clamp(tree.h * .0115, 2.6, 5);
  for (let i = 0; i < total; i++) {
    const [x, y] = lamp(i, total), on = round ? i < lit : (calm.matches || (Math.floor(now / 900) + i) % 3 > 0), born = round && on ? clamp((now - round.lit[i]) / 350, 0, 1) : 1;
    c.beginPath(); c.arc(x, y, on ? r0 * (2.4 - 1.1 * born) : r0 * .6, 0, 7);
    if (on) { c.fillStyle = LAMPS[i % 5] + '45'; c.arc(x, y, r0 * 2.3, 0, 7); c.fill(); c.beginPath(); c.arc(x, y, r0 * (2.2 - 1.1 * born), 0, 7); c.fillStyle = LAMPS[i % 5]; } else c.fillStyle = '#0a332f';
    c.fill();
  }
  const star = !round || lit / total >= .9, sx = tree.x, sy = tree.y - tree.h * .985, sr = tree.h * .055;
  if (star) { c.fillStyle = '#ffd45c40'; c.beginPath(); c.arc(sx, sy, sr * 2.1, 0, 7); c.fill(); }
  c.fillStyle = star ? '#ffd45c' : '#5f8b8c'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? sr * .45 : sr; c.lineTo(sx + Math.sin(a) * q, sy - Math.cos(a) * q); } c.fill();
  drawKeys(c, dt);
  if (state === 'play') drawFlakes(c);
  puffs = puffs.filter(p => (p.life -= dt * (p.ring ? 3 : 1.7)) > 0);
  for (const p of puffs) {
    c.globalAlpha = p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
    c.beginPath(); c.arc(p.x, p.y, p.ring ? p.r * (1.7 - p.life * .8) : p.r, p.ring ? Math.PI : 0, p.ring ? Math.PI * 2 : 7);
    if (p.ring) { c.lineWidth = p.big ? 5 : 2.5; c.strokeStyle = p.big ? '#ffd45c' : '#fff'; c.stroke(); } else { c.fillStyle = '#fff'; c.fill(); }
  }
  c.globalAlpha = 1;
}
function drawFlakes(c) {
  const r = round, size = clamp(laneW() * 1.05, 36, 74), land = keyTop - size * .3, top = Math.min(118, keyTop * .3); // they appear just below the words
  for (const n of r.notes) {
    const left = n.t - clock; if (left > r.level.fall) break; if (n.done === 'caught' || left < -.45) continue;
    const y = left >= 0 ? land - left / r.level.fall * (land - top) : land + Math.min(size * .5, -left * 90), s = size * (n.len >= 2 ? 1.18 : n.len <= .5 ? .86 : 1);
    c.globalAlpha = left < 0 ? clamp(1 + left / .45, 0, 1) : clamp((r.level.fall - left) / .3, 0, 1);
    c.save(); c.translate(laneX(n.lane), y); if (!calm.matches) c.rotate(left * .9 * (n.kind - 1 || 1)); c.drawImage(flakes[n.kind], -s / 2, -s / 2, s, s); c.restore();
  }
  c.globalAlpha = 1;
}
function drawKeys(c, dt) {
  const w = laneW(), h = H - keyTop, rail = Math.max(8, h * .06), foot = state === 'menu' ? 26 : 6;
  c.fillStyle = '#0b2935'; c.fillRect(0, keyTop, W, h);
  whites.forEach((k, i) => {
    const x = boardX + i * w, d = k.down * 5; k.down = Math.max(0, k.down - dt * 5); if (state === 'menu') k.snow = 0;
    c.fillStyle = k.down > .05 ? '#ffe7a6' : '#f7f3ea'; c.beginPath(); c.moveTo(x + 1, keyTop + rail); c.lineTo(x + w - 1, keyTop + rail); c.lineTo(x + w - 1, H - foot - 6 + d * .6); c.arcTo(x + w - 1, H - foot + d * .6, x + w - 8, H - foot + d * .6, 6); c.arcTo(x + 1, H - foot + d * .6, x + 1, H - foot - 8, 6); c.fill();
    c.fillStyle = '#c8bfae'; if (k.down < .05) c.fillRect(x + 6, H - foot - 5, w - 12, 5);
    if (typing.matches && KEYS[i]) { c.fillStyle = '#6d6353'; c.font = '700 15px Figtree,sans-serif'; c.textAlign = 'center'; c.fillText({ Semicolon: ';', Quote: "'" }[KEYS[i]] || KEYS[i][3], x + w / 2, H - foot - 16); }
  });
  for (const k of blacks) {
    const bw = w * .56, x = boardX + k.edge * w - bw / 2, bh = h * .54; k.down = Math.max(0, k.down - dt * 5);
    c.fillStyle = '#10181d'; c.fillRect(x, keyTop + rail, bw, bh); c.fillStyle = k.down > .05 ? '#7a5a2a' : '#33444d'; c.fillRect(x + bw * .14, keyTop + rail, bw * .72, bh * .87);
  }
  c.fillStyle = '#d5302f'; c.fillRect(0, keyTop, W, rail); c.fillStyle = '#8f1f25'; c.fillRect(0, keyTop + rail - 3, W, 3);
  // snow along the rail; flakes that got away pile up on it
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, keyTop + 3); c.lineTo(boardX, keyTop - 2);
  whites.forEach((k, i) => { const x = boardX + i * w; c.quadraticCurveTo(x + w / 2, keyTop - 6 - k.snow * 9, x + w, keyTop - 2); });
  c.lineTo(W, keyTop + 3); c.fill();
}

if (self !== top) $('back').hidden = true;
new ResizeObserver(layout).observe(view);
setKeys(60, 72); layout(); menu(); requestAnimationFrame(frame);
}
