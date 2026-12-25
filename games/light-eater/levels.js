'use strict';
/* Places on the table are [x, y] in patches from the middle, y upwards, angles in degrees anticlockwise from the right.
   dials: [name, least, most, step, start]. m is the size of the gentleman's edge in patches.
   play() works out one try from the dials alone. win() says true, or a sentence about what went wrong.
   sol: the dials that win, one entry per try. best: the same for the cherry. test.js plays all of them. */
const Physics = typeof module !== 'undefined' ? require('./engine.js') : Bent;
const CHAPTERS = ['Light bites', 'Rolling peas', 'Slow food', 'The edge', 'After hours'];

/* One try. ways: everything that moves, T: when it is over. */
function play(L, p) {
  const { send, follow, Fall, flash, still, circling, roundSpeed, depth, tide, at, RAD } = Physics;
  const m = p.m || L.m || 1, hole = L.hole || [0, 0], o = { hx: p.hx ?? hole[0], hy: p.hy ?? hole[1], targets: L.plates || [], pass: L.cherries || [], far: L.far || 11.5, ...L.rules };
  let ways = [], more = {};
  if (L.kind === 'shoot') {
    for (const l of L.lamps) ways.push({ ...send(m, l.at[0], l.at[1], l.aim ?? p.aim, 1, o), light: true });
    for (const l of L.spoons || []) ways.push({ ...send(m, l.at[0], l.at[1], l.aim ?? p.aim, (p.v ?? l.v) / 100, o), pea: true });
  }
  if (L.kind === 'circle') {
    const a = L.angle ?? -90, r = p.seat;
    ways.push({ ...send(m, r * Math.cos(a * RAD), r * Math.sin(a * RAD), a + 90, r > 1.5 * m ? roundSpeed(r, m) : .999, o), pea: true });
    if (L.sitter) ways.push(sit(L.sitter, L.sitterAngle, ways[0].T));
  }
  if (L.kind === 'hang') ways = L.items.map((q, i) => ({ ...sit(p[q.id], q.angle, L.time), item: q }));
  if (L.kind === 'throw') {
    const a = L.angle * RAD, r = L.from;
    ways.push({ ...send(m, r * Math.cos(a), r * Math.sin(a), L.angle, p.v / 100, { ...o, back: true }), pea: true });
    ways.push(sit(r, L.angle, ways[0].T));
  }
  if (L.kind === 'climb') {
    const a = L.angle * RAD, r = p.seat;
    ways.push({ ...send(m, r * Math.cos(a), r * Math.sin(a), L.angle, 1, { ...o, far: L.guest }), light: true, colour: q => Physics.stretched(L.nm, r, Math.max(q, r), m) });
    more.nm = Physics.stretched(L.nm, r, L.guest, m);
  }
  if (L.kind === 'fall') {
    const a = L.angle * RAD, q = new Fall(m, L.from, a, 0, 0), w = follow(q, { h: .02, deep: true });
    ways.push({ ...w, lamp: true });
    for (const T of p.taps || []) { const s = at(w, T); ways.push({ ...follow(Fall.flash(m, Math.max(s.r, .31 * m), a, s.T), { far: L.guest, time: s.T + 90 }), light: true, from: s.r, born: s.T }); }
  }
  if (L.kind === 'noodle') {
    const a = L.angle * RAD, w = follow(new Fall(m, L.from, a, 0, 0), {}), snap = w.pts.find(q => q.r > m && tide(q.r, m) > L.holds), end = snap || w.pts.find(q => q.r <= m);
    const pts = w.pts.slice(0, w.pts.indexOf(end) + 1); ways.push({ ...w, pts, T: end.T, how: snap ? 'snap' : 'eaten', noodle: true });
    more.pull = tide(end.r, m);
    const r = L.neighbour, b = 200 * RAD;
    ways.push({ ...send(m, r * Math.cos(b), r * Math.sin(b), 290, r > 1.6 * m ? roundSpeed(r, m) : .999, { laps: 4, nudge: .012, far: 5 }), pea: true });
  }
  if (L.kind === 'sticks') { more.sticks = depth(p.seat, m); ways.push(sit(p.seat, L.angle, more.sticks)); }
  return { ways, m, hx: o.hx, hy: o.hy, T: Math.max(...ways.map(w => w.T)), p, ...more };

  function sit(r, deg, T) {
    const a = deg * RAD, x = o.hx + r * Math.cos(a), y = o.hy + r * Math.sin(a), rate = still(r, m);
    return { pts: [{ T: 0, x, y, r, a, own: 0 }, { T, x, y, r, a, own: T * rate }], T, how: 'time', passed: [], sits: true, start: r, rate, own: T * rate };
  }
}

const LOST = { eaten: 'He ate it. ', away: 'It left the table. ', time: 'It is still going round. ' };
/* Every plate has to be hit. tried: the ways of earlier tries in this level. */
const allHit = (r, L) => L.plates.every(c => r.ways.some(w => w.hit === c)) || (r.ways.every(w => w.how === 'eaten') ? 'He ate it all. Pass him at a greater distance.' : r.ways.some(w => w.hit) ? 'One of them arrived. The other one still has to.' : null);
const own = w => w.pts[w.pts.length - 1].own;

const LEVELS = [
  { c: 0, t: 'Table nine', kind: 'shoot', go: 'Shine', hole: [.6, 1.2], lamps: [{ at: [-3.6, -4.4] }], dials: [['aim', -60, 150, .5, 5]], rate: 3,
    win: r => r.ways[0].how === 'eaten' || 'It went past him. Aim closer to him.',
    say: 'The gentleman at table nine is a black hole. He eats only light. Drag to aim the lamp, then press Shine.',
    hint: 'Point the lamp straight at him.',
    fact: 'Whatever crosses the edge of a black hole never comes back out, not even light. That is why he is so dark, and why nobody here has ever seen his face.',
    cherry: { t: 'Feed him without aiming at him', ok: r => r.ways[0].how === 'eaten' && Math.abs(Physics.off(r)) > 1.1 }, sol: [{ aim: 53 }], best: [{ aim: 72 }] },
  { c: 0, t: 'Behind his back', kind: 'shoot', go: 'Shine', lamps: [{ at: [0, -5] }], plates: [{ at: [0, 5], d: .5 }], cherries: [{ at: [-2.75, 0], d: .4 }], dials: [['aim', 0, 180, .1, 60]], rate: 5,
    win: allHit,
    say: 'The guest behind him wants light too. You cannot shine through him, so shine past him.',
    hint: 'Aim almost 40° to the side of him. The light comes back towards the middle by itself.',
    fact: 'The light never turned. It went straight ahead all the time, but heavy things bend the space around them, so straight ahead leads round the corner. In 1919 this was seen during an eclipse, with starlight passing the Sun, and Einstein became famous overnight.',
    cherry: { t: 'Light up the cherry on the way', ok: r => r.ways[0].passed.length > 0 },
    sol: [{ aim: 51.6 }], best: [{ aim: 128.3 }] },
  { c: 0, t: 'Seeing double', kind: 'shoot', go: 'Shine', memory: true, lamps: [{ at: [-1.6, -5] }], plates: [{ at: [1.2, 5], d: .45 }], dials: [['aim', 0, 180, .1, 60]], rate: 5,
    win: (r, L, sides) => sides.size > 1 || (sides.size ? 'One way found, and it stays on the cloth. Now find the way round his other side.' : null),
    say: 'There are two ways to reach this guest, one round each side of him. Find both.',
    hint: 'Aim about 36° to one side of him. The other way needs a little more, about 37°.',
    fact: 'This guest now sees your one lamp in two places. Telescopes find galaxies that appear twice, four times or as a whole ring, because something heavy sits in front of them.',
    cherry: { t: 'Do it with only two beams', ok: (r, n) => n <= 2 },
    sol: [{ aim: 36 }, { aim: 109.7 }], best: [{ aim: 36 }, { aim: 109.7 }] },
  { c: 0, t: 'Reading glasses', kind: 'shoot', go: 'Shine', m: .5, lamps: [{ at: [-2.6, -5.2], aim: 90 }, { at: [3.4, -5.2], aim: 90 }], plates: [{ at: [.9, 4.4], d: .45, all: true }], dials: [['hx', -5, 5, .05, -1.2], ['hy', -4, 3.5, .05, 1.5]], rate: 5,
    win: r => r.ways.every(w => w.hit) || (r.ways.some(w => w.hit) ? 'One beam arrived. Try to get both.' : null),
    say: 'Both lamps are stuck. Drag the gentleman to a place where he bends both beams onto the plate.',
    hint: 'Put him low on the table, almost in the middle between the two beams. The beam he is closer to bends more.',
    fact: 'He works like a lens. Astronomers use whole clusters of galaxies as magnifying glasses, and see things behind them that no telescope could show on its own.',
    sol: [{ hx: .05, hy: -3 }] },
  { c: 0, t: 'Second helping', kind: 'shoot', go: 'Shine', lamps: [{ at: [-5, -3], aim: 0 }], plates: [{ at: [4.4, 1.2], d: .35 }], dials: [['m', .2, 2.4, .01, .4]], rate: 5,
    win: r => r.ways[0].hit ? true : r.ways[0].how === 'eaten' ? 'Now he is so heavy that he eats the beam. Make him lighter.' : null,
    say: 'He grows with every meal. Choose how heavy he is, so that the beam bends up to the plate.',
    hint: 'The heavier he is, the more the light bends. Try about 100,000 suns.',
    fact: 'Twice as heavy means twice as wide, always. Squeeze the Sun to 6 km across and it becomes a black hole. For the Earth it takes 18 mm, the size of a cherry.',
    sol: [{ m: 0.82 }] },
  { c: 0, t: 'Return to sender', kind: 'shoot', go: 'Shine', m: 1.2, hole: [.3, -.8], lamps: [{ at: [-1, -4.6] }], plates: [{ at: [1.7, -4.8], d: .6 }], dials: [['aim', 0, 180, .02, 35]], rate: 5, rules: { wait: 4 },
    win: r => r.ways[0].hit && r.ways[0].min < 3 ? true : r.ways[0].how === 'eaten' ? 'A bit too close. He ate it.' : null,
    say: 'This guest sits right beside your lamp. Send the light all the way round him and back.',
    hint: 'Pass him on the left. Find the angle where he just eats the beam, then turn away from him in tiny steps with the dial.',
    fact: 'At one and a half times his size, light can run in a circle. If you stood there, you could look straight ahead and see the back of your own head.',
    sol: [{ aim: 117.26 }] },
  { c: 1, t: 'More room than you think', kind: 'sticks', go: 'Lay them', angle: 90, dials: [['seat', 1.2, 5.6, .02, 2]], rate: 1.6,
    win: r => Math.abs(r.sticks - 5) <= .06 || (r.sticks < 5 ? 'There is not enough room for five. Move the plate out.' : 'There is a gap left. Move the plate in.'),
    say: 'A breadstick is as long as one patch. Move the plate so that exactly five fit in a row between it and his edge.',
    hint: 'He pulls the cloth down into a pit, and the sticks lie on the slope. Four patches from his middle is nearly right.',
    fact: 'Seen from above there is room for only about three. Near something heavy, the way in is longer than the way around it suggests. That is what bent space means, and you can measure it with breadsticks.',
    sol: [{ seat: 4.18 }] },
  { c: 1, t: 'Slow food bends more', kind: 'shoot', go: 'Flick', lamps: [{ at: [-5, -4], aim: 0 }], spoons: [{ at: [-5, -4], aim: 0 }], plates: [{ at: [4.2, 1.4], d: .45, pea: true }], dials: [['v', 20, 95, .5, 90]], rate: 5,
    win: r => !!r.ways[1].hit || (r.ways[1].how === 'eaten' ? 'Too slow. He ate the pea by mistake.' : r.ways[1].turns > 0 ? 'Not quite. Watch where the pea went and change its speed.' : null),
    say: 'Peas fall too. The lamp and the spoon point the same way, so watch the difference. Get the pea into the bowl.',
    hint: 'The slower the pea, the more its way bends. Try about 60% of the speed of light.',
    fact: 'Nothing pulls on the pea. It goes straight ahead through space and through time. The slower something is, the more it is bent time, not bent space, that turns it.',
    sol: [{ v: 71.5 }] },
  { c: 1, t: 'Round and round', kind: 'shoot', go: 'Flick', lamps: [], spoons: [{ at: [0, -4], aim: 0 }], dials: [['v', 20, 70, .1, 30]], rate: 14, rules: { laps: 2, far: 9 }, rings: [3.5, 4.5],
    win: r => { const w = r.ways[0], hi = Math.max(...w.pts.map(q => q.r)); return w.how === 'laps' && w.min > 3.5 && hi < 4.5 ? true : w.how === 'eaten' ? 'Too slow. He ate the pea by mistake.' : w.min <= 3.5 ? 'It dropped below the inner ring. A bit faster.' : 'It climbed over the outer ring. A bit slower.'; },
    say: 'Keep the pea between the two rings for two laps. Only its speed is up to you.',
    hint: 'Try about 40% of the speed of light.',
    fact: 'A pea in orbit feels no weight at all. It is falling freely, and a circle is simply its straightest way through bent space and time.',
    sol: [{ v: 40.5 }] },
  { c: 1, t: 'The flower', kind: 'shoot', go: 'Flick', m: .5, lamps: [], spoons: [{ at: [0, -5], aim: 0 }], cherries: [0, 1, 2].map(i => ({ at: [5 * Math.cos((-90 + 120 * (i + 1)) * Math.PI / 180), 5 * Math.sin((-90 + 120 * (i + 1)) * Math.PI / 180)], d: .32 })), dials: [['v', 10, 35, .1, 26]], rate: 16, rules: { maxPeaks: 3, far: 9 },
    win: r => r.ways[0].passed.length === 3 || (r.ways[0].how === 'eaten' ? 'Too slow. He ate the pea by mistake.' : null),
    say: 'Collect all three cherries with one pea. Each time it comes back out, it comes out somewhere else.',
    hint: 'The closer it dives, the further its way turns. It has to turn by a third of a circle each time. Try about 21%.',
    fact: 'With Newton\'s gravity the pea would come back to the spoon every time. Mercury\'s orbit really does turn like this, by a hair more than Newton allows. Explaining that was the first success of Einstein\'s theory, in 1915.',
    sol: [{ v: 20.7 }] },
  { c: 1, t: 'Twice round the middle', kind: 'shoot', go: 'Flick', m: .6, lamps: [], spoons: [{ at: [0, -5], aim: 0 }], dials: [['v', 12, 35, .01, 26]], rate: 13, rules: { outAt: 4, far: 9 },
    win: r => { const w = r.ways[0]; return w.how === 'eaten' ? 'Too slow. He ate the pea by mistake.' : w.how === 'out' && w.turns >= 2 ? true : w.how !== 'out' ? 'Too fast. It never comes close to him.' : `It went round ${w.turns.toFixed(1)} times before it came back out. A bit slower.`; },
    say: 'Let the pea dive close, go round at least twice, and come back out to the dashed ring.',
    hint: 'Find the speed at which he just does not eat it. Then go up in the smallest steps.',
    fact: 'Newton\'s gravity has no such orbit. Close to a black hole a pea can circle many times and still get away. Two black holes that meet can do this as well, and they shake space with every lap.', rings: [4],
    cherry: { t: 'Go round two and a half times', ok: r => r.ways[0].turns >= 2.5 },
    sol: [{ v: 21.49 }], best: [{ v: 21.44 }] },
  { c: 1, t: 'The last safe seat', kind: 'circle', go: 'Sit down', angle: -90, dials: [['seat', 1.6, 5.4, .02, 5]], rate: 16, rules: { laps: 4, nudge: .004, far: 9, time: 900 },
    win: r => r.ways[0].how !== 'laps' ? 'One sneeze was enough, and the pea fell off its circle. Sit further out.' : r.p.seat > 3.3 ? 'Safe, but he would like company. Try a closer seat.' : true,
    say: 'The pea gets the right speed for its circle, but every lap somebody sneezes. Find a seat within 3.3 patches that lasts four laps.',
    hint: 'Closer than 3 patches no circle survives a sneeze. Stay just outside of that.',
    fact: 'Around every black hole there is a last safe circle, at three times its size. Gas swirls in down to there and then drops. Astronomers see that place as the inner rim of the glowing disc.' , rings: [3.3],
    cherry: { t: 'Sit within 3.1 patches', ok: r => r.ways[0].how === 'laps' && r.p.seat <= 3.1 },
    sol: [{ seat: 3.16 }], best: [{ seat: 3.06 }] },
  { c: 2, t: 'Ice cream for later', kind: 'hang', go: 'Wait', time: 60, items: [{ id: 'ice', icon: 'ice', name: 'Ice cream', angle: 60, want: [0, 30] }], dials: [['ice', 1.02, 5.5, .01, 4]], rate: 9,
    win: r => own(r.ways[0]) <= 30 || 'It melted. Hang it closer to him.',
    say: 'The guest comes in 60 s, but ice cream melts in 30 s. Hang it on its string where time runs slowly.',
    hint: 'The deeper, the slower. Half speed is at one and a third patches from his middle.',
    fact: 'It did not only look slow. For the ice cream, less time went by. Clocks on a mountain run ahead of clocks by the sea, and today\'s best ones can measure a height difference of a millimetre.',
    cherry: { t: 'Let it age less than 12 s', ok: r => own(r.ways[0]) < 12 },
    sol: [{ ice: 1.17 }], best: [{ ice: 1.03 }] },
  { c: 2, t: 'All ready at once', kind: 'hang', go: 'Wait', time: 60, items: [{ id: 'ice', icon: 'ice', name: 'Ice cream', angle: 90, want: [0, 24] }, { id: 'egg', icon: 'egg', name: 'Egg', angle: 215, want: [44, 46] }, { id: 'cheese', icon: 'cheese', name: 'Cheese', angle: 325, want: [53, 55] }], dials: [['ice', 1.02, 5.5, .01, 3.5], ['egg', 1.02, 5.5, .01, 3.5], ['cheese', 1.02, 5.5, .01, 3.5]], rate: 9,
    win: r => { for (const w of r.ways) { const [a, b] = w.item.want, q = own(w), n = w.item.name.toLowerCase(); if (q > b) return `The ${n} got ${q.toFixed(1)} s, which is too much. Hang it closer.`; if (q < a) return `The ${n} got only ${q.toFixed(1)} s. Hang it further out.`; } return true; },
    say: 'Serve everything in 60 s. The egg needs 45 s, the cheese 54 s, and the ice cream melts after 24 s.',
    hint: 'Ice cream closest, about 1.15 patches. The egg at about 2.3, and the cheese at about 5.3.',
    fact: 'One kitchen, three kinds of time. There is no true clock among them. Time simply runs at a different rate at every depth.',
    sol: [{ ice: 1.12, egg: 2.29, cheese: 5.26 }] },
  { c: 2, t: 'What goes up', kind: 'throw', go: 'Throw', from: 2, angle: 90, dials: [['v', 5, 68, .1, 20]], rate: 5, ring: 24,
    win: r => { const w = r.ways[0]; return w.how !== 'back' ? 'That one is not coming back.' : Math.abs(w.T - 24) <= 1 ? true : `It was back after ${w.T.toFixed(1)} s. ${w.T < 24 ? 'Throw harder.' : 'Throw more gently.'}`; },
    say: 'Two peas of the same age. One waits on the string, the other one flies up. Throw it so that it is back after 24 s on the wall clock.',
    hint: 'A bit more than half the speed of light.',
    fact: 'The one that flew freely came back older. Between those two meetings, any other way up and down would have given it less time. That is what falling means to Einstein: straight ahead, through time.',
    sol: [{ v: 56.5 }] },
  { c: 2, t: 'In step', kind: 'circle', go: 'Start', angle: -90, sitter: 2.4, sitterAngle: 130, dials: [['seat', 2.6, 5.4, .01, 5]], rate: 12, rules: { time: 60, far: 9 },
    win: r => { const d = own(r.ways[0]) - own(r.ways[1]); return Math.abs(d) <= .3 ? true : r.ways[0].how === 'eaten' ? 'The pea lost its circle and he ate it.' : d > 0 ? `The flying clock is ${d.toFixed(1)} s ahead. Fly lower.` : `The flying clock is ${(-d).toFixed(1)} s behind. Fly higher.`; },
    say: 'One clock hangs still, one flies round. Flying makes a clock slow, but height makes it fast. Find the circle where both agree after 60 s.',
    hint: 'The circle has to be one and a half times as far out as the clock on the string, so 3.6 patches.',
    fact: 'For satellites this happens about 3,200 km up. GPS satellites fly higher, so their clocks run ahead by 38 millionths of a second a day. Without a correction, the error on your map would grow by kilometres every day.',
    sol: [{ seat: 3.6 }] },
  { c: 3, t: 'Red, please', kind: 'climb', go: 'Shine', angle: 90, guest: 5.4, nm: 450, dials: [['seat', 1.05, 5, .01, 3]], rate: 4,
    win: r => r.nm > 720 ? 'So deep that the light arrives beyond red, and nobody can see it. Come up a little.' : r.nm < 630 ? `It arrived ${r.nm < 500 ? 'blue' : r.nm < 565 ? 'green' : r.nm < 590 ? 'yellow' : 'orange'}. Shine from further down.` : true,
    say: 'Your lamp is blue, but this guest wants red. Move the lamp towards him and shine straight up.',
    hint: 'Light gets redder on its way out. Start at about 1.65 patches from his middle.',
    fact: 'Light cannot slow down when it climbs, so it loses energy instead and turns redder. It is the same thing as slow time: your lamp swings slowly down there, seen from above.',
    sol: [{ seat: 1.59 }] },
  { c: 3, t: 'Last orders', kind: 'fall', go: 'Let go', angle: 90, from: 4, guest: 5.4, dials: [], rate: 5, flashes: 3,
    win: r => { const f = r.ways.filter(w => w.light), up = f.filter(w => w.how === 'away'); if (!f.length) return 'You did not flash at all. Press the button while the lamp falls.'; if (up.some(w => w.from < 1.2)) return true; return up.length ? `Your last flash that arrived came from ${Math.min(...up.map(w => w.from)).toFixed(2)} patches. Wait longer.` : 'Too late. Those flashes were sent from inside, and he ate them all.'; },
    say: 'The lamp falls in. You have three flashes. Send one as late as you can, from below 1.2 patches, that still gets out to the guest.',
    hint: 'His edge is at exactly 1 patch. Press just before the lamp reaches it. Time slows down for you near the end.',
    fact: 'Falling through the edge, you would notice nothing. But space itself pours inward there as fast as light can run, so no flash gets out. The guest sees the lamp slow down, turn red and fade, and never sees it cross.',
    cherry: { t: 'Send one from below 1.06 patches', ok: r => r.ways.some(w => w.light && w.how === 'away' && w.from < 1.06) },
    sol: [{ taps: [12.55] }], best: [{ taps: [12.655] }] },
  { c: 3, t: 'Spaghetti', kind: 'noodle', go: 'Drop it', angle: 70, from: 2.1, holds: 1, neighbour: 1.6, view: 2.5, dials: [['m', .1, 1.2, .01, .15]], rate: 1.6,
    win: r => r.ways[0].how === 'snap' ? 'It snapped before it reached him. The pull was too different at its two ends.' : r.ways[1].how !== 'laps' ? 'The noodle is fine, but now he is so heavy that the pea lost its circle.' : true,
    say: 'This noodle is 1 m long and snaps when one end is pulled 1 g harder than the other. Choose how heavy he is, so that it goes in whole. Keep the pea in orbit too.',
    hint: 'A heavier black hole is gentler at its edge. Try about 40,000 suns.',
    fact: 'Being pulled long and thin really is called spaghettification. A small black hole does it far outside its edge. Into the huge one in the middle of our galaxy you could fall without feeling a thing, at first.',
    sol: [{ m: 0.4 }] },
  { c: 3, t: 'Once more round', kind: 'shoot', go: 'Shine', m: 1.2, hole: [.4, .6], lamps: [{ at: [-1.2, -3.4] }], plates: [{ at: [-3.8, -3], d: .75 }], dials: [['aim', 0, 180, .01, 90]], rate: 5, rules: { wait: 6 },
    win: r => r.ways[0].hit && r.ways[0].turns > 1 ? true : r.ways[0].hit ? 'It arrived, but without going round him first.' : r.ways[0].how === 'eaten' ? 'A bit too close. He ate it.' : null,
    say: 'For dessert: send the light once all the way round him, and only then to the guest.',
    hint: 'Pass him on the left again, close to 111°. Go in the smallest steps.',
    fact: 'The famous photo of a black hole from 2019 shows a dark spot with a ring of light. Part of that ring is light that went round before it came to us. You know now how it got there.',
    sol: [{ aim: 110.94 }] },
  { c: 4, t: 'The table is yours', kind: 'shoot', free: true, go: 'Fire both', lamps: [{ at: [-3, -5] }], spoons: [{ at: [-3, -5] }], dials: [['aim', -90, 270, .1, 70], ['v', 5, 99, .5, 50], ['m', .2, 2.4, .01, 1], ['hx', -5, 5, .05, 0], ['hy', -5, 5, .05, 0]], rate: 8, far: 9,
    win: () => null, rules: { time: 300 },
    say: 'No orders any more. Light and a pea leave together. Move him, change his weight, and draw whatever you like.',
    hint: 'Try 30% of the speed of light and aim a little past him.', fact: '', sol: [] },
];
for (const L of LEVELS) for (const q of [...(L.plates || []), ...(L.cherries || [])]) [q.x, q.y] = q.at;
if (typeof module !== 'undefined') module.exports = { LEVELS, CHAPTERS, play };
