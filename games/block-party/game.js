'use strict';
const $ = id => document.getElementById(id), E = Engine, { INK, HOODS } = Art;
const load = (k, d) => { try { return localStorage.getItem('block-party-' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('block-party-' + k, v); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, testing = location.search.includes('test');
let at = 0, lap = 0, S = E.create(Streets[0]), mode = 'menu', best = +load('best', 0), reached = Math.min(19, +load('street', 0)), sound = load('sound', '1') === '1', noteLeft = 0, clock = 0, seen = {}, newBest = false;

/* ---------- words ---------- */
const pick = a => a[Math.random() * a.length | 0];
const LOST = {
  edge: ['That was the last roof on the left.', 'Kangaroos can’t fly. Now we know.', 'Mind the gap.'],
  balloon: ['Splash. Party hair ruined.', 'Soaked.', 'Someone upstairs has good aim.'], duvet: ['Flattened by a duvet.', 'Bowled over by bedding.'], hippo: ['Mrs Boom says it is bedtime.', 'Sent to bed without cake.', 'Shh, said the hippo. Loudly.'],
};
const TIPS = { 0: 'Hop on every roof. Watch out for water balloons.', 1: 'Mrs Boom is awake. She wants to sleep, and you are why.', crane: 'With Mrs Boom close behind you, hop onto a crane. She will jump after you.', tortoise: 'Mr Tuck is switching parties off. Catch him.', lolly: 'Catch the ice lolly to freeze the others.' };
const RULES = [null, ['Two hops each', 'It’s ten o’clock, and one hop is not enough. Every roof needs two.'], ['Don’t overdo it', 'It’s midnight. One hop starts the party, and a second hop stops it again.'], ['Two of them', 'It’s three in the morning. Two hops for every roof, and Mr Boom is up as well.'], ['Until sunrise', 'It’s five o’clock. Two hops start the party, and a third takes it one step back.']];
function note(text, secs = 2, big = false) { $('note').textContent = text; $('note').className = big ? 'big' : ''; noteLeft = secs; }
function once(k) { if (seen[k]) return; seen[k] = 1; note(TIPS[k], 5); }
const tile = (n, need, look) => { const c = look.roof[n >= need ? 2 : n ? 1 : 0]; return `<svg viewBox="0 0 60 52"><path fill="${look.left}" d="M2 17l28 15v18L2 35z"/><path fill="${look.right}" d="M58 17L30 32v18l28-15z"/><path fill="${c}" d="M30 2l28 15-28 15L2 17z"/>${n >= need ? '<path fill="#fff" fill-opacity=".55" d="M30 2l14 7.5-14 7.5-14-7.5zM30 17l14 7.5-14 7.5-14-7.5z"/>' : n ? '<path fill="none" stroke="#fff" stroke-width="2.5" d="M30 9l14 8-14 8-14-8z"/>' : ''}</svg>`; };
const ARROW = c => `<svg viewBox="0 0 20 40" style="width:16px"><path fill="none" stroke="${c}" stroke-width="4" d="M5 11l9 9-9 9"/></svg>`;
function steps(st, c) { const look = HOODS[st.hood], a = []; for (let n = 0; n <= st.need; n++) a.push(tile(n, st.need, look)); if (st.rule === 'undo') a.push(tile(st.need - 1, st.need, look)); return a.join(ARROW(c)); }

/* ---------- screen ---------- */
const cv = $('view'), g = cv.getContext('2d'); let W = 1, H = 1, dpr = 1, C = 50, Q = 14, RH = 40, ox = 0, oy = 0, back, blocks, bits = [], pops = [];
const X = x => ox + x * C / 2, Y = r => oy + r * RH, look = () => HOODS[S.street.hood];
function size() {
  const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return; dpr = Math.min(3, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const all = [...S.cells.values(), ...S.street.rows.flatMap((row, r) => [...row].flatMap((ch, x) => ch === 'L' ? [{ r, x }] : []))], lo = Math.min(...all.map(c => c.x)), hi = Math.max(...all.map(c => c.x)), rows = S.street.rows.length - 1;
  const flat = H < 360, side = flat ? 210 : 8, head = flat ? 0 : 44; // a phone on its side has arrows over both ends
  C = Math.min((W - side) / ((hi - lo) / 2 + 1), (H - head) / (1.3 + rows * .7 + .7), 104); Q = C * .275; RH = Math.max(C * .7, Math.min(C * .98, (H - head - C * 2.1) / rows));
  const slack = H - head - (1.3 * C + rows * RH + .75 * C); ox = W / 2 - (lo + hi) / 2 * C / 2; oy = head + 1.3 * C + Math.max(0, slack) * .4; back = blocks = null;
}
const sheet = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const l = c.getContext('2d'); l.scale(dpr, dpr); return [c, l]; };
function paint() {
  if (!back) { const [c, l] = sheet(); Art.sky(l, look(), W, H, S.street.hood); back = c; }
  if (!blocks || blocks.key !== S.taps) {
    const [c, l] = blocks ? [blocks.c, blocks.l] : sheet(); l.clearRect(0, 0, W, H);
    for (const q of S.cells.values()) {
      const floors = [-1, 1].map(d => { for (let k = 1; k < 30; k++) if (E.has(S, q.r + k, q.x + (k % 2 ? d : 0))) return k; return 30; });
      l.save(); l.translate(X(q.x), Y(q.r)); Art.block(l, look(), q.n, S.street.need, C, Q, RH, floors, q.r * 3 + q.x); l.restore();
    }
    blocks = { c, l, key: S.taps };
  }
}
function unit(x, y, sx, sy, f, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx * C / 100, sy * C / 100); f(); g.restore(); }
const shade = (x, r, s = 1) => { g.fillStyle = '#1c153052'; Art.roof((g.save(), g.translate(X(x), Y(r)), g), C * .5 * s, Q * .5 * s); g.fill(); g.restore(); };
const burst = (r, x, n, colours, v = 1) => { if (calm) n = n / 4 | 0; for (let i = 0; i < n; i++) bits.push({ x: X(x), y: Y(r), vx: (Math.random() - .5) * C * 5 * v, vy: -C * (2 + Math.random() * 4) * v, a: Math.random() * 6, s: C * (.05 + Math.random() * .06), c: pick(colours), t: 1.1 }); };

function drawHero() {
  const h = S.hero, p = E.place(h), air = !!h.hop || S.state === 'fall', up = h.dr < 0; let x = X(p.x), y = Y(p.r) + Q * .1 - p.h * C * .55, sx = 1, sy = 1, rot = 0;
  if (S.state === 'ride' || (S.state === 'over' && !E.has(S, h.r, h.x))) return; // drawn with the crane, or gone
  if (S.state === 'fall') { y += h.fall * h.fall * H * 1.5; rot = h.fall * 5; }
  else if (S.state === 'hit' || S.state === 'over') { const u = Math.min(1, (1.5 - S.timer) * 4); sy = 1 - .55 * u; sx = 1 + .35 * u; }
  else if (h.hop) { const u = h.hop.t / h.hop.d; sy = 1 + .1 * Math.sin(u * Math.PI); sx = 2 - sy; rot = up ? 0 : (u - .5) * .35 * h.dx; }
  else if (S.state === 'won') { y -= Math.abs(Math.sin(beat * Math.PI)) * C * .2; }
  else { const b = calm ? 0 : Math.abs(Math.sin(beat * Math.PI)); sy = .96 + .05 * b; sx = 2 - sy; }
  if (S.safe > 0 && S.state === 'play' && clock % .2 < .08 && mode === 'play') g.globalAlpha = .45;
  if (S.state === 'play' || S.state === 'won') shade(p.x, p.r, 1 - p.h * .3);
  unit(x, y, sx * h.dx * .95, sy * .95, () => Art.tilda(g, up, air), rot); g.globalAlpha = 1;
  if (S.state === 'hit') for (let i = 0; i < 4; i++) { const a = clock * 4 + i * 1.57; g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + Math.cos(a) * C * .32, y - C * .72 + Math.sin(a) * C * .09, C * .05, 0, 7); g.fill(); }
}
function drawFoe(f) {
  const p = E.place(f); let x = X(p.x), y = Y(p.r) + Q * .15 - p.h * C * .5, sx = 1, sy = 1, rot = 0, s = f.kind === 'hippo' ? .92 : f.kind === 'tortoise' ? .85 : .9;
  if (f.fall != null) { y += f.fall * f.fall * H * 1.3; rot = f.fall * 4 * f.dx; }
  else if (f.drop > 0) { shade(p.x, p.r, 1.1 - f.drop * .5); y -= f.drop * f.drop * C * 7; }
  else if (f.hop) { const u = f.hop.t / f.hop.d; sy = 1 + .12 * Math.sin(u * Math.PI); sx = 2 - sy; shade(p.x, p.r, .9); if (f.kind === 'duvet' || f.kind === 'balloon') rot = u * Math.PI * 2 * f.dx * (f.kind === 'duvet' ? 1 : 0); }
  else { shade(p.x, p.r); const k = S.freeze ? 0 : Math.sin(clock * 9 + f.id); sy = 1 - .05 * k; sx = 1 + .05 * k; if (f.wake) rot = Math.sin(clock * 40) * .08; }
  const flip = f.kind === 'tortoise' ? f.dx : f.kind === 'duvet' ? -f.dx : 1, mid = f.kind === 'duvet' ? C * .22 : 0; // the duvet rolls about its middle
  g.save(); g.translate(0, -mid); unit(x, y, sx * s * flip, sy * s, () => { g.translate(0, mid * 100 / C / s); Art.foe(g, f.kind); }, rot); g.restore();
  if (f.kind === 'duvet' && !f.fall && !S.freeze) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.font = `700 ${C * .24}px "Familjen Grotesk", sans-serif`; const u = clock * 1.2 % 1; g.globalAlpha = 1 - u; g.strokeText('z', x - C * .5 * -flip * .6, y - C * (.6 + u * .4)); g.fillText('z', x - C * .5 * -flip * .6, y - C * (.6 + u * .4)); g.globalAlpha = 1; }
  if (S.freeze && f.fall == null && f.kind !== 'tortoise') { g.globalAlpha = S.freeze < 1.2 && clock % .24 < .12 ? .25 : .6; g.fillStyle = '#d5f4ff'; g.beginPath(); g.roundRect(x - C * .42, y - C * (f.kind === 'hippo' ? 1.1 : .66), C * .84, C * (f.kind === 'hippo' ? 1.16 : .72), C * .1); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
}
let beat = 0;
function draw() {
  paint(); beat = Sound.beat(clock); const b = Math.floor(beat) % 2, st = S.street;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(back, 0, 0, W, H);
  const h = S.hero, behind = e => e.fall != null && e.dr < 0, late = [];
  if (S.state === 'fall' && h.dr < 0) drawHero(); for (const f of S.foes) if (behind(f) && f.fall) drawFoe(f);
  g.drawImage(blocks.c, 0, 0, W, H);
  for (const q of S.cells.values()) if (q.n >= st.need) { g.save(); g.translate(X(q.x), Y(q.r)); Art.floor(g, look(), C, Q, b); Art.bulbs(g, C, Q, b); Art.dancers(g, C, Q, RH, calm ? 0 : beat, q.r * 3 + q.x); g.restore(); }
  for (const l of S.lifts.values()) late.push([l.r + .1, () => unit(X(l.x) + Math.sin(clock * 1.4 + l.r + l.x) * C * .02, Y(l.r), .9, .9, () => Art.crane(g, -Y(l.r) / C * 112 - 150, look().rope))]);
  if (S.state !== 'fall' || h.dr > 0) late.push([E.place(h).r + .2, drawHero]);
  for (const f of S.foes) if (!behind(f)) late.push([E.place(f).r + (f.fall ? 9 : .3), () => drawFoe(f)]);
  late.sort((p, q) => p[0] - q[0]).forEach(p => p[1]());
  if (S.state === 'ride') {
    const u = 1 - S.timer / E.RIDE, e = u < .82 ? (1 - Math.cos(u / .82 * Math.PI)) / 2 : 1, x0 = X(S.ride.x), y0 = Y(S.ride.r), x1 = X(S.home.x), y1 = Y(S.home.r) - C * .5, x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - Math.sin(e * Math.PI) * C * .5, off = Math.max(0, (u - .86) / .14);
    unit(x, y - off * C, .9, .9, () => Art.crane(g, -y / C * 112 - 250, look().rope, off ? null : () => { g.save(); g.scale(-1, 1); Art.tilda(g, false, false); g.restore(); })); if (off) unit(x, y + C * .5 * off * off, .95, .95, () => Art.tilda(g, false, true));
  }
  for (const p of bits) { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.t * 2); g.fillRect(-p.s, -p.s * .5, p.s * 2, p.s); g.restore(); }
  g.textAlign = 'center'; g.lineJoin = 'round'; for (const p of pops) { g.globalAlpha = Math.min(1, p.t * 3); g.font = `400 ${p.big ? 24 : 15}px "Dela Gothic One", sans-serif`; g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = '#fff'; const y = Y(p.r) - C * 1.05 - (.9 - p.t) * C * .5; g.strokeText(p.n, X(p.x), y); g.fillText(p.n, X(p.x), y); } g.globalAlpha = 1;
}

/* ---------- playing ---------- */
const HEAD = '<svg viewBox="-24 -122 74 74"><g stroke="#fff" stroke-width="9" stroke-linejoin="round" fill="#fff"><path d="M8 -90Q24 -96 32 -86Q46 -80 44 -72Q38 -65 22 -67Q6 -68 8 -90ZM10 -86Q0 -112 9 -117Q19 -110 19 -88ZM19 -88Q18 -114 28 -117Q35 -104 28 -87Z"/></g><path fill="#a34a1d" d="M10 -86Q0 -112 9 -117Q19 -110 19 -88Z"/><path fill="#c9622b" d="M8 -90Q24 -96 32 -86Q46 -80 44 -72Q38 -65 22 -67Q6 -68 8 -90ZM19 -88Q18 -114 28 -117Q35 -104 28 -87Z"/><path fill="#00b8c4" d="M7 -87Q20 -95 32 -87L31 -81Q19 -88 7 -80Z"/><circle cx="29" cy="-77" r="3" fill="#1c1530"/></svg>';
let shown = '';
function hud() {
  $('score').textContent = S.score.toLocaleString('en'); $('best').textContent = best ? 'Best ' + best.toLocaleString('en') : '';
  const l = Math.max(0, S.lives), k = at + '|' + lap + '|' + l; if (k !== shown) { shown = k; $('street').textContent = `${at + 1 + lap * 20}. ${S.street.name}`; $('lives').innerHTML = HEAD.repeat(Math.min(l, 7)); $('lives').ariaLabel = l === 1 ? '1 life' : l + ' lives'; $('goal').innerHTML = steps(S.street, '#fff'); $('goal').ariaLabel = S.street.need === 1 ? 'One hop starts the party' : 'Two hops start the party'; }
  for (const b of $('pad').children) { const to = E.leads(S, ...b.dataset.d.split(',').map(Number)); b.classList.toggle('edge', mode === 'play' && !to); b.classList.toggle('crane', mode === 'play' && to === 'crane'); }
}
function theme() { const k = look(); document.documentElement.style.setProperty('--bar', k.bar); document.querySelector('meta[name=theme-color]').content = k.bar; }
function music() { const run = mode === 'play' && S.state !== 'over'; Sound.set(E.done(S) / S.cells.size, S.street.hood, run, S.freeze > 0 || S.state === 'fall' || S.state === 'hit'); }
function setMode(m) { mode = m; $('pause').hidden = m !== 'play' && m !== 'paused'; $('pause').textContent = m === 'paused' ? 'Resume' : 'Pause'; $('hud').hidden = m === 'menu'; document.body.classList.toggle('menu', m === 'menu'); $('card').hidden = m === 'play'; document.body.classList.toggle('playing', m === 'play'); music(); hud(); }
function card(title, text, go, act, { rule = '', more = false, big = false } = {}) { $('title').textContent = title; $('title').className = big ? '' : 'small'; $('text').textContent = text; $('rule').className = 'steps'; $('rule').innerHTML = rule; $('go').textContent = go; $('go').onclick = () => { Sound.wake(); act(); }; $('more').hidden = !more; note(''); if (!testing) $('go').focus({ preventScroll: true }); }
function begin(i, keep) { // set a street up; keep carries score and lives over
  at = i; S = E.create(Streets[i], keep ? { score: S.score, lives: S.lives, hurry: 1 + lap * .2 } : { hurry: 1 + lap * .2 }); if (!lap && i > reached) { reached = i; save('street', i); } bits = []; pops = []; back = blocks = null; theme(); size();
  const r = RULES[S.street.hood], start = () => { setMode('play'); note(S.street.name, 1.8, true); if (i === 0) setTimeout(() => mode === 'play' && at === 0 && once(0), 1900); };
  if (r && (i % 4 === 0 || !keep)) { setMode('card'); card(r[0], r[1], 'Hop on', start, { rule: steps(S.street, INK) }); } else start();
}
function newGame(i) { lap = 0; newBest = false; begin(i, false); }
function menu() { at = reached; S = E.create(Streets[at], {}); let n = 0; for (const c of S.cells.values()) if (n++ % 3) c.n = S.street.need; theme(); size(); setMode('menu'); card('Block Party', 'Tilda hops from roof to roof and starts a party on every one. Mrs Boom in number 9 would like to sleep.', reached ? `Play street ${reached + 1}` : 'Play', () => newGame(reached), { more: true, big: true }); }
function pause() { if (mode === 'play') { setMode('paused'); card('Paused', `${E.done(S)} of ${S.cells.size} roofs are partying.`, 'Resume', () => setMode('play'), { more: true }); } else if (mode === 'paused') setMode('play'); }

function hear(e) {
  const k = look();
  if (e.type === 'points') { if (e.n >= 100) pops.push({ ...e, t: 1.3, big: true }); if (S.score > best) { best = S.score; newBest = true; } return; }
  if (e.type === 'party' || e.type === 'warm' || e.type === 'dull') { S.taps++; if (e.type === 'party') burst(e.r, e.x, 10, ['#fff', k.roof[2], '#ffd23f', '#2fd0b5'], .6); }
  if (e.type === 'lost') { Sound.play(e.how === 'balloon' ? 'splash' : 'lost'); if (e.how === 'balloon') { const p = E.place(S.hero); burst(p.r, p.x, 26, ['#1ea5ff', '#8fd3ff', '#fff']); S.foes = S.foes.filter(f => f.kind !== 'balloon' || Math.hypot(E.place(f).x - p.x, E.place(f).r - p.r) > 1.2); } note(pick(LOST[e.how] || LOST.edge), 1.5); try { navigator.vibrate?.(60); } catch {} return; }
  if (e.type === 'spawn' && (e.kind === 'tortoise' || e.kind === 'lolly')) once(e.kind);
  if (e.type === 'awake') { if (!seen[1]) once(1); else if (S.lifts.size) once('crane'); }
  if (e.type === 'puff') { burst(e.r, e.x, 6, ['#fff'], .5); return; }
  if (e.type === 'goodnight') { note('Goodnight, Mrs Boom.', 2); seen.crane = 1; }
  if (e.type === 'extra') note('Extra life!', 1.8);
  if (e.type === 'won') { save('best', best); for (const c of S.cells.values()) burst(c.r, c.x, 5, ['#fff', '#ffd23f', '#ff2f6d', '#2fd0b5']); note(e.cranes ? `The whole street is up! ${e.cranes} unused ${e.cranes > 1 ? 'cranes' : 'crane'}, +${e.cranes * 250}` : 'The whole street is up!', 2.5); }
  if (e.type === 'over') { save('best', best); setMode('over'); card(newBest ? 'New best score' : 'Party’s over', `${S.score.toLocaleString('en')} points, and street ${at + 1 + lap * 20} got ${E.done(S)} of ${S.cells.size} roofs going.`, 'Try this street again', () => { newBest = false; begin(at, false); }, { more: true }); }
  Sound.play(e.type);
}
function tick(dt) {
  clock += dt; if (noteLeft > 0 && (noteLeft -= dt) <= 0) $('note').textContent = '';
  for (const p of bits) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += C * 11 * dt; p.a += dt * 5; } bits = bits.filter(p => p.t > 0); for (const p of pops) p.t -= dt; pops = pops.filter(p => p.t > 0);
  if (mode !== 'play') return;
  if (held && S.state === 'play' && !S.hero.hop && clock > heldAt + .22) hop(...held, true);
  E.tick(S, dt); const evs = S.events; S.events = []; for (const e of evs) hear(e); if (evs.length || S.hero.hop) hud(); if (evs.length) music();
  if (S.state === 'next' && mode === 'play') {
    if (at < 19) begin(at + 1, true);
    else { setMode('card'); card(lap ? 'Another sunrise' : 'The sun is up', `All twenty streets partied until morning. ${S.score.toLocaleString('en')} points. Tomorrow night Mrs Boom will be faster.`, 'Party on', () => { lap++; begin(0, true); }); }
  }
}

/* ---------- hands ---------- */
let held = null, heldAt = 0;
function hop(dr, dx, again) { if (mode !== 'play') return; if (again && !E.leads(S, dr, dx)) return; E.move(S, dr, dx); hud(); } // holding on never walks off the edge
for (const b of $('pad').children) {
  const d = b.dataset.d.split(',').map(Number), up = () => { b.classList.remove('down'); if (held === d) held = null; };
  b.addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); b.classList.add('down'); hop(...d); held = d; heldAt = clock; });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, up); b.addEventListener('click', e => { if (e.detail === 0) hop(...d); }); b.addEventListener('contextmenu', e => e.preventDefault());
}
let finger = null;
cv.addEventListener('pointerdown', e => { Sound.wake(); finger = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => {
  if (!finger || e.pointerId !== finger.id) return; const x = e.clientX - finger.x, y = e.clientY - finger.y; if (Math.hypot(x, y) < 26) return;
  let d = [y < 0 ? -1 : 1, x < 0 ? -1 : 1]; const lean = Math.abs(x) / (Math.abs(x) + Math.abs(y)); // a swipe that is nearly straight goes where there is a roof
  if (!E.leads(S, ...d)) { const o = lean < .22 ? [d[0], -d[1]] : lean > .78 ? [-d[0], d[1]] : null; if (o && E.leads(S, ...o)) d = o; }
  finger = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true, wait: true }; if (clock - (finger.at || 0) > .1) hop(...d);
});
cv.addEventListener('pointerup', e => { if (!finger || finger.moved) { finger = null; return; } finger = null; const b = cv.getBoundingClientRect(), h = E.where(S.hero), x = e.clientX - b.left - X(h.x), y = e.clientY - b.top - Y(h.r) + C * .15, d = [y < 0 ? -1 : 1, x < 0 ? -1 : 1]; if (E.leads(S, ...d)) hop(...d); });
cv.addEventListener('pointercancel', () => finger = null);
const KEYS = { KeyQ: [-1, -1], KeyW: [-1, 1], KeyA: [1, -1], KeyS: [1, 1], Numpad7: [-1, -1], Numpad9: [-1, 1], Numpad1: [1, -1], Numpad3: [1, 1], ArrowLeft: [-1, -1], ArrowUp: [-1, 1], ArrowDown: [1, -1], ArrowRight: [1, 1] };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyP' || e.code === 'Escape') { pause(); return; }
  const d = KEYS[e.code]; if (!d || mode !== 'play') return; e.preventDefault(); if (e.repeat) return; Sound.wake(); hop(...d); held = d; heldAt = clock;
});
addEventListener('keyup', e => { if (KEYS[e.code] && held === KEYS[e.code]) held = null; }); addEventListener('blur', () => held = null);
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());

$('pause').onclick = () => { Sound.wake(); pause(); };
const soundText = () => { $('sound').textContent = sound ? 'Sound on' : 'Sound off'; $('sound').ariaPressed = String(sound); }; $('sound').onclick = () => { sound = !sound; save('sound', sound ? '1' : '0'); Sound.mute(!sound); soundText(); music(); };
$('helpB').onclick = () => $('help').showModal();
$('streetsB').onclick = () => { $('list').replaceChildren(...Streets.map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', HOODS[s.hood].roof[2]); b.innerHTML = `<i>${i + 1}</i>`; b.append(s.name); b.disabled = i > reached; b.onclick = () => { $('streets').close(); Sound.wake(); newGame(i); }; return b; })); $('streets').showModal(); };
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); Sound.sleep(); } else Sound.wake(); });
new ResizeObserver(() => { size(); draw(); }).observe($('stage'));

Sound.mute(!sound); soundText(); menu();
let last = 0; function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (dt > .02) { tick(dt / 2); tick(dt / 2); } else tick(dt); draw(); requestAnimationFrame(frame); }
if (testing) window.game = { tick, draw, hop, newGame, setMode, get S() { return S; }, get mode() { return mode; }, set lap(v) { lap = v; }, C: () => C }; else requestAnimationFrame(frame);
