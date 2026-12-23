'use strict';
{
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- The loop ---------- */
// A hit is [pad, tick], with 96 ticks to a beat and 4 beats to a bar.
const TICKS = 96, MAX_LAYERS = 8, MAX_HITS = 800, STORE = 'finger-drums';
const COLOURS = ['#fdeccb', '#f3b233', '#7cc7e8', '#7fd1ae', '#ff9fb0', '#ff9b54', '#c9b3ff', '#d6e85c'];
const ORDER = [6, 7, 8, 3, 4, 5, 0, 1, 2]; // kick, snare and hat sit at the bottom, near the thumbs
const CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyX', 'KeyC'];

// Beats to start from: one 'x' per quarter beat, one object per layer, keyed by pad.
const STARTERS = {
  rock: { name: 'Rock', bpm: 104, layers: [{ 0: 'x.......x.x.....x.......x.x...x.', 1: '....x.......x.......x.......x...' }, { 2: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x...', 3: '..............................x.' }] },
  hiphop: { name: 'Hip-hop', bpm: 88, swing: 55, layers: [{ 0: 'x......x..x.....x..x...x..x.....', 1: '....x.......x.......x.......x..x' }, { 2: 'x.x.x.xxx.x.x.x.x.x.x.xxx.x.x.x.' }] },
  house: { name: 'House', bpm: 122, layers: [{ 0: 'x...x...x...x...x...x...x...x...' }, { 3: '..x...x...x...x...x...x...x...x.', 4: '....x.......x.......x.......x...' }, { 5: '...x..x....x..x....x..x....x.x..' }] },
  bossa: { name: 'Bossa nova', bpm: 132, layers: [{ 0: 'x..xx..xx..xx..xx..xx..xx..xx..x' }, { 5: 'x..x..x...x..x..x..x..x...x..x..' }, { 2: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.' }] },
  funk: { name: 'Funk', bpm: 100, swing: 20, layers: [{ 0: 'x.x.......x..x..x.x.......x.....', 1: '....x..x.x..x..x....x..x.x..x...' }, { 2: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.' }, { 6: '............................x.x.', 7: '..........................xx....' }] },
};
const starter = id => {
  const { bpm, swing = 0, layers } = STARTERS[id];
  return { bpm, swing, bars: 2, layers: layers.map((l, c) => ({ c, on: true, hits: Object.entries(l).flatMap(([p, s]) => [...s].flatMap((x, i) => x === 'x' ? [[+p, i * 24]] : [])) })) };
};

let loop = { kit: 0, ...starter('hiphop') };
let snap = 24, click = false, erasing = false;
let undo = [], redo = [];
const beats = () => loop.bars * 4;
const total = () => beats() * TICKS;
const shot = () => JSON.stringify([loop.bars, loop.layers]);
const keep = () => { undo.push(shot()); if (undo.length > 100) undo.shift(); redo = []; };
function travel(from, to) {
  if (!from.length) return;
  to.push(shot()); [loop.bars, loop.layers] = JSON.parse(from.pop());
  pass = null; render();
}

// Link: d<speed>-<swing>-<kit>-<bars>-<layers>. A layer is its colour, 1 or 0 for on, then four characters per hit.
const encode = () => `d${loop.bpm}-${loop.swing}-${loop.kit}-${loop.bars}-` + loop.layers.map(l => l.c + (l.on ? '1' : '0') + l.hits.map(([p, t]) => p + t.toString(36).padStart(3, '0')).join('')).join('_');
function decode(text) {
  const m = /^#?d(\d{2,3})-(\d{1,3})-(\d)-([124])-((?:[0-7][01](?:[0-8][0-9a-z]{3})*)(?:_[0-7][01](?:[0-8][0-9a-z]{3})*){0,7})?$/.exec(text || '');
  if (!m || !KITS[m[3]]) return null;
  const bars = +m[4], max = bars * 4 * TICKS;
  const layers = (m[5] ? m[5].split('_') : []).map(s => ({
    c: +s[0], on: s[1] === '1',
    hits: (s.slice(2).match(/.{4}/g) || []).map(h => [+h[0], parseInt(h.slice(1), 36)]).filter(h => h[1] < max),
  })).filter(l => l.hits.length);
  if (layers.reduce((n, l) => n + l.hits.length, 0) > MAX_HITS) return null;
  return { bpm: Math.min(180, Math.max(50, +m[1])), swing: Math.min(100, +m[2]), kit: +m[3], bars, layers };
}

/* ---------- Sound ---------- */
let ctx, desk;
function mixer(ac) { // a touch of room and a compressor to glue the drums together
  const into = ac.createGain(), room = ac.createConvolver(), wet = ac.createGain(), squash = ac.createDynamicsCompressor(), out = ac.createGain();
  const n = Math.round(ac.sampleRate * .45), ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * .16)); }
  room.buffer = ir; wet.gain.value = .13;
  squash.threshold.value = -12; squash.ratio.value = 4; squash.attack.value = .004; squash.release.value = .12;
  into.connect(squash); into.connect(room).connect(wet).connect(squash); out.gain.value = .6; // the compressor makes things louder, so leave headroom
  squash.connect(out).connect(ac.destination);
  return { ac, into, open: null };
}
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    desk = mixer(ctx);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function strike(to, pad, when) {
  const { ac } = to, kit = KITS[loop.kit], s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = kit.pads[pad].buffer();
  g.gain.value = .8 * (.94 + Math.random() * .12);
  s.connect(g).connect(to.into); s.start(when);
  s.onended = () => g.disconnect();
  if (kit.choke && (pad === 2 || pad === 3)) { // closing the hat stops the open one
    if (to.open) { to.open.gain.setTargetAtTime(0, when, .012); }
    to.open = pad === 3 ? g : null;
  }
}
function tick(when, strong) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = strong ? 1900 : 1300;
  g.gain.setValueAtTime(.22, when); g.gain.exponentialRampToValueAtTime(.0001, when + .05);
  o.connect(g).connect(ctx.destination); o.start(when); o.stop(when + .06);
}

/* ---------- Time ---------- */
// Beats count up from 0 where the loop first starts; the count-in is beats -4 to -1.
let playing = false, recording = false, anchor = { t: 0, b: 0 }, upTo = 0, timer = 0;
let current = -1, pass = null; // the layer being recorded, and the trip round the loop it was last saved on
const LEAD = .12, flashes = [], born = new Map();
const beatAt = t => anchor.b + (t - anchor.t) * loop.bpm / 60;
const timeAt = b => anchor.t + (b - anchor.b) * 60 / loop.bpm;
const delay = () => Math.min(.4, ctx.outputLatency || ctx.baseLatency || 0); // from the clock to the ear

// Swing moves the second quarter beat of each pair later, up to a full triplet feel.
const middle = () => .25 + loop.swing / 100 * (1 / 3 - .25);
function bend(b, from, to) {
  const start = Math.floor(b * 2) / 2, x = b - start;
  return start + (x < from ? x * to / from : to + (x - from) * (.5 - to) / (.5 - from));
}
const swung = b => bend(b, .25, middle());
const straight = b => bend(b, middle(), .25);

function hitsNow() { // hits you can hear, each drum once per moment
  const seen = new Map();
  for (const l of loop.layers) if (l.on) for (const [p, t] of l.hits) seen.set(p + ':' + t, [p, t]);
  return [...seen];
}
function schedule() {
  if (!playing || ctx.state !== 'running') return;
  const end = beatAt(ctx.currentTime + LEAD);
  if (end <= upTo) return;
  for (let b = Math.ceil(upTo); b < end; b++) if (click || b < 0) tick(Math.max(ctx.currentTime, timeAt(b)), mod(b, 4) === 0);
  const list = hitsNow(), n = beats();
  for (let k = Math.max(0, Math.floor(upTo / n)); k * n < end; k++) for (const [key, [p, t]] of list) {
    const b = k * n + swung(t / TICKS);
    if (b < upTo || b >= end) continue;
    const when = timeAt(b), tapped = born.get(key);
    if (tapped !== undefined && Math.abs(when - tapped) < 15 / loop.bpm + .06) continue; // just heard it from the finger
    strike(desk, p, Math.max(ctx.currentTime, when)); flashes.push([when, p]);
  }
  upTo = end;
}
function start(countIn) {
  audio();
  for (const p of KITS[loop.kit].pads) p.buffer();
  playing = true; born.clear(); flashes.length = 0;
  upTo = countIn ? -4 : 0; anchor = { t: ctx.currentTime + .1, b: upTo };
  clearInterval(timer); timer = setInterval(schedule, 25); schedule();
  requestAnimationFrame(follow);
}
function stop() {
  if (!playing) return;
  playing = recording = false; clearInterval(timer); flashes.length = 0;
  if (desk.open) desk.open.gain.setTargetAtTime(0, ctx.currentTime, .03);
  render();
}
function setSpeed(v) {
  if (playing) anchor = { t: timeAt(upTo), b: upTo };
  loop.bpm = v;
}

/* ---------- Playing and recording ---------- */
function tap(pad, stamp) {
  if (erasing) return wipe(l => { l.hits = l.hits.filter(h => h[0] !== pad); }, KITS[loop.kit].pads[pad].name);
  audio(); strike(desk, pad, ctx.currentTime); flash(pad, true);
  if (!recording || ctx.state !== 'running') return;
  const age = Math.min(.1, Math.max(0, (performance.now() - stamp) / 1000));
  const at = ctx.currentTime - age - delay(), b = beatAt(at);
  if (b < -.3) return; // still counting in
  const n = total(), raw = straight(Math.max(0, b)) * TICKS;
  const t = mod(Math.round(raw / snap) * snap, n), round = Math.floor(Math.max(0, b) / beats());
  if (loop.layers.reduce((s, l) => s + l.hits.length, 0) >= MAX_HITS) return say('This loop is full. Erase something to add more.');
  const layer = loop.layers[current];
  if (layer?.hits.some(h => h[0] === pad && h[1] === t)) return;
  if (pass !== round || !layer) { keep(); pass = round; } // undo takes back one trip round the loop
  if (!layer) {
    const c = COLOURS.findIndex((_, i) => !loop.layers.some(l => l.c === i));
    current = loop.layers.push({ c, on: true, hits: [] }) - 1;
  }
  loop.layers[current].hits.push([pad, t]); born.set(pad + ':' + t, at);
  render();
}
function wipe(fn, what) {
  const before = shot();
  loop.layers.forEach(fn); loop.layers = loop.layers.filter(l => l.hits.length);
  if (shot() === before) return say(`There is no ${what.toLowerCase()} in the loop.`);
  undo.push(before); redo = []; recording = false;
  render(); say(`${what} erased. Undo brings it back.`);
}
function record() {
  if (recording) {
    recording = false;
    if (beatAt(ctx.currentTime) < 0) stop();
    else say(loop.layers[current] ? 'Layer kept. Press Record to add the next one.' : 'Nothing was recorded.');
    return render();
  }
  if (loop.layers.length >= MAX_LAYERS) return say(`${MAX_LAYERS} layers is the most. Erase one to record another.`);
  setErase(false); recording = true; current = loop.layers.length; pass = null;
  if (!playing) start(true);
  say('Tap the drums. What you play comes round again, so keep adding.');
  render();
}

/* ---------- Drawing ---------- */
const NS = 'http://www.w3.org/2000/svg', pads = [];
const spot = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map(x => x.toFixed(2)); };
const say = t => { $('say').textContent = t; };
for (const [i, p] of ORDER.entries()) {
  const b = document.createElement('button');
  b.className = 'pad'; b.type = 'button';
  b.innerHTML = '<svg viewBox="-3 -3 106 106" aria-hidden="true"><circle class="rim" cx="50" cy="50" r="47"/><g class="marks"></g><g class="art"></g><g class="hits"></g><path class="hand" d="M50 -1v8"/></svg><span></span>';
  b.addEventListener('pointerdown', e => { if (e.button) return; tap(p, e.timeStamp); });
  b.addEventListener('click', e => { if (!e.detail) tap(p, e.timeStamp); }); // from Enter or a screen reader
  $('pads').append(b);
  pads[p] = { b, art: b.querySelector('.art'), marks: b.querySelector('.marks'), hits: b.querySelector('.hits'), hand: b.querySelector('.hand'), label: b.querySelector('span'), code: CODES[i] };
}
function flash(p) {
  pads[p].art.animate(calm ? [{ opacity: .55 }, { opacity: 1 }] : [{ transform: 'scale(.88)' }, { transform: 'scale(1.05)', offset: .5 }, { transform: 'none' }], { duration: 190, easing: 'ease-out' });
}
let drawnKit = -1, shownCount = 0;
function render() {
  const kit = KITS[loop.kit], n = total();
  if (drawnKit !== loop.kit) {
    kit.pads.forEach((k, p) => { const [kind, ...a] = k.art; pads[p].art.innerHTML = ART[kind](...a); pads[p].label.textContent = k.name; });
    drawnKit = loop.kit;
  }
  const marks = Array.from({ length: beats() }, (_, i) => { const [x, y] = spot(i * 360 / beats(), 47); return `<circle class="beat" cx="${x}" cy="${y}" r="${i % 4 ? 1 : 1.9}"/>`; }).join('');
  pads.forEach((pad, p) => {
    pad.marks.innerHTML = marks;
    pad.hits.innerHTML = loop.layers.map(l => l.hits.filter(h => h[0] === p).map(h => {
      const [x, y] = spot(h[1] * 360 / n, 47);
      return `<circle${l.on ? '' : ' class="off"'} cx="${x}" cy="${y}" r="${loop.bars > 2 ? 2.4 : 3.1}" fill="${COLOURS[l.c]}"/>`;
    }).join('')).join('');
  });
  document.body.classList.toggle('playing', playing);
  document.body.classList.toggle('erasing', erasing);

  const strip = $('layers'), many = strip.childElementCount;
  strip.innerHTML = loop.layers.map((l, i) => {
    const names = [...new Set(l.hits.map(h => h[0]))].map(p => kit.pads[p].name).join(', ');
    return `<button class="layer" data-i="${i}" aria-pressed="${l.on}" aria-label="Layer ${i + 1}: ${names}" style="--c:${COLOURS[l.c]}"><b>${i + 1}</b>${names}</button>`;
  }).join('') || '<span>No layers yet. Press Record and tap a beat.</span>';
  if (loop.layers.length > many) strip.scrollLeft = strip.scrollWidth;

  $('rec').setAttribute('aria-pressed', recording);
  if (!recording) shownCount = 0;
  $('rec').lastChild.textContent = recording ? shownCount || 'Done' : 'Record';
  $('play').lastElementChild.textContent = playing ? 'Stop' : 'Play';
  $('play').querySelector('path').setAttribute('d', playing ? 'M5 5h14v14H5z' : 'M7 4l13 8-13 8z');
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  $('erase').setAttribute('aria-pressed', erasing); $('erase').disabled = !loop.layers.length && !erasing;
  for (const id of ['kit', 'bars', 'bpm', 'swing']) $(id).value = loop[id];
  $('snap').value = snap; $('click').checked = click;
  $('bpmOut').textContent = `${loop.bpm} a minute`; $('swingOut').textContent = loop.swing ? `${loop.swing}%` : 'none';
  try { localStorage.setItem(STORE, JSON.stringify({ code: encode(), snap, click })); } catch {}
}
function follow() {
  if (!playing) return;
  const t = ctx.currentTime - delay(), b = beatAt(t);
  const turn = `rotate(${b < 0 ? 0 : mod(b, beats()) / beats() * 360} 50 50)`;
  for (const p of pads) p.hand.setAttribute('transform', turn);
  flashes.sort((x, y) => x[0] - y[0]);
  while (flashes.length && flashes[0][0] <= t) flash(flashes.shift()[1]);
  const count = b < 0 ? Math.min(4, Math.max(1, Math.floor(b) + 5)) : 0;
  if (recording && count !== shownCount) { shownCount = count; $('rec').lastChild.textContent = count || 'Done'; }
  requestAnimationFrame(follow);
}
function setErase(on) {
  erasing = on;
  if (on) say('Tap a drum to take it out of the loop, or a layer to delete it.');
}

/* ---------- Controls ---------- */
$('rec').onclick = record;
$('play').onclick = () => { if (playing) stop(); else if (loop.layers.length) { start(false); render(); } else say('There is nothing to play yet. Press Record and tap a beat.'); };
$('undo').onclick = () => travel(undo, redo);
$('redo').onclick = () => travel(redo, undo);
$('erase').onclick = () => { setErase(!erasing); if (!erasing) say(''); render(); };
$('new').onclick = () => {
  stop(); if (loop.layers.length) keep();
  loop.layers = []; setErase(false); render(); say('Empty loop. Press Record: you get four clicks, then tap your beat.');
};
$('layers').onclick = e => {
  const i = e.target.closest('.layer')?.dataset.i; if (i === undefined) return;
  if (erasing) return wipe((l, k) => { if (k === +i) l.hits = []; }, `Layer ${+i + 1}`);
  loop.layers[i].on = !loop.layers[i].on; render(); $('layers').children[i].focus({ preventScroll: true });
};
$('kit').innerHTML = KITS.map((k, i) => `<option value="${i}">${k.name}</option>`).join('');
$('kit').onchange = e => { loop.kit = +e.target.value; for (const p of KITS[loop.kit].pads) p.buffer(); render(); };
$('starter').innerHTML = '<option value="">Choose one…</option>' + Object.entries(STARTERS).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
$('starter').onchange = e => {
  const id = e.target.value; e.target.value = ''; if (!id) return;
  const s = starter(id); keep(); recording = false; setSpeed(s.bpm); Object.assign(loop, s); setErase(false);
  render(); say(`${STARTERS[id].name} beat is on. Undo brings your loop back.`);
};
$('bars').onchange = e => {
  const old = total(), bars = +e.target.value; keep(); loop.bars = bars;
  const n = total(); // a longer loop repeats what is there, a shorter one cuts it off
  for (const l of loop.layers) l.hits = n > old
    ? Array.from({ length: n / old }, (_, k) => l.hits.map(([p, t]) => [p, t + k * old])).flat()
    : l.hits.filter(h => h[1] < n);
  loop.layers = loop.layers.filter(l => l.hits.length);
  if (recording && current >= loop.layers.length) current = loop.layers.length;
  render(); if (n < old) say('Loop shortened. Undo brings the rest back.');
};
$('snap').onchange = e => { snap = +e.target.value; render(); };
$('bpm').oninput = e => { setSpeed(+e.target.value); render(); };
$('swing').oninput = e => { loop.swing = +e.target.value; render(); };
$('click').onchange = e => { click = e.target.checked; render(); };
$('link').onclick = async () => {
  const url = location.href.split('#')[0] + '#' + encode();
  try { await navigator.clipboard.writeText(url); say('Link copied. Whoever opens it gets this loop.'); } catch { say(url); }
};
$('wav').onclick = async () => {
  const list = hitsNow(); if (!list.length) return say('There is nothing to save yet.');
  $('wav').disabled = true; say('Making the sound file…');
  try {
    const times = Math.max(1, 8 / loop.bars), sec = 60 / loop.bpm, rate = 44100; // eight bars
    const off = new OfflineAudioContext(2, Math.ceil((times * beats() * sec + 1.5) * rate), rate), to = mixer(off), all = [];
    for (let k = 0; k < times; k++) for (const [, [p, t]] of list) all.push([(k * beats() + swung(t / TICKS)) * sec, p]);
    all.sort((a, b) => a[0] - b[0]).forEach(([t, p]) => strike(to, p, t));
    const url = URL.createObjectURL(wav(await off.startRendering())), a = document.createElement('a');
    a.href = url; a.download = 'finger-drums.wav'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000); say('Saved eight bars as finger-drums.wav.');
  } catch { say('The sound file could not be made on this device.'); }
  $('wav').disabled = false;
};
function wav(buf) { // 16-bit stereo
  const n = buf.length, v = new DataView(new ArrayBuffer(44 + n * 4)), L = buf.getChannelData(0), R = buf.getChannelData(1);
  const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 4, true);
  v.setUint16(32, 4, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 4, true);
  const s = x => Math.max(-1, Math.min(1, x)) * 32767;
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, s(L[i]), true); v.setInt16(46 + i * 4, s(R[i]), true); }
  return new Blob([v], { type: 'audio/wav' });
}
if (self !== top) $('link').hidden = $('wav').hidden = $('back').hidden = true; // these need the page's own address

addEventListener('keydown', e => {
  if (/^(SELECT|INPUT)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  if (e.metaKey || e.ctrlKey) { if (e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? travel(redo, undo) : travel(undo, redo); } return; }
  if (e.repeat || e.altKey) return;
  const p = pads.findIndex(x => x.code === e.code);
  if (p >= 0) tap(p, e.timeStamp);
  else if (e.code === 'KeyR') record();
  else if (e.key === ' ' && !e.target.closest('button,input')) { e.preventDefault(); $('play').click(); }
});
for (const ev of ['pointerup', 'touchend', 'click']) addEventListener(ev, () => ctx && ctx.state !== 'running' && audio());
document.addEventListener('visibilitychange', () => document.hidden && stop());
$('pads').addEventListener('contextmenu', e => e.preventDefault());

const open = code => { const s = decode(code); if (s) loop = s; return s; };
addEventListener('hashchange', () => { if (decode(location.hash)) { stop(); keep(); open(location.hash); render(); } });
let saved = null; try { saved = JSON.parse(localStorage.getItem(STORE)); } catch {}
if (saved) { click = !!saved.click; if ([1, 24, 32, 48].includes(saved.snap)) snap = saved.snap; }
if (!open(location.hash) && saved) open(saved.code);
render(); say('Play the beat and tap along, or press Record to add your own layer.');
// Work out the drum sounds one at a time once the page is up, so the first tap is quick.
KITS[loop.kit].pads.forEach((p, i) => setTimeout(() => p.buffer(), 60 + i * 30));
}
