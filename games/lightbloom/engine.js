'use strict';
/* The light itself: no drawing, no page. Everything sits on a grid.
   Directions run clockwise in 45° steps: 0 east, 2 south, 4 west, 6 north.
   Colours are three bits, one per primary: red 1, green 2, blue 4. */
const Light = (() => {
  const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
  const FAINT = 1 / 200, MAX_STEPS = 4000;

  /* A level piece is [type, x, y, a, b]:
     lamp a=colour b=direction | mirror, split, prism a=start b=solution
     filter, flower a=colour | wall */
  const TURNS = { mirror: 8, split: 8, prism: 8 };

  /* What a piece does to one beam: a list of [direction, colour, share of the power]. */
  function hit(type, state, d, c) {
    if (type === 'filter') return c & state ? [[d, c & state, 1]] : [];
    if (type === 'mirror' || type === 'split') {
      // state is the angle of the glass in 22.5° steps, so the beam turns twice as far.
      const out = (state - d + 8) % 8;
      if (out === d) return []; // edge on: the frame is in the way
      return type === 'mirror' ? [[out, c, 1]] : [[d, c, .5], [out, c, .5]];
    }
    if (type === 'prism') {
      // state is where the thick side points. Light bends towards it, blue the most.
      const side = (state - d + 8) % 8;
      if (side % 4 === 0) return [[d, c, 1]];
      const s = side < 4 ? 1 : 7;
      return [0, 1, 2].filter(i => c >> i & 1).map(i => [(d + s * i) % 8, 1 << i, 1]);
    }
    return []; // lamps, walls and flowers stop light
  }

  /* Follow every beam. states[i] is the turn of pieces[i]; null means "not decided"
     and stops the light there (only the level checker uses that). */
  function trace(level, states) {
    const at = new Map(level.p.map((q, i) => [q[1] + q[2] * level.w, i]));
    const segs = new Map(), got = level.p.map(() => 0), touched = new Set();
    const queue = [];
    level.p.forEach(q => { if (q[0] === 'lamp') queue.push([q[1], q[2], q[4], q[3], 1]); });
    for (let n = 0; n < queue.length && n < MAX_STEPS; n++) {
      const [x, y, d, c, power] = queue[n];
      const nx = x + DX[d], ny = y + DY[d], inside = nx >= 0 && ny >= 0 && nx < level.w && ny < level.h;
      const i = inside ? at.get(nx + ny * level.w) : undefined;
      const wall = (a, b) => level.p[at.get(a + b * level.w)]?.[0] === 'wall';
      const pinched = d % 2 && inside && wall(nx, y) && wall(x, ny);
      const stop = !inside || pinched || level.p[i]?.[0] === 'wall';
      const key = `${x},${y},${d}`;
      let s = segs.get(key);
      if (!s) segs.set(key, s = { x, y, d, c: 0, power: 0, half: stop });
      s.c |= c; s.power = Math.min(1, s.power + power);
      if (stop) continue;
      if (i === undefined) { queue.push([nx, ny, d, c, power]); continue; }
      got[i] |= c;
      const type = level.p[i][0];
      if (TURNS[type] && states[i] == null) { touched.add(i); continue; }
      for (const [od, oc, share] of hit(type, type === 'filter' ? level.p[i][3] : states[i], d, c))
        if (power * share > FAINT) queue.push([nx, ny, od, oc, power * share]);
    }
    return { segs: [...segs.values()], got, touched };
  }

  const solved = (level, got) => level.p.every((q, i) => q[0] !== 'flower' || got[i] === q[3]);
  return { DX, DY, TURNS, trace, solved, hit };
})();
