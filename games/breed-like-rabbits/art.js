const INK = '#2d1457', st = `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"`;
export function meadow(v, y, rnd) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#c9a7f5"/>`; for (const [f, h] of [[.12, 24], [.55, 14], [.9, 40]]) s += `<g transform="translate(${v.x + v.w * f} ${v.y + h})" fill="#e6d3ff"><ellipse rx="30" ry="9"/><ellipse cx="8" cy="-7" rx="16" ry="9"/></g>`;
  let e = `M${v.x - 4} ${v.y + v.h + 4}V${y}`; for (let x = v.x - 4; x < v.x + v.w + 30; x += 30) e += 'l8 -9l7 9l8 -7l7 7'; s += `<path d="${e}V${v.y + v.h + 4}Z" fill="#8bd46a" ${st}/><rect x="${v.x - 4}" y="${y + 14}" width="${v.w + 8}" height="${v.y + v.h - y}" fill="#8a5688" stroke="${INK}" stroke-width="2.500"/>`;
  for (let i = 0; i < 34; i++) { const x = v.x + rnd() * v.w, Y = y + 28 + rnd() * Math.max(10, v.y + v.h - y - 40); s += `<ellipse cx="${x}" cy="${Y}" rx="${4 + rnd() * 7}" ry="${3 + rnd() * 4}" fill="${i % 3 ? '#a06f9c' : '#74437a'}"/>`; } return s;
}
/* A rabbit's head at 0,0, about 34 wide. */
export const rabbit = (c, joy) => `<g ${st}><path d="M-11 -10Q-20 -44 -9 -45Q-1 -43 -2 -13ZM11 -10Q20 -44 9 -45Q1 -43 2 -13Z" fill="${c}"/><path d="M-9 -16Q-13 -37 -8 -38Q-4 -37 -5 -16ZM9 -16Q13 -37 8 -38Q4 -37 5 -16Z" fill="#ff9ed2" stroke="none"/><ellipse rx="18" ry="16" fill="${c}"/>${joy ? '<path d="M-11 -3q3 -4 6 0M5 -3q3 -4 6 0" fill="none"/>' : `<circle cx="-8" cy="-3" r="2.600" fill="${INK}" stroke="none"/><circle cx="8" cy="-3" r="2.600" fill="${INK}" stroke="none"/>`}<path d="M-3 2H3L0 5Z" fill="#ff5fa8" stroke-width="1.500"/><path d="M0 5v3M-3 8h6v5h-6Z" fill="#fff" stroke-width="1.500"/></g>`;
const FUR = ['#fff', '#d8c2a8', '#b9b4c9', '#f3c89a'];
/* An underground hutch, 88 wide and 92 high, with 0,0 in the middle. look: '', 'pick', 'goal', 'free'. */
export function hutch(n, look, joy) {
  const c = look === 'pick' ? '#ffd23f' : look === 'goal' ? '#9ff08a' : '#ffe9cf', p = 'M-43 45V-2Q-43 -46 0 -46Q43 -46 43 -2V45Z';
  if (look === 'free') return `<path d="${p}" fill="#5f3568" stroke="${INK}" stroke-width="2.500" stroke-dasharray="7 6"/>`;
  const crowd = n < 1 ? [] : n < 4 ? [[0, 0, 1]] : n < 30 ? [[-15, 0, .8], [16, 1, .8]] : [[-24, -4, .62], [24, -4, .62], [-9, 2, .68], [12, 3, .68]];
  return `<path d="${p}" fill="${c}" ${st}/><clipPath id="cave"><path d="${p}"/></clipPath><g clip-path="url(#cave)">${crowd.map(([x, y, z], i) => `<g transform="translate(${x} ${y - 2}) scale(${z})">${rabbit(FUR[(i + Math.round(Math.log2(n + 1))) % 4], joy)}</g>`).join('')}${n < 1 ? `<g transform="translate(0 -4)"><path d="M-9 6Q-14 -8 0 -10Q14 -8 9 6Z" fill="#fff" ${st}/></g><path d="M-22 2l5 -4M22 -8l-5 3M-18 -18l5 3" ${st} fill="none"/>` : ''}</g>`;
}
export const carrot = `<g ${st}><path d="M0 -16Q-10 -30 -14 -26Q-10 -18 -2 -13ZM2 -16Q2 -34 8 -32Q10 -24 4 -13ZM4 -15Q16 -26 18 -20Q14 -13 5 -12Z" fill="#5fc24f"/><path d="M-9 -12Q0 -18 10 -11Q12 8 -2 28Q-12 8 -9 -12Z" fill="#ff8a3d"/><path d="M-9 -4l6 1M9 2l-6 1M-6 11l5 0" fill="none"/></g>`;
export { INK };
