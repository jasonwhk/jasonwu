/* The four views: burrow map, games, larder, grammar book. */
let view = 'map';
const TABS = [['map', 'Burrow'], ['games', 'Games'], ['larder', 'Larder'], ['book', 'Book']];
const nextLesson = () => { const from = LESSONS.findIndex(l => l.level.id === save.level), open = l => !save.les[l.id]; return LESSONS.slice(from).find(open) || LESSONS.find(open) || null; };

function tabs() {
  const n = due().length; $('#tabs').innerHTML = TABS.map(([id, t]) => `<button data-t="${id}" ${id === view ? 'aria-current="page"' : ''}>${ART.ic(id)}${t}${id === 'larder' && n ? `<em aria-label="${n} due">${n}</em>` : ''}</button>`).join('');
  $$('#tabs button').forEach(b => b.onclick = () => { view = b.dataset.t; draw(); scrollTo(0, 0); });
}
function draw() { TABS.forEach(([id]) => $('#' + id).hidden = id !== view); tabs(); ({ map: drawMap, games: drawGames, larder: drawLarder, book: drawBook })[view](); }

const ROW = 122;
function drawMap() {
  const nx = nextLesson(), done = LESSONS.filter(l => save.les[l.id]).length, st = streakNow(), new_ = !save.xp;
  $('#map').innerHTML = `<div id="top">${ART.hill}<div class="in"><a id="home" href="/games/">All games</a><button id="mute" aria-label="${save.sound ? 'Turn sound off' : 'Turn sound on'}">${ART.ic(save.sound ? 'on' : 'off')}</button>
<h1 lang="de"><span class="der">Der</span> <span class="die">Die</span> <span class="das">Dachs</span></h1><p>${new_ ? 'Help the badger dig, and learn German grammar on the way down.' : `${nx ? `Next: <b>${esc(nx.title)}</b>` : 'You have dug out the whole burrow!'}`}</p>
<div class="row">${nx ? `<button class="btn" id="go">${new_ ? 'Start digging' : 'Continue'}</button>` : ''}<button class="btn b2" id="test">Find my level</button></div>${ART.badger()}</div></div>
<div id="facts"><span><b>${done}</b> of ${LESSONS.length} chambers</span><span><b>${st}</b> ${st === 1 ? 'day' : 'days'} in a row</span><span><b>${save.xp}</b> points</span></div>
${LEVELS.map(lv => layer(lv, nx)).join('')}<footer><p>Every chamber is open. Start wherever you like.</p><button id="reset">Start over from zero</button></footer>`;
  $('#mute').onclick = () => { save.sound = save.sound ? 0 : 1; keep(); drawMap(); }; if ($('#go')) $('#go').onclick = () => lessonPage(nx); $('#test').onclick = startTest;
  $$('.room[data-l]').forEach(b => b.onclick = () => lessonPage(byId(b.dataset.l))); $$('.room[data-b]').forEach(b => b.onclick = () => bossPage(LEVELS.find(l => l.id === b.dataset.b)));
  const rs = $('#reset'); rs.onclick = () => { if (rs.dataset.sure) { save = { ...blank(), sound: save.sound, reset: Date.now() }; keep(); draw(); scrollTo(0, 0); } else { rs.dataset.sure = 1; rs.textContent = 'Really delete all progress? Tap again'; } };
}
function layer(lv, nx) {
  const n = lv.lessons.length, x = i => i % 2 ? 73 : 27, y = i => i * ROW * .82, h = y(n) + 190, [soil, dark] = COLORS[lv.id];
  let d = ''; for (let i = 0; i < n; i++) { const x1 = i ? x(i - 1) : 50, y1 = i ? y(i - 1) + 45 : -8; d += (i ? '' : `M${x1} ${y1}`) + `C${x1} ${y1 + 60} ${x(i)} ${y(i) - 20} ${x(i)} ${y(i) + 45}`; } d += `C${x(n - 1)} ${y(n - 1) + 120} 50 ${y(n)} 50 ${y(n) + 70}`;
  const b = BOSS[lv.id], won = save.boss[lv.id], r = randomFrom(hash(lv.id)), bits = Array.from({ length: 26 }, () => `<ellipse cx="${(r.f() * 100).toFixed(1)}%" cy="${(r.f() * 100).toFixed(1)}%" rx="${(6 + r.f() * 20).toFixed(0)}" ry="${(5 + r.f() * 10).toFixed(0)}"/>`).join('');
  const gems = lv.id === 'b2' ? Array.from({ length: 9 }, () => { const s = .5 + r.f(); return `<svg x="${(r.f() * 96).toFixed(1)}%" y="${(r.f() * 96).toFixed(1)}%" overflow="visible"><path transform="scale(${s.toFixed(2)}) rotate(${(r.f() * 60 - 30).toFixed(0)})" d="M0 40l10-40 12 10 6 30z" fill="#7fd3e6"/><path transform="scale(${s.toFixed(2)})" d="M22 42l8-26 12 26z" fill="#b48be8"/></svg>`; }).join('') : '';
  return `<section class="layer" id="lv-${lv.id}" style="--soil:${soil};--dark:${dark}"><svg style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true"><g fill="${dark}" opacity=".28">${bits}</g><g opacity=".6">${gems}</g></svg><div class="in"><header><h2>${lv.name}</h2><div><h3>${esc(lv.layer)}</h3><p>${esc(lv.about)}</p></div></header>
<div class="rooms" style="height:${h}px"><svg viewBox="0 0 100 ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${dark}" stroke-width="36" vector-effect="non-scaling-stroke"/></svg>
${lv.lessons.map((l, i) => { const s = save.les[l.id]; return `<button class="room ${s ? 'lit' : ''} ${l === nx ? 'next' : ''}" data-l="${l.id}" style="left:${x(i)}%;top:${y(i)}px"><i class="sign" lang="de" style="font-size:${l.sign.length > 7 ? 21 : 28}px">${esc(l.sign)}${l === nx ? ART.badger() : ''}</i><b>${esc(l.title)}</b>${s ? ART.stars(s.s) : ''}</button>`; }).join('')}
<button class="room boss ${won ? 'lit' : ''}" data-b="${lv.id}" style="left:50%;top:${y(n) + 26}px;width:70%"><i>${ART.boss[lv.id]}</i><b lang="de">${b.name}</b>${won ? ART.stars(won) : ''}</button></div></div></section>`;
}
const jump = id => { view = 'map'; draw(); $('#lv-' + id)?.scrollIntoView(); };
function bossPage(lv) {
  const b = BOSS[lv.id]; stopRun(); open(lv.id, lv.name); body().className = 'end';
  endScreen(`<div class="big">${ART.boss[lv.id]}</div><h2 lang="de" class="${b.art}">${b.name}</h2><p>${b.en[0].toUpperCase() + b.en.slice(1)} guard${lv.id === 'b2' ? '' : 's'} the way down. Land ten right answers from all over ${lv.name}. You have 18 seconds for each question and three lamps.</p>`, [['Fight', () => startBoss(lv)], ['Not yet', close]]);
}

function drawGames() {
  const chips = k => `<div class="chips">${TOPICS.map((t, i) => `<button data-g="${k}" data-i="${i}">${esc(t.name)}${save.hi[k + '-' + t.id] ? `<small>Best ${save.hi[k + '-' + t.id]}</small>` : ''}</button>`).join('')}</div>`;
  $('#games').innerHTML = `<div class="hd"><div><h2>Games</h2><p>Quick rounds for grammar you already know a little. Pick a topic to start. Mistakes go to your larder.</p></div></div><div class="bd">
<h3>Tunnel run</h3><p>Dig along three lanes and break through the wall with the right word. Tap a lane, or use the arrow keys. Pick up worms for extra points.</p>${chips('tunnel')}
<h3 style="margin-top:32px">Sixty seconds</h3><p>As many right answers as you can. Three in a row raises your points, and a mistake costs three seconds.</p>${chips('sprint')}
<h3 style="margin-top:32px">Bosses</h3>${LEVELS.map(lv => `<div class="card"><div class="pic">${ART.boss[lv.id]}</div><h3 lang="de" class="${BOSS[lv.id].art}">${BOSS[lv.id].name}</h3><p>Everything from ${lv.name}${save.boss[lv.id] ? `, beaten with ${save.boss[lv.id]} of 3 lamps` : ''}</p><div><button class="btn" data-b="${lv.id}">Fight</button></div></div>`).join('')}</div>`;
  $$('#games [data-g]').forEach(b => b.onclick = () => (b.dataset.g === 'tunnel' ? startTunnel : startSprint)(TOPICS[b.dataset.i])); $$('#games [data-b]').forEach(b => b.onclick = () => bossPage(LEVELS.find(l => l.id === b.dataset.b)));
}

function drawLarder() {
  const d = due().length, all = save.larder.length, list = [...save.larder].sort((a, b) => a.due - b.due), t = today();
  $('#larder').innerHTML = `<div class="hd"><div><h2>Larder</h2><p>Every question you get wrong is stored here. Get it right and it comes back after 1, 3, 7, 16 and 35 days, until it sticks.</p></div></div><div class="bd">
${all ? `<button class="btn" id="rev" style="width:100%" ${d ? '' : 'disabled'}>${d ? `Review ${Math.min(15, d)} now` : 'Nothing is due today'}</button><h3 style="margin:26px 0 6px">${all} stored</h3>${list.slice(0, 80).map(e => { const q = parse(e.q), l = byId(e.l); return `<div class="jar"><span lang="de">${q.k === 'match' ? 'Pairs: ' + esc(q.pairs.slice(0, 3).map(p => p[0]).join(', ')) : esc(q.full)}<br><small lang="en">${esc(l?.title || '')}</small></span><small>${e.due <= t ? 'due now' : e.due === t + 1 ? 'tomorrow' : `in ${e.due - t} days`}</small></div>`; }).join('')}` : `<div class="end" style="display:flex;flex-direction:column;padding:30px 0">${ART.badger()}<h3>Your larder is empty</h3><p>Dig a chamber first. Whatever goes wrong lands here for you to practise.</p></div>`}</div>`;
  if ($('#rev')) $('#rev').onclick = startReview;
}

let find = '';
function drawBook() {
  $('#book').innerHTML = `<div class="hd"><div><h2>Grammar book</h2><p>All ${LESSONS.length} topics with their rules and tables.</p></div></div><div class="bd"><input id="q" type="search" aria-label="Search the grammar book" placeholder="Search, for example dative or weil" value="${esc(find)}"><div class="bk"></div></div>`;
  const list = () => {
    const w = find.trim().toLowerCase(), hit = l => !w || [l.title, l.de, l.sign, l.rules.join(' '), l.table.flat().join(' ')].join(' ').replace(/[_*]/g, '').toLowerCase().includes(w), out = LEVELS.map(lv => [lv, lv.lessons.filter(hit)]).filter(x => x[1].length);
    $('.bk').innerHTML = out.map(([lv, ls]) => `<h3>${lv.name}</h3>${ls.map(l => `<button data-l="${l.id}"><span>${esc(l.title)}<small lang="de">${esc(l.de)}</small></span>${save.les[l.id] ? ART.stars(save.les[l.id].s).replaceAll('class="star"', 'class="star" style="fill:#d8cddd"').replaceAll('class="star on"', 'class="star on" style="fill:#d99b06"') : ''}</button>`).join('')}`).join('') || '<p style="margin-top:20px">No topic mentions that. Try another word.</p>'; $$('.bk button').forEach(b => b.onclick = () => lessonPage(byId(b.dataset.l)));
  };
  $('#q').oninput = e => { find = e.target.value; list(); }; list();
}

draw(); cloud(() => { if (play.hidden) draw(); });
