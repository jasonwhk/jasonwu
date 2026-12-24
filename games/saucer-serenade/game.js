'use strict';
{
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HERD = ['cow', 'sheep', 'pig', 'hen', 'farmer'], NAMES = { cow: 'The cow', sheep: 'The sheep', pig: 'The pig', hen: 'The hen', farmer: 'The farmer' };
Sound.load({ vibes: [48, 55, 62, 69, 76], bass: [33, 40, 47] });
let saved = { best: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('saucer-serenade')) }; } catch {}

/* ---------- The theremin: one voice that never stops, only gets quiet ---------- */
const Wail = (() => {
  let osc, soft, amp, vib, depth;
  function wake() {
    const x = Sound.ctx; if (osc || !x) return;
    osc = x.createOscillator(); osc.setPeriodicWave(x.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .42, .2, .1, .07, .03, .02, .01])));
    soft = x.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2400; amp = x.createGain(); amp.gain.value = 0;
    vib = x.createOscillator(); vib.frequency.value = 5.6; depth = x.createGain(); depth.gain.value = 16; vib.connect(depth).connect(osc.detune);
    const echo = x.createDelay(1), back = x.createGain(), wet = x.createGain(); echo.delayTime.value = .27; back.gain.value = .32; wet.gain.value = .3;
    osc.connect(soft).connect(amp).connect(Sound.out); amp.connect(echo).connect(wet).connect(Sound.out); echo.connect(back).connect(echo);
    osc.start(); vib.start();
  }
  return {
    wake,
    set(midi, loud) { if (!osc) return; const t = Sound.now; osc.frequency.setTargetAtTime(440 * 2 ** ((midi - 69) / 12), t, .022); amp.gain.setTargetAtTime(loud * .3, t, loud ? .04 : .07); },
    quiet() { if (amp) amp.gain.setTargetAtTime(0, Sound.now, .07); },
  };
})();

/* ---------- Stage ---------- */
const view = $('view'), g = view.getContext('2d'), back = document.createElement('canvas');
let W = 1, H = 1, dpr = 1, S = 1, x0 = 0, x1 = 1, y0 = 0, y1 = 1, ground = 1;
function layout() {
  W = view.clientWidth || 1; H = view.clientHeight || 1; dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [view, back]) { c.width = W * dpr; c.height = H * dpr; }
  S = clamp(Math.min(W / 430, H / 700), .55, 1.25); ground = H * .86;
  const wide = Math.min(W - 2 * Math.max(34, W * .07), 1000); x0 = (W - wide) / 2; x1 = x0 + wide; y0 = Math.max(H * .25, H < 560 ? 86 : 150); y1 = H * (H < 560 ? .68 : .6);
  paint();
}
function planet(c, px, py, pr) { // with its ring
  c.save();c.translate(px, py); c.rotate(-.35);
  c.strokeStyle = '#d8ec5a'; c.lineWidth = pr * .16; c.beginPath(); c.ellipse(0, 0, pr * 1.75, pr * .42, 0, Math.PI, TAU); c.stroke(); c.fillStyle = '#ff5f4a'; c.beginPath(); c.arc(0, 0, pr, 0, TAU); c.fill(); c.save(); c.clip(); c.fillStyle = '#ff8a6b'; c.fillRect(-pr, -pr * .5, pr * 2, pr * .28); c.fillRect(-pr, pr * .1, pr * 2, pr * .16); c.fillStyle = '#b9343344'; c.beginPath(); c.arc(pr * .5, pr * .35, pr * 1.1, 0, TAU); c.arc(-pr * .25, -pr * .2, pr * 1.1, 0, TAU, true); c.fill(); c.restore(); c.beginPath(); c.ellipse(0, 0, pr * 1.75, pr * .42, 0, 0, Math.PI); c.stroke(); c.restore();
}
function paint() {
  const c = back.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = c.createLinearGradient(0, 0, 0, ground); [['0', '#07424d'], ['.45', '#0e7070'], ['.8', '#63b06a'], ['1', '#d8ec5a']].forEach(([a, b]) => sky.addColorStop(+a, b)); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fdf6d3'; for (let i = 0; i < W * H / 9000; i++) { const r = .7 + rnd() * 1.3; c.globalAlpha = .4 + rnd() * .5; c.beginPath(); c.arc(rnd() * W, rnd() * ground * .6, r, 0, TAU); c.fill(); }
  c.globalAlpha = 1; for (let i = 0; i < 5; i++) { const x = rnd() * W, y = rnd() * H * .4, r = 7 + rnd() * 5; c.beginPath(); for (let k = 0; k < 8; k++) { const q = k % 2 ? r * .16 : r; c.lineTo(x + Math.cos(k * TAU / 8) * q, y + Math.sin(k * TAU / 8) * q); } c.fill(); }
  if (W > 1000 && H > 560) planet(c, W * .86, H * .15, clamp(W * .075, 26, 60));
  const hill = (y, a, b, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y - a, W * .62, y + b, W, y - a * .5); c.lineTo(W, H); c.lineTo(0, H); c.fill(); };
  hill(ground - H * .06, H * .06, H * .03, '#2f8a5d'); hill(ground - H * .025, -H * .03, -H * .03, '#1f6e50');
  const k = clamp(Math.min(W / 430, H / 760), .5, 1.2), bx = W > 760 ? W * .12 : W * .06, by = ground + 2; // the barn
  c.save(); c.translate(bx, by); c.scale(k, k); c.fillStyle = '#8a2b25'; c.fillRect(0, -56, 26, 60); c.fillStyle = '#d8452f'; c.beginPath(); c.moveTo(22, 4); c.lineTo(22, -56); c.lineTo(34, -82); c.lineTo(62, -98); c.lineTo(90, -82); c.lineTo(102, -56); c.lineTo(102, 4); c.fill(); c.fillStyle = '#5b2d1f'; c.beginPath(); c.moveTo(-4, -54); c.lineTo(8, -82); c.lineTo(36, -100); c.lineTo(62, -100); c.lineTo(32, -82); c.lineTo(20, -54); c.fill(); c.strokeStyle = '#5b2d1f'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, -54); c.lineTo(33, -83); c.lineTo(62, -100); c.lineTo(91, -83); c.lineTo(104, -54); c.stroke(); c.strokeStyle = '#fdf6d3'; c.lineWidth = 3.4; c.strokeRect(43, -40, 38, 44); c.beginPath(); c.moveTo(43, -40); c.lineTo(81, 4); c.moveTo(81, -40); c.lineTo(43, 4); c.stroke(); c.fillStyle = '#ffe58a'; c.beginPath(); c.roundRect(53, -76, 18, 18, 9); c.fill(); c.restore();
  c.save(); c.translate(W * (W > 760 ? .87 : .9), by); c.scale(k, k); // the wind pump
  c.strokeStyle = '#123f38'; c.lineWidth = 3; c.beginPath(); c.moveTo(-15, 4); c.lineTo(0, -108); c.lineTo(15, 4); for (let i = 0; i < 4; i++) { const a = 13 - i * 3, b = 10 - i * 3, y = -8 - i * 24; c.moveTo(-a, y); c.lineTo(b, y - 24); c.moveTo(a, y); c.lineTo(-b, y - 24); } c.stroke(); c.fillStyle = '#123f38'; for (let i = 0; i < 10; i++) { c.save(); c.translate(0, -110); c.rotate(i * TAU / 10); c.beginPath(); c.moveTo(-1, -4); c.lineTo(-5, -25); c.lineTo(5, -25); c.lineTo(1, -4); c.fill(); c.restore(); } c.restore();
  hill(ground, H * .015, -H * .02, '#124f41'); c.fillStyle = '#0d3d35'; c.beginPath(); c.moveTo(0, H * .95); c.quadraticCurveTo(W * .5, H * .92, W, H * .96); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.strokeStyle = '#fdf6d3'; c.lineWidth = 4 * k; c.lineCap = 'round'; for (let x = 10; x < W; x += 58 * k) { if (x > W * .3 && x < W * .72) continue; const y = ground + H * .02; c.beginPath(); c.moveTo(x, y + 16 * k); c.lineTo(x, y - 14 * k); c.moveTo(x, y - 7 * k); c.lineTo(x + 50 * k, y - 6 * k); c.moveTo(x, y + 4 * k); c.lineTo(x + 50 * k, y + 5 * k); c.stroke(); }
}

/* ---------- The tune as a line ---------- */
const COLS = 240, near = () => Math.max(1.3, 21 / (y1 - y0) * (high - low)); // how far off still counts as in tune: at least 21 pixels
let state = 'menu', song = null, part = 0, line = null, low = 60, high = 76, held = null, sauc = { x: 200, y: 200 }, lift = 0, crew = [], tape = [], scores = [], beam = 0, swoop = null, tour = null, dust = [], free = false;
const yOf = m => y1 - (m - low) / (high - low) * (y1 - y0), mOf = y => low + (y1 - y) / (y1 - y0) * (high - low);
function pitchAt(p, beat) { // flat on the note, a slide into the next one
  const i = Math.max(0, p.notes.findLastIndex(n => n.at <= beat)), n = p.notes[i], m = p.notes[i + 1]; if (!m) return n.midi;
  const slide = Math.min(.42, n.len * .5), k = clamp((beat - (n.at + n.len - slide)) / slide, 0, 1); return n.midi + (m.midi - n.midi) * k * k * (3 - 2 * k);
}
function setPhrase() {
  const p = song.phrases[part]; line = { p, y: Float32Array.from({ length: COLS + 1 }, (_, i) => pitchAt(p, i / COLS * p.len)), done: 0, off: [], chord: 0 };
  sauc.goal = null; held = null; lift = 0; tally(); hint(part ? `${NAMES[HERD[part]]} is listening.` : 'Take the saucer and follow the line.');
}
const xOf = i => x0 + (x1 - x0) * i / COLS;
const hint = t => { $('hint').textContent = t; };
function tally() { $('count').textContent = free ? 'Free play' : `Phrase ${part + 1} of ${song.phrases.length}`; }
function show() { $('menu').hidden = state !== 'menu'; $('play').hidden = state !== 'play' && state !== 'free' && state !== 'tour'; $('end').hidden = state !== 'end'; view.style.cursor = state === 'play' || state === 'free' ? 'none' : 'default'; }
function strum(ch, at = 0) { ch.tones.forEach((m, i) => i ? Sound.play('vibes', m, { at: at + i * .03, level: .34, len: 3 }) : Sound.play('bass', m < 41 ? m : m - 12 < 28 ? m : m - 12, { at, level: .6, len: 1.4 })); }
async function begin(id) {
  Sound.wake(); Wail.wake(); free = id === 'free'; crew = []; tape = []; scores = []; part = 0; swoop = null; lift = 0; sauc.x = W * .5; sauc.y = H * .42; idleY = 0;
  if (free) { low = 55; high = 79; line = null; state = 'free'; song = null; hint('Hold and move. Wobble your hand to make it cry.'); tally(); show(); return; }
  song = SONGS.find(s => s.id === id); const all = song.phrases.flatMap(p => p.notes.map(n => n.midi)); low = Math.min(...all) - 1; high = Math.max(...all) + 1;
  state = 'play'; setPhrase(); show();
}
/* A fingertip hides what is under it, so on touch screens the saucer flies above the finger. */
const place = e => ({ x: e.clientX, y: e.clientY - (e.pointerType === 'touch' ? 78 : 0) });
function down(e) {
  if (state !== 'play' && state !== 'free') return; Sound.wake(); Wail.wake(); view.setPointerCapture(e.pointerId);
  const p = place(e); held = { id: e.pointerId, ...p }; if (state === 'free') { sauc.x = p.x; sauc.y = p.y; } else { grabAt(p); }
}
function grabAt(p) { // far from where the line stopped: fly back there first
  const x = xOf(line.done); held.play = Math.abs(p.x - x) < 46 || (line.done === 0 && p.x < x + 60); if (held.play) { sauc.x = p.x; sauc.y = p.y; } else hint(line.done ? 'Go on from the bright bead.' : 'Start at the bright bead on the left.');
}
function move(e) {
  if (!held || e.pointerId !== held.id) { if (!held && e.pointerType === 'mouse' && (state === 'play' || state === 'free')) { const p = place(e); sauc.x = p.x; sauc.y = clamp(p.y, y0 - 60, y1 + 60); } return; }
  const p = place(e); held.x = p.x; held.y = p.y; if (state === 'play' && !held.play) { grabAt(p); }
}
function up(e) { if (held && e.pointerId === held.id) { held = null; Wail.quiet(); if (state === 'play' && line && line.done > 0 && !swoop) hint('Hold and go on from the bright bead.'); } }
view.addEventListener('pointerdown', down); view.addEventListener('pointermove', move); for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, up);

/* Keys: right arrow flies on, up and down bend the pitch. */
const keys = {};
addEventListener('keydown', e => { if (!/^Arrow/.test(e.key) || (state !== 'play' && state !== 'free')) return; e.preventDefault(); keys[e.key] = true; if (state === 'play' && !keys.on) { keys.on = true; if (line.done === 0) sauc.y = yOf(line.y[0]); } });
addEventListener('keyup', e => { keys[e.key] = false; if (!['ArrowRight', 'ArrowUp', 'ArrowDown'].some(k => keys[k]) && keys.on) { keys.on = false; Wail.quiet(); } });

let now = 0, idleY = 0, wobble = 0;
function step(dt) {
  const byKey = ['ArrowRight', 'ArrowUp', 'ArrowDown'].some(k => keys[k]);
  if (state === 'free') {
    if (byKey) { sauc.y = clamp(sauc.y + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * H * .35 * dt, y0, y1); Wail.set(mOf(sauc.y), 1); }
    if (held) { const k = 1 - Math.exp(-dt * 30); sauc.x += (held.x - sauc.x) * k; sauc.y += (clamp(held.y, y0 - 20, y1 + 20) - sauc.y) * k; Wail.set(mOf(sauc.y), 1); if (Math.random() < dt * 30) dust.push({ x: sauc.x, y: sauc.y, a: 1 }); }
    return;
  }
  if (swoop) { swoop.t += dt; lift = swoop.from + (1 - swoop.from) * Math.min(1, swoop.t / .7); if (!swoop.in && !swoop.ok) lift = Math.max(0, swoop.from * (1 - swoop.t * 2)); if (swoop.t > (swoop.ok ? 1.3 : 1.1)) { if (swoop.ok) crew.push(HERD[part]); swoop = null; lift = 0; if (++part < song.phrases.length) setPhrase(); else finish(); } return; }
  if (keys.on && byKey) { sauc.x = Math.max(sauc.x < x0 || line.done === 0 ? x0 : 0, xOf(line.done)) + (keys.ArrowRight ? (x1 - x0) / (line.p.len * 60 / song.bpm) * dt : 0); sauc.y = clamp(sauc.y + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * H * .3 * dt, y0 - 20, y1 + 20); trace(sauc.x, sauc.y, dt); return; }
  if (!held) { return; }
  const k = 1 - Math.exp(-dt * 34); sauc.x += (held.x - sauc.x) * k; sauc.y += (clamp(held.y, y0 - 40, y1 + 40) - sauc.y) * k;
  if (held.play) trace(sauc.x, sauc.y, dt);
}
function trace(x, y, dt) {
  const at = clamp(Math.round((x - x0) / (x1 - x0) * COLS), 0, COLS), i = Math.max(at, line.done), want = line.y[at], mine = mOf(y), miss = mine - want;
  const pull = Math.abs(miss) < near() + .3 ? .72 : 0, heard = mine - miss * pull; // close to the line, the pitch leans towards it
  Wail.set(heard, 1); tape.push({ part, dt: Math.min(dt, .05), x: (x - x0) / (x1 - x0), midi: heard });
  for (let c = line.done; c < i; c++) line.off.push(Math.min(4, Math.abs(miss)));
  line.done = i; const good = line.off.filter(o => o < near()).length / COLS; lift = good * .82;
  if (i && $('hint').textContent && line.off.length > 12) hint('');
  while (line.chord < line.p.chords.length && line.p.chords[line.chord].at / line.p.len * COLS <= i) strum(line.p.chords[line.chord++]);
  if (Math.abs(miss) < near() && Math.random() < dt * 40) dust.push({ x, y, a: 1 });
  if (i >= COLS - 1) { const last = held; setTimeout(() => { if (held === last || !held) Wail.quiet(); }, 350); held = null; keys.on = false; const share = line.off.filter(o => o < near()).length / Math.max(1, line.off.length); scores.push(share); const ok = share >= .55; swoop = { t: 0, from: lift, ok }; hint(ok ? (share > .92 ? `${NAMES[HERD[part]]} floats aboard. Beautiful!` : `${NAMES[HERD[part]]} is aboard!`) : `${NAMES[HERD[part]]} stays on the grass.`); }
}
function finish() {
  state = 'end'; Wail.quiet(); const share = scores.reduce((a, b) => a + b, 0) / scores.length, pct = Math.floor(share * 100), old = saved.best[song.id] || 0;
  if (pct > old) { saved.best[song.id] = pct; try { localStorage.setItem('saucer-serenade', JSON.stringify(saved)); } catch {} }
  $('verdict').textContent = share > .92 ? 'Out of this world!' : share > .75 ? 'The farm is charmed!' : share > .5 ? 'A wobbly serenade' : 'The dogs are howling';
  $('detail').textContent = `${crew.length} of ${song.phrases.length} came aboard, ${pct}% in tune.` + (pct > old && old ? ' Your best yet.' : '');
  const box = $('endButtons'); box.textContent = ''; const id = song.id; for (const [t, f] of [['Hear it back', listenBack], ['Play again', () => begin(id)], ['Other songs', menu]]) { const b = document.createElement('button'); b.textContent = t; b.onclick = f; box.append(b); } show();
}
function listenBack() { Sound.wake(); state = 'tour'; tour = { i: 0, left: 0, part: -1, wait: 0 }; $('count').textContent = song.title; hint('Your serenade'); show(); }
function playTape(dt) {
  if (tour.wait > 0) { tour.wait -= dt; Wail.quiet(); return; } tour.left += dt;
  while (tour.i < tape.length && tour.left > 0) {
    const s = tape[tour.i]; if (s.part !== tour.part) { const first = tour.part < 0; tour.part = s.part; const p = song.phrases[s.part]; line = { p, y: Float32Array.from({ length: COLS + 1 }, (_, i) => pitchAt(p, i / COLS * p.len)), done: 0, off: [], chord: 0 }; if (!first) { tour.wait = .35; return; } }
    tour.left -= s.dt; tour.i++; sauc.x = x0 + s.x * (x1 - x0); sauc.y = yOf(s.midi); line.done = clamp(Math.round(s.x * COLS), 0, COLS); Wail.set(s.midi, 1);
    while (line.chord < line.p.chords.length && line.p.chords[line.chord].at / line.p.len * COLS <= line.done) strum(line.p.chords[line.chord++]);
  }
  if (tour.i >= tape.length) { Wail.quiet(); tour = null; state = 'end'; show(); }
}
function menu() {
  state = 'menu'; Wail.quiet(); Sound.hush(); song = null; line = null; crew = []; held = null; free = false;
  $('songs').innerHTML = SONGS.map(s => `<button data-s="${s.id}">${s.title}<small>${saved.best[s.id] === undefined ? `${s.phrases.length} phrases` : `Best: ${saved.best[s.id]}% in tune`}</small></button>`).join('') + '<button data-s="free">Free play<small>Just you and the sky</small></button>'; show();
}
$('songs').onclick = e => { const b = e.target.closest('button'); if (b) begin(b.dataset.s); };
$('leave').onclick = menu;
document.addEventListener('visibilitychange', () => { if (document.hidden) { held = null; Wail.quiet(); if (state === 'tour') { state = 'end'; show(); } } });

/* ---------- Drawing ---------- */
const beast = (name, x, y, s, k, wide, spin = 0) => { g.save(); g.translate(x, y); g.rotate(spin); g.scale(s, s); Art.animals[name](g, k, wide); g.restore(); };
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const zs = S * .95, meadow = ground + H * .035; let { x, y } = sauc;
  const small = H < 560 ? .72 : 1, herd = state === 'menu' || free ? [] : HERD.slice(0, song.phrases.length), waiting = herd.filter((_, i) => i > part || (i < part && !crew.includes(HERD[i])) || (state !== 'play' && !crew.includes(HERD[i])));
  if (state === 'menu') { const f = calm ? 1 : now; x = W * .5 + Math.sin(f * .6) * W * .1; y = H * .34 + Math.sin(f * 1.3) * 10; }
  if (state === 'menu' && !(W > 1000 && H > 560)) planet(g, W * .15, H * (H < 560 ? .5 : .33), H < 560 ? 17 : 22);
  if (state === 'end') { x = W * .5 + (calm ? 0 : Math.sin(now * .8) * W * .12); y = H * .42 + (calm ? 0 : Math.sin(now * 1.7) * 14); }
  // the beam
  const target = state === 'menu' || (state === 'play' && (held || swoop || keys.on)) || state === 'tour' || (free && held) ? 1 : 0; beam += (target - beam) * .14;
  if (beam > .02) { const b = g.createLinearGradient(0, y, 0, meadow); b.addColorStop(0, '#fff9b8d0'); b.addColorStop(1, '#fff9b838'); g.globalAlpha = beam; g.fillStyle = b; const w = 62 * S; g.beginPath(); g.moveTo(x - 20 * S, y + 6); g.lineTo(x + 20 * S, y + 6); g.lineTo(x + w, meadow); g.quadraticCurveTo(x, meadow + 16 * S, x - w, meadow); g.fill(); g.globalAlpha = 1; }
  waiting.forEach((a, i) => { const n = waiting.length, px = W * .5 + (i - (n - 1) / 2) * Math.min(W * .17, 120 * S); beast(a, px, meadow + H * .04, S * .78 * small, 0, false); });
  if (state === 'menu') beast('cow', x - 8 * S, $('songs').offsetTop - 14, S * (H < 560 ? .8 : 1.1), calm ? 1 : now, true, calm ? .15 : Math.sin(now * 1.1) * .22);
  if (line && state !== 'end') drawLine();
  if (free) for (let m = 55; m <= 79; m++) if ([0, 2, 4, 5, 7, 9, 11].includes(m % 12)) { g.strokeStyle = m % 12 === 0 ? '#fdf6d399' : '#fdf6d340'; g.lineWidth = m % 12 === 0 ? 2.5 : 1.5; g.beginPath(); g.moveTo(x0, yOf(m)); g.lineTo(x1, yOf(m)); g.stroke(); if (m % 12 === 5 || m % 12 === 11) continue; g.fillStyle = '#fdf6d3'; g.font = '700 14px Figtree, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('CDEFGAB'[[0, 2, 4, 5, 7, 9, 11].indexOf(m % 12)], x0 - 8, yOf(m)); }
  if (state === 'play' && part < song.phrases.length) { const from = meadow, to = y + 26 * S, yy = from + (to - from) * lift, shrink = lift > .82 ? 1 - (lift - .82) / .18 * .85 : 1; if (!(swoop && swoop.ok && lift >= 1)) beast(HERD[part], (held || swoop || keys.on || lift ? x : W * .5) - 6 * S * shrink, yy, S * small * shrink, lift > .02 ? now : 0, lift > .02, lift > .02 && !calm ? Math.sin(now * 1.7) * .22 : 0); }
  for (const d of dust) { g.globalAlpha = d.a; g.fillStyle = '#fff9b8'; g.beginPath(); g.arc(d.x, d.y, 4 * d.a + 1, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.save(); g.translate(x, y); g.rotate(calm ? 0 : clamp(wobble, -.3, .3)); const z = zs * (state === 'menu' || state === 'end' ? 1.75 : .8); g.scale(z, z); Art.saucer(g, now, held ? 3 : 0, crew); g.restore();
}
function drawLine() {
  const path = (a, b) => { g.beginPath(); for (let i = a; i <= b; i += 2) g.lineTo(xOf(i), yOf(line.y[i])); g.lineTo(xOf(b), yOf(line.y[b])); };
  g.lineCap = g.lineJoin = 'round'; path(0, COLS); g.strokeStyle = '#06303a70'; g.lineWidth = Math.max(16, (y1 - y0) / (high - low) * 2.4); g.stroke(); g.strokeStyle = '#fdf6d3'; g.lineWidth = 3.5; g.setLineDash([2, 9]); g.stroke(); g.setLineDash([]);
  if (line.done > 1) { path(0, line.done); g.strokeStyle = '#d8ec5a'; g.lineWidth = 6; g.stroke(); }
  for (const n of line.p.notes) { const i = n.at / line.p.len * COLS, x = xOf(i), y = yOf(n.midi), past = i < line.done; g.fillStyle = past ? '#d8ec5a' : '#fdf6d3'; g.beginPath(); g.arc(x, y, past ? 8 : 7, 0, TAU); g.fill(); }
  if (state === 'play' && !swoop) { const x = xOf(line.done), y = yOf(line.y[line.done]), r = 13 + (calm ? 0 : Math.sin(now * 5) * 3); g.strokeStyle = '#ff5f4a'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
}
let last = 0, px = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; now += dt;
  if (state === 'play' || state === 'free') step(dt); else if (state === 'tour') playTape(dt);
  if (dt) wobble += ((sauc.x - px) / dt * .0006 - wobble) * .15; px = sauc.x;
  for (const d of dust) { d.y += 26 * dt; d.a -= dt * 1.5; } dust = dust.filter(d => d.a > 0); draw();
}
if (self !== top) $('back').hidden = true;
const ro = new ResizeObserver(layout); ro.observe(view); layout(); menu(); requestAnimationFrame(frame);
}
