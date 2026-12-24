/* The film: twenty round slides. Each draws itself in a circle of radius 100 around 0,0;
   t is seconds since the picture came alive (0 while the lantern is being focused).
   far = what the moths think it is while it is blurred. line = the caption. */
const T = Math.PI * 2;
export const INK = '#35123f', PINK = '#f2578f', BUTTER = '#ffdf6b', AQUA = '#58cfd0', CREAM = '#fff6df', CORAL = '#ff8a5c', PLUM = '#7a3b8f';
const fill = (c, col) => { c.fillStyle = col; c.fill(); };
const line = (c, w, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const oval = (c, x, y, a, b, col, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, T); if (col) fill(c, col); };
const path = (c, d, col) => { const p = new Path2D(d); c.fillStyle = col; c.fill(p); return p; };
const sky = (c, a, b) => { const g = c.createLinearGradient(0, -100, 0, 100); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-101, -101, 202, 202); };
const at = (c, x, y, s, r, f) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(); c.restore(); };
const star = (c, x, y, r, col = CREAM, n = 5, k = .45, a = 0) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const q = a - T / 4 + i * T / n / 2, l = i % 2 ? r * k : r; c.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); } c.closePath(); fill(c, col); };
const stars = (c, t, list) => list.forEach(([x, y, r], i) => star(c, x, y, r * (1 + .25 * Math.sin(t * 3 + i)), CREAM, 4, .35));
const eyes = (c, x, y, gap, r, t, col = INK) => { const shut = t % 2.6 > 2.42; for (const s of [-1, 1]) if (shut) { c.beginPath(); c.moveTo(x + s * gap - r, y); c.lineTo(x + s * gap + r, y); line(c, r * .5, col); } else { oval(c, x + s * gap, y, r, r * 1.15, col); oval(c, x + s * gap + r * .3, y - r * .4, r * .32, r * .32, CREAM); } };
const smile = (c, x, y, r, w = 3, col = INK) => { c.beginPath(); c.arc(x, y, r, .15 * Math.PI, .85 * Math.PI); line(c, w, col); };

/* Dot, a rosy maple moth, seen from the front. flap 0 (open) to 1 (closed). */
export function dot(c, x, y, s, flap = 0, t = 0, wing = PINK) {
  at(c, x, y, s, 0, () => {
    for (const k of [-1, 1]) {
      c.save(); c.scale(k * (1 - flap * .55), 1);
      path(c, 'M4 6C30 0 62 14 52 38C46 52 14 44 4 22Z', wing);
      path(c, 'M4 2C22-34 62-46 74-34C80-14 60 16 6 18Z', wing);
      path(c, 'M20-14C34-30 52-37 62-36C62-18 44 0 22 8Z', BUTTER);
      oval(c, 34, 28, 8, 8, BUTTER);
      c.restore();
      c.beginPath(); c.moveTo(k * 6, -24); c.quadraticCurveTo(k * 12, -46, k * 26, -50); line(c, 3);
      for (let i = 1; i < 5; i++) { const px = k * (7 + i * 4), py = -27 - i * 5.4; c.beginPath(); c.moveTo(px, py); c.lineTo(px + k * 7, py + 3); line(c, 2); }
    }
    oval(c, 0, 18, 13, 25, BUTTER);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 8 + i * 10, 10, .2 * Math.PI, .8 * Math.PI); line(c, 3, CORAL); }
    oval(c, 0, -2, 18, 13, CREAM); oval(c, 0, -17, 17, 15, BUTTER);
    eyes(c, 0, -17, 7, 4.6, t); smile(c, 0, -12, 4, 2);
  });
}
const face = (c, r, col, t, mood = 1) => { oval(c, 0, 0, r, r, col); for (const [x, y, q] of [[-.5, -.55, .16], [.62, -.3, .11], [.35, .68, .15], [-.72, .2, .09]]) oval(c, x * r, y * r, q * r, q * r, '#f3c95a'); eyes(c, 0, -.1 * r, .32 * r, .1 * r, t); if (mood) smile(c, 0, .08 * r, .32 * r, .06 * r); };
function teapot(c, t = 0) {
  c.beginPath(); c.arc(-46, 2, 24, .3 * Math.PI, 1.7 * Math.PI); line(c, 11, PINK);
  path(c, 'M34 22C62 20 54-22 82-32L88-24C76-14 78 40 36 40Z', PINK);
  oval(c, 0, 8, 52, 42, PINK); oval(c, 0, -47, 8, 8, BUTTER); path(c, 'M-34-23A34 19 0 0 1 34-23Z', '#d83a77');
  oval(c, -18, -8, 11, 7, '#ff9dbd', -.5); oval(c, 0, 14, 19, 19, INK); oval(c, 0, 14, 15, 15, AQUA);
}
const catHead = (c, t, col = INK, eye = BUTTER) => { path(c, 'M-46-6L-44-58L-14-36Q0-40 14-36L44-58L46-6Z', col); oval(c, 0, 4, 48, 40, col); for (const s of [-1, 1]) { path(c, s < 0 ? 'M-38-30L-37-46L-24-36Z' : 'M38-30L37-46L24-36Z', PINK); if (t % 2.6 > 2.42) { c.beginPath(); c.moveTo(s * 20 - 10, 0); c.lineTo(s * 20 + 10, 0); line(c, 4, eye); } else { oval(c, s * 20, 0, 12, 12, eye); oval(c, s * 20, 0, 3.5, 10, INK); } for (const d of [-4, 5]) { c.beginPath(); c.moveTo(s * 18, 20 + d / 2); c.lineTo(s * 58, 16 + d * 1.6); line(c, 2, CREAM); } } path(c, 'M-6 13H6L0 20Z', PINK); };
const earth = (c, r) => { oval(c, 0, 0, r, r, '#2f9fcf'); c.save(); c.beginPath(); c.arc(0, 0, r, 0, T); c.clip(); at(c, 0, 0, r / 60, 0, () => { path(c, 'M-60-30C-40-60-10-52-14-34C-18-18-34-20-30-4C-24 10-8 8-10 26C-14 44-26 48-30 60L-70 50Z', '#8fd46a'); path(c, 'M8-50C30-60 60-40 62-16C54-2 40-14 30-4C22 8 40 14 34 30C26 42 14 26 12 10C2 0 14-14 6-24Z', '#8fd46a'); for (const [x, y, w] of [[-20, -28, 26], [26, 6, 24], [-24, 34, 22], [22, 42, 16]]) oval(c, x, y, w, 4.5, '#ffffffcc'); }); c.restore(); };
const lampPost = (c, glow = 1) => {
  if (glow) { oval(c, 0, -34, 62, 62, '#ffdf6b33'); oval(c, 0, -34, 44, 44, '#ffdf6b55'); }
  c.fillStyle = INK; c.fillRect(-5, -8, 10, 110); c.fillRect(-14, 84, 28, 20); path(c, 'M-26-60L0-82L26-60Z', INK); path(c, 'M-22-60H22L14-10H-14Z', BUTTER); path(c, 'M-17-12H17V-4H-17Z', INK); oval(c, 0, -36, 7, 13, CREAM);
};

export const SLIDES = [
  { line: 'Once there was a moon.', far: ['A cheese?', 'A pancake!', 'It’s the moon!'],
    draw(c, t) { sky(c, '#3a1a6b', '#8b3f9b'); stars(c, t, [[-76, -46, 8], [70, -58, 10], [80, 34, 7], [-70, 54, 9]]); at(c, 0, 0, 1, Math.sin(t) * .06, () => face(c, 62, BUTTER, t)); } },
  { line: 'And there was Dot, who loved it.', far: ['A bow tie?', 'A flower?', 'That’s Dot!'],
    draw(c, t) { sky(c, '#2c9aa3', '#8fe0c9'); dot(c, 0, 8, 1.14, .5 - .5 * Math.cos(t * 9), t); } },
  { line: 'Every night she flew to it. Every night it was a lamp.', far: ['A lollipop?', 'A mushroom?', 'Not the lamp again!'],
    draw(c, t) { sky(c, '#274b8f', '#d97fa8'); path(c, 'M-101 40L-70 20L-44 42V101H-101Z', '#4a2c6b'); path(c, 'M101 30L74 8L46 34V101H101Z', '#4a2c6b'); c.fillStyle = BUTTER; c.fillRect(-80, 50, 14, 16); c.fillRect(66, 46, 14, 16); at(c, 0, 4, 1.05, 0, () => lampPost(c)); at(c, 30, -34 + Math.sin(t * 8) * 3, .34, -.3, () => dot(c, 0, 0, 1, .4 + .4 * Math.sin(t * 20), t)); } },
  { line: 'She needed a rocket. She had a teapot.', far: ['An elephant?', 'A watering can?', 'A teapot!'],
    draw(c, t) { sky(c, '#ffe9a8', '#ffc77d'); oval(c, 0, 66, 80, 12, '#e79b57'); at(c, -4, 16 + Math.abs(Math.sin(t * 5)) * -5, 1.02, Math.sin(t * 5) * .04, () => teapot(c, t)); } },
  { line: 'The cat said that would never work, and got in.', far: ['Two mountains?', 'An owl?', 'A cat!'],
    draw(c, t) { sky(c, '#f58fb0', '#ffc6a8'); oval(c, 0, 104, 58, 52, INK); at(c, 0, 4, 1.25, Math.sin(t * 1.5) * .07, () => catHead(c, t)); } },
  { line: 'They packed an umbrella, just in case.', far: ['A jellyfish?', 'A mushroom!', 'An umbrella!'],
    draw(c, t) { sky(c, '#4cb8c4', '#b9eadb'); at(c, 0, 4, 1.05, .22 + Math.sin(t * 2) * .1, () => { c.beginPath(); c.moveTo(0, -60); c.lineTo(0, 54); c.arc(13, 54, 13, Math.PI, 0, true); line(c, 8); path(c, 'M-74 4A74 68 0 0 1 74 4Q56-10 37 4Q18-10 0 4Q-18-10-37 4Q-56-10-74 4Z', PINK); path(c, 'M-37 4Q-34-40 0-64Q34-40 37 4Q18-10 0 4Q-18-10-37 4Z', BUTTER); path(c, 'M-4-62L0-76L4-62Z', INK); }); } },
  { line: 'Water on. Lid tight. Full steam!', far: ['A chicken?', 'A bagpipe?', 'It’s flying!'],
    draw(c, t) { sky(c, '#5b3aa0', '#f58a9c'); at(c, 4, Math.sin(t * 9) * 3, .8, -.42, () => { for (let i = 0; i < 5; i++) { const k = (i / 5 + t * .5) % 1; oval(c, -18 - k * 40 + (i % 2) * 28, 60 + k * 56, 16 + k * 16, 14 + k * 14, i % 2 ? CREAM : '#ffd9c9'); } teapot(c, t); }); stars(c, t, [[-60, -50, 9], [70, -66, 7], [-82, 6, 6]]); } },
  { line: 'The house got small. So did the washing on the line.', far: ['A birthday cake?', 'A hat?', 'A house on a hill!'],
    draw(c, t) { sky(c, '#7fd3e6', '#d5f2dc'); oval(c, 0, 118, 130, 82, '#63b85c'); path(c, 'M-34 48V-6H34V48Z', CREAM); path(c, 'M-46-4L0-46L46-4Z', PINK); c.fillStyle = INK; c.fillRect(16, -48, 10, 22); path(c, 'M-10 48V20A10 10 0 0 1 10 20V48Z', PLUM); c.fillStyle = AQUA; c.fillRect(-28, 6, 13, 13); c.fillRect(16, 6, 13, 13); c.beginPath(); c.moveTo(40, 14); c.lineTo(84, 22); line(c, 2.5); [BUTTER, CORAL, PINK].forEach((q, i) => at(c, 48 + i * 13, 16 + i * 2.4, 1, Math.sin(t * 6 + i) * .25, () => { c.fillStyle = q; c.fillRect(-5, 0, 10, 15); })); } },
  { line: 'They passed a cloud like a whale. It was a whale.', far: ['A shoe?', 'A cloud?', 'A whale!'],
    draw(c, t) { sky(c, '#ffb3a0', '#ffe3b0'); at(c, 0, 10 + Math.sin(t * 2) * 5, 1.06, Math.sin(t * 2) * .05, () => { path(c, 'M-78-4C-74-44-10-52 26-24C44-10 54-10 62-20C48-28 48-44 52-50C62-48 68-42 72-34C78-42 88-44 92-42C94-30 86-20 78-16C76 28 40 44-4 44C-52 44-82 28-78-4Z', '#3f7fc4'); path(c, 'M-76 10C-40 24 0 24 34 20C24 40 4 44-10 44C-48 44-74 34-76 10Z', CREAM); oval(c, -48, -6, 5, 6, INK); path(c, 'M-10 14C-4 34 10 40 22 38C18 26 12 18 4 12Z', '#2f64a3'); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-30, -38); c.quadraticCurveTo(-30, -66, -30 + s * 18, -62 + Math.sin(t * 5) * 3); line(c, 6, AQUA); } }); } },
  { line: 'A mouse in a balloon asked for directions.', far: ['A light bulb?', 'An ice cream?', 'A balloon!'],
    draw(c, t) { sky(c, '#3f95d0', '#c4ecec'); oval(c, -62, 40, 30, 11, CREAM); oval(c, 66, -30, 26, 9, CREAM); at(c, 0, -10 + Math.sin(t * 1.6) * 4, 1.05, 0, () => { path(c, 'M-20 40L-14 64H14L20 40Z', '#00000000'); for (const x of [-14, 14]) { c.beginPath(); c.moveTo(x * 1.6, 26); c.lineTo(x, 60); line(c, 2.5); } path(c, 'M-24 34C-70-4-56-78 0-78C56-78 70-4 24 34Z', CORAL); path(c, 'M-10 34C-32-6-26-78 0-78C26-78 32-6 10 34Z', BUTTER); path(c, 'M-17 58H17L13 80H-13Z', '#a8622f'); oval(c, 0, 52, 10, 9, '#b9a9c4'); for (const s of [-1, 1]) oval(c, s * 9, 44, 6, 6, '#b9a9c4'); eyes(c, 0, 51, 4, 2, t); }); } },
  { line: 'They turned left at Saturn. It should have been right.', far: ['A hat?', 'A fried egg?', 'Saturn!'],
    draw(c, t) { sky(c, '#1d2560', '#5a3a94'); stars(c, t, [[-70, -50, 9], [60, -70, 8], [76, 50, 9], [-50, 70, 7]]); c.save(); c.rotate(-.3); const ring = (a, b) => { c.beginPath(); c.ellipse(0, 0, 82, 20, 0, a, b); line(c, 13, BUTTER); c.beginPath(); c.ellipse(0, 0, 82, 20, 0, a, b); line(c, 3, CORAL); }; ring(Math.PI, T); oval(c, 0, 0, 44, 44, CORAL); c.save(); c.beginPath(); c.arc(0, 0, 44, 0, T); c.clip(); c.fillStyle = '#ffb27d'; c.fillRect(-50, -26, 100, 12); c.fillStyle = '#e06a52'; c.fillRect(-50, 18, 100, 10); c.restore(); ring(0, Math.PI); const q = t * 1.2; oval(c, Math.cos(q) * 82, Math.sin(q) * 20, Math.sin(q) > 0 || Math.abs(Math.cos(q)) > .6 ? 6 : 0, 6, CREAM); c.restore(); } },
  { line: 'A comet overtook them without indicating.', far: ['A shuttlecock?', 'A paintbrush?', 'A comet!'],
    draw(c, t) { sky(c, '#142a5c', '#28709b'); stars(c, t, [[-20, -76, 8], [66, -40, 7], [-78, 30, 8], [20, 78, 9]]); at(c, 0, 0, 1, -.6, () => { path(c, `M44-30C0-34-50-${46 + Math.sin(t * 12) * 5}-92-40C-66-24-80-12-96 0C-74 8-72 22-88 38C-50 42 0 36 44 30Z`, AQUA); path(c, 'M44-20C10-20-30-24-62-18C-44-8-54 4-60 14C-30 22 10 20 44 20Z', CREAM); oval(c, 42, 0, 31, 31, BUTTER); eyes(c, 48, -4, 9, 4.5, t); smile(c, 48, 2, 8); }); } },
  { line: 'They caught a star. It was a starfish.', far: ['A splat?', 'A cookie?', 'A starfish?!'],
    draw(c, t) { sky(c, '#14606f', '#3fc0b0'); for (let i = 0; i < 5; i++) { const y = 90 - ((i * 37 + t * 30) % 180); c.beginPath(); c.arc([-72, 70, -50, 60, 78][i], y, 5 + i, 0, T); line(c, 2.5, CREAM); } at(c, 0, 4, 1, Math.sin(t * 3) * .14, () => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -T / 4 + i * T / 10, r = i % 2 ? 34 : 70; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); line(c, 24, CORAL); fill(c, CORAL); for (let i = 0; i < 5; i++) for (const r of [46, 64]) { const a = -T / 4 + i * T / 5; oval(c, Math.cos(a) * r, Math.sin(a) * r, 5, 5, BUTTER); } eyes(c, 0, -6, 13, 7, t); smile(c, 0, 4, 12, 4); }); } },
  { line: 'An owl checked their tickets. They had no tickets.', far: ['Two fried eggs?', 'A pineapple?', 'An owl!'],
    draw(c, t) { sky(c, '#5a2d82', '#c2558d'); path(c, 'M-56 100C-70 20-58-40-50-70L-20-52Q0-58 20-52L50-70C58-40 70 20 56 100Z', '#8a5a3c'); path(c, 'M-32 100C-40 50-24 26 0 26C24 26 40 50 32 100Z', '#f0c48a'); for (const [x, y] of [[-14, 48], [0, 48], [14, 48], [-7, 62], [7, 62], [-14, 76], [0, 76], [14, 76]]) { c.beginPath(); c.arc(x, y, 5, 0, Math.PI); line(c, 3.5, '#8a5a3c'); } for (const s of [-1, 1]) { oval(c, s * 25, -14, 26, 26, CREAM); const k = t % 2.6 > 2.42; oval(c, s * 25, -14, 14, k ? 2 : 14, INK); if (!k) oval(c, s * 25 + 5, -19, 4, 4, CREAM); c.beginPath(); c.arc(s * 25, -14, 26, 0, T); line(c, 5, BUTTER); } path(c, 'M-9 0H9L0 18Z', CORAL); } },
  { line: 'Someone on the moon was watching them through a telescope.', far: ['A cannon?', 'A trombone?', 'A telescope!'],
    draw(c, t) { sky(c, '#1c3f6e', '#4d8fae'); oval(c, 0, 140, 130, 84, BUTTER); oval(c, -46, 84, 12, 6, '#f3c95a'); oval(c, 50, 78, 9, 4, '#f3c95a'); for (const x of [-26, 0, 28]) { c.beginPath(); c.moveTo(0, 14); c.lineTo(x, 70); line(c, 7); } at(c, 0, 6, 1, -.5 + Math.sin(t) * .12, () => { c.fillStyle = CORAL; c.fillRect(-62, -10, 42, 20); c.fillStyle = PINK; c.fillRect(-24, -14, 46, 28); c.fillStyle = CORAL; c.fillRect(18, -20, 50, 40); c.fillStyle = BUTTER; c.fillRect(-28, -16, 7, 32); c.fillRect(14, -22, 7, 44); c.fillRect(64, -24, 9, 48); oval(c, 75, 0, 5, 21, AQUA); }); stars(c, t, [[-60, -40, 10], [-20, -78, 7], [30, -80, 6]]); } },
  { line: 'They landed. The moon said ouch.', far: ['A pie?', 'A clock?', 'Oh no, his eye!'],
    draw(c, t) { sky(c, '#2a1757', '#7d3a8c'); stars(c, t, [[-80, -50, 8], [82, 40, 8]]); at(c, 0, 8, 1, t ? Math.sin(t * 22) * .02 : 0, () => { oval(c, 0, 0, 74, 74, BUTTER); for (const [x, y, r] of [[-44, 34, 9], [44, 38, 11], [-20, -56, 8]]) oval(c, x, y, r, r, '#f3c95a'); oval(c, -28, -10, 8, 10, INK); oval(c, -25, -14, 2.6, 2.6, CREAM); c.beginPath(); c.moveTo(-44, -32); c.lineTo(-18, -26); line(c, 5); oval(c, 0, 34, 15, 11, INK); oval(c, 0, 39, 8, 5, PINK); oval(c, 30, -8, 20, 15, CREAM); at(c, 38, -26, .5, .5, () => teapot(c, t)); path(c, 'M22 8C16 20 18 28 23 28C29 28 29 20 22 8Z', AQUA); }); } },
  { line: 'The rabbit who lives there put the kettle on.', far: ['A peace sign?', 'A pair of scissors?', 'A rabbit!'],
    draw(c, t) { sky(c, '#e66f9b', '#ffc79a'); for (const s of [-1, 1]) at(c, s * 17, -26, 1, s * (.16 + Math.sin(t * 3) * .07), () => { oval(c, 0, -30, 13, 38, CREAM); oval(c, 0, -28, 6, 27, PINK); }); oval(c, 0, 96, 50, 44, CREAM); oval(c, 0, 14, 42, 37, CREAM); for (const s of [-1, 1]) oval(c, s * 25, 26, 9, 6, '#ffb3c6'); eyes(c, 0, 8, 16, 6.5, t); path(c, 'M-6 20H6L0 27Z', PINK); smile(c, 0, 26, 7); path(c, 'M-20 66H20C20 88 12 94 0 94C-12 94-20 88-20 66Z', AQUA); c.beginPath(); c.arc(22, 76, 8, -T / 4, T / 4); line(c, 5, AQUA); } },
  { line: 'There was cake. The cat had two pieces.', far: ['A castle?', 'A drum?', 'CAKE!'],
    draw(c, t) { sky(c, '#3fb0b8', '#bdeed8'); oval(c, 0, 72, 76, 13, CREAM); c.fillStyle = PINK; c.fillRect(-54, 14, 108, 54); c.fillStyle = CORAL; c.fillRect(-36, -26, 72, 42); path(c, 'M-54 14H54V28Q45 40 36 28Q27 42 18 28Q9 40 0 28Q-9 42-18 28Q-27 40-36 28Q-45 42-54 28Z', CREAM); path(c, 'M-36-26H36V-14Q27-2 18-14Q9 0 0-14Q-9 0-18-14Q-27-2-36-14Z', CREAM); [-20, 0, 20].forEach((x, i) => { c.fillStyle = [BUTTER, AQUA, BUTTER][i]; c.fillRect(x - 4, -52, 8, 26); at(c, x, -52, 1, Math.sin(t * 11 + i * 2) * .2, () => { path(c, 'M0-22C9-8 7 0 0 0C-7 0-9-8 0-22Z', '#ff6a3c'); path(c, 'M0-12C4-5 3-1 0-1C-3-1-4-5 0-12Z', BUTTER); }); }); for (const x of [-40, -14, 14, 40]) oval(c, x, 54, 6, 6, BUTTER); } },
  { line: 'From up there, Dot saw something round and bright.', far: ['A bowling ball?', 'A blueberry?', 'That’s us!'],
    draw(c, t) { sky(c, '#1a1147', '#4b2a80'); stars(c, t, [[-74, -44, 9], [74, -60, 8], [80, 12, 6]]); at(c, 8, -16, 1, t * .12, () => earth(c, 52)); oval(c, 0, 150, 130, 84, BUTTER); oval(c, 46, 84, 11, 5, '#f3c95a'); at(c, -38, 58, .5, 0, () => dot(c, 0, 0, 1, .3 + .3 * Math.sin(t * 8), t)); } },
  { line: 'So she went home. And this time she meant the lamp.', far: ['A lollipop again?', 'A candle?', 'The End!'],
    draw(c, t) { sky(c, '#4a2f8f', '#ff9a8f'); at(c, -52, -50, .4, 0, () => face(c, 60, CREAM, t)); path(c, 'M-101 56L-70 36L-40 58V101H-101Z', '#5a2f73'); path(c, 'M101 46L70 24L42 50V101H101Z', '#5a2f73'); at(c, 6, 8, 1.1, 0, () => lampPost(c)); dot(c, 6, -34, .66, .12 + .12 * Math.sin(t * 3), t); for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; if (t) at(c, 40 + Math.sin(k * 6 + i) * 10, -50 - k * 40, .5 * (1 - k * .5), 0, () => path(c, 'M0 14C-30-8-14-26 0-12C14-26 30-8 0 14Z', PINK)); } } },
];
/* Draw one slide as a disc of radius r around x, y. */
export function slide(c, i, x, y, r, t = 0) {
  c.save(); c.translate(x, y); c.scale(r / 100, r / 100); c.beginPath(); c.arc(0, 0, 100, 0, T); c.clip(); SLIDES[i].draw(c, t); c.restore();
}
