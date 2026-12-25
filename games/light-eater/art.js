'use strict';
/* Everything on the table, drawn with paths. Each thing is drawn around 0, 0 at the size the caller scaled to. */
const Art = (() => {
  const C = { cream: '#fff3dc', red: '#d63c2b', ink: '#2a1512', green: '#12392f', brass: '#f0b83f', white: '#fffaf0', pea: '#7dbb2f' }, TAU = Math.PI * 2;
  const disc = (g, x, y, r, fill, line, w = 2) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
  const path = (g, d, fill, line, w = 2) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };

  /* The cloth. Its squares are measured along the cloth, so they crowd together where it dips. x0, y0: his middle in px, S: px per patch. */
  function cloth(g, W, H, x0, y0, S, m, hx, hy) {
    g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
    const far = Math.hypot(W, H) / S + 3, N = 420, tab = [];
    for (let i = 0; i <= N; i++) { const r = m + (far - m) * (i / N) ** 2; tab.push([Bent.depth(r, m), r]); }
    const pull = R => { let a = 0, b = N; if (R >= tab[N][0]) return R; while (b - a > 1) { const k = a + b >> 1; tab[k][0] <= R ? a = k : b = k; } const [p, q] = [tab[a], tab[b]]; return p[1] + (q[1] - p[1]) * (R - p[0]) / (q[0] - p[0] || 1); };
    const shift = Bent.depth(5, m) - 5, L = far;
    const line = (c, up, back) => { const n = 150; for (let i = 0; i <= n; i++) { const u = (i / n * 2 - 1) * (back ? -1 : 1), s = Math.sign(u) * u * u * L; let x = up ? c : s, y = up ? s : c; const R = Math.hypot(x, y) || 1e-6, r = pull(R + shift * R / (R + 3)) / R; x *= r; y *= r; g.lineTo(x0 + x * S, y0 - y * S); } };
    g.fillStyle = 'rgba(214,60,43,.52)';
    for (const up of [true, false]) { const o = up ? hx : hy; for (let k = Math.floor(o - L); k < o + L; k++) { const c = k + .25 - o; g.beginPath(); line(c, up, false); line(c + .5, up, true); g.closePath(); g.fill(); } }
    /* the pit */
    const e = m * S, sh = g.createRadialGradient(x0, y0, e, x0, y0, e * 4.6);
    for (let i = 0; i <= 10; i++) { const u = i / 10, r = 1 + 3.6 * u * u, z = Math.sqrt(1 / Math.max(.05, r - 1 + .05)); sh.addColorStop((r - 1) / 3.6, `rgba(60,8,12,${(Math.min(.78, .2 * z) * (1 - (r - 1) / 3.6)).toFixed(3)})`); }
    g.fillStyle = sh; g.beginPath(); g.arc(x0, y0, e * 4.6, 0, TAU); g.fill();
  }

  /* The gentleman. e: px from his middle to his edge. Nothing of his face is known. chew: 0 to 1, up: how far the cutlery is raised. */
  function gent(g, x, y, e, { chew = 0, t = 0, calm = 1, hat = true } = {}) {
    g.save(); g.translate(x, y); const k = e / 40; g.save(); g.scale(k, k);
    /* napkin */
    path(g, 'M-34 20C-26 42 -12 50 0 47C12 50 26 42 34 20L45 45C32 58 18 66 3 71L0 63L-3 71C-18 66 -32 58 -45 45Z', C.white, C.ink, 2.4);
    path(g, 'M-31 43L-25 55M31 43L25 55M-14 51L-12 62M14 51L12 62', null, '#d9c7a5', 2.2);
    g.restore();
    disc(g, 0, 0, e, '#060304'); g.strokeStyle = 'rgba(255,214,140,.5)'; g.lineWidth = Math.max(1, e * .035); g.beginPath(); g.arc(0, 0, e, 0, TAU); g.stroke();
    g.scale(k, k);
    /* bow tie */
    path(g, 'M0 40L-17 31V50ZM0 40L17 31V50Z', '#1f6b58', C.ink, 2.4); disc(g, 0, 40, 4.6, '#1f6b58', C.ink, 2.2);
    /* moustache, chewing */
    g.save(); g.translate(0, 15 + Math.sin(t * 26) * 2.6 * chew); g.scale(1 + .1 * Math.sin(t * 26) * chew, 1);
    path(g, 'M0 -3C-6 -9 -15 -8 -20 -2C-23 2 -29 1 -28 -6C-36 -1 -34 9 -24 10C-14 11 -5 7 0 2C5 7 14 11 24 10C34 9 36 -1 28 -6C29 1 23 2 20 -2C15 -8 6 -9 0 -3Z', C.white, '#8f7f70', 1.2); g.restore();
    /* monocle and brow */
    const pop = chew * 5; path(g, `M25 ${-6 + pop * .5}C33 6 36 18 30 31`, null, C.brass, 1.8);
    disc(g, 14, -9 + pop * .4, 10.5, 'rgba(255,255,255,.13)', C.brass, 3); path(g, `M8 ${-11 + pop * .4}C9 -15 12 -16 14 -16`, null, 'rgba(255,255,255,.8)', 2);
    path(g, `M-23 ${-14 - pop}C-17 -19 -10 -18 -6 -14`, null, C.white, 4.6); path(g, `M5 ${-23 - pop}C11 -28 19 -27 24 -22`, null, C.white, 4.6);
    /* bowler hat */
    if (hat) { g.save(); g.translate(-7, -33 - chew * 4); g.rotate(-.15); path(g, 'M-24 0C-27 -34 27 -34 24 0Z', '#4a2a33', C.ink, 2.4); path(g, 'M-24.4 -8C-10 -3 10 -3 24.4 -8L24 1C8 5 -8 5 -24 1Z', C.brass, C.ink, 1.6); path(g, 'M-39 -5C-37 6 -18 8 0 8C18 8 37 6 39 -5C28 2 14 2 0 2C-14 2 -28 2 -39 -5Z', '#4a2a33', C.ink, 2.4); path(g, 'M-14 -18C-11 -23 -6 -25 0 -25', null, 'rgba(255,255,255,.4)', 2.6); g.restore(); }
    /* gloves with cutlery */
    if (calm > .02) { g.globalAlpha = calm; for (const s of [-1, 1]) { g.save(); g.translate(s * (58 + 7 * (1 - calm)), 18 + Math.sin(t * 2 + s) * 1.5 - chew * 4); g.scale(s, 1); g.rotate(-.16);
      if (s < 0) path(g, 'M0 8V-20M-6 -38V-27C-6 -20 6 -20 6 -27V-38M0 -38V-22', null, C.ink, 6.4), path(g, 'M0 8V-20M-6 -38V-27C-6 -20 6 -20 6 -27V-38M0 -38V-22', null, '#dfe5e4', 3);
      else path(g, 'M-2 8V-12L-3 -40C6 -36 7 -20 3 -12V8Z', '#dfe5e4', C.ink, 2.2);
      path(g, 'M-10 1C-12 -7 10 -9 11 -1C15 1 14 8 11 10C11 18 -9 19 -10 11C-13 9 -13 3 -10 1Z', C.white, C.ink, 2.4); path(g, 'M-3 4H10M-3 9H9', null, '#cdbb9b', 1.7); g.restore(); } g.globalAlpha = 1; }
    g.restore();
  }

  const lamp = (g, dir, on) => { g.save(); disc(g, 0, 0, 13, '#1f6b58', C.ink, 2.4); disc(g, 0, 0, 5, C.brass); g.rotate(dir); path(g, 'M2 -8L20 -15C24 -8 24 8 20 15L2 8Z', '#2b8a70', C.ink, 2.4); path(g, 'M20 -13C25 -7 25 7 20 13Z', on ? '#fff3a0' : '#ffe08a', C.ink, 1.8); g.restore(); };
  const spoon = (g, dir) => { g.save(); g.rotate(dir); path(g, 'M-12 0H-52', null, C.ink, 9); path(g, 'M-12 0H-52', null, '#dfe5e4', 5); g.beginPath(); g.ellipse(0, 0, 17, 13.5, 0, 0, TAU); g.fillStyle = '#dfe5e4'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.stroke(); g.beginPath(); g.ellipse(1, 1, 12, 9, 0, 0, TAU); g.fillStyle = '#b8c4c3'; g.fill(); g.restore(); };
  const pea = (g, fear = 0) => { disc(g, 0, 0, 10.5, C.pea, '#2f4a0d', 2.2); disc(g, -3.6, -4.4, 2.6, '#c3e67c'); disc(g, -3.4, -.6, 1.6 + fear * .5, C.ink); disc(g, 3.8, -.6, 1.6 + fear * .5, C.ink); if (fear > .4) disc(g, .2, 5, 2.2, C.ink); else path(g, 'M-2.6 3.6C-1 5.8 1.6 5.8 3 3.6', null, C.ink, 1.7); };
  /* A guest's place. kind: glass for light, bowl for peas. */
  function plate(g, lit, bowl, r = 20) {
    disc(g, 1.5, 3, r, 'rgba(60,10,10,.25)'); disc(g, 0, 0, r, bowl ? '#3f7fb5' : C.white, C.ink, 2.4); disc(g, 0, 0, r * .7, bowl ? '#cfe6f2' : '#f7ead0', bowl ? '#2c5e8a' : '#e2cfa8', 1.6);
    if (bowl) { if (lit) { g.save(); pea(g); g.restore(); } return; }
    if (lit) { g.save(); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); path(g, `M0 ${-r - 5}V${-r - 12}`, null, C.ink, 6); path(g, `M0 ${-r - 5}V${-r - 12}`, null, '#ffd84d', 3); } g.restore(); }
    disc(g, 0, 0, r * .42, lit ? '#ffd84d' : '#bba98a', C.ink, 2); disc(g, -r * .13, -r * .14, r * .12, 'rgba(255,255,255,.8)');
  }
  const cherry = (g, got) => { g.globalAlpha *= got ? .3 : 1; path(g, 'M-5 4C-3 -4 1 -9 7 -12C7 -6 7 -1 6 5', null, '#3d6b1d', 2.6); path(g, 'M7 -12C1 -16 -6 -14 -8 -10C-3 -7 3 -8 7 -12Z', '#5b9a2c', C.ink, 1.5); disc(g, -6, 7, 6.6, '#d4122f', C.ink, 2); disc(g, 7, 8, 6.6, '#d4122f', C.ink, 2); disc(g, -8, 5, 1.8, '#ff9aa6'); disc(g, 5, 6, 1.8, '#ff9aa6'); };
  const CHERRY = '<svg viewBox="-16 -18 32 34" role="img" aria-label="Cherry"><path d="M-5 4C-3 -4 1 -9 7 -12C7 -6 7 -1 6 5" fill="none" stroke="#3d6b1d" stroke-width="2.6"/><path d="M7 -12C1 -16 -6 -14 -8 -10C-3 -7 3 -8 7 -12Z" fill="#5b9a2c"/><circle cx="-6" cy="7" r="6.8" fill="#d4122f" stroke="#2a1512" stroke-width="1.6"/><circle cx="7" cy="8" r="6.8" fill="#d4122f" stroke="#2a1512" stroke-width="1.6"/></svg>';
  /* age: 0 fresh, 1 at the end of what it can take or needs */
  const items = {
    ice(g, age) { const a = Math.min(1, age), s = 1 - .45 * a; if (a > .3) { g.beginPath(); g.ellipse(0, 19, 7 + 12 * a, 3 + 3 * a, 0, 0, TAU); g.fillStyle = '#ff9fb4'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.8; g.stroke(); } path(g, 'M-10 -1H10L0 21Z', '#e6a24a', C.ink, 2.2); path(g, 'M-6 0L4 12M6 0L-4 12', null, '#b36f22', 1.4); disc(g, 0, -4 - 4 * s, 12 * s, '#ffb3c4', C.ink, 2.2); disc(g, -3, -8 - 4 * s, 2.6, '#ffe2e9'); },
    egg(g, age) { path(g, 'M-11 4C-11 16 11 16 11 4L9 4H-9ZM-3 13V18H-8V21H8V18H3V13Z', '#3f7fb5', C.ink, 2.2); path(g, 'M-9.5 5C-11 -8 -5 -16 0 -16C5 -16 11 -8 9.5 5Z', '#f8dfc0', C.ink, 2.2); },
    cheese(g, age) { path(g, 'M-17 4L10 -11C15 -8 17 -2 17 4Z', '#ffe08a', C.ink, 2.2); path(g, 'M-17 4H17V15H-17Z', '#f6bd3c', C.ink, 2.2); disc(g, -7, 10, 2.6, '#c98a18'); disc(g, 5, 9, 3.2, '#c98a18'); disc(g, 6, -2, 2, '#e0a52c'); if (age > .5) { disc(g, 13, 13, 2.2, '#6f9a57'); disc(g, -14, 6, 1.7, '#6f9a57'); } },
    watch(g, own) { path(g, 'M-4 -17H4V-12H-4Z', C.brass, C.ink, 2); disc(g, 0, 0, 14, C.white, C.ink, 5.5); disc(g, 0, 0, 14, null, C.brass, 2.4); g.save(); g.rotate(own / 60 * TAU); path(g, 'M0 2V-10', null, C.red, 2.6); g.restore(); disc(g, 0, 0, 2, C.ink); },
  };
  const wing = (g, t) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(-.2 + .25 * Math.sin(t * 16)); path(g, 'M14 -3C22 -16 34 -15 36 -10C33 -9 34 -5 31 -4C31 0 27 2 24 1C21 5 16 4 14 3Z', C.white, C.ink, 2); g.restore(); } };

  /* The colour of light, dark once it is past what an eye can see. */
  function hue(nm) {
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    const dim = nm > 690 ? Math.max(.22, 1 - (nm - 690) / 110) : 1; return `rgb(${[r, g, b].map(v => Math.round((40 + 215 * Math.min(1, Math.max(0, v))) * dim)).join()})`;
  }
  return { C, CHERRY, disc, path, cloth, gent, lamp, spoon, pea, plate, cherry, items, wing, hue };
})();
