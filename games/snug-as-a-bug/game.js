(() => {
  const E = Engine, A = Art, $ = id => document.getElementById(id), cv = $('view'), c = cv.getContext('2d'), hand = $('hand');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, KEY = 'snug-as-a-bug';
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(), save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
  store.best ||= 0; store.far ||= 0;

  /* the rug is drawn small, one pixel a knot, and then blown up with a pile on top */
  const small = document.createElement('canvas'); small.width = A.RW; small.height = A.RH; const s = small.getContext('2d');
  let g = E.create(0, 1), p = A.look(0), rug = A.rug(0), mode = 'title', from = 0, before = 0, t = 0, clock = 0, K = 4, S = 2, pile = null, bits = [], notes = [], shake = 0, flap = 0, thump = 0, beat = 0, face = 1, open = 1, queued = null;
  const keys = {}; let drag = null;

  function size() {
    const vw = innerWidth, vh = innerHeight, dpr = Math.min(3, devicePixelRatio || 1), top = 44 + (parseFloat(getComputedStyle(document.querySelector('header')).paddingTop) || 0);
    S = Math.min((vw - 6) / A.RW, (vh - top - 6) / A.RH); K = Math.max(2, Math.ceil(S * dpr - .01));
    const w = A.RW * S, h = A.RH * S, y = top + Math.max(0, vh - top - h) * .35; cv.width = A.RW * K; cv.height = A.RH * K; Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: (vw - w) / 2 + 'px', top: y + 'px' });
    const st = document.documentElement.style; st.setProperty('--mid', `${y + h * .46}px`); st.setProperty('--low', `${vh - y - h + 26 * S}px`); st.setProperty('--foot', `${y + h - 14 * S}px`); st.setProperty('--rug', `${w}px`);
    const o = document.createElement('canvas'); o.width = K * 2; o.height = K; const d = o.getContext('2d'), e = Math.max(1, K / 5);
    for (const i of [0, 1]) { d.fillStyle = 'rgba(0,0,0,.2)'; d.fillRect(i * K, K - e, K, e); d.fillStyle = 'rgba(0,0,0,.12)'; d.fillRect(i * K + (i ? 0 : K - e), 0, e, K - e); d.fillStyle = 'rgba(255,255,255,.13)'; d.fillRect(i * K + (i ? e : 0), 0, K - e, e); }
    pile = c.createPattern(o, 'repeat');
    const f = $('floor'); f.width = vw * dpr; f.height = vh * dpr; const q = f.getContext('2d'); q.scale(dpr, dpr); A.floor(q, vw, vh, p); draw();
  }
  function dress() { p = A.look(g.wave); rug = A.rug(g.wave); const st = document.documentElement.style; st.setProperty('--floor', p.floor); st.setProperty('--ink', p.ink); st.setProperty('--edge', p.edge); document.querySelector('meta[name=theme-color]').content = p.floor; size(); }

  /* ---- sound: a plucked string and a frame drum ---- */
  let ac, out, on = store.sound !== false, hiss;
  function wake() { if (!on) return; if (!ac) { const X = window.AudioContext || window.webkitAudioContext; if (!X) return; ac = new X(); out = ac.createGain(); out.gain.value = .5; const l = ac.createDynamicsCompressor(); out.connect(l); l.connect(ac.destination); hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume(); }
  const live = () => on && ac && ac.state === 'running', hz = m => 440 * 2 ** ((m - 69) / 12);
  function tone(a, b, len, type, vol, at = 0) { if (!live()) return; const n = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + len); v.gain.setValueAtTime(0, n); v.gain.linearRampToValueAtTime(vol, n + .005); v.gain.exponentialRampToValueAtTime(.001, n + len); o.connect(v); v.connect(out); o.start(n); o.stop(n + len + .02); }
  function noise(len, vol, cut, type = 'bandpass', at = 0) { if (!live()) return; const n = ac.currentTime + at, b = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); b.buffer = hiss; f.type = type; f.frequency.value = cut; v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(.001, n + len); b.connect(f); f.connect(v); v.connect(out); b.start(n, Math.random() * .5); b.stop(n + len); }
  const pluck = (m, vol = .2, at = 0) => { const f = hz(m); tone(f, f, .5, 'triangle', vol, at); tone(f * 2.003, f * 2, .22, 'sawtooth', vol * .22, at); tone(f * 3, f * 3, .08, 'square', vol * .15, at); };
  const tune = (ms, gap, vol) => ms.forEach((m, i) => m && pluck(m, vol, i * gap)), MODE = [62, 63, 66, 67, 69, 70, 72, 74], drum = hard => { tone(hard ? 110 : 160, hard ? 52 : 90, .2, 'sine', hard ? .55 : .3); noise(.05, hard ? .15 : .1, hard ? 500 : 2200); };

  function heard() {
    for (const e of g.ev) {
      if (e.e === 'shot') { tone(1500, 500, .05, 'triangle', .1); noise(.03, .12, 4000); }
      else if (e.e === 'pop') { thump = (thump + 1) % 8; pluck(MODE[thump] + (e.head ? 12 : 0), .24); fluff(e.x, e.y, e.gold ? p.y : p.m, 12); }
      else if (e.e === 'crack') { tone(900, 500, .06, 'square', .08); fluff(e.x, e.y, p.w, 5); }
      else if (e.e === 'thread') { noise(.05, .16, 1800); fluff(e.x, e.y, p.f, 4); }
      else if (e.e === 'munch') { noise(.06, .2, 900); fluff(e.x, e.y, p.e, 6); }
      else if (e.e === 'sow') tone(300, 420, .05, 'sine', .08);
      else if (e.e === 'points') notes.push({ x: e.x, y: e.y, n: e.n, t: 0 });
      else if (e.e === 'squash') { drum(true); tune([74, 70, 66], .05, .2); fluff(e.x, e.y, p.y, 16); fluff(e.x, e.y, p.w, 8); }
      else if (e.e === 'spider') tune([50, 51, 50, 51], .09, .16);
      else if (e.e === 'beetle') tone(1300, 260, 1.1, 'sine', .12);
      else if (e.e === 'scorpion') tune([75, 74, 70, 69], .08, .14);
      else if (e.e === 'dizzy') tone(500, 1400, .3, 'sawtooth', .07);
      else if (e.e === 'late' || e.e === 'more') tune([57, 58, 57], .1, .2);
      else if (e.e === 'gift') { tune([62, 66, 69, 74], .05, .22); call({ three: 'Three stitches at once', needle: 'Needle: goes through everything', hush: 'Hush: nobody moves' }[e.k]); }
      else if (e.e === 'life') { tune([62, 66, 69, 74, 78], .07, .24); call('One more hoopoe'); }
      else if (e.e === 'ouch') { shake = 1; drum(true); tone(500, 90, .6, 'sawtooth', .16); fluff(e.x, e.y, '#ff8b2c', 26); fluff(e.x, e.y, '#15101f', 12); }
      else if (e.e === 'clear') cleared();
      else if (e.e === 'over') over();
    }
    g.ev = [];
  }
  function fluff(x, y, col, n) { if (bits.length < 220) for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 12 + Math.random() * 46; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, t: 0, life: .35 + Math.random() * .4, w: Math.random() < .4 ? 2 : 1, h: Math.random() < .4 ? 2 : 1, col }); } }
  let mini = null; const call = a => { mini = { a, t: 1.6 }; };

  /* ---- flow: a rug rolls out, is played, and rolls up again ---- */
  const words = (a, b) => { $('say').className = b ? '' : 'mini'; if (!a) { $('say').textContent = ''; return; } const e = document.createElement('b'); e.textContent = a; $('say').replaceChildren(e, b || ''); };
  function label(title, text, go, act, { first = false, rooms = true } = {}) {
    document.body.classList.toggle('first', first); $('title').textContent = title; $('text').textContent = text; $('go').textContent = go; $('go').onclick = () => { wake(); act(); };
    const n = Math.min(4, Math.floor(store.far / 3) + 1); $('rooms').hidden = !rooms || n < 2; $('rooms').innerHTML = ''; if (rooms) from = Math.min(from, (n - 1) * 3);
    ROOMS.slice(0, n).forEach((r, i) => { const b = document.createElement('button'); b.textContent = r; b.setAttribute('aria-pressed', from === i * 3); b.onclick = () => { from = i * 3; [...$('rooms').children].forEach((k, j) => k.setAttribute('aria-pressed', j === i)); if (mode === 'title') { demo(); dress(); } }; $('rooms').append(b); });
    $('best').textContent = store.best ? `Best ${store.best}` : ''; $('tag').hidden = false; $('pause').hidden = true; words(); $('title').focus({ preventScroll: true });
  }
  function demo() { g = E.create(from, 1); g.cells = g.cells.map((r, i) => r.map(f => i > 13 ? f : null)); g.worms = []; g.queue = []; }
  function title() { mode = 'title'; demo(); dress(); label('Snug as a Bug', 'Bugs have moved into the best rugs in the house. ' + (touch ? 'Drag anywhere to fly the hoopoe. She shoots by herself while you do.' : 'Fly the hoopoe with the arrow keys and shoot with Space, or hold the mouse and drag.'), 'Play', play, { first: true }); }
  function play() { before = store.best; g = E.create(from, Date.now() % 1e6 + 1); enter(); }
  function enter() {
    mode = 'intro'; clock = 0; open = still ? 1 : 0; bits = []; notes = []; mini = null; dress(); $('tag').hidden = true; $('pause').hidden = false; hand.focus({ preventScroll: true }); document.body.classList.remove('first');
    noise(.5, .25, 500, 'lowpass'); tune([62, 63, 66, 67, 69], .11, .16); words(g.w.t, `${ROOMS[Math.floor(g.wave / 3) % 4]}, rug ${g.wave + 1}. ${g.w.say}`);
  }
  function cleared() {
    const n = g.wave + 1; if (n > store.far) store.far = n; bank(); save(); drag = null; tune([62, 66, 67, 69, 74], .08, .22); mode = 'done'; clock = 0; words('All clear', `${g.standing} flowers still standing: ${g.standing * 5} points.`);
    queued = () => { const next = () => { E.start(g, n); g.safe = .5; enter(); }; if (n % 12) next(); else { mode = 'won'; label('Not a bug left', `Every rug in the house is clean, for ${g.score} points. The bugs heard there is another house. They are faster now.`, 'Carry on', next, { rooms: false }); } };
  }
  const bank = () => { if (g.score > store.best) { store.best = g.score; save(); } };
  function over() { bank(); mode = 'over'; drag = null; tune([69, 67, 66, 63, 62], .16, .24); label('The bugs stay', `You got to rug ${g.wave + 1}, ${g.w.t}, with ${g.score} points${g.score > before && g.score ? ', your best yet' : ''}.`, 'Play again', () => { from = Math.min(from, Math.floor(store.far / 3) * 3); play(); }); }
  function pause() { if (!['play', 'intro'].includes(mode)) return; const was = mode; mode = 'pause'; drag = null; for (const k in keys) keys[k] = false; label('Paused', touch ? 'Shooting a flower four times unpicks it. Catch the bobbins that golden bugs drop.' : 'Arrow keys fly, Space shoots. Catch the bobbins that golden bugs drop.', 'Carry on', () => { $('tag').hidden = true; $('pause').hidden = false; mode = was; if (was === 'intro') words(g.w.t, g.w.say); hand.focus({ preventScroll: true }); }, { rooms: false }); }
  $('pause').onclick = pause;
  const sound = () => { $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); }; sound();
  $('sound').onclick = () => { on = !on; store.sound = on; save(); sound(); if (on) { wake(); setTimeout(() => tune([62, 66, 69], .08, .22), 60); } };

  /* ---- hands ---- */
  const GAIN = 1.25;
  hand.addEventListener('pointerdown', e => { wake(); e.preventDefault(); hand.focus({ preventScroll: true }); if (drag) return; try { hand.setPointerCapture(e.pointerId); } catch {} drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: g.x, y: g.y }; });
  hand.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; drag.x = Math.max(7, Math.min(E.W - 7, drag.x + (e.clientX - drag.px) / S * GAIN)); drag.y = Math.max(E.ZONE * E.C + 6, Math.min(E.H - 8, drag.y + (e.clientY - drag.py) / S * GAIN)); drag.px = e.clientX; drag.py = e.clientY; });
  const lift = e => { if (drag && drag.id === e.pointerId) drag = null; }; hand.addEventListener('pointerup', lift); hand.addEventListener('pointercancel', lift); hand.addEventListener('contextmenu', e => e.preventDefault());
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f' };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (mode === 'pause') $('go').click(); else pause(); return; } if (!['play', 'intro', 'done'].includes(mode) || !KEYS[e.code] || e.target.closest && e.target.closest('button, a')) return; wake(); keys[KEYS[e.code]] = true; e.preventDefault(); });
  addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; });
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', size);

  function tick() {
    if (mode === 'pause') return; t += E.DT; clock += E.DT; shake = Math.max(0, shake - E.DT * 3);
    if (mode === 'intro') { open = still ? 1 : Math.min(1, clock / .8); if (clock > 2.2) { mode = 'play'; words(); } }
    if (mode === 'done') { if (clock > 1.7) open = still ? 1 : Math.max(0, 1 - (clock - 1.7) / .45); if (clock > 2.2) { words(); const q = queued; queued = null; q(); } }
    if (mode === 'play') {
      const was = g.hurt > 0; E.step(g, { to: drag, dx: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), dy: (keys.d ? 1 : 0) - (keys.u ? 1 : 0), fire: keys.f || !!drag });
      if (was && g.hurt <= 0 && drag) { drag.x = g.x; drag.y = g.y; }
      if (!g.hush && g.hurt <= 0) { const n = g.worms.reduce((a, w) => a + w.segs.length, 0); beat -= E.DT; if (beat <= 0) { flap ^= 1; beat = .2 + Math.min(12, n) * .022; drum(flap); } }
      if (Math.abs(g.lean || 0) > .6) face = Math.sign(g.lean); heard();
    }
    for (const b of bits) { b.t += E.DT; b.x += b.vx * E.DT; b.y += b.vy * E.DT; b.vy += 60 * E.DT; } bits = bits.filter(b => b.t < b.life); for (const n of notes) n.t += E.DT; notes = notes.filter(n => n.t < .8); if (mini && (mini.t -= E.DT) <= 0) mini = null;
  }

  function draw() {
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, A.RW, A.RH); s.drawImage(rug, 0, 0);
    const put = (n, x, y, f, tint) => A.put(s, n, p, x, y, f, tint), step = Math.floor(t * 9) % 2, first = mode === 'title', ended = mode === 'over';
    /* spare birds: crest feathers in the bottom border */
    if (!first) for (let i = 0; i < Math.min(8, g.lives - (g.hurt > 0 ? 0 : 1)); i++) { put('plain_feather', 13 + i * 9, 289); }
    s.save(); s.beginPath(); s.rect(A.FX, A.FY, E.W, E.H); s.clip(); const j = still ? 0 : shake * 3; s.translate(A.FX + Math.round(Math.sin(t * 80) * j), A.FY + Math.round(Math.cos(t * 67) * j));
    g.cells.forEach((row, r) => row.forEach((f, i) => f && put(`q${f.k}_${f.hp}${f.dye ? 'd' : ''}`, i * 12 + 6, r * 12 + 6)));
    if (first) { A.word(s, 'SNUG', 90, 20, 5, p); A.word(s, 'AS A BUG', 90, 65, 3, p); parade(put); }
    for (const w of g.worms) for (let i = w.segs.length - 1; i >= 0; i--) { const a = w.segs[i], q = E.pos(w, a), pose = (Math.floor(t * 8) + a.c + a.r) & 1; if (i) put((a.gold ? 'gold' : a.hp > 1 ? 'shell' : 'body') + pose, q.x, q.y); else { put('head', q.x, q.y - 1); if (a.hp > 1) { s.fillStyle = p.w; s.fillRect(Math.round(q.x) - 5, Math.round(q.y) - 6, 10, 2); } } }
    if (g.scorpion) put('plain_scorpion', g.scorpion.x, g.scorpion.y + (step ? 0 : 1), g.scorpion.dir > 0);
    if (g.beetle) put('beetle', g.beetle.x, g.beetle.y); if (g.spider) put('spider', g.spider.x, g.spider.y + step);
    for (const d of g.drops) { s.fillStyle = p.w; s.fillRect(Math.round(d.x) - 8, Math.round(d.y) - 7, 16, 14); put(d.k, d.x, d.y); }
    for (const b of g.shots) { const x = Math.round(b.x), y = Math.round(b.y); s.fillStyle = p.o; s.fillRect(x - 2, y - 5, 4, 10); s.fillStyle = b.pierce ? '#fff' : p.y; s.fillRect(x - 1, y - 4, 2, 8); if (b.pierce) { s.fillStyle = '#4aa8ff'; s.fillRect(x - 1, y + 2, 2, 10); } }
    if (!first && !ended && g.hurt <= 0 && !(g.safe > 0 && Math.floor(t * 10) % 2)) { put(Math.floor(t * (Math.abs(g.lean || 0) > .4 ? 14 : 6)) % 2 ? 'plain_hoop' : 'plain_hoop2', g.x, g.y, face < 0); if (g.power) { const n = Math.ceil(g.power.t / 8 * 18); s.fillStyle = p.o; s.fillRect(Math.round(g.x) - 10, 260, 20, 4); s.fillStyle = p.y; s.fillRect(Math.round(g.x) - 9, 261, n, 2); } }
    for (const b of bits) { s.fillStyle = b.col; s.fillRect(Math.round(b.x), Math.round(b.y), b.w, b.h); } for (const n of notes) A.number(s, n.n, n.x, Math.max(2, n.y - 6 - n.t * 14), p);
    s.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false;
    const o = 1 - (1 - open) ** 2, h = Math.round(A.RH * o); if (h > 0) { c.drawImage(small, 0, 0, A.RW, h, 0, 0, cv.width, h * K); c.fillStyle = pile; c.fillRect(0, 8 * K, cv.width, Math.max(0, Math.min(h, A.RH - 8) - 8) * K); }
    if (open < 1) { /* the part that is still rolled up shows the back of the rug */ const r = Math.round(6 + 18 * (1 - o)), y = Math.min(A.RH - r, h - (r >> 1)), n = c.createLinearGradient(0, y * K, 0, (y + r) * K); c.fillStyle = p.edge; c.fillRect(0, y * K, cv.width, r * K); n.addColorStop(0, 'rgba(0,0,0,.25)'); n.addColorStop(.35, 'rgba(255,255,255,.35)'); n.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = n; c.fillRect(0, y * K, cv.width, r * K); }
    const sc = first ? '' : String(g.score); if ($('score').textContent !== sc) $('score').textContent = sc;
    if (mode === 'play') { const k = mini ? mini.a : ''; if (($('say').firstChild ? $('say').firstChild.textContent : '') !== k) mini ? words(mini.a) : words(); }
  }
  /* The first screen: one crawler going round and round the name. */
  function parade(put) { const at = d => { const w = 164, h = 92, n = 2 * (w + h); d = ((d % n) + n) % n; return d < w ? [8 + d, 6] : d < w + h ? [172, 6 + d - w] : d < 2 * w + h ? [172 - (d - w - h), 98] : [8, 98 - (d - 2 * w - h)]; }; const u = still ? 90 : t * 26; for (let i = 13; i >= 0; i--) { const [x, y] = at(u - i * 12); put(i ? (i === 7 ? 'gold' : 'body') + ((Math.floor(t * 8) + i) & 1) : 'head', x, y); } }

  let last = 0, acc = 0; function frame(n) { acc = Math.min(.1, acc + (n - last) / 1000); last = n; while (acc >= E.DT) { tick(); acc -= E.DT; } draw(); requestAnimationFrame(frame); }
  title(); if (/[?&]test/.test(location.search)) window.game = { get g() { return g; }, get mode() { return mode; }, tick, draw, cleared, size, store }; else requestAnimationFrame(n => { last = n; frame(n); });
})();
