'use strict';
{
const $ = id => document.getElementById(id), { key, ends, between, terms } = Grid;
const { box, disc, line, word, glow, mix, cached } = Art;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), FREE = LEVELS.length;
const NAME = { house: 'house', cafe: 'café', cinema: 'cinema', hospital: 'hospital', church: 'church', tree: 'tree', tower: 'tower', museum: 'museum', stadium: 'stadium', train: 'train', wheel: 'big wheel' };
const FREEKINDS = [['house', 2], ['cafe', 2], ['cinema', 3], ['tree', 1, 80], ['church', 3], ['museum', 5], ['hospital', 4], ['tower', 3, 240, 1, 2], ['train', 4, 120, 2], ['wheel', 4, 240, 2, 2]];

/* ---------- What is remembered on this device ---------- */
let save = { at: 0, done: {}, sound: true, table: null };
try { save = { ...save, ...JSON.parse(localStorage.getItem('live-wire') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('live-wire', JSON.stringify(save)); } catch {} };

/* ---------- The level ---------- */
let level, parts, wires, state, now, no, past, won, ghosts, cuts, cursor = null, T0 = 0;
let bright = [], sparks = [], bolt = null, party = null;

function start(n) {
  save.at = Math.max(0, Math.min(FREE, n | 0)); keep();
  const free = save.at === FREE;
  if (free) {
    const t = save.table || { parts: [{ k: 'src', x: 2, y: 5, w: 1, v: 240, max: 10 }, { k: 'load', kind: 'house', x: 2, y: 3, w: 1, h: 1, a: 2, v: 240 }], wires: [] };
    level = { t: 'Empty city', cols: 6, rows: 6, cable: Infinity, parts: t.parts, say: 'Use the yellow buttons to add things, then wire them up. Drag a building to move it, or off the map to remove it.' };
    wires = new Set(t.wires);
  } else { level = LEVELS[save.at]; wires = new Set((level.old || []).flatMap(Grid.path)); }
  parts = level.parts; state = {}; past = []; won = false; ghosts = []; cuts = []; party = null; bolt = null; sparks = []; cursor = null;
  bright = parts.map(() => 0); now = null;
  if (save.at === 0 && !save.done[0]) ghosts = level.s.flatMap(Grid.path);
  $('name').textContent = free ? level.t : `${save.at + 1}. ${level.t}`;
  $('add').hidden = $('hint').disabled = !free; $('hint').disabled = free; $('reset').textContent = free ? 'Clear' : 'Reset';
  size(); change();
}
const setMsg = t => { t = t.replace(/(\d) ([AVΩ×+])/g, '$1\u00a0$2'); if ($('msg').textContent !== t) $('msg').textContent = t; };
const amps = v => `${+Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0)} A`, volts = v => `${Math.round(Math.abs(v))} V`;
const cap = s => s[0].toUpperCase() + s.slice(1);

/* After every change of a cable or a switch: solve, make the noises, say what is going on. */
function change(quiet) {
  const old = now;
  no = Grid.taken(level, parts);
  now = Grid.solve(parts, wires, state); T0 = performance.now();
  parts.forEach((p, i) => {
    const a = old?.parts[i], b = now.parts[i]; if (!old || quiet) return;
    if (b.blown && !a?.blown) burst(i);
    else if (p.k === 'load' && b.is === 'lit' && a?.is !== 'lit') chime(now.parts.filter(q => q.is === 'lit').length - 1);
  });
  if (save.at === FREE) { save.table = { parts, wires: [...wires] }; keep(); }
  labels(); wake();
}
/* What the player should know right now. Called when a move is finished. */
function settle() {
  const wrong = save.at === FREE ? { why: 'free' } : Grid.judge(level, wires);
  if (!wrong && !won) win();
  if (won) { setMsg(level.why); labels(); return; }
  const lit = now.parts.some(q => q.is === 'lit');
  if (!past.length && save.at !== FREE) { setMsg(level.say); return; }
  const b = [...now.blown.keys()][0], p = parts[b], q = now.blown.get(b);
  if (p) {
    if (p.k === 'load') setMsg(`The ${NAME[p.kind]} burnt out. It got ${volts(q.v)} and is made for ${p.v}.`);
    else if (q.i > 150) setMsg(`Short circuit! The current found a way round that skips the buildings, and ${p.k === 'fuse' ? `the ${p.a} A fuse blew` : 'the power tripped'}.`);
    else if (p.k === 'fuse') setMsg(`The ${p.a} A fuse blew. ${amps(q.i)} went through it.`);
    else setMsg(`The power tripped at ${amps(q.i)}. It can give ${p.max} A at most.`);
  } else {
    const dim = parts.findIndex((p, i) => p.k === 'load' && now.parts[i].is === 'dim');
    if (dim >= 0 && !(wrong.why === 'case')) setMsg(`The ${NAME[parts[dim].kind]} is dim. It gets ${volts(now.parts[dim].v)} and needs ${parts[dim].v}.`);
    else if (wrong.why === 'case') setMsg(wrong.c.t);
    else if (wrong.why === 'guard') setMsg(`The ${NAME[parts[wrong.i].kind]} is lit, but it is not behind a fuse.`);
    else setMsg(save.at === 0 && wires.size && !lit ? 'Nothing yet. The current needs a way there and a way back.' : level.say);
  }
  labels();
}
function win() {
  won = true; ghosts = []; cuts = []; save.done[save.at] = 1; keep();
  if (parts.some((p, i) => p.k === 'load' && now.parts[i].is !== 'lit')) { // solved while a switch was off: show it lit
    state = {}; change(1);
    if (!now.parts.some(q => q.is === 'lit')) { state = { [parts.findIndex(p => p.k === 'two')]: 1 }; change(1); }
  }
  party = { t: performance.now() }; fanfare(); wake();
}
function labels() {
  const free = save.at === FREE, left = level.cable - wires.size;
  $('spool').textContent = free ? '' : `Cable left: ${left}`; $('spool').classList.toggle('out', left <= 0);
  $('next').hidden = !won; $('undo').hidden = $('reset').hidden = $('hint').hidden = won; $('next').textContent = save.at < FREE - 1 ? 'Next level' : 'Build your own city';
  $('undo').disabled = !past.length ; $('hint').disabled = free; $('reset').disabled = !free && !past.length;
}
const remember = () => { past.push({ w: new Set(wires), p: parts.map(p => ({ ...p })) }); if (past.length > 200) past.shift(); };

function lay(k) {
  if (wires.has(k)) return false;
  if (wires.size >= level.cable) { setMsg('Out of cable. Tap a piece to cut it and get it back.'); thud(); return false; }
  wires.add(k); ghosts = ghosts.filter(g => g !== k); tick(); return true;
}
const cut = k => { wires.delete(k); cuts = cuts.filter(c => c !== k); snip(); };

function tapPart(i) {
  const p = parts[i], q = now.parts[i], b = now.parts[i].blown;
  if (p.k === 'sw' || p.k === 'two' || p.storm) {
    if (p.k === 'two') state[i] = state[i] ? 0 : 1; else state[i] = !state[i];
    if (p.storm && state[i]) { bolt = { i, t: performance.now(), seed: Math.random() }; zap(); } else click();
    change(); settle(); return;
  }
  if (p.k === 'load') setMsg(b ? `This ${NAME[p.kind]} burnt out: ${volts(b.v)} is too much for it. It wants ${p.v} V.` : `${cap(NAME[p.kind])}: ${volts(q.v)} and ${amps(q.i)}. It wants ${p.v} V, and then takes ${p.a} A.`);
  else if (p.k === 'src') setMsg(b ? `This tripped at ${amps(b.i)}. Change the cables to reset it.` : `${p.w > 1 ? 'Power station' : p.gen ? 'Generator' : 'Battery'}: ${p.v} V, and ${amps(q.i)} ${q.i < -.05 ? 'is pushed backwards through it' : 'comes out of it'}. It trips above ${p.max} A.`);
  else if (p.k === 'fuse') setMsg(b ? `This ${p.a} A fuse blew at ${amps(b.i)}. Change the cables to replace it.` : `Fuse: ${amps(q.i)} goes through it. It blows above ${p.a} A.`);
  else if (p.k === 'trafo') setMsg(`Transformer: ${volts(q.v)} and ${amps(q.i)} on the left, ${volts(q.v2)} and ${amps(q.i2)} on the right.`);
  else setMsg(`${p.k === 'res' ? 'Resistor' : 'Old line'} of ${p.r} ohms: ${amps(q.i)} goes through it, and it takes ${volts(q.v)}.`);
}

/* ---------- Fingers ---------- */
const canvas = $('city'), g = canvas.getContext('2d');
let W = 1, H = 1, S = 60, ox = 0, oy = 0, dpr = 1, drag = null;
const spot = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - ox) / S, (e.clientY - r.top - oy) / S]; };
const inside = (x, y) => x >= 0 && y >= 0 && x <= level.cols && y <= level.rows;
const partOn = k => parts.findIndex(p => { const t = terms(p); return p.k !== 'two' && p.k !== 'trafo' && (p.w || 1) === 1 && between(...t[0], ...t[1]) === k; });
function nearEdge(x, y) {
  let best = null, d = .3;
  const X = Math.round(x), Y = Math.round(y), i = Math.floor(x), j = Math.floor(y);
  for (const [k, q] of [[key(i, Y, 0), Math.abs(y - Y)], [key(X, j, 1), Math.abs(x - X)]]) { const e = ends(k); if (q < d && inside(e[0], e[1]) && inside(e[2], e[3])) { d = q; best = k; } }
  return best;
}
function partAt(x, y, room = 0) {
  const e = nearEdge(x, y), small = e === null ? -1 : partOn(e);
  if (small >= 0 && parts[small].k !== 'load' && parts[small].k !== 'src') return small;
  return parts.findIndex(p => Grid.cells(p).some(([a, b]) => x > a + room && x < a + 1 - room && y > b + room && y < b + 1.15));
}
canvas.addEventListener('pointerdown', e => {
  if (drag) return;
  audio(); cursor = null;
  const [x, y] = spot(e), node = [Math.max(0, Math.min(level.cols, Math.round(x))), Math.max(0, Math.min(level.rows, Math.round(y)))];
  drag = { id: e.pointerId, x, y, node, moved: false, trail: [] };
  if (save.at === FREE) { const i = partAt(x, y, .14); if (i >= 0) drag.part = { i, x: parts[i].x, y: parts[i].y }; }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return;
  const [x, y] = spot(e);
  if (!drag.moved) { if (Math.hypot(x - drag.x, y - drag.y) * S < 9) return; drag.moved = true; if (!won) remember(); }
  if (won) return;
  if (drag.part) return movePart(x, y);
  const before = wires.size + [...wires].reduce((a, b) => a + b, 0);
  for (let n = 0; n < 24; n++) {
    const [a, b] = drag.node, dx = x - a, dy = y - b, tries = Math.abs(dx) > Math.abs(dy) ? [[Math.sign(dx), 0, dx], [0, Math.sign(dy), dy]] : [[0, Math.sign(dy), dy], [Math.sign(dx), 0, dx]];
    if (!tries.some(([p, q, d]) => Math.abs(d) > .6 && step(a + p, b + q))) break;
  }
  if (before !== wires.size + [...wires].reduce((a, b) => a + b, 0)) change();
});
function step(c, d) { // take the cable from drag.node to its neighbour c, d
  const [a, b] = drag.node; if (!inside(c, d)) return false;
  const k = between(a, b, c, d), last = drag.trail[drag.trail.length - 1];
  if (last && last.k === k) { if (last.laid) cut(k); drag.trail.pop(); drag.node = [c, d]; return true; } // back the way it came
  let laid = false;
  if (no.has(k)) { if (partOn(k) < 0) return false; } // through a building or a fuse, and on from its other end
  else if (!wires.has(k)) { if (!lay(k)) return false; laid = true; }
  drag.trail.push({ k, laid }); drag.node = [c, d];
  return true;
}
function up(e, cancelled) {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag; drag = null;
  if (d.moved) {
    if (won) return;
    if (d.part && d.part.off) { parts.splice(d.part.i, 1); bright.splice(d.part.i, 1); state = {}; change(); }
    if (!d.part && !d.trail.some(t => t.laid)) past.pop();
    settle(); return;
  }
  if (cancelled) return;
  tapAt(d.x, d.y);
}
function tapAt(x, y) {
  const k = nearEdge(x, y), i = partAt(x, y);
  if (k !== null && !no.has(k) && !won && (wires.has(k) || i < 0)) { remember(); const had = wires.has(k); if (had) cut(k); else if (!lay(k)) { past.pop(); return; } change(); settle(); } else if (i >= 0) tapPart(i);
}
canvas.addEventListener('pointerup', e => up(e)); canvas.addEventListener('pointercancel', e => up(e, true));
canvas.addEventListener('keydown', e => {
  const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], tap = e.key.toLowerCase() === 't';
  if (!by && !tap && e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault(); audio();
  if (!cursor) { cursor = { x: terms(parts[0])[0][0], y: terms(parts[0])[0][1], pen: false }; if (by) { wake(); return; } }
  if (e.key === 'Enter' || e.key === ' ') cursor.pen = !cursor.pen && !won;
  else if (tap) { // the part whose terminal is here, or whose block is up and to the right
    const i = parts.findIndex(p => terms(p).some(t => t[0] === cursor.x && t[1] === cursor.y)); if (i >= 0) tapPart(i);
  } else {
    const x = cursor.x + by[0], y = cursor.y + by[1]; if (!inside(x, y)) return;
    const k = between(cursor.x, cursor.y, x, y);
    if (cursor.pen && !no.has(k)) { remember(); if (wires.has(k)) cut(k); else if (!lay(k)) { past.pop(); return; } change(); settle(); if (won) cursor.pen = false; }
    cursor.x = x; cursor.y = y;
  }
  wake();
});
canvas.addEventListener('blur', () => { cursor = null; wake(); });

/* ---------- Building in the empty city ---------- */
function fits(p, i) {
  if (!terms(p).every(t => inside(...t)) || !Grid.cells(p).every(([x, y]) => x >= 0 && y >= 0 && x < level.cols && y < level.rows)) return false;
  const rest = parts.filter((_, j) => j !== i), a = Grid.taken(level, [p]), b = Grid.taken(level, rest), c = new Set(rest.flatMap(Grid.cells).map(String));
  const mid = q => (q.w || 1) > 1 ? [String([q.x + 1, q.y])] : [], ts = q => terms(q).map(String);
  return ![...a].some(k => b.has(k)) && !Grid.cells(p).some(q => c.has(String(q))) && !rest.some(q => mid(q).some(m => ts(p).includes(m)) || mid(p).some(m => ts(q).includes(m)));
}
const clear = p => { for (const k of Grid.taken(level, [p])) wires.delete(k); };
function movePart(x, y) {
  const d = drag.part, p = parts[d.i], was = [p.x, p.y];
  d.off = x < -.3 || y < -.3 || x > level.cols + .3 || y > level.rows + .3; wake();
  const nx = Math.round(d.x + x - drag.x), ny = Math.round(d.y + y - drag.y); if (nx === p.x && ny === p.y) return;
  p.x = nx; p.y = ny; if (!fits(p, d.i)) { [p.x, p.y] = was; return; }
  clear(p); tick(); change();
}
$('add').onclick = e => {
  const k = e.target.dataset.add; if (!k) return;
  audio(); const n = parts.filter(p => p.k === k).length;
  const [kind, a, v = 240, w = 1, h = 1] = FREEKINDS[n % FREEKINDS.length];
  const p = { load: { k, kind, a, v, w, h }, src: { k, w: 1, v: n % 2 ? 240 : 120, max: 10 }, fuse: { k, a: [5, 10, 3][n % 3] }, res: { k, r: [60, 120, 30][n % 3] }, sw: { k } }[k];
  const at = []; for (let y = 0; y <= level.rows; y++) for (let x = 0; x < level.cols; x++) if (fits({ ...p, x, y }, -1)) at.push([x, y]);
  if (!at.length || parts.length > 15) { setMsg('The city is full. Drag something off the map first.'); return; }
  remember();
  const ends = new Set(parts.flatMap(terms).map(String)), clean = at.filter(([x, y]) => !terms({ ...p, x, y }).some(t => ends.has(String(t))) && ![...Grid.taken(level, [{ ...p, x, y }])].some(k => wires.has(k))), list = clean.length ? clean : at, [x, y] = list[Math.random() * list.length | 0];
  parts.push({ ...p, x, y }); bright.push(0); clear(parts[parts.length - 1]); click(); change(); settle();
};

/* ---------- Buttons ---------- */
$('undo').onclick = () => { const o = past.pop(); wires = o.w; if (save.at === FREE) { parts = level.parts = o.p; bright = parts.map((_, i) => bright[i] || 0); state = {}; } change(); settle(); };
$('reset').onclick = () => { if (save.at === FREE) { remember(); parts = level.parts = []; wires = new Set(); bright = []; state = {}; change(); settle(); } else start(save.at); };
$('next').onclick = () => start(save.at + 1);
$('hint').onclick = () => { // one more line of a working answer, or what is in its way
  const all = level.s.map(Grid.path), good = new Set(all.flat()), extra = [...wires].filter(k => !good.has(k)), open = all.filter(p => p.some(k => !wires.has(k)));
  const next = open.find(p => p.some(k => !wires.has(k) && !ghosts.includes(k)));
  if (next) ghosts.push(...next.filter(k => !wires.has(k)));
  const short = extra.length && (!open.length || level.cable - wires.size < ghosts.length || ghosts.some(k => { const e = ends(k); return extra.some(x => { const f = ends(x); return [[0, 0], [0, 2], [2, 0], [2, 2]].some(([a, b]) => e[a] === f[b] && e[a + 1] === f[b + 1]); }); }));
  cuts = short ? extra : [];
  setMsg(cuts.length && ghosts.length ? 'Cut the cables with a cross, then follow the dotted line.' : cuts.length ? 'Cut the cables with a cross.' : ghosts.length ? `Follow the dotted line. ${open.length > 1 ? 'Each hint shows a bit more.' : 'That is the last piece.'}` : level.say);
  wake();
};
$('sound').onclick = () => { save.sound = !save.sound; keep(); soundLabel(); if (save.sound) { audio(); chime(1); } };
const soundLabel = () => { $('sound').textContent = save.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', save.sound); };
$('levelsB').onclick = () => {
  $('list').innerHTML = [...new Set(LEVELS.map(l => l.ch))].map(ch => `<h3>${ch}</h3><div>${LEVELS.map((l, i) => l.ch !== ch ? '' :
    `<button data-n="${i}" class="${save.done[i] ? 'done' : ''}" ${i === save.at ? 'aria-current="true"' : ''} aria-label="Level ${i + 1}, ${l.t}${save.done[i] ? ', solved' : ''}">${i + 1}</button>`).join('')}</div>`).join('');
  $('levels').showModal();
};
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { $('levels').close(); start(+b.dataset.n); settle(); } };
$('freeB').onclick = () => { $('levels').close(); start(FREE); settle(); };
$('helpB').onclick = () => { $('help').showModal(); $('help').scrollTop = 0; };
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d || e.target.classList.contains('close')) d.close(); };

/* ---------- Drawing ---------- */
const layer = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; };
const dark = layer(), light = layer(), town = layer();
const at = (q, x, y, k = S / 100) => q.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + x * S), dpr * (oy + y * S)); // 100 units to a block, 0,0 on the crossing
function size() {
  const r = canvas.parentElement.getBoundingClientRect(); if (!level || r.width < 2) return;
  W = r.width; H = r.height; dpr = Math.min(2.5, devicePixelRatio || 1);
  S = Math.min((W - 22) / (level.cols + .3), (H - 10) / (level.rows + .36), 150);
  ox = (W - level.cols * S) / 2; oy = (H - level.rows * S) / 2 - S * .02;
  for (const c of [canvas, dark.c, light.c, town.c]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  ground(dark.g, 0); ground(light.g, 1); town.old = 1; wake();
}
function ground(q, lit) {
  const { cols, rows } = level, r = seed => { let s = seed * 48271 % 2147483647 || 7; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  const wet = new Set((level.water || []).map(c => c[1])), used = new Set(parts.flatMap(Grid.cells).map(String));
  q.setTransform(dpr, 0, 0, dpr, 0, 0); q.fillStyle = lit ? '#15404c' : '#0e2832'; q.fillRect(0, 0, W, H);
  at(q, 0, 0); box(q, lit ? '#38707e' : '#24505d', -12, -12, cols * 100 + 24, rows * 100 + 24, 14);
  const x0 = Math.floor(-ox / S) - 1, x1 = Math.ceil((W - ox) / S), y0 = Math.floor(-oy / S) - 1, y1 = Math.ceil((H - oy) / S);
  for (const y of wet) { at(q, 0, y); box(q, lit ? '#1f7596' : '#15475c', (x0 - 1) * 100, 13, (x1 - x0 + 3) * 100, 74); const w = r(y + 5); for (let i = 0; i < 40; i++) { const x = (x0 + w() * (x1 - x0 + 1)) * 100, z = 24 + w() * 52; line(q, lit ? '#6cc3da' : '#235f75', 2, x, z, x + 12 + w() * 22, z); } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (wet.has(y)) continue;
    const mine = x >= 0 && y >= 0 && x < cols && y < rows, rnd = r((x + 50) * 131 + (y + 50) * 977 + cols * 7); for (let i = 0; i < 9; i++) rnd();
    at(q, x, y); box(q, mine ? (lit ? '#1f5350' : '#163b46') : lit ? '#1b4a56' : '#113039', 11, 11, 78, 78, 9);
    at(q, x, y + 1);
    if (!mine) Art.filler(q, rnd, lit); else if (!used.has(String([x, y])) && save.at !== FREE) Art.park(q, rnd() * 9 | 0, lit);
  }
  if (lit) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!wet.has(y) && !(x >= 0 && y >= 0 && x < cols && y < rows)) { at(q, x, y); glow(q, 50, 80, 70, '#ffb45e', .16); }
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) { at(q, x, y); disc(q, lit ? '#6fa3ab' : '#47808d', 0, 0, 4.2); }
}
const look = i => { const q = now.parts[i], p = parts[i]; return p.k === 'src' ? (q.blown ? .12 : 1) : p.k !== 'load' ? 0 : q.is === 'lit' ? 1 : q.is === 'dim' ? .12 + .5 * q.part : 0; };
const artOf = p => p.k === 'src' ? (p.w > 1 ? 'station' : p.gen ? 'gen' : 'bat') : p.kind;
function drawTown() {
  const q = town.g; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, town.c.width, town.c.height);
  parts.map((p, i) => i).filter(i => parts[i].k === 'load' || parts[i].k === 'src').sort((a, b) => parts[a].y - parts[b].y).forEach(i => {
    const p = parts[i], w = p.w * 50, h = (p.h || 1) * 50; at(q, p.x, p.y);
    if (p.k === 'load') glow(q, w, -h * .7, 60 + Math.max(w, h) * 1.1, '#ffb74d', .42 * bright[i]);
    Art.building(q, artOf(p), bright[i], p);
  });
  town.old = 0;
}

const RAMP = c => c === null ? '#7f9ba4' : cached('r' + c.toFixed(2), () => c < .5 ? mix('#4b95ff', '#d58ae0', c * 2) : mix('#d58ae0', '#ff6a45', c * 2 - 1));
const type = px => Math.max(px, 12.5 * 100 / S); // never smaller than 12.5 pixels
function sign(x, y, t, bg, fg, edge) { // a small label
  const f = type(21); g.font = `750 ${f}px Overpass, sans-serif`; const w = g.measureText(t).width + f * .8, h = f * 1.3;
  if (edge) box(g, edge, x - w / 2 - 2.5, y - h / 2 - 2.5, w + 5, h + 5, h / 2); box(g, bg, x - w / 2, y - h / 2, w, h, h / 2); word(g, fg, t, x, y + f * .03, f, 750);
}
function dots(i, len, from, to, t) { // the current: dots that run from one point to the other
  const v = Math.abs(i); if (v < .03) return;
  const gap = 100 / 3, speed = 34 * Math.min(9, Math.pow(v, .8)); let u = calm.matches ? gap / 2 : (t * speed) % gap;
  g.fillStyle = '#fffbe0'; if (i < 0) [from, to] = [to, from];
  for (; u < len; u += gap) { const k = u / len; g.beginPath(); g.arc(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, 4, 0, 7); g.fill(); }
}
function small(p, i, t) { // the parts that lie on a street, and the ones inside a block
  const q = now.parts[i], [c0, c1] = q.c, D = '#0b2029', off = q.blown || state[i];
  if (p.k === 'two') {
    at(g, p.x, p.y); const f = p.f, s = state[i] ? 1 : -1;
    box(g, '#f1ead6', f > 0 ? 17 : -83, -62, 66, 124, 12); box(g, '#d8cfb6', f > 0 ? 17 : -83, 54, 66, 8, 4);
    for (const z of [-1, 1]) { line(g, D, 12, f * 100, z * 100, f * 66, z * 40); line(g, RAMP(q.c[z < 0 ? 1 : 2]), 7, f * 100, z * 100, f * 66, z * 40); disc(g, D, f * 66, z * 40, 9); disc(g, '#d9a441', f * 66, z * 40, 6); }
    line(g, D, 12, 0, 0, f * 32, 0); line(g, RAMP(c0), 7, 0, 0, f * 32, 0); line(g, '#a3372a', 15, f * 32, 0, f * 64, s * 37); line(g, '#ff7a59', 9, f * 32, 0, f * 64, s * 37); disc(g, D, f * 32, 0, 10); disc(g, '#d9a441', f * 32, 0, 6.5);
    dots(q.i, 100, [0, 0], [f * 32, 0], t); return;
  }
  if (p.k === 'trafo') {
    at(g, p.x, p.y); box(g, '#0f2a33', 14, -88, 72, 76, 8); for (const x of [38, 47, 56]) box(g, '#8fb0b5', x, -84, 6, 68, 1);
    const coil = (x, n, a, b, side) => { line(g, D, 13, x, -100, x, 0); line(g, RAMP(a), 7, x, -100, x, -72); line(g, RAMP(b), 7, x, -28, x, 0); g.strokeStyle = '#ffb35c'; g.lineWidth = n > 5 ? 3.2 : 6; g.beginPath(); for (let j = 0; j < n; j++) { const y = -76 + (j + .5) * 52 / n; g.moveTo(x, y); g.lineTo(x + side * 38, y + 3); } g.stroke(); };
    const hi = p.n > 1; coil(0, hi ? 2 : 10, q.c[0], q.c[1], 1); coil(100, hi ? 10 : 2, q.c[2], q.c[3], -1);
    const live = q.v > 1; sign(6, -50, live ? volts(q.v) : hi ? '1×' : '10×', '#f1ead6', '#14262b'); sign(94, -50, live ? volts(q.v2) : hi ? '10×' : '1×', '#f1ead6', '#14262b'); return;
  }
  const v = p.dir === 'v'; at(g, p.x, p.y); g.save(); if (v) g.rotate(Math.PI / 2);
  const lead = (a, b, c) => { line(g, D, 15, a, 0, b, 0); line(g, RAMP(c), 9, a, 0, b, 0); };
  g.lineCap = 'round';
  if (p.k === 'thin') {
    const col = RAMP(state[i] ? null : c0);
    for (const x of [6, 94]) { box(g, D, x - 9, -12, 18, 24, 4); box(g, '#c9d8d6', x - 6, -9, 12, 18, 3); }
    if (state[i]) { line(g, D, 7, 6, 0, 30, 8); line(g, D, 7, 94, 0, 72, -9); line(g, col, 3.5, 6, 0, 30, 8); line(g, col, 3.5, 94, 0, 72, -9); } else { line(g, D, 8, 6, 0, 94, 0); line(g, col, 4, 6, 0, 94, 0); dots(q.i, 100, [0, 0], [100, 0], t); }
    g.restore();
    if (p.storm) { const x = v ? 0 : 50, y = v ? 50 : 0; disc(g, state[i] ? '#ff7a59' : '#f1ead6', x, y, 19); g.save(); g.translate(x, y); Art.poly(g, '#14262b', 3, -14, -9, 3, -1, 3, -3, 14, 9, -4, 1, -4); g.restore(); } else sign(v ? 0 : 50, v ? 50 : 0, `${p.r} Ω`, '#f1ead6', '#14262b');
    return;
  }
  lead(0, 24, c0); lead(76, 100, c1);
  if (p.k === 'sw') {
    box(g, '#f1ead6', 12, -21, 76, 42, 9); box(g, '#d8cfb6', 12, 15, 76, 6, 3); g.lineCap = 'round';
    const a = off ? -.75 : 0; line(g, '#a3372a', 14, 27, 0, 27 + 46 * Math.cos(a), 46 * Math.sin(a)); line(g, '#ff7a59', 9, 27, 0, 27 + 46 * Math.cos(a), 46 * Math.sin(a));
    disc(g, D, 27, 0, 8); disc(g, '#d9a441', 27, 0, 5); disc(g, D, 73, 0, 8); disc(g, '#d9a441', 73, 0, 5); g.restore(); return;
  }
  const f = type(21), hh = Math.max(17, f * .72), load = p.k === 'fuse' && !q.blown ? Math.min(1, Math.abs(q.i) / p.a) : 0;
  box(g, D, 11, -hh - 3, 78, 2 * hh + 6, 8);
  if (p.k === 'fuse') {
    box(g, q.blown ? '#5b4a48' : '#f1ead6', 24, -hh, 52, 2 * hh, 3); if (load > .01) box(g, load > .99 ? '#ffb13d' : '#8fdcb0', 24, -hh, 52 * load, 2 * hh, 3);
    box(g, '#c9973a', 13, -hh, 13, 2 * hh, 4); box(g, '#c9973a', 74, -hh, 13, 2 * hh, 4);
  } else {
    const hot = Math.min(1, Math.abs(q.i * q.v) / 240); if (hot > .05) glow(g, 50, 0, 58, '#ff6a2a', .5 * hot);
    box(g, mix('#b98f63', '#ff9a55', hot), 13, -hh, 74, 2 * hh, 7); box(g, '#7a4a35', 19, -hh, 5, 2 * hh); box(g, '#7a4a35', 76, -hh, 5, 2 * hh);
  }
  g.restore();
  const s = p.k === 'fuse' ? `${p.a} A` : `${p.r} Ω`;
  if (v) sign(0, 50, s, '#f1ead6', '#14262b'); else word(g, q.blown ? '#ffd9cc' : '#14262b', s, 50, f * .03, f, 800);
}
function burst(i) { // sparks where something blew
  const p = parts[i], c = p.k === 'load' || p.k === 'src' ? [p.x + p.w / 2, p.y - .45] : p.dir === 'v' ? [p.x, p.y + .5] : [p.x + .5, p.y];
  for (let n = 0; n < (calm.matches ? 0 : 26); n++) { const a = Math.random() * 7, v = .6 + Math.random() * 2.4; sparks.push({ x: c[0], y: c[1], vx: v * Math.cos(a), vy: v * Math.sin(a) - 1, t: .5 + Math.random() * .6 }); }
  pop();
}

let last = 0, awake = false, spin = 0;
function wake() { if (!awake) { awake = true; requestAnimationFrame(frame); } }
document.addEventListener('visibilitychange', wake);
function frame(ms) {
  awake = false; if (document.hidden || !level) return;
  const dt = Math.min(.05, Math.max(0, (ms - last) / 1000)), t = Math.max(0, (ms - T0) / 1000); last = ms;
  let busy = false;
  parts.forEach((p, i) => { const a = look(i), d = a - (bright[i] || 0); if (Math.abs(d) > .004) { bright[i] = (bright[i] || 0) + d * Math.min(1, dt * 9); town.old = busy = 1; } else if (d) { bright[i] = a; town.old = 1; } });
  if (town.old) drawTown();
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dark.c, 0, 0);
  if (party) { // the lights come on all over town
    const s = parts.find(p => p.k === 'src'), k = calm.matches ? 1 : (ms - party.t) / 1500, x = (ox + (s.x + s.w / 2) * S) * dpr, y = (oy + (s.y - .4) * S) * dpr;
    if (k >= 1) g.drawImage(light.c, 0, 0); else if (k > 0) { busy = true; const r = Math.hypot(W, H) * dpr * k * k; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(light.c, 0, 0); g.restore(); g.strokeStyle = `rgba(255,224,138,${.7 * (1 - k)})`; g.lineWidth = 7 * dpr; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  }
  g.drawImage(town.c, 0, 0);
  g.lineCap = 'round'; g.lineJoin = 'round';

  parts.forEach((p, i) => {
    const q = now.parts[i];
    if (p.kind === 'wheel') { if (!calm.matches) spin += dt * .5 * bright[i]; at(g, p.x + 1, p.y - 1.08); Art.wheel(g, bright[i], spin); }
    if (p.k === 'src' && p.w > 1) {
      at(g, p.x, p.y); word(g, '#14262b', `${p.v} V`, 134, -78, 19, 850);
      if (!q.blown) for (const x of [42, 68]) for (let n = 0; n < 4; n++) { const k = ((calm.matches ? 0 : ms / 5200) + n / 4 + x / 90) % 1; disc(g, `rgba(190,215,215,${.3 * (1 - k)})`, x + k * 26, -94 - k * 44, 4 + k * 11); }
    }
    if (p.k === 'src' && p.w === 1 && !p.gen) { at(g, p.x, p.y); word(g, '#fff', `${p.v} V`, p.flip ? 56 : 44, -44, type(22), 850); }
  });
  /* the cables */
  for (const [w, own] of [[17, 0], [10.5, 1]]) for (const [k, q] of now.wires) { const [a, b, c, d] = ends(k); at(g, 0, 0); line(g, own ? RAMP(q.c) : '#0b2029', w, a * 100, b * 100, c * 100, d * 100); }
  const deg = {}; for (const k of wires) { const [a, b, c, d] = ends(k); for (const n of [[a, b], [c, d]]) deg[n] = (deg[n] || 0) + 1; }
  at(g, 0, 0); for (const n in deg) if (deg[n] > 2) { const [x, y] = n.split(',').map(v => v * 100); disc(g, '#0b2029', x, y, 12); disc(g, '#ffffff', x, y, 7); }
  for (const [k, q] of now.wires) { const [a, b, c, d] = ends(k); at(g, 0, 0); dots(q.i, 100, [a * 100, b * 100], [c * 100, d * 100], t); }
  if (ghosts.length || cuts.length) {
    at(g, 0, 0); g.setLineDash([1, 17]); g.lineDashOffset = calm.matches ? 0 : -(ms / 40) % 18; for (const k of ghosts) line(g, '#ffd25e', 9, ...ends(k).map(v => v * 100)); g.setLineDash([]);
    for (const k of cuts) if (wires.has(k)) { const [a, b, c, d] = ends(k), x = (a + c) * 50, y = (b + d) * 50; for (const [w, s] of [[13, '#0b2029'], [7, '#fff']]) { line(g, s, w, x - 9, y - 9, x + 9, y + 9); line(g, s, w, x + 9, y - 9, x - 9, y + 9); } }
    if (ghosts.length && !calm.matches) busy = true;
  }
  /* ends of buildings, then small parts, then the signs */
  parts.forEach((p, i) => {
    const q = now.parts[i]; if (p.k === 'load' || p.k === 'src') terms(p).forEach(([x, y], n) => {
      at(g, x, y); disc(g, '#0b2029', 0, 0, 14.5);
      if (p.k === 'src') { disc(g, n ? '#ff5a3a' : '#3f86f5', 0, 0, 12.5); line(g, '#fff', 3.6, -5.5, 0, 5.5, 0); if (n) line(g, '#fff', 3.6, 0, -5.5, 0, 5.5); } else { disc(g, '#f1ead6', 0, 0, 11.5); disc(g, q.c[n] === null ? '#4d6f79' : RAMP(q.c[n]), 0, 0, 7); }
    });
  });
  parts.forEach((p, i) => {
    if (p.k !== 'load' && p.k !== 'src') return small(p, i, t);
    const q = now.parts[i], m = p.w * 50, V = level.volts || (p.k === 'load' && p.v !== 240 && save.at !== FREE);
    at(g, p.x, p.y);
    if (p.k === 'load') { const s = V ? `${p.v} V` : save.at === FREE && p.v !== 240 ? `${p.v} V` : `${p.a} A`; if (q.blown) sign(m, 0, 'burnt', '#ff5a3a', '#fff', '#0b2029'); else if (q.is === 'lit') sign(m, 0, s, '#ffd25e', '#14262b', '#0b2029'); else sign(m, 0, s, '#0b2029', q.is === 'dim' ? '#ffb45e' : '#d5e8e6', q.is === 'dim' ? '#ffb45e' : '#5f8d98'); }
    else if (q.blown) sign(m, 0, 'tripped', '#ff5a3a', '#fff', '#0b2029'); else if (p.gen) sign(m, -86, `max ${p.max} A`, '#0b2029', '#d5e8e6', '#5f8d98');
    if (drag?.part?.i === i && drag.part.off) { box(g, 'rgba(11,32,41,.7)', 0, -(p.h || 1) * 100, p.w * 100, (p.h || 1) * 100); }
  });
  if (bolt) { // lightning
    const k = (ms - bolt.t) / 420; if (k > 1) bolt = null; else { const p = parts[bolt.i]; at(g, p.x, p.y + .5); let s = bolt.seed; const pts = []; for (let n = 0; n <= 9; n++) { s = (s * 91.7 + .37) % 1; pts.push(n === 9 ? 0 : (s - .5) * 60 + (9 - n) * 6, -(9 - n) * 70); } g.globalAlpha = 1 - k; line(g, '#ffe08a', 16, ...pts); line(g, '#fff', 7, ...pts); g.globalAlpha = 1; busy = true; }
  }
  if (sparks.length) { at(g, 0, 0); for (const s of sparks) { s.t -= dt; s.vy += 5 * dt; s.x += s.vx * dt; s.y += s.vy * dt; line(g, s.t > .4 ? '#fff3c4' : '#ff9a3d', 5, s.x * 100, s.y * 100, (s.x - s.vx * .05) * 100, (s.y - s.vy * .05) * 100); } sparks = sparks.filter(s => s.t > 0); busy = true; }
  if (drag && drag.moved && !drag.part && !won) { at(g, ...drag.node); g.strokeStyle = '#ffd25e'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke(); }
  if (cursor) { at(g, cursor.x, cursor.y); g.strokeStyle = cursor.pen ? '#ff7a59' : '#ffd25e'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 23, 0, 7); g.stroke(); }
  if (busy || !calm.matches) wake();
}

/* ---------- Sound ---------- */
let ctx;
function audio() {
  if (!save.sound) return;
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {}
}
function tone(f, at, len, vol, type = 'triangle', to = f) {
  if (!ctx || !save.sound) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + .005); a.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + len);
}
function hiss(len, vol) {
  if (!ctx || !save.sound) return;
  const n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3 * vol;
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
}
const NOTE = [329.63, 415.3, 493.88, 659.26, 830.61, 987.77];
const tick = () => tone(520 + wires.size * 9, 0, .05, .08), snip = () => tone(300, 0, .07, .1, 'square', 170), thud = () => tone(120, 0, .15, .2, 'sine', 70), click = () => { tone(240, 0, .06, .14, 'square'); tone(130, .03, .07, .1, 'square'); };
const chime = n => tone(NOTE[Math.max(0, Math.min(5, n))], 0, .7, .17), pop = () => { hiss(.35, .35); tone(170, 0, .3, .25, 'sawtooth', 40); }, zap = () => { hiss(.7, .4); tone(90, .03, .6, .3, 'sawtooth', 35); };
const fanfare = () => [329.63, 415.3, 493.88, 659.26, 830.61, 987.77].forEach((f, i) => tone(f, .15 + i * .1, 1.2, .12));

soundLabel(); start(save.at); settle();
new ResizeObserver(size).observe(canvas.parentElement);
document.fonts?.load('800 20px Overpass').then(wake);
}
