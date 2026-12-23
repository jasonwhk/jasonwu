'use strict';
/* The electricity. The city is a grid of streets: a crossing is a point [x, y] and cable runs from one crossing to the next.
   Every part has two or more terminals on crossings. solve() works out all voltages and currents (nodal analysis),
   blows what is overloaded, and starts again until nothing changes.

   Parts: src   power source   x, y, w, v volts, max amps, flip (plus on the left)
          load  building       x, y, w, h, kind, v volts it needs, a amps it then takes
          fuse  a amps         res  r ohms         thin  r ohms, a fixed line        sw  a switch
                (these four lie on one street piece from x, y, to the right or, with dir 'v', down)
          two   two-way switch: x, y is the arm, f the side (1 or -1) with the two contacts
          trafo transformer: a winding on either side of the block that has x, y as its lower left corner; n = right / left volts */
const Grid = {
  WIRE: .001, INNER: .01, LIT: .9, BURN: 1.15,
  key: (x, y, v) => (v ? 1000 : 0) + y * 20 + x,
  ends(k) { const v = k >= 1000, q = k % 1000, x = q % 20, y = (q - x) / 20; return v ? [x, y, x, y + 1] : [x, y, x + 1, y]; },
  between: (a, b, c, d) => Grid.key(Math.min(a, c), Math.min(b, d), a === c),
  /* '14 12 32' is a line through those crossings; gives its pieces of street */
  path(s) {
    const p = s.split(' ').map(q => [+q[0], +q[1]]), out = [];
    for (let i = 1; i < p.length; i++) {
      let [x, y] = p[i - 1]; const [c, d] = p[i];
      while (x !== c || y !== d) { const a = x + Math.sign(c - x), b = a === x ? y + Math.sign(d - y) : y; out.push(Grid.between(x, y, a, b)); x = a; y = b; }
    }
    return out;
  },
  terms(p) {
    const { x, y, w = 1 } = p;
    if (p.k === 'src') return p.flip ? [[x + w, y], [x, y]] : [[x, y], [x + w, y]]; // minus first
    if (p.k === 'load') return [[x, y], [x + w, y]];
    if (p.k === 'two') return [[x, y], [x + p.f, y - 1], [x + p.f, y + 1]];
    if (p.k === 'trafo') return [[x, y - 1], [x, y], [x + 1, y - 1], [x + 1, y]];
    return p.dir === 'v' ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]];
  },
  /* the blocks between the streets that a part stands on */
  cells(p) {
    if (p.k === 'two') return [[Math.min(p.x, p.x + p.f), p.y - 1], [Math.min(p.x, p.x + p.f), p.y]];
    if (p.k !== 'src' && p.k !== 'load' && p.k !== 'trafo') return [];
    const out = []; for (let i = 0; i < (p.w || 1); i++) for (let j = 1; j <= (p.h || 1); j++) out.push([p.x + i, p.y - j]);
    return out;
  },
  /* the street pieces where no cable can go */
  taken(level, parts) {
    const no = new Set(), water = new Set((level.water || []).map(String)), { cols, rows } = level;
    const wet = (x, y) => water.has(`${Math.max(0, Math.min(cols - 1, x))},${Math.max(0, Math.min(rows - 1, y))}`);
    if (water.size) for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
      if (x < cols && wet(x, y - 1) && wet(x, y)) no.add(Grid.key(x, y, 0));
      if (y < rows && wet(x - 1, y) && wet(x, y)) no.add(Grid.key(x, y, 1));
    }
    for (const p of parts) {
      const { x, y, w = 1, h = 1 } = p;
      if (p.k === 'src' || p.k === 'load') {
        for (let i = 0; i < w; i++) { no.add(Grid.key(x + i, y, 0)); for (let j = 1; j < h; j++) no.add(Grid.key(x + i, y - j, 0)); }
        for (let i = 1; i < w; i++) { for (let j = 1; j <= h; j++) no.add(Grid.key(x + i, y - j, 1)); no.add(Grid.key(x + i, y, 1)); }
      } else if (p.k === 'two') no.add(Grid.key(Math.min(x, x + p.f), y, 0));
      else if (p.k === 'trafo') { no.add(Grid.key(x, y - 1, 1)); no.add(Grid.key(x + 1, y - 1, 1)); }
      else no.add(Grid.key(x, y, p.dir === 'v'));
    }
    return no;
  },

  /* state[i]: true for an open switch or a line that is down, 0 or 1 for a two-way switch */
  solve(parts, wires, state = {}) {
    const blown = new Map(); let r;
    for (let n = 0; n < 40; n++) {
      r = Grid.once(parts, wires, state, blown);
      let worst = -1, by = 0;
      parts.forEach((p, i) => {
        if (blown.has(i)) return;
        const lim = p.k === 'fuse' ? p.a : p.k === 'src' ? p.max : 0, q = r.parts[i];
        const over = lim ? Math.abs(q.i) / lim > 1.02 && 1000 + Math.abs(q.i) / lim : p.k === 'load' && q.v / p.v > Grid.BURN && q.v / p.v;
        if (over > by) { by = over; worst = i; }
      });
      if (worst < 0) break;
      blown.set(worst, { i: Math.abs(r.parts[worst].i), v: Math.abs(r.parts[worst].v) });
    }
    parts.forEach((p, i) => {
      const q = r.parts[i]; q.blown = blown.get(i);
      if (p.k === 'load') { q.part = q.blown ? 0 : q.v / p.v; q.is = q.part >= Grid.LIT ? 'lit' : q.part > .15 ? 'dim' : 'dark'; }
    });
    r.blown = blown;
    return r;
  },
  once(parts, wires, state, blown) {
    const id = new Map(), up = [], node = (x, y) => { const k = y * 20 + x; if (!id.has(k)) { id.set(k, up.length); up.push(up.length); } return id.get(k); };
    const root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = (a, b) => { up[root(a)] = root(b); };
    const R = [], E = [], T = []; // resistors a b r, sources minus plus v, transformers
    const list = [...wires].map(k => { const [a, b, c, d] = Grid.ends(k), r = [node(a, b), node(c, d), Grid.WIRE]; R.push(r); return [k, r]; });
    const on = parts.map((p, i) => {
      const t = Grid.terms(p).map(q => node(...q));
      if (blown.has(i) || (p.k !== 'two' && state[i])) return { t };
      let r = null;
      if (p.k === 'load') r = [t[0], t[1], p.v / p.a];
      else if (p.k === 'two') r = [t[0], t[state[i] ? 2 : 1], Grid.WIRE];
      else if (p.k === 'src') { E.push([t[0], t[1], p.v]); join(t[0], t[1]); }
      else if (p.k === 'trafo') { T.push([t, p.n]); join(t[0], t[1]); join(t[2], t[3]); return { t, tr: T.length - 1 }; }
      else r = [t[0], t[1], p.r || Grid.WIRE];
      if (r) R.push(r);
      return { t, r };
    });
    for (const [a, b] of R) join(a, b);
    const n = up.length, m = n + T.length, A = Array.from({ length: m }, () => new Float64Array(m + 1));
    const link = (a, b, g) => { A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g; };
    for (const [a, b, r] of R) link(a, b, 1 / r);
    for (const [a, b, v] of E) { link(a, b, 1 / Grid.INNER); A[b][m] += v / Grid.INNER; A[a][m] -= v / Grid.INNER; }
    T.forEach(([t, k], j) => {
      const c = n + j; link(t[0], t[1], 1e-9);
      A[t[0]][c] += k; A[t[1]][c] -= k; A[t[2]][c] -= 1; A[t[3]][c] += 1;
      A[c][t[2]] += 1; A[c][t[3]] -= 1; A[c][t[0]] -= k; A[c][t[1]] += k;
    });
    const tied = new Set(); // every separate circuit gets one point that counts as 0 volts
    for (const e of E) if (!tied.has(root(e[0]))) { tied.add(root(e[0])); A[e[0]][e[0]] += 1; }
    for (let i = 0; i < n; i++) if (!tied.has(root(i))) { tied.add(root(i)); A[i][i] += 1; }
    for (let c = 0; c < m; c++) {
      let p = c; for (let i = c + 1; i < m; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
      [A[c], A[p]] = [A[p], A[c]];
      if (Math.abs(A[c][c]) < 1e-14) continue;
      for (let i = c + 1; i < m; i++) { const f = A[i][c] / A[c][c]; if (f) for (let j = c; j <= m; j++) A[i][j] -= f * A[c][j]; }
    }
    const V = new Float64Array(m);
    for (let c = m - 1; c >= 0; c--) { let s = A[c][m]; for (let j = c + 1; j < m; j++) s -= A[c][j] * V[j]; V[c] = Math.abs(A[c][c]) < 1e-14 ? 0 : s / A[c][c]; }
    const lo = {}, hi = {}; for (let i = 0; i < n; i++) { const q = root(i); lo[q] = Math.min(lo[q] ?? 1e9, V[i]); hi[q] = Math.max(hi[q] ?? -1e9, V[i]); }
    const level = i => { const q = root(i), d = hi[q] - lo[q]; return d < 1 ? null : (V[i] - lo[q]) / d; }; // 0 to 1 within its circuit, null if dead
    return {
      wires: new Map(list.map(([k, [a, b, r]]) => [k, { i: (V[a] - V[b]) / r, c: level(a), v: V[a] - lo[root(a)] }])),
      parts: parts.map((p, i) => {
        const { t, r, tr } = on[i], c = t.map(level), dv = V[t[0]] - V[t[1]];
        if (tr !== undefined) return { v: Math.abs(dv), i: Math.abs(V[n + tr] * p.n), v2: Math.abs(V[t[2]] - V[t[3]]), i2: Math.abs(V[n + tr]), c };
        if (p.k === 'src') return { v: -dv, i: blown.has(i) || state[i] ? 0 : (p.v + dv) / Grid.INNER, c };
        const cur = r ? (V[r[0]] - V[r[1]]) / r[2] : 0;
        return { v: p.k === 'load' ? Math.abs(dv) : dv, i: cur, c };
      }),
    };
  },

  /* Is the level solved? Gives the first thing that is wrong, or null. */
  judge(level, wires) {
    const { parts } = level, now = Grid.solve(parts, wires), bad = parts.findIndex((p, i) => p.k === 'load' && now.parts[i].is !== 'lit');
    if (now.blown.size) return { why: 'blown' };
    const two = parts.map((p, i) => p.k === 'two' ? i : -1).filter(i => i >= 0);
    if (two.length) { // each two-way switch must change the light, whatever the other one does
      const on = [0, 1, 2, 3].map(s => { const r = Grid.solve(parts, wires, { [two[0]]: s & 1, [two[1]]: s >> 1 }); return r.blown.size ? 'blown' : parts.map((p, i) => p.k === 'load' ? r.parts[i].is : '').join(''); });
      if (on.includes('blown')) return { why: 'case', c: { t: 'One position of the switches makes a short circuit.' } };
      if (!on.includes('lit')) return { why: 'load', i: bad };
      return on[0] === on[3] && on[1] === on[2] && on[0] !== on[1] && [on[0], on[1]].sort().join() === 'dark,lit' ? null : { why: 'case', c: { t: 'It lights up, but not every flip of a switch changes it yet. Try them.' } };
    }
    if (bad >= 0) return { why: 'load', i: bad };
    if (level.guard) {
      const r = Grid.solve(parts, wires, Object.fromEntries(parts.map((p, i) => [i, p.k === 'fuse']))), i = parts.findIndex((p, i) => p.k === 'load' && r.parts[i].is !== 'dark');
      if (i >= 0) return { why: 'guard', i };
    }
    for (const c of level.cases || []) {
      const r = Grid.solve(parts, wires, { [c.open]: true });
      if (r.blown.size || parts.some((p, i) => p.k === 'load' && r.parts[i].is !== (c.want?.[i] || 'lit'))) return { why: 'case', c };
    }
    return null;
  },
};
if (typeof module !== 'undefined') module.exports = Grid;
