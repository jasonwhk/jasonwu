// The rules of the lawn, without any drawing. A square is a number: x + y * w.

export const LAWNS = {
  front: { t: 'Front lawn', w: 8, h: 10, n: 11 },
  back: { t: 'Back garden', w: 10, h: 13, n: 24 },
  meadow: { t: 'Meadow', w: 14, h: 20, n: 53 },
  daily: { t: 'Lawn of the day', w: 10, h: 13, n: 23 },
};

export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const nets = {};
/** For every square, the squares that touch it. */
export function net(w, h) {
  return nets[w + 'x' + h] ||= Array.from({ length: w * h }, (_, i) => {
    const x = i % w, y = i / w | 0, out = [];
    for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (a >= 0 && b >= 0 && a < w && b < h && (a !== x || b !== y)) out.push(a + b * w);
    return out;
  });
}

/**
 * What a careful player can be sure of. `open` says which squares are cut, `known` which ones surely hide a skunk.
 * Returns steps { safe, skunks, why, rule }, easiest kind first, and none when only a guess is left.
 */
export function think({ w, h, n, num, near }, open, known) {
  const facts = [], steps = [];
  let tall = 0, found = 0;
  for (let i = 0; i < w * h; i++) {
    if (known[i]) { found++; continue; }
    if (!open[i]) { tall++; continue; }
    if (!num[i]) continue;
    const rest = near[i].filter(j => !open[j] && !known[j]);
    if (rest.length) facts.push({ i, rest, need: num[i] - near[i].filter(j => known[j]).length });
  }
  for (const f of facts) {
    if (f.need === 0) steps.push({ safe: f.rest, skunks: [], why: [f.i], rule: 'full' });
    else if (f.need === f.rest.length) steps.push({ safe: [], skunks: f.rest, why: [f.i], rule: 'all' });
  }
  if (steps.length) return steps;
  if (tall && (n === found || n - found === tall)) {
    const rest = [...Array(w * h).keys()].filter(i => !open[i] && !known[i]);
    return [n === found ? { safe: rest, skunks: [], why: [], rule: 'none left' } : { safe: [], skunks: rest, why: [], rule: 'only skunks' }];
  }
  // Two numbers side by side: if b needs so many more than a that all of b's own squares are full, a's own squares are empty.
  for (const a of facts) for (const b of facts) {
    if (a === b || Math.abs(a.i % w - b.i % w) > 2 || Math.abs((a.i / w | 0) - (b.i / w | 0)) > 2) continue;
    const onlyB = b.rest.filter(j => !a.rest.includes(j));
    if (onlyB.length === b.rest.length || b.need - a.need !== onlyB.length) continue;
    const onlyA = a.rest.filter(j => !b.rest.includes(j));
    if (onlyA.length || onlyB.length) steps.push({ safe: onlyA, skunks: onlyB, why: [a.i, b.i], rule: 'pair' });
  }
  return steps;
}

const count = (skunk, near) => near.map((s, i) => skunk[i] ? -1 : s.filter(j => skunk[j]).length);

/** Cut from one square on: a square with no skunks around it opens its neighbours too. */
function flood(from, num, near, open, blocked) {
  const out = [], todo = [from];
  while (todo.length) {
    const i = todo.shift();
    if (open[i] || blocked?.[i]) continue;
    open[i] = 1; out.push(i);
    if (num[i] === 0) todo.push(...near[i]);
  }
  return out;
}

/** Can this lawn be finished from `start` without a single guess? */
export function fair(size, skunk, start) {
  const near = net(size.w, size.h), num = count(skunk, near), total = size.w * size.h;
  const open = new Uint8Array(total), known = new Uint8Array(total), L = { ...size, num, near };
  let left = total - size.n - flood(start, num, near, open).length;
  while (left) {
    const steps = think(L, open, known);
    if (!steps.length) return false;
    for (const s of steps) { for (const i of s.skunks) known[i] = 1; for (const i of s.safe) left -= flood(i, num, near, open).length; }
  }
  return true;
}

/** Hide the skunks so that the first cut opens a patch and logic is enough for the rest. */
export function hide(size, start, seed) {
  const rnd = dice(seed), total = size.w * size.h, keep = new Set([start, ...net(size.w, size.h)[start]]);
  const spots = [...Array(total).keys()].filter(i => !keep.has(i));
  let skunk;
  for (let tries = 0; tries < 6000; tries++) {
    for (let k = 0; k < size.n; k++) { const r = k + Math.floor(rnd() * (spots.length - k)); [spots[k], spots[r]] = [spots[r], spots[k]]; }
    skunk = new Uint8Array(total);
    for (let k = 0; k < size.n; k++) skunk[spots[k]] = 1;
    if (fair(size, skunk, start)) return { skunk, tries: tries + 1, fair: true };
  }
  return { skunk, tries: 6000, fair: false };
}

export class Lawn {
  constructor(kind, seed) {
    Object.assign(this, { kind, seed, ...LAWNS[kind] });
    this.near = net(this.w, this.h); this.total = this.w * this.h;
    this.open = new Uint8Array(this.total); this.mark = new Uint8Array(this.total); this.awake = new Uint8Array(this.total);
    this.skunk = this.num = null; this.start = -1; this.t = 0; this.woken = 0; this.hints = 0; this.state = 'new';
    if (kind === 'daily') this.cut(Math.floor(this.w / 2) + this.w * Math.floor(this.h / 2));
  }
  /** Skunks not marked yet. Goes below zero with too many marks. */
  get left() { return this.n - this.woken - this.mark.reduce((a, b) => a + b, 0); }
  plant(start) {
    this.start = start; this.skunk = hide(this, start, this.seed).skunk; this.num = count(this.skunk, this.near);
    this.mark.fill(0); this.state = 'play';
  }
  /** Cut one square. Returns the squares that opened, in order. A skunk that wakes ends in state 'stink'. */
  cut(i) {
    if (this.state === 'new') this.plant(i);
    if (this.state !== 'play' || this.open[i] || this.mark[i] || this.awake[i]) return [];
    if (this.skunk[i]) { this.awake[i] = 1; this.woken++; this.state = 'stink'; this.hit = i; return []; }
    const out = flood(i, this.num, this.near, this.open, this.mark);
    this.check(); return out;
  }
  /** Tap a number whose skunks are all marked, and the rest around it is cut. */
  around(i) {
    if (this.state !== 'play' || !this.open[i] || !this.num[i]) return null;
    const s = this.near[i], marked = s.filter(j => this.mark[j] || this.awake[j]).length;
    if (marked !== this.num[i]) return null;
    const rest = s.filter(j => !this.open[j] && !this.mark[j] && !this.awake[j]), bad = rest.find(j => this.skunk[j]);
    return bad !== undefined ? this.cut(bad) : rest.flatMap(j => this.cut(j));
  }
  flag(i) {
    if (this.state !== 'play' || this.open[i] || this.awake[i]) return false;
    this.mark[i] ^= 1; return true;
  }
  goOn() { if (this.state === 'stink') { this.state = 'play'; this.check(); } }
  check() { if (this.state === 'play' && this.open.reduce((a, b) => a + b, 0) === this.total - this.n) this.state = 'won'; }

  /** The easiest next thing to be sure of, or a mark that is wrong. */
  hint() {
    if (this.state !== 'play') return null;
    const wrong = [...this.mark.keys()].filter(i => this.mark[i] && !this.skunk[i]);
    if (wrong.length) return { rule: 'wrong', why: [], safe: [wrong[0]], skunks: [] };
    const known = this.awake.slice();
    for (;;) {
      const steps = think(this, this.open, known);
      if (!steps.length) return null;
      for (const s of steps) { const fresh = s.skunks.filter(i => !this.mark[i]); if (s.safe.length || fresh.length) return { ...s, skunks: fresh }; }
      for (const s of steps) for (const i of s.skunks) known[i] = 1;
    }
  }
  toJSON() { const { kind, seed, start, t, woken, hints, state, hit } = this; return { kind, seed, start, t, woken, hints, state, hit, open: this.open.join(''), mark: this.mark.join(''), awake: this.awake.join(''), skunk: this.skunk ? this.skunk.join('') : '' }; }
  static from(o) {
    const L = new Lawn(o.kind === 'daily' ? 'back' : o.kind, o.seed), size = LAWNS[o.kind], bits = s => Uint8Array.from(s, Number);
    Object.assign(L, size, { kind: o.kind, start: o.start, t: o.t, woken: o.woken, hints: o.hints, state: o.state, hit: o.hit, open: bits(o.open), mark: bits(o.mark), awake: bits(o.awake) });
    if ([L.open, L.mark, L.awake].some(a => a.length !== L.total) || (o.skunk && o.skunk.length !== L.total)) throw new Error('This lawn does not fit');
    if (o.skunk) { L.skunk = bits(o.skunk); L.num = count(L.skunk, L.near); }
    return L;
  }
}
