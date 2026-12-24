'use strict';
// Shared by the sight reading games (each folder keeps its own copy): notes, names, staff drawing, and the pages around a round.
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const f = v => v.toFixed(1);
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function anim(ms, step) {
  if (calm.matches) { step(1); return Promise.resolve(); }
  return new Promise(done => {
    const t0 = performance.now();
    const tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); step(k); k < 1 ? requestAnimationFrame(tick) : done(); };
    requestAnimationFrame(tick);
  });
}

/* ---------- Notes ----------
   A note is { p, acc, staff }. p counts letters upward from C0, so middle C (C4) is 28.
   acc is the number of sharps (+) or flats (-). staff is 't' for treble or 'b' for bass. */
const LETTERS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11], SOL = ['Do','Re','Mi','Fa','Sol','La','Si'];
const TOPP = { t: 38, b: 26 }; // the letter on the top line of each staff
const midi = n => 12 + Math.floor(n.p / 7) * 12 + NATURAL[mod(n.p, 7)] + (n.acc || 0);
const isBlack = m => [1,3,6,8,10].includes(mod(m, 12));
function nameOf({ p, acc = 0 }) {
  const i = mod(p, 7), L = LETTERS[i], signs = (acc < 0 ? '♭' : '♯').repeat(Math.abs(acc));
  if (S.names === 'do') return SOL[i] + signs;
  if (S.names === 'en') return L + signs;
  if (L === 'B' && acc === -1) return 'B';
  const base = L === 'B' ? 'H' : L;
  if (acc >= 0) return base + 'is'.repeat(acc);
  if (L === 'A' || L === 'E') return acc === -1 ? L + 's' : L === 'A' ? 'Asas' : 'Eses';
  return base + 'es'.repeat(-acc);
}
const ORD = ['first','second','third','fourth','fifth'];
function place(n) { // where a note sits, in the words a teacher would use
  const i = n.p - TOPP[n.staff] + 8, staff = n.staff === 't' ? 'treble staff' : 'bass staff';
  if (i >= 0 && i <= 8) return `${i % 2 ? 'in' : 'on'} the ${ORD[i >> 1]} ${i % 2 ? 'space' : 'line'} of the ${staff}`;
  const out = i < 0 ? -i : i - 8, side = i < 0 ? 'below' : 'above';
  if (out === 1) return `just ${side} the ${staff}`;
  return `${out % 2 ? side : 'on'} the ${ORD[(out >> 1) - 1]} ledger line ${side} the ${staff}`;
}

/* ---------- Drawing a staff: top is the y of its top line, sp the gap between two lines ---------- */
const glyph = (g, x, y, k, cls = 'ink') => `<path class="${cls}" transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})" d="${GLYPHS[g]}"/>`;
const lines = (x0, x1, top, sp, cls = 'ln') => [0,1,2,3,4].map(i => `<line class="${cls}" x1="${f(x0)}" x2="${f(x1)}" y1="${f(top + i * sp)}" y2="${f(top + i * sp)}"/>`).join('');
const clef = (st, x, top, sp) => glyph(st === 't' ? 'treble' : 'bass', x, top + (st === 't' ? 3 : 1) * sp, sp);
const yAt = (n, top, sp) => top + (TOPP[n.staff] - n.p) * sp / 2;
function ledgers(n, x, top, sp, half = sp) {
  let o = ''; const T = TOPP[n.staff];
  const one = p => { const y = f(top + (T - p) * sp / 2); o += `<line class="led" x1="${f(x - half)}" x2="${f(x + half)}" y1="${y}" y2="${y}"/>`; };
  for (let p = T + 2; p <= n.p; p += 2) one(p);
  for (let p = T - 10; p >= n.p; p -= 2) one(p);
  return o;
}

/* ---------- What is remembered ---------- */
const S = { names: 'en', best: {}, hard: {}, opt: {} }; // hard: how often each question was missed lately
/* ---------- The pages around a round ---------- */
const Kit = (() => {
  let C, timer;
  const save = () => { try { localStorage.setItem(C.store, JSON.stringify(S)); } catch {} };
  const say = t => { $('msg').textContent = t; };
  const stars = got => [1, 2, 3].map(k => C.star(k <= got)).join('');
  function show(id) {
    clearInterval(timer);
    for (const p of ['menu', 'game', 'result']) $(p).hidden = p !== id;
    document.body.className = id === 'game' ? 'playing' : '';
    $('where').textContent = ''; $('leave').hidden = id === 'menu'; $('out').hidden = id !== 'menu' || self !== top;
    scrollTo(0, 0);
  }
  function menu() {
    C.stop(); save(); show('menu');
    const next = C.levels.findIndex(l => !l.seconds && !(S.best[l.id] > 1));
    $('levels').innerHTML = C.levels.map((l, i) => {
      const b = S.best[l.id] || 0;
      return `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span><div class="got"${l.seconds ? '' : ` role="img" aria-label="${b} of 3 ${C.starName}"`}>${l.seconds ? (b ? `Best ${b}` : '') : stars(b)}</div></button></li>`;
    }).join('');
  }
  function start(level) {
    show('game'); $('where').textContent = level.name;
    $('marks').hidden = !!level.seconds; $('clock').hidden = !level.seconds;
    Piano.wake(); C.start(level);
  }
  function clock(seconds, end) { // time stands still while the page is out of sight
    let left = seconds * 1000, seen = performance.now(); clearInterval(timer);
    const bar = $('clock').firstElementChild; bar.style.width = '100%';
    timer = setInterval(() => {
      const t = performance.now(); if (!document.hidden) left -= Math.min(400, t - seen);
      seen = t; bar.style.width = Math.max(0, left / seconds / 10) + '%';
      if (left <= 0) { clearInterval(timer); end(); }
    }, 100);
  }
  const marks = (list, n) => { $('marks').innerHTML = Array.from({ length: n }, (_, i) => `<li class="${list[i] || (i === list.length ? 'now' : '')}"></li>`).join(''); };
  // r: { score, big, got, tell, hard: [html] }. got is 1 to 3; in a race the score itself is kept.
  function finish(level, r) {
    const i = C.levels.indexOf(level), old = S.best[level.id] || 0, now = level.seconds ? r.score : r.got;
    if (now > old) S.best[level.id] = now;
    save(); show('result'); $('where').textContent = level.name;
    $('score').textContent = r.big; $('stars').hidden = !!level.seconds || !r.got; $('stars').innerHTML = stars(r.got);
    const hard = (r.hard || []).slice(0, 4);
    $('tell').textContent = (level.seconds ? (r.score > old ? (old ? `Your best yet. Before, it was ${old}.` : 'That is your first score to beat.') : old ? `Your best is ${old}.` : "Nothing yet. Have another go.") : r.tell)
      + (hard.length ? ' These were tricky, so they will come back more often:' : '');
    $('hard').innerHTML = hard.map(h => `<li>${h}</li>`).join('');
    const next = C.levels[i + 1], on = next && !level.seconds && r.got > 1;
    $('then').innerHTML = (on ? `<button class="go" data-i="${i + 1}">Next: ${next.name}</button><button data-i="${i}">Play again</button>` : `<button class="go" data-i="${i}">Play again</button>${next ? `<button data-i="${i + 1}">Next: ${next.name}</button>` : ''}`) + '<button data-i="-1">All levels</button>';
    $('score').focus({ preventScroll: true });
  }
  const grade = (first, n) => { const slips = n - first; return slips < 2 ? 3 : slips <= n / 4 ? 2 : 1; };
  function pick(pool, idOf, g) { // what you have missed comes up more often, and never the same one twice running
    g.asked ||= {};
    const list = pool.length > 1 ? pool.filter(n => idOf(n) !== g.last) : pool;
    const w = list.map(n => (1 + 2 * (S.hard[idOf(n)] || 0)) / (1 + 2 * (g.asked[idOf(n)] || 0)) ** 2);
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < list.length - 1 && (r -= w[i]) > 0) i++;
    const id = g.last = idOf(list[i]); g.asked[id] = (g.asked[id] || 0) + 1;
    return list[i];
  }
  const missed = id => { S.hard[id] = Math.min(3, (S.hard[id] || 0) + 1); };
  const knew = id => { if (S.hard[id]) S.hard[id]--; };
  function init(conf) { // { store, levels, star(on), starName, start(level), stop() }
    C = conf;
    try { // same note names as in the Staff Reader
      const o = JSON.parse(localStorage.getItem('staff-reader')); if (['en','de','do'].includes(o?.names)) S.names = o.names;
    } catch {}
    try {
      const o = JSON.parse(localStorage.getItem(C.store)) || {};
      if (['en','de','do'].includes(o.names)) S.names = o.names;
      for (const k of ['best', 'hard']) for (const [i, v] of Object.entries(o[k] || {})) if (Number.isFinite(v)) S[k][i] = v;
      for (const [i, v] of Object.entries(o.opt || {})) if (typeof v === 'boolean') S.opt[i] = v;
    } catch {}
    const go = e => { const b = e.target.closest('[data-i]'); if (b) +b.dataset.i < 0 ? menu() : start(C.levels[b.dataset.i]); };
    $('levels').onclick = go; $('then').onclick = go; $('leave').onclick = menu;
    $('names').value = S.names; $('names').onchange = e => { S.names = e.target.value; menu(); };
    for (const c of document.querySelectorAll('[data-opt]')) { c.checked = !!S.opt[c.dataset.opt]; c.onchange = () => { S.opt[c.dataset.opt] = c.checked; save(); }; }
    $('reader').hidden = self !== top; // the link only works on the homepage
    menu();
  }
  return { init, say, clock, marks, finish, grade, pick, missed, knew, save };
})();
