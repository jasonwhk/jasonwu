'use strict';
{
const $ = id => document.getElementById(id), B = Bridge, KEY = 'trip-trap';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), FREE = LEVELS.length - 1;
const NAME = { road: 'Road', timber: 'Timber', rope: 'Rope' }, LETTER = { r: 'road', t: 'timber', c: 'rope' };

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, best: {}, plan: {}, sound: true, mirror: true, record: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

/* ---------- The level ---------- */
let L, ms, past, mode, sim, kind, peaks, crack, bet, ghosts, axes, reads, cursor, slow, party, kg, held, said, t0 = 0, dirty = true;

const setMsg = t => { t = t.replace(/(\d) (kilos|kr|steps)/g, '$1\u00a0$2'); if ($('msg').textContent !== t) $('msg').textContent = t; };
function start(n) {
  save.at = Math.max(0, Math.min(FREE, n | 0)); keep(); L = LEVELS[save.at];
  ms = []; for (const m of B.read(L.fix || '')) ms = B.add(L, ms, { ...m, fixed: true });
  for (const m of B.read(save.plan[save.at] ?? L.old ?? '')) ms = B.add(L, ms, m);
  past = []; mode = 'plan'; sim = null; peaks = new Map(); crack = null; bet = null; ghosts = []; axes = []; reads = null; cursor = null; party = null; held = 0;
  kind = LETTER[L.mats[0]] || null; if (kind === 'road' && ms.some(m => m.k === 'road')) kind = LETTER[L.mats[1]] || 'road';
  $('name').textContent = L.free ? L.t : `${save.at + 1}. ${L.t}`; setMsg(L.say); size(); labels();
}
const hasTroll = () => L.go.some(w => (w.who || w) === 'troll');
const over = () => !L.bet && B.cost(ms) > L.kr;
function labels() {
  const run = mode === 'run', plan = mode === 'plan', won = mode === 'won';
  for (const b of $('kinds').children) { b.hidden = !L.mats.includes({ road: 'r', timber: 't', rope: 'c' }[b.dataset.k]); b.setAttribute('aria-pressed', b.dataset.k === kind); b.disabled = !plan; }
  $('kinds').hidden = !L.mats || won; $('mirror').hidden = !L.mirror || won; $('mirror').disabled = !plan; $('mirror').setAttribute('aria-pressed', save.mirror);
  $('go').textContent = won ? (save.at < FREE - 1 ? 'Next level' : 'How strong can you build?') : run ? 'Stop' : mode === 'lost' ? (L.bet ? 'Try again' : 'Repair') : 'Go'; $('go').classList.toggle('wide', won); $('go').classList.toggle('small', mode === 'lost' && !L.bet);
  $('undo').disabled = !plan || !past.length; $('clear').disabled = !plan || !!L.bet || !ms.some(m => !m.fixed) && !L.old; $('hint').disabled = !plan || !!L.bet || !!L.free;
  $('purse').textContent = L.bet ? '' : `${B.cost(ms)} of ${L.kr} kr`; $('purse').classList.toggle('over', over());
  dirty = true;
}
const remember = () => { past.push(ms); if (past.length > 200) past.shift(); };
function changed() { save.plan[save.at] = B.write(ms.filter(m => !m.fixed)); keep(); ghosts = ghosts.filter(g => !ms.some(m => B.id(m) === B.id(g) && m.k === g.k)); axes = axes.filter(i => ms.some(m => B.id(m) === i)); reads = null; labels(); }
const flip = m => ({ ...m, a: L.w - m.a, c: L.w - m.c }), mirrored = () => L.mirror && save.mirror;
function put(m) { ms = B.add(L, ms, m); if (mirrored() && B.fits(L, flip(m))) ms = B.add(L, ms, flip(m)); }
function take(m) {
  if (m.fixed) { setMsg('This piece belongs to the bridge. It stays.'); thud(); return; }
  remember(); const gone = [B.id(m)]; if (mirrored()) gone.push(B.id(flip(m))); ms = ms.filter(o => o.fixed || !gone.includes(B.id(o))); snipSound(); changed();
}

/* ---------- The test ---------- */
function test() {
  audio(); reads = null; cursor = null; ghosts = []; axes = []; peaks = new Map(); crack = null; said = null; slow = 0; party = null;
  const go = L.free ? [{ who: 'gruff', kg, v: 2.6 }] : L.go;
  sim = B.build(L, ms, go); mode = 'run'; if (!L.free) setMsg(L.bet ? 'Here we go. Watch the colours.' : 'Red is pulled, blue is squashed. Tap a piece to read it.'); labels();
}
function go() {
  if (mode === 'won') { start(save.at + 1); return; }
  if (mode === 'run') { finish('plan'); setMsg(L.say); return; }
  if (mode === 'lost') { finish('plan'); if (L.bet) { bet = null; setMsg(L.say); } labels(); return; }
  if (L.bet && bet == null) { setMsg('First tap the piece you think will snap.'); thud(); return; }
  if (L.free) { kg = 250; held = 0; setMsg('Gruff weighs 250 kilos. For now.'); }
  test();
}
function finish(to) { if (sim) for (const e of sim.es) if (!e.half) peaks.set(B.id(ms[e.i]), e.peak); sim = to === 'plan' ? null : sim; mode = to; reads = null; labels(); }
/* Say in words why it went wrong. */
function verdict() {
  const f = sim.first; if (!f) {
    if (sim.is === 'stuck') return 'The road doesn’t reach the other side yet.';
    if (sim.who.some(w => w.is === 'fall') && !ms.some(m => m.k !== 'road')) return 'There was nothing left to walk on. The road has to go all the way.';
    return 'Nothing snapped. The bridge just folded up, because its joints can turn. Close the squares with triangles.';
  }
  const m = ms[f.i], l = B.len(m), n = Math.round(f.how === 'push' ? B.push(m) : B.pull(m));
  if (m.k === 'road') return f.how === 'pull' ? 'The road was the first to snap. It sagged, and a sagging road pulls very hard on itself. Hold its joints up from below or above.' : 'The road was the first to snap. It got squashed between the other pieces. Give that push another way to go.';
  if (f.how === 'pull') return `The first to snap was a ${m.k === 'rope' ? 'rope' : 'beam'}, pulled with more than ${n} kilos. A steeper one would pull less for the same load, or let a second one share it.`;
  return l > 1.6 ? `The first to go was a beam of ${l.toFixed(1)} steps, squashed until it bowed out. At that length it only holds ${n} kilos. Use a shorter one, or fix its middle with a brace.` : `The first to go was a short beam, squashed with more than ${n} kilos. Share the load over more beams.`;
}
function over1() { // the test has ended
  const s = sim;
  if (L.bet) {
    const m = s.first && ms[s.first.i], right = m && L.ans.includes(B.id(m)); crack = m ? B.id(m) : null; finish(right && L.ans.includes(bet) ? 'won' : 'lost');
    if (mode === 'won') { save.done[save.at] = 1; save.best[save.at] = 0; keep(); say('Lucky guess.'); fanfare(); setMsg(L.why); } else { say('Ha!'); setMsg('Wrong piece! Look which one broke, and try to work out why before you bet again.'); }
    labels(); return;
  }
  if (L.free) {
    if (s.is === 'won' && !over()) { held = kg; if (kg > save.record) { save.record = kg; keep(); } kg = Math.round(kg * 1.2 / 10) * 10; test(); setMsg(`${held} kilos made it. He ate well. Now ${kg} kilos.`); return; }
    finish('lost'); crack = s.first ? B.id(ms[s.first.i]) : null;
    setMsg(over() ? `It costs more than ${L.kr} kr. Take something out first.` : held ? `Your bridge carried ${held} kilos.${held >= save.record ? ' That is your best so far!' : ` Your best is ${save.record}.`} ${verdict()}` : verdict()); return;
  }
  if (s.is === 'won' && over()) { finish('lost'); say('Too dear!'); setMsg(`It holds! But it costs ${B.cost(ms)} kr and you have ${L.kr}. Find something to leave out or make cheaper.`); return; }
  if (s.is === 'won') {
    const c = B.cost(ms), cheap = c <= L.par, first = !save.done[save.at]; finish('won'); save.done[save.at] = 1; save.best[save.at] = Math.min(c, save.best[save.at] ?? 1e9); keep(); party = performance.now(); fanfare();
    say(save.at === FREE - 1 ? 'Home at last.' : cheap ? 'Cheaper than mine? Hmph.' : `I’d do it for ${L.par} kr.`); setMsg(L.why); labels(); return;
  }
  finish('lost'); crack = s.first ? B.id(ms[s.first.i]) : null; setMsg(verdict()); labels();
}
const say = (t, s = 5) => { said = { t, until: performance.now() + s * 1000 }; };

/* ---------- Fingers ---------- */
const canvas = $('view'), g = canvas.getContext('2d'); let back = document.createElement('canvas');
let v = { W: 1, H: 1, S: 40, X: x => x, Y: y => y }, dpr = 1, drag = null;
const spot = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - v.ox) / v.S, (v.oy - (e.clientY - r.top)) / v.S]; };
const joints = () => [...B.joints(L, ms).values()];
function nearJoint(x, y, d) { let b = null; for (const j of joints()) { const q = Math.hypot(j[0] - x, j[1] - y); if (q < d) { d = q; b = j; } } return b; }
function nearPiece(x, y, d) { let b = null; ms.forEach((m, i) => { const dx = m.c - m.a, dy = m.d - m.b, t = Math.max(.12, Math.min(.88, ((x - m.a) * dx + (y - m.b) * dy) / (dx * dx + dy * dy))), q = Math.hypot(m.a + dx * t - x, m.b + dy * t - y); if (q < d) { d = q; b = i; } }); return b; }
/* The best end for a piece that starts at a and reaches for the finger. */
function aim(a, x, y, k) {
  let best = null, d = Math.hypot(x - a[0], y - a[1]) < .45 ? 0 : 1e9; const n = Math.ceil(B.MAT[k].max);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const m = { k, a: a[0], b: a[1], c: a[0] + i, d: a[1] + j }; if ((!i && !j) || !B.fits(L, m)) continue; const q = Math.hypot(m.c - x, m.d - y); if (q < d) { d = q; best = m; } }
  return best;
}
canvas.addEventListener('pointerdown', e => {
  if (drag) return; audio(); cursor = null; const [x, y] = spot(e); drag = { id: e.pointerId, x, y, moved: false };
  if (mode === 'plan' && kind && L.mats) { const j = nearJoint(x, y, Math.min(.75, Math.max(.6, 30 / v.S))); if (j) drag.from = [j[0], j[1]]; else { const q = [Math.round(x), Math.round(y)]; if (B.inside(L, ...q) && !B.blocked(L, { a: q[0], b: q[1], c: q[0], d: q[1] })) drag.from = q; } }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return; const [x, y] = spot(e);
  if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) * v.S < 9) return; drag.moved = true; if (!drag.from) return;
  if (kind === 'road') while (Math.abs(x - drag.from[0]) > 2.6) { // a long pull lays plank after plank
    const sx = Math.sign(x - drag.from[0]), m = { k: 'road', a: drag.from[0], b: drag.from[1], c: drag.from[0] + 2 * sx, d: Math.round(Math.max(drag.from[1] - 1, Math.min(drag.from[1] + 1, y))) };
    if (Math.abs(y - drag.from[1]) < .9) m.d = drag.from[1]; if (!B.fits(L, m)) break; if (!drag.laid) remember(); drag.laid = true; put(m); tick(); changed(); drag.from = [m.c, m.d];
  }
  const was = drag.m && B.id(drag.m); drag.m = aim(drag.from, x, y, kind); if (drag.m && B.id(drag.m) !== was) tickSoft(); dirty = true;
});
function lay(m) {
  const before = B.write(ms); const was = ms; put(m); if (B.write(ms) === before) { ms = was; return false; }
  return was;
}
function up(e, cancelled) {
  if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; dirty = true; if (cancelled) return;
  if (d.moved) { if (d.m) { const was = lay(d.m); if (was) { if (!d.laid) past.push(was); knock(); changed(); if (over()) setMsg(`That is over your ${L.kr} kr. You can still try it, but it won’t count.`); else if (/^That is over/.test($('msg').textContent)) setMsg(L.say); } } else if (mode === 'plan' && !kind && !L.bet) setMsg('You can only take pieces out here. Tap one.'); return; }
  tapAt(d.x, d.y);
}
canvas.addEventListener('pointerup', e => up(e)); canvas.addEventListener('pointercancel', e => up(e, true));
function tapAt(x, y) {
  const room = Math.max(.35, 20 / v.S);
  if (mode === 'lost' && !L.bet) { go(); return; }
  if (mode === 'run' || mode === 'lost') { // read a piece
    let b = null, d = room * 1.3; for (const e of sim.es) { if (e.gone) continue; const p = sim.ns[e.p], q = sim.ns[e.q], dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy))), z = Math.hypot(p.x + dx * t - x, p.y + dy * t - y); if (z < d) { d = z; b = e; } }
    reads = b; if (b) tellForce(); return;
  }
  const i = nearPiece(x, y, room); if (i == null || mode !== 'plan') { if (mode === 'plan' && kind && nearJoint(x, y, room)) setMsg('Drag from this bolt to a dot to add a piece.'); return; }
  if (L.bet) { if (ms[i].k === 'road') { setMsg('Not the road. Pick a post or a rope.'); return; } bet = B.id(ms[i]); knock(); setMsg(`Your bet is on this ${ms[i].k === 'rope' ? 'rope' : 'post'}. Press Go.`); dirty = true; return; }
  take(ms[i]);
}
function tellForce() { const e = reads, r = Math.round(Math.abs(e.r || 0) * 100), n = Math.round(Math.abs(e.s) / 5) * 5; setMsg(r < 2 ? `${NAME[e.k]}: carries next to nothing right now.` : `${NAME[e.k]}: ${e.s > 0 ? 'pulled' : 'squashed'} with ${n} kilos. That is ${r}% of what it can take.`); }

canvas.addEventListener('keydown', e => {
  const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], del = e.key === 'Delete' || e.key === 'Backspace', ok = e.key === 'Enter' || e.key === ' ';
  if (!by && !del && !ok) return; e.preventDefault(); audio(); dirty = true; if (mode !== 'plan') { if (ok) go(); return; }
  if (!cursor) { cursor = { x: 0, y: 0 }; if (by) return; }
  if (by) { let x = cursor.x + by[0], y = cursor.y + by[1]; if (x >= -1 && x <= L.w + 1 && y >= -4 && y <= 4) { cursor.x = x; cursor.y = y; } return; }
  const { x, y } = cursor;
  if (del) { const t = ms.filter(m => !m.fixed && ((m.a === x && m.b === y) || (m.c === x && m.d === y))); if (t.length) { remember(); ms = ms.filter(m => !t.includes(m)); snipSound(); changed(); } return; }
  if (L.bet) { const i = nearPiece(x, y, .8); if (i != null) { const m = ms[i]; tapAt((m.a + m.c) / 2, (m.b + m.d) / 2); } return; }
  if (!cursor.from) { if (kind) cursor.from = [x, y]; return; }
  const m = { k: kind, a: cursor.from[0], b: cursor.from[1], c: x, d: y }; cursor.from = null; if (!B.fits(L, m)) { if (B.len(m)) { setMsg('That piece doesn’t fit there.'); thud(); } return; }
  const was = lay(m); if (was) { past.push(was); knock(); changed(); }
});
canvas.addEventListener('blur', () => { cursor = null; dirty = true; });

/* ---------- Drawing ---------- */
function size() {
  const r = canvas.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(3, devicePixelRatio || 1); const W = r.width, H = r.height;
  canvas.width = back.width = Math.round(W * dpr); canvas.height = back.height = Math.round(H * dpr);
  const deep = L.deep || 5, pins = L.pins || [], top = Math.max(1.9, (L.h || 0) + 1.8, L.y0 === 0 && !pins.some(p => p[1] > 2) && !L.mats.includes('t') ? 1.9 : 0, ...pins.map(p => p[1] + .7), L.bet || L.only || !L.mats ? 2.2 : (L.y1 ?? 3) + .4), low = deep + .9;
  const side = pins.some(p => p[0] < 0 || p[0] > L.w) ? 1.65 : 1.35, S = Math.min(W / (L.w + side * 2), H / (top + low), 92), spare = H - (top + low) * S;
  v = { W, H, S, ox: (W - L.w * S) / 2, oy: top * S + spare * .5 }; v.X = x => v.ox + x * v.S; v.Y = y => v.oy - y * v.S;
  const b = back.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); Art.land(b, v, L); dirty = true;
}
const flipBow = m => (m.a * 3 + m.b * 5 + m.c + m.d) & 1;
function walker(w, now) {
  const { S, X, Y } = v, big = w.who === 'gruff' && L.free ? Math.cbrt(w.kg / 250) : 1; g.save(); g.translate(X(w.x), Y(w.y) - (w.is === 'fall' ? 0 : S * .07)); g.scale(S, S); g.rotate(w.is === 'fall' ? -w.a : -Math.atan(w.a || 0) * .9); if (big !== 1) g.scale(big, big);
  const worst = sim ? sim.worst || 0 : 0, o = { step: w.step, go: mode !== 'plan' && w.go > 0, t: now / 1000, fall: w.is === 'fall' && !w.wet, worry: w.is === 'fall' || (worst > .8 && w.x > 0 && w.x < L.w) };
  if (w.who === 'cart') Art.cart(g, o); else if (w.who === 'troll') Art.troll(g, { ...o, shock: w.is === 'fall' }); else Art.goat(g, w.who, o); g.restore();
}
function draw(now) {
  const { W, H, S, X, Y } = v, t = calm.matches ? 0 : now / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (sim && !calm.matches && slow > 0) g.translate((Math.random() - .5) * slow * 6, (Math.random() - .5) * slow * 6);
  Art.ripples(g, v, L, t, false); if (L.ship) Art.ship(g, v, L, t);
  const isTroll = hasTroll();
  if (!isTroll) trollSits(now, t);
  if (mode === 'plan') { grid(); }
  const who = sim ? sim.who : B.build(L, [], L.go).who;
  if (sim) {
    let worst = 0; for (const e of sim.es) if (!e.gone) worst = Math.max(worst, Math.abs(e.r || 0)); sim.worst = worst;
    const list = [...sim.es].sort((a, b) => (a.k === 'road') - (b.k === 'road') || (a.k === 'timber') - (b.k === 'timber'));
    for (const e of list) { if (e.gone && !e.half) continue; const a = sim.ns[e.p], b = sim.ns[e.q], sh = Math.abs(e.r || 0) > .85 && mode === 'run' && !calm.matches ? Math.sin(now * .09 + e.i) * S * .018 : 0; Art.piece(g, e.k, X(a.x), Y(a.y) + sh, X(b.x), Y(b.y) + sh, S, e.half ? 0 : e.r, { slack: e.k === 'rope' && !e.half && !(e.r > .004), flip: flipBow(ms[e.i]), plain: e.half }); }
    for (const n of sim.ns.slice(0, sim.ns.length)) if (n.own !== undefined && (n.pin || sim.es.some(e => !e.half && !e.gone && (sim.ns[e.p] === n || sim.ns[e.q] === n)))) Art.bolt(g, X(n.x), Y(n.y), S, n.pin);
    if (reads && !reads.gone) { const a = sim.ns[reads.p], b = sim.ns[reads.q]; ring(a, b); }
    for (const [x, y] of B.anchors(L)) if (!sim.ns.some(n => n.pin && n.x === x && n.y === y)) Art.bolt(g, X(x), Y(y), S, true);
  } else {
    for (const m of [...ms].sort((a, b) => (a.k === 'road') - (b.k === 'road') || (a.k === 'timber') - (b.k === 'timber'))) { const i = B.id(m), r = peaks.get(i) || 0; Art.piece(g, m.k, X(m.a), Y(m.b), X(m.c), Y(m.d), S, r, { flip: flipBow(m) }); }
    for (const m of ghosts) { g.globalAlpha = .55; Art.piece(g, m.k, X(m.a), Y(m.b), X(m.c), Y(m.d), S, 0, { plain: true }); g.globalAlpha = 1; }
    for (const i of axes) { const m = ms.find(m => B.id(m) === i); if (m) cross(X((m.a + m.c) / 2), Y((m.b + m.d) / 2), S * .2, '#fbeecb'); }
    if (crack) { const m = ms.find(m => B.id(m) === crack); if (m) { const x = X((m.a + m.c) / 2), y = Y((m.b + m.d) / 2); burst(x, y, Math.max(11, S * .3)); } }
    if (bet) { const m = ms.find(m => B.id(m) === bet); ring({ x: m.a, y: m.b }, { x: m.c, y: m.d }); }
    if (drag && drag.moved && drag.from && kind) reach();
    for (const [x, y, p] of joints()) Art.bolt(g, X(x), Y(y), S, p);
    if (drag && drag.moved && drag.m) { const m = drag.m; tag(`${B.price(m)} kr`, X(m.c), Y(m.d)); }
    if (cursor) { g.strokeStyle = '#1d4cc4'; g.lineWidth = 3; g.beginPath(); g.arc(X(cursor.x), Y(cursor.y), S * .3, 0, 7); g.stroke(); if (cursor.from) { g.setLineDash([6, 5]); g.beginPath(); g.moveTo(X(cursor.from[0]), Y(cursor.from[1])); g.lineTo(X(cursor.x), Y(cursor.y)); g.stroke(); g.setLineDash([]); } }
  }
  const dry = who.filter(w => !w.wet), wet = who.filter(w => w.wet); [...dry].reverse().forEach(w => walker(w, now)); wet.forEach(w => walker(w, now));
  Art.ripples(g, v, L, t, true);
  if (sim) for (const d of drops) { g.fillStyle = '#d5efdc'; g.strokeStyle = Art.INK; g.lineWidth = 1.5; g.beginPath(); g.arc(X(d.x), Y(d.y), S * d.r, 0, 7); g.fill(); g.stroke(); }
  if (party) confetti(now);
  if (said && now < said.until) { const w = isTroll && sim && sim.who.find(w => w.who === 'troll'); if (w) Art.bubble(g, said.t, X(w.x), Math.max(44, Y(w.y + 2.6)), W, 20); else Art.bubble(g, said.t, X(tx()), Y(-(L.deep || 5) + 1.75 * ts()), W, 20); }
}
const ts = () => .8, tx = () => L.ship ? .75 : L.pins?.some(p => p[0] === L.w - 2 && p[1] < 0) ? L.w - .9 : L.w * .8;
function trollSits(now, t) {
  const { S, X, Y } = v, z = ts(), d = L.deep || 5; g.save(); g.translate(X(tx()), Y(-d) + S * (1.02 * z + Math.sin(t * .9) * .03)); g.scale(-S * z, S * z);
  const w = sim && sim.who.find(w => w.is === 'walk'), k = said && now < said.until, bad = sim && sim.first; Art.troll(g, { step: 0, t, up: bad && mode !== 'won' ? 1 : 0, shock: bad && mode === 'run' ? 1 : 0, ex: w ? Math.max(-.04, Math.min(.04, (tx() - w.x) * .02)) : .01, ey: w ? -.04 : 0, smile: mode === 'won' }); g.restore();
}
function ring(a, b) { const { X, Y, S } = v; g.lineCap = 'round'; g.globalCompositeOperation = 'source-over'; const dx = X(b.x) - X(a.x), dy = Y(b.y) - Y(a.y), d = Math.hypot(dx, dy) || 1, nx = -dy / d * S * .2, ny = dx / d * S * .2; g.strokeStyle = Art.INK; for (const [c, w] of [[Art.INK, 6], ['#fffdf2', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const s of [1, -1]) { g.moveTo(X(a.x) + nx * s, Y(a.y) + ny * s); g.lineTo(X(b.x) + nx * s, Y(b.y) + ny * s); } g.stroke(); } }
function cross(x, y, r, c) { g.lineCap = 'round'; for (const [q, w] of [['#c42a17', r * .9], [c, r * .4]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } }
function burst(x, y, r) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, q = i % 2 ? r * .5 : r * (1 + .2 * Art.hash(i)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#ffd34d'; g.fill(); g.strokeStyle = Art.INK; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); g.fillStyle = Art.INK; g.font = `400 ${r * .95}px Londrina, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, y + r * .05); }
function tag(text, x, y) { g.font = '400 19px Londrina, sans-serif'; const w = g.measureText(text).width + 16, bx = Math.max(4, Math.min(v.W - w - 4, x - w / 2)), by = Math.max(4, y - 78); g.fillStyle = Art.INK; g.beginPath(); g.roundRect(bx, by, w, 28, 6); g.fill(); g.fillStyle = '#ffd34d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, bx + w / 2, by + 15); }
function grid() {
  const { S, X, Y } = v;
  for (const [x0, y0, x1, y1] of L.no || []) { const a = X(x0), b = Y(y1), w = X(x1) - a, h = Math.min(Y(-(L.deep || 5)), Y(y0)) - b; g.save(); g.beginPath(); g.rect(a, b, w, h); g.clip(); g.strokeStyle = 'rgba(196,42,23,.28)'; g.lineWidth = S * .1; for (let i = -h; i < w; i += S * .42) { g.beginPath(); g.moveTo(a + i, b + h); g.lineTo(a + i + h, b); g.stroke(); } g.restore(); g.strokeStyle = '#c42a17'; g.lineWidth = 2; g.setLineDash([7, 5]); g.strokeRect(a, b, w, h); g.setLineDash([]); }
  if (!L.mats) return; const r = Math.max(1.9, S * .05);
  for (let x = L.x0 ?? 0; x <= (L.x1 ?? L.w); x++) for (let y = L.y0 ?? -3; y <= (L.y1 ?? 3); y++) { if ((L.no || []).some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3])) continue; g.fillStyle = 'rgba(255,250,232,.95)'; g.beginPath(); g.arc(X(x), Y(y), r + 1.4, 0, 7); g.fill(); g.fillStyle = Art.INK; g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fill(); }
}
function reach() { // where can this piece go?
  const { S, X, Y } = v, [a, b] = drag.from, n = Math.ceil(B.MAT[kind].max); g.fillStyle = '#ffd34d'; g.strokeStyle = Art.INK; g.lineWidth = 1.6;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if ((i || j) && B.fits(L, { k: kind, a, b, c: a + i, d: b + j })) { g.beginPath(); g.arc(X(a + i), Y(b + j), Math.max(3.4, S * .09), 0, 7); g.fill(); g.stroke(); }
  const m = drag.m; if (!m) return; for (const q of mirrored() && B.fits(L, flip(m)) ? [flip(m), m] : [m]) { g.globalAlpha = q === m ? 1 : .6; Art.piece(g, kind, X(q.a), Y(q.b), X(q.c), Y(q.d), S, 0); } g.globalAlpha = 1; g.strokeStyle = Art.INK; g.lineWidth = 2.5; g.beginPath(); g.arc(X(m.c), Y(m.d), Math.max(15, S * .36), 0, 7); g.stroke();
}
let drops = [];
function confetti(now) { const a = (now - party) / 1000; if (a > 3.2 || calm.matches) { party = null; return; } for (let i = 0; i < 60; i++) { const h = Art.hash, q = a - h(i) * .5; if (q < 0) continue; const x = v.X(L.w + .9) + (h(i * 3) - .6) * v.S * 7 * Math.min(1, q * 1.2), y = v.Y((L.h || 0) + 1) - (2.6 * q - 2.1 * q * q) * v.S * (1 + h(i * 7)); g.save(); g.translate(x, y); g.rotate(q * 6 + i); g.fillStyle = ['#fffaf0', '#e0482f', '#7fae3c', '#ffd34d'][i % 4]; g.strokeStyle = Art.INK; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, 6, 3, 0, 0, 7); g.fill(); g.stroke(); g.restore(); } }

/* ---------- The clock ---------- */
let left = 0, creak = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - t0) / 1000 || 0); t0 = now; if (document.hidden) return;
  if (sim && mode !== 'plan') {
    slow = Math.max(0, slow - dt * 1.1); left += dt * (slow > 0 ? .3 : 1);
    const trot = sim.who.map(w => Math.floor(w.step * 2.2));
    while (left > B.DT) { left -= B.DT; B.step(sim); }
    if (mode === 'run' || mode === 'won') sim.who.forEach((w, i) => { if (Math.floor(w.step * 2.2) !== trot[i] && w.go) hoof(w, trot[i]); });
    for (const e of sim.events.splice(0)) {
      if (e.is === 'snap') { crackSound(e.k); if (sim.broken.length === 1 && !calm.matches) slow = 1; if (sim.broken.length === 2 && !hasTroll()) say(['Mind my head!', 'Not again!', 'Ow.', 'Quiet up there!'][Math.floor(Math.random() * 4)], 2.6); }
      if (e.is === 'fall') bleat(e.who); if (e.is === 'splash') { splash(); for (let i = 0; i < 14; i++) drops.push({ x: e.who.x + (Math.random() - .5) * .8, y: sim.water, vx: (Math.random() - .5) * 3.4, vy: 2 + Math.random() * 3.5, r: .04 + Math.random() * .07 }); }
    }
    for (const d of drops) { d.vy -= 9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } drops = drops.filter(d => d.y > sim.water - .3);
    if (mode === 'run') { if ((sim.worst || 0) > .82 && now - creak > 420) { creak = now; creakSound(sim.worst); } if (reads) { if (reads.gone) { setMsg(`That was the ${reads.k}. It snapped.`); reads = null; } else if (Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) tellForce(); } if (sim.is !== 'run') over1(); }
  }
  draw(now);
}

/* ---------- Buttons ---------- */
for (const b of $('kinds').children) b.addEventListener('click', () => { kind = b.dataset.k; audio(); tick(); labels(); });
$('go').addEventListener('click', go);
$('mirror').addEventListener('click', () => { save.mirror = !save.mirror; keep(); labels(); });
$('undo').addEventListener('click', () => { if (past.length) { ms = past.pop(); changed(); tick(); } });
$('clear').addEventListener('click', () => { remember(); ms = ms.filter(m => m.fixed); for (const m of B.read(L.old || '')) ms = B.add(L, ms, m); peaks = new Map(); crack = null; changed(); delete save.plan[save.at]; keep(); setMsg(L.say); snipSound(); });
$('hint').addEventListener('click', () => { // show what is missing, a third at a time
  let want = []; for (const m of ms.filter(m => m.fixed)) want = B.add(L, want, m); for (const m of B.read(L.s)) want = B.add(L, want, m); want = want.filter(m => !m.fixed);
  const has = m => ms.some(o => B.id(o) === B.id(m) && o.k === m.k), miss = want.filter(m => !has(m)), extra = ms.filter(m => !m.fixed && !want.some(o => B.id(o) === B.id(m)));
  if (!miss.length && !extra.length) { setMsg('This is a bridge that works. Press Go.'); return; }
  if (L.old && extra.length) { axes = extra.slice(0, axes.length + 2).map(B.id); setMsg('Take out the pieces with a cross.'); }
  else { ghosts = miss.slice(0, ghosts.length + Math.max(2, Math.ceil(want.length / 3))); setMsg(`The faint pieces are part of one bridge that works.${ghosts.length < miss.length ? ' Press Hint again to see more.' : extra.length ? ' You may have to take some of your own out.' : ''}`); }
  dirty = true;
});
function levelsList() {
  const list = $('list'); list.textContent = ''; let box = null;
  LEVELS.forEach((l, i) => { if (l.free) return; if (l.ch) { const h = document.createElement('h3'); h.textContent = l.ch; box = document.createElement('div'); list.append(h, box); } const b = document.createElement('button'), done = save.done[i], best = done && (l.bet || save.best[i] <= l.par); b.textContent = i + 1; b.className = best ? 'best' : done ? 'done' : ''; b.setAttribute('aria-label', `Level ${i + 1}, ${l.t}${best ? ', solved for the troll’s price' : done ? ', solved' : ''}`); if (i === save.at) b.setAttribute('aria-current', 'true'); b.addEventListener('click', () => { $('levels').close(); start(i); }); box.append(b); });
  const n = LEVELS.filter((l, i) => !l.free && save.done[i]).length, q = LEVELS.filter((l, i) => !l.free && save.done[i] && !l.bet && save.best[i] <= l.par).length;
  const cur = LEVELS[save.at]; $('score').textContent = n ? `${n} of ${FREE} solved, ${q} of them as cheaply as the troll. Those turn red.${!cur.free && !cur.bet && save.best[save.at] ? ` In this level you paid ${save.best[save.at]} kr, the troll ${cur.par}.` : ''}` : 'Play them in any order you like.';
  $('freeB').textContent = save.record ? `How strong can you build? Your best: ${save.record} kilos` : 'How strong can you build?';
}
$('levelsB').addEventListener('click', () => { levelsList(); $('levels').showModal(); });
$('freeB').addEventListener('click', () => { $('levels').close(); start(FREE); });
$('helpB').addEventListener('click', () => $('help').showModal());
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').addEventListener('click', () => { save.sound = !save.sound; keep(); soundLabel(); audio(); tick(); });

/* ---------- Sound ---------- */
let ctx = null;
function audio() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {} }
function tone(f, at, len, vol, type = 'triangle', to = f) {
  if (!ctx || !save.sound) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + .004); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + len);
}
function hiss(len, vol, f = 1800, q = .7) {
  if (!ctx || !save.sound) return; const n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3 * vol;
  const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; s.buffer = b; s.connect(p).connect(ctx.destination); s.start();
}
const tick = () => tone(620, 0, .04, .09), tickSoft = () => tone(900, 0, .025, .035), knock = () => { tone(240, 0, .09, .3, 'sine', 150); hiss(.05, .5, 2400); }, snipSound = () => tone(330, 0, .07, .1, 'square', 180), thud = () => tone(120, 0, .15, .2, 'sine', 70);
function hoof(w, n) { // trip, trap: two pitches of hollow wood
  const on = w.x > 0 && w.x < L.w, f = { kid: 760, nanny: 520, gruff: 300, cart: 400, troll: 130 }[w.who] * (n % 2 ? 1 : .8); tone(f, 0, on ? .09 : .04, w.who === 'troll' ? .4 : on ? .2 : .07, 'sine', f * .72); if (on) hiss(.03, .25, f * 3, 2);
}
const creakSound = q => { const f = 130 + Math.random() * 80; tone(f, 0, .22, .05 + (q - .8) * .25, 'sawtooth', f * 1.35); }, crackSound = k => { hiss(.18, 1.6, k === 'rope' ? 3200 : 1300, .6); tone(k === 'rope' ? 700 : 260, 0, .16, .3, k === 'rope' ? 'triangle' : 'square', k === 'rope' ? 160 : 60); };
const splash = () => { hiss(.7, 1.3, 700, .5); tone(190, 0, .3, .18, 'sine', 60); };
function bleat(w) {
  if (!ctx || !save.sound) return; const t = ctx.currentTime, f = { kid: 620, nanny: 430, gruff: 240, cart: 430, troll: 95 }[w.who], o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(), p = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .78, t + .7); l.frequency.value = w.who === 'troll' ? 9 : 17; d.gain.value = .06; p.type = 'bandpass'; p.frequency.value = f * 3; p.Q.value = 1.2; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.13, t + .05); a.gain.linearRampToValueAtTime(.0001, t + .75); l.connect(d).connect(a.gain); o.connect(p).connect(a).connect(ctx.destination); o.start(t); l.start(t); o.stop(t + .72); l.stop(t + .72);
}
const fanfare = () => [392, 440, 493.88, 587.33, 493.88, 587.33, 783.99].forEach((f, i) => { tone(f, .1 + i * .13, .35, .15); tone(f / 2, .1 + i * .13, .3, .07, 'sawtooth'); });

soundLabel(); start(save.at); new ResizeObserver(size).observe(canvas.parentElement); requestAnimationFrame(frame);
}
