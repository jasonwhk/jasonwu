// Kettle Kid: the rules of the world. No drawing or sound here, and nothing random, so a run can be replayed from its key presses.
const Sim = (() => {
const KEY = { A: 1, B: 2, L: 4, R: 8, U: 16, D: 32, START: 64, SEL: 128 };
const T = 8, ROWS = 16, DT = 1 / 60;
const c = s => s.charCodeAt(0), SOLID = new Set([...'#B?P1*XSIK'].map(c)), CREATURES = 'arhwsiltJMVDAQN', BOSSES = 'AQN';
const E0 = 0, X = c('X'), ONEWAY = c('='), SPIKE = c('^'), CUBE = c('o'), SPOON = c('G'), HIDDEN = c('Z');

// A level is a list of strips "width groundHeight ceilingHeight | dx,y,things | ...", with y counted in tiles up from the strip's ground.
function build(def) {
  const segs = def.map.map(s => { const [head, ...put] = s.split('|'); const [w, h, top] = head.trim().split(/\s+/).map(Number); return { w, h, top: top || 0, put }; });
  const cols = segs.reduce((n, s) => n + s.w, 0), grid = new Uint8Array(cols * ROWS), spawns = [], spoons = [];
  let x0 = 0, check = 0, finish = 0;
  const L = { ...def, cols, width: cols * T, grid, spawns, spoons };
  for (const s of segs) {
    for (let x = x0; x < x0 + s.w; x++) { for (let y = ROWS - s.h; y < ROWS; y++) grid[y * cols + x] = c(def.ice ? 'I' : '#'); for (let y = 0; y < s.top; y++) grid[y * cols + x] = c('S'); }
    for (const p of s.put) {
      const [, dx, up, str] = p.match(/^\s*(\d+),(\d+),(.*?)\s*$/);
      [...str].forEach((ch, i) => {
        if (ch === '.') return; const cx = x0 + +dx + i, cy = ROWS - 1 - s.h - up;
        if (cx >= cols || cy < 0 || cy >= ROWS) throw Error(`${def.name}: ${p} is outside the level`);
        if (CREATURES.includes(ch)) spawns.push({ t: ch, x: cx * T, y: (cy + 1) * T });
        else if (ch === 'C') check = cx * T; else if (ch === 'F') { finish = cx * T; L.finishY = (cy + 1) * T; }
        else { grid[cy * cols + cx] = c(ch); if (ch === 'G') spoons.push(cy * cols + cx); }
      });
    }
    x0 += s.w;
  }
  spoons.sort((a, b) => a % cols - b % cols); spawns.sort((a, b) => a.x - b.x);
  L.check = check; L.finish = finish; L.boss = spawns.some(s => BOSSES.includes(s.t)); L.arena = L.boss ? L.width - 160 : 0;
  return L;
}
const SIZE = { a: [8, 8], r: [8, 8], h: [10, 10], w: [10, 8], s: [10, 8], i: [6, 10], l: [8, 8], t: [10, 14], J: [10, 8], b: [5, 5], M: [24, 5], V: [24, 5], D: [24, 5], ember: [8, 8], mint: [8, 8], life: [8, 8], spice: [8, 8], puff: [6, 6], A: [24, 22], Q: [26, 18], N: [20, 26] };
const isPlat = t => t === 'M' || t === 'V' || t === 'D', isItem = t => t === 'ember' || t === 'mint' || t === 'life' || t === 'spice';

function start(L, o = {}) {
  const x = o.check ? L.check : 20, S = {
    L, grid: L.grid.slice(), f: 0, ev: [], ents: [], bumps: [], win: 0, over: 0, spoons: o.spoons || 0, cubes: 0, passed: !!o.check, lock: 0, bossDead: 0, time: 300 * 60,
    p: { x, y: 0, vx: 0, vy: 0, w: 8, h: 10, form: o.form || 0, face: 1, ground: false, coy: 0, buf: 0, held: 0, inv: 0, spice: 0, dead: 0, hover: 0, spring: 0, ride: -1, shot: 0, walk: 0, drop: 0, prev: 0, chain: 0 } };
  S.p.h = S.p.form ? 15 : 10;
  let r = 0; const cx = Math.floor((x + 4) / T); while (r < ROWS && !SOLID.has(L.grid[r * L.cols + cx]) || r < 3) r++; S.p.y = r * T;
  // Start from the lowest floor under the spot, not a ledge above it.
  for (let q = ROWS - 1; q > 0 && SOLID.has(L.grid[q * L.cols + cx]); q--) S.p.y = q * T;
  L.spawns.forEach((s, i) => { const [w, h] = SIZE[s.t]; S.ents.push({ t: s.t, id: i, x: s.x + (T - w) / 2 * (isPlat(s.t) ? 0 : 1), y: s.y, w, h, vx: 0, vy: 0, dir: -1, n: 0, st: 0, x0: s.x, y0: s.y, on: 0, hp: BOSSES.includes(s.t) ? 12 : 1, inv: 0, dx: 0, dy: 0, dead: 0, ground: false }); });
  return S;
}
const clone = S => ({ ...S, grid: S.grid.slice(), ev: [], bumps: [], ents: S.ents.map(e => ({ ...e })), p: { ...S.p } });
const at = (S, cx, cy) => cx < 0 || cx >= S.L.cols ? 35 : cy < 0 || cy >= ROWS ? E0 : S.grid[cy * S.L.cols + cx];
const solid = (S, cx, cy) => SOLID.has(at(S, cx, cy));

function moveX(S, e, vx) {
  e.x += vx; if (!vx) return false;
  const cx = Math.floor((vx > 0 ? e.x + e.w - .001 : e.x) / T);
  for (let cy = Math.floor((e.y - e.h) / T); cy <= Math.floor((e.y - .01) / T); cy++) if (solid(S, cx, cy)) { e.x = vx > 0 ? cx * T - e.w : (cx + 1) * T; return true; }
  return false;
}
// Returns 1 when landing, -1 when the head hits something.
function moveY(S, e, vy, drop) {
  const was = e.y; e.y += vy; const c0 = Math.floor((e.x + .01) / T), c1 = Math.floor((e.x + e.w - .01) / T);
  if (vy >= 0) { const cy = Math.floor(e.y / T), top = cy * T; for (let cx = c0; cx <= c1; cx++) if (solid(S, cx, cy) || (!drop && at(S, cx, cy) === ONEWAY && was <= top + .01)) { e.y = top; return 1; } }
  else { const cy = Math.floor((e.y - e.h) / T); for (let cx = c0; cx <= c1; cx++) if (solid(S, cx, cy)) return -1; }
  return 0;
}
const spawn = (S, t, x, y, o) => { const [w, h] = SIZE[t], e = { t, id: 1000 + S.f, x: x - w / 2, y, w, h, vx: 0, vy: 0, dir: 1, n: 0, st: 0, x0: x, y0: y, on: 1, hp: 1, inv: 0, dx: 0, dy: 0, dead: 0, ground: false, ...o }; S.ents.push(e); return e; };
const hits = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y > b.y - b.h && a.y - a.h < b.y;
const say = (S, type, x, y, data) => S.ev.push({ type, x, y, data });

function getCube(S, x, y) { S.cubes++; say(S, 'cube', x, y); }
function bump(S, cx, cy) {
  const i = cy * S.L.cols + cx, ch = String.fromCharCode(S.grid[i]), x = cx * T + 4, y = cy * T, p = S.p;
  if (ch === 'B' && p.form) { S.grid[i] = 0; say(S, 'break', x, y); }
  else if (ch === 'B' || '?P1*Z'.includes(ch)) {
    S.bumps.push({ cx, cy, n: 0 }); say(S, 'bump', x, y);
    if (ch !== 'B') S.grid[i] = X;
    if (ch === '?') { getCube(S, x, y - 8); say(S, 'pop', x, y); }
    const it = { P: p.form ? 'mint' : 'ember', 1: 'life', Z: 'life', '*': 'spice' }[ch];
    if (it) { spawn(S, it, x, y + 7, { st: 16, vx: 0, dir: p.x < x ? 1 : -1 }); say(S, 'grow', x, y); }
  } else { say(S, 'bonk', x, y); return; }
  for (const e of S.ents) if (e.on && !e.dead && 'arhst'.includes(e.t) && Math.abs(e.y - y) < 2 && e.x < x + 6 && e.x + e.w > x - 6) kill(S, e, 'flip');
  const j = i - S.L.cols; if (cy > 0 && S.grid[j] === CUBE) { S.grid[j] = 0; getCube(S, x, y - 4); }
}
function kill(S, e, how) { e.dead = 1; e.n = 0; e.how = how; e.vy = how === 'flip' ? -2 : 0; say(S, how === 'flip' ? 'zap' : 'stomp', e.x + e.w / 2, e.y - e.h / 2); }
function hurt(S) {
  const p = S.p; if (p.inv || p.spice || p.dead || S.win) return;
  if (!p.form) return die(S); p.form--; p.inv = 110; if (!p.form) p.h = 10; say(S, 'hurt', p.x + 4, p.y - 8);
}
function die(S) { const p = S.p; if (p.dead || S.win) return; p.dead = 1; p.vy = -3.2; p.vx = 0; say(S, 'die', p.x + 4, p.y - 6); }
function hitBoss(S, e, n) {
  if (e.inv || e.dead) return; e.hp -= n; e.inv = n > 1 ? 70 : 14; say(S, 'bosshit', e.x + e.w / 2, e.y - e.h / 2, e.hp);
  if (e.hp <= 0) { e.dead = 1; e.n = 0; e.vy = -2; e.how = 'flip'; S.bossDead = 1; say(S, 'bossdead', e.x + e.w / 2, e.y - e.h / 2); for (const o of S.ents) if (o !== e && !isPlat(o.t) && !isItem(o.t) && o.t !== 'puff') o.gone = 1; }
}

function stepPlayer(S, k) {
  const p = S.p, hit = k & ~p.prev; p.prev = k;
  if (p.dead) { p.dead++; if (p.dead > 24) { p.vy += .16; p.y += p.vy; } if (p.dead > 130) S.over = 1; return; }
  if (S.win) k = 0;
  if (p.inv) p.inv--; if (p.spice) p.spice--; if (p.shot) p.shot--; if (p.drop) p.drop--;
  const want = (k & KEY.R ? 1 : 0) - (k & KEY.L ? 1 : 0), max = k & KEY.B ? 1.8 : 1.3, floor = at(S, Math.floor((p.x + 4) / T), Math.floor((p.y + 2) / T)), icy = p.ground && floor === c('I');
  const acc = p.ground ? icy ? .035 : .075 : .065, rub = p.ground ? icy ? .018 : .11 : .02;
  if (want) { p.face = want; if (p.vx * want < 0) p.vx += want * (icy ? .05 : .15); else if (p.vx * want < max) p.vx = want * Math.min(max, Math.abs(p.vx) + acc); else p.vx = want * Math.max(max, Math.abs(p.vx) - .04); }
  else p.vx = Math.sign(p.vx) * Math.max(0, Math.abs(p.vx) - rub);
  p.walk = p.ground ? p.walk + Math.abs(p.vx) : 0;
  if (hit & KEY.A) p.buf = 7; else if (p.buf) p.buf--;
  if (p.ground) { p.coy = 6; p.hover = 45; p.spring = 0; p.chain = 0; } else if (p.coy) p.coy--;
  if (k & KEY.D && p.ground && floor === ONEWAY) { p.drop = 10; p.ground = false; }
  if (p.buf && p.coy) { p.vy = -3.1 - Math.abs(p.vx) * .08; p.buf = p.coy = 0; p.held = 1; p.ground = false; p.ride = -1; say(S, 'jump', p.x + 4, p.y); }
  if (!(k & KEY.A)) p.held = 0;
  if (p.vy < 0 && !p.held && !p.spring) p.vy += .14;
  p.vy = Math.min(3.4, p.vy + (p.vy < 0 && (p.held || p.spring) ? .12 : .22));
  p.puffing = 0;
  if (p.form === 2 && k & KEY.A && p.vy > .4 && p.hover > 0 && !p.ground && !p.coy) { p.vy = .4; p.hover--; p.puffing = 1; if (p.hover % 6 === 0) say(S, 'hover', p.x + 4, p.y); }
  if (hit & KEY.B && p.form === 2 && !p.shot && S.ents.filter(e => e.t === 'puff').length < 3) { p.shot = 10; spawn(S, 'puff', p.x + 4 + p.face * 8, p.y - 5, { vx: p.face * 2.6, dir: p.face, vy: 0 }); say(S, 'puff', p.x + 4 + p.face * 9, p.y - 8); }

  // Ride a moving platform before moving under our own power.
  const r = p.ride >= 0 && S.ents.find(e => e.id === p.ride); if (r && !r.gone) { moveX(S, p, r.dx); p.y = r.y - r.h; }
  if (moveX(S, p, p.vx)) p.vx = 0;
  if (S.lock && p.x < S.lock + 1) { p.x = S.lock + 1; p.vx = Math.max(0, p.vx); }
  const was = p.y, m = moveY(S, p, p.vy, p.drop > 0); p.ground = false; p.ride = -1;
  if (m > 0) { if (p.vy > 2.5) say(S, 'land', p.x + 4, p.y); p.vy = 0; p.ground = true; }
  else if (m < 0) {
    const cy = Math.floor((p.y - p.h) / T), mid = Math.floor((p.x + 4) / T), l = Math.floor((p.x + .01) / T), rr = Math.floor((p.x + p.w - .01) / T);
    if (!solid(S, mid, cy) && l !== rr) { // clipped a corner: slide round it
      if (solid(S, l, cy) && (l + 1) * T - p.x <= 4) p.x = (l + 1) * T; else if (solid(S, rr, cy)) p.x = rr * T - p.w;
    } else { bump(S, solid(S, mid, cy) ? mid : solid(S, l, cy) ? l : rr, cy); p.y = (cy + 1) * T + p.h; p.vy = .5; p.held = p.spring = 0; }
  }
  if (p.vy < 0) { const cx = Math.floor((p.x + 4) / T), cy = Math.floor((p.y - p.h) / T); if (at(S, cx, cy) === HIDDEN && was - p.h >= (cy + 1) * T - .01) { bump(S, cx, cy); p.y = (cy + 1) * T + p.h; p.vy = .5; } }
  if (p.vy >= 0) for (const e of S.ents) if (isPlat(e.t) && e.on && !e.gone && p.x + p.w > e.x && p.x < e.x + e.w && was <= e.y - e.h + 2.5 && p.y >= e.y - e.h - .01 && !p.drop) { p.y = e.y - e.h; p.vy = 0; p.ground = true; p.ride = e.id; if (e.t === 'D' && !e.st) e.st = 1; }
  // Things in tiles.
  for (let cy = Math.floor((p.y - p.h) / T); cy <= Math.floor((p.y - .1) / T); cy++) for (let cx = Math.floor(p.x / T); cx <= Math.floor((p.x + p.w - .1) / T); cx++) {
    const v = at(S, cx, cy), i = cy * S.L.cols + cx;
    if (v === CUBE) { S.grid[i] = 0; getCube(S, cx * T + 4, cy * T + 4); }
    else if (v === SPOON) { S.grid[i] = 0; S.spoons |= 1 << S.L.spoons.indexOf(i); say(S, 'spoon', cx * T + 4, cy * T + 4); }
    else if (v === SPIKE && p.y > cy * T + 3 && p.x + p.w > cx * T + 2 && p.x < cx * T + 6) hurt(S);
  }
  if (!S.passed && S.L.check && p.x >= S.L.check) { S.passed = true; say(S, 'check', S.L.check, p.y); }
  if (S.L.boss && !S.lock && p.x > S.L.arena + 20) { S.lock = S.L.arena; say(S, 'boss', p.x, p.y); }
  if (S.L.finish && !S.win && p.x + 4 >= S.L.finish) { S.win = 1; p.vx = 0; say(S, 'win', p.x, p.y); }
  if (S.bossDead && !p.dead && ++S.bossDead > 100 && p.ground && !S.win) { S.win = 1; say(S, 'win', p.x, p.y); }
  if (p.y > ROWS * T + 20 && !S.win) { die(S); p.vy = -4.4; }
}

function walk(S, e, speed, turn) {
  if (moveX(S, e, e.dir * speed)) e.dir *= -1;
  e.vy = Math.min(3, e.vy + .2); e.ground = moveY(S, e, e.vy) > 0; if (e.ground) e.vy = 0;
  if (turn && e.ground) { const cx = Math.floor((e.dir > 0 ? e.x + e.w - 1 : e.x + 1) / T), cy = Math.floor((e.y + 1) / T), v = at(S, cx, cy); if (!SOLID.has(v) && v !== ONEWAY) { e.dir *= -1; e.x += e.dir; } }
}
const throwAt = (S, x, y, vx, vy) => { spawn(S, 'b', x, y, { vx, vy }); say(S, 'throw', x, y); };
function stepEnt(S, e) {
  const p = S.p, dx = p.x + 4 - e.x - e.w / 2; e.n++; if (e.inv) e.inv--;
  if (e.dead) { if (e.how === 'flip') { e.vy += .18; e.y += e.vy; if (e.y > 180) e.gone = 1; } else if (e.n > 24) e.gone = 1; return; }
  switch (e.t) {
    case 'a': walk(S, e, .42); break;
    case 'r': if (e.st === 0) walk(S, e, .35, true); else if (e.st === 1) { walk(S, e, 0); if (e.n > 360) { e.st = 0; e.n = 0; } }
      else { const d = e.dir; walk(S, e, 2.3); if (d !== e.dir) say(S, 'bonk', e.x, e.y); for (const o of S.ents) if (o !== e && o.on && !o.dead && 'arhwslt'.includes(o.t) && hits(e, o)) kill(S, o, 'flip'); } break;
    case 's': walk(S, e, .3, true); break;
    case 'h': if (e.ground) { e.vx = 0; if (e.n > 46) { e.dir = dx < 0 ? -1 : 1; e.vy = -3; e.vx = .8; e.n = 0; e.ground = false; } } else e.n = 0;
      if (e.vx && moveX(S, e, e.dir * e.vx)) e.vx = 0; e.vy = Math.min(3, e.vy + .16); { const m = moveY(S, e, e.vy); e.ground = m > 0; if (m) e.vy = 0; } break;
    case 'w': { const x = e.x; e.x = e.x0 - 1 + Math.sin(e.n / 50) * 26; e.y = e.y0 + Math.sin(e.n / 19) * 9; e.dir = e.x < x ? -1 : 1; break; }
    case 'l': if (e.st === 0) { e.y = ROWS * T + 14; if (e.n > 70) { e.st = 1; e.vy = -4.3; e.n = 0; say(S, 'leap', e.x, e.y); } } else { e.vy += .1; e.y += e.vy; if (e.y > ROWS * T + 14) { e.st = 0; e.n = 0; } } break;
    case 'i': if (e.st === 0) { if (Math.abs(dx) < 22 && p.y > e.y) { e.st = 1; e.n = 0; } } else if (e.n > 22) { e.vy = Math.min(3.2, e.vy + .15); if (moveY(S, e, e.vy) > 0) { e.gone = 1; say(S, 'shatter', e.x + 3, e.y); } if (e.y > 170) e.gone = 1; } break;
    case 't': e.dir = dx < 0 ? -1 : 1; walk(S, e, 0); if (e.n % 110 === 80 && Math.abs(dx) < 120) throwAt(S, e.x + 5, e.y - 9, e.dir * 1.15, -1.9); break;
    case 'b': e.x += e.vx; if (e.vy < 9) { e.vy += .07; if (moveY(S, e, e.vy)) { e.gone = 1; say(S, 'shatter', e.x + 2, e.y); } } if (e.y > 160 || e.n > 260) e.gone = 1; break;
    case 'J': if (e.st) e.st--; break;
    case 'M': { const x = e.x; e.x = e.x0 + Math.sin(S.f / 70) * 24; e.dx = e.x - x; break; }
    case 'V': { const y = e.y; e.y = e.y0 + Math.sin(S.f / 60 + e.x0) * 20; e.dy = e.y - y; break; }
    case 'D': if (e.st && ++e.st > 26) { e.vy = Math.min(2.4, e.vy + .07); e.y += e.vy; if (e.y > 170) e.gone = 1; } break;
    case 'puff': { if (e.n > 46) e.gone = 1; const cx = Math.floor((e.x + (e.dir > 0 ? e.w : 0) + e.vx) / T), cy = Math.floor((e.y - 3) / T); if (solid(S, cx, cy)) { if (at(S, cx, cy) === c('K')) { S.grid[cy * S.L.cols + cx] = 0; say(S, 'shatter', cx * T + 4, cy * T + 4); } e.gone = 1; } e.x += e.vx; e.vx *= .985; break; }
    case 'ember': case 'life': case 'spice': case 'mint':
      if (e.st > 0) { e.st--; e.y -= .45; if (!e.st) e.vy = e.t === 'spice' ? -2 : 0; break; }
      if (e.t === 'mint') walk(S, e, 0); else { walk(S, e, .6); if (e.t === 'spice' && e.ground) { e.vy = -2.6; e.ground = false; } } if (e.y > 170) e.gone = 1; break;
    case 'A': case 'Q': case 'N': stepBoss(S, e, dx); break;
  }
  if (e.y > 176 && !isPlat(e.t) && e.t !== 'l') e.gone = 1;
}
function stepBoss(S, e, dx) {
  const lo = S.L.arena + 6, hi = S.L.width - 14 - e.w, rage = e.hp <= 6; if (!S.lock) { e.n = 0; return; }
  const fall = () => { e.vy = Math.min(3.4, e.vy + .13); const air = !e.ground; e.ground = moveY(S, e, e.vy) > 0; if (e.ground) { e.vy = 0; if (air) { e.n = 0; e.vx = 0; say(S, 'thud', e.x + e.w / 2, e.y); } } };
  if (e.t === 'A') { // the Sour King: hops after you, and spits pips when angry
    if (e.ground && e.n > (rage ? 34 : 52)) { e.dir = dx < 0 ? -1 : 1; e.vy = e.st % 3 === 2 ? -4 : -2.9; e.vx = rage ? 1.15 : .85; e.st++; e.ground = false; if (rage && e.st % 2) for (const v of [-1, 1]) throwAt(S, e.x + 12, e.y - 18, v * 1.1, -2.2); }
    e.x = Math.max(lo, Math.min(hi, e.x + e.dir * e.vx)); fall();
  } else if (e.t === 'Q') { // the Wasp Queen: circles, dives, rests on the floor
    if (e.st === 0) { const s = e.n / (rage ? 34 : 46); const tx = (lo + hi) / 2 + Math.cos(s) * (hi - lo) / 2; e.x += Math.max(-1.7, Math.min(1.7, tx - e.x)); e.y += Math.max(-1.3, Math.min(1.3, 48 + Math.sin(s * 2) * 8 - e.y)); e.dir = dx < 0 ? -1 : 1; if (e.n % (rage ? 60 : 90) === 40) throwAt(S, e.x + 13, e.y, 0, 1); if (e.n > (rage ? 170 : 230) && Math.abs(dx) < 60) { e.st = 1; e.n = 0; e.vx = Math.max(-1.3, Math.min(1.3, dx / 34)); } }
    else if (e.st === 1) { if (e.n > 24) { e.x = Math.max(lo, Math.min(hi, e.x + e.vx)); if (moveY(S, e, 2.1) > 0) { e.st = 2; e.n = 0; say(S, 'thud', e.x + 13, e.y); } } }
    else if (e.n > (rage ? 45 : 75)) { e.st = 0; e.n = 0; }
  } else { // Baron Frost: strides, leaps, throws snow and shakes down icicles
    if (e.ground) {
      e.dir = dx < 0 ? -1 : 1; if (e.n < 60) e.x = Math.max(lo, Math.min(hi, e.x + e.dir * (rage ? .6 : .4)));
      if (e.n === 62) { throwAt(S, e.x + 10, e.y - 20, e.dir * 1.3, -1.6); if (rage) throwAt(S, e.x + 10, e.y - 20, e.dir * .8, -2.4); }
      if (e.n > 96) { e.vy = -3.7; e.vx = Math.min(1.5, Math.abs(dx) / 55); e.ground = false; e.st++; }
    } else e.x = Math.max(lo, Math.min(hi, e.x + e.dir * e.vx));
    const air = !e.ground; fall();
    if (air && e.ground) for (let i = 0; i < (rage ? 3 : 2); i++) spawn(S, 'i', S.L.arena + 18 + (e.st * 47 + i * 53) % 128, 26, { st: 1, n: -i * 14 });
  }
}
function touch(S, e) {
  const p = S.p; if (p.dead || S.win || e.dead || e.gone || !e.on || isPlat(e.t) || e.t === 'puff') return;
  if (!hits(p, e)) return;
  if (isItem(e.t)) { if (e.st > 4) return; e.gone = 1; const x = p.x + 4, y = p.y - 8;
    if (e.t === 'life') say(S, 'life', x, y); else if (e.t === 'spice') { p.spice = 540; say(S, 'spice', x, y); } else { p.form = Math.min(2, Math.max(p.form + 1, e.t === 'mint' ? 2 : 1)); p.h = 15; say(S, 'power', x, y); } return; }
  const above = p.vy > 0 && p.y - p.vy <= e.y - e.h + 5;
  if (e.t === 'J') { if (p.vy > 0) { p.y = e.y - e.h; p.vy = -4.5; p.spring = 1; p.ground = false; p.coy = 0; e.st = 12; say(S, 'spring', p.x + 4, p.y); } return; }
  if (BOSSES.includes(e.t)) { if (above && !e.inv) { hitBoss(S, e, 3); p.vy = -3.4; p.spring = 1; p.vx = p.x + 4 < e.x + e.w / 2 ? -1.4 : 1.4; } else if (!e.inv) hurt(S); return; }
  if (p.spice) { kill(S, e, 'flip'); return; }
  if (above && !'sib'.includes(e.t)) {
    p.vy = p.prev & KEY.A ? -3 : -2; p.held = p.prev & KEY.A ? 1 : 0; p.hover = 45; p.chain++;
    if (e.t === 'r' && e.st !== 1) { e.st = 1; e.n = 0; e.y = Math.round(e.y); say(S, 'stomp', e.x + 4, e.y - 4, p.chain); return; }
    if (e.t === 'r') { kick(S, e); return; }
    kill(S, e, 'squash'); if (p.chain > 1) { S.cubes += p.chain - 1; say(S, 'chain', e.x + 4, e.y - 10, p.chain); } return;
  }
  if (e.t === 'r' && e.st === 1) { if (e.n > 8) kick(S, e); return; }
  if (e.t === 'r' && e.st === 2 && e.n < 14) return;
  hurt(S);
}
function kick(S, e) { e.st = 2; e.n = 0; e.dir = S.p.x + 4 < e.x + 4 ? 1 : -1; say(S, 'kick', e.x + 4, e.y - 4); }

function step(S, k) {
  S.ev = []; S.f++; if (!S.win && !S.p.dead && S.time > 0 && --S.time === 0) die(S);
  const p = S.p; if (p.dead) { stepPlayer(S, k); return S; }
  for (const e of S.ents) { if (!e.on && e.x - p.x < 150) e.on = 1; if (e.on && (Math.abs(e.x - p.x) < 260 || e.dead)) stepEnt(S, e); }
  stepPlayer(S, k);
  for (const e of S.ents) if (e.on) touch(S, e);
  for (const a of S.ents) if (a.t === 'puff' && !a.gone) for (const e of S.ents) if (e.on && !e.dead && !e.gone && e !== a && !isItem(e.t) && !isPlat(e.t) && e.t !== 'J' && e.t !== 'puff' && hits(a, e)) { a.gone = 1; if (BOSSES.includes(e.t)) hitBoss(S, e, 1); else if (e.t === 'b' || e.t === 'i') { e.gone = 1; say(S, 'shatter', e.x, e.y); } else kill(S, e, 'flip'); break; }
  if (S.ents.some(e => e.gone)) S.ents = S.ents.filter(e => !e.gone);
  for (const b of S.bumps) b.n++; S.bumps = S.bumps.filter(b => b.n < 10);
  return S;
}
return { KEY, T, ROWS, DT, build, start, step, clone, at, solid, isPlat, isItem, BOSSES };
})();
if (typeof module !== 'undefined') module.exports = Sim;
