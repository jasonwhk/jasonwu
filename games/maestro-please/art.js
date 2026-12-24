'use strict';
const Art = (() => {
  const TAU = Math.PI * 2, el = (c, x, y, a, b = a, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); }, box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
  const tools = { // drawn over the belly; b runs back and forth while playing
    violin(c, b) { c.save(); c.translate(6, -44); c.rotate(-.5); c.fillStyle = '#8c3a14'; el(c, -2, 0, 11, 9); el(c, 14, 0, 9, 7.5); c.fillStyle = '#c4612a'; el(c, -2, -1.5, 8.5, 6); el(c, 13, -1.5, 6.5, 5); line(c, '#2b0612', 3, [6, 0], [38, 0]); line(c, '#fff0d2', 1, [-6, 0], [34, 0]); c.restore(); line(c, '#e9c58a', 2.4, [-14 + b * 9, -66 - b * 4], [30 + b * 9, -26 - b * 4]); },
    cello(c, b) { c.fillStyle = '#7a2f10'; el(c, 4, -22, 17, 15); el(c, 4, -42, 13, 11); c.fillStyle = '#b5531f'; el(c, 2, -23, 13, 11); el(c, 2, -42, 9.5, 8); line(c, '#2b0612', 4, [4, -36], [4, -82]); c.fillStyle = '#2b0612'; el(c, 4, -84, 4.5); line(c, '#2b0612', 2, [4, -8], [4, 1]); line(c, '#e9c58a', 2.6, [-26 + b * 9, -30], [30 + b * 9, -34]); },
    flute(c, b) { line(c, '#a9b7c4', 5, [2, -65], [44, -60 + b * 2]); line(c, '#eef4f8', 2, [4, -66], [42, -61.5 + b * 2]); },
    clarinet(c, b) { line(c, '#1c1c2c', 6, [6, -62], [27 + b * 2, -24]); c.fillStyle = '#1c1c2c'; c.beginPath(); c.moveTo(22 + b * 2, -28); c.lineTo(38 + b * 2, -16); c.lineTo(24 + b * 2, -10); c.fill(); for (const k of [.3, .5, .7]) { c.fillStyle = '#e8eef3'; el(c, 6 + 21 * k, -62 + 38 * k, 1.8); } },
    trumpet(c, b) { line(c, '#e29f22', 5, [6, -63], [44, -63 + b * 2]); line(c, '#e29f22', 4, [14, -63], [16, -52], [32, -52], [34, -63]); c.fillStyle = '#ffce4f'; c.beginPath(); c.moveTo(38, -65 + b * 2); c.quadraticCurveTo(48, -66 + b * 2, 55, -76 + b * 2); c.lineTo(55, -50 + b * 2); c.quadraticCurveTo(48, -60 + b * 2, 38, -61 + b * 2); c.fill(); line(c, '#fff0b8', 1.6, [8, -64.5], [40, -64.5 + b * 2]); },
    horn(c, b) { c.strokeStyle = '#e29f22'; c.lineWidth = 5; c.beginPath(); c.arc(12, -44, 13, 0, TAU); c.stroke(); c.strokeStyle = '#ffce4f'; c.lineWidth = 2; c.beginPath(); c.arc(12, -45, 13, 3, 5.6); c.stroke(); line(c, '#e29f22', 4, [5, -64], [8, -56]); c.fillStyle = '#ffce4f'; el(c, 30, -30 + b, 14, 11, .5); c.fillStyle = '#a9650f'; el(c, 31, -29 + b, 9, 7, .5); },
    timpani(c, b) { c.fillStyle = '#8a3b12'; c.beginPath(); c.moveTo(-33, -32); c.bezierCurveTo(-32, 0, 32, 0, 33, -32); c.fill(); c.fillStyle = '#d97a35'; c.beginPath(); c.moveTo(-33, -32); c.bezierCurveTo(-32, -8, -8, -6, 0, -8); c.bezierCurveTo(-10, -12, -16, -22, -14, -32); c.fill(); c.fillStyle = '#fff0d2'; el(c, 0, -33, 34, 9); line(c, '#e9c58a', 3, [-27, -58 - b * 10], [-9, -37 - Math.max(0, b) * 14]); line(c, '#e9c58a', 3, [27, -58 + b * 10], [9, -37 + Math.min(0, b) * 14]); c.fillStyle = '#fff'; el(c, -9, -37 - Math.max(0, b) * 14, 5); el(c, 9, -37 + Math.min(0, b) * 14, 5); },
    cymbals(c, b) { const o = 12 + b * 9; for (const s of [-1, 1]) { c.fillStyle = s < 0 ? '#e29f22' : '#ffce4f'; el(c, s * o, -42, 6, 21, s * .12); c.fillStyle = '#a9650f'; el(c, s * (o + 2), -42, 2.4, 5); } },
  };
  /* A penguin, feet at (0,0), about 100 tall. mood: play, wait, ask, sad, sleep */
  function penguin(c, tool, mood, beat, playing, tie) {
    const nod = playing ? Math.sin(beat * Math.PI) : 0, b = playing ? Math.sin(beat * Math.PI * 2) : 0;
    c.fillStyle = '#2b061250'; el(c, 0, 1, 33, 6); c.save(); c.rotate(nod * .05);
    c.fillStyle = '#ff9a2e'; el(c, -12, -1, 11, 5); el(c, 12, -1, 11, 5);
    c.fillStyle = '#1d2138'; c.beginPath(); c.moveTo(-31, -22); c.bezierCurveTo(-32, -62, -24, -100, 0, -100); c.bezierCurveTo(24, -100, 32, -62, 31, -22); c.bezierCurveTo(28, 2, -28, 2, -31, -22); c.fill();
    c.fillStyle = '#323a5c'; c.beginPath(); c.moveTo(-27, -30); c.bezierCurveTo(-29, -62, -20, -94, -2, -97); c.bezierCurveTo(-14, -84, -20, -60, -19, -28); c.fill();
    c.fillStyle = '#fff'; el(c, 0, -27, 21, 26); el(c, -8, -76, 10.5, 12); el(c, 8, -76, 10.5, 12);
    c.fillStyle = tie; c.beginPath(); c.moveTo(0, -54); c.lineTo(-11, -60); c.lineTo(-11, -48); c.fill(); c.beginPath(); c.moveTo(0, -54); c.lineTo(11, -60); c.lineTo(11, -48); c.fill(); el(c, 0, -54, 3.4);
    c.fillStyle = '#1d2138';
    if (mood === 'sad') { line(c, '#1d2138', 2.4, [-11, -75], [-4, -78]); line(c, '#1d2138', 2.4, [11, -75], [4, -78]); el(c, -7, -72, 2.6); el(c, 7, -72, 2.6); }
    else if (playing) { c.strokeStyle = '#1d2138'; c.lineWidth = 2.6; c.lineCap = 'round'; for (const x of [-7, 7]) { c.beginPath(); c.arc(x, -74, 4, Math.PI + .2, -.2); c.stroke(); } }
    else { el(c, -6, -77, 3.6, 4.2); el(c, 6, -77, 3.6, 4.2); c.fillStyle = '#fff'; el(c, -5, -78.5, 1.3); el(c, 7, -78.5, 1.3); }
    c.fillStyle = '#ff9a2e'; c.beginPath(); c.moveTo(-7, -70); c.quadraticCurveTo(0, -76, 7, -70); c.quadraticCurveTo(0, -58, -7, -70); c.fill();
    if (mood === 'ask') { c.save(); c.translate(-25, -56); c.rotate(-2.5 + Math.sin(beat * 9) * .25); c.fillStyle = '#1d2138'; el(c, 0, 17, 7.5, 20); c.restore(); }
    tools[tool](c, b); c.fillStyle = '#1d2138'; if (mood !== 'ask') el(c, -24, -40, 7, 17, .45 + b * .1); el(c, 25, -40, 7, 17, -.45 + b * .1); c.restore();
  }
  function theatre(c, W, H, floor, low) { // everything behind the players
    const g = c.createLinearGradient(0, 0, 0, floor); g.addColorStop(0, '#6d0c26'); g.addColorStop(1, '#a3163a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const n = Math.max(9, Math.round(W / 46)), w = W / n; for (let i = 0; i < n; i++) { const f = c.createLinearGradient(i * w, 0, (i + 1) * w, 0); f.addColorStop(0, '#4f081bb0'); f.addColorStop(.45, '#c4244a70'); f.addColorStop(1, '#4f081bb0'); c.fillStyle = f; c.fillRect(i * w, 0, w + 1, floor); }
    c.fillStyle = '#e29f22'; c.fillRect(0, floor - 15, W, 7); for (let x = 0; x < W; x += 9) c.fillRect(x, floor - 10, 4, 10);
    const s = c.createLinearGradient(0, floor, 0, H); s.addColorStop(0, '#d98a3d'); s.addColorStop(1, '#a35318'); c.fillStyle = s; c.fillRect(0, floor, W, H); c.strokeStyle = '#8a421255'; c.lineWidth = 2; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(W / 2 + i * W * .06, floor); c.lineTo(W / 2 + i * W * .15, H); c.stroke(); }
    c.fillStyle = '#ffd98a2e'; el(c, W / 2, (floor + low) / 2, W * .55, (low - floor) * .7);
  }
  function drapes(c, W, H) { // the curtain at the sides
    const d = Math.max(10, W * .05); for (const s of [0, 1]) { c.save(); if (s) { c.translate(W, 0); c.scale(-1, 1); } c.fillStyle = '#5c0a20'; c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 1.7, 0); c.bezierCurveTo(d * 1.6, H * .3, d * .7, H * .42, d * .35, H * .5); c.bezierCurveTo(d * .8, H * .6, d * .9, H * .8, d * .9, H); c.lineTo(0, H); c.fill(); c.strokeStyle = '#c4244a'; c.lineWidth = d * .1; for (const k of [.4, .9]) { c.beginPath(); c.moveTo(d * 1.5 * k, 0); c.bezierCurveTo(d * 1.4 * k, H * .3, d * .5 * k, H * .42, d * .3 * k, H * .5); c.stroke(); } c.fillStyle = '#f6c453'; box(c, -4, H * .485, d * .55, H * .028, 6); c.restore(); }
  }
  function chick(c, x, y, s, hop, col) { c.save(); c.translate(x, y - hop); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(-30, 40); c.bezierCurveTo(-30, -10, -24, -34, 0, -34); c.bezierCurveTo(24, -34, 30, -10, 30, 40); c.fill(); line(c, col, 4, [0, -32], [-4, -43]); line(c, col, 4, [1, -32], [5, -42]); c.restore(); }
  function hand(c, x, y, a, s) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(a); line(c, '#2b061255', 6, [6, 8], [4, -86]); line(c, '#fffaf0', 5, [0, 0], [0, -92]); line(c, '#e4d3b2', 1.6, [1.6, -6], [1, -90]); c.fillStyle = '#8c3a14'; el(c, 0, 6, 6.5, 13); c.fillStyle = '#1d2138'; c.beginPath(); c.moveTo(-14, 4); c.quadraticCurveTo(-4, -6, 14, 2); c.quadraticCurveTo(34, 26, 40, 66); c.quadraticCurveTo(22, 78, 6, 70); c.quadraticCurveTo(-8, 36, -14, 4); c.fill(); c.fillStyle = '#323a5c'; c.beginPath(); c.moveTo(-12, 5); c.quadraticCurveTo(0, 2, 6, 14); c.quadraticCurveTo(14, 40, 15, 70); c.quadraticCurveTo(10, 72, 6, 70); c.quadraticCurveTo(-8, 36, -12, 5); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(4, 66); c.lineTo(41, 60); c.lineTo(43, 72); c.lineTo(6, 79); c.fill(); c.restore(); }
  return { penguin, theatre, drapes, chick, hand };
})();
