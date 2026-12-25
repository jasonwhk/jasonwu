/* The exercise screen: lesson page, questions, answers, bosses, level test and reviews. */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const md = s => esc(s).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(,;:])_(.+?)_(?=$|[\s).,;:?!])/g, '$1<i lang="de">$2</i>');
const byId = id => LESSONS.find(l => l.id === id);
const COLORS = { a1: ['#b9673a', '#6f3420'], a2: ['#99443f', '#571f24'], b1: ['#5d4a66', '#33253c'], b2: ['#2c3a6b', '#151d40'] };
const ART_NAME = { der: 'der', die: 'die', das: 'das', plural: 'pl', 'plural (keine)': 'pl' };
const rnd = () => randomFrom(Math.random() * 2 ** 32);
const play = $('#play');
let run = null;

function open(level, title) {
  const [a, b] = COLORS[level]; play.style.setProperty('--soil', a); play.style.setProperty('--dark', b); play.hidden = false; document.body.style.overflow = 'hidden';
  play.innerHTML = `<div id="bar"><button id="quit" aria-label="Close">${ART.ic('close')}</button><div class="t">${esc(title)}</div><div id="side"></div></div><div id="dig" hidden></div><div id="body"><div></div></div><div id="sheet" hidden></div>`;
  $('#quit').onclick = close;
}
function close() { stopRun(); play.hidden = true; play.innerHTML = ''; document.body.style.overflow = ''; draw(); }
function stopRun() { if (run?.timer) cancelAnimationFrame(run.timer); if (run?.stop) run.stop(); run = null; }
const body = () => $('#body>div');

/* the lesson page, also used as the grammar book */
function lessonHTML(l) {
  const [head, ...rows] = l.table, c = h => ART_NAME[h.toLowerCase()] || '';
  return `<div class="les"><h2>${esc(l.title)}</h2><p class="de" lang="de">${esc(l.de)} · ${l.level.name}</p><ul>${l.rules.map(r => `<li>${md(r)}</li>`).join('')}</ul>
${head ? `<div class="scroll"><table><tr>${head.map(h => `<th class="${c(h)}">${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}
<div class="exs">${l.ex.map(([d, e]) => `<p lang="de">${esc(d)}<span lang="en">${esc(e)}</span></p>`).join('')}</div></div>`;
}
function lessonPage(l) {
  stopRun(); open(l.level.id, l.level.name); const s = save.les[l.id];
  body().innerHTML = lessonHTML(l) + `<div class="push"></div><div class="stick"><button class="btn" id="start">${s ? 'Dig again' : 'Start digging'}</button></div>`;
  $('#start').onclick = () => startLesson(l);
}

/* A run: queue of questions. mode: lesson, review, boss, test. */
function startLesson(l) { const r = rnd(); begin({ mode: 'lesson', l, level: l.level.id, title: l.title, qs: lessonRun(l, save.les[l.id]?.p || 0, r), r }); }
function startReview() {
  const list = due().sort((a, b) => a.due - b.due).slice(0, 15).map(x => ({ ...parse(x.q), lesson: x.l })); if (!list.length) return;
  begin({ mode: 'review', level: 'a2', title: 'Review', qs: list, r: rnd() });
}
const quick = q => q.k === 'gap' && q.parts.filter(p => p.right !== undefined).length === 1 && q.parts.some(p => p.opts);
function startBoss(lv) {
  const r = rnd(); begin({ mode: 'boss', lv, level: lv.id, title: BOSS[lv.id].name, qs: mixed(lv.lessons, 26, r, quick), r, hp: 10, lamps: 3, secs: 18 });
}
const BOSS = { a1: { art: 'der', name: 'Der Maulwurf', en: 'the mole' }, a2: { art: 'die', name: 'Die Kröte', en: 'the toad' }, b1: { art: 'das', name: 'Das Wiesel', en: 'the weasel' }, b2: { art: 'pl', name: 'Die Fledermäuse', en: 'the bats' } };
function startTest() {
  const r = rnd(), qs = LEVELS.flatMap(lv => { const p = mixed(lv.lessons, 6, r, q => quick(q) && lv.lessons.some(l => l.items.includes(q.line))); return p.map(q => ({ ...q, lv: lv.id })); });
  begin({ mode: 'test', level: 'a1', title: 'Find my level', qs, r, score: {} });
}
function begin(o) {
  stopRun(); run = { i: 0, wrong: 0, combo: 0, best: 0, right: 0, missed: new Set(), total: o.qs.length, ...o }; open(o.level, o.title);
  if (o.mode === 'lesson') { $('#side').innerHTML = '<button id="rule">Rule</button>'; $('#rule').onclick = showRule; }
  $('#dig').hidden = false; $('#dig').innerHTML = `<div class="hole"></div>${ART.badger()}` + (o.mode === 'boss' ? `<div class="hp"><i style="width:100%"></i></div><div class="bossy">${ART.boss[o.lv.id]}</div><div class="clock"></div>` : `<div class="goal">${ART.star(true).replace('class="star on"', 'viewBox="0 0 20 20" fill="#ffd23f"').replace('viewBox="0 0 20 20" viewBox="0 0 20 20"', 'viewBox="0 0 20 20"')}</div>`);
  if (o.mode === 'boss') lamps(); progress(); ask();
}
function lamps() { $('#side').innerHTML = `<div class="lamps" role="img" aria-label="${run.lamps} lamps left">${[1, 2, 3].map(i => `<i class="${i <= run.lamps ? 'on' : ''}"></i>`).join('')}</div>`; }
function progress() {
  const w = $('#dig').clientWidth, f = run.mode === 'boss' ? .22 : run.mode === 'test' ? run.i / run.total : run.right / run.total, x = 78 + f * (w - 78 - 62);
  $('#dig .hole').style.width = x + 'px'; $('#dig .badger').style.left = x - 76 + 'px';
}
function showRule() {
  if ($('#over')) return; const d = document.createElement('div'); d.id = 'over'; d.style.cssText = 'position:absolute;inset:0;background:#fff;overflow-y:auto;z-index:3'; d.innerHTML = `<div style="max-width:640px;margin:auto;padding:20px 18px 24px">${lessonHTML(run.l)}<div class="stick"><button class="btn">Back to the question</button></div></div>`;
  play.append(d); $('.btn', d).onclick = () => d.remove();
}

const DO = { match: 'Tap the pairs that belong together', build: 'Put the sentence together', fix: 'One word is wrong. Tap it' };
function ask() {
  const q = run.q = run.qs[run.i]; $('#sheet').hidden = true; $('#sheet').className = ''; run.done = false; run.vals = []; $('#body').scrollTop = 0;
  if (q.k === 'gap') { run.gaps = q.parts.filter(p => p.right !== undefined); run.g = 0; drawGap(); }
  if (q.k === 'build') drawBuild(); if (q.k === 'fix') drawFix(); if (q.k === 'match') drawMatch();
  if (run.mode === 'boss') { run.left = run.secs * 1000; let t = performance.now(); const tick = now => { if (!run || run.done) return; run.left -= Math.min(100, now - t); t = now; $('#dig .clock').style.width = Math.max(0, run.left / run.secs / 10) + '%'; if (run.left <= 0) return finish(false, 'Time is up'); run.timer = requestAnimationFrame(tick); }; run.timer = requestAnimationFrame(tick); }
}
const eng = q => q.en ? `<p class="eng">${esc(q.en)}</p>` : '';
const isGender = o => o.length === 3 && ['der', 'die', 'das'].every(x => o.includes(x));

function drawGap(show) {
  const q = run.q, g = run.gaps[run.g]; let n = -1;
  const text = q.parts.map(p => { if (p.right === undefined) return esc(p); n++; const v = run.vals[n]; return `<span class="blank ${show ? show[n] ? 'yes' : 'bad' : n === run.g ? 'now' : ''}">${v !== undefined ? esc(v) : '&nbsp;'}</span>`; }).join('');
  const head = `<p class="do">${g.typed ? 'Type the missing word' + (g.hint ? `: <b lang="de">${esc(g.hint)}</b>` : '') : 'Choose what fits'}</p><p class="say" lang="de">${text}</p>${eng(q)}`;
  if (g.typed) {
    body().innerHTML = head + `<form><input id="ans" lang="de" aria-label="Your answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="keys">${[...'äöüß'].map(c => `<button type="button" aria-label="Insert ${c}">${c}</button>`).join('')}<button type="button" aria-label="Capital letter">⇧</button></div><button class="btn" style="width:100%">Check</button></form>`;
    const a = $('#ans'); a.focus({ preventScroll: true });
    $$('.keys button').forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => { if (run.done) return; if (b.textContent === '⇧') a.value = a.value ? (/^[a-zäöü]/.test(a.value) ? a.value[0].toUpperCase() : a.value[0].toLowerCase()) + a.value.slice(1) : a.value; else { const s = a.selectionStart ?? a.value.length; a.value = a.value.slice(0, s) + b.textContent + a.value.slice(a.selectionEnd ?? s); a.setSelectionRange(s + 1, s + 1); } a.focus({ preventScroll: true }); }; });
    $('form').onsubmit = e => { e.preventDefault(); if (run.done || !a.value.trim()) return; const c = checkTyped(a.value, g.typed); a.blur(); a.disabled = true; $('form .btn').hidden = true; run.vals[run.g] = a.value.trim(); nextGap(c !== 'no', c === 'almost'); };
    return;
  }
  const o = run.r.shuffle(g.opts), three = isGender(o); if (three) o.sort((a, b) => 'der die das'.indexOf(a) - 'der die das'.indexOf(b));
  body().innerHTML = head + `<div class="push"></div><div class="opts ${three ? 'o3' : ''} ${o.some(x => x.length > 15) ? 'long' : ''}">${o.map(x => `<button class="opt ${three ? x : ''}" lang="de" data-v="${esc(x)}">${x === '–' ? '<span lang="en">(nothing)</span>' : esc(x)}</button>`).join('')}</div>`;
  $$('.opts .opt').forEach(b => b.onclick = () => { if (run.done || run.lock) return; const ok = b.dataset.v === g.right; b.classList.add(ok ? 'yes' : 'bad'); if (!ok) $$('.opts .opt').find(x => x.dataset.v === g.right).classList.add('yes'); run.vals[run.g] = b.dataset.v; nextGap(ok); });
}
function nextGap(ok, almost) {
  run.ok = run.g ? run.ok && ok : ok;
  if (ok && run.g < run.gaps.length - 1) { run.g++; run.lock = true; const now = run; setTimeout(() => { now.lock = false; if (run === now) drawGap(); }, 350); return; }
  const b = $$('.blank')[run.g]; b.textContent = run.vals[run.g]; b.className = 'blank ' + (ok ? 'yes' : 'bad'); finish(ok, almost ? 'Right, but mind the spelling' : '');
}
function drawBuild() {
  const q = run.q, all = run.r.shuffle(q.orders[0]), used = [];
  body().innerHTML = `<p class="do">${DO.build}</p>${eng(q)}<div class="line" lang="de"></div><div class="push"></div><div class="tiles" lang="de"></div><button class="btn" id="chk" style="margin-top:18px">Check</button>`;
  const paint = () => {
    $('.line').innerHTML = `<span>${esc(q.first)}</span>` + used.map((i, k) => `<button class="opt" data-k="${k}">${esc(all[i])}</button>`).join(''); $('.tiles').innerHTML = all.map((t, i) => `<button class="opt ${used.includes(i) ? 'gone' : ''}" data-i="${i}">${esc(t)}</button>`).join(''); $('#chk').disabled = used.length < all.length;
    $$('.tiles .opt').forEach(b => b.onclick = () => { if (run.done) return; used.push(+b.dataset.i); Snd.tap(); paint(); }); $$('.line .opt').forEach(b => b.onclick = () => { if (run.done) return; used.splice(+b.dataset.k, 1); paint(); });
  };
  paint(); $('#chk').onclick = () => { if (run.done) return; const ok = checkBuild(used.map(i => all[i]), q); $$('.line .opt').forEach(b => b.classList.add(ok ? 'yes' : 'bad')); $('#chk').hidden = true; finish(ok); };
}
function drawFix() {
  const q = run.q; body().innerHTML = `<p class="do">${DO.fix}</p>${eng(q)}<div class="push"></div><div class="tiles" lang="de">${q.words.map((w, i) => `<button class="opt" data-i="${i}">${esc(w)}</button>`).join('')}</div><div class="push"></div>`;
  $$('.tiles .opt').forEach(b => b.onclick = () => { if (run.done) return; const ok = +b.dataset.i === q.bad; b.classList.add(ok ? 'sel' : 'bad'); if (!ok) $$('.tiles .opt')[q.bad].classList.add('sel'); finish(ok); });
}
function drawMatch() {
  const q = run.q, p = run.r.some(q.pairs, 5), a = run.r.shuffle(p.map(x => x[0])), b = run.r.shuffle(p.map(x => x[1])); let sel = null, left = p.length, slips = 0;
  body().innerHTML = `<p class="do">${DO.match}</p><div class="push"></div><div class="opts">${a.map((x, i) => `<button class="opt" data-s="0" data-v="${esc(x)}">${esc(x)}</button><button class="opt" data-s="1" data-v="${esc(b[i])}">${esc(b[i])}</button>`).join('')}</div>`;
  $$('.opts .opt').forEach(t => t.onclick = () => {
    if (run.done || t.classList.contains('yes')) return; Snd.tap();
    if (!sel || sel.dataset.s === t.dataset.s) { sel?.classList.remove('sel'); sel = sel === t ? null : t; sel?.classList.add('sel'); return; }
    const [x, y] = sel.dataset.s === '0' ? [sel, t] : [t, sel], ok = p.some(([m, n]) => m === x.dataset.v && n === y.dataset.v); sel.classList.remove('sel'); sel = null;
    if (ok) { x.classList.add('yes'); y.classList.add('yes'); if (!--left) finish(slips < 2, slips ? `${slips} wrong ${slips === 1 ? 'try' : 'tries'}` : ''); } else { slips++; Snd.wrong(); [x, y].forEach(e => { e.classList.add('bad'); setTimeout(() => e.classList.remove('bad'), 450); }); }
  });
}

const CHEER = ['Genau!', 'Richtig!', 'Prima!', 'Sehr gut!', 'Super!', 'Stimmt!'];
function finish(ok, note = '') {
  const q = run.q, R = run; if (R.done) return; R.done = true; cancelAnimationFrame(R.timer);
  if (R.mode === 'test') { const s = R.score[q.lv] = R.score[q.lv] || { ok: 0, n: 0 }; s.n++; if (ok) s.ok++; Snd.tap(); setTimeout(() => run === R && next(), 450); return; }
  if (ok) { R.combo++; R.best = Math.max(R.best, R.combo); Snd.right(R.combo); } else { R.combo = 0; R.wrong++; Snd.wrong(); }
  if (R.mode === 'review') { if (!R.missed.has(q.line)) { reviewed(save.larder, q.line, ok, today()); keep(); } }
  else if (!ok) { storeWrong(save.larder, q, today()); keep(); }
  if (ok) { R.right++; if (R.mode === 'boss') { R.hp--; $('#dig .hp i').style.width = R.hp * 10 + '%'; const b = $('#dig .bossy'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); Snd.hit(); } const d = $('#dig .badger'); d.classList.remove('digs'); void d.getBoundingClientRect(); d.classList.add('digs'); progress(); }
  else { if (R.mode === 'boss') { R.lamps--; lamps(); } else R.qs.push(q); R.missed.add(q.line); }
  const s = $('#sheet'); s.hidden = false; s.className = ok ? '' : 'bad';
  s.innerHTML = `<div><h3>${ok ? run.r.pick(CHEER) + (R.combo > 2 ? ` ${R.combo} in a row` : '') : 'Not quite'}${note ? `. ${esc(note)}` : ''}</h3>${q.k === 'match' ? '' : `<p class="full" lang="de">${esc(q.full)}</p>${Say.ok ? `<button class="sp" aria-label="Listen">${ART.ic('speak')}</button>` : ''}`}${q.why ? `<p>${md(q.why)}</p>` : ''}<button class="btn" id="next">Continue</button></div>`;
  if ($('.sp')) $('.sp').onclick = () => speak(q.full); $('#next').onclick = next; $('#next').focus({ preventScroll: true });
}
function next() {
  const R = run; if (!R) return; R.i++;
  if (R.mode === 'boss' && (R.hp <= 0 || R.lamps <= 0)) return bossEnd(R.hp <= 0);
  if (R.mode === 'test') { progress(); const q = R.qs[R.i], last = R.qs[R.i - 1].lv; if (!q || q.lv !== last && R.score[last].ok < 5) return testEnd(); }
  if (R.mode === 'boss' && R.i >= R.qs.length) R.qs.push(...mixed(R.lv.lessons, 10, R.r, quick));
  if (R.i >= R.qs.length) return R.mode === 'lesson' ? lessonEnd() : reviewEnd(); ask();
}
function endScreen(html, btns) {
  $('#dig').hidden = true; $('#sheet').hidden = true; $('#side').innerHTML = ''; body().className = 'end'; body().innerHTML = html + `<div class="btns">${btns.map((b, i) => `<button class="btn ${i ? 'b2' : ''}">${esc(b[0])}</button>`).join('')}</div>`; $$('.btns .btn').forEach((b, i) => b.onclick = btns[i][1]);
}
function lessonEnd() {
  const { l, wrong, missed, best } = run, s = starsFor(wrong), o = save.les[l.id] || { p: 0, s: 0 }, xp = 10 + s * 5; save.les[l.id] = { p: o.p + 1, s: Math.max(o.s, s) }; earn(xp); keep(); Snd.win();
  const n = LESSONS[LESSONS.indexOf(l) + 1], boss = n?.level !== l.level;
  endScreen(`${ART.badger()}<h2>${s === 3 ? 'Wunderbar!' : s === 2 ? 'Gut gemacht!' : 'Geschafft!'}</h2>${ART.stars(s)}<p>${wrong ? `${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'}. ${missed.size === 1 ? 'That question is' : `Those ${missed.size} questions are`} in your larder for review.` : 'Not one mistake.'} Longest streak: ${best}. You earned ${xp} points.</p>`,
    [boss ? [`Fight ${BOSS[l.level.id].name.replace('Der', 'der').replace('Die', 'die').replace('Das', 'das')}`, () => startBoss(l.level)] : ['Next chamber', () => lessonPage(n)], ['Dig this one again', () => startLesson(l)], ['Back to the burrow', close]]);
}
function reviewEnd() { earn(10); keep(); Snd.win(); const n = due().length; endScreen(`${ART.badger()}<h2>Alles gegessen!</h2><p>${n ? `${n} more ${n === 1 ? 'is' : 'are'} waiting.` : 'Nothing else is due today. What you got right comes back in a few days.'}</p>`, [...(n ? [['Keep going', startReview]] : []), ['Done', close]]); }
function bossEnd(won) {
  const { lv } = run, b = BOSS[lv.id]; if (won) { save.boss[lv.id] = Math.max(save.boss[lv.id] || 0, run.lamps); earn(50); keep(); Snd.win(); } else { earn(5); keep(); }
  const n = LEVELS[LEVELS.indexOf(lv) + 1];
  endScreen(`<div class="big">${ART.boss[lv.id]}</div><h2>${won ? 'Gewonnen!' : 'Fast!'}</h2><p>${won ? `You beat ${b.en} with ${run.lamps} of 3 lamps still burning, and earned 50 points.` : `Your lamps went out. ${b.name} had ${run.hp} ${run.hp === 1 ? 'hit' : 'hits'} left.`}</p>`, won ? [n ? [`Dig down to ${n.name}`, () => lessonPage(n.lessons[0])] : ['Back to the burrow', close], ['Fight again', () => startBoss(lv)], ...(n ? [['Back to the burrow', close]] : [])] : [['Try again', () => startBoss(lv)], ['Back to the burrow', close]]);
}
function testEnd() {
  const sc = run.score, at = LEVELS.find(lv => !sc[lv.id] || sc[lv.id].ok < 5) || LEVELS.at(-1); save.level = at.id; keep(); Snd.win();
  endScreen(`${ART.badger()}<h2>Start at ${at.name}</h2><p>${Object.entries(sc).map(([k, v]) => `${k.toUpperCase()}: ${v.ok} of ${v.n}`).join(', ')}. This short test is only a rough guide. Every chamber is open, so you can always go up or down.</p>`, [['Go to ' + at.name, () => { close(); jump(at.id); }], ['Close', close]]);
}

addEventListener('keydown', e => {
  if (play.hidden || e.metaKey || e.ctrlKey) return; if (e.key === 'Escape') { if ($('#over')) $('#over').remove(); else close(); return; }
  if (!run || run.keys) return; if (run.done) return; const n = +e.key; if (n && document.activeElement?.id !== 'ans') $$('.opts .opt,.tiles .opt')[n - 1]?.click();
});
