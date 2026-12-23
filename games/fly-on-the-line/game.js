'use strict';
{
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const f = v => v.toFixed(1);
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- Notes, written as in the Staff Reader ----------
   A note is { p, acc, staff }. p counts letters upward from C0, so middle C (C4) is 28.
   acc is +1 for a sharp and -1 for a flat. staff is 't' for treble or 'b' for bass. */
const LETTERS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11], SOL = ['Do','Re','Mi','Fa','Sol','La','Si'];
const TOPP = { t: 38, b: 26 };  // the letter on the top line of each staff
const midi = n => 12 + Math.floor(n.p / 7) * 12 + NATURAL[mod(n.p, 7)] + n.acc;
const isBlack = m => [1,3,6,8,10].includes(m % 12);
const letterOf = (m, flat) => { // the note a piano key stands for
  const acc = isBlack(m) ? (flat ? -1 : 1) : 0, white = m - acc;
  return { p: (Math.floor(white / 12) - 1) * 7 + NATURAL.indexOf(white % 12), acc };
};
function nameOf({ p, acc }) {
  const i = mod(p, 7), L = LETTERS[i], sign = acc ? (acc < 0 ? '♭' : '♯') : '';
  if (S.names === 'do') return SOL[i] + sign;
  if (S.names === 'en') return L + sign;
  if (L === 'B') return acc < 0 ? 'B' : 'H' + (acc ? 'is' : '');
  return L + (acc > 0 ? 'is' : acc < 0 ? (L === 'A' || L === 'E' ? 's' : 'es') : '');
}
const ORD = ['first','second','third','fourth','fifth'];
function place(n) { // where a note sits, in the words a teacher would use
  const i = n.p - TOPP[n.staff] + 8, staff = n.staff === 't' ? 'treble staff' : 'bass staff';
  if (i >= 0 && i <= 8) return `${i % 2 ? 'in' : 'on'} the ${ORD[i >> 1]} ${i % 2 ? 'space' : 'line'} of the ${staff}`;
  const out = i < 0 ? -i : i - 8, side = i < 0 ? 'below' : 'above';
  if (out === 1) return `just ${side} the ${staff}`;
  return `${out % 2 ? side : 'on'} the ${ORD[(out >> 1) - 1]} ledger line ${side} the ${staff}`;
}

/* ---------- Levels ---------- */
const span = (staff, a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ p: a + i, acc: 0, staff }));
const INSIDE = [...span('b', 18, 26), ...span('t', 28, 38)];
const SIGNED = INSIDE.flatMap(n => {
  const L = LETTERS[mod(n.p, 7)];
  return [...('CDFGA'.includes(L) ? [{ ...n, acc: 1 }] : []), ...('DEGAB'.includes(L) ? [{ ...n, acc: -1 }] : [])];
});
// keys: the piano shown, in letters. On a narrow screen a long piano is cut in two at middle C.
const LEVELS = [
  { id: 'five', name: 'First five', about: 'Middle C and the four notes above it', keys: [28, 35], pool: span('t', 28, 32), n: 10,
    tip: () => `The note on its own little line under the staff is middle ${nameOf({ p: 28, acc: 0 })}. Its key has a dot.` },
  { id: 'treble', name: 'Up the treble', about: 'Every line and space of the treble staff', keys: [28, 39], pool: span('t', 28, 38), n: 12,
    tip: () => `The treble clef curls around the second line. That line is ${nameOf({ p: 32, acc: 0 })}.` },
  { id: 'fbass', name: 'Down from middle C', about: 'Five notes at the top of the bass staff', keys: [21, 28], pool: span('b', 24, 28), n: 10,
    tip: () => `The two dots of the bass clef sit around the fourth line. That line is ${nameOf({ p: 24, acc: 0 })}.` },
  { id: 'bass', name: 'Deep in the bass', about: 'Every line and space of the bass staff', keys: [17, 28], pool: span('b', 18, 28), n: 12,
    tip: () => `The bottom line of the bass staff is ${nameOf({ p: 18, acc: 0 })}, the top line is ${nameOf({ p: 26, acc: 0 })}.` },
  { id: 'both', name: 'Two hands', about: 'Treble and bass, all mixed up', keys: [17, 39], pool: INSIDE, n: 14,
    tip: () => W < 700 ? 'The piano is cut in two here: treble keys on top, bass keys below.' : 'Look at the staff first, treble or bass, then at the line.' },
  { id: 'ledger', name: 'Off the edge', about: 'Ledger lines above, below and between', keys: [14, 42], n: 14,
    pool: [...span('t', 26, 29), ...span('t', 39, 42), ...span('b', 14, 17), ...span('b', 27, 30)],
    tip: () => 'Count on from the edge of the staff: line, space, line, space.' },
  { id: 'signs', name: 'Sharp and flat', about: 'Black keys, with a few white ones between', keys: [17, 39], pool: [...SIGNED, ...INSIDE.filter((_, i) => i % 3 === 0)], n: 14,
    tip: () => '♯ means the next key to the right, ♭ the next key to the left.' },
  { id: 'rows', name: 'Four in a row', about: 'Read a whole line from left to right', keys: [17, 39], pool: INSIDE, n: 16, row: 4,
    tip: () => 'Play them from left to right. Peek at the next note while you play this one.' },
  { id: 'minute', name: 'One minute', about: 'How many can the frog eat before time runs out?', keys: [17, 39], pool: INSIDE, seconds: 60,
    tip: () => 'Go!' },
];

/* ---------- What is remembered ---------- */
const STORE = 'fly-on-the-line';
const S = { names: 'en', keynames: false, best: {}, hard: {} }; // hard: how often each note was missed lately
try {
  const other = JSON.parse(localStorage.getItem('staff-reader')); // same note names as in the Staff Reader
  if (['en','de','do'].includes(other?.names)) S.names = other.names;
} catch {}
try {
  const o = JSON.parse(localStorage.getItem(STORE)) || {};
  if (['en','de','do'].includes(o.names)) S.names = o.names;
  S.keynames = o.keynames === true;
  for (const k of ['best', 'hard']) for (const [i, v] of Object.entries(o[k] || {})) if (Number.isFinite(v)) S[k][i] = v;
} catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch {} };
const idOf = n => n.staff + n.p + '/' + n.acc;

/* ---------- Pictures ---------- */
const glyph = (g, x, y, k, cls = 'ink') => `<path class="${cls}" transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})" d="${GLYPHS[g]}"/>`;
// The frog sits with its feet at 0,0. look is where its eyes point, fat is how much it has eaten (0 to 1).
function frog(look = [0, -1], open = false, fat = 0) {
  const b = 34 + fat * 17, d = Math.hypot(...look) || 1, ex = look[0] / d * 4.5, ey = look[1] / d * 4.5;
  const mix = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; // the lower half of the body's right edge, for the shade
  const e1 = mix([30, -72], [b + 4, -58]), e2 = mix([b + 4, -58], [b, -26]), e3 = mix(e1, e2), edge = [e2, e3, mix(mix(mix([0, -72], [30, -72]), e1), e3)].map(p => p.map(f).join(' '));
  const foot = x => `<path d="M${x - 13} 0Q${x - 15} -8 ${x - 7} -7Q${x} -13 ${x + 7} -7Q${x + 15} -8 ${x + 13} 0Z" fill="#36b34a"/>`;
  return `<ellipse cx="${-b * .86}" cy="-15" rx="17" ry="15" fill="#1b7a34"/><ellipse cx="${b * .86}" cy="-15" rx="17" ry="15" fill="#1b7a34"/>
    <path d="M${-b} -26C${-b - 4} -58 -30 -72 0 -72S${b + 4} -58 ${b} -26C${b + 2} -6 20 -2 0 -2S${-b - 2} -6 ${-b} -26Z" fill="#36b34a"/>
    <path d="M${edge[2]}C${edge[1]} ${edge[0]} ${b} -26C${b + 2} -6 20 -2 0 -2C${b * .8} -10 ${b * .86} -34 ${edge[2]}Z" fill="#1b7a34" opacity=".45"/>
    <ellipse cx="0" cy="-20" rx="${b * .66}" ry="17" fill="#c9ef9d"/>${foot(-b * .72)}${foot(b * .72)}
    ${[-19, 19].map(x => `<circle cx="${x}" cy="-73" r="15" fill="#36b34a"/><circle cx="${x}" cy="-75" r="11" fill="#fff"/><circle cx="${f(x + ex)}" cy="${f(-75 + ey)}" r="5.6" fill="#16291b"/><circle cx="${f(x + ex + 1.8)}" cy="${f(-77 + ey)}" r="1.8" fill="#fff"/>`).join('')}
    <circle cx="-29" cy="-48" r="5" fill="#ff9dbb"/><circle cx="29" cy="-48" r="5" fill="#ff9dbb"/>
    ${open ? '<ellipse cx="0" cy="-47" rx="17" ry="9" fill="#7d1233"/>' : '<path d="M-21 -51Q0 -36 21 -51" fill="none" stroke="#16291b" stroke-width="3.6" stroke-linecap="round"/>'}`;
}
const MOUTH = 47;
// A note head with wings and eyes. Origin: the middle of the head, one unit: one staff space.
const fly = alive => (alive ? `<g transform="translate(-.12 -.36) rotate(-28)"><ellipse class="wing" cx="0" cy="-.72" rx=".36" ry=".74"/></g><g transform="translate(.16 -.36) rotate(24)"><ellipse class="wing" cx="0" cy="-.72" rx=".36" ry=".74"/></g>` : '')
  + `<path class="ink" transform="translate(-.59 0)" d="${GLYPHS.head}"/>`
  + (alive ? `<circle cx="-.3" cy="-.08" r=".22" fill="#fff"/><circle cx=".14" cy="-.14" r=".22" fill="#fff"/><circle cx="-.33" cy="-.03" r=".1" fill="#16291b"/><circle cx=".11" cy="-.09" r=".1" fill="#16291b"/>` : '');
const lily = on => `<svg class="lily${on ? ' on' : ''}" viewBox="-12 -12 24 24" aria-hidden="true">${[72, -72, 36, -36, 0].map(a => `<path transform="rotate(${a} 0 6)" d="M0 7C-5 2 -4 -5 0 -10C4 -5 5 2 0 7Z"/>`).join('')}<circle cx="0" cy="5" r="2.4"/></svg>`;

{ // the poster on the first page
  const lines = [0,1,2,3,4].map(i => `<path d="M-900 ${44 + i * 24}H-40C80 ${44 + i * 24} 130 ${20 + i * 24} 230 ${26 + i * 24}S360 ${40 + i * 22} 440 ${18 + i * 22}" fill="none" stroke="#16291b" stroke-width="2.4"/>`).join('');
  const at = (x, y, k = 24, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M.52 -.15V-3.3" stroke="#16291b" stroke-width=".13"/>${fly(true)}</g>`;
  const pad = (x, y, w, cut) => { // a lily pad seen from low down, with its notch at the given angle
    const at = a => `${f(x + w * Math.cos(a))} ${f(y + w * .2 * Math.sin(a))}`, d = `M${x} ${y}L${at(cut + .16)}A${w} ${w * .2} 0 1 1 ${at(cut - .16)}Z`;
    return `<ellipse cx="${x}" cy="${y + 6}" rx="${w}" ry="${w * .2}" fill="#16291b"/><path d="${d}" fill="#1b7a34"/>`;
  };
  $('poster').innerHTML = `<defs><clipPath id="cp"><path d="M0 -100H400V400H0Z"/></clipPath></defs><g clip-path="url(#cp)">${lines}
    ${glyph('treble', 14, 116, 24)}${at(118, 109, 24, -4)}${at(334, 88, 24, 3)}
    ${pad(50, 196, 40, 2.4)}${pad(236, 206, 112, .5)}
    <g transform="translate(232 210) scale(1.32)">${frog([-1, -.7], true, .35)}</g>
    <path d="M230 148C196 148 160 138 128 112" fill="none" stroke="#e8326a" stroke-width="9" stroke-linecap="round"/></g>`;
}

/* ---------- The staff and the piano ---------- */
let G = null;                 // the round being played
let W = 0, H = 0, s = 9;      // s is half the distance between two lines: one letter
let topY, KEYS = [], kw, kh;  // KEYS: { m, x, y, black }
let sitting = 60, held = null, cursor = null, eyes = [0, -1], mouth = false;
const yOf = n => topY[n.staff] + (TOPP[n.staff] - n.p) * s;
const keyFor = m => KEYS.find(k => k.m === m);
const frogSize = () => Math.max(.44, Math.min(.85, kw * 1.7 / 100, kh * .5 / 88)); // small enough to leave the keys readable
const perch = m => { const k = keyFor(m); return [k.x, k.y + (k.black ? kh * .56 : kh * .97)]; };
let noteX;                    // where each note of the row stands

function layout() {
  W = $('stage').clientWidth; H = $('stage').clientHeight; if (!W || !G) return false;
  const [lo, hi] = G.level.keys, grand = lo < 28 && hi > 28;
  const rows = grand && W < 700 ? [[28, hi], [lo, 27]] : [[lo, hi]];
  kh = Math.min(rows.length > 1 ? 116 : 190, H * (rows.length > 1 ? .22 : .38));
  const most = Math.max(...rows.map(([a, b]) => b - a + 1)), steps = grand ? 39 : 23, room = H - kh * rows.length;
  kw = W / most; s = Math.min(15, room / steps, W / 26);
  const y0 = (room - steps * s) / 2 + 6 * s;
  topY = grand ? { t: y0, b: y0 + 19 * s } : { t: y0 + s, b: y0 + s };
  KEYS = [];
  rows.forEach(([a, b], r) => {
    const y = room + r * kh, w = W / (b - a + 1);
    for (let p = a; p <= b; p++) {
      const m = midi({ p, acc: 0 }), x = (p - a + .5) * w;
      KEYS.push({ m, x, y, w });
      if (p < b && isBlack(m + 1)) KEYS.push({ m: m + 1, x: x + w / 2, y, w, black: true });
    }
  });
  const x0 = s * 9.5, n = G.notes.length;
  noteX = G.notes.map((_, i) => n === 1 ? x0 + (W - x0) * .42 : x0 + (W - x0) * (i + .5) / n);
  return true;
}
function drawNote(n, x, { alive = true, ghost = false } = {}) {
  const sp = s * 2, y = yOf(n), top = TOPP[n.staff], up = n.p < top - 4, mid = yOf({ ...n, p: top - 4 });
  let led = '';
  const ledger = p => { const ly = yOf({ ...n, p }); led += `<line class="led" x1="${f(x - sp * 1.05)}" x2="${f(x + sp * 1.05)}" y1="${f(ly)}" y2="${f(ly)}"/>`; };
  for (let p = top + 2; p <= n.p; p += 2) ledger(p);
  for (let p = top - 10; p >= n.p; p -= 2) ledger(p);
  if (ghost) return `<g class="ghost">${led}<path transform="translate(${f(x - sp * .59)} ${f(y)}) scale(${f(sp)})" d="${GLYPHS.head}"/><text class="tag" x="${f(x + sp * 1.25 + 8)}" y="${f(y + 6)}" font-size="18">${nameOf(n)}</text></g>`;
  const sx = up ? x + sp * .54 : x - sp * .54, end = up ? Math.min(y - 7 * s, mid) : Math.max(y + 7 * s, mid);
  return `${led}<g class="bug" data-x="${f(x)}" data-y="${f(y)}"><line class="stem" x1="${f(sx)}" x2="${f(sx)}" y1="${f(y)}" y2="${f(end)}"/>`
    + (n.acc ? glyph(n.acc > 0 ? 'sharp' : 'flat', x - sp * 1.95, y, sp) : '')
    + `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sp)})">${fly(alive)}</g></g>`;
}
function draw() {
  if (!layout()) return;
  const sp = s * 2, [lo, hi] = G.level.keys, staves = lo < 28 && hi > 28 ? ['t', 'b'] : [lo >= 28 ? 't' : 'b'];
  const x0 = staves[1] ? sp * 1.1 : 0; let o = '';
  for (const st of staves) {
    for (let i = 0; i < 5; i++) { const y = topY[st] + i * sp; o += `<line class="ln" x1="${f(x0)}" x2="${W}" y1="${f(y)}" y2="${f(y)}"/>`; }
    o += glyph(st === 't' ? 'treble' : 'bass', x0 + sp * .5, topY[st] + (st === 't' ? 3 : 1) * sp, sp);
  }
  if (staves[1]) {
    const a = topY.t, b = topY.b + 4 * sp;
    o += `<line class="ln" x1="${f(x0)}" x2="${f(x0)}" y1="${f(a)}" y2="${f(b)}"/><path class="ink" transform="translate(${f(x0 - sp * .85)} ${f(b)}) scale(${f(sp * 1.9)} ${f((b - a) / 3.99)})" d="${GLYPHS.brace}"/>`;
  }
  G.notes.forEach((n, i) => {
    if (i < G.k || (i === G.k && G.eaten)) o += `<text class="tag good" x="${f(noteX[i])}" y="${f(yOf(n) + 11)}" font-size="${f(Math.max(24, sp * 1.5))}">${nameOf(n)}</text>`;
    else o += drawNote(n, noteX[i], { alive: i === G.k });
  });
  if (G.ghost) o += drawNote(G.ghost, Math.min(noteX[G.k] + sp * 2.9, W - 50), { ghost: true });
  const now = G.notes[G.k], show = G.missed > 1 || G.eaten ? midi(now) : null;
  for (const black of [false, true]) for (const k of KEYS) if (!!k.black === black) {
    const cls = k.m === held ? ' hold' : k.m === show ? ' good' : k.m === G.bad ? ' bad' : '';
    const w = k.black ? k.w * .64 : k.w, h = k.black ? kh * .6 : kh - 1;
    o += `<rect class="${k.black ? 'k' : 'w'}${cls}" x="${f(k.x - w / 2)}" y="${f(k.y)}" width="${f(w)}" height="${f(h)}" rx="${k.black ? 2 : 3}"/>`;
    if (k.m === cursor) o += `<rect class="cur" x="${f(k.x - w / 2 + 1.5)}" y="${f(k.y + 1.5)}" width="${f(w - 3)}" height="${f(h - 3)}" rx="3"/>`;
    if (!k.black && k.m === 60) o += `<circle class="ink" cx="${f(k.x)}" cy="${f(k.y + kh * .7)}" r="${f(Math.min(6, k.w * .16))}"/>`;
    if (!k.black && (S.keynames || k.m % 12 === 0)) o += `<text class="kn" x="${f(k.x)}" y="${f(k.y + kh - 9)}" font-size="${S.names === 'do' && k.w < 34 ? 13 : 15}">${nameOf(letterOf(k.m))}</text>`;
  }
  $('pond').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('pond').innerHTML = o + '<g id="frog"></g><g id="tongue"></g>';
  if (!keyFor(sitting)) sitting = 60;
  setFrog(...perch(sitting));
}
let frogAt = [0, 0];
const fatness = () => G ? Math.min(1, G.score / (G.level.n || 25)) : 0;
function setFrog(x, y, squash = 1) {
  frogAt = [x, y]; const k = frogSize();
  const n = G.notes[G.k]; if (n && !G.eaten) eyes = [noteX[G.k] - x, yOf(n) - y];
  $('frog').setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)} ${(k * squash).toFixed(3)})`);
  $('frog').innerHTML = frog(eyes, mouth, fatness());
}
function anim(ms, step) {
  if (calm.matches) { step(1); return Promise.resolve(); }
  return new Promise(done => {
    const t0 = performance.now();
    const tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); step(k); k < 1 ? requestAnimationFrame(tick) : done(); };
    requestAnimationFrame(tick);
  });
}
async function hop(g, m, ms) {
  const [x0, y0] = frogAt; sitting = m;
  if (m && keyFor(m)) await anim(ms, k => {
    if (G !== g) return;
    const [x1, y1] = perch(m), up = Math.min(70, 26 + Math.abs(x1 - x0) * .25);
    setFrog(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * up, 1 + Math.sin(k * Math.PI) * .12);
  });
}
async function eat(g, ms) {
  const bug = document.querySelectorAll('#pond .bug')[0]; if (!bug) return; // eaten notes are gone, so the first one is it
  const tongue = (x, y) => { const [fx, fy] = frogAt, my = fy - MOUTH * frogSize(); $('tongue').innerHTML = `<path stroke-width="${f(Math.max(5, 9 * frogSize()))}" d="M${f(fx)} ${f(my)}L${f(fx + (x - fx))} ${f(y)}"/>`; };
  const bx = +bug.dataset.x, by = +bug.dataset.y;
  const mix = k => { const [fx, fy] = frogAt, my = fy - MOUTH * frogSize(); return [fx + (bx - fx) * k, my + (by - my) * k]; };
  mouth = true; setFrog(...frogAt);
  await anim(ms * .45, k => { if (G === g) tongue(...mix(k)); });
  await anim(ms * .55, k => {
    if (G !== g) return;
    const [x, y] = mix(1 - k), z = 1 - k * .75; tongue(x, y);
    bug.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${z.toFixed(3)}) translate(${-bx} ${-by})`);
  });
  mouth = false;
}

/* ---------- Playing ---------- */
const say = t => { $('msg').textContent = t; };
function pick(g) { // notes you have missed come up more often, and never the same one twice running
  const last = g.last, pool = g.level.pool.filter(n => !last || idOf(n) !== last);
  const w = pool.map(n => (1 + 2 * (S.hard[idOf(n)] || 0)) / (1 + 2 * (g.asked[idOf(n)] || 0)) ** 2);
  let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
  while (i < pool.length - 1 && (r -= w[i]) > 0) i++;
  return pool[i];
}
function row(g, len) { // a small tune: mostly steps, now and then a jump, all on one staff
  const first = pick(g), out = [first], pool = g.level.pool.filter(n => n.staff === first.staff);
  while (out.length < len) {
    const d = [1, 1, 1, 2, 2, 3, 4][rnd(7)] * (rnd(2) ? 1 : -1), n = pool.find(n => n.p === out.at(-1).p + d);
    if (n) out.push(n);
  }
  return out;
}
function start(level) {
  G = { level, notes: [], k: 0, score: 0, done: 0, first: 0, missed: 0, marks: [], asked: {}, slips: new Map(), lock: false };
  held = cursor = null; mouth = false; sitting = level.keys[1] <= 28 ? 50 : 71; // clear of the dot on middle C
  Piano.wake();
  show('game'); $('where').textContent = level.name;
  $('marks').hidden = !level.n; $('clock').hidden = !level.seconds;
  deal(G);
  say(level.tip());
  if (level.seconds) { G.left = level.seconds * 1000; G.seen = performance.now(); const g = G; g.timer = setInterval(() => tick(g), 100); tick(g); }
  $('pond').focus({ preventScroll: true });
}
function tick(g) { // time stands still while the page is out of sight
  if (G !== g) return clearInterval(g.timer);
  const t = performance.now(); if (!document.hidden) g.left -= Math.min(400, t - g.seen);
  g.seen = t;
  $('clock').firstElementChild.style.width = Math.max(0, g.left / g.level.seconds / 10) + '%';
  if (g.left <= 0) finish(g);
}
function deal(g) {
  g.notes = g.level.row ? row(g, g.level.row) : [pick(g)]; g.k = 0; begin(g);
}
function begin(g) {
  const n = g.notes[g.k], id = idOf(n);
  g.asked[id] = (g.asked[id] || 0) + 1; g.last = id;
  g.missed = 0; g.ghost = g.bad = null; g.eaten = false; g.lock = false;
  if (g.level.n && !g.k && g.done) say(`Fly ${g.done + 1} of ${g.level.n}.`); // the last answer must not stand beside a new note
  marks(g); draw();
}
function marks(g) {
  if (g.level.n) $('marks').innerHTML = Array.from({ length: g.level.n }, (_, i) => `<li class="${g.marks[i] || (i === g.done ? 'now' : '')}"></li>`).join('');
}
const WORD = ['no','one','two','three','four','five','six'];
function why(n, m) { // what went wrong, from the key that was tapped
  const t = letterOf(m, n.acc < 0), d = n.p - t.p, told = `That key is ${nameOf(t)}.`;
  if (d && d % 7 === 0 && t.acc === n.acc) return `Right name, but the fly is ${Math.abs(d) > 7 ? 'two octaves' : 'an octave'} ${d > 0 ? 'higher' : 'lower'}.`;
  if (!d) return n.acc ? `${told} The ${n.acc > 0 ? '♯ moves it one key to the right' : '♭ moves it one key to the left'}.` : `${told} There is no ♯ or ♭ here, so look for a white key.`;
  const far = Math.abs(d), side = d > 0 ? 'higher, to the right' : 'lower, to the left';
  return `${told} The fly is ${far > 7 ? 'a lot' : `${WORD[far]} step${far > 1 ? 's' : ''}`} ${side}.`;
}
async function answer(m) {
  const g = G; if (!g || g.lock) return;
  const n = g.notes[g.k], id = idOf(n), fast = !!g.level.seconds;
  g.lock = true; Piano.play([m]);
  if (m !== midi(n)) {
    g.missed++; g.bad = m; g.slips.set(id, n);
    if (g.missed === 1) S.hard[id] = Math.min(3, (S.hard[id] || 0) + 1);
    const t = letterOf(m, n.acc < 0); // your key, written on the same staff
    g.ghost = t.p !== n.p && t.p <= TOPP[n.staff] + 5 && t.p >= TOPP[n.staff] - 13 ? { ...t, staff: n.staff } : null;
    say(g.missed > 1 ? `It is ${nameOf(n)}, ${place(n)}. Tap the green key.` : why(n, m));
    draw(); await hop(g, m, 200);
    if (G === g) g.lock = false;
    return;
  }
  const clean = !g.missed;
  if (clean) { g.first++; if (S.hard[id]) S.hard[id]--; }
  g.ghost = g.bad = null; g.missed = 0; draw();
  await hop(g, m, fast ? 130 : 220); if (G !== g) return;
  await eat(g, fast ? 170 : 300); if (G !== g) return;
  g.marks[g.done++] = clean ? 'ok' : 'slip'; g.score++; g.eaten = true;
  say(fast ? `${nameOf(n)}. ${g.score} ${g.score === 1 ? 'fly' : 'flies'} so far.` : `${nameOf(n)}, ${place(n)}.`);
  marks(g); draw();
  const more = g.k < g.notes.length - 1;
  await wait(fast ? 120 : more ? 150 : 800); if (G !== g) return;
  if (more) { g.k++; begin(g); }
  else if (g.level.n && g.done >= g.level.n) finish(g);
  else deal(g);
}

/* ---------- Pages ---------- */
function show(id) {
  for (const p of ['menu', 'game', 'result']) $(p).hidden = p !== id;
  document.body.className = id === 'game' ? 'playing' : '';
  $('where').textContent = ''; $('leave').hidden = id === 'menu'; $('out').hidden = id !== 'menu' || self !== top;
  scrollTo(0, 0);
}
function finish(g) {
  const { level } = g, timed = !!level.seconds, i = LEVELS.indexOf(level), old = S.best[level.id] || 0;
  clearInterval(g.timer); G = null; held = null;
  const slips = level.n ? level.n - g.first : 0, got = slips < 2 ? 3 : slips <= level.n / 4 ? 2 : 1;
  const now = timed ? g.score : got; if (now > old) S.best[level.id] = now; save();
  show('result'); $('where').textContent = level.name;
  $('full').innerHTML = frog([0, 1], false, timed ? Math.min(1, g.score / 25) : 1);
  $('score').textContent = timed ? `${g.score} ${g.score === 1 ? 'fly' : 'flies'}` : `${g.first} of ${level.n}`;
  $('stars').hidden = timed; $('stars').innerHTML = [1, 2, 3].map(k => lily(k <= got)).join('');
  const hard = [...g.slips.values()].slice(0, 4);
  $('tell').textContent = (timed ? (g.score > old ? (old ? `Your best yet. Before, it was ${old}.` : 'That is your first score to beat.') : `Your best is ${old}.`)
    : slips ? 'right on the first try.' : 'right on the first try. Not one slip.') + (hard.length ? ' These got away at first, so they will come back more often:' : '');
  $('hard').innerHTML = hard.map(n => `<li><b>${nameOf(n)}</b> ${place(n)}</li>`).join('');
  const next = !timed && LEVELS[i + 1];
  $('then').innerHTML = (next && got > 1 ? `<button class="go" data-i="${i + 1}">Next: ${next.name}</button><button data-i="${i}">Play again</button>` : `<button class="go" data-i="${i}">Play again</button>${next ? `<button data-i="${i + 1}">Next: ${next.name}</button>` : ''}`) + '<button data-i="-1">All levels</button>';
  $('score').focus({ preventScroll: true });
}
function menu() {
  if (G) clearInterval(G.timer);
  G = null; held = null; save(); show('menu');
  const next = LEVELS.findIndex(l => l.n && !(S.best[l.id] > 1));
  $('levels').innerHTML = LEVELS.map((l, i) => {
    const b = S.best[l.id] || 0;
    return `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span><div class="got"${l.n ? ` role="img" aria-label="${b} of 3 lilies"` : ''}>${l.n ? [1, 2, 3].map(k => lily(k <= b)).join('') : b ? `Best ${b}` : ''}</div></button></li>`;
  }).join('');
}
const go = e => { const b = e.target.closest('[data-i]'); if (b) +b.dataset.i < 0 ? menu() : start(LEVELS[b.dataset.i]); };
$('levels').onclick = go; $('then').onclick = go; $('leave').onclick = menu;
$('names').value = S.names; $('keynames').checked = S.keynames;
$('names').onchange = e => { S.names = e.target.value; save(); };
$('keynames').onchange = e => { S.keynames = e.target.checked; save(); };
$('reader').hidden = self !== top; // the link only works on the homepage

/* ---------- Tapping the piano: the key lights up under the finger and counts when it lifts ---------- */
let finger = null;
function keyAt(e) {
  const r = $('pond').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const inRow = k => y >= k.y && y < k.y + kh;
  return (KEYS.find(k => k.black && inRow(k) && y < k.y + kh * .6 && Math.abs(x - k.x) < k.w * .34)
    || KEYS.find(k => !k.black && inRow(k) && Math.abs(x - k.x) <= k.w / 2))?.m ?? null;
}
const hold = m => { if (m !== held) { held = m; draw(); } };
$('pond').addEventListener('pointerdown', e => {
  if (!G || G.lock || finger !== null || e.button) return;
  const m = keyAt(e); if (m === null) return;
  finger = e.pointerId; cursor = null; try { $('pond').setPointerCapture(finger); } catch {}
  hold(m);
});
$('pond').addEventListener('pointermove', e => { if (finger === e.pointerId && G) hold(keyAt(e)); });
$('pond').addEventListener('pointerup', e => {
  if (finger !== e.pointerId) return;
  finger = null; const m = held; held = null;
  if (G && m !== null) answer(m); else draw();
});
for (const ev of ['pointercancel', 'lostpointercapture']) $('pond').addEventListener(ev, e => { if (finger === e.pointerId) { finger = null; held = null; draw(); } });
addEventListener('keydown', e => {
  if (!G || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('button,a')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault(); if (G.lock) return;
    const all = KEYS.map(k => k.m).sort((a, b) => a - b), i = all.indexOf(cursor ?? sitting) + (e.key === 'ArrowRight' ? 1 : -1);
    cursor = all[Math.max(0, Math.min(all.length - 1, i))]; draw();
    if (G) $('pond').setAttribute('aria-label', `Piano key ${nameOf(letterOf(cursor))}`);
  } else if ((e.key === 'Enter' || e.key === ' ') && cursor !== null) { e.preventDefault(); if (!e.repeat) answer(cursor); }
});

const ro = new ResizeObserver(() => { if (G && !G.lock && ($('stage').clientWidth !== W || $('stage').clientHeight !== H)) draw(); });
ro.observe($('stage'));
menu();
}
