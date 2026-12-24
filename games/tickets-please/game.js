'use strict';
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- The rhythms ----------
   Lengths are in twelfths of a quarter note, so that sixteenths (3) and triplets (4) are both whole numbers.
   A cell is a small piece of rhythm; "-" in front makes it a rest. Tickets are put together from cells at random. */
const LEN = { w: 48, 'h.': 36, h: 24, 'q.': 18, q: 12, 'e.': 9, e: 6, s: 3, t: 4 };
const C44 = { top: 4, bottom: 4, bar: 48, beat: 12 }, C34 = { top: 3, bottom: 4, bar: 36, beat: 12 }, C68 = { top: 6, bottom: 8, bar: 36, beat: 18 };
/* must: one of these is on every ticket of the line */
const LINES = [
  { name: 'The Slow Train', about: 'Quarter and half notes', time: C44, bpm: 84, cells: ['q', 'q', 'h'], must: ['h'], shape: 'round' },
  { name: 'The Quiet Coach', about: 'Quarter rests', time: C44, bpm: 88, cells: ['q', 'q', '-q', 'h'], must: ['-q'], shape: 'diamond' },
  { name: 'The Commuter', about: 'Eighth notes', time: C44, bpm: 84, cells: ['q', 'e e', 'e e', 'h', '-q'], must: ['e e'], shape: 'heart' },
  { name: 'The Ballroom Car', about: 'Three beats in a bar', time: C34, bpm: 96, cells: ['q', 'q', 'e e', 'h', 'h.', '-q'], must: ['e e', 'h'], shape: 'star' },
  { name: 'The Night Train', about: 'Dotted quarters and eighth rests', time: C44, bpm: 80, cells: ['q', 'e e', 'q. e', 'q. e', '-e e', '-e e', 'h'], must: ['q. e', '-e e'], shape: 'moon' },
  { name: 'The Express', about: 'Sixteenth notes', time: C44, bpm: 72, cells: ['q', 'e e', 's s s s', 's s s s', 'e s s', 's s e', '-q'], must: ['s s s s', 'e s s'], shape: 'bolt' },
  { name: 'The Bent Rail', about: 'Notes off the beat', time: C44, bpm: 84, cells: ['q', 'e e', 'e q e', 'e q e', '-e e', 'q. e', 'e q.'], must: ['e q e'], shape: 'diamond' },
  { name: 'Three to a Seat', about: 'Triplets beside eighth notes', time: C44, bpm: 80, cells: ['q', 'e e', 'e e', 't t t', 't t t', '-q', 'h'], must: ['t t t'], shape: 'clover' },
  { name: 'The Mountain Line', about: '6/8, two big beats of three', time: C68, bpm: 58, cells: ['q.', 'e e e', 'e e e', 'q e', 'q e', '-q.', '-e e e', 'e s s e'], must: ['e e e', 'q e'], shape: 'star' },
  { name: 'The Grand Tour', about: 'Everything, all mixed up', time: C44, bpm: 84, cells: ['q', 'e e', 's s s s', 'e s s', 's s e', 'e. s', 'e. s', 't t t', '-e e', 'e q e', 'q. e', '-e s s', '-q'], must: ['e. s', 't t t', 'e q e'], shape: 'crown' },
];
const TICKETS = 6, pick = a => a[Math.floor(Math.random() * a.length)];
const parse = cell => cell.split(' ').map(c => ({ rest: c[0] === '-', name: c.replace('-', ''), len: LEN[c.replace('-', '')] }));
const size = cell => parse(cell).reduce((s, n) => s + n.len, 0);
function compose(line) { // two bars
  const { bar, beat } = line.time;
  for (let tries = 0; ; tries++) {
    const bars = [0, 1].map(() => {
      const cells = []; let at = 0;
      while (at < bar) {
        const fit = line.cells.filter(c => { const s = size(c); return at + s <= bar && (s !== 24 || at % 24 === 0 || (bar === 36 && beat === 12)); });
        const c = pick(fit); cells.push(c); at += size(c);
      }
      return cells;
    });
    const all = bars.flat(), notes = all.flatMap(parse).filter(n => !n.rest).length;
    if (tries < 200 && (!all.some(c => line.must.includes(c)) || notes < 4 || bars[0].join() === bars[1].join() || bars[0].every(c => c[0] === '-') || all.filter(c => /^-(q|q\.)$/.test(c)).length > 3 || new Set(all).size < 3 && line.cells.length > 3)) continue;
    let t = 0;
    return bars.flatMap((cells, b) => { t = b * bar; return cells.flatMap(c => parse(c).map(n => { const o = { ...n, at: t }; t += n.len; return o; })); });
  }
}

/* ---------- The written music ---------- */
const S = 9, LEFT = 62, RIGHT = 338; // size of a staff space, and where the beats of a bar start and end
const glyph = (name, x, y, cls = '', k = S) => `<path class="${cls}" transform="translate(${x.toFixed(1)} ${y}) scale(${k})" d="${GLYPHS[name]}"/>`;
const xAt = (tick, bar) => LEFT + 10 + (RIGHT - LEFT - 14) * tick / bar;
function rowSvg(notes, time, y, from) {
  const x = n => xAt(n.at - from, time.bar), stemX = n => x(n) + 1.18 * S / 2 - .6, up = y - 3.4 * S;
  let s = '';
  const groups = []; let g = [];
  const end = () => { if (g.length) groups.push(g); g = []; };
  for (const n of notes) {
    const short = !n.rest && n.len < 12;
    if (!short || (g.length && Math.floor(g[0].at / time.beat) !== Math.floor(n.at / time.beat))) end();
    if (short) g.push(n);
  }
  end();
  for (const n of notes) {
    const cx = x(n);
    if (n.rest) {
      const name = { 24: 'resth', 12: 'restq', 18: 'restq', 6: 'reste', 3: 'rests' }[n.len];
      s += glyph(name, cx - S * .5, n.len === 24 ? y - S * .5 : y - S);
      if (n.len === 18) s += `<circle cx="${cx + S}" cy="${y - S * 1.4}" r="2"/>`;
      continue;
    }
    s += `<g data-n="${n.at}">` + glyph(n.len >= 24 ? 'half' : 'head', cx - 1.18 * S / 2, y);
    if (n.name.includes('.')) s += `<circle cx="${cx + S * 1.15}" cy="${y - S * .3}" r="2"/>`;
    s += `<path d="M${stemX(n)} ${y - 1.5}V${up}" stroke-width="1.5"/></g>`;
  }
  for (const group of groups) {
    const a = stemX(group[0]) - .75, b = stemX(group.at(-1)) + .75;
    if (group.length === 1) { s += glyph(group[0].len === 3 ? 'flag2' : 'flag1', a, up); continue; }
    s += `<path d="M${a} ${up}H${b}V${up + 4.8}H${a}Z"/>`;
    const y2 = up + 7.4, bit = (p, q) => `<path d="M${p} ${y2}H${q}V${y2 + 4.8}H${p}Z"/>`;
    group.forEach((n, i) => { // second beam for sixteenths
      if (n.len !== 3) return;
      if (group[i + 1]?.len === 3) s += bit(stemX(n) - .75, stemX(group[i + 1]) + .75);
      else if (group[i - 1]?.len !== 3) s += i ? bit(stemX(n) - 8, stemX(n) + .75) : bit(stemX(n) - .75, stemX(n) + 8);
    });
    if (group[0].name === 't') s += glyph('trip', (a + b) / 2 - .6 * S, up - 5);
  }
  return s;
}

/* ---------- Drawing the ticket and the owl ---------- */
const SHAPES = { // punch holes, about 14 wide
  round: 'M-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0Z', diamond: 'M0-8L6.5 0L0 8L-6.5 0Z',
  heart: 'M0 7C-9 1-8-7-3.5-7C-1-7 0-5 0-4C0-5 1-7 3.5-7C8-7 9 1 0 7Z', star: 'M0-8L2.2-2.8L7.8-2.4L3.5 1.2L4.9 6.7L0 3.7L-4.9 6.7L-3.5 1.2L-7.8-2.4L-2.2-2.8Z',
  moon: 'M3-7.5A7.5 7.5 0 1 0 3 7.5A9 9 0 0 1 3-7.5Z', bolt: 'M2-8.5L-6 1.5H-1L-2 8.5L6-1.5H1Z',
  clover: 'M0-7.5A3.7 3.7 0 0 1 3.2-2A3.7 3.7 0 1 1 1.2 3.2L2 8H-2L-1.2 3.2A3.7 3.7 0 1 1-3.2-2A3.7 3.7 0 0 1 0-7.5Z', crown: 'M-7.5 6.5V-5L-3.5-1L0-7.5L3.5-1L7.5-5V6.5Z',
};
const HOLE = (shape, x, y, cls = '') => `<g class="hole ${cls}" transform="translate(${x.toFixed(1)} ${y})"><path d="${SHAPES[shape]}" fill="#173a9c"/><path d="${SHAPES[shape]}" fill="none" stroke="#c79a1f" stroke-width="1.2"/></g>`;
function ticketPath(w, h, r = 12, n = 13) { // a card with round bites out of its corners and a torn edge on both short sides
  const step = (h - 2 * r) / n; let d = `M${r} 0H${w - r}A${r} ${r} 0 0 0 ${w} ${r}`;
  for (let i = 0; i < n; i++) d += `l-3.5 ${step / 2}l3.5 ${step / 2}`;
  d += `A${r} ${r} 0 0 0 ${w - r} ${h}H${r}A${r} ${r} 0 0 0 0 ${h - r}`;
  for (let i = 0; i < n; i++) d += `l3.5 ${-step / 2}l-3.5 ${-step / 2}`;
  return d + `A${r} ${r} 0 0 0 ${r} 0Z`;
}
function owl(mood = 'calm') { // looks over the top edge, about 150 wide, feet at y 0
  const eye = x => mood === 'happy' ? `<path d="M${x - 13} -58q13 -18 26 0" fill="none" stroke="#17204a" stroke-width="5" stroke-linecap="round"/>`
    : `<circle cx="${x}" cy="-62" r="21" fill="#fff"/><g class="pupil"><circle cx="${x}" cy="-61" r="11" fill="#17204a"/><circle cx="${x + 4}" cy="-65" r="3.8" fill="#fff"/></g>` + (mood === 'cross' ? `<path d="M${x - 23} ${x < 0 ? -84 : -68}L${x + 23} ${x < 0 ? -68 : -84}V-92H${x - 23}Z" fill="#8a4b2a"/>` : '');
  return `<g class="owl"><path d="M-66 8C-74 -40 -66 -96 0 -98C66 -96 74 -40 66 8Z" fill="#8a4b2a"/><path d="M20 -96C62 -88 72 -40 66 8H40C52 -30 48 -70 20 -96Z" fill="#6d3820"/>
  <path d="M-62 -78L-70 -112L-40 -92ZM62 -78L70 -112L40 -92Z" fill="#6d3820"/>
  <path d="M-40 8C-42 -26 -20 -40 0 -40C20 -40 42 -26 40 8Z" fill="#f3c98b"/><path d="M-22 -14q6 8 12 0M-4 -14q6 8 12 0M12 -14q6 8 12 0M-13 -2q6 8 12 0M4 -2q6 8 12 0" fill="none" stroke="#c98d4c" stroke-width="3" stroke-linecap="round"/>
  <circle cx="-24" cy="-62" r="27" fill="#f3c98b"/><circle cx="24" cy="-62" r="27" fill="#f3c98b"/>${eye(-24)}${eye(24)}
  <path d="M-8 -54H8L0 -36Z" fill="#ff9d2e"/><path d="M0 -54H8L0 -36Z" fill="#d97712"/>
  <path d="M-44 -90C-40 -124 40 -124 44 -90Z" fill="#e8372c"/><path d="M12 -115C34 -112 42 -102 44 -90H22Z" fill="#b3231b"/><path d="M-50 -92C-30 -82 30 -82 50 -92L46 -83C28 -73 -28 -73 -46 -83Z" fill="#17204a"/><rect x="-13" y="-108" width="26" height="13" rx="2" fill="#ffe06a"/></g>`;
}
const wing = x => `<path d="M${x - 15} -9C${x - 17} 14 ${x - 9} 22 ${x - 6} 12C${x - 5} 26 ${x + 5} 26 ${x + 6} 12C${x + 9} 22 ${x + 17} 14 ${x + 15} -9Z" fill="#6d3820"/>`;
const ROWS = [206, 328], TOP = 126; // where the notes of each bar sit
let mood = 'calm';
function drawStage() {
  const { time, shape } = line;
  let s = `<g transform="translate(180 ${TOP + 2})">${owl(mood)}</g><g id="count" hidden><path d="M262 22h52a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14h-40l-20 12l6-14a14 14 0 0 1-12-14v-28a14 14 0 0 1 14-14Z" fill="#fff"/><text x="288" y="65" text-anchor="middle" font-size="38"></text></g>
  <g transform="translate(6 ${TOP + 5})" fill="#12308a"><path d="${ticketPath(348, 286)}"/></g><g transform="translate(6 ${TOP})" fill="#ffe06a"><path d="${ticketPath(348, 286)}"/></g>
  <g transform="translate(180 ${TOP})">${wing(-52)}${wing(52)}</g><g fill="#17204a" stroke="#17204a" stroke-width="0">`;
  ROWS.forEach((y, b) => {
    s += `<rect class="lit" data-b="${b}" x="18" y="${y - 58}" width="324" height="112" rx="8" fill="#fff6c9" stroke="none" opacity="0"/>
      <path d="M22 ${y}H338" stroke-width="1.3"/><path d="M338 ${y - 16}v32" stroke-width="${b ? 4 : 1.3}"/>`;
    if (!b) s += glyph(({ 2: 'two', 3: 'three', 4: 'four', 6: 'six' })[time.top], 28, y - S) + glyph(({ 4: 'four', 8: 'eight' })[time.bottom], 28, y + S);
    s += rowSvg(ticket.filter(n => Math.floor(n.at / time.bar) === b), time, y, b * time.bar);
    s += `<path d="M${LEFT} ${y + 34}H338" stroke="#d3a92f" stroke-width="18" stroke-linecap="round"/>`;
    for (let k = 0; k < time.bar; k += time.beat) s += `<path d="M${xAt(k, time.bar)} ${y + 28}v12" stroke="#8f6d10" stroke-width="2"/>`;
  });
  s += '</g><g id="aims"></g><g id="holes"></g>';
  $('stage').innerHTML = s;
}
function punch(tick, cls = '') {
  const bar = line.time.bar, b = tick < bar - 1.5 ? 0 : 1, x = Math.min(346, Math.max(20, xAt(tick - b * bar, bar)));
  $('holes').insertAdjacentHTML('beforeend', HOLE(line.shape, x, ROWS[b] + 34, cls));
}

/* ---------- Sound ---------- */
const snip = BEAT.drum({ tones: [[950, 420, .008, 1, .018], [2700, 2500, .01, .5, .007]], hiss: [['bp', 3800, .8, 1.2, .009]], peak: .85 });
const blip = BEAT.drum({ tones: [[660, 660, 1, 1, .06], [1320, 1320, 1, .3, .03]], peak: .6 });

/* ---------- What is remembered ---------- */
let saved = { best: {}, speed: '1' };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('tickets-please')) }; } catch {}
const keep = () => { try { localStorage.setItem('tickets-please', JSON.stringify(saved)); } catch {} };

/* ---------- The game ---------- */
let line = null, ticket = [], number = 0, results = [], state = 'idle', start = 0, taps = [], run = 0, tick = 0, frame = 0, offsets = [], hint = false, first = true;
const say = t => { $('msg').textContent = t; };
const later = (at, fn) => { const id = run, go = () => { if (id !== run) return; const w = at - BEAT.now(); if (w > .004) setTimeout(go, Math.min(200, w * 1000)); else fn(); }; go(); };
function buttons(a, b) { for (const [id, o] of [['main', a], ['second', b]]) { $(id).hidden = !o; if (o) { $(id).textContent = o[0]; $(id).onclick = o[1]; } } }
function marks() {
  $('marks').innerHTML = Array.from({ length: TICKETS }, (_, i) => `<li class="${results[i] === undefined ? '' : results[i] ? 'ok' : 'slip'}${i === number ? ' now' : ''}"></li>`).join('');
}
function board(l) {
  BEAT.audio(); line = l; number = 0; results = []; offsets = [];
  $('menu').hidden = true; $('game').hidden = false; $('leave').hidden = false; $('out').hidden = true; $('where').textContent = l.name;
  scrollTo(0, 0); fresh();
}
function fresh() {
  ticket = compose(line); mood = 'calm'; first = true; drawStage(); marks(); state = 'ready';
  say(number === 0 ? `${line.about}. Look at the rhythm first. The owl counts you in, then tap it anywhere.` : `Ticket ${number + 1} of ${TICKETS}. Look, then go.`);
  buttons(['Count me in', go]);
}
async function go() {
  const id = ++run; await BEAT.audio(); if (id !== run) return;
  mood = 'calm'; drawStage(); BEAT.awake(true);
  tick = 60 / (line.bpm * saved.speed) / line.time.beat; taps = []; state = 'live'; $('game').classList.add('live');
  const { bar, beat } = line.time; start = BEAT.now() + .35 + bar * tick;
  // 6/8 is counted "one two three four five six", so its count has the small beats too.
  const small = beat === 18 ? 6 : beat;
  for (let k = -bar; k < 0; k += small) BEAT.play(k % beat ? BEAT.click : BEAT.clickHigh, start + k * tick, k % beat ? .45 : .9);
  for (let k = 0; k < 2 * bar; k += beat) BEAT.play(k % bar ? BEAT.click : BEAT.clickHigh, start + k * tick, .5);
  say('Listen to the count…'); cancelAnimationFrame(frame); frame = requestAnimationFrame(show);
  const last = ticket.filter(n => !n.rest).at(-1);
  later(start + Math.max(2 * bar * tick - .05, last.at * tick + .25) + .12, judge);
}
function show() { // the owl's count and the light on the current bar; nothing moves along the notes, reading them is the game
  if (state !== 'live' && state !== 'demo') return;
  const { bar, beat } = line.time, t = (BEAT.heard() - start) / tick, small = beat === 18 ? 6 : beat, c = $('count');
  const counting = t < 0 && t >= -bar;
  c.toggleAttribute('hidden', !counting);
  if (counting) c.querySelector('text').textContent = Math.floor((t + bar) / small) + 1;
  if (t > -small && state === 'live' && $('msg').textContent[0] === 'L') say('Now tap the rhythm.');
  document.querySelectorAll('.lit').forEach((r, b) => r.setAttribute('opacity', t >= b * bar - 2 && t < (b + 1) * bar - 2 ? 1 : 0));
  if (!calm.matches) { const p = ((t % beat) + beat) % beat / beat; $('stage').querySelector('.owl').setAttribute('transform', `translate(0 ${t > -bar ? (5 * Math.sin(Math.PI * Math.min(1, p * 2.5))).toFixed(1) : 0})`); }
  frame = requestAnimationFrame(show);
}
function tap(e) {
  if (state !== 'live') return;
  const t = (BEAT.tapped(e) - start) / tick;
  if (t < -line.time.beat * .6) return; // along with the count
  BEAT.play(snip); navigator.vibrate?.(12); taps.push(t); punch(t);
}
function judge() {
  state = 'done'; $('game').classList.remove('live'); BEAT.awake(false);
  const notes = ticket.filter(n => !n.rest), gap = Math.min(...notes.slice(1).map((n, i) => n.at - notes[i].at)) * tick;
  const slack = Math.min(.13, Math.max(.065, gap * .45)), free = new Set(taps.keys());
  // Pair every note with the nearest tap that is still free, best pairs first.
  const pairs = notes.flatMap((n, i) => taps.map((t, j) => ({ i, j, off: (t - n.at) * tick }))).sort((a, b) => Math.abs(a.off) - Math.abs(b.off)), hit = {};
  for (const p of pairs) if (Math.abs(p.off) <= slack && !hit[p.i] && free.has(p.j)) { hit[p.i] = p; free.delete(p.j); }
  // If a steady delay explains it, allow for it when looking for the reason.
  if (first) offsets.push(...pairs.filter((p, k) => Math.abs(p.off) < .25 && pairs.findIndex(q => q.i === p.i) === k).map(p => p.off));
  const missed = notes.filter((_, i) => !hit[i]), extra = free.size, offs = Object.values(hit).map(p => p.off);
  const wrong = missed.length + extra, ok = wrong === 0 || (wrong === 1 && notes.length >= 8);
  $('holes').innerHTML = ''; taps.forEach((t, j) => punch(t, free.has(j) ? 'off' : ''));
  $('aims').innerHTML = notes.map((n, i) => { const b = Math.floor(n.at / line.time.bar), x = xAt(n.at - b * line.time.bar, line.time.bar); return `<path d="M${x} ${ROWS[b] + 5}V${ROWS[b] + 22}" stroke="${hit[i] ? '#1d7a3a' : '#e8372c'}" stroke-width="3" stroke-linecap="round" ${hit[i] ? '' : 'stroke-dasharray="1 5"'}/>`; }).join('');
  for (const n of missed) $('stage').querySelector(`[data-n="${n.at}"]`)?.setAttribute('class', 'missed');
  for (const p of $('holes').querySelectorAll('.off path:last-child')) { p.setAttribute('stroke', '#e8372c'); p.setAttribute('stroke-width', 3); }
  const lean = offs.length ? BEAT.middle(offs) : 0;
  const how = Math.abs(lean) < .025 ? 'Right on time.' : `${Math.abs(Math.round(lean * 1000))} ms ${lean < 0 ? 'early' : 'late'} on average, still fine.`;
  let text;
  if (ok) text = wrong ? `Valid! One small slip.` : `Valid! ${how}`;
  else if (!taps.length) text = 'No holes at all. After the count, tap once for every note.';
  else if (BEAT.slow(offsets.slice(-14))) { text = `Your taps all land about ${Math.abs(Math.round(BEAT.middle(offsets.slice(-14)) * 1000))} ms off. If you use wireless headphones, check your timing.`; hint = true; }
  else {
    const n = missed[0], b = n ? Math.floor(n.at / line.time.bar) + 1 : 0, bt = n ? Math.floor((n.at % line.time.bar) / line.time.beat) + 1 : 0;
    text = !missed.length ? `${extra} ${extra === 1 ? 'hole' : 'holes'} too many.` : `${missed.length} of ${notes.length} notes missed. ${missed.length < 4 ? `Look at bar ${b}, beat ${bt}.` : 'The holes show where your taps were.'}`;
  }
  mood = ok ? 'happy' : 'cross';
  $('stage').firstElementChild.innerHTML = owl(mood);
  BEAT.tune(ok ? [[76, 0, .1], [81, .1, .25]] : [[57, 0, .15], [53, .16, .3]]);
  if (first) { results[number] = ok; first = false; }
  marks(); say(text);
  const next = [number + 1 < TICKETS ? 'Next ticket' : 'Arrive', () => { number++; number < TICKETS ? fresh() : arrive(); }];
  if (hint) { hint = false; buttons(next, ['Check my timing', BEAT.check]); }
  else if (ok) buttons(next, ['Hear it', demo]);
  else buttons(['Try it again', go], ['Hear it', demo]);
  after = next; moreButton(!ok);
}
let after = null;
function moreButton(on) { // a missed ticket can also be left behind
  document.getElementById('third')?.remove();
  if (on) { const b = document.createElement('button'); b.id = 'third'; b.textContent = after[0]; b.onclick = () => { b.remove(); after[1](); }; $('act').append(b); }
}
async function demo() {
  const id = ++run; await BEAT.audio(); if (id !== run) return;
  state = 'demo'; const { bar, beat } = line.time; start = BEAT.now() + .25;
  for (let k = 0; k < 2 * bar; k += beat) BEAT.play(k % bar ? BEAT.click : BEAT.clickHigh, start + k * tick, .3);
  for (const n of ticket) if (!n.rest) BEAT.play(blip, start + n.at * tick);
  cancelAnimationFrame(frame); frame = requestAnimationFrame(show);
  later(start + 2 * bar * tick, () => { state = 'done'; document.querySelectorAll('.lit').forEach(r => r.setAttribute('opacity', 0)); });
}
function arrive() {
  const got = results.filter(Boolean).length, i = LINES.indexOf(line), was = saved.best[i] || 0, next = LINES[i + 1];
  if (got > was) { saved.best[i] = got; keep(); }
  state = 'idle'; number = -1; marks();
  $('stage').innerHTML = `<g transform="translate(180 236) scale(1.55)">${owl(got >= 5 ? 'happy' : 'calm')}</g><g transform="translate(30 236)" fill="#ffe06a"><path d="${ticketPath(300, 130, 12, 7)}"/></g><g transform="translate(180 236) scale(1.55)">${wing(-52)}${wing(52)}</g>
    <text x="180" y="318" text-anchor="middle" font-size="58">${got} of ${TICKETS}</text>`;
  if (got >= 5) BEAT.tune([[67, 0, .12], [72, .12, .12], [76, .24, .12], [79, .36, .4]]);
  say(got === TICKETS ? 'Every ticket valid first time. The owl salutes you.' : got >= 5 ? 'Tickets valid at the first try. Good reading.' : 'Tickets valid at the first try. Get 5 to pass, slower speed is fine.');
  const again = ['Ride again', () => board(line)];
  got >= 5 && next ? buttons([`Change to ${next.name}`, () => board(next)], again) : buttons(again, ['All lines', leave]);
}
function leave() {
  run++; BEAT.hush(); BEAT.awake(false); state = 'idle'; $('game').classList.remove('live'); document.getElementById('third')?.remove();
  $('menu').hidden = false; $('game').hidden = true; $('leave').hidden = true; $('out').hidden = self !== top; $('where').textContent = ''; menu();
}
function menu() {
  const next = LINES.findIndex((_, i) => (saved.best[i] || 0) < 5);
  $('lines').innerHTML = LINES.map((l, i) => { const b = saved.best[i] || 0;
    return `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${l.name}</h2><span>${l.about}</span><span class="got" aria-label="${b} of ${TICKETS} tickets">${Array.from({ length: TICKETS }, (_, k) => `<i class="${k < b ? 'on' : ''}"></i>`).join('')}</span></button></li>`; }).join('');
}
$('lines').onclick = e => { const b = e.target.closest('button'); if (b) board(LINES[b.dataset.i]); };
$('leave').onclick = leave;
$('speed').value = saved.speed; if (!$('speed').value) $('speed').value = saved.speed = '1';
$('speed').onchange = e => { saved.speed = e.target.value; keep(); };
$('timingOpen').onclick = BEAT.check;
$('main').addEventListener('click', () => document.getElementById('third')?.remove());
$('game').addEventListener('pointerdown', e => { if (e.button <= 0) { if (state === 'live') e.preventDefault(); tap(e); } });
$('stage').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || state !== 'live' || e.key === 'Tab' || e.key === 'Escape') return;
  e.preventDefault(); tap(e);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (state === 'live' || state === 'demo')) { run++; BEAT.hush(); state = 'ready'; $('game').classList.remove('live'); drawStage(); say('Stopped while you were away.'); buttons(['Count me in', go]); }
});

/* ---------- The poster ---------- */
{
  const demoLine = { time: C44 }, notes = ['q', 'e e', 'q', 'e e'].flatMap(parse); let t = 0; for (const n of notes) { n.at = t; t += n.len; }
  $('poster').innerHTML = `<g transform="translate(200 132) scale(1.2)">${owl('calm')}</g><g transform="rotate(-3 200 180)"><g transform="translate(14 131)" fill="#12308a"><path d="${ticketPath(372, 112, 12, 6)}"/></g><g transform="translate(14 126)" fill="#ffe06a"><path d="${ticketPath(372, 112, 12, 6)}"/></g>
    <g transform="translate(14 0)"><g fill="#17204a" stroke="#17204a" stroke-width="0"><path d="M16 180H354" stroke-width="1.3"/>${glyph('four', 28, 171)}${glyph('four', 28, 189)}${rowSvg(notes, demoLine.time, 180, 0)}</g>${notes.map((n, i) => HOLE('star', xAt(n.at, 48) + [0, 2, -1, 1, 0, -2][i], 212)).join('')}</g></g>
    <g transform="translate(200 128) scale(1.2)">${wing(-52)}${wing(52)}</g>`;
}
if (self !== top) $('out').hidden = true;
menu();
}
