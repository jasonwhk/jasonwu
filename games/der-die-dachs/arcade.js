/* The two arcade games: the sixty-second sprint and the tunnel run. */
const TOPICS = [
  { id: 'gender', name: 'der, die, das', d: [['gender']] },
  { id: 'verbs', name: 'Verb forms', d: [['verb', 'praes-reg'], ['verb', 'praes-irr'], ['verb', 'modal']] },
  { id: 'cases', name: 'Cases', d: [['case', 'akk'], ['case', 'dat'], ['case', 'gen']] },
  { id: 'preps', name: 'Prepositions', d: [['prep', 'one'], ['prep', 'two'], ['prep', 'verb']] },
  { id: 'past', name: 'The past', d: [['verb', 'praet'], ['part', 'haben'], ['part', 'aux'], ['verb', 'praet-modal']] },
  { id: 'adj', name: 'Adjective endings', d: [['adj', 'def'], ['adj', 'ein'], ['adj', 'null']] },
  { id: 'plural', name: 'Plurals', d: [['plural']] },
  { id: 'all', name: 'A bit of everything', d: null },
];
/* one multiple-choice question of a topic; avoid: the last few lines */
function topicQ(t, r, avoid) {
  for (let i = 0; i < 300; i++) {
    let line; if (t.d) line = drillLine(r.pick(t.d), r); else { const l = r.pick(LESSONS.filter(l => l.level.id <= topLevel())); line = r.pick(l.items); }
    if (avoid.includes(line)) continue; const q = parse(line); if (quick(q) && q.full.length < 62) { avoid.push(line); if (avoid.length > 12) avoid.shift(); return q; }
  }
}
const topLevel = () => LEVELS.filter(lv => lv.id === save.level || lv.lessons.some(l => save.les[l.id])).at(-1)?.id || 'a1';
const gapHTML = (q, v) => q.parts.map(p => p.right === undefined ? esc(p) : `<span class="blank ${v ? 'yes' : 'now'}">${v ? esc(p.right) : '&nbsp;'}</span>`).join('');

function startSprint(t) {
  stopRun(); const r = rnd(), avoid = []; let left = 60, score = 0, combo = 0, right = 0, n = 0, last = performance.now(), lock = false, q;
  const R = run = { keys: false }; open('b1', `${t.name}: sixty seconds`); $('#side').innerHTML = '<b id="pts" style="font-size:22px">0</b>'; $('#dig').hidden = false; $('#dig').style.height = '14px'; $('#dig').innerHTML = '<div class="clock" style="height:14px;width:100%"></div>';
  const ask = () => {
    q = topicQ(t, r, avoid); const g = q.parts.find(p => p.opts), o = r.shuffle(g.opts), three = isGender(o); if (three) o.sort((a, b) => 'der die das'.indexOf(a) - 'der die das'.indexOf(b)); lock = false;
    body().innerHTML = `<p class="do">${combo > 1 ? `${combo} in a row, ${Math.min(5, 1 + Math.floor(combo / 3))}× points` : 'Choose what fits'}</p><p class="say" lang="de">${gapHTML(q)}</p>${eng(q)}<div class="push"></div><div class="opts ${three ? 'o3' : ''}">${o.map(x => `<button class="opt ${three ? x : ''}" lang="de" data-v="${esc(x)}">${x === '–' ? '(nothing)' : esc(x)}</button>`).join('')}</div>`;
    $$('.opts .opt').forEach(b => b.onclick = () => {
      if (lock || run !== R) return; lock = true; n++; const ok = b.dataset.v === g.right; b.classList.add(ok ? 'yes' : 'bad'); $('.say').innerHTML = gapHTML(q, 1);
      if (ok) { combo++; right++; score += 10 * Math.min(5, 1 + Math.floor(combo / 3)); Snd.right(combo); } else { combo = 0; left -= 3; $$('.opts .opt').find(x => x.dataset.v === g.right).classList.add('yes'); Snd.wrong(); q.lesson = lessonOf(t, q); storeWrong(save.larder, q, today()); }
      $('#pts').textContent = score; setTimeout(() => run === R && left > 0 && ask(), ok ? 320 : 1300);
    });
  };
  const tick = now => {
    if (run !== R) return; left -= Math.min(.1, (now - last) / 1000); last = now; $('#dig .clock').style.width = Math.max(0, left / .6) + '%';
    if (left > 0) { R.timer = requestAnimationFrame(tick); return; }
    const k = 'sprint-' + t.id, old = save.hi[k] || 0; save.hi[k] = Math.max(old, score); earn(Math.min(30, right)); keep(); Snd.win(); run = null;
    endScreen(`${ART.badger()}<h2>${score} points</h2><p>${right} of ${n} right. ${score > old && old ? `That beats your old best of ${old}.` : score > old ? 'That is your first best score.' : `Your best is ${old}.`}</p>`, [['Once more', () => startSprint(t)], ['Done', close]]);
  };
  ask(); R.timer = requestAnimationFrame(tick);
}
const lessonOf = (t, q) => LESSONS.find(l => l.items.includes(q.line))?.id || LESSONS.find(l => t.d?.some(([a, b]) => l.drills.some(([c, d]) => a === c && b === d)))?.id || 'a1-gender';

/* Tunnel run: the badger digs along three lanes, and only the right word opens the wall. */
function startTunnel(t) {
  stopRun(); const r = rnd(), avoid = [], R = run = { keys: true }; open('a1', t.name);
  $('#body').remove(); $('#sheet').remove(); $('#dig').insertAdjacentHTML('afterend', '<div id="ask"></div><div id="run"><canvas></canvas></div>');
  $('#side').innerHTML = '<div style="display:flex;gap:12px;align-items:center"><b id="pts" style="font-size:22px">0</b><span id="lp"></span></div>';
  const box = $('#run'), cv = $('canvas', box), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; let W, H, dpr;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }; size(); const ro = new ResizeObserver(size); ro.observe(box);
  const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(TOP_BADGER);
  const s = R.s = { lane: 1, x: 1, wall: null, score: 0, lamps: 3, speed: .3, right: 0, n: 0, pause: 0, off: 0, bits: [], worms: [], shake: 0, over: false };
  const showLamps = () => { $('#lp').innerHTML = `<span class="lamps" role="img" aria-label="${s.lamps} lamps left">${[1, 2, 3].map(i => `<i class="${i <= s.lamps ? 'on' : ''}"></i>`).join('')}</span>`; };
  const newWall = () => {
    const q = topicQ(t, r, avoid), gp = q.parts.find(p => p.opts), o = isGender(gp.opts) ? ['der', 'die', 'das'] : r.shuffle([gp.right, ...r.some(gp.opts.slice(1), 2)]);
    if (o.length < 3) o.splice(r.n(3), 0, null); s.wall = { q, o, right: o.indexOf(gp.right), y: -.12, gender: isGender(gp.opts) }; $('#ask').innerHTML = `<p class="say" lang="de">${gapHTML(q)}</p>${eng(q)}`;
    if (r.chance(.6)) s.worms.push({ lane: r.n(3), y: -.12 - .28 });
  };
  const go = l => { if (!s.over) { s.lane = Math.max(0, Math.min(2, l)); Snd.tap(); } };
  box.onpointerdown = e => go(Math.floor((e.clientX - box.getBoundingClientRect().left) / W * 3));
  const key = e => { if (e.key === 'ArrowLeft') go(s.lane - 1); if (e.key === 'ArrowRight') go(s.lane + 1); if ('123'.includes(e.key)) go(+e.key - 1); }; addEventListener('keydown', key);
  R.stop = () => { removeEventListener('keydown', key); ro.disconnect(); };
  const burst = (c, y) => { if (!still) for (let i = 0; i < 16; i++) s.bits.push({ x: (s.lane + .2 + r.f() * .6) / 3 * W, y: y * H, vx: (r.f() - .5) * 260, vy: -r.f() * 240, t: .7, c, r: 3 + r.f() * 6 }); };
  const PY = .8;
  R.step = dt => {
    if (s.over) return; s.x += (s.lane - s.x) * Math.min(1, dt * 14); s.shake = Math.max(0, s.shake - dt);
    for (const b of s.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 700 * dt; } s.bits = s.bits.filter(b => b.t > 0);
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { if (s.lamps <= 0) return end(); newWall(); } return; }
    const v = s.speed * dt; s.off += v; s.wall.y += v; for (const w of s.worms) w.y += v;
    s.worms = s.worms.filter(w => { if (w.y > PY - .05 && w.y < PY + .05 && Math.abs(w.lane - s.x) < .4) { s.score += 5; $('#pts').textContent = s.score; Snd.right(6); return false; } return w.y < 1.1; });
    if (s.wall.y >= PY - .09) {
      const w = s.wall; s.n++; if (s.lane === w.right) { s.right++; s.score += 10; s.speed = Math.min(.62, .3 + s.right * .009); burst('#b9673a', PY); Snd.right(Math.min(8, s.right % 9)); newWall(); }
      else { s.lamps--; s.shake = .4; s.speed = Math.max(.28, s.speed - .06); burst('#8b8794', PY); Snd.hit(); w.show = true; s.pause = 1.9; $('#ask').innerHTML = `<p class="say" lang="de">${gapHTML(w.q, 1)}</p>${eng(w.q)}`; w.q.lesson = lessonOf(t, w.q); storeWrong(save.larder, w.q, today()); showLamps(); }
      $('#pts').textContent = s.score;
    }
  };
  const end = () => {
    s.over = true; const k = 'tunnel-' + t.id, old = save.hi[k] || 0; save.hi[k] = Math.max(old, s.score); earn(Math.min(30, s.right)); keep(); Snd.win(); stopRun(); open('a1', t.name);
    endScreen(`${ART.badger()}<h2>${s.score} points</h2><p>You broke through ${s.right} ${s.right === 1 ? 'wall' : 'walls'}. ${s.score > old && old ? `That beats your old best of ${old}.` : s.score > old ? 'That is your first best score.' : `Your best is ${old}.`}</p>`, [['Once more', () => startTunnel(t)], ['Done', close]]);
  };
  const COL = { der: '#2563c9', die: '#d0264a', das: '#16803f' };
  R.paint = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); if (s.shake && !still) g.translate(Math.sin(s.shake * 60) * 6 * s.shake, 0);
    const lw = W / 3, pad = Math.min(10, lw * .06); g.fillStyle = '#b9673a'; g.fillRect(-10, 0, W + 20, H);
    g.fillStyle = '#a3552d'; for (let i = 0; i < 22; i++) { const y = ((i * .137 + s.off) % 1.1 - .05) * H, x = (i * 97 % 100) / 100 * W; g.beginPath(); g.ellipse(x, y, 7 + i % 4 * 4, 5 + i % 3 * 3, i, 0, 7); g.fill(); }
    const bx = (s.x + .5) * lw, by = PY * H; g.fillStyle = '#4a2116'; g.beginPath(); g.moveTo(bx - lw * .3, by); g.lineTo(bx - lw * .3, H + 5); g.lineTo(bx + lw * .3, H + 5); g.lineTo(bx + lw * .3, by); g.arc(bx, by, lw * .3, 0, Math.PI, true); g.fill();
    const lamp = g.createRadialGradient(bx, by - 30, 10, bx, by - 30, H * .5); lamp.addColorStop(0, 'rgba(255,226,120,.42)'); lamp.addColorStop(1, 'rgba(255,226,120,0)'); g.fillStyle = lamp; g.beginPath(); g.moveTo(bx - 14, by - 30); g.lineTo(bx - lw * .9, by - H * .55); g.lineTo(bx + lw * .9, by - H * .55); g.lineTo(bx + 14, by - 30); g.fill();
    for (const w of s.worms) { const x = (w.lane + .5) * lw, y = w.y * H; g.strokeStyle = '#ffb3c1'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 18, y); g.quadraticCurveTo(x - 9, y - 14, x, y); g.quadraticCurveTo(x + 9, y + 14, x + 18, y); g.stroke(); }
    const w = s.wall; if (w) { const h = Math.max(62, Math.min(84, H * .14)), y = w.y * H - h / 2; w.o.forEach((o, i) => {
      const x = i * lw + pad; g.fillStyle = '#0003'; rr(x, y + 6, lw - pad * 2, h, 18); g.fillStyle = o === null ? '#8b8794' : w.show ? i === w.right ? '#bff0cd' : '#e6dfe9' : '#fff'; rr(x, y, lw - pad * 2, h, 18);
      if (o === null) return; let f = 26; g.font = `600 ${f}px "Fira Sans",sans-serif`; const mw = lw - pad * 2 - 12, tw = g.measureText(o === '–' ? 'nothing' : o).width; if (tw > mw) { f = Math.max(13, f * mw / tw); g.font = `600 ${f}px "Fira Sans",sans-serif`; } g.fillStyle = w.gender ? COL[o] : '#26182b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o === '–' ? 'nothing' : o, x + lw / 2 - pad, y + h / 2 + 1); }); }
    const bw = Math.min(86, lw * .62), bob = still ? 0 : Math.sin(s.off * 60) * 3; if (img.complete && img.naturalWidth) g.drawImage(img, bx - bw / 2, by - bw * .7 + bob, bw, bw * 1.3);
    for (const b of s.bits) { g.fillStyle = b.c; g.globalAlpha = Math.min(1, b.t * 2); g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } g.globalAlpha = 1;
  };
  const rr = (x, y, a, b, c) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, a, b, c) : g.rect(x, y, a, b); g.fill(); };
  showLamps(); newWall(); let last = performance.now(); const loop = now => { if (run !== R) return; if (!R.manual) R.step(Math.min(.05, (now - last) / 1000)); last = now; if (run !== R) return; R.paint(); R.timer = requestAnimationFrame(loop); }; R.timer = requestAnimationFrame(loop);
}
// the badger from above, digging upwards
const TOP_BADGER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 130" width="200" height="260"><g fill="#1d1a26"><ellipse cx="20" cy="44" rx="11" ry="19" transform="rotate(-24 20 44)"/><ellipse cx="80" cy="44" rx="11" ry="19" transform="rotate(24 80 44)"/><ellipse cx="22" cy="104" rx="10" ry="15"/><ellipse cx="78" cy="104" rx="10" ry="15"/></g><path d="M50 128q-7-6-6-16h12q1 10-6 16z" fill="#4c5060"/><ellipse cx="50" cy="80" rx="33" ry="38" fill="#7d8294"/><path d="M36 48q14-8 28 0 6 30 0 62-14 10-28 0-6-32 0-62z" fill="#a4a9ba"/><circle cx="29" cy="42" r="8" fill="#1d1a26"/><circle cx="71" cy="42" r="8" fill="#1d1a26"/><path d="M26 44q0-20 14-32 10-10 20 0 14 12 14 32-10 14-24 14T26 44z" fill="#fff"/><path d="M31 50q-1-22 11-36 3 20 0 42-7-1-11-6zM69 50q1-22-11-36-3 20 0 42 7-1 11-6z" fill="#1d1a26"/><circle cx="38" cy="30" r="2.600" fill="#fff"/><circle cx="62" cy="30" r="2.600" fill="#fff"/><ellipse cx="50" cy="8" rx="7" ry="5.500" fill="#1d1a26"/><ellipse cx="50" cy="48" rx="21" ry="17" fill="#ffd23f"/><path d="M29 48a21 17 0 0021 17 21 17 0 0021-17q-21 14-42 0z" fill="#e5a91c"/><circle cx="50" cy="35" r="7" fill="#fff6c9" stroke="#8a5a12" stroke-width="2.500"/></svg>`;
