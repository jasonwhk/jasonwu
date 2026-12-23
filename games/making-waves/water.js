'use strict';
/* The pool: a real wave equation on a grid. Nothing about interference is scripted.
   Crests and troughs simply add up, bend round walls, bounce and slow down in the shallows.
   Lengths are in cells. 10 cells are 1 metre. */
const Water = (() => {
  const W = 144, H = 160, PAD = 18;            // the visible pool, and the hidden rim that swallows waves
  const NX = W + 2 * PAD, NY = H + 2 * PAD;
  const SPEED = 0.3, SLOW = 0.55;              // cells per step in deep water, and the factor in the shallows
  const RATE = 140;                            // steps per second
  const TAU = Math.PI * 2, SPOT = 1.6;         // size of the spot a ball pushes on
  const at = (x, y) => (Math.round(y) + PAD) * NX + Math.round(x) + PAD;

  const inRect = (r, x, y) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];
  const inOval = (o, x, y) => ((x - o[0]) / o[2]) ** 2 + ((y - o[1]) / o[3]) ** 2 <= 1;

  function make({ walls = [], shallows = [] } = {}) {
    const n = NX * NY;
    let now = new Float32Array(n), old = new Float32Array(n);
    const c2 = new Float32Array(n), keep = new Float32Array(n), mid = new Float32Array(n), power = new Float32Array(n);
    const wall = new Uint8Array(n);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x = i - PAD, y = j - PAD, k = j * NX + i;
      wall[k] = walls.some(r => inRect(r, x, y)) ? 1 : 0;
      const slow = shallows.some(o => inOval(o, x, y)) ? SLOW : 1;
      c2[k] = wall[k] ? 0 : (SPEED * slow) ** 2;
      const out = Math.max(0, -x, x - W + 1, -y, y - H + 1) / PAD;
      keep[k] = 1 - 0.0004 - 0.12 * out * out;
    }
    // A wall reflects: water next to it has no slope towards it, so that neighbour is left out of the sum.
    for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i;
      let sum = 20;
      for (const d of [-1, 1, -NX, NX]) if (wall[k + d]) sum -= 4;
      for (const d of [-NX - 1, -NX + 1, NX - 1, NX + 1]) if (wall[k + d]) sum -= 1;
      mid[k] = sum;
    }

    const pool = {
      t: 0, wall, power,
      get now() { return now; },
      /* balls: [{ x, y, wl, late, size }]. late is a fraction of a beat. */
      step(balls) {
        for (let j = 1; j < NY - 1; j++) for (let k = j * NX + 1, end = k + NX - 2; k < end; k++) {
          const c = c2[k]; if (c === 0) continue;
          const u = now[k];
          const lap = (4 * (now[k - 1] + now[k + 1] + now[k - NX] + now[k + NX]) + now[k - NX - 1] + now[k - NX + 1] + now[k + NX - 1] + now[k + NX + 1] - mid[k] * u) / 6;
          old[k] = u + keep[k] * (u - old[k]) + c * lap;
        }
        pool.t++;
        for (const b of balls) {
          const om = TAU * SPEED / b.wl, aim = om * pool.t - TAU * b.late;
          if (b.turn === undefined) b.turn = aim;
          else { b.turn += om; b.turn += Math.atan2(Math.sin(aim - b.turn), Math.cos(aim - b.turn)) * 0.02; } // glide to a new timing
          const q = TAU / b.wl, push = (b.size || 1) * 4 * Math.PI * Math.exp(q * q * SPOT * SPOT / 2) * Math.sin(b.turn) * Math.min(1, pool.t / 120);
          const cx = Math.round(b.x) + PAD, cy = Math.round(b.y) + PAD, fx = b.x + PAD, fy = b.y + PAD;
          for (let j = cy - 5; j <= cy + 5; j++) for (let i = cx - 5; i <= cx + 5; i++) {
            if (i < 1 || j < 1 || i > NX - 2 || j > NY - 2) continue;
            const k = j * NX + i;
            old[k] += c2[k] * push * Math.exp(-((i - fx) ** 2 + (j - fy) ** 2) / (2 * SPOT * SPOT)) / (TAU * SPOT * SPOT);
          }
        }
        [now, old] = [old, now];
        if (pool.t & 1) for (let k = 0; k < n; k++) power[k] += (now[k] * now[k] - power[k]) * 0.018;
      },
      /* a finger or a pebble */
      poke(x, y, size) {
        for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
          const a = Math.round(x) + i, b = Math.round(y) + j;
          if (a < 0 || b < 0 || a >= W || b >= H || wall[at(a, b)]) continue;
          now[at(a, b)] -= size * Math.exp(-(i * i + j * j) / 9);
        }
      },
      height: (x, y) => now[at(x, y)],
      strength: (x, y) => Math.sqrt(2 * power[at(x, y)]), // how high the crests are here, averaged over about a second
    };
    return pool;
  }
  return { W, H, PAD, NX, NY, SPEED, RATE, at, make, inRect, inOval };
})();
if (typeof module !== 'undefined') module.exports = Water;
