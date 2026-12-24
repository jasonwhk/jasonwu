'use strict';
{
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const NAMES = ['', 'Minor 2nd', 'Major 2nd', 'Minor 3rd', 'Major 3rd', 'Perfect 4th', 'Tritone', 'Perfect 5th', 'Minor 6th', 'Major 6th', 'Minor 7th', 'Major 7th', 'Octave'];
// Tunes that begin with, or are known for, each leap.
const UP = { 2: 'Frère Jacques', 3: 'Greensleeves', 4: 'When the Saints Go Marching In', 5: 'Amazing Grace', 7: 'Twinkle Twinkle', 9: 'My Bonnie', 12: 'Over the Rainbow' };
const DOWN = { 1: 'Für Elise', 2: 'Mary Had a Little Lamb', 3: 'Hey Jude', 4: 'Swing Low, Sweet Chariot', 5: 'Eine kleine Nachtmusik' };
const LEVELS = [
  { id: 'big', name: 'Small, big, huge', about: 'Three leaps that are easy to tell apart', set: [2, 7, 12] },
  { id: 'first', name: 'The bright ones', about: '3rd, 5th or octave', set: [4, 7, 12] },
  { id: 'four', name: 'Close together', about: '2nd, 3rd, 4th or 5th', set: [2, 4, 5, 7] },
  { id: 'mood', name: 'Sun or shade', about: 'Major 3rd or minor 3rd?', set: [3, 4] },
  { id: 'scale', name: 'Up the scale', about: 'Every leap in a major scale', set: [2, 4, 5, 7, 9, 11, 12] },
  { id: 'down', name: 'Downhill', about: 'The second note is lower', set: [2, 3, 5, 7, 12], dir: -1 },
  { id: 'both', name: 'Up or down', about: 'You never know which way', set: [2, 3, 4, 5, 7, 9, 12], dir: 0 },
  { id: 'all', name: 'Every ledge', about: 'All twelve leaps', set: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
];
const N = 10;

/* ---------- Sound: a soft plucked tone ---------- */
let ctx, out, wave;
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
    wave = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .45, .22, .12, .05, .03]));
  }
  return ctx.state === 'running' ? Promise.resolve() : Promise.race([ctx.resume().catch(() => {}), wait(1000)]);
}
function tone(midi, len = 1.3) {
  const t = ctx.currentTime + .02, o = ctx.createOscillator(), g = ctx.createGain();
  o.setPeriodicWave(wave); o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.8, t + .008);
  g.gain.setTargetAtTime(.25, t + .01, .18); g.gain.setTargetAtTime(0, t + len * .7, .16);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .8);
  o.onended = () => g.disconnect();
}

/* ---------- Drawing ---------- */
const GOAT = `<g stroke-linecap="round" stroke-linejoin="round"><path d="M-17 -20L-19 -3M-9 -20L-8 -3" stroke="#d9cbd6" stroke-width="6"/><path d="M13 -20L12 -3M20 -22L22 -3" stroke="#fff" stroke-width="6"/><path d="M-19 -2V0M-8 -2V0M12 -2V0M22 -2V0" stroke="#2e1538" stroke-width="7"/><path d="M-25 -30Q-32 -34 -30 -40Q-24 -38 -21 -36Q0 -42 14 -36L24 -50Q32 -56 39 -48L46 -41Q46 -35 38 -35L32 -35Q30 -18 18 -15Q-4 -10 -20 -16Q-27 -22 -25 -30Z" fill="#fff"/><path d="M-24 -24Q-22 -15 -8 -13Q14 -11 24 -19Q10 -17 0 -18Q-16 -18 -24 -24Z" fill="#e8dbe6"/><path d="M34 -35L36 -26L40 -35Z" fill="#e8dbe6"/><path d="M27 -51Q18 -70 4 -62" fill="none" stroke="#8a5a4a" stroke-width="6"/><path d="M31 -53Q26 -72 12 -70" fill="none" stroke="#a87560" stroke-width="5"/><path d="M24 -48L14 -46Q17 -40 25 -43Z" fill="#e8dbe6"/><circle cx="34" cy="-45" r="2.6" fill="#2e1538"/></g>`;
const PEAKS = (h, w = 400) => `<rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="292" cy="${h * .24}" r="${h * .13}" fill="#ffe45c"/>`
  + `<path d="M0 ${h * .62}L70 ${h * .36}L120 ${h * .5}L200 ${h * .22}L290 ${h * .52}L340 ${h * .42}L400 ${h * .58}V${h}H0Z" fill="#ef7f86"/>`
  + `<path d="M200 ${h * .22}L236 ${h * .34}L214 ${h * .33}L200 ${h * .39}L184 ${h * .33}L168 ${h * .33}Z" fill="#fff3e6"/>`
  + `<path d="M0 ${h * .78}L90 ${h * .55}L170 ${h * .74}L260 ${h * .56}L400 ${h * .8}V${h}H0Z" fill="#b34a76"/>`;
const SKY = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb199"/><stop offset="1" stop-color="#ffdcae"/></linearGradient></defs>';
const slab = (y, right) => `<g ${right ? 'transform="translate(400) scale(-1 1)"' : ''}><path class="slab" d="M-6 ${y}H186Q196 ${y + 3} 190 ${y + 12}L176 ${y + 28}Q90 ${y + 36} -6 ${y + 30}Z" fill="#5b2a5e"/><path d="M-6 ${y - 3}H184Q194 ${y - 2} 192 ${y + 5}Q176 ${y + 9} 164 ${y + 5}Q150 ${y + 10} 132 ${y + 5}Q110 ${y + 9} 92 ${y + 5}Q66 ${y + 10} 44 ${y + 5}Q20 ${y + 9} -6 ${y + 5}Z" fill="#79b04b"/></g>`;
const label = (t, y, right) => `<text x="${right ? 388 : 12}" y="${y + 24}" text-anchor="${right ? 'end' : 'start'}">${t}</text>`;

let q = null, spot = {}, at = {};
function drawScene() {
  // As tall as the space left on the screen, so that every ledge is in view.
  const svg = $('scene'), room = svg.clientWidth ? 400 * (innerHeight - (innerWidth < 760 ? 196 : 76)) / svg.clientWidth : 600;
  const H = innerWidth < 760 ? Math.max(490, Math.min(620, room)) : 600, gap = (H - 118) / 12;
  svg.setAttribute('viewBox', `0 0 400 ${H.toFixed()}`);
  const y = s => q.dir > 0 ? H - 48 - s * gap : 70 + s * gap;
  spot = {};
  const place = (s, i) => { spot[s] = { x: i % 2 ? 252 : 148, y: y(s), right: i % 2 === 1 }; return spot[s]; };
  const b = place(0, 0);
  const rows = q.set.map((s, i) => {
    const p = place(s, i + 1);
    return `<g class="ledge" data-s="${s}" role="button" tabindex="0" aria-label="${NAMES[s]} ${q.dir > 0 ? 'up' : 'down'}"><rect x="${p.right ? 200 : 0}" y="${p.y - 18}" width="200" height="56" fill="transparent"/>${slab(p.y, p.right)}${label(NAMES[s], p.y, p.right)}</g>`;
  });
  $('scene').innerHTML = SKY + PEAKS(H) + `<g class="base">${slab(b.y, false)}${label('Start', b.y, false)}</g>` + rows.join('') + `<g id="goat" pointer-events="none">${GOAT}</g>`;
  put(b.x, b.y, 1);
}
function put(x, y, face) { at = { x, y, face }; $('goat').setAttribute('transform', `translate(${x} ${y - 2}) scale(${face * .92} .92)`); }
function hop(s) {
  const a = { ...at }, b = spot[s], face = b.x === a.x ? a.face : b.x > a.x ? 1 : -1;
  if (calm.matches) { put(b.x, b.y, -face); return Promise.resolve(); }
  const T = 460, t0 = performance.now(), high = Math.min(a.y, b.y) - 36, g = $('goat');
  return new Promise(done => {
    const step = now => {
      const k = Math.min(1, (now - t0) / T);
      if (!g.isConnected) return done();
      const c = 2 * high - (a.y + b.y) / 2; // curve that peaks a little above the higher ledge
      put(a.x + (b.x - a.x) * k, (1 - k) ** 2 * a.y + 2 * k * (1 - k) * c + k * k * b.y, face);
      if (k < 1) requestAnimationFrame(step); else { put(b.x, b.y, -face); done(); }
    };
    requestAnimationFrame(step);
  });
}

/* ---------- Playing ---------- */
let best = {};
try { best = JSON.parse(localStorage.getItem('goat-leap')) || {}; } catch {}
let game = null, turn = 0, busy = false;
const say = t => { $('msg').textContent = t; };
const flag = c => `<svg viewBox="0 0 30 34"><path d="M5 33V2" stroke="#2e1538" stroke-width="3" stroke-linecap="round"/><path d="M6 3L28 10L6 18Z" fill="${c === 1 ? '#d3263f' : c === 0 ? '#ffd9c2' : 'none'}" stroke="#2e1538" stroke-width="2" stroke-linejoin="round" opacity="${c === undefined ? .35 : 1}"/></svg>`;
function drawFlags() {
  $('flags').innerHTML = Array.from({ length: N }, (_, i) => flag(game.log[i])).join('');
  $('flags').setAttribute('aria-label', `Leap ${Math.min(N, game.log.length + 1)} of ${N}`);
}
async function listen() {
  const mine = ++turn;
  await audio(); if (mine !== turn) return;
  tone(q.root, 1); await wait(850); if (mine !== turn) return;
  tone(q.root + q.dir * q.size, 1.5);
}
function start(i) {
  const def = LEVELS[i];
  game = { i, def, log: [], mix: {}, last: 0 };
  $('menu').hidden = $('out').hidden = $('end').hidden = true;
  $('game').hidden = $('leave').hidden = $('hear').hidden = $('msg').hidden = false;
  $('where').textContent = def.name; scrollTo(0, 0); ask();
}
function ask() {
  const { def, last } = game, dir = def.dir === 0 ? (rnd(2) ? 1 : -1) : def.dir || 1;
  let size; do size = def.set[rnd(def.set.length)]; while (size === last && (def.set.length > 2 || rnd(2)));
  game.last = size;
  q = { set: def.set, dir, size, root: (dir > 0 ? 53 : 65) + rnd(12), slips: 0 };
  busy = false; drawScene(); drawFlags();
  say(def.dir === 0 ? `This one goes ${dir > 0 ? 'up' : 'down'}. How far?` : 'The goat sings its own ledge, then the one it wants. Which is it?');
  listen();
}
async function guess(s) {
  const el = $('scene').querySelector(`[data-s="${s}"]`);
  if (busy || el.classList.contains('gone')) return;
  busy = true; const mine = ++turn, name = NAMES[s];
  await audio(); await hop(s); if (mine !== turn) return;
  tone(q.root + q.dir * s, 1.3);
  if (s === q.size) {
    el.classList.add('right'); game.log.push(q.slips ? 0 : 1); drawFlags();
    const like = (q.dir > 0 ? UP : DOWN)[s];
    say(`${name}. ${like ? `Think of ${like}.` : 'Good leap.'}`);
    await wait(2100); if (mine !== turn) return;
    return game.log.length < N ? ask() : finish();
  }
  q.slips++; const pair = [s, q.size].sort((a, b) => a - b).join(); game.mix[pair] = (game.mix[pair] || 0) + 1;
  el.classList.add('gone'); el.setAttribute('aria-label', name + ', ruled out');
  say(`${name} is too ${s > q.size ? 'far' : 'short'}. Listen once more.`);
  await wait(900); if (mine !== turn) return;
  await hop(0); if (mine !== turn) return;
  await wait(350); if (mine !== turn) return;
  busy = false; listen();
}
const star = '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/>';
const stars = n => `<div class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'got' : ''}">${star}</svg>`).join('')}</div>`;
function finish() {
  const { i, def, log, mix } = game, good = log.reduce((a, b) => a + b, 0), s = good === N ? 3 : good >= 8 ? 2 : good >= 5 ? 1 : 0;
  if (!(best[def.id] >= s)) { best[def.id] = s; try { localStorage.setItem('goat-leap', JSON.stringify(best)); } catch {} }
  turn++; busy = true;
  const worst = Object.keys(mix).sort((a, b) => mix[b] - mix[a])[0]?.split(','), next = s && LEVELS[i + 1];
  $('hear').hidden = $('msg').hidden = true; $('end').hidden = false;
  $('end').innerHTML = `<b tabindex="-1">${s ? 'At the top' : 'Nearly there'}</b>${stars(s)}<p>${good} of ${N} on the first leap.${worst ? ` ${NAMES[worst[0]]} and ${NAMES[worst[1]].toLowerCase()} got mixed up.` : ''}</p>`
    + `<div>${next ? `<button class="go" data-do="next">Next climb: ${next.name}</button>` : ''}<button data-do="again" class="${next ? '' : 'go'}">Climb again</button>${worst ? '<button data-do="pair">Hear those two</button>' : ''}</div>`;
  $('end').onclick = async e => {
    const act = e.target.closest('button')?.dataset.do;
    if (act === 'next') start(i + 1);
    if (act === 'again') start(i);
    if (act === 'pair') {
      const mine = ++turn, dir = def.dir === -1 ? -1 : 1, root = dir > 0 ? 57 : 69; await audio();
      for (const w of worst) { for (const n of [root, root + dir * w]) { if (mine !== turn) return; tone(n, .9); await wait(750); } await wait(450); }
    }
  };
  $('end').querySelector('b').focus({ preventScroll: true }); scrollTo(0, 0);
}
function menu() {
  turn++; game = null;
  $('menu').hidden = $('out').hidden = false; $('game').hidden = $('leave').hidden = true; $('where').textContent = '';
  const next = Math.max(0, LEVELS.findIndex(l => !best[l.id]));
  $('levels').innerHTML = LEVELS.map((l, i) => `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span>${stars(best[l.id] || 0)}</button></li>`).join('');
  scrollTo(0, 0);
}
const pick = e => { const g = e.target.closest('.ledge'); if (g) guess(+g.dataset.s); };
$('scene').addEventListener('click', pick);
$('scene').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
$('hear').onclick = () => { if (!busy) listen(); };
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); };
$('leave').onclick = menu;
$('poster').innerHTML = SKY + PEAKS(230) + slab(196, false) + slab(128, true) + `<path d="M150 150Q200 40 246 78" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 12" stroke-linecap="round"/><g transform="translate(118 194) scale(1.35)">${GOAT}</g>`;
menu();
}
