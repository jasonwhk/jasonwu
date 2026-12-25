// Draws the drive: a camera behind the car, and the road ahead in 4 m pieces from far to near.
import { SEG, HALF, LANES, middle, segAt, seaOn } from './engine.js';
import { PLACES } from './places.js';
import { SPRITES, INK, CREAM, BERRY, poly, oval, box, line, car, cake, tier } from './art.js';
const FAR = 104, BACK = 9.6, HIGH = 6.5, REACH = FAR * SEG, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };

export function makeView(canvas, calm) {
  const c = canvas.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1, f = 400, hz = 200, pan = 0, tilt = 0, shift = 0, nose = 0, from = 0, to = 0, moodT = 1, mood, clock = 0, shake = 0, bits = [], blobs = [], jump = 0, sprites = new Map(), queue = [], paint = new Map(), lastPlace = -1, lastArm = 0;
  const flakes = Array.from({ length: 90 }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()]), glints = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random()]);
  /* ---------- colours that fade into the distance ---------- */
  const shade = (col, n) => { if (!n) return col; const k = col + n; let v = paint.get(k); if (!v) paint.set(k, v = mix(col, mood.haze, n / 12)); return v; };
  const fogAt = z => Math.min(12, Math.round(12 * Math.pow(clamp((z - 25) / (REACH - 25), 0, 1), 1.15)));
  function setMood() { const A = PLACES[from], B = PLACES[to], t = moodT, m = (a, b) => t >= 1 ? b : mix(a, b, t); mood = { sky: [m(A.sky[0], B.sky[0]), m(A.sky[1], B.sky[1])], haze: m(A.haze, B.haze), sea: [m(A.sea[0], B.sea[0]), m(A.sea[1], B.sea[1])], hills: [m(A.hills[0], B.hills[0]), m(A.hills[1], B.hills[1])], sun: [A.sun[0] + (B.sun[0] - A.sun[0]) * t, A.sun[1] + (B.sun[1] - A.sun[1]) * t, m(A.sun[2], B.sun[2])] }; paint.clear(); }
  /* ---------- pictures kept at four sizes, the far ones hazier ---------- */
  const STEPS = [[10, 0], [30, .06], [75, .2], [170, .5]];
  function sprite(name, kind, P, level) {
    const def = SPRITES[name], key = name + kind + level + P.id; let s = sprites.get(key); if (s) return s;
    const [z, fog] = STEPS[level], k = Math.min(f * dpr / z, 900 / def.h, 1100 / def.w), cv = document.createElement('canvas'), pad = 2;
    cv.width = Math.ceil(def.w * k) + pad * 2; cv.height = Math.ceil((def.h + .3) * k) + pad * 2; const q = cv.getContext('2d'); q.setTransform(k, 0, 0, k, cv.width / 2, pad + def.h * k); def.draw(q, kind, P);
    if (fog) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = fog; q.fillStyle = P.haze; q.fillRect(0, 0, cv.width, cv.height); }
    sprites.set(key, s = { cv, k, ox: cv.width / 2, oy: pad + def.h * k }); return s;
  }
  function warm(p) { const P = PLACES[p]; for (const [name] of [...P.near, ...(P.sea2 || []), ['arrow'], ['warn'], ['bush']]) for (const kind of [0, 1, 2, 3]) for (const l of [3, 2, 1, 0]) queue.push([name, kind, P, l]); for (const name of ['small', 'camper', 'bus', P.snow ? 'plough' : 'hay', 'scooter', 'oranges']) for (let k = 0; k < 5; k++) for (const l of [3, 2, 1, 0]) queue.push([name, k, P, l]); }
  function stamp(name, kind, P, x, y, s, z, flip, fade = 1) {
    const def = SPRITES[name]; if (x + def.w * s < 0 || x - def.w * s > W || s <= 0) return;
    const p = sprite(name, kind, P, z < 30 ? 0 : z < 75 ? 1 : z < 170 ? 2 : 3), k = s / p.k; if (fade < 1) c.globalAlpha = fade;
    if (flip) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(p.cv, -p.ox * k, -p.oy * k, p.cv.width * k, p.cv.height * k); c.restore(); } else c.drawImage(p.cv, x - p.ox * k, y - p.oy * k, p.cv.width * k, p.cv.height * k);
    c.globalAlpha = 1;
  }
  /* ---------- the land across the road, from far left to far right ---------- */
  function across(s) {
    if (s.X) return s.X;
    const X = [], d = s.d, L = s.L, R = s.R;
    if (L.length) X.push([-d - HALF - L[L.length - 1][0], L[L.length - 1][1], L[L.length - 1][2]]);
    for (let i = L.length - 2; i >= 0; i--) X.push([-d - HALF - L[i][0], L[i][1], L[i][2]]);
    if (s.apart && d > HALF + .05) { const gap = d - HALF, hump = Math.min(7, gap * .2); X.push([-d - HALF, 0, 'road'], [-d + HALF, 0, 'ground'], [0, hump, 'ground2'], [d - HALF, 0, 'road'], [d + HALF, 0, 'x']); }
    else X.push([-d - HALF, 0, 'road'], [d + HALF, 0, 'x']);
    for (const [x, h, col] of R) { X[X.length - 1][2] = col; X.push([d + HALF + x, h, 'x']); }
    s.kind = s.left + s.right + X.length + (s.p) + !!s.tunnel; return s.X = X;
  }
  function heightAt(s, x) { const X = across(s); for (let i = 1; i < X.length; i++) if (x <= X[i][0]) { const [a, h] = X[i - 1], [b, k] = X[i]; return x < a ? h : b === a ? k : h + (k - h) * (x - a) / (b - a); } return X[X.length - 1][1]; }
  function tone(s, col) {
    const P = PLACES[s.p], odd = Math.floor(s.i / 3) & 1;
    switch (col) { case 'road': return odd ? P.road1 : P.road2; case 'ground': return P.ground[0]; case 'ground2': return P.ground[1]; case 'verge': return P.verge; case 'wall': return P.wall; case 'dark': return P.dark || P.ground[1]; case 'foam': return s.i % 5 < 3 ? '#ffffff' : P.sea[1]; case 'row1': return P.rows[0]; case 'row2': return P.rows[1]; case 'row3': return P.rows[2]; default: return P.ground[0]; }
  }
  /* Four corners, far edge first. The far edge reaches a little further, so that no gap shows between two pieces. */
  const quad = (col, x0, y0, x1, y1, x2, y2, x3, y3) => {
    let dx = x0 - x3, dy = y0 - y3, l = .8 / Math.max(1, Math.abs(dx) + Math.abs(dy)); x0 += dx * l; y0 += dy * l; dx = x1 - x2; dy = y1 - y2; l = .8 / Math.max(1, Math.abs(dx) + Math.abs(dy)); x1 += dx * l; y1 += dy * l;
    c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill();
  };

  function backdrop(g, camY, pitch) {
    const sky = c.createLinearGradient(0, 0, 0, hz + pitch); sky.addColorStop(0, mood.sky[0]); sky.addColorStop(1, mood.sky[1]); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const y0 = hz + pitch, unit = Math.min(W, H * 1.1) / 400, [sx, sy, sun] = mood.sun, X = W * sx, Y = Math.max(y0 - hz * .9, y0 - hz * (1 - sy)), r = 25 * unit;
    c.globalAlpha = .16; for (const k of [2.5, 1.7]) oval(c, sun, X, Y, r * k); c.globalAlpha = 1; oval(c, sun, X, Y, r);
    c.fillStyle = mix(mood.sky[1], '#ffffff', .45); for (let i = 0; i < 5; i++) { const w = W + 260 * unit, x = ((i * 173 * unit + pan * .25 + clock * 2) % w + w) % w - 130 * unit, y = y0 * (.22 + .13 * ((i * 7) % 5)), k = unit * (.6 + (i * 3 % 4) * .18); c.beginPath(); c.roundRect(x - 46 * k, y, 92 * k, 13 * k, 7 * k); c.roundRect(x - 26 * k, y - 11 * k, 46 * k, 16 * k, 8 * k); c.roundRect(x - 64 * k, y + 8 * k, 74 * k, 9 * k, 5 * k); c.fill(); }
    /* far hills, lower where the sea is open */
    const P = PLACES[to], sea = seaOn(P.left), turn = 1400 * unit;
    for (const [k, col] of [[0, mood.hills[0]], [1, mood.hills[1]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, y0 + 2); for (let x = 0; x <= W + 8; x += 8) { const a = (x - pan * (.7 + k * .3)) / turn * Math.PI * 2, v = Math.sin(a * 2 + k * 2) + Math.sin(a * 5 + k) * .6 + Math.sin(a * 11 + 2 + k) * .22 + (P.snow ? Math.abs(Math.sin(a * 17)) * .7 : 0); c.lineTo(x, y0 - Math.max(0, (sea ? v * 13 - 4 - k * 7 : 26 + v * 13 - k * 13)) * unit * (P.snow ? 1.5 : 1)); } c.lineTo(W + 8, y0 + 2); c.closePath(); c.fill(); }
    const water = c.createLinearGradient(0, y0, 0, y0 + (H - y0) * .8); water.addColorStop(0, sea ? mix(mood.sea[1], mood.haze, .35) : mood.haze); water.addColorStop(.1, mood.sea[1]); water.addColorStop(1, mood.sea[0]); c.fillStyle = water; c.fillRect(0, y0, W, H - y0);
    if (sea) { c.fillStyle = mix(mood.sea[1], '#ffffff', .5); for (const [a, b, d] of glints) { const z = 40 + ((b * 900 - g.z) % 900 + 900) % 900, y = y0 + camY * f / z; if (y > H) continue; const w = W * 1.4, x = ((a * w - pan) % w + w) % w - W * .2, l = (6 + d * 14) * f / z; c.fillRect(x, y, Math.max(3, l), Math.max(1, .35 * f / z)); } }
  }
  /* A street of tall houses, drawn slice by slice so that the walls follow the bends. */
  const WALLS = ['#f2b48c', '#f7d58a', '#e98f79', '#f4e3c3', '#d9738a', '#a9cbb0', '#f0c06a'], SHUT = ['#2f7f78', '#3d6fa3', '#5f8f56', '#a8443a'];
  function house(s, a, b, fog, P) {
    const { n, first } = s.house, tall = 8 + (n * 5 % 4) * 1.5, x = HALF + 3.4 + s.d, wall = shade(WALLS[n % 7], fog), px = (e, X) => e.x + X * e.s, py = (e, h) => e.y - h * e.s;
    const roof = shade('#c8613f', fog); quad(roof, px(a, x - .3), py(a, tall), px(b, x - .3), py(b, tall), px(b, x + 5), py(b, tall + 2.4), px(a, x + 5), py(a, tall + 2.4));
    quad(wall, px(a, x), py(a, 0) + 1, px(a, x), py(a, tall), px(b, x), py(b, tall), px(b, x), py(b, 0) + 1);
    if (b.s > 3.2) { const at = (t, h) => { const z = a.z + (b.z - a.z) * t, u = f / z, k = (u - b.s) / (a.s - b.s); return [px(b, x) + (px(a, x) - px(b, x)) * k, (b.y + (a.y - b.y) * k) - h * u]; }; const pane = (t0, t1, h0, h1, col) => quad(shade(col, fog), ...at(t0, h0), ...at(t0, h1), ...at(t1, h1), ...at(t1, h0)); const shut = SHUT[n % 4];
      for (let h = 3.9; h < tall - 1.5; h += 2.7) { pane(.22, .78, h, h + 1.6, shut); pane(.36, .64, h, h + 1.6, '#3a4a5c'); if (first) pane(.15, .85, h - .35, h - .1, '#fff6e4'); }
      pane(.2, .8, 0, 2.3, (s.i + n) % 3 ? '#5a4650' : '#2c5a66'); }
    if (first) { quad(wall, px(a, x), py(a, 0) + 1, px(a, x), py(a, tall), px(a, x + 5), py(a, tall + 2.4), px(a, x + 10), py(a, 0) + 1); if (a.s > 3) { c.fillStyle = shade('#e2574c', fog); }
      quad(shade(mix(WALLS[n % 7], '#7a3a4a', .22), fog), px(a, x), py(a, 0) + 1, px(a, x), py(a, tall), px(a, x + 5), py(a, tall + 2.4), px(a, x + 10), py(a, 0) + 1); }
    if ((n % 3) === 0 && b.s > 2) { const col = shade(['#e2574c', '#fff6e4'][s.i % 2], fog); quad(col, px(a, x), py(a, 3.3), px(b, x), py(b, 3.3), px(b, x - 1.5), py(b, 2.6), px(a, x - 1.5), py(a, 2.6)); }
  }
  function gantry(e, half, panels) {
    const s = e.s, X = x => e.x + x * s, Y = h => e.y - h * s; c.fillStyle = '#2b5a60'; for (const q of [-1, 1]) c.fillRect(X(q * half) - .14 * s, Y(9.8), .28 * s, 9.8 * s); c.fillRect(X(-half), Y(9.5), half * 2 * s, .3 * s);
    for (const { x0, x1, col, ink, text, arrow } of panels) {
      box(c, col, X(x0), Y(10), (x1 - x0) * s, 2.3 * s, .25 * s); if (s < 5) continue; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; let size = 1.1; c.font = `900 ${size * s}px Overlock, sans-serif`; const room = (x1 - x0 - .8) * s, w = c.measureText(text).width; if (w > room) c.font = `900 ${size * s * room / w}px Overlock, sans-serif`; c.fillText(text, X((x0 + x1) / 2), Y(arrow ? 9.25 : 8.85));
      if (arrow) { const m = X((x0 + x1) / 2), y = Y(8.25), k = .34 * s * arrow; poly(c, ink, m + k * 1.9, y, m, y - Math.abs(k), m, y - Math.abs(k) * .4, m - k * 1.7, y - Math.abs(k) * .4, m - k * 1.7, y + Math.abs(k) * .4, m, y + Math.abs(k) * .4, m, y + Math.abs(k)); }
    }
  }
  /* The rock over a tunnel, from outside: [metres from the road, height (none is the sea), colour]. */
  const HILL = [[-14, undefined, 'dark'], [-11.5, 6, 'dark'], [-9, 15, 'dark'], [-3, 21, 'ground'], [6, 23, 'ground'], [16, 30, 'ground'], [40, 40, 'ground2'], [90, 40, 'ground2']];
  function tunnel(s, a, b) {
    const w = HALF + 1.2, h = 8.8, X = (e, x) => e.x + x * e.s, Y = (e, k) => e.y - k * e.s, dark = s.i % 6 < 3, n = Math.min(8, fogAt(b.z)); const k = t => { const key = t + 'n' + n; let v = paint.get(key); if (!v) paint.set(key, v = mix(t, '#1e1a2e', n / 12)); return v; };
    quad(k(dark ? '#5a3a40' : '#64424a'), X(b, -w), Y(b, h), X(b, w), Y(b, h), X(a, w), Y(a, h), X(a, -w), Y(a, h));
    for (const q of [-1, 1]) { quad(k(dark ? '#7a4a48' : '#855250'), X(b, q * w), Y(b, 0), X(b, q * w), Y(b, h), X(a, q * w), Y(a, h), X(a, q * w), Y(a, 0)); quad(k('#e8b27a'), X(b, q * w), Y(b, .5), X(b, q * w), Y(b, 1), X(a, q * w), Y(a, 1), X(a, q * w), Y(a, .5)); if (s.i % 5 === 0) quad('#ffe9a8', X(b, q * w), Y(b, 5.6), X(b, q * w), Y(b, 6.3), X(a, q * w), Y(a, 6.3), X(a, q * w), Y(a, 5.6)); }
  }
  function mouth(s, a, fog) {
    const X = x => a.x + x * a.s, Y = h => a.y - h * a.s, w = HALF + 1.2, P = PLACES[s.p], low = -s.y;
    c.fillStyle = shade(P.dark, fog); c.beginPath(); for (const [x, h] of [[-14, low], [-11.5, 6], [-9, 15], [-3, 21], [6, 23], [16, 30], [40, 40], [90, 40], [90, 0]]) c.lineTo(X(x), Y(h)); c.lineTo(X(w), Y(0)); c.lineTo(X(w), Y(5.4)); c.ellipse(X(0), Y(5.4), w * a.s, 3.4 * a.s, 0, 0, Math.PI, true); c.lineTo(X(-w), Y(0)); c.lineTo(X(-w), Y(low)); c.closePath(); c.fill();
    c.fillStyle = shade(P.ground[0], fog); c.beginPath(); for (const [x, h] of [[-3, 21], [6, 23], [16, 30], [40, 40], [90, 40], [90, 14], [30, 22], [10, 15]]) c.lineTo(X(x), Y(h)); c.closePath(); c.fill();
    c.strokeStyle = shade('#f6ead2', fog); c.lineWidth = .8 * a.s; c.beginPath(); c.moveTo(X(w + .3), Y(0)); c.lineTo(X(w + .3), Y(5.4)); c.ellipse(X(0), Y(5.4), (w + .3) * a.s, 3.7 * a.s, 0, 0, Math.PI, true); c.lineTo(X(-w - .3), Y(0)); c.stroke();
  }
  function road(s, a, b, x0, x1, u0, u1, fog) {
    /* x0 and x1 are the edges at the near end, u0 and u1 at the far end */
    const P = PLACES[s.p], X = (e, x) => e.x + x * e.s, odd = Math.floor(s.i / 2) & 1, strip = (x, u, w, col) => quad(col, X(b, u - w), b.y - .9, X(b, u + w), b.y - .9, X(a, x + w), a.y + .3, X(a, x - w), a.y + .3);
    const edge = shade(P.edge[odd], fog); strip(x0 + .28, u0 + .28, .24, edge); strip(x1 - .28, u1 - .28, .24, edge);
    if (a.s > 1.6 && s.i % 4 < 2) for (let k = 1, n = Math.round((x1 - x0) / (HALF * 2 / 3)); k < n; k++) strip(x0 + (x1 - x0) * k / n, u0 + (u1 - u0) * k / n, .09, shade('#fff6e4', Math.min(12, fog + 2)));
  }

  /* On one arm of a fork the camera turns with the arm. */
  function veer(g) { if (!g.side) return 0; const i = Math.floor(Math.max(0, g.z - BACK) / SEG), a = g.segs[i], b = g.segs[i + 1], e = g.segs[i + 2], k = Math.max(0, g.z - BACK) / SEG - i, d = (p, q) => q.apart ? (q.d - p.d) / SEG : 0; return g.side * (d(a, b) + (d(b, e) - d(a, b)) * k); }
  function draw(g, look = {}) {
    if (!W) return; if (g.place !== to || lastPlace < 0) { if (lastPlace < 0) { from = to = g.place; moodT = 1; } else { from = to; to = g.place; moodT = 0; } lastPlace = to; setMood(); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); const jolt = !calm && shake > 0 ? Math.sin(clock * 70) * shake * 5 : 0;
    const cz = Math.max(0, g.z - BACK), i0 = Math.floor(cz / SEG), part = cz / SEG - i0, S = g.segs, y0 = S[i0].y, camY = y0 + (S[Math.min(i0 + 1, S.length - 1)].y - y0) * part + HIGH, camX = g.x - shift, pitch = tilt * f + jolt;
    c.fillStyle = mood.haze; backdrop(g, camY, pitch);
    /* where every 4 m line across the road lands on the screen */
    const E = []; let head = -veer(g), x = 0, z = (1 - part) * SEG; x = head * z + S[i0].bend * z * z / 2; head += S[i0].bend * z;
    const count = Math.min(FAR, S.length - i0 - 2);
    for (let n = 1; n <= count; n++) { const s = S[i0 + n], k = f / z; E[n] = { z, s: k, cx: x + s.base, x: W / 2 + (x + s.base - camX) * k, y: hz + pitch + (camY - s.y) * k }; x += head * SEG + s.bend * SEG * SEG / 2; head += s.bend * SEG; z += SEG; }
    const cars = g.cars.map(o => ({ o, n: Math.floor(o.z / SEG) - i0 })), own = Math.floor(g.z / SEG) - i0, later = [];
    const spot = (zz) => { const n = clamp(Math.floor(zz / SEG) - i0, 1, count - 1), a = E[n], e = E[n + 1], b = { ...e, cx: e.cx - S[i0 + n + 1].base + S[i0 + n].base }, t = zz / SEG - i0 - n, d = Math.max(1.5, a.z + SEG * t); return { z: d, s: f / d, cx: a.cx + (b.cx - a.cx) * t, y: S[i0 + n].y + (S[i0 + n + 1].y - S[i0 + n].y) * t }; };
    const pass = (stop, inside) => { for (let n = count - 1; n >= stop; n--) {
      const s = S[i0 + n], next = S[i0 + n + 1], a = E[n], b = next.base === s.base ? E[n + 1] : { ...E[n + 1], x: E[n + 1].x - (next.base - s.base) * E[n + 1].s }, fog = fogAt(a.z), P = PLACES[s.p], A = across(s); across(next); const B = next.kind === s.kind ? next.X : A;
      if (s.tunnel && !inside) {
        for (let j = HILL.length - 2; j >= 0; j--) { const [x0, h0, col] = HILL[j], [x1, h1] = HILL[j + 1], X = (e, x) => e.x + x * e.s, Y = (e, h) => e.y - (h ?? -s.y) * e.s; quad(shade(tone(s, col), fog), X(b, x0), Y(b, h0), X(b, x1), Y(b, h1), X(a, x1), Y(a, h1), X(a, x0), Y(a, h0)); }
        if (s.mouth) { mouth(s, a, fog); const w = HALF + 1.2; c.save(); c.beginPath(); c.moveTo(a.x + w * a.s, a.y); c.lineTo(a.x + w * a.s, a.y - 5.4 * a.s); c.ellipse(a.x, a.y - 5.4 * a.s, w * a.s, 3.4 * a.s, 0, 0, Math.PI, true); c.lineTo(a.x - w * a.s, a.y); c.closePath(); c.clip(); pass(n, true); c.restore(); }
        continue;
      }
      if (s.tunnel) { quad(tone(s, 'road'), b.x - 7 * b.s, b.y - 1, b.x + 7 * b.s, b.y - 1, a.x + 7 * a.s, a.y, a.x - 7 * a.s, a.y); road(s, a, b, -HALF, HALF, -HALF, HALF, 0); tunnel(s, a, b); }
      else {
        const band = j => { const col = A[j][2], xa0 = a.x + A[j][0] * a.s, xa1 = a.x + A[j + 1][0] * a.s, xb0 = b.x + B[j][0] * b.s, xb1 = b.x + B[j + 1][0] * b.s; if (Math.max(xa0, xa1, xb0, xb1) < -2 || Math.min(xa0, xa1, xb0, xb1) > W + 2) return; const ya0 = a.y - A[j][1] * a.s, ya1 = a.y - A[j + 1][1] * a.s, yb0 = b.y - B[j][1] * b.s, yb1 = b.y - B[j + 1][1] * b.s; quad(shade(tone(s, col), fog), xb0 - .3, yb0 - .2, xb1 + .3, yb1 - .2, xa1 + .3, ya1 + .2, xa0 - .3, ya0 + .2); if (col === 'road') road(s, a, b, A[j][0], A[j + 1][0], B[j][0], B[j + 1][0], fog); };
        let mid = 0; while (mid < A.length - 2 && a.x + A[mid + 1][0] * a.s < W / 2) mid++;
        for (let j = A.length - 2; j > mid; j--) { band(j); if (s.house && j === A.length - 2) house(s, a, b, fog, P); }
        for (let j = 0; j <= mid; j++) band(j);
      }
      const things = () => {
        const list = s.props; if (list.length) for (const p of list.length > 1 ? [...list].sort((u, v) => Math.abs(a.x + v.x * a.s - W / 2) - Math.abs(a.x + u.x * a.s - W / 2)) : list) {
          if (p.over) { if (a.z > 8) gantry(a, HALF + 1.4, p.to.map((t, k) => ({ x0: k ? .2 : -6.6, x1: k ? 6.6 : -.2, col: k ? '#5b8a3c' : '#17809a', ink: '#fffaf0', text: PLACES[t].t, arrow: k ? 1 : -1 }))); continue; }
          if (a.z < 4.2) continue; const u = p.size * a.s, h = p.afloat ? -s.y : heightAt(s, p.x);
          stamp(p.name, ['guest', 'arch', 'couple', 'split'].includes(p.name) || p.name.startsWith('party') ? p.kind || 0 : p.kind || 0, P, a.x + p.x * a.s, a.y - h * a.s - (p.name === 'gull' ? .7 * a.s : 0) - (p.name === 'guest' ? Math.abs(Math.sin(clock * 5 + p.x * 9 + s.i)) * .18 * a.s : 0), u, a.z, p.flip);
        }
        if (s.gate && a.z > 8) gantry(a, HALF + 1, [{ x0: -5.4, x1: 5.4, col: s.gate === 'check' ? CREAM : '#ffffff', ink: BERRY, text: s.gate === 'check' ? 'Checkpoint' : 'Here comes the cake' }]);
        for (const { o, n: m } of cars) if (m === n) { const e = spot(o.z), X = W / 2 + (e.cx + (middle(g, o.z, o.side) - s.base) + o.lane - camX) * e.s, Y = hz + pitch + (camY - e.y) * e.s; if (g.side && o.side !== g.side && s.apart) continue; if (e.z < 5) continue; oval(c, `rgba(18,30,50,${e.z > 150 ? .12 : .26})`, X, Y, o.half * 1.15 * e.s, .13 * e.s); stamp(o.kind, o.tint, P, X, Y - (o.kind === 'scooter' ? 0 : Math.abs(Math.sin(clock * 9 + o.z)) * .02 * e.s), e.s, e.z, false, Math.min(1, (REACH - e.z) / 50)); if (o.blink > 0 && clock % .4 < .22) oval(c, '#ffb52e', X + Math.sign((o.to ?? o.lane) - o.lane) * o.half * .85 * e.s, Y - .95 * e.s, .14 * e.s); }
      };
      if (n < own) later.push(things); else things();
    } };
    pass(1, !!S[i0 + 1].tunnel);
    /* you */
    const me = spot(g.z), X = W / 2 + (g.x - camX) * me.s, Y = hz + pitch + (camY - me.y) * me.s, bounce = calm ? 0 : Math.abs(Math.sin(clock * 17)) * .018 * Math.min(1, g.v / 20) + g.rough * Math.abs(Math.sin(clock * 38)) * .09;
    if (PLACES[g.place].snow) { const u = me.s, t = spot(g.z + 26); const glow = c.createLinearGradient(0, Y, 0, hz + pitch + (camY - t.y) * t.s); glow.addColorStop(0, 'rgba(255,240,180,.3)'); glow.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = glow; c.beginPath(); c.moveTo(X - .6 * u, Y - .3 * u); c.lineTo(X + .6 * u, Y - .3 * u); const tx = W / 2 + (g.x - segAt(g, g.z).base + t.cx - (me.cx - segAt(g, g.z).base) - camX + (me.cx - segAt(g, g.z).base)) * t.s, ty = hz + pitch + (camY - t.y) * t.s; c.lineTo(tx + 4.4 * t.s, ty); c.lineTo(tx - 4.4 * t.s, ty); c.closePath(); c.fill(); }
    { c.save(); if (g.safe > 0 && !calm && clock % .2 > .1 && g.state === 'go') c.globalAlpha = .55; c.translate(X, Y); c.scale(me.s, me.s); car(c, { yaw: nose, brake: look.brake, bounce, t: clock }); cake(c, { tiers: look.tiers ?? g.tiers, lean: g.lean, t: clock, bounce }); c.restore(); }
    for (const b of bits) { const e = spot(Math.max(cz + 5, b.z)), k = e.s; if (b.z < cz + 4) continue; const bx = W / 2 + (b.x - camX) * k, by = hz + pitch + (camY - me.y - b.y) * k; c.save(); c.translate(bx, by); c.scale(k, k); c.rotate(b.a); c.globalAlpha = Math.min(1, (b.life - b.l) * 3); if (b.k !== undefined) tier(c, b.k); else oval(c, b.col, 0, 0, b.r * (1 + b.l * (b.grow || 0))); c.restore(); c.globalAlpha = 1; }
    later.forEach(fn => fn());
    const P = PLACES[g.place]; if ((P.snow || P.id === 'woods') && !segAt(g, g.z).tunnel) for (let i = 0; i < (P.snow ? 90 : 26); i++) { const o = flakes[i], q = 1 / o[2], px = W / 2 + (o[0] * q * W * .3) % (W * .7), py = hz * .8 + o[1] * q * H * .3; if (py > H || py < 0) continue; if (P.snow) oval(c, '#ffffff', px, py, clamp(q * .9, 1, 5)); else oval(c, ['#e8842c', '#d14a2c', '#ffbe4a'][i % 3], px, py, clamp(q * 1.6, 1.5, 7), clamp(q * .8, 1, 3.4), clock * 2 + i); }
    for (const b of blobs) { c.globalAlpha = Math.min(1, (b.life - b.l) * 2) * .94; oval(c, b.col, b.x * W, b.y * H + b.l * b.l * 26, b.r * W, b.r * W * (1.05 + b.l * .25)); oval(c, '#ffffff', b.x * W - b.r * W * .3, b.y * H + b.l * b.l * 26 - b.r * W * .35, b.r * W * .25); } c.globalAlpha = 1;
    view.car = { x: X, y: Y, s: me.s };
    for (let i = 0; i < 2 && queue.length; i++) sprite(...queue.shift());
  }
  /* ---------- things that move on their own ---------- */
  function tick(g, dt, steer) {
    clock += dt; shake = Math.max(0, shake - dt * 2.4); if (moodT < 1) { moodT = Math.min(1, moodT + dt / 1.4); setMood(); if (moodT === 1) for (const k of sprites.keys()) if (k.endsWith(PLACES[from].id) && from !== to) sprites.delete(k); }
    const s = segAt(g, g.z), a = segAt(g, Math.max(0, g.z - BACK)), slope = (segAt(g, g.z + 44).y - a.y) / (44 + BACK);
    tilt += (clamp(slope * .55, -.14, .14) - tilt) * Math.min(1, dt * 2.5); shift += (clamp(g.x - middle(g, g.z, g.side), -7, 7) * .16 - shift) * Math.min(1, dt * 6);
    const arm = veer(g), spin = s.bend * g.v * dt + arm - lastArm; lastArm = arm; pan -= spin * f * .75; nose += (clamp(steer * .75 + s.bend * 45, -1, 1) - nose) * Math.min(1, dt * 9);
    if (g.rough > 0 && g.v > 6 && Math.random() < dt * 40) bits.push({ x: g.x + (Math.random() - .5) * 1.6, y: .1, z: g.z - 1, vx: 0, vy: 1.5, vz: g.v * .5, a: 0, va: 0, r: .2, grow: 3, col: PLACES[s.p].verge, l: 0, life: .5 });
    if (g.scrape > .2 && Math.random() < dt * 60) bits.push({ x: g.x + Math.sign(g.x - middle(g, g.z, g.side)) * .85, y: .6, z: g.z, vx: (Math.random() - .5) * 5, vy: 3 * Math.random(), vz: g.v * .6, a: 0, va: 0, r: .06, col: '#ffe08a', l: 0, life: .4 });
    for (const b of bits) { b.l += dt; b.vy -= (b.r && b.grow ? 0 : 13) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.va * dt; if (b.y < 0 && b.k !== undefined) { for (let i = 0; i < 10; i++) bits.push({ x: b.x + (Math.random() - .5), y: .1, z: b.z, vx: (Math.random() - .5) * 7, vy: 2 + Math.random() * 3, vz: b.vz * .7, a: 0, va: 0, r: .08 + Math.random() * .16, col: ['#fff6e6', '#ffb3bd', BERRY][i % 3], l: 0, life: .8 }); b.l = 9; } else if (b.y < 0) { b.y = 0; b.vy *= -.3; } }
    bits = bits.filter(b => b.l < b.life); for (const b of blobs) b.l += dt; blobs = blobs.filter(b => b.l < b.life);
    if (!calm) for (const o of flakes) { o[2] -= dt * (.12 + g.v * .012); o[1] += dt * .1; if (o[2] < .06) { o[0] = Math.random() * 2 - 1; o[1] = Math.random() * 2 - 1; o[2] = 1; } }
  }
  function lose(g, side) { const k = g.tiers, v = g.v; bits.push({ k, x: g.x + g.lean * .5, y: 1.5 + k * .3, z: g.z - .2, vx: side * 3.6, vy: 3.2, vz: v * .84, a: 0, va: side * 3.4, l: 0, life: 3 }); if (!calm) for (let i = 0; i < 4; i++) blobs.push({ x: .5 + side * (.16 + Math.random() * .3), y: .3 + Math.random() * .34, r: .012 + Math.random() * .03, col: ['#fff6e6', '#ffb3bd', '#fff6e6'][i % 3], l: -.35 - Math.random() * .2, life: 1.3 }); shake = 1; }
  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height || (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1)) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); f = Math.min(W * 1.16, H * .94); hz = clamp(H * .91 - f * HIGH / BACK, H * .2, H * .46); sprites.clear(); if (mood) warm(to); }
  const view = { draw, tick, lose, resize, warm, kick: v => { shake = Math.max(shake, v); }, reset(p) { from = to = p; moodT = 1; lastPlace = p; setMood(); bits = []; blobs = []; sprites.clear(); queue = []; tilt = shift = nose = lastArm = 0; warm(p); }, puff(g) { for (let i = 0; i < 6; i++) bits.push({ x: g.x + Math.random() - .5, y: .3, z: g.z + 1.5, vx: (Math.random() - .5) * 6, vy: 2 + Math.random() * 3, vz: g.v, a: 0, va: 0, r: .07 + Math.random() * .08, col: ['#ffd24a', '#fff6e4', BERRY][i % 3], l: 0, life: .7 }); } };
  return view;
}
