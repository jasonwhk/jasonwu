'use strict';
/* Everything that stands or flies: drawn around (0,0) = feet of the animal, or middle of the saucer. */
const Art = (() => {
  const TAU = Math.PI * 2, el = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  function eyes(c, x1, x2, y, r, wide) { c.fillStyle = '#fff'; el(c, x1, y, r, r * (wide ? 1.2 : 1)); el(c, x2, y, r, r * (wide ? 1.2 : 1)); c.fillStyle = '#10272b'; el(c, x1, y, r * .5, r * .5); el(c, x2, y, r * .5, r * .5); }
  const legs = (c, xs, w, h, color, hoof, k) => xs.forEach((x, i) => { c.save(); c.translate(x, -h); c.rotate(Math.sin(k * 9 + i * 1.8) * (k ? .5 : 0)); c.fillStyle = color; c.beginPath(); c.roundRect(-w / 2, -4, w, h + 4, w * .3); c.fill(); c.fillStyle = hoof; c.fillRect(-w / 2, h - 6, w, 6); c.restore(); });
  const animals = {
    cow(c, k, w) {
      legs(c, [-27, -15, 14, 26], 9, 24, '#fdf6d3', '#10272b', k);
      c.strokeStyle = '#fdf6d3'; c.lineWidth = 4; c.beginPath(); c.moveTo(-34, -50); c.quadraticCurveTo(-50, -46, -46, -24); c.stroke(); c.fillStyle = '#10272b'; el(c, -46, -22, 5, 7);
      c.fillStyle = '#ff9d8c'; el(c, -10, -22, 11, 8); c.fillStyle = '#fdf6d3'; c.beginPath(); c.roundRect(-37, -62, 74, 42, 19); c.fill();
      c.save(); c.clip(); c.fillStyle = '#10272b'; el(c, -20, -56, 17, 13, .3); el(c, 12, -30, 14, 11); el(c, 32, -60, 10, 9); c.restore();
      c.fillStyle = '#10272b'; el(c, 24, -76, 10, 5, .5); el(c, 60, -76, 10, 5, -.5); c.strokeStyle = '#f3c64a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(33, -84); c.quadraticCurveTo(28, -90, 31, -96); c.moveTo(51, -84); c.quadraticCurveTo(56, -90, 53, -96); c.stroke();
      c.fillStyle = '#fdf6d3'; c.beginPath(); c.roundRect(27, -88, 30, 38, 13); c.fill(); c.fillStyle = '#10272b'; el(c, 50, -80, 7, 8); eyes(c, 35, 49, -76, 5.5, w);
      c.fillStyle = '#ff9d8c'; c.beginPath(); c.roundRect(24, -66, 36, 20, 10); c.fill(); c.fillStyle = '#a63f35'; el(c, 35, -58, 2.4, 3); el(c, 49, -58, 2.4, 3); if (w) el(c, 42, -51, 4, 3.4);
    },
    sheep(c, k, w) {
      legs(c, [-20, -9, 9, 20], 8, 20, '#263b3d', '#10272b', k);
      c.fillStyle = '#e7dfb4'; for (const [x, y, r] of [[-26, -36, 14], [-14, -50, 15], [4, -54, 16], [20, -46, 14], [24, -32, 13], [0, -30, 20], [-16, -28, 15]]) el(c, x, y, r, r);
      c.fillStyle = '#fdf6d3'; for (const [x, y, r] of [[-24, -40, 11], [-12, -52, 12], [5, -56, 13], [18, -48, 11], [0, -38, 18]]) el(c, x, y, r, r);
      c.fillStyle = '#263b3d'; el(c, 20, -58, 9, 4.5, .4); el(c, 50, -58, 9, 4.5, -.4); el(c, 35, -53, 13, 17); eyes(c, 30, 41, -57, 5, w); c.fillStyle = '#ff9d8c'; el(c, 35, -43, 4, w ? 4.5 : 2);
      c.fillStyle = '#fdf6d3'; el(c, 29, -70, 7, 6); el(c, 40, -71, 8, 7);
    },
    pig(c, k, w) {
      legs(c, [-22, -10, 11, 22], 10, 16, '#f0796d', '#8d2f2b', k);
      c.strokeStyle = '#f0796d'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (let t = 0; t < 9; t += .4) c.lineTo(-34 - t * 1.5, -38 + Math.sin(t * 1.5) * 5); c.stroke();
      c.fillStyle = '#ff9d8c'; el(c, -2, -34, 35, 24); c.fillStyle = '#ffb7a8'; el(c, -6, -42, 25, 12); c.fillStyle = '#ff9d8c'; el(c, 32, -44, 19, 19);
      c.fillStyle = '#f0796d'; c.beginPath(); c.moveTo(15, -54); c.lineTo(18, -72); c.lineTo(31, -61); c.moveTo(38, -62); c.lineTo(50, -71); c.lineTo(49, -53); c.fill(); eyes(c, 27, 41, -48, 5, w);
      c.fillStyle = '#f0796d'; el(c, 36, -37, 10, 7.5); c.fillStyle = '#8d2f2b'; el(c, 32.5, -37, 2, 3); el(c, 39.5, -37, 2, 3); if (w) el(c, 35, -27, 4, 3);
    },
    hen(c, k, w) {
      c.strokeStyle = '#f3a52e'; c.lineWidth = 4; c.lineCap = 'round'; for (const [x, i] of [[-5, 0], [8, 1]]) { const s = k ? Math.sin(k * 11 + i * 3) * 7 : 0; c.beginPath(); c.moveTo(x, -18); c.lineTo(x + s, -2); c.lineTo(x + s + 7, -1); c.moveTo(x + s, -2); c.lineTo(x + s - 5, -1); c.stroke(); }
      c.fillStyle = '#c9402f'; c.beginPath(); c.moveTo(-18, -36); c.quadraticCurveTo(-48, -44, -40, -70); c.quadraticCurveTo(-24, -66, -8, -46); c.fill();
      c.fillStyle = '#e8583c'; c.beginPath(); c.moveTo(-30, -44); c.quadraticCurveTo(-28, -14, 4, -14); c.quadraticCurveTo(32, -16, 30, -46); c.quadraticCurveTo(30, -76, 18, -76); c.quadraticCurveTo(6, -74, 6, -54); c.quadraticCurveTo(-8, -44, -30, -44); c.fill();
      c.fillStyle = '#c9402f'; c.save(); c.translate(-10, -36); c.rotate(k ? Math.sin(k * 22) * .6 : 0); el(c, 2, 4, 16, 10, .3); c.restore();
      c.fillStyle = '#ffd34d'; for (const [x, y] of [[10, -78], [17, -82], [24, -78]]) el(c, x, y, 5, 6); c.beginPath(); c.moveTo(29, -68); c.lineTo(44, -62); c.lineTo(28, -57); c.fill(); eyes(c, 15, 25, -65, 4.6, w);
    },
    farmer(c, k, w) {
      legs(c, [-8, 9], 13, 30, '#2c6f8c', '#5b2d1f', k); c.fillStyle = '#ff5f4a'; c.beginPath(); c.roundRect(-20, -70, 41, 34, 11); c.fill();
      const up = k ? 1 : 0; c.strokeStyle = '#ff5f4a'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, -62); c.lineTo(-31, up ? -84 + Math.sin(k * 10) * 6 : -44); c.moveTo(17, -62); c.lineTo(32, up ? -84 - Math.sin(k * 10) * 6 : -44); c.stroke(); c.fillStyle = '#f7c79b'; el(c, -32, up ? -87 : -40, 6, 6); el(c, 33, up ? -87 : -40, 6, 6);
      c.fillStyle = '#2c6f8c'; c.beginPath(); c.roundRect(-14, -58, 29, 32, 4); c.fill(); c.fillRect(-13, -70, 5, 14); c.fillRect(9, -70, 5, 14); c.fillStyle = '#ffd34d'; el(c, -10, -56, 2.6, 2.6); el(c, 11, -56, 2.6, 2.6);
      c.fillStyle = '#f7c79b'; el(c, 0, -86, 17, 18); eyes(c, -6, 7, -88, 5, w); c.fillStyle = '#7a3a26'; el(c, 0, -78, 10, 4); if (w) { c.fillStyle = '#5b1d17'; el(c, 0, -72, 4, 4); } c.fillStyle = '#f3c64a'; el(c, 0, -98, 28, 5); c.beginPath(); c.roundRect(-14, -115, 28, 18, [9, 9, 0, 0]); c.fill(); c.fillStyle = '#c9402f'; c.fillRect(-14, -103, 28, 4);
    },
  };
  function saucer(c, now, loud, crew = []) {
    c.fillStyle = '#b9f0e8'; c.save(); c.beginPath(); c.ellipse(0, -9, 30, 31, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#8fdcd3'; c.fill(); c.clip();
    if (crew.length) crew.forEach((a, i) => { c.save(); c.translate((i - (crew.length - 1) / 2) * 13 - 6, 8); c.scale(.33, .33); animals[a](c, 0, false); c.restore(); });
    else { c.fillStyle = '#5fae2f'; el(c, 0, -16, 11, 13); c.fillStyle = '#10272b'; el(c, -5, -18, 3.4, 5, -.4); el(c, 5, -18, 3.4, 5, .4); c.strokeStyle = '#10272b'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -12, 3 + loud, .3, 2.8); c.stroke(); }
    c.fillStyle = '#ffffff66'; el(c, -15, -24, 5, 11, .6); c.restore();
    c.fillStyle = '#7d8f94'; el(c, 0, 5, 40, 13); c.fillStyle = '#e9eee6'; el(c, 0, -3, 58, 14); c.fillStyle = '#b8c6c4'; c.beginPath(); c.ellipse(0, -3, 58, 14, 0, 0, Math.PI); c.fill(); c.fillStyle = '#ff5f4a'; el(c, 0, -9, 34, 6); c.fillStyle = '#e9eee6'; el(c, 0, -11, 31, 4.5);
    for (let i = 0; i < 7; i++) { const a = (i - 3) / 3.4; c.fillStyle = (Math.floor(now * 7) + i) % 3 ? '#ff5f4a' : '#fff6b0'; el(c, a * 50, 1 + Math.sqrt(1 - a * a * .95) * 6.5, 3.6, 3.2); }
  }
  return { animals, saucer };
})();
