'use strict';
/* The bridge. Joints are pins, so a beam can only be pulled or squashed along its length.
   Lengths are in grid steps, forces in kilos of weight. Only + - * / and sqrt are used,
   so a bridge behaves the same on every device. */
const Bridge = (() => {
  const DT = 1 / 960, G = 10, TOP = 700;
  const MAT = { // ea: stiffness, kg: weight per step, max: longest piece, kr: price per step
    road: { ea: 40000, kg: 14, max: 2.3, kr: 10, pull: 320, push: 450 },
    timber: { ea: 47000, kg: 8, max: 3, kr: 10, pull: TOP, push: TOP },
    rope: { ea: 40000, kg: 2, max: 6, kr: 4, pull: 800, push: 0 },
  };
  const WHO = { // feet: where it touches the ground, seen from its middle
    kid: { kg: 40, feet: [-.18, .18], v: 2.1 }, nanny: { kg: 100, feet: [-.27, .27], v: 1.9 }, gruff: { kg: 250, feet: [-.36, .36], v: 1.7 },
    cart: { kg: 400, feet: [-1, -.1, .75, 1.25], share: [.4, .4, .1, .1], v: 1.5 }, troll: { kg: 650, feet: [-.4, .4], v: 1.3 },
  };
  const len = m => { const x = m.c - m.a, y = m.d - m.b; return Math.sqrt(x * x + y * y); };
  /* What a piece can take. A long thin strut bows out sideways long before the wood is crushed: Euler's 1 / L². */
  const pull = m => MAT[m.k].pull;
  const push = m => { const l = m.L || len(m); return m.k === 'timber' ? Math.min(TOP, 2000 / (l * l)) : MAT[m.k].push; };
  const price = m => Math.round(MAT[m.k].kr * len(m));
  const cost = ms => ms.reduce((s, m) => s + (m.fixed ? 0 : price(m)), 0);

  /* A piece in the plan is { k, a, b, c, d }: material and the grid points of its two ends. */
  const id = m => m.a < m.c || (m.a === m.c && m.b < m.d) ? `${m.a},${m.b},${m.c},${m.d}` : `${m.c},${m.d},${m.a},${m.b}`;
  const read = s => s.trim().split(/\s+/).filter(Boolean).map(t => { const [k, p] = [t[0], t.slice(1).split(',').map(Number)]; return { k: { r: 'road', t: 'timber', c: 'rope' }[k], a: p[0], b: p[1], c: p[2], d: p[3] }; });
  const write = ms => ms.map(m => ({ road: 'r', timber: 't', rope: 'c' }[m.k]) + [m.a, m.b, m.c, m.d]).join(' ');
  const on = (m, x, y) => (m.c - m.a) * (y - m.b) === (m.d - m.b) * (x - m.a) && (x - m.a) * (x - m.c) + (y - m.b) * (y - m.d) < 0;
  const split = (m, x, y) => [{ ...m, c: x, d: y }, { ...m, a: x, b: y }];
  const anchors = l => [...(l.edge === 'left' ? [[0, 0]] : [[0, 0], [l.w, l.h || 0]]), ...(l.pins || [])];
  function joints(l, ms) { const s = new Map(); for (const [x, y] of anchors(l)) s.set(x + ',' + y, [x, y, 1]); for (const m of ms) for (const [x, y] of [[m.a, m.b], [m.c, m.d]]) if (!s.has(x + ',' + y)) s.set(x + ',' + y, [x, y, 0]); return s; }
  /* Add a piece. Where it touches a joint, or its end touches a piece, they are bolted together.
     Drawing over a piece changes its material, except that road stays road. */
  function add(l, ms, m) {
    let news = [m]; const out = [];
    for (const [x, y] of joints(l, ms).values()) news = news.flatMap(n => on(n, x, y) ? split(n, x, y) : [n]);
    let old = ms;
    for (const [x, y] of [[m.a, m.b], [m.c, m.d]]) old = old.flatMap(o => on(o, x, y) ? split(o, x, y) : [o]);
    for (const n of news) { const i = old.findIndex(o => id(o) === id(n)); if (i < 0) out.push(n); else if (!old[i].fixed && old[i].k !== n.k && old[i].k !== 'road') { old = old.filter((_, j) => j !== i); out.push(n); } }
    return [...old, ...out];
  }
  const blocked = (l, m) => (l.no || []).some(([x0, y0, x1, y1]) => { // does it cut through a box?
    let t0 = 0, t1 = 1; const dx = m.c - m.a, dy = m.d - m.b;
    for (const [p, q] of [[-dx, m.a - x0], [dx, x1 - m.a], [-dy, m.b - y0], [dy, y1 - m.b]]) { if (p === 0) { if (q <= 0) return false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } }
    return t1 - t0 > 1e-6;
  });
  const inside = (l, x, y) => x >= (l.x0 ?? 0) && x <= (l.x1 ?? l.w) && y >= (l.y0 ?? -3) && y <= (l.y1 ?? 3);
  function fits(l, m) {
    const L = len(m), dx = Math.abs(m.c - m.a), dy = Math.abs(m.d - m.b);
    if (!L || L > MAT[m.k].max + .01) return false;
    if (m.k === 'road' && (dy > dx || !dx)) return false;
    const an = anchors(l); if (![[m.a, m.b], [m.c, m.d]].every(([x, y]) => inside(l, x, y) || an.some(q => q[0] === x && q[1] === y))) return false;
    return !blocked(l, m);
  }

  /* ---------- The test ---------- */
  function build(l, ms, go = l.go) {
    const ns = [], at = new Map(), fix = new Set(anchors(l).map(String));
    const node = (x, y) => { const k = x + ',' + y; if (!at.has(k)) { at.set(k, ns.length); ns.push({ x, y, vx: 0, vy: 0, m: 0, fx: 0, fy: 0, pin: fix.has(k) }); } return at.get(k); };
    const es = ms.map((m, i) => { const L = len(m), e = { i, k: m.k, p: node(m.a, m.b), q: node(m.c, m.d), L, f: 0, s: 0, pull: pull(m), push: push(m), peak: 0 }; for (const n of [e.p, e.q]) ns[n].m += MAT[m.k].kg * L / 2; return e; });
    for (const n of ns) n.own = n.m, n.m = Math.max(n.m, 22);
    let x = -.85; const who = go.map(g => { const t = typeof g === 'string' ? { who: g } : g, w = WHO[t.who], f = w.feet; if (x > -.86 && f[f.length - 1] > .6) x -= .7; const o = { who: t.who, kg: t.kg || w.kg, feet: f, share: w.share, v: t.v || w.v, x, y: 0, a: 0, is: 'walk', step: 0 }; x -= 1.5 + (f[f.length - 1] - f[0]) * .85; return o; });
    return { l, ns, es, who, t: 0, first: null, broken: [], events: [], water: -(l.deep || 5), is: 'run', since: 0 };
  }
  /* The ground under x: the bank, or the piece of road nearest to height y. */
  function under(s, x, y) {
    const { l } = s; if (x <= 0) return { y: 0, e: null, sl: 0 }; if (x >= l.w) return { y: l.h || 0, e: null, sl: 0 };
    let best = null, d = .75;
    for (const e of s.es) { if (e.k !== 'road' || e.gone) continue; const a = s.ns[e.p], b = s.ns[e.q], w = b.x - a.x, t = (x - a.x) / w; if (!(t >= -.02 && t <= 1.02)) continue; const yy = a.y + (b.y - a.y) * t, q = Math.abs(yy - y); if (q < d) { d = q; best = { y: yy, e, t: Math.max(0, Math.min(1, t)), sl: (b.y - a.y) / w }; } }
    return best;
  }
  const drop = (s, w) => { w.is = 'fall'; w.vx = w.v * .5; w.vy = 0; w.spin = (w.x * 7 % 2 > 1 ? 1 : -1) * 2.2; s.events.push({ is: 'fall', who: w }); };
  function snap(s, e, how) {
    if (!s.first) s.first = { i: e.i, how, t: s.t };
    s.broken.push(e.i); s.events.push({ is: 'snap', i: e.i, k: e.k, how });
    const a = s.ns[e.p], b = s.ns[e.q], vx = (a.vx + b.vx) / 2, vy = (a.vy + b.vy) / 2;
    e.gone = true; e.s = 0; e.f = 0;
    for (const [n, o] of [[e.p, 1], [e.q, -1]]) { // two loose halves that dangle from their bolts
      s.ns.push({ x: (a.x + b.x) / 2 - (b.x - a.x) * .01 * o, y: (a.y + b.y) / 2 - (b.y - a.y) * .01 * o, vx, vy: vy + (how === 'push' ? .8 : 0), m: 22, own: MAT[e.k].kg * e.L / 4, fx: 0, fy: 0 });
      s.es.push({ i: e.i, half: true, k: e.k, p: n, q: s.ns.length - 1, L: e.L * .49, f: 0, s: 0, pull: Infinity, push: Infinity, peak: 0, gone: true });
    }
  }
  function step(s) {
    const { ns, es } = s, ramp = Math.min(1, s.t / .8); s.t += DT;
    for (const n of ns) { n.fx = 0; n.fy = -n.own * ramp; if (n.y < s.water) { n.fy += n.own * 2 * Math.min(1, (s.water - n.y) * 4); const d = n.m * .5; n.fx -= n.vx * d; n.fy -= n.vy * d; } }
    if (s.t > .9) for (const w of s.who) {
      if (w.is === 'walk') {
        const f = under(s, w.x + w.feet[w.feet.length - 1] + .06, w.y), b = under(s, w.x, w.y);
        if (!b) { drop(s, w); continue; }
        const other = s.who.find(o => o !== w && o.is === 'walk' && o.x > w.x), gap = other ? other.x + other.feet[0] - w.x - w.feet[w.feet.length - 1] : 9;
        const go = f && gap > .3 && !(s.lost && w.x + w.feet[w.feet.length - 1] < 0) ? w.v / Math.sqrt(1 + b.sl * b.sl * 2) : 0;
        w.x += go * DT; w.step += go * DT; w.go = go; w.y = b.y; w.a = b.sl;
        w.feet.forEach((o, i) => { const u = under(s, w.x + o, w.y); if (u && u.e) { const p = w.kg * (w.share ? w.share[i] : 1 / w.feet.length); ns[u.e.p].fy -= p * (1 - u.t); ns[u.e.q].fy -= p * u.t; } });
        if (w.x > s.l.w + .9) { w.is = 'over'; s.events.push({ is: 'over', who: w }); }
      } else if (w.is === 'over') { if (w.x < s.l.w + (w === s.who[s.who.length - 1] ? 1.05 : 4)) { w.x += w.v * DT; w.step += w.v * DT; w.go = w.v; } else w.go = 0; }
      else { // falling, then bobbing in the river
        const wet = w.y < s.water - .1; if (wet && !w.wet) { w.wet = true; s.events.push({ is: 'splash', who: w }); }
        w.vy += (wet ? (s.water - .25 - w.y) * 14 - w.vy * 3 : -G) * DT; if (wet) { w.vx -= w.vx * 2 * DT; w.spin -= w.spin * 3 * DT; w.a -= w.a * 2 * DT; }
        w.x += w.vx * DT; w.y += w.vy * DT; w.a += w.spin * DT;
        if (w.x < .5) w.x = .5; if (w.x > s.l.w - .5) w.x = s.l.w - .5;
      }
    }
    for (const e of es) {
      if (e.gone && !e.half) continue;
      const a = ns[e.p], b = ns[e.q], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6, ux = dx / d, uy = dy / d;
      let f = MAT[e.k].ea * (d - e.L) / e.L; const raw = f; f += ((b.vx - a.vx) * ux + (b.vy - a.vy) * uy) * 55;
      if (e.k === 'rope' && raw <= 0) f = 0;
      e.f = f; e.s += ((e.k === 'rope' ? Math.max(0, raw) : raw) - e.s) * DT * 25;
      a.fx += f * ux; a.fy += f * uy; b.fx -= f * ux; b.fy -= f * uy;
    }
    const n0 = es.length;
    for (let i = 0; i < n0; i++) {
      const e = es[i]; if (e.gone) continue;
      const r = e.s > 0 ? e.s / e.pull : e.push ? e.s / e.push : 0; e.r = r; if (!s.first && Math.abs(r) > Math.abs(e.peak)) e.peak = Math.max(-1, Math.min(1, r));
      if (r >= 1) snap(s, e, 'pull'); else if (r <= -1) snap(s, e, 'push');
      else { const a = ns[e.p], b = ns[e.q]; if (a.y < s.water + .05 && b.y < s.water + .05 && !(a.pin && b.pin)) { if (!s.lost) s.lost = s.t; } }
    }
    const k = 1 - .9 * DT;
    for (const n of ns) { if (n.pin) { n.vx = n.vy = 0; continue; } n.vx = (n.vx + n.fx / n.m * G * DT) * k; n.vy = (n.vy + n.fy / n.m * G * DT) * k; n.x += n.vx * DT; n.y += n.vy * DT; }
    if (s.is !== 'run') return;
    if (!s.lost && s.who.some(w => w.is === 'fall')) s.lost = s.t;
    if (s.who.every(w => w.is === 'over')) s.is = 'won';
    else if (s.lost && s.t - s.lost > 2.2) s.is = 'lost';
    else if (s.t > 60) s.is = 'lost'; // somebody is stuck
    else if (!s.lost && !s.who.some(w => w.is === 'walk' && w.go) && s.t > 2) { if ((s.still = (s.still || 0) + DT) > .8) s.is = 'stuck'; } else s.still = 0;
  }
  /* Run the whole test at once. */
  function run(l, ms, go) { const s = build(l, ms, go); while (s.is === 'run') step(s); return s; }
  return { DT, MAT, WHO, len, pull, push, price, cost, id, read, write, on, add, joints, anchors, fits, inside, blocked, build, under, step, run };
})();
if (typeof module !== 'undefined') module.exports = Bridge;
