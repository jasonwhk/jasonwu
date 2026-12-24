import { Match, RIVALS, W, H, LINE, R } from './engine.js';
import { animal, ball, treat, cloud, court, PLACES, CREAM, BALL } from './art.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), T = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOLK = {
  doris: { n: 'Doris', d: 'A caterpillar. She is slow, but she really tries.', w: 'Doris goes home to eat a lettuce.' },
  bruno: { n: 'Bruno', d: 'Long rallies make him sleepy.', w: 'Bruno did not mind. He was asleep for some of it.' },
  zip: { n: 'Zip', d: 'A gecko. Short, and far too fast to aim well.', w: 'Zip is already up a wall.' },
  snapp: { n: 'Mrs. Snapp', d: 'She catches the ball in her mouth. Watch where her nose points.', w: 'Mrs. Snapp wants her ball back.' },
  slim: { n: 'Slim', d: 'A snake. All his shots bend.', w: 'Slim says the court was crooked.' },
  loaf: { n: 'Loaf', d: 'A cat on a roof. There is always a cloud in the way.', w: 'Loaf pretends she was not playing.' },
  frieda: { n: 'Grandma', d: 'Wenzel’s grandma. She gets longer with every point you score.', w: 'Grandma Frieda hands over the cup, and a biscuit.' },
  lotte: { n: '2 players', d: 'A weasel and a stoat on one screen. Each of you moves the one on your side.' },
}, IDS = Object.keys(FOLK), solo = id => id !== 'lotte', cup = () => RIVALS.every(r => save.won[r.id]);

/* ---------- What is remembered on this device ---------- */
let save = { won: {}, lost: {}, pick: 'doris', sound: true, best: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('pop-goes-the-weasel') || '{}') }; } catch {}
if (!FOLK[save.pick]) save.pick = 'doris';
const keep = () => { try { localStorage.setItem('pop-goes-the-weasel', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, noise;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch {} }
function tone(f, at = 0, len = .2, type = 'triangle', vol = .15, to) { if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .006); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
function puff(len, f, vol, at = 0) { if (!ac || !save.sound || !noise) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + at; s.buffer = noise; b.type = 'bandpass'; b.Q.value = .8; b.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random() * .4); s.stop(t + len); }
const squeak = (f, at = 0) => { tone(f * 1.9, at, .09, 'triangle', .16, f * 3); tone(f * 3, at + .07, .07, 'sine', .1, f * 2.2); };
const SOUND = {
  hit: e => { const f = (e.i ? 330 : 415) * (1 + (e.s - 8) * .03); tone(f, 0, .13, 'triangle', .32, f * .8); tone(f * 2.02, 0, .05, 'square', .05); puff(.04, 1500, .3); }, wall: () => { tone(230, 0, .07, 'triangle', .16); puff(.03, 700, .2); },
  serve: () => tone(520, 0, .1, 'triangle', .15), gulp: () => tone(300, 0, .22, 'sine', .3, 90), spit: () => { tone(110, 0, .16, 'sine', .35, 420); puff(.09, 900, .4); }, nap: () => { tone(120, .1, .5, 'sawtooth', .05, 75); tone(95, .8, .5, 'sawtooth', .05, 65); },
  treat: () => { tone(880, 0, .1, 'sine', .1); tone(1320, .08, .14, 'sine', .1); }, yum: () => { puff(.06, 2400, .4); puff(.06, 2000, .35, .11); tone(520, .16, .24, 'triangle', .18, 1040); },
  point: e => e.i ? tone(280, 0, .35, 'triangle', .2, 130) : (squeak(520), squeak(600, .17)), win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3, 'triangle', .22)); squeak(560, .6); squeak(640, .76); }, lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, i * .17, .3, 'triangle', .16)),
};

/* ---------- The screen: upright on a phone, on its side when the window is wide ---------- */
const cv = $('view'), g = cv.getContext('2d'), bg = document.createElement('canvas'); let D = 1, S = 30, X0 = 0, Y0 = 0, flat = false, cw = 1, ch = 1;
const fit = c => { const w = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const q = c.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0); return [q, w, h]; };
const frame = q => flat ? q.setTransform(0, S * D, -S * D, 0, (X0 + H * S) * D, Y0 * D) : q.setTransform(S * D, 0, 0, S * D, X0 * D, Y0 * D);
function size() {
  D = Math.min(3, devicePixelRatio || 1); cw = Math.max(1, cv.clientWidth); ch = Math.max(1, cv.clientHeight); cv.width = bg.width = Math.round(cw * D); cv.height = bg.height = Math.round(ch * D); flat = cw > ch * 1.1;
  const [w, h] = flat ? [H, W] : [W, H]; S = Math.min(cw / (w + .7), ch / (h + .6)); X0 = (cw - w * S) / 2; Y0 = (ch - h * S) / 2;
  const q = bg.getContext('2d'); frame(q); flat ? court(q, place, -Y0 / S - .1, -X0 / S - .1, W + Y0 / S + .1, H + X0 / S + .1) : court(q, place, -X0 / S - .1, -Y0 / S - .1, W + X0 / S + .1, H + Y0 / S + .1);
}
const spot = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - X0) / S, y = (e.clientY - r.top - Y0) / S; return flat ? [y, H - x] : [x, y]; };

/* ---------- State ---------- */
let mode = 'menu', id = save.pick, place = 'clay', m = null, look = [], bits = [], trail = [], pop = [0, 0], shake = 0, shown = 0, last = 0, mine = 0, zz = 0, glad = [0, 0], endT = 0, clock = 0;
const fresh = f => ({ f, face: f, run: 0, go: 0, hitT: 9, hitAt: 0, hitA: 0, still: 0, blink: 2 });

function play(who) {
  id = save.pick = who; keep(); const r = RIVALS.find(q => q.id === who) || null; place = who; document.body.style.setProperty('--out', PLACES[place].out);
  m = new Match({ rival: r, extra: r ? Math.min(3, save.lost[who] || 0) * .28 : 0 }); mode = 'play'; look = [fresh(1), fresh(-1)]; bits = []; trail = []; pop = [0, 0]; glad = [0, 0]; mine = 0; endT = 0; drags.clear(); keys.clear();
  $('menu').hidden = $('card').hidden = true; bar(); size(); cv.focus({ preventScroll: true });
  const touch = matchMedia('(hover: none)').matches; $('note').textContent = r ? (save.taught ? '' : touch ? 'Drag to move Wenzel. His nose and tail hit at sharper angles.' : 'Move Wenzel with the mouse or the arrow keys. His nose and tail hit at sharper angles.') : touch ? 'One finger each. First to five.' : 'Drag, or use W and S against the arrow keys. First to five.';
}
function bar() { const on = mode !== 'menu'; $('pause').hidden = !on; $('sound').hidden = on; $('pause').disabled = mode !== 'play'; $('vs').textContent = !on ? '' : solo(id) ? `Wenzel – ${FOLK[id].n}` : 'Wenzel – Lotte'; }
function menu() { mode = 'menu'; m = null; $('note').textContent = ''; document.body.style.setProperty('--out', PLACES.clay.out); $('card').hidden = true; $('menu').hidden = false; bar(); pick(save.pick); }

const TICK = '<svg viewBox="0 0 24 24" role="img" aria-label="beaten"><circle cx="12" cy="12" r="11" fill="#e4f03a" stroke="#3b1a12" stroke-width="2"/><path d="M7 12.5l3.5 3.5L17.500 8.500" fill="none" stroke="#3b1a12" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
for (const k of IDS) { const b = document.createElement('button'); b.append(document.createElement('canvas'), k === 'snapp' ? 'Snapp' : FOLK[k].n); b.dataset.k = k; b.onclick = () => { wake(); pick(k); tone(440, 0, .07, 'triangle', .12); }; $('who').append(b); }
function pick(k) {
  save.pick = k; keep();
  for (const b of $('who').children) { b.setAttribute('aria-pressed', b.dataset.k === k); b.querySelector('svg')?.remove(); if (save.won[b.dataset.k]) b.insertAdjacentHTML('beforeend', TICK); }
  $('about').textContent = FOLK[k].d; $('go').textContent = k === 'lotte' ? 'Play together' : `Play ${FOLK[k].n}`; faces();
}
function faces() { for (const b of $('who').children) { const [q, w, h] = fit(b.firstChild), k = b.dataset.k; q.fillStyle = PLACES[k].court; q.fillRect(0, 0, w, h); const s = h / 1.55; q.save(); q.translate(w * .5, h * .5); q.scale(s, s); if (k === 'lotte') { q.scale(.78, .78); for (const [n, y, f] of [['lotte', -.48, -1], ['wenzel', .5, 1]]) { q.save(); q.translate(-f * .8, y); animal(q, n, { len: 3.4, f, run: 1, go: .5 }); q.restore(); } } else { q.translate(-1.75, .02); animal(q, k, { len: 4, run: 1.4, go: .5 }); } q.restore(); } }

/* A weasel that is too long for the poster */
function poster(t) {
  const [q, w, h] = fit($('hero')); q.fillStyle = '#df6f3c'; q.fillRect(0, 0, w, h); q.fillStyle = CREAM; const th = clamp(h * .27, 44, 130), y = h - th * .88; q.globalAlpha = .9; q.fillRect(0, y - th * 1.02, w, 4); q.globalAlpha = 1; q.fillStyle = '#cf5f2f'; q.fillRect(0, y - th * 1.02 + 4, w, h);
  q.save(); q.translate((w - th * 3) / 2, y); q.scale(th, th); const len = w / th + 1, go = calm ? 0 : 1;
  animal(q, 'wenzel', { len, run: calm ? 1 : t * 11, go: .9, bend: u => go * Math.sin(u * 5 - t * 5) * .1, look: -.12 + go * Math.sin(t * 2.2) * .12, blink: t % 3.7 < .12 }); q.restore();
  const hop = calm ? .5 : Math.abs(Math.sin(t * 2.9)); q.save(); q.translate(w - th * .5, y + th * .25 - hop * th * .75); q.scale(th, th); ball(q, 0, 0, .27, t * 4, hop * .5, 0, .12 + hop * .12); q.restore();
}

function card(kind) {
  const p = m.p, won = p[0].score > p[1].score, n = FOLK[id].n, S1 = solo(id); let who = 'wenzel', t, d, yes, next = null;
  if (kind === 'pause') { t = 'Paused'; d = `${p[0].score} to ${p[1].score}`; yes = 'Play on'; who = null; }
  else if (!S1) { who = won ? 'wenzel' : 'lotte'; t = `${won ? 'Wenzel' : 'Lotte'} wins`; d = `${Math.max(p[0].score, p[1].score)} to ${Math.min(p[0].score, p[1].score)}. Longest rally: ${m.best} hits.`; yes = 'Play again'; }
  else if (won) { const first = !save.won[id], had = cup(); save.won[id] = true; save.lost[id] = 0; next = RIVALS[RIVALS.findIndex(r => r.id === id) + 1]?.id; if (!next || save.won[next]) next = RIVALS.find(r => !save.won[r.id])?.id || next; const all = cup() && !had; t = all ? 'You won the cup!' : 'You win'; d = `${p[0].score} to ${p[1].score}. ${FOLK[id].w}`; if (all && id !== 'frieda') d = `${p[0].score} to ${p[1].score}. That was the last of the seven.`; yes = next && (first || !cup()) ? `Next: ${FOLK[next].n}` : 'Play again'; if (yes === 'Play again') next = null; SOUND.win(); }
  else { who = id; const more = (save.lost[id] || 0) < 3; save.lost[id] = (save.lost[id] || 0) + 1; t = `${n} wins`; d = `${p[1].score} to ${p[0].score}. ${more ? 'Wenzel eats a baguette. He is a little longer for the next try.' : 'Wenzel is as long as he can get. Try again?'}`; yes = 'Try again'; SOUND.lose(); }
  if (kind !== 'pause') { if (m.best > save.best) { save.best = m.best; if (S1 && m.best >= 8) d += ` Your longest rally so far: ${m.best} hits.`; } keep(); }
  mode = kind === 'pause' ? 'pause' : 'over'; bar(); $('note').textContent = ''; $('card').hidden = false; $('cardT').textContent = t; $('cardP').textContent = d; $('yes').textContent = yes; $('again').hidden = kind !== 'pause'; $('all').textContent = S1 ? 'Pick a rival' : 'Back to the start';
  $('cardC').hidden = !who; if (who) star(who); $('yes').onclick = () => { wake(); kind === 'pause' ? on() : play(next || id); }; $('cardT').focus({ preventScroll: true });
}
let hero = null; const star = who => { hero = who; const [q, w, h] = fit($('cardC')); q.fillStyle = PLACES[place].court; q.fillRect(0, 0, w, h); const s = h / 2.1; q.translate(w * .5, h * .54); q.scale(s, s); q.translate(-.2, 0); animal(q, who, { len: Math.min(5.2, w / s - 1.5), run: 1.4, go: .8, glad: true, bend: u => Math.sin(u * 3) * .12 }); };
function on() { mode = 'play'; $('card').hidden = true; bar(); cv.focus({ preventScroll: true }); }
const stop = () => { if (mode === 'play' && m.over === null) { drags.clear(); keys.clear(); card('pause'); } };

$('go').onclick = () => { wake(); play(save.pick); }; $('pause').onclick = stop; $('again').onclick = () => play(id); $('all').onclick = () => { menu(); $('go').focus({ preventScroll: true }); };
const voice = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); voice(); wake(); tone(520, 0, .12); }; voice();
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

/* ---------- Fingers, mouse and keys ---------- */
const drags = new Map(), keys = new Set();
const steer = (i, x) => { m.p[i].top = 60; m.p[i].want = clamp(x, 0, W); };
cv.onpointerdown = e => { if (mode !== 'play') return; wake(); e.preventDefault(); const [x, y] = spot(e), i = solo(id) || y > H / 2 ? 0 : 1; if ([...drags.values()].includes(i) && !solo(id)) return; if (solo(id)) drags.clear(); drags.set(e.pointerId, i); try { cv.setPointerCapture(e.pointerId); } catch {} steer(i, x); };
cv.onpointermove = e => { if (mode !== 'play') return; const i = drags.get(e.pointerId) ?? (e.pointerType === 'mouse' && solo(id) ? 0 : null); if (i !== null) steer(i, spot(e)[0]); };
cv.onpointerup = cv.onpointercancel = e => { drags.delete(e.pointerId); wake(); };
const KEY = { ArrowLeft: [1, -1], ArrowUp: [1, -1], ArrowRight: [1, 1], ArrowDown: [1, 1], KeyA: [0, -1], KeyW: [0, -1], KeyD: [0, 1], KeyS: [0, 1] };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { mode === 'play' ? stop() : mode === 'pause' && on(); return; } if (mode === 'play' && KEY[e.code]) { e.preventDefault(); wake(); keys.add(e.code); } });
addEventListener('keyup', e => { if (!keys.delete(e.code) || !m || !KEY[e.code]) return; const i = solo(id) ? 0 : KEY[e.code][0]; m.p[i].want = m.p[i].x; });
addEventListener('blur', () => { keys.clear(); });
function press() { const d = [0, 0]; for (const k of keys) d[solo(id) ? 0 : KEY[k][0]] += KEY[k][1]; d.forEach((v, i) => { if (v) { m.p[i].top = 15; m.p[i].want = clamp(m.p[i].x + v, 0, W); } }); }

/* ---------- What the rally looks like ---------- */
const spray = (x, y, n, cols, v = 5, r = .1) => { for (let i = 0; i < (calm ? n / 3 : n); i++) { const a = Math.random() * T, q = v * (.3 + Math.random() * .7); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: r * (.6 + Math.random() * .8), c: cols[i % cols.length], t: .45 + Math.random() * .4, z: 0 }); } };
const happens = {
  hit: e => { const l = look[e.i]; l.hitT = 0; l.hitAt = e.rel; l.hitA = .1 + (e.s - 7) * .014; spray(e.x, e.y, 7, [CREAM, BALL], 3 + e.s * .15, .08); shake = Math.max(shake, (e.s - 12) * .006); if (solo(id) ? !e.i && ++mine === 2 : m.hits === 2) { $('note').textContent = ''; if (solo(id) && !save.taught) { save.taught = true; keep(); } } },
  wall: e => spray(e.x, e.y, 4, [CREAM], 2.5, .07), yum: e => { spray(e.x, e.y, 14, ['#ffd84d', '#d9513a', CREAM], 5); }, spit: e => spray(e.x, e.y + .7, 10, ['#bff4ef', '#fff'], 5), nap: () => { zz = 0; },
  point: e => { pop[e.i] = 1; glad[e.i] = 1.3; spray(e.i ? e.x : e.x, e.i ? H - .4 : .4, 16, [CREAM, BALL], 6); shake = .16; trail = []; $('live').textContent = `${m.p[0].score} to ${m.p[1].score}`; },
  over: e => { endT = 1.3; if (!solo(id) || !e.i) for (let k = 0; k < 6; k++) spray(1 + Math.random() * 8, 3 + Math.random() * 11, 16, ['#ffd84d', '#ff5c8a', '#3f8be0', CREAM, '#59d07a'], 6, .15); $('note').textContent = ''; },
};

function update(dt) {
  press(); m.tick(dt); for (const e of m.events) { SOUND[e.type]?.(e); happens[e.type]?.(e); } m.events.length = 0;
  if (m.over !== null && endT > 0 && (endT -= dt) <= 0) card('over');
  look.forEach((l, i) => {
    const p = m.p[i], sp = Math.abs(p.v); l.go += (clamp(sp / 9, 0, 1) - l.go) * Math.min(1, dt * 12); l.run += dt * (3 + Math.min(sp, 22) * 1.6); l.hitT += dt; if ((l.blink -= dt) < -.12) l.blink = 1.5 + Math.random() * 3;
    /* turn around only when really going the other way */
    const dir = Math.sign(p.v); if (sp > 2.5 && dir !== l.face) { if ((l.still += dt) > .06) { l.face = dir; l.still = 0; } } else l.still = 0; if (p.hold) l.face = Math.sign(p.hold.a) || 1; l.f += clamp(l.face - l.f, -dt * 13, dt * 13); glad[i] = Math.max(0, glad[i] - dt); pop[i] = Math.max(0, pop[i] - dt * 2.4);
  });
  if (m.p[1].nap > 0 && (zz -= dt) <= 0) { zz = .5; bits.push({ x: m.p[1].x + 1, y: LINE[1] + .7, vx: .4, vy: 1.1, r: .5, c: CREAM, t: 1.1, z: 1 }); }
  for (const b of m.balls) if (!b.held && m.state === 'rally') trail.push({ x: b.x, y: b.y, t: .16 + (b.s - 7) * .008 }); trail = trail.filter(q => (q.t -= dt) > 0);
  bits = bits.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; if (!b.z) { b.vx *= 1 - dt * 3; b.vy *= 1 - dt * 3; } return (b.t -= dt) > 0; }); shake = Math.max(0, shake - dt * .7);
}
const word = (s, x, y, px, col, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn - (flat ? Math.PI / 2 : 0)); g.fillStyle = col; g.font = `${px}px "Sigmar One", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s, 0, px * .38); g.restore(); };

function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); frame(g); if (shake > 0 && !calm) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  const dn = .16, sx = flat ? dn : 0, sy = flat ? 0 : dn, dark = !!m.rival?.dark;
  /* the score lies on the court, as it always has */
  for (const i of [0, 1]) word(m.p[i].score, W / 2, i ? 5 : 12, 2.5 * (1 + pop[i] * .5), pop[i] > 0 ? CREAM : '#ffffffa6', !solo(id) && i && !flat ? Math.PI : 0);
  if (m.treat) treat(g, m.treat.k, m.treat.x, m.treat.y, m.treat.t, sx, sy);
  for (const i of [1, 0]) {
    const p = m.p[i], l = look[i], up = i ? -1 : 1, k = i ? (solo(id) ? id : 'lotte') : 'wenzel', f = l.f * up, b = m.balls.filter(q => !q.held).sort((a, c) => (c.y - a.y) * up)[0];
    const hx = p.x + l.f * (p.len / 2 - .55); let tilt = 0; if (p.hold) tilt = -(Math.PI / 2 - Math.abs(p.hold.a)); else if (b && !p.nap) tilt = Math.atan2((b.y - LINE[i]) * up, Math.max(.8, (b.x - hx) * Math.sign(l.f || 1)));
    const kick = l.hitA * Math.exp(-l.hitT * 9) * Math.cos(l.hitT * 38) * 2.4, wave = l.go * .09 + (k === 'slim' ? .12 : 0) + (glad[i] ? .1 : 0);
    g.save(); g.translate(p.x, LINE[i]); if (i) g.rotate(Math.PI); animal(g, k, { len: p.len, f, run: l.run, go: l.go, look: tilt, nap: p.nap > 0, full: !!p.hold, glad: glad[i] > 0, blink: l.blink < 0, sx: sx * up, sy: sy * up, bend: u => { const d = (u - l.hitAt * up) / .4; return kick * Math.exp(-d * d) + Math.sin(u * 3.4 * f - l.run * .8) * wave; } }); g.restore();
    if (p.long > 0 && p.long < 3 && p.long % .5 < .25) { g.strokeStyle = CREAM; g.lineWidth = .08; g.beginPath(); g.moveTo(p.x - p.len / 2, LINE[i] + up * .85); g.lineTo(p.x + p.len / 2, LINE[i] + up * .85); g.stroke(); }
  }
  for (const q of trail) { g.globalAlpha = Math.min(.4, q.t * 2.4); g.fillStyle = BALL; g.beginPath(); g.arc(q.x, q.y, R * clamp(q.t * 6, .2, .95), 0, T); g.fill(); } g.globalAlpha = 1;
  for (const b of m.balls) if (!b.held) { const far = b.by < 0 ? 1 : clamp(Math.abs(b.y - b.from) / (LINE[0] - LINE[1]), 0, 1), lift = m.state === 'serve' ? Math.abs(Math.sin(m.wait * 5)) : Math.abs(Math.sin(far * Math.PI * 1.5)) * .7; ball(g, b.x, b.y, R, b.spin * 1.6, lift, sx * .6, sy * .6); }
  if (dark) { cloud(g, calm ? 0 : clock); if (m.state === 'serve') { const b = m.balls[0]; ball(g, b.x, b.y, R, 0, .3, sx, sy); } }
  for (const b of bits) { if (b.z) { word('z', b.x, b.y, b.r * (1.6 - b.t * .5), b.c); continue; } g.globalAlpha = Math.min(1, b.t * 4); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, T); g.fill(); } g.globalAlpha = 1;
}

function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if (mode === 'menu') poster(clock); else { if (mode === 'play') update(dt); if (mode === 'play' || shown !== mode) draw(); } shown = mode; requestAnimationFrame(loop);
}
addEventListener('resize', () => { if (m) { size(); draw(); if (mode === 'over') star(hero); } else faces(); });
menu(); document.fonts?.ready.then(() => { if (m) draw(); }); requestAnimationFrame(loop);
