/* The rules of Pie in the Sky, without any drawing. The sky is 360 wide and g.H high, y points down,
   an angle of PI/2 flies down the screen. Everything that happens is put in g.ev for the view. */
const Engine = (() => {
  const S = typeof STAGES !== 'undefined' ? STAGES : require('./levels.js').STAGES;
  const W = 360, DT = 1 / 60, PI = Math.PI, DOWN = PI / 2, FULL = 16, ROLLS = 3, ROLL = .72, MIGHT = [1.5, 1.15, .95, .8];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = g => (g.seed = (g.seed * 16807) % 2147483647) / 2147483647;
  const say = (g, e, d = {}) => g.ev.push({ e, ...d });

  /* A path is a list of [seconds, turn per second]. */
  const PATHS = {
    drop: [[99, 0]], loop: [[1.05, 0], [1.5, PI * 2 / 1.5], [99, 0]], curl: [[.8, 0], [2.8, PI * 2 / 1.4], [99, 0]],
    hook: [[1.6, 0], [1.1, PI / 1.1], [99, 0]], cross: [[99, 0]], dip: [[2.6, -.62], [99, -.1]], rise: [[1.9, 0], [1.3, 2.1], [99, 0]],
    weave: null, hover: null, plunge: null,
  };
  const BIRD = {
    gull: { hp: .6, r: 14, n: 100 }, bag: { hp: 4, r: 17, n: 250 }, brolly: { hp: 8, r: 23, n: 400 },
    gannet: { hp: 3, r: 14, n: 300 }, tub: { hp: 30, r: 34, n: 1200 },
  };
  /* Where a boss can be hit: [x, y, r] circles for the body, and parts that break off first. */
  const BOSS = {
    tub: { name: 'Admiral Bubbles', hp: 300, y: 138, amp: 80, body: [[0, -28, 40], [0, 22, 40]], parts: [-1, 1].flatMap(s => [[s * 62, -44], [s * 62, 34]]).map(([x, y]) => ({ k: 'tug', x, y, r: 17, hp: 24 })) },
    shop: { name: 'The Flying Chip Shop', hp: 480, y: 135, amp: 55, body: [[-34, -8, 40], [34, -8, 40], [0, 16, 34]], parts: [-1, 1].map(s => ({ k: 'fryer', x: s * 92, y: 14, r: 25, hp: 80 })) },
    albert: { name: 'Big Albert', hp: 620, y: 135, amp: 60, body: [[0, 0, 36], [-60, -16, 24], [60, -16, 24], [0, 44, 18]], parts: [] },
    band: { name: 'The Brass Band', hp: 430, y: 162, amp: 50, body: [[0, 0, 40]], parts: [0, 1, 2, 3, 4, 5].map(i => ({ k: 'band', i, x: 0, y: 0, r: 18, hp: 40 })) },
    fish: { name: 'The Great Haddock', hp: 850, y: 150, amp: 55, body: [[0, -60, 34], [0, -5, 46], [0, 50, 40]], parts: [-1, 1].map(s => ({ k: 'fin', x: s * 78, y: 8, r: 26, hp: 120 })) },
  };

  function create(stage, o = {}) {
    const hard = o.hard || 0;
    return { stage, s: S[stage], hard, k: 1 + hard * .22, H: o.H || 700, seed: (o.seed || 1) * 7919 % 2147483647, t: 0, is: 'play', next: 0, wait: 0,
      p: { x: W / 2, y: (o.H || 700) * .78, vx: 0, roll: 0, rolls: ROLLS, fill: 0, safe: 1.5, hurt: 0 }, lives: Math.max(3, o.lives || 3), score: o.score || 0, bonus: 0,
      pie: o.pie || 'cherry', power: o.power || 1, ducks: o.ducks || 0, belly: 0, cool: 0, quack: 0, big: null,
      pies: [], foes: [], shots: [], gifts: [], squads: [], due: [], warn: null, boss: null, seen: 0, pied: 0, ate: 0, ev: [] };
  }

  /* ---- birds arrive ---- */
  function flight(g, f, right) {
    const squad = { n: f.n, left: f.n, gift: f.gift && !right === !f.right ? f.gift : null, x: 0, y: 0 }, m = right ? -1 : 1; g.squads.push(squad);
    if (f.path === 'rise') say(g, 'warn', { x: right ? W - f.place : f.place });
    for (let i = 0; i < f.n; i++) {
      const b = { k: f.k, m, squad, ace: !!f.gift, path: f.path, seg: 0, segT: 0, t: 0, x: f.place, y: -30, a: DOWN, v: g.s.pace, wait: i * .27, i };
      if (f.path === 'cross') { b.x = -30; b.y = f.place; b.a = .12; } if (f.path === 'dip') { b.x = -30; b.y = f.place; b.a = 1.15; }
      if (f.path === 'rise') { b.y = g.H + 40; b.a = -DOWN; b.wait += 1.1; } if (f.path === 'plunge') { b.y = -40; b.v = 0; } if (f.path === 'hover') b.v = 0;
      if (f.form === 'v') { const d = i - (f.n - 1) / 2; b.x += d * 30; b.wait = Math.abs(d) * .16; } if (f.form === 'r') { b.x += (i - (f.n - 1) / 2) * 52; b.wait = 0; }
      if (right) { b.x = W - b.x; b.a = PI - b.a; }
      if (f.k === 'bag') b.v *= .55; if (f.k === 'tub') b.v = 46; if (f.k === 'brolly') b.at = 90 + rnd(g) * 90;
      Object.assign(b, { hp: BIRD[f.k].hp, r: BIRD[f.k].r, home: b.x, fire: f.k === 'gull' ? (!f.gift && rnd(g) < g.s.shoot * g.k ? .7 + rnd(g) * 1.1 : 99) : 1.1 }); b.v *= 1 + (g.k - 1) * .5;
      g.foes.push(b); g.seen++;
    }
  }
  const shot = (g, k, x, y, a, v) => g.shots.push({ k, x, y, a, v: v * (1 + (g.k - 1) * .6), t: 0 });
  const aim = (g, x, y) => Math.atan2(g.p.y - y, g.p.x - x);
  const fan = (g, k, x, y, a, n, gap, v) => { for (let i = 0; i < n; i++) shot(g, k, x, y, a + (i - (n - 1) / 2) * gap, v); };
  const ring = (g, k, x, y, n, a, v) => { for (let i = 0; i < n; i++) shot(g, k, x, y, a + i * 2 * PI / n, v); };

  function moveBird(g, b) {
    if (b.wait > 0) { b.wait -= DT; return; }
    b.t += DT; const p = g.p;
    if (b.path === 'hover') {
      const go = b.t > 7.5; if (!go) { b.y += (b.at - b.y) * .035; b.x = b.home + Math.sin(b.t * 1.3) * 34 * b.m; } else b.y -= (b.t - 7.5) * 2.2;
      if (!go && (b.fire -= DT) <= 0) { b.fire = 1.75 / g.k; fan(g, 'pea', b.x, b.y + 14, aim(g, b.x, b.y), g.stage > 2 ? 5 : 3, .24, 138); say(g, 'spit', { x: b.x, y: b.y }); }
    } else if (b.path === 'plunge') {
      if (b.t < 1.35) { b.y += (52 - b.y) * .08; if (b.t < .95) b.x += clamp(p.x + (b.home - W / 2) * .35 - b.x, -2.2, 2.2); b.a = DOWN; b.set = b.t > .95; }
      else { if (!b.v) { b.v = 1; b.a = clamp(aim(g, b.x, b.y), DOWN - .3, DOWN + .3); say(g, 'dive'); } b.v = Math.min(640, b.v + 1300 * DT); b.x += Math.cos(b.a) * b.v * DT; b.y += Math.sin(b.a) * b.v * DT; }
    } else {
      if (b.path === 'weave') b.a = DOWN + Math.sin(b.t * 2.3) * .95 * b.m;
      else { const s = PATHS[b.path]; b.segT += DT; if (b.segT > s[b.seg][0]) { b.seg++; b.segT = 0; } b.a += s[b.seg][1] * DT * b.m; }
      b.x += Math.cos(b.a) * b.v * DT; b.y += Math.sin(b.a) * b.v * DT;
      if ((b.fire -= DT) <= 0 && b.y > 10 && b.y < g.H * .58 && b.x > 0 && b.x < W) {
        if (b.k === 'gull') { shot(g, 'chip', b.x, b.y, aim(g, b.x, b.y), g.s.v); b.fire = 99; }
        if (b.k === 'tub') { ring(g, 'red', b.x, b.y, g.stage > 2 ? 12 : 9, b.t, 105); b.fire = 1.9 / g.k; say(g, 'spit', { x: b.x, y: b.y }); }
      }
    }
    if (b.t > 2.5 && (b.x < -50 || b.x > W + 50 || b.y < -70 || b.y > g.H + 60) || b.path === 'plunge' && b.y > g.H + 50) b.gone = true;
  }

  function points(g, n, x, y) { g.score += n; say(g, 'points', { n, x, y }); }
  function gift(g, k, x, y) { g.gifts.push({ k, x: clamp(x, 30, W - 30), y: clamp(y, 20, g.H * .6), t: 0, d: x > W / 2 ? -1 : 1 }); }
  function hit(g, b, n) {
    if (b.dead) return; b.hp -= n; b.flash = .1; if (b.hp > 0) return;
    b.dead = true; g.pied++; b.squad.left--; points(g, BIRD[b.k].n * (b.ace ? 2 : 1), b.x, b.y); say(g, 'pied', { b });
    if (b.k === 'bag') { ring(g, 'chip', b.x, b.y, 8 + g.stage, rnd(g) * 6, 92); say(g, 'burst', { x: b.x, y: b.y }); }
    if (b.k === 'tub' && g.stage) gift(g, g.pie, b.x, b.y);
    if (!b.squad.left && b.squad.gift) { gift(g, b.squad.gift, b.x, b.y); say(g, 'squad'); }
  }

  /* ---- bosses ---- */
  function arrive(g) { const d = BOSS[g.s.boss]; g.boss = { k: g.s.boss, ...d, hp: d.hp * g.k, max: d.hp * g.k, x: W / 2, y: -170, at: d.y, t: 0, a: 0, beat: 0, n: 0, flash: 0, mode: 'in', parts: d.parts.map(p => ({ ...p, max: p.hp, flash: 0 })) }; say(g, 'boss', { name: d.name }); }
  const live = (b, k) => b.parts.filter(p => !p.dead && (!k || p.k === k));
  function every(b, name, s) { b.clock = b.clock || {}; const c = b.clock[name] = (b.clock[name] == null ? s * .6 : b.clock[name]) - DT; if (c <= 0) { b.clock[name] += s; return true; } return false; }
  /* A wall of peas with a hole to fly through. */
  function wall(g, k, y, v) { const hole = clamp(g.p.x + (rnd(g) - .5) * 190, 55, W - 55); for (let x = 8; x < W; x += 21) if (Math.abs(x - hole) > 40) shot(g, k, x, y, DOWN, v); }

  function moveBoss(g) {
    const b = g.boss, q = g.k; b.flash = Math.max(0, b.flash - DT); for (const p of b.parts) p.flash = Math.max(0, p.flash - DT);
    if (b.mode === 'dying') { b.t += DT; b.y += 14 * DT; if (every(b, 'pop', .16)) say(g, 'pop', { x: b.x + (rnd(g) - .5) * 130, y: b.y + (rnd(g) - .5) * 130 }); if (b.t > 2.4) { say(g, 'felled', { x: b.x, y: b.y, k: b.k }); g.boss = null; clear(g); } return; }
    if (b.mode === 'in') { b.y += (b.at + 4 - b.y) * .03; if (b.y > b.at - 4) { b.mode = 'fight'; b.t = 0; } }
    if (b.k === 'band') { b.a += DT * (.5 + (6 - live(b).length) * .12); for (const p of b.parts) { const a = b.a + p.i * PI / 3; p.x = Math.cos(a) * 74; p.y = Math.sin(a) * 74; } }
    if (b.mode !== 'fight') { if (b.mode === 'swoop') swoop(g, b); return; }
    b.t += DT; const T = b.t, low = b.hp / b.max; b.x = W / 2 + Math.sin(T * .55) * b.amp; b.y = b.at + Math.sin(T * 1.1) * 8;

    if (b.k === 'tub') {
      const c = T % 7.5; b.spray = c > .8 && c < 4.4;
      if (b.spray && every(b, 'spray', .125 / q)) shot(g, 'pea', b.x, b.y + 74, DOWN + Math.sin(T * 2.1) * 1.0, 150);
      if (c > 5 && c < 7 && every(b, 'fan', .8)) { fan(g, 'red', b.x, b.y + 40, aim(g, b.x, b.y + 40), 5, .2, 150); say(g, 'spit'); }
      if (low < .45 && every(b, 'ring', 2.4 / q)) ring(g, 'red', b.x, b.y, 12, T, 95);
      for (const [i, p] of b.parts.entries()) if (!p.dead && every(b, 'tug' + i, 2.6 + i * .3)) shot(g, 'chip', b.x + p.x, b.y + p.y, aim(g, b.x + p.x, b.y + p.y), 160);
    }
    if (b.k === 'shop') {
      const fry = live(b); fry.forEach((p, i) => { if (every(b, 'fry' + p.x, 1.5 / q)) { fan(g, 'chip', b.x + p.x, b.y + p.y + 18, DOWN + Math.sin(T * 1.7 + p.x) * .5, 5, .2, 155); p.jump = .25; say(g, 'spit'); } p.jump = Math.max(0, (p.jump || 0) - DT); });
      if (every(b, 'wall', (fry.length ? 4.6 : 3) / q)) { wall(g, 'pea', b.y + 40, 112); say(g, 'spit'); }
      if (fry.length < 2 && every(b, 'arms', .13)) { b.a += .23; if (T % 5 < 3) for (const s of [0, PI]) shot(g, 'chip', b.x, b.y + 20, b.a + s, 128); }
      if (low < .4 && every(b, 'aim', 1.6 / q)) fan(g, 'red', b.x, b.y + 40, aim(g, b.x, b.y + 40), 3, .16, 185);
    }
    if (b.k === 'albert') {
      const c = T % 9; b.flap = c < 3.4;
      if (c < 3.4 && every(b, 'wing', .27 / q)) for (const s of [-1, 1]) shot(g, 'red', b.x + s * 118, b.y, DOWN + s * (.75 - (c % 1.7) * .75), 150);
      if (c > 3.8 && c < 6.4 && every(b, 'honk', .65 / q)) { fan(g, 'pea', b.x, b.y + 58, aim(g, b.x, b.y + 58), low < .5 ? 7 : 5, .17, 165); say(g, 'honk'); }
      if (c > 7) { b.mode = 'swoop'; b.st = 0; b.vy = 0; say(g, 'honk'); }
    }
    if (b.k === 'band') {
      const m = live(b), s = m.length ? .46 - (6 - m.length) * .02 : .4;
      if (every(b, 'beat', s / q)) {
        const n = b.n++; say(g, 'oompah', { n });
        if (m.length) { const p = m[n % m.length], x = b.x + p.x, y = b.y + p.y; p.toot = .3;
          if (n % 8 === 7) { for (const w of m) { w.toot = .3; ring(g, 'chip', b.x + w.x, b.y + w.y, 5, Math.atan2(w.y, w.x), 120); } }
          else if (p.i % 3 === 0) fan(g, 'red', x, y, aim(g, x, y), 3, .3, 130); else if (p.i % 3 === 1) ring(g, 'pea', x, y, 7, b.a, 115); else shot(g, 'chip', x, y, aim(g, x, y), 190); }
        else { ring(g, n % 2 ? 'pea' : 'red', b.x, b.y, 14, n * .21, 125); if (n % 4 === 3) fan(g, 'chip', b.x, b.y, aim(g, b.x, b.y), 5, .13, 200); }
      }
      for (const p of m) p.toot = Math.max(0, (p.toot || 0) - DT);
    }
    if (b.k === 'fish') {
      const c = T % 12, fins = live(b); b.open = c > .6 && c < 4.6 ? Math.min(1, (c - .6) * 3) : Math.max(0, (b.open || 0) - DT * 3);
      if (c < 4.6 && b.open > .9) { g.p.pull = 1; if (every(b, 'gob', .5 / q)) { fan(g, 'chip', b.x, b.y + 100, aim(g, b.x, b.y + 100) + Math.sin(T * 5) * .3, 3, .3, 170); say(g, 'spit'); } }
      if (c > 5.2 && c < 8.6 && every(b, 'fins', .14 / q)) { b.a += .19; for (const p of fins.length ? fins : [{ x: -40, y: 0 }, { x: 40, y: 0 }]) shot(g, 'pea', b.x + p.x, b.y + p.y, DOWN + Math.sin(b.a) * 1.25 * Math.sign(p.x), 142); }
      if (c > 8.8 && every(b, 'tail', 1.35)) { wall(g, 'red', b.y + 60, 118); say(g, 'spit'); }
      if (every(b, 'crew', 6.5) && g.foes.length < 8) flight(g, { k: 'gull', path: 'loop', place: 60, n: 4, form: '', gift: b.n++ % 3 === 0 ? 'tea' : b.n % 3 === 0 ? 'cherry' : null }, b.n % 2 === 0);
      if (low < .35 && every(b, 'mad', 2.6 / q)) ring(g, 'chip', b.x, b.y, 14, T, 110);
    }
  }
  /* Big Albert climbs out of sight, picks a line and comes down it. */
  function swoop(g, b) {
    b.st += DT;
    if (b.st < .9) { b.y -= 420 * DT * b.st * 1.6; b.line = null; }
    else if (b.st < 2) { if (b.line == null) { b.line = clamp(g.p.x, 50, W - 50); say(g, 'dive'); } b.x = b.line; b.y = -170; }
    else if (b.y < g.H + 170 && !b.back) { b.y += 560 * DT; if (every(b, 'wake', .14)) for (const s of [-1, 1]) shot(g, 'red', b.x + s * 50, b.y - 30, DOWN - s * (PI / 2 - .3), 80); }
    else { if (!b.back) { b.back = true; b.y = -170; b.x = W / 2; } b.t = 9 * Math.ceil(b.t / 9 + .001); const x = W / 2 + Math.sin(b.t * .55) * b.amp; b.x = x; b.y += (b.at + 4 - b.y) * .05; if (b.y > b.at - 6) { b.mode = 'fight'; b.back = false; } }
  }
  function hurtBoss(g, x, y, n, r = 6) {
    const b = g.boss; if (!b || b.mode === 'dying' || b.y < -60) return false;
    for (const p of b.parts) if (!p.dead && Math.hypot(b.x + p.x - x, b.y + p.y - y) < p.r + r) { p.hp -= n; p.flash = .09; if (p.hp <= 0) { p.dead = true; points(g, 800, b.x + p.x, b.y + p.y); say(g, 'part', { x: b.x + p.x, y: b.y + p.y, k: p.k, i: p.i }); if (b.k === 'fish' || b.k === 'band' && p.i % 3 === 0) gift(g, p.x < 0 ? 'lemon' : 'cherry', b.x + p.x, b.y + p.y); } return true; }
    if (!b.body.some(([cx, cy, cr]) => Math.hypot(b.x + cx - x, b.y + cy - y) < cr + r)) return false;
    b.hp -= n; b.flash = .09;
    if (b.hp <= 0) { b.mode = 'dying'; b.t = 0; b.clock = {}; swallow(g); for (const f of g.foes) if (!f.dead && f.y > -20) hit(g, f, 99); g.shots = []; g.pied++; g.seen++; points(g, 5000, b.x, b.y); say(g, 'beaten', { x: b.x, y: b.y }); }
    return true;
  }
  const swallow = g => { for (const s of g.shots) { g.score += 10; say(g, 'fizz', { x: s.x, y: s.y }); } g.shots = []; };
  function clear(g) { g.is = 'clear'; g.rate = Math.round(g.pied / Math.max(1, g.seen) * 100); g.bonus = g.rate * 50 + g.lives * 1000; g.score += g.bonus; say(g, 'clear'); }

  /* ---- the pelican ---- */
  function ouch(g) {
    const p = g.p; if (p.safe > 0 || p.hurt > 0 || p.roll > 0 || g.boss && g.boss.mode === 'dying') return;
    g.lives--; p.hurt = .9; g.power = Math.max(1, g.power - 1); if (g.ducks) g.ducks--; swallow(g); say(g, 'ouch', { x: p.x, y: p.y });
  }
  function roll(g) { const p = g.p; if (p.roll > 0 || p.hurt > 0 || !p.rolls) return false; p.rolls--; p.roll = ROLL; say(g, 'roll'); return true; }
  function toss(g) {
    const p = g.p, add = (dx, a, v = 560) => g.pies.push({ x: p.x + dx, y: p.y - 34, a: -DOWN + a, v, k: g.pie, hit: null });
    if (g.pie === 'cherry') ({ 1: [0], 2: [-.07, .07], 3: [-.17, 0, .17], 4: [-.32, -.15, 0, .15, .32] })[g.power].forEach(a => add(a * 40, a));
    else ({ 1: [0], 2: [-8, 8], 3: [-15, 0, 15], 4: [-22, -8, 8, 22] })[g.power].forEach(x => add(x, 0, 700));
    g.cool = g.pie === 'cherry' ? .135 : .12; say(g, 'toss');
  }
  const duckAt = (g, i) => ({ x: clamp(g.p.x + (i ? 40 : -40), 10, W - 10), y: g.p.y + 16 });
  function take(g, d) {
    points(g, 500, d.x, d.y); say(g, 'gift', { k: d.k });
    if (d.k === 'tea') g.lives = Math.min(6, g.lives + 1);
    else if (d.k === 'duck') { if (g.ducks < 2) g.ducks = 2; else g.p.rolls = ROLLS; }
    else { if (g.pie === d.k || g.power === 1) g.power = Math.min(4, g.power + 1); g.pie = d.k; }
  }

  function step(g, inp = {}) {
    if (g.is !== 'play') return; g.t += DT; const p = g.p, was = p.x;
    /* the script */
    if (!g.boss) {
      const f = g.s.flights[g.next];
      if (f) { if (g.t >= f.at) { g.next++; if (f.both) { flight(g, f, false); flight(g, f, true); } else flight(g, f, f.right); } }
      else if (!g.foes.length && g.is === 'play') { g.wait += DT; if (g.wait > 1.2) arrive(g); }
    }
    /* flying */
    if (p.hurt > 0) { p.hurt -= DT; if (p.hurt <= 0) { if (g.lives <= 0) { g.is = 'over'; say(g, 'over'); return; } p.safe = 2.2; } }
    else {
      p.safe = Math.max(0, p.safe - DT); const top = p.roll > 0 ? 11 : 9;
      if (inp.target) { const dx = inp.target.x - p.x, dy = inp.target.y - p.y, d = Math.hypot(dx, dy), k = d > top ? top / d : 1; p.x += dx * k; p.y += dy * k; }
      else { const dx = inp.dx || 0, dy = inp.dy || 0, d = Math.hypot(dx, dy) || 1, v = p.roll > 0 ? 5.6 : 4.5; p.x += dx / d * v; p.y += dy / d * v; }
      if (p.pull) { const b = g.boss; if (b) { p.x += clamp((b.x - p.x) * .006, -.9, .9); p.y -= .75; } p.pull = 0; }
      p.x = clamp(p.x, 18, W - 18); p.y = clamp(p.y, 90, g.H - 40);
      if (inp.roll) roll(g);
      if ((g.cool -= DT) <= 0 && p.roll <= 0) toss(g);
      if (g.ducks && (g.quack -= DT) <= 0) { g.quack = .24; for (let i = 0; i < g.ducks; i++) { const d = duckAt(g, i); g.pies.push({ x: d.x, y: d.y - 12, a: -DOWN, v: 560, k: 'crumb' }); } }
    }
    p.vx = p.vx * .8 + (p.x - was) * .2;
    if (p.roll > 0) p.roll = Math.max(0, p.roll - DT); if (p.rolls < ROLLS && (p.fill += DT) > 5) { p.rolls++; p.fill = 0; say(g, 'ready'); }
    /* a full belly comes out as one enormous pie */
    if (g.big) { const q = g.big; q.y -= 330 * DT; q.t += DT; const b = g.boss; if (q.y < g.H * .32 || b && b.mode !== 'dying' && Math.hypot(b.x - q.x, b.y - q.y) < 95) { g.big = null; swallow(g); say(g, 'splat', { x: q.x, y: q.y }); for (const f of g.foes) if (f.y > -10 && f.wait <= 0) hit(g, f, 14); if (b && b.mode !== 'dying') { for (const w of [...live(b)]) hurtBoss(g, b.x + w.x, b.y + w.y, 30, 0); hurtBoss(g, b.x, b.y, 60, 20); } } }
    else if (g.belly >= FULL && p.roll <= 0 && p.hurt <= 0) { g.belly = 0; g.big = { x: p.x, y: p.y - 50, t: 0 }; say(g, 'big'); }

    for (const b of g.foes) moveBird(g, b); if (g.boss) moveBoss(g); if (g.is !== 'play') return;

    for (const q of g.pies) {
      q.x += Math.cos(q.a) * q.v * DT; q.y += Math.sin(q.a) * q.v * DT; if (q.y < -20 || q.x < -20 || q.x > W + 20) { q.gone = true; continue; }
      const n = q.k === 'crumb' ? .6 : MIGHT[g.power - 1];
      if (hurtBoss(g, q.x, q.y, n)) { q.gone = true; say(g, 'thud', { x: q.x, y: q.y, k: q.k }); continue; }
      for (const b of g.foes) if (!b.dead && b.wait <= 0 && b !== q.hit && Math.hypot(b.x - q.x, b.y - q.y) < b.r + 7) { hit(g, b, n); say(g, 'thud', { x: q.x, y: q.y, k: q.k }); if (q.k === 'lemon' && !q.hit) q.hit = b; else q.gone = true; break; }
    }
    for (const s of g.shots) {
      s.t += DT; s.x += Math.cos(s.a) * s.v * DT; s.y += Math.sin(s.a) * s.v * DT; const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (s.x < -20 || s.x > W + 20 || s.y < -30 || s.y > g.H + 20) s.gone = true;
      else if (p.roll > 0 && d < 40) { s.gone = true; g.ate++; g.score += 20; if (g.belly < FULL) g.belly++; say(g, 'gulp', { x: s.x, y: s.y, k: s.k }); }
      else if (d < 10 && p.hurt <= 0 && p.safe <= 0 && p.roll <= 0) { s.gone = true; ouch(g); break; }
    }
    if (p.roll <= 0 && p.hurt <= 0 && p.safe <= 0) {
      const f = g.foes.find(b => !b.dead && b.wait <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < b.r * .75 + 8); if (f) { hit(g, f, 5); ouch(g); }
      const b = g.boss; if (b && b.mode !== 'dying' && [...b.body, ...live(b).map(q => [q.x, q.y, q.r])].some(([x, y, r]) => Math.hypot(b.x + x - p.x, b.y + y - p.y) < r * .85 + 7)) ouch(g);
    }
    for (const d of g.gifts) { d.t += DT; d.y += 58 * DT; d.x += d.d * 42 * DT; if (d.x < 24 || d.x > W - 24) d.d = d.x < 24 ? 1 : -1; if (Math.hypot(d.x - p.x, d.y - p.y) < 36 && p.hurt <= 0) { take(g, d); d.gone = true; } else if (d.y > g.H + 30) d.gone = true; }
    for (const k of ['pies', 'shots', 'gifts']) if (g[k].some(o => o.gone)) g[k] = g[k].filter(o => !o.gone);
    g.foes = g.foes.filter(b => !b.dead && !b.gone); for (const b of g.foes) if (b.flash > 0) b.flash -= DT;
  }
  return { W, DT, FULL, ROLLS, ROLL, BIRD, BOSS, create, step, duckAt };
})();
if (typeof module !== 'undefined') module.exports = Engine;
