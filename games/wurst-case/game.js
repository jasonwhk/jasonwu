/* Wurst Case Scenario. Progress: localStorage wurstcase.v1 { stars: {day: 1-3}, ears: {day: 1}, best, listen, mute } */
const St = store('wurstcase.v1', { stars: {}, ears: {}, best: 0, listen: false, mute: false }), S = St.s;
$('#sc').innerHTML = $('#hsc').innerHTML = Art.scene(); $('#aw').innerHTML = $('#hawn').innerHTML = Art.awning(); $('#back').innerHTML = ic('back'); muteBtn(St); $('#home .crowd').innerHTML = ['hen', 'dog', 'bear', 'fox'].map(k => Art.person(k).replace(' id="who"', '')).join('');
const G = { run: 0, day: null, queue: [], n: 0, slips: 0, o: null, tray: null, cash: 0, till: false, busy: true };
const euro = c => (c / 100).toFixed(2).replace('.', ',') + ' €', stage = $('#guest'), gone = () => G.run;
const voiceOf = o => WHO[o.who][1], rate = o => WHO[o.who][2];
async function speak(clip, o = G.o) { const run = G.run, el = $('#guest'); const set = on => { $$('.open', el).forEach(x => x.toggleAttribute('hidden', !on)); $$('.shut', el).forEach(x => x.toggleAttribute('hidden', on)); }; const t = setInterval(() => set(Math.random() < .55), 120); await Snd.say(clip, rate(o)); clearInterval(t); if (run === G.run) set(false); }

function bubble(text, small, order) {
  const o = G.o, hide = order && S.listen && !Snd.mute && !G.peek;
  $('#talk').innerHTML = `<div id="tail"></div><div id="bubble"><span lang="de">${hide ? 'Listen …' : esc(text)}</span>${small ? `<small>${small}</small>` : ''}${order ? `<div class="row"><button id="again" class="sq" aria-label="Hear it again">${ic('say')}</button>${hide ? `<button id="peek" class="sq" aria-label="Show the words">${ic('eye')}</button>` : G.en ? '' : '<button id="en">In English</button>'}</div>` : ''}</div>`;
  if ($('#again')) $('#again').onclick = () => speak(G.till ? `p${o.pay}_${voiceOf(o)}` : o.key); if ($('#peek')) $('#peek').onclick = () => { G.peek = G.peeked = 1; bubble(text, small, order); };
  if ($('#en')) $('#en').onclick = () => { G.en = 1; G.slips++; bubble(text, esc(G.till ? tillText(o.pay)[1] : o.en), order); };
}
/* the counter: tray, shelf, serve */
const shy = w => esc(w).replace('Kartoffelsalat', 'Kartoffel&shy;salat').replace('Sauerkraut', 'Sauer&shy;kraut').replace('Bratwurst', 'Brat&shy;wurst').replace('Currywurst', 'Curry&shy;wurst');
function counter() {
  const d = G.day, t = G.tray, both = G.where;
  $('#counter').innerHTML = `<div id="tray"></div><div id="shelf">${d.items.map(k => `<button data-i="${k}">${Art.pic(k)}<span lang="de">${shy(ITEMS[k][1])}</span></button>`).join('')}${d.tops.map(k => `<button class="top" data-t="${k}" aria-pressed="false">${Art.pic(k)}<span lang="de">${shy(TOPS[k][1])}</span></button>`).join('')}</div>
<div class="serve">${both ? `<button class="go" data-w="hier">${Art.pic('tray')}<span lang="de">Für hier</span></button><button class="go" data-w="mit">${Art.pic('bagg')}<span lang="de">Zum Mit&shy;nehmen</span></button>` : '<button class="go" data-w="">Hand it over</button>'}</div>`;
  $$('[data-i]').forEach(b => b.onclick = () => { if (G.busy) return; const k = b.dataset.i; if ((t.items[k] || 0) < 9) t.items[k] = (t.items[k] || 0) + 1; Snd.tap(); tray(); });
  $$('[data-t]').forEach(b => b.onclick = () => { if (G.busy) return; const k = b.dataset.t, i = t.tops.indexOf(k); i < 0 ? t.tops.push(k) : t.tops.splice(i, 1); Snd.tap(); tray(); }); $$('[data-w]').forEach(b => b.onclick = () => serve(b.dataset.w)); tray();
}
function tray() {
  const t = G.tray; $('#tray').innerHTML = Object.entries(t.items).map(([k, n]) => `<button data-x="${k}" aria-label="Take back one ${ITEMS[k][1]}, there ${n === 1 ? 'is 1' : 'are ' + n}">${Art.pic(k)}${n > 1 ? '×' + n : ''}</button>`).join('') + t.tops.map(k => `<button class="top" data-y="${k}" aria-label="Take off ${TOPS[k][1]}">${Art.pic(k)}</button>`).join('') || '<span>Tap the food to fill the tray. Tap it here to take it back.</span>';
  $$('#tray [data-x]').forEach(b => b.onclick = () => { if (G.busy) return; const k = b.dataset.x; if (!--t.items[k]) delete t.items[k]; Snd.tap(); tray(); }); $$('#tray [data-y]').forEach(b => b.onclick = () => { if (G.busy) return; t.tops = t.tops.filter(x => x !== b.dataset.y); Snd.tap(); tray(); });
  $$('#shelf [data-t]').forEach(b => { const on = t.tops.includes(b.dataset.t); b.setAttribute('aria-pressed', on); b.style.boxShadow = on ? 'inset 0 0 0 4px #d3202e' : ''; });
}
function compare(w, t) { const miss = [], extra = []; for (const k in ITEMS) { const d = (w.items[k] || 0) - (t.items[k] || 0); if (d) (d > 0 ? miss : extra).push(`${Math.abs(d)} × ${ITEMS[k][1]} (${ITEMS[k][3]})`); } for (const k in TOPS) { const a = w.tops.includes(k), b = t.tops.includes(k); if (a !== b) (a ? miss : extra).push(`${TOPS[k][1]} (${TOPS[k][2]})`); } return { miss, extra }; }
async function next() {
  const run = G.run; G.busy = true; stage.classList.add('off'); $('#talk').innerHTML = ''; await wait(G.o ? 330 : 60); if (run !== G.run) return;
  if (!G.rush && G.n >= G.queue.length) return end(); if (G.rush && G.slips >= 3) return over();
  const o = G.o = G.rush ? G.queue[G.n % G.queue.length] : G.queue[G.n]; if (G.rush) { G.day = DAYS.find(d => d.orders.includes(o)); G.where = !!o.want.where; } else G.where = G.day.orders.some(x => x.want.where);
  G.tray = { items: {}, tops: [] }; G.miss = 0; G.till = false; G.peek = G.en = 0; $('#name').textContent = G.rush ? `${G.n} served, ${3 - G.slips} ${G.slips === 2 ? 'life' : 'lives'}` : `Customer ${G.n + 1} of ${G.queue.length}`;
  stage.innerHTML = Art.person(o.who); void stage.offsetWidth; stage.classList.remove('off'); counter(); await wait(300); if (run !== G.run) return; G.busy = false; bubble(o.say, '', 1); speak(o.key);
}
function no(clip, text, small) { G.slips++; G.miss++; Snd.bad(); stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); if (G.rush) $('#name').textContent = `${G.n} served, ${Math.max(0, 3 - G.slips)} ${G.slips === 2 ? 'life' : 'lives'}`; bubble(text, small, 1); $('#again').onclick = () => speak(G.till ? `p${G.o.pay}_${voiceOf(G.o)}` : G.o.key); speak(clip + '_' + voiceOf(G.o)); if (G.rush && G.slips >= 3) { const run = G.run; G.busy = true; setTimeout(() => run === G.run && next(), 1900); } }
async function serve(where) {
  if (G.busy) return; const o = G.o, w = o.want, { miss, extra } = compare(w, G.tray), run = G.run;
  if (miss.length || extra.length) { const text = G.miss || !(S.listen && !G.peek) ? o.say : 'Listen …', help = G.miss ? [miss.length ? '<b>Fehlt:</b> ' + miss.join(', ') : '', extra.length ? '<b>Zu viel:</b> ' + extra.join(', ') : ''].filter(Boolean).join('<br>') : `<i lang="de">${miss.length && !extra.length ? THANKS.no2 : extra.length && !miss.length ? THANKS.no1 : THANKS.no0}</i>`; return no(miss.length && !extra.length ? 'no2' : extra.length && !miss.length ? 'no1' : 'no0', text === 'Listen …' ? o.say : text, help); }
  if (w.where && where && w.where !== where) return no('no0', o.say, w.where === 'mit' ? 'Right food, but it’s <i lang="de">zum Mitnehmen</i>: it goes in a bag.' : 'Right food, but they’re eating here. No bag.');
  G.busy = true; Snd.good(G.n % 8); stage.classList.add('hop'); setTimeout(() => stage.classList.remove('hop'), 1000); if (!o.pay) return thanks();
  await wait(500); if (run !== G.run) return; G.till = true; G.cash = 0; G.miss = 0; G.en = 0; G.peek = 0; till(); bubble(tillText(o.pay)[0], '', 1); G.busy = false; await speak(`p${o.pay}_${voiceOf(o)}`);
}
/* paying */
function till() {
  const o = G.o, b = bill(o); $('#counter').innerHTML = `<div id="till"><div class="sum"><div>Price<b>${euro(b.p)}</b></div><div>${o.pay === 'card' ? 'They hold<b>a card</b>' : `They give<b>${b.note / 100} €</b>`}</div><div class="now">Change<b id="chg">${euro(G.cash)}</b></div></div>
<div class="cash">${[[1000, 'note n10', '10 €'], [500, 'note', '5 €'], [200, 'c200', '2 €'], [100, 'c100', '1 €'], [50, 'c50', '50 ct']].map(([v, c, t]) => `<button class="${c}" data-c="${v}">${t}</button>`).join('')}</div>
<div class="serve"><button id="zero">Start again</button><button id="card" style="display:flex;gap:6px;align-items:center;justify-content:center">${Art.pic('card')}Card</button><button class="go" id="give">Give</button></div></div>`;
  const show = () => { $('#chg').textContent = euro(G.cash); $('#give').textContent = G.cash ? 'Give' : 'Keep it'; }; show();
  $$('[data-c]').forEach(x => x.onclick = () => { if (G.busy) return; G.cash = Math.min(5000, G.cash + +x.dataset.c); Snd.tone(1300, 1700, .07, .06, 'sine'); show(); }); $('#zero').onclick = () => { if (!G.busy) { G.cash = 0; show(); } }; $('#card').onclick = () => pay(true); $('#give').onclick = () => pay(false);
}
function pay(card) {
  if (G.busy) return; const o = G.o, b = bill(o), text = tillText(o.pay)[0];
  if (card && o.pay === 'card' || !card && o.pay !== 'card' && G.cash === b.back) { G.busy = true; Snd.tone(1200, 1190, .12, .1, 'sine'); Snd.tone(1600, 1590, .3, .1, 'sine', .11); return thanks(o.pay === 'keep' ? `A tip of ${euro(b.note - b.p)}.` : +o.pay && +o.pay * 100 > b.p ? `A tip of ${euro(+o.pay * 100 - b.p)}.` : ''); }
  if (o.pay === 'card' || card) return no('no0', text, o.pay === 'card' ? '<i lang="de">Mit Karte</i>: they’re paying by card.' : 'They’ve given you cash, not a card.');
  no('back', text, G.miss ? (o.pay === 'keep' ? '<i lang="de">Stimmt so</i> means keep the change. Give nothing.' : +o.pay ? `Take ${o.pay} € out of ${b.note / 100} €, so ${euro(b.back)} goes back.` : `${b.note / 100} € minus ${euro(b.p)} is ${euro(b.back)}.`) : o.pay === 'keep' ? 'They don’t want anything back.' : +o.pay ? 'Listen to how much they want to pay in all.' : 'They want all of their change.');
}
async function thanks(extra = '') { const run = G.run, o = G.o, k = 'ok' + (Math.random() * 4 | 0); G.n++; G.till = false; bubble(THANKS[k], [extra, S.listen || DAYS.indexOf(G.day) > 1 ? esc(o.en) : ''].filter(Boolean).join('<br>')); await Promise.all([speak(k + '_' + voiceOf(o)), wait(1500)]); if (run === G.run) next(); }

function open(d, rush) { G.run++; Object.assign(G, { day: d, rush, n: 0, slips: 0, peeked: 0, o: null }); $('#home').hidden = $('#sheet').hidden = true; $('#app').hidden = false; scrollTo(0, 0); }
const play = d => { open(d, false); G.queue = d.orders; next(); };
/* orders that lean on the customer before them make no sense in a shuffled queue */
const alone = o => !/same|the owl had/i.test(o.en);
function rush() { open(DAYS[0], true); G.open = DAYS.map((d, i) => S.stars[d.id] ? i : -1).filter(i => i >= 0); if (G.open.length < 2) G.open = [0, 1]; G.queue = mix(G.open.flatMap(i => DAYS[i].orders).filter(alone)); next(); }
const sheet = h => { $('#sheet').hidden = false; $('#sheet>div').innerHTML = h; $('#sheet').scrollTop = 0; };
function teach(i) {
  const d = DAYS[i], old = i ? DAYS.slice(0, i).flatMap(x => [...x.items, ...x.tops]) : [], fresh = [...d.items, ...d.tops].filter(k => !old.includes(k));
  sheet(`<h2>${esc(d.name)}</h2>${d.teach.map(t => `<p>${rich(t)}</p>`).join('')}${fresh.length ? `<div class="words">${fresh.map(k => { const x = ITEMS[k] || TOPS[k]; return `<div>${Art.pic(k)}<span><b lang="de">${x[0]} ${x[1]}</b><small>${ITEMS[k] ? x[3] : x[2]}</small></span></div>`; }).join('')}</div>` : ''}<div class="seg"><button aria-pressed="${!S.listen}" data-e="">${ic('eye')}Read and hear</button><button aria-pressed="${S.listen}" data-e="1">${ic('ear')}Only hear</button></div><div class="row"><button id="no">Back</button><button class="go" id="yes">Open up</button></div>`);
  $$('.seg button').forEach(b => b.onclick = () => { S.listen = !!b.dataset.e; St.keep(); $$('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); }); $('#no').onclick = home; $('#yes').onclick = () => play(d);
}
function end() {
  const d = G.day, i = DAYS.findIndex(x => x.id === d.id), n = G.slips === 0 ? 3 : G.slips < 4 ? 2 : 1, ear = S.listen && !Snd.mute && !G.peeked; S.stars[d.id] = Math.max(S.stars[d.id] || 0, n); if (ear) S.ears[d.id] = 1; St.keep(); Snd.win(); const nx = DAYS[i + 1], sum = d.orders.reduce((s, o) => s + price(o.want.items), 0);
  sheet(`${starRow(n, 1)}<h2>${['Everyone got fed. Eventually.', 'A good day at the stand', 'Best of the Wurst'][n - 1]}</h2><p>${d.orders.length} customers, ${euro(sum)} in the till, ${G.slips ? `${G.slips} ${G.slips === 1 ? 'slip' : 'slips'}` : 'no slips'}${ear ? ', all by ear' : ''}.</p>${nx ? '' : '<p>That was the town fair. There’s nothing left to grill.</p>'}<div class="row"><button id="h">All days</button><button id="a">Again</button></div>${nx ? `<div class="row"><button class="go" id="x">Next: ${esc(nx.name)}</button></div>` : ''}`);
  $('#h').onclick = home; $('#a').onclick = () => play(DAYS[i]); if (nx) $('#x').onclick = () => teach(i + 1);
}
function over() { G.run++; const b = S.best; S.best = Math.max(b, G.n); St.keep(); Snd.win(); sheet(`<h2>${G.n} served</h2><p>Three mistakes, and the queue has gone to the kebab shop. ${G.n > b ? 'That’s your best queue so far.' : `Your best is ${b}.`}</p>${G.o ? `<p><i lang="de">${esc(G.o.say)}</i><br>${esc(G.o.en)}</p>` : ''}<div class="row"><button id="h">All days</button><button class="go" id="a">Again</button></div>`); $('#h').onclick = home; $('#a').onclick = rush; }
function home() {
  G.run++; G.busy = true; Snd.hush(); $('#sheet').hidden = $('#app').hidden = true; $('#home').hidden = false; const nx = DAYS.findIndex(d => !S.stars[d.id]);
  $('.lv').innerHTML = DAYS.map((d, i) => `<button data-d="${i}" class="${i === nx ? 'next' : ''}"><b>${esc(d.name)}</b><small lang="de">${esc(d.de)}</small>${S.stars[d.id] ? `<span style="display:flex;gap:6px;align-items:center">${starRow(S.stars[d.id])}${S.ears[d.id] ? `<span role="img" aria-label="Done by ear">${ic('ear')}</span>` : ''}</span>` : ''}</button>`).join('') + `<button class="go" id="rush">The endless queue<br><small>${S.best ? `Best: ${S.best} served` : 'Customers from the days you’ve finished, until three mistakes'}</small></button>`;
  $$('[data-d]').forEach(b => b.onclick = () => teach(+b.dataset.d)); $('#rush').onclick = rush;
}
$('#back').onclick = home; home();
