/* The flight of a meatball. Metres, seconds, y points up.
   Gravity only ever changes the up speed. Air pushes against the motion relative to the wind, with the square of the speed. */
export const STEP = 1 / 240, BALL = .22, MOUTH = .85;
export const FOODS = {
  meatball: { name: 'Meatball', k: .008 }, // k = air drag per mass; top falling speed on Earth is sqrt(g / k), 35 m/s
  puff: { name: 'Puff', k: .05 },    // 14 m/s
  popcorn: { name: 'Popcorn', k: .4 },     // 5 m/s
};
export const WORLDS = {
  earth: { name: 'Earth', g: 9.8, beat: .25 }, moon: { name: 'Moon', g: 1.62, beat: 1 }, mars: { name: 'Mars', g: 3.71, beat: .5 },
  jupiter: { name: 'Jupiter', g: 24.8, beat: .125 }, space: { name: 'Space station', g: 0, beat: .25 },
};
const near = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  constructor(L) {
    this.L = L; this.world = WORLDS[L.world || 'earth']; this.g = this.world.g; this.w = L.w || 16; this.h = L.h || 14;
    this.t = 0; this.tau = null; this.throws = 0; this.status = 'aim'; this.balls = []; this.last = []; this.log = [];
    this.who = L.eat.map(e => ({ r: MOUTH, need: 1, ...e, fed: 0, ups: [], ate: -9, hit: -9 }));
    this.walls = [...(L.walls || [])];
    const [x, y] = L.from; this.floor = y - 1.9 * (L.big || 1);
    if (!L.ride && this.floor > .3 && !L.bare) { this.walls.push({ x: x - 2.7, y: this.floor - .45, w: 2.3, h: .45, kind: 'balcony' }, { x: x - 6.4, y: 0, w: 4.4, h: this.floor + 2.9, kind: 'home' }); }
  }
  /* Where the spoon is. On a ride it moves and comes round again. */
  spoon(t = this.t) { const [x, y] = this.L.from, v = this.L.ride; if (!v) return [x, y]; const span = this.w + 7; return [((x + 3 + v * t) % span + span) % span - 3, y]; }
  /* Where a mouth is, and whether it is open. */
  mouth(q) {
    if (q.pot) { const [x, y] = this.spoon(); return { x, y: y - .25, open: this.tau > .4 && x < this.w - .3 }; }
    let { x, y } = q;
    if (q.v) { const a = q.a, span = q.b - a, s = Math.abs(q.v) * this.t / span + (x - a) / span, m = s % 2; x = a + span * (m > 1 ? 2 - m : m); }
    if (q.falls && this.tau != null) y = Math.max(q.net, y - this.g * this.tau ** 2 / 2);
    return { x, y, open: q.fed < q.need && (!q.yawn || this.tau != null && this.tau > q.yawn[0] && this.tau < q.yawn[1]) };
  }
  wind(y) { const w = this.L.wind; return w && y >= (w.low ?? -9) ? w.v : 0; }
  fling(side, up, food = this.L.food || 'meatball') {
    if (this.status !== 'aim') return false;
    const [x, y] = this.spoon(), air = !!this.L.air;
    this.throws++; this.tau = 0; this.status = 'fly'; this.up = up; this.ate = 0;
    this.balls = (this.L.balls || [{}]).map(b => { const f = b.food || food, vx = side * (b.m ?? 1); return { food: f, k: air ? FOODS[f].k : 0, x, y, vx, vy: up, path: [[x, y]], beats: [[x, y]], top: y, n: 0 }; });
    return true;
  }
  pull(b, vx, vy) { const u = vx - this.wind(b.y), s = b.k * Math.hypot(u, vy); return [-s * u, -this.g - s * vy]; }
  step(h = STEP) {
    this.t += h; if (this.status !== 'fly') return;
    this.tau += h; const beat = this.world.beat;
    for (const b of this.balls) {
      if (b.end) continue;
      const [ax, ay] = this.pull(b, b.vx, b.vy), [bx, by] = this.pull(b, b.vx + ax * h / 2, b.vy + ay * h / 2);
      b.x += b.vx * h + ax * h * h / 2; b.y += b.vy * h + ay * h * h / 2; b.vx += bx * h; b.vy += by * h; b.n++; b.top = Math.max(b.top, b.y);
      if (b.n % 4 === 0) b.path.push([b.x, b.y]);
      if (b.beats.length * beat <= this.tau + 1e-9) b.beats.push([b.x, b.y]);
      this.touch(b);
      if (b.end) { b.path.push([b.x, b.y]); b.time = this.tau; }
    }
    if (this.balls.every(b => b.end)) {
      this.last = this.balls; this.balls = []; this.tau = null;
      this.status = this.who.every(q => q.fed >= q.need) ? 'won' : 'aim';
    }
  }
  touch(b) {
    for (const q of this.who) {
      const m = this.mouth(q), d = Math.hypot(b.x - m.x, b.y - m.y);
      if (q.fed < q.need || q.yawn) { const dx = b.x - m.x; if (b.vy < 0 && b.y < m.y && b.miss == null && !q.pot && q.fed < q.need) b.miss = dx; }
      if (d > q.r || q.pot && (b.vy > 0 || !m.open)) continue;
      if (q.pot && (b.path[0][0] > q.past - 2 || m.x < q.past)) return b.end = 'back';
      if (m.open && (q.pair || !q.ups.some(u => Math.abs(u - this.up) < 2))) { q.fed++; q.ups.push(this.up); q.ate = this.t; q.at = [m.x, m.y]; this.ate++; return b.end = 'eaten'; }
      if (m.open) b.same = true;
      if (q.pot) continue;
      q.hit = this.t; b.shut = !m.open; b.who = q; return b.end = 'face';
    }
    for (const w of this.walls) if (Math.hypot(b.x - near(b.x, w.x, w.x + w.w), b.y - near(b.y, w.y, w.y + w.h)) < BALL) { b.wall = w; return b.end = 'wall'; }
    if (this.g && !this.L.sea && b.y < BALL) return b.end = 'ground';
    if (this.L.sea && b.y < -.2) return b.end = 'sea';
    if (b.x > this.w + 12 || b.x < -14 || b.y > 90 || this.g === 0 && (b.y > this.h + 1 || b.y < -3)) return b.end = 'gone';
  }
  /* Three stars leave room for one try to learn from. */
  stars() { const n = this.L.par || 1; return this.throws <= n + 1 ? 3 : this.throws <= n + 3 ? 2 : 1; }
}

/* Make both speeds obey what the level fixes. */
export function settle(L, side, up) {
  const top = L.max || 14, r = v => Math.round(near(v, 0, top) * 5) / 5, k = L.lock || {};
  if (k.speed) { up = near(r(up), 0, Math.floor(k.speed * 5) / 5); return [Math.sqrt(Math.max(0, k.speed ** 2 - up * up)), up]; }
  return [k.side ?? r(side), k.up ?? (L.down ? Math.round(near(up, -top, top) * 5) / 5 : r(up))];
}

/* One throw from a copy of the level, used by the hint, the endless kitchen and the test. */
export function run(sim, side, up, food, wait = 0) {
  for (let i = 0; i < wait / STEP; i++) sim.step();
  sim.fling(side, up, food); let n = 0; while (sim.status === 'fly' && n++ < 60 / STEP) sim.step(); return sim;
}

/* A new guest for the endless kitchen: put a mouth somewhere on the path of a throw that works. */
export function guest(n, rnd = Math.random) {
  const pick = a => a[Math.floor(rnd() * a.length)], world = n < 3 ? 'earth' : pick(['earth', 'earth', 'mars', 'moon', 'jupiter']);
  const air = world === 'earth' && n >= 3 && rnd() < .7, scale = { earth: 1, mars: .62, moon: .41, jupiter: 1.59 }[world];
  for (let i = 0; i < 400; i++) {
    const L = { t: 'Seconds, please', world, max: Math.ceil(14 * scale), rate: world === 'moon' ? 2 : 1, air, food: air ? pick(['meatball', 'puff', 'puff', 'popcorn']) : 'meatball', from: [3.4, pick([1.9, 1.9, 4.6, 7])], eat: [], walls: [], scene: 'town' };
    if (air) L.wind = { v: pick([-7, -5, -3, 3, 5]) };
    if (rnd() < .5) L.walls.push({ x: 6 + Math.floor(rnd() * 3), y: 0, w: 1.6, h: 2.5 + Math.floor(rnd() * 5), kind: 'house' });
    const go = settle(L, (2 + rnd() * 9) * scale, rnd() * 13 * scale), s = run(new Sim(L), ...go), b = s.last[0]; if (!b) continue;
    const p = pick([1.9, 1.9, 3.5, 5]), spots = b.path.filter((q, j) => j && q[1] < b.path[j - 1][1] && Math.abs(q[1] - p) < .15 && q[0] > 5.4 && q[0] < 14.8);
    if (!spots.length || b.top > 12) continue;
    const [x, y] = spots[0], W = L.walls[0]; if (W && x > W.x - 1.3 && x < W.x + W.w + 1.3) continue;
    L.eat = [{ x, y, on: y > 2.5 ? y - 1.7 : 0, look: pick(['curls', 'cap', 'kid', 'kid2', 'scarf', 'bald', 'captain', 'dog']) }]; if (y > 2.5) L.walls.push({ x: x - 1, y: 0, w: 2, h: y - 1.7, kind: 'post' });
    L.sol = [go]; if (run(new Sim(L), ...go).status === 'won') return L;
  }
  return { t: 'Seconds, please', world: 'earth', from: [3.4, 1.9], eat: [{ x: 12, y: 1.9 }], scene: 'town', sol: [[8.8, 4.8]] };
}
