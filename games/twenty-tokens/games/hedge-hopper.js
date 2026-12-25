// Road crossing: a hedgehog goes to tea, over the cycle lanes and across a canal.
{
const S = 40, OY = 48, HOME = [0, 2, 4, 6, 8], ink = '#2b0a1e'; // rows: 0 tea tables, 1-5 canal, 6 verge, 7-11 street, 12 start
const LANES = { 11: ['bike', 58, 1, 3], 10: ['van', -44, 2, 2], 9: ['bike', 92, 1, 2], 8: ['tram', -70, 4, 1], 7: ['van', 62, 2, 2], 5: ['barge', -34, 3, 2], 4: ['swan', 46, 2, 3], 3: ['barge', 56, 4, 2], 2: ['swan', -40, 2, 3], 1: ['barge', 38, 3, 2] };
add({ id: 'hedge-hopper', name: 'Hedge Hopper', style: 'Road crossing', color: '#8fd694', bg: '#6cab5c', crop: 60, shot: 240,
  how: [['Tap', 'Hop forward.'], ['Swipe', 'Hop left, right or back.'], ['Street', 'Dodge the bikes, vans and tram.'], ['Canal', 'Ride barges and swans. Swans dive when they turn pale.']],
  make: r => ({
    start() { this.full = {}; this.cake = 0; this.lanes = {}; for (const y in LANES) { const [k, v, w, n] = LANES[y], gap = Math.max(k === 'tram' ? 460 : 0, (W + w * S + 60) / n); this.lanes[y] = { k, v: v * (1 + (r.level - 1) * .13), w: w * S, len: gap * n, xs: Array.from({ length: n }, (_, i) => i * gap + y * 31 % 60) }; } this.respawn(); },
    respawn() { this.p = { x: 180, y: 12, fx: 180, fy: 12, k: 1, face: 'up', far: 12 }; this.time = Math.max(22, 42 - r.level * 2); },
    items(y) { const l = this.lanes[y]; return l ? l.xs.map(x => { x = ((x + l.v * r.t) % l.len + l.len) % l.len - l.w - 20; return { x, w: l.w, k: l.k, under: l.k === 'swan' ? (r.t + x * 0 + y) % 6 : 0 }; }) : []; },
    tap() { this.swipe('up'); },
    swipe(d) { const p = this.p; if (p.k < .75) { this.queue = d; return; } const [a, b] = DIRS[d], x = p.x + a * S, y = p.y + b; if (x < 12 || x > W - 12 || y > 12) return; Object.assign(p, { fx: p.x, fy: p.y, x, y, k: 0, face: d }); r.sfx('hop'); if (y < p.far) { p.far = y; r.gain(10); } },
    update(dt) {
      const p = this.p; p.k = Math.min(1, p.k + dt * 8.5); if (p.k >= .75 && this.queue) { const q = this.queue; this.queue = null; this.swipe(q); } if ((this.time -= dt) <= 0) return r.lose('Tea went cold');
      const X = p.x, die = (m, col) => { r.burst(X, OY + p.y * S + 20, col, 20); r.lose(m); };
      if (p.y >= 7 && p.y <= 11) { if (this.items(p.y).some(o => X + 11 > o.x && X - 11 < o.x + o.w)) return die('Beep beep', '#c98f5a'); }
      else if (p.y >= 1 && p.y <= 5 && p.k >= .6) { const o = this.items(p.y).find(o => X > o.x - 5 && X < o.x + o.w + 5); if (!o || o.under > 5) return die('Splash', '#bfe9ff'); const v = this.lanes[p.y].v * dt; p.x += v; p.fx += v; if (p.x < 4 || p.x > W - 4) return die('Swept away', '#bfe9ff'); }
      else if (p.y === 0 && p.k >= .9) { const i = HOME.reduce((b, h) => Math.abs(h * S + 20 - X) < Math.abs(b * S + 20 - X) ? h : b); if (Math.abs(i * S + 20 - X) > 24 || this.full[i]) return die(this.full[i] ? 'Seat taken' : 'Into the hedge', '#4f9a55'); this.full[i] = 1; r.gain(100 + (this.time | 0) * 5, X, OY + 30); r.sfx('good'); r.burst(X, OY + 20, '#ffd6e2', 14); if (HOME.every(h => this.full[h])) { r.gain(500); r.next('Tea time'); } else this.respawn(); }
    },
    draw(c) {
      c.fillStyle = '#6cab5c'; c.fillRect(0, 0, W, H); box(c, 0, 0, W, OY + 8, 0, '#3f7d47'); for (let x = 0; x < 13; x++) disc(c, x * 30, 40, 17, '#4f9a55'); box(c, 14, 12, 332, 12, 6, '#2d5c35'); box(c, 14, 12, Math.max(12, 332 * Math.max(0, this.time) / Math.max(22, 42 - r.level * 2)), 12, 6, this.time < 8 ? '#ff6b6b' : '#ffd84a');
      const row = (a, b, col) => { c.fillStyle = col; c.fillRect(0, OY + a * S, W, (b - a) * S); }; row(0, 1, '#4f9a55'); for (const h of HOME) { const x = h * S; box(c, x + 1, OY + 3, 38, 37, 8, '#b9dd8c'); box(c, x + 5, OY + 16, 30, 7, 3, '#fff'); stroke(c, '#a8693d', 3, [[x + 20, OY + 22], [x + 20, OY + 34]]); if (this.full[h]) this.hog(c, x + 20, OY + 18, 'down', .8); else { box(c, x + 14, OY + 8, 11, 9, 3, '#ff8fab'); stroke(c, '#ffffffaa', 1.5, [[x + 19, OY + 5], [x + 21, OY + 1]]); } }
      row(1, 6, '#3f9fc4'); for (let y = 1; y < 6; y++) for (let i = 0; i < 4; i++) { const x = ((i * 97 + y * 53 + r.t * (this.lanes[y].v * .5)) % 400 + 400) % 400 - 20; box(c, x, OY + y * S + 18 + i % 2 * 8, 18, 3, 2, '#7cc7e0'); } row(6, 7, '#8cc46f'); row(12, 14, '#8cc46f'); for (let x = 10; x < W; x += 44) { for (const y of [6, 12]) { disc(c, x + y, OY + y * S + 26, 3.5, '#fff'); disc(c, x + y, OY + y * S + 26, 1.5, '#ffd84a'); } }
      row(7, 12, '#7b6470'); row(9, 10, '#a4574f'); row(11, 12, '#a4574f'); for (let y = 8; y < 12; y++) for (let x = 0; x < W; x += 40) box(c, x + 8, OY + y * S - 1.5, 20, 3, 1, '#d9c6c0'); c.fillStyle = '#4c3b46'; c.fillRect(0, OY + 8 * S + 9, W, 2); c.fillRect(0, OY + 8 * S + 30, W, 2);
      for (const y in this.lanes) for (const o of this.items(y)) if (o.x < W && o.x + o.w > 0) this.thing(c, o, OY + y * S, Math.sign(this.lanes[y].v), +y);
      const p = this.p, k = p.k, x = p.fx + (p.x - p.fx) * k, y = p.fy + (p.y - p.fy) * k; oval(c, x, OY + y * S + 34, 12, 4, 'rgb(43 10 30/.25)'); this.hog(c, x, OY + y * S + 21 - Math.sin(k * Math.PI) * 13, p.face, 1);
    },
    thing(c, o, y, d, row) {
      const m = o.x + o.w / 2; at(c, m, y + 20, 0, () => { const h = o.w / 2;
        if (o.k === 'bike') { for (const s of [-11, 11]) { c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(s, 9, 7.5, 0, TAU); c.stroke(); } stroke(c, '#ffd84a', 3, [[-11, 9], [-2, -1], [8, -1], [11, 9]]); stroke(c, '#2f6fb0', 7, [[-3, -3], [3, -13]]); stroke(c, '#2b3a67', 5, [[-2, -2], [4, 8]]); stroke(c, '#f0b58c', 3, [[3, -11], [10, -4]]); disc(c, 5, -18, 5.5, '#f0b58c'); c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(5, -19, 6, Math.PI, TAU); c.fill(); }
        else if (o.k === 'van') { box(c, -h + 3, -15, o.w - 6, 28, 6, row === 7 ? '#3fb5a3' : '#ff9f43'); box(c, h - 25, -10, 18, 11, 3, '#dff6ff'); at(c, -10, 0, 0, () => label(c, row === 7 ? 'fish' : 'buns', 0, 0, 14, '#fff', false), d, 1); disc(c, -h + 17, 13, 6, ink); disc(c, h - 17, 13, 6, ink); }
        else if (o.k === 'tram') { box(c, -h, -17, o.w, 32, 8, '#e8424f'); box(c, -h, 3, o.w, 6, 0, '#fff1df'); for (let i = 0; i < 5; i++) box(c, -h + 10 + i * 30, -12, 22, 12, 3, '#dff6ff'); }
        else if (o.k === 'barge') { c.fillStyle = '#7a3e2a'; c.beginPath(); c.roundRect(-h, -12, o.w, 28, [6, 18, 18, 6]); c.fill(); box(c, -h + 4, -9, o.w - 16, 20, 4, '#d99a5b'); for (let i = 1; i < o.w / 22 - 1; i++) stroke(c, '#b87840', 1.5, [[-h + 4 + i * 22, -9], [-h + 4 + i * 22, 11]]); box(c, -h + 6, -7, 15, 16, 3, '#3fb5a3'); }
        else if (o.under > 5) { for (const s of [-20, 20]) { c.strokeStyle = '#bfe9ff'; c.lineWidth = 2; c.beginPath(); c.ellipse(s, 4, 13, 6, 0, 0, TAU); c.stroke(); } }
        else { c.globalAlpha = o.under > 3.8 ? (r.t % .3 < .15 ? .35 : .7) : 1; for (const s of [-20, 20]) { oval(c, s - 2, 5, 18, 11, '#fff'); oval(c, s - 5, 2, 11, 6, '#e3e8f2'); stroke(c, '#fff', 5, [[s + 11, 3], [s + 14, -9], [s + 9, -13]]); path(c, '#ff9f43', [[s + 12, -15], [s + 19, -11], [s + 12, -9]]); disc(c, s + 11, -13, 1.4, ink); } c.globalAlpha = 1; } }, d, 1);
    },
    hog(c, x, y, f, s) { at(c, x, y, { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[f], () => { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; path(c, '#5b3a2a', [[Math.cos(a - .25) * 11, Math.sin(a - .25) * 11 + 2], [Math.cos(a) * 17, Math.sin(a) * 17 + 2], [Math.cos(a + .25) * 11, Math.sin(a + .25) * 11 + 2]]); } disc(c, 0, 2, 13, '#7d5238'); oval(c, 0, -9, 8, 8, '#f0cfa0'); disc(c, 0, -16, 2.6, ink); disc(c, -4, -10, 1.8, ink); disc(c, 4, -10, 1.8, ink); for (const [i, j] of [[-5, 3], [5, 3], [0, 8], [0, 0]]) stroke(c, '#5b3a2a', 2, [[i, j], [i, j + 4]]); }, s); }
  }),
  bot(s, r) { // searches a few seconds ahead, over where everything will be, for a safe way to the next row
    const p = s.p; if (p.k < 1 || r.freeze > 0) return; if (s.plan?.length && s.planned === p) { if (r.t >= s.plan[0][0]) { const d = s.plan.shift()[1]; if (d) s.swipe(d); } return; }
    const now = r.t, at = (y, t) => { const keep = r.t; r.t = t; const o = s.items(y); r.t = keep; return o; }, dt = .2, cache = {}, items = (y, i) => cache[y + '|' + i] ||= at(y, now + i * dt / 2);
    const safe = (x, y, i) => { if (x < 12 || x > W - 12 || y > 12) return false; const o = items(y, i); if (y >= 7 && y <= 11) return !o.some(o => x + 15 > o.x && x - 15 < o.x + o.w); if (y >= 1 && y <= 5) return o.some(o => x > o.x && x < o.x + o.w && o.under < 4.9); return y !== 0 || HOME.some(h => !s.full[h] && Math.abs(h * S + 20 - x) < 18); };
    let q = [[p.x, p.y, []]], best = null; const goal = p.far > 6 ? 6 : 0;
    for (let i = 0; i < 40 && !best && q.length; i++) { const seen = new Set(), n = []; for (const [x, y, way] of q) for (const d of ['up', null, 'left', 'right', 'down']) { const [a, b] = d ? DIRS[d] : [0, 0], y2 = y + b, v = (s.lanes[y2]?.k && y2 < 6 ? s.lanes[y2].v : 0), x0 = x + a * S, x1 = x0 + v * dt / 2, x2 = x0 + v * dt; if (!safe(x1, y2, i * 2 + 1) || !safe(x2, y2, i * 2 + 2) || y2 === 6 && goal === 0 && y < 6) continue; const k = y2 + ',' + Math.round(x2 / 8); if (seen.has(k)) continue; seen.add(k); const w = [...way, [now + i * dt, d]]; if (y2 === goal) { best = w; break; } n.push([x2, y2, w]); } q = n; }
    if (best) { s.plan = best; s.planned = p; }
  } });
}
