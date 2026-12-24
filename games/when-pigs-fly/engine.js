/* The air, the glider and the ground. Metres, seconds, kilograms and radians, y points up.
   The glider flies in a flat slice of the world. In a turn it leaves the slice for a moment: psi is its heading, 0 is right and pi is left. */
export const G = 9.81, RHO = 1.2;
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rad = d => d * PI / 180;

/* ---------- The glider: b wing length, c wing width, k curve 0 to 1, n nose weight 0 to 1, load [kg, metres ahead of the wing] ---------- */
const TAIL = 5.6, ARM = 3.2, WASH = .65;                        // lift slope times area of the tail, its distance, and how much of the wing's angle it sees
export function build({ b = 10, c = 1.1, k = .3, n = .6 } = {}, load = [0, 0]) {
  const S = b * c, AR = b / c, m = 92 + S * 1.7 + b * b * .05 + load[0], a = 6 / (1 + 2 / AR), a0 = -rad(1 + 5 * k), max = 1.12 + .6 * k;
  const g = { b, c, k, n, S, AR, m, a, a0, max, stall: a0 + max / a, cd0: .012 + .016 * k * k + .3 / S, ind: 1 / (PI * .85 * AR), load };
  g.cg = -.45 + .95 * n + load[0] * load[1] / m;                // where the weight sits, in metres ahead of the wing's lift
  g.margin = g.cg + TAIL * WASH * ARM / (a * S);                // below zero every wobble grows
  g.cruise = Math.min(.72, max * .6); g.trim = a0 + g.cruise / a; g.rig = WASH * g.trim + S * g.cruise * .12 / (TAIL * ARM);
  g.slowest = Math.sqrt(2 * m * G / (RHO * S * max)); g.speed = Math.sqrt(2 * m * G / (RHO * S * g.cruise));
  let best = 0; for (let q = .2; q < max; q += .02) best = Math.max(best, q / (g.cd0 + q * q * g.ind)); g.glide = best; g.I = m * 1.05;
  return g;
}
/* lift and drag numbers of the wing at an angle to the air */
export function wing(g, al) {
  al = Math.atan2(Math.sin(al), Math.cos(al)); const lo = g.a0 - .95 / g.a, off = al > g.a0 ? al - g.stall : lo - al, torn = 1 / (1 + Math.exp(-(off - .015) / .016));
  return { cl: (1 - torn) * g.a * (al - g.a0) + torn * 1.05 * Math.sin(2 * al), cd: g.cd0 + (1 - torn) * (g.a * (al - g.a0)) ** 2 * g.ind + torn * 1.9 * Math.sin(al) ** 2, torn };
}

/* ---------- The land and its air ---------- */
export function world(L) {
  const P = L.land, n = P.length, d = [], s = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) s.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  const h = x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let a = 0, b = n - 1; while (b - a > 1) { const q = a + b >> 1; P[q][0] <= x ? a = q : b = q; } const w = P[b][0] - P[a][0], t = (x - P[a][0]) / w, u = 1 - t; return P[a][1] * (1 + 2 * t) * u * u + s[a] * w * t * u * u + P[b][1] * t * t * (3 - 2 * t) - s[b] * w * t * t * u; };
  const slope = x => (h(x + .5) - h(x - .5)), U = L.wind || 0;
  const air = (x, y) => {
    let w = 0; const e = Math.max(0, y - h(x));
    if (U) w += U * slope(x) * Math.exp(-e / (L.reach || 30)) * .9;
    for (const q of L.lifts || []) { const r = (x - q.x) / q.r; if (Math.abs(r) < 2.5) w += q.w * Math.exp(-r * r * 1.4) * clamp(e / 8, 0, 1) * clamp((q.top - y) / 12, 0, 1); }
    return [U, w];
  };
  const solid = []; for (const o of L.things || []) { const y = h(o[1]), k = o[3] || 1; if (o[0] === 'tree') solid.push({ x: o[1], y: y + 6 * k, r: 2.7 * k }, { x: o[1], y: y + 2.4 * k, r: 1 }); if (o[0] === 'poplar') for (let i = 1; i < 6; i++) solid.push({ x: o[1], y: y + 2.2 * i * k, r: 1.1 * k }); if (o[0] === 'church') solid.push({ x0: o[1] - 2.4, x1: o[1] + 2.4, y0: y, y1: y + 17 * k }, { x: o[1], y: y + 18.5 * k, r: 1.2 }, { x0: o[1], x1: o[1] + 13, y0: y, y1: y + 7 }); if (o[0] === 'mill') solid.push({ x0: o[1] - 2.2, x1: o[1] + 2.2, y0: y, y1: y + 11 }); if (o[0] === 'barn') solid.push({ x0: o[1] - 6, x1: o[1] + 6, y0: y, y1: y + 7.5 }); if (o[0] === 'shed') solid.push({ x0: o[1] - 9, x1: o[1] + 9, y0: y + o[2], y1: y + o[2] + 4 }); if (o[0] === 'bridge') solid.push({ x0: o[1] - o[2] / 2, x1: o[1] + o[2] / 2, y0: o[3], y1: o[3] + 2.6 }); if (o[0] === 'balloon') solid.push({ x: o[1], y: o[2], r: 6 }, { x: o[1], y: o[2] - 9, r: 1.2 }); }
  const hit = (x, y, r) => solid.some(o => o.r ? (x - o.x) ** 2 + (y - o.y) ** 2 < (r + o.r) ** 2 : x > o.x0 - r && x < o.x1 + r && y > o.y0 - r && y < o.y1 + r);
  return { h, slope, air, hit, solid, end: P[n - 1][0], from: P[0][0] };
}

/* ---------- A flight ---------- */
export const BELLY = .9;
export function start(L, land, shape) {
  const g = build({ ...L.ship, ...shape }, L.load), v = L.push || Math.max(13, g.speed), [x, y] = L.start, tilt = L.aim || 0, w = land.air(x, y);
  return { L, land, g, x, y, u: v * Math.cos(tilt), v: v * Math.sin(tilt), w, th: tilt + Math.min(g.trim, .16), q: 0, d: 1, psi: 0, bank: 0, turn: 0, e: 0, stick: 0, brake: 0, t: 0, dist: 0, top: y, al: g.trim, V: v, cl: g.cruise, cd: .05, torn: 0, pull: 1, ga: tilt,
    apples: (L.apples || []).map(([x, y]) => ({ x, y, got: false })), spin: 0, loops: 0, stalls: 0, was: 0, ground: false, over: null, why: '', leg: 0, events: [] };
}
export const vx = s => s.u * Math.cos(s.psi) * s.d + s.w[0];     // speed over the ground
export function turn(s) { if (s.over || s.ground || s.turn || Math.abs(Math.atan2(s.v - s.w[1], s.u)) > 1 || Math.cos(s.th) < .4) return false; s.turn = 1; s.events.push(['turn', s.x, s.y]); return true; }
const crash = (s, why) => { s.over = 'crash'; s.why = why; s.events.push(['crash', s.x, s.y]); };

export function step(s, dt, stick, brake) {
  if (s.over) return; const { g, L, land } = s; s.t += dt; s.stick = stick; s.e += clamp(stick - s.e, -dt * 5, dt * 5); s.brake += clamp((brake ? 1 : 0) - s.brake, -dt * 4, dt * 4);
  if (s.ground) { /* skidding on the grass */
    const k = land.slope(s.x), dir = Math.sign(s.gs), gone = Math.abs(s.gs) - (8 + s.brake * 3 + G * k * dir) * dt; s.gs = gone > 0 ? gone * dir : 0; s.x += s.gs * dt; s.y = land.h(s.x) + BELLY; s.th += (Math.atan(k) * s.d - s.th) * Math.min(1, dt * 7); s.V = Math.abs(s.gs); s.torn = 0; s.pull = 1; eat(s);
    if (water(L, s.x)) return crash(s, 'water'); if (land.hit(s.x, s.y + .6, 1)) return crash(s, 'thing'); if (!s.gs) rest(s); return;
  }
  /* speed through the air: flying into other air changes it at once */
  const w = land.air(s.x, s.y), c = Math.cos(s.psi) * s.d; s.u -= (w[0] - s.w[0]) * c; s.w = w;
  const ay = s.v - w[1], V = Math.max(.5, Math.hypot(s.u, ay)), ga = Math.atan2(ay, s.u), al = Math.atan2(Math.sin(s.th - ga), Math.cos(s.th - ga)), Q = .5 * RHO * V * V, f = wing(g, al), near = clamp((s.y - land.h(s.x)) / (g.b * .7), .12, 1), cl = f.cl * (1 - .22 * s.brake) * (1.08 - .08 * near), cd = f.cd - (1 - near) * .4 * (1 - f.torn) * f.cl ** 2 * g.ind + s.brake * 1.3 / g.S; // close to the ground the air cannot get out of the way
  if (s.turn) s.bank += clamp(.82 - s.bank, -dt * 2.2, dt * 2.2); else s.bank += clamp(-s.bank, -dt * 2.2, dt * 2.2); if (s.psi > PI - .45) s.turn = -1;
  if (s.turn === -1) s.bank = Math.max(.25, s.bank - dt * 4.4);
  const lift = Q * g.S * cl, drag = Q * g.S * cd, up = Math.cos(s.bank), ux = s.u / V, uy = ay / V;
  s.u += (-lift * up * uy - drag * ux) / g.m * dt; s.v += ((lift * up * ux - drag * uy) / g.m - G) * dt;
  if (s.turn) { s.psi += Math.max(.25, lift * Math.sin(s.bank) / (g.m * Math.max(6, s.u))) * dt; if (s.psi >= PI) { s.psi = 0; s.d *= -1; s.turn = 0; s.bank = 0; } }
  /* the tail turns the nose, the wing's lift tips it when the weight sits elsewhere */
  const want = g.rig + s.e * (s.e > 0 ? .27 : .2) + (s.turn ? .045 : 0), at = clamp(WASH * al - want + s.q * ARM / V, -.38, .38), M = Q * (-g.S * cl * g.cg - TAIL * at * ARM - f.torn * Math.sign(al) * g.S * .13); s.q = clamp(s.q + M / g.I * dt, -5, 5); s.th += s.q * dt;
  s.x += (s.u * c + w[0]) * dt; s.y += s.v * dt; s.dist += Math.abs(s.u * c + w[0]) * dt; s.top = Math.max(s.top, s.y); Object.assign(s, { al, V, cl, cd, torn: f.torn, pull: lift / (g.m * G), lift, drag, ga });
  if (f.torn > .5 && al > 0 && !s.was) { s.was = 1; s.stalls++; s.events.push(['stall', s.x, s.y]); } if (f.torn < .1 && s.was) { s.was = 0; s.events.push(['caught', s.x, s.y]); s.caught = (s.caught || 0) + 1; }
  s.spin += s.q * dt; if (s.spin * s.q < 0 && Math.abs(s.q) > .5) s.spin = 0; if (Math.abs(s.spin) > 5.9 && Math.cos(s.th) > .8) { s.loops++; s.spin = 0; s.events.push(['loop', s.x, s.y]); }
  eat(s);
  /* the ground */
  if (land.hit(s.x, s.y, 1)) return crash(s, 'thing');
  const k = land.slope(s.x), high = s.y - BELLY - land.h(s.x);
  if (high <= 0) {
    const dir = Math.cos(s.psi) * s.d, gs = s.u * dir + w[0], into = (k * gs - s.v) / Math.hypot(1, k), nose = Math.atan2(Math.sin(s.th), Math.cos(s.th)) - Math.atan(k) * s.d; s.y = land.h(s.x) + BELLY; s.th = nose + Math.atan(k) * s.d; s.into = into;
    if (water(L, s.x)) return crash(s, 'water'); if (s.turn) return crash(s, 'wingtip'); if (into > 3.8) return crash(s, 'hard'); if (nose < -.35 || nose > .75 || Math.cos(s.th) < 0) return crash(s, 'nose'); if (Math.abs(k) > .45) return crash(s, 'steep');
    s.ground = true; s.gs = gs; s.touch = s.x; s.landing = Math.abs(gs); s.events.push(['touch', s.x, s.y]);
  }
  if (s.x > land.end + 60 || s.x < land.from - 60) { s.over = 'lost'; s.why = 'away'; }
}
export const water = (L, x) => (L.ponds || []).some(([a, b]) => x > a && x < b);
export const inField = (L, x) => L.free || x >= L.field[0] && x <= L.field[1];
function eat(s) { for (const o of s.apples) if (!o.got && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 < 3.7 ** 2) { o.got = true; s.events.push(['apple', o.x, o.y]); } }
function rest(s) { const L = s.L, need = L.need; s.over = !inField(L, s.touch) ? 'lost' : need === 'loop' && !s.loops || need === 'stall' && !s.caught ? 'undone' : 'won'; s.why = s.over === 'lost' ? s.touch < L.field[0] === (L.field[0] > L.start[0]) ? 'short' : 'long' : ''; s.events.push([s.over, s.x, s.y]); }

/* ---------- The pilot behind "Show me", which also proves every flight can be done ----------
   way: [x, y] fly there (always further right), [x, y, speed] at that speed, ['up', x, y] circle at x until that high, ['loop'], ['stall'], ['land'] aim for the field */
export function pilot(s) {
  const { g, L, land } = s, W = L.way, vxg = vx(s), hi = s.y - BELLY - land.h(s.x); if (s.over) return [0, 0, false]; let p = W[Math.min(s.leg, W.length - 1)], brake = 0, ask = false; const next = () => { s.leg++; s.mark = null; };
  if (s.ground) return [0, L.brake, false];
  const face = tx => { if (!s.turn && (tx - s.x) * s.d < 0) ask = true; };
  const fly = (gam, vmin = g.slowest * 1.18, vmax = 99) => { /* hold a path without letting the speed run out */
    const sl = clamp((s.V - vmin) / 2.5, -1, 1); if (sl < 1) gam = Math.min(gam, sl * .14 - .06); if (s.V > vmax) gam = Math.max(gam, .02);
    return clamp((gam - s.ga) * 3.2 - s.q * .35 + (s.i = clamp((s.i || 0) + (gam - s.ga) * .012, -.6, .6)) - Math.max(0, s.al - g.stall + .05) * 14, -1, 1); };
  if (p[0] === 'loop') { s.mark ??= s.loops; if (s.loops > s.mark) { next(); return [0, 0, false]; } s.go = s.go || s.V > (p[1] || 25); return [s.go ? clamp(.95 - Math.max(0, s.al - g.stall + .03) * 16, -1, 1) : fly(-.8), 0, false]; }
  if (p[0] === 'stall') { if (s.caught) next(); return [s.stalls ? -.25 : 1, 0, false]; }
  if (p[0] === 'up') { if (s.y >= p[2]) s.mark = true; if (s.mark && !s.turn) { if (s.d < 0) ask = s.x < W[s.leg + 1][0] - 40 - 5 * Math.abs(s.w[0]); else if (s.x < W[s.leg + 1][0] - 8) { next(); return pilot(s); } } if ((s.x - p[1]) * s.d > 9 - s.w[0] * s.d * 2.5 && !s.turn) ask = true; return [fly(-.03, g.slowest * (s.turn ? 1.3 : 1.18)), 0, ask]; }
  if (p[0] === 'land') {
    const [a, b] = L.field, back = s.d < 0, near = back ? b : a, aim = p[1] ?? near + s.d * Math.min(18, (b - a) * .25), slow = g.slowest * 1.18, float = 7 * Math.max(0, s.V ** 2 - slow ** 2) / (2 * G) * Math.abs(vxg / s.V) * (L.brake ? .3 : 1), left = (aim - s.x) * s.d, rise = land.slope(s.x + vxg * .4) * vxg;
    if (hi > 14) face(aim); if (L.brake) brake = left < 0 || (left < 14 * hi && hi < 40);
    if (hi < 4 - Math.min(0, s.v) * 1.1) { if (s.v < -4) brake = false; const hold = left > s.V * 1.1 * (L.raft ? .5 : 1) && s.V > slow, sink = hold ? (1.2 - hi) * .7 : -1.3 - hi * .4, off = sink - (s.v - rise); if (hold || off > 0 || hi < 2.5) { s.i = clamp((s.i || 0) + off * .012, -.5, .7); return [clamp(off * .3 * 15 / s.V + s.i - s.q * .45 - Math.max(0, s.al - g.stall + .02) * 14, -1, 1), brake, false]; } }
    return [fly(Math.max(-.5, Math.atan2(land.h(aim - s.d * float) + BELLY + .8 - s.y, Math.max(12, left - float))), g.slowest * 1.15), brake, ask];
  }
  if (s.x > p[0] - 1.5) { next(); p = W[Math.min(s.leg, W.length - 1)]; if (typeof p[0] === 'string') return pilot(s); }
  face(p[0]); const dx = Math.abs(p[0] - s.x), gam = Math.atan2(p[1] - s.y, Math.max(6, dx)); if (L.brake) brake = gam < -.22 && !p[2];
  return [fly(gam, p[2] || undefined), brake, ask];
}
