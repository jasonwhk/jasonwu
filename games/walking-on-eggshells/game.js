import { W, H, TPS, TALL, fresh, tick, give, can, follow } from './engine.js';
import { LEVELS } from './levels.js';
import * as Art from './art.js';
import { SFX, setSound, wake } from './sound.js';

const $ = (id) => document.getElementById(id), canvas = $('view'), ctx = canvas.getContext('2d');
const JOBS = ['stop', 'stairs', 'dig', 'tunnel', 'parasol', 'climb'];
const NAMES = { stop: 'Stop', stairs: 'Stairs', dig: 'Dig', tunnel: 'Tunnel', parasol: 'Parasol', climb: 'Climb' };
const KEY = 'walking-on-eggshells';
let save = { best: {}, sound: true, level: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

let n = 0, g, look, job, mode = 'card', paused = false, fast = false, acc = 0, time = 0, last = 0;
let cuts = [], messes = [], chicks = [], squeeze = 0, aim = null, pick = null, hover = null, hints = 0, plan = [];
let cw = 0, ch = 0, dpr = 1, S = 1, ox = 0, oy = 0, K = 4;
const back = document.createElement('canvas'), cakeC = document.createElement('canvas'), chinaC = document.createElement('canvas');

const open = (i) => i < 3 || save.best[i] || save.best[i - 1] || save.best[i - 2] || save.best[i - 3];

function load(i, start) {
  n = i; save.level = i; keep();
  const L = LEVELS[i];
  g = fresh(L); look = Art.LOOKS[L.flavour];
  messes = []; chicks = []; cuts = []; aim = pick = hover = null; hints = 0; acc = 0; paused = false; squeeze = 0; plan = rehearse(L);
  job = JOBS.find((j) => L.jobs[j]);
  $('levelsB').textContent = `${i + 1}. ${L.t}`;
  document.documentElement.style.setProperty('--wall', look.wall);
  toast(''); buttons(); paint(); hud();
  if (start) begin(); else card(L.t, `${L.tip}\n\nGet ${L.need} of ${L.eggs} eggs to the nest.`, 'Start', begin, false);
}

// Plays the level's solution once, unseen, to find out where its jobs are handed over.
function rehearse(L) {
  const q = fresh(L), s = { i: 0, t: 0 }, out = [];
  while (s.i < L.sol.length && !q.over && q.t < 6000) {
    const i = s.i; follow(q, s);
    if (s.i > i) { const e = q.eggs[L.sol[i][1]]; out.push({ job: L.sol[i][0], x: e.x, y: e.y, d: L.sol[i][0] === 'free' ? -e.d : e.d }); }
    tick(q); q.events = [];
  }
  // The same job at the same place for one egg after another is a single hint.
  return out.filter((m, i) => { const first = out.findIndex((q) => q.job === m.job && q.x === m.x && q.y === m.y); if (first !== i) out[first].many = true; return first === i; });
}

function begin() { mode = 'play'; $('card').classList.add('away'); toast(''); wake(); }

function card(title, msg, go, act, again) {
  mode = 'card'; $('name').textContent = title; $('msg').textContent = msg; $('go').textContent = go; $('go').onclick = act;
  $('again').hidden = !again; $('card').classList.remove('away'); $('finish').hidden = true;
}

function finish() {
  if (mode !== 'play') return;
  const L = LEVELS[n], won = g.home >= L.need, all = g.home === L.eggs;
  aim = pick = null; toast(''); g.over = true;
  if (won) {
    save.best[n] = Math.max(save.best[n] || 0, g.home); keep(); SFX.win();
    const end = n === LEVELS.length - 1;
    const line = all ? `All ${L.eggs} eggs got home. Not a crack.` : `${g.home} of ${L.eggs} eggs got home, and you needed ${L.need}.`;
    if (end) card(all ? 'Perfect icing' : 'The cake is served', `${line} That was the last level. Mother hen has sworn to lay in the nest from now on.`, 'All levels', levels, true);
    else card(all ? 'Good eggs' : 'Home and hatched', line, 'Next level', () => load(n + 1), true);
  } else {
    SFX.lose();
    card(g.home ? 'Not quite enough' : 'Omelette', `${g.home} of ${L.eggs} eggs got home. You need ${L.need}.`, 'Try again', () => load(n, true), false);
  }
}

let toastT;
function toast(s, secs = 2.6) { $('toast').textContent = s; $('toast').classList.toggle('off', !s); clearTimeout(toastT); if (s) toastT = setTimeout(() => $('toast').classList.add('off'), secs * 1000); }

function buttons() {
  $('jobs').replaceChildren(...JOBS.filter((j) => j in LEVELS[n].jobs).map((j) => {
    const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 162; c.height = 150;
    icon(c.getContext('2d'), j, j === 'stairs' ? 74 : 81, 143, { parasol: 7.8, stairs: 8 }[j] || 10.4);
    b.dataset.job = j; b.append(c, Object.assign(document.createElement('b')), NAMES[j]);
    b.onclick = () => { job = j; hud(); };
    return b;
  }));
}
function icon(c, j, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); if (j === 'parasol') { c.scale(.88, .88); }
  const st = { stop: 'stop', stairs: 'build', dig: 'dig', tunnel: 'tunnel', parasol: 'fall', climb: 'climb', free: 'walk' }[j];
  if (j === 'stairs') for (let i = 0; i < 3; i++) Art.biscuit(c, { d: 1, px: -4 + i * 3, py: 2.4 - i * 2 });
  Art.egg(c, 0, j === 'stairs' ? -3.4 : 0, { d: 1, state: st, t: .13, phase: 1, parasol: j === 'parasol', climber: j === 'climb', id: 0 });
  c.restore();
}

function hud() {
  $('count').innerHTML = `Home <b>${g.home}</b>, need ${LEVELS[n].need}`;
  for (const b of $('jobs').children) {
    const j = b.dataset.job, k = g.jobs[j]; b.querySelector('b').textContent = k; b.classList.toggle('none', !k);
    b.setAttribute('aria-pressed', j === job); b.setAttribute('aria-label', `${NAMES[j]}, ${k} left`);
  }
  $('pause').textContent = paused ? 'Go on' : 'Pause'; $('pause').setAttribute('aria-pressed', paused); $('fast').setAttribute('aria-pressed', fast);
  const left = LEVELS[n].eggs - g.home - g.lost;
  $('finish').hidden = !(mode === 'play' && g.home >= LEVELS[n].need && left > 0);
}

// Layout: the whole level always fits, so nobody has to scroll with one hand and pick eggs with the other.
function size() {
  const r = $('stage').getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1);
  if (!r.width || !r.height) return;
  cw = r.width; ch = r.height; canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  S = Math.min(cw / (W + 6), ch / (H - 6)); ox = (cw - W * S) / 2; oy = ch - H * S;
  K = Math.max(3, Math.min(6, Math.ceil(S * dpr * 1.3)));
  if (g) paint();
}
function layer(c, w, h) { c.width = w; c.height = h; return c.getContext('2d'); }
let cakeX;
function paint() {
  if (!cw) return;
  const b = layer(back, canvas.width, canvas.height); b.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr);
  Art.wallpaper(b, look, -ox / S, -oy / S, W + ox / S, H); Art.cupboard(b, H);
  cakeX = layer(cakeC, W * K, H * K); cakeX.scale(K, K); Art.cake(cakeX, g.level, look);
  const p = layer(chinaC, W * K, H * K); p.scale(K, K); Art.china(p, g.level);
  for (const e of cuts) stamp(e);
}
// Cuts and biscuits are remembered, so turning the phone can paint the cake again.
function stamp(e) { if (e.type === 'cut') Art.cut(cakeX, e, look); else Art.biscuit(cakeX, e); }

function events() {
  for (const e of g.events) {
    if (e.type === 'cut' || e.type === 'brick') { cuts.push(e); stamp(e); if (e.type === 'cut') { if (e.e.w % 6 === 0) SFX.cut(); } else SFX.brick(e.n); }
    else if (e.type === 'lay') { squeeze = 1; SFX.lay(); }
    else if (['splat', 'plop', 'toast', 'out'].includes(e.type)) { messes.push({ type: e.type, x: e.x, y: e.y, age: 0 }); SFX[e.type](); hud(); }
    else if (e.type === 'home') { chicks.push({ x: e.x, y: e.y, age: 0 }); SFX.home(g.home); hud(); }
    else if (e.type === 'job') SFX.job();
    else if (e.type !== 'over') SFX[e.type]?.(e.n);
  }
  g.events.length = 0;
}

const where = (e, f) => e.px === undefined ? [e.x, e.y] : [e.px + (e.x - e.px) * f, e.py + (e.y - e.py) * f];
function choose(wx, wy, reach) {
  let best = null, d = reach;
  for (const e of g.eggs) { if (!can(g, e, job)) continue; const [x, y] = where(e, acc), q = Math.hypot(x - wx, y - TALL / 2 - wy); if (q < d) { d = q; best = e; } }
  return best;
}
const reach = () => Math.max(15, 46 / S);

function world(c, f, ring) {
  const L = g.level;
  c.save(); c.beginPath(); c.rect(0, -400, W, 700); c.clip(); // light stays inside the cupboard
  Art.nestBack(c, L.nest, time);
  for (const q of L.tea || []) Art.tea(c, q, time);
  c.restore();
  c.drawImage(cakeC, 0, 0, W, H); c.drawImage(chinaC, 0, 0, W, H);
  for (const q of g.candles) if (q.lit) Art.candle(c, q, time);
  Art.hen(c, L.hen, squeeze, L.dir || 1, time);
  for (const m of messes) Art.mess(c, m);
  for (const e of g.eggs) if (e.state !== 'gone') {
    const [x, y] = where(e, f);
    Art.egg(c, x, y, { ...e, t: time + e.id * .3, phase: x });
  }
  for (const q of chicks) if (q.age < .7) { const p = q.age / .7; Art.chick(c, q.x + (L.nest[0] - q.x) * p, q.y - 4 * p - Math.sin(p * Math.PI) * 12, .9, true, Math.sin(q.age * 40)); }
  Art.nestFront(c, L.nest, chicks.filter((q) => q.age >= .7).length, time);
  for (let i = 0; i < Math.min(hints, plan.length); i++) marker(c, plan[i], i);
  if (ring) {
    const [x, y] = where(ring, f), a = y - TALL / 2;
    c.lineWidth = 2.6; c.strokeStyle = Art.INK; c.beginPath(); c.arc(x, a, 9.5, 0, 7); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke();
    c.fillStyle = '#fff'; c.strokeStyle = Art.INK; c.lineWidth = .7; c.beginPath(); c.moveTo(x + ring.d * 16.5, a); c.lineTo(x + ring.d * 11.5, a - 3.4); c.lineTo(x + ring.d * 11.5, a + 3.4); c.closePath(); c.fill(); c.stroke();
  }
}
function marker(c, m, i) {
  const same = plan.slice(0, i).filter((q) => Math.abs(q.x - m.x) < 15 && Math.abs(q.y - m.y) < 20).length;
  const x = Math.max(10, Math.min(W - 10, m.x)), y = Math.max(14, m.y - 25 - same * 20) + Math.sin(time * 4 + i) * .8;
  c.fillStyle = '#fffdf8'; c.strokeStyle = Art.INK; c.lineWidth = .8; c.beginPath(); c.roundRect(x - 9, y - 9, 18, 18, 5); c.fill(); c.stroke();
  c.fillStyle = '#d3173f'; c.beginPath(); c.moveTo(x - 3, y + 9.4); c.lineTo(x + 3, y + 9.4); c.lineTo(x, y + 13); c.fill();
  c.save(); c.translate(x - 1, y + 6.2); c.scale(m.d * .72, .72); c.translate(0, 0); Art.egg(c, 0, 0, { d: 1, state: { stop: 'stop', stairs: 'build', dig: 'dig', tunnel: 'tunnel', parasol: 'fall', climb: 'climb', free: 'walk' }[m.job], t: .13, phase: 1, parasol: m.job === 'parasol', climber: m.job === 'climb', id: 0 }); c.restore();
  c.fillStyle = '#d3173f'; c.beginPath(); c.arc(x + 8, y - 8, 4.4, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '800 6.4px Gabarito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, x + 8, y - 7.7);
}

function draw() {
  const f = Math.min(1, acc);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(back, 0, 0);
  ctx.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr);
  const ring = aim ? aim.e : pick || hover;
  world(ctx, f, ring && ring.state !== 'gone' ? ring : null);
  if (aim && aim.loupe) loupe(f, ring);
}
// A magnifying glass above the thumb.
function loupe(f, ring) {
  const r = Math.min(74, ch * .2), z = S * 2.3;
  let x = Math.max(r + 6, Math.min(cw - r - 6, aim.x)), y = aim.y - r - 52;
  if (y < r + 6) { y = Math.max(r + 6, y); if (aim.y - y < r + 40) x = aim.x > cw / 2 ? Math.max(r + 6, aim.x - r - 56) : Math.min(cw - r - 6, aim.x + r + 56); }
  const wx = (aim.x - ox) / S, wy = (aim.y - oy) / S;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fillStyle = Art.INK; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 2, 0, 7); ctx.clip(); ctx.fillStyle = look.wall; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.translate(x, y); ctx.scale(z, z); ctx.translate(-wx, -wy); world(ctx, f, ring); ctx.restore();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; advance(dt); if (cw) draw();
}
function advance(dt) {
  time += dt;
  if (mode === 'play' && !paused && !aim && !pick) {
    acc += dt * TPS * (fast ? 3 : 1);
    while (acc >= 1 && !g.over) { acc--; for (const e of g.eggs) { e.px = e.x; e.py = e.y; } tick(g); events(); }
    const s = fast ? 3 : 1; squeeze = Math.max(0, squeeze - dt * 4 * s);
    for (const m of messes) m.age += dt; for (const q of chicks) q.age += dt * s; messes = messes.filter((m) => m.age < 7);
    if (hover && !can(g, hover, job)) hover = null;
    const L = g.level;
    if ((g.over || L.eggs - g.lost < L.need) && !(g.wait >= 0)) g.wait = 1.1;
    if (g.wait >= 0 && (g.wait -= dt) < 0) finish();
  }
}

// Touching the cake: the world holds still while a finger is down.
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function track(x, y) { aim.x = x; aim.y = y; aim.e = choose((x - ox) / S, (y - oy) / S, reach()); }
canvas.addEventListener('pointerdown', (e) => {
  wake(); if (mode !== 'play' || g.over || aim || e.button) return;
  e.preventDefault(); pick = null; const [x, y] = spot(e);
  aim = { id: e.pointerId, x0: x, y0: y, touch: e.pointerType !== 'mouse' }; track(x, y);
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  const me = aim; if (aim.touch) setTimeout(() => { me.loupe = true; }, 130);
});
canvas.addEventListener('pointermove', (e) => {
  const [x, y] = spot(e);
  if (aim && e.pointerId === aim.id) { track(x, y); if (aim.touch && Math.hypot(x - aim.x0, y - aim.y0) > 6) aim.loupe = true; }
  else if (!aim && e.pointerType === 'mouse' && mode === 'play') hover = choose((x - ox) / S, (y - oy) / S, reach());
});
canvas.addEventListener('pointerup', (e) => { if (!aim || e.pointerId !== aim.id) return; const a = aim; track(...spot(e)); aim = null; hover = null; hand(a.e, a); });
canvas.addEventListener('pointercancel', () => { aim = null; });
canvas.addEventListener('pointerleave', () => { hover = null; });
for (const t of ['touchstart', 'touchmove', 'touchend']) $('stage').addEventListener(t, (e) => { if (e.target === canvas) e.preventDefault(); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function hand(e, a) {
  if (e && give(g, e, job)) { events(); hud(); return; }
  if (!a) return;
  // Say why nothing happened, if there was an egg under the thumb.
  const near = g.eggs.some((q) => q.state !== 'gone' && Math.hypot(q.x - (a.x - ox) / S, q.y - 5 - (a.y - oy) / S) < reach());
  if (!near) return;
  SFX.no();
  toast(!g.jobs[job] ? `No more ${NAMES[job].toLowerCase()} jobs on this level.` : job === 'dig' ? 'A spoon needs cake under the whole egg.' : job === 'parasol' || job === 'climb' || job === 'tunnel' ? 'That egg already has one.' : 'That egg has no floor under it yet.');
}

$('pause').onclick = () => { if (mode === 'play') { paused = !paused; hud(); } };
$('fast').onclick = () => { fast = !fast; hud(); };
$('restart').onclick = () => load(n, true);
$('again').onclick = () => load(n, true);
$('finish').onclick = finish;
$('hint').onclick = () => {
  if (mode !== 'play') return;
  if (hints >= plan.length) { hints = 0; toast('Hints put away.'); return; }
  hints++;
  const m = plan[hints - 1];
  toast(m.job === 'free' ? `${hints} of ${plan.length}: when the way is clear, let this egg go.` : `${hints} of ${plan.length}: ${NAMES[m.job]}, for ${m.many ? 'every' : 'an'} egg going ${m.d > 0 ? 'right' : 'left'} here.`, 5);
};
$('sound').onclick = () => { save.sound = !save.sound; keep(); snd(); };
function snd() { setSound(save.sound); $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }

let held = false;
function show(d) { held = paused; paused = true; d.showModal(); d.scrollTop = 0; }
for (const d of [$('levels'), $('help')]) { d.addEventListener('close', () => { paused = held; hud(); }); d.querySelector('.close').onclick = () => d.close(); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); }
function levels() {
  $('list').replaceChildren(...LEVELS.map((L, i) => {
    const b = document.createElement('button'), s = document.createElement('small'), best = save.best[i];
    s.textContent = best ? (best === L.eggs ? 'all home' : `${best} of ${L.eggs} home`) : open(i) ? '' : 'locked';
    b.append(`${i + 1}. ${L.t}`, s); b.disabled = !open(i); if (i === n) b.setAttribute('aria-current', 'true');
    b.onclick = () => { held = false; $('levels').close(); load(i); };
    return b;
  }));
  show($('levels'));
}
$('levelsB').onclick = levels;
$('helpB').onclick = () => show($('help'));

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const js = [...$('jobs').children];
  if (/^[1-6]$/.test(e.key) && js[e.key - 1]) js[e.key - 1].click();
  else if (e.key === 'p' || e.key === 'P') $('pause').click();
  else if (e.key === 'f' || e.key === 'F') $('fast').click();
  else if (mode === 'play' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); canvas.focus({ focusVisible: false }); const all = g.eggs.filter((q) => can(g, q, job)).sort((a, b) => a.x - b.x || a.id - b.id); if (!all.length) return;
    const i = all.indexOf(pick), d = e.key === 'ArrowRight' ? 1 : -1; pick = i < 0 ? all[d > 0 ? 0 : all.length - 1] : all[(i + d + all.length) % all.length];
  } else if (pick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); wake(); const q = pick; pick = null; hand(q); }
  else if (e.key === 'Escape') pick = null;
  else return;
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !paused) { paused = true; hud(); } } else last = performance.now(); });

new ResizeObserver(size).observe($('stage'));
snd(); size();
const ask = +new URLSearchParams(location.search).get('level');
load(ask >= 1 && ask <= LEVELS.length ? ask - 1 : LEVELS[save.level] && open(save.level) ? save.level : 0);
requestAnimationFrame(frame);
window.eggs = { get g() { return g; }, get view() { return { S, ox, oy, mode }; }, advance, load, set hints(v) { hints = v; } }; // for testing from the console
