// Paddle duel: two oven mitts, one potato that gets hotter with every hit. Too hot, and it bursts on whoever's side it is.
{
const RIVALS = [['Raccoon', '#8d99a8', '#4a5361'], ['Otter', '#a8764f', '#6e4629'], ['Toad', '#8fb85a', '#557a2c'], ['Boar', '#b0787a', '#743f47'], ['Bear', '#7a5240', '#4b2f25']], MAX = 9;
add({ id: 'hot-potato', name: 'Hot Potato', style: 'Paddle duel', color: '#ffe08a', bg: '#2f7f79', crop: 90, shot: 500, nolives: true,
  how: [['Drag', 'Slide your mitt.'], ['Swipe on contact', 'A moving mitt puts spin on the potato.'], ['Heat', 'Every hit makes it hotter and faster. Too hot, and it bursts on that side of the table.'], ['Win', 'First to five beats the rival.']],
  make: r => ({
    start() { this.me = 0; this.it = 0; this.x = 180; this.ex = 180; this.vx = 0; this.serve(1); },
    serve(d) { this.b = { x: 180, y: 300, vx: 0, vy: 0, spin: 0 }; this.heat = 0; this.fuse = 0; this.wait = .9; this.dir = d; this.err = 0; },
    drag(dx) { this.x = clamp(this.x + dx * 1.25, 44, W - 44); this.vx = clamp(this.vx * .6 + dx * 12, -400, 400); },
    point(mine, why) { if (mine) { this.me++; r.gain(100 + this.heat * 20, 180, 210); r.sfx('good'); r.say(why || 'Your point', .8); } else { this.it++; r.sfx('hit'); r.say(why || 'Their point', .8); }
      if (this.it >= 5) return r.end('Beaten'); if (this.me >= 5) { r.gain(500 * r.level); return r.next('You win'); } this.serve(mine ? -1 : 1); },
    update(dt) {
      this.vx *= .88; const k = (r.held.right ? 1 : 0) - (r.held.left ? 1 : 0); if (k) { this.x = clamp(this.x + k * 420 * dt, 44, W - 44); this.vx = k * 250; }
      const b = this.b; if (this.wait > 0) { if ((this.wait -= dt) <= 0) { const a = (Math.random() - .5) * .9; b.vx = Math.sin(a) * 270; b.vy = Math.cos(a) * 270 * this.dir; } return; }
      const aim = b.vy < 0 ? b.x + b.vx * Math.max(0, (b.y - 90) / -b.vy) * .75 + this.err : 180, v = 120 + r.level * 34; this.ex = clamp(this.ex + clamp(aim - this.ex, -v * dt, v * dt), 44, W - 44);
      b.vx += b.spin * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 26 && b.vx < 0 || b.x > W - 26 && b.vx > 0) { b.vx *= -1; b.spin *= -.5; r.sfx('bounce'); }
      const hit = (px, up) => { this.heat++; const s = Math.min(640, 285 + this.heat * 30 + r.level * 8), a = clamp((b.x - px) / 42, -1, 1) * .95; b.vx = Math.sin(a) * s; b.vy = Math.cos(a) * s * (up ? -1 : 1); r.sfx('hop'); r.burst(b.x, b.y, '#fff1c9', 5, 90); if (this.heat === MAX) this.fuse = .4 + Math.random() * 1.6; };
      if (b.vy > 0 && b.y > 504 && b.y < 530 && Math.abs(b.x - this.x) < 50) { hit(this.x, true); b.spin = this.vx * 1.4; r.gain(5); } else if (b.vy < 0 && b.y < 96 && b.y > 70 && Math.abs(b.x - this.ex) < 48) { hit(this.ex, false); b.spin = 0; this.err = (Math.random() - .5) * Math.max(70, 150 - r.level * 12); }
      if (this.fuse > 0 && (this.fuse -= dt) <= 0) { r.sfx('boom'); r.shake = .3; r.burst(b.x, b.y, '#fff1c9', 26, 260); r.burst(b.x, b.y, '#d99a4e', 18, 200); return this.point(b.y < 300, 'It burst'); }
      if (b.y > H + 10) this.point(false); else if (b.y < -10) this.point(true);
    },
    mitt(c, x, y, a, b, up) { at(c, x, y, 0, () => { oval(c, 0, 5, 42, 15, 'rgb(20 50 50/.35)'); disc(c, 30, 2, 12, b); box(c, -40, -13, 72, 27, 13, b); box(c, -40, -15, 72, 25, 13, a); disc(c, 31, -1, 10, a); for (let i = -24; i < 20; i += 14) stroke(c, b, 2, [[i, -7], [i + 6, 2]]); }, 1, up ? 1 : -1); },
    draw(c) {
      const [name, a, b] = RIVALS[(r.level - 1) % RIVALS.length]; c.fillStyle = '#2f7f79'; c.fillRect(0, 0, W, H); for (let i = 0; i < 10; i++) for (let j = 0; j < 16; j++) if (i + j & 1) { c.fillStyle = '#35908a'; c.fillRect(i * 36, j * 38, 36, 38); } c.fillStyle = '#e9f5e6'; for (let x = 8; x < W; x += 26) c.fillRect(x, 297, 14, 6);
      c.globalAlpha = .9; label(c, this.it, 40, 262, 46, '#bfe3d6', false); label(c, this.me, 40, 342, 46, '#fff', false); c.globalAlpha = 1; label(c, name, 320, 266, 16, '#bfe3d6', false, 'right');
      const p = this.b, l = clamp((p.x - this.ex) / 80, -1, 1); disc(c, this.ex - 20, 12, 13, b); disc(c, this.ex + 20, 12, 13, b); oval(c, this.ex, 30, 34, 30, a); oval(c, this.ex, 42, 17, 12, '#f4e6d2'); eyes(c, this.ex, 28, 7, 13, l, .8); oval(c, this.ex, 38, 5, 3.5, '#2b0a1e'); this.mitt(c, this.ex, 80, a, b, false); this.mitt(c, this.x, 526, '#f2545b', '#b52f3f', true);
      const h = this.heat / MAX, hot = this.fuse > 0 && r.t % .12 < .06; if (h > .3) disc(c, p.x, p.y, 17 + h * 9 + Math.sin(r.t * 20) * 2, `rgb(255 ${170 - h * 100 | 0} 60/.4)`); at(c, p.x, p.y, r.t * 3, () => { oval(c, 0, 0, 17, 13, hot ? '#fff' : `rgb(${200 + h * 50 | 0} ${150 - h * 60 | 0} ${90 - h * 40 | 0})`); for (const [x, y] of [[-7, -3], [4, 4], [6, -4]]) disc(c, x, y, 1.6, '#7a4a2f'); }); eyes(c, p.x, p.y - 1, 3.4, 5, Math.sign(p.vx), Math.sign(p.vy));
      box(c, 336, 306, 12, 90, 6, '#1f5a56'); box(c, 336, 396 - 90 * h, 12, 90 * h, 6, h > .7 ? '#ff5a4d' : '#ffc94d');
    } }),
  bot(s) { const b = s.b; s.drag(clamp((b.vy > 0 ? b.x + Math.sin(b.y) * 20 : 180) - s.x, -5, 5)); } });
}
