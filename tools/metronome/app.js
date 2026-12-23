'use strict';
{
const $ = id => document.getElementById(id);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MIN = 20, MAX = 300, STORE = 'metronome', OLD_STORE = 'metronome_widget_v1';

/* ---------- Choices ---------- */
// Each time has [name, the note that gets the beat, how loud each beat starts out: 2 loud, 1 normal, 0 silent].
const TIMES = {
  '2/4': ['2/4', 'quarter', [2, 1]], '3/4': ['3/4', 'quarter', [2, 1, 1]], '4/4': ['4/4', 'quarter', [2, 1, 1, 1]],
  '5/4': ['5/4', 'quarter', [2, 1, 1, 1, 1]], '6/4': ['6/4', 'quarter', [2, 1, 1, 1, 1, 1]], '7/4': ['7/4', 'quarter', [2, 1, 1, 1, 1, 1, 1]],
  '2/2': ['2/2', 'half', [2, 1]],
  '3/8': ['3/8', 'eighth', [2, 1, 1]], '6/8': ['6/8, two big beats', 'dotted', [2, 1]], '6/8s': ['6/8, six small beats', 'eighth', [2, 1, 1, 2, 1, 1]],
  '9/8': ['9/8', 'dotted', [2, 1, 1]], '12/8': ['12/8', 'dotted', [2, 1, 1, 1]],
  '5/8': ['5/8 as 3 + 2', 'eighth', [2, 1, 1, 2, 1]], '7/8': ['7/8 as 2 + 2 + 3', 'eighth', [2, 1, 2, 1, 2, 1, 1]],
  'one': ['No bars, every beat the same', 'quarter', [1]],
};
// Where the small notes fall, as parts of a beat.
const SPLITS = { 1: ['No', []], 2: ['In 2', [1 / 2]], 3: ['In 3', [1 / 3, 2 / 3]], 4: ['In 4', [1 / 4, 1 / 2, 3 / 4]], swing: ['Swing', [2 / 3]], 6: ['In 6', [1, 2, 3, 4, 5].map(n => n / 6)] };
const SPLITS_FOR = { quarter: ['1', '2', '3', '4', 'swing'], half: ['1', '2', '3', '4'], dotted: ['1', '3', '6'], eighth: ['1', '2'] };
const NOTE = { quarter: 'quarter note', half: 'half note', dotted: 'dotted quarter note', eighth: 'eighth note' };
const TEMPOS = [[40, 'Grave, very slow'], [60, 'Largo, broad and slow'], [76, 'Adagio, slow and easy'], [108, 'Andante, walking'], [120, 'Moderato, medium'], [156, 'Allegro, fast'], [176, 'Vivace, lively'], [200, 'Presto, very fast'], [999, 'Prestissimo, as fast as you can']];
const bars = n => n === 1 ? '1 bar' : `${n} bars`;
const LISTS = {
  step: [1, 2, 3, 5, 10].map(n => [n, n]), every: [1, 2, 4, 8, 16].map(n => [n, bars(n)]),
  loudBars: [1, 2, 3, 4, 8].map(n => [n, bars(n)]), quietBars: [1, 2, 3, 4, 8].map(n => [n, bars(n)]),
  limit: [[0, 'Never'], ...[2, 5, 10, 15, 20, 30, 45, 60].map(n => [n, `After ${n} minutes`])],
  sound: SOUNDS.names, time: Object.entries(TIMES).map(([id, t]) => [id, t[0]]),
};

/* ---------- What is set, and keeping it ---------- */
const s = { bpm: 100, time: '4/4', split: '1', levels: [2, 1, 1, 1], accent: true, sound: 'wood', volume: 80, climb: false, step: 2, every: 4, target: 120, hush: false, loudBars: 2, quietBars: 2, limit: 0, pieces: [] };
const level = i => s.accent ? s.levels[i] : Math.min(s.levels[i], 1); // with the loud first beat off, no beat is louder than the rest
const tempo = (x, or) => Number.isFinite(+x) && +x > 0 ? clamp(Math.round(+x), MIN, MAX) : or;
function cleanRhythm(o, or) { // checks saved beats, for the settings and for each piece
  const time = Object.hasOwn(TIMES, o.time) ? o.time : or.time, [, unit, usual] = TIMES[time];
  return {
    bpm: tempo(o.bpm, or.bpm), time, split: SPLITS_FOR[unit].includes(String(o.split)) ? String(o.split) : '1',
    levels: Array.isArray(o.levels) && o.levels.length === usual.length && o.levels.every(l => [0, 1, 2].includes(l)) ? [...o.levels] : [...usual],
  };
}
function load() {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_STORE)), o = JSON.parse(localStorage.getItem(STORE)) || (old && { // settings from the first version of this page
      bpm: old.bpm, time: old.beatsPerBar + '/4', sound: { digital: 'beep', wood: 'block', soft: 'soft' }[old.soundType], accent: old.strongBeatEnabled,
    });
    if (!o) return;
    Object.assign(s, cleanRhythm(o, s));
    if (SOUNDS.has(o.sound)) s.sound = o.sound;
    if (Number.isFinite(o.volume)) s.volume = clamp(o.volume, 0, 100);
    s.accent = o.accent !== false;
    for (const k of ['climb', 'hush']) s[k] = o[k] === true;
    for (const k of ['step', 'every', 'loudBars', 'quietBars', 'limit']) if (LISTS[k].some(l => l[0] === o[k])) s[k] = o[k];
    s.target = tempo(o.target, s.target);
    if (Array.isArray(o.pieces)) s.pieces = o.pieces.filter(p => p && typeof p.name === 'string').map(p => ({ name: p.name.slice(0, 60), ...cleanRhythm(p, s) }));
  } catch {}
}
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch {} };

/* ---------- Sound ---------- */
let ctx, out;
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.connect(ctx.destination); setVolume();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
const setVolume = () => { if (out) out.gain.value = (s.volume / 100) ** 2; };
function click(voice, at) {
  const src = ctx.createBufferSource(); src.buffer = SOUNDS.get(ctx, s.sound, voice);
  src.connect(out); src.start(at); return { at, src };
}
const VOICE = [null, 1, 0]; // from a beat's level to its sound

/* ---------- Time ---------- */
// The plan holds the beats around now, each with its start, its length and the clicks already handed to the sound card.
// Clicks are placed on the audio clock ahead of time, so a busy page can't make them late.
let playing = false, plan = [], timer = 0, began = 0, climbFrom = { bpm: 0, bar: 0 }, ending = false;
const length = () => 60 / s.bpm;
function fill(beat, from) { // hands over the clicks of one beat that are still to come
  const loud = beat.hushed ? 0 : level(beat.i);
  if (!loud) return;
  if (beat.t >= from) beat.clicks.push(click(VOICE[loud], beat.t));
  for (const part of SPLITS[s.split][1]) { const at = beat.t + part * beat.d; if (at > from) beat.clicks.push(click(2, at)); }
}
function add(t, n, bar, i) {
  if (i >= s.levels.length) { bar++; i = 0; }
  if (i === 0 && s.limit && t - began >= s.limit * 60) { ending = true; plan.push({ t, d: 9, n, bar, i, end: true, clicks: s.volume ? [click(0, t)] : [] }); return; }
  let bpm = plan.length ? plan.at(-1).bpm : s.bpm;
  if (s.climb && i === 0) {
    const up = Math.sign(s.target - climbFrom.bpm), went = Math.floor((bar - climbFrom.bar) / s.every) * s.step;
    bpm = climbFrom.bpm + up * Math.min(went, Math.abs(s.target - climbFrom.bpm));
  }
  const beat = { t, d: 60 / bpm, bpm, n, bar, i, hushed: s.hush && bar % (s.loudBars + s.quietBars) >= s.loudBars, clicks: [] };
  plan.push(beat); fill(beat, t);
}
function schedule() {
  if (!playing || ctx.state !== 'running') return;
  const now = ctx.currentTime, until = now + (document.hidden ? 2.5 : .15); // hidden pages get woken only about once a second
  while (!ending) {
    const last = plan.at(-1), t = last.t + last.d;
    if (t >= until) break;
    add(t < now - .05 ? now + .02 : Math.max(t, now), last.n + 1, last.bar, last.i + 1);
  }
  while (plan.length > 2 && plan[1].t < now - 1) plan.shift();
}
function replan() { // after a change: keep the beat that is sounding, redo everything after it
  if (!playing || ending) return;
  const now = ctx.currentTime + .005, drop = b => { b.clicks = b.clicks.filter(c => { if (c.at <= now) return true; c.src.stop(); return false; }); };
  while (plan.length > 1 && plan.at(-1).t > now) drop(plan.pop());
  const beat = plan.at(-1); drop(beat);
  beat.i = Math.min(beat.i, s.levels.length - 1); beat.bpm = s.bpm; beat.d = length();
  beat.hushed = s.hush && beat.bar % (s.loudBars + s.quietBars) >= s.loudBars;
  fill(beat, now); schedule();
}
const climbHere = () => { climbFrom = { bpm: s.bpm, bar: playing && plan.length ? plan.at(-1).bar : 0 }; };
function start() {
  audio();
  playing = true; ending = false; plan = []; climbHere();
  began = ctx.currentTime + .08; add(began, 0, 0, 0);
  clearInterval(timer); timer = setInterval(schedule, 25);
  stayAwake(); show(); wake();
}
function stop(message) {
  if (!playing) return;
  playing = false; clearInterval(timer);
  for (const b of plan) for (const c of b.clicks) if (c.at > ctx.currentTime) c.src.stop();
  plan = []; lock?.release().catch(() => {}); lock = null;
  keep(); show(); say(message || '');
}
let lock = null; // keeps the phone's screen on while it plays
async function stayAwake() {
  try { const l = await navigator.wakeLock?.request('screen'); if (playing) lock = l; else l?.release(); } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (!playing) return;
  if (!document.hidden) { audio(); stayAwake(); }
  schedule();
});

/* ---------- The picture ---------- */
const FAR = 285, NEAR = 70, SPAN = Math.log(MAX / MIN); // how far the weight sits from the pivot
const reach = bpm => FAR - (FAR - NEAR) * Math.log(bpm / MIN) / SPAN;
const PIVOT = 352;
$('marks').innerHTML = [20, 30, 40, 50, 60, 72, 84, 100, 120, 144, 168, 200, 240, 300].map((b, i) => {
  const y = PIVOT - reach(b), side = i % 2 ? 1 : -1;
  return `<path d="M${200 + side * 6} ${y}h${side * 12}"/><text x="${200 + side * 22}" y="${y + 6}" text-anchor="${side > 0 ? 'start' : 'end'}">${b}</text>`;
}).join('');
let swing = 0, amp = 0, angle = 0, shown = null, frame = 0, dragging = null, lastFrame = 0;
const wake = () => { if (!frame) { lastFrame = performance.now(); frame = requestAnimationFrame(draw); } };
function draw(ms) {
  frame = 0;
  const dt = clamp((ms - lastFrame) / 1000, 0, .1); lastFrame = ms;
  let beat = null, phase = 0;
  if (playing) {
    const heard = ctx.currentTime - Math.min(.4, ctx.outputLatency || ctx.baseLatency || 0);
    for (const b of plan) if (b.t <= heard) beat = b;
    if (beat) phase = clamp((heard - beat.t) / beat.d, 0, 1);
  }
  if (beat?.end) { const m = s.limit; stop(`${m} minutes done.`); beat = null; }
  // The rod reaches one side on every beat.
  amp += ((playing && !dragging && !calm.matches ? 1 : 0) - amp) * Math.min(1, dt * 7);
  if (beat) swing = (beat.n % 2 ? 1 : -1) * Math.cos(Math.PI * phase);
  angle = swing * amp * clamp(26 - (s.bpm - 120) * .08, 12, 26);
  $('swing').setAttribute('transform', `rotate(${angle.toFixed(2)} 200 ${PIVOT})`);
  const down = beat && phase < .6 ? beat.i : -1;
  if (shown?.beat !== beat || shown?.down !== down) {
    [...$('keys').children].forEach((k, i) => { k.classList.toggle('down', i === down); k.classList.toggle('hushed', !!beat?.hushed); });
    if (beat && shown?.beat !== beat && beat.bpm !== s.bpm) { s.bpm = beat.bpm; showTempo(); }
    shown = { beat, down };
  }
  if (beat) {
    const sec = Math.max(0, Math.floor(ctx.currentTime - began)), clock = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    say(clock + (s.levels.length > 1 ? `, bar ${beat.bar + 1}` : '') + (beat.hushed ? '. Quiet now, keep going.' : s.climb && s.bpm === s.target ? '. You reached your speed.' : ''));
  }
  if (playing || Math.abs(angle) > .05) wake();
}

/* ---------- Showing the settings ---------- */
const HEAD = '<ellipse cx="9" cy="40" rx="8" ry="5.5" transform="rotate(-22 9 40)"', STEM = '<path d="M16 38V4" fill="none" stroke-width="2.5"/>';
const SIGNS = {
  quarter: HEAD + ' stroke="none"/>' + STEM, half: HEAD + ' fill="none" stroke-width="3"/>' + STEM,
  dotted: HEAD + ' stroke="none"/>' + STEM + '<circle cx="25" cy="40" r="2.8" stroke="none"/>',
  eighth: HEAD + ' stroke="none"/>' + STEM + '<path stroke="none" d="M15 4h2.500q1 7 7 12t2 15q0-9-9.5-13z"/>',
};
let said = '';
function say(text) { if (text !== said) { said = text; $('saying').textContent = text; } }
function showTempo() {
  if (document.activeElement !== $('bpm') || playing) $('bpm').value = s.bpm;
  $('name').textContent = TEMPOS.find(t => s.bpm < t[0])[1];
  const w = $('weight'); w.setAttribute('transform', `translate(200 ${PIVOT - reach(s.bpm)})`);
  w.setAttribute('aria-valuenow', s.bpm); w.setAttribute('aria-valuetext', `${s.bpm} beats a minute`);
}
const options = (list, value) => list.map(([v, name]) => `<option value="${v}"${String(v) === String(value) ? ' selected' : ''}>${name}</option>`).join('');
const LEVEL = ['silent', 'normal', 'loud'];
function show() {
  const unit = TIMES[s.time][1];
  showTempo();
  $('note').innerHTML = SIGNS[unit]; $('mark').title = `Each beat is a ${NOTE[unit]}`;
  if ($('keys').children.length !== s.levels.length) $('keys').innerHTML = s.levels.map((_, i) => `<button data-i="${i}"><b>${i + 1}</b></button>`).join('');
  s.levels.forEach((_, i) => { const l = level(i), k = $('keys').children[i]; k.dataset.level = l; k.setAttribute('aria-label', `Beat ${i + 1}, ${LEVEL[l]}`); });
  for (const id in LISTS) $(id).value = s[id];
  $('split').innerHTML = options(SPLITS_FOR[unit].map(id => [id, SPLITS[id][0]]), s.split);
  $('volume').value = s.volume; $('accent').checked = s.accent; $('target').value = s.target;
  for (const k of ['climb', 'hush']) { $(k).checked = s[k]; $(k + 'More').hidden = !s[k]; }
  document.body.classList.toggle('on', playing);
  $('start').querySelector('span').textContent = playing ? 'Stop' : 'Start';
  $('start').querySelector('path').setAttribute('d', playing ? 'M5 5h14v14H5z' : 'M7 4l13 8-13 8z');
  showPieces();
}
function showPieces() {
  $('empty').hidden = s.pieces.length > 0;
  $('pieces').replaceChildren(...s.pieces.map((p, i) => {
    const li = document.createElement('li'), go = document.createElement('button'), x = document.createElement('button');
    const n = document.createElement('strong'), name = document.createElement('span'), time = document.createElement('small');
    go.className = 'load'; go.dataset.load = i; n.textContent = p.bpm; name.textContent = p.name; time.textContent = p.time === 'one' ? '' : p.time.replace('s', '');
    x.dataset.remove = i; x.textContent = 'Remove'; x.setAttribute('aria-label', `Remove ${p.name}`);
    go.append(n, name, time); li.append(go, x); return li;
  }));
}

/* ---------- Changing the settings ---------- */
function setTempo(bpm) {
  bpm = clamp(Math.round(bpm), MIN, MAX);
  if (bpm === s.bpm) return showTempo();
  s.bpm = bpm; climbHere(); showTempo(); replan(); keep();
}
let undo = null;
function offerUndo(back) { undo = back; $('undo').hidden = !back; }
function change(fn) { fn(); offerUndo(null); replan(); show(); keep(); }

$('start').onclick = () => playing ? stop() : start();
$('up').onclick = () => setTempo(s.bpm + 1);
$('down').onclick = () => setTempo(s.bpm - 1);
for (const id of ['up', 'down']) { // hold to keep going
  let wait = 0; const by = id === 'up' ? 1 : -1, end = () => clearTimeout(wait);
  $(id).addEventListener('pointerdown', () => { end(); const again = () => { setTempo(s.bpm + by); wait = setTimeout(again, 70); }; wait = setTimeout(again, 450); });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(e, end);
  $(id).addEventListener('contextmenu', e => e.preventDefault());
}
$('bpm').addEventListener('focus', e => e.target.select());
$('bpm').addEventListener('change', e => { const n = tempo(e.target.value, 0); if (n) setTempo(n); e.target.value = s.bpm; });
$('target').addEventListener('change', e => { change(() => { s.target = tempo(e.target.value, s.target); climbHere(); }); });
for (const id of ['bpm', 'target']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

let taps = [];
function tap(at) {
  audio();
  if (at - taps.at(-1) > 3200) taps = [];
  taps.push(at); taps = taps.slice(-7);
  if (!playing) { click(1, ctx.currentTime); if (taps.length === 1) say('Keep tapping.'); }
  if (taps.length < 2) return;
  const gaps = taps.slice(1).map((t, i) => t - taps[i]), last = gaps.at(-1), mid = [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
  if (last > mid * 1.6 || last < mid * .6) { taps = taps.slice(-2); return setTempo(60000 / last); } // a new speed
  setTempo(60000 * gaps.length / (at - taps[0]));
  if (!playing) say(`${s.bpm} beats a minute.`);
}
$('tap').addEventListener('pointerdown', e => tap(e.timeStamp));
$('tap').addEventListener('click', e => { if (e.detail === 0) tap(e.timeStamp); }); // from a keyboard or screen reader

// Drag anywhere on the scale: the weight follows the finger up and down.
const away = e => { const m = $('scene').getScreenCTM(); return PIVOT - (e.clientY - m.f) / m.d; };
for (const el of [$('grabPlate'), $('weight')]) {
  el.addEventListener('pointerdown', e => {
    if (dragging) return;
    dragging = { id: e.pointerId, from: away(e), reach: reach(s.bpm) };
    el.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); wake();
  });
  el.addEventListener('pointermove', e => {
    if (dragging?.id !== e.pointerId) return;
    const r = clamp(dragging.reach + away(e) - dragging.from, NEAR, FAR);
    setTempo(MIN * Math.exp((FAR - r) / (FAR - NEAR) * SPAN));
  });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, e => { if (dragging?.id === e.pointerId) { dragging = null; document.body.classList.remove('dragging'); } });
}

$('keys').addEventListener('click', e => {
  const k = e.target.closest('button'); if (!k) return;
  const i = +k.dataset.i; change(() => { s.levels[i] = s.accent ? (s.levels[i] + 2) % 3 : s.levels[i] ? 0 : 1; });
  if (!playing) { say(`Beat ${i + 1} is ${LEVEL[level(i)]}.`); if (level(i)) { audio(); click(VOICE[level(i)], ctx.currentTime); } }
});
for (const id in LISTS) $(id).innerHTML = options(LISTS[id], s[id]);
$('time').addEventListener('change', e => change(() => Object.assign(s, cleanRhythm({ ...s, time: e.target.value, levels: null }, s))));
$('accent').addEventListener('change', e => {
  change(() => { s.accent = e.target.checked; if (s.accent && !s.levels.includes(2)) s.levels[0] = 2; });
  if (!playing) say(s.accent ? 'The first beat is loud.' : 'Every beat sounds the same.');
});
$('split').addEventListener('change', e => change(() => { s.split = e.target.value; }));
$('sound').addEventListener('change', e => {
  change(() => { s.sound = e.target.value; });
  if (!playing) { audio(); [0, 1, 1].forEach((v, i) => click(v, ctx.currentTime + .03 + i * .4)); }
});
$('volume').addEventListener('input', e => { s.volume = +e.target.value; setVolume(); keep(); });
$('volume').addEventListener('change', () => { if (!playing) { audio(); click(0, ctx.currentTime); } });
for (const id of ['step', 'every', 'loudBars', 'quietBars', 'limit']) $(id).addEventListener('change', e => change(() => { s[id] = +e.target.value; climbHere(); }));
for (const id of ['climb', 'hush']) $(id).addEventListener('change', e => change(() => {
  s[id] = e.target.checked;
  if (id === 'climb') { if (s.climb && s.target <= s.bpm) s.target = Math.min(MAX, s.bpm + 20); climbHere(); }
}));

$('save').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('piece').value.trim(), before = [...s.pieces];
  if (!name) { $('piece').focus(); return; }
  const piece = { name, bpm: s.bpm, time: s.time, split: s.split, levels: [...s.levels] }, at = s.pieces.findIndex(p => p.name.toLowerCase() === name.toLowerCase());
  if (at < 0) s.pieces.unshift(piece); else s.pieces[at] = piece;
  $('piece').value = ''; $('piece').blur(); keep(); showPieces();
  if (!playing) say(`${name} is saved at ${s.bpm}.`);
  offerUndo(at < 0 ? null : () => { s.pieces = before; });
});
$('pieces').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.load) {
    const p = s.pieces[b.dataset.load];
    change(() => { Object.assign(s, cleanRhythm(p, s)); climbHere(); });
    $('piece').value = p.name; // ready to save again at a new speed
    if (!playing) say(`${p.name}, ready at ${p.bpm}.`);
  } else {
    const before = [...s.pieces], [gone] = s.pieces.splice(+b.dataset.remove, 1);
    keep(); showPieces(); if (!playing) say(`${gone.name} is removed.`); offerUndo(() => { s.pieces = before; });
  }
});
$('undo').onclick = () => { undo?.(); offerUndo(null); keep(); showPieces(); if (!playing) say('Your piece is back.'); };

// After a mouse click or tap, let go of the button, so that space always means start and stop.
document.addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const on = e.target.tagName, by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
  if (on === 'INPUT' && e.target.id === 'bpm' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); setTempo(s.bpm + by * (e.shiftKey ? 5 : 1)); e.target.value = s.bpm; return; }
  if (on === 'INPUT' || on === 'SELECT') return;
  if (e.code === 'Space' && on !== 'BUTTON') { e.preventDefault(); if (!e.repeat) playing ? stop() : start(); }
  else if (e.key.toLowerCase() === 't') { if (!e.repeat) tap(e.timeStamp); }
  else if (by && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.target.id === 'weight')) { e.preventDefault(); setTempo(s.bpm + by * (e.shiftKey ? 5 : 1)); }
});

if (self !== top) $('back').hidden = true; // the link only works on the homepage
load(); show(); draw(performance.now());
say('Drag the weight up for slower, down for faster.');
}
