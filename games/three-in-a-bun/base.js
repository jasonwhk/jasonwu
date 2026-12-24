'use strict';
// Shared by the four piano games: sound, note names, a piano keyboard and the menu, game and result pages.
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const rnd = n => Math.floor(Math.random() * n);
const any = list => list[rnd(list.length)];
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Note names. A letter is 0 to 6 for C to B, a pc is 0 to 11 ---------- */
const LETTERS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11];
const spell = (letter, pc) => { const d = mod(pc - NATURAL[mod(letter, 7)] + 6, 12) - 6; return LETTERS[mod(letter, 7)] + (d > 0 ? '♯' : '♭').repeat(Math.abs(d)); };
const parse = name => ({ letter: LETTERS.indexOf(name[0]), pc: mod(NATURAL[LETTERS.indexOf(name[0])] + (name.match(/♯/g) || []).length - (name.match(/♭/g) || []).length, 12) });
const isBlack = m => [1,3,6,8,10].includes(mod(m, 12));

/* ---------- Sound ---------- */
const Sound = (() => {
  const banks = {}, ready = [], voices = new Set();
  let ctx, out;
  function bank(name, notes) { // recordings called <name>/<midi>.mp3
    const b = banks[name] = { notes, files: {}, buffers: {}, offsets: {} };
    for (const n of notes) b.files[n] = fetch(`${name}/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null);
  }
  function wake() { // must first run inside a tap
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4;
      const vol = ctx.createGain(); vol.gain.value = 1.5;
      out.connect(vol).connect(ctx.destination);
      for (const b of Object.values(banks)) for (const n of b.notes)
        ready.push(b.files[n].then(d => d && new Promise((ok, no) => ctx.decodeAudioData(d, ok, no))).then(buf => {
          if (!buf) return;
          const d = buf.getChannelData(0); let i = 0;
          while (i < 6000 && Math.abs(d[i]) < .004) i++; // skip the silence MP3 adds in front
          b.offsets[n] = i / buf.sampleRate; b.buffers[n] = buf;
        }).catch(() => {}));
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  const loaded = () => Promise.race([Promise.all(ready), wait(4000)]);
  function hush() {
    if (!ctx) return;
    for (const { s, g } of voices) {
      g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .04);
      try { s.stop(ctx.currentTime + .25); } catch {}
    }
    voices.clear();
  }
  function note(midi, { after = 0, length = 1.6, level = .8, from = 'piano' } = {}) {
    if (!ctx) return;
    const b = banks[from], t = ctx.currentTime + .005 + after, end = t + length, g = ctx.createGain();
    const near = b.notes.filter(n => b.buffers[n]).sort((x, y) => Math.abs(x - midi) - Math.abs(y - midi))[0];
    let s;
    if (near) { s = ctx.createBufferSource(); s.buffer = b.buffers[near]; s.playbackRate.value = 2 ** ((midi - near) / 12); }
    else { s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); level *= .25; } // recordings missing: a plain tone
    g.gain.setValueAtTime(level, t); g.gain.setValueAtTime(level, end); g.gain.setTargetAtTime(0, end, .1);
    s.connect(g).connect(out);
    near ? s.start(t, b.offsets[near]) : s.start(t);
    s.stop(end + .7);
    const v = { s, g }; voices.add(v);
    s.onended = () => { voices.delete(v); g.disconnect(); };
  }
  const chord = (notes, o = {}) => notes.forEach((n, i) => note(n, { level: .5, ...o, after: (o.after || 0) + i * (o.roll || .012) }));
  for (const ev of ['pointerup', 'click', 'keydown']) addEventListener(ev, () => ctx && ctx.state !== 'running' && wake());
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  return { bank, wake, loaded, hush, note, chord };
})();
// Close position of a chord (given as pcs) whose middle lies nearest to `centre`.
function voicing(pcs, centre) {
  const s = [...pcs].sort((a, b) => a - b), n = s.length; let best, off = Infinity;
  for (let i = 0; i < n; i++) for (const o of [36, 48, 60, 72]) {
    const v = s.map((_, k) => s[(i + k) % n] + o + (i + k >= n ? 12 : 0)), d = Math.abs(v.reduce((a, b) => a + b) / n - centre);
    if (d < off) { off = d; best = v; }
  }
  return best;
}

/* ---------- Piano keyboard in an <svg>, also played with the letter keys ---------- */
function Keyboard(svg, onplay) {
  let lo = 60, hi = 72, opts = {};
  const marks = new Map();
  const whites = () => { const w = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) w.push(m); return w; };
  function draw() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const ws = whites(), k = W / ws.length, bw = Math.min(k * .62, 46), bh = H * .6;
    const live = m => !opts.live || opts.live.includes(m), cls = m => `${marks.get(m) || ''}${live(m) ? '' : ' off'}`;
    const label = m => opts.names?.[m] || '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = ws.map((m, i) => `<g data-m="${m}"><rect class="w ${cls(m)}" x="${(i * k + 1).toFixed(1)}" y="-8" width="${(k - 2).toFixed(1)}" height="${H + 4}" rx="7"/><text x="${(i * k + k / 2).toFixed(1)}" y="${H - 16}">${label(m)}</text></g>`).join('')
      + ws.map((m, i) => m + 1 <= hi && isBlack(m + 1) ? `<g data-m="${m + 1}"><rect class="k ${cls(m + 1)}" x="${((i + 1) * k - bw / 2).toFixed(1)}" y="-8" width="${bw.toFixed(1)}" height="${(bh + 8).toFixed(1)}" rx="6"/><text class="onk" x="${((i + 1) * k).toFixed(1)}" y="${(bh - 12).toFixed(1)}">${label(m + 1)}</text></g>` : '').join('');
  }
  function press(m) { if (!opts.live || opts.live.includes(m)) onplay(m); }
  svg.addEventListener('pointerdown', e => { const g = e.target.closest('[data-m]'); if (!g) return; e.preventDefault(); Sound.wake(); press(+g.dataset.m); });
  for (const ev of ['touchstart', 'contextmenu']) svg.addEventListener(ev, e => e.preventDefault(), { passive: false });
  const HOME = 'asdfghjkl;\'', UPPER = 'wertyuiop['; // the upper row holds the black keys between two home row keys
  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !svg.clientWidth) return;
    const ws = whites(), key = e.key.toLowerCase(), i = HOME.indexOf(key), j = UPPER.indexOf(key);
    if (i >= 0 && ws[i]) press(ws[i]); else if (j >= 0 && ws[j] && ws[j] + 1 <= hi && isBlack(ws[j] + 1)) press(ws[j] + 1);
  });
  const watch = new ResizeObserver(draw); watch.observe(svg);
  return {
    set(a, b, o = {}) { lo = a; hi = b; opts = o; marks.clear(); draw(); },
    mark(m, c, ms) { c ? marks.set(m, c) : marks.delete(m); draw(); if (ms) setTimeout(() => { if (marks.get(m) === c) { marks.delete(m); draw(); } }, ms); },
    clear() { marks.clear(); draw(); },
  };
}

/* ---------- Menu, game and result pages ---------- */
// levels: [{ id, name, about }]. start(level) begins a game, stop() ends it, star(on) draws one star.
function Pages({ store, levels, word = 'levels', start, stop, star }) {
  let S = { stars: {}, best: {} }, now;
  try { S = { ...S, ...JSON.parse(localStorage.getItem(store) || '{}') }; } catch {}
  const save = () => { try { localStorage.setItem(store, JSON.stringify(S)); } catch {} };
  const stars = n => [1,2,3].map(i => star(i <= n)).join('');
  function show(id) {
    for (const p of ['menu', 'game', 'result']) $(p).hidden = p !== id;
    document.body.className = id === 'game' ? 'playing' : '';
    $('leave').hidden = id === 'menu'; $('out').hidden = id !== 'menu' || self !== top;
    $('where').textContent = id === 'menu' ? '' : now.name;
    scrollTo(0, 0);
  }
  function menu() {
    stop(); Sound.hush();
    const next = levels.find(l => !S.stars[l.id]);
    $('levels').innerHTML = levels.map(l => `<li><button data-id="${l.id}" class="${l === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span><span class="got" role="img" aria-label="${S.stars[l.id] || 0} of 3 stars">${stars(S.stars[l.id] || 0)}</span></button></li>`).join('');
    show('menu');
  }
  function open(level) { stop(); Sound.hush(); Sound.wake(); now = level; show('game'); start(level); }
  function finish({ got, title, tell }) {
    stop();
    S.stars[now.id] = Math.max(got, S.stars[now.id] || 0); save();
    const next = levels[levels.indexOf(now) + 1];
    $('stars').innerHTML = stars(got); $('score').textContent = title; $('tell').textContent = tell;
    $('then').innerHTML = (next && got ? `<button class="go" data-id="${next.id}">Next: ${next.name}</button>` : '')
      + `<button class="${next && got ? '' : 'go'}" data-id="${now.id}">Play again</button><button data-id="">All ${word}</button>`;
    show('result'); $('score').focus({ preventScroll: true });
  }
  for (const box of ['levels', 'then']) $(box).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const l = levels.find(l => l.id === b.dataset.id); l ? open(l) : menu();
  });
  $('leave').textContent = `All ${word}`;
  $('leave').addEventListener('click', menu);
  return { menu, open, finish, best: S.best, save };
}
function dots(done, total) { // done: 'ok' or 'slip' for each finished question
  $('marks').innerHTML = Array.from({ length: total }, (_, i) => `<li class="${done[i] || (i === done.length ? 'now' : '')}"></li>`).join('');
}
