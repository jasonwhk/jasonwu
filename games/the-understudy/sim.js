// The Understudy: the rules. No drawing here, so the tests can run it in Node. One tile is one unit; angles are radians, y points down.
// The state S is plain data (it can be saved as JSON at any moment); L is the fixed level made from levels.js by load().
const Sim = (() => {
const TAU = Math.PI * 2, hyp = Math.hypot, DIR = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 };
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
// What each square of a map is. Capitals and digits are named spots on open floor.
const SOLID = '#htcsbwgkvomerp~% =iyd', OPAQUE = '#hko i';
// Who cares about what: g guards give chase, s staff mind trespassers, c the public only minds a crime
const ROLES = { una: ['Yourself', 'c'], guest: ['Guest', 'c'], guard: ['Guard', 'g'], waiter: ['Waiter', 's'], gardener: ['Gardener', 's'], bellhop: ['Bellhop', 's'], chef: ['Chef', 's'], sailor: ['Sailor', 's'], officer: ['Officer', 'g'], stoker: ['Stoker', 's'], stagehand: ['Stagehand', 's'], actor: ['Actor', 's'], usher: ['Usher', 'g'], target: ['Target', 'c'] };
const NOWEAR = 'guest target una';
const ITEMS = { poison: 'Weedkiller', spanner: 'Spanner', key: 'Key', heavy: 'Candlestick' };
const NOISE = { coin: 5.5, heavy: 5, radio: 8 };

function load(D) {
  const h = D.map.length, w = Math.max(...D.map.map(r => r.length)), L = { D, w, h, solid: [], opaque: [], zone: [], doors: [], pt: {}, g: [] };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = D.map[y][x] || ' ', i = y * w + x; L.g[i] = c;
    if (/[A-Z0-9]/.test(c)) { if (L.pt[c]) throw Error(D.name + ': spot used twice ' + c); L.pt[c] = [x + .5, y + .5]; }
    L.solid[i] = SOLID.includes(c) ? 1 : 0; L.opaque[i] = OPAQUE.includes(c) ? 1 : 0; if (c === '+' || c === 'x') L.doors.push({ x, y, i, lock: c === 'x' });
    L.zone[i] = -1; D.zones.forEach((z, k) => { const [a, b, W, H] = z.r; if (x >= a && x < a + W && y >= b && y < b + H) L.zone[i] = k; }); }
  L.door = {}; L.doors.forEach((d, k) => L.door[d.i] = k);
  return L; }
const SOLIDOBJ = 'crate rack sip rope rig radio lure';
const route = (L, s) => s.map(t => { const [a, say] = t.split('|'), [p, sec, dir, alone] = a.trim().split(/\s+/); if (!L.pt[p]) throw Error(L.D.name + ': no spot ' + p); return { p, x: L.pt[p][0], y: L.pt[p][1], s: +sec, d: dir in DIR ? DIR[dir] : null, alone: !!alone, say: say && say.trim() }; });
function start(L, o = {}) {
  const D = L.D, [x, y] = L.pt[D.start], S = { id: D.id, t: 0, easy: !!o.easy, seed: o.seed || 7, p: { x, y, d: -Math.PI / 2, v: 0, fit: 'una', act: null, drag: -1, hide: -1, blend: -1, bad: 0, held: 0, heavy: 0, walk: 0 }, inv: {}, wanted: {}, n: [], o: [], fly: [], open: L.doors.map(() => 0), hunts: 0, hot: 0, last: null, found: 0, kos: 0, swaps: 0, ends: [], over: null, ev: [], seen: 0 };
  D.npc.forEach((q, i) => { const r = route(L, q.r); S.n.push({ i, id: q.id || q.role + i, role: q.role, name: q.name || ROLES[q.role][0], kind: ROLES[q.role][1], tgt: q.role === 'target', sharp: q.sharp || '', follow: q.follow || null, safe: q.safe || null, look: q.look || 0, x: r[0].x, y: r[0].y, d: r[0].d ?? 1.5, st: 'route', wp: 0, wait: 0, path: null, sus: 0, why: '', hear: 0, v: 0, walk: 0, say: null, t: 0 }); });
  D.obj.forEach((q, i) => { const p = L.pt[q.at]; if (!p) throw Error(D.name + ': no spot ' + q.at); S.o.push({ i, on: 0, cd: 0, has: [], ...q, x: p[0], y: p[1] }); });
  for (const n of S.n) if (blocked(S, L, at(L, n.x, n.y), 'n')) { const q = path(S, L, x, y, n.x, n.y); if (q?.length) [n.x, n.y] = q.at(-1); }
  return S; }

const at = (L, x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h ? -1 : (y | 0) * L.w + (x | 0);
const objSolid = (S, L) => { if (L.os !== S.o.length || L.oid !== S.id) { L.block = {}; for (const o of S.o) if (!o.loose && SOLIDOBJ.includes(o.t)) L.block[at(L, o.x, o.y)] = 1; L.os = S.o.length; L.oid = S.id; } return L.block; };
const locked = (S, L, i, who) => { const k = L.door[i]; if (k === undefined || !L.doors[k].lock || who !== 'p') return false; return !S.inv.key && !(L.D.keyed || 'guard').split(' ').includes(S.p.fit); };
const blocked = (S, L, i, who) => i < 0 || L.solid[i] || objSolid(S, L)[i] || locked(S, L, i, who);
function clear(S, L, x0, y0, x1, y1) { const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / .16); for (let k = 1; k < n; k++) { const i = at(L, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n); if (i < 0 || L.opaque[i]) return false; const dd = L.door[i]; if (dd !== undefined && !S.open[dd]) return false; } return true; }
const RANGE = n => n.tgt ? 5 : n.kind === 'g' ? 7 : 6;
function sees(S, L, n, x, y, r = RANGE(n)) { const d = hyp(x - n.x, y - n.y); if (d > r) return false; if (d > .3 && Math.abs(turn(n.d, Math.atan2(y - n.y, x - n.x))) > (d < 1.1 ? 1.15 : .82)) return false; return clear(S, L, n.x, n.y, x, y); }
const awake = n => n.st !== 'ko' && n.st !== 'dead';
const zoneOf = (S, L, x = S.p.x, y = S.p.y) => L.D.zones[L.zone[at(L, x, y)]] || null;
const allowed = (z, fit) => !z || z.ok === '*' || z.ok.split(' ').includes(fit);
const trespass = (S, L) => !allowed(zoneOf(S, L), S.p.fit);
// How strongly this person objects to what they would see right now, and why
function offence(S, L, n) { const p = S.p; if (p.hide >= 0) return [0, ''];
  if (p.act?.bad || p.bad > 0) return [2.4, 'crime']; if (p.drag >= 0) return [2, 'crime'];
  if (p.blend >= 0) return [0, ''];
  if (S.wanted[p.fit] && n.kind !== 'c') return [n.kind === 'g' ? 1.7 : .8, 'wanted'];
  if (n.kind !== 'c' && trespass(S, L)) return [n.kind === 'g' ? .75 : .5, 'place'];
  if (n.sharp.split(' ').includes(p.fit)) return [.5, 'face'];
  return [0, '']; }

// ---------- finding the way ----------
function path(S, L, x0, y0, x1, y1, who = 'n') { const a = at(L, x0, y0); let b = at(L, x1, y1); if (a < 0 || b < 0) return null; const W = L.w;
  if (blocked(S, L, b, who)) { let best = 1e9, bb = -1; for (const s of [1, -1, W, -W, W + 1, W - 1, -W - 1, -W + 1]) { const i = b + s; if (!blocked(S, L, i, who)) { const d = hyp((i % W) + .5 - x0, (i / W | 0) + .5 - y0); if (d < best) { best = d; bb = i; } } } if (bb < 0) return null; b = bb; }
  if (a === b) return [[(b % W) + .5, (b / W | 0) + .5]];
  const from = new Int32Array(W * L.h).fill(-1), q = [b]; from[b] = b;
  for (let k = 0; k < q.length; k++) { const c = q[k]; if (c === a) break; const f = s => c + s === a || !blocked(S, L, c + s, who);
    for (const s of [1, -1, W, -W]) if (f(s) && from[c + s] < 0) { from[c + s] = c; q.push(c + s); }
    for (const [u, v] of [[1, W], [1, -W], [-1, W], [-1, -W]]) { const i = c + u + v; if (f(u) && f(v) && f(u + v) && from[i] < 0) { from[i] = c; q.push(i); } } }
  if (from[a] < 0) return null; const out = []; let c = a; while (c !== b) { c = from[c]; out.push([(c % W) + .5, (c / W | 0) + .5]); } return out; }
const rnd = S => (S.seed = (S.seed * 16807) % 2147483647) / 2147483647;
const say = (S, n, s, big) => { n.say = { s, t: 2.6 }; S.ev.push({ t: 'say', i: n.i, big }); };
const pick = (S, a) => a[rnd(S) * a.length | 0];
const LINES = { place: ['You shouldn’t be in here.', 'Staff only!', 'Lost, are we?'], wanted: ['Hang on, that outfit…', 'I know that costume.'], face: ['I don’t know your face.', 'You’re not one of mine.', 'Who hired you?'], crime: ['What on earth?', 'Hey!', 'Stop that!'], noise: ['What was that?', 'Hello?', 'Who’s there?'], coin: ['Ooh, a coin.', 'Did something drop?'], hunt: ['Stop right there!', 'Seize them!', 'Impostor!'], lost: ['Lost them.', 'Must have been nothing.', 'Back to it.'], body: ['Somebody’s down!', 'Help! Over here!'], acc: ['What a dreadful accident!', 'Nobody touch anything.'], wake: ['Where are my trousers?', 'Ow. My head.'], radio: ['Who put that on?'] };

function walk(S, L, n, sp, dt) { if (!n.path || !n.path.length) { n.v = 0; return true; } let left = sp * dt; n.v = sp; n.walk += left;
  while (left > 0 && n.path.length) { const [x, y] = n.path[0], d = hyp(x - n.x, y - n.y); if (d > .01) n.want = Math.atan2(y - n.y, x - n.x); if (d <= left) { n.x = x; n.y = y; left -= d; n.path.shift(); } else { n.x += (x - n.x) / d * left; n.y += (y - n.y) / d * left; left = 0; } }
  if (n.want !== undefined) n.d += turn(n.d, n.want) * Math.min(1, dt * 9); return !n.path.length; }
const go = (S, L, n, x, y) => { n.path = path(S, L, n.x, n.y, x, y) || []; n.gx = x; n.gy = y; };
function probe(S, L, n, x, y, line) { if (!awake(n) || n.st === 'hunt' || n.st === 'tell') return; n.st = 'probe'; n.t = 0; n.want = Math.atan2(y - n.y, x - n.x); n.pause = .55; go(S, L, n, x, y); if (line) say(S, n, line); }
function noise(S, L, x, y, r, line, many = 1) { const a = S.n.filter(n => awake(n) && n.st !== 'hunt' && n.st !== 'tell' && n.st !== 'sick' && hyp(n.x - x, n.y - y) < r).map(n => [n, (path(S, L, n.x, n.y, x, y) || { length: 99 }).length]).filter(q => q[1] < r * 1.9).sort((a, b) => a[1] - b[1]).slice(0, many); for (const [n] of a) probe(S, L, n, x, y, line); return a.length; }
function hunt(S, L, x, y, n) { if (!S.hot) { S.hunts++; S.ev.push({ t: 'hunt', by: n?.id, why: n?.why }); } S.hot = 1; S.last = [x, y]; S.wanted[S.p.fit] = 1; if (n && n.st !== 'hunt') { n.st = 'hunt'; n.t = 0; n.lost = 0; n.path = null; say(S, n, pick(S, LINES.hunt), 1); }
  for (const g of S.n) { if (!awake(g)) continue; if (g.kind === 'g' && g.st !== 'hunt' && hyp(g.x - x, g.y - y) < 9) { g.st = 'hunt'; g.t = 0; g.lost = 0; g.path = null; } if (g.tgt && g.safe && g.st !== 'safe' && g.st !== 'sick' && hyp(g.x - x, g.y - y) < 14) { g.st = 'safe'; g.t = 0; go(S, L, g, ...L.pt[g.safe]); say(S, g, 'Guards! Do something!'); } } }
function tell(S, L, n, x, y) { const g = S.n.filter(m => m.kind === 'g' && awake(m)).sort((a, b) => hyp(a.x - n.x, a.y - n.y) - hyp(b.x - n.x, b.y - n.y))[0]; if (!g) return; n.st = 'tell'; n.t = 0; n.to = g.i; n.about = [x, y]; n.path = null; }
function finish(S, L, n, end) { if (n.st === 'dead') return; const acc = end !== 'quiet'; n.st = 'dead'; n.acc = acc; n.v = 0; n.path = null; n.say = null; S.ends.push({ who: n.id, end }); S.ev.push({ t: 'end', i: n.i, end }); if (S.p.act?.i === n.i && S.p.act.k === 'take') S.p.act = null; }

// ---------- what the player can do from here ----------
function acts(S, L) { const p = S.p, out = [], near = (o, r = 1.6) => hyp(o.x - p.x, o.y - p.y) < r, add = (k, i, label, dur, bad, pr) => out.push({ k, i, label, dur, bad: !!bad, pr });
  if (p.hide >= 0) return [{ k: 'out', i: p.hide, label: 'Step out', dur: 0, pr: 1 }]; if (p.blend >= 0) return [{ k: 'unblend', i: p.blend, label: 'Stop', dur: 0, pr: 1 }];
  for (const o of S.o) { if (!near(o)) continue;
    if (o.t === 'crate') { if (p.drag >= 0) { if (o.has.length < 2) add('stow', o.i, 'Hide the body', .5, 1, 12); } else if (o.has.length < 2) add('hide', o.i, 'Hide inside', .25, 0, 2); }
    if (p.drag >= 0) continue;
    if (o.t === 'rack' && !o.on && o.fit !== p.fit) add('rack', o.i, o.fit === 'una' ? 'Your own coat' : 'Dress as ' + ROLES[o.fit][0].toLowerCase(), .9, 0, 6);
    if (o.t === 'item' && !o.on && near(o, 1.1)) add('item', o.i, 'Take ' + (o.name || ITEMS[o.it]).toLowerCase(), .15, 0, 9);
    if (o.t === 'sip' && !o.on && S.inv[o.need]) add('arm', o.i, o.label, .9, 1, 8);
    if (o.t === 'rig' && !o.on && (!o.need || S.inv[o.need])) add('arm', o.i, o.label, 1.3, 1, 8);
    if (o.t === 'rope' && !o.on) add('rope', o.i, o.label, .3, 1, 8);
    if (o.t === 'radio' && !o.on) add('radio', o.i, o.label || 'Turn on the wireless', .3, 0, 4);
    if (o.t === 'lure' && o.cd <= 0 && (!o.fits || o.fits.split(' ').includes(p.fit))) add('lure', o.i, o.label, .5, 0, 5);
    if (o.t === 'blend' && near(o, 1) && o.fits.split(' ').includes(p.fit)) add('blend', o.i, o.label, .1, 0, 3); }
  if (p.drag >= 0) add('drop', p.drag, 'Let go', 0, 0, 1);
  else for (const n of S.n) { if (n.hid || !near(n, 1.25)) continue;
    if (!awake(n)) { if (n.sunk) continue; if (n.tgt && n.st === 'ko') add('take', n.i, 'Finish the job', .9, 1, 11); if (!n.acc) { if (!n.bare && !NOWEAR.includes(n.role) && n.role !== p.fit) add('swap', n.i, 'Dress as ' + n.name.toLowerCase(), 1.2, 1, 10); add('drag', n.i, 'Drag', .2, 1, 7); } continue; }
    if (n.st === 'sick') continue; const behind = Math.abs(turn(n.d, Math.atan2(p.y - n.y, p.x - n.x))) > 1.6; if (!behind || !clear(S, L, n.x, n.y, p.x, p.y)) continue;
    if (n.tgt) for (const o of S.o) if (o.t === 'push' && !o.on && n.v === 0 && hyp(n.x - o.x, n.y - o.y) < .5) add('push', o.i, o.label, .25, 1, 14);
    add('take', n.i, n.tgt ? 'End the scene' : 'Put to sleep', n.tgt ? 1.1 : .9, 1, 9.5); }
  if (near({ x: L.pt[L.D.exit][0], y: L.pt[L.D.exit][1] }, 1.5) && S.n.every(n => !n.tgt || n.st === 'dead') && p.drag < 0) add('exit', 0, 'Take your bow', .4, 0, 20);
  return out.sort((a, b) => b.pr - a.pr).slice(0, 3); }
function dress(S, fit) { const p = S.p, old = p.fit; S.o.push({ i: S.o.length, on: 0, cd: 0, has: [], t: 'rack', loose: 1, fit: old, x: p.x, y: p.y }); p.fit = fit; S.swaps++; S.ev.push({ t: 'dress', fit }); }
function perform(S, L, a) { const p = S.p, o = S.o[a.i], n = S.n[a.i]; S.ev.push({ t: 'did', k: a.k, i: a.i });
  switch (a.k) {
    case 'take': if (n.tgt) finish(S, L, n, 'quiet'); else { n.st = 'ko'; n.v = 0; n.path = null; n.say = null; n.sus = 0; S.kos++; S.ev.push({ t: 'ko', i: n.i }); } break;
    case 'drag': p.drag = a.i; break; case 'drop': p.drag = -1; break;
    case 'stow': { const b = S.n[p.drag]; b.hid = 1; b.x = o.x; b.y = o.y; o.has.push(b.i); p.drag = -1; S.ev.push({ t: 'stow' }); break; }
    case 'hide': p.hide = a.i; p.hx = p.x; p.hy = p.y; p.peek = S.seen > 0; S.ev.push({ t: 'stow' }); break;
    case 'out': p.hide = -1; p.x = p.hx; p.y = p.hy; S.ev.push({ t: 'stow' }); break;
    case 'blend': p.blend = a.i; p.x = o.x; p.y = o.y; p.d = o.d ? DIR[o.d] : p.d; break; case 'unblend': p.blend = -1; break;
    case 'swap': n.bare = 1; dress(S, n.role); break; case 'rack': { if (o.loose) o.on = 1; const f = o.fit; dress(S, f); break; }
    case 'item': o.on = 1; if (o.it === 'heavy') p.heavy = (p.heavy || 0) + 1; else S.inv[o.it] = 1; S.ev.push({ t: 'get', it: o.it, name: o.name || ITEMS[o.it] }); break;
    case 'arm': o.on = 1; if (o.t === 'sip' ) S.ev.push({ t: 'glug' }); break;
    case 'rope': { o.on = 1; const [x, y] = L.pt[o.spot]; S.ev.push({ t: 'crash', x, y, i: o.i }); for (const m of S.n) if (awake(m) && hyp(m.x - x, m.y - y) < (o.r || 1.3)) { if (m.tgt) finish(S, L, m, o.end); else { m.st = 'ko'; m.acc = 1; m.v = 0; S.kos++; } } noise(S, L, x, y, 9, 'Good heavens!', 4); break; }
    case 'push': { o.on = 1; const m = S.n.find(m => m.tgt && awake(m) && hyp(m.x - o.x, m.y - o.y) < .8); if (m) { finish(S, L, m, o.end); m.sunk = 1; const d = DIR[o.d]; m.x += Math.cos(d); m.y += Math.sin(d); S.ev.push({ t: 'splash', x: m.x, y: m.y }); } break; }
    case 'radio': o.on = 12; noise(S, L, o.x, o.y, NOISE.radio, pick(S, LINES.radio), o.many || 2); break;
    case 'lure': { o.cd = 25; const m = S.n.find(m => m.id === o.who); if (m && awake(m) && 'route look'.includes(m.st)) { m.st = 'lured'; m.t = 0; m.stay = o.stay || 9; m.ld = DIR[o.d]; go(S, L, m, ...L.pt[o.to]); if (o.line) say(S, m, o.line); } break; }
    case 'exit': S.over = 'won'; break; } }

// ---------- one step of the clock: k = { x, y stick, act: index or -1, toss: [dx, dy] or null } ----------
function step(S, L, k, dt = 1 / 60) { if (S.over) return; const p = S.p; S.t += dt; p.bad = Math.max(0, p.bad - dt); S.seen = Math.max(0, S.seen - dt);
  for (const o of S.o) { if (o.cd > 0) o.cd -= dt; if (o.t === 'radio' && o.on > 0) o.on = Math.max(0, o.on - dt); }
  const mag = Math.min(1, hyp(k.x || 0, k.y || 0)), A = k.act >= 0 ? acts(S, L)[k.act] : null;
  if (A && !p.act) { p.act = { k: A.k, i: A.i, label: A.label, bad: A.bad, dur: A.dur, t: 0 }; if (A.k === 'take') { const n = S.n[A.i]; if (awake(n)) { n.st = 'held'; n.v = 0; n.path = null; } } }
  if (p.act) { const a = p.act, n = S.n[a.i], loose = mag > .5 && a.t > .12 && a.k !== 'take'; if (loose) p.act = null; else { a.t += dt; p.v = 0; if (a.t >= a.dur) { p.act = null; if (a.bad) p.bad = .25; perform(S, L, a); } else if (a.k === 'take' && n) { const d = Math.atan2(n.y - p.y, n.x - p.x); p.d = d; } } }
  else if (p.hide < 0) { if (mag > .15) { if (p.blend >= 0) p.blend = -1; const run = S.hot, sp = p.drag >= 0 ? 1.7 * Math.min(1, mag * 1.6) : mag < .6 ? 1.45 : run ? 4.1 : 3.2, a = Math.atan2(k.y, k.x); p.d += turn(p.d, a) * Math.min(1, dt * 14); move(S, L, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt); p.v = sp; p.walk += sp * dt; } else p.v = 0; } else p.v = 0;
  if (p.drag >= 0) { const b = S.n[p.drag], d = hyp(b.x - p.x, b.y - p.y); if (d > .7) { b.x += (p.x - b.x) * (d - .7) / d; b.y += (p.y - b.y) * (d - .7) / d; } b.d = Math.atan2(p.y - b.y, p.x - b.x); }
  if (k.toss && p.hide < 0 && p.drag < 0 && !p.act && !(p.tcd > 0)) toss(S, L, k.toss); if (p.tcd > 0) p.tcd -= dt;
  for (const f of S.fly) { f.t += dt / f.T; f.x = f.x0 + (f.x1 - f.x0) * Math.min(1, f.t); f.y = f.y0 + (f.y1 - f.y0) * Math.min(1, f.t); if (f.k === 'heavy') for (const n of S.n) if (!f.done && awake(n) && n.st !== 'held' && hyp(n.x - f.x, n.y - f.y) < .55) { n.st = 'ko'; n.v = 0; n.path = null; n.say = null; if (!n.tgt) S.kos++; f.done = 1; S.ev.push({ t: 'bonk', i: n.i }); noise(S, L, f.x, f.y, 3, pick(S, LINES.noise)); }
    if (f.t >= 1 && !f.done) { f.done = 1; S.ev.push({ t: 'clink', k: f.k, x: f.x1, y: f.y1 }); noise(S, L, f.x1, f.y1, NOISE[f.k], pick(S, f.k === 'coin' ? LINES.coin : LINES.noise)); } }
  if (S.fly.some(f => f.done)) S.fly = S.fly.filter(f => !f.done);
  L.doors.forEach((d, j) => { const cx = d.x + .5, cy = d.y + .5, near = q => Math.abs(q.x - cx) < .95 && Math.abs(q.y - cy) < .95; const o = (p.hide < 0 && near(p) && !locked(S, L, d.i, 'p')) || S.n.some(n => !n.hid && !n.sunk && near(n)); if (o && !S.open[j]) S.ev.push({ t: 'door', x: cx, y: cy }); S.open[j] = o ? 1 : 0; });
  for (const n of S.n) if (awake(n)) think(S, L, n, dt); else if (n.say) n.say = null;
  // traps that spring by themselves
  for (const o of S.o) if (o.on === 1 && (o.t === 'sip' || o.t === 'rig')) { const [x, y] = L.pt[o.spot]; for (const n of S.n) if (n.tgt && n.v === 0 && 'route lured'.includes(n.st) && hyp(n.x - x, n.y - y) < .5) { n.tr = (n.tr || 0) + dt; if (n.tr > 1.6) { o.on = 2; n.tr = 0; if (o.t === 'sip') { n.st = 'sick'; n.t = 0; n.end = o.end; say(S, n, o.line || 'Funny taste, that.'); } else { S.ev.push({ t: 'crash', x, y, i: o.i }); finish(S, L, n, o.end); noise(S, L, x, y, 6, 'What was that?', 2); } } } }
  // being caught
  const hands = p.hide < 0 ? S.n.some(n => n.st === 'hunt' && hyp(n.x - p.x, n.y - p.y) < .8 && (S.wanted[p.fit] || n.sus > .5)) : S.n.some(n => n.st === 'hunt' && p.peek && hyp(n.x - p.x, n.y - p.y) < 1.5);
  p.held = hands ? p.held + dt : Math.max(0, p.held - dt * 2); if (p.held > (S.easy ? .9 : .55)) { S.over = 'caught'; S.ev.push({ t: 'caught' }); }
  if (S.hot && !S.n.some(n => 'hunt search tell'.includes(n.st) && awake(n))) { S.hot = 0; S.ev.push({ t: 'calm' }); } }
function move(S, L, dx, dy) { const p = S.p, R = .27, hit = (x, y) => { for (const a of [-R, R]) for (const b of [-R, R]) if (blocked(S, L, at(L, x + a, y + b), 'p')) { const i = at(L, x + a, y + b); if (i >= 0 && locked(S, L, i, 'p')) p.lock = S.t; return true; } return false; };
  const slip = (ax, s) => { for (const e of [.12, .24, .36]) for (const g of [1, -1]) if (ax ? !hit(p.x + dx, p.y + e * g) : !hit(p.x + e * g, p.y + dy)) { const m = Math.min(Math.abs(s), e) * g; if (ax) { if (!hit(p.x, p.y + m)) p.y += m; } else if (!hit(p.x + m, p.y)) p.x += m; return; } };
  if (hit(p.x, p.y)) { p.x = (p.x | 0) + .5; p.y = (p.y | 0) + .5; }
  if (!hit(p.x + dx, p.y)) p.x += dx; else if (Math.abs(dx) > Math.abs(dy) * 1.5) slip(true, dx); if (!hit(p.x, p.y + dy)) p.y += dy; else if (Math.abs(dy) > Math.abs(dx) * 1.5) slip(false, dy); }
function toss(S, L, v) { const p = S.p, m = Math.max(.5, Math.min(6, hyp(v[0], v[1]))), a = Math.atan2(v[1], v[0]), [x, y] = land(S, L, a, m), k = p.heavy ? 'heavy' : 'coin'; p.d = a; if (k === 'heavy') { p.heavy--; p.bad = .5; } p.tcd = .7; S.fly.push({ k, x0: p.x, y0: p.y, x: p.x, y: p.y, x1: x, y1: y, t: 0, T: .22 + hyp(x - p.x, y - p.y) * .07 }); S.ev.push({ t: 'toss' }); }
function land(S, L, a, m) { const p = S.p; let x = p.x, y = p.y; for (let d = .2; d <= m; d += .2) { const u = p.x + Math.cos(a) * d, v = p.y + Math.sin(a) * d, i = at(L, u, v), q = L.door[i]; if (i < 0 || L.opaque[i] || L.g[i] === '=' || (q !== undefined && !S.open[q])) break; x = u; y = v; } return [x, y]; }

// ---------- everybody else ----------
function think(S, L, n, dt) { const p = S.p, D = hyp(p.x - n.x, p.y - n.y); if (n.say && (n.say.t -= dt) <= 0) n.say = null;
  if (n.st === 'held') { if (!p.act || p.act.k !== 'take' || p.act.i !== n.i) { n.st = 'route'; n.path = null; } return; }
  if (n.st === 'sick') { n.t += dt; n.v = 0; if (n.t > 3.4) finish(S, L, n, n.end); return; }
  // eyes on the player
  const [rate, why] = offence(S, L, n), see = p.hide < 0 && sees(S, L, n, p.x, p.y); n.eye = see && rate > 0;
  if (see && rate > 0) { n.why = why; const was = n.sus; n.sus = Math.min(1, n.sus + dt * rate * (S.easy ? .6 : 1) * Math.max(.35, 1.75 - D / RANGE(n) * 1.3)); S.seen = Math.max(S.seen, .8);
    if (n.st === 'hunt') { S.last = [p.x, p.y]; n.lost = 0; n.sus = 1; }
    else if (n.st !== 'tell') { if (was < .3 && n.sus >= .3) { say(S, n, pick(S, LINES[why])); S.ev.push({ t: 'huh', i: n.i }); }
      if (n.sus >= 1) { if (n.kind === 'g') hunt(S, L, p.x, p.y, n); else { S.wanted[p.fit] = 1; say(S, n, 'Guards!', 1); if (n.tgt) hunt(S, L, p.x, p.y, null); else tell(S, L, n, p.x, p.y); } } } }
  else n.sus = Math.max(n.st === 'hunt' ? .6 : 0, n.sus - dt * .28);
  // bodies
  if (n.st !== 'hunt' && n.st !== 'tell') for (const b of S.n) { if (awake(b) || b.hid || b.spotted?.includes(n.i) || b.sunk || b === n) continue; if (!sees(S, L, n, b.x, b.y, 6)) continue; (b.spotted ||= []).push(n.i); if (b.acc) { if (!b.told) { b.told = 1; say(S, n, pick(S, LINES.acc)); } continue; } if (b.st === 'dead' && b.found) continue;
    if (!b.found) { b.found = 1; S.found++; S.ev.push({ t: 'found', i: b.i, by: n.id }); } if (b.bare) S.wanted[b.role] = 1; say(S, n, pick(S, LINES.body), 1); if (n.kind === 'g') rouse(S, L, b); else tell(S, L, n, b.x, b.y); break; }
  // ears
  if (p.hide < 0 && p.v > 2 && D < 1.8 && !see && 'route look'.includes(n.st) && !n.follow) { n.hear += dt; if (n.hear > .4) { n.hear = 0; n.st = 'look'; n.t = 0; n.want = Math.atan2(p.y - n.y, p.x - n.x); n.path = null; } } else n.hear = Math.max(0, n.hear - dt);
  if (n.sus > .3 && see && rate > 0 && 'route look probe search lured'.includes(n.st)) { n.d += turn(n.d, Math.atan2(p.y - n.y, p.x - n.x)) * Math.min(1, dt * 6); n.v = 0; n.stop = .8; return; }
  if (n.stop > 0) { n.stop -= dt; n.v = 0; if (n.stop <= 0 && n.sus > .45 && n.kind !== 'c') probe(S, L, n, p.x, p.y); return; }
  if (n.pause > 0) { n.pause -= dt; n.v = 0; n.d += turn(n.d, n.want) * Math.min(1, dt * 8); return; }
  n.t += dt;
  switch (n.st) {
    case 'route': { if (n.follow) { const m = S.n.find(m => m.id === n.follow); if (awake(m)) { const w = route1(L, m); if (!(w.alone && hyp(m.x - w.x, m.y - w.y) < 6) && hyp(m.x - n.x, m.y - n.y) > 1.7) { if (!n.path?.length || hyp(m.x - n.gx, m.y - n.gy) > 1.5) go(S, L, n, m.x, m.y); walk(S, L, n, 1.75, dt); } else { n.path = null; n.v = 0; scan(n, m.d + Math.PI * .75, dt, .9); } return; } }
      const w = route1(L, n); if (n.path === null && hyp(w.x - n.x, w.y - n.y) > .05) go(S, L, n, w.x, w.y); if (!walk(S, L, n, n.tgt ? 1.5 : 1.35, dt)) return; if (!n.wait) { n.wait = w.s; if (w.say && D < 9) say(S, n, w.say); }
      scan(n, w.d ?? n.d0 ?? (n.d0 = n.d), dt, n.look); n.wait -= dt; if (n.wait <= 0) { n.wait = 0; const k = L.D.npc[n.i].r.length; if (k > 1) { n.wp = (n.wp + 1) % k; n.path = null; n.d0 = undefined; } } return; }
    case 'look': n.v = 0; n.d += turn(n.d, n.want) * Math.min(1, dt * 7); if (n.t > 1.6) { n.st = 'route'; n.path = null; } return;
    case 'probe': if (!walk(S, L, n, 1.7, dt)) { n.t = 0; return; } n.d += Math.sin(n.t * 2.6) * dt * 1.7; if (n.t > 3) { for (const o of S.o) if (o.t === 'radio' && hyp(o.x - n.x, o.y - n.y) < 1.7) o.on = 0; n.st = 'route'; n.path = null; } return;
    case 'lured': if (!walk(S, L, n, 1.6, dt)) { n.t = 0; return; } if (n.ld !== undefined && n.ld !== null) n.d += turn(n.d, n.ld) * Math.min(1, dt * 7); if (n.t > n.stay) { n.st = 'route'; n.path = null; } return;
    case 'safe': if (!walk(S, L, n, 2.4, dt)) { n.t = 0; return; } scan(n, n.d0 ?? (n.d0 = n.d), dt, .6); if (n.t > 14 && !S.hot) { n.st = 'route'; n.path = null; } return;
    case 'hunt': { n.lost += dt; const [x, y] = S.last; if (!n.path || hyp(x - (n.gx ?? 0), y - (n.gy ?? 0)) > .6) go(S, L, n, x, y); const there = walk(S, L, n, S.easy ? 3.2 : 3.6, dt); if (D < 1.6 && see) { n.want = Math.atan2(p.y - n.y, p.x - n.x); if (D > .5) { const s = Math.min(D - .4, 3.4 * dt), i = at(L, n.x + (p.x - n.x) / D * s, n.y + (p.y - n.y) / D * s); if (!blocked(S, L, i, 'n')) { n.x += (p.x - n.x) / D * s; n.y += (p.y - n.y) / D * s; } } n.path = null; } else if (there && n.lost > .8 || n.lost > 8) { n.st = 'search'; n.t = 0; n.left = 3; n.path = null; } return; }
    case 'search': if (!n.path) { let k = 9; do { const a = rnd(S) * TAU, r = 2 + rnd(S) * 3.5, x = n.x + Math.cos(a) * r, y = n.y + Math.sin(a) * r; if (!blocked(S, L, at(L, x, y), 'n')) { const q = path(S, L, n.x, n.y, x, y); if (q && q.length < 9) { n.path = q; break; } } } while (--k); n.path ||= []; n.t = 0; } if (!walk(S, L, n, 2.2, dt)) { n.t = 0; return; } n.d += Math.sin(n.t * 3) * dt * 2; if (n.t > 1.5) { n.path = null; if (--n.left <= 0) { n.st = 'route'; n.sus = 0; say(S, n, pick(S, LINES.lost)); } } return;
    case 'tell': { const g = S.n[n.to]; if (!awake(g)) { tell(S, L, n, ...n.about); return; } if (!n.path || hyp(g.x - n.gx, g.y - n.gy) > 1.2) go(S, L, n, g.x, g.y); walk(S, L, n, 2.9, dt); if (hyp(g.x - n.x, g.y - n.y) < 1.6 || n.t > 16) { say(S, n, 'Over there!', 1); const b = S.n.find(b => !awake(b) && b.found && !b.hid && !b.acc && !b.helped && hyp(b.x - n.about[0], b.y - n.about[1]) < 1.5); if (b) rouse(S, L, b); else if (g.st !== 'hunt') { S.last = n.about; g.st = 'hunt'; g.t = 0; g.lost = 0; g.path = null; if (!S.hot) { S.hot = 1; S.hunts++; S.ev.push({ t: 'hunt' }); } } n.st = 'route'; n.path = null; } return; } } }
const route1 = (L, n) => (L.r ||= {})[n.i] ? L.r[n.i][n.wp] : (L.r[n.i] = route(L, L.D.npc[n.i].r))[n.wp];
const scan = (n, d, dt, wide) => { n.d += turn(n.d, d + (wide ? Math.sin(n.t * .9 + n.i) * wide : 0)) * Math.min(1, dt * 5); n.v = 0; };
function rouse(S, L, b) { b.helped = 1; const g = S.n.filter(m => m.kind === 'g' && awake(m)).sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y)).slice(0, 3); g.forEach((m, k) => { m.st = 'search'; m.left = 4; m.t = 0; go(S, L, m, b.x, b.y); }); if (!S.hot && g.length) { S.hot = 1; S.ev.push({ t: 'alarm' }); } if (b.st === 'ko') { b.st = 'route'; b.path = null; b.spotted = []; b.found = 0; b.helped = 0; b.pause = 3; b.want = b.d; say(S, b, pick(S, LINES.wake)); if (S.p.drag === b.i) S.p.drag = -1; } }

const calm = (S, L) => !S.over && !S.hot && S.p.drag < 0 && S.p.hide < 0 && !S.p.act && !trespass(S, L) && !S.fly.length && S.n.every(n => n.sus < .05 && 'route look ko dead'.includes(n.st)) && !S.n.some(n => !awake(n) && !n.hid && !n.acc && !n.sunk);
const stars = S => ({ done: true, unseen: !S.hunts, clean: !S.found, accident: S.ends.length > 0 && S.ends.every(e => e.end !== 'quiet'), gentle: !S.kos });
return { load, start, step, acts, sees, clear, path, land, zoneOf, allowed, trespass, offence, awake, calm, stars, turn, blocked, at, RANGE, ROLES, ITEMS, DIR };
})();
if (typeof module !== 'undefined') module.exports = Sim;
