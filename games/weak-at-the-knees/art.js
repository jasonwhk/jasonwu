/* Everything that is drawn: the birds, the hippo, the gnats and the places they live in. */
export const C = { ink: '#16324a', deep: '#0b3b46', white: '#fff', pink: '#ff4f87', rose: '#ff86ab', wine: '#c81e5c', grey: '#93a3b8', mist: '#b9c5d4', slate: '#64758c', blue: '#1769ff', sky: '#5fb2ff', orange: '#ff8a1f', yellow: '#ffd23e', lagoon: '#7fded0', shallow: '#a9efe0', salt: '#fff2e8', hippo: '#7a5c99', belly: '#c79ac9' };
const TAU = Math.PI * 2, mixCache = {};
/** Blend of two hex colours, t from 0 to 1. */
export function mix(a, b, t) { t = Math.round(Math.max(0, Math.min(1, t)) * 20) / 20; const k = a + b + t; if (mixCache[k]) return mixCache[k]; const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return mixCache[k] = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
export function words(g, text, x, y, size = 16, color = C.ink, align = 'left', big = false, weight = 700) { g.font = big ? `800 ${size}px "Sansita Swashed", Georgia, serif` : `${weight} ${size}px Sansita, "Trebuchet MS", sans-serif`; g.textAlign = align; g.fillStyle = color; g.fillText(text, x, y); }
export const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
export const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const line = (g, x1, y1, x2, y2, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
export function arrow(g, x1, y1, x2, y2, c, w = 5) { const a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1), h = Math.min(l, w * 3); if (l < 2) return; line(g, x1, y1, x2 - Math.cos(a) * h * .8, y2 - Math.sin(a) * h * .8, c, w); g.fillStyle = c; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - Math.cos(a - .45) * h * 1.15, y2 - Math.sin(a - .45) * h * 1.15); g.lineTo(x2 - Math.cos(a + .45) * h * 1.15, y2 - Math.sin(a + .45) * h * 1.15); g.fill(); }

/** A quark: up is a yellow triangle on its base, down a dark blue one on its tip. turn goes 0 (down) to 1 (up). */
export function quark(g, x, y, r, up, turn = up ? 1 : 0) {
  g.save(); g.translate(x, y); g.rotate((1 - turn) * Math.PI); g.fillStyle = mix('#24439a', C.yellow, turn); g.strokeStyle = C.white; g.lineWidth = r * .22; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .95, r * .68); g.lineTo(-r * .95, r * .68); g.closePath(); g.stroke(); g.fill(); g.restore();
}

/**
 * A flamingo with its feet (or its waterline, when it swims) at 0,0. About 118 tall at s = 1.
 * o: pink 0..1, face 1 or -1, swim, quarks [1,0,0] (1 is up), turns, tuck, bob, blink, surprise
 */
export function flamingo(g, x, y, s, o = {}) {
  const p = o.pink ?? 1, main = mix(C.grey, C.pink, p), dark = mix(C.slate, C.wine, p), light = mix('#d3dbe6', '#ffb3c9', p), leg = mix('#5c6b80', '#e0447a', p), bob = o.bob || 0;
  g.save(); g.translate(x, y); g.scale(s * (o.face || 1), s); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.swim) { g.fillStyle = 'rgba(11,59,70,.22)'; g.beginPath(); g.ellipse(4, 1, 36, 6, 0, 0, TAU); g.fill(); g.translate(0, 46); }
  else {
    g.strokeStyle = leg; g.lineWidth = 3.4; g.beginPath(); g.moveTo(5, -44); g.lineTo(3, -22); g.lineTo(5, 0); g.moveTo(5, 0); g.lineTo(-6, 0); g.stroke(); disc(g, 3, -22, 3.1, leg);
    g.beginPath(); if (o.tuck === false) { g.moveTo(-3, -44); g.lineTo(-7, -22); g.lineTo(-5, 0); g.lineTo(-16, 0); g.stroke(); disc(g, -7, -22, 3.1, leg); } else { g.moveTo(-1, -44); g.lineTo(-14, -31); g.lineTo(2, -25); g.stroke(); disc(g, -14, -31, 3.1, leg); }
  }
  g.translate(0, bob);
  /* tail and body */
  g.fillStyle = dark; g.beginPath(); g.moveTo(20, -70); g.quadraticCurveTo(38, -72, 46, -60); g.quadraticCurveTo(38, -58, 40, -52); g.quadraticCurveTo(30, -50, 20, -50); g.fill();
  g.fillStyle = main; g.beginPath(); g.moveTo(-25, -62); g.bezierCurveTo(-24, -82, 14, -84, 34, -66); g.bezierCurveTo(30, -44, 8, -40, -6, -41); g.bezierCurveTo(-20, -42, -26, -50, -25, -62); g.fill();
  /* neck */
  g.strokeStyle = main; g.lineWidth = 9.5; g.beginPath(); g.moveTo(-18, -60); g.bezierCurveTo(-42, -72, -34, -90, -20, -95); g.bezierCurveTo(-4, -101, -5, -117, -18, -118); g.stroke();
  g.strokeStyle = light; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-31, -76); g.bezierCurveTo(-31, -86, -25, -92, -17, -95); g.stroke();
  /* head and beak */
  disc(g, -20, -116.5, 7.6, main);
  g.fillStyle = C.salt; g.beginPath(); g.moveTo(-22, -122); g.bezierCurveTo(-34, -122, -40, -112, -36, -105); g.lineTo(-29, -108); g.bezierCurveTo(-28, -110, -24, -110, -21, -110); g.fill();
  g.fillStyle = C.ink; g.beginPath(); g.moveTo(-37.6, -111); g.bezierCurveTo(-39, -105, -37, -99, -31, -97.5); g.bezierCurveTo(-30, -102, -30, -105, -28.4, -109.5); g.fill();
  if (o.blink) { g.strokeStyle = C.ink; g.lineWidth = 1.7; g.beginPath(); g.arc(-20.5, -117.5, 2.4, .2, 2.9); g.stroke(); } else { disc(g, -20.5, -118, o.surprise ? 4 : 3.1, C.white); disc(g, -21.3, -118, o.surprise ? 1.5 : 1.8, C.ink); }
  /* wing */
  if (!o.quarks) { g.fillStyle = dark; g.beginPath(); g.moveTo(-8, -66); g.bezierCurveTo(2, -74, 26, -72, 36, -61); g.bezierCurveTo(26, -58, 24, -52, 14, -51); g.bezierCurveTo(2, -50, -8, -56, -8, -66); g.fill(); g.strokeStyle = main; g.lineWidth = 1.8; g.beginPath(); g.moveTo(2, -64); g.quadraticCurveTo(14, -66, 26, -61); g.moveTo(4, -58); g.quadraticCurveTo(12, -59, 19, -56); g.stroke(); }
  g.restore();
  if (o.quarks) { const f = o.face || 1, spots = QUARKS; spots.forEach(([a, b], i) => quark(g, x + a * s * f, y + (b + (o.swim ? 46 : 0) + bob) * s, 7.6 * s, o.quarks[i], o.turns ? o.turns[i] : undefined)); }
  if (o.swim) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6 * s; g.lineCap = 'round'; g.beginPath(); g.ellipse(x + 4 * s, y + 1 * s, 34 * s, 6 * s, 0, .25, 2.9); g.stroke(); }
}
export const QUARKS = [[-12, -61], [4.5, -61], [21, -61]];

/** A small bird: kind 'e' (electron, blue, minus), 'p' (positron, orange, plus). a is the direction of flight. */
export function kingfisher(g, x, y, s, kind = 'e', t = 0, face = 1) {
  const c = kind === 'e' ? C.blue : C.orange, d = kind === 'e' ? '#0c3fb0' : '#c65500', flap = Math.sin(t * 24);
  g.save(); g.translate(x, y); g.scale(s * face, s);
  g.fillStyle = C.ink; g.beginPath(); g.moveTo(10, -4); g.lineTo(27, .5); g.lineTo(10, 3); g.fill();
  g.fillStyle = d; g.beginPath(); g.moveTo(-9, 1); g.lineTo(-22, 4); g.lineTo(-20, -3); g.fill();
  g.fillStyle = c; g.beginPath(); g.ellipse(-1, 2, 12, 8.5, -.15, 0, TAU); g.fill(); disc(g, 7, -2, 7.4, c);
  g.fillStyle = d; g.beginPath(); g.moveTo(-6, -1); g.quadraticCurveTo(-13, -18 * flap - 3, -1, -15 * flap - 3); g.quadraticCurveTo(6, -6 * flap, 4, 1); g.fill();
  disc(g, 9, -4, 2.3, C.white); disc(g, 9.6, -4, 1.3, C.ink); g.restore();
  g.save(); g.translate(x - 2 * s * face, y + 3 * s); g.strokeStyle = C.white; g.lineWidth = 2.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4 * s, 0); g.lineTo(4 * s, 0); if (kind === 'p') { g.moveTo(0, -4 * s); g.lineTo(0, 4 * s); } g.stroke(); g.restore();
}
/** A gnat (neutrino). anti draws the dark one. */
export function gnat(g, x, y, s, t = 0, anti = false, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(s, s); const f = Math.sin(t * 40) * .3, body = anti ? '#7a4be0' : C.white, edge = anti ? C.white : '#3a2c63';
  g.fillStyle = anti ? 'rgba(190,165,255,.6)' : 'rgba(255,255,255,.75)'; g.strokeStyle = edge; g.lineWidth = .9;
  for (const d of [-1, 1]) { g.save(); g.rotate(d * (.75 + f)); g.beginPath(); g.ellipse(0, -9, 3.6, 8, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 3, 3.4, 7, 0, 0, TAU); g.fill(); g.stroke(); disc(g, 0, -4.4, 3.4, body); g.beginPath(); g.arc(0, -4.4, 3.4, 0, TAU); g.stroke(); disc(g, -1.3, -4.8, .9, edge); disc(g, 1.3, -4.8, .9, edge); g.restore();
}
/** The heavy messenger (W), a hippo that pops out of the water. */
export function hippo(g, x, y, s, t = 0, label = 'W') {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(11,59,70,.25)'; g.beginPath(); g.ellipse(0, 26, 44, 8, 0, 0, TAU); g.fill();
  g.fillStyle = C.hippo; g.beginPath(); g.moveTo(-38, 26); g.bezierCurveTo(-46, -30, 46, -30, 38, 26); g.fill();
  disc(g, -22, -17, 7, C.hippo); disc(g, 22, -17, 7, C.hippo); disc(g, -22, -17, 3.4, C.belly); disc(g, 22, -17, 3.4, C.belly);
  disc(g, -12, -9, 5.4, C.white); disc(g, 12, -9, 5.4, C.white); disc(g, -11, -9, 2.8, C.ink); disc(g, 11, -9, 2.8, C.ink);
  g.fillStyle = C.belly; g.beginPath(); g.ellipse(0, 11, 30, 14.5, 0, 0, TAU); g.fill(); disc(g, -11, 4, 3, C.hippo); disc(g, 11, 4, 3, C.hippo);
  g.fillStyle = C.white; g.fillRect(-12, 17, 6, 6); g.fillRect(6, 17, 6, 6); if (label) words(g, label, 0, 16, 13, '#4a2f69', 'center'); g.restore();
}
export function splash(g, x, y, r, a) { g.save(); g.globalAlpha = a; g.fillStyle = C.white; for (let i = 0; i < 11; i++) { const k = i / 11 * Math.PI + .14, q = r * (.75 + .3 * ((i * 7) % 5) / 5); g.beginPath(); g.ellipse(x - Math.cos(k) * q, y - Math.sin(k) * q, 3, 7, Math.PI / 2 - k + Math.PI, 0, TAU); g.fill(); } g.restore(); }
export function burst(g, x, y, r, c, n = 12, turn = 0) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = turn + i / n * Math.PI, q = i % 2 ? r * .55 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }

/* ---------- Places. Each is painted once into a still picture; x0,y0,x1,y1 is the visible part, the stage itself is 0..360 by 0..400. ---------- */
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function ripples(g, x0, x1, y0, y1, c, n, seed) { const r = rnd(seed); g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const v = r(), y = y0 + (y1 - y0) * v, w = 8 + 26 * v * r() + 6, x = x0 + r() * (x1 - x0); g.lineWidth = 1 + 1.4 * v; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3 * v, x + w, y); g.stroke(); } }
function hills(g, x0, x1, y, h, c, seed) { const r = rnd(seed); g.fillStyle = c; g.beginPath(); g.moveTo(x0 - 5, y); let x = x0 - 40; g.lineTo(x, y - h * .5); while (x < x1 + 40) { const w = 60 + r() * 80; g.quadraticCurveTo(x + w / 2, y - h * (.5 + r()), x + w, y - h * (.25 + r() * .3)); x += w; } g.lineTo(x1 + 60, y); g.fill(); }
function reeds(g, x, y, n, c, seed, s = 1) { const r = rnd(seed); for (let i = 0; i < n; i++) { const a = x + (r() - .5) * 44 * s, h = (46 + r() * 50) * s, b = (r() - .4) * 24 * s; g.strokeStyle = c; g.lineWidth = 3 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(a, y - h * .6, a + b, y - h); g.stroke(); if (i % 3 === 0) { g.save(); g.translate(a + b, y - h); g.rotate(b / 60); g.fillStyle = '#7a3b2e'; g.beginPath(); g.ellipse(0, 0, 4 * s, 11 * s, 0, 0, TAU); g.fill(); g.restore(); } } }
export function place(g, kind, x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0, fill = (stops, a = y0, b = y1) => { const q = g.createLinearGradient(0, a, 0, b); stops.forEach(([p, c]) => q.addColorStop(p, c)); return q; };
  if (kind === 'day' || kind === 'dusk') {
    const day = kind === 'day', hz = 128; g.fillStyle = day ? fill([[0, '#ffd9b8'], [1, '#fff3d6']], y0, hz) : fill([[0, '#5a3aa0'], [.6, '#f0619a'], [1, '#ffb45e']], y0, hz); g.fillRect(x0, y0, w, hz - y0 + 1);
    disc(g, 286, day ? 52 : 96, day ? 25 : 31, day ? '#ff8f6b' : '#ffe58a'); hills(g, x0, x1, hz, 44, day ? '#f3a9b0' : '#7b3f9c', 7); hills(g, x0, x1, hz, 24, day ? '#c98fc0' : '#53297f', 31);
    g.fillStyle = day ? fill([[0, '#c9f6e6'], [.25, C.lagoon], [1, '#2fb6b4']], hz, y1) : fill([[0, '#ffb48f'], [.2, '#d873b0'], [1, '#53329b']], hz, y1); g.fillRect(x0, hz, w, y1 - hz);
    if (!day) for (let i = 0; i < 9; i++) { g.globalAlpha = .5; box(g, 286 - 26 + i * 2 - (i % 2) * 7, hz + 5 + i * 8, 52 - i * 4, 3, 1.5, '#ffe58a'); } g.globalAlpha = 1;
    ripples(g, x0, x1, hz + 8, y1, day ? 'rgba(255,255,255,.6)' : 'rgba(255,220,240,.35)', Math.round(w / 5.5), 5);
    /* a far flock */
    const r = rnd(12); for (let i = 0; i < Math.round(w / 9); i++) { const x = x0 + r() * w, y = hz + 3 + r() * 9; g.fillStyle = day ? (r() < .75 ? C.pink : C.grey) : '#3d1f63'; g.beginPath(); g.ellipse(x, y - 6, 3.6, 2.2, 0, 0, TAU); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1, y - 5); g.lineTo(x + 1, y); g.moveTo(x - 3, y - 7); g.quadraticCurveTo(x - 6, y - 11, x - 3, y - 13); g.stroke(); }
    reeds(g, x0 + 10, y1 + 6, 12, day ? '#12806f' : '#2b155c', 3, 1.05); reeds(g, x1 - 8, y1 + 6, 10, day ? '#0f6d63' : '#241150', 9, .9);
  } else if (kind === 'map') { g.fillStyle = fill([[0, '#6fd8cd'], [1, '#2fb0b4']]); g.fillRect(x0, y0, w, h); ripples(g, x0, x1, y0, y1, 'rgba(255,255,255,.4)', Math.round(w * h / 1500), 21); }
  else if (kind === 'deep') { g.fillStyle = fill([[0, '#2a2358'], [1, '#120d30']]); g.fillRect(x0, y0, w, h); const r = rnd(77); for (let i = 0; i < w * h / 1500; i++) { g.fillStyle = r() < .5 ? '#342b69' : '#211a49'; g.beginPath(); g.ellipse(x0 + r() * w, y0 + r() * h, 5 + r() * 16, 3 + r() * 7, r() * 3, 0, TAU); g.fill(); } }
  else if (kind === 'sun') { const q = g.createRadialGradient(180, 200, 20, 180, 200, Math.hypot(w, h) * .55); q.addColorStop(0, '#fff3a0'); q.addColorStop(.45, '#ffc02e'); q.addColorStop(1, '#ff6a1a'); g.fillStyle = q; g.fillRect(x0, y0, w, h); const r = rnd(5); g.lineCap = 'round'; for (let i = 0; i < w * h / 1100; i++) { const x = x0 + r() * w, y = y0 + r() * h, a = Math.atan2(y - 200, x - 180) + 1.2; g.strokeStyle = r() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(255,90,20,.2)'; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12, x + Math.cos(a + .7) * 24, y + Math.sin(a + .7) * 24); g.stroke(); } }
}
