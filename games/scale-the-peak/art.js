'use strict';
// Pictures: the goat (feet at 0,0, facing right), the far Alps, one ledge of rock, the flag.
const GOAT = `<g class="goat" stroke-linecap="round" stroke-linejoin="round">
  <g fill="none" stroke-width="8"><path d="M-16-26L-20-4M20-28L24-4" stroke="#b9c4e2"/><path d="M-24-28L-28-4M12-28L12-4" stroke="#fff"/></g>
  <path d="M-32-5h8v5h-9zM-24-5h8v5h-9zM8-5h8v5h-9zM20-5h8v5h-9z" fill="#10264f"/>
  <path class="tail" d="M-33-52Q-46-60-44-68Q-34-66-28-58Z" fill="#fff"/>
  <path d="M-36-44C-38-60-20-64-4-61C10-60 16-70 22-78L42-66C38-48 34-24 18-22C2-18-14-20-24-22C-33-24-36-34-36-44Z" fill="#fff"/>
  <path d="M-35-38C-20-26 6-26 32-42C28-28 24-22 18-22C2-18-14-20-24-22C-31-23-34-30-35-38Z" fill="#cdd6ee"/>
  <path d="M24-84C10-92 4-108 10-122C16-110 24-104 34-100Z" fill="#7a4a2a"/><path d="M12-104l8-3M15-95l9-4" stroke="#4d2b16" stroke-width="2.5" fill="none"/>
  <path d="M34-88C26-100 24-114 32-124C36-112 40-106 48-100Z" fill="#a2683d"/><path d="M29-108l8-2M32-99l9-3" stroke="#6b3f20" stroke-width="2.5" fill="none"/>
  <path d="M20-82C20-98 36-104 50-96C62-88 72-80 72-72C72-64 62-62 52-62C36-60 22-66 20-82Z" fill="#fff"/>
  <path d="M50-62Q52-48 46-40Q42-50 40-61Z" fill="#cdd6ee"/>
  <path d="M26-92Q8-92 4-80Q18-76 30-82Z" fill="#cdd6ee"/>
  <circle cx="48" cy="-83" r="4.6" fill="#10264f"/><circle cx="49.6" cy="-84.6" r="1.5" fill="#fff"/>
  <path d="M66-76l4 1M58-67Q64-64 68-67" stroke="#10264f" stroke-width="2.4" fill="none"/>
  <path d="M14-68Q28-54 42-60L40-50Q24-46 10-60Z" fill="#e8402f"/><path d="M15-62L0-44L-8-52L8-66Z" fill="#c22d1f"/>
</g>`;
const FLAG = name => `<g><rect x="-3" y="-120" width="6" height="122" rx="3" fill="#10264f"/><g class="flag"><path d="M3-118H${30 + name.length * 13}l-12 19 12 19H3Z" fill="#e8402f"/><text class="nm" x="${(18 + name.length * 13) / 2 + 2}" y="-90" style="font-size:21px">${name}</text></g></g>`;
// A row of far mountains, always the same, wide enough for the whole climb.
function alps(w, base, tall, seed, rock, snow, dark) {
  let s = '', x = -200, r = seed;
  const next = () => (r = (r * 16807) % 2147483647) / 2147483647;
  while (x < w) {
    const h = tall * (.6 + next() * .5), half = h * (.75 + next() * .3), px = x + half, y = base - h;
    s += `<path d="M${px - half} ${base}L${px} ${y}L${px + half} ${base}Z" fill="${rock}"/><path d="M${px} ${y}L${px + half} ${base}H${px + half * .2}L${px - half * .08} ${y + h * .55}L${px + half * .1} ${y + h * .3}Z" fill="${dark}"/>`
      + `<path d="M${px} ${y}L${px - half * .34} ${y + h * .34}L${px - half * .16} ${y + h * .28}L${px - half * .03} ${y + h * .42}L${px + half * .12} ${y + h * .27}L${px + half * .33} ${y + h * .33}Z" fill="${snow}"/>`;
    x += half * 1.15;
  }
  return s;
}
let skies = 0; // every picture needs its own gradient id
const SKY = (w, h) => `<defs><linearGradient id="sky${++skies}" x2="0" y2="1"><stop stop-color="#1f5fc4"/><stop offset=".75" stop-color="#8fd0ff"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#sky${skies})"/>`;
const cloud = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0H120Q136-2 132-18Q124-32 106-28Q98-52 72-46Q52-62 36-38Q14-42 10-22Q-8-18 0 0Z" fill="#fff" opacity=".92"/>`;
// The climb itself. steps: [{ x, y, name, up }] in world units, y negative upwards. half is half a ledge.
function rock(steps, half, deep) {
  const a = steps[0], z = steps[steps.length - 1];
  let d = `M${a.x - half - 900} ${deep}V${a.y + 26}H${a.x - half}`, caps = '', cracks = '';
  steps.forEach((s, i) => {
    d += `V${s.y}H${s.x + half}`;
    const L = s.x - half, R = s.x + half, n = i * 37 % 11;
    caps += `<path d="M${L - 5} ${s.y - 5}H${R + 5}Q${R + 8} ${s.y + 8} ${R - 3} ${s.y + 10}Q${s.x + 22} ${s.y + 6} ${s.x + 14} ${s.y + 15 + n % 4}Q${s.x + 4} ${s.y + 8} ${s.x - 12} ${s.y + 12}Q${s.x - 24} ${s.y + 19} ${L + 8} ${s.y + 9}Q${L - 6} ${s.y + 10} ${L - 5} ${s.y - 5}Z" fill="#fff"/>`;
    cracks += `<path d="M${L} ${s.y + 74 + n * 3}l34 ${22 + n}l-16 46l-18 14ZM${s.x + 6} ${s.y + 150 - n * 2}l36 -14v64l-22 18Z" fill="#33407f"/><path d="M${s.x - 6} ${s.y + 205 + n * 4}l40 26l-30 40l-32-20Z" fill="#5667b3"/>`;
  });
  d += `V${z.y + 26}H${z.x + half + 900}V${deep}Z`;
  const meadow = (x, y, w) => `<path d="M${x} ${y}h${w}v18h${-w}z" fill="#fff"/>`;
  return `<path d="${d}" fill="#4353a0"/>${cracks}${meadow(a.x - half - 900, a.y + 20, 900)}${meadow(z.x + half, z.y + 20, 900)}${caps}`;
}
const STAR = on => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 21H2Z" fill="${on ? '#e8402f' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>${on ? '<path d="M12 3L16 10.200L13.500 12L12 10L10 12.500L8 10.200Z" fill="#fff"/>' : ''}</svg>`;
function poster(flag) {
  const names = ['C','D','E','F','G','A','B','C'], semis = [0,2,4,5,7,9,11,12];
  const steps = names.map((n, i) => ({ x: 34 + i * 62, y: 340 - semis[i] * 13.5, name: n }));
  const z = steps[7];
  return SKY(600, 380) + `<circle cx="196" cy="92" r="44" fill="#ffd23f"/>` + cloud(20, 96, .8) + cloud(300, 60, .6)
    + `<g>${alps(700, 330, 190, 11, '#7fa3e0', '#fff', '#6a8fd2')}</g>` + rock(steps, 31, 420)
    + steps.map(s => `<text class="nm" x="${s.x}" y="${s.y + 42}">${s.name}</text>`).join('')
    + `<g transform="translate(${z.x + 74} ${z.y + 24})">${flag ? FLAG(flag) : ''}</g>`
    + `<g transform="translate(${flag ? z.x - 8 : steps[5].x + 6} ${flag ? z.y - 4 : steps[5].y - 4}) scale(${flag ? 1.15 : 1.35})">${GOAT}</g>`;
}
