'use strict';
{
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;

/* ---------- Notes ----------
   A written note is { p, acc, staff }. p counts letters upward from C0, so C4 (middle C) is 28.
   acc is the number of sharps (+) or flats (-). staff is 't' for treble or 'b' for bass. */
const LETTERS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11], SOL = ['Do','Re','Mi','Fa','Sol','La','Si'];
const MIDDLE = 28, LOW = 14, HIGH = 42;                 // C2 to C6, the keys drawn
const REACH = { t: [26, HIGH], b: [LOW, 30] };          // up to two ledger lines on every side
const midi = n => 12 + Math.floor(n.p / 7) * 12 + NATURAL[mod(n.p, 7)] + n.acc;
const onPiano = n => n.p >= LOW && n.p <= HIGH && midi(n) >= 36 && midi(n) <= 84;
const staffFor = p => p >= MIDDLE ? 't' : 'b';
const signs = acc => (acc < 0 ? '♭' : '♯').repeat(Math.abs(acc));
function nameOf(p, acc) {
  const i = mod(p, 7), L = LETTERS[i];
  if (S.names === 'do') return SOL[i] + signs(acc);
  if (S.names === 'en') return L + signs(acc);
  if (L === 'B' && acc === -1) return 'B';
  const base = L === 'B' ? 'H' : L;
  if (acc > 0) return base + 'is'.repeat(acc);
  if (L === 'A' || L === 'E') return ['', L + 's', L === 'A' ? 'Asas' : 'Eses'][-acc] || L;
  return base + 'es'.repeat(-acc);
}
const octave = p => Math.floor(p / 7);
const ORD = ['first','second','third','fourth','fifth'];
function place(n) { // where a note sits, in the words a teacher would use
  const i = n.p - (n.staff === 't' ? 30 : 18), where = n.staff === 't' ? 'treble staff' : 'bass staff';
  if (i >= 0 && i <= 8) return `${ORD[i >> 1]} ${i % 2 ? 'space' : 'line'} of the ${where}`;
  const out = i < 0 ? -i : i - 8, side = i < 0 ? 'below' : 'above';
  if (out === 1) return `just ${side} the ${where}`;
  return `${out % 2 ? side + ' the' : 'on the'} ${ORD[(out >> 1) - 1]} ledger line ${side} the ${where}`;
}
function otherName(n) { // the neighbour letter that shares this key
  for (const d of n.acc > 0 ? [1, -1] : [-1, 1]) for (const acc of [0, -1, 1]) {
    const o = { p: n.p + d, acc };
    if (midi(o) === midi(n)) return nameOf(o.p, acc);
  }
}

/* ---------- Chords: [button, symbol, [[semitones, letters above the root], ...]] ---------- */
const TYPES = [
  ['Major', '', [[0,0],[4,2],[7,4]]], ['Minor', 'm', [[0,0],[3,2],[7,4]]],
  ['7', '7', [[0,0],[4,2],[7,4],[10,6]]], ['maj7', 'maj7', [[0,0],[4,2],[7,4],[11,6]]], ['m7', 'm7', [[0,0],[3,2],[7,4],[10,6]]],
  ['dim', 'dim', [[0,0],[3,2],[6,4]]], ['aug', 'aug', [[0,0],[4,2],[8,4]]],
  ['sus2', 'sus2', [[0,0],[2,1],[7,4]]], ['sus4', 'sus4', [[0,0],[5,3],[7,4]]], ['add9', 'add9', [[0,0],[4,2],[7,4],[14,8]]],
  ['6', '6', [[0,0],[4,2],[7,4],[9,5]]], ['m6', 'm6', [[0,0],[3,2],[7,4],[9,5]]],
  ['9', '9', [[0,0],[4,2],[7,4],[10,6],[14,8]]], ['dim7', 'dim7', [[0,0],[3,2],[6,4],[9,6]]], ['m7♭5', 'm7♭5', [[0,0],[3,2],[6,4],[10,6]]],
];
/* A chord is { root, type, turn, alter }. turn is the number of the tone at the bottom.
   alter holds the tones moved away from the chord type, as { tone number: semitones }. */
const MAJOR = [0,2,4,5,7,9,11];
const changed = c => TYPES[c.type][2].map(([semi, up], i) => [semi + (c.alter[i] || 0), up]);
const symbol = c => {
  const minor = TYPES[c.type][2][1][0] === 4 && c.alter[1] === -1 && TYPES[c.type][1] !== 'aug'; // A9 with a lowered third is Am9
  const marks = Object.entries(c.alter).filter(([i]) => !(minor && i === '1')).map(([i]) => { // C(♭5): the degree, compared with the major scale
    const [semi, up] = changed(c)[i], off = semi - MAJOR[up % 7] - 12 * Math.floor(up / 7);
    return (signs(off) || '♮') + (up + 1);
  });
  return nameOf(c.root.p, c.root.acc) + (minor ? 'm' : '') + TYPES[c.type][1] + (marks.length ? `(${marks.join(' ')})` : '') + (c.turn ? '/' + lowName(c) : '');
};
const lowName = c => { const n = build(c)[0]; return nameOf(n.p, n.acc); };
function build(c, left) {
  const { root } = c, base = midi(root);
  const notes = changed(c).map(([semi, up], i) => {
    const p = root.p + up;
    return { p, acc: base + semi - midi({ p, acc: 0 }), i };
  });
  const low = notes[c.turn]; // an inversion: this note goes to the bottom, the ones below it move up
  while (low.p > root.p + 6) low.p -= 7;
  for (const n of notes) while (n.p < low.p) n.p += 7;
  notes.sort((a, b) => a.p - b.p);
  const mid = notes.reduce((a, n) => a + n.p, 0) / notes.length;
  for (const n of notes) n.staff = staffFor(mid);
  if (left) { // the root again, low in the bass staff and clear of the chord
    const bass = { p: 18 + mod(root.p - 18, 7), acc: root.acc, staff: 'b', i: 0, bass: true };
    while (bass.p > notes[0].p - 5) bass.p -= 7;
    if (onPiano(bass)) notes.unshift(bass);
  }
  return notes;
}
function alterTone(i, acc) { // writes one chord tone with another sign; the result may be a chord type of its own
  const now = build(S.chord).find(n => n.i === i);
  retune({ ...S.chord, alter: { ...S.chord.alter, [i]: (S.chord.alter[i] || 0) + acc - now.acc } });
}
function clearSigns() { // the same letters without any sharp or flat: A C♯ E becomes A C E
  const c = { ...S.chord, root: { p: S.chord.root.p, acc: 0 } }, alter = { ...c.alter };
  for (const n of build(c)) alter[n.i] = (alter[n.i] || 0) - n.acc;
  retune({ ...c, alter });
}
function retune(c) {
  const alter = Object.fromEntries(Object.entries(c.alter).filter(([, by]) => by));
  c = { ...c, alter };
  const same = TYPES.findIndex(T => T[2] + '' === changed(c) + '');
  setChord(same >= 0 ? { ...c, type: same, alter: {} } : c);
}
const fits = notes => notes.every(n => onPiano(n) && Math.abs(n.acc) < 3);
function setChord(change) { // takes the change, then moves or respells the root until every note can be drawn
  const c = { ...S.chord, ...change };
  c.turn = Math.min(c.turn, TYPES[c.type][2].length - 1, 3);
  const spell = [c.root];
  if (c.root.acc) for (const d of [-1, 1]) for (const acc of [0, -1, 1]) {
    const o = { p: c.root.p + d, acc };
    if (midi(o) === midi(c.root)) spell.push(o);
  }
  for (const oct of [0, -7, 7, -14, 14]) for (const r of spell) {
    const root = { p: r.p + oct, acc: r.acc };
    if (fits(build({ ...c, root }))) { S.chord = { ...c, root }; return; }
  }
}

/* ---------- State ---------- */
const STORE = 'staff-reader';
const S = {
  mode: 'note', guide: true, names: 'en', left: false, spread: false,
  note: { p: 32, acc: 0, staff: 't' },
  chord: { root: { p: 28, acc: 0 }, type: 0, turn: 0, alter: {} },
};
function load(o) { // a saved state; anything that doesn't make sense is left out
  if (['note','chord'].includes(o.mode)) S.mode = o.mode;
  if (['en','de','do'].includes(o.names)) S.names = o.names;
  for (const k of ['guide','left','spread']) if (typeof o[k] === 'boolean') S[k] = o[k];
  const n = o.note; if (n && REACH[n.staff] && n.p >= REACH[n.staff][0] && n.p <= REACH[n.staff][1] && [-1,0,1].includes(n.acc) && onPiano(n)) S.note = n;
  const c = o.chord; if (c && TYPES[c.type] && c.turn >= 0 && [-1,0,1].includes(c.root.acc) && onPiano(c.root)) {
    const alter = {};
    for (const [i, by] of Object.entries(c.alter || {})) if (TYPES[c.type][2][i] && +i && Number.isInteger(by) && by && Math.abs(by) < 4) alter[i] = by;
    setChord({ ...c, alter });
  }
}
const past = []; // earlier states, for Undo; kept through a reload
try {
  const o = JSON.parse(localStorage.getItem(STORE)) || {};
  load(o);
  if (Array.isArray(o.past)) past.push(...o.past.filter(x => typeof x === 'string'));
} catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ ...S, past: past.slice(-50) })); } catch {} };
let flats = false;   // whether black keys tapped on the piano are written as flats
let picked = null;   // the chord note that was tapped: { i: tone number, bass }
const pickedNote = () => picked && S.mode === 'chord' ? shown().find(n => n.i === picked.i && !n.bass === !picked.bass) : null;
const shown = () => S.mode === 'note' ? [S.note] : build(S.chord, S.left);

/* ---------- The picture ---------- */
let W = 0, s = 9; // s is half the distance between two lines: one letter
const topY = { t: 5.5, b: 23.5 };               // the top line of each staff, in steps
const TOPP = { t: 38, b: 26 };                  // the letter on that line
const yOf = n => (topY[n.staff] + TOPP[n.staff] - n.p) * s;
const STAFFH = 38;
const isBlack = m => [1,3,6,8,10].includes(m % 12);
const KEYS = [];
for (let m = 36, w = 0; m <= 84; m++) KEYS.push(isBlack(m) ? { m, b: true, i: w } : { m, i: w++ });
const WHITES = KEYS.filter(k => !k.b).length;
let kw, ky, kh;
const keyX = m => { const k = KEYS[m - 36]; return k.b ? k.i * kw : (k.i + .5) * kw; };
const f = v => v.toFixed(1);
const glyph = (g, x, y, cls = 'g', k = s * 2) => `<path class="${cls}" transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})" d="${GLYPHS[g]}"/>`;
const accGlyph = a => ({ 1: 'sharp', '-1': 'flat', 2: 'sharp2', '-2': 'flat2' })[a];
const ACCW = { sharp: 1, flat: .9, sharp2: 1, flat2: 1.65 };

let signSpots = []; // where the chord's sharps and flats are drawn, so that they can be tapped
function drawNotes(notes, x, cls, labels) { // one staff's notes: heads, stem, signs, ledger lines, names
  const st = notes[0].staff, sp = s * 2, hw = 1.18 * sp, midp = TOPP[st] - 4;
  const lo = notes[0], hi = notes.at(-1), up = midp - lo.p > hi.p - midp;
  let out = '';
  // Neighbouring letters can't share a column: the second one moves to the other side of the stem.
  const order = up ? notes : [...notes].reverse(); let last = null;
  for (const n of order) { n.shift = last && Math.abs(last.p - n.p) < 2 && !last.shift ? (up ? 1 : -1) : 0; last = n; }
  const at = n => x + n.shift * (hw - 1);
  const ledger = (p, wide) => { const y = yOf({ p, staff: st }); out += `<line class="led" x1="${f(x - hw * (wide < 0 ? 1.3 : .35))}" x2="${f(x + hw * (wide > 0 ? 2.3 : 1.35))}" y1="${f(y)}" y2="${f(y)}"/>`; };
  const wide = notes.reduce((a, n) => a || n.shift, 0);
  for (let p = TOPP[st] + 2; p <= hi.p; p += 2) ledger(p, wide);
  for (let p = TOPP[st] - 10; p >= lo.p; p -= 2) ledger(p, wide);
  // Signs: from the top down, each in the nearest column where it doesn't touch another.
  const cols = [], left = x - (wide < 0 ? hw : 0);
  for (const n of [...notes].reverse()) if (n.acc) {
    let c = 0; while (cols[c] !== undefined && cols[c] - n.p < 6) c++;
    cols[c] = n.p;
    const g = accGlyph(n.acc);
    const gx = left - sp * (.3 + ACCW[g] + c * 1.15);
    out += glyph(g, gx, yOf(n));
    if (S.mode === 'chord') signSpots.push({ x: gx + ACCW[g] * s, y: yOf(n), n });
  }
  const sx = up ? x + hw - .9 : x + .9, far = up ? Math.min(yOf(hi) - 7 * s, yOf({ p: midp, staff: st })) : Math.max(yOf(lo) + 7 * s, yOf({ p: midp, staff: st }));
  out += `<line class="stem" x1="${f(sx)}" x2="${f(sx)}" y1="${f(up ? yOf(lo) - 2 : yOf(hi) + 2)}" y2="${f(far)}"/>`;
  const mark = pickedNote();
  for (const n of notes) out += glyph('head', at(n), yOf(n));
  for (const n of notes) if (mark && mark.p === n.p && mark.staff === st) out += `<ellipse class="ring" cx="${f(at(n) + hw / 2)}" cy="${f(yOf(n))}" rx="${f(hw * .72)}" ry="${f(s * 1.35)}"/>`;
  if (labels) {
    let col = 0, prev = null; const right = x + hw * (wide > 0 ? 2 : 1) + 8, size = Math.max(15, s * 1.75);
    for (const n of notes) {
      col = prev && n.p - prev.p < 2 ? 1 - col : 0; prev = n;
      out += `<text class="lab" x="${f(right + col * size * 1.6)}" y="${f(yOf(n) + size * .36)}" font-size="${f(size)}">${nameOf(n.p, n.acc)}</text>`;
    }
  }
  return `<g class="${st} ${cls}">${out}</g>`;
}

function draw() {
  W = $('score').clientWidth; if (!W) return;
  s = Math.max(8.2, Math.min(12, W / 44));
  kw = W / WHITES; ky = STAFFH * s; kh = Math.max(96, Math.min(150, kw * 6));
  const sp = s * 2, H = ky + kh, x0 = sp * 1.1, gx = W - sp * 2.6, x1 = W - 10;
  const noteX = x0 + (gx - x0) * .55 - sp * .6;
  signSpots = [];
  const notes = shown(), heads = { t: notes.filter(n => n.staff === 't'), b: notes.filter(n => n.staff === 'b') };
  let o = '';
  for (const st of ['t', 'b']) for (let i = 0; i < 5; i++) { const y = (topY[st] + i * 2) * s; o += `<line class="ln" x1="${f(x0)}" x2="${f(x1)}" y1="${f(y)}" y2="${f(y)}"/>`; }
  const yt = topY.t * s, yb = (topY.b + 8) * s;
  o += `<line class="ln" x1="${f(x0)}" x2="${f(x0)}" y1="${f(yt)}" y2="${f(yb)}"/>`
    + `<path class="ink" transform="translate(${f(x0 - sp * .85)} ${f(yb)}) scale(${f(sp * 1.9)} ${f((yb - yt) / 3.99)})" d="${GLYPHS.brace}"/>`
    + glyph('treble', x0 + sp * .5, yt + 6 * s, 'ink') + glyph('bass', x0 + sp * .5, topY.b * s + 2 * s, 'ink');
  if (S.guide) for (const st of ['t', 'b']) for (let i = -1; i < 10; i++) { // lines and spaces in a column each
    const p = TOPP[st] - i, on = notes.some(n => n.staff === st && n.p === p), line = i % 2 === 0;
    const x = gx + (line ? sp * .1 : sp * 1.35), y = (topY[st] + i) * s;
    o += `<text class="gd ${st}${on ? ' on' : ''}" x="${f(x)}" y="${f(y + 4.8)}" font-size="14" style="paint-order:stroke;stroke:var(--paper);stroke-width:4px">${nameOf(p, 0)}</text>`;
  }
  if (S.mode === 'chord' && innerWidth < 900) o += `<text class="sym" x="${f(x0 + sp * .5)}" y="${f(19.5 * s)}" font-size="${f(s * 2.9)}">${symbol(S.chord)}</text>`; // stays in view when the panel is scrolled
  // Threads go first, so that the heads and names lie on top of them.
  for (const n of notes) {
    const x = noteX + .59 * sp, y = yOf(n), kx = keyX(midi(n)), end = ky;
    o += `<path class="thread ${n.staff}" d="M${f(x)} ${f(y)} C${f(x)} ${f(y + (end - y) * .55)} ${f(kx)} ${f(end - (end - y) * .45)} ${f(kx)} ${f(end)}"/>`;
  }
  const n0 = notes[0], other = n0.staff === 't' ? 'b' : 't';
  if (S.mode === 'note' && n0.p >= REACH[other][0] && n0.p <= REACH[other][1]) o += drawNotes([{ ...n0, staff: other }], noteX, 'twin', false);
  for (const st of ['t', 'b']) if (heads[st].length) o += drawNotes(heads[st], noteX, '', true);
  // Piano
  const lit = new Map(notes.map(n => [midi(n), n]));
  o += `<rect x="0" y="${f(ky)}" width="${W}" height="${f(kh)}" fill="#17140c"/>`;
  for (const black of [false, true]) for (const k of KEYS) if (!!k.b === black) {
    const n = lit.get(k.m), cls = n ? ` on ${n.staff}` : '';
    o += k.b ? `<rect class="k${cls}" x="${f(k.i * kw - kw * .32)}" y="${f(ky)}" width="${f(kw * .64)}" height="${f(kh * .6)}" rx="1.5"/>`
      : `<rect class="w${cls}" x="${f(k.i * kw)}" y="${f(ky)}" width="${f(kw)}" height="${f(kh - 1)}" rx="2"/>`;
  }
  const fs = Math.min(15, Math.max(12, kw * .8));
  if (!lit.has(60)) o += `<circle class="mc" cx="${f(keyX(60))}" cy="${f(ky + kh - 13)}" r="${f(Math.min(4, kw * .22))}"/>`;
  for (const [m, n] of lit) if (!isBlack(m)) o += `<text class="kn" x="${f(keyX(m))}" y="${f(ky + kh - 9)}" font-size="${f(fs)}">${nameOf(n.p, n.acc)}</text>`;
  const svg = $('staff');
  svg.setAttribute('viewBox', `0 0 ${W} ${f(H)}`); svg.setAttribute('height', f(H));
  svg.innerHTML = o;
}

function render() {
  draw();
  document.body.dataset.mode = S.mode;
  const chordOn = S.mode === 'chord', c = S.chord;
  for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.v === S.mode);
  $('chords').hidden = !chordOn;
  const one = pickedNote(), n = chordOn ? one || c.root : S.note;
  $('target').hidden = !chordOn;
  const signed = chordOn && shown().some(x => x.acc);
  $('target').textContent = one?.i ? `♭ ♮ ♯ now change only the ${nameOf(one.p, one.acc)}.`
    : signed ? '♮ takes off every sharp and flat. To take off one, tap it on the staff.'
    : '♭ ♯ move the whole chord. To change one note, tap it on the staff first.';
  $('undo').disabled = !past.length;
  if (chordOn) {
    const notes = shown();
    $('name').textContent = symbol(c);
    $('about').textContent = one
      ? `${nameOf(one.p, one.acc)}: ${place(one)}.`
      : `Notes from the bottom: ${notes.map(x => nameOf(x.p, x.acc)).join(' ')}`;
  } else {
    const twin = n.p >= 26 && n.p <= 30, o = n.acc && otherName(n), where = place(n);
    $('name').textContent = nameOf(n.p, n.acc) + octave(n.p);
    $('about').textContent = (n.p === MIDDLE && !n.acc ? `Middle ${nameOf(28, 0)}, ${where}.` : where[0].toUpperCase() + where.slice(1) + '.')
      + (o ? ` Same key as ${o}.` : '') + (twin ? ` The pale note is the same key on the ${n.staff === 't' ? 'bass' : 'treble'} staff.` : '');
  }
  for (const b of $('nudge').querySelectorAll('[data-acc]')) b.setAttribute('aria-pressed', +b.dataset.acc === n.acc && !(signed && !one?.i && !n.acc));
  [...$('roots').children].forEach((b, i) => { b.textContent = nameOf(i, 0); b.setAttribute('aria-pressed', i === mod(c.root.p, 7)); });
  [...$('types').children].forEach((b, i) => b.setAttribute('aria-pressed', i === c.type && !Object.keys(c.alter).length));
  $('turns').innerHTML = TYPES[c.type][2].slice(0, 4).map((_, i) => {
    return `<button data-i="${i}" aria-pressed="${i === c.turn}">${lowName({ ...c, turn: i })} lowest</button>`;
  }).join('');
  for (const k of ['guide','left','spread']) $(k).checked = S[k];
  $('names').value = S.names;
  save();
}
const hear = () => {
  const m = shown().map(midi);
  Piano.play(m, S.mode === 'chord' && S.spread ? .38 : 0);
};
let finger = null; // the finger on the staves or piano: { id, onKeys, last, job, noted }
const snap = () => JSON.stringify({ mode: S.mode, note: S.note, chord: S.chord, left: S.left });
function update(fn, keep) {
  const before = snap();
  if (!keep) picked = null;
  fn();
  if (snap() !== before && !finger?.noted) { // one drag is one step back
    past.push(before); if (past.length > 200) past.shift();
    if (finger) finger.noted = true;
  }
  render(); hear();
}
function undo() {
  if (!past.length) return;
  try { load(JSON.parse(past.pop())); } catch {}
  picked = null; render(); hear();
}

/* ---------- Tapping and dragging on the staves and the piano ---------- */
function spot(e) {
  const r = $('staff').getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function noteAt({ x, y }, onKeys) {
  if (onKeys) {
    const cx = Math.max(0, Math.min(W - 1, x));
    let k = KEYS.find(k => k.b && y < ky + kh * .6 && Math.abs(cx - k.i * kw) < kw * .36) || KEYS.find(k => !k.b && k.i === Math.floor(cx / kw));
    const white = isBlack(k.m) ? k.m + (flats ? 1 : -1) : k.m;
    const p = (Math.floor(white / 12) - 1) * 7 + NATURAL.indexOf(white % 12);
    return { p, acc: k.m - white, staff: staffFor(p) };
  }
  const st = y < (topY.t + 13) * s ? 't' : 'b', [lo, hi] = REACH[st];
  const p = Math.max(lo, Math.min(hi, Math.round(TOPP[st] + topY[st] - y / s)));
  return { p, acc: 0, staff: st };
}
const sameNote = (a, b) => a && b && a.p === b.p && a.acc === b.acc && a.staff === b.staff;
function touch(e) {
  const here = spot(e), n = noteAt(here, finger.onKeys);
  if (sameNote(n, finger.last)) return;
  finger.last = n;
  if (S.mode === 'note') return update(() => { S.note = n; });
  // In chord mode a note of the chord is picked and sounds alone; any other place becomes the new root.
  const hit = shown().find(c => finger.onKeys ? midi(c) === midi(n) : c.staff === n.staff && c.p === n.p);
  finger.job ||= hit ? 'listen' : 'root'; // what the first touch began goes on until the finger lifts
  if (finger.job === 'listen') {
    if (hit) { picked = { i: hit.i, bass: hit.bass }; render(); Piano.play([midi(hit)]); }
    return;
  }
  update(() => setChord({ root: { p: n.p, acc: n.acc } }));
}
$('staff').addEventListener('pointerdown', e => {
  if (e.button || (finger && !e.isPrimary)) return; // a new first finger replaces one whose lift was missed
  const here = spot(e);
  finger = { id: e.pointerId, onKeys: here.y > ky };
  try { $('staff').setPointerCapture(e.pointerId); } catch {}
  const far = q => Math.hypot(q.x - here.x, (q.y - here.y) * .8);
  const sign = signSpots.filter(q => far(q) < Math.max(18, s * 1.7) && here.x < q.x + s * 1.6).sort((a, b) => far(a) - far(b))[0];
  if (sign) { finger = null; return removeSign(sign.n); }
  touch(e);
});
$('staff').addEventListener('pointermove', e => { if (finger?.id === e.pointerId) touch(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(ev, e => { if (finger?.id === e.pointerId) finger = null; });

/* ---------- Buttons ---------- */
function removeSign(n) { // only this sign goes; when it is the root's, the other notes keep theirs
  if (n.i) update(() => alterTone(n.i, 0));
  else update(() => { const rest = build(S.chord); setChord({ root: { ...S.chord.root, acc: 0 } }); for (const m of rest) if (m.i) alterTone(m.i, m.acc); });
}
function step(d) {
  if (S.mode === 'chord') return update(() => {
    const p = S.chord.root.p + d;
    if (p >= LOW && p <= HIGH) setChord({ root: { p, acc: 0 } });
  });
  const p = S.note.p + d;
  if (p < LOW || p > HIGH) return;
  update(() => { S.note = { p, acc: 0, staff: p === MIDDLE ? S.note.staff : staffFor(p) }; });
}
$('up').onclick = () => step(1);
$('down').onclick = () => step(-1);
$('nudge').addEventListener('click', e => {
  const b = e.target.closest('[data-acc]'); if (!b) return;
  const on = b.getAttribute('aria-pressed') === 'true', acc = on ? 0 : +b.dataset.acc; // tapping a lit sign takes it off
  if (acc) flats = acc < 0;
  const one = pickedNote();
  if (S.mode === 'chord' && !one?.i && !+b.dataset.acc) update(clearSigns, true); // ♮ for the whole chord
  else if (one?.i) update(() => alterTone(one.i, acc), true);
  else if (S.mode === 'chord') update(() => setChord({ root: { ...S.chord.root, acc } }), true);
  else if (onPiano({ ...S.note, acc })) update(() => { S.note = { ...S.note, acc }; });
});
$('mode').onclick = e => { const v = e.target.dataset.v; if (v) update(() => { S.mode = v; }); };
$('play').onclick = () => { picked = null; render(); hear(); };
$('undo').onclick = undo;
$('roots').innerHTML = '<button></button>'.repeat(7);
$('roots').onclick = e => { // letters stay around middle C, where the treble staff begins
  const i = [...$('roots').children].indexOf(e.target.closest('button'));
  if (i >= 0) update(() => setChord({ root: { p: MIDDLE + i, acc: 0 } }));
};
$('types').innerHTML = TYPES.map(([t]) => `<button>${t}</button>`).join('');
$('types').onclick = e => { const i = [...$('types').children].indexOf(e.target.closest('button')); if (i >= 0) update(() => setChord({ type: i, alter: {} })); };
$('turns').onclick = e => {
  const i = e.target.dataset.i; if (!i) return;
  update(() => setChord({ turn: +i })); $('turns').children[i]?.focus({ preventScroll: true });
};
for (const k of ['left', 'spread']) $(k).onchange = e => update(() => { S[k] = e.target.checked; });
$('guide').onchange = e => { S.guide = e.target.checked; render(); };
$('names').onchange = e => { S.names = e.target.value; render(); };
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); return undo(); }
  if (/^(SELECT|INPUT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step(e.key === 'ArrowUp' ? 1 : -1); }
  else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); $('play').click(); }
});
if (self !== top) $('back').hidden = true; // the link only works on the homepage

render();
const ro = new ResizeObserver(() => { if ($('score').clientWidth !== W) draw(); });
ro.observe($('score'));
}
