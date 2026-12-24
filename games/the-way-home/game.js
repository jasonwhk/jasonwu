'use strict';
{
Sound.bank('piano', [42,48,54,60,66,72,78]);

/* ---------- Chords, written as steps of a key ---------- */
const SHAPE = { M: [0,4,7], m: [0,3,7], 7: [0,4,7,10] }, SUFFIX = { M: '', m: 'm', 7: '7' };
// step above home (letters, half steps) and kind, in a major and in a minor key
const MAJOR = { I: [0,0,'M'], ii: [1,2,'m'], iii: [2,4,'m'], IV: [3,5,'M'], V: [4,7,'M'], V7: [4,7,'7'], vi: [5,9,'m'] };
const MINOR = { i: [0,0,'m'], III: [2,3,'M'], iv: [3,5,'m'], V: [4,7,'M'], V7: [4,7,'7'], VI: [5,8,'M'], VII: [6,10,'M'] };
function chord(key, deg) {
  const home = parse(key.replace('m', '')), [l, h, kind] = (key.endsWith('m') ? MINOR : MAJOR)[deg], pc = mod(home.pc + h, 12);
  return { deg, name: spell(home.letter + l, pc) + SUFFIX[kind], root: pc, pcs: SHAPE[kind].map(n => mod(pc + n, 12)) };
}
const notes = c => [40 + mod(c.root - 40, 12), ...voicing(c.pcs, 65)];
// What a chord does when it is the wrong one.
const FEEL = {
  I: 'is home itself', i: 'is home itself', ii: 'is only setting out', iii: 'drifts along and leads nowhere yet', IV: 'opens up wide, like a view over a field',
  V: 'leans forward and wants one more step', V7: 'leans forward and wants one more step', vi: 'is the sad neighbour of home',
  iv: 'looks back over its shoulder', VI: 'is warm, but it is not home', VII: 'points down another road', III: 'is the bright neighbour of home',
};

/* ---------- Walks. ? marks a missing chord, goal says what to look for ---------- */
const HOME = { ask: () => 'This walk is in a minor key. Which stone brings the hedgehog home?', tip: k => `Home has the same name as the key, ${k}.`, yes: q => `${q.out[0]} feels like sitting down. The hedgehog is home.`, home: true };
const BACK = { ...HOME, ask: () => 'Which stone brings the hedgehog home? It should feel like sitting down.' };
const HALF = { ask: () => 'Stop one step before home, on the chord that feels like a question.', tip: k => `Count five notes up from ${k}, with ${k} as one.`, yes: q => `${q.out[0]} waits at the gate. You can feel that something has to follow.` };
const TURN = { ask: () => 'You expect home, but take the wrong door: end on the sad neighbour.', tip: k => `Count six notes up from ${k}, with ${k} as one. It is a minor chord.`, yes: q => `Surprise, ${q.out[0]}! It shares two notes with home, so it almost fits.` };
const PULL = { ask: () => 'Home is there, but one stone is missing before it. Which chord pulls hardest towards home?', tip: k => `Count five notes up from ${k}, with ${k} as one, and add a 7.`, yes: q => `${q.out[0]} pulls, home answers. That is the strongest step in music.`, home: true };
const SOFT = { ask: () => 'Come home softly this time, like the amen after a hymn. Which stone goes before home?', tip: k => `Count four notes up from ${k}, with ${k} as one.`, yes: q => `${q.out[0]} lets the hedgehog float home without a push.`, home: true };
const RING = { ask: () => 'Every chord here falls by the same step, five notes down. Which one comes next?', tip: (k, q) => `Start on ${q.chords[q.gaps[0] - 1].name[0]}, call it one, and count five letters down.`, yes: q => `${q.out[0]} it is. Five down each time: that is the circle of fifths.` };
const PAIR = { ask: () => 'Two stones are missing. First the chord that pulls, then home.', tip: k => `The last one is ${k}. For the one before, count five notes up from ${k}.`, yes: q => `${q.out.join(' to ')}. Nearly every song you know ends like that.`, home: true };
const Q = (goal, seq, opts) => ({ goal, seq: seq.split(' '), opts: opts.split(' ') });
const HOMES = [Q(BACK,'I IV V ?I','I IV ii'), Q(BACK,'ii V ?I','I IV ii'), Q(BACK,'I vi IV V ?I','I vi ii'), Q(BACK,'IV V ?I','I iii ii'), Q(BACK,'I ii V ?I','I IV vi'), Q(BACK,'vi IV V ?I','I iii IV')];
const HOMES7 = HOMES.map(q => ({ ...q, seq: q.seq.map(d => d === 'V' ? 'V7' : d), opts: [...q.opts, ['ii','iii','IV','vi'].find(d => !q.opts.includes(d))] }));
const DARK = [Q(HOME,'i iv V ?i','i iv VI VII'), Q(HOME,'i VI iv V7 ?i','i VI III iv'), Q(HOME,'i VII VI V ?i','i VII III iv'), Q(HOME,'iv V7 ?i','i VI VII III'), Q(HOME,'i iv V7 ?i','i VI iv III')];
const HALVES = [Q(HALF,'I vi IV ?V','V I vi ii'), Q(HALF,'I IV I ?V','V IV vi I'), Q(HALF,'I ii ?V','V I IV vi'), Q(HALF,'I IV ii ?V','V I iii vi'), Q(HALF,'I iii IV ?V','V I vi ii')];
const TURNS = [Q(TURN,'I IV V ?vi','vi I IV'), Q(TURN,'I ii V ?vi','vi I IV'), Q(TURN,'IV V7 ?vi','vi I V'), Q(TURN,'I vi IV V7 ?vi','vi I IV'), Q(TURN,'ii V7 ?vi','vi I IV')];
const PULLS = [Q(PULL,'I IV ?V7 I','V7 iii vi ii'), Q(PULL,'I vi ii ?V7 I','V7 IV vi iii'), Q(PULL,'IV ?V7 I','V7 ii vi iii'), Q(PULL,'I ii ?V7 I','V7 IV iii vi'), Q(PULL,'vi IV ?V7 I','V7 ii iii vi')];
const SOFTS = [Q(SOFT,'I V I ?IV I','IV V7 iii vi'), Q(SOFT,'I vi ?IV I','IV V7 iii ii'), Q(SOFT,'I iii ?IV I','IV V7 vi ii'), Q(SOFT,'V7 I ?IV I','IV V7 iii ii')];
const RINGS = [Q(RING,'iii vi ii ?V','V IV I iii'), Q(RING,'vi ii V ?I','I IV iii vi'), Q(RING,'vi ii ?V I','V IV iii I'), Q(RING,'iii vi ?ii V','ii IV I iii'), Q(RING,'ii V I ?IV','IV vi iii ii')];
const PAIRS = [Q(PAIR,'I IV ?V7 ?I','V7 I ii vi'), Q(PAIR,'ii ?V7 ?I','V7 I IV vi'), Q(PAIR,'I vi IV ?V7 ?I','V7 I iii ii'), Q(PAIR,'I vi ii ?V7 ?I','V7 I IV iii')];
const LEVELS = [
  { id: 'back', name: 'Back home', about: 'The simplest ending, in C', keys: ['C'], from: HOMES },
  { id: 'street', name: 'Another street', about: 'The same ending, but home moves', keys: ['G','F','D','B♭','A'], from: HOMES7 },
  { id: 'rain', name: 'Home in the rain', about: 'Walks in a minor key', keys: ['Am','Em','Dm','Gm','Bm'], from: DARK },
  { id: 'gate', name: 'Wait at the gate', about: 'Stop on the chord that asks a question', keys: ['C','G','F','D','B♭'], from: HALVES },
  { id: 'door', name: 'The wrong door', about: 'A surprise where home should be', keys: ['C','G','F','D','A'], from: TURNS },
  { id: 'pull', name: 'The strong pull', about: 'The stone just before home', keys: ['C','G','F','D','B♭','A'], from: PULLS },
  { id: 'amen', name: 'The soft landing', about: 'Coming home without a push', keys: ['C','G','F','D','E♭'], from: SOFTS },
  { id: 'ring', name: 'Round the pond', about: 'Five notes down, again and again', keys: ['C','G','F','D','B♭'], from: RINGS },
  { id: 'pair', name: 'Two stones short', about: 'Fill the last two in the right order', keys: ['C','G','F','D','A','E♭'], from: PAIRS },
  { id: 'dark', name: 'No moon tonight', about: 'All kinds of endings, and no names on the stones', keys: ['C','G','F','D','A'], blind: true, from: [...HOMES7.slice(0, 3), ...HALVES.slice(0, 2), ...TURNS.slice(0, 2), ...PULLS.slice(0, 2)] },
];
const N = 6;

/* ---------- Playing ---------- */
let G = null, frame = 0;
const say = t => { $('msg').textContent = t; };
function begin(level) {
  const list = []; while (list.length < N) list.push(...shuffle(level.from).filter((q, i) => i || q !== list[list.length - 1]));
  const ks = level.keys.length > 1 ? [...shuffle(level.keys), ...shuffle(level.keys)] : Array(N).fill(level.keys[0]);
  G = { level, list: list.slice(0, N), ks, done: [], run: 0 };
  deal();
}
function deal() {
  const g = G, t = g.list[g.done.length], key = g.ks[g.done.length], degs = t.seq.map(d => d.replace('?', ''));
  const chords = degs.map(d => chord(key, d)), gaps = t.seq.flatMap((d, i) => d[0] === '?' ? [i] : []);
  g.q = { goal: t.goal, key, chords, gaps, out: gaps.map(i => chords[i].name), opts: shuffle(t.opts).map(d => chord(key, d)), put: {}, sel: gaps[0], no: {}, wrong: 0, solved: false };
  g.at = -1; g.now = -1; g.sunk = -1;
  dots(g.done, N); say(t.goal.ask(key)); picks(); draw(); place(-1);
  hear();
}
const label = (c, i) => G.level.blind && !G.q.solved ? String(i + 1) : c.name;
function picks() {
  const q = G.q;
  $('picks').innerHTML = q.opts.map((c, i) => `<button data-i="${i}" aria-pressed="${Object.values(q.put).includes(c)}" ${q.solved || q.no[q.sel]?.includes(c) ? 'disabled' : ''}>${label(c, i)}</button>`).join('');
  $('go').textContent = q.solved ? (G.done.length < N ? 'Next walk' : 'Finish') : 'Walk';
  $('go').disabled = !q.solved && q.gaps.some(i => !q.put[i]);
}
// Plays the chords from a to b. Resolves to false when something else has started since.
async function play(a, b, each, ms = 720) {
  const g = G, mine = ++g.run, q = g.q;
  Sound.wake(); await Sound.loaded();
  for (let i = a; i <= b; i++) {
    if (G !== g || g.run !== mine) return false;
    const gap = q.gaps.includes(i), c = gap ? q.put[i] : q.chords[i];
    g.now = i; Sound.hush();
    if (c) Sound.chord(notes(c), { length: i === b ? 1.700 : ms / 1000 });
    each?.(i); draw();
    await wait(i === b ? 900 : ms);
  }
  if (G !== g || g.run !== mine) return false;
  g.now = -1; draw(); return true;
}
const hear = () => play(0, G.q.chords.length - 1);
function pick(c) {
  const q = G.q; if (q.solved || G.walking) return;
  const i = q.sel; q.put[i] = c;
  const n = q.gaps.indexOf(i); if (n < q.gaps.length - 1) q.sel = q.gaps[n + 1];
  picks(); say(q.gaps.some(i => !q.put[i]) ? 'Now choose the stone after it.' : 'Listen. If it fits, tap Walk. If not, try another stone.');
  // from the stone before the gap to the end, or to the next gap that is still open
  let b = i; while (b + 1 < q.chords.length && (!q.gaps.includes(b + 1) || q.put[b + 1])) b++;
  play(Math.max(0, i - 1), b);
}
async function walk() {
  const g = G, q = g.q; if (g.walking) return;
  if (q.solved) { if (g.done.length < N) deal(); else end(g); return; }
  g.walking = true; say('Off it goes.');
  const bad = q.gaps.find(i => q.put[i].name !== q.chords[i].name), last = bad ?? q.chords.length - 1;
  const fine = await play(0, last, i => hop(i), 560);
  if (G !== g) return;
  if (!fine) { g.walking = false; hop(-1); return; }
  if (bad !== undefined) {
    const c = q.put[bad]; q.wrong++;
    g.sunk = bad; draw(); splash();
    await wait(650); if (G !== g) return;
    g.sunk = -1; delete q.put[bad]; q.sel = bad; (q.no[bad] ||= []).push(c);
    say(`Splash! ${g.level.blind ? 'That chord' : c.name} ${FEEL[c.deg]}. ${q.wrong > 1 ? q.goal.tip(q.key, q) : ''}`);
    hop(-1);
  } else {
    q.solved = true; g.done.push(q.wrong ? 'slip' : 'ok'); dots(g.done, N);
    if (q.goal.home) hop(q.chords.length);
    say(`${q.goal.yes(q)}${g.level.blind ? ` You heard ${q.chords.map(c => c.name).join(', ')}.` : ''}`);
  }
  g.walking = false; picks(); draw();
}
function end(g) {
  const n = g.done.filter(d => d === 'ok').length, got = n >= N - 1 ? 3 : n >= N / 2 ? 2 : 1;
  $('full').innerHTML = poster(true);
  P.finish({ got, title: ['', 'Home, a bit wet', 'Home before dark', 'Home and dry'][got], tell: `${n} of ${N} walks without a splash.${got < 3 ? ' Try the stones before you walk and compare how they feel.' : ''}` });
}

/* ---------- The river ---------- */
let W = 0, H = 0, geo = null;
function layout() {
  const n = G.q.chords.length, wide = W > 700, bank = H * (wide ? .42 : .4), k = wide ? 1.500 : Math.min(1.050, H / 330 + .1), hx = W - (wide ? 170 : 72);
  const x0 = wide ? W * .16 : 88, x1 = wide ? W * .72 : W * .7, y0 = H - (wide ? 52 : 40), y1 = bank + (wide ? 58 : 46);
  geo = { bank, hx, hk: wide ? 1.150 : .92, spots: Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0, s = k * (1 - t * .3) * (n > 4 && !wide ? .84 : 1);
    return { x: x0 + (x1 - x0) * (t * 1.060 - .060 * t * t), y: y0 + (y1 - y0) * t, k: s }; }) };
  geo.start = { x: -70, y: H - 34, k }; geo.home = { x: hx - 50 * geo.hk, y: bank - 2, k: k * .62 };
}
function draw() {
  const g = G; if (!g) return;
  W = $('scene').clientWidth; H = $('scene').clientHeight; if (!W) return;
  layout();
  const q = g.q;
  if ($('scene').dataset.for !== `${W} ${H} ${!!g.level.blind}` || !$('stones')) {
    $('scene').dataset.for = `${W} ${H} ${!!g.level.blind}`;
    $('scene').setAttribute('viewBox', `0 0 ${W} ${H}`);
    $('scene').innerHTML = river(W, H, geo.hx, geo.bank, geo.hk, !!g.level.blind) + `<path d="M0 ${H - 44}Q${W > 700 ? 90 : 44} ${H - 46} ${W > 700 ? 104 : 52} ${H}H0Z" fill="#33104a"/><g id="stones"></g><g id="wet"></g><g id="hog">${HOG}</g>` + reeds(W - 40, H + 8, W > 700 ? 1.200 : .8);
    if (g.pos) seat(g.pos);
  }
  $('stones').innerHTML = [...geo.spots.keys()].reverse().map(i => {
    const s = geo.spots[i], gap = q.gaps.includes(i), c = gap ? q.put[i] : q.chords[i];
    if (g.sunk === i) return '';
    const name = !c ? '' : g.level.blind && !q.solved ? (gap ? q.opts.indexOf(c) + 1 + '' : '') : c.name;
    const st = !c ? (i === q.sel ? 'gap now' : 'gap') : gap ? 'tried' : i === g.now ? 'now' : '';
    return `<g class="${gap ? 'gap' : ''}" data-gap="${gap ? i : ''}" transform="translate(0 ${i === g.now ? 3 : 0})">${stone(s.x, s.y, s.k, name, st)}</g>`;
  }).join('');
}
function seat(p) { G.pos = p; $('hog')?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y - 1).toFixed(1)}) scale(${(p.k * .95).toFixed(3)})`); }
const spot = i => { const s = i < 0 ? geo.start : i >= geo.spots.length ? geo.home : geo.spots[i]; return { ...s, x: s.x - (i >= 0 && i < geo.spots.length ? 6 * s.k : 0) }; };
function place(i) { cancelAnimationFrame(frame); G.at = i; seat(i < 0 ? { ...spot(-1), x: W > 700 ? 34 : 14, k: geo.start.k * .8 } : spot(i)); }
function hop(i) {
  const g = G, a = { ...g.pos }, b = i < 0 ? { ...spot(-1), x: W > 700 ? 34 : 14, k: geo.start.k * .8 } : spot(i), t0 = performance.now(), ms = calm ? 1 : 300;
  g.at = i; cancelAnimationFrame(frame);
  (function step(now) {
    if (G !== g) return;
    const t = Math.min(1, Math.max(0, (now - t0) / ms)), l = (p, q) => p + (q - p) * t;
    seat({ x: l(a.x, b.x), y: l(a.y, b.y) - Math.sin(Math.PI * t) * 46 * b.k, k: l(a.k, b.k) });
    if (t < 1) frame = requestAnimationFrame(step);
  })(t0);
}
function splash() {
  const s = geo.spots[G.sunk]; cancelAnimationFrame(frame); seat({ ...spot(G.sunk), y: s.y + 26 * s.k });
  $('wet').innerHTML = `<ellipse cx="${s.x}" cy="${s.y + 20 * s.k}" rx="${56 * s.k}" ry="${18 * s.k}" fill="#4b2f8f"/>` + [-50,-28,-6,18,42].map((d, i) => `<path d="M${s.x + d * s.k} ${s.y - (i % 2 ? 40 : 18) * s.k}q${9 * s.k} ${16 * s.k} 0 ${20 * s.k}q${-9 * s.k} ${-4 * s.k} 0 ${-20 * s.k}z" fill="#cdbcf7"/>`).join('');
  setTimeout(() => { if ($('wet')) $('wet').innerHTML = ''; }, 640);
}
$('scene').addEventListener('click', e => { const g = e.target.closest('[data-gap]'); if (!g || g.dataset.gap === '' || !G || G.q.solved || G.walking) return; G.q.sel = +g.dataset.gap; picks(); draw(); });
$('picks').addEventListener('click', e => { const b = e.target.closest('button'); if (b && G) pick(G.q.opts[b.dataset.i]); });
$('hear').addEventListener('click', () => G && !G.walking && hear());
$('go').addEventListener('click', () => G && walk());
const seen = new ResizeObserver(() => { if (G?.q && $('scene').clientWidth) { draw(); place(G.at); } }); seen.observe($('scene'));
$('poster').innerHTML = poster();
const P = Pages({ store: 'the-way-home', levels: LEVELS, word: 'walks', star: STAR, start: begin, stop: () => { G = null; cancelAnimationFrame(frame); } });
P.menu();
}
