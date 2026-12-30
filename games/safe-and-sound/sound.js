// Safe and Sound: every sound is made with Web Audio. Lock sounds go to fx, the place's own noises to amb, the title tune to mus.
const Sound = (() => {
let ac, fx, amb, mus, noise, sfx = true, tune = true, music = false, place = -1, next = 0, pos = 0, an = 0, ai = 0, last = 0;
const hz = n => 440 * 2 ** ((n - 69) / 12), live = () => ac && ac.state === 'running';
function graph(c) { ac = c; const out = ac.createDynamicsCompressor(); out.threshold.value = -10; out.connect(ac.destination); const g = v => { const q = ac.createGain(); q.gain.value = v; q.connect(out); return q; }; fx = g(1); amb = g(.5); mus = g(.4); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; }
// 'playback' lets an iPhone play this even with its silent switch on
function wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} try { if (!ac) graph(new (window.AudioContext || window.webkitAudioContext)()); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch {} }
const env = (v, t, d, to, a = .002) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(to); return g; };
function tone(f, f1, d, v, type = 'sine', at = 0, to = fx, a) { const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(v, t, d, to, a)); o.start(t); o.stop(t + d + .02); }
function hiss(d, v, f, q, at = 0, to = fx, a) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(v, t, d, to, a)); s.start(t, Math.random()); s.stop(t + d + .02); }
const pan = p => { if (!ac.createStereoPanner) return fx; const q = ac.createStereoPanner(); q.pan.value = p; q.connect(fx); return q; };
const FX = {
  tick: (v, w = 0) => { hiss(.018, 3 * v, 3400 - w * 2100, 2.2); tone(1500 - w * 1080, 1300 - w * 950, .02 + w * .012, .34 * v * (1 + w), 'triangle'); },
  gate: v => { hiss(.035, 3 * v, 800, 1); tone(185, 92, .22, 1.7 * v); tone(370, 180, .08, .9 * v, 'triangle'); hiss(.02, .6 * v, 1400, 2, .045); },
  fake: v => { hiss(.012, 1.5 * v, 5200, 3); tone(2350, 2320, .12, .6 * v); tone(3900, 3880, .07, .25 * v); },
  set: () => { tone(120, 58, .26, 1, 'sine', .02); hiss(.05, 1.4, 700, 1, .02); hiss(.04, 1, 1700, 1.5, .11); tone(240, 120, .12, .6, 'triangle', .11); tone(620, 615, .5, .07, 'sine', .12); },
  slip: () => { tone(210, 105, .16, .8, 'square'); hiss(.12, .6, 420, 1, .02); }, undone: () => { for (let i = 0; i < 5; i++) { tone(900 - i * 130, 700 - i * 110, .05, .3, 'triangle', .1 + i * .06); hiss(.02, .5, 2000 - i * 250, 2, .1 + i * .06); } },
  won: () => { tone(105, 48, .4, 1); hiss(.09, 1.5, 500, .8); for (let i = 0; i < 4; i++) hiss(.03, .9, 1300 + i * 200, 2, .12 + i * .07); hiss(.9, .35, 420, 5, .5, fx, .3); tone(170, 260, .8, .06, 'sawtooth', .5, fx, .2); [67, 72, 76, 79, 84].forEach((n, i) => { tone(hz(n), hz(n), .7, .28, 'triangle', 1 + i * .09); }); },
  lost: () => [64, 63, 62, 57].forEach((n, i) => tone(hz(n - 5), hz(n - 5) * .97, .34, .4, 'triangle', .35 + i * .24)),
  dog: () => { for (const t of [0, .2]) { tone(420, 190, .13, .5, 'sawtooth', t); hiss(.1, 1, 900, 1, t); } }, guard: () => { tone(500, 740, .13, .35, 'triangle'); tone(740, 560, .2, .35, 'triangle', .13); hiss(.1, .4, 1500, .8); },
  step: (v, p = 0) => { const to = pan(p); tone(95, 55, .11, 1.8 * v, 'sine', 0, to); hiss(.05, 2 * v, 330, .9, 0, to); hiss(.02, .3 * v, 1500, 1, .05, to); }, star: n => { const m = 79 + n * 4; tone(hz(m), hz(m), .4, .7, 'triangle'); }, tap: () => { hiss(.015, .6, 1800, 2); tone(500, 400, .04, .45, 'triangle'); } };
function play(k, a = 1, b) { if (!live() || !sfx) return; if (k === 'tick') { if (ac.currentTime - last < .012) return; last = ac.currentTime; } FX[k](a, b); }
// the place itself: a clock, a train on its rails, the sea with a distant horn
function ambient(i, at) { if (place === 0) { if (i % 4 === 0) { hiss(.04, 1.6, i % 8 ? 1100 : 850, 5, at, amb); } } else if (place === 1) { const q = i % 6; if (q < 2) { tone(70, 45, .1, q ? .5 : .65, 'sine', at, amb); hiss(.07, q ? .3 : .4, 300, .9, at, amb); } if (i % 6 === 0) hiss(1.7, .1, 220, .7, at, amb, .7); } else if (place === 2) { if (i % 20 === 0) hiss(4.6, .32, 480, .5, at, amb, 1.9); if (i % 64 === 30) { tone(92, 90, 2.2, .3, 'triangle', at, amb, .3); } } }
// a tiptoe tune for plucked strings, swung
const BASS = [38, 0, 45, 0, 38, 0, 44, 45, 43, 0, 50, 0, 45, 0, 49, 0], LEAD = [0, 62, 65, 0, 68, 69, 0, 0, 0, 74, 72, 69, 0, 65, 0, 0, 0, 67, 70, 0, 73, 74, 0, 0, 76, 0, 73, 0, 69, 0, 0, 0, 0, 62, 65, 0, 68, 69, 0, 74, 0, 77, 76, 74, 72, 0, 69, 0, 70, 0, 67, 0, 64, 0, 61, 0, 62, 0, 0, 0, 0, 0, 0, 0];
const pluck = (n, v, at) => { tone(hz(n), hz(n), .24, v, 'triangle', at, mus); tone(hz(n) * 2, hz(n) * 2, .1, v * .4, 'sine', at, mus); hiss(.012, v * .6, 2200, 1, at, mus); };
function beat(i, at) { const b = BASS[i % 16], l = LEAD[i % 64]; if (b) pluck(b, .7, at); if (l && (i >> 6) % 3 < 2) pluck(l + 12, .34, at); if (i % 4 === 2) hiss(.03, .22, 6000, 1, at, mus); if (i % 8 === 4) hiss(.05, .2, 2600, .8, at, mus); }
setInterval(() => { if (!live() || document.hidden) return; const n = ac.currentTime; if (music && tune) { if (next < n - .2) next = n + .08; while (next < n + .2) { beat(pos++, next - n); next += pos % 2 ? .23 : .15; } } if (place >= 0 && sfx) { if (an < n - .4) an = n + .08; while (an < n + .2) { ambient(ai++, an - n); an += place === 1 ? .21 : .25; } } }, 45);
return { wake, play, set(m, p) { music = m; place = p; if (m) next = 0; }, set sfx(v) { sfx = v; }, set tune(v) { tune = v; }, quiet() { ac?.suspend().catch(() => {}); },
  _render(c, k) { graph(c); if (k === 'music') for (let i = 0; i < 64; i++) beat(i, i * .19); else if (/^place/.test(k)) { place = +k[5]; for (let i = 0; i < 48; i++) ambient(i, i * .22); place = -1; } else FX[k](1); } };
})();
