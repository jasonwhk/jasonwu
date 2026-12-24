'use strict';
/* All the drawing. A picture is made in canvas units: S is one grid step in pixels, X and Y turn grid points into pixels. */
const Art = (() => {
  const INK = '#16302b', PAPER = '#fbeecb', RED = [222, 44, 28], BLUE = [32, 82, 214];
  const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const poly = (g, p, close = true) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
  const inked = (g, fill, w) => { if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(); } };
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;

  /* ---------- The land ---------- */
  function spruce(g, x, y, h, c) {
    g.fillStyle = c; g.beginPath(); g.moveTo(x, y - h);
    for (let i = 1; i <= 4; i++) { const w = h * .09 * i + h * .05, yy = y - h + h * .23 * i; g.lineTo(x + w, yy); g.lineTo(x + w * .5, yy - h * .02); }
    g.lineTo(x + h * .04, y); g.lineTo(x - h * .04, y);
    for (let i = 4; i >= 1; i--) { const w = h * .09 * i + h * .05, yy = y - h + h * .23 * i; g.lineTo(x - w * .5, yy - h * .02); g.lineTo(x - w, yy); }
    g.closePath(); g.fill();
  }
  function peak(g, x, base, h, w, c, snow, line) {
    const n = 7, L = [], R = [];
    for (let i = 0; i <= n; i++) { const t = i / n; L.push([x - w * t * (.92 + hash(x + i) * .16), base - h * (1 - t)]); R.push([x + w * t * (.92 + hash(x * 3 + i) * .16), base - h * (1 - t)]); }
    poly(g, [...L.reverse(), ...R]); g.fillStyle = c; g.fill();
    const cut = .24; poly(g, [[x, base - h], [x + w * cut, base - h * (1 - cut)], [x + w * cut * .55, base - h * (1 - cut * .8)], [x + w * cut * .25, base - h * (1 - cut * 1.35)], [x - w * cut * .12, base - h * (1 - cut * .82)], [x - w * cut * .5, base - h * (1 - cut * 1.25)], [x - w * cut * .95, base - h * (1 - cut * .95)]]);
    g.fillStyle = snow; g.fill();
    g.strokeStyle = line; g.lineCap = 'round'; // gouge marks on the shaded side
    for (let i = 0; i < 9; i++) { const t = .42 + i * .06, y = base - h * (1 - t), x0 = x + w * t * (.12 + hash(i + x) * .15), x1 = x + w * t * (.6 + hash(i * 5 + x) * .25); g.lineWidth = Math.max(1, h * .008); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y + (x1 - x0) * .32); g.stroke(); }
  }
  const wall = y => { const f = y - Math.floor(y); return -.26 * Math.sin(f * Math.PI) * (.45 + .55 * hash(Math.floor(y) * 3 + 1)); }; // how far the cliff steps back; 0 at whole numbers, where bolts can be
  function rock(g, pts, S, lit) {
    poly(g, pts); g.fillStyle = '#2b5247'; g.fill(); g.save(); g.clip();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    g.strokeStyle = '#578371'; g.lineCap = 'round';
    for (let y = y0 + S * .3, i = 0; y < y1; y += S * .3, i++) for (let x = x0 + hash(i) * S * .5, j = 0; x < x1; j++) { const l = S * (.18 + hash(i * 7 + j) * .55); if (hash(i * 13 + j * 3) > .34) { g.lineWidth = S * (.02 + .035 * hash(i + j * 5)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .55, y + S * .05); g.lineTo(x + l, y - S * .03); g.stroke(); } x += l + S * (.14 + .3 * hash(i * 3 + j)); }
    if (lit) { g.strokeStyle = '#8db59a'; g.lineWidth = S * .07; poly(g, pts, false); g.stroke(); }
    g.restore(); poly(g, pts, false); g.strokeStyle = INK; g.lineWidth = Math.max(1.5, S * .045); g.lineJoin = 'round'; g.stroke();
  }
  function grass(g, x0, x1, y, S, c, tips) {
    g.beginPath(); g.moveTo(x0, y - S * .05); const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (S * .13)));
    g.lineTo(x1, y - S * .05); for (let i = n; i >= 0; i--) { const x = x0 + (x1 - x0) * i / n; g.lineTo(x, y + S * (i % 2 ? .1 : .2 + .1 * hash(i))); } g.closePath(); inked(g, c, Math.max(1.2, S * .035));
    if (tips) for (let i = 1; i < n; i += 1) { const x = x0 + (x1 - x0) * (i + hash(i) * .5) / n, h = S * (.12 + .14 * hash(i * 3)); g.strokeStyle = c; g.lineWidth = S * .045; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 9) - .5) * S * .12, y - h); g.stroke(); if (i % 3 === 0) { g.fillStyle = ['#fff6dc', '#e0482f', '#fff6dc'][i / 3 % 3]; g.beginPath(); g.arc(x, y - h, S * .05, 0, 7); g.fill(); } }
  }
  function cabin(g, x, y, S) { // a red hut with grass on its roof
    const w = S * .62, h = S * .55; g.fillStyle = '#a83a26'; g.strokeStyle = INK; g.lineWidth = Math.max(1.2, S * .035); g.beginPath(); g.rect(x - w, y - h, w * 2, h); g.fill(); g.stroke();
    g.strokeStyle = '#7f2719'; g.lineWidth = Math.max(1, S * .02); for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(x - w + i * w / 4, y - h); g.lineTo(x - w + i * w / 4, y); g.stroke(); }
    g.fillStyle = INK; g.fillRect(x - S * .13, y - S * .36, S * .26, S * .36); g.fillStyle = '#ffe9a6'; g.fillRect(x + S * .25, y - S * .37, S * .2, S * .18); g.fillRect(x - S * .46, y - S * .37, S * .2, S * .18);
    poly(g, [[x - w - S * .14, y - h + S * .06], [x, y - h - S * .46], [x + w + S * .14, y - h + S * .06], [x + w + S * .05, y - h + S * .16], [x, y - h - S * .28], [x - w - S * .05, y - h + S * .16]]); inked(g, '#7fae3c', Math.max(1.2, S * .035));
  }
  /* Everything that stands still, drawn once for each level. */
  function land(g, v, l) {
    const { W, H, S, X, Y } = v, deep = l.deep || 5, h = l.h || 0, water = Y(-deep), hz = Math.min(water - S * .3, Y(-1.2));
    const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#f5bb2d'); sky.addColorStop(1, '#fce7a4'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const M = Math.min(W, 900), sx = X(l.w * .7), sy = Math.max(H * .16, hz - M * .52), sr = Math.min(M * .13, 74);
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill(); g.strokeStyle = '#fff6dc'; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + k * .12, r = sr * (1.22 + k * .3); g.lineWidth = Math.max(1.4, sr * (.07 - k * .016)); g.beginPath(); g.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); g.lineTo(sx + Math.cos(a) * (r + sr * .17), sy + Math.sin(a) * (r + sr * .17)); g.stroke(); }
    const n = Math.ceil(W / (M * .3)) + 1;
    for (let i = 0; i <= n; i++) peak(g, i * M * .3 - M * .04, water, (water - hz) + M * (.2 + .13 * hash(i + 2)), M * .26, '#93b9a2', '#fffaf0', '#6d9a85');
    g.fillStyle = '#76a68b'; g.beginPath(); g.moveTo(0, water); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, hz - M * .035 + Math.sin(x / M * 9 + 1) * M * .025 + Math.sin(x / M * 23) * M * .008); g.lineTo(W, water); g.closePath(); g.fill();
    for (let i = 0; i < W / 13; i++) { const x = i * 13 + hash(i) * 9, y = hz - M * .03 + Math.sin(x / M * 9 + 1) * M * .025; spruce(g, x, y + 6, 13 + hash(i * 7) * 13, '#5c9079'); }
    const wg = g.createLinearGradient(0, water, 0, H); wg.addColorStop(0, '#2f8f92'); wg.addColorStop(1, '#14525c'); g.fillStyle = wg; g.fillRect(0, water, W, H - water);

    const pins = l.pins || [];
    for (const side of [0, 1]) { const top = Math.max(...pins.filter(p => side ? p[0] > l.w : p[0] < 0).map(p => p[1]), 0); if (!top) continue; // crags behind the path
      const x = side ? l.w + 1 : -1, b = side ? h : 0; rock(g, [[X(x - .62), Y(b)], [X(x - .5), Y(top * .4)], [X(x - .52), Y(top * .7)], [X(x - .3), Y(top - .3)], [X(x - .22), Y(top + .28)], [X(x + .1), Y(top + .42)], [X(x + .3), Y(top)], [X(x + .42), Y(top * .6)], [X(x + .4), Y(top * .3)], [X(x + .66), Y(b)]], S, 0); }
    if (!pins.some(p => p[0] > l.w)) { spruce(g, X(l.w + 1.45), Y(h), S * 1.5, '#2f6350'); if (W - X(l.w) > S * 3.2) cabin(g, X(l.w + 2.5), Y(h), S); }
    if (!pins.some(p => p[0] < 0)) { spruce(g, X(-1.25), Y(0), S * 1.25, '#2f6350'); spruce(g, X(-1.75), Y(0), S * 1.8, '#2f6350'); }
    for (const x of [...new Set(pins.filter(p => p[0] > 0 && p[0] < l.w).map(p => p[0]))]) { // rocks that stand in the river
      const y = Math.max(...pins.filter(p => p[0] === x).map(p => p[1])), a = [], b = []; for (let q = y; q > -deep - 2; q -= .5) { const w = .24 + (y - q) * .055; a.push([X(x - w - .1 * hash(q * 4 + x)), Y(q)]); b.push([X(x + w + .1 * hash(q * 5 + x)), Y(q)]); } rock(g, [...a.reverse(), ...b], S, 0); }
    const L = [], R = []; for (let y = 0; y >= -deep - 2; y -= .25) { L.push([X(wall(y)), Y(y)]); R.push([X(l.w - wall(y + 7 - h % 1)), Y(y)]); }
    const RT = []; for (let y = h; y > 0; y -= .25) RT.push([X(l.w - wall(y + 7)), Y(y)]);
    rock(g, [[-S, Y(0)], ...L, [-S, H + S]], S, 0); rock(g, [[W + S, Y(h)], ...RT, ...R, [W + S, H + S]], S, 0);
    grass(g, -S, X(.04), Y(0), S, '#c9a544', false); grass(g, W + S, X(l.w - .04), Y(h), S, '#7fae3c', true);
    if (l.edge) { g.strokeStyle = INK; g.lineWidth = S * .05; for (const y of [0, -1.1, -2.3]) { g.beginPath(); g.moveTo(X(l.w - .02), Y(y - .25)); g.lineTo(X(l.w + .3), Y(y - .5)); g.lineTo(X(l.w + .2), Y(y - .8)); g.lineTo(X(l.w + .55), Y(y - 1.05)); g.stroke(); } for (let i = 0; i < 6; i++) { g.fillStyle = '#2b5247'; g.beginPath(); g.arc(X(l.w - .1 - hash(i) * .3), Y(-.4 - i * .7), S * (.04 + .05 * hash(i * 3)), 0, 7); g.fill(); } }
  }
  function ripples(g, v, l, t, front) {
    const { W, H, S, Y } = v, y0 = Y(-(l.deep || 5));
    if (front) { g.fillStyle = 'rgba(38,122,128,.8)'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, y0 + S * .1); for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, y0 + S * .12 + Math.sin(x / S * 2.2 + t * 1.4) * S * .05); g.lineTo(W, H); g.closePath(); g.fill(); }
    g.strokeStyle = '#d5efdc'; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) for (let j = 0; j < W / S / 1.3; j++) { const y = y0 + S * (.26 + i * .36), l = S * (.25 + .5 * hash(i * 9 + j)), x = (j * 1.3 + hash(i * 3 + j) * .9 + Math.sin(t * .5 + i + j) * .12) * S; if (y > H || hash(i * 5 + j * 11) < .25) continue; g.lineWidth = S * .045; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - S * .07, x + l, y); g.stroke(); }
  }
  function ship(g, v, l, t) {
    const { S, X, Y } = v, b = l.no[0], cx = X((b[0] + b[2]) / 2), w = (b[2] - b[0]) / 2 * S, y = Y(-(l.deep || 4)) + S * .15 + Math.sin(t * 1.1) * S * .03, top = Y(b[3] - .35), lw = Math.max(1.5, S * .045);
    g.save(); g.lineJoin = 'round'; g.fillStyle = '#6d4426'; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.rect(cx - S * .07, top, S * .14, y - top); g.fill(); g.stroke();
    const sw = w * .72, st = top + S * .22, sb = y - S * .85; // sail
    g.beginPath(); g.moveTo(cx - sw, st); g.lineTo(cx + sw, st); g.quadraticCurveTo(cx + sw * 1.12, (st + sb) / 2, cx + sw * .92, sb); g.quadraticCurveTo(cx, sb + S * .3, cx - sw * .92, sb); g.quadraticCurveTo(cx - sw * 1.12, (st + sb) / 2, cx - sw, st); g.closePath(); g.fillStyle = '#fff3d6'; g.fill(); g.save(); g.clip(); g.fillStyle = '#c9532f'; for (let i = -4; i < 5; i += 2) g.fillRect(cx + i * sw / 4.5 - sw / 9, st, sw / 4.5, S * 9); g.restore(); g.stroke();
    g.beginPath(); g.moveTo(cx - sw - S * .15, st); g.lineTo(cx + sw + S * .15, st); g.lineWidth = S * .11; g.stroke(); g.lineWidth = lw;
    g.beginPath(); g.moveTo(cx - w, y - S * .95); g.quadraticCurveTo(cx - w * .92, y - S * .25, cx - w * .55, y - S * .3); g.lineTo(cx + w * .55, y - S * .3); g.quadraticCurveTo(cx + w * .92, y - S * .25, cx + w * .9, y - S * 1.05); g.lineTo(cx + w, y - S * 1.15); g.quadraticCurveTo(cx + w * 1.05, y + S * .5, cx + w * .5, y + S * .6); g.lineTo(cx - w * .5, y + S * .6); g.quadraticCurveTo(cx - w * .95, y + S * .4, cx - w, y - S * .95); g.closePath(); inked(g, '#8a5630', lw);
    g.beginPath(); g.ellipse(cx + w * .98, y - S * 1.2, S * .24, S * .14, .15, 0, 7); inked(g, '#8a5630', lw); g.fillStyle = PAPER; g.beginPath(); g.arc(cx + w * .98 + S * .04, y - S * 1.23, S * .04, 0, 7); g.fill();
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(cx + i * w * .24, y - S * .08, S * .22, 0, 7); inked(g, i % 2 ? '#e8b338' : '#3d7a5f', lw); g.beginPath(); g.arc(cx + i * w * .24, y - S * .08, S * .06, 0, 7); inked(g, INK); }
    g.restore();
  }

  /* ---------- The bridge ---------- */
  /* r: how hard it works, from -1 (squashed to its limit) over 0 to 1 (pulled to its limit). */
  function piece(g, k, x0, y0, x1, y1, S, r = 0, o = {}) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, a = Math.min(1, Math.abs(r)), c = Math.pow(a, .7), lw = Math.max(1.3, S * .04), to = r > 0 ? RED : BLUE;
    g.lineCap = 'butt'; g.lineJoin = 'round';
    if (k === 'rope') {
      const w = Math.max(2.6, S * .085) * (1 - .25 * a), sag = o.slack ? d * .07 : 0, path = () => { g.beginPath(); g.moveTo(x0, y0); if (sag) g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); else g.lineTo(x1, y1); };
      g.lineCap = 'round'; path(); g.strokeStyle = INK; g.lineWidth = w + lw * 1.5; g.stroke(); path(); g.strokeStyle = mix([231, 178, 92], to, c); g.lineWidth = w; g.stroke();
      path(); g.setLineDash([S * .05, S * .11]); g.lineCap = 'butt'; g.strokeStyle = 'rgba(22,48,43,.55)'; g.lineWidth = w; g.stroke(); g.setLineDash([]); return;
    }
    const road = k === 'road', w = (road ? .15 : .15) * S * (r > 0 ? 1 - .28 * a : 1 + .35 * a) / 2, bow = r < 0 && !road ? a * a * d * .045 * (o.flip ? -1 : 1) : 0, mx = (x0 + x1) / 2 + nx * bow * 2, my = (y0 + y1) / 2 + ny * bow * 2, side = q => [[x0 + nx * w * q, y0 + ny * w * q], [mx + nx * w * q, my + ny * w * q], [x1 + nx * w * q, y1 + ny * w * q]];
    const A = side(1), B = side(-1); g.beginPath(); g.moveTo(...A[0]); g.quadraticCurveTo(...A[1], ...A[2]); g.lineTo(...B[2]); g.quadraticCurveTo(...B[1], ...B[0]); g.closePath(); inked(g, mix(road ? [201, 134, 66] : [250, 230, 184], to, c), lw);
    if (road) { g.strokeStyle = INK; g.lineWidth = Math.max(1, S * .025); const n = Math.max(2, Math.round(d / S * 4)); for (let i = 1; i < n; i++) { const x = x0 + dx * i / n, y = y0 + dy * i / n; g.beginPath(); g.moveTo(x + nx * w, y + ny * w); g.lineTo(x - nx * w, y - ny * w); g.stroke(); } }
    else if (!o.plain) { g.strokeStyle = 'rgba(22,48,43,.4)'; g.lineWidth = Math.max(.8, S * .018); g.beginPath(); g.moveTo(x0 + dx * .2 + nx * w * .1, y0 + dy * .2 + ny * w * .1); g.quadraticCurveTo(mx, my, x0 + dx * .75, y0 + dy * .75); g.stroke(); }
    if (a > .3 && d > S * .8 && !o.plain) { // arrows: pointing apart when pulled, at each other when squashed
      const s = S * .1, ux = dx / d, uy = dy / d, q = r > 0 ? 1 : -1; g.fillStyle = PAPER;
      for (const e of [-1, 1]) { const x = (x0 + x1) / 2 + nx * bow + ux * e * s * 1.7, y = (y0 + y1) / 2 + ny * bow + uy * e * s * 1.7, f = e * q; poly(g, [[x + ux * f * s, y + uy * f * s], [x - ux * f * s * .5 + nx * s * .75, y - uy * f * s * .5 + ny * s * .75], [x - ux * f * s * .5 - nx * s * .75, y - uy * f * s * .5 - ny * s * .75]]); inked(g, PAPER, Math.max(1, S * .025)); }
    }
  }
  function bolt(g, x, y, S, pin) { const r = Math.max(pin ? 5 : 3.2, S * (pin ? .15 : .09)); g.beginPath(); g.arc(x, y, r, 0, 7); inked(g, pin ? '#ffd34d' : PAPER, Math.max(1.4, S * .045)); g.beginPath(); g.arc(x, y, r * .36, 0, 7); g.fillStyle = INK; g.fill(); }

  /* ---------- Who crosses ---------- */
  const COAT = { kid: ['#fff6dc', '#e2c894', .6], nanny: ['#c8743a', '#fff0cf', .88], gruff: ['#4b3f52', '#2f2636', 1.22] };
  /* Drawn with the feet at 0, 0 and y pointing down. One unit is about the length of the body. */
  function goat(g, kind, o) {
    const [coat, shade, z] = COAT[kind], big = kind === 'gruff', kid = kind === 'kid', lw = .05 / Math.sqrt(z), ph = o.step / z * 5.2, wob = o.go ? Math.abs(Math.sin(ph)) * .035 : 0;
    g.save(); g.scale(z, z); g.lineJoin = 'round'; g.lineCap = 'round';
    const leg = (x, p, c) => { const s = o.fall ? Math.sin(o.t * 17 + p) * .7 : o.go ? Math.sin(ph + p) * .42 : 0, up = o.go && !o.fall ? Math.max(0, Math.cos(ph + p)) * .09 : 0, fx = x + Math.sin(s) * .4, fy = -.44 + Math.cos(s) * .44 - up; g.beginPath(); g.moveTo(x, -.5); g.lineTo(fx, fy); g.strokeStyle = INK; g.lineWidth = .15; g.stroke(); g.strokeStyle = c; g.lineWidth = .15 - lw * 1.7; g.stroke(); g.beginPath(); g.moveTo(fx - (fx - x) * .12, fy - .05); g.lineTo(fx, fy); g.strokeStyle = INK; g.lineWidth = .13; g.stroke(); };
    leg(-.2, Math.PI, shade); leg(.24, 0, shade); g.translate(0, -wob);
    g.beginPath(); g.moveTo(-.38, -.74); g.quadraticCurveTo(-.56, -.82, -.54, -.99); g.quadraticCurveTo(-.4, -.95, -.3, -.8); inked(g, coat, lw);
    const sh = big ? .13 : kid ? .03 : .07; // the shaggy belly
    g.beginPath(); g.moveTo(-.4, -.76); g.quadraticCurveTo(-.05, -.9, .2, -.85); g.lineTo(.34, -1.14); g.lineTo(.56, -.98); g.quadraticCurveTo(.5, -.7, .38, -.5); for (let i = 0; i <= 8; i++) { const x = .36 - i * .095; g.lineTo(x, -.42 + (i % 2 ? sh : 0)); } g.quadraticCurveTo(-.52, -.55, -.4, -.76); g.closePath(); inked(g, coat, lw);
    if (kind === 'nanny') { g.save(); g.clip(); g.fillStyle = shade; g.beginPath(); g.ellipse(-.12, -.72, .17, .15, .4, 0, 7); g.fill(); g.beginPath(); g.ellipse(.42, -.62, .12, .22, .3, 0, 7); g.fill(); g.restore(); }
    if (big) { g.strokeStyle = '#7b6a86'; g.lineWidth = .03; for (let i = 0; i < 6; i++) { const x = -.32 + i * .11, y = -.72 + (i % 2) * .09; g.beginPath(); g.moveTo(x, y); g.lineTo(x - .03, y + .1); g.stroke(); } }
    leg(-.3, 0, coat); leg(.15, Math.PI, coat);
    g.translate(.42, -1.06); g.rotate((o.fall ? -.35 : 0) + (o.go ? Math.sin(ph * 2) * .05 : Math.sin(o.t * 1.3) * .03));
    if (!kid || true) { const h = big ? .62 : kid ? .13 : .3; g.beginPath(); if (big) { g.moveTo(-.02, -.1); g.bezierCurveTo(-.06, -.5, -.5, -.55, -.52, -.16); g.bezierCurveTo(-.4, -.36, -.18, -.32, -.14, -.06); } else { g.moveTo(.02, -.1); g.quadraticCurveTo(0, -.1 - h, -.12 - h * .5, -.12 - h); g.quadraticCurveTo(-.12, -.1 - h * .5, -.1, -.08); } g.closePath(); inked(g, big ? '#e9cf98' : '#d8b878', lw); if (big) { g.lineWidth = .025; g.strokeStyle = INK; for (const [a, b, c, d] of [[-.05, -.28, -.16, -.2], [-.16, -.43, -.24, -.3], [-.33, -.46, -.35, -.33]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } } }
    if (!kid) { g.beginPath(); g.moveTo(.14, .13); g.lineTo(.12, big ? .52 : .34); g.lineTo(.24, .15); inked(g, big ? '#cfc3d0' : shade, lw); }
    g.beginPath(); g.moveTo(-.12, -.08); g.quadraticCurveTo(0, -.18, .12, -.08); g.lineTo(.32, .06); g.quadraticCurveTo(.36, .17, .24, .19); g.quadraticCurveTo(.05, .2, -.1, .12); g.closePath(); inked(g, coat, lw);
    g.beginPath(); g.moveTo(-.05, -.04); g.quadraticCurveTo(-.24, -.08, -.32, .08); g.quadraticCurveTo(-.14, .13, -.05, .05); g.closePath(); inked(g, kind === 'nanny' ? shade : coat, lw);
    const wide = o.worry ? .085 : .062; g.beginPath(); g.arc(.09, .005, wide, 0, 7); inked(g, '#fffdf2', lw * .7); g.fillStyle = INK; g.fillRect(.06, -.012, .07, .034);
    if (o.worry) { g.beginPath(); g.arc(.26, .13, .04, 0, 7); g.fillStyle = INK; g.fill(); } else { g.beginPath(); g.moveTo(.16, .14); g.lineTo(.27, .12); g.strokeStyle = big ? '#cfc3d0' : INK; g.lineWidth = .028; g.stroke(); }
    if (big) { g.beginPath(); g.moveTo(-.02, -.09); g.lineTo(.17, -.05); g.strokeStyle = INK; g.lineWidth = .05; g.stroke(); }
    g.restore();
  }
  function cart(g, o) { // the wheels stand at -1 and -.1, the goat walks at 1
    g.save(); g.translate(1, 0); goat(g, 'nanny', o); g.restore(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = INK; g.lineWidth = .11; g.beginPath(); g.moveTo(-.2, -.52); g.lineTo(1.15, -.58); g.stroke(); g.strokeStyle = '#a8672c'; g.lineWidth = .05; g.stroke();
    g.beginPath(); g.moveTo(-1.42, -.62); g.bezierCurveTo(-1.6, -1.3, -1.1, -1.78, -.55, -1.72); g.bezierCurveTo(0, -1.75, .42, -1.2, .28, -.62); g.closePath(); inked(g, '#f0c343', .05);
    g.strokeStyle = '#b07d1c'; g.lineWidth = .035; for (let i = 0; i < 22; i++) { const x = -1.3 + hash(i) * 1.4, y = -.75 - hash(i * 3) * .75 * (1 - Math.abs(x + .55) * .8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 7) - .5) * .3, y - .12); g.stroke(); }
    g.beginPath(); g.rect(-1.5, -.68, 1.85, .2); inked(g, '#a8672c', .05);
    for (const x of [-1, -.1]) { g.save(); g.translate(x, -.36); g.rotate(o.step / .36); g.beginPath(); g.arc(0, 0, .34, 0, 7); inked(g, '#d99a50', .06); g.beginPath(); g.arc(0, 0, .23, 0, 7); inked(g, '#8fb39b', .04); g.lineWidth = .06; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-.3, 0); g.lineTo(.3, 0); g.stroke(); } g.beginPath(); g.arc(0, 0, .08, 0, 7); inked(g, '#ffd34d', .035); g.restore(); }
  }
  /* The troll is about 2.2 high. In the river only his top half shows. */
  function troll(g, o) {
    const skin = '#8d9b62', dark = '#66743f', ph = o.step * 3.1, s = o.go ? Math.sin(ph) : 0, up = o.up || 0, lw = .06; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const limb = (p, w, c) => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.strokeStyle = INK; g.lineWidth = w + lw * 1.6; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    limb([-.4, -.6, -.95, -.35, -1.05, -.85], .07, skin); g.beginPath(); g.ellipse(-1.05, -.95, .1, .17, -.2, 0, 7); inked(g, '#3a2c1f', lw * .8);
    limb([.18, -.6, .2 - s * .1, -.3, .2 - s * .3, -.08 - Math.max(0, -Math.cos(ph)) * .1 * !!o.go], .27, dark); limb([-.2, -.6, -.2 + s * .1, -.3, -.2 + s * .3, -.08 - Math.max(0, Math.cos(ph)) * .1 * !!o.go], .27, skin);
    for (const [x, q] of [[.2 - s * .3, -1], [-.2 + s * .3, 1]]) { g.beginPath(); g.ellipse(x + .1, -.08 - Math.max(0, q * Math.cos(ph)) * .1 * !!o.go, .24, .1, 0, 0, 7); inked(g, q > 0 ? skin : dark, lw); }
    limb([.38, -1.3, .62, -1.1, .55 + s * .2, -.72 - up * .8], .2, dark);
    g.beginPath(); g.moveTo(-.5, -.55); g.bezierCurveTo(-.78, -1.2, -.5, -1.75, .05, -1.72); g.bezierCurveTo(.55, -1.7, .66, -1.1, .48, -.55); g.closePath(); inked(g, skin, lw);
    g.beginPath(); g.moveTo(-.6, -.82); g.quadraticCurveTo(0, -.68, .58, -.82); g.lineTo(.5, -.4); for (let i = 1; i <= 8; i++) g.lineTo(.5 - i * .128, i % 2 ? -.52 : -.36); g.closePath(); inked(g, '#a5482c', lw);
    g.strokeStyle = dark; g.lineWidth = .04; for (const [x, y] of [[-.3, -1.05], [-.12, -.98], [.1, -1.08], [-.42, -1.2]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + .04, y + .09); g.stroke(); }
    limb([-.42, -1.35, -.72, -1.05, -.5 - s * .22, -.7 - up * 1.15], .22, skin);
    g.save(); g.translate(.16, -1.72); g.rotate(Math.sin(o.t * 1.1) * .025 + (o.go ? s * .04 : 0) + (o.look || 0));
    g.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI * (.93 + i / 12 * 1.0), r = i % 2 ? .72 : .5; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r - .06, Math.sin(a) * r * .8 - .02); } g.lineTo(.3, .1); g.lineTo(-.55, .3); g.closePath(); inked(g, '#3a2c1f', lw);
    g.save(); g.translate(-.1, -.46); g.fillStyle = INK; spruce(g, 0, .06, .72, INK); spruce(g, 0, .01, .6, '#3f8a5c'); g.restore();
    g.beginPath(); g.ellipse(-.42, .02, .13, .24, -.5, 0, 7); inked(g, skin, lw);
    g.beginPath(); g.moveTo(-.4, -.12); g.bezierCurveTo(-.36, -.44, .3, -.48, .4, -.12); g.bezierCurveTo(.5, .22, .3, .42, 0, .42); g.bezierCurveTo(-.3, .42, -.44, .2, -.4, -.12); g.closePath(); inked(g, skin, lw);
    for (const x of [-.06, .3]) { g.beginPath(); g.arc(x, -.08, .085, 0, 7); inked(g, '#ffe27a', lw * .8); g.beginPath(); g.arc(x + (o.ex ?? .02), -.08 + (o.ey ?? 0), .036, 0, 7); g.fillStyle = INK; g.fill(); }
    g.strokeStyle = '#3a2c1f'; g.lineWidth = .085; g.beginPath(); g.moveTo(-.2, -.2 - (o.shock || 0) * .1); g.lineTo(.06, -.17); g.moveTo(.2, -.17); g.lineTo(.44, -.21 - (o.shock || 0) * .1); g.stroke();
    if (o.shock) { g.beginPath(); g.ellipse(.1, .31, .12, .08, 0, 0, 7); inked(g, INK); } else { g.beginPath(); g.moveTo(-.1, .28); g.quadraticCurveTo(.1, o.smile ? .4 : .22, .32, .26); g.strokeStyle = INK; g.lineWidth = .045; g.stroke(); g.beginPath(); g.moveTo(-.02, .28); g.lineTo(.02, .19); g.lineTo(.07, .27); inked(g, '#fff6dc', .03); }
    g.beginPath(); g.moveTo(.08, -.08); g.bezierCurveTo(.16, -.12, .26, -.04, .3, .04); g.bezierCurveTo(.44, .16, .32, .3, .17, .25); g.bezierCurveTo(-.02, .27, -.02, .06, .08, -.08); g.closePath(); inked(g, '#c98e62', lw);
    g.restore(); g.restore();
  }
  function bubble(g, text, x, y, W, size) {
    g.save(); g.font = `400 ${size}px Londrina, sans-serif`; const w = g.measureText(text).width + size * 1.3, h = size * 1.75, bx = Math.max(8, Math.min(W - w - 8, x - w / 2));
    g.beginPath(); g.roundRect(bx, y - h, w, h, size * .5); g.moveTo(x - size * .4, y - 1); g.lineTo(x, y + size * .7); g.lineTo(x + size * .4, y - 1); g.fillStyle = INK; g.fill(); g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, bx + w / 2, y - h / 2 + 1); g.restore();
  }
  return { INK, PAPER, hash, land, ripples, ship, piece, bolt, goat, cart, troll, bubble };
})();
