'use strict';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('rocket.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('rocket.' + k, JSON.stringify(v)); } catch {} };
const PLANETS = [ // name, German name, base, stripe, extra, ring
  ['the Moon', 'zum Mond', '#d9d6e8', '#b3aecb', 'pits'], ['Mars', 'zum Mars', '#e8673c', '#b9431f', 'pits'], ['Jupiter', 'zum Jupiter', '#eebb8a', '#c97f4e', 'bands'], ['Saturn', 'zum Saturn', '#f4d58d', '#d9a94e', 'bands', 1],
  ['Uranus', 'zum Uranus', '#9fe6e6', '#6fc7d1', 'bands'], ['Neptune', 'zum Neptun', '#4b74f0', '#2c4cc0', 'bands'], ['the ice planet', 'zum Eisplaneten', '#eafaff', '#a5d9ef', 'pits'], ['the candy planet', 'zum Bonbonplaneten', '#ff8fc0', '#ffd1e6', 'bands', 1],
];
const COLORS = ['#ff5b4a', '#2bb58f', '#3f7df0', '#c04fd6', '#f08a1c'], NEED = 10;
let seen = load('seen', 0), mode, answer, fuel = 0, shown = 0, state = 'menu', left = 0, tries = 0, last = 0, fly = 0, count = 0, puffs = [], prevAnswer = 0, busy = false, limit = 0, streak = 0;
for (const [id, d] of [['top', '10'], ['voice', 'en'], ['pace', '0']]) { $(id).value = load(id, d); $(id).onchange = () => { save(id, $(id).value); if (id === 'voice') say(1); }; }

/* ---------- talking ---------- */
const TALK = { en: { tap: n => `${n}`, find: n => `Where is the ${n}?`, count: () => 'How many stars?', good: ['Yes!', 'Great!', 'Well done!', 'Super!'], again: n => `That is ${n}. Try again.`, go: 'Blast off!', there: p => `We made it to ${p}!` }, de: { tap: n => `${n}`, find: n => `Wo ist die ${n}?`, count: () => 'Wie viele Sterne?', good: ['Ja!', 'Super!', 'Toll!', 'Prima!'], again: n => `Das ist die ${n}. Noch einmal.`, go: 'Abheben!', there: (p, q) => `Geschafft! Wir sind ${q} geflogen!` } };
const words = () => TALK[$('voice').value || 'en'];
function say(t) { const l = $('voice').value; if (!l || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t)); u.lang = l === 'de' ? 'de-DE' : 'en-GB'; u.rate = .9; u.pitch = 1.1; const v = speechSynthesis.getVoices().find(v => v.lang.startsWith(l) && v.localService); if (v) u.voice = v; speechSynthesis.speak(u); } catch {} }

/* ---------- rounds ---------- */
const pick = n => Math.random() * n | 0;
function begin(m) { mode = m; fuel = 0; streak = 0; state = 'play'; fly = 0; limit = +$('pace').value; $('menu').hidden = true; $('pause').hidden = false; ask(); }
function ask() {
  busy = false; tries = 0; const top = +$('top').value, w = words(); do answer = pick(top) + 1; while (answer === prevAnswer); prevAnswer = answer; left = limit;
  $('answers').className = mode === 'tap' ? 'one' : ''; let opts = [answer]; if (mode !== 'tap') { while (opts.length < 3) { const near = mode === 'count' ? answer + pick(7) - 3 : pick(top) + 1; if (near > 0 && near <= Math.max(top, 3) && !opts.includes(near)) opts.push(near); } opts.sort(() => Math.random() - .5); }
  $('ask').innerHTML = mode === 'count' ? `<div class="stars" role="img" aria-label="Stars to count">${Array.from({ length: answer }, (_, i) => `<svg viewBox="0 0 24 24" style="animation-delay:${i * 40}ms"><path d="m12 1 3.300 7 7.700 1-5.600 5.300L18.800 22 12 18.300 5.200 22l1.400-7.700L1 9l7.700-1z"/></svg>`).join('')}</div>` : ''; if (mode === 'find') $('ask').textContent = w.find(answer);
  if (mode === 'find' && $('voice').value && 'speechSynthesis' in window) $('ask').innerHTML = '<button type="button" id="hear">Hear it again</button>';
  const c = pick(5); $('answers').innerHTML = opts.map((n, i) => `<button type="button" data-n="${n}" style="--c:${COLORS[(c + i) % 5]};animation-delay:${i * 70}ms">${n}</button>`).join('');
  if (limit && mode === 'tap') $('answers').firstChild.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" pathLength="1" stroke-dasharray="1"/></svg>');
  if ($('hear')) { $('hear').onclick = () => say(w.find(answer)); $('hear').style.cssText = 'background:#160f45;color:#fff'; }
  say(w[mode](answer));
}
$('answers').onclick = e => {
  const b = e.target.closest('button'); if (!b || busy || state !== 'play') return; const n = +b.dataset.n;
  if (n !== answer) { if (b.classList.contains('no')) return; b.classList.add('no'); tries++; note(180, .2); say(words().again(n)); return; }
  busy = true; fuel++; streak = tries ? 0 : streak + 1; b.style.transform = 'scale(1.18)'; note(523, .15); note(784, .25, .09); sparks(b);
  if (mode === 'count' || Math.random() < .5) say(mode === 'count' ? answer : words().good[pick(4)]);
  setTimeout(() => { if (state === 'pause') { later = fuel >= NEED ? launch : ask; return; } fuel >= NEED ? launch() : ask(); }, 1100);
};
let later = null;
function sparks(b) { if (calm) return; const r = b.getBoundingClientRect(); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 100 + Math.random() * 260; puffs.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 7, life: .8, c: i % 2 ? '#ffd23f' : '#fff' }); } }
function launch() {
  state = 'count'; $('answers').innerHTML = ''; $('answers').className = 'one'; count = 5; const down = () => { if (state !== 'count') return; if (!count) { state = 'fly'; $('ask').textContent = words().go; $('answers').innerHTML = ''; say(words().go); roar(); fly = .0001; return; } $('ask').textContent = ''; $('answers').innerHTML = `<button type="button" style="--c:${COLORS[count % 5]}" tabindex="-1">${count}</button>`; say(count); note(330 + (5 - count) * 60, .15); count--; setTimeout(down, 950); }; $('pause').hidden = true; down();
}
function arrive() { const p = PLANETS[seen % PLANETS.length]; seen++; save('seen', seen); state = 'menu'; fuel = 0; const t = words().there(p[0], p[1]); $('note').textContent = $('voice').value === 'de' ? t : `You made it to ${p[0]}! Where next?`; say(t); $('ask').textContent = ''; $('answers').innerHTML = ''; [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .4, i * .12)); $('menu').hidden = false; $('modes').hidden = $('set').hidden = false; $('resume').hidden = true; album(); }
function pause() { if (state !== 'play') return; state = 'pause'; $('menu').hidden = false; $('modes').hidden = true; $('resume').hidden = false; $('note').textContent = 'Having a rest.'; $('ask').style.visibility = $('answers').style.visibility = 'hidden'; $('pause').hidden = true; try { speechSynthesis.cancel(); } catch {} }
$('resume').onclick = () => { state = 'play'; limit = +$('pace').value; $('menu').hidden = true; $('modes').hidden = false; $('resume').hidden = true; $('ask').style.visibility = $('answers').style.visibility = ''; $('pause').hidden = false; if (later) { const f = later; later = null; f(); } else if (!busy) ask(); };
$('pause').onclick = pause; document.addEventListener('visibilitychange', () => document.hidden && pause());
$('modes').onclick = e => { const b = e.target.closest('button'); if (b) begin(b.dataset.mode); };
function album() { $('album').replaceChildren(...PLANETS.slice(0, Math.min(seen, 8)).map(p => { const c = document.createElement('canvas'); c.width = c.height = 90; planet(c.getContext('2d'), 45, 45, p[5] ? 25 : 36, p); return c; })); }

/* ---------- picture ---------- */
const cv = $('scene'), g = cv.getContext('2d'); let W, H, D, stars = [];
function size() { D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; stars = Array.from({ length: 130 }, () => [Math.random(), Math.random(), Math.random() * 1.700 + .5, Math.random() * 6]); }
function planet(g, x, y, r, p) {
  const ring = f => { g.strokeStyle = '#fff2c4'; g.lineWidth = r * .2; g.beginPath(); g.ellipse(x, y, r * 1.6, r * .42, -.3, f ? 0 : Math.PI, f ? Math.PI : 6.29); g.stroke(); }; if (p[5]) ring(false);
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = p[2]; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.fillStyle = p[3];
  if (p[4] === 'bands') for (const [a, h] of [[-.62, .16], [-.2, .26], [.32, .12], [.62, .22]]) { g.beginPath(); g.ellipse(x, y + a * r, r * 1.3, h * r * .6, -.12, 0, 7); g.fill(); } else for (const [a, b, s] of [[-.4, -.35, .24], [.35, -.1, .17], [-.1, .4, .28], [.55, .5, .15], [.15, -.65, .12]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, s * r, s * r * .85, 0, 0, 7); g.fill(); }
  g.fillStyle = '#12093a55'; g.beginPath(); g.arc(x, y, r * 1.02, 0, 7); g.arc(x - r * .28, y - r * .25, r * 1.12, 0, 7, true); g.fill('evenodd'); g.restore(); if (p[5]) ring(true);
}
function rocket(x, y, s, now) {
  g.save(); g.translate(x, y); g.scale(s, s); const f = (c, p) => { g.fillStyle = c; g.beginPath(); p(); g.fill(); }, flame = state === 'fly' || state === 'count' && count < 2;
  if (flame) for (const [c, w, l] of [['#ff5b4a', 26, 105], ['#ffa62b', 18, 78], ['#fff3b0', 10, 48]]) f(c, () => { const q = l * (1 + Math.sin(now / 37) * .12); g.moveTo(-w, 92); g.quadraticCurveTo(-w * 1.1, 92 + q * .5, 0, 92 + q); g.quadraticCurveTo(w * 1.1, 92 + q * .5, w, 92); });
  f('#c93a2c', () => { g.moveTo(-34, 22); g.quadraticCurveTo(-78, 48, -70, 100); g.quadraticCurveTo(-52, 78, -28, 76); }); f('#ff5b4a', () => { g.moveTo(34, 22); g.quadraticCurveTo(78, 48, 70, 100); g.quadraticCurveTo(52, 78, 28, 76); });
  f('#57508c', () => g.roundRect(-22, 74, 44, 18, 5));
  const body = () => { g.moveTo(0, -128); g.bezierCurveTo(58, -84, 56, 20, 32, 80); g.lineTo(-32, 80); g.bezierCurveTo(-56, 20, -58, -84, 0, -128); }; f('#fff', body);
  g.save(); g.beginPath(); body(); g.clip(); f('#ff5b4a', () => g.rect(-60, -130, 120, 44)); // the tank is a window in the belly
  f('#d8d2f0', () => g.rect(16, -86, 60, 170)); f('#c93a2c', () => g.rect(16, -130, 60, 44)); g.restore();
  g.save(); g.beginPath(); g.roundRect(-20, -14, 40, 84, 20); g.fillStyle = '#2a1f6b'; g.fill(); g.clip(); const h = 84 * shown / NEED; f('#2bd9a3', () => { g.moveTo(-24, 72); for (let i = -24; i <= 24; i += 4) g.lineTo(i, 70 - h + (calm ? 0 : Math.sin(i / 7 + now / 260) * 2.5)); g.lineTo(24, 72); }); g.fillStyle = '#ffffff50'; for (let i = 1; i < NEED; i++) g.fillRect(-20, 70 - i * 8.4, i % 5 ? 9 : 17, 1.600); g.restore();
  g.strokeStyle = '#b9b0e0'; g.lineWidth = 5; g.beginPath(); g.roundRect(-20, -14, 40, 84, 20); g.stroke();
  f('#7fd4ff', () => g.arc(0, -50, 23, 0, 7)); g.save(); g.beginPath(); g.arc(0, -50, 23, 0, 7); g.clip(); // the pilot, a small dog
  f('#b5713d', () => g.ellipse(0, -40, 17, 19, 0, 0, 7)); f('#7a4520', () => { g.ellipse(-16, -46, 6, 12, .4, 0, 7); g.ellipse(16, -46, 6, 12, -.4, 0, 7); }); f('#ffe9cf', () => g.ellipse(0, -36, 9, 8, 0, 0, 7)); f('#2b1408', () => g.ellipse(0, -40, 3.500, 2.500, 0, 0, 7)); const happy = busy || state === 'fly', bl = now % 3300 < 120; for (const q of [-1, 1]) if (happy || bl) { g.strokeStyle = '#2b1408'; g.lineWidth = 2; g.beginPath(); g.arc(q * 7, -47, 3, Math.PI, 0); g.stroke(); } else f('#2b1408', () => g.arc(q * 7, -48, 2.600, 0, 7)); if (happy) f('#e8574f', () => g.arc(0, -34, 4, 0, Math.PI)); g.restore();
  g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.beginPath(); g.arc(0, -50, 25, 0, 7); g.stroke(); f('#ffffff90', () => g.ellipse(-10, -61, 4, 8, .7, 0, 7)); g.restore();
}
function frame(now) {
  const dt = Math.min(60, now - last) / 1000; last = now; shown += (fuel - shown) * Math.min(1, dt * 5);
  if (state === 'play' && limit && !busy) { left -= dt * 1000; const c = $('answers').querySelector('circle'); if (c) c.style.strokeDashoffset = 1 - left / limit; if (left <= 0) { note(240, .25); ask(); } }
  if (state === 'fly') { fly += dt / 5.500; if (fly >= 1) { fly = 0; arrive(); } }
  const tall = W <= 620 && H > W, base = tall ? H * .37 : H * .84, s = tall ? Math.min(H * .29, W * .62) / 230 : Math.min(H * .62, W * .34) / 230, rx = tall ? W * .5 : W * .2, up = fly * fly * (3 - 2 * fly), target = PLANETS[seen % 8];
  g.setTransform(D, 0, 0, D, 0, 0); const G = g.createLinearGradient(0, 0, 0, H); const mix = up > .4 ? 1 : up / .4, c = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * mix))})`; G.addColorStop(0, c([31, 23, 92], [13, 8, 45])); G.addColorStop(.6, c([92, 52, 150], [28, 17, 82])); G.addColorStop(1, c([255, 138, 110], [60, 30, 120])); g.fillStyle = G; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; for (const [x, y, r, o] of stars) { g.globalAlpha = .5 + .5 * Math.sin(now / 700 + o); const yy = (y * H + up * H * 3 * r) % H; g.fillRect(x * W, yy, r * 1.400, state === 'fly' && !calm ? r + up * (1 - up) * 60 * r : r * 1.400); } g.globalAlpha = 1;
  const pr = tall ? W * .1 : Math.min(H, W) * .1; planet(g, W * (tall ? .84 : .9) + (rx - W * (tall ? .84 : .9)) * up * .9, H * (tall ? .16 : .2) - up * H * .02, pr * (1 + up * 1.8), target);
  const gy = base + up * H * 1.5; g.fillStyle = '#6b2f7d'; g.beginPath(); g.moveTo(0, H * 3); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, gy - 40 * s + Math.sin(x / 130 + 1) * 24 * s); g.lineTo(W, H * 3); g.fill(); g.fillStyle = '#43206b'; g.beginPath(); g.moveTo(0, H * 3); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, gy + 6 * s + Math.sin(x / 90) * 5 * s); g.lineTo(W, H * 3); g.fill();
  g.fillStyle = '#1c1250'; g.fillRect(rx - 95 * s, gy - 6 * s, 190 * s, 16 * s); g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) g.fillRect(rx + (-92 + i * 32) * s, gy - 6 * s, 16 * s, 5 * s); g.strokeStyle = '#1c1250'; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(rx - 88 * s, gy); g.lineTo(rx - 88 * s, gy - 190 * s); g.moveTo(rx - 88 * s, gy - 60 * s); g.lineTo(rx - 40 * s, gy - 60 * s); g.moveTo(rx - 88 * s, gy - 150 * s); g.lineTo(rx - 34 * s, gy - 150 * s); g.stroke();
  const shake = state === 'fly' && fly < .4 && !calm ? (Math.random() - .5) * 5 : 0, ry = base - 104 * s - Math.sin(Math.min(1, fly * 1.3) * Math.PI) * H * .16; if (state === 'fly' && !calm) for (let i = 0; i < 3; i++) puffs.push({ x: rx + (Math.random() - .5) * 40 * s, y: ry + 150 * s, vx: (Math.random() - .5) * 220, vy: 160 + Math.random() * 200, r: (12 + Math.random() * 18) * s, life: .9, c: '#ffffff' });
  puffs = puffs.filter(p => (p.life -= dt) > 0).slice(-240); for (const p of puffs) { p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(.85, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } g.globalAlpha = 1;
  rocket(rx + shake, ry, s, now); requestAnimationFrame(frame);
}
/* ---------- sound ---------- */
let ac; const audio = () => { try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch {} };
function note(f, len, w = 0) { const a = audio(); if (!a) return; const t = a.currentTime + w, o = a.createOscillator(), q = a.createGain(); o.type = 'triangle'; o.frequency.value = f; q.gain.setValueAtTime(.12, t); q.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(q).connect(a.destination); o.start(t); o.stop(t + len); }
function roar() { const a = audio(); if (!a) return; const b = a.createBuffer(1, a.sampleRate * 5, a.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) d[i] = (v = v * .97 + (Math.random() * 2 - 1) * .06) * 3; const s = a.createBufferSource(), q = a.createGain(), t = a.currentTime; s.buffer = b; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.5, t + .5); q.gain.linearRampToValueAtTime(0, t + 5); s.connect(q).connect(a.destination); s.start(); }
addEventListener('keydown', e => { if (state !== 'play' || e.metaKey || e.ctrlKey) return; if (e.code === 'Escape') return pause(); const b = $('answers').children; if ((e.code === 'Space' || e.code === 'Enter') && mode === 'tap' && e.target.tagName !== 'BUTTON') { e.preventDefault(); b[0]?.click(); } });
addEventListener('resize', size); size(); album(); if (seen) $('note').textContent = `You have been to ${Math.min(seen, 8)} planet${seen > 1 ? 's' : ''}. Where next?`; requestAnimationFrame(frame);
