// The parts every game shares: a 360 x 600 screen, scoring, lives, particles, drawing helpers and sound.
// A game is add({ id, name, style, color, bg, how: [[gesture, effect]], make(run) }) where make returns
// { start(), respawn?(), update(dt), draw(c), and any of drag(dx,dy,x,y) press(x,y) release(vx,vy,x,y) tap(x,y) swipe('up'...) }.
// bot(s, run, t) plays the game: it draws the menu picture and drives the tests.
const W = 360, H = 600, TAU = Math.PI * 2, GAMES = [];
const add = g => GAMES.push(g);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const Sound = {
  on: true, ctx: null,
  wake() { try { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state !== 'running') this.ctx.resume(); } catch {} },
  tone(f, f2, len, type = 'square', vol = .06, at = 0) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + len);
  },
  play(n, k = 0) {
    const T = (...a) => this.tone(...a), up = 2 ** (k / 12);
    ({ tick: () => T(520 * up, 560 * up, .04, 'triangle', .07), hop: () => T(300, 620, .09, 'triangle', .12), shoot: () => T(760, 240, .08, 'square', .025),
      hit: () => T(190, 70, .12, 'square', .07), pop: () => T(420 * up, 900 * up, .09, 'triangle', .13), bounce: () => T(330, 300, .05, 'square', .04),
      good: () => [0, 4, 7].forEach((s, i) => T(520 * 2 ** (s / 12), 520 * 2 ** (s / 12), .12, 'triangle', .11, i * .06)),
      level: () => [0, 4, 7, 12, 16].forEach((s, i) => T(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), .18, 'triangle', .12, i * .09)),
      lose: () => { T(420, 70, .5, 'sawtooth', .07); T(210, 50, .6, 'square', .05, .08); }, boom: () => { T(140, 30, .35, 'sawtooth', .12); T(90, 25, .4, 'square', .08); } })[n]?.();
  } };

class Run {
  constructor(def, demo = false) {
    Object.assign(this, { def, demo, score: 0, lives: 3, level: 1, t: 0, over: false, freeze: 0, shake: 0, bits: [], notes: [], held: {}, banner: null });
    this.s = def.make(this); this.s.start();
  }
  sfx(n, k) { if (!this.demo) Sound.play(n, k); }
  gain(n, x, y, col = '#fff') { this.score += n; if (x != null) this.notes.push({ s: '+' + n, x: clamp(x, 24, W - 24), y, col, t: .8 }); }
  say(s, t = 1.3) { this.banner = { s, t }; }
  burst(x, y, col, n = 10, v = 150) { for (let i = 0; i < n && this.bits.length < 260; i++) { const a = Math.random() * TAU, k = v * (.3 + Math.random() * .7); this.bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, r: 2 + Math.random() * 3, t: .3 + Math.random() * .4, col }); } }
  lose(msg) { if (this.freeze > 0 || this.over) return; this.lives--; this.sfx('lose'); this.shake = .35; this.freeze = 1.1; if (msg) this.say(msg, 1.1); this.after = () => this.lives > 0 ? this.s.respawn?.() : (this.over = true); }
  end(msg) { if (this.freeze > 0 || this.over) return; this.lives = 0; this.sfx('lose'); this.freeze = 1.1; this.say(msg, 1.1); this.after = () => this.over = true; }
  next(msg) { if (this.freeze > 0 || this.over) return; this.sfx('level'); this.say(msg, 1.4); this.freeze = 1.4; this.after = () => { this.level++; this.s.start(); }; }
  step(dt) {
    if (this.over) return;
    this.t += dt; this.shake = Math.max(0, this.shake - dt);
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.t -= dt; } this.bits = this.bits.filter(b => b.t > 0);
    for (const n of this.notes) { n.y -= 34 * dt; n.t -= dt; } this.notes = this.notes.filter(n => n.t > 0);
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    if (this.freeze > 0) { if ((this.freeze -= dt) <= 0) { const f = this.after; this.after = null; f?.(); } return; }
    this.s.update(dt);
  }
  draw(c) {
    c.save(); if (this.shake > 0) c.translate(Math.sin(this.t * 90) * 10 * this.shake, Math.cos(this.t * 70) * 10 * this.shake);
    this.s.draw(c);
    for (const b of this.bits) disc(c, b.x, b.y, b.r * Math.min(1, b.t * 4), b.col);
    for (const n of this.notes) label(c, n.s, n.x, n.y, 17, n.col);
    if (this.banner) { const y = 270, w = Math.max(150, this.banner.s.length * 17 + 50); box(c, W / 2 - w / 2, y - 32, w, 64, 32, '#2b0a1e'); label(c, this.banner.s, W / 2, y + 1, 28, '#fff', false); }
    c.restore();
  }
}

// Moves e along a grid: e.k runs 0 to 1 from cell (e.x, e.y) to the next in direction e.d, and pick(e) chooses e.d at every cell.
const glide = (e, v, dt, pick) => { if (!e.d) { pick(e); if (!e.d) return; } e.k += v * dt; if (e.k < 1) return; e.x += DIRS[e.d][0]; e.y += DIRS[e.d][1]; e.k -= 1; pick(e); if (!e.d) e.k = 0; };
const turnBack = e => { if (e.d && e.k > 0) { e.x += DIRS[e.d][0]; e.y += DIRS[e.d][1]; e.k = 1 - e.k; } e.d = OPP[e.d]; };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

// ---------- drawing ----------
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const path = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); };
const stroke = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
const label = (c, s, x, y, size, col, edge = true, align = 'center') => { c.font = `${size}px "Bagel Fat One",Figtree,sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; if (edge) { c.strokeStyle = '#2b0a1e'; c.lineWidth = size / 4; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
const eyes = (c, x, y, r, gap, lx = 0, ly = 0, white = '#fff') => { for (const s of [-1, 1]) { disc(c, x + s * gap, y, r, white); disc(c, x + s * gap + lx * r * .4, y + ly * r * .4, r * .55, '#1d1020'); } };
const at = (c, x, y, rot, f, sx = 1, sy = sx) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); f(); c.restore(); };
