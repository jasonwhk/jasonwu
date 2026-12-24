/* The rigging. Everything on the stage moves along one line or turns about one point, so each thing is a single number:
   a load's height, a beam's tilt (the sine of its angle), a loose pulley's height, and how far Pim has pulled or run.
   Ropes, stops and floors are one-sided limits on those numbers. The solver finds the forces that respect them,
   so nobody tells it what a pulley is worth: the mechanical advantage comes out by itself. */
export const PULL = 100, G = 9.81, TOP = 9.2, RADII = { S: .5, M: 1, L: 1.5 };

/* ---------- Gears ---------- */
/* A piece is a gear (S, M, L), a drum (a number, its radius) or two gears on one axle, 'LS': back layer first, front layer second. */
export const layers = p => typeof p === 'number' || !p ? [] : p.length === 2 ? [RADII[p[0]], RADII[p[1]]] : [RADII[p]];
const discs = (peg, piece) => layers(piece).map((r, i) => ({ r, z: (peg.z || 0) + i }));
export function room(level, rig, at, piece) {
  const w = level.winch, a = w.pegs[at];
  return Object.entries(rig.gears).every(([k, p]) => k === at || discs(a, piece).every(d => discs(w.pegs[k], p).every(e => d.z !== e.z || Math.hypot(a.x - w.pegs[k].x, a.y - w.pegs[k].y) > d.r + e.r - .03)));
}
/* How fast each axle turns when Pim's wheel turns once, and how much rope the drum winds for each metre Pim runs. */
export function train(level, rig) {
  const w = level.winch, turn = { A: 1 }, queue = ['A']; let jam = false;
  while (queue.length) {
    const a = queue.pop(), pa = w.pegs[a];
    for (const b in w.pegs) if (b !== a && rig.gears[b]) for (const d of discs(pa, rig.gears[a])) for (const e of discs(w.pegs[b], rig.gears[b])) {
      if (d.z !== e.z || Math.abs(Math.hypot(pa.x - w.pegs[b].x, pa.y - w.pegs[b].y) - d.r - e.r) > .03) continue;
      const t = -turn[a] * d.r / e.r; if (b in turn) { if (Math.abs(turn[b] - t) > .001) jam = true; } else { turn[b] = t; queue.push(b); }
    }
  }
  const drum = w.drum ?? (typeof rig.gears.A === 'number' ? rig.gears.A : 0), t = turn[w.out || 'A'];
  return { turn, jam, drum, k: drum && t ? drum * Math.abs(t) / w.R : 0 };
}

/* ---------- Places a rope can go ---------- */
export function node(level, id) {
  const [a, b] = id.split('.'), t = level.tops?.[a]; if (t) return { x: t.x, y: t.y ?? TOP, r: t.ring ? 0 : .3, up: true, end: !!t.ring };
  if (a === 'pim') return { x: level.pim ?? 8.7, y: .9, r: 0, end: true };
  if (a === 'drum') { const p = level.winch.pegs[level.winch.out || 'A']; return { x: p.x, y: p.y, r: 0, end: true, drum: true }; }
  if (a === 'beam') return { body: 'beam', c: level.beam.pull, y: level.beam.H - (b === 'w' ? .55 : 0), r: b === 'w' ? .3 : 0, up: true, end: b !== 'w' };
  const f = level.frees?.[a]; if (f) return b === 'h' ? { body: a, c: 1, x: f.x, y: -.5, r: 0, end: true } : { body: a, c: 1, x: f.x, y: 0, r: .3 };
  const l = level.loads[a]; return b === 'r' ? { body: a, c: 1, x: l.x + l.ring, y: l.h + .1, r: 0, end: true } : { body: a, c: 1, x: l.x + l.wheels[+b], y: l.h + .4, r: .3 };
}
export const beamX = (level, rig, notch, s = 0) => level.beam.x + rig.f + (notch - rig.f) * Math.sqrt(1 - s * s);

/* ---------- One go at lifting ---------- */
export function build(level, rig, strength = PULL) {
  const B = [], ix = {}, body = (id, q, m, w = 0) => { ix[id] = B.length; B.push({ id, q, v: 0, m, w }); }, rows = [], row = (coef, e, tag) => { const r = { coef: coef.map(([id, c]) => [ix[id], c]).filter(x => x[1]), e, tag, l: 0 }; rows.push(r); return r; };
  const beam = level.beam, S = { level, rig, B, ix, rows, ropes: [], t: 0, on: false, d: 0, strength };
  const tilt = beam ? beam.s ?? (level.tops?.T0 ? beam.min ?? -.4 : beam.max ?? .4) : 0; if (beam) body('beam', tilt, 90);
  for (const id in level.loads) { const l = level.loads[id]; const at = rig.at?.[id]; body(id, l.y ?? (at != null ? Math.max(0, beam.H + (at - rig.f) * tilt - (l.line || 0)) : 0), l.kg, l.kg); }
  for (const id in level.frees || {}) body(id, level.frees[id].y, 4);
  body('drive', 0, 6);
  if (beam) {
    if (beam.floor) { row([['beam', beam.len - rig.f]], -beam.H + .1); row([['beam', -rig.f]], -beam.H + .1); } else { row([['beam', 1]], beam.min ?? -.4); row([['beam', -1]], -(beam.max ?? .4)); }
  }
  for (const id in level.loads) {
    const l = level.loads[id], at = rig.at?.[id]; row([[id, 1]], l.floor ?? 0, 'floor'); if (l.max) row([[id, -1]], -l.max, 'max');
    if (at != null) row([[id, 1], ['beam', -(at - rig.f)]], beam.H - (l.line || 0), 'beam');
    if (l.pin) S.pin = row([[id, 1]], l.y, 'pin');
  }
  for (const id in level.frees || {}) { row([[id, 1]], 1); row([[id, -1]], -TOP + .7); }
  row([['drive', 1]], 0); S.motor = { l: 0 };
  if (level.winch) S.train = train(level, rig);
  for (let i = 0; i < 240; i++) solve(S, 1 / 120); for (const b of B) b.v = 0;
  /* Ropes go on once everything has settled, just taut. */
  S.loose = [];
  (level.ropes || []).forEach((r, i) => {
    const ids = [r.from, ...(r.via || []), ...rig.ropes[i]], ns = ids.map(id => node(level, id)), tied = ns.length > 1 && ns.at(-1).end; if (!tied) { S.loose.push(i); return; }
    const y = n => n.y + (n.body ? n.c0 * B[ix[n.body]].q : 0), coef = {}; ns.forEach(n => { if (n.body === 'beam') { n.c0 = n.c - rig.f; n.x = beamX(level, rig, n.c); } else n.c0 = n.c; }); let len = 0, real = 0;
    for (let j = 1; j < ns.length; j++) { const a = ns[j - 1], b = ns[j], s = y(a) >= y(b) ? 1 : -1; real += Math.hypot(a.x - b.x, y(a) - y(b)); len += s * (y(a) - y(b)); if (a.body) coef[a.body] = (coef[a.body] || 0) - s * a.c0; if (b.body) coef[b.body] = (coef[b.body] || 0) + s * b.c0; }
    const k = r.from === 'pim' ? 1 : r.from === 'drum' ? S.train.k : 0, list = Object.entries(coef); if (k) list.push(['drive', -k]);
    const e = list.reduce((sum, [id, c]) => sum + c * B[ix[id]].q, 0), R = row(list, e, 'rope'); S.ropes[i] = { row: R, real, tension: 0 }; if (r.len && real > r.len) S.short = { i, real, len: r.len };
  });
  S.start = Object.fromEntries(B.map(b => [b.id, b.q])); S.wind = level.winch ? S.train.k : 1; S.v = level.v || 2; S.t = 0; S.still = 0; S.good = 0; return S;
}
function solve(S, dt) {
  const { B, rows, motor } = S, go = S.on && !S.short; for (const b of B) b.v -= b.w ? G * dt : 0;
  for (const r of rows) { r.C = -r.e; r.k = 0; for (const [i, c] of r.coef) { r.C += c * B[i].q; r.k += c * c / B[i].m; } if (r === S.pin && S.on) r.k = 0; if (!r.k) r.l = 0; for (const [i, c] of r.coef) B[i].v += c * r.l / B[i].m; }
  const D = B[S.ix.drive], cap = S.strength * G * dt, aim = go ? (S.v || 0) : -(S.v || 0) * 2; motor.l = Math.min(motor.l, go ? cap : 1e9); D.v += motor.l / D.m;
  for (let n = 0; n < 80; n++) {
    const want = (aim - D.v) * D.m, ml = Math.max(0, Math.min(go ? cap : 1e9, motor.l + want)); D.v += (ml - motor.l) / D.m; motor.l = ml;
    for (const r of rows) { if (!r.k) continue; let v = 0; for (const [i, c] of r.coef) v += c * B[i].v; const want = -(v + (r.C > 0 ? r.C / dt : r.C * .15 / dt)) / r.k, l = Math.max(0, r.l + want), d = l - r.l; r.l = l; for (const [i, c] of r.coef) B[i].v += c * d / B[i].m; }
  }
  for (const b of B) b.q += b.v * dt; S.t += dt;
}
/* Where a rope place is right now, on the stage. */
export function spot(S, id) {
  const n = node(S.level, id), b = n.body && S.B[S.ix[n.body]].q; if (n.body === 'beam') { n.x = beamX(S.level, S.rig, n.c, b); n.y += (n.c - S.rig.f) * b; } else if (n.body) { n.y += b; if (S.rig.at?.[n.body] != null) n.x = beamX(S.level, S.rig, S.rig.at[n.body], S.B[S.ix.beam].q); } return n;
}
export const y = (S, id) => S.B[S.ix[id]].q;
export const lifted = (S, id) => y(S, id) - S.start[id];

/* Steps the show and says how it is going: S.over is '', 'won' or the reason it did not work. */
export function step(S, dt = 1 / 120) {
  solve(S, dt); const L = S.level, D = S.B[S.ix.drive]; S.d = D.q; S.force = S.motor.l / dt / G;
  for (const r of S.ropes) if (r) r.tension += (r.row.l / dt / G - r.tension) * .12;
  if (!S.on || S.over) return;
  S.on_t = (S.on_t || 0) + dt; const stars = Object.entries(L.loads).filter(([, l]) => l.goal != null);
  if (L.toss) { const [id, l] = stars[0], b = S.B[S.ix[id]]; S.peak = Math.max(S.peak ?? -9, b.q); if (b.q >= l.goal && b.v < 4.5) { S.over = 'won'; b.v = 0; } else if (b.q > TOP - .8) S.over = 'high'; else if (S.on_t > .9 && b.v < 0) S.over = 'low'; return; }
  if (S.loose.length) { if (S.on_t > .9) S.over = 'loose'; return; } if (S.short) { if (S.on_t > 1.2) S.over = 'short'; return; }
  if (L.winch && S.train.jam) { S.on = false; S.over = 'jam'; return; } if (L.winch && !S.train.k) { if (S.on_t > 1.6) S.over = 'free'; return; }
  S.good = stars.every(([id, l]) => y(S, id) >= l.goal - .01) ? S.good + dt : 0; if (S.good > .25) { S.over = 'won'; return; }
  if (L.limit && S.d >= L.limit) { S.over = 'tired'; return; }
  S.still = D.v < S.v * .03 ? S.still + dt : 0; if (S.still > 1.1) S.over = stars.some(([id]) => lifted(S, id) > .12) || (L.beam && (L.tops?.T0 ? S.B[S.ix.beam].q > (L.beam.max ?? .4) - .02 : S.B[S.ix.beam].q < (L.beam.min ?? -.4) + .02)) ? 'far' : 'heavy';
}

/* What the rig is worth to each star: how much further Pim moves than the load does. Found by letting a giant pull it. */
export function worth(level, rig) {
  const S = build(level, rig, 4 * Math.max(...Object.values(level.loads).map(l => l.kg))); if (S.loose.length || S.short || (level.winch && !S.train.k)) return {}; S.on = true; const out = {}, stars = Object.keys(level.loads).filter(id => level.loads[id].goal != null);
  /* Compare two moments well after the ropes have taken up the strain. */
  const ids = Object.keys(level.loads), from = {}, now = () => ({ d: S.B[S.ix.drive].q, y: Object.fromEntries(ids.map(id => [id, y(S, id)])) });
  S.v = .3; for (let i = 0; i < 900 && Object.keys(out).length < stars.length; i++) { solve(S, 1 / 120); if (stars.every(id => S.B[S.ix[id]].v < .12)) S.v = Math.min(S.v * 1.03, 200); for (const id of stars) { const up = lifted(S, id); if (out[id] || up < .04) continue; if (!from[id]) { from[id] = now(); continue; } const a = from[id], b = now(), dy = b.y[id] - a.y[id]; if (dy > .2) out[id] = { ma: (b.d - a.d) / dy, help: ids.reduce((h, o) => stars.includes(o) ? h : h - level.loads[o].kg * (b.y[o] - a.y[o]) / dy, 0) }; } }
  return out;
}

/* ---------- What the player can touch ---------- */
/* Everything rope number i may go to next. */
export function targets(level, rig, i) {
  const r = level.ropes[i], ids = [...Object.keys(level.tops || {}), ...Object.keys(level.frees || {}), ...Object.entries(level.loads).flatMap(([id, l]) => [...(l.wheels || []).map((_, k) => `${id}.${k}`), ...(l.ring != null ? [`${id}.r`] : [])]), ...(level.beam && !level.tops?.T0 ? ['beam.w'] : [])];
  return ids.filter(id => !(r.via || []).includes(id) && id !== r.from.split('.')[0] && !level.ropes.some((o, k) => k !== i && ((o.via || []).includes(id) || rig.ropes[k]?.includes(id)))).map(id => ({ id, ...node(level, id) }));
}
/* Pim's pace: the intended rig takes about four seconds. */
export function pace(level) { if (level.v) return; if (level.toss) { level.v = 1; return; } const [id, l] = Object.entries(level.loads).find(([, l]) => l.goal != null), S = build(level, level.sol); level.v = Math.max(...Object.values(worth(level, level.sol)).map(w => w.ma)) * (l.goal - S.start[id]) / 3.6; if (Object.values(level.loads).filter(l => l.goal != null).length > 1) level.v *= 1.8; }
