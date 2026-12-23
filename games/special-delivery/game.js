import { Run, LS, B, TOP, NX, add, gamma, snap, route, look } from './engine.js';
import { LEVELS, CHAPTERS } from './levels.js';
import { World, TOWERS, spectrum } from './world.js';
const brief = v => String(Math.round(v * 10) / 10);
const $ = id => document.getElementById(id), one = v => v.toFixed(1), metres = v => Math.round(v * LS) + ' m', kmh = v => Math.round(Math.abs(v) * 30 * 10) / 10 + ' km/h', clampp = (v, a, b) => Math.max(a, Math.min(b, v));
const percent = phi => { const v = Math.tanh(phi) * 100; return (v > 97.05 && v < 98.95 && Math.abs(v - 98) > .05 ? v.toFixed(1) : Math.round(v)) + '%'; };

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('special-delivery') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('special-delivery', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, wind;
function wake() {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    if (!wind) { const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; const v = ac.createGain(); v.gain.value = 0; s.connect(f).connect(v).connect(ac.destination); s.start(); wind = { f, v }; }
  } catch {}
}
function tone(f, at = 0, len = .3, type = 'sine', vol = .15) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .006); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
const bell = () => [0, .13].forEach(q => { tone(2093, q, .5, 'sine', .14); tone(3520, q, .3, 'sine', .06); });
const blow = phi => { if (!wind) return; const t = ac.currentTime; wind.v.gain.setTargetAtTime(save.sound ? Math.min(.09, phi * .035) : 0, t, .08); wind.f.frequency.setTargetAtTime(250 + phi * 520, t, .08); };

/* ---------- Pictures of the parcels, 32 by 32 ---------- */
const ICON = {
  box: '<path fill="#d9a066" d="M4 9l12-5 12 5v14l-12 5-12-5z"/><path fill="#b97f45" d="M16 14l12-5v14l-12 5z"/><path fill="#ff6a1f" d="M9 7l12 5v6l3-1.300v-6L12 5.700z"/>',
  letter: '<rect x="3" y="7" width="26" height="18" rx="2" fill="#fff" stroke="#1d3fa6" stroke-width="2"/><path d="M4 9l12 9 12-9" fill="none" stroke="#1d3fa6" stroke-width="2"/><circle cx="16" cy="18" r="3.500" fill="#e33b4e"/>',
  ice: '<path fill="#d9964e" d="M9 15h14l-7 15z"/><circle cx="12" cy="12" r="6" fill="#ff8fb0"/><circle cx="20" cy="12" r="6" fill="#fff1c9"/><circle cx="16" cy="7.500" r="5.500" fill="#8a5236"/>',
  soup: '<path fill="#e33b4e" d="M3 15h26c0 8-5 12-13 12S3 23 3 15z"/><ellipse cx="16" cy="15" rx="13" ry="3.500" fill="#ffb43a"/><path d="M11 9c-2-2 2-3 0-6M17 9c-2-2 2-3 0-6M23 9c-2-2 2-3 0-6" fill="none" stroke="#8795bd" stroke-width="2" stroke-linecap="round"/>',
  tea: '<path fill="#1f8a70" d="M8 12h15v8c0 5-3 7-7 7s-8-2-8-7z"/><path d="M8 14l-5-3 5 10M23 14c7-1 7 8 0 8" fill="none" stroke="#1f8a70" stroke-width="3" stroke-linejoin="round"/><path fill="#156351" d="M9 12c1-4 12-4 13 0z"/><circle cx="15.500" cy="7" r="2" fill="#156351"/>',
  cake: '<path fill="#f7b7cb" d="M4 16h24v11H4z"/><path fill="#fff" d="M4 16c0-5 24-5 24 0v3c-2 3-4 3-6 0-2 3-4 3-6 0-2 3-4 3-6 0-2 3-4 3-6 0z"/><path fill="#1d3fa6" d="M15 5h2v8h-2z"/><path fill="#ff6a1f" d="M16 0c3 4 1 5 0 5s-3-1 0-5z"/>',
  twin: '<circle cx="16" cy="13" r="8" fill="#f2b48c"/><path fill="#7a3d1d" d="M7 13C6 0 26 0 25 13c-4-1-6-3-8-5-2 3-6 4-10 5z"/><path fill="#e33b4e" d="M5 30c0-11 22-11 22 0z"/><circle cx="13" cy="15" r="1.200" fill="#14204a"/><circle cx="19" cy="15" r="1.200" fill="#14204a"/>',
  ladder: '<path d="M9 3v26M23 3v26M9 8h14M9 14h14M9 20h14M9 26h14" stroke="#e09a00" stroke-width="3" stroke-linecap="round"/>',
  flower: '<path d="M16 16v14M16 25c-5 0-7-3-7-6M16 27c5 0 7-3 7-6" stroke="#2f8652" stroke-width="2.500" fill="none"/><path fill="#ff5a3c" d="M8 4l4 4 4-6 4 6 4-4v8c0 9-16 9-16 0z"/>',
  fish: '<path fill="#3f8fd8" d="M2 16c6-9 15-9 20 0l7-6v12l-7-6c-5 9-14 9-20 0z"/><circle cx="8.500" cy="14.500" r="1.500" fill="#14204a"/>',
  rocket: '<path fill="#e33b4e" d="M12 10h8v12h-8z"/><path fill="#1d3fa6" d="M10 10l6-8 6 8z"/><path d="M16 22v9" stroke="#8a5236" stroke-width="2"/>',
  lamp: '<rect x="7" y="4" width="18" height="24" rx="5" fill="#14204a"/><circle cx="16" cy="16" r="7" fill="#2fc466"/>',
  battery: '<rect x="3" y="9" width="23" height="14" rx="3" fill="none" stroke="#14204a" stroke-width="3"/><path fill="#1c7a4d" d="M6 12h12v8H6z"/><path fill="#14204a" d="M27 13h3v6h-3z"/>',
  road: '<path fill="#8795bd" d="M10 4h12l7 24H3z"/><path d="M16 6v4M16 13v5M16 21v6" stroke="#fff" stroke-width="2.500"/>',
  flash: '<path fill="#ffc21f" stroke="#c98200" d="M18 2L6 18h8l-2 12 14-17h-8z"/>',
  tram: '<rect x="5" y="4" width="22" height="22" rx="4" fill="#ffc21f"/><rect x="8" y="8" width="16" height="8" fill="#26406e"/><circle cx="11" cy="21" r="2" fill="#fff"/><circle cx="21" cy="21" r="2" fill="#fff"/><path d="M8 29h16" stroke="#14204a" stroke-width="3"/>',
};
const svg = n => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64" aria-hidden="true">${ICON[n]}</svg>`, img = {};
for (const n in ICON) { img[n] = new Image(); img[n].src = 'data:image/svg+xml,' + encodeURIComponent(svg(n)); }

/* ---------- The delivery ---------- */
let world; try { world = World($('view')); } catch (e) { console.error(e); $('msg').textContent = 'This game needs WebGL, and your browser has it switched off.'; }
let L, run, going, view = 1, k = 1, hinted, demo, plan, over, after, sums, pan, zoom, c = [0, 0], span = [12, 9], fresh, snapped, wait, beat = [0, 0], shown = {};
let lever = Math.atanh(.5);

function start(n, again) {
  save.at = clampp(n | 0, 0, LEVELS.length - 1); keep(); const same = L === LEVELS[save.at];
  L = LEVELS[save.at]; run = new Run(L); going = false; demo = null; over = null; snapped = null; after = 0; pan = [0, 0]; zoom = 1; fresh = !same; beat = [0, 0]; if (!same) hinted = 0;
  world.level(L); chips(); if (again) again.forEach(p => run.plan(p)); else if (L.preset) run.plan(L.sol.at(-1).at(-1));
  plan = null; world.path(run.path); shape();
  $('name').textContent = `${save.at + 1}. ${L.t}`; say(hinted ? L.hint : L.say); $('stamp').hidden = true; refresh();
}
const say = t => { $('msg').textContent = t; };
const moving = () => going || run.phi > 1e-4;
function refresh() {
  $('end').hidden = !over; $('drive').hidden = !!over; document.body.classList.toggle('done', !!over);
  $('ride').textContent = moving() ? 'Stop' : 'Ride'; $('ride').classList.toggle('off', !moving() && !run.path);
  $('throw').hidden = !L.throw; $('throw').disabled = !run.started || !!run.thrown || !!demo; $('throw').textContent = L.throw > 0 ? 'Throw' : 'Throw back';
  $('hint').textContent = hinted && L.sol.length ? 'Show me' : 'Hint'; $('hint').disabled = !!demo || over === 'won';
  $('ride').disabled = !!demo; $('who').textContent = view ? "Town's view" : 'Your view'; $('who').setAttribute('aria-pressed', !view);
}
function tap(p) { // add a stretch to the ride
  if (over || demo) return; const was = run.path; if (run.halt != null) return;
  if (!run.plan(p)) return; tone(520, 0, .09, 'triangle', .1); world.path(run.path); if (!was || !run.started) shape(); if (!moving()) refresh();
}
function ride() {
  if (over || demo) return; wake();
  if (moving()) { going = false; run.stop(); world.path(run.path); if (!run.path) refresh(); return; }
  if (!run.path) { say(L.goals && L.goals.length ? 'First tap the pin on the map, or a street, to plan your ride.' : 'First tap a street on the map to plan your ride.'); return; }
  if (lever < .02) { say('Your speed is zero. Pull the lever to the right first.'); return; }
  plan ||= run.pts.slice(1); going = true; bell(); refresh();
}
const WHY = {
  own: (r, g) => g.done ? '' : `${{ ice: 'The ice cream melted', soup: 'The soup went cold', tea: 'The tea turned bitter', cake: 'The cream went sour', fish: 'The fish went off' }[g.icon] || 'Too late'}: ${one(g.own[1])} s went by on your watch, and you were still ${metres(left(r, g))} of street away.`,
  town: (r, g) => `Too late: the town clock shows ${one(g.town[1])} s.${g.early ? ` You came by at ${one(g.early.t)} s, but that was ${g.younger ? 'not enough. The twin was only ' + one(g.early.t - g.early.tau) + ' s younger' : 'too early'}.` : ''}`,
  road: r => `Your money ran out. ${metres(L.road)} of street went by and you haven't arrived.`,
  lamp: (r, q) => q.seen > 780 ? 'You couldn\'t see the lamp at all, its light was still infrared for you. Go faster.' : q.seen < 380 ? 'You couldn\'t see the lamp at all. You were so fast that its light turned ultraviolet.' : `The lamp looked ${q.seen > 620 ? 'red' : q.seen > 590 ? 'orange' : q.seen > 565 ? 'yellow' : q.seen > 440 ? 'blue' : 'violet'} to you at ${Math.round(r.b * 100)}%. ${q.seen > 565 ? 'Go a little faster' : 'Go slower'} when you pass it.`,
  ladder: (r, l) => `The door hit the ladder. For the town it was ${metres(l)} long, and the shed is ${metres((L.shed[1] - L.shed[0]) * B)}. Go faster.`,
  bangs: (r, d) => { const s = one(Math.abs(d)); return `For you, the ${d > 0 ? 'left' : 'right'} rocket went off ${s} s before the other one. ` + (L.apart(0) ? (d > 0 ? 'Go faster.' : 'Go slower.') : 'Go faster.'); },
  tram: r => 'The tram reached its last stop first. Go faster and throw earlier.',
  slide: (r, v) => `The parcel slid away at ${kmh(v)}. You were ${v * run.dx > 0 ? 'too fast' : 'too slow'} when you threw it.`,
  mat: () => 'The parcel stands still, but not on the mat. Throw it while you ride past the blue mat.',
};
const left = (r, g) => { const p = route([r.x / B, r.z / B].map((v, i) => { const q = Math.round(v * 1e4) / 1e4; return Math.abs(q - Math.round(q)) < .13 && Math.abs((i ? r.x : r.z) / B - Math.round((i ? r.x : r.z) / B)) > 1e-3 ? Math.round(q) : q; }), g.at); let d = 0, a = [r.x / B, r.z / B]; for (const q of p) { d += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } return d * B; };
function finish() {
  over = run.status; const won = over === 'won', best = won && run.best && L.bonus; after = 0; sums = snapped;
  if (won && !demo) { save.done[save.at] = Math.max(save.done[save.at] || 0, best ? 2 : 1); keep(); }
  $('stamp').textContent = won ? best ? 'Express!' : 'Delivered' : 'Returned'; $('stamp').className = won ? best ? 'best' : '' : 'bad'; $('stamp').hidden = false;
  $('name').textContent = won ? demo ? 'That is how it works' : L.t : 'Not this time'; say(won ? L.fact : WHY[run.why](run, run.data));
  $('sums').innerHTML = [['Time', one(sums.tau) + ' s', one(sums.t) + ' s'], ['Street', metres(sums.road), metres(sums.gone)]].concat(L.ladder && run.fitLen ? [['Ladder', metres(L.ladder), metres(run.fitLen)], ['Shed', metres((L.shed[1] - L.shed[0]) * B * run.fitLen / L.ladder), metres((L.shed[1] - L.shed[0]) * B)]] : L.bangs && run.apart != null ? [['Between rockets', one(Math.abs(run.apart)) + ' s', one(Math.abs(L.bangs[1].t - L.bangs[0].t)) + ' s']] : L.throw && run.thrown && !run.thrown.mute ? [['Parcel', kmh(L.throw), kmh(run.thrown.v)]] : []).map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  $('bonus').hidden = !won || !L.bonus; $('bonus').textContent = !L.bonus ? '' : best && !demo ? 'You earned the Express stamp.' : `For the Express stamp: ${L.bonus.t[0].toLowerCase() + L.bonus.t.slice(1)}.`;
  $('redo').textContent = won ? demo ? 'Now I try' : 'Ride it again' : 'New plan'; $('next').textContent = won ? 'Next delivery' : 'Same way again';
  if (won) { bell(); [523, 659, 784, best ? 1047 : 784].forEach((f, i) => tone(f, .25 + i * .1, .5, 'triangle')); } else { tone(150, 0, .5, 'sawtooth', .08); tone(98, .14, .6, 'sawtooth', .08); }
  refresh();
}

/* The stored solution, ridden in front of the player. */
function show() { const n = save.at; start(n); run = new Run(L); let q = []; L.sol.forEach(([v, ...p]) => { p.forEach(z => run.plan(z)); q.push([run.path.len, Math.atanh(v)]); }); demo = { q, i: 0, wait: 1.2 }; plan = run.pts.slice(1); world.path(run.path); shape(); setLever(q[0][1]); say('Watch the speed lever and the two clocks.'); refresh(); }

/* ---------- Labels for the parcels and limits ---------- */
let cards = [];
function chips() {
  cards = []; const put = (icon, name, at, f) => { const b = document.createElement('button'); b.className = 'chip'; b.innerHTML = `${svg(icon)}<span><b>${name}</b><em></em></span><i></i>`; b.addEventListener('click', () => at ? tap(at) : 0); if (!at) b.tabIndex = -1; cards.push({ b, em: b.querySelector('em'), bar: b.querySelector('i'), f }); };
  run.goals.forEach(g => put(g.icon, g.name, g.at, () => {
    const t = [], w = run.tau, T = run.t; let bar = 0; if (g.done) return ['Delivered', 0, 'ok'];
    if (g.younger) t.push(`${one(T - w)} of ${g.younger} s younger`); if (g.own) { t.push(w < g.own[0] ? `Ready in ${one(g.own[0] - w)} s` : `Good for ${one(Math.max(0, g.own[1] - w))} s`); bar = 1 - w / g.own[1]; }
    if (g.town) t.push(T < g.town[0] ? `Town ${brief(g.town[0])} to ${brief(g.town[1])} s` : `Until town ${brief(g.town[1])} s`); return [t.join('<br>') || (run.started ? 'On its way' : run.path ? 'Ready to go' : 'Tap to plan'), bar, over && run.data === g ? 'bad' : ''];
  }));
  if (L.fast) put('flash', 'Top speed', null, () => [`${percent(Math.atanh(Math.min(.9999, run.top)))} of 95%`, Math.min(1, run.top / L.fast), run.top >= L.fast ? 'ok' : '']);
  if (L.road) put('road', 'Street to pay', null, () => [`${metres(run.road)} of ${metres(L.road)}`, 1 - run.road / L.road, run.why === 'road' ? 'bad' : '']);
  if (L.battery) put('battery', 'Battery', null, () => [Math.round(run.left / L.battery * 100) + '%', run.left / L.battery, '']);
  if (run.lamps.length) put('lamp', run.lamps.length > 1 ? 'Lamps' : 'Lamp', null, () => { const n = run.lamps.filter(q => q.seen).length, m = run.lamps.length; return run.why === 'lamp' ? ['Not green', 0, 'bad'] : n === m ? ['Green for you', 0, 'ok'] : [n ? `Green: ${n} of ${m}` : 'Must look green', 0, '']; });
  if (L.bangs) L.bangs.forEach((q, i) => put('rocket', i ? 'Right' : 'Left', null, () => [run.bangs[i].tau == null ? `Town ${q.t} s` : `For you ${one(run.bangs[i].tau)} s`, 0, '']));
  if (L.tram) put('tram', 'Tram', null, () => [`${metres(Math.max(0, (L.tram.end - L.tram.x) * B - L.tram.v * run.t))} to go`, 0, '']);
  if (L.mat) put('box', 'Parcel', null, () => [run.thrown ? kmh(run.thrown.v) : 'Onto the mat', 0, over === 'won' ? 'ok' : over ? 'bad' : '']);
  $('chips').replaceChildren(...cards.map(q => q.b)); cards.forEach(q => q.last = ''); $('chips').classList.toggle('many', cards.length > 2);
}
function board() {
  const s = snapped || run, set = (id, t) => { if (shown[id] !== t) $(id).textContent = shown[id] = t; }; set('own', one(s.tau)); set('town', one(s.t));
  $('handY').style.transform = `rotate(${s.tau * 6}deg)`; $('handT').style.transform = `rotate(${s.t * 6}deg)`; $('fill').style.width = run.phi > .001 ? `calc(31px + (100% - 62px) * ${Math.min(1, run.phi / TOP)})` : 0;
  if (over && cards.done) return; cards.done = !!over;
  for (const q of cards) { const [t, bar, cls] = q.f(); if (t !== q.last) q.em.innerHTML = q.last = t; q.bar.style.transform = `scaleX(${clampp(bar, 0, 1)})`; q.b.className = 'chip ' + cls; }
}

/* ---------- The lever: equal steps on it are equal pushes, so the numbers crowd towards 100 ---------- */
function setLever(p) { lever = clampp(p, 0, TOP); for (const q of [0, .5, .8, .9, .95, .98, .99]) if (Math.abs(lever - Math.atanh(q)) < .012) lever = Math.min(TOP, Math.atanh(q)); const t = percent(lever); $('knob').textContent = t; $('knob').style.left = `calc(31px + (100% - 62px) * ${lever / TOP})`; $('lever').setAttribute('aria-valuenow', Math.round(Math.tanh(lever) * 100)); $('lever').setAttribute('aria-valuetext', t + ' of the speed of light'); }
$('marks').innerHTML = [0, .5, .8, .9, .95, .98, .99].map(v => `<span style="left:calc(31px + (100% - 62px) * ${Math.min(1, Math.atanh(v) / TOP)})">${Math.round(v * 100)}</span>`).join('');
{ const el = $('lever'); let held = false; const to = e => { const r = el.getBoundingClientRect(); setLever((e.clientX - r.left - 31) / (r.width - 62) * TOP); };
  el.addEventListener('pointerdown', e => { if (demo) return; wake(); held = true; try { el.setPointerCapture(e.pointerId); } catch {} to(e); }); el.addEventListener('pointermove', e => held && to(e)); ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, () => held = false)); }

/* ---------- The picture ---------- */
const cv = $('over'), g = cv.getContext('2d'); let W = 0, H = 0, spots = [], frame = [0, 0, 0, 0];
function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return; W = r.width; H = r.height; const o = Math.min(3, devicePixelRatio || 1); cv.width = W * o; cv.height = H * o; g.setTransform(o, 0, 0, o, 0, 0); world.size(W, H, d, 0); }
function shape() { // what has to be in the picture before the ride
  const p = [L.start, ...run.goals.map(q => q.at), ...(L.lamps || []).map(q => q.at), ...(L.bangs || []).map(q => q.at), ...L.sol.flatMap(q => q.slice(1))]; if (L.free) p.push([4, 2.5], [8, 5.5]);
  const x = p.map(q => q[0] * B), z = p.map(q => q[1] * B); frame = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
}
function camera(dt) {
  let to = [0, 0], want = W < H * 1.2 ? [9, 7.5] : [14, 8];
  if (!run.started) { const m = W < 500 ? 23 : 38, w = frame[1] - frame[0] + 3.4, h = frame[3] - frame[2] + 3 + 5 * Math.min(1, 300 / H); want = [Math.min(m, Math.max(11, w)), Math.max(8, h)]; const mid = [(frame[0] + frame[1]) / 2, (frame[2] + frame[3]) / 2]; to = [mid[0] - run.x, mid[1] - run.z]; if (w > m) to[0] = Math.sign(to[0]) * Math.min(Math.abs(to[0]), m / 2 - 2); }
  else if (run.phi < .05 && !over) want = want.map(v => v * 1.5); else if (L.ladder) { const v = view && L.ladder > 5 ? 11 : 7; want = W < H * 1.2 ? [v, v * .8] : [v * 1.6, v * .9]; to = [-v * .16, 0]; } else if (L.bangs || L.tram) want = want.map(v => v * 1.35);
  want = want.map(v => v * zoom); to = [to[0] + pan[0], to[1] + pan[1]]; const f = fresh ? 1 : 1 - Math.exp(-dt * 4); fresh = false; for (const i of [0, 1]) { c[i] += (to[i] - c[i]) * f; span[i] += (want[i] - span[i]) * f; }
}
function label(t, x, y, { bg = '#fff', ink = '#14204a', s = 14 } = {}) { g.font = `700 ${s}px Bricolage, sans-serif`; const w = g.measureText(t).width + 14, h = s + 9; x = clampp(x, w / 2 + 4, W - w / 2 - 4); g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 7); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); }
function overlay(now) {
  g.clearRect(0, 0, W, H); spots = []; const w = [run.v[0] * k, run.v[1] * k], s1 = Math.sqrt(1 - w[0] * w[0]), low = H - 74, taken = [];
  const free = (x, y, d) => { if (taken.some(q => Math.abs(q[0] - x) < d && Math.abs(q[1] - y) < 24)) return false; taken.push([x, y]); return true; };
  for (const l of world.lamps()) { const [x, y] = world.spot(l.x, l.z, 1.28), q = spectrum(l.nm), r = world.unit() * .55; if (q[0] + q[1] + q[2] > 40) { const m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, `rgba(${q},.85)`); m.addColorStop(.3, `rgba(${q},.4)`); m.addColorStop(1, `rgba(${q},0)`); g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = q[0] + q[1] + q[2] > 40 ? `rgb(${q})` : '#000'; g.strokeStyle = '#14204a'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); taken.push([x, y]); }
  if (L.pulse && run.t > 0) { const [x, y] = world.of('pulse', .2), m = g.createRadialGradient(x, y, 0, x, y, 70); m.addColorStop(0, '#fffbe0ee'); m.addColorStop(.35, '#fff3a077'); m.addColorStop(1, '#fff3a000'); g.fillStyle = m; g.fillRect(x - 70, y - 70, 140, 140); const xx = clampp(x, 60, W - 60); if (x > W - 10) label('Light is out of sight', W - 80, y - 40); else label(k > .5 ? run.phi > .05 ? '30 km/h faster than you' : 'Light, 30 km/h' : 'Light, 30 km/h', xx, y + 50, { bg: '#fff7b0' }); }
  /* rockets */
  (L.bangs || []).forEach((q, i) => { const X = q.at[0] * B, Z = q.at[1] * B, t = run.local(X, Z, w), [x, y] = world.spot(X, Z, .3), age = t - q.t; if (age > 0) burst(x, y, age, i); if (x > -20 && x < W + 20) taken.push([x, y - 38], [x, y - 64], [x, y - 20]); });
  if (L.ladder && run.fit == null && run.started) { const [x, y] = world.of('bike', 1.9); label('Ladder ' + metres(L.ladder * look(w, run.v, [0, 0]).m[0]), x, y, { bg: '#ffd02e' }); taken.push([x, y]); }
  if (L.shed) { const [x, y] = world.spot((L.shed[0] + L.shed[1]) / 2 * B, 4 * B, 0); if (x > -30 && x < W + 30) { label('Shed ' + metres((L.shed[1] - L.shed[0]) * B * s1), x, y + 34, { bg: '#1d3fa6', ink: '#fff' }); taken.push([x, y + 34]); } }
  const rel = u => k > .5 ? add(u, -run.v[0]) : u;
  if (L.tram) { const [x, y] = world.of('tram', .8); label('Tram ' + kmh(rel(L.tram.v)), x, y); taken.push([x, y]); }
  if (run.thrown) { const [x, y] = world.of('flying', .5); if (x > 0 && x < W) label('Parcel ' + kmh(rel(run.thrown.v)), x, y + 44, { bg: '#ff6a1f' }); }
  run.goals.forEach(q => { if (!q.done) { const [x, y] = world.spot(q.at[0] * B, q.at[1] * B); taken.push([x, y - 38], [x, y - 20]); } });
  /* clocks on the towers */
  for (const [X, Z] of TOWERS) { const [x, y] = world.spot(X, Z, 1.42); if (x < 24 || x > W - 24 || y < 72 || y > low || !free(x, y, 46)) continue; label(Math.floor(run.local(X, Z, w) + 1e-6) + ' s', x, y, { bg: '#fff', ink: '#1d3fa6', s: 15 }); }
  /* pins */
  [...run.goals, ...run.bangs].forEach((q, i) => {
    if (q.done || q.tau != null) return; let [x, y] = world.spot(q.at[0] * B, q.at[1] * B); const inside = x > 22 && x < W - 22 && y > 100 && y < low + 6, hop = !run.started && !run.path ? Math.abs(Math.sin(now * 3.2 + i)) * 7 : 0;
    if (inside) { y -= hop; g.fillStyle = '#ff6a1f'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 11, y - 20); g.lineTo(x + 11, y - 20); g.fill(); y -= 34; }
    else { const a = Math.atan2(y - H / 2, x - W / 2); x = clampp(x, 30, W - 30); y = clampp(y, 96, low - 18); while (spots.some(p => Math.hypot(p.x - x, p.y - y) < 44)) y -= 46; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#ff6a1f'; g.beginPath(); g.moveTo(30, 0); g.lineTo(16, -13); g.lineTo(16, 13); g.fill(); g.restore(); }
    g.fillStyle = '#fff'; g.strokeStyle = '#ff6a1f'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); g.stroke(); g.drawImage(img[q.icon || 'rocket'], x - 13, y - 13, 26, 26); spots.push({ x, y, at: q.t == null ? q.at : [Math.round(q.at[0]), 4] }); if (q.t != null) label(one(run.local(q.at[0] * B, q.at[1] * B, w)) + ' s', x, y - 32);
  });
  if (!view || k < .5) label("Town's view", W / 2, 84, { bg: '#14204a', ink: '#fff', s: 15 });
}
function burst(x, y, age, i) { if (age > 3) return; const u = world.unit(), rise = Math.min(1, age / .35), Y = y - u * 2.3 * (1 - (1 - rise) ** 2); if (rise < 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, Y, 4, 0, 7); g.fill(); return; } const q = age - .35, R = u * 1.5 * (1 - Math.exp(-q * 4)); g.globalAlpha = Math.max(0, 1 - q / 2.6); for (let n = 0; n < 48; n++) { const a = n * 2.39996, r = R * Math.sqrt((n + .5) / 48); g.fillStyle = i ? ['#fff', '#1d3fa6', '#7fc4ff'][n % 3] : ['#fff', '#ff3d2e', '#ffd02e'][n % 3]; g.beginPath(); g.arc(x + r * Math.cos(a), Y + r * Math.sin(a) + q * q * u * .12, 4.2, 0, 7); g.fill(); } g.globalAlpha = 1; }

let before = 0;
function tick(ms) { const now = ms / 1000; advance(now, Math.min(.05, now - before || .016)); before = now; paint(now); requestAnimationFrame(tick); }
const still = () => !W || document.querySelector('dialog[open]');
function advance(now, dt) {
  k += clampp(view - k, -dt * 2.6, dt * 2.6);
  if (!still()) {
    const b = run.b, rel = b * (1 - k) / (1 - k * b * b), slow = L.shed && Math.abs(run.x - (L.shed[0] + L.shed[1]) / 2 * B - L.ladder / 2 * Math.sqrt(1 - b * b)) < 1.3 && b > .3 ? .3 : 1, step = dt * slow * Math.sqrt(1 - rel * rel), had = run.goals.filter(q => q.done).length, lit = run.lamps.filter(q => q.seen).length, fired = run.bangs.filter(q => q.tau != null).length;
    if (demo && !over) { if (demo.wait > 0) demo.wait -= dt; else going = true; while (demo.i < demo.q.length - 1 && run.s >= demo.q[demo.i][0]) demo.i++; setLever(demo.q[demo.i][1]); if (L.toss && run.t >= L.toss) run.throw(); }
    if (over) { after += dt; if (after > .15 && run.halt == null && run.path) run.stop(); if (after < 6) run.step(step); }
    else if (going || run.started) {
      run.lever = going ? lever : 0; run.step(step); if (going && !run.path) { going = false; if (run.status === 'ride') refresh(); world.path(null); }
      if (Math.floor(run.tau) > beat[0]) { beat[0] = Math.floor(run.tau); tone(1500, 0, .04, 'square', .035); } if (Math.floor(run.t) > beat[1]) { beat[1] = Math.floor(run.t); tone(420, 0, .06, 'triangle', .06); }
      if (run.goals.filter(q => q.done).length > had && run.status === 'ride') bell(); if (run.lamps.filter(q => q.seen).length > lit) tone(880, 0, .2); if (run.bangs.filter(q => q.tau != null).length > fired) { tone(70, .35, .5, 'square', .14); tone(110, .37, .3, 'sawtooth', .08); }
      if (run.status !== 'ride') { if (!snapped) { snapped = { tau: run.tau, t: run.t, road: run.road, gone: run.gone }; wait = L.bangs ? 2.2 : L.throw ? 1.4 : .35; } else if ((wait -= dt) < 0) finish(); } else if (L.throw) $('throw').disabled = !run.started || !!run.thrown || !!demo;
    }
    if (!run.path) world.path(null);
    camera(dt);
  }
  blow(over && after > 1 ? 0 : run.phi);
}
function paint(now) { if (still()) return; world.draw(run, k, c, span[0], span[1]); overlay(now); board(); }

/* ---------- Hands ---------- */
{ const fingers = new Map(); let from, drag, pinch;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.addEventListener('pointerdown', e => { wake(); fingers.set(e.pointerId, at(e)); try { cv.setPointerCapture(e.pointerId); } catch {} if (fingers.size === 1) { from = at(e); drag = false; } else { drag = true; pinch = gap() * zoom; } });
  cv.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const p = at(e), q = fingers.get(e.pointerId); fingers.set(e.pointerId, p); if (fingers.size === 2) { zoom = clampp(pinch / Math.max(20, gap()), .5, 2.5); return; } if (!drag && Math.hypot(p[0] - from[0], p[1] - from[1]) > 12) drag = true; if (drag && !moving() && !over) { const u = world.unit(); for (const [i, s] of [[0, 1], [1, .85]]) { const d = (p[i] - q[i]) / u / s; pan[i] = clampp(pan[i] - d, -40, 40); c[i] -= d; } } });
  const up = e => { if (!fingers.delete(e.pointerId) || drag || e.type === 'pointercancel' || fingers.size) return; const [x, y] = from, s = spots.find(q => Math.hypot(q.x - x, q.y - y) < 32); tap(s ? s.at : snap(...world.pick(x, y))); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); zoom = clampp(zoom * Math.exp(e.deltaY * .001), .5, 2.5); }, { passive: false }); }
const flip = () => { view = 1 - view; refresh(); }, toss = () => { if (demo || over) return; run.throw(); if (run.thrown) { tone(300, 0, .15, 'triangle'); tone(600, .05, .2, 'triangle'); refresh(); } };
$('ride').addEventListener('click', () => { pan = [0, 0]; ride(); }); $('who').addEventListener('click', flip); $('throw').addEventListener('click', toss); $('reset').addEventListener('click', () => start(save.at));
$('hint').addEventListener('click', () => { wake(); if (hinted && L.sol.length) return show(); hinted = 1; if (over) start(save.at, plan); else say(L.hint); refresh(); });
$('redo').addEventListener('click', () => start(save.at)); $('next').addEventListener('click', () => over === 'won' ? start(save.at + 1) : start(save.at, plan));
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); bell(); } });
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('levelsB').addEventListener('click', () => { $('list').innerHTML = CHAPTERS.map((n, i) => `<h3>${n}</h3>` + LEVELS.map((l, j) => l.c === i ? `<button data-n="${j}" ${j === save.at ? 'aria-current="true"' : ''}><span>${j + 1}</span><span>${l.t}</span>${save.done[j] ? `<em class="${save.done[j] > 1 ? 'best' : ''}">${save.done[j] > 1 ? 'Express' : 'Delivered'}</em>` : ''}</button>` : '').join('')).join(''); $('levels').showModal(); });
$('list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } });
$('helpB').addEventListener('click', () => $('help').showModal());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.className === 'close') d.close(); }));
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const q = e.key.toLowerCase(), hot = e.target.tagName === 'BUTTON' || e.target.tagName === 'A';
  if (q === 'arrowleft' || q === 'arrowright') { e.preventDefault(); if (!demo) setLever(lever + (q === 'arrowright' ? .03 : -.03)); } else if (q === ' ' && !hot) { e.preventDefault(); if (!e.repeat) { pan = [0, 0]; ride(); } } else if (e.repeat) return; else if (q === 'v') flip(); else if (q === 't') toss(); else if (q === 'r') start(save.at);
});
addEventListener('visibilitychange', () => { if (document.hidden) blow(0); });

if (world) { sound(); setLever(lever); new ResizeObserver(size).observe(cv); start(save.at); size();
  if (location.hash !== '#test') requestAnimationFrame(tick); // a test moves the clock by hand
  else window.game = { go(s) { for (let i = 0; i < s * 60; i++) advance(before += 1 / 60, 1 / 60); size(); paint(before); }, start, tap, ride, setLever, flip, toss, show, get run() { return run; }, get over() { return over; }, world }; }
