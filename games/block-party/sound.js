'use strict';
/* A small disco band. Every layer has a share of partying roofs at which it joins in. */
const Sound = (() => {
  const BPM = 112, STEP = 60 / BPM / 4, KEYS = [0, 2, -3, 3, 5];
  const CHORDS = [[50, 53, 57, 60, 64], [50, 53, 55, 59, 64], [48, 52, 55, 59, 62], [49, 52, 55, 57, 64]], ROOTS = [38, 31, 36, 33];
  const TUNE = [74, 0, 0, 77, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0, 69, 0, 71, 0, 0, 74, 0, 0, 71, 0, 67, 0, 0, 0, 0, 0, 0, 0, 72, 0, 0, 76, 0, 0, 74, 0, 72, 0, 71, 0, 0, 0, 67, 0, 69, 0, 0, 73, 0, 0, 76, 0, 79, 0, 77, 0, 76, 0, 73, 0];
  let ac, out, band, tone, noise, on = true, playing = false, next = 0, step = 0, level = 0, hood = 0, t0 = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function wake() {
    if (!on) return;
    try {
      if (!ac) {
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
        ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
        tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 900; band = ac.createGain(); band.gain.value = 0; band.connect(tone); tone.connect(out);
        const b = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; setInterval(plan, 40);
      }
      if (ac.state !== 'running') ac.resume();
    } catch {}
  }
  function note(f, at, len, v, type = 'triangle', to = band, slide = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .006); g.gain.exponentialRampToValueAtTime(.0006, at + len); o.connect(g).connect(to); o.start(at); o.stop(at + len + .02); }
  function hiss(at, len, v, f, to = band) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = f > 3000 ? 'highpass' : 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0006, at + len); s.connect(q).connect(g).connect(to); s.start(at, Math.random() * .2, len + .02); }
  function plan() {
    if (!playing || !on || ac.state !== 'running') { next = 0; return; } if (!next) { next = ac.currentTime + .05; t0 = next - step * STEP; }
    while (next < ac.currentTime + .13) {
      const s = step % 16, bar = (step >> 4) % 4, k = KEYS[hood], c = CHORDS[bar], r = ROOTS[bar] + k;
      if (s % 4 === 0) note(120, next, .2, .5, 'sine', band, 42); if (s % 4 === 2) hiss(next, .06, .07, 8000);
      if (level > .1 && s % 2 === 0) note(hz(r + (s % 4 ? 12 : 0)), next, .17, .24, 'sawtooth');
      if (level > .25 && s % 8 === 4) hiss(next, .16, .28, 1700);
      if (level > .4 && [3, 6, 11, 14].includes(s)) for (const n of c) note(hz(n + 12 + k), next, .12, .045, 'square');
      if (level > .55 && [0, 3, 7, 10, 13].includes(s)) note(s % 3 ? 330 : 247, next, .09, .13, 'sine', band, s % 3 ? 290 : 215);
      const m = TUNE[step % 64]; if (level > .7 && m) { note(hz(m + k), next, .26, .13); note(hz(m + 12 + k), next, .12, .05, 'sine'); }
      if (level > .85 && s % 2) hiss(next, .03, .05, 9500);
      next += STEP; step++;
    }
  }
  const fx = {
    hop: t => note(260, t, .1, .1, 'sine', out, 430), warm: t => { note(hz(74 + KEYS[hood]), t, .14, .14, 'triangle', out); }, party: t => { note(hz(74 + KEYS[hood]), t, .12, .13, 'triangle', out); note(hz(81 + KEYS[hood]), t + .06, .2, .15, 'triangle', out); },
    dull: t => note(330, t, .22, .12, 'triangle', out, 165), land: t => note(150, t, .07, .12, 'sine', out, 90), thud: t => note(110, t, .16, .3, 'sine', out, 50), awake: t => { note(98, t, .4, .22, 'sawtooth', out, 62); note(92, t + .1, .45, .2, 'sawtooth', out, 55); },
    lost: t => [392, 370, 349, 262].forEach((f, i) => note(f, t + i * .13, i === 3 ? .5 : .15, .16, 'square', out)), splash: t => { hiss(t, .35, .5, 1100, out); note(500, t, .2, .2, 'sine', out, 120); }, ride: t => note(220, t, 1.9, .12, 'triangle', out, 700),
    goodnight: t => [84, 79, 76, 72, 67].forEach((n, i) => note(hz(n), t + i * .1, .3, .16, 'triangle', out)), freeze: t => [88, 93, 95, 100].forEach((n, i) => note(hz(n), t + i * .06, .5, .1, 'sine', out)), caught: t => [76, 81, 88].forEach((n, i) => note(hz(n), t + i * .07, .14, .15, 'square', out)),
    won: t => [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => note(hz(n + KEYS[hood]), t + i * .08, .5, .16, 'triangle', out)), extra: t => [79, 84, 88, 91].forEach((n, i) => note(hz(n), t + i * .08, .16, .13, 'square', out)),
  };
  return {
    wake, play(n) { if (on && ac?.state === 'running') fx[n]?.(ac.currentTime + .005); },
    set(share, h, run, muffled) { level = share; hood = h; playing = run; if (!ac) return; const t = ac.currentTime; band.gain.setTargetAtTime(run && on ? .5 : 0, t, .08); tone.frequency.setTargetAtTime(muffled ? 380 : 700 + 9000 * share * share, t, .15); },
    mute(m) { on = !m; if (on) wake(); else if (band) band.gain.value = 0; },
    beat(fallback) { return ac?.state === 'running' && playing && next ? Math.max(0, ac.currentTime - t0) / STEP / 4 : fallback * BPM / 60; },
    sleep() { ac?.suspend?.(); },
  };
})();
