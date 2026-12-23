'use strict';
{
const $ = id => document.getElementById(id), { C } = Art, { KMS, KM, HOUR, TAU, AIR, MOON } = Orbit;
const cv = $('sky'), g = cv.getContext('2d'), RAD = Math.PI / 180;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('falling-around') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('falling-around', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, roar;
function wake() {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume();
    if (!roar) {
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let q = 0;
      for (let i = 0; i < n; i++) { q = q * .96 + (Math.random() * 2 - 1) * .2; d[i] = q; }
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      roar = ac.createGain(); roar.gain.value = 0; s.connect(f).connect(roar).connect(ac.destination); s.start();
    }
  } catch {}
}
const hum = v => { if (roar) roar.gain.setTargetAtTime(save.sound ? v : 0, ac.currentTime, .04); };
function tone(f, at = 0, len = .35, type = 'triangle', vol = .16) {
  if (!ac || !save.sound) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .01); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}

/* ---------- The mission ---------- */
const best = L => L.sol.reduce((a, q) => a + Math.abs(q[1]), 0);
const earned = (L, used) => { const b = best(L); return used <= b * 1.06 + .004 ? 3 : used <= b * 1.35 ? 2 : 1; };
const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.8 -3.3L9.2 -2.7L4.4 1.7L5.8 8.2L0 4.9L-5.8 8.2L-4.4 1.7L-9.2 -2.7L-2.8 -3.3Z" fill="${i < n ? '#f9b934' : 'none'}" stroke="${i < n ? '#b9721a' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .45}"/>`).join('') + '</svg>';
let L, sim, show, playing, quick, warp, burning, after, future, ghost, auto, hinted, swap, wasMoon, stopAt, flash, fire, facing, clock = 0, lapPath;
const cur = () => show || sim;
const busy = () => auto && auto.on;

function start(n) {
  save.at = Math.max(0, Math.min(LEVELS.length - 1, n | 0)); keep();
  L = LEVELS[save.at]; sim = new Orbit.Sim(L);
  hinted = 0; auto = null; calm(); swap = false; wasMoon = null; cam.fresh = true; facing = null;
  $('name').innerHTML = `<span>${save.at + 1}. ${L.t}</span>` + (L.sol.length ? starRow(save.stars[save.at] || 0) : '');
  say(L.say); refresh();
}
function calm() { show = null; playing = false; quick = false; warp = null; burning = 0; after = null; ghost = null; stopAt = null; flash = null; fire = 0; lapPath = null; }
const say = t => { $('msg').textContent = t; };
const ms = v => Math.round(v * KMS * 1000).toLocaleString('en') + ' m/s', km = d => (Math.round(d * KM / 10) * 10).toLocaleString('en') + ' km';

/* Look ahead along the drawn path and say what it leads to. */
function foresee() {
  future = sim.status === 'fly' && L.goal.kind !== 'free' ? sim.forecast() : null;
  const near = sim.meet; stopAt = near && near.d < L.goal.d && near.s.t > sim.s.t + 1 ? near.s.t : null;
}
function refresh() {
  foresee(); note();
  const won = sim.status === 'won', lost = sim.status === 'lost', over = won || lost;
  $('fly').hidden = $('dials').hidden = over; $('end').hidden = !over; $('result').hidden = !won; document.body.classList.toggle('over', over);
  $('undo').disabled = !sim.past.length || busy();
  $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('hint').disabled = won || busy() || L.goal.kind === 'free' && hinted > 0;
  if (won) { $('again').textContent = 'Fly it again'; $('next').textContent = save.at < LEVELS.length - 1 ? 'Next mission' : 'All missions'; }
  if (lost) { $('again').textContent = 'Start over'; $('next').textContent = 'Back to last burn'; }
  buttons();
}
function buttons() {
  const moving = playing || warp;
  $('go').textContent = !moving ? 'Go' : quick || warp ? 'Stop' : 'Faster';
  $('slow').disabled = $('fast').disabled = !!busy() || (L.cannon && sim.s.t > 0);
}
const WHY = {
  ground: () => 'You hit the ground. Go back and change your last burn, or start over.',
  moon: () => 'You hit the Moon. Aim to pass a little to its side.',
  away: () => 'You left and will not come back. Go back and use a smaller burn.',
  steep: () => 'Too steep. The air stopped you too hard for the crew. Come in at a flatter angle.',
  place: () => 'A soft landing, but too far from the boat. Burn earlier or later along your orbit.',
};
function note() {
  let t = '', good = false; const G = L.goal, m = sim.meet;
  if (sim.status === 'fly') {
    const f = future && future.status, why = future && future.why;
    if (f === 'won') { good = true; t = { lap: 'All the way round', stars: 'This path reaches the star', land: `On target, ${future.peak.toFixed(1)} g`, escape: 'This path never comes back', home: 'A shallow way home' }[G.kind] || 'This path reaches the goal'; }
    else if (G.kind === 'meet' && m) {
      const q = sim.mate(), d = Math.hypot(sim.s.x - q.x, sim.s.y - q.y), name = G.beam ? 'beam' : 'station';
      if (d < G.d) { const r = Math.hypot(sim.s.vx - q.vx, sim.s.vy - q.vy), more = Math.hypot(q.vx, q.vy) - Math.hypot(sim.s.vx, sim.s.vy); good = true; t = `You are there. The ${name} is ${ms(r)} ${more > 0 ? 'faster' : 'slower'}`; }
      else { const n = Math.round(m.laps * 2) / 2; good = m.d < G.d; t = `${good ? 'Meets the ' + name : 'Closest to the ' + name + ': ' + km(m.d)}${n >= .5 ? ` after ${n === .5 ? 'half a lap' : n === 1 ? '1 lap' : n + ' laps'}` : ''}`; }
    }
    else if (f === 'lost') t = { ground: 'This path hits the ground', moon: 'This path hits the Moon', away: 'This path leaves for good', steep: G.kind === 'land' ? `Too steep: ${future.peak.toFixed(1)} g` : 'Reaches the air too steeply', place: 'Lands in the wrong place' }[why];
    else if (L.moon && !sim.ref().moon && nearMoon(sim).d < 7) t = `Closest to the Moon: ${km(Math.max(0, nearMoon(sim).d - MOON.R))}`;
    else if (G.kind === 'speed') { const o = sim.shape(); t = `Top speed on this path: ${(Math.sqrt(2 / o.low - 1 / o.a) * KMS).toFixed(1)} km/s`; }
  }
  if (flash) { t = flash; good = false; }
  if ($('note').textContent !== t) $('note').textContent = t;
  $('note').classList.toggle('good', good);
}
function dials() {
  const q = cur(), b = q.ref(), s = q.s, r = Math.hypot(s.x - b.x, s.y - b.y), v = Math.hypot(s.vx - b.vx, s.vy - b.vy), R = b.moon ? MOON.R : 1;
  const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
  set('speedL', b.moon ? 'Speed at Moon' : 'Speed'); set('heightL', b.moon ? 'Above the Moon' : 'Height');
  set('speed', (v * KMS).toFixed(2) + ' km/s'); set('height', km(Math.max(0, r - R)));
  const left = L.fuel - sim.used; set('fuel', L.fuel > 50 ? 'No limit' : ms(left));
  $('tank').firstElementChild.style.transform = `scaleX(${L.fuel > 50 ? 1 : left / L.fuel})`;
}

/* ---------- Flying ---------- */
function ignite(dir) {
  if (burning || busy() || sim.status !== 'fly') return;
  if (L.cannon && sim.s.t > 0) return;
  wake(); warp = null; playing = false; flash = null; sim.mark(); ghost = sim.path; burning = dir; burnT = 0; buttons();
}
let burnT = 0;
function cut() {
  if (!burning) return;
  burning = 0; ghost = null; hum(0); sim.settle(); after = sim.save(); if (sim.status === 'won') finish(); refresh();
}
function burnFrame(dt) {
  burnT += dt;
  const got = sim.burn(burning * (.008 + .025 * burnT * burnT) * (L.cannon ? 2.5 : 1) * dt);
  fire = Math.min(1, .3 + burnT / 2); hum(.12 + .2 * fire);
  if (!got) flash = 'No fuel left for that';
  foresee(); note();
}
function travel(to) { if (to > sim.s.t) { flash = null; playing = false; warp = { to, rate: (to - sim.s.t) / Math.min(2.2, .7 + (to - sim.s.t) / (24 * (L.rate || 1.4))) }; buttons(); } }
function move(dt) { // dt in world time
  const starsBefore = sim.got.length;
  if (stopAt && sim.s.t < stopAt && sim.s.t + dt >= stopAt) { sim.advance(stopAt - sim.s.t); stopAt = null; playing = false; warp = null; if (!busy()) { tone(660); tone(880, .1); } refresh(); }
  else sim.advance(dt);
  if (sim.got.length > starsBefore) tone(1320, 0, .5);
  if (sim.status === 'won') { finish(); refresh(); } else if (sim.status === 'lost') { crash(); refresh(); }
}
function finish() {
  const n = L.sol.length, used = sim.used; warp = null; playing = false; flash = null;
  const s = earned(L, used), shown = busy();
  if (!shown) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep(); }
  $('name').innerHTML = `<span>${shown ? 'That is how' : ['', 'You made it', 'Well flown', 'Perfect flight'][s]}</span>${n && !shown ? starRow(s) : ''}`;
  say(L.fact);
  $('result').textContent = shown || !n ? 'Now try it yourself.' : `You used ${ms(used)} of fuel. ` + (s < 3 ? `Three stars need ${ms(best(L) * 1.06 + .004)} or less.` : 'That earns all three stars.');
  auto = null; hum(0); fire = 0;
  lapPath = sim.path;
  if (L.goal.kind !== 'land') { show = new Orbit.Sim({ ...L, goal: { kind: 'free' } }); show.restore(sim.save()); }
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .6)); 
}
function crash() { warp = null; playing = false; auto = null; hum(0); fire = 0; say(WHY[sim.why]()); tone(110, 0, .6, 'sawtooth', .14); tone(70, .1, .7, 'square', .1); }

/* The stored solution, flown in front of the player. */
function showMe() { start(save.at); auto = { on: true, q: L.sol.map(q => [...q]), pause: .7 }; say('Watch where it burns, and which way.'); refresh(); }
function autoFrame(dt) {
  const a = auto; if (sim.status !== 'fly') return;
  if (a.pause > 0) { a.pause -= dt; return; }
  const q = a.q[0];
  if (!q) { move(dt * (L.rate || 1.4) * 4); return; }
  if (q[0] > 0) { a.r ||= q[0] / Math.min(3.5, 1 + q[0] / 9); const d = Math.min(q[0], a.r * dt); q[0] -= d; if (q[0] < 1e-6) { q[0] = 0; a.r = 0; a.pause = .5; } stopAt = null; move(d); return; }
  if (a.left == null) { a.left = q[1]; ghost = sim.path; burning = 0; }
  const d = Math.sign(q[1]) * Math.min(Math.abs(a.left), Math.abs(q[1]) * dt / 1.3);
  a.dir = Math.sign(d); sim.burn(d); a.left -= d; fire = .8; hum(.25); foresee(); note();
  if (Math.abs(a.left) < 1e-9) { a.left = null; a.q.shift(); a.pause = .7; a.dir = 0; ghost = null; fire = 0; hum(0); sim.settle(); if (sim.status === 'won') { finish(); refresh(); } }
}

/* ---------- The picture ---------- */
let W = 0, HH = 0, dpr = 1, bg;
let before = 0;
const cam = { k: 60, fresh: true }, top = 52;
function size() {
  const r = cv.getBoundingClientRect(); W = r.width; HH = r.height; dpr = Math.min(2.5, window.devicePixelRatio || 1);
  if (!W || !HH) return;
  cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr); cam.fresh = true;
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(dpr, dpr); const c = middle(); Art.sky(b, W, HH, c.x, c.y);
  if (sim) draw(before, 0);
}
const middle = () => ({ x: W / 2, y: top + (HH - top - 28) / 2 });
const room = () => Math.min(W / 2, (HH - top - 28) / 2);
const lensSpot = () => ({ x: 74, y: HH - 122, r: 60 });

/* A view turns places in the world into places on the screen. The Moon view moves along with the Moon. */
function view(kind, x, y, k) {
  const q = cur();
  const P = kind === 'moon' ? s => { const m = Orbit.moonAt(L, s.t); return [x + (s.x - m.x) * k, y - (s.y - m.y) * k]; } : s => [x + s.x * k, y - s.y * k];
  return { kind, x, y, k, P, at: (r, a) => [x + r * k * Math.cos(a), y - r * k * Math.sin(a)], q };
}
function trace(v, path, from, to, clip) {
  let px = 1e9, py = 1e9, on = false; g.beginPath();
  for (let i = from; i <= to; i++) {
    const p = v.P(path[i]);
    if (clip && Math.hypot(p[0] - v.x, p[1] - v.y) > clip) { on = false; continue; }
    if (on && i < to && Math.abs(p[0] - px) + Math.abs(p[1] - py) < 2) continue;
    on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; px = p[0]; py = p[1];
  }
}
function line(v, col, w, dash) { g.setLineDash(dash || []); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.setLineDash([]); }
const last = q => q.lapEnd && L.goal.kind === 'meet' ? q.lapEnd : q.path.length - 1;
const spin = () => L.spin ? TAU / Orbit.DAY * cur().s.t : 0;
function sprite(img, x, y, w, turn = 0) { g.save(); g.translate(x, y); g.rotate(-turn); g.drawImage(img, -w / 2, -w / 2, w, w); g.restore(); }
function onGround(v, deg, draw, big = 1) { const a = deg * RAD + spin(), [x, y] = v.at(.99, a); g.save(); g.translate(x, y); g.rotate(Math.PI / 2 - a); const u = v.k / 100 * big; g.scale(u, u); draw(g); g.restore(); }
function text(t, x, y, col = C.cream, size = 14, align = 'center') {
  g.font = `600 ${size}px Rubik, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; const w = g.measureText(t).width;
  if (align === 'center') x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
  g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = C.red; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y);
}
const compass = a => (a % TAU + TAU) % TAU;

function scene(v, small, now) {
  const q = v.q, G = L.goal, moonView = v.kind === 'moon', path = q.path, R = small ? small : 0;
  const home = moonView ? (() => { const m = q.moon(); return [v.x - m.x * v.k, v.y + m.y * v.k]; })() : [v.x, v.y];
  /* goals under everything */
  if (!moonView) {
    if (L.air) { Art.disc(g, v.x, v.y, AIR * v.k, '#e8806a'); Art.disc(g, v.x, v.y, 1.06 * v.k, '#f3ab8a'); }
    if (G.r && ['return', 'reach'].includes(G.kind)) { g.beginPath(); g.arc(v.x, v.y, G.r * v.k, 0, TAU); line(v, C.cream, 2.5, [9, 9]); }
    if (G.kind === 'ring') {
      const a = (G.low + G.high) / 2, c = (G.high - G.low) / 2, w = G.deg * RAD; g.save(); g.translate(v.x - c * v.k * Math.cos(w), v.y + c * v.k * Math.sin(w)); g.rotate(-w);
      g.beginPath(); g.ellipse(0, 0, a * v.k, Math.sqrt(a * a - c * c) * v.k, 0, 0, TAU); g.strokeStyle = C.deep; g.lineWidth = Math.max(8, G.tol * 1.5 * v.k); g.setLineDash([]); g.stroke(); line(v, C.gold, 2.5, [9, 9]); g.restore();
    }
    if (G.beam) { const a = q === sim ? sim.mate().a : sim.mate(q.s.t).a, [x, y] = v.at(1, a), [X, Y] = v.at(G.r, a), dx = Math.sin(a), dy = Math.cos(a), w = G.d * v.k; Art.poly(g, [[x, y], [X - dx * w, Y - dy * w], [X + dx * w, Y + dy * w]], '#f9b93466'); }
    if (lapPath && L.wedges) {
      const p = lapPath, T = p.at(-1).t - p[0].t, n = 16; let j = 0;
      for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(v.x, v.y); const e = p[0].t + T * (i + 1) / n; while (j < p.length && p[j].t <= e) { const z = v.P(p[j++]); g.lineTo(z[0], z[1]); } j = Math.max(0, j - 1); g.closePath(); g.fillStyle = i % 2 ? '#f9b934' : '#17878c'; g.fill(); if (j >= p.length - 1) break; }
    }
    if (G.kind === 'meet' && !G.beam) { g.beginPath(); g.arc(v.x, v.y, G.r * v.k, 0, TAU); line(v, '#e9836b', 1.5, [2, 7]); }
    if (L.moon) { g.beginPath(); g.arc(v.x, v.y, L.moon.r * v.k, 0, TAU); line(v, '#e9836b', 1.5, [2, 7]); }
  }
  /* bodies */
  if (home[0] > -v.k * 1.2 && home[0] < W + v.k * 1.2) {
    sprite(Art.planet, home[0], home[1], v.k * 2.25, spin());
    sprite(Art.planetShade, home[0], home[1], v.k * 2.25);
    if (!small && !moonView) {
      [20, 37, 158, 171, 236, 250, 301].forEach(d => { if (!(L.cannon && Math.abs(d - 90) < 40)) onGround(v, d, Art.tree, 1.3); });
      if (L.cannon) onGround(v, 90, Art.mountain, 1.2);
      if (G.beam) onGround(v, G.deg, Art.lighthouse, 3);
      if (G.kind === 'land') onGround(v, G.deg, Art.boat, 1.4);
    }
  }
  if (L.moon) { const m = q.moon(), [x, y] = moonView ? [v.x, v.y] : v.P({ x: m.x, y: m.y }); sprite(Art.moon, x, y, Math.max(8, MOON.R * v.k * 2 * 210 / 195)); }
  /* the path */
  const to = last(q), won = future && future.status === 'won', clip = moonView ? 2.6 * v.k : 0, thick = small ? 2.2 : 3.4;
  if (ghost && !small) { trace(v, ghost, 0, L.goal.kind === 'meet' ? Math.min(ghost.length - 1, 460) : ghost.length - 1, clip); line(v, '#f3a88a', 2, [3, 7]); }
  if (!L.cannon || sim.used) { trace(v, path, 0, to, clip); if (!small) line(v, C.deep, thick + 3); line(v, won ? C.gold : C.cream, thick); }
  if (!small && !moonView) {
    /* one dot for every equal bit of time, so crowded dots mean slow */
    const gap = L.moon ? 3 : Math.max(.4, (path[to].t - path[0].t) / (L.air && !q.lapEnd ? 40 : 28)); let next = Math.ceil(path[0].t / gap) * gap;
    if (!L.moon && !L.air && (!L.cannon || sim.used)) for (let i = 0; i <= to; i++) if (path[i].t >= next) { next += gap; const p = v.P(path[i]); Art.disc(g, p[0], p[1], 3.4, C.deep); Art.disc(g, p[0], p[1], 2.2, C.white); }
    if ((q.end === 'ground' || q.end === 'moon') && !(L.cannon && !sim.used)) { const p = v.P(path.at(-1)); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(p[0] - 7, p[1] - 7 * s); g.lineTo(p[0] + 7, p[1] + 7 * s); } line(v, C.ink, 7); line(v, won ? C.gold : C.cream, 3.5); }
    const o = q.shape(), near = !L.moon || o.high < 5;
    if (q === sim && sim.status === 'fly' && near && !q.ref().moon && o.high < 40 && o.low > 1 && o.high - o.low > .06) for (const [n, r, a] of [['High', o.high, o.w + Math.PI], ['Low', o.low, o.w]]) {
      const p = v.at(r, a); Art.disc(g, p[0], p[1], 7, C.ink); Art.disc(g, p[0], p[1], 4.2, C.cream); const up = r * v.k + 21, z = [v.x + (up + 6 * Math.abs(Math.cos(a))) * Math.cos(a), v.y - up * Math.sin(a)];
      if (r - 1 > .02) { text(n, z[0], Math.max(top + 10, Math.min(HH - 50, z[1])), C.cream, 15); }
    }
  }
  if (L.moon && !small && !moonView && !q.ref().moon) {
    const n = nearMoon(q); if (n.m && n.i > 4 && n.d < 7) { const a = v.P(q.path[n.i]), b = v.P(n.m); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); line(v, C.cream, 1.5, [3, 5]); g.beginPath(); g.arc(b[0], b[1], Math.max(6, MOON.R * v.k + 2), 0, TAU); line(v, C.cream, 2); Art.disc(g, a[0], a[1], 4, C.cream); }
  }
  /* things to reach */
  if (!moonView && G.kind === 'stars') G.at.forEach(([r, d], i) => { if (!sim.got.includes(i)) { const p = v.at(r, d * RAD), s = 1 + .06 * Math.sin(now * 3); Art.disc(g, p[0], p[1], G.d * v.k * 1.5, '#8e211c88'); g.save(); g.translate(p[0], p[1]); g.scale(s, s); Art.prize(g, 14); g.restore(); } });
  if (!moonView && G.kind === 'meet') {
    const m = sim.meet;
    if (m && !show && m.s.t > sim.s.t + 1) {
      const a = v.P(m.s), b = v.P(m.m), ok = m.d < G.d; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); line(v, ok ? C.gold : C.cream, 2, [4, 5]);
      g.beginPath(); g.arc(a[0], a[1], ok ? 15 : 9, 0, TAU); line(v, ok ? C.gold : C.cream, 3); if (!ok) { g.beginPath(); g.arc(b[0], b[1], 9, 0, TAU); line(v, '#f3a88a', 3); }
    }
    const p = v.P(sim.mate(q.s.t)); g.save(); g.translate(p[0], p[1]); if (G.beam) { Art.disc(g, 0, 0, 5, C.gold); g.beginPath(); g.arc(0, 0, 11, 0, TAU); line(v, C.gold, 2.5); } else Art.station(g); g.restore();
  }
  /* the rocket */
  const s = q.s, p = v.P(s), b = q.ref(), dir = (burning || (auto && auto.dir)) || 0, sp = Math.hypot(s.vx - b.vx, s.vy - b.vy);
  let a = sp > 1e-5 ? Math.atan2(s.vy - b.vy, s.vx - b.vx) : Math.atan2(s.y, s.x) + Math.PI / 2; if (dir < 0) a += Math.PI;
  if (!small) facing = facing == null ? a : facing + Orbit.wrap(a - facing) * .35;
  g.save(); g.translate(p[0], p[1]); if (L.moon && !moonView) g.scale(.72, .72);
  if (small) { Art.disc(g, 0, 0, 5, C.ink); Art.disc(g, 0, 0, 3.4, C.gold); }
  else if (L.cannon) { if (s.t > 0 || sim.used) Art.ball(g); }
  else if (L.air && (Orbit.chute(s) || sim.status === 'won' && G.kind === 'land')) { g.rotate(Math.PI / 2 - Math.atan2(s.y, s.x)); Art.chute(g); g.rotate(-Math.PI / 2); Art.rocket(g, 0, 0); }
  else {
    const heat = L.air ? Math.min(1, Orbit.drag(s) * sp * sp / 1.2) : 0; g.rotate(-facing);
    if (heat > .03) { for (const [n, c] of [[1.35, '#f9b934aa'], [1, '#fffaf0cc']]) { g.beginPath(); g.moveTo(24 * n, 0); g.quadraticCurveTo(18, -20 * n, -30 * heat * n - 8, -13 * n); g.lineTo(-62 * heat * n - 8, 0); g.lineTo(-30 * heat * n - 8, 13 * n); g.quadraticCurveTo(18, 20 * n, 24 * n, 0); g.fillStyle = c; g.fill(); } }
    Art.rocket(g, dir ? fire : 0, now);
  }
  g.restore();
}

function lensOn() { // is there anything worth showing in the second view?
  if (!L.moon) return false; const q = cur();
  if (mainKind() === 'moon') return true;
  if (q.lens && q.lens.p === q.path) return q.lens.on;
  let on = false; for (let i = 0; i < q.path.length; i += 4) { const s = q.path[i], m = Orbit.moonAt(L, s.t); if (Math.hypot(s.x - m.x, s.y - m.y) < 1.9) { on = true; break; } }
  q.lens = { p: q.path, on }; return on;
}
function nearMoon(q) { // closest the drawn path comes to the Moon, once it has left home
  if (q.near && q.near.p === q.path) return q.near;
  let d = 99, i = 0, m = null;
  if (L.moon) for (let j = 0; j < q.path.length; j += 2) { const s = q.path[j]; if (Math.hypot(s.x, s.y) < 3.5) continue; const M = Orbit.moonAt(L, s.t), D = Math.hypot(s.x - M.x, s.y - M.y); if (D < d) { d = D; i = j; m = M; } else if (d < 1.2 && D > d + .5) break; }
  return q.near = { p: q.path, d, i, m };
}
const mainKind = () => { if (!L.moon) return 'map'; const m = !!cur().ref().moon; return m !== swap ? 'moon' : 'map'; };
const mapView = () => { if (L.goal.kind === 'reach') return 15.8; if (show && L.goal.kind === 'escape') return Math.max(L.view, Math.hypot(show.s.x, show.s.y) * 1.1); const s = cur().s; return L.moon ? L.view : Math.max(L.view, Math.min(L.view * 2.2, Math.hypot(s.x, s.y) * 1.1)); };
function draw(now, dt) {
  if (!W || !HH) return;
  const kind = mainKind(), c = middle(), want = room() / (kind === 'moon' ? 1.75 : mapView());
  if (cam.kind !== kind) { cam.k = kind === 'moon' ? want * .45 : want * 1.8; cam.kind = kind; }
  cam.k = cam.fresh ? want : cam.k + (want - cam.k) * (1 - Math.exp(-dt * 5)); cam.fresh = false;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene(view(kind, c.x, c.y, cam.k), 0, now);
  if (lensOn()) {
    const z = lensSpot(), other = kind === 'moon' ? 'map' : 'moon';
    g.save(); Art.disc(g, z.x, z.y, z.r + 5, C.ink); Art.disc(g, z.x, z.y, z.r, C.deep); g.clip(); scene(view(other, z.x, z.y, z.r / (other === 'moon' ? 1.5 : 9)), z.r, now); g.restore();
    g.beginPath(); g.arc(z.x, z.y, z.r + 2, 0, TAU); line(null, C.gold, 4); text(other === 'moon' ? 'At the Moon' : 'Whole map', z.x, z.y - z.r - 14, C.cream, 14);
  }
}

/* ---------- Clockwork ---------- */
function frame(t) {
  const now = t / 1000, dt = Math.min(.05, now - before || .016); before = now;
  const slowMoon = L.moon && cur().ref().moon ? .4 : 1, rate = (L.rate || 1.4) * slowMoon;
  if (document.querySelector('dialog[open]')) { /* time waits */ }
  else if (show) { if (show.status === 'fly') show.advance(dt * rate * 1.6); }
  else if (busy()) autoFrame(dt);
  else if (burning) burnFrame(dt);
  else if (warp) { const d = Math.min(warp.to - sim.s.t, warp.rate * dt); move(d); if (warp && sim.s.t >= warp.to - 1e-9) { warp = null; refresh(); } }
  else if (playing) move(dt * rate * (quick ? 5 : 1));
  if (!burning && !(auto && auto.dir)) fire = 0;
  if (playing || warp || busy()) note();
  dials(); draw(now, dt); requestAnimationFrame(frame);
}

/* ---------- Hands ---------- */
for (const [id, dir] of [['fast', 1], ['slow', -1]]) {
  const b = $(id), off = () => { b.classList.remove('down'); cut(); };
  b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('down'); ignite(dir); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, off));
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  b.addEventListener('click', e => { if (e.detail === 0) { ignite(dir); if (burning) { burnFrame(.1); cut(); } } }); // screen readers and Enter
}
addEventListener('blur', cut);
function go() {
  if (busy() || sim.status !== 'fly') return; wake(); flash = null;
  if (warp) { warp = null; playing = false; refresh(); }
  else if (!playing) { playing = true; quick = false; if (L.cannon && sim.s.t === 0) tone(80, 0, .5, 'square', .2); }
  else if (!quick) quick = true;
  else { playing = false; refresh(); }
  buttons();
}
$('go').addEventListener('click', go);
function pathIndex(px, py, reach) { // first pass of the path near a point on the screen
  const c = middle(), v = view(mainKind(), c.x, c.y, cam.k), p = sim.path, to = last(sim); let bi = -1, bd = reach;
  for (let i = 0; i <= to; i++) {
    const z = v.P(p[i]), d = Math.hypot(z[0] - px, z[1] - py);
    if (d < bd) { bd = d; bi = i; } else if (bi > 2 && d > reach * 1.3) break; else if (bi >= 0 && bi <= 2 && d > reach) { bi = -1; bd = reach; }
  }
  return bi > 2 && bi < to - 2 ? bi : -1;
}
function flyTo(which) { // to High or Low
  const o = sim.shape(); if (L.cannon || sim.ref().moon || o.high > 40 || o.high - o.low < .02 || o.low <= 1) return false;
  const a = which === 'high' ? o.w + Math.PI : o.w, p = sim.path; let t = compass(a - Math.atan2(p[0].y, p[0].x)); if (t < .03) return true;
  let turn = 0; for (let i = 1; i < p.length; i++) { turn += Orbit.wrap(Math.atan2(p[i].y, p[i].x) - Math.atan2(p[i - 1].y, p[i - 1].x)); if (turn >= t) { travel(p[i].t); return true; } }
  return false;
}
cv.addEventListener('pointerdown', e => {
  wake(); if (busy() || sim.status !== 'fly') return;
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, c = middle(), z = lensSpot();
  if (lensOn() && Math.hypot(x - z.x, y - z.y) < z.r + 8) { swap = !swap; return; }
  if (L.cannon) { flash = 'Hold Speed up, then press Go'; note(); return; }
  const v = view(mainKind(), c.x, c.y, cam.k), m = sim.meet;
  if (m && m.s.t > sim.s.t + 1) { const p = v.P(m.s); if (Math.hypot(p[0] - x, p[1] - y) < 24) return travel(m.s.t); }
  if (v.kind === 'map' && !sim.ref().moon) {
    const o = sim.shape();
    if (o.high < (L.moon ? 5 : 40) && o.high - o.low > .06) for (const [n, R, a] of [['high', o.high, o.w + Math.PI], ['low', o.low, o.w]]) for (const more of [0, 21]) { const p = v.at(R + more / v.k, a); if (Math.hypot(p[0] - x, p[1] - y) < 22 && flyTo(n)) return; }
  }
  if (v.kind === 'moon') { // the closest point to the Moon is worth hitting exactly
    let bi = 0, bd = 9; sim.path.some((s, i) => { const M = Orbit.moonAt(L, s.t), d = Math.hypot(s.x - M.x, s.y - M.y); if (d < bd) { bd = d; bi = i; } return bd < 1.2 && d > bd + .5; });
    if (bi > 2) { const p = v.P(sim.path[bi]); if (Math.hypot(p[0] - x, p[1] - y) < 26) return travel(sim.path[bi].t); }
  }
  const i = pathIndex(x, y, 34); if (i > 0) { tone(440, 0, .12); travel(sim.path[i].t); }
});
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'arrowdown') { e.preventDefault(); if (!e.repeat) ignite(k === 'arrowup' ? 1 : -1); }
  else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); go(); }
  else if (busy() || sim.status !== 'fly') return;
  else if (k === 'h') flyTo('high'); else if (k === 'l') flyTo('low');
  else if (k === 'm' && sim.meet) travel(sim.meet.s.t); else if (k === 'z' && !$('undo').disabled) $('undo').click();
});
addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') cut(); });

$('undo').addEventListener('click', () => { calm(); sim.undo(); facing = null; if (!sim.past.length || sim.status === 'fly') { $('name').firstElementChild.textContent = `${save.at + 1}. ${L.t}`; say(hinted ? L.hint : L.say); } refresh(); });
$('reset').addEventListener('click', () => { const h = hinted; start(save.at); hinted = h; refresh(); });
$('hint').addEventListener('click', () => { wake(); if (hinted && L.sol.length) return showMe(); hinted = 1; say(L.hint); refresh(); });
$('again').addEventListener('click', () => start(save.at));
$('next').addEventListener('click', () => {
  if (sim.status === 'won') return save.at < LEVELS.length - 1 ? start(save.at + 1) : list();
  if (!after) return start(save.at);
  const past = sim.past, a = after; calm(); after = a; sim.restore(a); sim.past = past; facing = null; say(hinted ? L.hint : L.say); refresh();
});
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); tone(660); } else hum(0); });
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
function list() {
  $('list').innerHTML = CHAPTERS.map((n, c) => `<h3>${n}</h3>` + LEVELS.map((l, i) => l.c === c ? `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${i + 1}</span><span>${l.t}</span>${l.sol.length ? starRow(save.stars[i] || 0) : ''}</button>` : '').join('')).join('');
  $('levels').showModal();
}
$('levelsB').addEventListener('click', list);
$('list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } });
$('helpB').addEventListener('click', () => $('help').showModal());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.className === 'close') d.close(); }));

new ResizeObserver(size).observe(cv);
size(); sound(); start(save.at); requestAnimationFrame(frame);
window.fallingAround = { start, showMe, get sim() { return sim; }, get busy() { return !!busy(); } };
}
