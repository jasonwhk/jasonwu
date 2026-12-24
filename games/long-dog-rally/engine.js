/* The rally itself, without any drawing. The court is 10 wide and 17 long. Side 0 plays at the bottom, side 1 at the top. */
export const W = 10, H = 17, LINE = [14.8, 2.2], R = .32, HALF = .45, STEP = 1 / 240, GOAL = 5, MAXV = 25;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TILT = 58 * Math.PI / 180;

/* v: top speed, err: how far off its guess is, slow: reaction time, aim: 1 plays away from you, 0 just gets it back */
export const RIVALS = [
  { id: 'doris', len: 2.7, v: 5, err: 1.3, slow: .36, aim: 0, serve: 7.5, inch: true },
  { id: 'bruno', len: 2.6, v: 7, err: 1, slow: .28, aim: .2, serve: 8.5, sleepy: true, treats: true },
  { id: 'zip', len: 1.75, v: 19, err: .72, slow: .16, aim: .3, serve: 10, spring: true, treats: true },
  { id: 'snapp', len: 3.1, v: 8.5, err: 1.1, slow: .22, aim: .6, serve: 9, gulp: true, treats: true },
  { id: 'slim', len: 2.7, v: 11, err: .95, slow: .18, aim: .4, serve: 10, swerve: 7.5, treats: true },
  { id: 'loaf', len: 2.6, v: 11, err: 1.02, slow: .2, aim: .7, serve: 9, dark: true },
  { id: 'frieda', len: 2.7, v: 14, err: .86, slow: .12, aim: .9, serve: 10.5, grows: .3, treats: true },
];

/* Where a ball will cross a line, bouncing off the side walls and following its curve */
export function predict(b, y) {
  let x = b.x, py = b.y, vx = b.vx, c = b.c || 0; if (!b.vy || (y - py) * b.vy < 0) return x;
  const dt = 1 / 60; for (let i = 0; i < 600; i++) { vx += c * dt; x += vx * dt; py += b.vy * dt; if (x < R) { x = 2 * R - x; vx = Math.abs(vx); c = -c; } if (x > W - R) { x = 2 * (W - R) - x; vx = -Math.abs(vx); c = -c; } if ((py - y) * b.vy > 0) break; }
  return x;
}

export class Match {
  constructor({ rival = null, extra = 0, goal = GOAL, rnd = Math.random, serve = 10 } = {}) {
    this.rival = rival; this.goal = goal; this.rnd = rnd; this.base = rival?.serve || serve; this.treats = rival ? !!rival.treats : true;
    const side = (len, v) => ({ x: W / 2, v: 0, want: W / 2, len, base: len, top: v, score: 0, long: 0, nap: 0, hold: null });
    this.p = [side(2.6 + extra, 60), side(rival?.len || 2.6, rival?.v || 60)];
    this.balls = []; this.treat = null; this.treatT = 3; this.hits = 0; this.best = 0; this.t = 0; this.over = null; this.events = []; this.acc = 0; this.brain = { at: W / 2, wait: 0, ball: null }; this.toward = 0; this.serve();
  }
  serve() { this.state = 'serve'; this.wait = 1.25; this.hits = 0; this.treat = null; this.treatT = 3; this.p[1].nap = 0; this.p[1].hold = null; const dir = this.toward ? -1 : 1, a = (this.rnd() - .5) * .9; this.balls = [{ x: W / 2, y: H / 2, vx: Math.sin(a) * this.base, vy: Math.cos(a) * this.base * dir, s: this.base, by: -1, c: 0, from: H / 2, spin: 0 }]; this.think(this.balls[0]); }
  say(type, o = {}) { this.events.push({ type, ...o }); }
  tick(dt) { this.acc += Math.min(dt, .1); while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP); } }

  step(dt) {
    if (this.over !== null) return; this.t += dt;
    if (this.rival) this.play(dt);
    for (let i = 0; i < 2; i++) {
      const p = this.p[i]; if (p.long > 0) p.long -= dt;
      const goal = (p.base + (i && this.rival?.grows ? this.rival.grows * this.p[0].score : 0)) * (p.long > 0 ? 1.45 : 1); p.len += clamp(goal - p.len, -3 * dt, 3 * dt);
      const was = p.x, d = p.want - p.x; p.x = clamp(p.x + clamp(d, -p.top * dt, p.top * dt), p.len / 2, W - p.len / 2); p.v += ((p.x - was) / dt - p.v) * Math.min(1, dt * 18);
    }
    if (this.state === 'serve') { if ((this.wait -= dt) <= 0) { this.state = 'rally'; this.say('serve'); } return; }
    for (const b of [...this.balls]) this.move(b, dt);
    if (!this.balls.length && this.over === null) { this.serve(); return; }
    if (this.treats && this.over === null) this.snack(dt);
  }

  move(b, dt) {
    if (b.held) return; const y0 = b.y; b.vx += b.c * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin += b.vx * dt;
    if (b.x < R || b.x > W - R) { const left = b.x < R; b.x = left ? 2 * R - b.x : 2 * (W - R) - b.x; b.vx = Math.abs(b.vx) * (left ? 1 : -1); b.c = -b.c; this.say('wall', { x: left ? 0 : W, y: b.y }); }
    const i = b.vy > 0 ? 0 : 1, s = i ? -1 : 1, p = this.p[i], face = LINE[i] - s * (HALF + R), off = b.x - p.x;
    /* the front face, plus a little kindness: a late dog can still reach a ball that is level with its back */
    if ((b.y - face) * s >= 0 && (y0 - LINE[i]) * s < 0 && Math.abs(off) < p.len / 2 + R * .75) return this.hit(b, i, off);
    if (b.y > H + .7 || b.y < -.7) { this.balls.splice(this.balls.indexOf(b), 1); this.point(1 - i, b); }
  }

  hit(b, i, off) {
    const p = this.p[i], s = i ? -1 : 1, rel = clamp(off / (p.len / 2), -1, 1); this.hits++; this.best = Math.max(this.best, this.hits);
    b.y = LINE[i] - s * (HALF + R); b.by = i; b.c = 0; b.from = b.y; b.s = Math.min(MAXV, b.s * 1.045 + .12);
    let a = rel * TILT, fast = 1; const r = i ? this.rival : null;
    this.say('hit', { i, x: b.x, y: b.y, rel, s: b.s });
    if (r?.gulp && !p.hold) { a = Math.atan2(this.open() - p.x, LINE[0] - LINE[1]); b.held = true; p.hold = { b, a, t: .75 }; b.x = p.x; this.say('gulp'); return; }
    if (r?.swerve) b.c = r.swerve * (a > 0 ? -1 : 1) * (.7 + this.rnd() * .5);
    b.vx = Math.sin(a) * b.s * fast; b.vy = -s * Math.cos(a) * b.s * fast;
    if (i === 0 && this.rival) this.think(b);
    if (r?.sleepy && this.hits >= 6 && this.rnd() < .3) { p.nap = 1.9; this.say('nap'); }
  }
  /* A spot on the far side from the player */
  open() { const x = this.p[0].x; return clamp(x > W / 2 ? 1 + this.rnd() * 3 : 6 + this.rnd() * 3, .6, W - .6); }

  point(i, b) { const p = this.p[i]; p.score++; this.toward = 1 - i; this.say('point', { i, x: b.x, hits: this.hits }); if (p.score >= this.goal) { this.over = i; this.balls = []; this.treat = null; this.say('over', { i }); } }

  snack(dt) {
    if (!this.treat) { if (this.hits >= 3 && (this.treatT -= dt) <= 0) { this.treat = { k: this.rnd() < .6 || this.balls.length > 1 ? 'sausage' : 'ball', x: 1.5 + this.rnd() * 7, y: 7 + this.rnd() * 3, t: 0 }; this.say('treat'); } return; }
    const q = this.treat; q.t += dt; const b = this.balls.find(b => !b.held && b.by >= 0 && Math.hypot(b.x - q.x, b.y - q.y) < .62 + R); if (!b) return;
    this.treat = null; this.treatT = 6; this.say('yum', { k: q.k, i: b.by, x: q.x, y: q.y });
    if (q.k === 'sausage') this.p[b.by].long = 12; else { const n = { ...b, vx: Math.abs(b.vx) < 1.5 ? 4 : -b.vx, s: b.s, c: 0 }; this.balls.push(n); this.think(n); }
  }

  /* ---------- The rival ---------- */
  think(b) { const r = this.rival; if (!r) return; this.brain.wait = r.slow; this.brain.g = (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.15; b.g = this.brain.g; b.edge = (this.rnd() * 2 - 1) * .55; }
  play(dt) {
    const r = this.rival, p = this.p[1], br = this.brain;
    if (p.nap > 0) { p.nap -= dt; p.want = p.x; return; }
    if (p.hold) { const h = p.hold, b = h.b; p.want = p.x; h.t -= dt; b.x = clamp(p.x, R, W - R); if (h.t <= 0) { p.hold = null; b.held = false; const v = Math.min(MAXV, Math.max(11.5, b.s * 1.15)); b.vx = Math.sin(h.a) * v; b.vy = Math.cos(h.a) * v; this.say('spit', { x: b.x, y: b.y }); } return; }
    let b = null, soon = 9; for (const q of this.balls) if (q.vy < 0 && !q.held) { const t = (q.y - LINE[1]) / -q.vy; if (t > 0 && t < soon) { soon = t; b = q; } }
    let goal = W / 2 + (p.x - W / 2) * .5, top = r.v;
    if (b && this.state === 'rally') { if ((br.wait -= dt) > 0) return; const blur = r.err * Math.pow(b.s / 10, 1.35), away = (this.p[0].x > W / 2 ? 1 : -1) * p.len * .36; goal = predict(b, LINE[1]) + (b.g || 0) * blur + (b.edge || 0) * p.len / 2 * (1 - r.aim) + away * r.aim; } else top *= .5;
    if (r.inch) top *= 1 + Math.sin(this.t * 9);
    if (r.spring) { br.v = (br.v || 0) + ((goal - p.x) * 130 - (br.v || 0) * 11) * dt; br.v = clamp(br.v, -top, top); p.top = 99; p.want = p.x + br.v * dt; if (p.x <= p.len / 2 + .001 || p.x >= W - p.len / 2 - .001) br.v *= .9; return; }
    p.top = top; p.want = goal;
  }
}
