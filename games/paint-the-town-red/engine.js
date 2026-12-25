/* The rules of the game, without any drawing. Distances are in squares and times in seconds. */
import { STREETS, DISTRICTS } from './levels.js';
export const W = 11, H = 13, FUSE = 2.4, WET = .45, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const NAMES = { t: 'tortoise', r: 'raccoon', a: 'armadillo', h: 'heron', p: 'pigeon', P: 'peacock' };
const SPEED = { t: 1.25, r: 1.8, a: 1.4, h: 1.7, p: 1.45, P: 2.3 }, POINTS = { t: 100, r: 200, a: 300, h: 400, p: 300, P: 1000 }, SLOPE = { '>': 0, v: 1, '<': 2, '^': 3 };
export const at = (x, y) => y * W + x, xOf = k => k % W, yOf = k => Math.floor(k / W);
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const RED = 1, BLUE = 2, GREY = 0;

export class Game {
  constructor({ street = 1, random = Math.random } = {}) {
    this.random = random; this.score = 0; this.lives = 3; this.nextLife = 10000; this.events = [];
    const kit = Math.floor((street - 1) / 4); // starting further on, you get what you would have found by then
    this.me = { me: true, max: 1 + kit, reach: 2 + Math.min(2, kit), skates: Math.min(2, kit), boots: kit > 1, coat: false, paint: RED };
    this.load(street);
  }
  say(type, more = {}) { this.events.push({ type, ...more }); }

  load(n) {
    this.street = n; this.level = STREETS[(n - 1) % STREETS.length]; this.district = DISTRICTS[Math.floor((n - 1) % STREETS.length / 4)]; this.haste = 1 + .12 * Math.floor((n - 1) / STREETS.length);
    this.ground = []; this.houses = new Map(); this.crates = new Map(); this.items = new Map(); this.tins = []; this.blasts = []; this.crew = []; this.time = 0; this.birds = 0; this.state = 'ready'; this.timer = 1.7;
    const nests = []; this.level.map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'S') this.start = [x, y]; if (c === 'P') nests.push([x, y]); if (c === '#') this.houses.set(at(x, y), { x, y, paint: GREY, paid: false, look: (x * 5 + y * 3 + n) % 6 }); this.ground.push('SP'.includes(c) ? '.' : c); }));
    Object.assign(this.me, { x: this.start[0], y: this.start[1], hold: null, hold2: null, face: 1, going: false, safe: 0 });
    const homes = [this.start, ...nests], road = this.ground.flatMap((c, k) => c === '#' || c === 'o' || c === '~' ? [] : [k]), away = k => Math.min(...homes.map(([x, y]) => Math.abs(xOf(k) - x) + Math.abs(yOf(k) - y)));
    const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    for (const k of mix(road.filter(k => away(k) > 2)).slice(0, Math.round(road.length * this.level.crates))) this.crates.set(k, null);
    /* Good things are hidden in some of the crates. */
    const goods = ['tin', 'reach', ...mix(['tin', 'reach', 'skates', 'boots', 'coat', 'cake', 'cake']).slice(0, 5)]; mix([...this.crates.keys()]).slice(0, goods.length).forEach((k, i) => this.crates.set(k, goods[i]));
    const spots = mix(road.filter(k => Math.abs(xOf(k) - this.start[0]) + Math.abs(yOf(k) - this.start[1]) > 6 && away(k) > 2));
    for (const kind of this.level.crew) {
      const [x, y] = kind === 'P' ? nests.shift() : (k => [xOf(k), yOf(k)])(spots.pop()); this.hire(kind, x, y);
      if (kind !== 'P') { this.crates.delete(at(x, y)); let room = 2; for (const [a, b] of DIRS) if (room && inside(x + a, y + b) && !'#o~'.includes(this.ground[at(x + a, y + b)])) { this.crates.delete(at(x + a, y + b)); room--; } }
    }
    this.say('street');
  }
  hire(kind, x, y) {
    const e = { kind, x, y, tx: x, ty: y, home: [x, y], dir: Math.floor(this.random() * 4), face: 1, safe: 0, busy: 0, mode: 'walk', id: this.crew.length };
    if (kind === 'h') e.umbrella = true; if (kind === 'P') { const s = this.level.skill; Object.assign(e, { max: 1 + s, reach: 2 + (s > 1), paint: BLUE, lives: 3, busy: 1.5, speed: 2.1 + s * .2, nap: 2.6 - s * .6 }); }
    this.crew.push(e); return e;
  }
  get grey() { let n = 0; for (const h of this.houses.values()) if (h.paint !== RED) n++; return n; }

  /* ---------- What is where ---------- */
  tinAt(x, y) { return this.tins.find(t => Math.round(t.x) === x && Math.round(t.y) === y); }
  open(x, y, fly) { if (!inside(x, y)) return false; const k = at(x, y), g = this.ground[k]; return g !== '#' && g !== 'o' && (fly || (g !== '~' && !this.crates.has(k) && !this.tinAt(x, y))); }
  splash(x, y, reach) { // the squares a tin here would paint
    const cells = [[x, y]], arms = [0, 0, 0, 0]; DIRS.forEach(([a, b], d) => { for (let i = 1; i <= reach; i++) { const u = x + a * i, v = y + b * i; if (!inside(u, v) || '#o'.includes(this.ground[at(u, v)])) break; cells.push([u, v]); arms[d] = i; if (this.crates.has(at(u, v))) break; } }); return { cells, arms };
  }
  facing(cells) { const s = new Set(); for (const [x, y] of cells) for (const [a, b] of DIRS) if (inside(x + a, y + b) && this.houses.has(at(x + a, y + b))) s.add(at(x + a, y + b)); return s; }
  danger(extra) { // for every square: how long until paint gets there
    const list = [...this.tins, ...(extra ? [extra] : [])].map(t => ({ t: t.t, k: at(Math.round(t.x), Math.round(t.y)), cells: this.splash(Math.round(t.x), Math.round(t.y), t.reach).cells.map(c => at(...c)) }));
    for (let i = 0; i < list.length; i++) for (const a of list) for (const b of list) if (a !== b && b.t > a.t + .1 && a.cells.includes(b.k)) b.t = a.t + .1;
    const D = new Map(); for (const { t, cells } of list) for (const k of cells) D.set(k, Math.min(t, D.get(k) ?? 99)); for (const b of this.blasts) for (const c of b.cells) D.set(at(...c), 0); return D;
  }

  /* ---------- Tins and paint ---------- */
  drop(who = this.me) {
    if (this.state !== 'play') return false; const x = Math.round(who.x), y = Math.round(who.y); if (this.tins.filter(t => t.by === who).length >= who.max || this.tinAt(x, y) || this.ground[at(x, y)] === '~') return false;
    this.tins.push({ x, y, t: FUSE, reach: who.reach, by: who, paint: who.paint, roll: -1, age: 0 }); this.say('drop', { x, y, paint: who.paint }); return true;
  }
  roll(t, dt) {
    let go = dt * (t.kicked ? 7 : 3.2);
    while (go > 0) {
      const cx = Math.round(t.x), cy = Math.round(t.y), centred = Math.abs(t.x - cx) + Math.abs(t.y - cy) < 1e-6;
      if (centred) {
        t.x = cx; t.y = cy; const s = SLOPE[this.ground[at(cx, cy)]]; if (s !== undefined && s !== t.roll) { if (t.kicked && s === (t.roll + 2) % 4) t.kicked = false; t.roll = s; } else if (s === undefined && !t.kicked) t.roll = -1;
        if (t.roll < 0) return; const [a, b] = DIRS[t.roll], u = cx + a, v = cy + b, taken = [this.me, ...this.crew].some(e => e.mode !== 'bath' && Math.hypot(e.x - u, e.y - v) < .75);
        if (!this.open(u, v) || taken) { if (t.kicked) this.say('clunk'); t.roll = -1; t.kicked = false; return; } t.tx = u; t.ty = v;
      }
      const d = Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y), m = Math.min(go, d); t.x += Math.sign(t.tx - t.x) * m; t.y += Math.sign(t.ty - t.y) * m; if (d - m < 1e-6) { t.x = t.tx; t.y = t.ty; } go -= m;
    }
  }
  burst(t) {
    this.tins.splice(this.tins.indexOf(t), 1); const x = Math.round(t.x), y = Math.round(t.y), { cells, arms } = this.splash(x, y, t.reach); this.blasts.push({ x, y, cells, arms, t: 0, paint: t.paint, by: t.by, hits: 0 }); this.say('burst', { x, y, cells, paint: t.paint, reach: t.reach });
    const near = this.facing(cells);
    for (const c of cells) { const k = at(...c); if (this.crates.has(k)) { const item = this.crates.get(k); this.crates.delete(k); if (item) this.items.set(k, item); if (t.by.me) this.points(10); this.say('crate', { x: c[0], y: c[1], item }); } const other = this.tinAt(...c); if (other) other.t = Math.min(other.t, .09); }
    for (const k of near) { const h = this.houses.get(k); if (h.paint === t.paint) continue; h.paint = t.paint; if (t.paint === RED && !h.paid) { h.paid = true; this.points(50); } this.say('house', { x: h.x, y: h.y, paint: t.paint }); }
  }
  points(n) { this.score += n; if (this.score >= this.nextLife) { this.nextLife += 20000; this.lives++; this.say('life'); } }

  /* ---------- The clock ---------- */
  step(dt) {
    if (this.state === 'over') return;
    if (this.state === 'ready') { if ((this.timer -= dt) <= 0) { this.state = 'play'; this.say('go'); } return; }
    if (this.state === 'clear') { this.timer -= dt; this.blasts = this.blasts.filter(b => (b.t += dt) < WET); if (this.timer <= 0) this.load(this.street + 1); return; }
    this.time += dt; if (this.time > 150 + this.birds * 12 && this.birds < 6) { this.birds++; const c = [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].sort((a, b) => Math.hypot(b[0] - this.me.x, b[1] - this.me.y) - Math.hypot(a[0] - this.me.x, a[1] - this.me.y)); this.hire('p', ...c[0]); this.say('bird', { first: this.birds === 1 }); }
    if (this.state === 'hit' && (this.timer -= dt) <= 0) { if (this.lives <= 0) { this.state = 'over'; this.say('over'); return; } Object.assign(this.me, { x: this.start[0], y: this.start[1], safe: 3, hold: null, hold2: null, face: 1 }); if (this.tinAt(...this.start)) this.tins.splice(this.tins.indexOf(this.tinAt(...this.start)), 1); this.state = 'play'; this.say('back'); }
    for (const t of [...this.tins]) { t.age += dt; this.roll(t, dt); t.t -= dt; }
    for (let t; (t = this.tins.find(t => t.t <= 0));) this.burst(t);
    this.blasts = this.blasts.filter(b => (b.t += dt) < WET);
    const m = this.me; m.safe = Math.max(0, m.safe - dt); if (this.state === 'play') { this.walk(m, dt); this.pick(); }
    for (const e of [...this.crew]) this.act(e, dt);
    this.wash(); if (!this.grey && this.state !== 'over') { const bonus = Math.max(0, Math.round(180 - this.time)) * 10; this.points(bonus); this.state = 'clear'; this.timer = 3.2; this.tins = []; this.say('clear', { bonus }); }
  }
  wash() { // who got paint on them
    for (const b of this.blasts) for (const e of [...this.crew, this.me]) {
      if (e.mode === 'bath' || e.safe > 0 || (e.me && this.state !== 'play') || (e.kind === 'P' && b.paint === BLUE)) continue; const slack = e.me ? .4 : .5; if (!b.cells.some(([x, y]) => Math.abs(e.x - x) < slack && Math.abs(e.y - y) < slack)) continue;
      if (e.me) this.caught(b.paint === BLUE ? 'blue' : 'red');
      else if (e.umbrella) { e.umbrella = false; e.safe = 1; this.say('umbrella', { x: e.x, y: e.y }); }
      else { const n = b.by.me ? POINTS[e.kind] * 2 ** b.hits++ : 0; this.points(n); this.say('splat', { x: e.x, y: e.y, kind: e.kind, points: n, paint: b.paint, last: e.kind === 'P' && e.lives === 1 }); if (e.kind === 'P' && --e.lives > 0) { e.mode = 'bath'; e.busy = 6; } else this.crew.splice(this.crew.indexOf(e), 1); }
    }
    if (this.state === 'play' && !this.me.safe) for (const e of this.crew) if (e.kind !== 'P' && e.mode !== 'bath' && Math.hypot(e.x - this.me.x, e.y - this.me.y) < .62) { this.caught(e.kind); break; }
  }
  caught(by) { const m = this.me; if (m.safe > 0) return; if (m.coat) { m.coat = false; m.safe = 2; this.say('coat', { x: m.x, y: m.y }); return; } this.lives--; this.state = 'hit'; this.timer = 1.9; m.going = false; this.say('caught', { by, x: m.x, y: m.y }); }
  pick() {
    const m = this.me, k = at(Math.round(m.x), Math.round(m.y)), item = this.items.get(k); if (!item) return; this.items.delete(k); let got = item;
    if (item === 'tin') { if (m.max < 6) m.max++; else got = 'cake'; } if (item === 'reach') { if (m.reach < 7) m.reach++; else got = 'cake'; } if (item === 'skates') { if (m.skates < 4) m.skates++; else got = 'cake'; } if (item === 'boots') { if (m.boots) got = 'cake'; m.boots = true; } if (item === 'coat') { if (m.coat) got = 'cake'; m.coat = true; }
    this.points(got === 'cake' ? 200 : 50); this.say('item', { item, got, x: xOf(k), y: yOf(k), points: got === 'cake' ? 200 : 50 });
  }

  /* ---------- Carmine: follows the thumb, and slides round corners ---------- */
  walk(m, dt) { const go = dt * (3 + m.skates * .4); m.going = m.hold !== null && (this.slide(m, m.hold, go, true) || (m.hold2 !== null && this.slide(m, m.hold2, go))); }
  slide(m, d, go, push) {
    const [a, b] = DIRS[d], P = a ? 'x' : 'y', Q = a ? 'y' : 'x', s = a || b, p0 = m[P], q0 = m[Q], cell = (p, q) => a ? [p, q] : [q, p]; let lane = Math.round(m[Q]); const here = Math.round(m[P]), before = (here - m[P]) * s; m.face = d;
    if (!this.open(...cell(here + s, lane))) {
      if (before > 1e-6 && Math.abs(m[Q] - lane) < 1e-6) { m[P] += s * Math.min(go, before); return true; }
      const off = m[Q] - lane, side = lane + Math.sign(off);
      if (Math.abs(off) > .05 && this.open(...cell(here, side)) && this.open(...cell(here + s, side))) lane = side;
      else { const t = push && m.boots && Math.abs(off) < .3 && this.tinAt(...cell(here + s, lane)); if (t && t.roll < 0) { const [x, y] = cell(here + 2 * s, lane); if (this.open(x, y) && !this.crew.some(e => Math.hypot(e.x - x, e.y - y) < .75)) { t.kicked = true; t.roll = d; this.say('kick'); } } return false; }
    }
    const off = lane - m[Q], turn = Math.min(go, Math.abs(off)); m[Q] += Math.sign(off) * turn; if (Math.abs(lane - m[Q]) < 1e-6) m[Q] = lane; m[P] += s * (go - turn); return m[P] !== p0 || m[Q] !== q0;
  }

  /* ---------- The others walk from square to square ---------- */
  act(e, dt) {
    e.safe = Math.max(0, e.safe - dt); const fast = e.mode === 'charge' ? 6 : (e.speed || SPEED[e.kind]) * this.haste;
    if (e.busy > 0) { e.busy -= dt; if (e.busy > 0) return; if (e.mode === 'bath') { [e.x, e.y] = e.home; [e.tx, e.ty] = e.home; e.mode = 'walk'; e.safe = 2; this.say('return'); } if (e.mode === 'scrub') { const h = this.houses.get(e.job); if (h?.paint === RED) { h.paint = GREY; this.say('scrub', { x: h.x, y: h.y }); } e.mode = 'walk'; } if (e.mode === 'aim') { e.mode = 'charge'; this.say('charge'); } if (e.mode === 'dizzy') e.mode = 'walk'; }
    let go = fast * dt; e.going = true;
    for (let i = 0; go > 1e-6 && i < 4; i++) {
      const d = Math.abs(e.tx - e.x) + Math.abs(e.ty - e.y); if (d < 1e-6) { e.x = e.tx; e.y = e.ty; const n = this.next(e); if (n === null || n === undefined || e.busy > 0) { e.going = false; return; } e.dir = n; if (DIRS[n][0]) e.face = DIRS[n][0]; e.tx = e.x + DIRS[n][0]; e.ty = e.y + DIRS[n][1]; continue; }
      const m = Math.min(go, d); e.x += Math.sign(e.tx - e.x) * m; e.y += Math.sign(e.ty - e.y) * m; if (d - m < 1e-6) { e.x = e.tx; e.y = e.ty; } go -= m;
    }
  }
  wander(e) { const fly = e.kind === 'p', ways = [0, 1, 2, 3].filter(d => this.open(e.x + DIRS[d][0], e.y + DIRS[d][1], fly)); if (!ways.length) return null; const on = ways.filter(d => d !== (e.dir + 2) % 4); if (!on.length) return ways[0]; if (on.includes(e.dir) && this.random() < .6) return e.dir; return on[Math.floor(this.random() * on.length)]; }
  towards(e, wanted) { // the first step of the shortest way to a square that will do
    const fly = e.kind === 'p', seen = new Set([at(e.x, e.y)]), q = [[e.x, e.y, null]]; for (let i = 0; i < q.length; i++) { const [x, y, first] = q[i]; if (first !== null && wanted(x, y)) return first; for (let d = 0; d < 4; d++) { const u = x + DIRS[d][0], v = y + DIRS[d][1]; if (this.open(u, v, fly) && !seen.has(at(u, v))) { seen.add(at(u, v)); q.push([u, v, first ?? d]); } } } return null;
  }
  next(e) {
    const mx = Math.round(this.me.x), my = Math.round(this.me.y), hunt = this.state === 'play' && this.me.safe <= 0;
    if (e.kind === 'P') { const plan = this.think(e); if (plan.drop && this.drop(e)) e.rest = this.time + e.nap; if (plan.go === null) e.busy = .12; return plan.go; }
    if (e.kind === 'r') { const job = DIRS.map(([a, b]) => inside(e.x + a, e.y + b) && this.houses.get(at(e.x + a, e.y + b))).find(h => h?.paint === RED); if (job) { e.mode = 'scrub'; e.job = at(job.x, job.y); e.busy = 1.7; if (job.x !== e.x) e.face = job.x - e.x; return null; } return this.towards(e, (x, y) => DIRS.some(([a, b]) => inside(x + a, y + b) && this.houses.get(at(x + a, y + b))?.paint === RED)) ?? this.wander(e); }
    if (e.kind === 'a') {
      if (e.mode === 'charge') { const [a, b] = DIRS[e.dir]; if (this.open(e.x + a, e.y + b)) return e.dir; e.mode = 'dizzy'; e.busy = 1.1; this.say('bump'); return null; }
      if (hunt && (mx === e.x || my === e.y)) for (let d = 0; d < 4; d++) for (let i = 1; i < 7; i++) { const u = e.x + DIRS[d][0] * i, v = e.y + DIRS[d][1] * i; if (!this.open(u, v)) break; if (u === mx && v === my) { e.mode = 'aim'; e.busy = .55; e.dir = d; if (DIRS[d][0]) e.face = DIRS[d][0]; this.say('aim'); return null; } }
    }
    if ((e.kind === 'h' && hunt && this.random() < .6) || (e.kind === 'p' && hunt && this.random() < .5)) return this.towards(e, (x, y) => x === mx && y === my) ?? this.wander(e);
    return this.wander(e);
  }

  /* ---------- How a painter thinks: the peacock here, and the robot in test.js ---------- */
  ways(who, D, x, y, late = 0, keepOff) { // squares that can be reached before any paint gets there: square -> [steps, first direction]
    const s = 1 / (who.speed || 3 + who.skates * .4), out = new Map([[at(x, y), [0, null]]]), q = [[x, y]];
    for (let i = 0; i < q.length; i++) { const [cx, cy] = q[i], [n, first] = out.get(at(cx, cy)); for (let d = 0; d < 4; d++) { const u = cx + DIRS[d][0], v = cy + DIRS[d][1], k = at(u, v); if (!this.open(u, v) || out.has(k) || keepOff?.has(k)) continue; const t = D.get(k); if (t !== undefined && t < late + (n + 1.5) * s + .15) continue; out.set(k, [n + 1, first ?? d]); q.push([u, v]); } }
    return out;
  }
  think(who, keepOff) {
    const x = Math.round(who.x), y = Math.round(who.y), D = this.danger(), here = this.ways(who, D, x, y, 0, keepOff), s = 1 / (who.speed || 3 + who.skates * .4), safest = map => { let best = null; for (const [k, [n, d]] of map) if (!D.has(k) && (!best || n < best[0])) best = [n, d]; return best; };
    if (D.has(at(x, y))) { const b = safest(here); return { go: b ? b[1] : null, drop: false }; }
    const free = this.tins.filter(t => t.by === who).length < who.max && !(who.rest > this.time), rivals = who.me ? this.crew.filter(e => e.mode !== 'bath' && !e.safe) : [this.me], list = [];
    for (const [k, [n, d]] of here) {
      if (D.has(k)) continue; const u = xOf(k), v = yOf(k); if (who.me && this.items.has(k)) list.push([7 / (n + 1), k, n, d, false]);
      if (this.tins.length && !free) continue; const { cells } = this.splash(u, v, who.reach); let worth = 0; for (const h of this.facing(cells)) if (this.houses.get(h).paint !== who.paint) worth += 3; for (const [a, b] of cells) { if (this.crates.has(at(a, b))) worth += 1.3; for (const e of rivals) if (Math.abs(e.x - a) < .5 && Math.abs(e.y - b) < .5) worth += 4; } if (worth) list.push([worth / (n + 2.5), k, n, d, true]);
    }
    list.sort((a, b) => b[0] - a[0]);
    for (const [, k, n, d, tin] of list.slice(0, 8)) {
      if (tin) { const u = xOf(k), v = yOf(k), D2 = this.danger({ x: u, y: v, t: FUSE, reach: who.reach }), out = this.ways(who, D2, u, v, 0, keepOff); if (![...out.keys()].some(k => !D2.has(k))) continue; if (!n) return { go: null, drop: free }; }
      if (!n) continue; return { go: d, drop: false };
    }
    return { go: null, drop: false };
  }
}
