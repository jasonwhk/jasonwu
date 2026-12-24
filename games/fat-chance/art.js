const INK = '#3a0a2a';
export const COLOUR = { red: '#e3262e', blue: '#2766e0', yellow: '#ffc21a', white: '#fff' };
export const TEAM = ['#e3262e', '#2766e0', '#ffc21a'];
export function tent(v) { let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#ef4f86"/>`; const n = 14, R = v.w + v.h; for (let i = 0; i < n; i++) { const a = Math.PI * (i / n), b = Math.PI * ((i + .5) / n); s += `<path d="M200 ${v.y - 60}L${200 + Math.cos(a) * R} ${v.y - 60 + Math.sin(a) * R}L${200 + Math.cos(b) * R} ${v.y - 60 + Math.sin(b) * R}Z" fill="#e0306d"/>`; }
  let p = ''; const w = 38; for (let x = 200 - Math.ceil((200 - v.x) / w) * w, i = 0; x < v.x + v.w; x += w, i++) p += `<path d="M${x} ${v.y}h${w}v14a${w / 2} ${w / 2} 0 0 1 ${-w} 0Z" fill="${i % 2 ? '#d9f56b' : '#fff'}" stroke="${INK}" stroke-width="2.500"/>`; return s + p; }
/* A hamster, about 74 wide, standing on 0,0 and facing right. t swings the legs. */
const FUR = [['#e6a04a', '#fff1d6'], ['#a9a3b5', '#f3f0f7'], ['#8d5a3a', '#f0d9bd']];
export function hamster(i, t = 0, mood = '') {
  const [fur, belly] = FUR[i], s = Math.sin(t) * 7, up = Math.abs(Math.sin(t)) * 4;
  return `<ellipse cy="1" rx="34" ry="5" fill="${INK}" opacity=".25"/><g transform="translate(0 ${-up})" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path d="M${-16 + s} -2h12M${10 - s} -2h12" stroke="${INK}" stroke-width="9"/><path d="M${-16 + s} -2h12M${10 - s} -2h12" stroke="#ffb3a7" stroke-width="4.500"/><circle cx="-35" cy="-18" r="4.500" fill="#ffb3a7"/>
    <path d="M-36 -22C-38 -50 -10 -60 12 -55C34 -52 42 -36 39 -20C36 -4 20 -2 0 -2S-34 -4 -36 -22Z" fill="${fur}"/><path d="M-22 -8C-10 -2 24 0 35 -12C40 -24 28 -30 14 -26C-4 -22 -18 -18 -22 -8Z" fill="${belly}" stroke="none"/><circle cx="8" cy="-55" r="8" fill="${fur}"/><circle cx="8" cy="-55" r="3.500" fill="#ffb3a7" stroke="none"/>
    <path d="M-24 -52Q-28 -30 -20 -7L-3 -4Q-9 -30 -4 -57Q-14 -57 -24 -52Z" fill="${TEAM[i]}"/><text x="-14" y="-23" text-anchor="middle" font-size="21" fill="${i === 2 ? INK : '#fff'}" stroke="none">${i + 1}</text><ellipse cx="27" cy="-24" rx="9" ry="7" fill="#ffb3a7" stroke="none" opacity=".8"/>${mood === 'joy' ? '<path d="M19 -39q5 -6 9 0" fill="none"/>' : '<circle cx="24" cy="-39" r="4.300" fill="#3a0a2a"/><circle cx="25.500" cy="-40.500" r="1.400" fill="#fff" stroke="none"/>'}<path d="M37 -34l5 2l-4 4Z" fill="#ff7f8e"/><path d="M${mood === 'joy' ? '28 -26q6 8 10 0Z' : '31 -25q4 3 7 -1'}" fill="${mood === 'joy' ? INK : 'none'}"/></g>`;
}
export const cheese = `<g stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"><path d="M-20 -12L16 -30Q24 -20 22 -12Z" fill="#ffe27a"/><path d="M-20 -12H22V2H-20Z" fill="#ffc21a"/><circle cx="-8" cy="-5" r="3.500" fill="#e09a10"/><circle cx="10" cy="-4" r="4.500" fill="#e09a10"/></g>`;

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
/* One thing on the table. Gives [width, drawing around 0,0]. */
export function thing([kind, a, b]) {
  const box = (w, fill, inner) => [w, `<rect x="${-w / 2}" y="-21" width="${w}" height="42" rx="9" fill="${fill}" stroke="${INK}" stroke-width="3"/>${inner}`], word = (t, size, fill) => `<text y="${size * .35}" text-anchor="middle" font-size="${size}" fill="${fill}">${t}</text>`;
  if (kind === 'd') { const ink = b === 'red' || b === 'blue' ? '#fff' : INK; return typeof a === 'number' && (b === 'white' || b === 'red') && PIPS[a] ? box(42, COLOUR[b], PIPS[a].map(p => `<circle cx="${p[0] * 11}" cy="${p[1] * 11}" r="4.600" fill="${ink}"/>`).join('')) : box(typeof a === 'string' ? 84 : 42, COLOUR[b], word(a, 25, ink)); }
  if (kind === 'c') return [42, `<circle r="21" fill="#ffc21a" stroke="${INK}" stroke-width="3"/><circle r="15" fill="none" stroke="#b87a00" stroke-width="2"/>${word(a, 23, INK)}`];
  if (kind === 'b') return [28, `<circle r="13" fill="${COLOUR[a]}" stroke="${INK}" stroke-width="3"/><path d="M-7 -4a8 8 0 0 1 6 -5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`];
  if (kind === 'door') return [48, `<rect x="-20" y="-32" width="40" height="62" rx="4" fill="#8a3b5c" stroke="${INK}" stroke-width="3"/><circle cx="12" cy="2" r="3.500" fill="#ffc21a"/>${word(a, 24, '#fff')}`];
  if (kind === 'card') return [70, `<rect x="-6" y="-28" width="38" height="54" rx="5" fill="${COLOUR[b]}" stroke="${INK}" stroke-width="3"/><rect x="-32" y="-24" width="38" height="54" rx="5" fill="${COLOUR[a]}" stroke="${INK}" stroke-width="3"/>`];
  if (a === 'and' || a === '…') return [a === '…' ? 20 : 26, word(a === 'and' ? '|' : a, 30, '#fff')];
  return box(Math.max(42, a.length * 11.5 + 18), COLOUR[b], word(a, 21, b === 'red' || b === 'blue' ? '#fff' : INK));
}
export function row(list, x, y, room = 380) {
  const all = list.map(thing), gap = 7, w = all.reduce((s, t) => s + t[0] + gap, -gap), k = Math.min(1, room / w); let at = -w / 2;
  return `<g transform="translate(${x} ${y}) scale(${k})">${all.map(([w, s]) => { const g = `<g transform="translate(${at + w / 2} 0)">${s}</g>`; at += w + gap; return g; }).join('')}</g>`;
}
