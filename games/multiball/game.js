import { Table, DT, W, H, SIZE, need, band } from './engine.js';
import { LEVELS, FREE, CHAPTERS } from './levels.js';
import { C, field, walls, piece, ball, rod, cloud, launcher, lights, reels, words, strip } from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('multiball') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('multiball', JSON.stringify(save)); } catch {} };

/* ---------- Level ---------- */
const LAST = LEVELS.length; let L, s, state, aim, used, log, logAt, shown = 0, now = 0, picked = -1, ghost = false, sparks = [], half1 = 0, tiltAt = 0;
function open(n) { save.at = clamp(n | 0, 0, LAST); keep(); L = LEVELS[save.at] || FREE; s = new Table(L); $('name').textContent = L.free ? L.t : `${save.at + 1}. ${L.t}`; ghost = false; picked = -1; aim = L.aim || (L.goal === 5 ? -1.75 : -Math.PI / 2); begin(); measure(); }
function begin() {
  s.reset(); s.rods.forEach((q, i) => { q.y = q.want = L.rods[i].y; }); for (const p of s.p) p.full = L.charge;
  if (L.kind === 'fake') { s.atoms = []; L.left.forEach((left, i) => { const order = Array.from({ length: 60 }, (_, n) => n).sort((a, b) => (a * 37 + i * 11) % 60 - (b * 37 + i * 11) % 60); for (let n = 0; n < 60; n++) s.atoms.push({ k: 0, x: 45 + (n % 12) * 24.5, y: 60 + i * 130 + Math.floor(n / 12) * 17, on: order[n] < left }); }); }
  state = 'play'; used = 0; log = []; logAt = -1; half1 = 0; sparks = []; held.clear(); tell(L.say); star(); buttons();
}
const tell = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const star = t => { $('star').textContent = t ?? (save.done[save.at] > 1 ? '★' : ''); };
function buttons() {
  const b = $('main'); let t, off = false;
  if (state === 'won') t = save.at + 1 < LAST ? 'Next level' : 'Your own table'; else if (state === 'lost') t = 'Try again';
  else if (L.kind === 'half') t = !s.live ? 'Start' : L.trays ? 'In flight' : 'Stop'; else if (L.kind === 'fake') { t = 'Tap one above'; off = true; } else if (L.kind === 'cool') t = 'Hold to pump';
  else if (L.kind === 'chain') { t = 'Shoot'; off = used >= L.shots || (s.live && !s.over()) || (L.pick && count() < L.pick); } else t = 'Launch';
  if (L.kind === 'half' && L.trays && s.live && state === 'play') off = true;
  if (b.textContent !== t) b.textContent = t; b.disabled = off; b.classList.toggle('next', state === 'won'); $('again').hidden = state !== 'play'; $('hint').disabled = !!L.free || state === 'won';
}
const count = () => 'trbl'.split('').filter(k => s.rails[k]).length;
function win(text, good) { if (state !== 'play') return; state = 'won'; save.done[save.at] = Math.max(save.done[save.at] || 0, good ? 2 : 1); keep(); tell(L.fact); star(text); buttons(); chord(); if (!calm) for (let i = 0; i < 40; i++) sparks.push({ x: W / 2, y: H * .5, vx: (Math.random() - .5) * 420, vy: -Math.random() * 420, t: 1.6, c: [C.pink, C.cream, C.blue, C.orange][i % 4] }); }
function lose(text) { if (state !== 'play') return; state = 'lost'; tell(text); buttons(); thud(); }

function judge() {
  if (state !== 'play' || L.free) return;
  if (L.kind === 'run') {
    if (s.tilt) { tiltAt = now; return lose('Tilt! Too many balls, so the machine dropped the rods to stop itself. Push the rod in earlier next time.'); }
    if (s.held >= L.hold) { const ok = s.t <= L.par; win(ok ? `★ ${Math.round(s.t)} s` : `${Math.round(s.t)} s, ★ at ${L.par} s`, ok); }
  } else if (L.kind === 'cool') { if (s.tilt) { tiltAt = now; return lose(s.battery > 0 ? 'Too hot! Do not wait so long with the pump.' : 'The battery ran out too soon. Pumping takes away more heat when the fuel is hot, so use short bursts.'); } if (s.t >= L.end) win('★', true); }
  else if (L.kind === 'half' && L.trays) { if (s.tilt) return lose(s.t < 5 ? 'Not enough power for the launch. Some atoms must fall apart faster.' : `The probe went dark after ${Math.round(s.t)} seconds. Take some atoms that last longer.`); if (s.t >= L.end) win('★', true); }
  else if (L.kind === 'chain') {
    if (L.save && s.p.some(p => p.save && p.dead)) return lose('A ringed atom was split. Leave no gap that a ball can slip through.');
    if (s.splits >= L.goal && (!L.save || s.over())) { const ok = used <= L.par; return win(`${ok ? '★ ' : ''}${used} ${used === 1 ? 'shot' : 'shots'}${ok ? '' : `, ★ with ${L.par}`}`, ok); }
    if (s.over() && used >= L.shots) return lose(`${s.splits} split, ${L.goal} needed. ${L.kind === 'chain' && (L.s || L.sr) ? 'Your pieces stay where they are. Move some and try again.' : 'Try other angles.'}`);
  }
}
function stop() {
  const off = Math.abs(s.left - L.stop); s.live = false; if (off <= L.near) return win(`★ ${s.left} left`, true);
  lose(L.dark ? `${s.left} of ${L.n} were left, and one in eight is ${L.stop}. ${half1 ? `Half were gone after ${half1.toFixed(1)} s. Wait three times that long.` : ''}` : `${s.left} were left, and half would be ${L.stop}. ${s.left > L.stop ? 'Wait a little longer.' : 'Stop earlier.'}`);
}

/* ---------- Main button ---------- */
function act() {
  audio(); if (state === 'won') return open(save.at + 1); if (state === 'lost') return begin();
  if (L.kind === 'half') { if (s.live) { if (!L.trays) stop(); } else s.go(); } else if (L.kind === 'chain') { if ($('main').disabled) return; picked = -1; used++; s.shoot(aim); } else if (L.kind === 'run') s.shoot(-Math.PI / 2 + (Math.random() - .5) * 1.4);
  buttons();
}
$('main').onclick = e => { if (L.kind === 'cool' && state === 'play') return; act(); };
let pumpBy = null; const pump = on => { if (L.kind !== 'cool' || state !== 'play') { s.pump = false; return; } if (on) { audio(); s.go(); } s.pump = on; };
$('main').addEventListener('pointerdown', e => { if (L.kind === 'cool' && state === 'play') { pumpBy = e.pointerId; try { $('main').setPointerCapture(pumpBy); } catch {} pump(true); } });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('main').addEventListener(k, () => { if (pumpBy !== null) { pumpBy = null; pump(false); } });
$('main').addEventListener('contextmenu', e => e.preventDefault());
$('main').addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && L.kind === 'cool' && state === 'play') { e.preventDefault(); if (!e.repeat) pump(true); } }); $('main').addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') pump(false); });

/* ---------- Fingers on the table ---------- */
const stage = $('stage'), view = $('view'), g = view.getContext('2d'), gc = $('glass').firstElementChild, gg = gc.getContext('2d'), held = new Map(); let at = { x: 0, y: 0, s: 1 }, back = document.createElement('canvas'), dpr = 1, glass = { w: 1, h: 1 };
const spot = e => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left - at.x) / at.s, y: (e.clientY - r.top - at.y) / at.s }; };
const edge = p => { const d = { t: p.y, b: H - p.y, l: p.x, r: W - p.x }, k = Object.keys(d).sort((a, b) => d[a] - d[b])[0]; return d[k] < 30 ? k : null; };
const quiet = () => L.kind === 'chain' && state !== 'won' && (!s.live || s.over());
stage.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return; audio(); const p = spot(e); try { stage.setPointerCapture(e.pointerId); } catch {}
  if (L.kind === 'run' && state === 'play') { const i = s.zoneOf(p.x); held.set(e.pointerId, { rod: i, y: p.y, from: s.rods[i].want, p, moved: false }); if (s.rods.length > 1) picked = -1; }
  else if (L.kind === 'cool') { held.set(e.pointerId, { pump: true }); pump(true); }
  else if (L.trays && !s.live) { const i = Math.floor((p.y - 22) / 130); if (i < 0 || i > 2) return; if (L.kind === 'fake') { if (state === 'won') return; if (i === L.answer) win('★', true); else tell(i ? 'Fifteen left is half of a half: two times 5,700 years. That label is right.' : 'About half are left, so 5,700 years is right. Look for a label that does not fit.'); } else if (state !== 'won') { if (state === 'lost') begin(); s.trays[i] = (s.trays[i] + 1) % 3; s.fill(); note(330 + 110 * s.trays[i], .1); } }
  else if (L.kind === 'chain' && state === 'lost') { begin(); }
  if (L.kind === 'chain' && quiet()) {
    let best = null, d = 26 / Math.min(1, at.s); for (const q of s.p) if (q.move && !q.dead) { const c = Math.hypot(q.x - p.x, q.y - p.y); if (c < d) { d = c; best = q; } }
    if (best) return void held.set(e.pointerId, { piece: best, dx: best.x - p.x, dy: best.y - p.y }); const k = L.pick && edge(p);
    if (k) { if (s.live) return; s.rails[k] = s.rails[k] ? 0 : 1; if (count() > L.pick) { const other = 'trbl'.split('').find(q => q !== k && s.rails[q]); s.rails[other] = 0; } note(s.rails[k] ? 392 : 262, .12); return buttons(); }
    held.set(e.pointerId, { aim: true }); point(p);
  }
});
const point = p => { const a = Math.atan2(p.y - (H - 12), p.x - W / 2); aim = clamp(a > Math.PI / 2 ? a - Math.PI * 2 : a, -Math.PI + .12, -.12); };
stage.addEventListener('pointermove', e => {
  const h = held.get(e.pointerId); if (!h) return; const p = spot(e);
  if (h.piece) place(h.piece, p.x + h.dx, p.y + h.dy); else if (h.aim) point(p); else if (h.rod !== undefined) { if (Math.abs(p.y - h.y) > 3) { h.moved = true; s.live = true; } if (h.moved) s.rods[h.rod].want = clamp(h.from + p.y - h.y, 0, 425); }
});
const lift = e => { const h = held.get(e.pointerId); held.delete(e.pointerId); if (!h) return; if (h.pump) pump(false); if (L.free && h.rod !== undefined && !h.moved) { const k = edge(h.p); if (k) { s.rails[k] = s.rails[k] ? 0 : 1; note(s.rails[k] ? 392 : 262, .12); } } };
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift); stage.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (stage.contains(e.target)) e.preventDefault(); }, { passive: false });
/* A dragged piece slides around the others instead of lying on top of them. */
function place(q, x, y) {
  const m = q.r + 7; x = clamp(x, m, W - m); y = clamp(y, m, H - m); for (let k = 0; k < 6; k++) { for (const p of s.p) { if (p === q || p.dead) continue; const d = q.r + p.r + 1.5, dx = x - p.x, dy = y - p.y, l = Math.hypot(dx, dy); if (l < d) { const u = l ? dx / l : 1, v = l ? dy / l : 0; x = p.x + u * d; y = p.y + v * d; } } x = clamp(x, m, W - m); y = clamp(y, m, H - m); }
  if (s.p.every(p => p === q || p.dead || Math.hypot(x - p.x, y - p.y) > q.r + p.r + .5)) { q.x = x; q.y = y; }
}
const keys = {};
stage.addEventListener('keydown', e => {
  const k = e.key; if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!e.repeat) { if (L.kind === 'cool' && state === 'play') pump(true); else act(); } }
  else if (k.startsWith('Arrow')) { e.preventDefault(); keys[k] = 1; if (L.pick && !s.live && picked < 0 && (k === 'ArrowUp' || k === 'ArrowDown')) { const q = k === 'ArrowUp' ? 't' : 'b'; s.rails[q] = s.rails[q] ? 0 : 1; buttons(); } }
  else if (k === 'n' || k === 'N') { const list = L.kind === 'run' ? s.rods : s.p.filter(p => p.move); if (list.length) picked = (picked + 1) % list.length; }
  else if (k === 'Escape') picked = -1; else if (/^[1-4]$/.test(k)) { if (L.trays && !s.live && k < 4) { const r = stage.getBoundingClientRect(); stage.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + at.x + 180 * at.s, clientY: r.top + at.y + (130 * k - 40) * at.s, pointerId: 99 })); } else if (L.pick && !s.live) { const q = 'trbl'[k - 1]; s.rails[q] = s.rails[q] ? 0 : 1; if (count() > L.pick) s.rails['trbl'.split('').find(w => w !== q && s.rails[w])] = 0; buttons(); } }
});
stage.addEventListener('keyup', e => { delete keys[e.key]; if (e.key === ' ' || e.key === 'Enter') if (L.kind === 'cool') pump(false); }); stage.addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
function drive(dt) {
  const x = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0), y = (keys.ArrowDown || 0) - (keys.ArrowUp || 0); if (!x && !y) return;
  if (L.kind === 'run' && state === 'play') { if (y) { const q = s.rods[Math.max(0, picked)]; q.want = clamp(q.want + y * 170 * dt, 0, 425); s.live = true; } }
  else if (quiet()) { const q = s.p.filter(p => p.move)[picked]; if (q) place(q, q.x + x * 130 * dt, q.y + y * 130 * dt); else aim = clamp(aim + x * dt, -Math.PI + .12, -.12); }
}

/* ---------- Buttons ---------- */
$('again').onclick = () => { if (L.kind === 'chain') for (const p of s.p) [p.x, p.y] = p.home; begin(); };
$('hint').onclick = () => {
  if (L.s) { ghost = !ghost; return tell(ghost ? 'The dashed rings show one place for each piece that works well.' : L.say); }
  tell({ half: L.trays ? 'One tray of the fastest atoms for the launch. The other two should still glow after 30 seconds.' : L.dark ? 'Three half-lives: half, a quarter, an eighth. Count the seconds to the first half, then wait twice as long again.' : 'Half of 64 is 32. The counter at the top left shows how many are left.', fake: 'Half are left after 5,700 years, a quarter after 11,400, an eighth after 17,100.', cool: 'Wait until the line gets close to the red, pump for a second or two, and wait again.', chain: L.sr ? 'Close the two walls next to the atoms.' : 'Aim at a side wall to get behind the black posts. The angle in is the angle out.',
    run: L.even ? 'Drag a rod up where the lamp is blue, and down where it is red.' : L.hands ? 'Pull the rod a little too far out and let go. Boiling water does the rest.' : L.xenon ? 'After a break, pull the rods further out than before. As the clouds burn off, push them back in.' : L.charge ? 'As the fuel fades, pull the rod out bit by bit. Many balls also means many new atoms.' : 'Move the rod a little, then wait two seconds. Push it in before the line reaches the top of the band.' }[L.kind]);
};
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); note(660, .15); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('levelsB').onclick = () => {
  $('list').innerHTML = CHAPTERS.map((c, i) => `<h3>${c}</h3><div>${LEVELS.map((l, n) => l.ch === i ? `<button data-n="${n}" class="${save.done[n] ? 'done' : ''}${save.done[n] > 1 ? ' star' : ''}" aria-label="Level ${n + 1}, ${l.t}${save.done[n] ? ', done' : ''}${save.done[n] > 1 ? ' with a star' : ''}"${n === save.at ? ' aria-current="true"' : ''}>${n + 1}</button>` : '').join('')}</div>`).join('') + `<button class="wide" data-n="${LAST}"${save.at === LAST ? ' aria-current="true"' : ''}>Your own table</button>`; $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.n); } };
const LEGEND = [['u', 'Uranium-235. A slow ball splits it, and two or three fast ones fly out.'], ['fast', 'A fast ball, straight from a split. It bounces off uranium.'], ['slow', 'A slow ball. This one splits atoms.'], ['h', 'Hydrogen, as in water. It slows balls down.'], ['l', 'Lead. Balls bounce off at full speed.'], ['b', 'Boron. It swallows balls. Control rods are made of it.'], ['g', 'Uranium-238. It rarely does anything, but it can catch a ball and turn into fuel.'], ['xe', 'Xenon, left over from splits. It swallows slow balls until it is used up.']];
$('helpB').onclick = () => {
  if (!$('legend').children.length) for (const [k, t] of LEGEND) { const li = document.createElement('li'), c = document.createElement('canvas'), p = document.createElement('span'); c.width = c.height = 144; c.setAttribute('aria-hidden', 'true'); p.textContent = t; li.append(c, p); $('legend').append(li); const q = c.getContext('2d'); q.scale(3, 3); q.fillStyle = C.yellow; q.fillRect(0, 0, 48, 48); if (k === 'fast') { q.translate(8, 0); ball(q, { x: 24, y: 18, vx: 320, vy: -120 }); } else if (k === 'slow') { q.scale(2, 2); ball(q, { x: 12, y: 12, vx: 9, vy: 0 }); } else if (k === 'xe') { q.scale(1.6, 1.6); cloud(q, { x: 15, y: 16, age: 9 }, 0); } else { const z = { h: 2, b: 1.8, l: 1.5 }[k] || 1.3; q.scale(z, z); piece(q, { k, x: 24 / z, y: 24 / z, r: SIZE[k] }); } }
  $('help').showModal();
};
document.querySelectorAll('.close').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* ---------- Sound ---------- */
let ctx, hum, humGain, last = {};
function audio() { if (!save.sound) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (!hum) { hum = ctx.createOscillator(); humGain = ctx.createGain(); humGain.gain.value = 0; hum.type = 'triangle'; hum.connect(humGain).connect(ctx.destination); hum.start(); } } catch {} }
function note(f, d = .1, vol = .12, type = 'triangle', wait = 0) { if (!ctx || !save.sound || ctx.state !== 'running') return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d); }
const thud = () => { note(82, .4, .25, 'sine'); note(62, .5, .2, 'square'); }, chord = () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .6, .1, 'triangle', i * .08));
const DING = [523, 587, 659, 784, 880, 1047, 1175, 1319], once = (k, gap) => now - (last[k] ?? -9) > gap && (last[k] = now, true);
function hear() {
  for (const e of s.events.splice(0)) {
    if (e.k === 'split') { if (once('split', .06)) note(DING[Math.floor(e.p.x * .021 + e.p.y * .007) % 8], .22, .08); } else if (e.k === 'pop') { if (once('pop', .03)) note(1900, .015, .12, 'square'); } else if (e.k === 'eat') { if (once('eat', .16)) note(140, .05, .05, 'sine'); } else if (e.k === 'shoot') note(196, .12, .12, 'square'); else if (e.k === 'slow') { if (once('slow', .12)) note(330, .04, .02, 'sine'); } else if (e.k === 'bred') note(988, .3, .08, 'sine'); else if (e.k === 'xe' && once('xe', .1)) note(208, .08, .06, 'sine');
  }
  if (hum && save.sound && ctx.state === 'running') { const p = L.kind === 'run' && state === 'play' ? s.power : 0, open = document.querySelector('dialog[open]'); hum.frequency.setTargetAtTime(55 + p * 1.6, ctx.currentTime, .1); humGain.gain.setTargetAtTime(open ? 0 : Math.min(.05, p * .0016), ctx.currentTime, .15); } else if (humGain) humGain.gain.setTargetAtTime(0, ctx.currentTime, .05);
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend().catch(() => {}) : save.sound && ctx.resume().catch(() => {}); });

/* ---------- Drawing ---------- */
function measure() {
  const r = stage.getBoundingClientRect(); dpr = Math.min(2.5, devicePixelRatio || 1); view.width = Math.round(r.width * dpr); view.height = Math.round(r.height * dpr);
  const k = Math.min((r.width - 24) / W, (r.height - 20) / H, 2.4); at = { s: k, x: (r.width - W * k) / 2, y: (r.height - H * k) / 2 };
  back.width = Math.round(W * k * dpr); back.height = Math.round(H * k * dpr); const b = back.getContext('2d'); b.setTransform(k * dpr, 0, 0, k * dpr, 0, 0); field(b, s);
  const q = $('glass').getBoundingClientRect(); gc.width = Math.round(q.width * dpr); gc.height = Math.round(q.height * dpr); glass = { w: q.width, h: q.height };
}
const TRAY = [C.pink, C.orange, C.blue];
function atoms() {
  if (L.trays) for (let i = 0; i < 3; i++) { g.fillStyle = C.ink; g.beginPath(); g.roundRect(20, 22 + i * 130, 320, 122, 12); g.fill(); const f = L.kind === 'fake'; words(g, f ? L.claims[i] : ['Fast', 'Medium', 'Slow'][s.trays[i]] + `, half-life ${L.names[s.trays[i]]}`, 34, 45 + i * 130, 16); if (!f && !s.live) words(g, 'Tap to change', 328, 45 + i * 130, 13, C.yellow, 'right'); }
  const dark = L.dark && half1 && state === 'play'; const r = L.trays ? 6.5 : L.cols === 8 ? 13 : 10.5;
  for (const a of s.atoms) { if (dark) break; const c = L.trays ? TRAY[a.k] : C.pink; if (!L.trays) { g.fillStyle = 'rgba(42,10,46,.3)'; g.beginPath(); g.arc(a.x + 1.5, a.y + 2.5, r, 0, 7); g.fill(); }
    g.fillStyle = a.on ? C.cream : L.trays ? '#5b2a5f' : C.plum; g.beginPath(); g.arc(a.x, a.y, a.on ? r : r * .42, 0, 7); g.fill(); if (a.on) { g.fillStyle = c; g.beginPath(); g.arc(a.x, a.y, r * .74, 0, 7); g.fill(); g.fillStyle = C.yellow; g.beginPath(); g.arc(a.x, a.y, r * .26, 0, 7); g.fill(); }
    if (a.flash > 0) { g.globalAlpha = a.flash; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(a.x, a.y, r + (1 - a.flash) * 14, 0, 7); g.stroke(); g.globalAlpha = 1; } }
  if (dark) { g.fillStyle = '#16041a'; g.beginPath(); g.roundRect(0, 0, W, H, 16); g.fill(); words(g, 'Lights out', 180, 200, 40, C.yellow, 'center', 'Righteous, sans-serif'); words(g, `${s.t.toFixed(1)} s`, 180, 262, 44, C.cream, 'center', 'Righteous, sans-serif'); words(g, `Half were gone after ${half1.toFixed(1)} s`, 180, 300, 18, C.cream, 'center'); }
}
function paint() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.ink; g.fillRect(0, 0, view.width, view.height); const k = dpr * at.s; let sx = 0; if (s.tilt && !calm && now - tiltAt < .5) sx = Math.sin(now * 70) * 5 * (1 - (now - tiltAt) * 2);
  g.drawImage(back, Math.round((at.x + sx) * dpr), Math.round(at.y * dpr)); g.setTransform(k, 0, 0, k, (at.x + sx) * dpr, at.y * dpr);
  walls(g, s, calm ? 0 : now, L.pick && !s.live && count() < L.pick);
  const goal = L.need && L.kind === 'run' ? need(L, s.t) : 40, lit = L.kind === 'run' ? clamp(s.power / goal, 0, 1) : 0, dark = L.kind === 'run' ? .72 * (1 - lit * .97) : L.kind === 'cool' ? .5 : L.kind === 'chain' ? (s.live && !s.over() ? .36 : .06) : 0, list = [];
  for (const p of s.p) if (p.dead || p.off) piece(g, p, now); for (const p of s.p) if (!p.dead && !p.off) { piece(g, p, now); if (p.k === 'u') list.push([p.x, p.y, p.flash > 0 ? 90 : 46, p.flash > 0 ? .5 + p.flash * .5 : .55]); }
  if (s.atoms) atoms(); for (const q of s.rods) list.push([q.x, q.y, 40, .7]); lights(g, list, dark);
  for (const q of s.xe) cloud(g, q, calm ? 0 : now);
  for (const q of s.late) { const a = q.t * 3 + q.p.x; g.fillStyle = '#fff'; g.beginPath(); g.arc(q.p.x + Math.cos(a) * 11, q.p.y + Math.sin(a) * 11, 1.8, 0, 7); g.fill(); }
  if (!(L.dark && half1 && state === 'play')) { g.save(); g.beginPath(); g.rect(1, 1, W - 2, H - 2); g.clip(); for (const b of s.balls) ball(g, b); g.restore(); }
  if (L.kind === 'run') launcher(g, null, 0, 0);
  s.rods.forEach((q, i) => { const z = s.zones[i], n = goal / s.zones.length; if (q.flash > 0) q.flash -= .1; rod(g, q, L.even ? s.zoneOk(z) ? 'ok' : z < n ? 'cold' : 'hot' : 'ok', picked === i); });
  if (L.kind === 'chain') { const mv = s.p.filter(p => p.move); if (ghost && L.s && state !== 'won') { g.setLineDash([4, 3]); g.strokeStyle = C.ink; g.lineWidth = 2; for (const [x, y] of L.s) { g.beginPath(); g.arc(x, y, mv[0].r + 2, 0, 7); g.stroke(); } g.setLineDash([]); } const q = mv[picked]; if (q) { g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, q.r + 5, 0, 7); g.stroke(); } launcher(g, quiet() && state === 'play' && used < L.shots ? aim : null, 130, calm ? 0 : now); }
  for (const q of sparks) { g.fillStyle = q.c; g.globalAlpha = clamp(q.t, 0, 1); g.fillRect(q.x - 4, q.y - 4, 8, 8); } g.globalAlpha = 1;
  if (s.tilt && L.kind !== 'half') { g.save(); g.translate(180, 215); g.rotate(-.09); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-128, -54, 256, 104, 12); g.fill(); words(g, L.kind === 'cool' ? 'TOO HOT' : 'TILT', 0, L.kind === 'cool' ? 18 : 30, L.kind === 'cool' ? 52 : 88, '#ff5a3c', 'center', 'Righteous, sans-serif'); g.restore(); }
  board();
}
const pad = (n, k) => String(Math.max(0, Math.round(n))).padStart(k, '0');
function board() {
  const w = glass.w, h = glass.h, m = 9, rh = Math.min(38, h * .46); gg.setTransform(dpr, 0, 0, dpr, 0, 0); gg.fillStyle = '#16041a'; gg.fillRect(0, 0, w, h);
  const left = (num, label) => { const u = reels(gg, m, m, rh, num); words(gg, label, m, h - 11, 14); return Math.max(u, 84) + m + 10; };
  if (L.kind === 'run') {
    shown += (s.power * 10 - shown) * .15; const x = left(pad(shown / 10 * 10, 4), 'megawatts'), top = L.free ? 150 : L.trip * 1.06, ph = L.free ? h - 2 * m : h - 2 * m - 21;
    const names = []; if (L.loop) { const end = L.need.at(-1)[0], c = Math.floor(s.t / end); for (const j of [c, c + 1]) for (const [t, , n] of L.need) if (n) names.push([t + j * end - (n ? 3 : 0), n]); }
    strip(gg, x, m, w - x - m, ph, { t: s.t, back: 9, ahead: L.free ? 0 : 9, log, v: s.power, top, max: L.trip, lo: L.free ? null : t => band(L, t)[0], hi: L.free ? null : t => band(L, t)[1], names });
    if (!L.free) { const bw = w - x - m, by = h - m - 14, f = clamp(s.held / L.hold, 0, 1); let end = bw; if (L.even) { end = bw - 70; s.zones.forEach((z, i) => { const ok = s.zoneOk(z), n = need(L, s.t) / 3; gg.fillStyle = ok ? C.yellow : z < n ? C.ice : '#ff4a2e'; gg.beginPath(); gg.arc(x + bw - 55 + i * 23, by + 7, 7, 0, 7); gg.fill(); if (!ok) { gg.strokeStyle = C.ink; gg.lineWidth = 2; gg.beginPath(); gg.moveTo(x + bw - 59 + i * 23, by + 7); gg.lineTo(x + bw - 51 + i * 23, by + 7); if (z > n) { gg.moveTo(x + bw - 55 + i * 23, by + 3); gg.lineTo(x + bw - 55 + i * 23, by + 11); } gg.stroke(); } }); }
      const text = `${Math.floor(s.held)} of ${L.hold} s`; gg.font = '600 14px Gabarito, sans-serif'; const tw = gg.measureText(`${L.hold} of ${L.hold} s`).width + 8; end -= tw; gg.fillStyle = '#3a1140'; gg.beginPath(); gg.roundRect(x, by + 2, end, 10, 5); gg.fill(); if (f > 0) { gg.fillStyle = s.good ? C.yellow : '#b98a1a'; gg.beginPath(); gg.roundRect(x, by + 2, Math.max(10, end * f), 10, 5); gg.fill(); } words(gg, text, x + end + 8, by + 12, 14); }
  } else if (L.kind === 'chain') {
    const x = left(pad(s.splits, 2), `of ${L.goal} split`); words(gg, used >= L.shots ? 'No shots left' : 'Shots left', x + 4, h - 11, 14); for (let i = 0; i < L.shots; i++) { const q = Math.min(26, (w - x - m) / L.shots); gg.fillStyle = i < L.shots - used ? C.yellow : '#3a1140'; gg.beginPath(); gg.arc(x + 4 + q * (i + .5) - (q - 20) / 2, m + rh / 2, 9, 0, 7); gg.fill(); }
    if (L.save) words(gg, `${s.p.filter(p => p.save && !p.dead).length} of 3 kept`, w - m, h - 11, 14, C.cream, 'right'); if (L.pick) words(gg, `${count()} of ${L.pick} walls`, w - m, h - 11, 14, C.cream, 'right');
  } else if (L.kind === 'cool') {
    const x = left(pad(s.temp, 4), 'degrees'); strip(gg, x, m, w - x - m, h - 2 * m - 21, { t: s.t, back: 22, ahead: 3, log, v: s.temp, top: L.max * 1.12, max: L.max }); const by = h - m - 14, bw = (w - x - m) * .4; gg.fillStyle = '#3a1140'; gg.fillRect(x, by + 1, bw, 12); gg.fillStyle = s.on ? '#fff' : C.yellow; gg.fillRect(x, by + 1, bw * s.battery / L.battery, 12); words(gg, `${s.battery.toFixed(0)} s battery`, x + bw + 6, by + 12, 13); words(gg, `${Math.max(0, Math.ceil(L.end - s.t))} s to go`, w - m, by + 12, 13, C.cream, 'right');
  } else if (L.kind === 'fake') { const x = left('60', 'atoms when new'); words(gg, 'Half-life', x + 26, m + 14, 14); words(gg, '5,700 years', x + 26, m + 38, 22, C.yellow, 'left', 'Righteous, sans-serif'); }
  else if (L.trays) { const x = left(pad(s.live || state !== 'play' ? s.power * 100 : s.atoms.reduce((a, q) => a + Math.LN2 / q.h, 0) * 100, 4), 'watts'); strip(gg, x, m, w - x - m, h - 2 * m, { t: s.t, back: s.t, ahead: 32 - s.t, log, v: s.live || s.t ? Math.sqrt(s.power) : Math.sqrt(s.atoms.reduce((a, q) => a + Math.LN2 / q.h, 0)), top: 4.6, lo: () => 0, hi: t => Math.sqrt(need(L, t)) }); }
  else { const dark = L.dark && half1 && state === 'play', x = left(dark ? '---' : pad(s.left, 3), `of ${L.n} left`); strip(gg, x, m, w - x - m, h - 2 * m, { t: s.t, back: Math.max(4, s.t), ahead: Math.max(2, 16 - s.t), log: dark ? log.filter(q => q[0] <= half1) : log, v: dark ? null : s.left, top: L.n }); words(gg, `${s.t.toFixed(1)} s`, w - m - 7, m + 17, 15, C.cream, 'right'); }
}

/* ---------- Clock ---------- */
let then = 0, owed = 0, tick = 0;
function advance(dt) {
  now += dt; const paused = document.querySelector('dialog[open]');
  if (!paused) {
    drive(dt); owed += dt; let n = 0; const run = L.kind !== 'half' || s.live; while (owed >= DT && n++ < 12) { if (run && !(state === 'won' && L.kind !== 'chain' && L.kind !== 'run')) s.step(); owed -= DT; if (state === 'play') judge(); } if (n > 12) owed = 0;
    if (L.dark && !half1 && s.live && s.left <= L.n / 2) half1 = s.t;
    if (s.t > logAt + .1 && s.live) { logAt = s.t; log.push([s.t, L.kind === 'half' ? L.trays ? Math.sqrt(s.power) : s.left : s.power]); if (log.length > 900) log.shift(); }
    for (const q of sparks) { q.t -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } sparks = sparks.filter(q => q.t > 0);
  }
  hear(); if ((tick += dt) > .1) { tick = 0; buttons(); } paint();
}
function frame(t) { const dt = Math.min(.05, (t - then) / 1000 || 0); then = t; if (!self.__hold) advance(dt); requestAnimationFrame(frame); }
soundLabel(); const asked = +new URLSearchParams(location.search).get('level'); open(asked ? asked - 1 : save.at); new ResizeObserver(() => { measure(); paint(); }).observe(stage);
document.fonts?.load('20px Righteous').catch(() => {});
self.game = { get s() { return s; }, get L() { return L; }, get state() { return state; }, open, advance, get at() { return at; } };
requestAnimationFrame(frame);
