// Thumb controls, the same file in After You and Don't Get Up: how far a thumb moves you, how it turns your head, and how the aim helps.
const Thumbs = (() => {
const { hypot, atan2, cos, sin, min, max, abs, exp, PI, round } = Math, wrap = Sim.wrap, sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// the walking thumb: full speed at 40 px, and nearly straight counts as straight
function walk(dx, dy) { const l = hypot(dx, dy); if (l < 6) return [0, 0]; const r = min(1, (l - 6) / 34) ** .85; let a = atan2(dx, -dy); const q = round(a / (PI / 2)) * PI / 2, off = a - q; a = q + Math.sign(off) * max(0, abs(off) - .26) * (PI / 4) / (PI / 4 - .26); return [sin(a) * r, cos(a) * r]; }
// the looking thumb: slow is fine work, a flick turns you round. ms since the last move, so 60 and 120 Hz screens feel the same
let speed = 0, lastT = 0, swipe = 0, pushA = 0, target = null, was = null, snap = 0, lean = 0, off = 0, drop = null;
function start() { speed = 0; lastT = performance.now(); }
function look(dx, dy, now = performance.now()) { const ms = min(50, max(4, now - lastT)); lastT = now; const v = hypot(dx, dy) / ms; speed += (v - speed) * (1 - exp(-ms / 28)); swipe = now; pushA = -dx; const g = (.0036 + .0088 * sm(.12, 1.5, speed)) * (target && speed < 1.2 ? .45 : 1); return [dx * g, dy * g * .62]; }
// pressing Fire or Aim swings onto whoever is near the middle
function grab() { snap = .22; }
function assist(G, o, dt) { const p = G.p, q = Sim.eye(p), now = performance.now(), busy = now - swipe < 90, fast = busy && speed > 1.4; if (!busy) { speed = 0; if (now - swipe > 260) drop = null; } if (snap > 0) drop = null; snap = max(0, snap - dt);
  let b = null, bd = 9; for (const e of G.foes) { if (!Sim.danger(e) || e.plain || e === drop) continue; const d = hypot(e.x - q.x, e.z - q.z); if (d > 18 || d < .3 || !Sim.sees(G, q.x, q.z, e.x, e.z)) continue; const at = atan2(e.x - q.x, e.z - q.z), up = atan2((e.pose === 'duck' ? .68 : 1.02) - Sim.EYE, d), da = wrap(at - p.a), db = up - p.pitch, l = hypot(da, db * .5), cone = (snap > 0 ? .42 : .2) + .22 / d; if (l > cone) continue; const s = l - (target === e ? .08 : 0); if (s < bd) { bd = s; b = { e, at, up, da, db }; } }
  if (!b || fast) { target = was = null; if (!b && o.walking && !o.looking && !o.still) p.pitch += (-.03 - p.pitch) * (1 - exp(-1.8 * dt)); return b ? b.e : null; }
  if (target === b.e && was) { const f = .9; p.a = wrap(p.a + wrap(b.at - was.at) * f); p.pitch += (b.up - was.up) * f; b.da = wrap(b.at - p.a); b.db = b.up - p.pitch; }
  const gone = busy && pushA * b.da < 0; off = gone ? off + dt : busy ? max(0, off - dt * 3) : 0; if (off > .32) { drop = b.e; off = 0; target = was = null; return null; } // pushing steadily away lets go
  target = b.e; was = { at: b.at, up: b.up }; const away = gone, k = snap > 0 ? 15 : (o.fire ? 8 : o.looking || o.walking ? 5.5 : 2) * (away ? .6 * (1 - sm(.05, .13, abs(b.da))) : 1); p.a = wrap(p.a + b.da * (1 - exp(-k * dt))); p.pitch += b.db * (1 - exp(-k * .8 * dt)); return b.e; }
// walking on into a closed door opens it
function door(G, mz, dt) { const d = mz > .6 && Sim.facing(G, 1.05); if (!d || d.to !== 0 || d.lock || d.gone) { lean = 0; return false; } lean += dt; if (lean < .4) return false; lean = -1; return true; }
function clear() { target = was = null; snap = 0; lean = 0; off = 0; drop = null; }
return { walk, start, look, grab, assist, door, clear };
})();
if (typeof module !== 'undefined') module.exports = Thumbs;
