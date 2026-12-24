'use strict';
/* The rules of Nine Lives, without any drawing. One unit is one cell. Row 0 is the pavement where Pamuk starts,
   1 to 5 the street, 6 the quay, 7 to 11 the Bosporus and 12 the houses. */
const Engine = (() => {
  const HOMES = [.4, 2.2, 4, 5.8, 7.6], TOP = 12, QUAY = 6, WARM = 30, HOP = .12;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const LEN = { taxi: 1.7, car: 1.6, bus: 2.2, cart: 1.6, scooter: 1.2, tram: 4.2, dolphins: 3, pair: 2, boat: 2.6, ferry: 4.8, barge: 3.4 };
  // speed in cells a second (minus is to the left), the length after which a lane repeats, and per difficulty what is in it: [kind, place, dives]
  const LANES = {
    1: [-1.2, 13, [['taxi', 0], ['car', 4.5], ['taxi', 9]], [['taxi', 0], ['car', 4], ['taxi', 8]], [['taxi', 0], ['car', 3.4], ['taxi', 6.6], ['car', 9.8]]],
    2: [.8, 12, [['cart', 0], ['cart', 6]], [['cart', 0], ['cart', 4], ['cart', 8]], [['cart', 0], ['cart', 4], ['cart', 8]]],
    3: [-1.6, 14, [['bus', 0], ['taxi', 7]], [['bus', 0], ['taxi', 5], ['car', 9.5]], [['bus', 0], ['taxi', 4.7], ['bus', 9]]],
    4: [2.6, 15, [['scooter', 0], ['scooter', 7]], [['scooter', 0], ['scooter', 2.4], ['scooter', 9]], [['scooter', 0], ['scooter', 2.4], ['scooter', 7.5], ['scooter', 9.9]]],
    5: [-1.5, 15, [['tram', 0]], [['tram', 0], ['taxi', 8.5]], [['tram', 0], ['car', 7.2], ['taxi', 10.8]]],
    7: [-1, 13.5, [['dolphins', 0], ['dolphins', 4.5, 0], ['dolphins', 9]], [['dolphins', 0], ['dolphins', 4.5, 0], ['dolphins', 9, 3]], [['dolphins', 0, 0], ['pair', 5], ['dolphins', 9.3, 3]]],
    8: [.8, 13, [['boat', 0], ['boat', 4.3], ['boat', 8.6]], [['boat', 0], ['boat', 4.3], ['boat', 8.6]], [['boat', 0], ['boat', 6]]],
    9: [-1.5, 15, [['ferry', 0], ['ferry', 7.5]], [['ferry', 0], ['ferry', 7.5]], [['ferry', 0], ['boat', 8]]],
    10: [1, 12, [['pair', 0], ['pair', 4, 1], ['pair', 8]], [['pair', 0, 4], ['pair', 4, 1], ['pair', 8]], [['pair', 0, 4], ['pair', 4], ['pair', 8, 1.5]]],
    11: [-1.1, 13, [['barge', 0], ['barge', 6.5]], [['barge', 0], ['barge', 6.5]], [['barge', 0], ['boat', 6.5]]],
  };
  const mod = (a, n) => (a % n + n) % n;
  const cache = {};
  function lane(row, day) {
    const l = LANES[row]; if (!l) return null;
    return cache[row + ' ' + day] ??= { v: l[0] * Math.min(2, 1 + .09 * day), P: l[1], items: l[day < 2 ? 2 : day < 5 ? 3 : 4].map(([kind, x, dive]) => ({ kind, x, len: LEN[kind], dive })) };
  }
  // 1 is up, 0 is under water. It sinks slowly, so there is a moment to leave.
  function afloat(it, t) {
    if (it.dive === undefined) return 1;
    const u = mod(t + it.dive, 7); return u < 4 ? 1 : u < 5.2 ? 1 - (u - 4) / 1.2 * .6 : u < 6.5 ? 0 : (u - 6.5) * 2;
  }
  // The thing in a lane that covers x, give or take a bit, and how far along it x is.
  function under(l, t, x, slack) {
    for (const it of l.items) { const u = mod(x - it.x - l.v * t + slack, l.P) - slack; if (u <= it.len + slack) return { it, u }; }
    return null;
  }
  const dogAt = (S, t = S.t) => S.day < 3 ? null : (() => { const u = mod(t * 1.3, 16); return { x: u < 8 ? u : 16 - u, dir: u < 8 ? 1 : -1 }; })();

  function create(day = 0) {
    const S = { day, score: 0, lives: 9, t: 47, left: WARM, fed: HOMES.map(() => false), lo: 0, hi: 8, state: 'play', wait: 0, guest: null, nextGuest: 9, kitten: null, events: [], rnd: Math.random };
    respawn(S); newKitten(S); return S;
  }
  function respawn(S) { S.cat = { x: 4, row: 0, face: 'up', hop: null, next: null, high: 0, carry: false, bump: 0 }; S.left = WARM; S.state = 'play'; }
  function newKitten(S) { S.kitten = S.day < 1 ? null : { row: 8, i: S.rnd() * lane(8, S.day).items.length | 0 }; }
  function kittenX(S) { const l = lane(8, S.day), it = l.items[S.kitten.i]; return mod(it.x + 1.75 + l.v * S.t - 4 + l.P / 2, l.P) + 4 - l.P / 2; }
  function die(S, how) { S.state = 'dead'; S.how = how; S.wait = 1.7; S.lives--; S.cat.next = null; S.events.push(how === 'water' || how === 'edge' ? 'splash' : 'hit'); }

  function move(S, dx, dy) {
    const c = S.cat; if (S.state !== 'play') return;
    if (c.hop) { c.next = [dx, dy]; return; }
    c.face = dy > 0 ? 'up' : dy < 0 ? 'down' : dx < 0 ? 'left' : 'right';
    const row = c.row + dy; if (row < 0) return;
    let x = c.x + dx;
    if (row === TOP) {
      const i = HOMES.findIndex(h => Math.abs(h - x) <= .75);
      if (i < 0 || S.fed[i]) { c.bump = .25; S.events.push(i < 0 ? 'wall' : 'full'); return; }
      x = HOMES[i];
    } else if (!LANES[row] || row < QUAY) { x = Math.round(x); if (x < S.lo || x > S.hi) { if (dx) return; x = Math.max(S.lo, Math.min(S.hi, x)); } }
    c.hop = { x: c.x, row: c.row, tx: x, tr: row, k: 0 }; S.events.push('hop');
  }
  function land(S) {
    const c = S.cat;
    if (c.row > c.high && c.row < TOP) { S.score += 10 * (c.row - c.high); c.high = c.row; }
    if (c.row === TOP) {
      const i = HOMES.indexOf(c.x), g = S.guest && S.guest.i === i && S.guest.age > .8 ? S.guest.kind : null;
      if (g === 'dog') return die(S, 'dog');
      S.fed[i] = true; S.home = i; S.gain = 50 + 10 * Math.floor(S.left / 2) + (g === 'fish' ? 200 : 0) + (c.carry ? 200 : 0); S.score += S.gain;
      S.state = 'eat'; S.wait = 1; S.events.push(g === 'fish' || c.carry ? 'bonus' : 'home'); if (S.guest && S.guest.i === i) S.guest = null; if (c.carry) newKitten(S);
      return;
    }
    if (c.row > QUAY) {
      const l = lane(c.row, S.day), p = under(l, S.t, c.x, .3); if (!p || afloat(p.it, S.t) < .05) return die(S, 'water');
      const u = Math.max(.25, Math.min(p.it.len - .25, p.u)); c.x += u - p.u;
    }
  }
  function tick(S, dt) {
    S.t += dt; const c = S.cat; c.bump = Math.max(0, c.bump - dt);
    if (S.state !== 'play') { if (S.state !== 'over' && (S.wait -= dt) <= 0) settle(S); return; }
    if ((S.left -= dt) <= 0) { S.left = 0; return die(S, 'hungry'); }
    if (S.guest) { S.guest.age += dt; if (S.guest.age > 6) S.guest = null; }
    else if ((S.nextGuest -= dt) < 0) { const free = HOMES.map((_, i) => i).filter(i => !S.fed[i]); if (free.length > (S.day ? 1 : 0)) S.guest = { i: free[S.rnd() * free.length | 0], kind: S.day && S.rnd() < .5 ? 'dog' : 'fish', age: 0 }; S.nextGuest = 5 + S.rnd() * 6; }
    if (c.hop) {
      const h = c.hop; h.k += dt / HOP; if (h.tr === h.row && h.row > QUAY) { const d = lane(h.row, S.day).v * dt; h.x += d; h.tx += d; }
      const k = Math.min(1, h.k); c.x = h.x + (h.tx - h.x) * k; c.row = k < .5 ? h.row : h.tr;
      if (k === 1) { c.x = h.tx; c.row = h.tr; c.hop = null; land(S); if (S.state !== 'play') return; if (c.next) { const n = c.next; c.next = null; move(S, ...n); } }
    } else if (c.row > QUAY && c.row < TOP) {
      const l = lane(c.row, S.day), p = under(l, S.t - dt, c.x, .3); c.x += l.v * dt;
      if (!p || !afloat(p.it, S.t)) return die(S, 'water');
    }
    if (c.row > QUAY && c.row < TOP && (c.x < S.lo - .7 || c.x > S.hi + .7)) return die(S, 'edge');
    if (c.row > 0 && c.row < QUAY) { const p = under(lane(c.row, S.day), S.t, c.x, .2); if (p) return die(S, p.it.kind); }
    const d = dogAt(S); if (d && c.row === QUAY && Math.abs(d.x - c.x) < .55) return die(S, 'dog');
    if (S.kitten && !c.carry && c.row === 8 && !c.hop && Math.abs(kittenX(S) - c.x) < .75) { c.carry = true; S.kitten = null; S.events.push('kitten'); }
  }
  function settle(S) {
    if (S.state === 'dead') { if (S.lives < 1) { S.state = 'over'; S.events.push('over'); return; } if (S.cat.carry) newKitten(S); return respawn(S); }
    if (S.state === 'eat' && S.fed.every(Boolean)) { S.state = 'full'; S.wait = 2.4; S.score += 1000; S.events.push('day'); return; }
    if (S.state === 'full') { S.day++; S.lives = Math.min(9, S.lives + 1); S.fed = HOMES.map(() => false); S.guest = null; S.nextGuest = 7; respawn(S); newKitten(S); S.events.push('newday'); return; }
    respawn(S);
  }
  return { HOMES, TOP, QUAY, WARM, DAYS, LEN, LANES, mod, lane, afloat, under, dogAt, kittenX, create, move, tick };
})();
if (typeof module !== 'undefined') module.exports = Engine;
