// Rough Cut: the rules, with no drawing or sound, so that test.js can play it.
export const GEMS_PER_SHIP = 40;
export const KINDS = {
  agate: { name: 'Blue agate', note: 'Hit a rock dead centre for double points.' },
  carnelian: { name: 'Carnelian', note: 'Watch for the magpie. She is after your gems.' },
  malachite: { name: 'Malachite', note: 'Shoot the magpie and she drops what she took.' },
  amethyst: { name: 'Amethyst', note: 'These are hollow and break in three.' },
  tourmaline: { name: 'Tourmaline', note: 'Pink inside, like a watermelon.' },
  iron: { name: 'Meteoric iron', note: 'The bigger pieces need two hits.', hits: 2 },
  opal: { name: 'Opal', note: 'Small light stones, and quick.', speed: 1.55 },
};
const ORDER = Object.keys(KINDS);
const SMALL = 2100, BIG = 4500, TAU = Math.PI * 2;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const mod = (v, m) => ((v % m) + m) % m;
export const near = (d, m) => d - m * Math.round(d / m); // shortest way round a wrapping sky

function hull(pts) {
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  const half = list => {
    const out = [];
    for (const p of list) {
      while (out.length > 1) {
        const a = out[out.length - 2], b = out[out.length - 1];
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(pts), ...half([...pts].reverse())];
}
function measure(poly) {
  let area = 0, x = 0, y = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], c = a.x * b.y - b.x * a.y;
    area += c; x += (a.x + b.x) * c; y += (a.y + b.y) * c;
  });
  return { area: area / 2, x: x / (3 * area), y: y / (3 * area) };
}
// Moves the origin to the middle of the piece. ox, oy remember where the piece sat in the whole rock.
function piece(poly, base) {
  const m = measure(poly);
  poly = poly.map(p => ({ x: p.x - m.x, y: p.y - m.y, cut: p.cut }));
  return { ...base, poly, area: m.area, r: Math.max(...poly.map(p => Math.hypot(p.x, p.y))), ox: base.ox + m.x, oy: base.oy + m.y, mx: m.x, my: m.y };
}
export function makeRock(kind, R, at) {
  const pts = [], n = 13, turn = rnd(TAU), squash = rnd(1, .82);
  for (let i = 0; i < n; i++) {
    const a = (i + rnd(.3, -.3)) / n * TAU, r = R * rnd(1.06, .86);
    const x = Math.cos(a) * r, y = Math.sin(a) * r * squash;
    pts.push({ x: x * Math.cos(turn) - y * Math.sin(turn), y: x * Math.sin(turn) + y * Math.cos(turn), cut: false });
  }
  const rock = piece(hull(pts), { kind, whole: true, ox: 0, oy: 0, a: rnd(TAU), va: rnd(.5, -.5), vx: 0, vy: 0, hits: KINDS[kind].hits || 1, ...at });
  rock.ox = rock.oy = 0;
  rock.src = { kind, seed: Math.random() * 1e9 | 0, outline: rock.poly, R: rock.r };
  return rock;
}
function side(poly, nx, ny, off, sign) {
  const out = [], s = p => (p.x * nx + p.y * ny - off) * sign;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], sa = s(a), sb = s(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, cut: sa >= 0 ? true : a.cut });
    }
  });
  return out;
}
// Cuts a rock along the path of the shot. dir is the direction of flight, px, py the hit, seen from the rock's middle.
export function cutRock(rock, dir, px, py) {
  const c = Math.cos(-rock.a), s = Math.sin(-rock.a);
  let d = dir - rock.a;
  const hx = px * c - py * s, hy = px * s + py * c;
  const span = (nx, ny) => { const v = rock.poly.map(p => p.x * nx + p.y * ny); return [Math.min(...v), Math.max(...v)]; };
  let nx = -Math.sin(d), ny = Math.cos(d), [lo, hi] = span(nx, ny), off = hx * nx + hy * ny;
  const clean = Math.abs(off) < (hi - lo) * .12;
  const [l0, l1] = span(Math.cos(d), Math.sin(d));
  if (hi - lo < (l1 - l0) * .56) { // a long splinter snaps across instead
    d += Math.PI / 2; nx = -Math.sin(d); ny = Math.cos(d); [lo, hi] = span(nx, ny); off = 0;
  }
  off = Math.max(lo * .4, Math.min(hi * .4, off));
  const ca = Math.cos(rock.a), sa = Math.sin(rock.a), wx = nx * ca - ny * sa, wy = nx * sa + ny * ca;
  const parts = [1, -1].map(sign => {
    const p = piece(side(rock.poly, nx, ny, off, sign), rock), push = rnd(46, 26) * sign;
    p.x = rock.x + p.mx * ca - p.my * sa + wx * sign * 2;
    p.y = rock.y + p.mx * sa + p.my * ca + wy * sign * 2;
    p.vx = rock.vx * 1.12 + wx * push; p.vy = rock.vy * 1.12 + wy * push;
    p.va = rock.va + rnd(1.1, -.2) * sign;
    p.whole = false;
    p.hits = p.area > SMALL ? KINDS[rock.kind].hits || 1 : 1;
    return p;
  });
  return { parts, clean };
}
// How deep a point is inside a rock: positive inside, negative outside (roughly the distance).
export function depth(rock, dx, dy) {
  const c = Math.cos(-rock.a), s = Math.sin(-rock.a), x = dx * c - dy * s, y = dx * s + dy * c;
  let best = Infinity;
  rock.poly.forEach((a, i) => {
    const b = rock.poly[(i + 1) % rock.poly.length], ex = b.x - a.x, ey = b.y - a.y;
    best = Math.min(best, (ex * (y - a.y) - ey * (x - a.x)) / Math.hypot(ex, ey));
  });
  return best;
}

export function newGame(w, h) {
  const g = { w, h, t: 0, wave: 0, score: 0, lives: 3, gemCount: 0, clean: 0, over: false, rocks: [], shots: [], gems: [], pebbles: [], bird: null, birdIn: 0, gap: .8, ev: [] };
  spawnShip(g);
  return g;
}
function spawnShip(g) {
  g.ship = { x: g.w / 2, y: g.h / 2, vx: 0, vy: 0, a: -Math.PI / 2, safe: 2.6, reload: 0, jump: 0, thrust: false };
}
export function resize(g, w, h) {
  const fx = w / g.w, fy = h / g.h;
  for (const o of [g.ship, g.bird, ...g.rocks, ...g.shots, ...g.gems, ...g.pebbles]) if (o) { o.x *= fx; o.y *= fy; }
  g.w = w; g.h = h;
}
export function kindsFor(wave) {
  if (wave <= ORDER.length) return [ORDER[wave - 1]];
  const i = wave * 3; // later waves mix three stones
  return [ORDER[i % 7], ORDER[(i + 2) % 7], ORDER[(i + 5) % 7]];
}
export function startWave(g) {
  g.wave++;
  const kinds = kindsFor(g.wave), room = Math.sqrt(g.w * g.h / 260000);
  const n = Math.min(Math.round((2 + g.wave * .8) * room), Math.round(8 * room));
  for (let i = 0; i < n; i++) {
    const kind = kinds[i % kinds.length], edge = Math.random() < g.h / (g.w + g.h);
    const dir = rnd(TAU), v = (rnd(48, 24) + Math.min(g.wave, 12) * 2.5) * (KINDS[kind].speed || 1);
    g.rocks.push(makeRock(kind, kind === 'opal' ? rnd(41, 37) : rnd(50, 43), { x: edge ? 0 : rnd(g.w), y: edge ? rnd(g.h) : 0, vx: Math.cos(dir) * v, vy: Math.sin(dir) * v }));
  }
  g.birdIn = rnd(16, 10);
  g.ev.push({ type: 'wave', wave: g.wave, kinds });
}
function award(g, n, x, y, label) { g.score += n; g.ev.push({ type: 'points', n, x, y, label }); }

export function hitRock(g, rock, shot) {
  const dx = near(shot.x - rock.x, g.w), dy = near(shot.y - rock.y, g.h), dir = Math.atan2(shot.vy, shot.vx);
  if (--rock.hits > 0) {
    rock.vx += Math.cos(dir) * 12; rock.vy += Math.sin(dir) * 12;
    rock.dent = [...(rock.dent || []), 1];
    g.ev.push({ type: 'ding', x: shot.x, y: shot.y });
    return;
  }
  g.rocks.splice(g.rocks.indexOf(rock), 1);
  const base = rock.area > BIG ? 20 : rock.area > SMALL ? 50 : 100;
  if (rock.area <= SMALL) {
    g.gems.push({ x: rock.x, y: rock.y, vx: rock.vx * .4, vy: rock.vy * .4, kind: rock.kind, life: 8, a: rnd(TAU) });
    g.ev.push({ type: 'burst', x: rock.x, y: rock.y, kind: rock.kind, r: rock.r });
    award(g, base, rock.x, rock.y);
    return;
  }
  let { parts, clean } = cutRock(rock, dir, dx, dy);
  if (rock.kind === 'amethyst' && rock.whole) {
    parts.sort((a, b) => a.area - b.area);
    const big = parts.pop();
    parts.push(...cutRock(big, dir + Math.PI / 2, 0, 0).parts);
  }
  g.rocks.push(...parts);
  g.ev.push({ type: 'cut', x: rock.x, y: rock.y, kind: rock.kind, r: rock.r, dir, clean });
  if (clean) g.clean++;
  award(g, clean ? base * 2 : base, rock.x, rock.y, clean ? 'Clean cut' : '');
}
function loseShip(g) {
  const s = g.ship;
  g.ev.push({ type: 'crash', x: s.x, y: s.y, vx: s.vx, vy: s.vy, a: s.a });
  g.ship = null; g.lives--; g.wait = 1.6;
}
function dropBird(g) {
  const b = g.bird;
  for (const kind of b.loot) g.gems.push({ x: b.x, y: b.y, vx: rnd(60, -60), vy: rnd(60, -60), kind, life: 8, a: 0 });
  g.ev.push({ type: 'birdhit', x: b.x, y: b.y });
  award(g, 250, b.x, b.y);
  g.bird = null; g.birdIn = rnd(26, 18);
}

// input: turn (-1..1), aim (angle or null), thrust, fire, jump
export function step(g, input, dt) {
  g.t += dt;
  const { w, h } = g, move = o => { o.x = mod(o.x + o.vx * dt, w); o.y = mod(o.y + o.vy * dt, h); };
  for (const r of g.rocks) { move(r); r.a += r.va * dt; }
  for (const o of [...g.shots, ...g.pebbles, ...g.gems]) { move(o); o.life -= dt; }
  for (const k of ['shots', 'pebbles', 'gems']) g[k] = g[k].filter(o => o.life > 0);

  let s = g.ship;
  if (s) {
    if (input.aim != null) {
      const d = near(input.aim - s.a, TAU);
      s.a += Math.sign(d) * Math.min(Math.abs(d), 8.5 * dt);
    } else s.a += (input.turn || 0) * 4.3 * dt;
    s.thrust = !!input.thrust;
    if (s.thrust) { s.vx += Math.cos(s.a) * 270 * dt; s.vy += Math.sin(s.a) * 270 * dt; }
    const drag = Math.exp(-.55 * dt), v = Math.hypot(s.vx, s.vy), cap = v > 290 ? 290 / v : 1;
    s.vx *= drag * cap; s.vy *= drag * cap;
    move(s);
    s.safe -= dt; s.reload -= dt; s.jump -= dt;
    if (input.fire && s.reload <= 0 && g.shots.length < 5) {
      s.reload = .17;
      const c = Math.cos(s.a), n = Math.sin(s.a);
      g.shots.push({ x: s.x + c * 15, y: s.y + n * 15, vx: c * 440 + s.vx * .4, vy: n * 440 + s.vy * .4, life: .78 });
      g.ev.push({ type: 'shot' });
    }
    if (input.jump && s.jump <= 0) {
      g.ev.push({ type: 'jump', x: s.x, y: s.y });
      s.x = rnd(w * .9, w * .1); s.y = rnd(h * .9, h * .1); s.vx = s.vy = 0; s.jump = 5; s.safe = Math.max(s.safe, .5);
      g.ev.push({ type: 'land', x: s.x, y: s.y });
    }
  } else if (!g.over && (g.wait -= dt) <= 0) {
    if (g.lives <= 0) { g.over = true; g.ev.push({ type: 'over' }); }
    else if (g.wait < -3 || !g.rocks.some(r => Math.hypot(near(r.x - w / 2, w), near(r.y - h / 2, h)) < r.r + 75)) spawnShip(g);
  }

  for (const shot of [...g.shots]) {
    const b = g.bird;
    if (b && Math.hypot(near(shot.x - b.x, w), near(shot.y - b.y, h)) < 21) { shot.life = 0; dropBird(g); continue; }
    for (const r of g.rocks) {
      const dx = near(shot.x - r.x, w), dy = near(shot.y - r.y, h);
      if (Math.hypot(dx, dy) < r.r + 3 && depth(r, dx, dy) > -3) { shot.life = 0; hitRock(g, r, shot); break; }
    }
  }
  g.shots = g.shots.filter(o => o.life > 0);

  s = g.ship;
  if (s) for (const m of [...g.gems]) {
    const dx = near(s.x - m.x, w), dy = near(s.y - m.y, h), d = Math.hypot(dx, dy);
    if (d < 64) { m.vx += dx / d * 620 * dt; m.vy += dy / d * 620 * dt; }
    if (d < 20) {
      m.life = 0; g.gemCount++; award(g, 25, m.x, m.y);
      g.ev.push({ type: 'gem', n: g.gemCount });
      if (g.gemCount % GEMS_PER_SHIP === 0) { g.lives++; g.ev.push({ type: 'extra', x: s.x, y: s.y }); }
    }
  }
  bird(g, dt);
  g.gems = g.gems.filter(o => o.life > 0);

  s = g.ship;
  if (s && s.safe <= 0) {
    const b = g.bird;
    if (g.rocks.some(r => { const dx = near(s.x - r.x, w), dy = near(s.y - r.y, h); return Math.hypot(dx, dy) < r.r + 8 && depth(r, dx, dy) > -7; })
      || g.pebbles.some(p => Math.hypot(near(s.x - p.x, w), near(s.y - p.y, h)) < 11)) loseShip(g);
    else if (b && Math.hypot(near(s.x - b.x, w), near(s.y - b.y, h)) < 23) { dropBird(g); loseShip(g); }
  }
  if (!g.rocks.length && !g.over && (g.gap -= dt) <= 0) { startWave(g); g.gap = 2; }
}
function bird(g, dt) {
  const b = g.bird, { w, h } = g;
  if (!b) {
    if (g.rocks.length && g.wave > 1 && (g.birdIn -= dt) <= 0) {
      const dir = Math.random() < .5 ? 1 : -1;
      g.bird = { x: dir > 0 ? -28 : w + 28, y: rnd(h * .8, h * .2), dir, t: 0, throwIn: 1.4, loot: [] };
      g.ev.push({ type: 'bird' });
    }
    return;
  }
  b.t += dt;
  const v = 62 + Math.min(g.wave, 14) * 4, seen = g.gems.filter(m => (m.x - b.x) * b.dir > -10).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0];
  b.x += b.dir * v * dt;
  b.y += seen ? Math.max(-v * 1.2, Math.min(v * 1.2, (seen.y - b.y) * 3)) * dt : Math.cos(b.t * 1.7) * 55 * dt;
  b.y = Math.max(24, Math.min(h - 24, b.y));
  for (const m of g.gems) if (m.life > 0 && Math.hypot(m.x - b.x, m.y - b.y) < 24) { m.life = 0; b.loot.push(m.kind); g.ev.push({ type: 'steal' }); }
  if (g.ship && (b.throwIn -= dt) <= 0) {
    b.throwIn = Math.max(1.1, 2.3 - g.wave * .1);
    const miss = Math.max(.08, .55 - g.wave * .04), a = Math.atan2(g.ship.y - b.y, g.ship.x - b.x) + rnd(miss, -miss);
    g.pebbles.push({ x: b.x, y: b.y + 8, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, life: 2.6 });
    g.ev.push({ type: 'throw' });
  }
  if (b.dir > 0 ? b.x > w + 30 : b.x < -30) { g.bird = null; g.birdIn = rnd(26, 18); }
}
