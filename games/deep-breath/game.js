import { carve, start, step, pilot, balance, weight, buoyancy, pressure, bagVolume, airAt } from './engine.js';
import { LEVELS, FREE, CHAPTERS } from './levels.js';
import * as art from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('deep-breath') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('deep-breath', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, out, hiss, hum;
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = save.sound ? .5 : 0; out.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(); n.buffer = b; n.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; hiss = ac.createGain(); hiss.gain.value = 0; n.connect(f).connect(hiss).connect(out); n.start();
  const o = ac.createOscillator(), l = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 62; l.type = 'lowpass'; l.frequency.value = 210; hum = ac.createGain(); hum.gain.value = 0; o.connect(l).connect(hum).connect(out); o.start();
}
function note(f, at = 0, len = .3, vol = .2, type = 'sine', to) { if (!ac || !save.sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
const SOUNDS = { pearl: () => { note(880, 0, .35); note(1320, .07, .5); }, photo: () => { note(2400, 0, .05, .15, 'square'); note(1500, .07, .06, .12, 'square'); note(1047, .2, .5); }, grab: () => { note(180, 0, .25, .4, 'triangle', 90); note(520, .1, .3, .12); }, bump: () => note(120, 0, .35, .6, 'triangle', 48), crushed: () => { note(300, 0, .8, .4, 'sawtooth', 40); }, won: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .12, .6, .2)) };

/* ---------- A dive ---------- */
let n, level, field, cave, s, sliders = [], mode, demo = false, keys = {}, eng = 0, bubbles = [], shoal = [], pop = [], flash = 0, prev, face = 1, tilt = 0, prop = 0, time = 0, moved = false, spots = {}, dockFloor = 0;
const NAMES = { tank: 'Water', tower: 'Tower', bag: 'Balloon' };

function open(i) {
  n = clamp(i | 0, 0, LEVELS.length); save.at = n; keep(); level = LEVELS[n] || FREE; field = carve(level); demo = false; paint();
  $('sliders').innerHTML = ''; sliders = ['tank', 'tower', 'bag'].filter(k => level.sub[k]).map(slider); $('bottle').hidden = !level.sub.air;
  const r = (a, b) => a + Math.random() * (b - a); shoal = []; for (let q = 0; q < 400 && shoal.length < 6; q++) { const x = r(3, level.w - 3), y = r(Math.max(2, level.y0), level.y1); if (field.at(x, y) > 2.4 && field.at(x, y) < 8.5 && airAt(level, x) < y - 2 && Math.abs(x - level.start[0]) > 6) shoal.push({ x, y, d: Math.random() < .5 ? 1 : -1, col: ['#ffe07a', '#fff', '#ff9db5', '#ffb03a'][q % 4], m: Array.from({ length: 5 }, () => [r(-1.6, 1.6), r(-1, 1)]) }); }
  dockFloor = level.dock[1]; while (field.at(level.dock[0], dockFloor) > -.4 && dockFloor < level.y1) dockFloor += .3;
  restart();
}
function restart() {
  s = start(level, field); prev = { x: s.x, y: s.y }; mode = 'play'; moved = false; bubbles = []; pop = []; face = 1; tilt = 0; acc = 0;
  spots = s.photos.map(o => { let best = [-9, 0, 0]; for (const [dx, dy] of [[5.6, 0], [-5.6, 0], [5, 3], [-5, 3], [5, -3], [-5, -3], [0, 5.4], [0, -5.4]]) { const d = field.at(o.x + dx, o.y + dy) - Math.abs(dy) * .2; if (d > best[0] + .3) best = [d, dx, dy]; } return { x: o.x + best[1], y: o.y + best[2], f: best[1] > 0 ? -1 : 1 }; });
  $('name').textContent = level.free ? level.t : `${n + 1}. ${level.t}`; $('msg').textContent = level.say; $('medal').hidden = $('after').hidden = true; $('card').classList.remove('away'); $('show').hidden = !!level.free; goals(); aim(true);
}
function goals() {
  const count = (a, one, many) => a.length ? `${many} ${a.filter(o => o.got).length}/${a.length}` : '', all = [count(s.pearls, '', 'Pearls'), count(s.photos, '', 'Photos'), count(s.cargo, '', 'Cargo')].filter(Boolean).join('   ');
  $('goals').textContent = level.free ? 'Open water' : s.ready ? 'Now to the dock' : all || 'To the dock'; $('goals').style.whiteSpace = 'pre'; $('goals').style.opacity = moved && mode === 'play' ? 1 : 0;
}
function begin() { if (moved || mode !== 'play') return; moved = true; $('card').classList.add('away'); goals(); }
function takeOver() { audio(); if (demo) stopDemo(); }
function stopDemo() { demo = false; $('show').textContent = 'Show me'; $('show').setAttribute('aria-pressed', false); }
function finish() {
  mode = 'over'; eng = 0; const won = s.over === 'won', clean = won && s.bumps === 0, watched = demo; if (demo) stopDemo();
  if (won && !watched) { save.done[n] = Math.max(save.done[n] || 0, clean ? 2 : 1); keep(); }
  const last = n === LEVELS.length - 1; $('name').textContent = won ? (watched ? 'That is one way to do it' : last ? 'Every dive done' : 'Safely docked') : 'The hull gave in'; $('msg').textContent = won ? level.why : `Too deep for too long. This hull takes ${level.limit} bar, so stay above ${(level.limit - 1) * 10} metres.`;
  $('medal').hidden = !won || watched; $('medal').textContent = clean ? '★ Not a single hard bump' : `${s.bumps} hard bump${s.bumps === 1 ? '' : 's'}. Get through without one for a star.`;
  $('after').hidden = false; $('next').hidden = !won || watched; $('next').textContent = last ? 'Open water' : 'Next dive'; $('again').textContent = won && !watched ? 'Dive again' : watched ? 'Your turn' : 'Try again'; $('card').classList.remove('away'); goals();
}

/* ---------- Sliders: up always means up in the water ---------- */
function slider(k, i) {
  const max = level.sub[k][0], el = document.createElement('div'), H = 22; el.className = 'slider'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-orientation', 'vertical'); el.setAttribute('aria-label', { tank: 'Water in the tank', tower: 'Tower size', bag: 'Air in the balloon' }[k]); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', max);
  el.innerHTML = `<div class="fill ${k}"></div><div class="mark"><i></i></div><div class="grip"></div><div class="name">${NAMES[k]}<b></b></div>`; const [fill, mark, grip, name] = el.children;
  const flip = k === 'tank', pos = v => { const f = clamp(v / max, 0, 1); return flip ? f : 1 - f; }; let hold = null, shown = '';
  const set = v => { takeOver(); begin(); s.want[k] = clamp(v, 0, max); };
  el.onpointerdown = e => { if (mode !== 'play') return; takeOver(); hold = { id: e.pointerId, y: e.clientY, v: s.want[k] }; try { el.setPointerCapture(e.pointerId); } catch {} };
  el.onpointermove = e => { if (!hold || e.pointerId !== hold.id || mode !== 'play') return; const d = (e.clientY - hold.y) / (el.clientHeight - H) * max; if (Math.abs(e.clientY - hold.y) > 1 || moved) set(hold.v + (flip ? d : -d)); };
  el.onpointerup = el.onpointercancel = e => { if (hold?.id === e.pointerId) hold = null; };
  el.ondragstart = e => e.preventDefault(); $('sliders').append(el);
  const nudge = d => { if (mode === 'play') set(s.want[k] + d * max * (flip ? -1 : 1)); };
  return { k, i, nudge, draw() {
    const h = el.clientHeight - H, y = v => H / 2 + pos(v) * h, a = y(s[k]); if (flip) { fill.style.top = 0; fill.style.height = `${a}px`; } else { fill.style.top = `${a}px`; fill.style.height = `${h + H - a}px`; }
    grip.style.top = `${y(s.want[k])}px`; const b = balance(s, k), off = b < -.02 || b > max + .02; mark.style.top = `${y(b)}px`; mark.style.opacity = off ? .35 : 1; mark.classList.toggle('on', Math.abs(weight(s) - buoyancy(s)) < .06);
    const low = pos(s.want[k]) < .42; name.style.top = low ? 'auto' : '6px'; name.style.bottom = low ? '6px' : 'auto';
    const text = k === 'tank' ? `${s.tank.toFixed(1)} t` : k === 'tower' ? `${s.tower.toFixed(1)} m³` : `${bagVolume(s).toFixed(1)} m³`; if (text !== shown) { name.lastChild.textContent = shown = text; el.setAttribute('aria-valuenow', s.want[k].toFixed(2)); el.setAttribute('aria-valuetext', text); }
  } };
}

/* ---------- Engine buttons and keys ---------- */
const press = { left: new Set(), right: new Set() };
for (const side of ['left', 'right']) { const el = $(side); el.onpointerdown = e => { if (mode !== 'play') return; takeOver(); begin(); press[side].add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch {} }; el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => press[side].delete(e.pointerId); el.oncontextmenu = e => e.preventDefault();
  el.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (mode === 'play') { takeOver(); begin(); press[side].add('key'); } } }; el.onkeyup = el.onblur = () => press[side].delete('key'); }
$('view').oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 's', 'PageUp', 'PageDown'].includes(k)) { e.preventDefault(); if (mode === 'play') { takeOver(); begin(); keys[k] = true; } }
  if (k === 'r') restart();
});
addEventListener('keyup', e => { delete keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; }); const letGo = () => { keys = {}; press.left.clear(); press.right.clear(); }; addEventListener('blur', letGo);

/* ---------- Camera and painting ---------- */
const view = $('view'), c = view.getContext('2d'); let W = 0, H = 0, dpr = 1, ppm = 10, cam = { x: 0, y: 0, w: 1, h: 1 }, acc = 0;
function measure() { const r = $('stage').getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 3); view.width = Math.round(W * dpr); view.height = Math.round(H * dpr); }
function paint() {
  measure(); const M = art.M; ppm = Math.max(clamp(Math.min(W / 37, H / 27), 7, 26), W / (level.w + 2 * M - 1), H / (level.y1 - level.y0 + 2 * M - 1)); cave = art.Cave(level, field, ppm * dpr, n);
}
function aim(now, dt = 0) {
  cam.w = W / 2 / ppm; cam.h = H / 2 / ppm; const M = art.M, k = now ? 1 : 1 - Math.exp(-dt * 2.4), tx = clamp(s.x + s.vx * 1.5, cam.w - M, level.w + M - cam.w), ty = clamp(s.y + s.vy * 2.2 - (mode === 'over' || !moved ? Math.min(($('card').offsetTop + $('card').offsetHeight) / 2 / ppm, cam.h * .72) : 0), level.y0 - M + cam.h, level.y1 + M - cam.h); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}
function bubble(x, y, k = 1) { if (bubbles.length < 120) bubbles.push({ x, y, r: (.08 + Math.random() * .2) * k, p: Math.random() * 6, l: 0 }); }

function draw(x, y) {
  const t = time, real = [s.x, s.y]; s.x = x; s.y = y; c.setTransform(1, 0, 0, 1, 0, 0); const k = ppm * dpr; c.setTransform(k, 0, 0, k, (W / 2 - cam.x * ppm) * dpr, (H / 2 - cam.y * ppm) * dpr); c.lineCap = c.lineJoin = 'round';
  art.water(c, level, cave, cam, calm ? 0 : t); art.air(c, level, cam, t); art.kelp(c, cave, calm ? 0 : t);
  for (const g of shoal) for (const [a, b] of g.m) art.fish(c, g.x + a, g.y + b + Math.sin(t + a * 3) * .15, g.d, t, g.col);
  if (!level.free) art.dock(c, level.dock[0], level.dock[1], dockFloor, s.ready, t);
  s.photos.forEach((o, i) => { art.animal(c, o.who, spots[i].x, spots[i].y, spots[i].f, t + i * 3); art.ring(c, o, t); });
  for (const o of s.cargo) if (!o.got) art.cargo(c, o.kind, o.x, o.y, o.kind === 'iron' ? -.12 : 0);
  const look = { face, tilt, prop, mood: s.over === 'won' ? 1 : s.squeeze > .3 || s.over === 'crushed' || s.t - (s.lastBump ?? -9) < 1 ? -1 : 0 }; art.beam(c, s, look); art.sub(c, s, t, look);
  for (const o of s.pearls) if (!o.got) art.pearl(c, o.x, o.y, t);
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .07; for (const b of bubbles) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke(); }
  c.drawImage(cave.el, -art.M, level.y0 - art.M, cave.W, cave.H);
  /* depth marks */
  const L = cam.x - cam.w, R = cam.x + cam.w, px = 1 / ppm; c.textBaseline = 'alphabetic'; c.textAlign = 'right'; c.font = `700 ${15 * px}px Gabarito, sans-serif`;
  for (let d = 0; d < level.y1 + 12; d += 10) if (d > 0) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5 * px; c.setLineDash([2 * px, 9 * px]); c.beginPath(); c.moveTo(L, d); c.lineTo(R, d); c.stroke(); c.setLineDash([]); tag(`${d} m, ${1 + d / 10} bar`, R - 10 * px, d - 6 * px, '#fff'); }
  if (level.limit) { const d = (level.limit - 1) * 10; c.strokeStyle = '#ff2b52'; c.lineWidth = 4 * px; c.setLineDash([12 * px, 9 * px]); c.beginPath(); c.moveTo(L, d); c.lineTo(R, d); c.stroke(); c.setLineDash([]); c.textAlign = 'left'; tag(`Hull limit ${level.limit} bar`, L + 12 * px, d - 8 * px, '#fff', '#c21f52'); }
  c.textAlign = 'left'; (level.layers || []).forEach(([d, r], i, all) => (all[i + 1]?.[0] ?? 999) > cam.y - cam.h + 80 * px && tag(r <= 1 ? 'Fresh water' : r > 1.1 ? 'Brine' : r > 1.03 ? 'Very salty water' : 'Sea water', L + 12 * px, Math.max(d, cam.y - cam.h + (moved ? 44 * px : 0)) + 20 * px, '#fff'));
  if (mode === 'play') { const top = (s.bag > .05 || level.sub.bag ? 5 : 2.4 + s.tower * .4) + (s.held.some(o => o.kind === 'barrel') ? .8 : 0), low = 1.6 + (s.held.some(o => o.kind !== 'barrel') ? 1.7 : 0); art.forces(c, s, weight(s), buoyancy(s), top, low); }
  /* the way to the dock, once everything is found */
  if (s.ready && !level.free && mode === 'play') { const dx = level.dock[0] - cam.x, dy = level.dock[1] - cam.y, m = 26 * px; if (Math.abs(dx) > cam.w || Math.abs(dy) > cam.h) { const f = Math.min((cam.w - m) / Math.abs(dx || 1), (cam.h - (dy < 0 ? 70 * px : m)) / Math.abs(dy || 1)), X = cam.x + dx * f, Y = cam.y + dy * f; c.save(); c.translate(X, Y); c.fillStyle = art.INK; c.beginPath(); c.arc(0, 0, 19 * px, 0, 7); c.fill(); c.rotate(Math.atan2(dy, dx)); c.fillStyle = '#8dff9d'; c.beginPath(); c.moveTo(14 * px, 0); c.lineTo(-9 * px, -8 * px); c.lineTo(-4 * px, 0); c.lineTo(-9 * px, 8 * px); c.fill(); c.restore(); } }
  for (const p of pop) { c.globalAlpha = 1 - p.l; c.strokeStyle = p.col; c.lineWidth = .25; c.beginPath(); c.arc(p.x, p.y, .8 + p.l * 2.6, 0, 7); c.stroke(); c.globalAlpha = 1; }
  if (s.squeeze > 0) { c.fillStyle = `rgba(194,31,82,${clamp(s.squeeze / 3, 0, 1) * .45})`; c.fillRect(L, cam.y - cam.h, cam.w * 2, cam.h * 2); }
  if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * (calm ? .3 : .75)})`; c.fillRect(L, cam.y - cam.h, cam.w * 2, cam.h * 2); }
  [s.x, s.y] = real;
}
function tag(text, x, y, col, back = 'rgba(58,20,64,.55)') { const px = 1 / ppm, w = c.measureText(text).width, a = c.textAlign === 'right' ? x - w : x; c.fillStyle = back; c.beginPath(); c.roundRect(a - 6 * px, y - 14 * px, w + 12 * px, 19 * px, 6 * px); c.fill(); c.fillStyle = col; c.fillText(text, x, y); }

function gauges() {
  const W = weight(s), B = buoyancy(s), d = W - B, y = Math.max(0, s.y), put = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
  put('gW', `${W.toFixed(1)} t`); put('gB', `${B.toFixed(1)} t`); put('sign', Math.abs(d) < .06 ? '=' : d > 0 ? '>' : '<'); put('gD', `${y.toFixed(0)} m`); put('gP', `${pressure(y).toFixed(1)} bar`); sliders.forEach(q => q.draw());
  if (level.sub.air) { const f = s.air / level.sub.air[0]; $('bottle').querySelector('i').style.height = `${f * 100}%`; $('bottle').lastChild.textContent = `${s.air.toFixed(0)} m³`; $('bottle').classList.toggle('low', f < .25); }
}

/* ---------- Clock ---------- */
const DT = 1 / 60;
function tick() {
  prev.x = s.x; prev.y = s.y; if (mode !== 'play') return;
  const up = (keys.ArrowUp || keys.PageUp ? 1 : 0) - (keys.ArrowDown || keys.PageDown ? 1 : 0), two = (keys.w ? 1 : 0) - (keys.s ? 1 : 0); if (up) sliders[0].nudge(up * DT * .45); if (two) (sliders[1] || sliders[0]).nudge(two * DT * .45);
  if (demo) eng = pilot(s); else eng = (press.right.size || keys.ArrowRight ? 1 : 0) - (press.left.size || keys.ArrowLeft ? 1 : 0);
  if (!moved && !demo) return; step(s, DT, eng);
  for (const [what, x, y] of s.events.splice(0)) { SOUNDS[what]?.(); if (what === 'photo') flash = 1; if (what === 'pearl' || what === 'grab') pop.push({ x, y, l: 0, col: '#fff' }); if (what === 'bump') for (let i = 0; i < 7; i++) bubble(x, y, 1.2); goals(); }
  if (s.pumping > .1 && Math.random() < .5) bubble(s.x - face * (1 + Math.random()), s.y + (level.sub.bag && !level.sub.tank ? -3 : 1), .8); if (s.spill > 0) bubble(s.x, s.y - 4, 1.4); if (eng && Math.random() < .3) bubble(s.x - face * 3.2, s.y + Math.random() - .5, .7);
  if (s.over) finish(); else if (s.air < .05 && !s.told && weight(s) > buoyancy(s) + .1 && s.vy > -.05) { s.told = true; $('name').textContent = 'The bottle is empty'; $('msg').textContent = 'Without air you cannot push any more water out. If you are stuck, restart the dive and take in less water.'; $('card').classList.remove('away'); setTimeout(() => { if (mode === 'play') $('card').classList.add('away'); }, 6000); }
}
let then = 0;
function frame(now) {
  const dt = Math.min(.1, (now - then) / 1000 || 0); then = now;
  if (!document.querySelector('dialog[open]')) {
    acc += dt; time += dt; while (acc >= DT) { acc -= DT; tick(); }
    face += (s.dir - face) * (1 - Math.exp(-dt * 9)); tilt += (clamp(s.vy * .07, -.16, .16) * s.dir - tilt) * (1 - Math.exp(-dt * 4)); prop += dt * (eng ? 22 : Math.abs(s.vx) * 2 + 1); flash = Math.max(0, flash - dt * 2.2);
    for (const b of bubbles) { b.l += dt; b.y -= dt * (1.2 + b.r * 5); b.x += Math.sin(b.l * 5 + b.p) * dt * .5; } bubbles = bubbles.filter(b => b.l < 5 && field.at(b.x, b.y) > b.r && b.y > airAt(level, b.x)); for (const p of pop) p.l += dt * 1.8; pop = pop.filter(p => p.l < 1);
    for (const g of shoal) { g.x += g.d * dt * 1.1; if (field.at(g.x + g.d * 3, g.y) < 1.4 || g.x < 3 || g.x > level.w - 3) g.d *= -1; }
    aim(false, dt); const a = acc / DT; draw(prev.x + (s.x - prev.x) * a, prev.y + (s.y - prev.y) * a); gauges();
    $('left').classList.toggle('on', eng < 0); $('right').classList.toggle('on', eng > 0);
    if (hiss) { const q = ac.currentTime, on = mode === 'play'; hiss.gain.setTargetAtTime(on ? clamp((s.pumping || 0) * .12, 0, .2) : 0, q, .05); hum.gain.setTargetAtTime(on && eng ? .13 : 0, q, .1); }
  } else if (hiss) { hiss.gain.value = hum.gain.value = 0; }
  requestAnimationFrame(frame);
}

/* ---------- Buttons ---------- */
$('next').onclick = () => { audio(); open(n + 1); }; $('again').onclick = () => { audio(); restart(); }; $('retry').onclick = () => { audio(); stopDemo(); restart(); };
$('show').onclick = () => { audio(); if (demo) { stopDemo(); restart(); return; } restart(); demo = true; moved = true; $('show').textContent = 'Stop'; $('show').setAttribute('aria-pressed', true); $('card').classList.add('away'); goals(); };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); audio(); if (out) out.gain.value = save.sound ? .5 : 0; soundLabel(); }; soundLabel();
$('levelsB').onclick = () => {
  letGo(); $('list').innerHTML = CHAPTERS.map((t, ch) => `<h3>${t}</h3><div>${LEVELS.map((l, i) => l.ch === ch ? `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}${save.done[i] > 1 ? ' star' : ''}" ${i === n ? 'aria-current="true"' : ''} aria-label="Dive ${i + 1}, ${l.t}${['', ', done', ', done with a star'][save.done[i] || 0]}">${i + 1}</button>` : '').join('')}</div>`).join('') + `<h3>For fun</h3><div><button class="wide" data-n="${LEVELS.length}">Open water</button></div>`; $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('[data-n]'); if (b) { $('levels').close(); open(+b.dataset.n); } };
$('helpB').onclick = () => { letGo(); $('help').showModal(); }; for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; }
$('trio').innerHTML = [[58, 44, 24], [160, 34, 34], [262, 24, 44]].map(([x, up, down]) => { const a = (y, l, d, f) => `<path d="M${x - 5} ${y}v${d * (l - 14)}h-8l13 ${d * 14}l13 ${-d * 14}h-8v${-d * (l - 14)}z" fill="${f}" stroke="#3a1440" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/>`; return a(52, up, -1, '#fff') + a(74, down, 1, '#ff4f7b') + `<rect x="${x - 34}" y="48" width="66" height="29" rx="14" fill="#ffd23f"/><circle cx="${x + 20}" cy="62" r="10" fill="#c9f7ef" stroke="#3a1440" stroke-width="3"/>`; }).join('');
let resizing; new ResizeObserver(() => { clearTimeout(resizing); resizing = setTimeout(() => { const r = $('stage').getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { paint(); aim(true); } }, 120); }).observe($('stage'));
document.addEventListener('visibilitychange', () => { then = 0; letGo(); if (document.hidden) ac?.suspend(); else if (ac) ac.resume(); });

open(save.at); requestAnimationFrame(t => { then = t; frame(t); });
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { open, get s() { return s; }, get cave() { return cave; }, cam, run(sec) { for (let i = 0; i < sec * 60 && mode === 'play'; i++) tick(); aim(true); }, LEVELS };
