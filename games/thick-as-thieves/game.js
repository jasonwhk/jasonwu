(function () {
  const $ = s => document.querySelector(s), A = ART, SVG = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('thieves.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('thieves.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
  const done = new Set(store.get('done', []));
  const pct = p => p > .995 && p < 1 ? '99%' : p > 0 && p < .005 ? '1%' : Math.round(p * 100) + '%';
  const deg = a => (Math.round(a * 10) / 10) + '°';
  const rand = Math.random, wait = ms => new Promise(r => setTimeout(r, ms));
  let L, li = 0, S, busy = 0, won = false, skip = false, run = 0;

  /* ---------- sound: two plucked strings, one in each ear ---------- */
  let ac, soundOn = store.get('sound', true);
  function pluck(f, pan = 0, v = .2, len = .35, type = 'triangle') {
    if (!soundOn) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .04);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      let end = g; if (ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = pan; g.connect(s); end = s; }
      o.connect(g); end.connect(ac.destination); o.start(t); o.stop(t + len);
    } catch { /* no sound */ }
  }
  const tick = () => pluck(1500, 0, .03, .03, 'square');
  const say = (i, yes) => pluck(yes ? 196 : 130.8, i ? .8 : -.8);
  const tune = (n, gap = 110) => n.forEach((f, i) => setTimeout(() => pluck(f, i % 2 ? .4 : -.4, .22, .5), i * gap));

  /* ---------- the two rooms ---------- */
  const rooms = ['#fingers', '#toes'].map((id, i) => {
    const el = $(id);
    el.innerHTML = `<svg class="bg" viewBox="0 0 200 400" preserveAspectRatio="none" aria-hidden="true">${A.room(i)}</svg>
      <svg class="lemur" viewBox="0 -10 200 290" aria-hidden="true">${A.lemur(i)}</svg>
      <svg class="arm up" viewBox="0 0 90 90" aria-hidden="true">${A.arm()}<g class="held"></g></svg>
      <div class="say" aria-hidden="true"></div><div class="gear"></div>`;
    return { el, arm: el.querySelector('.arm'), held: el.querySelector('.held'), say: el.querySelector('.say'), gear: el.querySelector('.gear') };
  });
  const dog = $('#dog'); dog.innerHTML = A.bulldog();
  function mood(m) { for (const r of rooms) { r.el.classList.toggle('win', m === 'win'); r.el.classList.toggle('lose', m === 'lose'); } dog.classList.toggle('cross', m === 'win'); }
  function blink() { const r = rooms[+(rand() < .5)].el; r.querySelector('.open').style.display = 'none'; r.querySelector('.shut').style.display = 'inline'; setTimeout(() => { r.querySelector('.open').style.display = ''; r.querySelector('.shut').style.display = ''; }, 130); setTimeout(blink, 1200 + rand() * 2600); }
  setTimeout(blink, 1500);

  function show(i, c, yes) {
    const r = rooms[i];
    if (c !== null) { r.held.innerHTML = `<g transform="translate(58 58) rotate(${i ? 6 : -6}) scale(${i ? -1 : 1} 1)"><path d="M-20 -21 L19 -22 L21 20 L-19 22Z" fill="${c ? A.tint(c) : A.PAPER}"/>${c ? A.icon(c, 0, 0, 1.5) : `<text text-anchor="middle" y="10" style="font-size:29px" fill="${A.INK}">?</text>`}</g>`; r.arm.classList.remove('up'); }
    if (yes !== undefined) { r.say.textContent = yes ? 'YES' : 'NO'; r.say.classList.toggle('no', !yes); r.say.classList.add('on'); }
  }
  function hush(arms) { for (const r of rooms) { r.say.classList.remove('on'); if (arms) r.arm.classList.add('up'); } $('#verdict').classList.remove('on'); }
  function verdict(ok) { const v = $('#verdict'); v.innerHTML = `<svg viewBox="0 0 54 54"><path d="M4 8 L48 3 L52 47 L6 51Z" fill="${ok ? '#3fd0a4' : '#ff7a5c'}"/><path d="${ok ? 'M14 27 L24 37 L42 16' : 'M16 16 L39 39 M39 15 L16 40'}" stroke="${A.INK}" stroke-width="7" fill="none"/></svg>`; v.classList.add('on'); }

  /* ---------- watches and plans ---------- */
  const locked = (i, k) => (L.lock || []).some(([a, b]) => a === i && b === k);
  function drawHands(i) {
    const g = rooms[i].gear.querySelector('.hands'); if (!g) return;
    S.hands[i].forEach((a, k) => {
      const c = L.cards[k], h = g.children[k], lock = locked(i, k), col = c === 'sun' ? '#c4540f' : c ? A.tint(c) : A.INK;
      h.setAttribute('transform', `rotate(${a})`); h.setAttribute('aria-valuenow', Math.round(E.mod(a) * 10) / 10); h.setAttribute('aria-valuetext', deg(E.mod(a)) + (lock ? ', stuck' : ''));
      h.innerHTML = `<line y1="-46" y2="50" stroke="${col}" stroke-width="${S.asked && S.asked[i] === k ? 11 : 7}"/><path d="M-9 41 L0 56 L9 41Z" fill="${col}"/>` + (c
        ? `<g transform="translate(0 -44) rotate(${-a})"><circle class="ring" r="15" fill="${A.tint(c)}" stroke="${A.PAPER}" stroke-width="2.500"/>${A.icon(c, 0, 0, .95)}</g>`
        : `<path d="M-9 -41 L0 -56 L9 -41Z" fill="${col}"/>`) + (lock && !L.far ? `<g transform="translate(0 ${18 + k * 14}) rotate(${-a})"><path d="M-8 -2 L8 -2 L8 9 L-8 9Z M-6 -2 V-6 L-3 -10 H3 L6 -6 V-2 H3 V-5 L1 -7 H-1 L-3 -5 V-2Z" fill="${A.RED}"/></g>` : '');
    });
    if (!L.cards[0] && g.children.length) g.lastChild.insertAdjacentHTML('beforeend', `<circle class="ring" r="9" fill="${A.GOLD}" stroke="${A.INK}" stroke-width="4"/>`);
  }
  function turn(i, k, a) {
    a = E.mod(Math.round(a / 2.5) * 2.5);
    if (S.hands[i][k] === a) return;
    S.hands[i][k] = a; if (L.linked) S.hands[1 - i][k] = a;
    tick(); changed(); drawHands(0); drawHands(1);
  }
  function changed() { if (won) return; if (S.tally && !L.pick) { S.tally = null; } hush(true); S.asked = null; mood(); drawGap(); board(); }
  function drawGap() { const g = $('#gap'); g.hidden = !S.hands || L.cards.length > 1 || L.psst || L.code; if (!g.hidden) g.textContent = deg(E.gap(S.hands[0][0], S.hands[1][0])); }

  function gear(i) {
    const box = rooms[i].gear;
    if (L.code) { box.innerHTML = `<div class="pic" role="img" aria-label="${i ? 'What Toes sees' : 'The picture Fingers sends'}">${'<i></i>'.repeat(169)}</div>`; return; }
    if (L.plan) {
      box.innerHTML = '<div class="note"></div>';
      L.cards.forEach((c, k) => {
        const b = document.createElement('button'); b.onclick = () => {
          if (busy || won) return; const v = 1 - S.plan[i][k]; S.plan[i][k] = v; if (L.shared) S.plan[1 - i][k] = v; pluck(v ? 392 : 294, i ? .6 : -.6, .12, .15); changed(); notes();
        }; box.firstChild.append(b);
      }); return;
    }
    box.innerHTML = `<svg class="dial" viewBox="-90 -88 180 166">${A.watch()}${A.paw}</svg>`;
    const d = box.firstChild, g = d.querySelector('.hands');
    S.hands[i].forEach((_, k) => {
      const h = document.createElementNS(SVG, 'g'), c = L.cards[k]; h.setAttribute('class', 'hand' + (locked(i, k) ? ' locked' : '')); h.setAttribute('role', 'slider'); h.setAttribute('aria-valuemin', 0); h.setAttribute('aria-valuemax', 180);
      h.setAttribute('aria-label', `${i ? 'Toes' : 'Fingers'}’ ${c ? c + ' ' : ''}hand`); if (!locked(i, k)) h.setAttribute('tabindex', 0); else h.setAttribute('aria-disabled', 'true');
      h.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!s || busy || won) return; e.preventDefault(); turn(i, k, S.hands[i][k] + s * (e.shiftKey ? 15 : 2.5)); });
      g.append(h);
    });
    const angle = e => { const r = d.getBoundingClientRect(), s = r.width / 180; return Math.atan2(e.clientX - r.left - 90 * s, -(e.clientY - r.top - 88 * s)) * 180 / Math.PI; };
    let grab = null;
    d.onpointerdown = e => {
      if (busy || won) return; const p = angle(e), r = d.getBoundingClientRect(), far = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height * 88 / 166) > r.width * .14; let best = 1e9;
      S.hands[i].forEach((a, k) => {
        if (locked(i, k)) return; const head = Math.abs(((p - a + 540) % 360) - 180), q = Math.min(head, 180 - head + 25);
        if (q <= best) { best = q; grab = { k, off: a - p, last: p, sum: 0 }; }
      });
      if (!grab) { pluck(98, i ? .6 : -.6, .1, .1); return; }
      // A tap away from every hand brings the nearest one there.
      if (far && E.gap(p, S.hands[i][grab.k]) > 25) { grab.off = 0; turn(i, grab.k, p); }
      try { d.setPointerCapture(e.pointerId); } catch { /* gone already */ } e.preventDefault();
    };
    d.onpointermove = e => { if (grab && !busy && !won) turn(i, grab.k, angle(e) + grab.off); };
    d.onpointerup = d.onpointercancel = () => { grab = null; };
  }
  function notes() { if (L.plan) rooms.forEach((r, i) => [...r.gear.querySelectorAll('button')].forEach((b, k) => { const v = S.plan[i][k]; b.className = v ? '' : 'no'; b.innerHTML = A.card(L.cards[k]) + (v ? 'YES' : 'NO'); b.setAttribute('aria-label', `${i ? 'Toes' : 'Fingers'}, question ${L.cards[k]}: ${v ? 'yes' : 'no'}`); })); }

  /* ---------- the score board ---------- */
  const bar = (p, n, goal, cls = '') => `<div class="bar ${n ? cls : ''}"><i style="width:${n ? p * 100 : 0}%"></i>${goal ? `<u style="left:${goal * 100}%"></u>` : ''}</div><b>${n ? pct(p) : '–'}</b>`;
  function chart() {
    // Match rate against the angle between the hands, 0 to 90°.
    const W = $('#board').clientWidth || 358, H = parseInt(getComputedStyle($('#board')).getPropertyValue('--ch')) || 92, x = a => 30 + a / 90 * (W - 42), y = p => 6 + (1 - p) * (H - 24), g = L.goal;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart of how often the answers match at each angle">`;
    s += `<path d="M30 ${y(1)}V${y(0)}H${W - 8}" stroke="#6b5c50" stroke-width="2" fill="none"/>`;
    if (g) { const a = y(g.to + (g.from === g.to ? .06 : 0)), b = y(g.from - (g.from === g.to ? .06 : 0)); s += `<rect x="30" y="${a}" width="${W - 38}" height="${b - a}" fill="#3fd0a4" opacity=".38"/>`; }
    for (const [p, t] of [[1, '100%'], [.5, '50'], [0, '0']]) s += `<text x="26" y="${y(p) + 4}" text-anchor="end" style="font-size:11px">${t}</text>`;
    for (const a of [0, 30, 45, 60, 90]) s += `<text x="${x(a)}" y="${H - 2}" text-anchor="middle">${a}°</text>`;
    const path = f => Array.from({ length: 31 }, (_, i) => `${i ? 'L' : 'M'}${x(i * 3)} ${y(f(i * 3))}`).join('');
    if (L.line) s += `<path d="${path(a => 1 - a / 90)}" stroke="#ff7a5c" stroke-width="2" stroke-dasharray="5 5"/>`;
    if (won && (!L.pick || L.line) || L.free) s += `<path d="${path(E.cos2)}" stroke="${A.GOLD}" stroke-width="3" fill="none"/>`;
    s += `<line x1="${x(E.gap(S.hands[0][0], S.hands[1][0]))}" x2="${x(E.gap(S.hands[0][0], S.hands[1][0]))}" y1="${y(1)}" y2="${y(0)}" stroke="#fffaf0" stroke-dasharray="2 4"/>`;
    const dots = S.dots.slice().sort((a, b) => (a.pick === S.pick) - (b.pick === S.pick)); dots.forEach((d, i) => { const cur = d.pick === S.pick, last = cur && i === dots.length - 1; s += `<circle cx="${x(d.a)}" cy="${y(d.p)}" r="${last ? 6.5 : 4.5}" fill="${cur ? A.GOLD : '#8f8073'}"/>`; });
    const c = S.live ?? (S.tally && S.tally.n ? S.tally.win / S.tally.n : null);
    if (c !== null) { const a = E.gap(S.hands[0][0], S.hands[1][0]); s += `<text x="${a > 70 ? x(a) - 12 : x(a) + 12}" y="${Math.min(H - 24, Math.max(16, y(c) + (c > .5 ? 14 : -4)))}" text-anchor="${a > 70 ? 'end' : 'start'}" style="font:400 19px Skranji;fill:#fffaf0">${pct(c)}</text>`; }
    return s + '</svg>';
  }
  function trip() {
    const W = 358, m = S.far, w = 60 + m / 3000 * 230, a = W / 2 - w / 2, b = W / 2 + w / 2, t = S.us ?? 0, lit = Math.min(1, t * 300 / m) * w, inn = t >= L.far.us;
    const house = (x, c) => `<path d="M${x - 13} 48 V26 L${x} 15 L${x + 13} 27 V48Z" fill="${c}"/><rect x="${x - 5}" y="30" width="10" height="10" fill="${inn ? '#fffaf0' : A.INK}"/>`;
    return `<svg viewBox="0 0 ${W} 62" style="height:62px" aria-hidden="true"><path d="M0 49H${W}" stroke="#6b5c50" stroke-width="2"/>${t ? `<path d="M${a} 36H${a + lit}" stroke="${A.GOLD}" stroke-width="4" stroke-dasharray="9 5"/><circle cx="${a + lit}" cy="36" r="6" fill="${A.GOLD}"/>` : ''}${house(a, A.RED)}${house(b, A.TEAL)}
      <text x="${W / 2}" y="12" text-anchor="middle" style="fill:#fffaf0;font-size:14px">${S.us != null ? t.toFixed(1) + ' µs' + (inn ? ', answers in' : '') : ''}</text><text x="${W / 2}" y="62" text-anchor="middle" style="font-size:13px">${m} m apart</text></svg>`;
  }
  function board() {
    const b = $('#board');
    if (L.psst) {
      const list = (who, l) => `<div><span>${who}</span><p>${Array.from({ length: 20 }, (_, i) => `<i class="${l ? l[i] ? 'y' : 'n' : ''}"></i>`).join('')}</p></div>`;
      b.innerHTML = `<div class="lists" role="img" aria-label="${S.streak} right in a row${S.list ? `. Toes: ${S.list.filter(o => o.b).length} of 20 yes` : ''}${S.phoned ? `. ${S.list.filter(o => o.a === o.b).length} of 20 match` : ''}">${list('Fingers', S.phoned && S.list.map(o => o.a))}${list('Toes', S.list && S.list.map(o => o.b))}<div class="streak">${[0, 1, 2, 3, 4].map(i => `<s class="${i < S.streak ? 'on' : ''}"></s>`).join('')}</div></div>`; return;
    }
    if (L.code) {
      if (!b.querySelector('.keep')) {
        b.innerHTML = '<div class="keep"></div>';
        S.keys.forEach((k, i) => { const e = document.createElement('button'); e.onclick = () => { if (busy || won) return; k.keep = !k.keep; tick(); board(); }; const h = v => `<svg viewBox="0 0 30 30" aria-hidden="true"><path d="${v ? 'M22 5 L25 8 L8 25 L5 22Z' : 'M12.500 3 L17.500 3 L17.500 27 L12.500 27Z'}" fill="currentColor"/></svg>`; e.innerHTML = `<small>${i + 1}</small>${h(k.f)}${h(k.t)}`; e.setAttribute('aria-label', `Round ${i + 1}: Fingers ${k.f ? 'slanted' : 'upright'}, Toes ${k.t ? 'slanted' : 'upright'}`); b.firstChild.append(e); });
      }
      [...b.querySelectorAll('button')].forEach((e, i) => e.setAttribute('aria-pressed', !!S.keys[i].keep)); return;
    }
    if (L.wall) {
      if (!b.querySelector('.wall')) { b.innerHTML = '<div class="wall"></div>'; for (let i = 0; i < 8; i++) { const e = document.createElement('button'); e.onclick = () => { if (busy || won) return; S.plan = [0, 1].map(() => [4, 2, 1].map(m => i & m ? 0 : 1)); notes(); ask(); }; b.firstChild.append(e); } }
      const now = S.plan[0].reduce((n, v, k) => n + (v ? 0 : [4, 2, 1][k]), 0);
      [...b.querySelectorAll('button')].forEach((e, i) => { e.innerHTML = `<small>${[4, 2, 1].map(m => i & m ? 'NO' : 'YES').join(' ')}</small>${S.wall[i] == null ? '?' : pct(S.wall[i])}`; e.setAttribute('aria-pressed', i === now); }); return;
    }
    if (L.far && !(S.tally && S.tally.n)) {
      if (!b.querySelector('input')) { b.innerHTML = '<div id="far"><div></div><input type="range" min="100" max="3000" step="100" aria-label="Distance between the rooms in metres"></div>'; const r = b.querySelector('input'); r.value = S.far; r.oninput = () => { if (busy || won) { r.value = S.far; return; } S.far = +r.value; S.us = null; tick(); board(); }; }
      b.querySelector('#far > div').innerHTML = trip(); return;
    }
    const t = S.tally || E.tally(L), r = E.rate, g = L.goal;
    if (!L.rule && !L.together) { b.innerHTML = chart(); return; }
    if (L.together) { b.innerHTML = `<div class="rows"><div class="row total" style="--c:104px"><span>Same answer</span>${bar(t.win / t.n, t.n, 0, t.win === t.n ? 'good' : 'off')}</div></div>`; return; }
    if (L.rule === 'smooth') {
      const [s, d] = t.rows; b.innerHTML = `<div class="rows"><div class="row"><span>Same question,<br>same answer</span>${bar(r(s), s[0], 0, r(s) === 1 ? 'good' : 'off')}</div><div class="row total"><span>Different question,<br>different answer</span>${bar(r(d), d[0], g.over, r(d) > g.over ? 'good' : '')}</div></div>`; return;
    }
    b.innerHTML = '<div class="rows">' + t.rows.map((q, i) => { const x = i >> 1, y = i & 1; return `<div class="row"><span>${A.card(L.cards[x])}${A.card(L.cards[y])}<em>${i === 3 ? 'differ' : 'match'}</em>${S.hands ? `<em style="margin-left:auto;color:var(--dim)">${deg(E.gap(S.hands[0][x], S.hands[1][y]))}</em>` : ''}</span>${bar(r(q), q[0], 0)}</div>`; }).join('') + `<div class="row total"><span>Total</span>${bar(t.win / t.n, t.n, g.over, t.win / t.n > g.over ? 'good' : '')}</div></div>`;
  }

  /* ---------- asking ---------- */
  const source = () => { let s = L.pick ? L.pick.src[S.pick] : 'real'; return Array.isArray(s) ? E.sources[s[0]](s[1]) : E.sources[s]; };
  const snooze = async (ms, me) => { const t = performance.now(); while (!skip && me === run && performance.now() - t < ms) await wait(16); };
  async function ask() {
    if (busy || won) return; const me = ++run; busy = 1; skip = false; act(); hush(); mood(); S.live = null;
    S.source = source(); const all = Array.from({ length: L.n }, () => E.round(L, S, rand)), t = S.tally = E.tally(L);
    dog.classList.add('busy');
    if (L.far) { S.tally = null; $('#board').innerHTML = ''; const t0 = performance.now(), end = Math.max(L.far.us, S.far / 300) + .4; for (const i of [0, 1]) show(i, L.cards[rand() < .5 ? 0 : 1]); while (me === run && !skip && (S.us = (performance.now() - t0) / 420) < end) { if (S.us >= L.far.us && !rooms[0].say.classList.contains('on')) { show(0, null, 1); show(1, null, 1); say(0, 1); say(1, 1); } board(); await wait(16); } if (me !== run) return; S.us = end; board(); await snooze(500, me); if (me !== run) return; S.tally = t; }
    let k = 0; const demo = still || S.runs || L.wall || L.far ? (L.wall ? 0 : 1) : 3;
    for (; k < demo; k++) {
      const o = all[k]; hush(true); S.asked = null; await snooze(k ? 160 : 60, me); if (me !== run) return;
      show(0, L.cards[o.x]); show(1, L.cards[o.y]); S.asked = [o.x, o.y]; if (S.hands) { drawHands(0); drawHands(1); } await snooze(380, me); if (me !== run) return;
      show(0, null, o.a); show(1, null, o.b); say(0, o.a); say(1, o.b); await snooze(120, me); if (me !== run) return;
      if (L.goal && !(L.goal.from < 1 && !L.rule)) verdict(o.win); E.count(L, t, o); S.live = t.win / t.n; board(); await snooze(620, me); if (me !== run) return;
    }
    // Then the rest in a rush.
    $('#verdict').classList.remove('on'); S.asked = null; if (S.hands) { drawHands(0); drawHands(1); }
    const t0 = performance.now(), D = L.wall ? 450 : still ? 300 : 1300; let beat = 0;
    while (t.n < L.n) {
      const u = skip ? 1 : Math.min(1, (performance.now() - t0) / D), to = Math.max(t.n + 1, Math.floor(k + (L.n - k) * u * u)); while (t.n < Math.min(to, L.n)) E.count(L, t, all[t.n]);
      const o = all[t.n - 1]; if (!still && performance.now() > beat) { beat = performance.now() + 85; show(0, L.cards[o.x], o.a); show(1, L.cards[o.y], o.b); if (rand() < .6) { say(0, o.a); say(1, o.b); } }
      S.live = t.win / t.n; board(); await wait(16); if (me !== run) return;
    }
    S.live = null; S.runs = (S.runs || 0) + 1; busy = 0; dog.classList.remove('busy'); hush(true); finish(t);
  }
  function finish(t) {
    const p = t.win / t.n;
    if (S.hands && L.cards.length === 1) { S.dots.push({ a: E.gap(S.hands[0][0], S.hands[1][0]), p, pick: S.pick }); }
    if (L.wall) { const now = S.plan[0].reduce((n, v, k) => n + (v ? 0 : [4, 2, 1][k]), 0); S.wall[now] = E.rate(t.rows[1]); if (S.wall.filter(v => v != null).length === 8) return win(); mood('lose'); const left = 8 - S.wall.filter(v => v != null).length; tell(`${pct(S.wall[now])}. Not enough. ${left} ${left === 1 ? 'plan' : 'plans'} to go.`); board(); act(); return; }
    if (L.free) { tell(L.ask); board(); act(); return; }
    if (L.pick && L.pick.right) { tell(`${L.pick.tabs[S.pick]} matched ${pct(p)} of the time at ${deg(E.gap(S.hands[0][0], S.hands[1][0]))}.` + (p === 1 ? (L.line ? ' Fakes can do that too. Try other angles.' : ' Does it still hold if you turn both hands together?') : '')); board(); act(); return; }
    if (E.solved(L, t) && (!L.far || S.far >= L.far.need)) return win();
    mood('lose'); if (L.far) S.tally = null; tune([147, 139, 131], 130); tell(L.far ? `${pct(t.win / t.n)}, but light needs only ${(S.far / 300).toFixed(1)} µs for ${S.far} m. The answers take ${L.far.us} µs. “One watch could have told the other,” says the inspector.` : why(t)); board(); act();
  }
  function why(t) {
    const p = t.win / t.n, r = E.rate, g = L.goal;
    if (L.rule === 'smooth') return r(t.rows[0]) < 1 ? 'Caught! They gave different answers to the same question.' : L.plan ? 'They always agree, even when they shouldn’t. Change one answer.' : r(t.rows[1]) > .6 ? `${pct(r(t.rows[1]))}. Very close. Spread the three hands evenly over the half circle.` : `${pct(r(t.rows[1]))}. Hands that lie close together give the same answer too often. Spread them out.`;
    if (L.rule === 'moon') {
      const w = t.rows.map((q, i) => [r(q), i]).sort((a, b) => a[0] - b[0])[0], n = ['sun and sun', 'sun and moon', 'moon and sun', 'moon and moon'][w[1]];
      if (L.plan) return `${pct(p)}. More than one line is wrong. Start with ${n}.`;
      return `${pct(p)}. ` + (L.pick && p < .76 && p > .6 ? 'That is no better than a plan. Is it the hands, or the pair?' : w[1] === 3 ? 'Moon and moon is the weakest. Turn those two hands further apart.' : `The weakest is ${n}. Bring those two hands closer.`);
    }
    if (L.together) return `Matched ${pct(p)} of the time. On one question they still say different things.`;
    const a = deg(E.gap(S.hands[0][0], S.hands[1][0]));
    if (g.from === 1) return `Matched ${pct(p)} at ${a}. Turn the hands closer together.`;
    if (g.to === 0) return `Matched ${pct(p)} at ${a}. Turn the hands further apart.`;
    return `Matched ${pct(p)} at ${a}. That is ${p > g.to ? 'too often' : 'not often enough'}.`;
  }
  function win() {
    won = true; if (!L.free) { done.add(L.name); store.set('done', [...done]); }
    mood('win'); tell(L.done); $('#want').textContent = 'Solved'; board(); act(true); tune([196, 247, 294, 262, 330, 392, 494]);
  }
  const tell = s => { $('#msg').textContent = s; };

  /* ---------- special levels ---------- */
  function secret() { S.list = null; S.phoned = false; S.bit = +(rand() < .5); S.hands[0][0] = S.bit ? 90 : 0; door(true); }
  function door(shut) { const d = rooms[0].el.querySelector('.door'); if (d) d.classList.toggle('open', !shut); drawHands(0); }
  async function openWatches() {
    if (busy) return; const me = run; busy = 1; act(); S.phoned = false; const all = Array.from({ length: 20 }, () => E.round(L, S, rand)); S.list = [];
    for (let i = 0; i < 20; i++) { S.list.push(all[i]); show(1, null, all[i].b); if (i % 3 === 0) say(1, all[i].b); board(); await wait(still ? 10 : 55); if (me !== run) return; }
    busy = 0; hush(true); const y = all.filter(o => o.b).length; tell(`Toes’ watch said YES ${y} times out of 20. That is just chance. Is it STAY or RUN?`); act();
  }
  async function phone() {
    if (busy) return; const me = run; busy = 1; act(); tell('Ring, ring. The call travels at the speed of light, at best.'); for (let i = 0; i < 3; i++) { pluck(880, -.5, .06, .2, 'square'); await wait(330); if (me !== run) return; }
    busy = 0; S.phoned = true; const m = S.list.filter(o => o.a === o.b).length; tell(`Fingers reads out his list, nothing else. The two lists match in ${m} of 20 places.`); board(); act();
  }
  async function guess(g) {
    if (busy || !S.list) return; const me = run; busy = 1; act(); door(false); const ok = g === S.bit; S.streak = ok ? S.streak + 1 : 0; verdict(ok); mood(ok ? '' : 'lose'); board(); ok ? tune([262, 392]) : tune([147, 131]);
    tell(ok ? `Right. The hand was ${S.bit ? 'flat, so RUN' : 'upright, so STAY'}.` : `Wrong. The hand was ${S.bit ? 'flat, so RUN' : 'upright, so STAY'}. The count starts again.`);
    await wait(1500); if (me !== run) return; busy = 0; hush(true); mood(); if (S.streak >= 5) return win(); secret(); S.list = null; board(); act();
  }
  function paint(bits) { const p = [...rooms[1].gear.querySelectorAll('.pic i')]; bits.forEach((v, i) => { p[i].className = v ? 'x' : ''; }); }
  function newKeys() { do S.keys = Array.from({ length: 10 }, () => ({ f: +(rand() < .5), t: +(rand() < .5) })); while (![4, 5, 6].includes(S.keys.filter(k => k.f === k.t).length)); }
  async function decode() {
    if (busy) return; const me = run, kept = S.keys.filter(k => k.keep), wrong = S.keys.findIndex(k => k.keep && k.f !== k.t), miss = S.keys.filter(k => !k.keep && k.f === k.t).length;
    if (!kept.length) { tell('Tap the rounds to keep first.'); return; }
    busy = 1; act(); S.code = A.picture.map((v, i) => { const k = kept[i % kept.length], [a, b] = E.sources.real(k.f * 45, k.t * 45, rand); return { sent: v ^ a, got: v ^ a ^ b }; });
    paint(S.code.map(c => c.sent)); await wait(500);
    for (let i = 0; i < 169; i += 4) { if (me !== run) return; paint(S.code.map((c, j) => j <= i ? c.got : c.sent)); if (i % 12 === 0) tick(); await wait(16); }
    paint(S.code.map(c => c.got)); busy = 0;
    if (wrong < 0 && !miss) return win();
    mood('lose'); tell(wrong >= 0 ? `Full of mistakes. In round ${wrong + 1} the hands are 45° apart, so those answers match only by luck.` : `Clear, but you threw away ${miss} good ${miss === 1 ? 'round' : 'rounds'}, and pairs are expensive. Keep every round that is sure to match.`); act();
  }

  /* ---------- buttons ---------- */
  function act(focus) {
    const box = $('#act'); box.innerHTML = '';
    const add = (t, f, main, off) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (main) b.className = 'main'; b.disabled = !!off; box.append(b); return b; };
    if (won) { const last = li === LEVELS.length - 2; const b = add(last ? 'To the back room' : 'Next', () => load(li + 1), 1); if (focus) setTimeout(() => b.focus({ preventScroll: true }), 50); return; }
    if (L.psst) { if (!S.list || (busy && !S.phoned)) add('Open 20 watches', openWatches, 1, busy); else { add('Phone Fingers', phone, 0, busy || S.phoned); add('STAY', () => guess(0), 1, busy); add('RUN', () => guess(1), 1, busy); } return; }
    if (L.code) { add('Use the code', decode, 1, busy); return; }
    if (L.wall) { add('Ask 10,000 times', ask, 1, busy); return; }
    add(busy ? 'Asking…' : L.pick && L.pick.right ? 'Test this one' : `Ask ${L.n.toLocaleString('en')} times`, ask, 1, busy);
    if (L.pick && L.pick.right) add(L.pick.side, choose, 0, busy);
    const t = $('#tabs'); if (L.pick) [...t.children].forEach((b, i) => { b.setAttribute('aria-pressed', i === S.pick); b.disabled = !!busy; });
  }
  function choose() {
    if (busy || won) return; const ok = L.pick.src[S.pick] === L.pick.right; if (ok) return win();
    mood('lose'); tune([147, 139, 131], 130); const x = L.pick.src[S.pick];
    tell(x === 'plan' ? 'A fake! It sticks to the dashed line. A real pair bends above it between 0° and 45°.' : x === 'twins' ? 'A fake! It doesn’t even match every time at 0°.' : `The inspector was listening. This route is only perfect with both hands at ${x[1]}°.`);
  }

  function load(i) {
    run++; busy = 0; won = false; li = Math.max(0, Math.min(LEVELS.length - 1, i)); L = LEVELS[li]; store.set('at', li);
    S = { hands: L.hands && L.hands.map(h => h.slice()), plan: L.plan && L.plan.map(h => h.slice()), dots: [], wall: Array(8).fill(null), pick: 0, streak: 0, far: 300, us: null };
    document.querySelectorAll('.door').forEach(d => d.remove()); dog.classList.remove('busy'); hush(true); mood();
    if (L.psst) rooms[0].el.insertAdjacentHTML('beforeend', '<div class="door"><b>?</b><span>Fingers’ room</span></div>');
    $('#board').innerHTML = ''; $('#name').textContent = L.free ? L.name : `${li + 1}. ${L.name}`; $('#want').textContent = L.want; tell(L.ask);
    gear(0); gear(1); if (S.hands && !L.code) { drawHands(0); drawHands(1); } notes(); drawGap();
    if (L.psst) secret();
    if (L.code) { newKeys(); const p = [...rooms[0].gear.querySelectorAll('.pic i')]; A.picture.forEach((v, j) => { p[j].className = v ? 'x' : ''; }); paint(A.picture.map(() => +(rand() < .5))); }
    const t = $('#tabs'); t.innerHTML = ''; if (L.pick) L.pick.tabs.forEach((n, k) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { if (busy || won) return; S.pick = k; S.tally = null; mood(); tick(); board(); act(); }; t.append(b); });
    $('#hint').disabled = !!L.free; board(); act();
  }
  function hint() {
    if (busy || won) return; if (L.tip && (!L.goal || L.far || L.wall || S.hinted !== undefined && !L.goal)) return tell(L.tip);
    if (L.pick && L.pick.right) return tell(L.tip);
    if (L.plan) { for (const i of [0, 1]) for (let k = 0; k < L.cards.length; k++) if (S.plan[i][k] !== L.sol[i][k]) { S.plan[i][k] = L.sol[i][k]; if (L.shared) S.plan[1 - i][k] = L.sol[i][k]; changed(); notes(); return tell('One answer is now changed for you.'); } return tell('The plans are right. Ask away.'); }
    for (const i of [0, 1]) for (let k = 0; k < L.cards.length; k++) if (!locked(i, k) && S.hands[i][k] !== L.sol[i][k]) { S.hands[i][k] = L.sol[i][k]; if (L.linked) S.hands[1 - i][k] = L.sol[i][k]; changed(); drawHands(0); drawHands(1); return tell(`${i || L.linked ? L.linked ? 'The' : 'Toes’' : 'Fingers’'} ${L.cards[k] ? L.cards[k] + ' ' : ''}hand is now in a good place.`); }
    tell(L.pick ? L.tip : 'The hands are right. Ask away.');
  }

  const stage = $('#stage'); stage.addEventListener('pointerdown', () => { if (busy) skip = true; });
  $('#reset').onclick = () => load(li); $('#hint').onclick = hint;
  $('#sound').onclick = e => { soundOn = !soundOn; store.set('sound', soundOn); label(); if (soundOn) tune([196, 294]); };
  const label = () => { const b = $('#sound'); b.textContent = soundOn ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', soundOn); }; label();
  $('#helpB').onclick = () => $('#help').showModal();
  $('#levelsB').onclick = () => {
    const box = $('#list'); box.innerHTML = '';
    LEVELS.forEach((l, i) => {
      if (l.group || l.free) { const h = document.createElement('h3'); h.textContent = l.group || 'Free play'; box.append(h); }
      const b = document.createElement('button'); b.innerHTML = `<span>${l.free ? '' : i + 1}</span><span></span>${done.has(l.name) ? '<svg viewBox="0 0 22 22" role="img" aria-label="Solved"><path d="M1 11 L5 7 L9 12 L18 2 L21 6 L9 20Z" fill="#12948f"/></svg>' : ''}`; b.children[1].textContent = l.name;
      if (i === li) b.setAttribute('aria-current', 'true'); b.onclick = () => { $('#levels').close(); load(i); }; box.append(b);
    });
    $('#levels').showModal();
  };
  document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });
  const h = /^#(\d+)$/.exec(location.hash); load(h ? h[1] - 1 : store.get('at', 0));
})();
