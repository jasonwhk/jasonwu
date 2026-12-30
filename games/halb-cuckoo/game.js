/* Halb Cuckoo. Progress: localStorage halbcuckoo.v1 { stars: {level: 1-3}, ears: {level: 1} (done by ear), best, listen, mute } */
const St = store('halbcuckoo.v1', { stars: {}, ears: {}, best: 0, listen: false, mute: false }), S = St.s;
$('#scene').innerHTML = Art.scene(); { const fit = () => $('#bg').setAttribute('viewBox', innerWidth > innerHeight ? '-500 20 1400 780' : '0 0 400 800'); fit(); addEventListener('resize', fit); } $('#stage').innerHTML = Art.clock(); $('#back').innerHTML = ic('back'); muteBtn(St);
const G = { t: 180, shown: 180, q: null, n: 0, slips: 0, busy: true, run: 0, cone: 0 }, svg = $('#clock'), m12 = t => ((t % 720) + 720) % 720;
const cap = s => s[0].toUpperCase() + s.slice(1), short = t => `${Math.floor(m12(t) / 60) || 12}:${String(m12(t) % 60).padStart(2, '0')}`;

/* hands: G.t is where they should be, G.shown follows smoothly the short way round */
let last = 0, swing = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; let d = G.t - G.shown; d = ((d + 360) % 720 + 720) % 720 - 360; G.shown = Math.abs(d) < .3 || calm ? G.t : m12(G.shown + d * Math.min(1, dt * 16));
  $('#mh').setAttribute('transform', `rotate(${G.shown % 60 * 6} 180 238)`); $('#hh').setAttribute('transform', `rotate(${G.shown / 2} 180 238)`);
  swing += dt; if (!calm) $('#pend').setAttribute('transform', `rotate(${Math.sin(swing * 3.4) * 7} 180 330)`);
  if (G.race && !G.busy && !document.hidden) { G.left -= dt; if (G.left <= 0) { G.left = 0; over(); } }
  const want = G.race ? 1 - G.left / 60 : 1 - G.n / (G.total || 8); G.cone += (want - G.cone) * Math.min(1, dt * 5); $('#c1').setAttribute('transform', `translate(0 ${352 + G.cone * 78})`); $('#c2').setAttribute('transform', `translate(0 ${430 - G.cone * 78})`);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const pos = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x - 180, p.y - 238]; }, ang = ([x, y]) => (Math.atan2(x, -y) / Math.PI * 180 + 360) % 360, gap = (a, b) => Math.abs((a - b + 540) % 360 - 180);
let hold = null;
$('#dial').addEventListener('pointerdown', e => { if (G.busy || !G.q?.hands) return; const p = pos(e), a = ang(p), r = Math.hypot(...p), h = gap(a, G.t / 2), m = gap(a, G.t % 60 * 6); hold = r < 66 && h < m ? 'h' : 'm'; if (hold === 'm' && m > 25 && h < 18 && r < 80) hold = 'h'; try { svg.setPointerCapture(e.pointerId); } catch { } turn(a); });
svg.addEventListener('pointermove', e => { if (hold) turn(ang(pos(e))); });
for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { hold = null; });
function turn(a) {
  const old = G.t; if (hold === 'h') { const m = G.t % 60; G.t = m12(Math.round((a * 2 - m) / 60) * 60 + m); } else { const m = Math.round(a / 30) * 5 % 60, was = G.t % 60; let h = Math.floor(G.t / 60); if (was >= 40 && m <= 15) h++; if (was <= 15 && m >= 40) h--; G.t = m12(h * 60 + m); }
  if (G.t !== old) Snd.tone(1500, 900, .025, .035, 'square');
}
addEventListener('keydown', e => { if (!$('#home').hidden || !$('#sheet').hidden || G.busy || !G.q?.hands || e.target.closest?.('button')) return; const d = { ArrowRight: 5, ArrowLeft: -5, ArrowUp: 60, ArrowDown: -60 }[e.key]; if (d) { G.t = m12(G.t + d); e.preventDefault(); } else if (e.key === 'Enter') answer(G.t); });

/* the bird */
const beak = on => { $('#bird .open').toggleAttribute('hidden', !on); $('#bird .shut').toggleAttribute('hidden', on); };
const out = on => { $('#bird').style.transform = on ? 'translate(180px,106px) scale(1.12)' : 'translate(180px,196px) scale(.7)'; $('#doors').style.opacity = on ? 0 : 1; };
$('#bird').onclick = () => hear();
async function talk(clips) { const run = G.run; out(true); beak(true); const flap = setInterval(() => beak(Math.random() < .6), 130); for (const c of [clips].flat()) { if (run !== G.run) break; if (!await Snd.say(c, 1.06)) await wait(300); } clearInterval(flap); beak(false); }
const cuckoo = () => { Snd.tone(784, 780, .2, .12, 'sine'); Snd.tone(622, 618, .34, .12, 'sine', .26); };
const hear = () => { if (G.q && !(G.q.o && !G.q.done && G.q.kind === 'words')) talk(G.q.clips); };

/* questions: { kind, hands or o (choices), ans, de (what is said), en, clips } */
const tag = t => 't' + m12(t);
function make(kind, lv) {
  const m = pick(lv.mins.length ? lv.mins : [0]), t = Math.random() * 12 | 0, base = t * 60 + m;
  if (kind === 'set') return { kind, hands: 1, ans: base, de: `Es ist ${say(base)}.`, en: 'Set the clock', clips: tag(base) };
  if (kind === 'south') return { kind, hands: 1, ans: base, de: `Es ist ${say(base, 'south')}.`, en: 'Set the clock', clips: m % 30 === 15 ? 's' + base : tag(base) };
  if (kind === 'rail') { const r = pick(RAIL); return { kind, hands: 1, ans: m12(r), r, de: `Der Zug fährt um ${official(r)}.`, en: 'Set the clock to when the train leaves', clips: 'r' + r }; }
  if (kind === 'later' || kind === 'earlier') { const [k, de, en] = pick(kind === 'later' ? LATER : EARLIER), g = +pick(Object.keys(GAPS)); return { kind, hands: 1, base, ans: m12(base + (kind === 'later' ? g : -g)), de: `Es ist ${say(base)}. ${de.replace('{}', GAPS[g])}`, en: en.replace('{} minutes', S.listen ? 'some minutes' : g + ' minutes'), clips: [tag(base), k + g] }; }
  if (kind === 'digits') { const d = pick(DAY), o = [d]; for (const x of mix([(d + 720) % 1440, (d + 720) % 1440, d % 60 === 30 ? (d + 60) % 1440 : (d + 1380) % 1440, (d + 780) % 1440, (d + 660) % 1440])) if (!o.includes(x) && o.length < 4) o.push(x); if (!o.includes((d + 720) % 1440)) o[1] = (d + 720) % 1440; return { kind, o: mix(o).map(x => [digits(x), x]), ans: d, de: `Es ist ${say(d % 720)} ${partOf(d)}.`, en: 'Which one is it?', clips: 'd' + d }; }
  const o = [base]; for (const x of [base % 60 === 30 ? base + 60 : 60 * t + (60 - m) % 60, base % 60 === 30 ? base - 60 : base + 60, base - 60, ...mix([base + 30, base + 5, base - 5, base + 120]).map(x => m % 15 === 0 && lv.id !== 'c12' && lv.id !== 'c6' ? Math.round(x / 15) * 15 : x)].map(m12)) if (o.length < 4 && !o.includes(x)) o.push(x);
  return { kind: 'words', o: mix(o).map(x => [cap(say(x)), x]), ans: base, de: `Es ist ${say(base)}.`, en: 'What time is it?', clips: tag(base) };
}
function ask() {
  const lv = G.lv; let q, i = 0; do q = make(G.race ? pick(lv.how) : lv.how[(G.n + G.off) % lv.how.length], lv); while ((G.seen.includes(q.de) || (q.hands && q.ans === G.t)) && i++ < 40);
  G.seen.push(q.de); G.q = q; q.miss = 0; if (q.kind === 'words') G.t = q.ans; show(); G.busy = false; $('#clock').classList.remove('shake'); if (q.kind !== 'words') talk(q.clips); else out(false);
}
function show(note) {
  const q = G.q, hid = S.listen && !Snd.mute && !q.done && !q.peek && q.kind !== 'words';
  $('#ask').innerHTML = `<div id="say">${q.kind === 'words' && !q.done ? '' : `<button class="sq" id="hear" aria-label="Hear it again">${ic('say')}</button>`}<p>${q.kind === 'words' && !q.done ? q.en : hid ? 'Listen …' : `<span lang="de">${esc(q.de)}</span>`}<small id="note">${note ? rich(note) : q.kind === 'words' && !q.done ? 'Pick the right words.' : esc(q.en)}</small></p>${hid ? `<button class="sq" id="peek" aria-label="Show the words">${ic('eye')}</button>` : ''}</div>`
    + (q.o ? `<div class="opts${q.kind === 'digits' ? ' dig' : ''}">${q.o.map(([w, v]) => `<button lang="de" data-v="${v}" class="${q.done && v === q.ans ? 'yes' : q.no?.includes(v) ? 'no' : ''}">${w}</button>`).join('')}</div>` : `<button class="go" id="ok">${q.done ? short(q.ans) : 'That’s the time'}</button>`);
  const h = $('#hear'); if (h) h.onclick = hear; if ($('#peek')) $('#peek').onclick = () => { q.peek = 1; G.peeked = 1; show(); }; if ($('#ok')) $('#ok').onclick = () => answer(G.t); $$('.opts button').forEach(b => b.onclick = () => answer(+b.dataset.v));
}
/* say what went wrong, in terms of what they set */
function why(q, v) {
  const m = q.ans % 60, d = m12(v - q.ans);
  if (q.kind === 'digits') return Math.abs(v - q.ans) === 720 ? `Right clock, wrong half of the day. _${partOf(q.ans)}_ is ${{ nachts: 'at night', morgens: 'in the morning', vormittags: 'late in the morning', nachmittags: 'in the afternoon', abends: 'in the evening' }[partOf(q.ans)]}.` : q.ans % 60 === 30 ? '_halb_ looks ahead to the next hour.' : `That one would be _${say(v % 720)} ${partOf(v)}_.`;
  if (q.base !== undefined) { if (v === q.base) return `That’s the time now. Move on from it: ${q.kind === 'later' ? '_in_ looks ahead' : '_vor_ goes back'}.`; if (m12(q.base * 2 - q.ans) === v) return q.kind === 'later' ? '_in_ looks ahead, not back.' : '_vor zehn Minuten_ is ten minutes ago, so go back.'; return `You set _${say(v)}_. It starts from _${say(q.base)}_, which is ${short(q.base)}.`; }
  if (q.kind === 'rail') return q.r >= 780 && d % 60 === 0 ? `Take twelve away: ${Math.floor(q.r / 60)} o’clock is ${Math.floor(q.r / 60) - 12}.` : `You set ${short(v)}. Hours first, then _Uhr_, then minutes.`;
  if (m === 30 && d === 60) return 'The famous trap. _halb_ is half way **to** the hour, so it’s earlier.'; if ((m === 25 || m === 35) && d === 60) return 'Close. _halb_ looks ahead, so the hour is one earlier.';
  if ([25, 35].includes(m) && v % 60 === 60 - m && Math.floor(v / 60) === Math.floor(q.ans / 60)) return '_vor_ is before, _nach_ is after.'; if (q.kind === 'south') return `Count towards the next hour: _viertel_ is one quarter of the way, _drei viertel_ is three.`;
  if (m && m12(-v) % 60 === m) return '_vor_ is before the hour, _nach_ is after it.'; return q.kind === 'words' ? `_${cap(say(v))}_ would be ${short(v)}.` : `You set _${say(v)}_. Listen again.`;
}
async function answer(v) {
  const q = G.q, run = G.run; if (G.busy) return;
  if (v === q.ans) { G.busy = true; G.t = m12(q.ans); q.done = 1; G.n++; if (G.race) { if (!q.miss) G.score++; G.left = Math.min(60, G.left + (q.miss ? 2 : 7)); title(); } cuckoo(); $('#clock').classList.add('jump'); show(q.kind === 'digits' ? `${digits(q.ans)}` : `${short(q.r ?? q.ans)}. ${q.miss ? 'There it is.' : pick(['Genau!', 'Richtig!', 'Stimmt!', 'Perfekt!'])}`); await wait(560); if (run !== G.run) return; $('#clock').classList.remove('jump'); await Promise.all([q.kind === 'words' ? talk(q.clips) : 0, wait(G.race ? 350 : 900)]); if (run !== G.run) return; out(false); await wait(200); if (run !== G.run) return; return G.race || G.n < G.total ? ask() : end(); }
  q.miss++; G.slips++; Snd.bad(); (q.no ||= []).push(v); $('#clock').classList.remove('shake'); void svg.getBoundingClientRect(); $('#clock').classList.add('shake'); if (G.race) G.left = Math.max(.1, G.left - 4);
  if (q.miss < 2 || q.o) return show(why(q, v)); G.busy = true; G.t = q.ans; q.done = 1; G.n++; show(`It’s ${short(q.ans)}. ${why(q, v)}`); $('#ok').textContent = 'Next'; $('#ok').onclick = () => { if (run !== G.run) return; out(false); G.race || G.n < G.total ? ask() : end(); };
}
const title = () => { $('#name').textContent = G.race ? `${G.score} right` : G.lv.name; };
const RACE = { id: 'race', mins: [0, 15, 30, 45, 5, 10, 20, 25, 35, 40, 50, 55], how: ['set', 'set', 'words', 'rail', 'digits', 'later'] };
function play(lv) { G.run++; Object.assign(G, { lv, race: lv === RACE, left: 60, score: 0, n: 0, total: lv.n || 8, off: 0, slips: 0, peeked: 0, seen: [] }); $('#home').hidden = $('#sheet').hidden = true; $('#app').style.visibility = ''; title(); if (lv.how.includes('set') || lv.how.includes('later')) G.t = pick([60, 300, 480, 600]); ask(); }
function sheet(h) { $('#sheet').hidden = false; $('#sheet>div').innerHTML = h; }
const EARS = () => `<div class="seg"><button aria-pressed="${!S.listen}" data-e="">${ic('eye')}Read and hear</button><button aria-pressed="${S.listen}" data-e="1">${ic('ear')}Only hear</button></div>`;
const wireEars = () => $$('.seg button').forEach(b => b.onclick = () => { S.listen = !!b.dataset.e; St.keep(); $$('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
function teach(i) {
  G.run++; const lv = LEVELS[i], [de, t, why] = lv.teach; G.busy = true; G.q = null; G.race = false; G.n = 0; G.total = 8; G.t = m12(t); $('#home').hidden = true; $('#app').style.visibility = ''; $('#name').textContent = lv.name; $('#ask').innerHTML = '<div style="height:150px"></div>';
  sheet(`<h2 lang="de">${esc(lv.de)}</h2><p class="big" lang="de">„${esc(de)}“</p><p>${rich(why)}</p>${EARS()}<div class="row"><button id="no">Back</button><button class="go" id="yes">Start</button></div>`); $('#sheet').style.background = 'none'; wireEars(); $('#no').onclick = home; $('#yes').onclick = () => { $('#sheet').style.background = ''; play(lv); };
  const c = { c1: 't180', c2: 't210', c3: 't195', c4: 't230', c5: 't205', c6: 't215', c7: 'r930', c8: 'd1200', c9: ['t210', 'bus10'], c10: ['t210', 'zug10'], c11: 's225', c12: 't0' }[lv.id]; talk(c);
}
function end() {
  const i = LEVELS.indexOf(G.lv), n = G.slips === 0 ? 3 : G.slips < 4 ? 2 : 1, id = G.lv.id; S.stars[id] = Math.max(S.stars[id] || 0, n); const ear = S.listen && !Snd.mute && !G.peeked && !G.lv.how.every(h => h === 'words'); if (ear) S.ears[id] = 1; St.keep(); Snd.win(); G.busy = true; out(true); const nx = LEVELS[i + 1];
  sheet(`${starRow(n, 1)}<h2>${['The cuckoo has a headache', 'Ganz gut!', 'On the dot!'][n - 1]}</h2><p>${G.slips ? `${G.slips} ${G.slips === 1 ? 'slip' : 'slips'} in ${G.total} times.` : `${G.total} times, no slips.`} ${ear ? 'And all by ear.' : S.listen ? '' : 'Next time, try it with only your ears.'}</p>${nx ? '' : '<p>That was the last level. You can now be late in perfect German.</p>'}<div class="row"><button id="h">All levels</button><button id="a">Again</button></div>${nx ? `<div class="row"><button class="go" id="x">Next: ${nx.name}</button></div>` : ''}`);
  $('#h').onclick = home; $('#a').onclick = () => play(G.lv); if (nx) $('#x').onclick = () => teach(i + 1);
}
function over() { G.busy = true; G.run++; const b = S.best; S.best = Math.max(b, G.score); St.keep(); Snd.win(); sheet(`<h2>${G.score} right</h2><p>The pine cones have reached the floor. ${G.score > b && b ? `That beats your best of ${b}.` : G.score > b ? 'That’s your first best.' : `Your best is ${b}.`}</p>${G.q ? `<p>The last one was <i lang="de">${esc(G.q.de)}</i></p>` : ''}<div class="row"><button id="h">All levels</button><button class="go" id="a">Again</button></div>`); $('#h').onclick = home; $('#a').onclick = () => play(RACE); }
function home() {
  G.run++; G.busy = true; G.race = false; Snd.hush(); $('#sheet').hidden = true; $('#sheet').style.background = ''; $('#home').hidden = false; $('#app').style.visibility = 'hidden'; const nx = LEVELS.findIndex(l => !S.stars[l.id]);
  $('#home .wrap').innerHTML = `<div class="hero"><div><h1 style="margin-top:0">Halb<br>Cuckoo</h1></div><svg viewBox="-60 -62 120 112" aria-hidden="true"><path d="M-52 50V4L0-54 52 4V50z" fill="#4d230d"/><path d="M-38 50V8L0-34 38 8V50z" fill="#2a130c"/><g transform="translate(0 12) scale(1.02)">${Art.bird(true)}</g></svg></div><p style="font-size:18px;margin:14px 0 18px">The bird says <b lang="de">halb vier</b>. That’s 3:30, not 4:30. Turn the hands before it loses its temper.</p>
<div class="lv">${LEVELS.map((l, i) => `<button data-i="${i}" class="${i === nx ? 'next' : ''}"><b>${l.name}</b><small lang="de">${l.de}</small>${S.stars[l.id] ? `<span style="display:flex;gap:6px;align-items:center">${starRow(S.stars[l.id])}${S.ears[l.id] ? `<span role="img" aria-label="Done by ear" style="width:20px">${ic('ear')}</span>` : ''}</span>` : ''}</button>`).join('')}<button class="go" id="race">Race the pine cones<small>${S.best ? `Best: ${S.best} right` : 'Every kind of time, until the weights touch the floor'}</small></button></div>`;
  $$('.lv [data-i]').forEach(b => b.onclick = () => teach(+b.dataset.i)); $('#race').onclick = () => play(RACE);
}
$('#back').onclick = home; home();
