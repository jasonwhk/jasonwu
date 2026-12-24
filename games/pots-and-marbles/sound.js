'use strict';
// Recorded notes, pitched to fit. Sound.load({name: [midi, ...]}), then Sound.play(name, midi, {at, len, level, pan}).
const Sound = (() => {
  const files = {}, bank = {}, voices = new Set();
  let ctx, out, ready = Promise.resolve();
  function load(list) {
    for (const [name, notes] of Object.entries(list)) {
      bank[name] = {};
      for (const n of notes) files[name + '-' + n] = fetch(`sounds/${name}-${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
    }
  }
  function wake() { // must first run inside a tap
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -12; squeeze.ratio.value = 5; squeeze.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = 1; out.connect(squeeze);
      ready = Promise.all(Object.entries(files).map(async ([key, file]) => {
        const data = await file; if (!data) return;
        const b = await new Promise(ok => ctx.decodeAudioData(data, ok, () => ok(null))); if (!b) return;
        const d = b.getChannelData(0); let i = 0; while (i < 6000 && Math.abs(d[i]) < .004) i++; // skip the silence MP3 adds in front
        const [name, n] = key.split('-'); bank[name][n] = { b, skip: i / b.sampleRate };
      }));
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return Promise.race([ready, new Promise(r => setTimeout(r, 5000))]);
  }
  function play(name, midi, { at = 0, len = 9, level = .7, pan = 0 } = {}) {
    if (!ctx) return;
    const t = Math.max(ctx.currentTime, at || 0), g = ctx.createGain(), have = Object.keys(bank[name] || {});
    const near = have.length ? have.reduce((a, b) => Math.abs(b - midi) < Math.abs(a - midi) ? b : a) : null;
    let src, end = t + len;
    if (near) {
      const { b, skip } = bank[name][near]; src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = 2 ** ((midi - near) / 12);
      src.connect(g); src.start(t, skip); end = Math.min(end, t + (b.duration - skip) / src.playbackRate.value);
    } else { // recordings not available: a plain tone
      src = ctx.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((midi - 69) / 12); level *= .3; end = t + Math.min(len, .8); src.connect(g); src.start(t);
    }
    g.gain.setValueAtTime(level, t); g.gain.setTargetAtTime(0, end, .07); src.stop(end + .5);
    let last = g; if (pan && ctx.createStereoPanner) { last = ctx.createStereoPanner(); last.pan.value = pan; g.connect(last); }
    last.connect(out); const v = { src, g }; voices.add(v); src.onended = () => { voices.delete(v); last.disconnect(); };
  }
  function hush() { if (ctx) for (const { src, g } of voices) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, .05); try { src.stop(ctx.currentTime + .3); } catch {} } }
  for (const ev of ['pointerup', 'click', 'keydown']) addEventListener(ev, () => ctx && ctx.state !== 'running' && wake());
  return { load, wake, play, hush, get ctx() { return ctx; }, get out() { return out; }, get now() { return ctx ? ctx.currentTime : 0; } };
})();
