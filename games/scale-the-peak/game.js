'use strict';
{
Sound.bank('piano', [42,48,54,60,66,72,78]);

/* ---------- Scales: name, first piano key, half steps upwards, fingers of the right hand ---------- */
const MAJOR = [2,2,1,2,2,2,1], MINOR = [2,1,2,2,1,2,2];
const FINGERS = '12312345';
// letters: which letter each note takes, counted from the first one. Seven-note scales use every letter once.
const scale = (root, low, steps, title, { letters = [0,1,2,3,4,5,6,7], fingers } = {}) => {
  const r = parse(root), notes = [{ m: low, name: root }]; let m = low;
  steps.forEach((s, i) => { m += s; notes.push({ m, name: spell(r.letter + letters[i + 1], mod(m, 12)) }); });
  return { root, title, notes, fingers };
};
const RANDOM = [['G',55],['D',62],['A',57],['E',64],['B',59],['F♯',54],['D♭',61],['A♭',56],['E♭',63],['B♭',58],['F',65]];
const twice = s => [{ ...s, fog: false }, { ...s, fog: true }];
const LEVELS = [
  { id: 'c', name: 'C major', about: 'The gentle hill, all white keys', trips: () => twice(scale('C', 60, MAJOR, 'C major', { fingers: FINGERS })) },
  { id: 'g', name: 'G major', about: 'One black key near the top: F♯', trips: () => twice(scale('G', 55, MAJOR, 'G major', { fingers: FINGERS })) },
  { id: 'f', name: 'F major', about: 'One black key half way: B♭', trips: () => twice(scale('F', 65, MAJOR, 'F major', { fingers: '12341234' })) },
  { id: 'am', name: 'A minor', about: 'White keys again, but the small steps have moved', trips: () => twice(scale('A', 57, MINOR, 'A minor', { fingers: FINGERS })) },
  { id: 'd', name: 'D major', about: 'Two sharps, F♯ and C♯', trips: () => twice(scale('D', 62, MAJOR, 'D major', { fingers: FINGERS })) },
  { id: 'em', name: 'E minor', about: 'Same black key as G major', trips: () => twice(scale('E', 64, MINOR, 'E minor', { fingers: FINGERS })) },
  { id: 'bb', name: 'B♭ major', about: 'Starts on a black key', trips: () => twice(scale('B♭', 58, MAJOR, 'B♭ major', { fingers: '21231234' })) },
  { id: 'har', name: 'A harmonic minor', about: 'One giant step just before the top', trips: () => twice(scale('A', 57, [2,1,2,2,1,3,1], 'A harmonic minor', { fingers: FINGERS })) },
  { id: 'blues', name: 'C blues', about: 'Six notes, crooked steps', trips: () => twice(scale('C', 60, [3,2,1,1,3,2], 'C blues', { letters: [0,2,3,4,4,6,7] })) },
  { id: 'wild', name: 'Unknown peaks', about: 'Three major scales, fog from the start',
    trips: () => shuffle(RANDOM).slice(0, 3).map(([r, m]) => ({ ...scale(r, m, MAJOR, `${r} major`), fog: true })) },
];

/* ---------- One climb ---------- */
const LW = 86, U = 21, HALF = LW / 2, START = -1; // ledge width, height of a half step, START is the snow before the first ledge
const STEP = { 1: 'half step', 2: 'whole step', 3: 'step and a half' };
let G = null, frame = 0;
const keys = Keyboard($('keys'), m => tap(m));
const say = t => { $('msg').textContent = t; };

function begin(level) {
  G = { level, trips: level.trips(), t: 0, slips: 0, taps: 0, done: [], time: 0 };
  trip();
}
function trip() {
  const g = G, s = g.trips[g.t], up = s.notes, down = up.slice(0, -1).reverse();
  g.scale = s; g.path = [...up, ...down]; g.top = up.length - 1; g.at = START; g.missed = 0; g.wrong = 0; g.began = 0; g.lock = false;
  g.steps = g.path.map((n, i) => ({ ...n, x: i * LW, y: -(n.m - up[0].m) * U }));
  g.goat = { x: -LW * 1.1, y: 26 }; g.from = { ...g.goat }; g.to = { ...g.goat }; g.t0 = 0; g.cam = { ...g.goat };
  const a = up[0].m, z = up[g.top].m;
  keys.set(isBlack(a) ? a - 1 : a, isBlack(z) ? z + 1 : z);
  build(); marks();
  const n = g.trips.length;
  say(s.fog ? (n > 2 ? `Peak ${g.t + 1} of ${n}: ${s.title}. Start on ${s.root}, then whole, whole, half, whole, whole, whole, half.` : `Now in fog, against the clock. Up and down ${s.title} from memory.`)
    : `Start on ${s.root}. ${s.fingers ? 'The small numbers are right hand fingers.' : 'Tap the keys that the ledges name.'}`);
  if (g.t === 0 || n > 2) keys.mark(a, 'hint');
  run();
}
function marks() {
  const g = G, total = g.trips.reduce((n, s) => n + s.notes.length * 2 - 1, 0);
  $('marks').innerHTML = `<li style="max-width:none;overflow:hidden"><i style="display:block;height:100%;border-radius:8px;background:var(--good);width:${100 * g.taps / total}%"></i></li>`;
}
function build() {
  const g = G, W = $('scene').clientWidth, H = $('scene').clientHeight, s = g.scale; if (!W) return;
  g.W = W; g.H = H;
  const top = g.steps[g.top];
  const words = g.steps.map((p, i) => {
    const f = s.fingers?.[i <= g.top ? i : g.path.length - 1 - i];
    return `<text class="nm" x="${p.x}" y="${p.y + 44}" data-i="${i}" ${s.fog ? 'opacity="0"' : ''}>${p.name}</text>`
      + (f && !s.fog ? `<text class="gap" x="${p.x}" y="${p.y + 64}">${f}</text>` : '');
  }).join('') + (s.fog ? '' : g.steps.slice(1).map((p, i) => { // the size of each step, written into the rock under the lower ledge
    const q = g.steps[i], d = Math.abs(p.m - q.m), low = p.y > q.y ? p : q;
    return `<text class="gap" x="${(p.x + q.x) / 2}" y="${low.y + 88}">${{ 1: 'half', 2: 'whole', 3: '1½' }[d]}</text>`;
  }).join(''));
  const fog = `<defs><linearGradient id="fog"><stop stop-color="#eaf6ff" stop-opacity="0"/><stop offset=".3" stop-color="#eaf6ff" stop-opacity=".96"/><stop offset="1" stop-color="#eaf6ff"/></linearGradient></defs><rect x="${W * .38 + 52}" width="${W}" height="${H}" fill="url(#fog)"/>`;
  const sc = $('scene'); sc.setAttribute('viewBox', `0 0 ${W} ${H}`);
  sc.innerHTML = SKY(W, H) + `<circle cx="${W * .2}" cy="${H * .22}" r="30" fill="#ffd23f"/>` + cloud(W * .55, H * .24, .7)
    + `<g id="far">${alps(W + 900, H + 30, Math.min(H, 420) * .8, 23, '#7fa3e0', '#fff', '#6a8fd2')}</g>`
    + `<g id="world"><g transform="translate(${top.x + 24} ${top.y})">${FLAG(s.root)}</g>${rock(g.steps, HALF, 900)}${words}</g>${s.fog ? fog : ''}<g id="goat"><g id="lean">${GOAT}</g></g>`;
}
function run() {
  cancelAnimationFrame(frame);
  const g = G;
  (function step(now) {
    if (G !== g || !$('world')) return;
    const long = calm ? 1 : 190, k = Math.min(1, (now - g.t0) / long) || 0, e = k * k * (3 - 2 * k);
    const hop = Math.sin(Math.PI * k) * (24 + Math.max(0, g.from.y - g.to.y) * .3);
    g.goat.x = g.from.x + (g.to.x - g.from.x) * e; g.goat.y = g.from.y + (g.to.y - g.from.y) * e - hop;
    const c = calm ? 1 : .14;
    g.cam.x += (g.goat.x - g.cam.x) * c; g.cam.y += (g.from.y + (g.to.y - g.from.y) * e - g.cam.y) * c;
    const ox = g.W * .38 - g.cam.x, oy = g.H * .6 - g.cam.y, shake = now < g.shake ? Math.sin(now / 18) * 7 : 0;
    $('world').setAttribute('transform', `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`);
    $('far').setAttribute('transform', `translate(${(-60 - g.cam.x * .12).toFixed(1)} ${(-g.cam.y * .12).toFixed(1)})`);
    $('goat').setAttribute('transform', `translate(${(ox + g.goat.x - 6).toFixed(1)} ${(oy + g.goat.y - 4).toFixed(1)}) rotate(${shake.toFixed(1)}) scale(.86)`);
    frame = requestAnimationFrame(step);
  })(performance.now());
}
function jump(x, y) { const g = G; g.from = { ...g.to }; g.to = { x, y }; g.t0 = performance.now(); }

function why(m) { // what to do next, seen from the ledge where the goat stands
  const g = G, next = g.path[g.at + 1], here = g.path[g.at];
  if (!here) return `The climb starts on ${next.name}.`;
  const d = next.m - here.m, size = STEP[Math.abs(d)], way = d > 0 ? 'right' : 'left';
  const how = { 1: `the very next key to the ${way}`, 2: `skip one key to the ${way}`, 3: `skip two keys to the ${way}` }[Math.abs(d)];
  const said = (m - here.m) * d <= 0 ? `The goat wants to go ${d > 0 ? 'up' : 'down'}.` : Math.abs(m - here.m) > Math.abs(d) ? 'Too far.' : 'Not far enough.';
  return `${said} From ${here.name} it is a ${size} ${d > 0 ? 'up' : 'down'}: ${how}.`;
}
async function tap(m) {
  const g = G; if (!g || g.lock) return;
  Sound.note(m, { length: .9 });
  const i = g.at + 1, want = g.path[i];
  if (m !== want.m) {
    if (!g.missed) g.slips++;
    g.missed++; g.shake = performance.now() + 260;
    keys.clear(); keys.mark(m, 'bad', 500);
    if (g.missed > 1) keys.mark(want.m, 'hint');
    say(g.missed > 1 ? `It is ${want.name}, the yellow key.` : why(m));
    return;
  }
  if (g.scale.fog && !g.began) g.began = performance.now();
  g.missed = 0; g.at = i; g.taps++;
  keys.clear(); keys.mark(m, 'good', 260);
  jump(g.steps[i].x, g.steps[i].y); marks();
  const t = $('scene').querySelector(`[data-i="${i}"]`); if (t) t.setAttribute('opacity', 1);
  if (i === g.top) say(`${want.name}, the top! Now back down the same way.`);
  else if (i < g.path.length - 1) say(i < g.top ? (i ? 'Up and up.' : 'Good start.') : 'Down the other side.');
  else {
    g.lock = true;
    if (g.scale.fog) g.time += performance.now() - g.began;
    say('Down safely.');
    await wait(500); if (G !== g) return;
    const r = g.scale.notes[0].m, third = g.scale.notes[2].m - r === 4 ? 4 : 3;
    Sound.chord([r, r + third, r + 7, r + 12], { length: 1.6 });
    await wait(1200); if (G !== g) return;
    if (++g.t < g.trips.length) trip(); else end(g);
  }
}
function end(g) {
  const got = g.slips <= 1 ? 3 : g.slips <= g.trips.length * 3 ? 2 : 1, sec = Math.round(g.time / 100) / 10, old = P.best[g.level.id];
  const best = !g.slips || g.slips <= 1 ? (!old || sec < old) : false;
  if (best) { P.best[g.level.id] = sec; P.save(); }
  $('full').innerHTML = poster(g.trips[g.trips.length - 1].root);
  const clean = g.slips ? `${g.slips} ${g.slips === 1 ? 'slip' : 'slips'} on ${g.taps} steps.` : `Not one slip on ${g.taps} steps.`;
  P.finish({ got, title: got === 3 ? 'What a view!' : got === 2 ? 'Good climb!' : 'You made it!',
    tell: `${clean} ${g.trips.length > 2 ? 'Three peaks' : 'The foggy trip'} took ${sec} seconds${best && old ? `, faster than your ${old}` : best ? '' : old ? `. Your best with at most one slip is ${old}` : ''}.` });
}
const seen = new ResizeObserver(() => G && $('scene').clientWidth && build()); seen.observe($('scene'));
$('poster').innerHTML = poster();
const P = Pages({ store: 'scale-the-peak', levels: LEVELS, word: 'peaks', star: STAR, start: begin, stop: () => { G = null; cancelAnimationFrame(frame); } });
P.menu();
}
