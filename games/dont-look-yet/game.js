'use strict';
{
const $ = id => document.getElementById(id), { C, TAU } = View, { Wave, DT } = Quantum;
const G = $('garden'), cvG = $('ground'), cvW = $('wave'), cvT = $('top'), g = cvT.getContext('2d'), ch = $('chart').getContext('2d');
let paintWave = View.painter(cvW);
cvW.addEventListener('webglcontextlost', e => e.preventDefault());
cvW.addEventListener('webglcontextrestored', () => { paintWave = View.painter(cvW); dirty = true; });

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('dont-look-yet') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('dont-look-yet', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function tone(f, at = 0, len = .3, type = 'triangle', vol = .14, to = f) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .012); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}

/* ---------- The level ---------- */
let L, w, set, pos, looks, mode, marks, curve, old, seen, shown, hinted, auto, tool, toast, dirty = true, light, owed = 0, clock = 0, chance = 0, drag = null;
const inside = (rs, p) => p && rs.some(r => p[0] >= r[0] && p[0] < r[0] + r[2] && p[1] >= r[1] && p[1] < r[1] + r[3]);
const aims = () => !L.still && !L.fixed, small = () => (L.W === 90 ? 2 : 1);
const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.8 -3.3L9.2 -2.7L4.4 1.7L5.8 8.2L0 4.9L-5.8 8.2L-4.4 1.7L-9.2 -2.7L-2.8 -3.3Z" fill="${i < n ? '#ffd45c' : 'none'}" stroke="${i < n ? '#a86a00' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .45}"/>`).join('') + '</svg>';

function start(n) {
  save.at = Math.max(0, Math.min(LEVELS.length - 1, n | 0)); keep(); L = LEVELS[save.at];
  set = { angle: -Math.PI / 2, speed: L.fixed || L.speed || 0, size: L.size || 10, slide: L.slide ? L.slide.at : 0, watch: false, colour: L.colour, force: L.force };
  marks = []; old = null; hinted = 0; auto = null; tool = 'throw'; toast = null; drag = null;
  if (L.free) try { const p = localStorage.getItem('dont-look-yet-garden'); if (p) [...p].forEach((c, i) => { if (i < L.paint.length) L.paint[i] = +c; }); } catch {}
  document.body.classList.toggle('free', !!L.free); begin(); knobs(); layout();
}
function begin() { pos = L.start; looks = L.looks || 1; ready(); }
function ready() { mode = 'ready'; seen = null; shown = null; curve = []; owed = 0; rebuild(); text(); }
function rebuild() {
  w = new Wave(pos ? { ...L, start: pos } : L, { ...set, gates: undefined, ...(L.gates ? { gates: L.gates.map(q => q.open) } : { gates: [] }) });
  light = L.colours ? w.light = { on: false, force: set.force, colour: set.colour, phase: 0 } : null; chance = w.chance(); dirty = true;
}
const title = t => { $('name').innerHTML = `<span>${t}</span>` + (L.free ? '' : starRow(save.stars[save.at] || 0)); };
const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const label = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };

function text() {
  const run = mode === 'run', n = save.at + 1;
  $('msg').hidden = run; $('live').hidden = !run; 
  if (mode === 'ready') { title(`${L.free ? '' : n + '. '}${L.t}`); say(auto ? 'Watch the throw, and when it looks.' : hinted ? L.hint : pos !== L.start && L.hop ? `Found here. ${looks} ${looks > 1 ? 'looks' : 'look'} left. Aim and throw again from this spot.` : L.say); }
  if (run) { title(L.t); $('nowL').textContent = L.free ? '' : { rung: `chance it is on step ${L.rung + 1}`, free: 'chance it is free' }[L.goal] || (L.many ? 'of those in that row land on a blanket' : L.peek ? 'chance it is home' : L.gates ? 'chance it is in the blanket room' : 'chance it is on the blanket'); if (L.free) $('live').hidden = true; }
  const M = $('main'), S = $('side'); M.disabled = false; S.hidden = true;
  if (mode === 'ready') { const no = aims() && set.speed < .04; label('main', no ? 'Drag to aim' : 'Go'); M.disabled = no || !!auto; if (L.owl) { S.hidden = false; label('side', set.watch ? 'Let the owl sleep' : 'Wake the owl'); } }
  if (run) {
    label('main', L.peek ? 'Peek' : L.bell ? 'Wait for it' : L.many ? 'Look at 100 rabbits' : 'Look'); M.disabled = !!auto || L.bell && !L.peek;
    if (L.gates) { S.hidden = false; label('side', w.set.gates[0] ? 'Shut the gate' : 'Open the gate'); }
  }
  if (mode === 'seen') {
    S.hidden = !!L.many || L.goal === 'rung' || L.goal === 'free' || !!L.peek || shown === 'many';
    label('side', 'Look 100 times'); const last = save.at === LEVELS.length - 1;
    label('main', seen.next ? 'Throw again' : seen.auto ? 'Now you' : seen.hit && !L.free ? (last ? 'Levels' : 'Next level') : 'Try again'); if (seen.next) S.hidden = true;
    M.disabled = !!seen.next || !!L.many && clock - seen.t0 < 2.6;
  }
  $('side').disabled = !!auto && mode !== 'seen'; $('hint').disabled = !!L.free || !!auto; label('hint', hinted ? 'Show me' : 'Hint');
}
function go() {
  if (aims() && set.speed < .04) return; rebuild(); mode = 'run'; curve = [[0, chance]]; if (light) light.on = true; toast = null;
  tone(220, 0, .35, 'sine', .2, 520); text();
}
const pct = v => Math.round(v * 100);
function look() {
  if (mode !== 'run') return; chance = w.chance(); const c = chance; old = curve; let p, hit;
  p = w.find();
  if (L.goal === 'rung') hit = Math.random() < c;
  else if (L.goal === 'free') hit = !p || Math.hypot(p[0] - L.atom[0], p[1] - L.atom[1]) > L.atom[2] * 2.2;
  else hit = !L.free && inside(L.nest, p);
  mode = 'seen'; shown = null; seen = { p, hit, c, t0: clock, at: w.t, auto: !!auto }; if (light) light.on = false;
  if (L.many) { crowd(); seen.count = marks.filter(m => m.hit && m.t0).length; seen.hit = hit = seen.count >= L.many; seen.p = null; }
  else if (p) marks.push({ p, hit });
  tone(900, 0, .12, 'square', .06, 1500);
  if (!hit && L.hop && looks > 1 && !L.many && p) { looks--; pos = p; seen.next = clock + (auto ? 1.1 : .9); } else looks = 0;
  if (L.many) setTimeout(verdict, 2600); else { if (hit) [523, 659, 784, 1047].forEach((f, i) => tone(f, .18 + i * .1, .5)); else tone(300, .18, .4, 'triangle', .14, 170); verdict(); }
  if (seen.auto && !seen.next) auto = null; text();
}
function verdict() {
  if (mode !== 'seen') return; const { hit, c, p, count } = seen, miss = 100 - pct(c);
  if (seen.next) { title('Found it'); say('Not there yet, but now you know where it is.'); return; }
  if (L.free) { title('There it is'); say('Change the garden or the throw, and try again.'); return; }
  const s = c >= L.star ? 3 : c >= L.star * .75 ? 2 : 1;
  if (hit && !seen.auto) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, s); keep(); }
  if (L.many) { if (hit) [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .5)); else tone(300, 0, .4, 'triangle', .14, 170); }
  if (hit) { $('name').innerHTML = `<span>${seen.auto ? 'That is how' : L.many ? `${count} of 100!` : ['', 'Lucky!', 'Found it!', 'Found it!'][s]}</span>` + (seen.auto ? '' : starRow(s)); say(L.fact + (s < 3 && !seen.auto ? ` You had a chance of ${pct(c)}%. Three stars need ${pct(L.star)}%.` : '')); }
  else if (L.many) { title(`${count} of 100`); say(`You need ${L.many}. Change something and send them again.`); }
  else { title(!p ? 'It ran into the woods' : L.goal === 'rung' ? 'Not on that step' : L.goal === 'free' ? 'Still in the atom' : 'Not there!'); say(L.looks && pos !== L.start ? 'That was your last look. Start again from the beginning.' : pct(c) >= 40 ? `Bad luck. Your chance was ${pct(c)}%, so this happens ${miss} times in 100. Try the same again.` : `Your chance was only ${pct(c)}%. ${L.bell ? '' : 'The chart shows when it was highest.'}`); }
  text();
}
function crowd() { // the same throw a hundred times
  marks = []; for (let i = 0, tries = 0; i < 100 && tries < 4000; tries++) { const p = w.find(); if (!p && L.past || L.past && !inside([L.past], p)) continue; if (p) marks.push({ p, hit: !L.free && inside(L.nest || [], p), t0: clock + .3 + i * .022 }); i++; }
  for (let i = 0; i < 12; i++) tone(500 + Math.random() * 700, .3 + i * .18, .08, 'triangle', .06);
}
function hundred() {
  crowd(); shown = 'many'; const n = marks.filter(m => m.hit).length; title(L.free ? '100 rabbits' : `${n} of 100`);
  say(L.free ? 'A hundred rabbits, all thrown the same way.' : `The same throw a hundred times: ${n} on the blanket, and the wave said ${pct(seen.c)}. One look is luck, a hundred looks show the wave.`); text();
}
function peek() { const yes = w.peek(L.peek); toast = { t: yes ? 'Still home' : 'It is next door!', t0: clock, room: yes }; tone(yes ? 880 : 300, 0, .15, 'triangle', .12); }
function press() {
  wake();
  if (mode === 'ready') return go();
  if (mode === 'run') return L.peek ? peek() : L.bell ? null : look();
  if (seen.next) return;
  if (seen.hit && !L.free && !seen.auto) return save.at === LEVELS.length - 1 ? list() : start(save.at + 1);
  if (L.many) marks = []; else if (shown === 'many') marks = []; begin();
}
function side() {
  wake(); if (mode === 'seen') return hundred();
  if (L.owl && mode === 'ready') { set.watch = !set.watch; tone(set.watch ? 330 : 220, 0, .3, 'sine', .2); tone(set.watch ? 330 : 200, .3, .4, 'sine', .2); rebuild(); text(); }
  if (L.gates && mode === 'run') { w.gate(0, !w.set.gates[0]); tone(150, 0, .15, 'square', .08); text(); }
}

/* ---------- Showing the stored solution ---------- */
function showMe() { start(save.at); hinted = 1; const q = L.sol; auto = { q, wait: 1.1, peeks: 1, via: q.via ? [...q.via] : [[150, 34]] }; aimAuto(); say('Watch the throw, and when it looks.'); }
function aimAuto() {
  const q = auto.q; for (const k of ['angle', 'speed', 'size', 'slide', 'watch', 'colour', 'force']) if (q[k] != null) set[k] = q[k];
  if (q.hop) {
    const v = auto.via; if (v.length === 3 && pos[1] < 120) v.shift(); if (v.length === 2 && pos[1] < 62) v.shift();
    const dx = v[0][0] - pos[0], dy = v[0][1] - pos[1], d = Math.hypot(dx, dy); set.angle = Math.atan2(dy, dx); set.speed = L.max; auto.at = (q.via ? d : d / Math.max(1, looks - 1)) / L.max * 1.02;
  } else auto.at = q.at;
  knobs(); rebuild(); text(); auto.wait = 1.1;
}
function autoFrame(dt) {
  if (mode === 'ready') { auto.wait -= dt; if (auto.wait < 0) go(); return; }
  if (mode !== 'run') return; const q = auto.q;
  if (q.gate && w.t >= q.gate && w.set.gates[0]) { w.gate(0, false); text(); }
  if (q.then && w.t >= q.then[0]) { set.colour = light.colour = q.then[1]; const s = $('knobs').querySelector('[data-k=colour]'); if (s) { s.value = set.colour; tint(); } }
  if (q.peeks && auto.peeks <= q.peeks && w.t >= auto.peeks * q.at / (q.peeks + 1)) { auto.peeks++; peek(); }
  if (w.t >= auto.at && !L.bell) look();
}

/* ---------- Sliders ---------- */
const hue = c => { const [a, b] = L.colours; return Math.max(0, Math.min(1, (c - a) / (b - a))) * 275; };
function knobs() {
  const k = [], s = (key, name, [a, b], step) => k.push(`<label><span>${name}</span><input type="range" data-k="${key}" min="${a}" max="${b}" step="${step}" value="${set[key]}"></label>`);
  if (L.sizes) s('size', 'Tight or loose', L.sizes, .5);
  if (L.slide) s('slide', 'Upper hedge', [L.slide.from, L.slide.to], 1);
  if (L.colours) s('colour', 'Colour', L.colours, .0001);
  if (L.forces) s('force', 'Brightness', L.forces, .0001);
  if (L.free) k.push('<div class="seg">' + [['throw', 'Throw'], ['1', 'Hedge'], ['2', 'Thin hedge'], ['0', 'Erase']].map(([v, n]) => `<button data-tool="${v}" aria-pressed="${tool === v}">${n}</button>`).join('') + '</div>');
  $('knobs').innerHTML = k.join(''); tint();
}
function tint() { const c = $('knobs').querySelector('[data-k=colour]'); if (!c) return; c.style.setProperty('--track', `linear-gradient(90deg, ${[0, 45, 90, 135, 180, 225, 275].map(h => `hsl(${h} 85% 52%)`).join()})`); c.style.setProperty('--thumb', `hsl(${hue(set.colour)} 85% 45%)`); }
$('knobs').addEventListener('input', e => {
  const k = e.target.dataset.k; if (!k) return; wake(); set[k] = +e.target.value; if (k === 'colour') tint();
  if (mode === 'run' && light) { light.colour = set.colour; light.force = set.force; }
  else { if (mode === 'seen') { if (seen.next) return; begin(); } else { rebuild(); text(); } }
});
$('knobs').addEventListener('click', e => { const t = e.target.dataset.tool; if (t != null) { tool = t; knobs(); } });

/* ---------- The picture ---------- */
let brush, W = 0, H = 0, dpr = 1, f = { x: 0, y: 0, k: 1, u: 1 }, plants;
function layout() {
  const r = G.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H || !L) return; dpr = Math.min(2.5, window.devicePixelRatio || 1);
  for (const c of [cvG, cvT]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const q = Math.min(dpr, 2); cvW.width = Math.round(W * q); cvW.height = Math.round(H * q);
  const k = Math.min((W - 12) / 180, (H - 12) / 200); f = { k, x: (W - 180 * k) / 2, y: (H - 200 * k) / 2, u: small() };
  const b = cvG.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); View.ground(b, L, f, W, H);
  const c = $('chart'), z = c.getBoundingClientRect(); c.width = z.width * dpr; c.height = z.height * dpr;
  plant(); dirty = true;
}
function plant() { // hedges do not change while the wave runs, so they are drawn once
  plants = document.createElement('canvas'); plants.width = cvT.width; plants.height = cvT.height; const b = plants.getContext('2d'); b.scale(dpr, dpr); b.translate(f.x, f.y); b.scale(f.k, f.k);
  const big = r => r.slice(0, 4).map(v => v * f.u);
  b.save(); b.beginPath(); b.roundRect(-1.5, -1.5, 183, 203, 6); b.clip();
  (L.thin || []).forEach((r, i) => View.sprigs(b, big(r), i)); (L.hedges || []).forEach((r, i) => View.hedge(b, big(r), i));
  if (L.paint) L.paint.forEach((v, i) => { if (v) (v === 1 ? View.hedge : View.sprigs)(b, [i % 36 * 5, (i / 36 | 0) * 5, 5, 5], i); });
  b.restore(); b.strokeStyle = C.night; b.lineWidth = 2; b.beginPath(); b.roundRect(0, 0, 180, 200, 5); b.stroke();
}
const P = p => [p[0] * f.u, p[1] * f.u];
function pill(t, x, y, c = C.ink, bg = C.cream, size = 7.5) { g.font = `700 ${size}px Figtree, sans-serif`; const q = g.measureText(t).width / 2 + 4; x = Math.max(q + 2, Math.min(178 - q, x)); g.fillStyle = bg; g.beginPath(); g.roundRect(x - q, y - size * .75, q * 2, size * 1.5, 4); g.fill(); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + .3); }
function arrow(x, y, a, len) {
  g.save(); g.translate(x, y); g.rotate(a); const s = 13;
  for (const [c, l] of [[C.cream, 7], [C.pink, 3.6]]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(s, 0); g.lineTo(s + len, 0); g.stroke(); g.lineWidth = l - 2.4; g.beginPath(); g.moveTo(s + len + 7, 0); g.lineTo(s + len - 1, -5.5); g.lineTo(s + len - 1, 5.5); g.closePath(); g.fill(); g.stroke(); }
  g.restore();
}
function mini(x, y, hit, s = 1) { // a small mark where a rabbit was found
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = .7; g.strokeStyle = '#6d1238'; const c = hit ? C.straw : '#fff';
  for (const m of [-1, 1]) { View.oval(g, m * 1, -2.6, .75, 1.9, m * .2, c); g.stroke(); } View.disc(g, 0, 0, 2.1, c); g.stroke(); g.restore();
}
function ladder(now) {
  const E = w.steps.energy, r = w.rungs(), free = L.goal === 'free', lo = E[0] - .012, hi = free ? E[0] + .165 : .02, x = 128, y = 14, a = 46, h = 150, Y = e => y + h - (Math.max(lo, Math.min(hi, e)) - lo) / (hi - lo) * h;
  g.fillStyle = '#fff6dff0'; g.beginPath(); g.roundRect(x, y - 5, a, h + 10, 6); g.fill();
  g.fillStyle = free ? '#ffd45c99' : '#a9dc9a88'; g.beginPath(); g.roundRect(x + 3, y - 2, a - 6, Y(0) - y + 2, 4); g.fill();
  g.font = '700 7px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.ink; g.fillText('free', x + a / 2, free ? y + 5 : Y(0) - 5.5);
  const shown = free ? [0] : [0, 1, 2]; let from = 0;
  for (const i of shown) {
    const e = Y(E[i]); if (r[i] > .5) from = i; g.fillStyle = '#f0c9c4'; g.beginPath(); g.roundRect(x + 13, e - 2.6, a - 17, 5.2, 2.6); g.fill();
    g.fillStyle = C.pink; g.beginPath(); g.roundRect(x + 13, e - 2.6, Math.max(0, (a - 17) * Math.min(1, r[i])), 5.2, 2.6); g.fill();
    g.fillStyle = C.ink; g.fillText(i + 1, x + 7.5, e + .3); if (i === L.rung) { g.strokeStyle = '#b57a00'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x + 11.5, e - 4.2, a - 14, 8.4, 4); g.stroke(); }
  }
  const y0 = Y(E[from]) - 2, y1 = Math.min(y0 - 5, Y(E[from] + set.colour)), ax = x + 30, c = `hsl(${hue(set.colour)} 85% 45%)`; // the light as an arrow
  for (const [q, l] of [['#fff', 5], [c, 2.8]]) { g.strokeStyle = g.fillStyle = q; g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(ax, y0); g.lineTo(ax, y1 + 5); g.stroke(); g.lineWidth = l - 1.8; g.beginPath(); g.moveTo(ax, y1); g.lineTo(ax - 4, y1 + 6); g.lineTo(ax + 4, y1 + 6); g.closePath(); g.fill(); g.stroke(); }
}
function beam(now) { // the light that shakes the atom
  const c = hue(set.colour), on = mode === 'run', b = L.forces ? set.force / L.forces[1] : .8, len = 34 - c / 275 * 22; if (b < .02) return;
  g.save(); g.beginPath(); g.rect(0, 0, 124, 200); g.clip(); g.strokeStyle = `hsl(${c} 90% ${c > 40 && c < 190 ? 42 : 55}%)`; g.lineWidth = 1.5 + 2 * b; g.lineCap = 'round'; g.globalAlpha = on ? .85 : .4;
  for (const y of [22, 48, 152, 178]) { g.beginPath(); for (let x = 12; x <= 122; x += 1.5) { const v = y + (3 + 3 * b) * Math.sin((x - (on ? now * 45 : 0)) / len * TAU); x === 12 ? g.moveTo(x, v) : g.lineTo(x, v); } g.stroke(); }
  g.restore();
}
function gateArt([x, y, a, h], open) {
  g.save(); g.lineWidth = 1; g.strokeStyle = '#6b4218'; const post = px => { g.fillStyle = '#c98b45'; g.beginPath(); g.roundRect(px - 2, y - 2, 4, h + 4, 1.5); g.fill(); g.stroke(); };
  const leaf = (s, px) => { g.save(); g.translate(px, y + h / 2); g.rotate(open ? s * 1.25 : 0); g.fillStyle = '#e2a75c'; g.beginPath(); g.roundRect(s > 0 ? 0 : -a / 2, -2.4, a / 2, 4.8, 1); g.fill(); g.stroke(); for (let i = 3; i < a / 2; i += 5) { g.beginPath(); g.moveTo(s * i, -2.4); g.lineTo(s * i, 2.4); g.stroke(); } g.restore(); };
  leaf(1, x); leaf(-1, x + a); post(x); post(x + a); g.restore();
}
function draw(now) {
  if (!W || !H) return;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cvT.width, cvT.height); g.drawImage(plants, 0, 0); g.setTransform(dpr * f.k, 0, 0, dpr * f.k, dpr * f.x, dpr * f.y);
  if (L.slide) { const r = L.slide.r; View.sprigs(g, [r[0], Math.round(set.slide), r[2], r[3]], 4); const y = Math.round(set.slide) + 2; for (const s of [-1, 1]) { const x = s < 0 ? 50 : 130; View.disc(g, x, y, 8, C.cream); g.strokeStyle = C.pink; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 2.6, y - 2); g.lineTo(x, y - 5); g.lineTo(x + 2.6, y - 2); g.moveTo(x - 2.6, y + 2); g.lineTo(x, y + 5); g.lineTo(x + 2.6, y + 2); g.stroke(); } }
  (L.gates || []).forEach((q, i) => gateArt(q.r, w.set.gates[i]));
  if (L.colours) { beam(now); ladder(now); }
  if (L.owl) { const [x, y] = L.owl.at; if (set.watch && mode !== 'seen') { g.fillStyle = '#ffe88a55'; g.beginPath(); g.moveTo(x - 4, y - 8); g.lineTo(100, 104); g.lineTo(100, 124); g.closePath(); g.fill(); } View.owl(g, x + 6, y, 1.15, set.watch); }
  for (const m of marks) { if (seen && m === marks[marks.length - 1] && !m.t0 && mode === 'seen') continue; const [x, y] = P(m.p); if (!m.t0) mini(x, y, m.hit, 1.1); else if (clock > m.t0) { const k = Math.min(1, (clock - m.t0) * 6); mini(x, y - 10 * (1 - k), m.hit, 1); } }
  const home = w.start;
  if (mode === 'ready') {
    let [x, y] = P(home); if (L.atom) y += 2;
    View.rabbit(g, x, y, 1.15, { shut: !drag });
    if (aims() && set.speed >= .04) { arrow(x, y, set.angle, 4 + set.speed / L.max * 42); if (drag) pill(`${pct(set.speed / L.max)}%`, x + (x > 90 ? -28 : 28), y - 4); }
    else if (aims() && !L.way) { const k = (now % 2) / 2, d = 20 + 34 * k; g.globalAlpha = Math.min(1, 3 * (1 - k)); arrow(x, y, -Math.PI / 2 + (save.at ? 0 : 0), d - 13); g.globalAlpha = 1; }
  }
  if (mode === 'seen') {
    const t = now - seen.t0;
    if (seen.p && shown !== 'many') {
      const [x, y] = P(seen.p);
      if (t < .3) { g.strokeStyle = '#fff'; for (const m of [1, .6]) { g.lineWidth = 3 * m; g.beginPath(); g.arc(x, y, 110 * m * (1 - t / .3) ** 2 + 4, 0, TAU); g.stroke(); } }
      if (t > .16) { const q = Math.min(1, (t - .16) / .5), s = 1.45 * Math.max(.65, Math.min(1, (y + f.y / f.k) / 27)) * (1 + .5 * Math.exp(-5 * q) * Math.sin(q * 14)); if (seen.hit && t > .3) { g.save(); g.translate(x, y); g.rotate(now * .5); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); View.oval(g, 0, -20 - 1.5 * Math.sin(now * 5), 1.5, 4, 0, C.straw); } g.restore(); } View.rabbit(g, x, y, s, { up: Math.max(seen.hit ? .25 : 0, 1.2 - t * 1.1) }); }
    }
  }
  if (toast) { const t = now - toast.t0; if (t > .7) toast = null; else { const r = toast.room ? L.peek : L.nest && [14, 12, 62, 37], x = (r[0] + r[2] / 2) * f.u, y = (r[1] + r[3] / 2) * f.u + 4; g.globalAlpha = Math.min(1, (0.7 - t) * 4); View.rabbit(g, x, y, 1.3, { up: .6 }); pill(toast.t, x, y - 27, '#fff', toast.room ? C.night : C.pink, 9); g.globalAlpha = 1; } }
}
function chart() {
  const c = ch.canvas, a = c.width / dpr, h = c.height / dpr; ch.setTransform(dpr, 0, 0, dpr, 0, 0); ch.clearRect(0, 0, a, h); if (L.free) return;
  const top = Math.min(1.04, L.star * 1.45), X = t => 4 + t / L.T * (a - 8), Y = v => h - 3 - Math.min(1, v / top) * (h - 8);
  const line = (q, close) => { ch.beginPath(); q.forEach(([t, v], i) => i ? ch.lineTo(X(t), Y(v)) : ch.moveTo(X(t), Y(v))); if (close && q.length) { ch.lineTo(X(q.at(-1)[0]), h); ch.lineTo(X(q[0][0]), h); ch.closePath(); } };
  if (old && old !== curve) { line(old); ch.strokeStyle = '#b9707f'; ch.lineWidth = 2; ch.stroke(); const e = old.at(-1); ch.beginPath(); ch.arc(X(e[0]), Y(e[1]), 3.5, 0, TAU); ch.fillStyle = '#b9707f'; ch.fill(); }
  line(curve, true); ch.fillStyle = '#c9125f55'; ch.fill(); line(curve); ch.strokeStyle = C.pink; ch.lineWidth = 3; ch.lineJoin = 'round'; ch.stroke();
  ch.setLineDash([5, 5]); ch.strokeStyle = '#8a5200'; ch.lineWidth = 1.5; ch.beginPath(); ch.moveTo(0, Y(L.star)); ch.lineTo(a, Y(L.star)); ch.stroke(); ch.setLineDash([]);
  if (curve.length) { const e = curve.at(-1); ch.beginPath(); ch.arc(X(e[0]), Y(e[1]), 5, 0, TAU); ch.fillStyle = C.pink; ch.fill(); }
}

/* ---------- Clockwork ---------- */
let before = 0;
function frame(t) {
  const now = t / 1000, dt = Math.min(.05, now - before || .016); before = now;
  if (!document.querySelector('dialog[open]')) {
    clock += dt;
    if (auto) autoFrame(dt);
    if (mode === 'run') {
      owed = Math.min(50, owed + dt * (L.rate || 130) / DT); while (owed >= 1 && w.t < L.T) { w.step(); owed--; }
      if (!L.free) { chance = w.chance(); curve.push([w.t, chance]); label('now', pct(Math.min(1, chance)) + '%'); }
      dirty = true; if (w.t >= L.T) { if (L.bell) { tone(1568, 0, 1.2, 'sine', .2); tone(2093, .02, 1, 'sine', .1); } look(); }
    }
    if (mode === 'seen' && seen.next && clock > seen.next) { ready(); if (auto) aimAuto(); }
    if (mode === 'seen' && L.many && $('main').disabled && clock - seen.t0 > 2.6) text();
  }
  const fade = mode === 'seen' ? Math.max(shown === 'many' || L.many ? .45 : 0, 1 - (clock - seen.t0) / .3) : 1;
  if (dirty || mode === 'seen' && clock - seen.t0 < 1 || shown) { if (paintWave) paintWave(w, f, W, H, fade, dt); dirty = false; }
  draw(clock); chart(); requestAnimationFrame(frame);
}

/* ---------- Hands ---------- */
const spot = e => { const r = cvT.getBoundingClientRect(); return [(e.clientX - r.left - f.x) / f.k, (e.clientY - r.top - f.y) / f.k]; };
function aim([x, y]) {
  const dx = x - w.start[0], dy = y - w.start[1], d = Math.hypot(dx, dy);
  if (L.way) set.speed = Math.max(L.min || 0, Math.min(L.max, (Math.max(0, -dy) - 16) / 44 * L.max));
  else { if (d < 9) set.speed = 0; else { set.angle = Math.atan2(dy, dx); set.speed = Math.max(.04, Math.min(L.max, (d - 14) / 44 * L.max)); } }
  rebuild(); text();
}
function dab([x, y]) {
  const a = Math.floor(x / 5), b = Math.floor(y / 5); if (a < 0 || b < 0 || a > 35 || b > 39) return; const i = b * 36 + a, v = +tool; if (L.paint[i] === v) return;
  if (v && mode === 'ready' && Math.hypot(a * 5 + 2.5 - w.start[0], b * 5 + 2.5 - w.start[1]) < 12) return;
  L.paint[i] = v; if (mode === 'seen') begin(); else { w.build(); w.mask(); w.norm(); } plant(); dirty = true; try { localStorage.setItem('dont-look-yet-garden', L.paint.join('')); } catch {}
}
cvT.addEventListener('pointerdown', e => {
  if (e.button || auto) return; wake(); const p = spot(e);
  if (L.free && tool !== 'throw') { drag = 'paint'; brush = p; dab(p); }
  else if (L.gates && mode === 'run' && inside([[L.gates[0].r[0] - 8, L.gates[0].r[1] - 14, L.gates[0].r[2] + 16, 40]], p)) return side();
  else if (L.owl && mode === 'ready' && Math.hypot(p[0] - L.owl.at[0] - 6, p[1] - L.owl.at[1]) < 20) return side();
  else if (mode === 'run' || seen && seen.next) return;
  else {
    if (mode === 'seen') { if (L.many && clock - seen.t0 < 2.6) return; if (L.many || shown === 'many') marks = []; begin(); }
    if (L.slide && Math.abs(p[1] - set.slide - 2) < 14) drag = 'slide'; else if (aims()) drag = 'aim'; else return;
  }
  try { cvT.setPointerCapture(e.pointerId); } catch {} if (drag === 'aim') drag = { p };
});
cvT.addEventListener('pointermove', e => {
  if (!drag) return; const p = spot(e);
  if (drag === 'paint') { const n = Math.ceil(Math.hypot(p[0] - brush[0], p[1] - brush[1]) / 3) || 1, a = brush; for (let i = 1; i <= n; i++) dab([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n]); brush = p; }
  else if (drag === 'slide') { set.slide = Math.max(L.slide.from, Math.min(L.slide.to, Math.round(p[1] - 2))); const s = $('knobs').querySelector('[data-k=slide]'); if (s) s.value = set.slide; rebuild(); }
  else if (drag.on || Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 3) { drag.on = true; aim(p); }
});
for (const n of ['pointerup', 'pointercancel']) cvT.addEventListener(n, () => { drag = null; });
cvT.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) return;
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!$('main').disabled) press(); return; }
  if (!e.key.startsWith('Arrow') || auto || mode === 'run' || seen && seen.next) return; e.preventDefault(); if (!aims()) return;
  if (mode === 'seen') { if (shown === 'many' || L.many) marks = []; begin(); }
  if (e.key === 'ArrowUp') set.speed = Math.min(L.max, set.speed + L.max / 25); if (e.key === 'ArrowDown') set.speed = Math.max(L.min || 0, set.speed - L.max / 25);
  if (!L.way) { if (e.key === 'ArrowLeft') set.angle -= .035; if (e.key === 'ArrowRight') set.angle += .035; } rebuild(); text();
});
$('main').addEventListener('click', press); $('side').addEventListener('click', side);
$('reset').addEventListener('click', () => { if (L.free) { L.paint.fill(0); try { localStorage.removeItem('dont-look-yet-garden'); } catch {} } const h = hinted; start(save.at); hinted = h; text(); });
$('hint').addEventListener('click', () => { wake(); if (hinted) return showMe(); hinted = 1; if (mode === 'seen' && !seen.next) begin(); text(); });
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); tone(660); } });
function list() {
  $('list').innerHTML = CHAPTERS.map((n, c) => `<h3>${n}</h3>` + LEVELS.map((l, i) => l.c === c ? `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${l.free ? '' : i + 1}</span><span>${l.t}</span>${l.free ? '' : starRow(save.stars[i] || 0)}</button>` : '').join('')).join('');
  $('levels').showModal();
}
$('levelsB').addEventListener('click', list);
$('list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } });
$('helpB').addEventListener('click', () => $('help').showModal());
document.querySelectorAll('.close').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
new ResizeObserver(layout).observe(G);
sound(); start(save.at); if (!paintWave) say('This game needs WebGL 2, which this browser does not have.');
requestAnimationFrame(frame);
}
