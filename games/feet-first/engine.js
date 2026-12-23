/* The physics of Feet First. No drawing in here, so test.mjs can run it on its own.
   Angles are in degrees, time in seconds, and momentum is always "how spread out" times "how fast". */
export const STEP = 1 / 240;
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p);
export const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
const toward = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);

/* ---------- Skater and diver: one spin, one body that opens and closes ---------- */
export class Spin {
  constructor(L) {
    this.L = L; this.kind = 'spin'; this.t = 0; this.a = L.from || 0; this.p = 0; this.hold = false; this.n = 0;
    this.status = 'go'; this.err = []; this.fast = 0; this.peak = 0;
  }
  get I() { return this.L.out + (this.L.in - this.L.out) * ease(this.p); }
  get w() { return this.L.mom / this.I; }
  get mark() { return this.L.marks && this.L.marks[this.n]; }
  step(dt = STEP) {
    if (this.status !== 'go') return;
    this.p = toward(this.p, this.hold ? 1 : 0, dt / .3);
    this.a += this.w * dt; this.t += dt; this.peak = Math.max(this.peak, this.w);
    if (this.L.speed) { this.fast = this.w >= this.L.speed ? this.fast + dt : 0; if (this.fast > 1.6) this.end('won'); return; }
    const m = this.mark;
    if (this.t >= m.t) {
      const e = this.miss(m, this.a); this.err.push(e);
      if (m.open && this.p > .45) return this.end('lost', 'curled');
      if (Math.abs(e) > m.tol) return this.end('lost', m.open ? 'ring' : e > 0 ? 'over' : 'under');
      if (++this.n === this.L.marks.length) this.end('won');
    }
  }
  miss(m, a) { return m.abs ? a - m.a : wrap(a - m.a); }
  end(s, why) { this.status = s; this.why = why; }
  /* Where will the body point at the next mark if it opens up right now? */
  forecast() {
    const m = this.mark; if (!m) return this.a;
    let { a, p, t } = this;
    while (p > 0 && t < m.t) { p = Math.max(0, p - STEP / .3); a += this.L.mom / (this.L.out + (this.L.in - this.L.out) * ease(p)) * STEP; t += STEP; }
    return a + this.L.mom / this.L.out * Math.max(0, m.t - t);
  }
  stars() { const e = Math.max(0, ...this.err.map(Math.abs)); return this.L.speed ? 3 : e <= 10 ? 3 : e <= 20 ? 2 : 1; }
}

/* ---------- Falling and floating cat: a front half and a back half joined by a spine that twists ---------- */
export const BODY = { out: 5, in: 1, twist: 250, max: 150, tail: .55, whirl: 900, wheel: 2.2, grip: 330 };
export class Turn {
  constructor(L) {
    this.L = L; this.kind = 'turn'; this.t = 0; this.af = this.ab = L.from; this.legs = [L.legs ? L.legs[0] : 0, L.legs ? L.legs[1] : 0]; // front, back: 0 out, 1 in
    this.pf = this.legs[0]; this.pb = this.legs[1]; this.pad = 0; this.u = 0; this.W = L.wheel || 0; this.spin = 0; this.moves = 0; this.calm = 0;
    const I0 = this.If + this.Ib; this.mom = L.push ? L.push * I0 : L.wheel ? BODY.wheel * L.wheel : 0;
    this.status = 'go'; this.rates();
  }
  get If() { return BODY.out + (BODY.in - BODY.out) * ease(this.pf); }
  get Ib() { return BODY.out + (BODY.in - BODY.out) * ease(this.pb); }
  get extra() { return this.L.tool === 'wheel' ? BODY.wheel : this.L.tool === 'tail' ? BODY.tail : 0; }
  get twist() { return this.af - this.ab; }
  rates() { this.wb = (this.mom - this.If * this.u - this.extra * this.W) / (this.If + this.Ib + this.extra); this.wf = this.wb + this.u; }
  press(d) { if (d && d !== this.pad) this.moves++; this.pad = d; }
  leg(i, v = 1 - this.legs[i]) { this.legs[i] = v; }
  step(dt = STEP) {
    if (this.status !== 'go') return;
    this.pf = toward(this.pf, this.legs[0], dt / .22); this.pb = toward(this.pb, this.legs[1], dt / .22);
    const tool = this.L.tool;
    if (tool === 'wheel') this.W = clamp(this.W + this.pad * BODY.grip * dt, -1500, 1500);
    else if (tool === 'tail') this.W = toward(this.W, this.pad * BODY.whirl, 5000 * dt);
    else {
      this.u = toward(this.u, this.pad * BODY.twist, 2600 * dt);
      const next = this.twist + this.u * dt; if (Math.abs(next) >= BODY.max && next * this.u > 0) this.u = (Math.sign(next) * BODY.max - this.twist) / dt;
    }
    this.rates(); this.af += this.wf * dt; this.ab += this.wb * dt; this.spin += this.W * dt; this.t += dt;
    const g = this.L.to, ef = wrap(this.af - g), eb = wrap(this.ab - g), tol = this.L.tol || 14;
    this.err = Math.max(Math.abs(ef), Math.abs(eb)); this.aligned = this.err <= tol && Math.abs(this.twist) <= tol * 1.5;
    if (this.L.T) { if (this.t >= this.L.T) { this.status = this.err <= 35 && Math.abs(this.twist) < 60 ? 'won' : 'lost'; this.why = Math.abs(this.twist) >= 60 ? 'twisted' : 'side'; } }
    else { this.calm = this.aligned && Math.abs(this.wf) < 9 && Math.abs(this.wb) < 9 ? this.calm + dt : 0; if (this.calm > .5) this.status = 'won'; }
  }
  /* Only for a cat that was pushed: where the paws point at the ground if the legs open now. */
  forecast() {
    let { pf, pb, t, ab: a } = this; const T = this.L.T;
    while (t < T) { const s = Math.max(pf, pb) > 0 ? STEP : T - t; pf = Math.max(0, pf - s / .22); pb = Math.max(0, pb - s / .22); a += this.mom / (2 * BODY.out + (BODY.in - BODY.out) * (ease(pf) + ease(pb))) * s; t += s; }
    return a;
  }
  stars() { const [a, b] = this.L.par || [10, 20], v = this.L.par ? this.moves : this.err; return v <= a ? 3 : v <= b ? 2 : 1; }
}

/* ---------- The wire: a body that wants to tip over, and a pole that takes up the spin ---------- */
export const POLES = {
  long: { name: 'Long pole', m: .35, h: 1, I: 2.6, half: 2.5, rate: 80, bend: 0 },
  short: { name: 'Short pole', m: .15, h: 1, I: .75, half: 1.35, rate: 120, bend: 0 },
  low: { name: 'Bent pole', m: 1.2, h: -2, I: 1.4, half: 2.2, rate: 60, bend: 1, drag: 5 },
};
const DRAG = .9; // her paws rub on the wire a little
export const WIRE = { I: 1.2, G: 3.2, max: 42, fall: 34 };
export class Wire {
  constructor(L, pole = L.pole || 'long', seed = 1) {
    this.L = L; this.kind = 'wire'; this.pole = POLES[pole]; this.poleName = pole; this.t = 0; this.x = 0; this.a = L.lean || 2; this.b = 0; this.pad = 0; this.u = 0; this.w = 0; this.seed = seed; this.top = 0; this.wind = 0;
    const P = this.pole; this.K = WIRE.I + P.m * P.h * P.h; this.all = this.K + P.I; this.G = WIRE.G * (1 + P.m * P.h);
    this.mom = 0; this.status = 'go';
  }
  get bird() { const B = this.L.bird; return B ? B.find(b => this.t > b.t && this.t < b.t + b.len) : null; }
  press(d) { this.pad = d; }
  step(dt = STEP) {
    if (this.status !== 'go') return;
    const P = this.pole, L = this.L, s = this.seed, gust = (L.gust || 0) * (L.endless ? 1 + (this.x / 9) ** 1.3 : 1), t = this.t;
    this.wind = gust * clamp(t / 3, 0, 1) * (Math.sin(t * .9 + s * 2.1) + .8 * Math.sin(t * 1.7 + s * 4.7) + .5 * Math.sin(t * .37 + s)) / 1.6;
    const B = this.bird, tip = B ? B.w * B.side * P.half * Math.cos((this.a + this.b) * RAD) : 0;
    this.mom += (this.G * Math.sin(this.a * RAD) / RAD + this.wind + tip - this.w * (P.drag || DRAG)) * dt;
    this.u = toward(this.u, this.pad * P.rate, 900 * dt);
    const next = this.b + this.u * dt; if (Math.abs(next) >= WIRE.max && next * this.u > 0) this.u = (Math.sign(next) * WIRE.max - this.b) / dt;
    this.w = (this.mom - P.I * this.u) / this.all; this.a += this.w * dt; this.b += this.u * dt; this.t += dt; this.x += (L.pace || 1) * dt * clamp(t, 0, 1);
    this.top = Math.max(this.top, Math.abs(this.a));
    if (Math.abs(this.a) > WIRE.fall) { this.status = 'lost'; this.why = 'fell'; }
    else if (this.x >= L.far) this.status = 'won';
  }
  stars() { const e = this.L.picks ? 9 : 0; return this.top <= 13 + e ? 3 : this.top <= 22 + e ? 2 : 1; }
}
export const make = (L, pole, seed) => L.kind === 'spin' ? new Spin(L) : L.kind === 'turn' ? new Turn(L) : new Wire(L, pole, seed);

/* ---------- A player that knows the trick. "Show me" and the tests use it. ---------- */
export function pilot(sim) {
  const L = sim.L;
  if (sim.kind === 'spin') {
    let done = -1;
    return () => {
      if (L.speed) { sim.hold = true; return; }
      const m = sim.mark; if (!m) { sim.hold = false; return; }
      const gap = m.a - sim.forecast(), need = m.abs ? gap : (gap % 360 + 360) % 360;
      if (done === sim.n || sim.t < .3) { sim.hold = false; return; }
      if (need < 2.5 || need > 352 && !m.abs) { sim.hold = false; done = sim.n; } else sim.hold = true;
    };
  }
  if (sim.kind === 'turn') {
    if (L.tool === 'wheel') return () => {
      const D = wrap(L.to - sim.ab), w = sim.wb, al = BODY.grip * BODY.wheel / (sim.If + sim.Ib + BODY.wheel), stop = w * Math.abs(w) / (2 * al) * 1.04, e = D - stop;
      sim.press(Math.abs(D) < 5 && Math.abs(w) < 5 ? 0 : Math.abs(e) < 3 && Math.abs(w) < 3 ? 0 : e > 0 ? -1 : 1);
    };
    if (L.tool === 'tail') return () => { sim.leg(0, 1); sim.leg(1, 1); if (sim.pb < 1) return; const D = L.to - sim.ab; sim.press(Math.abs(D) < 4 ? 0 : D > 0 ? -1 : 1); };
    if (L.push) { let done = false; return () => { const need = ((L.to - sim.forecast()) % 360 + 360) % 360; if (need < 3 || need > 350) done = true; const v = done ? 0 : 1; sim.leg(0, v); sim.leg(1, v); }; }
    let phase = 0, amp = 0, dir = 1;
    return () => {
      const c = (BODY.out - BODY.in) / (BODY.out + BODY.in), D = wrap(L.to - (sim.af + sim.ab) / 2), set = (f, b) => { sim.leg(0, f); sim.leg(1, b); return sim.pf === f && sim.pb === b; };
      if (phase === 0) { sim.press(0); if (Math.abs(D) < 5) return; dir = Math.abs(D) > 174 ? 1 : Math.sign(D); amp = Math.min(BODY.max - 1, Math.abs(D) / c); phase = 1; }
      if (phase === 1) { if (!set(1, 0)) return; sim.press(dir); if (sim.twist * dir >= amp - 6) { sim.press(0); phase = 2; } }
      else if (phase === 2) { if (!set(0, 1)) return; sim.press(-dir); if (sim.twist * dir <= 7) { sim.press(0); phase = 3; } }
      else if (Math.abs(sim.u) < 1) phase = 0;
    };
  }
  const k = sim.pole.I / sim.all, lam = Math.sqrt(Math.abs(sim.G) / sim.all);
  return () => {
    if (sim.G < 0) { sim.press(0); return; }
    const q = sim.a + k * sim.b, dq = sim.mom / sim.all, B = sim.bird, tip = B ? B.w * B.side * sim.pole.half / (sim.G * RAD) * RAD : 0;
    const s = q + dq / lam + tip, want = clamp(1.9 * s / k, -WIRE.max, WIRE.max), e = want - sim.b;
    sim.press(Math.abs(e) < (sim.pad ? 3 : 7) ? 0 : Math.sign(e));
  };
}
