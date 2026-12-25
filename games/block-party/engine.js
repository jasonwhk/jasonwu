'use strict';
/* The rules of Block Party, without any drawing. A place is a row r and a half column x; every hop changes both by one. */
const Engine = (() => {
  const HOP = .27, RIDE = 2.2, FREEZE = 5, DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]], EXTRA = [8000, 20000, 40000, 70000, 100000];
  const key = (r, x) => r + ',' + x;

  function create(street, { score = 0, lives = 4, seed = Date.now() % 2147483646 + 1, hurry = 1 } = {}) {
    const S = { street, score, lives, seed, hurry, t: 0, state: 'play', timer: 0, cells: new Map(), lifts: new Map(), foes: [], next: 2.2, freeze: 0, safe: 1, events: [], id: 0, taps: 0 };
    street.rows.forEach((row, r) => [...row].forEach((ch, x) => {
      if (ch === '#' || ch === '@') S.cells.set(key(r, x), { r, x, n: 0 });
      if (ch === 'L') S.lifts.set(key(r, x), { r, x });
      if (ch === '@') S.home = { r, x };
    }));
    S.hero = { r: S.home.r, x: S.home.x, dr: 1, dx: 1, hop: null, want: null };
    return S;
  }
  const rnd = S => (S.seed = S.seed * 16807 % 2147483647) / 2147483647, pick = (S, a) => a[rnd(S) * a.length | 0];
  const has = (S, r, x) => S.cells.has(key(r, x)), say = (S, type, more) => S.events.push({ type, ...more });
  function points(S, n, r, x) { const old = S.score; S.score += n; say(S, 'points', { n, r, x }); if (EXTRA.some(e => old < e && S.score >= e)) { S.lives++; say(S, 'extra'); } }
  const place = e => { if (!e.hop) return { r: e.r, x: e.x, h: 0 }; const u = Math.min(1, e.hop.t / e.hop.d); return { r: e.r + (e.hop.r - e.r) * u, x: e.x + (e.hop.x - e.x) * u, h: 4 * u * (1 - u) }; };
  const where = e => e.hop || e;

  // steps from every block to one block
  function distances(S, r, x) {
    const d = new Map([[key(r, x), 0]]), q = [[r, x]];
    for (const [a, b] of q) for (const [i, j] of DIRS) { const k = key(a + i, b + j); if (S.cells.has(k) && !d.has(k)) { d.set(k, d.get(key(a, b)) + 1); q.push([a + i, b + j]); } }
    return d;
  }

  function move(S, dr, dx) {
    const h = S.hero; if (S.state !== 'play') return;
    if (h.hop) { h.want = [dr, dx]; return; }
    h.dr = dr; h.dx = dx; h.hop = { r: h.r + dr, x: h.x + dx, t: 0, d: HOP }; h.want = null; say(S, 'hop');
  }
  const leads = (S, dr, dx) => { const h = where(S.hero), k = key(h.r + dr, h.x + dx); return S.cells.has(k) ? 'roof' : S.lifts.has(k) ? 'crane' : ''; };
  const done = S => [...S.cells.values()].filter(c => c.n === S.street.need).length;

  function land(S) {
    const h = S.hero, c = S.cells.get(key(h.r, h.x)), { need, rule } = S.street, old = c.n;
    if (c.n < need) c.n++; else if (rule === 'undo') c.n--;
    if (c.n !== old) { say(S, c.n === need ? 'party' : c.n > old ? 'warm' : 'dull', { r: c.r, x: c.x }); if (c.n > old) points(S, c.n === need ? 25 : 15, c.r, c.x); } else say(S, 'land', { r: c.r, x: c.x });
    if (done(S) === S.cells.size) { S.state = 'won'; S.timer = 2.6; S.foes = []; const cranes = S.lifts.size; say(S, 'won', { cranes }); points(S, 1000 + 250 * cranes, h.r, h.x); }
  }
  function lose(S, how) { S.lives--; S.state = how === 'edge' ? 'fall' : 'hit'; S.timer = 1.5; say(S, 'lost', { how }); }

  function spawn(S) {
    const st = S.street, n = {}; for (const f of S.foes) n[f.kind] = (n[f.kind] || 0) + 1;
    if (S.foes.length >= st.max) return;
    const odds = { ...st.odds }; if ((n.duvet || 0) + (n.hippo || 0) >= st.hippos) odds.duvet = 0; if (n.tortoise || !done(S)) odds.tortoise = 0; if (n.lolly || S.freeze) odds.lolly = 0; if (S.foes.length === 0) odds.lolly = 0;
    let kind = 'balloon', left = rnd(S) * Object.values(odds).reduce((a, b) => a + b, 0);
    for (const k in odds) { if (left < odds[k]) { kind = k; break; } left -= odds[k]; }
    const at = where(S.hero), far = c => Math.max(Math.abs(c.r - at.r), Math.abs(c.x - at.x)) > 1;
    const spots = [...S.cells.values()].filter(c => c.r < 3 && far(c)); if (!spots.length) return;
    const top = Math.min(...spots.map(c => c.r)), c = pick(S, spots.filter(q => q.r <= top + 1));
    S.foes.push({ id: ++S.id, kind, r: c.r, x: c.x, dr: 1, dx: rnd(S) < .5 ? -1 : 1, hop: null, drop: .9, rest: st.beat - .34, wake: 0 }); say(S, 'spawn', { kind });
  }
  function step(S, f) {
    const down = [-1, 1].filter(d => has(S, f.r + 1, f.x + d)); let go;
    if (f.kind === 'hippo') {
      const aim = f.lured || where(S.hero); if (f.lured && f.r === aim.r && f.x === aim.x) go = [aim.dr, aim.dx];
      else { const d = distances(S, aim.r, aim.x), ways = DIRS.filter(([a, b]) => has(S, f.r + a, f.x + b)).map(w => [d.get(key(f.r + w[0], f.x + w[1])) ?? 99, w]).sort((a, b) => a[0] - b[0]); const good = ways.filter(w => w[0] === ways[0][0]); go = pick(S, good)[1]; }
    } else if (down.length) go = [1, pick(S, down)];
    else if (f.kind === 'duvet') { f.wake = 1.1; say(S, 'waking'); return; }
    else go = [1, f.dx];
    [f.dr, f.dx] = go; f.hop = { r: f.r + go[0], x: f.x + go[1], t: 0, d: .34 };
  }
  function clear(S) { for (const f of S.foes) say(S, 'puff', { ...place(f) }); S.foes = []; S.next = 3; }

  function tick(S, dt) {
    S.t += dt; const h = S.hero; if (S.safe > 0) S.safe -= dt;
    if (S.state === 'won') { S.timer -= dt; if (S.timer <= 0) S.state = 'next'; return; }
    if (S.state === 'fall' || S.state === 'hit') {
      S.timer -= dt; if (S.state === 'fall') h.fall += dt; if (S.timer > 0) return;
      if (S.lives <= 0) { S.state = 'over'; say(S, 'over'); return; }
      const c = S.state === 'fall' ? h.last : has(S, where(h).r, where(h).x) ? where(h) : h; h.r = c.r; h.x = c.x; h.hop = h.want = null; h.fall = 0; clear(S); S.freeze = 0; S.safe = 1.6; S.state = 'play'; say(S, 'back'); return;
    }
    if (S.state === 'ride') { S.timer -= dt; if (S.timer <= 0) { S.state = 'play'; h.r = S.home.r; h.x = S.home.x; h.dr = 1; S.safe = 1; land(S); if (S.state !== 'play') return; } }
    else if (S.state === 'play' && h.hop) {
      h.hop.t += dt;
      if (h.hop.t >= h.hop.d) {
        const from = { r: h.r, x: h.x }, k = key(h.hop.r, h.hop.x); h.r = h.hop.r; h.x = h.hop.x; h.hop = null;
        if (S.cells.has(k)) { land(S); if (S.state !== 'play') return; if (h.want) move(S, ...h.want); }
        else if (S.lifts.has(k)) {
          S.ride = { r: h.r, x: h.x }; S.lifts.delete(k); S.state = 'ride'; S.timer = RIDE; h.want = null; say(S, 'ride');
          const d = distances(S, from.r, from.x); for (const f of S.foes) if (f.kind === 'hippo' && d.get(key(where(f).r, where(f).x)) <= 3) f.lured = { ...from, dr: h.dr, dx: h.dx };
        } else { h.last = from; h.fall = 0; lose(S, 'edge'); return; }
      }
    }
    if (S.freeze > 0) { S.freeze -= dt; if (S.freeze <= 0) { S.freeze = 0; say(S, 'thaw'); } }
    else {
      const go = dt * S.hurry; if (S.state !== 'ride') S.next -= go; if (S.next <= 0) { spawn(S); S.next = S.street.every * (.75 + rnd(S) * .5); }
      for (const f of S.foes) {
        if (f.fall != null) { f.fall += dt; continue; }
        if (f.drop > 0) { f.drop -= go; if (f.drop <= 0) { say(S, 'thud', { kind: f.kind }); touch(S, f); } continue; }
        if (f.wake) { f.wake -= go; if (f.wake <= 0) { f.kind = 'hippo'; f.wake = 0; f.rest = .35; say(S, 'awake'); } continue; }
        if (f.hop) {
          f.hop.t += go; if (f.hop.t < f.hop.d) continue;
          f.r = f.hop.r; f.x = f.hop.x; f.hop = null; f.rest = S.street.beat - .34 + (f.kind === 'hippo' ? .04 : 0);
          if (!has(S, f.r, f.x)) { f.fall = 0; say(S, 'off', { kind: f.kind }); if (f.kind === 'hippo') { points(S, 500, f.r, f.x); S.goodnight = f; } } else touch(S, f);
        } else if ((f.rest -= go) <= 0) step(S, f);
      }
      if (S.goodnight) { const f = S.goodnight; S.goodnight = null; S.foes = S.foes.filter(q => q !== f && q.fall == null); clear(S); S.foes = [f]; say(S, 'goodnight'); }
      S.foes = S.foes.filter(f => !(f.fall > 1.2));
    }
    if (S.state !== 'play') return;
    const a = place(h);
    for (const f of S.foes) {
      if (f.fall != null || f.drop > .06) continue; const b = place(f); if (Math.hypot((a.x - b.x) / 2, (a.r - b.r) * .75) > .4) continue;
      if (f.kind === 'tortoise') { S.foes = S.foes.filter(q => q !== f); points(S, 300, f.r, f.x); say(S, 'caught'); }
      else if (f.kind === 'lolly') { S.foes = S.foes.filter(q => q !== f); points(S, 100, f.r, f.x); S.freeze = FREEZE; say(S, 'freeze'); }
      else if (S.safe <= 0) { S.by = f.kind; lose(S, f.kind); return; }
    }
  }
  function touch(S, f) { if (f.kind !== 'tortoise') return; const c = S.cells.get(key(f.r, f.x)); if (c.n > 0) { c.n--; say(S, 'dull', { r: c.r, x: c.x }); } }
  return { create, move, tick, place, where, leads, distances, done, has, key, HOP, RIDE, FREEZE, DIRS };
})();
if (typeof module !== 'undefined') module.exports = Engine;
