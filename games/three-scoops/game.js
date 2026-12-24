'use strict';
{
const INK = '#3b0d1f';
/* ---------- Chords: symbol and the notes as [half steps, letters] above the root ---------- */
const TYPE = {
  maj: ['', [[0,0],[4,2],[7,4]]], min: ['m', [[0,0],[3,2],[7,4]]], dim: ['dim', [[0,0],[3,2],[6,4]]], aug: ['aug', [[0,0],[4,2],[8,4]]],
  7: ['7', [[0,0],[4,2],[7,4],[10,6]]], maj7: ['maj7', [[0,0],[4,2],[7,4],[11,6]]], m7: ['m7', [[0,0],[3,2],[7,4],[10,6]]],
};
const FULL = { maj: 'major', min: 'minor', dim: 'dim', aug: 'aug', 7: '7', maj7: 'maj7', m7: 'm7' };
const root = r => ({ p: 28 + LETTERS.indexOf(r[0]), acc: r[1] === '#' ? 1 : r[1] === 'b' ? -1 : 0 });
function spell(r, type) { // the notes of the chord from the root up, starting in the octave of middle C
  const a = root(r), base = midi(a);
  return TYPE[type][1].map(([semi, up]) => { const p = a.p + up; return { p, acc: base + semi - midi({ p }) }; });
}
const chords = (type, roots) => roots.split(' ').map(r => ({ r, type, turn: 0 }));
const turned = list => list.flatMap(c => [1, 2].map(turn => ({ ...c, turn })));
const idOf = c => `${c.r}${c.type}/${c.turn}`;
const wish = c => { const n = nameOf(root(c.r)); return c.turn ? `${n}${TYPE[c.type][0]}/${nameOf(spell(c.r, c.type)[c.turn])}` : ['maj', 'min'].includes(c.type) ? `${n} ${FULL[c.type]}` : `${n}${TYPE[c.type][0]}`; };
const names = c => spell(c.r, c.type).map(n => nameOf(n)).join(' ');
const N = (p, acc = 0) => nameOf({ p, acc });

const WHITE = [...chords('maj', 'C F G'), ...chords('min', 'D E A')];
const SHARP = chords('maj', 'D A E'), FLAT = chords('maj', 'Bb Eb Ab'), MFLAT = chords('min', 'C F G');
const TRIADS = [...WHITE, ...SHARP, ...FLAT, ...MFLAT, ...chords('min', 'B F#')];
const LEVELS = [
  { id: 'white', name: 'Plain scoops', about: 'Six chords without sharps or flats', pool: WHITE, n: 8, tip: c => `Every other letter: ${names(c)}. Three lines in a row, or three spaces.` },
  { id: 'sharp', name: 'With a cherry', about: 'Major chords that need a sharp', pool: [...SHARP, ...chords('maj', 'C G')], n: 8, tip: () => `The middle note is four keys above the first. From ${N(29)} that is ${N(31, 1)}: tap it, then ♯.` },
  { id: 'minor', name: 'Blue moods', about: 'Minor chords that need a flat', pool: [...MFLAT, ...chords('min', 'D A')], n: 8, tip: () => 'In minor, the middle note is only three keys above the first.' },
  { id: 'flat', name: 'Flat out', about: 'Major chords on flat roots', pool: [...FLAT, ...chords('maj', 'F Db')], n: 8, tip: () => 'The first note can carry a flat too. Still every other letter.' },
  { id: 'twin', name: 'Major or minor', about: 'All of them, mixed up', pool: TRIADS, n: 12, tip: () => 'Major and minor share their letters. Only the middle scoop changes.' },
  { id: 'bass', name: 'Left hand', about: 'The same chords in the bass clef', pool: TRIADS, n: 10, staff: 'b', tip: () => `Bass clef: the bottom line is ${N(18)}, the bottom space is ${N(19)}.` },
  { id: 'turn', name: 'Upside down', about: 'Another note at the bottom', pool: turned([...WHITE, ...chords('maj', 'D Bb'), ...chords('min', 'C G')]), n: 10, tip: c => `The letter after the slash goes lowest: here ${nameOf(spell(c.r, c.type)[c.turn])}.` },
  { id: 'seven', name: 'Four scoops', about: 'Seventh chords: 7, maj7 and m7', pool: [...chords('7', 'C D E F G A Bb'), ...chords('maj7', 'C F G D Bb'), ...chords('m7', 'D E A C G')], n: 10, tip: () => 'The top note of maj7 is one key below the next root. In 7 and m7, two.' },
  { id: 'rare', name: 'Rare flavours', about: 'Diminished and augmented', pool: [...chords('dim', 'B C D F# E A'), ...chords('aug', 'C F G D Bb')], n: 10, tip: () => 'dim: three keys, then three more. aug: four keys, then four more.' },
  { id: 'all', name: 'Whole menu', about: 'Every kind of chord, both clefs', pool: [...TRIADS, ...turned(WHITE), ...chords('7', 'C D F G A'), ...chords('maj7', 'C F G'), ...chords('m7', 'D E A'), ...chords('dim', 'B C D')], n: 14, mix: true, tip: () => 'Look at the clef before you scoop.' },
  { id: 'rush', name: 'Closing time', about: 'Ninety seconds, as many cones as you can', pool: TRIADS, seconds: 90, tip: () => 'Go!' },
];

/* ---------- Pictures: one unit is one staff space ---------- */
const FLAVOUR = [['#fff0b8', '#ecd083'], ['#ff9fbb', '#e6718f'], ['#b9e58d', '#8dc45b'], ['#c9a2ef', '#a478d4'], ['#ffb567', '#e88f38'], ['#9a5a3c', '#77402a'], ['#8fc9ff', '#5fa2e0']]; // C D E F G A B
const scoop = (l, r = .5) => { // a ball exactly as high as a space, a little wider, like a note head
  const [a, b] = FLAVOUR[l], w = r * 1.32;
  return `<ellipse rx="${w}" ry="${r}" fill="${a}"/><path d="M${w * .5} ${-r * .866}A${w} ${r} 0 0 1 ${-w * .5} ${r * .866}A${w} ${r} 0 0 0 ${w * .5} ${-r * .866}Z" fill="${b}"/><ellipse cx="${-w * .42}" cy="${-r * .4}" rx="${w * .2}" ry="${r * .16}" fill="#fff" opacity=".85" transform="rotate(-24 ${-w * .42} ${-r * .4})"/><ellipse rx="${w}" ry="${r}" fill="none" stroke="${INK}" stroke-width=".085"/>`;
};
const cone = `<path d="M-.62 0H.62L.06 2.25Q0 2.36 -.06 2.25Z" fill="#e8a552"/><path d="M.2 0H.62L.06 2.25Q0 2.36 -.03 2.3Z" fill="#c47f30"/><path d="M-.4 .1L.26 1.4M-.02 .1L.4 .9M.4 .1L-.26 1.4M.02 .1L-.4 .9" stroke="#a5641f" stroke-width=".05"/><rect x="-.72" y="-.12" width="1.44" height=".34" rx=".14" fill="#f2bd72" stroke="${INK}" stroke-width=".07"/><path d="M-.62 .22L-.06 2.25Q0 2.36 .06 2.25L.62 .22" fill="none" stroke="${INK}" stroke-width=".07"/>`;
function bear(mood = 'calm') { // the owner of the parlour, collar at 0,0
  const both = fn => fn(-1) + fn(1);
  return `<path d="M-92 150Q-98 24 -44 4H44Q98 24 92 150Z" fill="#fff"/><path d="M44 4Q98 24 92 150H56Q66 40 44 4Z" fill="#d5e6ee"/><path d="M-46 34H46L58 150H-58Z" fill="#c81d44"/><path d="M-46 34L-40 2M46 34L40 2" stroke="#c81d44" stroke-width="11"/>
    ${both(s => `<circle cx="${s * 44}" cy="-92" r="17" fill="#fff"/><circle cx="${s * 44}" cy="-91" r="9" fill="#ffb3c4"/>`)}<path d="M0 -112C40 -112 62 -86 60 -52C58 -14 32 4 0 4S-58 -14 -60 -52C-62 -86 -40 -112 0 -112Z" fill="#fff"/><path d="M36 -102C52 -92 62 -76 60 -52C58 -14 32 4 0 4C38 -12 52 -50 36 -102Z" fill="#d5e6ee"/>
    ${mood === 'glad' ? both(s => `<path d="M${s * 22 - 8} -58Q${s * 22} -70 ${s * 22 + 8} -58" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>`) : both(s => `<ellipse cx="${s * 22}" cy="-60" rx="6.5" ry="8" fill="${INK}"/><circle cx="${s * 22 + 2}" cy="-63" r="2.3" fill="#fff"/>`)}
    ${both(s => `<ellipse cx="${s * 40}" cy="-40" rx="8" ry="5.5" fill="#ffb3c4"/>`)}<ellipse cx="0" cy="-42" rx="12" ry="8.500" fill="${INK}"/><path d="M-16 -28Q0 -22 16 -28Q12 -8 0 -8T-16 -28Z" fill="#c81d44"/>
    <path d="M-44 -96L-36 -132Q0 -146 36 -132L44 -96Q0 -112 -44 -96Z" fill="#c81d44"/><path d="M-46 -92Q0 -110 46 -92L43 -104Q0 -120 -43 -104Z" fill="#fff"/><path d="M-12 -140L-8 -113M12 -140L8 -113" stroke="#fff" stroke-width="7"/>`;
}
const awning = (x0, x1, y, h, w) => { let o = ''; for (let i = 0, x = x0; x < x1; i++, x += w) o += `<path d="M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(x)} ${f(y + h)}Z" fill="${i % 2 ? '#fff' : '#c81d44'}"/>`; return o + `<path d="M${x0} ${y}H${x1}V${y + 5}H${x0}Z" fill="${INK}" opacity=".18"/>`; };

/* ---------- The staff ---------- */
let G = null, W = 0, H = 0, sp = 30, top0 = 0, nx = 0;
const say = Kit.say;
const REACH = { t: [26, 43], b: [14, 31] };
const at = p => yAt({ p, staff: G.staff }, top0, sp);
function columns(list) { // notes on neighbouring steps stand side by side, and so do their signs
  const s = [...list].sort((a, b) => a.p - b.p); let shifted = false; const room = [];
  s.forEach((n, i) => { shifted = i > 0 && n.p - s[i - 1].p === 1 && !shifted; n.dx = shifted ? 1.36 : 0; });
  [...s].reverse().forEach(n => { if (!n.acc) return; let c = 0; while (room[c] !== undefined && room[c] - n.p < 6) c++; room[c] = n.p; n.ax = c; });
  return s;
}
function draw() {
  const g = G; if (!g) return;
  W = $('stage').clientWidth; H = $('stage').clientHeight; if (!W) return;
  const aw = Math.min(34, H * .08), room = H - aw - 14;
  sp = Math.min(40, room / 9.7, W / 9.5); top0 = aw + 10 + (room - 9.7 * sp) / 2 + 2.9 * sp; nx = Math.max(W * .55, sp * 5.6);
  const list = columns(g.notes), low = list[0], fly = g.fly || 0;
  const signs = n => n.acc ? glyph(n.acc > 0 ? 'sharp' : 'flat', nx - sp * (1.95 + n.ax * 1.05), at(n.p), sp) : '';
  let o = awning(0, W, 0, aw * .6, Math.max(26, W / Math.round(W / 40))) + lines(0, W, top0, sp) + clef(g.staff, sp * .5, top0, sp);
  if (g.answer) { // after two tries the chord shows through
    o += `<g class="ghosty">` + columns(g.answer.map(n => ({ ...n }))).map(n => `${ledgers({ ...n, staff: g.staff }, nx + sp * 3 + n.dx * sp, top0, sp, sp * 1.05)}<g transform="translate(${f(nx + sp * 3 + n.dx * sp)} ${f(at(n.p))}) scale(${f(sp)})">${scoop(mod(n.p, 7))}</g>${n.acc ? glyph(n.acc > 0 ? 'sharp' : 'flat', nx + sp * (3 - 1.75), at(n.p), sp) : ''}`).join('') + '</g>';
  }
  for (const n of list) o += ledgers({ ...n, staff: g.staff }, nx + n.dx * sp, top0, sp, sp * 1.05);
  o += `<g transform="translate(${f(fly * W)} ${f(-fly * sp)})">`;
  if (low) o += `<g transform="translate(${f(nx)} ${f(at(low.p) + sp * .44)}) scale(${f(sp)})">${cone}</g>`;
  for (const n of list) o += `<g transform="translate(${f(nx + n.dx * sp)} ${f(at(n.p))}) scale(${f(sp)})">${scoop(mod(n.p, 7))}</g>`;
  o += '</g>';
  if (!fly) for (const n of list) {
    o += signs(n);
    if (n === g.sel && !g.lock) o += `<ellipse class="sel" cx="${f(nx + n.dx * sp)}" cy="${f(at(n.p))}" rx="${f(sp * .92)}" ry="${f(sp * .74)}"/>`;
    if (S.opt.labels || g.names) o += `<text x="${f(nx + sp * (1.5 + (list.some(m => m.dx) ? 1.3 : 0)))}" y="${f(at(n.p) + 6)}" font-size="17" style="text-anchor:start" fill="${INK}">${nameOf(n)}</text>`;
  }
  $('tile').setAttribute('viewBox', `0 0 ${W} ${H}`); $('tile').innerHTML = o;
  const need = TYPE[g.q.type][1].length;
  for (const b of $('tools').querySelectorAll('[data-acc]')) { b.disabled = !g.sel || g.lock; b.setAttribute('aria-pressed', !!g.sel && g.sel.acc === +b.dataset.acc); }
  $('bin').disabled = !g.sel || g.lock; $('serve').disabled = g.notes.length !== need || g.lock;
}
const hear = list => Piano.play(list.map(n => midi(n)).sort((a, b) => a - b), 0);

/* ---------- Orders ---------- */
function next(g) {
  g.q = Kit.pick(g.level.pool, idOf, g);
  g.staff = g.level.mix ? (rnd(2) ? 't' : 'b') : g.level.staff || 't';
  g.notes = []; g.sel = g.answer = null; g.tries = 0; g.fly = 0; g.lock = g.names = false;
  $('wish').textContent = wish(g.q);
  if (g.level.n) Kit.marks(g.marks, g.level.n);
  const need = TYPE[g.q.type][1].length;
  say(g.count ? (g.level.n ? `Order ${g.count + 1} of ${g.level.n}. ${need === 4 ? 'Four' : 'Three'} scoops.` : `${g.first} served.`) : g.level.tip(g.q));
  draw();
}
function voicing(g) { // one good way to write the chord on this staff
  let list = spell(g.q.r, g.q.type).map((n, i) => ({ ...n, p: n.p + (i < g.q.turn ? 7 : 0) }));
  const [lo, hi] = REACH[g.staff];
  if (g.staff === 'b') list = list.map(n => ({ ...n, p: n.p - 7 }));
  while (Math.max(...list.map(n => n.p)) > hi - 2) list = list.map(n => ({ ...n, p: n.p - 7 }));
  while (Math.min(...list.map(n => n.p)) < lo) list = list.map(n => ({ ...n, p: n.p + 7 }));
  return list;
}
const KEYS = d => ['no keys', 'one key', 'two keys', 'three keys'][Math.abs(d)] || `${Math.abs(d)} keys`;
function check(g) { // null when it is right, otherwise what to look at
  const want = spell(g.q.r, g.q.type), mine = [...g.notes].sort((a, b) => a.p - b.p || a.acc - b.acc);
  const same = (a, b) => mod(a.p - b.p, 7) === 0 && a.acc === b.acc;
  const missing = want.filter(w => !mine.some(m => same(w, m))), extra = mine.filter(m => !want.some(w => same(w, m)));
  if (!missing.length) return same(mine[0], want[g.q.turn]) ? null : { n: mine[0], t: `Right notes, but ${nameOf(want[g.q.turn])} belongs at the bottom, not ${nameOf(mine[0])}.` };
  for (const e of extra) { // right letter, wrong sign
    const w = missing.find(w => mod(w.p - e.p, 7) === 0);
    if (w) { const d = w.acc - e.acc; return { n: e, t: `The letters are fine so far. The ${nameOf(e)} has to go ${KEYS(d)} ${d > 0 ? 'higher' : 'lower'}.` }; }
  }
  for (const e of extra) if (missing.some(w => mod(midi(w) - midi(e), 12) === 0)) return { n: e, t: `That sounds right, but ${nameOf(e)} is the wrong letter. Every other letter, from ${nameOf(want[0])}.` };
  if (!extra.length) return { n: mine[0], t: `One note is there twice. Every scoop needs its own letter.` };
  return { n: extra[0], t: `${nameOf(extra[0])} is not in this chord. Start on ${nameOf(want[0])} and take every other letter.` };
}
async function serve() {
  const g = G; if (!g || g.lock || g.notes.length !== TYPE[g.q.type][1].length) return;
  const id = idOf(g.q), bad = check(g), fast = !!g.level.seconds;
  hear(g.notes);
  if (bad) {
    if (!g.tries++) { Kit.missed(id); g.slips.set(id, g.q); }
    g.sel = bad.n;
    if (g.tries > 1) { g.answer = voicing(g); say(`From the bottom: ${[...g.answer].sort((a, b) => a.p - b.p).map(n => nameOf(n)).join(' ')}. See the pale scoops.`); } else say(bad.t);
    return draw();
  }
  g.lock = true; g.sel = null; g.names = true; g.answer = null;
  const clean = !g.tries; if (clean) { g.first++; Kit.knew(id); }
  g.marks.push(clean ? 'ok' : 'slip'); g.count++;
  if (g.level.n) Kit.marks(g.marks, g.level.n);
  say(`${wish(g.q)}: ${[...g.notes].sort((a, b) => a.p - b.p).map(n => nameOf(n)).join(' ')}. ${clean ? 'Served!' : 'There you go.'}`);
  draw(); await wait(fast ? 450 : 1100); if (G !== g) return;
  await anim(fast ? 220 : 420, k => { if (G === g) { g.fly = k * k; draw(); } }); if (G !== g) return;
  g.level.n && g.count >= g.level.n ? end(g) : next(g);
}
function end(g) {
  G = null; const n = g.level.n;
  $('full').innerHTML = `<ellipse cx="130" cy="240" rx="120" ry="9" fill="#3aa9a2"/><g transform="translate(112 148) scale(.95)"><clipPath id="bc"><path d="M-130 -160H130V97H-130Z"/></clipPath><g clip-path="url(#bc)">${bear('glad')}</g></g><g transform="translate(206 176) scale(27)">${cone}${[5, 1, 0].map((l, i) => `<g transform="translate(0 ${-.42 - i})">${scoop(l)}</g>`).join('')}</g><circle cx="196" cy="196" r="15" fill="#fff"/><path d="M196 181A15 15 0 0 1 196 211Q206 196 196 181Z" fill="#d5e6ee"/>`;
  Kit.finish(g.level, {
    score: g.first, big: n ? `${g.first} of ${n}` : `${g.first} ${g.first === 1 ? 'cone' : 'cones'}`, got: n && Kit.grade(g.first, n),
    tell: g.first === n ? 'right on the first try. Not a drop spilled.' : 'right on the first try.',
    hard: [...g.slips.values()].map(q => `<b>${wish(q)}</b> ${names(q)}`),
  });
}

/* ---------- Placing scoops: press, slide up or down, let go ---------- */
let finger = null;
const letterAt = e => {
  const y = e.clientY - $('tile').getBoundingClientRect().top, [lo, hi] = REACH[G.staff];
  return Math.max(lo, Math.min(hi, Math.round(TOPP[G.staff] - (y - top0) / (sp / 2))));
};
const full = () => G.notes.length >= TYPE[G.q.type][1].length;
function slide(n, p) { if (n.p === p || G.notes.some(m => m !== n && m.p === p)) return false; n.p = p; n.acc = 0; return true; }
$('tile').addEventListener('pointerdown', e => {
  const g = G; if (!g || g.lock || finger !== null || e.button) return;
  const p = letterAt(e), hit = g.notes.find(n => n.p === p) || (full() ? g.notes.find(n => Math.abs(n.p - p) === 1) : null);
  finger = e.pointerId; try { $('tile').setPointerCapture(finger); } catch {}
  if (hit) g.sel = hit;
  else if (!full()) { g.sel = { p, acc: 0 }; g.notes.push(g.sel); }
  else if (g.sel) slide(g.sel, p); // all scoops are out: the marked one moves
  else return;
  Piano.play([midi(g.sel)]); draw();
});
$('tile').addEventListener('pointermove', e => { if (finger === e.pointerId && G?.sel && !G.lock && slide(G.sel, letterAt(e))) { Piano.play([midi(G.sel)]); draw(); } });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('tile').addEventListener(ev, e => { if (finger === e.pointerId) finger = null; });
function sign(a) { if (G?.sel && !G.lock) { G.sel.acc = a; Piano.play([midi(G.sel)]); draw(); } }
function bin() { if (G?.sel && !G.lock) { G.notes = G.notes.filter(n => n !== G.sel); G.sel = G.notes.at(-1) || null; draw(); } }
$('tools').onclick = e => { const b = e.target.closest('[data-acc]'); if (b) sign(+b.dataset.acc); };
$('bin').onclick = bin; $('serve').onclick = serve;
$('tile').addEventListener('keydown', e => {
  const g = G; if (!g || g.lock || e.metaKey || e.ctrlKey || e.altKey) return;
  const step = { ArrowUp: 1, ArrowDown: -1 }[e.key], [lo, hi] = REACH[g.staff];
  if (step && g.sel) { let p = g.sel.p + step; while (g.notes.some(n => n.p === p)) p += step; if (p >= lo && p <= hi) { slide(g.sel, p); Piano.play([midi(g.sel)]); } }
  else if (step || e.key === 'Enter') { if (e.repeat) return; if (full()) return serve(); let p = g.sel ? g.sel.p + 2 : TOPP[g.staff] - 8; while (g.notes.some(n => n.p === p) || p > hi) p = p > hi ? lo : p + 1; g.sel = { p, acc: 0 }; g.notes.push(g.sel); Piano.play([midi(g.sel)]); }
  else if (e.key === '#' || e.key === '+') sign(1); else if (e.key === 'b' || e.key === '-') sign(-1); else if (e.key === 'n') sign(0); else if (e.key === 'Backspace') bin(); else return;
  e.preventDefault(); draw();
});

{ // the poster: a chord on the staff is an ice cream
  const s = 27, t = 100, x = 268;
  $('poster').innerHTML = `<defs><clipPath id="cp"><rect width="400" height="270"/></clipPath></defs><g clip-path="url(#cp)"><rect width="400" height="270" fill="#ffd3dc"/>${awning(0, 400, 0, 26, 40)}
    ${lines(0, 400, t, s)}${clef('t', 12, t, s)}<g transform="translate(152 222) scale(.86)">${bear('glad')}</g>
    <g transform="translate(${x} ${t + 3.5 * s + 12}) scale(${s})">${cone}</g>${[[5, 3.5], [0, 2.5], [2, 1.5]].map(([l, y]) => `<g transform="translate(${x} ${t + y * s}) scale(${s})">${scoop(l)}</g>`).join('')}
    <g transform="translate(${x + 78} ${t + 3 * s + 12}) scale(${s})">${cone}</g>${[[6, 3], [1, 2], [3, 1]].map(([l, y]) => `<g transform="translate(${x + 78} ${t + y * s}) scale(${s})">${scoop(l)}</g>`).join('')}</g>`;
}
Kit.init({
  store: 'three-scoops', levels: LEVELS, starName: 'cones',
  star: on => `<svg class="star${on ? ' on' : ''}" viewBox="-12 -12 24 24" aria-hidden="true"><path class="cone" d="M-6 1H6L0 11Z" stroke-linejoin="round"/><path d="M-7 1A7 7 0 1 1 7 1Z"/></svg>`,
  start(level) { const g = G = { level, marks: [], slips: new Map(), first: 0, count: 0 }; next(g); if (level.seconds) Kit.clock(level.seconds, () => { if (G === g) end(g); }); },
  stop() { G = null; finger = null; },
});
new ResizeObserver(() => { if (G && ($('stage').clientWidth !== W || $('stage').clientHeight !== H)) draw(); }).observe($('stage'));
}
