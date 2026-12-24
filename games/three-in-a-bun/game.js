'use strict';
{
Sound.bank('piano', [42,48,54,60,66,72,78]);

/* ---------- Chords ---------- */
const SHAPES = { '': [[0,0],[2,4],[4,7]], m: [[0,0],[2,3],[4,7]], 7: [[0,0],[2,4],[4,7],[6,10]], maj7: [[0,0],[2,4],[4,7],[6,11]], m7: [[0,0],[2,3],[4,7],[6,10]] };
function read(name) {
  const [, root, kind] = name.match(/^([A-G][♯♭]?)(.*)$/), r = parse(root);
  return { name, notes: SHAPES[kind].map(([l, h]) => { const pc = mod(r.pc + h, 12); return { pc, name: spell(r.letter + l, pc) }; }) };
}
const TRIADS = Array.from({ length: 12 }, (_, r) => [[r, r + 4, r + 7], [r, r + 3, r + 7]].map(t => t.map(n => n % 12))).flat();
const within = pcs => TRIADS.filter(t => pcs.every(p => t.includes(p)));
const list = names => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
const FAMILY = ['C','F','G','Am','Dm','Em'];
const WHITE = [0,2,4,5,7,9,11].map((pc, i) => ({ pc, name: LETTERS[i] }));
const LEVELS = [
  { id: 'three', name: 'C, F and G', about: 'The notes are written on the orders', pool: ['C','F','G'], notes: true, target: 6, time: 7500, say: 'Look at the note on the filling, then tap the burger that needs it.' },
  { id: 'six', name: 'Minor menu', about: 'Am, Dm and Em join in', pool: FAMILY, notes: true, target: 8, time: 7000, say: 'Six different orders now. Some notes fit on more than one burger.' },
  { id: 'heart', name: 'By heart', about: 'The same six, but you know the notes', pool: FAMILY, target: 8, time: 8000, say: 'The orders only say the chord. Skip a letter each time: C, E, G.' },
  { id: 'cherry', name: 'Black pepper', about: 'Sharps and flats, first filling is in', pool: ['D','A','E','B♭','E♭','A♭','Bm','Gm','Cm','Fm'], start: true, target: 8, time: 8500, say: 'The root is already in the bun. It needs a third and a fifth.' },
  { id: 'free', name: 'Your own recipe', about: 'No orders. Build any major or minor chord', free: true, target: 9, time: 8000, say: 'No orders today. Any three notes that make a major or minor chord will sell.' },
  { id: 'four', name: 'Double decker', about: 'Seventh chords need one more', pool: ['C7','G7','D7','Cmaj7','Fmaj7','Am7','Dm7','Em7'], notes: true, target: 6, time: 7000, say: 'Seventh chords are four fillings high.' },
  { id: 'rush', name: 'Rush hour', about: 'All 24 chords, faster and faster', pool: ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B','Cm','C♯m','Dm','E♭m','Em','Fm','F♯m','Gm','G♯m','Am','B♭m','Bm'], start: true, target: 0, time: 8500, say: 'It gets faster with every burger. How many can you sell?' },
];

/* ---------- Playing ---------- */
const BUNS = 3, DOG = BUNS, FULL = 3, SPLATS = 3;
let G = null, frame = 0;
const say = t => { $('msg').textContent = t; };
function fresh(g) {
  if (g.level.free) return { need: null, got: [], size: 3 };
  const open = g.buns.filter(Boolean).map(c => c.order.name), order = read(any(g.level.pool.filter(n => g.level.pool.length <= BUNS || !open.includes(n) && n !== g.lastOrder)));
  g.lastOrder = order.name;
  return { order, got: g.level.start ? [order.notes[0]] : [], size: order.notes.length };
}
function begin(level) {
  const g = G = { level, buns: [], dog: 0, served: 0, splats: 0, fall: null, out: null, mess: null, last: [] };
  if (level.pool?.length === BUNS) g.buns = shuffle(level.pool).map(n => ({ order: read(n), got: [], size: 3 }));
  else for (let i = 0; i < BUNS; i++) g.buns[i] = fresh(g);
  say(level.say); bar(); draw(); drop(1400);
}
const open = c => c.order.notes.filter(n => !c.got.some(x => x.pc === n.pc));
const fits = (c, n) => c.order ? open(c).some(x => x.pc === n.pc) : !c.got.some(x => x.pc === n.pc) && within([...c.got, n].map(x => x.pc)).length > 0;
function choose(g) { // mostly a note that somebody needs, sometimes one for the dog
  let list;
  if (g.level.free) {
    const useful = WHITE.filter(n => g.buns.some(c => c.got.length && fits(c, n)));
    list = useful.length && Math.random() < .75 ? useful : WHITE.filter(n => g.dog < FULL || g.buns.some(c => fits(c, n)));
  } else {
    list = g.buns.flatMap(open);
    if (g.dog < FULL - 1 && g.served + g.buns.reduce((n, c) => n + c.got.length, 0) > 1 && Math.random() < .14) {
      const odd = g.level.pool.flatMap(n => read(n).notes).filter(n => !list.some(x => x.pc === n.pc)); if (odd.length) list = odd;
    }
  }
  const new_ = list.filter(n => !g.last.includes(n.pc)); // not the same note again and again
  const n = any(new_.length ? new_ : list); g.last = [n.pc, ...g.last].slice(0, 2); return n;
}
function drop(delay = 260) {
  const g = G, done = g.level.target ? g.served / g.level.target * .25 : 1 - .965 ** g.served;
  g.fall = { ...choose(g), col: rnd(BUNS), start: performance.now() + delay, time: g.level.time * (1 - done), k: 0 };
  if (!g.level.free && !g.toldDog && !g.buns.some(c => fits(c, g.fall))) { g.toldDog = true; say(`Nobody ordered ${g.fall.name}. Tap the dog, he eats everything.`); }
  hang(); loop();
}
function hang() { const f = G.fall, r = geo.r; $('fall').innerHTML = filling(0, 0, r, f.pc, f.name); $('fall').setAttribute('data-note', f.name); spot(); }
const land = i => i === DOG ? geo.counter - 100 * geo.dk : geo.rim - 18 * geo.r / 40 - G.buns[i].got.length * geo.r * PILE;
function spot() {
  const f = G.fall, y0 = geo.top + geo.r * .4;
  const y = y0 + (land(f.col) - y0) * f.k;
  f.x = f.x === undefined || calm ? geo.xs[f.col] : f.x + (geo.xs[f.col] - f.x) * (f.sent ? .5 : .3);
  $('fall').setAttribute('transform', `translate(${f.x.toFixed(1)} ${y.toFixed(1)})`);
}
function loop() {
  cancelAnimationFrame(frame);
  const g = G; let then = performance.now();
  (function step(now) {
    if (G !== g || !g.fall) return;
    const f = g.fall, dt = Math.min(100, Math.max(0, now - then)); then = now; // a hidden page stands still
    if (now >= f.start || f.sent) f.k += dt / (f.sent ? Math.max(170, 380 * (1 - f.from)) : f.time) * (f.sent ? 1 - f.from : 1);
    spot();
    if (f.k >= 1) return put(f.col);
    frame = requestAnimationFrame(step);
  })(then);
}
function send(col) { const f = G?.fall; if (!f || f.sent) return; f.col = col; f.sent = true; f.from = f.k; Sound.wake(); }
function put(col) {
  const g = G, n = { pc: g.fall.pc, name: g.fall.name }; g.fall = null; $('fall').innerHTML = '';
  g.mess = null; let pause = 260;
  if (col === DOG) {
    if (g.dog >= FULL) { oops(col, n, 'The dog is full. Serve a burger first, then there is room again.'); return; }
    g.dog++; say(g.dog === FULL ? 'Now the dog is full, until you serve a burger.' : g.buns.some(c => fits(c, n)) ? `The dog loves ${n.name}, but a burger could have used it.` : `Nobody needed ${n.name}. Good choice.`);
    Sound.note(48 + n.pc, { length: .3, level: .5 });
  } else {
    const c = g.buns[col];
    if (!fits(c, n)) { oops(col, n, why(c, n)); return; }
    const own = c.order?.notes.find(x => x.pc === n.pc); if (own) n.name = own.name;
    c.got.push(n); g.plop = col;
    if (c.got.length === c.size) { serve(col); pause = 620; }
    else { Sound.note(60 + n.pc, { length: 1.200, level: .7 }); const left = c.order ? open(c) : null;
      say(left ? (g.level.notes || left.length > 1 ? `${n.name} is in ${c.order.name}.` : `${n.name} is in ${c.order.name}. One more.`) : c.got.length === 2 ? `${list(c.got.map(x => x.name))}. Which third note makes a chord?` : `${n.name}. Leave out a letter, then the next one fits.`); }
  }
  draw(); g.plop = undefined;
  if (g.level.target && g.served >= g.level.target) { setTimeout(() => G === g && end(g), 1300); return; }
  drop(pause);
}
function why(c, n) {
  if (c.got.some(x => x.pc === n.pc)) return `There is already ${/^[AEF]/.test(n.name) ? 'an' : 'a'} ${n.name} in this burger.`;
  return c.order ? `${n.name} isn’t in ${c.order.name}. It needs ${list(c.order.notes.map(x => x.name))}.` : `No major or minor chord has ${list([...c.got, n].map(x => x.name))} in it.`;
}
function chordOf(got) { // name of a free chord
  const t = within(got.map(n => n.pc))[0], root = got.find(n => n.pc === t[0]); return root.name + (mod(t[1] - t[0], 12) === 3 ? 'm' : '');
}
function serve(col) {
  const g = G, c = g.buns[col], name = c.order?.name || chordOf(c.got);
  g.served++; if (g.dog) g.dog--;
  const root = c.order ? c.order.notes[0].pc : parse(name.replace('m', '')).pc;
  Sound.hush(); Sound.chord([40 + mod(root - 40, 12), ...voicing(c.got.map(n => n.pc), 66)], { roll: .045, length: 1.500 });
  g.out = { col, got: c.got, name }; g.buns[col] = null; g.buns[col] = fresh(g);
  say(`${name}: ${list((c.order?.notes || c.got).map(n => n.name))}. Served!`); bar();
  setTimeout(() => { if (G === g && g.out?.got === c.got) { g.out = null; draw(); } }, 950);
}
function oops(col, n, text) {
  const g = G; g.splats++; g.mess = { col, pc: n.pc }; say(text); bar(); draw();
  Sound.note(47, { length: .12, level: .5 }); Sound.note(48, { length: .12, level: .5 });
  if (g.splats >= SPLATS) setTimeout(() => G === g && end(g), 1900); else setTimeout(() => { if (G === g) { g.mess = null; draw(); drop(300); } }, 1700);
}
function bar() {
  const g = G; $('count').textContent = g.level.target ? `${g.served} of ${g.level.target} served` : `${g.served} served`;
  $('lives').innerHTML = [0,1,2].map(i => STAR(i < SPLATS - g.splats)).join(''); $('lives').setAttribute('aria-label', `${SPLATS - g.splats} spills left`);
}
function end(g) {
  const lost = g.splats >= SPLATS, rush = !g.level.target, old = P.best.rush || 0;
  const got = rush ? (g.served >= 20 ? 3 : g.served >= 10 ? 2 : g.served >= 4 ? 1 : 0) : lost ? 0 : 3 - g.splats;
  if (rush && g.served > old) { P.best.rush = g.served; P.save(); }
  $('full').innerHTML = poster(!lost || rush);
  P.finish({ got, title: rush ? `${g.served} served!` : ['What a mess', 'Order up!', 'Tasty!', 'Spotless!'][got],
    tell: rush ? (g.served > old ? (old ? `A new record. The old one was ${old}.` : 'That is your first record.') : `Your record is ${old}.`) : lost ? `Three fillings on the counter after ${g.served} of ${g.level.target} burgers. Look at the letters: they always skip one.` : `${g.served} chords served, ${g.splats ? `${g.splats} spilled` : 'nothing spilled'}.` });
}

/* ---------- The shop ---------- */
let geo = null, W = 0, H = 0;
function layout() {
  const wide = W > 700, span = Math.min(W, 860), cw = span / (BUNS + 1), x0 = (W - span) / 2, size = G.buns[0]?.size || 3;
  const counter = H - (G.level.notes ? 88 : 74), top = wide ? 34 : 26;
  const r = Math.min(cw * .41, 54, (counter - top) / (size * PILE + 3.600));
  geo = { counter, top, r, cw, dk: Math.min(cw / 112, r / 34), rim: counter - 4 - 27 * r / 40, xs: Array.from({ length: BUNS + 1 }, (_, i) => x0 + cw * (i + .5)) };
}
function draw() {
  const g = G; if (!g) return; W = $('scene').clientWidth; H = $('scene').clientHeight; if (!W) return;
  layout(); const { xs, r, rim, counter, cw, dk } = geo;
  const pile = (x, got, plop) => bun(x, rim, r) + got.map((n, i) => filling(x, rim - 18 * r / 40 - i * r * PILE, r, n.pc, n.name, plop && i === got.length - 1 ? 'plop' : '')).join('');
  const orders = g.buns.map((c, i) => {
    if (!c) return '';
    const notes = c.order && g.level.notes ? c.order.notes.map(n => `<tspan ${c.got.some(x => x.pc === n.pc) ? 'fill-opacity=".35"' : ''}>${n.name}</tspan>`).join(' ') : '';
    return card(xs[i], counter + 18, Math.min(cw - 8, 150), c.order ? c.order.name : '?', notes);
  }).join('');
  if (!$('things')) { $('scene').innerHTML = '<g id="back"></g><g id="things"></g><g id="fall"></g>'; }
  $('scene').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('back').innerHTML = shop(W, H, geo.top, counter);
  $('things').innerHTML = behind(W, counter - 3, dog(xs[DOG], counter - 32 * dk, dk, g.dog))
    + g.buns.map((c, i) => c ? pile(xs[i], c.got, g.plop === i) : '').join('') + orders
    + `<g transform="translate(${xs[DOG]} ${counter + 43})">${[0,1,2].map(i => `<circle cx="${(i - 1) * 24}" r="9" fill="${i < g.dog ? '#d3204c' : '#fff'}"/>`).join('')}</g>`
    + (g.out ? `<g class="served">${pile(xs[g.out.col], g.out.got)}${lid(xs[g.out.col], rim - g.out.got.length * r * PILE, r)}<g>${card(xs[g.out.col], rim - r * (g.out.got.length * PILE + 2.900), Math.max(74, g.out.name.length * 19 + 20), g.out.name)}</g></g>` : '')
    + (g.mess ? splat(xs[g.mess.col], g.mess.col === DOG ? counter - 4 : counter - 2, r / 40, g.mess.pc) : '')
    + xs.map((x, i) => `<rect data-col="${i}" x="${x - cw / 2}" width="${cw}" height="${H}" fill="#000" fill-opacity="0"/>`).join('');
}
$('scene').addEventListener('pointerdown', e => { const c = e.target.closest('[data-col]'); if (c) { e.preventDefault(); send(+c.dataset.col); } });
$('scene').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  const f = G?.fall; if (!f || e.metaKey || e.ctrlKey || e.altKey) return;
  const n = +e.key;
  if (n >= 1 && n <= BUNS + 1) send(n - 1);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (!f.sent) f.col = mod(f.col + (e.key === 'ArrowLeft' ? -1 : 1), BUNS + 1); }
  else if (e.key === ' ' || e.key === 'ArrowDown') send(f.col);
  else return;
  e.preventDefault();
});
const seen = new ResizeObserver(() => { if (G && $('scene').clientWidth) { draw(); if (G.fall) { G.fall.x = undefined; hang(); } } }); seen.observe($('scene'));
$('poster').innerHTML = poster();
const P = Pages({ store: 'three-in-a-bun', levels: LEVELS, word: 'levels', star: STAR, start: begin, stop: () => { G = null; cancelAnimationFrame(frame); } });
P.menu();
}
