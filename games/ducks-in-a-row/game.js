import { kit, sound, tone, seeded } from '../math-kit/kit.js';
import { row, eggs, wrong } from './engine.js';
import { LEVELS } from './levels.js';
import { pond, duck, egg, nest, INK } from './art.js';

const SHELL = ['#fff3d6', '#cfeef7', '#ffd9e6', '#e3f5c4', '#fff3d6', '#e6dcff', '#ffe0bd'];
let L, R, E, put, at, no, past, hop = null, tries, tip;
const k = kit({
  id: 'ducks', levels: LEVELS, box: () => [400, 400], canUndo: () => past.length && !hop, press: el => tapped(el.dataset.f),
  start(l) { L = l; R = row(l); E = eggs(l); put = {}; no = []; past = []; hop = null; tries = 0; tip = null; at = Math.min(...l.gaps); },
  undo() { put = past.pop(); no = []; tip = null; at = next(); },
  hint() { const g = L.gaps.find(g => put[g] !== R[g]); if (g === undefined || hop) return; if (put[g] !== undefined) { past.push({ ...put }); delete put[g]; no = no.filter(n => n !== g); } const thief = L.gaps.find(q => put[q] === R[g]); if (thief !== undefined) delete put[thief]; at = g; tip = R[g]; k.draw(); return `The blinking egg belongs to duck number ${g + 1}.`; },
  draw,
});
const next = () => L.gaps.filter(g => put[g] === undefined).sort((a, b) => a - b)[0] ?? null;
const spot = i => { const per = Math.ceil(L.n / 2), r = i < per ? 0 : 1, m = r ? L.n - per : per, gap = 98; return [198 + ((r ? i - per : i) - (m - 1) / 2) * gap - 3, 76 + r * 108]; };
const place = j => { const n = E.length, per = n > 6 ? Math.ceil(n / 2) : n, r = j < per ? 0 : 1, m = r ? n - per : per, gap = Math.min(66, 384 / per); return [200 + ((r ? j - per : j) - (m - 1) / 2) * gap, n > 6 ? 292 + r * 66 : 326]; };
const label = (t, y, max, big) => { const z = Math.min(big, max / (String(t).length * .56)); return `<text y="${y + z * .35}" text-anchor="middle" font-size="${z}" fill="${INK}">${t}</text>`; };
function draw(v) {
  let s = pond(v, 250, seeded(17)); const used = Object.values(put);
  for (let i = 0; i < L.n; i++) {
    const [x, y] = spot(i), gap = L.gaps.includes(i), val = gap ? put[i] : R[i], bad = no.includes(i), c = !gap ? '#ffe14d' : val === undefined ? '#fff' : bad ? '#ffb3a1' : '#ffe14d', on = gap && at === i && !k.won;
    const body = `<g transform="translate(${x} ${y})">${on ? '<ellipse cx="0" cy="4" rx="53" ry="33" fill="#fff" opacity=".55"/>' : ''}${duck(c, k.won ? 'joy' : bad ? 'no' : '')}<g transform="translate(-4 2)">${val === undefined ? label('?', 0, 40, 27) : label(val, 0, 66, 25)}</g>`;
    s += gap ? `<g class="tap" data-f="d${i}" tabindex="0" role="button" aria-label="Duck ${i + 1}: ${val ?? 'no number'}">${body}<rect class="ring" x="-48" y="-56" width="104" height="82" rx="14" fill="none" stroke="#e85d04" stroke-width="4"/></g></g>` : body + '</g>';
  }
  const [a] = place(0), [b] = place(E.length > 6 ? Math.ceil(E.length / 2) - 1 : E.length - 1); s += nest((a + b) / 2, E.length > 6 ? 385 : 356, b - a + 40);
  E.forEach((e, j) => { if (used.includes(e) || (hop && hop.v === e)) return; const [x, y] = place(j); s += `<g class="tap ${tip === e ? 'hinted' : ''}" data-f="e${j}" tabindex="0" role="button" aria-label="Egg ${e}" transform="translate(${x} ${y})">${egg(SHELL[j % 7])}${label(e, 3, 44, 23)}<rect class="ring" x="-29" y="-35" width="58" height="66" rx="16" fill="none" stroke="#e85d04" stroke-width="4"/></g>`; });
  if (hop) { const x = hop.a[0] + (hop.b[0] - hop.a[0]) * hop.t, y = hop.a[1] + (hop.b[1] - hop.a[1]) * hop.t - Math.sin(hop.t * Math.PI) * 50; s += `<g transform="translate(${x} ${y}) rotate(${hop.t * 360}) scale(${1 - hop.t * .4})" pointer-events="none">${egg(hop.c)}${label(hop.v, 3, 44, 23)}</g>`; }
  k.board.innerHTML = s; k.count(tries ? `${tries} ${tries === 1 ? 'miss' : 'misses'}` : '');
}
async function tapped(id) {
  if (k.won || hop) return; const i = +id.slice(1); tip = null;
  if (id[0] === 'd') { if (put[i] !== undefined) { past.push({ ...put }); delete put[i]; no = no.filter(g => g !== i); } at = i; sound.tap(); k.tell(L.say); return k.draw(); }
  if (at === null || (put[at] !== undefined && !no.includes(at))) at = next(); if (at === null) { k.tell('Tap a duck first to take its number away.'); return k.draw(); }
  const v = E[i], g = at; hop = { v, a: place(i), b: spot(g), c: SHELL[i % 7], t: 0 }; tone(400, { len: .2, to: 800 }); if (!await k.tween(260, t => { hop.t = t; k.draw(); })) return;
  hop = null; past.push({ ...put }); put[g] = v; no = []; at = next(); tone(170, { len: .12, to: 260, type: 'sawtooth', vol: .07 });
  if (at === null) { no = wrong(L, put); if (!no.length) { k.win(); sound.good(4); } else { tries++; sound.bad(); at = no[0]; k.tell(`${no.length === 1 ? 'One duck does' : `${['', '', 'Two', 'Three'][no.length]} ducks do`} not fit in the row. Tap ${no.length === 1 ? 'it' : 'them'} to try another egg.`); } } else k.tell(L.say);
  k.draw();
}
k.board.addEventListener('click', e => { const t = e.target.closest('.tap'); if (t) tapped(t.dataset.f); });
k.first();
