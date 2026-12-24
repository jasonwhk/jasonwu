/* Everything that swings, wobbles or shakes. No drawing in here, so test.mjs can run it in Node.
   Lengths are in metres, angles in radians, time in seconds. */
export const STEP = 1 / 240, G = 9.81, RAD = Math.PI / 180, GLIDE = .6;
const TAU = Math.PI * 2;
export const period = L => TAU * Math.sqrt(L / G);

/* How high a pendulum would still swing with the energy it has now */
export function reach(b) {
  if (b.k) return Math.hypot(b.x, b.w / Math.sqrt(b.k * b.springs / b.m));
  const c = 1 - Math.cos(b.x) + b.w * b.w * b.L / (2 * G); return c >= 2 ? Math.PI : Math.acos(1 - c);
}

export function make(L, dial = {}, caps = []) {
  const s = { L, t: 0, status: 'play', used: 0, rest: 0, calm: 0, hits: 0, events: [] };
  const end = (status, why, b) => { if (s.status === 'play') { s.status = status; s.why = why; s.by = b; } };

  if (L.kind === 'hum') {
    s.f = L.from ?? L.range[0]; s.want = s.f; s.on = false;
    s.b = L.b.map((q, i) => ({ ...q, re: 0, im: 0, a: 0, ph: 0, cap: caps.includes(i), broken: false }));
    s.step = () => {
      if (s.status !== 'play') { for (const b of s.b) { b.a *= .985; b.re *= .985; b.im *= .985; b.ph += STEP * (L.real ? b.f * TAU : 26); } return; }
      s.t += STEP; const top = (L.range[1] - L.range[0]) * GLIDE * STEP;
      s.f += Math.max(-top, Math.min(top, s.want - s.f));
      const sing = s.on || (L.legato && s.used > 0); if (sing) s.used += STEP; s.sing = sing;
      for (const b of s.b) {
        if (b.broken) continue;
        // The wobble as seen by someone who turns along with the song: it grows in step, and drifts out of step if the pitch is off
        const own = TAU * b.hw / L.slow, g = own * (b.cap ? 7 : 1), d = TAU * (b.f - s.f) / L.slow, F = sing ? own / b.need : 0;
        const e = Math.exp(-g * STEP), c = Math.cos(d * STEP), z = Math.sin(d * STEP), re = b.re + F * STEP, im = b.im;
        b.re = (re * c - im * z) * e; b.im = (re * z + im * c) * e; b.a = Math.hypot(b.re, b.im); b.ph += STEP * (L.real ? (sing ? s.f : b.f) * TAU : 26);
        if (b.a >= 1) { b.broken = true; s.events.push({ type: 'break', b }); if (b.keep) end('lost', 'keep', b); else if (s.b.every(q => q.keep || q.broken)) end('won'); }
      }
      if (s.used >= L.breath) end('lost', 'breath');
    };
    s.stars = () => s.used <= L.par ? 3 : s.used <= L.par * 1.7 ? 2 : 1;
    return s;
  }

  if (L.kind === 'pump') {
    s.low = false; s.pumps = 0; const b = { L: L.up, x: L.a0 * RAD, w: 0, z: L.z, goal: L.goal, v: 0 }; s.b = [b];
    s.crouch = v => { if (v !== s.low) { s.low = v; if (!v) s.pumps++; } };
    s.step = () => {
      s.t += STEP; if (s.status !== 'play') { b.w *= .999; }
      const to = s.low ? L.down : L.up, v = Math.max(-1.1, Math.min(1.1, (to - b.L) * 14));
      b.w += (-G / b.L * Math.sin(b.x) - 2 * v / b.L * b.w - 2 * b.z * Math.sqrt(G / b.L) * b.w) * STEP; b.L += v * STEP; b.x += b.w * STEP;
      if (Math.abs(b.x) >= L.goal * RAD) end('won');
    };
    s.stars = () => s.t <= L.par ? 3 : s.t <= L.par * 1.6 ? 2 : 1;
    return s;
  }

  if (L.kind === 'storm') {
    const w0 = TAU * L.f, p = { L: dial.L ?? L.dials[0].at, x: 0, w: 0 }; s.house = { x: 0, v: 0, max: 0 }; s.b = [p];
    s.step = () => {
      s.t += STEP; const h = s.house, blow = s.status === 'won' ? 0 : Math.min(1, s.t / 3) * L.wind;
      const T = G * Math.sin(p.x) + 2 * L.z2 * Math.sqrt(G * p.L) * p.w; // what the hanging ball pulls back with
      const a = (blow * Math.sin(w0 * s.t) - w0 * w0 * h.x - 2 * L.z * w0 * h.v + L.mu * T) / 1;
      h.v += a * STEP; h.x += h.v * STEP; p.w += (-T - a * Math.cos(p.x)) / p.L * STEP; p.x += p.w * STEP;
      if (s.t > 2) h.max = Math.max(h.max, Math.abs(h.x));
      if (Math.abs(h.x) > L.limit) end('lost', 'sway'); if (s.t > L.T) end('won');
    };
    s.stars = tries => tries <= 1 ? 3 : tries === 2 ? 2 : 1;
    return s;
  }

  /* Swinging lamps, bells and boots */
  const rand = L.endless ? (() => { let n = L.seed || 1 + Math.floor(Math.random() * 1e6); return () => (n = n * 16807 % 2147483647) / 2147483647; })() : null;
  s.b = L.b.map((q, i) => ({ z: .008, kick: .3, m: 1, springs: 1, w: 0, amp: 0, ...q, x: (q.a0 || 0) * RAD }));
  for (const d of L.dials || []) s.b[d.of || 0][d.key] = dial[d.key] ?? d.at;
  if (rand) s.b[0].L = .9;
  s.shift = 0;
  s.puff = () => {
    if (s.status !== 'play' || s.rest > 0 || L.puffs && s.used >= L.puffs) return false;
    s.rest = L.rest || .4; s.used++;
    for (const b of s.b) if (b.kick) { const e = reach(b); b.w += b.kick / b.L; b.gain = reach(b) - e; b.gainT = s.t; }
    return true;
  };
  s.step = () => {
    s.t += STEP; s.rest = Math.max(0, s.rest - STEP);
    let base = 0; if (L.drive && s.status === 'play') { const w = TAU * L.drive.f, r = Math.min(1, s.t / 1.5); base = L.drive.A * r * Math.sin(w * s.t); s.shift = -base / (w * w); }
    const pull = L.link && s.b.length === 2 ? L.link * (s.b[1].x - s.b[0].x) : 0;
    s.b.forEach((b, i) => {
      let a;
      if (b.k) { const w0 = Math.sqrt(b.k * b.springs / b.m); a = -w0 * w0 * b.x - 2 * b.z * w0 * b.w + base; }
      else a = -G / b.L * Math.sin(b.x) - 2 * b.z * Math.sqrt(G / b.L) * b.w - base / b.L * Math.cos(b.x) + (i ? -pull : pull);
      b.w += a * STEP; b.x += b.w * STEP; b.amp = reach(b);
      const lim = b.k ? b.goal : (b.goal ?? b.keep) * RAD;
      if (b.goal && !b.hit && b.x >= lim) {
        s.hits++; s.events.push({ type: 'hit', b, L: b.L });
        if (rand) { b.L = .35 + Math.round(rand() * 30) * .05; b.x = b.w = 0; b.gainT = -9; }
        else { b.hit = true; b.w *= -.4; if (s.b.every(q => q.hit || !q.goal)) end('won'); }
      }
      if (b.keep && b.x >= lim && s.status === 'play') { s.events.push({ type: 'cat', b }); b.w *= -.4; end('lost', 'cat', b); }
    });
    if (L.quiet && s.status === 'play') { if (s.b[0].amp < L.quiet * RAD) { if ((s.calm += STEP) > 1.6) end('won'); } else s.calm = 0; }
    if (L.puffs && s.used >= L.puffs && s.status === 'play') { s.after = (s.after || 0) + STEP; if (s.after > 14) end('lost', 'puffs'); }
    if (L.T && s.t > L.T) end(rand ? 'over' : 'lost', 'time');
  };
  s.stars = tries => L.dials && !L.puffs ? (tries <= 1 ? 3 : tries === 2 ? 2 : 1) : s.used <= L.par ? 3 : s.used <= L.par * 1.6 ? 2 : 1;
  return s;
}

/* Plays a level the way the hint tells you to. "Show me" and test.mjs use it. */
export function pilot(s) {
  const L = s.L;
  if (L.kind === 'hum') {
    const goals = s.b.filter(b => !b.keep); let wait = .5;
    return () => { const g = goals.find(b => !b.broken); if (!g) return; s.want = g.f; if (!L.legato && Math.abs(s.f - g.f) > 1e-6 * g.f && !s.on) s.f = g.f; if (s.f !== g.f && !L.legato) { s.on = false; s.f = g.f; } if ((wait -= STEP) < 0) s.on = true; };
  }
  if (L.kind === 'pump') { const b = s.b[0]; return () => { const right = b.x * b.w; s.crouch(right > 0 ? false : true); }; }
  if (L.kind === 'storm' || !L.puff) return () => {};
  return () => {
    if (s.rest > 0) return; const b = s.b.find(q => q.goal && !q.hit && q.kick) || s.b[0], want = L.quiet ? -1 : 1;
    if (L.quiet && b.amp < L.quiet * RAD) return;
    const near = Math.abs(b.x) < .12 * b.amp + .004, first = b.amp < .02;
    if (!(L.quiet ? near && b.w < 0 : first || near && b.w > 0)) return;
    if (s.b.some(q => q.keep && q.w > .1 && q.amp > .6 * q.keep * RAD)) return;
    s.puff(want);
  };
}
