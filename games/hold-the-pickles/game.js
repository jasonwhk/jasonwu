import { world, start, step, cars, DT } from './engine.js';
import { LEVELS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, EXTRA = 10000;

/* ---------- What is remembered on this device ---------- */
let save = { open: 1, best: 0, tops: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('hold-the-pickles') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('hold-the-pickles', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac;
function audio() { if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
function note(f, at = 0, len = .12, vol = .12, type = 'square', to) { if (!ac || !save.sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .03); }
const tune = (list, gap, vol = .09, type) => list.forEach((f, i) => f && note(f, i * gap, gap * 1.3, vol, type));
const SOUNDS = {
  jump: () => note(240, 0, .2, .08, 'square', 620), land: () => note(120, 0, .06, .1, 'triangle'), over: () => { note(880, 0, .08, .07); note(1320, .07, .14, .07); }, treat: () => tune([784, 988, 1318], .07), pick: () => { note(300, 0, .12, .1, 'square', 1500); note(1568, .1, .2, .06); },
  smash: () => { note(180, 0, .16, .16, 'sawtooth', 50); note(700, .05, .12, .06); }, pin: () => tune([523, 659, 784, 1046], .06), throw: () => note(95, 0, .22, .16, 'sawtooth', 60), thud: () => note(75, 0, .09, .14, 'triangle'), fry: () => note(1400, 0, .4, .05, 'sawtooth', 200), boing: () => note(200, 0, .1, .04, 'sine', 420),
  die: () => { note(700, 0, .7, .1, 'square', 90); tune([0, 0, 0, 0, 0, 0, 196, 0, 147], .1, .1, 'triangle'); }, won: () => tune([523, 523, 659, 784, 659, 784, 1046], .1), life: () => tune([784, 1046, 1318, 1568, 2093], .08, .08),
};
/* A walking bass while you climb, and something faster while the pin is swinging. */
const BASS = [131, 0, 196, 0, 220, 0, 196, 165, 175, 0, 220, 0, 262, 247, 220, 196], HURRY = [262, 330, 392, 330, 294, 370, 440, 370]; let beat = 0, nextBeat = 0;
function music(dt) { nextBeat -= dt; if (nextBeat > 0) return; const pin = s.h.pin > 0; nextBeat += pin ? .11 : .19; if (nextBeat < 0) nextBeat = 0; const f = pin ? HURRY[beat % 8] : BASS[beat % 16]; beat++; if (f) note(f, 0, pin ? .1 : .17, pin ? .05 : .1, pin ? 'square' : 'triangle'); }

/* ---------- One go at a stage ---------- */
let typing = false; addEventListener('keydown', () => { typing = true; }, true); addEventListener('pointerdown', () => { typing = false; }, true);
let n = 0, shift = 0, w, s, mode = 'ready', lives = 3, total = 0, seeds = 1, over = 0, pops = [], bits = [], outAt = [], hot = 0, clock = 0, thrownAt = -9, given = 0;
function open(i, fresh, seed = (Date.now() & 0xffff) + seeds++) {
  n = i; w = world(LEVELS[n]); s = start(w, shift, seed); pops = []; bits = []; outAt = []; over = 0; thrownAt = -9; hot = 0; if (fresh) { lives = 3; total = 0; given = 0; }
  paint(); hud();
}
function card(title, text, go, more = true) { $('name').textContent = title; $('msg').textContent = text; $('go').textContent = go; $('more').hidden = !more; $('card').classList.remove('away'); letGo(); if (typing) $('go').focus({ preventScroll: true }); }
const stageName = () => `${n + 1}. ${LEVELS[n].t}`;
function ready() { mode = 'ready'; card(stageName(), (n === 0 && shift === 0 ? 'Bruce the moose has stolen table nine’s sandwich. ' : shift && n === 0 ? `Shift ${shift + 1}. Everything is a bit faster now. ` : '') + LEVELS[n].say, 'Start'); }
function play() { audio(); mode = 'play'; $('card').classList.add('away'); document.activeElement?.blur?.(); then = 0; nextBeat = 0; beat = 0; }
function pause() { if (mode !== 'play') return; mode = 'pause'; card('Paused', stageName(), 'Carry on'); }
$('go').onclick = () => {
  if (mode === 'ready' || mode === 'pause') play(); else if (mode === 'lost') { open(n); play(); } else if (mode === 'out') { open(n, true); play(); }
  else if (mode === 'won') { if (n === LEVELS.length - 1) { shift++; open(0); } else open(n + 1); ready(); }
};
function finish() {
  const now = total + s.score;
  if (s.over === 'won') {
    total = now + s.bonus; extra(total); save.tops[n] = Math.max(save.tops[n] || 0, s.score + s.bonus); save.open = Math.max(save.open, Math.min(LEVELS.length, n + 2)); record(); mode = 'won'; hud(true);
    if (n === LEVELS.length - 1) card('Lunch is served', `Bruce says sorry and shares the sandwich. You have ${total.toLocaleString('en')} points.`, 'Start a faster shift'); else card(['Got it! Oh no', 'So close', 'He’s off again', 'Slippery moose', 'Up to the roof'][n], `Bruce grabbed the sandwich and climbed on. Bonus ${s.bonus.toLocaleString('en')}.`, 'Next stage', false);
  } else {
    total = now; record(); const WHY = { barrel: 'Flattened by pickles', bowl: 'Soup’s up', chili: 'Too spicy', bagel: 'Beaned by a bagel', ham: 'Hit by a ham', fell: 'That was a long way down', pit: 'Down the shaft' }[s.why];
    if (lives > 0) { mode = 'lost'; card(WHY, lives === 1 ? 'You have one life left.' : `You have ${lives} lives left.`, 'Try again', false); } else { mode = 'out'; card('Kitchen closed', `You scored ${total.toLocaleString('en')}. ${total >= save.best && total ? 'That is your best so far.' : `Your best is ${save.best.toLocaleString('en')}.`}`, `Play stage ${n + 1} again`); }
  }
}
function record() { if (total > save.best) save.best = total; keep(); }
function extra(points) { if (points >= (given + 1) * EXTRA) { given++; lives++; SOUNDS.life(); pops.push({ x: s.h.x, y: s.h.y - 32, text: 'Extra life', l: 0 }); } }
const HAT = '<svg viewBox="0 0 24 18"><path d="M2 16h20l-3-14q-7 5-14 0z" fill="#fffdf4"/><path d="M3 12.5h18" stroke="#e8432e" stroke-width="3"/></svg>'; let shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud(done) { put('score', (total + (done ? 0 : s.score)).toLocaleString('en')); put('bonus', s.bonus); if (shown.lives !== lives) { shown.lives = lives; $('lives').innerHTML = lives > 4 ? `${HAT}<b>${lives}</b>` : HAT.repeat(lives); $('lives').setAttribute('aria-label', `${lives} ${lives === 1 ? 'life' : 'lives'}`); } }

/* ---------- Pad and keys ---------- */
const pad = { x: 0, y: 0, jump: false }, keys = {}; let thumb = null, hop = false;
function slide(e) {
  const r = $('pad').getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width * 2, y = (e.clientY - r.top - r.height / 2) / r.height * 2 * .75, d = Math.hypot(x, y); pad.x = pad.y = 0;
  if (d > .16) { if (Math.abs(x) > Math.abs(y) * .55) pad.x = Math.sign(x); if (Math.abs(y) > Math.abs(x) * .8) pad.y = Math.sign(y); } arrows();
}
function arrows() { for (const p of document.querySelectorAll('#pad [data-d]')) p.classList.toggle('on', { left: pad.x < 0, right: pad.x > 0, up: pad.y < 0, down: pad.y > 0 }[p.dataset.d]); }
$('pad').addEventListener('pointerdown', e => { e.preventDefault(); audio(); thumb = e.pointerId; try { $('pad').setPointerCapture(thumb); } catch {} slide(e); });
$('pad').addEventListener('pointermove', e => { if (e.pointerId === thumb) slide(e); });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pad').addEventListener(k, e => { if (e.pointerId === thumb) { thumb = null; pad.x = pad.y = 0; arrows(); } });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); audio(); hop = true; $('jump').classList.add('on'); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(k, () => $('jump').classList.remove('on'));
$('jump').onclick = e => { if (e.detail === 0) hop = true; };
for (const id of ['controls', 'view']) $(id).oncontextmenu = e => e.preventDefault(); for (const id of ['controls', 'stage']) $(id).addEventListener('touchstart', e => { if (!e.target.closest('button') || e.target.closest('#jump')) e.preventDefault(); }, { passive: false });
const NAMES = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' }, dir = () => { const x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); return [x || pad.x, y || pad.y]; };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'p' || k === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause' && k === 'p') play(); return; } if (mode !== 'play') return;
  if (NAMES[k]) { keys[NAMES[k]] = true; e.preventDefault(); } if (k === ' ') { if (!e.repeat) hop = true; e.preventDefault(); }
});
addEventListener('keyup', e => { const k = NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) keys[k] = false; });
function letGo() { for (const k in keys) keys[k] = false; pad.x = pad.y = 0; hop = false; thumb = null; arrows(); }
addEventListener('blur', () => { letGo(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend(); } else if (ac) ac.resume(); });

/* ---------- Painting ---------- */
const view = $('view'), c = view.getContext('2d'), still = document.createElement('canvas'); let W = 0, H = 0, dpr = 1, z = 1, ox = 0, oy = 0, V = { l: 0, t: 0, r: 224, b: 256 };
const TOP = 16; /* nothing happens above this line, so that it can be cut off on small screens */
function measure() { const r = $('stage').getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 3); view.width = still.width = Math.round(W * dpr); view.height = still.height = Math.round(H * dpr); z = Math.min(W / 224, H / (252 - TOP)); ox = (W - 224 * z) / 2; oy = H - 252 * z; V = { l: -ox / z, t: -oy / z, r: (W - ox) / z, b: (H - oy) / z }; paint(); }
const place = q => q.setTransform(z * dpr, 0, 0, z * dpr, ox * dpr, oy * dpr);
function paint() {
  if (!W || !w) return; const q = still.getContext('2d'), L = LEVELS[n]; place(q); q.lineCap = 'butt'; q.lineJoin = 'round'; art.backdrop(q, L.look, V); $('stage').style.background = art.LOOKS[L.look].sky;
  for (const l of w.lifts) art.shaft(q, l, V); for (const l of w.ladders) art.ladder(q, l); w.plats.forEach((p, i) => art.plat(q, p, L.look, i, L)); if (L.look === 'night') art.sandwichSides(q, L);
}
function pose() { if (s.over === 'won') return w.goal ? 'throw' : 'fall'; if (!LEVELS[n].throws) return 'sit'; return s.next - s.t < .5 ? 'grab' : s.t - thrownAt < .35 ? 'throw' : 'sit'; }
function draw() {
  const t = s.t, h = s.h, L = LEVELS[n], q = calm ? 0 : clock, end = s.over === 'won' && !w.goal; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still, 0, 0); place(c); c.lineCap = c.lineJoin = 'round';
  for (const p of w.plats) if (p.belt) art.belt(c, p, t); if (w.lifts.length) { c.save(); c.beginPath(); c.rect(V.l, w.lifts[0].top - 8, V.r - V.l, V.b); c.clip(); for (const k of cars(w, t)) art.car(c, k); c.restore(); }
  if (w.fryer) art.fryer(c, w.fryer.x, w.fryer.y, q, hot > 0);
  for (const p of w.plats) if (p.pick !== undefined) { const x = (p.x0 + p.x1) / 2, a = s.out[p.pick] ? Math.min(1, (clock - (outAt[p.pick] ?? clock)) * 2.2) : 0; if (a < 1) art.pick(c, x, p.y0, a); if (s.out[p.pick]) { c.fillStyle = art.LOOKS.night.sky; c.fillRect(p.x0, p.y0 - .8, 10, 13); c.strokeStyle = art.INK; c.lineWidth = 1.1; c.beginPath(); for (const e of [p.x0, p.x1]) { c.moveTo(e, p.y0); c.lineTo(e, p.y0 + 9.5); } c.stroke(); } }
  w.treats.forEach((k, i) => { if (s.treats[i]) art.treat(c, k, q); }); w.pins.forEach((k, i) => { if (s.pins[i]) art.rollingPin(c, k.x, k.y - 18, Math.sin(q * 3) * .15 - .4); });
  const got = s.over === 'won' && w.goal, up = got ? Math.max(0, over - .5) * 75 : 0, m = w.moose, fall = end ? Math.min(1, over * .8) : 0;
  if (w.goal && !got) art.sandwich(c, w.goal.x, w.goal.y); 
  if (!w.goal) art.sandwich(c, m.x + 34, m.y + (end ? fall * fall * (244 - m.y) : 0), .9);
  art.moose(c, m.x, m.y - up + (end ? fall * fall * (244 - m.y) : 0), got ? Math.sign(w.goal.x - m.x) : m.face, q, end && fall === 1 ? 'share' : pose(), L.throws?.what); if (got) art.sandwich(c, over < .5 ? w.goal.x + (m.x - w.goal.x) * over * 2 : m.x, (over < .5 ? w.goal.y + (m.y - 34 - w.goal.y) * over * 2 : m.y - 34 - up) - 14 * Math.min(1, over * 2));
  for (const k of w.hams) art.hang(c, k, t); if (s.over !== 'won') for (const f of s.foes) art.foe(c, f, q, h.pin > 0 && (h.pin > 2 || q % .3 > .15));
  const stands = h.on >= 0 || h.car >= 0; art.olive(c, h, s.over === 'lost' ? 'lost' : s.over === 'won' ? (w.goal && over > .5 ? 'stand' : 'cheer') : h.ladder >= 0 ? 'climb' : !stands ? 'jump' : Math.abs(h.vx) > 6 ? 'walk' : 'stand', s.over ? over : clock);
  if (s.over === 'lost') for (let i = 0; i < 4; i++) { const a = over * 4 + i * Math.PI / 2; art.star(c, h.x + Math.cos(a) * 12, h.y - 14 + Math.sin(a) * 4, 2.6, '#ffd23c'); }
  for (const b of bits) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.col; c.fillRect(-b.r, -b.r / 2, b.r * 2, b.r); c.strokeStyle = art.INK; c.lineWidth = .7; c.strokeRect(-b.r, -b.r / 2, b.r * 2, b.r); c.restore(); }
  c.font = '800 10px Gabarito, sans-serif'; c.textAlign = 'center'; for (const p of pops) { c.globalAlpha = Math.min(1, 3 - p.l * 3); c.lineWidth = 3; c.strokeStyle = art.INK; const x = clamp(p.x, 16, 208), y = Math.max(TOP + 12, p.y - p.l * 12); c.strokeText(p.text, x, y); c.fillStyle = '#fff'; c.fillText(p.text, x, y); } c.globalAlpha = 1;
}

/* ---------- Clock ---------- */
const CRUMBS = { barrel: ['#3fae49', '#ffd23c', '#c5ec5b'], bowl: ['#fffdf4', '#ff6a2b'], bagel: ['#d98a2b', '#fff0c2'], chili: ['#f0302b', '#3fae49'] }, SOFT = ['thud', 'boing'];
function tell([what, x, y, pts, kind]) {
  if (!SOFT.includes(what) || y > s.h.y - 90) SOUNDS[what]?.(); if (pts) pops.push({ x, y, text: String(pts), l: 0 }); if (what === 'throw') thrownAt = s.t; if (what === 'fry') hot = 1;
  if (what === 'die') { lives--; navigator.vibrate?.(60); } if (what === 'pick') w.plats.forEach(p => { if (p.pick !== undefined && s.out[p.pick]) outAt[p.pick] ??= clock; });
  if (what === 'smash') for (let i = 0; i < 9; i++) bits.push({ x, y, vx: (Math.random() - .5) * 130, vy: -40 - Math.random() * 90, a: Math.random() * 6, r: 1.2 + Math.random() * 1.8, col: CRUMBS[kind][i % CRUMBS[kind].length], l: 0 });
}
function run() { const [x, y] = dir(); step(s, { x, y, jump: hop }); hop = false; if (s.events.length) s.events.splice(0).forEach(tell); }
let then = 0, acc = 0;
function frame(now) {
  const dt = then ? Math.min(.05, (now - then) / 1000) : 0; then = now;
  if (!document.querySelector('dialog[open]') && mode !== 'pause') {
    clock += dt; hot = Math.max(0, hot - dt);
    if (mode === 'play') { acc += dt; while (acc >= DT) { acc -= DT; if (!s.over) run(); } if (s.over) { over += dt; if (over > (s.over === 'won' ? 1.9 : 1.3)) finish(); } else { music(dt); extra(total + s.score); } hud(s.over && mode !== 'play'); } else if (s.over) over += dt;
    for (const p of pops) p.l += dt; pops = pops.filter(p => p.l < 1); for (const b of bits) { b.l += dt; b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += 6 * dt; } bits = bits.filter(b => b.l < 1.2);
  }
  if (W) draw(); requestAnimationFrame(frame);
}

/* ---------- Buttons and dialogs ---------- */
$('pause').onclick = pause;
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); audio(); }; soundLabel();
$('levelsB').onclick = () => { $('list').innerHTML = LEVELS.map((l, i) => `<button data-n="${i}" ${i < save.open ? '' : 'disabled'}><span>${i + 1}. ${l.t}</span><small>${i < save.open ? (save.tops[i] ? save.tops[i].toLocaleString('en') : '') : 'Not reached yet'}</small></button>`).join(''); $('best').textContent = save.best ? `Your best score is ${save.best.toLocaleString('en')}. Picking a stage starts a new game there.` : 'Picking a stage starts a new game there.'; $('levels').showModal(); };
$('list').onclick = e => { const b = e.target.closest('[data-n]'); if (b && !b.disabled) { $('levels').close(); shift = 0; open(+b.dataset.n, true); ready(); } };
$('helpB').onclick = () => $('help').showModal();
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
new ResizeObserver(measure).observe($('stage')); document.fonts?.ready.then(paint);

open(0, true); measure(); ready(); requestAnimationFrame(frame);
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { open, ready, play, draw, step: run, pad, get s() { return s; }, get w() { return w; }, get mode() { return mode; }, hop() { hop = true; }, set shift(v) { shift = v; } };
