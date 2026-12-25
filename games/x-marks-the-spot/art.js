const INK = '#2b1a0e', st = `stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"`;
/* The island as a hand drawn sheet, with waves around it. */
export function chart(v, w, h, rnd) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#2b9c9a"/>`, d = '', e = '';
  for (let i = 0; i < 70; i++) d += `M${v.x + rnd() * v.w} ${v.y + rnd() * v.h}q5 -5 10 0t10 0`;
  const pts = []; for (let i = 0; i < 40; i++) { const t = i / 40 * 6.2832, c = Math.cos(t), q = Math.sin(t), r = 1 / (Math.abs(c) ** 5 + Math.abs(q) ** 5) ** .2, j = 1 + (rnd() - .5) * .035; pts.push([w / 2 + c * r * w * .492 * j, h / 2 + q * r * h * .492 * j]); }
  const path = 'M' + pts.map(p => p.map(n => n.toFixed(1))).join('L') + 'Z'; for (let i = 0; i < 60; i++) e += `M${20 + rnd() * (w - 40)} ${20 + rnd() * (h - 40)}h.1`;
  return s + `<path d="${d}" stroke="#7fd0c4" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="${path}" fill="#7fd0c4" stroke="#7fd0c4" stroke-width="14" stroke-linejoin="round"/><path d="${path}" fill="#f4d795" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="${e}" stroke="#d9b264" stroke-width="4" stroke-linecap="round"/>`;
}
/* Everything stands on 0,0, which is its place on the map. */
export const THINGS = {
  palm: `<path d="M-3 0Q0 -14 4 -24" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-3 0Q0 -14 4 -24" stroke="#a5672f" stroke-width="4" fill="none" stroke-linecap="round"/><g ${st} fill="#3fa34d"><path d="M4 -25Q-8 -38 -16 -24Q-6 -28 4 -25ZM4 -25Q14 -40 23 -26Q13 -29 4 -25ZM4 -25Q-9 -27 -10 -13Q-4 -21 4 -25ZM4 -25Q19 -25 18 -12Q12 -21 4 -25Z"/></g>`,
  skull: `<g ${st} fill="#fff"><path d="M-12 -4L12 4M-12 4L12 -4" stroke-width="6"/><path d="M-12 -4L12 4M-12 4L12 -4" stroke="#fff" stroke-width="2.500"/><path d="M-6 -3V-8Q-13 -12 -11 -20Q-8 -28 0 -28Q8 -28 11 -20Q13 -12 6 -8V-3Z"/><circle cx="-4.500" cy="-17" r="3" fill="${INK}"/><circle cx="4.500" cy="-17" r="3" fill="${INK}"/><path d="M-2 -4v-3M2 -4v-3M0 -12v1"/></g>`,
  hut: `<g ${st}><path d="M-11 0V-13H11V0Z" fill="#c98a4b"/><path d="M-4 0V-9H4V0Z" fill="${INK}"/><path d="M-16 -11L0 -28L16 -11Q8 -14 0 -11Q-8 -8 -16 -11Z" fill="#ffd36b"/><path d="M-6 -20l-2 6M0 -26v9M6 -20l2 6" fill="none"/></g>`,
  boat: `<g ${st}><path d="M0 -6V-30"/><path d="M2 -29Q17 -20 14 -9H2Z" fill="#fff"/><path d="M-2 -26Q-12 -17 -11 -9H-2Z" fill="#e8412f"/><path d="M-16 -6H16Q12 3 8 3H-9Q-14 1 -16 -6Z" fill="#8a4a24"/></g>`,
  rock: `<g ${st}><path d="M-17 1L-6 -20H6L17 1Z" fill="#8c7a86"/><path d="M-6 -20Q0 -16 6 -20L9 -14Q5 -7 2 -13Q-1 -4 -4 -13Q-7 -9 -9 -14Z" fill="#ff7a3d"/><path d="M-2 -23q-5 -4 0 -8q4 -4 0 -8" fill="none" stroke-width="3"/></g>`,
};
/* The parrot flies above the spot, its shovel points at 0,0. */
export const parrot = (joy) => `<g ${st}><path d="M0 -2L10 -18" stroke-width="5"/><path d="M0 -2L10 -18" stroke="#a5672f" stroke-width="2"/><path d="M0 0L-3 -7L5 -4Z" fill="#cfd6e6"/><path d="M26 -20L35 -2L28 -5L24 3L18 -16Z" fill="#2f7de0"/><path d="M8 -28Q4 -42 16 -46Q30 -46 30 -30Q30 -15 20 -14Q10 -15 8 -28Z" fill="#e8412f"/><path d="M28 -34Q42 -44 46 -32Q40 -20 28 -22Z" fill="#ffd21f"/><path d="M8 -36Q-3 -36 0 -26Q4 -29 9 -29Z" fill="#ffd21f"/><circle cx="14" cy="-36" r="5" fill="#fff"/>${joy ? '<path d="M11 -36q3 -4 6 0" fill="none"/>' : `<circle cx="13" cy="-36" r="2.200" fill="${INK}" stroke="none"/>`}<path d="M6 -43Q16 -52 29 -43L31 -46Q17 -58 4 -46Z" fill="#17181d"/><circle cx="17" cy="-49" r="2" fill="#fff" stroke="none"/></g>`;
export const chest = `<g ${st}><path d="M-19 -7Q-19 -27 0 -27Q19 -27 19 -7L15 -12H-15Z" fill="#a5562a"/><path d="M-14 -9Q-8 -20 -2 -12Q4 -21 14 -9Z" fill="#ffd21f"/><path d="M-19 -9H19V9H-19Z" fill="#c0703a"/><path d="M-4 -9H4V0H-4ZM-13 -9V9M13 -9V9" fill="#ffd21f"/></g>`;
export const cross = `<path d="M-8 -8L8 8M8 -8L-8 8" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M-8 -8L8 8M8 -8L-8 8" stroke="#e8412f" stroke-width="5" stroke-linecap="round"/>`;
export const hole = `<ellipse rx="10" ry="6" fill="#7a4d1f" stroke="${INK}" stroke-width="2"/>`;
