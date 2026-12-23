/* Track shapes and the physics of one ride. No drawing here, so it also runs in Node.
   Lengths are metres, times are seconds. Energies are "per weight" (E / mg), which makes them heights in metres:
   height energy = y, motion energy = v² / 2g, and heat = what friction has taken so far. */
export const G = 9.81, LEAD = 14, RUNOUT = 20, KMH = 3.6;
const DS = .2;

/* A smooth curve through points that is level at both ends (clamped cubic spline). */
function spline(p) {
  const n = p.length, a = [], b = [], c = [], d = [];
  for (let i = 0; i < n; i++) {
    const h0 = i ? p[i][0] - p[i - 1][0] : 0, h1 = i < n - 1 ? p[i + 1][0] - p[i][0] : 0;
    a[i] = h0; b[i] = 2 * (h0 + h1); c[i] = h1;
    d[i] = 6 * ((h1 ? (p[i + 1][1] - p[i][1]) / h1 : 0) - (h0 ? (p[i][1] - p[i - 1][1]) / h0 : 0));
  }
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
  const m = Array(n); m[n - 1] = d[n - 1] / b[n - 1];
  for (let i = n - 2; i >= 0; i--) m[i] = (d[i] - c[i] * m[i + 1]) / b[i];
  let k = 0;
  return x => {
    while (k < n - 2 && x > p[k + 1][0]) k++;
    while (k > 0 && x < p[k][0]) k--;
    const [x0, y0] = p[k], [x1, y1] = p[k + 1], h = x1 - x0, A = (x1 - x) / h, B = (x - x0) / h;
    return [A * y0 + B * y1 + ((A ** 3 - A) * m[k] + (B ** 3 - B) * m[k + 1]) * h * h / 6,
      (y1 - y0) / h + (-(3 * A * A - 1) * m[k] + (3 * B * B - 1) * m[k + 1]) * h / 6, A * m[k] + B * m[k + 1]];
  };
}

/* A loop 1 m high. The heading turns through a full circle; `tight` says how much sharper the top bends than the bottom. */
const shapes = {};
function loopShape(tight) {
  if (shapes[tight]) return shapes[tight];
  const N = 720, pts = [[0, 0, 0, 0]]; let x = 0, y = 0, s = 0, top = 0;
  const bend = f => 1 + (tight - 1) * (1 - Math.cos(f)) / 2;
  for (let i = 0; i < N; i++) {
    const f = (i + .5) / N * 2 * Math.PI, ds = 2 * Math.PI / N / bend(f);
    x += Math.cos(f) * ds; y += Math.sin(f) * ds; s += ds; top = Math.max(top, y);
    pts.push([x, y, s, (i + 1) / N * 2 * Math.PI]);
  }
  return shapes[tight] = { pts: pts.map(p => [p[0] / top, p[1] / top, p[2] / top, p[3]]), width: x / top, bend: f => bend(f) * top };
}
export const TIGHT = 2.4, SHIFT = 3.2;

/* Turns the level and the player's settings into points along the rails:
   s along the track, x, y, z, heading f, bend k (1/radius, positive = curving towards the riders' heads), loop number or -1. */
export function build(level, v) {
  const S = [], loops = level.n.filter(n => n.loop).length;
  let s = 0, z = -loops * SHIFT / 2, part = [];
  const add = (x, y, zz, f, k, l) => {
    const q = S[S.length - 1];
    if (q) { const d = Math.hypot(x - q.x, y - q.y); if (d < 1e-6) return; s += d; }
    S.push({ s, x, y, z: zz, f, k, l });
  };
  const flush = () => {
    if (part.length < 2) return;
    const c = spline(part), x0 = part[0][0], x1 = part[part.length - 1][0];
    for (let x = x0; x < x1;) { const [y, a, b] = c(x), r = Math.hypot(1, a); add(x, y, z, Math.atan(a), b / r ** 3, -1); x += DS / r; }
    const [y, , b] = c(x1); add(x1, y, z, 0, b, -1);
  };
  const y0 = v[0], at = [], top = [];
  for (let x = -LEAD; x < level.n[0].x; x += DS) add(x, y0, z, 0, 0, -1);
  let li = 0;
  level.n.forEach((n, i) => {
    if (!n.loop) { part.push([n.x, v[i]]); if (n.flat) { flush(); part = [[n.x, v[i]]]; } return; }
    const h = v[i], shape = loopShape(n.round ? 1 : TIGHT), w = shape.width * h / 2;
    part.push([n.x - w, n.y]); flush();
    at[i] = S.length;
    const step = Math.max(1, Math.floor(DS / h / (shape.pts[1][2])));
    for (let j = step; j < shape.pts.length - 1; j += step) {
      const p = shape.pts[j], f = p[3], t = f / 2 / Math.PI;
      if (!top[i] && f >= Math.PI) top[i] = S.length;
      add(n.x - w + p[0] * h, n.y + p[1] * h, z + SHIFT * t * t * (3 - 2 * t), f, shape.bend(f) / h, li);
    }
    z += SHIFT; li++; part = [[n.x + w, n.y]];
  });
  flush();
  const e = S[S.length - 1], x1 = e.x;
  level.n.forEach((n, i) => { if (!n.loop) at[i] = S.findIndex(q => q.l < 0 && q.x >= n.x - 1e-6 && Math.abs(q.y - v[i]) < 1.5); });
  const end = e.s;
  for (let x = x1 + DS; x <= x1 + RUNOUT; x += DS) add(x, e.y, z, 0, 0, -1);
  return { S, at, top, end, len: s, low: Math.min(...S.map(q => q.y)) };
}

export function locate(S, s, from = 0) { // the point at distance s, blended between samples
  let a = 0, b = S.length - 1;
  if (S[from] && S[from].s <= s && S[from + 1] && S[from + 1].s >= s) { a = from; b = from + 1; }
  while (b - a > 1) { const m = (a + b) >> 1; if (S[m].s <= s) a = m; else b = m; }
  const p = S[a], q = S[b], t = Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s || 1))), mix = k => p[k] + (q[k] - p[k]) * t;
  return { i: a, x: mix('x'), y: mix('y'), z: mix('z'), f: q.f < p.f - 3 ? p.f : mix('f'), k: mix('k'), l: p.l };
}

export const SPRING = .5;                       // height a spring pays for, per metre pulled, squared
export const BALLOON = 1.7, SEAT = 1.1, PUSH = 1.3, EASY = .35, EDGE = 9; // friction counts from the edge of the first drop

/* One whole ride, worked out before it is shown. */
export function ride(level, v, track = build(level, v)) {
  const S = track.S, dt = 1 / 600, loss = level.loss || 0, frames = [];
  let s = LEAD - 4, i = 0, t = 0, heat = 0, vel = PUSH;
  if (level.spring) vel = Math.sqrt(2 * G * SPRING * v[v.length - 1] ** 2);
  let p = locate(S, s); const E = p.y + vel * vel / 2 / G;
  const pops = (level.balloons || []).map(() => 0), gates = (level.gates || []).map(() => null);
  const gateS = (level.gates || []).map(g => g.n === undefined ? track.end : S[g.top ? track.top[g.n] : track.at[g.n]].s);
  let gMax = 1, gMaxS = 0, float = 0, far = s, back = 0, out = null, step = 0, highest = -1;
  const frame = (g, extra) => frames.push({ t, s, x: p.x, y: p.y, z: p.z, f: p.f, l: p.l, v: vel, g, heat, ...extra });
  while (!out && t < 90) {
    // speed Verlet along the rails: gravity pulls along the slope, friction always against the motion
    const rub = p.x > EDGE ? loss : 0, drag = rub * G * Math.sign(vel), a = -G * Math.sin(p.f) - drag;
    const ds = vel * dt + a * dt * dt / 2; s += ds;
    const q = locate(S, s, p.i), a2 = -G * Math.sin(q.f) - drag, was = vel;
    vel += (a + a2) / 2 * dt; heat += Math.abs(ds) * rub; p = q; t += dt;
    if (!loss || Math.abs(vel) > .5) { const e = 2 * G * (E - heat - p.y); if (e > .25) vel = Math.sign(vel) * Math.sqrt(e); } // no drift
    const g = Math.cos(p.f) + vel * vel * p.k / G;
    if (vel > 0) {
      if (s > far) far = s;
      if (g > gMax) { gMax = g; gMaxS = s; }
      gateS.forEach((x, j) => { if (gates[j] === null && s >= x) gates[j] = vel * KMH; });
      if (level.float && p.l < 0 && g < EASY && g >= 0 && Math.abs(p.x - level.n[level.float.n].x) < 26) float += dt;
    }
    (level.balloons || []).forEach((b, j) => { if (!pops[j] && Math.hypot(p.x - Math.sin(p.f) * SEAT - b[0], p.y + Math.cos(p.f) * SEAT - b[1]) < BALLOON) pops[j] = t; });
    if (was > 0 && vel <= 0) { back = back || t; if (highest < 0) highest = s; }
    if (step++ % 5 === 0) frame(g);
    if (g < -.02) out = 'off';
    else if (s >= track.end) out = 'home';
    else if (back && (t - back > 4.5 || s < LEAD - 4)) out = 'back';
  }
  const stop = { s, x: p.x, y: p.y, l: p.l, t };
  if (out === 'off') { // free flight: the sideways speed stays, gravity does the rest
    let vx = vel * Math.cos(p.f), vy = vel * Math.sin(p.f), f = p.f; const spin = vel * p.k * .6; let k = 0;
    while (p.y > .4 && k < 3000) { // small parachutes open after a moment, so the riders come down gently
      const chute = k > 330 ? 1 : 0, sp = Math.hypot(vx, vy);
      vx -= chute * vx * sp * .12 * dt; vy -= (G + chute * vy * sp * .12) * dt; f += (chute ? -Math.sin(f) * 5 : spin) * dt;
      p = { ...p, x: p.x + vx * dt, y: p.y + vy * dt, f }; t += dt; vel = Math.hypot(vx, vy);
      if (k++ % 5 === 0) frame(0, { air: 1, chute });
    }
  }
  if (out === 'home') { // station brakes: what is left becomes heat
    const room = RUNOUT - 6, a = Math.max(vel * vel / 2 / room, .8); const h0 = heat, v0 = vel; let k = 0;
    while (vel > .05 && k < 9000) { vel = Math.max(0, vel - a * dt); s += vel * dt; t += dt; p = locate(S, s, p.i); heat = h0 + (v0 * v0 - vel * vel) / 2 / G; if (k++ % 5 === 0) frame(1, { brake: 1 }); }
  }
  const checks = [{ k: 'home', ok: out === 'home' }];
  if (level.balloons) checks.push({ k: 'balloons', ok: pops.every(Boolean), got: pops.filter(Boolean).length, of: pops.length });
  (level.gates || []).forEach((g, j) => checks.push({ k: 'gate', j, ok: gates[j] !== null && Math.round(gates[j]) >= (g.lo || 0) && Math.round(gates[j]) <= (g.hi || 999), got: gates[j] }));
  if (level.gmax) checks.push({ k: 'gmax', ok: gMax <= level.gmax + .04, got: gMax });
  if (level.float) checks.push({ k: 'float', ok: float >= level.float.t - .005, got: float });
  return { frames, out, stop, far, turned: highest, E, heat, pops, gates, gateS, gMax, gMaxS, float, checks, won: checks.every(c => c.ok), track, time: t };
}
