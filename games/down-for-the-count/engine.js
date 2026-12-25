/* The rules, without any drawing. Along a counter, 0 is the guests' door and 1 is the waiter's end. */
export const DT = 1 / 60, OUT = .85, POUR = .13, RUN = 14, GAP = .15, DANCE = 5;
export const KINDS = {
  count: { walk: 1, push: .36, drink: 1.2, pts: 50 },
  bat: { walk: 1.8, push: 1.2, drink: .5, pts: 75 },
  granny: { walk: .7, push: .38, drink: 1.5, pts: 50, tip: true },
  baron: { walk: .8, push: .22, drink: 1.4, pts: 100 },
  misty: { walk: .95, push: .38, drink: 1.1, pts: 100 },
};
const SOLID = 2.8, MIST = 1.3;
export const misty = (g, later = 0) => g.kind === 'misty' && g.mode === 'wait' && (g.age + later) % (SOLID + MIST) > SOLID;
export const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function start(L, seed = 1, round = 0) {
  const rnd = random(seed), bag = [], fast = 1 + round * .15; for (const k in L.mix) for (let i = 0; i < L.mix[k]; i++) bag.push(k);
  const line = Array.from({ length: L.n }, () => bag[Math.floor(rnd() * bag.length)]); line[0] = 'count';
  for (const k in L.mix) if (!line.includes(k)) line[2 + Math.floor(rnd() * (L.n - 2))] = k; // everyone in the mix turns up at least once, or nearly
  const guests = line.splice(0, L.first).map((kind, i) => ({ id: -1 - i, kind, lane: i % L.lanes, x: .1 + rnd() * .25, seat: 0, mode: 'wait', age: rnd() * 1.5, to: 0, sip: 0 }));
  return { L, rnd, line, fast, walk: L.walk * fast, back: L.back * fast, gap: L.gap / fast, t: 0, next: L.gap, last: -1, id: 0, guests, full: [], empty: [], coins: [], me: { y: Math.floor(L.lanes / 2), lane: Math.floor(L.lanes / 2), todo: [], pour: 0, poured: -9, caught: -9 }, dance: 0, score: 0, gone: 0, over: null, events: [] };
}
/* After a mishap the room is cleared. Whoever was still inside queues again. */
export function retry(s) { s.line.unshift(...s.guests.map(g => g.kind)); s.guests = []; s.full = []; s.empty = []; s.coins = []; s.me.todo = []; s.me.pour = 0; s.dance = 0; s.next = .4; s.over = null; }

/* One tap on a counter: run there, or pour if that is where the waiter is or is heading. */
export function tap(s, lane) {
  const q = s.me.todo, goal = q.findLast(a => a >= 0) ?? s.me.lane;
  if (lane === goal) { if (q.filter(a => a === -1).length < 3) q.push(-1); } else if (q.at(-1) >= 0) q[q.length - 1] = lane; else q.push(lane);
}
/* The ship tilts glasses along. Above zero the waiter's end is up. */
export const tilt = s => s.L.place === 'ship' ? Math.sin(s.t * .75) : 0;
const TUNNEL = 13, DARK = 3.2; export const tunnel = s => { if (s.L.place !== 'train') return 0; const p = s.t % TUNNEL - (TUNNEL - DARK - .5); return p < -1 ? 0 : p < 0 ? -1 : Math.min(1, p * 3, (DARK - p) * 3); };
const here = (s, lane) => Math.abs(s.me.y - lane) < .5;
const lose = (s, why, lane, x) => { s.over = { won: false, why, lane, x }; s.events.push(['lost', lane, x, 0, why]); };

export function step(s) {
  if (s.over) return; const { me, L, events } = s, tell = (...a) => events.push(a); s.t += DT;
  /* the waiter */
  if (me.pour > 0) { me.pour -= DT; if (me.pour <= 0) { s.full.push({ lane: me.lane, x: 1, id: ++s.id }); me.poured = s.t; tell('slide', me.lane, 1); } }
  else if (me.y !== me.lane) { const d = me.lane - me.y, m = RUN * DT; me.y = Math.abs(d) <= m ? me.lane : me.y + Math.sign(d) * m; }
  else if (me.todo.length) { const a = me.todo.shift(); if (a < 0) { me.pour = POUR; tell('pour', me.lane, 1); } else if (a !== me.lane) { me.lane = a; tell('run', a, 1); } }
  /* new guests */
  s.next -= DT; if (s.line.length && !s.guests.length) s.next = Math.min(s.next, .4);
  if (s.line.length && s.next <= 0 && s.guests.length < L.crowd) {
    const free = []; for (let i = 0; i < L.lanes; i++) if (!s.guests.some(g => g.lane === i && g.x < GAP)) for (let k = i === s.last ? 1 : 3; k > 0; k--) free.push(i);
    if (free.length) { const lane = free[Math.floor(s.rnd() * free.length)]; s.guests.push({ id: ++s.id, kind: s.line.shift(), lane, x: 0, mode: 'wait', age: s.rnd() * 1.5, to: 0, sip: 0, seat: .16 + s.rnd() * .16 }); s.last = lane; s.next = s.gap * (.7 + s.rnd() * .6); tell('enter', lane, 0); }
  }
  /* the guests */
  s.dance = Math.max(0, s.dance - DT);
  for (const g of s.guests) {
    const K = KINDS[g.kind]; g.age += DT;
    if (g.mode === 'wait') { if (!s.dance && !s.guests.some(o => o !== g && o.lane === g.lane && o.x > g.x && o.x - g.x < GAP && o.mode === 'wait')) { g.x += g.x < g.seat ? .3 * DT : s.walk * K.walk * DT * (1 + Math.sin(g.age * 7) * .8); if (g.x >= 1) { g.x = 1; return lose(s, 'guest', g.lane, 1); } } }
    else if (g.x > g.to) { g.x = Math.max(g.to, g.x - 1.3 * DT); if (g.x <= 0) { g.out = true; s.gone++; s.score += K.pts; tell('happy', g.lane, 0, K.pts, g.kind); if (K.tip) s.coins.push({ lane: g.lane, x: .02, id: ++s.id }); } }
    else if ((g.sip += DT) >= K.drink) { g.mode = 'wait'; g.age = 0; g.seat = 0; s.empty.push({ lane: g.lane, x: g.x + .03, id: ++s.id }); tell('back', g.lane, g.x); if (K.tip) s.coins.push({ lane: g.lane, x: Math.max(0, g.x - .08), id: ++s.id }); }
  }
  s.guests = s.guests.filter(g => !g.out);
  /* the glasses */
  const slope = tilt(s) * .42;
  for (const f of s.full) {
    const was = f.x; f.x -= OUT * (1 + slope) * DT; let who = null;
    for (const g of s.guests) if (g.lane === f.lane && g.mode === 'wait' && g.x <= was + .06 && g.x >= f.x - .02 && !misty(g) && (!who || g.x > who.x)) who = g;
    if (who) { f.out = true; who.mode = 'drink'; who.sip = 0; who.to = who.x - KINDS[who.kind].push; s.score += 10; tell('catch', f.lane, who.x); }
    else if (f.x < -.02 && (s.guests.length || s.line.length)) return lose(s, 'full', f.lane, 0);
  }
  s.full = s.full.filter(f => !f.out && f.x > -.05);
  for (const e of s.empty) { e.x += s.back * (1 - slope) * DT; if (e.x >= 1 && here(s, e.lane)) { e.out = true; me.caught = s.t; s.score += 100; tell('clink', e.lane, 1, 100); } else if (e.x > 1.06) return lose(s, 'empty', e.lane, 1); }
  for (const e of s.coins) { e.x += s.back * .9 * (1 - slope) * DT; if (e.x >= 1 && here(s, e.lane)) { e.out = true; me.caught = s.t; s.score += 500; s.dance = DANCE; tell('coin', e.lane, 1, 500); } else if (e.x > 1.1) { e.out = true; tell('drop', e.lane, 1); } }
  s.empty = s.empty.filter(e => !e.out); s.coins = s.coins.filter(e => !e.out);
  if (!s.line.length && !s.guests.length && !s.empty.length && !s.coins.length) { s.over = { won: true }; tell('won', me.lane, 1); }
}
