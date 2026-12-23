'use strict';
/* The physics. Units: planet radius = 1, planet GM = 1, so surface gravity is 1 g,
   speed 1 is 7.905 km/s and time 1 is 13.45 minutes, as for the real Earth.
   The drawn path is the truth: the ship plays back the same samples the player sees. */
const Orbit = (() => {
  const TAU = Math.PI * 2, KMS = 7.905, KM = 6371, HOUR = 13.446 / 60;
  const MOON = { mu: .0123, R: .273 };
  const AIR = 1.12, H = .018, DRAG = 4, DAY = TAU * 6.611 ** 1.5;
  const wrap = a => a - TAU * Math.round(a / TAU);
  const moonAt = (L, t) => {
    const r = L.moon.r, w = r ** -1.5, a = L.moon.a + w * t, x = r * Math.cos(a), y = r * Math.sin(a);
    return { x, y, vx: -w * y, vy: w * x, a, soi: r * MOON.mu ** .4 };
  };
  const chute = s => Math.hypot(s.vx, s.vy) < .35 && Math.hypot(s.x, s.y) < 1.06; // opens low and slow
  const drag = s => {
    const r = Math.hypot(s.x, s.y);
    if (r > AIR) return 0;
    return DRAG * (chute(s) ? 40 : 1) * Math.exp((1 - r) / H);
  };
  function acc(L, t, x, y, vx, vy, open) {
    const r2 = x * x + y * y, r = Math.sqrt(r2), g = -1 / (r2 * r);
    let ax = g * x, ay = g * y;
    if (L.moon) {
      const m = moonAt(L, t), dx = x - m.x, dy = y - m.y, d2 = dx * dx + dy * dy, q = -MOON.mu / (d2 * Math.sqrt(d2));
      ax += q * dx; ay += q * dy;
    }
    if (L.air && r < AIR) {
      const q = -DRAG * (open ? 40 : 1) * Math.exp((1 - r) / H) * Math.hypot(vx, vy);
      ax += q * vx; ay += q * vy;
    }
    return [ax, ay];
  }
  function rk4(L, s, h) {
    const { t, x, y, vx, vy } = s, open = L.air && chute(s);
    const a = acc(L, t, x, y, vx, vy, open), k = h / 2;
    const bx = vx + k * a[0], by = vy + k * a[1], b = acc(L, t + k, x + k * vx, y + k * vy, bx, by, open);
    const cx = vx + k * b[0], cy = vy + k * b[1], c = acc(L, t + k, x + k * bx, y + k * by, cx, cy, open);
    const dx = vx + h * c[0], dy = vy + h * c[1], d = acc(L, t + h, x + h * cx, y + h * cy, dx, dy, open);
    return { t: t + h, x: x + h / 6 * (vx + 2 * bx + 2 * cx + dx), y: y + h / 6 * (vy + 2 * by + 2 * cy + dy),
      vx: vx + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), vy: vy + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]) };
  }
  function stepSize(L, s) {
    const r = Math.hypot(s.x, s.y);
    let h = .014 * r ** 1.5;
    if (L.moon) { const m = moonAt(L, s.t); h = Math.min(h, .014 * Math.hypot(s.x - m.x, s.y - m.y) ** 1.5 / Math.sqrt(MOON.mu)); }
    if (L.air && r < AIR + .05) h = Math.min(h, .012, .15 / (drag(s) * Math.hypot(s.vx, s.vy) + 1e-9));
    return h;
  }
  /* Shape of the orbit round a body of strength mu. w is the direction of the low point. */
  function shape(x, y, vx, vy, mu = 1) {
    const r = Math.hypot(x, y), v2 = vx * vx + vy * vy, E = v2 / 2 - mu / r, h = x * vy - y * vx;
    const ex = (vy * h) / mu - x / r, ey = (-vx * h) / mu - y / r, e = Math.hypot(ex, ey), a = -mu / (2 * E);
    return { E, h, e, a, w: Math.atan2(ey, ex), low: h * h / mu / (1 + e), high: E < 0 ? a * (1 + e) : Infinity, T: E < 0 ? TAU * Math.sqrt(a ** 3 / mu) : Infinity };
  }
  const circ = (r, deg) => { const a = deg * Math.PI / 180, v = r ** -.5; return { t: 0, x: r * Math.cos(a), y: r * Math.sin(a), vx: -v * Math.sin(a), vy: v * Math.cos(a) }; };

  class Sim {
    constructor(L) { this.L = L; this.reset(); }
    reset() {
      const L = this.L, S = L.start, a = (S.deg || 0) * Math.PI / 180;
      let s;
      if (S.moonR) {
        const m = moonAt(L, 0), v = Math.sqrt(MOON.mu / S.moonR);
        s = { t: 0, x: m.x + S.moonR * Math.cos(a), y: m.y + S.moonR * Math.sin(a), vx: m.vx - v * Math.sin(a), vy: m.vy + v * Math.cos(a) };
      } else {
        s = circ(S.r, S.deg || 0);
        const k = S.v == null ? 1 : S.v * Math.sqrt(S.r); s.vx *= k; s.vy *= k;
      }
      Object.assign(this, { s, used: 0, base: { t: -1, used: 0, net: 0 }, got: [], turn: 0, mturn: 0, behind: false, peak: 0, lastD: Infinity, status: 'fly', why: '', past: [] });
      this.plan();
    }
    moon(t = this.s.t) { return moonAt(this.L, t); }
    /* The body whose pull matters most here, which "forward" is measured against. */
    ref(s = this.s) {
      if (this.L.moon) { const m = moonAt(this.L, s.t); if (Math.hypot(s.x - m.x, s.y - m.y) < m.soi) return { ...m, moon: true, mu: MOON.mu }; }
      return { x: 0, y: 0, vx: 0, vy: 0, mu: 1, moon: false };
    }
    shape(s = this.s) { const b = this.ref(s); return shape(s.x - b.x, s.y - b.y, s.vx - b.vx, s.vy - b.vy, b.mu); }
    mate(t = this.s.t) { // the station, or the spot above the lighthouse
      const g = this.L.goal, a = g.deg * Math.PI / 180 + g.r ** -1.5 * t, v = g.r ** -.5;
      return { x: g.r * Math.cos(a), y: g.r * Math.sin(a), vx: -v * Math.sin(a), vy: v * Math.cos(a), a };
    }
    plan() {
      const L = this.L, G = L.goal, out = [this.s]; let s = this.s, turn = 0, end = '';
      const plain = !L.moon && !L.air, laps = G.kind === 'meet' ? 6 : plain ? 1 : 99, until = s.t + (L.look || 1e4), far = L.far || 40;
      this.lapEnd = 0;
      let meet = null;
      for (let i = 0; i < 9000; i++) {
        const n = rk4(L, s, stepSize(L, s)), r = Math.hypot(n.x, n.y);
        turn += wrap(Math.atan2(n.y, n.x) - Math.atan2(s.y, s.x));
        out.push(n); s = n;
        if (!this.lapEnd && turn >= TAU) this.lapEnd = i + 1;
        if (G.kind === 'meet') {
          const m = this.mate(n.t), d = Math.hypot(n.x - m.x, n.y - m.y);
          if (meet && meet.d < G.d * .6 && d > meet.d + .01) meet.fixed = true;
          if (!meet || !meet.fixed && d < meet.d - .002) meet = { d, i: i + 1, s: n, m, laps: turn / TAU };
        }
        if (r <= 1) { end = 'ground'; break; }
        if (L.moon) { const m = moonAt(L, n.t); if (Math.hypot(n.x - m.x, n.y - m.y) <= MOON.R) { end = 'moon'; break; } }
        if (r > far) { end = 'away'; break; }
        if (turn >= laps * TAU || n.t > until) break;
      }
      this.path = out; this.end = end; this.i = 0; this.meet = meet;
    }
    save() { const { s, used, base, got, turn, mturn, behind, peak, lastD } = this; return { s, used, base, got: [...got], turn, mturn, behind, peak, lastD }; }
    mark() { const p = this.past.at(-1); if (!p || p.s.t !== this.s.t) this.past.push(this.save()); }
    restore(p) { Object.assign(this, p, { got: [...p.got], status: 'fly', why: '' }); this.plan(); }
    undo() { const p = this.past.pop(); if (!p) return false; this.restore(p); return true; }
    burn(dv) {
      if (this.status !== 'fly') return 0;
      const s = this.s, b = this.ref();
      if (this.base.t !== s.t) this.base = { t: s.t, used: this.used, net: 0 };
      const { net, used } = this.base, max = this.L.fuel - used; // trimming one burn back and forth costs only its net size
      let ux = s.vx - b.vx, uy = s.vy - b.vy; const v = Math.hypot(ux, uy);
      if (v < 1e-6) { const r = Math.hypot(s.x, s.y); ux = -s.y / r; uy = s.x / r; } else { ux /= v; uy /= v; }
      dv = Math.max(-max, Math.min(max, net + dv)) - net;
      if (dv < 0) dv = Math.max(dv, -v * .98);
      this.s = { ...s, vx: s.vx + ux * dv, vy: s.vy + uy * dv };
      this.base = { t: s.t, used, net: net + dv }; this.used = used + Math.abs(net + dv); this.plan();
      return dv;
    }
    /* What happens if nobody touches the engine again: a copy flown to the end of the drawn path. */
    forecast() {
      const f = Object.assign(Object.create(Sim.prototype), this, { got: [...this.got], past: [] });
      if (f.path.length > 1) f.advance(f.path.at(-1).t - f.s.t + 1e-9);
      return f;
    }
    settle() { if (this.status === 'fly') this.check(this.s, this.s); } // after a burn
    win() { this.status = 'won'; }
    lose(why) { this.status = 'lost'; this.why = why; }
    check(s, p) {
      const L = this.L, G = L.goal, r = Math.hypot(s.x, s.y), v = Math.hypot(s.vx, s.vy);
      this.turn += wrap(Math.atan2(s.y, s.x) - Math.atan2(p.y, p.x));
      if (L.air) this.peak = Math.max(this.peak, drag(s) * v * v);
      let m, d = Infinity;
      if (L.moon) {
        m = moonAt(L, s.t); d = Math.hypot(s.x - m.x, s.y - m.y);
        const o = moonAt(L, p.t);
        if (d < m.soi) this.mturn += wrap(Math.atan2(s.y - m.y, s.x - m.x) - Math.atan2(p.y - o.y, p.x - o.x)); else this.mturn = 0;
        if (d < m.soi && r > L.moon.r + MOON.R) this.behind = true;
        if (d <= MOON.R) return this.lose('moon');
      }
      const k = G.kind;
      if (k === 'lap' && this.turn >= TAU) this.win();
      if (k === 'stars') { G.at.forEach(([R, deg], i) => { const a = deg * Math.PI / 180; if (!this.got.includes(i) && Math.hypot(s.x - R * Math.cos(a), s.y - R * Math.sin(a)) < G.d) this.got.push(i); }); if (this.got.length === G.at.length) this.win(); }
      if (k === 'ring') { const o = this.shape(s); if (this.ringOK(o)) this.win(); }
      if (k === 'speed' && v >= G.v) this.win();
      if (k === 'meet') { const q = this.mate(s.t); if (Math.hypot(s.x - q.x, s.y - q.y) < G.d && Math.hypot(s.vx - q.vx, s.vy - q.vy) < G.dv) this.win(); }
      if (k === 'reach' && r > G.r) this.win();
      if (k === 'escape' && r > G.r && v * v / 2 > 1 / r) this.win();
      if (k === 'flyby' && d > this.lastD && this.lastD < G.d) this.win();
      if (k === 'moonlap' && Math.abs(this.mturn) >= TAU && this.shape(s).E < 0) this.win();
      if (k === 'return' && this.behind && r < G.r) this.win();
      if (k === 'home' && r < AIR) shape(s.x, s.y, s.vx, s.vy).low > 1.015 ? this.win() : this.lose('steep');
      this.lastD = d;
      if (this.status !== 'fly') return;
      if (this.peak > 3.5) return this.lose('steep');
      if (r <= 1) {
        if (k === 'land') return Math.abs(wrap(Math.atan2(s.y, s.x) - G.deg * Math.PI / 180)) * 180 / Math.PI < G.tol ? this.win() : this.lose('place');
        return this.lose('ground');
      }
      if (r > (L.far || 40)) this.lose('away');
    }
    ringOK(o) {
      const G = this.L.goal, ok = Math.abs(o.low - G.low) < G.tol && Math.abs(o.high - G.high) < G.tol && o.h > 0;
      return ok && (G.high - G.low < .1 || Math.abs(wrap(o.w - G.deg * Math.PI / 180)) < .14);
    }
    advance(dt) {
      const T = this.s.t + dt;
      while (this.status === 'fly') {
        if (this.i >= this.path.length - 1) { this.s = this.path[this.i]; this.plan(); }
        const n = this.path[this.i + 1];
        if (n.t > T) { const b = this.path[this.i]; this.s = T > b.t ? rk4(this.L, b, T - b.t) : b; return; }
        const p = this.path[this.i]; this.i++; this.s = n; this.check(n, p);
      }
    }
  }
  return { Sim, shape, chute, moonAt, drag, wrap, MOON, AIR, DAY, TAU, KMS, KM, HOUR };
})();
if (typeof module !== 'undefined') module.exports = Orbit;
