(() => {
  const E = Engine, $ = id => document.getElementById(id), cv = $('view'), c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, SLANT = [30, 40];
  const save = (() => { try { return JSON.parse(localStorage.getItem('pie-in-the-sky')) || {}; } catch { return {}; } })(); save.best = save.best || {}; save.open = save.open || 0;
  const keep = () => { try { localStorage.setItem('pie-in-the-sky', JSON.stringify(save)); } catch {} };
  let vw, vh, dpr, S, ox, H, x0, x1, mode = 'menu', pick = Math.min(4, save.open), hard = 0, t = 0, intro = 0, away = 0, scroll = 0, shake = 0, flash = 0, open = 0, bank = 0, g, bits = [], falls = [], notes = [], carry = {}, strips = {}, sprites = {}, clouds = [], sayT = 0, landed = '';

  /* ---- size, sprites and strips of coast ---- */
  function size() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); S = Math.min(vw / 360, vh / 560); H = Math.min(800, vh / S); S = vh / H; ox = (vw - 360 * S) / 2; x0 = -ox / S; x1 = 360 + ox / S;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); strips = {}; sprites = {}; if (g) { g.H = H; g.p.y = Math.min(g.p.y, H - 40); }
  }
  const canvas = (w, h) => { const q = document.createElement('canvas'); q.width = Math.ceil(w); q.height = Math.ceil(h); return q; };
  function strip(n) { const k = STAGES[g.stage].land; if (landed !== k) { strips = {}; landed = k; } if (!strips[n]) { const z = Math.min(S * dpr, 2.4), q = canvas((x1 - x0) * z, Land.STRIP * z), d = q.getContext('2d'); d.setTransform(q.width / (x1 - x0), 0, 0, q.height / Land.STRIP, -x0 * q.width / (x1 - x0), 0); Land.strip(d, k, n, x0, x1); strips[n] = q; } return strips[n]; }
  /* a drawing kept as a picture, and its shadow in the same shape */
  function sprite(key, r, f) { let s = sprites[key]; if (!s) { const z = S * dpr, q = canvas(r * 2 * z, r * 2 * z), d = q.getContext('2d'); d.scale(z, z); d.translate(r, r); d.lineJoin = d.lineCap = 'round'; f(d); const w = canvas(q.width / 3, q.height / 3), e = w.getContext('2d'); e.drawImage(q, 0, 0, w.width, w.height); e.globalCompositeOperation = 'source-in'; e.fillStyle = Land.LOOK[STAGES[g.stage].land].shade; e.fillRect(0, 0, w.width, w.height); s = sprites[key] = { q, w, r, z }; } return s; }
  const put = (s, x, y, a = 0, k = 1, kx = 1) => { c.save(); c.translate(x, y); if (a) c.rotate(a); c.scale(k * kx, k); c.drawImage(s.q, -s.r, -s.r, s.q.width / s.z, s.q.height / s.z); c.restore(); };
  const under = (s, x, y, a = 0, k = 1, kx = 1, h = 1) => { c.save(); c.translate(x + SLANT[0] * h, y + SLANT[1] * h); if (a) c.rotate(a); c.scale(k * .8 * kx, k * .8); c.drawImage(s.w, -s.r, -s.r, s.r * 2, s.r * 2); c.restore(); };
  const beat = (v, n = 3) => Math.round(Math.sin(v) * n) / n;
  function look(b) {
    if (b.k === 'gull') { const f = beat(t * 11 + b.i * 1.3); return sprite((b.ace ? 'ace' : 'gull') + f, 32, d => Art.gull(d, f, b.ace)); }
    if (b.k === 'gannet') { const w = b.set || b.v ? 1 : 0, f = w ? 0 : beat(t * 13); return sprite('gannet' + f + w, 36, d => Art.gannet(d, f, w)); }
    if (b.k === 'bag') { const f = beat(t * 12 + b.i); return sprite('bag' + f, 36, d => Art.bag(d, f)); }
    if (b.k === 'tub') { const f = beat(t * 20, 1); return sprite('tub' + f, 56, d => Art.tub(d, f)); }
    const f = beat(t * 12), a = Math.floor(t * 14) % 8; return sprite('brolly' + f + a, 42, d => Art.brolly(d, f, a * Math.PI / 16));
  }
  const upright = b => b.k === 'tub' || b.k === 'brolly';

  /* ---- the pie on the menu: one slice for each stretch of coast ---- */
  const FILL = ['#2cb3b8', '#e06f4c', '#f48fa6', '#e9cf32', '#4a4fb0'];
  const pt = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  function bake() {
        const T = Math.PI * 2 / 5, open = Math.max(save.open, /[?&]test/.test(location.search) ? 4 : 0); pick = Math.min(pick, open);
    $('pie').innerHTML = STAGES.map((s, i) => {
      const a = -Math.PI / 2 + (i - .5) * T, m = a + T / 2, z = a + T, shut = i > open, b = save.best[i + (hard ? 'h' : '')], out = i === pick ? 13 : 2.5; let rim = ''; for (let j = 0; j <= 72; j++) rim += `L${pt(137 + Math.cos(j / 72 * Math.PI * 12) * 4.5, a + T * j / 72)}`;
      const lat = [-60, -20, 20, 60].map(d => { const u = m + d / 135; return `<path d="M${pt(12, u)}L${pt(112, u)}" stroke="#f3c587" stroke-width="9"/>`; }).join('') + [48, 84].map(r => `<path d="M${pt(r, a + .06)}A${r} ${r} 0 0 1 ${pt(r, z - .06)}" stroke="#f3c587" stroke-width="9" fill="none"/>`).join('');
      return `<g role="button" tabindex="${shut ? -1 : 0}" data-i="${i}" aria-disabled="${shut}" aria-pressed="${i === pick}" aria-label="${s.t}${shut ? ', not open yet' : b ? `, best ${b.s} points` : ''}" style="transform:translate(${pt(out, m).split(' ').join('px,')}px)"><path class="crust" d="M0 0${rim}Z" fill="${shut ? '#d99a55' : '#e7a052'}" stroke="#2b1640" stroke-width="4" stroke-linejoin="round"/><path d="M${pt(10, m)}L${pt(114, a + .07)}A114 114 0 0 1 ${pt(114, z - .07)}Z" fill="${shut ? '#c98745' : FILL[i]}"/>${shut ? lat : `<path d="M${pt(70, a + .16)}A70 70 0 0 1 ${pt(70, z - .16)}" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" fill="none"/>`}${shut ? '' : `<text x="${Math.cos(m) * 88}" y="${Math.sin(m) * 88 + 9}">${b ? b.r + '%' : i + 1}</text>`}</g>`;
    }).join('');
    const b = save.best[pick + (hard ? 'h' : '')]; $('place').textContent = STAGES[pick].t; $('best').textContent = b ? `${b.r}% pied, best ${b.s.toLocaleString('en')}` : 'Boss: ' + E.BOSS[STAGES[pick].boss].name;
    $('hard').hidden = save.open < 5; $('hard').textContent = 'Second helping: ' + (hard ? 'on' : 'off'); $('hard').setAttribute('aria-pressed', !!hard); $('sound').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', Sound.on);
  }
  function choose(e) { const s = e.target.closest('g[data-i]'); if (!s || s.getAttribute('aria-disabled') === 'true') return; const i = +s.dataset.i; Sound.wake(); if (i !== pick) { pick = i; Sound.thud(); scene(i); bake(); const q = $('pie').querySelector(`[data-i="${i}"]`); if (e.type === 'keydown') q.focus(); } }
  $('pie').addEventListener('click', choose); $('pie').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(e); } });

  /* ---- moving between screens ---- */
  function scene(i, o) { g = E.create(i, { seed: 1 + Math.floor(Math.random() * 99999), H, hard, ...o }); bits = []; falls = []; notes = []; sprites = {}; shake = flash = 0; document.querySelector('[name=theme-color]').content = Land.LOOK[STAGES[i].land].sea; }
  function menu() { mode = 'menu'; carry = {}; $('card').hidden = true; $('menu').hidden = false; $('pause').hidden = true; say(''); scene(pick); bake(); $('tale').textContent = 'The gulls have stolen everyone’s chips. Doris has pies.'; Sound.music(''); }
  function say(b, s = '', secs = 0) { $('say').innerHTML = b ? `<b>${b}</b>${s}` : ''; sayT = secs; }
  function start(i, o = {}) {
    Sound.wake(); pick = i; carry = o; scene(i, o); mode = 'intro'; intro = 0; $('menu').hidden = true; $('card').hidden = true; $('pause').hidden = false; drags.clear(); lead = null; keys = {}; cv.focus({ preventScroll: true });
    const touch = matchMedia('(pointer: coarse)').matches, tip = [touch ? 'Drag anywhere to fly. Tap to roll, and eat every chip you roll through.' : 'Move the mouse or the arrow keys. Click or Space to roll, and eat every chip you roll through.', 'Eat enough and Doris throws a giant pie.', 'Gulls in red scarves leave better pies. Get the whole squadron.', 'Rolls come back by themselves. Keep one for a rainy day.', 'This is where the chips went.'][i]; say(STAGES[i].t, tip, 3.6);
  }
  function card(m, head, text, go) { mode = m; $('head').textContent = head; $('text').textContent = text; $('go').textContent = go; $('card').hidden = false; $('pause').hidden = true; say(''); $('head').focus({ preventScroll: true }); }
  function pause() { if (mode !== 'play' && mode !== 'intro') return; was = mode; card('pause', 'Tea break', 'The gulls will wait.', 'Carry on'); Sound.music(''); }
  let was = 'play';
  function finished() {
    const id = g.stage + (hard ? 'h' : ''), b = save.best[id], own = g.score - (carry.score || 0), top = !b || own > b.s; save.best[id] = { s: Math.max(own, b ? b.s : 0), r: Math.max(g.rate, b ? b.r : 0) }; if (!hard) save.open = Math.max(save.open, g.stage + 1); keep();
    const n = `You pied ${g.rate}% of the gulls and ate ${g.ate} of their snacks. ${own.toLocaleString('en')} points${top && b ? ', your best yet' : ''}.`;
    if (g.stage < 4) card('clear', E.BOSS[STAGES[g.stage].boss].name + ' is covered in custard', n, 'Next slice'); else card('clear', hard ? 'Not a crumb left' : 'Chips for everyone', n + (hard ? '' : ' Now try a second helping: the gulls are faster and hungrier.'), hard ? 'Again' : 'Second helping');
  }
  $('go').addEventListener('click', () => {
    if (mode === 'pause') { mode = was; $('card').hidden = true; $('pause').hidden = false; drags.clear(); lead = null; if (was === 'intro') intro = 9; cv.focus({ preventScroll: true }); Sound.wake(); return; }
    if (mode === 'over') return start(g.stage, { score: carry.score, lives: carry.lives, power: Math.max(2, carry.power || 1), pie: carry.pie, ducks: carry.ducks });
    const o = { score: g.score, lives: g.lives, power: g.power, pie: g.pie, ducks: g.ducks }; if (g.stage < 4) start(g.stage + 1, o); else { hard = 1; start(0, { power: 2 }); }
  });
  $('back').addEventListener('click', () => { pick = mode === 'clear' && g.stage < 4 ? g.stage + 1 : g.stage; menu(); $('fly').focus({ preventScroll: true }); });
  $('fly').addEventListener('click', () => start(pick, { power: pick ? 2 : 1 })); $('pause').addEventListener('click', pause);
  $('sound').addEventListener('click', () => { Sound.wake(); Sound.toggle(); bake(); }); $('hard').addEventListener('click', () => { hard = hard ? 0 : 1; bake(); });

  /* ---- flying: one finger drags Doris along, a tap or a second finger rolls ---- */
  let drags = new Map(), lead = null, mouse = null, keys = {}, wantRoll = false; const knob = () => ({ x: 360 - 40, y: H - 44 });
  const at = e => ({ x: (e.clientX - ox) / S, y: e.clientY / S });
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Sound.wake(); if (mode !== 'play' && mode !== 'intro') return; const p = at(e), k = knob();
    if (e.pointerType === 'mouse') { wantRoll = true; return; } cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    if (Math.hypot(p.x - k.x, p.y - k.y) < 38 && (drags.size || g.p.rolls)) { wantRoll = true; if (drags.size) return; }
    else if (lead !== null) { wantRoll = true; return; }
    lead = e.pointerId; drags.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y, at: performance.now(), done: wantRoll }); mouse = { x: g.p.x, y: g.p.y };
  });
  cv.addEventListener('pointermove', e => {
    if (mode !== 'play' && mode !== 'intro') return; const p = at(e); if (e.pointerType === 'mouse') { mouse = { x: p.x, y: p.y - 10 }; hold(); return; }
    const d = drags.get(e.pointerId); if (!d || e.pointerId !== lead || !mouse) return; mouse.x += (p.x - d.x) * 1.15; mouse.y += (p.y - d.y) * 1.15; d.x = p.x; d.y = p.y; hold();
  });
  const hold = () => { mouse.x = Math.max(18, Math.min(342, mouse.x)); mouse.y = Math.max(90, Math.min(H - 40, mouse.y)); };
  const lift = e => { const d = drags.get(e.pointerId); if (!d) return; if (e.type === 'pointerup' && !d.done && performance.now() - d.at < 220 && Math.hypot(d.x - d.sx, d.y - d.sy) < 9) wantRoll = true; drags.delete(e.pointerId); if (lead === e.pointerId) { lead = null; mouse = null; } };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
  const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'roll' };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { mode === 'pause' ? $('go').click() : pause(); return; } if (mode !== 'play' && mode !== 'intro' || !KEY[e.code] || e.target.closest && e.target.closest('button, a')) return; e.preventDefault(); Sound.wake(); if (KEY[e.code] === 'roll') { if (!e.repeat) wantRoll = true; } else { keys[KEY[e.code]] = true; mouse = null; } });
  addEventListener('keyup', e => { if (KEY[e.code]) keys[KEY[e.code]] = false; }); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', size);

  /* ---- what the engine reports ---- */
  function splat(x, y, n, cols, v = 130) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = v * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: 2 + Math.random() * 4.5, col: cols[i % cols.length], t: 0, life: .35 + Math.random() * .4 }); } if (bits.length > 260) bits.splice(0, bits.length - 260); }
  const CUSTARD = ['#fff6e2', '#ffe9a0', '#fff'], jam = k => k === 'cherry' ? ['#d81e3f', '#fff6e2', '#e7a052'] : k === 'lemon' ? ['#ffe14a', '#fff', '#e7a052'] : ['#5a56d6', '#e7a052'];
  function heard() {
    let toss = 0, gulp = 0; for (const e of g.ev) {
      if (e.e === 'toss') toss++; if (e.e === 'thud') { splat(e.x, e.y, 4, jam(e.k), 80); Sound.thud(); }
      if (e.e === 'pied') { splat(e.b.x, e.b.y, e.b.k === 'tub' ? 26 : 9, CUSTARD, e.b.k === 'tub' ? 230 : 130); falls.push({ b: e.b, x: e.b.x, y: e.b.y, vx: Math.cos(e.b.a) * e.b.v * .5, vy: Math.sin(e.b.a) * e.b.v * .3 + 30, a: upright(e.b) ? 0 : e.b.a + Math.PI / 2, va: (Math.random() - .5) * 14, t: 0, s: look(e.b) }); Sound.splat(); Sound.squawk(.8); }
      if (e.e === 'points' && e.n >= 250) notes.push({ n: e.n, x: e.x, y: e.y, t: 0 }); if (e.e === 'gulp') { gulp++; splat(e.x, e.y, 2, ['#fff', '#ffd23a'], 40); } if (e.e === 'fizz') splat(e.x, e.y, 2, ['#fff', '#ffd23a'], 60);
      if (e.e === 'roll') { Sound.roll(); } if (e.e === 'ready') Sound.warn(); if (e.e === 'spit') Sound.spit(); if (e.e === 'dive') Sound.dive(); if (e.e === 'honk') Sound.honk(); if (e.e === 'big') Sound.big(); if (e.e === 'warn') { warns.push({ x: e.x, t: 0 }); Sound.warn(); }
      if (e.e === 'splat') { splat(e.x, e.y, 90, [...CUSTARD, '#d81e3f', '#e7a052'], 480); shake = 1; flash = 1; Sound.bang(); } if (e.e === 'gift') { Sound.gift(); notes.push({ n: { cherry: 'Cherry pie', lemon: 'Lemon pie', duck: 'Ducklings', tea: 'Extra life' }[e.k], x: g.p.x, y: g.p.y - 40, t: 0 }); }
      if (e.e === 'ouch') { shake = 1; splat(e.x, e.y, 30, ['#ffe3da', '#fff1ea', '#e6263c'], 220); Sound.ouch(); if (navigator.vibrate) navigator.vibrate(60); }
      if (e.e === 'boss') { say(e.name, '', 2.4); Sound.honk(); } if (e.e === 'part') { splat(e.x, e.y, 34, CUSTARD, 240); shake = .6; Sound.bang(); Sound.squawk(); } if (e.e === 'beaten') { shake = 1; flash = .6; Sound.bang(); Sound.music(''); } if (e.e === 'pop') { splat(e.x, e.y, 18, CUSTARD, 200); Sound.splat(); Sound.pop(); shake = Math.max(shake, .3); }
      if (e.e === 'felled') { splat(e.x, e.y, 120, [...CUSTARD, '#d81e3f', '#ffd23a'], 520); shake = 1; flash = 1; Sound.bang(); } if (e.e === 'clear') { mode = 'leave'; away = 0; $('pause').hidden = true; Sound.win(); }
      if (e.e === 'over') { card('over', 'Doris needs a sit-down', g.boss ? `${E.BOSS[g.s.boss].name} was ${Math.round((1 - g.boss.hp / g.boss.max) * 100)}% covered in pie.` : `${g.next} of ${g.s.flights.length} flights seen off.`, 'Try again'); Sound.music(''); }
    } if (toss) Sound.toss(); if (gulp) Sound.gulp(g.belly); g.ev = [];
  }
  let warns = [];

  function tick() {
    t += E.DT; if (mode !== 'pause') scroll += (mode === 'leave' ? 130 : 62) * E.DT; shake = Math.max(0, shake - E.DT * 2.4); flash = Math.max(0, flash - E.DT * 3); if (mode === 'pause') return;
    if (sayT > 0 && (sayT -= E.DT) <= 0) say('');
    if (mode === 'intro') { intro += E.DT; if (intro > 1.1) mode = 'play'; }
    if (mode === 'play') { E.step(g, { target: mouse && !(keys.l || keys.r || keys.u || keys.d) ? mouse : null, dx: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), dy: (keys.d ? 1 : 0) - (keys.u ? 1 : 0), roll: wantRoll }); wantRoll = false; heard(); if (mode === 'play') Sound.music(g.boss ? g.boss.mode === 'dying' ? '' : 'boss' : 'fly'); }
    if (mode === 'leave') { away += E.DT; if (away > 1.7) finished(); }
    bank += ((g.p.vx || 0) * .05 - bank) * .2; open += ((g.p.roll > 0 ? 1 : 0) - open) * .3;
    for (const b of bits) { b.t += E.DT; b.x += b.vx * E.DT; b.y += b.vy * E.DT; b.vx *= .95; b.vy *= .95; } bits = bits.filter(b => b.t < b.life); for (const f of falls) { f.t += E.DT; f.x += f.vx * E.DT; f.y += (f.vy + 40) * E.DT; f.a += f.va * E.DT; if (f.t > .85 && !f.done) { f.done = true; splat(f.x + SLANT[0] * .2, f.y + SLANT[1] * .2, 6, ['#fff', Land.LOOK[landed || 'beach'].wave], 60); } } falls = falls.filter(f => !f.done);
    for (const n of notes) n.t += E.DT; notes = notes.filter(n => n.t < 1); for (const w of warns) w.t += E.DT; warns = warns.filter(w => w.t < 1.4);
  }

  /* ---- drawing ---- */
  function ground() {
    const n0 = Math.floor(scroll / Land.STRIP), Z = Land.STRIP; for (let n = n0; n * Z < scroll + H; n++) c.drawImage(strip(n), x0, H - ((n + 1) * Z - scroll), x1 - x0, Z + .6); for (const k in strips) if (+k < n0) delete strips[k];
    const L = Land.LOOK[landed]; if (landed !== 'lemon') { c.strokeStyle = L.wave; c.lineWidth = 1.8; for (let i = 0; i < 16; i++) { const Y = (i * 137.3 + scroll) % (H + 60) - 30, x = landed === 'salt' ? 0 : 130 + (i * 61.7) % (landed === 'pier' ? 90 : 110), q = Math.sin(t * 1.4 + i * 2.1); if (q < 0 || landed === 'salt') continue; c.globalAlpha = q * .55; c.beginPath(); c.moveTo(x - 9 * q, Y); c.quadraticCurveTo(x, Y - 4, x + 9 * q, Y); c.stroke(); } c.globalAlpha = 1; }
  }
  function cloud(i) { return sprite('cloud' + i, 95, d => { const q = [[-40, 8, 26], [-12, -8, 34], [22, -2, 30], [48, 12, 20], [4, 16, 30]]; d.fillStyle = landed === 'pier' ? '#8d8fd0' : '#fff'; d.beginPath(); for (const [x, y, r] of q) { d.moveTo(x * (i ? 1 : -1) + r, y); d.arc(x * (i ? 1 : -1), y, r, 0, 7); } d.fill(); }); }
  function drawClouds() { const span = H + 400; for (let i = 0; i < 4; i++) { const y = (scroll * 1.7 + i * 317) % span - 200, x = [20, 330, 80, 370][i]; under(cloud(i % 2), x + 30, y + 40, 0, 1.1); c.globalAlpha = .34; put(cloud(i % 2), x, y, 0, 1.1); c.globalAlpha = 1; } }
  function doris(p, f, k = 1) {
    const u = p.roll > 0 ? 1 - p.roll / E.ROLL : 0, kx = u ? Math.cos(u * Math.PI * 2) : 1, z = k * (1 + Math.sin(u * Math.PI) * .22), b = Math.round(g.belly / E.FULL * 4) / 4, o = Math.round(open), s = sprite('doris' + f + b + o, 56, d => Art.doris(d, f, b, o)), a = Math.max(-.35, Math.min(.35, bank));
    return { s, a, z, kx: Math.abs(kx) < .12 ? .12 * Math.sign(kx || 1) : kx, h: 1 + Math.sin(u * Math.PI) * .5 };
  }
  /* on the menu Doris chases three gulls up one side and down the other */
  function chase() {
    const far = Math.min(300, 164 - Math.min(0, x0) * .5), L = H + 420; for (let i = 3; i >= 0; i--) { const u = (t * 150 + (i ? 110 + i * 52 : 0)) % (L * 2), up = u < L, x = 180 + (up ? -far : far) + Math.sin(t * 2.2 + i) * 5, y = up ? H + 60 - u : u - L - 60, a = up ? 0 : Math.PI, f = beat(t * (i ? 13 : 8) + i), s = i ? sprite('gull' + f, 32, d => Art.gull(d, f)) : sprite('doris' + f + '00', 56, d => Art.doris(d, f, 0, 0)); under(s, x, y, a); put(s, x, y, a); }
  }
  function draw() {
    const j = still ? 0 : shake * shake * 6; c.setTransform(S * dpr, 0, 0, S * dpr, (ox + Math.sin(t * 91) * j) * dpr, Math.cos(t * 78) * j * dpr); c.lineJoin = c.lineCap = 'round'; ground(); drawClouds();
    const p = { ...g.p }, f = beat(t * 8, 3), lv = mode === 'leave' ? away * away * 420 : mode === 'intro' ? -(Math.max(0, 1 - intro) ** 2) * 260 : 0; p.y -= lv; let me = doris(p, f), show = mode !== 'menu' && mode !== 'over' && !(p.safe > 0 && mode === 'play' && g.t > 2 && Math.floor(t * 12) % 2);
    if (mode === 'menu') chase(); const B = g.boss, dy = B && B.mode === 'dying' ? B.t : 0;
    /* shadows first */
    for (const b of g.foes) if (b.wait <= 0) under(look(b), b.x, b.y, upright(b) ? 0 : b.a + Math.PI / 2); for (const q of falls) under(q.s, q.x, q.y, q.a, 1 - q.t * .5, 1, Math.max(0, 1 - q.t / .85)); if (show) under(me.s, p.x, p.y, me.a, me.z, me.kx, me.h);
    if (B) { c.save(); c.translate(B.x + 34, B.y + 46); c.fillStyle = Land.LOOK[landed].shade; c.beginPath(); for (const [x, y, r] of [...B.body, ...B.parts.filter(q => !q.dead).map(q => [q.x, q.y, q.r])]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill('nonzero'); c.restore(); }
    for (const q of falls) { const k = 1 - q.t * .55; put(q.s, q.x, q.y, q.a, k); c.fillStyle = '#fff6e2'; c.save(); c.translate(q.x, q.y); c.scale(k, k); c.rotate(q.a); for (const [x, y, r] of [[0, -4, 9], [-8, 3, 6], [8, 2, 7], [2, 9, 5]]) { c.beginPath(); c.arc(x, y, r * q.b.r / 14, 0, 7); c.fill(); } c.restore(); }
    for (const d of g.gifts) { const s = sprite('gift' + d.k, 26, e => Art.gift(e, d.k)); under(s, d.x, d.y); put(s, d.x, d.y, Math.sin(d.t * 3) * .15, 1 + Math.sin(d.t * 6) * .06); }
    for (const b of g.foes) { if (b.wait > 0) continue; if (b.set && !b.v) { c.strokeStyle = '#fff'; c.globalAlpha = .75; c.lineWidth = 3; c.setLineDash([9, 9]); c.lineDashOffset = -t * 60; c.beginPath(); c.moveTo(b.x, b.y + 30); c.lineTo(b.x + (p.x - b.x) * .5, b.y + (p.y - b.y) * .5); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } put(look(b), b.x, b.y, upright(b) ? 0 : b.a + Math.PI / 2, b.flash > 0 ? 1.14 : 1); }
    if (B) { if (B.mode === 'swoop' && B.line != null && B.y < -100 && !B.back) { c.fillStyle = `rgba(230,38,60,${.16 + Math.sin(t * 20) * .08})`; c.fillRect(B.line - 86, 0, 172, H); } c.save(); c.translate(B.x, B.y); if (dy) { c.rotate(Math.sin(t * 26) * .06 + dy * .12); c.scale(1 - dy * .1, 1 - dy * .1); } else if (B.flash > 0 && !still) c.translate(0, -2); Art.boss(c, B, t); if (B.flash > 0 || dy) { c.fillStyle = '#fff6e2'; const m = dy ? 9 : 0; for (let i = 0; i < m; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * (12 + i * 5), Math.sin(i * 2.4) * (12 + i * 6), 9 + (i % 3) * 5, 0, 7); c.fill(); } } c.restore(); }
    for (const q of g.pies) { const s = sprite('pie' + q.k, 13, d => Art.pie(d, q.k, q.k === 'crumb' ? 5 : 8.5)); put(s, q.x, q.y, t * 9); } if (g.big) { const k = Math.min(1, .3 + g.big.t * 3), s = sprite('big' + g.pie, 48, d => Art.pie(d, g.pie, 42)); under(s, g.big.x, g.big.y, 0, k); put(s, g.big.x, g.big.y, t * 4, k); }
    if (show) { for (let i = 0; i < g.ducks; i++) { const d = E.duckAt(g, i), q = beat(t * 14 + i, 2), s = sprite('duck' + q, 22, e => Art.duckling(e, q)); under(s, d.x, d.y - lv); put(s, d.x, d.y - lv, me.a); }
      if (p.hurt > 0) me.a += Math.sin(p.hurt * 30) * .5; put(me.s, p.x, p.y, me.a, me.z, me.kx); if (p.roll > 0) { c.strokeStyle = '#fff'; c.globalAlpha = .8 * p.roll / E.ROLL; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 42, t * 9, t * 9 + 4.6); c.stroke(); c.globalAlpha = 1; } }
    for (const s of g.shots) put(sprite('shot' + s.k, 13, d => Art.shot(d, s.k)), s.x, s.y, s.a + Math.PI / 2, s.t < .1 ? .5 + s.t * 5 : 1);
    for (const b of bits) { c.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2); c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); } c.globalAlpha = 1;
    for (const w of warns) if (Math.floor(w.t * 7) % 2 === 0) { c.fillStyle = '#e6263c'; c.strokeStyle = '#fff'; c.lineWidth = 3; for (const s of [0, 16]) { c.beginPath(); c.moveTo(w.x - 15, H - 22 - s); c.lineTo(w.x, H - 38 - s); c.lineTo(w.x + 15, H - 22 - s); c.closePath(); c.stroke(); c.fill(); } }
    c.font = '15px Lemon, serif'; c.textAlign = 'center'; for (const n of notes) { const y = n.y - n.t * 26, x = Math.max(50, Math.min(310, n.x)); c.lineWidth = 5; c.strokeStyle = Art.INK; c.strokeText(n.n, x, y); c.fillStyle = '#fff'; c.fillText(n.n, x, y); }
    if (x0 < -1 && mode !== 'menu') { c.fillStyle = 'rgba(43,22,64,.42)'; c.fillRect(x0 - 9, -9, -x0 + 9, H + 18); c.fillRect(360, -9, x1 - 351, H + 18); }
    if (flash > 0 && !still) { c.fillStyle = `rgba(255,246,226,${flash * .6})`; c.fillRect(x0 - 9, -9, x1 - x0 + 18, H + 18); }
    if (mode === 'play' || mode === 'pause' || mode === 'intro' || mode === 'leave') hud(B); const sc = mode === 'menu' ? '' : g.score.toLocaleString('en'); if ($('score').textContent !== sc) $('score').textContent = sc;
  }
  function hud(B) {
    if (B && B.mode !== 'in') { const w = 122, x = 160, y = H - 32; Art.box(c, x, y, w, 12, 6, Art.INK, 3); const k = Math.max(0, B.hp / B.max); if (k > 0) Art.box(c, x + 1.5, y + 1.5, Math.max(9, (w - 3) * k), 9, 4.5, '#ffcf26', 0); }
    const s = sprite('life', 14, d => { d.scale(.72, .72); Art.pie(d, 'cherry', 15); }); for (let i = 0; i < Math.min(6, g.lives - 1 + (g.p.hurt > 0 ? 1 : 0)); i++) put(s, 24 + i * 25, H - 26);
    const k = knob(); c.globalAlpha = g.p.x > 270 && g.p.y > H - 110 ? .45 : 1; Art.oval(c, k.x, k.y, 27, 27, g.p.rolls ? '#fff6e2' : '#b9aeb6', 3); c.lineWidth = 6; c.strokeStyle = '#e3d3bd'; c.beginPath(); c.arc(k.x, k.y, 20.5, 0, 7); c.stroke(); if (g.belly) { c.strokeStyle = '#ff8a3c'; c.beginPath(); c.arc(k.x, k.y, 20.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.belly / E.FULL); c.stroke(); }
    c.font = '12px Lemon, serif'; c.fillStyle = Art.INK; c.fillText('Roll', k.x, k.y + 1); for (let i = 0; i < 3; i++) Art.oval(c, k.x - 9 + i * 9, k.y + 9, 3, 3, i < g.p.rolls ? '#e6263c' : '#fff', 1.4); c.globalAlpha = 1;
  }

  let last = 0, acc = 0; function frame(now) { acc = Math.min(.1, acc + (now - last) / 1000); last = now; while (acc >= E.DT) { tick(); acc -= E.DT; } draw(); requestAnimationFrame(frame); }
  size(); menu();
  if (/[?&]test/.test(location.search)) window.game = { get g() { return g; }, get mode() { return mode; }, set scroll(v) { scroll = v; }, tick, draw, start, menu, E, input(i) { mouse = i.target; wantRoll = i.roll; }, card, finished }; else requestAnimationFrame(n => { last = n; frame(n); });
})();
