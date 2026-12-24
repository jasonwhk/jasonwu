// Rain Check: the rules, without any drawing. Lengths are pixels of the canvas, times are seconds.
export const CRABS = [.065, .5, .935], CASTLES = [.185, .285, .385, .615, .715, .815];
export const STOCK = 10, SPARE = 8000, OPEN = .28, HOLD = .6, FOLD = .32;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hypot = Math.hypot;

export function layout(W, H) {
  const u = Math.min(W / 360, H / 430);
  return { W, H, u, ground: H - 66 * u, R: .073 * Math.sqrt(W * H), low: H - 125 * u };
}

export const multiplier = n => Math.min(6, Math.ceil(n / 2));

export function plan(n) {
  return {
    drops: Math.min(9 + n * 2, 48),
    fall: Math.max(2.3, 10.5 * .885 ** (n - 1)),
    burst: Math.min(2 + Math.floor(n / 2.5), 8),
    gap: Math.max(1, 3 * .91 ** (n - 1)),
    split: n < 2 ? 0 : Math.min(.08 + n * .03, .34),
    gulls: n < 3 ? 0 : Math.min(1 + Math.floor((n - 3) / 3), 3),
    clouds: n < 5 ? 0 : Math.min(1 + Math.floor((n - 5) / 2), 6),
  };
}

export class Game {
  constructor(W, H, rand = Math.random) {
    this.rand = rand; this.L = layout(W, H); this.events = [];
    this.crabs = CRABS.map((f, i) => ({ i, f, stock: STOCK, wet: false, aim: 0, kick: 0 }));
    this.castles = CASTLES.map((f, i) => ({ i, f, up: true, age: 9 }));
    this.score = 0; this.wave = 0; this.spare = 0; this.nextSpare = this.spareGap = SPARE; this.phase = 'idle'; this.t = 0; this.stopped = 0; this.bestChain = 0;
    this.clear();
  }
  clear() { this.drops = []; this.shots = []; this.tops = []; this.gulls = []; this.queue = []; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  x(f) { return f * this.L.W; }
  get standing() { return this.castles.filter(c => c.up).length; }
  get stock() { return this.crabs.reduce((s, c) => s + c.stock, 0); }

  resize(W, H) {
    const a = this.L, b = this.L = layout(W, H), sx = W / a.W, sy = b.ground / a.ground, move = o => {
      for (const k of ['x', 'x0', 'tx']) if (k in o) o[k] *= sx;
      for (const k of ['y', 'y0', 'ty', 'splitAt']) if (k in o) o[k] *= sy;
      if ('vx' in o) o.vx *= sx; if ('vy' in o) o.vy *= sy; if ('r' in o) o.r *= b.R / a.R;
    };
    [this.drops, this.shots, this.tops, this.gulls].forEach(l => l.forEach(move));
  }

  start() { this.startWave(1); }
  startWave(n) {
    this.clear(); this.wave = n; this.phase = 'play'; this.t = 0;
    for (const c of this.crabs) { c.stock = STOCK; c.wet = false; }
    const p = this.plan = plan(n), R = this.rand;
    // As in the old arcades, one wave goes for three castles at most.
    const up = this.castles.filter(c => c.up).map(c => c.f).sort(() => R() - .5).slice(0, 3);
    this.goals = [...up, ...up, ...CRABS];
    let t = 1.5, left = p.drops, clouds = p.clouds;
    while (left > 0) {
      const k = Math.min(left, 1 + Math.floor(R() * p.burst));
      for (let i = 0; i < k; i++) this.queue.push({ t: t + R() * .8, kind: R() < p.split ? 'big' : 'drop' });
      left -= k; t += p.gap * (.6 + R() * .8) * (.5 + k / 4);
    }
    for (; clouds > 0; clouds--) this.queue.push({ t: t * (.3 + R() * .65), kind: 'cloud' });
    for (let i = 0; i < p.gulls; i++) this.queue.push({ t: 3 + (t - 3) * (i + R() * .8) / p.gulls, kind: 'gull' });
    this.queue.sort((a, b) => a.t - b.t);
    this.emit('wave', { n });
  }

  drop(x, y, kind, from) {
    const { ground, H, u } = this.L, R = this.rand, f = this.goals[Math.floor(R() * this.goals.length)];
    const tx = this.x(f), ty = ground - 14 * u, T = this.plan.fall * (kind === 'cloud' ? 1.15 : 1) * (.92 + R() * .16);
    const vy = ty / T, time = (ty - y) / vy;
    const d = { kind, x, y, x0: x, y0: y, tx, ty, f, vx: (tx - x) / time, vy, r: (kind === 'big' ? 8 : kind === 'cloud' ? 13 : 5.5) * u, t: 0 };
    if (kind === 'big') d.splitAt = H * (.2 + R() * .22);
    this.drops.push(d); if (from) this.emit(from, { x, y });
    return d;
  }
  gull() {
    const { W, H, u } = this.L, s = this.rand() < .5 ? 1 : -1;
    this.gulls.push({ x: s > 0 ? -30 * u : W + 30 * u, y: H * (.13 + this.rand() * .2), s, vx: s * (W + 60 * u) / Math.max(4.5, 8.5 - this.wave * .2), t: 0, drops: this.wave < 6 ? 1 : 2, next: .15 + this.rand() * .35, r: 15 * u, gone: 0 });
    this.emit('gull');
  }

  // Throw a parasol to (x, y). Without a crab, the one that gets there first throws.
  fire(x, y, who = null) {
    if (this.phase !== 'play') return false;
    const { W, H, u, low, ground } = this.L;
    x = clamp(x, 0, W); y = clamp(y, 8 * u, low);
    const from = c => ({ x: this.x(c.f), y: ground - 16 * u });
    const can = this.crabs.filter(c => c.stock > 0 && (who === null || c.i === who));
    if (!can.length) { this.emit('empty', { i: who }); return false; }
    const c = can.sort((a, b) => hypot(x - from(a).x, y - from(a).y) - hypot(x - from(b).x, y - from(b).y))[0], p = from(c);
    const d = Math.max(1, hypot(x - p.x, y - p.y)), v = 1.75 * Math.max(H * .95, W * .75);
    c.stock--; c.kick = 1; c.aim = Math.atan2(x - p.x, p.y - y);
    this.shots.push({ hue: this.wave * 7 + c.i + c.stock, x: p.x, y: p.y, x0: p.x, y0: p.y, tx: x, ty: y, vx: (x - p.x) / d * v, vy: (y - p.y) / d * v, t: 0, T: d / v, crab: c.i });
    this.emit('throw', { i: c.i, left: c.stock });
    return true;
  }

  radius(b) {
    const t = b.t, e = b.splash ? [.12, .3, .2] : [OPEN, HOLD, FOLD];
    if (t < e[0]) return b.R * (1 - (1 - t / e[0]) ** 3);
    if (t < e[0] + e[1]) return b.R;
    return b.R * Math.max(0, 1 - ((t - e[0] - e[1]) / e[2]) ** 2);
  }
  life(b) { return b.splash ? .62 : OPEN + HOLD + FOLD; }

  add(points, x, y, chain = 0) {
    this.score += points; if (x !== undefined) this.emit('points', { points, x, y, chain });
    while (this.score >= this.nextSpare) { this.spare++; this.spareGap += SPARE / 2; this.nextSpare += this.spareGap; this.emit('spare'); }
  }

  update(dt) {
    for (const c of this.crabs) c.kick = Math.max(0, c.kick - dt * 5);
    for (const c of this.castles) c.age += dt;
    this.t += dt;
    if (this.phase === 'tally') return this.tally(dt);
    if (this.phase === 'over') { // the last of the rain still comes down
      for (const l of [this.drops, this.gulls]) for (const o of l) { o.t += dt; o.x += o.vx * dt; o.y += (o.vy || 0) * 1.8 * dt; }
      for (const d of this.drops) if (d.y >= d.ty) this.land(d);
      this.drops = this.drops.filter(d => !d.dead); this.shots = []; this.tops = []; return;
    }
    if (this.phase !== 'play') return;
    const { W, H, u, R } = this.L;
    // Nothing left to throw: let the rest come down quickly.
    const rush = this.stock === 0 && !this.shots.length && !this.tops.length ? 2.6 : 1, q = dt * rush;
    if (rush > 1) this.t += dt * (rush - 1);
    while (this.queue.length && this.queue[0].t <= this.t) {
      const s = this.queue.shift();
      if (s.kind === 'gull') this.gull(); else this.drop(W * (.04 + this.rand() * .92), -12 * u, s.kind, s.kind === 'cloud' ? 'cloud' : '');
    }
    for (const s of this.shots) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.shots = this.shots.filter(s => {
      if (s.t < s.T) return true;
      this.tops.push({ x: s.tx, y: s.ty, t: 0, R, r: 0, hue: s.hue, chain: { n: 0 } });
      this.emit('open', { x: s.tx }); return false;
    });
    for (const b of this.tops) { b.t += dt; b.r = this.radius(b); }
    this.tops = this.tops.filter(b => b.t < this.life(b));

    for (const d of this.drops) {
      d.t += q;
      if (d.kind === 'cloud') this.steer(d, q);
      d.x += d.vx * q; d.y += d.vy * q;
      if (d.splitAt && d.y >= d.splitAt) {
        d.splitAt = 0; d.kind = 'drop'; d.r = 5.5 * u;
        for (let i = 0; i < (this.wave > 6 ? 2 : 1); i++) this.drop(d.x, d.y, 'drop');
        this.emit('split', { x: d.x, y: d.y });
      }
    }
    for (const g of this.gulls) {
      g.t += q; g.x += g.vx * q; if (g.gone) { g.gone += dt; g.y -= H * .35 * dt; continue; }
      const f = (g.s > 0 ? g.x : W - g.x) / W;
      if (g.drops && f > g.next && f < .9) { g.drops--; g.next += .3; this.drop(g.x, g.y + 14 * u, 'drop', 'spill'); }
    }
    this.gulls = this.gulls.filter(g => g.x > -40 * u && g.x < W + 40 * u && g.y > -50 * u);

    for (const b of [...this.tops]) {
      for (const d of this.drops) if (!d.dead && hypot(d.x - b.x, d.y - b.y) < b.r + d.r * (d.kind === 'cloud' ? -.1 : .45)) this.stop(d, b, d.kind === 'cloud' ? 125 : 25);
      for (const g of this.gulls) if (!g.gone && hypot(g.x - b.x, g.y - b.y) < b.r + g.r * .6) { g.gone = .001; this.stop(g, b, 100, true); this.emit('squawk', { x: g.x }); }
    }
    for (const d of this.drops) if (!d.dead && d.y >= d.ty) this.land(d);
    this.drops = this.drops.filter(d => !d.dead);

    if (!this.standing && !this.spare) { this.phase = 'over'; this.t = 0; this.emit('over'); return; }
    if (!this.queue.length && !this.drops.length && !this.shots.length && !this.tops.length && !this.gulls.some(g => g.drops && !g.gone)) this.endWave();
  }

  // Little storm clouds slip around a parasol unless it opens right on top of them.
  steer(d, dt) {
    const time = Math.max(.25, (d.ty - d.y) / d.vy); let ax = (d.tx - d.x) / time, near = null, best = 1e9;
    for (const b of this.tops) { const g = hypot(d.x - b.x, d.y - b.y) - b.R; if (!b.splash && g < best && d.y < b.y + b.R) { best = g; near = b; } }
    if (near && best < this.L.R * .7) ax = (d.x >= near.x ? 1 : -1) * this.L.R * 2.1;
    d.vx += (ax - d.vx) * Math.min(1, dt * 7); d.x = clamp(d.x, d.r, this.L.W - d.r);
  }

  stop(o, b, worth, bird) {
    const n = ++b.chain.n; this.stopped++; this.bestChain = Math.max(this.bestChain, n);
    this.add(worth * multiplier(this.wave) * Math.min(n, 8), o.x, o.y, n);
    this.tops.push({ splash: true, x: o.x, y: o.y, t: 0, r: 0, R: this.L.R * (o.kind === 'big' ? .85 : .6), chain: b.chain });
    this.emit('stop', { x: o.x, y: o.y, n }); if (!bird) o.dead = true;
  }

  land(d) {
    d.dead = true;
    const c = this.castles.find(c => c.f === d.f), k = this.crabs.find(c => c.f === d.f);
    this.emit('land', { x: d.x, y: d.ty });
    if (c && c.up) { c.up = false; c.age = 0; this.emit('ruin', { i: c.i, x: d.x, y: d.ty }); }
    if (k && !k.wet) { k.wet = true; k.lost = k.stock; k.stock = 0; this.emit('soak', { i: k.i, x: d.x, y: d.ty }); }
  }

  endWave() {
    this.phase = 'tally'; this.t = 0; this.bonus = 0; this.steps = [];
    let t = .7; const m = multiplier(this.wave);
    for (const c of this.crabs) for (let i = 0; i < c.stock; i++) this.steps.push({ t: t += .055, points: 5 * m, crab: c.i });
    t += .3;
    for (const c of this.castles) if (c.up) this.steps.push({ t: t += .24, points: 100 * m, castle: c.i });
    this.endAt = t + .7; this.emit('dry');
  }
  tally() {
    while (this.steps.length && this.steps[0].t <= this.t) {
      const s = this.steps.shift(); this.bonus += s.points; this.add(s.points);
      if (s.crab !== undefined) this.crabs[s.crab].stock--;
      this.emit('count', s);
    }
    if (this.steps.length || this.t < this.endAt) return;
    const lost = this.castles.filter(c => !c.up);
    if (this.spare && lost.length) {
      const c = lost[Math.floor(this.rand() * lost.length)]; this.spare--; c.up = true; c.age = 0; this.endAt = this.t + 1.1; this.emit('rebuild', { i: c.i }); return;
    }
    this.startWave(this.wave + 1);
  }
}
