'use strict';
{
const $ = id => document.getElementById(id);
const mod = (a, n) => ((a % n) + n) % n;

/* ---------- Music theory ---------- */
// The wheel is the circle of fifths: slot 0 is C, each step clockwise is a fifth up.
const FIFTHS = ['C','G','D','A','E','B','G♭','D♭','A♭','E♭','B♭','F'];
const MINORS = ['Am','Em','Bm','F♯m','C♯m','G♯m','E♭m','B♭m','Fm','Cm','Gm','Dm'];
const pcOf = slot => mod(slot * 7, 12);
const slotOf = (pc, minor) => mod(pc * 7 - (minor ? 3 : 0), 12);
const hue = c => slotOf(c.root, c.minor) * 30 + 30;
const colour = c => `oklch(${c.minor ? '.76 .115' : '.84 .125'} ${hue(c)})`;

const TYPES = ['sus2','sus4','dim','dim7','aug','6','7','maj7','add9','9','11','13'];
const SHAPES = {
  '': [0,4,7], sus2: [0,2,7], sus4: [0,5,7], dim: [0,3,6], dim7: [0,3,6,9], aug: [0,4,8],
  6: [0,4,7,9], 7: [0,4,7,10], maj7: [0,4,7,11], add9: [0,4,7,14],
  9: [0,4,7,10,14], 11: [0,7,10,14,17], 13: [0,4,10,14,21],
};
const NO_THIRD = ['sus2','sus4','dim','dim7','aug'];
function shape(c) {
  if (c.minor && c.type === '11') return [0,3,7,10,14,17];
  const s = SHAPES[c.type];
  return c.minor && !NO_THIRD.includes(c.type) ? s.map(i => i === 4 ? 3 : i) : s;
}
const STEPS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11];
const DEGREE = { 0:0, 2:1, 3:2, 4:2, 5:3, 6:4, 7:4, 8:4, 9:5, 10:6, 11:6, 14:1, 17:3, 21:5 };
function rootName(c, key = song.key) {
  let n = (c.minor ? MINORS : FIFTHS)[slotOf(c.root, c.minor)].replace('m', '');
  if (n === 'G♭' && key >= 2 && key <= 5) n = 'F♯';
  if (n === 'G♯' && key >= 6 && key <= 9) n = 'A♭';
  if (n === 'C♯' && key >= 7 && key <= 9) n = 'D♭';
  return n;
}
function noteName(c, interval) {
  const letter = mod(STEPS.indexOf(rootName(c)[0]) + (c.type === 'dim7' && interval === 9 ? 6 : DEGREE[interval]), 7);
  const off = mod(c.root + interval - NATURAL[letter] + 6, 12) - 6;
  return STEPS[letter] + (off > 0 ? '♯' : '♭').repeat(Math.abs(off));
}
function name(c) {
  const t = c.type;
  let s = rootName(c) + (c.minor && !NO_THIRD.includes(t) ? 'm' : '') + (c.minor && t === 'maj7' ? '(maj7)' : t);
  const b = shape(c)[c.bass];
  if (c.bass) s += '/' + noteName(c, b);
  return s;
}
// Right hand: pick the inversion that moves least from the chord before it.
function voice(c, before) {
  const pcs = [...new Set(shape(c).map(i => mod(c.root + i, 12)))].sort((a, b) => a - b);
  let best, low = Infinity;
  for (let i = 0; i < pcs.length; i++) for (const oct of [48, 60, 72]) {
    const notes = pcs.map((_, k) => pcs[(i + k) % pcs.length] + oct + (i + k >= pcs.length ? 12 : 0));
    if (notes[0] < 55 || notes.at(-1) > 79) continue;
    const mid = notes.reduce((a, b) => a + b) / notes.length;
    let cost = Math.abs(mid - 65) * (before ? .6 : 2);
    if (before) for (const n of notes) cost += Math.min(...before.map(b => Math.abs(b - n)));
    if (cost < low) { low = cost; best = notes; }
  }
  const bassPc = mod(c.root + shape(c)[c.bass], 12);
  return { bass: 43 + mod(bassPc - 43, 12), hand: best };
}
function voiceAll() {
  let before = null;
  return song.chords.map(c => { const v = voice(c, before); before = v.hand; return v; });
}

/* ---------- Song ---------- */
const chord = (root, minor = false, type = '', beats = 4) => ({ root, minor, type, beats, bass: 0 });
// Progressions are written as semitones above the key's major root: [offset, minor, type, beats]
const STARTERS = {
  pop: ['Pop: I V vi IV', [[0],[7],[9,1],[5]]],
  fifties: ['Fifties: I vi IV V', [[0],[9,1],[5],[7]]],
  sad: ['Minor pop: vi IV I V', [[9,1],[5],[0],[7]]],
  canon: ['Canon: I V vi iii IV I IV V', [[0],[7],[9,1],[4,1],[5],[0],[5],[7]].map(c => [c[0], c[1], '', 2])],
  jazz: ['Jazz: ii V I', [[2,1,'7'],[7,0,'7'],[0,0,'maj7',8]]],
  blues: ['Twelve-bar blues', [[0,0,'7',16],[5,0,'7',8],[0,0,'7',8],[7,0,'7'],[5,0,'7'],[0,0,'7',8]]],
  andalus: ['Andalusian: i VII VI V', [[9,1],[7],[5],[4]]],
};
const starter = (id, key) => STARTERS[id][1].map(([o, m, t, b]) => chord(mod(pcOf(key) + o, 12), !!m, t || '', b || 4));

let song = { key: 0, bpm: 96, style: 'broken', loop: true, chords: starter('pop', 0) };
let click = false, quick = false;
let chosen = -1;                       // index of the card being edited, -1 for none
let current = { ...song.chords[0] };   // the chord on the wheel
let undo = [], redo = [];
const STYLES = ['hold','roll','pulse','broken','pop','waltz'];
const STORE = 'chord-composer', MAX = 64;

// Link form: c<key>-<bpm>-<style><loop>-<chords>, five characters per chord.
const encode = () => `c${song.key.toString(16)}-${song.bpm}-${STYLES.indexOf(song.style)}${+song.loop}-` + song.chords.map(c =>
  c.root.toString(16) + (c.minor ? 'm' : 'M') + (TYPES.indexOf(c.type) + 1).toString(16) + c.beats.toString(36) + c.bass).join('');
function decode(text) {
  const m = /^#?c([0-9ab])-(\d{2,3})-([0-5])([01])-((?:[0-9ab][mM][0-9a-c][1-9a-g][0-5])*)$/.exec(text || '');
  if (!m || m[5].length > MAX * 5) return null;
  const chords = (m[5].match(/.{5}/g) || []).map(s => {
    const c = chord(parseInt(s[0], 16), s[1] === 'm', TYPES[parseInt(s[2], 16) - 1] || '', parseInt(s[3], 36));
    c.bass = Math.min(+s[4], shape(c).length - 1);
    return c;
  });
  return { key: parseInt(m[1], 16), bpm: Math.min(180, Math.max(40, +m[2])), style: STYLES[m[3]], loop: m[4] === '1', chords };
}
function change(fn) {
  undo.push(JSON.stringify(song)); if (undo.length > 200) undo.shift();
  redo = []; fn(); render();
}
function travel(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(song)); song = JSON.parse(from.pop());
  chosen = -1; render();
}

/* ---------- Piano ---------- */
let ctx, out;
const SAMPLES = [42,45,48,51,54,57,60,63,66,69,72,75,78,81];
const files = {}, buffers = {}, offsets = {};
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
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
const ready = [], voices = new Set();
const loaded = () => Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 4000))]);
function strike(midi, when, length, level) {
  const t = Math.max(when, ctx.currentTime), g = ctx.createGain(), end = t + length;
  const near = SAMPLES.filter(n => buffers[n]).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0];
  let s;
  if (near) {
    s = ctx.createBufferSource(); s.buffer = buffers[near];
    s.playbackRate.value = 2 ** ((midi - near) / 12);
    g.gain.setValueAtTime(level, t);
  } else { // recordings not available: a plain tone
    s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(level * .25, t);
  }
  g.gain.setValueAtTime(near ? level : level * .25, end);
  g.gain.setTargetAtTime(0, end, .09);
  s.connect(g).connect(out);
  near ? s.start(t, offsets[near]) : s.start(t);
  s.stop(end + .6);
  const v = { s, g }; voices.add(v);
  s.onended = () => { voices.delete(v); g.disconnect(); };
}
function hush() {
  for (const { s, g } of voices) {
    g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .03);
    try { s.stop(ctx.currentTime + .2); } catch {}
  }
  voices.clear();
}
function tick(when, strong) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = strong ? 1900 : 1300;
  g.gain.setValueAtTime(.16, when); g.gain.exponentialRampToValueAtTime(.0001, when + .05);
  o.connect(g).connect(out); o.start(when); o.stop(when + .06);
}
let hearing = 0;
async function hear(c) { // sound one chord straight away
  const mine = ++hearing;
  audio(); await loaded();
  if (mine !== hearing) return;
  if (!playing) hush();
  const i = chosen >= 0 ? chosen : song.chords.length, all = voiceAll();
  const v = voice(c, i > 0 ? all[i - 1]?.hand : null), t = ctx.currentTime + .01;
  strike(v.bass, t, 1.8, .75);
  v.hand.forEach((n, k) => strike(n, t + k * .012, 1.8, .55));
}

/* ---------- Playback: half a beat at a time, scheduled just ahead ---------- */
let playing = false, at = 0, half = 0, nextTime = 0, timer = 0, now = -1;
const LEAD = .15, events = [];
function slot(c, v, h, t, d) {
  const { bass, hand } = v, all = (len, lv = .5, spread = 0) => hand.forEach((n, k) => strike(n, t + k * spread, len, lv));
  const left = (c.beats * 2 - h) * d, len = x => Math.min(left, x * d) * .98;
  switch (song.style) {
    case 'hold': if (!h) { strike(bass, t, left * .97, .75); all(left * .97); } break;
    case 'roll': if (h % 8 === 0) { strike(bass, t, len(8), .75); all(len(8), .5, .055); } break;
    case 'pulse': if (h % 8 === 0) strike(bass, t, len(8), .8); if (h % 2 === 0) all(len(2), h % 4 ? .4 : .52); break;
    case 'broken': {
      if (h % 8 === 0) strike(bass, t, len(8), .8);
      const path = [...hand, ...hand.slice(1, -1).reverse()];
      strike(path[h % path.length], t, len(4), .55); break;
    }
    case 'pop': if (h % 8 === 0 || h % 8 === 5) strike(bass, t, len(3), .8); if ([0, 3, 6].includes(h % 8)) all(len(h % 8 === 6 ? 2 : 3), .52); break;
    case 'waltz': if (h % 6 === 0) strike(bass, t, len(6), .8); else if (h % 2 === 0) all(len(1.6), .45); break;
  }
}
function schedule() {
  if (!playing || ctx.state !== 'running') return;
  if (nextTime < ctx.currentTime - .3) nextTime = ctx.currentTime + .05; // came back from an interruption
  while (nextTime < ctx.currentTime + LEAD) {
    if (at >= song.chords.length || (half && half >= song.chords[at].beats * 2)) {
      if (at < song.chords.length) at++;
      half = 0;
      if (at >= song.chords.length) {
        if (!song.loop || !song.chords.length) { events.push([nextTime, -2, 0]); clearInterval(timer); return; }
        at = 0;
      }
    }
    const c = song.chords[at], d = 30 / song.bpm;
    slot(c, voiceAll()[at], half, nextTime, d);
    if (click && half % 2 === 0) tick(nextTime, !half);
    if (half % 2 === 0) events.push([nextTime, c, half / 2]);
    nextTime += d; half++;
  }
}
async function play() {
  if (!song.chords.length) return say('Tap a chord on the wheel, then the middle to add it.');
  audio(); playing = true; hearing++;
  at = Math.max(0, chosen); half = 0; chosen = -1; render();
  await loaded();
  if (!playing) return;
  hush(); events.length = 0; nextTime = ctx.currentTime + .08;
  clearInterval(timer); timer = setInterval(schedule, 30); schedule(); requestAnimationFrame(follow);
}
function stop() {
  if (!playing) return;
  playing = false; clearInterval(timer); events.length = 0; now = -1; hush(); render();
}
function follow() {
  if (!playing) return;
  while (events.length && events[0][0] <= ctx.currentTime) {
    const [, c, beat] = events.shift();
    if (c === -2) return stop();
    const i = song.chords.indexOf(c);
    if (i < 0) continue;
    if (beat === 0) {
      now = i; light(voiceAll()[i], c);
      document.querySelectorAll('.card').forEach((e, k) => e.classList.toggle('now', k === i));
      if (chosen < 0) reveal(i);
    }
    document.querySelectorAll('.card i span').forEach(e => e.classList.remove('on'));
    document.querySelectorAll('.card')[i]?.querySelectorAll('i span')[beat]?.classList.add('on');
  }
  requestAnimationFrame(follow);
}

/* ---------- Drawing ---------- */
const say = t => { $('say').textContent = t; };
const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
function reveal(i) {
  const box = $('cards'), e = box.children[i];
  if (e) box.scrollTo({ left: e.offsetLeft - box.clientWidth / 2 + e.offsetWidth / 2, behavior: smooth });
}
const KEYS = []; // G2 to G5
{
  const isBlack = n => [1,3,6,8,10].includes(n % 12);
  const whites = []; for (let n = 43; n <= 79; n++) if (!isBlack(n)) whites.push(n);
  const w = 100 / whites.length;
  for (let n = 43; n <= 79; n++) {
    const e = document.createElement('div'), b = isBlack(n);
    const i = b ? whites.indexOf(n - 1) + 1 : whites.indexOf(n);
    e.className = b ? 'black' : ''; e.dataset.n = n;
    e.style.left = (b ? i * w - w * .31 : i * w) + '%'; e.style.width = (b ? w * .62 : w) + '%';
    $('keys').append(e); KEYS.push(e);
  }
}
function light(v, c) {
  $('keys').style.setProperty('--c', colour(c));
  const on = new Set([v.bass, ...v.hand]);
  for (const e of KEYS) e.classList.toggle('lit', on.has(+e.dataset.n));
}
function arc(r0, r1, a) { // one 30-degree segment centred on angle a
  const p = (r, d) => { const t = (a + d - 90) * Math.PI / 180; return `${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`; };
  return `M${p(r0,-15)} L${p(r1,-15)} A${r1} ${r1} 0 0 1 ${p(r1,15)} L${p(r0,15)} A${r0} ${r0} 0 0 0 ${p(r0,-15)}Z`;
}
const ROMAN = { major: { 0: 'I', 1: 'V', 11: 'IV' }, minor: { 0: 'vi', 1: 'iii', 11: 'ii' } };
const same = (a, b) => a.root === b.root && a.minor === b.minor;
function drawWheel() {
  let s = '';
  for (const minor of [false, true]) for (let i = 0; i < 12; i++) {
    const k = mod(i + song.key, 12), c = chord(mod(pcOf(k) + (minor ? 9 : 0), 12), minor);
    const role = ROMAN[minor ? 'minor' : 'major'][i], sel = same(c, current);
    const r = minor ? 102 : 162, t = (i * 30 - 90) * Math.PI / 180, x = r * Math.cos(t), y = r * Math.sin(t);
    const fill = role ? colour(c) : `color-mix(in oklab, ${colour(c)} 30%, var(--bg))`;
    const n = name(c);
    s += `<g class="seg${role ? '' : ' out'}${sel ? ' sel' : ''}" data-r="${c.root}" data-m="${+minor}" role="button" tabindex="0" aria-label="${n}${role ? ', ' + role + ' in this key' : ''}" aria-pressed="${sel}">`
      + `<path d="${arc(minor ? 75 : 130, minor ? 128 : 196, i * 30)}" fill="${fill}"/>`
      + `<text x="${x}" y="${y + (role ? 2 : 8)}" font-size="${minor ? 19 : 26}">${n}</text>`
      + (role ? `<text class="n" x="${x}" y="${y + 18}">${role}</text>` : '') + '</g>';
  }
  const n = name(current), notes = shape(current).map(i => noteName(current, i)).join(' ');
  const size = Math.min(30, 190 / n.length), act = chosen >= 0 ? 'Done' : '+ Add';
  s += `<g id="hub" role="button" tabindex="0" aria-label="${chosen >= 0 ? 'Finish changing this chord' : 'Add ' + n}" style="--c:${colour(current)}"><circle r="68"/>`
    + `<text y="-20" font-size="${size}">${n}</text><text y="3" font-size="${Math.min(15, 170 / notes.length)}" style="font-weight:500">${notes}</text>`
    + `<text y="36" font-size="24" style="fill:${colour(current)}">${act}</text></g>`;
  const focus = document.activeElement?.closest?.('#wheel [tabindex]');
  const again = focus && (focus.id === 'hub' ? '#hub' : `[data-r="${focus.dataset.r}"][data-m="${focus.dataset.m}"]`);
  $('wheel').innerHTML = s;
  // Selected segment last among the segments, so that its outline isn't covered.
  const sel = $('wheel').querySelector('.sel'); if (sel) $('wheel').insertBefore(sel, $('hub'));
  if (again) $('wheel').querySelector(again)?.focus({ preventScroll: true });
}
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function drawBar() {
  const c = song.chords[chosen], had = document.activeElement?.dataset?.do;
  $('bar').innerHTML = c ? `
    <div class="beats"><button data-do="less" aria-label="Fewer beats" ${c.beats <= 1 ? 'disabled' : ''}>−</button><span>${c.beats} beat${c.beats > 1 ? 's' : ''}</span><button data-do="more" aria-label="More beats" ${c.beats >= 16 ? 'disabled' : ''}>+</button></div>
    <button data-do="bass" aria-label="Bass note ${noteName(c, shape(c)[c.bass])}, tap to change">Bass ${noteName(c, shape(c)[c.bass])}</button>
    <button data-do="left" aria-label="Move earlier" ${chosen ? '' : 'disabled'}>${icon('M15 5 L8 12 L15 19')}</button>
    <button data-do="right" aria-label="Move later" ${chosen < song.chords.length - 1 ? '' : 'disabled'}>${icon('M9 5 L16 12 L9 19')}</button>
    <button data-do="copy" aria-label="Duplicate">${icon('M9 9 H20 V20 H9Z M15 9 V4 H4 V15 H9')}</button>
    <button data-do="del" aria-label="Delete">${icon('M4 7 H20 M9 7 V4 H15 V7 M6 7 L7 20 H17 L18 7')}</button>` : `
    <button data-do="undo" ${undo.length ? '' : 'disabled'}>Undo</button>
    <button data-do="redo" ${redo.length ? '' : 'disabled'}>Redo</button>
    <button data-do="clear" ${song.chords.length ? '' : 'disabled'}>Clear</button>
    <label class="check"><input id="quick" type="checkbox" ${quick ? 'checked' : ''}> Add as I tap</label>`;
  if (had) $('bar').querySelector(`[data-do="${had}"]:not(:disabled)`)?.focus({ preventScroll: true });
}
function drawCards() {
  const box = $('cards'), left = box.scrollLeft, had = document.activeElement?.dataset?.i;
  box.innerHTML = song.chords.map((c, i) =>
    `<li><button class="card${playing && now === i ? ' now' : ''}" data-i="${i}" aria-pressed="${i === chosen}" aria-label="${name(c)}, ${c.beats} beats" style="--c:${colour(c)};min-width:${Math.max(58, Math.min(150, 30 + c.beats * 9))}px"><b>${name(c)}</b><i>${'<span></span>'.repeat(c.beats)}</i></button></li>`).join('')
    || '<li id="empty">Tap a chord, then + Add.</li>';
  box.scrollLeft = left;
  if (had) box.querySelector(`[data-i="${had}"]`)?.focus({ preventScroll: true });
}
function render() {
  if (chosen >= song.chords.length) chosen = -1;
  if (chosen >= 0) current = { ...song.chords[chosen] };
  drawCards(); drawBar(); drawWheel();
  for (const b of $('types').children) b.setAttribute('aria-pressed', b.textContent === current.type);
  if (!playing) light(voice(current, chosen > 0 ? voiceAll()[chosen - 1].hand : chosen < 0 ? voiceAll().at(-1)?.hand : null), current);
  $('playIcon').setAttribute('d', playing ? 'M6 5 H18 V19 H6Z' : 'M7 4 L20 12 L7 20Z');
  $('play').setAttribute('aria-label', playing ? 'Stop' : chosen > 0 ? 'Play from this chord' : 'Play');
  $('key').value = song.key; $('style').value = song.style; $('loop').checked = song.loop; $('click').checked = click;
  $('bpm').value = song.bpm; $('bpmOut').textContent = `${song.bpm} beats a minute`;
  $('copyText').disabled = !song.chords.length;
  $('band').href = '/tools/jam-buddy/' + (song.chords.length ? '#' + encode() : '');
  try { localStorage.setItem(STORE, JSON.stringify({ code: encode(), click, quick })); } catch {}
}

/* ---------- What the buttons do ---------- */
function add() {
  if (song.chords.length >= MAX) return say(`A song holds up to ${MAX} chords.`);
  change(() => song.chords.push({ ...current }));
  say(''); reveal(song.chords.length - 1);
}
function pick(next) { // a new chord on the wheel, or a new type for it
  current = { ...current, ...next };
  current.bass = Math.min(current.bass, shape(current).length - 1);
  if (chosen >= 0) change(() => { song.chords[chosen] = { ...current }; });
  else if (quick && 'root' in next) add();
  else render();
  // A chord heard while editing should be the one that will play.
  hear(current);
}
const beatsNow = () => current.beats || 4;
function wheelTap(e) {
  if (e.target.closest('#hub')) {
    if (chosen >= 0) { chosen = -1; render(); }
    else { add(); if (!playing) hear(current); }
    return;
  }
  const g = e.target.closest('.seg');
  if (g) pick({ root: +g.dataset.r, minor: g.dataset.m === '1', type: '', bass: 0, beats: beatsNow() });
}
$('wheel').addEventListener('click', wheelTap);
$('wheel').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wheelTap(e); } });
$('types').innerHTML = TYPES.map(t => `<button aria-pressed="false">${t}</button>`).join('');
$('types').onclick = e => { const b = e.target.closest('button'); if (b) pick({ type: b.textContent === current.type ? '' : b.textContent, bass: 0 }); };
$('cards').onclick = e => {
  const b = e.target.closest('.card'); if (!b) return;
  chosen = +b.dataset.i === chosen ? -1 : +b.dataset.i;
  render(); if (chosen >= 0 && !playing) hear(current);
};
$('bar').onclick = e => {
  const act = e.target.closest('button')?.dataset.do, list = song.chords, i = chosen;
  const edit = o => { change(() => { list[i] = { ...list[i], ...o }; }); };
  switch (act) {
    case 'undo': travel(undo, redo); break;
    case 'redo': travel(redo, undo); break;
    case 'clear': stop(); change(() => { song.chords = []; }); say('Cleared. Undo brings it back.'); break;
    case 'less': edit({ beats: list[i].beats - 1 }); break;
    case 'more': edit({ beats: list[i].beats + 1 }); break;
    case 'bass': edit({ bass: (list[i].bass + 1) % Math.min(4, shape(list[i]).length) }); hear(current); break;
    case 'left': case 'right': {
      const to = i + (act === 'left' ? -1 : 1);
      chosen = to; change(() => { [list[i], list[to]] = [list[to], list[i]]; }); reveal(to); break;
    }
    case 'copy': if (list.length < MAX) { chosen = i + 1; change(() => list.splice(i, 0, { ...list[i] })); reveal(i + 1); } break;
    case 'del': chosen = -1; change(() => list.splice(i, 1)); break;
  }
};
$('bar').onchange = e => { if (e.target.id === 'quick') { quick = e.target.checked; render(); } };
$('play').onclick = () => playing ? stop() : play();
$('key').innerHTML = FIFTHS.map((n, i) => `<option value="${i}">${n} major / ${MINORS[i].slice(0, -1)} minor</option>`).join('');
$('key').onchange = e => { // the song moves with the key
  const to = +e.target.value, by = pcOf(to) - pcOf(song.key);
  chosen = -1; current.root = mod(current.root + by, 12);
  change(() => { song.key = to; song.chords = song.chords.map(c => ({ ...c, root: mod(c.root + by, 12) })); });
  say(song.chords.length ? 'Key changed. Your chords moved with it.' : '');
};
$('style').onchange = e => change(() => { song.style = e.target.value; });
$('bpm').oninput = e => { song.bpm = +e.target.value; render(); };
$('loop').onchange = e => { song.loop = e.target.checked; render(); };
$('click').onchange = e => { click = e.target.checked; render(); };
$('starter').innerHTML = '<option value="">Choose one…</option>' + Object.entries(STARTERS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('');
$('starter').onchange = e => {
  const id = e.target.value; e.target.value = ''; if (!id) return;
  stop(); chosen = -1;
  change(() => { song.chords = starter(id, song.key); });
  current = { ...song.chords[0] }; render(); $('cards').scrollLeft = 0;
  say(`${STARTERS[id][0]} is on the strip. Undo brings your song back.`);
};
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); say(done); } catch { say(text); }
}
$('copyText').onclick = () => copy(song.chords.map(c => name(c)).join(' | '), 'Chords copied as text.');
$('copyLink').onclick = () => copy(location.href.split('#')[0] + '#' + encode(), 'Link copied. Whoever opens it gets this song.');
if (self !== top) $('copyLink').hidden = $('back').hidden = $('band').hidden = true; // all need the page's own address

const held = new Map(); // fingers on the piano keys
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#keys div');
function press(e) {
  const k = under(e); if (held.get(e.pointerId) === k) return;
  held.set(e.pointerId, k); if (k) { audio(); strike(+k.dataset.n, ctx.currentTime, 1.4, .7); }
}
$('keys').addEventListener('pointerdown', press);
$('keys').addEventListener('pointermove', e => held.has(e.pointerId) && press(e));
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => held.delete(e.pointerId));

addEventListener('keydown', e => {
  if (/^(SELECT|INPUT)$/.test(e.target.tagName)) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? travel(redo, undo) : travel(undo, redo); }
  else if (e.key === ' ' && !e.target.closest('button,[role=button]')) { e.preventDefault(); $('play').click(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && chosen >= 0) { e.preventDefault(); $('bar').querySelector('[data-do=del]').click(); }
});
for (const ev of ['pointerup', 'click']) addEventListener(ev, () => ctx && ctx.state !== 'running' && audio());
document.addEventListener('visibilitychange', () => document.hidden && stop());

function open(code) { const s = decode(code); if (s) { song = s; current = { ...(s.chords[0] || chord(pcOf(s.key))) }; } return s; }
addEventListener('hashchange', () => { const s = decode(location.hash); if (s) { stop(); chosen = -1; change(() => open(location.hash)); } });
let saved = null; try { saved = JSON.parse(localStorage.getItem(STORE)); } catch {}
if (saved) { click = !!saved.click; quick = !!saved.quick; }
if (!open(location.hash)) { if (saved) open(saved.code); }
else { // a link replaces the song that was here: Undo brings that one back
  const before = saved && saved.code !== encode() && decode(saved.code);
  if (before?.chords.length) undo.push(JSON.stringify(before));
}
render();
}
