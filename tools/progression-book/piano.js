'use strict';
// A small sampled piano and a click. Times are on the audio clock, Piano.now().
const Piano = (() => {
  const SAMPLES = [42,48,54,60,66,72,78];
  const files = {}, buffers = {}, offsets = {}, ready = [], voices = new Set();
  let ctx, out;
  for (const n of SAMPLES) files[n] = fetch(`piano/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null);
  function wake() { // must first run inside a tap
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4;
      const vol = ctx.createGain(); vol.gain.value = 1.5;
      out.connect(vol).connect(ctx.destination);
      for (const n of SAMPLES) ready.push(files[n].then(d => d && new Promise((ok, no) => ctx.decodeAudioData(d, ok, no))).then(b => {
        if (!b) return;
        const d = b.getChannelData(0); let i = 0;
        while (i < 6000 && Math.abs(d[i]) < .004) i++; // skip the silence MP3 adds in front
        offsets[n] = i / b.sampleRate; buffers[n] = b;
      }).catch(() => {}));
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 4000))]);
  }
  function hush() {
    for (const { s, g } of voices) {
      g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .04);
      try { s.stop(ctx.currentTime + .25); } catch {}
    }
    voices.clear();
  }
  function keep(s, g) {
    const v = { s, g }; voices.add(v);
    s.onended = () => { voices.delete(v); g.disconnect(); };
  }
  function strike(midi, when, length, level) {
    const t = Math.max(when, ctx.currentTime), g = ctx.createGain(), end = t + length;
    const near = SAMPLES.filter(n => buffers[n]).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0];
    let s;
    if (near) {
      s = ctx.createBufferSource(); s.buffer = buffers[near]; s.playbackRate.value = 2 ** ((midi - near) / 12);
    } else { // recordings not available: a plain tone
      s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); level *= .25;
    }
    g.gain.setValueAtTime(level, t); g.gain.setValueAtTime(level, end); g.gain.setTargetAtTime(0, end, .1);
    s.connect(g).connect(out);
    near ? s.start(t, offsets[near]) : s.start(t);
    s.stop(end + .8); keep(s, g);
  }
  function click(when, strong) {
    const t = Math.max(when, ctx.currentTime), s = ctx.createOscillator(), g = ctx.createGain();
    s.type = 'triangle'; s.frequency.value = strong ? 1650 : 1100;
    g.gain.setValueAtTime(strong ? .34 : .2, t); g.gain.exponentialRampToValueAtTime(.001, t + .06);
    s.connect(g).connect(out); s.start(t); s.stop(t + .08); keep(s, g);
  }
  for (const ev of ['pointerup', 'click']) addEventListener(ev, () => ctx && ctx.state !== 'running' && wake());
  return { wake, hush: () => ctx && hush(), strike, click, now: () => ctx.currentTime };
})();
