/* The rules of the game, without any drawing or sound. Distances are in tiles and times in seconds. */
import { PARTIES } from './levels.js';

export const W = 19, H = 23, DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export const KIDS = ['Rosa', 'Beto', 'Lulu', 'Tino'];
export const TREATS = [['cupcake', 100], ['ice lolly', 300], ['doughnut', 500], ['watermelon', 700], ['pineapple', 1000], ['crown', 2000]];
const CORNERS = [[17, 1], [1, 1], [17, 21], [1, 21]], GATE = { x: 9, y: 7 }, REST = [[8.2, 9.5], [7.4, 10.5], [10.6, 10.5], [9.8, 9.5]], SHIFTS = [6, 18, 5, 20, 4, Infinity];
const wrap = x => (x + W) % W;
export const treatFor = n => TREATS[Math.min(TREATS.length, n) - 1];

export class Game {
  constructor({ party = 1, random = Math.random } = {}) { this.random = random; this.score = 0; this.lives = 3; this.nextLife = 10000; this.events = []; this.load(party); }

  load(n) {
    this.party = n; this.level = PARTIES[(n - 1) % PARTIES.length]; this.maze = this.level.maze; this.sweets = new Map();
    this.start = { x: 9, y: 15 }; while (!this.open(9, this.start.y)) this.start.y++;
    for (let y = 0; y < H; y++) for (let x = 1; x < W - 1; x++) if (this.open(x, y) && !(x === 9 && y === this.start.y)) this.sweets.set(y * W + x, (x === 1 || x === 17) && (y === 3 || y === 19) ? 'chilli' : 'sweet');
    this.total = this.sweets.size; this.treat = null; this.treatsDue = [Math.round(this.total * .65), Math.round(this.total * .3)]; this.place(); this.say('party');
  }

  place() {
    const quick = Math.max(.35, 1 - (this.party - 1) * .12);
    this.state = 'ready'; this.timer = 1.9; this.hot = 0; this.combo = 0; this.freeze = 0; this.shift = 0; this.shiftT = SHIFTS[0];
    this.me = { x: this.start.x, y: this.start.y, dx: -1, dy: 0, p: 0, going: false, face: -1 }; this.want = null;
    this.kids = KIDS.map((name, i) => ({ name, i, mode: 'pen', wait: [0, 2.5, 6, 11][i] * quick, fx: REST[i][0], fy: REST[i][1], x: 9, y: 7, dx: 0, dy: 0, p: 0, scared: false, face: i % 2 ? 1 : -1 }));
    Object.assign(this.kids[0], { mode: 'out', dx: -1 });
  }

  say(type, data = {}) { this.events.push({ type, ...data }); }
  open(x, y) { return this.maze[y]?.[wrap(x)] === '.'; }
  pos(a) { return a.mode && a.mode !== 'out' ? [a.fx, a.fy] : [a.x + a.dx * a.p, a.y + a.dy * a.p]; }
  add(n) { this.score += n; if (this.score >= this.nextLife) { this.nextLife += 20000; this.lives++; this.say('life'); } }
  steer(name) { this.want = DIRS[name]; }

  get hotTime() { return Math.max(2, 7.5 - this.party * .6); }
  get mySpeed() { return 5.8 + Math.min(6, this.party - 1) * .12; }
  kidSpeed(k) {
    if (k.scared) return 3.1; if (k.y === this.tunnel(k) && (k.x < 2 || k.x > 16)) return 3.2;
    const base = 4.9 + Math.min(10, this.party - 1) * .15; return k.i === 0 && this.sweets.size < 25 ? base * 1.07 : base;
  }
  tunnel(k) { return this.maze[k.y][0] === '.' ? k.y : -1; }

  step(dt) {
    if (this.state !== 'play') {
      if (this.state === 'over') return; this.timer -= dt; if (this.timer > 0) return;
      if (this.state === 'ready') { this.state = 'play'; this.say('go'); }
      else if (this.state === 'hit') { if (--this.lives > 0) this.place(); else { this.state = 'over'; this.say('over'); } }
      else if (this.state === 'clear') this.load(this.party + 1);
      return;
    }
    if (this.freeze > 0) { this.freeze -= dt; for (const k of this.kids) if (k.mode === 'float' && !k.fresh) this.moveKid(k, dt); return; }
    for (const k of this.kids) k.fresh = false;
    if (this.hot > 0) { this.hot -= dt; if (this.hot <= 0) { this.hot = 0; for (const k of this.kids) k.scared = false; this.say('cool'); } }
    else if ((this.shiftT -= dt) <= 0) { this.shiftT = SHIFTS[++this.shift]; this.turnRound(); }
    if (this.treat && (this.treat.t -= dt) <= 0) this.treat = null;
    this.moveMe(this.mySpeed * dt); if (this.state !== 'play') return;
    for (const k of this.kids) this.moveKid(k, dt);
    this.touch();
  }

  /* ---------- The piñata ---------- */
  moveMe(d) {
    const m = this.me, w = this.want;
    if (w) {
      if (m.going && w[0] === -m.dx && w[1] === -m.dy) { m.x = wrap(m.x + m.dx); m.y += m.dy; m.p = 1 - m.p; [m.dx, m.dy] = w; this.want = null; }
      else if ((!m.going || m.p < .35) && this.open(m.x + w[0], m.y + w[1])) { [m.dx, m.dy] = w; m.going = true; this.want = null; } // a turn that comes a little late still counts
    }
    if (m.going) {
      m.p += d;
      if (m.p >= 1) {
        m.p -= 1; m.x = wrap(m.x + m.dx); m.y += m.dy; const t = this.want;
        if (t && this.open(m.x + t[0], m.y + t[1])) { [m.dx, m.dy] = t; this.want = null; } else if (!this.open(m.x + m.dx, m.y + m.dy)) { m.going = false; m.p = 0; }
      }
      if (m.dx) m.face = m.dx;
    }
    const [x, y] = this.pos(m); this.eat(wrap(Math.round(x)), Math.round(y));
  }

  eat(x, y) {
    const key = y * W + x, s = this.sweets.get(key);
    if (this.treat && Math.abs(x - this.treat.x) + Math.abs(y - this.treat.y) === 0) { this.add(this.treat.points); this.say('treat', { x, y, points: this.treat.points }); this.treat = null; }
    if (!s) return; this.sweets.delete(key); this.add(s === 'chilli' ? 50 : 10); this.say(s, { x, y });
    if (s === 'chilli') { this.hot = this.hotTime; this.combo = 0; for (const k of this.kids) if (k.mode !== 'float') k.scared = true; this.turnRound(); }
    if (this.sweets.size === this.treatsDue[0]) { this.treatsDue.shift(); const [name, points] = treatFor(this.party); this.treat = { x: 9, y: 13, t: 9.5, name, points }; this.say('served'); }
    if (!this.sweets.size) { this.state = 'clear'; this.timer = 2.6; this.hot = 0; this.treat = null; this.say('clear'); }
  }

  /* ---------- The children ---------- */
  turnRound() { for (const k of this.kids) if (k.mode === 'out') { k.x = wrap(k.x + k.dx); k.y += k.dy; k.p = 1 - k.p; k.dx = -k.dx; k.dy = -k.dy; if (k.p >= 1) { k.p = 0; k.x = wrap(k.x + k.dx); k.y += k.dy; this.choose(k); } } }

  moveKid(k, dt) {
    if (k.mode === 'pen') { if ((k.wait -= dt) <= 0) k.mode = 'leave'; return; }
    if (k.mode === 'leave') { let d = 3.4 * dt; const gx = GATE.x - k.fx; if (Math.abs(gx) > .01) { k.fx += Math.sign(gx) * Math.min(Math.abs(gx), d); return; } k.fy -= d; if (k.fy <= GATE.y) Object.assign(k, { mode: 'out', x: GATE.x, y: GATE.y, p: 0, dx: this.random() < .5 ? 1 : -1, dy: 0 }); return; }
    if (k.mode === 'float') { const [rx, ry] = REST[k.i], a = rx - k.fx, b = ry - k.fy, l = Math.hypot(a, b), d = 7.5 * dt; if (l <= d) Object.assign(k, { mode: 'pen', fx: rx, fy: ry, wait: .8, scared: false }); else { k.fx += a / l * d; k.fy += b / l * d; } return; }
    k.p += this.kidSpeed(k) * dt; if (k.p >= 1) { k.p -= 1; k.x = wrap(k.x + k.dx); k.y += k.dy; this.choose(k); } if (k.dx) k.face = k.dx;
  }

  /* Each child has their own way of finding you. All of them turn at corners only and never straight back. */
  target(k) {
    const m = this.me; if (this.shift % 2 === 0) return CORNERS[k.i];
    if (k.i === 1) return [m.x + m.dx * 4, m.y + m.dy * 4];
    if (k.i === 2) { if (Math.hypot(k.x - m.x, k.y - m.y) < 6) return [m.x, m.y]; let best = null, d = 1e9; for (const [key, s] of this.sweets) if (s === 'chilli') { const x = key % W, y = (key - x) / W, l = Math.hypot(x - m.x, y - m.y); if (l < d) { d = l; best = [x, y]; } } return best || [m.x - m.dx * 4, m.y - m.dy * 4]; }
    return [m.x, m.y];
  }
  choose(k) {
    const ways = Object.values(DIRS).filter(([a, b]) => !(a === -k.dx && b === -k.dy) && this.open(k.x + a, k.y + b)); if (!ways.length) { k.dx = -k.dx; k.dy = -k.dy; return; }
    let go = ways[Math.floor(this.random() * ways.length)];
    if (!k.scared && !(k.i === 3 && this.random() < .5)) { const [tx, ty] = this.target(k); let d = 1e9; for (const w of ways) { const l = Math.hypot(wrap(k.x + w[0]) - tx, k.y + w[1] - ty); if (l < d) { d = l; go = w; } } }
    [k.dx, k.dy] = go;
  }

  touch() {
    const [x, y] = this.pos(this.me);
    for (const k of this.kids) {
      if (k.mode !== 'out') continue; const [a, b] = this.pos(k), dx = Math.abs(a - x); if (Math.hypot(Math.min(dx, W - dx), b - y) > .62) continue;
      if (k.scared) { const points = 200 * 2 ** this.combo++; this.add(points); Object.assign(k, { mode: 'float', fx: a, fy: b, fresh: true }); this.freeze = .45; this.say('caught', { x: a, y: b, points, kid: k.i }); return; }
      this.state = 'hit'; this.timer = 2.2; this.treat = null; this.say('hit', { x, y, kid: k.i }); return;
    }
  }
}
