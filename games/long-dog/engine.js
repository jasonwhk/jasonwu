// The rules, without any drawing. One unit is one pixel on a 360 wide field; events go to `ev` for sound and crumbs.
export const W = 360, FLOOR = 526, DOG = 497, R = 6.5, COLS = 12, BW = 28, BH = 18, LEFT = 12, TOP = 40, DT = 1 / 120;
export const LENGTHS = [54, 80, 112, 146, 184], LIMIT = 23;
const TREATS = { sausage: 4, balls: 4, bark: 3, cushion: 3, honey: 2, chilli: 2, nap: 2, lettuce: 2.5, bone: .7 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cell = k => ({ k, hp: k === 'G' ? 2 : 1, hit: 0 });

export class Game {
  constructor(level, n = 0, rand = Math.random) {
    this.L = level; this.rand = rand; this.t = 0; this.score = 0; this.lives = 3; this.lost = 0; this.state = 'play'; this.ev = [];
    this.rows = level.map.map(r => [...r].map(k => k === '.' ? null : cell(k)));
    this.base = 310 + Math.min(n, 19) * 4.5; this.size = 1; this.w = LENGTHS[1]; this.x = W / 2; this.want = W / 2; this.v = 0;
    this.treats = []; this.barks = []; this.barkT = 0; this.honey = 0; this.chilli = 0; this.nap = 0; this.cushion = false; this.combo = 0; this.idle = 0;
    this.drop = 0; this.next = 12; this.added = 0; this.cat = level.cat ? { x: 90, d: 1, y: TOP + level.cat * BH, w: 58, h: 27, cross: 0 } : null;
    this.serve();
  }
  serve() { this.balls = [{ x: this.x, y: DOG - R, vx: 0, vy: 0, on: 8, s: this.base }]; }
  get left() { let n = 0; for (const r of this.rows) for (const c of r) if (c && c.k !== '#') n++; return n; }
  rowX(r) { const d = this.L.slide?.[r]; return d ? LEFT + d * 62 * Math.sin(this.t * .8 + r * .35) : LEFT; }
  rowY(r) { return TOP + (r - this.drop) * BH; }
  emit(t, x, y, more) { this.ev.push({ t, x, y, ...more }); }

  launch() {
    let any = false;
    for (const b of this.balls) if (b.on !== null) { const a = clamp(b.on / (this.w / 2), -1, 1) * .95; b.vx = Math.sin(a) * b.s; b.vy = -Math.cos(a) * b.s; b.on = null; any = true; }
    if (any) { this.thrown = true; this.idle = 0; }
    if (any) this.emit('throw', this.x, DOG);
    return any;
  }

  bite(r, c, hard) {
    const q = this.rows[r]?.[c]; if (!q) return;
    const x = this.rowX(r) + (c + .5) * BW, y = this.rowY(r) + BH / 2;
    if (q.k === '#') { q.hit = 1; if (!hard) this.emit('clang', x, y); return; }
    this.idle = 0;
    if (--q.hp > 0 && !hard) { q.hit = 1; this.emit('crack', x, y, { k: q.k }); return; }
    this.rows[r][c] = null; this.combo = Math.min(this.combo + 1, 20);
    const pts = 10 * Math.min(10, 1 + Math.floor(this.combo / 2)); this.score += pts;
    this.emit('crunch', x, y, { k: q.k, n: this.combo, pts });
    if (q.k === '!') { this.emit('burst', x, y); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) this.bite(r + i, c + j, true); }
    if (q.k === '?' || (this.rand() < .13 && this.treats.length < 2)) this.treats.push({ k: this.pick(q.k === '?'), x: clamp(x, 16, W - 16), y, v: 88 });
  }
  pick(good) {
    const list = Object.entries(TREATS).filter(([k]) => !(good && k === 'lettuce') && !(k === 'sausage' && this.size === 4) && !(k === 'cushion' && this.cushion));
    let n = this.rand() * list.reduce((a, [, w]) => a + w, 0);
    for (const [k, w] of list) if ((n -= w) <= 0) return k;
    return 'sausage';
  }
  eat(k) {
    if (k !== 'lettuce') this.score += 50;
    if (k === 'sausage') this.size = Math.min(4, this.size + 1);
    if (k === 'lettuce') this.size = Math.max(0, this.size - 1);
    if (k === 'balls') { for (const b of [...this.balls]) { if (this.balls.length > 9) break; const a = b.on !== null ? 0 : Math.atan2(b.vx, -b.vy); for (const d of [-.45, .45]) this.balls.push({ x: b.x, y: b.y, vx: Math.sin(a + d) * b.s, vy: -Math.cos(a + d) * b.s, on: null, s: b.s }); } }
    if (k === 'bark') { this.barkT = 8; this.barkN = 0; }
    if (k === 'honey') this.honey = 14;
    if (k === 'chilli') this.chilli = 6;
    if (k === 'nap') { this.nap = 9; for (const b of this.balls) b.s = this.base; }
    if (k === 'cushion') this.cushion = true;
    if (k === 'bone') this.lives = Math.min(5, this.lives + 1);
    this.emit('eat', this.x, DOG, { k });
  }

  step(dt = DT) {
    if (this.state !== 'play') return;
    this.t += dt; this.idle += dt;
    for (const k of ['honey', 'chilli', 'nap', 'barkT']) this[k] = Math.max(0, this[k] - dt);
    this.w += (LENGTHS[this.size] - this.w) * Math.min(1, dt * 9);
    const half = this.w / 2, was = this.x;
    this.want = clamp(this.want, half, W - half); this.x = clamp(this.x + clamp(this.want - this.x, -1500 * dt, 1500 * dt), half, W - half);
    this.v += ((this.x - was) / dt - this.v) * Math.min(1, dt * 20);

    if (this.L.endless && this.thrown) this.push(dt);
    const cat = this.cat; if (cat) { cat.x += cat.d * 38 * dt; if (cat.x < cat.w / 2 + 4) cat.d = 1; if (cat.x > W - cat.w / 2 - 4) cat.d = -1; cat.cross = Math.max(0, cat.cross - dt); }

    if (this.barkT > 0) { this.barkN -= dt; if (this.barkN <= 0) { this.barkN = .55; this.barks.push({ x: this.x, y: DOG - 12 }); this.emit('bark', this.x, DOG); } }
    for (const q of this.barks) { q.y -= 420 * dt; if (this.barked(q)) q.gone = true; }
    this.barks = this.barks.filter(q => !q.gone && q.y > 0);

    for (const q of this.treats) { q.y += q.v * dt; if (q.y > DOG - 6 && q.y < DOG + 26 && Math.abs(q.x - this.x) < half + 9) { q.gone = true; this.eat(q.k); } else if (q.y > FLOOR + 40) q.gone = true; }
    this.treats = this.treats.filter(q => !q.gone);

    for (const b of [...this.balls]) this.fly(b, dt);
    this.balls = this.balls.filter(b => !b.gone);
    if (!this.L.endless && !this.left) { this.state = 'won'; this.score += this.lives * 200; this.emit('won', W / 2, 200); }
    else if (!this.balls.length) {
      this.lives--; this.lost++; this.combo = 0; this.emit('lost', this.x, FLOOR);
      this.treats = []; this.barks = []; this.barkT = this.honey = this.chilli = this.nap = 0; this.size = 1;
      if (this.lives > 0) this.serve(); else { this.state = 'lost'; this.emit('over', W / 2, 300); }
    }
  }
  barked(q) {
    for (let r = this.rows.length - 1; r >= 0; r--) {
      const y = this.rowY(r); if (q.y > y + BH || q.y < y) continue;
      const c = Math.floor((q.x - this.rowX(r)) / BW); if (this.rows[r][c]) { this.bite(r, c); return true; }
    }
    return false;
  }
  push(dt) { // the bottomless tin: a new row slides in from above
    this.next -= dt; if (this.drop > 0) this.drop = Math.max(0, this.drop - dt * 2);
    if (this.next <= 0 || this.left < 14 && !this.drop) {
      const cs = 'pwymbrogc', a = cs[this.rand() * 9 | 0], b = cs[this.rand() * 9 | 0], m = this.rand() * 4 | 0, row = [];
      for (let c = 0; c < 6; c++) { const k = m === 0 ? a : m === 1 ? (c % 2 ? a : b) : m === 2 ? (c < 3 ? a : b) : (c % 3 === 2 ? null : a); row.push(k); }
      const full = [...row, ...row.slice().reverse()].map(k => k && cell(k)), at = this.rand() * 12 | 0, z = this.rand();
      if (z < .22) full[at] = cell('!'); else if (z < .5) full[at] = cell('?');
      if (this.added > 8 && this.rand() < .3) for (const c of [2, 3, 8, 9]) full[c] = cell('G');
      this.rows.unshift(full); this.drop = 1; this.added++; this.next = Math.max(2.6, 10 - this.added * .16);
      while (this.rows.length && this.rows.at(-1).every(c => !c)) this.rows.pop();
      if (this.rows.length > LIMIT) { this.state = 'lost'; this.emit('over', W / 2, 300); }
    }
  }

  fly(b, dt) {
    if (b.on !== null) { b.on = clamp(b.on, -this.w / 2 + 5, this.w / 2 - 5); b.x = this.x + b.on; b.y = DOG - R; return; }
    const pace = this.nap > 0 ? .68 : 1, n = Math.max(1, Math.ceil(b.s * pace * dt / 2.5));
    for (let i = 0; i < n; i++) {
      b.x += b.vx * pace * dt / n; b.y += b.vy * pace * dt / n;
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); this.emit('wall', 0, b.y); }
      if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); this.emit('wall', W, b.y); }
      if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); this.emit('wall', b.x, 0); }
      this.bricks(b);
      if (this.cat) this.shoo(b);
      if (b.vy > 0 && b.y > DOG - R && b.y < DOG + 14 && Math.abs(b.x - this.x) < this.w / 2 + R) { this.catch(b); if (b.on !== null) return; }
      if (b.y > FLOOR - R) {
        if (this.cushion && b.vy > 0) { this.cushion = false; b.y = FLOOR - R - 8; b.vy = -Math.abs(b.vy); this.emit('boing', b.x, FLOOR); }
        else if (b.vy > 0) { b.gone = true; this.emit('gone', b.x, b.y, { vx: b.vx }); return; }
      }
    }
    if (this.idle > 9) { this.idle = 5; this.turn(b, (this.rand() - .5) * .9); } // never bounce between trays forever
    const v = Math.hypot(b.vx, b.vy), min = .24 * b.s; b.vx *= b.s / v; b.vy *= b.s / v;
    if (Math.abs(b.vy) < min) { b.vy = min * (b.vy < 0 ? -1 : 1); b.vx = Math.sign(b.vx || 1) * Math.sqrt(b.s * b.s - min * min); }
  }
  turn(b, a) { const c = Math.cos(a), s = Math.sin(a);[b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; }
  catch(b) {
    const o = clamp((b.x - this.x) / (this.w / 2), -1, 1); let a = o * 1.02 + clamp(this.v / 4000, -.12, .12);
    b.y = DOG - R; b.s = Math.min(b.s * 1.014, this.base * 1.4); this.combo = 0;
    const n = this.left; if (n && n < 5) { // the last crumbs: lean a little towards one of them
      let best = .3, to = 0;
      this.rows.forEach((row, r) => row.forEach((q, c) => { if (!q || q.k === '#') return; const d = Math.atan2(this.rowX(r) + (c + .5) * BW - b.x, b.y - this.rowY(r)) - a; if (Math.abs(d) < Math.abs(best)) { best = d; to = d; } }));
      a += to;
    }
    a = clamp(a, -1.15, 1.15); b.vx = Math.sin(a) * b.s; b.vy = -Math.cos(a) * b.s;
    if (this.honey > 0) b.on = b.x - this.x;
    this.emit('back', b.x, DOG, { o: b.x - this.x });
  }
  bounce(b, x0, y0, x1, y1) { // returns the push out of a box, or null
    const px = clamp(b.x, x0, x1), py = clamp(b.y, y0, y1), dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
    if (d >= R) return null;
    if (d > 1e-6) return { d, nx: dx / d, ny: dy / d, out: R - d };
    const s = [[b.x - x0, -1, 0], [x1 - b.x, 1, 0], [b.y - y0, 0, -1], [y1 - b.y, 0, 1]].sort((p, q) => p[0] - q[0])[0];
    return { d: -s[0], nx: s[1], ny: s[2], out: R + s[0] };
  }
  reflect(b, h) { b.x += h.nx * h.out; b.y += h.ny * h.out; const k = b.vx * h.nx + b.vy * h.ny; if (k < 0) { b.vx -= 2 * k * h.nx; b.vy -= 2 * k * h.ny; } }
  bricks(b) {
    let hit = null; const r0 = Math.floor((b.y - R - this.rowY(0)) / BH), r1 = Math.floor((b.y + R - this.rowY(0)) / BH);
    for (let r = Math.max(0, r0); r <= r1 && r < this.rows.length; r++) {
      const x = this.rowX(r), y = this.rowY(r);
      for (let c = Math.max(0, Math.floor((b.x - R - x) / BW)); c <= Math.floor((b.x + R - x) / BW) && c < COLS; c++) {
        const q = this.rows[r][c]; if (!q) continue;
        const h = this.bounce(b, x + c * BW, y, x + (c + 1) * BW, y + BH); if (!h) continue;
        if (this.chilli > 0 && q.k !== '#') { this.bite(r, c, true); continue; }
        if (!hit || h.d < hit.d) hit = { ...h, r, c };
      }
    }
    if (hit) { this.reflect(b, hit); this.bite(hit.r, hit.c); }
  }
  shoo(b) {
    const c = this.cat, h = this.bounce(b, c.x - c.w / 2, c.y - c.h, c.x + c.w / 2, c.y); if (!h) return;
    this.reflect(b, h); if (!c.cross) { this.score += 25; this.emit('meow', c.x, c.y - c.h); } c.cross = 1.2;
  }
}
