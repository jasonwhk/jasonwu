/* Everything that flies, drawn from above around 0,0. Birds and pies face up unless it says otherwise. */
const Art = (() => {
  const INK = '#2b1640', CREAM = '#fff6e2', TAU = Math.PI * 2;
  const path = (c, f, w = 2.4) => { c.fillStyle = f; c.lineWidth = w; c.strokeStyle = INK; if (f) c.fill(); if (w) c.stroke(); };
  const oval = (c, x, y, rx, ry, f, w, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); path(c, f, w); };
  const box = (c, x, y, w, h, r, f, l) => { c.beginPath(); c.roundRect(x, y, w, h, r); path(c, f, l); };
  const line = (c, w, col, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  const both = (c, f) => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); f(s); c.restore(); } };

  /* f is the wing beat, -1 up to 1 down */
  function wing(c, span, chord, f, col, tip) {
    const k = 1 - Math.abs(f) * .16, y = -f * chord * .35, w = span * k;
    const shape = () => { c.beginPath(); c.moveTo(0, -chord * .5); c.quadraticCurveTo(w * .28, -chord * 1.05 + y * .4, w * .5, -chord * .85 + y); c.quadraticCurveTo(w * .85, -chord * .6 + y, w, chord * .35 + y * 1.8); c.quadraticCurveTo(w * .7, chord * .12 + y, w * .48, chord * .3 + y * .6); c.quadraticCurveTo(w * .2, chord * .35, 0, chord * .7); c.closePath(); };
    shape(); path(c, col, 0); c.save(); shape(); c.clip(); c.fillStyle = tip; c.beginPath(); c.moveTo(w * .74, -chord * 2); c.lineTo(w * .66, chord * 2); c.lineTo(w * 1.2, chord * 2); c.lineTo(w * 1.2, -chord * 2); c.fill(); c.restore(); shape(); path(c, null, 2.2);
  }
  function gull(c, f = 0, ace = false) {
    both(c, () => { c.save(); c.translate(3, -1); wing(c, 25, 11, f, ace ? '#ffd9d2' : '#c3cfe0', INK); c.restore(); });
    c.beginPath(); c.moveTo(-3, 8); c.lineTo(-7, 19); c.lineTo(0, 16.5); c.lineTo(7, 19); c.lineTo(3, 8); path(c, '#fff', 2);
    oval(c, 0, 1, 6.5, 11, '#fff', 2.2);
    if (ace) { c.beginPath(); c.moveTo(-5, -5); c.quadraticCurveTo(-11, 3 + f * 2, -9, 12); c.lineTo(-4, 8); c.lineTo(0, -3); path(c, '#e6263c', 1.8); }
    c.beginPath(); c.moveTo(-3.2, -15); c.lineTo(0, -23); c.lineTo(3.2, -15); path(c, '#ff9d1e', 1.8);
    oval(c, 0, -11, 6, 6, '#fff', 2.2); if (ace) { c.beginPath(); c.ellipse(0, -7.5, 6.4, 3.2, 0, 0, TAU); path(c, '#e6263c', 1.8); }
    both(c, () => { c.fillStyle = INK; c.beginPath(); c.arc(2.8, -12.5, 1.3, 0, TAU); c.fill(); line(c, 1.5, INK, 1, -15.2, 4.6, -14.2); });
  }
  function gannet(c, f = 0, set = 0) {
    both(c, () => { c.save(); c.translate(2, 0); c.rotate(set * .85); wing(c, 27 - set * 4, 9, f * (1 - set), '#fff', INK); c.restore(); });
    c.beginPath(); c.moveTo(-3, 8); c.lineTo(0, 24); c.lineTo(3, 8); path(c, '#fff', 2); oval(c, 0, 0, 6, 13, '#fff', 2.2);
    c.beginPath(); c.moveTo(-3, -18); c.lineTo(0, -31); c.lineTo(3, -18); path(c, '#8fb7d9', 1.8); oval(c, 0, -14, 5.4, 6.5, '#ffb84d', 2.2);
    both(c, () => { oval(c, 2.6, -16, 1.8, 1.8, '#dff', 1.2); });
  }
  const chips = (c, n, x, y, spread) => { for (let i = 0; i < n; i++) { c.save(); c.translate(x + (i - (n - 1) / 2) * spread, y + (i % 2) * 3); c.rotate((i - (n - 1) / 2) * .13); box(c, -2, -8, 4, 13, 1, '#ffd23a', 1.4); c.restore(); } };
  function bag(c, f = 0) {
    c.save(); c.translate(0, 9); c.rotate(Math.PI); chips(c, 5, 0, -10, 5); c.beginPath(); c.moveTo(-15, -9); c.lineTo(15, -9); c.lineTo(11, 15); c.lineTo(-11, 15); c.closePath(); path(c, '#fff', 0); c.save(); c.clip(); c.fillStyle = '#ee3d52'; for (let i = -2; i < 3; i++) c.fillRect(i * 8 - 2, -10, 4, 30); c.restore(); path(c, null, 2.2); c.restore();
    c.save(); c.translate(0, -8); c.scale(.92, .92); gull(c, f); c.restore();
  }
  /* These three hang upright and look down at you. */
  function brolly(c, f = 0, a = 0) {
    c.save(); c.translate(0, 13); c.rotate(Math.PI); gull(c, f); c.restore();
    c.save(); c.translate(0, -5); c.rotate(a); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, 0); const p = i * TAU / 8, q = p + TAU / 8, m = p + TAU / 16; c.lineTo(Math.cos(p) * 24, Math.sin(p) * 24); c.quadraticCurveTo(Math.cos(m) * 20, Math.sin(m) * 20, Math.cos(q) * 24, Math.sin(q) * 24); c.closePath(); path(c, i % 2 ? '#fff' : '#8a4fd8', 1.8); } oval(c, 0, 0, 3, 3, '#ffb84d', 1.8); c.restore();
  }
  function tub(c, f = 0) {
    both(c, () => { c.beginPath(); c.moveTo(18, -14); c.lineTo(48, -5 + f * 2); c.quadraticCurveTo(52, 2, 47, 10 + f * 2); c.lineTo(18, 10); c.closePath(); path(c, '#ff7a45', 2.4); line(c, 3, '#fff', 30, -8 + f, 30, 8 + f); line(c, 3, '#fff', 40, -5 + f, 40, 8 + f); });
    oval(c, 0, 0, 25, 34, '#fff', 2.6); oval(c, 0, 0, 18.5, 27, '#7fd8ee', 2);
    for (const [x, y, r] of [[-9, 14, 6], [-1, 19, 7], [9, 15, 5.5], [-11, 4, 4], [11, 5, 4.5]]) oval(c, x, y, r, r, '#fff', 0);
    box(c, -6, 27, 12, 8, 3, '#f0b429', 1.8); oval(c, 0, -10, 9, 10, '#fff', 2.2); c.beginPath(); c.moveTo(-3.5, -3); c.lineTo(0, 7); c.lineTo(3.5, -3); path(c, '#ff9d1e', 1.8);
    c.beginPath(); c.arc(0, -13, 10, Math.PI * .95, TAU * 1.025); path(c, '#ff8fb8', 2.2); both(c, () => { c.fillStyle = INK; c.beginPath(); c.arc(4, -8, 1.6, 0, TAU); c.fill(); });
  }

  /* Doris. belly 0 to 1 fills her pouch. */
  function doris(c, f = 0, belly = 0, open = 0) {
    both(c, () => { c.beginPath(); c.moveTo(2, 20); c.lineTo(7, 33); c.lineTo(11, 31); c.lineTo(7, 18); path(c, '#ff8a3c', 2); });
    both(c, () => { c.save(); c.translate(5, 0); wing(c, 45, 19, f, '#ffe3da', INK); c.restore(); c.save(); c.translate(5, 0); line(c, 1.6, '#f3b7ae', 8, 2, 17, 1 - f * 2, 26, 1 - f * 4); c.restore(); });
    c.beginPath(); c.moveTo(-7, 16); c.lineTo(-9, 27); c.quadraticCurveTo(0, 32, 9, 27); c.lineTo(7, 16); path(c, '#ffe3da', 2.2);
    oval(c, 0, 4, 12, 18, '#fff1ea', 2.4);
    c.save(); c.translate(0, 13); both(c, () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -8, 11, 0); c.quadraticCurveTo(10, 7, 0, 0); path(c, '#3f7de0', 1.6); }); oval(c, 0, 0, 2.6, 2.6, '#3f7de0', 1.6); c.restore();
    const w = 5.5 + belly * 9 + open * 4, l = -46; c.beginPath(); c.moveTo(-4, -20); c.bezierCurveTo(-w * 1.25, -26, -w * 1.1, -36, 0, l); c.bezierCurveTo(w * 1.1, -36, w * 1.25, -26, 4, -20); c.closePath(); path(c, '#ff8a3c', 2.2);
    if (open < .5) { c.beginPath(); c.moveTo(-3.6, -19); c.lineTo(-1.8, l + 1); c.quadraticCurveTo(0, l - 3, 1.8, l + 1); c.lineTo(3.6, -19); c.closePath(); path(c, '#ffcf4a', 1.8); }
    oval(c, 0, -15, 8.5, 9, '#fff1ea', 2.4);
    c.beginPath(); c.moveTo(-4, -8); c.quadraticCurveTo(-13, -3 + f, -13, 6 + f * 2); c.lineTo(-7, 3); c.quadraticCurveTo(-4, 6, -2, 9 - f * 2); c.lineTo(2, -7); path(c, '#e6263c', 1.8);
    c.beginPath(); c.arc(0, -13.5, 9, -.15, Math.PI + .15); c.quadraticCurveTo(0, -21, 9, -14.8); path(c, '#e6263c', 2.2); c.fillStyle = '#fff'; for (const [x, y] of [[-4.5, -11], [0, -8], [4.5, -11], [0, -13.5]]) { c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill(); }
    both(c, () => oval(c, 5.2, -19, 2, 2, INK, 0));
  }
  function duckling(c, f = 0) {
    both(c, () => { c.beginPath(); c.ellipse(9, 1 - f, 7, 4, .3 - f * .4, 0, TAU); path(c, '#ffe08a', 1.8); }); oval(c, 0, 2, 7, 9, '#ffe08a', 2); c.beginPath(); c.moveTo(-3, -11); c.lineTo(0, -17); c.lineTo(3, -11); path(c, '#ff8a3c', 1.6); oval(c, 0, -7, 6, 6, '#ffe08a', 2);
    c.beginPath(); c.moveTo(-6, -7); c.lineTo(-3, -4.5); c.lineTo(0, -7); c.lineTo(3, -4.5); c.lineTo(6, -7); c.arc(0, -6, 6.2, 0, Math.PI); path(c, '#fff', 1.6);
  }

  function pie(c, k, r) {
    if (k === 'crumb') { oval(c, 0, 0, r, r, '#e7a052', 1.6); oval(c, 0, 0, r * .55, r * .55, '#5a56d6', 0); return; }
    c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, q = r * (1 + Math.cos(a * 12) * .06); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); path(c, '#e7a052', Math.min(3, 1.2 + r * .08));
    const q = r * .74; oval(c, 0, 0, q, q, k === 'lemon' ? '#ffe14a' : '#d81e3f', 0); c.save(); c.beginPath(); c.arc(0, 0, q, 0, TAU); c.clip();
    if (k === 'lemon') { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; oval(c, Math.cos(a) * q * .55, Math.sin(a) * q * .55, q * .3, q * .3, '#fff', 0); } oval(c, 0, 0, q * .32, q * .32, '#fff', 0); }
    else for (const s of [-.62, 0, .62]) { line(c, r * .17, '#f6c27a', s * q, -r, s * q, r); line(c, r * .17, '#f6c27a', -r, s * q, r, s * q); }
    c.restore();
  }
  /* What the gulls drop: all of it has a white edge, so it shows on every ground. */
  function shot(c, k) {
    const edge = () => { c.lineWidth = 5.4; c.strokeStyle = '#fff'; c.stroke(); };
    if (k === 'chip') { c.beginPath(); c.roundRect(-2.6, -7.5, 5.2, 15, 1.4); edge(); path(c, '#ffcf26', 2); c.fillStyle = '#fff2a8'; c.fillRect(-1.2, -5.5, 1.3, 9); }
    if (k === 'pea') { c.beginPath(); c.arc(0, 0, 5, 0, TAU); edge(); path(c, '#6fd62c', 2); c.fillStyle = '#e6ffb5'; c.beginPath(); c.arc(-1.5, -1.7, 1.4, 0, TAU); c.fill(); }
    if (k === 'red') { c.beginPath(); c.arc(0, 0, 6, 0, TAU); edge(); path(c, '#ff2f3f', 2); c.fillStyle = '#ffc2bd'; c.beginPath(); c.arc(-1.8, -2, 1.6, 0, TAU); c.fill(); }
  }
  function gift(c, k) {
    c.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU, q = 21 + Math.cos(a * 14) * 1.7; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); path(c, '#fff', 2.4);
    if (k === 'tea') { c.beginPath(); c.arc(9, 0, 5.5, -1.4, 1.4); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#3f7de0'; c.stroke(); box(c, -10, -8.5, 18, 17, 4, '#3f7de0', 2.2); oval(c, -1, -4.5, 6.5, 3, '#c4703a', 1.6); }
    else if (k === 'duck') { c.save(); c.translate(0, 3); duckling(c); c.restore(); } else pie(c, k, 14);
  }

  /* ---- bosses, looking down the screen ---- */
  const prop = (c, x, y, r, t) => { c.save(); c.translate(x, y); c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.rotate(t * 21); box(c, -r, -2.4, r * 2, 4.8, 2.4, CREAM, 1.8); oval(c, 0, 0, 4, 4, '#f0b429', 1.8); c.restore(); };
  const face = (c, f, k = 1) => { c.save(); c.rotate(Math.PI); c.scale(k, k); gull(c, f); c.restore(); };
  const B = {
    tub(c, b, t) {
      for (const p of b.parts) if (!p.dead) { line(c, 4.6, INK, p.x * .5, p.y * .8, p.x, p.y); line(c, 2, '#ffd9a0', p.x * .5, p.y * .8, p.x, p.y); }
      oval(c, 0, -4, 47, 74, '#ff8fb8', 3); oval(c, 0, -4, 40, 67, '#fff', 0); oval(c, 0, -4, 35, 61, '#6fd0ec', 2.4);
      for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 13 + (i * 7) % 20, r = 6 + (i % 4) * 2.4; oval(c, Math.cos(a) * q * .95, 16 + Math.sin(a) * q * 1.2 + Math.sin(t * 2 + i) * 1.5, r, r, i % 3 ? '#fff' : '#e4f8ff', 0); }
      c.save(); c.translate(17, 34 + Math.sin(t * 2) * 2); c.rotate(.4); oval(c, 0, 0, 9, 7, '#ffd23a', 2); oval(c, 0, 7, 5, 5, '#ffd23a', 2); c.beginPath(); c.moveTo(-2, 11); c.lineTo(0, 15); c.lineTo(2, 11); path(c, '#ff7a2c', 1.4); c.restore();
      oval(c, 0, -26, 19, 21, '#fff', 2.6); both(c, () => { oval(c, 7.5, -20, 4, 4.6, '#fff', 1.8); c.fillStyle = INK; c.beginPath(); c.arc(7, -18.5, 2, 0, TAU); c.fill(); line(c, 2.6, INK, 3, -25, 12, -27.5); });
      c.beginPath(); c.moveTo(-6, -15); c.quadraticCurveTo(0, 8, 6, -15); path(c, '#ff9d1e', 2.2);
      c.beginPath(); c.moveTo(-30, -31); c.quadraticCurveTo(-20, -57, 0, -56); c.quadraticCurveTo(20, -57, 30, -31); c.quadraticCurveTo(0, -43, -30, -31); path(c, '#2f4fb8', 2.6); line(c, 2.6, '#ffd23a', -26, -35, -14, -41, 0, -43, 14, -41, 26, -35); oval(c, 0, -48, 5, 5, '#ffd23a', 1.8);
      line(c, 9, INK, 0, 58, 0, 74); line(c, 5, '#f0b429', 0, 56, 0, 74); oval(c, 0, 77, 15, 7, '#f0b429', 2.4); c.fillStyle = INK; for (let i = -2; i < 3; i++) { c.beginPath(); c.arc(i * 5, 78, 1.2, 0, TAU); c.fill(); }
      for (const p of b.parts) if (!p.dead) { c.save(); c.translate(p.x, p.y); if (p.flash > 0) c.scale(1.15, 1.15); face(c, Math.sin(t * 13 + p.x + p.y), 1); c.restore(); }
    },
    shop(c, b, t) {
      for (const p of b.parts) { const s = Math.sign(p.x); line(c, 13, INK, s * 60, 4, p.x, p.y); line(c, 8, '#9fb0c8', s * 60, 4, p.x, p.y); }
      prop(c, -52, -56, 26, t); prop(c, 52, -56, 26, -t);
      box(c, -76, -48, 152, 72, 7, '#2f8f8a', 3); box(c, -68, -41, 136, 42, 4, '#277a76', 0);
      /* the neon haddock on the roof */
      c.save(); c.translate(0, -21); const on = Math.sin(t * 5) > -.6; c.beginPath(); c.moveTo(-44, 0); c.quadraticCurveTo(-14, -24, 24, -3); c.lineTo(45, -16); c.lineTo(40, 0); c.lineTo(45, 16); c.lineTo(24, 3); c.quadraticCurveTo(-14, 24, -44, 0); path(c, on ? '#ff5d7c' : '#a83a63', 2.6); c.lineWidth = 2; c.strokeStyle = on ? '#fff' : '#ff9db0'; c.beginPath(); c.arc(-24, 0, 9, -1.1, 1.1); c.stroke(); c.beginPath(); c.arc(-6, 0, 7, -1.1, 1.1); c.stroke(); c.beginPath(); c.arc(7, 0, 5, -1.1, 1.1); c.stroke(); oval(c, -32, -3, 2.6, 2.6, INK, 0); c.restore();
      /* the counter, three gulls in paper hats, and the awning */
      box(c, -66, 16, 132, 24, 3, '#5a2c4c', 2.6); for (const x of [-42, 0, 42]) { c.save(); c.translate(x, 28 + Math.sin(t * 6 + x) * 1.5); oval(c, 0, 0, 11, 11, '#fff', 2.2); c.beginPath(); c.moveTo(-4, 4); c.lineTo(0, 15); c.lineTo(4, 4); path(c, '#ff9d1e', 1.8); both(c, () => { oval(c, 4.5, 0, 1.7, 1.7, INK, 0); line(c, 2, INK, 2, -3, 8, -4.6); }); c.restore(); }
      for (let i = 0; i < 11; i++) { const x = -82 + i * 15; c.beginPath(); c.moveTo(x + 4, 2); c.lineTo(x + 18 - (i > 9 ? 4 : 0), 2); c.lineTo(x + 14.6, 17); c.arc(x + 7.4, 17, 7.4, 0, Math.PI); c.closePath(); path(c, i % 2 ? '#fff' : '#ee3d52', 2); }
      for (const p of b.parts) { c.save(); c.translate(p.x, p.y); if (p.flash > 0) c.scale(1.08, 1.08); box(c, -25, -23, 50, 46, 8, p.dead ? '#6c7488' : '#dfe7f2', 2.6); box(c, -18, -16, 36, 32, 4, p.dead ? '#3c2a3c' : '#e89a1c', 2); if (!p.dead) { for (let i = 0; i < 7; i++) { const u = (t * 1.6 + i * .37) % 1; c.globalAlpha = 1 - u; oval(c, -13 + (i * 11) % 27, -11 + (i * 7) % 22, 1 + u * 3, 1 + u * 3, '#ffe9a0', 0); } c.globalAlpha = 1; c.translate(0, (p.jump || 0) * 18); c.rotate(Math.PI); chips(c, 5, 0, 0, 5.6); } else for (let i = 0; i < 3; i++) oval(c, -8 + i * 8, -6 + (i % 2) * 9, 7, 6, '#fff6e2', 0); c.restore(); }
    },
    albert(c, b, t) {
      const f = b.mode === 'swoop' ? .1 : Math.sin(t * (b.flap ? 7 : 3)) * .8;
      both(c, () => { c.save(); c.translate(16, -4); c.scale(1, -1); wing(c, 142, 40, f * .7, '#e9eef7', INK); line(c, 2.4, '#a9b6cc', 30, -4, 62, -9 - f * 6, 88, -10 - f * 10); line(c, 2.4, '#a9b6cc', 30, 5, 60, 0 - f * 6, 82, 0 - f * 10); c.restore(); });
      c.beginPath(); c.moveTo(-14, -36); c.lineTo(-22, -68); c.quadraticCurveTo(0, -58, 22, -68); c.lineTo(14, -36); path(c, '#fff', 2.8); oval(c, 0, -4, 28, 44, '#fff', 3);
      c.beginPath(); c.moveTo(-10, 54); c.quadraticCurveTo(-11, 78, 0, 90); c.quadraticCurveTo(11, 78, 10, 54); path(c, '#ff9db0', 2.6); line(c, 2, INK, 0, 60, 0, 86); oval(c, 0, 40, 22, 21, '#fff', 3);
      both(c, () => { c.beginPath(); c.moveTo(1, 42); c.lineTo(23, 38); c.quadraticCurveTo(23, 56, 11, 56); c.quadraticCurveTo(2, 55, 1, 42); path(c, '#2b1640', 2); line(c, 2.4, '#8fd8ff', 8, 46, 13, 45); });
      c.beginPath(); c.moveTo(-23, 34); c.quadraticCurveTo(-24, 10, 0, 10); c.quadraticCurveTo(24, 10, 23, 34); c.quadraticCurveTo(0, 24, -23, 34); path(c, '#c8362f', 2.6); oval(c, 0, 16, 5, 5, '#fff', 1.8);
      if (b.flash > 0) { c.globalAlpha = .35; oval(c, 0, 0, 30, 46, '#fff', 0); c.globalAlpha = 1; }
    },
    band(c, b, t) {
      c.save(); c.rotate(b.a); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 103, i * TAU / 12, (i + 1) * TAU / 12); c.closePath(); path(c, i % 2 ? '#ffe9c4' : '#e5483f', 2); } c.beginPath(); c.arc(0, 0, 103, 0, TAU); path(c, null, 3.4); for (let i = 0; i < 24; i++) { const a = i * TAU / 24; oval(c, Math.cos(a) * 103, Math.sin(a) * 103, 4, 4, Math.floor(t * 4 + i) % 2 ? '#fff' : '#ffd23a', 1.6); } c.restore();
      oval(c, 0, 0, 42, 42, '#5b3fa8', 3); oval(c, 0, 0, 34, 34, '#7a5cd0', 0);
      for (const p of b.parts) { if (p.dead) continue; const k = p.toot > 0 ? 1.18 : p.flash > 0 ? 1.1 : 1; c.save(); c.translate(p.x, p.y); c.scale(k, k); oval(c, 0, -2, 13, 14, '#fff', 2.4); c.beginPath(); c.arc(0, -7, 12, Math.PI, TAU); path(c, '#2f4fb8', 2.2); line(c, 2.4, '#ffd23a', -11, -8, 11, -8); both(c, () => { oval(c, 5, -2, 1.7, 1.7, INK, 0); });
        if (p.i % 3 === 0) { c.beginPath(); c.moveTo(-4, 6); c.lineTo(-13, 24); c.lineTo(13, 24); c.lineTo(4, 6); path(c, '#f0b429', 2.2); oval(c, 0, 24, 13, 4.6, '#b8741a', 2.2); } else if (p.i % 3 === 1) { oval(c, 0, 17, 14, 9.5, '#3fb5a3', 2.4); oval(c, 0, 14, 13, 6.5, '#fff', 2); line(c, 2.4, INK, -13, 4, -4, 13); line(c, 2.4, INK, 13, 4, 4, 13); } else { box(c, -3, 5, 6, 21, 3, '#f0b429', 2); c.beginPath(); c.moveTo(-3, 22); c.lineTo(-8, 31); c.lineTo(8, 31); c.lineTo(3, 22); path(c, '#f0b429', 2); } c.restore(); }
      c.save(); c.scale(1.35, 1.35); both(c, () => { c.save(); c.translate(6, 0); c.rotate(Math.sin(t * 9) * .4); oval(c, 9, 0, 9, 5, '#2b1640', 2); c.restore(); }); oval(c, 0, 0, 11, 13, '#2b1640', 2); oval(c, 0, 3, 5, 9, '#fff', 0); c.save(); c.translate(14, 2); c.rotate(Math.sin(t * 9) * .7); line(c, 2.4, '#fff', 0, 0, 5, 17); c.restore(); oval(c, 0, 8, 9, 8.5, '#fff', 2.2); c.beginPath(); c.moveTo(-3, 13); c.lineTo(0, 21); c.lineTo(3, 13); path(c, '#ff9d1e', 1.8); both(c, () => { oval(c, 4, 9, 1.4, 1.4, INK, 0); line(c, 1.8, INK, 1.5, 6.4, 6.5, 5); }); for (const x of [-6, 0, 6]) oval(c, x, 1, 4.6, 4.2, '#dfe3ee', 1.6); c.restore();
    },
    fish(c, b, t) {
      const w = Math.sin(t * 2.2), o = b.open || 0;
      for (const p of b.parts) { const s = Math.sign(p.x); c.save(); c.translate(p.x, p.y); c.beginPath(); c.moveTo(-s * 42, -26); c.quadraticCurveTo(s * 4, -34, s * 24, 6 + w * 4); c.quadraticCurveTo(-s * 4, 26, -s * 40, 16); c.closePath(); path(c, p.dead ? '#77708c' : '#ff8d5c', 2.6); if (!p.dead) { line(c, 2, INK, -s * 34, -14, s * 6, -10); line(c, 2, INK, -s * 34, 2, s * 8, 6); if (p.flash > 0) c.scale(1.1, 1.1); prop(c, 0, 0, 27, t * s); } c.restore(); }
      c.save(); c.translate(0, -92); c.rotate(w * .2); c.beginPath(); c.moveTo(-10, 8); c.quadraticCurveTo(-24, -20, -48, -46); c.quadraticCurveTo(-14, -40, 0, -26); c.quadraticCurveTo(14, -40, 48, -46); c.quadraticCurveTo(24, -20, 10, 8); path(c, '#ff8d5c', 3); for (const x of [-22, -9, 9, 22]) line(c, 2, INK, x * .3, -10, x, -32); c.restore();
      const body = () => { c.beginPath(); c.moveTo(0, -100); c.bezierCurveTo(-40, -82, -62, -20, -48, 46); c.bezierCurveTo(-44, 70, -28, 84, -20, 90); c.lineTo(20, 90); c.bezierCurveTo(28, 84, 44, 70, 48, 46); c.bezierCurveTo(62, -20, 40, -82, 0, -100); c.closePath(); };
      body(); path(c, '#6f86c9', 0); c.save(); body(); c.clip(); c.fillStyle = '#4f62ab'; c.fillRect(-16, -110, 32, 140); c.strokeStyle = '#a9bdf0'; c.lineWidth = 2; for (let y = -84; y < 34; y += 14) for (let x = -56 + ((y + 84) / 14 % 2) * 8; x < 60; x += 16) { c.beginPath(); c.arc(x, y, 8, .2, Math.PI - .2); c.stroke(); } c.fillStyle = '#91a6e4'; c.fillRect(-60, 38, 120, 60); both(c, () => { c.fillStyle = INK; c.globalAlpha = .8; c.beginPath(); c.arc(33, 22, 9, 0, TAU); c.fill(); c.globalAlpha = 1; }); c.restore(); body(); path(c, null, 3.2);
      line(c, 2.6, INK, -47, 38, 0, 30, 47, 38); c.fillStyle = '#ffd23a'; for (const [x, y] of [[-24, 35], [-12, 32.5], [0, 31], [12, 32.5], [24, 35], [36, 37], [-36, 37]]) oval(c, x, y, 2.2, 2.2, '#ffd23a', 1.2);
      both(c, () => { oval(c, 31, 58, 13, 14, '#fff', 2.8); oval(c, 30 - w, 61, 6, 7, INK, 0); line(c, 4, INK, 16, 47, 42, 42); });
      oval(c, 0, 90, 23 + o * 4, 9 + o * 15, '#ff9db0', 3); oval(c, 0, 91 + o * 2, 15 + o * 5, 3 + o * 13, '#5b1236', 2); if (o > .3) { chips(c, 4, 0, 94, 7); }
    },
  };
  const boss = (c, b, t) => B[b.k](c, b, t);
  return { INK, CREAM, gull, gannet, bag, brolly, tub, doris, duckling, pie, shot, gift, boss, oval, box, line, both, path };
})();
