// Brass Racket: drawing the action, the screens and the controls. The rules are in sim.js.
{
const { KEY, WEP, H } = Sim, $ = id => document.getElementById(id), glass = $('glass'), cv = $('view'), c = cv.getContext('2d'), panel = $('panel');
let store = { open: 0, best: [0, 0, 0, 0], easy: true, sound: true, auto: false };
try { store = { ...store, ...JSON.parse(localStorage.getItem('brassracket.v1') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('brassracket.v1', JSON.stringify(store)); } catch {} };
Sound.on = store.sound;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 380, S = null, sc = null, mode = 'title', mission = 0, fx = [], shake = 0, stop = 0, seen = 0, scarf = [], note = null, shown = 0;
const G = Art.get, spr = (s, x, y, flip) => { x = Math.round(x); y = Math.round(y); if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(s, -s.ox, y - s.oy); c.restore(); } else c.drawImage(s, x - s.ox, y - s.oy); };

// ---------- starting and ending ----------
function begin(i, m = 'play', o = {}) { mission = i; S = Sim.start(LEVELS[i], { W, easy: store.easy, ...o }); sc = Scenes.load(LEVELS[i]); fx = []; scarf = []; shake = 0; note = null; mode = m; seen = 0; }
function title() { begin(Math.random() * Math.min(4, store.open + 1) | 0, 'title', { easy: true, lives: 999 }); Sound.music('harbour'); menu(); }
function go(i, o) { begin(i, 'play', o); hide(); Sound.music(LEVELS[i].song); note = { a: `Mission ${i + 1}`, b: LEVELS[i].name, t: 150 }; }
const btn = (id, t, cls = '') => `<button id="${id}" class="${cls}">${t}</button>`;
function show(html, cls) { panel.innerHTML = html; panel.className = cls; panel.hidden = false; $('pause').hidden = true; document.body.classList.add('menu'); if (matchMedia('(hover:hover)').matches) panel.querySelector('button.big')?.focus(); }
function hide() { panel.hidden = true; $('pause').hidden = false; document.body.classList.remove('menu'); document.activeElement?.blur?.(); }
const sets = () => `<div class="sets">${btn('easy', store.easy ? 'Easy: 3 hearts' : 'Arcade: 1 hit')}${btn('auto', 'Auto fire: ' + (store.auto ? 'on' : 'off'))}${btn('sound', 'Sound: ' + (store.sound ? 'on' : 'off'))}</div>`;
function menu() { const all = store.open > 3; show(`<p class="lead">A marching band has taken the town and tied up every reader in it. Fetch the stapler.</p>${btn('play', store.open && !all ? `Play mission ${store.open + 1}` : 'Play', 'big')}<div class="maps">${LEVELS.map((l, i) => `<button id="m${i}" ${i > store.open ? 'disabled' : ''}><b>${i + 1}. ${l.name}</b><span>${i > store.open ? 'Locked' : store.best[i] ? 'Best ' + store.best[i].toLocaleString('en') : 'New'}</span></button>`).join('')}</div>${sets().replace('</div>', '<a href="/games/">More games</a></div>')}`, 'title'); }
function pause() { if (mode !== 'play') return; mode = 'pause'; show(`<h2>Paused</h2>${btn('resume', 'Keep going', 'big')}<ul class="how"><li><b>Up</b> aims up. <b>Down</b> ducks, or aims down in the air.</li><li>Stand close and fire to swing a book.</li><li>Jump into the bookmobile to drive it. Down and jump gets you out.</li></ul>${sets()}${btn('quit', 'Leave mission', 'plain')}`, 'box'); }
function finish() {
  const s = S, i = mission, bonus = s.freed * 1000, noDie = s.deaths ? 0 : 5000, total = s.score + noDie, best = total > store.best[i], pts = (s.freed === s.caps ? 2 : s.freed >= s.caps / 2 ? 1 : 0) + (s.deaths === 0 ? 2 : s.deaths < 3 ? 1 : 0), rank = ['Trainee', 'Assistant', 'Librarian', 'Head librarian', 'Legend of the stacks'][pts];
  mode = 'done'; store.best[i] = Math.max(store.best[i], total); store.open = Math.max(store.open, Math.min(4, i + 1)); keep();
  const lastOne = i === 3; show(`<h2>${lastOne ? 'Peace and quiet at last' : 'Mission clear'}</h2><dl><dt>Readers freed</dt><dd>${s.freed} of ${s.caps}</dd><dt>Bandsmen sent home</dt><dd>${s.kills}</dd><dt>${noDie ? 'Never went down' : 'Times down'}</dt><dd>${noDie ? '+5,000' : s.deaths}</dd><dt>Time</dt><dd>${Math.floor(s.f / 3600)}:${String(Math.floor(s.f / 60) % 60).padStart(2, '0')}</dd><dt>Score</dt><dd>${total.toLocaleString('en')}${best ? ' (best)' : ''}</dd></dl><p class="rank">${rank}</p>${lastOne ? '<p>The Maestro has a library card now, and three books out on whispering.</p>' : ''}${btn(lastOne ? 'quit' : 'next', lastOne ? 'Take a bow' : 'Next mission', 'big')}${btn('again', 'Play it again', 'plain')}`, 'box');
}
function over() { mode = 'over'; Sound.music(null); show(`<h2>Out of lives</h2><p>You keep your place. Your score starts again from zero.</p>${btn('cont', 'Continue here', 'big')}${btn('quit', 'Leave mission', 'plain')}`, 'box'); }
panel.addEventListener('click', e => { const id = e.target.closest('button')?.id; if (!id) return; Sound.wake(); Sound.play({ t: 'pick' });
  if (id === 'play') go(store.open > 3 ? 0 : store.open); else if (/^m\d/.test(id)) go(+id[1]); else if (id === 'resume') { mode = 'play'; hide(); } else if (id === 'quit') title(); else if (id === 'again') go(mission); else if (id === 'next') go(mission + 1, { wep: S.p.wep, ammo: S.p.ammo, bombs: S.p.bombs }); else if (id === 'cont') { Sim.carryOn(S); mode = 'play'; hide(); Sound.music(S.boss ? 'boss' : LEVELS[mission].song); }
  else { store[id] = !store[id]; if (id === 'sound') Sound.on = store.sound; keep(); $(id).textContent = id === 'easy' ? (store.easy ? 'Easy: 3 hearts' : 'Arcade: 1 hit') : (id === 'auto' ? 'Auto fire: ' : 'Sound: ') + (store[id] ? 'on' : 'off'); if (id === 'easy' && S && mode === 'pause') { S.easy = store.easy; S.p.hp = store.easy ? Math.max(S.p.hp, 1) : 1; } } });
$('pause').addEventListener('click', pause);

// ---------- things that fly about ----------
const add = (k, x, y, o = {}) => { if (fx.length < 260) fx.push({ k, x, y, vx: 0, vy: 0, g: 0, a: 0, life: 30, ...o }); }, R = (a, b) => a + Math.random() * (b - a);
const BRASS = ['#fff3a8', '#f7cb4d', '#dc9726', '#a5601a'], bits = (n, x, y, cols, v = 3) => { for (let i = 0; i < n; i++) { const a = R(0, 6.3), s = R(.6, v); add('bit', x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.4, g: .16, life: R(20, 50), col: cols[i % cols.length], s: R(1, 3.4) | 0 }); } };
function happen(e) {
  if (mode !== 'title') Sound.play(e);
  if (e.t === 'boom') { add('blast', e.x, e.y, { life: 27, z: e.r / 32 }); bits(e.r > 25 ? 10 : 5, e.x, e.y, ['#ffd23a', '#ff8a1e', '#4c4352']); shake = Math.max(shake, e.r / 8); if (e.r > 30) stop = 2; }
  if (e.t === 'bigboom') { for (let i = 0; i < 9; i++) add('blast', e.x + R(-60, 60), e.y + R(-50, 40), { life: 27, z: R(1, 1.9), wait: i * 4 }); bits(60, e.x, e.y, BRASS, 6); shake = 14; add('flash', 0, 0, { life: 12 }); }
  if (e.t === 'wreck') bits(26, e.x, e.y, e.k === 'pia' ? ['#8f3a26', '#fff', '#1c1018', '#dc9726'] : e.k === 'car' ? ['#1f8590', '#f4b92a', '#c22b2b', '#fff'] : BRASS, 4.5);
  if (e.t === 'spark') { add('star', e.x, e.y, { life: 6 }); bits(2, e.x, e.y, ['#fff6b8', '#f7cb4d'], 1.6); } if (e.t === 'clang') { add('star', e.x, e.y, { life: 9 }); bits(4, e.x, e.y, BRASS, 2.4); }
  if (e.t === 'ink') bits(5, e.x, e.y, ['#4c36b8', '#2b1e74', '#7c63e6'], 2); if (e.t === 'shield') { for (let i = 0; i < 2; i++) add('plate', e.x, e.y, { vx: e.dir * R(1, 2.5), vy: -R(2.5, 4), g: .17, life: 60 }); }
  if (e.t === 'die') { add('hat', e.x, e.y - 16, { vx: e.dir * R(.4, 1.6), vy: -R(2.6, 4), g: .16, life: 70, w: e.k === 'drum' }); for (let i = 0; i < 3; i++) add('note', e.x + R(-6, 6), e.y - 6, { vx: R(-.6, .6), vy: -R(.7, 1.5), life: 45, n: i & 1 }); }
  if (e.t === 'brolly') add('brolly', e.x, e.y + 8, { vx: .7, vy: -1.6, life: 70 }); if (e.t === 'crate') bits(12, e.x, e.y, ['#8f3a26', '#b95c34', '#8a4d2a'], 3); if (e.t === 'puff') add('puff', e.x, e.y, { life: 14 }); if (e.t === 'pop') { add('star', e.x, e.y, { life: 8 }); bits(3, e.x, e.y, ['#f695aa', '#fff'], 1.6); }
  if (e.t === 'shot') { add('muzzle', e.x, e.y, { life: 4, a: e.a }); if (e.k === 'T') add('bit', e.x - Math.cos(e.a) * 14, e.y, { vx: -Math.cos(e.a) * R(.6, 1.6), vy: -R(1.6, 2.6), g: .2, life: 26, col: '#f7cb4d', s: 1 }); }
  if (e.t === 'land' || e.t === 'thud' || e.t === 'jump') for (const s of [-1, 1]) add('dust', e.x + s * 5, e.y - 2, { vx: s * .6, vy: -.2, life: 14 }); if (e.t === 'stomp') { shake = 8; for (let i = -4; i < 5; i++) add('dust', e.x + i * 9, e.y - 3, { vx: i * .3, vy: -.5, life: 22 }); }
  if (e.t === 'free') add('say', e.x, e.y - 18, { vy: -.3, life: 60, s: 'Thank you!' }); if (e.t === 'whack') { add('star', e.x, e.y, { life: 12, big: 1 }); add('say', e.x, e.y - 24, { vy: -.4, life: 32, s: 'Shhh!' }); stop = 3; }
  if (e.t === 'get') { const n = e.k === 'bomb' ? '+10 books' : e.k === 'cake' ? (S.easy ? 'Cake! +1 heart' : 'Cake! 500') : e.k === 'fix' ? 'Repaired' : WEP[e.k].name + '!'; add('say', e.x, e.y - 24, { vy: -.4, life: 60, s: n, col: '#ffdf5c' }); }
  if (e.t === 'ouch' || e.t === 'carhit') { shake = 5; stop = 4; add('star', e.x, e.y, { life: 12, big: 1 }); } if (e.t === 'dead') { stop = 10; shake = 6; } if (e.t === 'empty') add('say', e.x, e.y - 48, { vy: -.4, life: 40, s: 'Empty!' }); if (e.t === 'car') add('say', e.x, e.y - 56, { vy: -.4, life: 50, s: 'All aboard' });
  if (e.t === 'boss') { note = { a: 'Boss', b: S.l.bossName, t: 130, red: 1 }; if (mode === 'play') Sound.music('boss'); } if (e.t === 'pillar') { shake = 4; bits(10, e.x, e.y - 4, ['#fff6b8', '#7c63e6'], 3); }
}
function fly() { for (const p of fx) { if (p.wait > 0) { p.wait--; continue; } p.a0 = (p.a0 || 0) + 1; p.vy += p.g; p.x += p.vx; p.y += p.vy; p.life--; if (p.g && p.y > Sim.groundAt(S.l, p.x) - 1 && p.vy > 0) { p.vy *= -.45; p.vx *= .6; p.y = Math.min(p.y, Sim.groundAt(S.l, p.x)); } } fx = fx.filter(p => p.life > 0); }
function drawFx(p, cam) {
  if (p.wait > 0) return; const x = Math.round(p.x - cam), y = Math.round(p.y), t = p.a0 || 0;
  if (p.k === 'blast') { const s = G(Art.blast, Math.min(8, t / 3 | 0)), w = 92 * p.z; c.drawImage(s, Math.round(x - w / 2), Math.round(y - w / 2), Math.round(w), Math.round(w)); }
  else if (p.k === 'bit') { c.fillStyle = p.col; c.fillRect(x, y, p.s, p.s); } else if (p.k === 'star') { const r = (p.big ? 9 : 4) - (t >> 2); c.fillStyle = '#fff6b8'; c.fillRect(x - r, y, r * 2 + 1, 1); c.fillRect(x, y - r, 1, r * 2 + 1); c.fillStyle = '#fff'; c.fillRect(x - r / 2 | 0, y - r / 2 | 0, r + 1, r + 1); }
  else if (p.k === 'hat') { c.save(); c.translate(x, y); c.rotate(Math.round(t * .22 * Math.sign(p.vx || 1) / .78) * .78); c.fillStyle = '#1c1018'; c.fillRect(-6, -7, 12, 13); c.fillStyle = p.w ? '#f0eff0' : '#352a44'; c.fillRect(-5, -6, 10, 10); c.fillStyle = '#f7cb4d'; c.fillRect(-5, 3, 10, 2); c.restore(); }
  else if (p.k === 'plate') { const w = Math.abs(Math.cos(t / 4)) * 12 + 1 | 0; c.fillStyle = '#1c1018'; c.fillRect(x - w - 1, y - 4, w * 2 + 2, 8); c.fillStyle = '#f7cb4d'; c.fillRect(x - w, y - 3, w * 2, 6); c.fillStyle = '#a5601a'; c.fillRect(x - 2, y - 1, 4, 3); }
  else if (p.k === 'note') spr(G(() => Art.shot('note', 0), 0, 'fxnote'), x, y); else if (p.k === 'brolly') spr(G(Art.brolly, 0), x, y); else if (p.k === 'puff' || p.k === 'dust') { const r = p.k === 'dust' ? 2 + p.life / 8 | 0 : p.life / 4 | 0; c.fillStyle = p.k === 'dust' ? 'rgba(255,240,215,.75)' : '#cfc6c4'; c.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); c.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); }
  else if (p.k === 'muzzle') { const up = Math.abs(Math.cos(p.a)) < .75, s = G(() => Art.flash(up), 0, 'flash' + up); if (up && Math.sin(p.a) > 0) { c.save(); c.translate(x, y); c.scale(1, -1); c.drawImage(s, -s.ox, -s.oy); c.restore(); } else spr(s, x, y, !up && Math.cos(p.a) < 0); }
  else if (p.k === 'say') Art.text(c, p.s, x, y, p.col || '#fff', 1); else if (p.k === 'flash') { c.fillStyle = `rgba(255,250,220,${calm ? .25 : p.life / 14})`; c.fillRect(0, 0, W, H); }
}

// ---------- drawing the action ----------
const phase = d => (d / 4.6 | 0) % 8;
function drawEnt(e, cam) {
  const x = e.x - cam, y = e.y; if (x < -80 || x > W + 80) return; let s; const lit = e.fl > 0 && !e.dead;
  if (Sim.soldier(e)) {
    if (e.dead) { if (e.dead > 45 && S.f & 2) return; s = G(Art.band, { t: e.t, dead: 1 }); spr(s, x, y + (e.landed ? 0 : -6), e.vx < 0); return; }
    if (e.t === 'par' && !e.on) { const w = Math.sin(S.f / 24 + e.c) * 3; spr(G(Art.brolly, 0), x + e.dir * 4 + w / 2, y - 34); spr(G(Art.band, { t: 'par', r: 2, p: 0 }), x, y, e.dir < 0); return; }
    const p = e.st === 9 ? 3 : e.st === 3 ? (e.c > 6 ? 4 : 2) : e.st === 2 ? (e.c > 12 ? 1 : 2) : 0; s = G(Art.band, { t: e.t, r: e.mv ? phase(S.f * 1.25 + e.max * 9 + (e.w * 3)) : -1, p, bare: e.t === 'cym' && e.shield <= 0 }); if (lit) s = Art.white(s); spr(s, x + (p === 4 && S.f & 2 ? 1 : 0), y, e.dir < 0);
    if (p === 4 && e.c > 6) Art.text(c, '!', x, y - 60, '#ffdf5c', 1, 2); return; }
  if (e.t === 'cap') { if (e.freed) { spr(G(Art.captive, -1), x, y - (e.freed > 70 ? Math.abs(Math.sin(e.freed / 4)) * 4 : 0), e.freed > 70); } else { spr(G(Art.captive, S.f >> 4 & 1), x, y); if ((S.f >> 5) % 3) Art.text(c, 'Help!', x, y - 46, '#fff', 1); } return; }
  if (e.t === 'crate') s = G(Art.crate, 0); if (e.t === 'barrel') s = G(Art.barrel, 0); if (e.t === 'pia') s = G(Art.piano, { r: e.mv ? (S.f >> 3) % 4 : 0, p: e.st === 3 && e.c < 20 ? 2 : 0 }); if (e.t === 'cop') s = G(Art.copter, { r: (S.f >> 1) % 4 });
  if (e.t === 'car') { s = G(Art.car, { r: 0, ang: 0, hurt: e.hp < 2 }); spr(s, x, y); if (!(e.cool > 0) && (S.f >> 4) % 3) { Art.text(c, 'Jump in', x, y - 66 + (S.f >> 4 & 1), '#ffdf5c', 1); } return; }
  spr(lit ? Art.white(s) : s, x + (lit && e.t !== 'cop' ? S.f & 1 : 0), y + (e.t === 'cop' ? -4 : 0), e.t === 'cop' && e.dir > 0);
}
function drawBoss(cam, back) {
  const b = S.boss; if (!b || b.gone || back !== (b.t === 'organ' || b.t === 'squeeze')) return; const x = b.x - cam, L = s => b.fl > 0 && !b.dead ? Art.white(s) : s, j = b.dead ? (S.f >> 1 & 1) * 3 - 1 : 0;
  if (b.t === 'oompah') spr(L(G(Art.oompah, { r: b.mv ? (S.f / 5 | 0) % 12 : -1, p: b.st === 2 ? 2 : b.st === 1 ? 1 : 0, f: b.st === 1 ? (b.c / 9 | 0) % 3 : 0, air: b.y < b.gy, mad: !!b.mad })), x + j, b.y, b.dir < 0);
  if (b.t === 'boomer') spr(L(G(Art.boomer, { r: (S.f >> 2) % 4, p: b.st === 2 && b.c < 34 && b.c > 14 ? 2 : 0, mad: !!b.mad })), x + j, b.y);
  if (b.t === 'squeeze') { const a = b.hx - cam + 22, z = x - 16, n = Math.max(4, Math.min(22, (z - a) / 9 | 0) + 2); spr(L(G(Art.squeezeBody, { r: S.f >> 3 & 1, p: b.st === 4 })), x + j, b.gy); for (let i = n; i >= 0; i--) { const t = i / n; spr(G(() => Art.fold(i & 1), 0, 'fold' + (i & 1)), a + (z - a) * t, b.hy + (b.gy - 6 - b.hy) * t + Math.sin(t * 3.14) * 6 * (n > 10)); } spr(L(G(Art.squeezeHead, { p: b.st === 2 || b.st === 4, mad: !!b.mad })), b.hx - cam + j + (b.st === 1 ? S.f & 1 : 0), b.hy); if (b.st === 1) Art.text(c, b.high ? 'Duck!' : 'Jump!', b.hx - cam - 8, b.hy - 60, '#ffdf5c', 1, 2); }
  if (b.t === 'organ') { spr(L(G(Art.organ, { r: b.st === 1 ? (S.f >> 3) % 3 : 0, p: b.st === 1 ? 1 : 0, mad: !!b.mad })), x + j, b.gy); if (!b.dead) spr(L(G(Art.maestro, { r: (S.f >> 3) % 4, p: b.st > 0 })), b.mx - cam, b.my); }
}
function drawMe(cam) {
  const p = S.p; if (S.over || p.inv > 0 && !p.dead && S.f >> 1 & 1 && p.inv < 200 && (p.inv > 100 || S.f >> 2 & 1)) return; const x = p.x - cam, y = p.y;
  if (p.car) { const s = G(Art.car, { r: (Math.abs(p.x) / 2 | 0) % 8, ang: Math.round(p.car.ang / 15) * 15, in: 1, b: Math.abs(p.vx) > .3 && p.on ? S.f >> 2 & 1 : 0, hurt: p.car.hp < 2 }); spr(s, x, y, p.dir < 0); return; }
  const q = { r: p.on && !p.crouch && Math.abs(p.vx) > .3 ? phase(p.run * 1.6) : -1, w: p.wep }; if (!p.on) q.air = p.vy < 0 ? 1 : 2; if (p.crouch) q.crouch = 1; else if (p.aim) q.aim = p.aim; if (p.rec > 1) q.rec = 1; if (q.r < 0 && p.on && !p.crouch) q.b = S.f >> 5 & 1; if (p.whack) { q.whack = p.whack > 10 ? 1 : p.whack > 7 ? 2 : 3; delete q.aim; delete q.rec; } else if (p.toss) { q.toss = p.toss > 9 ? 1 : 2; delete q.aim; } if (p.inv > 75 && p.hp < 3 && S.easy && p.inv <= 100) q.ouch = 1; if (S.win) q.grin = 1; if (p.dead) { q.dead = 1; q.r = -1; q.air = 1; }
  // scarf tail: a short rope that trails behind
  const ax = p.x - p.dir * 4, ay = y - (p.crouch ? 17 : 26); if (!scarf.length || Math.abs(scarf[0][0] - ax) > 40) scarf = Array.from({ length: 6 }, () => [ax, ay]); scarf[0] = [ax, ay]; for (let i = 1; i < 6; i++) { const a = scarf[i - 1], b = scarf[i]; b[1] += .55 + Math.sin(S.f / 6 + i) * .35; b[0] -= p.dir * .4; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; if (d > 3.2) { b[0] = a[0] + dx / d * 3.2; b[1] = a[1] + dy / d * 3.2; } }
  for (const [m, col] of [[1, '#1c1018'], [0, '']]) scarf.forEach(([a, b], i) => { c.fillStyle = col || (i & 1 ? '#cc8416' : '#ffdf5c'); c.fillRect(Math.round(a - cam) - 2 - m, Math.round(b) - 1 - m, 4 + m * 2, 3 + m * 2); });
  spr(G(Art.hero, q), x, y, p.dir < 0);
}
function drawShots(cam) {
  for (const i of S.items) if (i.life > 180 || i.life >> 2 & 1) spr(G(() => Art.item(i.k), 0, 'item' + i.k), i.x - cam, i.y - (i.vy ? 0 : Math.sin(S.f / 12) > 0 ? 1 : 0));
  for (const b of S.b) { const x = b.x - cam; if (b.k === 'book') spr(G(Art.book, (S.f >> 2) % 8), x, b.y); else if (b.k === 'shell') spr(G(() => Art.shot('cannon', S.f >> 2 & 1), 0, 'cannon' + (S.f >> 2 & 1)), x, b.y); else { const a = Math.round(Math.atan2(b.vy, b.vx) / .3927) * .3927, s = G(() => Art.shot(b.k), 0, 'me' + b.k); c.save(); c.translate(Math.round(x), Math.round(b.y)); c.rotate(a); c.drawImage(s, -13, -13); c.restore(); } }
  for (const s of S.s) { const x = s.x - cam;
    if (s.k === 'pillar') { const gy = Sim.groundAt(S.l, s.x); if (s.a < s.wait) { const on = s.a >> 2 & 1; c.fillStyle = on ? '#ffdf5c' : '#c22b2b'; c.fillRect(x - 13 | 0, gy - 3, 26, 3); for (let i = 0; i < 4; i++) c.fillRect(x - 13 + (i & 1) * 24 | 0, gy - 10 - (i >> 1) * 40, 2, 7); Art.text(c, '!', x + 1, gy - 26, on ? '#ffdf5c' : '#fff', 1, 2); } else { const w = s.a < s.wait + 26 ? 13 - (S.f & 1) : Math.max(1, 13 - (s.a - s.wait - 26) * 1.6) | 0; for (const [m, col] of [[1, '#4c36b8'], [.75, '#7c63e6'], [.45, '#fff']]) { c.fillStyle = col; c.fillRect(x - w * m | 0, 0, w * m * 2 | 0, gy); } } continue; }
    if (s.k === 'wave') { const f = S.f >> 2 & 1; for (const [r, col] of [[9, '#1c1018'], [7, '#dc9726'], [4, '#fff3a8']]) { c.fillStyle = col; c.beginPath(); c.moveTo(Math.round(x - r), Math.round(s.y + 5)); c.lineTo(Math.round(x + Math.sign(s.vx) * r * .7), Math.round(s.y - r * 1.5 - f * 2)); c.lineTo(Math.round(x + r), Math.round(s.y + 5)); c.fill(); } continue; }
    if (s.k === 'shell') { const a = Math.round(Math.atan2(s.vy, s.vx) / .785) * .785, q = G(() => Art.shot('shell'), 0, 'foeshell'); c.save(); c.translate(Math.round(x), Math.round(s.y)); c.rotate(a); c.drawImage(q, -13, -13); c.restore(); } else { const f = s.k === 'stick' ? (S.f >> 2) % 8 : S.f >> 3 & 1; spr(G(() => Art.shot(s.k, f), 0, 'foe' + s.k + f), x, s.y); }
    if (s.g && s.vy > 0) { const tx = s.x + s.vx * 6, gy = Sim.floorAt(S, tx, s.y); if (gy < 300 && gy - s.y > 10) { c.fillStyle = 'rgba(28,16,24,.35)'; c.fillRect(x + s.vx * 6 - 7 | 0, gy - 1, 14, 3); } } }
}
function hud() {
  const p = S.p, T = Art.text; T(c, String(S.score).padStart(6, '0'), 8, 7, '#fff', 0, 1);
  for (let i = 0; i < (S.easy ? 3 : 0); i++) { const x = 8 + i * 12, on = i < p.hp && !p.dead; c.fillStyle = '#1c1018'; c.fillRect(x, 19, 11, 6); c.fillRect(x + 1, 18, 9, 9); c.fillRect(x + 3, 26, 5, 3); c.fillStyle = on ? '#e4503a' : '#51425f'; c.fillRect(x + 1, 19, 4, 5); c.fillRect(x + 6, 19, 4, 5); c.fillRect(x + 2, 21, 7, 4); c.fillRect(x + 4, 25, 3, 2); if (on) { c.fillStyle = '#ffd0cc'; c.fillRect(x + 2, 20, 2, 1); } }
  T(c, 'x' + S.lives, S.easy ? 48 : 8, 19, '#ffdf5c');
  if (p.car) { T(c, 'Bookmobile', 8, 32, '#9be8cf'); for (let i = 0; i < 4; i++) { c.fillStyle = '#1c1018'; c.fillRect(8 + i * 11, 42, 10, 6); c.fillStyle = i < p.car.hp ? '#3fb8b0' : '#51425f'; c.fillRect(9 + i * 11, 43, 8, 4); } } else { T(c, WEP[p.wep].name, 8, 32, '#fff'); T(c, (p.ammo === Infinity ? '' : p.ammo + '  ') + 'Books ' + p.bombs, 8, 43, '#ffdf5c'); }
  if (mission === 0 && mode === 'play' && S.f > 160 && S.f < 640) { T(c, S.f < 400 ? 'Hold up to aim up' : 'Hold down to duck', W / 2, 62, '#fff', 1); }
  const b = S.boss; if (b && !b.gone) { const w = Math.min(180, W - 164), x = W - w - 46, y = 9; T(c, S.l.bossName, W - 46, 19, '#fff', 2); c.fillStyle = '#1c1018'; c.fillRect(x - 2, y - 2, w + 4, 9); c.fillStyle = '#5a0f1e'; c.fillRect(x, y, w, 5); c.fillStyle = b.mad ? '#ff8a1e' : '#f7cb4d'; c.fillRect(x, y, Math.ceil(w * b.hp / b.max), 5); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, y, Math.ceil(w * b.hp / b.max), 1); }
  if (S.go && S.go >> 3 & 1) { T(c, 'Go!', W - 46, 80, '#ffdf5c', 2, 3); c.fillStyle = '#1c1018'; c.beginPath(); c.moveTo(W - 40, 76); c.lineTo(W - 12, 91); c.lineTo(W - 40, 106); c.fill(); c.fillStyle = '#e4503a'; c.beginPath(); c.moveTo(W - 37, 81); c.lineTo(W - 18, 91); c.lineTo(W - 37, 101); c.fill(); }
  if (note) { const k = Math.min(1, (note.red ? 130 : 150) - note.t > 10 ? 1 : ((note.red ? 130 : 150) - note.t) / 10), k2 = Math.min(1, note.t / 10), y = 72, w = Math.round(W * Math.min(k, k2)); c.fillStyle = '#1c1018'; c.fillRect(0, y - 3, w, 50); c.fillStyle = note.red ? '#8e1a26' : '#14586a'; c.fillRect(0, y, w, 44); c.fillStyle = '#f7cb4d'; c.fillRect(0, y + 2, w, 1); c.fillRect(0, y + 41, w, 1); if (k === 1 && k2 === 1) { T(c, note.a, W / 2, y + 8, '#ffdf5c', 1); const big = note.b.length * 12 < W - 10 ? 2 : 1; T(c, note.b, W / 2, y + 20 + (big === 1 ? 4 : 0), '#fff', 1, big); } }
}
function draw() {
  const sh = calm ? 0 : shake; let cam = Math.round(S.cam); c.setTransform(1, 0, 0, 1, sh > .5 ? Math.round(R(-sh, sh) / 2) : 0, sh > .5 ? Math.round(R(-sh, sh) / 2) : 0); c.imageSmoothingEnabled = false;
  Scenes.draw(c, sc, cam, W, calm && !sc.layers.some(l => l.drift > 1) ? 0 : S.f); drawBoss(cam, true); const last = []; for (const e of S.e) (e.t === 'cap' || e.t === 'crate' || e.t === 'car' ? drawEnt : (e, k) => last.push(e))(e, cam); for (const e of last) drawEnt(e, cam); drawBoss(cam, false); drawMe(cam); drawShots(cam); for (const p of fx) if (p.k !== 'say' && p.k !== 'flash') drawFx(p, cam); for (const p of fx) if (p.k === 'say' || p.k === 'flash') drawFx(p, cam);
  if (sc.snow) for (let i = 0; i < 60; i++) { const k = 1 + i % 3 * .5, x = ((i * 97 + Math.sin(S.f / 50 + i) * 14 - S.cam * k - S.f * .3 * k) % W + W) % W, y = (i * 53 + S.f * .55 * k) % H; c.fillStyle = i % 3 ? '#fff' : '#b9b4e6'; c.fillRect(x | 0, y | 0, i % 3 ? 2 : 1, i % 3 ? 2 : 1); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (mode === 'title') { c.fillStyle = 'rgba(28,10,28,.42)'; c.fillRect(0, 0, W, H); const n = glass.dataset.shape === 'tall' ? 7 : 6, a = G(() => Art.logo('BRASS', n, Art.R.gold, Art.R.brown), 0, 'logoA' + n), b = G(() => Art.logo('RACKET', n, Art.R.gold, Art.R.brown), 0, 'logoB' + n), y = Math.round(calm ? 0 : Math.sin(shown / 40) * 2), tall = glass.dataset.shape === 'tall', x = W / 2; c.drawImage(a, Math.round(x - a.width / 2) - 12, (tall ? 30 : 10) + y); c.drawImage(b, Math.round(x - b.width / 2) + 6, (tall ? 84 : 56) + y); if (tall) { spr(G(Art.hero, { r: -1, w: 'T' }), 34, 208); spr(G(Art.band, { t: 'bug', r: -1, p: shown >> 4 & 1 }), W - 34, 208, true); spr(G(Art.band, { t: 'cym', r: -1, p: 0 }), W - 66, 208, true); } } else hud();
}

// ---------- clock ----------
function tick(k) {
  shown++; if (note && --note.t <= 0) note = null; if (shake > .4) shake *= .86; else shake = 0;
  if (mode === 'pause' || mode === 'over' || mode === 'done') return; if (stop > 0) { stop--; return; }
  if (mode === 'title') { k = Sim.bot(S); if (S.win > 60 || S.f > 60 * 75) { begin((mission + 1) % 4, 'title', { easy: true, lives: 999 }); return; } }
  else if (store.auto && Sim.bot && !(k & KEY.F)) { const p = S.p, t = (S.boss && !S.boss.dead && S.boss.t0 > 60) || S.e.some(e => !e.dead && !e.freed && e.t !== 'car' && e.t !== 'cap' && e.x > S.cam && e.x < S.cam + W && (p.aim === 1 ? Math.abs(e.x - p.x) < 40 : (e.x - p.x) * p.dir > -8)); if (t) k |= KEY.F; }
  Sim.step(S, k); for (const e of S.ev) happen(e); S.ev = []; fly();
  if (mode === 'play') { if (S.over) over(); else if (S.win === 20) Sound.fanfare(); else if (S.win > 190) finish(); }
}
let then = 0, debt = 0, manual = false;
function frame(t) { requestAnimationFrame(frame); if (manual) return; const d = Math.min(100, t - then); then = t; debt += d; let n = 0; pad(); while (debt >= 16.6 && n < 5) { tick(keys()); debt -= 16.667; n++; } if (n === 5) debt = 0; if (n) draw(); }

// ---------- controls: keyboard, touch, gamepad ----------
let kb = 0, gp = 0, gpWas = 0; const fingers = new Map();
const MAP = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, ArrowDown: 8, KeyS: 8, Space: 16, KeyK: 16, KeyX: 16, KeyJ: 32, KeyZ: 32, KeyL: 64, KeyC: 64 };
const keys = () => { let k = kb | gp; for (const f of fingers.values()) k |= f.k; return k; };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; Sound.wake(); if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Enter' && mode === 'play') { if (mode === 'play') pause(); else if (mode === 'pause' && e.code !== 'Enter') $('resume').click(); return; } const k = MAP[e.code]; if (k && mode === 'play') { kb |= k; e.preventDefault(); } else if (mode !== 'play' && /^Arrow/.test(e.code)) { const b = [...panel.querySelectorAll('button:not(:disabled)')], i = b.indexOf(document.activeElement); b[(i + (/Down|Right/.test(e.code) ? 1 : b.length - 1)) % b.length]?.focus(); e.preventDefault(); } });
addEventListener('keyup', e => { kb &= ~(MAP[e.code] || 0); });
function pad() { const g = navigator.getGamepads?.().find?.(q => q); if (!g) { gp = 0; return; } const b = i => g.buttons[i]?.pressed, [x = 0, y = 0] = g.axes; const k = (x < -.4 || b(14) ? 1 : 0) | (x > .4 || b(15) ? 2 : 0) | (y < -.5 || b(12) ? 4 : 0) | (y > .5 || b(13) ? 8 : 0) | (b(0) ? 16 : 0) | (b(2) || b(7) ? 32 : 0) | (b(1) || b(3) ? 64 : 0) | (b(9) ? 512 : 0); if (k & 512 && !(gpWas & 512)) mode === 'play' ? pause() : panel.querySelector('button.big')?.click(); if (mode !== 'play' && k & 16 && !(gpWas & 16)) panel.querySelector('button.big')?.click(); gpWas = k; gp = k & 127; }
const stick = $('stick'), knob = $('knob'), B = [['fire', 32], ['jump', 16], ['bomb', 64]].map(([id, k]) => ({ el: $(id), k }));
const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
function aimStick(f, x, y) { let dx = x - f.x, dy = y - f.y; const d = Math.hypot(dx, dy), m = f.r; if (d > m * 1.15) { f.x = x - dx / d * m * 1.15; f.y = y - dy / d * m * 1.15; dx = x - f.x; dy = y - f.y; } f.k = 0; if (d > m * .22) { const a = Math.abs(dx), b = Math.abs(dy); if (a > b * .5) f.k |= dx < 0 ? 1 : 2; if (b > a * .85) f.k |= dy < 0 ? 4 : 8; } const e = Math.min(d, m) / (d || 1); knob.style.transform = `translate(${dx * e * .6}px,${dy * e * .6}px)`; }
function press(f, x, y) { let k = 0; for (const b of B) { const [cx, cy, r] = mid(b.el); if (Math.hypot(x - cx, y - cy) < r * 1.22) k |= b.k; } if (!k) { let best = 1e9; for (const b of B) { const [cx, cy, r] = mid(b.el), d = Math.hypot(x - cx, y - cy) - r; if (d < best && d < 46) { best = d; k = b.k; } } } if (k === 16 && f.k & 32) k |= 32; f.k = k; } // sliding from fire to jump keeps firing
const light = () => { const k = keys(); for (const b of B) b.el.classList.toggle('on', !!(k & b.k)); };
const pads = $('pads');
document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || e.target.closest('button,a') || mode !== 'play') return; Sound.wake(); const f = { k: 0 }; if (e.clientX < innerWidth * .47) { const [cx, cy, r] = mid(stick); f.stick = true; f.r = r * .8; const inside = Math.hypot(e.clientX - cx, e.clientY - cy) < r; f.x = inside ? cx : e.clientX; f.y = inside ? cy : e.clientY; aimStick(f, e.clientX, e.clientY); } else press(f, e.clientX, e.clientY); fingers.set(e.pointerId, f); light(); });
document.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; f.stick ? aimStick(f, e.clientX, e.clientY) : press(f, e.clientX, e.clientY); light(); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.stick) knob.style.transform = ''; light(); });
for (const n of ['touchstart', 'touchmove']) document.addEventListener(n, e => { if (mode === 'play' && !e.target.closest('button,a')) e.preventDefault(); }, { passive: false });
for (const n of ['touchend', 'pointerup', 'click']) document.addEventListener(n, () => Sound.wake());
document.addEventListener('contextmenu', e => { if (e.pointerType !== 'mouse') e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault());
const away = () => { kb = 0; fingers.clear(); knob.style.transform = ''; light(); pause(); }; addEventListener('blur', () => { kb = 0; fingers.clear(); light(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); Sound.quiet(); } else if (store.sound) Sound.wake(); });

// ---------- fitting the screen: 216 dots high, 280 to 420 wide ----------
function fit() { const box = $('stage').getBoundingClientRect(), tall = innerHeight > innerWidth * .9; const w = Math.max(280, Math.min(420, Math.round(H * box.width / box.height))), k = Math.min(box.width / w, box.height / H); glass.style.width = Math.round(w * k) + 'px'; glass.style.height = Math.round(H * k) + 'px'; glass.dataset.shape = tall ? 'tall' : 'wide'; if (w !== W || cv.width !== w) { W = w; cv.width = W; cv.height = H; if (S) { S.W = W; } } if (S) draw(); }
new ResizeObserver(fit).observe($('stage')); addEventListener('resize', fit);
cv.height = H; title(); fit(); requestAnimationFrame(frame);
window.BrassRacket = { get S() { return S; }, get mode() { return mode; }, get store() { return store; }, set manual(v) { manual = v; }, go, tick(k) { tick(k); }, draw, finish, over, title, keys };
}
