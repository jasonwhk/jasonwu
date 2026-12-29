// Give Peas a Chance: the rules. No drawing here, runs in node too.
// Lengths are in cells (a plate is 11 x 17), y points down the screen. Sim.step(world, {x, y}, twist, seconds).
// x and y are how far the plate is tilted, in radians: x > 0 means the right edge is down, y > 0 the bottom edge.
const Sim = (() => {
const W = 11, H = 17, R = .36, T = .3, G = 17, PODX = 1.45, PODY = .62;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// closest point on a segment; returns [distance, nx, ny]
function near(px, py, s) { const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? clamp(((px - s[0]) * dx + (py - s[1]) * dy) / l, 0, 1) : 0, x = px - s[0] - dx * t, y = py - s[1] - dy * t, d = Math.hypot(x, y); return d > 1e-6 ? [d, x / d, y / d] : [0, 1, 0]; }
// turn the drawn map into sticks, bowls and peas
function build(L) {
  const m = L.map, at = (x, y) => (m[y] || '')[x] || '#', w = { L, W, H, sticks: [], balls: [], soups: [], gaps: [], mash: [], butter: [], peas: [], pod: null, t: 0, saved: 0, lost: 0, ev: [], over: false };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y), cx = x + .5, cy = y + .5;
    if (c === '#') { const l = x && at(x - 1, y) === '#', r = x < W - 1 && at(x + 1, y) === '#', u = y && at(x, y - 1) === '#', d = y < H - 1 && at(x, y + 1) === '#';
      if (!l && r) { let e = x; while (e < W - 1 && at(e + 1, y) === '#') e++; w.sticks.push([x ? cx : 0, cy, e < W - 1 ? e + .5 : W, cy]); }
      if (!u && d) { let e = y; while (e < H - 1 && at(x, e + 1) === '#') e++; w.sticks.push([cx, y ? cy : 0, cx, e < H - 1 ? e + .5 : H]); }
      if (!l && !r && !u && !d) w.sticks.push([cx, cy, cx, cy]); }
    else if (c === '*') w.balls.push([cx, cy, .5]); else if (c === 'o') w.soups.push([cx, cy, .56]); else if (c === 'O') w.soups.push([cx, cy, 1.15]);
    else if (c === '_') w.gaps.push([x, y]); else if (c === '~') w.mash.push([x, y]); else if (c === ':') w.butter.push([x, y]); else if (c === 'P') w.pod = [cx, cy];
    else if (c === 'p' || c === 'z' || c === 'Z') { if (c === 'Z') w.mash.push([x, y]); w.peas.push({ x: cx, y: cy, vx: 0, vy: 0, st: c === 'p' ? 'on' : 'zz', n: [0, .12, 1], r: [1, 0, 0], k: 0, id: w.peas.length }); } }
  const key = a => new Set(a.map(([x, y]) => x + y * W)); w.isGap = key(w.gaps); w.isMash = key(w.mash); w.isButter = key(w.butter);
  w.doors = (L.doors || []).map(([x, y, ax, len, lo, hi]) => ({ x, y, ax, len, lo, hi, p: ax === 'x' ? x : y, v: 0 }));
  w.discs = (L.discs || []).map(([x, y, r, bars, a = 0]) => ({ x, y, r, bars, a }));
  w.forks = (L.forks || []).map(([x, y, per, ph = 0]) => ({ x, y, per, t: ph * per, h: 1 }));
  w.need = L.need || Math.ceil(w.peas.length * .6); return w; }
const doorSeg = d => d.ax === 'x' ? [d.p - d.len / 2, d.y, d.p + d.len / 2, d.y] : [d.x, d.p - d.len / 2, d.x, d.p + d.len / 2];
const barSegs = d => { const c = Math.cos(d.a), s = Math.sin(d.a); return d.bars.map(b => [d.x + b[0] * c - b[1] * s, d.y + b[0] * s + b[1] * c, d.x + b[2] * c - b[3] * s, d.y + b[2] * s + b[3] * c]); };
const cell = p => Math.floor(p.x) + Math.floor(p.y) * W;
function hit(w, p, nx, ny, pen, e, kind) { p.x += nx * pen; p.y += ny * pen; const v = p.vx * nx + p.vy * ny; if (v < 0) { p.vx -= (1 + e) * v * nx; p.vy -= (1 + e) * v * ny; if (v < -1.1) w.ev.push([kind, -v, p.x, p.y]); } if (p.st === 'zz' && v < -.6) wake(w, p); }
function wake(w, p) { if (p.st === 'zz') { p.st = 'on'; w.ev.push(['wake', 1, p.x, p.y]); } }
function lose(w, p, how) { p.st = how; p.k = 0; w.lost++; w.ev.push([how, 1, p.x, p.y]); }
function step(w, tilt, twist, dt) { const n = Math.max(1, Math.ceil(dt / .0085)); for (let i = 0; i < n; i++) sub(w, tilt, twist / n, dt / n); }
function sub(w, tilt, twist, dt) {
  const ax = G * Math.sin(clamp(tilt.x, -.6, .6)), ay = G * Math.sin(clamp(tilt.y, -.6, .6)); if (!w.over) w.t += dt;
  for (const d of w.discs) d.a += clamp(twist, -.03, .03);
  for (const d of w.doors) { const g = d.ax === 'x' ? ax : ay; d.v = (d.v + (Math.abs(g) > .55 ? g * .9 : 0) * dt) * Math.exp(-2.4 * dt); d.was = d.p; d.p += d.v * dt; if (d.p < d.lo || d.p > d.hi) { if (Math.abs(d.v) > .9) w.ev.push(['door', Math.abs(d.v), d.x, d.y]); d.p = clamp(d.p, d.lo, d.hi); d.v *= -.15; } }
  for (const f of w.forks) { f.t += dt; const q = f.t % f.per / f.per, was = f.h; f.h = q < .55 ? 1 : q < .74 ? 1.12 : q < .77 ? 1.12 - (q - .74) / .03 * 1.12 : q < .88 ? 0 : (q - .88) / .12; if (was > 0 && f.h <= 0) { w.ev.push(['stab', 1, f.x, f.y]); f.live = .1; } else if (f.live > 0) f.live -= dt; }
  const bars = w.discs.flatMap(barSegs), slabs = w.doors.map(doorSeg);
  for (const p of w.peas) { if (p.st !== 'on' && p.st !== 'zz') { p.k += dt; continue; }
    const c = cell(p), mash = w.isMash.has(c), slick = w.isButter.has(c);
    if (p.st === 'on') { const f = mash ? 5.5 : slick ? .05 : .55, g = slick ? 1.35 : 1; p.vx += ax * g * dt; p.vy += ay * g * dt; const s = Math.hypot(p.vx, p.vy), drag = mash ? 1.3 : slick ? 0 : .28; if (s > 0) { const k = Math.max(0, 1 - drag * dt / s) * Math.exp(-f * dt); p.vx *= k; p.vy *= k; } if (s > 11) { p.vx *= 11 / s; p.vy *= 11 / s; }
      const dx = p.vx * dt, dy = p.vy * dt, l = Math.hypot(dx, dy); p.x += dx; p.y += dy; if (l > 1e-6) roll(p, dx / l, dy / l, l / R); if (Math.hypot(p.vx, p.vy) < .35) settle(p, dt); }
    if (p.x < R) hit(w, p, 1, 0, R - p.x, .3, 'rim'); if (p.x > W - R) hit(w, p, -1, 0, p.x - W + R, .3, 'rim'); if (p.y < R) hit(w, p, 0, 1, R - p.y, .3, 'rim'); if (p.y > H - R) hit(w, p, 0, -1, p.y - H + R, .3, 'rim');
    for (const s of w.sticks) { const [d, nx, ny] = near(p.x, p.y, s); if (d < R + T) hit(w, p, nx, ny, R + T - d, .3, 'stick'); }
    for (const b of w.balls) { const x = p.x - b[0], y = p.y - b[1], d = Math.hypot(x, y) || 1e-6; if (d < R + b[2]) { hit(w, p, x / d, y / d, R + b[2] - d, .95, 'bump'); } }
    for (const s of bars) { const [d, nx, ny] = near(p.x, p.y, s); if (d < R + .22) hit(w, p, nx, ny, R + .22 - d, .2, 'stick'); }
    slabs.forEach((s, i) => { const [d, nx, ny] = near(p.x, p.y, s); if (d < R + T) { const o = w.doors[i], along = o.ax === 'x' ? nx : ny; if (along * o.v > 0) { o.v *= .98; } hit(w, p, nx, ny, R + T - d, .2, 'stick'); } });
    if (p.st !== 'on') continue;
    for (const f of w.forks) if (f.live > 0 && Math.hypot(p.x - f.x, p.y - f.y) < .95) { lose(w, p, 'forked'); p.f = f; break; } if (p.st !== 'on') continue;
    for (const s of w.soups) { const x = s[0] - p.x, y = s[1] - p.y, d = Math.hypot(x, y); if (d < s[2] - .16) { lose(w, p, 'soup'); p.at = s; break; } if (d < s[2] + .12) { p.vx += x / d * 5 * dt; p.vy += y / d * 5 * dt; } } if (p.st !== 'on') continue;
    if (w.isGap.has(cell(p))) { const fx = p.x % 1, fy = p.y % 1, X = Math.floor(p.x), Y = Math.floor(p.y), open = (a, b) => w.isGap.has(a + b * W); if ((fx > .14 || open(X - 1, Y)) && (fx < .86 || open(X + 1, Y)) && (fy > .14 || open(X, Y - 1)) && (fy < .86 || open(X, Y + 1))) { lose(w, p, 'fell'); continue; } }
    if (((p.x - w.pod[0]) / PODX) ** 2 + ((p.y - w.pod[1]) / PODY) ** 2 < 1) { p.st = 'home'; p.k = 0; p.slot = w.saved++; p.fx = p.x; p.fy = p.y; w.ev.push(['home', w.saved, p.x, p.y]); } }
  const P = w.peas; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], la = a.st === 'on', lb = b.st === 'on', za = a.st === 'zz', zb = b.st === 'zz'; if (!(la || za) || !(lb || zb) || za && zb) continue; const x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || 1e-6; if (d >= 2 * R) continue; const nx = x / d, ny = y / d, pen = (2 * R - d) / 2; a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const q = v * .75; a.vx += q * nx; a.vy += q * ny; b.vx -= q * nx; b.vy -= q * ny; if (v < -1) w.ev.push(['peas', -v, a.x, a.y]); } wake(w, a); wake(w, b); }
  if (!w.over && w.saved + w.lost === P.length) finish(w); else if (!w.over && P.length - w.lost < w.need) finish(w); }
function finish(w) { w.over = true; w.won = w.saved >= w.need; w.stars = !w.won ? 0 : w.saved < w.peas.length ? 1 : w.t <= w.L.gold ? 3 : 2; w.ev.push([w.won ? 'won' : 'lost', w.stars, 0, 0]); }
// a rolling pea carries its face round with it; a resting one looks up again
function roll(p, dx, dy, a) { const c = Math.cos(a), s = Math.sin(a); for (const v of [p.n, p.r]) { const k = v[0] * dx + v[1] * dy, q = k * c + v[2] * s - k; v[2] = v[2] * c - k * s; v[0] += q * dx; v[1] += q * dy; } }
function settle(p, dt) { const k = Math.min(1, dt * 5), n = p.n, r = p.r; n[0] -= n[0] * k; n[1] += (.12 - n[1]) * k; n[2] += (1 - n[2]) * k + (n[2] < -.9 ? .05 : 0); r[0] += (1 - r[0]) * k; r[1] -= r[1] * k; r[2] -= r[2] * k; let l = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) n[i] /= l; l = r[0] * n[0] + r[1] * n[1] + r[2] * n[2]; for (let i = 0; i < 3; i++) r[i] -= l * n[i]; l = Math.hypot(...r) || 1; for (let i = 0; i < 3; i++) r[i] /= l; }
return { W, H, R, T, PODX, PODY, build, step, near, doorSeg, barSegs, finish };
})();
if (typeof module !== 'undefined') module.exports = Sim;
