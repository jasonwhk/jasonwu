/* Everything is painted in a cell of 100 by 100, like a tile. */
export const INK = '#14246a', COB = '#2f5ccf', WASH = '#a9c2f2', GLAZE = '#fbfcff', DEEP = '#142a80', HOT = '#ff7417', AQUA = '#4fd6ee';
const P = d => new Path2D(d), TAU = Math.PI * 2, hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const shape = (c, p, fill, line, w = 5) => { if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); } };
const disc = (c, x, y, r, fill, ry = r) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fill(); };

/* Motifs: [wash, line] */
const M = [
  [P('M42 72L46 44H56L60 72Z M22 72Q50 64 80 73V77H22Z'), P('M42 72L46 44Q51 38 56 44L60 72 M51 44L30 28M51 44L68 24M51 44L34 62M51 44L73 58 M30 28L36 23M35 33L41 28M68 24L74 30M62 31L68 36M34 62L28 56M73 58L68 64 M20 73Q50 66 80 74 M48 72V62H54V72')],
  [P('M26 62H76L68 74H34Z M50 26Q70 38 68 54H50Z'), P('M26 62H76L68 74H34Z M50 62V22 M50 26Q70 38 68 54H50 M46 32Q32 42 32 54H46Z M50 22L58 19 M16 78Q24 73 32 78T48 78T64 78T84 78')],
  [P('M38 26Q36 48 50 50Q64 48 62 26L55 35L50 23L45 35Z M50 72Q34 70 31 52Q46 56 50 72Z'), P('M38 26Q36 48 50 50Q64 48 62 26L55 35L50 23L45 35Z M50 50V80 M50 74Q34 70 31 52Q46 56 50 74 M50 70Q63 66 67 50Q54 55 50 70')],
  [P('M24 50Q46 28 66 50Q46 70 24 50Z'), P('M24 50Q46 28 66 50Q46 70 24 50Z M64 50L80 37Q75 50 80 62Z M42 39Q49 50 42 61 M50 44Q55 50 50 56 M20 78Q30 73 40 78T60 78T80 78'), [34, 47]],
  [P('M30 46Q46 38 62 52Q52 68 38 62Z'), P('M62 38Q58 34 54 39Q50 47 40 45L22 40L36 56Q46 68 58 58Q66 50 62 38L71 40L62 43 M40 50Q48 56 56 50 M48 63L46 74M54 61L55 74 M28 76Q50 70 74 77')],
  [P('M34 46L50 24L66 46V74H34Z'), P('M34 74V46H38V40H42V33H46V27H54V33H58V40H62V46H66V74Z M46 74V60H54V74 M41 50H47V56H41ZM53 50H59V56H53Z M22 75H78')],
];
/* A white tile. Corner curls everywhere, a little painting on some. */
export function tile(c, x, y, kind = '#') {
  const h = hash(x + 7, y + 3); c.fillStyle = kind === 'S' ? HOT : kind === 'F' ? '#c4f3fb' : ['#ffffff', '#f6f9ff', '#fafaf6', '#f1f6ff'][h * 4 | 0]; c.fillRect(0, 0, 100, 100);
  c.fillStyle = kind === 'S' ? '#d9540a' : kind === 'F' ? '#7fd6ea' : '#d3def5'; c.fillRect(0, 95, 100, 5); c.fillRect(96, 0, 4, 100); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(0, 0, 100, 3);
  c.lineCap = c.lineJoin = 'round';
  if (kind === 'S') { shape(c, P('M50 14Q78 38 76 62Q74 86 50 86Q26 86 24 62Q24 48 34 38Q36 50 43 50Q38 30 50 14Z'), '#fff3c4'); shape(c, P('M51 46Q66 60 63 71Q60 81 50 81Q39 81 38 70Q38 63 43 57Q46 64 50 62Q47 54 51 46Z'), '#ffb020'); shape(c, P('M50 14Q78 38 76 62Q74 86 50 86Q26 86 24 62Q24 48 34 38Q36 50 43 50Q38 30 50 14Z'), null, '#8f2c00', 4.5); return; }
  if (kind === 'F') { c.save(); c.translate(49, 49); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); shape(c, P('M0 0V-36M0 -20L-9 -29M0 -20L9 -29M0 -9L-6 -14M0 -9L6 -14'), null, '#1b6fae', 5); } c.restore(); return; }
  for (let i = 0; i < 4; i++) { c.save(); c.translate(48, 48); c.rotate(i * TAU / 4); shape(c, P('M-45 -30Q-33 -33 -34 -45 M-45 -20Q-38 -22 -36 -30Q-30 -33 -29 -45'), null, '#7f9fe6', 3); c.restore(); }
  if (h > .42) { const m = M[hash(x + 31, y + 17) * M.length | 0], flip = hash(y, x) > .5; c.save(); if (flip) { c.translate(98, 0); c.scale(-1, 1); } shape(c, m[0], WASH); shape(c, m[1], null, COB, 3.2); if (m[2]) disc(c, m[2][0], m[2][1], 2.6, COB); c.restore(); }
  else if (h > .3) disc(c, 48, 48, 6, WASH);
}
export function cracked(c) {
  c.fillStyle = '#e2795a'; c.fillRect(0, 0, 100, 100); c.fillStyle = '#f0977a'; for (const [x, y, w] of [[0, 0, 46], [50, 0, 50], [0, 34, 22], [26, 34, 46], [76, 34, 24], [0, 68, 46], [50, 68, 50]]) c.fillRect(x + 2, y + 2, w - 3, 28);
  shape(c, P('M46 0L58 20L38 38L60 58L42 74L52 100 M38 38L16 46 M60 58L86 52 M58 20L74 12'), null, '#4a1626', 7);
}
export function grate(c) { for (const x of [12, 31, 50, 69, 88]) { c.fillStyle = '#8a5a10'; c.fillRect(x - 5, 0, 12, 100); c.fillStyle = '#ffc93d'; c.fillRect(x - 5, 0, 7, 100); } for (const y of [0, 86]) { c.fillStyle = '#8a5a10'; c.fillRect(0, y, 100, 14); c.fillStyle = '#ffd766'; c.fillRect(0, y, 100, 8); } }
export function cloth(c, t) {
  c.save(); const e = Math.sin(t * 1.4) * 2, p = P(`M0 0H100V92Q${88 + e} 102 75 93T50 93T25 93T0 93Z`); c.clip(p); c.fillStyle = '#fff'; c.fillRect(0, 0, 100, 104); c.fillStyle = 'rgba(228,38,72,.55)'; for (let i = 0; i < 100; i += 25) { c.fillRect(i, 0, 12.5, 104); c.fillRect(0, i, 100, 12.5); } c.fillStyle = 'rgba(20,36,106,.14)'; for (const x of [14, 40, 66, 92]) c.fillRect(x, 0, 7, 104); c.restore(); c.fillStyle = '#ffc93d'; c.fillRect(0, 0, 100, 6);
}
export function pool(c, t, x, top, deep) { if (top) { const w = P(`M0 22Q12.5 ${22 + Math.sin(t * 2 + x) * 5} 25 22T50 22T75 22T100 22V100H0Z`); shape(c, w, '#1e9fd0'); shape(c, P('M0 22Q12.5 16 25 22T50 22T75 22T100 22'), null, '#c8f6ff', 5); } else { c.fillStyle = '#1e9fd0'; c.fillRect(0, 0, 100, 100); } c.fillStyle = 'rgba(10,50,130,.35)'; c.fillRect(0, 70, 100, 30); const q = (t * .25 + hash(x, 5)) % 1; disc(c, 25 + hash(x, 2) * 50, 88 - q * 55, 4, 'rgba(255,255,255,.55)'); }
export function lid(c, k = 0) { c.save(); c.translate(50, 60); c.rotate(k); shape(c, P('M-44 34Q-42 -14 0 -16Q42 -14 44 34Z'), '#f0873e', INK, 5); shape(c, P('M-30 24Q-28 0 -8 -5'), null, '#ffd3a6', 6); shape(c, P('M-50 32H50V42H-50Z'), '#c95c17', INK, 5); shape(c, P('M-9 -17H9V-26H-9Z'), '#c95c17', INK, 5); disc(c, 0, -34, 12, INK); disc(c, 0, -34, 8, '#ffc93d'); c.restore(); }
export function block(c) { shape(c, P('M8 4H92Q97 4 97 9V92Q97 97 92 97H8Q3 97 3 92V9Q3 4 8 4Z'), '#bfeefb', '#5bb8dc', 5); shape(c, P('M3 74L97 60V92Q97 97 92 97H8Q3 97 3 92Z'), '#93dcf2'); shape(c, P('M16 40L40 16M18 60L58 20M70 84L84 70M60 74L66 68'), null, '#fff', 6); }
export function ember(c, t) { const b = 1 + Math.sin(t * 4) * .06; disc(c, 50, 62, 40 * b, 'rgba(255,116,23,.28)'); shape(c, P('M26 68L32 48L50 40L70 47L76 66L64 82H38Z'), HOT, '#5a1500', 5); shape(c, P('M38 66L44 54L56 52L62 64L54 72H44Z'), '#ffe27a'); shape(c, P(`M40 34Q35 ${26 + b * 2} 42 20M58 34Q53 26 60 18`), null, '#ffb84d', 5); }
export function frost(c, t) { disc(c, 50, 58, 36, 'rgba(200,246,255,.25)'); c.save(); c.translate(50, 58 + Math.sin(t * 2) * 2); shape(c, P('M0 -32L20 -14V14L0 32L-20 14V-14Z'), '#dffaff', '#1b6fae', 5); shape(c, P('M0 -32V32M-20 -14L0 0L20 -14'), null, '#7ccfe8', 4); c.restore(); }
export function tulip(c, open, t = 0, n = 0) {
  c.save(); c.translate(50, 100); const sway = open ? Math.sin(t * 1.8 + n) * .05 : .32; c.save(); c.rotate(sway * .5); const leaf = open ? '#2fae5b' : '#7fb2c9', bloom = open ? ['#ff3f6c', '#ffb01f', '#ff7ab0'][n % 3] : '#b9d9ee'; shape(c, P('M0 0Q-3 -26 0 -48'), null, INK, 11); shape(c, P('M0 0Q-3 -26 0 -48'), null, leaf, 6); shape(c, P('M0 -2Q-25 -10 -26 -38Q-6 -28 0 -2Z M0 -2Q22 -8 25 -32Q6 -25 0 -2Z'), leaf, INK, 4);
  c.translate(0, -46); c.rotate(sway * 2); shape(c, P(open ? 'M-20 -34Q-24 2 0 4Q24 2 20 -34L10 -22L0 -40L-10 -22Z' : 'M-12 -36Q-20 2 0 4Q20 2 12 -36L0 -40Z'), bloom, INK, 4.5); if (open) shape(c, P('M-10 -22Q-9 -8 0 -4M-14 -18Q-13 -8 -9 -5'), null, 'rgba(255,255,255,.7)', 4); c.restore();
  if (!open) shape(c, P('M-34 0L-28 -14L-20 0M20 0L27 -11L34 0M-6 0L-2 -9L4 0'), '#e9fbff', '#7ccfe8', 3); c.restore();
}
/* Where the drop wants to go. k runs from 0 to 1 once it got there. */
export function goal(c, g, t, k = 0, shut = false) {
  const s = Math.sin(t * 3) * (1 - k);
  if (g === 'I') { shape(c, P('M62 40L78 4'), null, INK, 12); shape(c, P('M62 40L78 4'), null, '#ff3f6c', 6); shape(c, P('M18 24H82L74 98H26Z'), 'rgba(255,255,255,.3)', null); shape(c, P(`M${21} ${50 - k * 14}H${79}L74 95H26Z`), '#ffd83d'); disc(c, 22, 26, 17, INK); disc(c, 22, 26, 13, '#ffd83d'); disc(c, 22, 26, 9, '#fff6b8'); shape(c, P('M18 24H82L74 98H26Z'), null, INK, 5); shape(c, P('M68 34L64 82'), null, '#fff', 5); }
  if (g === 'V') { c.save(); c.translate(14, -34 + (1 - k) * 8); c.scale(.72, .8); tulip(c, k > .3, t, 0); c.restore(); shape(c, P('M34 40H66Q62 52 74 64Q84 88 64 97H36Q16 88 26 64Q38 52 34 40Z'), '#ff5d86', INK, 5); shape(c, P('M27 68Q38 76 50 68T73 68'), null, '#ffd0dc', 5); shape(c, P('M34 84Q28 78 32 70'), null, '#fff', 4); }
  if (g === 'T') { shape(c, P('M76 56Q98 40 92 66Q88 80 72 78'), null, INK, 14); shape(c, P('M76 56Q98 40 92 66Q88 80 72 78'), null, '#ffc93d', 6); shape(c, P('M26 66Q8 62 4 40L15 38Q18 50 32 50Z'), '#ffc93d', INK, 5); shape(c, P('M50 36Q82 38 82 68Q80 96 50 96Q20 96 18 68Q18 38 50 36Z'), '#ffc93d', INK, 5); shape(c, P('M27 40Q50 24 73 40Q50 48 27 40Z'), '#fff', INK, 5); disc(c, 50, 25, 9, INK); disc(c, 50, 25, 5, '#ff3f6c'); shape(c, P('M50 60Q38 46 34 58Q34 70 50 80Q66 70 66 58Q62 46 50 60Z'), '#ff3f6c'); }
  if (g === 'W') { c.save(); c.translate(50, 50); c.rotate(s * .06); shape(c, P('M-10 50V14H10V50Z'), '#8a5a10', INK, 5); shape(c, P('M-26 14H26V-2H-26Z'), '#ffc93d', INK, 5); shape(c, P('M-20 -12Q-22 -44 0 -46Q22 -44 20 -12Z'), '#ffc93d', INK, 5); shape(c, P('M-10 -18Q-11 -34 -2 -37'), null, '#fff', 5); shape(c, P('M-14 -7H14'), null, INK, 6); c.restore(); if (k) for (const d of [-1, 1]) shape(c, P(`M${50 + d * 34} 30L${50 + d * (44 + k * 8)} 22M${50 + d * 36} 44H${50 + d * (50 + k * 8)}`), null, '#fff', 6); }
  if (shut) { disc(c, 78, 20, 21, INK); disc(c, 78, 20, 17, '#dffaff'); c.save(); c.translate(61, 3); c.scale(.34, .34); tulip(c, false); c.restore(); }
}
/* The hero. e is the heat it holds; sq squashes it; look is where the eyes go. */
export function pip(c, ph, e, t, { sq = 0, look = 0, mood = 0, sink = 0 } = {}) {
  c.save(); c.lineJoin = c.lineCap = 'round'; c.translate(50, 97 + sink); c.scale(1 + sq * .22, 1 - sq * .22); let ey = -40;
  if (ph === 0) { shape(c, P('M-36 -74H28L40 -64V-8Q40 0 32 0H-32Q-40 0 -40 -8V-70Q-40 -74 -36 -74Z'), '#d6f8ff', INK, 5.5); shape(c, P('M28 -74L40 -64V-8Q40 0 32 0H28Z'), '#8fe0f5'); shape(c, P('M-30 -48L-14 -65M-31 -58L-24 -65M10 -8L22 -20'), null, '#fff', 5.5); shape(c, P('M-36 -74H28L40 -64V-8Q40 0 32 0H-32Q-40 0 -40 -8V-70Q-40 -74 -36 -74Z M28 -74V-62'), null, INK, 5.5); c.translate(-6, 0); ey = -38; }
  if (ph === 1) { const boil = Math.max(0, (e - 2) / 7), k = 1 - boil * .22, w = Math.sin(t * (e > 1 ? 14 : 3)) * (e > 1 ? 1.6 : 1); c.scale(k, k); const body = P(`M${w * 2} -86Q${8 + w} -66 24 -52Q44 -32 40 -14Q36 0 0 0Q-36 0 -40 -14Q-44 -32 -24 -52Q${-8 + w} -66 ${w * 2} -86Z`); shape(c, body, e > 1 ? '#5fd9e6' : AQUA); c.save(); c.clip(body); disc(c, 0, 4, 44, e > 1 ? '#ff9a5c' : '#22a9dc', e > 1 ? 13 : 16); if (e >= 2) for (let i = 0; i < 6; i++) { const q = (t * (.7 + boil) + i * .37) % 1; disc(c, -28 + i * 11, -4 - q * 56, 3 + (i % 3) * 1.6, 'rgba(255,255,255,.85)'); } c.restore(); shape(c, P('M-27 -24Q-27 -38 -17 -47'), null, '#fff', 6); shape(c, body, null, INK, 5.5); ey = -31; }
  if (ph === 2) { const wet = (9 - e) / 7, b = i => Math.sin(t * 2.4 + i * 1.7) * 2.4; const puffs = [[-26, -30, 21], [26, -30, 21], [-15, -54, 23], [16, -56, 22], [0, -26, 25], [0, -44, 28]]; for (const [i, [x, y, r]] of puffs.entries()) disc(c, x + b(i), y + b(i + 2), r + 5.5, INK); const col = `rgb(${255 - wet * 90},${255 - wet * 55},${255 - wet * 10})`; for (const [i, [x, y, r]] of puffs.entries()) disc(c, x + b(i), y + b(i + 2), r, col); disc(c, -14 + b(2), -62 + b(4), 9, '#fff'); for (let i = 0; i < Math.round(wet * 7); i++) disc(c, -27 + i * 10, -12 + (i % 2) * 6, 4, AQUA); ey = -40; }
  const X = look * 6; for (const d of [-1, 1]) { if (mood > 0) shape(c, P(`M${d * 13 + X - 6} ${ey + 2}Q${d * 13 + X} ${ey - 8} ${d * 13 + X + 6} ${ey + 2}`), null, INK, 5); else { disc(c, d * 13 + X, ey, 6, INK, 7.5); disc(c, d * 13 + X + 2, ey - 3, 2.2, '#fff'); } disc(c, d * 23 + X, ey + 11, 5.5, 'rgba(255,80,120,.55)', 3.6); }
  if (mood > 0) shape(c, P(`M${X - 7} ${ey + 9}Q${X} ${ey + 22} ${X + 7} ${ey + 9}Z`), '#e0315c', INK, 3.5); else shape(c, P(`M${X - 5} ${ey + 11}Q${X} ${ey + (mood < 0 ? 6 : 17)} ${X + 5} ${ey + 11}`), null, INK, 4); c.restore();
}
