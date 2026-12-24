'use strict';
// Listens to the microphone and tells how high the voice is, as a (fractional) MIDI note number.
const Voice = (() => {
  let stream, node, analyser, buf, small, floor = .006;
  async function start(ctx) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {}
    // Phone-call clean-up would mistake a steady hum for background noise and remove it.
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    node = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser(); analyser.fftSize = 4096; node.connect(analyser);
    buf = new Float32Array(4096);
  }
  function stop() {
    if (!stream) return;
    stream.getTracks().forEach(t => t.stop()); node.disconnect(); stream = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  }
  /* Finds the shortest shift at which the wave matches itself (McLeod's method). */
  function find(data, rate) {
    const step = Math.max(1, Math.round(rate / 15000)), r = rate / step, n = Math.min(1100, Math.floor(data.length / step)), from = data.length - n * step;
    if (!small || small.length !== n) small = new Float32Array(n);
    let mean = 0, sum = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < step; k++) s += data[from + i * step + k]; small[i] = s / step; mean += small[i]; }
    mean /= n; for (let i = 0; i < n; i++) { small[i] -= mean; sum += small[i] * small[i]; }
    const loud = Math.sqrt(sum / n); if (loud < floor) return { loud, midi: null };
    const lo = Math.floor(r / 1000), hi = Math.min(n >> 1, Math.ceil(r / 68)), like = new Float32Array(hi + 2);
    for (let lag = lo - 1; lag <= hi + 1; lag++) { let a = 0, m = 0; for (let i = 0; i < n - lag; i++) { const x = small[i], y = small[i + lag]; a += x * y; m += x * x + y * y; } like[lag] = 2 * a / (m || 1); }
    const peaks = []; let top = 0, lag = lo; while (lag < hi && like[lag] > 0) lag++; // leave the peak at zero shift
    if (lag >= hi) lag = lo;
    for (; lag <= hi; lag++) if (like[lag] > like[lag - 1] && like[lag] >= like[lag + 1] && like[lag] > 0) { peaks.push(lag); top = Math.max(top, like[lag]); }
    if (top < .8) return { loud, midi: null };
    const p = peaks.find(l => like[l] >= top * .86), a = like[p - 1], b = like[p], c = like[p + 1], at = p + (a - c) / (2 * (a - 2 * b + c) || 1);
    return { loud, midi: 69 + 12 * Math.log2(r / at / 440), sure: b };
  }
  function read() { if (!stream) return { loud: 0, midi: null }; analyser.getFloatTimeDomainData(buf); return find(buf, analyser.context.sampleRate); }
  return { start, stop, read, find, get on() { return !!stream; }, set floor(v) { floor = Math.max(.004, v); } };
})();
