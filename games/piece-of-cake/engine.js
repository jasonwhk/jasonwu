// The drive itself, without any drawing: the road, the traffic, the car and the cake.
import { PLACES, at } from './places.js';
export const SEG = 4, HALF = 5.5, LANES = [-3.65, 0, 3.65], TOP = 56, TIERS = 5, DT = 1 / 120;
const WIDEN = 34, SPLIT = 92, APART = 48, RUNOUT = 60;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = t => t * t * (3 - 2 * t);
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* How each side of the road falls or rises: [metres from the edge of the road, height, kind of ground]. */
const wave = (i, k) => .5 + .5 * Math.sin(i * .043 + k * 2.1) * Math.cos(i * .017 + k * 1.3);
const SIDES = {
  quay: (i, y) => [[1.2, 0, 'verge'], [1.2, .7, 'dark'], [1.6, .7, 'wall'], [1.9, -y, 'dark'], [3.4 + wave(i * 5, 1), -y, 'foam']],
  cliff: (i, y) => [[1.5, 0, 'verge'], [1.5, .7, 'dark'], [1.9, .7, 'wall'], [3 + 3 * wave(i * 3, 2), -y * .5, 'dark'], [5 + 5 * wave(i * 3, 1), -y, 'ground'], [8 + 6 * wave(i * 3, 1), -y, 'foam']],
  town: () => [[3.4, 0, 'verge'], [60, 0, 'ground']],
  beach: (i, y) => [[2, 0, 'verge'], [26 + 8 * wave(i, 1), .5 - y, 'ground'], [30 + 9 * wave(i, 1), .1 - y, 'foam']],
  dunes: i => [[3, 0, 'verge'], [16, 1 + 1.5 * wave(i, 1), 'ground'], [40, 4 + 6 * wave(i, 2), 'ground2'], [90, 3, 'ground']],
  land: i => [[2.5, 0, 'verge'], [14, -1.5 * wave(i, 3), 'ground'], [40, -7 - 6 * wave(i, 1), 'ground2'], [120, -18, 'ground']],
  terrace: i => [[2.4, 0, 'verge'], [2.7, 1.3, 'dark'], [11, 1.4, 'ground'], [11.3, 3.4, 'dark'], [22, 3.6, 'ground2'], [22.4, 6.4, 'dark'], [38, 7 + 4 * wave(i, 2), 'ground'], [80, 18 + 6 * wave(i, 2), 'ground2']],
  rock: i => [[2.6, 0, 'verge'], [5 + wave(i * 3, 1), 6 + 5 * wave(i * 2, 1), 'dark'], [12, 12 + 9 * wave(i, 2), 'ground'], [40, 26 + 14 * wave(i, 3), 'ground2']],
  rows: i => { const out = [[2.6, 0, 'verge']]; for (let k = 0; k < 10; k++) { const x = 3 + k * 3.1, h = (x - 3) * .16 * (wave(i, 2) - .3); out.push([x + 2, h + .75, k % 2 ? 'row1' : 'row2'], [x + 3.1, h + .1, 'row3']); } out.push([110, 7 * wave(i, 2), 'ground']); return out; },
  marsh: (i, y) => [[2, 0, 'verge'], [4 + 5 * wave(i * 2, 1), .1 - y, 'ground'], [5.5 + 6 * wave(i * 2, 1), -y, 'foam']],
  forest: i => [[2.4, 0, 'verge'], [12, .8 + 1.4 * wave(i, 1), 'ground'], [34, 5 + 6 * wave(i, 2), 'ground2'], [100, 16, 'ground']],
  snow: i => [[1.6, .2, 'verge'], [2.6, 1.1, 'wall'], [12, 1.6 + 2 * wave(i, 1), 'ground'], [34, 8 + 8 * wave(i, 2), 'ground2'], [100, 26, 'ground']],
  middle: () => [],
};
/* Sides with a wall or a drop that the car cannot cross, and how far out it is. */
const EDGE = { quay: .4, cliff: .7, town: 2.4, terrace: 1.5, rock: 1.8, snow: 1.1, marsh: 2.6 };
export const seaOn = side => ['quay', 'cliff', 'beach', 'marsh'].includes(side);

export function newRun(seed = 1, start = 0) {
  const g = { segs: [], place: start, route: [start], x: 0, z: 30 * SEG, v: 0, vx: 0, lean: 0, dlean: 0, over: 0, tiers: TIERS, safe: 0, time: PLACES[start].time, score: 0, t: 0, cars: [], side: 0, state: 'go', events: [], rand: dice(seed), grip: 0, rough: 0, scrape: 0, close: 0, lost: 0, hits: 0, passed: 0 };
  lay(g, start, 0, 14);
  return g;
}
/* Adds a place to the end of the road. */
function lay(g, p, base, y) {
  const P = PLACES[p], from = g.segs.length, rand = dice(p * 97 + 5), last = P.row === 3;
  const add = o => { const i = g.segs.length; g.segs.push({ i, p, base, y, bend: 0, d: 0, props: [], left: P.left, right: P.right, ...o }); };
  for (const [n, k, up] of P.road) {
    const y0 = y, low = seaOn(P.left) || seaOn(P.right) ? 3.2 : 0;
    for (let j = 0; j < n; j++) { y = Math.max(low, y0 + up * ease((j + 1) / n)); add({ bend: k / 1000 * ease(clamp(Math.min(j, n - 1 - j) / (n * .22), 0, 1)) }); }
  }
  const end = g.segs.length;
  if (last) { for (let j = 0; j < RUNOUT + 130; j++) add({}); g.finish = end; g.segs[end].gate = 'finish'; g.fork = Infinity; }
  else {
    for (let j = 0; j < WIDEN; j++) add({ d: HALF * ease((j + 1) / WIDEN) });
    g.fork = g.segs.length;
    for (let j = 0; j < SPLIT; j++) { const t = (j + 1) / SPLIT; add({ d: HALF + (APART - HALF) * ease(t), apart: true }); }
    g.finish = Infinity;
    g.segs[end - 26].props.push({ name: 'board', x: 0, over: true, to: [at(P.row + 1, P.col), at(P.row + 1, P.col + 1)] });
    g.segs[g.fork + 9].props.push({ name: 'split', x: 0, hit: 1 });
    for (let j = 20; j < SPLIT; j += 3) { const s = g.segs[g.fork + j], gap = s.d - HALF; if (gap > 4) for (const q of [-1, 1]) s.props.push({ name: ['bush', treeOf(P)][j % 2], x: q * rand() * (gap - 3), mid: true, size: .8 + rand() * .4 }); }
  }
  g.from = from; g.end = end; if (from) g.segs[from + 2].gate = 'check';
  for (const [a, n] of P.tunnels || []) for (let j = 0; j < n; j++) { const s = g.segs[from + a + j]; s.tunnel = 1; if (!j) s.mouth = 1; }
  /* What stands beside the road. */
  for (let i = from + (from ? 6 : 0); i < g.segs.length; i++) {
    const s = g.segs[i];
    if (s.tunnel || g.segs[i + 1]?.tunnel) continue;
    for (const q of [-1, 1]) {
      const kind = q < 0 ? s.left : s.right, water = kind === 'quay' || kind === 'cliff';
      if (kind === 'town') { const block = i % 26; if (block < 22 && !s.gate) s.house = { n: Math.floor(i / 26) * 7 + Math.floor(block / 4.5), end: block === 0, first: Math.floor(block / 4.5) !== Math.floor((block - 1) / 4.5) }; }
      P.near.forEach(([name, every, x, spread], k) => {
        if (water && !['lamp', 'gull'].includes(name)) return;
        if (kind === 'beach' && name === 'hut' || kind === 'dunes' && name === 'parasol') return;
        if ((i + k * 3 + (q > 0 ? every >> 1 : 0)) % every) return;
        if (P.id === 'harbour' && name === 'palm') x = 2;
        if (kind === 'rock' && name !== 'bush') x = 7;
        s.props.push({ name, x: q * (HALF + s.d + x + rand() * spread), q, size: .85 + rand() * .35, flip: rand() < .5, kind: Math.floor(rand() * 4) });
      });
      if (water) for (const [name, every, x, spread] of P.sea2 || []) if (Math.floor(rand() * every) === 0) s.props.push({ name, x: q * (HALF + s.d + x + rand() * spread), q, afloat: true, size: .8 + rand() * .7, flip: rand() < .5, kind: Math.floor(rand() * 4) });
    }
    if (Math.abs(s.bend) > .0075 && i % 4 === 0) s.props.push({ name: 'arrow', x: -Math.sign(s.bend) * (HALF + .9), flip: s.bend < 0, size: 1 });
  }
  let n = from; for (const [len, k] of P.road) { if (Math.abs(k) > 8 && n - 22 > from) g.segs[n - 22].props.push({ name: 'warn', x: HALF + 1.2, flip: k < 0, size: 1 }); n += len; }
  /* The shape of the land, kept with every piece. */
  for (let i = from; i < g.segs.length; i++) { const s = g.segs[i]; const grow = from ? ease(clamp((i - from) / 34, 0, 1)) : 1; for (const [k, side] of [['L', s.left], ['R', s.right]]) s[k] = SIDES[side](i, s.y).map(([x, h, col]) => [x, h > 1 ? 1 + (h - 1) * grow : h, col]); }
  if (last) party(g, P);
}
const treeOf = P => ({ snow: 'fir', woods: 'maple', lemons: 'lemon', vines: 'olive', beach: 'palm', harbour: 'palm' })[P.id] || 'cypress';
function party(g, P) {
  const f = g.finish + 24;
  g.stop = (f - 5) * SEG; g.segs.slice(f - 12, f + 60).forEach(s => { s.props = s.props.filter(p => p.afloat || Math.abs(p.x) > 14); });
  for (let i = g.finish - 40; i < f + 3; i += i > f - 7 ? 1 : 2) for (const q of [-1, 1]) if ((i + (q > 0 ? 1 : 0)) % 4 < 2) { const s = g.segs[i]; s.props = s.props.filter(p => p.afloat || p.q !== q || Math.abs(p.x) > 10); s.props.push({ name: 'guest', x: q * (HALF + .8 + (i * 7 % 5) * .06), kind: (i * 3 + (q > 0 ? 5 : 0)) % 6, size: 1 }); }
  g.segs[f].props.push({ name: 'arch', x: 0, size: 1 }, { name: 'couple', x: 0, size: 1 });
  g.segs[f + 12].props.push({ name: 'party-' + P.party, x: 0, size: 1 });
}

export const segAt = (g, z) => g.segs[clamp(Math.floor(z / SEG), 0, g.segs.length - 1)];
const spread = (g, z) => { const i = clamp(Math.floor(z / SEG), 0, g.segs.length - 2), a = g.segs[i], b = g.segs[i + 1], f = z / SEG - i; return (a.base === b.base ? a.d + (b.d - a.d) * f : a.d); };
/* Middle of the road for someone who keeps to one side of a fork. Before the fork both sides are the same road. */
export function middle(g, z, side) { const s = segAt(g, z); return s.base + side * spread(g, z); }

function drop(g, why) {
  if (g.safe > 0 || g.state !== 'go') return;
  g.safe = 1.8; g.over = 0;
  if (g.tiers > 0) { g.tiers--; g.lost++; g.events.push(['drop', why, Math.sign(g.lean) || 1]); } else g.events.push(['bump']);
}
function traffic(g, dt) {
  const P = PLACES[g.place], ahead = 400, r = g.rand;
  for (const c of g.cars) {
    c.z += c.v * dt; c.blink = Math.max(0, c.blink - dt);
    if (c.to !== undefined && c.blink < .7) { c.lane += clamp(c.to - c.lane, -2.2 * dt, 2.2 * dt); if (c.lane === c.to) c.to = undefined; }
    if (c.push) { c.lane = clamp(c.lane + c.push * dt, -4.4, 4.4); c.push *= 1 - 3 * dt; }
    /* nobody runs into the one in front */
    for (const o of g.cars) if (o !== c && o.side === c.side && o.z > c.z && o.z - c.z < 13 && Math.abs(o.lane - c.lane) < 2.4) c.v = Math.min(c.v, o.v);
    if (c.turns && c.to === undefined && c.z - g.z < 120 && c.z - g.z > 60 && r() < dt * .8) { const l = LANES[1]; const to = Math.abs(c.lane) > 1 ? l : LANES[r() < .5 ? 0 : 2]; if (!g.cars.some(o => o !== c && Math.abs(o.z - c.z) < 26 && Math.abs(o.lane - to) < 2)) { c.to = to; c.blink = 1.7; c.turns = false; } }
  }
  /* three abreast would shut the road: the last one drops back */
  for (const c of g.cars) if (c.z - g.z > 30) { const pack = g.cars.filter(o => o !== c && o.side === c.side && o.z >= c.z && o.z - c.z < 30 && Math.abs(o.lane - c.lane) > 2); if (pack.some(o => pack.some(q => Math.abs(q.lane - o.lane) > 2))) c.v = Math.max(13, c.v - 9 * dt); }
  const last = (g.segs.length - 2) * SEG;
  g.cars = g.cars.filter(c => c.z > g.z - 30 && c.z < Math.min(g.z + ahead + 60, last) && (c.z < g.finish * SEG - 40 || g.finish === Infinity) && !(segAt(g, c.z).p !== segAt(g, g.z).p && g.side && c.side !== g.side && c.z > (g.fork + SPLIT) * SEG));
  g.next = (g.next ?? 60) - g.v * dt;
  if (g.next <= 0 && g.state === 'go') {
    const z = g.z + ahead, gap = 1000 / (P.cars * 5.2);
    g.next = gap * (.55 + r() * .9);
    if (z < last && z < g.finish * SEG - 260) {
      const lane = Math.floor(r() * 3), near = g.cars.filter(c => Math.abs(c.z - z) < 24);
      if (near.length < 2 && !near.some(c => Math.abs(c.lane - LANES[lane]) < 3)) {
        const kinds = P.snow ? ['small', 'camper', 'plough', 'bus', 'small'] : P.row === 0 ? ['small', 'scooter', 'small', 'camper'] : ['small', 'scooter', 'camper', 'bus', 'hay', 'oranges', 'small'];
        const kind = kinds[Math.floor(r() * kinds.length)], half = { small: .85, scooter: .4, camper: 1, bus: 1.25, hay: 1.2, oranges: 1.1, plough: 1.35 }[kind];
        const v = { scooter: 21, hay: 18, plough: 18, bus: 21, camper: 22, small: 24, oranges: 20 }[kind] + r() * 3 + P.row;
        g.cars.push({ z, lane: LANES[lane], v, kind, half, tint: Math.floor(r() * 5), side: z > g.fork * SEG && g.side ? g.side : r() < .5 ? -1 : 1, blink: 0, turns: P.row > 0 && r() < .15 + P.row * .1, seen: false });
      }
    }
  }
}

/* input: steer from -1 to 1, brake true or false */
export function step(g, input, dt = DT) {
  g.t += dt; g.safe = Math.max(0, g.safe - dt); g.grip = g.rough = 0; g.scrape = Math.max(0, g.scrape - dt * 4);
  const s = segAt(g, g.z), slope = (segAt(g, g.z + SEG).y - s.y) / SEG, oldM = middle(g, g.z, g.side), i = s.i;
  /* speed */
  let pull = 15 * (1 - Math.pow(g.v / TOP, 1.6)) - slope * 14;
  if (input.brake) pull = -30;
  if (g.state === 'end') { const left = g.stop - g.z; pull = left < g.v * g.v / 36 + 2 ? -g.v * g.v / Math.max(2, 2 * left) : g.v < 14 ? 8 : 0; }
  if (g.state === 'late') pull = -13;
  /* sideways: steering against the pull of the bend */
  const d = s.d, rel = g.x - oldM, wide = !g.side && d > 0 ? HALF + d : HALF, off = Math.abs(g.side ? rel : g.x - s.base) - wide;
  if (off > -.7) { g.rough = Math.min(1, g.v / 25); if (off > 0 && g.v > 24) pull = Math.min(pull, -34); }
  g.v = clamp(g.v + pull * dt, 0, TOP + 4); if (g.state !== 'go' && g.v < .4) g.v = 0;
  const steer = g.state === 'end' ? clamp((oldM - g.x) * .25, -1, 1) : clamp(input.steer || 0, -1, 1);
  const want = steer * 10.5 * Math.min(1, g.v / 22), before = g.vx;
  g.vx += (want - g.vx) * Math.min(1, dt * 9);
  let bend = s.bend; if (s.apart && g.side) { const a = g.segs[i - 1].d, b = s.d, c = g.segs[Math.min(i + 1, g.segs.length - 1)]; bend += c.apart ? g.side * (c.d - 2 * b + a) / (SEG * SEG) : 0; }
  const side = bend * g.v * g.v;
  g.z += g.v * dt;
  if (!g.side && g.z >= g.fork * SEG) choose(g);
  g.x += (g.vx - side * .3) * dt + (g.side ? middle(g, g.z, g.side) - oldM : 0);
  if (g.side && g.z >= (g.fork0 + SPLIT) * SEG) { g.side = 0; }
  walls(g, dt);
  /* The cake leans out of the bend, and a quick swerve sets it swinging. */
  const limit = 17.5 + (TIERS - g.tiers) * .9, push = -side / limit - (g.vx - before) / dt * .0062, rough = g.rough * (Math.sin(g.t * 31) + Math.sin(g.t * 19)) * .5;
  g.dlean += ((push - g.lean) * 52 - g.dlean * 7.2 + rough * 14) * dt; g.lean = clamp(g.lean + g.dlean * dt, -1.35, 1.35);
  g.grip = Math.abs(side) / limit;
  if (Math.abs(g.lean) > 1 && g.state === 'go') { g.over += dt; if (g.over > .3) { drop(g, 'lean'); g.v *= .4; g.dlean *= -.2; g.lean *= .35; } } else g.over = Math.max(0, g.over - dt * 2);
  /* traffic */
  traffic(g, dt);
  for (const c of g.cars) {
    const dz = c.z - g.z, dx = middle(g, c.z, c.side) + c.lane - g.x;
    if (g.side && c.side !== g.side && segAt(g, c.z).apart) continue;
    if (dz > -1 && dz < 3.6 && Math.abs(dx) < c.half + .78 && g.v > c.v && g.state === 'go') {
      const kick = g.v - c.v; g.v = c.v * .55; c.v += Math.min(9, kick * .3); c.push = Math.sign(dx || 1) * 4; g.hits++; g.lean += Math.sign(dx || 1) * .3; g.events.push(['hit', c.kind]); if (kick > 7) drop(g, 'hit'); c.seen = true;
    } else if (!c.seen && dz < -1.5) {
      c.seen = true; g.passed++;
      if (Math.abs(dx) < c.half + 1.75 && g.v - c.v > 9 && g.state === 'go') { g.close++; const pts = Math.min(5, g.close) * 200; g.score += pts; g.events.push(['close', pts, c.kind]); }
    }
  }
  /* things beside the road */
  if (g.safe <= 0 && g.state === 'go') for (const n of [0, 1]) for (const p of (g.segs[i + n]?.props || [])) {
    if (p.afloat || p.over || ['bush', 'reeds', 'gull', 'mushroom', 'guest', 'arch', 'couple', 'arrow', 'warn', 'pole'].includes(p.name) || p.name.startsWith('party')) continue;
    const q = g.segs[i + n], px = q.base + p.x, pz = q.i * SEG;
    if (Math.abs(pz - g.z) < 2.4 && Math.abs(px - g.x) < .95 + (p.hit || .25)) { g.v *= .3; g.hits++; g.events.push(['crash', p.name]); drop(g, 'crash'); g.safe = 1.8; g.vx = -Math.sign(px - (middle(g, g.z, g.side))) * 6; break; }
  }
  if (g.state === 'go') {
    g.score += g.v * dt * (1 + g.tiers) * .5; g.time -= dt;
    const now = segAt(g, g.z);
    if (now.p !== g.place) { g.place = now.p; g.route.push(now.p); const back = g.tiers < TIERS; if (back) g.tiers++; const extra = PLACES[now.p].time; g.time += extra; g.events.push(['check', extra, back]); g.close = 0; }
    if (g.z >= g.finish * SEG) { g.state = 'end'; g.left = Math.max(0, g.time); g.bonus = Math.floor(g.left) * 200 + g.tiers * 3000; g.score += g.bonus; g.events.push(['finish']); }
    else if (g.time <= 0) { g.time = 0; g.state = 'late'; g.events.push(['late']); }
  } else if (g.v === 0 && !g.done) { g.done = true; g.events.push([g.state === 'end' ? 'arrived' : 'stopped']); }
}
function choose(g) {
  const s = segAt(g, g.z), P = PLACES[g.place]; g.side = g.x < s.base ? -1 : 1; g.fork0 = g.fork;
  const next = at(P.row + 1, P.col + (g.side > 0 ? 1 : 0)), base = s.base + g.side * APART, y = g.segs[g.segs.length - 1].y;
  g.events.push(['turn', next]);
  lay(g, next, base, y);
}
function walls(g, dt) {
  const s = segAt(g, g.z), m = middle(g, g.z, g.side);
  for (const q of [-1, 1]) {
    const inner = g.side && s.apart && q === -g.side, kind = q < 0 ? s.left : s.right;
    const far = s.tunnel ? .9 : inner ? 7 : EDGE[kind] ?? 9, at = g.side ? HALF + far : HALF + s.d + far, x = g.side ? g.x - m : g.x - s.base;
    if (x * q > at) { g.x -= (x * q - at) * q; if (g.vx * q > 0) g.vx = 0; if (g.v > 8) { if (g.scrape <= 0) g.events.push(['scrape']); g.scrape = 1; g.v -= 16 * dt; g.lean += -q * Math.sin(g.t * 40) * dt * 2; } }
  }
}
