'use strict';
{
const INK = '#3a1508';
const span = (staff, a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ p: a + i, acc: 0, staff }));
const idOf = n => n.staff + n.p;
const L = p => nameOf({ p });
const LEVELS = [
  { id: 'ta', name: 'One rung up', about: 'Just above the treble staff', pool: span('t', 39, 42), n: 10, tip: () => `Each short line is a rung. On the first rung sits ${L(40)}, on the second ${L(42)}.` },
  { id: 'tb', name: 'Under the fence', about: 'Just below the treble staff', pool: span('t', 25, 29), n: 10, tip: () => `The first line underground is middle ${L(28)}. The next one down is ${L(26)}.` },
  { id: 'bb', name: 'Deep dig', about: 'Just below the bass staff', pool: span('b', 13, 17), n: 10, tip: () => `Bass clef now. The first line underground is ${L(16)}, the next one down ${L(14)}.` },
  { id: 'ba', name: 'The low tree', about: 'Just above the bass staff', pool: span('b', 27, 31), n: 10, tip: () => `Still the bass clef. The first rung is middle ${L(28)}, the second ${L(30)}.` },
  { id: 'all2', name: 'Whole garden', about: 'Up and down, treble and bass', pool: [...span('t', 25, 29), ...span('t', 39, 42), ...span('b', 13, 17), ...span('b', 27, 31)], n: 14, tip: () => 'Check the clef first, then count rungs.' },
  { id: 't4', name: 'Tall ladder', about: 'High notes, up to four lines above', pool: [...span('t', 41, 46), ...span('b', 30, 34)], n: 12, tip: () => `Rungs skip a letter each time. Treble: ${[40, 42, 44, 46].map(L).join(' ')}. Bass: ${[28, 30, 32, 34].map(L).join(' ')}.` },
  { id: 'b4', name: 'Long roots', about: 'Low notes, up to four lines below', pool: [...span('t', 22, 26), ...span('b', 10, 14)], n: 12, tip: () => `Going down, treble: ${[28, 26, 24, 22].map(L).join(' ')}. Bass: ${[16, 14, 12, 10].map(L).join(' ')}.` },
  { id: 'all4', name: 'Big harvest', about: 'Everything, up to four lines each way', pool: [...span('t', 22, 29), ...span('t', 39, 46), ...span('b', 10, 17), ...span('b', 27, 34)], n: 18, tip: () => 'Every apple and every turnip in the garden.' },
  { id: 'rain', name: 'Before the rain', about: 'One minute to fill the basket', pool: [...span('t', 24, 29), ...span('t', 39, 44), ...span('b', 12, 17), ...span('b', 27, 32)], seconds: 60, tip: () => 'Go!' },
];

/* ---------- Pictures ---------- */
// Fruit is as big as a note head: one unit is one staff space.
const apple = `<path d="M.1 -.42Q.1 -.75 .3 -.95" fill="none" stroke="${INK}" stroke-width=".12" stroke-linecap="round"/><path d="M.18 -.66Q.5 -1.1 .95 -.86Q.72 -.42 .18 -.66Z" fill="#4f8a2b" stroke="${INK}" stroke-width=".07"/>
  <path d="M0 -.4C.3 -.56 .72 -.46 .7 0S.3 .56 0 .46C-.3 .56 -.7 .46 -.7 0S-.3 -.56 0 -.4Z" fill="#d2301f"/><path d="M.42 -.46C.62 -.4 .7 -.22 .7 0C.7 .46 .3 .56 0 .46C.4 .36 .56 0 .42 -.46Z" fill="#a51d12"/><ellipse cx="-.36" cy="-.14" rx=".13" ry=".17" fill="#ff9d86"/>
  <path d="M0 -.4C.3 -.56 .72 -.46 .7 0S.3 .56 0 .46C-.3 .56 -.7 .46 -.7 0S-.3 -.56 0 -.4Z" fill="none" stroke="${INK}" stroke-width=".09"/>`;
const turnip = `<path d="M-.1 -.44Q-.5 -.8 -.42 -1.15Q-.1 -.95 0 -.5Q.06 -1 .42 -1.15Q.5 -.75 .1 -.44Z" fill="#5f9a35" stroke="${INK}" stroke-width=".07" stroke-linejoin="round"/>
  <path d="M0 -.48C.5 -.52 .74 -.3 .7 0C.64 .34 .26 .44 .08 .5L.02 .82L-.06 .5C-.26 .44 -.64 .34 -.7 0C-.74 -.3 -.5 -.52 0 -.48Z" fill="#fff6ea"/><path d="M0 -.48C.5 -.52 .74 -.3 .7 0Q.3 -.14 0 0T-.7 0C-.74 -.3 -.5 -.52 0 -.48Z" fill="#b0418a"/>
  <path d="M0 -.48C.5 -.52 .74 -.3 .7 0C.64 .34 .26 .44 .08 .5L.02 .82L-.06 .5C-.26 .44 -.64 .34 -.7 0C-.74 -.3 -.5 -.52 0 -.48Z" fill="none" stroke="${INK}" stroke-width=".09" stroke-linejoin="round"/>`;
// The badger looks to the right; its paw reaches to 0,0. About 100 units tall, feet at y 62.
function badger(mood = 'calm', load = '') {
  const eye = mood === 'glad' ? `<path d="M-58 -28Q-53 -36 -48 -28" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>` : `<circle cx="-53" cy="-29" r="5" fill="#fff"/><circle cx="-51.6" cy="-29" r="2.8" fill="${INK}"/>`;
  return `<path d="M-98 40Q-122 44 -118 26Q-108 18 -94 28Z" fill="#8d8a94"/>
    <path d="M-104 60Q-108 -8 -72 -10Q-40 -8 -38 60Z" fill="#8d8a94"/><path d="M-62 -8Q-40 -4 -38 60H-58Q-50 24 -62 -8Z" fill="#6f6c78"/>
    <path d="M-100 34H-40L-38 58H-104Z" fill="#2f6fa8"/><path d="M-90 -4L-82 38M-56 -4L-52 38" stroke="#2f6fa8" stroke-width="8"/><circle cx="-82" cy="36" r="3.4" fill="#ffd08a"/><circle cx="-53" cy="36" r="3.4" fill="#ffd08a"/>
    <path d="M-104 56H-76V64H-108Q-110 58 -104 56ZM-66 56H-38Q-30 58 -32 64H-66Z" fill="${INK}"/>
    <path d="M-62 14Q-34 20 -6 2" fill="none" stroke="#6f6c78" stroke-width="13" stroke-linecap="round"/><circle cx="-5" cy="2" r="8" fill="${INK}"/>${load}
    <circle cx="-88" cy="-52" r="9" fill="${INK}"/><circle cx="-88" cy="-52" r="4" fill="#fff"/>
    <path d="M-104 -30C-106 -58 -72 -64 -54 -52C-40 -44 -24 -28 -19 -20C-14 -12 -24 -8 -32 -8C-60 0 -102 2 -104 -30Z" fill="#fff"/>
    <path d="M-92 -52C-76 -44 -50 -34 -26 -26C-24 -20 -34 -18 -44 -18C-66 -18 -88 -26 -101 -44Q-98 -50 -92 -52Z" fill="${INK}"/>
    <ellipse cx="-20" cy="-18" rx="6.5" ry="5.5" fill="${INK}"/>${eye}
    ${mood === 'glad' ? `<path d="M-52 -12Q-42 -2 -30 -10Q-40 -14 -52 -12Z" fill="#a51d12"/>` : mood === 'oops' ? `<path d="M-48 -5Q-40 -12 -32 -8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M-50 -10Q-40 -4 -31 -9" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`}
    <path d="M-106 -46Q-84 -76 -44 -54L-50 -48Q-80 -62 -106 -46Z" fill="#d9a441"/><path d="M-94 -56Q-92 -84 -70 -80Q-52 -76 -54 -56Q-74 -68 -94 -56Z" fill="#f0c25e"/><path d="M-94 -56Q-74 -68 -54 -56L-54 -62Q-74 -74 -94 -62Z" fill="#a51d12"/>`;
}
const basket = (x, y, k, n) => { // n pieces are in it
  const spots = [[-22, -34], [0, -37], [22, -34], [-11, -48], [11, -48], [0, -60]];
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})">${spots.slice(0, n).reverse().map(([a, b], i) => `<g transform="translate(${a} ${b}) scale(17)">${i % 2 ? turnip : apple}</g>`).join('')}
    <path d="M-42 -30H42L33 0H-33Z" fill="#c98a3c"/><path d="M14 -30H42L33 0H8Z" fill="#a86c28"/><path d="M-38 -19H38M-35 -9H35M-22 -30L-18 0M0 -30V0M22 -30L18 0" stroke="#7d4a18" stroke-width="2.5"/><rect x="-46" y="-35" width="92" height="9" rx="4.5" fill="#e0a552"/></g>`;
};
const cloud = (x, y, k) => `<path transform="translate(${f(x)} ${f(y)}) scale(${k})" d="M-46 0Q-60 0 -58 -13T-38 -24Q-34 -44 -12 -42T14 -30Q34 -38 40 -20T54 0Z" fill="#fff3dc"/>`;
function tree(x, top, ground, r) {
  const blob = (a, b, c, col) => `<circle cx="${f(x + a * r)}" cy="${f(top + b * r)}" r="${f(c * r)}" fill="${col}"/>`;
  return `<path d="M${f(x - r * .2)} ${f(ground + 6)}Q${f(x - r * .06)} ${f((top + ground) / 2)} ${f(x - r * .14)} ${f(top)}H${f(x + r * .3)}Q${f(x + r * .24)} ${f((top + ground) / 2)} ${f(x + r * .42)} ${f(ground + 6)}Z" fill="#8a4a22"/>
    ${blob(.1, .1, .95, '#4f8a2b')}${blob(-.45, .55, .62, '#4f8a2b')}${blob(.7, .7, .7, '#4f8a2b')}${blob(-.1, -.2, .6, '#6ba63a')}${blob(-.62, .4, .34, '#6ba63a')}
    ${[[.2, .4], [-.4, .75], [.5, -.1]].map(([a, b]) => `<g transform="translate(${f(x + a * r)} ${f(top + b * r)}) scale(${f(r * .2)})">${apple}</g>`).join('')}`;
}

/* ---------- The garden ---------- */
let G = null, W = 0, H = 0, sp = 28, top0 = 0, nx = 0, lx = 0;
const at = p => yAt({ p, staff: G.q.staff }, top0, sp);
const say = Kit.say;
function garden(g, { reach = null, mood = 'calm', got = false, tag = '' } = {}) { // reach: the height of the badger's paw
  W = $('stage').clientWidth; H = $('stage').clientHeight; if (!W || !g) return;
  const n = g.q; sp = Math.min(36, H / (g.level.pool.some(m => m.p > 43 && m.staff === 't' || m.p < 12) ? 16.6 : 14.2)); top0 = (H - 4 * sp) / 2;
  const ground = top0 + 4 * sp + sp * .28, y = at(n.p), up = n.p > TOPP[n.staff], k = sp * 2.5 / 100;
  nx = Math.max(W * .6, sp * 8); lx = nx - sp * 1.05;
  const pickets = []; for (let x = sp * .3; x < W; x += sp * 2.6) pickets.push(`<path d="M${f(x)} ${f(ground + 2)}V${f(top0 - sp * .55)}L${f(x + sp * .4)} ${f(top0 - sp * .95)}L${f(x + sp * .8)} ${f(top0 - sp * .55)}V${f(ground + 2)}Z" fill="#fff3dc"/>`);
  const stones = [[.08, .25, 9], [.3, .75, 12], [.86, .5, 10], [.93, .85, 14], [.16, .6, 7], [.76, .9, 8]].map(([a, b, r]) => `<ellipse cx="${f(a * W)}" cy="${f(ground + b * (H - ground))}" rx="${r * 1.3}" ry="${r}" fill="#b56a2c"/>`).join('');
  const rest = ground - 62 * k, by = reach === null ? rest : reach, dug = by + 62 * k > ground + 4;
  let lad = '';
  if (reach !== null && by < rest - 2) { // the ladder: its rungs are the lines of the staff and the ledger lines
    const a = lx - 108 * k, b = lx - 34 * k, peak = by - sp * .5; let rungs = '';
    for (let p = TOPP[n.staff] - 8; at(p) > peak; p += 2) rungs += `<path d="M${f(a)} ${f(at(p))}H${f(b)}"/>`;
    lad = `<g stroke="#b3671f" stroke-width="${f(sp * .2)}" stroke-linecap="round"><path d="M${f(a)} ${f(ground)}V${f(peak)}M${f(b)} ${f(ground)}V${f(peak)}"/><g stroke-width="${f(sp * .15)}">${rungs}</g></g>`;
  }
  const hole = dug ? `<path d="M${f(lx - 132 * k)} ${f(ground - 1)}V${f(by + 50 * k)}Q${f(lx - 132 * k)} ${f(by + 70 * k)} ${f(lx - 110 * k)} ${f(by + 70 * k)}H${f(lx - 26 * k)}Q${f(lx - 14 * k)} ${f(by + 70 * k)} ${f(lx - 12 * k)} ${f(by + 20 * k)}V${f(ground - 1)}Z" fill="#7d3f14"/><path d="M${f(lx - 160 * k)} ${f(ground + 1)}Q${f(lx - 146 * k)} ${f(ground - 26 * k)} ${f(lx - 130 * k)} ${f(ground + 1)}Z" fill="#c67a34"/>` : '';
  const fruit = `<g transform="translate(${f(nx)} ${f(y)}) scale(${f(sp)})">${up ? apple : turnip}</g>`;
  $('field').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('field').innerHTML = `<circle cx="${f(W * .2)}" cy="${f(top0 * .42)}" r="${f(Math.min(46, top0 * .3))}" fill="#ff8f3a"/>${cloud(W * .36, top0 * .62, .8)}${cloud(W * .07, top0 * .8, .55)}
    <path d="M0 ${f(ground)}V${f(top0 + sp * .6)}Q${f(W * .25)} ${f(top0 - sp * 1.2)} ${f(W * .55)} ${f(top0 + sp * .5)}T${W} ${f(top0)}V${f(ground)}Z" fill="#f7be62"/>
    ${tree(Math.min(W * .9, nx + sp * 6.2), Math.min(W * .24, top0 * .5) + 4, ground, Math.min(W * .19, top0 * .52, 118))}
    <rect y="${f(ground)}" width="${W}" height="${f(H - ground)}" fill="#d98a3f"/><path d="M0 ${f(ground + (H - ground) * .55)}Q${f(W * .3)} ${f(ground + (H - ground) * .45)} ${f(W * .6)} ${f(ground + (H - ground) * .58)}T${W} ${f(ground + (H - ground) * .5)}V${H}H0Z" fill="#c67a34"/>${stones}
    ${pickets.join('')}<path d="M0 ${f(ground - 3)}H${W}V${f(ground + 6)}H0Z" fill="#6ba63a"/>
    ${lines(0, W, top0, sp)}${clef(n.staff, sp * .5, top0, sp)}
    ${g.level.n ? basket(sp * 1.9, H - 12, Math.min(.8, sp / 34), Math.min(6, Math.ceil(g.count / g.level.n * 6))) : basket(sp * 1.9, H - 12, Math.min(.8, sp / 34), Math.min(6, Math.ceil(g.first / 3)))}
    ${lad}${hole}<g>${ledgers(n, nx, top0, sp, sp * 1.05)}</g>${got ? '' : fruit}
    <g transform="translate(${f(lx)} ${f(by)}) scale(${k.toFixed(3)})">${badger(mood, got ? `<g transform="scale(${f(sp / k)}) translate(.1 0)">${up ? apple : turnip}</g>` : '')}</g>
    ${tag ? `<text class="tag" x="${f(nx + sp * 1.9)}" y="${f((got ? y : by) + 9)}" font-size="26">${tag}</text>` : ''}`;
  $('field').setAttribute('aria-label', `${up ? 'An apple' : 'A turnip'} ${place(n)}`);
}
const restY = () => top0 + 4 * sp + sp * .28 - 62 * sp * 2.5 / 100;
function letters(g) {
  $('letters').className = S.names;
  $('letters').innerHTML = [0,1,2,3,4,5,6].map(i => { // the row goes from C to B, as on the piano
    const cls = g.wrong.has(i) ? 'no' : (g.show || g.done) && mod(g.q.p, 7) === i ? 'yes' : '';
    return `<button data-l="${i}" class="${cls}">${L(28 + i)}</button>`;
  }).join('');
}
function next(g) {
  g.q = Kit.pick(g.level.pool, idOf, g); g.wrong = new Set(); g.show = g.done = g.lock = false; g.view = {};
  if (g.level.n) Kit.marks(g.marks, g.level.n);
  letters(g); garden(g);
  say(g.count ? (g.level.n ? `Number ${g.count + 1} of ${g.level.n}.` : `${g.first} in the basket.`) : g.level.tip());
}
async function move(g, y, ms, view) {
  const from = g.view.reach ?? restY();
  await anim(ms, k => { if (G === g) garden(g, g.view = { ...view, reach: from + (y - from) * k * (2 - k) }); });
}
const STEP = ['', 'one step', 'two steps', 'three steps', 'four steps', 'five steps', 'six steps'];
async function answer(i) {
  const g = G; if (!g || g.lock || g.wrong.has(i)) return;
  const n = g.q, id = idOf(n), fast = !!g.level.seconds;
  g.lock = true;
  let d = mod(i - n.p, 7); if (d > 3) d -= 7; // the nearest place with that letter,
  if (n.p + d > TOPP[n.staff] + 9) d -= 7; // but never out of the picture
  if (n.p + d < TOPP[n.staff] - 17) d += 7;
  const guess = n.p + d;
  Piano.play([midi({ p: guess })]);
  if (d) {
    if (!g.wrong.size) { Kit.missed(id); g.slips.set(id, n); }
    g.wrong.add(i); if (g.wrong.size > 1) g.show = true;
    letters(g);
    say(g.show ? `It is ${L(n.p)}, ${place(n)}.` : `${L(guess)} is ${STEP[Math.abs(d)]} too ${d > 0 ? 'high' : 'low'}. Go on from there.`);
    await move(g, at(guess), fast ? 160 : 380, { mood: 'oops', tag: L(guess) });
    if (G === g) g.lock = false; return;
  }
  const clean = !g.wrong.size; g.done = true;
  if (clean) { g.first++; Kit.knew(id); }
  letters(g); say(`${L(n.p)}, ${place(n)}.`);
  await move(g, at(n.p), fast ? 150 : 380, { mood: 'calm' }); if (G !== g) return;
  g.marks.push(clean ? 'ok' : 'slip'); g.count++;
  if (g.level.n) Kit.marks(g.marks, g.level.n);
  garden(g, g.view = { reach: at(n.p), mood: 'glad', got: true, tag: L(n.p) });
  await wait(fast ? 200 : 850); if (G !== g) return;
  g.level.n && g.count >= g.level.n ? end(g) : next(g);
}
function end(g) {
  G = null; const n = g.level.n;
  $('full').innerHTML = `<ellipse cx="130" cy="206" rx="120" ry="10" fill="#e08f2c"/><g transform="translate(168 118) scale(1.35)">${badger('glad')}</g>${basket(196, 206, 1.15, n ? Math.max(1, Math.round(g.first / n * 6)) : Math.min(6, Math.ceil(g.first / 3)))}`;
  Kit.finish(g.level, {
    score: g.first, big: n ? `${g.first} of ${n}` : `${g.first} picked`, got: n && Kit.grade(g.first, n),
    tell: g.first === n ? 'right on the first try. The whole harvest, not one slip.' : 'right on the first try.',
    hard: [...g.slips.values()].map(q => `<b>${L(q.p)}</b> ${place(q)}`),
  });
}
$('letters').onclick = e => { const b = e.target.closest('[data-l]'); if (b) answer(+b.dataset.l); };
addEventListener('keydown', e => {
  if (!G || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const i = S.names === 'de' && e.key.toLowerCase() === 'h' ? 6 : S.names === 'de' && e.key.toLowerCase() === 'b' ? -1 : LETTERS.indexOf(e.key.toUpperCase());
  if (e.key.length === 1 && i >= 0) answer(i);
});

{ // the poster: a fence, an apple up the ladder and a turnip below
  const s = 21, t = 96, g = t + 4 * s + 6, k = .6, a = { p: 42, staff: 't' }, b = { p: 26, staff: 't' }, x = 222;
  const pickets = Array.from({ length: 9 }, (_, i) => `<path d="M${8 + i * 50} ${g + 2}V${t - 10}L${16 + i * 50} ${t - 19}L${24 + i * 50} ${t - 10}V${g + 2}Z" fill="#fff3dc"/>`).join('');
  const rungs = [0,1,2,3,4,5,6].map(i => `<path d="M${x - 88} ${t + 4 * s - i * s}H${x - 42}"/>`).join('');
  $('poster').innerHTML = `<defs><clipPath id="cp"><rect width="400" height="260"/></clipPath></defs><g clip-path="url(#cp)"><rect width="400" height="260" fill="#ffdca6"/><circle cx="66" cy="46" r="28" fill="#ff8f3a"/>${cloud(120, 66, .7)}
    <path d="M0 ${g}V112Q110 60 220 104T400 92V${g}Z" fill="#f7be62"/>${tree(348, 46, g, 74)}<rect y="${g}" width="400" height="90" fill="#d98a3f"/><ellipse cx="60" cy="236" rx="15" ry="10" fill="#b56a2c"/><ellipse cx="330" cy="226" rx="18" ry="11" fill="#b56a2c"/>${pickets}<path d="M0 ${g - 3}H400V${g + 6}H0Z" fill="#6ba63a"/>
    ${lines(0, 400, t, s)}${clef('t', 14, t, s)}<g stroke="#b3671f" stroke-width="5" stroke-linecap="round"><path d="M${x - 88} ${g}V40M${x - 42} ${g}V40"/><g stroke-width="3.6">${rungs}</g></g>
    ${ledgers(a, x, t, s, 22)}<g transform="translate(${x} ${yAt(a, t, s)}) scale(${s})">${apple}</g>${ledgers(b, x + 40, t, s, 22)}<g transform="translate(${x + 40} ${yAt(b, t, s)}) scale(${s})">${turnip}</g>
    <g transform="translate(${x - 17} ${yAt(a, t, s)}) scale(${k})">${badger('glad')}</g></g>`;
}
Kit.init({
  store: 'apples-and-turnips', levels: LEVELS, starName: 'apples',
  star: on => `<svg class="star${on ? ' on' : ''}" viewBox="-12 -13 24 24" aria-hidden="true"><path d="M0 -5C4 -8 10 -6 9.5 1S4 9.500 0 8C-4 9.500 -9 8 -9.500 1S-4 -8 0 -5Z"/><path class="leaf" d="M0 -5Q0 -9 3 -11" fill="none" stroke-linecap="round"/></svg>`,
  start(level) { const g = G = { level, marks: [], slips: new Map(), first: 0, count: 0, view: {} }; next(g); if (level.seconds) Kit.clock(level.seconds, () => { if (G === g) end(g); }); },
  stop() { G = null; },
});
new ResizeObserver(() => { if (G && ($('stage').clientWidth !== W || $('stage').clientHeight !== H)) garden(G, G.lock ? undefined : {}); }).observe($('stage'));
}
