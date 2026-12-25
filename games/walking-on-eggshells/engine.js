// The rules, with no drawing in them. The world is a grid of 200 by 250 crumbs and moves 20 ticks a second.
// An egg's x is the middle of its feet and y is the row it stands on.
export const W = 200, H = 250, TPS = 20, TALL = 11, SAFE = 50, BRICKS = 12;
export const AIR = 0, CAKE = 1, CHINA = 2, JELLY = 3, BISCUIT = 4;
const STEP = 4;

export function fresh(level) {
  const mask = new Uint8Array(W * H);
  for (const [k, x, y, w, h] of level.blocks) {
    for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) {
      let top = y;
      if (k === '/') top = y + Math.round(h * (1 - (i - x + 1) / w));
      if (k === '\\') top = y + Math.round(h * (i - x) / w);
      for (let j = Math.max(0, top); j < Math.min(H, y + h); j++) mask[j * W + i] = k === 'a' ? AIR : k === 'p' ? CHINA : k === 'j' ? JELLY : CAKE;
    }
  }
  return {
    level, mask, t: 0, eggs: [], laid: 0, home: 0, lost: 0, over: false,
    jobs: { ...level.jobs }, candles: (level.candles || []).map(([x, y]) => ({ x, y, lit: true })), events: [],
  };
}

export const at = (g, x, y) => (x < 0 || x >= W ? CHINA : y < 0 || y >= H ? AIR : g.mask[y * W + x]);
const clear = (g, x, y) => { if (x >= 0 && x < W && y >= 0 && y < H && g.mask[y * W + x] !== CHINA) g.mask[y * W + x] = AIR; };
const say = (g, type, e, more) => g.events.push({ type, x: e.x, y: e.y, e, ...more });

const GROUND = new Set(['walk', 'build', 'shrug']);
export function can(g, e, job) {
  if (e.state === 'gone') return false;
  if (e.state === 'stop') return true; // any tap lets a stopped egg go again, and costs nothing
  if (!g.jobs[job]) return false;
  if (job === 'parasol') return !e.parasol;
  if (job === 'climb') return !e.climber;
  if (job === 'tunnel') return !e.fork && e.state !== 'tunnel';
  if (job === 'stop') return GROUND.has(e.state) || e.state === 'dig' || e.state === 'tunnel';
  if (job === 'dig') return (GROUND.has(e.state) || e.state === 'tunnel') && diggable(g, e);
  if (job === 'stairs') return e.state === 'walk' || e.state === 'shrug' || e.state === 'dig' || e.state === 'tunnel';
  return false;
}
function diggable(g, e) {
  let soft = false;
  for (let i = -4; i <= 4; i++) { const m = at(g, e.x + i, e.y); if (m === CHINA) return false; if (m) soft = true; }
  return soft;
}

export function give(g, e, job) {
  if (!can(g, e, job)) return false;
  if (e.state === 'stop') { e.state = 'walk'; e.d = -e.d; say(g, 'free', e); return true; }
  g.jobs[job]--;
  if (job === 'parasol') e.parasol = true;
  else if (job === 'climb') e.climber = true;
  else if (job === 'tunnel') { if (e.state === 'dig') { e.state = 'tunnel'; e.w = 0; } else e.fork = true; }
  else { e.state = { stop: 'stop', dig: 'dig', stairs: 'build' }[job]; e.n = 0; e.w = 0; }
  say(g, 'job', e, { job });
  return true;
}

function drop(e) { e.state = 'fall'; e.from = e.y; }

function lose(g, e, how) {
  e.state = 'gone'; g.lost++;
  say(g, how, e);
}

// The row an egg would stand on in column x, 'wall' if it can't get in, or null if there is only a drop.
function footing(g, x, y) {
  for (let s = -STEP; s <= STEP; s++) {
    if (!at(g, x, y + s)) continue;
    if (s === -STEP && at(g, x, y - STEP - 1)) return 'wall';
    for (let k = 1; k <= TALL - 2; k++) if (at(g, x, y + s - k)) return 'wall';
    return y + s;
  }
  for (let k = STEP + 1; k <= TALL - 2; k++) if (at(g, x, y - k)) return 'wall';
  return null;
}

function walk(g, e) {
  if (!at(g, e.x, e.y)) {
    // The floor may have been dug away or lowered by a crumb or two.
    let s = 1; while (s <= STEP && !at(g, e.x, e.y + s)) s++;
    if (s > STEP) return drop(e);
    e.y += s;
  }
  const nx = e.x + e.d;
  for (const o of g.eggs) if (o.state === 'stop' && Math.abs(o.y - e.y) < 10 && (o.x - e.x) * e.d > 0 && Math.abs(o.x - nx) <= 5) { e.d = -e.d; return; }
  const f = footing(g, nx, e.y);
  if (f === 'wall') {
    if (e.fork && soft(g, e, 1, 6)) { e.state = 'tunnel'; e.fork = false; e.w = 0; return; }
    if (e.climber && nx >= 0 && nx < W && !at(g, e.x, e.y - TALL)) { e.state = 'climb'; return; }
    e.d = -e.d; return;
  }
  e.x = nx;
  if (f === null) drop(e); else e.y = f;
}

// Is there anything a fork can get through between a and b crumbs ahead?
function soft(g, e, a, b) {
  for (let i = a; i <= b; i++) for (let k = 1; k <= 12; k++) { const m = at(g, e.x + i * e.d, e.y - k); if (m === CHINA) return false; if (m) return true; }
  return false;
}

function fall(g, e) {
  const float = e.parasol && e.y - e.from > 8;
  if (float) e.from = e.y - 9;
  for (let i = 0; i < (float ? 1 : 3); i++) {
    if (at(g, e.x, e.y)) {
      if (e.y - e.from > SAFE && at(g, e.x, e.y) !== JELLY) return lose(g, e, 'splat');
      if (e.y - e.from > SAFE) say(g, 'boing', e);
      e.state = 'walk'; return;
    }
    e.y++;
  }
  if (e.y >= H + TALL) lose(g, e, 'out');
}

function climb(g, e) {
  if (at(g, e.x, e.y - TALL)) { e.d = -e.d; return drop(e); }
  e.y--;
  if (e.y < 4) { e.d = -e.d; return drop(e); }
  if (!at(g, e.x + e.d, e.y - 1)) {
    let room = true;
    for (let k = 1; k <= TALL - 2; k++) if (at(g, e.x + e.d, e.y - k)) room = false;
    if (room) { e.x += e.d; e.state = 'walk'; } else { e.d = -e.d; drop(e); }
  }
}

function dig(g, e) {
  if (++e.w % 3) return;
  let any = false, hard = false;
  for (let i = -4; i <= 4; i++) { const m = at(g, e.x + i, e.y); if (m === CHINA) hard = true; else if (m) any = true; }
  if (hard) { e.state = 'walk'; return say(g, 'clink', e); }
  if (!any) return drop(e);
  for (let i = -4; i <= 4; i++) clear(g, e.x + i, e.y);
  say(g, 'cut', e, { shape: 'dig', px: e.x, py: e.y });
  e.y++;
}

function tunnel(g, e) {
  if (!at(g, e.x, e.y)) return drop(e);
  if (++e.w % 2) return;
  if (!soft(g, e, 1, 9)) {
    for (let i = 1; i <= 6; i++) for (let k = 1; k <= 12; k++) if (at(g, e.x + i * e.d, e.y - k) === CHINA) { e.state = 'walk'; e.d = -e.d; return say(g, 'clink', e); }
    e.state = 'walk'; return;
  }
  for (let i = 0; i <= 5; i++) for (let k = 1; k <= 12; k++) clear(g, e.x + i * e.d, e.y - k);
  say(g, 'cut', e, { shape: 'tunnel', px: e.x, py: e.y, d: e.d });
  const nx = e.x + e.d;
  if (at(g, nx, e.y - 1) === CHINA) { e.state = 'walk'; e.d = -e.d; return say(g, 'clink', e); }
  e.x = nx;
}

function build(g, e) {
  if (e.w === 0 && e.n === BRICKS) { e.state = 'shrug'; e.w = 24; return say(g, 'shrug', e); }
  if (++e.w < 10) return;
  e.w = 0;
  for (let i = -1; i <= 6; i++) for (let k = 1; k <= 2; k++) {
    const x = e.x + i * e.d, y = e.y - k;
    if (x >= 0 && x < W && y >= 0 && !g.mask[y * W + x]) g.mask[y * W + x] = BISCUIT;
  }
  e.n++;
  say(g, 'brick', e, { px: e.x, py: e.y, d: e.d, n: e.n });
  const nx = e.x + 3 * e.d, ny = e.y - 2;
  for (let i = 1; i <= 3; i++) for (let k = 1; k <= TALL - 2; k++) if (at(g, e.x + i * e.d, ny - k)) { // met a wall or a ceiling
    e.y = ny; e.state = 'walk';
    return;
  }
  e.x = nx; e.y = ny;
}

export function tick(g) {
  if (g.over) return;
  const L = g.level;
  if (g.laid < L.eggs && g.t % L.every === 0 && g.t >= 0) {
    const e = { id: g.laid++, x: L.hen[0], y: L.hen[1], d: L.dir || 1, state: 'fall', from: L.hen[1], n: 0, w: 0 };
    g.eggs.push(e); say(g, 'lay', e);
  }
  g.t++;
  for (const c of g.candles) if (c.lit && !at(g, c.x, c.y)) { c.lit = false; say(g, 'snuff', c); }
  for (const e of g.eggs) {
    if (e.state === 'gone') continue;
    e.px = e.x; e.py = e.y;
    if (e.state === 'walk') walk(g, e);
    else if (e.state === 'fall') fall(g, e);
    else if (e.state === 'climb') climb(g, e);
    else if (e.state === 'dig') dig(g, e);
    else if (e.state === 'tunnel') tunnel(g, e);
    else if (e.state === 'build') { if (at(g, e.x, e.y)) build(g, e); else drop(e); }
    else if (e.state === 'shrug') { if (!at(g, e.x, e.y)) drop(e); else if (--e.w <= 0) e.state = 'walk'; }
    else if (e.state === 'stop' && !at(g, e.x, e.y)) drop(e);
    if (e.state === 'gone') continue;
    for (const c of g.candles) if (c.lit && Math.abs(c.x - e.x) <= 4 && e.y > c.y - 17 && e.y - TALL < c.y - 8) { lose(g, e, 'toast'); break; }
    if (e.state === 'gone') continue;
    for (const [x, y, w, h] of L.tea || []) if (e.x >= x && e.x < x + w && e.y - 4 > y && e.y <= y + h + TALL) { lose(g, e, 'plop'); break; }
    if (e.state === 'gone') continue;
    if (e.state !== 'fall' && e.state !== 'climb' && Math.abs(e.x - L.nest[0]) <= 3 && Math.abs(e.y - L.nest[1]) <= 6) {
      e.state = 'gone'; g.home++; say(g, 'home', e);
    }
  }
  if (g.laid === L.eggs && g.eggs.every((e) => e.state === 'gone')) { g.over = true; say(g, 'over', { x: 0, y: 0 }); }
}

// A level's solution is a list of steps, done in order: [job, egg, x, dir, y]. A step happens when that egg walks past x,
// going the way dir says, at about height y. 'free' lets a stopped egg go: ['free', egg, ticks to wait after the last step].
export function follow(g, s) {
  const step = g.level.sol[s.i];
  if (!step) return;
  const [job, id, x, d, y] = step, e = g.eggs[id];
  if (!e) return;
  if (job === 'free') { if (g.t - s.t >= x && e.state === 'stop') { give(g, e, 'free'); s.i++; s.t = g.t; } return; }
  if ((x !== null && e.x !== x) || (d && e.d !== d) || (y && Math.abs(e.y - y) > 7) || !can(g, e, job) || e.state === 'stop') return;
  give(g, e, job); s.i++; s.t = g.t;
}
