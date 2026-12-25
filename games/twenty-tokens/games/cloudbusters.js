// Marching invaders: a sunflower on wheels clears the sky. Big clouds split into small ones, umbrellas give cover until they wear through.
{
const cloud = (c, x, y, k, t, big, hurt) => { const s = big ? 1 : .68, col = hurt ? '#fff' : ['#f4f7fb', '#b8c4da', '#6d7394'][k], sh = ['#c9d6e8', '#8f9dba', '#4a4f70'][k]; at(c, x, y, 0, () => { box(c, -18, -2, 36, 14, 7, sh); disc(c, -9, -2, 9, col); disc(c, 4, -6, 11, col); disc(c, 13, 1, 7, col); box(c, -18, -3, 36, 12, 6, col); eyes(c, 0, 1, 3.4, 6, 0, 1); const b = k === 2 ? 2.5 : 1; stroke(c, '#1d1020', 1.8, [[-10, -4 - b], [-4, -4 + b]]); stroke(c, '#1d1020', 1.8, [[10, -4 - b], [4, -4 + b]]); }, s); };
add({ id: 'cloudbusters', name: 'Cloudbusters', style: 'Sky invaders', color: '#ffb3c6', bg: '#4aa5d8', crop: 126, shot: 400,
  how: [['Drag', 'Anywhere, to roll the sunflower. It shoots by itself.'], ['Big clouds', 'Take two hits: the first one shrinks them.'], ['Balloon', 'Hit it for a triple shot.']],
  make: r => ({
    start() {
      this.f = []; const n = r.level, rows = Math.min(6, 3 + (n + 1 >> 1)); for (let y = 0; y < rows; y++) for (let x = 0; x < 7; x++) this.f.push({ x: 48 + x * 42, y: 80 + y * 34 + Math.min(60, n * 6), k: y === 0 ? 2 : y < 3 && n > 1 ? 1 : 0, hp: (y + n) % 3 === 0 || y === 0 ? 2 : 1, hurt: 0 });
      this.all = this.f.length; this.d = 1; this.um = [70, 180, 290].map(x => ({ x, hp: 8 })); this.balloon = null; this.bt = 9; this.triple = 0; this.respawn();
    },
    respawn() { this.x ??= 180; this.shots = []; this.rain = []; this.cool = 0; this.safe = 1.5; this.rt = 1; },
    drag(dx) { this.x = clamp(this.x + dx * 1.25, 20, W - 20); },
    update(dt) {
      this.safe -= dt; this.triple -= dt; const kx = (r.held.right ? 1 : 0) - (r.held.left ? 1 : 0); this.x = clamp(this.x + kx * 260 * dt, 20, W - 20);
      if ((this.cool -= dt) <= 0) { this.cool = .36; for (const a of this.triple > 0 ? [-70, 0, 70] : [0]) this.shots.push({ x: this.x, y: 520, vx: a }); r.sfx('shoot'); }
      const v = (16 + r.level * 4) * (1 + 3.6 * (1 - this.f.length / this.all) ** 1.6); let turn = false; for (const f of this.f) { f.x += this.d * v * dt; f.hurt -= dt; if (f.x < 22 && this.d < 0 || f.x > W - 22 && this.d > 0) turn = true; } if (turn) { this.d *= -1; for (const f of this.f) f.y += 13; }
      if ((this.rt -= dt) <= 0 && this.f.length) { this.rt = Math.max(.32, 1.15 - r.level * .08) * (.6 + Math.random() * .8); const c = {}; for (const f of this.f) { const k = Math.round(f.x / 40); if (!c[k] || c[k].y < f.y) c[k] = f; } const low = Object.values(c), near = low.sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x)); const f = Math.random() < .35 ? near[0] : low[Math.random() * low.length | 0], bolt = f.k === 2 || Math.random() < r.level * .03; this.rain.push({ x: f.x, y: f.y + 14, v: bolt ? 300 : 170 + r.level * 8, bolt }); }
      if (this.balloon) { this.balloon.x += this.balloon.v * dt; if (this.balloon.x < -30 || this.balloon.x > W + 30) this.balloon = null; } else if ((this.bt -= dt) <= 0) { this.bt = 14; const l = Math.random() < .5; this.balloon = { x: l ? -28 : W + 28, v: l ? 62 : -62 }; }
      for (const s of this.shots) { s.y -= 560 * dt; s.x += s.vx * dt;
        const f = this.f.find(f => Math.abs(f.x - s.x) < (f.hp > 1 ? 20 : 15) && Math.abs(f.y - s.y) < (f.hp > 1 ? 14 : 10)); if (f) { s.dead = 1; f.hp--; f.hurt = .08; r.sfx('hit'); r.burst(s.x, f.y, '#fff', 4, 90); if (!f.hp) { f.dead = 1; r.gain((f.k + 1) * 10 + 10, f.x, f.y); r.burst(f.x, f.y, '#dff1ff', 10); r.sfx('pop', f.k * 3); } }
        const b = this.balloon; if (b && Math.hypot(b.x - s.x, 66 - s.y) < 22) { s.dead = 1; r.gain(150, b.x, 78); r.burst(b.x, 62, '#ff5d73', 18); this.balloon = null; this.triple = 7; r.sfx('good'); }
        const u = this.um.find(u => u.hp > 0 && Math.abs(u.x - s.x) < 5 + u.hp * 3 && Math.abs(s.y - 462) < 9); if (u) s.dead = 1; }
      for (const d of this.rain) { d.y += d.v * dt; const u = this.um.find(u => u.hp > 0 && Math.abs(u.x - d.x) < 6 + u.hp * 3 && Math.abs(d.y - 456) < 9); if (u) { d.dead = 1; u.hp -= d.bolt ? 2 : 1; r.burst(d.x, 452, '#bfe6ff', 5, 80); } else if (d.y > 520 && d.y < 556 && Math.abs(d.x - this.x) < 15 && this.safe <= 0) { r.burst(this.x, 530, '#ffd23f', 22); r.lose('Soaked'); return; } }
      this.shots = this.shots.filter(s => !s.dead && s.y > -10); this.rain = this.rain.filter(d => !d.dead && d.y < 562); this.f = this.f.filter(f => !f.dead);
      if (this.f.some(f => f.y > 440)) return r.end('Rained in'); if (!this.f.length) { r.gain(200 * r.level); r.next('Blue sky'); }
    },
    draw(c) {
      const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#2f86c5'); g.addColorStop(1, '#a5dcef'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      oval(c, 70, 575, 170, 70, '#7fc98a'); oval(c, 300, 580, 180, 84, '#5fb574'); c.fillStyle = '#3f8f52'; c.fillRect(0, 558, W, 42); for (let x = 6; x < W; x += 24) { path(c, '#57ab63', [[x, 560], [x + 4, 550], [x + 8, 560]]); if (x % 3 === 0) disc(c, x + 14, 574, 3, '#ffd6e2'); }
      for (const u of this.um) if (u.hp > 0) { const w = 8 + u.hp * 3; stroke(c, '#7a4a2f', 3, [[u.x, 456], [u.x, 500]]); c.fillStyle = '#e8424f'; c.beginPath(); c.ellipse(u.x, 466, w, 20, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#ffd9d0'; c.beginPath(); c.ellipse(u.x, 466, w * .4, 20, 0, Math.PI, TAU); c.fill(); }
      const b = this.balloon; if (b) { stroke(c, '#7a4a2f', 1.5, [[b.x - 7, 74], [b.x - 5, 88]]); stroke(c, '#7a4a2f', 1.5, [[b.x + 7, 74], [b.x + 5, 88]]); oval(c, b.x, 60, 18, 21, '#ff5d73'); oval(c, b.x, 60, 7, 21, '#ffd23f'); box(c, b.x - 7, 86, 14, 10, 3, '#a8693d'); }
      for (const f of this.f) cloud(c, f.x, f.y + Math.sin(r.t * 4 + f.x * .05) * 1.5, f.k, r.t, f.hp > 1, f.hurt > 0);
      for (const s of this.shots) oval(c, s.x, s.y, 3.4, 7, '#3d2616'); for (const d of this.rain) if (d.bolt) stroke(c, '#ffe14d', 4, [[d.x + 3, d.y - 12], [d.x - 4, d.y - 2], [d.x + 4, d.y], [d.x - 3, d.y + 10]]); else { disc(c, d.x, d.y + 2, 4.5, '#1f5fa8'); path(c, '#1f5fa8', [[d.x - 4, d.y], [d.x, d.y - 9], [d.x + 4, d.y]]); }
      if (this.safe > 0 && r.t % .2 < .08) return; const x = this.x; stroke(c, '#3f8f52', 5, [[x, 546], [x, 526]]); oval(c, x - 7, 540, 7, 3.5, '#57ab63', .4); path(c, '#c95f34', [[x - 14, 542], [x + 14, 542], [x + 10, 556], [x - 10, 556]]); disc(c, x - 8, 558, 5, '#3d2616'); disc(c, x + 8, 558, 5, '#3d2616'); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + r.t; oval(c, x + Math.cos(a) * 12, 524 + Math.sin(a) * 12, 6, 4, this.triple > 0 ? '#ff9f43' : '#ffd23f', a); } disc(c, x, 524, 9.5, '#7a4a2f'); eyes(c, x, 522, 3, 4, 0, -1); stroke(c, '#1d1020', 1.6, [[x - 3, 528], [x, 529.5], [x + 3, 528]]);
    } }),
  bot(s) { const t = s.f.slice().sort((a, b) => b.y - a.y || Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0]; let to = t ? t.x + s.d * 14 : 180; const d = s.rain.filter(d => d.y > 380 && Math.abs(d.x - s.x) < 26)[0]; if (d) to = s.x + (d.x > s.x ? -60 : 60) * (s.x < 40 ? -1 : s.x > 320 ? -1 : 1); s.drag(clamp(to - s.x, -5, 5)); } });
}
