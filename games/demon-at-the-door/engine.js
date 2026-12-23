/* A gas of hard discs in a house with two rooms. Upstairs is y 0 to H, then the beam with the door, then the cellar.
   Discs only trade speed when they touch, so energy is kept and temperature is simply the mean energy per molecule. */
export const W = 360, H = 170, BEAM = 16, TALL = 2 * H + BEAM, MID = H + BEAM / 2;
export const E0 = 9800, T0 = 293;             // mean energy per molecule at 20 °C (a light molecule then flies at 140 a second)
export const DT = 1 / 240, RUN = 1500, HAND = 50; // time step, speed of the demon, top speed of a lid moved by hand
export const LOW = 85;                       // a hand can push the lid down to here
const LAND = Math.LN2;                        // Landauer: erasing one note gives off at least kT ln 2 of heat

export const energy = m => m.k * (m.vx * m.vx + m.vy * m.vy) / 2;
export const degrees = e => e / E0 * T0 - 273;
export const isUp = m => m.y < MID;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* Speeds as they are in a real gas (Maxwell's distribution), scaled so the group has exactly this temperature. */
function warm(ms, deg, rnd) {
  if (!ms.length) return;
  for (const m of ms) { const a = Math.sqrt(-2 * Math.log(1 - rnd() * .985)) / Math.sqrt(m.k), b = rnd() * 2 * Math.PI; m.vx = a * Math.cos(b); m.vy = a * Math.sin(b); }
  scale(ms, (deg + 273) / T0 * E0 * ms.length / ms.reduce((s, m) => s + energy(m), 0));
}
function scale(ms, by) { const f = Math.sqrt(Math.max(by, 0)); for (const m of ms) { m.vx *= f; m.vy *= f; } }

export class House {
  /* L.up and L.down list the groups in each room: { n, t (°C), k (mass, 1 or 4) } */
  constructor(L, rnd = Math.random) {
    this.L = L; this.rnd = rnd; this.m = []; this.t = 0; this.passed = 0; this.lines = 0; this.gone = 0; this.burnt = 0;
    this.half = (L.gap || 60) / 2;
    this.door = { x: W / 2, want: W / 2, hold: false, open: !!L.ajar };
    this.lid = { y: L.lid === 'weight' ? L.lidAt : 0, v: 0, want: 0 };
    this.events = [];
    for (const up of [true, false]) for (const g of (up ? L.up : L.down) || []) { const group = []; for (let i = 0; i < g.n; i++) group.push(this.add(up, g.k || 1)); warm(group, g.t, rnd); }
  }
  add(up, k = 1) {
    const r = k > 1 ? 13 : 9, a = up ? this.lid.y : H + BEAM; let m;
    for (let i = 0; i < 400; i++) { m = { x: r + this.rnd() * (W - 2 * r), y: a + r + this.rnd() * (H - (up ? a : 0) - 2 * r), vx: 0, vy: 0, k, r, pass: false, spin: this.rnd() * 6 }; if (this.m.every(o => Math.hypot(o.x - m.x, o.y - m.y) > o.r + r + 1)) break; }
    this.m.push(m); return m;
  }
  room(up) {
    const ms = this.m.filter(m => isUp(m) === up), e = ms.reduce((s, m) => s + energy(m), 0), h = up ? H - this.lid.y : H;
    return { ms, n: ms.length, e, mean: ms.length ? e / ms.length : 0, t: ms.length ? degrees(e / ms.length) : null, bar: e / E0 / 12 * H / h }; // 12 molecules at 20 °C press with 1 bar
  }
  full() { return this.L.lines && this.lines >= this.L.lines; }
  erase() { // the heat goes upstairs, where the stove is
    const n = this.lines; if (!n) return; const all = this.m.reduce((s, m) => s + energy(m), 0) / this.m.length, up = this.room(true), to = up.n ? up : this.room(false);
    scale(to.ms, 1 + n * LAND * all / to.e); this.lines = 0; this.burnt += n; this.events.push({ k: 'erase' });
  }
  heat(f) { scale(this.m, f); }

  step() {
    const { L, m: ms, door, lid } = this, h = DT; this.t += h;
    /* the demon runs to the finger and opens when he is there */
    door.x += clamp(clamp(door.want, this.half, W - this.half) - door.x, -RUN * h, RUN * h);
    const there = Math.abs(clamp(door.want, this.half, W - this.half) - door.x) < 1, was = door.open;
    door.open = L.nodoor || this.full() ? false : L.ajar ? !door.hold : door.hold && (there || (was && door.hold));
    if (was && !door.open && L.ajar) for (const m of ms) if (m.pass) m.vy = Math.abs(m.vy) * (m.y < MID ? -1 : 1); // the floor sweeps them to their side
    if (door.open !== was) this.events.push({ k: door.open ? 'open' : 'shut' });
    const nowall = L.ajar === 'all' && door.open;
    /* the lid */
    if (L.lid === 'hand') lid.v = clamp((clamp(lid.want, 0, LOW) - lid.y) / h, -HAND, HAND);
    if (L.lid === 'weight') lid.v += L.pull * h;
    if (L.lid) { lid.y += lid.v * h; if (lid.y < 0) { lid.y = 0; if (lid.v < 0) lid.v = 0; } if (lid.y > H - 40) { lid.y = H - 40; if (lid.v > 0) lid.v = 0; } }

    for (let i = ms.length - 1; i >= 0; i--) {
      const m = ms[i], up = m.y < MID; m.x += m.vx * h; m.y += m.vy * h; const r = m.r;
      if (m.x < r) { m.x = r; m.vx = Math.abs(m.vx); this.rough(m); m.vx = Math.abs(m.vx); } else if (m.x > W - r) { m.x = W - r; m.vx = Math.abs(m.vx); this.rough(m); m.vx = -Math.abs(m.vx); }
      if (m.y > TALL - r) { m.y = TALL - r; this.rough(m); m.vy = -Math.abs(m.vy); }
      if (L.sky) { if (m.y < -r * 3) { ms.splice(i, 1); this.gone++; continue; } }
      else if (m.y < lid.y + r) {
        m.y = lid.y + r;
        if (L.lid === 'weight') { const M = L.mass, a = m.vy, b = lid.v; if (a < b) { m.vy = ((m.k - M) * a + 2 * M * b) / (m.k + M); lid.v = ((M - m.k) * b + 2 * m.k * a) / (m.k + M); } }
        else if (m.vy < lid.v) m.vy = 2 * lid.v - m.vy;
      }
      /* the beam: a molecule in the doorway may finish its way even if the door shuts */
      const over = up ? m.y + r > H : m.y - r < H + BEAM;
      if (!over) m.pass = false;
      else if (!m.pass) {
        if (nowall || (door.open && Math.abs(m.x - door.x) < this.half - r * .45)) m.pass = true;
        else if (up) { m.y = H - r; if (m.vy > 0) { m.vy = -m.vy; } }
        else { m.y = H + BEAM + r; if (m.vy < 0) { m.vy = -m.vy; } }
      }
      if (m.pass && !nowall) { // no dawdling in the doorway
        const s = Math.hypot(m.vx, m.vy); if (Math.abs(m.vy) < s * .35) { m.vy = (Math.sign(m.vy) || 1) * s * .35; m.vx = (Math.sign(m.vx) || 1) * s * Math.sqrt(1 - .35 * .35); }
      }
      if (up !== m.y < MID) { this.passed++; if (L.lines) this.lines = Math.min(L.lines, this.lines + 1); this.events.push({ k: 'pass', m }); }
    }
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      const a = ms[i], b = ms[j], R = a.r + b.r, dx = b.x - a.x; if (dx > R || dx < -R) continue; const dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= R * R || !d2) continue;
      if (!a.pass && !b.pass && a.y < MID !== b.y < MID) continue; // the beam is between them
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, sum = a.k + b.k, gap = R - d, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      const oa = a.y < MID, ob = b.y < MID; a.x -= nx * gap * b.k / sum; a.y -= ny * gap * b.k / sum; b.x += nx * gap * a.k / sum; b.y += ny * gap * a.k / sum;
      if (oa !== a.y < MID) a.y = MID + (oa ? -.01 : .01); if (ob !== b.y < MID) b.y = MID + (ob ? -.01 : .01);
      if (v < 0) { const p = 2 * v / sum; a.vx += p * b.k * nx; a.vy += p * b.k * ny; b.vx -= p * a.k * nx; b.vy -= p * a.k * ny; if (this.onhit) this.onhit(a, b, -v); }
    }
    if (L.bath !== undefined && !(Math.round(this.t / h) % 24)) { const c = this.room(false); if (c.n) scale(c.ms, 1 + ((L.bath + 273) / T0 * E0 / c.mean - 1) * .16); } // cool water takes the heat away
    if (L.leak && !(Math.round(this.t / h) % 24)) { // warmth creeps through the beam
      const u = this.room(true), c = this.room(false); if (u.n && c.n) { const q = L.leak * (u.mean - c.mean) * 24 * h; scale(u.ms, 1 - q / u.e); scale(c.ms, 1 + q / c.e); }
    }
  }
  rough(m) { // walls are not perfectly smooth: a bounce turns the path a little, so nobody flies back and forth for ever
    const a = (this.rnd() - .5) * .5, c = Math.cos(a), q = Math.sin(a), x = m.vx; m.vx = x * c - m.vy * q; m.vy = x * q + m.vy * c;
  }
}

/* When a molecule will reach the beam and where, if nothing gets in its way */
export function arrival(m) {
  if (m.pass) return null; const up = isUp(m), d = up ? H - m.r - m.y : m.y - m.r - H - BEAM, v = up ? m.vy : -m.vy; if (v < 4) return null;
  const t = Math.max(0, d) / v, a = m.r, w = W - 2 * m.r; let x = (m.x - a + m.vx * t) % (2 * w); if (x < 0) x += 2 * w; return { t, x: a + (x > w ? 2 * w - x : x) };
}

export const GOALS = {
  upHot: { text: v => `Upstairs ${v}° or hotter`, ok: (s, v, u) => u.t !== null && u.t >= v },
  upCold: { text: v => `Upstairs ${v}° or colder`, ok: (s, v, u) => u.t !== null && u.t <= v },
  downCold: { text: v => `Cellar ${v}° or colder`, ok: (s, v, u, c) => c.t !== null && c.t <= v },
  upAll: { text: () => 'Everyone upstairs', ok: (s, v, u, c) => !c.n },
  downAll: { text: () => 'Everyone in the cellar', ok: (s, v, u) => !u.n },
  keep: { text: v => `At least ${v} left in the cellar`, ok: (s, v, u, c) => c.n >= v },
  upBar: { text: v => `Upstairs ${v} bar`, ok: (s, v, u) => u.bar >= v - .001 },
  even: { text: () => 'Same pressure in both', ok: (s, v, u, c) => Math.abs(u.bar - c.bar) <= v },
  same: { text: () => 'Both rooms equally warm', ok: (s, v, u, c) => u.t !== null && c.t !== null && Math.abs(u.t - c.t) <= v },
  lift: { text: () => 'Lid up at the mark', ok: (s, v) => s.lid.y <= v },
  light: { text: () => 'Small ones upstairs', ok: (s, v, u, c) => c.ms.every(m => m.k > 1) },
  heavy: { text: () => 'Big ones in the cellar', ok: (s, v, u) => u.ms.every(m => m.k === 1) },
};
export function check(s) {
  const u = s.room(true), c = s.room(false), moving = s.m.some(m => m.pass);
  return Object.entries(s.L.goal || {}).map(([k, v]) => ({ k, text: GOALS[k].text(v), ok: GOALS[k].ok(s, v, u, c), moving }));
}

/* Which molecules are worth letting through now. Used for the rings of the hint and by test.js. */
export function wanted(s, m) {
  const g = s.L.goal || {}, up = isUp(m), u = s.room(true), c = s.room(false), e = energy(m), T = t => (t + 273) / T0 * E0;
  if (g.upAll !== undefined) return !up;
  if (g.downAll !== undefined) return up;
  if (g.light !== undefined) return up === m.k > 1;
  if (g.upBar || g.lift) return !up;
  if (g.keep) return !up && e > c.mean * 1.25;
  if (g.same) return true;
  if (g.upCold !== undefined) return up ? e > u.mean : e < u.mean;
  if (g.even) { if (!GOALS.even.ok(s, g.even, u, c) && u.t >= g.upHot) return u.bar > c.bar ? up && e < u.mean : !up; return up ? e < u.mean * .8 : e > u.mean * 1.05; }
  if (g.upHot === undefined) return up ? e < c.mean * .8 : e > c.mean * 1.3;
  const mid = (u.n && c.n) ? (u.mean + c.mean) / 2 : c.mean || u.mean;
  if (g.downCold === undefined) return up ? e < u.mean * .7 : e > (u.n ? u.mean : mid);
  return up ? e < Math.min(mid, T(g.upHot)) * .8 : e > Math.max(mid, T(g.downCold)) * 1.2;
}
