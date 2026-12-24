/* All drawing, in field units (360 wide, grass at y = 470). Thick ink outlines so that everything reads on every sky. */
const Art = (() => {
  const INK = '#2a1245', TAU = Math.PI * 2;
  const SKIES = [
    { sky: '#ffb49c', tone: '#f59880', cloud: '#ffd0bf', lawn: '#35a552', lawn2: '#2b9447', leaf: '#157a4a', leaf2: '#2fa35c' },
    { sky: '#74d3ec', tone: '#54bbd9', cloud: '#a9e6f5', lawn: '#4bb04a', lawn2: '#3f9f41', leaf: '#137647', leaf2: '#33a457' },
    { sky: '#c6a9f3', tone: '#aa8ae2', cloud: '#dcc8fa', lawn: '#2fa069', lawn2: '#258f5b', leaf: '#0f6b50', leaf2: '#2a9a6a' }
  ];
  const NIGHT = { sky: '#35236f', tone: '#48338c', cloud: '#432f85', lawn: '#1d7a5c', lawn2: '#186c51', leaf: '#0f5a48', leaf2: '#1f8461', night: true };
  const look = wave => Math.floor(wave / 12) % 2 ? NIGHT : SKIES[Math.floor(wave / 4) % 3];

  const path = (c, f, fill, line = 1.8, ink = INK) => { c.beginPath(); f(c); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); } };
  const oval = (c, x, y, a, b, fill, line, ink, r = 0) => path(c, c => c.ellipse(x, y, a, b, r, 0, TAU), fill, line, ink);
  const box = (c, x, y, w, h, r, fill, line, ink) => path(c, c => c.roundRect(x, y, w, h, r), fill, line, ink);
  const poly = (c, p, fill, line, ink) => path(c, c => { p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }, fill, line, ink);
  const stroke = (c, p, col, w) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const eye = (c, x, y, r, dx = 0, dy = 1) => { oval(c, x, y, r, r, '#fff', 1.5); oval(c, x + dx, y + dy, r * .48, r * .48, INK, 0); };
  const legs = (c, xs, y, f, col) => xs.forEach((x, i) => { const s = (i + f) % 2 ? 2.6 : -2; stroke(c, [[x, y], [x + s, y + 5.5]], INK, 5.2); stroke(c, [[x, y], [x + s, y + 5.2]], col, 2.4); });

  /* The tourists, about 30 by 26 around their middle. f is one of two walking poses. */
  const FOLK = {
    h(c, f) {
      legs(c, [-8, -3, 3, 8], 6, f, '#b4e23a');
      path(c, c => { c.moveTo(-13, 7); c.bezierCurveTo(-14, -9, 14, -9, 13, 7); c.quadraticCurveTo(0, 11, -13, 7); }, '#b4e23a');
      eye(c, -4.5, .5, 3.6, f ? 1.2 : -1.2); eye(c, 4.5, .5, 3.6, f ? 1.2 : -1.2);
      oval(c, 0, -5, 15, 3.8, '#ffd84a'); path(c, c => { c.moveTo(-7.5, -6); c.bezierCurveTo(-7, -14.5, 7, -14.5, 7.5, -6); c.quadraticCurveTo(0, -4, -7.5, -6); }, '#ffd84a'); stroke(c, [[-7, -7], [0, -5.6], [7, -7]], '#e8352e', 2.4);
    },
    r(c, f) {
      legs(c, [-5, 5], 7, f, '#1fb5a3');
      path(c, c => { c.moveTo(-9, 7); c.bezierCurveTo(-10, -16, 10, -16, 9, 7); c.closePath(); }, '#1fb5a3');
      stroke(c, [[-4, -9], [-6, f ? -14 : -12.5]], INK, 1.8); stroke(c, [[4, -9], [6, f ? -12.5 : -14]], INK, 1.8); oval(c, -6, f ? -14 : -12.5, 1.6, 1.6, '#ffd84a', 1.2); oval(c, 6, f ? -12.5 : -14, 1.6, 1.6, '#ffd84a', 1.2);
      eye(c, 0, -4, 4.8, f ? 1.4 : -1.4);
      oval(c, 0, 5, 13, 4.6, '#ff5fa2');
      path(c, c => { c.moveTo(9, 4); c.bezierCurveTo(16, -1, 7, -6, 11, -9.5); c.bezierCurveTo(14.5, -11.5, 16.5, -8, 15, -6.5); c.bezierCurveTo(12.5, -4, 18, 0, 13.5, 6); }, '#ff5fa2', 1.5); oval(c, 15.4, -6.8, 1.3, 1.3, INK, 0);
    },
    c(c, f) {
      legs(c, [-7, 0, 7], 5, f, '#ff8a2b');
      path(c, c => { c.moveTo(-11, 6); c.quadraticCurveTo(-13, -2, -7, -4); c.lineTo(-9, -12); c.lineTo(-3, -6); c.lineTo(0, -14); c.lineTo(3, -6); c.lineTo(9, -12); c.lineTo(7, -4); c.quadraticCurveTo(13, -2, 11, 6); c.closePath(); }, '#ff8a2b');
      oval(c, -9, -12, 2.4, 2.4, '#fff', 1.4); oval(c, 0, -13.5, 2.4, 2.4, '#fff', 1.4); oval(c, 9, -12, 2.4, 2.4, '#fff', 1.4); for (const [x, y] of [[-9, -12], [0, -13.5], [9, -12]]) oval(c, x, y + .7, 1.1, 1.1, INK, 0);
      stroke(c, [[-6, -3], [0, 0], [6, -3]], INK, 1.4); box(c, -6.5, -1, 13, 8, 2, '#4a3aa8', 1.5); oval(c, 0, 3, 2.8, 2.8, '#fff', 1.4);
      if (f) poly(c, [[4, -2], [6, -7], [7.5, -3], [12, -4], [9, -.5]], '#fff', 1.1);
    },
    p(c, f, open = true) {
      legs(c, [-6, 0, 6], 8, f, '#8d5cf0');
      path(c, c => { c.moveTo(-11, 9); c.bezierCurveTo(-13, -5, 13, -5, 11, 9); c.closePath(); }, '#8d5cf0'); eye(c, -4, 3, 3.3, 0, open ? 1 : -1); eye(c, 4, 3, 3.3, 0, open ? 1 : -1);
      if (open) {
        const top = c => { c.moveTo(-16, -1.5); c.bezierCurveTo(-14, -17, 14, -17, 16, -1.5); c.quadraticCurveTo(10.6, -5, 5.3, -1.5); c.quadraticCurveTo(0, -5, -5.3, -1.5); c.quadraticCurveTo(-10.6, -5, -16, -1.5); };
        path(c, top, '#fff', 0); c.save(); c.beginPath(); top(c); c.clip(); c.fillStyle = '#e8352e'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -14); c.lineTo(s * 16.5, 0); c.lineTo(s * 9, 0); c.closePath(); c.fill(); } c.beginPath(); c.moveTo(0, -14); c.lineTo(-3.5, 0); c.lineTo(3.5, 0); c.closePath(); c.fill(); c.restore(); path(c, top, null, 1.8); oval(c, 0, -14, 1.6, 1.6, '#ffd84a', 1.2);
      } else { stroke(c, [[9, 4], [10, -6], [7, -11]], INK, 2.4); stroke(c, [[10, -6], [14, -8]], INK, 2); path(c, c => { c.moveTo(-3, 8); c.quadraticCurveTo(0, 6, 3, 8); }, null, 1.4); }
    },
    d(c, f) {
      for (const s of [-1, 1]) path(c, c => { const y = (s > 0) === !!f ? 0 : 2; c.moveTo(s * 3, 7); c.lineTo(s * 5, 11 + y); c.lineTo(s * 13, 12 + y); c.lineTo(s * 7, 6); c.closePath(); }, '#ff5fa2', 1.5);
      path(c, c => { c.moveTo(-9, 6); c.bezierCurveTo(-12, -13, 12, -13, 9, 6); c.quadraticCurveTo(0, 12, -9, 6); }, '#ffe04d');
      path(c, c => { c.moveTo(9, 1); c.lineTo(12.5, 0); c.lineTo(12.5, -12); }, null, 4.4); path(c, c => { c.moveTo(9, 1); c.lineTo(12.5, 0); c.lineTo(12.5, -11.5); }, null, 1.6, '#e8352e');
      box(c, -8.5, -6, 17, 8.5, 4, '#bdf1ff', 1.8); oval(c, -3.6, -1.6, 1.7, 1.7, INK, 0); oval(c, 3.6, -1.6, 1.7, 1.7, INK, 0); path(c, c => c.arc(0, 4.6, 2.6, 0, Math.PI), null, 1.4);
    }
  };
  const HUE = { h: '#b4e23a', r: '#1fb5a3', c: '#ff8a2b', p: '#8d5cf0', d: '#ffe04d' };

  function litter(c, b) {
    c.save(); c.translate(b.x, b.y); c.scale(1.15, 1.15);
    if (b.k === 'can') { c.rotate(b.t * 7); box(c, -3.6, -5.5, 7.2, 11, 1.6, '#e8352e', 1.6); c.fillStyle = '#fff'; c.fillRect(-2.8, -1.6, 5.6, 3); }
    else if (b.k === 'peel') { c.rotate(Math.sin(b.t * 5) * .5); path(c, c => { c.moveTo(0, -6); c.quadraticCurveTo(-3, -1, -8, 3); c.quadraticCurveTo(-4, 4, -1.5, 1); c.lineTo(0, 6); c.lineTo(1.5, 1); c.quadraticCurveTo(4, 4, 8, 3); c.quadraticCurveTo(3, -1, 0, -6); }, '#ffe04d', 1.6); }
    else { poly(c, [[-4, 0], [4, 0], [0, 9]], '#f0a54a', 1.6); oval(c, 0, -2.6, 5, 4.6, '#fff', 1.6); oval(c, 0, -7, 1.8, 1.8, '#e8352e', 1.2); }
    c.restore();
  }
  function shot(c, s) { c.save(); c.translate(s.x, s.y); c.rotate(s.v / 520 + (s.chip ? 0 : s.y * .03)); if (s.chip) box(c, -2, -7, 4, 13, 1, '#ffd84a', 1.5); else { oval(c, 0, 0, 5, 6.6, '#d99a55', 1.7); oval(c, -1.4, -2, .8, .8, INK, 0); oval(c, 1.6, 1.4, .8, .8, INK, 0); } c.restore(); }
  function gift(c, d, t) {
    c.save(); c.translate(d.x, d.y); c.rotate(Math.sin(t * 4) * .14);
    if (d.k === 'chips') { for (let i = -2; i <= 2; i++) box(c, i * 3.6 - 1.7, -12 - (i & 1) * 2, 3.4, 14, .6, '#ffd84a', 1.3); poly(c, [[-10, -4], [10, -4], [7, 10], [-7, 10]], '#e8352e'); }
    else if (d.k === 'tea') mug(c, 0, 0, 1.15);
    else { path(c, c => { c.moveTo(-9, -8); c.lineTo(8, -8); c.lineTo(10, 11); c.lineTo(-10, 11); c.closePath(); }, '#fff'); box(c, -9.4, -12, 18, 5, 1.5, '#35a552'); path(c, c => { c.moveTo(0, 8); c.quadraticCurveTo(-8, 3, -5, -4); c.quadraticCurveTo(0, -2, 0, 8); c.quadraticCurveTo(0, -2, 5, -4); c.quadraticCurveTo(8, 3, 0, 8); }, '#35a552', 1.3); }
    c.restore();
  }
  function mug(c, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); path(c, c => c.ellipse(8, 1, 4.6, 4.6, 0, 0, TAU), null, 4.4); path(c, c => c.ellipse(8, 1, 4.6, 4.6, 0, 0, TAU), null, 1.6, '#fff'); box(c, -8, -7, 16, 15, 3, '#fff'); c.fillStyle = '#e8352e'; c.fillRect(-7, -1, 14, 3.4); oval(c, 0, -7, 8, 2.4, '#a8592a', 1.5); c.restore(); }

  /* Mrs Moss. The pipe stands at x = 0 so the potatoes leave where you expect. o: face (1 or -1), roll, kick, cross */
  function moss(c, x, y, o) {
    c.save(); c.translate(x, y); c.scale(o.face, 1); c.translate(0, Math.sin(o.roll * .9) * .6);
    box(c, -3.6, -45 + o.kick * 5, 7.2, 34, 1.5, '#8b94a8'); box(c, -5.2, -46 + o.kick * 5, 10.4, 6, 1.5, '#5e6880');
    path(c, c => { c.moveTo(-20, -8); c.lineTo(-19, -17); c.lineTo(-7, -17); c.lineTo(-5, -12); c.lineTo(5, -12); c.lineTo(7, -20); c.quadraticCurveTo(20, -20, 23, -8); c.closePath(); }, '#e8352e', 2); box(c, 11, -15, 8, 3, 1, '#ffd84a', 1.3);
    box(c, -15, -8, 32, 4.6, 2, '#fff', 1.7);
    /* her */
    path(c, c => { c.moveTo(-19, -15); c.bezierCurveTo(-20, -29, -5, -30, -5.6, -15); c.closePath(); }, '#ff5fa2', 1.9);
    stroke(c, [[-9, -23], [1, -19], [7, -23]], INK, 6); stroke(c, [[-9, -23], [1, -19], [6.6, -22.6]], '#ff5fa2', 3);
    oval(c, 8, -23, 3, 5, null, 2);
    oval(c, -11, -42.5, 5, 4.4, '#e7e2f2', 1.8); oval(c, -10.6, -34, 8, 7.6, '#f6c3a0', 1.9);
    path(c, c => { c.moveTo(-18.4, -33); c.bezierCurveTo(-20, -44, -4, -45, -3, -36.6); c.quadraticCurveTo(-11, -40, -14.4, -33.6); c.closePath(); }, '#e7e2f2', 1.7);
    oval(c, -8.4, -34, 2.7, 2.7, '#fff', 1.4); oval(c, -2.8, -34, 2.4, 2.7, '#fff', 1.4); oval(c, -7.8, -33.8, 1, 1, INK, 0); oval(c, -2.2, -33.8, 1, 1, INK, 0); stroke(c, o.cross ? [[-11, -39], [-6.6, -36.8]] : [[-10.6, -38], [-6.8, -38]], INK, 1.6);
    if (o.cross) oval(c, -5, -29.4, 2, 1.6, INK, 0); else stroke(c, [[-7, -29.6], [-3.4, -30]], INK, 1.5);
    for (const [wx, r] of [[-11, 8.4], [14, 5.8]]) { oval(c, wx, -r, r, r, '#4a3a63', 2); oval(c, wx, -r, r * .42, r * .42, '#ffd84a', 1.4); const a = o.roll * 6 / r; oval(c, wx + Math.cos(a) * r * .7, -r + Math.sin(a) * r * .7, 1, 1, '#fff', 0); }
    c.restore();
  }

  function saucer(c, u, t) {
    c.save(); c.translate(u.x, u.y + Math.sin(t * 5) * 1.5); path(c, c => c.arc(0, -3, 10, Math.PI, 0), '#bdf1ff'); oval(c, 0, -6, 4, 4, '#b4e23a', 1.3); oval(c, -1.4, -6.4, .9, .9, INK, 0); oval(c, 1.8, -6.4, .9, .9, INK, 0);
    oval(c, 0, 1, 23, 7, '#ff5fa2'); for (let i = -2; i <= 2; i++) oval(c, i * 8, 1.6, 2.2, 2.2, (Math.floor(t * 8) + i) % 2 ? '#ffe04d' : '#fff', 1.2); box(c, -7, 8, 14, 10, 1.5, '#ffe04d', 1.7); c.fillStyle = '#e8352e'; c.fillRect(-1.4, 9, 2.8, 8); c.restore();
  }
  function coach(c, o, t, full) {
    c.save(); c.translate(o.x, o.y + Math.sin(t * 3) * 1.5);
    path(c, c => { c.moveTo(-74, -18); c.quadraticCurveTo(-60, -36, 0, -36); c.quadraticCurveTo(60, -36, 74, -18); c.closePath(); }, '#ffe04d', 2); c.fillStyle = INK; c.font = '17px Passion One, sans-serif'; c.textAlign = 'center'; c.fillText('SUN TOURS', 0, -21);
    path(c, c => { c.moveTo(-108, 6); c.bezierCurveTo(-100, -24, 100, -24, 108, 6); c.bezierCurveTo(96, 30, -96, 30, -108, 6); }, '#ff5fa2', 2.2); path(c, c => { c.moveTo(-105, 9); c.quadraticCurveTo(0, 25, 105, 9); }, null, 4, '#fff');
    o.win.forEach((h, i) => {
      const x = (i - 3) * 27; box(c, x - 11, -13, 22, 21, 7, h > 0 ? '#bdf1ff' : INK, 2);
      if (h > 0) { c.save(); c.beginPath(); c.roundRect(x - 11, -13, 22, 21, 7); c.clip(); c.translate(x, 4 + (Math.floor(t * 3 + i) % 2)); c.scale(.72, .72); FOLK['hrchrch'[i]](c, 0); c.restore(); box(c, x - 11, -13, 22, 21, 7, null, 2); if (h < full) path(c, c => { c.moveTo(x - 10, -8); c.lineTo(x - 2, -4); c.lineTo(x - 5, 1); c.lineTo(x + 2, 6); c.moveTo(x - 2, -4); c.lineTo(x + 6, -11); }, null, 1.4); }
    });
    for (let i = -4; i <= 4; i++) oval(c, i * 20, 22 - Math.abs(i) * 1.6, 2.6, 2.6, (Math.floor(t * 6) + i) % 2 ? '#ffe04d' : '#fff', 1.3);
    c.restore();
  }

  function hedge(c, h, p, C, HY) {
    const each = f => h.m.forEach((r, j) => r.forEach((on, i) => { if (on) f(h.x + i * C + 2, HY + j * C + 2, i, j); }));
    c.fillStyle = INK; each((x, y) => { c.beginPath(); c.arc(x, y, 4.7, 0, TAU); c.fill(); });
    c.fillStyle = p.leaf2; each((x, y) => { c.beginPath(); c.arc(x, y, 3.1, 0, TAU); c.fill(); });
    c.fillStyle = p.leaf; each((x, y, i, j) => { if ((i * 5 + j * 3) % 4 < 2) { c.beginPath(); c.arc(x + .6, y + .8, 1.7, 0, TAU); c.fill(); } });
  }

  /* Sky, houses and grass, drawn once per wave. x0 to x1 and y0 to y1 are what the screen shows. */
  function scene(c, wave, x0, x1, y0, y1) {
    const p = look(wave), place = Math.floor(wave / 4) % 3, G = 470, t = p.tone;
    c.fillStyle = p.sky; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const f = (...q) => poly(c, q, t, 0), hole = (x, y, w, h) => { c.fillStyle = p.sky; c.fillRect(x, y, w, h); }, fill = (x, y, w, h) => { c.fillStyle = t; c.fillRect(x, y, w, h); };
    if (p.night) { oval(c, 292, 96, 26, 26, '#fff3c4', 0); oval(c, 282, 90, 23, 23, p.sky, 0); c.fillStyle = '#b9a6f0'; for (let i = 0; i < 46; i++) { c.beginPath(); c.arc((i * 137.5) % 360, (i * 71.3) % 330 - 20, i % 5 ? .9 : 1.6, 0, TAU); c.fill(); } }
    else for (const [x, y, k] of [[70, 118, 1], [276, 206, 1.25], [122, 292, .8]]) { oval(c, x, y, 40 * k, 9 * k, p.cloud, 0); oval(c, x - 10 * k, y - 7 * k, 17 * k, 12 * k, p.cloud, 0); oval(c, x + 13 * k, y - 4 * k, 13 * k, 9 * k, p.cloud, 0); }
    if (place === 0) for (const x of [-6, 116, 238]) { f([x, G], [x, 392], [x - 6, 392], [x + 26, 350], [x + 88, 350], [x + 120, 392], [x + 114, 392], [x + 114, G]); fill(x + 50, 330, 15, 24); for (const w of [14, 78]) { hole(x + w, 402, 22, 18); hole(x + w, 432, 22, 20); } fill(x + 24, 400, 2.5, 54); fill(x + 88, 400, 2.5, 54); hole(x + 47, 434, 9, 36); hole(x + 59, 434, 9, 36); }
    if (place === 1) {
      f([14, G], [14, 396], [6, 396], [50, 362], [94, 396], [86, 396], [86, G]); hole(38, 412, 24, 58); fill(49, 412, 2, 58);
      fill(126, 372, 5, 98); fill(236, 372, 5, 98); stroke(c, [[128, 378], [160, 385], [206, 385], [239, 378]], t, 2); f([138, 381], [158, 385], [156, 418], [150, 418], [149, 398], [145, 398], [143, 418], [136, 418]); f([166, 385], [190, 386], [196, 394], [190, 398], [189, 414], [168, 414], [167, 398], [161, 394]); f([204, 385], [228, 381], [229, 412], [205, 414]);
      fill(296, 400, 13, 70); oval(c, 302, 372, 40, 38, t, 0); oval(c, 278, 392, 22, 20, t, 0); oval(c, 330, 390, 22, 22, t, 0); for (const [x, y] of [[286, 366], [308, 352], [320, 382], [296, 388]]) oval(c, x, y, 4, 4, p.sky, 0);
    }
    if (place === 2) {
      f([34, G], [34, 404], [18, 404], [62, 374], [166, 374], [210, 404], [194, 404], [194, G]); f([98, 376], [98, 358], [114, 344], [130, 358], [130, 376]); oval(c, 114, 364, 6, 6, p.sky, 0); for (const x of [46, 72, 98, 124, 150]) hole(x, 414, 18, 56);
      f([266, G], [266, 380], [280, 300], [294, 380], [294, G]); f([290, G], [290, 416], [298, 404], [350, 404], [358, 416], [358, G]); hole(275, 392, 10, 16); for (const x of [304, 322, 340]) hole(x, 426, 8, 22);
      stroke(c, [[0, 330], [90, 344], [180, 336], [270, 346], [360, 330]], t, 1.6); for (let i = 0; i < 18; i++) { const x = 10 + i * 20, y = 338 + Math.sin(i * .7) * 3; f([x - 6, y], [x + 6, y], [x, y + 13]); }
    }
    /* grass, mown in stripes */
    c.fillStyle = p.lawn; c.fillRect(x0, G, x1 - x0, y1 - G + 1); c.fillStyle = p.lawn2;
    for (let i = -14; i < 14; i++) { const a = 180 + i * 48, b = 180 + i * 78; c.beginPath(); c.moveTo(a, G); c.lineTo(a + 24, G); c.lineTo(b + 39, G + 160); c.lineTo(b, G + 160); c.fill(); }
    c.fillStyle = INK; c.fillRect(x0, G - 1, x1 - x0, 2);
    /* the neighbours' conifers close off wide screens */
    for (const s of [-1, 1]) {
      const edge = s < 0 ? 0 : 360, far = s < 0 ? x0 : x1; if (Math.abs(far - edge) < 60) continue;
      const top = Math.max(y0 - 20, -60);
      path(c, c => { c.moveTo(edge + s * 6, G + 14); for (let y = G + 8, i = 0; y > top; y -= 26, i++) c.quadraticCurveTo(edge - s * (i % 2 ? 1 : 0), y - 13, edge + s * 6, y - 26); c.lineTo(edge + s * 6, y0 - 40); c.lineTo(far + s * 20, y0 - 40); c.lineTo(far + s * 20, G + 14); c.closePath(); }, p.leaf, 2.4);
      c.strokeStyle = p.leaf2; c.lineWidth = 2.4; for (let x = 20, i = 0; x < Math.abs(far - edge) + 20; x += 23, i++) for (let y = y0 - 10 + (i % 2) * 22; y < G; y += 44) { const X = edge + s * x; c.beginPath(); c.moveTo(X - 6, y); c.quadraticCurveTo(X, y + 8, X + 6, y); c.stroke(); }
    }
    /* gnome */
    const gy = Math.min(y1 - 14, G + 66); c.save(); c.translate(334, gy); box(c, -8, -17, 16, 17, 5, '#3f63d9', 1.8); oval(c, 0, -20, 6.4, 6, '#f6c3a0', 1.7); path(c, c => { c.moveTo(-7, -19); c.quadraticCurveTo(0, -4, 7, -19); c.quadraticCurveTo(0, -15, -7, -19); }, '#fff', 1.6); poly(c, [[-7.6, -23], [7.6, -23], [2, -40]], '#e8352e', 1.8); oval(c, -2.4, -21, .9, .9, INK, 0); oval(c, 2.4, -21, .9, .9, INK, 0); c.restore();
  }

  /* They made it to the grass. */
  function lounge(c, x, y, k, i, t) {
    c.save(); c.translate(x, y); const f = i % 2 ? -1 : 1; c.scale(f, 1);
    stroke(c, [[-14, 0], [10, -16]], INK, 4); stroke(c, [[12, 0], [-14, -26]], INK, 4); path(c, c => { c.moveTo(-15, -26); c.quadraticCurveTo(-4, -4, 14, -13); c.lineTo(12, -8); c.quadraticCurveTo(-8, 2, -19, -23); c.closePath(); }, i % 3 ? '#ffe04d' : '#ff5fa2', 1.8);
    c.translate(-2, -21 + Math.sin(t * 4 + i) * .8); c.rotate(-.35); FOLK[k](c, Math.floor(t * 2 + i) % 2); c.restore();
  }
  function flop(c, k, col) { if (k === 0) { box(c, -3, -6, 6, 12, 3, '#ff5fa2', 1.4); stroke(c, [[-2, 0], [0, -3], [2, 0]], INK, 1.3); } else if (k === 1) box(c, -4, -2, 8, 4, 1, '#fff', 1.4); else oval(c, 0, 0, 3.4, 2.6, col, 1.3); }

  return { INK, HUE, FOLK, look, litter, shot, gift, mug, moss, saucer, coach, hedge, scene, lounge, flop, oval, stroke };
})();
