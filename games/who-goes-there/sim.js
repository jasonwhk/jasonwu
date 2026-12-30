// Who Goes There? The rules, without any drawing or sound, so tests can run them in node.
// Angles are radians clockwise seen from above. The guard sits at 0,0; a creature is at angle a, d metres away, h metres up.
const Sim = (() => {
const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), EYE = 1.35, BITE = 1.55, FAR = 7;
// hold: seconds of light until it gives up. speed: metres a second. stride: metres between footsteps. wide: half its width. mid: height of its middle
const KIND = {
  dodo: { size: 0.8, hold: .65, speed: .62, stride: .34, wide: .4, mid: .74 }, mummy: { size: 0.95, hold: 1.7, speed: .46, stride: .5, wide: .35, mid: .95 }, knight: { size: 1.05, hold: .5, speed: 1.15, stride: .62, wide: .38, mid: 1 },
  cat: { size: 0.45, hold: .55, speed: .7, stride: .8, wide: .25, mid: .3 }, ptero: { size: 0.9, hold: .7, speed: 2.2, stride: 0, wide: .7, mid: 0 }, bones: { size: 0.85, hold: .4, speed: .7, stride: .4, wide: .45, mid: .8, dodges: 2 }, mammoth: { size: 1.6, hold: 6, speed: .165, stride: .32, wide: 1.1, mid: 1.3 } };
// max: how many come at once. gap: seconds between arrivals. mix: how often each kind comes. at: arrivals at fixed times. loose: when the torch cuts out
const NIGHTS = [
  { name: 'First shift', len: 48, max: 1, gap: [1.2, 2.2], pace: 0.9, mix: { dodo: 1 }, meet: 'dodo', tip: 'The museum’s dodo can smell your sandwich. Listen, turn round and hold your torch on it until it runs.' },
  { name: 'Two of them', len: 55, max: 2, gap: [2.1, 3.4], pace: 1.1, mix: { dodo: 1 }, tip: 'The louder it is, the closer it is. Deal with the loud one first.' },
  { name: 'Wrapped up', len: 60, max: 2, gap: [2.4, 3.6], pace: 1.15, mix: { dodo: 2, mummy: 2 }, at: [[2, 'mummy']], meet: 'mummy', tip: 'The mummy shuffles and groans. It is slow, but it needs a good long look at your torch.' },
  { name: 'Loose contact', len: 60, max: 2, gap: [2.2, 3.5], pace: 1.2, mix: { dodo: 2, mummy: 1 }, loose: [12, 28, 45], tip: ['Your torch has a loose contact. When it goes out, shake the phone.', 'Your torch has a loose contact. When it goes out, tap the screen or press space.'] },
  { name: 'Knight shift', len: 62, max: 2, gap: [2.2, 3.2], pace: 1.2, mix: { dodo: 2, knight: 2 }, at: [[2, 'knight']], meet: 'knight', tip: 'Clanking means the knight, and he runs. Drop everything and find him.' },
  { name: 'Not the cat', len: 65, max: 2, gap: [2.0, 3.1], pace: 1.3, mix: { dodo: 2, mummy: 1, knight: 1 }, at: [[4, 'cat'], [24, 'cat'], [44, 'cat']], meet: 'cat', tip: 'The little bell is Duchess, the museum cat. Don’t shine at her. Her howl brings everyone closer.' },
  { name: 'Look up', len: 65, max: 3, gap: [2.0, 3.1], pace: 1.25, mix: { dodo: 2, mummy: 1, ptero: 2 }, at: [[2, 'ptero']], meet: 'ptero', tip: 'Flapping comes from above. The pterosaur circles under the ceiling, so point your torch up before it dives.' },
  { name: 'Full of beans', len: 70, max: 3, gap: [1.6, 2.6], pace: 1.3, mix: { dodo: 3, mummy: 2, knight: 1, ptero: 1 }, loose: [20, 48], tip: 'Three at a time tonight. A short look slows one down while you listen for the others.' },
  { name: 'Bone idle', len: 70, max: 3, gap: [2.2, 3.3], pace: 1.3, mix: { dodo: 2, mummy: 1, bones: 2 }, at: [[2, 'bones']], meet: 'bones', tip: 'The skeleton rattles like a xylophone. It slips out of the light twice, so follow the rattle.' },
  { name: 'Cat and bones', len: 72, max: 3, gap: [2.1, 3.1], pace: 1.3, mix: { dodo: 2, knight: 1, bones: 2, ptero: 1 }, at: [[6, 'cat'], [30, 'cat'], [52, 'cat']], loose: [40], tip: 'Bells are Duchess, rattles are bones. Listen before you turn.' },
  { name: 'Open evening', len: 78, max: 3, gap: [1.7, 2.6], pace: 1.35, mix: { dodo: 2, mummy: 2, knight: 2, bones: 1, ptero: 1 }, at: [[34, 'cat']], loose: [25, 55], tip: 'Everybody is hungry, and nobody is tired.' },
  { name: 'Mammoth task', len: 90, max: 3, gap: [1.9, 2.8], pace: 1.35, mix: { dodo: 3, mummy: 1, knight: 1, ptero: 1 }, at: [[5, 'mammoth'], [48, 'mammoth']], loose: [36], meet: 'mammoth', tip: 'Feel the floor shake? The mammoth is slow and needs a lot of light, but it remembers every second of it.' } ];
const ENDLESS = { name: 'Overtime', len: 1e9, max: 2, gap: [2.4, 3.6], pace: 1.15, mix: { dodo: 3, mummy: 2, knight: 2, bones: 1, ptero: 1 }, endless: true, tip: 'No morning tonight. How long does your sandwich last?' };
function make(N) { return { N, t: 0, food: 3, list: [], ev: [], id: 0, wait: 1.6, torch: true, dead: 0, turned: 0, last: null, at: (N.at || []).map(a => a.slice()), loose: (N.loose || []).slice(), caught: 0, over: false, won: false }; }
const height = c => c.k === 'ptero' ? c.h : KIND[c.k].mid, elev = c => Math.atan2(height(c) - EYE, c.d);
function spawn(G, k, yaw, off) { let a, n = 0; const side = Math.random() < .5 - Math.max(-.42, Math.min(.42, G.turned / 9)) ? 1 : -1; // the side that unwinds the guard, so nobody gets dizzy
  do a = yaw + side * rnd(k === 'cat' ? .7 : 1.1, 3.1); while (n++ < 12 && G.list.some(c => Math.abs(wrap(c.a - a)) < .7)); if (off != null) a = yaw + off;
  const c = { k, id: ++G.id, a: wrap(a), d: k === 'ptero' ? 5 : k === 'cat' ? 4.2 : FAR, h: 3.6, st: 'come', heat: 0, lit: false, step: 0, call: .1, left: KIND[k].dodges || 0, dir: side, age: 0 }; G.list.push(c); G.ev.push(['come', c]); return c; }
function pick(mix) { const e = Object.entries(mix); let r = Math.random() * e.reduce((s, x) => s + x[1], 0); for (const [k, w] of e) if ((r -= w) < 0) return k; return e[0][0]; }
const sees = (c, yaw, pitch) => Math.abs(wrap(c.a - yaw)) < .17 + Math.atan(KIND[c.k].wide * .7 / c.d) && Math.abs(pitch - elev(c)) < (c.k === 'ptero' ? .32 : .62);
function step(G, yaw, pitch, dt) { if (G.last != null) G.turned += wrap(yaw - G.last); G.last = yaw; if (G.over) { for (const c of G.list) move(G, c, dt); return; } G.t += dt; const N = G.N, hard = N.endless ? Math.min(1, G.t / 200) : 0, pace = (N.pace || 1) * (1 + hard * .7), max = N.max + (N.endless ? Math.floor(hard * 2.4) : 0);
  if (G.t >= N.len) { G.over = G.won = true; G.ev.push(['won']); for (const c of G.list) c.st = 'flee'; return; }
  while (G.at.length && G.t >= G.at[0][0]) spawn(G, G.at.shift()[1], yaw);
  if (N.endless && G.t > (G.nextCat ??= 30)) { G.nextCat = G.t + rnd(22, 34); spawn(G, 'cat', yaw); } if (N.endless && G.t > (G.nextBig ??= 75)) { G.nextBig = G.t + 70; spawn(G, 'mammoth', yaw); } if (N.endless && G.t > (G.nextOut ??= 40)) { G.nextOut = G.t + rnd(28, 45); G.loose.push(G.t); }
  const busy = G.list.filter(c => c.st === 'come' && c.k !== 'cat' && c.k !== 'mammoth').length; if (busy < max && G.t < N.len - 5 && (G.wait -= dt) < 0) { G.wait = rnd(...N.gap) * (1 - hard * .35) * (busy ? 1 : .6); spawn(G, pick(N.mix), yaw, G.id === 0 && N === NIGHTS[0] ? -1.5 : null); }
  if (G.loose.length && G.torch && G.t >= G.loose[0]) { G.loose.shift(); G.torch = false; G.dead = 0; G.ev.push(['out']); } if (!G.torch) G.dead += dt;
  for (const c of G.list) { c.age += dt; const K = KIND[c.k], on = G.torch && c.st === 'come' && sees(c, yaw, pitch); if (on && !c.lit) G.ev.push(['spot', c]); c.lit = on;
    if (on) { c.heat += dt; if (c.heat >= K.hold) { if (c.k === 'cat') { c.st = 'flee'; G.ev.push(['howl', c]); for (const o of G.list) if (o !== c && o.st === 'come' && o.k !== 'ptero') o.d = Math.max(2.4, o.d - 1.6); }
      else if (c.left > 0) { c.left--; c.heat = 0; c.st = 'dodge'; c.lit = false; c.dir = G.turned > 0 ? -1 : 1; c.to = rnd(1.1, 1.9); G.ev.push(['dodge', c]); } else { c.st = 'flee'; G.caught++; G.ev.push(['caught', c]); } } }
    else if (c.k !== 'mammoth' && c.st === 'come') c.heat = Math.max(0, c.heat - dt * .4); move(G, c, dt, pace); }
  G.list = G.list.filter(c => c.d < 8.4); }
function move(G, c, dt, pace = 1) { const K = KIND[c.k]; let v = 0; if (c.st === 'flee') { c.d += dt * (c.k === 'mammoth' ? 2.2 : 3.6); c.h = Math.min(4.2, c.h + dt * 2); v = 3.6; }
  else if (c.st === 'dodge') { const w = 2.1 * dt; c.a = wrap(c.a + c.dir * w); c.to -= w; c.d = Math.min(6, c.d + dt * .5); v = 2.4; if (c.to <= 0) c.st = 'come'; }
  else if (c.k === 'cat') { if (!c.lit) c.a = wrap(c.a + c.dir * dt * .16); v = c.lit ? 0 : K.speed; if (c.age > 11) c.st = 'flee'; }
  else if (c.k === 'ptero') { v = 1; if (c.age < 9 / pace) { if (!c.lit) c.a = wrap(c.a + c.dir * dt * .3); } else if (!c.lit) { if (!c.dive) { c.dive = true; G.ev.push(['dive', c]); } c.d -= dt * 1.5; c.h -= dt * .95; } }
  else { v = K.speed * pace * (c.lit ? (c.k === 'mammoth' ? 0 : .12) : 1); c.d -= v * dt; }
  c.v = v; if (K.stride && v) { c.step += v * dt; if (c.step > K.stride) { c.step -= K.stride; c.foot = !c.foot; G.ev.push(['step', c]); } } if (c.st === 'come' && (c.call -= dt) < 0) { c.call = c.k === 'ptero' ? .42 : c.k === 'cat' ? rnd(1.6, 2.6) : rnd(2.2, 3.8); G.ev.push(['call', c]); }
  if (!G.over && c.st === 'come' && c.k !== 'cat' && c.d < BITE) { c.st = 'flee'; c.full = true; G.food--; G.ev.push(['bite', c]); if (G.food <= 0) { G.over = true; G.ev.push(['lost']); } } }
function fix(G) { if (G.torch) return false; G.torch = true; G.ev.push(['fixed']); return true; }
return { KIND, NIGHTS, ENDLESS, make, step, fix, spawn, wrap, elev, height, EYE, TAU };
})();
if (typeof module !== 'undefined') module.exports = Sim;
