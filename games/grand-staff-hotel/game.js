'use strict';
{
/* ---------- Keys: i counts fifths, so sharps are above 0 and flats below ---------- */
const FIFTHS = [3, 0, 4, 1, 5, 2, 6]; // F C G D A E B as letters
const tonic = (i, minor) => { const k = i + (minor ? 4 : 1); return { p: 28 + FIFTHS[mod(k, 7)], acc: Math.floor(k / 7) }; };
const SHARPS = [38, 35, 39, 36, 33, 37, 34], FLATS = [34, 37, 33, 36, 32, 35, 31]; // where the signs stand on the treble staff
const signsOf = i => (i > 0 ? SHARPS.slice(0, i) : FLATS.slice(0, -i)).map(p => ({ p, acc: Math.sign(i) }));
const key = (i, minor = false) => ({ i, minor });
const idOf = k => k.i + (k.minor ? 'm' : '');
const word = k => k.minor ? 'minor' : 'major';
const title = k => `${nameOf(tonic(k.i, k.minor))} ${word(k)}`;
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const many = i => !i ? 'no signs' : `${COUNT[Math.abs(i)]} ${i < 0 ? 'flat' : 'sharp'}${Math.abs(i) === 1 ? '' : 's'}`;
const range = (a, b, minor) => Array.from({ length: b - a + 1 }, (_, k) => key(a + k, minor));

const LEVELS = [
  { id: 's3', name: 'A few sharps', about: 'Major keys with up to three', pool: range(0, 3), n: 8, tip: () => 'Find the last sharp, on the right. The key is the next note up. No signs at all: C major.' },
  { id: 'f3', name: 'A few flats', about: 'The same with flats', pool: range(-3, 0), n: 8, tip: () => `The key is the name of the second to last flat. With a single flat it is ${title(key(-1))}, that one you just know.` },
  { id: 'a3', name: 'Sharps and flats', about: 'Up to three of either, now in the bass clef too', pool: range(-3, 3), n: 10, both: true, tip: () => 'Sharps: one step above the last. Flats: the second to last.' },
  { id: 's7', name: 'All the sharps', about: 'From one sharp to seven', pool: range(1, 7), n: 10, both: true, tip: () => 'One step above the last sharp, always. If that note is sharp itself, so is the key.' },
  { id: 'f7', name: 'All the flats', about: 'From one flat to seven', pool: range(-7, -1), n: 10, both: true, tip: () => 'Read the second to last flat. That is the whole trick.' },
  { id: 'a7', name: 'Full house', about: 'All fifteen major keys', pool: range(-7, 7), n: 14, both: true, tip: () => 'Sharps or flats first, then the last ones on the right.' },
  { id: 'm4', name: 'Minor guests', about: 'Nine minor keys, up to four signs', pool: range(-4, 4, true), n: 12, both: true, tip: () => `Minor with sharps: one step below the last sharp. With flats: two steps above the last flat. No signs: ${title(key(0, true))}.` },
  { id: 'mm', name: 'Major or minor', about: 'One card, two keys. Listen to what the guest wants', pool: [...range(-3, 3), ...range(-3, 3, true)], n: 14, both: true, ask: true, tip: () => 'Every card fits a major key and a minor key. The guest says which one.' },
  { id: 'rev', name: 'Lost card', about: 'The guest knows the key, you find the signs', pool: range(-6, 6), n: 12, sig: true, tip: () => 'This guest only knows the name. Pick the card that belongs to it.' },
  { id: 'rush', name: 'Rush hour', about: 'One minute, as many guests as you can', pool: range(-5, 5), seconds: 60, both: true, tip: () => 'Go!' },
];

/* ---------- Guests ---------- */
const INK = '#2a0a14';
const KINDS = [
  { fur: '#f08a3c', dark: '#c4612a', face: '#fff3e0', ear: 'point', coat: '#1f7a72', hat: 'bowler' },   // fox
  { fur: '#8a5a3c', dark: '#6b4029', face: '#e2bd92', ear: 'round', coat: '#e9b949', hat: 'none' },     // bear
  { fur: '#f4e9e2', dark: '#f2a9b8', face: '#ffffff', ear: 'long', coat: '#3f5fb0', hat: 'none' },      // rabbit
  { fur: '#f7a7b7', dark: '#e07f95', face: '#e98aa0', ear: 'flop', coat: '#2c6b45', hat: 'sun', pig: true },
  { fur: '#9aa3b5', dark: '#f0b3c0', face: '#d9deea', ear: 'big', coat: '#d9542b', hat: 'none' },       // mouse
  { fur: '#3b3547', dark: '#f2a9b8', face: '#fff', ear: 'point', coat: '#f0d9b0', hat: 'beret' },       // cat
];
function guest(k, mood = 'calm') { // the collar is at 0,0
  const c = KINDS[k], pair = fn => fn(-1) + fn(1);
  const ear = {
    point: s => `<path d="M${s * 16} -98Q${s * 34} -140 ${s * 52} -148Q${s * 62} -118 ${s * 50} -78Z" fill="${c.fur}"/><path d="M${s * 30} -106Q${s * 40} -126 ${s * 49} -132Q${s * 54} -112 ${s * 47} -92Z" fill="${c.dark}"/>`,
    round: s => `<circle cx="${s * 40}" cy="-106" r="19" fill="${c.fur}"/><circle cx="${s * 41}" cy="-105" r="10" fill="${c.dark}"/>`,
    long: s => `<g transform="rotate(${s * 12} ${s * 22} -100)"><ellipse cx="${s * 22}" cy="-134" rx="14" ry="42" fill="${c.fur}"/><ellipse cx="${s * 22}" cy="-132" rx="6.5" ry="31" fill="${c.dark}"/></g>`,
    flop: s => `<path d="M${s * 22} -106Q${s * 46} -132 ${s * 64} -114Q${s * 62} -88 ${s * 46} -82Z" fill="${c.dark}"/>`,
    big: s => `<circle cx="${s * 47}" cy="-104" r="30" fill="${c.fur}"/><circle cx="${s * 48}" cy="-103" r="20" fill="${c.dark}"/>`,
  }[c.ear];
  const hat = {
    none: '', bowler: `<path d="M-30 -106Q-30 -142 0 -142T30 -106Z" fill="#3d2230"/><path d="M-29 -114Q0 -106 29 -114L30 -106Q0 -98 -30 -106Z" fill="#d9542b"/><ellipse cx="0" cy="-105" rx="43" ry="7" fill="#2a0a14"/>`,
    sun: `<ellipse cx="0" cy="-108" rx="60" ry="12" fill="#ffd57a"/><path d="M-30 -110Q-28 -138 0 -138T30 -110Z" fill="#ffe6ab"/><path d="M-30 -117Q0 -108 30 -117V-109Q0 -101 -30 -109Z" fill="#d9385e"/>`,
    beret: `<path d="M-40 -104Q-46 -128 -4 -130Q44 -130 40 -108Q4 -98 -40 -104Z" fill="#d9385e"/><path d="M0 -129L4 -138" stroke="#d9385e" stroke-width="5" stroke-linecap="round"/>`,
  }[c.hat];
  const brow = mood === 'huff' ? pair(s => `<path d="M${s * 10} -80L${s * 28} -88" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`) : '';
  const eyes = mood === 'glad' ? pair(s => `<path d="M${s * 20 - 8} -68Q${s * 20} -80 ${s * 20 + 8} -68" fill="none" stroke="${k === 5 ? '#fff' : INK}" stroke-width="4.5" stroke-linecap="round"/>`)
    : pair(s => `<ellipse cx="${s * 20}" cy="-70" rx="${k === 5 ? 10 : 7}" ry="${k === 5 ? 11 : 9}" fill="${k === 5 ? '#ffe28a' : INK}"/>${k === 5 ? `<ellipse cx="${s * 20}" cy="-70" rx="4" ry="9" fill="${INK}"/>` : `<circle cx="${s * 20 + 2.4}" cy="-73.5" r="2.6" fill="#fff"/>`}`);
  const mouth = mood === 'huff' ? `<path d="M-10 -28Q0 -37 10 -28" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`
    : mood === 'glad' ? `<path d="M-15 -38Q0 -34 15 -38Q12 -18 0 -18T-15 -38Z" fill="#7d1233"/><path d="M-8 -23Q0 -29 8 -23Q4 -18 0 -18T-8 -23Z" fill="#f58ba0"/>`
    : `<path d="M-11 -36Q-5 -29 0 -36Q5 -29 11 -36" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<path d="M-84 190Q-92 26 -44 6Q0 -10 44 6Q92 26 84 190Z" fill="${c.coat}"/><path d="M30 0Q92 20 84 190H46Q58 60 30 0Z" fill="${INK}" opacity=".16"/>
    <path d="M-24 -4L0 30L24 -4Z" fill="#fff"/><path d="M0 10L-16 0V20ZM0 10L16 0V20Z" fill="#d9385e"/>
    ${pair(ear)}<path d="M0 -118C36 -118 58 -92 57 -58C56 -20 30 0 0 0S-56 -20 -57 -58C-58 -92 -36 -118 0 -118Z" fill="${c.fur}"/>
    <path d="M30 -110C48 -100 58 -82 57 -58C56 -20 30 0 0 0C34 -12 50 -52 30 -110Z" fill="${INK}" opacity=".1"/>
    ${c.pig ? '' : `<path d="M0 -58C26 -58 36 -40 32 -24C26 -4 12 -2 0 -2S-26 -4 -32 -24C-36 -40 -26 -58 0 -58Z" fill="${c.face}"/>`}
    ${eyes}${brow}${c.pig ? `<ellipse cx="0" cy="-48" rx="20" ry="14" fill="${c.face}"/><ellipse cx="-7" cy="-48" rx="3.4" ry="5" fill="#8e2c48"/><ellipse cx="7" cy="-48" rx="3.4" ry="5" fill="#8e2c48"/><g transform="translate(0 8)">${mouth}</g>` : `<path d="M-9 -53Q0 -58 9 -53Q7 -43 0 -42Q-7 -43 -9 -53Z" fill="${k === 2 ? '#e07f95' : INK}"/>${mouth}`}${hat}`;
}
const paw = (k, x, y) => `<rect x="${x - 13}" y="${y - 17}" width="26" height="34" rx="13" fill="${KINDS[k].fur}"/><path d="M${x - 4} ${y + 6}V${y + 15}M${x + 5} ${y + 6}V${y + 15}" stroke="${INK}" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
const roomKey = (x, y, k = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><circle r="11" fill="none" stroke="#e0a83f" stroke-width="6"/><path d="M0 12V48M0 36H11M0 46H14" stroke="#e0a83f" stroke-width="6" stroke-linecap="round"/><path d="M-6 -30H6L10 -8Q0 -2 -10 -8Z" fill="#8e1238"/></g>`;

/* A key signature on a card: x is the left end of the staff, sp the gap between lines. */
function signature(k, st, x, top, sp, w, bad = -1) {
  let o = lines(x, x + w, top, sp) + clef(st, x + sp * .4, top, sp);
  const down = st === 'b' ? 14 : 0;
  signsOf(k.i).forEach((n, j) => { o += glyph(n.acc > 0 ? 'sharp' : 'flat', x + sp * (3.7 + j * 1.05), yAt({ p: n.p - down, staff: st }, top, sp), sp, j === bad ? 'mark' : 'ink'); });
  return o;
}
const telling = k => { const n = Math.abs(k.i); return !n ? -1 : k.minor || k.i > 0 || n === 1 ? n - 1 : n - 2; }; // the sign that gives the key away

/* ---------- The lobby ---------- */
const lobby = () => {
  const stripes = Array.from({ length: 26 }, (_, i) => `<path d="M${-300 + i * 40} -200H${-280 + i * 40}V320H${-300 + i * 40}Z" fill="#b32f54"/>`).join('');
  const lamp = x => `<path d="M${x} 96V126" stroke="#e0a83f" stroke-width="6"/><circle cx="${x}" cy="128" r="9" fill="#e0a83f"/><path d="M${x - 24} 96L${x - 14} 58H${x + 14}L${x + 24} 96Z" fill="#ffe9b8"/><path d="M${x + 4} 58H${x + 14}L${x + 24} 96H${x + 8}Z" fill="#ffd57a"/>`;
  return `<rect x="-400" y="-300" width="1200" height="700" fill="#c23a5f"/>${stripes}${lamp(42)}${lamp(358)}${lamp(-120)}${lamp(520)}<rect x="-400" y="196" width="1200" height="150" fill="#7a2f22"/><path d="M-400 196H800V204H-400Z" fill="#e0a83f"/>`;
};
const counter = `<path d="M-400 272H800V420H-400Z" fill="#5a2a1c"/><path d="M-400 266H800V280H-400Z" fill="#a9573a"/><path d="M-400 266H800V270H-400Z" fill="#d98a5f"/>
  <ellipse cx="44" cy="267" rx="25" ry="5" fill="#3b180f"/><path d="M23 264Q23 242 44 242T65 264Z" fill="#e0a83f"/><path d="M50 243Q65 248 65 264H56Q58 250 50 243Z" fill="#b97f22"/><circle cx="44" cy="239" r="4" fill="#ffe9b8"/>`;

let G = null;
const say = Kit.say;
function scene(g, dx = 0, mood = 'calm') {
  const q = g.q, k = g.face, sp = 14.5, w = 196, sig = !g.level.sig || g.done;
  const wants = g.level.ask ? `In ${word(q)}, please.` : '';
  $('scene').innerHTML = `${lobby()}<g transform="translate(${f(dx)} 0)"><ellipse cx="200" cy="276" rx="100" ry="8" fill="#3b180f" opacity=".5"/><g transform="translate(200 158) scale(.92)">${guest(k, mood)}</g>
    <g transform="rotate(-1.2 200 216)"><path d="M84 160H320V268H84Z" fill="#6b1230" opacity=".45" transform="translate(4 5)"/><rect x="82" y="156" width="236" height="110" rx="4" fill="#fffaf0"/>
    ${sig ? signature(q, g.staff, 200 - w / 2, 181, sp, w, g.show ? telling(q) : -1) : `<text x="200" y="226" font-size="42" class="title" fill="${INK}">${title(q)}</text>`}</g>
    ${paw(k, 82, 214)}${paw(k, 318, 210)}</g>
    ${wants && !dx ? `<g><path d="M262 38H386Q394 38 394 46V74Q394 82 386 82H280L258 96L264 80Q256 80 256 72V46Q256 38 264 38Z" fill="#fffaf0"/><text x="325" y="66" font-size="17" fill="${INK}">${wants}</text></g>` : ''}${counter}
    ${g.done ? roomKey(200 + dx, 100 + 150, 1, -20) : ''}`;
  $('scene').setAttribute('aria-label', g.level.sig ? `A guest asks for ${title(q)}` : `A guest holds up a card with ${many(q.i)} in the ${g.staff === 't' ? 'treble' : 'bass'} clef${wants ? '. ' + wants : ''}`);
}
const byName = (a, b) => { // the rack is in the order of the alphabet, so the place of a hook gives nothing away
  const x = tonic(a.i, a.minor), y = tonic(b.i, b.minor); return a.minor - b.minor || mod(x.p - 5, 7) - mod(y.p - 5, 7) || x.acc - y.acc;
};
function rack(g) {
  const hooks = g.hooks, n = hooks.length, wide = innerWidth >= 760;
  $('rack').className = g.level.sig ? 'sig' : n > 9 ? 'many' : '';
  $('rack').style.setProperty('--c', g.level.sig ? (wide ? 2 : 3) : n > 9 ? 5 : n > 4 ? (wide || n === 9 ? 3 : 4) : wide ? 2 : 4);
  $('rack').innerHTML = hooks.map((k, i) => {
    const cls = g.wrong.has(idOf(k)) ? 'no' : (g.show || g.done) && idOf(k) === idOf(g.q) ? 'yes' : '';
    return g.level.sig ? `<button data-k="${i}" class="${cls}" aria-label="${many(k.i)}"><svg viewBox="0 0 118 70" aria-hidden="true">${signature(k, 't', 3, 16, 9.6, 112)}</svg></button>`
      : `<button data-k="${i}" class="${cls}"><b>${nameOf(tonic(k.i, k.minor))}</b><span>${word(k)}</span></button>`;
  }).join('');
}
async function next(g) {
  const last = g.face; do g.face = rnd(KINDS.length); while (g.face === last);
  g.q = Kit.pick(g.level.pool, idOf, g); g.staff = g.level.both && rnd(2) ? 'b' : 't';
  g.wrong = new Set(); g.done = g.show = false; g.lock = true;
  if (g.level.sig) { // nearby signatures, and always one with as many signs of the other sort
    const others = shuffle(g.level.pool.filter(k => k.i !== g.q.i)), twin = others.filter(k => k.i === -g.q.i);
    const near = others.filter(k => k.i !== -g.q.i).sort((a, b) => Math.abs(a.i - g.q.i) - Math.abs(b.i - g.q.i)).slice(0, 5 - twin.length);
    g.hooks = shuffle([g.q, ...twin, ...near]);
  } else g.hooks = [...g.level.pool].sort(byName);
  if (g.level.n) Kit.marks(g.marks, g.level.n);
  rack(g); say(g.count ? (g.level.n ? `Guest ${g.count + 1} of ${g.level.n}.` : `${g.first} ${g.first === 1 ? 'guest' : 'guests'} happy so far.`) : g.level.tip());
  g.lock = false; // answers count while the guest is still walking in
  const q = g.q;
  await anim(g.level.seconds ? 180 : 320, k => { if (G === g && g.q === q && !g.done && !g.show && !g.wrong.size) scene(g, -330 * (1 - k) ** 2); });
}
function why(g, k) { // k is the key handed over
  const q = g.q, last = signsOf(q.i).at(-1);
  if (q.i === k.i) return `Same signs, but this guest wants ${word(q)}.`;
  if (g.level.sig) return `That card has ${many(k.i)} and belongs to ${title(k)}.`;
  const start = `${title(k)} has ${many(k.i)}, this card has ${many(q.i)}. `;
  if (!q.i) return start;
  if (q.minor) return start + (q.i > 0 ? `Go one step down from the last sharp, ${nameOf(last)}.` : `Go two steps up from the last flat, ${nameOf(last)}.`);
  return start + (q.i > 0 ? `Go one step up from the last sharp, ${nameOf(last)}.` : q.i < -1 ? 'Read the second to last flat.' : '');
}
function because(q) {
  const s = signsOf(q.i).map(n => nameOf(n));
  return q.i ? `${title(q)}: ${s.join(' ')}.` : `${title(q)} has no signs.`;
}
async function answer(k) {
  const g = G; if (!g || g.lock || g.wrong.has(idOf(k))) return;
  const q = g.q, id = idOf(q);
  const root = midi(tonic(k.i, k.minor)) - (tonic(k.i, k.minor).p > 32 ? 12 : 0);
  if (id !== idOf(k)) {
    if (!g.wrong.size) { Kit.missed(id); g.slips.set(id, q); }
    g.wrong.add(idOf(k)); Piano.play([root, root + (k.minor ? 3 : 4)]);
    if (g.wrong.size > 1) { g.show = true; say(`It is ${because(q)} Hand over the marked ${g.level.sig ? 'card' : 'key'}.`); } else say(why(g, k));
    rack(g); scene(g, 0, 'huff'); return;
  }
  g.lock = true; g.done = true; const clean = !g.wrong.size;
  if (clean) { g.first++; Kit.knew(id); }
  g.marks.push(clean ? 'ok' : 'slip'); g.count++;
  if (g.level.n) Kit.marks(g.marks, g.level.n);
  Piano.play([root, root + (q.minor ? 3 : 4), root + 7, root + 12], .11);
  say(because(q)); rack(g); scene(g, 0, 'glad');
  await wait(g.level.seconds ? 420 : 1250); if (G !== g) return;
  await anim(g.level.seconds ? 160 : 300, t => { if (G === g) scene(g, 340 * t * t, 'glad'); }); if (G !== g) return;
  if (g.level.n && g.count >= g.level.n) end(g); else next(g);
}
function end(g) {
  G = null; const n = g.level.n;
  $('full').innerHTML = `<clipPath id="fc"><path d="M-40 -60H300V206Q130 232 -40 206Z"/></clipPath><g clip-path="url(#fc)"><g transform="translate(130 160)">${guest(g.face, 'glad')}</g></g>${roomKey(206, 130, 1.3, 14)}`;
  Kit.finish(g.level, {
    score: g.first, big: n ? `${g.first} of ${n}` : `${g.first} ${g.first === 1 ? 'guest' : 'guests'}`, got: n && Kit.grade(g.first, n),
    tell: g.first === n ? 'right on the first try. A perfect evening at the desk.' : 'right on the first try.',
    hard: [...g.slips.values()].map(q => `<b>${title(q)}</b> ${q.i ? signsOf(q.i).map(s => nameOf(s)).join(' ') : 'no signs'}`),
  });
}
$('rack').onclick = e => { const b = e.target.closest('[data-k]'); if (b && G) answer(G.hooks[b.dataset.k]); };

{ // the poster
  $('poster').innerHTML = `<defs><clipPath id="cp"><rect width="400" height="250"/></clipPath></defs><g clip-path="url(#cp)"><g transform="translate(0 -20)">${lobby()}</g>
    <g transform="translate(76 156) scale(.86)">${guest(5)}</g><g transform="translate(330 160) scale(.9)">${guest(2)}</g>
    <g transform="translate(204 146) scale(1)">${guest(0, 'glad')}</g>
    <g transform="rotate(-3 204 192)"><rect x="104" y="134" width="200" height="104" rx="4" fill="#fffaf0"/>${signature(key(2), 't', 118, 156, 12, 172)}</g>${paw(0, 104, 196)}${paw(0, 304, 186)}
    <path d="M0 232H400V250H0Z" fill="#5a2a1c"/><path d="M0 228H400V237H0Z" fill="#d98a5f"/>${roomKey(352, 196, 1, 24)}</g>`;
}
Kit.init({
  store: 'grand-staff-hotel', levels: LEVELS, starName: 'stars',
  star: on => `<svg class="star${on ? ' on' : ''}" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -10L2.9 -3.6L9.8 -3L4.6 1.6L6.2 8.4L0 4.8L-6.2 8.4L-4.6 1.6L-9.8 -3L-2.9 -3.6Z"/></svg>`,
  start(level) { const g = G = { level, marks: [], slips: new Map(), first: 0, count: 0, face: -1 }; next(g); if (level.seconds) Kit.clock(level.seconds, () => { if (G === g) end(g); }); },
  stop() { G = null; },
});
addEventListener('resize', () => { if (G) rack(G); });
}
