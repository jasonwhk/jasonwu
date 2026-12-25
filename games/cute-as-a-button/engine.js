/* The rules of Cute as a Button, without any drawing.
   A move returns a list of steps (swap, clear, fall, thimble, moth, shuffle) that game.js plays back.
   Pieces: t is b (button), o (spool), c (thimble), k (knot) or m (moth); k is a button's colour;
   s is what a button can do: h or v (a zip that way), b (pincushion). */
export const random = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const JAR = { start: 25, cap: 30 };
const loose = p => p && !p.tied && (p.t === 'b' || p.t === 'o' || p.t === 'c');

export class Game {
  constructor(level, seed = Math.random() * 2 ** 31 | 0) {
    const map = level.map; this.level = level; this.rnd = random(seed); this.H = map.length; this.W = map[0].length; this.ids = 0;
    this.jar = !!level.jar; this.tape = level.moves || JAR.start; this.used = this.score = this.count = this.best = 0; this.status = 'play'; this.shooed = false;
    const n = this.W * this.H, at = i => map[i / this.W | 0][i % this.W];
    this.off = Array.from({ length: n }, (_, i) => at(i) === ' ');
    this.hole = Array.from({ length: n }, (_, i) => '1XKM'.includes(at(i)) ? 1 : at(i) === '2' ? 2 : 0);
    this.up = this.off.map((_, i) => { let j = i - this.W; while (j >= 0 && this.off[j]) j -= this.W; return j; });
    this.low = this.off.map((o, i) => { if (o) return false; for (let j = i + this.W; j < n; j += this.W) if (!this.off[j]) return false; return true; });
    this.want = { ...level.want };
    do {
      this.p = this.off.map((o, i) => { const c = at(i); return o ? null : 'kK'.includes(c) ? this.make('k') : 'mM'.includes(c) ? this.make('m') : c === 'c' ? this.make('c') : { ...this.button(), tied: 'xX'.includes(c) }; });
      for (let i = 0; i < n; i++) while (this.run(i)) this.p[i].k = this.colour();
    } while (!this.moves().length);
  }
  make(t, k = -1, s = '') { return { id: ++this.ids, t, k, s, tied: false }; }
  colour() { const c = this.level.use || '012345'; return +c[this.rnd() * c.length | 0]; }
  button() { return this.make('b', this.colour()); }
  copy(rnd = this.rnd) { const g = Object.assign(Object.create(Game.prototype), this); g.p = this.p.map(p => p && { ...p }); g.hole = [...this.hole]; g.want = { ...this.want }; g.rnd = rnd; return g; }
  left() { let holes = 0, thimbles = 0, moths = 0; for (const h of this.hole) holes += h; for (const p of this.p) { if (p?.t === 'c') thimbles++; if (p?.t === 'm') moths++; } return { holes, thimbles, moths, want: this.want }; }
  done() { const l = this.left(); return !this.jar && !l.holes && !l.thimbles && !(this.level.shoo && l.moths) && Object.values(l.want).every(n => n <= 0); }
  near(i) { const c = i % this.W, o = []; if (c) o.push(i - 1); if (c < this.W - 1) o.push(i + 1); if (i >= this.W) o.push(i - this.W); if (i + this.W < this.p.length) o.push(i + this.W); return o.filter(j => !this.off[j]); }
  same(i, j) { const a = this.p[i], b = this.p[j]; return a && b && a.t === 'b' && b.t === 'b' && a.k === b.k; }
  run(i) { // is i part of three in a row?
    const { W, H } = this, c = i % W, r = i / W | 0; let a = c, b = c; if (this.p[i]?.t !== 'b') return false;
    while (a > 0 && this.same(i, r * W + a - 1)) a--; while (b < W - 1 && this.same(i, r * W + b + 1)) b++; if (b - a > 1) return true;
    a = b = r; while (a > 0 && this.same(i, (a - 1) * W + c)) a--; while (b < H - 1 && this.same(i, (b + 1) * W + c)) b++; return b - a > 1;
  }
  can(a, b) { // would swapping a and b do something?
    const p = this.p[a], q = this.p[b]; if (!loose(p) || !loose(q)) return false;
    if (p.t !== 'c' && q.t !== 'c' && (p.t === 'o' || q.t === 'o' || p.s && q.s)) return true;
    this.p[a] = q; this.p[b] = p; const y = this.run(a) || this.run(b); this.p[a] = p; this.p[b] = q; return y;
  }
  moves() { const o = []; for (let i = 0; i < this.p.length; i++) { if (i % this.W < this.W - 1 && this.can(i, i + 1)) o.push([i, i + 1]); if (i + this.W < this.p.length && this.can(i, i + this.W)) o.push([i, i + this.W]); } return o; }

  swap(a, b) {
    if (this.status !== 'play' || !this.near(a).includes(b) || !loose(this.p[a]) || !loose(this.p[b])) return null;
    if (!this.can(a, b)) return { ok: false, steps: [{ t: 'nope', a, b }] };
    const steps = [{ t: 'swap', a, b }], p = this.p[a], q = this.p[b]; this.p[a] = q; this.p[b] = p; this.tape--; this.used++; this.shooed = false; this.chain = 0;
    if (p.t !== 'c' && q.t !== 'c' && (p.t === 'o' || q.t === 'o' || p.s && q.s)) { steps.push(this.clear([], [], this.combo(b, a))); this.settle(steps); }
    this.resolve(steps, [b, a]);
    if (!this.shooed && !this.done()) this.moth(steps);
    if (this.done()) { this.status = 'won'; if (this.tape > 0) this.finale(steps); } else if (this.tape <= 0) this.status = 'lost'; else if (!this.moves().length) this.shuffle(steps);
    return { ok: true, steps };
  }
  resolve(steps, hands = []) { for (let g; (g = this.groups()).length;) { steps.push(this.clear(g, hands)); hands = []; this.settle(steps); } }
  settle(steps) {
    for (;;) {
      const f = this.fall(); if (f) steps.push(f);
      const c = []; this.p.forEach((p, i) => { if (p?.t === 'c' && this.low[i]) { c.push({ i, p }); this.p[i] = null; } }); if (!c.length) return; steps.push({ t: 'thimble', at: c });
    }
  }
  groups() {
    const { W, H } = this, runs = [], scan = (n, m, at) => { for (let a = 0; a < n; a++) for (let b = 0; b < m;) { let e = b + 1; while (e < m && this.same(at(a, b), at(a, e))) e++; if (e - b > 2) runs.push(Array.from({ length: e - b }, (_, i) => at(a, b + i))); b = e; } };
    scan(H, W, (r, c) => r * W + c); const across = runs.length; scan(W, H, (c, r) => r * W + c);
    const out = []; runs.forEach((r, i) => { const g = { runs: [r], long: r.length, h: i < across, v: i >= across, cells: new Set(r) }; for (let j = out.length - 1; j >= 0; j--) if (r.some(x => out[j].cells.has(x))) { const o = out.splice(j, 1)[0]; g.runs.push(...o.runs); g.long = Math.max(g.long, o.long); g.h ||= o.h; g.v ||= o.v; o.cells.forEach(x => g.cells.add(x)); } out.push(g); });
    return out;
  }
  reach(kind, i) { // the cells a special piece hits, with how long the hit takes to get there
    const { W, H } = this, c = i % W, r = i / W | 0, o = [], add = (y, x) => { if (y >= 0 && y < H && x >= 0 && x < W) o.push([y * W + x, Math.max(Math.abs(y - r), Math.abs(x - c))]); };
    const wide = kind === 'H' ? 1 : 0; if ('hH'.includes(kind)) for (let y = r - wide; y <= r + wide; y++) for (let x = 0; x < W; x++) add(y, x);
    if ('vH'.includes(kind)) for (let x = c - wide; x <= c + wide; x++) for (let y = 0; y < H; y++) add(y, x);
    if ('bB'.includes(kind)) { const n = kind === 'B' ? 2 : 1; for (let y = r - n; y <= r + n; y++) for (let x = c - n; x <= c + n; x++) add(y, x); }
    return o;
  }
  combo(a, b) { // two special pieces swapped into each other; a is where the finger went
    const p = this.p[a], q = this.p[b], hits = [], fx = [];
    if (p.t === 'o' && q.t === 'o') { fx.push({ kind: 'all', i: a, at: 0 }); const { W } = this; this.p.forEach((_, i) => hits.push([i, Math.hypot(i % W - a % W, (i / W | 0) - (a / W | 0)) * 1.4 | 0])); p.used = q.used = true; }
    else if (p.t === 'o' || q.t === 'o') {
      const [o, x] = p.t === 'o' ? [p, q] : [q, p], i = o === p ? a : b, to = []; o.used = true; hits.push([i, 0]);
      this.p.forEach((z, j) => { if (z?.t === 'b' && z.k === x.k) { to.push(j); if (x.s && !z.s) z.s = x.s === 'b' ? 'b' : this.rnd() < .5 ? 'h' : 'v'; hits.push([j, 3 + to.length * (x.s ? .8 : .4)]); } }); fx.push({ kind: 'spool', i, at: 0, to, k: x.k, s: x.s });
    } else {
      p.used = q.used = true; hits.push([a, 0], [b, 0]); const n = (p.s === 'b') + (q.s === 'b'), kinds = n === 2 ? ['B'] : n ? ['H'] : ['h', 'v'];
      for (const k of kinds) { fx.push({ kind: k, i: a, at: 0 }); hits.push(...this.reach(k, a)); }
    }
    return { hits, fx };
  }
  clear(groups, hands, combo) {
    const ev = { t: 'clear', chain: ++this.chain, runs: [], gone: [], untied: [], mended: [], made: [], fx: combo?.fx || [], score: 0, tape: 0 }, done = new Set(), queue = combo ? [...combo.hits] : [], make = [];
    for (const g of groups) {
      ev.runs.push(...g.runs); const cells = [...g.cells], s = g.long > 4 ? 'o' : g.h && g.v ? 'b' : g.long > 3 ? g.h ? 'h' : 'v' : '';
      if (s) { const free = cells.filter(i => !this.p[i].tied), cross = free.find(i => g.runs.filter(r => r.includes(i)).length > 1), i = hands.find(h => free.includes(h)) ?? cross ?? free[free.length >> 1]; if (i != null) make.push([i, s, this.p[i].k]); }
      for (const i of cells) { queue.push([i, 0]); for (const j of this.near(i)) if (this.p[j] && 'km'.includes(this.p[j].t)) queue.push([j, 1]); }
    }
    while (queue.length) {
      let b = 0; for (let j = 1; j < queue.length; j++) if (queue[j][1] < queue[b][1]) b = j; const [i, at] = queue.splice(b, 1)[0]; if (this.off[i] || done.has(i)) continue; done.add(i); const p = this.p[i];
      if (p?.t === 'c') continue; if (p?.tied) { p.tied = false; ev.untied.push({ i, at }); continue; }
      if (p) {
        ev.gone.push({ i, at, p }); this.p[i] = null; if (p.t === 'm') this.shooed = true; if (p.t === 'k' || p.t === 'm') continue;
        this.count++; ev.score += 10 * this.chain; if (this.want[p.k] > 0) { this.want[p.k]--; ev.gone.at(-1).want = true; }
        if (p.s && !p.used) { ev.fx.push({ kind: p.s, i, at }); for (const [j, d] of this.reach(p.s, i)) queue.push([j, at + d]); }
        if (p.t === 'o' && !p.used) { const n = {}; this.p.forEach(z => { if (z?.t === 'b') n[z.k] = (n[z.k] || 0) + 1; }); const k = +Object.keys(n).sort((x, y) => n[y] - n[x])[0], to = []; this.p.forEach((z, j) => { if (z?.t === 'b' && z.k === k) { to.push(j); queue.push([j, at + 3 + to.length * .4]); } }); ev.fx.push({ kind: 'spool', i, at, to, k, s: '' }); }
      }
      if (this.hole[i]) { this.hole[i]--; ev.mended.push({ i, at, left: this.hole[i] }); }
    }
    for (const [i, s, k] of make) if (!this.p[i]) { const p = this.p[i] = s === 'o' ? this.make('o') : this.make('b', k, s); ev.made.push({ i, p: { ...p } }); ev.score += 50; }
    if (this.jar) { ev.tape = Math.min(JAR.cap - this.tape, ev.made.length + (this.chain > 2 ? 1 : 0)); this.tape += ev.tape; }
    this.score += ev.score; this.best = Math.max(this.best, this.chain); return ev;
  }
  shut(i) { for (let j = this.up[i]; j >= 0; j = this.up[j]) if (this.p[j]) return !loose(this.p[j]); return false; } // nothing can drop in from above
  fall() {
    const { W, p } = this, paths = new Map(), n = p.length; let t = 0;
    for (;; t++) {
      let any = false; const moved = new Set(), go = (from, to) => { const q = p[from]; p[from] = null; p[to] = q; moved.add(q.id); let e = paths.get(q.id); if (!e) paths.set(q.id, e = { p: { ...q }, path: [[t, from % W, from / W | 0]] }); else if (e.path.at(-1)[0] < t) e.path.push([t, from % W, from / W | 0]); e.path.push([t + 1, to % W, to / W | 0]); any = true; };
      for (let i = n - 1; i >= 0; i--) if (!p[i] && !this.off[i]) { const u = this.up[i]; if (u < 0) { const q = p[i] = this.button(); paths.set(q.id, { p: { ...q }, path: [[t, i % W, (i / W | 0) - 1], [t + 1, i % W, i / W | 0]] }); moved.add(q.id); any = true; } else if (loose(p[u]) && !moved.has(p[u].id)) go(u, i); }
      for (let i = n - 1; i >= W; i--) if (!p[i] && !this.off[i] && this.shut(i)) { const c = i % W, side = (t + c) % 2 ? [-1, 1] : [1, -1]; for (const d of side) { const j = i - W + d; if (c + d >= 0 && c + d < W && !this.off[j] && loose(p[j]) && !moved.has(p[j].id)) { go(j, i); break; } } }
      if (!any) break;
    }
    return t ? { t: 'fall', ticks: t, paths: [...paths.values()] } : null;
  }
  moth(steps) { // a moth nobody shooed eats the button next door and leaves a hole
    const all = []; this.p.forEach((p, i) => { if (p?.t === 'm') for (const j of this.near(i)) { const q = this.p[j]; if (q?.t === 'b' && !q.tied && !q.s) all.push([i, j]); } }); if (!all.length) return;
    const clean = all.filter(([i]) => !this.hole[i]), from = clean.length ? clean : all, [i, j] = from[this.rnd() * from.length | 0], eaten = this.p[j], p = this.p[i];
    this.p[j] = p; this.p[i] = null; const hole = !this.hole[i]; if (hole) this.hole[i] = 1; steps.push({ t: 'moth', from: i, to: j, p, eaten, hole }); this.settle(steps); this.resolve(steps);
  }
  finale(steps) { // spare tape turns into zips
    const free = this.p.map((p, i) => p?.t === 'b' && !p.s && !p.tied ? i : -1).filter(i => i >= 0), set = [], spare = this.tape; for (let n = Math.min(6, spare); n && free.length; n--) { const i = free.splice(this.rnd() * free.length | 0, 1)[0]; this.p[i].s = this.rnd() < .5 ? 'h' : 'v'; set.push(i); }
    steps.push({ t: 'finale', set: set.map(i => ({ i, s: this.p[i].s })) }); steps.push(this.clear([], [], { hits: set.map((i, n) => [i, n * 3]), fx: [] })); this.settle(steps); this.resolve(steps);
  }
  shuffle(steps) {
    const at = this.p.map((p, i) => p && loose(p) && p.t !== 'c' ? i : -1).filter(i => i >= 0);
    for (let n = 0; n < 400; n++) { for (let i = at.length - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0, a = at[i], b = at[j]; [this.p[a], this.p[b]] = [this.p[b], this.p[a]]; } if (n > 60) for (const i of at) if (this.p[i].t === 'b') this.p[i].k = this.colour(); if (!at.some(i => this.run(i)) && this.moves().length) { steps.push({ t: 'shuffle', to: at.map(i => ({ i, p: { ...this.p[i] } })) }); return; } }
    this.status = 'lost';
  }
  more(n = 5) { const steps = []; this.tape = n; this.status = 'play'; if (!this.moves().length) this.shuffle(steps); return steps; }
  stars() { const { par, moves } = this.level; return this.used <= par ? 3 : this.used <= Math.round((par + moves) / 2) ? 2 : 1; }
}
