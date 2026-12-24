'use strict';
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- The rivers ----------
   gaps: for how many beats the drum stays silent, one number per fall. */
const RIVERS = [
  { name: 'Duck Pond', bpm: 96, gaps: [4, 4, 8, 8] },
  { name: 'Mill Stream', bpm: 108, gaps: [8, 8, 12, 12] },
  { name: 'Lazy River', bpm: 66, gaps: [4, 8, 8, 12] },
  { name: 'White Water', bpm: 144, gaps: [8, 16, 16, 24] },
  { name: 'Foggy Lake', bpm: 80, gaps: [8, 12, 16, 20] },
  { name: 'The Big Delta', bpm: 116, gaps: [16, 24, 32, 40] },
];
const LEAD = 8, BACK = 4; // beats of drumming before a fall and after it
const SPLASH = 'M12 2C15 8 20 12 20 16A8 8 0 0 1 4 16C4 12 9 8 12 2Z';

/* ---------- Sound ---------- */
const boom = BEAT.drum({ tones: [[125, 68, .03, 1, .15], [230, 165, .02, .45, .07], [410, 390, .01, .15, .03]], hiss: [['lp', 900, .7, .9, .012]], peak: .95 });
const rim = BEAT.drum({ tones: [[1250, 1200, 1, 1, .012], [2300, 2300, 1, .5, .008]], hiss: [['hp', 2000, .7, .5, .003]], peak: .5 });
const dip = BEAT.drum({ tones: [[320, 620, .03, .35, .03]], hiss: [['bp', 1500, .8, 1.2, .035]], attack: .003, peak: .42 });
const splash = BEAT.drum({ tones: [[180, 480, .08, .3, .07]], hiss: [['bp', 900, .6, 1, .16], ['hp', 3500, .7, .4, .1]], attack: .008, peak: .75 });
const quack = BEAT.drum({ tones: [[620, 430, .05, 1, .06], [1240, 860, .05, .8, .06], [1860, 1290, .05, .7, .05], [2480, 1720, .05, .4, .04]], hiss: [['bp', 1800, 2, .5, .04]], attack: .006, peak: .4 });

/* ---------- The picture: a world 900 wide, the boat in the middle ---------- */
const FUR = [['#f2a13c', '#cf7c1d'], ['#fff3df', '#dfcbad'], ['#5b5570', '#423d54'], ['#c9ced6', '#a1a8b3'], ['#e8743b', '#bf5320']];
function cat(i) { // sits in the boat facing right, to the drummer
  const [c, d] = FUR[i];
  return `<path d="M-19 34C-23 2 -10 -10 2 -10C16 -10 24 4 21 34Z" fill="${i % 2 ? '#fff' : '#ffc531'}"/><path d="M6 -10C18 -8 24 4 21 34H9C14 12 13 0 6 -10Z" fill="${i % 2 ? '#d7dde0' : '#dd9d15'}"/>
  <path d="M-17 -24L-18 -52L-1 -40ZM23 -26L26 -52L8 -40Z" fill="${d}"/><ellipse cx="4" cy="-24" rx="23" ry="19" fill="${c}"/><path d="M12 -42C32 -36 32 -10 10 -5.5C20 -16 20 -32 12 -42Z" fill="${d}"/>
  <g class="open"><circle cx="5" cy="-27" r="3.2" fill="#0b2b33"/><circle cx="19" cy="-27" r="3.2" fill="#0b2b33"/></g><path d="M10 -20h5l-2.5 3.5Z" fill="#e0607a"/><path d="M-19 -36C-10 -44 16 -45 27 -35L26 -30C14 -38 -8 -38 -19 -31Z" fill="#d92b2f"/><path d="M-18 -34l-13 -4l5 8l-5 7l14 -5Z" fill="#a81d25"/>`;
}
const DUCK = `<path d="M-30 6C-34 -24 -8 -30 8 -24L22 -32C24 -4 12 18 -8 18C-20 18 -28 14 -30 6Z" fill="#fff"/><path d="M22 -32C24 -4 12 18 -8 18C4 10 12 -6 8 -24Z" fill="#d9e4e6"/><circle cx="-18" cy="-40" r="19" fill="#fff"/><path d="M-12 -58A19 19 0 0 1 -10 -23C-2 -34 -2 -48 -12 -58Z" fill="#d9e4e6"/><path d="M-34 -42L-56 -37C-54 -30 -42 -28 -32 -32Z" fill="#ff8b1f"/><path d="M-56 -37C-54 -30 -42 -28 -32 -32L-33 -36Z" fill="#d96a0a"/><circle cx="-24" cy="-45" r="3.5" fill="#0b2b33"/><path d="M-35 -52C-26 -60 -8 -60 0 -49L-1 -44C-10 -53 -26 -53 -35 -46Z" fill="#d92b2f"/>`;
const wave = (y, a, len, fill) => { let d = `M-1200 ${y}`; for (let x = -1200; x < 1500; x += len) d += `q${len / 4} ${-a} ${len / 2} 0t${len / 2} 0`; return `<path d="${d}V900H-1200Z" fill="${fill}"/>`; };
const SEATS = [-128, -74, -20, 34, 88];
$('river').innerHTML = `
  <rect x="-1200" y="-900" width="2800" height="1160" fill="#ffd1a6"/><circle cx="120" cy="150" r="62" fill="#fff0cf"/>
  <g id="far"><path d="M-1400 262C-1250 150 -1130 170 -1040 232C-960 120 -820 96 -700 216C-600 150 -520 170 -420 236C-300 96 -190 60 -80 210C10 150 90 160 170 232C300 90 420 104 520 214C640 140 720 150 820 232C900 130 1040 110 1160 220C1240 160 1320 170 1500 262Z" fill="#f4a48d"/></g>
  <g id="mid">${Array.from({ length: 14 }, (_, i) => { const x = -1300 + i * 210, h = 50 + (i * 37) % 46; return `<g transform="translate(${x} 262)"><path d="M-70 4C-60 ${-h * .6} -20 ${-h} 20 ${-h * .8}C60 ${-h} 90 ${-h * .4} 100 4Z" fill="#c9617a"/>${i % 3 ? '' : `<path d="M-4 ${-h * .7}v-46M26 ${-h * .7}v-46" stroke="#7c2f4e" stroke-width="7"/><path d="M-30 ${-h * .7 - 40}q12 -2 18 -18h46q6 16 18 18Z" fill="#7c2f4e"/><path d="M-16 ${-h * .7 - 64}q8 -2 12 -12h30q4 10 12 12Z" fill="#7c2f4e"/>`}</g>`; }).join('')}</g>
  ${wave(258, 5, 120, '#3dbab2')}<g id="w1">${wave(300, 9, 180, '#1fa9a4')}</g>
  <g id="boat"><g id="duck"><g id="duckBody">${DUCK}<g id="wing"><path d="M0 -10C-14 -16 -30 -8 -38 2C-26 10 -8 8 4 2Z" fill="#fff"/><path d="M-36 0l-22 7" stroke="#8a4b1d" stroke-width="5" stroke-linecap="round"/></g></g></g>
    <g id="dive" hidden>${DUCK}</g>
    ${SEATS.map((x, i) => `<g class="cat" transform="translate(${x} 0)"><g class="lean">${cat(i)}</g></g>`).join('')}
    <g transform="translate(142 -4)"><path d="M-17 -4h34l-4 36h-26Z" fill="#d92b2f"/><path d="M4 -4h13l-4 36h-9Z" fill="#a81d25"/><ellipse id="skin" cy="-5" rx="18" ry="6" fill="#fff3df"/></g>
    <path d="M-206 14C-150 34 150 34 206 10C214 44 176 70 120 72H-130C-176 70 -210 48 -206 14Z" fill="#d92b2f"/><path d="M-196 46C-150 60 150 60 202 38C194 60 164 71 120 72H-130C-164 70 -186 60 -196 46Z" fill="#a81d25"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${-176 + i * 30} ${31 + 3 * Math.sin(i / 3.6)}a13 13 0 0 0 26 1Z" fill="#ffc531"/>`).join('')}
    <path d="M-200 26C-240 14 -252 -20 -232 -46C-236 -20 -222 -16 -218 -34C-206 -14 -196 -4 -190 20Z" fill="#ffc531"/><path d="M-200 26C-222 14 -230 0 -232 -46C-236 -20 -222 -16 -218 -34C-206 -14 -196 -4 -190 20Z" fill="#dd9d15"/>
    <path d="M176 20C206 22 204 -18 206 -40C208 -72 240 -84 262 -70C290 -70 308 -56 310 -42C304 -34 284 -32 268 -34C262 -26 252 -24 250 -12C248 24 222 50 190 50Z" fill="#d92b2f"/><path d="M190 50C222 50 248 24 250 -12C252 -24 262 -26 268 -34L254 -36C236 -30 236 -8 232 6C226 28 206 42 190 50Z" fill="#a81d25"/>
    <path d="M206 -40C192 -44 190 -60 198 -72C202 -62 210 -64 212 -78C220 -70 228 -78 232 -92C240 -84 248 -84 254 -94C258 -84 258 -76 254 -70C232 -76 212 -64 206 -40Z" fill="#ffc531"/><circle cx="256" cy="-56" r="9" fill="#fff"/><circle cx="259" cy="-56" r="5" fill="#0b2b33"/><path d="M272 -36l4 9l5 -9l4 8l5 -9" fill="#fff"/><circle cx="298" cy="-53" r="3" fill="#0b2b33"/><path d="M288 -34C296 -18 280 -14 284 0" fill="none" stroke="#ffc531" stroke-width="4" stroke-linecap="round"/>
    ${SEATS.map(x => `<g class="paddle" transform="translate(${x + 12} 14)"><g class="stroke"><path d="M0 -22L0 62" stroke="#8a4b1d" stroke-width="6" stroke-linecap="round"/><path d="M-8 54h16l3 36q-11 9 -22 0Z" fill="#fff3df"/><circle cy="-14" r="6.5" fill="#fff3df"/><circle cy="8" r="6.5" fill="#fff3df"/></g></g>`).join('')}
  </g>
  <g id="foam"></g><g id="w2">${wave(400, 10, 220, '#0f8f8e')}</g><g id="w3">${wave(478, 12, 300, '#0a6f75')}</g>`;
function frameView() { // on a phone the boat fills the width, on a wide screen it keeps its height
  const w = $('view').clientWidth, h = $('view').clientHeight, playing = document.body.classList.contains('playing');
  const k = Math.min(w / 590, h / (playing ? 340 : 520)), vw = w / k, vh = h / k;
  $('river').setAttribute('viewBox', `${35 - vw / 2} ${(playing ? 455 : 470) - vh} ${vw} ${vh}`);
}
const paddles = [...document.querySelectorAll('.stroke')], leans = [...document.querySelectorAll('.lean')];

/* ---------- What is remembered ---------- */
let saved = { best: {}, sea: 0 };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('drummer-overboard')) }; } catch {}
const keep = () => { try { localStorage.setItem('drummer-overboard', JSON.stringify(saved)); } catch {} };

/* ---------- The game ---------- */
let river = null, sea = false, falls = [], state = 'idle', run = 0, start = 0, gap = .6, taps = [], frame = 0, lastTap = -9, travel = 0, speed = 40, lastFrame = 0;
const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const later = (at, fn) => { const id = run, go = () => { if (id !== run) return; const w = at - BEAT.now(); if (w > .004) setTimeout(go, Math.min(200, w * 1000)); else fn(); }; go(); };
function buttons(a, b) { $('act').classList.toggle('off', !a); for (const [id, o] of [['main', a], ['second', b]]) { $(id).hidden = !o; if (o) { $(id).textContent = o[0]; $(id).onclick = o[1]; } } }
const grade = beats => { const b = Math.abs(beats); return b <= .15 ? 3 : b <= .3 ? 2 : b <= .5 ? 1 : 0; };
function marks() {
  const n = sea ? Math.min(12, falls.length) : river.gaps.length, from = sea ? falls.length - n : 0;
  $('marks').innerHTML = Array.from({ length: n }, (_, k) => falls[from + k]).map((f, k) => `<li class="${f?.done ? `g${f.points}` : ''}${f && !f.done && state === 'play' ? ' now' : ''}"></li>`).join('');
}
function launch(r, open = false) {
  BEAT.audio(); run++; river = r; sea = open; falls = []; taps = []; state = 'ready'; gap = 60 / r.bpm;
  document.body.classList.add('playing'); $('menu').hidden = true; $('game').hidden = false; $('leave').hidden = false; $('out').hidden = true; $('where').textContent = r.name;
  scrollTo(0, 0); frameView(); marks(); plot(); duckAt('drum');
  say(sea ? 'Every silence is longer than the last. More than half a beat off and you are lost at sea.' : 'Tap along with the drum, anywhere. When the duck falls in, keep going just the same.');
  buttons(['Start paddling', go]);
}
async function go() {
  const id = ++run; await BEAT.audio(); if (id !== run) return;
  BEAT.awake(true); buttons(); state = 'play'; taps = []; falls = []; plot(); start = BEAT.now() + .6;
  for (let i = 0; i < 4; i++) BEAT.play(rim, start + i * gap, .8);
  section(4); say('Tap with the drum.');
}
function section(beat) { // drum, fall, silence, drum again; the next one starts right on the following beat
  const n = falls.length, silent = sea ? 8 + n * 4 : river.gaps[n];
  const f = { from: beat, fall: beat + LEAD, back: beat + LEAD + silent, silent, done: false, points: 0 };
  falls.push(f); marks();
  for (let i = beat; i < f.fall; i++) BEAT.play(boom, start + i * gap, i % 4 ? .75 : 1);
  BEAT.play(quack, start + (f.fall - .45) * gap, .8); BEAT.play(splash, start + (f.fall - .45) * gap + Math.min(.3, gap * .4), .8);
  for (let i = 0; i < BACK; i++) BEAT.play(boom, start + (f.back + i) * gap, 1);
  later(start + (f.fall - .4) * gap, () => say(`Keep going! ${silent} beats without the drum.`));
  later(start + (f.back + .6) * gap, () => measure(f));
}
function measure(f) {
  /* The taps are followed one after another from the last beat everyone heard, so a drift of more than half a beat
     still counts as a drift. A gap of about two or three beats is a missed stroke. */
  let k = null, prev = null, strokes = 0; const line = [];
  for (const t of taps) {
    const at = (t - start) / gap;
    if (at < f.fall - 3.5) continue;
    if (at > f.back + .6) break;
    if (k === null) k = Math.round(at);
    else { const d = at - prev; if (d < .45) continue; k += Math.max(1, Math.round(d)); } // a double tap is ignored
    prev = at; if (k >= f.fall - 1 && k <= f.back) line.push({ k, off: at - k });
    if (k >= f.fall && k < f.back) strokes++;
  }
  f.line = line; f.strokes = strokes; f.done = true;
  const last = line.at(-1), enough = strokes >= f.silent * .7 && last && last.k >= f.back - 2;
  f.off = enough ? last.off : null;
  /* The very last tap can be corrected by ear once the drum is back, so the silent ones before it decide. */
  if (enough) { const quiet = line.filter(p => p.k < f.back).slice(-2); f.off = quiet.reduce((s, p) => s + p.off, 0) / quiet.length; }
  f.points = enough ? grade(f.off) : 0; plot(f); marks();
  const lost = f.points === 0, ms = enough ? Math.round(Math.abs(f.off) * gap * 1000) : 0, way = f.off < 0 ? 'early' : 'late';
  const text = !enough ? (strokes ? 'Some strokes were missing in the silence.' : 'The cats stopped paddling. Tap on every beat, also in the silence.')
    : f.points === 3 ? (ms < 25 ? 'Spot on. You and the drum are one.' : `Only ${ms} ms ${way}. Lovely.`)
    : f.points === 2 ? `${ms} ms ${way}, still together.` : f.points === 1 ? `${ms} ms ${way}. You ${f.off < 0 ? 'sped up' : 'slowed down'} a little.` : `You ${f.off < 0 ? 'sped up' : 'slowed down'} by more than half a beat.`;
  say(text);
  if (sea ? lost : falls.length === river.gaps.length) later(start + (f.back + BACK) * gap, () => finish(text));
  else section(f.back + BACK);
}
function finish(text) {
  run++; state = 'done'; BEAT.awake(false); marks();
  const offs = falls.filter(f => f.off !== null), again = ['Paddle again', () => launch(sea ? { ...river, bpm: SEA() } : river, sea)];
  if (sea) {
    const best = Math.max(0, ...falls.filter(f => f.points).map(f => f.silent)), record = best > saved.sea; if (record) { saved.sea = best; keep(); }
    BEAT.tune([[60, 0, .15], [55, .16, .3]]);
    say(best ? `Lost at sea. You held the beat through ${best} silent beats. ${record ? 'That is your best.' : `Your best is ${saved.sea}.`}` : `Lost at sea. ${text}`);
    buttons(again, ['All rivers', leave]); return;
  }
  const points = falls.reduce((s, f) => s + f.points, 0), max = falls.length * 3, drops = points >= max * .85 ? 3 : points >= max * .6 ? 2 : points >= max * .34 ? 1 : 0;
  const i = RIVERS.indexOf(river), next = RIVERS[i + 1]; if (drops > (saved.best[i] || 0)) { saved.best[i] = drops; keep(); }
  if (drops) BEAT.tune([[67, 0, .12], [72, .12, .12], [76, .24, .12], [79, .36, .4]]);
  const sum = offs.reduce((s, f) => s + Math.sign(f.off) * (Math.abs(f.off) > .1), 0);
  const habit = offs.length > 2 && Math.abs(sum) >= offs.length - 1 ? ` You tend to ${sum < 0 ? 'rush' : 'slow down'} when it goes quiet.` : '';
  say(`${['The boat ran aground.', 'You made it across.', 'A fine crossing.', 'A perfect crew.'][drops]} ${drops} of 3 splashes.${habit}`);
  drops > 1 && next ? buttons([`On to ${next.name}`, () => launch(next)], again) : buttons(again, ['All rivers', leave]);
}
function plot(f) { // the drift in the last silence, as the wake of the boat
  const X0 = 62, X1 = 350, mid = 46, y = off => mid + clamp(off, -.6, .6) * 62;
  let s = `<rect x="${X0}" y="${y(-.15)}" width="${X1 - X0}" height="${y(.15) - y(-.15)}" rx="9" fill="#ffffff26"/><path d="M${X0} ${mid}H${X1}" stroke="#ffffff66" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><g fill="#fff"><text x="0" y="16">Early</text><text x="0" y="50.5">On time</text><text x="0" y="85">Late</text></g>`;
  if (f?.line.length) {
    const x = k => X0 + 8 + (X1 - X0 - 16) * (k - f.fall + 1) / (f.silent + 1), pts = f.line.map(p => `${x(p.k).toFixed(1)} ${y(p.off).toFixed(1)}`);
    s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#ffc531" stroke-width="3" stroke-linejoin="round"/>` + f.line.map(p => `<circle cx="${x(p.k)}" cy="${y(p.off)}" r="${f.silent > 24 ? 3 : 4.5}" fill="#ffc531"/>`).join('');
  }
  $('wake').innerHTML = s;
}
function tap(e) {
  if (state !== 'play' && state !== 'ready' && state !== 'done') return;
  BEAT.audio(); BEAT.play(dip); lastTap = performance.now() / 1000; speed = Math.min(200, speed + 38);
  if (state === 'play') taps.push(BEAT.tapped(e));
  navigator.vibrate?.(8);
  if (!calm.matches) SEATS.forEach((x, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'path'); c.setAttribute('d', SPLASH); c.setAttribute('fill', '#dff7f3');
    drops.push({ c, x: x - 6 + (i % 2) * 8, y: 370, vx: -30 - 40 * Math.random(), vy: -130 - 60 * Math.random(), t: 0 }); $('foam').append(c);
  });
}
let drops = [];

/* ---------- Moving pictures ---------- */
let duck = 'drum';
function duckAt(where) { duck = where; $('dive').toggleAttribute('hidden', where === 'drum'); $('duckBody').toggleAttribute('hidden', where !== 'drum'); }
function draw(ms) {
  frame = requestAnimationFrame(draw);
  const dt = clamp((ms - lastFrame) / 1000, 0, .05), t = ms / 1000; lastFrame = ms;
  const playing = document.body.classList.contains('playing');
  let beat = null, f = null;
  if (state === 'play') { beat = (BEAT.heard() - start) / gap; f = falls.findLast(x => beat >= x.from - 4) || falls[0]; }
  speed += ((state === 'play' ? 60 : playing ? 24 : 90) - speed) * Math.min(1, dt * 1.6);
  if (!calm.matches) travel += speed * dt;
  $('far').setAttribute('transform', `translate(${-(travel * .05) % 500} 0)`); $('mid').setAttribute('transform', `translate(${-(travel * .3) % 630} 0)`);
  $('w1').setAttribute('transform', `translate(${-(travel * .7) % 180} 0)`); $('w2').setAttribute('transform', `translate(${-(travel * 1.1) % 220} 0)`); $('w3').setAttribute('transform', `translate(${-(travel * 1.6) % 300} 0)`);
  // Paddles only follow the taps, so the picture never gives the beat away. On the start page they paddle by themselves.
  const since = playing ? t - lastTap : (t % .75), p = since < .5 ? Math.sin(Math.PI * Math.min(1, since / .5)) : 0, pull = since < .12 ? since / .12 : Math.max(0, 1 - (since - .12) / .38);
  for (const s of paddles) s.setAttribute('transform', `rotate(${(-26 + 58 * pull).toFixed(1)}) translate(0 ${(-14 + 18 * p).toFixed(1)})`);
  leans.forEach((l, i) => l.setAttribute('transform', `rotate(${(9 - 14 * pull).toFixed(1)} 0 30)`));
  $('boat').setAttribute('transform', `translate(0 ${(300 + (calm.matches ? 0 : 3 * Math.sin(t * 1.7) - 3 * p)).toFixed(1)}) rotate(${calm.matches ? 0 : (.8 * Math.sin(t * 1.1)).toFixed(2)})`);
  // The duck
  let hit = 0;
  if (!playing) { const k = t % .75; hit = Math.max(0, 1 - k / .2); }
  if (beat !== null && f) {
    const falling = beat >= f.fall - .45 && beat < f.back - .45, was = duck;
    if (falling && was === 'drum') duckAt('water'); if (!falling && was === 'water') duckAt('drum');
    if (!falling && beat >= f.from) { const k = (beat % 1) * gap; hit = Math.max(0, 1 - k / .18); }
    if (falling) { // a somersault into the water, then bobbing behind the boat; it climbs back just before the drum returns
      const s = (beat - f.fall + .45) * gap;
      let x = 282, y = 84 + 4 * Math.sin(t * 2.3), turn = 6 * Math.sin(t * 1.9);
      if (s < .5) { const u = s / .5; x = 178 + 104 * u; y = -40 + 124 * u * u - 130 * u * (1 - u); turn = calm.matches ? 0 : -360 * u; }
      $('dive').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`);
    }
  } else if (duck !== 'drum') duckAt('drum');
  $('duck').setAttribute('transform', 'translate(182 -6)');
  $('wing').setAttribute('transform', `rotate(${(28 - 34 * hit).toFixed(1)} 4 -4)`); $('skin').setAttribute('fill', hit > .5 ? '#ffe59b' : '#fff3df');
  drops = drops.filter(d => { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 620 * dt; if (d.y > 400) { d.c.remove(); return false; } d.c.setAttribute('transform', `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) scale(.7)`); return true; });
}

/* ---------- Menu and controls ---------- */
const SEA = () => 76 + Math.round(Math.random() * 14) * 4;
function menu() {
  const next = RIVERS.findIndex((_, i) => (saved.best[i] || 0) < 2);
  $('rivers').innerHTML = RIVERS.map((r, i) => { const b = saved.best[i] || 0;
    return `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><h2>${r.name}</h2><span>Speed ${r.bpm}, silent for ${r.gaps[0]} to ${r.gaps.at(-1)} beats</span><span class="got" role="img" aria-label="${b} of 3">${[0, 1, 2].map(k => `<svg viewBox="0 0 24 26" class="${k < b ? 'on' : ''}"><path d="${SPLASH}"/></svg>`).join('')}</span></button></li>`; }).join('')
    + `<li><button data-i="sea" class="sea"><h2>The Open Sea</h2><span>${saved.sea ? `Your best: ${saved.sea} silent beats` : 'The silence grows until you lose the beat'}</span></button></li>`;
}
function leave() {
  run++; BEAT.hush(); BEAT.awake(false); state = 'idle'; duckAt('drum'); document.body.classList.remove('playing');
  $('menu').hidden = false; $('game').hidden = true; $('leave').hidden = true; $('out').hidden = self !== top; $('where').textContent = ''; menu(); frameView();
}
$('rivers').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i) i === 'sea' ? launch({ name: 'The Open Sea', bpm: SEA() }, true) : launch(RIVERS[i]); };
$('leave').onclick = leave; $('timingOpen').onclick = BEAT.check;
$('view').addEventListener('pointerdown', e => { if (e.button <= 0 && document.body.classList.contains('playing')) { e.preventDefault(); tap(e); } });
$('game').addEventListener('pointerdown', e => { if (e.button <= 0 && state === 'play') tap(e); }); // below the river counts too
$('view').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || state !== 'play' || e.key === 'Tab' || e.key === 'Escape') return;
  e.preventDefault(); tap(e);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') { run++; BEAT.hush(); state = 'ready'; falls = []; marks(); say('The boat waited for you.'); buttons(['Start paddling', go]); }
});
if (self !== top) $('out').hidden = true;
const ro = new ResizeObserver(frameView); ro.observe($('view'));
menu(); frameView(); frame = requestAnimationFrame(draw);
}
