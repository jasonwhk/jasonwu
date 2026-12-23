// The sky over Bonn, worked out in the browser, and what the weather services say right now.
(() => {
  const A = window.Astronomy, $ = id => document.getElementById(id), rad = Math.PI / 180;
  const BONN = [50.7353, 7.1, 60], sky = $('sky'), cv = sky.querySelector('canvas'), g = cv.getContext('2d');
  const time = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
  const DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], dir = az => DIR[Math.round(az / 45) % 8];

  // ---------- where everything stands
  // name, right ascension in hours, declination in degrees, brightness
  const STARS = [['Sirius', 6.752, -16.72, -1.4], ['Arcturus', 14.261, 19.18, 0], ['Vega', 18.616, 38.78, 0], ['Capella', 5.278, 46, .1], ['Rigel', 5.242, -8.2, .1], ['Procyon', 7.655, 5.22, .3], ['Betelgeuse', 5.919, 7.41, .5], ['Altair', 19.846, 8.87, .8], ['Aldebaran', 4.599, 16.51, .9], ['Spica', 13.42, -11.16, 1], ['Antares', 16.49, -26.43, 1], ['Pollux', 7.755, 28.03, 1.1], ['Deneb', 20.69, 45.28, 1.3], ['Regulus', 10.139, 11.97, 1.4],
    // Orion, the Plough, Cassiopeia and other bright ones
    ['', 5.419, 6.35, 1.6], ['', 5.603, -1.2, 1.7], ['', 5.679, -1.94, 1.8], ['', 5.533, -.3, 2.2], ['', 5.796, -9.67, 2.1], ['', 7.577, 31.89, 1.6], ['', 5.438, 28.61, 1.7], ['', 11.062, 61.75, 1.8], ['', 11.031, 56.38, 2.4], ['', 11.897, 53.69, 2.4], ['', 12.257, 57.03, 3.3], ['', 12.9, 55.96, 1.8], ['', 13.399, 54.93, 2.2], ['', 13.792, 49.31, 1.9], ['', .153, 59.15, 2.3], ['', .675, 56.54, 2.2], ['', .945, 60.72, 2.4], ['', 1.43, 60.24, 2.7], ['', 1.907, 63.67, 3.4], ['', 2.53, 89.26, 2],
    ['', 3.405, 49.86, 1.8], ['', 3.136, 40.96, 2.1], ['', 2.12, 23.46, 2], ['', 1.162, 35.62, 2.1], ['', 2.065, 42.33, 2.1], ['', .14, 29.09, 2.1], ['', 23.063, 28.08, 2.4], ['', 23.079, 15.21, 2.5], ['', .22, 15.18, 2.8], ['', 21.736, 9.88, 2.4], ['', 20.37, 40.26, 2.2], ['', 20.77, 33.97, 2.5], ['', 19.512, 27.96, 3.1], ['', 19.749, 45.13, 2.9], ['', 10.333, 19.84, 2.1], ['', 11.818, 14.57, 2.1], ['', 11.235, 20.52, 2.6], ['', 6.378, -17.96, 2], ['', 7.14, -26.39, 1.8], ['', 6.977, -28.97, 1.5], ['', 6.629, 16.4, 1.9], ['', 5.995, 44.95, 1.9], ['', 17.582, 12.56, 2.1], ['', 15.578, 26.71, 2.2], ['', 14.845, 74.16, 2.1], ['', 17.943, 51.49, 2.2], ['', 9.46, -8.66, 2], ['', .726, -17.99, 2], ['', 3.791, 24.11, 2.9]];
  let S = null;
  function work() {
    const now = new Date(), ob = new A.Observer(...BONN);
    const see = (ra, dec) => { const h = A.Horizon(now, ob, ra, dec, 'normal'); return { az: h.azimuth, alt: h.altitude }; };
    const body = b => { const e = A.Equator(b, now, ob, true, true); return see(e.ra, e.dec); };
    const next = (b, d) => A.SearchRiseSet(b, ob, d, now, 2)?.date;
    S = { sun: body('Sun'), moon: body('Moon'), lit: A.Illumination('Moon', now).phase_fraction, phase: A.MoonPhase(now),
      planets: ['Venus', 'Mars', 'Jupiter', 'Saturn'].map(n => ({ n, ...body(n) })), stars: STARS.map(([n, ra, dec, m]) => ({ n, m, ...see(ra, dec) })) };
    const tell = (b, p) => { const up = p.alt > -.3, r = next(b, 1), s = next(b, -1), at = d => d ? ' at ' + time(d) : ' later';
      return up ? `Up in the ${dir(p.az)}, ${Math.round(p.alt)}° high (${Math.round(p.az)}° on the compass). Sets${at(s)}, rises again${at(r)}.` : `Below the horizon. Rises${at(r)}, sets${at(s)}.`; };
    const P = S.phase, names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    const k = P < 7 || P > 353 ? 0 : P < 83 ? 1 : P < 97 ? 2 : P < 173 ? 3 : P < 187 ? 4 : P < 263 ? 5 : P < 277 ? 6 : 7;
    $('sunT').textContent = tell('Sun', S.sun);
    $('moonT').textContent = `${names[k]}, ${Math.round(S.lit * 100)}% lit. ${tell('Moon', S.moon)}`;
  }

  // ---------- drawing it
  let W = 0, H = 0, HZ = 0, K = 1, centre = 180, queued = false;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = c => `rgb(${c.map(Math.round)})`, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // colours of the sky by height of the sun: top, middle, horizon
  const DAY = [[-18, '#0e0838', '#1a1160', '#3a2a9c'], [-11, '#130c49', '#2a1b7c', '#7a479f'], [-5, '#241d78', '#6a3f9e', '#f07f7a'], [0, '#4a49c8', '#b963a8', '#ffb45e'], [8, '#2f62d6', '#6f9cec', '#ffe0b0'], [20, '#2563dc', '#5f9ff2', '#bfe0ff']].map(([a, ...c]) => [a, ...c.map(hex)]);
  const colours = a => { if (a <= DAY[0][0]) return DAY[0].slice(1); for (let i = 1; i < DAY.length; i++) if (a < DAY[i][0]) { const p = DAY[i - 1], q = DAY[i], t = (a - p[0]) / (q[0] - p[0]); return [1, 2, 3].map(k => mix(p[k], q[k], t)); } return DAY.at(-1).slice(1); };
  const off = (az, c = centre) => ((az - c + 540) % 360) - 180, X = az => W / 2 + off(az) * K, Y = alt => HZ - alt * K;
  // the hills round the city: Siebengebirge in the south-east, Venusberg in the south-west
  const HILLS = [[118, 4.6, 5], [126, 4.8, 3.2], [131, 3.6, 2.4], [135.5, 4.6, 1.9], [146, 2.2, 7], [205, 2.4, 10], [225, 3.6, 13], [252, 2.6, 12], [60, 1, 16]];
  const ridge = az => { let y = .8 + .25 * Math.sin(az * .21) + .15 * Math.sin(az * .53 + 1); for (const [a, h, w] of HILLS) y = Math.max(y, h * Math.exp(-(off(az, a) ** 2) / (2 * w * w)) + .5); return y; };
  function measure() {
    const r = sky.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), t = sky.querySelector('.hero-in').offsetHeight;
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); HZ = H - t - 26; K = Math.max(3.4, HZ / 72); draw();
  }
  function moon(x, y, r) {
    const sx = X(S.sun.az), dx = off(S.sun.az, S.moon.az), a = Math.atan2(-(S.sun.alt - S.moon.alt), dx * Math.cos(S.moon.alt * rad)), f = 1 - 2 * S.lit;
    g.save(); g.translate(x, y); const h = g.createRadialGradient(0, 0, r, 0, 0, r * 4.5); h.addColorStop(0, `rgba(255,246,214,${.1 + .3 * S.lit})`); h.addColorStop(1, 'rgba(255,246,214,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, 0, r * 4.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(150,140,215,.35)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.rotate(a); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(f) * r, r, 0, Math.PI / 2, -Math.PI / 2, f > 0); g.fill(); g.clip();
    g.rotate(-a); g.fillStyle = 'rgba(120,105,150,.22)'; for (const [u, v, q] of [[-.35, -.3, .3], [.12, -.38, .22], [.38, -.1, .2], [-.45, .15, .24], [-.1, .42, .16]]) { g.beginPath(); g.arc(u * r, v * r, q * r, 0, 7); g.fill(); } g.restore();
  }
  function label(t, x, y, c = 'rgba(255,255,255,.92)', f = '600 16px') { g.font = f + ' Gabarito, sans-serif'; g.textAlign = 'center'; g.fillStyle = c; g.fillText(t, x, y); }
  function draw() {
    if (!S || !W) return; const c = colours(S.sun.alt), v = g.createLinearGradient(0, 0, 0, HZ); v.addColorStop(0, css(c[0])); v.addColorStop(.6, css(c[1])); v.addColorStop(1, css(c[2])); g.fillStyle = v; g.fillRect(0, 0, W, H);
    // the light gathers where the sun is, also just below the horizon
    if (S.sun.alt > -14) { const x = X(S.sun.az), y = Y(Math.max(S.sun.alt, -2)), s = Math.min(1, (S.sun.alt + 14) / 14), R = K * 46, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,214,130,${.62 * s})`); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(x - R, 0, 2 * R, HZ + 20); }
    const dark = Math.min(1, Math.max(0, (-S.sun.alt - 4) / 9));
    if (dark) for (const s of S.stars) { if (s.alt < 1) continue; const x = X(s.az), y = Y(s.alt); if (x < -9 || x > W + 9 || y < 0) continue; g.globalAlpha = dark * Math.min(1, s.alt / 8 + .3); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, Math.max(.9, 2.7 - s.m * .55), 0, 7); g.fill(); if (s.n && s.m < 1) label(s.n, x, y + 19, 'rgba(220,217,255,.72)', '400 14px'); }
    const dusk = Math.min(1, Math.max(0, (-S.sun.alt + 1) / 7));
    if (dusk) for (const p of S.planets) { if (p.alt < 1) continue; const x = X(p.az), y = Y(p.alt); g.globalAlpha = dusk; g.fillStyle = p.n == 'Mars' ? '#ffb08a' : '#fff3cf'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); label(p.n, x, y + 21, '#ffe9b0', '600 15px'); }
    g.globalAlpha = 1; const big = Math.min(30, Math.max(20, W / 38));
    if (S.sun.alt > -1.5) { const x = X(S.sun.az), y = Y(S.sun.alt); g.fillStyle = S.sun.alt < 5 ? '#ffe08a' : '#fff6cf'; g.beginPath(); g.arc(x, y, big, 0, 7); g.fill(); label('Sun', x, y + big + 21); }
    if (S.moon.alt > -1.5) { const x = X(S.moon.az), y = Y(S.moon.alt); moon(x, y, big); label('Moon', x, y + big + 21); }
    // the ground
    g.fillStyle = '#1c1157'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 3; x += 3) g.lineTo(x, Y(ridge(centre + (x - W / 2) / K))); g.lineTo(W, H); g.fill();
    { const x = X(135.5), y = Y(ridge(135.5)); if (x > -40 && x < W + 40) { g.fillRect(x - 5, y - 9, 4, 12); g.fillRect(x - 1, y - 5, 6, 8); label('Drachenfels', x, y - 17, 'rgba(255,255,255,.8)', '400 14px'); } }
    DIR.forEach((n, i) => { const x = X(i * 45); if (x > -60 && x < W + 60) label(n[0].toUpperCase() + n.slice(1), x, HZ + 21, '#a9a3e6', '500 15px'); });
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  let from = null; sky.addEventListener('pointerdown', e => { if (e.button) return; from = { x: e.clientX, c: centre }; sky.setPointerCapture(e.pointerId); }); sky.addEventListener('pointermove', e => { if (from) { centre = (from.c - (e.clientX - from.x) / K + 720) % 360; later(); } });
  for (const n of ['pointerup', 'pointercancel']) sky.addEventListener(n, () => { from = null; });
  if (A) { work(); centre = S.sun.alt > 0 ? S.sun.az : S.moon.alt > 3 ? S.moon.az : 180; measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure); setInterval(() => { work(); draw(); }, 60000); }

  // ---------- weather and space weather
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r.json(); };
  const WORDS = [[0, 'clear sky'], [1, 'mostly clear'], [2, 'some clouds'], [3, 'overcast'], [48, 'fog'], [57, 'drizzle'], [67, 'rain'], [77, 'snow'], [82, 'showers'], [86, 'snow showers'], [99, 'thunderstorm']];
  async function weather() { try { const c = (await get('https://api.open-meteo.com/v1/forecast?latitude=50.7353&longitude=7.0622&current=temperature_2m,weather_code&timezone=auto')).current; $('tempT').textContent = `${c.temperature_2m} °C in Bonn, ${WORDS.find(w => c.weather_code <= w[0])?.[1] ?? 'unsettled'}. Updated at ${time(new Date())}.`; } catch { $('tempT').textContent = 'The weather service is not answering. It will be asked again in five minutes.'; } }
  async function space() { try { const d = await get('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json'), k = d.at(-1).kp_index; $('kpT').textContent = `${k < 4 ? 'Quiet' : k < 5 ? 'Unsettled' : 'Geomagnetic storm'}, Kp index ${k} out of 9.${k >= 7 ? ' Northern lights may reach Germany.' : ''}`; } catch { $('kpT').textContent = 'The space weather service is not answering. It will be asked again in five minutes.'; } }
  weather(); space(); setInterval(() => { weather(); space(); }, 300000);
})();
