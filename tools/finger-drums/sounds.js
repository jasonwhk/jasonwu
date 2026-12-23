'use strict';
/* Every drum is worked out here from sine waves and noise, so there are no sound files to load. */
const KITS = (() => {
  const RATE = 44100, TAU = Math.PI * 2;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741824) - 1;

  const add = (...parts) => {
    const out = new Float32Array(Math.max(...parts.map(p => p.length)));
    for (const p of parts) for (let i = 0; i < p.length; i++) out[i] += p[i];
    return out;
  };
  const gain = (a, g) => a.map(x => x * g);
  const drive = (a, d) => a.map(x => Math.tanh(x * d) / Math.tanh(d));
  const late = (a, sec) => { const n = Math.round(sec * RATE), o = new Float32Array(a.length + n); o.set(a, n); return o; };

  // Filter from the Audio EQ Cookbook: 'lp', 'hp' or 'bp'.
  function filter(a, type, f, q = .7) {
    const w = TAU * f / RATE, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    const [b0, b1, b2] = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
    const o = new Float32Array(a.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < a.length; i++) {
      const x = a[i], y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0;
      x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y;
    }
    return o;
  }
  // decay is the time in seconds to fall to about a third
  const env = (a, decay, attack = .001) => a.map((x, i) => x * Math.min(1, i / (attack * RATE)) * Math.exp(-i / (decay * RATE)));
  const noise = (decay, attack) => env(new Float32Array(Math.ceil(decay * 7 * RATE)).map(rnd), decay, attack);
  function thump(from, to, drop, decay) { // a tone that falls in pitch
    let ph = 0;
    return env(new Float32Array(Math.ceil(decay * 7 * RATE)).map((_, i) => Math.sin(ph += TAU * (to + (from - to) * Math.exp(-i / (drop * RATE))) / RATE)), decay);
  }
  const ring = modes => add(...modes.map(([f, g, d]) => gain(thump(f, f, 1, d), g))); // [pitch, loudness, decay]
  function metal(base, decay, cut, attack) { // six clashing square waves, the classic drum machine cymbal
    const fs = [2, 3, 4.16, 5.43, 6.79, 8.21].map(r => r * base);
    const a = new Float32Array(Math.ceil(decay * 7 * RATE)).map((_, i) => fs.reduce((s, f) => s + (i * f / RATE % 1 < .5 ? 1 : -1), 0) / 6);
    return filter(filter(env(a, decay, attack), 'hp', cut), 'hp', cut);
  }
  const shimmer = (n, lo, hi, decay) => ring(Array.from({ length: n }, () => [lo + (hi - lo) * Math.abs(rnd()), 1 / n, decay * (.4 + .6 * Math.abs(rnd()))]));
  const clap = (cut, tail) => add(...[0, .011, .021].map(t => late(filter(noise(.005), 'bp', cut, 1.1), t)), late(gain(filter(noise(tail), 'bp', cut, .9), .8), .03));
  const skin = (f, decay, slap = .3) => add(thump(f * 1.35, f, .02, decay), gain(thump(f * 1.6, f * 1.59, .02, decay * .4), .35), gain(filter(noise(.012), 'bp', f * 7, .8), slap * 3));

  // Pads in order: kick, snare, hat, open hat, clap, rim, low tom, high tom, crash. Each is [name, picture, loudness, sound].
  const kits = [
    { name: 'Drum kit', choke: true, pads: [
      ['Kick', ['drum', 39, '#17264a'], 1, () => drive(add(thump(150, 52, .025, .13), gain(filter(noise(.006), 'bp', 3200), .9)), 1.6)],
      ['Snare', ['drum', 36, '#c9ccd2'], .8, () => add(thump(260, 186, .015, .055), gain(thump(330, 328, .02, .035), .5), gain(filter(filter(noise(.075), 'hp', 1300), 'lp', 9500), .75))],
      ['Hat', ['hat', 34], .42, () => add(filter(noise(.022), 'hp', 7500), gain(metal(330, .02, 7000), .5))],
      ['Open hat', ['cymbal', 36, '#e8a92e'], .42, () => add(filter(noise(.17), 'hp', 7000), gain(metal(330, .19, 6500), .6))],
      ['Clap', ['hands'], .7, () => clap(1300, .055)],
      ['Rim', ['stick', 36, '#c9ccd2'], .6, () => add(ring([[1720, 1, .009], [830, .7, .014], [2600, .4, .005]]), gain(noise(.002), .5))],
      ['Low tom', ['drum', 39, '#2f8f8a'], .95, () => skin(92, .19)],
      ['High tom', ['drum', 33, '#2f8f8a'], .9, () => skin(158, .14)],
      ['Crash', ['cymbal', 40, '#f3b233'], .5, () => add(gain(filter(noise(.42, .002), 'hp', 4200), .8), shimmer(26, 2600, 9500, .6), gain(filter(noise(.05), 'bp', 2500), .5))],
    ] },
    { name: 'Drum machine', choke: true, pads: [
      ['Boom', ['button', '#f3b233'], 1, () => drive(add(thump(135, 46, .03, .34), gain(noise(.002), .2)), 1.4)],
      ['Snap', ['button', '#fdeccb'], .75, () => add(thump(240, 178, .02, .05), gain(thump(335, 330, .02, .035), .6), gain(filter(noise(.06), 'hp', 2200), .8))],
      ['Hat', ['button', '#7cc7e8'], .42, () => metal(205, .025, 7500)],
      ['Open hat', ['button', '#7cc7e8'], .42, () => metal(205, .2, 7500)],
      ['Clap', ['button', '#fdeccb'], .75, () => clap(1050, .09)],
      ['Cowbell', ['button', '#ff9b54'], .5, () => { const sq = f => new Float32Array(26000).map((_, i) => i * f / RATE % 1 < .5 ? 1 : -1); const a = add(sq(540), sq(800)); return filter(add(env(a, .02), gain(env(a, .1), .5)), 'bp', 1000, .8); }],
      ['Low tom', ['button', '#7fd1ae'], .9, () => thump(125, 82, .06, .19)],
      ['High tom', ['button', '#7fd1ae'], .85, () => thump(235, 165, .05, .13)],
      ['Cymbal', ['button', '#f3b233'], .5, () => add(metal(205, .5, 5200), gain(filter(noise(.3), 'hp', 8000), .15))],
    ] },
    { name: 'Hand drums', pads: [
      ['Djembe', ['wood', 39, '#9a5a2c'], 1, () => add(thump(105, 72, .02, .16), gain(filter(noise(.012), 'lp', 900), .8))],
      ['Bongo', ['wood', 32, '#c9803d'], .8, () => skin(395, .06, .5)],
      ['Shaker', ['egg'], .45, () => add(filter(noise(.028, .018), 'bp', 7200, .9), gain(late(filter(noise(.014, .006), 'bp', 7800), .055), .5))],
      ['Tambourine', ['tambourine'], .5, () => add(filter(noise(.05), 'hp', 6500), shimmer(16, 5200, 11500, .14))],
      ['Clap', ['hands'], .7, () => clap(1500, .04)],
      ['Claves', ['claves'], .6, () => ring([[2480, 1, .028], [5100, .15, .01]])],
      ['Low conga', ['wood', 39, '#b4262c'], .9, () => skin(176, .17, .35)],
      ['High conga', ['wood', 35, '#e8a92e'], .85, () => skin(262, .11, .5)],
      ['Triangle', ['triangle'], .4, () => ring([[1310, .3, .5], [3420, 1, .7], [5210, .7, .5], [7480, .5, .35], [9120, .3, .2]])],
    ] },
    { name: 'Kitchen', pads: [
      ['Table', ['table'], 1, () => add(thump(130, 78, .012, .07), ring([[212, .5, .04], [347, .25, .025]]), gain(filter(noise(.006), 'lp', 1800), .8))],
      ['Pan', ['pan'], .7, () => add(ring([[410, .8, .07], [987, .7, .06], [1730, .5, .05], [2890, .4, .03]]), gain(filter(noise(.03), 'hp', 2500), .6))],
      ['Spoons', ['spoons'], .45, () => { const t = ring([[4100, 1, .012], [6350, .8, .01], [8700, .5, .007]]); return add(t, gain(late(t, .022), .5)); }],
      ['Rice jar', ['rice'], .45, () => add(filter(noise(.05, .03), 'bp', 5200, .8), gain(late(filter(noise(.03, .01), 'bp', 6200), .09), .7))],
      ['Chop', ['board'], .7, () => add(ring([[620, 1, .022], [1180, .6, .015], [2050, .3, .01]]), gain(filter(noise(.004), 'hp', 2000), .9))],
      ['Glass', ['glass'], .45, () => ring([[2140, 1, .3], [4720, .45, .16], [7650, .25, .08]])],
      ['Big pot', ['pot', 39], .75, () => add(ring([[196, 1, .22], [431, .6, .2], [747, .45, .15], [1262, .25, .1]]), gain(noise(.003), .5))],
      ['Small pot', ['pot', 32], .7, () => add(ring([[362, 1, .17], [815, .6, .15], [1420, .4, .11], [2330, .25, .07]]), gain(noise(.003), .5))],
      ['Lid', ['lid'], .5, () => add(ring([[873, .5, .5], [1391, .8, .45], [2263, .8, .4], [3517, .6, .3], [4870, .5, .22], [6610, .4, .15]]), gain(filter(noise(.06), 'hp', 4000), .5))],
    ] },
  ];
  return kits.map(k => ({ name: k.name, choke: k.choke, pads: k.pads.map(([name, art, level, make]) => ({
    name, art, buffer() {
      if (this.made) return this.made;
      const a = make(); let top = 0;
      for (const x of a) top = Math.max(top, Math.abs(x));
      const fade = Math.min(400, a.length), g = level / top;
      this.made = new AudioBuffer({ length: a.length, sampleRate: RATE });
      this.made.copyToChannel(a.map((x, i) => x * g * Math.min(1, (a.length - i) / fade)), 0);
      return this.made;
    },
  })) }));
})();
