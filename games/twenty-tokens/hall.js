// The hall of cabinets, the play screen, and turning touches and keys into drags, taps and swipes.
{
const $ = id => document.getElementById(id), STORE = 'twentytokens.v1';
let save = { best: {}, sound: true }; try { save = { ...save, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch {} };
const cv = $('screen'), c = cv.getContext('2d');
let run = null, def = null, state = 'hall', scale = 1, last = 0, acc = 0;

$('cabs').innerHTML = GAMES.map(g => `<button class="cab" id="cab-${g.id}" style="--c:${g.color}"><canvas width="324" height="396" aria-hidden="true"></canvas><h2>${g.name}</h2><p>${g.style}</p><b></b></button>`).join('')
  + '<a class="cab" id="kettle" style="--c:#f2c9a0" href="/games/kettle-kid/"><canvas width="324" height="396" aria-hidden="true"></canvas><h2>Kettle Kid</h2><p>Run and jump platformer</p><b>Nine levels to clear</b></a>';
{ // Kettle Kid lives on its own page, so its picture is painted here
  const x = $('kettle').querySelector('canvas').getContext('2d'); x.scale(.9, .9); x.fillStyle = '#d7e08a'; x.fillRect(0, 0, W, 440); disc(x, 280, 90, 34, '#eef2b8'); oval(x, 80, 400, 170, 120, '#97ad3f'); oval(x, 310, 410, 150, 90, '#97ad3f');
  for (let i = 0; i < 9; i++) { box(x, i * 40, 350, 39, 39, 4, '#47692f'); box(x, i * 40, 350, 39, 12, 4, '#14301f'); box(x, i * 40, 391, 39, 50, 4, '#47692f'); } for (let i = 0; i < 3; i++) box(x, 206 + i * 40, 216, 38, 34, 5, '#47692f');
  for (const [i, j] of [[70, 130], [100, 108], [132, 98]]) disc(x, i, j, 13, '#eef2b8'); stroke(x, '#14301f', 11, [[88, 300], [82, 334]]); stroke(x, '#14301f', 11, [[134, 296], [156, 322]]); oval(x, 112, 262, 52, 46, '#14301f'); oval(x, 112, 262, 45, 39, '#fff'); path(x, '#14301f', [[150, 262], [190, 226], [198, 240], [160, 288]]); box(x, 86, 210, 52, 14, 7, '#14301f'); disc(x, 112, 203, 9, '#14301f'); x.strokeStyle = '#14301f'; x.lineWidth = 9; x.beginPath(); x.arc(112, 226, 54, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); eyes(x, 122, 258, 9, 14, 1, 0);
}
const bests = () => GAMES.forEach(g => $('cab-' + g.id).querySelector('b').textContent = save.best[g.id] ? 'Best ' + save.best[g.id].toLocaleString() : 'Not played yet');
const picture = g => { const r = new Run(g, true); for (let i = 0; i < (g.shot || 420) && !r.over; i++) { g.bot?.(r.s, r, i / 60); r.step(1 / 60); } r.banner = null; r.shake = 0; const x = $('cab-' + g.id).querySelector('canvas').getContext('2d'); x.scale(.9, .9); x.translate(0, -(g.crop ?? 80)); r.draw(x); };
const queue = [...GAMES], paint = () => { const g = queue.shift(); if (!g) return; try { picture(g); } catch (e) { console.error(g.id, e); } setTimeout(paint, 0); };
bests(); (document.fonts?.ready || Promise.resolve()).then(paint);

function fit() { const b = $('stage').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); scale = Math.min(b.width / W, b.height / H); cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px'; cv.width = Math.round(W * scale * d); cv.height = Math.round(H * scale * d); if (run) draw(); }
new ResizeObserver(() => state !== 'hall' && fit()).observe($('stage'));
function draw() { c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.clearRect(0, 0, W, H); run.draw(c); }
let shown = '';
function hud() { const k = run.score + '|' + run.lives; if (k === shown) return; shown = k; $('score').textContent = run.score.toLocaleString(); $('lives').innerHTML = '<i></i>'.repeat(def.nolives ? 0 : Math.max(0, run.lives)); }
const card = html => { $('card').innerHTML = `<div>${html}</div>`; $('card').hidden = false; };

function open(id) {
  def = GAMES.find(g => g.id === id);
  if (!def) { state = 'hall'; run = null; $('play').hidden = true; $('hall').hidden = false; bests(); return; }
  $('hall').hidden = true; $('play').hidden = false; $('stage').style.background = def.bg; $('mute').textContent = save.sound ? 'Sound on' : 'Muted'; Sound.on = save.sound;
  run = new Run(def); shown = ''; state = 'ready'; fit(); hud();
  card(`<h3>${def.name}</h3><ul>${def.how.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul><button id="go">Play</button>`);
}
function begin() { Sound.wake(); if (state === 'over') { run = new Run(def); shown = ''; } $('card').hidden = true; state = 'play'; last = 0; acc = 0; }
function pause() { if (state !== 'play') return; state = 'pause'; finger = null; run.held = {}; card('<h3>Paused</h3><button id="go">Keep playing</button><button id="again">Start over</button><button id="out">All games</button>'); }
function finish() {
  state = 'over'; finger = null; run.held = {}; const old = save.best[def.id] || 0, best = run.score > old; if (best) { save.best[def.id] = run.score; keep(); }
  card(`<h3>${best ? 'New best score' : 'Game over'}</h3><div class="big">${run.score.toLocaleString()}</div><p>${best ? (old ? 'You beat ' + old.toLocaleString() + '.' : 'That is the one to beat.') : 'Your best is ' + old.toLocaleString() + '.'}</p><button id="go">Play again</button><button id="out">All games</button>`);
}
const home = () => { if (location.hash) location.hash = ''; else open(''); };
addEventListener('hashchange', () => open(location.hash.slice(1)));
$('cabs').addEventListener('click', e => { const b = e.target.closest('button.cab'); if (b) { Sound.wake(); location.hash = b.id.slice(4); } });
$('play').addEventListener('click', e => { const id = e.target.closest('button')?.id; if (id === 'go') begin(); else if (id === 'again') { state = 'over'; begin(); } else if (id === 'back' || id === 'out') home(); else if (id === 'pause') pause(); else if (id === 'mute') { save.sound = Sound.on = !save.sound; keep(); $('mute').textContent = save.sound ? 'Sound on' : 'Muted'; } });
document.addEventListener('visibilitychange', () => document.hidden && pause());

// ---------- touch: one finger, anywhere on the stage. Swipes fire while the finger is still moving, so turns can be chained. ----------
let finger = null;
const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]; };
const live = () => state === 'play' && run.freeze <= 0 && !run.over;
$('stage').addEventListener('pointerdown', e => { if (e.target.closest('#card')) return; e.preventDefault(); Sound.wake(); if (finger || state !== 'play') return; const [x, y] = spot(e); finger = { id: e.pointerId, x, y, ax: x, ay: y, t: e.timeStamp, far: 0, swiped: false, log: [[e.timeStamp, x, y]] }; try { $('stage').setPointerCapture(e.pointerId); } catch {} if (live()) run.s.press?.(x, y); });
$('stage').addEventListener('pointermove', e => {
  if (!finger || e.pointerId !== finger.id) return; const f = finger, [x, y] = spot(e), dx = x - f.x, dy = y - f.y; f.x = x; f.y = y; f.far += Math.hypot(dx, dy); f.log.push([e.timeStamp, x, y]); if (f.log.length > 6) f.log.shift();
  if (!live()) { f.ax = x; f.ay = y; return; }
  run.s.drag?.(dx, dy, x, y);
  const sx = x - f.ax, sy = y - f.ay; if (Math.max(Math.abs(sx), Math.abs(sy)) > 20) { f.ax = x; f.ay = y; f.swiped = true; run.s.swipe?.(Math.abs(sx) > Math.abs(sy) ? sx > 0 ? 'right' : 'left' : sy > 0 ? 'down' : 'up', f); }
});
const lift = e => { if (!finger || e.pointerId !== finger.id) return; const f = finger; finger = null; if (!live()) return; const [t0, x0, y0] = f.log[0], dt = Math.max(16, e.timeStamp - t0) / 1000; const tap = e.type === 'pointerup' && f.far < 14 && !f.swiped; run.s.release?.((f.x - x0) / dt, (f.y - y0) / dt, f.x, f.y, tap); if (tap) run.s.tap?.(f.x, f.y); };
for (const n of ['pointerup', 'pointercancel']) $('stage').addEventListener(n, lift);
document.addEventListener('touchmove', e => { if (state !== 'hall') e.preventDefault(); }, { passive: false });
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'fire' };
addEventListener('keydown', e => {
  if (state === 'hall') return; if (e.code === 'Escape' || e.code === 'KeyP') { state === 'pause' ? begin() : pause(); return; }
  const k = KEYS[e.code]; if (!k || state !== 'play') return; e.preventDefault(); run.held[k] = true; if (!live() || (e.repeat && !def.repeat)) return;
  if (k === 'fire') run.s.tap?.(null, null); else run.s.swipe?.(k, null); });
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k && run) run.held[k] = false; });

function frame(now) {
  requestAnimationFrame(frame); if (state !== 'play' || Arcade.manual) return;
  acc += Math.min(.1, last ? (now - last) / 1000 : 0); last = now; while (acc >= 1 / 60) { run.step(1 / 60); acc -= 1 / 60; }
  draw(); hud(); if (run.over) finish();
}
window.Arcade = { manual: false, get run() { return run; }, get state() { return state; }, draw };
requestAnimationFrame(frame); if (location.hash) open(location.hash.slice(1));
}
