(() => {
  const E = Engine, $ = id => document.getElementById(id), cv = $('view'), c = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const store = (() => { try { return JSON.parse(localStorage.getItem('keep-off-the-grass')) || {}; } catch { return {}; } })();
  const save = () => { try { localStorage.setItem('keep-off-the-grass', JSON.stringify(store)); } catch {} };
  store.best ||= 0; store.far ||= 0;

  let g = E.create(0, 1), mode = 'title', from = 0, before = 0, t = 0, intro = 0, S = 1, ox = 0, oy = 0, dpr = 1, vw = 0, vh = 0, back = null, folk = {}, bushes = [], bits = [], notes = [], face = 1, roll = 0, kick = 0, shake = 0, clouds = 0;
  const keys = {}; let drag = null;

  /* ---- size ---- */
  function size() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const inset = parseFloat(getComputedStyle(document.querySelector('header')).paddingTop) || 0, top = 40 + inset;
    S = Math.min(vw / 360, (vh - top) / 556); const spare = vh - top - 556 * S; oy = top + spare * .45; ox = (vw - 360 * S) / 2;
    const st = document.documentElement.style; st.setProperty('--say', `${oy + 308 * S}px`);
    const low = vh - (oy + (470 - 58) * S); st.setProperty('--sign', `${low}px`); st.setProperty('--post', `${64 * S}px`);
    document.body.classList.toggle('wide', ox > 130);
    folk = {}; for (const k of 'hrcpd') for (const f of [0, 1]) for (const o of k === 'p' ? [1, 2] : [1]) folk[k + f + o] = sprite(38, 40, d => Art.FOLK[k](d, f, o === 2));
    scenery(); draw();
  }
  function sprite(w, h, f) { const o = document.createElement('canvas'), k = S * dpr; o.width = Math.ceil(w * k); o.height = Math.ceil(h * k); const d = o.getContext('2d'); d.scale(k, k); d.translate(w / 2, h / 2); d.lineJoin = d.lineCap = 'round'; f(d); return { o, w, h }; }
  const put = (s, x, y) => c.drawImage(s.o, x - s.w / 2, y - s.h / 2, s.o.width / (S * dpr), s.o.height / (S * dpr));
  function scenery() {
    back = document.createElement('canvas'); back.width = cv.width; back.height = cv.height; const d = back.getContext('2d'); d.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr); d.lineJoin = d.lineCap = 'round';
    Art.scene(d, g.wave, -ox / S, (vw - ox) / S, -oy / S, (vh - oy) / S); bushes = [];
    const p = Art.look(g.wave); document.documentElement.style.setProperty('--sky', p.sky); document.body.classList.toggle('night', !!p.night); document.querySelector('meta[name=theme-color]').content = p.sky;
  }

  /* ---- sound: a small seaside band ---- */
  let ac, out, on = store.sound !== false;
  function wake() { if (!on) return; if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = .5; const l = ac.createDynamicsCompressor(); out.connect(l); l.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); }
  function tone(f0, f1, len, type, vol, at = 0, cut = 0) { if (!on || !ac || ac.state !== 'running') return; const n = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + len); a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(vol, n + .008); a.gain.exponentialRampToValueAtTime(.001, n + len); let e = o; if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); e = f; } e.connect(a); a.connect(out); o.start(n); o.stop(n + len + .02); }
  let hiss; function noise(len, vol, cut, type = 'bandpass', at = 0) { if (!on || !ac || ac.state !== 'running') return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = hiss; f.type = type; f.frequency.value = cut; a.gain.setValueAtTime(vol, n); a.gain.exponentialRampToValueAtTime(.001, n + len); s.connect(f); f.connect(a); a.connect(out); s.start(n, Math.random() * .5); s.stop(n + len); }
  const hz = m => 440 * 2 ** ((m - 69) / 12), BASS = [36, 43, 36, 43, 41, 36, 38, 43], tuba = n => { const f = hz(BASS[n % 8]); tone(f, f * .985, .24, 'sawtooth', .34, 0, 420); tone(f * 2, f * 1.98, .16, 'triangle', .2); };
  const tune = (ms, gap, type = 'square', vol = .09) => ms.forEach((m, i) => m && tone(hz(m), hz(m), gap * 1.5, type, vol, i * gap, 2600));

  /* ---- what happens on screen when something happens in the rules ---- */
  let combo = 0, band = 0;
  function heard() {
    for (const e of g.ev) {
      if (e.e === 'march') { if (e.sq === 0 || !g.squads.length || !g.folk.some(a => a.sq === 0)) tuba(e.n); }
      else if (e.e === 'shot') { kick = 1; tone(190, 70, .11, 'square', .16, 0, 900); noise(.07, .25, 700); puff(e.x, 422, '#fff', 3); }
      else if (e.e === 'pop') { burst(e.x, e.y, Art.HUE[e.k]); combo = (combo + 1) % 5; tone(420 + combo * 60, 980 + combo * 90, .1, 'square', .1, 0, 3000); noise(.09, .3, 1500); }
      else if (e.e === 'parasol') { burst(e.x, e.y - 6, '#fff', '#e8352e'); noise(.14, .35, 2600); tone(700, 260, .12, 'triangle', .2); }
      else if (e.e === 'points') notes.push({ x: e.x, y: e.y, n: e.n, t: 0 });
      else if (e.e === 'leaf') { puff(e.x, e.y, Art.look(g.wave).leaf2, 4); noise(.06, .16, 3200); }
      else if (e.e === 'clash') { puff(e.x, e.y, '#fff', 6); noise(.08, .3, 2000); }
      else if (e.e === 'land') puff(e.x, e.y, Art.look(g.wave).lawn2, 3);
      else if (e.e === 'dive') tone(900, 240, .7, 'sine', .14);
      else if (e.e === 'splash') { puff(e.x, e.y, Art.look(g.wave).lawn2, 9); noise(.16, .3, 500); }
      else if (e.e === 'bus') tune([79, 76, 79, 76, 79, 76], .16, 'triangle', .1);
      else if (e.e === 'saucer') { burst(e.x, e.y, '#ff5fa2'); burst(e.x, e.y, '#ffe04d'); tone(1200, 200, .4, 'sawtooth', .14, 0, 2200); }
      else if (e.e === 'gift') { tune([72, 76, 79, 84], .07); notes.push({ x: e.x, y: 410, n: { chips: 'Chips!', feed: 'Hedge food!', tea: 'Tea!' }[e.k], t: 0 }); }
      else if (e.e === 'life') { tune([72, 79, 84, 88], .09); notes.push({ x: g.x, y: 396, n: 'Extra tea!', t: -.3 }); }
      else if (e.e === 'dent' || e.e === 'clunk') { puff(e.x, e.y + 8, '#bdf1ff', 5); tone(e.e === 'dent' ? 320 : 150, 110, .12, 'square', .14, 0, 1400); noise(.08, .25, 3000); if (g.coach) g.coach.flash = 1; }
      else if (e.e === 'coach') { for (let i = -4; i <= 4; i++) burst(e.x + i * 24, e.y + (i % 2) * 10, ['#ff5fa2', '#ffe04d', '#bdf1ff'][Math.abs(i) % 3]); shake = 1; noise(.7, .6, 300, 'lowpass'); tone(300, 40, .8, 'sawtooth', .3, 0, 700); }
      else if (e.e === 'ouch') { burst(e.x, 440, '#e8352e'); puff(e.x, 440, '#4a3a63', 12); shake = 1; noise(.4, .5, 400, 'lowpass'); tone(260, 60, .6, 'sawtooth', .22, 0, 900); }
      else if (e.e === 'last') tune([67, 72, 76, 79, 76, 79, 84], .1);
      else if (e.e === 'clear') return cleared();
      else if (e.e === 'over') return over();
    }
    g.ev = [];
  }
  function puff(x, y, col, n) { if (bits.length > 260) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 20 + Math.random() * 60; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, life: .3 + Math.random() * .25, r: 1.6 + Math.random() * 2, col }); } }
  function burst(x, y, col, col2) { if (bits.length > 260) return; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.3 + Math.random(), v = 60 + Math.random() * 90; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: .5 + Math.random() * .35, k: i < 2 ? i : 2, a, va: Math.random() * 14 - 7, col: i % 2 && col2 || col }); } }

  /* ---- flow ---- */
  function sign(title, text, go, act, { places = true, small = true } = {}) {
    $('title').textContent = title; $('title').className = small ? 'small' : ''; $('text').textContent = text; $('go').textContent = go; $('go').onclick = () => { wake(); act(); };
    const n = Math.min(2, Math.floor(store.far / 4)); $('places').hidden = !places || !n; $('places').innerHTML = ''; if (places) from = Math.min(from, n * 4);
    PLACES.slice(0, n + 1).forEach((p, i) => { const b = document.createElement('button'); b.textContent = p; b.setAttribute('aria-pressed', from === i * 4); b.onclick = () => { from = i * 4; [...$('places').children].forEach((k, j) => k.setAttribute('aria-pressed', j === i)); if (mode === 'title') { g = E.create(from, 1); scenery(); } }; $('places').append(b); });
    $('places').style.gridTemplateColumns = `repeat(${n + 1}, 1fr)`; $('best').textContent = store.best ? `Best ${store.best}` : ''; $('sign').hidden = false; $('pause').hidden = true; $('say').textContent = ''; $('title').focus({ preventScroll: true });
  }
  function title() { mode = 'title'; sign('Keep Off the Grass', 'Alien tourists want to sunbathe on Mrs Moss’s lawn. ' + (touch ? 'Drag your thumb to drive her mower. She fires potatoes by herself.' : 'Drive her mower with the arrow keys and fire potatoes with Space, or drag with the mouse.'), 'Play', play, { small: false }); }
  function play() { before = store.best; g = E.create(from, Date.now() % 1e6 + 1); enter(); }
  function enter() {
    mode = 'intro'; intro = 0; bits = []; notes = []; roll = 0; scenery(); $('sign').hidden = true; $('pause').hidden = false; if (document.activeElement !== cv) cv.focus({ preventScroll: true });
    const w = g.w, b = document.createElement('b'), p = g.wave % 4 ? '' : `${PLACES[Math.floor(g.wave / 4) % 3]}${g.wave > 11 ? ', night shift' : ''}. `; b.textContent = w.t; $('say').replaceChildren(b, `${p}Wave ${g.wave + 1}. ${w.say}`);
  }
  function cleared() {
    g.ev = []; const n = g.wave + 1; if (n > store.far) { store.far = n; save(); }
    const next = () => { E.start(g, n); g.safe = 1; enter(); }; bank();
    if (n % 12) next(); else { mode = 'won'; sign('The lawn is safe', `Mrs Moss puts the kettle on. You have ${g.score} points, and the ${n > 12 ? 'next' : 'night'} shift is already on its way. It is faster.`, 'Carry on', next, { places: false }); }
  }
  const bank = () => { if (g.score > store.best) { store.best = g.score; save(); } };
  function over() {
    g.ev = []; bank(); mode = 'over'; tune([67, 66, 65, 64, 0, 52], .2, 'triangle', .22);
    const best = g.score > before && g.score > 0; sign(g.invaded ? 'They’re on the grass' : 'Mrs Moss needs a lie-down', `You got to wave ${g.wave + 1} with ${g.score} points${best ? ', your best yet' : ''}.`, 'Play again', play);
  }
  function pause() { if (mode !== 'play' && mode !== 'intro') return; const was = mode; mode = 'pause'; drag = null; for (const k in keys) keys[k] = false; const words = $('say').innerHTML; sign('Tea break', touch ? 'Mrs Moss holds fire under her own hedges. Tap with a second finger to shoot through them.' : 'Arrow keys drive, Space fires. Presents from the saucer are worth catching.', 'Carry on', () => { $('sign').hidden = true; $('pause').hidden = false; $('say').innerHTML = words; mode = was; cv.focus({ preventScroll: true }); }, { places: false }); }
  $('pause').onclick = pause;
  $('sound').onclick = () => { on = !on; store.sound = on; save(); label(); if (on) { wake(); setTimeout(() => tune([72, 76, 79], .08), 60); } };
  const label = () => { $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); }; label();

  /* ---- hands ---- */
  const at = e => (e.clientX - ox) / S, second = new Set();
  cv.addEventListener('pointerdown', e => { wake(); e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch {} if (drag) second.add(e.pointerId); else drag = { id: e.pointerId, from: at(e), x: g.x, to: g.x }; });
  cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; drag.to = drag.x + (at(e) - drag.from) * 1.2; if (drag.to < 20 || drag.to > 340) { drag.to = Math.max(20, Math.min(340, drag.to)); drag.x = drag.to; drag.from = at(e); } });
  const lift = e => { second.delete(e.pointerId); if (drag && drag.id === e.pointerId) drag = null; }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'f', ArrowUp: 'f', KeyW: 'f' };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (mode === 'pause') $('go').click(); else pause(); return; } if (mode !== 'play' && mode !== 'intro') return; if (KEY[e.code] && !(e.target.closest && e.target.closest('button, a'))) { wake(); keys[KEY[e.code]] = true; e.preventDefault(); } });
  addEventListener('keyup', e => { if (KEY[e.code]) keys[KEY[e.code]] = false; });
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('resize', size);

  /* ---- one tick ---- */
  function tick() {
    t += E.DT; kick = Math.max(0, kick - E.DT * 7); shake = Math.max(0, shake - E.DT * 2.5);
    if (mode === 'intro') { intro += E.DT; if (intro > (g.wave ? 1.9 : 2.3)) { mode = 'play'; $('say').textContent = ''; } }
    if (mode === 'play') {
      E.step(g, { target: drag ? drag.to : null, dir: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), fire: keys.f || second.size > 0, auto: !!drag });
      if (g.coach && g.hurt <= 0 && (band -= E.DT) <= 0) { const l = g.coach.win.filter(h => h > 0).length; band = .22 + l * .035; tuba(Math.floor(t * 100) % 8); }
      if (g.coach) g.coach.flash = Math.max(0, g.coach.flash - E.DT * 6);
      roll += g.vx || 0; if (Math.abs(g.vx) > .4) face = Math.sign(g.vx); heard();
    }
    if (mode !== 'pause') { for (const b of bits) { b.t += E.DT; b.x += b.vx * E.DT; b.y += b.vy * E.DT; b.vy += (b.k === undefined ? 60 : 320) * E.DT; b.a += (b.va || 0) * E.DT; } bits = bits.filter(b => b.t < b.life); for (const n of notes) n.t += E.DT; notes = notes.filter(n => n.t < .8); }
  }

  function draw() {
    if (!back) return; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); const j = still ? 0 : shake * shake * 5; c.setTransform(S * dpr, 0, 0, S * dpr, (ox + Math.sin(t * 90) * j) * dpr, (oy + Math.cos(t * 77) * j) * dpr); c.lineJoin = c.lineCap = 'round';
    const p = Art.look(g.wave), ended = mode === 'over';
    g.hedges.forEach((h, i) => { let b = bushes[i]; if (!b || b.v !== h.v || b.h !== h) { const s = sprite(72, 56, d => { d.translate(-h.x - 28, -E.HY - 20); Art.hedge(d, h, p, E.C, E.HY); }); b = bushes[i] = { v: h.v, h, s }; } put(b.s, h.x + 28, E.HY + 20); });
    const calm = mode === 'title' || mode === 'won', drop = mode === 'intro' || mode === 'pause' && intro < 1.9 ? Math.max(0, 1 - intro / .9) ** 2 * -300 : 0;
    if (g.saucer) Art.saucer(c, g.saucer, t);
    if (g.coach) { c.save(); c.translate(0, drop); if (g.coach.flash > .3) c.translate(0, -2); Art.coach(c, g.coach, t, g.w.boss.hp + (g.wave > 11 ? 1 : 0)); c.restore(); }
    if (!ended || !g.invaded) for (const a of g.folk) {
      const f = calm ? Math.floor(t * 2 + a.x) % 2 : a.dive ? Math.floor(t * 10) % 2 : a.step, s = folk[a.k + f + (a.k === 'p' ? a.hp : 1)];
      if (a.dive && !a.dive.back) { c.save(); c.translate(a.x, a.y); c.rotate(a.dive.v < 0 ? a.dive.t * 9 : Math.PI + Math.sin(a.dive.t * 5) * .3); put(s, 0, 0); c.restore(); } else put(s, a.x, a.y + drop);
    }
    for (const b of g.bombs) Art.litter(c, b); for (const s of g.shots) Art.shot(c, s); for (const d of g.drops) Art.gift(c, d, t);
    /* spare lives are mugs of tea */
    const my = Math.min((vh - oy) / S - 20, 526); for (let i = 0; i < (ended ? 0 : Math.min(5, g.lives - (g.hurt > 0 ? 0 : 1))); i++) Art.mug(c, 22 + i * 27, my, .95);
    if (ended) { ['h', 'r', 'c', 'p', 'd'].slice(0, g.invaded ? 5 : 0).forEach((k, i) => Art.lounge(c, 38 + i * 61, 512 + (i % 2) * 26, k, i, t)); }
    const flat = g.hurt > 0 || ended;
    if (!(g.safe > 0 && !flat && Math.floor(t * 10) % 2)) { c.save(); if (g.hurt > 0) { c.translate(g.x, E.G); c.rotate(Math.sin(t * 30) * .07 * g.hurt); c.translate(-g.x, -E.G); } Art.moss(c, g.x, E.G + 1, { face, roll, kick, cross: flat }); c.restore(); }
    if (g.chips > 0) { c.fillStyle = Art.INK; c.fillRect(g.x - 21, E.G + 7, 42, 6); c.fillStyle = '#ffe04d'; c.fillRect(g.x - 19.5, E.G + 8.5, 39 * g.chips / 9, 3); }
    for (const b of bits) { if (b.k === undefined) { c.globalAlpha = 1 - b.t / b.life; c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.globalAlpha = 1; } else { const k = Math.min(1, (b.life - b.t) * 5); c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(k, k); Art.flop(c, b.k, b.col); c.restore(); } }
    c.font = '18px "Passion One", sans-serif'; c.textAlign = 'center'; for (const n of notes) if (n.t > 0) { const y = n.y - 10 - n.t * 26, x = Math.max(24, Math.min(336, n.x)); c.lineWidth = 4; c.strokeStyle = Art.INK; c.strokeText(n.n, x, y); c.fillStyle = '#fff'; c.fillText(n.n, x, y); }
    const sc = mode === 'title' ? '' : String(g.score); if ($('score').textContent !== sc) $('score').textContent = sc;
  }

  let last = 0, acc = 0;
  function frame(now) { acc = Math.min(.1, acc + (now - last) / 1000); last = now; while (acc >= E.DT) { tick(); acc -= E.DT; } draw(); requestAnimationFrame(frame); }
  size(); title(); document.fonts && document.fonts.ready.then(draw);
  if (/[?&]test/.test(location.search)) window.game = { get g() { return g; }, set g(v) { g = v; }, get mode() { return mode; }, set mode(v) { mode = v; }, tick, draw, enter, scenery, over, cleared, E }; else requestAnimationFrame(n => { last = n; frame(n); });
})();
