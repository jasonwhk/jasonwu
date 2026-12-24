'use strict';
/* Everything that is drawn. Sprites use the cell as their unit, face right and have their middle line at y = 0. */
const Art = (() => {
  const INK = '#2c1338';
  // sky, hills, water, its light and dark streaks, road, paving, paving joints, how dark it is, weather
  const LOOK = [
    { sky: ['#8fdcf0', '#e6f8f4'], hill: '#5fae7c', sea: ['#10a9ae', '#078b9c'], hi: '#5fd6d0', lo: '#067a8c', road: '#574a68', pave: '#f0b9c8', joint: '#df9cb2', dark: 0 },
    { sky: ['#ffd76a', '#fff0bd'], hill: '#7fb06a', sea: ['#1bb39b', '#0c9292'], hi: '#8ae6bd', lo: '#0b8186', road: '#66506a', pave: '#ffd08f', joint: '#eeb06c', dark: 0 },
    { sky: ['#8c9db3', '#c3ced6'], hill: '#5b8a86', sea: ['#3f8795', '#2c6b80'], hi: '#7cb6bd', lo: '#255d72', road: '#453e58', pave: '#c3b3c6', joint: '#a897b0', dark: .06, weather: 'rain' },
    { sky: ['#ff7f7a', '#ffd08a'], hill: '#a4567c', sea: ['#e8788a', '#8d5a9c'], hi: '#ffc39a', lo: '#7a4a90', road: '#4d2f58', pave: '#ff9f8f', joint: '#e87f7c', dark: .08 },
    { sky: ['#141a4d', '#35307a'], hill: '#1f2459', sea: ['#1a4a86', '#152f69'], hi: '#5f8fce', lo: '#102355', road: '#2b2348', pave: '#6a5796', joint: '#574681', dark: .34, weather: 'stars' },
    { sky: ['#b8cfe6', '#eef4fa'], hill: '#dbe7f1', sea: ['#3b93ad', '#2a7596'], hi: '#9ad3de', lo: '#216485', road: '#6d6883', pave: '#f7f8fd', joint: '#d5dbeb', dark: 0, weather: 'snow' },
    { sky: ['#ffb3d1', '#fff0f3'], hill: '#7cbd86', sea: ['#19b0bd', '#0f8ea9'], hi: '#8be5e2', lo: '#0c7d98', road: '#5b4470', pave: '#ffd3e0', joint: '#f3b0c8', dark: 0, weather: 'petals' },
  ];
  const R = (g, c, x, y, w, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const O = (g, c, x, y, r, s = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, s, 0, 0, 7); g.fill(); };
  const P = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of p) g.lineTo(x, y); g.closePath(); g.fill(); };
  const L = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const [x, y] of p) g.lineTo(x, y); g.stroke(); };
  const wheel = (g, x, y, r = .15) => { O(g, '#1d1026', x, y, r); O(g, '#c9c4d6', x, y, r * .48); };

  function car(g, len, c, side, top, taxi) {
    R(g, '#1d102655', .02, .16, len + .08, .28, .14);
    R(g, side, .03, -.1, len - .06, .4, .13); R(g, c, .05, -.2, len - .1, .27, .12);
    P(g, '#24304f', [len * .2, -.13], [len * .3, -.44], [len * .7, -.44], [len * .84, -.13]); P(g, '#9fe0ee', [len * .53, -.15], [len * .53, -.38], [len * .67, -.38], [len * .77, -.15]); P(g, '#5fa9c9', [len * .27, -.15], [len * .33, -.38], [len * .48, -.38], [len * .48, -.15]);
    R(g, top, len * .28, -.52, len * .44, .13, .06);
    if (taxi) { R(g, INK, len * .42, -.63, .3, .13, .03); R(g, '#fff', len * .42 + .04, -.6, .22, .07, .02); for (let i = 0; i < 9; i++) R(g, INK, .16 + i * .155, i % 2 ? .02 : .075, .08, .055); }
    O(g, '#fff6c4', len - .1, .02, .06, .09); O(g, '#ff4b4b', .08, .02, .05, .08); wheel(g, len * .23, .27); wheel(g, len * .77, .27);
  }
  const person = (g, x, y, shirt, hair, hat) => { R(g, shirt, x - .13, y, .26, .34, .1); O(g, '#e8ab7f', x, y - .09, .11, .12); g.fillStyle = hair; g.beginPath(); g.arc(x, y - .11, .125, Math.PI, 0); g.fill(); if (hat) R(g, hat, x - .15, y - .17, .32, .06, .03); };

  const SPRITES = {
    taxi: g => car(g, 1.7, '#ffcb1f', '#eda200', '#ffe37a', true),
    car: g => car(g, 1.6, '#3f7fe0', '#2a5cb8', '#86b4f7'),
    bus: g => { const n = 2.2; R(g, '#1d102655', .02, .16, n + .08, .28, .12); R(g, '#d8ecdf', .03, -.6, n - .06, .92, .16); R(g, '#fff', .08, -.66, n - .2, .2, .09); R(g, '#1f9d8b', .03, -.04, n - .06, .36, .12);
      for (let i = 0; i < 4; i++) R(g, i === 3 ? '#9fe0ee' : '#35506e', .16 + i * .5, -.4, .42, .31, .05); O(g, '#e8ab7f', .4, -.17, .08); O(g, '#e8ab7f', .95, -.17, .08); R(g, '#c2187a', 1.2, -.79, .72, .15, .04); O(g, '#fff6c4', n - .1, .12, .06, .08); O(g, '#ff4b4b', .08, .12, .05, .08); wheel(g, .5, .29, .16); wheel(g, 1.72, .29, .16); },
    cart: g => { R(g, '#1d102655', .1, .22, 1.5, .2, .1); person(g, .2, -.28, '#4b62c9', '#3a2018', '#fff'); R(g, '#2d3563', .1, .04, .1, .3, .04); R(g, '#2d3563', .22, .04, .1, .3, .04); L(g, '#e8ab7f', .08, [.25, -.14], [.5, -.06]);
      R(g, '#d3222f', .5, -.02, 1.06, .28, .05); R(g, '#ffcb1f', .5, .05, 1.06, .05); R(g, '#bfeaf0', .54, -.42, .98, .41, .03); R(g, '#d3222f', .44, -.58, 1.18, .18, .08); for (let i = 0; i < 6; i++) P(g, i % 2 ? '#fff' : '#ffcb1f', [.48 + i * .185, -.41], [.665 + i * .185, -.41], [.572 + i * .185, -.31]);
      for (const y of [-.1, -.23]) for (let i = 0; i < 4; i++) { g.strokeStyle = '#c0702a'; g.lineWidth = .065; g.beginPath(); g.arc(.68 + i * .235, y, .075, 0, 7); g.stroke(); } wheel(g, .78, .28, .13); wheel(g, 1.32, .28, .13); },
    scooter: g => { R(g, '#1d102655', .08, .22, 1.1, .18, .09); wheel(g, .27, .24, .15); wheel(g, .98, .24, .15); P(g, '#ef5a24', [.2, .1], [.72, .1], [.86, -.24], [.96, -.24], [1.04, .16], [.74, .24], [.24, .24]); L(g, INK, .05, [.88, -.3], [.76, -.36]);
      R(g, '#22b07d', .02, -.42, .4, .42, .05); O(g, '#fff', .22, -.21, .11); R(g, '#33408f', .42, -.34, .26, .42, .1); L(g, '#33408f', .12, [.54, .04], [.76, .06], [.76, .2]); L(g, '#33408f', .09, [.58, -.22], [.8, -.32]); O(g, '#fff', .58, -.46, .17); R(g, '#24304f', .6, -.52, .16, .13, .05); },
    tram: g => { const n = 4.2; R(g, '#1d102655', .1, .2, n, .24, .1); L(g, INK, .04, [1.6, -.72], [.9, -1.02]); R(g, '#b3121f', .04, -.62, n - .08, .92, .12); R(g, '#fbeed2', .04, -.5, n - .08, .44, .06); R(g, '#e0303a', .0, -.74, n, .2, .1); R(g, '#f26a68', .1, -.72, n - .3, .06, .03);
      for (let i = 0; i < 6; i++) { R(g, '#35506e', .36 + i * .6, -.44, .46, .32, .05); if (i !== 2) { O(g, '#e8ab7f', .59 + i * .6, -.24, .09, .1); g.fillStyle = ['#3a2018', '#e9e4ee', '', '#c2187a', '#3a2018', '#a85a1f'][i]; g.beginPath(); g.arc(.59 + i * .6, -.26, .1, Math.PI, 0); g.fill(); } }
      R(g, '#ffcb1f', .2, .06, n - .4, .04); O(g, '#fff6c4', n - .1, .1, .07, .1); O(g, '#ff7d7d', .1, .1, .06, .09); for (const x of [.8, 1.25, 2.95, 3.4]) wheel(g, x, .31, .12); },
    dolphin: g => { O(g, '#ffffff66', .48, .2, .54, .17); g.fillStyle = '#3f5f94'; g.beginPath(); g.moveTo(-.02, .12); g.quadraticCurveTo(-.12, -.1, -.04, -.2); g.quadraticCurveTo(.08, -.08, .16, -.02); g.bezierCurveTo(.3, -.3, .72, -.3, .84, -.04); g.quadraticCurveTo(1, 0, 1, .08); g.quadraticCurveTo(.9, .14, .8, .14); g.quadraticCurveTo(.4, .32, .1, .1); g.fill();
      g.fillStyle = '#6f93c9'; g.beginPath(); g.moveTo(.2, -.04); g.bezierCurveTo(.34, -.25, .68, -.25, .8, -.04); g.quadraticCurveTo(.5, -.13, .2, -.04); g.fill(); P(g, '#2f4a78', [.36, -.17], [.38, -.38], [.56, -.2]); O(g, '#fff', .8, .02, .05); O(g, INK, .81, .02, .028); L(g, '#2f4a78', .025, [.84, .1], [.95, .085]); },
    boat: g => { const n = 2.6; g.fillStyle = '#ffffff70'; g.beginPath(); g.ellipse(n / 2, .3, n * .53, .16, 0, 0, 7); g.fill(); const hull = (c, d, b) => { g.fillStyle = c; g.beginPath(); g.moveTo(.06, -.2 + d); g.lineTo(n - .55, -.2 + d); g.quadraticCurveTo(n - .1, -.2 + d, n, -.06 + d); g.quadraticCurveTo(n - .2, .3 + b, n - .6, .36 + b); g.lineTo(.2, .36 + b); g.quadraticCurveTo(.04, .2, .06, -.2 + d); g.fill(); };
      hull('#0d5b8f', 0, 0); R(g, '#fff', .12, .13, n - .42, .06, .03); g.fillStyle = '#f2822e'; g.beginPath(); g.moveTo(.06, -.24); g.lineTo(n - .55, -.24); g.quadraticCurveTo(n - .1, -.24, n, -.08); g.quadraticCurveTo(n - .2, .1, n - .6, .1); g.lineTo(.12, .1); g.closePath(); g.fill(); g.fillStyle = '#d99a5a'; g.beginPath(); g.moveTo(.14, -.18); g.lineTo(n - .56, -.18); g.quadraticCurveTo(n - .24, -.17, n - .16, -.08); g.quadraticCurveTo(n - .3, .04, n - .6, .04); g.lineTo(.18, .04); g.closePath(); g.fill(); for (const x of [.75, 1.3, 1.85]) L(g, '#b97a3f', .03, [x, -.17], [x, .03]); person(g, .36, -.5, '#c2187a', '#e9e4ee', '#2a5cb8'); L(g, INK, .03, [.45, -.32], [.95, -.86]); },
    ferry: g => { const n = 4.8; g.fillStyle = '#ffffff80'; g.beginPath(); g.ellipse(n / 2, .36, n * .53, .16, 0, 0, 7); g.fill(); const hull = (c, top, bot) => { g.fillStyle = c; g.beginPath(); g.moveTo(.02, top); g.lineTo(n - .02, top); g.quadraticCurveTo(n - .1, bot, n - .5, bot); g.lineTo(.3, bot); g.quadraticCurveTo(.06, bot - .04, .02, top); g.fill(); };
      R(g, '#fff', .7, -.72, 3.1, .5, .07); R(g, '#e7e3f0', .7, -.34, 3.1, .12); for (let i = 0; i < 8; i++) R(g, '#35506e', .84 + i * .37, -.62, .26, .24, .04); R(g, '#ffcb1f', 1.7, -1.02, .42, .32, .04); R(g, INK, 1.67, -1.08, .48, .12, .03); O(g, '#d3222f', 1.91, -.84, .08); R(g, '#fff', 3.3, -.92, .42, .24, .05); R(g, '#35506e', 3.42, -.87, .26, .12, .03);
      hull('#fff', -.24, .4); hull('#2b2350', .14, .4); hull('#1f8a66', -.24, .1); L(g, '#49b38d', .025, [.3, -.08], [n - .3, -.08]); L(g, '#ffcb1f', .05, [.1, .14], [n - .1, .14]); g.strokeStyle = '#ff7a3c'; g.lineWidth = .06; for (const x of [1, 2.4, 3.8]) { g.beginPath(); g.arc(x, .26, .07, 0, 7); g.stroke(); } },
    barge: g => { const n = 3.4; g.fillStyle = '#ffffff70'; g.beginPath(); g.ellipse(n / 2, .34, n * .53, .15, 0, 0, 7); g.fill(); R(g, '#6b3a22', .02, -.1, n - .04, .48, .08); for (let i = 0; i < 5; i++) R(g, '#8c5230', .12 + i * .64, .16, .56, .12, .04); R(g, '#b5123c', .02, -.28, n - .04, .42, .06); R(g, '#f7d9a0', .1, -.21, n - .2, .28, .03); R(g, '#1c3f7a', .15, -.17, n - .3, .2, .02);
      for (let i = 0; i < 7; i++) { const x = .4 + i * .433; P(g, i % 2 ? '#e8413c' : '#f7d9a0', [x - .13, -.07], [x, -.15], [x + .13, -.07], [x, .01]); } L(g, INK, .04, [.12, -.24], [.12, -.72]); L(g, INK, .04, [n - .12, -.24], [n - .12, -.72]); g.strokeStyle = INK; g.lineWidth = .02; g.beginPath(); g.moveTo(.12, -.7); g.quadraticCurveTo(n / 2, -.42, n - .12, -.7); g.stroke(); for (let i = 1; i < 8; i++) { const u = i / 8, y = -.7 + .56 * u * (1 - u); O(g, ['#ffcb1f', '#ff7a9f', '#7fe6d2'][i % 3], .12 + u * (n - .24), y + .05, .06); }
      for (const x of [.75, 2.55]) { R(g, '#8c5230', x - .03, -.42, .06, .2); O(g, '#fff', x, -.43, .22, .07); P(g, '#c4341d', [x - .06, -.6], [x + .06, -.6], [x + .035, -.53], [x + .055, -.44], [x - .055, -.44], [x - .035, -.53]); } },
    dog: g => { O(g, '#1d102640', .5, .32, .42, .1); L(g, '#a8683a', .1, [.14, .02], [.02, -.18]); for (const x of [.26, .38, .66, .78]) L(g, '#a8683a', .1, [x, .1], [x, .3]); R(g, '#c98549', .16, -.12, .68, .32, .15); O(g, '#c98549', .84, -.22, .19, .17); O(g, '#f3dcb8', .98, -.16, .12, .08); O(g, INK, 1.07, -.19, .045); O(g, '#7c4522', .72, -.2, .07, .14); O(g, INK, .87, -.27, .028); R(g, '#d3222f', .68, -.1, .18, .06, .03); },
  };

  // Pamuk. fat runs from 0 to 5 dinners; hop from 0 to 1.
  function cat(g, { face = 'up', fat = 0, hop = 0, t = 0, eat = false, flat = false, bump = 0, wet = false }) {
    const W = '#fff', G = '#f08a3c', w = .25 + fat * .026, s = Math.sin(t * 4) * .06, lift = Math.sin(hop * Math.PI);
    g.save(); if (!flat) { O(g, '#1d102650', .03, .36, w + .06 - lift * .08, .09); g.translate(0, -lift * .28 - Math.sin(bump * 12) * .05); g.scale(1 - lift * .06, 1 + lift * .1); }
    if (flat) { g.translate(0, .18); g.scale(1.25, .42); }
    const side = face === 'left' || face === 'right'; if (face === 'left') g.scale(-1, 1);
    for (const line of [true, false]) {
      const o = line ? .055 : 0, el = (c, x, y, a, b) => O(g, line ? INK : c, x, y, a + o, b + o), st = (c, wd, ...p) => L(g, line ? INK : c, wd + o * 2, ...p), ear = (x, y, d) => { g.fillStyle = g.strokeStyle = line ? INK : G; g.lineWidth = o * 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - .09, y + .1); g.lineTo(x + d * .04, y - .12); g.lineTo(x + .1, y + .1); g.closePath(); g.fill(); if (line) g.stroke(); if (!line && face !== 'up') P(g, '#ffb9c6', [x - .04, y + .06], [x + d * .03, y - .05], [x + .05, y + .06]); };
      const tail = (...p) => { g.strokeStyle = line ? INK : G; g.lineWidth = .11 + o * 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.stroke(); };
      if (side) { tail([-w - .05, .08], [-.5, .06], [-.42, -.3], [-.52 + s, -.34]); for (const x of [-.2, -.08, .14, .26]) st(W, .09, [x, .15], [x + (hop ? (x > 0 ? .1 : -.1) * lift : 0), .31]); el(W, 0, .08, w + .1, .17 + fat * .02); ear(.19, -.33, -1); ear(.4, -.33, 1); el(W, .3, -.14, .21, .19); }
      else { if (face === 'down') tail([.1, .1], [.5, .1], [.35, -.2], [.46 + s, -.3]); for (const x of [-.13, .13]) st(W, .1, [x, .22], [x * 1.1, .32]); el(W, 0, .12, w, .22); ear(-.14, -.33, -1); ear(.14, -.33, 1); el(W, 0, -.15, .23, .195); if (face === 'up') tail([0, .2], [.34, .22], [.2, -.08], [.36 + s, -.14]); }
    }
    if (face === 'up') { g.fillStyle = G; g.beginPath(); g.ellipse(-.1, -.25, .09, .08, -.5, 0, 7); g.ellipse(.1, -.25, .09, .08, .5, 0, 7); g.fill(); O(g, G, -.06, .1, .09, .07); }
    else {
      const x = side ? .34 : 0, d = side ? .08 : .1; g.fillStyle = G; g.beginPath(); g.ellipse(x - .1, -.26, .08, .06, -.5, 0, 7); g.ellipse(x + .1, -.26, .08, .06, .5, 0, 7); g.fill();
      if (flat) for (const e of [-d, d]) { L(g, INK, .04, [x + e - .04, -.19], [x + e + .04, -.1]); L(g, INK, .04, [x + e + .04, -.19], [x + e - .04, -.1]); }
      else if (eat) for (const e of [-d, d]) { g.strokeStyle = INK; g.lineWidth = .035; g.beginPath(); g.arc(x + e, -.12, .05, Math.PI, 0); g.stroke(); }
      else { O(g, '#2a8fe0', x - d, -.15, .058, .065); O(g, '#e79a10', x + d, -.15, .058, .065); O(g, INK, x - d, -.15, .024, .05); O(g, INK, x + d, -.15, .024, .05); }
      O(g, '#ff8fa8', x, -.075, .032, .024); for (const e of [-1, 1]) L(g, '#2c133890', .014, [x + e * .1, -.06], [x + e * .25, -.08 + (wet ? .06 : 0)]);
    }
    g.restore();
  }
  function ghost(g, t) { // an angel cat on its way up
    g.save(); for (const e of [-1, 1]) { g.save(); g.scale(e, 1); g.rotate(-.25 + Math.sin(t * 14) * .3); O(g, '#fff', .42, -.02, .24, .1); O(g, '#dff1ff', .38, .07, .16, .07); g.restore(); }
    cat(g, { face: 'down', t, eat: true, hop: .5 }); g.strokeStyle = '#ffcb1f'; g.lineWidth = .06; g.beginPath(); g.ellipse(0, -.86, .2, .07, 0, 0, 7); g.stroke(); g.restore();
  }
  function bowl(g, full, left, t) {
    O(g, '#1d102640', .03, .1, .32, .07); if (full) { O(g, '#a8552b', 0, -.09, .22, .1); P(g, '#7fa9c9', [-.02, -.12], [.1, -.34], [.24, -.3], [.12, -.1]); P(g, '#5b86ab', [.08, -.3], [.06, -.44], [.3, -.32]); }
    P(g, '#0f7f9c', [-.28, -.08], [.28, -.08], [.2, .11], [-.2, .11]); O(g, full ? '#0f7f9c' : '#0a5f78', 0, -.08, .28, .055); if (full) O(g, '#a8552b', 0, -.09, .23, .04); R(g, '#fff', -.2, -.01, .4, .04, .02);
    if (full && left > .15) { g.globalAlpha = .75 * Math.min(1, left * 1.4); for (const x of [-.14, .02]) { const s = Math.sin(t * 3 + x * 9) * .04; g.strokeStyle = '#fff'; g.lineWidth = .045; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -.22); g.bezierCurveTo(x + .1 + s, -.32, x - .1 - s, -.4, x + s, -.52); g.stroke(); } g.globalAlpha = 1; }
  }
  function anchovy(g) { for (const [x, y, r] of [[-.08, -.24, -.35], [.08, -.28, .2]]) { g.save(); g.translate(x, y); g.rotate(r); O(g, '#dff4ff', 0, 0, .2, .075); O(g, '#3c86c9', 0, -.03, .18, .045); P(g, '#3c86c9', [-.16, 0], [-.3, -.09], [-.3, .09]); O(g, INK, .13, -.01, .018); g.restore(); } }

  const WHO = [['#e8b48c', '#7b3fa0', 'scarf', '#f7c4e0'], ['#d99a6c', '#2b6fb0', 'cap', '#5a5a6e'], ['#eebd96', '#e0572e', 'bun', '#efeaf2'], ['#c98a5e', '#1f8a66', 'bald', '#e9e4ee'], ['#f0c19c', '#d9a016', 'long', '#4a2416']];
  function owner(g, i, t, joy) { // stands in the doorway, feet at y = 0
    const [skin, shirt, kind, hair] = WHO[i], b = Math.sin(t * 2 + i * 2) * .012 - (joy ? Math.abs(Math.sin(t * 11)) * .06 : 0); g.save(); g.translate(0, b);
    if (kind === 'long') R(g, hair, -.2, -.88, .4, .45, .16); R(g, shirt, -.24, -.52, .48, .56, .14); O(g, skin, 0, -.66, .16, .175);
    if (kind === 'scarf') { g.fillStyle = hair; g.beginPath(); g.arc(0, -.67, .215, 0, 7); g.fill(); P(g, hair, [-.12, -.52], [.12, -.52], [0, -.38]); O(g, skin, 0, -.65, .135, .15); } else if (kind !== 'bald') { g.fillStyle = hair; g.beginPath(); g.arc(0, -.7, .172, Math.PI * .98, .06); g.fill(); }
    if (kind === 'cap') { R(g, hair, -.2, -.86, .4, .13, .07); R(g, INK, -.2, -.76, .4, .035, .02); } if (kind === 'bun') O(g, hair, 0, -.9, .1); if (kind === 'cap' || kind === 'bald') R(g, kind === 'cap' ? '#3a2018' : '#fff', -.11, -.62, .22, .06, .03);
    for (const e of [-.06, .06]) O(g, INK, e, -.69, .02, .026); g.strokeStyle = INK; g.lineWidth = .022; g.beginPath(); g.arc(0, -.6, .045, .2, 2.9); g.stroke(); if (joy) for (const e of [-1, 1]) L(g, shirt, .1, [e * .2, -.44], [e * .34, -.7]); g.restore();
  }
  function heart(g, c) { g.fillStyle = c; g.beginPath(); g.moveTo(0, .17); g.bezierCurveTo(-.34, -.06, -.16, -.3, 0, -.11); g.bezierCurveTo(.16, -.3, .34, -.06, 0, .17); g.fill(); }

  const WALL = [['#c2413b', '#a02f33'], ['#fff4df', '#e8d2b4'], ['#f2a03d', '#d6822a'], ['#f7f1f6', '#d9cddd'], ['#2f77a8', '#215b88'], ['#e77a9c', '#c95b82'], ['#8a4b7d', '#6d3765'], ['#f5d98a', '#dcb964']];
  function house(g, k, h, look, door) { // a wooden waterside house: 1.72 wide, ground at y = 0
    const [c, d] = WALL[k % WALL.length], w = .86, snow = look.weather === 'snow', lit = look.dark > .2, trim = k % 8 === 1 || k % 8 === 3 ? '#b98a5e' : '#fff', pane = lit ? '#ffd76a' : '#3d5b78';
    R(g, c, -w, -h, w * 2, h); R(g, d, w - .2, -h, .2, h); g.globalAlpha = .35; for (let y = .14; y < h; y += .14) L(g, d, .018, [-w, -y], [w, -y]); g.globalAlpha = 1;
    P(g, snow ? '#fff' : '#b9482f', [-w - .06, -h], [-w + .2, -h - .34], [w - .2, -h - .34], [w + .06, -h]); if (!snow) for (let i = 0; i < 9; i++) L(g, '#97361f', .02, [-w + .1 + i * .19, -h - .02], [-w + .27 + i * .15, -h - .32]); R(g, trim, -w - .08, -h - .03, w * 2 + .16, .08, .03);
    for (let y = -h + .2; y < -1.45; y += .8) for (const x of [-.56, 0, .56]) { R(g, trim, x - .19, y - .04, .38, .56, .04); R(g, pane, x - .14, y, .28, .46, .02); L(g, trim, .03, [x, y], [x, y + .46]); L(g, trim, .03, [x - .13, y + .2], [x + .13, y + .2]); }
    for (const x of [-.6, .6]) { R(g, trim, x - .16, -.98, .32, .5, .04); R(g, pane, x - .115, -.94, .23, .42, .02); R(g, '#8c5230', x - .19, -.46, .38, .1, .02); for (let i = 0; i < 4; i++) O(g, i % 2 ? '#ff4b7d' : '#ffd23f', x - .13 + i * .087, -.49, .05); }
    g.fillStyle = trim; g.beginPath(); g.roundRect(-.4, -1.16, .8, 1.16, [.4, .4, 0, 0]); g.fill(); g.fillStyle = door ? '#ffdf8a' : d === '#a02f33' ? '#5e1a24' : '#6b3a22'; g.beginPath(); g.roundRect(-.33, -1.09, .66, 1.09, [.33, .33, 0, 0]); g.fill();
    if (!door) { L(g, '#1d102660', .025, [0, -1.05], [0, 0]); O(g, '#ffcb1f', .08, -.45, .035); }
  }
  function tree(g, r, look) { const c = look.weather === 'snow' ? ['#cfdbec', '#f4f8fd', '#fff'] : ['#a3146b', '#d42d8c', '#f266b0']; L(g, '#5a3040', r * .22, [0, r * 1.5], [0, r * .4]); for (const [k, col] of c.entries()) { g.fillStyle = col; g.beginPath(); for (const [x, y, q] of [[-.55, .2, .55], [.55, .22, .55], [0, -.25, .7], [0, .3, .6]]) { g.moveTo((x + q) * r, y * r); g.arc((x - k * .09) * r, (y - k * .12) * r, q * r * (1 - k * .24), 0, 7); } g.fill(); } }

  function sprites(C, dpr) { // draw each sprite once at the size of this screen
    const out = {}; for (const [k, draw] of Object.entries(SPRITES)) { const w = (Engine.LEN[k] || 1) + .7, c = document.createElement('canvas'); c.width = Math.ceil(w * C * dpr); c.height = Math.ceil(1.9 * C * dpr); const g = c.getContext('2d'); g.scale(C * dpr, C * dpr); g.translate(.35, 1.25); draw(g); out[k] = { c, w, len: w - .7 }; } return out;
  }
  return { INK, LOOK, R, O, P, L, cat, ghost, bowl, anchovy, owner, heart, house, tree, sprites };
})();
