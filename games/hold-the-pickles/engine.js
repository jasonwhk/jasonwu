/* Hold the Pickles: the rules, without any drawing. Units are the pixels of a 224 x 256 screen, time is in seconds. */
export const DT = 1 / 120, WALK = 58, CLIMB = 44, JUMP = 98, G = 282, PIN = 9;
const FALL = 62, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const yAt = (p, x) => p.x1 === p.x0 ? p.y0 : p.y0 + (p.y1 - p.y0) * clamp((x - p.x0) / (p.x1 - p.x0), 0, 1);
const rand = s => { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* The parts of a stage that never change. */
export function world(L) {
  const plats = L.plats.map(([x0, y0, x1, y1, kind = '', belt = 0]) => ({ x0, y0, x1, y1, kind, belt })); let k = 0;
  for (const p of plats) if (p.kind === 'pick') p.pick = k++;
  const ladders = L.ladders.map(([x, a, b, broken]) => ({ x, a, b, broken: !!broken, bot: yAt(plats[a], x), top: yAt(plats[b], x) }));
  const spot = ([x, p]) => ({ x, y: yAt(plats[p], x), p });
  return { L, plats, ladders, picks: k, moose: { ...spot(L.moose), face: L.moose[2] }, goal: L.goal && spot(L.goal), fryer: L.fryer && spot(L.fryer), pins: L.pins.map(spot), treats: L.treats.map(t => ({ ...spot(t), kind: t[2] })), lifts: L.lifts || [], hams: L.hams || [] };
}
/* Lift cars: where each one is at a given time. */
export function cars(w, t) {
  const out = []; w.lifts.forEach((l, i) => { const run = l.bot - l.top; for (let k = 0; k < l.n; k++) { const d = ((t * Math.abs(l.v) + k * run / l.n) % run + run) % run; out.push({ x0: l.x, x1: l.x + l.w, y: l.v < 0 ? l.bot - d : l.top + d, v: l.v, i, k }); } }); return out;
}
export const ham = (h, t) => { const a = h[3] * Math.sin(t * 2 * Math.PI / h[4] + h[5]); return { a, x: h[0] + Math.sin(a) * h[2], y: h[1] + Math.cos(a) * h[2] }; };

/* shift 0 is the first time round; every later shift is quicker. */
export function start(w, shift = 0, seed = 1) {
  const { L } = w, k = 1 + Math.min(shift, 6) * .13, [x, p] = L.start, s = { w, k, seed, t: 0, over: '', wait: 0, score: 0, bonus: 5000, events: [], id: 1, foes: [], pins: w.pins.map(() => true), treats: w.treats.map(() => true), out: Array(w.picks).fill(false), left: w.picks, thrown: 0, next: (L.throws || {}).first ?? 1e9, feed: (L.feeds || []).map(f => f.first), more: L.more ? L.more.every : 1e9,
    h: { x, y: yAt(w.plats[p], x), vx: 0, vy: 0, on: p, car: -1, ladder: -1, face: 1, pin: 0, coyote: 0, want: 0, high: 0, walk: 0 } };
  for (const [fx, fp] of L.foes || []) chili(s, fx, fp); return s;
}
export function copy(s) { return { ...s, events: [], foes: s.foes.map(f => ({ ...f })), pins: s.pins.slice(), treats: s.treats.slice(), out: s.out.slice(), feed: s.feed.slice(), h: { ...s.h } }; }

function chili(s, x, p, hop = false) { s.foes.push({ id: s.id++, what: 'chili', x, y: yAt(s.w.plats[p], x), on: hop ? -1 : p, vx: 0, vy: hop ? -90 : 0, dir: x > 112 ? -1 : 1, ladder: -1, go: 0, last: -1, a: 0, age: 0 }); }
function roll(s, what, x, p, dir) { const y = yAt(s.w.plats[p], x); s.foes.push({ id: s.id++, what, x, y, on: what === 'bagel' ? -1 : p, vx: 0, vy: what === 'bagel' ? -125 : 0, dir, ladder: -1, go: 0, last: -1, a: 0, age: 0 }); }

const solid = (s, p) => p.pick === undefined || !s.out[p.pick];
/* The platform that carries on where another one ends. */
function beside(s, x, y, pad = 0) { const P = s.w.plats; for (let i = 0; i < P.length; i++) { const p = P[i]; if (x >= p.x0 - pad && x <= p.x1 + pad && solid(s, p) && Math.abs(yAt(p, x) - y) < 2.5) return i; } return -1; }
/* The platform that a fall from y0 to y1 lands on. */
function floor(s, x, y0, y1, pad = 0) { let hit = -1, best = 1e9; const P = s.w.plats; for (let i = 0; i < P.length; i++) { const p = P[i]; if (x < p.x0 - pad || x > p.x1 + pad || !solid(s, p)) continue; const y = yAt(p, x); if (y0 <= y + .8 && y1 >= y && y < best) { best = y; hit = i; } } return hit; }

function die(s, why) { if (!s.over) { s.over = 'lost'; s.why = why; s.events.push(['die', s.h.x, s.h.y]); } }
function points(s, n, x, y, what) { s.score += n; s.events.push([what, x, y, n]); }

/* pad: { x: -1..1, y: -1 up .. 1 down, jump: true on the step in which the button goes down } */
export function step(s, pad) {
  s.t += DT; if (s.over) return; const { w } = s, { L } = w;
  s.bonus = Math.max(0, 5000 - Math.floor(s.t / 1.7) * 100);
  hero(s, pad); if (s.over) return; throwing(s);
  for (const f of s.foes) { f.age += DT; if (f.what === 'chili') wander(s, f); else if (f.what === 'bagel') bounce(s, f); else tumble(s, f); }
  s.foes = s.foes.filter(f => !f.gone); hits(s);
}

function hero(s, pad) {
  const { h, w } = s, { L } = w, P = w.plats; h.pin = Math.max(0, h.pin - DT); h.want = pad.jump ? .12 : Math.max(0, h.want - DT);
  const px = Math.abs(pad.x) > .3 ? Math.sign(pad.x) : 0, py = Math.abs(pad.y) > .3 ? Math.sign(pad.y) : 0;
  if (h.ladder >= 0) { /* on a ladder */
    const l = w.ladders[h.ladder]; h.y += py * CLIMB * DT; h.walk += Math.abs(py) * CLIMB * DT; h.x += (l.x - h.x) * .2;
    if (h.y <= l.top) { h.y = l.top; h.on = l.b; h.ladder = -1; } else if (h.y >= l.bot) { h.y = l.bot; h.on = l.a; h.ladder = -1; } h.vx = h.vy = 0; h.high = h.y; if (h.ladder >= 0) return;
  }
  const grounded = h.on >= 0 || h.car >= 0;
  if (grounded && py && !h.pin && h.on >= 0) for (let i = 0; i < w.ladders.length; i++) { /* step onto a ladder */
    const l = w.ladders[i]; if (l.broken || Math.abs(l.x - h.x) > 6.5) continue; const up = py < 0 && Math.abs(l.bot - h.y) < 2.5, down = py > 0 && Math.abs(l.top - h.y) < 2.5; if (up || down) { h.ladder = i; h.on = -1; h.y += py * .5; h.vx = 0; return; }
  }
  if (px) h.face = px; const to = px * WALK, grip = grounded ? (L.ice && h.on >= 0 ? 85 : 900) : 230; if (grounded || px) h.vx += clamp(to - h.vx, -grip * DT, grip * DT);
  h.x += h.vx * DT; if (h.on >= 0) h.x += P[h.on].belt * DT; h.walk = grounded && Math.abs(h.vx) > 4 ? h.walk + Math.abs(h.vx) * DT : grounded ? 0 : h.walk;
  if (h.x < 6 || h.x > 218) { h.x = clamp(h.x, 6, 218); h.vx = 0; }
  const m = w.moose; if (h.y > m.y - 40 && h.y <= m.y + 3 && Math.abs(h.x - m.x) < 20) { h.x = m.x + (h.x < m.x ? -20 : 20); h.vx = 0; }
  const all = w.lifts.length ? cars(w, s.t) : [];
  if (h.on >= 0) { const p = P[h.on]; if (h.x < p.x0 || h.x > p.x1 || !solid(s, p)) { let n = beside(s, h.x, h.y); if (n < 0) n = beside(s, h.x, h.y, 2.5); pull(s, h.on, h.x); if (n >= 0 && !solid(s, P[n])) n = -1; h.on = n; if (n < 0) { h.coyote = .08; h.vy = 0; h.high = h.y; } } if (h.on >= 0) h.y = yAt(P[h.on], h.x); }
  else if (h.car >= 0) { const c = all[h.car]; if (h.x < c.x0 - 3 || h.x > c.x1 + 3 || Math.abs(c.y - h.y) > 4) { h.car = -1; h.coyote = .08; h.vy = 0; h.high = h.y; } else h.y = c.y; }
  if (h.on < 0 && h.car < 0) h.coyote = Math.max(0, h.coyote - DT);
  if (h.want && !h.pin && (h.on >= 0 || h.car >= 0 || h.coyote > 0)) { if (h.on >= 0) h.vx = clamp(h.vx + P[h.on].belt * .6, -80, 80); h.on = h.car = -1; h.coyote = h.want = 0; h.vy = -JUMP; h.high = h.y; s.events.push(['jump', h.x, h.y]); }
  if (h.on < 0 && h.car < 0) { /* in the air */
    const y0 = h.y; h.vy = Math.min(260, h.vy + G * DT); h.y += h.vy * DT; h.high = Math.min(h.high, h.y);
    if (h.vy > 0) {
      let hit = floor(s, h.x, y0, h.y, 2.5); if (hit >= 0) { h.y = yAt(P[hit], h.x); h.on = hit; land(s); }
      else all.forEach((c, i) => { if (h.car < 0 && h.x > c.x0 - 3 && h.x < c.x1 + 3 && y0 <= c.y - c.v * DT + 1 && h.y >= c.y) { h.y = c.y; h.car = i; land(s); } });
    }
    if (h.y > 264) die(s, 'pit');
  }
  if (s.over) return;
  w.pins.forEach((q, i) => { if (s.pins[i] && h.ladder < 0 && Math.abs(h.x - q.x) < 9 && h.y - 20 < q.y - 16 && h.y > q.y - 24) { s.pins[i] = false; h.pin = PIN; s.events.push(['pin', q.x, q.y]); } });
  w.treats.forEach((q, i) => { if (s.treats[i] && Math.abs(h.x - q.x) < 9 && Math.abs(h.y - q.y) < 12) { s.treats[i] = false; points(s, 500, q.x, q.y - 10, 'treat'); } });
  if (w.goal && h.on === w.goal.p && Math.abs(h.x - w.goal.x) < 13) { s.over = 'won'; s.events.push(['won', h.x, h.y]); }
}
function land(s) { const { h } = s; h.vy = 0; h.coyote = 0; s.events.push(['land', h.x, h.y]); if (h.y - h.high > FALL) die(s, 'fell'); }
/* Leaving a cocktail stick behind pulls it out. */
function pull(s, i, x) {
  const p = s.w.plats[i]; if (p?.pick === undefined || s.out[p.pick]) return; s.out[p.pick] = true; s.left--; points(s, 200, (p.x0 + p.x1) / 2, p.y0, 'pick');
  for (const f of s.foes) if (f.on === i) f.on = -1;
  if (!s.left) { s.over = 'won'; s.events.push(['won', x, p.y0]); }
}

function throwing(s) {
  const { w } = s, { L } = w, T = L.throws, m = w.moose;
  if (T && s.t >= s.next) { const d = T.dirs[s.thrown % T.dirs.length]; let p = m.p; const x = m.x + d * 17; if (x > w.plats[p].x1 || x < w.plats[p].x0) p = Math.max(p, beside(s, x, m.y, 3)); roll(s, T.what, x, p, d); s.thrown++; s.next += T.every / s.k * (T.what === 'barrel' ? .8 + rand(s) * .4 : 1); s.events.push(['throw', m.x, m.y]); }
  (L.feeds || []).forEach((f, i) => { if (s.t >= s.feed[i]) { roll(s, f.what, f.at[0], f.at[1], 1); s.feed[i] += f.every / s.k; } });
  if (s.t >= s.more) { s.more += L.more.every / s.k; if (s.foes.length < L.more.max + (s.k > 1.2)) { const far = L.more.at.reduce((a, b) => Math.abs(a[0] - s.h.x) > Math.abs(b[0] - s.h.x) ? a : b); chili(s, ...far, true); } }
}

/* Barrels and bowls of soup */
function tumble(s, f) {
  const { w, h } = s, P = w.plats, v = (w.L.throws.speed || 0) * (1 + (s.k - 1) * .6);
  if (f.ladder >= 0) { const l = w.ladders[f.ladder]; f.y += 50 * DT; f.a += 5 * DT; if (f.y >= l.bot) { f.y = l.bot; f.on = l.a; f.ladder = -1; f.dir = downhill(P[l.a], -f.dir); } return; }
  if (f.on < 0) { const y0 = f.y; f.vy = Math.min(200, f.vy + G * DT); f.y += f.vy * DT; f.x = clamp(f.x + f.vx * DT, 7, 217); f.a += f.dir * 4 * DT; const hit = floor(s, f.x, y0, f.y); if (hit >= 0) { f.y = yAt(P[hit], f.x); f.on = hit; f.vy = 0; f.last = -1; f.dir = downhill(P[hit], -f.dir, f.x); if (f.what === 'barrel') s.events.push(['thud', f.x, f.y]); } if (f.y > 275) f.gone = true; return; }
  const p = P[f.on], x0 = f.x, vx = f.what === 'bowl' ? p.belt : f.dir * v; f.x += vx * DT; f.a += vx * DT / 6;
  if (f.what === 'barrel') {
    for (let i = 0; i < w.ladders.length; i++) { const l = w.ladders[i]; if (l.b !== f.on && !(p.y0 === p.y1 && l.top === f.y && l.x >= p.x0 && l.x <= p.x1)) continue; if ((x0 - l.x) * (f.x - l.x) > 0 || f.last === i) continue; f.last = i; if (h.y > f.y + 8 && rand(s) < .27 && !(h.ladder === i && h.y < l.top + 22)) { f.ladder = i; f.x = l.x; f.on = -1; return; } }
    if (w.fryer && f.on === w.fryer.p && Math.abs(f.x - w.fryer.x) < 10) { f.gone = true; s.events.push(['fry', w.fryer.x, w.fryer.y]); if (s.foes.filter(q => q.what === 'chili').length < (s.k > 1.2 ? 3 : 2) && Math.hypot(h.x - f.x, h.y - f.y) > 40) chili(s, w.fryer.x - Math.sign(w.fryer.x - 112) * 14, w.fryer.p, true); return; }
  }
  if (f.x < -9 || f.x > 233) { f.gone = true; return; }
  if (f.x < p.x0 && p.x0 > 4 || f.x > p.x1 && p.x1 < 220) { const n = beside(s, f.x, f.y); if (n >= 0 && f.what === 'bowl') f.on = n; else { f.on = -1; f.vx = f.what === 'bowl' ? vx : vx * .65; f.vy = 0; } } else f.y = yAt(p, f.x);
}
const downhill = (p, flat) => p.y1 > p.y0 + 1 ? 1 : p.y1 < p.y0 - 1 ? -1 : flat;

function bounce(s, f) {
  f.vy += 300 * DT; const y0 = f.y, m = s.w.plats[s.w.moose.p]; f.y += f.vy * DT; f.x += f.dir * (f.x > m.x1 + 8 ? 12 : 62) * DT; f.a += f.dir * 6 * DT;
  if (f.x <= m.x1 + 3 && y0 <= m.y0 + 1 && f.y >= m.y0) { f.y = m.y0; f.vy = -125; s.events.push(['boing', f.x, f.y]); } if (f.y > 275) f.gone = true;
}

/* Chilis walk about, turn round at the ends and use the ladders. */
function wander(s, f) {
  const { w, h } = s, P = w.plats, v = (h.pin ? 20 : 29) * s.k;
  if (f.ladder >= 0) { const l = w.ladders[f.ladder]; f.y += f.go * 27 * s.k * DT; if (f.y <= l.top || f.y >= l.bot) { f.on = f.go < 0 ? l.b : l.a; f.y = f.go < 0 ? l.top : l.bot; f.ladder = -1; f.dir = rand(s) < .5 ? -1 : 1; } return; }
  if (f.on < 0) { const y0 = f.y; f.vy = Math.min(200, f.vy + G * DT); f.y += f.vy * DT; if (f.vy > 0) { const hit = floor(s, f.x, y0, f.y, 1); if (hit >= 0) { f.on = hit; f.y = yAt(P[hit], f.x); f.vy = 0; } } if (f.y > 275) f.gone = true; return; }
  const p = P[f.on], x0 = f.x; f.x += (f.dir * v + p.belt * .5) * DT;
  for (let i = 0; i < w.ladders.length; i++) {
    const l = w.ladders[i]; if (l.broken || (x0 - l.x) * (f.x - l.x) > 0) continue; const go = l.a === f.on || Math.abs(l.bot - f.y) < 2 ? -1 : l.b === f.on || Math.abs(l.top - f.y) < 2 ? 1 : 0; if (!go || f.last === i && f.age % 5 > 1.5) continue; f.last = i;
    const toward = Math.abs(h.y - f.y) > 14 && Math.sign(h.y - f.y) === go; if (rand(s) < (toward ? .55 : .1)) { f.ladder = i; f.go = go; f.on = -1; f.x = l.x; return; }
  }
  const m = w.moose, blocked = Math.abs(f.y - m.y) < 4 && Math.abs(f.x - m.x) < 24 && (m.x - f.x) * f.dir > 0;
  if (f.x < p.x0 || f.x > p.x1 || f.x < 6 || f.x > 218 || blocked) { const n = f.x < 6 || f.x > 218 || blocked ? -1 : beside(s, f.x, f.y); if (n >= 0) f.on = n; else { f.x = clamp(f.x, Math.max(6, p.x0), Math.min(218, p.x1)); f.dir = blocked ? -f.dir : f.x < (p.x0 + p.x1) / 2 ? 1 : -1; } }
  f.y = yAt(P[f.on], f.x);
}

const SIZE = { barrel: 4.6, bowl: 4.4, bagel: 4.6, chili: 4.6 };
/* Where the rolling pin is: it swings between overhead and straight ahead. */
export const swing = h => h.pin % .34 > .17 ? 'up' : 'down';
function hits(s) {
  const { h, w } = s, hb = { x0: h.x - 3.2, x1: h.x + 3.2, y0: h.y - 15, y1: h.y - 1 }, touch = (b, x, y, r) => { const dx = x - clamp(x, b.x0, b.x1), dy = y - clamp(y, b.y0, b.y1); return dx * dx + dy * dy < r * r; };
  if (h.pin) { const box = swing(h) === 'up' ? { x0: h.x - 6, x1: h.x + 6, y0: h.y - 30, y1: h.y - 14 } : { x0: Math.min(h.x, h.x + h.face * 19), x1: Math.max(h.x, h.x + h.face * 19), y0: h.y - 14, y1: h.y }; for (const f of s.foes) if (touch(box, f.x, f.y - 6, 6)) { f.gone = true; points(s, 300, f.x, f.y - 8, 'smash'); s.events.at(-1).push(f.what); } s.foes = s.foes.filter(f => !f.gone); }
  for (const f of s.foes) {
    if (touch(hb, f.x, f.y - 6, SIZE[f.what])) return die(s, f.what);
    if (h.on < 0 && h.car < 0 && h.ladder < 0 && !f.done && f.on >= 0 && Math.abs(f.x - h.x) < 5 && f.y - 6 > h.y && f.y - h.y < 24) { f.done = true; points(s, 100, h.x, h.y - 22, 'over'); } if (f.done && h.on >= 0) f.done = false;
  }
  for (const q of w.hams) { const b = ham(q, s.t); if (touch(hb, b.x, b.y, 6)) return die(s, 'ham'); }
}
