// City defence: fireworks keep a mountain village from being buried. Bursts set off other bursts.
{
const HUT = [40, 110, 180, 250, 320], POSTS = [75, 285], WALL = ['#e2574c', '#f0a63c', '#4fa3a5', '#c9628f', '#7fae52'];
add({ id: 'snowed-under', name: 'Snowed Under', style: 'City defence', color: '#c8c2f2', bg: '#243a73', crop: 150, shot: 420, nolives: true,
  how: [['Tap the sky', 'A firework flies there and bursts. Aim ahead of the snowballs.'], ['Chains', 'A melting snowball sets off its neighbours, and long chains pay more.'], ['Village', 'Keep at least one hut standing.']],
  make: r => ({
    start() { this.huts ||= HUT.map(() => 1); if (r.level % 2 && r.level > 1) { const i = this.huts.indexOf(0); if (i >= 0) this.huts[i] = 1; } this.left = 7 + r.level * 3; this.ammo = 12 + r.level * 3; this.snow = []; this.rock = []; this.boom = []; this.next = .6; this.cur = [180, 240]; },
    tap(x, y) { if (x == null) [x, y] = this.cur; this.fire(x, y); }, press(x, y) { this.fire(x, y); this.did = true; },
    fire(x, y) { if (this.did) { this.did = false; return; } if (this.ammo <= 0) return r.sfx('hit'); y = Math.min(y, 478); this.ammo--; const p = POSTS[x < 180 ? 0 : 1], d = Math.hypot(x - p, y - 510); this.rock.push({ x: p, y: 510, tx: x, ty: y, vx: (x - p) / d * 640, vy: (y - 510) / d * 640 }); r.sfx('shoot'); },
    drag(dx, dy) { this.did = false; }, release(vx, vy, x, y, tap) { if (!tap) this.did = false; },
    burst(x, y, n, col) { this.boom.push({ x, y, t: 0, n, col }); r.burst(x, y, col, 14, 190); r.sfx('pop', n * 3); },
    update(dt) {
      const h = r.held; this.cur[0] = clamp(this.cur[0] + ((h.right ? 1 : 0) - (h.left ? 1 : 0)) * 330 * dt, 10, 350); this.cur[1] = clamp(this.cur[1] + ((h.down ? 1 : 0) - (h.up ? 1 : 0)) * 330 * dt, 30, 470); if (h.up || h.down || h.left || h.right) this.keys = true;
      if (this.left > 0 && (this.next -= dt) <= 0) { this.next = Math.max(.45, 1.7 - r.level * .13) * (.5 + Math.random()); this.left--; const up = HUT.filter((_, i) => this.huts[i]), to = (Math.random() < .85 && up.length ? up : HUT)[Math.random() * (up.length || 5) | 0] || 180, x = 20 + Math.random() * 320, v = 38 + r.level * 6 + Math.random() * 16; this.snow.push({ x, y: -14, vx: (to - x) / (520 / v), vy: v, r: 9, split: r.level > 2 && Math.random() < .25 ? 150 + Math.random() * 120 : 0 }); }
      for (const k of this.rock) { k.x += k.vx * dt; k.y += k.vy * dt; if (k.y <= k.ty) { k.dead = 1; this.burst(k.tx, k.ty, 0, WALL[Math.random() * 5 | 0]); } } this.rock = this.rock.filter(k => !k.dead);
      for (const b of this.boom) b.t += dt; this.boom = this.boom.filter(b => b.t < 1);
      for (const s of this.snow) { s.x += s.vx * dt; s.y += s.vy * dt; const b = this.boom.find(b => Math.hypot(b.x - s.x, b.y - s.y) < this.rad(b) + s.r); if (b) { s.dead = 1; r.gain(25 * (b.n + 1), s.x, s.y); this.burst(s.x, s.y, b.n + 1, '#e6f4ff'); if (b.n === 3) r.say('Chain of four', .7); continue; }
        if (s.split && s.y > s.split) { s.dead = 1; for (const a of [-26, 0, 26]) this.snow.push({ x: s.x, y: s.y, vx: s.vx + a, vy: s.vy * 1.05, r: 7, split: 0 }); }
        if (s.y > 522) { s.dead = 1; const i = HUT.findIndex((x, i) => this.huts[i] && Math.abs(x - s.x) < 30); r.burst(s.x, 525, '#fff', 14); r.sfx('hit'); if (i >= 0) { this.huts[i] = 0; r.shake = .25; r.sfx('boom'); } } } this.snow = this.snow.filter(s => !s.dead);
      const n = this.huts.reduce((a, b) => a + b, 0); if (!n) return r.end('Snowed under'); if (!this.left && !this.snow.length && !this.boom.length) { r.gain(n * 100 + this.ammo * 10); r.next('Night ' + r.level + ' safe'); }
    },
    rad(b) { return Math.sin(Math.min(1, b.t) * Math.PI) * 46; },
    draw(c) {
      const g = c.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, '#1d2c60'); g.addColorStop(1, '#6b77b8'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) disc(c, i * 71 % 360, i * 47 % 330, i % 3 ? 1 : 1.7, '#dfe4ff'); path(c, '#8792cc', [[-20, 540], [60, 370], [130, 470], [215, 330], [300, 450], [350, 400], [400, 540]]); path(c, '#eef2ff', [[36, 421], [60, 370], [90, 413], [72, 408], [60, 424]]); path(c, '#eef2ff', [[180, 390], [215, 330], [252, 383], [230, 378], [214, 398], [198, 380]]); oval(c, 180, 600, 260, 88, '#f4f7ff'); c.fillStyle = '#f4f7ff'; c.fillRect(0, 545, W, 60);
      HUT.forEach((x, i) => { if (!this.huts[i]) { oval(c, x, 542, 27, 15, '#fff'); oval(c, x, 547, 27, 12, '#d6def5'); return; } box(c, x - 18, 522, 36, 28, 3, WALL[i]); path(c, '#4a2f3f', [[x - 25, 525], [x, 503], [x + 25, 525]]); path(c, '#fff', [[x - 17, 515], [x, 500], [x + 17, 515], [x + 6, 513], [x - 3, 516]]); box(c, x - 6, 531, 12, 12, 2, '#ffe27a'); stroke(c, '#4a2f3f', 1.6, [[x, 531], [x, 543]]); }); for (const x of POSTS) { box(c, x - 6, 520, 12, 24, 4, '#e2574c'); path(c, '#ffd84a', [[x - 8, 521], [x + 8, 521], [x, 508]]); }
      for (const s of this.snow) { c.globalAlpha = .35; const l = Math.hypot(s.vx, s.vy); stroke(c, '#fff', s.r * 1.2, [[s.x, s.y], [s.x - s.vx / l * 34, s.y - s.vy / l * 34]]); c.globalAlpha = 1; disc(c, s.x, s.y, s.r, s.split ? '#a9d8ff' : '#fff'); eyes(c, s.x, s.y, 2.5, 3.2, 0, 1, '#dfe8ff'); }
      for (const k of this.rock) { stroke(c, '#ffd84a', 3, [[k.x, k.y], [k.x - k.vx * .03, k.y - k.vy * .03]]); stroke(c, '#fff', 1.5, [[k.tx - 5, k.ty], [k.tx + 5, k.ty]]); stroke(c, '#fff', 1.5, [[k.tx, k.ty - 5], [k.tx, k.ty + 5]]); }
      for (const b of this.boom) { const q = this.rad(b); c.globalAlpha = .35; disc(c, b.x, b.y, q, b.col); c.globalAlpha = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + b.x; stroke(c, b.col, 3, [[b.x + Math.cos(a) * q * .55, b.y + Math.sin(a) * q * .55], [b.x + Math.cos(a) * q, b.y + Math.sin(a) * q]]); } }
      if (this.keys) { const [x, y] = this.cur; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.stroke(); } label(c, this.ammo + (this.ammo === 1 ? ' firework' : ' fireworks'), 180, 577, 18, this.ammo < 4 ? '#c93d48' : '#2c3c7a', false);
    } }),
  bot(s, r) { if (s.rock.length > 1 || r.t < (s.wait || 0)) return; const t = s.snow.filter(q => q.y > 60 && !s.boom.some(b => Math.hypot(b.x - q.x, b.y - q.y) < 60)).sort((a, b) => b.y - a.y)[0]; if (t) { const d = Math.hypot(t.x - POSTS[t.x < 180 ? 0 : 1], t.y - 510) / 640 + .22; s.did = false; s.fire(t.x + t.vx * d, t.y + t.vy * d); s.wait = r.t + .35; } } });
}
