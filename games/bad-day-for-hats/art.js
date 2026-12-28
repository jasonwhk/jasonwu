// A Bad Day for Hats: the people and their hats. Everybody faces us, feet at 0,0, about 175 high without the hat.
// Each pose is painted once per size with a hard poster shadow down one side, then kept.
const Art = (() => {
const INK = '#1f0f1c', CREAM = '#fbe6bd', paths = new Map(), path = d => paths.get(d) || paths.set(d, new Path2D(d)).get(d);
// body: coat, vest, apron, dress or poncho. hats: from the head upwards
const WHO = {
  bill: { skin: '#e9a878', coat: '#2f8f8a', shirt: '#fbe6bd', leg: '#5a3350', body: 'apron', trim: '#fff4da', scarf: '#e8432a', hair: '#8a4a2a', face: 'walrus', wide: 1.22, hats: ['stetson'], iris: '#3d6b4a' },
  doc: { skin: '#f0c49a', coat: '#7a2f5c', shirt: '#fbe6bd', leg: '#3a2a4a', body: 'coat', trim: '#e9a02c', scarf: '#2f8f8a', hair: '#d9d0c0', face: 'goatee', wide: .88, hats: ['top'], iris: '#5a7fa8' },
  fortune: { skin: '#a8653f', coat: '#c22f4a', shirt: '#c22f4a', leg: '#7a1c3a', body: 'dress', trim: '#f4b942', scarf: '#f4b942', hair: '#2a1420', face: 'lips', wide: .86, hats: ['plume'], iris: '#c98a2c' },
  mungo: { skin: '#d98d5f', coat: '#d9612a', shirt: '#6fb0a0', leg: '#4a3a66', body: 'vest', trim: '#fbe6bd', scarf: '#fbe6bd', hair: '#c4482a', face: 'beard', wide: 1.1, hats: ['tall'], iris: '#4a7a5a' },
  hattie: { skin: '#f0bd94', coat: '#3a6ea0', shirt: '#fbe6bd', leg: '#8a3a2a', body: 'vest', trim: '#f4b942', scarf: '#c22f4a', hair: '#d98a2c', face: 'braids', wide: .92, hats: ['stetson', 'bowler', 'straw'], iris: '#3a6ea0' },
  knott: { skin: '#e6ad84', coat: '#4a4a5e', shirt: '#e8432a', leg: '#4a4a5e', body: 'vest', trim: '#fbe6bd', scarf: '#1f0f1c', hair: '#2a1420', face: 'handlebar', wide: .9, hats: ['bowler'], iris: '#6a5a3a' },
  ida: { skin: '#8a5236', coat: '#6b7a86', shirt: '#e9a02c', leg: '#3a2f3f', body: 'apron', trim: '#7a4a30', scarf: '#c22f4a', hair: '#2a1420', face: 'plain', wide: 1.24, hats: ['bucket'], iris: '#8a6a2c' },
  midnight: { skin: '#cbb8b0', coat: '#2c2a48', shirt: '#8f9ac0', leg: '#2c2a48', body: 'poncho', trim: '#8f9ac0', scarf: '#c22f4a', hair: '#e6e2ee', face: 'long', wide: 1, hats: ['black'], iris: '#8fd0e0' },
  red: { skin: '#e9a878', coat: '#c22f4a', shirt: '#fbe6bd', leg: '#3a2a4a', body: 'vest', trim: '#f4b942', scarf: '#fbe6bd', hair: '#5a2f22', face: 'plain', wide: 1, hats: ['stetson'], iris: '#3d6b4a' },
  blue: { skin: '#9a5c3c', coat: '#2a6a9a', shirt: '#fbe6bd', leg: '#5a3350', body: 'vest', trim: '#fbe6bd', scarf: '#e9a02c', hair: '#2a1420', face: 'plain', wide: 1, hats: ['tall'], iris: '#8a6a2c' } };
let c;
const P = (d, k) => { c.fillStyle = k; c.fill(path(d)); }, L = (d, k, w) => { c.strokeStyle = k; c.lineWidth = w; c.stroke(path(d)); }, E = (x, y, a, b, k, r = 0) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
const HAT = { // 0,0 is where the hat meets the head. h: how high the next hat sits on top
  stetson: { h: 27, f() { P('M-20 3 C-26 -34 -14 -39 0 -30 C14 -39 26 -34 20 3Z', '#b5713a'); P('M-21 -8 L21 -8 L20 3 L-20 3Z', '#5a2b22'); P('M-45 -10 C-34 2 -16 0 0 0 C16 0 34 2 45 -10 C48 2 30 11 0 11 C-30 11 -48 2 -45 -10Z', '#c98446'); } },
  tall: { h: 46, f() { P('M-22 3 C-34 -52 -20 -62 0 -50 C20 -62 34 -52 22 3Z', '#f0dcae'); P('M-24 -10 L24 -10 L22 3 L-22 3Z', '#c22f4a'); P('M-46 -8 C-34 2 -16 0 0 0 C16 0 34 2 46 -8 C48 4 30 11 0 11 C-30 11 -48 4 -46 -8Z', '#fbe9c2'); } },
  bowler: { h: 24, f() { P('M-21 4 C-24 -36 24 -36 21 4Z', '#5e4256'); P('M-21 -6 L21 -6 L21 4 L-21 4Z', '#f4b942'); P('M-33 -3 C-22 5 22 5 33 -3 C35 6 20 10 0 10 C-20 10 -35 6 -33 -3Z', '#6e4e64'); } },
  top: { h: 48, f() { P('M-19 4 L-23 -52 C-10 -57 10 -57 23 -52 L19 4Z', '#4c3a5e'); P('M-20 -10 L20 -10 L19 4 L-19 4Z', '#e8432a'); P('M-35 -4 C-22 5 22 5 35 -4 C37 6 20 10 0 10 C-20 10 -37 6 -35 -4Z', '#5e4a72'); } },
  straw: { h: 22, f() { P('M-18 4 L-17 -22 L17 -22 L18 4Z', '#f6d27a'); P('M-18 -7 L18 -7 L18 4 L-18 4Z', '#2f8f8a'); P('M-32 0 L32 0 L30 9 L-30 9Z', '#fbe09a'); } },
  plume: { h: 24, f() { P('M10 -10 C40 -20 56 -46 34 -66 C36 -50 14 -44 4 -22Z', '#f4b942'); P('M8 -10 C28 -24 40 -40 34 -60 C28 -40 10 -34 2 -16Z', '#fbe6bd'); P('M-20 3 C-22 -26 20 -28 20 3Z', '#7a1c3a'); P('M-52 -14 C-34 6 -10 -2 8 0 C28 2 42 4 54 -4 C46 14 -40 18 -52 -14Z', '#9a2546'); } },
  bucket: { h: 38, f() { P('M-26 9 L-20 -34 L20 -34 L26 9Z', '#a9b6bd'); P('M-25 -2 L25 -2 L26 9 L-26 9Z', '#7f8f9a'); P('M-21 -28 L21 -28 L21 -23 L-22 -23Z', '#7f8f9a'); L('M-25 4 C-34 30 34 30 25 4', '#5e6c78', 2.5); } },
  black: { h: 24, f() { P('M-19 3 C-22 -28 -16 -34 0 -28 C16 -34 22 -28 19 3Z', '#3b3860'); P('M-20 -7 L20 -7 L19 3 L-19 3Z', '#c9d4f0'); P('M-56 -5 C-34 1 34 1 56 -5 C50 9 24 12 0 12 C-24 12 -50 9 -56 -5Z', '#4a4774'); } } };
function hands(F, pose) {
  const arm = (x, a, b, h, f = 1) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = F.body === 'apron' || F.body === 'vest' ? F.shirt : F.coat; c.lineWidth = 14; c.beginPath(); c.moveTo(-23 * f * F.wide, -130); c.lineTo(x * f, a); c.lineTo(b * f, h); c.stroke(); E(b * f, h, 7.5, 7.5, F.skin); };
  if (pose === 'up') { arm(-50, -138, -46, -172); arm(-50, -138, -46, -172, -1); return; }
  arm(-46, -108, -34, -88, -1);
  if (pose === 'ready') { arm(-54, -108, -47, -82); for (const q of [-5, 0, 5]) L(`M${-47 + q} -80 L${-49 + q * 1.7} -70`, F.skin, 3.6); }
  if (pose === 'twitch') { arm(-55, -114, -39, -91); for (const q of [-5, 0, 5]) L(`M${-39 + q} -90 L${-38 + q * 1.8} -78`, F.skin, 3.6); }
  if (pose === 'draw') { arm(-50, -116, -36, -121); P('M-41 -119 L-31 -119 L-33 -104 L-40 -104Z', '#5a2b22'); E(-36, -127, 8.5, 8.5, '#8794a0'); E(-36, -131, 5.5, 5.5, '#5e6c78'); E(-36, -131, 2.8, 2.8, INK); }
}
function head(F, hatless) {
  P('M-8 -146 L8 -146 L9 -132 L-9 -132Z', F.skin); const f = F.face;
  if (f === 'long') P('M-19 -166 C-27 -140 -24 -122 -20 -114 L20 -114 C24 -122 27 -140 19 -166Z', F.hair); if (f === 'lips') { E(0, -158, 23, 22, F.hair); E(17, -142, 9, 9, F.hair); E(-17, -142, 9, 9, F.hair); }
  E(-17, -156, 3.5, 5, F.skin); E(17, -156, 3.5, 5, F.skin); P('M-17 -164 C-18 -146 -10 -136 0 -136 C10 -136 18 -146 17 -164 C16 -182 -16 -182 -17 -164Z', F.skin);
  if (f === 'beard') P('M-18 -160 C-20 -128 -8 -118 0 -116 C8 -118 20 -128 18 -160 C12 -146 -12 -146 -18 -160Z', F.hair);
  if (f === 'braids') for (const q of [-1, 1]) for (let i = 0; i < 4; i++) E(q * (19 + i), -150 + i * 9, 5.5, 6, F.hair);
  // hair on top is thin on purpose: a hatless head should look sorry for itself
  P(f === 'doc' || f === 'goatee' || f === 'walrus' ? 'M-18 -158 C-20 -170 -14 -172 -13 -160Z M18 -158 C20 -170 14 -172 13 -160Z' : 'M-18 -158 C-22 -186 22 -186 18 -158 C12 -172 -12 -172 -18 -158Z', F.hair);
  if (hatless) { L('M-2 -177 C-6 -186 -2 -192 4 -190 M2 -177 C6 -182 10 -184 13 -181', F.hair, 2.4); E(-6.5, -159, 4.6, 5.2, '#fff8e6'); E(6.5, -159, 4.6, 5.2, '#fff8e6'); E(-6.5, -158, 1.8, 2, INK); E(6.5, -158, 1.8, 2, INK); L('M-12 -168 L-3 -170 M12 -168 L3 -170', F.hair === '#e6e2ee' ? '#a8a0b8' : F.hair, 2.6); }
  else { L('M-12 -160 L-3 -157 M12 -160 L3 -157', INK, 3); E(-7, -155.500, 2, 1.500, INK); E(7, -155.500, 2, 1.500, INK); }
  L('M-1 -156 C-5 -149 -2 -148 2 -149', 'rgba(60,20,30,.6)', 2);
  if (f === 'walrus') P('M0 -149 C-9 -154 -19 -146 -17 -134 C-10 -139 -4 -139 0 -142 C4 -139 10 -139 17 -134 C19 -146 9 -154 0 -149Z', F.hair); if (f === 'handlebar') L('M0 -146 C-6 -150 -9 -141 -17 -147 C-20 -150 -17 -154 -15 -151 M0 -146 C6 -150 9 -141 17 -147 C20 -150 17 -154 15 -151', F.hair, 3.4);
  if (f === 'goatee') { P('M-6 -142 L6 -142 L0 -124Z', F.hair); L('M0 -146 L-9 -143 M0 -146 L9 -143', F.hair, 3); } else if (f === 'lips') P('M-5 -144 C-2 -147 2 -147 5 -144 C2 -140 -2 -140 -5 -144Z', '#e8432a');
  else if (hatless) E(0, -143, 3.2, 3.8, '#5a1c22'); else if (f !== 'walrus' && f !== 'beard' && f !== 'handlebar') L('M-5 -143 L6 -144', '#5a1c22', 2.4);
}
function figure(id, pose) {
  const F = WHO[id], w = F.wide, X = f => { c.save(); c.scale(w, 1); f(); c.restore(); }, two = (d, k) => { P(d, k); c.save(); c.scale(-1, 1); P(d, k); c.restore(); };
  X(() => { if (F.body === 'dress') { P('M-20 -98 L20 -98 C26 -50 40 -20 50 0 L-50 0 C-40 -20 -26 -50 -20 -98Z', F.leg); P('M-20 -98 L20 -98 C24 -60 34 -34 40 -22 L10 -14 L-10 -30 L-38 -14 C-32 -40 -24 -60 -20 -98Z', F.coat); }
    else { two('M-2 -94 L-23 -94 C-26 -60 -30 -30 -33 -8 L-14 -8 L-1 -66Z', F.leg); two('M-34 -22 L-12 -22 L-13 -8 L-12 0 L-42 0 C-42 -6 -36 -7 -35 -10Z', '#6a3524'); }
    if (F.body === 'coat') two('M-28 -138 L-4 -138 L-10 -92 L-18 -30 L-46 -34 C-38 -60 -32 -90 -28 -138Z', F.coat);
    P('M-27 -136 C-14 -144 14 -144 27 -136 L23 -90 L-23 -90Z', F.shirt); if (F.body === 'coat') two('M-28 -137 C-22 -142 -14 -143 -8 -142 L-7 -92 L-26 -92Z', F.coat); if (F.body === 'vest') { two('M-26 -137 L-11 -142 L-5 -112 L-7 -86 L-25 -88Z', F.coat); }
    if (F.body === 'apron') { P('M-16 -128 L16 -128 L25 -84 L27 -44 C10 -38 -10 -38 -27 -44 L-25 -84Z', F.trim); L('M-16 -128 L-20 -140 M16 -128 L20 -140', F.trim, 4); }
    P('M-25 -96 L25 -96 L26 -87 L-26 -87Z', '#5a2b22'); P('M-6 -98 L6 -98 L6 -85 L-6 -85Z', '#f4b942'); P('M-42 -93 L-25 -96 L-27 -58 L-37 -56Z', '#7a4430'); if (pose !== 'draw') P('M-43 -99 L-34 -104 L-30 -94 L-40 -91Z', '#3a1a20'); });
  if (F.body !== 'poncho') hands(F, pose);
  if (F.body === 'poncho') { X(() => { P('M-14 -142 C-46 -130 -52 -100 -52 -76 L-26 -66 L0 -54 L26 -66 L52 -76 C52 -100 46 -130 14 -142Z', F.coat); L('M-49 -88 L0 -66 L49 -88', F.trim, 5); L('M-46 -102 L0 -82 L46 -102', '#c22f4a', 3); }); if (pose !== 'ready') hands(F, pose); else { E(-46, -74, 7, 7, F.skin); for (const q of [-5, 0, 5]) L(`M${-46 + q} -73 L${-48 + q * 1.7} -62`, F.skin, 3.6); } }
  P('M-17 -141 C-8 -132 8 -132 17 -141 L13 -130 L1 -114 L-12 -130Z', F.scarf); head(F, pose === 'up');
}
const kept = new Map();
function sprite(kind, id, pose, s, dpr, flat) { // a canvas of 150 x 270 units around the feet, or 130 x 100 around a hat
  const k = [kind, id, pose, s.toFixed(3), dpr, flat].join(); if (kept.has(k)) return kept.get(k); if (kept.size > 90) kept.clear();
  const [w, up, dn] = kind === 'hat' ? [130, 75, 30] : [150, 205, 6], v = document.createElement('canvas'), q = s * dpr; v.width = Math.ceil(w * q); v.height = Math.ceil((up + dn) * q); c = v.getContext('2d'); c.scale(q, q); c.translate(w / 2, up); c.lineCap = c.lineJoin = 'round';
  if (kind === 'hat') HAT[id].f(); else figure(id, pose);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = flat || INK; if (flat) c.fillRect(-w, -up, 2 * w, 2 * up); else { c.globalAlpha = .74; c.fill(path(kind === 'hat' ? 'M7 -80 L5 -30 L12 -8 L9 40 L90 40 L90 -80Z' : 'M7 -230 L4 -160 L9 -150 L5 -134 L11 -112 L6 -90 L13 -60 L8 -30 L13 10 L90 10 L90 -230Z')); if (kind !== 'hat' && pose !== 'up') { c.globalAlpha = .45; c.fillRect(-20, -178, 27, 16); } }
  const o = { v, w: w * s, h: (up + dn) * s, x: -w / 2 * s, y: -up * s }; kept.set(k, o); return o;
}
const put = (g, o, x, y) => g.drawImage(o.v, x + o.x, y + o.y, o.w, o.h);
// the long stare: nothing but a pair of eyes, w wide and h high around the middle
function eyes(g, id, w, h, t, look = 0) {
  c = g; const F = WHO[id], s = Math.min(w / 300, h / 118), blink = (t % 3.7) < .12; c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.fillStyle = F.skin; c.fillRect(-w / 2, -h / 2, w, h); c.scale(s, s); c.lineCap = c.lineJoin = 'round'; const W = w / s, H = h / s;
  c.fillStyle = INK; c.beginPath(); c.moveTo(-W, -H); c.lineTo(W, -H); c.lineTo(W, -36); c.quadraticCurveTo(0, -56, -W, -34); c.fill();
  c.globalAlpha = .75; c.beginPath(); c.moveTo(12, -60); c.lineTo(4, -12); c.lineTo(20, 22); c.lineTo(6, 34); c.lineTo(20, 90); c.lineTo(W, 90); c.lineTo(W, -60); c.fill(); c.globalAlpha = 1;
  const br = F.hair === INK ? '#2a1420' : F.hair;
  for (const q of [-1, 1]) { c.save(); c.translate(q * 66, 0); c.scale(q, 1); const lash = F.face === 'lips' || F.face === 'braids';
    P('M-40 6 C-24 -6 16 -13 40 0 C24 14 -14 18 -40 6Z', '#fff3d6'); c.save(); c.clip(path('M-40 6 C-24 -6 16 -13 40 0 C24 14 -14 18 -40 6Z')); E(q * look * 12, 0, 13, 13, F.iris); E(q * look * 12, 0, 6, 6, INK); E(q * look * 12 - q * 5, -5, 3, 3, '#fff'); if (blink) { c.fillStyle = q > 0 ? '#6a3a3a' : F.skin; c.fillRect(-50, -30, 100, 60); } c.restore();
    L('M-42 7 C-24 -7 16 -14 44 -1', INK, 6); L('M-40 7 C-14 19 24 15 40 0', INK, 2.5); if (lash) L('M36 -5 L50 -14 M28 -10 L38 -21', INK, 4); L('M46 6 L66 1 M46 12 L64 16 M44 18 L56 27', 'rgba(60,20,30,.65)', 3); L('M-34 24 C-10 34 14 32 34 22', 'rgba(60,20,30,.45)', 3); L(lash ? 'M-40 -10 C-12 -27 22 -36 52 -27' : 'M-48 -3 C-20 -20 18 -33 54 -31', br, lash ? 6 : 13); c.restore(); }
  L('M-15 -14 C-9 4 -22 26 -18 48', 'rgba(60,20,30,.55)', 3.5); E(-108, 38, 2.5, 2.5, 'rgba(60,20,30,.4)'); E(-94, 46, 2, 2, 'rgba(60,20,30,.4)'); c.restore();
}
return { INK, CREAM, WHO, HAT, sprite, put, eyes };
})();
