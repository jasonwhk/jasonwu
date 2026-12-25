// node --experimental-default-type=module games/piece-of-cake/test.js : a simple driver tries all eight ways to the four weddings.
import { newRun, step, segAt, middle, SEG, LANES, TOP } from './engine.js';
import { PLACES } from './places.js';
/* care: how well this driver reads the road, from 0 (foot down, sees little) to 1 */
export function drive(seed, turns, care, start = 0, watch) {
  const g = newRun(seed, start), log = []; let lane = 0, think = 0, steer = 0, brake = false, clock = 0;
  while (!g.done && clock < 500) {
    clock += 1 / 120; think -= 1 / 120;
    if (think <= 0) {
      think = .26 - care * .2;
      const row = PLACES[g.place].row, near = g.z > (g.fork - 70) * SEG && !g.side && row < 3, side = g.side || (near ? turns[row] : 0);
      const cost = LANES.map(l => {
        let c = Math.abs(l - lane) * (.2 + care * .4) + Math.abs(l) * .02;
        for (const o of g.cars) { const dz = o.z - g.z, see = 45 + care * 75, meet = dz / Math.max(4, g.v - o.v); if (dz > -4 && dz < see && meet < 4 && (!side || o.side === side) && Math.abs((o.to ?? o.lane) - l) < o.half + 1.6) c += 12 - meet * 2.5; }
        /* look over the shoulder before moving across */
        const here = g.x - middle(g, g.z, side); if (care > .2) for (const o of g.cars) if (o.z - g.z > -4 && o.z - g.z < 4 + Math.max(0, g.v - o.v) * .55 && Math.abs(l - here) > 1.5 && (o.lane - here) * (l - here) > 0 && Math.abs(o.lane - here) > 1.2 && Math.abs(o.lane - here) < Math.abs(l - here) + 1.6) c += 14 * care;
        return c;
      });
      lane = LANES[cost.indexOf(Math.min(...cost))];
      const s = segAt(g, g.z), goal = middle(g, g.z, side) + lane, hold = s.bend * g.v * g.v * .3 / 10.5;
      steer = Math.max(-1, Math.min(1, (goal - g.x) * .3 + hold * (.6 + .4 * care)));
      let worst = 0; for (let d = 0; d < 50 * care + 10; d += 4) worst = Math.max(worst, Math.abs(segAt(g, g.z + d).bend));
      const ok = Math.sqrt((17.5 * (1.12 - .22 * care)) / Math.max(worst, .001));
      const block = g.cars.some(o => o.z - g.z > 0 && o.z - g.z < 6 + (g.v - o.v) * .7 && g.v > o.v + 2 && Math.abs(middle(g, o.z, o.side) + o.lane - g.x) < o.half + 1);
      brake = g.v > ok || block;
    }
    const n = g.route.length; step(g, { steer, brake }); watch?.(g, { steer, brake });
    for (const [e, a] of g.events.splice(0)) if (e === 'check') log.push(`${PLACES[g.place].id} +${(g.time - a).toFixed(1)}`);
    if (!Number.isFinite(g.x + g.v + g.lean)) throw new Error('the numbers broke');
  }
  return { g, log, clock };
}
if (globalThis.process?.argv[1]?.endsWith('test.js')) {
  let bad = 0;
  for (const care of [1, .5, 0]) {
    let home = 0, tiers = 0, legs = 0, hits = 0, left = 0, sec = 0, n = 0, falls = 0;
    for (let way = 0; way < 8; way++) for (let seed = 1; seed <= 4; seed++) {
      const turns = [0, 1, 2].map(b => way >> b & 1 ? 1 : -1), { g, log, clock } = drive(seed * 31 + way, turns, care); n++;
      if (g.state === 'end') { home++; tiers += g.tiers; left += g.left; sec += clock; } legs += g.route.length; hits += g.hits; falls += g.lost;
      if (seed === 1) console.log(`care ${care}`, turns.map(t => t < 0 ? 'L' : 'R').join(''), g.state, 'tiers', g.tiers, 'left', g.time.toFixed(1), 'hits', g.hits, 'lost', g.lost, log.join(', '));
    }
    console.log(`care ${care}: ${home}/${n} reach a wedding, legs ${(legs / n).toFixed(1)}, tiers ${(tiers / home || 0).toFixed(1)}, seconds left ${(left / home || 0).toFixed(1)}, hits ${(hits / n).toFixed(1)}, tiers dropped ${(falls / n).toFixed(1)}, ${(sec / home || 0).toFixed(0)} s\n`);
    if (care === 1 && home < n) { bad++; console.log('FAIL a careful driver should always make it'); }
    if (care === 0 && home > n * .8) { bad++; console.log('FAIL too easy'); }
  }
  process.exitCode = bad ? 1 : 0;
}
