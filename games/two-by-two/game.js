'use strict';
{
const INK = '#0d3038';
const span = (staff, a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ p: a + i, acc: 0, staff }));
const pc = n => mod(midi(n), 12);
const N = (p, acc = 0) => nameOf({ p, acc });
function distinct(pool, n) { // n notes, no two of them on keys with the same name
  const out = [];
  for (const x of shuffle(pool)) if (out.length < n && !out.some(o => pc(o) === pc(x) || mod(o.p, 7) === mod(x.p, 7) && o.acc === x.acc)) out.push(x);
  return out;
}
const T = span('t', 28, 38), B = span('b', 18, 28), BOTH = [...T, ...B];
const signed = [...BOTH, ...BOTH.filter(n => 'CDFGA'.includes(LETTERS[mod(n.p, 7)])).map(n => ({ ...n, acc: 1 })), ...BOTH.filter(n => 'DEGAB'.includes(LETTERS[mod(n.p, 7)])).map(n => ({ ...n, acc: -1 }))];
// A card is { kind: 'note' | 'name' | 'key', n }. make() gives the pairs of a game.
const withKind = (list, kind) => list.map(n => [{ kind: 'note', n }, { kind: kind || ['name', 'key'][rnd(2)], n }]);
const LEVELS = [
  { id: 'tn', name: 'Treble and names', about: 'Six notes, six letters', pairs: 6, make: () => withKind(distinct(T, 6), 'name'), tip: () => `Turn two cards. The treble clef curls around the line of ${N(32)}.` },
  { id: 'tk', name: 'Treble and keys', about: 'Six notes and their piano keys', pairs: 6, make: () => withKind(distinct(T, 6), 'key'), tip: () => `The key cards run from ${N(28)} to ${N(34)}. High or low does not matter here.` },
  { id: 'bn', name: 'Bass and names', about: 'The same on the lower staff', pairs: 6, make: () => withKind(distinct(B, 6), 'name'), tip: () => `The two dots of the bass clef sit around the line of ${N(24)}.` },
  { id: 'bk', name: 'Bass and keys', about: 'Low notes and their piano keys', pairs: 6, make: () => withKind(distinct(B, 6), 'key'), tip: () => `From the bottom, the lines are ${[18, 20, 22, 24, 26].map(p => N(p)).join(' ')}.` },
  { id: 'sg', name: 'Sharps and flats', about: 'Eight pairs from both staves', pairs: 8, make: () => withKind(distinct([...signed.filter(n => n.acc), ...signed.filter(n => n.acc), ...BOTH], 8), 'name'), tip: () => 'Mind the clef and the sign in front of the note.' },
  { id: 'st', name: 'Same note, two staves', about: 'Around middle C, written twice', pairs: 8, make: () => shuffle(span('t', 24, 32)).slice(0, 8).map(n => [{ kind: 'note', n }, { kind: 'note', n: { ...n, staff: 'b' } }]), tip: () => `Middle ${N(28)} sits one line below the treble staff and one line above the bass staff.` },
  { id: 'tw', name: 'Two names, one key', about: 'Every sharp has a flat twin', pairs: 8, tip: () => `${N(28, 1)} and ${N(29, -1)} are the same key. So are ${N(34)} and ${N(35, -1)}.`,
    make: () => [...[[28, 1, 29, -1], [29, 1, 30, -1], [31, 1, 32, -1], [32, 1, 33, -1], [33, 1, 34, -1]], ...shuffle([[34, 0, 35, -1], [34, 1, 35, 0], [30, 1, 31, 0], [30, 0, 31, -1]]).slice(0, 3)]
      .map(([a, x, b, y]) => [{ kind: 'note', n: { p: a, acc: x, staff: 't' } }, { kind: 'note', n: { p: b, acc: y, staff: 't' } }]) },
  { id: 'all', name: 'Full ark', about: 'Ten pairs, names and keys, everything mixed', pairs: 10, make: () => withKind(distinct(signed, 10)), tip: () => 'Twenty cards. Take your time, the ark can swim.' },
];

/* ---------- Cards, drawn 100 wide and 110 tall ---------- */
function noteFace(n) {
  const sp = 11.5, T0 = TOPP[n.staff], lo = Math.min(n.p - 1, T0 - (n.staff === 't' ? 11 : 9)), hi = Math.max(n.p + 1, T0 + (n.staff === 't' ? 3 : 1));
  const top = 55 - ((T0 - hi) + (T0 - lo)) / 2 * sp / 2, y = yAt(n, top, sp), x = 76, up = n.p < T0 - 4, sx = x + (up ? 1 : -1) * sp * .54;
  return `${lines(6, 94, top, sp)}${clef(n.staff, 9, top, sp)}${ledgers(n, x, top, sp, sp * .95)}${n.acc ? glyph(n.acc > 0 ? 'sharp' : 'flat', x - sp * 1.85, y, sp) : ''}${glyph('head', x - sp * .59, y, sp)}<path d="M${f(sx)} ${f(y)}V${f(y + (up ? -1 : 1) * sp * 3.1)}" stroke="${INK}" stroke-width="1.6"/>`;
}
function keyFace(n) { // one octave, C to B
  const k = pc(n), w = 12.6, x0 = 50 - 3.5 * w; let o = '';
  NATURAL.forEach((m, i) => { o += `<rect class="w${m === k ? ' lit' : ''}" x="${f(x0 + i * w)}" y="27" width="${w}" height="56" rx="2"/>`; });
  [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]].forEach(([m, i]) => { o += `<rect class="k${m === k ? ' lit' : ''}" x="${f(x0 + i * w - 4.2)}" y="27" width="8.4" height="34" rx="1.5"${m === k ? ` stroke="${INK}" stroke-width="1.6"` : ''}/>`; });
  return o;
}
const nameFace = n => { const t = nameOf(n); return `<text class="nm" x="50" y="${t.length > 3 ? 68 : 73}" font-size="${t.length > 3 ? 34 : t.length > 2 ? 42 : 54}">${t}</text>`; };
const back = `<path d="M-10 32Q8 18 25 32T60 32T95 32T130 32M-10 55Q8 41 25 55T60 55T95 55T130 55M-10 78Q8 64 25 78T60 78T95 78T130 78" fill="none" stroke="#2f8a92" stroke-width="5" stroke-linecap="round"/>`;
const drawAnimal = (i, x, y, k) => `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})">${ANIMALS[i][1]}</g>`;
const spoken = c => c.kind === 'name' ? nameOf(c.n) : c.kind === 'key' ? `piano key ${nameOf(c.n)}` : `note ${nameOf(c.n)}, ${place(c.n)}`;

function cards(g) {
  const n = g.deck.length, wide = innerWidth >= 760;
  $('cards').style.setProperty('--c', wide ? n / 2 : n > 12 ? 4 : 3);
  g.deck.forEach((c, i) => {
    let b = $('cards').children[i];
    if (!b) { b = document.createElement('button'); b.dataset.c = i; $('cards').append(b); }
    const state = c.gone ? 'out' : c.up ? 'up' + (g.hit && c.up ? ' hit' : '') : '';
    if (b.dataset.s === state) return;
    b.dataset.s = state; b.className = state;
    b.innerHTML = `<svg viewBox="0 0 100 110" aria-hidden="true">${c.gone ? drawAnimal(c.who, 48, 83, .62) + `<text class="nm" x="50" y="106" font-size="17">${nameOf(c.n)}</text>` : c.up ? { note: noteFace, name: nameFace, key: keyFace }[c.kind](c.n) : back}</svg>`;
    b.setAttribute('aria-label', `Card ${i + 1}: ${c.gone ? `gone aboard, ${nameOf(c.n)}` : c.up ? spoken(c) : 'face down'}`);
  });
}

/* ---------- The sea ---------- */
const hull = `<path d="M-168 -34H168Q160 14 112 18H-112Q-160 14 -168 -34Z" fill="#ff5a3c"/><path d="M-160 -8Q-148 16 -112 18H112Q148 16 160 -8Q60 4 -160 -8Z" fill="#c73a22"/><path d="M-172 -40H172V-30H-172Z" fill="#fffdf4"/><path d="M-140 -14H140" stroke="#c73a22" stroke-width="3"/>`;
const house = `<path d="M-40 -40V-74H40V-40Z" fill="#fffdf4"/><path d="M14 -40V-74H40V-40Z" fill="#d5e2dc"/><path d="M-52 -72L0 -100L52 -72Z" fill="${INK}"/><circle cx="-16" cy="-56" r="8" fill="#ffcf5a"/><circle cx="16" cy="-56" r="8" fill="#ffcf5a"/>`;
const wave = (y, w, col, off = 0) => { let d = `M${-40 + off} ${f(y)}`; for (let x = -40 + off; x < w + 40; x += 40) d += `q10 -7 20 0t20 0`; return `<path d="${d}V400H-40Z" fill="${col}"/>`; };
let G = null, level = 0;
function ark(list, x, y, k) { // the animals stand behind the rail, in couples
  const n = list.length, step = Math.min(56, 300 / Math.max(1, n));
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})">${n < 5 ? `<g transform="translate(${n ? 118 : 0} 0) scale(.85) translate(0 -7)">${house}</g>` : ''}${list.map((a, i) => { const cx = (n < 5 ? -128 : -150 + (300 - step * n) / 2 + step / 2) + i * step; return drawAnimal(a, cx - 7, -36, .42) + drawAnimal(a, cx + 9, -30, .42); }).join('')}${hull}</g>`;
}
function sea(g, up = level) {
  const W = $('stage').clientWidth, H = $('stage').clientHeight; if (!W) return;
  const k = Math.min(1.5, H / 150, W / 380), y = H * .84 - up * Math.max(0, Math.min(H * .34, H * .84 - 84 * k)), dark = up > .6;
  let rain = ''; for (let i = 0; i < W / 9; i++) { const x = (i * 67) % (W + 40), t = (i * 41) % H; rain += `M${x} ${t}l-4 12`; }
  $('sea').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('sea').innerHTML = `<rect width="${W}" height="${H}" fill="${dark ? '#7ba5a9' : '#a5cbc7'}"/><path d="M0 0H${W}V${f(H * .1)}Q${f(W * .9)} ${f(H * .24)} ${f(W * .76)} ${f(H * .12)}T${f(W * .5)} ${f(H * .12)}T${f(W * .24)} ${f(H * .12)}T0 ${f(H * .14)}Z" fill="#4c7f87"/>
    <path d="M${f(-W * .05)} ${H}L${f(W * .1)} ${f(H * .4)}L${f(W * .17)} ${f(H * .56)}L${f(W * .22)} ${f(H * .5)}L${f(W * .4)} ${H}ZM${f(W * .66)} ${H}L${f(W * .86)} ${f(H * .34)}L${f(W * 1.06)} ${H}Z" fill="#6d9f7a"/><path d="M${f(W * .86)} ${f(H * .34)}L${f(W * 1.06)} ${H}H${f(W * .92)}Z" fill="#55875f"/>
    <path d="${rain}" stroke="#f3fbf4" stroke-width="2" stroke-linecap="round" opacity=".55"/>${wave(y - 5, W, '#3f97a0', -14)}${ark(g.aboard, W / 2, y - 2 * k, k)}${wave(y + 9 * k, W, '#175a63')}`;
}
const say = Kit.say;
const side = i => ['Red', 'Yellow'][i];
const standing = g => `${side(0)} ${g.score[0]}, ${side(1)} ${g.score[1]}. ${side(g.turn)}’s turn.`;
function describe(a, b) {
  const x = nameOf(a.n), y = nameOf(b.n);
  if (a.kind === b.kind && a.kind !== 'note') return `${x} and ${y}. Two ${a.kind}s cannot pair up.`;
  if (a.kind === 'note' && b.kind === 'note') return x === y ? `Both ${x}, but not the same key. One is an octave higher.` : `${x} and ${y}. Not the same key.`;
  const [note, other] = a.kind === 'note' ? [a, b] : [b, a];
  return `The note is ${nameOf(note.n)}, the ${other.kind} is ${nameOf(other.n)}.`;
}
function hide(g) { clearTimeout(g.timer); for (const c of g.open) c.up = false; g.open = []; cards(g); if (g.friend) say(standing(g)); }
async function flip(i) {
  const g = G; if (!g || g.lock) return;
  const c = g.deck[i]; if (c.gone || g.open.length === 1 && c.up) return;
  if (g.open.length === 2) hide(g); // no need to wait until they turn back
  c.up = true; g.open.push(c); cards(g);
  if (c.kind !== 'name' || g.open.length === 2) Piano.play([midi(c.n)]);
  if (g.open.length < 2) return;
  const [a, b] = g.open; g.tries++;
  if (a.pair !== b.pair) {
    say(describe(a, b) + (g.friend ? ` ${side(1 - g.turn)}’s turn.` : ''));
    g.turn = 1 - g.turn; rise(g);
    g.timer = setTimeout(() => { if (G === g) hide(g); }, 2600);
    return;
  }
  g.lock = true; g.hit = true; cards(g); g.score[g.turn]++;
  const x = nameOf(a.n), y = nameOf(b.n), who = ANIMALS[a.who][0];
  say(`${x === y ? x : `${x} is ${y}`}. Two ${who} come aboard.${g.friend ? ` ${side(g.turn)} goes again.` : ''}`);
  await wait(850); if (G !== g) return;
  a.up = b.up = false; a.gone = b.gone = true; g.open = []; g.hit = false; g.aboard.push(a.who); cards(g); rise(g);
  g.lock = false;
  if (g.aboard.length === g.level.pairs) { g.lock = true; await wait(1100); if (G === g) end(g); }
}
function rise(g) {
  const from = level, to = Math.min(1, g.tries / (g.level.pairs * 3.2));
  anim(500, k => { if (G === g) sea(g, level = from + (to - from) * k); });
}
function end(g) {
  const p = g.level.pairs, t = g.tries, [a, b] = g.score; G = null;
  const got = t <= p * 2 ? 3 : t <= p * 2.9 ? 2 : 1;
  $('full').innerHTML = `<circle cx="206" cy="42" r="24" fill="#ffcf5a"/><g transform="translate(-6 0)">${ark(g.aboard, 136, 148, .74)}</g><path d="M-10 160q17 -9 35 0t35 0t35 0t35 0t35 0t35 0t35 0t35 0V172Q260 196 130 196T-10 172Z" fill="#175a63"/>`;
  Kit.finish(g.level, g.friend ? { big: a === b ? 'A draw' : `${side(a > b ? 0 : 1)} wins`, tell: `${side(0)} found ${a} pairs, ${side(1)} found ${b}.` }
    : { got, big: `${t} turns`, tell: got === 3 ? `for ${p} pairs. Everyone is aboard and dry.` : got === 2 ? `for ${p} pairs. Wet feet, but everyone is aboard. Three umbrellas take ${p * 2} turns.` : `for ${p} pairs. Everyone is aboard, soaked. Two umbrellas take ${Math.floor(p * 2.9)} turns.` });
}
$('cards').onclick = e => { const b = e.target.closest('[data-c]'); if (b) flip(+b.dataset.c); };
$('cards').addEventListener('keydown', e => {
  const b = e.target.closest('[data-c]'), c = +getComputedStyle($('cards')).getPropertyValue('--c'), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -c, ArrowDown: c }[e.key];
  if (b && d) { e.preventDefault(); $('cards').children[+b.dataset.c + d]?.focus(); }
});

{ // the poster
  let rain = ''; for (let i = 0; i < 54; i++) rain += `M${(i * 67) % 420} ${(i * 41) % 190}l-5 15`;
  $('poster').innerHTML = `<defs><clipPath id="cp"><rect width="400" height="250"/></clipPath></defs><g clip-path="url(#cp)"><rect width="400" height="250" fill="#a5cbc7"/><path d="M0 0H400V24Q360 52 306 28T200 28T96 28T0 34Z" fill="#4c7f87"/><path d="M250 250L342 84L440 250Z" fill="#6d9f7a"/><path d="M342 84L440 250H372Z" fill="#55875f"/><path d="${rain}" stroke="#f3fbf4" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>${wave(190, 400, '#3f97a0', -14)}
    <g transform="translate(200 206)">${[[0, -132], [0, -108], [1, -66], [1, -42], [3, 6], [3, 34], [4, 78], [4, 100], [2, 134]].map(([a, x]) => drawAnimal(a, x, -36, .78)).join('')}${hull}
    <g transform="rotate(-5 -60 -6)"><rect x="-88" y="-34" width="52" height="58" rx="6" fill="#fffdf4" stroke="${INK}" stroke-width="2"/><g transform="translate(-86 -33) scale(.48 .5)">${noteFace({ p: 33, acc: 0, staff: 't' })}</g></g><g transform="rotate(6 40 -6)"><rect x="14" y="-34" width="52" height="58" rx="6" fill="#fffdf4" stroke="${INK}" stroke-width="2"/><text class="title" x="40" y="8" font-size="34" fill="${INK}">${N(33)}</text></g></g>${wave(226, 400, '#175a63')}</g>`;
}
Kit.init({
  store: 'two-by-two', levels: LEVELS, starName: 'umbrellas',
  star: on => `<svg class="star${on ? ' on' : ''}" viewBox="-12 -12 24 24" aria-hidden="true"><path class="top" d="M-10 0A10 10 0 0 1 10 0Q6.700 -3 3.300 0Q0 -3 -3.300 0Q-6.700 -3 -10 0Z"/><path d="M0 -1V7Q0 10 3 10T6 7M0 -10V-11"/></svg>`,
  start(l) {
    const zoo = shuffle(ANIMALS.map((_, i) => i));
    const deck = shuffle(l.make().flatMap(([a, b], i) => [{ ...a, pair: i, who: zoo[i] }, { ...b, pair: i, who: zoo[i] }]));
    const g = G = { level: l, deck, open: [], aboard: [], tries: 0, score: [0, 0], turn: 0, friend: !!S.opt.friend };
    level = 0; $('marks').hidden = true; $('cards').replaceChildren(); cards(g); sea(g);
    say((g.friend ? 'Red begins. ' : '') + l.tip());
  },
  stop() { if (G) clearTimeout(G.timer); G = null; },
});
new ResizeObserver(() => { if (G) { cards(G); sea(G); } }).observe($('stage'));
}
