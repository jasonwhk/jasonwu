'use strict';
{
const $ = id => document.getElementById(id), { C } = Art, { RAD } = Bent, cv = $('table'), g = cv.getContext('2d');

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, cherry: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('light-eater') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('light-eater', JSON.stringify(save)); } catch {} };

/* ---------- Sound ---------- */
let ac, beam;
function wake() {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    if (!beam) { const o = ac.createOscillator(), v = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1400; v.gain.value = 0; o.connect(f).connect(v).connect(ac.destination); o.start(); beam = { o, v }; }
  } catch {}
}
const hum = (f, vol) => { if (beam) { beam.o.frequency.setTargetAtTime(Math.max(60, Math.min(1600, f)), ac.currentTime, .03); beam.v.gain.setTargetAtTime(save.sound ? vol : 0, ac.currentTime, .05); } };
function tone(f, at = 0, len = .3, type = 'triangle', vol = .15, to = f) {
  if (!ac || !save.sound) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
const gulp = () => { tone(300, 0, .2, 'sine', .3, 90); tone(150, .19, .13, 'sine', .22, 260); };

/* ---------- The order ---------- */
let L, p, sel, run, T, state, tries, sides, ghosts, hinted, fast, chew = 0, calm = 1, clock = 0, seen, wait, tick;
const hx = () => p.hx ?? (L.hole ? L.hole[0] : 0), hy = () => p.hy ?? (L.hole ? L.hole[1] : 0), mass = () => p.m || L.m || 1;
const has = k => L.dials.some(d => d[0] === k), dial = k => L.dials.find(d => d[0] === k);
const flashesLeft = () => L.flashes - (p.taps ? p.taps.length : 0);

function start(n) {
  save.at = Math.max(0, Math.min(LEVELS.length - 1, n | 0)); keep();
  L = LEVELS[save.at]; p = {}; for (const d of L.dials) p[d[0]] = d[4];
  sel = (L.dials.find(d => d[0] !== 'hx' && d[0] !== 'hy') || [null])[0]; tries = 0; sides = new Set(); ghosts = []; hinted = 0; run = null; state = 'set'; size();
  $('name').textContent = L.t; say(L.say); extra(); panel();
}
const say = t => { $('msg').textContent = t; };
function extra(got) { $('extra').innerHTML = L.cherry && state !== 'lost' ? `${Art.CHERRY}<span>${got ? 'You got the cherry!' : (state === 'won' ? 'Still to get: ' : '') + L.cherry.t + (save.cherry[save.at] && state !== 'won' ? ' (done)' : '')}</span>` : ''; }

const LABEL = { aim: 'Direction', v: 'Speed', m: 'His weight', seat: 'From his middle', ice: 'Ice cream', egg: 'Egg', cheese: 'Cheese' };
const digits = s => String(s).includes('.') ? String(s).split('.')[1].length : 0;
function worth(k, v) {
  const d = dial(k);
  if (k === 'aim') return v.toFixed(digits(d[3])) + '°';
  if (k === 'v') return v.toFixed(Math.max(1, digits(d[3]))) + '% of light';
  if (k === 'm') return (Math.round(v * Bent.SUNS / 1000) * 1000).toLocaleString('en') + ' suns';
  return v.toFixed(2) + ' patches';
}
function panel() {
  const won = state === 'won', names = L.dials.map(d => d[0]).filter(k => k !== 'hx' && k !== 'hy');
  $('play').hidden = won; $('end').hidden = !won; if (won) $('next').textContent = save.at < LEVELS.length - 1 ? 'Next order' : 'All orders';
  const chips = $('chips'); if (names.length < 2) chips.textContent = '';
  else { if (chips.children.length !== names.length || chips.dataset.n !== String(save.at)) { chips.dataset.n = save.at; chips.innerHTML = names.map(k => `<button data-k="${k}">${{ aim: 'Direction', v: 'Speed', m: 'Weight' }[k] || LABEL[k]}</button>`).join(''); } for (const b of chips.children) b.setAttribute('aria-pressed', b.dataset.k === sel); }
  $('dial').hidden = !sel; $('wipe').disabled = !ghosts.length && !sides.size;
  $('hint').textContent = hinted ? 'Show me' : 'Hint'; $('hint').disabled = won || state === 'run' || L.free && hinted > 0;
  goText(); ruler();
}
function goText() {
  const t = state !== 'run' ? L.go : L.kind === 'fall' && flashesLeft() && !run.ways[0].over ? `Flash (${flashesLeft()} left)` : fast > 1 ? 'Stop' : 'Faster';
  if ($('go').textContent !== t) $('go').textContent = t;
}
function ruler() {
  if (!sel) return; const d = dial(sel), v = p[sel];
  $('label').textContent = LABEL[sel]; $('value').textContent = worth(sel, v); const r = $('ruler');
  r.style.setProperty('--x', (r.clientWidth / 2 - 1 - (v - d[1]) / d[3] * 6 % 60).toFixed(1) + 'px');
  r.setAttribute('aria-label', LABEL[sel]); r.setAttribute('aria-valuemin', d[1]); r.setAttribute('aria-valuemax', d[2]); r.setAttribute('aria-valuenow', v); r.setAttribute('aria-valuetext', worth(sel, v));
}
/* Change a dial. While something is still moving, this ends the try. */
function set(k, v) {
  const d = dial(k); if (!d || state === 'won') return;
  if (state !== 'set') { if (state === 'run') stop(); state = 'set'; run = null; say(L.say); extra(); panel(); }
  v = Math.max(d[1], Math.min(d[2], v)); v = +(d[1] + Math.round((v - d[1]) / d[3]) * d[3]).toFixed(4); if (v === p[k]) return;
  p[k] = v; ruler(); if (k === 'm' || k === 'hx' || k === 'hy') spread();
}

/* ---------- One try ---------- */
function go() {
  wake();
  if (state === 'run') {
    if (L.kind === 'fall' && flashesLeft() && !run.ways[0].over) return flash();
    if (fast === 1) { fast = 4; goText(); } else { if (L.free) keepWays(); stop(); state = 'set'; run = null; panel(); }
    return;
  }
  if (L.kind === 'fall') p.taps = [];
  run = play(L, p); state = 'run'; T = 0; fast = 1; wait = 0; seen = new Set(); tick = {}; tries++; say(L.say); extra(); panel();
  tone(L.kind === 'shoot' && L.spoons ? 220 : 520, 0, .12, 'triangle', .16, 700);
}
function flash() {
  p.taps = [...p.taps, T]; const old = run.ways; run = play(L, p); run.ways.forEach((w, i) => { if (old[i]) w.over = old[i].over; }); tone(1050, 0, .25, 'sine', .2); goText();
}
const stop = () => hum(200, 0);
function keepWays() { for (const w of run.ways) if (!w.sits && !w.noodle && L.kind !== 'fall') ghosts.push({ pts: w.pts, pea: w.pea, hx: hx(), hy: hy(), colour: w.colour }); ghosts = ghosts.slice(L.memory || L.free ? -8 : -4); }
function judge() {
  stop(); if (L.memory) for (const w of run.ways) if (w.hit) sides.add(Bent.side(w));
  const v = L.win(run, L, sides); keepWays();
  if (L.free) { state = 'set'; run = null; panel(); return; }
  if (v === true) {
    state = 'won'; const got = !!L.cherry && !!L.cherry.ok(run, tries); save.done[save.at] = 1; if (got) save.cherry[save.at] = 1; keep();
    let t = L.fact; if (L.kind === 'throw') { const [a, b] = run.ways.map(w => w.pts[w.pts.length - 1].own); t = `${(a - b).toFixed(1)} s older! ` + t; }
    say(t); extra(got); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .45)); if (got) tone(1568, .42, .5);
  } else { state = 'lost'; say(v || 'Not quite. Your last try stays on the cloth, so you can see what to change.'); extra(); tone(196, 0, .35, 'triangle', .12, 150); }
  panel();
}
function pace() {
  if (L.kind === 'noodle') return (run.ways[0].over ? 14 : L.rate) * fast;
  if (L.kind !== 'fall') return L.rate * fast;
  const w = run.ways[0], q = Bent.at(w, T).r; if (w.over) return 8 * (fast > 1 ? 3 : 1);
  return q > 2.6 ? 5 : q > 1.45 ? .22 + 4 * (q - 1.45) : .2;
}
function advance(dt) {
  T = Math.min(run.T, T + dt * pace()); let f = 0, dark = false;
  run.ways.forEach((w, i) => {
    const q = Bent.at(w, T), r = Math.max(q.r, 1.0001 * run.m);
    for (const c of w.passed) if (!seen.has(c) && Math.hypot(q.x - c.x, q.y - c.y) < c.d * 1.3) { seen.add(c); tone(880 + 180 * seen.size, 0, .35); }
    if (T >= w.T && !w.over) { w.over = true; if (w.how === 'eaten') { gulp(); chew = 1; } if (w.how === 'snap') { tone(1400, 0, .08, 'square', .12, 500); } if (w.hit) tone(784, 0, .5); goText(); }
    if (T < w.T && w.light && (w.born ?? 0) <= T && !w.lamp) { f = Math.max(f, 330 / Bent.still(r, run.m) * (w.colour ? 450 / 600 * Bent.still(w.start, run.m) * 1.6 : 1)); if (w.start && L.kind === 'fall') f = 0; }
    if (T < w.T && !w.light && !w.noodle || w.lamp && T < w.T) { const n = Math.floor(q.own / (w.sits || L.kind === 'throw' ? 2 : 3)); if (tick[i] !== n) { if (tick[i] !== undefined) tone(w.sits ? 950 + 170 * i : 620, 0, .05, 'square', .035); tick[i] = n; } }
  });
  hum(f || 200, f ? .045 : 0);
  if (T >= run.T) { wait += dt; stop(); if (wait > .55) judge(); }
}

/* ---------- The table on the screen ---------- */
let W = 1, H = 1, S = 40, X0 = 0, Y0 = 0, D = 1, ground = null;
const X = x => X0 + x * S, Y = y => Y0 - y * S, back = (x, y) => [(x - X0) / S, (Y0 - y) / S];
function size() {
  const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return;
  D = Math.min(3, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  const v = L && L.view ? [L.view, L.view] : [5.55, 5.75]; S = Math.min(W / 2 / v[0], H / 2 / v[1]); X0 = W / 2; Y0 = H / 2; if (L) { spread(); ruler(); }
}
function spread() {
  ground ||= document.createElement('canvas'); if (ground.width !== cv.width || ground.height !== cv.height) { ground.width = cv.width; ground.height = cv.height; }
  const c = ground.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); Art.cloth(c, W, H, X(hx()), Y(hy()), S, mass(), hx(), hy());
}
const U = () => Math.max(.62, Math.min(1.7, S / 36)), put = (x, y, f, k = 1) => { g.save(); g.translate(x, y); const u = U() * k; g.scale(u, u); f(); g.restore(); };

/* The line something has drawn up to time t. */
function trail(w, t, o = {}) {
  const P = w.pts, u = U(); let a = P[0], lx = X(a.x), ly = Y(a.y), n = 0; g.lineCap = g.lineJoin = 'round';
  const seg = []; for (const q of P) { if (q.T > t) break; const x = X(q.x), y = Y(q.y); if (Math.abs(x - lx) + Math.abs(y - ly) > 2.5 || !n) { seg.push([x, y, q.r]); lx = x; ly = y; n++; } }
  const e = Bent.at(w, t); if (t >= P[0].T) seg.push([X(e.x), Y(e.y), e.r]);
  const all = () => { g.beginPath(); for (const s of seg) g.lineTo(s[0], s[1]); };
  if (o.ghost) { g.globalAlpha = o.ghost; all(); g.strokeStyle = w.pea ? '#2f5a08' : '#7a3b00'; g.lineWidth = 3 * u; g.setLineDash(w.pea ? [1, 7 * u] : [9 * u, 7 * u]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; return e; }
  if (w.pea) { all(); g.strokeStyle = C.ink; g.lineWidth = 5.5 * u; g.stroke(); all(); g.strokeStyle = '#a5dc4a'; g.lineWidth = 2.6 * u; g.stroke(); return e; }
  all(); g.strokeStyle = C.ink; g.lineWidth = 9.5 * u; g.stroke();
  if (w.colour) for (let i = 1; i < seg.length; i++) { g.beginPath(); g.moveTo(seg[i - 1][0], seg[i - 1][1]); g.lineTo(seg[i][0], seg[i][1]); g.strokeStyle = Art.hue(w.colour(seg[i][2])); g.lineWidth = 6 * u; g.stroke(); }
  else { all(); g.strokeStyle = '#ffd22e'; g.lineWidth = 6 * u; g.stroke(); all(); g.strokeStyle = '#fffbe0'; g.lineWidth = 2.2 * u; g.stroke(); }
  return e;
}
function ring(r, text, dash = [9, 7]) {
  g.beginPath(); g.arc(X(hx()), Y(hy()), r * S, 0, 7); g.strokeStyle = 'rgba(255,250,235,.8)'; g.lineWidth = 5; g.stroke(); g.setLineDash(dash); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.stroke(); g.setLineDash([]);
  if (text) tag(X(hx()), Y(hy() - r), text);
}
function tag(x, y, text, o = {}) {
  g.font = `800 ${o.big ? 19 : 16}px "Alegreya Sans", sans-serif`; const w = g.measureText(text).width + 14, h = o.big ? 27 : 23; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); y = Math.max(h / 2 + 3, Math.min(H - h / 2 - 3, y));
  g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 6); g.fillStyle = o.fill || C.cream; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke(); g.fillStyle = o.ink || C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1.5);
}
const polar = (r, deg) => [X(hx() + r * Math.cos(deg * RAD)), Y(hy() + r * Math.sin(deg * RAD))];
function string(r, deg) { const [x, y] = polar(r, deg), [u, v] = polar(14, deg); for (const [c, w] of [[C.ink, 4.4], ['#ffe9b8', 2]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } }
function arrow(x, y, dir, len, col = C.cream) {
  g.save(); g.translate(x, y); g.rotate(dir); for (const [c, w] of [[C.ink, 7], [col, 3.4]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.moveTo(len - 8, -7); g.lineTo(len, 0); g.lineTo(len - 8, 7); g.stroke(); } g.restore();
}

/* Where a light or a pea will go at first. */
function preview() {
  const o = { hx: hx(), hy: hy(), far: 99, targets: [] }, m = mass(), show = (l, v, len) => {
    const w = Bent.send(m, l.at[0], l.at[1], l.aim ?? p.aim, v, { ...o, time: L.free ? 90 : len / Math.max(.15, v) }), k = U(); if (L.free) w.pts = w.pts.filter(q => Math.abs(q.x) < 9 && Math.abs(q.y) < 9 || q.T < 1);
    g.beginPath(); for (const q of w.pts) g.lineTo(X(q.x), Y(q.y)); g.setLineDash([2 * k, 8 * k]); g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 5.5 * k; g.stroke(); g.strokeStyle = v < 1 ? '#a5dc4a' : '#ffd22e'; g.lineWidth = 3 * k; g.stroke(); g.setLineDash([]); };
  for (const l of L.lamps) show(l, 1, 2.6); for (const l of L.spoons || []) show(l, (p.v ?? l.v) / 100, 2.2);
}

function sticks() {
  /* breadsticks along the way in, each one patch long on the slope */
  const m = mass(), r = p.seat, a = L.angle * RAD, all = Bent.depth(r, m), inv = d => { let lo = m, hi = 12; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; Bent.depth(k, m) < d ? lo = k : hi = k; } return lo; };
  const laid = run ? Math.min(5, T) : 0, k = U();
  const bar = (x0, y0, x1, y1, w) => { for (const [c, q] of [[C.ink, w + 4], ['#e9b261', w]]) { g.strokeStyle = c; g.lineWidth = q; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
  for (let i = 0; i < Math.ceil(laid); i++) { const d0 = all - i, d1 = all - Math.min(laid, i + 1); if (d0 <= 0) break; const r0 = inv(d0), r1 = inv(Math.max(0, d1)), [x0, y0] = polar(r0, L.angle), [x1, y1] = polar(r1, L.angle), s = Math.sign(y1 - y0) * Math.min(1.4, Math.abs(y1 - y0) / 4); bar(x0, y0 + s, x1, y1 - s, 7 * k); }
  /* the same from the side */
  const w = Math.min(W - 24, 330), h = w * .36, bx = (W - w) / 2, by = H - h - 10, q = w / 7.4, ex = bx + w * .13, sx = u => ex + (u - m) * q, z = u => 2 * Math.sqrt(m * Math.max(0, u - m)), top = z(5.9), sy = u => by + 26 + (top - z(u)) * (h - 38) / top * 1, sc = (h - 38) / top;
  g.beginPath(); g.roundRect(bx, by, w, h, 10); g.fillStyle = C.cream; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke();
  g.save(); g.beginPath(); g.roundRect(bx, by, w, h, 10); g.clip(); g.fillStyle = '#060304'; g.fillRect(bx, by, ex - bx, h);
  g.beginPath(); for (let u = m; u < 7; u += .04) g.lineTo(sx(u), sy(u)); g.strokeStyle = C.red; g.lineWidth = 4; g.stroke();
  for (let i = 0; i < Math.ceil(laid); i++) { const d0 = all - i, d1 = all - Math.min(laid, i + 1); if (d0 <= 0) break; const r0 = inv(d0), r1 = inv(Math.max(0, d1)); for (const [c, lw, e] of [[C.ink, 9, 0], ['#e9b261', 5.4, .05]]) { g.beginPath(); for (let j = 0; j <= 8; j++) { const u = inv(Math.max(0, d1)) + (r0 - r1) * (e + (1 - 2 * e) * j / 8); g.lineTo(sx(u), sy(u) - 6); } g.strokeStyle = c; g.lineWidth = lw; g.stroke(); } }
  g.restore(); Art.disc(g, sx(r), sy(r) - 8, 6, C.white, C.ink, 2);
  g.font = '800 15px "Alegreya Sans", sans-serif'; g.fillStyle = C.ink; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText('The cloth from the side', bx + w - 12, by + h - 11);
  const [x, y] = polar(r, L.angle); put(x, y, () => Art.plate(g, false, false, 17));
  if (run && laid >= 5 && all < 5) tag(x, y - 34, 'Too many');
}

function draw(dt) {
  clock += dt; chew = Math.max(0, chew - dt * 1.4); const busy = state === 'run'; calm += ((busy || state === 'won' && L.kind !== 'shoot' ? 0 : 1) - calm) * Math.min(1, dt * 7);
  g.setTransform(D, 0, 0, D, 0, 0); g.drawImage(ground, 0, 0, W, H);
  const m = mass(), t = run ? T : 0, ways = run ? run.ways : [], cx = X(hx()), cy = Y(hy()), kind = L.kind;
  for (const r of L.rings || []) ring(r, L.rings.length > 1 ? '' : `${r} patches`);
  if (kind === 'circle' && !run) ring(p.seat, '', [3, 6]);
  for (const w of ghosts) if (!(run && state !== 'set' && w === ghosts[ghosts.length - 1] && state !== 'run')) trail(w, 1e9, { ghost: L.memory ? .8 : .5 });
  if (kind === 'hang') L.items.forEach(q => string(p[q.id], q.angle)); if (kind === 'throw') string(L.from, L.angle); if (L.sitter) string(L.sitter, L.sitterAngle);
  const hands = kind === 'shoot' && !L.spoons ? calm : kind === 'fall' || kind === 'climb' || kind === 'sticks' ? calm : 0;
  Art.gent(g, cx, cy, m * S, { chew, t: clock, calm: hands * (m * S > 14 ? 1 : 0) });
  if (state === 'set' && kind === 'shoot') preview();

  for (const c of L.cherries || []) put(X(c.x), Y(c.y), () => Art.cherry(g, seen && run && seen.has(c)), 1.05);
  for (const c of L.plates || []) put(X(c.x), Y(c.y), () => Art.plate(g, ways.some(w => w.hit === c && t >= w.T) || L.memory && sides.size > 0, c.pea, c.d * 36 + 1));

  /* what moves */
  for (const w of ways) {
    if (w.sits || w.noodle || w.lamp || w.born > t) continue; const live = Math.min(t, w.T);
    if (kind === 'fall') { const q = Bent.at(w, live), nm = flashHue(w, q.r), a = L.angle * RAD, x = X(q.x), y = Y(q.y); if (t >= w.T && w.how !== 'away') continue; for (const [c, lw] of [[C.ink, 10], [Art.hue(nm), 6]]) { g.beginPath(); g.arc(cx, cy, q.r * S, -a - .32 / Math.max(1, q.r) ** .5, -a + .32 / Math.max(1, q.r) ** .5); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); } continue; }
    const e = trail(w, live);
    if (w.pea && !(w.hit && t >= w.T) && e.r > 0) { const k = e.r < m ? Math.max(.15, e.r / m) : 1; put(X(e.x), Y(e.y), () => kind === 'circle' && L.sitter ? (Art.wing(g, clock), Art.items.watch(g, e.own)) : Art.pea(g, e.r < 2 * m ? 1 : 0), k); }
  }
  if (kind === 'shoot') {
    const lit = busy; if (!(L.spoons && L.lamps.length)) for (const l of L.lamps) put(X(l.at[0]), Y(l.at[1]), () => Art.lamp(g, -(l.aim ?? p.aim) * RAD, lit), 1.15);
    for (const l of L.spoons || []) { const x = X(l.at[0]), y = Y(l.at[1]), dir = -(l.aim ?? p.aim) * RAD; put(x, y, () => Art.spoon(g, dir)); if (!run) { put(x, y, () => Art.pea(g)); if (has('v')) { arrow(x + Math.cos(dir) * 20, y + Math.sin(dir) * 20, dir, 14 + reach(p.v), '#a5dc4a'); } } if (L.lamps.length) put(x + Math.cos(dir + 1.57) * 30 * U(), y + Math.sin(dir + 1.57) * 30 * U(), () => Art.lamp(g, dir, lit)); }
  }
  if (kind === 'circle') {
    if (!run) { const [x, y] = polar(p.seat, L.angle); put(x, y, () => L.sitter ? (Art.wing(g, clock), Art.items.watch(g, 0)) : Art.pea(g)); arrow(x + 20 * U(), y, 0, 22, '#a5dc4a'); tag(x, y + 32 * U(), `${p.seat.toFixed(2)} patches`); }
    if (L.sitter) { const w = ways[1], o = w ? Bent.at(w, t).own : 0, [x, y] = polar(L.sitter, L.sitterAngle); put(x, y, () => Art.items.watch(g, o)); tag(x, y - 31 * U(), o.toFixed(1) + ' s'); if (w) { const f = Bent.at(ways[0], t); tag(X(f.x), Y(f.y) + 31 * U(), f.own.toFixed(1) + ' s', { fill: '#d8f0b0' }); } }
  }
  if (kind === 'hang') L.items.forEach((q, i) => {
    const o = ways[i] ? Bent.at(ways[i], t).own : 0, [x, y] = polar(p[q.id], q.angle), [, max] = q.want;
    if (sel === q.id && !run && L.items.length > 1) Art.disc(g, x, y, 31 * U(), 'rgba(240,184,63,.55)', C.ink, 2);
    put(x, y, () => Art.items[q.icon](g, o / max), 1.25); const s = Math.sin(q.angle * RAD) >= 0 ? -1 : 1, bad = o > max;
    tag(x + (L.items.length > 1 && q.id === 'ice' ? 62 : 0), y + (q.id === 'ice' && L.items.length > 1 ? 0 : s * 44 * U()), run ? o.toFixed(1) + ' s' : `${p[q.id].toFixed(2)} patches`, { fill: bad ? '#ffb7a6' : run && o >= q.want[0] ? '#d8f0b0' : C.cream });
  });
  if (kind === 'throw') {
    const [x, y] = polar(L.from, L.angle); put(x - 24 * U(), y, () => Art.pea(g)); const w = ways[0];
    if (!run) { put(x + 6 * U(), y, () => Art.pea(g)); arrow(x + 6 * U(), y - 14, -L.angle * RAD, 14 + reach(p.v), '#a5dc4a'); }
    else { const e = Bent.at(w, Math.min(t, w.T)); tag(x - 66 * U(), y, Bent.at(ways[1], Math.min(t, w.T)).own.toFixed(1) + ' s'); tag(X(e.x) + 48 * U(), Y(e.y), e.own.toFixed(1) + ' s', { fill: '#d8f0b0' }); }
  }
  if (kind === 'climb') {
    const [x, y] = polar(p.seat, L.angle), [u, v] = polar(L.guest, L.angle), done = run && t >= run.T; put(u, v + 6, () => { Art.plate(g, false, false, 18); Art.disc(g, 0, 0, 8, done ? Art.hue(run.nm) : '#bba98a', C.ink, 2); });
    put(x, y, () => { Art.lamp(g, -L.angle * RAD, true); Art.path(g, 'M20 -13C25 -7 25 7 20 13Z', null); }); if (!run) tag(x + 74 * U(), y, `${p.seat.toFixed(2)} patches`);
  }
  if (kind === 'fall') {
    const w = ways[0], q = w ? Bent.at(w, Math.min(t, w.T)) : { r: L.from }, [x, y] = polar(q.r, L.angle), [u, v] = polar(L.guest, L.angle);
    const best = ways.filter(z => z.light && t >= z.T && z.how === 'away'); put(u, v + 6, () => { Art.plate(g, false, false, 18); Art.disc(g, 0, 0, 8, best.length ? Art.hue(flashHue(best[best.length - 1], L.guest)) : '#bba98a', C.ink, 2); });
    if (!w || t < w.T) { put(x, y, () => { g.globalAlpha = q.r < m ? Math.max(.1, q.r / m - .2) : 1; Art.lamp(g, -L.angle * RAD, true); }, q.r < 1.6 ? .8 : 1); if (q.r > m) tag(x + 70 * U(), y, q.r.toFixed(2)); }
    ways.forEach((z, i) => { if (z.light && z.born <= t) { const [a, b] = polar(z.from, L.angle); Art.disc(g, a - 26 * U(), b, 3.4, C.brass, C.ink, 1.6); tag(a - 58 * U(), b - (i - 2) * 24, z.from.toFixed(2)); } });
  }
  if (kind === 'noodle') noodle(ways, t, m);
  if (kind === 'sticks') sticks();
  note(t);
}
/* A flash from a falling lamp starts out yellow for the lamp, and is redder for everybody it passes. */
function flashHue(w, r) { const m = 1, f = 1 - m / Math.max(w.from, 1.00001), E = Math.sqrt(1 - m / L.from), v = Math.sqrt(Math.max(0, E * E - f)); return w.from <= 1 ? 900 : Math.min(1200, 480 * (E + v) / f * Bent.still(Math.max(r, w.from), m)); }
const reach = v => { const d = dial('v'); return (v - d[1]) / (d[2] - d[1]) * 86; };
function noodle(ways, t, m) {
  const w = ways[0], q = w ? Bent.at(w, Math.min(t, w.T)) : { r: L.from }, a = L.angle, snapped = w && w.how === 'snap' && t >= w.T, pull = Bent.tide(Math.max(q.r, m), m), len = .5 * (1 + .5 * Math.min(1.2, pull / L.holds)), r0 = q.r - len / 2, r1 = q.r + len / 2;
  const b = 200; if (!w) { ring(L.neighbour, '', [3, 6]); const [x, y] = polar(L.neighbour, b); put(x, y, () => Art.pea(g), .8); }
  if (w && t >= w.T && !snapped) return; const n = 26, pts = []; for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = polar(Math.max(.05, r0 + (r1 - r0) * u + (snapped ? (u < .5 ? -.12 : .12) : 0)), a), s = Math.sin(u * 15 + clock * 5) * 5 * Math.max(.1, 1 - pull / L.holds), o = -a * RAD + 1.57; pts.push([x + Math.cos(o) * s, y + Math.sin(o) * s]); }
  const part = snapped ? [pts.slice(0, n / 2), pts.slice(n / 2 + 1)] : [pts]; for (const s of part) for (const [c, lw] of [[C.ink, 10], ['#ffe39a', 6]]) { g.beginPath(); for (const [x, y] of s) g.lineTo(x, y); g.strokeStyle = c; g.lineWidth = lw * U() * .8; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
  const [x, y] = polar(q.r, a); if (w) tag(x + 62, y - 8, `${pull < .1 ? pull.toFixed(2) : pull.toFixed(1)} g`, { fill: snapped ? '#ffb7a6' : C.cream });
}
function note(t) {
  let s = ''; const k = L.kind;
  if (run) {
    const w = run.ways[0], q = Bent.at(w, Math.min(t, w.T));
    if (k === 'hang' || k === 'throw' || k === 'circle' && L.sitter) s = `Wall clock ${Math.min(t, run.T).toFixed(1)} s`;
    else if (k === 'circle' || L.rings && k === 'shoot') s = `${(Math.abs(q.a - w.pts[0].a) / 2 / Math.PI).toFixed(1)} laps`;
    else if (k === 'climb') { const nm = w.colour(q.r); s = `${Math.round(nm)} nm, ${nm < 490 ? 'blue' : nm < 565 ? 'green' : nm < 590 ? 'yellow' : nm < 630 ? 'orange' : nm <= 720 ? 'red' : 'beyond red'}`; }
    else if (k === 'fall' && !w.over) s = q.r > 1.45 ? 'Get ready' : q.r > 1 ? 'Slow motion' : 'Inside';
  }
  if ($('note').textContent !== s) $('note').textContent = s;
}

/* ---------- Fingers and keys ---------- */
let grab = null;
const spot = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
cv.addEventListener('pointerdown', e => {
  wake(); if (state === 'won') return; const [x, y] = spot(e), [u, v] = back(x, y); cv.setPointerCapture(e.pointerId);
  const d = Math.hypot(u - hx(), v - hy()); grab = { id: e.pointerId, x, y, moved: false, dx: hx() - u, dy: hy() - v, hole: has('hx') && (!has('aim') || d < Math.max(mass() * 1.2, .8)), item: null };
  if (L.kind === 'hang') { let best = 1e9; for (const q of L.items) { const [a, b] = polar(p[q.id], q.angle), f = Math.hypot(a - x, b - y); if (f < best) { best = f; grab.item = q; } } if (state !== 'run' && sel !== grab.item.id) { sel = grab.item.id; panel(); } }
});
cv.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id) return; const [x, y] = spot(e); if (!grab.moved && Math.hypot(x - grab.x, y - grab.y) < 5) return; grab.moved = true;
  const [u, v] = back(x, y), rx = u - hx(), ry = v - hy();
  if (grab.hole) { set('hx', u + grab.dx); set('hy', v + grab.dy); return; }
  if (has('aim')) { const l = L.lamps[0] || L.spoons[0], d = dial('aim'); let a = Math.atan2(v - l.at[1], u - l.at[0]) / RAD; if (Math.hypot(v - l.at[1], u - l.at[0]) < .4) return; while (a < d[1]) a += 360; while (a > d[1] + 360) a -= 360; if (a > d[2]) a = a - d[2] < d[1] + 360 - a ? d[2] : d[1]; if (sel !== 'aim') { sel = 'aim'; panel(); } set('aim', a); return; }
  if (has('v')) { const d = dial('v'), l = L.kind === 'throw' ? { at: [0, L.from] } : L.spoons[0], a = (L.kind === 'throw' ? L.angle : l.aim) * RAD, f = ((u - l.at[0]) * Math.cos(a) + (v - l.at[1]) * Math.sin(a)) * S; set('v', d[1] + (f - 34) / 86 * (d[2] - d[1])); return; }
  if (has('m')) { set('m', Math.hypot(rx, ry)); return; }
  const along = deg => rx * Math.cos(deg * RAD) + ry * Math.sin(deg * RAD);
  if (grab.item) set(grab.item.id, along(grab.item.angle)); else if (has('seat')) set('seat', L.kind === 'circle' ? Math.hypot(rx, ry) : along(L.angle));
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (grab && e.pointerId === grab.id) grab = null; });

let pull = null; const R = $('ruler');
/* Without this, a tap right after a quick drag can get lost. */
for (const q of [cv, R]) q.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
R.addEventListener('pointerdown', e => { wake(); R.setPointerCapture(e.pointerId); pull = { x: e.clientX, t: e.timeStamp, sum: 0 }; });
R.addEventListener('pointermove', e => {
  if (!pull || state === 'won') return; const dx = e.clientX - pull.x, dt = Math.max(4, e.timeStamp - pull.t), d = dial(sel), fastness = Math.abs(dx) / dt; pull.x = e.clientX; pull.t = e.timeStamp;
  /* slow drags count single steps, quick ones cross the whole range in a swipe or two */
  pull.sum -= dx / 6 * (1 + Math.max(0, fastness - .12) * (d[2] - d[1]) / d[3] / 45); const n = Math.trunc(pull.sum); if (n) { pull.sum -= n; set(sel, p[sel] + n * d[3]); }
});
for (const n of ['pointerup', 'pointercancel']) R.addEventListener(n, () => { pull = null; });
const nudge = n => set(sel, p[sel] + n * dial(sel)[3]);
R.addEventListener('keydown', e => { const n = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (n) { e.preventDefault(); e.stopPropagation(); nudge(n * (e.shiftKey ? 20 : 1)); } });
for (const [id, n] of [['less', -1], ['more', 1]]) {
  let hold; const b = $(id), end = () => clearInterval(hold);
  b.addEventListener('pointerdown', () => { wake(); nudge(n); end(); let i = 0; hold = setInterval(() => { if (++i > 5) nudge(n); }, 70); });
  for (const q of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(q, end); b.addEventListener('click', e => { if (!e.detail) nudge(n); });
}
/* The button for a flash has to act at once, not when the finger is lifted. */
let pressed = false;
$('go').addEventListener('pointerdown', () => { if (state === 'run' && L.kind === 'fall') { pressed = true; go(); } });
$('go').addEventListener('click', () => { if (pressed) { pressed = false; return; } go(); });
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sel = b.dataset.k; panel(); } });
$('again').addEventListener('click', () => { state = 'set'; run = null; tries = 0; sides = new Set(); if (L.memory) ghosts = []; say(L.say); extra(); panel(); });
$('next').addEventListener('click', () => { if (save.at < LEVELS.length - 1) start(save.at + 1); else list(); });
$('wipe').addEventListener('click', () => { ghosts = []; sides = new Set(); tries = 0; panel(); });
function showMe() {
  if (state === 'won') return; if (state === 'run') stop(); if (L.kind === 'fall') { state = 'set'; run = null; panel(); say('Watch the number beside the lamp. Press when it says about 1.15, in slow motion.'); return; }
  const q = L.memory && sides.size ? L.sol.find(s => { const w = play(L, s).ways[0]; return !sides.has(Bent.side(w)); }) : L.sol[0]; if (!q) return;
  for (const k in q) set(k, q[k]); if (sel && !(sel in q)) sel = Object.keys(q)[0]; state = 'set'; run = null; panel(); say(`Everything is in place. Press ${L.go}.`);
}
$('hint').addEventListener('click', () => { if (hinted) return showMe(); hinted = 1; say(L.hint); $('extra').textContent = ''; panel(); });
function sound() { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); }
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); sound(); if (save.sound) { wake(); tone(660); } else stop(); });
function list() {
  let c = -1; $('list').innerHTML = LEVELS.map((l, i) => (l.c !== c ? `<h3>${CHAPTERS[c = l.c]}</h3>` : '') + `<button data-n="${i}"${i === save.at ? ' aria-current="true"' : ''}><span>${l.free ? '' : i + 1}</span><span>${l.t}</span><span>${save.done[i] ? '<svg viewBox="0 0 26 26" role="img" aria-label="Done"><path d="M5 14L11 20L21 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</span><span>${save.cherry[i] ? Art.CHERRY : ''}</span></button>`).join('');
  $('levels').showModal();
}
$('levelsB').addEventListener('click', list);
$('list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); } });
$('helpB').addEventListener('click', () => $('help').showModal());
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.className === 'close') d.close(); }));
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (n && sel) { e.preventDefault(); nudge(n * (e.shiftKey ? 20 : 1)); } else if (e.key === 'Enter' && !e.repeat && !e.target.closest('button, a')) state === 'won' ? $('next').click() : go(); else if (e.key === 'h') $('hint').click();
});

let last = 0;
function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (state === 'run') advance(dt); draw(dt); requestAnimationFrame(frame); }
new ResizeObserver(size).observe(cv); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
sound(); start(save.at); document.fonts.ready.then(() => ruler());
if (location.hash === '#test') window.game = { start, set, go, showMe, p: () => p, state: () => state, skip(s, d = .02) { for (let t = 0; t < s && state === 'run'; t += d) advance(d); draw(0); }, draw, time: () => T };
else requestAnimationFrame(frame);
if (window.game) draw(0);
}
