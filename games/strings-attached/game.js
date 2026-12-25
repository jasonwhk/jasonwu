import { W, H, parse } from './engine.js';
import { LEVELS, FREE, CHAPTERS } from './levels.js';
import { INK, WOOL, T, dot, rnd, moor, lamb, nucleon } from './art.js';
import { SCENES } from './scenes.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ALL = [...LEVELS, FREE];

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, bell: {}, sound: true, letters: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem('strings-attached') || '{}') }; } catch {}
save.at = clamp(save.at | 0, 0, ALL.length - 1);
const keep = () => { try { localStorage.setItem('strings-attached', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, noise, hum;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch {} }
function tone(f, at = 0, len = .3, type = 'triangle', vol = .14, to) { if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
function puff(len, f, vol, to = f * .2) { if (!ac || !save.sound || !noise) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random() * .4); s.stop(t + len); }
let lastBaa = 0;
function baa(id = 0, late = 0) { // a buzzing voice through a mouth-shaped filter, with a tremble
  if (!ac || !save.sound || ac.currentTime - lastBaa < .18) return; lastBaa = ac.currentTime; const t = ac.currentTime + late, f = 330 + rnd(id + 3) * 190, len = .32 + rnd(id) * .16, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), b = ac.createBiquadFilter(), v = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.05, t); o.frequency.linearRampToValueAtTime(f * .84, t + len); l.frequency.value = 17; lg.gain.value = f * .05; l.connect(lg).connect(o.frequency); b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1350, t + .09); b.frequency.linearRampToValueAtTime(1000, t + len);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.12, t + .03); v.gain.setValueAtTime(.12, t + len * .6); v.gain.linearRampToValueAtTime(0, t + len); o.connect(b).connect(v).connect(ac.destination); o.start(t); l.start(t); o.stop(t + len); l.stop(t + len);
}
function stretch(s) { if (!ac || !save.sound) return; if (!hum) { if (s < .3) return; const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; v.gain.value = 0; o.connect(v).connect(ac.destination); o.start(); hum = { o, v }; } const t = ac.currentTime; hum.o.frequency.setTargetAtTime(110 + 420 * s * s, t, .03); hum.v.gain.setTargetAtTime(s > .35 ? (s - .35) * .13 : 0, t, .03); }
const sfx = { pick: n => tone(330 + 70 * n, 0, .1, 'triangle', .12), no: () => tone(210, 0, .22, 'triangle', .14, 140), tie: () => [523, 659, 784].forEach((f, i) => tone(f, i * .06, .3, 'triangle', .13)), toss: () => { puff(.2, 700, .2, 2800); tone(260, 0, .2, 'sine', .14, 620); }, catch: () => { tone(620, 0, .12, 'sine', .18, 430); puff(.06, 1400, .15); }, snap: () => { puff(.16, 5200, .4, 500); tone(880, 0, .3, 'sawtooth', .07, 90); tone(1180, .1, .2, 'triangle', .1); tone(1480, .16, .25, 'triangle', .1); }, join: () => { tone(420, 0, .3, 'sine', .2, 1500); puff(.35, 3000, .16); }, boing: (v = 1) => tone(240, 0, .16, 'sine', .22 * v, 420), stretch };

/* ---------- State ---------- */
let L, scene, mode = 'play', over = 0, hinted = 0, noteT = 0, cost = 0, spent = 0, bits = [], losses = 0;
const cv = $('view'), g = cv.getContext('2d'), bg = document.createElement('canvas'), ballP = document.createElement('canvas'), ballN = document.createElement('canvas'), farP = document.createElement('canvas'), farN = document.createElement('canvas'); let w = 1, h = 1, D = 1, S = 40, X0 = 0, Y0 = 0;
function size() {
  const r = cv.getBoundingClientRect(); D = Math.min(3, devicePixelRatio || 1); w = Math.max(1, r.width); h = Math.max(1, r.height); cv.width = Math.round(w * D); cv.height = Math.round(h * D); S = Math.min(w / W, h / (H + .15)); X0 = (w - W * S) / 2; Y0 = Math.min(h - H * S, (h - H * S) / 2 + .1 * S); A.view = [-X0 / S, -Y0 / S, (w - X0) / S, (h - Y0) / S];
  bg.width = cv.width; bg.height = cv.height; const q = bg.getContext('2d'); q.setTransform(S * D, 0, 0, S * D, X0 * D, Y0 * D); moor(q, ...A.view, save.at, L.kind === 'hill' ? 11.3 : 1.35);
  for (const [c, p, f] of [[ballP, 1], [ballN, 0], [farP, 1, 1], [farN, 0, 1]]) { const z = Math.ceil(.62 * S * D * 2.4); c.width = c.height = z; const k = c.getContext('2d'); k.translate(z / 2, z / 2); nucleon(k, p, 0, 0, z / 2.4, .4, f); }
}
function note(t, good, sec = 0) { const n = $('note'); if (n.textContent !== t) n.textContent = t; n.className = good ? 'good' : ''; noteT = sec; }
const A = {
  view: [0, 0, W, H], clock: 0, won: false, keys: false, shift: false, down: new Set(), calm: matchMedia('(prefers-reduced-motion: reduce)').matches, el: $, wake, baa, sfx, get letters() { return save.letters; },
  note, say: t => note(t, 0, 2), text: t => { $('msg').textContent = t; }, miss: () => cost++, cost: n => { cost += n; }, time: t => { spent = t; },
  win() {
    if (mode !== 'play') return; mode = 'won'; over = 0; A.won = true; const bell = (L.clock ? spent : cost) <= L.par; save.done[save.at] = 1; if (bell) save.bell[save.at] = 1; keep(); note(bell ? 'Solved, with a golden bell!' : 'Solved!', 1); $('msg').textContent = L.fact; $('hint').disabled = true;
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .2 + i * .09, .4, 'triangle', .13)); baa(2, .75); for (let i = 0; i < 40; i++) bits.push({ x: 5 + (Math.random() - .5) * 3, y: 6, vx: (Math.random() - .5) * 13, vy: -5 - Math.random() * 7, r: .1 + Math.random() * .12, c: ['#ff4545', '#2fcf63', '#3f7bff', '#fff'][i % 4], t: 1.6, l: 1.6, fall: 14 });
  },
  lose(t) { if (mode !== 'play') return; mode = 'lost'; over = 0; losses++; note(t, 0); tone(330, .1, .25, 'triangle', .12, 247); tone(247, .35, .4, 'triangle', .12, 165); },
  spray(x, y, n, c, v = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * T, s = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: .06 + Math.random() * .09, c, t: .4 + Math.random() * .3, l: .7 }); } },
  pop(x, y, text) { bits.push({ x: clamp(x, 1.6, 8.4), y, vx: 0, vy: -.8, text, t: 1.3, l: 1.3 }); }, flash(x, y) { bits.push({ x, y, ring: 1, t: .35, l: .35 }); },
  ball(q, p, x, y, r, far) { const d = r * 2.4; q.drawImage(far ? p ? farP : farN : p ? ballP : ballN, x - d / 2, y - d / 2, d, d); },
};
function start(n) {
  if (n !== save.at || !L) { hinted = 0; losses = 0; } save.at = n; keep(); L = ALL[n]; $('name').textContent = L.free ? L.t : `${n + 1}. ${L.t}`; $('msg').textContent = L.say; $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('hint').disabled = !!L.free; $('glue').hidden = L.kind !== 'glue'; $('hill').hidden = L.kind !== 'hill'; $('next').hidden = true; note(''); stretch(0);
  mode = 'play'; over = cost = spent = 0; bits = []; A.won = false; scene = SCENES[L.kind](L, A); size();
}

/* ---------- Input ---------- */
const world = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - X0) / S, (e.clientY - r.top - Y0) / S]; }; let finger = null;
cv.onpointerdown = e => { if (finger !== null || e.button > 0) return; wake(); A.keys = false; cv.classList.remove('kb'); if (mode !== 'play') return; e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch {} finger = e.pointerId; scene.down(...world(e)); };
cv.onpointermove = e => { if (e.pointerId === finger) for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) scene.move(...world(p)); };
cv.onpointerup = e => { if (e.pointerId !== finger) return; finger = null; scene.up(); }; cv.onpointercancel = e => { if (e.pointerId !== finger) return; finger = null; scene.cancel(); };
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
onkeydown = e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key === ' ' ? 'enter' : e.key.toLowerCase(); A.shift = e.shiftKey; if (k === 'r') return $('reset').click(); if (e.target.closest?.('button, a, input')) return;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'enter'].includes(k)) { e.preventDefault(); wake(); A.keys = true; cv.classList.add('kb'); A.down.add(k); if (k === 'enter' && !$('next').hidden) return $('next').click(); if (mode === 'play' && !(k === 'enter' && e.repeat)) scene.key(k); }
};
onkeyup = e => { A.shift = e.shiftKey; A.down.delete(e.key === ' ' ? 'enter' : e.key.toLowerCase()); if (mode === 'play') scene.steer?.(); }; cv.onblur = () => { A.down.clear(); cv.classList.remove('kb'); };

/* ---------- Buttons and dialogs ---------- */
$('reset').onclick = () => { wake(); start(save.at); }; $('next').onclick = () => { wake(); start(Math.min(ALL.length - 1, save.at + 1)); cv.focus({ preventScroll: true }); };
$('hint').onclick = () => { wake(); if (mode !== 'play') return; if (!hinted) { hinted = 1; $('msg').textContent = L.hint; $('hint').textContent = 'Show me'; } else scene.show(); };
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { stretch(0); save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); baa(1); } };
const TICK = '<svg viewBox="0 0 22 22" role="img" aria-label="Solved"><circle cx="11" cy="11" r="11" fill="#13984f"/><path d="M6 11.5l3.5 3.5L16 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', BELL = n => `<svg class="${n ? '' : 'no'}" viewBox="0 0 22 22" role="img" aria-label="${n ? 'Golden bell' : 'No golden bell yet'}"><path d="M11 1a2 2 0 0 1 2 2c3 1 5 4 5 8l2 5H2l2-5c0-4 2-7 5-8a2 2 0 0 1 2-2zM8 18h6a3 3 0 0 1-6 0z" fill="${n ? '#f29a00' : 'currentColor'}"/></svg>`;
$('levelsB').onclick = () => { let ch = -1; $('list').innerHTML = ALL.map((q, i) => (q.free ? '<h3>And then</h3>' : q.ch !== ch ? `<h3>${CHAPTERS[ch = q.ch]}</h3>` : '') + `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${q.free ? '' : i + 1}</span><span>${q.t}</span><span>${!q.free && save.done[i] ? TICK : ''}</span><span>${q.free ? '' : BELL(save.bell[i])}</span></button>`).join(''); $('levels').showModal(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } };
function who() { const c = $('who'), q = c.getContext('2d'), cw = c.clientWidth, z = Math.min(cw / 9, 44); c.width = cw * D; c.height = c.clientHeight * D; q.setTransform(z * D, 0, 0, z * D, c.width / 2, 62 * D); [['ru', -3, 'Up quark'], ['gd', 0, 'Down quark'], ['~ru', 3, 'Antiquark']].forEach(([s, x, t]) => { lamb(q, parse(s)[0], x, 0, 1.02, { letters: save.letters, t: 1 }); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `600 ${16 / z}px Gabarito, sans-serif`; q.fillText(t, x, 1.75); }); $('letters').setAttribute('aria-pressed', save.letters); $('letters').textContent = save.letters ? 'Hide letters on the wool' : 'Show letters on the wool'; }
$('helpB').onclick = () => { $('help').showModal(); who(); $('help').scrollTop = 0; }; $('letters').onclick = () => { save.letters = !save.letters; keep(); who(); };
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; });

/* ---------- The loop ---------- */
function advance(dt) {
  A.clock += dt; if (noteT > 0 && (noteT -= dt) <= 0 && mode === 'play') note(''); for (const b of bits) { b.t -= dt; b.x += (b.vx || 0) * dt; b.y += (b.vy || 0) * dt; if (b.fall) b.vy += b.fall * dt; else if (!b.text && !b.ring) { b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; } } bits = bits.filter(b => b.t > 0);
  if (!document.querySelector('dialog[open]')) scene.step(dt); if (mode === 'play') return; over += dt;
  if (mode === 'won' && over > .9 && $('next').hidden) { $('next').hidden = false; $('next').textContent = save.at === LEVELS.length - 1 ? 'To the open moor' : 'Next level'; } if (mode === 'lost' && over > 2) { const n = losses; start(save.at); if (n >= 3 && !hinted) note('Stuck? Tap Hint', 0, 3); }
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(S * D, 0, 0, S * D, X0 * D, Y0 * D); g.lineCap = g.lineJoin = 'round'; scene.draw(g);
  for (const b of bits) { const k = b.t / b.l; if (b.ring) { dot(g, b.x, b.y, 2.4 * (1 - k) + .3); g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = .5 * k; g.stroke(); } else if (b.text) { g.globalAlpha = Math.min(1, k * 2.5); g.font = '700 .72px DynaPuff, sans-serif'; g.textAlign = 'center'; g.strokeStyle = INK; g.lineWidth = .24; g.strokeText(b.text, b.x, b.y); g.fillStyle = WOOL; g.fillText(b.text, b.x, b.y); g.globalAlpha = 1; } else { g.globalAlpha = Math.min(1, k * 2); dot(g, b.x, b.y, b.r); g.fillStyle = b.c; g.fill(); g.globalAlpha = 1; } }
}
let last = 0; function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; advance(dt); draw(); requestAnimationFrame(frame); }
sound(); start(save.at); new ResizeObserver(size).observe(cv); document.fonts?.ready.then(size); document.addEventListener('visibilitychange', () => { if (document.hidden) { stretch(0); ac?.suspend(); } else if (save.sound) ac?.resume(); });
if (location.hash === '#test') window.game = { get scene() { return scene; }, get mode() { return mode; }, get cost() { return cost; }, start, at: (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + X0 + x * S, r.top + Y0 + y * S]; }, solved: () => save };
requestAnimationFrame(frame);
