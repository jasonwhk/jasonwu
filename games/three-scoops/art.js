'use strict';
// Pictures: scoops, cones, the dog and the shop.
const flavour = pc => `oklch(.84 .125 ${mod(pc * 7, 12) * 30 + 20})`, shade = pc => `oklch(.72 .13 ${mod(pc * 7, 12) * 30 + 14})`;
const scoop = (x, y, r, pc, name, cls = '') => `<g transform="translate(${x} ${y}) scale(${r / 40})"><g class="${cls}">
  <path d="M-40 6C-42-26-22-40 0-40C22-40 42-26 40 6C44 14 36 22 28 17C22 26 10 25 5 18C-2 27-14 26-18 18C-26 25-44 19-40 6Z" fill="${flavour(pc)}"/>
  <path d="M14-37C32-32 41-16 40 6C44 14 36 22 28 17C22 26 10 25 5 18C28 10 32-14 14-37Z" fill="${shade(pc)}"/>
  <path d="M-28-12Q-24-28-8-32" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".85"/>
  <text y="9" font-size="${name.length > 1 ? 28 : 32}">${name}</text></g></g>`;
const cone = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 40})"><path d="M-34 0H34L6 92Q0 100-6 92Z" fill="#f0a94e"/><path d="M12 0H34L6 92Q3 97 0 97Z" fill="#d88a32"/><path d="M-24 0L10 84M-6 0L18 56M-30 14L2-1M-24 34L20 6M-17 54L25 28M-10 76L14 60M14 0L26 26" stroke="#b96d22" stroke-width="2.500" fill="none"/><path d="M-38-6H38a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H-38a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z" fill="#f8bf6d"/></g>`;
// The dog sits with its chin at 0,0. full counts the scoops it has eaten, up to 3.
const dog = (x, y, k, full = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-34 60C-40 10-22-10 0-10C22-10 40 10 34 60Z" fill="#fff"/><path d="M8-10C28-6 38 20 34 60H16C24 30 22 6 8-10Z" fill="#e4d3da"/>
  <path d="M-30-62C-54-64-62-36-52-14C-42-10-34-26-30-40Z" fill="#7a3f22"/><path d="M30-62C54-64 62-36 52-14C42-10 34-26 30-40Z" fill="#5f2f18"/>
  <path d="M-38-38C-38-62-22-74 0-74C22-74 38-62 38-38C${full > 2 ? '46-6 26 6 0 6C-26 6-46-6-38-38' : '38-12 22 0 0 0C-22 0-38-12-38-38'}Z" fill="#fff"/><path d="M4-74C26-72 38-60 38-38C38-26 32-18 24-22C10-28 4-50 4-74Z" fill="#a85c34"/>
  ${full > 2 ? '<path d="M-24-44q7 7 14 0M10-44q7 7 14 0" stroke="#4d0f2b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-26" cy="-22" r="8" fill="#ffb3b9"/><circle cx="26" cy="-22" r="8" fill="#ffb3b9"/><path d="M-8-14q8 6 16 0" stroke="#4d0f2b" stroke-width="3.500" fill="none" stroke-linecap="round"/>'
    : '<circle cx="-16" cy="-44" r="6" fill="#4d0f2b"/><circle cx="16" cy="-44" r="6" fill="#4d0f2b"/><circle cx="-14" cy="-46" r="2" fill="#fff"/><circle cx="18" cy="-46" r="2" fill="#fff"/><path d="M-16-22Q0-14 16-22Q14 0 0 0Q-14 0-16-22Z" fill="#4d0f2b"/><path class="tongue" d="M-8-12Q0-16 8-12V6Q0 16-8 6Z" fill="#ff7d8d"/>'}
  <path d="M-10-34h20q-2 11-10 11t-10-11z" fill="#4d0f2b"/><path d="M-30 14Q0 28 30 14V22Q0 36-30 22Z" fill="#d3204c"/><circle cx="0" cy="30" r="7" fill="#ffd23f"/></g>`;
function shop(W, H, top, counter) { // wall, awning, counter
  const n = Math.max(6, Math.round(W / 56)), w = W / n;
  const tiles = Array.from({ length: Math.ceil(H / 46) }, (_, r) => `<path d="M0 ${r * 46}H${W}" stroke="#8edcc2" stroke-width="2"/>` + Array.from({ length: Math.ceil(W / 92) + 1 }, (_, c) => `<path d="M${c * 92 + (r % 2) * 46} ${r * 46}v46" stroke="#8edcc2" stroke-width="2"/>`).join('')).join('');
  return `<rect width="${W}" height="${H}" fill="#a6e8d2"/>${tiles}
  <rect y="${counter}" width="${W}" height="${H - counter}" fill="#ff9db0"/>${Array.from({ length: Math.ceil(W / 40) }, (_, i) => `<path d="M${i * 40} ${counter}h20V${H}h-20z" fill="#ffb1c0"/>`).join('')}
  <rect y="${counter - 4}" width="${W}" height="14" fill="#fff"/><rect y="${counter + 10}" width="${W}" height="6" fill="#d9637c"/>
  <g>${Array.from({ length: n }, (_, i) => `<path d="M${i * w} 0H${(i + 1) * w}V${top}a${w / 2} ${w / 2.200} 0 0 1 ${-w} 0Z" fill="${i % 2 ? '#fff' : '#d3204c'}"/>`).join('')}<rect y="${top - 3}" width="${W}" height="3" fill="#4d0f2b" opacity=".18"/></g>`;
}
const card = (x, y, w, name, notes = '') => `<g><rect x="${x - w / 2}" y="${y}" width="${w}" height="${notes ? 66 : 50}" rx="10" fill="#fff"/><text class="order" x="${x}" y="${y + (notes ? 33 : 38)}" font-size="${Math.min(33, (w - 10) / name.length / .62).toFixed(0)}">${name}</text>${notes ? `<text x="${x}" y="${y + 56}" font-size="${notes.length > 80 ? 15 : 17}">${notes}</text>` : ''}</g>`;
// Hides what hangs below the counter top, for the dog behind it.
let clips = 0;
const behind = (W, y, what) => `<clipPath id="b${++clips}"><rect y="-50" width="${W}" height="${y + 50}"/></clipPath><g clip-path="url(#b${clips})">${what}</g>`;
const splat = (x, y, k, pc) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 6C-60-2-40-12-30-8C-26-22-8-20-4-10C6-24 24-18 24-7C40-14 60-2 44 6C34 14-34 14-46 6Z" fill="${flavour(pc)}"/><circle cx="-52" cy="-16" r="6" fill="${flavour(pc)}"/><circle cx="50" cy="-22" r="8" fill="${flavour(pc)}"/><circle cx="12" cy="-34" r="5" fill="${flavour(pc)}"/></g>`;
const STAR = on => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11L12 22L17 11Z" fill="${on ? '#f0a94e' : 'none'}" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/><path d="M5.500 11C4 5 8 2.500 12 2.500C16 2.500 20 5 18.500 11Z" fill="${on ? '#ff7d9a' : 'none'}" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></svg>`;
function poster(done) {
  const C = 300, stack = (x, notes, r = 44) => cone(x, 226, r) + notes.map(([pc, n], i) => scoop(x, 212 - i * r * 1.120, r, pc, n)).join('');
  return shop(600, 380, 34, C) + stack(92, [[0,'C'],[4,'E'],[7,'G']]) + stack(222, done ? [[5,'F'],[9,'A'],[0,'C']] : [[5,'F'],[9,'A']]) + stack(352, done ? [[7,'G'],[11,'B'],[2,'D']] : [[7,'G']])
    + (done ? '' : scoop(352, 104, 44, 11, 'B')) + behind(600, C - 3, dog(502, 262, 1.500, done ? 3 : 0)) + card(92, 318, 92, 'C') + card(222, 318, 92, 'F') + card(352, 318, 92, 'G');
}
