// Bug chain: a conga line of ants winds down through the cakes. Hit it in the middle and it becomes two lines.
{
const S = 24, N = 15, M = 24, OY = 12;
add({ id: 'picnic-panic', name: 'Picnic Panic', style: 'Bug chain', color: '#c9e88f', bg: '#8cc46f', crop: 60, shot: 330,
  how: [['Drag', 'Anywhere, to slide the pepper mill around the bottom of the blanket.'], ['Ants', 'Each one you hit turns into a cake, and cakes turn the line downwards.'], ['Wasps', 'Drop more cakes. Swat them early.']],
  make: r => ({
    start() { if (r.level === 1) { this.cake = {}; for (let i = 0; i < 26; i++) this.cake[(Math.random() * N | 0) + ',' + (2 + Math.random() * 16 | 0)] = 3; } this.respawn(); },
    line() { this.ants = Array.from({ length: Math.min(18, 9 + r.level) }, (_, i) => ({ x: -i, y: 0, px: -i - 1, py: 0, d: 1, v: 1 })); },
    respawn() { this.line(); this.x = 180; this.y = 535; this.shots = []; this.cool = 0; this.k = 0; this.wasp = null; this.wt = 6; this.safe = 1.2; },
    drag(dx, dy) { this.x = clamp(this.x + dx * 1.2, 14, W - 14); this.y = clamp(this.y + dy * 1.2, 440, 568); },
    speed() { return 7 + r.level * .7 + (this.ants.length < 4 ? 2.5 : 0); },
    at(a) { const k = Math.min(1, this.k); return { x: (a.px + (a.x - a.px) * k) * S + 12, y: OY + (a.py + (a.y - a.py) * k) * S + 12 }; },
    step(a) { a.px = a.x; a.py = a.y; if (a.x < 0) { a.x++; return; } const n = a.x + a.d; if (n >= 0 && n < N && !this.cake[n + ',' + a.y]) { a.x = n; return; } a.d *= -1; if (a.y + a.v >= M || a.y + a.v < (a.low ? 18 : 0)) a.v *= -1; if (a.v < 0) a.low = true; a.y += a.v; delete this.cake[a.x + ',' + a.y]; },
    update(dt) {
      this.safe -= dt; const h = r.held; this.x = clamp(this.x + ((h.right ? 1 : 0) - (h.left ? 1 : 0)) * 280 * dt, 14, W - 14); this.y = clamp(this.y + ((h.down ? 1 : 0) - (h.up ? 1 : 0)) * 280 * dt, 440, 568);
      if ((this.cool -= dt) <= 0) { this.cool = .17; this.shots.push({ x: this.x, y: this.y - 24 }); r.sfx('shoot'); }
      this.k += this.speed() * dt; if (this.k >= 1) { this.k -= 1; this.ants.forEach(a => this.step(a)); }
      const w = this.wasp; if (w) { w.y += w.v * dt; w.x += Math.sin(r.t * 7) * 60 * dt; const cy = Math.floor((w.y - OY) / S); if (cy !== w.cy) { w.cy = cy; if (cy > 1 && cy < 20 && Math.random() < .3) this.cake[clamp(w.x / S | 0, 0, N - 1) + ',' + cy] = 3; } if (w.y > H + 20) this.wasp = null; } else if ((this.wt -= dt) <= 0) { this.wt = 9; this.wasp = { x: 30 + Math.random() * 300, y: -20, v: 120 + r.level * 10 }; }
      for (const s of this.shots) { s.y -= 620 * dt; const a = this.ants.find(a => { const q = this.at(a); return a.x >= 0 && Math.abs(q.x - s.x) < 13 && Math.abs(q.y - s.y) < 13; });
        if (a) { s.y = -99; this.ants.splice(this.ants.indexOf(a), 1); const q = this.at(a); r.gain(a.low ? 30 : 15, q.x, q.y); r.burst(q.x, q.y, '#5b2d2a', 8); r.sfx('pop', Math.random() * 6 | 0); if (a.y < M - 3) this.cake[a.x + ',' + a.y] = 3; continue; }
        if (w && Math.hypot(w.x - s.x, w.y - s.y) < 17) { s.y = -99; this.wasp = null; r.gain(120, w.x, w.y); r.burst(w.x, w.y, '#ffd84a', 14); r.sfx('good'); continue; }
        const k = (s.x / S | 0) + ',' + Math.floor((s.y - OY) / S); if (this.cake[k]) { s.y = -99; r.sfx('hit'); if (!--this.cake[k]) { delete this.cake[k]; r.gain(2); } } } this.shots = this.shots.filter(s => s.y > -10);
      const me = { x: this.x, y: this.y }; if (this.safe <= 0 && (this.ants.some(a => dist(this.at(a), me) < 20) || w && dist(w, me) < 22)) { r.burst(this.x, this.y, '#7a4a2f', 22); return r.lose('Ants in your pants'); } if (!this.ants.length) { r.gain(200); r.next('Picnic saved'); }
    },
    draw(c) {
      c.fillStyle = '#fff1df'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgb(226 74 90/.32)'; for (let i = 0; i < N; i += 2) c.fillRect(i * S, 0, S, H); for (let i = 0; i < 26; i += 2) c.fillRect(0, i * S, W, S); c.fillStyle = 'rgb(140 196 111/.35)'; c.fillRect(0, 428, W, 172);
      for (const k in this.cake) { const [i, j] = k.split(',').map(Number), x = i * S + 12, y = OY + j * S + 12, n = this.cake[k]; path(c, '#b8743f', [[x - 9, y + 1], [x + 9, y + 1], [x + 6, y + 10], [x - 6, y + 10]]); if (n > 1) { disc(c, x - 4, y - 1, 6, '#ff9fb8'); disc(c, x + 4, y - 1, 6, '#ff9fb8'); } if (n > 2) { disc(c, x, y - 5, 5.5, '#ffc2d2'); disc(c, x, y - 10, 2.8, '#e63950'); } }
      this.ants.forEach((a, i) => { const p = this.at(a), b = this.ants[i - 1], head = !b || Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 1, w = Math.sin(r.t * 22 + i) * 3; for (const s of [-1, 1]) { stroke(c, '#3d1a1c', 2.4, [[p.x, p.y], [p.x - 5 + w, p.y + s * 12]]); stroke(c, '#3d1a1c', 2.4, [[p.x, p.y], [p.x + 5 - w, p.y + s * 12]]); } disc(c, p.x, p.y, head ? 11 : 9.5, head ? '#8f3a32' : '#6b2b2a'); if (head) { eyes(c, p.x + a.d * 3, p.y - 1, 3.8, 4, a.d, 0); path(c, '#ffd84a', [[p.x - 6, p.y - 9], [p.x + 6, p.y - 9], [p.x, p.y - 21]]); } else disc(c, p.x - 3, p.y - 3, 2.5, '#a8564c'); });
      const w = this.wasp; if (w) { oval(c, w.x - 9, w.y - 6, 9, 5, '#e4f6ff', -.5); oval(c, w.x + 9, w.y - 6, 9, 5, '#e4f6ff', .5); oval(c, w.x, w.y, 9, 13, '#ffd23f'); for (const d of [-4, 2]) box(c, w.x - 9, w.y + d, 18, 3.5, 1, '#2b0a1e'); eyes(c, w.x, w.y + 8, 3.2, 4, 0, 1); }
      for (const s of this.shots) for (const [i, j] of [[0, 0], [-2, 7], [2, 4]]) disc(c, s.x + i, s.y + j, 2.3, '#3d2616');
      if (this.safe > 0 && r.t % .2 < .08) return; const { x, y } = this; oval(c, x, y + 22, 15, 5, 'rgb(43 10 30/.25)'); box(c, x - 13, y + 2, 26, 21, 6, '#8a4f2d'); box(c, x - 9, y - 8, 18, 14, 5, '#a8693d'); box(c, x - 12, y - 13, 24, 8, 4, '#8a4f2d'); disc(c, x, y - 18, 6, '#ffd84a'); eyes(c, x, y + 11, 4, 5.5, 0, -1);
    } }),
  bot(s) { const a = s.ants.filter(a => a.x >= 0).sort((a, b) => b.y - a.y)[0], me = { x: s.x, y: s.y }; if (!a) return; const q = s.at(a); let dx = clamp(q.x + a.d * 26 - s.x, -4, 4), dy = clamp(535 - s.y, -3, 3); for (const o of [...s.ants.map(a => s.at(a)), s.wasp || { x: 0, y: -99 }]) if (dist(o, me) < 62) { dx = o.x > s.x ? -4.5 : 4.5; if (s.x < 30) dx = 4.5; if (s.x > 330) dx = -4.5; dy = o.y > s.y ? -4 : 4; } s.drag(dx, dy); } });
}
