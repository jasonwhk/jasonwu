import { kit, $, sound, tone } from '../math-kit/kit.js';
import { signs, tokens, steps, solve, cross } from './engine.js';
import { LEVELS } from './levels.js';
import { court, judge, hammer, INK } from './art.js';

let L, ops, br, past, first, seen, lines, swing = 0, tries, tip;
const nice = v => { if (Number.isInteger(v)) return v < 0 ? `−${-v}` : String(v); if (!Number.isFinite(v)) return '?'; for (let d = 2; d < 400; d++) { const n = v * d; if (Math.abs(n - Math.round(n)) < 1e-6) return `${n < 0 ? '−' : ''}${Math.abs(Math.round(n))}/${d}`; } return v.toFixed(2); };
const k = kit({
  id: 'order', levels: LEVELS, box: () => [400, 400], canUndo: () => past.length && !$('bang')?.disabled, press: el => tapped(el.dataset.f),
  start(l) { L = l; ops = signs(l); br = []; past = []; first = null; seen = null; lines = 0; tries = 0; tip = null; swing = 0; $('controls').innerHTML = '<button id="bang" class="main">Order!</button>'; $('bang').onclick = bang; },
  undo() { [ops, br] = past.pop(); first = seen = tip = null; },
  hint() {
    first = seen = null; const all = solve(L), s = all.find(q => q.ops.every((o, i) => ops[i] === '?' || ops[i] === o)) || all[0], i = s.ops.findIndex((o, j) => ops[j] !== o);
    if (i >= 0) { tip = 'g' + i; k.draw(); return `Put ${s.ops[i]} into the blinking gap.`; }
    const b = s.br.find(p => !br.some(q => q[0] === p[0] && q[1] === p[1])); if (b) { tip = b; k.draw(); return `A bracket from ${L.n[b[0]]} to ${L.n[b[1]]} would help.`; } if (br.length > s.br.length) return 'One bracket too many. Undo it or tap its two ends again.'; return 'Everything is in place. Bang the hammer!';
  },
  draw,
});
const wide = t => t === '(' || t === ')' ? 15 : typeof t === 'number' ? 28 + 17 * String(nice(t)).length : 42;
function draw(v) {
  const mood = k.won ? 'joy' : seen ? 'no' : ''; let s = court(v, 146) + `<g transform="translate(132 148)">${judge(mood)}</g><path d="M-3 147H403" stroke="${INK}" stroke-width="0"/>`;
  s += `<path d="M212 34Q212 20 226 20H350Q364 20 364 34V88Q364 102 350 102H232L200 112L212 88Z" fill="#fff" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><text x="288" y="44" text-anchor="middle" font-size="16" fill="#7a1029">I want to hear</text><text x="288" y="87" text-anchor="middle" font-size="42" fill="${INK}">${L.want}</text><g transform="translate(286 150)">${hammer(-swing)}</g>`;
  /* the case itself */
  const t = tokens(L.n, ops, br), W = t.reduce((a, b) => a + wide(b), 0), z = Math.min(1.12, 384 / W); let x = 0, n = 0, g = 0; s += `<g transform="translate(${200 - W * z / 2} 214) scale(${z})">`;
  for (const q of t) {
    const w = wide(q), m = x + w / 2;
    if (q === '(' || q === ')') s += `<path d="${q === '(' ? `M${x + 13} -30Q${x + 1} 0 ${x + 13} 30` : `M${x + 2} -30Q${x + 14} 0 ${x + 2} 30`}" fill="none" stroke="#ffd98a" stroke-width="5" stroke-linecap="round"/>`;
    else if (typeof q === 'number') { const i = n++, on = first === i || (Array.isArray(tip) && tip.includes(i)); s += `<g ${L.br ? `class="tap" tabindex="0" role="button"` : ''} data-f="n${i}" aria-label="Number ${q}${first === i ? ', start of a bracket' : ''}"><rect class="${Array.isArray(tip) && on ? 'hinted' : ''}" x="${x + 2}" y="-26" width="${w - 4}" height="52" rx="5" fill="${on ? '#ffc23d' : '#fff'}" stroke="${INK}" stroke-width="2.500"/><text x="${m}" y="11" text-anchor="middle" font-size="31" fill="${INK}">${q}</text><rect class="ring" x="${x}" y="-29" width="${w}" height="58" rx="6" fill="none" stroke="#ffd98a" stroke-width="4"/></g>`; }
    else { const i = g++, fixed = !!L.gaps, hot = tip === 'g' + i; s += fixed ? `<text x="${m}" y="12" text-anchor="middle" font-size="36" fill="#fff">${q}</text>` : `<g class="tap" data-f="g${i}" tabindex="0" role="button" aria-label="Sign ${i + 1}: ${q === '?' ? 'empty' : q}"><rect x="${x}" y="-30" width="${w}" height="60" fill="transparent"/><circle class="${hot ? 'hinted' : ''}" cx="${m}" r="18" fill="${hot ? '#ffc23d' : q === '?' ? '#7a2f1c' : '#1f7a5c'}" stroke="${INK}" stroke-width="2.500"/><text x="${m}" y="10" text-anchor="middle" font-size="${q === '?' ? 20 : 30}" fill="#fff">${q === '?' ? '' : q}</text><circle class="ring" cx="${m}" r="21" fill="none" stroke="#ffd98a" stroke-width="4"/></g>`; }
    x += w;
  }
  s += '</g>';
  /* the record of the clerk: one line per step */
  s += `<path d="M58 262H342V400H58Z" fill="#fff" stroke="${INK}" stroke-width="2.500"/><path d="M58 285H342M58 308H342M58 331H342M58 354H342M58 377H342" stroke="#e3c9cd" stroke-width="1.500"/>`;
  if (seen) { const rows = [...seen.all.map(r => r), { t: [seen.value], last: 1 }]; rows.slice(0, lines).forEach((r, i) => { const y = 280 + i * 24; let sp = r.t.map((q, j) => `<tspan fill="${r.last ? (k.won ? '#1f7a5c' : '#d4142a') : j >= r.from && j <= r.to ? '#d4142a' : INK}">${typeof q === 'number' ? nice(q) : q}</tspan>`).join(' '); sp = sp.replace(/(\()<\/tspan> /g, '$1</tspan>').replace(/ (<tspan[^>]*>\))/g, '$1'); s += `<text x="200" y="${y}" text-anchor="middle" font-size="20">${i ? '<tspan fill="#a08088">= </tspan>' : ''}${sp}</text>`; }); }
  else s += `<text x="200" y="325" text-anchor="middle" font-size="16" fill="#a3707b">Every step is written down here.</text>`;
  k.board.innerHTML = s; k.count(tries ? `${tries} ${tries === 1 ? 'miss' : 'misses'}` : '');
}
function tapped(id) {
  if (k.won || $('bang').disabled) return; const i = +id.slice(1); tip = null;
  if (id[0] === 'g') { past.push([[...ops], [...br]]); const u = [...L.use]; ops[i] = u[(u.indexOf(ops[i]) + 1) % u.length]; seen = null; tone(380 + 60 * u.indexOf(ops[i]), { len: .08 }); k.tell(L.say); return k.draw(); }
  if (!L.br) return; sound.tap(); if (first === null) { first = i; k.tell('Now tap the number at the other end of the bracket.'); return k.draw(); }
  if (first === i) { first = null; k.tell(L.say); return k.draw(); }
  const b = [Math.min(first, i), Math.max(first, i)], old = br.findIndex(q => q[0] === b[0] && q[1] === b[1]); first = null; seen = null;
  if (old < 0 && b[1] - b[0] === L.n.length - 1) { k.tell('A bracket around everything changes nothing.'); return k.draw(); }
  past.push([[...ops], [...br]]); if (old >= 0) br.splice(old, 1); else { br = br.filter(q => !cross(q, b)); if (br.length >= L.br) br = br.slice(1); br.push(b); } k.tell(L.say); k.draw();
}
async function bang() {
  if (k.won) return; first = tip = null; if (ops.includes('?')) { k.tell('There is still a gap without a sign.'); sound.bad(); return k.draw(); }
  const mine = steps(tokens(L.n, ops, br)); seen = null; $('bang').disabled = true;
  const end = () => { const b = $('bang'); if (b) b.disabled = false; k.draw(); };
  if (!await k.tween(150, t => { swing = 50 * t; k.draw(); }) || !await k.tween(90, t => { swing = 50 * (1 - t); k.draw(); })) return end(); tone(110, { len: .14, type: 'square', vol: .14 });
  seen = mine; for (lines = 1; lines <= mine.all.length + 1; lines++) { k.draw(); if (lines > 1) tone(300 + lines * 60, { len: .08, vol: .08 }); if (!await k.wait(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420)) return end(); } lines = 9; end();
  if (Math.abs(mine.value - L.want) < 1e-9) k.win(); else { tries++; sound.bad(); k.tell(Number.isFinite(mine.value) ? `That makes ${nice(mine.value)}, not ${L.want}. The record shows what was done first.` : 'You cannot divide by zero, not even in court.'); } k.draw();
}
k.board.addEventListener('click', e => { const t = e.target.closest('.tap'); if (t) tapped(t.dataset.f); });
k.first();
