'use strict';
{
const $ = id => document.getElementById(id);
const f = v => v.toFixed(1);

/* ---------- State ---------- */
const STORE = 'progression-book', RHYTHMS = ['whole', 'beat', 'broken'];
const S = { id: BOOK[0].id, key: 0, rhythm: 'whole', bpm: 72, keys: true, sound: true, tick: true };
try {
  const o = JSON.parse(localStorage.getItem(STORE)) || {};
  if (BOOK.some(b => b.id === o.id)) S.id = o.id;
  if (Number.isInteger(o.key) && o.key >= -5 && o.key <= 6) S.key = o.key;
  if (RHYTHMS.includes(o.rhythm)) S.rhythm = o.rhythm;
  if (o.bpm >= 40 && o.bpm <= 160) S.bpm = o.bpm;
  for (const k of ['keys', 'sound', 'tick']) if (typeof o[k] === 'boolean') S[k] = o[k];
} catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch {} };
const fromLink = () => { const id = location.hash.slice(1); return BOOK.some(b => b.id === id) && id; };
S.id = fromLink() || S.id;
const page = () => BOOK.find(b => b.id === S.id);
let bars = []; // the notes of this page

/* ---------- The score ---------- */
let s, sp;                                  // half a staff space (one letter) and a whole one
const TOP = { r: 38, l: 26 };               // the letter on each staff's top line
let topY;                                   // where those lines are
const yOf = (st, p) => topY[st] + (TOP[st] - p) * s;
const glyph = (g, x, y) => `<path class="g" transform="translate(${f(x)} ${f(y)}) scale(${sp.toFixed(2)})" d="${GLYPHS[g]}"/>`;
const line = (cls, x1, y1, x2, y2) => `<line class="${cls}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
const SIGN = { 2: 'sharp2', 1: 'sharp', 0: 'natural', '-1': 'flat', '-2': 'flat2' };
const SIGNW = { 2: 1.1, 1: 1.05, 0: .85, '-1': .95, '-2': 1.7 };
const SIGAT = { 1: [38,35,39,36,33,37,34], '-1': [34,37,33,36,32,35,31] }; // key signature places on the treble staff
const HEADW = { whole: 1.69, half: 1.18, head: 1.18 };

function heads(st, notes, x, g, signed) { // note heads with their ledger lines and signs; x is the left edge
  const hw = HEADW[g] * sp; let o = '';
  const led = p => line('led', x - .35 * sp, yOf(st, p), x + hw + .35 * sp, yOf(st, p));
  for (let p = TOP[st] + 2; p <= notes.at(-1).p; p += 2) o += led(p);
  for (let p = TOP[st] - 10; p >= notes[0].p; p -= 2) o += led(p);
  if (signed) { // from the top down, each in the nearest column where it touches no other
    const cols = [];
    for (const n of [...notes].reverse()) if (n.acc !== inKey(mod(n.p, 7), S.key)) {
      let c = 0; while (cols[c] !== undefined && cols[c] - n.p < 6) c++;
      cols[c] = n.p;
      o += glyph(SIGN[n.acc], x - sp * (.25 + SIGNW[n.acc] + c * 1.1), yOf(st, n.p));
    }
  }
  return o + notes.map(n => glyph(g, x, yOf(st, n.p))).join('');
}
const stemUp = (st, notes) => { const mid = TOP[st] - 4; return mid - notes[0].p > notes.at(-1).p - mid; };
function stemmed(st, notes, x, g, signed) {
  const up = stemUp(st, notes), hw = HEADW[g] * sp, sx = up ? x + hw - .7 : x + .7;
  const y = up ? yOf(st, notes.at(-1).p) - 7 * s : yOf(st, notes[0].p) + 7 * s;
  return line('stem', sx, yOf(st, up ? notes[0].p : notes.at(-1).p), sx, y) + heads(st, notes, x, g, signed);
}
const BROKEN = [0,1,2,1,0,1,2,1]; // the order of the right hand's notes in eighths
function music(bar, x, w) { // one bar: x is where the first beat may begin
  const beat = w / 4;
  if (S.rhythm === 'whole') return heads('r', bar.right, x, 'whole', true) + heads('l', [bar.left], x, 'whole', true);
  if (S.rhythm === 'beat') return [0,1,2,3].map(i => stemmed('r', bar.right, x + i * beat, 'head', !i)).join('')
    + [0,2].map(i => stemmed('l', [bar.left], x + i * beat, 'half', !i)).join('');
  let o = heads('l', [bar.left], x, 'whole', true);
  const up = stemUp('r', bar.right), far = up ? yOf('r', bar.right[2].p) - 5.5 * s : yOf('r', bar.right[0].p) + 5.5 * s;
  // The first time a note with a sign comes, it gets a little more room.
  const gap = BROKEN.map((k, i) => { const n = bar.right[k]; return i && i < 3 && n.acc !== inKey(mod(n.p, 7), S.key) ? SIGNW[n.acc] * sp * .8 : 0; });
  const step = (w - gap[1] - gap[2]) / 8;
  for (const half of [0, 4]) {
    const at = i => x + (half + i) * step + (half + i > 0 ? gap[1] : 0) + (half + i > 1 ? gap[2] : 0), sx = i => up ? at(i) + 1.18 * sp - .7 : at(i) + .7;
    for (let i = 0; i < 4; i++) {
      const n = bar.right[BROKEN[half + i]];
      o += line('stem', sx(i), yOf('r', n.p), sx(i), far) + heads('r', [n], at(i), 'head', !half && i < 3);
    }
    o += `<rect class="g" x="${f(sx(0) - .7)}" y="${f(up ? far : far - .5 * sp)}" width="${f(sx(3) - sx(0) + 1.4)}" height="${f(.5 * sp)}"/>`;
  }
  return o;
}

const isBlack = m => [1,3,6,8,10].includes(m % 12);
function keyboard(bar, x, y, w, lo, hi) {
  const keys = []; let whites = 0;
  for (let m = lo; m <= hi; m++) keys.push(isBlack(m) ? { m, b: true, i: whites } : { m, i: whites++ });
  const kw = Math.min(w / whites, 15), kh = kw * 4.4, x0 = x + (w - kw * whites) / 2;
  const hand = m => m === midi(bar.left) ? ' l' : bar.right.some(n => midi(n) === m) ? ' r' : '';
  let o = '';
  for (const k of keys) if (!k.b) o += `<rect class="w${hand(k.m)}" x="${f(x0 + k.i * kw)}" y="${f(y)}" width="${f(kw)}" height="${f(kh)}" rx="1"/>`;
  for (const k of keys) if (k.b) o += `<rect class="k${hand(k.m)}" x="${f(x0 + k.i * kw - kw * .33)}" y="${f(y)}" width="${f(kw * .66)}" height="${f(kh * .6)}"/>`;
  const c = keys.find(k => k.m === 60);
  if (c && !hand(60)) o += `<circle class="mc" cx="${f(x0 + (c.i + .5) * kw)}" cy="${f(y + kh * .84)}" r="${f(kw * .2)}"/>`;
  return o + `<text class="nm" x="${f(x + w / 2)}" y="${f(y + kh + 19)}"><tspan class="nl">${nameOf(bar.left)}</tspan><tspan class="nr" dx="16">${bar.right.map(nameOf).join(' ')}</tspan></text>`;
}

let W = 0;
function draw() {
  W = $('score').clientWidth; if (!W) return;
  sp = W < 640 ? 8.4 : Math.max(9.4, Math.min(14, W / 76)); s = sp / 2;
  const x0 = sp * 1.3, x1 = W - 8, nsig = Math.abs(S.key);
  const lead = first => sp * (3.5 + nsig * .95 + (first ? 2.4 : 0)); // clef, key signature and, in the first row, 4/4
  const need = sp * (S.rhythm === 'whole' ? 12.4 : 14.5);
  let per = 4; while (per > 1 && (x1 - x0 - lead(true)) / per < need) per /= 2;
  const nameH = 40;
  topY = { r: nameH + 4 * s, l: nameH + 25 * s };
  const end = topY.l + 8 * s, all = bars.flatMap(b => [b.left, ...b.right]).map(midi);
  let lo = Math.min(...all), hi = Math.max(...all); lo -= isBlack(lo); hi += isBlack(hi);
  let html = '';
  for (let r = 0; r * per < bars.length; r++) {
    const row = bars.slice(r * per, r * per + per), from = x0 + lead(!r), bw = (x1 - from) / per, right = from + bw * row.length;
    const last = (r + 1) * per >= bars.length, kbY = end + 5.5 * s;
    let whites = 0; for (let m = lo; m <= hi; m++) whites += !isBlack(m);
    const H = S.keys ? kbY + Math.min((bw - 14) / whites, 15) * 4.4 + 34 : end + 7 * s;
    let o = '';
    for (const st of ['r', 'l']) {
      for (let i = 0; i < 5; i++) o += line('ln', x0, topY[st] + i * sp, right, topY[st] + i * sp);
      o += st === 'r' ? glyph('treble', x0 + sp * .4, topY.r + 6 * s) : glyph('bass', x0 + sp * .4, topY.l + 2 * s);
      const sign = Math.sign(S.key);
      for (let i = 0; i < nsig; i++) o += glyph(SIGN[sign], x0 + sp * (3.3 + i * .95), yOf(st, SIGAT[sign][i] - (st === 'l' ? 14 : 0)));
      if (!r) for (const y of [2, 6]) o += glyph('four', x0 + sp * (3.6 + nsig * .95), topY[st] + y * s);
    }
    o += line('ln', x0, topY.r, x0, end)
      + `<path class="g" transform="translate(${f(x0 - sp * .85)} ${f(end)}) scale(${f(sp * 1.9)} ${f((end - topY.r) / 3.99)})" d="${GLYPHS.brace}"/>`;
    const cells = row.map((b, i) => {
      const x = from + i * bw, final = last && i === row.length - 1;
      // Room for signs before the first note, and for the repeat sign at the very end.
      const inset = sp * (S.rhythm === 'whole' ? 2.6 : 1.9), notes = music(b, x + inset + (S.rhythm === 'whole' ? bw * .12 : 0), bw - inset - (final ? sp * 1.8 : 0));
      const wide = b.name.length > 4 && bw < 130;
      return `<g class="one" data-i="${r * per + i}" role="button" tabindex="0" aria-label="${b.name}: left hand ${nameOf(b.left)}, right hand ${b.right.map(nameOf).join(' ')}">`
        + `<rect class="hit" x="${f(x + 1)}" y="0" width="${f(bw - 2)}" height="${f(H - 4)}" rx="6"/>`
        + `<text class="ch" x="${f(x + 7)}" y="27"${wide ? ' style="font-size:20px"' : ''}>${b.name}<tspan class="ro" dx="9">${b.roman}</tspan></text>`
        + notes + (S.keys ? keyboard(b, x + 7, kbY, bw - 14, lo, hi) : '') + '</g>';
    }).join('');
    row.forEach((_, i) => { if (!(last && i === row.length - 1)) o += line('ln', from + (i + 1) * bw, topY.r, from + (i + 1) * bw, end); });
    if (last) { // the repeat sign: go back to the beginning
      o += line('ln', right - sp * .8, topY.r, right - sp * .8, end) + `<rect class="g" x="${f(right - sp * .5)}" y="${f(topY.r)}" width="${f(sp * .5)}" height="${f(end - topY.r)}"/>`;
      for (const st of ['r', 'l']) for (const y of [3, 5]) o += `<circle class="g" cx="${f(right - sp * 1.3)}" cy="${f(topY[st] + y * s)}" r="${f(sp * .2)}"/>`;
    }
    html += `<svg viewBox="0 0 ${W} ${f(H)}">${cells}<g pointer-events="none">${o}</g></svg>`;
  }
  $('score').innerHTML = html;
  light(lit);
}
let lit = -1;
function light(i) {
  lit = i;
  for (const g of $('score').querySelectorAll('.one')) g.classList.toggle('on', +g.dataset.i === i);
}

/* ---------- The page around it ---------- */
const COMPOSER = { '': 0, m: 0, 7: 7, m7: 7, maj7: 8 }; // chord types in a Chord Composer link; it has no m7♭5
function jamLink(p) {
  if (p.bars.some(b => !(b[1] in COMPOSER))) return '';
  return `/tools/jam-buddy/#c${mod(S.key, 12).toString(16)}-${S.bpm}-01-` + bars.map((b, i) => {
    const q = p.bars[i][1];
    return mod(midi(b.left), 12).toString(16) + (q === 'm' || q === 'm7' ? 'm' : 'M') + COMPOSER[q] + '40';
  }).join('');
}
function controls() {
  $('bpm').textContent = S.bpm;
  for (const b of $('rhythm').children) b.setAttribute('aria-pressed', b.dataset.v === S.rhythm);
  for (const k of ['keys', 'sound', 'tick']) $(k).checked = S[k];
  const link = self === top && jamLink(page());
  $('jam').hidden = !link; if (link) $('jam').href = link;
  save();
}
function render() {
  const p = page();
  bars = voice(p, S.key);
  $('name').textContent = p.name;
  $('about').textContent = p.about;
  $('pick').value = p.id;
  for (const a of $('index').querySelectorAll('a')) a.toggleAttribute('aria-current', a.hash === '#' + p.id);
  $('key').innerHTML = [0,1,2,3,4,5,6,-5,-4,-3,-2,-1].map(k => `<option value="${k}">${keyName(k, p.mode)}</option>`).join('');
  $('key').value = S.key;
  controls(); draw();
}
function open(id) {
  if (id === S.id) return;
  stop(); S.id = id; render(); scrollTo(0, 0);
  try { history.replaceState(null, '', '#' + id); } catch {}
}
const leaf = d => open(BOOK[mod(BOOK.indexOf(page()) + d, BOOK.length)].id);

/* ---------- Playing ---------- */
let run = null; // { next: beat number, at: its time, shown: [[time, beat], ...] }
let ask = 0, lock = null;
function beatSound(bar, b, t, len) {
  if (S.tick) Piano.click(t, b === 0);
  if (!S.sound) return;
  const hit = (n, when, length, level) => Piano.strike(midi(n), when, length, level);
  if (S.rhythm === 'whole') { if (!b) { for (const n of bar.right) hit(n, t, len * 3.9, .5); hit(bar.left, t, len * 3.9, .65); } return; }
  if (S.rhythm === 'beat') { for (const n of bar.right) hit(n, t, len * .85, b ? .4 : .48); if (b % 2 === 0) hit(bar.left, t, len * 1.9, .62); return; }
  if (!b) hit(bar.left, t, len * 3.9, .62);
  for (const h of [0, 1]) hit(bar.right[BROKEN[b * 2 + h]], t + h * len / 2, len * (3.9 - b - h / 2), h ? .45 : .52);
}
function pump() { // keeps a little more than a second of beats ahead, so that slow timers don't matter
  if (!run) return;
  const len = 60 / S.bpm;
  while (run.at < Piano.now() + 1.2) {
    if (run.next < 0) Piano.click(run.at, run.next === -4);
    else beatSound(bars[Math.floor(run.next / 4) % bars.length], run.next % 4, run.at, len);
    run.shown.push([run.at, run.next]);
    run.next++; run.at += len;
  }
}
function follow() {
  if (!run) return;
  let beat = null;
  while (run.shown.length && run.shown[0][0] <= Piano.now()) beat = run.shown.shift()[1];
  if (beat !== null) {
    $('play').lastElementChild.textContent = beat < 0 ? `Ready ${beat + 5}` : `Stop ${beat % 4 + 1}`;
    const i = beat < 0 ? -1 : Math.floor(beat / 4) % bars.length;
    if (i !== lit) {
      light(i);
      const g = i >= 0 && $('score').querySelector(`[data-i="${i}"]`);
      if (g) { // your hands are busy, so the page turns itself
        const r = g.getBoundingClientRect(), room = innerHeight - $('bar').offsetHeight;
        if (r.top < 0 || r.bottom > room) scrollBy({ top: r.top - Math.max(8, Math.min(60, room - r.height)), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      }
    }
  }
  run.frame = requestAnimationFrame(follow);
}
function face(on) {
  $('play').querySelector('path').setAttribute('d', on ? 'M5 5h14v14H5Z' : 'M7 4 L20 12 L7 20Z');
  $('play').lastElementChild.textContent = on ? 'Ready' : 'Play';
}
async function start() {
  const mine = ++ask; face(true); run = { pending: true, shown: [] };
  await Piano.wake();
  if (mine !== ask) return;
  Piano.hush();
  run = { next: -4, at: Piano.now() + .15, shown: [] };
  run.timer = setInterval(pump, 200); pump(); follow();
  try { const l = await navigator.wakeLock.request('screen'); if (run) lock = l; else l.release(); } catch {} // the screen stays on while you play
}
function stop() {
  ask++; if (!run) return;
  clearInterval(run.timer); cancelAnimationFrame(run.frame); run = null;
  Piano.hush(); light(-1); face(false);
  lock?.release().catch(() => {}); lock = null;
}
async function hear(i) { // one bar by itself
  stop(); const mine = ++ask; light(i);
  await Piano.wake();
  if (mine !== ask) return;
  Piano.hush();
  const t = Piano.now() + .02, b = bars[i];
  Piano.strike(midi(b.left), t, 2, .65);
  for (const n of b.right) Piano.strike(midi(n), t, 2, .5);
  setTimeout(() => { if (mine === ask) light(-1); }, 2000);
}
function restart(fn) { // a change of notes or speed while playing begins again with a count-in
  const on = !!run; stop(); fn(); if (on) start();
}

/* ---------- Buttons ---------- */
$('pick').innerHTML = GROUPS.map(([g, list]) => `<optgroup label="${g}">${list.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</optgroup>`).join('');
$('index').innerHTML = GROUPS.map(([g, list]) => `<h3>${g}</h3>${list.map(p => `<a href="#${p.id}">${p.name}</a>`).join('')}`).join('');
$('index').onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); open(a.hash.slice(1)); } };
$('pick').onchange = e => open(e.target.value);
$('prev').onclick = () => leaf(-1);
$('next').onclick = () => leaf(1);
addEventListener('hashchange', () => { const id = fromLink(); if (id) open(id); });
$('key').onchange = e => restart(() => { S.key = +e.target.value; render(); });
$('rhythm').onclick = e => { const v = e.target.dataset.v; if (v) restart(() => { S.rhythm = v; controls(); draw(); }); };
$('keys').onchange = e => { S.keys = e.target.checked; save(); draw(); };
for (const k of ['sound', 'tick']) $(k).onchange = e => { S[k] = e.target.checked; save(); };
const tempo = d => { const v = Math.max(40, Math.min(160, S.bpm + d)); if (v !== S.bpm) { S.bpm = v; controls(); } }; // the beats that follow take the new speed
$('slower').onclick = () => tempo(-4);
$('faster').onclick = () => tempo(4);
$('play').onclick = () => run ? stop() : start();
$('score').onclick = e => { const g = e.target.closest('.one'); if (g) hear(+g.dataset.i); };
$('print').onclick = () => { stop(); print(); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
  const g = e.target.closest?.('.one');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hear(+g.dataset.i); }
  else if (e.key === 'ArrowLeft') leaf(-1);
  else if (e.key === 'ArrowRight') leaf(1);
  else if (e.key === ' ' && !e.target.closest?.('button,input,a')) { e.preventDefault(); $('play').click(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
if (self !== top) $('back').hidden = $('print').hidden = true; // these only work on the homepage

face(false); render();
const ro = new ResizeObserver(() => { if ($('score').clientWidth !== W) draw(); });
ro.observe($('score'));
}
