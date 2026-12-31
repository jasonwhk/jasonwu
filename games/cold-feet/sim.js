// Cold Feet: the rules of the six events. No drawing here, so it also runs in node (tests/bot.js plays every event).
// Every event is { name, better: 'high'|'low', make(cup, seed), step(s, i, dt), text(score) }. cup is 0, 1 or 2 and makes things harder.
// i is what the hands do: x, y (-1..1, lean right and lean forward), down (thumb resting), press (0, or -1 left / 1 right side), release, swipe ('l','r','u','d'), rub (0..1),
// ax, ay (where the rifle points, degrees), fire, and for curling aim, pull (0..1) and spin (-1, 1). s.fx collects what happened this step, as [name, value].
const Sim = (() => {
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clock = t => t >= 60 ? `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0')}` : t.toFixed(2) + ' s';
const G = 9.81;

// ---------- ski jump: hold to crouch, let go at the red line, balance, tap to land. Two jumps.
const LIFT = .0041, IN = 96, hillY = [];
{ let y = -3.4; const slope = x => x < 12 ? .1 + x * .012 : x < 55 ? lerp(.244, .72, ease((x - 12) / 43)) : x < 112 ? .72 : lerp(.72, -.03, ease((x - 112) / 62)); for (let x = 0; x <= 260; x++) { hillY.push(y); y -= slope(x + .5); } }
const hill = x => { x = clamp(x, 0, 259); const i = x | 0; return lerp(hillY[i], hillY[i + 1], x - i); }, hillSlope = x => hill(x + .5) - hill(x - .5);
const inAngle = d => lerp(.19, .62, ease((IN - d - 10) / 22)); // steepness of the ramp, d metres from the gate
const ramp = []; { let x = 0, y = 0; for (let d = IN; d >= 0; d--) { ramp[d] = [x, y]; const a = inAngle(d - .5); x -= Math.cos(a); y += Math.sin(a); } }
const rampAt = d => { d = clamp(d, 0, IN - .001); const i = d | 0, f = d - i; return [lerp(ramp[i][0], ramp[i + 1][0], f), lerp(ramp[i][1], ramp[i + 1][1], f)]; };
const jump = { name: 'Ski jump', better: 'high', text: v => v.toFixed(1),
  make(cup, seed) { const s = { cup, r: rng(seed), round: 0, total: 0, rounds: [], t: 0, fx: [], done: false, score: 0 }; jump.gate(s); return s; },
  gate(s) { Object.assign(s, { ph: 'gate', d: 0, v: 0, x: 0, y: 0, tuck: 0, T: 0, lean: 0, lv: 0, q: 1, qs: 0, qn: 0, take: 0, tele: 0, wait: 1, early: 0 }); s.wind = [0, 1, 2, 3].map(() => [.5 + s.r() * 1.5, s.r() * 7, .5 + s.r() * .5]); },
  gust: (s, t) => s.wind.reduce((a, w) => a + Math.sin(t * w[0] * 2.2 + w[1]) * w[2], 0) * [.55, .8, 1.05][s.cup],
  step(s, i, dt) { s.t += dt; s.T += dt;
    if (s.ph === 'gate') { s.wait -= dt; if (s.wait <= 0 && (i.press || i.down)) { s.ph = 'in'; s.T = 0; s.v = 1; s.fx.push(['go']); } }
    else if (s.ph === 'in') { s.tuck += ((i.down ? 1 : 0) - s.tuck) * Math.min(1, dt * 6); s.v += (G * Math.sin(inAngle(s.d)) - .25 - lerp(.0062, .0016, s.tuck) * s.v * s.v) * dt; s.d += s.v * dt;
      const left = (IN - s.d) / s.v; if (i.release) { if (left < .5) jump.fly(s, left); else s.early = 1; } if (s.ph === 'in' && s.d >= IN) { s.d = IN; if (!i.down) jump.fly(s, 9); else if ((s.late = (s.late || 0) + dt) > .09) { jump.fly(s, 9); } } }
    else if (s.ph === 'air') { 
      const cy = clamp(i.y, -1, 1); s.lv += (s.lean * 1.9 + jump.gust(s, s.T) * ease(s.T / 1.2) + cy * 3.6 - s.lv * 1.9) * dt; s.lean += s.lv * dt; s.q = Math.exp(-((s.lean / .55) ** 2)); s.qs += s.q * dt; s.qn += dt;
      const V = Math.hypot(s.vx, s.vy), L = LIFT * (.1 + .9 * s.q) * V, D = lerp(.0062, .0030, s.q) * V; s.vx += (-s.vy * L - s.vx * D) * dt; s.vy += (s.vx * L - s.vy * D - G) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      s.high = s.y - hill(s.x); s.ttg = s.high / Math.max(1, -(s.vy - hillSlope(s.x) * s.vx));
      if ((i.press || i.release) && !s.tapped && s.ttg < .62 && s.T > .8) { s.tapped = true; s.tele = s.ttg < .3 ? 2 : 1; s.fx.push(['tele', s.tele]); }
      if (Math.abs(s.lean) > 1.15) s.over = true;
      if (s.over) s.lean = clamp(s.lean, -2.6, 2.6);
      if (s.high <= 0 && s.x > 3) { s.y = hill(s.x); s.ph = 'out'; s.T = 0; s.v = Math.hypot(s.vx, s.vy) * .9; s.dist = Math.round(jump.metres(s.x) * 2) / 2; s.crash = !!s.over || Math.abs(s.lean) > .95; const steady = s.qs / Math.max(.1, s.qn); s.style = Math.round((s.crash ? 7 + steady * 3 : [12.5, 14.5, 16.5][s.tele] + steady * 3.5) * 2) / 2; s.points = Math.max(0, Math.round((60 + (s.dist - 90) * 1.8 + s.style * 3) * 10) / 10); s.fx.push([s.crash ? 'crash' : 'land', s.dist]); } }
    else { s.v = Math.max(0, s.v - (s.crash ? 9 : s.x > 150 ? 11 : 3) * dt); s.x += s.v * dt * Math.cos(Math.atan(hillSlope(s.x))); s.y = hill(s.x); s.lean *= 1 - Math.min(1, dt * 5); if (s.T > 4.2 && !s.counted) { s.counted = true; s.rounds.push({ dist: s.dist, style: s.style, points: s.points }); s.total += s.points; s.score = s.total; if (++s.round === 2) s.done = true; else { jump.gate(s); s.counted = s.tapped = s.over = s.crash = false; s.late = 0; } } } },
  metres: x => { let d = 0; for (let k = 0; k < (x | 0); k++) d += Math.hypot(1, hillY[k + 1] - hillY[k]); return d + (x % 1); },
  fly(s, left) { s.take = left > 1 ? 0 : clamp(1.12 - left * 2.6, 0, 1); s.fx.push(['take', s.take, left]); const a = inAngle(IN); s.ph = 'air'; s.T = 0; [s.x, s.y] = rampAt(s.d); if (s.d >= IN) s.x = s.y = 0; const up = 1.9 + 1.2 * s.take; s.vx = s.v * Math.cos(a) + up * Math.sin(a); s.vy = -s.v * Math.sin(a) + up * Math.cos(a) + (s.d < IN ? (IN - s.d) * .02 : 0); s.lean = (s.r() - .5) * .5; s.lv = 0; s.high = 3; s.ttg = 9; } };

// ---------- bathtub run: push, then keep the tub on the blue line
const TRACKS = [
  [[60, 0], [45, 1 / 48], [30, 0], [50, -1 / 42], [35, 0], [70, 1 / 40], [30, 0], [35, -1 / 44], [15, 0], [35, 1 / 44], [40, 0], [75, -1 / 40], [35, 0], [50, 1 / 44], [90, 0]],
  [[60, 0], [40, -1 / 42], [18, 0], [40, 1 / 40], [18, 0], [42, -1 / 38], [30, 0], [95, 1 / 38], [30, 0], [32, -1 / 40], [12, 0], [32, 1 / 38], [12, 0], [34, -1 / 38], [40, 0], [80, 1 / 36], [30, 0], [50, -1 / 38], [90, 0]],
  [[60, 0], [40, 1 / 38], [12, 0], [40, -1 / 36], [12, 0], [120, 1 / 38], [24, 0], [32, -1 / 34], [10, 0], [32, 1 / 34], [10, 0], [32, -1 / 34], [10, 0], [32, 1 / 34], [34, 0], [95, -1 / 34], [22, 0], [40, 1 / 36], [16, 0], [60, -1 / 34], [90, 0]]];
const bends = TRACKS.map(t => { const k = []; for (const [l, c] of t) for (let j = 0; j < l; j++) k.push(c); const out = k.slice(); for (let p = 0; p < 2; p++) { const src = out.slice(); for (let j = 0; j < k.length; j++) { let a = 0, n = 0; for (let q = -9; q <= 9; q++) if (src[j + q] !== undefined) { a += src[j + q]; n++; } out[j] = a / n; } } return out; });
const R = 3.2, WALL = 1.32;
const tub = { name: 'Bathtub run', better: 'low', text: clock, WALL, R, bends,
  k: (cup, d) => bends[cup][clamp(d | 0, 0, bends[cup].length - 1)] || 0, len: cup => bends[cup].length,
  // the blue line: about where a tub sits by itself at a good speed, a bit lower
  line: (cup, d) => Math.atan(tub.k(cup, d + 5) * 30 * 30 / G) * .78,
  make: (cup, seed) => ({ cup, r: rng(seed), ph: 'push', d: 0, v: 2.5, a: 0, av: 0, t: 0, T: 0, last: 0, wait: 1.6, clean: 0, n: 0, hit: 0, hits: 0, fx: [], done: false, score: 0 }),
  step(s, i, dt) { s.T += dt; if (s.wait > 0) { const w = s.wait; s.wait -= dt; if (w > 1 && s.wait <= 1 || w > .5 && s.wait <= .5) s.fx.push(['count']); if (s.wait <= 0) s.fx.push(['go']); return; }
    if (s.ph !== 'out') s.t += dt; const L = tub.len(s.cup);
    if (s.ph === 'push') { if (i.press) { const good = i.press !== s.last; s.last = i.press; s.v += (good ? .52 : .16) * (1 - s.v / 15); s.fx.push(['push', good]); } s.v = Math.max(3, s.v - .35 * dt); s.d += s.v * dt; if (s.d > 32) { s.ph = 'ride'; s.T = 0; s.start = s.t; s.fx.push(['hop']); } return; }
    if (s.ph === 'out') { s.v = Math.max(0, s.v - 13 * dt); s.d = Math.min(L - 3, s.d + s.v * dt); s.a *= 1 - dt * 3; if (s.T > 2.6) s.done = true; return; }
    const k = tub.k(s.cup, s.d), x = clamp(i.x, -1, 1), line = tub.line(s.cup, s.d), off = s.a - line; s.off = off;
    // a left bend (k > 0) throws the tub up the right wall (a > 0)
    s.av += ((s.v * s.v * k * Math.cos(s.a) - G * Math.sin(s.a)) / R * 1.05 + x * 6.2 - s.av * 2.3) * dt; s.a += s.av * dt; s.hit -= dt;
    const good = Math.exp(-((off / .30) ** 2)); s.q = good; s.clean += good * dt; s.n += dt;
    s.v += (G * .115 - .06 - .00062 * s.v * s.v + good * .55 - Math.min(1, Math.abs(off)) * 1.5 - Math.abs(x) * .12) * dt;
    if (Math.abs(s.a) > WALL) { s.a = Math.sign(s.a) * WALL; if (s.hit <= 0) { s.v *= .9; s.hits++; s.hit = .5; s.fx.push(['bump', Math.abs(s.av)]); } s.av *= -.35; }
    s.d += s.v * dt; if (s.d >= L - 80) { s.ph = 'out'; s.T = 0; s.score = Math.round(s.t * 100) / 100; s.fx.push(['finish']); } } };

// ---------- biathlon: ski fast and the heart races; a racing heart shakes the rifle
const LAP = 120, rise = [d => Math.sin(d / 120 * 6.283) * .10, d => Math.sin(d / 60 * 6.283) * .13, d => Math.sin(d / 60 * 6.283) * .17];
const biathlon = { name: 'Biathlon', better: 'low', text: clock, LAP, GAP: 2.1,
  make: (cup, seed) => ({ cup, r: rng(seed), ph: 'ski', lap: 0, d: 0, v: 0, t: 0, T: 0, wait: 1.6, last: 0, pulse: 90, beat: 0, kick: [0, 0], sx: 0, sy: 0, pen: 0, hits: 0, shots: 0, range: 0, fx: [], done: false, score: 0 }),
  radius: s => [.74, .64, .55][s.cup] * (s.range ? .92 : 1),
  slope: (s) => rise[s.cup](s.d),
  step(s, i, dt) { s.T += dt; if (s.wait > 0) { const w = s.wait; s.wait -= dt; if (w > 1 && s.wait <= 1 || w > .5 && s.wait <= .5) s.fx.push(['count']); if (s.wait <= 0) s.fx.push(['go']); return; }
    if (s.ph !== 'out') s.t += dt; s.beat += s.pulse / 60 * dt; let thump = false; if (s.beat >= 1) { s.beat -= 1; thump = true; }
    if (s.ph === 'ski') { if (i.press) { const good = i.press !== s.last; s.last = i.press; s.v += (good ? 1.0 : .35) * (1 - s.v / 13); s.pulse = Math.min(188, s.pulse + 2.7); s.stride = i.press; s.fx.push(['stride', good]); }
      s.v += (-.28 * s.v - .012 * s.v * s.v - G * biathlon.slope(s) * .55) * dt; s.v = Math.max(.6, s.v); s.d += s.v * dt; s.pulse -= (s.pulse - 88) * .075 * dt;
      if (s.d >= LAP) { if (s.lap < 2) s.d = 0; if (s.lap === 2) { s.ph = 'out'; s.T = 0; s.score = Math.round((s.t + s.pen) * 100) / 100; s.fx.push(['finish']); } else { s.ph = 'range'; s.T = 0; s.up = [1, 1, 1, 1, 1]; s.left = 5; s.cool = .7; s.v = 0; s.fx.push(['range']); } } }
    else if (s.ph === 'range') { s.pulse -= (s.pulse - 88) * .13 * dt; const amp = clamp((s.pulse - 84) / 100, 0, 1); if (thump) { const a = s.r() * 6.283, k = (.12 + amp * amp * 1.5) * (1 + s.cup * .12); s.kick = [Math.cos(a) * k, Math.sin(a) * k]; s.fx.push(['beat', amp]); }
      const f = Math.sin(Math.min(1, s.beat * 1.35) * Math.PI) ** 2, br = .10 + amp * .35; s.sx = s.kick[0] * f + Math.sin(s.T * 1.3) * br; s.sy = s.kick[1] * f + Math.sin(s.T * 1.9 + 1) * br; s.cool -= dt; s.px = i.ax + s.sx; s.py = i.ay + s.sy;
      if (i.fire && s.cool <= 0 && s.left > 0) { s.left--; s.shots++; s.cool = .55; const g = biathlon.GAP; let hit = -1, near = 9; for (let n = 0; n < 5; n++) { const e = Math.hypot(s.px - (n - 2) * g, s.py); if (e < near) { near = e; hit = n; } }
        s.shot = [s.px, s.py]; if (near < biathlon.radius(s) && s.up[hit]) { s.up[hit] = 0; s.hits++; s.fx.push(['hit', hit]); } else { s.pen += 4; s.fx.push(['miss']); } if (!s.left) s.leave = .8; }
      if (!s.left && (s.leave -= dt) <= 0) { s.ph = 'ski'; s.T = 0; s.lap++; s.range++; s.last = 0; s.fx.push(['leave']); } }
    else { s.v = Math.max(0, s.v - 4 * dt); s.d += s.v * dt; if (s.T > 2.6) s.done = true; } } };

// ---------- speed skating: push on the beat, left, right, left
const skate = { name: 'Speed skating', better: 'low', text: clock, LEN: 500, bend: d => (d % 200) >= 100 && d < 500 && d > 0,
  make: (cup, seed) => { const r = rng(seed); return { cup, r, ph: 'line', d: 0, v: 0, t: 0, T: 0, gun: 2.2 + r() * 1.4, beat: 0, side: 1, fouls: 0, run: 0, best: 0, foe: 0, fv: 0, ft: [46, 43.5, 41.3][cup] + (r() - .5) * 1.6, fx: [], done: false, score: 0, got: false }; },
  // a stroke lasts 'per' seconds; s.beat goes 0 to 1 and the push is right at 1
  per: s => lerp(.80, .55, clamp(s.v / 14, 0, 1)) * (skate.bend(s.d) ? .88 : 1), win: s => [.17, .145, .125][s.cup],
  step(s, i, dt) { s.T += dt;
    if (s.ph === 'line') { if (i.press && s.T > .8) { s.gun = s.T + 1.6 + s.r(); s.fouls++; s.T += 0; s.fx.push(['false']); if (s.fouls > 1) s.hold = (s.hold || 0) + .5; } if (s.T >= s.gun) { s.ph = 'race'; s.T = 0; s.beat = .55; s.side = 1; s.fx.push(['go']); } return; }
    if (s.ph === 'out') { s.v = Math.max(3, s.v - 2.5 * dt); s.d += s.v * dt; s.foe += s.fv * dt; if (s.T > 2.8) s.done = true; return; }
    s.t += dt; if (s.hold > 0) { s.hold -= dt; return; } const per = skate.per(s); s.beat += dt / per;
    if (i.press) { const e = (s.beat - 1) * per, w = skate.win(s); if (!s.got && i.press === s.side && Math.abs(e) < w) { const q = clamp(1.15 - Math.abs(e) / w, .25, 1); s.got = true; s.q = q; s.err = e; s.v += q * 1.42; s.run = q > .6 ? s.run + 1 : 0; s.best = Math.max(s.best, s.run); s.lastSide = s.side; s.fx.push(['stroke', q, e]); if (e >= 0) skate.next(s); } else if (!s.got || s.beat < .75) { s.v *= .965; s.run = 0; s.fx.push(['slip', i.press === s.side ? e : 9]); } }
    if (s.got && s.beat >= 1) skate.next(s); else if ((s.beat - 1) * per > skate.win(s)) { s.run = 0; s.fx.push(['lazy']); skate.next(s); }
    s.v += (-.05 * s.v - .0075 * s.v * s.v) * dt; s.v = Math.max(s.v, 1.2); s.d += s.v * dt;
    s.fv += (500 / (s.ft - 4.6) - s.fv) * dt / 4.6; s.foe += s.fv * dt;
    if (s.foe >= 500 && !s.foeT) s.foeT = s.t; if (s.d >= 500) { s.ph = 'out'; s.T = 0; s.score = Math.round(s.t * 100) / 100; s.fx.push(['finish']); } },
  next(s) { s.beat = Math.max(0, s.beat - 1); if (s.beat > .5) s.beat = 0; s.side *= -1; s.got = false; } };

// ---------- tortoise curling: four throws, sweep to help them along
const RINGS = [[.42, 10], [.95, 7], [1.5, 4], [2.1, 2]], TEE = 27, SR = .3, HALF = 2.7;
const LAY = [[[.9, 26.2], [-1.2, 27.8]], [[0, 23.2], [.8, 27], [-.9, 26.4]], [[-.5, 22.6], [.6, 23.4], [0, 27], [1.1, 27.9]]];
const curl = { name: 'Tortoise curling', better: 'high', text: v => v + (v === 1 ? ' point' : ' points'), RINGS, TEE, SR, HALF, MU: .42,
  speed: pull => 3.7 + pull * 2.2, need: () => (Math.sqrt(2 * .42 * TEE) - 3.7) / 2.2,
  make: (cup, seed) => ({ cup, r: rng(seed), ph: 'aim', n: 0, stones: LAY[cup].map(([x, y]) => ({ x, y, vx: 0, vy: 0, mine: false, on: true, a: 0 })), aim: 0, pull: 0, spin: 1, sweep: 0, T: 0, t: 0, fx: [], out: 0, done: false, score: 0 }),
  value: q => { if (!q.on) return 0; const d = Math.hypot(q.x, q.y - TEE); for (const [r, p] of RINGS) if (d < r + SR * .5) return p; return 0; },
  count: s => s.stones.reduce((a, q) => a + (q.mine ? curl.value(q) : 0), 0) + s.out * 3,
  step(s, i, dt) { s.T += dt; s.t += dt; if (i.spin) s.spin = i.spin;
    if (s.ph === 'aim') { s.aim = clamp(i.aim || 0, -1, 1) * .085; s.pull = clamp(i.pull || 0, 0, 1); if (i.release && s.pull > .08) { const v = curl.speed(s.pull) * (1 + (s.r() - .5) * .036), a = s.aim + (s.r() - .5) * .006; s.live = { x: 0, y: 0, vx: Math.sin(a) * v, vy: Math.cos(a) * v, mine: true, on: true, a: 0 }; s.stones.push(s.live); s.ph = 'slide'; s.T = 0; s.sweep = 0; s.fx.push(['throw', s.pull]); } return; }
    if (s.ph === 'slide') { s.sweep = clamp(s.sweep + (i.rub || 0) * 1.0 - dt * 1.5, 0, 1); let moving = false; const n = 4, h = dt / n;
      for (let k = 0; k < n; k++) { for (const q of s.stones) { if (!q.on) continue; const v = Math.hypot(q.vx, q.vy); if (v < .02) { q.vx = q.vy = 0; continue; } moving = true; const sw = q === s.live && !s.touched ? s.sweep : 0, m = curl.MU * (1 - .20 * sw) * h, c = q === s.live && !s.touched ? s.spin * .034 * (1 - .55 * sw) * h * (1 + .9 / (v + .6)) : 0; const nx = q.vx / v, ny = q.vy / v; q.vx -= nx * Math.min(v, m) - ny * c; q.vy -= ny * Math.min(v, m) + nx * c; q.x += q.vx * h; q.y += q.vy * h; q.a += (q === s.live ? s.spin : 1) * v * h * .55; }
        for (let a = 0; a < s.stones.length; a++) for (let b = a + 1; b < s.stones.length; b++) { const p = s.stones[a], q = s.stones[b]; if (!p.on || !q.on) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < SR * 2 && d > 0) { const nx = dx / d, ny = dy / d, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; p.x -= nx * (SR * 2 - d) / 2; p.y -= ny * (SR * 2 - d) / 2; q.x += nx * (SR * 2 - d) / 2; q.y += ny * (SR * 2 - d) / 2; if (rel > 0) { const j = rel * .94; p.vx -= j * nx; p.vy -= j * ny; q.vx += j * nx; q.vy += j * ny; s.touched = true; s.fx.push(['clack', rel]); } } }
        for (const q of s.stones) if (q.on && (Math.abs(q.x) > HALF || q.y > TEE + 2.9)) { q.on = false; if (!q.mine) s.out++; s.fx.push(['off']); } }
      s.score = curl.count(s); if (!moving || !s.live.on && !s.stones.some(q => q.on && Math.hypot(q.vx, q.vy) > .02)) { if (s.live.on && s.live.y < TEE - 6.5) { s.live.on = false; s.short = true; s.fx.push(['short']); } else s.fx.push(['rest', curl.value(s.live)]); s.ph = 'look'; s.T = 0; s.score = curl.count(s); } return; }
    if (s.T > 1.5) { s.n++; s.short = false; s.touched = false; if (s.n === 4) s.done = true; else { s.ph = 'aim'; s.T = 0; s.pull = 0; s.live = null; } } } };

// ---------- halfpipe: crouch on the way up, spring at the edge, swipe for tricks. Six jumps.
const NAMES = { l: 'Left spin', r: 'Right spin', u: 'Front flip', d: 'Backflip' };
const pipe = { name: 'Halfpipe', better: 'high', text: v => String(Math.round(v)), SPIN: .46, spin: s => [.46, .5, .54][s.cup], AIRS: 6, NAMES,
  make: (cup, seed) => ({ cup, r: rng(seed), ph: 'drop', side: -1, z: 0, T: 0, t: 0, vy: 6.2, u: 0, air: 0, crouch: 0, tricks: [], used: {}, cur: null, next: null, grab: 0, fx: [], log: [], falls: 0, done: false, score: 0 }),
  ride: s => 1.75 - clamp((s.vy - 5) / 6, 0, 1) * .3, flight: s => 2 * s.vy / G,
  step(s, i, dt) { s.t += dt; s.T += dt; s.z += (s.ph === 'out' ? Math.max(0, 5 - s.T * 2.5) : 5) * dt;
    if (s.ph === 'drop') { if (s.T > 1.4) { s.ph = 'ride'; s.T = 0; s.held = false; s.pop = 0; } }
    else if (s.ph === 'ride' || s.ph === 'fall') { const per = pipe.ride(s) + (s.ph === 'fall' ? 1 : 0); s.u = s.T / per; if (s.ph === 'fall' && s.u > .55) s.ph2 = 1;
      if (i.press && s.u > .3) { s.held = true; s.from = s.T; } if (i.down && s.u > .3 && !s.held && !s.pop) { s.held = true; s.from = s.T; } s.crouch += ((s.held ? 1 : 0) - s.crouch) * Math.min(1, dt * 9);
      const left = per - s.T; if (i.release && s.held && !s.pop) { s.held = false; if (left < .55) { s.pop = clamp(1.18 - left * 3.2, .05, 1) * clamp((s.T - s.from) / .3, .3, 1); s.fx.push(['spring', s.pop]); } }
      if (s.T >= per + (s.held ? .07 : 0)) { if (s.held) s.pop = .45; const was = s.vy; s.vy = clamp(4.3 + (was - 4.3) * .62 + s.pop * 3.3, 4.6, 10.6); s.ph = 'air'; s.T = 0; s.u = 0; s.side *= -1; s.tricks = []; s.cur = s.next = null; s.grab = 0; s.held = false; s.crouch = 0; s.fx.push(['air', s.vy, s.pop]); s.pop = 0; } }
    else if (s.ph === 'air') { const F = pipe.flight(s); s.h = s.vy * s.T - G * s.T * s.T / 2;
      if (i.swipe) { if (!s.cur) { s.cur = { k: i.swipe, p: 0 }; s.fx.push(['trick', i.swipe]); } else if (!s.next && s.cur.p > .35) { s.next = i.swipe; } }
      if (s.cur) { s.cur.p += dt / pipe.spin(s); if (s.cur.p >= 1) { s.tricks.push(s.cur.k); s.fx.push(['full', s.tricks.length]); s.cur = s.next ? { k: s.next, p: 0 } : null; s.next = null; } } else if (i.down && s.T > .15) { if (s.grab === 0) s.fx.push(['grab']); s.grab += dt; s.grabbing = true; } if (!i.down) s.grabbing = false;
      if (s.T >= F) { const bad = s.cur && s.cur.p < .8 && s.cur.p > .12, late = s.grabbing && !s.cur; s.late = late; if (s.cur && s.cur.p >= .8) s.tricks.push(s.cur.k); s.air++; let pts = 0; if (!bad) { pts = s.vy * 6; s.tricks.forEach((k, n) => { const u = s.used[k] || 0; pts += (k === 'u' || k === 'd' ? 95 : 80) * (1 + n * .45) * Math.max(.4, 1 - u * .16); s.used[k] = u + 1; }); pts += Math.min(1.1, s.grab) * 90; pts = Math.round(late ? pts * .6 : pts); s.score += pts; }
        s.last = { pts, bad, late, tricks: s.tricks.slice(), grab: s.grab, h: s.vy * s.vy / 2 / G }; s.log.push(s.last); s.fx.push([bad ? 'crash' : 'land', pts]); s.cur = s.next = null; s.grabbing = false; if (bad) { s.vy = 4.8; s.falls++; } s.T = 0; s.u = 0; s.h = 0; s.ph = s.air >= pipe.AIRS ? 'out' : bad ? 'fall' : 'ride'; s.pop = 0; s.held = false; } }
    else if (s.T > 2.6) s.done = true; } };

const EV = { jump, tub, biathlon, skate, curl, pipe };
return { EV, ORDER: ['jump', 'skate', 'curl', 'biathlon', 'pipe', 'tub'], clamp, lerp, ease, rng, clock, hill, hillSlope, inAngle, rampAt, IN, G };
})();
if (typeof module !== 'undefined') module.exports = Sim;
