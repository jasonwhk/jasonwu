import { World, COLOUR } from './world.js';
import { build, ride, LEAD, G, KMH, SPRING, PUSH } from './track.js';
import { LEVELS, FREE, CHAPTERS, begin, free, solve } from './levels.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true, seat: false, set: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem('first-drop') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('first-drop', JSON.stringify(save)); } catch {} };

let world;
try { world = World($('view')); } catch (e) { $('msg').textContent = 'This game needs 3D graphics, and this browser has them switched off.'; throw e; }
const stage = $('stage');

/* ---------- The level and the player's track ---------- */
const DROP = LEVELS.length; // the free track comes after the last level
let base, level, v, drop, track, past = [], last = null, mode = 'edit', E = 0;
const shaped = () => drop ? { ...base, n: base.n.map(n => n.swap ? { ...n, round: false } : n) } : base;
const limits = i => i < base.n.length ? [base.n[i].lo, base.n[i].hi] : base.spring;
const energy = () => base.spring ? v[0] + SPRING * v[v.length - 1] ** 2 : v[0] + PUSH * PUSH / 2 / G;

function open(n, sweep = true) {
  save.at = clamp(n | 0, 0, DROP); keep();
  base = LEVELS[save.at] || FREE; const s = save.set[save.at];
  v = s && s.v.length === begin(base).length ? [...s.v] : begin(base); drop = !!(s && s.drop); past = []; last = null; mode = 'edit';
  level = shaped(); track = build(level, v); world.setLevel(base, base.ch); world.setTrack(track, level); world.setLine(E = energy());
  $('name').textContent = base.free ? base.t : `${save.at + 1}. ${base.t}`; tell(base.say); $('checks').innerHTML = '';
  makeGrips(); park(); panel();
  const end = track.S[track.S.length - 1].x; pan = clampPan(8);
  if (sweep && !calm) { const from = clampPan(end); if (from - pan > 8) slide = { from, to: pan, t: 0, d: 2.2 }; }
}
function remember() { save.set[save.at] = { v, drop }; keep(); }
function reshape() { level = shaped(); track = build(level, v); world.setTrack(track, level); world.setLine(E = energy()); }
function touched() { // the last ride no longer belongs to this track
  if (!last) return; last = null; world.setRide(null); world.unpop(); $('checks').innerHTML = ''; tell(base.say); park(); panel();
}
function park() { const p = track.S[0]; car = { x: -4, y: p.y, z: p.z, f: 0, g: 1, v: 0, l: -1, s: 5 }; world.setSpring(base.spring ? v[v.length - 1] : null); if (base.spring) car.x -= v[v.length - 1] * .75; }
let car;

/* Tries a new value; near the ground it stops as low as the track can go. */
function put(i, want) {
  const [lo, hi] = limits(i), old = v[i]; want = clamp(Math.round(want * 2) / 2, lo, hi); if (want === old) return false;
  for (let x = want; x !== old; x += Math.sign(old - x) * .5) { v[i] = x; if (build(level, v).low >= 1.4) { touched(); reshape(); park(); label(i); tick(); return true; } }
  v[i] = old; return false;
}
const snap = () => ({ v: [...v], drop });
function back(s) { v = [...s.v]; drop = s.drop; touched(); reshape(); park(); grips.forEach(g => label(g.i)); remember(); panel(); }

/* ---------- Grips: one round button for each point that can move ---------- */
let grips = [];
const arrows = side => `<svg viewBox="-20 -20 40 40" aria-hidden="true"><g ${side ? 'transform="rotate(90)"' : ''} fill="none" stroke="#2c1a4d" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M-6 -5L0 -11L6 -5M-6 5L0 11L6 5"/></g></svg>`;
function makeGrips() {
  $('handles').innerHTML = '';
  grips = free(base).map(i => {
    const side = i === base.n.length, el = document.createElement('button'), n = base.n[i]; el.className = `grip${side ? ' side' : ''}${base.gates?.some(g => g.n === i) || base.float?.n === i ? ' below' : ''}`; el.innerHTML = arrows(side) + '<span></span>';
    el.setAttribute('role', 'slider'); el.setAttribute('aria-orientation', side ? 'horizontal' : 'vertical'); el.setAttribute('aria-valuemin', limits(i)[0]); el.setAttribute('aria-valuemax', limits(i)[1]);
    el.setAttribute('aria-label', side ? 'Spring pull' : n.loop ? 'Loop height' : i === 0 ? 'Start height' : `Track height at ${n.x} metres`);
    let hold = null;
    el.onpointerdown = e => { if (mode !== 'edit' || hold) return; audio(); e.stopPropagation(); slide = null; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, was: v[i], before: snap() }; el.setPointerCapture(e.pointerId); el.classList.add('held'); };
    el.onpointermove = e => { if (!hold || e.pointerId !== hold.id) return; put(i, side ? hold.was + (hold.x - e.clientX) / view.ppm / .75 : hold.was + (hold.y - e.clientY) / view.ppm); };
    const drop = e => { if (!hold || e.pointerId !== hold.id) return; if (v[i] !== hold.was) { past.push(hold.before); remember(); } hold = null; el.classList.remove('held'); panel(); };
    el.onpointerup = el.onpointercancel = drop;
    el.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: side ? -1 : 1, ArrowDown: -1, ArrowLeft: side ? 1 : -1, PageUp: 6, PageDown: -6 }[e.key]; if (!d || mode !== 'edit') return; e.preventDefault(); const b = snap(); if (put(i, v[i] + d * .5)) { past.push(b); remember(); panel(); } };
    el.onfocus = () => { if (el.matches(':focus-visible')) slide = { from: pan, to: clampPan(spot(i).x), t: 0, d: .4 }; };
    $('handles').append(el); return { i, el };
  });
  const s = base.n.findIndex(n => n.swap);
  if (s >= 0) { const b = document.createElement('button'); b.className = 'shape'; b.onclick = () => { if (mode !== 'edit') return; audio(); past.push(snap()); drop = !drop; touched(); reshape(); remember(); label(-1); panel(); tick(); }; $('handles').append(b); grips.push({ i: -1, el: b, at: s }); }
  grips.forEach(g => label(g.i));
}
function label(i) {
  const g = grips.find(g => g.i === i); if (!g) return;
  if (i < 0) { g.el.textContent = drop ? 'Make it round' : 'Make it a teardrop'; return; }
  const text = `${v[i]} m`; g.el.lastChild.textContent = text; g.el.setAttribute('aria-valuenow', v[i]); g.el.setAttribute('aria-valuetext', text);
}
function spot(i) { // where a grip sits on the track
  if (i === base.n.length) return { x: car.x, y: car.y + 3 };
  const p = track.S[(base.n[i].loop ? track.top : track.at)[i]] || track.S[0]; return { x: i ? p.x : p.x + 1.5, y: p.y };
}

/* ---------- Camera ---------- */
let pan = 0, slide = null, view = { ppm: 5 }, W = 0, H = 0, area = { l: 0, t: 0, r: 0, b: 0 }, shot = null, snapShot = true;
function measure() {
  W = innerWidth; H = innerHeight; const r = stage.getBoundingClientRect(); area = { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; world.resize(W, H); if (base) { pan = clampPan(pan); }
}
function editShot() { // straight from the side, so equal heights are level on the screen
  const len = track.S[track.S.length - 1].x + 24, tall = Math.max(E, ...v.slice(0, base.n.length)) + 9;
  const wide = clamp(len, 66, Math.max(66, area.w / 6)), ppm = Math.min(area.w / wide, area.h * .76 / tall);
  const dist = Math.max(95, area.w / ppm * 1.1), eye = 13;
  view = { ppm, ground: area.b - area.h * .17, cx: (area.l + area.r) / 2, half: area.w / ppm / 2 };
  return { x: pan, y: eye, z: dist, tx: pan, ty: eye, tz: 0, ux: 0, uy: 1, uz: 0, fov: 2 * Math.atan(H / 2 / ppm / dist) * 180 / Math.PI, ox: W / 2 - view.cx, oy: H / 2 + eye * ppm - view.ground, focus: pan };
}
function clampPan(x) { editShot(); const a = -LEAD - 3 + view.half, b = track.S[track.S.length - 1].x + 6 - view.half; return a > b ? (a + b) / 2 : clamp(x, a, b); }
function rideShot(f) {
  const cx = W / 2 - (area.l + area.r) / 2, cy = H / 2 - (area.t + area.b) / 2;
  if (save.seat && !f.air) {
    const S = track.S, look = Math.min(S.length - 1, f.i + 62), q = S[look], nx = -Math.sin(f.f), ny = Math.cos(f.f), qx = -Math.sin(q.f), qy = Math.cos(q.f);
    return { x: f.x + nx * 2.35 - ny * .5, y: f.y + ny * 2.35 + nx * .5, z: f.z, tx: q.x + qx * 2.1, ty: q.y + qy * 2.1, tz: q.z, ux: nx, uy: ny, uz: 0, fov: area.w > area.h ? 72 : 92, ox: cx, oy: cy, focus: f.x + 20, cut: 1 };
  }
  const near = area.w / area.h > 1.2 ? 34 : 40;
  return { x: f.x - 7, y: Math.max(4, f.y * .75 + 7), z: near, tx: f.x + 4.5, ty: f.y * .92 + 2.2, tz: 0, ux: 0, uy: 1, uz: 0, fov: 2 * Math.atan(Math.tan(24 * Math.PI / 180) * H / area.h) * 180 / Math.PI * (area.w / area.h > 1.2 ? 1 : .95), ox: cx, oy: cy, focus: f.x };
}
function aim(want, dt) {
  if (!shot || snapShot || want.cut || shot.cut) { shot = { ...want }; snapShot = false; return; }
  const k = 1 - Math.exp(-dt * (mode === 'ride' ? 5 : 7)); for (const q in want) if (typeof want[q] === 'number') shot[q] += (want[q] - shot[q]) * k; shot.cut = 0;
}

/* Swipe the scenery or the small map */
let swipe = null;
stage.onpointerdown = e => { if (mode === 'ride' || e.target.closest('button') || swipe) return; slide = null; swipe = { id: e.pointerId, x: e.clientX, pan, v: 0, t: e.timeStamp }; stage.setPointerCapture(e.pointerId); };
stage.onpointermove = e => { if (!swipe || e.pointerId !== swipe.id) return; const was = pan; pan = clampPan(swipe.pan - (e.clientX - swipe.x) / view.ppm); const d = Math.max(1, e.timeStamp - swipe.t); swipe.v = swipe.v * .6 + (pan - was) / d * 400; swipe.t = e.timeStamp; };
stage.onpointerup = stage.onpointercancel = e => { if (!swipe || e.pointerId !== swipe.id) return; if (Math.abs(swipe.v) > 4 && !calm) slide = { from: pan, to: clampPan(pan + clamp(swipe.v * .12, -18, 18)), t: 0, d: .5 }; swipe = null; };
stage.addEventListener('wheel', e => { if (mode === 'edit') { slide = null; pan = clampPan(pan + (e.deltaX || e.deltaY) / view.ppm); } }, { passive: true });
const map = $('map'), ink = map.firstElementChild.getContext('2d');
const mapX = e => { const r = map.getBoundingClientRect(), S = track.S; return (e.clientX - r.left) / r.width * (S[S.length - 1].x - S[0].x + 6) + S[0].x - 3; };
map.onpointerdown = map.onpointermove = e => { if (mode === 'ride' || !(e.buttons & 1)) return; if (e.type === 'pointerdown') map.setPointerCapture(e.pointerId); slide = null; pan = clampPan(mapX(e)); };
function drawMap() {
  const c = ink.canvas, r = Math.min(devicePixelRatio || 1, 2), w = map.clientWidth, h = map.clientHeight; if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); } if (c.height !== Math.round(h * r)) c.height = Math.round(h * r);
  const S = track.S, x0 = S[0].x - 3, kx = w / (S[S.length - 1].x - S[0].x + 6), top = Math.max(E, 24) + 4, ky = (h - 4) / top, X = x => (x - x0) * kx, Y = y => h - 3 - y * ky;
  ink.setTransform(r, 0, 0, r, 0, 0); ink.clearRect(0, 0, w, h);
  if (mode === 'edit') { ink.fillStyle = '#fffaf0'; ink.fillRect(X(pan - view.half), 0, view.half * 2 * kx, h); }
  ink.strokeStyle = '#2c1a4d'; ink.lineWidth = 1.5; ink.setLineDash([5, 4]); ink.beginPath(); ink.moveTo(0, Y(E)); ink.lineTo(w, Y(E)); ink.stroke(); ink.setLineDash([]);
  ink.strokeStyle = COLOUR.rail; ink.lineWidth = 2.5; ink.lineJoin = 'round'; ink.beginPath(); for (let i = 0; i < S.length; i += 3) ink.lineTo(X(S[i].x), Y(S[i].y)); ink.stroke();
  ink.fillStyle = '#2c1a4d'; ink.beginPath(); ink.arc(X(car.x), Y(car.y) - 2, 4.5, 0, 7); ink.fill();
}

/* ---------- The ride ---------- */
let R = null, from = 0, now = 0, fi = 0, popped = 0;
function go() {
  audio(); if (mode === 'ride') return finish(true); if (last && last.won && !base.free) return next();
  world.unpop(); R = ride(level, v, track); R.frames.forEach(f => f.i = 0); let i = 0; for (const f of R.frames) { while (i < track.S.length - 2 && track.S[i + 1].s <= f.s) i++; while (i > 0 && track.S[i].s > f.s) i--; f.i = i; }
  world.setRide(R); slide = null; now = base.spring ? -.22 : 0; fi = 0; from = car.x; popped = 0; mode = 'ride'; last = null; $('checks').innerHTML = ''; panel(); rumble(true); if (base.spring) boing();
}
function advance(dt) {
  const F = R.frames; let rate = 1; const f0 = F[fi]; if (f0.air && f0.t - R.stop.t < .7) rate = .45; now += dt * rate;
  while (fi < F.length - 1 && F[fi + 1].t <= now) fi++;
  const a = F[fi], b = F[Math.min(fi + 1, F.length - 1)], t = clamp((now - a.t) / (b.t - a.t || 1), 0, 1), mix = k => a[k] + (b[k] - a[k]) * t;
  car = { ...a, x: mix('x'), y: mix('y'), z: mix('z'), f: Math.abs(b.f - a.f) > 3 ? a.f : mix('f') };
  const left = clamp(-now / .22, 0, 1); if (left) car.x += (from - car.x) * left; // the spring lets go
  world.setSpring(base.spring ? v[v.length - 1] * left : null); world.reveal(fi); R.pops.forEach((p, i) => { if (p && p <= now && !(popped & 1 << i)) { popped |= 1 << i; world.pop(i); ding(i); } });
  $('speed').firstChild.textContent = Math.round(Math.abs(a.v) * KMH); const g = $('speed').lastChild; g.textContent = `${Math.max(0, a.g).toFixed(1)} g`; g.className = a.g > (base.gmax || 6) ? 'high' : '';
  const [h, m, q] = document.querySelector('.bar').children, tot = Math.max(R.E, .1), hy = a.y; h.style.width = `${hy / tot * 100}%`; m.style.width = `${a.v * a.v / 2 / G / tot * 100}%`; q.style.width = `${Math.max(0, 1 - (hy + a.v * a.v / 2 / G) / tot) * 100}%`;
  rumble(true, Math.abs(a.v), a.air || a.brake && a.v < .5);
  if (fi >= F.length - 1) finish(false);
}
function finish(stopped) {
  rumble(false); mode = 'edit'; const r = R; R = null;
  if (stopped) { world.setRide(null); world.unpop(); park(); tell(base.say); panel(); pan = clampPan(car.x); return; }
  last = r; world.sunk(true); const shown = r.out !== 'home' || base.free ? [] : r.checks.length > 1 ? r.checks.slice(1) : r.checks;
  if (r.won && !base.free) { if (!save.done[save.at]) { save.done[save.at] = 1; keep(); } tell(base.why); fanfare(); if (!calm) [0, 260, 520, 900].forEach((d, i) => setTimeout(() => { if (last === r) world.burst(car.x + (i % 2 ? 8 : -9) + i, car.y + 15 + i * 2, -4, 55, 17); }, d)); }
  else if (base.free && r.out === 'home') { tell(`Top speed ${Math.round(Math.max(...r.frames.map(f => f.v)) * KMH)} km/h, most force ${r.gMax.toFixed(1)} g, ${Math.round(track.len)} metres of track.`); fanfare(); }
  else { tell(why(r)); sad(); }
  $('checks').innerHTML = shown.map(c => `<li class="${c.ok ? 'ok' : ''}">${goal(c)}</li>`).join('');
  let at = r.out === 'back' ? track.S.find(s => s.s >= r.far)?.x : r.out === 'off' ? r.stop.x : car.x; const bad = r.checks.find(c => !c.ok);
  if (r.out === 'home' && bad) at = bad.k === 'gate' ? track.S.find(s => s.s >= r.gateS[bad.j]).x : bad.k === 'balloons' ? base.balloons[r.pops.findIndex(p => !p)][0] : bad.k === 'gmax' ? track.S.find(s => s.s >= r.gMaxS).x : base.n[base.float.n].x;
  pan = clampPan(at); panel();
}
const goal = c => c.k === 'home' ? 'Station' : c.k === 'balloons' ? `${c.got} of ${c.of} balloon${c.of > 1 ? 's' : ''}` : c.k === 'gate' ? c.got === null ? 'Sign' : `${Math.round(c.got)} km/h` : c.k === 'gmax' ? `${c.got.toFixed(1)} g` : `Floated ${c.got.toFixed(1)} s`;
const m1 = x => `${x < 9.95 ? x.toFixed(1) : Math.round(x)} m`;
function why(r) { // says what happened, with the numbers that help
  const S = track.S;
  if (r.out === 'back') {
    let i = S.findIndex(s => s.s >= r.far); const y = S[i].y; let top = y; const loop = S[i].l >= 0; for (; i < S.length - 1 && S[i + 1].y >= S[i].y - 1e-6; i++) top = S[i + 1].y;
    if (top - y < .15) return 'The car used up its speed and stopped just short of the top. Give it a little more energy.';
    return `The car ran out of speed ${m1(top - y)} below the top of the ${loop ? 'loop' : 'hill'}. All its motion had become height${r.heat > .5 ? `, and friction had taken ${m1(r.heat)}` : ''}.`;
  }
  if (r.out === 'off') {
    const p = S.find(s => s.s >= r.stop.s) || S[S.length - 1], sp = Math.round(r.frames.filter(f => !f.air).pop().v * KMH), lim = Math.sqrt(Math.max(0, G * Math.abs(Math.cos(p.f) / p.k))) * KMH;
    if (p.l >= 0) {
      const q = S[track.top[base.n.findIndex((n, i) => n.loop && S[track.at[i]].l === p.l)]], spare = Math.max(0, r.E - r.heat - q.y);
      return `Too slow, so the car fell off. This loop needs the energy ${m1(Math.max(spare + .1, .5 / q.k))} above its top, and there ${spare < .05 ? 'was nothing left' : `were ${m1(spare)}`}.`;
    }
    return `Too fast for this bend. The car left the track at ${sp} km/h, and it holds only up to ${Math.min(sp - 1, Math.floor(lim))}. Give it a gentler curve or less speed.`;
  }
  const c = r.checks.find(c => !c.ok);
  if (!c) return base.say;
  if (c.k === 'balloons') return `The ride works, but ${c.of - c.got === 1 ? 'one balloon is' : `${c.of - c.got} balloons are`} left. The riders pop a balloon when the track passes just below it.`;
  if (c.k === 'gate') { const q = base.gates[c.j], slow = Math.round(c.got) < (q.lo || 0), need = (q.lo && q.hi ? (q.lo + q.hi) / 2 : q.lo || q.hi) / KMH, h = Math.abs(need * need - (c.got / KMH) ** 2) / 2 / G; return `The car passed the sign at ${Math.round(c.got)} km/h, which is too ${slow ? 'slow' : 'fast'}. It needs about ${m1(Math.max(.1, h))} ${slow ? 'more' : 'less'} drop there.`; }
  if (c.k === 'gmax') return `The riders felt ${c.got.toFixed(1)} g here, and the limit is ${base.gmax}. Make this bend wider or the car slower.`;
  return `The riders floated for ${c.got.toFixed(1)} seconds and need ${base.float.t}. Match the hill to the car's own flight: a little faster, or a little more curved.`;
}

/* ---------- Panel ---------- */
function tell(t) { $('msg').textContent = t; }
function panel() {
  const on = mode === 'ride'; $('energy').hidden = $('speed').hidden = !on; $('info').hidden = on; $('handles').hidden = $('lineTag').hidden = on;
  $('ride').textContent = on ? 'Stop' : last && last.won && !base.free ? save.at < DROP - 1 ? 'Next level' : 'Your own track' : last ? 'Ride again' : 'Ride';
  $('undo').disabled = on || !past.length; $('reset').disabled = on; $('hint').disabled = on || base.free || !!(last && last.won); $('levelsB').disabled = $('helpB').disabled = on;
}
const next = () => open(save.at + 1);
$('ride').onclick = go;
$('seat').onclick = () => { save.seat = !save.seat; keep(); seatLabel(); };
const seatLabel = () => $('seat').setAttribute('aria-pressed', save.seat);
$('undo').onclick = () => back(past.pop());
$('reset').onclick = () => { past.push(snap()); back({ v: begin(base), drop: false }); };
$('hint').onclick = () => { // moves the point that is furthest from a track that works
  const good = solve(base), b = snap(), far = free(base).filter(i => v[i] !== good[i]).sort((a, c) => Math.abs(v[c] - good[c]) - Math.abs(v[a] - good[a]));
  if (base.drop && !drop) { past.push(b); drop = true; touched(); reshape(); remember(); label(-1); tell('Now the loop is a teardrop. Try the ride again.'); panel(); return; }
  if (!far.length) { tell('This track works. Press Ride.'); return; }
  const i = far[0]; v[i] = good[i]; if (track && build(level, v).low < 1.4) for (const j of far) v[j] = good[j];
  past.push(b); touched(); reshape(); park(); remember(); grips.forEach(g => label(g.i)); panel();
  const g = grips.find(g => g.i === i); g.el.classList.add('hinted'); setTimeout(() => g.el.classList.remove('hinted'), 2200); slide = { from: pan, to: clampPan(spot(i).x), t: 0, d: calm ? .01 : .6 };
  tell(far.length > 1 ? `This point now fits. ${far.length - 1} more to find.` : 'This was the last one. Press Ride.');
};
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); ding(1); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('levelsB').onclick = () => {
  $('list').innerHTML = CHAPTERS.map((c, ch) => `<h3>${c}</h3><div>${LEVELS.map((l, i) => l.ch !== ch ? '' : `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}" ${i === save.at ? 'aria-current="true"' : ''} aria-label="Level ${i + 1}, ${l.t}${save.done[i] ? ', solved' : ''}">${i + 1}</button>`).join('')}</div>`).join('') + `<h3>No rules</h3><div><button class="wide" data-n="${DROP}" ${save.at === DROP ? 'aria-current="true"' : ''}>${FREE.t}</button></div>`;
  $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.n); } };
$('helpB').onclick = () => { $('help').showModal(); $('help').scrollTop = 0; };
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d || e.target.classList.contains('close')) d.close(); };

/* ---------- Sound ---------- */
let ctx, noise, wind;
function audio() { if (!save.sound) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {} }
function tone(f, at, len, vol, type = 'sine', to = f) { if (!ctx || !save.sound) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); }
function rumble(on, speed = 0, quiet) { // wheels on rails: noise that gets louder and brighter with speed
  if (!ctx) return;
  if (on && !noise && save.sound) { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * .96 + (Math.random() * 2 - 1) * .2; d[i] = q * (1 + .8 * (Math.sin(i / ctx.sampleRate * 6.2832 * 22) > .7)); } noise = ctx.createBufferSource(); noise.buffer = b; noise.loop = true; wind = [ctx.createBiquadFilter(), ctx.createGain()]; wind[0].type = 'lowpass'; wind[0].frequency.value = 200; wind[1].gain.value = 0; noise.connect(wind[0]).connect(wind[1]).connect(ctx.destination); noise.start(); }
  if (!noise) return; const t = ctx.currentTime;
  if (!on || !save.sound) { wind[1].gain.setTargetAtTime(0, t, .08); noise.stop(t + .5); noise = null; return; }
  wind[1].gain.setTargetAtTime(quiet ? .02 : Math.min(.4, speed * .017), t, .05); wind[0].frequency.setTargetAtTime(160 + speed * 75, t, .05); noise.playbackRate.setTargetAtTime(.45 + speed * .045, t, .05);
}
const tick = () => tone(1500, 0, .03, .035, 'triangle'), ding = i => { tone([659, 784, 988][i % 3], 0, .5, .14, 'triangle'); tone(1900, 0, .06, .1); };
const boing = () => tone(120, 0, .5, .25, 'triangle', 620), sad = () => { tone(330, .05, .3, .1, 'triangle', 294); tone(262, .32, .5, .1, 'triangle', 196); };
const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .1 + [0, .13, .26, .39, .6, .73][i], i > 4 ? .9 : .28, .11, 'triangle'));

/* ---------- Every frame ---------- */
let before = 0;
function step(dt) {
  if (mode === 'ride') advance(dt);
  if (slide) { slide.t += dt; const t = clamp(slide.t / slide.d, 0, 1); pan = slide.from + (slide.to - slide.from) * (t * t * (3 - 2 * t)); if (t >= 1) slide = null; }
  aim(mode === 'ride' ? rideShot(car) : editShot(), dt); if ((swipe || slide) && mode === 'edit' && Math.abs(shot.z - editShot().z) < 2) shot = { ...editShot() };
  world.setCar(car, dt); world.seated(mode === 'ride' && save.seat && !car.air);
  world.draw(dt, shot, calm);
  if (mode === 'edit') {
    const X = x => view.cx + (x - shot.x) * view.ppm - area.l, Y = y => view.ground - y * view.ppm - area.t, still = Math.abs(shot.fov - editShot().fov) < 1; $('handles').style.visibility = $('lineTag').style.visibility = still ? '' : 'hidden';
    for (const g of grips) { const p = g.i < 0 ? { x: base.n[g.at].x, y: 0 } : spot(g.i), hw = g.i < 0 ? g.el.offsetWidth / 2 + 10 : 0; let x = X(p.x); if (hw) x = clamp(x, hw, area.w - hw); const y = g.i < 0 ? Y(0) + 8 : Y(p.y); g.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${g.i < 0 ? ' translateX(-50%)' : ''}`; }
    const tw = $('lineTag').offsetWidth, ly = Y(E) - 30, clear = x => !grips.some(g => { if (g.i < 0) return false; const p = spot(g.i), gx = X(p.x), gy = Y(p.y); return gx > x - 34 && gx < x + tw + 34 && gy > ly - 24 && gy < ly + 82; });
    const tx = [area.w - tw - 8, 8, (area.w - tw) / 2, area.w * .25 - tw / 2, area.w * .75 - tw / 2].find(clear) ?? area.w - tw - 8;
    $('lineTag').style.transform = `translate(${tx.toFixed(1)}px,${ly.toFixed(1)}px)`; $('lineTag').textContent = `Energy ${m1(E)}`;
  }
  drawMap();
}
function loop(t) { const dt = Math.min(.05, (t - before) / 1000 || 0); before = t; step(dt); requestAnimationFrame(loop); }
new ResizeObserver(() => { measure(); snapShot = true; }).observe(stage); addEventListener('resize', () => { measure(); snapShot = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) rumble(false); });
soundLabel(); seatLabel();
Promise.race([Promise.all([document.fonts.load('20px Bungee'), document.fonts.load('700 20px Gabarito')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).finally(() => {
  track = build(FREE, begin(FREE)); base = FREE; v = begin(FREE); measure(); open(save.at);
  if (!new URLSearchParams(location.search).has('test')) requestAnimationFrame(loop); else window.game = { step, open, go, world, state: () => ({ mode, last, car, v, pan, base, now }), seat: s => { save.seat = s; }, set: (a, d) => { v = [...a]; drop = !!d; reshape(); park(); grips.forEach(g => label(g.i)); }, cam: s => { shot = s; }, solve };
});
