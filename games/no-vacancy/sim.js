// No Vacancy. The rules, without drawing, sound or sensors, so tests can run them in node.
// The player's eyes are at 0,0,0. Metres: x right, y up, -z ahead. An angle a is clockwise seen from above; the floor is at y = FLOOR.
const Sim = (() => {
const RAD = Math.PI / 180, TAU = Math.PI * 2, FLOOR = -1.35, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (a, d, y) => [Math.sin(a) * d, y, -Math.cos(a) * d], len = p => Math.hypot(...p), dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
// r: size of the target. y: height it lives at. low: comes out of a hole at floor level
const KIND = {
  crab: { name: 'Crab', hp: 1, r: .3, y: FLOOR + .26, low: 1, pts: 100 }, jelly: { name: 'Jellyfish', hp: 2, r: .36, y: .25, pts: 200 }, hermit: { name: 'Hermit crab', hp: 2, r: .36, y: FLOOR + .36, low: 1, pts: 250 },
  gull: { name: 'Seagull', hp: 1, r: .32, y: .75, pts: 200 }, puffer: { name: 'Pufferfish', hp: 3, r: .34, y: -.1, pts: 250 }, boss: { name: 'Tour guide', hp: 40, r: .72, y: .05, pts: 3000 } };
const GUN = {
  bell: { name: 'Front desk', mag: 12, gap: .1, slow: 1.1 }, popper: { name: 'Party popper', mag: 3, gap: .42, slow: 1.2 }, hose: { name: 'Garden hose', mag: 45, gap: .1, slow: 1.5 } };
const CHARGE = .45, LOW = -.82; // seconds to charge a shot; how far down to tip the phone (as aim y) to reload
// a wave is a list of [kind, how many, least and most degrees from where you are looking]
const F = [0, 25], S = [45, 100], B = [110, 180];
const LEVELS = [
  { name: 'Walk-ins', meet: 'crab', guns: ['bell'], pace: .85, tip: 'Crabs on holiday are breaking through your walls. Point the phone at one and tap to check it out.', waves: [[['crab', 1, ...F]], [['crab', 2, ...F]], [['crab', 1, 40, 60], ['crab', 1, 40, 60]], [['crab', 3, ...S]], [['crab', 2, ...S], ['crab', 2, ...S]]] },
  { name: 'Room service', meet: 'jelly', guns: ['bell'], pace: .9, tip: 'Jellyfish throw ice cream. You can shoot that out of the air.', waves: [[['jelly', 1, ...F]], [['crab', 2, ...S]], [['jelly', 1, ...S], ['jelly', 1, ...F]], [['crab', 3, ...S], ['jelly', 1, ...S]], [['jelly', 2, ...B], ['crab', 1, ...F]]] },
  { name: 'Heavy luggage', meet: 'hermit', guns: ['bell'], pace: .95, tip: 'Taps bounce off a shut suitcase. Keep your thumb down to charge, aim, then let go.', waves: [[['hermit', 1, ...F]], [['hermit', 1, ...S], ['crab', 2, ...F]], [['jelly', 2, ...S]], [['hermit', 2, ...S], ['crab', 2, ...S]], [['hermit', 1, ...B], ['jelly', 1, ...S], ['crab', 2, ...S]]] },
  { name: 'Party of twelve', meet: 'crab', got: 'popper', guns: ['bell', 'popper'], pace: 1.05, tip: 'New: the party popper. It clears a crowd, but only close up. The button on the left swaps.', waves: [[['crab', 4, ...F]], [['crab', 4, ...S]], [['crab', 3, ...S], ['crab', 3, ...S]], [['hermit', 1, ...F], ['crab', 4, ...S]], [['crab', 4, ...B], ['crab', 4, ...S], ['jelly', 1, ...F]]] },
  { name: 'Bird strike', meet: 'gull', guns: ['bell', 'popper'], pace: 1, tip: 'Seagulls circle above you, scream, then dive. Look up.', waves: [[['gull', 1, ...F]], [['gull', 2, ...S]], [['crab', 3, ...S], ['gull', 1, ...S]], [['jelly', 2, ...S], ['gull', 1, ...B]], [['gull', 3, ...S], ['crab', 3, ...B]]] },
  { name: 'All you can eat', meet: 'puffer', guns: ['bell', 'popper'], pace: 1, tip: 'A pufferfish swells when you hit it, then bursts and takes its neighbours with it.', waves: [[['puffer', 1, ...F]], [['puffer', 1, ...F], ['crab', 4, 0, 10]], [['puffer', 2, ...S], ['gull', 1, ...S]], [['hermit', 2, ...S], ['puffer', 1, ...S]], [['puffer', 2, ...B], ['crab', 4, ...S], ['jelly', 1, ...S]]] },
  { name: 'Coach trip', meet: 'crab', got: 'hose', guns: ['bell', 'popper', 'hose'], pace: 1, tip: 'New: the garden hose. Keep your thumb down and it keeps spraying.', waves: [[['crab', 6, ...F]], [['gull', 3, ...S]], [['crab', 5, ...S], ['jelly', 2, ...S]], [['puffer', 2, ...S], ['crab', 5, ...B]], [['hermit', 2, ...S], ['gull', 2, ...S], ['crab', 4, ...S]]] },
  { name: 'Double booked', meet: 'hermit', guns: ['bell', 'popper', 'hose'], pace: 1.1, tip: 'Everyone has booked the same week. Listen for who is behind you.', waves: [[['jelly', 2, ...S], ['crab', 3, ...F]], [['gull', 3, ...B]], [['hermit', 3, ...S], ['crab', 3, ...S]], [['puffer', 2, ...S], ['jelly', 2, ...B]], [['gull', 2, ...S], ['crab', 5, ...S], ['hermit', 2, ...B]], [['puffer', 2, ...S], ['jelly', 2, ...S], ['crab', 4, ...B]]] },
  { name: 'The tour guide', meet: 'boss', guns: ['bell', 'popper', 'hose'], pace: 1.1, tip: 'She hides behind her parasol. A charged shot knocks it away.', waves: [[['crab', 3, ...F]], [['boss', 1, ...F]]] },
];
const ENDLESS = { name: 'High season', meet: 'gull', endless: true, guns: ['bell', 'popper', 'hose'], pace: 1, tip: 'They keep coming. How many waves can you clear? Every fifth one gives you a key back.' };
function wild(n) { if (n % 8 === 0) return [['boss', 1, ...F]]; const pool = ['crab', 'crab', 'jelly', 'gull', 'hermit', 'puffer'].slice(0, Math.min(6, 2 + n)), w = []; let left = 2 + n * .9; while (left > 0 && w.length < 4) { const k = pool[Math.random() * pool.length | 0], c = k === 'crab' ? Math.min(6, 1 + Math.ceil(rnd(.4, 1) * left)) : Math.min(3, Math.ceil(left / 5)); w.push([k, c, ...(w.length ? (n > 3 && Math.random() < .35 ? B : S) : F)]); left -= c * (k === 'crab' ? 1 : 2); } return w; }

let ids = 1;
function make(N, { sofa = false } = {}) { return { N, sofa, t: 0, wave: -1, waitT: .8, waveT: 0, queue: [], holes: [], list: [], shots: [], keys: 5, score: 0, combo: 0, comboT: 0, fired: 0, hits: 0, out: 0, gun: 'bell', ammo: Object.fromEntries(N.guns.map(g => [g, GUN[g].mag])), load: 0, tipped: false, cool: 0, hold: -1, safe: 0, lock: null, spun: 0, yaw: 0, over: false, won: false, ev: [], side: Math.random() < .5 ? 1 : -1 }; }
const pos = e => e.p, waves = G => G.N.endless ? wild(G.wave + 1) : G.N.waves[G.wave];
const pace = G => G.N.pace + (G.N.endless ? Math.min(.6, G.wave * .035) : 0);
// where a hole opens, seen from where you look now; it picks the side that unwinds you, so nobody gets dizzy
function place(G, lo, hi) { let off = rnd(lo, hi) * RAD, s = G.side; if (lo > 25 && Math.abs(G.spun) > 2.6) s = -Math.sign(G.spun); else G.side *= -1; let a = G.yaw + off * s; if (G.sofa) a = clamp(wrap(a), -48 * RAD, 48 * RAD); for (let i = 0; i < 8 && G.holes.some(h => Math.abs(wrap(h.a - a)) < .36); i++) a += (G.sofa ? (a > 0 ? -1 : 1) : s) * .24; return wrap(a); }
function hole(G, k, n, lo, hi) { const K = KIND[k], h = { id: ids++, a: place(G, lo, hi), y: k === 'boss' ? .1 : K.low ? FLOOR + .62 : rnd(-.05, .5), d: 4.4, r: k === 'boss' ? 1.25 : .72, k, left: n, t: 0, next: 1, open: 0, st: 'open' }; h.p = at(h.a, h.d, h.y); G.holes.push(h); G.ev.push(['hole', h]); return h; }
function spawn(G, k, h) { const K = KIND[k], e = { id: ids++, k, hp: K.hp, max: K.hp, r: K.r, a: h.a, a0: h.a, d: h.d - .2, y: h.y, y0: K.y + (K.low ? 0 : rnd(-.2, .25)), t: 0, st: 'in', T: 0, ph: rnd(0, TAU), dir: Math.random() < .5 ? -1 : 1, cool: rnd(1.4, 2.6), hurt: 0, home: h, open: k !== 'hermit', shield: k === 'boss' }; e.p = at(e.a, e.d, e.y); G.list.push(e); G.ev.push(['in', e]); return e; }
function strike(G, e, why) { if (G.safe > 0 || G.over) return; G.safe = 1.1; G.keys--; G.combo = 0; G.ev.push(['hurt', e, why]); if (G.keys <= 0) { G.over = true; G.hold = -1; G.ev.push(['lost', e]); } }
function leave(G, e) { e.st = 'gone'; }
function toss(G, e, off = 0) { const p = [...e.p]; G.shots.push({ id: ids++, from: p, p, t: 0, T: 2.1 / pace(G) * (.85 + len(p) * .05), off, r: .2, hp: 1, by: e }); G.ev.push(['toss', e]); }
function hurt(G, e, dmg, heavy) { if (e.st === 'gone' || e.st === 'out') return false; if (e.by) { e.hp = 0; G.score += 25; G.ev.push(['shotdown', e]); return true; }
  if (e.k === 'hermit' && !e.open && !heavy) { G.ev.push(['clonk', e]); return true; }
  if (e.k === 'boss' && (e.st === 'dive' || e.st === 'in')) return false;
  if (e.k === 'boss' && e.shield) { if (heavy) { e.shield = false; e.shT = 5.5; G.ev.push(['unshield', e]); } else { G.ev.push(['clonk', e]); return true; } }
  e.hp -= dmg; e.hurt = 1; if (e.k === 'puffer') e.r = .34 + .07 * (e.max - Math.max(0, e.hp)); if (e.hp > 0) { G.ev.push(['hit', e]); return true; }
  e.st = 'gone'; G.out++; G.combo++; G.comboT = 3.2; const pts = KIND[e.k].pts * Math.min(5, 1 + Math.floor(G.combo / 4)); G.score += pts; G.ev.push(['out', e, pts]);
  if (e.k === 'puffer') { G.ev.push(['burst', e]); for (const o of [...G.list, ...G.shots]) if (o !== e && o.st !== 'gone' && Math.hypot(o.p[0] - e.p[0], o.p[1] - e.p[1], o.p[2] - e.p[2]) < 1.5) hurt(G, o, 3, true); }
  if (e.k === 'boss') { for (const o of G.list) if (o !== e && o.st !== 'gone') hurt(G, o, 9, true); G.shots.length = 0; } return true; }
// how far off the crosshair a target is, in radians; under 0 means the crosshair is on it
function off(aim, o) { const d = len(o.p) || 1, c = (aim[0] * o.p[0] + aim[1] * o.p[1] + aim[2] * o.p[2]) / d; return Math.acos(clamp(c, -1, 1)) - Math.asin(Math.min(.9, o.r / d)); }
const alive = G => [...G.shots.filter(s => s.hp > 0), ...G.list.filter(e => e.st !== 'gone' && !(e.k === 'boss' && e.st === 'dive'))];
function target(G, aim, slack) { let b = null, m = slack; for (const o of alive(G)) { const q = off(aim, o) + (o.by ? -.01 : 0); if (q < m) { m = q; b = o; } } return b; }
function shoot(G, aim, big) { const g = G.gun, W = GUN[g]; if (G.over || G.cool > 0) return false; if (G.load > 0) { return false; } if (G.ammo[g] <= 0) { G.ev.push(['dry']); reload(G); return false; }
  G.cool = W.gap; G.fired++; let hit = [];
  if (g === 'bell') { G.ammo.bell -= big ? Math.min(3, G.ammo.bell) : 1; if (big) hit = alive(G).filter(o => off(aim, o) < .06); else { const o = target(G, aim, .035); if (o) hit = [o]; } }
  else if (g === 'hose') { G.ammo.hose--; const o = target(G, aim, .045); if (o) hit = [o]; } else { G.ammo.popper--; hit = alive(G).filter(o => off(aim, o) < .15); }
  G.ev.push(['shot', g, big, hit.map(o => [...o.p])]); let ok = false; for (const o of hit) { const d = len(o.p); if (hurt(G, o, g === 'hose' ? .5 : big ? 4 : g === 'popper' ? (d < 2.7 ? 3 : d < 3.7 ? 2 : 1) : 1, big && g === 'bell')) ok = true; } if (ok) G.hits++; else if (g !== 'hose') G.combo = 0;
  if (G.ammo[g] <= 0) reload(G); return true; }
function reload(G, quick) { const g = G.gun; if (G.ammo[g] >= GUN[g].mag || (G.load > 0 && !quick)) return; G.load = quick ? Math.min(G.load || 9, .3) : GUN[g].slow; G.ev.push(['load', quick]); }
function press(G, aim) { if (G.over || G.hold >= 0) return; G.hold = 0; if (G.gun === 'hose') shoot(G, aim); }
function release(G, aim) { if (G.hold < 0) return; const h = G.hold; G.hold = -1; if (G.gun !== 'hose') shoot(G, aim, G.gun === 'bell' && h >= CHARGE); }
function swap(G, g) { const l = G.N.guns; if (l.length < 2 || G.over) return; G.gun = g || l[(l.indexOf(G.gun) + 1) % l.length]; G.load = 0; G.hold = -1; G.cool = .15; if (G.ammo[G.gun] <= 0) reload(G); G.ev.push(['swap', G.gun]); }

function step(G, aim, dt) { G.t += dt; const P = pace(G);
  if (Math.hypot(aim[0], aim[2]) > .3) { const y = Math.atan2(aim[0], -aim[2]); G.spun += wrap(y - G.yaw); G.yaw = y; }
  G.cool -= dt; G.safe -= dt; if ((G.comboT -= dt) < 0) G.combo = 0;
  if (!G.over) { const down = aim[1] < LOW; if (down && !G.tipped) reload(G, true); G.tipped = down; if (G.load > 0 && (G.load -= dt) <= 0) { G.ammo[G.gun] = GUN[G.gun].mag; G.ev.push(['loaded']); }
    if (G.hold >= 0) { const h = G.hold; G.hold += dt; if (G.gun === 'hose') shoot(G, aim); else if (G.gun === 'bell' && h < CHARGE && G.hold >= CHARGE) G.ev.push(['charged']); }
    const o = target(G, aim, .02), id = o ? o.id : 0; if (id !== G.lock) { G.lock = id; if (id) G.ev.push(['lock', o]); }
    // waves
    G.waveT += dt; for (const q of G.queue) if (!q.done && (q.t -= dt) <= 0) { q.done = 1; hole(G, ...q.g); } G.queue = G.queue.filter(q => !q.done); const busy = G.queue.length || G.holes.some(h => h.left) || G.list.some(e => e.st !== 'gone');
    if (!busy && (G.waitT -= dt) <= 0 || busy && G.waveT > 17 && G.wave + 1 < (G.N.endless ? 1e9 : G.N.waves.length) && !G.list.some(e => e.k === 'boss') && G.N.waves?.[G.wave + 1]?.[0][0] !== 'boss') { G.wave++; G.waveT = 0; G.waitT = 1; if (!G.N.endless && G.wave >= G.N.waves.length) { G.over = G.won = true; G.hold = -1; G.ev.push(['won']); } else { if (G.N.endless && G.wave && G.wave % 5 === 0 && G.keys < 5) { G.keys++; G.ev.push(['key']); } G.queue.push(...waves(G).map((g, i) => ({ t: i * 1.5, g }))); G.ev.push(['wave', G.wave]); } } }
  for (const h of G.holes) { h.t += dt; if (h.st === 'open') { h.open = Math.min(1, h.open + dt * 1.6); if (h.left && h.t > h.next && !G.over) { h.left--; h.next = h.t + .85 / P; h.last = h.t; spawn(G, h.k, h); } if (!h.left && h.t > h.last + 1.3 && !h.keep) { h.st = 'shut'; G.ev.push(['shut', h]); } } else h.open -= dt * 2; } G.holes = G.holes.filter(h => h.open > 0 || h.st === 'open');
  for (const e of G.list) if (e.st !== 'gone') move(G, e, dt, P); G.list = G.list.filter(e => e.st !== 'gone');
  for (const s of G.shots) { if (s.hp <= 0) continue; s.t += dt / s.T; const u = s.t, q = 1 - u; s.p = [s.from[0] * q + Math.cos(G.yaw) * s.off * u * q, s.from[1] * q + u * q * 1.7, s.from[2] * q + Math.sin(G.yaw) * s.off * u * q]; if (u > .93) { s.hp = 0; if (!G.over) strike(G, s.by, 'splat'); } } G.shots = G.shots.filter(s => s.hp > 0);
}
function move(G, e, dt, P) { e.t += dt; e.T += dt; e.hurt = Math.max(0, e.hurt - dt * 4); const K = KIND[e.k], go = s => { e.st = s; e.T = 0; }, stop = G.over ? 0 : 1;
  if (e.st === 'in') { const u = Math.min(1, e.T / .6); e.d = e.home.d - .2 - u * .7; e.y = e.home.y + (e.y0 - e.home.y) * u * u; if (u >= 1) { go('go'); e.a0 = e.a; } }
  else if (e.k === 'crab') { if (e.st === 'go') { e.d -= .72 * P * dt * stop; e.a = e.a0 + Math.sin(e.t * 1.5 + e.ph) * .22 - Math.sin(.9 + e.ph) * .22 * Math.max(0, 1 - e.T); if (e.d < 1.35) { go('wind'); G.ev.push(['warn', e]); } } else if (e.T > .85 / P && stop) { strike(G, e, 'pinch'); go('gone'); } }
  else if (e.k === 'jelly') { e.d += (3.1 - e.d) * dt * .8; e.a = e.a0 + Math.sin(e.t * .5 + e.ph) * .3 - Math.sin(e.ph + .3) * .3 * Math.max(0, 1 - e.T); e.y = e.y0 + Math.sin(e.t * 1.5) * .18; if (e.st === 'go' && (e.cool -= dt * P) < 0 && stop) { go('wind'); G.ev.push(['warn', e]); e.ph -= 0; } else if (e.st === 'wind' && e.T > .6) { toss(G, e); e.cool = rnd(3, 4.4); e.st = 'go'; e.T = 1; } }
  else if (e.k === 'hermit') { if (e.d > 2.7) e.d -= .5 * P * dt; if (e.st === 'go') { e.open = false; if (e.T > 1.9 / P && stop) { go('wind'); e.open = true; e.done = false; G.ev.push(['warn', e]); } } else { if (e.T > .75 && !e.done) { e.done = true; toss(G, e); } if (e.T > 1.35) go('go'); } }
  else if (e.k === 'gull') { if (e.st === 'go') { e.d += (3.2 - e.d) * dt * 2; e.a += e.dir * .75 * dt; if (Math.abs(wrap(e.a - e.a0)) > .75) e.dir = -Math.sign(wrap(e.a - e.a0)); if (G.sofa && Math.abs(wrap(e.a)) > .8) e.dir = -Math.sign(wrap(e.a)); e.y = e.y0 + Math.sin(e.t * 2) * .15; if (e.T > 2.4 + e.ph * .35 && stop) { go('dive'); e.from = [e.d, e.y]; G.ev.push(['warn', e]); } } else { const u = Math.min(1, e.T / (1.5 / P)), w = u * u; e.d = e.from[0] + (.7 - e.from[0]) * w; e.y = e.from[1] * (1 - w) + Math.sin(u * Math.PI) * .25; if (u >= 1) { strike(G, e, 'peck'); go('gone'); } } }
  else if (e.k === 'puffer') { e.d -= .43 * P * dt * stop; e.y = e.y0 + Math.sin(e.t * 1.8) * .12; if (e.st === 'go' && e.d < 1.6) { go('wind'); G.ev.push(['warn', e]); } if (e.d < 1.05) { strike(G, e, 'burst'); G.ev.push(['burst', e]); go('gone'); } }
  else if (e.k === 'boss') { const h = e.home; h.keep = true; if (!e.shield && (e.shT -= dt) < 0) { e.shield = true; G.ev.push(['shield', e]); } if (e.st === 'go' && stop) { e.y = e.y0 + Math.sin(e.t * 1.3) * .1; e.a = e.a0 + Math.sin(e.t * .7) * .13;
      if ((e.cool -= dt) < 0) { e.cool = 4.3 - (e.hp < e.max / 2 ? .9 : 0); G.ev.push(['warn', e]); e.volley = e.hp < e.max / 2 ? 4 : 3; e.vt = .7; } if (e.volley && (e.vt -= dt) < 0) { e.vt = .5; toss(G, e, [0, 1.6, -1.6, .8][--e.volley]); }
      if (e.T > 11) { go('dive'); e.volley = 0; G.ev.push(['dive', e]); } }
    else if (e.st === 'dive') { e.d = Math.min(h.d + .8, e.d + dt * 1.8); if (e.T > 1.1) { h.keep = false; h.last = -9; const n = hole(G, 'boss', 0, 50, 115); n.keep = true; n.last = 1e9; e.home = n; e.a = n.a; go('move'); if (e.hp < e.max * .7) { hole(G, 'crab', 2, 25, 60); } } }
    else if (e.st === 'move') { if (e.T > 1) { go('in'); e.shield = true; } } }
  e.p = at(e.a, e.d, e.y); }
return { RAD, TAU, FLOOR, KIND, GUN, CHARGE, LEVELS, ENDLESS, wrap, clamp, rnd, at, len, dirOf, make, step, press, release, swap, reload, target, off, spawn, hole, hurt, alive };
})();
if (typeof module !== 'undefined') module.exports = Sim;
