'use strict';
// Pictures: fillings, buns, the dog and the diner.
const flavour = pc => `oklch(.84 .125 ${mod(pc * 7, 12) * 30 + 20})`, shade = pc => `oklch(.72 .13 ${mod(pc * 7, 12) * 30 + 14})`;
const PILE = .92; // how far apart two fillings lie, in filling radii
const filling = (x, y, r, pc, name, cls = '') => `<g transform="translate(${x} ${y}) scale(${r / 40})"><g class="${cls}">
  <path d="M-40-17H40Q47-17 47-9V4Q47 12 40 12C36 22 28 22 24 13C18 25 6 25 2 13C-4 23-15 23-20 13C-25 21-36 21-39 12Q-47 12-47 4V-9Q-47-17-40-17Z" fill="${flavour(pc)}"/>
  <path d="M22-17H40Q47-17 47-9V4Q47 12 40 12C36 22 28 22 24 13Q36-2 22-17Z" fill="${shade(pc)}"/>
  <path d="M-37-10H-14" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  <text y="8" font-size="${name.length > 1 ? 26 : 28}">${name}</text></g></g>`;
// The bottom half of a bun, with its cut side at y, and the lid that closes a finished burger.
const bun = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 40})"><path d="M-46 0H46V8C46 24 34 27 24 27H-24C-34 27-46 24-46 8Z" fill="#e08a35"/><path d="M26 0H46V8C46 24 34 27 24 27H10Q30 20 26 0Z" fill="#bf6a20"/><path d="M-46-3H46V5H-46Z" fill="#ffe0a3"/></g>`;
const lid = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 40})"><path d="M-47 0C-50-34-24-46 0-46C24-46 50-34 47 0Q46 4 40 4H-40Q-46 4-47 0Z" fill="#e08a35"/><path d="M16-44C38-38 49-26 47 0Q46 4 40 4H18Q38-18 16-44Z" fill="#bf6a20"/><path d="M-24-26l7-3M-4-34l8 1M14-22l7 4M-10-14l7 2M-34-12l4-6" stroke="#ffeec4" stroke-width="5" stroke-linecap="round"/></g>`;
// The dog sits with its chin at 0,0. full counts the fillings it has eaten, up to 3.
const dog = (x, y, k, full = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-34 60C-40 10-22-10 0-10C22-10 40 10 34 60Z" fill="#fff"/><path d="M8-10C28-6 38 20 34 60H16C24 30 22 6 8-10Z" fill="#e4d3da"/>
  <path d="M-30-62C-54-64-62-36-52-14C-42-10-34-26-30-40Z" fill="#7a3f22"/><path d="M30-62C54-64 62-36 52-14C42-10 34-26 30-40Z" fill="#5f2f18"/>
  <path d="M-38-38C-38-62-22-74 0-74C22-74 38-62 38-38C${full > 2 ? '46-6 26 6 0 6C-26 6-46-6-38-38' : '38-12 22 0 0 0C-22 0-38-12-38-38'}Z" fill="#fff"/><path d="M4-74C26-72 38-60 38-38C38-26 32-18 24-22C10-28 4-50 4-74Z" fill="#a85c34"/>
  ${full > 2 ? '<path d="M-24-44q7 7 14 0M10-44q7 7 14 0" stroke="#4d0f2b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-26" cy="-22" r="8" fill="#ffb3b9"/><circle cx="26" cy="-22" r="8" fill="#ffb3b9"/><path d="M-8-14q8 6 16 0" stroke="#4d0f2b" stroke-width="3.500" fill="none" stroke-linecap="round"/>'
    : '<circle cx="-16" cy="-44" r="6" fill="#4d0f2b"/><circle cx="16" cy="-44" r="6" fill="#4d0f2b"/><circle cx="-14" cy="-46" r="2" fill="#fff"/><circle cx="18" cy="-46" r="2" fill="#fff"/><path d="M-16-22Q0-14 16-22Q14 0 0 0Q-14 0-16-22Z" fill="#4d0f2b"/><path class="tongue" d="M-8-12Q0-16 8-12V6Q0 16-8 6Z" fill="#ff7d8d"/>'}
  <path d="M-10-34h20q-2 11-10 11t-10-11z" fill="#4d0f2b"/><path d="M-30 14Q0 28 30 14V22Q0 36-30 22Z" fill="#d3204c"/><circle cx="0" cy="30" r="7" fill="#ffd23f"/></g>`;
function shop(W, H, top, counter) { // wall, awning, counter
  const n = Math.max(6, Math.round(W / 56)), w = W / n;
  const tiles = Array.from({ length: Math.ceil(H / 46) }, (_, r) => `<path d="M0 ${r * 46}H${W}" stroke="#f5b92e" stroke-width="2"/>` + Array.from({ length: Math.ceil(W / 92) + 1 }, (_, c) => `<path d="M${c * 92 + (r % 2) * 46} ${r * 46}v46" stroke="#f5b92e" stroke-width="2"/>`).join('')).join('');
  return `<rect width="${W}" height="${H}" fill="#ffcf47"/>${tiles}
  <rect y="${counter}" width="${W}" height="${H - counter}" fill="#2a8f94"/>${Array.from({ length: Math.ceil(W / 40) }, (_, i) => `<path d="M${i * 40} ${counter}h20V${H}h-20z" fill="#35a0a4"/>`).join('')}
  <rect y="${counter - 4}" width="${W}" height="14" fill="#fff"/><rect y="${counter + 10}" width="${W}" height="6" fill="#1c6b70"/>
  <g>${Array.from({ length: n }, (_, i) => `<path d="M${i * w} 0H${(i + 1) * w}V${top}a${w / 2} ${w / 2.200} 0 0 1 ${-w} 0Z" fill="${i % 2 ? '#fff' : '#d3204c'}"/>`).join('')}<rect y="${top - 3}" width="${W}" height="3" fill="#4d0f2b" opacity=".18"/></g>`;
}
const card = (x, y, w, name, notes = '') => `<g><rect x="${x - w / 2}" y="${y}" width="${w}" height="${notes ? 66 : 50}" rx="10" fill="#fff"/><text class="order" x="${x}" y="${y + (notes ? 33 : 38)}" font-size="${Math.min(33, (w - 10) / name.length / .62).toFixed(0)}">${name}</text>${notes ? `<text x="${x}" y="${y + 56}" font-size="${notes.length > 80 ? 15 : 17}">${notes}</text>` : ''}</g>`;
// Hides what hangs below the counter top, for the dog behind it.
let clips = 0;
const behind = (W, y, what) => `<clipPath id="b${++clips}"><rect y="-50" width="${W}" height="${y + 50}"/></clipPath><g clip-path="url(#b${clips})">${what}</g>`;
const splat = (x, y, k, pc) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 6C-60-2-40-12-30-8C-26-22-8-20-4-10C6-24 24-18 24-7C40-14 60-2 44 6C34 14-34 14-46 6Z" fill="${flavour(pc)}"/><circle cx="-52" cy="-16" r="6" fill="${flavour(pc)}"/><circle cx="50" cy="-22" r="8" fill="${flavour(pc)}"/><circle cx="12" cy="-34" r="5" fill="${flavour(pc)}"/></g>`;
const STAR = on => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11C3 5.500 7.500 3.500 12 3.500C16.500 3.500 21 5.500 21 11Z" fill="${on ? '#e08a35' : 'none'}" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/><path d="M2.500 14.200H21.500" stroke="${on ? '#d3204c' : 'currentColor'}" stroke-width="${on ? 3.200 : 1.700}" stroke-linecap="round"/><path d="M3.500 17.500H20.500Q20.500 21 17 21H7Q3.500 21 3.500 17.500Z" fill="${on ? '#e08a35' : 'none'}" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></svg>`;
function poster(done) {
  const C = 300, r = 48, y = i => 254 - i * r * PILE, burger = (x, notes, top) => bun(x, 272, r) + notes.map(([pc, n], i) => filling(x, y(i), r, pc, n)).join('') + (top ? lid(x, y(notes.length) + 18, r) : '');
  const F = [[5,'F'],[9,'A'],[0,'C']], G = [[7,'G'],[11,'B'],[2,'D']];
  return shop(600, 380, 34, C) + burger(88, [[0,'C'],[4,'E'],[7,'G']], true) + burger(222, done ? F : F.slice(0, 2), done) + burger(356, done ? G : G.slice(0, 1), done)
    + (done ? '' : filling(356, 122, r, 11, 'B')) + behind(600, C - 3, dog(508, 262, 1.500, done ? 3 : 0)) + card(88, 318, 92, 'C') + card(222, 318, 92, 'F') + card(356, 318, 92, 'G');
}
