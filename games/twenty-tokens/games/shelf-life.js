// Falling pieces: load the bakery shelves. Pieces have three to five cells, and a shelf that is mostly one flavour pays triple.
{
const C = 9, R = 17, S = 31, X0 = 6, Y0 = 62;
const SET = [['###', 6], ['##/#.', 6], ['##/##', 7], ['###/.#.', 7], ['##./.##', 5], ['.##/##.', 5], ['###/#..', 6], ['###/..#', 6], ['##/##/#.', 2], ['#.#/###', 1]].map(([s, w]) => ({ m: s.split('/').map(l => [...l].map(q => q === '#' ? 1 : 0)), w }));
const FL = [['#ff7a8a', '#d9485f', '#ffb8c0'], ['#ffc34d', '#db9420', '#ffe3a3'], ['#8a5a3c', '#64402a', '#b98561'], ['#9fd56e', '#6fa840', '#cdf0a8'], ['#b79be8', '#8a6cc4', '#dccbfa']];
const deal = () => { let k = Math.random() * SET.reduce((a, b) => a + b.w, 0); const p = SET.find(q => (k -= q.w) < 0) || SET[0]; return { m: p.m, f: 1 + Math.random() * FL.length | 0 }; };
const turn = m => m[0].map((_, i) => m.map(w => w[i]).reverse());
const bun = (c, x, y, s, f, dim) => { const [a, b, l] = FL[f - 1]; if (dim) { c.strokeStyle = l; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 3, y + 3, s - 6, s - 6, 7); c.stroke(); return; } box(c, x + 1, y + 1, s - 2, s - 2, 8, b); box(c, x + 1, y + 1, s - 2, s - 6, 8, a); c.fillStyle = l;
  if (f === 1) disc(c, x + s / 2, y + s / 2 - 2, s * .16, '#fff'); else if (f === 2) for (const i of [-1, 0, 1]) stroke(c, l, 2, [[x + s / 2 + i * 7 - 2, y + 8], [x + s / 2 + i * 7 + 2, y + s - 11]]); else if (f === 3) for (const [i, j] of [[9, 9], [20, 11], [13, 19]]) disc(c, x + i * s / 31, y + j * s / 31, 2.3, l); else if (f === 4) oval(c, x + s / 2, y + s / 2 - 2, s * .24, s * .12, l, -.6); else box(c, x + s * .3, y + s * .28, s * .4, s * .3, 3, l); };
add({ id: 'shelf-life', name: 'Shelf Life', style: 'Falling blocks', color: '#ffc34d', bg: '#5b2333', crop: 150, shot: 2400, nolives: true, repeat: true,
  how: [['Drag', 'Slide the pastry left, right or down.'], ['Tap', 'Turn it.'], ['Flick down', 'Drop it straight away.'], ['Next box', 'Tap it to swap. Five of one flavour on a shelf pays triple.']],
  make: r => ({
    start() { this.b = Array.from({ length: R }, () => Array(C).fill(0)); this.lines = 0; this.nx = deal(); this.swap = true; this.gone = null; this.spawn(); },
    spawn(p) { p ||= this.nx; if (p === this.nx) this.nx = deal(); this.p = { m: p.m, f: p.f, x: (C - p.m[0].length) >> 1, y: 0 }; this.acc = 0; this.rest = 0; this.kicks = 0; this.ax = this.ay = 0; if (this.hit(this.p)) r.end('Shop is full'); },
    hit(p, dx = 0, dy = 0, m = p.m) { return m.some((w, j) => w.some((v, i) => v && (p.x + i + dx < 0 || p.x + i + dx >= C || p.y + j + dy >= R || this.b[p.y + j + dy]?.[p.x + i + dx]))); },
    move(d) { if (this.gone || this.hit(this.p, d)) return false; this.p.x += d; if (this.kicks++ < 12) this.rest = 0; r.sfx('tick'); return true; },
    down() { if (this.gone) return false; if (this.hit(this.p, 0, 1)) return false; this.p.y++; this.acc = 0; this.rest = 0; return true; },
    tap(x, y) { if (this.gone) return; if (x > 292 && y > 40 && y < 190) { if (this.swap) { const now = { m: this.p.m, f: this.p.f }, n = this.nx; this.nx = now; this.spawn({ ...n }); this.swap = false; r.sfx('good'); } return; }
      const m = turn(this.p.m); for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) if (!this.hit(this.p, a, b, m)) { this.p.m = m; this.p.x += a; this.p.y += b; if (this.kicks++ < 12) this.rest = 0; r.sfx('hop'); return; } },
    press() { this.ax = this.ay = 0; this.mode = null; },
    drag(dx, dy) { this.ax += dx; this.ay += dy; if (!this.mode && Math.hypot(this.ax, this.ay) > 10) this.mode = Math.abs(this.ax) >= Math.abs(this.ay) ? 'x' : 'y';
      if (this.mode === 'x') { this.ay = 0; while (Math.abs(this.ax) > 25) { const d = Math.sign(this.ax); this.ax -= d * 25; if (!this.move(d)) { this.ax = 0; break; } } }
      else if (this.mode === 'y') { if (Math.abs(this.ax) > 34) { this.mode = 'x'; return; } while (this.ay > 24) { this.ay -= 24; if (!this.down()) break; } } },
    release(vx, vy) { if (vy > 850 && vy > Math.abs(vx) * 1.6 && this.mode !== 'x') this.slam(); },
    swipe(d, f) { if (f) return; if (d === 'left') this.move(-1); if (d === 'right') this.move(1); if (d === 'down') this.down(); if (d === 'up') this.slam(); },
    slam() { if (this.gone) return; let n = 0; while (!this.hit(this.p, 0, 1)) { this.p.y++; n++; } r.gain(n * 2); r.shake = .1; this.lock(); },
    lock() {
      const p = this.p; p.m.forEach((w, j) => w.forEach((v, i) => { if (v && p.y + j >= 0) this.b[p.y + j][p.x + i] = p.f; })); r.sfx('hit'); this.swap = true;
      const full = this.b.map((w, i) => w.every(Boolean) ? i : -1).filter(i => i >= 0); if (!full.length) return this.spawn();
      let pts = [0, 100, 300, 600, 1000, 1500][full.length] * r.level, five = 0; for (const i of full) { if (FL.some((_, f) => this.b[i].filter(v => v === f + 1).length >= 5)) five++; this.b[i].forEach((v, x) => r.burst(X0 + x * S + 15, Y0 + i * S + 15, FL[v - 1][0], 3, 120)); }
      pts += five * 200 * r.level; r.gain(pts, 145, Y0 + full[0] * S, '#ffe3a3'); if (five) r.say('Flavour bonus', .9); r.sfx('good'); this.gone = { full, t: .22 }; this.lines += full.length;
    },
    update(dt) {
      if (this.gone) { if ((this.gone.t -= dt) > 0) return; this.b = this.b.filter((_, i) => !this.gone.full.includes(i)); while (this.b.length < R) this.b.unshift(Array(C).fill(0)); this.gone = null; const l = 1 + (this.lines / 8 | 0); if (l > r.level) { r.level = l; r.say('Speed ' + l, .8); r.sfx('level'); } return this.spawn(); }
      const v = Math.max(.07, .85 * .84 ** (r.level - 1)); if (this.hit(this.p, 0, 1)) { this.acc = 0; if ((this.rest += dt) > .5) this.lock(); } else if ((this.acc += dt) > v) { this.acc -= v; this.p.y++; }
    },
    draw(c) {
      c.fillStyle = '#5b2333'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff1df' : '#ef5d60'; c.beginPath(); c.roundRect(i * 40, -10, 40, 54, [0, 0, 20, 20]); c.fill(); }
      box(c, X0 - 4, Y0 - 4, C * S + 8, R * S + 8, 10, '#3a1420'); for (let y = 0; y < R; y++) { c.fillStyle = y % 2 ? '#74344a' : '#6b2d42'; c.fillRect(X0, Y0 + y * S, C * S, S); c.fillStyle = '#4d1c2c'; c.fillRect(X0, Y0 + y * S + S - 3, C * S, 3); }
      this.b.forEach((w, y) => { const fl = this.gone?.full.includes(y); w.forEach((v, x) => { if (fl) box(c, X0 + x * S, Y0 + y * S, S, S, 6, '#fff'); else if (v) bun(c, X0 + x * S, Y0 + y * S, S, v); }); });
      const p = this.p; if (!this.gone) { let d = 0; while (!this.hit(p, 0, d + 1)) d++; p.m.forEach((w, j) => w.forEach((v, i) => { if (v) bun(c, X0 + (p.x + i) * S, Y0 + (p.y + j + d) * S, S, p.f, true); })); p.m.forEach((w, j) => w.forEach((v, i) => { if (v) bun(c, X0 + (p.x + i) * S, Y0 + (p.y + j) * S, S, p.f); })); }
      label(c, 'Next', 324, 74, 17, '#fff1df', false); box(c, 294, 88, 61, 78, 12, '#fff1df'); const n = this.nx.m, s = 17; n.forEach((w, j) => w.forEach((v, i) => { if (v) bun(c, 324.5 - n[0].length * s / 2 + i * s, 127 - n.length * s / 2 + j * s, s, this.nx.f); }));
      label(c, 'Speed', 324, 200, 15, '#fff1df', false); label(c, r.level, 324, 224, 26, '#ffc34d', false); label(c, 'Shelves', 324, 262, 14, '#fff1df', false); label(c, this.lines, 324, 286, 26, '#ffc34d', false);
    } }),
  bot(s, r) { // try every spot and take the flattest one
    if (s.gone || r.freeze > 0 || s.plan === s.p) return; s.plan = s.p; let best = null, m = s.p.m;
    for (let t = 0; t < 4; t++, m = turn(m)) for (let x = 0; x <= C - m[0].length; x++) { const p = { m, x, y: s.p.y, f: 1 }; if (s.hit(p)) continue; while (!s.hit(p, 0, 1)) p.y++; const b = s.b.map(w => [...w]); m.forEach((w, j) => w.forEach((v, i) => { if (v && p.y + j >= 0) b[p.y + j][x + i] = 1; }));
      const L = b.filter(w => w.every(Boolean)).length, h = Array.from({ length: C }, (_, i) => { const k = b.findIndex(w => w[i]); return k < 0 ? 0 : R - k; }); let holes = 0; for (let i = 0; i < C; i++) { let top = 0; for (let j = 0; j < R; j++) { if (b[j][i]) top = 1; else if (top) holes++; } }
      const v = L * 8 - holes * 7 - h.reduce((a, q) => a + q, 0) * .5 - h.reduce((a, q, i) => a + (i ? Math.abs(q - h[i - 1]) : 0), 0) * .5; if (!best || v > best.v) best = { v, m, x }; }
    if (best) { s.p.m = best.m; s.p.x = best.x; if (r.t > 1) s.slam(); }
  } });
}
