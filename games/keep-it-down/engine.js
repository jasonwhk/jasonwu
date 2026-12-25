/* The rules of Keep It Down, without any drawing, so that test.js can play it too.
   Tiles have whole numbers in their middle. Row 0 is the surface, rows 1 to 14 are earth. Tunnels join tiles through their sides. */
import { LEVELS } from './levels.js';
export const W = 13, H = 15, DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export const NAMES = { M: 'mole', F: 'frog', E: 'echidna' }, HUSH = 4, REACH = 3.3, BLAST = 3.2;
export const SNACKS = [['toast', 400], ['carrot', 600], ['cocoa', 800], ['cheese', 1000], ['pie', 2000], ['pudding', 3000]];
const ROCKS = [0, 1000, 2500, 4000, 6000, 8000, 10000, 12000], WAYS = Object.values(DIRS), near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) < d;
export const depth = y => Math.max(0, Math.min(3, Math.floor((y - .5) / 3.5)));

export class Game {
  constructor({ night = 1, random = Math.random } = {}) { Object.assign(this, { random, score: 0, lives: 3, extra: 15000, events: [], shh: false, want: null }); this.start(night); }
  emit(type, more) { this.events.push({ type, ...more }); }
  add(n) { this.score += n; if (this.score >= this.extra) { this.extra += this.extra === 15000 ? 25000 : 40000; this.lives++; this.emit('life'); } }

  /* ---------- Earth and tunnels ---------- */
  at(x, y) { return x >= 0 && x < W && y >= 0 && y < H && this.open[y * W + x] === 1; }
  joined(x, y, dx, dy) { return dx ? this.right[y * W + Math.min(x, x + dx)] === 1 : this.down[Math.min(y, y + dy) * W + x] === 1; }
  way(x, y, dx, dy) { return this.at(x + dx, y + dy) && this.joined(x, y, dx, dy); }
  join(x, y, dx, dy) { if (dx) this.right[y * W + Math.min(x, x + dx)] = 1; else this.down[Math.min(y, y + dy) * W + x] = 1; }
  rockAt(x, y) { return this.rocks.some(r => r.x === x && r.y === y && (r.state === 'still' || r.state === 'wobble')); }
  far(x, y) { // how many steps every tile is from here, through the tunnels
    const d = new Int16Array(W * H).fill(-1), q = [y * W + x]; if (!this.at(x, y)) return d; d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) { const k = q[i], a = k % W, b = (k - a) / W; for (const [dx, dy] of WAYS) if (this.way(a, b, dx, dy)) { const n = k + dy * W + dx; if (d[n] < 0) { d[n] = d[k] + 1; q.push(n); } } }
    return d;
  }

  start(night) {
    this.night = night; this.level = LEVELS[(night - 1) % LEVELS.length]; this.hard = Math.min(1, (night - 1) / 15);
    this.open = new Uint8Array(W * H); this.right = new Uint8Array(W * H); this.down = new Uint8Array(W * H); this.rocks = []; this.opals = []; this.foes = []; this.snack = null; this.dropped = 0; this.time = 0;
    for (let x = 0; x < W; x++) { this.open[x] = 1; this.right[x] = x < W - 1 ? 1 : 0; }
    this.level.map.forEach((row, i) => [...row].forEach((ch, x) => { const y = i + 1; if (ch === 'R') this.rocks.push({ x, y, state: 'still', t: 0, hits: [] }); else if (ch === 'o') this.opals.push({ x, y }); else if (ch !== '.') this.open[y * W + x] = 1; if (ch === 'N') this.home = { x, y }; if (NAMES[ch]) this.foes.push({ kind: NAMES[ch], home: { x, y } }); }));
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (this.at(x, y)) { if (this.at(x + 1, y)) this.join(x, y, 1, 0); if (y > 1 && this.at(x, y - 1)) this.join(x, y, 0, -1); }
    this.gems = this.opals.length; this.place(); this.emit('night');
  }
  place() { // everybody back to where they live
    this.me = { ...this.home, dx: 1, dy: 0, face: 1, last: { ...this.home }, wait: 0, going: false }; this.want = null; this.shh = false; this.wave = null; this.leaving = 0;
    for (const f of this.foes) Object.assign(f, { ...f.home, state: 'walk', to: null, dx: 0, dy: 0, face: f.home.x > 6 ? -1 : 1, hush: 0, calm: 0, t: 0, wind: 2 + this.random() * 2, sneak: this.itch() + 2, leave: false });
    this.state = 'ready'; this.timer = 1.7;
  }
  itch() { return (6 + this.random() * 8) * (1 - this.hard * .5); } // how long until a neighbour tries to come through the earth
  awake() { return this.foes.filter(f => f.state !== 'sleep' && f.state !== 'flat'); }

  step(dt) {
    this.timer -= dt;
    if (this.state === 'ready') { if (this.timer <= 0) { this.state = 'play'; this.emit('go'); } return; }
    if (this.state === 'caught') { if (this.timer <= 0) { if (--this.lives <= 0) { this.state = 'over'; this.emit('over'); } else { this.rocks = this.rocks.filter(r => r.state !== 'fall'); this.foes = this.awake(); if (this.foes.length) { this.place(); this.emit('again'); } else this.clear(); } } return; }
    if (this.state === 'clear') { if (this.timer <= 0) this.start(this.night + 1); return; }
    if (this.state !== 'play') return;
    this.time += dt; this.walk(dt); this.hushing(dt); this.stones(dt); this.map = this.far(this.me.last.x, this.me.last.y);
    for (const f of this.foes) this.foe(f, dt); this.foes = this.foes.filter(f => f.state !== 'gone');
    if (this.snack && (this.snack.t -= dt) <= 0) this.snack = null;
    if (this.snack && near(this.snack, this.me, .6)) { this.add(this.snack.points); this.emit('snack', this.snack); this.snack = null; }
    const gem = this.opals.findIndex(o => near(o, this.me, .55)); if (gem >= 0) { const [o] = this.opals.splice(gem, 1), points = this.opals.length ? 200 : 200 + 250 * this.gems; this.add(points); this.emit('opal', { ...o, points, all: !this.opals.length }); }
    if (this.state !== 'play') return;
    const up = this.awake(); if (up.length === 1) { this.leaving += dt; if (this.leaving > 9 && !up[0].leave && up[0].state === 'walk' && !up[0].hush) { up[0].leave = true; up[0].state = 'sneak'; this.emit('leave', { kind: up[0].kind }); } } else this.leaving = 0;
    if (!this.foes.length && !this.rocks.some(r => r.state === 'fall')) this.clear();
  }
  clear() { this.state = 'clear'; this.timer = 3; this.wave = null; this.me.going = false; this.emit('clear'); }
  caught(by, foe) { if (this.state !== 'play') return; this.state = 'caught'; this.timer = 2.4; this.by = by; this.wave = null; this.me.going = false; this.emit('caught', { by, kind: foe?.kind }); }

  /* ---------- Nora ---------- */
  walk(dt) {
    const m = this.me; m.going = m.digging = false; if (m.wait > 0) { m.wait -= dt; return; } const d = DIRS[this.want]; if (!d) return;
    let go = dt * (this.soil(d) ? 3.05 : 4.1); m.dx = d[0]; m.dy = d[1]; if (d[0]) m.face = d[0];
    const side = d[0] ? 'y' : 'x', along = d[0] ? 'x' : 'y', s = d[0] || d[1], line = Math.round(m[side]), off = line - m[side];
    if (Math.abs(off) > 1e-6) { const k = Math.min(go, Math.abs(off)); m[side] += Math.sign(off) * k; go -= k; m.going = true; if (d[0]) m.dy = Math.sign(off), m.dx = 0; else m.dx = Math.sign(off), m.dy = 0; if (Math.abs(line - m[side]) < 1e-6) m[side] = line; this.dig(); if (go < 1e-6) return; m.dx = d[0]; m.dy = d[1]; }
    const cell = s > 0 ? Math.floor(m[along] + 1e-6) : Math.ceil(m[along] - 1e-6), x = d[0] ? cell + s : m.x, y = d[1] ? cell + s : m.y;
    let end = m[along] + s * go; if (x < 0 || x >= W || y < 0 || y >= H || this.rockAt(x, y)) end = s > 0 ? Math.min(end, cell) : Math.max(end, cell);
    if (Math.abs(end - m[along]) > 1e-6) m.going = true; m[along] = end; if (Math.abs(end - Math.round(end)) < 1e-6) m[along] = Math.round(end); this.dig();
  }
  soil([dx, dy]) { const { x, y } = this.me.last; return !this.way(x, y, dx, dy); }
  dig() {
    const m = this.me, l = m.last, ax = m.x - l.x, ay = m.y - l.y, t = Math.abs(ax) + Math.abs(ay), dx = Math.sign(ax), dy = Math.sign(ay); if (t < .5) return;
    const x = l.x + dx, y = l.y + dy, fresh = !this.at(x, y); if (fresh || !this.joined(l.x, l.y, dx, dy)) m.digging = true; if (fresh && t < .7) return;
    this.join(l.x, l.y, dx, dy); if (fresh) { this.open[y * W + x] = 1; this.add(10); this.emit('dig', { x, y }); } m.last = { x, y };
  }
  reach(x, y, dx, dy, most) { // how far a shush gets before it meets earth
    let n = dx ? (dx > 0 ? Math.floor(x + 1e-6) : Math.ceil(x - 1e-6)) : (dy > 0 ? Math.floor(y + 1e-6) : Math.ceil(y - 1e-6)); const s = dx || dy, from = dx ? x : y, line = Math.round(dx ? y : x);
    while (dx ? this.way(n, line, dx, 0) : this.way(line, n, 0, dy)) n += s; if (dx ? this.at(n + s, line) : this.at(line, n + s)) n += s; // a thin wall does not stop it
    return Math.min(most, Math.max(0, (n - from) * s) + .4);
  }
  hushing(dt) {
    const m = this.me, w = this.wave;
    if (w) {
      w.len = Math.min(w.max, w.len + 17 * dt); w.t += dt;
      if (!w.hit) { let best = null, gap = 9; for (const f of this.awake()) { if (f.state === 'sneak') continue; const a = (f.x - w.x) * w.dx + (f.y - w.y) * w.dy, b = Math.abs((f.x - w.x) * w.dy) + Math.abs((f.y - w.y) * w.dx); if (a > -.3 && a < w.len + .35 && b < .55 && a < gap) { best = f; gap = a; } } if (best) { w.hit = true; w.max = Math.max(.4, Math.min(w.max, gap)); this.hush(best, w); } }
      if (w.t > .24) this.wave = null;
    }
    if (this.shh && !this.wave && m.wait <= 0) { this.shh = this.shh === 'held' ? 'held' : false; m.wait = .2; this.wave = { x: m.x, y: m.y, dx: m.dx, dy: m.dy, len: 0, t: 0, max: this.reach(m.x, m.y, m.dx, m.dy, REACH), hit: false }; this.emit('shh'); }
  }
  hush(f, w) {
    f.hush++; f.calm = 1; if (f.state === 'puff' || f.state === 'blast') f.state = 'walk'; f.wind = Math.max(f.wind, 1.5);
    if (f.hush < HUSH) return this.emit('hushed', { x: f.x, y: f.y, n: f.hush }); const points = [200, 300, 400, 500][depth(f.y)] * (f.kind === 'frog' && w.dx ? 2 : 1); f.state = 'sleep'; f.t = 1.5; this.add(points); this.emit('sleep', { x: f.x, y: f.y, points, kind: f.kind });
  }

  /* ---------- Rocks ---------- */
  stones(dt) {
    for (const r of this.rocks) {
      if (r.state === 'still') { r.held = false; if (this.at(r.x, r.y + 1)) { if (Math.abs(this.me.x - r.x) < .62 && Math.abs(this.me.y - r.y - 1) < .62) r.held = true; else { r.state = 'wobble'; r.t = .45; this.emit('wobble'); } } }
      else if (r.state === 'wobble') { if ((r.t -= dt) <= 0) { r.state = 'fall'; r.v = 2; r.top = r.y; this.open[r.y * W + r.x] = 1; this.join(r.x, r.y, 0, 1); this.emit('fall'); } }
      else if (r.state === 'fall') {
        r.v = Math.min(9.5, r.v + 22 * dt); const before = Math.floor(r.y + 1e-6); r.y += r.v * dt; const now = Math.floor(r.y);
        for (let y = before + 1; y <= now && r.state === 'fall'; y++) if (this.at(r.x, y + 1) && !this.rockAt(r.x, y + 1)) this.join(r.x, y, 0, 1); else { r.y = y; r.state = 'gone'; }
        for (const f of this.awake()) if (f.state !== 'sneak' && Math.abs(f.x - r.x) < .62 && f.y - r.y > -.35 && f.y - r.y < .75) { f.state = 'flat'; f.rock = r; f.hush = 0; r.hits.push(f); this.emit('bonk', { x: f.x, y: f.y }); }
        if (Math.abs(this.me.x - r.x) < .55 && this.me.y - r.y > -.2 && this.me.y - r.y < .7) this.caught('rock');
        for (const f of r.hits) { f.x = r.x; f.y = r.y + .3; }
        if (r.state === 'gone') { const n = r.hits.length, points = ROCKS[Math.min(n, ROCKS.length - 1)]; for (const f of r.hits) { f.t = 1.1; f.y = r.y; f.rock = null; } if (n) this.add(points); this.emit('land', { x: r.x, y: r.y, n, points }); if (++this.dropped === 2 && !this.snack) { const [name, points] = SNACKS[Math.min(SNACKS.length - 1, Math.floor((this.night - 1) / 2))]; this.snack = { ...this.home, name, points, t: 12 }; this.emit('served', { name, points }); } }
      }
    }
    this.rocks = this.rocks.filter(r => r.state !== 'gone');
  }

  /* ---------- The neighbours ---------- */
  foe(f, dt) {
    const m = this.me;
    if (f.state === 'sleep' || f.state === 'flat') { if (!f.rock && (f.t -= dt) <= 0) f.state = 'gone'; return; }
    if (f.hush > 0) { if ((f.calm -= dt) <= 0) { f.hush--; f.calm = .55; } return; } // drowsy: stands still and does no harm
    const late = Math.min(1, Math.max(0, this.time - 45) / 40), pace = ({ mole: 2.35, frog: 2.05, echidna: 1.9 }[f.kind] + this.hard * .75) * (1 + late * .3); f.wind -= dt;
    if (f.state === 'sneak') {
      const goal = f.leave ? { x: f.x, y: 0 } : m, dx = goal.x - f.x, dy = goal.y - f.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, dt * (1.25 + this.hard * .7 + late * .4) * (f.leave ? 2 : 1)); f.x += dx / d * k; f.y += dy / d * k; if (Math.abs(dx) > .1) f.face = Math.sign(dx);
      const x = Math.round(f.x), y = Math.round(f.y); if (f.leave ? f.y < .02 : this.at(x, y) && near(f, { x, y }, .3) && !near(f, f.from, 1.6)) { f.state = 'emerge'; f.t = .8; f.spot = { x, y }; this.emit('emerge'); } return;
    }
    if (f.state === 'emerge') { const k = Math.min(1, dt / Math.max(dt, f.t)); f.x += (f.spot.x - f.x) * k; f.y += (f.spot.y - f.y) * k; if ((f.t -= dt) <= 0) { f.x = f.spot.x; f.y = f.spot.y; f.state = 'walk'; f.to = null; f.dx = f.dy = 0; f.sneak = this.itch(); } return; }
    if (f.state === 'puff') { if ((f.t -= dt) <= 0) { f.state = 'blast'; f.t = .55; f.len = this.gust(f); this.emit('blast'); } }
    else if (f.state === 'blast') { const a = (m.x - f.x) * f.face; if (a > 0 && a < f.len + .3 && Math.abs(m.y - f.y) < .6) this.caught('blast', f); if ((f.t -= dt) <= 0) { f.state = 'walk'; f.wind = 3.5 - this.hard; } }
    else {
      if (f.kind === 'frog' && !f.leave && f.wind <= 0 && Math.abs(m.y - f.y) < .3 && Math.abs(m.x - f.x) < 4 && Math.abs(m.x - f.x) > .9) { f.face = Math.sign(m.x - f.x); f.state = 'puff'; f.t = .85 - this.hard * .25; this.emit('puff'); return; }
      this.roam(f, dt, pace);
    }
    if (f.state !== 'gone' && near(f, m, .58)) this.caught('foe', f);
  }
  gust(f) { let n = BLAST; for (const r of this.rocks) if (r.state !== 'fall' && r.y === Math.round(f.y) && (r.x - f.x) * f.face > 0) n = Math.min(n, Math.abs(r.x - f.x) - .5); return n; }
  roam(f, dt, pace) {
    if (f.leave) { const s = f.x < 6 ? -1 : 1; f.face = f.dx = s; f.dy = 0; f.x += s * dt * 2.6; if (f.x < -1.2 || f.x > W + .2) { f.state = 'gone'; this.emit('left', { kind: f.kind }); } return; }
    f.sneak -= dt; let go = pace * dt;
    for (let n = 0; n < 4 && go > 0; n++) {
      if (!f.to) {
        const x = Math.round(f.x), y = Math.round(f.y), here = this.map[y * W + x], mine = this.me.last; f.digging = false;
        if (f.kind !== 'echidna' && f.sneak <= 0 && (here < 0 || here > 7) && this.foes.filter(o => o.state === 'sneak').length < (this.night < 4 ? 1 : this.night < 10 ? 2 : 3)) { f.state = 'sneak'; f.from = { x, y }; this.emit('sneak'); return; }
        let ways = WAYS.filter(([dx, dy]) => this.way(x, y, dx, dy)); if (ways.length > 1) ways = ways.filter(([dx, dy]) => dx !== -f.dx || dy !== -f.dy);
        let pick = null; const cost = ([dx, dy]) => { const d = this.map[(y + dy) * W + x + dx]; return d < 0 ? 99 : d; };
        if (here > 0 && this.random() < .8 + this.hard * .15) { const all = WAYS.filter(([dx, dy]) => this.way(x, y, dx, dy)); pick = all.reduce((a, b) => cost(b) < cost(a) ? b : a, all[0]); } // hears her: comes the short way
        else if (f.kind === 'echidna' && here < 0 && f.sneak <= 2) { const ok = WAYS.filter(([dx, dy]) => y + dy > 0 && y + dy < H && x + dx >= 0 && x + dx < W && !this.rockAt(x + dx, y + dy) && (dx !== -f.dx || dy !== -f.dy)), gap = ([dx, dy]) => Math.abs(x + dx - mine.x) + Math.abs(y + dy - mine.y) + this.random() * .8; pick = ok.reduce((a, b) => gap(b) < gap(a) ? b : a, ok[0]); if (pick) f.digging = !this.way(x, y, ...pick); }
        pick ||= ways[Math.floor(this.random() * ways.length)]; if (!pick) return; [f.dx, f.dy] = pick; if (f.dx) f.face = f.dx; f.to = { x: x + f.dx, y: y + f.dy };
      }
      if (this.rockAt(f.to.x, f.to.y)) { f.to = { x: f.to.x - f.dx, y: f.to.y - f.dy }; f.dx *= -1; f.dy *= -1; }
      const speed = f.digging ? .55 : 1, left = Math.abs(f.to.x - f.x) + Math.abs(f.to.y - f.y), k = Math.min(left, go * speed); f.x += Math.sign(f.to.x - f.x) * k; f.y += Math.sign(f.to.y - f.y) * k; go -= k / speed;
      if (left - k < 1e-6) { f.x = f.to.x; f.y = f.to.y; if (f.digging) { this.open[f.y * W + f.x] = 1; this.join(f.x, f.y, -f.dx, -f.dy); this.emit('burrow', { x: f.x, y: f.y }); } f.to = null; }
    }
  }
}
