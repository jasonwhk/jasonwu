/* The rules, without any drawing. One step is 1/60 second. The field is 360 wide, the grass starts at y = 470. */
(function () {
  const L = typeof module !== 'undefined' ? require('./levels.js') : { WAVES, HEDGES };
  const W = 360, G = 470, HY = 366, C = 4, GAP = 34, ROW = 30, DT = 1 / 60;
  const POINTS = { h: 10, r: 20, c: 30, p: 40, d: 50 }, GIFTS = ['chips', 'feed', 'chips', 'tea', 'feed'];
  const hedgeX = i => 24 + i * 85.5;

  function rnd(g) { let t = g.seed = g.seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const say = (g, e, o) => g.ev.push({ e, ...o });
  const grow = () => L.HEDGES.map((rows, i) => ({ x: hedgeX(i), m: rows.map(r => [...r].map(c => c === '#')), v: 0 }));

  function create(wave = 0, seed = 1) {
    const g = { seed, wave, score: 0, lives: 3, next: 3000, is: 'play', t: 0, x: W / 2, vx: 0, hurt: 0, safe: 0, cool: 0, chips: 0, gifts: 0, shots: [], bombs: [], drops: [], ev: [] };
    start(g, wave); return g;
  }

  function start(g, wave) {
    const w = L.WAVES[wave % L.WAVES.length], loop = Math.floor(wave / L.WAVES.length), k = 1 + loop * .22;
    Object.assign(g, { wave, w, k, is: 'play', shots: [], bombs: [], drops: [], folk: [], squads: [], coach: null, saucer: null, bus: 11, bomb: 1.6, dive: w.dive ? w.dive + 1 : 0, clear: 0, hedges: grow() });
    (w.squads || []).forEach((s, n) => {
      const low = Math.min(2, loop) * 18, wide = (s.rows[0].length - 1) * GAP, x0 = s.x === undefined ? (W - wide) / 2 : s.x + 14;
      g.squads.push({ dir: s.dir || 1, turn: false, drop: false, i: 0, acc: 0, pass: 0 });
      for (let r = s.rows.length - 1; r >= 0; r--) [...s.rows[r]].forEach((k, c) => { if (k !== '.') { const x = x0 + c * GAP, y = s.y + low + r * ROW; g.folk.push({ k, sq: n, hx: x, hy: y, x, y, hp: k === 'p' ? 2 : 1, step: 0, dive: null }); } });
    });
    if (w.boss) g.coach = { x: W / 2, y: 104, dir: 1, win: Array(7).fill(w.boss.hp + (loop ? 1 : 0)), flash: 0, dive: w.boss.dive || 0 };
  }

  /* The old arcade march: tourists step one after another, so the fewer are left, the faster they go. */
  function march(g) {
    g.squads.forEach((s, n) => {
      const all = g.folk.filter(a => a.sq === n); if (!all.length) return;
      s.acc += g.w.pace * g.k;
      while (s.acc >= 1) {
        s.acc--;
        if (s.i >= all.length) {
          s.i = 0; s.pass++; say(g, 'march', { n: s.pass, sq: n });
          if (s.drop) s.drop = false; else if (all.some(a => s.dir > 0 ? a.hx > W - 17 : a.hx < 17)) { s.dir *= -1; s.drop = true; }
        }
        const a = all[s.i++]; a.step ^= 1; if (s.drop) a.hy += 13; else a.hx += s.dir * 4;
        if (!a.dive) { a.x = a.hx; a.y = a.hy; if (a.y > HY - 18) crush(g, a); if (a.y > G - 12) { g.is = 'over'; g.invaded = true; say(g, 'over'); return; } }
      }
    });
  }
  function crush(g, a) { for (const h of g.hedges) for (let r = 0; r < 10; r++) for (let c = 0; c < 14; c++) if (h.m[r][c] && Math.abs(h.x + c * C + 2 - a.x) < 14 && Math.abs(HY + r * C + 2 - a.y) < 13) { h.m[r][c] = false; h.v++; } }

  function bite(g, x, y, up) {
    for (const h of g.hedges) {
      const c = Math.floor((x - h.x) / C), r = Math.floor((y - HY) / C); if (c < 0 || c > 13 || r < 0 || r > 9 || !h.m[r][c]) continue;
      const cy = y + (up ? -3 : 3);
      for (let j = 0; j < 10; j++) for (let i = 0; i < 14; i++) if (h.m[j][i] && Math.hypot(h.x + i * C + 2 - x, HY + j * C + 2 - cy) < (up ? 5.5 : 7.5)) h.m[j][i] = false;
      h.v++; say(g, 'leaf', { x, y }); return true;
    }
    return false;
  }
  const hedgeAbove = g => g.hedges.some(h => { for (const x of [g.x - 3, g.x + 3]) { const c = Math.floor((x - h.x) / C); if (c >= 0 && c < 14 && h.m.some(r => r[c])) return true; } return false; });

  function litter(g, x, y) { const r = rnd(g), k = r < .5 ? 'can' : r < .8 ? 'peel' : 'cone'; g.bombs.push({ k, x, y, x0: x, t: 0, v: ({ can: 150, peel: 118, cone: 205 })[k] * (1 + (g.k - 1) * .5) }); }
  function points(g, n, x, y) { g.score += n; say(g, 'points', { n, x, y }); if (g.score >= g.next) { g.next += 5000; if (g.lives < 5) { g.lives++; say(g, 'life'); } } }
  function ouch(g) {
    if (g.safe > 0 || g.hurt > 0) return; g.lives--; g.hurt = 1.5; g.bombs = []; g.shots = []; g.drops = []; g.chips = 0; say(g, 'ouch', { x: g.x });
  }

  function step(g, inp) {
    g.t += DT; if (g.is !== 'play') return;
    if (g.hurt > 0) { g.hurt -= DT; if (g.hurt <= 0) { if (!g.lives) { g.is = 'over'; g.invaded = false; say(g, 'over'); return; } g.safe = 2; } return; }
    g.safe = Math.max(0, g.safe - DT); g.cool -= DT; g.chips = Math.max(0, g.chips - DT);

    const was = g.x;
    if (inp.target != null) g.x += Math.max(-9, Math.min(9, inp.target - g.x)); else g.x += (inp.dir || 0) * 3.6;
    g.x = Math.max(20, Math.min(W - 20, g.x)); g.vx = g.x - was;

    if ((inp.fire || inp.auto && !hedgeAbove(g)) && g.cool <= 0 && (g.chips > 0 || !g.shots.length)) {
      for (const v of g.chips > 0 ? [-75, 0, 75] : [0]) g.shots.push({ x: g.x, y: G - 44, v, chip: g.chips > 0 });
      g.cool = g.chips > 0 ? .36 : .24; say(g, 'shot', { x: g.x });
    }

    if (g.clear > 0) { g.clear -= DT; if (g.clear <= 0) { g.is = 'clear'; say(g, 'clear'); } } else { march(g); if (g.is !== 'play') return; divers(g); coach(g); saucer(g); throwing(g); }

    for (const b of g.bombs) {
      b.t += DT; b.y += b.v * DT; if (b.k === 'peel') b.x = b.x0 + Math.sin(b.t * 5) * 9;
      if (bite(g, b.x, b.y + 5, false)) b.dead = true;
      else if (b.y > G - 34 && b.y < G && Math.abs(b.x - g.x) < (b.y > G - 20 ? 20 : 11)) { b.dead = true; if (g.safe <= 0) { ouch(g); return; } }
      else if (b.y > G) { b.dead = true; say(g, 'land', { x: b.x, y: G, k: b.k }); }
    }
    for (const s of g.shots) {
      s.y -= 520 * DT; s.x += s.v * DT;
      if (s.y < -10 || s.x < 0 || s.x > W) s.dead = true;
      else if (bite(g, s.x, s.y, true) || bite(g, s.x, s.y + 4, true)) s.dead = true;
      else hit(g, s);
    }
    for (const d of g.drops) {
      d.y += 80 * DT;
      if (d.y > G - 30 && Math.abs(d.x - g.x) < 30) { d.dead = true; say(g, 'gift', { k: d.k, x: d.x, y: d.y }); if (d.k === 'chips') g.chips = 9; else if (d.k === 'tea') { if (g.lives < 5) g.lives++; else points(g, 500, d.x, d.y); } else { const v = g.hedges[0].v + 1; g.hedges = grow(); g.hedges.forEach(h => h.v = v); } }
      else if (d.y > G + 4) d.dead = true;
    }
    for (const k of ['bombs', 'shots', 'drops', 'folk']) g[k] = g[k].filter(o => !o.dead);
    if (!g.folk.length && !g.coach && !(g.clear > 0) && g.is === 'play') { g.clear = 1.6; g.bombs = []; say(g, 'last'); }
  }

  function hit(g, s) {
    const b = g.bombs.find(b => !b.dead && Math.abs(b.x - s.x) < 9 && Math.abs(b.y - s.y) < 12);
    if (b) { b.dead = s.dead = true; say(g, 'clash', { x: b.x, y: b.y }); return; }
    const a = g.folk.find(a => !a.dead && Math.abs(a.x - s.x) < 15 && Math.abs(a.y - s.y) < 13);
    if (a) {
      s.dead = true;
      if (--a.hp) { say(g, 'parasol', { x: a.x, y: a.y }); return; }
      a.dead = true; const sq = g.squads[a.sq];
      if (sq) { const i = g.folk.filter(b => b.sq === a.sq && (!b.dead || b === a)).indexOf(a); if (i < sq.i) sq.i--; g.folk = g.folk.filter(b => b !== a); }
      say(g, 'pop', { x: a.x, y: a.y, k: a.k }); points(g, POINTS[a.k] * (a.dive ? 2 : 1), a.x, a.y); return;
    }
    const u = g.saucer;
    if (u && Math.abs(u.x - s.x) < 23 && Math.abs(u.y - s.y) < 13) { s.dead = true; g.saucer = null; say(g, 'saucer', { x: u.x, y: u.y }); points(g, [100, 150, 200, 300][Math.floor(rnd(g) * 4)], u.x, u.y); g.drops.push({ k: GIFTS[g.gifts++ % GIFTS.length], x: Math.max(24, Math.min(W - 24, u.x)), y: u.y }); return; }
    const o = g.coach;
    if (o && Math.abs(s.x - o.x) < 108 && Math.abs(s.y - o.y) < 30) {
      s.dead = true; let n = -1, best = 21;
      o.win.forEach((h, i) => { const d = Math.abs(o.x + (i - 3) * 27 - s.x); if (h > 0 && d < best) { best = d; n = i; } });
      if (n < 0) { say(g, 'clunk', { x: s.x, y: s.y }); return; }
      const x = o.x + (n - 3) * 27; o.win[n]--;
      if (o.win[n]) say(g, 'dent', { x, y: o.y }); else { say(g, 'pop', { x, y: o.y, k: 'h' }); points(g, 100, x, o.y); }
      if (!o.win.some(h => h > 0)) { g.coach = null; say(g, 'coach', { x: o.x, y: o.y }); points(g, 1000, o.x, o.y - 26); g.folk.forEach(a => { a.dead = true; say(g, 'pop', { x: a.x, y: a.y, k: a.k }); }); }
    }
  }

  function divers(g) {
    if (g.dive) { g.dive -= DT; if (g.dive <= 0) { const c = g.folk.filter(a => a.k === 'd' && !a.dive && a.sq >= 0); if (c.length) jump(g, c[Math.floor(rnd(g) * c.length)]); g.dive = g.w.dive / g.k * (.7 + rnd(g) * .6); } }
    for (const a of g.folk) if (a.dive) {
      const d = a.dive; d.t += DT;
      if (d.back) { a.y += 90 * DT; a.x += (a.hx - a.x) * .08; if (a.y >= a.hy) { a.dive = null; a.x = a.hx; a.y = a.hy; } continue; }
      d.v = Math.min(165 * g.k, d.v + 170 * DT); a.y += d.v * DT; a.x += Math.max(-1.1, Math.min(1.1, (d.to - a.x) * .03)) + Math.cos(d.t * 5) * 1.3; a.x = Math.max(14, Math.min(W - 14, a.x));
      if (a.y > HY - 18 && a.y < HY + 44) crush(g, a);
      if (a.y > G - 34 && a.y < G + 6 && Math.abs(a.x - g.x) < 28 && g.safe <= 0) { a.dead = true; say(g, 'pop', { x: a.x, y: a.y, k: a.k }); ouch(g); g.folk = g.folk.filter(b => !b.dead); return; }
      if (a.y > G + 8 && !d.in) { d.in = true; say(g, 'splash', { x: a.x, y: G }); if (a.sq < 0) a.dead = true; else { d.back = true; a.y = -20; } }
    }
  }
  function jump(g, a) { a.dive = { t: 0, v: -70, to: g.x }; say(g, 'dive', { x: a.x, y: a.y }); }

  function coach(g) {
    const o = g.coach; if (!o) return; const w = g.w.boss, left = o.win.filter(h => h > 0).length;
    o.x += o.dir * w.v * g.k * (1 + (7 - left) * .16) * DT;
    if (o.x > W - 106 && o.dir > 0 || o.x < 106 && o.dir < 0) { o.dir *= -1; o.y += 7; if (o.y > HY - 40) { g.is = 'over'; g.invaded = true; say(g, 'over'); return; } }
    if (o.dive) { o.dive -= DT; if (o.dive <= 0) { o.dive = w.dive / g.k; const a = { k: 'd', sq: -1, x: o.x, y: o.y + 30, hx: 0, hy: 0, hp: 1, step: 0 }; g.folk.push(a); jump(g, a); } }
  }

  function saucer(g) {
    if (g.saucer) { const u = g.saucer; u.x += u.dir * 74 * DT; if (u.x < -30 || u.x > W + 30) { g.saucer = null; say(g, 'gone'); } return; }
    g.bus -= DT; if (g.bus <= 0) { g.bus = 17 + rnd(g) * 6; if (g.folk.some(a => !a.dive && a.y < 52)) return; const dir = rnd(g) < .5 ? 1 : -1; g.saucer = { x: dir > 0 ? -28 : W + 28, y: 26, dir }; say(g, 'bus'); }
  }

  function throwing(g) {
    g.bomb -= DT; const w = g.w.boss || g.w; if (g.bomb > 0) return;
    g.bomb = w.every / g.k * (.6 + rnd(g) * .8); if (g.bombs.length >= w.bombs + (g.k > 1 ? 1 : 0)) return;
    if (g.coach) { const l = g.coach.win.map((h, i) => h > 0 ? i : -1).filter(i => i >= 0); litter(g, g.coach.x + (l[Math.floor(rnd(g) * l.length)] - 3) * 27, g.coach.y + 28); return; }
    const low = {}; for (const a of g.folk) if (!a.dive) { const k = a.sq + ':' + Math.round(a.hx / GAP); if (!low[k] || low[k].y < a.y) low[k] = a; }
    let c = Object.values(low).filter(a => a.y < HY + 30); if (!c.length) return;
    const a = rnd(g) < .4 ? c.reduce((p, q) => Math.abs(q.x - g.x) < Math.abs(p.x - g.x) ? q : p) : c[Math.floor(rnd(g) * c.length)]; litter(g, a.x, a.y + 12);
  }

  const api = { create, start, step, hedgeAbove, W, G, HY, C, DT };
  if (typeof module !== 'undefined') module.exports = api; else window.Engine = api;
})();
