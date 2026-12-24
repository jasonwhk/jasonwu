/* The rules, with no drawing in them.
   Heat comes in lumps of 334 kJ, which is what melting 1 kg of ice takes. Warming the water from 0 to 100 °C takes 1.25 lumps and boiling it 6.75,
   rounded here to 1 and 7, so the total of 9 is right: 0 is ice, 1 is cold water, 2 is water at 100 °C, 9 is steam.
   In between, a drop stays what it was until the last lump is in (or out).

   Tiles: # wall  S stove  F freezer  = grate (stops ice)  % cloth (only steam gets through)  ~ pool  x cracked wall  ^ lid  o block of ice
          * ember  + frost  t frozen tulip  @ start (as phase `is`)
   Goals: I lemonade (ice)  V vase (cold water)  T teapot (water at 100 °C)  W whistle (steam) */
export const ICE = 0, WATER = 1, STEAM = 2, FULL = 9;
export const GOALS = { I: [ICE, 0], V: [WATER, 1], T: [WATER, 2], W: [STEAM, 0] };

export function start(L) {
  const g = L.map.map(r => [...r]); let x = 0, y = 0; g.forEach((r, j) => r.forEach((c, i) => { if (c === '@') { x = i; y = j; r[i] = '.'; } }));
  const ph = L.is ?? ICE, s = { g, x, y, ph, e: L.e ?? [0, 1, FULL][ph], hot: L.hot || 0, cold: L.cold || 0, over: '' }; settle(s, []); return s;
}
export const copy = s => ({ ...s, g: s.g.map(r => r.slice()) });
export const at = (s, x, y) => s.g[y]?.[x] ?? '#';
export const near = (s, c) => at(s, s.x, s.y + 1) === c || at(s, s.x, s.y - 1) === c || at(s, s.x - 1, s.y) === c || at(s, s.x + 1, s.y) === c;
export const shut = s => s.g.some(r => r.includes('t'));
const fits = (ph, c) => !'#SF^o'.includes(c) && (c === '=' ? ph !== ICE : c === '%' ? ph === STEAM : c === 'x' ? ph === WATER : c === '~' ? ph === WATER : true);

/* Every action returns what happened, step by step, for the animation: [what, x, y, ...]. An empty list means nothing could happen. */
function enter(s, x, y, log, how) {
  s.x = x; s.y = y; const c = at(s, x, y); log.push([how, x, y]);
  if (c === '*') { s.hot++; s.g[y][x] = '.'; log.push(['ember', x, y]); }
  if (c === '+') { s.cold++; s.g[y][x] = '.'; log.push(['frost', x, y]); }
  if (c === '~') { s.over = 'lost'; log.push(['lost', x, y]); }
  home(s, log);
}
function home(s, log) { const G = GOALS[at(s, s.x, s.y)]; if (!s.over && G && G[0] === s.ph && (s.ph !== WATER || (G[1] === 1 ? s.e === 1 : s.e >= 2)) && !shut(s)) { s.over = 'won'; log.push(['won', s.x, s.y]); } }
function melt(s, x, y, log) { // hand one lump to a block of ice
  if (at(s, x, y) !== 'o' || s.ph === ICE || s.e < 2) return false;
  s.g[y][x] = '.'; s.e--; log.push(['melt', x, y, s.e]); if (s.ph === STEAM && s.e === 2) { s.ph = WATER; log.push(['turn', s.x, s.y, WATER]); } return true;
}
function settle(s, log) {
  while (!s.over) {
    const dy = s.ph === STEAM ? -1 : 1, y = s.y + dy; if (at(s, s.x, y) === 'o' && melt(s, s.x, y, log)) continue;
    if (!fits(s.ph, at(s, s.x, y))) break; enter(s, s.x, y, log, dy > 0 ? 'fall' : 'rise');
  }
  return log;
}
export function move(s, d) {
  const log = []; if (s.over) return log;
  do {
    const x = s.x + d; melt(s, x, s.y, log); if (!fits(s.ph, at(s, x, s.y))) break;
    enter(s, x, s.y, log, s.ph === ICE ? 'slide' : 'step'); settle(s, log);
  } while (s.ph === ICE && !s.over);
  return settle(s, log);
}
/* Why a change is impossible right now, or '' */
export function cannot(s, up) {
  if (s.over) return 'over';
  if (up) return s.e >= FULL ? 'steam' : !s.hot && !near(s, 'S') ? 'ember' : s.e === FULL - 1 && s.ph === WATER && !fits(STEAM, at(s, s.x, s.y)) ? 'room' : '';
  if (s.e <= 0) return 'ice'; if (at(s, s.x, s.y) !== 't' && !s.cold && !near(s, 'F')) return 'frost';
  const to = s.ph === STEAM && s.e === 3 ? WATER : s.e === 1 ? ICE : s.ph, c = at(s, s.x, s.y); return c === 'x' && to === ICE ? '' : fits(to, c) ? '' : 'room';
}
export function heat(s) {
  const log = []; if (cannot(s, true)) return log; const free = near(s, 'S'); if (!free) s.hot--; s.e++; log.push(['heat', s.x, s.y, s.e, free]);
  if (s.ph === ICE) { s.ph = WATER; log.push(['turn', s.x, s.y, WATER]); }
  if (s.ph === WATER && s.e === FULL) { s.ph = STEAM; log.push(['turn', s.x, s.y, STEAM]); if (at(s, s.x, s.y - 1) === '^') { s.g[s.y - 1][s.x] = '.'; log.push(['pop', s.x, s.y - 1]); } }
  home(s, log); return settle(s, log);
}
export function cool(s) {
  const log = []; if (cannot(s, false)) return log; const c = at(s, s.x, s.y), free = c === 't' || near(s, 'F');
  if (c === 't') { s.g[s.y][s.x] = '.'; log.push(['bloom', s.x, s.y]); } else if (!free) s.cold--; s.e--; log.push(['cool', s.x, s.y, s.e, c === 't' ? 'tulip' : free]);
  if (s.ph === STEAM && s.e === 2) { s.ph = WATER; log.push(['turn', s.x, s.y, WATER]); }
  if (s.e === 0) { s.ph = ICE; log.push(['turn', s.x, s.y, ICE]); if (c === 'x') { s.g[s.y][s.x] = '.'; log.push(['burst', s.x, s.y]); } }
  home(s, log); return settle(s, log);
}
export const DO = { l: s => move(s, -1), r: s => move(s, 1), h: heat, c: cool };

/* Shortest way home from here: a step sideways costs 10, a lump of heat 1. Returns { way: 'lrhc...', moves } or null. */
const key = s => `${s.x},${s.y},${s.ph}${s.e},${s.hot},${s.cold}${s.g.map(r => r.join('')).join('')}`;
export function solve(from, most = 150000) {
  const seen = new Set(), q = [[{ s: copy(from), p: null, a: '' }]]; let n = 0;
  for (let cost = 0; cost < q.length; cost++) for (const o of q[cost] || []) {
    if (o.s.over === 'won') { let way = '', p = o; for (; p.p; p = p.p) way = p.a + way; return { way, moves: way.replace(/[hc]/g, '').length, looked: n }; }
    const k = key(o.s); if (seen.has(k)) continue; seen.add(k); if (++n > most) return null;
    for (const a of 'lrhc') { const s = copy(o.s); if (!DO[a](s).length || s.over === 'lost') continue; (q[cost + (a === 'l' || a === 'r' ? 10 : 1)] ||= []).push({ s, p: o, a }); }
  }
  return null;
}
