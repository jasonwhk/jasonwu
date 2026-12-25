// Bubble shooter: a cat flicks balls of wool. Three or more of a colour unravel, and anything left hanging falls.
{
const D = 36, RH = 31, TOP = 14, LINE = 13, SX = 180, SY = 536, COL = [['#ff6b6b', '#c93d48'], ['#4cc3e0', '#2389ab'], ['#ffd04a', '#d69a17'], ['#6fcf7c', '#3c9a50'], ['#c58af0', '#8f55c2'], ['#ff9b54', '#cf6a24']];
const wool = (c, x, y, k, r = 17) => { const [a, b] = COL[k]; disc(c, x, y + 1.5, r, b); disc(c, x, y - .5, r - 1, a); c.save(); c.translate(x, y); c.rotate(k * 1.05); c.strokeStyle = b; c.lineWidth = 1.8; for (const s of [-.5, 0, .5]) { c.beginPath(); c.ellipse(0, 0, r * .92, Math.abs(s) * r + 1.5, 0, s < 0 ? Math.PI : 0, s < 0 ? TAU : Math.PI); c.stroke(); } c.restore();
  const m = r * .3; c.fillStyle = '#fff'; c.beginPath(); if (k === 0) c.arc(x, y, m, 0, TAU); else if (k === 1) c.rect(x - m, y - m, m * 2, m * 2); else if (k === 2) { c.moveTo(x, y - m * 1.2); c.lineTo(x + m * 1.2, y + m); c.lineTo(x - m * 1.2, y + m); } else if (k === 3) { c.moveTo(x, y - m * 1.4); c.lineTo(x + m * 1.2, y); c.lineTo(x, y + m * 1.4); c.lineTo(x - m * 1.2, y); } else if (k === 4) { c.rect(x - m * 1.3, y - m * .4, m * 2.6, m * .8); c.rect(x - m * .4, y - m * 1.3, m * .8, m * 2.6); } else c.rect(x - m * 1.4, y - m * .5, m * 2.8, m); c.fill(); };
add({ id: 'wool-gathering', name: 'Wool Gathering', style: 'Bubble shooter', color: '#8fd9e8', bg: '#24485e', crop: 20, shot: 130, nolives: true,
  how: [['Drag', 'Aim. Walls bounce the wool.'], ['Let go', 'Shoot. Slide down to the cat to cancel.'], ['Tap the cat', 'Swap with the next ball.'], ['Careful', 'Misses pull the wool lower.']],
  make: r => ({
    start() {
      this.kinds = Math.min(6, 3 + Math.ceil(r.level / 2)); const rows = Math.min(9, 5 + r.level); this.off = 0; this.g = []; this.falling = [];
      for (let y = 0; y < rows; y++) { this.g.push(Array(10 - (y & 1)).fill(-1)); for (let x = 0; x < this.g[y].length; x++) this.g[y][x] = Math.random() < .5 && x ? this.g[y][x - 1] : Math.random() < .3 && y && this.g[y - 1][x] != null ? this.g[y - 1][x] : Math.random() * this.kinds | 0; }
      this.miss = 5; this.ball = null; this.aim = null; this.a = -Math.PI / 2; this.now = this.pick(); this.nx = this.pick();
    },
    wide(y) { return 10 - ((y + this.off) & 1); }, xy(x, y) { return { x: 18 + x * D + ((y + this.off) & 1) * 18, y: TOP + 18 + y * RH }; },
    pick() { const s = [...new Set(this.g.flat().filter(v => v >= 0))]; return s.length ? s[Math.random() * s.length | 0] : 0; },
    near(x, y) { const o = (y + this.off) & 1 ? 0 : -1; return [[x - 1, y], [x + 1, y], [x + o, y - 1], [x + o + 1, y - 1], [x + o, y + 1], [x + o + 1, y + 1]].filter(([a, b]) => b >= 0 && a >= 0 && a < this.wide(b)); },
    get(x, y) { return this.g[y]?.[x] ?? -1; },
    point(x, y) { this.aim = y < SY - 24; if (this.aim) this.a = clamp(Math.atan2(y - SY, x - SX), -Math.PI + .14, -.14); },
    press(x, y) { this.point(x, y); }, drag(dx, dy, x, y) { this.point(x, y); }, release(vx, vy, x, y) { if (this.aim) this.shoot(); this.aim = null; },
    tap(x, y) { if (x == null) return this.shoot(); if (y >= SY - 24 && !this.ball) { [this.now, this.nx] = [this.nx, this.now]; r.sfx('tick', 4); } },
    swipe(d, f) { if (!f && d === 'down') [this.now, this.nx] = [this.nx, this.now]; },
    shoot() { if (this.ball) return; this.ball = { x: SX, y: SY, vx: Math.cos(this.a) * 780, vy: Math.sin(this.a) * 780, k: this.now }; this.now = this.nx; this.nx = this.pick(); r.sfx('shoot'); },
    fly(b, dt) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 18) { b.x = 36 - b.x; b.vx = -b.vx; } if (b.x > W - 18) { b.x = 2 * (W - 18) - b.x; b.vx = -b.vx; } if (b.y <= TOP + 18) return true; return this.g.some((w, y) => w.some((v, x) => v >= 0 && dist(this.xy(x, y), b) < 30)); },
    stick(b) {
      let best = null; for (let y = 0; y <= this.g.length; y++) for (let x = 0; x < this.wide(y); x++) { if (this.get(x, y) >= 0 || (y && !this.near(x, y).some(([a, q]) => this.get(a, q) >= 0))) continue; const d = dist(this.xy(x, y), b); if (!best || d < best.d) best = { d, x, y }; }
      const { x, y } = best; while (this.g.length <= y) this.g.push(Array(this.wide(this.g.length)).fill(-1)); this.g[y][x] = b.k;
      const same = this.flood([[x, y]], (a, q) => this.get(a, q) === b.k);
      if (same.length >= 3) { same.forEach(([a, q], i) => this.drop(a, q, true)); r.gain(same.length * 10 * same.length / 3 | 0, b.x, b.y); r.sfx('pop', same.length);
        const held = new Set(this.flood(this.g[0].map((v, i) => v >= 0 ? [i, 0] : null).filter(Boolean), (a, q) => this.get(a, q) >= 0).map(String)); let n = 0; this.g.forEach((w, q) => w.forEach((v, a) => { if (v >= 0 && !held.has(a + ',' + q)) { this.drop(a, q); n++; } })); if (n) { r.gain(n * n * 10 + n * 20, SX, 300, '#ffd04a'); r.sfx('good'); if (n > 5) r.say(n + ' dropped', .8); }
      } else { r.sfx('hit'); if (--this.miss <= 0) { this.miss = Math.max(3, 6 - (r.level / 3 | 0)); this.off ^= 1; this.g.unshift(Array(this.wide(0)).fill(0).map(() => Math.random() * this.kinds | 0)); r.shake = .15; } }
      while (this.g.length && this.g.at(-1).every(v => v < 0)) this.g.pop();
      const left = new Set(this.g.flat()); if (!left.has(this.now)) this.now = this.pick(); if (!left.has(this.nx)) this.nx = this.pick();
      if (!this.g.length) { r.gain(1000); r.next('Basket empty'); } else if (this.g.length > LINE) r.end('Tangled up');
    },
    flood(from, ok) { const seen = new Set(from.map(String)), q = [...from]; for (let i = 0; i < q.length; i++) for (const n of this.near(...q[i])) if (!seen.has(String(n)) && ok(...n)) { seen.add(String(n)); q.push(n); } return q; },
    drop(x, y, pop) { const p = this.xy(x, y), k = this.g[y][x]; this.g[y][x] = -1; if (pop) r.burst(p.x, p.y, COL[k][0], 6, 130); else this.falling.push({ ...p, k, vy: -60, vx: Math.random() * 80 - 40 }); },
    update(dt) {
      if (r.held.left) this.a = Math.max(-Math.PI + .14, this.a - 1.4 * dt); if (r.held.right) this.a = Math.min(-.14, this.a + 1.4 * dt);
      for (const f of this.falling) { f.vy += 900 * dt; f.y += f.vy * dt; f.x += f.vx * dt; } this.falling = this.falling.filter(f => f.y < H + 30);
      if (this.ball) for (let i = 0; i < 3 && this.ball; i++) if (this.fly(this.ball, dt / 3)) { const b = this.ball; this.ball = null; this.stick(b); }
    },
    draw(c) {
      c.fillStyle = '#24485e'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { c.fillStyle = '#2b5670'; c.fillRect(i * 40 + (j & 1) * 20 + 8, j * 40 + 10, 10, 10); }
      box(c, 0, 0, W, TOP, 0, '#8a5a3c'); c.fillStyle = '#6a4029'; c.fillRect(0, TOP - 4, W, 4); const Y = TOP + 6 + LINE * RH; for (let x = 4; x < W; x += 18) box(c, x, Y, 10, 3, 1, '#ff9b9b');
      this.g.forEach((w, y) => w.forEach((v, x) => { if (v >= 0) { const p = this.xy(x, y); wool(c, p.x, p.y, v); } })); for (const f of this.falling) wool(c, f.x, f.y, f.k);
      if ((this.aim || !r.demo) && !this.ball && r.freeze <= 0) { const b = { x: SX, y: SY, vx: Math.cos(this.a) * 780, vy: Math.sin(this.a) * 780 }; for (let i = 1; i < 90; i++) { if (this.fly(b, .012)) break; if (i % 3 === 0 && i > 3) disc(c, b.x, b.y, 3.2, this.aim ? '#fff' : '#6f98ae'); } }
      if (this.ball) wool(c, this.ball.x, this.ball.y, this.ball.k);
      box(c, 0, 574, W, 30, 0, '#a8433f'); const dx = Math.cos(this.a) * 3, dy = Math.sin(this.a) * 3; // the cat peeks over a cushion
      stroke(c, '#3b3340', 12, [[232, 578], [262 + Math.sin(r.t * 2) * 8, 562], [264 + Math.sin(r.t * 2) * 14, 534]]); oval(c, 180, 584, 62, 30, '#3b3340'); path(c, '#3b3340', [[147, 560], [148, 528], [168, 546]]); path(c, '#3b3340', [[213, 560], [212, 528], [192, 546]]); eyes(c, 180, 570, 7, 17, dx / 3, dy / 3, '#e6f59a'); path(c, '#ff9aa8', [[176, 579], [184, 579], [180, 583]]);
      wool(c, SX, SY, this.now); wool(c, 296, 566, this.nx, 13); label(c, 'next', 330, 567, 14, '#fff1df', false); for (let i = 0; i < this.miss; i++) disc(c, 18 + i * 14, 562, 4.5, '#ff9b9b');
    } }),
  bot(s) { if (s.ball) return; let best = null; for (let a = -2.95; a < -.18; a += .035) { const b = { x: SX, y: SY, vx: Math.cos(a) * 780, vy: Math.sin(a) * 780 }; for (let i = 0; i < 400 && !s.fly(b, .008); i++); let spot = null; for (let y = 0; y <= s.g.length; y++) for (let x = 0; x < s.wide(y); x++) if (s.get(x, y) < 0) { const d = dist(s.xy(x, y), b); if (!spot || d < spot.d) spot = { d, x, y }; } const n = s.flood([[spot.x, spot.y]], (p, q) => s.get(p, q) === s.now).length, v = n * 10 - spot.y * (n < 3 ? 2 : 0); if (!best || v > best.v) best = { v, a }; } s.a = best.a; s.shoot(); } });
}
