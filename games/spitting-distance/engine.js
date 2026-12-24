/* The rules, without any drawing. One unit is the width of a pompom.
   Rows alternate between 8 and 7 cells. Every cell is null or { k }, where k is a colour or one of:
   G guinea pig (only falls), B bell (bursts its neighbours when touched), S tassel (takes every pompom of the colour that touches it), O button (sewn on, holds others up). */
export const COLS = 8, ROWS = 11, H = Math.sqrt(3) / 2, COLOURS = 'ywtpln', MAX = 80 * Math.PI / 180;
export const HEAD = { x: COLS / 2, y: ROWS * H + 1.02 }, MOUTH = 1.12, TOUCH = .85;
export const random = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const isColour = c => !!c && COLOURS.includes(c.k);

export class Game {
  constructor(level, seed = Math.random() * 1e9 | 0) {
    this.level = level; this.rnd = random(seed); this.par = 0; this.drop = 0; this.shots = 0; this.score = 0; this.rowsAdded = 0; this.status = 'play'; this.endless = !!level.endless;
    this.grid = []; if (this.endless) for (let i = 0; i < 4; i++) this.addRow(); else this.grid = level.rows.map(r => [...r].map(k => k === '.' ? null : { k }));
    this.left = this.every(); this.now = this.pick(); this.next = this.pick();
  }
  copy() { const g = Object.assign(Object.create(Game.prototype), this); g.grid = this.grid.map(r => r.slice()); return g; }
  every() { return this.endless ? Math.max(3, 7 - Math.floor(this.rowsAdded / 9)) : this.level.every; }
  width(r) { return COLS - (r + this.par & 1); }
  x(r, c) { return c + .5 + (r + this.par & 1) / 2; }
  y(r) { return (r + this.drop) * H + .5; }
  at(r, c) { return this.grid[r]?.[c] || null; }
  near(r, c) { const o = r + this.par & 1; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(([a, b]) => a >= 0 && b >= 0 && b < this.width(a)); }
  cells() { const out = []; this.grid.forEach((row, r) => row.forEach((q, c) => q && out.push({ r, c, q }))); return out; }
  colours() { return [...new Set(this.cells().filter(e => isColour(e.q)).map(e => e.q.k))].sort(); }
  pick() { const all = this.colours(); if (!all.length) return this.now || 'y'; let k = all[this.rnd() * all.length | 0]; if (k === this.now && all.length > 1 && this.rnd() < .35) k = all[this.rnd() * all.length | 0]; return k; }
  swap() { if (this.status === 'play') [this.now, this.next] = [this.next, this.now]; }

  addRow() { // endless: a new row comes in at the top
    this.par ^= 1; const n = COLS - (this.par & 1), kinds = Math.min(6, 4 + Math.floor(this.rowsAdded / 14)), row = []; let k = null;
    for (let c = 0; c < n; c++) { if (!k || this.rnd() < .55) k = COLOURS[this.rnd() * kinds | 0]; row.push({ k }); }
    if (this.rowsAdded > 5 && this.rowsAdded % 3 === 0) row[1 + (this.rnd() * (n - 2) | 0)] = { k: 'GBGS'[this.rowsAdded / 3 % 4 | 0] };
    this.grid.unshift(row); this.rowsAdded++;
  }

  /* Where a pompom goes when it leaves at this angle (0 is straight up, positive to the right). */
  trace(angle) {
    const a = Math.max(-MAX, Math.min(MAX, angle)), dy = -Math.cos(a), path = [], top = this.y(0), solid = this.cells().map(e => [this.x(e.r, e.c), this.y(e.r)]);
    let x = HEAD.x + Math.sin(a) * MOUTH, y = HEAD.y + dy * MOUTH, dx = Math.sin(a);
    for (path.push([x, y]); ;) { // from wall to wall, until something is in the way
      const wall = dx > 0 ? (COLS - .5 - x) / dx : dx < 0 ? (.5 - x) / dx : 1e9, beam = Math.max(0, (top - y) / dy); let go = Math.min(wall, beam), hit = beam <= wall;
      for (const [p, q] of solid) { const u = p - x, v = q - y, along = u * dx + v * dy, off = TOUCH * TOUCH - (u * u + v * v - along * along); if (off <= 0) continue; const s = along - Math.sqrt(off); if (s < go && along > 0) { go = Math.max(0, s); hit = true; } }
      x += dx * go; y += dy * go; if (hit) break; path.push([x, y]); dx = -dx;
    }
    path.push([x, y]); let best = null, bd = 1e9;
    for (let r = Math.max(0, Math.floor((y - .5) / H - this.drop) - 1), end = r + 4; r < end; r++) for (let c = 0; c < this.width(r); c++) {
      if (this.at(r, c) || r && !this.near(r, c).some(([p, q]) => this.at(p, q))) continue;
      const d = (this.x(r, c) - x) ** 2 + (this.y(r) - y) ** 2; if (d < bd) { bd = d; best = [r, c]; }
    }
    return { path, cell: best };
  }

  take(list, r, c, extra) { const q = this.grid[r][c]; this.grid[r][c] = null; list.push({ r, c, k: q.k, x: this.x(r, c), y: this.y(r), ...extra }); }
  /* The pompom arrives. Returns everything that happened, for the picture and the sound. */
  land(cell) {
    const [r, c] = cell, k = this.now, out = { popped: [], fell: [], rang: 0, dyed: false, came: false, at: { r, c, k, x: this.x(r, c), y: this.y(r) } };
    while (this.grid.length <= r) this.grid.push(Array(this.width(this.grid.length)).fill(null));
    this.grid[r][c] = { k }; this.shots++;
    const same = [[r, c, 0]], seen = new Set([r + ',' + c]);
    for (const [a, b, d] of same) for (const [p, q] of this.near(a, b)) if (this.at(p, q)?.k === k && !seen.has(p + ',' + q)) { seen.add(p + ',' + q); same.push([p, q, d + 1]); }
    const touched = this.near(r, c).filter(([a, b]) => this.at(a, b)), bells = touched.filter(([a, b]) => this.at(a, b).k === 'B'), tassels = touched.filter(([a, b]) => this.at(a, b).k === 'S');
    if (same.length > 2) for (const [a, b, d] of same) this.take(out.popped, a, b, { d });
    if (tassels.length) { out.dyed = true; for (const [a, b] of tassels) this.take(out.popped, a, b, { d: 0 }); for (const e of this.cells()) if (e.q.k === k) this.take(out.popped, e.r, e.c, { d: Math.hypot(e.r - r, e.c - c) }); }
    for (const [a, b, d = 0] of bells) { // a bell next to a bell rings too
      if (this.at(a, b)?.k !== 'B') continue; out.rang++; this.take(out.popped, a, b, { d });
      for (const [p, q] of this.near(a, b)) { const n = this.at(p, q); if (!n || n.k === 'O') continue; if (n.k === 'B') bells.push([p, q, d + 2]); else this.take(n.k === 'G' ? out.fell : out.popped, p, q, { d: d + 1 }); }
    }
    this.loose(out); const rowsGone = out.popped.length + out.fell.length; this.left--;
    if (!this.colours().length && !this.endless) { this.finish(out); return out; }
    if (this.left <= 0) { out.came = true; if (this.endless) this.addRow(); else this.drop++; this.left = this.every(); }
    if (this.endless && !this.grid.some(q => q.some(Boolean))) { out.clean = true; for (let i = 0; i < 4; i++) this.addRow(); }
    const p = out.popped.length, f = out.fell.length; out.points = rowsGone ? p * 10 + f * 10 * (f + 1) + out.fell.filter(e => e.k === 'G').length * 100 + (out.clean ? 1000 : 0) : 0; this.score += out.points;
    if (this.cells().some(e => e.q.k !== 'O' && e.r + this.drop >= ROWS)) { this.status = 'lost'; return out; }
    this.now = this.next; this.next = this.pick(); const all = this.colours(); // never hand out a colour that is gone
    if (all.length) { if (!all.includes(this.now)) this.now = this.next; if (!all.includes(this.next)) this.next = this.pick(); }
    return out;
  }
  loose(out) { // whatever no longer hangs from the beam or a button comes down
    const held = new Set(), todo = this.cells().filter(e => e.r === 0 || e.q.k === 'O').map(e => [e.r, e.c]); todo.forEach(q => held.add(q + ''));
    for (const [a, b] of todo) for (const q of this.near(a, b)) if (this.at(...q) && !held.has(q + '')) { held.add(q + ''); todo.push(q); }
    for (const e of this.cells()) if (!held.has(e.r + ',' + e.c)) this.take(out.fell, e.r, e.c, { d: 0 });
  }
  finish(out) { for (const e of this.cells()) if (e.q.k !== 'O') this.take(out.fell, e.r, e.c, { d: 0 }); this.status = 'won'; }
  stars() { const p = this.level.par; return this.shots <= p ? 3 : this.shots <= Math.round(p * 1.5) ? 2 : 1; }
}
