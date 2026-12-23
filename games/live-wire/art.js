'use strict';
/* The drawings. A block of the city is 100 units wide. Buildings are drawn from their lower left corner, y goes up as it gets smaller.
   Each one is drawn at a brightness b: 0 is the same few blues as the rest of the night, 1 is its own colours. */
const Art = (() => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), memo = new Map();
  const mix = (a, b, t) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)).join()})`;
  const cached = (k, f) => { let v = memo.get(k); if (!v) { if (memo.size > 5000) memo.clear(); memo.set(k, v = f()); } return v; };
  const lum = h => { const [r, g, b] = rgb(h); return (r * .3 + g * .59 + b * .11) / 255; };
  const hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const night = h => cached('n' + h, () => { const l = lum(h), a = rgb('#143642'), b = rgb('#4b7d89'); return hex(a.map((v, i) => v + (b[i] - v) * l)); });
  const paint = b => h => cached(h + b.toFixed(2), () => mix(night(h), h, b)); // walls
  const lamp = b => (h, off = '#0d2731') => cached(h + off + 'l' + b.toFixed(2), () => mix(off, h, b)); // windows and signs

  const poly = (g, f, ...p) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  const box = (g, f, x, y, w, h, r = 0) => { g.fillStyle = f; if (!r) return g.fillRect(x, y, w, h); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const disc = (g, f, x, y, r) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const line = (g, s, w, ...p) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const arch = (g, f, x, y, w, h) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h + w / 2); g.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y); g.fill(); };
  const word = (g, f, t, x, y, s, w = 900) => { g.fillStyle = f; g.font = `${w} ${s}px Overpass, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, x, y + s * .35); };
  const shade = (g, x, y, w, h, a = .2) => box(g, `rgba(6,22,30,${a})`, x, y, w, h);
  const glow = (g, x, y, r, c, a) => { if (a < .01) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const grid = (g, f, x, y, nx, ny, dx, dy, w, h) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) box(g, f(i, j), x + i * dx, y + j * dy, w, h); };

  const WARM = '#ffe08a', COOL = '#dff6ff';
  const draw = {
    house(g, c, l) {
      box(g, c('#b8443a'), 64, -84, 9, 24); box(g, c('#ffb199'), 22, -52, 56, 40); shade(g, 58, -52, 20, 40);
      poly(g, c('#d9523f'), 12, -50, 50, -84, 88, -50); poly(g, c('#a63a33'), 50, -84, 88, -50, 64, -50);
      disc(g, l(WARM), 50, -61, 5);
      box(g, l(WARM), 28, -43, 15, 15, 1.5); box(g, l(WARM), 60, -43, 13, 15, 1.5); line(g, c('#fff3e2'), 1.6, 35.5, -43, 35.5, -28); line(g, c('#fff3e2'), 1.6, 66.5, -43, 66.5, -28);
      arch(g, c('#275d70'), 45, -12, 12, 26); disc(g, l(WARM), 54, -23, 1.4);
    },
    cafe(g, c, l) {
      box(g, c('#8fd6c0'), 16, -72, 68, 60); shade(g, 64, -72, 20, 60); box(g, c('#f6f0df'), 13, -77, 74, 7, 2);
      grid(g, () => l(WARM), 24, -66, 3, 1, 20, 0, 12, 13);
      box(g, l('#ffd98a'), 21, -36, 36, 22); box(g, c('#7a4a35'), 62, -37, 15, 25); box(g, l(WARM), 65, -33, 9, 10);
      line(g, c('#7a4a35'), 2, 27, -14, 27, -22); line(g, c('#7a4a35'), 2, 21.5, -22, 34, -22); line(g, c('#7a4a35'), 2, 47, -14, 47, -22); line(g, c('#7a4a35'), 2, 41, -22, 53, -22);
      for (let i = 0; i < 8; i++) { g.fillStyle = c(i % 2 ? '#fff6e6' : '#e8573f'); g.beginPath(); g.moveTo(15 + i * 8.75, -50); g.lineTo(23.75 + i * 8.75, -50); g.lineTo(23.75 + i * 8.75, -39); g.arc(19.4 + i * 8.75, -39, 4.375, 0, Math.PI); g.fill(); }
      box(g, c('#f6f0df'), 35, -93, 22, 13, 3); box(g, c('#f6f0df'), 57, -90, 6, 6, 3); // the big cup on the roof
    },
    cinema(g, c, l) {
      box(g, c('#7a3fb0'), 14, -70, 72, 58); poly(g, c('#9a5ad0'), 14, -70, 26, -84, 74, -84, 86, -70); shade(g, 68, -70, 18, 58);
      box(g, c('#e23c6b'), 40, -92, 20, 50, 4);
      [...'KINO'].forEach((t, i) => word(g, l('#fff0b8', '#2f5661'), t, 50, -84 + i * 11, 11));
      grid(g, () => l(WARM), 20, -64, 2, 1, 10, 0, 7, 12); grid(g, () => l(WARM), 64, -64, 2, 1, 10, 0, 7, 12);
      box(g, c('#ffcf4d'), 10, -42, 80, 11, 2); for (let i = 0; i < 9; i++) disc(g, l('#fffbe0', '#1a4450'), 16 + i * 8.5, -36.5, 2.2);
      box(g, l('#ff9d6b'), 22, -31, 56, 19); for (const x of [35, 49, 63]) box(g, c('#5a2b86'), x, -31, 2.4, 19);
    },
    hospital(g, c, l, p) {
      const w = (p.w || 1) * 100;
      box(g, c('#f3f7f5'), 14, -74, w - 28, 62); shade(g, w - 34, -74, 20, 62, .16); box(g, c('#3fb5c4'), 14, -78, w - 28, 6, 1);
      const n = p.w > 1 ? 4 : 2, m = w / 2;
      for (const s of [0, 1]) grid(g, () => l(COOL), s ? m + 19 : 21, -66, p.w > 1 ? 4 : 1, 3, 14, 17, p.w > 1 ? 9 : 11, 10);
      if (p.w > 1) grid(g, () => l(COOL), m - 46 - 14, -66, 1, 3, 14, 17, 9, 10);
      box(g, c('#dfeae8'), m - 17, -90, 34, 54, 3); box(g, l('#ff4b4b', '#54838c'), m - 4, -84, 8, 24, 1); box(g, l('#ff4b4b', '#54838c'), m - 12, -76, 24, 8, 1);
      box(g, l(COOL), m - 11, -34, 22, 22); box(g, c('#3fb5c4'), m - 17, -38, 34, 5, 1); box(g, c('#8fa9ad'), m - 1, -33, 2, 21);
    },
    church(g, c, l) {
      box(g, c('#e9d3a6'), 42, -48, 44, 36); shade(g, 42, -48, 44, 36, .12); poly(g, c('#5b7fa8'), 38, -46, 50, -66, 82, -66, 90, -46);
      box(g, c('#f4e2b8'), 16, -66, 28, 54); shade(g, 34, -66, 10, 54); poly(g, c('#6f95c0'), 12, -64, 30, -95, 48, -64); poly(g, c('#48688e'), 30, -95, 48, -64, 35, -64);
      disc(g, l('#fffbe6'), 30, -54, 7); line(g, c('#48688e'), 1.8, 30, -59, 30, -54, 34, -52);
      arch(g, c('#7a4a35'), 23, -12, 14, 24); for (const x of [50, 62, 74]) arch(g, l(x === 62 ? '#ff9d8a' : '#ffd25e'), x, -20, 8, 20);
    },
    tree(g, c, l) {
      box(g, c('#8a5a3c'), 45, -22, 10, 12); poly(g, c('#d9523f'), 36, -20, 64, -20, 60, -10, 40, -10);
      for (const [y, w, h] of [[-20, 33, 30], [-39, 26, 28], [-57, 19, 25]]) { poly(g, c('#2f9e6a'), 50 - w, y, 50, y - h - 6, 50 + w, y); poly(g, c('#23805a'), 50, y - h - 6, 50 + w, y, 58, y); }
      const col = ['#ffd25e', '#ff6f61', '#7fd8ff', '#ff9de0'];
      [[24, -23], [37, -25], [50, -23], [63, -26], [76, -23], [31, -42], [44, -44], [57, -42], [69, -43], [38, -61], [50, -63], [62, -61], [50, -76]].forEach(([x, y], i) => disc(g, l(col[i % 4], '#0f3440'), x, y, 3.4));
      g.fillStyle = l('#fff2a8', '#3d6a74'); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.6 : 8.5, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(50 + r * Math.cos(a), -88 + r * Math.sin(a)); } g.fill();
    },
    tower(g, c, l) {
      line(g, c('#ffd25e'), 2.4, 50, -170, 50, -193); disc(g, l('#ff5a5a', '#54838c'), 50, -193, 3);
      box(g, c('#3fa7b5'), 38, -172, 24, 20); box(g, c('#3fa7b5'), 29, -156, 42, 24); box(g, c('#54bfcb'), 20, -136, 60, 124); shade(g, 62, -136, 18, 124); shade(g, 58, -156, 13, 20); shade(g, 54, -172, 8, 16);
      for (const x of [20, 38.7, 59, 77.6]) box(g, c('#ffe3a0'), x, -136, 2.4, 124);
      grid(g, (i, j) => l((i * 7 + j * 5) % 11 ? WARM : '#ffb45e'), 25, -130, 3, 8, 19.5, 13, 11, 8); grid(g, () => l(WARM), 34, -150, 3, 1, 12, 0, 7, 9); box(g, l(WARM), 44, -167, 12, 8);
      box(g, c('#e8573f'), 34, -27, 32, 4); box(g, l('#ffd98a'), 38, -23, 24, 11);
    },
    museum(g, c, l) {
      box(g, c('#f2d8b0'), 14, -56, 72, 44); box(g, l('#ffcf7a'), 20, -52, 60, 36);
      for (let i = 0; i < 5; i++) { box(g, c('#fff2d8'), 18 + i * 14.4, -54, 6.6, 40); shade(g, 22 + i * 14.4, -54, 2.6, 40, .18); }
      poly(g, c('#e4bd86'), 8, -57, 50, -84, 92, -57); poly(g, c('#fff2d8'), 18, -60, 50, -79, 82, -60); disc(g, l('#ff7a59', '#2d5b67'), 50, -66.5, 5);
      box(g, c('#fff2d8'), 10, -58, 80, 5); box(g, c('#e4bd86'), 8, -16, 84, 5, 1);
    },
    stadium(g, c, l, p) {
      const w = p.w * 100, m = w / 2, e = (f, x, y, a, b) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
      for (const x of [38, w - 38]) { line(g, c('#cfe3e4'), 3.5, x, -30, x, -84); box(g, c('#cfe3e4'), x - 17, -92, 34, 13, 2); for (let i = 0; i < 4; i++) disc(g, l('#ffffff', '#2d5b67'), x - 11.5 + i * 7.6, -85.5, 2.9); }
      e(c('#c94a3a'), m, -36, m - 18, 25); box(g, c('#c94a3a'), 18, -52, w - 36, 16); e(c('#f4efe2'), m, -52, m - 18, 25);
      e(c('#ff7a59'), m, -51, m - 25, 21); e(c('#e8573f'), m, -50, m - 36, 17); e(l('#69d66f', '#1c4b52'), m, -49, m - 50, 12.5);
      g.strokeStyle = l('#eaffdf', '#386671'); g.lineWidth = 1.5; g.beginPath(); g.ellipse(m, -49, 15, 5, 0, 0, 7); g.moveTo(m, -61); g.lineTo(m, -37); g.stroke();
      const n = 9; for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) / (n / 2), x = m + t * (m - 26); arch(g, l(WARM), x - 5, -15 - 12 * t * t * 1.15, 10, 14); }
      if (l === draw.on) for (const x of [38, w - 38]) glow(g, x, -84, 46, '#fff7d0', .4);
    },
    train(g, c, l) {
      box(g, c('#c9b48a'), 14, -20, 172, 9, 2); for (let i = 0; i < 12; i++) box(g, c('#7a5a3c'), 18 + i * 14.2, -20, 6, 9); line(g, c('#d8e4e4'), 2.5, 14, -21, 186, -21);
      box(g, c('#2f8f62'), 26, -60, 66, 32, 3); box(g, c('#f4efe2'), 23, -64, 72, 5, 2); grid(g, () => l(WARM), 33, -54, 4, 1, 14, 0, 9, 13); line(g, c('#d8e4e4'), 4, 92, -32, 100, -32);
      box(g, c('#e8573f'), 100, -68, 26, 40, 3); box(g, c('#f4efe2'), 97, -72, 32, 5, 2); box(g, l(WARM), 106, -62, 13, 14, 2); box(g, c('#e8573f'), 124, -54, 44, 26, 6); box(g, c('#ffcf4d'), 138, -54, 4, 26);
      box(g, c('#c94a3a'), 150, -70, 9, 18); box(g, c('#ffcf4d'), 147, -73, 15, 5, 1); disc(g, l('#fffbe0'), 168, -42, 4.6);
      for (const x of [38, 54, 72, 84, 112, 134, 154]) { disc(g, c('#20303c'), x, -27, 7); disc(g, c('#ffcf4d'), x, -27, 2.6); }
      if (l === draw.on) glow(g, 172, -42, 24, '#fff7d0', .6);
    },
    wheel(g, c, l) { // the frame; the wheel itself turns, see wheel() below
      line(g, c('#dfeae8'), 7, 62, -14, 100, -108, 138, -14); box(g, c('#8f5ac8'), 50, -20, 100, 9, 2); box(g, c('#e23c6b'), 84, -38, 32, 26, 2); box(g, l(WARM), 90, -32, 20, 11);
    },
    station(g, c, l) {
      for (const x of [34, 60]) { poly(g, c('#d9704f'), x, -50, x + 3, -91, x + 13, -91, x + 16, -50); box(g, c('#fff2d8'), x + 2.4, -84, 11.4, 6); }
      box(g, c('#c25a41'), 18, -58, 164, 46); box(g, c('#fff2d8'), 14, -62, 172, 6, 1); for (let i = 0; i < 6; i++) arch(g, l(WARM), 27 + i * 26, -18, 15, 30);
      box(g, '#ffd25e', 104, -92, 60, 27, 5); shade(g, 158, -56, 24, 44, .16);
      line(g, c('#c25a41'), 4, 116, -66, 116, -60); line(g, c('#c25a41'), 4, 152, -66, 152, -60);
    },
    bat(g, c, l, p) {
      const f = p.flip; g.save(); if (f) { g.translate(100, 0); g.scale(-1, 1); }
      box(g, c('#dfe9e6'), 82, -56, 8, 22, 2); box(g, c('#24404a'), 12, -72, 70, 56, 7); box(g, c('#ff7a59'), 58, -72, 24, 56, 7); box(g, c('#ff7a59'), 56, -72, 12, 56); box(g, 'rgba(255,255,255,.22)', 17, -68, 60, 5, 2.5);
      g.restore();
    },
    gen(g, c, l, p) {
      box(g, c('#ffcf4d'), 14, -66, 72, 48, 6); shade(g, 14, -30, 72, 12, .15); disc(g, c('#24404a'), 34, -42, 15); disc(g, c('#ff7a59'), 34, -42, 9); disc(g, c('#24404a'), 34, -42, 3);
      box(g, c('#8fa9ad'), 66, -86, 7, 22, 2); box(g, c('#24404a'), 20, -18, 10, 6); box(g, c('#24404a'), 70, -18, 10, 6); grid(g, () => c('#24404a'), 58, -56, 1, 4, 0, 7, 20, 3);
    },
  };
  function wheel(g, b, a) { // the turning part of the big wheel, centred
    const c = paint(b), l = lamp(b), R = 78, col = ['#ff6f61', '#ffd25e', '#58c9b9', '#7fb8ff'];
    g.strokeStyle = c('#dfeae8'); g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 12; i++) { const t = a + i * Math.PI / 6; g.moveTo(0, 0); g.lineTo(R * Math.cos(t), R * Math.sin(t)); } g.stroke();
    g.strokeStyle = l('#ff8ec0', '#3f6f7a'); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * .55, 0, 7); g.stroke();
    for (let i = 0; i < 24; i++) disc(g, l('#fff7d0', '#1a4450'), R * Math.cos(a + i * Math.PI / 12), R * Math.sin(a + i * Math.PI / 12), 2.6);
    for (let i = 0; i < 12; i++) { const x = R * Math.cos(a + i * Math.PI / 6), y = R * Math.sin(a + i * Math.PI / 6); g.fillStyle = c(col[i % 4]); g.beginPath(); g.arc(x, y + 5, 7, 0, Math.PI); g.fill(); box(g, l(WARM), x - 6, y + 1, 12, 4); box(g, c(col[i % 4]), x - 8, y - 3, 16, 4, 2); }
    disc(g, c('#e23c6b'), 0, 0, 9); disc(g, l('#fff7d0'), 0, 0, 4);
  }
  function building(g, kind, b, p) { const l = lamp(b); draw.on = b > .97 ? l : null; draw[kind](g, paint(b), l, p); }

  /* Everything that is only there for the looks. lit = 1 is the city after the level is solved. */
  function park(g, n, lit) {
    const c = h => cached('p' + h + lit, () => mix(night(h), h, lit ? .55 : 0));
    const bush = (x, y, r) => { disc(g, 'rgba(6,22,30,.25)', x + r * .35, y + r * .4, r); disc(g, c('#2f8f62'), x, y, r); disc(g, c('#49b07a'), x - r * .25, y - r * .28, r * .6); };
    const bulb = (x, y) => { line(g, c('#cfe3e4'), 2, x, y, x, y - 20); if (lit) glow(g, x, y - 20, 34, '#ffd98a', .5); disc(g, lit ? '#fff2c0' : '#3f6f7a', x, y - 21, 3.4); };
    if (n < 3) { bush(30, -66, 11); bush(68, -60, 13); bush(44, -34, 12); bush(72, -28, 8); if (n) bulb(26, -24); }
    else if (n < 5) { g.fillStyle = c('#4aa3c7'); g.beginPath(); g.ellipse(50, -48, 27, 18, .2, 0, 7); g.fill(); g.strokeStyle = c('#8ed0e6'); g.lineWidth = 1.6; g.beginPath(); g.ellipse(46, -50, 13, 7, .2, .4, 3); g.stroke(); bush(22, -72, 7); bush(78, -26, 8); bulb(76, -58); }
    else if (n < 7) { for (let i = 0; i < 4; i++) { line(g, c('#9fc0c2'), 1.5, 24 + i * 17, -74, 24 + i * 17, -50); if (i < 3 && (i + n) % 3) { const q = ['#ff7a59', '#ffd25e', '#7fb8ff'][(i + n) % 3]; box(g, c(q), 27.5 + i * 17, -73, 10, 19, 3); box(g, c('#20303c'), 28.8 + i * 17, -68, 7.4, 5, 1); } } bush(30, -30, 8); bush(52, -30, 8); bush(74, -30, 8); }
    else { line(g, c('#d8c79a'), 7, 20, -78, 80, -22); line(g, c('#d8c79a'), 7, 80, -78, 20, -22); disc(g, c('#d8c79a'), 50, -50, 14); disc(g, c('#4aa3c7'), 50, -50, 9); disc(g, c('#bfe9f5'), 50, -50, 3); bush(50, -80, 6); bush(50, -20, 6); bush(20, -50, 6); bush(80, -50, 6); }
  }
  function filler(g, r, lit) { // a house outside the puzzle
    const wall = ['#ff9d7a', '#ffcf6e', '#7fcdbb', '#f1e4c8', '#86b6dc', '#e58aa8'][r() * 6 | 0], c = h => cached('f' + h + lit, () => mix(mix2(night(h), '#11303b', .45), h, lit ? .62 : 0));
    let x = 12; while (x < 80) {
      const w = Math.min(88 - x, 26 + r() * 30), h = 34 + r() * 48, roof = r() < .45, col = r() < .5 ? wall : '#c8d8d2'; if (w < 18) break;
      box(g, c(col), x, -12 - h, w, h); shade(g, x + w * .68, -12 - h, w * .32, h, .18);
      if (roof) poly(g, c('#c2583f'), x - 3, -11 - h, x + w / 2, -24 - h, x + w + 3, -11 - h); else box(g, c('#dfe5d8'), x - 1.5, -15 - h, w + 3, 4);
      const nx = Math.max(1, Math.floor((w - 6) / 12)), ny = Math.floor((h - 8) / 14), gap = (w - nx * 7) / (nx + 1);
      grid(g, () => r() < (lit ? .72 : 0) ? '#ffe08a' : lit ? '#2f5b68' : '#0e2a34', x + gap, -7 - h, nx, ny, 7 + gap, 14, 7, 8);
      x += w + 3;
    }
  }
  const mix2 = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
  return { building, wheel, park, filler, glow, box, disc, line, poly, word, mix, cached, night };
})();
