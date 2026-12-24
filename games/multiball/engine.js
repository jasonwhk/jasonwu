/* The table. Balls are neutrons, bumpers are uranium, posts are what they bump into.
   Pieces: u = uranium-235, g = uranium-238, h = hydrogen post, l = lead post, b = boron post, w = water that swallows balls until it boils. */
export const W = 360, H = 440, DT = 1 / 120, FAST = 340, SLOW = 95, LIMIT = 135, BALL = 4;
export const SIZE = { u: 15, g: 15, h: 6, l: 11, b: 8, w: 7 };
const LATE = .22, LATE_FOR = 4.5; // real reactors: 0.65 %, for about 13 seconds on average
const lerp = (a, b, t) => a + (b - a) * t;

/* What the pier asks for at time t. need = [[seconds, power, name], ...], straight lines in between. */
export function need(L, t) {
  const n = L.need; if (!n) return 0;
  const end = n[n.length - 1][0]; if (L.loop) t %= end;
  for (let i = 1; i < n.length; i++) if (t < n[i][0]) return lerp(n[i - 1][1], n[i][1], (t - n[i - 1][0]) / (n[i][0] - n[i - 1][0]));
  return n[n.length - 1][1];
}
export const band = (L, t) => { const n = need(L, t), w = L.wide || .3; return [n * (1 - w), n * (1 + w)]; };

export class Table {
  constructor(L, rnd = Math.random) {
    this.L = L; this.rnd = rnd; this.kind = L.kind; this.p = []; this.rails = { ...(L.rails || { t: 1, r: 1, b: 1, l: 1 }) };
    this.rods = (L.rods || []).map(r => ({ x: r.x, y: r.y, want: r.y, w: r.w || 8 })); this.auto = false;
    for (const [k, x, y, o] of L.p || []) this.p.push({ k, x, y, r: SIZE[k], home: [x, y], move: false, ...o });
    this.trays = L.trays ? L.trays.map(k => k) : null; this.reset();
  }
  /* Everything back in place, but pieces stay where the player put them. */
  reset() {
    this.t = 0; this.balls = []; this.late = []; this.xe = []; this.io = []; this.events = []; this.splits = 0; this.gone = 0; this.power = 0; this.raw = 0; this.temp = 0; this.zones = this.rods.map(() => 0);
    this.decay = 0; this.held = 0; this.tilt = false; this.pump = false; this.battery = this.L.battery || 0; this.live = false; this.hands = 0; this.hot = 0;
    for (const p of this.p) { p.dead = false; p.flash = 0; p.off = false; p.charge = this.L.charge || Infinity; p.k0 ||= p.k; p.k = p.k0; p.frag = 0; }
    if (this.kind === 'half') this.fill();
    if (this.L.start) { for (let i = 0; i < this.L.start; i++) this.spray(); this.power = this.raw = this.L.power0 || 0; this.zones = this.zones.map(() => this.power / this.zones.length); this.temp = this.power; }
    if (this.kind === 'cool') { const u = this.p.filter(p => p.k === 'u'); for (let i = 0; i < this.L.frags; i++) u[i % u.length].frag++; this.temp = this.L.temp0; }
  }
  fill() {
    const L = this.L; this.atoms = [];
    if (this.trays) this.trays.forEach((k, i) => { for (let n = 0; n < 60; n++) this.atoms.push({ k, h: L.lives[k], x: 45 + (n % 12) * 24.5, y: 60 + i * 130 + Math.floor(n / 12) * 17, on: true }); });
    else { const c = L.cols, n = L.n, gap = 320 / c; for (let i = 0; i < n; i++) this.atoms.push({ k: 0, h: L.half, x: 20 + gap * (i % c + .5), y: 220 - Math.ceil(n / c) * gap / 2 + gap * (Math.floor(i / c) + .5), on: true }); }
    this.left = this.atoms.length;
  }
  go() { this.live = true; }
  ball(x, y, a, v, o) { if (this.balls.length < 420) this.balls.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, ...o }); }
  spray() { const u = this.p.filter(p => p.k === 'u'), p = u[Math.floor(this.rnd() * u.length)], a = this.rnd() * 6.283; this.ball(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26, a, SLOW); }
  shoot(a) { const n = this.L.burst || 1; for (let i = 0; i < n; i++) this.ball(W / 2, H - 12, a + (i - (n - 1) / 2) * .09, SLOW * (1.35 - .04 * i)); this.events.push({ k: 'shoot' }); this.live = true; }
  zoneOf(x) { let b = 0; this.rods.forEach((r, i) => { if (Math.abs(r.x - x) < Math.abs(this.rods[b].x - x)) b = i; }); return b; }

  split(p) {
    const L = this.L, r = this.rnd; this.splits++; p.flash = 1; this.raw += 1; if (this.rods.length) this.zones[this.zoneOf(p.x)] += 1 / 2;
    const n = r() < (L.three ?? .42) ? 3 : 2, a0 = r() * 6.283;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + r() * .7) * 6.283 / n;
      if (this.kind === 'run' && L.late !== 0 && r() < LATE) this.late.push({ p, t: -Math.log(1 - r()) * LATE_FOR }); else this.ball(p.x + Math.cos(a) * (p.r + 5), p.y + Math.sin(a) * (p.r + 5), a, FAST);
    }
    if (this.kind === 'chain') p.dead = true;
    if (L.xenon && r() < L.xenon) this.io.push({ x: p.x, y: p.y, t: 5 + 6 * r() });
    if (--p.charge <= 0) { p.off = true; this.events.push({ k: 'spent', p }); }
    this.events.push({ k: 'split', p, a: r() * 6.283 });
  }
  hit(b, p, nx, ny) { // returns true if the ball is swallowed
    const v = Math.hypot(b.vx, b.vy), slow = v < LIMIT, vn = b.vx * nx + b.vy * ny, r = this.rnd; if (vn > 0) return false;
    const bounce = k => { b.vx = (b.vx - 2 * vn * nx) * k; b.vy = (b.vy - 2 * vn * ny) * k; };
    const wander = () => { const a = Math.atan2(ny, nx) + (r() - .5) * 2.4; b.vx = Math.cos(a) * SLOW; b.vy = Math.sin(a) * SLOW; };
    if (p.k === 'b' || p.k === 'w') { p.flash = 1; this.events.push({ k: 'eat', x: b.x, y: b.y }); return true; }
    if (p.k === 'h') {
      p.flash = 1; if (slow) { if (r() < .015) return true; wander(); return false; }
      // same weight: the post takes the head-on part of the speed, only the sideways part is left
      b.vx -= vn * nx; b.vy -= vn * ny; if (Math.hypot(b.vx, b.vy) < LIMIT) { wander(); this.events.push({ k: 'slow' }); } else { b.vx += nx * 12; b.vy += ny * 12; }
      return false;
    }
    if (p.k === 'l') { p.flash = Math.max(p.flash, .5); bounce(slow ? 1 : .995); return false; }
    if (p.k === 'g') { if (r() < (this.L.breed || .3)) { p.flash = .6; if (this.L.breed && !p.turn) { p.turn = 3; this.events.push({ k: 'catch' }); } return true; } bounce(1); return false; }
    if (p.off || !slow) { bounce(1); return false; }
    if (r() < .1 && this.kind !== 'chain') return true;
    this.split(p); return true;
  }
  step() {
    const L = this.L, r = this.rnd;
    if (this.kind === 'run' && !this.live) { for (const q of this.rods) q.y = q.want; return; }
    this.t += DT;
    for (const p of this.p) { if (p.flash > 0) p.flash = Math.max(0, p.flash - DT * 3.2); if (p.turn > 0 && (p.turn -= DT) <= 0) { p.turn = 0; p.k = 'u'; p.off = false; p.charge = L.charge || Infinity; p.flash = 1; this.events.push({ k: 'bred', p }); } }
    if (this.kind === 'half') return this.decayStep();
    if (this.kind === 'cool') return this.coolStep();
    for (const q of this.rods) { const v = (this.tilt ? 700 : L.drive || 260) * DT, to = this.tilt ? H - 30 : q.want; q.y += Math.max(-v, Math.min(v, to - q.y)); }
    for (let i = this.late.length; i--;) { const q = this.late[i]; if ((q.t -= DT) <= 0) { const a = r() * 6.283; this.ball(q.p.x + Math.cos(a) * 20, q.p.y + Math.sin(a) * 20, a, FAST, { late: 1 }); this.late.splice(i, 1); this.events.push({ k: 'late', p: q.p }); } }
    for (let i = this.io.length; i--;) { const q = this.io[i]; if ((q.t -= DT) <= 0) { this.io.splice(i, 1); const a = r() * 6.283; this.xe.push({ x: q.x + Math.cos(a) * 29, y: q.y + Math.sin(a) * 29, t: 40, age: 0 }); } }
    for (let i = this.xe.length; i--;) { this.xe[i].age += DT; if ((this.xe[i].t -= DT) <= 0) this.xe.splice(i, 1); }
    if (L.boil) for (const p of this.p) if (p.at) p.off = this.temp > p.at + (p.off ? -.6 : .6);
    out: for (let i = this.balls.length; i--;) {
      const b = this.balls[i]; b.x += b.vx * DT; b.y += b.vy * DT; b.age += DT; let eaten = b.age > 22;
      if (!eaten) for (const p of this.p) {
        if (p.dead || (p.off && p.k !== 'u')) continue; const dx = b.x - p.x, dy = b.y - p.y, d = p.r + BALL; if (dx > d || dx < -d || dy > d || dy < -d) continue;
        const q = dx * dx + dy * dy; if (q < d * d) { const l = Math.sqrt(q) || 1; if (this.hit(b, p, dx / l, dy / l)) { eaten = true; break; } b.x = p.x + dx / l * d; b.y = p.y + dy / l * d; }
      }
      if (!eaten) for (const q of this.rods) if (b.y < q.y + 6 && Math.abs(b.x - q.x) < q.w + 3) { eaten = true; q.flash = 1; this.events.push({ k: 'eat', x: b.x, y: b.y }); break; }
      if (!eaten && b.vx * b.vx + b.vy * b.vy < LIMIT * LIMIT) for (let j = this.xe.length; j--;) { const q = this.xe[j]; if (Math.hypot(b.x - q.x, b.y - q.y) < 11) { this.xe.splice(j, 1); eaten = true; this.events.push({ k: 'xe', x: q.x, y: q.y }); break; } }
      if (eaten) { this.balls.splice(i, 1); continue; }
      const m = BALL + 3;
      if (b.x < m && b.vx < 0) { if (this.rails.l) b.vx = -b.vx; else if (b.x < -8) { this.balls.splice(i, 1); this.gone++; continue out; } }
      if (b.x > W - m && b.vx > 0) { if (this.rails.r) b.vx = -b.vx; else if (b.x > W + 8) { this.balls.splice(i, 1); this.gone++; continue out; } }
      if (b.y < m && b.vy < 0) { if (this.rails.t) b.vy = -b.vy; else if (b.y < -8) { this.balls.splice(i, 1); this.gone++; continue out; } }
      if (b.y > H - m && b.vy > 0) { if (this.rails.b) b.vy = -b.vy; else if (b.y > H + 8) { this.balls.splice(i, 1); this.gone++; continue out; } }
    }
    const f = Math.exp(-DT / 1.6); this.raw *= f; this.power = this.raw / 1.6; for (let i = 0; i < this.zones.length; i++) this.zones[i] *= Math.exp(-DT / 2);
    this.temp += (this.power - this.temp) * DT / 1.5;
    if (this.kind === 'run') {
      if (this.power > L.trip && !this.tilt) { this.tilt = true; this.events.push({ k: 'tilt' }); }
      this.hands += DT; if (this.rods.some(q => Math.abs(q.want - q.y) > 1)) this.hands = 0;
      this.good = this.isGood(); if (this.good) this.held += DT; else if (L.reset) this.held = 0;
    }
  }
  isGood() {
    const L = this.L; if (this.tilt) return false; if (L.hands && this.hands < .3) return false;
    const [a, b] = band(L, this.t); if (this.power < a || this.power > b) return false;
    return !L.even || this.zones.every(z => this.zoneOk(z));
  }
  zoneOk(z) { const n = need(this.L, this.t) / this.zones.length; return z > n * .45 && z < n * 1.6; }
  over() { return this.kind === 'chain' && this.live && !this.balls.length && !this.late.length; }

  /* ---- atoms that fall apart on their own ---- */
  decayStep() {
    if (!this.live) { this.t = 0; return; }
    let act = 0; for (const a of this.atoms) if (a.on) { if (this.rnd() < 1 - 2 ** (-DT / a.h)) { a.on = false; a.flash = 1; this.left--; this.raw++; const q = this.rnd() * 6.283; this.ball(a.x, a.y, q, FAST); this.events.push({ k: 'pop', p: a }); } else act += Math.LN2 / a.h; } else if (a.flash > 0) a.flash -= DT * 2.5;
    this.power = act; for (let i = this.balls.length; i--;) { const b = this.balls[i]; b.x += b.vx * DT; b.y += b.vy * DT; if (b.x < -9 || b.y < -9 || b.x > W + 9 || b.y > H + 9) this.balls.splice(i, 1); }
    if (this.trays) { this.held = this.t; if (this.t > .3 && act < need(this.L, this.t)) this.tilt = true; }
  }
  /* ---- the chain has stopped, but the pieces of split atoms are still falling apart ---- */
  coolStep() {
    if (!this.live) { this.t = 0; return; }
    const L = this.L; let n = 0;
    for (const p of this.p) if (p.k === 'u') { for (let i = p.frag; i--;) if (this.rnd() < 1 - 2 ** (-DT / L.half)) { p.frag--; p.flash = Math.max(p.flash, .7); this.temp += L.kick; const a = this.rnd() * 6.283; this.ball(p.x, p.y, a, FAST, { ray: 1 }); this.events.push({ k: 'pop', p }); } n += p.frag; }
    for (let i = this.balls.length; i--;) { const b = this.balls[i]; b.x += b.vx * DT; b.y += b.vy * DT; if (b.age++ > 26) this.balls.splice(i, 1); }
    this.on = this.pump && this.battery > 0 && !this.tilt; if (this.on) { this.battery = Math.max(0, this.battery - DT); this.temp -= (this.temp - 40) * L.cool * DT; } this.temp -= (this.temp - 40) * .004 * DT;
    this.frags = n; this.power = this.temp; if (this.temp > L.max && !this.tilt) { this.tilt = true; this.events.push({ k: 'tilt' }); }
    if (!this.tilt) this.held = this.t;
  }
}
