'use strict';
// Spoken words and lines, chewing noises, and the "Copy me" microphone. Nothing recorded leaves the page.
const Sound = (() => {
  let ctx, turn = 0, playing = [], stream, tap, source;
  const store = {};
  const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} };
  function wake() {
    if (!ctx) { session('playback'); ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  // All clips come in one file, so every word is ready at once after the first tap.
  let all;
  const load = name => (all ||= fetch('voice.mp3').then(r => { if (!r.ok) throw new Error('voice'); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(() => all = null))
    .then(b => {
      if (!b || !CLIPS[name]) return null; if (store[name]) return store[name];
      const [t, long] = CLIPS[name], from = Math.max(0, Math.round((t - .03) * b.sampleRate)), clip = b.getChannelData(0).subarray(from, Math.round((t + long + .08) * b.sampleRate));
      const out = ctx.createBuffer(1, clip.length, b.sampleRate); out.getChannelData(0).set(clip); return store[name] = out;
    });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function hush() { turn++; playing.forEach(s => { try { s.stop(); } catch {} }); playing = []; }
  function play(buffer, loud = 1) {
    return new Promise(done => {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; g.gain.value = loud; s.connect(g).connect(ctx.destination);
      playing.push(s); const end = () => { playing = playing.filter(p => p !== s); done(); };
      s.onended = end; setTimeout(end, buffer.duration * 1000 + 400); s.start();
    });
  }
  // Says a list of clips (numbers are pauses in ms). Resolves to false when something else took over.
  async function say(list, onTalk = () => {}) {
    wake(); hush(); const mine = turn;
    for (const n of list) {
      if (typeof n === 'number') { await wait(n); if (mine !== turn) return false; continue; }
      const b = await load(n); if (mine !== turn) return false;
      if (b) { onTalk(true, n); await play(b); if (mine !== turn) return false; onTalk(false, n); }
    }
    return true;
  }
  function munch() {
    wake(); const t0 = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const n = ctx.sampleRate * .09 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / n) ** 2;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 900 + 300 * (i % 2); f.Q.value = .8; g.gain.value = .5; s.buffer = b; s.connect(f).connect(g).connect(ctx.destination); s.start(t0 + i * .17);
    }
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(260, t0 + .8); o.frequency.exponentialRampToValueAtTime(90, t0 + .98);
    g.gain.setValueAtTime(0, t0 + .79); g.gain.linearRampToValueAtTime(.4, t0 + .82); g.gain.linearRampToValueAtTime(0, t0 + 1); o.connect(g).connect(ctx.destination); o.start(t0 + .79); o.stop(t0 + 1.02);
  }
  async function micOn() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
    wake(); session('play-and-record');
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { session('playback'); throw e; }
    wake(); source = ctx.createMediaStreamSource(stream);
  }
  function micOff() { if (!stream) return; stream.getTracks().forEach(t => t.stop()); source.disconnect(); if (tap) { tap.onaudioprocess = null; tap = null; } stream = null; session('playback'); }
  // Waits for one spoken word and returns it as a sound buffer, or null when nobody spoke.
  function listen() {
    const mine = turn, rate = ctx.sampleRate, parts = []; let floor = 1, spoken = -1, last = 0, n = 0;
    return new Promise(done => {
      tap = ctx.createScriptProcessor(1024, 1, 1); const node = tap, block = 1024 / rate;
      const finish = ok => {
        node.onaudioprocess = null; try { source.disconnect(node); } catch {} node.disconnect(); clearInterval(watch);
        if (!ok) return done(null);
        const from = Math.max(0, spoken - Math.round(.25 / block)), to = Math.min(parts.length, last + Math.round(.3 / block)), b = ctx.createBuffer(1, (to - from) * 1024, rate), d = b.getChannelData(0);
        for (let i = from; i < to; i++) d.set(parts[i], (i - from) * 1024);
        let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); const gain = Math.min(12, .85 / (top || 1)); for (let i = 0; i < d.length; i++) d[i] *= gain;
        done(b);
      };
      const watch = setInterval(() => { if (mine !== turn || !stream) finish(false); }, 100);
      node.onaudioprocess = e => {
        const d = new Float32Array(e.inputBuffer.getChannelData(0)); parts.push(d); let s = 0; for (const v of d) s += v * v; const loud = Math.sqrt(s / 1024);
        if (loud > 0) floor = Math.min(floor, loud);
        if (loud > Math.max(.01, floor * 4)) { if (spoken < 0) spoken = n; last = n; }
        n++;
        if (spoken >= 0 && ((n - last) * block > .7 || (n - spoken) * block > 4)) finish(true); else if (spoken < 0 && n * block > 9) finish(false);
      };
      source.connect(node); node.connect(ctx.destination);
    });
  }
  return { say, hush, munch, micOn, micOff, listen, play, wake, wait, get mic() { return !!stream; }, get turn() { return turn; } };
})();
