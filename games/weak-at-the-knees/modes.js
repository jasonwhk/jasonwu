/* The small games. Each one is a function (L, api) that returns what the shell needs:
   draw(g, now), tick(dt), down(p), move(p), up(p), act() for the pink button, main() for its label, knobs() for sliders and buttons.
   api.next() finishes a round, api.win(star), api.lose(text), api.say(text), api.refresh() redraws the buttons. */
import { C, mix, words, disc, box, line, arrow, quark, flamingo, QUARKS, kingfisher, gnat, hippo, splash, burst } from './art.js';
import { Flock, Ledges, height, nameOf, NAMES, life, LIGHT, tally, W_MEV, reach, halfLife, NEUTRON_HALF, LIGHT_YEAR, through, tank, allowed, Pond, HEAT, MIN, HOUR, DAY, YEAR } from './engine.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, near = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r, TAU = Math.PI * 2;
const inside = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h, sway = (now, i) => Math.sin(now * 1.7 + i * 2.1) * 1.5;
const signed = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
const light = (g, k, x, y, s, t, face = 1) => k === 'e' || k === 'p' ? kingfisher(g, x, y, s, k, t, face) : gnat(g, x, y, s * 1.1, t, k === 'a');
const pill = (g, text, x, y, size = 15, bg = C.salt, fg = C.ink) => { g.font = `700 ${size}px Sansita, sans-serif`; const w = g.measureText(text).width + size * 1.3; box(g, x - w / 2, y - size * 1.05, w, size * 1.6, size * .8, bg); words(g, text, x, y + size * .12, size, fg, 'center'); };
const card = (g, x, y, w, h, c = C.salt) => { box(g, x, y + 3, w, h, 14, 'rgba(11,59,70,.25)'); box(g, x, y, w, h, 14, c); };

/* ---------- 1. Flip a quark ---------- */
function flip(L, api) {
  let birds, gone, busy = false; const set = r => { const list = L.rounds[r], big = list.length === 1; gone = null; busy = false; birds = list.map((k, i) => ({ k, x: big ? 192 : 82 + i * 108, y: big ? 352 : 350, s: big ? 1.95 : 1.12, q: k === 'n' ? [1, 0, 0] : [1, 1, 0], turn: k === 'n' ? [1, 0, 0] : [1, 1, 0], pink: k === 'n' ? 0 : 1, shake: 0 })); };
  return {
    set, down(p) {
      if (busy) return; for (const b of birds) for (let i = 0; i < 3; i++) if (near(p, b.x + QUARKS[i][0] * b.s, b.y + QUARKS[i][1] * b.s, Math.max(17, 9.5 * b.s))) {
        if (b.k === 'n' && !b.q[i]) { b.q[i] = 1; b.i = i; busy = true; gone = { t: 0, b, x: b.x + 26 * b.s, y: b.y - 30 }; api.sound('turn'); api.say('The ▼ became ▲. Out came a W, the messenger of the weak force. It broke up at once into an electron and an antineutrino.'); return; }
        b.shake = .5; api.sound('no'); return api.say(b.q[i] ? b.k === 'n' ? 'That would leave three ▼. Such a particle is much heavier, and there is no energy for it.' : 'A pink bird is lighter than a grey one. Turning it grey costs energy, and nobody pays here.' : 'That would make three ▲. Such a particle is much heavier, and there is no energy for it.');
      }
    },
    tick(dt) { for (const b of birds) b.shake = Math.max(0, b.shake - dt); if (!gone) return; const was = gone.t; gone.t += dt; const { b, t } = gone; b.turn[b.i] = ease(t / .6); b.pink = ease((t - .3) / .8); if (was < 1.25 && t >= 1.25) api.sound('fly'); if (t > 4.4) { b.k = 'p'; gone = null; api.next(true); } },
    draw(g, now) {
      birds.forEach((b, i) => flamingo(g, b.x + Math.sin(b.shake * 40) * b.shake * 8, b.y, b.s, { pink: b.pink, quarks: b.q, turns: b.turn, bob: sway(now, i), surprise: gone?.b === b, blink: (now + i * 1.3) % 4 < .13 }));
      if (birds.length === 1 && !gone && api.state() === 'play') { const b = birds[0], y = b.y - 61 * b.s; for (const i of [1, 2]) { g.strokeStyle = `rgba(255,255,255,${.55 + .35 * Math.sin(now * 5)})`; g.lineWidth = 3; g.beginPath(); g.arc(b.x + QUARKS[i][0] * b.s, y, 18, 0, TAU); g.stroke(); } }
      if (gone) { const { t, x, y } = gone, hx = clamp(x, 60, 300); if (t < 1.35) { const k = ease((t - .25) / .35) * (1 - ease((t - 1.1) / .25)); if (k > .02) { splash(g, hx, y + 12, 70 * ease((t - .3) / .6), 1 - ease((t - .7) / .5)); hippo(g, hx, y + 24 * (1 - k), .95 * k, now, 'W⁻'); } } else { const k = (t - 1.25) / 2.2; kingfisher(g, hx + 260 * k * k + 20 * k, y - 190 * k, 1.25, 'e', now); gnat(g, hx - 330 * k * k - 20 * k, y - 230 * k, 1.5, now, true); if (k < .75) { pill(g, 'electron', clamp(hx + 260 * k * k + 20 * k, 45, 315), y - 190 * k + 34, 14); pill(g, 'antineutrino', clamp(hx - 330 * k * k - 20 * k, 58, 300), y - 230 * k - 24, 14); } } }
    },
  };
}

/* ---------- 2. Charge and lepton count ---------- */
const TILES = ['e', 'p', 'v', 'a'];
function books(L, api) {
  let R, out, done, t = 0; const fit = () => { const a = tally(R.from, R.in), b = tally(R.to, [...out]); return { a, b, ok: a.q === b.q && a.l === b.l }; }, tile = i => [14 + (i % 2) * 168, 278 + (i >> 1) * 58, 164, 52];
  return {
    set(r) { R = L.rounds[r]; out = new Set(); done = 0; },
    down(p) { if (done) return; TILES.forEach((k, i) => { if (inside(p, ...tile(i))) { out.has(k) ? out.delete(k) : out.add(k); api.sound(out.has(k) ? 'tick' : 'tock'); if (fit().ok) { done = .01; api.sound('good'); } } }); },
    tick(dt) { t += dt; if (done && (done += dt) > 1.7) { done = -99; api.next(true); } },
    draw(g, now) {
      const { a, b, ok } = fit(), bird = (k, x) => flamingo(g, x, 178, .98, { pink: k === 'p' ? 1 : 0, quarks: k === 'p' ? [1, 1, 0] : [1, 0, 0], bob: sway(now, x) });
      if (R.flock) { flamingo(g, 40, 160, .6, { pink: 0 }); flamingo(g, 336, 160, .6, { pink: 0, face: -1 }); }
      bird(R.from[0], 88); bird(R.to[0], 232); arrow(g, 143, 128, 178, 128, C.ink, 5); R.in.forEach((k, i) => light(g, k, 34, 82 + i * 30, 1.05, now));
      [...out].forEach((k, i) => { const f = done > 0 ? done * done * 90 : 0; light(g, k, 304 + f, 78 + i * 42 - f * .5 + Math.sin(now * 3 + i) * 4, 1.15, now); });
      card(g, 14, 192, 332, 76); const row = (y, name, x, z) => { const good = x === z; words(g, name, 28, y, 17); words(g, signed(x), 176, y + 1, 21, C.ink, 'center', true); words(g, good ? '=' : '≠', 222, y + 1, 21, good ? '#0a7a5c' : C.wine, 'center'); words(g, signed(z), 268, y + 1, 21, good ? '#0a7a5c' : C.wine, 'center', true); if (good) { g.strokeStyle = '#0a7a5c'; g.lineWidth = 4; g.beginPath(); g.moveTo(310, y - 6); g.lineTo(316, y); g.lineTo(327, y - 13); g.stroke(); } };
      row(222, 'Charge', a.q, b.q); row(254, 'Lepton count', a.l, b.l); 
      TILES.forEach((k, i) => { const [x, y, w, h] = tile(i), on = out.has(k); card(g, x, y, w, h, on ? C.yellow : C.white); light(g, k, x + 28, y + 26, .95, on ? now : 0); words(g, LIGHT[k].name, x + 55, y + 23, 16); words(g, `${signed(LIGHT[k].q)}, lepton ${signed(LIGHT[k].l)}`, x + 55, y + 41, 14, '#47607a', 'left', false, 400); });
    },
  };
}

/* ---------- 3. Momentum: find the neutrino ---------- */
function push(L, api) {
  const O = { x: 180, y: 214 }; let e, f, v, drag, tries = 0, fly = 0, clean = true;
  const gap = () => Math.hypot(e[0] + f[0] + v[0], e[1] + f[1] + v[1]);
  return {
    set(r) { [e, f] = L.rounds[r]; v = [0, 0]; fly = 0; tries = 0; api.refresh(); }, main: () => ({ t: 'Let go', off: Math.hypot(...v) < 12 || fly > 0 }),
    act() { if (gap() < 15) { fly = .01; api.sound('fly'); api.refresh(); } else { tries++; clean = false; api.sound('no'); api.say(gap() < 45 ? 'Close. Something would still be pushed. Look at the gap in the small picture.' : 'That does not cancel. In the small picture the chain must end at the ring where it starts.'); } },
    down(p) { if (!fly) { drag = true; this.move(p); } }, move(p) { if (drag) { v = [clamp(p.x - O.x, -170, 170), clamp(p.y - O.y, -170, 170)]; api.refresh(); } }, up() { drag = false; },
    tick(dt) { if (fly && (fly += dt) > 2.2) { fly = 0; drag = false; api.next(clean); } },
    draw(g, now) {
      const k = fly ? fly * fly * 1.6 : 0, at = (q, m) => [O.x + q[0] * m, O.y + q[1] * m];
      if (!fly) { arrow(g, O.x, O.y, ...at(e, 1), C.sky, 7); arrow(g, O.x, O.y, ...at(f, 1), C.pink, 7); if (Math.hypot(...v) > 8) arrow(g, O.x, O.y, ...at(v, 1), C.white, 7); }
      const c = at(f, k * .35); for (const [x, y, p] of [[-15, 6, 1], [15, 4, 0], [0, 19, 1]]) flamingo(g, c[0] + x, c[1] + y, .42, { swim: true, pink: p, face: x > 0 ? -1 : 1 });
      let q = at(e, 1.22 + k); kingfisher(g, ...q, 1.2, 'e', now, e[0] < 0 ? -1 : 1); if (Math.hypot(...v) > 8) { q = at(v, 1 + 16 / Math.hypot(...v) + k * 1.4); gnat(g, ...q, 1.5, now, true); } else if (!drag) { g.setLineDash([5, 6]); g.strokeStyle = C.white; g.lineWidth = 3; g.beginPath(); g.arc(O.x, O.y, 48 + 4 * Math.sin(now * 4), 0, TAU); g.stroke(); g.setLineDash([]); }
      /* the small picture: arrows head to tail */
      const m = .42; g.save(); card(g, 10, 296, 132, 96, 'rgba(255,242,232,.95)'); const pts = [[0, 0], e, [e[0] + f[0], e[1] + f[1]], [e[0] + f[0] + v[0], e[1] + f[1] + v[1]]], xs = [0, e[0], pts[2][0]], ys = [0, e[1], pts[2][1]], cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, P = q => [76 + (q[0] - cx) * m, 344 + (q[1] - cy) * m]; g.beginPath(); g.rect(10, 296, 132, 96); g.clip();
      arrow(g, ...P(pts[0]), ...P(pts[1]), C.blue, 4); arrow(g, ...P(pts[1]), ...P(pts[2]), C.pink, 4); if (Math.hypot(...v) > 8) arrow(g, ...P(pts[2]), ...P(pts[3]), '#7a4be0', 4); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.beginPath(); g.arc(...P(pts[0]), 6.5, 0, TAU); g.stroke(); g.restore();
      words(g, 'Pushes added up', 14, 289, 15, C.white);
    },
  };
}

/* ---------- 4 and 5. Ledges ---------- */
function ledges(L, api) {
  let s, name, hop, miss = 0, busy = 0, shake = null, round = 0; const Y = (pink, i) => 392 - height(pink, i) * 49, X = pink => pink ? 268 : 92, spot = (pink, i, j) => X(pink) + (j ? 30 : -30);
  const birds = () => { const list = []; for (const pink of [false, true]) (pink ? s.p : s.n).forEach((v, i) => { for (let j = 0; j < v; j++) list.push({ pink, i: i + 1, j, x: spot(pink, i + 1, j), y: Y(pink, i + 1) }); }); return list; };
  return {
    set(r) { round = r; const [p, n, t] = L.rounds[r]; s = new Ledges(p, n); name = t; hop = null; busy = 0; api.refresh(); }, main: () => ({ t: 'Settled', off: !!hop || busy > 0 }),
    act() { if (s.settled()) { busy = .01; api.sound('good'); api.refresh(); } else { miss++; api.sound('no'); api.say('Not yet. One of the highest birds can still drop to a free place lower down on the other side.'); } },
    down(p) {
      if (hop || busy) return; const b = birds().reverse().find(b => inside(p, b.x - 26, b.y - 46, 52, 50)); if (!b) return; const from = { x: b.x, y: b.y }, j = s.room(b.pink, b.i);
      if (!j) { shake = { ...b, t: .4 }; miss++; api.sound('no'); return api.say('No free place lower down on the other side for that one. Birds only go down.'); }
      s.hop(b.pink, b.i); const side = b.pink ? s.n : s.p; hop = { from, to: { x: spot(!b.pink, j, side[j - 1] - 1), y: Y(!b.pink, j) }, pink: b.pink, i: j, j: side[j - 1] - 1, t: 0 }; api.sound('turn'); api.refresh();
    },
    tick(dt) { if (shake && (shake.t -= dt) <= 0) shake = null; if (hop && (hop.t += dt) > 1.15) { hop = null; const [a, b] = [s.count(true), s.count(false)], el = { 4: 'Beryllium', 5: 'Boron', 6: 'Carbon', 7: 'Nitrogen', 8: 'Oxygen', 9: 'Fluorine', 10: 'Neon' }[a]; name = `${el}-${a + b}`; api.sound('fly'); api.refresh(); } if (busy && (busy += dt) > 1.1) { busy = 0; api.next(miss === 0); } },
    draw(g, now) {
      card(g, 104, 6, 152, 34); words(g, name, 180, 30, 21, C.ink, 'center', true); pill(g, `${s.count(false)} grey`, 54, 27); pill(g, `${s.count(true)} pink`, 306, 27);
      for (const pink of [false, true]) for (let i = 1; i <= 6; i++) { const y = Y(pink, i), x = X(pink) - 62; box(g, x, y + 2, 124, 8, 4, 'rgba(11,59,70,.28)'); box(g, x, y - 1, 124, 7, 3.5, C.salt); }
      line(g, 180, 366, 180, 72, C.salt, 4); arrow(g, 180, 62, 180, 370, C.salt, 4);
      for (const b of birds()) { if (hop && hop.pink !== b.pink && b.i === hop.i && b.j === hop.j) continue; const d = shake && shake.pink === b.pink && shake.i === b.i && shake.j === b.j ? Math.sin(shake.t * 50) * 3 : 0; flamingo(g, b.x + d, b.y, .36, { pink: b.pink ? 1 : 0, face: b.j ? -1 : 1, bob: busy ? Math.sin(now * 9 + b.i) * 3 : sway(now, b.i + b.j), tuck: busy ? false : undefined }); }
      if (hop) { const t = ease(hop.t / .85), x = hop.from.x + (hop.to.x - hop.from.x) * t, y = hop.from.y + (hop.to.y - hop.from.y) * t - Math.sin(t * Math.PI) * 40; flamingo(g, x, y, .42, { pink: hop.pink ? 1 - t : t, tuck: false, surprise: true }); if (hop.t > .4) { const k = (hop.t - .4) * 1.4; light(g, hop.pink ? 'p' : 'e', x + 40 + 190 * k, y - 40 - 140 * k, .95, now); light(g, hop.pink ? 'v' : 'a', x - 40 - 190 * k, y - 50 - 120 * k, .95, now); } }
    },
  };
}

/* ---------- 6 to 9. The map of atoms ---------- */
const longTime = s => s === Infinity ? 'stays' : s < 120 ? `${Math.round(s)} s` : s < 2 * HOUR ? `${Math.round(s / MIN)} min` : s < 2 * DAY ? `${Math.round(s / HOUR)} h` : s < 2 * YEAR ? `${Math.round(s / DAY)} d` : s < 1e6 * YEAR ? `${Math.round(s / YEAR)} y` : `${(s / YEAR / 1e6).toFixed(1)} M y`;
function map(L, api) {
  let f = new Flock(L), order, shown = {}, anim = 1, done = 0, moves = 0, lastWait = false; const left = L.left ?? L.n, cols = L.n1 - left + 1, cw = 344 / cols, ch = 67, top = 78, cell = (z, n) => [10 + (n - left) * cw, top + (L.z1 - z) * ch, cw - 5, ch - 6];
  const met = () => order.need.every(([z, n, v]) => f.share(z, n) >= v), acted = snd => { anim = 0; moves++; api.sound(snd); if (met()) done = .01; else if (f.lost > .5) api.say('Too many grey birds. The flock has swum off the map. Press Start over.'); api.refresh(); }, free = () => !done && anim >= .6 && api.state() === 'play';
  const start = () => { f.reset(); shown = { ...f.pop }; anim = 1; done = 0; };
  return {
    h: 282, set(r) { order = L.orders[r]; start(); api.refresh(); }, again() { start(); api.say(L.say[api.round()]); api.refresh(); },
    knobs: () => [{ type: 'btns', cols: 2, items: [{ t: 'Add a grey bird', key: '+', off: !free() || f.lost > .5, fn() { if (!free()) return; f.add(); lastWait = false; acted('tick'); } }, ...L.waits.map(([t, s], i) => ({ t, key: `w${i}`, off: !free() || f.lost > .5, fn() { if (!free()) return; f.wait(s); lastWait = true; acted('turn'); } }))] }],
    tick(dt) { const was = anim; anim = Math.min(1, anim + dt * 1.3); if (was < .6 && anim >= .6) { shown = { ...f.pop }; api.refresh(); } if (done && (done += dt) > 1.9) { done = 0; api.next(moves <= L.par); } },
    draw(g, now) {
      card(g, 10, 6, 340, 40, done ? C.yellow : C.salt); const long = order.text.length > 25; words(g, `${long ? '' : 'Order: '}${order.text}`, 24, 32, long ? 16 : 18, C.ink, 'left'); words(g, `${moves} ${moves === 1 ? 'move' : 'moves'}`, 336, 32, 15, '#47607a', 'right');
      words(g, 'Pink birds ↑', 12, 67, 14, C.ink); words(g, 'Grey birds →', 348, 67, 14, C.ink, 'right');
      for (let z = L.z; z <= L.z1; z++) for (let n = left; n <= L.n1; n++) {
        const [x, y, w, h] = cell(z, n), t = life(z, n), stable = t === Infinity, v = shown[`${z},${n}`] || 0, want = order.need.find(q => q[0] === z && q[1] === n), real = stable && !KNOWN.has(nameOf(z, n)); if (real) continue;
        if (stable) { box(g, x, y + 4, w, h, 12, 'rgba(11,59,70,.3)'); box(g, x, y, w, h, 12, C.salt); } else box(g, x, y, w, h, 12, 'rgba(11,70,90,.45)');
        if (want) { g.strokeStyle = C.yellow; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, w, h, 12); g.stroke(); }
        const c = stable ? C.ink : C.white, s = cw < 64 ? 14 : 17; words(g, `${NAMES[z][0]}-${z + n}`, x + 7, y + 19, s, c); words(g, longTime(t), x + 7, y + 35, cw < 64 ? 13 : 14, c, 'left', false, 400);
        if (v > .004) { const pct = v > .995 ? '100%' : `${Math.max(1, Math.round(v * 100))}%`, bh = 21; box(g, x + 4, y + h - bh - 3, Math.max(8, (w - 8) * v), bh, 7, C.pink); words(g, pct, x + 8, y + h - 9, cw < 64 ? 14 : 16, stable || v > .5 ? C.ink : C.white); if (cw > 64) flamingo(g, x + w - 19, y + h - 4, .22 + .2 * Math.sqrt(v), { pink: .75, bob: sway(now, n + z) }); }
      }
      if (anim < .75) { const t = ease(anim / .6); for (const [z, n, y, m, v] of f.flow) { const a = cell(z, n), b = [10 + (m - left) * cw, top + (L.z1 - y) * ch]; for (let i = 0; i < 1 + v * 5; i++) { const k = clamp(t * 1.5 - i * .09, 0, 1); if (k <= 0 || k >= 1) continue; flamingo(g, a[0] + cw / 2 + (b[0] - a[0]) * k + (i % 3 - 1) * 9, a[1] + ch * .8 + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 26, .33, { pink: lastWait ? k : 0, tuck: false }); } } }
    },
  };
}
/* Atoms without a half-life in the table are only drawn when they really are stable. */
const KNOWN = new Set(['Fe56', 'Fe57', 'Fe58', 'Co59', 'Ni58', 'Ni60', 'Ni61', 'Ni62', 'Ni64', 'Cu63', 'Cu65', 'Zn64', 'Zn66', 'Zn67', 'Zn68', 'Te130', 'I127', 'Xe131', 'Xe132', 'Xe134', 'Pt196', 'Pt198', 'Au197', 'Hg198', 'Hg199', 'Hg200', 'Hg201']);

/* ---------- 10. Reach of a messenger ---------- */
const mevText = v => v < 1000 ? `${Math.round(v)} MeV` : `${(Math.round(v / 100) * 100).toLocaleString('en-US')} MeV`, fm = v => `${v < .01 ? v.toFixed(4) : v < .1 ? v.toFixed(3) : v.toFixed(2)} fm`;
function reachMode(L, api) {
  let R, x, t = 0, res = 0, tries = 0, clean = true; const by = () => R.mev ? R.mev : 10 ** x, d = () => R.mev ? 10 ** x : R.d, ratio = () => reach(by()) / d();
  return {
    set(r) { R = L.rounds[r]; x = R.mev ? 0 : r ? 2 : 3.6; t = 0; tries = 0; api.refresh(true); }, main: () => ({ t: 'Throw', off: t > 0 }),
    knobs: () => [R.mev ? { type: 'range', label: 'Gap', min: -3.6, max: .4, step: .02, val: x, fmt: () => fm(10 ** x), on: v => { x = v; } } : { type: 'range', label: 'Weight', min: 1.5, max: 5, step: .02, val: x, fmt: () => mevText(10 ** x), on: v => { x = v; } }],
    act() { t = .001; res = ratio(); tries++; api.sound('fly'); api.refresh(); },
    tick(dt) { if (!t) return; t += dt; if (t > 1.9) { t = 0; if (res >= .97 && res <= 1.25) { if (tries > 4) clean = false; api.sound('good'); api.next(clean); } else { api.sound('no'); api.refresh(); api.say(res < .97 ? res < .3 ? `It hardly moved. ${R.mev ? 'Bring them much closer.' : 'Much too heavy.'}` : `It sank before it got there. ${R.mev ? 'Bring them closer.' : 'Take a lighter one.'}` : `It got there with room to spare. ${R.mev ? 'Find the longest gap it can cross.' : 'Find the heaviest one that still makes it.'}`); } } },
    draw(g, now) {
      const a = 62, b = 300, y = 262; flamingo(g, a, y, 1, { swim: true, pink: 0, face: -1, bob: sway(now, 1) }); flamingo(g, b, y, 1, { swim: true, pink: 1, face: 1, surprise: t > 1.1 && res >= .97, bob: sway(now, 2) });
      line(g, a, 306, b, 306, C.white, 3); line(g, a, 299, a, 313, C.white, 3); line(g, b, 299, b, 313, C.white, 3); pill(g, fm(d()), 181, 306, 18); 
      card(g, 24, 8, 312, 58); words(g, R.text, 180, 32, 16, C.ink, 'center'); words(g, R.mev ? `Weight ${mevText(R.mev)}` : `Messenger: ${mevText(by())}`, 180, 55, 18, C.ink, 'center', true);
      const s = clamp(.32 + (Math.log10(by()) - 1.5) * .19, .3, 1), lim = Math.min(1.12, res || 0), k = t ? ease(t / 1.15) * lim : 0, sunk = t > 1.15 && res < .97 ? (t - 1.15) * 1.6 : 0, hx = t ? a + 26 + (b - a - 26) * k : a + 26, hop = t ? Math.abs(Math.sin(k * 5)) * 26 : 0;
      if (sunk) splash(g, hx, y - 4, 50 * ease(sunk), 1 - ease(sunk)); if (sunk < 1) { g.save(); g.globalAlpha = 1 - sunk; hippo(g, hx, y - 14 * s - hop + sunk * 26, s * .9, now, R.mev ? 'W' : ''); g.restore(); }
    },
  };
}

/* ---------- 11. Weigh the W by the neutron's half-life ---------- */
function weigh(L, api) {
  let m = 110, run = 0, tries = 0, old = []; const seed = Array.from({ length: 40 }, (_, i) => ((i * 23 + 7) % 40 + .5) / 40), X = t => 52 + t / 40 * 286, Y = v => 196 - v * 158, pts = [0, 4, 8, 12, 16, 20, 25, 30, 35].map((t, i) => [t, 2 ** (-t / NEUTRON_HALF) + [0, .012, -.01, .008, -.012, .01, -.006, .008, -.004][i]]);
  const curve = (g, w, to, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); for (let t = 0; t <= to; t += .5) g.lineTo(X(t), Y(2 ** (-t / halfLife(w)))); g.stroke(); };
  return {
    set() { run = 0; old = []; tries = 0; api.refresh(true); }, main: () => ({ t: 'Let them decay', off: run > 0 }),
    knobs: () => [{ type: 'range', label: 'Weight', min: 50, max: 120, step: 1, val: m, fmt: () => `${Math.round(m * 1000).toLocaleString('en-US')} MeV`, on: v => { m = v; run = 0; api.refresh(); } }],
    act() { run = .001; tries++; api.sound('turn'); api.refresh(); },
    tick(dt) { if (!run) return; run += dt; if (run > 3.4) { run = 0; old.push(m); const h = halfLife(m); if (Math.abs(m - 80.4) <= 2) { api.sound('good'); return api.next(tries <= 4); } api.sound('no'); api.refresh(); api.say(m > 80 ? `Too slow. Half of them take ${h < 100 ? Math.round(h) : Math.round(h / 10) * 10} minutes, real ones 10. Take a lighter hippo.` : `Too fast. Half are gone in ${h.toFixed(1)} minutes, real ones take 10. Take a heavier hippo.`); } },
    draw(g, now) {
      card(g, 12, 8, 336, 222); words(g, 'Still grey', 24, 28, 14); words(g, 'Minutes', 338, 222, 14, C.ink, 'right'); for (const [v, t] of [[1, 'all'], [.5, 'half'], [0, 'none']]) { line(g, 50, Y(v), 340, Y(v), '#e9d3c6', 1.5); words(g, t, 46, Y(v) + 5, 13, C.ink, 'right', false, 400); } for (const t of [0, 10, 20, 30]) words(g, t, X(t), 213, 13, C.ink, 'center', false, 400);
      for (const w of old) curve(g, w, 40, '#c9b7c9', 3); const to = run ? Math.min(40, run / 3 * 40) : 0; if (run) curve(g, m, to, C.pink, 5); for (const [t, v] of pts) disc(g, X(t), Y(v), 5, C.ink);
      const s = .5 + (m - 50) / 70 * .55; hippo(g, 306, 372, s, now, 'W'); const left = run ? 2 ** (-to / halfLife(m)) : 1; for (let i = 0; i < 40; i++) { const x = 22 + (i % 10) * 25.5 + (i % 20 > 9 ? 8 : 0), y = 284 + Math.floor(i / 10) * 35; flamingo(g, x, y, .3, { swim: true, pink: seed[i] > left ? 1 : 0, face: i % 3 ? 1 : -1 }); }
    },
  };
}

/* ---------- 12. Left and right ---------- */
function mirror(L, api) {
  let pics, bad = null, done = 0, clean = true; const at = i => [96 + (i % 2) * 168, 104 + (i >> 1) * 194];
  return {
    set(r) { pics = L.rounds[r].map(([a, spin, dir]) => ({ a: a * Math.PI / 180, spin, dir })); bad = null; done = 0; },
    down(p) { if (done) return; const i = pics.findIndex((_, i) => { const [x, y] = at(i); return inside(p, x - 80, y - 94, 160, 188); }); if (i < 0) return; if (!allowed(pics[i])) { done = .01; bad = i; api.sound('good'); } else { clean = false; api.sound('no'); api.say('That one is real. Turn it upright in your mind: the front moves right and the birds fly down.'); } },
    tick(dt) { if (done && (done += dt) > 1.6) { done = 0; api.next(clean); } },
    draw(g, now) {
      pics.forEach((p, i) => {
        const [x, y] = at(i); box(g, x - 80, y - 94, 160, 186, 16, 'rgba(45,24,96,.82)'); if (bad === i) { g.strokeStyle = C.yellow; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 80, y - 94, 160, 186, 16); g.stroke(); }
        g.save(); g.beginPath(); g.roundRect(x - 80, y - 94, 160, 186, 16); g.clip(); g.translate(x, y); g.rotate(p.a);
        for (let j = 0; j < 7; j++) { const t = (now * .55 + j / 7 + i * .13) % 1, against = j === 3 ? -1 : 1, sx = ((j * 37) % 7 - 3) * 7, yy = p.dir * against * -(18 + t * 92), xx = sx * (1 + t * 1.3); g.save(); g.translate(xx, yy); g.rotate(-p.a); g.globalAlpha = clamp(4 * t, 0, 1); kingfisher(g, 0, 0, .62, 'e', now + j, 1); g.restore(); }
        const back = () => { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, 44, 13, 0, Math.PI, TAU); g.stroke(); }; back(); disc(g, 0, 0, 25, C.pink); disc(g, -8, -9, 8, C.rose); for (let j = 0; j < 4; j++) { const q = (now * p.spin * 1.5 + j / 4 * TAU) % TAU, c = Math.cos(q); if (c > 0) disc(g, Math.sin(q) * 21, 4 + c * 3, 4.5 * c, C.grey); }
        g.strokeStyle = C.yellow; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, 0, 44, 13, 0, .12, Math.PI - .12); g.stroke(); const s = p.spin; g.fillStyle = C.yellow; g.beginPath(); g.moveTo(s * 54, -7); g.lineTo(s * 48, 13); g.lineTo(s * 33, -1); g.fill(); g.restore();
      });
    },
  };
}

/* ---------- 13. Lead ---------- */
const MARKS = [[0, 'a child is tall'], [330, 'the Eiffel Tower is high'], [8849, 'Mount Everest is high'], [1.27e7, 'the whole Earth is wide'], [3.84e8, 'the way to the Moon'], [1.5e11, 'the way to the Sun'], [4.5e12, 'the way to Neptune'], [LIGHT_YEAR, 'light flies in a year'], [4e16, 'the way to the nearest star']];
const metres = m => m < 1000 ? `${Math.round(m)} m` : m < 1e6 ? `${Math.round(m / 1000).toLocaleString('en-US')} km` : m < 1e9 ? `${(m / 1e9).toFixed(m < 1e8 ? 3 : 2)} million km` : m < 1e12 ? `${+(m / 1e9).toPrecision(2)} million km` : m < .1 * LIGHT_YEAR ? `${+(m / 1e12).toPrecision(2)} billion km` : `${+(m / LIGHT_YEAR).toPrecision(2)} light-years`;
function lead(L, api) {
  let x = .5, run = 0, tries = 0, stopped = null; const dots = Array.from({ length: 220 }, (_, i) => ({ y: 92 + (i * 73.13) % 200, d: ((i * 7919) % 220) / 220 * .97, r: (i * .7548777 + .37 * (i % 3)) % 1 }));
  return {
    set() { run = 0; tries = 0; stopped = null; api.refresh(true); }, main: () => ({ t: 'Let them fly', off: run > 0 }),
    knobs: () => [{ type: 'range', label: 'Lead', min: 0, max: 17, step: .05, val: x, fmt: () => metres(10 ** x), on: v => { x = v; if (!run) stopped = null; } }],
    act() { run = .001; tries++; stopped = null; api.sound('fly'); api.refresh(); },
    tick(dt) { if (!run) return; run += dt; if (run > 3) { run = 0; stopped = Math.round(1000 * (1 - through(10 ** x))); if (stopped >= 400 && stopped <= 600) { api.sound('good'); return api.next(tries <= 5); } api.sound('no'); api.refresh(); api.say(stopped > 600 ? `${stopped} were stopped. That is too much lead.` : stopped ? `Only ${stopped} of 1,000 were stopped. Keep going.` : 'All 1,000 flew straight through, as if nothing were there. Thicker!'); } },
    draw(g, now) {
      const g2 = g.createLinearGradient(130, 0, 230, 0); g2.addColorStop(0, '#6d7b92'); g2.addColorStop(.5, '#a3b0c3'); g2.addColorStop(1, '#66748b'); box(g, 130, 78, 100, 226, 8, g2); for (let i = 0; i < 4; i++) line(g, 138, 120 + i * 47, 222, 120 + i * 47, 'rgba(22,50,74,.25)', 2);
      const m = 10 ** x, mark = MARKS.filter(q => q[0] <= m).at(-1); card(g, 24, 8, 312, 58); words(g, metres(m), 180, 33, 22, C.ink, 'center', true); words(g, m < 1.3 ? 'As thick as a child is tall' : `Thicker than ${mark[1]}`, 180, 55, 15, '#47607a', 'center'); 
      arrow(g, 180, 325, 132, 325, C.white, 3); arrow(g, 180, 325, 228, 325, C.white, 3);
      if (run) { const pass = through(m); for (const d of dots) { const t = run - d.d * 1.3; if (t < 0) continue; const stop = d.r > pass, xs = 134 + ((d.r * 97) % 1) * 90, px = Math.min(-10 + t * 260, stop ? xs : 999); if (px > 370) continue; if (stop && px === xs) { const k = t - (xs + 10) / 260; if (k < .5) disc(g, px, d.y, 7 * (1 - k * 2), C.yellow); } else gnat(g, px, d.y, .75, now + d.d, true); } } else { for (let i = 0; i < 9; i++) gnat(g, 24 + (i % 3) * 30, 130 + (i * 53) % 150, 1.1, now + i, true); if (stopped !== null) pill(g, `${stopped} of 1,000 stopped`, 180, 366, 18); }
    },
  };
}

/* ---------- 14. Two flashes ---------- */
function pairs(L, api) {
  let f, t, next, nextPair, got, miss, marks; const T = { x: 26, y: 62, w: 308, h: 322 }, spot = () => { for (let k = 0; k < 40; k++) { const p = { x: T.x + 34 + Math.random() * (T.w - 68), y: T.y + 34 + Math.random() * (T.h - 68) }; if (f.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 86)) return p; } return null; };
  return {
    set() { f = []; t = 0; next = 1; nextPair = 2; got = 0; miss = 0; marks = []; },
    down(p) { if (api.state() !== 'play') return; const real = f.find(q => q.pair && !q.hit && t > q.at + q.gap && near(p, q.x, q.y, 48)); if (real) { real.hit = true; got++; marks.push({ x: real.x, y: real.y, ok: true, t: 0 }); api.sound('good'); if (got >= L.need) api.win(miss === 0); } else if (inside(p, T.x, T.y, T.w, T.h)) { const early = f.some(q => q.pair && !q.hit && near(p, q.x, q.y, 48)); miss++; marks.push({ ...p, t: 0 }); api.sound('no'); if (miss > L.miss) return api.lose('Too many false alarms. A real gnat always flashes twice in the same place.'); api.say(early ? 'Too early. Wait for the second flash.' : 'That was only noise. Wait for a second flash in the same place.'); } },
    tick(dt) { if (api.state() !== 'play') return; t += dt; for (const m of marks) m.t += dt; marks = marks.filter(m => m.t < 1); f = f.filter(q => t < q.at + (q.pair ? q.gap + 1.9 : 1.6));
      if (t > next) { next = t + .45 + Math.random() * .7; const p = spot(); if (p) f.push({ ...p, at: t }); } if (t > nextPair) { nextPair = t + 2.3 + Math.random() * 1.8; const p = spot(); if (p) { f.push({ ...p, at: t, pair: true, gap: .5 + Math.random() * .35 }); } } },
    draw(g, now) {
      box(g, T.x - 8, T.y - 8, T.w + 16, T.h + 16, 26, '#8b97b8'); const q = g.createLinearGradient(0, T.y, 0, T.y + T.h); q.addColorStop(0, '#0f5f9e'); q.addColorStop(1, '#082a63'); box(g, T.x, T.y, T.w, T.h, 20, q); for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if (!i || !j || i === 13 || j === 13) disc(g, T.x + 14 + i * (T.w - 28) / 13, T.y + 14 + j * (T.h - 28) / 13, 5, '#d9a83c');
      g.save(); g.beginPath(); g.roundRect(T.x, T.y, T.w, T.h, 20); g.clip(); const flash = (x, y, a, s) => { if (a < 0 || a > .55) return; const k = a / .55; g.globalAlpha = 1 - k; burst(g, x, y, s * (.6 + k * .5), C.white, 9, x); disc(g, x, y, s * .55, '#8fe3ff'); g.globalAlpha = 1; }; for (const q of f) { flash(q.x, q.y, t - q.at, 30); if (q.pair) flash(q.x + 5, q.y - 4, t - q.at - q.gap, 34); } g.restore();
      for (let i = 0; i < 60; i++) { const s = 130 + (i % 5) * 26; g.globalAlpha = .5; const x = ((now * s + i * 97) % 440) - 40, y = 10 + (i * 47) % 384; line(g, x, y, x + 5, y - 2, C.white, 1.4); } g.globalAlpha = 1;
      for (const m of marks) { g.globalAlpha = 1 - m.t; g.strokeStyle = m.ok ? C.yellow : '#ff7a7a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); if (m.ok) { g.moveTo(m.x - 14, m.y); g.lineTo(m.x - 3, m.y + 11); g.lineTo(m.x + 17, m.y - 14); } else { g.moveTo(m.x - 10, m.y - 10); g.lineTo(m.x + 10, m.y + 10); g.moveTo(m.x + 10, m.y - 10); g.lineTo(m.x - 10, m.y + 10); } g.stroke(); g.globalAlpha = 1; }
      words(g, `Caught ${got} of ${L.need}`, 26, 34, 20, C.white, 'left', true); words(g, `${miss} of ${L.miss} mistakes`, 334, 34, 16, C.white, 'right');
    }, peek: () => f.filter(q => q.pair && !q.hit && t > q.at + q.gap),
  };
}

/* ---------- 15. Size and depth ---------- */
function dig(L, api) {
  let size = 3, deep = 100, run = 0, res = null, tries = 0;
  return {
    set() { run = 0; res = null; tries = 0; api.refresh(true); }, main: () => ({ t: 'Wait a year', off: run > 0 || tank.cost(size, deep) > L.budget }),
    knobs: () => [{ type: 'range', label: 'Size', min: 1, max: 10, step: .5, val: size, fmt: () => `${size * 5},000 tons`.replace('.5,000', ',500'), on: v => { size = v; res = null; api.refresh(); } }, { type: 'range', label: 'Depth', min: 0, max: 1000, step: 10, val: deep, fmt: () => `${deep} m`, on: v => { deep = v; res = null; api.refresh(); } }],
    act() { run = .001; tries++; res = null; api.sound('turn'); api.refresh(); },
    tick(dt) { if (!run) return; run += dt; if (run > 2.6) { run = 0; res = [tank.catches(size), tank.noise(size, deep)]; const a = res[0] >= L.need, b = res[1] <= L.noise; if (a && b) { api.sound('good'); return api.next(tries <= 3); } api.sound('no'); api.refresh(); api.say(`${res[0]} gnats and ${res[1]} false flashes. ${!a && !b ? 'It needs to be bigger and deeper.' : a ? 'Go deeper, so that rock stops the noise.' : 'Make the tank bigger.'}`); } },
    draw(g, now) {
      const top = 128, y = top + 26 + deep * .125, w = 40 + size * 17, h = 26 + size * 8.5; g.fillStyle = '#26406f'; g.fillRect(-900, -900, 2160, 900 + top); g.fillStyle = '#e7ecf7'; g.beginPath(); g.moveTo(-900, top + 20); g.lineTo(40, top); g.lineTo(150, 72); g.lineTo(196, 92); g.lineTo(250, 66); g.lineTo(340, top); g.lineTo(1300, top + 20); g.fill(); g.fillStyle = '#57508f'; g.fillRect(-900, top + 4, 2160, 900); g.fillStyle = '#463f7c'; g.fillRect(-900, top + 92, 2160, 900); g.fillStyle = '#352e66'; g.fillRect(-900, top + 180, 2160, 900);
      line(g, 180, 78, 180, y, '#b9c5d4', 6); box(g, 180 - w / 2 - 5, y - 5, w + 10, h + 10, 12, '#b9c5d4'); box(g, 180 - w / 2, y, w, h, 9, '#1482c8');
      for (let i = 0; i < 26; i++) { const x = (i * 71) % 360, k = (now * .9 + i * .37) % 1, end = Math.min(300, 40 + ((i * 37) % 100) * 3.2 * (i % 3 ? .45 : 1)); const yy = -10 + k * end; line(g, x, yy, x + 2, yy + 12, i % 2 ? '#ff9d5c' : '#ffd23e', 2.5); } for (let i = 0; i < 14; i++) { const x = ((now * 150 + i * 83) % 460) - 50; gnat(g, x, 90 + (i * 59) % 300 + x * .06, .6, now, false, .8); }
      if (run) for (let i = 0; i < 5; i++) { const k = (run * 3 + i * .3) % 1, n = i + Math.floor(run * 3 + i * .3) * 5, x = 180 - w / 2 + 8 + (n * 37 % 100) / 100 * (w - 16), yy = y + 8 + (n * 61 % 100) / 100 * (h - 16); g.globalAlpha = 1 - k; burst(g, x, yy, 13, C.white, 8, n); g.globalAlpha = 1; }
      const cost = tank.cost(size, deep), over = cost > L.budget; card(g, 10, 6, 340, 46); words(g, over ? 'Too expensive' : 'Cost', 24, 36, 18, over ? C.wine : C.ink); words(g, `${cost} of ${L.budget} million`, 336, 36, 19, over ? C.wine : C.ink, 'right', true); if (res) pill(g, `${res[0]} gnats, ${res[1]} false`, 180, 386, 18);
    },
  };
}

/* ---------- 16. Point at the Sun ---------- */
function point(L, api) {
  let sun, me, list, drag, done = 0, clean = true, seen = 0; const O = { x: 180, y: 206 }, R = 158, more = n => { for (let i = 0; i < n; i++) { const g1 = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random()); list.push({ a: Math.random() < .62 ? sun + Math.PI + g1 * .42 : Math.random() * TAU, l: 48 + Math.random() * 48, t: -i * .05 }); } seen += n; };
  const off = () => Math.abs(Math.atan2(Math.sin(me - sun), Math.cos(me - sun)));
  return {
    set() { sun = .35 + Math.random() * 2.4; list = []; me = -Math.PI / 2; done = 0; more(10); api.refresh(); }, main: () => ({ t: 'The Sun is there', off: done > 0 }),
    knobs: () => [{ type: 'btns', cols: 1, items: [{ t: '10 more flashes', key: 'more', off: done > 0 || list.length >= 120, fn() { more(10); api.sound('tick'); api.refresh(); } }] }],
    act() { if (off() < .3) { done = .01; api.sound('good'); api.refresh(); } else { clean = false; api.sound('no'); api.say(off() > 2.5 ? 'The other way round. The electrons fly away from the Sun, so the Sun is behind them.' : 'Not quite. Take more flashes, and find the direction most streaks point away from.'); } },
    down(p) { if (!done) { drag = true; this.move(p); } }, move(p) { if (drag && !done) me = Math.atan2(p.y - O.y, p.x - O.x); }, up() { drag = false; },
    tick(dt) { for (const q of list) q.t += dt; if (done && (done += dt) > 2.4) { done = 0; api.next(clean); } }, peek: () => sun,
    draw(g, now) {
      const E = 760; disc(g, O.x, O.y - 60 + E, E, '#1c4f6e'); disc(g, O.x, O.y - 60 + E, E - 16, '#5a3b52'); disc(g, O.x, O.y - 60 + E, E - 130, '#7a4636'); words(g, 'Night sky', 14, 24, 15, C.white); words(g, 'Ground, all the way down', 14, 392, 15, C.white);
      if (done) { const k = ease(done / 1.2), a = sun, x = O.x + Math.cos(a) * R, y = O.y + Math.sin(a) * R; g.globalAlpha = .35 * k; g.fillStyle = C.yellow; g.beginPath(); g.moveTo(O.x + Math.cos(a) * 900 - Math.sin(a) * 120, O.y + Math.sin(a) * 900 + Math.cos(a) * 120); g.lineTo(O.x, O.y); g.lineTo(O.x + Math.cos(a) * 900 + Math.sin(a) * 120, O.y + Math.sin(a) * 900 - Math.cos(a) * 120); g.fill(); g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const t = (now * .8 + i / 9) % 1; gnat(g, x + (O.x - x) * t * 2, y + (O.y - y) * t * 2 + Math.sin(i * 9) * 14, .9, now); } }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.setLineDash([3, 8]); g.beginPath(); g.arc(O.x, O.y, R, 0, TAU); g.stroke(); g.setLineDash([]); disc(g, O.x, O.y, 104, '#8b97b8'); disc(g, O.x, O.y, 98, '#0a3a78');
      for (const q of list) if (q.t > 0) { const k = ease(q.t / .3), x = O.x + Math.cos(q.a) * q.l * k * .95, y = O.y + Math.sin(q.a) * q.l * k * .95; g.globalAlpha = q.t < .6 ? 1 : .8; arrow(g, O.x + Math.cos(q.a) * 8, O.y + Math.sin(q.a) * 8, x, y, '#8fe3ff', 3); } g.globalAlpha = 1;
      const x = O.x + Math.cos(me) * R, y = O.y + Math.sin(me) * R; burst(g, x, y, 27 + Math.sin(now * 3) * 1.5, C.orange, 12, now * .4); disc(g, x, y, 17, C.yellow); pill(g, `${seen} flashes`, 310, 22, 15);
    },
  };
}

/* ---------- 17 to 20. The pond in the Sun ---------- */
const pals = { p: [[0, 0, 1]], d: [[-11, 2, 1], [11, 0, 0]], t: [[-14, -5, 1], [14, -7, 1], [0, 13, 0]], a: [[-15, -9, 1], [14, -10, 0], [-13, 14, 0], [16, 13, 1]], n: [[0, 0, 0]] };
function bird(g, b, now) { if (b.k === 'e') return kingfisher(g, b.x, b.y, .62, 'e', now + b.id * 9, b.vx < 0 ? -1 : 1); const s = b.k === 'p' || b.k === 'n' ? .45 : .4, grow = .7 + .3 * ease(b.age * 3); pals[b.k].forEach(([x, y, p], i) => flamingo(g, b.x + x, b.y + 21 * s + y + 4, s * grow, { swim: true, pink: p, face: x > 0 ? -1 : 1, quarks: b.k === 'p' || b.k === 'n' ? p ? [1, 1, 0] : [1, 0, 0] : null, bob: sway(now, i + b.id * 9) })); }
function pondBase(L, api, opt) {
  const S = { w: null, drag: null, bits: [], flings: 0, slow: 1, opt };
  S.fresh = o => { S.w = new Pond(o); S.bits = []; S.drag = null; S.flings = 0; };
  S.spark = (x, y, what) => { S.bits.push({ k: 'boom', x, y, t: 0, big: { pp: 34, dp: 62, tt: 92, ep: 26 }[what] }); if (what === 'pp') S.bits.push({ k: 'p', x, y, t: 0, u: 1.1, v: -.9 }, { k: 'v', x, y, t: 0, u: -1.2, v: -.8 }); if (what === 'ep') S.bits.push({ k: 'v', x, y, t: 0, u: Math.cos(x * 9), v: Math.sin(x * 9) }); api.sound({ pp: 'turn', dp: 'good', tt: 'big', ep: 'turn' }[what]); };
  S.down = p => { const q = S.w.pair.find(q => near(p, (q.a.x + q.b.x) / 2, (q.a.y + q.b.y) / 2, 46)); if (q && opt.tap?.(q)) return; if (opt.fling === false) return; let best = null, d = 44; for (const b of S.w.b) { const c = Math.hypot(b.x - p.x, b.y - p.y); if (c < d && b.k !== 'e' && !S.w.busy(b)) { d = c; best = b; } } if (best) S.drag = { b: best, p }; };
  S.move = p => { if (S.drag) S.drag.p = p; };
  S.up = () => { const q = S.drag; S.drag = null; if (!q || !S.w.b.includes(q.b) || S.w.busy(q.b)) return; const dx = q.p.x - q.b.x, dy = q.p.y - q.b.y, l = Math.hypot(dx, dy); if (l < 18) return; const v = Math.min(620, l * 3.6); q.b.vx = dx / l * v; q.b.vy = dy / l * v; S.flings++; api.sound('fly'); };
  S.tick = dt => { for (let i = 0; i < 4; i++) S.w.step(dt / 4); for (const b of S.bits) b.t += dt; S.bits = S.bits.filter(b => b.t < 1.6); };
  S.draw = (g, now) => {
    for (const b of S.w.b) bird(g, b, now);
    for (const q of S.w.pair) { const x = (q.a.x + q.b.x) / 2, y = (q.a.y + q.b.y) / 2, r = q.a.r + q.b.r + 4; if (opt.ringed?.(q) === false) continue; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = C.white; g.lineWidth = 7; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q.t / q.full, 0, 1)); g.stroke(); }
    if (S.drag) { const { b, p } = S.drag; arrow(g, b.x, b.y, p.x, p.y, C.ink, 6); }
    for (const b of S.bits) { if (b.k === 'boom') { const k = b.t / .5; if (k < 1) { g.globalAlpha = 1 - k; burst(g, b.x, b.y, b.big * (.5 + k), C.white, 12, b.x); g.globalAlpha = 1; } } else { const d = b.t * b.t * 220 + b.t * 40; light(g, b.k, b.x + b.u * d, b.y + b.v * d, 1.05, now, b.u < 0 ? -1 : 1); } }
  };
  return S;
}
function spark(L, api) {
  let touches, years, ready, done; const S = pondBase(L, api, { ringed: () => ready, tap: q => { if (!ready) return false; S.w.turn(q); return true; } }), place = () => { S.fresh({ hold: .4, top: 70 }); S.w.put('p', 95, 270); S.w.put('p', 265, 200); };
  return {
    set() { touches = 0; years = 0; ready = false; done = 0; place(); api.refresh(); }, main: () => touches < 2 ? { t: `${touches} of 2 touches`, off: true } : { t: ready ? 'Tap the birds!' : 'Keep trying', off: years > 0 },
    act() { years = .001; S.w.b = []; S.w.pair = []; S.drag = null; api.sound('turn'); api.refresh(); },
    down(p) { if (!years || ready) S.down(p); }, move: S.move, up: S.up,
    tick(dt) {
      if (years && !ready && !done) { years += dt; if (years > 3) { ready = true; S.fresh({ hold: 4.5, top: 70 }); const a = S.w.put('p', 163, 240), b = S.w.put('p', 197, 240); a.vx = 5; b.vx = -5; api.say('Ten billion years on, this is the one. Tap the two birds now, while they touch!'); api.refresh(); } return; }
      S.tick(dt); for (const e of S.w.events.splice(0)) { if (e.k === 'touch' && !ready) { touches++; api.sound('tick'); if (touches === 1) api.say('They touched and flew apart at once. Neither turned grey in time. Try again.'); if (touches === 2) api.say('Apart again. It nearly always goes like this. Keep trying for a very long time.'); api.refresh(); } if (e.k === 'fuse') { S.spark(e.x, e.y, e.what); done = .01; } if (e.k === 'part' && ready) { ready = false; years = 0; api.say('Missed it. Well, the Sun has plenty more birds. Keep trying.'); api.refresh(); } }
      if (done && (done += dt) > 1.7) { done = 0; api.next(true); }
    },
    draw(g, now) {
      card(g, 60, 8, 240, 56); const k = clamp(years / 3, 0, 1), y = years ? Math.floor(10 ** (k * 10)) : 0; words(g, years ? `${(ready || done ? 1e10 : y).toLocaleString('en-US')} years` : `Touched ${touches} ${touches === 1 ? 'time' : 'times'}`, 180, 44, years ? 23 : 24, C.ink, 'center', true);
      if (years && !ready && !done) for (let i = 0; i < 7; i++) { const t = (now * 3.1 + i * .37) % 1, a = i * 2.4 + Math.floor(now * 3.1 + i * .37), d = 21 + Math.abs(t - .4) * 150, x = 60 + (i * 89) % 250, yy = 110 + (i * 131) % 250; for (const s of [-1, 1]) flamingo(g, x + Math.cos(a) * d * s, yy + Math.sin(a) * d * s, .4, { swim: true, face: -s }); } else S.draw(g, now);
      if (ready) words(g, 'Now!', 180, 170, 44, C.wine, 'center', true);
    }, get w() { return S.w; },
  };
}
function helium(L, api) {
  let done, stuck; const S = pondBase(L, api, { tap: q => { S.w.turn(q); return true; } });
  return {
    set() { S.fresh({ hold: 1.9, top: 46 }); done = stuck = 0; [[70, 110], [285, 100], [180, 170], [80, 270], [285, 260], [180, 345]].forEach(q => S.w.put('p', ...q)); }, down(p) { if (!done) S.down(p); }, move: S.move, up: S.up, get w() { return S.w; },
    tick(dt) { S.tick(dt); for (const e of S.w.events.splice(0)) if (e.k === 'fuse') { S.spark(e.x, e.y, e.what); if (e.what === 'tt') done = .01; } if (done && (done += dt) > 2) { done = 0; api.next(S.flings <= L.par); } if (!done && S.w.count('d') > 0 && !S.w.count('p') && (stuck += dt) > 1) { stuck = -1e9; api.lose('No lone pink birds are left to join the pairs. Make only two pairs this time.'); } },
    draw(g, now) { pill(g, `${S.flings} ${S.flings === 1 ? 'flick' : 'flicks'}`, 180, 28, 18); S.draw(g, now); },
  };
}
function shine(L, api) {
  let glow, made, t, low; const S = pondBase(L, api, { tap: q => { S.w.turn(q); return true; } }), fill = n => { for (let i = 0; i < n; i++) { let x, y, k = 0; do { x = 40 + Math.random() * 280; y = 90 + Math.random() * 280; } while (k++ < 30 && S.w.b.some(b => Math.hypot(b.x - x, b.y - y) < 60)); S.w.put('p', x, y, (Math.random() - .5) * 200, (Math.random() - .5) * 200); } };
  return {
    set() { S.fresh({ hold: 1.4, hot: 80, push: 5e5, top: 56 }); glow = 60; made = 0; t = 0; low = 100; fill(9); }, down: S.down, move: S.move, up: S.up, get w() { return S.w; },
    tick(dt) { if (api.state() !== 'play') return; S.tick(dt); t += dt; glow = Math.max(0, glow - dt * 3.7); low = Math.min(low, glow); for (const e of S.w.events.splice(0)) if (e.k === 'fuse') { S.spark(e.x, e.y, e.what); glow = Math.min(100, glow + HEAT[e.what] * 1.9); if (e.what === 'tt') { made++; const a = S.w.b.find(b => b.k === 'a'); if (a) { S.w.drop(a); S.bits.push({ k: 'boom', x: a.x, y: a.y, t: 0, big: 60 }); } fill(2); if (made >= L.need) return api.win(t <= L.par); } } if (S.w.count('p') < 5) fill(1); if (glow <= 0) api.lose('The light went out. Tap touching pink birds as soon as you see the white ring.'); },
    draw(g, now) { g.fillStyle = `rgba(60,10,30,${.62 * (1 - glow / 100)})`; g.fillRect(-900, -900, 2160, 2200); S.draw(g, now); card(g, 10, 6, 340, 40); box(g, 22, 19, 200, 14, 7, '#e6cdbd'); box(g, 22, 19, Math.max(14, 200 * glow / 100), 14, 7, glow < 25 ? C.wine : C.orange); words(g, `${made} of ${L.need} helium`, 338, 32, 16, C.ink, 'right'); },
  };
}
function squeeze(L, api) {
  let R, t, boom, gnats; const S = pondBase(L, api, { fling: false, tap: q => { S.w.turn(q); return true; } }), N = 14, want = () => 60 + 8.2 * S.w.count('e');
  return {
    set() { S.fresh({ hold: 1.5, hot: 110, push: 3.2e5, ring: 180, star: true }); R = 175; t = 0; boom = 0; gnats = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, r = i % 2 ? 130 : 70; S.w.put('p', 180 + Math.cos(a) * r, 200 + Math.sin(a) * r); S.w.put('e', 180 + Math.cos(a) * (r === 70 ? 158 : 100), 200 + Math.sin(a) * (r === 70 ? 158 : 100)); } }, down: S.down, move: S.move, up: S.up, get w() { return S.w; },
    tick(dt) { if (api.state() !== 'play' && !boom) return; if (boom) { boom += dt; R += (60 - R) * Math.min(1, dt * 5); S.w.ring = R; S.w.step(dt); for (const q of gnats) q.d += dt * q.v; for (const b of S.bits) b.t += dt; if (boom > 2.6 && api.state() === 'play') api.win(t <= L.par); return; } R += (want() - R) * Math.min(1, dt * 1.6); S.w.ring = R; S.tick(dt); t += dt; for (const e of S.w.events.splice(0)) if (e.k === 'fuse') S.spark(e.x, e.y, e.what); if (!S.w.count('e')) { boom = .01; api.sound('big'); gnats = Array.from({ length: 90 }, (_, i) => ({ a: i * 2.4, d: 20, v: 130 + (i * 53) % 170 })); } else if (t > L.end) api.lose('The star held out too long. Tap faster: each electron swallowed makes the rest easier.'); },
    draw(g, now) { g.fillStyle = '#2a0d3c'; g.beginPath(); g.rect(-900, -900, 2160, 2200); g.arc(180, 200, R + 6, 0, TAU, true); g.fill(); const k = boom ? boom / 1.4 : 0; if (boom) { g.strokeStyle = C.orange; g.lineWidth = 34 * Math.max(0, 1 - k * .55); g.beginPath(); g.arc(180, 200, R + 10 + k * 230, 0, TAU); g.stroke(); g.strokeStyle = C.yellow; g.lineWidth *= .4; g.stroke(); } else { g.strokeStyle = C.yellow; g.lineWidth = 6; g.beginPath(); g.arc(180, 200, R + 5, 0, TAU); g.stroke(); } S.draw(g, now); for (const q of gnats) gnat(g, 180 + Math.cos(q.a) * q.d, 200 + Math.sin(q.a) * q.d, 1, now + q.a); if (!boom) { words(g, `${S.w.count('e')} electrons left`, 10, 20, 15, C.white); words(g, `${Math.max(0, Math.ceil(L.end - t))} s`, 350, 20, 15, C.white, 'right'); } },
  };
}
export const MODES = { flip, books, push, ledges, map, reach: reachMode, weigh, mirror, lead, pairs, dig, point, spark, helium, shine, squeeze };
