/* Sliding and bumping without friction. Lengths are in ring widths, a puffin weighs 1.
   Bumps between rings are perfectly elastic. A hugger sticks to whatever it touches. */
export const KIND = { p: { m: 1, r: .5 }, s: { m: 3, r: .72 }, w: { m: 9, r: 1.04 }, b: { m: 3, r: .6 } };
export const STEP = 1 / 480, W = 10, H = 12;
const EPS = 1e-9, hyp = Math.hypot;

export function onIce(ice, x, y) {
  return ice.some(([X, Y, w, h, r = 1]) => { const dx = Math.max(X + r - x, 0, x - X - w + r), dy = Math.max(Y + r - y, 0, y - Y - h + r); return dx * dx + dy * dy <= r * r; });
}

export class Sim {
  constructor(L) {
    this.L = L; this.t = 0; this.since = 0; this.status = 'go'; this.why = ''; this.used = 0; this.events = []; this.fish = false; this.still = 0;
    this.earth = [0, 0]; this.gone = [];
    this.balls = L.balls.map((b, i) => ({ ...b, ...KIND[b.k], i, left: b.load || 0, state: 'on' }));
    this.bodies = this.balls.map(b => this.body(b, b.v || [0, 0]));
    this.flings = L.flings ?? this.balls.reduce((n, b) => n + (b.sling ? 1 : 0) + (b.load || 0), 0);
  }
  body(b, v) { const m = b.m + (b.left || 0) * KIND.b.m, o = { x: b.x, y: b.y, vx: v[0], vy: v[1], w: 0, a: 0, m, I: m * b.r * b.r / 2, parts: [b], air: false }; b.body = o; b.ox = b.oy = 0; return o; }
  ready(b) { return this.status === 'go' && b.state === 'on' && this.used < this.flings && (b.left > 0 || (b.sling && !b.flung && b.body.parts.length === 1 && hyp(b.body.vx, b.body.vy) < .02)); }
  get loose() { return this.balls.filter(b => this.ready(b)); }

  /* Slings hang on posts in the ice. A carrier has no post, so its throw kicks it backwards. */
  fling(i, v, deg) {
    const b = this.balls[i]; if (!this.ready(b)) return false;
    const c = Math.cos(deg * Math.PI / 180) * v, s = Math.sin(deg * Math.PI / 180) * v, o = b.body; this.used++; this.since = 0;
    if (b.left > 0) {
      const m = KIND.b.m, n = o.m - m, d = b.r + KIND.b.r + .02; b.left--;
      const q = { k: 'b', ...KIND.b, i: this.balls.length, x: b.x + c / v * d, y: b.y + s / v * d, state: 'on' }; this.balls.push(q); this.bodies.push(this.body(q, [o.vx + c, o.vy + s]));
      o.vx -= m * c / n; o.vy -= m * s / n; o.m = n; o.I = n * b.r * b.r / 2; this.events.push({ type: 'throw', b, x: b.x, y: b.y });
    } else { b.flung = true; o.vx = c; o.vy = s; this.events.push({ type: 'fling', b, x: b.x, y: b.y, v }); }
    return true;
  }
  place(o) { const c = Math.cos(o.a), s = Math.sin(o.a); for (const b of o.parts) { b.x = o.x + b.ox * c - b.oy * s; b.y = o.y + b.ox * s + b.oy * c; } }
  move(o, dt) { o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt; this.place(o); }
  drop(o, state, x, y) {
    for (const b of o.parts) { b.state = state; b.at = this.t; b.vx = o.vx; b.vy = o.vy; } this.gone.push({ m: o.m, k: o.parts.reduce((a, b) => b.m > a.m ? b : a).k, p: [o.m * o.vx, o.m * o.vy] });
    this.bodies.splice(this.bodies.indexOf(o), 1); this.events.push({ type: state, o, x, y, m: o.m });
  }
  merge(A, B) {
    const m = A.m + B.m, x = (A.x * A.m + B.x * B.m) / m, y = (A.y * A.m + B.y * B.m) / m, vx = (A.vx * A.m + B.vx * B.m) / m, vy = (A.vy * A.m + B.vy * B.m) / m; let I = 0, L = 0;
    for (const o of [A, B]) { const dx = o.x - x, dy = o.y - y; I += o.I + o.m * (dx * dx + dy * dy); L += o.I * o.w + o.m * (dx * (o.vy - vy) - dy * (o.vx - vx)); }
    A.parts.push(...B.parts); Object.assign(A, { x, y, vx, vy, m, I, w: Math.abs(L) < 1e-9 ? 0 : L / I, a: 0 });
    for (const b of A.parts) { b.body = A; b.ox = b.x - x; b.oy = b.y - y; b.tilt = (b.tilt || 0) + (b.lastA || 0); b.lastA = 0; } this.bodies.splice(this.bodies.indexOf(B), 1);
  }
  touch(a, b) {
    const A = a.body, B = b.body, dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 > R * R + EPS) return false;
    const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d, ax = a.x + nx * a.r - A.x, ay = a.y + ny * a.r - A.y, bx = b.x - nx * b.r - B.x, by = b.y - ny * b.r - B.y;
    const vn = (A.vx - A.w * ay - B.vx + B.w * by) * nx + (A.vy + A.w * ax - B.vy - B.w * bx) * ny; if (vn < 1e-7) return false;
    const back = Math.min(STEP, Math.max(0, (R - d) / vn)); if (back > 1e-12) { this.move(A, -back); this.move(B, -back); }
    const hx = (a.x * b.r + b.x * a.r) / R, hy = (a.y * b.r + b.y * a.r) / R, hug = a.hug || b.hug;
    if (hug) { this.keepAngles(A); this.keepAngles(B); this.merge(A, B); if (back > 1e-12) this.move(A, back); }
    else {
      const e = b.x - a.x, f = b.y - a.y, g = hyp(e, f), ux = e / g, uy = f / g, ra = (a.x - A.x) * uy - (a.y - A.y) * ux, rb = (b.x - B.x) * uy - (b.y - B.y) * ux;
      const cn = (A.vx - B.vx) * ux + (A.vy - B.vy) * uy + A.w * ra - B.w * rb, j = 2 * cn / (1 / A.m + 1 / B.m + ra * ra / A.I + rb * rb / B.I);
      A.vx -= j * ux / A.m; A.vy -= j * uy / A.m; A.w -= j * ra / A.I; B.vx += j * ux / B.m; B.vy += j * uy / B.m; B.w += j * rb / B.I;
      if (back > 1e-12) { this.move(A, back); this.move(B, back); }
    }
    this.events.push({ type: hug ? 'hug' : 'hit', a, b, x: hx, y: hy, v: vn }); return true;
  }
  keepAngles(o) { for (const b of o.parts) b.lastA = o.a; }
  wall(b, [x1, y1, x2, y2]) {
    const o = b.body, L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = Math.max(0, Math.min(1, ((b.x - x1) * (x2 - x1) + (b.y - y1) * (y2 - y1)) / L2)), dx = x1 + t * (x2 - x1) - b.x, dy = y1 + t * (y2 - y1) - b.y, d = hyp(dx, dy); if (d > b.r + .2) return;
    const nx = dx / d, ny = dy / d, rn = (b.x - o.x) * ny - (b.y - o.y) * nx, vn = o.vx * nx + o.vy * ny + o.w * rn; if (vn < 1e-7) return;
    const j = 2 * vn / (1 / o.m + rn * rn / o.I); o.vx -= j * nx / o.m; o.vy -= j * ny / o.m; o.w -= j * rn / o.I; this.earth[0] += j * nx; this.earth[1] += j * ny; this.events.push({ type: 'wall', b, x: b.x + dx, y: b.y + dy, v: vn });
  }
  step(dt = STEP, after) {
    if (this.status !== 'go' && !after) return; const L = this.L; this.t += dt; this.since += dt;
    for (const o of this.bodies) this.move(o, dt);
    for (let pass = 0, hit = true; hit && pass < 24; pass++) { hit = false; for (let i = 0; i < this.balls.length; i++) { const a = this.balls[i]; if (a.state !== 'on' || a.body.air) continue; for (let j = i + 1; j < this.balls.length; j++) { const b = this.balls[j]; if (b.state === 'on' && a.body !== b.body && !b.body.air && this.touch(a, b)) hit = true; } } }
    if (L.walls) for (const b of this.balls) if (b.state === 'on') for (const w of L.walls) this.wall(b, w);
    for (const o of [...this.bodies]) {
      const speed = hyp(o.vx, o.vy);
      const c = (L.cracks || []).find(([x, y, w, h]) => o.x > x && o.x < x + w && o.y > y && o.y < y + h);
      if (c) { if (!o.air) { if (speed < c[4] - 1e-6) { o.slow = speed; this.drop(o, 'splash', o.x, o.y); continue; } o.air = true; this.events.push({ type: 'jump', o, x: o.x, y: o.y }); } } else o.air = false;
      if (o.air) continue;
      const tub = (L.tubs || []).find(([x, y, r = 1]) => o.parts.some(b => hyp(b.x - x, b.y - y) < r * .92)); if (tub) { for (const b of o.parts) b.tub = tub; this.drop(o, 'tub', tub[0], tub[1]); continue; }
      if (!onIce(L.ice, o.x, o.y)) { this.drop(o, 'splash', o.x, o.y); continue; }
      if (L.fish && !this.fish && o.parts.some(b => hyp(b.x - L.fish[0], b.y - L.fish[1]) < b.r + .12)) { this.fish = true; this.events.push({ type: 'fish', x: L.fish[0], y: L.fish[1] }); }
    }
    if (this.status === 'go') this.judge(dt);
  }
  judge(dt) {
    const L = this.L; if (L.open) return; const goals = this.balls.filter(b => b.goal), need = L.need || goals.length, slow = L.still || .03;
    const napping = b => b.state === 'on' && hyp(b.body.vx, b.body.vy) < slow && Math.abs(b.body.w) < .6 && L.rugs.some(([x, y, r]) => hyp(b.x - x, b.y - y) < r);
    let done = 0, wait = 0, fail = 0;
    for (const b of goals) { if (b.goal === 'tub') b.state === 'tub' ? done++ : b.state === 'splash' ? fail++ : 0; else if (b.goal === 'swim') b.state !== 'on' ? done++ : 0; else b.state === 'on' ? napping(b) && (done++, wait = 1) : fail++; }
    if (done >= need) { this.still += dt; if (!wait || this.still > .35) this.status = 'won'; return; } this.still = 0;
    if (goals.length - fail < need) { const b = goals.find(b => b.state === 'splash' || (b.goal === 'nap' && b.state === 'tub')); this.status = 'lost'; this.why = b.body.slow !== undefined ? 'slow' : 'splash'; this.who = b; return; }
    if (this.used >= this.flings && (this.since > (L.limit || 15) || this.bodies.every(o => hyp(o.vx, o.vy) < .02) && this.since > .5)) { this.status = 'lost'; this.why = this.bodies.every(o => hyp(o.vx, o.vy) < .02) ? 'still' : 'time'; }
  }
  /* What the momentum adds up to, piece by piece: movers, those who left, and the Earth through the rubber banks */
  ledger() { const out = this.bodies.map(o => ({ m: o.m, k: o.parts.reduce((a, b) => b.m > a.m ? b : a).k, p: [o.m * o.vx, o.m * o.vy] })); out.push(...this.gone.map(g => ({ ...g, gone: true }))); out.push({ k: 'earth', p: this.earth }); return out.filter(q => hyp(...q.p) > .02); }
}
