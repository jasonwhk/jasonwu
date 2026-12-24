// All sound is made here on the fly.
let ac, out, hiss, engine;
export let on = true;
try { on = localStorage.getItem('rough-cut-sound') !== 'off'; } catch {}
export function wake() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain(); out.gain.value = on ? .5 : 0;
    const squash = ac.createDynamicsCompressor(); out.connect(squash); squash.connect(ac.destination);
    const len = ac.sampleRate, buf = ac.createBuffer(1, len, len), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    hiss = buf;
    const src = ac.createBufferSource(), low = ac.createBiquadFilter(); engine = ac.createGain();
    src.buffer = buf; src.loop = true; low.type = 'lowpass'; low.frequency.value = 320; engine.gain.value = 0;
    src.connect(low); low.connect(engine); engine.connect(out); src.start();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function toggle() {
  on = !on;
  try { localStorage.setItem('rough-cut-sound', on ? 'on' : 'off'); } catch {}
  if (ac) out.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .02);
}
export function thrust(is) { if (ac) engine.gain.setTargetAtTime(is ? .5 : 0, ac.currentTime, .05); }
function tone(f, vol, len, { type = 'sine', to = f, at = 0 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(f, vol, len, q = 1) {
  if (!ac) return;
  const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, len + .05);
}
const SCALE = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];
const glass = (f, vol, at = 0) => { tone(f, vol, .7, { at }); tone(f * 2.76, vol * .35, .35, { at }); };
export const play = {
  shot: () => { tone(1250, .1, .09, { type: 'triangle', to: 420 }); },
  cut: r => { noise(700, .7, .16, .8); tone(150, .4, .16, { to: 60 }); glass(SCALE[Math.max(0, Math.min(5, 6 - r / 9 | 0))], .16); },
  clean: () => { glass(1046.5, .16, .05); glass(1568, .12, .12); },
  burst: () => { noise(2600, .4, .12); glass(SCALE[4 + Math.random() * 4 | 0], .16); },
  ding: () => { tone(620, .22, .3, { type: 'square', to: 600 }); tone(1710, .16, .25); },
  gem: () => { glass(1175, .13); glass(1760, .1, .06); },
  steal: () => tone(700, .2, .22, { type: 'sawtooth', to: 260 }),
  bird: () => { for (let i = 0; i < 6; i++) tone(980 - i % 2 * 180, .11, .05, { type: 'sawtooth', to: 700, at: i * .075 }); },
  throw: () => tone(320, .16, .12, { to: 620 }),
  birdhit: () => { for (let i = 0; i < 4; i++) tone(1200 - i * 170, .14, .09, { type: 'sawtooth', to: 500, at: i * .06 }); },
  crash: () => { noise(260, 1.2, .8, .6); tone(200, .6, .7, { type: 'triangle', to: 38 }); },
  jump: () => tone(300, .2, .3, { to: 1500 }),
  land: () => tone(1500, .1, .3, { to: 500, at: .1 }),
  extra: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => glass(f, .16, i * .09)),
  wave: () => [392, 523.3, 659.3].forEach((f, i) => glass(f, .13, i * .12)),
  over: () => [523.3, 440, 349.2, 261.6].forEach((f, i) => tone(f, .22, .5, { type: 'triangle', at: i * .2 })),
  beat: hi => tone(hi ? 98 : 82, .5, .16, { to: hi ? 80 : 66 }),
};
