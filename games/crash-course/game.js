'use strict';
{
const $ = id => document.getElementById(id), { TAU, R } = Lab, { C } = View;
const cv = $('cv'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, stars: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('crash-course') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('crash-course', JSON.stringify(save)); } catch {} };
const album = () => new Set(LEVELS.flatMap((l, i) => save.stars[i] ? l.give : []));

/* ---------- Sound ---------- */
let ac;
function wake() { if (!save.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function tone(f, at = 0, len = .2, type = 'triangle', vol = .13, to = f) {
  if (!ac || !save.sound) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .01); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
function boom(at = 0) {
  if (!ac || !save.sound) return; const n = ac.sampleRate * .45 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ac.createBufferSource(), v = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1800; v.gain.value = .3; s.connect(f).connect(v).connect(ac.destination); s.start(ac.currentTime + at); tone(150, at, .3, 'sine', .3, 45);
}
const yay = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .4)), nay = () => tone(260, 0, .3, 'triangle', .14, 150), tick = () => tone(700, 0, .06, 'triangle', .08);

/* ---------- Shared ---------- */
let L, S, K, W = 0, H = 0, Z = 1, now = 0, busy = 0, dirty = true;
const stir = (s = 0) => { dirty = true; busy = Math.max(busy, performance.now() / 1000 + s); };
const starRow = n => `<svg viewBox="0 0 66 21" role="img" aria-label="${n} of 3 stars">` + [0, 1, 2].map(i => `<path transform="translate(${11 + i * 22} 11)" d="M0 -9.5L2.800 -3.300L9.200 -2.700L4.400 1.700L5.800 8.200L0 4.900L-5.800 8.200L-4.400 1.700L-9.200 -2.700L-2.800 -3.300Z" fill="${i < n ? '#ffc233' : 'none'}" stroke="${i < n ? '#8c1711' : 'currentColor'}" stroke-width="1.5" stroke-linejoin="round" opacity="${i < n ? 1 : .4}"/>`).join('') + '</svg>';
const title = (t, n = save.stars[save.at] || 0) => { $('name').innerHTML = `<span>${t}</span>` + (L.free ? '' : starRow(n)); };
const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const label = (id, t, off = false, hide = false) => { const b = $(id); b.textContent = t; b.disabled = off; b.hidden = hide; };
const amount = e => e < .9995 ? `${e < .01 ? (e * 1000).toFixed(1) : Math.round(e * 1000)} MeV` : `${e < 10 ? e.toFixed(1) : Math.round(e)} GeV`;
const pick = (ids, on) => `<div class="pick" style="--n:${ids.length > 5 ? 4 : ids.length}">` + ids.map(id => `<button data-pick="${id}" aria-pressed="${id === on}">${View.svg(id, false)}${P[id].n}</button>`).join('') + '</div>';
const trace = (ts, curve) => ts.map(t => ({ ...t, pts: Lab.path(t, curve), born: now }));
const make = (r, curve, o) => trace(Lab.spread(Lab.balanced(r.ids, r.seed, { curve, ...o }), r.seed), curve);
const angle = t => { const e = t.pts[t.pts.length - 1]; return Math.atan2(e[1], e[0]); };
const nearest = (ts, x, y) => { let best = null, d0 = .16; for (const t of ts) for (const [a, b] of t.pts) { const r = Math.hypot(a, b); if (!P[t.id].q && r < R.track) continue; const d = Math.hypot(a - x, b - y) + (r < .12 ? .1 : 0); if (d < d0) { d0 = d; best = t; } } if (!best && Math.hypot(x, y) > R.track) { let a0 = .35; for (const t of ts) { const a = Math.abs(Lab.wrap(Math.atan2(y, x) - angle(t))); if (a < a0) { a0 = a; best = t; } } } return best; };

function start(n) {
  save.at = Math.max(0, Math.min(LEVELS.length - 1, n | 0)); keep(); L = LEVELS[save.at]; K = kinds[L.k];
  S = { round: 0, err: 0, state: 'play', hint: 0 }; $('pop').hidden = true; $('side').hidden = $('third').hidden = true; $('act').className = ''; $('knobs').innerHTML = '';
  document.body.classList.toggle('short', L.say.length < 60);
  $('board').hidden = !K.board; cv.style.visibility = K.board ? 'hidden' : ''; head(); K.start(); hintLabel(); size();
}
const head = () => { title(`${L.free ? '' : save.at + 1 + '. '}${L.t}${(L.rounds || L.tracks || []).length > 1 ? ` ${S.round + 1}/${(L.rounds || L.tracks).length}` : ''}`); say(L.say); };
const hintLabel = () => label('hint', S.hint && K.solve ? 'Show me' : 'Hint', !!L.free || S.state !== 'play' && S.state !== 'ok' || !!S.hint && !K.solve);
/* one round is done: on to the next, or the level is won */
function pass(note) {
  const n = (L.rounds || L.tracks).length; yay(); stir(1.5);
  if (S.round < n - 1) { S.state = 'ok'; title('Right!'); say(note); label('main', 'Next one'); hintLabel(); }
  else win(S.err ? S.err > 1 ? 1 : 2 : 3, note, false);
}
function win(stars, note = '', sound = true) {
  if (sound) yay(); const had = album(); S.state = 'won'; stir(1.5);
  if (!S.shown) { save.stars[save.at] = Math.max(save.stars[save.at] || 0, stars); keep(); }
  title(S.shown ? 'That is how' : stars === 3 ? 'Perfect!' : 'Got it!', S.shown ? 0 : stars); say(L.fact + (stars < 3 && note && !S.shown ? ' ' + note : ''));
  label('main', save.at === LEVELS.length - 1 ? 'Levels' : 'Next level'); label('side', 'Again', false, stars === 3 && !S.shown); $('third').hidden = true; $('act').className = ''; hintLabel();
  const fresh = [...album()].filter(id => !had.has(id));
  if (fresh.length) { $('pop').innerHTML = fresh.map(id => View.svg(id)).join('') + `<span>New sticker${fresh.length > 1 ? 's' : ''}!</span>`; $('pop').hidden = false; clearTimeout(win.t); win.t = setTimeout(() => { $('pop').hidden = true; }, 3600); }
}
function lose(t, msg) { S.state = 'lost'; nay(); title(t); say(msg); label('main', 'Try again'); $('side').hidden = true; hintLabel(); }

/* ---------- Drawing helpers for collisions ---------- */
const grow = (t, wait = .45) => calm.matches ? 9 : (now - t.born - wait) / .5;
function flash(born, seed = 1) { const t = now - born; if (calm.matches || t > .85) return; stir(.1); if (t < .45) { const u = t / .45; View.sticker(g, 'e-', 0, 0, Z * (.9 * (1 - u) + .08), u * 5); View.sticker(g, 'e+', 0, 0, Z * .3 * u, -u * 5); } else { const u = (t - .45) / .4, r = Z * .42 * Math.sin(Math.min(1, u * 1.2) * Math.PI * .75); g.globalAlpha = 1 - u * .6; View.bang(g, r, seed, C.magenta); View.bang(g, r * .72, seed + 1, C.gold); View.bang(g, r * .4, seed + 2, '#fff'); g.globalAlpha = 1; } }
const badge = (t, id, s = .2) => { const a = angle(t); View.sticker(g, id, Math.cos(a) * .885 * Z, Math.sin(a) * .885 * Z, Math.max(34, Z * s)); };
const energyTag = (t, r = .885) => { const a = angle(t), px = Math.max(13, Z * .055); View.tag(g, `${Math.round(t.p)} GeV`, Math.cos(a) * r * Z, Math.sin(a) * r * Z, px, '#fff', C.ink); };
/* one tag for a whole spray */
const groups = ts => { const m = new Map(); for (const t of ts) { if (P[t.id].stop === 'none') continue; const k = t.jet ?? t; if (!m.has(k)) m.set(k, t.jet == null ? t : { ...t, p: 0, phi: t.jet, vx: 0, vy: 0, pts: [[Math.cos(t.jet), Math.sin(t.jet)]] }); if (t.jet != null) { const q = m.get(k); q.vx += t.p * Math.cos(t.phi); q.vy += t.p * Math.sin(t.phi); q.p = Math.hypot(q.vx, q.vy); } } return [...m.values()]; };

const kinds = {
/* ---------- Name the particles ---------- */
id: {
  start() { const r = L.rounds[S.round]; S.tracks = make(r, 20, { lo: 10, hi: 30, gap: r.gap || .5 }); S.sel = S.tracks[0]; boom(.4); this.knobs(); stir(1.6); },
  knobs() { const r = L.rounds[S.round]; $('knobs').innerHTML = pick(r.pick || L.pick, S.sel && S.sel.given); label('main', 'Check', !S.tracks.every(t => t.given)); },
  pick(id) { if (S.state !== 'play' || !S.sel) return; S.sel.given = id; S.sel.bad = false; tick(); const i = S.tracks.indexOf(S.sel), next = [...S.tracks.slice(i + 1), ...S.tracks.slice(0, i)].find(t => !t.given); if (next) S.sel = next; this.knobs(); stir(); },
  tap(x, y) { const t = S.state === 'play' && nearest(S.tracks, x, y); if (t) { S.sel = t; tick(); this.knobs(); stir(); } },
  key(d) { const n = S.tracks.length; S.sel = S.tracks[(S.tracks.indexOf(S.sel) + d + n) % n]; this.knobs(); stir(); },
  main() {
    const bad = S.tracks.filter(t => t.given !== t.id);
    if (!bad.length) { S.sel = null; $('knobs').innerHTML = ''; return pass(S.err ? 'A round without a mistake gets three stars.' : 'Every one named.'); }
    S.err++; nay(); const t = bad[0], a = P[t.id], b = P[t.given]; bad.forEach(t => { t.given = null; t.bad = true; }); S.sel = t;
    title(bad.length > 1 ? `${bad.length} are wrong` : 'One is wrong');
    say(!!a.q !== !!b.q ? (a.q ? `Not the ${b.n.toLowerCase()}: this one has a track, so it has a charge.` : `Not the ${b.n.toLowerCase()}: there is no track, so it has no charge.`) : a.stop !== b.stop ? { ecal: 'This one ends in the thin blue-green layer.', hcal: 'This one gets through the thin layer and ends in the thick yellow one.', mu: 'This one runs on through the red iron.' }[a.stop] : `Follow it from the middle: it turns to its ${a.q < 0 ? 'left, so it is a minus' : 'right, so it is a plus'}.`);
    this.knobs(); stir();
  },
  solve() { S.tracks.forEach(t => { t.given = t.id; t.bad = false; }); this.knobs(); stir(); },
  draw() { for (const t of S.tracks) View.track(g, Z, t, grow(t), { sel: t === S.sel, ghost: !!t.given && !P[t.id].q && !P[t.given].q }); for (const t of S.tracks) if (grow(t) > 1) { if (t.given) badge(t, t.given); else { const a = angle(t), on = t === S.sel; View.tag(g, '?', Math.cos(a) * .885 * Z, Math.sin(a) * .885 * Z, Math.max(18, Z * .1), on ? C.gold : t.bad ? C.red : '#fff', on || !t.bad ? C.ink : '#fff'); } } },
},
/* ---------- Lay a curve on the dots ---------- */
fit: {
  start() { S.tracks = trace([L.tracks[S.round]], L.curve); S.k = 0; $('knobs').innerHTML = '<label><span>Bend</span><input id="s" type="range" min="-100" max="100" value="0"><output></output></label>'; label('main', 'It fits'); this.input(0); stir(1.2); },
  input(v) { S.k = v / 1000; $('knobs').querySelector('output').textContent = v ? `${v > 0 ? '+' : '−'} ${Math.round(1000 / Math.abs(v))} GeV` : 'straight'; stir(); },
  main() {
    const t = S.tracks[0], d = Math.abs(S.k - P[t.id].q / t.p);
    if (d > .013) { S.err++; nay(); title('Not on the dots yet'); say(Math.sign(S.k) !== P[t.id].q ? 'Your curve turns to the wrong side.' : Math.abs(S.k) > 1 / t.p ? 'That bends too much. This one was faster.' : 'That bends too little. This one was slower.'); return; }
    if (d > .0065) S.err += .5; S.ok = true; pass(`That ${P[t.id].n.toLowerCase()} had ${t.p} GeV, you said ${Math.round(1 / Math.abs(S.k || .001))}.`);
  },
  solve() { const t = S.tracks[0], v = Math.round(1000 * P[t.id].q / t.p); $('s').value = v; this.input(v); },
  draw() { const t = S.tracks[0], me = { ...t, q: Math.sign(S.k) || 1, p: 1 / Math.max(1e-6, Math.abs(S.k)) }; g.beginPath(); for (const [x, y] of Lab.path(me, L.curve)) g.lineTo(x * Z, y * Z); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = Z * .045; g.stroke(); g.strokeStyle = C.magenta; g.lineWidth = Z * .022; g.stroke(); View.track(g, Z, t, grow(t, 0), { dots: S.state === 'play' }); if (S.state !== 'play') badge(t, t.id); },
},
/* ---------- Make the arrows cancel ---------- */
balance: {
  start() { const r = L.rounds[S.round]; S.tracks = make(r, L.curve, { lo: 18, hi: 60, gap: .8 }); S.miss = Lab.missing(S.tracks); S.v = [0, 0]; S.vis = groups(S.tracks); S.max = Math.max(...S.vis.map(t => t.p), Math.hypot(...S.miss)); boom(.4); label('main', 'That cancels', true); stir(1.6); },
  down(x, y) { S.from = [x, y, ...S.v]; if (S.state === 'play' && !S.v[0] && !S.v[1]) this.move(x, y, true); },
  move(x, y, first) { if (S.state !== 'play') return; const k = S.max / .43; S.v = first ? [x * k, y * k] : [S.from[2] + (x - S.from[0]) * k, S.from[3] + (y - S.from[1]) * k]; if (first) S.from = [x, y, ...S.v]; const l = Math.hypot(...S.v), m = S.max * 1.25; if (l > m) S.v = S.v.map(a => a * m / l); $('main').disabled = false; stir(); },
  key(dx, dy) { S.v = [S.v[0] + dx * 2, S.v[1] + (dy || 0) * 2]; $('main').disabled = false; stir(); },
  main() {
    const [x, y] = [S.miss[0] - S.v[0], S.miss[1] - S.v[1]], d = Math.hypot(x, y) / S.max;
    if (d > .2) { S.err++; nay(); title('Something still pulls'); const s = Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up'; say(`Your arrow has to reach further ${s}. In the corner, close the gap.`); return; }
    if (d > .1) S.err += .5; S.v = [...S.miss]; const nu = S.tracks.find(t => P[t.id].stop === 'none'); pass(`An ${P[nu.id].n.toLowerCase()} left with ${Math.round(nu.p)} GeV.`.replace('An muon', 'A muon'));
  },
  solve() { S.v = [...S.miss]; $('main').disabled = false; stir(); },
  draw() {
    const done = S.state !== 'play', k = .43 / S.max * Z;
    for (const t of S.tracks) View.track(g, Z, t, grow(t), { ghost: done });
    if (grow(S.tracks[0]) < 1) return;
    for (const t of S.vis) { View.arrow(g, 0, 0, Math.cos(t.phi) * t.p * k, Math.sin(t.phi) * t.p * k, Z * .04, C.blue); energyTag(t); }
    if (done) for (const t of S.tracks) if (P[t.id].stop === 'none') badge(t, t.id, .24);
    View.arrow(g, 0, 0, S.v[0] * k, S.v[1] * k, Z * .05, C.magenta);
    /* the same arrows laid end to end */
    const list = S.vis.map(t => [Math.cos(t.phi) * t.p, Math.sin(t.phi) * t.p]), pts = [[0, 0]]; for (const v of list) { const q = pts[pts.length - 1]; pts.push([q[0] + v[0], q[1] + v[1]]); }
    const e = pts[pts.length - 1], tip = [e[0] + S.v[0], e[1] + S.v[1]], xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), b = Math.max(92, Z * .56), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, z = b * .66 / Math.max(S.max, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    g.save(); g.translate(-W / 2 + 10 + b / 2, H / 2 - 10 - b / 2); g.fillStyle = C.white; g.beginPath(); g.roundRect(-b / 2, -b / 2, b, b, 6); g.fill(); g.clip(); g.translate(-cx * z, -cy * z);
    list.forEach((v, i) => View.arrow(g, pts[i][0] * z, pts[i][1] * z, pts[i + 1][0] * z, pts[i + 1][1] * z, 4, C.blue, '#fff0')); View.arrow(g, e[0] * z, e[1] * z, tip[0] * z, tip[1] * z, 5, C.magenta, '#fff0');
    g.strokeStyle = C.ink; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.stroke(); g.restore();
  },
},
/* ---------- Many collisions, two buttons ---------- */
stream: {
  start() { S.i = -1; S.right = 0; S.kept = []; $('knobs').innerHTML = L.time ? '<div id="timer"><i></i></div>' : L.rule === 'four' ? '<canvas id="mini" style="display:block;width:100%;height:58px"></canvas>' : ''; S.list = events(L); label('side', 'Start', true, true); label('main', 'Start'); S.wait = true; S.tracks = []; this.mini(); stir(); },
  next() { S.i++; if (S.i >= L.count) return this.end(); const e = S.list[S.i]; S.tracks = trace(e.tracks, L.curve); S.said = null; S.t0 = now + .75; title(`${S.i + 1} of ${L.count}`); if (S.i === 0) say(L.say); label('side', L.no); label('main', L.yes); boom(.25); stir(1.6); },
  main() { if (S.wait) { S.wait = false; return this.next(); } this.answer(true); }, side() { this.answer(false); },
  answer(v) {
    if (S.said || S.wait || now < S.t0 - .3) return; const e = S.list[S.i], ok = v === e.yes; S.said = { v, ok, t: now }; if (ok) S.right++; ok ? tone(880, 0, .15) : nay(); label('side', L.no, true); label('main', L.yes, true);
    if (L.rule === 'four' && v) { S.kept.push(e.m); this.mini(); }
    if (L.rule !== 'muon' || !ok) say(e.why); stir(3);
  },
  end() {
    const bad = L.count - S.right; S.wait = true; S.said = null; $('side').hidden = true;
    if (S.right < L.need) { lose(`${S.right} of ${L.count}`, `You need ${L.need}. ${L.hint}`); return; }
    win(bad ? bad > 1 ? 1 : 2 : 3, `You had ${S.right} of ${L.count} right.`);
  },
  tick() {
    if (S.state !== 'play' || S.wait) return;
    if (S.said) { if (now - S.said.t > (S.said.ok ? L.rule === 'muon' ? .55 : 1.7 : 2.6)) this.next(); stir(.1); return; }
    if (L.time) { const left = 1 - (now - S.t0) / (L.time - S.i * .13); $('timer').firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, left))})`; if (left <= 0) { S.said = { v: false, ok: false, t: now, late: true }; nay(); say('Too late, that one is gone for ever.'); label('side', L.no, true); label('main', L.yes, true); } stir(.1); }
  },
  mini() { const c = $('mini'); if (!c) return; const d = devicePixelRatio || 1, w = c.clientWidth || 340, h = 58; c.width = w * d; c.height = h * d; const m = c.getContext('2d'); m.scale(d, d); m.fillStyle = '#e9ecfa'; m.fillRect(0, h - 17, w, 1.5); m.font = '600 13px Instrument'; m.fillStyle = C.ink; m.textAlign = 'center'; const X = v => (v - 70) / 230 * w; for (const v of [100, 125, 150, 200, 250]) m.fillText(v, X(v), h - 3); m.textAlign = 'right'; m.fillText('GeV', w, h - 3); const n = {}; for (const v of S.kept) { const b = Math.round(v / 5) * 5, y = n[b] = (n[b] || 0) + 1; m.fillStyle = C.magenta; m.fillRect(X(b) - 6, h - 18 - y * 9, 12, 8); } },
  draw() {
    for (const t of S.tracks) View.track(g, Z, t, grow(t, .25), { ghost: !!S.said && L.rule === 'missing' });
    if (S.tracks[0] && grow(S.tracks[0], .25) > 1) {
      if (L.rule === 'four') for (const t of S.tracks) { if (t.jet == null && P[t.id].stop !== 'none') badge(t, t.id, .19); }
      if (L.rule === 'missing') { for (const t of groups(S.tracks)) energyTag(t); if (S.said) for (const t of S.tracks) if (P[t.id].stop === 'none') badge(t, t.id, .24); }
      if (L.rule === 'missing' && S.said) { const m = Lab.missing(S.tracks), k = .4 / 60 * Z; View.arrow(g, 0, 0, m[0] * k, m[1] * k, Z * .05, C.magenta); }
    }
    if (S.said) View.tag(g, S.said.late ? 'Too late' : S.said.ok ? 'Right' : 'Wrong', 0, 0, Math.max(20, Z * .12), S.said.ok ? '#09736c' : C.red);
  },
},
/* ---------- Balance the books ---------- */
rules: {
  board: true,
  start() { S.fill = L.rounds[S.round].ans.map(() => null); S.cur = 0; this.knobs(); this.show(); },
  knobs() { $('knobs').innerHTML = pick(L.rounds[S.round].pick, S.fill[S.cur]); label('main', 'Check', S.fill.includes(null)); },
  show() {
    const r = L.rounds[S.round], done = S.state !== 'play'; $('board').innerHTML = `<div class="paper">${reaction(r.from, r.to, S.fill, done ? -1 : S.cur)}${r.note ? `<p style="text-align:center">${r.note}</p>` : ''}</div>${books(r.from, [...r.to, ...S.fill.filter(Boolean)], L.books)}`;
    $('board').querySelectorAll('[data-slot]').forEach(b => { b.onclick = () => { if (S.state !== 'play') return; S.cur = +b.dataset.slot; this.knobs(); this.show(); }; });
  },
  pick(id) { if (S.state !== 'play') return; S.fill[S.cur] = id; const n = S.fill.indexOf(null); if (n >= 0) S.cur = n; tick(); this.knobs(); this.show(); },
  main() {
    const r = L.rounds[S.round], bad = Lab.broken(r.from, [...r.to, ...S.fill]);
    if ([...S.fill].sort().join() === [...r.ans].sort().join()) { $('knobs').innerHTML = ''; pass('Both sides match.'); this.show(); return; }
    S.err++; nay(); title('The books do not match'); say(bad.includes('q') ? 'The charge is different on the two sides.' : bad.includes('B') ? 'The heavy family has a different count on the two sides.' : 'A family has a different count on the two sides.');
  },
  solve() { S.fill = [...L.rounds[S.round].ans]; this.knobs(); this.show(); },
},
fakes: {
  board: true,
  start() { S.i = -1; S.right = 0; this.next(); say(L.say); },
  next() { S.i++; if (S.i >= L.count) { const bad = L.count - S.right; if (S.right < L.need) { lose(`${S.right} of ${L.count}`, `You need ${L.need}. ${L.hint}`); return; } win(bad ? bad > 1 ? 1 : 2 : 3, `You had ${S.right} of ${L.count} right.`); return; } S.said = false; title(`${S.i + 1} of ${L.count}`); if (S.i) say('Can this happen?'); this.show(); label('side', L.no); label('main', L.yes); },
  show() { const [a, b] = L.list[S.i]; $('board').innerHTML = `<div class="paper">${reaction(a, b)}</div>` + (S.said ? books(a, b, ['q', 'B', 'e', 'u']) : ''); },
  answer(v) { if (S.said) return; const [a, b, why] = L.list[S.i], ok = v === !Lab.broken(a, b).length; S.said = true; if (ok) { S.right++; tone(880, 0, .15); } else nay(); title(ok ? 'Right' : v ? 'No, that is a fake' : 'No, that is real'); say(why); this.show(); $('side').hidden = true; label('main', S.i === L.count - 1 ? 'Done' : 'Next'); },
  main() { S.said ? this.next() : this.answer(true); }, side() { this.answer(false); },
},
forces: {
  board: true,
  start() { S.on = {}; label('main', 'Check'); this.show(); },
  show() {
    $('board').innerHTML = `<table id="feel"><tr><td style="background:none"></td>${FORCES.map(f => `<th scope="col">${f[1].replace('Electromagnetic', 'Electro&shy;magnetic')}</th>`).join('')}</tr>` + L.rows.map(([id, d]) => `<tr><td><div class="who">${View.svg(id, false)}<span>${P[id].n}<small>${d}</small></span></div></td>${FORCES.map(([f, n]) => { const k = id + f, on = !!S.on[k]; return `<td><button data-f="${k}" aria-pressed="${on}" aria-label="${P[id].n}, ${n}" class="${S.bad && S.bad.includes(k) ? 'bad' : ''}">${on ? 'Yes' : 'No'}</button></td>`; }).join('')}</tr>`).join('') + '</table>';
    $('board').querySelectorAll('[data-f]').forEach(b => { b.onclick = () => { if (S.state !== 'play') return; const k = b.dataset.f; wake(); S.on[k] = !S.on[k]; if (S.bad) S.bad = S.bad.filter(x => x !== k); tick(); this.show(); $('board').querySelector(`[data-f="${k}"]`).focus({ preventScroll: true }); }; });
  },
  main() { S.bad = L.rows.flatMap(([id]) => FORCES.filter(([f]) => !!S.on[id + f] !== P[id].f.includes(f)).map(([f]) => id + f)); if (!S.bad.length) { win(S.err ? S.err > 1 ? 1 : 2 : 3); return; } S.err++; nay(); title(S.bad.length > 1 ? `${S.bad.length} are wrong` : 'One is wrong'); say('The red ones do not fit. Read what each particle has: a charge, a colour, both or neither.'); this.show(); },
  solve() { S.on = {}; S.bad = null; for (const [id] of L.rows) for (const [f] of FORCES) if (P[id].f.includes(f)) S.on[id + f] = true; this.show(); },
},
/* ---------- Catch the sprays ---------- */
jets: {
  start() { const r = L.rounds[S.round]; S.base = Lab.balanced(r.ids, r.seed, { lo: 32, hi: 70, gap: .95, curve: L.curve }); S.tracks = trace(Lab.spread(S.base, r.seed), L.curve); S.cones = []; S.aim = null; boom(.4); label('main', 'Check', true); stir(1.6); },
  toggle(a) { if (S.state !== 'play') return; const i = S.cones.findIndex(c => Math.abs(Lab.wrap(c - a)) < .34); if (i >= 0) S.cones.splice(i, 1); else S.cones.push(a); tick(); label('main', S.cones.length ? `That is ${S.cones.length === 1 ? 'one spray' : S.cones.length + ' sprays'}` : 'Check', !S.cones.length); stir(); },
  tap(x, y) { if (Math.hypot(x, y) > .1) this.toggle(Math.atan2(y, x)); },
  key(d) { S.aim = (S.aim || 0) + d * .15; stir(); }, enter() { if (S.aim != null) this.toggle(S.aim); },
  main() {
    const near = (a, l) => l.filter(b => Math.abs(Lab.wrap(a - b)) < .3).length, left = S.base.filter(j => !near(j.phi, S.cones)).length, empty = S.cones.filter(c => !near(c, S.base.map(j => j.phi))).length;
    if (left || empty) { S.err++; nay(); title('Not quite'); say(empty ? 'One cone holds no whole spray. Put it right over the middle of one.' : 'There is still a spray without a cone.'); return; }
    S.cones = S.base.map(j => j.phi); const n = S.base.length; pass(n === 2 ? 'Two sprays, back to back: a quark and an antiquark.' : n === 3 ? 'Three sprays. One of them was a gluon, but nobody can say for sure which.' : 'Four sprays, from a pair of Ws. Each fell into two quarks.');
  },
  solve() { S.cones = S.base.map(j => j.phi); label('main', 'Check'); stir(); },
  draw() {
    const w = .36; for (const c of S.cones.concat(S.aim ?? [])) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R.hcal * Z, c - w, c + w); g.closePath(); g.globalAlpha = c === S.aim ? .25 : .5; g.fillStyle = '#ff8fd0'; g.fill(); g.globalAlpha = 1; g.strokeStyle = C.magenta; g.lineWidth = Math.max(2, Z * .014); g.stroke(); }
    for (const t of S.tracks) View.track(g, Z, t, grow(t));
    if (S.state !== 'play') S.base.forEach((j, i) => { const r = .885 * Z, id = L.rounds[S.round].was[i]; if (S.base.length === 3) View.tag(g, 'quark or gluon', Math.cos(j.phi) * r, Math.sin(j.phi) * r, Math.max(13, Z * .06), '#fff', C.ink); else View.sticker(g, id, Math.cos(j.phi) * r, Math.sin(j.phi) * r, Math.max(36, Z * .24)); });
  },
},
/* ---------- Weigh what is gone ---------- */
pair: {
  start() { const r = L.rounds[S.round]; S.tracks = trace([...Lab.decay(r.z, P.Z.m, r.q, r.dir, r.th), ...r.rest], 20).sort((a, b) => angle(a) - angle(b)); S.two = []; S.cur = -1; boom(.4); this.knobs(); stir(1.6); },
  knobs() { label('main', S.two.length === 2 ? 'Weigh the pair' : `Tap ${S.two.length ? 'one more' : 'two of them'}`, S.two.length < 2); },
  toggle(t) { const i = S.two.indexOf(t); if (i >= 0) S.two.splice(i, 1); else { S.two.push(t); if (S.two.length > 2) S.two.shift(); } tick(); this.knobs(); stir(); },
  tap(x, y) { const t = S.state === 'play' && nearest(S.tracks, x, y); if (t) this.toggle(t); },
  key(d) { const n = S.tracks.length; S.cur = (S.cur + d + n) % n; stir(); }, enter() { if (S.tracks[S.cur]) this.toggle(S.tracks[S.cur]); },
  main() {
    const [a, b] = S.two, m = Lab.mass(S.two);
    if (P[a.id].q + P[b.id].q || Math.abs(m - P.Z.m) > 3) { S.err++; nay(); title(`That makes ${Math.round(m)} GeV`); say(P[a.id].q + P[b.id].q ? 'A Z has no charge, so its two pieces must cancel: one plus and one minus.' : 'Twins, but the wrong weight. The Z has 91 GeV. Try another pair.'); return; }
    pass(`They add up to ${Math.round(m)} GeV. That was a Z.`);
  },
  solve() { const z = L.rounds[S.round]; S.two = S.tracks.filter(t => !z.rest.some(r => r.p === t.p)); this.knobs(); stir(); },
  draw() { S.tracks.forEach((t, i) => View.track(g, Z, t, grow(t), { sel: S.two.includes(t), colour: i === S.cur ? C.magenta : null })); if (grow(S.tracks[0]) < 1) return; for (const t of S.tracks) { badge(t, t.id); const a = angle(t); energyTag(t, .64); } if (S.state !== 'play') View.sticker(g, 'Z', 0, 0, Z * .3); },
},
/* ---------- Find the top of the peak ---------- */
scan: {
  start() { S.pts = []; S.E = 88.5; $('knobs').innerHTML = `<label><span>Energy</span><input id="s" type="range" min="${L.lo}" max="${L.hi}" step=".1" value="88.5"><output></output></label>`; this.input(88.5); this.knobs(); },
  input(v) { S.E = +v; $('knobs').querySelector('output').textContent = S.E.toFixed(1) + ' GeV'; stir(); },
  knobs() { const left = L.runs - S.pts.length; label('main', left ? `Take data (${left})` : 'No time left', !left); label('side', 'This is the top', S.pts.length < 3); },
  main() { const e = S.E, n = 1500 * Lab.peak(e), r = Lab.rng(Math.round(e * 10)); S.pts.push([e, Math.max(0, Math.round(n + Math.sqrt(n) * (r() + r() + r() - 1.5) * 1.6))]); boom(); this.knobs(); const last = S.pts[S.pts.length - 1][1]; title(`${last.toLocaleString('en')} Zs`); say(last >= Math.max(...S.pts.map(p => p[1])) ? 'The most so far. Is there more on either side?' : 'Fewer than before. The top is somewhere else.'); stir(.3); },
  side() { const d = Math.abs(S.E - 91.2); if (d > 1.05) { S.err++; nay(); title('Not the top'); say(S.pts.length < L.runs ? `Take data ${S.E > 91.2 ? 'lower' : 'higher'} and compare.` : `Slide ${S.E > 91.2 ? 'lower' : 'higher'}, the dots show the shape.`); return; } win(Math.max(1, (d < .35 ? 3 : d < .65 ? 2 : 1) - S.err), `You said ${S.E.toFixed(1)}.`); },
  solve() { while (S.pts.length < 3) { this.input(89 + S.pts.length * 1.1); this.main(); } $('s').value = 91.2; this.input(91.2); this.knobs(); },
  draw() {
    const f = frame(L.lo, L.hi, 1650, [86, 88, 90, 92, 94, 96], 'Zs made'); if (S.state === 'won') { g.beginPath(); for (let e = L.lo; e <= L.hi; e += .05) g.lineTo(f.x(e), f.y(1500 * Lab.peak(e))); g.strokeStyle = C.red; g.lineWidth = 4; g.stroke(); }
    g.fillStyle = C.gold; g.fillRect(f.x(S.E) - 3, f.t, 6, f.b - f.t); View.tag(g, S.E.toFixed(1), f.x(S.E), f.t + 12, 15);
    for (const [e, n] of S.pts) { const s = Math.sqrt(n); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.beginPath(); g.moveTo(f.x(e), f.y(n - s)); g.lineTo(f.x(e), f.y(n + s)); g.stroke(); g.fillStyle = C.blue; g.beginPath(); g.arc(f.x(e), f.y(n), 7, 0, TAU); g.fill(); g.stroke(); }
    if (S.state === 'won') View.sticker(g, 'Z', f.x(91.2), f.y(700), Math.min(110, H * .3));
  },
  tap(x, y, px) { if (S.state === 'play') { const f = frame.last, v = Math.round((L.lo + (px - f.l) / (f.r - f.l) * (L.hi - L.lo)) * 10) / 10; this.drag(v); } }, move(x, y, first, px) { this.tap(x, y, px); },
  drag(v) { v = Math.max(L.lo, Math.min(L.hi, v)); $('s').value = v; this.input(v); }, key(d) { this.drag(S.E + d * .1); },
},
/* ---------- Bump or luck? ---------- */
bump: {
  start() { S.data = []; S.runs = 0; S.cut = 0; S.at = L.fluke ? 600 : 110; $('knobs').innerHTML = L.cut ? '<label><span>Drop weak ones</span><input id="s" type="range" min="0" max="45" value="0"><output>off</output></label>' : ''; this.knobs(); stir(); },
  input(v) { S.cut = v / 100; $('knobs').querySelector('output').textContent = +v ? '0.' + String(v).padStart(2, '0') : 'off'; this.count(); this.knobs(); stir(); },
  count() { const B = L.B, a = S.at - B.w / 2, b = S.at + B.w / 2; S.n = 0; for (const [m, c] of S.data) if (c >= S.cut && m >= a && m < b) S.n++; S.b = Lab.expected(B, S.runs, S.cut, a, b); S.sig = S.runs ? Lab.sigma(S.n, S.b) : 0; },
  knobs() { const left = L.runs - S.runs; this.count(); label('main', left ? L.fluke ? 'Take data' : `Take data (${left})` : 'No time left', !left); label('side', 'Claim it', !S.runs); if (L.fluke) { label('third', 'Just luck', !S.runs); $('act').className = 'three'; } },
  main() { S.runs++; for (const e of Lab.photons(L.B, S.runs)) S.data.push(e); boom(); this.knobs(); if (S.runs === 1) say(L.fluke ? 'Drag the window along the chart. The number shows how surprising the count inside is.' : 'Drag the window along the chart, and try the cut. More data makes a real bump stand out.'); stir(.3); },
  side() {
    const hit = Math.abs(S.at - L.B.at) <= 3 && !L.fluke;
    if (S.sig >= 5 && hit) return win(Math.max(1, (S.runs <= 7 ? 3 : S.runs <= 10 ? 2 : 1) - S.err), S.runs > 7 ? `It took you ${S.runs} rounds of data. With a good cut 7 are enough.` : '');
    S.err++; nay(); title(`Only ${S.sig.toFixed(1)} sigma`); say(L.fluke ? 'Newspapers love it, physicists do not. Luck does this somewhere all the time. The rule is five.' : S.runs >= L.runs ? 'Time is up. Move the window and the cut to get the most out of the data.' : 'Not enough to rule out luck. The rule is five sigma. Take more data, move the window or change the cut.');
  },
  third() { this.peak(); if (S.runs >= 5 && S.top < 3) return win(S.err ? S.err > 1 ? 1 : 2 : 3, 'You jumped too early once. Patience gets three stars.'); S.err++; nay(); title('Too early to tell'); say('Maybe it is luck, maybe not. Only more data can tell you.'); },
  peak() { const keepAt = S.at; S.at = 750; this.count(); S.top = S.sig; S.at = keepAt; this.count(); },
  solve() { if (L.cut) { $('s').value = 33; this.input(33); } while (S.runs < 6) this.main(); S.at = L.B.at; this.knobs(); while (L.cut && S.sig < 5 && S.runs < L.runs) this.main(); stir(); },
  tap(x, y, px) { if (S.state !== 'play') return; const f = frame.last, B = L.B; S.at = Math.max(B.lo + B.w / 2, Math.min(B.hi - B.w / 2, B.lo + (px - f.l) / (f.r - f.l) * (B.hi - B.lo))); this.count(); stir(); }, move(x, y, first, px) { this.tap(x, y, px); },
  key(d) { const B = L.B; S.at = Math.max(B.lo + B.w / 2, Math.min(B.hi - B.w / 2, S.at + d * B.w / 10)); this.count(); stir(); },
  draw() {
    const B = L.B, n = Math.round((B.hi - B.lo) / B.bin), h = Array(n).fill(0); for (const [m, c] of S.data) if (c >= S.cut) h[Math.min(n - 1, (m - B.lo) / B.bin | 0)]++;
    const top = Math.max(8, ...h) * 1.28, step = (B.hi - B.lo) / (L.fluke ? 7 : 6), f = frame(B.lo, B.hi, top, Array.from({ length: L.fluke ? 8 : 7 }, (_, i) => B.lo + i * step), 'Pairs of photons');
    g.fillStyle = '#ffc23388'; g.fillRect(f.x(S.at - B.w / 2), f.t, f.x(S.at + B.w / 2) - f.x(S.at - B.w / 2), f.b - f.t);
    h.forEach((v, i) => { const m = B.lo + (i + .5) * B.bin; if (!S.runs) return; g.strokeStyle = C.blue; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x(m), f.y(Math.max(0, v - Math.sqrt(v)))); g.lineTo(f.x(m), f.y(v + Math.sqrt(v))); g.stroke(); g.fillStyle = C.blue; g.beginPath(); g.arc(f.x(m), f.y(v), 4, 0, TAU); g.fill(); });
    if (S.runs) { g.beginPath(); for (let m = B.lo + B.bin / 2; m <= B.hi - B.bin / 2 + .01; m += B.bin / 2) g.lineTo(f.x(m), f.y(Lab.expected(B, S.runs, S.cut, m - B.bin / 2, m + B.bin / 2))); g.strokeStyle = C.red; g.lineWidth = 3; g.stroke(); }
    const wide = f.r - f.l, px = Math.min(30, wide * .085); g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = S.sig >= 5 ? '#09736c' : C.ink; g.font = `400 ${px}px Lemon`; g.strokeStyle = C.white; g.lineWidth = 6; g.lineJoin = 'round'; const big = `${Math.max(0, S.sig || 0).toFixed(1)} sigma`; g.strokeText(big, f.r - 6, f.t + 4); g.fillText(big, f.r - 6, f.t + 4);
    if (S.runs) { g.font = '600 14px Instrument'; g.fillStyle = C.ink; g.fillText(`${S.n} here, ${Math.round(S.b)} expected`, f.r - 6, f.t + 10 + px); }
    if (S.state === 'won' && !L.fluke) View.sticker(g, 'H', f.x(125), f.t + (f.b - f.t) * .72, Math.min(120, H * .32));
  },
},
/* ---------- Turn energy into things ---------- */
beam: {
  start() { S.tracks = []; S.done = L.goals.map(() => false); S.crashes = 0; S.E = L.start; $('knobs').innerHTML = `<label><span>${L.each ? 'Each beam' : 'Both together'}</span><input id="s" type="range" min="0" max="1000" value="${Math.round(1000 * Math.log(L.start / L.lo) / Math.log(L.hi / L.lo))}"><output></output></label><div class="bar" hidden></div>`; this.input($('s').value); label('main', 'Crash!'); },
  input(v) { const e = L.lo * (L.hi / L.lo) ** (v / 1000); S.E = +e.toPrecision(3); $('knobs').querySelector('output').textContent = amount(S.E); $('knobs').querySelector('.bar').hidden = true; },
  main() {
    if (now < S.hold) return;
    /* far above their mass, quarks come out as sprays, no longer as single pairs of pions or protons */
    const total = S.E * (L.each ? 2 : 1), can = Lab.PAIRS.filter(o => o.need <= total && !(total > 5 && ['pi-', 'p'].includes(o.ids[0]))); let o = can[can.length - 1];
    if (L.free) o = can[Math.max(0, can.length - 1 - Math.floor(Math.random() ** 2 * can.length))]; else if (!L.heavy) o = can.find(c => c.ids.join() === L.goals[0].join()) || o;
    S.crashes++; S.hold = now + 1; const p = Lab.split(total, ...o.ids), f = p / (total / 2), phi = Math.random() * TAU, two = ids => ids.map((id, i) => ({ id, p: 2.2 + 24 * f, phi: phi + i * Math.PI })), seed = 1 + Math.random() * 1000 | 0, mix = (ids, lo, hi) => Lab.spread(Lab.balanced(ids, seed, { lo, hi, curve: 7, gap: .5 }), seed);
    S.made = { ids: o.ids, phi, born: now }; let ts, curve = 20;
    if (o.ids[0] === 'tau-') ts = two(['mu-', 'pi+']); else if (o.ids[0] === 'W-') { ts = mix(['e-', 've~', 'jet', 'jet'], 25, 60); curve = 7; } else if (o.ids[0] === 'Z') { ts = mix(['mu-', 'mu+', 'jet', 'jet'], 25, 65); curve = 7; } else if (o.ids[0] === 't') { ts = mix(['jet', 'mu-', 'jet', 'jet', 'vm~', 'jet'], 20, 70); curve = 7; } else ts = two(o.ids);
    S.tracks = trace(ts, curve); boom(.42); stir(3);
    const name = { 'ph': 'Two photons', 'e-': 'An electron and a positron', 'mu-': 'A muon and an antimuon', 'pi-': 'A pair of pions', p: 'A proton and an antiproton', 'tau-': 'A tau and an antitau', 'W-': 'Two W bosons', Z: 'A Z and a Higgs', t: 'A top and an antitop' }[o.ids[0]], m = o.need / total * 100, bar = $('knobs').querySelector('.bar');
    bar.hidden = false; bar.innerHTML = (m > 1 ? `<span class="m" style="width:${m}%">${m > 24 ? 'mass' : ''}</span>` : '') + `<span class="k" style="flex:1">${m < 76 ? 'motion' : ''}</span>`;
    const i = L.goals.findIndex((x, j) => !S.done[j] && x.join() === o.ids.join()); if (i >= 0) S.done[i] = true;
    title(name); if (i < 0) nay(); if (L.free) say((o.need ? `${amount(o.need)} went into mass, ${amount(total - o.need)} into motion.` : `Light has no mass. All ${amount(total)} went into the two flashes.`) + (['tau-', 'W-', 'Z', 't'].includes(o.ids[0]) ? ' They fell apart at once, so you see only what is left of them.' : ''));
    else if (i >= 0 && S.done.every(Boolean)) { if (L.heavy) win(S.crashes <= 3 ? 3 : S.crashes <= 5 ? 2 : 1, `You needed ${S.crashes} crashes. Three are enough.`); else win(S.E <= .125 ? 3 : S.E <= .2 ? 2 : 1, `A lot of energy was left over as motion. Try with less.`); }
    else if (i >= 0) { tone(784, .5, .3); say('That is one from the list. Now the next.'); }
    else say(L.heavy ? S.done.some((d, j) => d && L.goals[j].join() === o.ids.join()) ? 'You have those already.' : 'Too little even for the first one on the list.' : o.ids[0] === 'ph' || S.E < .1057 ? `Not enough for muons. All of the ${amount(total)} went into ${o.ids[0] === 'ph' ? 'light' : 'a light pair and its speed'}.` : '');
  },
  solve() { if (!L.heavy) { $('s').value = Math.round(1000 * Math.log(.115 / L.lo) / Math.log(L.hi / L.lo)); return this.input($('s').value); } const e = [170, 230, 360][S.done.indexOf(false)]; $('s').value = Math.round(1000 * Math.log(e / L.lo) / Math.log(L.hi / L.lo)); this.input($('s').value); },
  draw() {
    for (const t of S.tracks) View.track(g, Z, t, grow(t, .6), { ghost: P[t.id].stop !== 'none' });
    const m = S.made; if (m && now - m.born > .55) { const u = calm.matches ? 1 : Math.min(1, (now - m.born - .55) / .3), late = ['tau-', 'W-', 'Z', 't'].includes(m.ids[0]), r = (late ? .15 : .885) * Z * u, s = late ? Z * .3 * u : Math.max(36, Z * .24) * u; if (late) m.ids.forEach((id, i) => View.sticker(g, id, Math.cos(m.phi + i * Math.PI) * r, Math.sin(m.phi + i * Math.PI) * r, s)); else if (grow(S.tracks[0], .6) > 1) S.tracks.forEach(t => badge(t, t.id, .24)); }
    if (!S.made) { View.sticker(g, 'e-', -Z * .22, 0, Z * .44, -.1); View.sticker(g, 'e+', Z * .22, 0, Z * .44, .1); }
    L.goals.forEach((ids, i) => { const s = Math.min(40, W * .1), y = -H / 2 + 8 + s / 2 + i * (s + 8), x = -W / 2 + 10; g.fillStyle = S.done[i] ? C.gold : C.white; g.beginPath(); g.roundRect(x, y - s / 2, s * 1.75 + 6, s, 10); g.fill(); ids.forEach((id, j) => { g.globalAlpha = S.done[i] ? 1 : .45; View.sticker(g, id, x + s * .52 + j * s * .84, y, s * .92); g.globalAlpha = 1; }); });
  },
},
};

/* the collisions of a stream level */
function events(L) {
  const r = Lab.rng(L.seed), pickOne = a => a[Math.floor(r() * a.length)], out = [], o = { curve: L.curve, lo: 16, hi: 60, gap: .6 }, ev = (ids, x) => { const seed = 1 + r() * 1e6 | 0; return Lab.spread(Lab.balanced(ids, seed, { ...o, ...x }), seed); };
  if (L.rule === 'muon') { const yes = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]; for (let i = 0; i < L.count; i++) out.push({ yes: !!yes[i], tracks: ev(pickOne(yes[i] ? [['mu-', 'jet', 'jet'], ['mu+', 'mu-', 'jet'], ['jet', 'mu+', 'p'], ['mu-', 'jet', 'e+', 'jet']] : [['jet', 'jet'], ['jet', 'jet', 'jet'], ['e-', 'e+', 'jet'], ['p', 'jet', 'e-'], ['ph', 'jet', 'jet']])), why: yes[i] ? 'There was a muon: one track went out through the iron.' : 'No muon there. Nothing got into the red iron.' }); }
  if (L.rule === 'missing') { const yes = [1, 0, 1, 0, 0, 1, 1, 0]; for (let i = 0; i < L.count; i++) { let ts, ids; do { ids = yes[i] ? pickOne([['e-', 've~', 'jet'], ['jet', 'vm', 'jet'], ['mu+', 'vm', 'jet', 'jet']]) : pickOne([['mu-', 'mu+', 'jet'], ['jet', 'jet', 'jet'], ['ph', 'jet', 'e-', 'e+']]); ts = ev(ids, { lo: 18, gap: .8 }); } while (yes[i] && Math.hypot(...Lab.missing(ts)) < 32); out.push({ yes: !!yes[i], tracks: ts, why: yes[i] ? `They do not cancel. A neutrino took ${Math.round(Math.hypot(...Lab.missing(ts)))} GeV that way.` : 'Everything cancels, so nothing is missing.' }); } }
  if (L.rule === 'four') {
    const list = [[1, 125], [0, ['mu-', 'mu+', 'jet', 'jet']], [1, 206], [1, 125.4], [0, ['e-', 'mu+', 'mu-']], [0, ['e-', 'e+', 'ph', 'ph']], [1, 124.6], [0, ['mu-', 'mu+', 'e-', 'jet']], [1, 184], [1, 125.2], [0, ['e-', 'mu+', 'jet', 'jet']]];
    const sets = [['mu-', 'mu-', 'mu+', 'mu+'], ['e-', 'mu-', 'e+', 'mu+'], ['e-', 'e+', 'e-', 'e+']];
    list.forEach(([y, m], i) => { let ts; if (y) { ts = Lab.balanced(sets[i % 3], L.seed + i, { ...o, lo: 14, hi: 50, gap: .7 }); const k = m / Lab.mass(ts); ts.forEach(t => { t.p *= k; }); } else ts = Lab.spread(Lab.balanced(m, L.seed + i, { ...o, gap: .7 }), L.seed + i); out.push({ yes: !!y, tracks: ts, m: y ? m : Lab.mass(ts), why: y ? `Two pairs of twins. Together they weigh ${Math.round(m)} GeV.` : 'That is not two pairs of twins.' }); });
  }
  return out;
}

const PLUS = '<svg viewBox="0 0 30 24" aria-label="and"><path d="M15 4V20M7 12H23" stroke="#1b1f4b" stroke-width="4" stroke-linecap="round"/></svg>', TO = '<svg viewBox="0 0 30 24" aria-label="turns into"><path d="M2 12H26M17 4L26 12L17 20" fill="none" stroke="#c92a20" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const reaction = (a, b, fill = [], cur = -1) => { const f = id => `<figure>${View.svg(id, false)}<figcaption>${P[id].n}</figcaption></figure>`; const long = a.length + b.length + fill.length > 4; return `<div class="eq">${a.map(f).join(PLUS)}${TO}${long ? '<i></i>' : ''}${[...b.map(f), ...fill.map((id, i) => cur < 0 && id ? f(id) : `<button data-slot="${i}" class="${id ? 'full' : ''}" ${i === cur ? 'aria-current="true"' : ''} aria-label="Gap ${i + 1}${id ? ', ' + P[id].n : ''}">${id ? View.svg(id, false) : '?'}</button>`)].join(PLUS)}</div>`; };
const books = (a, b, keys) => { const n = v => v < 0 ? '−' + -v : v > 0 ? '+' + v : '0'; return `<div class="paper books"><table><tr><th scope="col">Count</th><th scope="col">Before</th><th scope="col">After</th></tr>${Lab.BOOKS.filter(k => keys.includes(k[0])).map(([k, t]) => { const x = Lab.count(a, k), y = Lab.count(b, k); return `<tr><td>${t}</td><td>${n(x)}</td><td class="${x === y ? 'ok' : 'no'}">${n(y)} ${x === y ? '✓' : '✗'}</td></tr>`; }).join('')}</table></div>`; };
/* a sheet of paper with axes, filling the stage */
function frame(lo, hi, top, ticks, name) {
  const m = 10, w = Math.min(W - 2 * m, 900), h = Math.min(H - 2 * m, 620), x0 = -w / 2, y0 = -h / 2; g.fillStyle = '#1b1f4b30'; g.beginPath(); g.roundRect(x0, y0 + 4, w, h, 6); g.fill(); g.fillStyle = C.white; g.beginPath(); g.roundRect(x0, y0, w, h, 6); g.fill();
  const l = x0 + 18, r = x0 + w - 18, t = y0 + 30, b = y0 + h - 30, x = v => l + (v - lo) / (hi - lo) * (r - l), y = v => b - v / top * (b - t);
  g.fillStyle = C.ink; g.font = '600 14px Instrument'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(name, x0 + 14, y0 + 17); g.textAlign = 'right'; g.fillText('GeV', x0 + w - 14, y0 + 17); g.textAlign = 'center'; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(l, b); g.lineTo(r, b); for (const v of ticks) { g.moveTo(x(v), b); g.lineTo(x(v), b + 5); g.fillText(v, x(v), b + 16); } g.stroke();
  return frame.last = { l, r, t, b, x, y };
}

/* ---------- Painting ---------- */
let back, backKey = '';
function size() { const b = $('stage').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); W = b.width; H = b.height; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } Z = Math.min(W, H) / 2 * .955; stir(); if (S && K) paint(); }
function paint() {
  if (K.board) return; const d = cv.width / W; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.translate(W / 2, H / 2);
  if (L.k !== 'scan' && L.k !== 'bump') {
    const key = [cv.width, cv.height].join(); if (key !== backKey) { backKey = key; back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; const q = back.getContext('2d'); q.scale(d, d); q.translate(W / 2, H / 2); View.detector(q, Z); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.restore();
    const born = S.tracks[0] && S.tracks[0].born; if (born != null && L.k !== 'fit' && L.k !== 'stream') { K.draw(); flash(born, S.round + 3); return; }
  }
  K.draw();
}
let before = 0;
function loop(ms) { requestAnimationFrame(loop); const t = ms / 1000; now += Math.min(.1, t - before); before = t; if (K.tick) K.tick(); if (dirty || performance.now() / 1000 < busy) { dirty = false; paint(); } }

/* ---------- Input ---------- */
const spot = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left - W / 2, y = e.clientY - b.top - H / 2; return [x / Z, y / Z, x]; };
let held = false;
cv.addEventListener('pointerdown', e => { wake(); held = true; try { cv.setPointerCapture(e.pointerId); } catch {} const [x, y, px] = spot(e); if (K.down) K.down(x, y); else if (K.tap) K.tap(x, y, px); });
cv.addEventListener('pointermove', e => { if (held && K.move) { const [x, y, px] = spot(e); K.move(x, y, false, px); } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { held = false; });
cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (S.state !== 'play') return; if (d && K.key) { e.preventDefault(); K === kinds.balance ? K.key(...d) : K.key(d[0] || d[1]); } if ((e.key === 'Enter' || e.key === ' ') && K.enter) { e.preventDefault(); K.enter(); } });
$('knobs').addEventListener('input', e => { if (S.state === 'play' && K.input) K.input(e.target.value); });
$('knobs').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { wake(); K.pick(b.dataset.pick); } });
$('main').onclick = () => {
  wake(); if (S.state === 'won') return save.at === LEVELS.length - 1 ? levels() : start(save.at + 1); if (S.state === 'lost') return start(save.at);
  if (S.state === 'ok') { S.state = 'play'; S.round++; S.hint = 0; head(); if (S.round) say(L.say); K.start(); hintLabel(); return; }
  K.main();
};
$('side').onclick = () => { wake(); S.state === 'won' ? start(save.at) : K.side(); };
$('third').onclick = () => { wake(); K.third(); };
$('hint').onclick = () => { wake(); if (S.state !== 'play') return; if (S.hint && K.solve) { S.shown = true; K.solve(); say('Like this. Press the red button to go on.'); if (L.k === 'scan') say('Like this. Now press “This is the top”.'); if (L.k === 'bump') say(L.fluke ? 'The bump has melted away. Press “Just luck”.' : 'Like this. Now press “Claim it”.'); } else { S.hint = 1; say(L.hint); } hintLabel(); };
function levels() { $('list').innerHTML = LEVELS.map((l, i) => (l.part ? `<h3>${l.part}</h3>` : '') + `<button data-n="${i}" ${i === save.at ? 'aria-current="true"' : ''}><span>${l.free ? '' : i + 1}</span><span>${l.t}</span>${l.free ? '' : starRow(save.stars[i] || 0)}</button>`).join(''); $('levels').showModal(); const c = $('list').querySelector('[aria-current]'); if (c) c.scrollIntoView({ block: 'center' }); }
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); $('levels').close(); start(+b.dataset.n); } };
$('levelsB').onclick = levels; $('helpB').onclick = () => $('help').showModal();
function book(on) {
  const got = album(), bg = { Quark: '#ffe0b0', Lepton: '#cfe6ff', 'Force carrier': '#d3f2d6', 'One of a kind': '#ffd3e2' };
  $('got').textContent = got.size === 17 ? 'All 17. As far as anyone knows, everything you can see is made and held together by these.' : `You have ${got.size} of 17. Everything you can see is made and held together by these.`;
  $('grid').innerHTML = ALBUM.map(id => `<button data-id="${id}" class="${got.has(id) ? '' : 'none'}" style="background:${bg[P[id].kind]}" aria-pressed="${id === on}">${View.svg(id, false)}<span>${P[id].n}</span></button>`).join('');
  if (on) { const p = P[on], i = LEVELS.findIndex(l => l.give.includes(on)), f = [...FORCES.filter(([k]) => p.f.includes(k)).map(x => x[1].toLowerCase()), 'gravity']; $('card').innerHTML = got.has(on) ? `<h3>${p.n}</h3><p>${p.about}</p><p><b>Mass:</b> ${p.mass}. <b>Feels:</b> ${f.join(', ')}. <b>${on === 'ph' ? 'Idea from' : 'Found in'}</b> ${p.y}.</p>` : `<h3>${p.n}</h3><p>Still missing. You get it in level ${i + 1}, ${LEVELS[i].t}.</p>`; } else $('card').innerHTML = '<p>Tap a sticker to read about it.</p>';
}
$('albumB').onclick = () => { book(); $('album').showModal(); };
$('grid').onclick = e => { const b = e.target.closest('button'); if (b) { book(b.dataset.id); $('grid').querySelector(`[data-id="${b.dataset.id}"]`).focus({ preventScroll: true }); $('card').scrollIntoView({ block: 'nearest' }); } };
document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.className === 'close') d.close(); }); });
const sound = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); sound(); wake(); };

new ResizeObserver(size).observe($('stage'));
View.onReady(() => stir()); for (const id in P) View.img(id); if (document.fonts) document.fonts.ready.then(() => stir());
sound(); start(save.at); requestAnimationFrame(loop);
}
