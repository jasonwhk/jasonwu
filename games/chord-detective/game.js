'use strict';
{
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;
const rnd = n => Math.floor(Math.random() * n);
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Chords: same wheel, names and colours as the Chord Composer ---------- */
const FIFTHS = ['C','G','D','A','E','B','G♭','D♭','A♭','E♭','B♭','F'];
const MINORS = ['A','E','B','F♯','C♯','G♯','E♭','B♭','F','C','G','D'];
const pcOf = slot => mod(slot * 7, 12);
const slotOf = (pc, minor) => mod(pc * 7 - (minor ? 3 : 0), 12);
const chord = (root, minor = false, type = '') => ({ root: mod(root, 12), minor: !!minor, type });
const SHAPES = { '': [0,4,7], m: [0,3,7], 7: [0,4,7,10], maj7: [0,4,7,11], sus4: [0,5,7], dim: [0,3,6], aug: [0,4,8] };
const shape = c => SHAPES[c.minor ? 'm' : c.type];
const same = (a, b) => a.root === b.root && a.minor === b.minor && a.type === b.type;
const HUE = { '': 0, 7: 60, maj7: 130, sus4: 180, dim: 235, aug: 300 }; // disguises get a colour each
const colour = c => c.type ? `oklch(.8 .12 ${30 + HUE[c.type]})`
  : `oklch(${c.minor ? '.76 .115' : '.84 .125'} ${slotOf(c.root, c.minor) * 30 + 30})`;
function name(c, key = 0) {
  let n = (c.minor ? MINORS : FIFTHS)[slotOf(c.root, c.minor)];
  if (n === 'G♭' && key >= 2 && key <= 5) n = 'F♯';
  if (n === 'G♯' && key >= 6 && key <= 9) n = 'A♭';
  if (n === 'C♯' && key >= 7 && key <= 9) n = 'D♭';
  return n + (c.minor ? 'm' : c.type);
}
const WORDS = { m: 'minor', 7: 'seven', maj7: 'major seven', sus4: 'sus four', dim: 'diminished', aug: 'augmented' };
const spoken = (c, key) => name(c, key).replace(/(maj7|m|7|sus4|dim|aug)$/, '') + ' ' + (WORDS[c.minor ? 'm' : c.type] || 'major');

/* ---------- The eight cases ---------- */
const FAMILY = [[0],[7],[5],[9,1],[4,1],[2,1]]; // I V IV vi iii ii, as semitones above home
const family = (key, n) => FAMILY.slice(0, n).map(([o, m]) => chord(pcOf(key) + o, m));
const EASY_KEYS = [0,1,2,3,4,5,11,10,9]; // roots whose major and minor share a name
const atHome = (key, n) => ({ key, home: chord(pcOf(key)), suspects: family(key, n) });
const CASES = [
  { id: 'mood', name: 'Happy or sad', about: 'Major or minor?', n: 8,
    set: () => { const key = EASY_KEYS[rnd(9)], r = pcOf(key); return { key, home: null, suspects: [chord(r), chord(r, true)] }; },
    ask: q => `Is this ${name(q.suspects[0], q.key)} major or ${name(q.suspects[0], q.key)} minor?` },
  { id: 'three', name: 'Next door', about: 'Home, or the major chord on either side', n: 8, set: () => atHome(0, 3) },
  { id: 'four', name: 'The sad neighbour', about: 'The same three and one minor chord', n: 8, set: () => atHome(0, 4) },
  { id: 'six', name: 'The whole street', about: 'All six chords around home', n: 9, set: () => atHome(0, 6) },
  { id: 'keys', name: 'Moving house', about: 'Six chords, with a new home each time', n: 9, set: () => atHome(rnd(12), 6) },
  { id: 'masks', name: 'In disguise', about: 'm, 7, maj7, sus4, dim or aug?', n: 9,
    set: () => { const key = EASY_KEYS[rnd(9)], r = pcOf(key); return { key, home: chord(r), masks: true,
      suspects: [chord(r, true), ...['7','maj7','sus4','dim','aug'].map(t => chord(r, false, t))] }; },
    ask: q => `First plain ${name(q.home, q.key)}, then ${name(q.home, q.key)} in disguise. What is it wearing?` },
  { id: 'run', name: 'The getaway', about: 'Three chords in a row. Follow them all', n: 9, steps: 3, set: () => atHome(0, 6),
    ask: q => `First home, ${name(q.home, q.key)}. Then three chords run past. Tap them in order.` },
  { id: 'town', name: 'The whole town', about: 'All 24 chords are suspects', n: 8,
    set: () => ({ key: 0, home: chord(0), suspects: [...Array(12).keys()].flatMap(r => [chord(r), chord(r, true)]) }) },
];
const askHome = q => `First you hear home, ${name(q.home, q.key)}. Which chord comes after it?`;

// Answers for a whole case: spread over the suspects, never three alike in a row.
function answers(k, n, inARow) {
  const list = [], used = Array(k).fill(0), most = Math.ceil(n / k) + (k < 7 ? 1 : 0);
  while (list.length < n) {
    const i = rnd(k), [a, b] = list.slice(-2).reverse();
    if (used[i] >= most || (i === a && (inARow || k > 3 || i === b))) continue;
    if (inARow && list.length % inARow === 0 && i === 0) continue; // a run never starts at home
    used[i]++; list.push(i);
  }
  return list;
}

/* ---------- Piano ---------- */
let ctx, out;
const SAMPLES = [42,45,48,51,54,57,60,63,66,69,72,75,78,81];
const files = {}, buffers = {}, offsets = {}, ready = [], voices = new Set();
for (const n of SAMPLES) files[n] = fetch(`piano/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null);
function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4;
    const vol = ctx.createGain(); vol.gain.value = 1.5;
    out.connect(vol).connect(ctx.destination);
    for (const n of SAMPLES) ready.push(files[n].then(data => data && new Promise((ok, no) => ctx.decodeAudioData(data, ok, no))).then(b => {
      if (!b) return;
      const d = b.getChannelData(0); let i = 0;
      while (i < 6000 && Math.abs(d[i]) < .004) i++;  // skip the silence MP3 adds in front
      offsets[n] = i / b.sampleRate; buffers[n] = b;
    }).catch(() => {}));
  }
  return ctx.state === 'running' ? Promise.resolve() : Promise.race([ctx.resume().catch(() => {}), wait(1000)]);
}
const loaded = () => Promise.race([Promise.all(ready), wait(4000)]);
function strike(midi, when, length, level) {
  const t = Math.max(when, ctx.currentTime), g = ctx.createGain(), end = t + length;
  const near = SAMPLES.filter(n => buffers[n]).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0];
  let s;
  if (near) { s = ctx.createBufferSource(); s.buffer = buffers[near]; s.playbackRate.value = 2 ** ((midi - near) / 12); }
  else { s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); level *= .25; } // recordings missing: a plain tone
  g.gain.setValueAtTime(level, t); g.gain.setValueAtTime(level, end); g.gain.setTargetAtTime(0, end, .09);
  s.connect(g).connect(out);
  near ? s.start(t, offsets[near]) : s.start(t);
  s.stop(end + .6);
  const v = { s, g }; voices.add(v);
  s.onended = () => { voices.delete(v); g.disconnect(); };
}
function hush() {
  if (!ctx) return;
  for (const { s, g } of voices) {
    g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .03);
    try { s.stop(ctx.currentTime + .2); } catch {}
  }
  voices.clear();
}
const HOME_HAND = 64;
function notes(c) {
  const root = 48 + mod(c.root - 48 + 5, 12) - 5; // bass between G2 and F♯3
  if (q.masks || !q.home) return [root, ...shape(c).map(i => root + 12 + i)]; // same position, so only the changed note moves
  let best, low = Infinity; // otherwise the inversion nearest the middle, so the top note doesn't give it away
  const pcs = shape(c).map(i => mod(c.root + i, 12)).sort((a, b) => a - b);
  for (let i = 0; i < 3; i++) for (const o of [48, 60, 72]) {
    const v = pcs.map((_, k) => pcs[(i + k) % 3] + o + (i + k >= 3 ? 12 : 0));
    const off = Math.abs((v[0] + v[1] + v[2]) / 3 - HOME_HAND);
    if (off < low) { low = off; best = v; }
  }
  return [root, ...best];
}

/* ---------- The suspects ---------- */
const INK = '#1f1418';
const line = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
const eyes = (r, y = 52) => `<circle cx="36" cy="${y}" r="${r}" fill="${INK}"/><circle cx="64" cy="${y}" r="${r}" fill="${INK}"/>`;
const FACES = {
  '': eyes(5) + line('M32 68 Q50 88 68 68'),
  m: eyes(5, 56) + line('M35 80 Q50 66 65 80') + line('M27 47 L40 42') + line('M73 47 L60 42'),
  7: `<path d="M20 46H80L77 58Q75 64 66 64Q56 64 54 52H46Q44 64 34 64Q25 64 23 58Z" fill="${INK}"/>` + line('M38 78 Q54 84 66 72'),
  maj7: line('M28 53 Q36 60 44 53') + line('M56 53 Q64 60 72 53') + line('M40 72 Q50 81 60 72'),
  sus4: eyes(5) + `<ellipse cx="50" cy="76" rx="7" ry="9" fill="${INK}"/>` + line('M28 42 Q36 36 43 42') + line('M57 42 Q64 36 72 42'),
  dim: eyes(4, 55) + line('M27 43 L43 49') + line('M73 43 L57 49') + line('M30 77 L38 70 L46 77 L54 70 L62 77 L70 70'),
  aug: `<circle cx="35" cy="53" r="12" fill="#fff"/><circle cx="65" cy="53" r="12" fill="#fff"/>` + eyes(4, 51) + line('M28 74 H72'),
};
const HAT = `<g class="hat"><path d="M27 30C26 8 34 0 43 4Q50 8 57 4C66 0 74 8 73 30Z" fill="${INK}"/><path d="M27 20H73V28H27Z" fill="#c4261d"/><ellipse cx="50" cy="31" rx="43" ry="6.5" fill="${INK}"/></g>`;
const BODY = 'M12 112V62C12 34 28 22 50 22C72 22 88 34 88 62V112Z';
const suspect = c => c
  ? `<path d="${BODY}" fill="${colour(c)}"/>${FACES[c.minor ? 'm' : c.type]}${HAT}`
  : `<path d="${BODY}" fill="${INK}"/>${HAT}<circle cx="37" cy="54" r="7" fill="#fff"/><circle cx="63" cy="54" r="7" fill="#fff"/><circle cx="39" cy="55" r="3" fill="${INK}"/><circle cx="65" cy="55" r="3" fill="${INK}"/>`;

/* ---------- Wheel in a magnifying glass ---------- */
function arc(r0, r1, a, w) {
  const p = (r, d) => { const t = (a + d - 90) * Math.PI / 180; return `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`; };
  return `M${p(r0,-w)} L${p(r1,-w)} A${r1} ${r1} 0 0 1 ${p(r1,w)} L${p(r0,w)} A${r0} ${r0} 0 0 0 ${p(r0,-w)}Z`;
}
let segs = [];
function drawWheel() {
  segs = q.masks
    ? q.suspects.map((c, i) => ({ c, live: true, a: i * 60, d: arc(78, 196, i * 60, 30), r: 140, size: 30, sub: ['sad','bluesy','dreamy','hanging','tense','strange'][i] }))
    : [false, true].flatMap(minor => [...Array(12).keys()].map(i => {
      const c = chord(pcOf(mod(i + q.key, 12)) + (minor ? 9 : 0), minor);
      return { c, a: i * 30, live: q.suspects.some(s => same(s, c)), d: arc(minor ? 78 : 132, minor ? 130 : 196, i * 30, 15), r: minor ? 104 : 164, size: minor ? 20 : 28,
        sub: q.home && same(c, q.home) ? 'home' : '' };
    }));
  const handle = `<g><path d="M146 146 L170 170" stroke="#8f8790" stroke-width="30"/><path d="M168 168 L330 330" stroke="${INK}" stroke-width="50" stroke-linecap="round"/><path d="M184 168 L330 314" stroke="#5a454d" stroke-width="7" stroke-linecap="round"/></g>`;
  $('lens').innerHTML = handle + `<circle r="207" fill="#fffaf0" stroke="${INK}" stroke-width="15"/>`
    + segs.map((s, i) => {
      const t = (s.a - 90) * Math.PI / 180, x = (s.r * Math.cos(t)).toFixed(1), y = s.r * Math.sin(t), n = name(s.c, q.key);
      return `<g class="seg${s.live ? ' live' : ''}" data-i="${i}" ${s.live ? `role="button" tabindex="0" aria-label="${spoken(s.c, q.key)}"` : 'aria-hidden="true"'}>`
        + `<path d="${s.d}" fill="${s.live ? colour(s.c) : `color-mix(in oklab, ${colour(s.c)} 22%, #fffaf0)`}"/>`
        + `<text x="${x}" y="${(y + (s.sub ? 3 : 9)).toFixed(1)}" font-size="${n.length > 5 ? s.size - 5 : s.size}">${n}</text>`
        + (s.sub ? `<text class="n" x="${x}" y="${(y + 21).toFixed(1)}">${s.sub}</text>` : '') + '</g>';
    }).join('')
    + `<path id="ring"/><clipPath id="round"><circle r="71"/></clipPath>`
    + `<g id="hub" role="button" tabindex="0"><circle class="edge" r="71" fill="#c4261d"/><g clip-path="url(#round)"><g transform="translate(-41 -66) scale(.82)"><g class="who"></g></g><rect x="-71" y="16" width="142" height="60" fill="${INK}"/></g><text y="45"></text></g>`;
  drawHub(null, 'Listen');
}
const segOf = c => $('lens').querySelector(`[data-i="${segs.findIndex(s => same(s.c, c))}"]`);
const ring = c => $('ring').setAttribute('d', c && segs.find(s => same(s.c, c))?.d || '');
function drawHub(c, label) {
  $('hub').querySelector('.who').innerHTML = suspect(c);
  $('hub').classList.toggle('known', !!c);
  hubText(label);
}
let hubRest = '';
function hubText(t, passing) {
  if (!passing) { hubRest = t; $('hub').setAttribute('aria-label', t === 'Listen' ? 'Listen again' : t); }
  $('hub').querySelector('text').textContent = t;
}

/* ---------- Playing a case ---------- */
let best = {};
try { best = JSON.parse(localStorage.getItem('chord-detective')) || {}; } catch {}
let game = null, q = {}, turn = 0;
const say = t => { $('msg').textContent = t; };

// Each item: { c, len, ring, sing, label, roll }. A newer tap takes over from an older one.
async function perform(list) {
  const mine = ++turn;
  hush(); ring(null); $('hub').classList.remove('sing');
  await audio(); await loaded();
  for (const it of list) {
    if (mine !== turn) return;
    if (it.rest) { await wait(it.rest); continue; }
    if (it.ring) ring(it.c);
    if (it.sing) $('hub').classList.add('sing');
    if (it.label) hubText(it.label, true);
    const t = ctx.currentTime + .02, len = it.len || 1.5;
    notes(it.c).forEach((n, k) => strike(n, t + k * (it.roll ? .07 : .008), len, k ? .55 : .75));
    await wait(len * 1000 + 80);
    if (mine !== turn) return;
    ring(null); $('hub').classList.remove('sing'); hubText(hubRest, true);
  }
}
const mystery = from => q.steps.slice(from).map((c, k) => ({ c, sing: true, len: q.steps.length > 1 ? 1.25 : 1.9, label: q.steps.length > 1 ? String(from + k + 1) : '' }));
const homeFirst = () => q.home ? [{ c: q.home, ring: true, len: 1.4, label: q.masks ? 'Plain' : 'Home' }, { rest: 220 }] : [];
const listen = () => perform([...homeFirst(), ...mystery(0)]);

function start(i) {
  const def = CASES[i], per = def.steps || 1;
  game = { i, def, per, caught: [], good: 0, mix: [], plan: answers(def.set().suspects.length, def.n, def.steps) };
  $('menu').hidden = $('out').hidden = true; $('game').hidden = $('leave').hidden = false;
  $('verdict').hidden = true; $('msg').hidden = false; $('lens').style.display = '';
  $('where').textContent = def.name;
  scrollTo(0, 0); ask();
}
function ask() {
  const { def, per, plan, caught } = game;
  q = def.set(); q.steps = plan.slice(caught.length, caught.length + per).map(k => q.suspects[k]);
  q.step = 0; q.ruled = []; q.done = false;
  drawWheel(); drawLineup();
  say((def.ask || askHome)(q));
  listen();
}
function drawLineup(fresh) {
  const { def, caught } = game;
  $('lineup').innerHTML = Array.from({ length: def.n }, (_, i) => {
    const x = caught[i], cls = [def.steps && 'run', x && !x.first && 'slip', fresh && i === caught.length - 1 && 'new'].filter(Boolean).join(' ');
    return x ? `<li class="${cls}"><svg viewBox="0 0 100 112">${suspect(x.c)}</svg><b>${x.name}</b></li>`
      : `<li class="${cls}" aria-hidden="true"><b>${i === caught.length ? '?' : ' '}</b></li>`;
  }).join('');
}
function guess(c) {
  const want = q.steps[q.step], n = name(c, q.key);
  if (q.done || q.ruled.some(r => same(r, c))) return perform([{ c, ring: true }]); // free listening
  if (!same(c, want)) {
    q.ruled.push(c); game.mix.push({ q, a: want, b: c });
    const g = segOf(c); g.classList.add('ruled'); g.setAttribute('aria-label', spoken(c, q.key) + ', ruled out');
    say(`Not ${n}. Listen to ${n}, then the mystery chord again.`);
    const again = mystery(q.step)[0];
    return perform([{ c, ring: true, len: 1.4, label: n }, { rest: 200 }, { ...again, len: 1.8 }]);
  }
  const first = !q.ruled.length;
  if (first) game.good++;
  game.caught.push({ c, name: n, first }); drawLineup(true);
  q.step++;
  if (q.step < q.steps.length) {
    for (const r of q.ruled) { const g = segOf(r); g.classList.remove('ruled'); g.setAttribute('aria-label', spoken(r, q.key)); }
    q.ruled = [];
    say(`Yes, ${n}. Which chord is number ${q.step + 1}?`);
    return perform([{ c, ring: true, len: .9, label: String(q.step) }, mystery(q.step)[0]]);
  }
  q.done = true;
  const last = game.caught.length >= game.def.n;
  drawHub(c, last ? 'Verdict' : 'Next');
  say(q.steps.length > 1 ? `${q.steps.map(s => name(s, q.key)).join(', ')}. You followed them all.`
    : first ? `It was ${spoken(c, q.key)}. Found on the first try.` : `It was ${spoken(c, q.key)}.`);
  perform([{ c, ring: true, roll: true, len: 1.8 }]);
}
const starsFor = (good, n) => good === n ? 3 : good >= n * .75 ? 2 : good >= n * .5 ? 1 : 0;
const star = '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/>';
const stars = n => `<div class="stars" role="img" aria-label="${n} of 3 stars">${[1,2,3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'got' : ''}">${star}</svg>`).join('')}</div>`;
function finish() {
  const { i, def, good, mix } = game, s = starsFor(good, def.n);
  if (!(best[def.id] >= s)) { best[def.id] = s; try { localStorage.setItem('chord-detective', JSON.stringify(best)); } catch {} }
  turn++; hush();
  // The pair of chords mixed up most often, to hear side by side.
  const pair = m => [name(m.a, m.q.key), name(m.b, m.q.key)].sort().join('|'), count = {};
  for (const m of mix) count[pair(m)] = (count[pair(m)] || 0) + 1;
  const worst = [...mix].sort((a, b) => count[pair(b)] - count[pair(a)])[0];
  const next = s && CASES[i + 1];
  $('msg').hidden = true; $('lens').style.display = 'none'; $('verdict').hidden = false;
  $('verdict').innerHTML = `<b tabindex="-1">${s ? 'Case closed' : 'Case still open'}</b>${stars(s)}`
    + `<p>You found ${good} of ${def.n} on the first try.${worst ? ` ${name(worst.a, worst.q.key)} and ${name(worst.b, worst.q.key)} got mixed up${count[pair(worst)] > 1 ? ' most' : ''}.` : ''}${good < def.n ? ' Red names took more than one try.' : ''}</p>`
    + `<div>${next ? `<button class="go" data-do="next">Next case: ${next.name}</button>` : ''}<button data-do="again" class="${next ? '' : 'go'}">Play again</button>`
    + (worst ? `<button data-do="pair">Hear ${name(worst.a, worst.q.key)}, then ${name(worst.b, worst.q.key)}</button>` : '') + '</div>';
  $('verdict').onclick = e => {
    const act = e.target.closest('button')?.dataset.do;
    if (act === 'next') start(i + 1);
    if (act === 'again') start(i);
    if (act === 'pair') { q = worst.q; perform([{ c: worst.a }, { rest: 200 }, { c: worst.b }]); }
  };
  $('verdict').querySelector('b').focus({ preventScroll: true });
}
function menu() {
  turn++; hush(); game = null;
  $('menu').hidden = $('out').hidden = false; $('game').hidden = $('leave').hidden = true;
  $('where').textContent = '';
  const next = Math.max(0, CASES.findIndex(c => !best[c.id]));
  $('cases').innerHTML = CASES.map((c, i) => `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${c.name}</h2><span>${c.about}</span>${stars(best[c.id] || 0)}</button></li>`).join('');
  scrollTo(0, 0);
}

/* ---------- Taps and keys ---------- */
function tap(e) {
  if (e.target.closest('#hub')) return !q.done ? listen() : game.caught.length >= game.def.n ? finish() : ask();
  const g = e.target.closest('.seg.live');
  if (g) guess(segs[+g.dataset.i].c);
}
$('lens').addEventListener('click', tap);
$('lens').addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  const hub = e.target.closest('#hub'); tap(e);
  if (hub && $('verdict').hidden) $('hub').focus({ preventScroll: true });
});
$('cases').onclick = e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); };
$('leave').onclick = menu;

const cast = [chord(0), chord(9, true), chord(10, false, '7'), chord(2), null, chord(5, true), chord(3, false, 'maj7'), chord(8, false, 'aug')];
$('gang').innerHTML = `<g fill="#ffdf85"><path d="M0 18H400V24H0ZM0 58H400V64H0ZM0 98H400V104H0Z"/></g>`
  + cast.map((c, i) => `<g transform="translate(${i * 50 - 6} ${[44,58,34,62,20,52,38,60][i]}) scale(${i === 4 ? .68 : .62})">${suspect(c).replace('M12 112', 'M12 260').replace('112Z', '260Z')}</g>`).join('');
menu();
}
