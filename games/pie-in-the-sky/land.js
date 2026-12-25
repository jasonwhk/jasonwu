/* The coast below, painted in strips of 300 that join up. Late sun, so everything tall throws a long shadow. */
const Land = (() => {
  const TAU = Math.PI * 2, STRIP = 300;
  const LOOK = {
    beach: { sea: '#2cb3b8', shallow: '#74d9cb', foam: '#f2fff6', sand: '#f7dcb4', green: '#94c46c', shade: 'rgba(18,40,90,.25)', wave: '#d9fff4' },
    harbour: { sea: '#2b7fae', shallow: '#4fa3c4', foam: '#d9f0f5', sand: '#dcc7ab', green: '#b9a184', shade: 'rgba(20,16,80,.3)', wave: '#c4ecff' },
    salt: { sea: '#f2a3b3', shallow: '#f7c0c6', foam: '#fff3ea', sand: '#fff3ea', green: '#c9b4a4', shade: 'rgba(110,20,90,.24)', wave: '#fff' },
    lemon: { sea: '#3aa0a8', shallow: '#7cc7ba', foam: '#e9f7dc', sand: '#d9cf98', green: '#86b35c', shade: 'rgba(16,40,60,.28)', wave: '#e4fff4' },
    pier: { sea: '#25306e', shallow: '#354491', foam: '#6f7fcf', sand: '#4a3a72', green: '#3a2c60', shade: 'rgba(8,6,40,.4)', wave: '#aebcff' },
  };
  const rng = s => { s = (Math.abs(s * 48271 + 12345) % 2147483646) + 1; for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  /* where the land ends on the left (side -1) and right (side 1), Y counts up the coast */
  const edge = (k, Y, s) => { const q = s < 0 ? 0 : 2.6, w = { beach: [34, 52, 24], harbour: [34, 0, 0], salt: [-900, 0, 0], lemon: [96, 34, 18], pier: [-26, 26, 10] }[k]; let e = w[0] + w[1] * Math.sin(Y / 190 + q) + w[2] * Math.sin(Y / 71 + q * 2); if (k === 'harbour') e = 30 + 34 * Math.round(Math.sin(Math.floor(Y / 100) * 2.1 + q) * 1.4); if (k === 'pier' && s > 0) e = -900; return s < 0 ? e : 360 - e; };

  function strip(c, k, n, x0, x1) {
    const L = LOOK[k], top = (n + 1) * STRIP, y = Y => top - Y; c.lineJoin = c.lineCap = 'round';
    const dot = (x, Y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y(Y), r, 0, TAU); c.fill(); };
    const shade = (x, Y, r, h) => { c.strokeStyle = L.shade; c.lineWidth = r * 2; c.beginPath(); c.moveTo(x, y(Y)); c.lineTo(x + h, y(Y) + h * .62); c.stroke(); };
    const slab = (x, Y, w, d, h) => { c.fillStyle = L.shade; const a = x - w / 2, b = y(Y) - d / 2, u = h, v = h * .62; c.beginPath(); c.moveTo(a + w, b); c.lineTo(a + w + u, b + v); c.lineTo(a + w + u, b + d + v); c.lineTo(a + u, b + d + v); c.lineTo(a, b + d); c.lineTo(a + w, b + d); c.fill(); };
    const house = (x, Y, w, d, roof, dark, h = 13) => { slab(x, Y, w, d, h); const a = x - w / 2, b = y(Y) - d / 2; c.fillStyle = roof; c.fillRect(a, b, w, d); c.fillStyle = dark; if (w > d) c.fillRect(a, b + d / 2, w, d / 2); else c.fillRect(a + w / 2, b, w / 2, d); c.fillStyle = 'rgba(255,255,255,.35)'; if (w > d) c.fillRect(a, b + d / 2 - .8, w, 1.6); else c.fillRect(a + w / 2 - .8, b, 1.6, d); };
    const tree = (x, Y, r, f, g) => { shade(x, Y, r * .9, r * 1.7); dot(x, Y, r, f); dot(x - r * .25, Y + r * .28, r * .62, g); };
    const boat = (x, Y, l, a, col, sail) => { c.save(); c.translate(x, y(Y)); if (sail) { c.fillStyle = L.shade; c.beginPath(); c.moveTo(6, 4); c.lineTo(l * 1.5, l * .7); c.lineTo(l * .7, l * 1.1); c.fill(); } c.rotate(a); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-l * .3, l * .6); c.lineTo(-l * .6, l * 1.5); c.moveTo(l * .3, l * .6); c.lineTo(l * .6, l * 1.5); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(0, -l * .7); c.quadraticCurveTo(l * .42, -l * .1, l * .28, l * .6); c.lineTo(-l * .28, l * .6); c.quadraticCurveTo(-l * .42, -l * .1, 0, -l * .7); c.fill(); c.fillStyle = '#e9c99a'; c.fillRect(-l * .16, -l * .15, l * .32, l * .6); if (sail) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -l * .5); c.quadraticCurveTo(l * .75, 0, l * .1, l * .5); c.fill(); } c.restore(); };
    const parasol = (x, Y, r, a, b) => { shade(x, Y, r * .8, r * 1.7); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(x, y(Y)); c.arc(x, y(Y), r, i * TAU / 8, (i + 1) * TAU / 8); c.fill(); } };
    /* call f for spots from the neighbouring strips too, so nothing is cut at a join */
    const spots = (salt, per, f) => { for (let m = n - 1; m <= n + 1; m++) { const r = rng(m * 91 + salt), count = Math.round(per * (x1 - x0) / 360); for (let i = 0; i < count; i++) f(x0 + r() * (x1 - x0), m * STRIP + r() * STRIP, r); } };
    const dry = (x, Y, gap) => x < edge(k, Y, -1) - gap || x > edge(k, Y, 1) + gap, wet = (x, Y, gap) => x > edge(k, Y, -1) + gap && x < edge(k, Y, 1) - gap;

    c.fillStyle = L.sea; c.fillRect(x0, 0, x1 - x0, STRIP);
    if (k === 'salt') return salt(); 
    for (const s of [-1, 1]) for (const [d, f] of k === 'harbour' ? [[16, L.shallow], [0, L.sand]] : [[26, L.shallow], [5, L.foam], [0, L.sand], [k === 'lemon' ? -8 : -46, L.green]]) {
      c.fillStyle = f; c.beginPath(); const out = s < 0 ? x0 - 50 : x1 + 50; c.moveTo(out, -20); if (k === 'harbour') { for (let Y = top + 20; Y > top - STRIP - 20; Y--) c.lineTo(edge(k, Y, s) - s * d, y(Y)); } else for (let Y = top + 20; Y >= top - STRIP - 20; Y -= 8) c.lineTo(edge(k, Y, s) - s * d + Math.sin(Y / 23 + d) * (d > 0 ? 3 : 2), y(Y)); c.lineTo(out, STRIP + 20); c.fill();
    }
    if (k === 'beach') {
      spots(1, 26, (x, Y, r) => { const q = r(); if (dry(x, Y, 60)) { const g = 9 + q * 8; tree(x, Y, g, '#5a9a58', '#74b265'); } });
      spots(2, 3, (x, Y, r) => { if (dry(x, Y, 74)) house(x, Y, 34, 24, ['#f08a6a', '#fff', '#7fb7d8'][Math.floor(r() * 3)], 'rgba(90,40,90,.25)'); });
      spots(3, 46, (x, Y, r) => { const q = r(), g = r(); if (dry(x, Y, 9) && !dry(x, Y, 44)) { if (q < .45) parasol(x, Y, 9 + g * 3, '#fff', ['#ee5a5a', '#3f7de0', '#f08a2c'][Math.floor(g * 3)]); else { c.save(); c.translate(x, y(Y)); c.rotate(q * 6); c.fillStyle = ['#ff8fb8', '#6fb8f0', '#fff'][Math.floor(g * 3)]; c.fillRect(-4, -8, 8, 16); c.fillStyle = '#8a4f3a'; c.beginPath(); c.arc(0, -3, 2.2, 0, TAU); c.rect(-1.7, -2, 3.4, 8); c.fill(); c.restore(); } } });
      spots(4, 9, (x, Y, r) => { if (wet(x, Y, 10) && !wet(x, Y, 70)) { dot(x, Y, 6, '#ffffff66'); c.lineWidth = 3.4; c.strokeStyle = ['#ff6f91', '#ff9d3c'][Math.floor(r() * 2)]; c.beginPath(); c.arc(x, y(Y), 4.4, 0, TAU); c.stroke(); dot(x, Y, 2.2, '#8a4f3a'); } });
      spots(5, 1.4, (x, Y, r) => { if (wet(x, Y, 60)) boat(x, Y, 24 + r() * 8, r() - .5, ['#e8604a', '#f7f2e6', '#2f5fae'][Math.floor(r() * 3)], true); });
      spots(6, .8, (x, Y, r) => { if (wet(x, Y, 46)) { const w = 17 + r() * 13; for (const [d, f] of [[13, L.shallow], [4, L.foam], [0, '#8f8a7c']]) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y(Y), w + d, w * .7 + d, r(), 0, TAU); c.fill(); } dot(x - 4, Y + 3, w * .45, '#a9a493'); } });
    }
    if (k === 'harbour') {
      const roofs = [['#dd6f4e', '#c4583f'], ['#e98f5a', '#cf7447'], ['#c95a4c', '#ab463f'], ['#e2a878', '#c98d60']];
      for (let m = n - 1; m <= n + 1; m++) { const r = rng(m * 17 + 5); for (let gy = 0; gy < 7; gy++) for (let gx = Math.floor(x0 / 44); gx <= x1 / 44; gx++) { const Y = m * STRIP + 22 + gy * 42 + r() * 5, x = gx * 44 + 22 + r() * 5, q = r(), p = roofs[Math.floor(r() * 4)], tall = r(); if (!(dry(x, Y, 20) && dry(x, Y + 20, 20) && dry(x, Y - 20, 20))) continue; if (q < .1) { tree(x, Y, 13, '#55874e', '#6fa05c'); continue; } if (q > .965) { slab(x, Y, 24, 24, 54); house(x, Y, 24, 24, '#f3e2c4', '#d9c19c', 10); dot(x, Y, 8, '#4f8f8a'); continue; } house(x, Y, q < .5 ? 36 : 28, q < .5 ? 27 : 35, p[0], p[1], 10 + tall * 9); } }
      for (const s of [-1, 1]) { c.strokeStyle = '#a98d72'; c.lineWidth = 3; c.beginPath(); for (let Y = top + 8; Y > top - STRIP - 8; Y--) c.lineTo(edge(k, Y, s) + s * 1.5, y(Y)); c.stroke(); }
      spots(3, 11, (x, Y, r) => { const q = r(), col = ['#e8604a', '#f2ead8', '#2f6a5f', '#f0b04a'][Math.floor(r() * 4)]; if (wet(x, Y, 12) && !wet(x, Y, 34)) boat(x, Y, 19 + q * 8, x < 180 ? 1.57 : -1.57, col); });
      spots(4, 1.5, (x, Y, r) => { if (wet(x, Y, 66)) boat(x, Y, 32 + r() * 12, r() * .8 - .4, ['#f2ead8', '#c8433f'][Math.floor(r() * 2)], r() > .5); });
    }
    if (k === 'lemon') {
      c.lineWidth = 2; for (const s of [-1, 1]) for (let i = 1; i < 24; i++) { const d = i * 26; c.strokeStyle = i % 2 ? '#6e9c4c' : '#a3c873'; c.lineWidth = i % 2 ? 4 : 2.4; c.beginPath(); for (let Y = top + 20; Y >= top - STRIP - 20; Y -= 10) c.lineTo(edge(k, Y, s) + s * (d + Math.sin(Y / 60 + i * .5) * 6), y(Y)); c.stroke(); }
      for (let m = n - 1; m <= n + 1; m++) for (const s of [-1, 1]) for (let i = 1; i < 24; i++) { const r = rng(m * 37 + i * 7 + s); for (let j = 0; j < 11; j++) { const Y = m * STRIP + j * 27 + r() * 6, x = edge(k, Y, s) + s * (i * 26 + 13 + Math.sin(Y / 60 + i * .5) * 6), g = r(), p = r(); if (x < x0 - 20 || x > x1 + 20 || g < .3) continue; tree(x, Y, 8.5 + p * 2, '#437f4b', '#5c9a55'); for (let z = 0; z < 4; z++) dot(x + Math.cos(z * 1.9 + p * 6) * 5, Y + Math.sin(z * 1.9 + p * 6) * 5, 1.6, '#ffe14a'); } }
      spots(6, 1.6, (x, Y, r) => { if (dry(x, Y, 34)) house(x, Y, 34, 26, '#f3efe4', '#cfd4d2', 16); });
      spots(7, 1, (x, Y, r) => { if (wet(x, Y, 24)) boat(x, Y, 22, r() * 2 - 1, '#f2ead8', true); });
      /* a railway viaduct every few strips */
      for (let m = n - 1; m <= n + 1; m++) if (((m % 3) + 3) % 3 === 1) { const Y = m * STRIP + 150; c.fillStyle = L.shade; c.fillRect(x0, y(Y) + 14, x1 - x0, 22); c.fillStyle = '#e3cda6'; c.fillRect(x0, y(Y) - 11, x1 - x0, 22); c.fillStyle = '#c4a67c'; c.fillRect(x0, y(Y) + 8, x1 - x0, 3); c.strokeStyle = '#7a5a4c'; c.lineWidth = 1.4; for (let x = Math.floor(x0 / 7) * 7; x < x1; x += 7) { c.beginPath(); c.moveTo(x, y(Y) - 6); c.lineTo(x, y(Y) + 5); c.stroke(); } c.fillStyle = '#5b4a5a'; c.fillRect(x0, y(Y) - 4.5, x1 - x0, 1.6); c.fillRect(x0, y(Y) + 2.5, x1 - x0, 1.6); const tx = 60 + ((m * 131) % 200 + 200) % 200; for (let i = 0; i < 4; i++) { c.fillStyle = i ? '#d4553f' : '#2f4a5a'; c.beginPath(); c.roundRect(tx + i * 34, y(Y) - 8, 31, 15, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(tx + i * 34 + 3, y(Y) - 3, 25, 3); } }
    }
    if (k === 'pier') {
      /* a boardwalk up the right side, with rides on round platforms */
      const px = 292, w = 46, glow = (x, Y, r, f) => { const q = c.createRadialGradient(x, y(Y), 0, x, y(Y), r); q.addColorStop(0, f); q.addColorStop(1, f.slice(0, 7) + '00'); c.fillStyle = q; c.beginPath(); c.arc(x, y(Y), r, 0, TAU); c.fill(); };
      c.fillStyle = L.shade; c.fillRect(px - w / 2 + 16, 0, w, STRIP); const ride = [];
      for (let m = n - 1; m <= n + 1; m++) { const r = rng(m * 53 + 9); ride.push([px + (m % 2 ? -78 : 66), m * STRIP + 90, 46, Math.floor(r() * 3), m]); ride.push([px + 150 + r() * 40, m * STRIP + 210, 52, Math.floor(r() * 3), m + 7]); }
      const board = (x, Y, r) => { c.fillStyle = L.shade; c.beginPath(); c.arc(x + 14, y(Y) + 9, r + 5, 0, TAU); c.fill(); };
      for (const [x, Y, r] of ride) { board(x, Y, r); c.fillStyle = '#7a5276'; c.fillRect(Math.min(x, px), y(Y) - 11, Math.abs(x - px), 22); }
      c.fillStyle = '#7a5276'; c.fillRect(px - w / 2, 0, w, STRIP); c.strokeStyle = '#664266'; c.lineWidth = 1.3; for (let i = 0; i <= STRIP; i += 6) { c.beginPath(); c.moveTo(px - w / 2, i); c.lineTo(px + w / 2, i); c.stroke(); }
      for (const [x, Y, r, q, m] of ride) { dot(x, Y, r + 5, '#8f6288'); const C = [['#c8405f', '#e8c9a8'], ['#3b8fa3', '#e4d3c0'], ['#d88a3c', '#6a3d86']][q]; for (let i = 0; i < 16; i++) { c.fillStyle = C[i % 2]; c.beginPath(); c.moveTo(x, y(Y)); c.arc(x, y(Y), r - 5, i * TAU / 16, (i + 1) * TAU / 16); c.fill(); } dot(x, Y, 9, C[1]); glow(x, Y, r + 34, '#ffb36b40'); for (let i = 0; i < 16; i++) dot(x + Math.cos(i * TAU / 16) * (r - 1), Y + Math.sin(i * TAU / 16) * (r - 1), 1.9, '#ffe9a8'); }
      for (let Y = Math.floor((top - STRIP) / 50) * 50 - 50; Y < top + 50; Y += 50) for (const s of [-1, 1]) { glow(px + s * w / 2, Y, 26, '#ffc46b55'); dot(px + s * w / 2, Y, 2.6, '#fff0b8'); }
      for (let m = n - 1; m <= n + 1; m++) { const r = rng(m * 71 + 3); for (const h of [0, 1, 2]) { const Y = m * STRIP + 30 + h * 100 + r() * 30, f = ['#c8405f', '#3b8fa3', '#d88a3c'][Math.floor(r() * 3)]; slab(px + (h % 2 ? 10 : -10), Y, 18, 22, 9); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#e8d5c4' : f; c.fillRect(px + (h % 2 ? 1 : -19) + i * 4.5, y(Y) - 11, 4.5, 22); } } }
      spots(5, 5, (x, Y, r) => { if (dry(x, Y, 16)) { house(x, Y, 32, 24, '#5d4a86', '#4a3a70'); c.fillStyle = '#ffd98a'; c.fillRect(x - 10, y(Y) + 12, 5, 3); c.fillRect(x + 4, y(Y) + 12, 5, 3); glow(x, Y - 14, 18, '#ffc46b44'); } });
      spots(6, 1.3, (x, Y, r) => { if (wet(x, Y, 40) && x < 180) { boat(x, Y, 24, r() - .5, '#8f86b8'); glow(x, Y, 20, '#ffe9a855'); } });
      spots(8, 9, (x, Y, r) => { if (wet(x, Y, 30) && x < 250) { c.strokeStyle = 'rgba(190,205,255,.28)'; c.lineWidth = 1.6; const l = 6 + r() * 16; c.beginPath(); c.moveTo(x - l, y(Y)); c.quadraticCurveTo(x, y(Y) - 3, x + l, y(Y)); c.stroke(); } });
    }

    function salt() {
      const pan = ['#f3a3b4', '#ee8aa4', '#f8c4c8', '#e67595', '#fadcd6', '#b9d3d6', '#f0b2a8'];
      c.fillStyle = L.foam; c.fillRect(x0, 0, x1 - x0, STRIP); const all = [];
      for (let m = n - 1; m <= n + 1; m++) for (const [row, h] of [[0, 120], [120, 80], [200, 100]]) { const r = rng(m * 29 + row), off = (m * 57 + row) % 90; for (let x = Math.floor((x0 - 200) / 90) * 90 + off - 90; x < x1;) { const w = 60 + r() * 90; all.push([x, m * STRIP + row, w, h, pan[Math.floor(r() * 7)], r(), r(), r()]); x += w; } }
      for (const [x, Y, w, h, f, a, b] of all) { c.save(); c.beginPath(); c.roundRect(x + 3, y(Y + h) + 3, w - 6, h - 6, 4); c.fillStyle = f; c.fill(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + w * a, y(Y + h * b), 20 + i * 22, 12 + i * 15, a * 3, 0, TAU); c.stroke(); } c.restore(); }
      for (const [x, Y, w, h, , a, b, d] of all) {
        if (a < .22) for (let i = 0; i < 3; i++) { const u = x + 20 + i * 24, v = Y + 22 + b * 20; if (u > x + w - 14) break; shade(u, v, 7, 18); dot(u, v, 11, '#ffffff'); dot(u + 3, v - 2, 7, '#ecdfe6'); }
        else if (a < .5) for (let i = 0; i < 7; i++) { const u = x + 14 + ((i * 37 + b * 90) % (w - 24)), v = Y + 14 + ((i * 23 + d * 60) % (h - 26)); c.strokeStyle = L.shade; c.lineWidth = 2; c.beginPath(); c.moveTo(u, y(v)); c.lineTo(u + 12, y(v) + 7); c.stroke(); c.fillStyle = L.shade; c.beginPath(); c.ellipse(u + 14, y(v) + 9, 5, 3, .5, 0, TAU); c.fill(); c.fillStyle = '#ff5f86'; c.beginPath(); c.ellipse(u, y(v), 5.4, 3.4, b * 3 + i, 0, TAU); c.fill(); dot(u + Math.cos(b * 3 + i) * 7, v - Math.sin(b * 3 + i) * 7, 1.7, '#ff5f86'); }
        else if (a > .9) house(x + w / 2, Y + h / 2, 30, 24, '#d9694f', '#b9503f');
      }
    }
  }
  return { LOOK, STRIP, strip };
})();
