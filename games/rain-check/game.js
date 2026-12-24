import { Game, multiplier } from './engine.js';
import { View, parasol, portrait, PAIRS } from './view.js';

const $ = id => document.getElementById(id), canvas = $('view'), view = new View(canvas), help = $('help');
let save = { best: 0, wave: 0, sound: true, met: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem('rain-check') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('rain-check', JSON.stringify(save)); } catch {} };
let g, state = 'cover', throws = 0, noteTimer = 0, keyAim = false;
const held = new Set(), num = n => n.toLocaleString('en');

/* sound */
let ac, noise, rain;
function wake() {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); rain = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .4; rain.gain.value = 0; s.connect(f).connect(rain).connect(ac.destination); s.start();
    }
  } catch {}
}
const patter = v => { if (rain) rain.gain.setTargetAtTime(save.sound ? v : 0, ac.currentTime, .5); };
function tone(f, to, len, vol, type = 'sine', at = 0) {
  if (!ac || !save.sound || ac.state !== 'running') return;
  const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + .006); a.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
function hiss(f, to, len, vol, q = 1, at = 0) {
  if (!ac || !save.sound || ac.state !== 'running') return;
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime + at; s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b).connect(a).connect(ac.destination); s.start(t, Math.random()); s.stop(t + len);
}
const SCALE = [0, 2, 4, 7, 9], pitch = n => 392 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12);
const pluck = (n, vol = .16, at = 0) => { tone(pitch(n), pitch(n), .34, vol, 'triangle', at); tone(pitch(n) * 4, pitch(n) * 4, .06, vol * .3, 'sine', at); };
let counted = 0;
const SOUND = {
  throw: () => hiss(500, 2600, .16, .22, 2), open: () => { hiss(900, 240, .16, .6, .8); tone(190, 90, .13, .22); },
  stop: e => pluck(Math.min(e.n - 1, 12)), split: () => { tone(900, 1500, .09, .09); tone(1100, 1900, .09, .09, 'sine', .06); },
  land: () => hiss(1400, 300, .3, .5, .7), ruin: () => { tone(300, 55, .6, .3, 'triangle'); hiss(500, 120, .6, .8, .6); }, soak: () => { for (let i = 0; i < 4; i++) tone(260 + i * 90, 520 + i * 90, .08, .14, 'sine', .1 + i * .08); },
  squawk: () => { for (const t of [0, .15]) tone(1250, 720, .13, .07, 'sawtooth', t); }, gull: () => { for (const t of [0, .2, .36]) tone(980, 760, .14, .025, 'sawtooth', t); }, spill: () => hiss(700, 1800, .2, .2, 2),
  cloud: () => { tone(95, 48, .7, .22, 'triangle'); hiss(160, 70, .8, .5, .7); }, empty: () => tone(150, 110, .09, .2, 'square'),
  count: e => e.castle === undefined ? tone(700 + 22 * counted++, 700 + 22 * counted, .05, .07, 'triangle') : pluck(3 + e.castle), dry: () => { counted = 0; },
  spare: () => [5, 7, 8, 10].forEach((n, i) => pluck(n, .15, i * .08)), rebuild: () => [2, 3, 5, 7, 8].forEach((n, i) => pluck(n, .16, i * .09)),
  wave: () => [0, 2, 3].forEach((n, i) => pluck(n, .12, i * .13)), over: () => [5, 3, 2, 0].forEach((n, i) => pluck(n, .18, .3 + i * .22)),
};

/* words on the screen */
function say(big, small = '', secs = 2.6) { const n = $('note'); n.replaceChildren(); if (big) { const b = document.createElement('b'); b.textContent = big; n.append(b); } n.append(small); n.classList.add('on'); noteTimer = secs; }
function hush() { $('note').classList.remove('on'); noteTimer = 0; }
const NEW = [['big', p => p.split, 'Fat drops split. Get them while they are high.'], ['gull', p => p.gulls, 'Watch out for gulls with buckets.'], ['cloud', p => p.clouds, 'Storm clouds dodge. Open a parasol right on top of them.']];
let shown = '';
function hud() {
  const s = num(g.score), w = `Shower ${g.wave} · ×${multiplier(g.wave)}` + (g.spare ? ` · ${g.spare} spare` : '');
  if (shown === s + w) return; shown = s + w; $('score').textContent = s; $('where').textContent = w;
}
function onEvent(e) {
  view.event(e, g); SOUND[e.type]?.(e);
  if (e.type === 'wave') {
    const fresh = NEW.find(([k, on]) => on(g.plan) && !save.met[k]); let text = '';
    if (e.n === 1) text = 'Tap the sky just ahead of a drop.';
    else if (fresh) { text = fresh[2]; save.met[fresh[0]] = 1; keep(); }
    else if (multiplier(e.n) > multiplier(e.n - 1)) text = `All points ×${multiplier(e.n)}`;
    say(`Shower ${e.n}`, text, e.n === 1 ? 6 : text.length > 20 ? 3.6 : 2.2);
  }
  if (e.type === 'dry') say(g.castles.every(c => c.up) ? 'All dry!' : g.standing ? 'Dry again' : 'Washed out', '', 9);
  if (e.type === 'spare') say('', 'You earned a new castle!', 1.8);
  if (e.type === 'rebuild') say('Good as new', 'The crabs built a castle back up.', 9);
  if (e.type === 'empty' && !g.stock) say('', 'No parasols left!', 1.2);
  if (e.type === 'over') { patter(0); hush(); setTimeout(finish, 1500); }
}

/* screens */
function begin() {
  wake(); g = new Game(g.L.W, g.L.H); state = 'play'; throws = 0; view.words = []; view.bits = []; $('cover').hidden = true; $('hud').hidden = $('pause').hidden = false; g.start(); patter(.022); canvas.focus({ preventScroll: true });
}
function finish() {
  if (g.phase !== 'over') return;
  const record = g.score > save.best; if (record) { save.best = g.score; save.wave = g.wave; keep(); }
  g.drops = []; g.gulls = []; state = 'over'; $('hud').hidden = $('pause').hidden = true; $('cover').hidden = false; $('title').textContent = 'Washed out'; $('title').className = 'over';
  $('line').textContent = `${num(g.score)} points. You held out until shower ${g.wave}.`;
  $('best').textContent = record ? 'That is your best yet!' : `Your best is ${num(save.best)}.`; $('play').textContent = 'Play again'; $('play').focus({ preventScroll: true });
}
function openHelp(paused) {
  if (help.open) return; $('helpT').textContent = paused ? 'Paused' : 'How to play'; $('resume').hidden = $('again').hidden = !paused; $('close').hidden = paused; help.showModal(); help.scrollTop = 0; patter(0);
  for (const c of help.querySelectorAll('canvas')) portrait(c, c.dataset.k);
}
const pause = () => { if (state === 'play' && g.phase !== 'over') openHelp(true); };
help.addEventListener('close', () => { held.clear(); if (state === 'play') { wake(); patter(.022); canvas.focus({ preventScroll: true }); } });
help.addEventListener('click', e => { if (e.target === help) help.close(); });
$('resume').onclick = $('close').onclick = () => help.close();
$('again').onclick = () => { help.close(); begin(); };
$('play').onclick = begin; $('how').onclick = () => openHelp(false); $('pause').onclick = pause;
const label = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('sound').onclick = () => { save.sound = !save.sound; keep(); label(); wake(); if (!save.sound) patter(0); else setTimeout(() => pluck(4), 60); }; label();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => pause());

/* hands */
const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function shoot(x, y, who) { if (state !== 'play') return; if (g.fire(x, y, who) && ++throws === 3 && g.wave === 1) hush(); }
canvas.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); wake(); keyAim = false; view.aim = null; view.last = at(e); shoot(...view.last); });
canvas.addEventListener('pointermove', e => { view.last = at(e); if (e.pointerType === 'mouse') { keyAim = false; view.aim = null; } });
addEventListener('keydown', e => {
  if (help.open || state !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { e.preventDefault(); return pause(); }
  if (e.target.closest?.('a, button')) return;
  const spot = () => view.last ||= [g.L.W / 2, g.L.H * .4];
  if (k.startsWith('arrow')) { e.preventDefault(); held.add(k); keyAim = true; view.aim = spot(); }
  if ('123'.includes(k) && !e.repeat) { wake(); shoot(...spot(), +k - 1); }
  if ((k === ' ' || k === 'enter') && !e.repeat) { e.preventDefault(); wake(); shoot(...spot()); }
});
addEventListener('keyup', e => held.delete(e.key.toLowerCase()));

/* clock */
function fit() {
  const r = canvas.getBoundingClientRect(), W = Math.max(200, r.width), H = Math.max(180, r.height);
  if (!g) g = new Game(W, H); else g.resize(W, H);
  view.size(W, H, Math.min(3, devicePixelRatio || 1)); view.last = null;
}
// Two big parasols behind the title, and a small one, turning slowly.
const cover = (c, { W, H }, t) => { const r = Math.min(W * .3, H * .27); parasol(c, W * .5 - Math.max(W * .37, r), H * .15, r, PAIRS[2], t * .12); parasol(c, W * .5 + Math.max(W * .4, r), H * .56, r * .82, PAIRS[1], -t * .1); parasol(c, W * .5 + Math.max(W * .35, r), H * .1, r * .42, PAIRS[4], t * .2); };
let last = 0, rest = 0;
function step(dt) {
  if (help.open) return;
  if (state === 'play' && held.size) { const v = Math.max(g.L.W, g.L.H) * .75 * dt, [x, y] = view.last || [g.L.W / 2, g.L.H * .4], d = (a, b) => held.has('arrow' + a) - held.has('arrow' + b); view.last = view.aim = [Math.max(0, Math.min(g.L.W, x + d('right', 'left') * v)), Math.max(8, Math.min(g.L.low, y + d('down', 'up') * v))]; }
  for (rest += dt; rest >= 1 / 120; rest -= 1 / 120) { g.update(1 / 120); for (const e of g.events.splice(0)) onEvent(e); }
  if (noteTimer > 0 && (noteTimer -= dt) <= 0) hush();
  if (state === 'play') hud();
}
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); view.draw(g, help.open ? 0 : dt, state === 'cover' ? cover : null); requestAnimationFrame(frame); }
fit(); new ResizeObserver(fit).observe(canvas); requestAnimationFrame(t => { last = t; frame(t); });
if (save.best) $('best').textContent = `Your best is ${num(save.best)}.`;
if (new URLSearchParams(location.search).has('debug')) window.rainCheck = { get g() { return g; }, view, step, begin };
