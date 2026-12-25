import { newRun, step, segAt, middle, DT, SEG, TOP, TIERS } from './engine.js';
import { PLACES } from './places.js';
import { makeView } from './view.js';
import * as sound from './sound.js';
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- What is remembered on this device ---------- */
let save = { best: 0, weddings: {}, sound: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem('piece-of-cake') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('piece-of-cake', JSON.stringify(save)); } catch {} };
sound.set(save.sound);

const view = makeView($('view'), calm);
let g, mode = 'title', clock = 0, warned = 0, callT = 0;
/* ---------- The card: before, between and after trips ---------- */
const PARTY = { lighthouse: 'the lighthouse', boat: 'the wedding boat', castle: 'the castle', chalet: 'the ski chalet' };
function map(route) {
  const X = p => 26 + p.row * 80, Y = p => 58 + (p.col - p.row / 2) * 29, dot = PLACES.map((p, i) => ({ p, i, x: X(p), y: Y(p) })), way = [], done = route || [];
  for (const a of dot) for (const b of dot) if (b.p.row === a.p.row + 1 && (b.p.col === a.p.col || b.p.col === a.p.col + 1)) { const used = done.some((r, k) => r === a.i && done[k + 1] === b.i); way[used ? 'push' : 'unshift'](`<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${used ? '#d7264f' : '#cdbf9f'}" stroke-width="${used ? 5 : 3}"/>`); }
  const spots = dot.map(({ p, i, x, y }) => { const been = done.includes(i), won = p.party && save.weddings[p.id] !== undefined; return p.party
    ? `<circle cx="${x}" cy="${y}" r="11" fill="${won ? '#d7264f' : '#fff'}" stroke="${been ? '#d7264f' : '#12343b'}" stroke-width="2.5"/><path d="M${x} ${y + 5.5}c-10-7-5-12 0-8c5-4 10 1 0 8z" fill="${won ? '#fff' : '#cdbf9f'}"/>`
    : `<circle cx="${x}" cy="${y}" r="7" fill="${p.id === 'lemons' ? '#ffd52e' : p.id === 'lavender' ? '#8e68c4' : p.id === 'vines' ? '#66913f' : p.sea[0]}" stroke="${been ? '#d7264f' : '#12343b'}" stroke-width="${been ? 4 : 2.5}"/>`; }).join('');
  const n = Object.keys(save.weddings).length;
  $('map').innerHTML = `<g fill="none" stroke-linecap="round">${way.join('')}</g>${spots}<text x="10" y="14">Start</text><text x="10" y="110">${n ? `${n} of 4 weddings reached` : 'Four weddings to reach'}</text>`;
  $('map').setAttribute('aria-label', route ? `You drove through ${route.map(i => PLACES[i].t).join(', ')}.` : `A road map with ten places and four weddings, ${n} reached.`);
}
let typing = false;
function card(head, text, go, { route, keys, quit } = {}) {
  $('head').textContent = head; $('text').textContent = text; $('go').textContent = go; $('keys').textContent = keys || ''; $('keys').hidden = !keys; $('quit').hidden = !quit; $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; map(route);
  document.body.classList.add('menu'); $('title').hidden = mode !== 'title'; $('pause').hidden = true; $('fork').hidden = true; letGo(); if (typing) $('go').focus({ preventScroll: true });
}
const HOWTO = () => matchMedia('(pointer: coarse)').matches ? 'Slide your thumb on the wheel to steer. The car speeds up by itself.' : 'Steer with the arrow keys and brake with the space bar. The car speeds up by itself.';
function title() { mode = 'title'; demo(); $('time').textContent = ''; card('Five tiers, one very small car', `Get the cake to a wedding before the clock runs out. Brake for sharp bends, or it topples.${save.best ? ` Your best is ${save.best.toLocaleString('en')}.` : ''}`, 'Drive', { keys: HOWTO() }); }
function demo() { g = newRun(7, 0); view.reset(0); }
function start() {
  sound.wake(); g = newRun((Date.now() & 0xffffff) | 1); view.reset(0); sound.rewind(); mode = 'drive'; warned = 99; acc = 0; document.body.classList.remove('menu'); $('pause').hidden = false; document.activeElement?.blur?.(); view.resize(); hud(); call(PLACES[0].t, 'Go left or right at the fork');
}
function pause() { if (mode !== 'drive') return; mode = 'pause'; sound.drive(0, TOP, 0, false, 0, false); card('Paused', PLACES[g.place].t, 'Carry on', { route: g.route, quit: true, keys: HOWTO() }); }
function carryOn() { sound.wake(); mode = 'drive'; document.body.classList.remove('menu'); $('pause').hidden = false; document.activeElement?.blur?.(); view.resize(); }
function over() {
  const points = Math.round(g.score), record = points > save.best, P = PLACES[g.place]; save.best = Math.max(save.best, points); mode = 'over';
  const tail = `You scored ${points.toLocaleString('en')}${record ? ', your best so far' : `. Your best is ${save.best.toLocaleString('en')}`}.`;
  if (g.state === 'end') {
    const first = save.weddings[P.id] === undefined; save.weddings[P.id] = Math.max(save.weddings[P.id] ?? 0, g.tiers);
    const verdict = ['You bring a plate and some crumbs. They still hug you.', 'One tier is left. The guests get a forkful each.', 'Two tiers are left. Nobody asks about the rest.', 'Three tiers made it, and everybody gets a slice.', 'Four tiers! The bride has already had a cherry.', 'All five tiers, not a cherry out of place!'][g.tiers];
    card(`You made it to ${PARTY[P.party]}`, `${verdict} ${tail}`, first && Object.keys(save.weddings).length < 4 ? 'Drive to another' : 'Drive again', { route: g.route });
  } else card('They cut a cheese instead', `Time ran out in ${P.t.replace('The ', 'the ')}. ${tail}`, 'Drive again', { route: g.route });
  keep();
}
$('go').onclick = () => { if (mode === 'pause') carryOn(); else start(); };
$('quit').onclick = title; $('pause').onclick = pause;
$('sound').onclick = () => { save.sound = !save.sound; keep(); sound.set(save.sound); if (save.sound) sound.wake(); $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; };

/* ---------- Steering ---------- */
const keys = {}; let thumb = null, startX = 0, slide = 0, keyed = 0, foot = false;
function letGo() { for (const k in keys) keys[k] = false; thumb = null; slide = keyed = 0; foot = false; $('brake').classList.remove('down'); }
for (const id of ['wheel', 'view']) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { if (mode !== 'drive' || thumb !== null) return; e.preventDefault(); sound.wake(); thumb = e.pointerId; startX = e.clientX; slide = 0; try { el.setPointerCapture(thumb); } catch {} });
  el.addEventListener('pointermove', e => { if (e.pointerId !== thumb) return; const d = e.clientX - startX, far = 58; if (Math.abs(d) > far) startX = e.clientX - Math.sign(d) * far; const t = clamp(d / far, -1, 1); slide = Math.sign(t) * Math.pow(Math.abs(t), 1.25); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, e => { if (e.pointerId === thumb) { thumb = null; slide = 0; } });
}
const press = v => { foot = v; $('brake').classList.toggle('down', v); };
$('brake').addEventListener('pointerdown', e => { e.preventDefault(); try { $('brake').setPointerCapture(e.pointerId); } catch {} press(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('brake').addEventListener(k, () => press(false));
for (const id of ['dash', 'view']) { $(id).addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $(id).oncontextmenu = e => e.preventDefault(); }
document.addEventListener('gesturestart', e => e.preventDefault());
const NAMES = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'b', s: 'b', ' ': 'b' };
addEventListener('keydown', e => {
  typing = true; if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'p' || k === 'Escape') { if (mode === 'drive') pause(); else if (mode === 'pause') carryOn(); return; }
  if (mode === 'drive' && NAMES[k]) { keys[NAMES[k]] = true; if (NAMES[k] === 'b') press(true); e.preventDefault(); }
});
addEventListener('keyup', e => { const k = NAMES[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { keys[k] = false; if (k === 'b') press(false); } });
addEventListener('pointerdown', () => { typing = false; }, true);
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.sleep(); } else if (mode === 'drive') sound.wake(); });

/* ---------- What the road says ---------- */
function call(big, small = '', secs = 2.2) { $('call').firstElementChild.textContent = big; $('call').lastElementChild.textContent = small; $('call').classList.add('show'); callT = secs; }
function plus(text) { const el = $('plus'), at = view.car; if (!at) return; el.textContent = text; el.classList.remove('go'); void el.offsetWidth; const x = clamp(at.x + (at.x > $('view').clientWidth / 2 ? -1.35 : .9) * at.s - (at.x > $('view').clientWidth / 2 ? 60 : 0), 8, $('view').clientWidth - 130); el.style.transform = `translate(${x}px, ${at.y - 1.9 * at.s}px)`; el.classList.add('go'); }
function tell([what, a, b]) {
  if (what === 'close') { sound.play.close(b); plus(`Close! +${a}`); }
  if (what === 'hit') { sound.play.hit(); view.kick(.8); view.puff(g); navigator.vibrate?.(40); } if (what === 'crash') { sound.play.crash(); view.kick(1.2); view.puff(g); navigator.vibrate?.(80); }
  if (what === 'scrape') sound.play.scrape();
  if (what === 'drop') { sound.play.drop(); view.lose(g, b); plus(a === 'lean' ? 'Too fast!' : 'Oh no!'); }
  if (what === 'turn') call(PLACES[a].t, 'This way', 1.6);
  if (what === 'check') { sound.play.check(); call(`+${a} seconds`, b ? 'The village baker adds a tier' : 'Not a crumb lost'); }
  if (what === 'finish') { sound.play.bells(); call('Here comes the cake', `${Math.floor(g.left)} seconds to spare`, 4); } if (what === 'late') { sound.play.late(); call('Too late', '', 4); }
  if (what === 'arrived' || what === 'stopped') { done = what === 'arrived' ? 1.6 : .7; }
}
let done = 0; const shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
{ let d = ''; for (let i = 0; i <= 5; i++) { const a = Math.PI * (1 - i / 5 * .96 - .02), p = r => `${(60 + Math.cos(a) * r).toFixed(1)} ${(66 - Math.sin(a) * r).toFixed(1)}`; d += `M${p(38)}L${p(47)}`; } $('marks').setAttribute('d', d); }
function hud() {
  const t = Math.ceil(g.time); put('time', String(t)); $('time').classList.toggle('low', t <= 10 && g.state === 'go'); put('score', Math.round(g.score).toLocaleString('en')); put('speed', `${Math.round(g.v * 3.6)} km/h`);
  $('needle').setAttribute('transform', `rotate(${(-88 + clamp(g.v / TOP, 0, 1.03) * 172).toFixed(1)} 60 66)`); $('rim').setAttribute('transform', `rotate(${(input.steer * 80).toFixed(1)})`);
  const a = g.from, b = g.finish < Infinity ? g.finish : g.fork, leg = PLACES[g.segs[g.from].p].row, p = clamp((g.z / SEG - a) / (b - a), 0, 1); $('way').firstElementChild.style.transform = `scaleX(${((leg + p) / 4).toFixed(4)})`;
  const near = g.state === 'go' && !g.side && g.z > (g.fork - 95) * SEG && g.fork < Infinity; if (near === $('fork').hidden) { $('fork').hidden = !near; if (near) { const P = PLACES[g.place], n = c => PLACES.find(q => q.row === P.row + 1 && q.col === c).t; $('goleft').textContent = n(P.col); $('goright').textContent = n(P.col + 1); $('call').classList.remove('show'); } }
  if (near) { const right = g.x > segAt(g, g.z).base; $('goleft').classList.toggle('on', !right); $('goright').classList.toggle('on', right); }
}

/* ---------- Clock ---------- */
const input = { steer: 0, brake: false }; let then = 0, acc = 0;
function tick(dt) {
  if (mode === 'drive') {
    const want = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); keyed += clamp(want - keyed, -dt * (want ? 6 : 9), dt * (want ? 6 : 9)); input.steer = clamp(slide + keyed, -1, 1); input.brake = foot;
    acc += dt; while (acc >= DT) { acc -= DT; step(g, input); } if (g.events.length) g.events.splice(0).forEach(tell);
    const left = Math.ceil(g.time); if (g.state === 'go' && left <= 10 && left < warned) sound.play.tick(); warned = left;
    if (done > 0 && (done -= dt) <= 0) over(); if (mode === 'drive') hud();
    sound.drive(g.v, TOP, g.grip, input.brake, g.rough, mode === 'drive'); sound.music(g.state === 'go', PLACES[g.place].row, g.time < 12);
  } else if (mode === 'title') {
    /* The car drives itself behind the title, slowly, with an empty road. */
    const s = segAt(g, g.z), hold = s.bend * g.v * g.v * .3 / 10.5; input.steer = clamp((middle(g, g.z, g.side || 1) - g.x) * .2 + hold, -1, 1); input.brake = g.v > 24; g.time = 99; g.cars = []; g.next = 99; acc += dt; while (acc >= DT) { acc -= DT; step(g, input); } g.events.length = 0; if (g.state !== 'go') demo();
  }
  if (callT > 0 && (callT -= dt) <= 0) $('call').classList.remove('show');
  if (mode !== 'pause' && !(mode === 'title' && calm)) view.tick(g, dt, input.steer);
}
function frame(now) { const dt = then ? Math.min(.05, (now - then) / 1000) : 0; then = now; tick(dt); view.draw(g, { brake: input.brake || g.state === 'end' && g.v > 1 }); requestAnimationFrame(frame); }
new ResizeObserver(() => { view.resize(); view.draw(g); }).observe($('view'));
title(); view.resize(); requestAnimationFrame(frame);
if (/^(localhost|127\.)/.test(location.hostname)) window.game = { get g() { return g; }, set g(v) { g = v; }, start, tick, draw: () => view.draw(g, {}), get mode() { return mode; }, view, over, pause, title };
