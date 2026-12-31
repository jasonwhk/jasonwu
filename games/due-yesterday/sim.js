// Due Yesterday: the rules. No drawing here, so it also runs in node.
// Dot runs by herself along s (metres). The player gives { x: wanted place across, y: wanted height (only when falling), jump, slide, flip }. Flip turns time round for everything except Dot.
// A chapter is a list of things along the way: solids to dodge, jump or slide under, holes in the floor, stamps, marks (takes restart there) and cues for the film crew.
const Sim = (() => {
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = 23, JUMP = 8.6, HIGH = 1.7, LOW = .75, SLIDE = .68, HALF = .34;
// kind: [width, height, depth, bottom]. Bottom above .8 means you slide under it.
const KIND = {
  stone: [6, .8, .9, 0], stone1: [2.4, 1.9, 2, 0], post: [1.4, 3, 1.2, 0], beam: [7, .7, .6, 1.08],
  taxi: [2.1, 1.7, 4.2, 0], rail: [8.6, .8, .4, 0], sign: [9, .8, .5, 1.1], lamp: [1.2, 2.6, 1.2, 0],
  stall: [2.4, 2.6, 2, 0], crates: [2.2, 1.9, 1.8, 0], line: [8.4, .8, .4, 1.1], bollards: [8, .8, .5, 0], boat: [3, 1.9, 4.6, 0], gate: [8, 3, .4, 0],
  hedge: [7.2, .8, 1, 0], bin: [1.1, 1.4, 1.1, 0], wall: [9, 3.6, 1.6, 0] };
const FALL = { piano: [3, 2.4], trunk: [2.4, 1.8], sofa: [3.4, 1.7], clock: [2.6, 2.6], stair: [7.4, 16], slab: [18, 6.4], hand: [16, 1.5], lid: [22, 22] };

function builder(o) { const c = { ...o, solids: [], holes: [], stamps: [], marks: [0], cues: [], slows: [], segs: [], gates: [], bells: [], folds: o.folds.map(f => [...f]), worlds: [{ a: 0, set: o.id }] }, r = rng(o.seed); let at = 0, id = 0;
  const v = s => lerp(o.v0, o.v1, clamp(s / o.len, 0, 1)), W = o.half;
  const b = { c, r, get at() { return at; }, set at(q) { at = q; }, t(sec) { at += v(at) * sec; return b; }, m(m) { at += m; return b; },
    put(k, x = 0, more) { const [w, h, d, y] = KIND[k]; c.solids.push({ id: id++, k, s: at, x, w, h, d, y, ...more }); return b; },
    stamp(s, x, y) { c.stamps.push({ s, x, y }); },
    trail(x0, x1, n, len) { for (let i = 0; i < n; i++) b.stamp(at + len * i / Math.max(1, n - 1), lerp(x0, x1, n < 2 ? 0 : i / (n - 1)), .9); return b; },
    arc(x = 0, mid = at) { const V = v(at), T = 2 * JUMP / G; for (let i = 0; i < 5; i++) { const t = T * (.14 + .18 * i); b.stamp(mid + V * (t - T / 2), x, JUMP * t - G / 2 * t * t + .8); } return b; },
    low(k, x = 0) { b.put(k, x); b.arc(x); return b; }, under(k) { b.put(k, 0); for (let i = -1; i < 2; i++) b.stamp(at + i * 1.6, 0, .55); return b; },
    gap(len, x0 = -99, x1 = 99, more) { c.holes.push({ a: at, b: at + len, x0, x1, ...more }); if (x0 < -50 && !more) b.arc(clamp(r() * 2 - 1, -.8, .8) * W * .4, at + len / 2); at += len; return b; },
    leap(len, up, more) { c.holes.push({ a: at, b: at + len, x0: -99, x1: 99, leap: up, ...more }); c.slows.push([at - 7, at + 1, .38]); at += len; return b; },
    drop(k, x, lead = 15) { return b.put(k, x, { drop: lead }); }, move(k, amp, per, x = 0) { return b.put(k, x, { amp, per, ph: r() * 6.28 }); },
    cue(id, dur, ds = 0) { c.cues.push({ s: at + ds, id, dur }); return b; }, mark() { c.marks.push(at); return b; },
    span(len, need) { b.trail(0, 0, 4, len - 4); c.holes.push({ a: at, b: at + len, x0: -99, x1: 99, need }); at += len; return b; }, // a stretch of floor that is only there in one direction of time
    wall(need) { b.put('wall', 0, { need }); return b; }, lid(need) { c.solids.push({ id: id++, k: 'lid', s: at, x: 0, y: -11, w: 22, h: 22, d: 1.5, air: 1, need }); return b; },
    gate(x) { c.gates.push({ bell: at, x, s: at + 15 }); at += 15; b.put('gate', 0, { gate: c.gates.length - 1 }); return b; },
    // two of three places blocked, stamps show the way through
    door(k, free, gapw = W * .67) { for (const p of [-1, 0, 1]) if (p !== free) b.put(k, p * gapw); for (let i = -1; i < 2; i++) b.stamp(at + i * 1.7, free * gapw, .9); return b; },
    air(k, x, y, more) { const [w, h] = FALL[k]; c.solids.push({ id: id++, k, s: at, x, y: y - h / 2, w, h, d: Math.min(w, 3), air: 1, ...more }); return b; },
    ring(x, y, n = 1, dx = 0, dy = 0, gap = 9) { for (let i = 0; i < n; i++) b.stamp(at + i * gap, x + dx * i, y + dy * i); return b; } };
  o.make(b); c.marks.sort((p, q) => p - q); c.solids.sort((p, q) => p.s - q.s); c.stamps.sort((p, q) => p.s - q.s); c.holes.sort((p, q) => p.a - q.a); return c; }

// need: 1 = safe only while time runs forwards (red things), -1 = safe only while it runs backwards (blue things).
// folds: how the street curls, [s, curl up, sideways, roll], blended along the way. worlds: which set is on screen from s on.
const CH = [
{ id: 'viaduct', name: 'Turn Back Now', half: 3, v0: 11, v1: 13.5, len: 820, seed: 11, folds: [[0, 0, 0, 0], [240, 0, .0012, 0], [420, .0008, -.0015, 0], [640, 0, .0018, 0], [800, 0, 0, 0]], make(b) { // a broken viaduct that mends itself when time runs backwards
  b.t(1.5).trail(-1, 1, 6, 12).t(1.8).low('stone').t(1.7).door('post', 0, 2.1).t(1.6).under('beam').t(1.6).gap(4);
  b.t(1.6).mark().t(.4).cue('learnB', 3.4).trail(0, 0, 6, 22).t(3.2).span(24, -1).t(2.2).low('stone').t(1.8).span(24, -1);
  b.t(1.6).mark().cue('learnF', 2.6).t(2.8).wall(1).t(2).door('post', 1, 2.1).t(1.6).wall(1).t(2).span(26, -1).t(1.9).under('beam').t(1.9).wall(1).t(1.9).low('stone');
  b.t(1.5).mark().t(.3).cue('train', 4).trail(-1.4, 1.4, 9, 42).t(4).span(26, -1).t(1.8).wall(1).t(1.6).drop('stone1', -1.4).t(1.3).drop('stone1', 1.4).t(1.6).span(26, -1).t(1.7).gap(4.6).t(1.7).wall(1).t(1.7).span(30, -1).t(1.6).cue('edge', 2.2).trail(0, 0, 7, 24).t(2.3).leap(36, 1, { end: 1 }); } },

{ id: 'city', name: 'The Fold', half: 4.2, v0: 12.5, v1: 15.5, len: 960, seed: 23, folds: [[0, 0, 0, 0], [150, 0, 0, 0], [205, .0155, 0, 0], [380, .0155, 0, 0], [440, -.006, .004, 0], [560, .012, -.004, .5], [640, .019, 0, 1], [800, .019, .003, 1], [880, .008, 0, 0], [980, .0155, 0, 0]], make(b) { // a city street that curls up over your head
  b.t(1.5).trail(-2, 2, 7, 15).t(1.8).door('taxi', 1).t(1.5).low('rail').t(1.4).under('sign').t(1.4).wall(1).t(1.7).door('taxi', -1);
  b.t(1.2).mark().t(.2).cue('fold', 4.6).trail(-2.4, 2.4, 12, 56).t(4.6).door('taxi', 0).t(1.4).span(24, -1).t(1.6).low('rail').t(1.4).move('lamp', 2.6, 3.4).t(1.4).wall(1).t(1.7).under('sign').t(1.4).gap(20, -99, .4, { side: 1 }).t(1).gap(20, -.4, 99, { side: 1 });
  b.t(1.4).mark().t(.2).cue('hill', 3).trail(2.4, -2.4, 9, 38).t(3).span(26, -1).t(1.5).door('taxi', -1).t(1.4).wall(1).t(1.6).low('rail').t(1.3).under('sign').t(1.5).wall(-1).t(1.7).wall(1);
  b.t(1.4).mark().t(.2).cue('roll', 3.4).trail(-2, 2, 9, 42).t(3.5).door('taxi', 1).t(1.4).span(28, 1).t(1.6).wall(-1).t(1.5).move('lamp', 2.8, 2.8).t(1.4).span(28, -1).t(1.4).low('rail').t(1.3).under('sign').t(1.4).wall(1).t(1.5).cue('edge', 2.2).trail(0, 0, 8, 30).t(2.4).leap(42, 1, { end: 1 }); } },

{ id: 'sky', name: 'Falling Up', half: 7, v0: 29, v1: 38, len: 2000, seed: 37, fall: 1, folds: [[0, 0, 0, 0]], make(b) { // falling through a clock the size of a cloud
  const path = (n, gap, f) => { for (let i = 0; i < n; i++) { const [x, y] = f(i); b.stamp(b.at + i * gap, x, y); } }, hands = (len, ph, turns) => b.air('hand', 0, 0, { spin: turns, ph, len });
  b.m(60); path(6, 10, i => [i * .8 - 2, 0]); b.m(72).air('sofa', -3, 1).air('trunk', 3.4, -2).m(38).air('trunk', 0, 3).air('clock', 4, -1).m(38).air('sofa', -1, -1).ring(4, 0, 3).m(40).air('piano', 3, 0).air('clock', -4, 3).ring(-1.6, -2, 3).m(46).lid(-1).m(56).air('piano', -3, 1).air('sofa', 3, -3).ring(1, 2, 3).m(50).lid(1);
  b.m(60).mark().m(20).cue('gears', 2.6); path(8, 11, i => [Math.sin(i * .7) * 3, Math.cos(i * .7) * 2]); b.m(116); hands(8, .4, .5); b.m(48); hands(8, 1.7, -.5); b.m(48).lid(-1).m(50); hands(8, 0, .7); b.m(44).air('piano', -4, 0).air('piano', 4, 0).ring(0, 0, 3).m(46).lid(1).m(50); hands(8, 2.4, -.8);
  b.m(60).mark().m(20).cue('stairs', 2.6); path(7, 12, i => [3 - i, i * .6 - 2]); b.m(110).air('stair', -4.6, 0).ring(3, 0, 3).m(48).air('stair', 4.6, 0).ring(-3, 1, 3).m(46).lid(-1).m(52).air('slab', 0, 3.8).ring(0, -3, 3).m(46).air('slab', 0, -3.8).ring(0, 3, 3).m(48).lid(1).m(50).air('stair', -4.6, 0).air('clock', 4, 3).ring(3, -2, 3);
  b.m(60).mark().m(20).cue('storm', 2.6); path(7, 12, i => [i - 3, 3 - i]); b.m(110).lid(-1).m(46); hands(8, 1, .9); b.m(46).lid(1).m(46).air('slab', 0, 3.6).ring(0, -3, 2).m(42).lid(-1).m(46); hands(8, .2, -1); b.m(46).air('stair', 4.4, 0).air('sofa', -4, 3).ring(-2.6, -1, 2).m(42).lid(1).m(54).cue('catch', 3); path(9, 12, i => [0, 0]); b.m(140); b.c.len = b.c.end = b.at; } },

{ id: 'harbour', name: 'There and Back', half: 3.8, v0: 12, v1: 13.5, len: 800, seed: 53, folds: [[0, 0, 0, 0], [180, .001, .0016, 0], [340, 0, 0, 0], [480, .001, -.0016, 0], [700, 0, 0, 0]], make(b) { // up through a town ahead of a wave, then back again while the wave returns to the sea. The helper in blue is you.
  const c = b.c; b.t(1.4).trail(-1.6, 1.6, 6, 13).t(1.7).door('stall', 1, 2.5).t(1.5).low('bollards').t(1.5).cue('helper', 3).t(.6).gate(1.9).t(1.9).under('line').t(1.4).door('crates', -1, 2.5).t(1.4).gap(4.4).t(1.3).gate(-1.9).t(1.7);
  b.mark().cue('wave', 3).trail(2, -2, 8, 34).t(3).low('bollards').t(1.4).drop('boat', 2.2, 17).t(1.4).drop('boat', -2.2, 17).t(1.4).under('line').t(1.4).gate(1.7).t(1.6).door('stall', 0, 2.5).t(1.3).low('bollards').t(1.5);
  const A = c.turn = b.at + 14; b.m(6).cue('turn', 4.4); const half1 = c.solids.slice(), holes = c.holes.slice(), gates = c.gates.slice(), PAD = 34; c.back = s => 2 * A + PAD - s; b.at = A + PAD; b.mark();
  for (const o of half1) if (o.gate === undefined) { b.at = c.back(o.s); b.put(o.k, -o.x, { twin: o.id, rise: o.drop }); if (o.y > .8) for (let i = -1; i < 2; i++) b.stamp(b.at + i * 1.6, 0, .55); else if (o.h < 1.1) b.arc(0); }
  for (const h of holes) { b.at = c.back(h.b); b.gap(h.b - h.a); } for (const g of gates) { b.at = c.back(g.bell); c.bells.push({ s: b.at, x: -g.x }); b.stamp(b.at - 7, -g.x * .6, .9); b.stamp(b.at - 3.5, -g.x * .9, .9); }
  c.marks.push(c.back(gates[1].bell) - 34); b.at = c.back(0) - 6; b.cue('home', 2.4).trail(0, 0, 6, 24).m(34); c.len = c.end = b.at; } },

{ id: 'all', name: 'All at Once', half: 3.4, v0: 12.5, v1: 15, len: 900, seed: 71, folds: [[0, 0, 0, 0]], make(b) { // every place at the same time
  const c = b.c, w = (set, k = 0, roll = 0) => { c.worlds.push({ a: b.at, set }); c.folds.push([b.at, k, 0, roll], [b.at + 150, k, 0, roll]); }; c.folds.length = 0; c.worlds.length = 0;
  w('viaduct'); b.t(1.5).trail(-1.5, 1.5, 6, 13).t(1.6).span(26, -1).t(1.5).wall(1).t(1.6).low('stone').t(1.4).span(26, -1).t(1.8).leap(24, .6);
  b.mark(); w('city', .0155); b.t(1.7).door('taxi', 0, 2.6).t(1.4).wall(-1).t(1.5).low('rail').t(1.3).wall(1).t(1.5).under('sign').t(1.4).span(28, -1).t(1.8).leap(24, .6);
  b.mark(); w('harbour'); b.t(1.7).low('bollards').t(1.3).drop('boat', 2, 18).t(1.3).drop('boat', -2, 18).t(1.3).wall(1).t(1.6).under('line').t(1.3).span(28, -1).t(1.4).gap(4.8).t(1.8).leap(28, .8);
  b.mark(); w('sky'); const f = b.at; b.m(50).air('piano', -3, 0).ring(2.6, 0, 2).m(44).lid(-1).m(46).air('hand', 0, 0, { spin: .6, ph: .5, len: 6 }).m(44).lid(1).m(44).air('sofa', 2.4, 1).air('clock', -2.6, -2).m(46).lid(-1).m(56); c.segs.push({ a: f, b: b.at, half: 5.4, v: 2 });
  b.mark(); w('city', .019, 1); b.t(2).wall(1).t(1.4).door('taxi', 1, 2.6).t(1.3).wall(-1).t(1.4).span(28, 1).t(1.4).low('rail').t(1.3).span(28, -1).t(1.8).leap(26, .7);
  b.mark(); w('home'); b.t(1.6).cue('street', 3).trail(1.4, -1.4, 8, 32).t(3).low('hedge').t(1.4).door('bin', 0, 2).t(1.4).low('hedge').t(1.4).wall(1).t(2).cue('door', 3).trail(0, 0, 8, 32).m(44); c.len = c.end = b.at; } }];

const cache = {}; const chapter = i => cache[i] ||= builder(CH[i]);
function start(i, from = 0, opt = {}) { const c = chapter(i), s0 = c.marks[from], fall = isFall(c, s0 + .01);
  return { c, i, dir: 1, P: 1, flips: 0, cool: 0, log: [], s: s0, x: 0, y: fall ? 0 : 0, vx: 0, vy: 0, air: false, slide: 0, buf: 0, bufS: 0, coy: 0, safe: 1.2, hurt: 0, knocks: 0, max: opt.gentle ? 5 : 3, fast: opt.express ? 1.18 : opt.gentle ? .88 : 1, T: 0, mark: from, got: new Set(opt.got || []), broke: new Set(), fired: new Set(), dead: null, done: false, leap: null, ev: [], fall, flown: 0 }; }
const segOf = (c, s) => c.segs.find(g => s >= g.a && s < g.b), isFall = (c, s) => !!c.fall || !!segOf(c, s);
const speed = q => lerp(q.c.v0, q.c.v1, clamp(q.s / q.c.len, 0, 1)) * q.fast * (segOf(q.c, q.s)?.v || 1) * (q.hurt > 0 ? .72 : 1);
const world = (c, s) => { let w = c.worlds[0].set; for (const k of c.worlds) if (s >= k.a - 9) w = k.set; return w; };
const fold = (c, s) => { const f = c.folds; let i = 0; while (i < f.length - 1 && f[i + 1][0] < s) i++; const a = f[i], b = f[i + 1] || a, t = clamp((s - a[0]) / Math.max(1, b[0] - a[0]), 0, 1), e = t * t * (3 - 2 * t); return [1, 2, 3].map(n => lerp(a[n], b[n], e)); };
const standing = (o, q) => !o.need || (o.need > 0 ? q.P < .5 : q.P > .5); // a timed thing is in the way until time runs the way it needs
const handAt = (o, q) => o.ph + (q.s - o.s) / 34 * o.spin; // angle of a clock hand
const place = (o, q) => o.amp ? o.x + Math.sin(o.ph + (q.s - o.s) / speed0(q.c) * 6.283 / o.per) * o.amp : o.x; // moving things follow your distance, so they are fair and the same every take
const speed0 = c => (c.v0 + c.v1) / 2;
const height = (o, q) => o.drop ? clamp((o.s - q.s - o.drop * .45) / (o.drop * .9), 0, 1) ** 2 * 26 : 0; // how far above its place a falling thing still is
const slowed = q => { if (q.leap) return q.leap.T < .55 ? .5 : 1; for (const [a, b, k] of q.c.slows) if (q.s > a && q.s < b) return k; return 1; };
const hole = (c, s, x) => { for (const h of c.holes) if (s > h.a && s < h.b && x > h.x0 && x < h.x1) return h; return null; };
const open = (q, x = q.x) => { const h = hole(q.c, q.s, x); return h && standing(h, q) ? h : null; };
const near = (o, q, m) => o.s - o.d / 2 - m < q.s && o.s + o.d / 2 + m > q.s;
function step(q, inp, dt) { if (q.dead || q.done) return q; q.T += dt; const c = q.c, say = (k, v) => q.ev.push([k, v]), v = speed(q); if (q.safe > 0) q.safe -= dt; if (q.hurt > 0) q.hurt -= dt;
  if (inp.flip && q.cool <= 0 && !c.turn) { q.dir *= -1; q.flips++; q.cool = .18; say('flip', q.dir); } q.cool -= dt; if (c.turn) { const d = q.s < c.turn + 10 ? 1 : -1; if (d !== q.dir) { q.dir = d; say('turn'); } } q.P = clamp(q.P + q.dir * dt / .42, 0, 1);
  const seg = segOf(c, q.s), half = seg ? seg.half : c.half, was = q.x;
  const fell = q.fall; q.s += v * dt; q.fall = isFall(c, q.s); if (fell && !q.fall) { q.y = 5; q.vy = -3; q.air = true; say('floor'); } if (!fell && q.fall) { q.y = 0; q.vy = 0; q.leap = null; q.slide = 0; say('fall'); } if (c.turn && q.s < c.turn) q.log.push([q.s, q.x, q.y, q.slide > 0]);
  const tx = clamp(inp.x ?? 0, -half, half); q.x += (tx - q.x) * (1 - Math.exp(-dt * (q.fall ? 7 : 13))); q.vx = (q.x - was) / dt;
  if (q.fall) { const ty = clamp(inp.y ?? 0, -half * .8, half * .8); const y0 = q.y; q.y += (ty - q.y) * (1 - Math.exp(-dt * 7)); q.vy = (q.y - y0) / dt; }
  else { if (inp.jump) { q.buf = .2; q.bufS = 0; } if (inp.slide) { q.bufS = .3; q.buf = 0; } q.buf -= dt; q.bufS -= dt; if (q.slide > 0) q.slide -= dt;
    // what is under her feet
    let floor = open(q) ? -Infinity : 0; for (const o of c.solids) if (!o.air && o.y === 0 && !q.broke.has(o.id) && o.h < 1.6 && near(o, q, .2) && Math.abs(q.x - place(o, q)) < o.w / 2 + .2 && height(o, q) < .1 && q.y >= o.h - .3) floor = Math.max(floor, o.h);
    if (q.leap) { q.leap.T += dt; const L = q.leap, k = (q.s - L.a) / L.len; q.y = L.y0 * (1 - k) + 4 * L.up * k * (1 - k); q.air = true; if (k >= 1) { const e = L.h; q.leap = null; q.flown++; if (e.end) { q.done = true; say('done'); return q; } q.y = Math.max(q.y, 0); q.vy = -6; say('through'); } }
    else { if (!q.air) { if (q.y > floor + .01) { q.air = true; q.coy = .1; q.vy = 0; } }
      const lip = c.holes.find(h => h.leap && q.s > h.a - 7.5 && q.s < h.a + 1.5);
      if (q.buf > 0 && (!q.air || q.coy > 0)) { if (lip) { q.leap = { a: q.s, len: lip.b - q.s, up: 7 * lip.leap, y0: q.y, h: lip, T: 0 }; say('leap'); q.air = true; } else { q.vy = JUMP; say('jump'); q.air = true; } q.buf = 0; q.coy = 0; q.slide = 0; }
      else if (q.bufS > 0) { if (q.air && q.coy <= 0) q.vy = Math.min(q.vy, -15); else if (!q.air) { q.slide = SLIDE; q.bufS = 0; say('slide'); } }
      if (q.coy > 0) q.coy -= dt;
      if (q.air && !q.leap) { q.vy -= G * dt; q.y += q.vy * dt; if (q.y <= floor && q.vy <= 0 && q.y > floor - 1.1) { say('land', -q.vy); q.y = floor; q.air = false; q.vy = 0; } if (q.y < -5) { q.dead = 'fell'; say('dead', 'fell'); return q; } } } }
  // bumps
  const top = q.y + (q.slide > 0 ? LOW : HIGH); if (q.safe <= 0 && !q.leap) for (const o of c.solids) { if (q.broke.has(o.id) || !near(o, q, .15)) continue; if (!standing(o, q) || o.gate !== undefined) continue;
    if (o.k === 'hand') { const a = handAt(o, q); if (Math.abs(-Math.sin(a) * q.x + Math.cos(a) * q.y) > o.h / 2 + .45) continue; } const up = height(o, q), y0 = o.y + up, y1 = y0 + o.h; const r = q.fall ? .55 : HALF - .06; if (Math.abs(q.x - place(o, q)) > o.w / 2 + r) continue;
    if (o.k === 'hand' ? false : q.fall ? q.y + r < y0 || q.y - r > y1 : q.y >= y1 - .32 || top - .1 < y0) continue; q.broke.add(o.id); q.knocks++; q.hurt = .55; q.safe = 1.25; say('hit', o); if (q.knocks >= q.max) { q.dead = 'crushed'; say('dead', 'crushed'); return q; } break; }
  // near misses are what cinema is for
  for (const o of c.solids) if (!q.broke.has(o.id) && !q.fired.has(o.id) && q.s > o.s + o.d / 2 + .1 && q.s < o.s + o.d / 2 + 2) { q.fired.add(o.id); const gx = Math.abs(q.x - place(o, q)) - o.w / 2; if (gx < .95 && (o.amp || o.drop || q.fall && Math.abs(q.y - o.y - o.h / 2) < o.h / 2 + 1)) say('close', o); }
  for (let i = 0; i < c.stamps.length; i++) { const t = c.stamps[i]; if (t.s > q.s + 2) break; if (t.s < q.s - 2 || q.got.has(i)) continue; const dy = q.fall ? t.y - q.y : t.y - (q.y + (q.slide > 0 ? .4 : .9)); if (Math.abs(t.s - q.s) < 1 + v * dt && Math.abs(t.x - q.x) < (q.fall ? 1.7 : 1.05) && Math.abs(dy) < (q.fall ? 1.7 : 1.1)) { q.got.add(i); say('stamp', i); } }
  for (const g of c.gates) if (!q.fired.has(g) && q.s >= g.bell - 9) { q.fired.add(g); say('bell', g); }
  for (const g of c.bells) if (!q.fired.has(g) && q.s >= g.s) { q.fired.add(g); if (Math.abs(q.x - g.x) > 1.5) { q.dead = 'paradox'; say('dead', 'paradox'); return q; } say('bell', g); }
  for (let k = q.mark + 1; k < c.marks.length; k++) if (q.s >= c.marks[k]) { q.mark = k; q.knocks = Math.max(0, q.knocks - 1); say('mark', k); }
  if (c.end && q.s >= c.end) { q.done = true; say('done'); }
  return q; }
return { segOf, isFall, world, fold, standing, handAt, open, CH, KIND, FALL, chapter, start, step, speed, place, height, slowed, hole, clamp, lerp, rng, G, JUMP };
})();
if (typeof module !== 'undefined') module.exports = Sim;
