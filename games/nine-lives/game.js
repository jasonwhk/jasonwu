'use strict';
const $ = id => document.getElementById(id), { R, O, L, INK, LOOK } = Art, E = Engine;
const load = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
let S = E.create(), mode = 'menu', best = +load('nine-lives-best', 0), noteLeft = 0, clock = 0, pops = [], sound = load('nine-lives-sound', '1') === '1';
const ENDS = {
  taxi: ['Taxi! They never indicate.', 'The taxi was free. Now it is not.'], car: ['The car won.', 'Look left. Then right. Then left.'], bus: ['That was the bus to the airport.', 'She caught the bus. Sort of.'],
  cart: ['Run over by breakfast.', 'Flattened by sesame rings.'], scooter: ['Somebody’s pizza was in a hurry.', 'Scooters do not brake for cats.'], tram: ['The tram always has right of way.', 'Ding ding.'],
  water: ['Some cats like water. Not this one.', 'Splash. How embarrassing.', 'That was not a boat.'], edge: ['Next stop: the Black Sea.', 'Carried off. Hop sooner.'], dog: ['That was a dog.', 'Woof.'], hungry: ['Starved. She last ate a minute ago.', 'Dinner went cold.'],
};
const pick = a => a[Math.random() * a.length | 0], lives = n => n === 1 ? 'Last life.' : `${n} lives left.`;
function note(text, secs = 1.6, big = false) { $('note').textContent = text; $('note').className = big ? 'big' : ''; noteLeft = secs; }

/* ---------- screen ---------- */
const cv = $('view'), g = cv.getContext('2d'); let W = 1, H = 1, C = 40, RH = 40, ox = 0, y0 = 0, dpr = 1, art, back, bits = [], streaks = [];
const X = x => ox + (x + .5) * C, Y = r => y0 - r * RH, look = () => LOOK[S.day % 7];
function size() {
  const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return; dpr = Math.min(3, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  C = Math.min(W / 9, H / 14.2); RH = Math.max(C, Math.min(C * 1.2, (H - C * 2) / 12.6)); ox = (W - 9 * C) / 2;
  const spare = H - 12.5 * RH - 1.9 * C; y0 = H - RH * .5 - Math.max(0, spare) * .35;
  S.lo = -Math.floor(ox / C + .05); S.hi = 8 - S.lo; art = Art.sprites(C, dpr); back = null; pops = []; weather();
}
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function unit(l, x, y, f, s = 1) { l.save(); l.translate(x, y); l.scale(C * s, C * s); f(l); l.restore(); }
function paintBack() {
  back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; back.day = S.day; back.fed = S.fed.join(); const l = back.getContext('2d'), k = look(), r = rnd(77); l.scale(dpr, dpr);
  const shade = (a, b, y1, y2) => { const q = l.createLinearGradient(0, y1, 0, y2); q.addColorStop(0, a); q.addColorStop(1, b); return q; }, band = (c, a, b) => { l.fillStyle = c; l.fillRect(0, a, W, b - a); };
  const shore = Y(12) + RH * .5, quayT = Y(6) - RH * .5, roadT = Y(5) - RH * .5, roadB = Y(1) + RH * .5, ground = Y(12) + C * .3;
  band(shade(...k.sky, 0, ground), 0, ground); if (k.weather === 'stars') { for (let i = 0; i < 70; i++) O(l, '#fff', r() * W, r() * ground * .7, .5 + r()); O(l, '#fff3c9', W * .86, C * .5, C * .28); O(l, k.sky[0], W * .86 - C * .11, C * .45, C * .24); }
  l.fillStyle = k.hill; l.beginPath(); l.moveTo(0, ground); for (let x = 0; x <= W + 20; x += 20) l.lineTo(x, ground - C * (2.1 + Math.sin(x / C * .55 + 1) * .5 + Math.sin(x / C * .23) * .4)); l.lineTo(W, ground); l.fill();
  // houses, with trees and more houses out to the edge of the screen
  const n = Math.ceil((ox + C) / (C * 1.8)) + 1;
  for (let i = -n; i < 5 + n; i++) if ((i < 0 || i > 4) && E.mod(i, 3) === 1) { unit(l, X(.4 + i * 1.8) - C * .5, ground - C * .95, q => Art.tree(q, .62, k)); unit(l, X(.4 + i * 1.8) + C * .4, ground - C * .8, q => Art.tree(q, .54, k)); }
  for (let i = -n; i < 5 + n; i++) if (i >= 0 && i < 5 || E.mod(i, 3) !== 1) { const h = Math.min([2.2, 2.5, 2.1, 2.6, 2.3, 2.45, 2.15][E.mod(i, 7)], ground / C - .42); unit(l, X(.4 + i * 1.8), ground, q => Art.house(q, E.mod(i, 8), h, k, i >= 0 && i < 5 && !S.fed[i])); }
  if (k.dark) { l.globalAlpha = k.dark * .5; band('#1a1550', 0, ground); l.globalAlpha = 1; }
  band('#d8cbb8', ground - 1, shore); band('#a8978d', shore - C * .12, shore);
  band(shade(...k.sea, shore, quayT), shore, quayT); band('#1d102630', shore, shore + C * .14);
  // quay and street
  band(k.pave, quayT, H); const joints = (a, b) => { l.strokeStyle = k.joint; l.lineWidth = Math.max(1, C * .035); l.beginPath(); for (let j = 0, y = a; y < b; j++, y += C * .5) { l.moveTo(0, y); l.lineTo(W, y); for (let x = ox % C + (j % 2) * C * .5 - C; x < W; x += C) { l.moveTo(x, y); l.lineTo(x, Math.min(b, y + C * .5)); } } l.stroke(); };
  joints(quayT, roadT); joints(roadB, H); band(k.weather === 'snow' ? '#fff' : '#fff5e6', quayT, quayT + C * .13); band('#7a6276', quayT - C * .1, quayT);
  for (let x = ox % (C * 2) + C - C * 2; x < W + C; x += C * 2) { O(l, '#1d102640', x + 3, quayT + C * .16, C * .11, C * .05); R(l, INK, x - C * .06, quayT - C * .06, C * .12, C * .2, 2); R(l, INK, x - C * .1, quayT - C * .1, C * .2, C * .08, 3); }
  band(k.road, roadT, roadB); band('#fff5e6', roadT, roadT + C * .07); band('#fff5e6', roadB - C * .07, roadB); band('#1d102640', roadT + C * .07, roadT + C * .2);
  l.strokeStyle = '#ffffff75'; l.lineWidth = C * .05; l.setLineDash([C * .5, C * .5]); for (const q of [1.5, 2.5, 3.5]) { l.beginPath(); l.moveTo(ox % C - C, Y(q)); l.lineTo(W, Y(q)); l.stroke(); } l.setLineDash([]);
  for (const d of [.16, .4]) { band('#1d102680', Y(5) + C * d - C * .035, Y(5) + C * d + C * .035); band('#b9aecb', Y(5) + C * d - C * .035, Y(5) + C * d); }
  // the near pavement: tulips along the bottom, blossom trees where there is room
  const low = Y(0) + RH * .5; if (H - low > 6) { band(k.weather === 'snow' ? '#e6ecf6' : '#3f8f57', low, H); for (let x = 4; x < W; x += C * .3) { const y = low + 5 + r() * Math.max(2, H - low - 8), c = ['#ff3b5c', '#ffcb1f', '#fff', '#ff7ab8'][r() * 4 | 0]; L(l, '#2a6b3f', 2, [x, y + C * .22], [x, y]); l.fillStyle = c; l.beginPath(); l.moveTo(x - C * .08, y - C * .14); l.lineTo(x - C * .03, y - C * .07); l.lineTo(x, y - C * .16); l.lineTo(x + C * .03, y - C * .07); l.lineTo(x + C * .08, y - C * .14); l.quadraticCurveTo(x + C * .1, y + C * .06, x, y + C * .06); l.quadraticCurveTo(x - C * .1, y + C * .06, x - C * .08, y - C * .14); l.fill(); } }
  for (let i = 0; i < W * RH * 2 / 1500; i++) O(l, k.weather === 'snow' ? '#fff' : k.dark > .2 ? '#a3558f' : '#d42d8c', r() * W, r() < .5 ? quayT + C * .2 + r() * (roadT - quayT - C * .25) : roadB + r() * (low - roadB), 1 + r() * C * .05, 1 + r() * C * .025);
  if (k.weather === 'rain') for (let i = 0; i < W / 26; i++) { const x = r() * W, y = roadT + r() * (roadB - roadT); O(l, '#8fa3bd55', x, y, C * (.3 + r() * .4), C * .08); }
  streaks = Array.from({ length: Math.round(W / C * 5 * 1.5) }, () => ({ row: 7 + (r() * 5 | 0), x: r() * (W / C + 4), y: (r() - .5) * .85, w: .25 + r() * .7, hi: r() < .6 }));
}
function weather() { const n = { rain: 70, snow: 80, petals: 34 }[look().weather] || 0; bits = Array.from({ length: Math.round(n * Math.min(2.5, W / 390)) }, () => ({ x: Math.random(), y: Math.random(), s: .5 + Math.random() })); }

/* ---------- drawing ---------- */
function sprite(kind, x, y, flip, alpha = 1, sink = 0) {
  const s = art[kind], w = s.w * C, h = 1.9 * C; g.save(); g.globalAlpha = alpha; g.translate(X(x) - C * .5 + s.len * C / 2, y + sink * C); if (flip) g.scale(-1, 1);
  if (sink) { g.beginPath(); g.rect(-w, -h, w * 2, h + C * .22 - sink * C); g.clip(); } g.drawImage(s.c, -w / 2, -1.25 * C, w, h); g.restore();
}
function laneThings(row) {
  const l = E.lane(row, S.day), left = S.lo - 1, right = S.hi + 1, flip = l.v < 0;
  for (const it of l.items) for (let x = it.x + l.v * S.t + Math.floor((left - it.x - l.v * S.t - it.len) / l.P) * l.P; x < right + 1; x += l.P) {
    if (x + it.len < left - 1) continue; const at = x + .5; // positions name cell middles, sprites start at their left edge
    if (it.kind === 'dolphins' || it.kind === 'pair') {
      const a = E.afloat(it, S.t); if (a < 1) for (let i = 0; i < 6; i++) { const u = E.mod(S.t * 1.3 + i * .37, 1); g.globalAlpha = 1 - u; O(g, '#fff', X(at - .5 + it.len * E.mod(i * .37, 1)), Y(row) + C * .15 - u * C * .2, C * (.04 + u * .06)); } g.globalAlpha = 1;
      if (a > 0) for (let i = 0; i < it.len; i++) sprite('dolphin', at + i, Y(row) + Math.sin(S.t * 3 + i * 1.3 + row) * C * .025, flip, 1, (1 - a) * .42);
    } else sprite(it.kind, at, Y(row) + (row > 6 ? Math.sin(S.t * 1.6 + it.x) * C * .02 : it.kind === 'scooter' || it.kind === 'cart' ? Math.abs(Math.sin(S.t * 14 + it.x)) * -C * .015 : 0), flip);
  }
}
function lamps() { // headlights in the dark
  g.globalCompositeOperation = 'lighter'; for (let row = 1; row < 6; row++) { const l = E.lane(row, S.day), d = Math.sign(l.v); for (const it of l.items) if (it.kind !== 'cart') for (let x = it.x + l.v * S.t + Math.floor((S.lo - 4 - it.x - l.v * S.t) / l.P) * l.P; x < S.hi + 4; x += l.P) { const a = X(d > 0 ? x + it.len : x), y = Y(row), q = g.createLinearGradient(a, 0, a + d * C * 1.5, 0); q.addColorStop(0, '#ffe9a068'); q.addColorStop(1, '#ffe9a000'); g.fillStyle = q; g.beginPath(); g.moveTo(a, y - C * .02); g.lineTo(a + d * C * 1.5, y - C * .16); g.lineTo(a + d * C * 1.5, y + C * .36); g.lineTo(a, y + C * .14); g.fill(); } } g.globalCompositeOperation = 'source-over';
}
function draw() {
  if (!back || back.day !== S.day || back.fed !== S.fed.join()) { if (back && back.day !== S.day) weather(); paintBack(); }
  const k = look(), c = S.cat, ground = Y(12) + C * .3; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(back, 0, 0, W, H);
  for (const s of streaks) { const l = E.lane(s.row, S.day), n = W / C + 4, x = (E.mod(s.x + l.v * S.t * .8, n) - 2) * C; R(g, s.hi ? k.hi : k.lo, x, Y(s.row) + s.y * RH, s.w * C, Math.max(1.5, C * .045), C * .03); }
  E.HOMES.forEach((h, i) => {
    const gu = S.guest && S.guest.i === i ? S.guest : null, eating = (S.state === 'eat' || S.state === 'full') && S.home === i;
    if (!S.fed[i] || eating) {
      const dog = gu && gu.kind === 'dog'; if (eating && S.fed[i]) unit(g, X(h), ground, q => { q.fillStyle = '#ffdf8a'; q.beginPath(); q.roundRect(-.33, -1.09, .66, 1.09, [.33, .33, 0, 0]); q.fill(); });
      g.save(); g.beginPath(); g.rect(X(h) - C * (eating || dog ? .7 : .33), ground - C * 1.2, C * (eating || dog ? 1.4 : .66), C * 1.2); g.clip(); unit(g, X(h), ground, q => Art.owner(q, i, S.t, eating), .97); g.restore();
      if (dog) unit(g, X(h) - C * .5 + (gu.age < .8 ? C * (.8 - gu.age) * .3 : 0), ground - C * .1, q => { q.globalAlpha = Math.min(1, gu.age * 2); q.drawImage(art.dog.c, -.35, -1.25, art.dog.w, 1.9); });
      else unit(g, X(h) + (eating ? C * .28 : 0), ground + C * .06, q => { Art.bowl(q, !eating || S.wait > .5, S.left / E.WARM, S.t); if (gu && gu.age < 6) { q.translate(0, -.18 - Math.abs(Math.sin(S.t * 5)) * .1); q.scale(1.25, 1.25); Art.anchovy(q); } });
    } else { unit(g, X(h), ground - C * .72, q => Art.heart(q, '#ff5f9a'), .8); unit(g, X(h), ground + C * .06, q => Art.bowl(q, false, 0, 0)); }
  });
  for (let r = 11; r > 6; r--) laneThings(r);
  if (S.kitten) unit(g, X(E.kittenX(S)), Y(8) - C * .12, q => { q.scale(.62, .62); Art.cat(q, { face: 'down', t: S.t }); });
  const dog = E.dogAt(S); if (dog) unit(g, X(dog.x), Y(6), q => { q.scale(dog.dir, 1); q.drawImage(art.dog.c, -.85, -1.25 - Math.abs(Math.sin(S.t * 9)) * .05, art.dog.w, 1.9); });
  for (let r = 5; r > 0; r--) laneThings(r);
  if (k.dark) { g.globalAlpha = k.dark; g.fillStyle = '#1a1550'; g.fillRect(0, ground + C * .3, W, H); g.globalAlpha = 1; if (k.dark > .05) lamps(); }
  drawCat(c, ground);
  g.fillStyle = k.weather === 'petals' ? '#f266b0' : '#fff'; g.strokeStyle = '#dcecf5a0'; g.lineWidth = 1.4; if (k.weather === 'rain') g.beginPath();
  for (const b of bits) { const u = calm ? 0 : clock, v = { rain: 1.5, snow: .09, petals: .07 }[k.weather] || 0, y = E.mod(b.y + u * v * b.s, 1) * (H + 20) - 10, x = E.mod(b.x + (k.weather === 'rain' ? -u * .12 : Math.sin(u + b.s * 9) * .02 + u * .01), 1) * W; if (k.weather === 'rain') { g.moveTo(x, y); g.lineTo(x - 2, y + 13 * b.s); } else { g.beginPath(); g.ellipse(x, y, 2.2 * b.s + 1, (k.weather === 'snow' ? 2.2 : 1.2) * b.s + 1, b.s * 9 + u, 0, 7); g.fill(); } } if (k.weather === 'rain') g.stroke();
  for (const p of pops) { g.globalAlpha = Math.min(1, p.left * 2); g.font = `400 ${C * .55}px Kavoon,system-ui,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = C * .14; g.strokeStyle = INK; g.fillStyle = '#fff'; const y = p.y - (1.4 - p.left) * C * .5; g.strokeText(p.text, p.x, y); g.fillText(p.text, p.x, y); g.globalAlpha = 1; }
}
function drawCat(c, ground) {
  const fat = S.state === 'full' ? 5 : S.fed.filter(Boolean).length - (S.state === 'eat' ? 1 : 0), t = S.t;
  let y = Y(c.row) + (c.row > 6 && c.row < 12 ? -C * .14 : 0); if (c.hop) { const k = Math.min(1, c.hop.k), w = r => Y(r) - (r > 6 && r < 12 ? C * .14 : 0); y = w(c.hop.row) + (w(c.hop.tr) - w(c.hop.row)) * k; }
  const put = o => unit(g, X(c.x), y, q => { Art.cat(q, { face: c.face, fat, t, hop: c.hop ? c.hop.k : 0, bump: c.bump, ...o }); if (c.carry && !o.flat) { q.translate(0, c.face === 'up' ? -.42 : -.48); q.scale(.5, .5); Art.cat(q, { face: 'down', t }); } }, 1.12);
  if (S.state === 'full') return unit(g, X(E.HOMES[S.home]) - C * .3, ground + C * .02, q => Art.cat(q, { face: 'down', fat: 6, t, eat: true, hop: Math.abs(Math.sin(t * 5)) * .5 }), 1.1);
  if (S.state === 'eat') { return unit(g, X(c.x) - C * .22, ground, q => { q.translate(0, -.08 + Math.abs(Math.sin(t * 14)) * .03); Art.cat(q, { face: 'right', fat, t, eat: true }); }, .95); }
  if (S.state === 'dead' || S.state === 'over') {
    const u = S.state === 'over' ? 9 : 1.7 - S.wait, wet = S.how === 'water' || S.how === 'edge', x = Math.max(C * .6, Math.min(W - C * .6, X(c.x)));
    if (wet) { if (u < .7) { g.globalAlpha = 1 - u / .7; g.strokeStyle = '#fff'; g.lineWidth = C * .07; for (const q of [.4, .8]) { g.beginPath(); g.ellipse(x, y + C * .2, C * q * (.4 + u), C * q * (.15 + u * .4), 0, 0, 7); g.stroke(); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; O(g, '#fff', x + Math.cos(a) * u * C * 1.1, y + Math.sin(a) * u * C * .5 - Math.sin(u / .7 * 3.14) * C * .7, C * .07); } g.globalAlpha = 1; } }
    else if (c.row < 12) put({ face: 'down', flat: true }); else if (u < .4) put({ face: 'down' });
    if (u > .25 && u < 2) { g.globalAlpha = Math.min(1, (1.75 - u) * 3); unit(g, x + Math.sin(u * 5) * C * .15, y - (u - .25) * C * 1.6, q => Art.ghost(q, clock)); g.globalAlpha = 1; }
    return;
  }
  put({});
}

/* ---------- sound ---------- */
let ac; const audio = () => { if (!sound) return null; try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); return ac; } catch { return null; } };
function tone(f, to, len, v = .1, wait = 0, type = 'triangle') { const a = audio(); if (!a) return; const t = a.currentTime + wait, o = a.createOscillator(), q = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(v, t + .008); q.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(q).connect(a.destination); o.start(t); o.stop(t + len + .02); }
function meow(sad, wait = 0) { const a = audio(); if (!a) return; const t = a.currentTime + wait, o = a.createOscillator(), f = a.createBiquadFilter(), q = a.createGain(), n = sad ? .6 : .38; o.type = 'sawtooth'; o.frequency.setValueAtTime(sad ? 620 : 520, t); o.frequency.linearRampToValueAtTime(sad ? 780 : 860, t + n * .35); o.frequency.linearRampToValueAtTime(sad ? 330 : 600, t + n); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + n * .4); f.frequency.linearRampToValueAtTime(800, t + n); q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(.16, t + .05); q.gain.exponentialRampToValueAtTime(.0001, t + n); o.connect(f).connect(q).connect(a.destination); o.start(t); o.stop(t + n + .02); }
function splash() { const a = audio(); if (!a) return; const n = a.sampleRate * .5 | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = a.createBufferSource(), f = a.createBiquadFilter(), q = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1400; q.gain.value = .3; s.connect(f).connect(q).connect(a.destination); s.start(); }
const tune = (notes, step = .1) => notes.forEach((f, i) => tone(f, f, step * 2.2, .11, i * step));
const PLAY = {
  hop: () => tone(330 + S.cat.row * 22, 520 + S.cat.row * 26, .07, .06), wall: () => tone(170, 120, .1, .1), full: () => { tone(170, 120, .1, .1); note('She already ate there. Try a lit door.', 1.3); }, kitten: () => { meow(false); note('A kitten! Bring it to a bowl for 200 extra.', 1.8); },
  home: () => { tune([294, 311, 370, 392, 440]); pop(); }, bonus: () => { tune([294, 311, 370, 392, 440, 466, 554, 587], .08); pop(); }, splash: () => { splash(); meow(true, .15); died(); },
  hit: () => { if (S.how === 'tram') { tone(1500, 1490, .3, .12); tone(1500, 1490, .4, .12, .16); } else if (S.how === 'dog') { tone(260, 120, .12, .2, 0, 'sawtooth'); tone(280, 120, .14, .2, .2, 'sawtooth'); } else if (S.how !== 'hungry') { tone(392, 390, .16, .07, 0, 'square'); tone(494, 492, .16, .07, 0, 'square'); } meow(true, .25); died(); },
  day: () => { tune([294, 370, 440, 587, 440, 587, 740, 880], .13); note(`${E.DAYS[S.day % 7]}: five dinners, five happy owners.`, 2.4); },
  newday: () => { if (S.day % 7) note(E.DAYS[S.day % 7], 1.6, true); else { mode = 'week'; card('A whole week!', `${S.day * 5} dinners, and nobody suspects a thing. Next week the traffic is faster.`, '', 'Another week'); } },
  over: () => { mode = 'over'; const rec = S.score > best; if (rec) { best = S.score; save('nine-lives-best', best); } const n = S.day * 5 + S.fed.filter(Boolean).length; card(rec && S.score ? 'New best!' : 'Nine lives, gone', `${S.score} points. Pamuk made it to ${E.DAYS[S.day % 7]}${S.day > 6 ? ` of week ${1 + (S.day / 7 | 0)}` : ''} and ate ${n} dinner${n === 1 ? '' : 's'}.`, rec ? '' : `Your best is ${best}.`, 'Play again'); },
};
function died() { note(`${pick(ENDS[S.how])} ${S.lives ? lives(S.lives) : ''}`, 1.7); }
function pop() { pops.push({ x: X(E.HOMES[S.home]), y: Y(10.8), text: `+${S.gain}`, left: 1.4 }); }

/* ---------- play ---------- */
const FACE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l5 3h4l5-3v8a7 6.5 0 0 1-14 0z" fill="#fff"/><path d="M3 3l5 3-5 3zM17 3l-5 3 5 3z" fill="#f08a3c"/><circle cx="7.3" cy="11" r="1.2" fill="#2c1338"/><circle cx="12.7" cy="11" r="1.2" fill="#2c1338"/></svg>';
$('lives').innerHTML = FACE.repeat(9); let shown = '';
function hud() {
  const key = [S.score, S.lives, best].join(); if (key !== shown) { shown = key; $('score').textContent = S.score; $('best').textContent = best ? `best ${best}` : ''; [...$('lives').children].forEach((e, i) => e.classList.toggle('gone', i >= S.lives)); $('lives').setAttribute('aria-label', `${S.lives} of 9 lives`); }
  $('bar').style.transform = `scaleX(${S.left / E.WARM})`; $('bar').className = S.left < 8 ? 'low' : ''; $('warmT').textContent = S.left < 8 ? 'Going cold' : 'Dinner';
}
function card(title, text, how, go) { $('title').textContent = title; $('text').textContent = text; $('how').textContent = how; $('how').hidden = !how; $('go').textContent = go; $('card').hidden = false; $('pause').hidden = true; note('', 0); }
function go() {
  audio(); if (mode === 'menu' || mode === 'over') { S = E.create(); size(); note(E.DAYS[0], 1.4, true); meow(false); } mode = 'play'; $('card').hidden = true; $('pause').hidden = false; $('go').blur();
}
function pause() { if (mode !== 'play') return; mode = 'pause'; card('Paused', `${E.DAYS[S.day % 7]}, ${S.score} points.`, '', 'Keep going'); }
function act(x, y) { if (mode === 'play') E.move(S, x, y); }
const KEYS = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (KEYS[e.code] && mode === 'play') { e.preventDefault(); if (!e.repeat) act(...KEYS[e.code]); } else if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'play') pause();
  else if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyP') && !$('card').hidden && !e.target.closest('button,a')) { e.preventDefault(); go(); }
});
// A tap hops forward. A swipe hops as soon as its direction is clear, without waiting for the finger to lift.
let finger = null; const stage = $('stage');
stage.addEventListener('pointerdown', e => { if (e.target.closest('#card') || mode !== 'play') return; audio(); finger = { id: e.pointerId, x: e.clientX, y: e.clientY, done: false }; });
addEventListener('pointermove', e => { if (!finger || finger.id !== e.pointerId) return; const x = e.clientX - finger.x, y = e.clientY - finger.y; if (Math.max(Math.abs(x), Math.abs(y)) < (finger.done ? 44 : 18)) return; Math.abs(x) > Math.abs(y) ? act(Math.sign(x), 0) : act(0, -Math.sign(y)); finger.x = e.clientX; finger.y = e.clientY; finger.done = true; });
addEventListener('pointerup', e => { if (finger && finger.id === e.pointerId) { if (!finger.done) act(0, 1); finger = null; } }); addEventListener('pointercancel', () => finger = null);
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('go').onclick = go; $('pause').onclick = pause;
const soundLabel = () => { $('sound').textContent = sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', sound); }; soundLabel();
$('sound').onclick = () => { sound = !sound; save('nine-lives-sound', sound ? 1 : 0); soundLabel(); if (sound) meow(false); };
document.addEventListener('visibilitychange', () => document.hidden && pause()); addEventListener('blur', pause); new ResizeObserver(size).observe(stage);

let last = 0, lag = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; clock += dt;
  if (mode === 'play') { lag += dt; while (lag >= 1 / 120) { lag -= 1 / 120; E.tick(S, 1 / 120); } } else if (mode === 'menu') S.t += dt;
  while (S.events.length) PLAY[S.events.shift()]?.();
  if (mode === 'play' && noteLeft > 0 && (noteLeft -= dt) <= 0) $('note').textContent = '';
  pops = pops.filter(p => (p.left -= dt) > 0); hud(); draw(); requestAnimationFrame(frame);
}
$('how').textContent = touch ? 'Tap to hop forward, swipe to go any other way. In the water, only things that float are safe.' : 'Hop with the arrow keys. In the water, only things that float are safe.';
size(); requestAnimationFrame(frame);
