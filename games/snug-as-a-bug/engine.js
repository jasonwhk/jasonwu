/* The rules, without any drawing. The unit is one knot of the rug; a cell is 12 by 12 knots, the field 15 by 22 cells. */
const Engine = (() => {
  const list = typeof RUGS !== 'undefined' ? RUGS : require('./levels.js').RUGS;
  const C = 12, COLS = 15, ROWS = 22, W = C * COLS, H = C * ROWS, ZONE = 17, DT = 1 / 60, MORE = 20000;
  const rnd = g => { g.seed = (g.seed + 0x6D2B79F5) | 0; let t = Math.imul(g.seed ^ g.seed >>> 15, 1 | g.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const inside = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS, near = v => Math.max(0, v);

  function create(wave, seed) { const g = { seed, score: 0, lives: 3, more: MORE, wave }; start(g, wave); return g; }
  function start(g, wave) {
    const w = list[wave % list.length], round = Math.floor(wave / list.length);
    Object.assign(g, { wave, w, round, pace: w.pace * (1 + round * .18), is: 'play', t: 0, ev: [], shots: [], drops: [], cool: 0, power: null, hush: 0, hurt: 0, safe: 0, bottom: 0, x: W / 2, y: H - 18 });
    g.cells = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => r > 0 && r < 16 && w.at(Math.abs(c - 7), r) ? { hp: 4, k: (Math.abs(c - 7) + r) % 3, dye: false } : null));
    calm(g); g.worms = []; g.queue = w.worms.slice(1); worms(g, w.worms[0]);
  }
  function calm(g) { g.spider = g.beetle = g.scorpion = null; g.next = { spider: g.w.spider * .7, beetle: 4, scorpion: g.w.scorpion || 0 }; g.bottom = 0; }
  function worms(g, sizes) {
    const n = sizes.length;
    sizes.forEach((len, i) => {
      const c = n === 1 ? 7 : Math.round(1 + i * (COLS - 3) / (n - 1)), segs = [];
      for (let k = 0; k < len; k++) segs.push({ c, r: -1 - k, pc: c, pr: -2 - k, hp: g.w.shell ? 2 : 1, gold: len > 5 && k === Math.floor(len / 2) });
      g.worms.push({ segs, dir: c < 7 || c === 7 && g.wave % 2 ? 1 : -1, v: 1, p: 0, dive: false });
    });
  }
  const pos = (w, s) => ({ x: (s.pc + (s.c - s.pc) * w.p + .5) * C, y: (s.pr + (s.r - s.pr) * w.p + .5) * C });
  const say = (g, e, x, y, o) => g.ev.push({ e, x, y, ...o });
  function points(g, n, x, y) { g.score += n; if (n >= 100) say(g, 'points', x, y, { n }); if (g.score >= g.more) { g.more += MORE; g.lives++; say(g, 'life', g.x, g.y); } }

  /* A head goes sideways until something is in the way, then one row on and back the other way. */
  function crawl(g, w) {
    for (let i = w.segs.length - 1; i >= 0; i--) { const s = w.segs[i]; s.pc = s.c; s.pr = s.r; if (i) { s.c = w.segs[i - 1].c; s.r = w.segs[i - 1].r; } }
    const h = w.segs[0];
    if (h.r < 0) { h.r++; return; }
    if (w.dive) { if (h.r < ROWS - 1) { h.r++; return; } w.dive = false; }
    const c = h.c + w.dir, f = inside(c, h.r) && g.cells[h.r][c];
    if (inside(c, h.r) && !f) { h.c = c; return; }
    if (f && f.dye) { w.dive = true; say(g, 'dizzy', h.c * C + 6, h.r * C + 6); }
    if (h.r >= ROWS - 1) { w.v = -1; if (!g.bottom) g.bottom = 6; } else if (w.v < 0 && h.r <= ZONE) w.v = 1;
    h.r += w.v; w.dir = -w.dir;
  }

  function sow(g, c, r) { if (!inside(c, r) || g.cells[r][c]) return; g.cells[r][c] = { hp: 4, k: (Math.abs(c - 7) + r) % 3, dye: false }; say(g, 'sow', c * C + 6, r * C + 6); }
  function hitSeg(g, w, i) {
    const s = w.segs[i], q = pos(w, s);
    if (--s.hp > 0) { say(g, 'crack', q.x, q.y); points(g, 5, q.x, q.y); return; }
    say(g, 'pop', q.x, q.y, { head: !i, gold: s.gold }); points(g, i ? 10 : 100, q.x, q.y);
    if (s.gold) g.drops.push({ x: q.x, y: q.y, k: ['three', 'needle', 'hush'][Math.floor(rnd(g) * 3)] });
    sow(g, Math.floor(q.x / C), Math.floor(q.y / C));
    const tail = w.segs.splice(i); tail.shift(); if (tail.length) g.worms.push({ segs: tail, dir: w.dir, v: w.v, p: w.p, dive: false });
    if (!w.segs.length) g.worms.splice(g.worms.indexOf(w), 1);
  }
  /* true when the stitch is used up */
  function strike(g, s) {
    for (const w of g.worms) for (let i = 0; i < w.segs.length; i++) { const q = pos(w, w.segs[i]); if (q.y > -4 && Math.abs(q.x - s.x) < 7 && Math.abs(q.y - s.y) < 7) { if (s.seen && s.seen.has(w.segs[i])) continue; if (s.seen) s.seen.add(w.segs[i]); hitSeg(g, w, i); return !s.pierce; } }
    const sp = g.spider; if (sp && Math.abs(sp.x - s.x) < 9 && Math.abs(sp.y - s.y) < 8) { const d = g.y - sp.y, n = d < 30 ? 900 : d < 60 ? 600 : 300; say(g, 'squash', sp.x, sp.y); points(g, n, sp.x, sp.y); g.spider = null; return !s.pierce; }
    const b = g.beetle; if (b && Math.abs(b.x - s.x) < 8 && Math.abs(b.y - s.y) < 9 && !(s.seen && s.seen.has(b))) { if (s.seen) s.seen.add(b); if (--b.hp) { b.v *= 1.7; say(g, 'crack', b.x, b.y); } else { say(g, 'squash', b.x, b.y); points(g, 200, b.x, b.y); g.beetle = null; } return !s.pierce; }
    const k = g.scorpion; if (k && Math.abs(k.x - s.x) < 10 && Math.abs(k.y - s.y) < 8) { say(g, 'squash', k.x, k.y); points(g, 1000, k.x, k.y); g.scorpion = null; return !s.pierce; }
    if (s.pierce) return false;
    const c = Math.floor(s.x / C), r = Math.floor(s.y / C), f = inside(c, r) && g.cells[r][c];
    if (f) { f.hp--; say(g, 'thread', s.x, r * C + 9, { k: f.k }); if (!f.hp) { g.cells[r][c] = null; points(g, 1, s.x, s.y); } return true; }
    return false;
  }

  function step(g, hand = {}) {
    if (g.is !== 'play') return; g.t += DT;
    if (g.hurt > 0) { g.hurt -= DT; if (g.hurt <= 0) back(g); return; }
    g.safe = near(g.safe - DT); g.cool -= DT; g.hush = near(g.hush - DT); if (g.power && (g.power.t -= DT) <= 0) g.power = null;

    /* the bird */
    const top = ZONE * C + 6, x0 = g.x; let dx, dy;
    if (hand.to) { dx = hand.to.x - g.x; dy = hand.to.y - g.y; const d = Math.hypot(dx, dy), m = 6; if (d > m) { dx *= m / d; dy *= m / d; } } else { const d = Math.hypot(hand.dx || 0, hand.dy || 0) || 1; dx = (hand.dx || 0) / d * 2.4; dy = (hand.dy || 0) / d * 2.4; }
    g.x = Math.max(7, Math.min(W - 7, g.x + dx)); g.y = Math.max(top, Math.min(H - 8, g.y + dy)); g.lean = g.x - x0;
    if (hand.fire && g.cool <= 0) {
      const p = g.power && g.power.k;
      if (g.shots.length < (p === 'three' ? 6 : p ? 3 : 2)) { g.cool = .16; const one = vx => g.shots.push({ x: g.x, y: g.y - 10, vx, pierce: p === 'needle', seen: p === 'needle' ? new Set() : null }); one(0); if (p === 'three') { one(-1.1); one(1.1); } say(g, 'shot', g.x, g.y); }
    }
    g.shots = g.shots.filter(s => { for (let i = 0; i < 2; i++) { s.x += s.vx / 2; s.y -= 2.9; if (s.y < -4 || s.x < 0 || s.x >= W) return false; if (strike(g, s)) return false; } return true; });

    /* the bugs */
    if (g.queue.length && g.worms.reduce((n, w) => n + w.segs.length, 0) < 4) { worms(g, g.queue.shift()); say(g, 'more'); }
    if (!g.hush) {
      const left = g.worms.reduce((n, w) => n + w.segs.length, 0), hurry = left < 4 ? 1.15 : 1;
      for (const w of g.worms) { w.p += g.pace * hurry * (w.dive ? 1.5 : 1) * DT; while (w.p >= 1) { w.p -= 1; crawl(g, w); } }
      if (g.bottom && (g.bottom -= DT) <= 0) { g.bottom = 6; if (g.worms.length < 7) { const l = rnd(g) < .5; g.worms.push({ segs: [{ c: l ? 0 : COLS - 1, r: ZONE, pc: l ? -1 : COLS, pr: ZONE, hp: 1 }], dir: l ? 1 : -1, v: 1, p: 0, dive: false }); say(g, 'late', l ? 6 : W - 6, ZONE * C); } }
      const n = g.next;
      if (g.spider) {
        const s = g.spider; s.t -= DT; if (s.t <= 0) { s.t = .35 + rnd(g) * .6; s.vx = rnd(g) < .35 ? 0 : s.side * (38 + g.wave * 1.5); s.vy = (rnd(g) < .5 ? -1 : 1) * (55 + g.wave * 2.5); }
        s.x += s.vx * DT; s.y += s.vy * DT; if (s.y > H - 8) { s.y = H - 8; s.vy = -Math.abs(s.vy); } if (s.y < 13 * C) { s.y = 13 * C; s.vy = Math.abs(s.vy); }
        const c = Math.floor(s.x / C), r = Math.floor(s.y / C); if (inside(c, r) && g.cells[r][c]) { g.cells[r][c] = null; say(g, 'munch', s.x, s.y); }
        if (s.x < -12 || s.x > W + 12) g.spider = null;
      } else if ((n.spider -= DT) <= 0) { const side = rnd(g) < .5 ? 1 : -1; n.spider = g.w.spider * (.7 + rnd(g) * .6); g.spider = { x: side > 0 ? -10 : W + 10, y: (14 + rnd(g) * 4) * C, side, vx: side * 45, vy: 50, t: .6 }; say(g, 'spider', 0, 0); }
      if (g.beetle) {
        const b = g.beetle, r0 = Math.floor(b.y / C); b.y += b.v * DT; const r = Math.floor(b.y / C); if (r !== r0 && r > 0 && r < ROWS - 1 && rnd(g) < .4) sow(g, Math.floor(b.x / C), r); if (b.y > H + 10) g.beetle = null;
      } else if (g.w.beetle && (n.beetle -= DT) <= 0) { n.beetle = 5; let k = 0; for (let r = 12; r < ROWS; r++) for (const f of g.cells[r]) if (f) k++; if (k < g.w.beetle + 3) { g.beetle = { x: Math.floor(rnd(g) * COLS) * C + 6, y: -8, v: 95 + g.wave * 3, hp: 2 }; say(g, 'beetle', g.beetle.x, 0); } }
      if (g.scorpion) {
        const s = g.scorpion; s.x += s.dir * 42 * DT; const c = Math.floor(s.x / C), r = Math.floor(s.y / C), f = inside(c, r) && g.cells[r][c]; if (f && !f.dye) { f.dye = true; say(g, 'dye', s.x, s.y); } if (s.x < -14 || s.x > W + 14) g.scorpion = null;
      } else if (g.w.scorpion && (n.scorpion -= DT) <= 0) { n.scorpion = g.w.scorpion * (.8 + rnd(g) * .5); const dir = rnd(g) < .5 ? 1 : -1; g.scorpion = { x: dir > 0 ? -12 : W + 12, y: (2 + Math.floor(rnd(g) * 10)) * C + 6, dir }; say(g, 'scorpion', 0, 0); }
    }

    g.drops = g.drops.filter(d => { d.y += 42 * DT; if (Math.abs(d.x - g.x) < 14 && Math.abs(d.y - g.y) < 14) { if (d.k === 'hush') g.hush = 4; else g.power = { k: d.k, t: 8 }; say(g, 'gift', d.x, d.y, { k: d.k }); return false; } return d.y < H + 8; });

    if (!g.worms.length) { g.is = 'clear'; g.standing = g.cells.flat().filter(Boolean).length; g.score += g.standing * 5; say(g, 'clear'); return; }
    if (g.safe) return;
    const touch = (x, y, a, b) => Math.abs(x - g.x) < a && Math.abs(y - g.y) < b; let hit = g.spider && touch(g.spider.x, g.spider.y, 11, 9) || g.beetle && touch(g.beetle.x, g.beetle.y, 9, 9);
    for (const w of g.worms) for (const s of w.segs) { const q = pos(w, s); if (touch(q.x, q.y, 9, 9)) hit = true; }
    if (hit) { g.lives--; g.hurt = 1.4; g.shots = []; g.drops = []; g.power = null; g.hush = 0; say(g, 'ouch', g.x, g.y); }
  }
  /* After a peck: the bugs that are left start again from the top, and damaged flowers are mended. */
  function back(g) {
    g.hurt = 0; if (g.lives <= 0) { g.is = 'over'; say(g, 'over'); return; }
    const left = g.worms.reduce((n, w) => n + w.segs.length, 0); for (const row of g.cells) for (const f of row) if (f) { f.hp = 4; f.dye = false; }
    calm(g); g.worms = []; worms(g, [Math.max(3, left)]); g.x = W / 2; g.y = H - 18; g.safe = 1.5; say(g, 'back');
  }
  return { create, start, step, pos, C, COLS, ROWS, W, H, ZONE, DT };
})();
if (typeof module !== 'undefined') module.exports = Engine;
