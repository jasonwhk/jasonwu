// Cut to the Quick: the rules of the duel, the screens and the drawing of each moment.
const Quick = (() => {
const $ = id => document.getElementById(id), view = $('view'), c = view.getContext('2d'), panel = $('panel');
const RED = '#d3342a', INK = Art.INK, PAPER = Art.PAPER, YOU = 'mame';
// ms: how fast they draw. wait: seconds until the signal. tricks: fakes they may use. n: most fakes in one round
const FOES = [
  { id: 'ponta', name: 'Ponta', at: 'meadow', ms: 640, wait: [1.8, 4], tricks: [], n: 0, text: 'Innkeeper. Slow, and full of dumplings.' },
  { id: 'gama', name: 'Gama', at: 'pond', ms: 540, wait: [1.8, 5], tricks: ['twitch'], n: 1, text: 'Guards the pond. Twitches when he is nervous.' },
  { id: 'tsuru', name: 'Tsuru', at: 'bridge', ms: 470, wait: [1.8, 5], tricks: ['crow'], n: 1, text: 'Dancer. A crow crosses at the worst moment.' },
  { id: 'saru', name: 'Saru', at: 'spring', ms: 425, wait: [2, 5.5], tricks: ['leaf', 'shout'], n: 2, text: 'Bath attendant. Shouts, and shakes the tree.' },
  { id: 'kame', name: 'Kame', at: 'shore', ms: 385, wait: [4.5, 10], tricks: ['shout', 'twitch'], n: 1, text: 'Teacher, aged 104. In no hurry at all.' },
  { id: 'kitsune', name: 'Kitsune', at: 'bamboo', ms: 355, wait: [2, 6], tricks: ['blue', 'blue', 'crow'], n: 2, text: 'Trickster. Her sun is blue. Leave it alone.' },
  { id: 'inoshishi', name: 'Inoshishi', at: 'castle', ms: 330, wait: [1, 3.6], tricks: ['twitch', 'thunder'], n: 1, text: 'General. Has never waited for anyone.' },
  { id: 'karasu', name: 'Karasu', at: 'moon', ms: 305, wait: [1.6, 7], tricks: ['blue', 'crow', 'leaf', 'thunder', 'shout', 'twitch'], n: 3, text: 'The night wind. Knows every trick on the road.' }];
const DIFF = { gentle: 1.4, normal: 1, master: .8 }, KEY = 'cuttothequick.v1', DUR = { twitch: .3, crow: 1.1, leaf: 1.5, shout: .7, blue: .65, thunder: .35 };
const RANK = [[210, 'Lightning'], [250, 'Swallow'], [290, 'Cat'], [340, 'Trout'], [420, 'Tortoise in a good mood'], [1e9, 'Boiled noodle']], rank = ms => RANK.find(r => ms < r[0])[1];
const S = { won: { gentle: 0, normal: 0, master: 0 }, best: {}, train: 0, diff: 'normal', sfx: true, tune: true };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) Object.assign(S, o, { won: { ...S.won, ...o.won }, best: { ...o.best } }); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
let W = 1, H = 1, u = 1, gy = 1, dpr = 1, now = 0, last = 0, G = null, scene = 'meadow', back = null, backKey = '';
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); view.width = W * dpr; view.height = H * dpr; backKey = ''; }
function place() { gy = Math.round(H * (G ? .74 : H < 480 ? .74 : .68)); u = Math.min(W / 430, H / 640, 1.5); const k = scene + gy; if (k !== backKey) { backKey = k; back = Scenes.paint(scene, W, H, u, gy, dpr); } }
const show = (id, v) => { $(id).hidden = !v; }, say = t => { $('say').textContent = t; }, low = h => { $('low').innerHTML = h ? `<div>${h}</div>` : ''; };

/* ---- a duel ---- */
function start(kind, i = 0) {
  const f = kind === 'two' ? { id: 'kuro', name: 'Kuro', at: 'garden', wait: [1.8, 6], tricks: ['crow', 'leaf', 'blue', 'thunder'], n: 2 } : kind === 'train' ? { id: null, name: '', at: 'garden', wait: [1.6, 5], tricks: ['crow', 'leaf', 'blue'], n: 1 } : FOES[i];
  G = { kind, i, f, need: kind === 'two' ? 3 : 2, score: [0, 0], warn: [0, 0], round: 0, cuts: [], ph: '', best: 0 }; scene = f.at; show('home', false); panel.hidden = true; show('hud', true); show('sides', kind === 'two');
  $('n0').textContent = kind === 'train' ? '' : 'Mame'; $('n1').textContent = f.name; Sound.music(false); pips(); enter();
}
function pips() { const n = G.kind === 'train' ? 5 : G.need, dots = k => Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join(''); $('p0').innerHTML = dots(G.kind === 'train' ? G.cuts.length : G.score[0]); $('p1').innerHTML = G.kind === 'train' ? '' : dots(G.score[1]); }
const phase = p => { G.ph = p; G.ps = now; };
function enter() { G.round++; G.rt = [null, null]; G.win = null; phase('enter'); say(G.kind === 'train' ? `Cut ${G.cuts.length + 1} of 5` : G.score[0] === G.need - 1 && G.score[1] === G.need - 1 ? 'Last round' : `Round ${G.round}`); Sound.play('enter');
  low(G.round > 1 ? '' : G.kind === 'two' ? 'When the red sun appears, tap your half of the screen first. Tapping early is a foul.' : G.kind === 'train' ? 'Five cuts. When the red sun appears, tap as fast as you can.' : G.i === 0 ? 'Wait for the red sun, then tap anywhere. Tapping early is a foul.' : G.i === 1 ? 'From here on they try to trick you. Only the red sun counts.' : ''); }
function wait() {
  phase('wait'); say(''); low(''); G.fx = []; const f = G.f, T = G.T = R(...f.wait) * 1000, n = G.kind === 'train' && G.cuts.length < 2 ? 0 : Math.round(R(-.3, f.n + .3)); let at = R(700, 1500);
  for (let k = 0; k < n && f.tricks.length; k++) { const t = f.tricks[Math.random() * f.tricks.length | 0], d = DUR[t] * 1000; if (at + d + 350 > T) break; G.fx.push({ k: t, at, d }); at += d + R(500, 1700); }
  G.foeMs = f.ms ? f.ms * DIFF[S.diff] * R(.92, 1.08) : 1e9; G.beat = 0; Sound.wind(.10 + (f.at === 'pond' ? .08 : 0), { pond: 1700, shore: 700, moon: 330 }[f.at] || 420);
}
function foul(s, why) { G.by = s; G.warn[s]++; Sound.play('early'); Sound.wind(0); const two = G.kind === 'two', name = s ? G.f.name : 'Mame', lost = G.kind !== 'train' && G.warn[s] > 1;
  phase('foul'); say('Too soon!'); if (lost) { G.warn[s] = 0; G.score[1 - s]++; pips(); }
  low(`<b>${two ? name + ': ' : ''}${why ? 'Faster than anyone can react, so that was a guess' : 'The red sun was not out yet'}.</b><small>${G.kind === 'train' ? 'This cut does not count.' : lost ? 'Second foul. ' + (two ? name + ' loses' : 'You lose') + ' the round.' : 'A warning. The next foul loses the round.'}</small>`); }
function strike(win) { G.win = win; G.done = false; phase('strike'); Sound.wind(0); Sound.play(win < 0 ? 'clash' : 'slash'); G.last = win; }
function after() { // the fighters have passed each other: tell who won
  G.done = true; const w = G.win, two = G.kind === 'two', [a, b] = G.rt, ms = v => v == null ? 'no tap' : Math.round(v) + ' ms'; if (w < 0) { say('Blades cross!'); low('Exactly the same time. Once more.'); return; }
  if (G.kind === 'train') { G.cuts.push(Math.round(a)); pips(); say(Math.round(a) + ' ms'); Sound.play('drop'); return; }
  G.score[w]++; pips(); Sound.play('thump'); Sound.play(w && !two ? 'lose' : 'win'); let rec = false;
  if (!two && w === 0) { const o = S.best[G.f.id]; G.best = G.best ? Math.min(G.best, a) : a; if (!o || a < o) { S.best[G.f.id] = Math.round(a); rec = !!o; save(); } }
  say(two ? (w ? 'Kuro' : 'Mame') + ' is first' : w ? 'Too slow' : 'First cut!'); low(`<div class="times"><span>${two ? 'Mame' : 'You'}</span><b class="${rec ? 'best' : ''}">${rec ? 'Your record, ' : ''}${ms(a)}</b><span>${G.f.name}</span><b>${ms(b)}</b></div>`);
}
function next() { const [a, b] = G.score; if (G.kind === 'train' ? G.cuts.length >= 5 : Math.max(a, b) >= G.need) return end(); enter(); }
function tap(s, ts) {
  if (!G || !panel.hidden) return; const el = now - G.ps; if (!(Math.abs(performance.now() - ts) < 1500)) ts = performance.now();
  if (G.ph === 'wait') return foul(s); if (G.ph === 'foul') { if (el > 600) { G.score.some(v => v >= G.need) ? next() : G.warn[G.by] === 0 && G.kind !== 'train' ? enter() : wait(); } return; }
  if (G.ph === 'signal') { const rt = ts - G.t0; if (rt < 100) return foul(s, rt > 0); if (G.rt[s] == null) G.rt[s] = rt; if (G.kind !== 'two') resolve(); else G.hold ||= now; return; }
  if (G.ph === 'strike') { if (!G.done) { if (G.rt[s] == null && ts - G.t0 < 1500) G.rt[s] = ts - G.t0; return; } if (now - G.ps > 1900) G.win < 0 ? wait() : next(); }
}
function resolve() { const [a, b] = G.rt; if (G.kind === 'train') return strike(0); if (G.kind !== 'two') { G.rt[1] = G.foeMs; const d = (a ?? 1e9) - G.foeMs; return strike(Math.abs(d) < 5 ? -1 : d < 0 ? 0 : 1); } if (a != null && b != null && Math.abs(a - b) < 4) return strike(-1); strike((a ?? 1e9) < (b ?? 1e9) ? 0 : 1); }
function end() {
  const { kind, i, f, score } = G; phase('over'); say(''); low(''); show('sides', false); let h = '';
  if (kind === 'train') { const q = G.cuts, avg = Math.round(q.reduce((a, b) => a + b) / q.length), top = Math.min(...q), mx = Math.max(...q), old = S.train; if (!old || avg < old) { S.train = avg; save(); } h = `<h2>${rank(avg)}</h2><div class="bars">${q.map(v => `<div class="${v === top ? 'top' : ''}"><i style="width:${v / mx * 100}%"></i>${v} ms</div>`).join('')}</div><p><b>Average ${avg} ms.</b> ${!old ? 'That is the time to beat.' : avg < old ? `Your old best was ${old} ms.` : `Your best is ${old} ms.`}</p><div class="row"><button class="go" id="again">Train again</button><button id="quit">Home</button></div>`; Sound.play('win'); }
  else if (kind === 'two') h = `<h2>${score[0] > score[1] ? 'Mame' : 'Kuro'} wins, ${Math.max(...score)} to ${Math.min(...score)}</h2><div class="row"><button class="go" id="again">Again</button><button id="quit">Home</button></div>`;
  else { const won = score[0] > score[1], fin = i === FOES.length - 1; if (won) { S.won[S.diff] = Math.max(S.won[S.diff], i + 1); save(); }
    h = won ? `<h2>${fin ? 'The road is yours' : f.name + ' bows to you'}</h2><p>${G.best ? `Your fastest cut: ${Math.round(G.best)} ms.` : 'Won on fouls. It counts.'} ${fin ? S.diff === 'master' ? 'Nobody is faster than you.' : 'If you want them faster, there is a harder setting.' : ''}</p><div class="row">${fin ? '' : '<button class="go" id="on">Next: ' + FOES[i + 1].name + '</button>'}<button id="again">Again</button><button id="list">The road</button></div>` : `<h2>${f.name} was faster</h2><p>${S.diff === 'gentle' ? 'Keep your thumb resting just above the glass.' : 'If it feels impossible, Gentle in the settings gives you more time.'}</p><div class="row"><button class="go" id="again">Try again</button><button id="list">The road</button></div>`; }
  sheet(h, true); $('again').onclick = () => start(kind, i); if ($('on')) $('on').onclick = () => start('road', i + 1); if ($('quit')) $('quit').onclick = home; if ($('list')) $('list').onclick = road;
}
function pause() { if (!G || G.ph === 'over' || !panel.hidden) return; G.held = true; Sound.wind(0); sheet(`<h2>Paused</h2><div class="row"><button class="go" id="go">Carry on</button><button id="quit">Leave</button></div>`, true); $('go').onclick = () => { panel.hidden = true; G.held = false; if (G.ph === 'wait' || G.ph === 'signal') wait(); }; $('quit').onclick = () => G.kind === 'road' ? road() : home(); }

/* ---- screens ---- */
function sheet(h, isLow) { panel.innerHTML = `<div>${h}</div>`; panel.className = isLow ? 'low' : ''; panel.hidden = false; panel.scrollTop = 0; }
function home() { G = null; scene = 'meadow'; panel.hidden = true; show('hud', false); show('home', true); Sound.wind(0); Sound.music(true); }
function road() { G = null; scene = 'meadow'; show('hud', false); show('home', false); Sound.wind(0); Sound.music(true); const won = S.won[S.diff];
  sheet(`<header><h2>The road</h2><button id="back">Home</button></header><div class="cards">${FOES.map((f, i) => `<button class="card" data-i="${i}" ${i > won ? 'disabled' : ''}><canvas width="320" height="240"></canvas><span><h3>${i > won ? '?' : f.name}</h3>${i > won ? `Beat ${i === won + 1 ? FOES[i - 1].name : 'the others'} first.` : f.text}${i < won ? `<b>Beaten${S.best[f.id] ? ', ' + S.best[f.id] + ' ms' : ''}</b>` : ''}</span></button>`).join('')}</div>`);
  panel.querySelectorAll('.card').forEach((b, i) => { const f = FOES[i], x = b.querySelector('canvas').getContext('2d'), hid = i > won; x.drawImage(Scenes.paint(f.at, 320, 300, .5, 230, 1), 0, 0); x.save(); x.translate(320, 0); x.scale(-1, 1); Art.face(x, f.id, 160, 150, 1.3, hid ? INK : null, 'fierce'); x.restore(); b.onclick = () => { Sound.play('tap'); start('road', i); }; }); $('back').onclick = home; }
function settings() { const seg = (k, o) => `<div class="seg">${o.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(S[k]) === v}">${t}</button>`).join('')}</div>`;
  sheet(`<header><h2>Settings</h2><button id="back">Home</button></header><div style="max-width:440px"><b>Opponents</b>${seg('diff', [['gentle', 'Gentle'], ['normal', 'Normal'], ['master', 'Master']])}<b>Sound</b>${seg('sfx', [['true', 'On'], ['false', 'Off']])}<b>Music</b>${seg('tune', [['true', 'On'], ['false', 'Off']])}<p>Each of the three levels has its own road, so you start again at Ponta when you change it. Your times are kept.</p></div>`); show('home', false);
  $('back').onclick = home; panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const { k, v } = b.dataset; S[k] = k === 'diff' ? v : v === 'true'; save(); Sound.sfx = S.sfx; Sound.tune = S.tune; Sound.play('tap'); settings(); }); }

/* ---- drawing ---- */
function man(id, x, face, pose, o) { c.save(); c.translate(x, gy + 12 * u); c.fillStyle = o && o.flat ? o.flat : 'rgba(28,24,38,.28)'; c.beginPath(); c.ellipse(0, 1 * u, 74 * u, 8 * u, 0, 0, 7); if (!(o && o.flat)) c.fill(); c.scale(u * face, u); Art.fighter(c, id, pose, o); c.restore(); }
function text(t, x, y, s, k, rot = 0, line = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.font = `400 ${s}px Potta,"Hiragino Mincho ProN",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (line) { c.lineWidth = line; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(t, 0, 0); } c.fillStyle = k; c.fillText(t, 0, 0); c.restore(); }
function sun(k, col, mark) { const y = gy - 268 * u, r = 78 * u * (1 + .25 * (1 - ease(k * 9))); c.save(); c.translate(W / 2, y); c.fillStyle = PAPER; c.beginPath(); c.arc(0, 0, r + 9 * u, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.lineWidth = 4 * u; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, r + 9 * u, 0, 7); c.stroke(); c.restore(); text(mark, W / 2, y + 2 * u, 120 * u, '#fff'); }
function trick(f, k) { const cy = gy - 268 * u;
  if (f.k === 'blue') sun(k * .65, '#2f5d9b', '?');
  if (f.k === 'shout') { const x = W / 2 + 46 * u, y = gy - 228 * u; c.save(); c.translate(x, y); c.scale(ease(k * 6), ease(k * 6)); c.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, q = i % 2 ? 1 : .76; c.lineTo(Math.cos(a) * 84 * q * u, Math.sin(a) * 54 * q * u); } c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3.5 * u; c.strokeStyle = INK; c.stroke(); text('Now!', 0, 2 * u, 40 * u, INK, -.08); c.restore(); }
  if (f.k === 'crow') { const x = W * (1.15 - 1.3 * k), y = cy + Math.sin(k * 3.1) * 60 * u, fl = Math.sin(k * 26); c.save(); c.translate(x, y); c.scale(-1.5 * u, 1.5 * u); c.fillStyle = INK; c.beginPath(); c.moveTo(-44, 4); c.quadraticCurveTo(-10, -12, 24, -8); c.quadraticCurveTo(36, -14, 40, -4); c.lineTo(56, 0); c.lineTo(38, 5); c.quadraticCurveTo(10, 18, -20, 9); c.closePath(); c.fill(); c.beginPath(); c.moveTo(16, -4); c.quadraticCurveTo(-4, -20 - fl * 40, -36, -22 - fl * 46); c.lineTo(-28, -10 - fl * 24); c.lineTo(-40, -8 - fl * 18); c.lineTo(-16, 4); c.closePath(); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(34, -5, 2.4, 0, 7); c.fill(); c.restore(); }
  if (f.k === 'leaf') { c.save(); c.translate(W / 2 + Math.sin(k * 7) * 50 * u, -60 * u + k * (gy + 40 * u)); c.rotate(Math.sin(k * 7) * .9 + k * 2); c.scale(1.9 * u, 1.9 * u); c.beginPath(); Scenes.maple(c, 44); c.fillStyle = '#d8562b'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(0, -28); c.lineTo(0, 38); c.moveTo(0, 8); c.lineTo(-24, -20); c.moveTo(0, 8); c.lineTo(24, -20); c.stroke(); c.restore(); }
  if (f.k === 'thunder' && !calm.matches) { c.fillStyle = `rgba(255,255,255,${.55 * (1 - k)})`; c.fillRect(0, 0, W, H); } if (f.k === 'thunder') { const x = W * .5, y = gy - 390 * u; c.beginPath(); [[0, 0], [34, 0], [16, 62], [42, 58], [-16, 150], [0, 84], [-24, 86]].forEach(([a, b]) => c.lineTo(x + a * 1.2 * u, y + b * 1.2 * u)); c.closePath(); c.fillStyle = '#f4d35e'; c.fill(); c.lineWidth = 3 * u; c.strokeStyle = INK; c.stroke(); } }
function bars(k) { const h = H * .07 * ease(k) + 0; c.fillStyle = INK; c.fillRect(0, 0, W, h * 1.3); c.fillRect(0, H - h, W, h); }
function draw(dt) {
  place(); const t = now / 1000, cx = W / 2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(back, 0, 0, W, H); const d = Math.min(122 * u, W * .29), sky = () => Scenes.weather(c, scene, W, H, u, gy, t, dt, calm.matches);
  if (!G) { man(YOU, cx - d, 1, 'ready', { t }); man('ponta', cx + d, -1, 'ready', { t: t + .8 }); return sky(); }
  const el = now - G.ps, foe = G.f.id, tr = G.kind === 'train', right = (pose, o, x = cx + d) => { if (tr) { c.save(); c.translate(cx + 8 * u, gy + 12 * u); c.scale(u, u); Art.mat(c, o && o.cut); c.restore(); } else man(foe, x, -1, pose, o); };
  if (G.ph === 'enter') { const k = ease(el / 700), o = (1 - k) * W * .6; man(YOU, cx - d - o, 1, 'ready', { t }); right('ready', { t }, cx + d + o); sky(); bars(k); }
  else if (G.ph === 'wait' || G.ph === 'signal') { const on = G.ph === 'wait' ? G.fx.filter(f => el >= f.at && el < f.at + f.d) : [], tw = on.some(f => f.k === 'twitch' || f.k === 'shout'); man(YOU, cx - d, 1, 'ready', { t }); right(tw ? 'twitch' : 'ready', { t }); sky(); on.forEach(f => trick(f, (el - f.at) / f.d)); bars(1); if (G.ph === 'signal') sun(el / 1000, RED, '!'); }
  else if (G.ph === 'foul') { man(YOU, cx - d, 1, G.by === 0 ? 'twitch' : 'ready', { t }); right(G.by === 1 ? 'twitch' : 'ready', { t }); sky(); bars(1); const x = cx + (G.by ? 1 : -1) * d; text('早い', x, gy - 222 * u, 44 * u, '#fff', -.1, 8 * u); }
  else { const over = G.ph === 'over', w = over ? G.last : G.win, e = over ? 9999 : el, tie = w < 0; const win = 40 * u + ease(e / 1200) * 14 * u, lose = 96 * u, px = cx + (w === 1 ? lose : tr ? 96 * u : win), fx = cx - (w === 1 ? win : lose);
    if (e < 520) { c.fillStyle = tie ? '#2f5d9b' : RED; c.fillRect(0, 0, W, H); const f = { flat: INK }; if (tie) { man(YOU, cx - 62 * u, 1, 'cut', f); right('cut', f, cx + 62 * u); } else { right('cut', f, fx); man(YOU, px, 1, 'cut', f); } const k = ease(e / 130); c.fillStyle = PAPER; c.beginPath(); const y0 = gy - 40 * u, y1 = gy - 190 * u; c.moveTo(0, y0); c.lineTo(W * k, y0 + (y1 - y0) * k - 9 * u * (1 - e / 640)); c.lineTo(W * k, y0 + (y1 - y0) * k + 9 * u * (1 - e / 640)); c.closePath(); c.fill(); }
    else { const fall = e > 1150 && !tie, k = (e - 1150) / 1000, a = tie ? cx - 74 * u : px, b = tie ? cx + 74 * u : fx, half = (id, x, f) => { if (!fall) return; c.save(); c.translate(x, gy + 12 * u); c.scale(u * f, u); Art.halves(c, id, k); c.restore(); }, pose = s => tie ? 'cut' : fall && w !== s ? 'down' : 'cut';
      right(pose(1), { t, hat: !(fall && w === 0), cut: Math.max(0, (e - 1000) / 1000) }, b); man(YOU, a, 1, pose(0), { t, hat: !(fall && w === 1 && !tr) }); if (w === 0 && !tr) half(foe, b, -1); if (w === 1) half(YOU, a, 1); sky(); if (tie) { for (let i = 0; i < 9; i++) { const g = i * .7 + 1, r0 = 16 * u, r1 = (34 + 16 * (i % 3)) * u; c.lineWidth = 4 * u; c.strokeStyle = '#f4d35e'; c.beginPath(); c.moveTo(cx + Math.cos(g) * r0, gy - 92 * u + Math.sin(g) * r0); c.lineTo(cx + Math.cos(g) * r1, gy - 92 * u + Math.sin(g) * r1); c.stroke(); } }
      if (fall && !over && !tr) { const z = 1 + .7 * (1 - ease(k * 6)), x = cx, y = gy - 262 * u, r = 40 * u * z; c.save(); c.translate(x, y); c.rotate(-.07); c.fillStyle = RED; c.beginPath(); c.roundRect(-r, -r * 1.5, r * 2, r * 3, 8 * u); c.fill(); c.lineWidth = 4 * u; c.strokeStyle = PAPER; c.beginPath(); c.roundRect(-r * .86, -r * 1.38, r * 1.72, r * 2.76, 6 * u); c.stroke(); c.restore(); text('一', x - 1 * u, y - 25 * u, 46 * u * z, PAPER, -.07); text('本', x + 2 * u, y + 24 * u, 46 * u * z, PAPER, -.07); } } }
}
function step(ts) { const gap = ts - last; last = ts; now = ts; if (G && !G.held) { const el = now - G.ps;
    if (G.ph === 'enter' && el > (G.round > 1 ? 1300 : 2600)) wait();
    else if (G.ph === 'wait') { if (gap > 150) wait(); else { for (const f of G.fx) if (!f.on && el >= f.at) { f.on = true; Sound.play(f.k); } if (el > 900 + G.beat * 1500 && el < G.T - 300) { G.beat++; Sound.play('heart'); } if (el >= G.T) { phase('signal'); G.t0 = ts; G.hold = 0; Sound.wind(0); Sound.play('signal'); } } }
    else if (G.ph === 'signal') { if (gap > 150) wait(); else if (G.kind === 'two' ? G.hold && now - G.hold > 260 : el > G.foeMs + 16) resolve(); }
    else if (G.ph === 'strike' && !G.done && el > 1150) after(); }
  draw(Math.min(.05, gap / 1000)); }
function loop(ts) { step(ts); requestAnimationFrame(loop); }

/* ---- input ---- */
view.addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); if (G) tap(G.kind === 'two' && e.clientX > innerWidth / 2 ? 1 : 0, e.timeStamp); });
for (const n of ['pointerup', 'touchend', 'click']) addEventListener(n, () => Sound.wake(), { passive: true });
view.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.repeat) return; const k = e.key.toLowerCase(); if (k === 'escape') return pause(); if (!G || !panel.hidden || e.target.tagName === 'BUTTON' && G.ph === 'over') return; if (k === ' ' || k === 'enter' || k === 'a' || k === 'l') { e.preventDefault(); Sound.wake(); tap(G.kind === 'two' && k === 'l' ? 1 : 0, e.timeStamp); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.quiet(); } else Sound.wake(); });
addEventListener('resize', size); const btn = (id, f) => { $(id).onclick = e => { e.currentTarget.blur(); Sound.wake(); Sound.play('tap'); f(); }; };
btn('road', road); btn('two', () => start('two')); btn('train', () => start('train')); btn('set', settings); btn('pause', pause);
Sound.sfx = S.sfx; Sound.tune = S.tune; size(); home(); requestAnimationFrame(loop);
return { get G() { return G; }, S, FOES, start, home, road, settings, size, end, strike, phase, wait, foul };
})();
