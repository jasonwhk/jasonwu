/* Screens and rules. The story itself is in story.js. */
const KEY = 'falscherhase.v1';
const fresh = () => ({ lvl: 0, scene: 'hafen', flags: {}, clues: [], unread: 0, wrong: 0, hints: 0, words: {}, en: 0, auto: 0, sound: 1, ends: {}, on: 0 });
let S = fresh(); try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const $ = i => document.getElementById(i), stage = $('stage'), panel = $('panel');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wide = matchMedia('(min-aspect-ratio:1/1) and (min-width:640px)');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ic = ART.ic;

/* text: "easy|full|English" to [German, English] at the player's level */
const tr = t => { const p = t.split('|').map(x => x.trim()), v = p[1] && p[1] !== '=' ? p[1] : p[0]; return [S.lvl ? v : p[0], p[2] || '']; };
const words = t => esc(t).replace(/(&\w+;)|([A-Za-zÄÖÜäöüß]+)/g, (m, e, w) => w && LOOKUP[w.toLowerCase()] ? `<span class="w">${w}</span>` : m);
const two = n => { const [d, e] = n.split('|'); return `<span>${esc(d)}${e ? `<small>${esc(e)}</small>` : ''}</span>`; };
const has = c => !c || c.split(',').every(f => { f = f.trim(); return f[0] === '!' ? !S.flags[f.slice(1)] : S.flags[f]; });
const lines = t => t.trim().split('\n').map(x => x.trim()).filter(Boolean);
const parsed = {};
/* a person's TALK text to { hallo, wieder, topics, shows } */
function person(id) {
  if (parsed[id]) return parsed[id]; const o = { ask: [], show: [] }; let cur;
  for (const l of lines(TALK[id])) { const m = l.match(/^([@#])(\S+)\s*(?:\[(.*?)\])?\s*(.*)$/); if (m) { cur = { id: m[2], when: m[3], q: m[4], lines: [] }; m[1] === '#' ? o.show.push(cur) : m[4] ? o.ask.push(cur) : o[m[2]] = cur; } else cur.lines.push(l); }
  return parsed[id] = o;
}

let mode = 'title', view = null, redrawPanel = () => { };
function redraw() { if (mode !== 'title') redrawPanel(); }

/* ---------- the picture ---------- */
let cam = [0, 0, 480, 480], camRun = 0;
const HEADS = { hafen: { fiete: [178, 256] }, museum: { stelzer: [364, 240] }, gasthaus: { wiebke: [132, 232], quast: [356, 246] }, konditorei: { ottilie: [243, 246] }, kirche: { pastor: [294, 258] } };
const headOf = w => S.scene === 'gasthaus' && S.flags.finale ? { fiete: [247, 226], wiebke: [132, 232], quast: [373, 246] }[w] : S.scene === 'morgen' ? { fiete: [137, 280], wiebke: [342, 285], ottilie: [40, 300], pastor: [430, 275] }[w] : HEADS[S.scene]?.[w];
function look(w) {
  const h = w && headOf(w), to = h ? [h[0] - 118, h[1] - 118, 236, 236] : [0, 0, 480, 480], from = cam.slice(), svg = stage.querySelector('svg'), run = ++camRun, t0 = performance.now(), D = calm ? 1 : 420;
  stage.classList.toggle('talkmode', !!w || mode !== 'free'); if (!svg || from.join() === to.join()) return;
  const step = t => { if (run !== camRun) return; const k = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - (1 - k) ** 3; cam = from.map((v, i) => v + (to[i] - v) * e); svg.setAttribute('viewBox', cam.map(v => v.toFixed(1)).join(' ')); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function draw() {
  camRun++; cam = [0, 0, 480, 480];
  if (view === 'map') {
    stage.innerHTML = ART.svg(ART.map + Object.keys(PLACES).map(p => `<g class="spot${open(p) ? '' : ' off'}" data-place="${p}" transform="translate(${ART.spots[p]})">${ART.spot[p]}<text y="44">${PLACES[p].name.split('|')[0]}</text></g>`).join('') + `<g transform="translate(${ART.spots[S.scene] || [240, 250]})"><path d="M0-70l-11-16a13 13 0 1122 0z" fill="#d8452f" stroke="#f8f4e7" stroke-width="3"/></g>`, undefined, '', 'xMidYMid meet');
    return;
  }
  const things = (THINGS[S.scene] || []).filter(t => !(t[0] === 'tuch' && S.flags.tuch) && !(t[0] === 'hase' && !S.flags.pruefen));
  stage.innerHTML = ART.svg(ART.scene[S.scene](S.flags) + things.map(([id, n, x, y, w, h]) => `<g class="hot${S.flags['seen.' + S.scene + '.' + id] ? '' : ' new'}" data-thing="${id}" tabindex="0" role="button" aria-label="${n.replace('|', ', ')}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="8"/></g>`).join('')) + (PLACES[S.scene] && !S.flags.finale ? `<div id="where">${PLACES[S.scene].name.split('|')[0]}</div>` : '');
  Snd.storm({ hafen: .22, turm: .16, himmel: .12, morgen: .03 }[S.scene] ?? .07);
}
const open = p => p === 'turm' ? S.flags.turm : p === 'hafen' || p === 'museum' ? S.flags.start : S.flags.falsch;

/* ---------- lines, one at a time ---------- */
let play = null;   // { list, i, done, en }
function run(list, done) { play = { list: Array.isArray(list) ? list : lines(list), i: -1, done, en: 0 }; mode = 'talk'; nav(); step(); }
function step() {
  const p = play; if (!p) return; p.i++; p.en = 0; hush(); hideTip();
  const l = p.list[p.i]; if (l === undefined) { play = null; mode = 'free'; stage.classList.remove('speaking'); p.done?.(); return; }
  if (l[0] === '+') {
    const [c, a] = l.slice(1).split(' ');
    if (c === 'clue') addClue(a); else if (c === 'flag') { S.flags[a] = 1; if (a === 'tuch') draw(); keep(); } else if (c === 'go') { S.scene = a; draw(); if (a === 'himmel') Snd.reveal(); stage.classList.add('talkmode'); }
    else if (c === 'end') { play = null; return finish(a); } else if (c === 'quiz') return quiz(a, step);
    return step();
  }
  redrawPanel = line; line(1);
}
function line(first) {
  const l = play.list[play.i], who = l.slice(0, l.indexOf(':')), [de, en] = tr(l.slice(l.indexOf(':') + 1)), p = PEOPLE[who];
  if (first) { look(p ? who : null); if (p || who === 'du') Snd.tap(); if (S.auto && Say.ok) speak(de, who); stage.classList.toggle('speaking', false); if (p) { stage.querySelectorAll('.person').forEach(e => e.classList.toggle('speaking', e.dataset.p === who)); clearTimeout(line.t); line.t = setTimeout(() => stage.querySelectorAll('.speaking').forEach(e => e.classList.remove('speaking')), Math.min(4200, 300 + de.length * 42)); } }
  const show = S.en || play.en;
  panel.innerHTML = (p ? `<div class="who"><h2>${p.name}</h2><span class="en">${p.job.split('|')[1]}</span></div>` : who === 'du' ? '<div class="who"><h2>Du</h2><span class="en">you</span></div>' : '')
    + `<p class="say ${who}" lang="de">${words(de)}</p>${show ? `<p class="en">${esc(en)}</p>` : ''}<div class="tools">${S.en ? '' : `<button class="btn" id="en" aria-pressed="${!!show}">English</button>`}${Say.ok ? `<button class="btn" id="hear" aria-label="Listen">${ic('speak')}</button>` : ''}<button class="btn go" id="next">Weiter ${ic('next')}</button></div>`;
  panel.scrollTop = 0; $('next').onclick = step; if ($('en')) $('en').onclick = () => { play.en ^= 1; line(); }; if ($('hear')) $('hear').onclick = () => speak(de, who); if (first) $('next').focus({ preventScroll: true });
}
function addClue(id) {
  if (S.flags[id]) return; S.flags[id] = 1; S.clues.push(id); S.unread = 1; keep(); nav(); Snd.clue(); toast(id);
}
function clueIcon(id) { const c = CLUES[id]; return c.kind === 's' ? ART.face(c.who) : ART.clue(c.icon); }
function toast(id) { $('toast')?.remove(); const t = document.createElement('div'); t.id = 'toast'; const [d, e] = CLUES[id].name.split('|'); t.innerHTML = `${ART.clue(CLUES[id].kind === 's' ? 'zettel' : CLUES[id].icon)}<span>${esc(d)}<small>Im Notizbuch · in your notebook</small></span>`; stage.append(t); setTimeout(() => t.remove(), 2600); }

/* ---------- questions ---------- */
function quiz(id, done) {
  const q = QUIZ[id], [ask, askEn] = tr(q.ask); let en = 0, bad = null, built = [], pressed = [], off = new Set(); look(null); stage.classList.add('talkmode');
  const o = q.kind === 'bau' ? q[S.lvl ? 'full' : 'easy'] : null, mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const order = q.opts ? (q.kind === 'uhr' || q.kind === 'wahl' ? q.opts.map((_, i) => i) : mix(q.opts.map((_, i) => i))) : [], tiles = o ? mix(o.orders[0].map((_, i) => i)) : [];
  const right = () => { Snd.right(); hideTip(); if (id === 'schrift') S.flags.handschrift = 1; keep(); setTimeout(done, q.kind === 'wahl' ? 0 : 650); };
  const wrong = () => { S.wrong++; keep(); Snd.wrong(); bad = 1; };
  const pick = i => { if (q.kind === 'wahl') return ending(i ? 'b' : 'a'); if (i === q.right) { bad = null; paint(i); right(); } else { off.add(i); wrong(); paint(); } };
  const paint = won => {
    const show = S.en || en, label = i => { const p = q.opts[i].split('|'), t = S.lvl && p[1] ? p[1] : p[0]; return `<span lang="de">${esc(t)}${show && p[2] ? `<small>${esc(p[2])}</small>` : ''}</span>`; };
    let h = `<p class="ask" lang="de">${words(ask)}</p>${show ? `<p class="en">${esc(askEn)}</p>` : ''}`;
    if (q.kind === 'uhr') h += `<div class="clocks">${order.map(i => `<button data-i="${i}" class="${off.has(i) ? 'no' : ''}" aria-label="${q.opts[i]}">${ART.clock(q.opts[i])}</button>`).join('')}</div>`;
    else if (q.kind === 'schrift') h += `<div class="sheet h-fiete">${esc(CLUES.zettel.sheet)}</div><div class="list">${order.map(i => `<button data-i="${i}" class="${off.has(i) ? 'no' : won === i ? 'yes' : ''}">${ART.face(q.opts[i])}<span>${PEOPLE[q.opts[i]].name}<span class="h-${q.opts[i]}" style="display:block">${{ stelzer: 'Bitte nicht berühren!', ottilie: 'Rosenwasser, viel Liebe', fiete: 'Samstag 6 Uhr' }[q.opts[i]]}</span></span></button>`).join('')}</div>`;
    else if (q.kind === 'bau') h += `<div class="sheet h-stelzer">${esc(o.start)} ${built.map(i => esc(o.orders[0][i])).join(' ')}${won === undefined ? ' …' : ''}</div><div class="strips">${tiles.filter(i => !built.includes(i)).map(i => `<button data-t="${i}">${esc(o.orders[0][i])}</button>`).join('')}</div>`;
    else if (q.kind === 'schalter') h += `<div class="sw">${[0, 1, 2].map(i => `<button data-s="${i}" class="${pressed.includes(i) ? 'yes' : ''}" aria-label="${['links', 'Mitte', 'rechts'][i]}"></button>`).join('')}</div>`;
    else h += `<div class="list">${order.map(i => `<button data-i="${i}" class="${off.has(i) ? 'no' : won === i ? 'yes' : ''}">${label(i)}</button>`).join('')}</div>`;
    if (bad) { const [w, e] = tr(q.why); h += `<div class="why"><p lang="de">${words(w)}</p><p class="en">${esc(e)}</p></div>`; }
    h += `<div class="tools">${S.en ? '' : `<button class="btn" id="en" aria-pressed="${!!en}">English</button>`}${Say.ok ? `<button class="btn" id="hear" aria-label="Listen">${ic('speak')}</button>` : ''}${q.kind === 'bau' && built.length && won === undefined ? '<button class="btn" id="undo">Zurück</button>' : ''}</div>`;
    panel.innerHTML = h; if (bad) panel.querySelector('.why').scrollIntoView({ block: 'nearest' });
    if ($('en')) $('en').onclick = () => { en ^= 1; paint(won); }; if ($('hear')) $('hear').onclick = () => speak(ask); if ($('undo')) $('undo').onclick = () => { built.pop(); paint(); };
    if (won !== undefined) { panel.querySelectorAll('[data-i],[data-t],[data-s]').forEach(b => b.disabled = true); return; }
    panel.querySelectorAll('[data-i]').forEach(b => { b.disabled = off.has(+b.dataset.i); b.onclick = () => pick(+b.dataset.i); });
    panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { built.push(+b.dataset.t); Snd.page(); if (built.length < tiles.length) { bad = null; return paint(); } if (built.every((v, i) => v === i)) { bad = null; paint(1); right(); } else { wrong(); built = []; paint(); } });
    panel.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = +b.dataset.s; if (pressed.includes(i)) return; Snd.page(); if (q.order[pressed.length] === i) { pressed.push(i); bad = null; if (pressed.length === 3) { paint(1); right(); } else paint(); } else { pressed = []; wrong(); paint(); } });
  };
  redrawPanel = () => paint(); paint();
}

/* ---------- walking about ---------- */
function free() {
  mode = 'free'; view = null; draw(); look(null); nav(); keep(); redrawPanel = free0; free0();
}
function free0() {
  const pl = PLACES[S.scene], t = THINGS[S.scene];
  panel.innerHTML = `<h2>${pl.name.split('|')[0]}</h2><div class="list">${pl.who.map(w => `<button data-who="${w}">${ART.face(w)}<span>${PEOPLE[w].name}<small>${PEOPLE[w].job.replace('|', ', ')}</small></span></button>`).join('')}</div><div class="list two">${t.filter(x => !(x[0] === 'tuch' && S.flags.tuch) && !(x[0] === 'hase' && !S.flags.pruefen)).map(x => `<button data-thing="${x[0]}" class="${S.flags['seen.' + S.scene + '.' + x[0]] ? 'old' : ''}">${two(x[1])}</button>`).join('')}</div>`;
  panel.scrollTop = 0;
}
function go(p) {
  if (!open(p)) return; S.scene = p; view = null; mode = 'free'; Snd.page();
  if (p === 'gasthaus' && has('lampe,himmel,plan') && !S.flags.solved) { S.flags.finale = 1; draw(); return run(TALK.finale, free); }
  if (p === 'museum' && !S.flags.pruefen) { draw(); return run(TALK.museum1, free); }
  free();
}
function map() { if (mode !== 'free') return; if (view === 'map') return free(); view = 'map'; hideTip(); draw(); nav(); redrawPanel = map0; map0(); }
function map0() { panel.innerHTML = `<h2>Wohin gehst du?</h2><p class="en">Where do you go?</p><div class="list two">${Object.keys(PLACES).filter(open).map(p => `<button data-place="${p}">${two(PLACES[p].name)}</button>`).join('')}</div>`; }
function thing(id) {
  if (mode !== 'free') return; const t = THINGS[S.scene].find(x => x[0] === id), first = !S.flags['seen.' + S.scene + '.' + id], ls = lines(t[6]), clue = ls.find(l => l.startsWith('+clue'))?.slice(6);
  if (S.scene === 'museum' && id === 'hase' && !S.flags.falsch) { S.flags['seen.museum.hase'] = 1; return run(TALK.falsch, free); }
  if (S.scene === 'museum' && id === 'hase') return run(['n: Der falsche Hase. Er riecht gut. | Der falsche Hase. Er duftet verlockend. | The false hare. It smells good.'], free);
  if (S.scene === 'museum' && id === 'papierkorb' && !S.flags.falsch) return run(['n: Ein Papierkorb voller Papier. | = | A basket full of paper.'], free);
  if (id === 'schalter' && S.flags.lampe) return run(['n: Die Lampe ist an. | = | The lamp is on.'], free);
  if (id === 'schalter' && !S.flags.logbuch) return run(['n: Drei Schalter. Lies zuerst das Logbuch. | = | Three switches. Read the logbook first.'], free);
  if (id === 'schalter' && !S.flags.tuch) return run(['n: Über der Lampe ist noch das Tuch. | Über der Lampe hängt noch das Tuch. | The cloth is still over the lamp.'], free);
  if (clue && S.flags[clue]) return notebook(clue);
  S.flags['seen.' + S.scene + '.' + id] = 1;
  if (id === 'schalter') return run([...ls, ...lines(TALK.licht)], () => { S.scene = 'turm'; free(); });
  run(ls, free);
}

/* ---------- talking to someone ---------- */
let who = null;
function meet(w) {
  if (mode !== 'free' && mode !== 'menu') return; if (view === 'map') return; who = w; const p = person(w), first = !S.flags['met.' + w]; S.flags['met.' + w] = 1;
  if (S.flags.start && !S.flags.falsch && w === 'stelzer') return run(['stelzer: Sehen Sie sich den Hasen an! | Sehen Sie sich den Hasen ruhig in Ruhe an! | Have a look at the hare!'], free);
  run((first ? p.hallo : p.wieder).lines, menu);
}
function menu() {
  if (who === 'fiete' && has('f_turm,f_zettel,f_grund,!turm')) return run(TALK.schluessel, menu);
  mode = 'menu'; nav(); look(who); keep(); redrawPanel = menu0; menu0();
}
function menu0() {
  const p = PEOPLE[who], asks = person(who).ask.filter(a => has(a.when)).sort((a, b) => !!S.flags[who + '.' + a.id] - !!S.flags[who + '.' + b.id]);
  panel.innerHTML = `<div class="who"><h2>${p.name}</h2><span class="en">${p.job.split('|')[1]}</span></div><div class="list">${asks.map(a => { const [d, e] = tr(a.q); return `<button data-ask="${a.id}" class="${S.flags[who + '.' + a.id] ? 'old' : ''}"><span lang="de">${esc(d)}${S.en ? `<small>${esc(e)}</small>` : ''}</span></button>`; }).join('')}</div><div class="tools">${S.clues.length ? `<button class="btn" id="show">${ic('show')} Etwas zeigen</button>` : ''}<button class="btn go" id="bye">Tschüs!</button></div>`;
  panel.scrollTop = 0; $('bye').onclick = free; if ($('show')) $('show').onclick = () => { redrawPanel = showing; showing(); };
  panel.querySelectorAll('[data-ask]').forEach(b => b.onclick = () => { const a = asks.find(x => x.id === b.dataset.ask); run(['du: ' + a.q, ...a.lines], () => { S.flags[who + '.' + a.id] = 1; menu(); }); });
}
function showing() {
  panel.innerHTML = `<h2>Was zeigst du?</h2><p class="en">What do you show?</p><div class="list two">${[...S.clues].reverse().map(c => `<button data-c="${c}">${clueIcon(c)}${two(CLUES[c].name)}</button>`).join('')}</div><div class="tools"><button class="btn" id="back">Zurück</button></div>`;
  panel.scrollTop = 0; $('back').onclick = menu; panel.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const s = person(who).show, r = s.find(x => x.id === b.dataset.c && has(x.when)) || s.find(x => x.id === '*'); run(r.lines, menu); });
}

/* ---------- notebook, hint, settings ---------- */
const over = $('over');
let backTo = null;
function sheet(h) { backTo = backTo || document.activeElement; over.innerHTML = `<div>${h}</div>`; over.hidden = false; $('app').inert = true; over.scrollTop = 0; $('shut').onclick = shut; $('shut').focus(); hideTip(); }
function shut() { over.hidden = true; $('app').inert = false; hush(); hideTip(); backTo?.focus?.({ preventScroll: true }); backTo = null; redraw(); nav(); }
const head = t => `<header><h2>${t}</h2><button class="btn" id="shut" aria-label="Close">${ic('close')}</button></header>`;
let tab = 0, cover = 0;
function notebook(id) {
  S.unread = 0; keep(); if (id) return clue(id);
  const w = Object.keys(S.words);
  sheet(head('Notizbuch') + `<div class="tabs"><button class="btn" id="t0" aria-pressed="${!tab}">Beweise</button><button class="btn" id="t1" aria-pressed="${!!tab}">Meine Wörter</button></div>` + (tab ? (w.length ? `<div class="opt"><button class="btn" id="cov" aria-pressed="${!!cover}">Hide the English</button></div><ul class="words">${w.reverse().map(k => `<li><b lang="de">${esc(k)}</b><span class="${cover ? 'cov' : ''}">${esc(S.words[k])}</span>${Say.ok ? `<button data-say="${esc(k)}" aria-label="Listen">${ic('speak')}</button>` : '<i></i>'}</li>`).join('')}</ul>` : '<p style="margin-top:16px">Tap any German word in the story and it is saved here.</p>')
    : S.clues.length ? `<h3>Das hast du gefunden</h3><div class="list two">${S.clues.filter(c => CLUES[c].kind === 'd').map(c => `<button data-c="${c}">${clueIcon(c)}${two(CLUES[c].name)}</button>`).join('')}</div><h3>Das haben sie gesagt</h3><div class="list">${S.clues.filter(c => CLUES[c].kind === 's').map(c => `<button data-c="${c}">${clueIcon(c)}<span><small>${CLUES[c].name.replace(/\|$/, '').replace('|', ', ')}</small><span lang="de">${esc(tr(CLUES[c].text)[0])}</span></span></button>`).join('')}</div>` : '<p style="margin-top:16px">Noch leer. <span class="en">Still empty.</span></p>'));
  $('t0').onclick = () => { tab = 0; notebook(); }; $('t1').onclick = () => { tab = 1; notebook(); }; if ($('cov')) $('cov').onclick = () => { cover ^= 1; notebook(); };
  over.querySelectorAll('.cov').forEach(e => e.onclick = () => e.classList.remove('cov'));
  over.querySelectorAll('[data-c]').forEach(b => b.onclick = () => clue(b.dataset.c)); over.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));
}
function clue(id) {
  const c = CLUES[id], [d, e] = tr(c.text), can = id === 'zettel' && !S.flags.handschrift;
  sheet(head(esc(c.name.split('|')[0])) + `<p class="en">${esc(c.name.split('|')[1] || PEOPLE[c.who]?.job.split('|')[1] || '')}</p>` + (c.sheet ? `<div class="sheet h-${c.paper}" lang="de">${words(c.sheet)}</div>` : `<div style="width:120px;margin-top:12px">${c.kind === 's' ? ART.face(c.who).replace('class="face"', 'style="width:120px;height:120px;background:#64aaa1;border-radius:50%"') : ART.clue(c.icon).replace('class="ci"', 'style="width:120px;height:120px;background:#1f6469"')}</div>`)
    + `<p class="say" lang="de">${words(d)}</p><p class="en" id="cen" ${S.en ? '' : 'hidden'}>${esc(e)}</p><div class="tools"><button class="btn" id="allc">Notizbuch</button>${S.en ? '' : '<button class="btn" id="cenb">English</button>'}${Say.ok ? `<button class="btn" id="chear" aria-label="Listen">${ic('speak')}</button>` : ''}${can && S.flags.fahrplan && mode !== 'talk' ? '<button class="btn go" id="hand">Wer hat das geschrieben?</button>' : ''}</div>${can && !S.flags.fahrplan ? '<p class="why">Wessen Schrift ist das? Such auf der Insel nach der gleichen Schrift.<br><span class="en">Whose handwriting is this? Look for the same writing on the island.</span></p>' : ''}`);
  $('allc').onclick = () => { tab = 0; notebook(); }; if ($('cenb')) $('cenb').onclick = () => $('cen').hidden = !$('cen').hidden; if ($('chear')) $('chear').onclick = () => speak(c.sheet && c.kind === 'd' ? c.sheet : d, c.who);
  if ($('hand')) $('hand').onclick = () => { const back = mode === 'menu' ? menu : free; shut(); if (view === 'map') { view = null; draw(); } run(['+quiz schrift', 'n: Es ist Fietes Schrift! | Kein Zweifel: Das ist Fietes Schrift! | It is Fiete\'s handwriting!'], back); };
}
function hint() {
  const h = HINTS.find(x => has(x[0])), [d, e] = tr(h[1]); S.hints++; keep(); const p = h[2] && h[2] !== S.scene && open(h[2]);
  sheet(head('Tipp') + `<p class="say" lang="de">${words(d)}</p><p class="en">${esc(e)}</p>${p && mode === 'free' ? `<div class="tools"><button class="btn go" id="hgo">Dorthin gehen ${ic('next')}</button></div>` : ''}`);
  if ($('hgo')) $('hgo').onclick = () => { shut(); go(h[2]); };
}
function settings() {
  const row = (t, k, a) => `<h3>${t}</h3><div class="opt">${a.map((x, i) => `<button class="btn" data-k="${k}" data-v="${i}" aria-pressed="${S[k] == i}">${x}</button>`).join('')}</div>`;
  sheet(head('Settings') + row('German', 'lvl', ['Easy, A2', 'Full, B1 to B2']) + row('English under every line', 'en', ['Only when I tap', 'Always']) + (Say.ok ? row('Read lines aloud', 'auto', ['Only when I tap', 'Always']) : '') + row('Sound effects', 'sound', ['Off', 'On']) + `<h3>Case</h3><div class="opt"><button class="btn" id="quit">Back to the title</button><button class="btn" id="again">Start the case again</button></div>`);
  over.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { S[b.dataset.k] = +b.dataset.v; keep(); Snd.storm(S.sound ? .07 : 0); const k = b.dataset.k, v = b.dataset.v; settings(); over.querySelector(`[data-k=${k}][data-v="${v}"]`).focus(); });
  $('quit').onclick = () => { shut(); title(); }; let sure = 0; $('again').onclick = () => { if (!sure++) { $('again').textContent = 'Really? Tap again'; return; } shut(); begin(S.lvl); };
}
function nav() {
  const b = (id, i, t, dot, off) => { const e = $(id); e.innerHTML = ic(i) + t + (dot ? '<i></i>' : ''); e.disabled = !!off; };
  b('nmap', view === 'map' ? 'close' : 'map', view === 'map' ? 'Zurück' : 'Karte', 0, !(mode === 'free' && S.flags.start)); b('nbook', 'book', 'Notizbuch', S.unread, mode === 'end'); b('nhint', 'hint', 'Tipp', 0, !(mode === 'free' || mode === 'menu')); b('nset', 'set', 'Settings');
}
$('nmap').onclick = map; $('nbook').onclick = () => { tab = 0; notebook(); }; $('nhint').onclick = hint; $('nset').onclick = settings;

/* ---------- tapping a word ---------- */
const tip = $('tip');
function hideTip() { tip.hidden = true; document.querySelectorAll('.w.on').forEach(e => e.classList.remove('on')); }
document.addEventListener('click', e => {
  const w = e.target.closest?.('.w');
  if (w) { const was = w.classList.contains('on'); hideTip(); if (was) return; const [d, en] = LOOKUP[w.textContent.toLowerCase()]; w.classList.add('on'); if (!S.words[d]) { S.words[d] = en; keep(); }
    tip.innerHTML = `<div><b lang="de">${esc(d)}</b>${esc(en)}</div>${Say.ok ? `<button aria-label="Listen">${ic('speak')}</button>` : ''}`; const inOver = !over.hidden; (inOver ? over : $('side')).append(tip); tip.hidden = false; const b = tip.querySelector('button'); if (b) b.onclick = () => speak(d.replace(/;.*/, ''));
    const r = w.getBoundingClientRect(), o = tip.parentNode.getBoundingClientRect(), sy = inOver ? over.scrollTop : 0, left = Math.min(Math.max(12, r.left - o.left - 20), o.width - tip.offsetWidth - 12); let top = r.top - o.top - tip.offsetHeight - 6; if (r.top - tip.offsetHeight < 8) top = r.bottom - o.top + 6; tip.style.left = left + 'px'; tip.style.top = top + sy + 'px'; return; }
  if (!e.target.closest?.('#tip')) hideTip();
  const t = e.target.closest?.('[data-thing]'), p = e.target.closest?.('[data-place]'), m = e.target.closest?.('[data-who],.person');
  if (mode !== 'free') return; if (t) thing(t.dataset.thing); else if (p) go(p.dataset.place); else if (m && !S.flags.finale) meet(m.dataset.who || m.dataset.p);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!over.hidden) shut(); else hideTip(); } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.hot')) { e.preventDefault(); thing(e.target.dataset.thing); } });

/* ---------- beginning and end ---------- */
function ending(x) { S.flags.solved = 1; keep(); run(x === 'a' ? TALK.ende_a : TALK.ende_b); }
function finish(x) {
  S.ends[x] = 1; S.on = 0; S.last = x; keep(); mode = 'end'; view = null; S.scene = 'morgen'; draw(); look(null); stage.classList.add('talkmode'); nav(); Snd.win(); redrawPanel = end0; end0();
}
function end0() {
  const n = S.wrong + S.hints, [r, e] = n < 3 ? ['Supernase', 'super nose, the best detective on the North Sea'] : n < 9 ? ['Spürnase', 'a real sleuth'] : ['Schnupfnase', 'a sleuth with a cold'];
  panel.innerHTML = `<div class="end"><h1>Fall gelöst!</h1><p style="margin-top:8px"><b lang="de">${r}</b>: ${e}</p><div class="nums"><div><b>${S.wrong}</b>wrong answers</div><div><b>${S.hints}</b>hints</div><div><b>${Object.keys(S.words).length}</b>words looked up</div></div><div class="list"><button id="other">${two('Den anderen Bericht schreiben|Write the other report and see its ending')}</button><button id="lev">${two(S.lvl ? 'Noch einmal, einfach|Play again in easy German (A2)' : 'Noch einmal, schwerer|Play again in full German (B1 to B2)')}</button><button id="wl">${two('Meine Wörter|The words you looked up')}</button></div></div>`;
  $('other').onclick = () => { S.scene = 'gasthaus'; draw(); ending(S.last === 'a' ? 'b' : 'a'); }; $('lev').onclick = () => begin(S.lvl ? 0 : 1); $('wl').onclick = () => { tab = 1; notebook(); };
}
function begin(lvl) { S = { ...fresh(), lvl, en: S.en, auto: S.auto, sound: S.sound, words: S.words, ends: S.ends, on: 1 }; keep(); $('title').hidden = true; $('app').inert = false; view = null; mode = 'free'; draw(); run(TALK.ankunft, map); }
function resume() { $('title').hidden = true; $('app').inert = false; if (S.flags.finale && !S.flags.solved) { S.scene = 'gasthaus'; draw(); return run(TALK.finale, free); } if (S.flags.solved) return finish(S.last || 'b'); if (!S.flags.start) { draw(); return run(TALK.ankunft, map); } if (S.scene === 'himmel') S.scene = 'turm'; if (S.scene === 'museum' && !S.flags.pruefen) return go('museum'); free(); }
function title() {
  mode = 'title'; hush(); $('app').inert = true; $('title').hidden = false; $('title').querySelector('svg')?.remove(); $('title').insertAdjacentHTML('afterbegin', ART.svg(ART.title, wide.matches ? '-520 -40 1080 500' : '-60 -90 560 560'));
  $('start').innerHTML = (S.on ? `<button type="button" class="cont" id="cont">Weiter<small>Continue your case, ${S.lvl ? 'full' : 'easy'} German</small></button>` : '') + '<button type="button" id="l0">Einfach<small>Easy German, A2</small></button><button type="button" id="l1">Voll<small>Full German, B1 to B2</small></button>';
  if ($('cont')) $('cont').onclick = resume; $('l0').onclick = () => begin(0); $('l1').onclick = () => begin(1);
}
wide.onchange = () => { if (mode === 'title') title(); };
nav(); title();
