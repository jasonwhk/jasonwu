'use strict';
// A small sampled piano: play([midi, ...], gap) stops what was sounding and strikes the notes.
const Piano = (() => {
  const SAMPLES = [42,48,54,60,66,72,78];
  const files = {}, buffers = {}, offsets = {}, ready = [], voices = new Set();
  let ctx, out, latest = 0;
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
  }
  function hush() {
    for (const { s, g } of voices) {
      g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .04);
      try { s.stop(ctx.currentTime + .25); } catch {}
    }
    voices.clear();
  }
  function strike(midi, t, length, level) {
    const g = ctx.createGain(), end = t + length;
    const near = SAMPLES.filter(n => buffers[n]).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0];
    let s;
    if (near) {
      s = ctx.createBufferSource(); s.buffer = buffers[near]; s.playbackRate.value = 2 ** ((midi - near) / 12);
    } else { // recordings not available: a plain tone
      s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); level *= .25;
    }
    g.gain.setValueAtTime(level, t); g.gain.setValueAtTime(level, end); g.gain.setTargetAtTime(0, end, .12);
    s.connect(g).connect(out);
    near ? s.start(t, offsets[near]) : s.start(t);
    s.stop(end + .8);
    const v = { s, g }; voices.add(v);
    s.onended = () => { voices.delete(v); g.disconnect(); };
  }
  async function play(notes, gap = 0) {
    const mine = ++latest;
    wake();
    await Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 4000))]);
    if (mine !== latest) return; // a newer note has replaced this one
    hush();
    const t = ctx.currentTime + .01, level = notes.length > 1 ? .55 : .8;
    notes.forEach((n, i) => strike(n, t + i * (gap || .012), 1.9 + (gap ? (notes.length - i) * gap : 0), level));
  }
  for (const ev of ['pointerup', 'click']) addEventListener(ev, () => ctx && ctx.state !== 'running' && wake());
  document.addEventListener('visibilitychange', () => { if (document.hidden && ctx) { latest++; hush(); } });
  return { play, wake };
})();
