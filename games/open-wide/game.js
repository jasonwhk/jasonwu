import { Sim, STEP, FOODS, settle, guest } from './engine.js';
import { LEVELS, CHAPTERS } from './levels.js';
import * as Art from './art.js';
const { C, brush } = Art, $ = id => document.getElementById(id), cv = $('view'), g = cv.getContext('2d'), pad = $('pad'), pg = pad.getContext('2d'), TAU = Math.PI * 2;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, sound: true, best: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('open-wide') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('open-wide', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function tone(f, at = 0, len = .2, type = 'triangle', vol = .15, to = f) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
const sfx = {
  fling: () => { tone(180, 0, .16, 'triangle', .22, 620); tone(90, 0, .08, 'square', .05); },
  gulp: () => { tone(420, 0, .09, 'sine', .3, 160); tone(220, .1, .1, 'sine', .3, 520); for (let i = 0; i < 4; i++) tone(130, .32 + i * .17, .06, 'square', .05, 90); },
  splat: () => { tone(210, 0, .14, 'sawtooth', .11, 60); tone(700, .01, .07, 'square', .04, 180); },
  /* a mandolin: every note is plucked several times, quickly */
  win: () => [[0, 659], [1, 659], [2, 698], [3, 784], [4.5, 698], [5, 659], [6, 1047]].forEach(([b, f], i) => { const n = i === 6 ? 7 : 2; for (let j = 0; j < n; j++) { tone(f, .35 + b * .13 + j * .065, .16, 'triangle', .13); tone(f / 2, .35 + b * .13 + j * .065, .12, 'sawtooth', .025); } }),
};

/* ---------- The level ---------- */
let L, sim, side = 0, up = 0, food, over, hinted, auto, trails, note, swing = 9, stains = 0, run, eased = new Map(), now = 0, shown = 0;
const lock = () => L.lock || {}, top = () => L.max || 14, timing = () => lock().side != null && lock().up != null;
const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.8 -3.3L9.2 -2.7L4.4 1.7L5.8 8.2L0 4.9L-5.8 8.2L-4.4 1.7L-9.2 -2.7L-2.8 -3.3Z" fill="${i < n ? '#ea8425' : 'none'}" stroke="${i < n ? '#8e270a' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .5}"/>`).join('') + '</svg>';
const say = t => { $('msg').textContent = t; }, tell = t => { note = t; if ($('note').textContent !== t) $('note').textContent = t; };
const title = (t, s) => { $('name').innerHTML = `<span>${t}</span>${s == null ? '' : starRow(s)}`; };

function start(n) {
  save.at = Math.max(0, Math.min(LEVELS.length - 1, n | 0)); keep(); L = LEVELS[save.at]; hinted = 0; auto = null; run = null;
  if (L.endless) { run = { n: 0, miss: 0 }; return serve(); }
  title(`${save.at + 1}. ${L.t}`, save.stars[save.at] || 0); say(L.say); open(L.start);
}
function open([a, b]) {
  sim = new Sim(L); over = false; trails = []; tell(''); [side, up] = settle(L, a, b); food = L.food || 'meatball'; shown = 0; eased.clear();
  $('picks').hidden = !L.picks; $('go').textContent = L.lift ? 'Let go' : 'Fling'; document.body.classList.toggle('timing', timing());
  place(); paint(); dress(); if (L.picks) picks();
}
/* The endless kitchen: one guest after another, three misses. */
function serve(same) {
  if (!same) { L = { ...guest(run.n), seed: run.n + 1, endless: true }; const s = L.max / 14; open([5 * s, 5 * s]); }
  title('Seconds, please'); say(run.miss + run.n ? `Guests fed: ${run.n}. Misses left: ${3 - run.miss}.${save.best ? ` Your best: ${save.best}.` : ''}` : LEVELS.at(-1).say); dress();
}
function place() {
  const w = L.wind, n = sim.world.name, bits = []; if (L.world) bits.push(L.world === 'space' ? n : `${n}, gravity ${sim.g.toFixed(1)}`);
  if (w) bits.push(`Wind ${Math.abs(w.v)} m/s ${w.v < 0 ? '←' : '→'}${w.low ? ' up high' : ''}`); if (L.endless && L.air) bits.push(FOODS[L.food].name); $('place').textContent = bits.join(' · ');
}
function dress() {
  document.body.classList.toggle('over', over); document.body.classList.toggle('choice', !!L.picks); $('deck').hidden = over; $('end').hidden = !over; if (over) $('picks').hidden = true; else $('picks').hidden = !L.picks;
  $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('hint').disabled = over || !!auto || !!L.endless; dials();
}
const f1 = v => (Math.round(v * 10) / 10 || 0).toFixed(1).replace('-', '−');
function dials() {
  $('up').textContent = f1(up); $('side').textContent = f1(side); const k = lock(), busy = !!auto;
  document.querySelectorAll('.dial button').forEach(b => { b.disabled = busy || k[b.dataset.d] != null || k.speed && b.dataset.d === 'side'; });
  $('go').disabled = busy || sim.status !== 'aim'; drawPad();
}
function set(a, b) { if (auto || over) return; const q = settle(L, a, b); if (q[0] === side && q[1] === up) return; [side, up] = q; dials(); }
function picks() {
  $('picks').innerHTML = L.picks.map(k => `<button data-k="${k}" aria-pressed="${k === food}"><canvas width="78" height="78"></canvas>${FOODS[k].name}</button>`).join('');
  $('picks').querySelectorAll('button').forEach(b => { const c = b.firstChild.getContext('2d'); c.translate(39, 39); c.scale(115, 115); Art.food(c, b.dataset.k); });
}

/* ---------- Throwing ---------- */
function fling() {
  if (over || sim.status !== 'aim') return; wake(); tell(''); if (!sim.fling(side, up, food)) return; swing = 0; sfx.fling(); dials();
}
const name = q => ({ curls: 'Rosa', scarf: 'Pina', cap: 'Grandpa', bald: 'Beppe', kid: 'Luca', kid2: 'Enzo', captain: 'The captain', dog: 'Bruno' })[q.look] || 'The guest';
function verdict(balls) {
  const T = b => b.time.toFixed(2) + ' s', fed = balls.filter(b => b.end === 'eaten').length, b = balls.find(q => q.end !== 'eaten');
  if (!b) { const left = sim.who.filter(q => q.fed < q.need); if (!left.length) return ''; return left[0].need > 1 && left[0].fed ? 'One down. Now the other road.' : left.length === 1 ? 'Got it. One more to feed.' : `Got it. ${left.length} more to feed.`; }
  const m = b.miss, far = m == null || Math.abs(m) < .9 ? '' : `${Math.abs(m).toFixed(1)} m too ${m > 0 ? 'far' : 'short'}`, some = fed ? ' Another one was eaten.' : '';
  if (b.end === 'back') return 'Caught it, but not on the other side of the arch.';
  if (b.end === 'face') { const y = b.who.yawn; if (b.same) return 'That was the same road again.'; if (y) return b.time < y[0] ? `Too early: ${T(b)}. ${name(b.who)} yawns at ${((y[0] + y[1]) / 2).toFixed(1)} s.` : `Too late: ${T(b)}. ${name(b.who)} yawns at ${((y[0] + y[1]) / 2).toFixed(1)} s.`; return `${name(b.who)} is already full.`; }
  if (b.end === 'wall') return (b.y > b.wall.y + b.wall.h ? 'It landed on top' : 'It hit the side') + ` after ${T(b)}.` + some;
  if (b.end === 'gone') return 'And away it goes.' + some;
  return far ? `${far}. In the air for ${T(b)}.${some}` : `So close. In the air for ${T(b)}.${some}`;
}
function landed() {
  const B = sim.last; trails.unshift(B); trails.length = Math.min(2, trails.length); shown = 0;
  if (run && !auto) {
    if (sim.status === 'won') { run.n++; save.best = Math.max(save.best, run.n); keep(); run.wait = 1.5; tell(['Delicious!', 'Down in one.', 'More, please!'][run.n % 3]); sfx.win(); return; }
    run.miss++; tell(verdict(B)); if (run.miss < 3) { serve(true); return; }
    over = true; title('The kitchen is closed'); say(!run.n ? 'Nobody got a bite this evening.' : `You fed ${run.n} ${run.n === 1 ? 'guest' : 'guests'}. ${run.n >= save.best ? 'That is your best evening so far.' : `Your best evening: ${save.best}.`}`); $('again').textContent = 'All levels'; $('next').textContent = 'Open again'; dress(); return;
  }
  if (sim.status === 'won') {
    const s = sim.stars(), was = !!auto; over = true; auto = null; if (!was) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep(); }
    title(was ? 'That is how' : ['', 'All fed', 'Molto bene!', 'Perfetto!'][s], was ? null : s); say(L.fact); tell(''); $('again').textContent = was ? 'Now I try' : 'Again'; $('next').textContent = save.at === LEVELS.length - 2 ? 'Endless' : 'Next'; sfx.win(); dress(); return;
  }
  tell(verdict(B)); if (auto) { auto.i++; auto.p = -.7; } dials();
}
function demo() { const h = hinted; start(save.at); hinted = h; auto = { i: 0, p: -.3, from: [side, up] }; say('Watch the two speeds, then the dots.'); dress(); }
function autoStep(dt) { // returns true while the world should stand still
  if (sim.status !== 'aim') return false; const a = auto, q = L.sol[a.i]; if (!q) { auto = null; dress(); return false; }
  if (a.p < 1) { if (a.p <= 0) a.from = [side, up]; a.p += dt * 1.4; const t = Math.max(0, Math.min(1, a.p)), e = t * t * (3 - 2 * t); if (q[2] && q[2] !== food) { food = q[2]; picks(); } const to = settle(L, q[0], q[1]); side = a.from[0] + (to[0] - a.from[0]) * e; up = a.from[1] + (to[1] - a.from[1]) * e; dials(); return true; }
  if (sim.t < (q[3] || 0)) return false; fling(); return false;
}

/* ---------- The picture ---------- */
let W = 0, H = 0, dpr = 1, k = 24, ox = 0, oy = 0, still, grout, preview = {};
const X = x => ox + x * k, Y = y => oy - y * k, TILE = 2;
const at = (x, y, s, f) => { g.save(); g.translate(X(x), Y(y)); g.scale(k * s, k * s); f(); g.restore(); };
function size() { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2.5, devicePixelRatio || 1); if (!W || !H) return; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); const p = pad.clientWidth || 146; pad.width = pad.height = Math.round(p * dpr); if (sim) { paint(); drawPad(); } }
function paint() { // the still picture, and the joints between the tiles that go over everything
  if (!W || !H) return; const low = L.sea ? 1.6 : 1.2; k = Math.min(W / sim.w, H / sim.h); ox = (W - sim.w * k) / 2; oy = H - low * k; if (W > sim.w * k * 1.25) ox = Math.max(ox * .8, 0);
  const raw = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }), b = raw.getContext('2d'), a0 = -ox / k, a1 = (W - ox) / k, up = oy / k;
  b.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, oy * dpr); Art.backdrop(b, L, a0, a1, up);
  if (!L.world) { b.save(); const s = Math.min(1.35, Math.max(1, (a1 - a0) / 20)); b.translate(Math.min(a1 - 2.4 * s, a1 - 2.2), -up + 2.6 * s); Art.sun(b, 1.15 * s); b.restore(); }
  for (const w of sim.walls) if (w.kind === 'house' && w.y) { b.fillStyle = '#c3d4f1'; b.fillRect(w.x + .1, -w.y - .1, w.w - .2, w.y); b.fillStyle = '#9db7e6'; b.fillRect(w.x + .1, -w.y - .1, w.w - .2, .3); }
  sim.walls.forEach((w, i) => { b.save(); b.translate(w.x, -w.y); Art.wall(b, w, i * 31 + save.at); b.restore(); }); Art.band(b, L, a0, a1, TILE);
  if (!L.world && !L.lift && L.from[1] < 8) { b.save(); b.translate(a0 + 1.1, -up + .1); b.scale(.95, .95); Art.lemons(b); b.restore(); }
  still = document.createElement('canvas'); still.width = raw.width; still.height = raw.height; const s = still.getContext('2d'); s.drawImage(raw, 0, 0);
  grout = document.createElement('canvas'); grout.width = raw.width; grout.height = raw.height; const q = grout.getContext('2d'), r = Art.dice(save.at + 11), T = TILE * k * dpr, x0 = ox * dpr, y0 = oy * dpr, night = Art.dark(L);
  for (let i = Math.floor(-x0 / T); x0 + i * T < raw.width; i++) for (let j = Math.ceil((raw.height - y0) / T); y0 + j * T > 0; j--) {
    const x = x0 + i * T, y = y0 + (j - 1) * T, c = Math.max(0, x), d = Math.max(0, y), w = Math.min(T, raw.width - c), h = Math.min(T, raw.height - d); if (w <= 0 || h <= 0) continue;
    s.drawImage(raw, c, d, w, h, c + (r() - .5) * 2 * dpr, d + (r() - .5) * 2 * dpr, w, h); // tiles are never laid perfectly
    q.fillStyle = r() < .5 ? `rgba(18,35,95,${r() * .035})` : `rgba(255,255,255,${r() * .09})`; q.fillRect(x, y, T, T);
    const G = q.createLinearGradient(x, y, x + T * .6, y + T * .6); G.addColorStop(0, 'rgba(255,255,255,.2)'); G.addColorStop(.35, 'rgba(255,255,255,0)'); q.fillStyle = G; q.fillRect(x, y, T, T);
    q.strokeStyle = night ? 'rgba(8,16,56,.6)' : 'rgba(120,140,180,.42)'; q.lineWidth = 1.7 * dpr; q.strokeRect(x, y, T, T); q.strokeStyle = night ? 'rgba(190,205,245,.2)' : 'rgba(255,255,255,.85)'; q.lineWidth = .8 * dpr; q.strokeRect(x + dpr, y + dpr, T, T);
  }
  preview.key = null;
}
function stain(b) { // sauce stays on the tiles until you start over
  if (b.end !== 'wall' && b.end !== 'ground' || !still) return; const s = still.getContext('2d'); s.save(); s.setTransform(dpr * k, 0, 0, dpr * k, X(b.x) * dpr, Y(b.y) * dpr); s.scale(L.big || 1, L.big || 1); Art.splat(s, b.food, ++stains); s.restore();
}
const blob = (x, y, r, col, line) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1.4; g.stroke(); } };
function dash(a, b, c, d, col, w, gap) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash(gap || []); g.stroke(); g.setLineDash([]); }
function arrow(x, y, dx, dy, col, w = 4) { const l = Math.hypot(dx, dy); if (l < 5) return; const u = dx / l, v = dy / l, h = Math.min(11, l * .6), ex = x + dx, ey = y + dy; for (const [c, e] of [['#fff', 3], [col, 0]]) { dash(x, y, ex - u * h * .8, ey - v * h * .8, c, w + e); g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - u * h - v * h * .62, ey - v * h + u * h * .62); g.lineTo(ex - u * h + v * h * .62, ey - v * h - u * h * .62); g.closePath(); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = e; g.lineJoin = 'round'; if (e) g.stroke(); g.fill(); } }
const RAIL = 11, reach = () => 3.6 / top();

function trail(balls, faint, grid) {
  for (const b of balls) {
    g.beginPath(); b.path.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.strokeStyle = faint ? '#8fa9dd77' : Art.dark(L) ? '#ffffff88' : '#1d379655'; g.lineWidth = 2; g.stroke(); if (faint) continue;
    b.beats.forEach(([x, y], i) => {
      if (grid && balls[balls.length - 1] === b && i < grid) { dash(X(x), Y(y), X(x), Y(0), '#ea8425cc', 1.6, [2, 5]); dash(X(x), Y(y), RAIL, Y(y), '#3d9b58cc', 1.6, [2, 5]); }
      blob(X(x), Y(y), 3.6, C.rust, '#fff');
    });
  }
}
function rails(balls) { // the same flight, seen as two separate motions
  for (const b of balls) for (const [x, y] of b.beats) { blob(X(x), Y(0), 5, '#ea8425', C.deep); blob(RAIL, Y(y), 5, '#3d9b58', C.deep); }
}
function curls(t) {
  const w = L.wind; if (!w) return; const span = W / k + 6, lo = w.low ?? .8, hi = oy / k, d = Math.sign(w.v);
  for (let i = 0; i < 13; i++) { const y = lo + .5 + (hi - lo - .8) * ((i * .618) % 1), x = ((i * 5.3 + w.v * t) % span + span) % span - ox / k - 3; at(x, y + .1 * Math.sin(t + i), 1, () => { g.scale(d, 1); g.globalAlpha = .8; brush(g, i % 3 ? [[-1.3, .05], [-.6, -.08], [.1, .06], [.8, 0]] : [[-1.5, .1], [-.5, 0], [.4, .08], [.75, -.25], [.45, -.42], [.25, -.2]], .085, Art.dark(L) ? '#fff' : C.mid); g.globalAlpha = 1; }); }
  if (w.low) dash(0, Y(w.low), W, Y(w.low), '#5f82cf99', 1.5, [3, 8]);
}
function guests(t) {
  const ball = sim.balls.find(b => !b.end);
  for (const q of sim.who) {
    if (q.pot) continue; const m = sim.mouth(q), s = q.r / .85, full = q.fed >= q.need, since = sim.t - q.ate; let { x, y } = m; if (q.falls && q.fed) { const T = Math.max(0, since); x = q.at[0]; y = Math.max(q.net + .2, q.at[1] - 3 * T - 4.9 * T * T); }
    const want = full || since < .5 ? 0 : q.yawn ? m.open ? 1 : 0 : ball ? 1 : .72 + .1 * Math.sin(t * 2.4 + q.x), e = eased.get(q) ?? want, o = e + (want - e) * .25; eased.set(q, o);
    let lx = -.8, ly = -.5; if (ball) { const d = Math.hypot(ball.x - x, ball.y - y) || 1; lx = (ball.x - x) / d; ly = -(ball.y - y) / d; }
    const floor = q.falls || L.world === 'space' ? 1.6 : (y - (q.on || 0)) / s;
    if (q.falls && !q.fed && sim.tau == null) at(x, y, 1, () => Art.bunch(g, t)); if (q.falls) at(q.x, q.net - .95, 1, () => Art.net(g));
    at(x, y, s, () => { if (q.falls && sim.tau != null && !q.fed) g.rotate(.12 * Math.sin(t * 14)); Art.person(g, q.look || 'curls', { open: o, lx, ly, t, floor: q.boat ? 1.5 : floor, chew: since < 2.6 && q.fed > 0, sleep: q.yawn && !m.open && !full, splat: sim.t - q.hit < 1.4 && q.hit > 0 && sim.t - q.hit >= 0 ? 'meatball' : null }); if (q.boat) Art.boat(g, t); });
    if (q.yawn && !full) { // the ring shows when the yawn comes
      const R = 1.5 * k, all = q.yawn[1] * 1.25, A = v => -Math.PI / 2 + v / all * TAU, px = X(x), py = Y(y + .15), arc = (a, b, c, w) => { g.beginPath(); g.arc(px, py, R, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.stroke(); };
      arc(0, TAU, '#fff', 8); arc(0, TAU, C.pale, 5); arc(A(q.yawn[0]), A(q.yawn[1]), C.green, 9); if (sim.tau) arc(A(0), A(Math.min(sim.tau, all)), C.rust, 5); const a = A(sim.tau ? Math.min(sim.tau, all) : 0); blob(px + R * Math.cos(a), py + R * Math.sin(a), 5, C.rust, '#fff');
    }
  }
}
function cook(t) {
  const [x, y] = sim.spoon(), s = L.big || 1, w = swing < .1 ? -.95 * swing / .1 : -.95 * Math.exp(-(swing - .1) * 5), full = sim.status === 'aim' && !over, o = { swing: w, kind: L.balls && L.balls[0].food || food, full, t };
  if (L.ride && !L.lift) { at(x - 1.1, 0, 1, () => { g.save(); g.translate(-.5, -.42 + .02 * Math.sin(t * 30)); Art.nonna(g, { ...o, seat: true }); g.restore(); Art.vespa(g, t); }); at(x + .02, y - .62, 1, () => Art.pot(g, t)); return; }
  if (L.lift) { at(x - 1.1, y - 1.9, 1, () => { g.save(); g.scale(.82, .82); Art.balloon(g, t); g.restore(); Art.nonna(g, o); Art.basket(g); }); return; }
  at(x - 1.1 * s, y - 1.9 * s, s, () => { Art.nonna(g, o); if (!L.bare && x > 3) { g.translate(-1.15, 0); Art.pot(g, t); } });
}
function aim() {
  if (over || sim.status !== 'aim') return; const [x, y] = sim.spoon(), r = reach() * k, px = X(x), py = Y(y);
  if (L.sight && (side || up)) { const l = 30 / Math.hypot(side, up); dash(px, py, X(x + side * l), Y(y + up * l), C.ink, 2.4, [1, 8]); }
  const key = [side, up, food, save.at, run && run.n].join(); if (preview.key !== key || L.ride) { const s = new Sim(L); s.t = sim.t; s.fling(side, up, food); const n = sim.world.beat * 3.2 / STEP; for (let i = 0; i < n && s.status === 'fly'; i++) s.step(); preview = { key, b: s.balls.length ? s.balls : s.last }; }
  for (const b of preview.b) for (let i = 6; i < b.path.length; i += Math.max(5, Math.round(sim.world.beat * 16))) blob(X(b.path[i][0]), Y(b.path[i][1]), 2.6, '#fff', C.ink);
  if (L.lift || timing()) return;
  arrow(px, py, side * r, 0, '#ea8425'); arrow(px, py, 0, -up * r, '#2f8f4c'); if (side && up) arrow(px, py, side * r, -up * r, C.ink, 3);
}
function draw() {
  if (!W || !still) return; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); const t = now;
  g.fillStyle = Art.dark(L) ? '#ffffff30' : '#ffffffb8'; g.fillRect(0, 0, RAIL * 2, oy); curls(t);
  if (L.sea) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, Y(.05 - i * .5) + 3 * Math.sin(x / 26 + t * 1.6 + i * 2)); g.lineTo(W, H); g.fillStyle = ['#5f82cf', '#2f4fb0', '#1d3796'][i]; if (i === 0) guests(t); g.fill(); }
  const fly = sim.balls; if (trails[1]) trail(trails[1], true); if (trails[0] && !fly.length) trail(trails[0], false, over ? Math.floor(shown * 9) : 0); if (fly.length) trail(fly);
  if (!L.sea) guests(t); cook(t); rails(fly.length ? fly : trails[0] || []); aim();
  for (const b of fly) if (!b.end) {
    const y = Math.max(16, Y(b.y)); if (Y(b.y) < -6) { arrow(X(b.x), 30, 0, -20, C.rust); const s = `${Math.round(b.y)} m`; g.font = '600 14px Gabarito, sans-serif'; g.textAlign = 'center'; g.fillStyle = Art.dark(L) ? '#fff' : C.deep; g.fillText(s, X(b.x), 46); }
    else { const r = reach() * k * .62; arrow(X(b.x), y, b.vx * r, 0, '#ea8425', 3); arrow(X(b.x), y, 0, -b.vy * r, '#2f8f4c', 3); at(b.x, b.y, L.big || 1, () => Art.food(g, b.food, t * 7)); }
    blob(X(b.x), Y(0), 6, '#ea8425', C.deep); blob(RAIL, Y(b.y), 6, '#3d9b58', C.deep);
  }
  g.drawImage(grout, 0, 0, W, H);
  if (sim.tau != null) { $('clock').hidden = false; $('clock').textContent = sim.tau.toFixed(1) + ' s'; } else $('clock').hidden = true;
}

/* ---------- The square where both speeds are set ---------- */
const PM = 13;
function padMap() { const s = pad.clientWidth || 146, d = L.down ? 2 : 1, u = (s - PM * 2) / top(); return { s, u: u / (L.down ? 1 : 1), x0: PM, y0: L.down ? s / 2 : s - PM, v: u / d }; }
function drawPad() {
  if (!pad.width || !L) return; const m = padMap(), G = pg, s = m.s; G.setTransform(pad.width / s, 0, 0, pad.width / s, 0, 0); G.fillStyle = '#f5f9f9'; G.fillRect(0, 0, s, s);
  const px = m.x0 + side * m.u, py = m.y0 - up * m.v, line = (a, b, c, d, col, w) => { G.beginPath(); G.moveTo(a, b); G.lineTo(c, d); G.strokeStyle = col; G.lineWidth = w; G.lineCap = 'round'; G.stroke(); }, step = top() > 16 ? 4 : 2;
  for (let v = 0; v <= top(); v += step) { line(m.x0 + v * m.u, PM, m.x0 + v * m.u, s - PM, '#cfdcf3', 1); for (const q of L.down ? [1, -1] : [1]) line(PM, m.y0 - q * v * m.v, s - PM, m.y0 - q * v * m.v, '#cfdcf3', 1); }
  const K = lock(); if (K.speed) { G.beginPath(); G.arc(m.x0, m.y0, K.speed * m.u, -Math.PI / 2, 0); G.strokeStyle = '#8fa9dd'; G.lineWidth = 7; G.stroke(); } if (K.up != null) line(PM, py, s - PM, py, '#a9c2ec', 7); if (K.side != null) line(px, PM, px, s - PM, '#a9c2ec', 7);
  line(m.x0, m.y0, px, m.y0, '#ea8425', 6); line(m.x0, m.y0, m.x0, py, '#2f8f4c', 6); G.setLineDash([2, 5]); line(px, m.y0, px, py, '#ea8425', 2); line(m.x0, py, px, py, '#2f8f4c', 2); G.setLineDash([]); line(m.x0, m.y0, px, py, C.ink, 3.5);
  G.beginPath(); G.arc(px, py, 11, 0, TAU); G.fillStyle = C.rust; G.fill(); G.strokeStyle = '#fff'; G.lineWidth = 3; G.stroke(); G.beginPath(); G.arc(px - 3, py - 3, 2.5, 0, TAU); G.fillStyle = '#ffb58c'; G.fill();
}
function drag(el, begin, move) {
  let id = null, d; el.addEventListener('pointerdown', e => { if (e.button || id !== null) return; wake(); if (auto || over || sim.status !== 'aim') return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} const r = el.getBoundingClientRect(); d = begin(e.clientX - r.left, e.clientY - r.top); move(d, e.clientX - r.left, e.clientY - r.top); });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const r = el.getBoundingClientRect(); move(d, e.clientX - r.left, e.clientY - r.top); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === id) id = null; }); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
}
/* On a fixed-speed spoon only the direction counts, so read the angle of the finger. */
const steer = (a, b) => { const s = lock().speed; if (s) { const l = Math.hypot(a, b) || 1; set(0, Math.max(0, b / l) * s); } else set(a, b); };
drag(pad, (x, y) => { const m = padMap(), px = m.x0 + side * m.u, py = m.y0 - up * m.v; return Math.hypot(px - x, py - y) < 26 ? [px - x, py - y] : [0, 0]; }, (d, x, y) => { const m = padMap(); steer((x + d[0] - m.x0) / m.u, (m.y0 - y - d[1]) / m.v); });
drag(cv, (x, y) => ({ x, y, side, up }), (d, x, y) => { const r = reach() * k; if (Math.hypot(x - d.x, y - d.y) > 3) steer(d.side + (x - d.x) / r, d.up - (y - d.y) / r); });

/* ---------- Buttons ---------- */
let held; const nudge = (d, by) => { const q = by * .2; d === 'up' ? set(side, up + q) : set(side + q, up); };
document.querySelectorAll('.dial button').forEach(b => {
  const go = () => nudge(b.dataset.d, +b.dataset.by), off = () => { clearTimeout(held); clearInterval(held); };
  b.addEventListener('pointerdown', e => { if (e.button) return; go(); off(); held = setTimeout(() => { held = setInterval(go, 60); }, 380); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, off);
  b.addEventListener('click', e => { if (e.detail === 0) go(); }); b.addEventListener('contextmenu', e => e.preventDefault());
});
$('go').addEventListener('click', fling); $('reset').addEventListener('click', () => { const h = hinted; start(save.at); hinted = h; dress(); });
$('hint').addEventListener('click', () => { wake(); if (hinted) return demo(); hinted = 1; say(L.hint); dress(); });
$('again').addEventListener('click', () => run ? list() : start(save.at)); $('next').addEventListener('click', () => start(run ? save.at : save.at + 1));
$('picks').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || auto || sim.status !== 'aim') return; food = b.dataset.k; $('picks').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); });
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); tone(660); } });
function list() {
  $('list').innerHTML = CHAPTERS.map((n, c) => `<h3>${n}</h3>` + LEVELS.map((l, i) => l.c === c ? `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${i + 1}</span><span>${l.t}</span>${l.endless ? `<small>${save.best ? 'Best ' + save.best : 'Endless'}</small>` : starRow(save.stars[i] || 0)}</button>` : '').join('')).join(''); $('levels').showModal();
}
$('levelsB').addEventListener('click', list); $('list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } });
$('helpB').addEventListener('click', () => $('help').showModal());
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });
$('helpdots').innerHTML = Array.from({ length: 7 }, (_, i) => { const u = i / 6, x = 60 + 220 * u, y = 112 - 94 * 4 * u * (1 - u); return `<path d="M${x} ${y}V126" stroke="#ea8425" stroke-dasharray="2 5" stroke-width="2"/><path d="M${x} ${y}H34" stroke="#3d9b58" stroke-dasharray="2 5" stroke-width="2"/><circle cx="${x}" cy="126" r="5" fill="#ea8425" stroke="#12235f"/><circle cx="34" cy="${y}" r="5" fill="#3d9b58" stroke="#12235f"/><circle cx="${x}" cy="${y}" r="5" fill="#cb431a" stroke="#fff"/>`; }).join('');
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const q = { ArrowUp: ['up', 1], ArrowDown: ['up', -1], ArrowRight: ['side', 1], ArrowLeft: ['side', -1] }[e.key];
  if (q) { e.preventDefault(); if (sim.status === 'aim') nudge(...q); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); over ? $('next').click() : fling(); } else if (e.key.toLowerCase() === 'r') $('reset').click();
});

/* ---------- Clockwork ---------- */
let before = 0, debt = 0;
function tick(dt) {
  now += dt; swing += dt; shown += dt; if (run && run.wait) { run.wait -= dt; if (run.wait <= 0) { run.wait = 0; serve(); } }
  if (auto && autoStep(dt)) return; debt += dt * (L.rate || 1);
  while (debt >= STEP) { debt -= STEP; const was = sim.balls, live = was.filter(b => !b.end); sim.step(); for (const b of live) if (b.end) { b.end === 'eaten' || b.end === 'back' ? sfx.gulp() : b.end !== 'gone' && sfx.splat(); stain(b); } if (was.length && !sim.balls.length) landed(); }
}
function frame(t) { const dt = Math.min(.05, t / 1000 - before); before = t / 1000; if (!document.querySelector('dialog[open]')) { tick(Math.max(0, dt)); draw(); } requestAnimationFrame(frame); }
new ResizeObserver(size).observe($('stage')); sound(); start(save.at); size(); document.fonts?.ready.then(size);
window.openWide = { start, set: (a, b) => set(a, b), tick, draw, fling, get sim() { return sim; } };
requestAnimationFrame(frame);
