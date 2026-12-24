'use strict';
/* Pictures of the kitchen things, in board units. Every thing is drawn with (0,0) where physics.js has it. */
const Art = (() => {
  const TAU = Math.PI * 2, ink = '#0f1f55';
  const el = (c, x, y, a, b = a, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  function face(c, x, y, s, up) { // asleep, or awake and singing
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = ink; c.lineWidth = 2.2; c.lineCap = 'round';
    if (up) { for (const q of [-8, 8]) { c.fillStyle = '#fff'; el(c, q, -2, 5, 6); c.fillStyle = ink; el(c, q, -1, 2.6, 3.2); } c.fillStyle = '#7c1520'; el(c, 0, 9, 4, 4.6); }
    else { c.beginPath(); c.arc(-8, -2, 4, .2, Math.PI - .2); c.moveTo(11.9, -1.2); c.arc(8, -2, 4, .2, Math.PI - .2); c.stroke(); c.beginPath(); c.arc(0, 7, 2.4, 0, TAU); c.stroke(); }
    c.restore();
  }
  const things = {
    pot(c, up) {
      c.fillStyle = '#0d1f5738'; box(c, -27, -2, 66, 42, 9);
      c.fillStyle = '#5b2412'; box(c, 28, 17, 38, 8, 4); c.fillStyle = '#1a2b60'; box(c, 27, 14, 9, 14, 3); // handle
      const g = c.createLinearGradient(-33, 0, 33, 0); g.addColorStop(0, '#f39a5c'); g.addColorStop(.35, '#ffc48c'); g.addColorStop(1, '#b9522a'); c.fillStyle = g; box(c, -33, -8, 66, 38, [9, 9, 3, 3]);
      c.fillStyle = '#ffe3c2'; box(c, -31, -8, 62, 4, 2); c.fillStyle = '#9c3f1f'; box(c, -36, 26, 72, 6, 3); face(c, 0, 10, .95, up);
    },
    glass(c, up) {
      c.fillStyle = '#0d1f5730'; box(c, -13, -2, 34, 44, 8); c.fillStyle = '#e4f7ffdd'; c.beginPath(); c.moveTo(-15, -6); c.lineTo(15, -6); c.quadraticCurveTo(19, -6, 19, -1); c.lineTo(20, 38); c.lineTo(-20, 38); c.lineTo(-19, -1); c.quadraticCurveTo(-19, -6, -15, -6); c.fill();
      c.fillStyle = '#8fd0f5'; box(c, -18, -6, 36, 7, 3); c.fillStyle = '#fff'; box(c, -14, 5, 5, 26, 2.5); c.fillStyle = '#6fb9e8'; box(c, -21, 35, 42, 4, 2); face(c, 3, 16, .82, up);
    },
    spoon(c, up, own) {
      c.fillStyle = '#0d1f5738'; box(c, -45, -2, 86, 14, 7); el(c, 38, 6, 17, 14);
      c.fillStyle = own ? '#e8392f' : '#c98a4b'; box(c, -47, -7, 94, 14, 7); c.fillStyle = own ? '#ff7a66' : '#e9b77d'; box(c, -43, -5.5, 72, 4, 2);
      c.fillStyle = own ? '#f0c48a' : '#d79a5a'; el(c, 35, 0, 17, 13); c.fillStyle = own ? '#ffe1b3' : '#efc28b'; el(c, 34, -1, 12.5, 9);
      c.fillStyle = '#fff'; el(c, -40, 0, 2.4); if (!own) face(c, 34, -1, .56, up);
    },
    sponge(c) { c.fillStyle = '#0d1f5738'; box(c, -39, -8, 86, 28, 10); c.fillStyle = '#ffd23f'; box(c, -43, -13, 86, 19, [9, 9, 2, 2]); c.fillStyle = '#35a45b'; box(c, -43, 4, 86, 9, [2, 2, 7, 7]); c.fillStyle = '#e8ab1c'; for (const [x, y, r] of [[-30, -6, 3], [-16, -1, 2], [-4, -7, 3.4], [12, -2, 2.4], [24, -7, 2.6], [35, -2, 2]]) el(c, x, y, r); },
  };
  function draw(c, p, up, glow = 0) { c.save(); c.translate(p.x, p.y); c.rotate(p.a || 0); if (glow) { c.scale(1 + glow * .1, 1 + glow * .1); } things[p.k](c, up, p.own); c.restore(); }
  function marble(c, x, y, r, spin) { c.save(); c.translate(x, y); c.fillStyle = '#0d1f5740'; el(c, 4, 5, r); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = '#ffd93b'; c.fill(); c.clip(); c.save(); c.rotate(spin); c.fillStyle = '#ff5a36'; c.beginPath(); c.moveTo(-r, -r * .2); c.quadraticCurveTo(0, -r * 1.1, r, -r * .1); c.quadraticCurveTo(0, r * .1, -r, r * .7); c.fill(); c.restore(); c.fillStyle = '#ffffffd0'; el(c, -r * .35, -r * .4, r * .28, r * .2, -.6); c.restore(); }
  function jar(c, x, y, count, up) {
    c.fillStyle = '#0d1f5738'; box(c, x - 26, y + 4, 64, 42, 8); c.fillStyle = '#d7efffcc'; box(c, x - 31, y, 62, 46, [4, 4, 12, 12]);
    for (let i = 0; i < Math.min(count, 5); i++) marble(c, x - 16 + (i % 3) * 16, y + 36 - Math.floor(i / 3) * 13, 7.5, i);
    c.fillStyle = '#ffffffb0'; box(c, x - 25, y + 10, 5, 28, 2.5); c.fillStyle = '#e8392f'; box(c, x - 34, y - 3, 68, 8, 4); face(c, x + 2, y + 21, .9, up);
  }
  function tap(c, x) { // the marble machine at the top
    c.fillStyle = '#0d1f5738'; box(c, x - 19, 2, 50, 26, 6); c.fillStyle = '#e8392f'; box(c, x - 25, -14, 50, 32, 8); c.fillStyle = '#ff7a66'; box(c, x - 20, -10, 40, 6, 3); c.fillStyle = '#b71f18'; c.beginPath(); c.moveTo(x - 17, 17); c.lineTo(x + 17, 17); c.lineTo(x + 12, 27); c.lineTo(x - 12, 27); c.fill(); c.fillStyle = '#fff'; el(c, x, 5, 8); c.fillStyle = '#ffd93b'; el(c, x, 5, 5.5);
  }
  /* The wall: tiles, a shelf of jars high up on wide screens, and the worktop. */
  function wall(c, W, H, ox, oy, k, shelves) {
    c.fillStyle = '#2450c8'; c.fillRect(0, 0, W, H); const t = 50 * k; let n = 0;
    for (let y = oy % t - t; y < H; y += t) for (let x = ox % t - t; x < W; x += t) { n = (n * 31 + 17) % 101; c.fillStyle = n % 9 === 0 ? '#2e60dc' : n % 7 === 0 ? '#2149b8' : '#2756d2'; c.fillRect(x + 1.5, y + 1.5, t - 3, t - 3); c.fillStyle = '#ffffff12'; c.fillRect(x + 1.5, y + 1.5, t - 3, 2.5); }
    const top = oy + 628 * k; c.save(); c.translate(ox, oy); c.scale(k, k);
    if (shelves && W / k > 760) for (const s of [-1, 1]) {
      const m = s < 0 ? -190 : 590; c.fillStyle = '#0d1f5738'; c.fillRect(m - 104, 262, 220, 14); c.fillStyle = '#fff'; c.fillRect(m - 110, 250, 220, 13); c.fillStyle = '#c9d8f7'; c.fillRect(m - 110, 259, 220, 4);
      [['#e8392f', 54, 74], ['#ffe08a', 46, 58], ['#fff', 50, 88]].forEach(([col, w, h], i) => { const x = m - 92 + i * 66; c.fillStyle = '#0d1f5738'; box(c, x + 8, 250 - h + 8, w, h - 8, 8); c.fillStyle = col; box(c, x, 250 - h, w, h, [6, 6, 8, 8]); c.fillStyle = '#122c78'; box(c, x + 3, 244 - h, w - 6, 11, 5); c.fillStyle = col === '#fff' ? '#c9d8f7' : '#ffffff66'; box(c, x + 6, 262 - h, 6, h - 24, 3); });
      c.fillStyle = '#c9d8f7'; c.fillRect(m - 120, 330, 240, 6); [0, 1, 2].forEach(i => { const x = m - 80 + i * 80; c.strokeStyle = '#c9d8f7'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 334); c.lineTo(x, 346); c.stroke(); if (i === 1) { c.fillStyle = '#ffe08a'; box(c, x - 24, 344, 48, 74, 8); c.fillStyle = '#e8392f'; for (let q = 0; q < 3; q++) c.fillRect(x - 24, 358 + q * 18, 48, 6); } else { c.fillStyle = '#c7cfdd'; box(c, x - 3, 344, 6, 56, 3); c.fillStyle = '#aab6cc'; if (s < 0 === (i === 0)) box(c, x - 16, 396, 32, 40, 5); else el(c, x, 414, 17, 20); } });
    }
    c.restore();
    c.fillStyle = '#fff6e0'; c.fillRect(0, top, W, 14 * k); c.fillStyle = '#e5cfa6'; c.fillRect(0, top + 12 * k, W, 5 * k); c.fillStyle = '#122c78'; c.fillRect(0, top + 17 * k, W, H);
  }
  return { draw, marble, jar, tap, wall, face };
})();
