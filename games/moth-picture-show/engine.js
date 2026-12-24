/* The light: no drawing, no page. World units, y points down, angles in degrees.
   Glass blocks and water follow Snell's law exactly, with total reflection. Lenses use the
   ideal lens rule, with a focal length worked out from their real shape, glass and surroundings. */
export const W = 180, H = 90;
const RAD = Math.PI / 180, EPS = 1e-4;
export const dir = a => [Math.cos(a * RAD), Math.sin(a * RAD)];
export const up = a => { const [x, y] = dir(a); return [y, -x]; };
/* Glass: index for middle light, and how much more the blue end bends than the red end. */
export const GLASS = { crown: [1.5, 0], heavy: [1.7, 0], crownC: [1.5, .06], flintC: [1.6, .2] };
export const WATER = 1.33;
const index = (g, col) => { const [n, d] = GLASS[g || 'crown']; return n + d * (col - 1) / 2; };

/* A level plus the player's knob values gives one concrete scene. */
export function build(L, v) {
  const S = { lamp: { flip: 0, ...L.lamp }, screen: { ...L.screen }, water: L.water && { ...L.water }, glass: L.glass.map(g => ({ a: 0, ...g })), walls: L.walls || [], colours: L.colours };
  L.knobs.forEach((k, i) => { (k.of === 'lamp' ? S.lamp : k.of === 'water' ? S.water : S.glass[k.of])[k.key] = v[i]; });
  for (const g of S.glass) if (g.pts) {
    const [c, s] = dir(g.a);
    g.world = g.pts.map(([x, y]) => [g.x + x * c - y * s, g.y + x * s + y * c]);
  }
  return S;
}
const inside = (P, x, y) => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
};
export const pool = w => [[w.x0, w.y], [w.x1, w.y], [w.x1, w.y1], [w.x0, w.y1]];
function nAt(S, x, y, col) {
  for (const g of S.glass) if (g.world && inside(g.world, x, y)) return index(g.n, col);
  return S.water && inside(pool(S.water), x, y) ? WATER : 1;
}
/* 1 / focal length. g.p is the power in air in thousandths, so p = 25 means f = 40. */
export function power(S, g, col = 1) {
  const n0 = GLASS[g.n || 'crown'][0], shape = g.p / 1000 / (n0 - 1);
  return (index(g.n, col) / nAt(S, g.x, g.y, col) - 1) * shape;
}
/* Half the thickness of a lens at height h above its middle. */
export function half(g, h) {
  const c = g.p / 1000 / (GLASS[g.n || 'crown'][0] - 1) / 2;
  return c > 0 ? .7 + c * (g.h * g.h - h * h) / 2 : 1 - c * h * h / 2;
}
function cross(x, y, dx, dy, a, b) {
  const ex = b[0] - a[0], ey = b[1] - a[1], det = dx * ey - dy * ex;
  if (Math.abs(det) < 1e-12) return null;
  const t = ((a[0] - x) * ey - (a[1] - y) * ex) / det, u = ((a[0] - x) * dy - (a[1] - y) * dx) / det;
  return t > EPS && u >= 0 && u <= 1 ? t : null;
}
export const PLATE = 9;

export function ray(S, x, y, dx, dy, col = 1) {
  const pts = [[x, y]], sc = S.screen, sn = dir(sc.a), su = up(sc.a);
  let bounces = 0, skip = null;
  const end = (hit, v) => ({ pts, hit, v, bounces });
  for (let n = 0; n < 60; n++) {
    let best = 1e9, what = null;
    const see = (a, b, w) => { const t = cross(x, y, dx, dy, a, b); if (t !== null && t < best) { best = t; what = w; } };
    see([sc.x - su[0] * sc.S, sc.y - su[1] * sc.S], [sc.x + su[0] * sc.S, sc.y + su[1] * sc.S], { screen: 1 });
    for (const w of S.walls) see([w[0], w[1]], [w[2], w[3]], { wall: 1 });
    for (const g of S.glass) {
      if (g.world) g.world.forEach((p, i) => { const q = g.world[(i + 1) % g.world.length]; see(p, q, { edge: [q[1] - p[1], p[0] - q[0]] }); });
      else if (g !== skip) { const u = up(g.a), r = g.h + PLATE; see([g.x - u[0] * r, g.y - u[1] * r], [g.x + u[0] * r, g.y + u[1] * r], { lens: g }); }
    }
    if (S.water) see([S.water.x0, S.water.y], [S.water.x1, S.water.y], { edge: [0, -1] });
    // the edge of the bench
    const out = Math.min(dx > 0 ? (W - x) / dx : dx < 0 ? -x / dx : 1e9, dy > 0 ? (H - y) / dy : dy < 0 ? -y / dy : 1e9);
    if (out <= best) { pts.push([x + dx * out, y + dy * out]); return end('out'); }
    x += dx * best; y += dy * best; skip = null;
    if (what.screen) { pts.push([x, y]); return end('screen', ((x - sc.x) * su[0] + (y - sc.y) * su[1])); }
    if (what.wall) { pts.push([x, y]); return end('wall'); }
    if (what.lens) {
      const g = what.lens, [ax, ay] = dir(g.a), [ux, uy] = up(g.a), h = (x - g.x) * ux + (y - g.y) * uy;
      const along = dx * ax + dy * ay;
      if (Math.abs(h) > g.h || Math.abs(along) < .05) { pts.push([x, y]); return end('wall'); }
      const w = half(g, h), sg = Math.sign(along), slope = (dx * ux + dy * uy) / Math.abs(along) - h * power(S, g, col), l = Math.hypot(1, slope);
      pts.push([x - dx * w / Math.abs(along), y - dy * w / Math.abs(along)]);
      dx = (sg * ax + slope * ux) / l; dy = (sg * ay + slope * uy) / l;
      pts.push([x + dx * w * l, y + dy * w * l]);
      skip = g; continue;
    }
    pts.push([x, y]);
    let [nx, ny] = what.edge; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
    let c = dx * nx + dy * ny; if (c > 0) { nx = -nx; ny = -ny; } else c = -c;
    const q = nAt(S, x - dx * .002, y - dy * .002, col) / nAt(S, x + dx * .002, y + dy * .002, col), k = 1 - q * q * (1 - c * c);
    if (k < 0) { dx += 2 * c * nx; dy += 2 * c * ny; bounces++; }
    else if (q !== 1) { const f = q * c - Math.sqrt(k); dx = q * dx + f * nx; dy = q * dy + f * ny; }
  }
  return end('lost');
}

/* One ray leaving the slide. s is the height on the slide, u the place in the fan, both -1 to 1. */
export function leave(S, s, u, col) {
  const l = S.lamp, o = up(l.a), a = l.fan ? l.a + Math.atan2(s * l.r, l.aim) / RAD + u * l.fan : l.a, [dx, dy] = dir(a);
  return ray(S, l.x + o[0] * s * l.r, l.y + o[1] * s * l.r, dx, dy, col);
}

/* What arrives on the screen, for one colour. Heights are along the screen, up is positive. */
function look(S, col) {
  const fan = !!S.lamp.fan, J = fan ? 9 : 41, K = fan ? 9 : 1, rows = [];
  let bounces = 0;
  for (let j = 0; j < J; j++) {
    const s = -1 + 2 * j / (J - 1), ys = [];
    for (let k = 0; k < K; k++) { const r = leave(S, s, K > 1 ? -1 + 2 * k / (K - 1) : 0, col); if (r.hit === 'screen') { ys.push(r.v); bounces = r.bounces; } }
    const mean = ys.length ? ys.reduce((a, b) => a + b) / ys.length : null;
    rows.push({ s: S.lamp.flip ? -s : s, y: mean, part: ys.length / K, v: ys.reduce((a, b) => a + (b - mean) ** 2, 0) / (ys.length || 1) });
  }
  const got = rows.filter(r => r.part > 0), n = got.length, cov = rows.reduce((a, r) => a + r.part, 0) / J;
  if (n < 2) return { rows, cov: 0, m: 0, c: 0, spread: 0, bent: 0, bounces, whole: false };
  const ms = got.reduce((a, r) => a + r.s, 0) / n, my = got.reduce((a, r) => a + r.y, 0) / n;
  const m = got.reduce((a, r) => a + (r.s - ms) * (r.y - my), 0) / got.reduce((a, r) => a + (r.s - ms) ** 2, 0), c = my - m * ms;
  return { rows, cov, m, c, bounces, spread: Math.sqrt(3 * got.reduce((a, r) => a + r.v, 0) / n), bent: Math.sqrt(got.reduce((a, r) => a + (r.y - c - m * r.s) ** 2, 0) / n), whole: rows.every(r => r.part >= (fan ? .3 : 1)) };
}

/* Judge the picture. m is its radius on the screen (negative: upside down). */
export function judge(L, S) {
  const looks = (S.colours ? [0, 1, 2] : [1]).map(c => look(S, c)), mid = looks[S.colours ? 1 : 0], sign = L.eye ? -1 : 1;
  const size = Math.abs(mid.m) || 1e-6;
  let blur = 0;
  for (const k of looks) blur = Math.max(blur, Math.hypot(k.spread, 2 * k.bent) / size, (Math.abs(k.m - mid.m) + Math.abs(k.c - mid.c)) / size);
  if (!mid.cov) blur = 9;
  const right = mid.m * sign > 0, want = L.screen.want;
  const fits = !L.sized || Math.abs(size / want - 1) < .13, centred = Math.abs(mid.c) < .3 * want;
  const seen = looks.every(k => k.whole);
  return { looks, m: mid.m * sign, c: mid.c * sign, sign, blur, size, right, fits, centred, seen, cov: mid.cov, sharp: blur < .1, ok: seen && right && fits && centred && blur < .1 };
}

/* Where a knob rests: turning prisms click into place near every notch. */
export const rest = (k, v) => { v = Math.min(k.max, Math.max(k.min, v)); const n = k.notch && Math.round(v / k.notch) * k.notch; return k.notch && Math.abs(v - n) < 7 ? n : v; };
/* A nearly right picture glides into its best spot. Returns the knob values, or null if nothing close by wins. */
export function settle(L, v) {
  const live = L.knobs.map((k, i) => i).filter(i => L.knobs[i].key !== 'flip'), at = w => judge(L, build(L, w));
  const cost = q => (q.seen ? 0 : 2 - q.cov) + (q.right ? 0 : 5) + Math.min(q.blur, 9) * 2 + Math.abs(q.c) / L.screen.want + (L.sized ? Math.abs(q.size / L.screen.want - 1) * 2 : 0);
  let best = [...v], q = at(best), c = cost(q);
  const far = L.knobs.map(k => k.key === 'a' ? 4 : (k.max - k.min) * .025);
  for (let step = 1; step > .02; step *= .55) for (let round = 0; round < 2; round++) for (const i of live) for (const s of [-1, 1]) {
    const w = [...best]; w[i] = Math.min(L.knobs[i].max, Math.max(L.knobs[i].min, w[i] + s * step * far[i] * .6));
    if (Math.abs(w[i] - v[i]) > far[i]) continue;
    const p = at(w), d = cost(p); if (d < c - 1e-4) { best = w; q = p; c = d; }
  }
  return q.ok ? best : null;
}
