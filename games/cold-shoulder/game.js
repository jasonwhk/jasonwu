import { Sim, KIND, STEP } from './engine.js';
import { LEVELS, ACTS } from './levels.js';
import { INK, RING, background, animal, barrel, fish, shadow, sling, arrow, dot, rnd } from './art.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, hyp = Math.hypot, T = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, WHO = { p: 'puffin', s: 'seal', w: 'walrus' };

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, fish: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('cold-shoulder') || '{}') }; } catch {}
save.at = clamp(save.at | 0, 0, LEVELS.length - 1);
const keep = () => { try { localStorage.setItem('cold-shoulder', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, noise;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch {} }
function tone(f, at = 0, len = .3, type = 'triangle', vol = .15, to) { if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
function puff(len, f, vol, to = f * .2) { if (!ac || !save.sound || !noise) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(ac.destination); s.start(t, Math.random() * .4); s.stop(t + len); }
const boing = (m, v) => { const f = 420 / Math.cbrt(m), q = clamp(v / 6, .15, 1); tone(f, 0, .16, 'sine', .3 * q, f * 1.7); tone(f * 2, .02, .1, 'triangle', .1 * q, f * 2.6); puff(.05, 1800, .12 * q); };

/* ---------- State ---------- */
let L, sim, mode, clock = 0, over = 0, hinted = 0, auto = null, autoT = 0, rest = 0, freeze = 0, aim = null, sets = {}, kb = null, ghost = null, trace = null, traceT = 0, bits = [], sq = new Map(), noteT = 0, sumS = 0, tries = 0;
const cv = $('view'), g = cv.getContext('2d'), sc = $('sum'), sg = sc.getContext('2d'), bg = document.createElement('canvas'); let W = 1, H = 1, D = 1, S = 40, X0 = 0, Y0 = 0;
function size() { const r = cv.getBoundingClientRect(); D = Math.min(3, devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = W * D; cv.height = H * D; S = Math.min(W / 10, H / 12.3); X0 = (W - 10 * S) / 2; Y0 = (H - 12.3 * S) / 2; sc.width = sc.clientWidth * D; sc.height = sc.clientHeight * D; paint(); }
function paint() { bg.width = cv.width; bg.height = cv.height; const q = bg.getContext('2d'); q.setTransform(S * D, 0, 0, S * D, X0 * D, Y0 * D); background(q, L, -X0 / S, -Y0 / S, (W - X0) / S, (H - Y0) / S); }

function note(t, good, sec = 0) { $('note').textContent = t; $('note').className = good ? 'good' : ''; noteT = sec; }
function start(n, same) {
  if (n !== save.at || !L) { ghost = null; hinted = 0; tries = 0; } save.at = n; keep(); L = LEVELS[n]; $('name').textContent = L.open ? L.t : `${n + 1}. ${L.t}`; $('msg').textContent = L.d;
  $('add').hidden = !L.open; $('hint').disabled = !!L.open; $('msg').style.minHeight = L.open ? '3.4em' : ''; $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('next').hidden = true; auto = null; if (!same) note(''); fresh(); size();
}
function fresh() { sim = new Sim(L); mode = L.open ? 'run' : 'ready'; over = rest = freeze = 0; aim = null; sets = {}; kb = null; trace = {}; traceT = 0; bits = []; sq.clear(); sumS = 0; $('next').hidden = true; }
const can = b => L.open ? b.state === 'on' : sim.ready(b);
const loose = () => sim.balls.filter(b => can(b) && b.k !== 'b');

/* ---------- Flinging ---------- */
function let_go(i, v, deg) {
  if (L.together && !auto) { sets[i] = { v, deg }; tone(300 + 40 * v, 0, .1); if (sim.balls.some((b, j) => b.sling && !sets[j])) { $('msg').textContent = 'Set. Now pull the other one, and both will go.'; return; } mode = 'run'; $('msg').textContent = L.d; for (const j in sets) sim.fling(+j, sets[j].v, sets[j].deg); ghost = { ...ghost, aims: { ...sets } }; sets = {}; return; }
  mode = 'run'; const b = sim.balls[i];
  if (L.open) { const m = b.body; b.sling = 1; b.flung = false; const k = b.m / m.m; m.vx += Math.cos(deg * RAD) * v * k; m.vy += Math.sin(deg * RAD) * v * k; sim.events.push({ type: 'fling', b, x: b.x, y: b.y, v }); }
  else sim.fling(i, v, deg);
  if (!auto) { ghost = { ...ghost, aims: { ...(sim.used > 1 ? ghost?.aims : {}), [i]: { v, deg } } }; } note('');
}
const world = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - X0) / S, (e.clientY - r.top - Y0) / S]; }, PULL = .46;
function measure(b, dx, dy) {
  const max = L.max || 6, dirs = b.dirs || (b.dir !== undefined ? [b.dir] : null); let len = hyp(dx, dy), deg = Math.atan2(-dy, -dx) / RAD;
  if (dirs) { let best = -1; for (const d of dirs) { const q = -(dx * Math.cos(d * RAD) + dy * Math.sin(d * RAD)); if (q > best) { best = q; deg = d; } } len = best; } else deg = Math.round(deg * 2) / 2;
  const v = Math.min(max, Math.round((len - .12) / PULL)); return v < 1 ? null : { v, deg };
}
cv.onpointerdown = e => {
  if (aim || auto || e.button > 0) return; wake(); cv.classList.remove('kb'); if (mode === 'won') return; if (mode === 'lost') { fresh(); }
  const [x, y] = world(e), c = loose(); if (!c.length) return; const b = c.reduce((a, q) => hyp(q.x - x, q.y - y) - q.r < hyp(a.x - x, a.y - y) - a.r ? q : a), near = hyp(b.x - x, b.y - y) < b.r + .6; if (L.open && !near) return;
  e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch {} if (L.live && mode === 'ready') mode = 'run'; kb = null; delete sets[b.i]; aim = { id: e.pointerId, b, ox: near ? b.x : x, oy: near ? b.y : y, now: null, log: [] }; pull(e);
};
function pull(e) { if (!aim || e.pointerId !== aim.id) return; const [x, y] = world(e), was = aim.now?.v; aim.now = measure(aim.b, x - aim.ox, y - aim.oy); aim.log.push([e.timeStamp, aim.now, x, y]); if (aim.log.length > 40) aim.log.shift(); if (aim.now && aim.now.v !== was) tone(180 + aim.now.v * 45, 0, .05, 'triangle', .07); }
cv.onpointermove = pull;
cv.onpointerup = e => {
  if (!aim || e.pointerId !== aim.id) return; pull(e); const a = aim; aim = null; if (!a.now || !can(a.b)) return;
  /* A lifting finger wobbles: use where it was a moment earlier, unless it was a real move */
  let v = a.now; const n = a.log.at(-1), q = a.log.findLast(l => n[0] - l[0] > 60); if (q && q[1] && hyp(q[2] - n[2], q[3] - n[3]) < .22) v = q[1]; let_go(a.b.i, v.v, v.deg);
};
cv.onblur = () => cv.classList.remove('kb'); cv.onkeyup = e => { if (e.key === 'Tab') cv.classList.add('kb'); };
cv.onpointercancel = () => aim = null;
function key(k, fine) {
  if (mode === 'won' || auto) return; if (mode === 'lost') fresh(); const c = loose(); if (!c.length) return; if (!kb || !can(sim.balls[kb.i])) { const b = c.find(b => !sets[b.i]) || c[0]; kb = { i: b.i, v: 3, deg: b.dirs?.[0] ?? b.dir ?? -90 }; if (k !== 'enter') return; }
  const b = sim.balls[kb.i]; if (k === 'n') { const q = c[(c.indexOf(b) + 1) % c.length]; kb = { i: q.i, v: 3, deg: q.dirs?.[0] ?? q.dir ?? -90 }; }
  if (k === 'arrowup') kb.v = Math.min(L.max || 6, kb.v + 1); if (k === 'arrowdown') kb.v = Math.max(1, kb.v - 1);
  if (k === 'arrowleft' || k === 'arrowright') { if (b.dirs) kb.deg = b.dirs[(b.dirs.indexOf(kb.deg) + 1) % b.dirs.length]; else if (b.dir === undefined) kb.deg += (k === 'arrowleft' ? -1 : 1) * (fine ? .5 : 2); }
  if (k === 'enter') { const q = kb; kb = null; wake(); let_go(q.i, q.v, q.deg); }
}
onkeydown = e => { if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key === ' ' ? 'enter' : e.key.toLowerCase(); if (k === 'r') return $('reset').click(); if (e.target.closest?.('button, a')) return; if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'enter', 'n'].includes(k)) { e.preventDefault(); cv.classList.add('kb'); if (k === 'enter' && mode === 'won') return $('next').click(); key(k, e.shiftKey); } };

/* ---------- Buttons and dialogs ---------- */
$('reset').onclick = () => { wake(); start(save.at); };
$('next').onclick = () => { wake(); start(Math.min(LEVELS.length - 1, save.at + 1)); cv.focus({ preventScroll: true }); };
$('hint').onclick = () => { wake(); if (!hinted) { hinted = 1; $('msg').textContent = L.hint; $('hint').textContent = 'Show me'; if (mode === 'won') { start(save.at); $('msg').textContent = L.hint; } return; } fresh(); $('msg').textContent = L.hint; auto = L.s.map(s => [...s]); autoT = 1.1; note('Watch, then try it yourself', false, 2.6); };
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }; $('sound').onclick = () => { save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); tone(660); } };
$('add').onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); if (sim.balls.filter(b => b.state === 'on').length >= 14) return note('The ice is full', false, 2); const k = b.dataset.k === 'h' ? 'p' : b.dataset.k, r = KIND[k].r; for (let i = 0; i < 80; i++) { const x = 1.6 + r + Math.random() * (6.8 - 2 * r), y = 1.6 + r + Math.random() * (8.6 - 2 * r); if (sim.balls.some(q => q.state === 'on' && hyp(q.x - x, q.y - y) < q.r + r + .15)) continue; const q = { k, ...KIND[k], x, y, i: sim.balls.length, left: 0, state: 'on', hug: b.dataset.k === 'h' }; sim.balls.push(q); sim.bodies.push(sim.body(q, [0, 0])); tone(520, 0, .12); return; } };
const TICK = '<svg viewBox="0 0 22 22" role="img" aria-label="Solved"><circle cx="11" cy="11" r="11" fill="#00a58a"/><path d="M6 11.5l3.5 3.5L16 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', FISH = n => `<svg class="f${n ? '' : ' no'}" viewBox="0 0 34 20" role="img" aria-label="${n ? 'Fish caught' : 'Fish not caught yet'}"><path d="M1 10Q12-3 24 9l8-7q-3 8 0 16l-8-7Q12 23 1 10z" fill="${n ? '#ff8a1f' : 'currentColor'}"/></svg>`;
$('levelsB').onclick = () => { let act = -1; $('list').innerHTML = LEVELS.map((q, i) => (q.act !== act ? `<h3>${ACTS[act = q.act]}</h3>` : '') + `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${q.open ? '' : i + 1}</span><span>${q.t}</span><span>${save.done[i] ? TICK : ''}</span><span>${q.fish ? FISH(save.fish[i]) : ''}</span></button>`).join(''); $('levels').showModal(); $('list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } };
$('helpB').onclick = () => { $('help').showModal(); const c = $('who'), q = c.getContext('2d'); c.width = c.clientWidth * D; c.height = c.clientHeight * D; const s = Math.min(c.clientWidth / 7.4, 44); q.setTransform(s * D, 0, 0, s * D, c.width / 2, 58 * D); q.textAlign = 'center'; q.font = '600 .38px Gabarito, sans-serif'; [['p', -2.75, 'Puffin: 1'], ['s', -.85, 'Seal: 3'], ['w', 1.95, 'Walrus: 9']].forEach(([k, x, t], i) => { q.save(); q.translate(x, 0); animal(q, { k, ...KIND[k], i }); q.fillStyle = INK; q.fillText(t, 0, 1.46); q.restore(); }); };
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; });

/* ---------- What happens ---------- */
const spray = (x, y, n, c, v = 3, r = .1) => { for (let i = 0; i < n; i++) { const a = Math.random() * T, s = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: r * (.6 + Math.random()), c, t: .5 + Math.random() * .3, l: .8 }); } };
const pop = (x, y, text, c = INK) => bits.push({ x, y, vx: 0, vy: -.7, text, c, t: 1.1, l: 1.1 });
function events() {
  for (const e of sim.events.splice(0)) {
    if (e.type === 'hit') { boing(Math.min(e.a.m, e.b.m), e.v); if (e.v > .6) { spray(e.x, e.y, Math.min(14, 3 + e.v * 1.6), '#fff', 1.5 + e.v * .5, .07); bits.push({ ring: 1, x: e.x, y: e.y, t: .3, l: .3, r: .25 + e.v * .09 }); } const a = Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x); for (const b of [e.a, e.b]) sq.set(b, { t: .28, v: clamp(e.v / 22, .03, .24), a, ouch: e.v > 2 ? .5 : 0 }); if (e.v > 2 && !calm) freeze = Math.max(freeze, .05); }
    else if (e.type === 'hug') { tone(392, 0, .25, 'sine', .2); tone(494, .07, .25, 'sine', .2); tone(587, .14, .35, 'sine', .2); for (let i = 0; i < 4; i++) bits.push({ heart: 1, x: e.x, y: e.y, vx: (i - 1.5) * .7, vy: -1.3 - rnd(i) * .6, r: .17, t: .9, l: .9 }); if (!calm) freeze = .06; }
    else if (e.type === 'wall') { boing(2, e.v); spray(e.x, e.y, 5, '#fff', 2, .07); }
    else if (e.type === 'fling' || e.type === 'throw') { puff(.22, 900, .22, 3200); tone(130, 0, .2, 'triangle', .2, 330); }
    else if (e.type === 'jump') { tone(440, 0, .35, 'sine', .16, 990); }
    else if (e.type === 'fish') { tone(988, 0, .1, 'square', .05); tone(1319, .08, .25, 'square', .05); spray(e.x, e.y, 8, '#ffd21f', 2.4); pop(e.x, e.y - .3, 'Fish!'); }
    else if (e.type === 'splash') { puff(.5, 2600, .32); spray(e.x, e.y, 16, '#ffd9b0', 3.4, .13); bits.push({ ring: 1, sea: 1, x: e.x, y: e.y, t: .7, l: .7, r: .9 + Math.cbrt(e.m) * .3 }); }
    else if (e.type === 'tub') { puff(.4, 1500, .22); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .06, .22, 'sine', .13)); spray(e.x, e.y, 14, '#c9f6ff', 2.6, .11); }
  }
}
const lost = () => { const b = sim.who, who = b && WHO[b.k]; if (sim.why === 'slow') return `Too slow! The ${who} fell into the crack at speed ${+b.body.slow.toFixed(1)}`; if (sim.why === 'splash') return b.goal === 'nap' && b.tub ? 'That was a bath, not a nap' : b.goal === 'tub' ? `Splash! The ${who} wanted the hot tub` : `Splash! The ${who} wanted to lie on the rug`; if (sim.why === 'still') return 'Everybody stopped too early'; const left = sim.balls.filter(b => b.goal === 'swim' && b.state === 'on').length; return left ? `Still ${left} on the ice` : sim.balls.some(b => b.goal === 'nap') && !sim.balls.some(b => b.goal === 'tub' && b.state !== 'tub') ? 'Not lying still on the rug' : 'So close! Try another angle'; };
function finish() {
  over = 0; if (sim.status === 'won') {
    mode = 'won'; const own = !auto; if (own) { save.done[save.at] = 1; if (sim.fish) save.fish[save.at] = 1; keep(); } note(own ? sim.fish ? 'Solved, and you got the fish!' : 'Solved!' : 'Like that. Now you', true); $('msg').textContent = L.win; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .25 + i * .09, .4, 'triangle', .13));
  } else { mode = 'lost'; tries++; note(lost()); tone(330, .1, .25, 'triangle', .12, 247); tone(247, .35, .4, 'triangle', .12, 165); }
}
const rate = () => aim && mode === 'run' ? .25 : (L.pace || 1.45) * (sim.since > 3.5 && !loose().length && !L.open ? 2 : 1);
function advance(dt) {
  clock += dt; if (noteT > 0 && (noteT -= dt) <= 0) note(''); for (const [b, q] of sq) { q.t -= dt; q.ouch -= dt; if (q.t <= 0 && q.ouch <= 0) sq.delete(b); }
  for (const b of bits) { b.t -= dt; b.x += (b.vx || 0) * dt; b.y += (b.vy || 0) * dt; if (!b.heart && !b.text) { b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; } } bits = bits.filter(b => b.t > 0);
  if (freeze > 0) { freeze -= dt; return; }
  if (auto && mode === 'ready' && (autoT -= dt) <= 0) { if (auto[0][3]) { autoS = auto[0][3]; mode = 'run'; } else autoGo(); }
  if (mode === 'ready') return; rest += dt * rate(); const after = mode !== 'run';
  while (rest >= STEP) { rest -= STEP; if (auto?.length && mode === 'run') { autoS -= STEP; if (autoS <= 1e-9) autoGo(); } sim.step(STEP, after || sim.status !== 'go'); }
  if (mode === 'run' && !auto && !L.open && (traceT -= dt) <= 0) { traceT = .03; for (const b of sim.balls) if (b.state === 'on' && (hyp(b.body.vx, b.body.vy) > .1)) (trace[b.i] ||= []).push([b.x, b.y]); }
  events(); if (mode === 'run' && sim.status !== 'go' && !L.open) { finish(); if (mode === 'lost' && !auto) ghost = { ...ghost, trace }; }
  if (mode !== 'run') { over += dt; if (mode === 'won' && over > .8 && $('next').hidden) { if (auto) { auto = null; note('Your turn', false, 2); fresh(); $('msg').textContent = L.hint; } else { $('next').hidden = false; $('next').textContent = save.at === LEVELS.length - 2 ? 'Play on the open ice' : 'Next level'; } } if (mode === 'lost' && over > 1.7 && !aim) { auto = null; fresh(); noteT = 1.6; if (tries === 3 && !hinted) note('Stuck? Tap Hint', false, 3); } }
}
let autoS = 0;
function autoGo() { do { const [i, v, a] = auto.shift(); let_go(i, v, a); autoS = auto[0]?.[3] || 0; } while (auto.length && autoS === 0); }

/* ---------- Drawing ---------- */
function preview(b, v, deg) {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), throwing = b.left > 0, r = throwing ? KIND.b.r : b.r; let x = b.x, y = b.y, dx = c, dy = s; const pts = [[x, y]]; let hit = null, turns = 0;
  for (let d = 0; d < 15 && !hit; d += .04) { x += dx * .04; y += dy * .04; if (x < -1 || x > 11 || y < -1 || y > 13) break; if (d < b.r) continue;
    for (const o of sim.balls) if (o !== b && o.state === 'on' && o.body !== b.body && hyp(o.x - x, o.y - y) < o.r + r) { hit = o; break; }
    for (const w of L.walls || []) { const l2 = (w[2] - w[0]) ** 2 + (w[3] - w[1]) ** 2, t = clamp(((x - w[0]) * (w[2] - w[0]) + (y - w[1]) * (w[3] - w[1])) / l2, 0, 1), ex = w[0] + t * (w[2] - w[0]) - x, ey = w[1] + t * (w[3] - w[1]) - y, e = hyp(ex, ey), n = (dx * ex + dy * ey) / e; if (e < r + .2 && n > 0) { if (turns++) { d = 99; break; } dx -= 2 * n * ex / e; dy -= 2 * n * ey / e; pts.push([x, y]); } } }
  pts.push([x, y]); g.setLineDash([.02, .3]); g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineWidth = .11; g.strokeStyle = INK; g.stroke(); g.setLineDash([]);
  if (hit) { dot(g, x, y, r, r); g.lineWidth = .06; g.setLineDash([.16, .14]); g.stroke(); g.setLineDash([]); if (!hit.hug && !b.hug && b.dir === undefined && !b.dirs) { const nx = hit.x - x, ny = hit.y - y, n = hyp(nx, ny); arrow(g, hit.x + nx / n * hit.r, hit.y + ny / n * hit.r, nx / n * 1.3, ny / n * 1.3, .09, INK); } }
  return { c, s };
}
function pill(x, y, t) { g.font = '600 .46px Gabarito, sans-serif'; const w = g.measureText(t).width + .44; x = clamp(x, w / 2 + .1 - X0 / S, 9.9 - w / 2 + X0 / S); g.fillStyle = INK; g.beginPath(); g.roundRect(x - w / 2, y - .36, w, .72, .3); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + .02); g.textBaseline = 'alphabetic'; }
const width = m => .11 * Math.sqrt(m) + .05 * m ** .7;
function mood(b) { const v = hyp(b.body.vx, b.body.vy), q = sq.get(b); if (q?.ouch > 0) return 'ouch'; if (b.goal === 'nap' && v < .3 && (mode === 'won' || b.asleep)) return 'sleep'; if (mode === 'won') return 'happy'; return v > 1.5 && mode !== 'ready' ? 'whee' : ''; }
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(S * D, 0, 0, S * D, X0 * D, Y0 * D); g.lineCap = g.lineJoin = 'round';
  if (L.fish && !sim.fish) { g.save(); g.translate(L.fish[0], L.fish[1]); g.rotate(-.3 + (calm ? 0 : Math.sin(clock * 3) * .12)); g.scale(.42, .42); g.save(); g.translate(.15, .25); fish(g, '#b9a8ee', '#b9a8ee'); g.restore(); fish(g, '#ff8a1f', '#b84a00'); g.restore(); }
  if (ghost?.trace && mode === 'ready' && !auto) { g.fillStyle = '#8f79d8'; for (const i in ghost.trace) ghost.trace[i].forEach(([x, y], k) => { if (k % 4 === 0) dot(g, x, y, .05, .05, '#8f79d8'); }); }
  const A = {}; if (aim?.now) A[aim.b.i] = aim.now; if (kb) A[kb.i] = kb; for (const i in sets) A[i] ||= sets[i]; if (auto?.length && mode === 'ready' && !L.live) for (const s of L.together ? auto : [auto[0]]) A[s[0]] = { v: Math.max(1, Math.round(s[1] * clamp(1.4 - autoT, 0, 1))), deg: s[2] };
  /* those in the sea */
  const at = new Map(); for (const b of sim.balls) if (b.state === 'splash') { const d = Math.max(0, sim.t - b.at), k = (1 - Math.exp(-d * 1.6)) / 1.6, crack = b.body.slow !== undefined; const x = b.x + (crack ? 0 : b.vx * k), y = b.y + (crack ? 0 : b.vy * k) + Math.sin(clock * 2.4 + b.i) * .05; if (x < -2 - X0 / S || x > 12 + X0 / S || y < -3 || y > 15) continue; g.save(); g.translate(x, y); dot(g, 0, .1, b.r * 1.22, b.r * 1.16, '#ffc79a'); dot(g, 0, .08, b.r * 1.06, b.r * 1.04, '#d6466f'); if (b.k === 'b') barrel(g, b.r * .95); else animal(g, b, { t: clock, mood: b.goal === 'swim' ? 'happy' : crack ? 'ouch' : '' }); g.restore(); }
  /* those in a tub */
  for (const b of sim.balls) if (b.state === 'tub') { const l = at.get(b.tub) || []; l.push(b); at.set(b.tub, l); } for (const [[x, y, r = 1], l] of at) l.forEach((b, i) => { const n = l.length, a = -T / 4 + i / n * T, q = n > 1 ? r * .38 : 0, k = Math.min(1.5, r * (n > 1 ? .62 : .95) / b.r); g.save(); g.translate(x + Math.cos(a) * q * (n === 2 ? 0 : 1) + (n === 2 ? (i ? 1 : -1) * r * .34 : 0), y + Math.sin(a) * q * (n === 2 ? 0 : 1) + Math.sin(clock * 2 + i) * .03); g.scale(k, k); if (b.k === 'b') barrel(g, .6); else animal(g, b, { tub: 1 }); g.restore(); });
  for (const [x, y, r = 1] of L.tubs || []) for (let i = 0; i < 4; i++) { const p = calm ? i / 4 : (clock * .35 + i / 4) % 1; dot(g, x + Math.sin(i * 2.3 + p * 4) * r * .4, y - p * 1.1 + .2, .16 + p * .22, .16 + p * .22, `rgba(255,255,255,${((at.size ? .3 : .75) * Math.sin(p * Math.PI)).toFixed(2)})`); }

  const on = sim.balls.filter(b => b.state === 'on').sort((a, b) => a.y - b.y);
  for (const b of on) shadow(g, b, b.body.air ? .35 : 0);
  /* drift arrows before the start, momentum arrows while moving */
  if (mode !== 'ready') for (const o of sim.bodies) { const v = hyp(o.vx, o.vy); if (v > .15) { const r = o.parts.length > 1 ? 0 : o.parts[0].r, b = o.parts[0], c = b.k === 'b' ? RING.b : RING[o.parts.reduce((a, q) => q.m > a.m ? q : a).k]; arrow(g, o.x + o.vx / v * r * .9, o.y + o.vy / v * r * .9, o.vx / v * (v * .27 + .3), o.vy / v * (v * .27 + .3), width(o.m), c, .09); } }
  for (const b of on) {
    const a = A[b.i], sl = b.sling && !b.flung && !L.open, q = sq.get(b), deg = a?.deg ?? b.dir ?? -90, back = a && !b.left ? a.v * .07 : 0; let s; if (sl) { s = sling(g, b, back, deg); s.posts(); }
    const x = b.x - Math.cos(deg * RAD) * back, y = b.y - Math.sin(deg * RAD) * back; g.save(); g.translate(x, y); if (b.body.air) g.scale(1.14, 1.14); if (b.k === 'b') barrel(g, b.r, sim.t * 2); else { if (b.body.parts.length > 1) g.rotate(b.body.a + (b.tilt || 0)); animal(g, b, { mood: mood(b), t: clock, squash: q ? q.v * Math.sin(Math.max(0, q.t) / .28 * T) : 0, sq: q?.a }); for (let k = 0; k < b.left; k++) { g.save(); g.translate((k - (b.left - 1) / 2) * .5, .52); barrel(g, b.left > 1 ? .33 : .42); g.restore(); } } g.restore(); if (sl) s.rubber();
  }
  if (mode === 'ready') for (const o of sim.bodies) { const v = hyp(o.vx, o.vy), b = o.parts[0]; if (v > .1) { const ux = o.vx / v, uy = o.vy / v; arrow(g, o.x + ux * b.r, o.y + uy * b.r, ux * (v * .27 + .35), uy * (v * .27 + .35), width(o.m), RING[b.k], .09); pill(o.x + (uy ? b.r + .95 : 0), o.y - (uy ? 0 : b.r + .45), `Speed ${v}`); } }
  for (const i in A) { const b = sim.balls[i]; if (!b || b.state !== 'on') continue; const a = A[i], { c, s } = preview(b, a.v, a.deg), off = b.r + .1; if (b.left) { const m = KIND.b.m, rec = m * a.v / (b.body.m - m); arrow(g, b.x + c * off, b.y + s * off, c * (a.v * .27 + .3), s * (a.v * .27 + .3), width(3), RING.b, .09); arrow(g, b.x - c * off, b.y - s * off, -c * (rec * .27 + .3), -s * (rec * .27 + .3), width(b.body.m - m), RING.w, .09); } else arrow(g, b.x + c * (b.r - .1), b.y + s * (b.r - .1), c * (a.v * .27 + .3), s * (a.v * .27 + .3), width(b.m), RING[b.k], .09); const side = b.x > 5 ? -1 : 1; pill(b.x + side * (b.r + 1.15), b.y + (Math.abs(s) < .5 ? .9 : 0), `${b.left ? 'Throw' : 'Speed'} ${a.v}`); }
  if (mode === 'ready' && !Object.keys(A).length && !auto && save.at < 2 && !calm) { const b = loose()[0]; if (b) { const p = (clock * .6) % 1, k = Math.min(1, p * 1.6), y = b.y + .25 + k * 1.3; g.globalAlpha = p > .8 ? (1 - p) * 5 : 1; dot(g, b.x + .1, y + .1, .3, .3, '#2a1a5255'); dot(g, b.x, y, .3, .3, '#fff'); g.lineWidth = .08; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 1; } }
  for (const b of bits) { const p = b.t / b.l; if (b.ring) { dot(g, b.x, b.y, b.r * (1.6 - p), b.r * (1.6 - p)); g.lineWidth = .14 * p; g.strokeStyle = b.sea ? '#fff' : '#ffd21f'; g.stroke(); } else if (b.heart) { g.save(); g.translate(b.x, b.y); g.scale(b.r, b.r); g.globalAlpha = Math.min(1, p * 2); g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-1.9, -.4, -.9, -1.6, 0, -.6); g.bezierCurveTo(.9, -1.6, 1.9, -.4, 0, 1); g.fillStyle = '#ff2f7d'; g.fill(); g.restore(); } else if (b.text) { g.font = '400 .6px "Bagel Fat One", sans-serif'; g.textAlign = 'center'; g.fillStyle = b.c; g.fillText(b.text, b.x, b.y); } else dot(g, b.x, b.y, b.r * p, b.r * p, b.c); }
  sum();
}
/* The arrows laid end to end. Who comes first never changes, so you can see a bump pass momentum on. */
function sum() {
  const w = sc.clientWidth, h = sc.clientHeight; sg.setTransform(D, 0, 0, D, 0, 0); sg.clearRect(0, 0, w, h); let list = mode === 'ready' ? [] : sim.ledger(); const tot = list.reduce((a, q) => [a[0] + q.p[0], a[1] + q.p[1]], [0, 0]), n = hyp(...tot);
  let t = mode === 'ready' ? 'Momentum' : `Momentum ${n < .05 ? 0 : +n.toFixed(1)}`; if ($('sumT').textContent !== t) $('sumT').textContent = t; if (!list.length) { sg.fillStyle = '#a99bd9'; sg.beginPath(); sg.arc(w / 2, h / 2 + 4, 4, 0, T); sg.fill(); return; }
  const flat = list.every(q => Math.abs(q.p[0]) < .02 + Math.abs(q.p[1]) * .02), gap = flat ? 11 : 0; let x = 0, y = 0, box = [0, 0, 0, 0]; const pts = list.map(q => { const a = [x, y]; x += q.p[0]; y += q.p[1]; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; return a; });
  const pad = 12, room = w - 2 * pad - (flat ? gap * Math.min(list.length, 6) : 0), fit = Math.min(room / Math.max(.1, box[2] - box[0]), (h - 2 * pad - 4) / Math.max(.1, box[3] - box[1]), h / 9); sumS = sumS ? Math.min(sumS, fit) : fit; const k = sumS, ox = w / 2 - (box[0] + box[2]) / 2 * k - (flat ? gap * Math.min(list.length, 6) / 2 : 0), oy = h / 2 + 4 - (box[1] + box[3]) / 2 * k;
  arrow(sg, ox, oy, tot[0] * k, tot[1] * k, flat ? 11 : 15, '#b9a8ee'); list.forEach((q, i) => { const o = flat ? gap * Math.min(i + 1, 6) : 0; sg.globalAlpha = q.gone ? .5 : 1; arrow(sg, ox + pts[i][0] * k + o, oy + pts[i][1] * k, q.p[0] * k, q.p[1] * k, q.k === 'w' ? 7 : q.k === 'p' ? 3.5 : 5, RING[q.k]); }); sg.globalAlpha = 1;
}
let last = 0; function frame(now) { requestAnimationFrame(frame); if (window.__hold) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden || document.querySelector('dialog[open]')) return; advance(dt); draw(); }
if (location.hostname === 'localhost') window.__game = { start, advance, draw, LEVELS, let_go, get sim() { return sim; }, get mode() { return mode; }, show() { hinted = 1; $('hint').click(); }, view: () => ({ S, X0, Y0 }) };
sound(); start(save.at); new ResizeObserver(size).observe($('stage')); document.fonts?.load('20px "Bagel Fat One"').then(paint).catch(() => {}); requestAnimationFrame(frame);
