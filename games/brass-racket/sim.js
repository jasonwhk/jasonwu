// Brass Racket: the rules. No drawing and no sound here, so tests can run it in node.
// Sim.start(level, opts) makes a state S; Sim.step(S, keys) moves it on by 1/60 s.
// Things that need a picture or a sound are pushed to S.ev as {t, x, y, ...}; game.js empties that list each frame.
// Every thing's x is its middle and y is its feet. The view is S.W wide and 216 high.
const Sim = (() => {
const KEY = { L: 1, R: 2, U: 4, D: 8, J: 16, F: 32, B: 64 }, H = 216, PIT = 400, G = .26;
const WEP = { // gap = frames between shots
  S: { name: 'Stapler', gap: 9, ammo: Infinity }, T: { name: 'Typewriter', gap: 4, ammo: 200 },
  I: { name: 'Ink blaster', gap: 24, ammo: 30 }, N: { name: 'Overdue notices', gap: 17, ammo: 40 } };
const KIND = { // w, h, hp, score
  bug: [12, 30, 1, 100], drum: [14, 30, 1, 150], cym: [16, 30, 2, 200], tub: [24, 36, 12, 400], par: [12, 30, 1, 150],
  pia: [54, 44, 38, 1500], cop: [40, 26, 14, 800], cap: [12, 24, 1, 0], crate: [20, 20, 3, 50], barrel: [16, 20, 2, 50], car: [46, 34, 1, 0] };
const soldier = e => 'bug drum cym tub par'.split(' ').includes(e.t);
const rnd = S => { S.seed = S.seed * 1664525 + 1013904223 >>> 0; return S.seed / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function groundAt(l, x) { const g = l.ground; for (let i = g.length - 1; i > 0; i--) if (x >= g[i - 1][0] && (x < g[i][0] || i === g.length - 1)) { const [a, b] = g[i - 1], [c, d] = g[i]; return b === PIT || d === PIT ? (b === PIT ? PIT : b) : c === a ? d : b + (d - b) * clamp((x - a) / (c - a), 0, 1); } return g[0][1]; }
// Highest floor at or below y (platforms can be jumped up through).
function floorAt(S, x, y) { let f = groundAt(S.l, x); for (const [px, py, w] of S.l.plats) if (x >= px - 3 && x <= px + w + 3 && py >= y - 5 && py < f) f = py; return f; }

function make(S, t, x, y, o = {}) { const [w, h, hp, score] = KIND[t]; const e = { t, x, y: y ?? groundAt(S.l, x), w, h, hp, max: hp, score, dir: -1, vx: 0, vy: 0, st: 0, c: Math.floor(rnd(S) * 50) + 25, a: 0, on: true, ...o }; if (t === 'cym') e.shield = 7; if (t === 'car') e.hp = e.max = 4; S.e.push(e); return e; }
function start(l, o = {}) {
  const S = { l, W: o.W || 380, f: 0, seed: o.seed || 7, cam: 0, lock: null, holds: l.holds.map(h => ({ ...h, i: 0, q: [], on: false, done: false })), e: [], b: [], s: [], items: [], ev: [], score: o.score || 0, freed: 0, caps: 0, kills: 0, deaths: 0, boss: null, win: 0, over: false, easy: o.easy !== false, lives: o.lives ?? 4,
    p: { x: 50, y: groundAt(l, 50), vx: 0, vy: 0, dir: 1, on: true, aim: 0, crouch: false, wep: 'S', ammo: Infinity, bombs: 10, hp: 0, inv: 90, cd: 0, whack: 0, toss: 0, rec: 0, dead: 0, car: null, run: 0, jh: false, bh: false, safe: 50 } };
  S.p.hp = S.easy ? 3 : 1; if (o.wep) { S.p.wep = o.wep; S.p.ammo = o.ammo; } if (o.bombs) S.p.bombs = Math.max(10, o.bombs);
  for (const [t, x, a, b] of l.ents) { if (t === 'item') S.items.push({ k: b, x, y: a ?? groundAt(l, x), vy: 0, life: 1e9 }); else make(S, t, x, typeof a === 'number' ? a : undefined, b ? { drop: b } : {}); if (t === 'cap') S.caps++; }
  return S;
}

// ---------- hurting things ----------
const ev = (S, t, x, y, o) => S.ev.push({ t, x, y, ...o });
function drop(S, k, x, y) { S.items.push({ k, x, y, vy: -2.5, life: 900 }); }
function boom(S, x, y, r, dmg, mine) {
  ev(S, 'boom', x, y, { r });
  for (const e of S.e) if (!e.dead && e.t !== 'cap' && e.t !== 'car' && Math.abs(e.x - x) < r + e.w / 2 && y > e.y - e.h - r && y < e.y + r) hit(S, e, dmg, Math.sign(e.x - x) || 1, true);
  if (S.boss && mine) for (const q of parts(S)) if (x > q[0] - r && x < q[0] + q[2] + r && y > q[1] - r && y < q[1] + q[3] + r) { hitBoss(S, dmg); break; }
}
function hit(S, e, d, dir, blast) {
  if (e.dead) return;
  if (e.t === 'cap') { free(S, e); return; }
  if (e.shield > 0) { if (!blast && dir === e.dir) { } else { e.shield -= d; ev(S, 'clang', e.x + e.dir * 8, e.y - 18); if (e.shield <= 0) { ev(S, 'shield', e.x, e.y - 18, { dir }); e.st = 9; e.c = 120; } if (e.shield > 0 || !blast) return; } }
  e.hp -= d; e.fl = 4;
  if (e.hp > 0) { if (!soldier(e)) ev(S, 'spark', e.x, e.y - e.h / 2); return; }
  e.dead = 1; S.score += e.score; if (e.score >= 100) S.kills++;
  if (soldier(e)) { e.vx = dir * (blast ? 2.4 : 1.3); e.vy = blast ? -4.2 : -2.4; e.blast = blast; ev(S, 'die', e.x, e.y - 18, { dir, k: e.t }); if (e.drop) drop(S, e.drop, e.x, e.y - 16); return; }
  e.gone = true; if (e.t === 'crate') { ev(S, 'crate', e.x, e.y - 10); drop(S, e.drop || 'cake', e.x, e.y - 12); return; }
  if (e.drop) drop(S, e.drop, e.x, e.y - 16);
  boom(S, e.x, e.y - e.h / 2, e.t === 'barrel' ? 40 : 34, e.t === 'barrel' ? 10 : 3, e.t === 'barrel'); if (e.t === 'pia' || e.t === 'cop') ev(S, 'wreck', e.x, e.y - e.h / 2, { k: e.t });
}
function free(S, e) { if (e.freed) return; e.freed = 1; e.c = 0; S.freed++; S.score += 1000; ev(S, 'free', e.x, e.y - 20); drop(S, e.drop || 'cake', e.x + 14, e.y - 12); }
function hitBoss(S, d) { const b = S.boss; if (!b || b.dead || b.t0 < 60) return; b.hp -= d; if (!(b.fl > -7)) b.fl = 3; if (b.hp <= 0) { b.dead = 1; b.hp = 0; S.score += 10000; S.s = []; for (const e of S.e) if (soldier(e)) hit(S, e, 99, 1, true); } }
function hurtMe(S, dir = 1) {
  const p = S.p; if (p.inv > 0 || p.dead || S.win || S.boss?.dead) return;
  if (p.car) { p.car.hp--; p.inv = 50; ev(S, 'carhit', p.x, p.y - 20); if (p.car.hp <= 0) { boom(S, p.x, p.y - 16, 36, 6, true); ev(S, 'wreck', p.x, p.y - 16, { k: 'car' }); p.car = null; p.vy = -5; p.on = false; p.inv = 120; } return; }
  p.hp--; ev(S, 'ouch', p.x, p.y - 18);
  if (p.hp > 0) { p.inv = 100; return; }
  p.dead = 1; p.vx = -dir * 1.4; p.vy = -3.4; p.on = false; S.deaths++; ev(S, 'dead', p.x, p.y - 18);
}
const myBox = p => p.car ? [p.x - 21, p.y - 34, 42, 33] : [p.x - 5, p.y - (p.crouch ? 17 : 29), 10, p.crouch ? 17 : 29];
const inBox = (x, y, r, b) => x + r > b[0] && x - r < b[0] + b[2] && y + r > b[1] && y - r < b[1] + b[3];

// ---------- the player ----------
function shot(S, x, y, a, o) { S.b.push({ x, y, vx: Math.cos(a) * o.v, vy: Math.sin(a) * o.v, d: o.d, k: o.k, life: o.life || 90, hit: o.pierce ? [] : null }); }
function player(S, k) {
  const p = S.p, { L, R, U, D, J, F, B } = KEY;
  if (p.dead) { p.dead++; p.vy += G; p.x += p.vx; p.y += p.vy; const f = floorAt(S, p.x, p.y - 6); if (p.y > f && p.vy > 0) { p.y = f; p.vy = 0; p.vx *= .8; } if (p.dead > 85) { if (S.lives > 0) { S.lives--; respawn(S); } else S.over = true; } return; }
  if (S.win) k = 0;
  const jp = k & J && !p.jh, bp = k & B && !p.bh; p.jh = !!(k & J); p.bh = !!(k & B);
  if (p.inv) p.inv--; if (p.cd) p.cd--; if (p.whack) p.whack--; if (p.toss) p.toss--; if (p.rec) p.rec--;
  const mv = (k & R ? 1 : 0) - (k & L ? 1 : 0), car = p.car;
  if (car && k & D && jp) { const e = make(S, 'car', p.x, p.y); e.hp = car.hp; e.cool = 40; p.car = null; p.vy = -5; p.on = false; p.inv = Math.max(p.inv, 30); return; }
  p.crouch = !car && p.on && !!(k & D);
  const sp = car ? 1.55 : p.crouch ? .75 : 1.75; p.vx += clamp(mv * sp - p.vx, -.4, .4); if (mv && !(car && k & F)) p.dir = mv;
  if (car) { const t = k & U ? (mv ? 45 : 90) : 0; car.ang += clamp(t - car.ang, -5, 5); }
  p.aim = k & U ? 1 : !p.on && k & D ? 2 : 0;
  if (jp && p.on) { p.vy = car ? -4.9 : -5.35; p.on = false; ev(S, 'jump', p.x, p.y); }
  if (!(k & J) && p.vy < -2.2 && !p.on && p.vy > -5.2) p.vy += .22;
  // walk, blocked by steps taller than 7
  const nx = clamp(p.x + p.vx, S.cam + 10, S.cam + S.W - 10), wall = groundAt(S.l, nx + Math.sign(p.vx) * 4);
  if (wall < p.y - 7) p.vx = 0; else p.x = nx;
  p.run = mv && p.on ? p.run + Math.abs(p.vx) : 0;
  const oy = p.y; p.vy = Math.min(p.vy + G, 7); p.y += p.vy; const f = floorAt(S, p.x, oy);
  if (p.vy >= 0 && p.y >= f - (p.on ? 5 : 0) && f < PIT) { if (!p.on) ev(S, 'land', p.x, f); p.y = f; p.vy = 0; p.on = true; if (groundAt(S.l, p.x - 30) < PIT && groundAt(S.l, p.x + 30) < PIT) p.safe = p.x; } else p.on = false;
  if (p.y > H + 40) { p.car = null; p.hp = 1; p.inv = 0; hurtMe(S); if (p.dead) p.dead = 50; return; }
  // get in the bookmobile
  if (!car) for (const e of S.e) if (e.t === 'car' && !(e.cool > 0) && Math.abs(e.x - p.x) < 20 && Math.abs(e.y - p.y) < 40 && (!p.on && p.vy > 0 || k & D)) { e.gone = true; p.car = { hp: e.hp, ang: 0 }; p.crouch = false; p.x = e.x; ev(S, 'car', p.x, p.y); break; }
  // melee: a good whack with a hardback when an enemy is close
  if (k & F && !p.cd && !p.car) {
    const near = S.e.find(e => soldier(e) && !e.dead && (e.x - p.x) * p.dir > -6 && Math.abs(e.x - p.x) < 22 && Math.abs(e.y - p.y) < 20);
    if (near && !p.aim) { p.whack = 14; p.cd = 18; near.shield = 0; hit(S, near, 5, p.dir, true); ev(S, 'whack', near.x, near.y - 18); return; }
    fire(S);
  } else if (k & F && !p.cd) fire(S);
  if (bp && (p.car || p.bombs > 0) && S.b.filter(b => b.k === 'book' || b.k === 'shell').length < 2) {
    if (p.car) { const a = p.car.ang * Math.PI / 180; S.b.push({ k: 'shell', x: p.x + p.dir * 24, y: p.y - 18, vx: p.dir * 5, vy: -1.6 - Math.sin(a) * 3, d: 14, life: 150 }); ev(S, 'cannon', p.x + p.dir * 26, p.y - 18); }
    else { p.bombs--; p.toss = 14; S.b.push({ k: 'book', x: p.x + p.dir * 5, y: p.y - 24, vx: p.dir * 2.5 + p.vx * .4, vy: -3.3, d: 10, life: 200 }); ev(S, 'toss', p.x, p.y); }
  }
}
function fire(S) {
  const p = S.p;
  if (p.car) { const a = p.car.ang * Math.PI / 180, x = p.x + p.dir * (4 + Math.cos(a) * 20), y = p.y - 37 - Math.sin(a) * 20; shot(S, x, y, p.dir > 0 ? -a : Math.PI + a, { v: 7, d: 1, k: 'T' }); p.cd = 5; ev(S, 'shot', x, y, { k: 'T', a: p.dir > 0 ? -a : Math.PI + a }); return; }
  const w = p.wep, a = p.aim === 1 ? -Math.PI / 2 : p.aim === 2 ? Math.PI / 2 : p.dir > 0 ? 0 : Math.PI;
  const x = p.aim ? p.x + p.dir * 3 : p.x + p.dir * 5, y = p.aim === 1 ? p.y - 45 : p.aim === 2 ? p.y - 4 : p.y - (p.crouch ? 11 : 18);
  if (w === 'S') shot(S, x, y, a, { v: 6.5, d: 1, k: 'S' });
  if (w === 'T') shot(S, x, y, a + (rnd(S) - .5) * .07, { v: 7.5, d: 1, k: 'T' });
  if (w === 'I') for (let i = -2; i <= 2; i++) shot(S, x, y, a + i * .13, { v: 5.5, d: 2, k: 'I', life: 17, pierce: true });
  if (w === 'N') shot(S, x, y, a, { v: 3.5, d: 4, k: 'N', life: 120 });
  p.cd = WEP[w].gap; p.rec = 4; ev(S, 'shot', p.aim ? x : p.x + p.dir * 21, y, { k: w, a });
  if (--p.ammo <= 0) { p.wep = 'S'; p.ammo = Infinity; ev(S, 'empty', p.x, p.y); }
}
function respawn(S) { const p = S.p; let x = clamp(p.safe, S.cam + 24, S.cam + S.W - 24); for (let i = 0; groundAt(S.l, x) >= PIT && i < 60; i++) x += 8; Object.assign(p, { x, y: 10, vx: 0, vy: 2, dead: 0, hp: S.easy ? 3 : 1, inv: 180, wep: 'S', ammo: Infinity, bombs: Math.max(p.bombs, 10), car: null, on: false }); S.s = S.s.filter(s => s.k === 'pillar'); ev(S, 'respawn', x, 60); }
function carryOn(S) { S.over = false; S.lives = 4; S.score = 0; respawn(S); } // continue after game over

// ---------- shots ----------
function bullets(S) {
  for (const b of S.b) {
    b.life--;
    if (b.k === 'N') { let t = null, best = 170; for (const e of targets(S)) { const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < best) { best = d; t = e; } } let a = Math.atan2(b.vy, b.vx); if (t) { let da = Math.atan2(t.y - b.y, t.x - b.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); a += clamp(da, -.14, .14); } const v = Math.min(5, Math.hypot(b.vx, b.vy) + .05); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; if (S.f % 3 === 0) ev(S, 'puff', b.x, b.y); }
    if (b.k === 'book' || b.k === 'shell') { b.vy += b.k === 'book' ? .17 : .1; b.sp = (b.sp || 0) + 1; }
    b.x += b.vx; b.y += b.vy;
    const blast = b.k === 'book' || b.k === 'shell', f = floorAt(S, b.x, b.y - 8);
    if (b.y >= groundAt(S.l, b.x) || blast && b.vy > 0 && b.y >= f) { b.y = Math.min(b.y, f); if (blast) { boom(S, b.x, b.y - 4, 36, b.d, true); b.gone = 1; continue; } if (b.y < H + 10) ev(S, b.k === 'I' ? 'ink' : 'spark', b.x, b.y); b.gone = 1; continue; }
    if (b.x < S.cam - 10 || b.x > S.cam + S.W + 10 || b.y < -30 || b.life <= 0) { b.gone = 1; continue; }
    for (const e of S.e) { if (e.dead || e.freed || e.t === 'car' || b.hit?.includes(e)) continue; if (b.x > e.x - e.w / 2 - 3 && b.x < e.x + e.w / 2 + 3 && b.y > e.y - e.h - 6 && b.y < e.y) { if (blast) boom(S, b.x, b.y, 36, b.d, true); else { hit(S, e, b.d, Math.sign(b.vx) || 1); if (b.k === 'N') boom(S, b.x, b.y, 14, 1, false); else ev(S, b.k === 'I' ? 'ink' : 'spark', b.x, b.y); } if (b.hit) b.hit.push(e); else b.gone = 1; break; } }
    if (b.gone) continue;
    if (S.boss && !S.boss.dead && !b.hit?.includes(S.boss)) for (const q of parts(S)) if (b.x > q[0] && b.x < q[0] + q[2] && b.y > q[1] && b.y < q[1] + q[3]) { if (blast) boom(S, b.x, b.y, 36, b.d, true); else { hitBoss(S, b.d); ev(S, b.k === 'N' ? 'pop' : 'spark', b.x, b.y); } if (b.hit) b.hit.push(S.boss); else b.gone = 1; break; }
    if (b.gone) continue;
    for (const s of S.s) if (s.hp && Math.abs(s.x - b.x) < s.r + 5 && Math.abs(s.y - b.y) < s.r + 5) { s.hp -= b.d; if (s.hp <= 0) { s.gone = 1; S.score += 10; ev(S, 'pop', s.x, s.y); } if (!b.hit) { b.gone = 1; break; } }
  }
  S.b = S.b.filter(b => !b.gone);
}
const targets = S => S.e.filter(e => !e.dead && !e.freed && !['car', 'cap', 'crate', 'barrel'].includes(e.t) && e.x > S.cam && e.x < S.cam + S.W).map(e => ({ x: e.x, y: e.y - e.h / 2 })).concat(S.boss && !S.boss.dead ? parts(S).slice(0, 1).map(q => ({ x: q[0] + q[2] / 2, y: q[1] + q[3] / 2 })) : []);
const foe = (S, k, x, y, vx, vy, o = {}) => { const s = { k, x, y, vx, vy, r: 3, life: 400, ...o }; S.s.push(s); return s; };
function lob(S, k, x, y, tx, o = {}) { const g = o.g || .09, T = o.T || 80, ty = Math.min(H, groundAt(S.l, tx)) - 4; foe(S, k, x, y, (tx - x) / T, (ty - y) / T - g * T / 2, { g, r: 5, ...o }); }
function shots(S) {
  const me = myBox(S.p);
  for (const s of S.s) {
    s.life--; s.a = (s.a || 0) + 1;
    if (s.k === 'pillar') { if (s.a >= s.wait && s.a < s.wait + 26 && Math.abs(s.x - S.p.x) < 13 + me[2] / 2) hurtMe(S, 1); if (s.a === s.wait) ev(S, 'pillar', s.x, groundAt(S.l, s.x)); if (s.a > s.wait + 34) s.gone = 1; continue; }
    if (s.k === 'wave') { s.x += s.vx; s.y = groundAt(S.l, s.x) - 4; if (s.y > H || s.x < S.cam - 20 || s.x > S.cam + S.W + 20) s.gone = 1; else if (inBox(s.x, s.y - 4, 6, me)) hurtMe(S, -Math.sign(s.vx)); continue; }
    if (s.home && s.a < s.home) { const a = Math.atan2(S.p.y - 16 - s.y, S.p.x - s.x); s.vx += Math.cos(a) * .035; s.vy += Math.sin(a) * .035; const v = Math.hypot(s.vx, s.vy); if (v > 1.5) { s.vx *= 1.5 / v; s.vy *= 1.5 / v; } }
    if (s.g) s.vy += s.g; s.x += s.vx; s.y += s.vy;
    if (inBox(s.x, s.y, s.r - 1, me)) { s.gone = 1; if (s.g) blastMe(S, s); hurtMe(S, -Math.sign(s.vx) || 1); if (!s.g) ev(S, 'pop', s.x, s.y); continue; }
    if (s.y >= (s.g ? floorAt(S, s.x, s.y - 8) : groundAt(S.l, s.x)) && (!s.g || s.vy > 0)) { s.gone = 1; if (s.y < H + 10) { if (s.g) blastMe(S, s); else ev(S, 'spark', s.x, s.y); } continue; }
    if (s.life <= 0 || s.x < S.cam - 40 || s.x > S.cam + S.W + 60 || s.y > H + 20 || !s.g && s.y < -30) s.gone = 1;
  }
  S.s = S.s.filter(s => !s.gone);
}
function blastMe(S, s) { ev(S, 'boom', s.x, s.y, { r: 20 }); if (inBox(s.x, s.y, 13, myBox(S.p))) hurtMe(S, Math.sign(s.x - S.p.x) || 1); }

// ---------- the band ----------
function fall(S, e) { const oy = e.y; e.vy = Math.min(e.vy + G, 6); e.y += e.vy; const f = floorAt(S, e.x, oy); if (e.vy >= 0 && e.y >= f - (e.on ? 5 : 0)) { e.y = f; e.vy = 0; e.on = true; } else e.on = false; }
function walk(S, e, v) { const nx = e.x + v, g = floorAt(S, nx + Math.sign(v) * 6, e.y); if (g > e.y + 40 || groundAt(S.l, nx + Math.sign(v) * 5) < e.y - 9) { e.mv = 0; return false; } e.x = nx; e.mv = v; return true; }
function enemy(S, e) {
  const p = S.p, dx = p.x - e.x, far = Math.abs(dx); if (e.fl) e.fl--;
  if (e.dead) { e.dead++; e.x += e.vx; if (!e.landed) { fall(S, e); if (e.on && e.dead > 6) { e.landed = 1; ev(S, 'thud', e.x, e.y); } } else e.vx *= .82; if (e.dead > 70) e.gone = true; return; }
  if (e.t === 'cap') { if (e.freed) { e.freed++; if (e.freed > 70) { e.x -= 2.2; if (e.x < S.cam - 20) e.gone = true; } } else if (Math.abs(dx) < 16 && Math.abs(p.y - e.y) < 26 && !p.dead) free(S, e); return; }
  if (e.t === 'crate' || e.t === 'barrel') { fall(S, e); return; }
  if (e.t === 'car') { if (e.cool) e.cool--; fall(S, e); return; }
  if (e.x > S.cam + S.W + 24 && !e.wave) return;
  const alive = !p.dead && !(p.inv > 110), see = (e.wave || far < S.W * .75) && alive;
  if (p.car && !p.dead && soldier(e) && Math.abs(dx) < 26 && Math.abs(p.y - e.y) < 24) { hit(S, e, 99, Math.sign(-dx) || 1, true); ev(S, 'whack', e.x, e.y - 14); return; }
  if (e.t === 'par' && !e.on) { e.y += .75; e.x += Math.sin(S.f / 24 + e.c) * .5; const f = floorAt(S, e.x, e.y - 2); if (e.y >= f) { e.y = f; e.t = 'bug'; e.on = true; e.c = 40; ev(S, 'brolly', e.x, e.y - 40); } else if (--e.c <= 0 && see && e.y > 40) { const a = Math.atan2(p.y - 16 - e.y + 18, dx); foe(S, 'note', e.x, e.y - 18, Math.cos(a) * 1.5, Math.sin(a) * 1.5); e.c = 130; ev(S, 'toot', e.x, e.y); } return; }
  if (e.t === 'cop') return copter(S, e, dx);
  if (e.wave && e.st !== 9) { const m = e.t === 'pia' ? 36 : 22, v = e.x > S.cam + S.W - m ? -1 : e.x < S.cam + m ? 1 : 0; if (v) { fall(S, e); e.dir = v; walk(S, e, v * (e.t === 'pia' ? .7 : 1.05)); return; } } // come in from the side
  if (e.t === 'pia') return piano(S, e, dx, see);
  fall(S, e); e.mv = 0; e.c--; if (e.st !== 9 && e.st !== 2) e.dir = Math.sign(dx) || 1;
  if (e.st === 9) { e.dir = e.x > p.x ? 1 : -1; walk(S, e, e.dir * 1.5); if (e.c <= 0) e.st = 0; return; } // running away, hands in the air
  const level = Math.abs(p.y - e.y) < 26;
  if (e.st === 3) { if (e.c === 6) { ev(S, 'swing', e.x, e.y); if (far < 26 && level && !p.car) hurtMe(S, -e.dir); } if (e.c <= 0) { e.st = 0; e.c = 60; } return; } // bash: 24 frames of warning
  if (e.t !== 'tub' && far < 20 && level && alive && e.st < 2) { e.st = 3; e.c = 30; return; }
  if (e.t === 'cym') { if (see && far > 17) walk(S, e, e.dir * .8); return; }
  if (e.t === 'tub') { if (e.st === 2) { if (e.c === 10) { lob(S, 'shell', e.x + e.dir * 6, e.y - 42, clamp(p.x + p.vx * 20, S.cam + 10, S.cam + S.W - 10), { T: 95 }); ev(S, 'oomp', e.x, e.y - 40); } if (e.c <= 0) { e.st = 0; e.c = 110 + rnd(S) * 50; } } else if (e.c <= 0 && see) { e.st = 2; e.c = 40; } return; }
  const want = e.t === 'drum' ? 120 : 95;
  if (e.st === 2) { if (e.c === 12) { if (e.t === 'drum') { lob(S, 'stick', e.x + e.dir * 6, e.y - 28, p.x + (rnd(S) - .5) * 24, { T: 62, g: .12 }); ev(S, 'toss', e.x, e.y); } else { foe(S, 'note', e.x + e.dir * 18, e.y - 22, e.dir * 1.9, 0); ev(S, 'toot', e.x + e.dir * 18, e.y - 22); } } if (e.c <= 0) { e.st = 0; e.c = 70 + rnd(S) * 80; } return; }
  if (!see) return;
  if (far > want + 40 || e.x > S.cam + S.W - 14 || e.x < S.cam + 14) walk(S, e, e.dir * 1.05); else if (far < 45) walk(S, e, -e.dir * .7); else if (e.c > 30 && (e.c >> 4) % 3 === 0) walk(S, e, e.dir * .6);
  if (e.c <= 0 && e.x < S.cam + S.W - 6 && e.x > S.cam + 6 && (level || e.t === 'drum')) { e.st = 2; e.c = 40; }
}
function piano(S, e, dx, see) {
  fall(S, e); e.c--; e.dir = -1; const far = Math.abs(dx); e.mv = 0;
  if (e.st === 2) { if (e.c % 16 === 0 && e.c > 0) { const i = e.c / 16; foe(S, 'note', e.x - 30, e.y - (i % 2 ? 24 : 9), -1.9, 0, { r: 4 }); ev(S, 'plink', e.x - 30, e.y - 16); } if (e.c <= 0) { e.st = 3; e.c = 60; } return; }
  if (e.st === 3) { if (e.c === 20) { lob(S, 'shell', e.x - 6, e.y - 50, S.p.x, { T: 90 }); ev(S, 'oomp', e.x, e.y - 50); } if (e.c <= 0) { e.st = 0; e.c = 90; } return; }
  if (see && far > 110) walk(S, e, -.55); if (e.c <= 0 && see && e.x < S.cam + S.W - 10) { e.st = 2; e.c = 49; }
  if (far < 34 && !S.p.dead && Math.abs(S.p.y - e.y) < 30) hurtMe(S, 1);
}
function copter(S, e, dx) {
  e.c--; e.on = false; const tx = S.p.x + Math.sin(S.f / 70 + e.max) * 80; e.vx += clamp((tx - e.x) * .002, -.05, .05); e.vx = clamp(e.vx, -1.5, 1.5); e.x += e.vx; e.y += (72 + Math.sin(S.f / 30) * 8 - e.y) * .03; e.dir = dx > 0 ? 1 : -1;
  if (e.c <= 0 && Math.abs(dx) < 70 && !S.p.dead) { foe(S, 'bell', e.x, e.y, e.vx * .5, 0, { g: .06, r: 6 }); ev(S, 'drop', e.x, e.y); e.c = 85; }
}

// ---------- bosses. parts() gives the boxes [x, y, w, h] that can be shot; the first is where homing shots go ----------
const BOSS = { oompah: 260, boomer: 300, squeeze: 320, organ: 460 };
function parts(S) {
  const b = S.boss; if (!b) return [];
  if (b.t === 'oompah') return [[b.x - 38, b.y - 104, 76, 66]];
  if (b.t === 'boomer') return [[b.x - 50, b.y - 42, 100, 74]];
  if (b.t === 'squeeze') return [[b.hx - 20, b.hy - 36, 42, 38], [b.x - 24, b.y - 92, 60, 92]];
  return [[b.mx - 12, b.my - 34, 24, 34], [b.x - 44, b.y - 86, 100, 86]];
}
function bossIn(S) {
  const t = S.l.boss, gy = groundAt(S.l, S.cam + S.W - 60), b = S.boss = { t, hp: BOSS[t], max: BOSS[t], x: S.cam + S.W + 90, y: gy, t0: 0, st: 0, c: 60, n: 0, vx: 0, vy: 0, dir: -1, gy };
  if (t === 'oompah') { b.x = S.cam + S.W - 70; b.y = -40; } if (t === 'boomer') b.y = 78; if (t === 'squeeze') { b.hx = b.x - 30; b.hy = gy; } if (t === 'organ') { b.mx = b.x; b.my = gy - 100; }
  S.s = []; ev(S, 'boss', b.x, 60);
}
function boss(S) {
  const b = S.boss, p = S.p, l = S.cam, r = S.cam + S.W, mad = b.hp < b.max * .45; b.t0++; b.mad = mad; b.fl = Math.max(-7, (b.fl ?? -7) - 1);
  if (b.dead) { b.dead++; if (b.t === 'boomer') { b.y = Math.min(b.y + .35, b.gy - 34); } if (b.dead % 9 === 0 && b.dead < 150) { const q = parts(S)[rnd(S) * parts(S).length | 0]; ev(S, 'boom', q[0] + rnd(S) * q[2], q[1] + rnd(S) * q[3], { r: 22 + rnd(S) * 16 }); } if (b.dead === 150) { ev(S, 'bigboom', b.x, b.y - 50); S.win = 1; b.gone = true; } return; }
  b.c--; const near = p.x - b.x;
  if (b.t === 'oompah') {
    b.mv = 0; if (b.y < b.gy || b.vy < 0) { b.vy += .2; b.y += b.vy; b.x = clamp(b.x + b.vx, l + 40, r - 40); if (b.y >= b.gy) { b.y = b.gy; b.vy = b.vx = 0; ev(S, 'stomp', b.x, b.y); if (b.t0 > 60) { foe(S, 'wave', b.x - 30, b.y, -2.2, 0, { r: 7 }); foe(S, 'wave', b.x + 30, b.y, 2.2, 0, { r: 7 }); if (Math.abs(p.x - b.x) < 36) hurtMe(S, Math.sign(-near) || 1); } b.st = 0; b.c = mad ? 45 : 75; } return; }
    if (b.st === 0) { const w = Math.sin(b.t0 / 60) > 0 ? .5 : -.5; b.x = clamp(b.x + w, l + 50, r - 50); b.mv = w; b.dir = near > 0 ? 1 : -1; if (b.c <= 0) { b.st = 1 + b.n++ % 3; b.c = [0, 90, 50, 80][b.st]; } }
    else if (b.st === 1) { if (b.c % (mad ? 18 : 26) === 0 && b.c > 0) { lob(S, 'shell', b.x + b.dir * 10, b.y - 112, clamp(p.x + (rnd(S) - .5) * 90, l + 10, r - 10), { T: 100, hp: 2 }); ev(S, 'oomp', b.x, b.y - 110); } if (b.c <= 0) { b.st = 0; b.c = 60; } }
    else if (b.st === 2) { if (b.c <= 0) { b.vy = -5; b.y += b.vy; b.vx = clamp(near / 50, -3, 3); ev(S, 'leap', b.x, b.y); } }
    else { if (b.c % (mad ? 13 : 20) === 0 && b.c > 0) { foe(S, 'note', b.x + b.dir * 34, b.y - (b.c / 20 % 2 | 0 ? 22 : 44), b.dir * 2, .0, { r: 4 }); ev(S, 'toot', b.x, b.y - 30); } if (b.c <= 0) { b.st = 0; b.c = 60; } }
  }
  if (b.t === 'boomer') {
    const tx = b.st === 1 ? (b.n % 2 ? l + 40 : r - 40) : (l + r) / 2 + Math.sin(b.t0 / 80) * (S.W / 2 - 70); b.vx += clamp((tx - b.x) * .003, -.08, .08); b.vx = clamp(b.vx * .985, -1.9, 1.9); b.x += b.vx; b.y = 76 + Math.sin(b.t0 / 40) * 7;
    if (b.st === 0 && b.c <= 0 && b.t0 > 100) { b.n++; b.st = 1 + b.n % 3; b.c = [0, 170, 70, 90][b.st]; }
    else if (b.st === 1) { if (b.c % (mad ? 24 : 34) === 0) { foe(S, 'bell', b.x, b.y + 40, 0, .5, { g: .05, r: 6 }); ev(S, 'drop', b.x, b.y + 40); } if (b.c <= 0) { b.st = 0; b.c = 70; } }
    else if (b.st === 2) { if (b.c === 20) { const n = mad ? 13 : 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + b.n; foe(S, 'ring', b.x, b.y, Math.cos(a) * 1.25, Math.sin(a) * 1.25, { r: 5, hp: 1, life: 260 }); } ev(S, 'drum', b.x, b.y); } if (b.c <= 0) { b.st = 0; b.c = 80; } }
    else if (b.st === 3) { if (b.c === 40 && S.e.filter(e => soldier(e) && !e.dead).length < 4) for (const q of mad ? [-60, 0, 60] : [-40, 40]) make(S, 'par', clamp(b.x + q, l + 20, r - 20), b.y + 50, { on: false, wave: 1, drop: q < 0 && b.n % 2 ? 'T' : 0 }); if (b.c <= 0) { b.st = 0; b.c = 90; } }
  }
  if (b.t === 'squeeze') {
    b.x += (r - 34 - b.x) * .05; const home = b.x - 40;
    if (b.st === 0) { b.hx += (home - b.hx) * .12; b.hy += (b.gy - b.hy) * .1; if (b.c <= 0 && b.t0 > 100) { b.n++; b.st = b.n % 3 ? 1 : 4; b.high = b.n % 3 === 2; b.c = b.st === 4 ? 100 : mad ? 38 : 50; } }
    else if (b.st === 1) { b.hx += (b.x - 22 - b.hx) * .2; b.hy += (b.gy - (b.high ? 23 : 0) - b.hy) * .2; if (b.c <= 0) { b.st = 2; ev(S, 'wheeze', b.hx, b.hy - 20); } } // winds back, then lunges low (jump) or high (duck)
    else if (b.st === 2) { b.hx -= mad ? 4.6 : 3.8; if (b.hx < l + 26) { b.st = 3; b.c = 22; ev(S, 'stomp', b.hx, b.hy); } }
    else if (b.st === 3) { if (b.c <= 0) { b.hx += 2.6; if (b.hx >= home) { b.st = 0; b.c = mad ? 40 : 70; } } }
    else { b.hx += (home - b.hx) * .1; if (b.c % (mad ? 14 : 20) === 0 && b.c > 0) { const a = Math.PI + (rnd(S) - .2) * .9; foe(S, 'ring', b.hx - 10, b.hy - 40, Math.cos(a) * 1.7, Math.sin(a) * 1.7 - .8, { r: 5, hp: 1, g: 0 }); lob(S, 'stick', b.x - 10, b.y - 90, l + rnd(S) * S.W * .8, { T: 80, g: .1 }); ev(S, 'toot', b.x, b.y - 80); } if (b.c <= 0) { b.st = 0; b.c = 70; } }
    if (b.st > 0 && b.st < 4 && inBox(b.hx, b.hy - 18, 16, myBox(p))) hurtMe(S, 1);
    if (p.x > b.x - 30) p.x = b.x - 30;
  }
  if (b.t === 'organ') {
    b.x += (r - 50 - b.x) * .04; const mt = b.st === 2 ? 60 : 0; b.mx += (b.x - 20 - mt - b.mx) * .05; b.my = b.gy - 98 + Math.sin(b.t0 / 25) * 5 + (mt ? 12 : 0);
    if (b.st === 0 && b.c <= 0 && b.t0 > 110) { b.n++; b.st = 1 + b.n % 4; b.c = [0, 130, 110, 80, 70][b.st]; }
    else if (b.st === 1) { if (b.c % (mad ? 34 : 44) === 0) { foe(S, 'pillar', clamp(p.x + p.vx * 12, l + 12, r - 110), 0, 0, 0, { wait: 48, r: 0 }); if (mad) foe(S, 'pillar', l + 20 + rnd(S) * (S.W - 140), 0, 0, 0, { wait: 48, r: 0 }); ev(S, 'chord', b.x, 60); } if (b.c <= 0) { b.st = 0; b.c = 60; } }
    else if (b.st === 2) { if (b.c % (mad ? 20 : 30) === 0) { const a = Math.PI + (rnd(S) - .5) * 1.6; foe(S, 'ring', b.mx - 12, b.my - 24, Math.cos(a) * 1.4, Math.sin(a) * 1.4, { r: 5, hp: 1, home: 130, life: 280 }); ev(S, 'toot', b.mx, b.my); } if (b.c <= 0) { b.st = 0; b.c = 60; } }
    else if (b.st === 3) { if (b.c % 40 === 0) for (const y of [22, 9]) if (mad || y === (b.c / 40 % 2 ? 22 : 9)) { foe(S, 'note', b.x - 50 - (22 - y) * 3, b.y - y, -2.1, 0, { r: 4 }); ev(S, 'plink', b.x - 50, b.y - y); } if (b.c <= 0) { b.st = 0; b.c = 60; } }
    else if (b.st === 4) { if (b.c === 30 && S.e.filter(e => soldier(e) && !e.dead).length < 3) { make(S, 'drum', l - 14, undefined, { wave: 1, drop: b.n % 8 > 3 ? 'T' : 'I' }); if (mad) make(S, 'par', l + S.W * .4, 0, { on: false, wave: 1, drop: 'bomb' }); } if (b.c <= 0) { b.st = 0; b.c = 60; } }
    if (p.x > b.x - 56) p.x = b.x - 56;
  }
}

// ---------- camera, waves and pick-ups ----------
function flow(S) {
  const p = S.p; let max = S.l.w - S.W; const h = S.holds.find(h => !h.done); if (h) max = Math.min(max, h.x);
  if (!p.dead) S.cam = Math.max(S.cam, Math.min(max, p.x - S.W * .42)); S.cam = clamp(S.cam, 0, max);
  if (h && S.cam >= h.x - .5) {
    if (!h.on) { h.on = true; h.t = 0; S.lock = h; if (h.boss) { if (h.boss) bossIn(S); } else ev(S, 'hold', 0, 0); }
    if (h.boss) return; h.t++;
    const alive = S.e.some(e => e.wave && !e.dead && !e.gone);
    if (!h.q.length && !alive) { if (h.i >= h.waves.length) { h.done = true; S.lock = null; S.go = 150; ev(S, 'go', 0, 0); return; } h.q = h.waves[h.i++].split(' ').map((w, i) => ({ t: { b: 'bug', d: 'drum', c: 'cym', t: 'tub', p: 'par', k: 'pia', h: 'cop' }[w[0]], side: w[1], drop: w[2] === '+' ? 'bomb' : w[2], at: h.t + 20 + i * 34 })); }
    while (h.q.length && h.q[0].at <= h.t) { const q = h.q.shift(), left = q.side === '<', o = { wave: 1, dir: left ? 1 : -1, drop: q.drop }; if (q.t === 'par') make(S, 'par', S.cam + 40 + rnd(S) * (S.W - 80), -6, { ...o, on: false }); else if (q.t === 'cop') make(S, 'cop', left ? S.cam - 30 : S.cam + S.W + 30, 50, o); else make(S, q.t, left ? S.cam - 14 : S.cam + S.W + (q.t === 'pia' ? 30 : 14), undefined, o); }
  }
}
function items(S) {
  const p = S.p;
  for (const i of S.items) { i.vy += .15; const oy = i.y; i.y += i.vy; const f = floorAt(S, i.x, oy); if (i.y >= f) { i.y = f; i.vy = 0; } i.life--; if (i.x < S.cam + 12 && i.x > S.cam - 30) i.x = S.cam + 12; if (i.x > S.cam + S.W - 12 && i.life < 899) i.x = Math.min(i.x, Math.max(S.cam + S.W - 12, i.x - 1));
    if (!p.dead && Math.abs(i.x - p.x) < (p.car ? 28 : 14) && i.y > p.y - 40 && i.y < p.y + 14) { i.gone = 1; ev(S, 'get', i.x, i.y - 12, { k: i.k });
      if (i.k === 'bomb') p.bombs = Math.min(99, p.bombs + 10); else if (i.k === 'cake') { S.score += 500; if (S.easy && p.hp < 3) p.hp++; } else if (i.k === 'fix') { if (p.car) p.car.hp = 4; else S.score += 500; } else if (p.wep === i.k) p.ammo = Math.min(999, p.ammo + WEP[i.k].ammo); else { p.wep = i.k; p.ammo = WEP[i.k].ammo; } } }
  S.items = S.items.filter(i => !i.gone && i.life > 0 && i.x > S.cam - 40);
}
function step(S, k) {
  if (S.over) return; S.f++; if (S.go) S.go--; if (S.win) S.win++;
  player(S, k); bullets(S); for (const e of S.e.slice()) enemy(S, e);
  if (S.boss && !S.boss.gone) boss(S); shots(S); items(S); flow(S);
  S.e = S.e.filter(e => !e.gone && e.x > S.cam - 70 && e.y < H + 60);
}

// ---------- a simple computer player, for the tests and the title screen ----------
function bot(S) {
  const p = S.p, { L, R, U, D, J, F, B } = KEY; let k = 0; if (p.dead || S.win || p.inv > 120) return 0;
  const T = S.e.filter(e => !e.dead && !e.freed && e.t !== 'car' && e.t !== 'cap' && e.x > S.cam && e.x < S.cam + S.W), b = S.boss && !S.boss.dead && !S.boss.gone ? S.boss : null;
  const e = T.sort((a, c) => Math.abs(a.x - p.x) - Math.abs(c.x - p.x))[0]; let tx = null, ty = 0, big = false;
  if (b) { const q = parts(S)[0]; tx = q[0] + q[2] / 2; ty = q[1] + q[3] / 2; big = true; if (e && Math.abs(e.x - p.x) < 70) { tx = e.x; ty = e.y - 15; } } else if (e) { tx = e.x; ty = e.y - e.h / 2; big = e.hp > 8 || e.shield > 0; }
  const van = !p.car && S.e.find(e => e.t === 'car' && !e.cool && Math.abs(e.x - p.x) < 160 && e.x > S.cam);
  if (van && (!e || Math.abs(e.x - p.x) > 50)) k |= Math.abs(van.x - p.x) < 18 ? D : van.x > p.x ? R : L;
  else if (tx === null) k |= R; else {
    const d = tx - p.x, air = ty < p.y - 48; k |= F;
    if (air) { if (Math.abs(d) > (b ? 30 : 12)) k |= d > 0 ? R : L; else k |= U; if (b?.t === 'oompah' && Math.abs(d) < 44 && b.st === 2) k = F | (p.x > S.cam + S.W / 2 ? L : R); }
    else { if (Math.sign(d) !== p.dir) k |= d > 0 ? R : L; else if (Math.abs(d) > 130 || !b && Math.abs(d) > 22 && S.f % 90 < 40) k |= d > 0 ? R : L; }
    if (!b && S.f % 200 > 170 && p.on && !air) k |= J;
    if (big && S.f % 60 === 0 && Math.abs(d) < 130) k |= B;
  }
  for (const s of S.s) { if (s.k === 'pillar') { if (Math.abs(s.x - p.x) < 24) { k &= ~(L | R); k |= p.x < S.cam + 40 || p.x >= s.x ? R : L; } continue; } const rx = s.x - p.x, t = -rx / (s.vx - p.vx || .001); if (t > 0 && t < 15 && Math.abs(rx) < 50 && !s.g) { const y = s.y + s.vy * t; if (y > p.y - 32 && y < p.y + 4) { if (y < p.y - 19 && p.on) { k |= D; k &= ~(L | R | J); } else k |= J; } } if (s.g && Math.abs(rx) < 20 && s.vy > 0 && s.y > 60) { k &= ~(L | R | U); k |= rx > 0 ? L : R; } }
  if (b?.t === 'squeeze' && b.st === 2 && b.hx - p.x < 85 && b.hx > p.x) k = b.high ? D | F : J | F | (k & (L | R));
  if (k & R && p.on && (groundAt(S.l, p.x + 14) >= PIT || groundAt(S.l, p.x + 12) < p.y - 6)) k |= J; if (!p.on && p.vy < 0) k |= J;
  if (!p.on && S.p.y > 0 && groundAt(S.l, p.x + 10) >= PIT | groundAt(S.l, p.x) >= PIT) { k |= R; k &= ~L; }
  if (p.on && k & L && groundAt(S.l, p.x - 14) >= PIT) k &= ~L;
  if (p.car && k & D) k &= ~J;
  if (p.on && p.jh) k &= ~J; return k;
}
return { KEY, WEP, KIND, H, PIT, start, step, bot, groundAt, floorAt, parts, carryOn, soldier };
})();
if (typeof module !== 'undefined') module.exports = Sim;
