{
const $ = id => document.getElementById(id), TAU = 2 * Math.PI, RAD = Math.PI / 180, KM_RLC = 299792.458 / TAU;
const GAMMA = '#ffcf33', XRAY = '#ff8fb8', RADIO = '#7fe3ff', MIST = '#dcd9ff';
const START = { alpha: 71, zeta: 83, P: .0893, height: 300, gap: .06, site: 'outer', beam: 'core', retarded: true };
const PRESETS = {
  'Vela': [{ alpha: 71, zeta: 83, P: .0893, height: 300, gap: .06, site: 'outer', beam: 'core' }, 'Vela, 89 ms. Angles are the outer gap fit of Pierbattista et al. 2015. The X-ray torus gives ζ near 64°, so the two methods disagree.'],
  'Crab': [{ alpha: 53, zeta: 74, P: .0334, height: 300, gap: .1, site: 'slot', beam: 'core' }, 'Crab, 33 ms. Slot gap fit of Pierbattista et al. 2015. The X-ray torus gives ζ of 60° to 64°. The real radio peaks line up with the gamma rays, so they probably come from high up too, unlike this low radio beam.'],
  'J0908−4913': [{ alpha: 96, zeta: 90, P: .1068, height: 230, gap: .1, site: 'outer', beam: 'cone' }, 'PSR J0908−4913, 107 ms. Tilt and height from Kramer & Johnston 2008. The real beam is patchy and one leading component is missing.'],
  'Slow radio pulsar': [{ alpha: 45, zeta: 47, P: 1, height: 400, gap: .3, site: 'outer', beam: 'both' }, 'A made-up 1 s pulsar whose sight line cuts close to the pole. Use the Radio beam view to see the cut. Most pulsars this slow are not seen in gamma rays.'],
  'Millisecond pulsar': [{ alpha: 60, zeta: 70, P: .003, height: 30, gap: .2, site: 'outer', beam: 'both' }, 'A made-up 3 ms pulsar. Its light cylinder is only 143 km out, so the polar caps and the radio beam are very wide.'],
};
let o = { ...START }, S = null, V = null, points = null, near = [], cloud = [], phase = -.12, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
try { const s = JSON.parse(localStorage.pulsar || 'null'); if (s && typeof s.alpha === 'number') o = { ...o, ...s }; } catch {}

/* The model runs in a worker. Only the newest request matters: coarse while a slider moves, fine once it rests. */
let worker = null, asked = null;
try { worker = new Worker('model.js?v=1'); worker.onmessage = e => got(e.data); worker.onerror = e => { e.preventDefault(); worker = null; if (asked) post(asked); }; } catch {}
const post = m => { asked = m; if (worker) worker.postMessage(m); else setTimeout(() => got(Pulsar.answer({ ...m, o: m.o || { ...o } })), 0); }; // no worker: compute on the page
let busy = false, want = null, solved = '', settle = 0, dirty = true;
const key = () => { const { zeta, ...r } = o; return JSON.stringify(r); };
function ask(fine) {
  want = { fine }; clearTimeout(settle);
  if (!fine) settle = setTimeout(() => ask(true), 180);
  send();
}
function send() {
  if (busy || !want) return;
  const k = key() + want.fine, had = solved === k || (!want.fine && solved === key() + true);
  busy = true;
  post({ fine: want.fine, zeta: o.zeta, o: had ? null : { ...o }, id: had ? solved : k });
  want = null;
}
const got = d => {
  busy = false;
  if (d.s) { S = d.s; solved = d.id; paintSky(); cloud = pickCloud(); }
  V = d.v; findNear(); report(); dirty = true; send();
};

const wrap = f => ((f + .25) % 1 + 1) % 1 - .25; // phases are shown from -0.25 to 0.75
function pickCloud() { // evenly weighted subset to draw as the glowing region
  const p = S.points, out = []; let sum = 0; for (let i = 5; i < p.length; i += 6) sum += p[i];
  const n = 3400, each = sum / n; let acc = each / 2;
  for (let i = 0; i < p.length; i += 6) { acc += p[i + 5]; if (acc >= each) { acc %= each; out.push(p[i], p[i + 1], p[i + 2]); } }
  return out;
}
function findNear() { // points whose light reaches this viewing angle
  near = []; const p = S.points; let m = 0;
  for (let i = 0; i < p.length; i += 6) if (Math.abs(p[i + 4] - V.zeta) < 1.6 * RAD) { near.push([p[i], p[i + 1], p[i + 2], wrap(p[i + 3]), p[i + 5]]); m = Math.max(m, p[i + 5]); }
  near.forEach(q => q[4] /= m);
}

/* Measurements */
const peakOf = a => a.reduce((b, v, i) => v > a[b] ? i : b, 0) / a.length;
let gOn, rOn;
function report() {
  const g = V.gamma, n = g.length, m = Math.max(...g), all = Math.max(...S.map), r = V.radio, rm = Math.max(...r), out = [];
  gOn = m > .004 * all; rOn = rm > .01;
  const b = (v, d = 0) => `<b>${v.toFixed(d).replace('-', '−')}`;
  const bn = o.zeta - o.alpha, bs = o.zeta - (180 - o.alpha), south = Math.abs(bs) < Math.abs(bn);
  out.push(`The sight line passes ${b(Math.abs(south ? bs : bn))}°</b> from the ${south ? 'south' : 'north'} magnetic pole.`);
  let rp = 0;
  if (rOn) {
    rp = peakOf(r); const w = r.filter(v => v > .1 * rm).length / r.length * 360;
    out.push(`The radio pulse is above a tenth of its peak for ${b(w)}°</b> of the turn.`);
  } else out.push('<b>The radio beam misses Earth.</b>');
  if (gOn) {
    const pk = [];
    for (let i = 0; i < n; i++) { let top = g[i] > .15 * m; for (let k = 1; k <= 5 && top; k++) top = g[i] >= g[(i + k) % n] && g[i] > g[(i + n - k) % n]; if (top) pk.push([(i + .5) / n, g[i]]); }
    pk.sort((a, b) => b[1] - a[1]);
    const p1 = pk[0], p2 = pk.find(q => { const d = Math.abs(q[0] - p1[0]); return Math.min(d, 1 - d) > .1; });
    if (p1) {
      const lag = q => ((q[0] - rp) % 1 + 1) % 1; let a = lag(p1), c = p2 ? lag(p2) : null;
      if (c !== null) { const d = Math.abs(a - c); out.push(`The gamma-ray peaks are Δ = ${b(Math.min(d, 1 - d), 2)}</b> of a turn apart${rOn ? `, and the first follows the radio peak by δ = ${b(Math.min(a, c), 2)}</b>` : ''}.`); }
      else out.push(`There is one main gamma-ray peak${rOn ? `, ${b(a, 2)}</b> of a turn after the radio peak` : ''}.`);
    }
  } else out.push('<b>No gamma rays reach Earth</b> from this emission site.');
  $('found').innerHTML = out.join(' ');
}

/* Canvas helpers */
function fit(c) {
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w, h];
}
const font = (g, s, w = 600) => { g.font = `${w} ${s}px Gabarito, "Trebuchet MS", sans-serif`; };

/* The magnetosphere. World: spin axis +z, Earth in the x-z plane at angle zeta from the spin axis. */
let yaw = -.35, pitch = .22, view = 'far', span = 1.55, aim = null;
const spanOf = v => !S ? 1.55 : v === 'far' ? 1.55 : v === 'radio' ? Math.min(1.55, beamR() * 3) : S.rs * 3;
const beamR = () => { const p = S.rimR, h = p.length / 2; return Math.hypot(p[0] - p[h], p[1] - p[h + 1], p[2] - p[h + 2]) / 2; };
function drawScene() {
  const [g, w, h] = fit($('scene')), k = Math.min(w, h * 1.1) / 2 / span, cx = w * .47, cy = h * .47;
  if (!S || !V) return;
  const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch), psi = phase * TAU, cs = Math.cos(psi), sn = Math.sin(psi);
  let X, Y, D;
  const lab = (x, y, z) => { X = cx + k * (x * cY + y * sY); const d = -x * sY + y * cY; Y = cy - k * (z * cP + d * sP); D = d * cP - z * sP; };
  const rot = (x, y, z) => lab(x * cs - y * sn, x * sn + y * cs, z);
  const R = Math.max(S.rs * k, 3.5), far = 1.6 * Math.max(w, h) / k;

  // field lines, split into the half behind the star and the half in front
  const back = {}, front = {};
  for (const { k: kind, p } of S.lines) {
    const B = back[kind] ||= new Path2D(), F = front[kind] ||= new Path2D(); let last = null;
    for (let i = 0; i < p.length; i += 3) {
      rot(p[i], p[i + 1], p[i + 2]); const t = D > 0 ? B : F;
      if (last === null) t.moveTo(X, Y);
      else if (t !== last) { last.lineTo(X, Y); t.moveTo(X, Y); } else t.lineTo(X, Y);
      last = t;
    }
  }
  const strokes = (set, a) => { for (const [kind, col, lw, al] of [['closed', '#9389ff', 1.1, .6], ['open', '#fff', 1, .3], ['rim', '#c9c4ff', 1.5, .9]]) { g.globalAlpha = al * a; g.strokeStyle = col; g.lineWidth = lw; g.stroke(set[kind]); } g.globalAlpha = 1; };

  // light cylinder
  const ring = (z, from, to) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = -yaw * -1 + from + (to - from) * i / 48; lab(Math.cos(a), Math.sin(a), z); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); };
  const H = 1.12, cyl = front => { if (span < .8) return; g.strokeStyle = MIST; g.lineWidth = 1; g.globalAlpha = front ? .45 : .2; for (const z of [-H, 0, H]) front ? ring(z, Math.PI, TAU) : ring(z, 0, Math.PI); if (front) for (const s of [1, -1]) { g.beginPath(); lab(s * cY, s * sY, -H); g.moveTo(X, Y); lab(s * cY, s * sY, H); g.lineTo(X, Y); g.stroke(); } g.globalAlpha = 1; };
  const axis = (a, b, col, lw, dash) => { g.beginPath(); lab(...a); g.moveTo(X, Y); lab(...b); g.lineTo(X, Y); g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };

  cyl(false); const calm = view === 'radio' ? .45 : 1; strokes(back, .5 * calm);
  const L = span * .98, z = V.zeta, n = [Math.sin(z), 0, Math.cos(z)], al = o.alpha * RAD, mg = [Math.sin(al) * cs, Math.sin(al) * sn, Math.cos(al)];
  axis([0, 0, -L * .8], [0, 0, L * .8], '#fff', 1, [2, 5]);
  axis(mg.map(v => -v * L * .62), mg.map(v => v * L * .62), '#fff', 1.6);

  // radio beam: rays along its rim, then its pattern on the emission sphere
  g.strokeStyle = RADIO; g.lineWidth = 1; g.globalAlpha = .22; g.beginPath();
  const q = S.rays, len = span * 1.05;
  for (const s of [1, -1]) for (let i = 0; i < q.length; i += 6) { rot(s * q[i], s * q[i + 1], s * q[i + 2]); g.moveTo(X, Y); rot(s * (q[i] + q[i + 3] * len), s * (q[i + 1] + q[i + 4] * len), s * (q[i + 2] + q[i + 5] * len)); g.lineTo(X, Y); }
  g.stroke(); g.globalAlpha = 1;

  // glowing gamma-ray region
  if (span > .3) {
    g.fillStyle = GAMMA; g.globalAlpha = .42;
    for (let i = 0; i < cloud.length; i += 3) { rot(cloud[i], cloud[i + 1], cloud[i + 2]); g.fillRect(X - .8, Y - .8, 1.7, 1.7); }
    g.globalAlpha = 1;
  }
  // star
  const sh = g.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
  sh.addColorStop(0, '#fff'); sh.addColorStop(.6, '#cfc9ff'); sh.addColorStop(1, '#7a6ff0');
  g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  if (R > 8) for (const s of [1, -1]) {
    g.beginPath(); let vis = 0;
    for (let i = 0; i < S.cap.length; i += 3) { rot(s * S.cap[i], s * S.cap[i + 1], s * S.cap[i + 2]); if (D < 0) vis++; if (D > 0) { const f = R / (Math.hypot(X - cx, Y - cy) || 1); X = cx + (X - cx) * f; Y = cy + (Y - cy) * f; } i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
    if (vis) { g.fillStyle = XRAY; g.fill(); }
  }
  strokes(front, calm);
  if (span < .8) {
    const e = Math.max(1.6, beamR() * k / 24), sp = S.spot, poles = [1, -1].filter(s => { rot(s * S.rimR[0], s * S.rimR[1], s * S.rimR[2]); return view !== 'radio' || D < 0; }); g.fillStyle = RADIO;
    for (const s of poles) for (let i = 0; i < sp.length; i += 4) { if (sp[i + 3] < .03) continue; rot(s * sp[i], s * sp[i + 1], s * sp[i + 2]); g.globalAlpha = sp[i + 3] * (D < 0 ? .85 : .3); g.beginPath(); g.arc(X, Y, e, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = RADIO; g.lineWidth = 1.5;
    for (const s of poles) { g.beginPath(); for (let i = 0; i < S.rimR.length; i += 3) { rot(s * S.rimR[i], s * S.rimR[i + 1], s * S.rimR[i + 2]); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); g.stroke(); }
    // the cut the sight line makes across the beam
    g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); let pi = -9, pp = 0;
    for (const t of V.track) { if (!poles.includes(t.pole)) continue; rot(t.x, t.y, t.z); t.i === pi + 1 && t.pole === pp ? g.lineTo(X, Y) : g.moveTo(X, Y); pi = t.i; pp = t.pole; }
    g.stroke();
  }
  cyl(true);

  // what Earth sees at this phase: bright points and their light
  const now = near.filter(q => { const d = Math.abs(q[3] - phase); return Math.min(d, 1 - d) < .008; }), stride = Math.max(1, Math.ceil(now.length / 260));
  if (span > .3) {
    g.strokeStyle = GAMMA; g.lineWidth = 1; g.globalAlpha = .28; g.beginPath();
    for (let i = 0; i < now.length; i += stride * 5) { const [x, y, zz] = now[i]; rot(x, y, zz); g.moveTo(X, Y); const lx = x * cs - y * sn, ly = x * sn + y * cs; lab(lx + n[0] * far, ly, zz + n[2] * far); g.lineTo(X, Y); }
    g.stroke(); g.globalAlpha = 1;
    for (let i = 0; i < now.length; i += stride) { rot(now[i][0], now[i][1], now[i][2]); g.fillStyle = '#ffcf3338'; g.beginPath(); g.arc(X, Y, 7, 0, TAU); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(X, Y, 2.3, 0, TAU); g.fill(); }
  }
  if (rOn) { // the radio point on the track
    let best = null, bd = .006;
    for (const t of V.track) { if (t.I < .02) continue; const d = Math.abs(wrap(t.f) - phase); if (d < bd) { bd = d; best = t; } }
    if (best) { rot(best.x, best.y, best.z); const sx = X, sy = Y, lx = best.x * cs - best.y * sn, ly = best.x * sn + best.y * cs; lab(lx + n[0] * far, ly, best.z + n[2] * far); g.strokeStyle = RADIO; g.lineWidth = 1.5 + 3.5 * best.I; g.beginPath(); g.moveTo(sx, sy); g.lineTo(X, Y); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, sy, 5, 0, TAU); g.fill(); }
  }

  // labels
  font(g, 15); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  const tag = (s, x, y, a = 'left') => { g.textAlign = a; const tw = g.measureText(s).width, lo = a === 'left' ? 8 : a === 'center' ? tw / 2 + 8 : tw + 8; const at = [s, Math.max(lo, Math.min(w - 8 - tw + (a === 'left' ? 0 : a === 'center' ? tw / 2 : tw), x)), Math.max(14, Math.min(h - 74, y))]; g.strokeStyle = '#1c1157'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeText(...at); g.fillText(...at); };
  lab(0, 0, L * .8); tag('Spin axis', X, Y - 12, 'center');
  const ex = n[0] * cY, ey = n[2] * cP - n[0] * sY * sP, el = Math.hypot(ex, ey);
  if (el > .25) { // arrow to Earth
    lab(n[0] * L * .55, 0, n[2] * L * .55); const ax = X, ay = Y, ux = ex / el, uy = -ey / el, len2 = L * k * .4 * el;
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + ux * len2, ay + uy * len2); g.stroke();
    const tx = ax + ux * (len2 + 9), ty = ay + uy * (len2 + 9); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - ux * 13 - uy * 6, ty - uy * 13 + ux * 6); g.lineTo(tx - ux * 13 + uy * 6, ty - uy * 13 - ux * 6); g.fill();
    font(g, 16, 800); tag('To Earth', tx, ty + 18, 'center'); font(g, 15);
  } else { g.fillStyle = '#fff'; tag('Looking along the sight line', w / 2, 20, 'center'); }
  if (view !== 'radio') { // keep the magnetic axis label clear of the arrow by moving it to the other side of its line
    lab(n[0] * L * .62, 0, n[2] * L * .62); const ay = Y, ax = X; lab(...mg.map(v => v * L * .62)); const close = Math.abs(Y - ay) < 60 && Math.abs(X - ax) < 130 && el > .25;
    font(g, 15); g.fillStyle = '#fff'; tag('Magnetic axis', X + (X < cx ? -8 : 8), Y + (close ? (Y > ay ? 40 : -26) : 0), close ? 'right' : X < cx ? 'right' : 'left');
  }
  if (span > .8) { g.fillStyle = MIST; lab(-cY, -sY, -H); tag('Light cylinder', X, Y + 16, 'left'); }
}

/* Profiles, all on one phase axis */
let box = { l: 0, w: 1 };
function drawPlots() {
  const [g, w, h] = fit($('plots')); if (!V) return;
  const l = 40, pw = w - l - 10, x = f => l + (f + .25) * pw; box = { l, w: pw };
  const rows = [['Gamma rays', 1.15, GAMMA], ['X-rays', .75, XRAY], ['Radio', .95, RADIO], ['Emission height, in light-cylinder radii', 1.35, '#fff'], ['Radio position angle', 1, RADIO]];
  const T = 24, gap = 28, H = h - 26 - gap * rows.length, tot = rows.reduce((s, r) => s + r[1], 0); let y = 2;
  g.textBaseline = 'middle';
  const cy = [];
  for (const [name, f, col] of rows) { y += gap; const rh = H * f / tot; cy.push([y, rh]); g.fillStyle = '#27196e'; g.fillRect(l, y, pw, rh); font(g, 15, 700); g.fillStyle = col; g.textAlign = 'left'; g.fillText(name, l, y - 12); y += rh; }
  const bottom = y;
  g.strokeStyle = '#ffffff2e'; g.lineWidth = 1; g.beginPath(); for (const f of [0, .25, .5]) for (const [a, b] of cy) { g.moveTo(x(f), a); g.lineTo(x(f), a + b); } g.stroke();
  font(g, 14); g.fillStyle = MIST; for (const f of [-.25, 0, .25, .5, .75]) { g.textAlign = f === .75 ? 'right' : f < 0 ? 'left' : 'center'; g.fillText(f === 0 ? 'phase 0' : String(f).replace('-', '−'), x(f), bottom + 14); }

  const curve = (a, [t, rh], col, on, msg) => {
    if (!on) { font(g, 16); g.fillStyle = MIST; g.textAlign = 'center'; g.fillText(msg, l + pw / 2, t + rh / 2); return; }
    const n = a.length, m = Math.max(...a), base = t + rh, top = rh - 6; g.beginPath(); g.moveTo(l, base);
    const at = f => { const u = (f % 1 + 1) % 1 * n - .5, i = Math.floor(u), s = u - i; return a[(i + n) % n] * (1 - s) + a[(i + 1) % n] * s; };
    const N = Math.max(n, pw * 1.5); for (let i = 0; i <= N; i++) { const f = i / N - .25; g.lineTo(x(f), base - top * at(f) / m); }
    g.lineTo(l + pw, base); g.closePath(); g.globalAlpha = .28; g.fillStyle = col; g.fill(); g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
  };
  curve(V.gamma, cy[0], GAMMA, gOn, 'No gamma rays this way');
  curve(V.xray, cy[1], XRAY, true);
  curve(V.radio, cy[2], RADIO, rOn, 'The radio beam misses Earth');

  // heights
  { const [t, rh] = cy[3], top = 1.35, Y = r => t + rh - rh * r / top; g.save(); g.beginPath(); g.rect(l, t, pw, rh); g.clip();
    g.strokeStyle = '#ffffff66'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(l, Y(1)); g.lineTo(l + pw, Y(1)); g.stroke(); g.setLineDash([]);
    g.fillStyle = GAMMA; for (const q of near) { g.globalAlpha = .1 + .45 * q[4]; g.fillRect(x(q[3]) - 1, Y(Math.hypot(q[0], q[1], q[2])) - 1, 2, 2); } g.globalAlpha = 1;
    g.fillStyle = RADIO; for (const q of V.track) if (q.I > .1) { g.beginPath(); g.arc(x(wrap(q.f)), Math.min(t + rh - 3, Y(S.re)), 2.2, 0, TAU); g.fill(); }
    g.restore(); font(g, 14); g.fillStyle = MIST; g.textAlign = 'right'; g.fillText('1', l - 7, Y(1)); g.fillText('0', l - 7, Y(0) - 4); }
  // position angle
  { const [t, rh] = cy[4], Y = a => t + rh / 2 - a / Math.PI * rh; const z = V.zeta, al = o.alpha * RAD; g.strokeStyle = '#ffffff70'; g.lineWidth = 1.2; g.beginPath(); let last = null;
    for (let i = 0; i <= 500; i++) { const f = i / 500 - .25, p = f * TAU; let a = Math.atan(Math.sin(al) * Math.sin(p) / (Math.sin(z) * Math.cos(al) - Math.cos(z) * Math.sin(al) * Math.cos(p))); if (last === null || Math.abs(a - last) > 1.5) g.moveTo(x(f), Y(a)); else g.lineTo(x(f), Y(a)); last = a; }
    g.stroke(); g.fillStyle = RADIO; for (const q of V.track) if (q.pa !== null && q.I > .02) { const a = q.pa - Math.PI * Math.round(q.pa / Math.PI); g.beginPath(); g.arc(x(wrap(q.f)), Y(a), 2, 0, TAU); g.fill(); }
    font(g, 14); g.fillStyle = MIST; g.textAlign = 'right'; g.fillText('90°', l - 5, t + 7); g.fillText('−90°', l - 5, t + rh - 7); }
  // cursor
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x(phase), cy[0][0] - 2); g.lineTo(x(phase), bottom); g.stroke();
}

/* Sky map */
const img = document.createElement('canvas'); img.width = 180; img.height = 90; let skyBox = { l: 0, w: 1, h: 1 };
const stops = [[28, 17, 87], [75, 63, 214], [200, 84, 190], [255, 160, 90], [255, 220, 90], [255, 255, 235]];
function paintSky() {
  const g = img.getContext('2d'), d = g.createImageData(180, 90), top = [...S.map].sort((a, b) => a - b)[Math.floor(S.map.length * .997)] || 1;
  for (let j = 0; j < 90; j++) for (let i = 0; i < 180; i++) {
    const s = j * 180 + (i + 135) % 180, v = Math.min(.9999, Math.sqrt(S.map[s] / top)) * (stops.length - 1), k = Math.floor(v), t = v - k, r = .8 * S.radioMap[s], e = (j * 180 + i) * 4;
    for (let c = 0; c < 3; c++) d.data[e + c] = (stops[k][c] * (1 - t) + stops[k + 1][c] * t) * (1 - r) + [127, 227, 255][c] * r;
    d.data[e + 3] = 255;
  }
  g.putImageData(d, 0, 0);
}
function drawSky() {
  const [g, w, h] = fit($('sky')); if (!S) return;
  const l = 44, pw = w - l - 14, ph = h - 26, X = l + (phase + .25) * pw, Y = o.zeta / 180 * ph; skyBox = { l, w: pw, h: ph };
  g.imageSmoothingQuality = 'high'; g.drawImage(img, l, 0, pw, ph);
  font(g, 14); g.fillStyle = MIST; g.textBaseline = 'middle'; g.textAlign = 'right';
  for (const z of [0, 45, 90, 135, 180]) g.fillText(z + '°', l - 6, Math.max(8, Math.min(ph - 8, z / 180 * ph)));
  for (const f of [-.25, 0, .25, .5, .75]) { g.textAlign = f === .75 ? 'right' : f < 0 ? 'left' : 'center'; g.fillText(f === 0 ? 'phase 0' : String(f).replace('-', '−'), l + (f + .25) * pw, ph + 14); }
  g.strokeStyle = '#ffffff80'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, 0); g.lineTo(X, ph); g.stroke();
  g.strokeStyle = '#1c1157'; g.lineWidth = 5; g.beginPath(); g.moveTo(l, Y); g.lineTo(l + pw, Y); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = '#1c1157'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, 8, 0, TAU); g.fill(); g.stroke();
}

/* Controls */
const logs = { P: [.0015, 5], height: [12, 3000] };
const toS = k => 100 * Math.log(o[k] / logs[k][0]) / Math.log(logs[k][1] / logs[k][0]), fromS = (k, v) => logs[k][0] * (logs[k][1] / logs[k][0]) ** (v / 100);
let note = 'Vela';
function show() {
  for (const k of ['alpha', 'zeta']) { $(k).value = o[k]; $(k + 'O').textContent = Math.round(o[k]) + '°'; }
  $('gap').value = o.gap; $('gapO').textContent = Math.round(o.gap * 100) + '%'; $('gapL').textContent = o.site === 'sheet' ? 'Sheet thickness' : 'Gap width';
  $('P').value = toS('P'); $('PO').textContent = o.P < 1 ? (o.P * 1000).toPrecision(o.P < .01 ? 2 : 3).replace(/\.0+$/, '') + ' ms' : o.P.toPrecision(2) + ' s';
  const R = KM_RLC * o.P, he = Math.max(12, Math.min(.4 * R, o.height)); // same limits as the model
  $('height').value = toS('height'); $('heightO').textContent = he.toPrecision(3).replace(/\.0*$/, '') * 1 + ' km';
  $('field').value = o.retarded ? '1' : '0'; $('beam').value = o.beam;
  $('scale').textContent = `The light cylinder is ${Math.round(R).toLocaleString('en')} km from the spin axis, and the radio height is ${(he / R).toPrecision(2) * 1} of that${he < o.height - .5 ? ', the most this model allows' : ''}. The Kijak & Gil relation expects about ${Math.round(400 * 1.4 ** -.26 * o.P ** .3 / 10) * 10} km at 1.4 GHz for a period derivative of 10⁻¹⁵.`;
  document.querySelectorAll('[data-site]').forEach(b => b.setAttribute('aria-pressed', b.dataset.site === o.site));
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  document.querySelectorAll('[data-pre]').forEach(b => b.setAttribute('aria-pressed', Object.entries(PRESETS[b.dataset.pre][0]).every(([k, v]) => o[k] === v)));
  $('note').textContent = PRESETS[note][1];
  document.querySelector('[data-try=caustic]').textContent = o.retarded ? 'Switch the delays off' : 'Switch the delays on';
  $('play').className = playing ? '' : 'off'; $('play').setAttribute('aria-label', playing ? 'Pause the rotation' : 'Start the rotation');
  dirty = true;
}
function set(ch, fine) { Object.assign(o, ch); show(); ask(fine); try { localStorage.pulsar = JSON.stringify(o); } catch {} }
$('presets').innerHTML = Object.keys(PRESETS).map(k => `<button data-pre="${k}">${k}</button>`).join('');
for (const k of ['alpha', 'zeta', 'gap']) { $(k).oninput = e => set({ [k]: +e.target.value }, false); }
for (const k of ['P', 'height']) $(k).oninput = e => set({ [k]: fromS(k, +e.target.value) }, false);
$('field').onchange = e => set({ retarded: e.target.value === '1' }, true);
$('beam').onchange = e => set({ beam: e.target.value }, true);
$('reset').onclick = () => { note = 'Vela'; look('far'); aim = [-.35, .22]; set({ ...START }, true); };
function look(v) { // the radio view looks back along the sight line, so the beam sweeps across the middle
  const was = view; view = v; aim = null;
  if (v === 'radio') { aim = [Math.PI / 2, Math.PI / 2 - o.zeta * RAD]; if (V && rOn) phase = wrap(peakOf(V.radio) - .03); }
  else if (was === 'radio') aim = [-.35, .22];
  show();
}
const TRY = {
  caustic: () => o.retarded ? { site: 'slot', alpha: 70, zeta: 75, gap: .05, retarded: false } : { retarded: true },
  height: () => ({ alpha: 60, zeta: 63, P: .1, height: 950, beam: 'core', retarded: true }),
  quiet: () => ({ alpha: 45, zeta: 85, P: .237, height: 300, site: 'outer', gap: .1, retarded: true }),
  inter: () => ({ ...PRESETS['J0908−4913'][0], retarded: true }),
  sheet: () => ({ alpha: 60, zeta: 65, P: .1, height: 300, beam: 'core', site: 'sheet', gap: .05, retarded: true }),
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.site) set({ site: d.site }, true);
  if (d.view) look(d.view);
  if (d.pre) { note = d.pre; set({ ...PRESETS[d.pre][0], retarded: true }, true); look(d.pre === 'Slow radio pulsar' ? 'radio' : 'far'); if (view === 'radio') phase = -.03; }
  if (d.try) { look('far'); set(TRY[d.try](), true); document.querySelector('.stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
});
$('earth').onclick = () => { aim = [Math.PI / 2, Math.PI / 2 - o.zeta * RAD]; };
$('play').onclick = () => { playing = !playing; show(); };

function drag(el, fn) { let p = null; el.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); fn(e, 0, 0); }); el.addEventListener('pointermove', e => { if (!p) return; fn(e, e.clientX - p[0], e.clientY - p[1]); p = [e.clientX, e.clientY]; }); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { p = null; }); }
drag($('scene'), (e, dx, dy) => { if (!dx && !dy) return; aim = null; yaw -= dx * .008; pitch = Math.max(-1.5, Math.min(1.5, pitch + dy * .008)); dirty = true; });
const clampF = f => Math.max(-.25, Math.min(.7499, f));
drag($('plots'), e => { playing = false; phase = clampF((e.clientX - $('plots').getBoundingClientRect().left - box.l) / box.w - .25); show(); });
drag($('sky'), e => { const r = $('sky').getBoundingClientRect(); playing = false; phase = clampF((e.clientX - r.left - skyBox.l) / skyBox.w - .25); set({ zeta: Math.max(1, Math.min(179, Math.round((e.clientY - r.top) / skyBox.h * 180))) }, false); });

let then = 0;
function frame(t) {
  const dt = Math.min(.05, (t - then) / 1000); then = t;
  if (playing) { phase += dt / (view === 'radio' ? 40 : 12); if (phase >= .75) phase -= 1; dirty = true; }
  const goal = spanOf(view); if (Math.abs(Math.log(goal / span)) > .002) { span *= Math.exp(Math.log(goal / span) * Math.min(1, dt * 5)); dirty = true; }
  if (aim) { const a = Math.min(1, dt * 5); yaw += (aim[0] - yaw) * a; pitch += (aim[1] - pitch) * a; dirty = true; if (Math.abs(aim[0] - yaw) + Math.abs(aim[1] - pitch) < .003) aim = null; }
  if (dirty) { dirty = false; drawScene(); drawPlots(); drawSky(); }
  requestAnimationFrame(frame);
}
new ResizeObserver(() => { dirty = true; }).observe(document.querySelector('.stage'));
document.fonts?.ready.then(() => { dirty = true; });
window.pulsar = { set, look, at: f => { playing = false; phase = f; show(); }, get state() { return { o, S, V, busy, want }; } };
show(); ask(true); requestAnimationFrame(frame);
}
