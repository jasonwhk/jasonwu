'use strict';
{
const $ = id => document.getElementById(id);
const COLOUR = ['#000', '#ff4a3d', '#3fdc68', '#ffdf45', '#5285ff', '#ff66d4', '#4be4ee', '#fff8ea'];
const NAME = ['no', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const LETTER = ['', 'R', 'G', 'Y', 'B', 'M', 'C', 'W'];
const KIND = { mirror: 'Mirror', split: 'Half mirror', prism: 'Prism' };
const STEP = { mirror: 22.5, split: 22.5, prism: 45 };

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('lightbloom') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('lightbloom', JSON.stringify(save)); } catch {} };

/* ---------- Drawing: every piece is centred on 0,0 and 100 wide ---------- */
const plate = '<rect x="-50" y="-50" width="100" height="100" fill="transparent"/><circle class="plate" r="41" fill="#51301f"/><circle r="33" fill="#3d2218"/>';
const bar = (glass, edge) => `<rect x="-38" y="-5" width="76" height="10" rx="2" fill="${glass}" stroke="${edge}" stroke-width="2"/>`;
const knobs = '<circle cx="-37" r="8" fill="#e2b45c"/><circle cx="37" r="8" fill="#e2b45c"/><circle cx="-39" cy="-2" r="3" fill="#fff0d8"/><circle cx="35" cy="-2" r="3" fill="#fff0d8"/>';
const petal = (n, r, fill) => Array.from({ length: n }, (_, i) => `<ellipse cy="-25" rx="${r}" ry="20" fill="${fill}" transform="rotate(${i * 360 / n})"/>`).join('');
const letter = (c, size = 24) => `<text y="${size * .36}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#2b0d1c">${LETTER[c]}</text>`;
const ART = {
  mirror: () => plate + `<g class="spin">${bar('#f4f7fa', '#9aa4b0')}${knobs}</g>`,
  split: () => plate + `<g class="spin">${bar('#8fd3e855', '#bdeaf5')}<path d="M-30 0H30" stroke="#e8fbff" stroke-width="3" stroke-dasharray="7 8"/>${knobs}</g>`,
  prism: () => plate + '<g class="spin"><path d="M-22 0L20 -30V30Z" transform="translate(-3)" fill="#cfeef488" stroke="#f2fdff" stroke-width="4" stroke-linejoin="round"/><path d="M-10 0L10 -15" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="27" r="5" fill="#e2b45c"/></g>',
  filter: c => `<rect x="-32" y="-32" width="64" height="64" rx="6" fill="${COLOUR[c]}" fill-opacity=".6" stroke="#e2b45c" stroke-width="6"/><path d="M-32 0H32M0 -32V32" stroke="#6b4a22" stroke-width="4"/><circle r="17" fill="${COLOUR[c]}" stroke="#6b4a22" stroke-width="4"/>${letter(c, 22)}`,
  lamp: (c, d) => `<g transform="rotate(${d * 45})"><path d="M-22 -20H18L40 -31V31L18 20H-22A20 20 0 0 1 -22 -20Z" fill="#c8923c"/><path d="M-22 4H18L40 10V31L18 20H-22A20 20 0 0 1 -36 13Z" fill="#8d6426"/><path d="M40 -31V31" stroke="${COLOUR[c]}" stroke-width="7" stroke-linecap="round"/></g><circle r="18" fill="${COLOUR[c]}"/>${letter(c)}`,
  flower: c => `<circle r="44" fill="#2f4a2a"/><path d="M-40 14C-24 18 -12 30 -8 42M40 14C24 18 12 30 8 42M0 -44V-30" stroke="#5e8a43" stroke-width="5" fill="none" stroke-linecap="round"/><g class="petals">${petal(8, 11, COLOUR[c])}${`<g transform="rotate(22.5) scale(.72)" opacity=".55">${petal(8, 9, '#2b0d1c')}</g>`}</g><circle class="heart" r="17" fill="#8a7a6a" stroke="${COLOUR[c]}" stroke-width="5"/>${letter(c, 22)}`,
  wall: () => '<rect x="-47" y="-47" width="94" height="94" rx="8" fill="#8f3f2b"/><path d="M-47 -16H47M-47 16H47M-12 -47V-16M22 -16V16M-20 16V47" stroke="#5f2519" stroke-width="5"/><path d="M-41 -43H41" stroke="#c4674a" stroke-width="4" stroke-linecap="round"/>',
};

/* ---------- The level on the board ---------- */
const board = $('board');
let level, turns, past, won, live;

function start(n) {
  save.at = Math.max(0, Math.min(LEVELS.length - 1, n | 0)); keep();
  level = LEVELS[save.at];
  turns = level.p.map(q => Light.TURNS[q[0]] ? q[3] : 0); // counts up and down freely, so a piece never spins back
  past = []; won = false;
  const W = level.w * 100, H = level.h * 100;
  board.setAttribute('viewBox', `-26 -26 ${W + 52} ${H + 52}`);
  let dots = '';
  for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) dots += `<circle cx="${x * 100 + 50}" cy="${y * 100 + 50}" r="3.5"/>`;
  board.innerHTML = `<rect x="-24" y="-24" width="${W + 48}" height="${H + 48}" rx="30" fill="#8d6426"/><rect x="-24" y="-24" width="${W + 48}" height="${H + 41}" rx="28" fill="#e2b45c"/>
    <rect x="-8" y="-8" width="${W + 16}" height="${H + 16}" rx="16" fill="#8d6426"/><rect width="${W}" height="${H}" rx="10" fill="#1e0f18"/>
    <g fill="#54364a">${dots}</g><clipPath id="glass"><rect width="${W}" height="${H}" rx="10"/></clipPath><g id="beams" clip-path="url(#glass)"></g>` + level.p.map((q, i) => {
      const can = Light.TURNS[q[0]];
      return `<g data-i="${i}" transform="translate(${q[1] * 100 + 50} ${q[2] * 100 + 50})" ${can ? 'class="turn" tabindex="0" role="button"' : `role="img" aria-label="${label(q)}"`}>${ART[q[0]](q[3], q[4])}</g>`;
    }).join('');
  $('name').textContent = `${save.at + 1}. ${level.t}`;
  live = null; show();
}
const label = q => q[0] === 'wall' ? 'Wall' : q[0] === 'lamp' ? `Lamp, ${NAME[q[3]]} light` : q[0] === 'filter' ? `${NAME[q[3]]} glass` : `Flower, needs ${NAME[q[3]]} light`;
const states = () => turns.map(t => (t % 8 + 8) % 8);
const el = i => board.querySelector(`[data-i="${i}"]`);

/* Join steps of the same beam into one long line. */
function runs(segs) {
  const key = (x, y, d) => `${x},${y},${d}`, map = new Map(segs.map(s => [key(s.x, s.y, s.d), s]));
  const occupied = new Set(level.p.map(q => `${q[1]},${q[2]}`)), same = (a, b) => a && a.c === b.c && a.power === b.power;
  const out = [];
  for (const s of segs) {
    const dx = Light.DX[s.d], dy = Light.DY[s.d];
    if (!occupied.has(`${s.x},${s.y}`) && same(map.get(key(s.x - dx, s.y - dy, s.d)), s)) continue; // not the first step
    let e = s;
    while (!e.half && !occupied.has(`${e.x + dx},${e.y + dy}`)) {
      const f = map.get(key(e.x + dx, e.y + dy, s.d));
      if (!same(f, s)) break;
      e = f;
    }
    const k = e.half ? .5 : 1;
    out.push({ c: s.c, power: s.power, x1: s.x * 100 + 50, y1: s.y * 100 + 50, x2: (e.x + dx * k) * 100 + 50, y2: (e.y + dy * k) * 100 + 50 });
  }
  return out;
}

function show() {
  const { segs, got } = Light.trace(level, states());
  const list = runs(segs);
  const line = (r, width, more) => `<path class="beam ${more.cls || ''}" d="M${r.x1} ${r.y1}L${r.x2} ${r.y2}" stroke-width="${width}" ${more.a || ''}/>`;
  const size = r => 5 + 9 * Math.sqrt(r.power); // half the power gives a visibly thinner beam
  $('beams').innerHTML =
    list.map(r => line(r, size(r) * 2.8, { a: `stroke="${COLOUR[r.c]}" opacity=".2"` })).join('') +
    list.map(r => line(r, size(r), { a: `stroke="${COLOUR[r.c]}"` })).join('') +
    list.map(r => line(r, size(r) * .4, { cls: 'flow' })).join('');
  const lit = new Set();
  level.p.forEach((q, i) => {
    const g = el(i);
    if (Light.TURNS[q[0]]) {
      g.querySelector('.spin').style.transform = `rotate(${turns[i] * STEP[q[0]]}deg)`;
      g.setAttribute('aria-label', `${KIND[q[0]]}, column ${q[1] + 1}, row ${q[2] + 1}, turned ${states()[i] * STEP[q[0]]} degrees`);
    }
    if (q[0] !== 'flower') return;
    const ok = got[i] === q[3];
    g.classList.toggle('open', ok);
    g.querySelector('.heart').setAttribute('fill', got[i] ? COLOUR[got[i]] : '#8a7a6a');
    g.setAttribute('aria-label', `${label(q)}, gets ${NAME[got[i]]} light${ok ? ', open' : ''}`);
    if (ok) lit.add(i);
  });
  if (live) for (const i of lit) if (!live.has(i)) chime(level.p[i][3]);
  live = lit;
  $('undo').disabled = $('reset').disabled = !past.length;
}

function tell(text) { $('msg').textContent = text; }
function settle() { // after a move is finished, not in the middle of a drag
  won = Light.solved(level, Light.trace(level, states()).got);
  if (won && !save.done[save.at]) { save.done[save.at] = 1; keep(); }
  if (won) fanfare();
  tell(won ? level.why : level.say);
  $('next').hidden = !won;
  $('next').textContent = save.at < LEVELS.length - 1 ? 'Next level' : 'Pick another level';
  $('hint').disabled = won;
}
const open = n => { start(n); settleQuiet(); };
function settleQuiet() { won = false; tell(level.say); $('next').hidden = true; $('hint').disabled = false; }

function turnTo(i, t, from = turns[i]) {
  if (t === from) return;
  past.push([i, from]); turns[i] = t; show(); settle();
}

/* ---------- Tap to turn one step, or drag round the middle ---------- */
let drag = null;
board.addEventListener('pointerdown', e => {
  const g = e.target.closest('.turn'); if (!g || drag) return;
  audio();
  const i = +g.dataset.i, b = g.querySelector('.plate').getBoundingClientRect();
  drag = { id: e.pointerId, i, from: turns[i], cx: b.x + b.width / 2, cy: b.y + b.height / 2, x: e.clientX, y: e.clientY, sum: 0, last: null, moved: false };
  try { board.setPointerCapture(e.pointerId); } catch {}
});
board.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 12) return;
  drag.moved = true;
  if (Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) < 12) return; // too close to the middle to have an angle
  const a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * 180 / Math.PI;
  if (drag.last !== null) drag.sum += ((a - drag.last + 540) % 360) - 180;
  drag.last = a;
  const t = drag.from + Math.round(drag.sum / STEP[level.p[drag.i][0]]);
  if (t !== turns[drag.i]) { turns[drag.i] = t; click(); show(); }
});
board.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { i, from, moved } = drag; drag = null;
  if (moved) turnTo(i, turns[i], from); else { click(); turnTo(i, from + 1); }
});
board.addEventListener('pointercancel', e => {
  if (!drag || e.pointerId !== drag.id) return;
  turns[drag.i] = drag.from; drag = null; show();
});
board.addEventListener('keydown', e => {
  const g = e.target.closest('.turn'); if (!g) return;
  const by = { Enter: 1, ' ': 1, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!by) return;
  e.preventDefault(); audio(); click(); turnTo(+g.dataset.i, turns[g.dataset.i] + by);
});

/* ---------- Buttons ---------- */
$('undo').onclick = () => { const [i, t] = past.pop(); turns[i] = t; show(); settle(); };
$('reset').onclick = () => open(save.at);
$('next').onclick = () => save.at < LEVELS.length - 1 ? open(save.at + 1) : menu();
$('hint').onclick = () => { // turn one piece that is still wrong
  const now = states(), wrong = level.p.map((q, i) => i).filter(i => Light.TURNS[level.p[i][0]] && now[i] !== level.p[i][4]);
  const i = wrong.sort((a, b) => (level.p[a][0] === 'prism') - (level.p[b][0] === 'prism'))[0];
  if (i === undefined) return;
  const by = (level.p[i][4] - now[i] + 12) % 8 - 4;
  turnTo(i, turns[i] + by);
  const g = el(i); g.classList.add('hinted'); setTimeout(() => g.classList.remove('hinted'), 2000);
  if (!won) tell(`That ${KIND[level.p[i][0]].toLowerCase()} is now where it belongs.`);
};
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); chime(7); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };

function menu() {
  $('list').innerHTML = [...new Set(LEVELS.map(l => l.ch))].map(ch => `<h3>${ch}</h3><div>${LEVELS.map((l, i) => l.ch !== ch ? '' :
    `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}" ${i === save.at ? 'aria-current="true"' : ''} aria-label="Level ${i + 1}, ${l.t}${save.done[i] ? ', solved' : ''}">${i + 1}</button>`).join('')}</div>`).join('');
  $('levels').showModal();
}
$('levelsB').onclick = menu;
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.n); } };
$('helpB').onclick = () => { $('help').showModal(); $('help').scrollTop = 0; };
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d || e.target.classList.contains('close')) d.close(); };

const word = (x, y, c, size = 15) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#2b0d1c">${NAME[c][0].toUpperCase() + NAME[c].slice(1)}</text>`;
$('venn').innerHTML = `<rect width="300" height="232" rx="14" fill="#000"/><g style="isolation:isolate">${[[150, 82, 1], [108, 150, 2], [192, 150, 4]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="72" fill="${['', '#f00', '#0f0', '', '#00f'][c]}" style="mix-blend-mode:screen"/>`).join('')}</g>` +
  word(150, 48, 1) + word(76, 176, 2) + word(150, 132, 7) + word(108, 112, 3) + word(191, 110, 5, 13) + word(150, 186, 6) + '<text x="226" y="176" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">Blue</text>';
$('parts').innerHTML = [
  ['mirror', 0, 0, 'Mirror. Light leaves at the angle it arrives. Tap to turn it, or drag it round.'],
  ['split', 0, 0, 'Half mirror. Half the light passes, half bounces off.'],
  ['filter', 1, 0, 'Coloured glass. Only its own colours get through.'],
  ['prism', 0, 0, 'Prism. Bends light towards its thick side, blue the most and red the least. Here red goes straight on.'],
  ['flower', 3, 0, 'Flower. Opens when it gets exactly its colour. The middle shows what arrives now.'],
].map(([t, a, b, s]) => `<li><svg viewBox="-50 -50 100 100" width="58" height="58" aria-hidden="true" ${t === 'flower' ? 'class="open"' : ''}>${ART[t](a, b)}</svg><span>${s}</span></li>`).join('');

/* ---------- Sound: glass bells, one note per colour ---------- */
let ctx;
function audio() {
  if (!save.sound) return;
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {}
}
function tone(f, at, len, vol) {
  if (!ctx || !save.sound) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
const NOTE = [0, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
const click = () => tone(1900, 0, .04, .05);
const chime = c => { tone(NOTE[c], 0, .9, .16); tone(NOTE[c] * 2.76, 0, .4, .04); };
const fanfare = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, .15 + i * .09, 1.1, .1));

soundLabel();
open(save.at);
}
