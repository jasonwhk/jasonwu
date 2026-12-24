import { make, pilot, STEP, RAD, G, reach } from './engine.js';
import { LEVELS, ACTS } from './levels.js';
import * as A from './art.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const calmEyes = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, best: 0, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('bump-in-the-night') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('bump-in-the-night', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, noise, voice, voiceG;
function wake() {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      voice = ac.createOscillator(); voice.type = 'triangle'; voiceG = ac.createGain(); voiceG.gain.value = 0; voice.connect(voiceG).connect(ac.destination); voice.start();
    }
  } catch {}
}
function tone(f, at = 0, len = .3, type = 'sine', vol = .15, to) { if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
function hiss(len, type, f, vol, to = f) { if (!noise || !save.sound) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(.001, t); v.gain.linearRampToValueAtTime(vol, t + len * .2); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random()); s.stop(t + len); }
const gongs = (f = 196) => [1, 1.48, 2.07, 2.9, 4.1].forEach((k, i) => tone(f * k, 0, 2.4 / (1 + i * .5), 'sine', .16 / (1 + i * .6)));
const bells = L => [1, 2.01, 2.76, 5.4].forEach((k, i) => tone(430 / Math.sqrt(L) * k, 0, 1.6 / (1 + i * .6), 'sine', .15 / (1 + i)));
const crash = () => { hiss(.5, 'highpass', 3200, .35); for (let i = 0; i < 7; i++) tone(1800 + Math.random() * 3200, i * .05, .25, 'triangle', .06); };
const yelp = () => tone(330, .12, .5, 'sawtooth', .07, 990);
const sing = (on, f) => { if (voice) { voiceG.gain.setTargetAtTime(on && save.sound ? .1 : 0, ac.currentTime, .04); voice.frequency.setTargetAtTime(f, ac.currentTime, .02); } };

/* ---------- State ---------- */
let L, sim, mode, dial, caps, tries = 0, hinted = 0, auto, clock = 0, post = 0, noteT = 0, puffT = 9, goodBits = [], ring = {}, trace, prev, pend = [], peak = 0;
const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.8 -3.3L9.2 -2.7L4.4 1.7L5.8 8.2L0 4.9L-5.8 8.2L-4.4 1.7L-9.2 -2.7L-2.8 -3.3Z" fill="${i < n ? '#c7244a' : 'none'}" stroke="${i < n ? '#fff' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .5}"/>`).join('') + '</svg>';
const say = t => { $('msg').textContent = t; };
function note(t, good, hold = 1.6) { if ($('note').textContent !== t) $('note').textContent = t; $('note').classList.toggle('good', !!good); noteT = t ? hold : 0; }

function start(n) {
  n = clamp(n | 0, 0, LEVELS.length - 1); if (L !== LEVELS[n]) { L = LEVELS[n]; tries = hinted = 0; trace = null; caps = []; dial = {}; for (const d of L.dials || []) dial[d.key] = d.at; paintRoom(); }
  save.at = n; keep(); say(L.say); fresh(L.dials || L.caps ? 'set' : 'run');
}
function fresh(m) {
  auto = null; mode = m; post = 0; puffT = 9; ring = {}; goodBits = []; pend = []; peak = 0; prev = { ph: 0, m: 0, h: 0 }; note(''); sing(false, 200); $('act').classList.remove('down');
  sim = make(L, dial, caps); if (L.kind === 'hum' && !trace) trace = sim.b.map(() => new Float32Array(200)); ui();
}
function ui() {
  const over = mode === 'over', set = mode === 'set', hum = L.kind === 'hum', act = $('act');
  $('name').innerHTML = `<span>${save.at + 1}. ${L.t}</span>` + (L.endless ? (save.best ? `<span>Best ${save.best}</span>` : '') : starRow(save.stars[save.at] || 0));
  document.body.className = hum ? 'tall' : L.dials ? 'dial' + L.dials.length : '';
  $('dials').hidden = !(set && L.dials); $('caps').hidden = !(set && L.caps); $('strip').hidden = !hum || set || over; $('end').hidden = !over; act.hidden = over || hum && !set;
  act.textContent = set ? (L.caps ? 'Done, sing' : L.puff ? 'Done, blow' : 'Start') : L.kind === 'pump' ? 'Hold to crouch' : L.puff ? 'Blow' : 'Stop and change'; act.disabled = !!auto || mode === 'post'; act.classList.remove('lit', 'wait');
  if (set && L.dials && !$('dials').matches(`[data-n="${save.at}"]`)) {
    $('dials').dataset.n = save.at; $('dials').innerHTML = L.dials.map(d => `<label><span>${d.name}</span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}" data-k="${d.key}"><output></output></label>`).join('');
  }
  if (set && L.dials) L.dials.forEach((d, i) => { const r = $('dials').children[i]; r.children[1].value = dial[d.key]; r.children[2].textContent = show(d); });
  if (set && L.caps) $('caps').innerHTML = L.b.map((b, i) => `<button data-i="${i}" aria-pressed="${caps.includes(i)}">${b.c === 'vase' ? 'Vase' : 'Glass'} ${i + 1}</button>`).join('');
  $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('hint').disabled = !!auto || L.endless && hinted > 0;
  if (over) { const won = sim.status === 'won' || L.endless; $('again').textContent = won ? 'Play again' : 'All levels'; $('next').textContent = !won || L.endless ? (L.endless ? 'All levels' : 'Try again') : 'Next level'; }
}
const show = d => d.unit === 'm' ? dial.L.toFixed(d.step < .1 ? 2 : 1) + ' m' : dial[d.key] + (d.unit ? ' ' + d.unit : '');

/* ---------- Doing things ---------- */
function puff() {
  if (mode !== 'run' || !L.puff || sim.status !== 'play') return; wake(); if (!sim.puff()) return;
  puffT = 0; hiss(.35, 'bandpass', 700, .5, 260);
}
function press(on) {
  if (auto) return; const a = $('act');
  if (!on) { a.classList.remove('down'); if (L.kind === 'pump' && sim.low) { sim.crouch(false); tone(300, 0, .12, 'triangle', .08, 420); } return; }
  wake(); a.classList.add('down');
  if (mode === 'set') { tries++; fresh('run'); return; }
  if (mode !== 'run') return;
  if (L.kind === 'pump') { if (!sim.low) { sim.crouch(true); tone(300, 0, .12, 'triangle', .08, 210); } }
  else if (L.puff) puff(); else if (L.dials) { fresh('set'); say(L.say); }
}
$('act').onpointerdown = e => { e.preventDefault(); try { $('act').setPointerCapture(e.pointerId); } catch {} press(true); };
for (const k of ['onpointerup', 'onpointercancel', 'onlostpointercapture']) $('act')[k] = () => press(false);
$('act').onclick = e => { if (e.detail === 0 && L.kind !== 'pump') { press(true); press(false); } }; // screen readers
$('stage').onpointerdown = e => { if (mode === 'run' && (L.puff || L.kind === 'pump')) { e.preventDefault(); try { $('stage').setPointerCapture(e.pointerId); } catch {} press(true); } };
for (const k of ['onpointerup', 'onpointercancel']) $('stage')[k] = () => press(false);

const strip = $('strip'); let touching = false;
function pitch(e) { const r = strip.getBoundingClientRect(); setPitch(L.range[0] + clamp((e.clientX - r.left - 12) / (r.width - 24), 0, 1) * (L.range[1] - L.range[0])); }
function setPitch(f) { sim.want = clamp(f, ...L.range); if (!sim.on && !(L.legato && sim.used > 0)) sim.f = sim.want; }
function song(on) { if (mode !== 'run' || L.kind !== 'hum') on = false; if (on) wake(); if (sim) sim.on = on; touching = on; }
strip.onpointerdown = e => { if (auto || mode !== 'run') return; e.preventDefault(); strip.focus({ preventScroll: true }); try { strip.setPointerCapture(e.pointerId); } catch {} if (L.legato && sim.used === 0) { song(true); pitch(e); } else { pitch(e); song(true); } };
strip.onpointermove = e => { if (touching && !auto) pitch(e); };
for (const k of ['onpointerup', 'onpointercancel', 'onlostpointercapture']) strip[k] = () => { if (!auto) song(false); };

$('dials').oninput = e => { const d = L.dials.find(q => q.key === e.target.dataset.k); dial[d.key] = +(+e.target.value).toFixed(2); e.target.nextElementSibling.textContent = show(d); sim = make(L, dial, caps); };
$('caps').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (caps.includes(i)) caps = caps.filter(q => q !== i); else { if (caps.length >= L.caps) caps.shift(); caps = [...caps, i]; } sim = make(L, dial, caps); wake(); tone(440, 0, .1); ui(); $('caps').querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); };
const retry = () => { say(L.say); fresh(L.dials || L.caps ? 'set' : 'run'); };
$('reset').onclick = () => { wake(); retry(); };
$('again').onclick = () => { if (sim.status !== 'won' && !L.endless) return openLevels(); tries = 0; retry(); };
$('next').onclick = () => { wake(); if (L.endless) return openLevels(); if (sim.status === 'won') start(save.at + 1); else retry(); };
$('hint').onclick = () => { wake(); if (!hinted) { hinted = 1; if (mode === 'over') retry(); say(L.hint); ui(); return; } Object.assign(dial, L.s || {}); if (L.caps) caps = [...L.hats]; fresh('run'); say(L.hint); auto = pilot(sim); ui(); note('Watch Pim do it', false, 2.4); };
const soundUi = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); if (save.sound) { wake(); tone(660); } else sing(false, 200); soundUi(); };
onkeydown = e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), on = e.target.closest?.('button, a');
  if (k === ' ' || k === 'enter' && on?.id === 'act') { if (on && on.id !== 'act') return; e.preventDefault(); if (e.repeat) return; if (mode === 'over') $('next').click(); else if (L.kind === 'hum' && mode === 'run') { if (!auto) song(true); } else press(true); }
  else if ((k === 'arrowleft' || k === 'arrowright') && L.kind === 'hum' && mode === 'run' && !auto && e.target.type !== 'range') { e.preventDefault(); setPitch(sim.want + (k === 'arrowleft' ? -1 : 1) * (L.range[1] - L.range[0]) / (e.shiftKey ? 400 : 130)); }
  else if (k === 'r') $('reset').click();
};
onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') { press(false); if (!auto) song(false); } };
onblur = () => { press(false); if (!auto) song(false); };

/* ---------- Dialogs ---------- */
function openLevels() {
  let act = -1; $('list').innerHTML = LEVELS.map((q, i) => (q.act !== act ? `<h3>${ACTS[act = q.act]}</h3>` : '') + `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${i + 1}</span><span>${q.t}</span>${q.endless ? `<small>${save.best ? save.best + ' bells' : ''}</small>` : starRow(save.stars[i] || 0)}</button>`).join(''); $('levels').showModal(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}
$('levelsB').onclick = openLevels; $('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); L = null; start(+b.dataset.n); } };
$('helpB').onclick = () => $('help').showModal();
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; });

/* ---------- Winning and losing ---------- */
const sec = v => v.toFixed(1) + ' s';
function why() {
  const b = sim.b[0];
  if (sim.why === 'cat') return 'The small lamp woke the cat. Blow less often, and only in the big one’s rhythm.';
  if (sim.why === 'keep') return L.real ? 'That was one of Pim’s own jellies. Stay away from the rhythm it likes.' : L.caps && !sim.by.cap ? 'That vase had no hat, and it shares a note with a glass.' : 'There goes a vase. You held a note it likes for too long.';
  if (sim.why === 'breath') return 'Out of breath. The strip still shows where things wobbled, so go straight to the peak this time.';
  if (sim.why === 'puffs') return Math.abs(dial.L - 1.2) > .16 ? 'The swing stayed in the left lamp. The two do not share a rhythm yet.' : 'Good cords, but the puffs missed the beat. Blow each time the left lamp starts to leave Pim.';
  if (sim.why === 'sway') return `Too much. The hotel sways once every ${sec(1 / L.f)}, but the ball swings once every ${sec(TAU * Math.sqrt(b.L / G))}.`;
  const own = b.k ? TAU / Math.sqrt(b.k * b.springs / b.m) : TAU * Math.sqrt(b.L / G); return `It never got going. The machine shakes every ${sec(1 / L.drive.f)}, but this needs ${sec(own)} for one swing.`;
}
function settle() {
  mode = 'post'; post = 0; const won = sim.status === 'won'; if (L.kind === 'hum') sim.on = false; sing(false, 200); $('act').classList.remove('down');
  if (won) { [523, 659, 784, 1047].forEach((f, i) => tone(f, .25 + i * .09, .4, 'triangle')); if (L.kind !== 'storm' && !L.quiet) yelp(); if (!calmEyes) for (let i = 0; i < 40; i++) goodBits.push({ x: (Math.random() - .5) * 260, y: 60 + Math.random() * 60, vx: (Math.random() - .5) * 90, vy: -120 * Math.random(), r: Math.random() * 6, c: ['#ffc93c', '#fff', '#8fe0ff', '#ff8fa8'][i % 4] }); }
  else if (!L.endless) tone(220, 0, .5, 'triangle', .14, 110); else gongs(150); ui();
}
function finish() {
  mode = 'over'; const won = sim.status === 'won', shown = !!auto; auto = null;
  if (L.endless) { const best = sim.hits > save.best; if (best) { save.best = sim.hits; keep(); } say(`${sim.hits} ${sim.hits === 1 ? 'bell' : 'bells'} in one minute${best ? ', your best so far.' : `. Your best is ${save.best}.`} Short ropes are quick, so they go fast if you keep up.`); }
  else if (won) { if (!shown) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, sim.stars(tries)); keep(); } say(L.win); }
  else say(why());
  ui(); note('');
}

/* ---------- Drawing ---------- */
const cv = $('view'), c = cv.getContext('2d'), bg = document.createElement('canvas'), sc = strip.getContext('2d'); let W = 1, H = 1, K = 1, S = 1, ox = 0, oy = 0, view = [-180, 0, 180, 420];
function size() { const r = $('stage').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); K = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * K); cv.height = Math.round(H * K); S = Math.min(W / 360, H / 420); ox = W / 2; oy = (H - 420 * S) * .55; view = [-ox / S, -oy / S, (W - ox) / S, (H - oy) / S]; paintRoom(); if (sim) draw(0); }
function paintRoom() { if (!L || W < 2) return; bg.width = cv.width; bg.height = cv.height; const g = bg.getContext('2d'); g.setTransform(S * K, 0, 0, S * K, ox * K, oy * K); A.room(g, L.room, view); if (L.kind === 'hum') A.counter(g, view[0], view[2], view[3]); }

const PX = 110, TOP = 26;
function arc(px, py, r, lim, amp, col, both) { // how far it swings now, and how far it should
  c.save(); c.lineCap = 'round'; const seg = (a, b) => { c.beginPath(); c.arc(px, py, r, Math.PI / 2 - b, Math.PI / 2 - a); c.stroke(); };
  c.strokeStyle = '#fff'; c.globalAlpha = .75; c.lineWidth = 3; c.setLineDash([1, 8]); seg(-Math.min(lim, 3), Math.min(lim, 3)); c.setLineDash([]); c.globalAlpha = .9; c.strokeStyle = col; c.lineWidth = 7; if (amp > .01) seg(-Math.min(amp, 3.1), Math.min(amp, 3.1));
  c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 5; for (const s of both ? [-1, 1] : [1]) { const a = s * lim, x = Math.sin(a), y = Math.cos(a); c.beginPath(); c.moveTo(px + x * (r - 9), py + y * (r - 9)); c.lineTo(px + x * (r + 9), py + y * (r + 9)); c.stroke(); } c.restore();
}
function gain(b, x, y) { const p = sim.t - (b.gainT ?? -9); if (p > .9 || mode === 'set') return; const up = b.gain > 0; c.save(); c.globalAlpha = Math.min(1, (0.9 - p) * 3); c.translate(x, y - (up ? 1 : -1) * p * 18); A.oval(c, A.INK, 0, 0, 14); A.line(c, up ? A.GOLD : A.BLUE, 4.5, up ? 'M0 7V-7M-6-1L0-7L6-1' : 'M0-7V7M-6 1L0 7L6 1'); c.restore(); }

function swing(dt) {
  const set = mode === 'set', dr = L.drive, bells = L.b[0].c === 'bell', wakeUp = mode === 'post' || mode === 'over' ? (sim.status === 'won' ? post + .01 : 0) : 0;
  let near = 0; if (set) { prev.m += dt * TAU * (dr ? dr.f : 0); }
  const beat = dr ? (set ? prev.m : TAU * dr.f * sim.t) : 0;
  const xs = sim.b.map((b, i) => { if (!set || L.link && i) return b.x; const w = b.k ? Math.sqrt(b.k * b.springs / b.m) : Math.sqrt(G / b.L); prev.ph += dt * w; return (b.k ? .12 : .16) * Math.sin(prev.ph); });
  if (L.quiet) A.clockCase(c, L.b[0].at);
  if (!L.quiet) A.bed(c, 92, 316, { n: L.guest, t: clock, up: wakeUp, wake: sim.b[0].goal ? sim.b.reduce((m, b) => Math.max(m, b.goal ? (b.amp || 0) / (b.k ? b.goal : b.goal * RAD) : 0), 0) : 0 });
  const shift = sim.shift * PX;
  sim.b.forEach((b, i) => { // things to hit stand behind
    const px = b.at + shift, r = b.L * PX, rad = A.RADIUS[b.c] || 24;
    if (b.k) { A.drum(c, b.at, TOP + 118 + b.goal * PX + 32, ring[i]); return; }
    const lim = (L.quiet || b.goal || b.keep || 0) * RAD; if (!lim) return;
    const col = b.keep ? A.BLUE : A.GOLD, gx = px + Math.sin(lim) * r + Math.cos(lim) * (rad + 9), gy = TOP + Math.cos(lim) * r - Math.sin(lim) * (rad + 9);
    if (b.keep) A.cat(c, gx + 12, gy + 2, clock, ring[i] != null); else if (b.c !== 'bell' && b.c !== 'clock') A.gong(c, gx, gy, ring[i]);
    arc(px, TOP, r, lim, set ? 0 : b.amp || reach(b), b.hit ? '#fff' : col, !!L.quiet);
  });
  if (L.link) { const p = sim.b.map((b, i) => [b.at + Math.sin(xs[i]) * 50, TOP + Math.cos(xs[i]) * 50]); A.line(c, A.INK, 4, `M${p[0]}Q${(p[0][0] + p[1][0]) / 2} ${p[0][1] + 34} ${p[1]}`); A.line(c, '#ffd9a0', 2, `M${p[0]}Q${(p[0][0] + p[1][0]) / 2} ${p[0][1] + 34} ${p[1]}`); }
  sim.b.forEach((b, i) => {
    const px = b.at + shift;
    if (b.k) { const y = TOP + 118 + xs[i] * PX; A.spring(c, px, 14, y, b.springs); A.boots(c, px, y, b.m); c.strokeStyle = '#fff'; c.globalAlpha = .8; c.lineWidth = 3; c.setLineDash([1, 8]); c.lineCap = 'round'; c.beginPath(); c.moveTo(px + 66, TOP + 150 - b.goal * PX); c.lineTo(px + 66, TOP + 150 + b.goal * PX); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; c.strokeStyle = A.GOLD; c.lineWidth = 7; const a = Math.min(b.goal, b.amp || 0) * PX; if (a > 1 && !set) { c.beginPath(); c.moveTo(px + 66, TOP + 150 - a); c.lineTo(px + 66, TOP + 150 + a); c.stroke(); } return; }
    if (!L.quiet) { A.box(c, A.INK, px - 9, 10, 18, 10, 4); }
    const [x, y] = A.rod(c, px, L.quiet ? TOP + 20 : 16, b.L * PX + (L.quiet ? -20 : TOP - 16), xs[i]);
    A.bob(c, b.c, x, y, xs[i], { done: b.hit, tint: b.tint, m: b.m }); gain(b, x, y - (A.RADIUS[b.c] || 24) - 34);
  });
  if (L.quiet) { A.clockFace(c, L.b[0].at); }
  if (dr) { A.machine(c, -122, 268, beat, !set); A.pim(c, -122 + Math.sin(beat) * 3, 218, .92, { t: clock, look: 1, glad: wakeUp, sad: mode === 'over' && !wakeUp, still: 1 }); }
  else {
    if (puffT < .7) A.breath(c, -112, 232, puffT / .7, L.link ? -30 : 175);
    A.pim(c, -134, L.quiet ? 250 : 236, 1, { t: clock, look: 1, blow: puffT < .3 ? 1 : 0, glad: wakeUp, sad: mode === 'over' && sim.status === 'lost', scarf: L.rest });
    if (L.rest && sim.rest > 0) { c.lineWidth = 6; c.strokeStyle = '#fff5'; c.beginPath(); c.arc(-134, 168, 13, 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.arc(-134, 168, 13, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - sim.rest / L.rest)); c.stroke(); }
  }
}
function hum() {
  const n = sim.b.length, up = (mode === 'post' || mode === 'over') && sim.status === 'won' ? post + .01 : 0, x = i => (n === 1 ? 5 : n === 4 ? -72 + i * 51 : L.real ? -66 + i * 84 : -62 + i * 68), gx = L.real ? 0 : 139, shake = L.real && sim.sing ? Math.sin(TAU * sim.f * sim.t) * 5 : 0;
  if (!L.real) { if (up) { c.save(); c.beginPath(); c.rect(view[0], view[1], view[2] - view[0], 317 - view[1]); c.clip(); A.guest(c, gx, 296, L.guest, { t: clock, up }); c.restore(); } else { A.oval(c, '#fff6e4', gx + 4, 314, 34, 11); A.guest(c, gx, 299, L.guest, { t: clock, wake: Math.max(...sim.b.map(b => b.broken ? 1 : b.a)) }); } }
  A.pim(c, -138 + shake, L.real ? 242 : 226, 1, { t: clock, look: 1, sing: sim.sing && mode === 'run', glad: up, sad: mode === 'over' && !up });
  if (sim.sing && !L.real && mode === 'run') { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const p = (clock * .9 + i / 6) % 1, gap = 1; c.globalAlpha = (1 - p) * .55; c.beginPath(); c.arc(-126, 230, 16 + p * 250, -.42, .62); c.stroke(); } c.globalAlpha = 1; }
  sim.b.forEach((b, i) => A.ware(c, b, x(i) + shake, 317));
}
function pump() {
  const b = sim.b[0], px = -22, py = 214, q = L.px, won = (mode === 'post' || mode === 'over'), up = won ? post + .01 : 0;
  if (up) { c.save(); c.beginPath(); c.rect(121, 72, 46, 62); c.clip(); A.box(c, '#ffe27a', 121, 72, 46, 62); c.translate(144, 118); c.scale(.72, .72); A.guest(c, 0, 0, L.guest, { t: clock, up }); c.restore(); }
  else { c.fillStyle = '#fff'; c.font = '900 17px Londrina, sans-serif'; for (let i = 0; i < 3; i++) { const p = (clock * .35 + i / 3) % 1; c.globalAlpha = Math.sin(p * Math.PI); c.fillText('z', 134 + p * 16, 120 - p * 36); } c.globalAlpha = 1; }
  A.frame(c, px, py, 388); const lim = Math.min(L.goal * RAD, 3.1), amp = reach(b), r = L.down * q;
  if (L.gong) A.gong(c, px + Math.sin(lim) * r + 6, py + Math.cos(lim) * r - 34, ring[0], 384);
  arc(px, py, r + 6, lim, amp, A.GOLD, true);
  c.save(); c.translate(px, py); c.rotate(-b.x); const Y = L.down * q + 22; for (const s of [-15, 15]) A.line(c, A.INK, 5.5, `M${s * .4} 0L${s} ${Y}`), A.line(c, '#fff6e4', 2.6, `M${s * .4} 0L${s} ${Y}`); A.box(c, A.INK, -25, Y - 2, 50, 9, 4); A.box(c, '#cf3352', -23, Y, 46, 5, 2);
  const low = clamp((b.L - L.up) / (L.down - L.up), 0, 1); c.translate(0, Y - 24 + low * 5); A.pim(c, 0, 0, .68, { t: clock, still: 1, squash: low * 1.5, glad: won, look: Math.sign(b.w) }); c.restore(); A.oval(c, A.INK, px, py, 7);
}
function storm(dt) {
  const set = mode === 'set', won = (mode === 'post' || mode === 'over') && sim.status === 'won', lost = sim.status === 'lost'; let sx = sim.house.x, th = sim.b[0].x;
  if (set) { prev.h += dt * TAU * L.f; prev.ph += dt * Math.sqrt(G / dial.L); sx = .05 * Math.sin(prev.h); th = .22 * Math.sin(prev.ph); }
  const g = 210, lx = L.limit * g; for (const s of [-1, 1]) { const X = 25 + s * (110 + lx); c.setLineDash([9, 9]); A.line(c, '#fff', 3, `M${X} 60V150`); c.setLineDash([]); }
  const [tx, ty] = A.hotel(c, sx * g, clamp(th, -1.4, 1.4), dial.L * 42 + 14, { t: clock, glad: won }); A.pim(c, tx, ty - 26, .72, { t: clock, still: 1, a: sx * .6, glad: won, sad: lost, look: Math.sign(sim.house.v) });
  if (!won) { const w = set ? .3 : Math.min(1, sim.t / 3), gust = set ? 0 : Math.sin(TAU * L.f * sim.t); c.strokeStyle = '#cfe3ff'; c.lineWidth = 1.6; c.globalAlpha = .5; const wd = view[2] - view[0], hh = view[3] - view[1]; c.beginPath(); for (let i = 0; i < 70; i++) { const y = (i * 83 + clock * (430 + i % 7 * 30)) % hh, x = (i * 57.3 + y * gust * w * .5 + 9999) % wd; c.moveTo(view[0] + x, view[1] + y); c.lineTo(view[0] + x + gust * w * 9, view[1] + y + 14); } c.stroke();
    if (!set) { c.globalAlpha = Math.abs(gust) * .8 * w; c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = '#fff'; for (let i = 0; i < 5; i++) { const y = 80 + i * 62, l = 60 * gust, x = -165 + (i % 2) * 24; c.beginPath(); c.moveTo(x - l / 2 + 10, y); c.quadraticCurveTo(x + 10, y - 10, x + l / 2 + 10, y); c.stroke(); } } c.globalAlpha = 1; }
}
function drawStrip() {
  const r = strip.getBoundingClientRect(); if (!r.width) return; const w = r.width, h = r.height, k = Math.min(2, devicePixelRatio || 1); if (strip.width !== Math.round(w * k) || strip.height !== Math.round(h * k)) { strip.width = Math.round(w * k); strip.height = Math.round(h * k); }
  sc.setTransform(k, 0, 0, k, 0, 0); sc.clearRect(0, 0, w, h); const X = p => 12 + p * (w - 24), base = h - 25, Y = a => base - Math.min(1, a) * (base - 12);
  sc.strokeStyle = '#ffffff55'; sc.lineWidth = 2; sc.setLineDash([2, 6]); sc.beginPath(); sc.moveTo(12, 12); sc.lineTo(w - 12, 12); sc.stroke(); sc.setLineDash([]);
  sim.b.forEach((b, i) => { const col = b.keep ? A.BLUE : A.GOLD; sc.fillStyle = col; sc.globalAlpha = .9; const bw = (w - 24) / 200; trace[i].forEach((a, n) => { if (a > .01) sc.fillRect(X(n / 200), Y(a), bw + .4, b.keep ? 3 : base - Y(a)); }); if (b.keep) { sc.globalAlpha = .4; trace[i].forEach((a, n) => { if (a > .01) sc.fillRect(X(n / 200), Y(a), bw + .4, base - Y(a)); }); } }); sc.globalAlpha = 1;
  const x = X((sim.f - L.range[0]) / (L.range[1] - L.range[0])); sc.strokeStyle = '#fff'; sc.lineWidth = sim.sing ? 4 : 2; sc.beginPath(); sc.moveTo(x, 6); sc.lineTo(x, base + 4); sc.stroke(); sc.fillStyle = '#fff'; sc.beginPath(); sc.arc(x, base + 5, sim.sing ? 8 : 6, 0, TAU); sc.fill();
  sc.font = '600 14px Gabarito, sans-serif'; const lo = L.real ? 'Slow' : 'Low', hi = L.real ? 'Fast' : 'High'; if (x > 58) sc.fillText(lo, 12, h - 7); if (x < w - 62) { sc.textAlign = 'right'; sc.fillText(hi, w - 12, h - 7); sc.textAlign = 'left'; }
  strip.setAttribute('aria-valuemin', L.range[0]); strip.setAttribute('aria-valuemax', L.range[1]); strip.setAttribute('aria-valuenow', +sim.f.toFixed(1));
}
function read() {
  let t = ''; if (mode !== 'set') {
    if (L.endless) t = `${Math.max(0, Math.ceil(60 - sim.t))} s, ${sim.hits} rung`; else if (L.puffs) t = `Puffs left ${L.puffs - sim.used}`; else if (L.puff) t = `Puffs ${sim.used}`;
    else if (L.kind === 'hum') t = `Breath ${Math.max(0, L.breath - sim.used).toFixed(1)} s, ${L.real ? sim.f.toFixed(1) + ' shakes a second' : Math.round(sim.f) + ' Hz'}`;
    else if (L.kind === 'storm') t = `Hold on ${Math.max(0, Math.ceil(L.T - sim.t))} s`; else if (L.dials) t = `${Math.max(0, Math.ceil(L.T - sim.t))} s`; else t = `${Math.floor(sim.t)} s`;
  } else if (L.drive) t = `One shake every ${(1 / L.drive.f).toFixed(1)} s`;
  $('read').hidden = !t; if ($('read').textContent !== t) $('read').textContent = t;
}
function draw(dt) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(S * K, 0, 0, S * K, ox * K, oy * K);
  ({ swing, hum, pump, storm })[L.kind](dt);
  for (const b of goodBits) { b.vy += 260 * dt; b.vy *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; c.save(); c.translate(b.x, b.y); c.rotate(b.r + clock * 4); c.fillStyle = b.c; c.fillRect(-4, -2.5, 8, 5); c.restore(); } goodBits = goodBits.filter(b => b.y < view[3] + 20);
  if (L.kind === 'hum' && !strip.hidden) drawStrip(); read();
}

/* ---------- The clock ---------- */
let left = 0;
function tick(dt) {
  clock += dt; puffT += dt; for (const k in ring) ring[k] += dt; if (noteT && (noteT -= dt) <= 0) note('');
  if (mode === 'run' || mode === 'post' || mode === 'over') {
    left += dt; while (left >= STEP) {
      left -= STEP; if (auto && mode === 'run') { const u = sim.used; auto(); if (L.puff && sim.used !== u) { puffT = 0; hiss(.35, 'bandpass', 700, .5, 260); } if (L.kind === 'pump') $('act').classList.toggle('down', sim.low); }
      sim.step(); for (const e of sim.events.splice(0)) event(e);
      if (L.kind === 'hum' && sim.sing && mode === 'run') { const n = clamp(Math.floor((sim.f - L.range[0]) / (L.range[1] - L.range[0]) * 200), 0, 199); sim.b.forEach((b, i) => { if (!b.broken) trace[i][n] = Math.max(trace[i][n], b.a); }); }
      if (mode === 'run' && sim.status !== 'play') settle();
    }
    if (mode === 'post' && (post += dt) > (L.kind === 'storm' && sim.status === 'won' ? 2.6 : 1.8)) finish(); else if (mode === 'over') post += dt;
  }
  if (L.kind === 'hum') sing(sim.sing && mode === 'run' && !document.querySelector('dialog[open]'), L.real ? 110 + sim.f * 40 : sim.f);
  if (L.drive && mode !== 'over') { const n = Math.floor((mode === 'set' ? prev.m : TAU * L.drive.f * sim.t) / TAU + .001); if (n !== prev.n) { prev.n = n; tone(70, 0, .16, 'sine', .3, 45); } }
  const a = $('act'); if (mode === 'run' && L.puff) { const b = sim.b[0]; a.classList.toggle('lit', !!L.cue && !auto && sim.rest === 0 && (b.amp < .03 || b.w > 0 && Math.abs(b.x) < b.amp * .75)); a.classList.toggle('wait', !!L.rest && sim.rest > 0); a.style.setProperty('--p', (L.rest ? 100 - sim.rest / L.rest * 100 : 100) + '%'); }
}
function event(e) {
  const i = sim.b.indexOf(e.b);
  if (e.type === 'hit') { ring[i] = 0; if (e.b.c === 'bell') { bells(e.L); if (L.endless || sim.status === 'play') note(L.endless ? 'Ding! Next one' : 'Ding!', true); } else if (e.b.k) { tone(120, 0, .4, 'sine', .4, 60); hiss(.15, 'lowpass', 900, .5); } else gongs(); }
  if (e.type === 'cat') { ring[i] = 0; tone(500, 0, .5, 'sawtooth', .1, 900); }
  if (e.type === 'break') { if (L.real) { hiss(.3, 'lowpass', 700, .8, 150); tone(180, 0, .3, 'sine', .3, 70); } else crash(); if (sim.status === 'play') note('One down', true); }
}
let last = 0;
function loop(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!document.querySelector('dialog[open]')) { tick(dt); draw(dt); } else sing(false, 200); requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { sing(false, 200); if (!auto) song(false); } });

const ask = /^#(\d+)$/.exec(location.hash); start(ask ? ask[1] - 1 : save.at); size(); soundUi(); new ResizeObserver(size).observe($('stage')); requestAnimationFrame(loop);
if (location.hostname === 'localhost') window.game = { tick, draw, start, get sim() { return sim; }, get mode() { return mode; }, dial: () => dial, size };
