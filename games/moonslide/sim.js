// Moonslide: the road line, the drift physics, the scoring and the computer driver. No drawing here, so it also runs in node.
// Heading h: 0 looks along -z, growing to the right. Forward is (sin h, -cos h), right is (cos h, sin h).
const Sim = (() => {
const DT = 1 / 60, HALF = 6.5, EDGE = HALF - .55, STEP = 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sgn = Math.sign, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function road(def) {
  let k = [];
  for (const t of def.path.split(' ')) {
    if (t[0] === 's') { for (let i = 0; i < Math.round(+t.slice(1) / STEP); i++) k.push(0); continue; }
    const [deg, r] = t.slice(1).split('x').map(Number), a = deg * Math.PI / 180, n = Math.max(1, Math.round(a * r / STEP));
    for (let i = 0; i < n; i++) k.push((t[0] === 'r' ? 1 : -1) * a / (n * STEP));
  }
  for (let pass = 0; pass < 2; pass++) k = k.map((_, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += k[clamp(i + j, 0, k.length - 1)]; return s / 7; });
  const n = k.length, x = [0], y = [0], z = [0], h = [def.head * Math.PI / 180];
  for (let i = 1; i < n; i++) {
    h[i] = h[i - 1] + k[i - 1] * STEP; const m = (h[i] + h[i - 1]) / 2;
    const g = def.grade / 100 * (1 + .35 * Math.sin(i * .021 + def.seed)) * (1 - .45 * Math.min(1, Math.abs(k[i]) * 18)) * Math.min(1, i / 30) * clamp((n - i) / 45, .15, 1);
    x[i] = x[i - 1] + Math.sin(m) * STEP; z[i] = z[i - 1] - Math.cos(m) * STEP; y[i] = y[i - 1] - g * STEP;
  }
  // corners: stretches that bend one way, with an apex and a marker on the inside
  const corners = []; let c = null;
  for (let i = 0; i < n; i++) { const s = Math.abs(k[i]) > .008 ? sgn(k[i]) : 0; if (c && s !== c.dir) { c.b = i; if (c.turn > .45) corners.push(c); c = null; } if (s && !c) c = { a: i, dir: s, turn: 0, top: 0 }; if (c) { c.turn += Math.abs(k[i]) * STEP; if (Math.abs(k[i]) > c.top) c.top = Math.abs(k[i]); } }
  for (const q of corners) { let t = 0; for (let i = q.a; i < q.b; i++) { t += Math.abs(k[i]) * STEP; if (t >= q.turn * .55) { q.apex = i; break; } } }
  return { def, n, k, x, y, z, h, corners, start: 14, finish: n - 62, len: n * STEP, slick: def.slick || 1 };
}
// position across and along the road; i is the last known index, so only neighbours are searched
function where(R, x, z, i) {
  let best = i, bd = 1e9;
  for (let j = Math.max(0, i - 6); j <= Math.min(R.n - 1, i + 12); j++) { const d = (R.x[j] - x) ** 2 + (R.z[j] - z) ** 2; if (d < bd) { bd = d; best = j; } }
  const s = Math.sin(R.h[best]), c = Math.cos(R.h[best]), dx = x - R.x[best], dz = z - R.z[best], f = clamp((dx * s - dz * c) / STEP, -1, 1);
  return { i: best, f, lat: dx * c + dz * s, h: R.h[best] + R.k[best] * f * STEP, k: R.k[best], y: R.y[best] + (f > 0 ? (R.y[Math.min(R.n - 1, best + 1)] - R.y[best]) * f : (R.y[best] - R.y[Math.max(0, best - 1)]) * f) };
}
function car(R, spec, lat = 0, at = R.start) {
  const h = R.h[at];
  return { spec, x: R.x[at] + Math.cos(h) * lat, z: R.z[at] + Math.sin(h) * lat, y: R.y[at], i: at, lat, v: 0, d: h, h, b: 0, bv: 0, w: 0, dr: 0, st: 0, nitro: .35, boost: 0, rail: 0, hit: 0, prev: 0,
    score: 0, chain: 0, mult: 1, held: 0, grace: 0, best: 0, clip: 0, clips: 0, drifts: 0, angTop: 0, t: 0, done: 0, loose: 0, ev: [] };
}
// How much of the bend the car follows by itself, in grip and in a slide: relaxed, normal, raw
const ASSIST = [[.72, .88], [.50, .72], [.24, .46]];
// ...how strongly it straightens to the road and leans away from the edge, and how square a wall hit has to be to end a slide
const ALIGN = [1.9, 1, 0], EASE = [.16, .07, 0], HARD = [10.5, 8, 6];
const holds = (P, R, sliding) => (sliding ? 25 : 18.5) * P.grip * R.slick; // most sideways pull, m/s2: speed squared over radius
// inp: { steer -1..1, slide, nitro, go }
function step(R, c, inp, assist = 1, pace = 1) {
  c.ev.length = 0;
  const P = c.spec, W = where(R, c.x, c.z, c.i), k = W.k, slick = R.slick, rel0 = wrap(c.d - W.h), aid = (c.v > 5 ? 1 : 0) * (-rel0 * ALIGN[assist] - Math.sign(W.lat) * Math.max(0, Math.abs(W.lat) - 2.2) * EASE[assist]);
  c.i = W.i; c.t += inp.go ? DT : 0;
  c.st += clamp(inp.steer - c.st, -7 * DT, 7 * DT);
  const st = c.st, tap = inp.slide && !c.prev; c.prev = inp.slide ? 1 : 0;
  // engine, hill, air
  const top = 41 * Math.sqrt(P.pow) * pace, grade = (R.y[Math.max(0, W.i - 1)] - R.y[Math.min(R.n - 1, W.i + 1)]) / (2 * STEP);
  let a = inp.go ? 8.4 * P.pow * pace * (1 - (c.v / top) ** 2) + 5 * grade : -c.v * .9;
  if (inp.nitro && c.nitro > 0 && inp.go) { if (!c.boost) c.ev.push(['boost']); c.boost = 1; c.nitro = Math.max(0, c.nitro - DT / 3); a += 9; } else c.boost = 0;
  // Breaking loose: hold slide and steer. It never starts against the bend, and swaps sides when the road or a fresh tap says so.
  const side = Math.abs(st) > .2 ? sgn(st) : 0, bend = clamp(k * c.dr * 32, -1, 1);
  if (inp.go && inp.slide && !c.dr && side && c.v > 9 && k * side > -.008) { c.dr = side; c.bv += side * 2.4; c.drifts++; c.loose = 0; c.ev.push(['loose']); }
  else if (c.dr && side === -c.dr && Math.abs(st) > .4 && (k * side > .006 || (tap && k * side > -.004))) { c.dr = side; c.bv += side * 1.2; c.loose = 0; c.ev.push(['link']); }
  if (inp.slide && inp.go) a -= c.dr ? 6.5 : 14;
  let om, to; const v = Math.max(c.v, 4), A = ASSIST[assist][c.dr ? 1 : 0], cap = holds(P, R, c.dr) / v;
  if (c.dr) {
    const b2 = Math.max(0, bend);
    to = c.dr * ((.20 + .36 * b2 + (inp.slide ? .12 : 0)) * P.ang + .34 * st * c.dr); to = c.dr > 0 ? clamp(to, 0, 1.05) : clamp(to, -1.05, 0);
    c.bv += ((to - c.b) * 30 - c.bv * 9) * DT;
    om = clamp(A * k * v + aid + st * Math.min(.85, 15 / v), -cap, cap); a -= Math.abs(Math.sin(c.b)) * (5.2 + c.v * .1);
    c.loose = b2 < .15 && st * c.dr < .15 && !inp.slide ? c.loose + DT : 0;
    if (c.loose > .32 || c.v < 7) { c.dr = 0; c.ev.push(['grip']); }
  } else {
    to = st * .07; c.bv += ((to - c.b) * 60 - c.bv * 13) * DT;
    om = clamp(A * k * v + aid + st * Math.min(1.1, 12 / v), -cap, cap) * clamp(c.v / 5, 0, 1); a -= Math.abs(st) * c.v * .04;
  }
  c.b += c.bv * DT; c.push = Math.abs(A * k * v + st * 12 / v) > cap; // the tyres have no more to give, so the car runs wide
  c.w = om; c.v = Math.max(0, c.v + a * DT); c.d += om * DT; c.h = c.d + c.b;
  c.x += Math.sin(c.d) * c.v * DT; c.z -= Math.cos(c.d) * c.v * DT;
  // walls: slide along them, lose speed by how square the hit is
  const Q = where(R, c.x, c.z, c.i); c.i = Q.i; c.lat = Q.lat; c.y = Q.y; c.rail = Math.max(0, c.rail - DT); c.hit = Math.max(0, c.hit - DT);
  const lim = EDGE - .75 - Math.abs(Math.sin(c.h - Q.h)) * .9;
  if (Math.abs(c.lat) > lim) {
    const s = sgn(c.lat), rel = wrap(c.d - Q.h), into = Math.sin(rel) * s * c.v, over = Math.abs(c.lat) - lim;
    c.x -= Math.cos(Q.h) * s * over; c.z -= Math.sin(Q.h) * s * over; c.lat = s * lim;
    if (into > 0) {
      c.d = Q.h - s * Math.min(.05, into * .004); c.v *= 1 - clamp(into * .028, .002, .42); c.rail = .12;
      if (into > HARD[assist]) { c.ev.push(['crash', into, s]); c.hit = .5; c.b *= .45; c.bv = 0; if (c.dr) c.dr = 0; if (c.chain) { const keep = assist < 2 ? Math.round(c.chain) : 0; c.score += keep; c.ev.push(['lost', keep]); c.chain = 0; c.mult = 1; c.held = 0; } }
      else c.ev.push(['scrape', into, s]);
      c.h = c.d + c.b;
    }
  }
  // points: angle times speed, more the longer it is held, more beside the rail
  const live = inp.go && !c.done;
  if (live && c.dr && Math.abs(c.b) > .16) {
    const near = Math.abs(c.lat) > lim - .8; c.held += DT; c.grace = 1.5; c.mult = Math.min(6, 1 + c.held * .28);
    c.chain += c.v * Math.sin(Math.abs(c.b)) * 11 * (near ? 1.6 : 1) * DT; c.near = near; c.nitro = Math.min(1, c.nitro + Math.abs(Math.sin(c.b)) * DT * .26); c.angTop = Math.max(c.angTop, Math.abs(c.b));
  } else { c.near = false; if (c.chain && (c.grace -= DT) <= 0) bank(c); }
  while (c.clip < R.corners.length && R.corners[c.clip].apex <= c.i) { const q = R.corners[c.clip++]; if (live && c.dr && c.lat * q.dir > 1.1 && c.i - q.apex < 8) { c.chain += 260; c.clips++; c.ev.push(['clip', q]); } }
  if (live && c.i >= R.finish) { c.done = c.t; bank(c); c.ev.push(['finish']); }
}
function bank(c) { if (!c.chain) return; const p = Math.round(c.chain * c.mult); c.score += p; c.best = Math.max(c.best, p); c.ev.push(['bank', p]); c.chain = 0; c.mult = 1; c.held = 0; }
// two cars push each other aside
function bump(a, b) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 2.1 || d < .01) return 0; const p = (2.1 - d) / 2, nx = dx / d, nz = dz / d; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p;
  const f = Math.sin(a.d) * nx - Math.cos(a.d) * nz, dv = (a.v - b.v) * f; if (dv > 0) { a.v -= dv * .5; b.v += dv * .5; } return Math.abs(dv) + .3; }
// The computer driver. It looks along the road, picks a line and works the same controls as a thumb does.
function drive(R, c, assist = 1, o = {}) {
  const P = c.spec, v = Math.max(c.v, 6), at = j => clamp(Math.round(j), 0, R.n - 1), W = where(R, c.x, c.z, c.i), hold = holds(P, R, 1) * (o.care || .84);
  let dir = 0, dist = 199, brake = 0;
  for (let j = 0; j < 45; j++) { const kk = Math.abs(R.k[at(c.i + j)]), vc = Math.sqrt(hold / Math.max(.003, kk)); if (!dir && kk > .013) { dir = sgn(R.k[at(c.i + j)]); dist = j * STEP; } if (v > vc) brake = Math.max(brake, (v * v - vc * vc) / (2 * Math.max(1, j * STEP - v * .2))); }
  const k = R.k[at(c.i + v * .06)], rel = wrap(c.d - W.h), aim = clamp((o.line || 0) + sgn(k) * Math.min(1.6, Math.abs(k) * 60), -2.8, 2.8);
  const A = ASSIST[assist][c.dr ? 1 : 0], own = k * v - rel * 3.2 - (c.lat - aim) * .16 * v / 14 - A * W.k * v + rel * ALIGN[assist] + Math.sign(c.lat) * Math.max(0, Math.abs(c.lat) - 2.2) * EASE[assist]; let steer = own / Math.min(c.dr ? .85 : 1.1, (c.dr ? 15 : 12) / v), slide = brake > (c.dr ? 4 : 6);
  if (dir && dist < v * .32 && c.dr !== dir) { slide = true; if (steer * dir < .5) steer = dir * .5; } else if (slide && !c.dr) steer = clamp(steer, -.18, .18);
  return { steer: clamp(steer, -1, 1), slide, nitro: o.nitro !== false && !slide && brake < 2 && (c.boost ? true : c.nitro > .4 && dist > 60), go: true };
}
return { DT, HALF, STEP, road, where, car, step, bump, drive, bank, clamp, wrap };
})();
if (typeof module !== 'undefined') module.exports = Sim;
