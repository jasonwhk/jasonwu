'use strict';
// Pictures: the hedgehog (feet at 0,0, facing right), the house on the far bank, the river.
const spikes = (n, a0, a1, r, R, cx, cy) => { let d = ''; for (let i = 0; i <= n * 2; i++) { const a = (a0 + (a1 - a0) * i / n / 2) * Math.PI / 180, k = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(cx + k * 1.18 * Math.cos(a)).toFixed(1)} ${(cy - k * Math.sin(a)).toFixed(1)}`; } return d; };
const HOG = `<g stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="-16" cy="-4" rx="9" ry="5" fill="#8c4a2f"/><ellipse cx="20" cy="-4" rx="9" ry="5" fill="#8c4a2f"/>
  <path d="${spikes(11, 28, 222, 36, 47, -4, -30)}L-20-4H22Z" fill="#5a2a1f"/>
  <path d="${spikes(8, 48, 200, 22, 32, -4, -29)}L-14-12H12Z" fill="#7d3f2a"/>
  <path d="M12-54C30-60 44-46 50-36C58-34 62-30 58-26C50-14 34-5 14-5C2-5 0-18 2-30C2-42 4-50 12-54Z" fill="#ffd9a8"/>
  <path d="M6-10C22-4 44-10 56-26C50-12 34-5 14-5C10-5 7-7 6-10Z" fill="#efb27c"/>
  <circle cx="14" cy="-50" r="9" fill="#ffd9a8"/><circle cx="14" cy="-50" r="5" fill="#e88f7d"/>
  <circle cx="33" cy="-39" r="4.4" fill="#2a1038"/><circle cx="34.6" cy="-40.6" r="1.500" fill="#fff"/>
  <circle cx="60" cy="-31" r="5.500" fill="#2a1038"/><path d="M44-22Q50-20 53-25" stroke="#2a1038" stroke-width="2.200" fill="none"/>
  <circle cx="28" cy="-26" r="5" fill="#f59a83"/>
  <path d="M-2-60C10-62 26-60 38-48" stroke="#e23d5f" stroke-width="0" fill="none"/>
  <g class="lamp"><path d="M30-14L50-34" stroke="#ffd9a8" stroke-width="7"/><path d="M50-34V-24" stroke="#2a1038" stroke-width="2.500"/><circle cx="50" cy="-13" r="24" fill="#ffd45e" opacity=".28"/><path d="M42-24h16l3 20h-22z" fill="#ffd45e"/><path d="M41-25h18l-3-5h-12zM38-5h24v5h-24z" fill="#2a1038"/><path d="M50-19q5 7 0 11q-5-4 0-11z" fill="#fff"/></g>
</g>`;
const house = (lit = true) => `<g>
  <path class="smoke" d="M34-128q-10-10 0-18t2-20" stroke="#ffd9c0" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"/>
  <path d="M26-126h18v40h-18z" fill="#8f2f4f"/>
  <path d="M-44-66H48V0H-44Z" fill="#fff0dc"/><path d="M20-66H48V0H20Z" fill="#f0c8ae"/>
  <path d="M-62-58L2-122L66-58Q34-70 2-62Q-30-54-62-58Z" fill="#e23d5f"/><path d="M2-122L66-58Q34-70 14-64Z" fill="#b3274b"/>
  <path d="M-34 0V-28a15 15 0 0 1 30 0V0Z" fill="${lit ? '#ffd45e' : '#6b2a4a'}"/><circle cx="-10" cy="-14" r="2" fill="#33104a"/>
  <rect x="10" y="-46" width="24" height="24" rx="3" fill="#ffd45e"/><path d="M22-46v24M10-34h24" stroke="#8f2f4f" stroke-width="3"/>
  <circle cx="2" cy="-84" r="8" fill="#ffd45e"/>
</g>`;
let scenes = 0;
// The whole view. dark: the walk without names.
function river(W, H, hx, bank, k, dark) {
  const id = ++scenes, hill = (x0, h, c) => `<path d="M${x0} ${bank}Q${x0 + W * .2} ${bank - h} ${x0 + W * .42} ${bank - h * .5}T${x0 + W * .9} ${bank}Z" fill="${c}"/>`;
  const tree = (x, s, c) => `<g transform="translate(${x} ${bank + 4}) scale(${s})"><path d="M-4 0V-40H4V0Z" fill="#33104a"/><path d="M0-104C28-100 34-66 30-46C24-26-24-26-30-46C-34-66-28-100 0-104Z" fill="${c}"/><path d="M0-104C28-100 34-66 30-46C26-32 6-30 0-32C16-50 14-84 0-104Z" fill="#33104a" opacity=".25"/></g>`;
  const wave = Array.from({ length: 16 }, (_, i) => { const y = bank + 14 + (H - bank) * (i * 61 % 97) / 100, w = 24 + (y - bank) * .22, x = W * (i * 37 % 101) / 100; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}h${w.toFixed(0)}" stroke="#8d6bd0" stroke-width="3" stroke-linecap="round" opacity=".55"/>`; }).join('');
  return `<defs><linearGradient id="dusk${id}" x2="0" y2="1"><stop stop-color="#4a1f63"/><stop offset=".55" stop-color="#c23f78"/><stop offset="1" stop-color="#ff9e5e"/></linearGradient><linearGradient id="deep${id}" x2="0" y2="1"><stop stop-color="#b04a86"/><stop offset=".3" stop-color="#4b2f8f"/><stop offset="1" stop-color="#2a1c5e"/></linearGradient></defs>
  <rect width="${W}" height="${bank + 2}" fill="url(#dusk${id})"/>
  ${dark ? '' : `<circle cx="${W * .24}" cy="${bank * .42}" r="${22 * k}" fill="#fff3c9"/><circle cx="${W * .24 + 9 * k}" cy="${bank * .42 - 5 * k}" r="${18 * k}" fill="#6d2a69"/>`}
  ${[[.06,.2],[.42,.16],[.56,.34],[.36,.5],[.12,.66],[.9,.14]].map(([x, y]) => `<path d="M${W * x} ${bank * y - 5}l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500z" fill="#fff3c9"/>`).join('')}
  ${hill(-W * .1, bank * .55, '#7d2a6e')}${hill(W * .3, bank * .42, '#5f2166')}
  <rect y="${bank}" width="${W}" height="${H - bank}" fill="url(#deep${id})"/>
  ${wave}
  ${[0,1,2,3].map(i => `<path d="M${hx + (6 - i * 3 + (i % 2) * 8) * k} ${bank + (16 + i * 13) * k}h${(30 - i * 5) * k}" stroke="#ffd45e" stroke-width="${5 * k}" stroke-linecap="round" opacity="${.8 - i * .17}"/>`).join('')}
  <path d="M0 ${bank - 4}Q${W * .3} ${bank - 10} ${W * .5} ${bank}T${hx} ${bank - 14 * k}T${W} ${bank - 12 * k}V${bank + 7}Q${W * .7} ${bank + 13} ${W * .4} ${bank + 6}T0 ${bank + 7}Z" fill="#33104a"/>
  ${tree(W * .07, .62 * k, '#8d2f73')}${tree(W * .16, .44 * k, '#a83a72')}${tree(hx - 92 * k, .5 * k, '#a83a72')}
  <g id="${dark === undefined ? '' : 'house'}" transform="translate(${hx} ${bank - 8 * k}) scale(${k})">${house()}</g>
  ${dark ? `<rect width="${W}" height="${H}" fill="#1c0c3a" opacity=".42"/>` : ''}`;
}
const reeds = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round" fill="none"><path d="M0 0Q-4-50-16-84M10 0Q12-60 8-104M20 0Q28-40 42-66" stroke="#33104a" stroke-width="5"/><path d="M-13-74l-5-20M8-92v-22M38-60l9-14" stroke="#8c4a2f" stroke-width="10"/></g>`;
function stone(x, y, k, name, state = '') { // state: '', gap, now, tried
  const rx = 38 * k, ry = 17 * k;
  if (state === 'gap' || state === 'gap now') return `<ellipse cx="${x}" cy="${y}" rx="${rx + 6}" ry="${ry + 8}" fill="#000" fill-opacity="0"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2a1c5e" fill-opacity=".6" stroke="${state === 'gap now' ? '#ffd45e' : '#dcd0f2'}" stroke-width="3" stroke-dasharray="7 6"/><text class="nm" x="${x}" y="${y + 8 * k}" style="fill:#fff;font-size:${22 * k}px">?</text>`;
  const [a, b] = state === 'tried' ? ['#ffd45e', '#dc9c2a'] : state === 'now' ? ['#fff', '#c9b8ea'] : ['#dcd0f2', '#9a86c6'];
  return `<ellipse cx="${x}" cy="${y + 13 * k}" rx="${rx * 1.18}" ry="${ry * .95}" fill="none" stroke="#a98be0" stroke-width="2.500" opacity=".7"/><path d="M${x - rx} ${y}v${8 * k}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-8 * k}z" fill="${b}"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${a}"/><text class="nm" x="${x}" y="${y + 8 * k}" style="font-size:${(name.length > 3 ? 19 : 23) * k}px">${name}</text>`;
}
const STAR = on => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12L12 3L21 12H19V21H5V12Z" fill="${on ? '#e23d5f' : 'none'}" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/>${on ? '<path d="M9.500 21V16a2.500 2.500 0 0 1 5 0V21Z" fill="#ffd45e"/>' : ''}</svg>`;
function poster(home) {
  const W = 600, bank = 172, at = [[92, 338, 1.35, 'C'], [250, 298, 1.15, 'F'], [350, 260, .98, 'G'], [430, 226, .82, '?']];
  const [x, y, k] = home ? [404, 178, .9] : at[0];
  return river(W, 380, 490, bank, 1.12) + at.map(([x, y, k, n]) => stone(x, y, k, home && n === '?' ? 'C' : n, n === '?' ? (home ? 'tried' : 'gap now') : '')).join('')
    + `<g transform="translate(${x - 8} ${y - 1}) scale(${k * 1.5})">${HOG}</g>` + reeds(560, 392, 1.1);
}
