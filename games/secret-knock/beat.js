'use strict';
/* Sound and timing for the rhythm games. The same file sits in tickets-please, secret-knock, drummer-overboard and both-paws.
   Everything runs on the audio clock. A tap is placed on that clock by when the finger landed, not by when the page
   got round to it, and then moved back by the delay of the speaker or headphones. */
const BEAT = (() => {
  const RATE = 44100, TAU = Math.PI * 2, STORE = 'tap-lag';
  let ctx, out, seen = [], live = [], lag = 0;
  try { lag = Math.max(-.1, Math.min(.45, +localStorage.getItem(STORE) || 0)); } catch {}

  async function audio() { // resolves once sound is really running
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -10; squeeze.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = .9; out.connect(squeeze);
    }
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 900))]);
  }

  // currentTime moves in small steps and is never ahead, so the largest recent difference to the page's own clock is the true one.
  function offset() {
    const p = performance.now() / 1000, o = ctx.currentTime - p;
    if (seen.length && o < Math.max(...seen.map(s => s[1])) - .1) seen = []; // the sound was paused in between
    seen.push([p, o]); seen = seen.filter(s => p - s[0] < 2).slice(-150);
    return Math.max(...seen.map(s => s[1]));
  }
  const now = () => ctx ? performance.now() / 1000 + offset() : 0;
  const delay = () => Math.min(.4, ctx.outputLatency || ctx.baseLatency || 0);
  const heard = () => ctx ? now() - delay() - Math.max(0, lag) : 0; // what is coming out of the speaker right now, for the pictures
  function tapped(e) { // when a tap landed, in time with what the player heard
    const p = performance.now(), at = e && Math.abs(p - e.timeStamp) < 1000 ? e.timeStamp : p;
    return at / 1000 + offset() - delay() - lag;
  }

  /* Drums are worked out from falling tones and filtered noise, so there are no sound files.
     tones: [from Hz, to Hz, seconds to fall, loudness, decay]; hiss: [filter, Hz, sharpness, loudness, decay] */
  function filter(a, type, f, q) {
    const w = TAU * f / RATE, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    const [b0, b1, b2] = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return a.map(x => { const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; });
  }
  function drum({ tones = [], hiss = [], attack = .0008, peak = .8 }) {
    let buffer;
    return () => {
      if (buffer) return buffer;
      const n = Math.ceil(Math.max(...[...tones, ...hiss].map(p => p[4])) * 6.5 * RATE), a = new Float32Array(n);
      for (const [from, to, fall, level, decay] of tones) {
        let ph = 0;
        for (let i = 0; i < n; i++) { ph += TAU * (to + (from - to) * Math.exp(-i / (fall * RATE))) / RATE; a[i] += level * Math.sin(ph) * Math.exp(-i / (decay * RATE)); }
      }
      for (const [type, f, q, level, decay] of hiss) filter(new Float32Array(n).map((_, i) => (Math.random() * 2 - 1) * Math.exp(-i / (decay * RATE))), type, f, q).forEach((x, i) => { a[i] += level * x; });
      let top = 0; for (let i = 0; i < n; i++) { a[i] *= Math.min(1, i / (attack * RATE)); top = Math.max(top, Math.abs(a[i])); }
      buffer = new AudioBuffer({ length: n, sampleRate: RATE });
      buffer.copyToChannel(a.map((x, i) => x * peak / top * Math.min(1, (n - i) / 300)), 0);
      return buffer;
    };
  }
  function play(sound, at = 0, level = 1) {
    if (!ctx) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = sound(); g.gain.value = level; src.connect(g).connect(out); src.start(Math.max(at, ctx.currentTime));
    const v = { src, at }; live.push(v); src.onended = () => { live = live.filter(x => x !== v); };
  }
  function tune(notes, at = 0, level = .2) { // [midi, start, length] in seconds: small jingles for a result
    if (!ctx) return;
    for (const [m, t, len] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = Math.max(at, ctx.currentTime) + t;
      o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((m - 69) / 12);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(level, s + .01); g.gain.setTargetAtTime(0, s + len * .5, len * .3);
      o.connect(g).connect(out); o.start(s); o.stop(s + len * 2.5); live.push({ src: o, at: s });
    }
  }
  function hush() { const t = now(); for (const v of live) if (v.at > t) { try { v.src.stop(); } catch {} } live = live.filter(v => v.at <= t); }
  const click = drum({ tones: [[1180, 1180, 1, 1, .012], [2160, 2160, 1, .6, .007], [610, 610, 1, .5, .016]], hiss: [['hp', 1500, .7, .4, .002]], peak: .6 });
  const clickHigh = drum({ tones: [[1750, 1750, 1, 1, .013], [3200, 3200, 1, .6, .007], [910, 910, 1, .5, .016]], hiss: [['hp', 1500, .7, .4, .002]], peak: .7 });

  const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1];
  /* If every tap is off by the same amount, it is the headphones and not the player. */
  function slow(offs) {
    if (offs.length < 6) return false;
    const m = middle(offs);
    return Math.abs(m) > .055 && middle(offs.map(o => Math.abs(o - m))) < .04;
  }

  /* The timing check: tap along with twelve clicks. */
  function check() {
    let box = document.getElementById('timing');
    if (!box) {
      box = document.createElement('dialog'); box.id = 'timing'; box.setAttribute('aria-labelledby', 'timingTitle');
      box.innerHTML = `<h2 id="timingTitle">Check my timing</h2><p id="timingSay" role="status"></p><button id="timingTap">Start</button>
        <div><button id="timingReset">Reset</button><button id="timingClose">Close</button></div>`;
      document.body.append(box);
      const say = t => { document.getElementById('timingSay').textContent = t; }, big = document.getElementById('timingTap');
      let start = 0, taps = [], timer = 0;
      const GAP = .6, COUNT = 12, intro = () => {
        start = 0; big.textContent = 'Start';
        say(`Headphones and speakers play sound a little late. Tap along with twelve clicks, and the game makes up for it.${lag ? ` Set to ${Math.round(lag * 1000)} ms now.` : ''}`);
      };
      const quit = () => { clearTimeout(timer); hush(); start = 0; };
      const done = () => {
        const offs = taps.map(t => (t - start) / GAP).map(x => [Math.floor(x + .3), (x - Math.floor(x + .3)) * GAP]).filter(([n]) => n >= 3 && n < COUNT + 1).map(o => o[1]);
        start = 0; big.textContent = 'Try again';
        if (offs.length < 6) return say('That was too few taps to tell. Tap once with every click.');
        const m = middle(offs);
        if (middle(offs.map(o => Math.abs(o - m))) > .06) return say('Those taps were too uneven to tell. Try once more.');
        lag = Math.max(-.1, Math.min(.45, m)); try { localStorage.setItem(STORE, lag); } catch {}
        say(`Done. Your taps come ${Math.abs(Math.round(m * 1000))} ms ${m < 0 ? 'before' : 'after'} the click, and the rhythm games now allow for that.`);
      };
      const press = async e => {
        if (start) { taps.push(tapped(e) + lag); return; } // measured without the old setting
        await audio(); taps = []; start = now() + .7; big.textContent = 'Tap'; say('Tap with the clicks.');
        for (let i = 0; i < COUNT; i++) play(click, start + i * GAP);
        clearTimeout(timer); timer = setTimeout(() => box.open && start && done(), (.7 + COUNT * GAP + .2) * 1000);
      };
      big.addEventListener('pointerdown', e => { if (e.button <= 0) press(e); });
      big.addEventListener('click', e => { if (e.detail === 0) press(e); });
      document.getElementById('timingReset').onclick = () => { quit(); lag = 0; try { localStorage.removeItem(STORE); } catch {} intro(); };
      document.getElementById('timingClose').onclick = () => box.close();
      box.addEventListener('close', quit); box.intro = intro;
    }
    box.intro(); box.showModal();
  }

  let lock = null; // keeps the phone's screen on during a round
  const awake = async on => { try { if (on) lock ||= await navigator.wakeLock?.request('screen'); else { lock?.release(); lock = null; } } catch {} };
  for (const ev of ['pointerup', 'click']) addEventListener(ev, () => { if (ctx && ctx.state !== 'running') audio(); });
  return { audio, now, heard, tapped, drum, play, tune, hush, click, clickHigh, middle, slow, check, awake };
})();
