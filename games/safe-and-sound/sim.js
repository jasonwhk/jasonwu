// Safe and Sound: the lock and its rules. No screen or sound in here, so it also runs in node.
// x is how far the dial has been turned, in numbers, clockwise positive. The number under the mark is -x, wrapped to the dial.
const Sim = (() => {
const mod = (a, n) => ((a % n) + n) % n;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// L: { n numbers on the dial, k numbers in the code, fakes per number, tol how far past a click still counts, warm, relock, dog, guard: [every, stay], dark }
function build(L, seed = Math.random() * 1e9) { const r = rng(seed), G = { L, n: L.n, k: L.k, x: 0, dir: 1, at: 0, code: [], set: [], ext: 0, back: 0, t: 0, v: 0, strikes: 0, slips: 0, noise: 0, won: false, lost: false, ev: [], cool: 0, watch: null, r };
  if (L.guard) G.watch = { st: 'away', t: L.guard[0] * (.7 + r() * .3), moved: 0 }; next(G); return G; }
// hide the next number somewhere ahead in the direction the dial has to go now
function next(G) { const { n, L, r } = G, far = Math.round(8 + r() * (n - 13)), base = Math.round(G.x); G.gate = base + G.dir * far; G.fakes = []; let tries = 0; while (G.fakes.length < (L.fakes || 0) && tries++ < 200) { const f = Math.round(4 + r() * (n - 6)); if (Math.abs(f - far) > 3 && G.fakes.every(q => Math.abs(q - f) > 3)) G.fakes.push(f); } G.fakes = G.fakes.map(f => base + G.dir * f); G.ext = G.x; G.heard = false; }
const number = (G, x = G.x) => mod(Math.round(-x), G.n);
// the same number comes round again on every turn: the nearest place it sits to x
const near = (G, p, x) => p + Math.round((x - p) / G.n) * G.n;
const EARLY = .35;
function hit(G, p, x) { const d = (x - near(G, p, x - G.dir * G.L.tol / 2)) * G.dir; return d >= -EARLY && d <= G.L.tol; }
const heavy = (G, x) => [G.gate, ...G.fakes].some(p => { const d = (x - near(G, p, x)) * G.dir; return d >= -.1 && d < 1; });
function strike(G, why) { if (G.cool > 0) return; G.cool = 1.5; G.strikes++; G.noise = 0; G.ev.push(['heard', why]); if (G.strikes >= 3) { G.lost = true; G.ev.push(['lost']); } }
function turn(G, dx, dt) { if (!dx || G.won || G.lost) return; const s = Math.sign(dx); if (s === G.dir && heavy(G, G.x)) dx *= .55; const a = G.x, b = G.x + dx, sp = Math.abs(dx) / dt;
  // every number passed makes a sound; true and false clicks only when turning the right way
  for (let i = s > 0 ? Math.floor(a) + 1 : Math.ceil(a) - 1, c = 0; (s > 0 ? i <= b : i >= b) && c < 60; i += s, c++) { let kind = 'tick', w = 0; if (s === G.dir) { if (mod(i - G.gate, G.n) === 0) { kind = 'gate'; G.heard = true; } else if (G.fakes.some(f => mod(i - f, G.n) === 0)) kind = 'fake'; else if (G.L.warm) { const d = (near(G, G.gate, i) - i) * s; if (d > 0 && d < 7) w = 1 - d / 7; } } G.ev.push([kind, sp, w]); }
  G.x = b; if ((b - G.ext) * G.dir > 0) G.ext = b;
  if ((G.ext - b) * G.dir >= .9) { // turned back: whatever the dial was resting on is now locked in
    if (hit(G, G.gate, G.ext)) { G.set.push(number(G, near(G, G.gate, G.ext))); G.dir *= -1; if (G.set.length === G.k) { G.won = true; G.ev.push(['won']); } else { G.ev.push(['set', G.set.length]); next(G); } }
    else if (G.fakes.some(f => hit(G, f, G.ext))) { G.slips++; G.ev.push(['slip']); if (G.L.relock && G.set.length) { G.set.pop(); G.dir *= -1; G.ev.push(['undone']); next(G); } G.ext = b; }
    else G.ext = b; } }
function step(G, dx, dt) { G.cool -= dt; if (G.won || G.lost) return; G.t += dt; const x0 = G.x; turn(G, dx, dt); const m = Math.abs(G.x - x0); G.v += (m / dt - G.v) * Math.min(1, dt * 8);
  if (G.L.dog && !G.won) { G.noise = Math.max(0, G.noise + (G.v > 15 ? (G.v - 15) * .075 : -.45) * dt); if (G.noise >= 1) strike(G, 'dog'); }
  const w = G.watch; if (w && !G.won) { w.t -= dt; if (w.st === 'here' && w.t < G.L.guard[1] - .45) { w.moved += m; if (w.moved > .7) { w.moved = -99; strike(G, 'guard'); } } if (w.t <= 0) { if (w.st === 'away') { w.st = 'near'; w.t = 2.4; G.ev.push(['near']); } else if (w.st === 'near') { w.st = 'here'; w.t = G.L.guard[1]; w.moved = 0; G.ev.push(['here']); } else { w.st = 'away'; w.t = G.L.guard[0] * (.7 + G.r() * .6); G.ev.push(['gone']); } } } }
const stars = G => G.won ? 1 + (!G.strikes && !G.slips) + (G.t <= G.L.par) : 0;
return { build, step, number, stars, mod };
})();
if (typeof module !== 'undefined') module.exports = Sim;
