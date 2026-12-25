// Maze chase: a firefly lights every lamp in a hedge maze. Mazes are grown fresh each level.
{
const N = 15, M = 21, S = 24, OX = 0, OY = 60, OPP = { up: 'down', down: 'up', left: 'right', right: 'left' }, NAMES = Object.keys(DIRS);
function grow() { // half a maze, mirrored, then every dead end opened up so nobody gets trapped
  const g = Array.from({ length: M }, () => Array(N).fill(1)), open = (x, y) => { g[y][x] = 0; g[y][N - 1 - x] = 0; };
  const seen = new Set(), go = (x, y) => { seen.add(x + ',' + y); open(x, y); for (const [dx, dy] of Object.values(DIRS).sort(() => Math.random() - .5)) { const a = x + dx * 2, b = y + dy * 2; if (a < 1 || a > 7 || b < 1 || b > M - 2 || seen.has(a + ',' + b)) continue; open(x + dx, y + dy); go(a, b); } };
  go(7, 11);
  for (let y = 1; y < M; y += 2) for (let x = 1; x <= 7; x += 2) {
    const shut = Object.values(DIRS).filter(([dx, dy]) => g[y + dy][x + dx] && x + dx * 2 > 0 && y + dy * 2 > 0 && y + dy * 2 < M && x + dx * 2 < N);
    const ways = Object.values(DIRS).filter(([dx, dy]) => !g[y + dy][x + dx]).length; if (ways < 2 || Math.random() < .12) { const d = shut[Math.random() * shut.length | 0]; if (d) open(x + d[0], y + d[1]); }
  }
  g[9][0] = g[9][N - 1] = 0; return g;
}
add({ id: 'lamplighter', name: 'Lamplighter', style: 'Maze chase', color: '#a8d46f', bg: '#0f2a2e', crop: 60,
  how: [['Swipe', 'Turn. Keep your finger down and swipe again for the next corner.'], ['Lanterns', 'Dazzle the owls so you can chase them.'], ['Bat', 'Turns up on the second night and snuffs out lamps you have lit.']],
  make: r => ({
    start() {
      this.g = grow(); this.lit = this.g.map(w => w.map(() => 0)); this.left = 0; for (const w of this.g) for (const v of w) this.left += v ? 0 : 1;
      this.big = [[1, 3], [N - 2, 3], [1, M - 4], [N - 2, M - 4]].filter(([x, y]) => !this.g[y][x]); this.respawn();
    },
    respawn() {
      this.p = { x: 7, y: 17, d: null, want: null, k: 0 }; if (this.g[17][7]) this.p.y = 11; this.dazzle = 0; this.combo = 0; this.safe = 1.2;
      const kinds = ['hunt', 'wander', 'bat', 'ahead', 'hunt'].slice(0, Math.min(5, 1 + r.level));
      this.foes = kinds.map((kind, i) => ({ kind, x: [7, 5, 9, 1, 13][i], y: 1, d: 'left', k: 0, nap: i * 1.6, gone: 0 })); this.light(this.p.x, this.p.y);
    },
    ok(x, y, d) { const [a, b] = DIRS[d]; x += a; y += b; if (y === 9 && (x < 0 || x >= N)) return true; return this.g[y]?.[x] === 0; },
    light(x, y) {
      if (this.lit[y][x]) return; this.lit[y][x] = 1; this.left--; r.gain(10); r.sfx('tick', this.left % 5 * 2);
      const i = this.big.findIndex(b => b[0] === x && b[1] === y); if (i >= 0) { this.big.splice(i, 1); this.dazzle = Math.max(3.5, 7.5 - r.level * .5); this.combo = 0; r.sfx('good'); r.burst(x * S + 12, OY + y * S + 12, '#ffe27a', 16); }
      if (this.left <= 0) { r.gain(500); r.next('All lit'); }
    },
    swipe(d) { this.p.want = d; if (this.p.d && OPP[this.p.d] === d) this.flip(this.p); },
    flip(e) { const [a, b] = DIRS[e.d]; if (e.k > 0) { e.x = (e.x + a + N) % N; e.y += b; e.k = 1 - e.k; } e.d = OPP[e.d]; },
    glide(e, v, dt, pick) { // e.k runs 0 to 1 from this cell to the next
      if (!e.d) { pick(e); if (!e.d) return; }
      e.k += v * dt; if (e.k < 1) return; const [a, b] = DIRS[e.d]; e.x = (e.x + a + N) % N; e.y += b; e.k -= 1; pick(e); if (!e.d) e.k = 0;
    },
    pos(e) { const [a, b] = e.d ? DIRS[e.d] : [0, 0]; return { x: OX + (e.x + a * e.k) * S + 12, y: OY + (e.y + b * e.k) * S + 12 }; },
    update(dt) {
      const p = this.p; this.dazzle = Math.max(0, this.dazzle - dt); this.safe -= dt;
      this.glide(p, 6.3, dt, e => { if (e.d) this.light(e.x, e.y); if (e.want && this.ok(e.x, e.y, e.want)) e.d = e.want; else if (e.d && !this.ok(e.x, e.y, e.d)) e.d = null; });
      const P = this.pos(p), calm = r.t % 20 < 4;
      for (const f of this.foes) {
        if (f.nap > 0) { f.nap -= dt; continue; }
        const scared = this.dazzle > 0 && f.kind !== 'bat';
        this.glide(f, scared ? 3.2 : f.kind === 'bat' ? 4.2 : Math.min(6.2, 4.7 + r.level * .22), dt, e => {
          if (e.kind === 'bat' && this.lit[e.y][e.x] && Math.random() < .22) { this.lit[e.y][e.x] = 0; this.left++; }
          const a = p.d ? DIRS[p.d] : [0, 0], tx = p.x + (e.kind === 'ahead' ? a[0] * 4 : 0), ty = p.y + (e.kind === 'ahead' ? a[1] * 4 : 0);
          let o = NAMES.filter(d => d !== OPP[e.d] && this.ok(e.x, e.y, d)); if (!o.length) o = [OPP[e.d]];
          const far = d => Math.hypot(e.x + DIRS[d][0] - tx, e.y + DIRS[d][1] - ty);
          if (calm || e.kind === 'bat' || e.kind === 'wander' && Math.random() < .6) e.d = o[Math.random() * o.length | 0]; else e.d = o.sort((m, n) => scared ? far(n) - far(m) : far(m) - far(n))[0];
        });
        const q = this.pos(f); if (Math.hypot(q.x - P.x, q.y - P.y) < 15) {
          if (scared) { this.combo++; r.gain(200 * 2 ** (this.combo - 1), q.x, q.y, '#ffe27a'); r.burst(q.x, q.y, '#e8d7b8', 14); r.sfx('pop', this.combo * 3); Object.assign(f, { x: 7, y: 1, d: 'left', k: 0, nap: 4 }); }
          else if (this.safe <= 0) { r.burst(P.x, P.y, '#ffe27a', 20); r.lose(f.kind === 'bat' ? 'Batted away' : 'Hoot!'); return; }
        }
      }
    },
    draw(c) {
      c.fillStyle = '#0f2a2e'; c.fillRect(0, 0, W, H); disc(c, 306, 34, 17, '#f5efc9'); disc(c, 299, 30, 15, '#0f2a2e'); for (let i = 0; i < 14; i++) disc(c, (i * 83) % 290 + 8, (i * 37) % 48 + 6, 1.2, '#9fc7bf');
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
        const X = x * S, Y = OY + y * S;
        if (this.g[y][x]) { box(c, X - 1, Y + 1, S + 2, S + 2, 7, '#1c5a3c'); } else if (this.lit[y][x]) { c.fillStyle = '#5b5a2b'; c.fillRect(X, Y, S, S); }
      }
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
        const X = x * S + 12, Y = OY + y * S + 12;
        if (this.g[y][x]) { box(c, X - 12, Y - 13, 24, 21, 7, '#2f8a4d'); disc(c, X - 4, Y - 6, 4, '#4fb35f'); disc(c, X + 6, Y - 1, 3, '#4fb35f'); }
        else if (this.lit[y][x]) disc(c, X, Y, 3.4, '#ffe27a'); else disc(c, X, Y, 2.6, '#5d8f8c');
      }
      for (const [x, y] of this.big) { const X = x * S + 12, Y = OY + y * S + 12, k = 1 + Math.sin(r.t * 6) * .1; disc(c, X, Y, 13 * k, '#7a6a1f'); box(c, X - 6, Y - 8, 12, 15, 4, '#ff9f43'); box(c, X - 3, Y - 5, 6, 9, 2, '#fff3b0'); }
      for (const f of this.foes) {
        const q = this.pos(f), sc = this.dazzle > 0 && f.kind !== 'bat', [lx, ly] = DIRS[f.d]; if (f.nap > 0 && r.t % .4 < .2) continue;
        if (f.kind === 'bat') { const w = Math.sin(r.t * 18) * 5; path(c, '#7a4f8f', [[q.x, q.y - 4], [q.x - 14, q.y - 6 - w], [q.x - 10, q.y + 5], [q.x, q.y + 6], [q.x + 10, q.y + 5], [q.x + 14, q.y - 6 - w]]); disc(c, q.x, q.y, 7, '#7a4f8f'); eyes(c, q.x, q.y - 1, 2.4, 3, lx, ly); continue; }
        const col = sc ? (this.dazzle < 2 && r.t % .3 < .15 ? '#fff' : '#a9bfd6') : { hunt: '#c4553b', ahead: '#d99a3d', wander: '#b9718f' }[f.kind];
        path(c, col, [[q.x - 11, q.y - 13], [q.x - 3, q.y - 9], [q.x + 3, q.y - 9], [q.x + 11, q.y - 13], [q.x + 9, q.y]]); oval(c, q.x, q.y + 1, 11, 11, col); oval(c, q.x, q.y + 6, 6, 5, '#f3dfb9');
        if (sc) for (const s of [-4.5, 4.5]) stroke(c, '#1d1020', 2, [[q.x + s - 2.5, q.y - 3], [q.x + s + 2.5, q.y - 3]]); else eyes(c, q.x, q.y - 3, 4.6, 4.8, lx, ly, '#fff6d8'); path(c, '#f2b33d', [[q.x - 2.5, q.y + 1], [q.x + 2.5, q.y + 1], [q.x, q.y + 5]]);
      }
      const q = this.pos(this.p), f = Math.sin(r.t * 40) * 3; if (this.safe > 0 && r.t % .2 < .08) return; const [lx, ly] = this.p.d ? DIRS[this.p.d] : [0, 0];
      disc(c, q.x, q.y, 16, 'rgb(255 226 122/.28)'); oval(c, q.x - 7, q.y - 6, 7, 3.6 + f * .4, '#dff6ff', .5); oval(c, q.x + 7, q.y - 6, 7, 3.6 + f * .4, '#dff6ff', -.5); disc(c, q.x, q.y + 3, 7.5, '#ffd23f'); disc(c, q.x, q.y - 4, 6.5, '#3b2b4f'); eyes(c, q.x, q.y - 4, 2.6, 3, lx, ly);
    } }),
  bot(s) { // walk to the nearest dark cell, keeping clear of owls
    const p = s.p; if (p.d && p.k > .15 && p.k < .8) return; let x = p.x, y = p.y; if (p.d && p.k >= .8) { x = (x + DIRS[p.d][0] + N) % N; y += DIRS[p.d][1]; }
    const bad = new Set(); if (s.dazzle < .6) for (const f of s.foes) if (f.nap < .5) for (const d of [null, ...NAMES]) bad.add((f.x + (d ? DIRS[d][0] : 0)) + ',' + (f.y + (d ? DIRS[d][1] : 0)));
    const q = [[x, y, null]], seen = new Set([x + ',' + y]); let way = null;
    while (q.length) { const [a, b, f] = q.shift(); if (f && !s.lit[b][a]) { way = f; break; } for (const d of NAMES) { if (!s.ok(a, b, d)) continue; const u = (a + DIRS[d][0] + N) % N, v = b + DIRS[d][1], k = u + ',' + v; if (seen.has(k) || bad.has(k)) continue; seen.add(k); q.push([u, v, f || d]); } }
    way ||= NAMES.find(d => s.ok(x, y, d) && !bad.has((x + DIRS[d][0]) + ',' + (y + DIRS[d][1]))); if (way && way !== p.want) s.swipe(way);
  } });
}
