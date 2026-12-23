'use strict';
{
const $ = id => document.getElementById(id);
const { W, H, RATE } = Water;
const STEPS = 24;                    // the timing slider has 24 stops per beat
const BALLS = [['#ff5b45', 'Red'], ['#8a3fd1', 'Purple'], ['#ff9414', 'Orange']], GREY = ['#8c97a3', 'Grey'];
const mod1 = v => (v % 1 + 1) % 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true, map: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem('making-waves') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('making-waves', JSON.stringify(save)); } catch {} };

/* ---------- Drawings, centred on 0,0 ---------- */
const polar = (d, r) => `${(r * Math.cos(d * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(d * Math.PI / 180)).toFixed(2)}`;
const ballArt = c => `<circle r="7.6" fill="#fff"/>${[10, 100, 190, 280].map(a => `<path d="M-1.4 -2Q${polar(a - 12, 4.6)} ${polar(a, 7.6)}A7.6 7.6 0 0 1 ${polar(a + 45, 7.6)}Q${polar(a + 33, 4.6)} -1.4 -2Z" fill="${c}"/>`).join('')}<circle cx="-1.4" cy="-2" r="1.5" fill="#0c2b52"/><path d="M-5.6 -2.4A6 6 0 0 1 -2.6 -5.5" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none"/><circle r="7.6" fill="none" stroke="#0c2b52" stroke-width="1"/>`;
const frogArt = `<ellipse cy="5.2" rx="9.6" ry="2.9" fill="#ff5b45"/><path d="M-8.6 4.8H8.6" stroke="#fff" stroke-width="1"/>
  <g class="hop"><path d="M-4 5C-7.6 5 -7.4 1.6 -5 .8M4 5C7.6 5 7.4 1.6 5 .8" fill="none" stroke="#2c8a35" stroke-width="2.2" stroke-linecap="round"/>
  <g class="bored"><path d="M-4 1.4L-5.4 4.2M4 1.4L5.4 4.2" stroke="#3fae47" stroke-width="1.8" stroke-linecap="round"/></g>
  <g class="cheer"><path d="M-4 .6L-7.6 -4M4 .6L7.6 -4" stroke="#3fae47" stroke-width="1.8" stroke-linecap="round"/></g>
  <ellipse cy="1.6" rx="4.6" ry="4" fill="#3fae47"/><ellipse cy="2.6" rx="2.9" ry="2.6" fill="#c9ec8f"/>
  <circle cx="-2.9" cy="-6.6" r="2.3" fill="#3fae47"/><circle cx="2.9" cy="-6.6" r="2.3" fill="#3fae47"/><ellipse cy="-3.4" rx="5.6" ry="3.6" fill="#3fae47"/>
  <circle cx="-2.9" cy="-6.7" r="1.6" fill="#fff"/><circle cx="2.9" cy="-6.7" r="1.6" fill="#fff"/><circle cx="-2.9" cy="-6.4" r=".85" fill="#0c2b52"/><circle cx="2.9" cy="-6.4" r=".85" fill="#0c2b52"/>
  <g class="bored"><path d="M-4.6 -7.1H-1.2M1.2 -7.1H4.6" stroke="#2c8a35" stroke-width="1.7"/><path d="M-2.4 -2.2Q0 -3.2 2.4 -2.2" fill="none" stroke="#0c2b52" stroke-width=".8" stroke-linecap="round"/></g>
  <g class="cheer"><path d="M-3.4 -3.8Q0 -3 3.4 -3.8Q2.6 -.4 0 -.4T-3.4 -3.8Z" fill="#7a1f2e"/><path d="M-1.6 -1.3Q0 -2 1.6 -1.3Q.9 -.5 0 -.5T-1.6 -1.3Z" fill="#ff8f8f"/></g></g>`;
const duckArt = `<g class="hop"><path d="M-8.6 -.6C-7.6 1 -5.6 .8 -3.6 .2C-1.4 -.4 -.6 -1.4 0 -2.4L6 0C7.4 2 7 6.6 1.6 6.8H-3C-7.4 6.8 -9.2 3 -8.6 -.6Z" fill="#ffd21f"/>
  <circle cx="3" cy="-3.6" r="4.5" fill="#ffd21f"/><path d="M-4.8 1.8C-3.6 4.6 .2 4.8 1.6 1.6C-.4 .8 -3 .8 -4.8 1.8Z" fill="#f0a800"/>
  <g class="asleep"><path d="M6.8 -3.8C8.6 -4 10 -3 10 -2.2C9.4 -1.4 7.6 -1.4 6.6 -1.8Z" fill="#ff7a1f"/><path d="M2.8 -4.2Q4.2 -2.9 5.6 -4.2" stroke="#0c2b52" stroke-width=".9" fill="none" stroke-linecap="round"/>
    <g fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"><path class="z" d="M-4 -10H-1L-4 -6.500H-1"/><path class="z" d="M-4 -10H-1L-4 -6.500H-1"/></g></g>
  <g class="awake"><path d="M6.8 -4.8L11 -6.4L8.4 -3.4L10.6 -.4L6.4 -1.6Z" fill="#ff7a1f"/><circle cx="4.2" cy="-4.6" r="1.7" fill="#fff"/><circle cx="4.6" cy="-4.5" r=".85" fill="#0c2b52"/><path d="M2.4 -7.4L5.6 -6.6" stroke="#0c2b52" stroke-width=".9" stroke-linecap="round"/><path d="M-5 1C-8 -1 -9 -4.6 -8 -7C-5.4 -6 -2.4 -3 -1.4 1.4Z" fill="#f0a800"/></g></g>`;
const RING = 11.6, ROUND = 2 * Math.PI * RING;
const rings = `<circle class="focus" r="14"/><circle class="ring" r="${RING}"/><circle class="fill" r="${RING}" stroke-dasharray="0 ${ROUND}"/>`;

/* ---------- The level in the pool ---------- */
const top = $('top'), draw = View.make($('water'));
let level, pool, balls, guests, pace, fan, held, moved, won, looked, map = save.map ? 1 : 0;

function open(n) {
  save.at = clamp(n | 0, 0, LEVELS.length - 1); keep();
  level = LEVELS[save.at];
  pool = Water.make(level);
  let hue = 0;
  balls = level.b.map((b, i) => ({ ...b, i, look: b.noise ? GREY : BALLS[level.fan ? 0 : hue++] }));
  pace = level.pace && balls[level.paceOf || 0].wl; fan = 0;
  guests = [...level.f.map(g => ({ kind: 'frog', x: g[0], y: g[1], need: g[2] })), ...level.d.map(g => ({ kind: 'duck', x: g[0], y: g[1], need: g[2] }))];
  for (const g of guests) { g.now = 0; g.ok = false; g.high = 0; g.quiet = 0; if (level.free) g.area = [12, 12, W - 12, H - 12]; }
  held = moved = 0; won = false; looked = null; drag = null;
  top.innerHTML = balls.filter(b => b.area && !level.free).map(b => { const [a, c, d, e] = b.area, r = a === d || c === e ? 3 : 8; return `<rect class="track" x="${a - r}" y="${c - r}" width="${d - a + 2 * r}" height="${e - c + 2 * r}" rx="${r}"/>`; }).join('') +
    '<g id="paths"></g>' +
    guests.map((g, i) => `<g class="guest ${g.kind}" data-g="${i}" tabindex="0" role="button">${rings}<g class="body">${g.kind === 'frog' ? frogArt : duckArt}</g></g>`).join('') +
    balls.map(b => `<g class="ball" data-b="${b.i}" ${b.area ? 'tabindex="0" role="button"' : 'role="img"'} aria-label="${b.look[1]} ball${b.area ? ', arrow keys move it' : ''}"><circle class="focus" r="13"/><circle r="10.4" fill="none" stroke="#fff" stroke-width=".9" opacity=".8"/><g class="hand"><circle cx="10.4" r="2" fill="${b.look[0]}" stroke="#fff" stroke-width=".9"/></g><g class="body" transform="scale(${b.size ? 1.15 : 1})">${ballArt(b.look[0])}</g></g>`).join('');
  for (const b of balls) { b.el = top.querySelector(`[data-b="${b.i}"]`); b.hand = b.el.querySelector('.hand'); b.body = b.el.querySelector('.body'); }
  guests.forEach((g, i) => { g.el = top.querySelector(`[data-g="${i}"]`); g.fill = g.el.querySelector('.fill'); g.body = g.el.querySelector('.body'); });
  top.insertAdjacentHTML('beforeend', '<g id="tags"></g>');
  $('name').textContent = level.free ? level.t : `${save.at + 1}. ${level.t}`;
  tell(level.say); knobs(); finish(false);
}

const tell = text => { if ($('msg').textContent !== text) $('msg').textContent = text; };
function finish(yes) {
  won = yes; top.classList.toggle('won', yes); $('tools').classList.toggle('won', yes);
  $('next').hidden = !yes; $('hint').disabled = !!level.free;
  if (yes) $('next').textContent = LEVELS[save.at + 1].free ? 'To the open pool' : 'Next level';
}

/* ---------- Sliders ---------- */
const words = v => v === 0 ? 'In step' : `${Math.round(Math.abs(v) / STEPS * 100)}% ${v > 0 ? 'late' : 'early'}`;
const metres = v => `${(v / 10).toFixed(1)} m`;
const notch = late => { const v = Math.round(mod1(late) * STEPS); return v > STEPS / 2 ? v - STEPS : v; };
let picked = 0;
function knobs() {
  const box = $('knobs'); box.textContent = '';
  const add = (label, colour, min, max, value, say, set) => {
    const l = document.createElement('label');
    l.innerHTML = `<span>${colour ? `<i style="background:${colour}"></i>` : ''}${label}</span><input type="range" min="${min}" max="${max}" step="1"><output></output>`;
    const [input, out] = [l.querySelector('input'), l.querySelector('output')];
    const show = () => { out.textContent = say(+input.value); input.setAttribute('aria-valuetext', out.textContent); };
    input.value = value; show();
    input.oninput = () => { set(+input.value); show(); changed(); };
    box.append(l);
  };
  if (level.fan) add('Delay per ball', '', -STEPS / 2, STEPS / 2, notch(fan), words, v => { fan = v / STEPS; balls.forEach((b, i) => b.late = mod1(i * fan)); });
  for (const b of balls) if (b.time && (!level.free || b.i === picked)) add('Timing', b.look[0], -STEPS / 2, STEPS / 2, notch(b.late), words, v => { b.late = mod1(v / STEPS); });
  if (level.pace) add('Wavelength', level.paceOf ? balls[level.paceOf].look[0] : '', ...level.pace, pace, metres, v => { pace = v; for (const b of balls) if (!b.noise) b.wl = v; });
}
function changed() { held = 0; moved = pool.t; if (looked) look(looked); }

/* ---------- Counting the waves from each ball to an animal ---------- */
function look(g) {
  looked = g;
  const lines = $('paths'), tags = $('tags');
  if (!g) { lines.textContent = tags.textContent = ''; tell(won ? level.why : level.say); return; }
  if (level.walls || level.shallows || level.fan) {
    looked = null; // the counting only works along straight, open paths
    tell(g.kind === 'frog' ? `The waves here are ${Math.round(g.now / g.need * 100)}% as high as this frog wants.` : g.ok ? 'Calm enough here. This duck is asleep.' : `The waves here are ${(g.now / g.need).toFixed(1)} times too high for this duck.`);
    return;
  }
  const seen = balls.map(b => ({ b, n: Math.hypot(b.x - g.x, b.y - g.y) / b.wl, late: b.late }));
  lines.innerHTML = seen.map(({ b }) => `<line class="path" x1="${b.x}" y1="${b.y}" x2="${g.x}" y2="${g.y}"/>`).join('');
  tags.innerHTML = seen.map(({ b, n }) => `<g class="tag" transform="translate(${clamp(b.x + (g.x - b.x) * .45, 18, W - 18)} ${b.y + (g.y - b.y) * .45})"><rect x="-17" y="-4.6" width="34" height="9.2" rx="4.6"/><text y="2.1">${n.toFixed(1)} waves</text></g>`).join('');
  if (seen.length === 1) return tell(`This wave travels ${seen[0].n.toFixed(1)} wavelengths and gets lower on the way.`);
  if (seen.length > 2) return tell('The numbers show how many wavelengths each wave travels to get here.');
  const [a, c] = seen;
  if (a.b.wl !== c.b.wl) return tell('These waves have different lengths, so they keep drifting in and out of step.');
  const gap = Math.abs(a.n + a.late - c.n - c.late), off = Math.abs(gap - Math.round(gap));
  const timed = a.late !== c.late ? ' with the timing counted in' : '';
  tell(`One wave arrives ${gap.toFixed(1)} waves after the other${timed}. ` + (off < .13 ? 'Crest meets crest, so they add up.' : off > .37 ? 'Crest meets trough, so they cancel.' : 'That is partly in step.'));
}

/* ---------- Fingers ---------- */
let drag = null;
const spot = e => { const r = top.getBoundingClientRect(); return [(e.clientX - r.x) / r.width * W, (e.clientY - r.y) / r.height * H]; };
function moveTo(o, x, y) { o.x = clamp(x, o.area[0], o.area[2]); o.y = clamp(y, o.area[1], o.area[3]); changed(); }
top.addEventListener('pointerdown', e => {
  if (drag) return;
  const [x, y] = spot(e), far = o => Math.hypot(o.x - x, o.y - y);
  const hit = [...balls, ...guests].filter(o => far(o) < 14).sort((a, b) => far(a) - far(b) - (b.area ? 6 : 0) + (a.area ? -6 : 0))[0];
  drag = { id: e.pointerId, o: hit, dx: hit ? hit.x - x : 0, dy: hit ? hit.y - y : 0, x, y, moved: false };
  try { top.setPointerCapture(e.pointerId); } catch {}
  if (!hit) { pool.poke(x, y, 1.6); plop(); if (looked) look(null); }
  else if (level.free && balls.includes(hit)) { picked = hit.i; knobs(); }
});
top.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const [x, y] = spot(e);
  if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 2.5) return;
  drag.moved = true;
  if (!drag.o) { if (Math.hypot(x - drag.x, y - drag.y) > 5) { pool.poke(x, y, .5); drag.x = x; drag.y = y; } }
  else if (drag.o.area) moveTo(drag.o, x + drag.dx, y + drag.dy);
});
const drop = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const { o, moved: far } = drag; drag = null;
  if (e.type === 'pointerup' && o && !far && guests.includes(o)) look(looked === o ? null : o);
};
top.addEventListener('pointerup', drop); top.addEventListener('pointercancel', drop);
top.addEventListener('keydown', e => {
  const el = e.target.closest('[data-b],[data-g]'); if (!el) return;
  const o = el.dataset.b ? balls[el.dataset.b] : guests[el.dataset.g], d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d && o.area) { e.preventDefault(); const k = e.shiftKey ? 5 : 1; moveTo(o, o.x + d[0] * k, o.y + d[1] * k); }
  else if ((e.key === 'Enter' || e.key === ' ') && guests.includes(o)) { e.preventDefault(); look(looked === o ? null : o); }
  else if ((e.key === 'Enter' || e.key === ' ') && level.free) { e.preventDefault(); picked = o.i; knobs(); }
});

/* ---------- Every frame ---------- */
const put = (el, x, y, more = '') => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})${more}`);
let last = 0, owed = 0;
function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (time - last) / 1000 || 0); last = time;
  owed += dt * RATE;
  while (owed >= 1) { pool.step(balls); owed--; }

  for (const b of balls) {
    const up = Math.sin(b.turn || 0);
    put(b.el, b.x, b.y, level.fan ? ' scale(.56)' : ''); b.hand.setAttribute('transform', `rotate(${((b.turn || 0) * 57.2958 % 360).toFixed(1)})`);
    b.body.setAttribute('transform', `scale(${((b.size ? 1.18 : 1) * (1 + up * .11)).toFixed(3)})`);
  }
  for (const g of guests) {
    const h = pool.height(g.x, g.y), sx = pool.height(g.x + 3, g.y) - pool.height(g.x - 3, g.y), sy = pool.height(g.x, g.y + 3) - pool.height(g.x, g.y - 3);
    g.now = pool.strength(g.x, g.y);
    const slack = g.ok ? 1.04 : 1, frog = g.kind === 'frog', ok = frog ? g.now * slack >= g.need : g.now <= g.need * slack; // a little slack stops flicker
    const full = frog ? clamp(g.now / g.need, 0, 1) : ok ? 0 : clamp(.1 + (g.now / g.need - 1) / 2.2, .1, 1);
    put(g.el, g.x, g.y);
    put(g.body, clamp(sx * 2, -3, 3), clamp(sy * 2 - h * 1.2, -4, 4), ` rotate(${clamp(sx * 22, -28, 28).toFixed(1)}) scale(${clamp(1 + h * .07, .85, 1.2).toFixed(3)})`);
    g.fill.setAttribute('stroke-dasharray', `${(full * ROUND).toFixed(1)} ${ROUND}`);
    if (ok !== g.ok || !g.named) {
      if (!frog && !ok && g.ok && time > g.quiet) { quack(); g.quiet = time + 2500; }
      g.ok = ok; g.named = true; g.el.classList.toggle('ok', ok);
      g.el.setAttribute('aria-label', frog ? `Frog, ${ok ? 'has its surf' : 'wants higher waves'}` : `Duck, ${ok ? 'asleep' : 'awake, wants calm water'}`);
    }
    if (frog && ok && g.high <= 0 && h > 0) ribbit(guests.indexOf(g));
    g.high = h;
  }

  if (!won && !level.free) {
    const good = pool.t > RATE * 5 && !(drag && drag.moved) && guests.every(g => g.ok);
    held = good ? held + dt : 0;
    if (good && held > .5 && !looked) tell('That looks right. Wait for the waves to settle.');
    else if (!good && $('msg').textContent.startsWith('That looks right')) tell(level.say);
    if (held > 2.6 && pool.t - moved > RATE * 5.5) { // by then the last change has crossed the whole pool
      if (!save.done[save.at]) { save.done[save.at] = 1; keep(); }
      look(null); finish(true); tell(level.why); cheer();
      for (const g of guests) if (g.kind === 'frog') pool.poke(g.x, g.y, 1.2);
    }
  }
  map += ((save.map ? 1 : 0) - map) * Math.min(1, dt * 7);
  if (draw) draw(pool, level, [...balls.map(b => [b.x, b.y, level.fan ? 4.3 : 7.6]), ...guests.map(g => [g.x, g.y, 7])], map < .004 ? 0 : map, time / 1000);
}

/* ---------- Buttons ---------- */
$('reset').onclick = () => open(save.at);
$('next').onclick = () => { open(save.at + 1); };
$('mapB').onclick = () => { save.map = !save.map; keep(); mapLabel(); if (save.map) tell('Map: dark is calm, yellow is surf.'); else if (!looked) tell(level.say); };
const mapLabel = () => $('mapB').setAttribute('aria-pressed', save.map);
$('hint').onclick = () => { // put one thing where the solution has it
  const s = level.s, own = level.paceOf || balls.findIndex(b => !b.noise);
  const said = text => { knobs(); changed(); look(null); tell(text); };
  if (level.pace && pace !== s[own][2]) { pace = s[own][2]; for (const b of balls) if (!b.noise) b.wl = pace; return said('That is a wavelength that works.'); }
  for (const b of balls) if (b.area && Math.hypot(b.x - s[b.i][0], b.y - s[b.i][1]) > 1) { b.x = s[b.i][0]; b.y = s[b.i][1]; return said(`The ${b.look[1].toLowerCase()} ball is in a good place now.`); }
  if (level.fan && notch(fan) !== notch(s[1][3])) { fan = s[1][3]; balls.forEach((b, i) => b.late = mod1(i * fan)); return said('That delay works. See how the crests line up in the beam.'); }
  for (const b of balls) if (b.time && notch(b.late) !== notch(s[b.i][3])) { b.late = mod1(notch(s[b.i][3]) / STEPS); return said(`The ${b.look[1].toLowerCase()} ball has the right timing now.`); }
  tell('Everything is in place. Give the waves a moment.');
};
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); ribbit(0); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };

$('levelsB').onclick = () => {
  $('list').innerHTML = [...new Set(LEVELS.map(l => l.ch))].map(ch => (ch === 'Open pool' ? '<h3>Just play</h3>' : `<h3>${ch}</h3>`) + `<div>${LEVELS.map((l, i) => l.ch !== ch ? '' :
    `<button data-n="${i}" class="${save.done[i] ? 'done' : ''} ${l.free ? 'wide' : ''}" ${i === save.at ? 'aria-current="true"' : ''} ${l.free ? '' : `aria-label="Level ${i + 1}, ${l.t}${save.done[i] ? ', solved' : ''}"`}>${l.free ? 'Open pool' : i + 1}</button>`).join('')}</div>`).join('');
  $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); open(+b.dataset.n); } };
$('helpB').onclick = () => { $('help').showModal(); $('help').scrollTop = 0; };
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d || e.target.classList.contains('close')) d.close(); };

const pic = (art, cls = '') => `<svg class="${cls}" viewBox="-14 -14 28 28" width="64" height="64" aria-hidden="true">${art}</svg>`;
$('parts').innerHTML = [
  [pic(`<circle class="ring" r="${RING}"/><circle class="fill" style="stroke:#fff" r="${RING}"/>${frogArt}`, 'frog ok'), 'Frogs want high waves. Fill their ring.'],
  [pic(`<circle class="ring" r="${RING}"/>${duckArt}`, 'duck ok'), 'Ducks want calm water. Empty their ring.'],
  [pic(`<circle r="10.4" fill="none" stroke="#fff" stroke-width=".9"/><circle cx="10.4" r="2" fill="#ff5b45" stroke="#fff" stroke-width=".9"/>${ballArt('#ff5b45')}`), 'Balls make the waves. The dot goes round once per beat. If two dots point the same way, the balls are in step. A dashed outline shows where you can drag a ball.'],
  [pic('<path d="M-14 4Q-10.5 -8 -7 4T0 4T7 4T14 4" fill="none" stroke="#fff" stroke-width="2"/><path d="M-10.5 -7H3.500M-10.5 -9V-5M3.5 -9V-5" stroke="#ffc832" stroke-width="1.6"/>'), 'Wavelength is the distance from one crest to the next.'],
  [pic('<rect x="-14" y="-14" width="28" height="28" fill="#1a0d54"/><path d="M-14 -9C-4 -4 4 -4 14 -9M-14 9C-4 4 4 4 14 9" stroke="#fff29e" stroke-width="7" fill="none"/>'), 'The map shows how high the waves get at each spot. Dark is calm, yellow is surf.'],
  [pic('<path class="path" d="M-11 11L8 -8"/><g class="tag" transform="translate(0 1)"><rect x="-10" y="-4.6" width="20" height="9.2" rx="4.6"/><text y="2.1">2.5</text></g>'), 'Tap a frog or duck to count the waves that travel to it. Tap the water to make a splash.'],
].map(([svg, text]) => `<li>${svg}<span>${text}</span></li>`).join('');

/* ---------- Sound ---------- */
let ctx;
function audio() {
  if (!save.sound) return;
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {}
}
for (const t of ['pointerup', 'click', 'keydown']) document.addEventListener(t, audio); // iPhone only allows sound after a finger lifts
function tone(from, to, at, len, vol, type = 'sine') {
  if (!ctx || !save.sound || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
const ribbit = i => { const f = [392, 523.25, 659.25][i % 3]; tone(f, f * 1.01, 0, .28, .09); tone(f * 4, f * 4, 0, .07, .02); };
const quack = () => { for (const at of [0, .13]) { tone(520, 300, at, .11, .05, 'sawtooth'); tone(1040, 640, at, .1, .025, 'square'); } };
const plop = () => tone(320, 900, 0, .09, .08);
const cheer = () => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, f, .1 + i * .09, .7, .1, 'triangle'));

if (!draw) { $('pool').classList.add('plain'); }
soundLabel(); mapLabel(); open(save.at);
if (!draw) tell('This browser can’t draw the water (it needs WebGL 2). A newer browser will show it.');
requestAnimationFrame(frame);
}
