'use strict';
{
const $ = id => document.getElementById(id);

/* ---------- The doors ----------
   Knocks are written in sixteenths, four to a beat: x is the wood, o the brass knocker, b the bell, a dot is silence.
   Each visit picks four knocks from the list, the first ones being the easiest. */
const DOORS = [
  { name: 'Mouse', about: 'Four slow beats', bpm: 88, wall: '#c2566a', paint: '#2f8fa8', dark: '#1f6a80', pads: 1, knocks: ['x...x...x...x...', 'x...x.......x...', 'x...x...x.......', 'x.......x...x...', '....x...x...x...', 'x...........x...'] },
  { name: 'Rabbit', about: 'Quick pairs', bpm: 88, wall: '#d98341', paint: '#7a2f6b', dark: '#571d4c', pads: 1, knocks: ['x...x...x.x.x...', 'x.x.x...x...x...', 'x...x.x.x.......', 'x.x.x.x.x.......', 'x.x.....x.x.x...', 'x...x.x.x.x.x...'] },
  { name: 'Cat', about: 'Wood and knocker', bpm: 90, wall: '#3f7f7a', paint: '#e2604a', dark: '#b34331', pads: 2, knocks: ['x...o...x...o...', 'x...o...x.x.o...', 'x.x.o...x...o...', 'x...o.o.x...o...', 'x...x...o.o.o...', 'o...x.x.o...x...'] },
  { name: 'Frog', about: 'Knocks between the beats', bpm: 90, wall: '#5a4a9c', paint: '#e8b53a', dark: '#bd8b1d', pads: 2, knocks: ['x...o.x...x.o...', 'x..x..x.o...o...', 'x.x.o.x...x.o...', 'x...o..x..x.o...', 'x.o...x.x...o...', '..x...x...x.o...'] },
  { name: 'Bear', about: 'Fast rolls', bpm: 84, wall: '#8c5a3c', paint: '#3d9464', dark: '#286b46', pads: 2, knocks: ['x...xxxxo.......', 'xx..o...xx..o...', 'x..xo...x..xo...', 'xxx.o...xxx.o...', 'x...o.xxx...o...', 'xxxxo...x.x.o...'] },
  { name: 'Robot', about: 'The bell joins in', bpm: 92, wall: '#3c6fb0', paint: '#d9d3c4', dark: '#a8a08c', pads: 3, knocks: ['x...o...x...b...', 'x.x.o...x.x.b...', 'x...b...o.o.x...', 'b...x.x.o...b...', 'x..x..o.x...b...', 'x.o.b...x.o.b...'] },
  { name: 'Ghost', about: 'Two bars to remember', bpm: 100, wall: '#59636e', paint: '#33284f', dark: '#211837', pads: 3, knocks: ['x...o...x.x.o...x...o...x...b...', 'x...x...x.x.x...o...o...b.......', 'x.x.o.......o...x.x.o.......b...', 'x..x..x...o.o...x..x..x...b.....', 'x...o.x...x.o...x...o.x...b.b...', 'x...x.x.o...x...x...x.x.b.......'] },
  { name: 'Fox', about: 'Tricky ones from everywhere', bpm: 104, wall: '#b23a48', paint: '#1f2f5c', dark: '#131f40', pads: 3, knocks: ['x...x.x.x...x.......o...b.......', 'x..x..x...o.o...x..x..x...o.o...', 'x...o..x.x..o...x...o..x.x..b...', 'x.xxo.x.x.xxo...x.xxo.x.b...b...', 'x.x.xx.x.x.xx.x.o.o.oo.ob.......', 'x..xo..x..x.o...x..xo..xb.......'] },
];
const NEED = 4, PAD = { x: 0, o: 1, b: 2 };
const parse = k => [...k].flatMap((c, at) => c === '.' ? [] : [{ at, pad: PAD[c] }]);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffled = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

/* ---------- Sound ---------- */
const SOUND = [
  BEAT.drum({ tones: [[190, 118, .012, 1, .05], [330, 270, .01, .5, .025], [640, 610, .01, .22, .012]], hiss: [['lp', 1500, .7, 1, .006]], peak: .95 }),
  BEAT.drum({ tones: [[980, 960, .01, 1, .03], [2310, 2300, 1, .6, .045], [3870, 3860, 1, .3, .03], [420, 380, .01, .6, .02]], hiss: [['hp', 2500, .7, .6, .004]], peak: .6 }),
  BEAT.drum({ tones: [[1568, 1568, 1, 1, .3], [3920, 3920, 1, .35, .16], [6272, 6272, 1, .16, .08], [2093, 2093, 1, .3, .22]], hiss: [['hp', 4000, .7, .3, .003]], peak: .45 }),
];
const slide = BEAT.drum({ tones: [[240, 330, .05, .4, .05], [1900, 1700, .02, .3, .02]], hiss: [['bp', 1300, 1, 1.4, .05]], attack: .02, peak: .5 });

/* ---------- Who lives here ---------- */
const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#27102f"/><circle cx="${x + r * .35}" cy="${y - r * .4}" r="${r * .32}" fill="#fff"/>`;
const smile = (y, w = 12) => `<path d="M${-w} ${y}q${w} ${w * 1.1} ${w * 2} 0" fill="none" stroke="#27102f" stroke-width="3.5" stroke-linecap="round"/>`;
const HAT = '<path d="M-22 -58L4 -108L24 -56Z" fill="#ffd76a"/><path d="M4 -108L24 -56L8 -57Z" fill="#e3a92f"/><circle cx="4" cy="-108" r="8" fill="#ff6f7d"/>';
const body = (c, d) => `<g transform="translate(0 -22)"><path d="M-52 180C-60 70 -40 46 0 46C40 46 60 70 52 180Z" fill="${c}"/><path d="M14 47C44 50 58 76 52 180H26C34 100 32 64 14 47Z" fill="${d}"/></g>`;
const head = (c, d, rx = 46, ry = 42) => `<ellipse rx="${rx}" ry="${ry}" cy="-10" fill="${c}"/><path d="M${rx * .3} ${-10 - ry * .95}A${rx} ${ry} 0 0 1 ${rx * .3} ${-10 + ry * .95}C${rx * .8} 8 ${rx * .8} -28 ${rx * .3} ${-10 - ry * .95}Z" fill="${d}"/>`;
const WHO = {
  Mouse: () => body('#b9b2c4', '#968da6') + '<circle cx="-40" cy="-48" r="27" fill="#b9b2c4"/><circle cx="-40" cy="-48" r="16" fill="#f4a9b8"/><circle cx="40" cy="-48" r="27" fill="#968da6"/><circle cx="40" cy="-48" r="16" fill="#f4a9b8"/>' + head('#b9b2c4', '#968da6') + eye(-17, -16) + eye(17, -16) + '<ellipse cy="2" rx="7" ry="5" fill="#ff6f7d"/><path d="M-16 6L-50 0M-16 10L-48 14M16 6L50 0M16 10L48 14" stroke="#27102f" stroke-width="2"/>' + smile(10, 9) + HAT,
  Rabbit: () => '<ellipse cx="-20" cy="-78" rx="13" ry="42" fill="#fff4e4"/><ellipse cx="-20" cy="-76" rx="6" ry="31" fill="#f7b3bd"/><ellipse cx="24" cy="-76" rx="13" ry="42" fill="#e4d3bd" transform="rotate(14 24 -50)"/>' + body('#fff4e4', '#e4d3bd') + head('#fff4e4', '#e4d3bd') + eye(-17, -16) + eye(17, -16) + '<path d="M-6 -2h12l-6 7Z" fill="#f2788b"/><path d="M-6 12h12v10h-12Z" fill="#fff" stroke="#27102f" stroke-width="2"/>' + smile(9, 9) + '<path d="M-28 58l28 12l28-12v26l-28-12l-28 12Z" fill="#ff6f7d"/>',
  Cat: () => body('#4a4458', '#352f42') + '<path d="M-44 -28L-42 -72L-10 -46ZM44 -28L42 -72L10 -46Z" fill="#4a4458"/><path d="M-37 -40L-37 -60L-22 -48ZM37 -40L37 -60L22 -48Z" fill="#f4a9b8"/>' + head('#4a4458', '#352f42') + '<ellipse cx="-18" cy="-15" rx="11" ry="12" fill="#ffd76a"/><ellipse cx="18" cy="-15" rx="11" ry="12" fill="#ffd76a"/><ellipse cx="-18" cy="-15" rx="3.5" ry="10" fill="#27102f"/><ellipse cx="18" cy="-15" rx="3.5" ry="10" fill="#27102f"/><path d="M-5 0h10l-5 6Z" fill="#f2788b"/><path d="M0 5q-6 10-13 3M0 5q6 10 13 3" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' + HAT,
  Frog: () => body('#55b86a', '#3a9450') + '<circle cx="-24" cy="-46" r="19" fill="#55b86a"/><circle cx="24" cy="-46" r="19" fill="#3a9450"/>' + head('#55b86a', '#3a9450', 52, 36) + '<circle cx="-24" cy="-48" r="13" fill="#fff"/><circle cx="24" cy="-48" r="13" fill="#fff"/>' + eye(-23, -47) + eye(25, -47) + smile(-4, 26) + '<circle cx="-34" cy="-6" r="7" fill="#f79a8b"/><circle cx="34" cy="-6" r="7" fill="#f79a8b"/><path d="M-28 58l28 12l28-12v26l-28-12l-28 12Z" fill="#ffd76a"/>',
  Bear: () => body('#8a5636', '#683d24') + '<circle cx="-36" cy="-44" r="18" fill="#8a5636"/><circle cx="-36" cy="-44" r="9" fill="#d69b6c"/><circle cx="36" cy="-44" r="18" fill="#683d24"/><circle cx="36" cy="-44" r="9" fill="#d69b6c"/>' + head('#8a5636', '#683d24', 50, 45) + '<ellipse cy="8" rx="24" ry="18" fill="#e3b080"/>' + eye(-20, -18) + eye(20, -18) + '<ellipse cy="-1" rx="9" ry="6" fill="#27102f"/>' + smile(8, 10) + HAT,
  Robot: () => '<path d="M-50 150V62a12 12 0 0 1 12-12h76a12 12 0 0 1 12 12v88Z" fill="#9fb6c4"/><path d="M24 50h14a12 12 0 0 1 12 12v88H24Z" fill="#7b94a4"/><circle cx="-18" cy="80" r="8" fill="#ff6f7d"/><circle cx="4" cy="80" r="8" fill="#ffd76a"/><path d="M0 -50V-78" stroke="#7b94a4" stroke-width="6"/><circle cy="-84" r="10" fill="#ff6f7d"/><rect x="-46" y="-52" width="92" height="82" rx="14" fill="#9fb6c4"/><path d="M26 -52h6a14 14 0 0 1 14 14v54a14 14 0 0 1-14 14h-6Z" fill="#7b94a4"/><rect x="-34" y="-36" width="62" height="26" rx="13" fill="#27102f"/><circle cx="-17" cy="-23" r="8" fill="#7dffd0"/><circle cx="12" cy="-23" r="8" fill="#7dffd0"/><path d="M-24 6h44v12h-44ZM-13 6v12M-2 6v12M9 6v12" fill="#fff" stroke="#27102f" stroke-width="2.5"/>',
  Ghost: () => '<path d="M-54 150V-6C-54 -76 54 -76 54 -6V150L36 134L18 150L0 134L-18 150L-36 134Z" fill="#f3f0ff"/><path d="M16 -57C44 -50 54 -30 54 -6V150L36 134C40 60 44 -20 16 -57Z" fill="#cfc8ee"/><ellipse cx="-18" cy="-14" rx="8" ry="12" fill="#27102f"/><ellipse cx="18" cy="-14" rx="8" ry="12" fill="#27102f"/><ellipse cy="14" rx="9" ry="12" fill="#27102f"/><circle cx="-34" cy="6" r="7" fill="#f7b3d0"/><circle cx="34" cy="6" r="7" fill="#f7b3d0"/>' + HAT,
  Fox: () => body('#ef7a35', '#c9581b') + '<path d="M-46 -20L-46 -78L-8 -48ZM46 -20L46 -78L8 -48Z" fill="#ef7a35"/><path d="M-40 -42L-40 -64L-23 -50ZM40 -42L40 -64L23 -50Z" fill="#27102f"/><path d="M-50 -26C-36 -56 36 -56 50 -26C40 4 18 28 0 30C-18 28 -40 4 -50 -26Z" fill="#ef7a35"/><path d="M-50 -26C-30 -20 -12 -8 0 22C12 -8 30 -20 50 -26C40 4 18 28 0 30C-18 28 -40 4 -50 -26Z" fill="#fff4e4"/>' + eye(-20, -18) + eye(20, -18) + '<ellipse cy="26" rx="8" ry="6" fill="#27102f"/><path d="M-28 58l28 12l28-12v26l-28-12l-28 12Z" fill="#5a4a9c"/>',
};

/* ---------- Drawing the door ---------- */
const DX = 95, DY = 74, DW = 170, DH = 366; // the door itself, in a 360 by 440 picture
let mood = 'wait';
function slot() { // the eyes in the letterbox, watching you
  const lid = mood === 'cross' ? '<path d="M131 199h40l-4 8l-36 2ZM229 199h-40l4 8l36 2Z" fill="{p}"/>' : '';
  const e = x => mood === 'happy' ? `<path d="M${x - 10} 215q10-13 20 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` : `<ellipse cx="${x}" cy="210" rx="11" ry="8.5" fill="#fff"/><circle cx="${x}" cy="210" r="5.5" fill="#27102f"/>`;
  return (e(155) + e(205) + lid).replaceAll('{p}', place.dark);
}
function drawDoor(open = false) {
  const p = place, n = p.pads, panel = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${p.dark}"/><path d="M${x + 5} ${y + h}V${y + 7}a4 4 0 0 1 4-4H${x + w}" fill="none" stroke="#0003" stroke-width="5"/><rect x="${x + 9}" y="${y + 9}" width="${w - 18}" height="${h - 18}" rx="3" fill="${p.paint}"/>`;
  let bricks = '';
  for (let r = -14; r < 16; r++) for (let c = -34; c < 44; c++) if ((c * 7 + r * 13 + 900) % 5 < 2) bricks += `<rect x="${c * 38 + Math.abs(r % 2) * 19}" y="${r * 30 - 26}" width="34" height="26" rx="2"/>`;
  $('house').style.setProperty('--wall', p.wall);
  $('door').innerHTML = `<g fill="#0001">${bricks}</g>
    <path d="M70 440V66A110 66 0 0 1 290 66V440Z" fill="#fff1dc"/><path d="M262 440V74L290 66V440Z" fill="#dcc7ab"/>
    <path d="M${DX} 74V68A85 50 0 0 1 265 68V74Z" fill="#ffd76a"/><path d="M180 74V18M180 74L124 31M180 74L236 31" stroke="#fff1dc" stroke-width="5"/>
    <rect x="${DX}" y="${DY}" width="${DW}" height="${DH}" fill="#ffca5c"/><path d="M${DX} 300H265V440H${DX}Z" fill="#c9703a"/>
    <g fill="#ff6f7d"><path d="M95 86q40 34 85 10q45 24 85-10v5q-42 32-85 11q-45 23-85-11Z"/><path d="M112 102l16 3l-11 18ZM196 105l16-1l-6 19Z"/></g><g fill="#5a4a9c"><path d="M146 107l16-4l-4 20ZM232 101l14-6l1 20Z"/></g>
    <g transform="translate(180 300)" id="who">${WHO[p.name]()}</g>
    <g id="leafs" ${open ? 'style="transform:scaleX(.16)"' : ''}>
      <g class="pad" data-pad="0"><rect x="${DX}" y="${DY}" width="${DW}" height="${DH}" fill="${p.paint}"/>${panel(110, 90, 62, 92)}${panel(188, 90, 62, 92)}${panel(110, 256, 62, 164)}${panel(188, 256, 62, 164)}<rect class="glow" x="${DX}" y="244" width="${DW}" height="190" fill="#fff"/></g>
      <rect x="122" y="194" width="116" height="32" rx="7" fill="#e3a92f"/><rect x="128" y="199" width="104" height="22" rx="4" fill="#27102f"/><g id="eyes">${slot()}</g>
      <circle cx="250" cy="242" r="9" fill="#ffd76a"/><path d="M250 233a9 9 0 0 1 0 18Z" fill="#c98d1d"/>
      ${n > 1 ? `<g class="pad" data-pad="1"><rect x="${DX}" y="74" width="${DW}" height="114" fill="#0000"/><circle class="glow" cx="180" cy="134" r="52" fill="#fff"/><circle cx="180" cy="112" r="20" fill="#ffd76a"/><path d="M180 92a20 20 0 0 1 0 40Z" fill="#d79c25"/><g id="ring"><path d="M156 122a27 27 0 1 0 48 0" fill="none" stroke="#e3a92f" stroke-width="10" stroke-linecap="round"/><circle cx="180" cy="163" r="9" fill="#ffd76a"/></g></g>` : ''}
      <g id="bolts">${Array.from({ length: NEED }, (_, i) => `<g class="bolt" data-k="${i}" transform="translate(${i < done ? 26 : 0} 0)"><rect x="86" y="${262 + i * 42}" width="40" height="13" rx="6" fill="#ccd3da"/><rect x="86" y="${268 + i * 42}" width="40" height="7" rx="3.5" fill="#949fab"/></g>`).join('')}</g>
    </g>
    <g fill="#e3a92f">${endless ? '' : [0, 1, 2, 3].map(i => `<path d="M78 ${258 + i * 42}h14v21h-14Z"/>`).join('')}</g>
    ${n > 2 ? `<g class="pad" data-pad="2"><rect x="268" y="150" width="92" height="290" fill="#0000"/><circle class="glow" cx="314" cy="270" r="44" fill="#fff"/><path d="M314 196V230" stroke="#27102f" stroke-width="6"/><path d="M284 290C292 280 286 236 314 230C342 236 336 280 344 290Z" fill="#ffd76a"/><path d="M314 230C342 236 336 280 344 290H322C326 270 328 240 314 230Z" fill="#d79c25"/><circle cx="314" cy="296" r="8" fill="#27102f"/></g>` : ''}
    <path d="M60 428H300V440H60Z" fill="#b9a58c"/>`;
  if (endless) $('bolts').remove();
}
const drawEyes = m => { mood = m; const e = $('eyes'); if (e) e.innerHTML = slot(); };
function flash(pad) {
  const g = $('door').querySelector(`[data-pad="${pad}"]`); if (!g) return;
  g.classList.add('on'); clearTimeout(g.t); g.t = setTimeout(() => g.classList.remove('on'), 90);
}
const MARK = ['<rect x="-5" y="-6" width="10" height="12" rx="2"/>', '<circle r="5" fill="none" stroke="currentColor" stroke-width="3.5"/>', '<path d="M-7 6C-4 3-5-6 0-7C5-6 4 3 7 6Z"/>'];
function strip(show) { // the knock and the answer one above the other, drawn only after the answer
  const steps = len(), x = s => 74 + 274 * (s + .5) / steps;
  let s = '';
  for (let k = 0; k < steps; k += 4) s += `<path d="M${x(k)} 8V48" stroke="#ffffff33" stroke-width="2"/>`;
  s += '<g font-size="14" font-weight="600" fill="#fff"><text x="6" y="21">Them</text><text x="6" y="45">You</text></g>';
  if (show) {
    s += `<g fill="#ffd76a" color="#ffd76a">${knock.map(n => `<g transform="translate(${x(n.at)} 16)">${MARK[n.pad]}</g>`).join('')}</g>`;
    s += show.map(t => `<g transform="translate(${Math.min(352, Math.max(62, x(t.at)))} 40)" fill="${t.ok ? '#8fe0a0' : '#ff8791'}" color="${t.ok ? '#8fe0a0' : '#ff8791'}">${MARK[t.pad]}</g>`).join('');
  }
  $('strip').innerHTML = s;
}

/* ---------- What is remembered ---------- */
let saved = { clean: {}, open: {}, best: 0, dark: false };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('secret-knock')) }; } catch {}
const keep = () => { try { localStorage.setItem('secret-knock', JSON.stringify(saved)); } catch {} };

/* ---------- The game ----------
   Everything runs in one steady beat: they knock for a bar or two, you answer, then a short break, then the next one. */
let place = DOORS[0], endless = false, list = [], knock = [], done = 0, slips = 0, state = 'idle', run = 0, start = 0, step = 0, taps = [], offs = [], raw = '';
const len = () => raw.length || 16;
const say = t => { $('msg').textContent = t; };
const later = (at, fn) => { const id = run, go = () => { if (id !== run) return; const w = at - BEAT.now(); if (w > .004) setTimeout(go, Math.min(200, w * 1000)); else fn(); }; go(); };
const seen = (at, fn) => later(at + (BEAT.now() - BEAT.heard()), fn); // for pictures that belong to a sound
function buttons(a, b) { $('act').classList.toggle('off', !a); for (const [id, o] of [['main', a], ['second', b]]) { $(id).hidden = !o; if (o) { $(id).textContent = o[0]; $(id).onclick = o[1]; } } }

function visit(d, free = false) {
  BEAT.audio(); run++; place = d; endless = free; done = 0; slips = 0; offs = []; raw = ''; mood = 'wait'; state = 'ready';
  list = free ? [] : [...shuffled(d.knocks.slice(0, 3)).slice(0, 2), ...shuffled(d.knocks.slice(3)).slice(0, 2)];
  $('menu').hidden = true; $('game').hidden = false; $('leave').hidden = false; $('out').hidden = true;
  $('where').textContent = free ? 'The Long Street' : saved.open[DOORS.indexOf(d)] ? `The ${d.name}’s door` : `Door ${DOORS.indexOf(d) + 1}`; scrollTo(0, 0);
  drawDoor(); strip();
  const what = ['Tap the door to knock.', 'Tap the wood below or the knocker above.', 'Tap the wood, the knocker or the bell.'][d.pads - 1];
  say(`${what} Listen first, then answer in the same beat.`);
  buttons(['Ready', begin]);
}
async function begin() {
  const id = ++run; await BEAT.audio(); if (id !== run) return;
  buttons(); BEAT.awake(true); step = 60 / place.bpm / 4;
  round(BEAT.now() + .3 + 16 * step, true);
}
function invent() { // knocks for the endless street: they get longer and busier
  const bars = done >= 8 ? 2 : 1, busy = Math.min(.75, .2 + done * .035), pads = place.pads;
  let s = '';
  for (let k = 0; k < bars * 16; k++) {
    const strong = k % 4 === 0, half = k % 4 === 2;
    const on = k === 0 || Math.random() < (strong ? .75 : half ? busy : done > 5 ? busy * .28 : 0);
    s += !on || k > bars * 16 - 3 ? '.' : k % 8 === 4 && pads > 1 ? 'o' : pads > 2 && Math.random() < .15 ? 'b' : pads > 1 && Math.random() < .2 ? 'o' : 'x';
  }
  return parse(s).length < 3 ? invent() : s;
}
function round(at, count = false, again = false) { // at: when their knock starts
  if (!again) { raw = endless ? invent() : list[done]; }
  knock = parse(raw); taps = []; state = 'between'; start = at;
  const L = len();
  if (count) for (let k = 0; k < 4; k++) BEAT.play(BEAT.click, at - (4 - k) * 4 * step, .55);
  for (let k = 0; k < 2 * L; k += 4) BEAT.play(BEAT.click, at + k * step, .22);
  for (const n of knock) { BEAT.play(SOUND[n.pad], at + n.at * step, .85); if (!saved.dark) seen(at + n.at * step, () => flash(n.pad)); }
  seen(at - 4 * step, () => { state = 'listen'; strip(); drawEyes('wait'); say('Listen…'); });
  seen(at + (L - 2) * step, () => { state = 'answer'; say('Now you.'); });
  later(at + 2 * L * step - step * .5 + .1, judge);
}
function tap(pad, e) {
  if (pad >= place.pads || $('game').hidden) return;
  if (state === 'listen') return;
  BEAT.audio(); BEAT.play(SOUND[pad]); flash(pad); navigator.vibrate?.(10);
  if (state === 'answer') { const at = (BEAT.tapped(e) - start) / step - len(); if (at > -1.6) taps.push({ at, pad }); }
}
function judge() {
  const L = len(), slack = Math.min(.14, step * .95);
  const free = new Set(taps), hit = new Set();
  const pairs = knock.flatMap(n => taps.map(t => ({ n, t, off: (t.at - n.at) * step }))).sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
  for (const p of pairs) if (Math.abs(p.off) <= slack && p.n.pad === p.t.pad && !hit.has(p.n) && free.has(p.t)) { hit.add(p.n); free.delete(p.t); p.t.ok = true; }
  for (const n of knock) { const p = pairs.find(q => q.n === n); if (p && Math.abs(p.off) < .25) offs.push(p.off); }
  const missed = knock.length - hit.size, ok = missed === 0 && free.size === 0;
  strip(taps); state = 'between';
  const end = start + 2 * L * step;
  if (ok) {
    done++; drawEyes('happy');
    if (!endless) { BEAT.play(slide, BEAT.now() + .02, .8); $('door').querySelector(`[data-k="${done - 1}"]`)?.setAttribute('transform', 'translate(26 0)'); }
    if (!endless && done === NEED) { later(end + .1, opened); say('That was the last bolt.'); return; }
    say(endless ? `Right! ${done} so far.` : pickSay(done)); round(end + 8 * step + 4 * step);
  } else {
    slips++; drawEyes('cross');
    const why = !taps.length ? 'Nobody knocked back.' : missed && !free.size ? `${missed === 1 ? 'One knock is' : `${missed} knocks are`} missing.` : !missed ? `${free.size === 1 ? 'One knock' : `${free.size} knocks`} too many.`
      : taps.length === knock.length && [...free].every(t => knock.some(n => Math.abs(n.at - t.at) * step <= slack)) ? 'Right beat, wrong spot on the door.' : 'Not quite the same.';
    if (endless && slips >= 3) { later(end, ended); say(why); return; }
    if (BEAT.slow(offs.slice(-14))) { BEAT.hush(); run++; state = 'ready'; BEAT.awake(false); offs = []; say('Your knocks are all off by the same bit. With wireless headphones, check your timing.'); buttons(['Carry on', begin2], ['Check my timing', BEAT.check]); return; }
    if (!endless && slips % 4 === 0) { run++; BEAT.hush(); BEAT.awake(false); state = 'ready'; say(`${why} Take a breath. The knock is written above.`); buttons(['Hear it again', begin2]); return; }
    say(`${why} ${endless ? `${3 - slips} ${slips === 2 ? 'try' : 'tries'} left.` : 'Listen again.'}`); round(end + 12 * step, false, true);
  }
}
const pickSay = n => ['', 'Right! One bolt is open.', 'Right! Two bolts are open.', 'Right! One bolt to go.'][n];
async function begin2() { const id = ++run; await BEAT.audio(); if (id !== run) return; buttons(); BEAT.awake(true); round(BEAT.now() + .3 + 16 * step, true, true); }
function opened() {
  state = 'open'; BEAT.awake(false); $('leafs').style.transform = 'scaleX(.16)';
  const i = DOORS.indexOf(place); saved.open[i] = 1; if (!slips) saved.clean[i] = 1; keep();
  BEAT.tune([[60, 0, .1], [64, .1, .1], [67, .2, .1], [72, .3, .15], [67, .45, .1], [72, .55, .4]]);
  const next = DOORS[i + 1], a = /^[AEIOU]/.test(place.name) ? 'an' : 'a';
  say(`It is ${a} ${place.name.toLowerCase()}, and there is a party! ${slips ? `${slips} ${slips === 1 ? 'slip' : 'slips'} on the way.` : 'Not one slip.'}`);
  const again = ['Knock again', () => visit(place)];
  next ? buttons([`Next door`, () => visit(next)], again) : buttons(['The Long Street', long], again);
}
function ended() {
  state = 'ready'; BEAT.awake(false); const record = done > saved.best; if (record) { saved.best = done; keep(); }
  BEAT.tune([[60, 0, .15], [55, .16, .3]]);
  say(`${done} ${done === 1 ? 'knock' : 'knocks'} answered. ${record ? 'That is your best.' : `Your best is ${saved.best}.`}`);
  buttons(['Again', long], ['Back', leave]);
}
const long = () => visit({ ...pick(DOORS), pads: 3, bpm: 96 }, true);
function leave() {
  run++; BEAT.hush(); BEAT.awake(false); state = 'idle';
  $('menu').hidden = false; $('game').hidden = true; $('leave').hidden = true; $('out').hidden = self !== top; $('where').textContent = ''; menu();
}

/* ---------- The street ---------- */
function menu() {
  $('street').innerHTML = DOORS.map((d, i) => {
    const open = saved.open[i];
    return `<li><button data-i="${i}" style="--c:${d.wall}"><svg viewBox="0 0 200 178" aria-hidden="true"><path d="M44 178V58A56 40 0 0 1 156 58V178Z" fill="#fff1dc"/><path d="M58 58V54A42 27 0 0 1 142 54V58Z" fill="#ffd76a"/><rect x="58" y="58" width="84" height="120" fill="#ffca5c"/>
      ${open ? `<svg x="58" y="58" width="84" height="120" viewBox="-60 -115 120 172">${WHO[d.name]()}</svg><path d="M58 58l-20 8v112h20Z" fill="${d.dark}"/>` : `<rect x="58" y="58" width="84" height="120" fill="${d.paint}"/><g fill="${d.dark}"><rect x="67" y="68" width="29" height="32" rx="3"/><rect x="104" y="68" width="29" height="32" rx="3"/><rect x="67" y="122" width="29" height="46" rx="3"/><rect x="104" y="122" width="29" height="46" rx="3"/></g><rect x="78" y="105" width="44" height="11" rx="3" fill="#27102f"/><circle cx="92" cy="110.5" r="3.5" fill="#fff"/><circle cx="108" cy="110.5" r="3.5" fill="#fff"/><circle cx="135" cy="112" r="3.5" fill="#ffd76a"/>${d.pads > 1 ? '<circle cx="100" cy="80" r="9" fill="none" stroke="#ffd76a" stroke-width="4"/>' : ''}`}
      ${d.pads > 2 ? '<path d="M164 126C168 122 166 104 176 102C186 104 184 122 188 126Z" fill="#ffd76a"/><circle cx="176" cy="128" r="3" fill="#27102f"/>' : ''}</svg>
      <h2>${open ? `The ${d.name}` : `Door ${i + 1}`}</h2><span>${saved.clean[i] ? 'Opened without a slip' : d.about}</span></button></li>`;
  }).join('');
  $('endless').innerHTML = `The Long Street<small>New knocks that keep getting harder. ${saved.best ? `Best: ${saved.best}` : 'Three slips and you are out.'}</small>`;
}
$('street').onclick = e => { const b = e.target.closest('button'); if (b) visit(DOORS[b.dataset.i]); };
$('endless').onclick = long;
$('leave').onclick = leave;
$('dark').checked = saved.dark; $('dark').onchange = e => { saved.dark = e.target.checked; keep(); };
$('timingOpen').onclick = BEAT.check;
$('door').addEventListener('pointerdown', e => {
  if (e.button > 0) return; e.preventDefault();
  tap(+(e.target.closest('.pad')?.dataset.pad ?? 0), e); // the wall and the frame count as wood
});
$('door').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('game').hidden || document.querySelector('dialog[open]')) return;
  const pad = { f: 0, ' ': 0, ArrowDown: 0, j: 1, ArrowUp: 1, k: 2, ArrowRight: 2 }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (pad === undefined || (e.key === ' ' && e.target.tagName === 'BUTTON' && state !== 'answer' && state !== 'listen')) return;
  e.preventDefault(); tap(pad, e);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['listen', 'answer', 'between'].includes(state)) { run++; BEAT.hush(); state = 'ready'; say('The street went quiet while you were away.'); buttons(['Carry on', !endless && done === NEED ? opened : raw ? begin2 : begin]); }
});
if (self !== top) $('out').hidden = true;
if (matchMedia('(hover:hover)').matches) $('settings').insertAdjacentHTML('beforeend', '<p>Keys: F for the wood, J for the knocker, K for the bell.</p>');
menu();
}
