// Mud Comet: ride physics. No drawing here, no randomness, so a run can be replayed from its inputs.
// Units: Game Boy pixels and seconds. y points down. Angles are radians, positive = nose up.
(() => {
const DT = 1 / 60, G = 200, VMAX = 140, HUB = 8;   // HUB: height of the bike's centre above the dirt
const KEY = { L: 1, R: 2, A: 4, B: 8, U: 16, D: 32, START: 64, SEL: 128 };
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- course builder: a pen that moves right, leaving dirt behind it ----------
class Builder {
  constructor() { this.x = 0; this.y = 200; this.surfs = []; this.cur = null; this.loops = []; this.logs = []; this.muds = []; this.items = []; this.gaps = []; }
  put(y) { if (!this.cur) { this.cur = { x0: this.x, y: [], solid: true }; this.surfs.push(this.cur); } this.cur.y.push(y); this.x++; this.y = y; }
  cut() { if (this.cur) this.cur.x1 = this.cur.x0 + this.cur.y.length - 1; this.cur = null; }
  flat(n) { for (let i = 0; i < n; i++) this.put(this.y); return this; }
  rise(n, h) { const y = this.y; for (let i = 1; i <= n; i++) this.put(y - h * (1 - Math.cos(Math.PI * i / n)) / 2); return this; }
  fall(n, h) { return this.rise(n, -h); }
  hill(n, h) { return this.rise(n / 2, h).fall(n / 2, h); }
  whoops(k, n, h) { for (let i = 0; i < k; i++) this.hill(n, h); return this; }
  table(n, h, top) { return this.rise(n, h).flat(top).fall(n, h); }
  ramp(n, h, drop = h) { const y = this.y; for (let i = 1; i <= n; i++) this.put(y - h * (i / n) ** 2); this.cut(); this.y = y - h + drop; return this; }
  gap(n, dy = 0) { this.cut(); this.gaps.push({ x0: this.x, x1: this.x + n, y: this.y }); this.x += n; this.y += dy; return this; }
  mud(n) { this.muds.push({ x0: this.x, x1: this.x + n }); return this.flat(n); }
  log() { this.logs.push({ x: this.x, y: this.y }); return this; }
  loop(r = 26) { this.loops.push({ x: this.x + 4, y: this.y, r, shift: 14 }); return this.flat(28); }
  plat(dx, n, h) { const y = this.y - h; this.surfs.push({ x0: this.x + dx, x1: this.x + dx + n - 1, y: Array(n).fill(y), solid: false }); return this; }
  item(t, dx, h) { this.items.push({ t, x: this.x + dx, y: this.y - h }); return this; }
  done() {
    this.finish = this.x + 60; this.flat(300); this.cut(); this.length = this.x;
    this.ground = new Float32Array(this.length + 1).fill(NaN); this.owner = [];
    for (const s of this.surfs) if (s.solid) s.y.forEach((y, i) => { this.ground[s.x0 + i] = y; this.owner[s.x0 + i] = s; });
    this.plats = this.surfs.filter(s => !s.solid);
    return this;
  }
}

const surfY = (s, x) => { const f = clamp(x - s.x0, 0, s.y.length - 1), i = Math.min(f | 0, s.y.length - 2); return s.y[i] + (s.y[i + 1] - s.y[i]) * (f - i); };
const surfA = (s, x) => { const a = clamp(x - 4, s.x0, s.x1), b = clamp(x + 4, s.x0, s.x1); return b > a ? Math.atan2(surfY(s, a) - surfY(s, b), b - a) : 0; };

class Racer {
  constructor(course, { power = 1, nitro = 3 } = {}) {
    Object.assign(this, { c: course, power, nitro, mode: 'ground', x: 40, y: 0, v: 0, vx: 0, vy: 0, a: 0, om: 0, w: 0, rot: 0, air: 0,
      burn: 0, frames: 0, prev: 0, done: false, crash: 0, crashes: 0, flips: 0, bonus: 0, loop: null, phi: 0, taken: new Set(), ev: [] });
    this.surf = course.owner[40]; this.y = surfY(this.surf, 40);
  }
  say(type, data) { this.ev.push({ type, data }); }
  get speed() { return this.mode === 'air' ? Math.hypot(this.vx, this.vy) : Math.abs(this.v); }
  // Centre of the bike in the world, for the camera, pickups and drawing.
  centre() {
    if (this.mode === 'air' || this.mode === 'crash') return { x: this.x, y: this.y, a: this.a };
    const th = this.th || 0, a = th + this.w, rx = this.x - Math.cos(th) * HUB, ry = this.y + Math.sin(th) * HUB;
    return { x: rx + Math.cos(a) * HUB - Math.sin(a) * HUB, y: ry - Math.sin(a) * HUB - Math.cos(a) * HUB, a };
  }
  step(inp) {
    this.ev.length = 0;
    const hit = inp & ~this.prev; this.prev = inp;
    if (this.done) inp = 0; else this.frames++;
    if (this.mode === 'crash') { this.stepCrash(); return; }
    if (hit & KEY.B && this.nitro > 0 && !this.done && this.burn < 6) { this.nitro--; this.burn = 28; this.say('nitro'); }
    if (this.burn > 0) this.burn--;
    if (this.mode === 'air') this.stepAir(inp); else this.stepGround(inp);
    if (this.mode === 'crash') return;
    const m = this.centre();
    this.c.items.forEach((it, i) => {
      if (!this.taken.has(i) && Math.abs(it.x - m.x) < 13 && Math.abs(it.y - m.y) < 15) {
        this.taken.add(i);
        if (it.t === 'N') this.nitro = Math.min(9, this.nitro + 1); else this.bonus += 5;
        this.say('item', it.t);
      }
    });
    if (!this.done && this.x >= this.c.finish) { this.done = true; this.say('finish'); }
  }
  drive(inp, th, vmax) {
    let a = -G * Math.sin(th) * (this.mode === 'loop' ? 1 : .8);
    if (this.done) a += -this.v * 1.6;
    else if (this.burn) a += this.v < 265 ? 250 : 0;
    else if (inp & KEY.D) a += -Math.sign(this.v) * Math.min(260, Math.abs(this.v) * 60);
    else if (inp & KEY.A) a += this.v < vmax ? (vmax - this.v) * 1.6 : (vmax - this.v) * .7;
    else a += -this.v * .7;
    this.v += a * DT;
  }
  stepGround(inp) {
    const lifting = inp & KEY.L, tuck = inp & KEY.R;
    this.w = lifting ? Math.min(.72, this.w + 3.2 * DT) : Math.max(0, this.w - 3.6 * DT);
    if (this.mode === 'loop') {
      const l = this.loop;
      this.drive(inp, this.phi, VMAX * this.power);
      this.phi += this.v * DT / l.r;
      this.th = this.phi; this.w = Math.min(this.w, .2);
      this.x = l.x + l.r * Math.sin(this.phi) + l.shift * this.phi / (2 * Math.PI);
      this.y = l.y - l.r * (1 - Math.cos(this.phi));
      if (this.phi >= 2 * Math.PI || this.phi <= 0) {
        if (this.phi > 0) { this.nitro = Math.min(9, this.nitro + 1); this.say('loop'); }
        this.mode = 'ground'; this.th = 0; this.y = l.y; this.surf = this.c.owner[Math.round(this.x)];
      } else if (G * Math.cos(this.phi) + this.v * this.v / l.r < 0) this.takeOff();
      return;
    }
    const s = this.surf, th = surfA(s, this.x), c = this.c, x0 = this.x;
    let vmax = VMAX * this.power * (tuck ? 1.05 : lifting ? .92 : 1);
    this.inMud = s.solid && c.muds.some(m => this.x > m.x0 && this.x < m.x1);
    if (this.inMud && !this.burn) { const top = this.w > .3 ? 112 : 58; vmax = Math.min(vmax, top); if (this.v > top) this.v += (top - this.v) * 5 * DT; }
    this.drive(inp, th, vmax);
    this.x += this.v * Math.cos(th) * DT;
    if (this.x < 12 && this.v < 0) { this.x = 12; this.v = 0; }
    this.th = th;
    if (this.x > s.x1 || this.x < s.x0) return this.takeOff();
    this.y = surfY(s, this.x); this.th = surfA(s, this.x);
    const bend = (surfA(s, Math.min(this.x + 4, s.x1)) - surfA(s, Math.max(this.x - 4, s.x0))) / 8 * Math.cos(this.th);
    if (G * Math.cos(this.th) + this.v * this.v * bend < 0) return this.takeOff();
    if (s.solid) {
      for (const l of c.logs) if (x0 < l.x && this.x >= l.x) {
        if (this.w > .22) { this.v *= .98; this.say('hop'); } else { this.v *= .35; this.burn = 0; this.say('log'); }
      }
      for (const l of c.loops) if (x0 < l.x && this.x >= l.x && this.v > 152) { this.mode = 'loop'; this.loop = l; this.phi = 0.001; this.w = 0; }
    }
  }
  takeOff() {
    const m = this.centre();
    this.vx = this.v * Math.cos(this.th); this.vy = -this.v * Math.sin(this.th);
    this.x = m.x; this.y = m.y; this.a = wrap(m.a); this.om = 0; this.w = 0; this.rot = 0; this.air = 0; this.mode = 'air'; this.surf = null;
  }
  stepAir(inp) {
    this.air++;
    const want = inp & KEY.L ? 6.2 : inp & KEY.R ? -6.2 : this.vx > 20 ? clamp(wrap(Math.atan2(-this.vy, this.vx) * .8 - this.a) * 3, -1.6, 1.6) : 0;
    const rate = (inp & 3 ? 32 : 20) * DT;
    this.om += clamp(want - this.om, -rate, rate);
    this.a += this.om * DT; this.rot += this.om * DT;
    if (this.burn) { this.vx += Math.cos(this.a) * 270 * DT; this.vy -= Math.sin(this.a) * 330 * DT; }
    this.vy += G * DT; this.vx = clamp(this.vx, -200, 265);
    const py = this.y;
    this.x += this.vx * DT; this.y += this.vy * DT;
    if (this.x < 12) { this.x = 12; this.vx = 0; }
    const own = this.c.owner[Math.round(this.x)];
    if (own) {
      if (surfY(own, this.x) - this.y < -7) return this.fallOff(surfY(own, this.x));
      // The wheels touch down below the bike along the slope's normal, not straight below it.
      const lean = surfA(own, this.x), fx = this.x + HUB * Math.sin(lean), foot = this.c.owner[Math.round(fx)];
      if (foot) {
        const th = surfA(foot, fx), gy = surfY(foot, fx), d = Math.cos(th) * (gy - this.y) + Math.sin(th) * (fx - this.x);
        if (d < HUB && this.vy * Math.cos(th) + this.vx * Math.sin(th) > 0) { this.x = fx; return this.land(foot, th); }
      }
    }
    for (const p of this.c.plats) if (this.x > p.x0 && this.x < p.x1 && this.vy > 0) {
      const top = surfY(p, this.x) - HUB;
      if (py <= top + 1 && this.y >= top) return this.land(p, 0);
    }
    const g = this.c.gaps.find(q => this.x >= q.x0 - 2 && this.x <= q.x1 + 2);
    if (g && this.y > g.y + 34) this.fallOff(g.y + 34, true);
  }
  land(s, th) {
    const rel = wrap(this.a - th), off = Math.abs(rel), along = this.vx * Math.cos(th) - this.vy * Math.sin(th);
    if (off > 1.02) return this.wreck();
    const turns = Math.floor((Math.abs(this.rot) + .9) / (2 * Math.PI));
    this.mode = 'ground'; this.surf = s; this.th = th; this.y = surfY(s, this.x); this.v = along * (1 - .3 * off); this.w = clamp(rel, 0, .72); this.a = 0;
    if (turns > 0) { this.flips += turns; this.nitro = Math.min(9, this.nitro + turns); this.say('flip', turns); }
    else if (this.air > 34 && off < .16) { this.v += 14; this.say('smooth'); }
    if (this.air > 8) this.say('land', Math.min(1, this.air / 60));
  }
  wreck(pit) { this.mode = 'crash'; this.crash = 72; this.crashes++; this.burn = 0; this.pit = pit; this.cv = pit ? 0 : this.vx * .5; this.say('crash', pit); }
  fallOff(y, pit) { this.pitAt = this.x; this.y = y; this.wreck(true); }
  stepCrash() {
    this.x += this.cv * DT; this.cv *= .95; this.a += this.cv * .04 * DT;
    if (!this.pit) { const y = this.c.ground[Math.round(this.x)]; if (y === y) this.y += (y - 6 - this.y) * .3; }
    if (--this.crash > 0) return;
    let x = this.x;
    if (this.pit || !this.c.owner[Math.round(x)]) {
      const g = [...this.c.gaps].reverse().find(q => q.x0 <= x + 2) || { x0: x };
      x = Math.max(40, g.x0 - 170); while (!this.c.owner[Math.round(x)]) x -= 60;
      this.nitro = Math.max(1, this.nitro);     // always enough to clear the pit on the next try
    }
    this.x = Math.max(12, x); this.surf = this.c.owner[Math.round(this.x)]; this.y = surfY(this.surf, this.x);
    this.th = surfA(this.surf, this.x); this.v = 80; this.w = 0; this.mode = 'ground'; this.say('respawn');
  }
}

// ---------- the computer rider: same bike, same rules ----------
function botInput(r, frame) {
  let k = KEY.A; const c = r.c;
  if (r.mode === 'air') {
    let x = r.x, y = r.y, vx = r.vx, vy = r.vy, t = 0;
    for (let i = 0; i < 60; i++) {
      x += vx / 30; y += vy / 30; vy += G / 30; const o = c.owner[Math.round(x)];
      if (o && y > surfY(o, x) - HUB) { t = surfA(o, x); break; }
    }
    const e = wrap(t - r.a) - r.om * .12;
    if (e > .12) k |= KEY.L; else if (e < -.12) k |= KEY.R;
    const g = c.gaps.find(q => r.x > q.x0 - 10 && r.x < q.x1);
    if (g && r.vy > 30 && x < g.x1 + 6 && Math.abs(r.a) < .9 && !(frame & 1)) k |= KEY.B;
    return k;
  }
  if (r.mode !== 'ground') return k;
  if (c.logs.some(l => l.x > r.x && l.x - r.x < r.v * .3) || c.muds.some(m => r.x > m.x0 - 40 && r.x < m.x1)) k |= KEY.L;
  const near = (list, f, a, b) => list.some(o => f(o) - r.x > a && f(o) - r.x < b);
  const go = near(c.loops, o => o.x, 20, 60) || c.gaps.some(q => q.x1 - q.x0 > 60 && q.x0 - r.x > 10 && q.x0 - r.x < 50);
  if ((go || (r.nitro > 3 && Math.abs(r.th) < .1)) && r.v < 190 && !(frame & 1)) k |= KEY.B;
  return k;
}

globalThis.Sim = { DT, KEY, Builder, Racer, botInput, wrap, clamp, HUB };
})();
