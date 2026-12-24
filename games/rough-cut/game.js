import { newGame, step, resize, makeRock, hitRock, near, KINDS, GEMS_PER_SHIP } from './engine.js';
import { INK, RED, STONE, drawRock, drawShip, drawBird, drawGem, paintSky, wrapped } from './art.js';
import * as sound from './sound.js';

const $ = id => document.getElementById(id), canvas = $('sky'), c = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let touch = matchMedia('(pointer: coarse)').matches;
let best = 0;
try { best = +localStorage.getItem('rough-cut-best') || 0; } catch {}
const keep = () => { try { localStorage.setItem('rough-cut-best', best); } catch {} };

let g, mode = 'title', k = 1, sky, bits = [], notes = [], shake = 0, beat = 0, hi = false, callOff = 0, demo = 0;
const keys = new Set(), stick = { id: null, x: 0, y: 0, m: 0 }, input = {};
let firing = false, jump = false;

function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 3);
  if (!w || !h) return;
  // A phone shows a smaller sky than a big screen, so that thumbs keep up.
  const area = Math.max(250000, Math.min(560000, 170000 + w * h * .38)), s = Math.sqrt(w * h / area);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  k = s * dpr;
  if (g) resize(g, w / s, h / s); else g = newGame(w / s, h / s);
  sky = paintSky(g.w, g.h, k);
}

function titleSky() {
  g = newGame(g.w, g.h); g.ship = null; g.gap = 1e9; g.wait = 1e9; bits = []; notes = [];
  const kinds = Object.keys(KINDS), wide = innerWidth >= 900 || innerWidth > innerHeight;
  const places = wide ? [[.6, .24], [.84, .2], [.7, .55], [.92, .56], [.55, .82], [.8, .85]] : [[.22, .13], [.7, .1], [.42, .34], [.84, .37], [.12, .44]];
  places.forEach(([x, y], i) => {
    const a = Math.random() * 7;
    g.rocks.push(makeRock(kinds[i % 7], 50, { x: x * g.w, y: y * g.h, vx: Math.cos(a) * 9, vy: Math.sin(a) * 7 }));
  });
  demo = .7;
}
function titleStep(dt) {
  for (const r of g.rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.va * .5 * dt; r.vx *= Math.exp(-.5 * dt); r.vy *= Math.exp(-.5 * dt); }
  if ((demo -= dt) <= 0 && demo > -100) {
    const r = g.rocks.find(o => o.whole), a = Math.random() * 7;
    if (r) { hitRock(g, Object.assign(r, { hits: 1 }), { x: r.x, y: r.y, vx: Math.cos(a), vy: Math.sin(a) }); demo = 1.5; g.ev = g.ev.filter(e => e.type === 'cut'); events(true); }
    else demo = -200;
  }
}

function show(next) {
  mode = next;
  const playing = mode === 'play';
  document.body.classList.toggle('playing', playing);
  $('menu').hidden = playing;
  $('pads').hidden = !(touch && mode !== 'title');
  $('pads').inert = !playing;
  $('hud').hidden = mode === 'title';
  $('score').style.visibility = mode === 'title' ? 'hidden' : '';
  $('pause').hidden = !playing;
  $('quit').hidden = mode !== 'pause';
  $('keys').hidden = mode === 'over';
  $('keys').textContent = touch ? 'Left thumb steers: push further to fly. Hold Fire to shoot. Jump throws you somewhere else in a pinch.'
    : 'Arrow keys or WASD steer and fly, space shoots, Shift jumps somewhere else in a pinch, P pauses.';
  if (mode === 'title') {
    $('title').textContent = 'Rough Cut'; $('go').textContent = 'Play';
    $('text').innerHTML = 'Dull rocks, lovely insides. Shoot to slice them open, right along your line of fire, and grab the gems before the magpie does.' + (best ? ` Your best is <b>${best.toLocaleString('en')}</b>.` : '');
  } else if (mode === 'pause') {
    $('title').textContent = 'Paused'; $('go').textContent = 'Carry on';
    $('text').textContent = `Every ${GEMS_PER_SHIP} gems earn a spare ship. A clean cut through the middle scores double.`;
  } else if (mode === 'over') {
    const record = g.score > best;
    if (record) { best = g.score; keep(); }
    $('title').textContent = 'Out of ships'; $('go').textContent = 'Play again';
    $('text').innerHTML = `<b>${g.score.toLocaleString('en')}</b> points in wave ${g.wave}, with ${g.gemCount} ${g.gemCount === 1 ? 'gem' : 'gems'}${g.clean ? ` and ${g.clean} clean ${g.clean === 1 ? 'cut' : 'cuts'}` : ''}. ` + (record ? 'That is your best yet.' : `Your best is <b>${best.toLocaleString('en')}</b>.`);
  }
  if (!playing) { release(); sound.thrust(false); if (mode !== 'title') $('title').focus({ preventScroll: true }); }
  $('call').classList.toggle('show', false);
}
function release() { keys.clear(); firing = jump = false; stick.id = null; stick.m = 0; $('stick').firstElementChild.style.transform = ''; $('fire').classList.remove('down'); }
function start() {
  sound.wake();
  if (mode !== 'pause') { show('play'); fit(); g = newGame(g.w, g.h); bits = []; notes = []; beat = 1; hudText = ''; }
  else show('play');
  document.activeElement?.blur();
}
$('go').onclick = start;
$('quit').onclick = () => show('over');
$('pause').onclick = () => mode === 'play' && show('pause');
const label = () => { $('sound').textContent = sound.on ? 'Sound on' : 'Sound off'; };
$('sound').onclick = e => { sound.wake(); sound.toggle(); label(); if (mode === 'play') e.currentTarget.blur(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') show('pause'); });
addEventListener('blur', release);

// Keyboard
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', Space: 'f', ShiftLeft: 'j', ShiftRight: 'j', ArrowDown: 'x', KeyS: 'x' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (mode === 'play') show('pause'); else if (mode === 'pause') start(); return; }
  if (mode !== 'play') { if (e.code === 'Enter' && !e.target.closest('button, a')) start(); return; }
  const m = MAP[e.code];
  if (!m || (m === 'f' && e.target.closest('button, a'))) return;
  e.preventDefault(); keys.add(e.code);
  if (m === 'j' && !e.repeat) jump = true;
});
addEventListener('keyup', e => keys.delete(e.code));
const held = m => [...keys].some(code => MAP[code] === m);

// Thumbs. The left half of the sky works as a stick too, and the right half as the fire button.
const knob = $('stick').firstElementChild;
function steer(e) {
  let x = (e.clientX - stick.cx) / 56, y = (e.clientY - stick.cy) / 56;
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  stick.x = x; stick.y = y; stick.m = Math.min(m, 1);
  knob.style.transform = `translate(${x * 44}px,${y * 44}px)`;
}
function grab(e, floating) {
  if (stick.id !== null) return;
  const r = $('stick').getBoundingClientRect();
  stick.id = e.pointerId;
  stick.cx = floating ? e.clientX : r.left + r.width / 2; stick.cy = floating ? e.clientY : r.top + r.height / 2;
  steer(e);
}
const triggers = new Set();
function press(e) { triggers.add(e.pointerId); firing = true; $('fire').classList.add('down'); }
const down = (el, fn) => el.addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); sound.wake(); fn(e); });
down($('stick'), e => grab(e, false));
down($('fire'), press);
down($('jump'), () => { jump = true; });
down(canvas, e => { if (e.pointerType === 'mouse') return; e.clientX < innerWidth / 2 ? grab(e, true) : press(e); });
addEventListener('pointermove', e => { if (e.pointerId === stick.id) steer(e); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
  if (e.pointerId === stick.id) { stick.id = null; stick.m = 0; knob.style.transform = ''; }
  if (triggers.delete(e.pointerId) && !triggers.size) { firing = false; $('fire').classList.remove('down'); }
});
addEventListener('pointerdown', e => { // a touch on a laptop with both
  if (e.pointerType === 'touch' && !touch) { touch = true; show(mode); fit(); }
}, true);
for (const type of ['touchmove', 'gesturestart', 'dblclick']) document.addEventListener(type, e => e.preventDefault(), { passive: false });

function call(big, small, time = 2.6) {
  $('call').firstElementChild.textContent = big; $('call').lastElementChild.textContent = small;
  $('call').classList.add('show'); callOff = time;
}
function spray(x, y, colors, n, speed, size) {
  if (calm) n = Math.ceil(n / 3);
  for (let i = 0; i < n && bits.length < 260; i++) {
    const a = Math.random() * 7, v = speed * (.25 + Math.random());
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: a * 3, va: Math.random() * 14 - 7, s: size * (.5 + Math.random()), life: .35 + Math.random() * .5, col: colors[Math.random() * colors.length | 0] });
  }
}
function events(quiet) {
  for (const e of g.ev.splice(0)) {
    if (!quiet && e.type !== 'cut') play(e);
    if (e.type === 'cut') {
      if (!quiet) { sound.play.cut(e.r); if (e.clean) sound.play.clean(); shake = Math.max(shake, e.r / 14); }
      spray(e.x, e.y, [...STONE[e.kind].bands, ...STONE[e.kind].skin], 12, 130, 4.5);
      bits.push({ line: true, x: e.x, y: e.y, a: e.dir, s: e.r * 1.5, life: .16, vx: 0, vy: 0, va: 0, clean: e.clean });
    }
  }
}
function play(e) {
  sound.play[e.type]?.();
  if (e.type === 'burst') spray(e.x, e.y, [STONE[e.kind].gem, '#fff', ...STONE[e.kind].skin], 12, 120, 4);
  if (e.type === 'ding') spray(e.x, e.y, ['#fff3c4', '#ff9d1e'], 6, 150, 3);
  if (e.type === 'points') { notes.push({ x: e.x, y: e.y, text: e.label ? e.label + ' ' + e.n : '' + e.n, big: !!e.label, life: e.label ? 1.1 : .7 }); }
  if (e.type === 'crash') { spray(e.x, e.y, [RED, '#8e1f12', '#ffd24a', '#e8f6ff'], 26, 170, 7); shake = 11; navigator.vibrate?.(120); }
  if (e.type === 'birdhit') spray(e.x, e.y, ['#10131f', '#fff', '#1a4fa0'], 18, 120, 6);
  if (e.type === 'jump' || e.type === 'land') spray(e.x, e.y, ['#fff', RED], 12, 110, 4);
  if (e.type === 'extra') call('Spare ship', `${g.gemCount} gems collected`, 2);
  if (e.type === 'wave') {
    const one = KINDS[e.kinds[0]];
    if (e.kinds.length === 1) call(one.name, `Wave ${e.wave}. ${one.note}`, 3.4);
    else call('Wave ' + e.wave, e.kinds.map((x, i) => i ? KINDS[x].name.toLowerCase() : KINDS[x].name).join(', '), 3);
  }
  if (e.type === 'over') show('over');
}

const shipIcon = '<svg viewBox="-13 -19 26 32" aria-hidden="true"><g stroke="#152347" stroke-width="1.8" stroke-linejoin="round"><path d="M-6-1-12.500 13-4 9ZM6-1 12.500 13 4 9Z" fill="#8e1f12"/><path d="M0-13Q-9-5-6.500 10H6.500Q9-5 0-13Z" fill="#e0391f"/><path d="M0-18-4.400-9H4.400Z" fill="#ffd24a"/><circle cy="1.500" r="4.500" fill="#e8f6ff"/></g></svg>';
const gemIcon = '<svg viewBox="-9 -8 18 17" aria-hidden="true"><path d="M-8-3-4.500-7H4.500L8-3 0 8Z" fill="#2a74d0" stroke="#152347" stroke-width="1.600" stroke-linejoin="round"/><path d="M-4.500-7H4.500L2.600-3H-2.600Z" fill="#fff" opacity=".8"/></svg>';
let hudText = '', shown = '';
function hud() {
  const spare = Math.max(0, g.lives - (g.ship ? 1 : 0)), text = spare + ' ' + g.gemCount;
  if (shown !== g.score) $('score').textContent = (shown = g.score).toLocaleString('en');
  if (text !== hudText) {
    hudText = text;
    $('lives').innerHTML = (spare > 4 ? shipIcon + spare : shipIcon.repeat(spare)) + `<i hidden>${spare} spare ships</i>`;
    $('gems').innerHTML = gemIcon + `${g.gemCount % GEMS_PER_SHIP} / ${GEMS_PER_SHIP}`;
  }
  $('jump').classList.toggle('wait', !g.ship || g.ship.jump > 0);
}

function draw(t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sky, 0, 0, canvas.width, canvas.height);
  const j = calm ? 0 : shake;
  c.setTransform(k, 0, 0, k, (Math.random() - .5) * j * k, (Math.random() - .5) * j * k);
  for (const r of g.rocks) wrapped(c, g, r, r.r + 4, () => drawRock(c, r, k));
  for (const m of g.gems) if (m.life > 2 || m.life * 6 % 1 > .35) wrapped(c, g, m, 14, () => { c.rotate(Math.sin(t * 2 + m.a) * .3); drawGem(c, m.kind, 1.05 + Math.sin(t * 5 + m.a) * .06); });
  for (const p of g.pebbles) wrapped(c, g, p, 8, () => { c.fillStyle = '#10131f'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.stroke(); });
  for (const s of g.shots) wrapped(c, g, s, 14, () => {
    c.rotate(Math.atan2(s.vy, s.vx)); c.fillStyle = RED; c.strokeStyle = '#fff'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(8, 0); c.lineTo(0, -3); c.lineTo(-10, 0); c.lineTo(0, 3); c.closePath(); c.stroke(); c.fill();
  });
  if (g.bird) { c.save(); c.translate(g.bird.x, g.bird.y); c.scale(1.15, 1.15); drawBird(c, g.bird); c.restore(); }
  const s = g.ship;
  if (s) wrapped(c, g, s, 30, () => {
    if (s.safe > 0) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 23 + Math.sin(t * 9) * 1.5, 0, 7); c.stroke(); }
    c.rotate(s.a); c.scale(1.12, 1.12); drawShip(c, s.thrust, t);
  });
  for (const b of bits) {
    c.save(); c.translate(b.x, b.y); c.rotate(b.a);
    if (b.line) { c.fillStyle = b.clean ? '#ffd24a' : '#fff'; const w = b.life * 26; c.beginPath(); c.moveTo(-b.s, 0); c.lineTo(0, -w); c.lineTo(b.s, 0); c.lineTo(0, w); c.fill(); }
    else { const z = b.s * Math.min(1, b.life * 4); c.fillStyle = b.col; c.strokeStyle = INK; c.lineWidth = .9; c.beginPath(); c.moveTo(z, 0); c.lineTo(-z * .7, -z * .8); c.lineTo(-z * .5, z * .9); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const n of notes) {
    c.globalAlpha = Math.min(1, n.life * 4); c.font = `700 ${n.big ? 22 : 18}px Grenze, serif`;
    const half = c.measureText(n.text).width / 2 + 6, x = Math.max(half, Math.min(g.w - half, n.x)), y = Math.max(20, n.y);
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeText(n.text, x, y); c.fillStyle = n.big ? '#b32812' : INK; c.fillText(n.text, x, y);
  }
  c.globalAlpha = 1;
}
function advance(dt) {
  if (mode === 'pause') return;
  if (mode === 'title') titleStep(dt);
  else {
    input.aim = stick.id !== null && stick.m > .22 ? Math.atan2(stick.y, stick.x) : null;
    input.turn = (held('r') ? 1 : 0) - (held('l') ? 1 : 0);
    input.thrust = held('u') || (stick.id !== null && stick.m > .68);
    input.fire = firing || held('f'); input.jump = jump; jump = false;
    step(g, input, dt); events();
    if (mode === 'play') {
      sound.thrust(g.ship?.thrust);
      if (g.rocks.length && g.ship && (beat -= dt) <= 0) { // the pulse quickens as the sky empties
        const left = g.rocks.reduce((a, r) => a + r.area, 0) / (6600 * 5);
        beat = .34 + Math.min(1, left) * .6; sound.play.beat(hi = !hi);
      }
    }
  }
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.life -= dt; }
  for (const n of notes) { n.y -= 24 * dt; n.life -= dt; }
  bits = bits.filter(b => b.life > 0); notes = notes.filter(n => n.life > 0);
  shake = Math.max(0, shake - 26 * dt);
  if (callOff > 0 && (callOff -= dt) <= 0) $('call').classList.remove('show');
}
let last = 0, owed = 0;
function frame(now) {
  owed = Math.min(owed + (now - last) / 1000, .1); last = now;
  while (owed >= 1 / 120) { advance(1 / 120); owed -= 1 / 120; }
  if (mode !== 'title') hud();
  draw(now / 1000);
  requestAnimationFrame(frame);
}
label(); show('title'); fit(); titleSky();
new ResizeObserver(fit).observe(canvas);
document.fonts?.load('700 20px Grenze');
if (location.hash === '#test') window.game = { get g() { return g; }, start, show, call, hitRock, makeRock, near, bits: () => bits };
requestAnimationFrame(t => { last = t; frame(t); });
