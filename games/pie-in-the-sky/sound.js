/* All sound is made here: a sea shanty, pies, gulls and one gulp. */
const Sound = (() => {
  let ac, out, band, buf, on = true, next = 0, i = 0, mode = '';
  try { on = localStorage.getItem('pie-sound') !== 'off'; } catch {}
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC();
      out = ac.createGain(); out.gain.value = on ? .5 : 0; const sq = ac.createDynamicsCompressor(); out.connect(sq); sq.connect(ac.destination); band = ac.createGain(); band.gain.value = .5; band.connect(out);
      buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function tone(f, vol, len, { type = 'sine', to = f, at = 0, into = out } = {}) { if (!ac || ac.state !== 'running') return; const t = Math.max(ac.currentTime, at || ac.currentTime), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(into); o.start(t); o.stop(t + len + .02); }
  function noise(f, vol, len, q = 1, at = 0) { if (!ac || ac.state !== 'running') return; const t = at || ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, len + .05); }
  /* The tune, in eighths of 6/8. Semitones above G, . holds. The second one is for bosses. */
  const TUNE = {
    fly: { bpm: 0.158, m: '0 . 4 7 . 7 9 . 7 4 . . 5 . 5 4 . 2 0 . 2 -3 . . 0 . 4 7 . 7 9 . 11 12 . . 11 9 7 9 . 5 7 4 2 0 . . 12 . 12 11 . 9 7 . 9 4 . . 5 . 7 9 . 5 7 . . . . . 12 . 12 11 . 9 7 . 9 4 . 0 5 4 2 4 . 2 0 . . . . .', b: '0 0 -7 -5 0 0 -7 0 0 -3 -7 -5 -7 0 -5 0' },
    boss: { bpm: 0.132, m: '0 . 0 3 . 0 7 . 6 7 . . 8 . 7 3 . 2 3 . . 0 . . 0 . 0 3 . 0 7 . 6 7 . . 10 8 7 8 7 5 7 . . . . .', b: '0 0 -4 -5 0 0 -4 -5' },
  };
  for (const k in TUNE) { TUNE[k].m = TUNE[k].m.split(' '); TUNE[k].b = TUNE[k].b.split(' ').map(Number); }
  function music(k) {
    if (k !== mode) { mode = k; i = 0; next = 0; } if (!k || !ac || ac.state !== 'running') return; const T = TUNE[k], G = 392, st = n => Math.pow(2, n / 12); if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .12) {
      const m = T.m[i % T.m.length], root = T.b[Math.floor(i / 6) % T.b.length], s = i % 6; if (m !== '.') { tone(G * st(+m), .1, .24, { type: 'square', at: next, into: band }); tone(G * st(+m) * 1.006, .12, .28, { type: 'sawtooth', at: next, into: band }); }
      if (s === 0 || s === 3) tone(G / 4 * st(root + (s ? 7 : 0)), .5, .22, { type: 'triangle', at: next, into: band }); else if (s === 2 || s === 5) for (const n of [12, k === 'boss' && root === 0 || root === -3 ? 15 : 16, 19]) tone(G / 2 * st(root + n - 12), .06, .09, { type: 'square', at: next, into: band });
      next += T.bpm; i++;
    }
  }
  const squawk = (v = 1) => { const f = 900 + Math.random() * 500; tone(f, .1 * v, .1, { type: 'sawtooth', to: f * 1.5 }); setTimeout(() => tone(f * 1.4, .09 * v, .16, { type: 'sawtooth', to: f * .6 }), 70); };
  return { get on() { return on; }, wake, music, squawk,
    toggle() { on = !on; try { localStorage.setItem('pie-sound', on ? 'on' : 'off'); } catch {} if (ac) out.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .02); },
    toss() { noise(1500, .05, .05, 2); }, splat() { noise(500, .3, .13, .8); tone(190, .12, .1, { to: 70 }); }, thud() { noise(700, .12, .06, 1); },
    gulp(n) { tone(180 + n * 24, .22, .1, { to: 330 + n * 40 }); }, roll() { noise(900, .2, .4, .7); tone(300, .08, .4, { to: 900 }); }, spit() { tone(420, .05, .09, { type: 'square', to: 200 }); },
    big() { tone(110, .4, .5, { to: 420 }); }, bang() { noise(260, .8, .5, .5); tone(120, .5, .5, { to: 35 }); }, dive() { tone(1500, .1, .45, { to: 500 }); }, honk() { for (const f of [180, 226]) tone(f, .14, .3, { type: 'sawtooth', to: f * .8 }); },
    gift() { [0, 4, 7, 12].forEach((n, j) => ac && tone(523 * Math.pow(2, n / 12), .15, .18, { type: 'triangle', at: ac.currentTime + j * .06 })); }, ouch() { noise(400, .5, .3, .6); tone(500, .3, .6, { type: 'sawtooth', to: 90 }); },
    win() { [0, 4, 7, 12, 7, 12, 16].forEach((n, j) => ac && tone(392 * Math.pow(2, n / 12), .2, .3, { type: 'square', at: ac.currentTime + j * .12 })); }, warn() { tone(660, .1, .12, { type: 'square' }); }, pop() { tone(140 + n4(), .2, .16, { type: 'square', to: 220 }); } };
  function n4() { return Math.floor(Math.random() * 4) * 40; }
})();
