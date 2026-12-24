/* Everything on the court is seen from above and drawn in court units. Animals face right and lie along x, with their front at -y. */
import { W, H, LINE } from './engine.js';
const T = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const CREAM = '#fff6e0', INK = '#3b1a12', BALL = '#e4f03a';

/* court, the darker court behind the players, ground around it, its pattern */
export const PLACES = {
  clay: { court: '#df6f3c', back: '#cf5f2f', out: '#a8431f', deco: 'clay' },
  doris: { court: '#8fcb4f', back: '#7dbb40', out: '#4d8f35', deco: 'leaf' },
  bruno: { court: '#df6f3c', back: '#cf5f2f', out: '#a8431f', deco: 'clay' },
  zip: { court: '#2f7ed8', back: '#246cc2', out: '#1d9a74', deco: 'hard' },
  snapp: { court: '#35bdb6', back: '#26aaa6', out: '#f4e6c4', deco: 'pool' },
  slim: { court: '#f2c777', back: '#e9b761', out: '#dd9f48', deco: 'sand' },
  loaf: { court: '#2b3a7c', back: '#23306b', out: '#17204c', deco: 'roof' },
  frieda: { court: '#e2638a', back: '#c94a74', out: '#b98250', deco: 'carpet' },
  lotte: { court: '#5aad54', back: '#4c9d48', out: '#2f7a40', deco: 'lawn' },
};

/* A little fixed randomness, so that a court looks the same every time */
const dice = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export function court(g, id, x0, y0, x1, y1) {
  const P = PLACES[id], r = dice(id.length * 7919 + id.charCodeAt(0)), R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, O = (x, y, rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, T); g.fill(); };
  R(x0, y0, x1 - x0, y1 - y0, P.out); const any = f => { for (let i = 0; i < 90; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (x < -.9 || x > W + .9 || y < -.9 || y > H + .9) f(x, y); } };
  const leaf = (x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * .8, 0, 0, s); g.quadraticCurveTo(-s * .8, 0, 0, -s); g.fill(); g.restore(); };
  if (P.deco === 'pool') { g.fillStyle = '#e7d3a6'; for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) if ((x + y) & 1) g.fillRect(x, y, 1, 1); }
  else if (P.deco === 'carpet') { for (let y = Math.floor(y0), i = 0; y < y1; y++, i++) for (let x = Math.floor(x0 / 4) * 4 - (i % 3) * 1.4; x < x1; x += 4) R(x + .03, y + .03, 3.94, .94, ['#c18a57', '#b57b49', '#bd8450'][Math.floor(r() * 3)]); }
  else if (P.deco === 'roof') { g.strokeStyle = '#212c63'; g.lineWidth = .12; for (let y = Math.floor(y0), i = 0; y < y1; y += .8, i++) for (let x = Math.floor(x0) - (i & 1) * .6; x < x1 + 1; x += 1.2) { g.beginPath(); g.arc(x, y, .6, 0, Math.PI); g.stroke(); } }
  else if (P.deco === 'hard') any((x, y) => O(x, y, .06, '#ffffff30'));
  else if (P.deco === 'sand') any((x, y) => { const s = .4 + r() * .4; O(x + .12, y + .16, s, '#b97b2e55'); O(x, y, s, '#4f9b57'); O(x, y, s * .72, '#66b266'); for (let k = 0; k < 8; k++) O(x + Math.cos(k * T / 8) * s * .8, y + Math.sin(k * T / 8) * s * .8, .05, CREAM); if (r() < .5) O(x, y, s * .3, '#f0578a'); });
  else any((x, y) => { const s = .5 + r() * .7; for (let k = 0; k < 5; k++) leaf(x + Math.cos(k * T / 5) * s * .5, y + Math.sin(k * T / 5) * s * .5, s * .7, k * T / 5 + Math.PI / 2, P.deco === 'clay' ? ['#4b8a4a', '#5d9c55'][k & 1] : ['#3c7d34', '#5aa045'][k & 1]); if (r() < .3) O(x, y, s * .25, '#ffd84d'); });

  g.save(); g.fillStyle = '#0000001c'; g.fillRect(-.35, -.35, W + .95, H + .95); R(-.35, -.35, W + .7, H + .7, P.deco === 'carpet' ? '#8e2f55' : P.deco === 'roof' ? '#4b5cae' : CREAM); g.beginPath(); g.rect(-.17, -.17, W + .34, H + .34); g.clip(); R(-1, -1, W + 2, H + 2, P.court);
  const L = '#ffffff';
  if (P.deco === 'lawn') for (let i = 0; i < 9; i++) if (i & 1) R(-1, i * 17 / 9, W + 2, 17 / 9, '#64b85d');
  if (P.deco === 'leaf') { g.strokeStyle = '#a5da68'; g.lineCap = 'round'; g.lineWidth = .3; g.beginPath(); g.moveTo(5, 0); g.lineTo(5, 17); g.stroke(); g.lineWidth = .13; for (let i = -2; i < 10; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(5, 1 + i * 2); g.quadraticCurveTo(5 + s * 2.6, .9 + i * 2, 5 + s * 5.4, -1.4 + i * 2); g.stroke(); g.beginPath(); g.moveTo(5 + s * 2.4, .75 + i * 2); g.quadraticCurveTo(5 + s * 3.4, 1 + i * 2, 5 + s * 4.3, .7 + i * 2); g.stroke(); } O(1.5, 5.4, .42, P.back); O(8.3, 12.2, .55, P.back); O(8.8, 4.2, .3, P.back); }
  if (P.deco === 'clay') { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.strokeStyle = i & 1 ? '#e88152' : '#cd602f'; g.lineWidth = .1; const x = r() * 10, y = r() * 17, l = .5 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - .2, x + l, y + .1); g.stroke(); } }
  if (P.deco === 'sand') { g.strokeStyle = '#e4b25a'; g.lineCap = 'round'; g.lineWidth = .13; for (let i = 0; i < 17; i++) { const y = .6 + i, x = r() * 7; g.beginPath(); g.moveTo(x, y); for (let k = 1; k < 4; k++) g.quadraticCurveTo(x + k - .5, y + (k & 1 ? -.35 : .35), x + k, y); g.stroke(); } }
  if (P.deco === 'pool') { g.strokeStyle = '#59d0c8'; g.lineWidth = .06; g.beginPath(); for (let x = 1; x < 10; x++) { g.moveTo(x, -1); g.lineTo(x, 18); } for (let y = 1; y < 17; y++) { g.moveTo(-1, y); g.lineTo(11, y); } g.stroke(); g.strokeStyle = '#7fe0d8'; g.lineCap = 'round'; g.lineWidth = .14; for (let i = 0; i < 12; i++) { const x = r() * 9, y = r() * 17; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + .3, y - .3, x + .6, y); g.quadraticCurveTo(x + .9, y + .3, x + 1.2, y); g.stroke(); } }
  if (P.deco === 'roof') for (let i = 0; i < 46; i++) O(r() * 10, r() * 17, .03 + r() * .05, '#ffffff70');
  if (P.deco === 'carpet') { R(.2, .2, 9.6, 16.6, '#ffd9a0'); R(.42, .42, 9.16, 16.16, '#a83762'); R(.95, .95, 8.1, 15.1, P.court); for (let x = 0; x < 9; x++) for (const y of [.68, 16.32]) leaf(1 + x, y, .22, Math.PI / 2, '#ffd9a0'); for (let y = 0; y < 16; y++) for (const x of [.68, 9.32]) leaf(x, 1 + y, .22, 0, '#ffd9a0'); for (const y of [4.4, 12.6]) for (const x of [2.2, 7.8]) { for (let k = 0; k < 8; k++) leaf(x + Math.cos(k * T / 8) * .55, y + Math.sin(k * T / 8) * .55, .42, k * T / 8 + Math.PI / 2, '#d3527b'); O(x, y, .24, '#ffd9a0'); } }
  else { g.globalAlpha = P.deco === 'roof' ? .5 : .9; g.strokeStyle = L; g.lineWidth = .1; const c = 1; g.beginPath(); g.moveTo(c, 0); g.lineTo(c, 17); g.moveTo(W - c, 0); g.lineTo(W - c, 17); g.moveTo(c, 3.6); g.lineTo(W - c, 3.6); g.moveTo(c, 13.4); g.lineTo(W - c, 13.4); g.stroke(); g.globalAlpha = 1; }
  /* the dotted line in the middle */
  for (let i = 0; i < 12; i++) R(.12 + i * .84, 8.38, .52, .24, CREAM); g.restore();
}

/* ---------- The players ---------- */
const COAT = {
  wenzel: { body: '#a34a1c', back: '#bd6430', paw: '#fff1dc', ear: '#7d3411', snout: '#fff1dc', band: '#ffcf33', tip: '#3b1a12', kind: 'weasel' },
  lotte: { body: '#f6f1ea', back: '#dfd3cb', paw: '#d8cbc4', ear: '#d3bfb8', snout: '#ffffff', band: '#ff3f78', tip: '#1f1619', kind: 'weasel', rim: '#4b2b3a' },
  bruno: { body: '#f3e6cf', back: '#6b4632', paw: '#fffaf0', ear: '#7b4a2e', snout: '#fffaf0', band: '#3f8be0', kind: 'dog', patch: true, big: 1.25 },
  frieda: { body: '#8d7a86', back: '#a897a1', paw: '#eee6ea', ear: '#6b5a66', snout: '#f4eef1', band: null, tip: '#4a3b47', kind: 'weasel', gran: true },
  doris: { body: '#ffd23f', back: '#ffe27a', paw: '#7a3b9c', band: null, kind: 'grub' },
  zip: { body: '#ff6f4a', back: '#ffd84d', paw: '#ff6f4a', snout: '#ff8a68', band: null, kind: 'gecko' },
  snapp: { body: '#4f8f3a', back: '#3c742c', paw: '#4f8f3a', snout: '#5fa247', band: null, kind: 'croc' },
  slim: { body: '#e0452f', back: '#ffd84d', snout: '#e0452f', band: null, kind: 'snake' },
  loaf: { body: '#f08a33', back: '#cf6a1c', paw: '#fff1de', ear: '#cf6a1c', snout: '#fff1de', band: null, kind: 'cat' },
};
export const colour = k => COAT[k].body;

/* a: { len, f: 1 looks right, -1 left, bend: t => sideways shift, run: step phase, go: 0..1 how fast, look: angle to the ball, nap, full, glad, blink } */
export function animal(g, k, a) {
  const c = COAT[k], h = a.len / 2, bend = a.bend || (() => 0), f = a.f ?? 1, th = c.kind === 'snake' ? .74 : c.kind === 'gecko' ? .7 : c.kind === 'weasel' ? .8 : .88, inner = h - .45;
  for (const pass of ['shade', 'rim', 'paint']) {
    g.save(); if (pass === 'shade') g.translate(a.sx ?? 0, a.sy ?? .16);
    const flat = pass === 'shade' ? '#1a0a2038' : pass === 'rim' ? c.rim || CREAM : null, rim = pass === 'paint' ? 0 : .17; g.lineCap = g.lineJoin = 'round';
    const put = col => { g.fillStyle = flat || col; g.fill(); if (rim) { g.strokeStyle = flat || col; g.lineWidth = rim; g.stroke(); } };
    const el = (x, y, rx, ry, rot, col) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, T); put(col); };
    const line = (w, col, x0 = -inner, x1 = inner, dy = 0) => { g.beginPath(); for (let i = 0; i <= 18; i++) { const x = x0 + (x1 - x0) * i / 18, y = bend(x / h) + dy; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineWidth = w + rim; g.strokeStyle = flat || col; g.stroke(); };
    const fine = pass === 'paint', at = x => bend(x / h);
    if (pass === 'shade') g.globalCompositeOperation = 'source-over';

    /* tail */
    const tx = -f * (h - .3), wag = Math.sin(a.run * 1.3 + 1) * (.12 + .3 * (a.go || 0)) + (a.glad ? Math.sin(a.run * 3) * .3 : 0);
    if (c.kind !== 'grub') { const l = { dog: .62, cat: 1.05, weasel: .8, gecko: 1.05, croc: 1, snake: .7 }[c.kind], w = { dog: .17, cat: .26, weasel: .34, gecko: .2, croc: .3, snake: .26 }[c.kind]; g.beginPath(); g.moveTo(tx, at(tx)); g.quadraticCurveTo(tx - f * l * .6, at(tx) + wag * .2, tx - f * l, at(tx) + wag + (c.kind === 'cat' ? .35 : 0)); g.strokeStyle = flat || c.body; g.lineWidth = w + rim; g.stroke(); if (c.tip && fine) { g.beginPath(); g.moveTo(tx - f * l * .72, at(tx) + wag * .55); g.lineTo(tx - f * l, at(tx) + wag); g.strokeStyle = c.tip; g.stroke(); } }
    /* feet */
    if (c.kind === 'grub') for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = -h + .4 + (a.len - .8) * i / 6, sw = Math.sin(a.run + i * 1.2) * .1 * (a.go ? 1 : .2); el(x + sw, at(x) + s * .46, .1, .15, 0, c.paw); }
    else if (c.paw) for (const [px, o] of (c.kind === 'gecko' ? [[-h + .32, 0], [h - .78, 2.4]] : [[-h + .62, 0], [h - .95, 2.4]])) for (const s of [-1, 1]) { const sw = Math.sin(a.run + o + (s > 0 ? Math.PI : 0)) * .24 * (a.go || 0), x = px * f + sw; el(x, at(px * f) + s * .5, c.kind === 'gecko' ? .13 : .21, .17, 0, c.paw); if (c.kind === 'gecko') for (const q of [-.12, 0, .12]) el(x + q, at(px * f) + s * .7, .055, .07, 0, c.back); if (fine && c.kind === 'croc') for (const q of [-.12, 0, .12]) el(x + f * .19, at(px * f) + s * .5 + q, .04, .035, 0, CREAM); }
    /* body */
    if (c.kind === 'grub') { const n = Math.max(5, Math.round(a.len / .46)); for (let i = 0; i < n; i++) { const x = (-h + .42 + (a.len - .84) * i / (n - 1)) * f; el(x, at(x), .42, .44 + Math.sin(a.run - i * .9) * .03, 0, i & 1 ? '#f59a2e' : c.body); if (fine) el(x, at(x), .13, .3, 0, i & 1 ? '#ffb75a' : c.back); } }
    else { line(th, c.body); if (fine) {
      if (c.kind === 'dog') { line(c.patch ? .62 : .34, c.back, c.patch ? -inner * .62 : -inner * .9, c.patch ? inner * .25 : inner * .8); if (c.patch) line(.5, c.back, inner * .6, inner * .62); }
      if (c.kind === 'weasel') line(.28, c.back, -inner * .92, inner * .8);
      if (c.kind === 'gecko') for (let i = 0, x = -inner; x < inner * .8; x += .27, i++) el(x, at(x) + (i & 1 ? .15 : -.15), .1, .085, 0, c.back);
      if (c.kind === 'croc') { for (let x = -inner; x <= inner * .75; x += .34) for (const s of [-.17, .17]) { g.beginPath(); g.moveTo(x - .11, at(x) + s - .09); g.lineTo(x + .13, at(x) + s); g.lineTo(x - .11, at(x) + s + .09); g.fillStyle = c.back; g.fill(); } }
      if (c.kind === 'snake') { const n = Math.floor(a.len / .52); for (let i = 0; i < n; i++) { const x = -inner + .1 + i * .5; if (x > inner - .3) break; g.beginPath(); g.moveTo(x - .19, at(x)); g.lineTo(x, at(x) - .23); g.lineTo(x + .19, at(x)); g.lineTo(x, at(x) + .23); g.fillStyle = c.back; g.fill(); } }
      if (c.kind === 'cat') { g.strokeStyle = c.back; g.lineWidth = .13; for (let x = -inner; x < inner * .6; x += .36) { g.beginPath(); g.moveTo(x, at(x) - .36); g.lineTo(x + .05, at(x) - .1); g.moveTo(x, at(x) + .36); g.lineTo(x + .05, at(x) + .1); g.stroke(); } }
    } }
    if (c.band && fine) { const x = f * (h - .86); g.beginPath(); g.moveTo(x, at(x) - .4); g.quadraticCurveTo(x + f * .1, at(x), x, at(x) + .4); g.strokeStyle = c.band; g.lineWidth = .17; g.stroke(); }
    if (c.gran && pass !== 'shade') for (let i = -3; i <= 3; i++) { const x = f * (h - .9 + .07 * (1 - i * i / 9)); el(x, at(x) + i * .135, .085, .085, 0, '#fff'); if (fine) { g.strokeStyle = '#c9b8c4'; g.lineWidth = .025; g.stroke(); } }

    /* head: drawn looking right around its neck */
    const hx = f * (h - .55); g.translate(hx, at(hx)); g.scale(f < 0 ? -1 : 1, 1); g.scale(Math.max(.35, Math.abs(f)), 1); g.rotate(clamp(a.look || 0, -.75, .75)); if (c.big) g.scale(1.06, 1.06);
    const eye = (x, y, r = .13, col = INK) => { if (!fine) return; if (a.nap || a.blink || a.glad) { g.beginPath(); a.glad && !a.nap ? g.arc(x - .03, y, r * .8, -1.2, 1.2) : g.ellipse(x, y, .02, r, 0, 0, T); g.strokeStyle = INK; g.lineWidth = .065; g.stroke(); return; } el(x, y, r, r, 0, '#fff'); el(x + .04, y, r * .62, r * .62, 0, col); el(x + .07, y - .03, r * .2, r * .2, 0, '#fff'); };
    if (c.kind === 'dog') {
      const e = c.big || 1, flap = Math.sin(a.run) * .1 * (a.go || 0);
      el(.17, 0, .42, .38, 0, c.body); el(.56, 0, .3, .21, 0, c.snout); if (c.patch) { if (fine) { el(.08, -.17, .26, .2, 0, c.back); el(.08, .17, .26, .2, 0, c.back); el(.2, 0, .3, .07, 0, c.body); } }
      for (const s of [-1, 1]) el(-.04 - .06 * (e - 1), s * (.4 + .06 * (e - 1)), .33 * e, .18, s * (2.55 + flap), c.ear);
      el(.83, 0, .1, .13, 0, INK); eye(.3, -.18); eye(.3, .18); 
      if (c.patch && fine && !a.nap && !a.glad) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(.3, s * .18, .14, .14, 0, Math.PI / 2, Math.PI * 1.5); g.fillStyle = c.back; g.fill(); }
    } else if (c.kind === 'weasel') {
      for (const s of [-1, 1]) { el(-.06, s * .33, .17, .16, 0, c.ear); if (fine) el(-.03, s * .34, .09, .085, 0, '#ffb3a0'); }
      el(.14, 0, .43, .37, 0, c.body); el(.52, 0, .25, .19, 0, c.snout); if (fine) for (const s of [-1, 1]) el(.3, s * .25, .2, .1, s * -.35, c.snout); el(.75, 0, .08, .1, 0, INK); eye(.27, -.17); eye(.27, .17);
      if (fine) { g.strokeStyle = c.rim || CREAM; g.lineWidth = .03; for (const s of [-1, 1]) for (const q of [0, .2]) { g.beginPath(); g.moveTo(.56, s * .13); g.lineTo(.62 + q, s * (.46 - q * .5)); g.stroke(); } }
      if (c.gran && fine) { g.strokeStyle = '#7a2cc0'; g.lineWidth = .06; for (const s of [-1, 1]) { g.beginPath(); g.arc(.28, s * .18, .17, 0, T); g.stroke(); } el(-.14, 0, .23, .23, 0, '#efe8f5'); el(-.14, 0, .12, .12, 0, '#d9cde6'); }
    } else if (c.kind === 'gecko') {
      el(.16, 0, .42, .32, 0, c.body); el(.44, 0, .27, .25, 0, c.snout); if (fine) { el(0, 0, .1, .1, 0, c.back); el(.63, -.07, .025, .025, 0, INK); el(.63, .07, .025, .025, 0, INK); } for (const s of [-1, 1]) { el(.2, s * .29, .17, .16, 0, c.body); eye(.22, s * .3, .14); }
    } else if (c.kind === 'cat') {
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-.2, s * .1); g.lineTo(-.12, s * .56); g.lineTo(.3, s * .34); g.closePath(); put(c.ear); if (fine) { g.beginPath(); g.moveTo(-.08, s * .24); g.lineTo(-.05, s * .46); g.lineTo(.16, s * .33); g.closePath(); put('#ffb3a8'); } }
      el(.15, 0, .41, .41, 0, c.body); if (fine) { g.strokeStyle = c.back; g.lineWidth = .08; for (const s of [-.13, 0, .13]) { g.beginPath(); g.moveTo(-.18, s); g.lineTo(.04, s); g.stroke(); } el(.42, 0, .15, .2, 0, c.snout); el(.53, 0, .06, .07, 0, '#e8637a'); g.strokeStyle = CREAM; g.lineWidth = .03; for (const s of [-1, 1]) for (const q of [.1, .3]) { g.beginPath(); g.moveTo(.42, s * .14); g.lineTo(.5 + q * .6, s * (.56 - q * .3)); g.stroke(); } if (a.nap || a.glad || a.blink) { eye(.24, -.19); eye(.24, .19); } else for (const s of [-1, 1]) { el(.24, s * .2, .13, .14, 0, '#c8f25a'); el(.27, s * .2, .1, .04, 0, INK); } }
    } else if (c.kind === 'croc') {
      const o = a.full ? .13 : 0; el(.05, 0, .42, .4, 0, c.body); el(.5, 0, .5, .27 + o, 0, c.snout); if (fine) { for (const s of [-1, 1]) { for (let q = 0; q < 4; q++) { g.beginPath(); const x = .32 + q * .15, y = s * (.24 + o - q * q * .012); g.moveTo(x - .055, y); g.lineTo(x, y + s * .12); g.lineTo(x + .055, y); g.fillStyle = CREAM; g.fill(); } el(.88, s * .09, .035, .03, 0, INK); } if (a.full) { el(.5, 0, .3, .3, 0, '#7fbf5c'); el(.5, 0, .2, .2, 0, '#a9d070'); } } for (const s of [-1, 1]) { el(.08, s * .22, .19, .17, 0, c.body); eye(.11, s * .22, .13); } if (fine) { el(-.16, .3, .13, .1, .6, '#ff5c8a'); el(-.16, .1, .1, .1, 0, '#ff5c8a'); el(-.17, .2, .06, .06, 0, '#ffb3c8'); }
    } else if (c.kind === 'snake') {
      if (fine && Math.sin(a.run * .7 + 2) > .1) { g.strokeStyle = '#7a1030'; g.lineWidth = .06; g.beginPath(); g.moveTo(.6, 0); g.lineTo(.88, 0); g.lineTo(1.02, -.1); g.moveTo(.88, 0); g.lineTo(1.02, .1); g.stroke(); } el(.2, 0, .47, .4, 0, c.body); if (fine) { el(.02, 0, .16, .1, 0, c.back); el(.58, -.07, .03, .025, 0, INK); el(.58, .07, .03, .025, 0, INK); } eye(.28, -.22); eye(.28, .22);
    } else {
      if (pass !== 'shade') { g.strokeStyle = flat || INK; g.lineWidth = .06 + rim * .6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(.1, s * .2); g.quadraticCurveTo(.4, s * .6, .72, s * .5); g.stroke(); el(.72, s * .5, .07, .07, 0, c.paw); } } el(.12, 0, .48, .47, 0, '#f3672e'); eye(.3, -.2, .15); eye(.3, .2, .15); if (fine) { el(.12, -.36, .09, .06, 0, '#ffa06b'); el(.12, .36, .09, .06, 0, '#ffa06b'); g.beginPath(); g.arc(.42, 0, .09, -1, 1); g.strokeStyle = INK; g.lineWidth = .05; g.stroke(); }
    }
    g.restore();
  }
}

export function ball(g, x, y, r, spin, lift, sx, sy) {
  g.fillStyle = '#1a0a2045'; g.beginPath(); g.ellipse(x + sx * (1 + lift * 5), y + sy * (1 + lift * 5), r, r, 0, 0, T); g.fill();
  const q = r * (1 + lift * .35); g.save(); g.translate(x, y); g.rotate(spin); g.fillStyle = BALL; g.beginPath(); g.arc(0, 0, q, 0, T); g.fill(); g.clip(); g.strokeStyle = '#fff'; g.lineWidth = q * .2; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * q * 1.25, 0, q * .85, 0, T); g.stroke(); } g.restore(); g.strokeStyle = '#6d7a10'; g.lineWidth = .05; g.beginPath(); g.arc(x, y, q, 0, T); g.stroke();
}

export function treat(g, k, x, y, t, sx, sy) {
  const s = Math.min(1, t * 5) * (1 + Math.sin(t * 5) * .05); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#1a0a2038'; g.beginPath(); g.arc(sx, sy, .66, 0, T); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, .66, 0, T); g.fill(); g.strokeStyle = INK; g.lineWidth = .05; g.stroke(); g.lineCap = 'round';
  if (k === 'bread') { for (const [w, c] of [[.36, '#a65a1c'], [.27, '#e8a548']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-.29, .17); g.lineTo(.29, -.17); g.stroke(); } g.strokeStyle = '#fff0c4'; g.lineWidth = .055; for (const q of [-.22, 0, .22]) { g.beginPath(); g.moveTo(q - .01, -q * .58 - .1); g.lineTo(q + .03, -q * .58 + .1); g.stroke(); } }
  else { ball(g, -.19, .08, .24, .5, 0, 0, 0); ball(g, .2, -.08, .24, 1.8, 0, 0, 0); }
  g.restore();
}

/* The cloud over the cat's court */
export function cloud(g, t) {
  const puffs = (dy, grow, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = -1 + i * 1.5 + Math.sin(t * .35 + i * 2.1) * .3, y = 8.5 + s * 1.15 + dy + Math.sin(i * 1.7 + s) * .25, r = 1.05 + Math.sin(i * 2.6 + s * 2) * .2 + grow; g.moveTo(x + r, y); g.arc(x, y, r, 0, T); } g.rect(-2, 7.2 + dy, 14, 2.6); g.fill(); };
  puffs(.28, .06, '#10183d'); puffs(0, 0, '#5566b4'); puffs(-.2, -.24, '#6a7cc9');
}
