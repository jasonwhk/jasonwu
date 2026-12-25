// The rules, without any drawing. Lengths are in cells. The fence runs along the lines between cells, so walkers move from node to node.
export const DT = 1 / 120, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]; // right, down, left, up
const back = d => (d + 2) % 4, hyp = Math.hypot;
const SPEED = 14, GOAT = 6, SAFE = 1.8;

export class Game {
  // L: { goal, bulls, calves, hens, rooster, pace, aim, treats, cut: [[x0, y0, x1, y1] as fractions] }
  constructor(L, W, H, rand = Math.random, lives = 3) {
    Object.assign(this, { L, W, H, rand, lives, t: 0, state: 'play', ev: [], lost: 0, claimed: 0, siesta: 0, corn: 0, churro: 0, hold: 0, safe: 0, treats: [], nextTreat: 6 });
    this.own = new Uint16Array(W * H); this.regions = [];
    for (const [a, b, c, d] of L.cut || []) this.box(Math.round(a * W), Math.round(b * H), Math.round(c * W), Math.round(d * H));
    this.total = this.own.reduce((n, v) => n + !v, 0);
    this.line = []; this.goat = null;
    let x = Math.round(W / 2), y = H; while (!this.active(x, y)) y--;
    this.pig = { x, y, d: 0, p: 0, want: -1, wantT: 0, halt: true, face: 1 };
    this.beasts = [];
    const n = L.bulls + (L.calves || 0);
    for (let i = 0; i < n; i++) { const calf = i >= L.bulls, a = this.spot(4, 12); this.beasts.push({ calf, x: a[0], y: a[1], a: this.rand() * 6.28, turn: 0, r: calf ? 1.1 : 1.7, mode: 'walk', t: 1.5 + this.rand() * 2, face: i % 2 ? 1 : -1, clr: null }); }
    this.hens = [];
    for (let i = 0; i < (L.hens || 0) + (L.rooster || 0); i++) { const s = this.perch(x, y, i); this.hens.push({ ...s, d: 0, p: 0, dir: i % 2 ? 1 : -1, face: 1, rooster: i >= (L.hens || 0), think: 2 + i, fly: null }); this.setOff(this.hens[i]); }
    for (let i = 0; i < Math.min(2, L.treats || 0); i++) this.drop();
  }
  box(x0, y0, x1, y1) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.own[y * this.W + x] = 1; }
  free(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H && !this.own[y * this.W + x]; }
  // How many of the two cells beside this edge still belong to the bull: 0 is farmland, 1 is the fence, 2 is open field.
  edge(x, y, d) {
    if (d === 2) return this.edge(x - 1, y, 0); if (d === 3) return this.edge(x, y - 1, 1);
    return d === 0 ? this.free(x, y - 1) + this.free(x, y) : this.free(x - 1, y) + this.free(x, y);
  }
  active(x, y) { const n = this.free(x, y) + this.free(x - 1, y) + this.free(x, y - 1) + this.free(x - 1, y - 1); return n > 0 && n < 4; }
  get pct() { return this.claimed / this.total * 100; }
  spot(clear, away = 0) { // a free place to put something
    let best = null, most = -1;
    for (let i = 0; i < 300; i++) {
      const x = 1 + this.rand() * (this.W - 2), y = 1 + this.rand() * (this.H - 2), c = this.clearance(x, y, clear); if (!c) continue;
      const near = Math.min(...[this.pig, ...this.beasts].filter(Boolean).map(b => hyp(b.x - x, b.y - y))), s = c / clear + Math.min(1, near / (away || 1)); if (s > most) { most = s; best = [x, y]; } if (s >= 2) break;
    }
    return best || [this.W / 2, this.H / 2];
  }
  perch(px, py, n) { // a far place on the fence, spread out
    const all = this.fence(), far = all.filter(([x, y]) => hyp(x - px, y - py) > Math.min(this.W, this.H) * .6 && this.hens.every(h => hyp(h.x - x, h.y - y) > 8)), a = (far.length ? far : all); const [x, y] = a[Math.floor(this.rand() * a.length)]; return { x, y };
  }
  fence() { const o = []; for (let y = 0; y <= this.H; y++) for (let x = 0; x <= this.W; x++) if (this.active(x, y)) o.push([x, y]); return o; }
  clearance(x, y, max = 2) { // how far the nearest fence is
    let best = max; const cx = Math.floor(x), cy = Math.floor(y), n = Math.ceil(max); if (!this.free(cx, cy)) return 0;
    for (let j = cy - n; j <= cy + n; j++) for (let i = cx - n; i <= cx + n; i++) if (!this.free(i, j)) best = Math.min(best, hyp(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1)));
    return best;
  }
  pos(q) { return [q.x + DX[q.d] * q.p, q.y + DY[q.d] * q.p]; }

  /* ---------- The beaver ---------- */
  steer(d) { const q = this.pig; if (this.state !== 'play') return; q.want = d; q.wantT = .5; q.halt = false; }
  stop() { if (this.state === 'play') { this.pig.halt = true; this.pig.want = -1; } }
  decide() {
    const q = this.pig, w = q.want;
    if (this.line.length) {
      const ok = d => { if (this.edge(q.x, q.y, d) !== 2) return false; const x = q.x + DX[d], y = q.y + DY[d], i = this.line.findIndex(n => n[0] === x && n[1] === y); return i < 0 || (i === 0 && this.line.length > 2); };
      if (w >= 0 && ok(w)) { if (q.d !== w) this.ev.push({ t: 'turn' }); q.d = w; q.want = -1; } else if (!ok(q.d)) { q.halt = true; q.want = -1; return false; }
      return true;
    }
    if (w >= 0) {
      const e = this.edge(q.x, q.y, w);
      if (e) { q.d = w; q.want = -1; if (e === 2) { this.line = [[q.x, q.y]]; this.still = 0; this.ev.push({ t: 'start' }); } return true; }
    }
    if (this.edge(q.x, q.y, q.d) === 1) return true;
    const turns = [1, 3].map(k => (q.d + k) % 4).filter(d => this.edge(q.x, q.y, d) === 1);
    q.d = turns.length ? turns[Math.floor(this.rand() * turns.length)] : back(q.d);
    return this.edge(q.x, q.y, q.d) === 1;
  }
  walk(dt) {
    const q = this.pig; if (q.want >= 0 && (q.wantT -= dt) < 0) q.want = -1;
    if (q.halt) return;
    if (!this.line.length && q.p > 0 && q.want === back(q.d)) { q.x += DX[q.d]; q.y += DY[q.d]; q.d = q.want; q.p = 1 - q.p; q.want = -1; }
    let go = SPEED * (this.churro > 0 ? 1.4 : 1) * dt;
    while (go > 0) {
      if (q.p === 0 && !this.decide()) return;
      if (DX[q.d]) q.face = DX[q.d];
      const m = Math.min(go, 1 - q.p); q.p += m; go -= m;
      if (q.p > .9999) {
        q.x += DX[q.d]; q.y += DY[q.d]; q.p = 0;
        if (this.line.length) { this.line.push([q.x, q.y]); this.ev.push({ t: 'tap' }); if (this.active(q.x, q.y)) { this.close(); return; } }
      }
    }
  }
  close() {
    const { W, H, pig } = this, walls = new Set(); // cells that the new fence keeps apart
    for (let i = 1; i < this.line.length; i++) {
      const [ax, ay] = this.line[i - 1], [bx, by] = this.line[i], x = Math.min(ax, bx), y = Math.min(ay, by);
      const [p, q] = ay === by ? [(y - 1) * W + x, y * W + x] : [y * W + x - 1, y * W + x]; walls.add(p * W * H + q);
    }
    const seen = new Uint8Array(W * H), flood = (x, y, mark) => {
      const st = [[x, y]]; seen[y * W + x] = mark;
      while (st.length) { const [cx, cy] = st.pop(), a = cy * W + cx; for (let d = 0; d < 4; d++) { const nx = cx + DX[d], ny = cy + DY[d], b = ny * W + nx; if (this.free(nx, ny) && !seen[b] && !walls.has(Math.min(a, b) * W * H + Math.max(a, b))) { seen[b] = mark; st.push([nx, ny]); } } }
    };
    let herds = 0; for (const b of this.beasts) if (!b.calf && b.mode !== 'penned') { const x = Math.floor(b.x), y = Math.floor(b.y); if (!seen[y * W + x]) flood(x, y, ++herds); }
    const size = [0, 0, 0]; for (const m of seen) size[m]++;
    const keep = herds > 1 && size[2] > size[1] ? 2 : 1; // two bulls apart: the smaller part is won, bull and all
    const id = this.regions.length + 2, cells = []; for (let i = 0; i < W * H; i++) if (!this.own[i] && seen[i] !== keep) cells.push(i);
    for (const i of cells) this.own[i] = id; this.claimed += cells.length; this.line = []; this.goat = null;
    const inside = q => this.own[Math.floor(q.y) * W + Math.floor(q.x)] === id;
    this.regions.push({ id, n: cells.length, squares: this.squares(id) });
    this.ev.push({ t: 'close', n: cells.length, pct: cells.length / this.total * 100, x: pig.x, y: pig.y });
    for (const b of this.beasts) if (b.mode !== 'penned' && inside(b)) { b.mode = 'penned'; this.ev.push({ t: 'pen', x: b.x, y: b.y, calf: b.calf }); }
    for (const q of this.treats) if (inside(q)) { q.gone = true; this[q.k] = { siesta: 6, corn: 9, churro: 9 }[q.k]; if (q.k === 'corn') for (const h of this.hens) h.fly = null; this.ev.push({ t: 'treat', k: q.k, x: q.x, y: q.y }); }
    this.treats = this.treats.filter(q => !q.gone);
    for (const h of this.hens) if (!h.fly && this.edge(h.x, h.y, h.d) !== 1) this.flutter(h);
    for (const h of this.hens) if (h.fly && !this.active(h.fly.x, h.fly.y)) { const [x, y] = this.where(h); h.x = x; h.y = y; h.fly = null; this.flutter(h); }
    if (this.pct >= this.L.goal) { this.state = 'won'; this.ev.push({ t: 'won' }); }
  }
  squares(id) { // the biggest squares inside a new field, up to four: something gets built on each
    const o = [], taken = new Set(); while (o.length < 4) { const q = this.square(id, taken); if (o.length && q.s < 6) break; o.push(q); for (let y = q.y - 1; y <= q.y + q.s; y++) for (let x = q.x - 1; x <= q.x + q.s; x++) taken.add(y * this.W + x); q.s = Math.min(q.s, 20 - o.length * 3); } return o;
  }
  square(id, taken) {
    const { W, H } = this; let row = new Uint8Array(W + 1), best = { s: 0, x: 0, y: 0 };
    for (let y = 0; y < H; y++) { const next = new Uint8Array(W + 1); for (let x = 0; x < W; x++) if (this.own[y * W + x] === id && !taken.has(y * W + x)) { const s = next[x + 1] = 1 + Math.min(row[x], row[x + 1], next[x]); if (s > best.s) best = { s, x: x + 1 - s, y: y + 1 - s }; } row = next; }
    const cut = Math.max(0, best.s - 17) / 2; return { s: best.s, x: best.x + cut, y: best.y + cut };
  }
  hurt(why) {
    if (this.state !== 'play' || this.hold > 0 || this.safe > 0 && why === 'hen') return;
    this.lives--; this.lost++; this.hold = 1.1; this.why = why; const [x, y] = this.pos(this.pig); this.ev.push({ t: 'hurt', why, x, y });
    if (this.lives <= 0) { this.state = 'lost'; this.ev.push({ t: 'lost' }); }
  }
  recover() { const q = this.pig; if (this.line.length) { [q.x, q.y] = this.line[0]; q.p = 0; } this.line = []; this.goat = null; q.halt = true; q.want = -1; this.safe = SAFE; for (const b of this.beasts) if (b.mode !== 'penned') { b.mode = 'walk'; b.t = 1.5 + this.rand() * 2; } }

  /* ---------- Bulls and calves ---------- */
  hits(b) { // does this animal touch the unfinished fence or whoever is building it?
    if (!this.line.length || b.mode === 'penned') return false; const [px, py] = this.pos(this.pig), l = this.line, r = b.r;
    for (let i = 0; i < l.length; i++) {
      const [ax, ay] = l[i], [bx, by] = i + 1 < l.length ? l[i + 1] : [px, py], dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, k = n ? Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / n)) : 0;
      if (hyp(b.x - ax - dx * k, b.y - ay - dy * k) < r) return true;
    }
    return false;
  }
  roam(b, dt) {
    if (b.mode === 'penned') return; if (this.siesta > 0) { b.moving = 0; return; }
    const { L, rand } = this, pace = L.pace || 1; b.t -= dt; b.moving = 0;
    if (b.mode === 'walk') {
      b.turn += (rand() - .5) * 30 * dt; b.turn *= 1 - dt; b.a += b.turn * dt; this.move(b, (b.calf ? 7.5 : 5) * pace * dt);
      if (!b.calf && b.t <= 0) {
        const l = this.line, [px, py] = this.pos(this.pig); let to = null;
        if (l.length && rand() < (L.aim ?? .5)) to = l[Math.floor(rand() * l.length)]; else if (rand() < .4) to = [px, py];
        b.aim = to ? Math.atan2(to[1] - b.y, to[0] - b.x) : rand() * 6.28; b.mode = 'paw'; b.t = .8; b.face = Math.cos(b.aim) < 0 ? -1 : 1; this.ev.push({ t: 'snort' });
      }
    } else if (b.mode === 'paw') { if (b.t <= 0) { b.a = b.aim; b.mode = 'charge'; b.t = 3; this.ev.push({ t: 'charge' }); } }
    else if (b.mode === 'charge') { if (!this.move(b, 19 * Math.sqrt(pace) * dt, true) || b.t <= 0) { b.mode = 'dizzy'; b.t = 1.2; this.ev.push({ t: 'bonk', x: b.x + Math.cos(b.a) * b.r, y: b.y + Math.sin(b.a) * b.r }); } }
    else if (b.t <= 0) { b.mode = 'walk'; b.a += Math.PI + rand() - .5; b.turn = 0; b.t = (1.6 + rand() * 2.6) / pace; }
  }
  move(b, s, straight) {
    const now = this.clearance(b.x, b.y), ok = a => { const c = this.clearance(b.x + Math.cos(a) * s, b.y + Math.sin(a) * s); return c > 0 && c >= Math.min(b.r, now) - 1e-9; };
    if (!ok(b.a)) { if (straight) return false; let i = 0; do b.a = this.rand() * 6.28; while (!ok(b.a) && ++i < 24); b.turn = 0; if (i >= 24) return false; }
    b.x += Math.cos(b.a) * s; b.y += Math.sin(b.a) * s; b.moving = s; const c = Math.cos(b.a); if (Math.abs(c) > .25) b.face = Math.sign(c); return true;
  }

  /* ---------- Hens on the fence ---------- */
  setOff(h) { const o = [0, 1, 2, 3].filter(d => this.edge(h.x, h.y, d) === 1); h.d = o[h.dir > 0 ? 0 : o.length - 1]; h.p = 0; }
  where(h) { if (!h.fly) return this.pos(h); const f = h.fly, k = Math.min(1, f.t / f.len); return [f.x0 + (f.x - f.x0) * k, f.y0 + (f.y - f.y0) * k]; }
  flutter(h) {
    const [x0, y0] = this.where(h), [px, py] = this.pos(this.pig), all = this.fence(); let best = null, bd = 1e9;
    for (const [x, y] of all) { const d = hyp(x - x0, y - y0) + (hyp(x - px, y - py) < 9 ? 200 : 0); if (d < bd) { bd = d; best = [x, y]; } }
    if (best) { h.fly = { x0, y0, x: best[0], y: best[1], t: 0, len: .5 + hyp(best[0] - x0, best[1] - y0) / 16 }; if (best[0] !== x0) h.face = Math.sign(best[0] - x0); }
  }
  along(h, d) { // steps along the fence from here to the beaver
    let { x, y } = h; const [tx, ty] = this.line[0] || [this.pig.x, this.pig.y];
    for (let i = 0; i < 400; i++) { if (x === tx && y === ty) return i; x += DX[d]; y += DY[d]; if (this.edge(x, y, d) !== 1) d = [1, 3].map(k => (d + k) % 4).find(e => this.edge(x, y, e) === 1) ?? back(d); }
    return 999;
  }
  strut(h, dt) {
    if (h.fly) { h.fly.t += dt; if (h.fly.t >= h.fly.len) { h.x = h.fly.x; h.y = h.fly.y; h.fly = null; this.setOff(h); } return; }
    if (this.corn > 0) return;
    h.think -= dt; let go = (h.rooster ? 8.5 : 6.5) * (this.L.pace || 1) * dt;
    while (go > 0) {
      if (h.p === 0) {
        if (h.rooster && h.think <= 0) { h.think = 2.5; if (this.along(h, h.d) > this.along(h, back(h.d)) + 4) { h.d = back(h.d); this.ev.push({ t: 'crow' }); } }
        if (this.edge(h.x, h.y, h.d) !== 1) { const o = [1, 3].map(k => (h.d + k) % 4).filter(d => this.edge(h.x, h.y, d) === 1); h.d = o.length ? o[Math.floor(this.rand() * o.length)] : back(h.d); }
        if (this.edge(h.x, h.y, h.d) !== 1) return this.flutter(h);
        if (DX[h.d]) h.face = DX[h.d];
      }
      const m = Math.min(go, 1 - h.p); h.p += m; go -= m; if (h.p > .9999) { h.x += DX[h.d]; h.y += DY[h.d]; h.p = 0; }
    }
  }
  drop() { const o = ['churro']; if (this.L.bulls) o.push('siesta', 'siesta'); if (this.hens.length) o.push('corn'); const [x, y] = this.spot(4, 8); this.treats.push({ k: o[Math.floor(this.rand() * o.length)], x, y, t: 0 }); }

  step(dt = DT) {
    this.t += dt; if (this.state !== 'play') { if (this.hold > 0) this.hold -= dt; return; }
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) this.recover(); return; }
    for (const k of ['siesta', 'corn', 'churro', 'safe']) if (this[k] > 0) this[k] -= dt;
    this.walk(dt); if (this.state !== 'play') return;
    if (this.L.treats && this.treats.length < 2 && (this.nextTreat -= dt) < 0) { this.nextTreat = 14; this.drop(); }
    for (const q of this.treats) q.t += dt;
    for (const b of this.beasts) this.roam(b, dt);
    for (const h of this.hens) this.strut(h, dt);
    if (this.line.length) {
      if (this.beasts.some(b => this.hits(b))) return this.hurt('bull');
      this.still = this.pig.halt ? this.still + dt : 0;
      if (this.still > .7) { if (!this.goat) { this.goat = { p: 0 }; this.ev.push({ t: 'goat' }); } this.goat.p += GOAT * dt; }
      if (this.goat && this.goat.p >= this.line.length - 1 + this.pig.p) return this.hurt('goat');
    } else if (this.corn <= 0) { const [x, y] = this.pos(this.pig); for (const h of this.hens) if (!h.fly) { const [a, b] = this.pos(h); if (hyp(a - x, b - y) < .95) return this.hurt('hen'); } }
  }
}
