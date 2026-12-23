/* The water, the rock and the submarine. Metres, tonnes, seconds. y is the depth below the sea. */
export const G = 9.81, HALF = 1.3, SALT = 1.025, CELL = .5, BAG = 5.5;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), near = (a, b, d) => a + clamp(b - a, -d, d);

/* ---------- Caves: tunnels and rooms cut out of rock, stored as a grid of distances to the wall ---------- */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
function toLine(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t]; }
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };

export function carve(level) {
  const { w, y0, y1 } = level, nx = Math.round(w / CELL) + 1, ny = Math.round((y1 - y0) / CELL) + 1, d = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * CELL, y = y0 + j * CELL; let open = -30;
    for (const [r, ...p] of level.tunnels || []) for (let n = 1; n < p.length; n++) open = join(open, r - toLine(x, y, p[n - 1], p[n])[0], 2.5);
    for (const [cx, cy, rx, ry] of level.rooms || []) open = join(open, (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry), 2.5);
    open += (noise(x * .22 + 9, y * .22) - .5) * 1.1 + (noise(x * .8, y * .8 + 5) - .5) * .35;
    for (const [cx, a, b, r] of level.spikes || []) { const [q, t] = toLine(x, y, [cx, a], [cx + (noise(cx, 1) - .5) * 2, b]); open = Math.min(open, q - (r * (1 - t) + .35 * t)); }
    d[j * nx + i] = level.sea && y < -2.5 ? 8 : clamp(open, -9, 9);
  }
  const at = (x, y) => {
    const u = clamp(x / CELL, 0, nx - 1.001), v = clamp((y - y0) / CELL, 0, ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i;
    return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + nx] * (1 - a) + d[k + nx + 1] * a) * b;
  };
  return { nx, ny, d, at };
}

/* ---------- Water ---------- */
export const airAt = (level, x) => { let y = level.sea ? 0 : -99; for (const p of level.pockets || []) if (x > p[0] && x < p[1]) y = p[2]; return y; };
export const pressure = y => 1 + Math.max(0, y) / 10; // bar: one for the air above, one more for every 10 m
function density(level, x, a, b) { // mean density between two depths: air, then one or more kinds of water
  const lay = [[-99, 0], [airAt(level, x), level.layers?.[0][1] ?? SALT], ...(level.layers || []).slice(1)]; let sum = 0;
  for (let i = 0; i < lay.length; i++) { const lo = Math.max(a, lay[i][0]), hi = Math.min(b, lay[i + 1]?.[0] ?? 999); if (hi > lo) sum += (hi - lo) * lay[i][1]; }
  return sum / (b - a);
}
export const bagVolume = (s, y = s.y) => Math.min(BAG, s.bag / pressure(y));
export const weight = s => s.level.sub.dry + s.tank + s.held.reduce((n, c) => n + c.m, 0);
export const volume = (s, y = s.y) => s.level.sub.hull + s.tower + bagVolume(s, y) + s.held.reduce((n, c) => n + c.v, 0);
export const rho = (s, y = s.y) => density(s.level, s.x, y - HALF, y + HALF);
export const buoyancy = (s, y = s.y) => rho(s, y) * volume(s, y);

/* ---------- Things to carry ---------- */
export const KINDS = { iron: { m: 2.6, v: .33, r: .75, ox: 0, oy: HALF + .7 }, anchor: { m: 4.7, v: .6, r: .95, ox: 0, oy: HALF + .9 }, barrel: { m: .4, v: 2.2, r: .85, ox: -1.7, oy: -HALF - .75 } };

export function start(level, field) {
  const [x, y] = level.start, sub = level.sub;
  const s = { level, field, x, y, vx: 0, vy: 0, dir: 1, tank: sub.tank?.[1] ?? 0, tower: sub.tower?.[1] ?? 0, bag: sub.bag?.[1] ?? 0, air: sub.air?.[1] ?? Infinity, held: [], bumps: 0, squeeze: 0, dock: 0, t: 0, over: null, events: [] };
  s.want = { tank: s.tank, tower: s.tower, bag: s.bag };
  s.pearls = (level.pearls || []).map(([x, y]) => ({ x, y, got: false }));
  s.photos = (level.photos || []).map(([x, y, who, secs = 3]) => ({ x, y, who, secs, t: 0, got: false }));
  s.cargo = (level.cargo || []).map(([kind, x, y]) => { const c = { kind, x, y, ...KINDS[kind], got: false }, step = kind === 'barrel' ? -.1 : .1; for (let n = 0; n < 200 && field.at(c.x, c.y) > c.r * .8; n++) c.y += step; return c; });
  return s;
}
const body = s => [[-1.9, 0, 1.15], [0, 0, HALF], [1.9, 0, 1.15], [.3 * s.dir, -1.25 - s.tower * .4, .55], ...s.held.map(c => [c.ox * s.dir, c.oy, c.r * .85]), ...(s.bag > .05 ? [[.3 * s.dir, -3.2, .7]] : [])];

export function step(s, dt, engine) {
  if (s.over) return;
  const { level, field, want } = s, sub = level.sub, p = pressure(s.y), had = s.tank; s.t += dt; s.pumping = 0;
  /* Pumps and valves. Pushing water out, or air into the balloon, takes air from the bottle: more at high pressure. */
  if (sub.tank) { let n = near(s.tank, want.tank, 1.9 * dt); if (n < had) { const cost = (had - n) * p; if (cost > s.air) n = had - s.air / p; s.air = Math.max(0, s.air - cost); } s.pumping = Math.abs(n - had) / dt; s.tank = n; }
  if (sub.tower) { const n = near(s.tower, want.tower, 1.7 * dt); s.pumping = Math.abs(n - s.tower) / dt; s.tower = n; }
  if (sub.bag) {
    let n = near(s.bag, want.bag, 1.6 * p * dt); const old = s.bag; if (n > old) { n = Math.min(n, old + s.air); s.air -= n - old; }
    if (n / p > BAG) { n = BAG * p; want.bag = Math.min(want.bag, n); s.spill = .3; } s.spill = Math.max(0, (s.spill || 0) - dt); s.pumping = Math.max(s.pumping, Math.abs(n - old) / dt / p); s.bag = n;
  }
  /* Forces, in kilonewtons. The sub has to push some water out of the way too, so it is slower to start and stop. */
  const W = weight(s), r = rho(s), B = r * volume(s), wet = clamp(r / SALT, 0, 1), m = W * 1.6, load = 1 + s.held.length * .12;
  const fy = (W - B) * G - (6 * Math.abs(s.vy) + 1.2 + (wet < .98 ? 9 : 0)) * load * s.vy, fx = engine * 42 * wet - (2.3 * Math.abs(s.vx) + 2) * load * s.vx;
  s.vy += fy / m * dt; s.vx += fx / m * dt; if (engine * s.vx > .2) s.dir = engine; s.x += s.vx * dt; s.y += s.vy * dt;
  /* Walls */
  s.touch = false;
  for (const [ox, oy, rad] of body(s)) {
    const x = s.x + ox, y = s.y + oy, d = field.at(x, y); if (d >= rad) continue;
    let gx = field.at(x + .4, y) - field.at(x - .4, y), gy = field.at(x, y + .4) - field.at(x, y - .4); const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l;
    s.x += gx * (rad - d) * .5; s.y += gy * (rad - d) * .5; const hit = -(s.vx * gx + s.vy * gy); s.touch = true;
    if (hit > 0) { s.vx += gx * hit * 1.25; s.vy += gy * hit * 1.25; if (hit > 1.2 && s.t - (s.lastBump ?? -9) > .6) { s.bumps++; s.lastBump = s.t; s.events.push(['bump', x - gx * rad, y - gy * rad]); } }
  }
  /* Things to find */
  const reach = (o, d) => Math.hypot(Math.max(0, Math.abs(o.x - s.x) - 1.9), o.y - s.y) < d, speed = Math.hypot(s.vx, s.vy);
  for (const o of s.pearls) if (!o.got && reach(o, 2)) { o.got = true; s.events.push(['pearl', o.x, o.y]); }
  for (const o of s.photos) if (!o.got) { const inside = Math.hypot(o.x - s.x, o.y - s.y) < 2.4; o.t = inside ? o.t + dt : Math.max(0, o.t - dt * 2); if (o.t >= o.secs) { o.got = true; s.events.push(['photo', o.x, o.y]); } }
  for (const c of s.cargo) if (!c.got && speed < 1.6 && Math.abs(s.x + c.ox * s.dir - c.x) < 1.7 && Math.abs(s.y + c.oy - c.y) < 1.2) { c.got = true; s.held.push(c); s.events.push(['grab', c.x, c.y]); }
  /* Pressure */
  if (level.limit) { s.squeeze = p > level.limit ? s.squeeze + dt : Math.max(0, s.squeeze - dt); if (s.squeeze > 3) { s.over = 'crushed'; s.events.push(['crushed']); return; } }
  if (sub.air) { const a = airAt(level, s.x); if (a > 0 && s.y - HALF - .5 < a && s.air < sub.air[0]) { s.air = Math.min(sub.air[0], s.air + dt * 5); s.filling = true; } else s.filling = false; }
  s.ready = [...s.pearls, ...s.photos, ...s.cargo].every(o => o.got);
  s.dock = s.ready && Math.hypot(level.dock[0] - s.x, level.dock[1] - s.y) < 2.6 && speed < 1.3 ? s.dock + dt : 0;
  if (s.dock > .8) { s.over = 'won'; s.events.push(['won']); }
}

/* The setting that would make weight and buoyancy equal right here. */
export function balance(s, which, extra = 0) { // extra: tonnes to be heavier than that
  const r = Math.max(.2, rho(s)), W = weight(s), B = buoyancy(s);
  if (which === 'tank') return s.tank + B - W + extra;
  if (which === 'tower') return s.tower - (B - W + extra) / r;
  return (bagVolume(s) - (B - W + extra) / r) * pressure(s.y);
}

/* ---------- Autopilot: follows level.way. Used for "Show me" and by test.js ---------- */
export function pilot(s) {
  const way = s.level.way, i = s.leg ?? 0, p = way[Math.min(i, way.length - 1)], sub = s.level.sub; let [x, y] = p;
  if (p[2] === 'grab') { const c = s.cargo.find(c => !c.got && Math.abs(c.x - x) < 5); if (c) { x = c.x - c.ox * s.dir; y = c.y - c.oy; } }
  const dx = x - s.x, dy = y - s.y, busy = s.photos.some(o => !o.got && Math.hypot(o.x - x, o.y - y) < 1) || (p[2] === 'grab' && s.cargo.some(c => !c.got && Math.abs(c.x - p[0]) < 5)) || (p[2] === 'fill' && s.air < sub.air[0] - .3);
  if (!busy && Math.abs(dx) < 1.3 && Math.abs(dy) < .9 && i < way.length - 1) s.leg = i + 1;
  const calm = sub.air ? .8 : 1.1, vy = clamp(dy * .45, -calm, calm), thrift = sub.air ? .4 : 1, net = clamp((vy - s.vy) * 2.2 * thrift + vy * Math.abs(vy) * .6, -2.4 * thrift, 2.4 * thrift), steps = { tank: .02, tower: .02, bag: .05 };
  const main = sub.bag && !(sub.tank && sub.bagFixed) ? 'bag' : sub.tower ? 'tower' : 'tank';
  const set = k => { const v = balance(s, k, net), max = sub[k][0]; if (!(k === 'tank' && sub.air && Math.abs(v - s.want[k]) < .12)) s.want[k] = clamp(Math.round(v / steps[k]) * steps[k], 0, max); return v - s.want[k]; };
  const left = set(main); if (sub.tank && main !== 'tank') { if (Math.abs(left) > .1) set('tank'); }
  const top = Math.min(3.2, Math.abs(dy) > .8 ? Math.abs(dx / dy) * 1.15 : 9), vx = clamp(dx * .55, -top, top), e = vx - s.vx;
  return Math.abs(e) < .25 ? 0 : Math.sign(e);
}
