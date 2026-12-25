// Engine, tyres, horns and a tarantella, all made on the fly.
let ac, out, band, hiss, motor, motorGain, low, tyre, wind, next = 0, beat = 0;
export let on = true;
export function set(v) { on = v; if (ac) out.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .03); }
export function wake() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = on ? .55 : 0; const squash = ac.createDynamicsCompressor(); out.connect(squash); squash.connect(ac.destination);
    band = ac.createGain(); band.gain.value = 1; band.connect(out);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 500; motorGain = ac.createGain(); motorGain.gain.value = 0; low.connect(motorGain); motorGain.connect(out);
    motor = [1, 1.01, .5].map((k, i) => { const o = ac.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.value = 50; o.k = k; o.connect(low); o.start(); return o; });
    const loop = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); return g; };
    tyre = loop('bandpass', 1500, 7); wind = loop('lowpass', 700, .5);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function sleep() { ac?.suspend(); }
/* v and top in m/s, grip above .8 is where the tyres start to sing */
export function drive(v, top, grip, brake, rough, live) {
  if (!ac) return; const t = ac.currentTime, x = v / top, gear = Math.min(3.999, x * 4), rev = v < 1 ? .1 : .35 + (gear % 1) * .5 + Math.floor(gear) * .05;
  for (const o of motor) o.frequency.setTargetAtTime((46 + rev * 105) * o.k, t, .05); low.frequency.setTargetAtTime(260 + rev * 900, t, .06);
  motorGain.gain.setTargetAtTime(live ? .075 : 0, t, .08); wind.gain.setTargetAtTime(live ? x * x * .13 + rough * .35 : 0, t, .1); tyre.gain.setTargetAtTime(live ? Math.max(0, Math.min(1, (grip - .82) * 3)) * .32 + (brake && v > 14 ? .12 : 0) : 0, t, .05);
}
function tone(f, vol, len, { type = 'triangle', to = f, at = 0, bus = out } = {}) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .03); }
function noise(f, vol, len, { q = 1, at = 0, bus = out } = {}) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * .5, len + .05); }
const HORN = { small: [392, 494], scooter: [740, 932], camper: [294, 370], bus: [196, 247], hay: [147, 185], oranges: [523, 659], plough: [165, 208] };
export const play = {
  close: kind => { for (const f of HORN[kind]) tone(f, .11, .34, { type: 'square', to: f * .92 }); },
  hit: () => { noise(420, 1.1, .3, { q: .6 }); tone(170, .5, .25, { to: 55 }); }, crash: () => { noise(260, 1.4, .6, { q: .5 }); noise(2400, .35, .3); tone(130, .6, .5, { to: 38 }); },
  drop: () => { tone(900, .16, .5, { type: 'sine', to: 190 }); noise(500, .9, .22, { q: .7, at: .5 }); tone(120, .4, .2, { to: 60, at: .5 }); }, scrape: () => noise(3200, .35, .22, { q: 2 }),
  check: () => [523, 659, 784, 1047].forEach((f, i) => { tone(f, .17, .4, { at: i * .085 }); tone(f * 2, .06, .3, { at: i * .085, type: 'sine' }); }), tick: () => tone(1180, .12, .07, { type: 'square' }), late: () => [392, 370, 349, 262].forEach((f, i) => tone(f, .2, .45, { at: i * .24, type: 'sawtooth' })),
  bells: () => { for (let i = 0; i < 12; i++) { const f = [523, 440, 392, 659][i * 5 % 4]; tone(f, .16, 1.3, { type: 'sine', at: i * .3 }); tone(f * 2.76, .05, .6, { type: 'sine', at: i * .3 }); } },
};
/* Sixteen bars of six quick notes: mandolin on top, accordion and bass below. Up a tone with every place. */
const TUNE = '12 . 11 12 14 16|17 . 16 14 12 11|12 . 9 12 . 9|11 9 8 4 . .|12 . 11 12 14 16|17 . 16 17 19 21|19 17 16 17 14 11|12 . . 9 . .|16 . 16 16 17 19|19 . 17 14 . .|14 . 14 14 16 17|17 . 16 12 . .|21 . 19 17 16 14|16 . 14 12 11 9|11 9 8 11 14 11|9 . . 9 . .'.split('|').map(b => b.split(' ').map(n => n === '.' ? null : +n));
const CHORDS = ['m9', 'm2', 'm9', 'M4', 'm9', 'm2', 'M4', 'm9', 'M0', 'M7', 'M7', 'M0', 'm2', 'm9', 'M4', 'm9'];
export function music(live, step, fast) {
  if (!ac || !on) return; if (!live) { next = 0; return; } const len = fast ? .128 : .146; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
  while (next < ac.currentTime + .12) {
    const bar = Math.floor(beat / 6) % 16, k = beat % 6, at = Math.max(0, next - ac.currentTime), f = n => 220 * 2 ** ((n + step * 2 - 9 + 9) / 12 - .75), n = TUNE[bar][k], ch = CHORDS[bar], root = +ch.slice(1), third = ch[0] === 'm' ? 3 : 4, second = Math.floor(beat / 96) % 2;
    if (n !== null) { tone(f(n + 12), .085, .2, { type: 'triangle', at, bus: band }); tone(f(n + 12) * 1.004, .03, .14, { type: 'sawtooth', at, bus: band }); if (second) tone(f(n + (third === 3 ? 8 : 9)), .035, .18, { type: 'triangle', at, bus: band }); }
    if (k === 0 || k === 3) tone(f((k ? root + 7 : root) % 12 - 12), .17, .24, { at, bus: band }); else if (k !== 1 && k !== 4 || second) for (const i of [0, third, 7]) tone(f((root + i) % 12), .022, .1, { type: 'square', at, bus: band });
    noise(6500, k % 3 === 0 ? .1 : .045, .05, { at, q: 1.5, bus: band }); beat++; next += len;
  }
}
export function rewind() { beat = 0; next = 0; }
