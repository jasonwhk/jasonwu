/* Hand in Glove: the sewing table. Progress: localStorage handglove.v1 { stars: {level id: 1-3}, words: [ids], mute } */
const St = store('handglove.v1', { stars: {}, words: [], mute: false }), S = St.s;
const col = a => `var(--${a || 'no'})`, pic = n => n && PICS[n] ? `<svg class="pic" viewBox="0 0 32 32" aria-hidden="true">${PICS[n]}</svg>` : '';
const full = id => (article(id) ? article(id) + ' ' : '') + word(id);
const literal = id => COMP[id] ? COMP[id].slice(0, 2).map(p => english(p).split(',')[0].replace(/ \(.*/, '')).join(' + ') : '';
/* long words may break where the parts meet */
const soft = id => PARTS[id] ? esc(word(id)) : (() => { const w = word(id), tail = word(COMP[id][1]).length; return (COMP[COMP[id][0]] ? soft(COMP[id][0]) + esc(w.slice(word(COMP[id][0]).length, -tail)) : esc(w.slice(0, -tail))) + '&shy;' + (COMP[COMP[id][1]] ? soft(COMP[id][1]).toLowerCase() : esc(w.slice(-tail))); })();
const G = { lv: null, left: [], got: [], slips: 0, a: null, ask: null, n: 0 };

const MITTEN = `<svg viewBox="0 0 300 330" aria-hidden="true"><path d="M62 190Q18 168 20 128q4-26 30-22 22 6 46 40V74q0-52 66-56 74 0 80 62l8 112q0 44-26 64H92q-20-24-30-66z" fill="#2b1a3f" opacity=".16" transform="translate(10 12)"/><path d="M62 190Q18 168 20 128q4-26 30-22 22 6 46 40V74q0-52 66-56 74 0 80 62l8 112q0 44-26 64H92q-20-24-30-66z" fill="#cf2f45"/><path d="M212 30q28 14 30 50l8 112q0 44-26 64h-34q36-60 22-226z" fill="#a81f36"/><path d="M36 118q18-4 58 52" fill="none" stroke="#f07a86" stroke-width="7" stroke-linecap="round"/><path d="M80 246h152q12 0 12 14v44q0 14-14 14H84q-14 0-14-14v-44q0-14 10-14z" fill="#fff7e4"/><g stroke="#e8d3a2" stroke-width="7" stroke-linecap="round">${[88, 108, 128, 148, 168, 188, 208, 226].map(x => `<path d="M${x} 258v48"/>`).join('')}</g>
<g transform="rotate(-7 170 90)"><rect x="104" y="62" width="126" height="60" rx="12" fill="#1d8048" stroke="#fff7e4" stroke-width="3" stroke-dasharray="8 6"/><text x="167" y="103" text-anchor="middle" font-size="36" font-weight="800" fill="#fff">Hand</text></g><g transform="rotate(4 170 170)"><rect x="100" y="140" width="138" height="60" rx="12" fill="#2463c9" stroke="#fff7e4" stroke-width="3" stroke-dasharray="8 6"/><text x="169" y="181" text-anchor="middle" font-size="36" font-weight="800" fill="#fff">schuh</text></g>
<path d="M150 118l8 26M176 116l-4 26M198 112l4 28" stroke="#ffd25e" stroke-width="5" stroke-linecap="round"/><path d="M204 128Q250 118 288 60" fill="none" stroke="#ffd25e" stroke-width="4"/><path d="M270 84l26-58" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M291 37l3-7" stroke="#2b1a3f" stroke-width="3" stroke-linecap="round"/></svg>`;
$('#art').innerHTML = MITTEN.replace('fill="#1d8048"', 'fill="#8f1a30"').replace('fill="#fff">Hand', 'fill="#fff">Hand');
$('#back').innerHTML = ic('back'); $('#hint').innerHTML = ic('hint'); $('#book').innerHTML = ic('book'); $('#book').setAttribute('aria-label', 'Words you have sewn'); muteBtn(St);

const QC = ['#2463c9', '#cf2f45', '#1d8048', '#7a3f9d', '#c2521c', '#1c7f8f'], open = i => i === 0 || i % 6 === 0 || !!S.stars[LEVELS[i - 1].id];
const face = lv => lv.goals.map(g => COMP[g][4]).find(Boolean) || lv.goals.flatMap(g => COMP[g]).map(p => PARTS[p]?.[3]).filter(Boolean).at(-1);
function home() {
  Snd.hush(); $('#play').hidden = $('#panel').hidden = true; $('#home').hidden = false; const nx = LEVELS.findIndex(l => !S.stars[l.id]);
  $('#quilt').innerHTML = [['Picture clues', 'easiest'], ['English clues', ''], ['German clues', 'for A2 and B1']].map(([h, s], c) => `<h2>${h}${s ? `, ${s}` : ''}</h2><div class="quilt">${LEVELS.map((l, i) => l.clue !== c + 1 ? '' : `<button data-l="${i}" class="${i === nx ? 'next' : ''}" style="--c:${QC[(i * 5 + (i / 3 | 0)) % 6]}">${S.stars[l.id] || c === 0 ? pic(face(l)) : ''}<span>${esc(l.name)}</span>${S.stars[l.id] ? starRow(S.stars[l.id]) : ''}</button>`).join('')}</div>`).join('');
  $$('#quilt button').forEach(b => b.onclick = () => start(+b.dataset.l)); const e = S.words.filter(w => EXTRA[w]).length; if (e) $('#quilt').insertAdjacentHTML('beforeend', `<p style="margin-top:14px">Extra words found: ${e} of ${Object.keys(EXTRA).length}</p>`);
}
function start(i) {
  Object.assign(G, { i, lv: LEVELS[i], left: mix(patches(LEVELS[i])).map(id => ({ id, k: G.n++ })), got: [], slips: 0, a: null, ask: null }); $('#home').hidden = $('#panel').hidden = true; $('#play').hidden = false; $('#name').textContent = G.lv.name;
  draw(); idle(i === 0 ? 'Tap two patches in order, or drag one onto the other. What the thing really **is** goes last.' : i === 6 ? 'The clues have no pictures from here on.' : i === 12 ? 'The clues are in German now.' : ''); scrollTo(0, 0);
}
function draw() {
  const lv = G.lv, g = $('#goals'); g.className = ['', 'pics', 'text', 'clue'][lv.clue];
  g.innerHTML = lv.goals.map(id => { const c = COMP[id]; return G.got.includes(id) ? `<div class="got" lang="de" style="--c:${col(article(id))}"><b>${article(id)} ${soft(id)}</b></div>` : `<div${lv.clue === 3 ? ' lang="de"' : ''}>${lv.clue === 1 ? pic(c[4]) : ''}<span>${esc(lv.clue === 3 ? c[5] : c[3])}</span></div>`; }).join('');
  $('#table').className = lv.clue === 3 ? 'bare' : ''; $('#table').innerHTML = G.left.map(p => { const id = p.id, w = word(id); return `<button class="patch${w.length > 14 ? ' long' : ''}${G.a === p ? ' up' : ''}" data-k="${p.k}" style="--c:${col(article(id))};--r:${(p.k * 37 % 7) - 3}deg">${pic(PARTS[id]?.[3])}<span lang="de">${soft(id)}</span><small>${esc(lv.clue === 3 && !G.lv.help ? (article(id) || '…') : (article(id) ? article(id) + ', ' : '') + english(id).split(',')[0])}</small></button>`; }).join('');
  $$('.patch').forEach(grab);
}
function idle(msg) { G.ask = null; const a = G.a; $('#seam').innerHTML = (msg ? `<p>${rich(msg)}</p>` : '') + `<div class="slots" lang="de"><span class="${a ? 'in' : ''}" style="--c:${a ? col(article(a.id)) : ''}">${a ? esc(word(a.id)) : '&nbsp;'}</span><b>+</b><span>&nbsp;</span></div>`; }
const find = el => G.left.find(p => p.k === +el?.dataset.k);
function grab(el) {
  let x, y, on = false, moved = false, over = null;
  el.onpointerdown = e => { if (G.ask || e.button) return; x = e.clientX; y = e.clientY; on = true; moved = false; try { el.setPointerCapture(e.pointerId); } catch { } };
  el.onpointermove = e => { if (!on) return; const dx = e.clientX - x, dy = e.clientY - y; if (!moved && Math.hypot(dx, dy) < 9) return; moved = true; el.classList.add('drag'); el.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`;
    const t = document.elementsFromPoint(e.clientX, e.clientY).map(n => n.closest?.('.patch')).find(n => n && n !== el); if (over !== t) { over?.classList.remove('over'); t?.classList.add('over'); over = t; }
    if (over) { const r = over.getBoundingClientRect(); el.dataset.first = e.clientX < r.left + r.width / 2 ? 1 : ''; const p = find(el), q = find(over), [a, b] = el.dataset.first ? [p, q] : [q, p]; $('#seam').innerHTML = `<div class="word" lang="de">${esc(joined(a.id, b.id))}</div><p>Let go to sew</p>`; } else idle(); };
  el.onpointerup = el.onpointercancel = e => { if (!on) return; on = false; el.classList.remove('drag'); el.style.transform = ''; over?.classList.remove('over'); if (moved) { G.skip = performance.now(); if (over && e.type === 'pointerup') { const p = find(el), q = find(over); G.a = null; el.dataset.first ? sew(p, q) : sew(q, p); } else idle(); over = null; } };
  el.onclick = () => { if (G.ask || performance.now() - (G.skip || -999) < 80) return; const p = find(el); Snd.tap(); if (G.a === p) { G.a = null; draw(); idle(); } else if (G.a) { const a = G.a; G.a = null; sew(a, p); } else { G.a = p; $$('.patch').forEach(x => x.classList.toggle('up', x === el)); idle(); } };
}
const real = (a, b) => Object.keys(COMP).find(k => COMP[k][0] === a && COMP[k][1] === b);
const plain = id => english(id).split(',')[0].replace(/ \(.*/, '').replace(/^(to|the) /, '');
function sew(a, b) {
  const id = real(a.id, b.id); draw(); 
  if (id && G.lv.goals.includes(id) && !G.got.includes(id)) return askGender(id, a, b);
  if (id) { const fresh = !S.words.includes(id); if (fresh) { S.words.push(id); St.keep(); } Snd.good(5); Snd.say(id); return idle(`_${full(id)}_ is a real word too: ${english(id)}. It isn’t on today’s list${fresh ? ', but it goes in your book' : ''}.`); }
  G.slips++; Snd.bad(); const turn = real(b.id, a.id);
  if (turn && G.lv.goals.includes(turn)) return idle(`Turn it round. A _${joined(a.id, b.id)}_ would be a kind of ${plain(b.id)}. The thing it **is** goes last.`);
  const A = plain(a.id), B = plain(b.id); idle(a.id === b.id ? `Two of the same don’t make a word.` : `_${joined(a.id, b.id)}_: ${pick([`that’s “${A} ${B}”. Nobody has ordered one of those.`, `“${A} ${B}”. A lovely idea, but not on the list.`, `“${A} ${B}”? The scissors say no.`])}`);
}
function askGender(id, a, b) {
  G.ask = id; const c = COMP[id], w = word(id), tail = word(c[1]).replace(/-$/, '').length, head = word(c[0]).replace(/-$/, '').length - (c[2] === '-e' ? 1 : 0), seam = c[2] === '-e' ? '' : c[2]; Snd.good(G.got.length);
  $('#seam').innerHTML = `<div class="word${w.length > 26 ? ' long' : ''}" lang="de">${esc(w.slice(0, head))}<u>${esc(seam)}</u>&shy;${esc(w.slice(-tail))}</div><div class="dd">${['der', 'die', 'das'].map(x => `<button lang="de" style="--c:${col(x)}">${x}</button>`).join('')}</div><p id="why">Which one? Look at the last patch.</p>`;
  $$('.dd button').forEach(btn => btn.onclick = async () => {
    if (G.ask !== id) return; if (btn.textContent !== article(id)) { if (!btn.classList.contains('off')) G.slips++; btn.classList.add('off'); Snd.bad(); $('#why').innerHTML = rich(`The last part decides. It’s _${full(c[1])}_, so …`); return; }
    G.got.push(id); if (!S.words.includes(id)) { S.words.push(id); St.keep(); } G.left = G.left.filter(p => p !== a && p !== b); if (G.lv.goals.some(g => COMP[g].slice(0, 2).includes(id))) G.left.push({ id, k: G.n++ });
    const lv = G.lv, last = G.got.length === lv.goals.length; draw(); G.ask = last ? 'end' : null; Snd.good(G.got.length + 2); $('#seam').innerHTML = `<div class="word${w.length > 26 ? ' long' : ''}" lang="de">${esc(full(id)).replace(esc(w), soft(id))}</div><p>${esc(c[3])} = ${esc(literal(id))}</p>${c[6] ? `<p>${rich(c[6])}</p>` : ''}`;
    await Promise.all([Snd.say(id), wait(last ? 1900 : 300)]); if (last && G.lv === lv && !$('#play').hidden) end();
  });
}
$('#hint').onclick = () => { if (G.ask) return; const id = G.lv.goals.find(g => !G.got.includes(g) && COMP[g].slice(0, 2).every(p => G.left.some(x => x.id === p))); if (!id) return; G.slips++; G.a = null; draw(); COMP[id].slice(0, 2).forEach(p => { const x = G.left.find(q => q.id === p); $(`.patch[data-k="${x.k}"]`).classList.add('show'); }); idle(`These two make “${english(id)}”.`); };
$('#back').onclick = home;
const rows = ids => `<div class="list">${ids.map(id => `<button data-w="${id}" style="--c:${col(article(id))}">${ic('say')}<span><span lang="de">${article(id)} ${soft(id)}</span><small>${esc(english(id))} = ${esc(literal(id))}</small></span></button>`).join('')}</div>`;
function panel(html) { const p = $('#panel'); $('.wrap', p).innerHTML = html; p.hidden = false; p.scrollTop = 0; $$('[data-w]', p).forEach(b => b.onclick = () => Snd.say(b.dataset.w)); }
function end() {
  const n = G.slips < 2 ? 3 : G.slips < 5 ? 2 : 1, id = G.lv.id; S.stars[id] = Math.max(S.stars[id] || 0, n); St.keep(); Snd.win(); const more = LEVELS[G.i + 1];
  panel(`${starRow(n, 1)}<h2>${['Sewn, with a few pricked fingers', 'Neat work', 'Not a stitch out of place'][n - 1]}</h2><p style="margin-top:8px">${G.slips === 0 ? 'No slips at all.' : `${G.slips} ${G.slips === 1 ? 'slip' : 'slips'}.`} Tap a word to hear it again.</p>${rows(G.lv.goals)}<div class="row"><button id="q">The quilt</button><button id="r">Again</button></div>${more ? `<div class="row"><button class="go" id="n">Next: ${esc(more.name)}</button></div>` : '<p style="margin-top:18px">That was the last square. The quilt is finished, and so is the captain.</p>'}`);
  $('#q').onclick = home; $('#r').onclick = () => start(G.i); if (more) $('#n').onclick = () => start(G.i + 1);
}
$('#book').onclick = () => { const w = S.words.filter(k => COMP[k]).sort((a, b) => word(a).localeCompare(word(b), 'de')); panel(`<h2>Your word book</h2><p style="margin-top:8px">${w.length ? `${w.length} ${w.length === 1 ? 'word' : 'words'} so far. Tap one to hear it. Blue is der, red is die, green is das.` : 'It’s empty. Every word you sew is written down here.'}</p>${rows(w)}<div class="row"><button class="go" id="q">Back to the quilt</button></div>`); $('#q').onclick = home; };
home();
