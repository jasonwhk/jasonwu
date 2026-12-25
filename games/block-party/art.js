'use strict';
/* Everything Block Party draws. Characters are in units of a hundredth of a block, with their feet at 0,0. */
const Art = (() => {
  const INK = '#1c1530', P = d => new Path2D(d);
  const E = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, 7); return p; };
  const RR = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  // bar: page colour, sky top and bottom, far towers, left and right wall, then the roof before, half way and at a party
  const HOODS = [
    { when: 'Eight o’clock', bar: '#c93f22', sky: ['#f4733d', '#ffc56b'], far: '#e0592e', left: '#1f7f86', right: '#125a66', roof: ['#b4cfc4', '#ffd23f', '#ff2f6d'], sun: '#ffe9a8', rope: INK },
    { when: 'Ten o’clock', bar: '#1b3a9c', sky: ['#1d3fae', '#6a8cff'], far: '#2b51c9', left: '#ee6a45', right: '#b8432c', roof: ['#f3c9b4', '#ffd23f', '#19c9a3'], sun: '#fff4cf', rope: '#fff' },
    { when: 'Midnight', bar: '#0c3b35', sky: ['#082b2a', '#0f6a58'], far: '#0c4a43', left: '#f1e3c4', right: '#c7ae83', roof: ['#5d8379', '#ff9bc7', '#ff5a36'], sun: '#fdf6e0', rope: '#fff' },
    { when: 'Three o’clock', bar: '#8c1546', sky: ['#6d0f3b', '#d8386f'], far: '#94184e', left: '#4a7bff', right: '#2a4fc4', roof: ['#a9bcf2', '#ff9f43', '#ffe14a'], sun: '#ffe0ec', rope: '#fff' },
    { when: 'Five o’clock', bar: '#2784b8', sky: ['#55b7e6', '#ffd9c2'], far: '#7fc6e8', left: '#fff6ec', right: '#dcb8c0', roof: ['#a79db8', '#5fd0ff', '#ff7a1a'], sun: '#ff8f5a', rope: INK },
  ];

  /* A figure is a list of [colour, path]. The outline goes round all of it: white for friends, dark for trouble. */
  function figure(g, parts, line, w = 9) {
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = g.fillStyle = line; g.lineWidth = w;
    for (const [c, p, s] of parts) if (!s) { g.stroke(p); g.fill(p); }
    for (const [c, p, s] of parts) { if (s) { g.strokeStyle = c; g.lineWidth = s; g.stroke(p); } else { g.fillStyle = c; g.fill(p); } }
  }
  const FUR = '#c9622b', FUR2 = '#a34a1d', CREAM = '#ffe6c7', BAND = '#00b8c4';
  const joey = [[FUR2, P('M18 -43Q12 -57 17 -59Q23 -55 22 -44Z')], [FUR2, P('M25 -44Q27 -58 32 -58Q35 -51 29 -42Z')], ['#e08a4a', E(24, -38, 9, 8)], [INK, E(28, -39, 1.7)], [INK, E(33, -36, 1.8)], [INK, P('M16 -38A8.5 8.5 0 0 1 27 -47'), 2.5], ['#ff2f6d', E(19, -38, 4, 5)]];
  const side = air => [
    [FUR2, air ? P('M-14 -30C-30 -34 -44 -30 -60 -44C-65 -47 -68 -41 -64 -38C-46 -20 -26 -14 -8 -16Z') : P('M-14 -28C-30 -22 -36 -7 -62 -7C-68 -7 -68 1 -62 1C-38 3 -20 0 -6 -14Z')],
    [FUR2, P('M10 -86Q0 -112 9 -117Q19 -110 19 -88Z')], [FUR2, air ? P('M-14 -10L-30 8Q-36 14 -28 15L-20 12L2 -8Z') : P('M-12 -8H22Q33 -8 33 0H-12Q-20 -3 -12 -8Z')],
    [FUR, P('M-22 -26C-20 -50 -2 -62 6 -74L26 -66C28 -50 26 -32 14 -16Z')], [FUR, E(-6, -23, 20, 19)], [CREAM, P('M22 -62C30 -46 27 -26 10 -15C5 -28 11 -48 22 -62Z')],
    ...joey, ['#eec193', P('M8 -30Q22 -26 30 -33Q30 -18 12 -12Q5 -20 8 -30Z')],
    [FUR, P('M8 -90Q24 -96 32 -86Q46 -80 44 -72Q38 -65 22 -67Q6 -68 8 -90Z')], [FUR, P('M19 -88Q18 -114 28 -117Q35 -104 28 -87Z')], ['#ffb58a', P('M22 -91Q22 -108 27 -111Q30 -102 26 -90Z')],
    [BAND, P('M7 -87Q20 -95 32 -87L31 -81Q19 -88 7 -80Z')], [INK, E(43, -76, 3.6, 3)], [INK, E(29, -77, 2.6, 3)], [FUR2, air ? P('M12 -57L30 -68') : P('M12 -56Q20 -48 31 -50'), 6.5],
  ];
  const rear = air => [
    [FUR2, P('M-8 -87Q-22 -108 -14 -117Q-3 -112 -2 -90Z')], [FUR2, P('M8 -87Q22 -108 14 -117Q3 -112 2 -90Z')], [FUR2, E(-17, air ? 4 : -4, 8, air ? 10 : 5)], [FUR2, E(17, air ? 4 : -4, 8, air ? 10 : 5)],
    [FUR, P('M-16 -24C-18 -50 -10 -66 0 -68C10 -66 18 -50 16 -24Z')], [FUR, E(-13, -22, 13, 17)], [FUR, E(13, -22, 13, 17)], [FUR, E(0, -78, 15, 14)], [BAND, P('M-15 -83Q0 -92 15 -83V-77Q0 -86 -15 -77Z')],
    [FUR2, air ? P('M-8 -28C-10 -10 -8 10 0 22C4 28 10 24 8 18C4 4 8 -10 8 -28Z') : P('M-8 -28C-11 -8 -2 5 20 7C27 7 27 0 21 -1C8 -4 8 -14 8 -28Z')],
  ];
  const TILDA = { side: side(false), sideAir: side(true), rear: rear(false), rearAir: rear(true) };
  function tilda(g, up, air) { figure(g, TILDA[(up ? 'rear' : 'side') + (air ? 'Air' : '')], '#fff', 8); }

  const HIDE = '#8f7fa6', HIDE2 = '#b8a6cc';
  const boom = [
    ['#ff7ab8', E(-16, -4, 14, 7)], ['#ff7ab8', E(16, -4, 14, 7)], ['#ffe14a', P('M-32 -8C-42 -42 -24 -58 0 -58C24 -58 42 -42 32 -8Q0 0 -32 -8Z')],
    ...[[-22, -20], [-8, -12], [8, -22], [22, -14], [-14, -34], [20, -36]].map(([x, y]) => ['#fff', E(x, y, 3.5)]),
    [HIDE, E(-24, -98, 7)], [HIDE, E(24, -98, 7)], [HIDE, E(0, -84, 27, 22)], ['#2fd0b5', RR(-23, -115, 15, 13, 5)], ['#2fd0b5', RR(-7.5, -119, 15, 14, 5)], ['#2fd0b5', RR(8, -115, 15, 13, 5)],
    [INK, P('M-15.5 -115V-102M0 -119V-105M15.5 -115V-102'), 1.6],
    ['#fff', E(-10, -88, 7.5)], ['#fff', E(10, -88, 7.5)], [INK, E(-8.5, -86, 3.2)], [INK, E(8.5, -86, 3.2)], [HIDE, P('M-20 -97L-1 -90L-1 -99Z')], [HIDE, P('M20 -97L1 -90L1 -99Z')], [INK, P('M-18 -96L-3 -90M18 -96L3 -90'), 3.4],
    [HIDE2, E(0, -65, 34, 17)], [INK, E(-13, -73, 3.4, 2.4)], [INK, E(13, -73, 3.4, 2.4)], [INK, P('M-18 -57Q0 -67 18 -57'), 3], ['#fff', RR(-11, -63, 6, 7, 1.5)], ['#fff', RR(5, -63, 6, 7, 1.5)],
  ];
  const duvet = [
    [HIDE, E(-31, -46, 6)], [HIDE2, E(-38, -24, 17, 19)], ['#fff', RR(-30, -48, 62, 48, 20)], ['#4a7bff', P('M-18 -48H-6V0H-18Z')], ['#4a7bff', P('M6 -48H18V0H6Z')], ['#fff', E(30, -24, 12, 24)], [INK, P('M30 -10C22 -14 23 -36 31 -36C38 -34 37 -18 31 -18C28 -18 28 -26 31 -27'), 2.5],
    ['#2fd0b5', RR(-42, -53, 13, 11, 5)], [INK, E(-50, -26, 2.2, 3)], [INK, E(-44, -20, 2.2, 3)], [INK, P('M-40 -33Q-36 -29 -32 -33'), 2.6],
  ];
  const balloon = [['#0f7fd6', P('M-6 -46L-9 -56Q0 -52 9 -56L6 -46Z')], ['#1ea5ff', E(0, -24, 25, 24)], ['#0f7fd6', P('M-24 -18C-14 -8 10 -26 24 -18C22 6 -20 8 -24 -18Z')], ['#fff', E(-10, -34, 6, 4, -.6)]];
  const tortoise = [['#f0b27a', E(-20, -5, 8, 6)], ['#f0b27a', E(14, -5, 8, 6)], ['#f0b27a', P('M16 -16Q26 -20 25 -40Q26 -52 38 -51Q50 -48 47 -38Q40 -32 37 -24Q32 -8 16 -8Z')], ['#2f9e5b', P('M-34 -8C-34 -50 24 -50 26 -8Z')], ['#1d7340', P('M-14 -34L-4 -38L6 -34L6 -22L-4 -17L-14 -22Z')], ['#1d7340', P('M-31 -20L-22 -26L-19 -12L-32 -11Z')], ['#1d7340', P('M22 -21L13 -26L11 -12L25 -11Z')], ['#e23a3a', P('M25 -49Q30 -62 44 -57L55 -50L46 -47Z')], [INK, E(40, -43, 2.4)], [INK, P('M43 -37Q46 -36 48 -39'), 2]];
  const lolly = [['#d9a066', RR(-5, -16, 10, 18, 4)], ['#ff5ea8', P('M-19 -14V-50Q-19 -70 0 -70Q19 -70 19 -50V-14Q0 -8 -19 -14Z')], ['#ffd23f', P('M-19 -36V-50Q-19 -70 0 -70Q19 -70 19 -50V-36Q0 -30 -19 -36Z')], ['#fff', RR(-11, -56, 5, 16, 2.5)]];
  const FOES = { hippo: [boom, INK], duvet: [duvet, INK], balloon: [balloon, INK], tortoise: [tortoise, '#fff'], lolly: [lolly, '#fff'] };
  function foe(g, kind) { figure(g, FOES[kind][0], FOES[kind][1], FOES[kind][1] === INK ? 6 : 8); }

  function crane(g, top, rope, load) { // hangs at 0,0; top is how far up the cable goes
    g.lineJoin = g.lineCap = 'round'; const line = (w, ...l) => { g.strokeStyle = rope; g.lineWidth = w; g.beginPath(); for (const [a, b, c, d] of l) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); };
    line(3, [0, top, 0, -140]); line(2.5, [0, -132, -42, 0], [0, -132, 42, 0], [0, -132, 0, -20]);
    g.fillStyle = '#d99a00'; g.fill(P('M-44 0L0 24V35L-44 11Z')); g.fillStyle = '#a87400'; g.fill(P('M44 0L0 24V35L44 11Z')); g.fillStyle = '#ffc91f'; g.fill(P('M-44 0L0 -24L44 0L0 24Z')); g.fillStyle = '#ffe07a'; g.fill(P('M-33 0L0 -18L33 0L0 18Z'));
    load?.(); if (!load) line(2.5, [0, -132, 0, 23]); g.fillStyle = '#ffc91f'; g.beginPath(); g.roundRect(-10, -146, 20, 17, 4); g.fill(); g.strokeStyle = rope; g.stroke();
  }

  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const roof = (g, c, q, s = 1) => { g.beginPath(); g.moveTo(-c / 2 * s, 0); g.lineTo(0, -q * s); g.lineTo(c / 2 * s, 0); g.lineTo(0, q * s); g.closePath(); };

  /* One block: roof, then the two walls. c is its width, q half the height of the roof, H the height of a storey. */
  function block(g, look, n, need, c, q, H, floors, seed) {
    const party = n >= need;
    for (const sd of [-1, 1]) {
      const base = sd < 0 ? look.left : look.right, count = floors[sd < 0 ? 0 : 1]; g.save(); g.transform(c / 2, sd < 0 ? q : -q, 0, H, sd < 0 ? -c / 2 : 0, sd < 0 ? 0 : q); // 0..1 across the wall, one storey high
      if (count > 4) { const f = g.createLinearGradient(0, 0, 0, 6); f.addColorStop(0, base); f.addColorStop(.25, base); f.addColorStop(1, look.sky[1]); g.fillStyle = f; } else g.fillStyle = base;
      g.fillRect(-.012, 0, 1.024, Math.min(count, 14) + .02); g.fillStyle = mix(base, '#000000', .14); g.fillRect(0, 0, 1, .09);
      for (let f = 0; f < Math.min(count, 5); f++) for (let i = 0; i < 2; i++) {
        const lit = party || (n > 0 && i === (seed + f) % 2), x = .15 + i * .4; g.globalAlpha = 1 - f * .19;
        g.fillStyle = lit ? '#ffe27a' : mix(base, INK, .5); g.fillRect(x, f + .27, .3, .46); g.fillStyle = lit ? '#fff' : mix(base, '#ffffff', .35); g.fillRect(x - .03, f + .73, .36, .055);
        if (!lit && (seed * 7 + f * 3 + i) % 4 === 0) { g.fillStyle = mix(base, '#ffffff', .55); g.fillRect(x, f + .27, .3, .2); } // a blind, half down
      }
      g.restore();
    }
    const colour = look.roof[party ? 2 : n ? 1 : 0]; g.fillStyle = mix(colour, '#ffffff', .45); roof(g, c, q, 1.01); g.fill(); g.fillStyle = mix(colour, '#000000', party ? .05 : .1); roof(g, c, q, .9); g.fill(); g.fillStyle = colour; g.save(); g.translate(0, q * .05); roof(g, c, q, .83); g.fill(); g.restore();
    if (n && !party) { g.strokeStyle = '#fff'; g.lineWidth = c * .035; g.save(); g.translate(0, q * .05); roof(g, c, q, .5); g.stroke(); g.restore(); }
  }
  function floor(g, look, c, q, beat) { // the dance floor of a party roof, changing on the beat
    g.fillStyle = mix(look.roof[2], '#ffffff', .5); g.beginPath();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j + beat) % 2) { const p = (a, b) => [(a - b) / 8 * c * .8, ((a + b) / 4 - 1) * q * .8 + q * .05]; g.moveTo(...p(i, j)); g.lineTo(...p(i + 1, j)); g.lineTo(...p(i + 1, j + 1)); g.lineTo(...p(i, j + 1)); g.closePath(); }
    g.fill();
  }
  function bulbs(g, c, q, beat) { for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (i + .5) / 4; g.fillStyle = (i + beat) % 2 ? '#fff' : '#ffd23f'; g.beginPath(); g.arc(sd * c / 2 * (1 - u), q * u + c * (.05 + Math.sin(u * Math.PI) * .02), c * .026, 0, 7); g.fill(); } }
  function dancers(g, c, q, H, t, seed) { // two neighbours in the top windows
    for (const sd of [-1, 1]) { const i = (seed + (sd > 0)) % 2, x = .15 + i * .4, b = Math.abs(Math.sin(t * Math.PI + seed)) * .07; g.save(); g.transform(c / 2, sd < 0 ? q : -q, 0, H, sd < 0 ? -c / 2 : 0, sd < 0 ? 0 : q); g.beginPath(); g.rect(x, .27, .3, .46); g.clip(); g.fillStyle = INK; g.beginPath(); g.ellipse(x + .15 + Math.sin(t * Math.PI / 2 + seed) * .03, .5 - b, .065, .085, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + .15, .76 - b, .1, .17, 0, 0, 7); g.fill(); g.restore(); }
  }
  function sky(g, look, W, H, hood) {
    let r = 7 + hood * 31; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, look.sky[0]); f.addColorStop(1, look.sky[1]); g.fillStyle = f; g.fillRect(0, 0, W, H);
    const low = hood === 0 || hood === 4; if (!low) { g.fillStyle = '#fff'; for (let i = 0; i < W * H / 9000; i++) { g.globalAlpha = .3 + rnd() * .6; g.beginPath(); g.arc(rnd() * W, rnd() * H * .7, .6 + rnd() * 1.1, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const R = Math.min(W, H) * (low ? .2 : .085); g.fillStyle = look.sun; g.beginPath(); g.arc(W * (low ? .22 : .8), H * (low ? .46 : .25), R, 0, 7); g.fill();
    if (hood === 2) { g.fillStyle = mix(look.sun, look.sky[0], .16); for (const [x, y, s] of [[-.3, -.2, .2], [.25, .3, .28], [.35, -.35, .13]]) { g.beginPath(); g.arc(W * .8 + x * R, H * .25 + y * R, s * R, 0, 7); g.fill(); } }
    for (const [d, h, a] of [[.45, .5, .4], [1, .34, .8]]) { g.globalAlpha = a; for (let x = -20; x < W;) { const w = 34 + rnd() * 46, t = H - H * h * (.55 + rnd() * .75); g.fillStyle = look.far; g.fillRect(x, t, w, H - t); if (rnd() < .4) g.fillRect(x + w * .3, t - 12, w * .25, 12); g.fillStyle = look.sky[1]; if (d === 1) for (let y = t + 12; y < H; y += 20) for (let k = x + 8; k < x + w - 8; k += 13) if (rnd() < .22) g.fillRect(k, y, 5, 8); x += w + (rnd() < .25 ? 12 : 0); } } g.globalAlpha = 1;
  }
  return { INK, HOODS, figure, tilda, foe, crane, block, floor, bulbs, dancers, roof, sky, mix, joey };
})();
