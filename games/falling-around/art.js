'use strict';
/* Everything that is drawn. Sprites sit on 0,0; the light comes from the upper left. */
const Art = (() => {
  const C = { red: '#c8372b', ray: '#bb2f25', deep: '#8e211c', cream: '#ffeccb', shade: '#e9bf86', ink: '#2c1318', teal: '#17878c', dark: '#0d5b62', gold: '#f9b934', brown: '#b9721a', green: '#5f9a57', white: '#fffaf0' };
  const TAU = Math.PI * 2;
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const poly = (g, p, fill) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
  const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } };
  const sheet = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); draw(g, n); return c; };

  function blob(g, x, y, r, rand, fill) {
    const n = 11, p = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (.62 + rand() * .62); return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
    g.beginPath();
    p.forEach((q, i) => { const m = p[(i + 1) % n], c = [(q[0] + m[0]) / 2, (q[1] + m[1]) / 2]; i ? g.quadraticCurveTo(q[0], q[1], c[0], c[1]) : g.moveTo(c[0], c[1]); });
    const m = p[1]; g.quadraticCurveTo(p[0][0], p[0][1], (p[0][0] + m[0]) / 2, (p[0][1] + m[1]) / 2);
    g.fillStyle = fill; g.fill();
  }
  /* Printed dots that grow away from the light, like on a cheap poster. */
  function dots(g, R, fill, step) {
    g.save(); disc(g, 0, 0, R); g.clip(); g.fillStyle = fill; g.beginPath();
    for (let i = -R; i <= R; i += step) for (let j = -R; j <= R; j += step) {
      const x = i + ((Math.round((j + R) / step) % 2) ? step / 2 : 0), d = Math.hypot(x + R * .34, j + R * .34) / R, q = Math.max(0, Math.min(1, (d - .72) / .62));
      if (q > .04) { g.moveTo(x + q * step * .78, j); g.arc(x, j, q * step * .78, 0, TAU); }
    }
    g.fill(); g.restore();
  }
  const planet = sheet(900, g => {
    const R = 400, rand = rng(77);
    g.save(); disc(g, 0, 0, R, C.teal); g.clip();
    g.strokeStyle = '#3aa3a3'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = (rand() - .5) * 760, y = (rand() - .5) * 760; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 9, x + 20, y); g.quadraticCurveTo(x + 30, y - 9, x + 40, y); g.stroke(); }
    [[-190, -150, 170], [180, -230, 120], [150, 130, 190], [-210, 220, 120], [330, -20, 80], [-20, 340, 90], [-370, 20, 70]].forEach(([x, y, r], i) => {
      const s = 900 + i * 37; blob(g, x + 7, y + 10, r, rng(s), C.dark); blob(g, x, y, r, rng(s), C.gold); blob(g, x - r * .1, y - r * .08, r * .5, rng(s + 5), C.green);
    });
    g.restore();
  });
  const planetShade = sheet(900, g => {
    dots(g, 400, '#0b3c45', 17);
    g.lineCap = 'round'; g.lineWidth = 26; g.strokeStyle = C.white; g.save(); disc(g, 0, 0, 400); g.clip();
    [[-250, -40, 130], [-190, -12, 120], [60, -290, 150], [30, 60, 150], [90, 88, 90], [-140, 300, 120]].forEach(([x, y, w]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); });
    g.restore(); g.lineWidth = 9; g.strokeStyle = '#8fd0c4'; g.beginPath(); g.arc(0, 0, 395, Math.PI * .92, Math.PI * 1.58); g.stroke();
  });
  const moon = sheet(420, g => {
    disc(g, 0, 0, 195, C.cream); g.save(); g.clip();
    [[-70, -60, 48], [60, 20, 62], [-30, 90, 34], [90, -100, 30], [-130, 40, 24], [10, -140, 20], [100, 120, 26]].forEach(([x, y, r]) => { disc(g, x, y, r, C.shade); disc(g, x + r * .16, y + r * .16, r * .8, '#dba968'); });
    g.restore(); dots(g, 195, '#8a4a2c', 15);
  });

  function sky(g, w, h, x, y) {
    g.fillStyle = C.red; g.fillRect(0, 0, w, h);
    const far = Math.hypot(w, h); g.fillStyle = C.ray; g.beginPath();
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + .07, b = a + TAU / 40; g.moveTo(x, y); g.lineTo(x + far * Math.cos(a), y + far * Math.sin(a)); g.lineTo(x + far * Math.cos(b), y + far * Math.sin(b)); }
    g.fill();
    const rand = rng(4242);
    for (let i = 0; i < w * h / 5200; i++) {
      const X = rand() * w, Y = rand() * h, r = 1 + rand() ** 3 * 4.5;
      if (r > 3) { g.save(); g.translate(X, Y); star(g, r * 1.7, '#ffcf9a', 4, .28); g.restore(); } else disc(g, X, Y, r * .75, '#f39a78');
    }
  }
  function star(g, r, fill, n = 5, inner = .48) {
    g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * inner : r; g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fillStyle = fill; g.fill();
  }
  function prize(g, r) { g.lineJoin = 'round'; star(g, r, C.gold); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.stroke(); disc(g, -r * .2, -r * .02, r * .09, C.ink); disc(g, r * .2, -r * .02, r * .09, C.ink); g.beginPath(); g.arc(0, r * .1, r * .17, .2, Math.PI - .2); g.lineWidth = 1.6; g.stroke(); }

  /* Points along +x. fire: 0 none, up to 1. */
  function rocket(g, fire, time) {
    if (fire) { const f = 17 + 12 * fire + 4 * Math.sin(time * 60); poly(g, [[-13, -6], [-13 - f, 0], [-13, 6]], C.gold); poly(g, [[-13, -3.5], [-13 - f * .55, 0], [-13, 3.5]], C.white); }
    g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = C.ink;
    poly(g, [[-6, -6], [-16, -13], [-14, -4]], C.teal); g.stroke(); poly(g, [[-6, 6], [-16, 13], [-14, 4]], C.dark); g.stroke();
    g.beginPath(); g.moveTo(-13, -6.5); g.quadraticCurveTo(8, -11, 19, 0); g.quadraticCurveTo(8, 11, -13, 6.5); g.closePath(); g.fillStyle = C.cream; g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = C.shade; g.fillRect(-14, 2.5, 36, 10); g.fillStyle = C.gold; g.fillRect(10, -10, 12, 20); g.restore(); g.stroke();
    disc(g, 2, -.5, 4, C.teal); g.stroke();
  }
  function ball(g) { disc(g, 0, 0, 7, C.ink); disc(g, -2, -2.4, 2, C.cream); }
  function station(g) {
    g.lineWidth = 2; g.strokeStyle = C.ink; g.lineJoin = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 12, 0); g.stroke(); g.beginPath(); g.rect(s * 17 - 6, -8, 12, 16); g.fillStyle = C.teal; g.fill(); g.stroke(); g.beginPath(); g.moveTo(s * 17, -8); g.lineTo(s * 17, 8); g.moveTo(s * 17 - 6, 0); g.lineTo(s * 17 + 6, 0); g.lineWidth = 1.2; g.stroke(); g.lineWidth = 2; }
    disc(g, 0, 0, 8, C.cream); g.stroke(); disc(g, 0, 0, 3.2, C.gold); g.stroke();
  }
  /* Things standing on the ground: y = 0 is the ground, up is -y, one unit is a hundredth of the planet's radius. */
  const tree = g => { g.fillStyle = C.brown; g.fillRect(-1, -4, 2, 6); poly(g, [[-5, -3], [0, -14], [5, -3]], C.green); poly(g, [[0, -14], [5, -3], [1, -3]], '#3d7447'); };
  const mountain = g => {
    poly(g, [[-26, 4], [-9, -7], [-4, -10], [4, -10], [12, -5], [28, 4]], C.brown); poly(g, [[4, -10], [12, -5], [28, 4], [6, 4]], '#8a4e14'); poly(g, [[-9, -7], [-4, -10], [4, -10], [7, -8], [3, -6], [0, -8], [-4, -5]], C.white);
    g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 4.4; g.beginPath(); g.moveTo(5, -12.2); g.lineTo(-6, -12.2); g.stroke(); disc(g, 3, -10, 2.4, C.gold);
  };
  const lighthouse = g => { poly(g, [[-4, 2], [-2.6, -17], [2.6, -17], [4, 2]], C.white); poly(g, [[-3.6, -4], [-3.2, -9], [3.2, -9], [3.6, -4]], C.red); g.fillStyle = C.gold; g.fillRect(-2.4, -21, 4.8, 4); poly(g, [[-3.4, -21], [0, -25], [3.4, -21]], C.ink); };
  const boat = g => { poly(g, [[-13, -4], [13, -4], [9, 3], [-9, 3]], C.white); poly(g, [[-13, -4], [13, -4], [12, -2], [-12, -2]], C.ink); g.fillStyle = C.gold; g.fillRect(-5, -9, 9, 5); g.fillStyle = C.ink; g.fillRect(4, -20, 1.4, 16); poly(g, [[5, -20], [14, -17], [5, -14]], C.cream); };
  function chute(g) { // up is -y
    g.strokeStyle = C.cream; g.lineWidth = 1.5; g.beginPath(); for (const x of [-15, -5, 5, 15]) { g.moveTo(0, -8); g.lineTo(x, -34); } g.stroke();
    g.beginPath(); g.moveTo(-17, -32); g.bezierCurveTo(-17, -58, 17, -58, 17, -32); g.quadraticCurveTo(11, -37, 6, -32); g.quadraticCurveTo(0, -37, -6, -32); g.quadraticCurveTo(-11, -37, -17, -32); g.fillStyle = C.gold; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke();
  }
  return { C, planet, planetShade, moon, sky, star, prize, rocket, ball, station, tree, mountain, lighthouse, boat, chute, disc, poly };
})();
