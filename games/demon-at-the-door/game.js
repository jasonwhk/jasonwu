import { House, DT, W, H, BEAM, TALL, MID, LOW, check, wanted, arrival, isUp, energy } from './engine.js';
import { LEVELS, FREE, CHAPTERS } from './levels.js';
import { draw, night, speeds, molecule } from './art.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('demon-at-the-door') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('demon-at-the-door', JSON.stringify(save)); } catch {} };

/* ---------- Level ---------- */
const LAST = LEVELS.length; // the free house comes after the last level
let L, s, won, held, lost, full, hintTill, shown = { up: 20, down: 20 }, swing = 0, now = 0, goals = '';
function open(n) {
  save.at = clamp(n | 0, 0, LAST); keep(); L = LEVELS[save.at] || FREE; $('name').textContent = L.free ? L.t : `${save.at + 1}. ${L.t}`; start();
}
function start() {
  s = new House(L); s.onhit = hit; won = lost = full = false; held = 0; hintTill = -1; goals = ''; press = null; swing = s.door.open ? 1 : 0;
  shown = { up: s.room(true).t ?? 20, down: s.room(false).t ?? 20 }; tell(L.say); $('next').hidden = true; $('restart').hidden = false; $('free').hidden = !L.free; $('hint').disabled = !!L.free; $('erase').hidden = !L.lines || !!L.once; $('checks').innerHTML = ''; panel(); measure();
}
const tell = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - i + 1) / i; return Math.round(c); };
function panel() {
  $('checks').hidden = won || !L.goal; if (!L.goal) return;
  const list = check(s).map(g => ({ text: g.text, ok: g.ok || won })); if (L.lines) list.push({ text: `${s.lines} of ${L.lines} lines used`, ok: !s.full() });
  if (L.chance) { const n = s.m.length, k = s.room(true).n; list.push({ text: `Luck for ${k} up, ${n - k} down: 1 in ${Math.max(1, Math.round(2 ** n / choose(n, k))).toLocaleString('en')}`, ok: true, plain: true }); }
  const html = list.map(g => `<li${g.plain ? ' class="ok plain"' : g.ok ? ' class="ok"' : ''}>${g.text}</li>`).join(''); if (html !== goals) $('checks').innerHTML = goals = html;
  if (L.lines && !L.once) { const t = s.lines ? 'Burn notes' : 'No notes'; if ($('erase').textContent !== t) $('erase').textContent = t; $('erase').disabled = !s.lines || won; }
}
function judge(dt) {
  if (won || !L.goal) return;
  const g = check(s), ok = g.every(q => q.ok) && !g[0].moving && (!s.door.open || L.goal.same); held = ok ? held + dt : 0;
  if (held > (L.ajar ? 0 : L.goal.lift ? .8 : .5)) return win();
  if (ok) return;
  const few = L.goal.keep && s.room(false).n < L.goal.keep;
  if (L.sky && few && !lost) { lost = true; tell('Too many have left the pot. Start over and let only the red and orange ones go.'); thud(); }
  if (L.lines && s.full()) { if (L.once && !lost && !g[0].moving) { lost = true; tell('The notebook is full and the job is not done. Start over, and only open for the very fast and the very slow.'); thud(); } else if (!L.once && !full) { full = true; tell('The notebook is full. Burn the notes to go on.'); thud(); } }
  else if (full) { full = false; tell('The burnt notes turned into heat upstairs. Carry on.'); }
}
function win() {
  won = true; const star = L.par && s.passed <= L.par, old = save.done[save.at]; save.done[save.at] = Math.max(old || 0, star || !L.par ? 2 : 1); keep();
  tell(L.fact + (L.par ? star ? ` You earned the star: only ${s.passed} went through.` : ` You let ${s.passed} through. Do it with ${L.par} for a star.` : ''));
  $('next').hidden = false; $('next').textContent = save.at + 1 < LAST ? 'Next level' : 'Your own house'; $('erase').hidden = true; panel(); chord();
}

/* ---------- Finger and keys ---------- */
const stage = $('stage'), view = $('view'), g = view.getContext('2d'), sp = $('speeds').firstElementChild, sg = sp.getContext('2d'); let house = { x: 0, y: 0, s: 1 }, back = document.createElement('canvas'), dpr = 1, press = null;
const spot = e => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left - house.x) / house.s, y: (e.clientY - r.top - house.y) / house.s }; };
stage.addEventListener('pointerdown', e => {
  if (press || (e.pointerType === 'mouse' && e.button)) return; audio(); const p = spot(e); try { stage.setPointerCapture(e.pointerId); } catch {}
  press = { id: e.pointerId, lid: L.lid === 'hand' && (L.nodoor || p.y < (s.lid.y + H) / 2), y: p.y, from: s.lid.want };
  if (!press.lid) { s.door.want = p.x; s.door.hold = true; tooEarly(); }
});
stage.addEventListener('pointermove', e => { if (!press || e.pointerId !== press.id) return; const p = spot(e); if (press.lid) s.lid.want = clamp(press.from + p.y - press.y, 0, LOW); else s.door.want = p.x; });
const lift = e => { if (!press || e.pointerId !== press.id) return; press = null; if (!(won && L.ajar)) s.door.hold = false; };
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift); stage.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (stage.contains(e.target)) e.preventDefault(); }, { passive: false });
function tooEarly() { if (L.ajar !== 'all' || won) return; const n = s.room(true).n; tell(n ? `Shut too early or too late: ${n} still upstairs. Let go and try again.` : L.say); }
const keys = {};
stage.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) return; e.preventDefault(); audio(); keys[e.key] = 1; if (e.key === ' ' && !e.repeat) { s.door.want = s.door.x; s.door.hold = true; tooEarly(); } });
stage.addEventListener('keyup', e => { delete keys[e.key]; if (e.key === ' ' && !(won && L.ajar)) s.door.hold = false; });
stage.addEventListener('blur', () => { for (const k in keys) { if (k === ' ') s.door.hold = false; delete keys[k]; } });
function drive(dt) {
  const d = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0); if (d) s.door.want = clamp(s.door.want + d * 420 * dt, s.half, W - s.half);
  const v = (keys.ArrowDown || 0) - (keys.ArrowUp || 0); if (v) s.lid.want = clamp(s.lid.want + v * 60 * dt, 0, LOW);
}

/* ---------- Buttons ---------- */
$('next').onclick = () => open(save.at + 1); $('restart').onclick = start;
$('slow').onclick = () => $('slow').setAttribute('aria-pressed', $('slow').getAttribute('aria-pressed') !== 'true');
$('erase').onclick = () => { audio(); s.erase(); };
$('hint').onclick = () => { if (won) return; if (L.nodoor) return tell('Put your finger on the lid and drag it down.'); if (L.ajar) return tell('Count the ones above the dashed line. Press the moment there are none.'); if (L.goal.same) return tell('Press anywhere and keep holding until both numbers are close.'); if (L.lid === 'hand') return tell('Drag the lid down. Then hold the door open until upstairs has cooled. Close it and pull the lid up.'); hintTill = now + 12; tell('Let the ringed ones through. The yellow arrow shows where the next ones will arrive.'); };
$('free').onclick = e => { const k = e.target.dataset.do; if (!k) return; if (k === 'more') { if (s.m.length < 44) { const m = s.add(s.room(true).n <= s.room(false).n), a = Math.random() * 6.3; m.vx = 140 * Math.cos(a); m.vy = 140 * Math.sin(a); } } else if (k === 'less') { if (s.m.length > 1) s.m.pop(); } else if (k === 'hot' ? s.m.every(m => energy(m) < 4e5) : true) s.heat(k === 'hot' ? 1.25 : .8); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); note(660, .15); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('levelsB').onclick = () => {
  $('list').innerHTML = CHAPTERS.map((c, i) => `<h3>${c}</h3><div>${LEVELS.map((l, n) => l.ch === i ? `<button data-n="${n}" class="${save.done[n] ? 'done' : ''}${save.done[n] > 1 && l.par ? ' star' : ''}" aria-label="Level ${n + 1}, ${l.t}${save.done[n] ? ', done' : ''}${save.done[n] > 1 && l.par ? ' with a star' : ''}"${n === save.at ? ' aria-current="true"' : ''}>${n + 1}</button>` : '').join('')}</div>`).join('') + `<button class="wide" data-n="${LAST}"${save.at === LAST ? ' aria-current="true"' : ''}>Your own house</button>`; $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.n); } };
$('helpB').onclick = () => {
  $('help').showModal(); const c = $('scale'), r = c.getBoundingClientRect(), q = Math.min(3, devicePixelRatio || 1); c.width = r.width * q; c.height = r.height * q; const x = c.getContext('2d'); const k = r.width / 330; x.scale(q * k, q * k);
  [25, 70, 120, 165, 215, 320].forEach((v, i) => molecule(x, { x: 30 + i * 54 + i * i * .6, y: 32 / k, vx: v, vy: 0, r: 13 }));
};
document.querySelectorAll('.close').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* ---------- Sound ---------- */
let ctx, quiet = 0;
function audio() { if (!save.sound) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {} }
function note(f, d = .1, vol = .12, type = 'triangle', at = 0) { if (!ctx || !save.sound || ctx.state !== 'running') return; const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d); }
const thud = () => note(90, .25, .25, 'sine'), chord = () => [392, 494, 587, 784].forEach((f, i) => note(f, .7, .12, 'triangle', i * .09));
const speed = m => Math.hypot(m.vx, m.vy), tone = v => [262, 294, 330, 392, 440, 523, 587, 659, 784, 880][clamp(Math.floor(v / 34), 0, 9)];
function hit(a, b, v) { if (now - quiet < .09 || v < 60) return; quiet = now; note(tone(speed(a)) * 2, .05, .012, 'sine'); }
function hear() { for (const e of s.events.splice(0)) { if (e.k === 'pass') note(tone(speed(e.m)), .22, .14); else if (e.k === 'open') note(180, .06, .1, 'square'); else if (e.k === 'shut') note(110, .09, .16, 'sine'); else if (e.k === 'erase') { note(140, .5, .1, 'sawtooth'); note(97, .6, .1, 'sawtooth'); } } }

/* ---------- Drawing ---------- */
function measure() {
  const r = stage.getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); view.width = back.width = Math.round(r.width * dpr); view.height = back.height = Math.round(r.height * dpr);
  const k = Math.min((r.width - 26) / W, (r.height - 26) / TALL, 2.3); house = { s: k, x: (r.width - W * k) / 2, y: Math.min(r.height - 13 - TALL * k, (r.height - TALL * k) * .62), sky: !!L.sky };
  const b = back.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); night(b, r.width, r.height, house);
  const q = $('speeds').getBoundingClientRect(); sp.width = Math.round(q.width * dpr); sp.height = Math.round(q.height * dpr); sg.setTransform(dpr, 0, 0, dpr, 0, 0); speeds.w = q.width; speeds.h = q.height;
}
const label = (r, up) => {
  const t = r.t === null ? '' : `${Math.round(up ? shown.up : shown.down)}°`;
  if (L.show === 'n') return [String(r.n), t]; if (L.show === 'bar') return [r.bar.toFixed(1), `bar, ${t || 'empty'}`]; return t ? [t, L.lid && up ? `${r.bar.toFixed(1)} bar` : ''] : ['', 'empty'];
};
function paint(dt) {
  const u = s.room(true), c = s.room(false), f = 1 - Math.exp(-dt * 9); if (u.t !== null) shown.up += (u.t - shown.up) * f; if (c.t !== null) shown.down += (c.t - shown.down) * f;
  swing += clamp((s.door.open ? 1 : 0) - swing, -dt * 14, dt * 14);
  let rings = null; if (now < hintTill && !won) { rings = s.m.filter(m => wanted(s, m)).map(m => ({ m, a: arrival(m) })); const next = rings.filter(r => r.a && r.a.t < 1.6).sort((a, b) => a.a.t - b.a.t).slice(0, 2); rings.forEach(r => { r.at = next.includes(r) ? r.a : null; }); }
  let near = null, best = 1e9; for (const m of s.m) { const d = Math.hypot(m.x - s.door.x, m.y - H); if (d < best) { best = d; near = m; } }
  const look = near ? [(near.x - s.door.x - s.half) / (Math.abs(near.x - s.door.x - s.half) + 30), (near.y - H + 30) / (Math.abs(near.y - H + 30) + 20)] : [0, 0];
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); const k = dpr * house.s; g.setTransform(k, 0, 0, k, house.x * dpr, house.y * dpr);
  draw(g, s, { now: calm ? 0 : now, tUp: u.t === null ? null : shown.up, tDown: c.t === null ? null : shown.down, up: L.sky ? null : label(u, true), down: label(c, false), rings, happy: won && !calm, swing, look });
  speeds(sg, speeds.w, speeds.h, s);
}

/* ---------- Clock ---------- */
let then = 0, owed = 0, tick = 0;
function advance(dt) {
  now += dt; if (!document.querySelector('dialog[open]')) { drive(dt); owed += dt * ($('slow').getAttribute('aria-pressed') === 'true' ? .45 : 1); let n = 0; while (owed >= DT && n++ < 24) { s.step(); owed -= DT; if (L.ajar && !won) judge(DT); } if (n > 24) owed = 0; if (!L.ajar) judge(dt); }
  hear(); if ((tick += dt) > .1) { tick = 0; panel(); } paint(dt);
}
function frame(t) { const dt = Math.min(.05, (t - then) / 1000 || 0); then = t; if (!self.__hold) advance(dt); requestAnimationFrame(frame); }
new ResizeObserver(() => { measure(); paint(0); }).observe(stage);
soundLabel(); const asked = +new URLSearchParams(location.search).get('level'); open(asked ? asked - 1 : save.at); document.fonts?.load('700 76px "Grenze Gotisch"').catch(() => {});
self.game = { get s() { return s; }, get L() { return L; }, get won() { return won; }, open, advance, get house() { return house; } };
requestAnimationFrame(frame);
