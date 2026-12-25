/* Everything that is drawn, as flat cut paper shapes. A guest stands behind the counter with 0,0 where he touches the counter top; the waiter's 0,0 is between his feet. */
export const INK = '#1d1024', BONE = '#fff4dc', RED = '#e2262f', DEEP = '#a5122a', GOLD = '#ffc928', PALE = '#dfe0f7';
export const LOOKS = {
  crypt: { wall: '#2fae83', dark: '#23906c', lite: '#48c096', front: '#6a1f4d', trim: '#8c2f67', floor: '#187055' },
  train: { wall: '#eeb12f', dark: '#cf8f1c', lite: '#f8cb62', front: '#0f6068', trim: '#1a7f86', floor: '#a96a10' },
  ship: { wall: '#4a97dc', dark: '#3178bd', lite: '#77b5ec', front: '#7a3420', trim: '#a04a2c', floor: '#215a94' },
  roof: { wall: '#7d8be8', dark: '#5f6ccc', lite: '#a3adf5', front: '#3b2470', trim: '#54379a', floor: '#2b1a55' },
};
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = {}, path = d => P[d] ||= new Path2D(d);
const fill = (c, d, col) => { c.fillStyle = col; c.fill(path(d)); };
const oval = (c, x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const rim = (c, d, col, w = 4) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(path(d)); };

/* ---------- Glasses and coins, standing on 0,0 ---------- */
export function glass(c, x, y, full, a = 0, s = 1, stalk = true) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); const bowl = 'M-9 -26 Q-10 -9 -1.6 -8 V-2.4 H-6.5 V0 H6.5 V-2.4 H1.6 V-8 Q10 -9 9 -26Z';
  rim(c, bowl, INK, 3); fill(c, bowl, full ? RED : BONE); if (full) { fill(c, 'M-9 -26 H9 L8.8 -22.5 H-8.8Z', '#ffb3a6'); if (stalk) { fill(c, 'M1 -22 L6 -37 L9.5 -35 L5 -22Z', '#3f9a2f'); fill(c, 'M5.5 -36 Q3 -43 8 -42 Q13 -43 11 -35Z', '#5fc043'); } fill(c, 'M-6.6 -20 Q-6.4 -13 -3.6 -11 L-2.4 -12.4 Q-4.6 -14.5 -4.6 -20Z', '#ff8f86'); }
  else { fill(c, 'M-6.4 -23.4 H6.4 Q6.4 -11 0 -10.6 Q-6.4 -11 -6.4 -23.4Z', '#b9cfe0'); fill(c, 'M-4.6 -14.5 Q0 -12.5 4.6 -14.5 Q3 -10.8 0 -10.6 Q-3 -10.8 -4.6 -14.5Z', RED); }
  c.restore();
}
export function coin(c, x, y, a) { c.save(); c.translate(x, y - 10); c.rotate(a); oval(c, 0, 0, 11.5, 11.5, INK); oval(c, 0, 0, 10, 10, GOLD); oval(c, 0, 0, 7.4, 7.4, '#e79a10'); fill(c, 'M-6 -1 L-4 -4 L-2 -2.4 L0 -4 L2 -2.4 L4 -4 L6 -1 L2.6 0 L0 3.6 L-2.6 0Z', INK); c.restore(); }
export function garlic(c, x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); const b = 'M-1.5 -20 L2 -21 Q1 -14 7 -11 Q13 -7 10 -1.5 Q6 1 0 1 Q-6 1 -10 -1.5 Q-13 -7 -7 -11 Q-1 -14 -1.5 -20Z'; rim(c, b, INK, 3); fill(c, b, BONE); line(c, [[-2.5, -11], [-4.5, -5], [-3, -.5]], 1.3, '#c9a8c8'); line(c, [[2.5, -11], [4.5, -5], [3, -.5]], 1.3, '#c9a8c8'); c.restore(); }

/* ---------- Guests ---------- */
const eyes = (c, x, y, gap, r, cross, look = 1.4) => { for (const k of [-1, 1]) { oval(c, x + k * gap, y, r, r * 1.12, cross > .75 ? '#ffd9d2' : '#fff'); oval(c, x + k * gap + look, y + .4, r * .5, r * .56, cross > .75 ? RED : INK); } };
const brows = (c, x, y, gap, w, cross) => { for (const k of [-1, 1]) line(c, [[x + k * (gap - w), y + cross * 3.4], [x + k * (gap + w), y - cross * 1.6]], 2.4, INK); };
const fangs = (c, x, y, open) => { if (open) { oval(c, x, y + 1.5, 5, 4.2, INK); fill(c, `M${x - 3.8} ${y - .6} L${x - 1.2} ${y - 1.6} L${x - 2.4} ${y + 3.6}Z M${x + 3.8} ${y - .6} L${x + 1.2} ${y - 1.6} L${x + 2.4} ${y + 3.6}Z`, '#fff'); } else { line(c, [[x - 4.6, y], [x, y + 1.2], [x + 4.6, y]], 1.8, INK); fill(c, `M${x - 3.8} ${y} L${x - 1} ${y + .6} L${x - 2.2} ${y + 4.6}Z M${x + 3.8} ${y} L${x + 1} ${y + .6} L${x + 2.2} ${y + 4.6}Z`, '#fff'); } };
const skin = f => f > .5 ? '#ffc9cf' : PALE;
/* o: t clock, near 0..1 along the counter, drink 0..1 or -1, back: being pushed, dance, happy, mist, edge: colour of the paper edge around the shape */
export function guest(c, kind, x, y, o) {
  const { t, near, drink, edge } = o, cross = o.dance || drink >= 0 ? 0 : clamp((near - .35) * 1.9), pink = drink >= 0 ? drink : 0, open = o.dance || cross > .7 || drink >= 0;
  c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; const bob = o.dance ? Math.abs(Math.sin(t * 8)) * -5 : drink >= 0 ? 0 : Math.abs(Math.sin(t * 5)) * -2; c.rotate(o.dance ? Math.sin(t * 8) * .1 : o.back ? -.16 : drink >= 0 ? -.05 : cross * .05);
  if (o.mist) c.globalAlpha *= .3;
  const at = [];
  if (kind === 'count') {
    const cape = 'M-25 2 L-14 -38 Q-20 -50 -24 -65 L-8 -52 H8 L24 -65 Q20 -50 14 -38 L25 2Z'; c.translate(0, bob * .6); rim(c, cape, edge); fill(c, cape, INK); fill(c, 'M-20.5 -59.5 L-8 -48 L-3 -34 L-11 -38 Q-17 -48 -20.5 -59.5Z M20.5 -59.5 L8 -48 L3 -34 L11 -38 Q17 -48 20.5 -59.5Z', RED); fill(c, 'M-7 -46 H7 L3 2 H-3Z', BONE); fill(c, 'M-6 -39 L0 -36 L6 -39 V-32 L0 -34.6 L-6 -32Z', RED);
    c.translate(0, bob * .5); fill(c, 'M-13 -57 L-19 -65 L-11 -64Z M13 -57 L19 -65 L11 -64Z', skin(pink)); fill(c, 'M-12.5 -66 Q-13 -50 -5 -44.5 Q0 -41.5 5 -44.5 Q13 -50 12.5 -66 Q12 -76 0 -76 Q-12 -76 -12.5 -66Z', skin(pink)); fill(c, 'M-13 -61 Q-15.5 -80 0 -80 Q15.5 -80 13 -61 Q11 -69 6.5 -70.5 L0 -64.5 L-6.5 -70.5 Q-11 -69 -13 -61Z', INK); eyes(c, 0, -60, 5, 3.4, cross); brows(c, 0, -65.4, 5, 3.6, .5 + cross * .6); fangs(c, .5, -51.5, open); at.push([15, -18], [4, -50]);
  } else if (kind === 'bat') {
    const f = Math.sin(t * 17) * 11; c.translate(0, -30 + Math.sin(t * 5) * 4); const wing = new Path2D(`M0 -4 Q-14 ${-20 - f} -31 ${-14 - f} Q-27 ${-4 - f * .6} -29 ${6 - f * .4} Q-21 ${0 - f * .3} -17 ${8 - f * .2} Q-10 2 0 10 Q10 2 17 ${8 - f * .2} Q21 ${0 - f * .3} 29 ${6 - f * .4} Q27 ${-4 - f * .6} 31 ${-14 - f} Q14 ${-20 - f} 0 -4Z`), b = 'M-13 -8 L-14 -26 L-5 -17 Q0 -18.5 5 -17 L14 -26 L13 -8 Q16 14 0 15 Q-16 14 -13 -8Z';
    c.strokeStyle = edge; c.lineWidth = 4; c.stroke(wing); rim(c, b, edge); c.fillStyle = '#4b2a63'; c.fill(wing); fill(c, b, INK); fill(c, 'M-11.6 -19.5 L-7 -14 L-11 -11Z M11.6 -19.5 L7 -14 L11 -11Z', '#f08fa5'); eyes(c, 0, -5, 5.4, 4.8, cross, 1.8); fangs(c, 0, 5, open); if (pink) { oval(c, -9, 3, 2.6, 1.7, '#f08fa5'); oval(c, 9, 3, 2.6, 1.7, '#f08fa5'); } at.push(null, [6, 5]);
  } else if (kind === 'granny') {
    const b = 'M-23 2 Q-23 -30 -8 -34 H8 Q23 -30 23 2Z', bun = 'M-8 -58 Q-9 -70 0 -70 Q9 -70 8 -58Z', hair = 'M-15 -42 Q-19 -60 0 -61 Q19 -60 15 -42Z'; c.translate(0, bob * .6); rim(c, b, edge); rim(c, bun, edge); rim(c, hair, edge); fill(c, b, INK); fill(c, 'M-21.5 -10 Q-19 -30 -8 -34 H8 Q19 -30 21.5 -10 L16 -14 L11 -7 L5.5 -13 L0 -6 L-5.5 -13 L-11 -7 L-16 -14Z', '#ff7fa8'); fill(c, bun, '#fff'); fill(c, hair, '#fff'); line(c, [[-7, -60], [7, -60]], 2.4, '#ff7fa8');
    fill(c, 'M-12 -46 Q-12 -29 0 -28 Q12 -29 12 -46 Q6 -52 0 -48 Q-6 -52 -12 -46Z', skin(pink)); for (const k of [-1, 1]) { oval(c, k * 5.6, -42, 5.4, 5.4, INK); oval(c, k * 5.6, -42, 4, 4, '#fff'); oval(c, k * 5.6 + 1.2, -41.6, 1.8, 2, cross > .75 ? RED : INK); } if (cross > .4) brows(c, 0, -49, 5.6, 3.4, cross); fangs(c, 0, -33.6, open); fill(c, 'M-20 -8 H-6 L-4 4 H-22Z', GOLD); c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.arc(-13, -8, 5, Math.PI, 0); c.stroke(); at.push([15, -12], [4, -32]);
  } else if (kind === 'baron') {
    const b = 'M-37 2 Q-42 -36 -20 -48 L-26 -62 L-9 -54 H9 L26 -62 L20 -48 Q42 -36 37 2Z'; c.translate(0, bob * .5); rim(c, b, edge); fill(c, b, INK); fill(c, 'M-23 2 Q-26 -32 -6 -46 H6 Q26 -32 23 2Z', BONE); fill(c, 'M-22.5 -58 L-9 -51 L-4 -42 L-14 -45Z M22.5 -58 L9 -51 L4 -42 L14 -45Z', RED); for (const k of [-30, -20, -10]) oval(c, 0, k + 2, 1.8, 1.8, INK); fill(c, 'M-30 -30 H-22 L-26 -18Z', '#4a97dc'); oval(c, -26, -16, 4.2, 4.2, GOLD);
    fill(c, 'M-17 -64 Q-18 -46 0 -45 Q18 -46 17 -64 Q16 -82 0 -82 Q-16 -82 -17 -64Z', skin(pink)); fill(c, 'M-17 -66 L-23 -72 L-15 -73Z M17 -66 L23 -72 L15 -73Z', skin(pink)); fill(c, 'M-17.4 -68 Q-14 -76 -10 -77 Q0 -73 10 -77 Q14 -76 17.4 -68 Q18 -86 0 -86 Q-18 -86 -17.4 -68Z', INK); eyes(c, 0, -65, 6, 3.6, cross); c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.arc(6, -65, 6.2, 0, TAU); c.stroke(); line(c, [[11, -61], [14, -48]], 1.2, GOLD); brows(c, 0, -71.4, 6.4, 4, .3 + cross * .7); fangs(c, 0, -53, open); fill(c, 'M0 -58 Q-8 -61 -15 -55 L-19 -60 Q-16 -50 -7 -51.5 Q-2 -52 0 -55 Q2 -52 7 -51.5 Q16 -50 19 -60 L15 -55 Q8 -61 0 -58Z', '#8a3a1c'); at.push([22, -20], [5, -51]);
  } else {
    const hair = 'M-17 -44 Q-21 -88 0 -89 Q21 -88 17 -44 L23 -14 Q12 -20 11 -40 H-11 Q-12 -20 -23 -14Z', b = 'M-21 2 L-9 -32 Q-11 -40 -14 -46 L0 -42 L14 -46 Q11 -40 9 -32 L21 2Z'; c.translate(0, bob * .6); rim(c, hair, edge); rim(c, b, edge); fill(c, hair, '#f3f4ff'); fill(c, b, INK); fill(c, 'M-11 -43 L0 -39 L11 -43 L7 -33 L0 -24 L-7 -33Z', RED); oval(c, 0, -33, 3, 3.6, GOLD);
    fill(c, 'M-11.5 -66 Q-12 -50 0 -46 Q12 -50 11.5 -66 Q9 -78 0 -78 Q-9 -78 -11.5 -66Z', skin(pink)); fill(c, 'M-13 -60 Q-12 -80 2 -80 Q13 -79 13 -60 Q9 -72 1 -74 Q-8 -72 -13 -60Z', '#cfd3f4'); eyes(c, 0, -63, 5, 3.4, cross); for (const k of [-1, 1]) line(c, [[k * 2, -66.4], [k * 8.6, -67.6]], 2.4, INK); if (cross > .3) brows(c, 0, -71, 5, 3, cross); fill(c, 'M-4 -54 Q0 -56.5 4 -54 Q0 -49 -4 -54Z', DEEP); if (open) fill(c, 'M-2.6 -53 L-.8 -53 L-1.7 -49.6Z M2.6 -53 L.8 -53 L1.7 -49.6Z', '#fff'); at.push([13, -20], [4, -52]);
  }
  /* hands: drumming on the counter, dancing, or holding the glass */
  const [arm, mouth] = at; if (drink >= 0) { const [mx, my] = mouth, lift = clamp(drink * 6) * (1 - clamp((drink - .85) * 6)); glass(c, mx + 13 + lift * 5, my + 22 - lift * 9, drink < .7, -lift * 1.05 - drink * .25, .86, false); if (arm) oval(c, mx + 11 + lift * 2, my + 16 - lift * 8, 4.6, 4, skin(pink)); }
  else if (arm) for (const k of [-1, 1]) { const up = o.dance ? 1 : cross > .7 ? .75 + Math.sin(t * 16 + k) * .25 : 0, hy = up * -58 - 4, hx = k * (arm[0] + 1 + up * 13); if (up) { line(c, [[k * arm[0] * .8, -30], [hx, hy + 3]], 7.5, INK); } oval(c, hx, up ? hy : -8 + Math.min(0, Math.sin(t * 9 + k * 1.4)) * 3 * (.4 + near), 5, 4.2, PALE); }
  c.restore();
  if (o.mist) for (let i = 0; i < 6; i++) { const a = t * 1.3 + i * 1.05; oval(c, x + Math.sin(a) * 19, y - 12 - i * 13 + Math.cos(a * 1.3) * 3, 13 - i * .8, 6.5, 'rgba(255,255,255,.55)'); }
}
/* A thought bubble with a glass, for guests who have nearly run out of patience. */
export function cry(c, x, y, t) { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 20) * .12); fill(c, 'M-3 -17 H4 L2.4 -4 H-1.6Z', RED); oval(c, .3, 0, 2.8, 2.8, RED); c.restore(); }
export function littleBat(c, x, y, t, s = 1) { const f = Math.sin(t * 20) * 5; c.fillStyle = INK; c.beginPath(); c.moveTo(x, y - 3 * s); c.quadraticCurveTo(x - 8 * s, y - (8 + f) * s, x - 17 * s, y - (5 + f) * s); c.quadraticCurveTo(x - 11 * s, y + 2 * s, x, y + 7 * s); c.quadraticCurveTo(x + 11 * s, y + 2 * s, x + 17 * s, y - (5 + f) * s); c.quadraticCurveTo(x + 8 * s, y - (8 + f) * s, x, y - 3 * s); c.fill(); oval(c, x, y, 5 * s, 6 * s, INK); c.beginPath(); c.moveTo(x - 5 * s, y - 2 * s); c.lineTo(x - 5 * s, y - 10 * s); c.lineTo(x, y - 5 * s); c.lineTo(x + 5 * s, y - 10 * s); c.lineTo(x + 5 * s, y - 2 * s); c.fill(); }

/* ---------- Slim, the waiter ---------- */
const bone = (c, pts, w = 4.6) => { line(c, pts, w + 3.6, INK); for (const p of [pts[0], pts.at(-1)]) oval(c, ...p, w * .82 + 1.8, w * .82 + 1.8, INK); line(c, pts, w, BONE); for (const p of [pts[0], pts.at(-1)]) oval(c, ...p, w * .82, w * .82, BONE); };
export function skull(c, x, y, a = 0, mood = 'smile', s = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.lineJoin = c.lineCap = 'round'; const d = 'M-18 -8 Q-18 -26 1 -26 Q18 -26 18 -9 Q18 -1 12 2 L11 11 Q0 15 -11 11 L-12 2 Q-18 0 -18 -8Z'; rim(c, d, INK, 3.6); fill(c, d, BONE);
  const wide = mood === 'oh'; oval(c, -8.5, -7, wide ? 6 : 5.2, wide ? 7 : 6, INK); oval(c, 6, -7, wide ? 6 : 5.2, wide ? 7 : 6, INK); oval(c, -10, -7.6, 1.8, 2.1, '#fff'); oval(c, 4.4, -7.6, 1.8, 2.1, '#fff'); fill(c, 'M-2.8 2 L-1 -2.4 L.8 2Z', INK);
  if (wide) oval(c, -1, 7.6, 4.6, 3.6, INK); else { line(c, [[-8.6, 5.4], [-5, 7.4], [-1, 8], [3, 7.4], [7, 5.4]], 1.8, INK); for (const k of [-4.6, -1, 2.6]) line(c, [[k, 5.6], [k, 10]], 1.4, INK); } c.restore();
}
/* pose: stand, pour, slide, catch, cheer, run; k: 0..1 into it */
export function slim(c, x, y, pose, k, t, hat) {
  c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; const b = pose === 'cheer' ? -Math.abs(Math.sin(t * 9)) * 6 : pose === 'run' ? 0 : Math.sin(t * 4) * .9, lean = pose === 'slide' ? -.14 * (1 - k) : pose === 'catch' ? -.09 * (1 - k) : pose === 'pour' ? .08 : 0;
  const st = pose === 'run' ? 1 : 0, hipY = -36 + b * .4; for (const [s, fx] of [[1, 8], [-1, -8]]) { const kx = s * 6 - (st ? 7 : 1), foot = fx + (st ? -s * 3 : 0), fy = st && s < 0 ? -8 : -3; bone(c, [[s * 4, hipY], [kx, -19 + fy * .3], [foot, fy]]); const shoe = `M${foot - 12} ${fy + 3} Q${foot - 12} ${fy - 4} ${foot - 3} ${fy - 4} H${foot + 4} V${fy + 3}Z`; rim(c, shoe, INK, 2); fill(c, shoe, INK); }
  c.translate(0, b); c.rotate(lean); const R = (pts) => bone(c, pts, 4.2);
  const right = { stand: [[10, -62], [18, -51], [11, -41]], pour: [[10, -62], [20, -54], [29, -47]], slide: [[10, -62], [19, -56], [17, -45]], catch: [[10, -62], [18, -52], [11, -42]], cheer: [[10, -62], [21, -68], [23, -85]], run: [[10, -62], [20, -66], [18, -80]] }[pose];
  R(right);
  /* ribs */ bone(c, [[0, -62], [0, -38]], 4); for (const [ry, w] of [[-60, 10.5], [-53, 10], [-46, 8.2]]) { line(c, [[-w, ry + 2], [0, ry], [w, ry + 2]], 7.4, INK); } for (const [ry, w] of [[-60, 10.5], [-53, 10], [-46, 8.2]]) line(c, [[-w, ry + 2], [0, ry], [w, ry + 2]], 4, BONE);
  const apron = 'M-11 -41 H11 L13 -20 H-13Z'; rim(c, apron, INK, 3); fill(c, apron, INK); fill(c, 'M-11.6 -39.6 H11.6 L11.9 -36.6 H-11.9Z', RED); box(c, -6, -33, 12, 7, 2, '#4b2a63');
  const left = { stand: [[-10, -62], [-18, -52], [-13, -42]], pour: [[-10, -62], [-13, -50], [4, -49]], slide: [[-10, -62], [-22, -56], [-37 + k * 12, -47]], catch: [[-10, -62], [-19, -50], [-32 + k * 12, -46]], cheer: [[-10, -62], [-21, -68], [-23, -85]], run: [[-10, -62], [-21, -56], [-26, -64]] }[pose];
  R(left); if (pose === 'catch') glass(c, -32 + k * 14, -44 + k * 3, false, .3, .85); if (pose === 'stand') { const cl = 'M-19 -45 L-9 -45 L-7 -26 L-19 -28Z'; rim(c, cl, INK, 2.6); fill(c, cl, '#fff'); fill(c, 'M-18.8 -33 L-7.7 -31.4 L-7.4 -28.6 L-18.9 -30.2Z', RED); }
  fill(c, 'M0 -64 L-9 -69 V-59Z M0 -64 L9 -69 V-59Z', INK); fill(c, 'M0 -64 L-8 -68 V-60Z M0 -64 L8 -68 V-60Z', RED); skull(c, 0, -81, pose === 'cheer' ? Math.sin(t * 9) * .15 : lean * -.6 + Math.sin(t * 2) * .03, 'smile', .92); if (hat) { c.translate(0, -104); fill(c, 'M-9 0 L2 -20 L11 0Z', RED); oval(c, 2, -20, 3.4, 3.4, BONE); }
  c.restore();
}
/* Slim falls to pieces: k seconds since it happened. */
export function heap(c, x, y, k) {
  c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; const f = clamp(k * 2.6), g = f * f, B = (x0, y0, a0, x1, y1, a1, len) => { c.save(); c.translate(x0 + (x1 - x0) * f, y0 + (y1 - y0) * g); c.rotate(a0 + (a1 - a0) * f); bone(c, [[-len, 0], [len, 0]], 4.2); c.restore(); };
  B(-5, -20, 1.5, -18, -4, .1, 11); B(5, -20, 1.5, 17, -4, -.15, 11); B(-14, -52, 1, -8, -10, .5, 9); B(14, -52, 2, 9, -10, -.5, 9); B(0, -58, 0, -2, -15, .15, 11); B(0, -48, 0, 4, -20, -.2, 9);
  c.save(); c.translate(0, -40 + g * 28); c.rotate(f * .3); fill(c, 'M-11 0 H11 L13 14 H-13Z', INK); fill(c, 'M-11.6 1 H11.6 L11.9 4 H-11.9Z', RED); c.restore();
  const bounce = f < 1 ? g : 1 - Math.abs(Math.sin(clamp((k - .385) * 3.2, 0, 1) * Math.PI)) * .28; skull(c, -2, -81 + bounce * 45, f * -.22, 'oh', .92); c.restore();
}

/* ---------- The tomato tap ---------- */
export function tomato(c, x, y, pour) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; box(c, -15, -16, 32, 16, 3, INK); box(c, -19, -20, 40, 6, 3, INK); const s = pour ? 1 + Math.sin(pour * 40) * .03 : 1; c.save(); c.translate(1, -20); c.scale(2 - s, s); const b = 'M0 -46 Q14 -53 24 -42 Q33 -28 23 -9 Q14 1 0 0 Q-14 1 -23 -9 Q-33 -28 -24 -42 Q-14 -53 0 -46Z'; rim(c, b, INK, 3); fill(c, b, RED); fill(c, 'M10 -1 Q26 -14 22 -36 Q26 -38 25.6 -40 Q33 -26 23 -9 Q17 -2 10 -1Z', DEEP); fill(c, 'M-20 -36 Q-15 -43 -8 -42 Q-15 -38 -17 -28 Q-21 -29 -20 -36Z', '#ff8f86'); const l = 'M1 -46 L-14 -45 L-6 -50 L-13 -59 L-1 -53 L3 -64 L7 -62 L5 -53 L16 -57 L9 -49 L17 -43Z'; rim(c, l, INK, 2.6); fill(c, l, '#5fc043'); c.restore();
  box(c, -33, -41, 14, 7, 2, INK); box(c, -36, -41, 7, 14, 2, INK); box(c, -32, -39.6, 12, 4.2, 1, GOLD); box(c, -34.6, -39.6, 4.2, 11, 1, GOLD); c.save(); c.translate(-25, -41); c.rotate(pour ? -.9 : 0); box(c, -2.4, -13, 5, 13, 2, INK); oval(c, 0, -14, 4.6, 4.6, INK); oval(c, 0, -14, 3, 3, BONE); c.restore();
  if (pour) { c.fillStyle = RED; c.fillRect(-34.3, -28, 3.6, 12); glass(c, -32, 0, true, 0, .8); } c.restore();
}

/* ---------- The room. Unit sizes: a lane is 140 high, the counter top is at 98. ---------- */
export const TOPY = 98, FLOOR = 131;
export function lane(c, place, i, y, l, r, end, right, last) {
  const L = LOOKS[place], w = r - l; c.save(); c.translate(0, y);
  if (place === 'crypt') { for (let x = l + 74, k = i; x < r - 96; x += 66, k++) { fill2(c, `M${x} 98 V34 Q${x} 12 ${x + 24} 12 Q${x + 48} 12 ${x + 48} 34 V98Z`, L.dark); const m = x + 24; if (k % 3 === 0) { c.globalAlpha = .9; oval(c, m, 62, 11, 11, L.lite); c.fillStyle = L.lite; c.fillRect(m - 6, 68, 12, 10); oval(c, m - 4, 62, 3, 3.4, L.dark); oval(c, m + 4, 62, 3, 3.4, L.dark); c.globalAlpha = 1; } else if (k % 3 === 1) { for (const [d, h] of [[-11, 30], [0, 42], [11, 24]]) { box(c, m + d - 3.5, 98 - h, 7, h, 1, L.lite); fill2(c, `M${m + d} ${84 - h} q5 7 0 11 q-5 -4 0 -11Z`, GOLD); } } else { fill2(c, `M${m - 15} 98 V60 L${m - 9} 48 H${m + 9} L${m + 15} 60 V98Z`, L.lite); c.fillStyle = L.dark; c.fillRect(m - 2, 58, 4, 26); c.fillRect(m - 8, 65, 16, 4); } } }
  if (place === 'ship') { c.fillStyle = L.dark; for (const h of [18, 46, 74]) c.fillRect(l, h, w, 2.5); for (let x = l + 84, k = i; x < r - 90; x += 92, k++) { oval(c, x + 14, 48, 24, 24, L.dark); oval(c, x + 14, 48, 18, 18, '#173f73'); if (k % 2) { oval(c, x + 19, 43, 6, 6, BONE); } else { oval(c, x + 8, 42, 1.4, 1.4, BONE); oval(c, x + 20, 38, 1.8, 1.8, BONE); } for (let a = 0; a < 6; a++) oval(c, x + 14 + Math.cos(a * 1.05) * 21, 48 + Math.sin(a * 1.05) * 21, 1.6, 1.6, L.lite); } }
  if (place === 'train') { c.fillStyle = L.dark; c.fillRect(l, 84, w, 14); c.fillRect(l, 6, w, 3); }
  /* counter */
  c.fillStyle = L.floor; c.fillRect(l, 126, w, 14.5); c.fillStyle = L.floor; c.fillRect(end, 98 + 28, r - end, 14);
  c.fillStyle = L.front; c.beginPath(); c.roundRect(l - 8, TOPY + 4, end - l + 4, 30, [0, 0, 6, 0]); c.fill(); for (let x = l + 12; x < end - 24; x += 38) box(c, x, TOPY + 13, 28, 15, 3, L.trim); c.fillStyle = INK; c.beginPath(); c.roundRect(l - 8, TOPY - 1, end - l + 14, 11, [0, 5, 5, 0]); c.fill(); c.fillStyle = BONE; c.beginPath(); c.roundRect(l - 8, TOPY, end - l + 13, 6, [0, 3, 3, 0]); c.fill();
  c.restore();
}
const fill2 = (c, d, col) => { c.fillStyle = col; c.fill(new Path2D(d)); };
export function door(c, x, y, place) { const L = LOOKS[place]; c.save(); c.translate(x, y); fill2(c, 'M-60 98 V28 Q-60 6 14 6 Q36 6 36 32 V98Z', L.floor); fill2(c, 'M-60 98 V30 Q-60 12 12 12 Q29 12 29 34 V98Z', INK); c.restore(); }
/* Hills going past the windows of the train */
export function windows(c, y, l, r, t, i) { for (let x = l + 56; x < r - 30; x += 76) { c.save(); c.beginPath(); c.roundRect(x, 17 + y, 62, 56, 12); c.clip(); c.fillStyle = '#26356e'; c.fillRect(x, y + 17, 62, 56); oval(c, r - 60, y + 36, 9, 9, BONE); c.fillStyle = '#16204b'; c.beginPath(); c.moveTo(x, y + 80); for (let k = 0; k <= 62; k += 6) c.lineTo(x + k, y + 60 + Math.sin((x + k - t * 40) * .045 + i) * 6 + Math.sin((x + k - t * 40) * .021) * 7); c.lineTo(x + 62, y + 80); c.fill(); const p = ((t * 260 + i * 90) % 420); c.fillStyle = INK; c.fillRect(l + p - 20, y + 17, 4, 60); c.restore(); } }
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/* On the roof the sky follows the clock: d goes from night at 0 to sunrise at 1. */
export const dawn = d => d < .5 ? mix('#5b68cf', '#c58be0', d * 2) : mix('#c58be0', '#ffb074', d * 2 - 1);
export function skyline(c, y, l, r, i, d) { const col = mix(dawn(d), '#3b2470', .3); c.fillStyle = col; for (let x = l + 40 + i * 13 % 30, k = i * 5; x < r - 20; k++) { const w = 22 + k * 17 % 26, h = 24 + k * 29 % 46; c.fillStyle = col; c.fillRect(x, y + 98 - h, w, h); if (k % 3 === 0) { c.beginPath(); c.moveTo(x - 3, y + 98 - h); c.lineTo(x + w / 2, y + 80 - h); c.lineTo(x + w + 3, y + 98 - h); c.fill(); } else if (k % 3 === 1) c.fillRect(x + w - 9, y + 88 - h, 6, 12); c.fillStyle = d < .75 ? '#ffe08a' : '#ffd9b0'; if (h > 34) { c.fillRect(x + 6, y + 106 - h, 5, 7); if (k % 2) c.fillRect(x + w - 11, y + 118 - h, 5, 7); } x += w + 3; } }
