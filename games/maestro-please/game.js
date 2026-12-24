'use strict';
{
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
Sound.load({ strings: [36, 43, 50, 57, 64, 71, 78, 85], pizz: [36, 43, 50, 57, 64, 71, 78], flute: [67, 74, 81, 88], clarinet: [50, 57, 64, 71], trumpet: [58, 65, 72, 79], horn: [43, 50, 57, 64], timpani: [38, 45], drum: [36, 38, 49, 81] });
let saved = { best: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('maestro-please')) }; } catch {}
const SECTIONS = ['strings', 'winds', 'brass', 'drums'], NAME = { strings: 'Strings', winds: 'Winds', brass: 'Brass', drums: 'Drums' }, TIE = { strings: '#c5183f', winds: '#2f8f83', brass: '#e29f22', drums: '#5a4fcf' };
const SEATS = { strings: ['violin', 'cello', 'violin'], winds: ['flute', 'clarinet', 'flute'], brass: ['trumpet', 'horn', 'trumpet'], drums: ['timpani', 'cymbals'] };

/* ---------- Stage ---------- */
const view = $('view'), g = view.getContext('2d'), back = document.createElement('canvas');
let W = 1, H = 1, dpr = 1, floor = 1, low = 1, seats = [];
function layout() {
  W = view.clientWidth || 1; H = view.clientHeight || 1; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [view, back]) { c.width = W * dpr; c.height = H * dpr; }
  const flat = H < 560; floor = H * (flat ? .36 : .3); low = H * (flat ? .8 : W > 760 ? .72 : .64); seats = [];
  const wide = Math.min(W * .94, 1100), left = (W - wide) / 2, col = wide / 4, size = clamp(Math.min(col / 92, (low - floor) / 215), .4, 1.45);
  SECTIONS.forEach((s, i) => { const arc = Math.abs(i - 1.5) > 1 ? 1 : 0, x = left + col * (i + .5), drop = arc * (low - floor) * .1;
    const spots = s === 'drums' ? [[.12, .16, .86], [-.06, .68, 1]] : [[-.2, .12, .8], [.22, .2, .84], [-.02, .76, 1]]; const order = s === 'drums' ? ['cymbals', 'timpani'] : [SEATS[s][0], SEATS[s][1], SEATS[s][2]];
    spots.forEach(([dx, dy, z], k) => seats.push({ s, tool: order[k], x: x + dx * col, y: floor + (low - floor) * (.22 + dy * .78) - drop, z: size * z })); });
  seats.sort((a, b) => a.y - b.y); const c = back.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); Art.theatre(c, W, H, floor, low);
}
const sectionAt = x => SECTIONS[clamp(Math.floor((x - (W - Math.min(W * .94, 1100)) / 2) / (Math.min(W * .94, 1100) / 4)), 0, 3)];

/* ---------- The music ---------- */
let state = 'menu', piece = null, follow = null, baton = null, nextNote = 0, volume = .6, size = .16, marks = null, cues = [], shut = {}, playing = {}, gone = {}, hand = { x: 200, y: 300, a: 0 }, trail = [], rings = [], petals = [], cheer = .5, now = 0, tip = '', tipUntil = 0, lastBeat = -9;
const at = (list, b) => { let v = list[0]; for (const e of list) if (e[0] <= b) v = e; return v[1]; };
const pace = b => { const t = piece.tempo; let i = 0; while (i < t.length - 1 && t[i + 1][0] <= b) i++; const [x, y] = t[i], n = t[i + 1]; return n ? y + (n[1] - y) * clamp((b - x) / (n[0] - x), 0, 1) : y; };
const hint = t => { if ($('hint').textContent !== t) $('hint').textContent = t; };
const flash = (t, s = 1.5) => { tip = t; tipUntil = now + s; };
const VOICE = {
  strings: m => ['strings', .5], pizz: m => ['pizz', .75], winds: m => [m >= 72 ? 'flute' : 'clarinet', .42], brass: m => [m >= 60 ? 'trumpet' : 'horn', .42], timpani: () => ['timpani', .8], snare: m => ['drum', m === 36 ? .8 : .4], cymbal: () => ['drum', .34], triangle: () => ['drum', .3],
};
function sound(n, when, rate) {
  const [name, k] = VOICE[n.voice](n.midi), pan = { strings: -.45, winds: -.15, brass: .2, drums: .45 }[n.who], long = n.voice === 'strings' || n.voice === 'winds' || n.voice === 'brass';
  Sound.play(name, n.midi, { at: when, level: k * n.level * (.3 + volume * 1.05), len: long ? Math.max(.1, n.len / rate * .95) : 3, pan }); playing[n.who] = Math.max(playing[n.who] || 0, now + Math.min(1.6, n.len / rate) + .15);
}
function begin(id) {
  Sound.wake(); piece = PIECES.find(p => p.id === id); follow = new Follower(piece.count); baton = new Baton(); nextNote = 0; volume = .5; marks = { beats: 0, tempo: 0, dyn: 0, dynOf: 0, hits: 0 }; shut = {}; playing = {}; rings = []; petals = []; cheer = .5; tip = '';
  cues = piece.cues.map(([b, s]) => ({ b, s, done: false })); for (const s of SECTIONS) { gone[s] = 0; if (piece.notes.find(n => n.who === s).at >= (cues.find(c => c.s === s)?.b ?? 99) - .4) shut[s] = 'wait'; }
  state = 'play'; lead = now; show();
}
let lead = 0;
function beat(b) { // the hand has bounced
  if (state !== 'play') return; const was = follow.started, ok = follow.beat(b.t); if (!ok) return; lastBeat = now;
  size = size * .35 + b.size * .65; rings.push({ x: b.x, y: b.y, t: 0, r: 20 + clamp(size, .03, .5) * 190 });
  if (!was) return; const n = follow.n;
  const c = cues.find(c => !c.done && Math.abs(follow.n - c.b) <= 1.1 && (b.who || sectionAt(b.x)) === c.s);
  if (c) { c.done = true; marks.hits++; delete shut[c.s]; flash(`${NAME[c.s]}, wonderful!`); cheer = Math.min(1, cheer + .15); for (let i = 0; i < 14 && !calm; i++) { const s = seats.filter(q => q.s === c.s)[i % 2]; petals.push({ x: s.x, y: s.y - 90 * s.z, vx: (Math.random() - .5) * 160, vy: -120 - Math.random() * 120, a: 1, c: TIE[c.s] }); } }
  if (n < 1 || n > piece.end) return;
  const want = pace(n), mine = 60 / follow.gap, off = mine / want; marks.beats++; const inTime = off > .85 && off < 1.18; if (inTime) marks.tempo++; else if (n > 2) flash(off < 1 ? 'A little faster!' : 'Not so fast!', 1.2);
  const mood = at(piece.loud, n); let fits = true; if (mood !== 'free') { marks.dynOf++; fits = mood === 'soft' ? size < .15 : size > .17; if (fits) marks.dyn++; else if (inTime && marks.beats % 2) flash(mood === 'soft' ? 'Smaller beats, softly!' : 'Bigger beats, louder!', 1.2); }
  cheer = clamp(cheer + (inTime ? .025 : -.04) + (fits ? .02 : -.03), 0, 1);
}
function step(dt) {
  follow.step(now, dt); const loud = clamp((size - .05) / .24, .08, 1); volume += (loud - volume) * (1 - Math.exp(-dt * 5));
  const pos = follow.pos, rate = follow.rate;
  if (follow.started) {
    while (rate > .1 && nextNote < piece.notes.length && piece.notes[nextNote].at <= pos + rate * .07) { const n = piece.notes[nextNote++]; if (!shut[n.who]) sound(n, Sound.now + Math.max(0, (n.at - pos) / rate), rate); }
    for (const c of cues) if (!c.done && pos > c.b + 1.25) { c.done = c.missed = true; shut[c.s] = 'sad'; gone[c.s] = c.b + 8; flash(`The ${c.s} missed their entry.`); cheer = Math.max(0, cheer - .12); }
    for (const s of SECTIONS) if (shut[s] === 'sad' && pos > gone[s]) delete shut[s]; // they find their own way back after a while
    if (pos >= piece.end) return finish();
  }
  const soon = cues.find(c => !c.done && pos > c.b - 4), mood = at(piece.loud, pos);
  if (!follow.started) hint(follow.beats.length ? `${follow.beats.length} of ${piece.count}` : `Swing down and up ${piece.count === 3 ? 'three' : 'four'} times to begin.`);
  else if (follow.waiting) hint('They are waiting for your beat.');
  else if (soon) hint(soon.b - pos > .6 ? `${NAME[soon.s]} next. Beat towards them in ${Math.ceil(soon.b - pos)}` : `${NAME[soon.s]}, now!`);
  else if (now < tipUntil) hint(tip); else { const t = pace(pos + 4) / pace(pos); hint(t > 1.045 ? 'Faster and faster' : mood === 'soft' ? 'Softly, small beats' : mood === 'loud' ? 'Loud, big beats!' : 'Beautiful, go on'); }
}
function show() { $('menu').hidden = state !== 'menu'; $('play').hidden = state !== 'play'; $('end').hidden = state !== 'end'; view.style.cursor = state === 'play' ? 'none' : 'default'; }
const rose = on => `<svg viewBox="0 0 58 70" aria-hidden="true"><path d="M29 34 24 66M29 34 30 66M29 34 36 65" stroke="${on ? '#2f8f83' : '#d8c6a2'}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 40h30l-9 14H22Z" fill="${on ? '#fff' : '#eadbb9'}" stroke="${on ? '#f6c453' : '#d8c6a2'}" stroke-width="2"/>${[[17, 27], [41, 27], [29, 18], [29, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${on ? '#c5183f' : '#e2d2ae'}"/><path d="M${x - 5} ${y}a5 5 0 1 1 6 5a3 3 0 1 1 1-5" stroke="${on ? '#ff8fa6' : '#d0bd96'}" stroke-width="2.4" fill="none"/>`).join('')}</svg>`;
function finish() {
  state = 'end'; const m = marks, tempo = m.tempo / Math.max(1, m.beats), dyn = m.dyn / Math.max(1, m.dynOf), entries = m.hits / cues.length, all = tempo * .4 + dyn * .3 + entries * .3, gifts = all > .85 ? 3 : all > .65 ? 2 : all > .4 ? 1 : 0;
  const pct = Math.round(all * 100); if (pct > (saved.best[piece.id] || 0)) { saved.best[piece.id] = pct; try { localStorage.setItem('maestro-please', JSON.stringify(saved)); } catch {} }
  $('verdict').textContent = ['A brave attempt', 'Bravo!', 'Bravissimo!', 'Encore! Encore!'][gifts]; $('gifts').innerHTML = [1, 2, 3].map(i => rose(i <= gifts)).join(''); $('gifts').setAttribute('aria-label', `${gifts} of 3 bouquets`);
  $('detail').innerHTML = [['Tempo', `${Math.round(tempo * 100)}%`], ['Loud and soft', `${Math.round(dyn * 100)}%`], ['Entries', `${m.hits} of ${cues.length}`]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('');
  const box = $('endButtons'); box.textContent = ''; const id = piece.id; for (const [t, f] of [['Once more', () => begin(id)], ['Other pieces', menu]]) { const b = document.createElement('button'); b.textContent = t; b.onclick = f; box.append(b); }
  cheer = gifts / 3; setTimeout(() => state === 'end' && show(), 1100); $('play').hidden = true; view.style.cursor = 'default';
}
function menu() { state = 'menu'; Sound.hush(); piece = null; playing = {}; shut = {}; petals = []; $('pieces').innerHTML = PIECES.map(p => `<button data-p="${p.id}">${p.title}<small>${p.by}${saved.best[p.id] ? `, best ${saved.best[p.id]}%` : ''}</small></button>`).join(''); show(); }
$('pieces').onclick = e => { const b = e.target.closest('button'); if (b) begin(b.dataset.p); }; $('leave').onclick = menu;

/* ---------- The hand ---------- */
let touch = null;
const clock = e => now + clamp((e.timeStamp - frameAt) / 1000, -.1, .1);
function moved(e) {
  const list = e.getCoalescedEvents?.() || []; for (const q of list.length ? list : [e]) { const b = baton.move(q.clientX, q.clientY, clock(q), Math.min(H, 800)); if (b) beat(b); }
  hand.x = e.clientX; hand.y = e.clientY; trail.push({ x: hand.x, y: hand.y, t: now }); if (trail.length > 40) trail.shift();
}
view.addEventListener('pointerdown', e => { if (state !== 'play') return; view.setPointerCapture(e.pointerId); touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now, far: 0 }; if (e.pointerType !== 'mouse') { baton.lift(); trail = []; } moved(e); });
view.addEventListener('pointermove', e => { if (state !== 'play' || (touch && e.pointerId !== touch.id) || (!touch && e.pointerType !== 'mouse')) return; if (touch) touch.far = Math.max(touch.far, Math.hypot(e.clientX - touch.x, e.clientY - touch.y)); moved(e); });
for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, e => { if (!touch || e.pointerId !== touch.id) return; if (state === 'play' && ev === 'pointerup' && touch.far < 10 && now - touch.t < .3) beat({ x: e.clientX, y: e.clientY, t: touch.t, size: .15 }); else if (state === 'play' && ev === 'pointerup' && baton.dir === 1 && baton.high && (baton.low.y - baton.high.y) / Math.min(H, 800) > .04 && baton.low.t - baton.last > .17) { baton.last = baton.low.t; beat({ ...baton.low, size: (baton.low.y - baton.high.y) / Math.min(H, 800) }); } if (e.pointerType !== 'mouse') baton?.lift(); touch = null; });
let force = .1; // for the keyboard: up and down arrows make the beats bigger or smaller
addEventListener('keydown', e => {
  if (state !== 'play' || e.repeat) return; if (e.key === 'Escape') return menu(); if (e.key === 'ArrowUp') { force = Math.min(.3, force + .1); flash('Bigger beats'); return; } if (e.key === 'ArrowDown') { force = Math.max(.1, force - .1); flash('Smaller beats'); return; }
  const i = '1234'.indexOf(e.key); if (e.key !== ' ' && i < 0) return; e.preventDefault(); const x = i < 0 ? W / 2 : W * (.14 + i * .24); hand.x = x; hand.y = low; beat({ x, y: low, t: now, size: force, who: i < 0 ? 'none' : SECTIONS[i] });
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') menu(); });

/* ---------- Drawing ---------- */
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); const pos = state === 'play' && follow.started ? follow.pos : calm ? 0 : now * 1.3, soon = state === 'play' && cues.find(c => !c.done && pos > c.b - 4);
  if (soon) { const list = seats.filter(s => s.s === soon.s), x = list.reduce((a, s) => a + s.x, 0) / list.length, w = Math.min(W * .94, 1100) / 8; g.fillStyle = '#fff3b850'; g.beginPath(); g.moveTo(x - 10, 0); g.lineTo(x + 10, 0); g.lineTo(x + w, low); g.quadraticCurveTo(x, low + 24, x - w, low); g.fill(); }
  for (const s of seats) { const on = state === 'menu' ? true : (playing[s.s] || 0) > now, ask = soon && soon.s === s.s; g.save(); g.translate(s.x, s.y - (on && !calm ? Math.abs(Math.sin(pos * Math.PI)) * 5 * s.z * (.4 + volume) : 0)); g.scale(s.z, s.z); Art.penguin(g, s.tool, ask ? 'ask' : shut[s.s] === 'sad' ? 'sad' : 'wait', state === 'play' && !follow.started ? now : pos, on && !ask, TIE[s.s]); g.restore(); }
  for (const p of petals) { g.globalAlpha = clamp(p.a, 0, 1); g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y, 6, 4, p.a * 7, 0, TAU); g.fill(); } g.globalAlpha = 1;
  Art.drapes(g, W, H);
  const n = Math.max(5, Math.round(W / 92)), z = clamp(H / 760, .6, 1.15); for (let row = 0; row < 2; row++) for (let i = 0; i <= n; i++) { const x = (i + (row ? 0 : .5)) * W / n, joy = state === 'menu' ? .4 : cheer; Art.chick(g, x, H - (row ? 2 : 34) * z, z * (row ? 1.15 : .95), calm ? 0 : Math.max(0, Math.sin((state === 'end' ? now * 9 : pos * Math.PI * 2) + i * 1.7 + row)) * 13 * joy, row ? '#2b0612' : '#4a0a1c'); }
  if (state === 'play') {
    for (const r of rings) { g.globalAlpha = 1 - r.t; g.strokeStyle = '#ffe9a8'; g.lineWidth = 5 * (1 - r.t) + 1; g.beginPath(); g.ellipse(r.x, r.y, r.r * (.4 + r.t), r.r * (.4 + r.t) * .45, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    for (let i = 1; i < trail.length; i++) { const a = 1 - (now - trail[i].t) / .4; if (a <= 0) continue; g.strokeStyle = `rgba(255,233,168,${a * .75})`; g.lineWidth = 9 * a; g.lineCap = 'round'; g.beginPath(); g.moveTo(trail[i - 1].x, trail[i - 1].y); g.lineTo(trail[i].x, trail[i].y); g.stroke(); }
    let { x, y } = hand; const show = !trail.length || now - trail.at(-1).t > 3; if (!follow.beats.length && show) { const t = (now - lead) * 1.6 % 1; x = W / 2; y = low - Math.abs(Math.sin(t * Math.PI)) * H * .16; } // shows the movement until the first beat
    // the tip of the baton is where the hand points; a finger would hide the flipper anyway
    const s = clamp(H / 760, .7, 1.1); Art.hand(g, x + 22 * s, y + 84 * s, -.25, s);
  }
}
let last = 0, frameAt = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; frameAt = ms; now += dt; if (state === 'play') step(dt);
  if (state === 'end' && cheer > .3 && !calm && petals.length < 70 && Math.random() < cheer * .6) petals.push({ x: Math.random() * W, y: H * .9, vx: (Math.random() - .5) * 120, vy: -420 - Math.random() * 260, a: 2.2, c: ['#c5183f', '#ff8fa6', '#fff0d2'][Math.floor(Math.random() * 3)] });
  for (const p of petals) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.a -= dt; } petals = petals.filter(p => p.a > 0); for (const r of rings) r.t += dt * 2.4; rings = rings.filter(r => r.t < 1); draw();
}
if (self !== top) $('back').hidden = true;
const ro = new ResizeObserver(layout); ro.observe(view); layout(); menu(); requestAnimationFrame(frame);
}
