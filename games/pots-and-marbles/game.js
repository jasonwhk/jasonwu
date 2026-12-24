'use strict';
{
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2, K = Kitchen;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
Sound.load({ spoon: [48, 55, 62, 69, 76, 83, 90], pot: [52, 59, 66, 73, 80], glass: [72, 79, 86, 93] });
const HOME = { from: 118, many: 1, pace: 1, things: [
  { k: 'spoon', x: 118, y: 170, a: .3, note: 60 }, { k: 'pot', x: 214, y: 238, a: .06, note: 67 }, { k: 'glass', x: 316, y: 268, a: -.3, note: 72 }, { k: 'spoon', x: 206, y: 372, a: Math.PI - .16, note: 64 }, { k: 'pot', x: 96, y: 420, a: .24, note: 69 }, { k: 'glass', x: 206, y: 520, a: .1, note: 76 }] };
let saved = { done: [], kitchen: HOME };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('pots-and-marbles')) }; } catch {}
const save = () => { try { localStorage.setItem('pots-and-marbles', JSON.stringify(saved)); } catch {} };

/* ---------- Stage ---------- */
const view = $('view'), g = view.getContext('2d'), back = document.createElement('canvas');
let W = 1, H = 1, dpr = 1, k = 1, ox = 0, oy = 0;
function layout() {
  W = view.clientWidth || 1; H = view.clientHeight || 1; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [view, back]) { c.width = W * dpr; c.height = H * dpr; }
  const side = W >= 760 || H <= 560, open = state === 'edit' && free, top = side ? 14 : 74, foot = side ? 8 : (state === 'menu' ? 78 : open ? 232 : 72);
  k = Math.min(W / 400, (H - top - foot) / 646); ox = (W - 400 * k) / 2; oy = side ? top + 6 : top + Math.max(0, (H - top - foot - 646 * k) * .5);
  const c = back.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); Art.wall(c, W, H, ox, oy, k, H > 560);
}

/* ---------- The board ---------- */
let state = 'menu', free = false, level = 0, board = null, chosen = null, path = [], trace = [], runs = [], awake = new Set(), pings = [], inJar = 0, next = 0, clock = 0, happy = 0;
const loose = () => board.things.filter(t => t.own), start = () => ({ x: board.from, y: 34 });
const say = t => { $('what').textContent = t; };
function ring(p, hard = 300) {
  const level = clamp(.35 + hard / 900, .4, 1), pan = clamp((p.x - 200) / 300, -.6, .6);
  if (p.k === 'spoon') Sound.play('spoon', p.note, { level, pan }); else if (p.k === 'pot') Sound.play('pot', p.note, { level: level * .8, pan }); else if (p.k === 'glass') Sound.play('glass', p.note + 12, { level: level * .6, pan }); else Sound.play('spoon', 41, { level: .25, pan, len: .1 });
  if (p.k !== 'sponge') awake.add(p); p.glow = 1; if (!calm && p.k !== 'sponge') pings.push({ x: p.x, y: p.y, t: 0, c: p.k === 'glass' ? '#fff' : p.k === 'pot' ? '#ffc48c' : '#ffe08a' });
}
function look() { // the dotted line: how the marble would run, as far as a little after the last loose spoon
  if (!board) return; const r = K.run(board.things, start(), free ? null : board.jar, { path: 6, limit: free ? 5 : 8 });
  let until = 5; if (!free) { const last = r.hits.filter(h => h.p.own).at(-1); until = last ? last.t + .42 : (r.hits[0] ? r.hits[0].t + .5 : 9); } path = r.line.filter(q => q[2] < until);
}
function load(i) {
  Sound.wake(); free = false; level = i; const l = LEVELS[i];
  board = { from: l.from, jar: l.jar, end: l.end, things: [...l.fixed.map(t => ({ ...t })), ...l.spoons.map(t => ({ ...t, k: 'spoon', own: true }))] };
  chosen = loose()[0]; trace = []; edit(); say(i === 0 ? 'Drag the red spoon. Pull its ring to turn it.' : l.name);
}
function openKitchen() { Sound.wake(); free = true; const s = saved.kitchen; board = { from: s.from, jar: null, things: s.things.map(t => ({ ...t, own: true })) }; chosen = board.things[0]; trace = []; edit(); say('Your kitchen'); }
function store() { if (free) { saved.kitchen = { ...saved.kitchen, from: board.from, things: board.things.map(({ k, x, y, a, note }) => ({ k, x: Math.round(x), y: Math.round(y), a, note })) }; save(); } }
function edit() { state = 'edit'; runs = []; awake.clear(); inJar = 0; happy = 0; show(); look(); }
function show() {
  document.body.classList.toggle('open', free && state !== 'menu'); $('menu').hidden = state !== 'menu'; $('play').hidden = state === 'menu' || state === 'end'; $('end').hidden = state !== 'end';
  $('go').textContent = state === 'run' ? 'Stop' : free ? 'Let it play' : 'Drop the marble'; $('tools').style.visibility = state === 'run' ? 'hidden' : '';
  const s = saved.kitchen; $('many').textContent = s.many === 1 ? 'One marble' : `${s.many} marbles`; $('pace').textContent = ['Slow loop', 'Steady loop', 'Quick loop'][s.pace]; label(); layout();
}
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function label() { const p = free && chosen; for (const id of ['lower', 'higher']) $(id).disabled = !p || p.k === 'sponge'; $('bin').disabled = !p; $('pitch').textContent = p ? (p.k === 'sponge' ? 'Silent' : NAMES[p.note % 12] + (Math.floor(p.note / 12) - 1)) : ''; }
function go() {
  Sound.wake(); if (state === 'run') { edit(); return; } state = 'run'; runs = []; awake.clear(); inJar = 0; trace = []; clock = 0; next = 0; board.solids = K.solid(board.things); show(); if (!free) say('');
}
const loopLen = () => [4.8, 3.6, 2.7][saved.kitchen.pace];
function step(dt) {
  clock += dt;
  if (free) { if (clock >= next) { drop(); next += loopLen() / saved.kitchen.many; } } else if (next === 0) { drop(); next = 1; }
  for (const m of runs) {
    m.left = (m.left || 0) + dt;
    while (m.left >= K.DT && !m.gone) {
      m.left -= K.DT; K.tick(m, board.solids, (p, v) => ring(p, v)); if (!free && (m.n = (m.n || 0) + 1) % 6 === 0) trace.push([m.x, m.y]);
      if (board.jar !== null && K.inJar(m, board.jar)) { m.gone = true; inJar++; happy = 1; for (const [i, d] of [0, 7, 12].entries()) Sound.play('glass', board.end + 12 + d, { at: Sound.now + i * .07, level: .45 }); }
      else if (m.y > 619 && m.vy > 0) { if (m.vy > 120) { Sound.play('spoon', 43, { level: .2, len: .1 }); m.vy *= -.35; m.y = 618; } else { m.y = 619; m.vy = 0; m.vx += (m.vx < 0 ? -1 : 1) * 3; } if (free && m.t > 1 && (m.floor = (m.floor || 0) + 1) > 3) m.gone = true; m.down ??= m.t; }
      if (m.x < -60 - ox / k || m.x > 460 + ox / k || m.t > 14 || (m.down && m.t - m.down > .9)) m.gone = true;
    }
  }
  if (!free && runs.length && runs.every(m => m.gone)) settle(); runs = runs.filter(m => !m.gone || !free);
}
const drop = () => runs.push(K.marble(board.from, 34));
function settle() {
  const asleep = board.things.filter(t => !t.own && !awake.has(t)).length;
  if (inJar && !asleep) { if (!saved.done.includes(level)) { saved.done.push(level); save(); } state = 'won'; setTimeout(() => state === 'won' && win(), 750); return; }
  const text = inJar ? `In the jar, but ${asleep} still ${asleep === 1 ? 'sleeps' : 'sleep'}.` : asleep ? `${asleep} still asleep, and it missed the jar.` : 'Everyone is awake! Now find the jar.'; edit(); say(text);
}
function win() {
  state = 'end'; const all = LEVELS.every((_, i) => saved.done.includes(i)); $('verdict').textContent = ['Bon appétit!', 'Sounds delicious!', 'Order up!', 'Perfectly seasoned!'][level % 4]; $('detail').textContent = all ? 'That was the last sleeper. All twelve puzzles are solved.' : `${LEVELS[level].name} is solved. Everyone is awake.`;
  const box = $('endButtons'); box.textContent = ''; const add = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; box.append(b); };
  if (level < LEVELS.length - 1) add('Next puzzle', () => load(level + 1)); else add('Open kitchen', openKitchen); add('Menu', menu); show();
}
function menu() {
  state = 'menu'; free = false; runs = []; Sound.hush(); awake.clear(); trace = []; path = []; chosen = null; inJar = 2; happy = 1;
  board = { from: 200, jar: null, things: [] };
  $('levels').innerHTML = LEVELS.map((l, i) => `<button data-i="${i}"${saved.done.includes(i) ? ' class="done"' : ''}>${l.name}${saved.done.includes(i) ? '<small>Solved</small>' : ''}</button>`).join(''); show();
}
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) load(+b.dataset.i); };
$('open').onclick = openKitchen; $('leave').onclick = () => { store(); menu(); }; $('go').onclick = go;
$('add').onclick = e => { const kind = e.target.closest('button')?.dataset.k; if (!kind || board.things.length >= 16) { if (kind) say('The wall is full.'); return; } const n = board.things.length, p = { k: kind, own: true, x: 90 + (n * 67) % 230, y: 150 + (n * 113) % 340, a: 0, note: [60, 64, 67, 69, 72, 74, 76][n % 7] }; board.things.push(p); choose(p); ring(p); changed(); };
$('bin').onclick = () => { board.things = board.things.filter(t => t !== chosen); chosen = board.things.at(-1) || null; label(); changed(); };
const shift = d => { const scale = [0, 2, 4, 7, 9]; let n = chosen.note + d; while (!scale.includes(n % 12)) n += d; if (n >= 48 && n <= 84) { chosen.note = n; label(); ring(chosen); store(); } };
$('lower').onclick = () => shift(-1); $('higher').onclick = () => shift(1);
$('many').onclick = () => { saved.kitchen = { ...saved.kitchen, many: saved.kitchen.many % 4 + 1 }; save(); show(); }; $('pace').onclick = () => { saved.kitchen = { ...saved.kitchen, pace: (saved.kitchen.pace + 1) % 3 }; save(); show(); };
const choose = p => { chosen = p; label(); }, changed = () => { look(); store(); };

/* ---------- Moving things ---------- */
let grab = null;
const spot = e => ({ x: (e.clientX - ox) / k, y: (e.clientY - oy) / k });
const knob = p => { const d = p.k === 'glass' ? 48 : 72, a = p.a; return { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }; };
const near = (p, q) => Math.min(...K.shapes(p).map(([a, b, c, d, r]) => { const dx = c - a, dy = d - b, l = dx * dx + dy * dy, t = l ? clamp(((q.x - a) * dx + (q.y - b) * dy) / l, 0, 1) : 0; return Math.hypot(q.x - a - dx * t, q.y - b - dy * t) - r; }));
view.addEventListener('pointerdown', e => {
  if (state !== 'edit' || grab) return; const q = spot(e);
  if (chosen) { const n = knob(chosen); if (Math.hypot(q.x - n.x, q.y - n.y) < 26 / Math.min(1, k)) grab = { turn: Math.atan2(q.y - chosen.y, q.x - chosen.x) - chosen.a }; }
  if (!grab && free && Math.abs(q.x - board.from) < 34 && q.y < 44) grab = { tap: q.x - board.from };
  if (!grab) { const hit = loose().map(p => [near(p, q), p]).sort((a, b) => a[0] - b[0])[0]; if (hit && hit[0] < 24 / Math.min(1, k)) { choose(hit[1]); grab = { dx: chosen.x - q.x, dy: chosen.y - q.y }; } else { const f = board.things.find(p => near(p, q) < 10); if (f) { ring(f); awake.delete(f); } } }
  if (grab) { grab.id = e.pointerId; view.setPointerCapture(e.pointerId); }
});
view.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id || state !== 'edit') return; const q = spot(e);
  if (grab.turn !== undefined) chosen.a = Math.round((Math.atan2(q.y - chosen.y, q.x - chosen.x) - grab.turn) * 100) / 100;
  else if (grab.tap !== undefined) board.from = clamp(Math.round(q.x - grab.tap), 30, 370);
  else { chosen.x = clamp(q.x + grab.dx, 30, 370); chosen.y = clamp(q.y + grab.dy, 80, 575); }
  look();
});
for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, e => { if (grab && e.pointerId === grab.id) { grab = null; store(); } });
view.addEventListener('keydown', e => {
  if (e.key === ' ') { e.preventDefault(); if (state === 'edit' || state === 'run') go(); return; }
  if (state !== 'edit' || !loose().length) return; const l = loose(), d = e.shiftKey ? 10 : 2;
  if (e.key === 'Tab') { const i = l.indexOf(chosen) + (e.shiftKey ? -1 : 1); if (i < 0 || i >= l.length) return; choose(l[i]); e.preventDefault(); return; } if (!chosen) return;
  if (e.key === 'ArrowLeft') chosen.x -= d; else if (e.key === 'ArrowRight') chosen.x += d; else if (e.key === 'ArrowUp') chosen.y -= d; else if (e.key === 'ArrowDown') chosen.y += d; else if (e.key === ',' || e.key === '<') chosen.a -= d * .01; else if (e.key === '.' || e.key === '>') chosen.a += d * .01; else return;
  e.preventDefault(); chosen.x = clamp(chosen.x, 30, 370); chosen.y = clamp(chosen.y, 80, 575); changed();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'run') edit(); });

/* ---------- Drawing ---------- */
const TITLE = [{ k: 'pot', x: 110, y: 214, a: -.12 }, { k: 'spoon', x: 212, y: 300, a: .2, own: true }, { k: 'glass', x: 318, y: 226, a: .1 }];
let now = 0;
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, oy * dpr);
  if (state === 'menu') { // three friends between the title and the puzzles
    const top = $('note').getBoundingClientRect().bottom, room = $('pick').getBoundingClientRect().top - top, z = clamp(Math.min(room / 170, W / 310), .4, 2.1), T = calm ? .4 : now % 2.4 / .8; g.setTransform(dpr * z, 0, 0, dpr * z, W / 2 * dpr, (top + room * .5) * dpr);
    const at = [[-114, 26], [10, 52], [116, 18]], leg = Math.floor(T), f = T - leg, a = at[leg], b = at[(leg + 1) % 3], up = leg === 2 ? 74 : 60;
    TITLE.forEach((p, i) => Art.draw(g, { ...p, x: at[i][0], y: at[i][1], a: i === 1 ? 0 : 0 }, leg === i, leg === i ? Math.max(0, 1 - f * 4) : 0));
    Art.marble(g, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 17 - 4 * up * f * (1 - f), 10, now * 5); return;
  }
  const dots = (list, color, r) => { g.fillStyle = color; for (let i = 0; i < list.length; i += 2) { g.beginPath(); g.arc(list[i][0], list[i][1], r, 0, TAU); g.fill(); } };
  if (state === 'edit') { dots(trace, '#ffffff3c', 1.8); dots(path, '#ffe08a', 2.6); }
  for (const p of pings) { g.globalAlpha = 1 - p.t; g.strokeStyle = p.c; g.lineWidth = 5 * (1 - p.t) + .5; g.beginPath(); g.arc(p.x, p.y, 28 + p.t * 46, 0, TAU); g.stroke(); } g.globalAlpha = 1;
  if (state === 'edit' && chosen) { const n = knob(chosen); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(chosen.x, chosen.y); g.lineTo(n.x, n.y); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.beginPath(); g.arc(n.x, n.y, 13, 0, TAU); g.fill(); g.strokeStyle = '#122c78'; g.lineWidth = 3; g.beginPath(); g.arc(n.x, n.y, 6, -2.3, 2); g.stroke(); g.fillStyle = '#122c78'; g.beginPath(); g.moveTo(n.x - 8.5, n.y + 1.5); g.lineTo(n.x - 7.5, n.y - 7.5); g.lineTo(n.x - .5, n.y - 3.5); g.fill(); }
  for (const p of board.things) Art.draw(g, p, awake.has(p), p.glow || 0);
  if (board.jar !== null) Art.jar(g, board.jar, K.JAR, inJar, inJar > 0);
  for (const m of runs) if (!m.gone && m.y > 20) Art.marble(g, m.x, m.y, K.R, m.x * .09); Art.tap(g, board.from);
}
let last = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; now += dt; if (state === 'run') step(dt);
  for (const p of board.things) if (p.glow) p.glow = Math.max(0, p.glow - dt * 5); for (const p of pings) p.t += dt * 2.2; pings = pings.filter(p => p.t < 1); draw();
}
if (self !== top) $('back').hidden = true;
menu(); const ro = new ResizeObserver(layout); ro.observe(view); requestAnimationFrame(frame);
}
