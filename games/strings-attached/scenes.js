/* One scene per kind of level. Each has step(dt), draw(g), down/move/up(x, y), key(k, gentle) and show(), which marks a solution.
   `A` is the game around it: note, win, lose, miss (costs the golden bell), sound and flying bits. */
import { W, H, R, COLOUR, ANTI, parse, surplus, white, thirds, charge, name, fits, solveBunch, pensWhite, moves, solveThrows, Moor, Pot, NAMES, size, GAP, BE8, STABLE, hold, HILL } from './engine.js';
import { INK, WOOL, T, DYE, NOT, dye, dot, rnd, lamb, yarn, knot, gluon, nucleon, nucleus, pack, isP, stones, fence, hedge, arrow } from './art.js';
const { hypot, min, max, abs, sin, cos, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), FONT = '"DynaPuff", sans-serif', UI = 'Gabarito, sans-serif';
const near = (a, x, y, r = 1.3) => { let best = null, d = r; for (const q of a) { const e = hypot(q.x - x, q.y - y); if (e < d) { d = e; best = q; } } return best; };
const text = (g, t, x, y, s = .46, c = INK, f = UI, al = 'center') => { g.font = `${f === FONT ? 700 : 600} ${s}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); g.textBaseline = 'alphabetic'; };
const box = (g, x, y, w, h, r, c, edge) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (edge) { g.strokeStyle = INK; g.lineWidth = edge * 2; g.stroke(); } g.fillStyle = c; g.fill(); };
const tag = (g, t, x, y, s = .42, c = INK, ink = '#fff') => { g.font = `600 ${s}px ${UI}`; const w = g.measureText(t).width + .42; x = clamp(x, w / 2 + .08, W - w / 2 - .08); box(g, x - w / 2, y - s * .8, w, s * 1.6, s * .7, c); text(g, t, x, y + .02, s, ink); };
const ring = (g, x, y, r, t, c = '#fff') => { g.setLineDash([.28, .2]); g.lineDashOffset = -t * .8; dot(g, x, y, r); g.strokeStyle = INK; g.lineWidth = .2; g.stroke(); g.strokeStyle = c; g.lineWidth = .11; g.stroke(); g.setLineDash([]); };
const Cap = s => s[0].toUpperCase() + s.slice(1), label = qs => `${name(qs).replace(/ [+−0]+$/, '')} ${charge(thirds(qs))}`;

/* What is still missing for white, in words */
function missing(qs) {
  const n = surplus(qs), hi = max(...n), lo = min(...n), top = [0, 1, 2].filter(i => n[i] === hi), low = [0, 1, 2].filter(i => n[i] === lo);
  if (hi === lo) return 'White!'; if (hi - lo > 1) return `Too much ${qs.find(q => q.c === top[0] && !q.a) ? COLOUR[top[0]] : ANTI[low[0]]}`;
  return low.length === 1 ? `Still needs ${COLOUR[low[0]]}` : `Needs ${low.map(i => COLOUR[i]).join(' and ')}, or ${ANTI[top[0]]}`;
}
const mix = qs => { const n = surplus(qs), lo = min(...n), hi = max(...n); return hi === lo ? '#ffffff' : `rgb(${n.map(v => v > lo ? 255 : 55).join()})`; };

export function bunch(L, A) {
  const qs = parse(L.lambs), orders = L.orders || [], cards = orders.map(() => null), free = [], heat = L.fast || .35; let chain = [], tap = false, drag = null, left = L.time, mark = null, over = false, cursor = -1;
  { const n = qs.length, cols = n > 9 ? 4 : 3, rows = Math.ceil(n / cols); qs.forEach((q, i) => { const j = (i * 7 + 3) % n, c = j % cols, r = j / cols | 0, wide = r === rows - 1 && n % cols ? n % cols : cols; Object.assign(q, { x: 5 + (c - (wide - 1) / 2) * (cols === 4 ? 2.3 : 2.9) + (rnd(i) - .5) * .5, y: 3.9 + (r + .3) * 7.2 / rows + (rnd(i + 40) - .5) * .5, vx: 0, vy: 0, s: 1 }); }); }
  const wild = () => qs.filter(q => !q.home), card = i => { const n = orders.length, w = min(3.9, 9.4 / n); return { x: 5 + (i - (n - 1) / 2) * (w + .15), y: 1.15, w }; };
  const place = b => { const k = b.card !== undefined ? card(b.card) : { x: .95 + (free.indexOf(b) % 6) * 1.62, y: .75 + (free.indexOf(b) / 6 | 0) * 1.1 }; b.q.forEach((q, i) => { const n = b.q.length, a = i / n * T - PI / 2, r = n === 2 ? .42 : .46; q.tx = n > 3 ? k.x + (i - (n - 1) / 2) * .52 : k.x + (n === 2 ? (i - .5) * .95 : cos(a) * r); q.ty = k.y - (b.card !== undefined ? .12 : -.1) + (n > 3 ? (i % 2) * .3 - .15 : n === 2 ? 0 : sin(a) * r); }); };
  function tie() {
    const c = chain, i = L.loose ? -1 : orders.findIndex((o, i) => !cards[i] && fits(o, c)); chain = []; tap = false; mark = null;
    if (!white(c)) { A.miss(); A.sfx.no(); A.note(missing(c), 0, 2); return; }
    if (!L.loose && i < 0) { A.miss(); A.sfx.no(); A.note(`White, but no card asks for a ${name(c).toLowerCase()}`, 0, 2.4); return; }
    const b = { q: c, card: L.loose ? undefined : i }; if (L.loose) free.push(b); else cards[i] = b; c.forEach(q => { q.home = b; }); place(b); const x = c.reduce((s, q) => s + q.x, 0) / c.length, y = c.reduce((s, q) => s + q.y, 0) / c.length; A.sfx.tie(); A.spray(x, y, 16, '#fff', 4); A.pop(x, y, label(c));
    if (!wild().length) { over = true; A.win(); parade(); }
  }
  const parade = () => { const all = [...cards, ...free].filter(Boolean), n = all.length, cols = n > 3 ? 3 : n, rows = Math.ceil(n / cols); all.forEach((b, i) => { const r = i / cols | 0, inRow = r === rows - 1 && n % cols ? n % cols : cols, gap = n === 2 ? 4.8 : 3.3, cx = 5 + (i % cols - (inRow - 1) / 2) * gap, cy = rows > 1 ? 4 + r * 2.9 : 5.4, k = b.q.length; b.big = n > 3 ? .85 : 1; b.q.forEach((q, j) => { const a = j / k * T - PI / 2, d = k === 2 ? .85 : k === 3 ? .92 : 1.35; q.tx = cx + cos(a + (k === 2 ? PI / 2 : 0)) * d * b.big; q.ty = cy + sin(a + (k === 2 ? PI / 2 : 0)) * d * b.big; }); }); };
  const add = q => { const i = chain.indexOf(q); if (i < 0) { chain.push(q); A.sfx.pick(chain.length); A.baa(q.id); } else if (i === chain.length - 2) chain.pop(); };
  const ready = () => L.loose ? white(chain) : orders.some((o, i) => !cards[i] && fits(o, chain)), biggest = L.loose ? 3 : max(...orders.map((o, i) => cards[i] ? 0 : typeof o === 'number' ? o : /Pion/.test(o) ? 2 : 3));
  return {
    get live() { return { chain, qs, wild }; },
    step(dt) {
      if (over) { for (const q of qs) go(q, dt); return; }
      if (L.time && (left -= dt) <= 0) { left = 0; over = true; A.lose('Too cold. Some lambs were left alone'); }
      const w = wild(), cool = L.time ? .35 + .65 * left / L.time : 1; w.forEach((q, i) => {
        if (chain.includes(q)) { q.vx *= .8; q.vy *= .8; return; } const a = rnd(q.id * 9 + Math.floor(A.clock * .7 + q.id)) * T; q.vx += (cos(a) * heat * cool - q.vx * .8) * dt; q.vy += (sin(a) * heat * cool - q.vy * .8) * dt;
        for (const p of w) if (p !== q) { const dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy) || 1, r = 2; if (d < r) { q.vx += dx / d * (r - d) * 22 * dt; q.vy += dy / d * (r - d) * 22 * dt; } }
        q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < .8) { q.x = .8; q.vx = abs(q.vx); } if (q.x > W - .8) { q.x = W - .8; q.vx = -abs(q.vx); } const t = orders.length || L.loose ? 3.55 : 2; if (q.y < t) { q.y = t; q.vy = abs(q.vy); } if (q.y > H - .8) { q.y = H - .8; q.vy = -abs(q.vy); }
      });
      for (const q of qs) go(q, dt);
    },
    down(x, y) {
      if (over) return; const c = orders.length && y < 2.3 ? cards.findIndex((b, i) => b && abs(card(i).x - x) < card(i).w / 2) : -1; if (c >= 0) { const b = cards[c]; cards[c] = null; b.q.forEach((q, i) => { q.home = null; q.y = 3.6 + i * .3; q.vy = 2; q.vx = (i - 1) * 2; }); A.sfx.no(); return; }
      const q = near(wild(), x, y, 1.4); if (!q) { if (tap) { chain = []; tap = false; } return; } if (tap && chain.length > 1 && chain.at(-1) === q || tap && chain.length === 1 && chain[0] === q) { chain.pop(); tap = chain.length > 0; drag = null; return; } if (!tap) chain = []; add(q); drag = { x, y, n: chain.length };
    },
    move(x, y) { if (!drag) return; drag.x = x; drag.y = y; const q = near(wild(), x, y, .95); if (q && q !== chain.at(-1)) add(q); },
    up() { if (!drag) return; const slid = chain.length > drag.n; drag = null; if (!slid && (!ready() || chain.length < 2)) { tap = true; if (chain.length > 1 && chain.length >= biggest) tie(); return; } if (chain.length > 1) tie(); else chain = []; },
    cancel() { drag = null; chain = []; tap = false; },
    show() { const s = solveBunch(wild(), L.loose ? null : orders.filter((o, i) => !cards[i])); if (s) { mark = s[0]; A.note('Tie these', 0, 2.5); } else A.note('That will not work out. Tap a card to untie it', 0, 3); },
    key(k) { const w = wild(); if (!w.length || over) return; if (k === 'enter') { const q = w[cursor]; if (!q) return; this.down(q.x, q.y); this.up(); return; } cursor = (cursor + (k === 'arrowleft' || k === 'arrowup' ? -1 : 1) + w.length) % w.length; A.say(Cap(COLOUR[w[cursor].c]) + (w[cursor].a ? ' antiquark, anti-' : ' quark, ') + (w[cursor].f === 'u' ? 'up' : 'down')); },
    draw(g) {
      if (!A.won) orders.forEach((o, i) => { const k = card(i); box(g, k.x - k.w / 2, .06, k.w, 2.2, .3, cards[i] ? '#fff' : '#fff8eeee', .07); text(g, typeof o === 'number' ? `${o} lambs` : o.replace(' ++', '').replace(/ [+−0]$/, '') + ' ' + charge({ Proton: 3, Neutron: 0, 'Pion +': 3, 'Pion 0': 0, 'Delta ++': 6 }[o]), k.x, 1.95, k.w < 3 ? .39 : .43);
        if (!cards[i]) { const n = typeof o === 'number' ? o : /Pion/.test(o) ? 2 : 3, f = { Proton: 'uud', Neutron: 'udd', 'Pion +': 'ud', 'Pion 0': '??', 'Delta ++': 'uuu' }[o]; for (let j = 0; j < n; j++) { const x = k.x + (j - (n - 1) / 2) * min(1.02, k.w / n * .92); if (f && f[j] !== '?') { face(g, x, .95, .34, f[j], n === 2 && j === 1); } else { dot(g, x, .95, .24); g.fillStyle = '#d9c4d8'; g.fill(); if (f) text(g, '?', x, .97, .36, INK); } } } });
      if (L.time && !A.won) { const f = left / L.time, c = f > .5 ? '#ff5a2a' : f > .25 ? '#ff9a3d' : '#58b9ff'; box(g, .5, 2.42, 9, .42, .21, '#2a1538', .06); if (f > 0) box(g, .5, 2.42, max(.42, 9 * f), .42, .21, c); tag(g, over ? 'Cold' : f > .5 ? 'Hot' : 'Cooling', 5, 2.63, .36, '#2a1538'); }
      const tied = [...cards, ...free].filter(Boolean); for (const b of tied) { const q = b.q; for (let i = 0; i < q.length; i++) { const p = q[(i + 1) % q.length]; if (q.length === 2 && i) break; if (q.length > 3 && !b.big && i === q.length - 1) break; yarn(g, q[i].x, q[i].y, p.x, p.y, WOOL, WOOL, 0, 0, b.big ? .24 : .13); } }
      const c = chain; for (let i = 1; i < c.length; i++) yarn(g, c[i - 1].x, c[i - 1].y, c[i].x, c[i].y, dye(c[i - 1]), dye(c[i]), 0, A.clock, .26); if (drag && c.length) { const q = c.at(-1); yarn(g, q.x, q.y, drag.x, drag.y, dye(q), mix(c), 0, A.clock, .26); }
      if (mark) for (const q of mark) ring(g, q.x, q.y, 1.1, A.clock); if (cursor >= 0 && A.keys) { const q = wild()[cursor]; if (q) ring(g, q.x, q.y, 1.05, A.clock, '#ffc46b'); }
      for (const q of [...qs].sort((a, b) => (a.home ? 1e3 : 0) + a.y - (b.home ? 1e3 : 0) - b.y)) lamb(g, q, q.x, q.y, R * q.s * (chain.includes(q) ? 1.14 : 1), { t: A.clock, mood: q.home ? 'happy' : over && L.time ? 'worry' : chain.includes(q) ? '' : L.time && left < 12 ? 'worry' : '', look: drag ? [drag.x - q.x, drag.y - q.y] : [sin(A.clock + q.id), 0], letters: A.letters, flat: !!q.home });
      if (c.length) { const q = c.at(-1), x = clamp(drag ? drag.x : q.x, 1, 9), y = max(2.9, (drag ? drag.y : q.y) - 1.7); dot(g, x, y, .38); g.fillStyle = mix(c); g.fill(); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); A.note(c.length > 1 && white(c) ? (ready() ? `White! ${label(c)}` : c.length < biggest ? 'White so far' : `White, but no card asks for a ${name(c).toLowerCase()}`) : missing(c), 0, .3); }
    },
  };
  function go(q, dt) { if (!q.home) { q.s += (1 - q.s) * min(1, dt * 8); return; } const k = 1 - Math.exp(-dt * 7); q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k; const s = q.home.big || (q.home.q.length > 3 ? .42 : q.home.q.length === 2 ? .56 : .45); q.s += (s - q.s) * k; }
}
/* A small grey lamb for the order cards, showing only the ears */
function face(g, x, y, r, f, anti) { const c = anti ? '#fff0dc' : '#3b2536'; g.save(); g.translate(x, y); g.scale(r, r); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(.3, f === 'u' ? -.35 : -.2); g.rotate(f === 'u' ? -.98 : .72); dot(g, .5, 0, .55, .22); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = .1; g.stroke(); g.restore(); } dot(g, 0, 0, .52, .62); g.fillStyle = c; g.fill(); g.stroke(); for (const s of [-1, 1]) { dot(g, s * .2, -.08, .13); g.fillStyle = '#fff'; g.fill(); if (anti) g.stroke(); dot(g, s * .2, -.08, .06); g.fillStyle = INK; g.fill(); } g.restore(); }

export function throwing(L, A) {
  const at = L.at.map(([x, y], i) => ({ x, y, id: i, f: i % 2 ? 'd' : 'u' })); let s = { c: L.c, n: 0 }, from = null, slid = false, pos = null, ball = null, over = false, mark = null, cursor = 0, came = 0;
  const pick = (x, y) => near(at, x, y, 1.35), q = L.queue, can = (a, b) => L.ropes.some(r => r.includes(a) && r.includes(b));
  function fly(a, b) {
    if (ball || over) return; mark = null; if (!can(a, b)) { A.sfx.no(); return A.note('No rope between those two', 0, 1.6); } const ca = s.c[a], cb = s.c[b]; if (ca === cb) { A.sfx.no(); return A.note('Same colour, so nothing would change', 0, 1.8); }
    const m = moves(L, s).find(m => m.a === a && m.b === b || m.a === b && m.b === a); const half = [...s.c]; half[a] = cb; s = { c: half.join(''), n: s.n }; ball = { x0: at[a].x, y0: at[a].y, x1: at[b].x, y1: at[b].y, t: 0, c: 'rgb'.indexOf(ca), d: 'rgb'.indexOf(cb), then: m }; A.sfx.toss(); A.baa(a);
  }
  function grab(i) {
    if (ball || over) return; mark = null; const m = moves(L, s).find(m => m.i === i), [g, t] = q[s.n]; if (!m) { A.sfx.no(); A.miss(); const c = 'rgb'.indexOf(t); return A.note(`${Cap(ANTI[c])} is anti-${COLOUR[c]}. Only a ${COLOUR[c]} lamb can catch it`, 0, 2.6); }
    ball = { x0: 5, y0: 6.4, x1: at[i].x, y1: at[i].y, t: 0, c: 'rgb'.indexOf(g), d: 'rgb'.indexOf(t), then: m }; A.sfx.toss();
  }
  const use = i => { if (q) return grab(i); if (from === null) { from = i; A.sfx.pick(1); } else if (from === i) from = null; else { fly(from, i); from = null; } };
  return {
    get live() { return { s, at, over, q, ball }; },
    step(dt) {
      came += dt; if (!ball) return; ball.t += dt / .5; if (ball.t < 1) return; const b = ball; ball = null; came = 0; s = { c: b.then.c, n: b.then.n }; A.sfx.catch(); A.spray(b.x1, b.y1, 10, DYE[b.c], 3);
      if (pensWhite(L, s.c) && (!q || s.n === q.length)) { over = true; A.cost(s.n - solveThrows(L).length); A.win(); } else if (s.n >= L.max || q && (s.n >= q.length || !moves(L, s).length)) { over = true; A.lose(q ? 'Not white. Try another catcher' : 'Out of throws'); }
    },
    down(x, y) { const p = pick(x, y); if (!p) { from = null; return; } if (q) return grab(p.id); slid = false; pos = [x, y]; if (from !== null && from !== p.id) { slid = true; const f = from; from = null; fly(f, p.id); return; } if (from === p.id) slid = 'off'; from = p.id; A.sfx.pick(1); },
    move(x, y) { if (from === null || !pos) return; pos = [x, y]; const p = near(at, x, y, .9); if (p && p.id !== from && !ball) { const f = from; from = null; pos = null; slid = true; fly(f, p.id); } },
    up() { pos = null; if (slid === 'off') from = null; slid = false; }, cancel() { from = null; pos = null; },
    show() { const p = solveThrows(L, s.c, s.n); if (p?.length && (q || s.n + p.length <= L.max)) mark = p[0]; else A.note('Not from here. Press Restart', 0, 2.5); },
    key(k) { if (k === 'enter') use(cursor); else { cursor = (cursor + (k === 'arrowleft' || k === 'arrowup' ? -1 : 1) + at.length) % at.length; A.say(COLOUR['rgb'.indexOf(s.c[cursor])]); } },
    draw(g) {
      for (const p of L.pens) stones(g, p.map(i => [at[i].x, at[i].y + .1]), 2.55, !L.want && new Set(p.map(i => s.c[i])).size === 3);
      for (const [a, b] of L.ropes || []) { const on = mark && mark.a === a && mark.b === b; g.lineCap = 'round'; for (const [c, w] of [[INK, on ? .3 : .22], [on ? '#ffb13d' : '#fff', on ? .2 : .12]]) { g.setLineDash([.02, .36]); g.beginPath(); g.moveTo(at[a].x, at[a].y); g.lineTo(at[b].x, at[b].y); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.setLineDash([]); }
      if (from !== null && pos) { g.beginPath(); g.moveTo(at[from].x, at[from].y); g.lineTo(...pos); g.strokeStyle = '#ffffffaa'; g.lineWidth = .1; g.stroke(); }
      for (const p of at) { const c = 'rgb'.indexOf(s.c[p.id]); if (L.want) { const w = 'rgb'.indexOf(L.want[p.id]); dot(g, p.x, p.y + .62, 1, .44); g.strokeStyle = INK; g.lineWidth = .34; g.stroke(); g.strokeStyle = DYE[w]; g.lineWidth = .2; g.stroke(); }
        if (p.id === from || mark && (mark.i === p.id || mark.a === p.id || mark.b === p.id) || A.keys && cursor === p.id) ring(g, p.x, p.y, 1.02, A.clock, p.id === from ? '#fff' : '#ffb13d'); lamb(g, { ...p, c }, p.x, p.y, R * 1.08 * (p.id === from ? 1.1 : 1), { t: A.clock, mood: over && A.won ? 'happy' : '', look: ball ? [ball.x1 - p.x, ball.y1 - p.y] : [sin(A.clock * .7 + p.id), .2], letters: A.letters }); }
      if (q && !over) { for (let i = s.n + (ball ? 1 : 0); i < q.length; i++) { const k = i - s.n - (ball ? 1 : 0), first = k === 0 && !ball, e = first ? min(1, came * 3) : 0; gluon(g, first ? 5 : 5 + (k - (ball ? 0 : 1)) * 1.1 - .6, first ? .7 + 5.7 * e + sin(A.clock * 3) * .08 : .75, first ? .5 + .12 * e : .4, 'rgb'.indexOf(q[i][0]), 'rgb'.indexOf(q[i][1]), first ? A.clock : 0); } if (s.n + 1 < q.length) text(g, 'Next', 3.1, .78, .46, INK, UI); }
      if (ball) { const e = ball.t, x = ball.x0 + (ball.x1 - ball.x0) * e, y = ball.y0 + (ball.y1 - ball.y0) * e - sin(e * PI) * .8; gluon(g, x, y, .5, ball.c, ball.d, A.clock * 3); }
      if (!q) tag(g, `${L.max - s.n} throw${L.max - s.n === 1 ? '' : 's'} left`, 1.9, .72, .5, INK);
    },
  };
}

export function pulling(L, A) {
  const m = new Moor(L); let over = false, mark = null, cursor = -1, kx = 0, ky = 0, won = 0, balls = [], calmT = 0, slow = 0; const g0 = L.goal;
  const sign = () => ({ x: 8.35, y: .72 });
  return {
    get live() { return m; }, m,
    step(dt) {
      if (slow > 0) { slow -= dt; return; } if (A.keys && m.held) { const v = A.shift ? 2.2 : 13; if (A.down.size) m.to(clamp(m.aim[0] + kx * v * dt, .7, 9.3), clamp(m.aim[1] + ky * v * dt, 1.9, 11.3)); }
      const n = 2; for (let i = 0; i < n; i++) m.step(dt / n);
      for (const e of m.events.splice(0)) {
        if (e.type === 'snap') { A.sfx.snap(); A.spray(e.x, e.y, 26, '#ffd23f', 7); A.flash(e.x, e.y); slow = A.calm ? 0 : .09; A.baa(e.near.id); mark = null; if (L.gentle && !over) { over = true; A.lose('Snap! Pull more gently'); } else if (!over && L.par && !L.clock) A.cost(1); if (m.lambs.length >= 28) A.note('The moor is full. Join some pairs again', 0, 3); }
        else if (e.type === 'join') { A.sfx.join(); A.spray(e.x, e.y, 22, '#fff', 5); A.flash(e.x, e.y); mark = null; if (!over && L.par && !L.clock) A.cost(1); }
        else balls.push({ ...e, t: 0 });
      }
      for (const b of balls) b.t += dt / .45; balls = balls.filter(b => b.t < 1);
      if (L.clock) A.time(m.t); if (m.held) A.sfx.stretch(m.stretch(m.held)); else A.sfx.stretch(0);
      if (!over && m.done()) { if ((calmT += dt) > (g0.snaps || g0.lambs ? .5 : .15)) { over = true; A.win(); } } else calmT = 0;
    },
    down(x, y) { if (L.free && y < 1.5 && x > 6.6) { m.queue.unshift(m.queue.shift() === 'u' ? 'd' : 'u'); A.sfx.pick(2); return; } const q = near(m.lambs, x, y, 1.4); if (!q || over) return; m.grab(q); m.to(x, y); A.baa(q.id); mark = null; },
    move(x, y) { if (m.held) m.to(x, y); }, up() { m.drop(); }, cancel() { m.drop(); },
    show() { const by = (n, f, a) => m.herds.find(h => name(h.q) === n)?.q.find(q => q.f === f && q.a === a); const pion = by('Pion +', 'd', true), nn = m.herds.find(h => name(h.q) === 'Neutron' && (!L.hedge || h.side === 1)); if (g0.snaps || g0.lambs) mark = [m.lambs[0]]; else if (g0.pen) mark = [m.herds[0].q[0]]; else if (g0.have?.includes('Proton') || pion) mark = [pion, nn?.q.find(q => q.f === 'd')].filter(Boolean); else mark = [by('Proton', 'u', false)].filter(Boolean); if (!mark.length) A.note('Press Restart and try again', 0, 2); else A.note(mark.length > 1 ? 'Carry one to the other, slowly' : g0.pen ? 'Lead this one, slowly' : 'Pull this one, fast', 0, 3); },
    key(k) { const a = m.lambs; if (k === 'enter') { if (m.held) m.drop(); else if (a[cursor]) m.grab(a[cursor]); return; } if (m.held) return this.steer(); cursor = (cursor + (k === 'arrowleft' || k === 'arrowup' ? -1 : 1) + a.length) % a.length; const q = a[cursor]; A.say(`${q.a ? 'Anti-' : ''}${q.f === 'u' ? 'up' : 'down'} in a ${name(m.herd(q).q)}`); },
    steer() { const d = A.down; kx = d.has('arrowright') - d.has('arrowleft'); ky = d.has('arrowdown') - d.has('arrowup'); },
    draw(g) {
      if (g0.pen) fence(g, ...g0.pen); if (L.hedge) hedge(g, L.hedge, A.view[0], A.view[2]);
      if (g0.above) { const f = (n, x, y) => { box(g, x - 1.35, y - .36, 2.7, .72, .2, WOOL, .06); text(g, `${n} here`, x, y, .42); }; f('Neutron', 1.75, 5.65); f('Proton', 1.75, 11.35); }
      const hold = m.held, t = A.clock;
      for (const h of m.herds) { const [x, y] = m.knot(h), pulled = hold && h.q.includes(hold), s = pulled ? clamp(m.stretch(hold), 0, 1) : 0; if (h.q.length === 2) { const [a, b] = h.q; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; yarn(g, a.x, a.y, mx, my, dye(a), WOOL, s, t); yarn(g, b.x, b.y, mx, my, dye(b), WOOL, s, t); } else { for (const q of h.q) yarn(g, q.x, q.y, x, y, dye(q), WOOL, q === hold ? s : 0, t); knot(g, x, y); } }
      for (const b of balls) { const k = b.t; gluon(g, b.a.x + (b.b.x - b.a.x) * k, b.a.y + (b.b.y - b.a.y) * k, .27, b.c, b.d, t * 3); }
      if (mark) for (const q of mark) ring(g, q.x, q.y, 1.1, t); if (A.keys && !hold && m.lambs[cursor]) { const q = m.lambs[cursor]; ring(g, q.x, q.y, 1.02, t, '#ffc46b'); }
      for (const p of hold ? m.pairs() : []) if (p.d < 3) { const c = '#fff3a0'; g.setLineDash([.12, .16]); g.beginPath(); g.moveTo(p.q.x, p.q.y); g.lineTo(p.p.x, p.p.y); g.strokeStyle = c; g.lineWidth = .1; g.stroke(); g.setLineDash([]); if (m.spark === p || p.d < 1.25) { g.beginPath(); g.arc((p.q.x + p.p.x) / 2, (p.q.y + p.p.y) / 2, 1.4, -PI / 2, -PI / 2 + T * min(1, m.sparkT / .45)); g.strokeStyle = '#fff'; g.lineWidth = .16; g.stroke(); } }
      for (const q of [...m.lambs].sort((a, b) => a.y - b.y)) { const h = m.herd(q), pulled = hold && h.q.includes(hold), s = pulled ? m.stretch(hold) : 0, fresh = q.born !== undefined && m.t - q.born < .25 ? (m.t - q.born) / .25 : 1; lamb(g, q, q.x, q.y, R * (.3 + .7 * fresh), { t, mood: over && A.won ? 'happy' : q === hold ? (s > .2 ? 'pull' : '') : pulled && s > .5 ? 'worry' : '', look: hold && q !== hold ? [hold.x - q.x, hold.y - q.y] : [q.vx * .4 + sin(t + q.id) * .5, q.vy * .4], lean: clamp(q.vx * .03, -.3, .3), letters: A.letters }); }
      for (const h of m.herds) { const y = max(...h.q.map(q => q.y)) + 1.15, x = h.q.reduce((s, q) => s + q.x, 0) / h.q.length; if (m.herds.length < 6) tag(g, label(h.q), x, min(y, H - .25), .4, h.q.length === 3 ? WOOL : '#2a1538', h.q.length === 3 ? INK : '#fff'); }
      /* energy in the string */
      const e = hold ? clamp(m.stretch(hold), 0, 1) : 0; box(g, .35, .82, 3.9, .44, .22, INK, .05); if (e > .03) box(g, .35, .82, max(.44, 3.9 * e), .44, .22, e > .75 ? '#ff4d2a' : '#ffc02e'); text(g, 'Energy in the string', .4, .45, .42, INK, UI, 'left');
      if (L.show) { const s = sign(); box(g, s.x - 1.5, .1, 3, 1.2, .24, '#e9b872', .07); text(g, 'Next', s.x - .85, .7, .44); face(g, s.x + .12, .76, .4, m.peek(), false); face(g, s.x + .95, .76, .4, m.peek(), true); }
      if (g0.lambs < 99) tag(g, `${min(m.lambs.length, over ? g0.lambs : 99)} of ${g0.lambs} lambs`, 7.6, .75, .5, INK);
    },
  };
}

export function pot(L, A) {
  const p = new Pot(L); let aim = null, over = false, mark = null, cursor = -1, ka = null, still = 0; const K = 2.7, cap = (dx, dy) => { const d = hypot(dx, dy), v = min(L.max, d * K); return d < .25 ? null : [-dx / d * v, -dy / d * v, v]; };
  const push = b => { let x = 0, y = 0; for (const o of p.b) if (o !== b && o.Z && b.Z) { const dx = b.x - o.x, dy = b.y - o.y, d = max(.5, hypot(dx, dy)); x += b.Z * o.Z * dx / d ** 3; y += b.Z * o.Z * dy / d ** 3; } return [x, y]; };
  const fire = (b, v) => { p.fling(b, v[0], v[1]); mark = null; A.sfx.toss(); if (p.shots > L.par) A.cost(1); };
  return {
    get live() { return p; },
    step(dt) {
      const slow = aim && p.b.some(b => !b.held) ? .25 : 1; for (let i = 0; i < 4; i++) p.step(dt * slow / 4);
      for (const e of p.events.splice(0)) { if (e.type === 'stick') { A.sfx.tie(); A.flash(e.x, e.y); A.spray(e.x, e.y, 28, '#ffe27a', 7); A.pop(e.x, e.y, e.made); if (e.made === 'Beryllium-8') A.note('Quick, before it falls apart!', 0, 2.4); else if (e.made !== L.goal) A.note(`${e.made}. Not what we need here`, 0, 2.5); } else if (e.type === 'bounce') { A.sfx.boing(); A.spray(e.x, e.y, 8, '#fff', 3); const z = [e.a, e.b].map(b => `${b.Z},${b.N}`).sort().join(' '); A.note(z === '1,0 1,0' ? 'Two protons alone do not hold' : z === '0,1 0,1' ? 'Two neutrons alone do not hold' : 'Those two do not stick', 0, 2.2); } else if (e.type === 'apart') { A.sfx.snap(); A.spray(e.x, e.y, 14, '#fff', 4); if (!over) A.note('Beryllium-8 fell apart again', 0, 2.2); } else if (e.type === 'wall') A.sfx.boing(.4); }
      if (over) return; if (p.done()) { over = true; A.win(); return; } if (p.shots && !aim && p.quiet > (p.b.some(b => b.held) ? 9 : 5)) { over = true; A.lose('Not this time'); }
    },
    down(x, y) { if (over) return; const b = near(p.b.filter(b => b.held), x, y, 1.7); if (b) { aim = { b, ox: b.x, oy: b.y, x, y }; A.sfx.pick(1); } }, move(x, y) { if (aim) { aim.x = x; aim.y = y; } },
    up() { if (!aim) return; const v = cap(aim.x - aim.ox, aim.y - aim.oy), b = aim.b; aim = null; if (v && b.held) fire(b, v); }, cancel() { aim = null; },
    show() { const s = L.s.find(s => p.b.find(b => b.id === s[0])?.held); if (!s || p.shots && !s[3]) { A.note('Press Restart, then Show me', 0, 2.4); return; } const v = hypot(s[1], s[2]); mark = { b: p.b.find(b => b.id === s[0]), v: [s[1] / v * L.max, s[2] / v * L.max] }; A.note(s[3] ? 'Throw this one right after the first sticks' : 'Pull back all the way, so that the arrow points like this', 0, 3.5); },
    key(k) { const a = p.b.filter(b => b.held); if (over || !a.length) return; if (k === 'enter') { if (ka) { fire(ka.b, [cos(ka.a) * ka.v, sin(ka.a) * ka.v]); ka = null; } else if (a[cursor]) ka = { b: a[cursor], a: -PI / 2, v: L.max * .7 }; return; } if (ka) { if (k === 'arrowleft') ka.a -= A.shift ? .01 : .04; if (k === 'arrowright') ka.a += A.shift ? .01 : .04; if (k === 'arrowup') ka.v = min(L.max, ka.v + .4); if (k === 'arrowdown') ka.v = max(1, ka.v - .4); return; } cursor = (cursor + 1) % a.length; A.say(NAMES[`${a[cursor].Z},${a[cursor].N}`]); },
    draw(g) {
      const t = A.clock, v = aim ? cap(aim.x - aim.ox, aim.y - aim.oy) : ka ? [cos(ka.a) * ka.v, sin(ka.a) * ka.v, ka.v] : null, who = aim?.b || ka?.b;
      for (const b of p.b) { const r = size(b); dot(g, b.x, b.y + .1, r + GAP); g.fillStyle = '#ffffff1c'; g.fill(); g.setLineDash([.1, .16]); g.strokeStyle = '#ffffff88'; g.lineWidth = .05; g.stroke(); g.setLineDash([]); if (b.Z === 4) { g.beginPath(); g.arc(b.x, b.y, r + .5, -PI / 2, -PI / 2 + T * max(0, 1 - b.age / BE8)); g.strokeStyle = '#ffc02e'; g.lineWidth = .18; g.stroke(); } }
      if (A.keys && !ka) { const b = p.b.filter(b => b.held)[cursor]; if (b) ring(g, b.x, b.y, size(b) + .3, t, '#ffc46b'); }
      if (mark?.b) { ring(g, mark.b.x, mark.b.y, size(mark.b) + .3, t); arrow(g, mark.b.x, mark.b.y, mark.v[0] * .35, mark.v[1] * .35, .24, '#fff'); }
      if (v) { if (aim) { const d = hypot(aim.x - aim.ox, aim.y - aim.oy), k = min(1, L.max / K / d); yarn(g, who.x, who.y, who.x + (aim.x - aim.ox) * k, who.y + (aim.y - aim.oy) * k, WOOL, '#ff9a3d', v[2] / L.max * .5, t, .24); }
        const q = { ...who }, dtt = 1 / 90, m = q.Z + q.N; let vx = v[0], vy = v[1], x = q.x, y = q.y; g.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { for (const o of p.b) if (o !== who && o.Z && q.Z) { const dx = x - o.x, dy = y - o.y, d = max(.3, hypot(dx, dy)); vx += 14 * q.Z * o.Z * dx / d ** 3 / m * dtt; vy += 14 * q.Z * o.Z * dy / d ** 3 / m * dtt; } x += vx * dtt; y += vy * dtt; if (i % 7 === 6) { dot(g, x, y, .09 - i * .0005); g.fill(); } } tag(g, v[2] >= L.max - .01 ? 'Full speed' : v[2] > L.max * .6 ? 'Fast' : 'Slow', who.x, who.y - size(who) - .65, .42); }
      for (const b of p.b) { const s = b.Z === 4 ? sin(t * 40) * .05 : 0; nucleus(g, b.Z, b.N, b.x + s, b.y, b.turn); }
      for (const b of p.b) if (b.Z && (!b.held || b === who)) { const f = push(b), d = hypot(...f); if (d > .02) { const k = min(1.7, .25 + d * 4) / d; arrow(g, b.x + f[0] / d * size(b), b.y + f[1] / d * size(b), f[0] * k, f[1] * k, .15, '#ff8a1f'); } }
      if (!aim) for (const b of p.b) if (b.held || p.b.length < 4) tag(g, NAMES[`${b.Z},${b.N}`], b.x, min(H - .3, b.y + size(b) + .5), .38, '#2a1538cc');
      tag(g, `Goal: ${L.goal}`, 2.2, .72, .5, INK);
    },
  };
}

export function glue(L, A) {
  let st = 0, N = 0, tries = 0, fly = null, over = false, done = [], jolt = 0, wait = 0; const el = A.el, Z = () => L.stages[st][0], top = () => [20, 60, 170][st];
  const ui = () => { el('slide').max = top(); el('slide').value = N; el('slideL').textContent = `${Z()} protons and ${N} neutron${N === 1 ? '' : 's'}`; }; const set = n => { if (fly || over) return; const was = N; N = clamp(n | 0, 0, top()); if (N !== was) A.sfx.pick(1 + N % 5); ui(); };
  el('slide').oninput = () => set(+el('slide').value); el('less').onclick = () => { A.wake(); set(N - 1); }; el('more').onclick = () => { A.wake(); set(N + 1); };
  const SAY = { push: 'The push wins. It needs a lot more neutrons', few: 'Not enough: a proton soon turns into a neutron. Add a few', nearly: 'So close! That one lasts for years, but not for ever', many: 'Too many: a neutron soon turns into a proton. Take some out', spill: 'Far too many. Neutrons drip off' };
  el('go').onclick = () => { if (fly || over) return; A.wake(); const r = hold(Z(), N); tries++; fly = { r, t: 0, Z: Z(), N }; if (r === 'ok') { done.push(`${Cap(L.stages[st][1])}-${Z() + N}`); A.sfx.tie(); A.note(`${done.at(-1)} holds for ever!`, 1, 2.6); } else { A.note(SAY[r], 0, 3.6); (r === 'push' ? A.sfx.snap : A.sfx.no)(); if (tries > L.par - 3 + st) A.cost(0); } };
  ui();
  return {
    get live() { return { st, N, over, fly, set, tries }; },
    step(dt) { jolt += dt; if (!fly) return; fly.t += dt; if (fly.t > (fly.r === 'ok' ? 2.4 : 2)) { const r = fly.r; fly = null; if (r === 'ok') { if (st === L.stages.length - 1) { over = true; A.cost(max(0, tries)); A.win(); } else { st++; N = Z(); N = 0; ui(); A.note(`Next: ${L.stages[st][1]}, with ${Z()} protons`, 0, 2.5); } } } },
    down() {}, move() {}, up() {}, cancel() {}, key() {},
    show() { const s = STABLE[Z()]; A.note(`${Cap(L.stages[st][1])} holds with ${s.join(', ').replace(/, (\d+)$/, ' or $1')} neutrons`, 0, 5); },
    draw(g) {
      const z = Z(), n = N, a = z + n, r = min(.56, 3.9 / (.54 * Math.sqrt(170 + z * .6)) * .52 * (st === 2 ? 1 : st === 1 ? 1.65 : 2.4)), h = over ? 'ok' : hold(z, n), loose = h === 'ok' ? 0 : h === 'push' ? 1 : .35, pts = pack(max(a, 5)).slice(0, a), k = r / .52, spread = 1 + (h === 'push' ? .22 : 0), cx = 5, cy = 6.6, f = fly, big = a > 60;
      for (let i = 0; i < a; i++) { let [x, y] = pts[i], p = isP(i, z, a); const j = loose * .05 * (over ? 0 : 1); x = x * spread + sin(jolt * 23 + i * 2.1) * j; y = y * spread + cos(jolt * 27 + i * 1.3) * j; if (f) { const e = f.t; if (f.r === 'push') { const d = hypot(x, y) || 1; x += x / d * e * e * 9; y += y / d * e * e * 9; } if (f.r === 'spill' && !p && i > a * .8) { y += e * e * 6; x += (rnd(i) - .5) * e * 4; } if ((f.r === 'few' || f.r === 'nearly') && e > .7 && i === firstOf(z, a, true)) p = false; if (f.r === 'many' && e > .7 && i === firstOf(z, a, false)) p = true; } A.ball(g, p, cx + x * k, cy + y * k, r, st); if (f && e2(f) && i === firstOf(z, a, f.r !== 'many')) { dot(g, cx + x * k, cy + y * k, r * (1.3 + f.t)); g.strokeStyle = '#ffe27a'; g.lineWidth = .14; g.stroke(); } }
      tag(g, `${Cap(L.stages[st][1])}: ${z} protons`, 2.6, .72, .5, INK); if (done.length) tag(g, done.join(', '), 5, 1.75, .42, WOOL, INK); if (big && f?.r === 'ok') ring(g, cx, cy, .56 * Math.sqrt(a) * k + .5, jolt);
    },
  };
  function e2(f) { return ['few', 'nearly', 'many'].includes(f.r) && f.t > .5 && f.t < 1.3; }
  function firstOf(z, a, p) { for (let i = a - 1; i >= 0; i--) if (isP(i, z, a) === p) return i; return -1; }
}

export function hill(L, A) {
  let i = 0, done = [], mv = null, over = false, mark = null; const X = a => .7 + Math.sqrt(a) / Math.sqrt(238) * 8.8, Y = b => 11.2 - b * .82, Q = () => L.quiz[i], el = A.el;
  const at = a => { let k = HILL.findIndex(h => h[0] >= a); if (k < 1) return HILL[max(0, k)][1]; const [a0, b0] = HILL[k - 1], [a1, b1] = HILL[k]; return b0 + (b1 - b0) * (Math.sqrt(a) - Math.sqrt(a0)) / (Math.sqrt(a1) - Math.sqrt(a0)); };
  const answer = k => { if (mv || over) return; A.wake(); mark = null; const q = Q(), good = k === q.ans; if (good) { mv = { good, t: 0, to: q.to }; A.sfx.tie(); A.note(q.ans === 'leave' ? 'Right. Nothing to gain at the top' : `Uphill! Gives off ${q.e}`, 1, 3.4); A.text(q.say); } else { A.miss(); A.sfx.no(); const a = k === 'fuse' ? min(238, q.A * 2) : k === 'split' ? q.A / 2 : q.A; mv = { t: 0, to: [[a, at(a)]] }; A.note(k === 'leave' ? 'There is energy to gain here' : 'Downhill. That costs energy', 0, 2.4); } };
  document.querySelectorAll('#hill button').forEach(b => { b.onclick = () => answer(b.dataset.a); });
  return {
    get live() { return { i, over, mv }; },
    step(dt) { if (!mv) return; mv.t += dt; if (mv.t > (mv.good ? 3.6 : 1.7)) { const g = mv.good; mv = null; if (g) { done.push(Q()); if (i === L.quiz.length - 1) { over = true; A.win(); } else { i++; A.text(L.say); } } } },
    down() {}, move() {}, up() {}, cancel() {}, key() {}, show() { mark = Q().ans; A.note({ fuse: 'Press together', split: 'Split it', leave: 'Leave it' }[mark], 0, 3); },
    draw(g) {
      const [x0, , x1, y1] = A.view, t = A.clock, q = Q(), path = () => { g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, Y(0)); g.lineTo(X(1), Y(0)); HILL.forEach(h => g.lineTo(X(h[0]), Y(h[1]))); g.lineTo(x1, Y(7.55)); g.lineTo(x1, y1); g.closePath(); };
      path(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = .3; g.stroke(); g.fillStyle = '#a5477f'; g.fill(); g.save(); path(); g.clip(); g.translate(0, .55); path(); g.fillStyle = '#6f3a78'; g.fill(); g.restore(); path(); g.strokeStyle = '#ff9ad0'; g.lineWidth = .09; g.stroke();
      for (const [a, b, n, dx, dy, al] of [[4, 7.074, 'Helium-4', -.15, -.35, 'right'], [56, 8.79, 'Iron-56', 0, -.42, 'center'], [12, 7.68, 'Carbon-12', .1, .6, 'left'], [2, 1.112, 'Deuterium', .35, .1, 'left'], [235, 7.591, 'Uranium', .25, .75, 'right']]) { dot(g, X(a), Y(b), .1); g.fillStyle = '#fff'; g.fill(); text(g, n, clamp(X(a) + dx, .2, 9.8), Y(b) + dy, .43, dy < 0 ? INK : '#fff', UI, al); }
      text(g, 'heavier', 8.9, 11.6, .4, '#ffd9ec', UI, 'right'); arrow(g, 9, 11.6, .7, 0, .08, '#ffd9ec', '#5b2f6d'); 
      const from = [X(q.A), Y(q.B)], e = mv ? clamp((mv.t - .1) / 1, 0, 1) : 0, k = e * e * (3 - 2 * e), back = mv && !mv.good && mv.t > 1.1 ? clamp((mv.t - 1.1) / .5, 0, 1) : 0, s = k * (1 - back); const to = mv ? mv.to : [[q.A, q.B]], r = .3 + .006 * Math.sqrt(q.A);
      to.forEach(([a, b], j) => { const x = from[0] + (X(a) - from[0]) * s, y = from[1] + (Y(b) - from[1]) * s - sin(s * PI) * .7; const A0 = clamp(Math.round(Math.sqrt(q.A) * 1.4), 3, 14); nucleus(g, A0 >> 1, A0 - (A0 >> 1), x, y - .45 - r * 1.8, t * .3 + j, r); if (mv?.good && mv.t > 1 && q.ans !== 'leave') for (let n = 0; n < 6; n++) { const u = n / 6 * T + t, d = 1.1 + (mv.t - 1) * 1.2, al = max(0, 1 - (mv.t - 1) / 1.6); g.globalAlpha = al; arrow(g, x + cos(u) * d, y - .9 + sin(u) * d, cos(u) * .6, sin(u) * .6, .12, '#ffe27a'); g.globalAlpha = 1; } });
      box(g, .3, .1, 9.4, 1.15, .28, WOOL, .07); text(g, `${i + 1} of ${L.quiz.length}: ${q.n}`, 5, .46, .5, INK, FONT); text(g, Cap(q.d), 5, .94, .42);
    },
  };
}
export const SCENES = { bunch, throw: throwing, pull: pulling, pot, glue, hill };
