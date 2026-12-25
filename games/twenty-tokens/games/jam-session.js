// Brick breaker: a pea, a slice of toast and a pantry full of jam.
{
const JAM = [['#e63950', '#a81f38', 'berry'], ['#ff9f2e', '#c96d10', 'apricot'], ['#8a55c9', '#5f3596', 'plum'], ['#5fb84a', '#3a8530', 'gooseberry'], ['#ffd84a', '#cfa01c', 'lemon']];
const SHELF = [['11111111', '22222222', '33333333', '44444444'], ['1.2.3.4.', '.1.2.3.4', '4.1.2.3.', '.4.1.2.3', '3.4.1.2.'], ['...55...', '..5115..', '.512215.', '51233215', '.512215.', '..5115..'], ['#111111#', '#2....2#', '#2.33.2#', '#2.33.2#', '#222222#'], ['3..33..3', '33.33.33', '.333333.', '.#3##3#.', '..3333..', '...33...'], ['12345123', '#......#', '23451234', '........', '34512345', '#..##..#']];
const GIFTS = { wide: ['#ff9f2e', 'Big toast'], peas: ['#5fb84a', 'More peas'], slow: ['#4cc3e0', 'Slow pea'], life: ['#e63950', 'Extra life'] };
add({ id: 'jam-session', name: 'Jam Session', style: 'Brick breaker', color: '#ff9f7a', bg: '#fbe3c0', crop: 50, shot: 900,
  how: [['Drag', 'Anywhere, to slide the toast.'], ['Tap', 'Launch the pea.'], ['Edges', 'Catch it near a crust to send it off at an angle.'], ['Drops', 'Catch the labels that fall out of jars.']],
  make: r => ({
    start() { const m = SHELF[(r.level - 1) % SHELF.length]; this.j = []; m.forEach((w, y) => [...w].forEach((q, x) => { if (q !== '.') this.j.push({ x: 25 + x * 44.3, y: 86 + y * 34, k: q === '#' ? -1 : +q - 1, hp: q === '#' ? 3 : r.level > 3 && (x + y) % 3 === 0 ? 2 : 1 }); })); this.stain = []; this.x ??= 180; this.respawn(); },
    respawn() { this.wide = 0; this.gifts = []; this.balls = [{ x: this.x, y: 518, vx: 0, vy: 0, held: true }]; this.combo = 0; this.v = Math.min(430, 285 + r.level * 14); },
    half() { return this.wide > 0 ? 50 : 34; }, drag(dx) { this.x = clamp(this.x + dx * 1.3, this.half(), W - this.half()); },
    tap() { for (const b of this.balls) if (b.held) { b.held = false; const a = -Math.PI / 2 + (Math.random() - .5) * .7; b.vx = Math.cos(a); b.vy = Math.sin(a); r.sfx('hop'); } }, swipe(d) { if (d === 'up') this.tap(); },
    update(dt) {
      this.wide -= dt; this.x = clamp(this.x + ((r.held.right ? 1 : 0) - (r.held.left ? 1 : 0)) * 380 * dt, this.half(), W - this.half()); this.v = Math.min(520, this.v + 2.2 * dt);
      for (const b of this.balls) { if (b.held) { b.x = this.x; continue; }
        for (let i = 0; i < 4; i++) {
          const s = this.v * dt / 4; b.x += b.vx * s; b.y += b.vy * s; if (b.x < 9 && b.vx < 0 || b.x > W - 9 && b.vx > 0) { b.vx *= -1; r.sfx('bounce'); } if (b.y < 57 && b.vy < 0) { b.vy *= -1; r.sfx('bounce'); }
          if (b.vy > 0 && b.y > 520 && b.y < 536 && Math.abs(b.x - this.x) < this.half() + 7) { const a = -Math.PI / 2 + clamp((b.x - this.x) / this.half(), -1, 1) * 1.05; b.vx = Math.cos(a); b.vy = Math.sin(a); b.y = 519; this.combo = 0; this.dip = .12; r.sfx('hop'); }
          const j = this.j.find(j => Math.abs(b.x - j.x) < 28 && Math.abs(b.y - j.y) < 22); if (j) { const px = 28 - Math.abs(b.x - j.x), py = 22 - Math.abs(b.y - j.y); if (px < py) b.vx = Math.abs(b.vx) * Math.sign(b.x - j.x || 1); else b.vy = Math.abs(b.vy) * Math.sign(b.y - j.y || 1); this.crack(j); }
        }
        if (Math.abs(b.vy) < .22) { b.vy = .22 * Math.sign(b.vy || 1); const k = Math.hypot(b.vx, b.vy); b.vx /= k; b.vy /= k; } }
      this.dip = Math.max(0, (this.dip || 0) - dt); this.balls = this.balls.filter(b => b.y < H + 12);
      for (const g of this.gifts) { g.y += 125 * dt; if (g.y > 512 && g.y < 544 && Math.abs(g.x - this.x) < this.half() + 14) { g.y = 999; r.sfx('good'); r.say(GIFTS[g.k][1], .8); r.gain(50); if (g.k === 'wide') this.wide = 12; if (g.k === 'slow') this.v = Math.max(250, this.v - 90); if (g.k === 'life') r.lives = Math.min(5, r.lives + 1); if (g.k === 'peas') { const b = this.balls.find(b => !b.held); if (b) for (const a of [-.5, .5]) this.balls.push({ x: b.x, y: b.y, vx: b.vx * Math.cos(a) - b.vy * Math.sin(a), vy: b.vx * Math.sin(a) + b.vy * Math.cos(a) }); } } } this.gifts = this.gifts.filter(g => g.y < H);
      if (!this.j.length) { r.gain(300 * r.level); r.next('Pantry cleared'); } else if (!this.balls.length) r.lose('Dropped it');
    },
    crack(j) { r.sfx('hit'); if (--j.hp > 0) { r.burst(j.x, j.y, '#e9f7ff', 4, 80); return; } this.j.splice(this.j.indexOf(j), 1); this.combo++; r.gain(10 * this.combo, j.x, j.y); const col = j.k < 0 ? '#b7c3c9' : JAM[j.k][0]; r.burst(j.x, j.y, col, 12); r.sfx('pop', Math.min(18, this.combo * 2)); this.stain.push({ x: j.x, y: j.y, col, r: 9 + Math.random() * 8, l: 14 + Math.random() * 30 }); if (this.stain.length > 30) this.stain.shift(); if (Math.random() < .13) { const k = Math.random(); this.gifts.push({ x: j.x, y: j.y, k: k < .4 ? 'wide' : k < .75 ? 'peas' : k < .95 ? 'slow' : 'life' }); } },
    draw(c) {
      c.fillStyle = '#fbe3c0'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) for (let j = 1; j < 15; j++) if (i + j & 1) { c.fillStyle = '#f6d6a8'; c.fillRect(i * 40, j * 40, 40, 40); } c.fillStyle = '#8a4f2d'; c.fillRect(0, 0, W, 48); c.fillStyle = '#6b3a1f'; c.fillRect(0, 42, W, 6);
      c.globalAlpha = .35; for (const s of this.stain) { disc(c, s.x, s.y, s.r, s.col); box(c, s.x - 4, s.y, 7, s.l, 4, s.col); disc(c, s.x + 9, s.y + 5, s.r * .5, s.col); } c.globalAlpha = 1;
      for (const j of this.j) { const x = j.x - 20, y = j.y - 14; if (j.k < 0) { box(c, x, y, 40, 28, 5, '#7d8c94'); box(c, x, y, 40, 24, 5, '#b7c3c9'); for (let i = 0; i < 3 - j.hp; i++) stroke(c, '#5d6a70', 2, [[x + 9 + i * 14, y + 3], [x + 15 + i * 14, y + 12], [x + 10 + i * 14, y + 21]]); continue; } const [a, b] = JAM[j.k]; box(c, x, y + 4, 40, 25, 8, b); box(c, x, y + 4, 40, 21, 8, a); box(c, x + 3, y - 1, 34, 7, 3, '#fff8ea'); c.fillStyle = '#e8cfa5'; c.fillRect(x + 5, y + 3, 30, 2); box(c, x + 9, y + 11, 22, 9, 2, '#fff8ea'); disc(c, x + 20, y + 15.5, 2.6, a); if (j.hp > 1) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x, y + 4, 40, 25, 8); c.stroke(); } }
      for (const g of this.gifts) { box(c, g.x - 21, g.y - 11, 42, 22, 11, GIFTS[g.k][0]); label(c, g.k, g.x, g.y + 1, 14, '#fff', false); }
      const h = this.half(), y = 526 + (this.dip > 0 ? 3 : 0); box(c, this.x - h, y, h * 2, 20, 9, '#b56a2c'); box(c, this.x - h + 3, y + 1, h * 2 - 6, 14, 7, '#f2c078'); box(c, this.x - h + 8, y - 1, h * 2 - 16, 7, 4, '#e63950'); eyes(c, this.x, y + 10, 3.4, 7, 0, -1);
      for (const b of this.balls) { disc(c, b.x, b.y + 1, 8.5, '#3f8f3a'); disc(c, b.x, b.y, 7.8, '#7fd35c'); disc(c, b.x - 2.5, b.y - 3, 2.2, '#d9ffc2'); } if (this.balls[0]?.held && !r.demo) label(c, 'Tap to launch', 180, 440, 22, '#fff');
    } }),
  bot(s) { s.tap(); const b = s.balls.filter(b => b.vy > 0).sort((a, q) => q.y - a.y)[0]; if (b) s.drag(clamp(b.x + Math.sin(b.y * .07 + s.v) * 22 - s.x, -7, 7)); } });
}
