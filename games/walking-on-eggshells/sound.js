let ac, on = true;
export const setSound = (v) => { on = v; if (on) wake(); };
export function wake() {
  if (!on) return;
  ac ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state !== 'running') ac.resume();
}
function note(f, to, len, type = 'triangle', vol = .12, wait = 0) {
  if (!on || ac?.state !== 'running') return;
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
function crunch(len, f, vol) {
  if (!on || ac?.state !== 'running') return;
  const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = vol; s.connect(q).connect(g).connect(ac.destination); s.start();
}
export const SFX = {
  lay: () => note(300, 760, .11, 'sine', .14),
  job: () => { note(520, 780, .08); note(780, 1040, .1, 'triangle', .1, .07); },
  free: () => note(500, 900, .14),
  no: () => note(200, 150, .12, 'triangle', .12),
  brick: (n) => note(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), .12, 'triangle', .13),
  shrug: () => { note(880, 870, .09, 'square', .04); note(880, 870, .09, 'square', .04, .14); },
  cut: () => crunch(.05, 900, .16),
  clink: () => { note(2100, 2050, .25, 'sine', .1); note(3300, 3250, .2, 'sine', .05); },
  splat: () => { crunch(.16, 1800, .5); note(260, 70, .22, 'sine', .2); },
  plop: () => note(180, 620, .16, 'sine', .22),
  out: () => note(700, 120, .4, 'sine', .1),
  toast: () => crunch(.4, 3200, .3),
  boing: () => note(140, 420, .3, 'sine', .2),
  home: (n) => { note(1500 + n * 40, 2300 + n * 40, .07, 'sine', .11); note(1700 + n * 40, 2500 + n * 40, .08, 'sine', .11, .1); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, f, .22, 'triangle', .13, i * .12)),
  lose: () => [392, 370, 349, 262].forEach((f, i) => note(f, f * .98, .3, 'triangle', .12, i * .2)),
};
