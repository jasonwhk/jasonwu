import { LEVELS, CHAPTERS } from './levels.js';
import { MODES } from './modes.js';
import { C, place, disc, flamingo, quark, kingfisher, gnat, hippo, words } from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), W = 360; let H = 400;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('weak-at-the-knees') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('weak-at-the-knees', JSON.stringify(save)); } catch {} };

/* ---------- Level ---------- */
let L, mode, state, round, clean, now = 0, confetti = [];
const rounds = () => Array.isArray(L.rounds) ? L.rounds.length : L.rounds || L.orders?.length || 1;
const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const api = {
  say, state: () => state, round: () => round, sound: k => SOUNDS[k]?.(), refresh: rebuild => { rebuild ? knobs(true) : knobs(); buttons(); },
  next(good) { if (state !== 'play') return; clean &&= good; if (round + 1 >= rounds()) return api.win(clean); round++; mode.set(round); say(L.say[round] ?? L.say[0]); mark(); knobs(true); buttons(); },
  win(star) { if (state !== 'play') return; state = 'won'; save.done[save.at] = Math.max(save.done[save.at] || 0, star ? 2 : 1); keep(); say(L.fact); mark(star); knobs(true); buttons(); SOUNDS.win(); if (!calm) for (let i = 0; i < 36; i++) confetti.push({ x: 180, y: 210, vx: (Math.random() - .5) * 460, vy: -Math.random() * 460, a: Math.random() * 6, t: 1.7, c: [C.pink, C.white, C.yellow, C.rose][i % 4] }); },
  lose(t) { if (state !== 'play') return; state = 'lost'; say(t); knobs(true); buttons(); SOUNDS.no(); },
};
function open(n) { save.at = clamp(n | 0, 0, LEVELS.length - 1); keep(); L = LEVELS[save.at]; $('name').textContent = `${save.at + 1}. ${L.t}`; begin(); measure(); }
function begin() { state = 'play'; round = 0; clean = true; confetti = []; mode = MODES[L.kind](L, api); H = mode.h || 400; mode.set(0); say(L.say[0]); mark(); knobs(true); buttons(); }
const mark = star => { $('star').textContent = state === 'won' ? star ? '★' : '' : rounds() > 1 ? `${round + 1} of ${rounds()}` : save.done[save.at] > 1 ? '★' : ''; };
function buttons() {
  const b = $('main'), m = state === 'won' ? { t: save.at + 1 < LEVELS.length ? 'Next level' : 'Back to level 1' } : state === 'lost' ? { t: 'Try again' } : mode?.main?.();
  b.hidden = !m; if (m) { if (b.textContent !== m.t) b.textContent = m.t; b.disabled = !!m.off; } b.classList.toggle('next', state === 'won'); $('hint').hidden = state === 'won'; $('again').hidden = state !== 'play';
}
let made = [];
function knobs(fresh) {
  const list = state === 'play' ? mode?.knobs?.() || [] : [];
  if (fresh || list.length !== made.length) {
    $('knobs').textContent = ''; made = list.map(k => {
      if (k.type === 'range') { const l = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'), o = document.createElement('output'); s.textContent = k.label; Object.assign(i, { type: 'range', min: k.min, max: k.max, step: k.step }); i.value = k.val; l.append(s, i, o); $('knobs').append(l); const show = () => { o.textContent = k.fmt(); i.setAttribute('aria-valuetext', o.textContent); }; i.oninput = () => { k.on(+i.value); show(); }; show(); return { i }; }
      const d = document.createElement('div'); d.className = 'btns'; d.style.gridTemplateColumns = `repeat(${k.cols}, 1fr)`; $('knobs').append(d); return { b: k.items.map((q, n) => { const b = document.createElement('button'); b.textContent = q.t; b.dataset.key = q.key; b.onclick = () => { audio(); mode.knobs?.()[0].items[n].fn(); }; if (k.items.length % k.cols && !n) b.style.gridColumn = `span ${k.cols}`; d.append(b); return b; }) };
    });
  }
  list.forEach((k, n) => k.items?.forEach((q, i) => { const b = made[n]?.b?.[i]; if (b) b.disabled = !!q.off; }));
}
$('main').onclick = () => { audio(); if (state === 'won') return open((save.at + 1) % LEVELS.length); if (state === 'lost') return begin(); mode.act?.(); };
$('hint').onclick = () => { if (state === 'lost') begin(); say(L.hint); };
$('again').onclick = () => { if (mode.again) mode.again(); else begin(); };

/* ---------- Fingers on the picture ---------- */
const stage = $('stage'), view = $('view'), g = view.getContext('2d'); let at = { x: 0, y: 0, s: 1 }, back = document.createElement('canvas'), dpr = 1, finger = null, cursor = null;
const spot = e => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left - at.x) / at.s, y: (e.clientY - r.top - at.y) / at.s }; };
stage.addEventListener('pointerdown', e => { if (finger !== null || (e.pointerType === 'mouse' && e.button)) return; audio(); cursor = null; finger = e.pointerId; try { stage.setPointerCapture(finger); } catch {} if (state === 'play') mode.down?.(spot(e)); });
stage.addEventListener('pointermove', e => { if (e.pointerId === finger && state === 'play') mode.move?.(spot(e)); });
for (const k of ['pointerup', 'pointercancel']) stage.addEventListener(k, e => { if (e.pointerId !== finger) return; finger = null; mode.up?.(spot(e)); });
stage.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (stage.contains(e.target)) e.preventDefault(); }, { passive: false });
const keys = {}; stage.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); keys[e.key] = 1; cursor ||= { x: 180, y: 200 }; } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; audio(); cursor ||= { x: 180, y: 200 }; cursor.held = true; if (state === 'play') mode.down?.({ ...cursor }); } });
stage.addEventListener('keyup', e => { delete keys[e.key]; if ((e.key === ' ' || e.key === 'Enter') && cursor?.held) { cursor.held = false; mode.up?.({ ...cursor }); } }); stage.addEventListener('blur', () => { for (const k in keys) delete keys[k]; if (cursor?.held) mode.up?.({ ...cursor }); cursor = null; });
function drive(dt) { if (!cursor) return; const x = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0), y = (keys.ArrowDown || 0) - (keys.ArrowUp || 0); if (!x && !y) return; cursor.x = clamp(cursor.x + x * 190 * dt, 0, W); cursor.y = clamp(cursor.y + y * 190 * dt, 0, H); if (cursor.held && state === 'play') mode.move?.({ ...cursor }); }

/* ---------- Dialogs ---------- */
$('levelsB').onclick = () => { $('list').innerHTML = CHAPTERS.map((c, i) => `<h3>${c}</h3><div>${LEVELS.map((l, n) => l.ch === i ? `<button data-n="${n}" class="${save.done[n] ? 'done' : ''}${save.done[n] > 1 ? ' star' : ''}" aria-label="Level ${n + 1}, ${l.t}${save.done[n] ? ', done' : ''}${save.done[n] > 1 ? ' with a star' : ''}"${n === save.at ? ' aria-current="true"' : ''}>${n + 1}</button>` : '').join('')}</div>`).join(''); $('levels').showModal(); };
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.n); } };
const LEGEND = [
  ['Pink bird: a proton. Two up quarks and one down quark.', q => flamingo(q, 27, 53, .43, { quarks: [1, 1, 0] })], ['Grey bird: a neutron. One up quark and two down quarks. It weighs slightly more.', q => flamingo(q, 27, 53, .43, { pink: 0, quarks: [1, 0, 0] })],
  ['Quarks: up ▲ has charge +2/3, down ▼ has −1/3.', q => { quark(q, 17, 28, 12, 1); quark(q, 40, 28, 12, 0); }], ['Blue kingfisher: an electron, charge −1.', q => kingfisher(q, 27, 28, 1, 'e', .04)], ['Orange kingfisher: a positron, its twin with charge +1.', q => kingfisher(q, 27, 28, 1, 'p', .04)],
  ['White gnat: a neutrino. No charge, almost no weight, and it hits almost nothing.', q => gnat(q, 28, 30, 1.7)], ['Purple gnat: an antineutrino, its twin.', q => gnat(q, 28, 30, 1.7, 0, true)], ['Hippo: the W, the heavy messenger of the weak force.', q => hippo(q, 28, 30, .56)],
];
$('helpB').onclick = () => { if (!$('legend').children.length) for (const [t, paint] of LEGEND) { const li = document.createElement('li'), c = document.createElement('canvas'), p = document.createElement('span'); c.width = c.height = 168; c.setAttribute('aria-hidden', 'true'); p.textContent = t; li.append(c, p); $('legend').append(li); const q = c.getContext('2d'); q.scale(3, 3); paint(q); } $('help').showModal(); };
document.querySelectorAll('.close').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* ---------- Sound ---------- */
let ctx; function audio() { if (!save.sound) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {} }
function note(f, d = .12, vol = .12, type = 'triangle', wait = 0, to = f) { if (!ctx || !save.sound || ctx.state !== 'running') return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d + .02); }
const SOUNDS = {
  tick: () => note(740, .09), tock: () => note(440, .09), no: () => { note(190, .16, .16, 'sawtooth', 0, 140); note(150, .2, .14, 'sawtooth', .14, 105); }, good: () => { note(587, .14); note(880, .24, .12, 'triangle', .1); },
  turn: () => { note(110, .3, .22, 'sine', 0, 70); note(330, .3, .08, 'triangle', .05, 660); }, fly: () => { note(1180, .09, .06, 'sine', 0, 1760); note(1400, .1, .06, 'sine', .09, 2100); }, big: () => { note(90, .7, .3, 'sine', 0, 40); [523, 659, 784].forEach((f, i) => note(f, .5, .1, 'triangle', i * .06)); }, win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .5, .1, 'triangle', .1 + i * .09)),
};
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); SOUNDS.tick(); } };
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend().catch(() => {}) : save.sound && ctx.resume().catch(() => {}); });

/* ---------- Drawing ---------- */
function measure() {
  const r = stage.getBoundingClientRect(); if (!r.width || !L) return; dpr = Math.min(2.5, devicePixelRatio || 1); view.width = Math.round(r.width * dpr); view.height = Math.round(r.height * dpr); const k = Math.min(r.width / W, r.height / H); at = { s: k, x: (r.width - W * k) / 2, y: (r.height - H * k) / 2 };
  back.width = view.width; back.height = view.height; const b = back.getContext('2d'); b.setTransform(k * dpr, 0, 0, k * dpr, at.x * dpr, at.y * dpr); place(b, L.place, -at.x / k, -at.y / k, W + at.x / k, H + at.y / k);
}
function paint() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); const k = at.s * dpr; g.setTransform(k, 0, 0, k, at.x * dpr, at.y * dpr); mode.draw(g, calm ? Math.floor(now * 2) / 2 : now);
  for (const q of confetti) { g.save(); g.globalAlpha = clamp(q.t, 0, 1); g.translate(q.x, q.y); g.rotate(q.a + now * 4); g.fillStyle = q.c; g.beginPath(); g.ellipse(0, 0, 10, 4, 0, 0, 7); g.fill(); g.restore(); }
  if (cursor) { g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.arc(cursor.x, cursor.y, cursor.held ? 9 : 14, 0, 7); g.stroke(); g.strokeStyle = C.yellow; g.lineWidth = 2.5; g.stroke(); }
}

/* ---------- Clock ---------- */
let then = 0;
function advance(dt) { if (!document.querySelector('dialog[open]')) { now += dt; drive(dt); mode.tick?.(dt); for (const q of confetti) { q.t -= dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } confetti = confetti.filter(q => q.t > 0); } paint(); }
function frame(t) { const dt = Math.min(.05, (t - then) / 1000 || 0); then = t; if (!self.__hold) advance(dt); requestAnimationFrame(frame); }
soundLabel(); const asked = +new URLSearchParams(location.search).get('level'); open(asked ? asked - 1 : save.at); new ResizeObserver(() => { measure(); paint(); }).observe(stage);
for (const f of ['800 20px "Sansita Swashed"', '700 16px Sansita', '400 16px Sansita']) document.fonts?.load(f).catch(() => {});
self.game = { get mode() { return mode; }, get L() { return L; }, get state() { return state; }, get round() { return round; }, get at() { return at; }, open, advance };
requestAnimationFrame(frame);
