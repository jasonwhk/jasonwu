'use strict';
{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- The tricks ----------
   A trick goes round and round. l and r say when each paw is hit, as parts of one round, which lasts d seconds.
   words: one syllable for every moment in the round when something is hit. */
const even = n => Array.from({ length: n }, (_, i) => i / n);
const TRICKS = [
  { name: 'Side by side', about: 'Both paws at the same time', l: even(4), r: even(4), d: 2.6 },
  { name: 'Take turns', about: 'Left, right, left, right', l: even(2), r: [.25, .75], d: 1.7 },
  { name: 'One and two', about: 'The right is twice as fast', l: even(2), r: even(4), d: 2.1 },
  { name: 'Two and one', about: 'The left is twice as fast', l: even(4), r: even(2), d: 2.1 },
  { name: 'One and three', about: 'A little waltz', l: [0], r: even(3), d: 1.5 },
  { name: 'The limp', about: 'Steady left, bouncy right', l: even(4), r: [0, .375, .75], d: 2.3 },
  { name: 'Two against three', about: 'The famous one', l: even(2), r: even(3), d: 2, words: ['not', 'dif', 'fi', 'cult'] },
  { name: 'Three against two', about: 'The same, other way round', l: even(3), r: even(2), d: 2, words: ['not', 'dif', 'fi', 'cult'] },
  { name: 'Three against four', about: 'Say the words out loud', l: even(3), r: even(4), d: 2.7, words: ['pass', 'the', 'bread', 'and', 'but', 'ter'] },
  { name: 'Four against five', about: 'For real show-offs', l: even(4), r: even(5), d: 3.4 },
];
const STAR = 'M12 2L15 9L22 9.5L16.5 14L18.5 21L12 17L5.5 21L7.5 14L2 9.5L9 9Z';

/* ---------- Sound: a low drum on the left, a high block on the right ---------- */
const SOUND = [
  BEAT.drum({ tones: [[270, 196, .02, 1, .1], [530, 400, .02, .4, .05]], hiss: [['lp', 1600, .7, .5, .008]], peak: .9 }),
  BEAT.drum({ tones: [[1046, 1046, 1, 1, .045], [2530, 2530, 1, .3, .02]], hiss: [['hp', 2500, .7, .3, .003]], peak: .62 }),
];
const plop = BEAT.drum({ tones: [[420, 90, .05, 1, .07]], hiss: [['lp', 700, .7, .6, .03]], peak: .5 });

/* ---------- The picture ---------- */
const PX = [74, 326], PY = 372, TOP = 40; // the paws and the highest throw
const BALL = [
  '<circle r="21" fill="#d81e5b"/><path d="M6 -20A21 21 0 0 1 6 20C16 8 16 -8 6 -20Z" fill="#a51142"/><path d="M-20 -6Q0 4 20 -6M-20 6Q0 16 19 8" fill="none" stroke="#fff" stroke-width="4"/>',
  '<circle r="21" fill="#ff6a13"/><path d="M6 -20A21 21 0 0 1 6 20C16 8 16 -8 6 -20Z" fill="#cf4a00"/><path d="M0 -11L3 -3L11 -3L5 2.5L7 11L0 6L-7 11L-5 2.5L-11 -3L-3 -3Z" fill="#fff"/>',
];
const arm = (x, s) => `M${200 + s * 46} 330C${200 + s * 80} 408 ${x - s * 34} 420 ${x} ${PY + 26}`;
const PANDA = `<ellipse cx="200" cy="470" rx="190" ry="12" fill="#2b152430"/>
  <path d="M258 448C330 462 372 440 366 400" fill="none" stroke="#b9431f" stroke-width="40" stroke-linecap="round"/><path d="M286 453l6 0M330 449l6 -3M360 424l3 -6" stroke="#f0a35c" stroke-width="40"/><path d="M366 402v-2" stroke="#2b1524" stroke-width="40" stroke-linecap="round"/>
  <path d="M132 468C116 380 136 296 200 296C264 296 284 380 268 468Z" fill="#b9431f"/><path d="M220 299C268 312 282 390 268 468H232C250 400 250 340 220 299Z" fill="#8f2f13"/><path d="M160 468C152 410 170 366 200 366C230 366 248 410 240 468Z" fill="#2b1524"/>
  <ellipse cx="160" cy="464" rx="34" ry="16" fill="#2b1524"/><ellipse cx="240" cy="464" rx="34" ry="16" fill="#2b1524"/>`;
const HEAD = `<g id="head"><path d="M118 214C96 178 104 146 126 144C150 144 164 168 168 190ZM282 214C304 178 296 146 274 144C250 144 236 168 232 190Z" fill="#fff"/><path d="M124 204C110 180 114 160 127 158C142 158 152 176 156 192ZM276 204C290 180 286 160 273 158C258 158 248 176 244 192Z" fill="#8f2f13"/>
  <path d="M200 176C262 176 298 214 294 252C290 296 246 316 200 316C154 316 110 296 106 252C102 214 138 176 200 176Z" fill="#c94d24"/><path d="M226 178C270 184 298 216 294 252C290 292 252 314 212 316C262 296 268 216 226 178Z" fill="#a53a17"/>
  <path d="M108 262C116 240 138 236 152 250C160 270 150 292 134 298C118 290 108 278 108 262ZM292 262C284 240 262 236 248 250C240 270 250 292 266 298C282 290 292 278 292 262Z" fill="#fff"/><path d="M146 214C150 202 168 200 174 210C170 218 152 222 146 214ZM254 214C250 202 232 200 226 210C230 218 248 222 254 214Z" fill="#fff"/>
  <path d="M154 312C158 274 178 258 200 258C222 258 242 274 246 312C218 318 182 318 154 312Z" fill="#fff"/>
  <g id="eyes"><circle cx="164" cy="240" r="11" fill="#2b1524"/><circle cx="236" cy="240" r="11" fill="#2b1524"/><circle cx="168" cy="236" r="4" fill="#fff"/><circle cx="240" cy="236" r="4" fill="#fff"/></g>
  <path d="M188 268h24c0 9 -7 14 -12 14c-5 0 -12 -5 -12 -14Z" fill="#2b1524"/><path id="mouth" d="M182 288q9 11 18 0q9 11 18 0" fill="none" stroke="#2b1524" stroke-width="4" stroke-linecap="round"/>
  <path d="M168 180C172 150 188 136 200 118C212 136 228 150 232 180C212 188 188 188 168 180Z" fill="#d81e5b"/><path d="M200 118C212 136 228 150 232 180C224 183 216 185 208 185C212 160 208 138 200 118Z" fill="#a51142"/><circle cx="200" cy="116" r="10" fill="#fff"/></g>`;
const paw = (x, i) => `<g class="paw" data-i="${i}"><path d="${arm(x, i ? 1 : -1)}" fill="none" stroke="#2b1524" stroke-width="34" stroke-linecap="round"/><ellipse cx="${x}" cy="${PY + 24}" rx="29" ry="19" fill="#2b1524"/><path d="M${x - 14} ${PY + 20}q14 9 28 0" fill="none" stroke="#6b4256" stroke-width="5" stroke-linecap="round"/></g>`;
$('stage').innerHTML = `${PANDA}${HEAD}${paw(PX[0], 0)}${paw(PX[1], 1)}<g id="ball0">${BALL[0]}</g><g id="ball1">${BALL[1]}</g><g id="bits"></g>`;
$('poster').innerHTML = `${PANDA}${HEAD.replaceAll(/ id="\w+"/g, '')}${paw(PX[0], 0)}${paw(PX[1], 1)}<g transform="translate(${PX[0]} 160)">${BALL[0]}</g><g transform="translate(${PX[1]} 250)">${BALL[1]}</g>`;
const balls = [$('ball0'), $('ball1')], paws = [...$('stage').querySelectorAll('.paw')], pawAt = [-9, -9];
let bits = [], face = '';
function look(m) { // calm, happy or oops
  if (m === face) return; face = m;
  $('mouth').setAttribute('d', m === 'oops' ? 'M190 298q10 -14 20 0' : m === 'happy' ? 'M180 287q20 24 40 0Z' : 'M182 288q9 11 18 0q9 11 18 0');
  $('mouth').setAttribute('fill', m === 'happy' ? '#d81e5b' : 'none');
}

/* ---------- The round on paper ---------- */
const moments = t => [...new Set([...t.l, ...t.r])].sort((a, b) => a - b);
const sx = f => 34 + 300 * f;
function drawStrip() {
  const t = trick, w = t.words, y = w ? [16, 38] : [24, 50];
  $('strip').innerHTML = `<path d="M${sx(0)} ${y[0]}H${sx(1)}M${sx(0)} ${y[1]}H${sx(1)}" stroke="#2b152422" stroke-width="3" stroke-linecap="round"/><path id="hand" d="M0 6V${w ? 48 : 68}" stroke="#2b1524" stroke-width="3" stroke-linecap="round" transform="translate(${sx(0)} 0)"/>
    ${t.l.map(f => `<circle cx="${sx(f)}" cy="${y[0]}" r="8" fill="#d81e5b"/>`).join('')}${t.r.map(f => `<circle cx="${sx(f)}" cy="${y[1]}" r="8" fill="#ff6a13"/>`).join('')}
    <g fill="#2b1524"><text x="10" y="${y[0] + 5}">L</text><text x="9" y="${y[1] + 5}">R</text>${w ? moments(t).map((f, i, all) => { const near = d => Math.abs((all[i + d] ?? 9) - f) < .1, side = near(1) ? ['end', 8] : near(-1) ? ['start', -4] : ['middle', 0]; return `<text class="word" x="${sx(f) + side[1]}" y="66" text-anchor="${side[0]}">${w[i]}</text>`; }).join('') : ''}</g>`;
}

/* ---------- What is remembered ---------- */
let saved = { best: {}, rounds: {}, speed: '1' };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('both-paws')) }; } catch {}
const keep = () => { try { localStorage.setItem('both-paws', JSON.stringify(saved)); } catch {} };

/* ---------- The game ----------
   plan holds the rounds: start t, length d, which paws play, how loud the guide is. hits holds every landing of a ball. */
let trick = TRICKS[0], faster = false, state = 'idle', run = 0, plan = [], hits = [[], []], strays = 0, drops = 0, offs = [], lastRound = null;
const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };
const later = (at, fn) => { const id = run, go = () => { if (id !== run) return; const w = at - BEAT.now(); if (w > .004) setTimeout(go, Math.min(200, w * 1000)); else fn(); }; go(); };
function buttons(...list) { $('act').classList.toggle('off', !list.length); ['main', 'second', 'third'].forEach((id, i) => { const o = list[i]; $(id).hidden = !o; if (o) { $(id).textContent = o[0]; $(id).onclick = o[1]; } }); if (!list.length) { $('main').hidden = false; $('main').textContent = ' '; } }
function open(t) {
  BEAT.audio(); run++; trick = t; state = 'ready'; hits = [[], []]; plan = [];
  $('menu').hidden = true; $('game').hidden = false; $('leave').hidden = false; $('out').hidden = true; $('where').textContent = t.name; scrollTo(0, 0);
  drawStrip(); look('calm'); say(matchMedia('(hover:hover)').matches ? 'F is the left paw, J the right. Hit them as the balls land.' : 'Tap the left and right half of the screen as the balls land.');
  offer(['Juggle', () => go(false)]);
}
function offer(first) { buttons(first, ['Hear it', hear], ...(saved.best[TRICKS.indexOf(trick)] ? [['Speed up', () => go(true)]] : [])); }
const ROUNDS = [ // paws that play, how loud the guide is, does it count, what to say
  [1, 0, .5, 0, 'Left paw first.'], [1, 0, .5, 0], [0, 1, .5, 0, 'Now the right paw.'], [0, 1, .5, 0], [1, 1, .5, 1, 'Both paws!'], [1, 1, .5, 1],
  [1, 1, 0, 1, 'Now without help.'], [1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 0, 1, 'Last one!'],
];
function round(t, d, [l, r, guide, counts, text]) {
  const c = { t, d, l, r, counts, text }; plan.push(c);
  [l && trick.l, r && trick.r].forEach((fs, i) => { for (const f of fs || []) { hits[i].push({ t: t + f * d, d, counts, state: '' }); if (guide) BEAT.play(SOUND[i], t + f * d, guide); } });
  if (!guide) BEAT.play(BEAT.click, t, .35);
  return t + d;
}
async function begin(demo) {
  const id = ++run; await BEAT.audio(); if (id !== run) return 0;
  BEAT.hush(); BEAT.awake(true); buttons(); $('game').classList.add('live'); state = demo ? 'demo' : 'play';
  plan = []; hits = [[], []]; strays = drops = 0; offs = []; lastRound = null; look('calm'); say(demo ? 'Listen and watch.' : 'Ready…');
  const d = trick.d * saved.speed, at = BEAT.now() + .3; // four clicks as a count, spread over one round
  for (let i = 0; i < 4; i++) BEAT.play(i ? BEAT.click : BEAT.clickHigh, at + i * d / 4, .6);
  return at + d;
}
async function go(quick) {
  faster = quick; let t = await begin(); if (!t) return;
  const d = trick.d * saved.speed;
  if (!quick) { for (const r of ROUNDS) t = round(t, d, r); later(t + .25, finish); return; }
  t = round(t, d, [1, 1, .5, 0, 'Here we go.']);
  const more = (at, len) => { const end = round(at, len, [1, 1, 0, 1]); later(at - .4, () => more(end, len * .965)); };
  more(t, d);
}
async function hear() {
  let t = await begin(true); if (!t) return;
  for (let i = 0; i < 4; i++) t = round(t, trick.d * saved.speed, [1, 1, .9, 0]);
  later(t, () => { stop(); say('Your turn.'); offer(['Juggle', () => go(false)]); });
}
function stop() { run++; BEAT.hush(); BEAT.awake(false); state = 'ready'; hits = [[], []]; plan = []; $('game').classList.remove('live'); }
const slack = (i, h) => { const f = i ? trick.r : trick.l, gap = Math.min(...f.map((x, k) => (k + 1 < f.length ? f[k + 1] : f[0] + 1) - x)); return Math.min(.13, gap * h.d * .42); };
function tap(i, e) {
  if ($('game').hidden) return;
  BEAT.audio(); BEAT.play(SOUND[i]); pawAt[i] = performance.now() / 1000; navigator.vibrate?.(8);
  if (state !== 'play') return;
  const at = BEAT.tapped(e);
  let best = null; for (const h of hits[i]) if (!h.state && Math.abs(at - h.t) < slack(i, h) && (!best || Math.abs(at - h.t) < Math.abs(at - best.t))) best = h;
  if (best) { best.state = 'ok'; best.off = at - best.t; offs.push(best.off); if (best.counts) look('happy'); return; }
  const near = Math.min(...hits[i].map(h => Math.abs(at - h.t)));
  if (at > plan[0].t - .1 && near < 9) { const c = plan.findLast(p => at >= p.t - .1); if (c?.counts && at < plan.at(-1).t + plan.at(-1).d) strays++; if (near < .3) offs.push(hits[i].map(h => at - h.t).sort((a, b) => Math.abs(a) - Math.abs(b))[0]); }
}
function drop(i, y) {
  drops++; look('oops'); BEAT.play(plop, 0, .6);
  if (faster && state === 'play' && drops >= 5) { const id = run; setTimeout(() => id === run && finish(), 500); }
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = BALL[i]; $('bits').append(g); bits.push({ g, x: PX[i], y, vx: (i ? 1 : -1) * 40, vy: 40 });
}
function finish() {
  const all = [0, 1].map(i => hits[i].filter(h => h.counts && (h.state || !faster))), ok = all.map(a => a.filter(h => h.state === 'ok').length), k = TRICKS.indexOf(trick);
  const rounds = plan.filter(p => p.counts && p.t + p.d < BEAT.heard()).length, late = BEAT.slow(offs); stop(); state = 'ready';
  if (faster) {
    const was = saved.rounds[k] || 0; if (rounds > was) { saved.rounds[k] = rounds; keep(); }
    BEAT.tune([[60, 0, .15], [55, .16, .3]]); say(`Five balls on the floor. You lasted ${rounds} ${rounds === 1 ? 'round' : 'rounds'}. ${rounds > was ? 'That is your best.' : `Your best is ${was}.`}`);
    buttons(['Again', () => go(true)], ['All tricks', leave]); return;
  }
  const n = all[0].length + all[1].length, part = (ok[0] + ok[1]) / (n + strays), stars = part >= .95 ? 3 : part >= .85 ? 2 : part >= .7 ? 1 : 0;
  if (stars > (saved.best[k] || 0)) { saved.best[k] = stars; keep(); }
  look(stars ? 'happy' : 'calm'); if (stars) BEAT.tune([[67, 0, .12], [72, .12, .12], [76, .24, .12], [79, .36, .4]]);
  const count = `Left ${ok[0]} of ${all[0].length}, right ${ok[1]} of ${all[1].length}`;
  if (late && stars < 3) { say(`${count}. Your taps are all off by the same bit. With wireless headphones, check your timing.`); buttons(['Again', () => go(false)], ['Check my timing', BEAT.check]); return; }
  say(`${stars ? `${stars} of 3 stars. ` : ''}${count}${strays ? `, ${strays} extra ${strays === 1 ? 'tap' : 'taps'}` : ''}.${stars ? '' : ' A slower speed helps.'}`);
  const next = TRICKS[k + 1];
  stars > 1 && next ? buttons(['Next trick', () => open(next)], ['Again', () => go(false)], ['Speed up', () => go(true)]) : offer(['Again', () => go(false)]);
}

/* ---------- Moving pictures ---------- */
let lastFrame = 0;
function draw(ms) {
  requestAnimationFrame(draw);
  if ($('game').hidden) return;
  const dt = clamp((ms - lastFrame) / 1000, 0, .05), now = ms / 1000, t = BEAT.heard(); lastFrame = ms;
  for (const i of [0, 1]) {
    const list = hits[i]; let y = PY;
    const k = list.findIndex(h => h.t > t), next = list[k], prev = k < 0 ? list.at(-1) : list[k - 1];
    if (next && (state === 'play' || state === 'demo')) { // a ball lands exactly on the beat; before a paw's first beat it is thrown up once as a warning
      const air = prev && next.t - prev.t < next.d * 1.05 ? next.t - prev.t : Math.min(.8, next.d / 2), u = 1 - (next.t - t) / air;
      if (u > 0) y = PY - 4 * u * (1 - u) * (PY - TOP) * clamp(Math.sqrt(air / 1.1), .3, 1);
    }
    if (state === 'play') for (const h of list) if (!h.state && t > h.t + slack(i, h) + .02) { h.state = 'miss'; if (h.counts) drop(i, y); }
    if (state === 'demo') for (const h of list) if (!h.state && t >= h.t) { h.state = 'ok'; pawAt[i] = now; }
    balls[i].setAttribute('transform', `translate(${PX[i]} ${y.toFixed(1)}) rotate(${calm.matches ? 0 : ((y - PY) * 1.4).toFixed(0)})`);
    const s = now - pawAt[i], up = s < .16 ? Math.sin(Math.PI * s / .16) * 13 : 0;
    paws[i].setAttribute('transform', `translate(0 ${-up.toFixed(1)})`);
  }
  const c = plan.findLast(p => t >= p.t);
  if (c && c !== lastRound) { lastRound = c; if (c.text) say(c.text); if (face === 'oops') look('calm'); }
  const soon = plan.find(p => p.text && p.t > t && p.t - t < p.d * .5); // say it half a round early
  if (soon && soon !== plan[0]) say(soon.text);
  if (faster && c && state === 'play' && c.counts) say(`Round ${plan.filter(p => p.counts).indexOf(c) + 1}. ${5 - Math.min(5, drops)} ${drops === 4 ? 'ball' : 'balls'} left.`);
  const f = c && state !== 'ready' ? clamp((t - c.t) / c.d, 0, 1) : 0;
  $('hand')?.setAttribute('transform', `translate(${sx(f).toFixed(1)} 0)`);
  if (trick.words) { const ms = moments(trick), on = c && state !== 'ready' ? ms.findLastIndex(m => f >= m - .001) : -1; document.querySelectorAll('.word').forEach((w, i) => w.setAttribute('fill', i === on ? '#d81e5b' : '#2b1524')); }
  if (!calm.matches) $('head').setAttribute('transform', c ? `rotate(${(3 * Math.sin(2 * Math.PI * f)).toFixed(2)} 200 310)` : '');
  bits = bits.filter(b => { b.vy += 900 * dt; b.y += b.vy * dt; b.x += b.vx * dt; if (b.y > 620) { b.g.remove(); return false; } b.g.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${(b.y * 1.2).toFixed(0)})`); return true; });
}

/* ---------- Menu and controls ---------- */
function menu() {
  const next = TRICKS.findIndex((_, i) => (saved.best[i] || 0) < 2);
  $('tricks').innerHTML = TRICKS.map((t, i) => { const b = saved.best[i] || 0;
    return `<li><button data-i="${i}" class="${i === next ? 'next' : ''}"><b aria-label="Left ${t.l.length}">${t.l.length}</b><b aria-label="right ${t.r.length}">${t.r.length}</b><div><h2>${t.name}</h2><span>${saved.rounds[i] ? `${t.about}. Fast record: ${saved.rounds[i]}` : t.about}</span></div><span class="got" role="img" aria-label="${b} of 3 stars">${[0, 1, 2].map(k => `<svg viewBox="0 0 24 23" class="${k < b ? 'on' : ''}"><path d="${STAR}"/></svg>`).join('')}</span></button></li>`; }).join('');
}
function leave() { stop(); state = 'idle'; $('menu').hidden = false; $('game').hidden = true; $('leave').hidden = true; $('out').hidden = self !== top; $('where').textContent = ''; menu(); }
$('tricks').onclick = e => { const b = e.target.closest('button'); if (b) open(TRICKS[b.dataset.i]); };
$('leave').onclick = leave; $('timingOpen').onclick = BEAT.check;
$('speed').value = saved.speed; if (!$('speed').value) $('speed').value = saved.speed = '1';
$('speed').onchange = e => { saved.speed = e.target.value; keep(); };
addEventListener('pointerdown', e => {
  if (e.button > 0 || $('game').hidden || e.target.closest('header,dialog') || (e.target.closest('#act') && !$('act').classList.contains('off'))) return;
  if (state === 'play') e.preventDefault(); tap(e.clientX < innerWidth / 2 ? 0 : 1, e);
});
$('game').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('game').hidden || document.querySelector('dialog[open]')) return;
  const i = { f: 0, d: 0, ArrowLeft: 0, j: 1, k: 1, ArrowRight: 1 }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (i !== undefined) { e.preventDefault(); tap(i, e); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'play' || state === 'demo')) { stop(); say('The panda took a break while you were away.'); offer(['Juggle', () => go(false)]); } });
if (self !== top) $('out').hidden = true;
menu(); requestAnimationFrame(draw);
}
