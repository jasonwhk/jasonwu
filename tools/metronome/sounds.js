'use strict';
/* Every click is worked out here from sine waves and noise, so there are no sound files to load.
   A sound has three voices: [loud beat, normal beat, the small notes in between]. */
const SOUNDS = (() => {
  const TAU = Math.PI * 2;
  const wood = (f, d) => ({ modes: [[f, 1, d], [f * 1.83, .7, d * .6], [f * 2.71, .45, d * .4], [f * .52, .5, d * 1.4]], noise: .5 });
  const block = (f, d) => ({ modes: [[f, 1, d], [f * 2.42, .25, d * .5]], noise: .12 });
  const bell = f => ({ modes: [[f, 1, .22], [f * 2.76, .6, .12], [f * 5.4, .3, .05], [f * .5, .2, .2]], noise: .15 });
  const beep = f => ({ modes: [[f, 1, .03], [f * 2, .25, .03], [f * 3, .2, .02]], noise: 0, attack: .001 });
  const list = {
    wood: ['Wooden', [wood(1750, .012), wood(1180, .012), wood(2300, .006)]],
    bell: ['Wooden with bell', [bell(2093), wood(1180, .012), wood(2300, .006)]],
    block: ['Woodblock', [block(1080, .035), block(760, .03), block(1500, .014)]],
    click: ['Sharp click', [{ modes: [[3100, 1, .005], [4700, .7, .003], [1900, .6, .006]], noise: 1 }, { modes: [[2300, 1, .004], [3500, .6, .003]], noise: .8 }, { modes: [[4200, 1, .003]], noise: .6 }]],
    beep: ['Beep', [beep(1760), beep(1175), beep(1480)]],
    soft: ['Soft tap', [{ modes: [[720, 1, .03], [1440, .3, .015]], noise: .05, attack: .003 }, { modes: [[480, 1, .03], [960, .35, .015]], noise: .05, attack: .003 }, { modes: [[960, 1, .014]], noise: .03, attack: .002 }]],
  };
  const LOUD = [1, .62, .34], made = {};
  // attack and decay in seconds; decay is the time to fall to about a third
  function render(ac, { modes, noise, attack = .0004 }, peak) {
    const rate = ac.sampleRate, longest = Math.max(...modes.map(m => m[2]));
    const buf = ac.createBuffer(1, Math.ceil((longest * 7 + .01) * rate), rate), d = buf.getChannelData(0);
    let top = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / rate;
      let x = noise * (Math.random() * 2 - 1) * Math.exp(-t / .0018);
      for (const [f, g, decay] of modes) x += g * Math.sin(TAU * f * t) * Math.exp(-t / decay);
      d[i] = x * Math.min(1, t / attack); top = Math.max(top, Math.abs(d[i]));
    }
    for (let i = 0; i < d.length; i++) d[i] *= peak / top;
    return buf;
  }
  return {
    names: Object.entries(list).map(([id, s]) => [id, s[0]]),
    has: id => Object.hasOwn(list, id),
    get: (ac, id, voice) => made[id + voice] ||= render(ac, list[id][1][voice], LOUD[voice]),
  };
})();
