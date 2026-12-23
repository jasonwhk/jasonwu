'use strict';
{
const $ = id => document.getElementById(id);
let sayTimer = 0;
const say = t => { $('say').textContent = t; clearTimeout(sayTimer); sayTimer = setTimeout(() => { $('say').textContent = ''; }, 7000); };
const PARTS = ['keys', 'drums', 'bass'];

/* ---------- What is on the page ---------- */
let song = { key: 0, bpm: 78, style: 'hold', loop: true, chords: starter('lofi', 0) };
let band = 'lofi', energy = 1, meter = 4, voicing = 'style', count = false;
let on = { keys: true, drums: true, bass: true }, vol = { keys: 75, drums: 75, bass: 75 };
const keysOf = () => voicing === 'piano' ? 'piano' : BAND[band].keys;

/* ---------- Sounds ---------- */
const files = {}, buffers = {}, offsets = {};
const decoder = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
const load = id => files[id] ||= fetch(`sounds/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(id)))
  .then(data => new Promise((ok, no) => decoder.decodeAudioData(data, ok, no))).then(b => {
    const d = b.getChannelData(0); let i = 0;
    while (i < 6000 && Math.abs(d[i]) < .012) i++; // skip the silence MP3 adds in front
    offsets[id] = Math.max(0, i - 30) / b.sampleRate; buffers[id] = b;
  }).catch(() => { delete files[id]; return id; }); // left out of the cache, so that Play tries it again
const loadBand = async (id, keys) => (await Promise.all(soundsFor(id, keys).map(load))).filter(Boolean);

function rig(ctx, id) { // the mixing desk, for playing and for recording
  const desk = { ctx, live: new Set() }, out = ctx.createDynamicsCompressor(), end = ctx.createGain();
  out.threshold.value = -12; out.ratio.value = 4; out.attack.value = .004; out.release.value = .16; end.gain.value = 1.2;
  const soft = ctx.createWaveShaper(); // rounds off peaks that would crackle
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x) * 2; return Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); });
  const half = ctx.createGain(); half.gain.value = .5; // the curve covers levels up to 2
  out.connect(end).connect(half).connect(soft).connect(ctx.destination);
  const room = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * .9), ir = ctx.createBuffer(1, n, ctx.sampleRate), d = ir.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2;
  room.buffer = ir; room.connect(out);
  for (const p of PARTS) {
    const bus = desk[p] = ctx.createGain(), tone = desk[p + 'Tone'] = ctx.createBiquadFilter(), send = ctx.createGain();
    tone.type = 'lowpass'; tone.frequency.value = 20000; send.gain.value = { keys: .16, drums: .1, bass: 0 }[p];
    bus.connect(tone).connect(out); tone.connect(send).connect(room);
  }
  const dust = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), c = dust.getChannelData(0); // record crackle for lo-fi
  for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * .006 + (Math.random() < .00012 ? (Math.random() * 2 - 1) * .3 : 0);
  desk.dust = dust; desk.dustVol = ctx.createGain(); desk.dustVol.connect(desk.drums);
  setDesk(desk, id, 0); return desk;
}
function setDesk(desk, id, glide = .03) {
  const t = desk.ctx.currentTime, set = (param, v) => glide ? param.setTargetAtTime(v, t, glide) : param.setValueAtTime(v, t);
  for (const p of PARTS) set(desk[p].gain, on[p] ? BAND[id].mix[p] * (vol[p] / 75) ** 2 : 0);
  set(desk.drumsTone.frequency, BAND[id].dull || 20000);
  set(desk.dustVol.gain, BAND[id].dust ? .5 : 0);
}
function crackle(desk, t) { const s = desk.ctx.createBufferSource(); s.buffer = desk.dust; s.loop = true; s.connect(desk.dustVol); s.start(t); return s; }
function sound(desk, e, when, beat) { // one note of the list, beat is the length of a beat in seconds
  let id = e.inst, rate = 1;
  if (e.midi) {
    const near = NOTES[e.inst].reduce((a, b) => Math.abs(b - e.midi) < Math.abs(a - e.midi) ? b : a);
    id = `${e.inst}-${near}`; rate = 2 ** ((e.midi - near) / 12);
  }
  if (!buffers[id]) return;
  const { ctx } = desk, s = ctx.createBufferSource(), g = ctx.createGain(), t = Math.max(when, ctx.currentTime);
  s.buffer = buffers[id]; s.playbackRate.value = rate; g.gain.setValueAtTime(e.level, t);
  if (e.len) { g.gain.setValueAtTime(e.level, t + e.len * beat); g.gain.setTargetAtTime(0, t + e.len * beat, .035); s.start(t, offsets[id]); s.stop(t + e.len * beat + .3); }
  else s.start(t, offsets[id]);
  s.connect(g).connect(desk[e.part]);
  if (/-4[24]$/.test(id)) hatShut(desk, t);
  if (id.endsWith('-46')) { hatShut(desk, t); desk.open = g; }
  const v = { s, g }; desk.live.add(v); s.onended = () => { desk.live.delete(v); g.disconnect(); };
}
function hatShut(desk, t) { desk.open?.gain.setTargetAtTime(0, t, .012); desk.open = null; } // a closed hat stops an open one

/* ---------- Playing: everything is counted in beats, so speed can change mid-song ---------- */
let desk = null, dustNode = null, playing = false, timer = 0, run = 0;
let pos = 0, posTime = 0, pass = 0, notes = [], seen = [], nowCard = -1;
const LEAD = .16, beatTime = () => 60 / song.bpm;
function audio() {
  if (!desk) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: sound even on silent
    desk = rig(new (window.AudioContext || window.webkitAudioContext)(), band);
  }
  if (desk.ctx.state !== 'running') desk.ctx.resume().catch(() => {});
  return desk.ctx;
}
let heard = { band, keys: 'rhodes' }; // what the band is playing now; a new style joins once its sounds are here
const write = () => { notes = arrange(song.chords, heard.band, energy, meter, pass, heard.keys); };
function schedule() {
  const { ctx } = desk;
  if (!playing || ctx.state !== 'running') return;
  if (posTime < ctx.currentTime - .3) posTime = ctx.currentTime + .05; // came back from an interruption
  const beat = beatTime(), total = songBeats(song.chords);
  while (posTime < ctx.currentTime + LEAD) {
    const to = Math.min(total, pos + (ctx.currentTime + LEAD - posTime) / beat);
    for (const e of notes) if (e.at >= pos && e.at < to) {
      const t = posTime + (e.at - pos) * beat; sound(desk, e, t, beat);
      if (on[e.part] && (e.part !== 'keys' || e.first)) seen.push([t, e]);
    }
    for (let b = Math.ceil(pos); b < to; b++) seen.push([posTime + (b - pos) * beat, b]);
    posTime += (to - pos) * beat; pos = to;
    if (pos >= total) {
      if (!song.loop) { seen.push([posTime + .4, 'end']); clearInterval(timer); break; }
      pos = 0; pass++; write();
    }
  }
  seen.sort((a, b) => a[0] - b[0]);
}
async function play(from = 0) {
  const mine = ++run; clearInterval(timer);
  const ctx = audio(); hush(); seen = []; playing = false; nowCard = -1; draw(); playing = true; draw(); $('play').classList.add('wait');
  const slow = setTimeout(() => say('Getting the instruments…'), 500), want = { band, keys: keysOf() };
  const missing = await loadBand(want.band, want.keys); clearTimeout(slow);
  if (mine !== run) return;
  $('play').classList.remove('wait');
  if (missing.length) { stop(); return say('Some sounds did not load. Check the connection and press play again.'); }
  say(''); heard = want; setDesk(desk, band); pass = 0; pos = from; posTime = ctx.currentTime + .1; write();
  if (count) { for (let b = 0; b < meter; b++) sound(desk, { inst: COUNT, part: 'drums', level: b ? .7 : 1 }, posTime + b * beatTime()); posTime += meter * beatTime(); }
  dustNode = crackle(desk, ctx.currentTime);
  timer = setInterval(schedule, 30); schedule(); requestAnimationFrame(follow); awake();
}
function hush() {
  if (!desk) return;
  const t = desk.ctx.currentTime;
  for (const { s, g } of desk.live) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); try { s.stop(t + .2); } catch {} }
  desk.live.clear(); desk.open = null; try { dustNode?.stop(); } catch {} dustNode = null;
}
function stop() {
  run++; clearInterval(timer); $('play').classList.remove('wait');
  if (!playing) return;
  playing = false; seen = []; nowCard = -1; hush(); lock?.release?.().catch(() => {}); lock = null; draw();
}
let lock = null; // keep the screen on while someone plays along
async function awake() { try { const l = await navigator.wakeLock?.request('screen'); playing ? lock = l : l?.release(); } catch {} }
function follow() {
  if (!playing) return;
  const t = desk.ctx.currentTime - (desk.ctx.outputLatency || 0);
  while (seen.length && seen[0][0] <= t) {
    const [, e] = seen.shift();
    if (e === 'end') return stop();
    if (typeof e === 'number') { bob(beatTime() * 1000); showBeat(e); continue; }
    if (e.part === 'drums') drumLimb(e.inst).forEach(l => moveLimb(l));
    else if (e.part === 'bass') moveLimb('pluck');
    else if (keysOf() === 'rhodes' || keysOf() === 'piano') { moveLimb('pawL'); moveLimb('pawR', 210); }
    else moveLimb('strum');
  }
  requestAnimationFrame(follow);
}
const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
function showBeat(b) {
  let i = 0, left = b; while (i < song.chords.length - 1 && left >= song.chords[i].beats) left -= song.chords[i++].beats;
  const box = $('cards'), card = box.children[i]; if (!card) return;
  if (i !== nowCard) {
    nowCard = i; box.querySelectorAll('.card').forEach((e, k) => e.classList.toggle('now', k === i));
    box.scrollTo({ left: card.offsetLeft - box.clientWidth / 2 + card.offsetWidth / 2, behavior: smooth });
  }
  box.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  card.querySelectorAll('i span')[left]?.classList.add('on');
}
async function swap() { // style or chord sound changed
  const want = { band, keys: keysOf() }; draw();
  const missing = await loadBand(want.band, want.keys);
  if (want.band !== band || want.keys !== keysOf()) return; // changed again meanwhile
  if (missing.length) return say('Some sounds did not load. Pick the style again to retry.');
  heard = want; if (desk) setDesk(desk, band); if (playing) write();
}

/* ---------- Drawing ---------- */
let drawn = '';
function drawCards() {
  $('cards').innerHTML = song.chords.map((c, i) => { const n = chordName(c, song.key);
    return `<li><button class="card" data-i="${i}" aria-label="Play from ${n}, ${c.beats} beats" style="--c:${colour(c)};min-width:${Math.max(58, Math.min(150, 30 + c.beats * 9))}px"><b>${n}</b><i>${'<span></span>'.repeat(c.beats)}</i></button></li>`; }).join('');
  nowCard = -1;
}
function draw() {
  const st = BAND[band];
  if (drawn !== band) {
    drawn = band; document.body.dataset.style = band; drawScene(band);
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--page').trim();
  }
  $('scene').classList.toggle('guitar', !['rhodes', 'piano'].includes(keysOf()));
  for (const p of PARTS) {
    document.querySelector(`[data-player=${p}]`).classList.toggle('off', !on[p]);
    const b = $('players').querySelector(`[data-part=${p}]`); b.setAttribute('aria-pressed', on[p]);
    $('v-' + p).value = vol[p];
  }
  for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.s === band);
  for (const b of $('energy').children) b.setAttribute('aria-pressed', +b.dataset.e === energy);
  $('playIcon').setAttribute('d', playing ? 'M6 5 H18 V19 H6Z' : 'M7 4 L20 12 L7 20Z');
  $('play').setAttribute('aria-label', playing ? 'Stop' : 'Play');
  if (!playing) { $('cards').querySelectorAll('.now,.on').forEach(e => e.classList.remove('now', 'on')); }
  $('bpm').value = song.bpm; $('bpmOut').textContent = song.bpm;
  $('suits').textContent = `${st.name} speed: ${st.bpm}`; $('suits').disabled = song.bpm === st.bpm;
  $('keyOut').textContent = `${FIFTHS[song.key]} / ${MINORS[song.key]}`;
  $('meter').value = meter; $('loop').checked = song.loop; $('count').checked = count; $('voice').value = voicing;
  $('edit').href = '/tools/chord-composer/#' + encode(song);
  try { localStorage.setItem('jam-buddy', JSON.stringify({ code: code(), composer, meter, voicing, count, on, vol })); } catch {}
}
const code = () => `${encode(song)}-${band}${energy}`;

/* ---------- Which song ---------- */
let composer = ''; try { composer = JSON.parse(localStorage.getItem('chord-composer'))?.code || ''; } catch {}
function use(next) { stop(); song = next; meter = guessMeter(song.chords); drawCards(); draw(); $('cards').scrollLeft = 0; }
function open(text) {
  const got = decode(text); if (!got) return false;
  if (BAND[got.band]) { band = got.band; energy = +got.energy; }
  use(got.song); swap(); return true;
}
{
  let saved = null; try { saved = JSON.parse(localStorage.getItem('jam-buddy')); } catch {}
  if (saved) {
    voicing = saved.voicing === 'piano' ? 'piano' : 'style'; count = !!saved.count;
    for (const p of PARTS) { on[p] = saved.on?.[p] !== false; if (saved.vol?.[p] >= 0 && saved.vol[p] <= 100) vol[p] = saved.vol[p]; }
    const was = decode(saved.code); if (was && BAND[was.band]) { band = was.band; energy = +was.energy; }
  }
  $('styles').innerHTML = Object.entries(BAND).map(([k, s]) => `<button data-s="${k}">${s.name}</button>`).join('');
  $('starter').innerHTML = '<option value="">Choose one…</option>' + Object.entries(STARTERS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('');
  // A link first, then a song changed in the composer since last time, then the last song here.
  if (open(location.hash)) say('');
  else if (composer && composer !== saved?.composer && open('#' + composer)) say('This is your song from the Chord Composer.');
  else if (open('#' + saved?.code)) { if (saved.meter === 3 || saved.meter === 4) { meter = saved.meter; draw(); } }
  else { drawCards(); draw(); swap(); }
  if (location.hash && self === top) history.replaceState(null, '', location.pathname);
}
addEventListener('hashchange', () => { if (open(location.hash)) history.replaceState(null, '', location.pathname); });

/* ---------- What the buttons do ---------- */
$('play').onclick = () => playing ? stop() : play();
$('cards').onclick = e => { const b = e.target.closest('.card'); if (b) play(songBeats(song.chords.slice(0, +b.dataset.i))); };
$('players').onclick = e => { const p = e.target.closest('button')?.dataset.part; if (p) { on[p] = !on[p]; draw(); if (desk) setDesk(desk, band); } };
$('mix').oninput = e => { const p = e.target.dataset.v; if (p) { vol[p] = +e.target.value; on[p] = vol[p] > 0; draw(); if (desk) setDesk(desk, band); } };
$('styles').onclick = e => { const s = e.target.closest('button')?.dataset.s; if (!s || s === band && s === heard.band) return;
  if (song.bpm === BAND[band].bpm) song.bpm = BAND[s].bpm; // a speed you set yourself stays
  band = s; say(''); swap(); };
$('voice').onchange = e => { voicing = e.target.value; swap(); };
$('energy').onclick = e => { const b = e.target.closest('button'); if (b) { energy = +b.dataset.e; draw(); if (playing) write(); } };
$('bpm').oninput = e => { song.bpm = +e.target.value; draw(); };
$('suits').onclick = e => { e.preventDefault(); song.bpm = BAND[band].bpm; draw(); };
$('meter').onchange = e => { meter = +e.target.value; draw(); if (playing) write(); };
$('loop').onchange = e => { song.loop = e.target.checked; draw(); };
$('count').onchange = e => { count = e.target.checked; draw(); };
const shift = by => {
  song.key = mod(song.key + 7 * by, 12); song.chords.forEach(c => { c.root = mod(c.root + by, 12); });
  drawCards(); draw(); if (playing) write();
};
$('up').onclick = () => shift(1); $('down').onclick = () => shift(-1);
$('starter').onchange = e => { const id = e.target.value; e.target.value = ''; if (id) { use({ ...song, chords: starter(id, song.key) }); say(`${STARTERS[id][0]} is on the strip.`); } };
$('paste').onchange = e => {
  const text = e.target.value.trim(); if (!text) return;
  if (open(text)) say('Song opened.');
  else {
    const chords = readChords(text);
    if (!chords) return say('That did not read as chords. Try something like Am F C/E G7.');
    use({ ...song, key: guessKey(chords), chords }); say('Your chords are on the strip, four beats each.');
  }
  e.target.value = '';
};
$('paste').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('copyLink').onclick = async () => {
  const link = location.href.split('#')[0] + '#' + code();
  try { await navigator.clipboard.writeText(link); say('Link copied. Whoever opens it hears this jam.'); } catch { say(link); }
};

/* ---------- Saving the jam as a WAV file ---------- */
async function record(times) {
  const beat = beatTime(), total = songBeats(song.chords), rate = 44100, lead = .05;
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil((lead + total * times * beat + 1.5) * rate), rate);
  const d = rig(ctx, band);
  for (let k = 0; k < times; k++) for (const e of arrange(song.chords, band, energy, meter, k, keysOf())) sound(d, e, lead + (k * total + e.at) * beat, beat);
  crackle(d, 0).stop(lead + total * times * beat);
  return new Promise((ok, no) => { ctx.oncomplete = e => ok(e.renderedBuffer); const p = ctx.startRendering(); p?.catch?.(no); });
}
function wav(buffer) {
  const x = buffer.getChannelData(0), v = new DataView(new ArrayBuffer(44 + x.length * 2)), text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, buffer.sampleRate, true); v.setUint32(28, buffer.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}
let made = null; // on iPhone the share sheet needs a fresh tap, so a finished file waits here for one
const recipe = () => JSON.stringify([code(), meter, voicing, on, vol, $('times').value]);
$('save').onclick = async () => {
  if (made?.recipe !== recipe()) {
    const times = +$('times').value, secs = songBeats(song.chords) * times * beatTime();
    if (secs > 600) return say('That is longer than ten minutes. Save it fewer times through.');
    const mine = recipe(), missing = ($('save').disabled = true, say('Recording the band…'), await loadBand(band, keysOf()));
    try {
      if (missing.length) throw 0;
      made = { recipe: mine, file: new File([wav(await record(times))], `jam-${band}.wav`, { type: 'audio/wav' }) };
    } catch { $('save').disabled = false; return say('The recording did not work. Try again, or save it fewer times through.'); }
    $('save').disabled = false;
  }
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [made.file] })) {
    try { await navigator.share({ files: [made.file] }); say(''); }
    catch (e) { say(e.name === 'AbortError' ? '' : 'Your recording is ready. Tap Save audio once more.'); }
    return;
  }
  const a = document.createElement('a'), url = a.href = URL.createObjectURL(made.file); a.download = made.file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000); say('Saved as a WAV file.');
};
if (self !== top) { // inside a preview frame, links to the site and downloads don't work
  for (const id of ['back', 'edit', 'takeAway']) $(id).hidden = true;
  $('takeAway').nextElementSibling.hidden = true;
}

addEventListener('keydown', e => { if (e.key === ' ' && !e.target.closest('button,select,input,a')) { e.preventDefault(); $('play').click(); } });
for (const ev of ['pointerup', 'click']) addEventListener(ev, () => desk && playing && desk.ctx.state !== 'running' && audio());
document.addEventListener('visibilitychange', () => document.hidden && stop());
}
