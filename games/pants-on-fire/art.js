const INK = '#14213d', st = `stroke="${INK}" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"`;
/* Comic sunburst with dots. */
export function sky(v) {
  const cx = v.x + v.w / 2, cy = v.y + v.h / 2, r = Math.hypot(v.w, v.h); let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#7fd6f7"/>`;
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = a + .2244; s += `<path d="M${cx} ${cy}L${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}L${cx + Math.cos(b) * r} ${cy + Math.sin(b) * r}Z" fill="#a5e4fb"/>`; }
  return s + `<defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="6" cy="6" r="2.600" fill="#3fb4e4"/></pattern><linearGradient id="fade" x2="0" y2="1"><stop offset=".55" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="low"><rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="url(#fade)"/></mask></defs><rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="url(#dots)" mask="url(#low)"/>`;
}
const eyes = (x, y, d, sly, r = 3) => sly ? `<path d="M${x - d - 3} ${y}q3 -4 6 0M${x + d - 3} ${y}q3 -4 6 0" fill="none"/>` : `<g stroke="none" fill="${INK}"><circle cx="${x - d}" cy="${y}" r="${r}"/><circle cx="${x + d}" cy="${y}" r="${r}"/><g fill="#fff"><circle cx="${x - d + 1}" cy="${y - 1}" r="1"/><circle cx="${x + d + 1}" cy="${y - 1}" r="1"/></g></g>`;
const mouth = (x, y, ow) => ow ? `<ellipse cx="${x}" cy="${y + 1}" rx="3.500" ry="4.500" fill="#7a1230"/>` : `<path d="M${x - 4} ${y}q4 4 8 0" fill="none"/>`;
/* Heads and chests. The waist is at y = 8, the feet at y = 34. */
const TOP = {
  O: (ow, j) => `<path d="M-15 10Q-17 -8 0 -9Q17 -8 15 10Z" fill="#3b3550"/><path d="M-14 -2q-9 3 -8 11q7 0 10 -5M14 -2q9 3 8 11q-7 0 -10 -5" fill="#fff"/><path d="M-3.500 -6V-22h7V-6" fill="#ffb3a0"/><path d="M-5 -39l-3 -6M0 -40v-7M5 -39l3 -6"/><ellipse cy="-28" rx="12" ry="11" fill="#ffc9b8"/>${eyes(0, -31, 6, j, 3.6)}<path d="M-7 -25Q0 -29 7 -25Q${ow ? '5 -13 0 -13Q-5 -13' : '4 -18 0 -18Q-4 -18'} -7 -25Z" fill="#ff9d2e"/>`,
  B: (ow, j) => `<path d="M-18 10Q-19 -8 0 -9Q19 -8 18 10Z" fill="#9a5b2c"/><ellipse cy="4" rx="9" ry="8" fill="#e0b080" stroke="none"/><circle cx="-13" cy="-33" r="6" fill="#9a5b2c"/><circle cx="13" cy="-33" r="6" fill="#9a5b2c"/><ellipse cy="-22" rx="18" ry="15.500" fill="#b06c36"/>${eyes(0, -26, 7, j)}<ellipse cy="-16" rx="9" ry="7" fill="#efcb9c"/><ellipse cy="-20" rx="3.500" ry="2.500" fill="${INK}"/>${mouth(0, -15, ow)}`,
  P: (ow, j) => `<path d="M-17 10Q-18 -8 0 -9Q18 -8 17 10Z" fill="#ff9dbd"/><path d="M-15 -28l-3 -12 11 5M15 -28l3 -12 -11 5" fill="#ff7fa9"/><ellipse cy="-21" rx="18" ry="15.500" fill="#ffb1cb"/>${eyes(0, -26, 8, j)}<ellipse cy="-19" rx="7.500" ry="5.500" fill="#ff7fa9"/><path d="M-2.500 -20v2M2.500 -20v2"/>${mouth(0, -11, ow)}`,
  T: (ow, j) => `<path d="M-17 10Q-19 -10 0 -10Q19 -10 17 10Z" fill="#7a5aa6"/><path d="M-7 -2l3 3 3 -3M1 -2l3 3 3 -3M-3 4l3 3 3 -3" fill="none"/><path d="M-17 -39Q-10 -36 0 -36Q10 -36 17 -39Q21 -6 0 -6Q-21 -6 -17 -39Z" fill="#8f6cc0"/><circle cx="-8" cy="-24" r="8" fill="#fff"/><circle cx="8" cy="-24" r="8" fill="#fff"/>${eyes(0, -24, 8, j, 4)}<path d="M-4 -17h8l-4 ${ow ? 10 : 7}Z" fill="#ffb52e"/>`,
  Z: (ow, j) => `<path d="M-16 10Q-17 -8 0 -9Q17 -8 16 10Z" fill="#fff"/><path d="M-15 2q6 3 9 0M15 2q-6 3 -9 0M-13 -4q5 3 8 1M13 -4q-5 3 -8 1"/><path d="M-11 -34l-4 -11 9 6M11 -34l4 -11 -9 6" fill="#fff"/><path d="M-13 -30Q-13 -40 0 -40Q13 -40 13 -30L10 -14Q8 -7 0 -7Q-8 -7 -10 -14Z" fill="#fff"/><path d="M-4 -40L0 -28L4 -40Z" fill="${INK}"/><path d="M-13 -30l5 2M13 -30l-5 2M-11 -21l4 0M11 -21l-4 0"/>${eyes(0, -25, 7, j)}<path d="M-9.500 -16Q0 -20 9.500 -16Q8 -7 0 -7Q-8 -7 -9.500 -16Z" fill="#6d7791"/>${mouth(0, -13, ow)}`,
};
const LEGS = 'M-18 7H18L20 31H4L0 17L-4 31H-20Z';
const CUT = {
  O: ['#ffd21f', '<path d="M-22 13H22M-22 21H22M-22 29H22" stroke="#ff7a1a" stroke-width="4"/>'],
  B: ['#2e6be6', '<g fill="#fff"><circle cx="-13" cy="14" r="2.500"/><circle cx="-4" cy="12" r="2.500"/><circle cx="6" cy="14" r="2.500"/><circle cx="14" cy="21" r="2.500"/><circle cx="-10" cy="23" r="2.500"/><circle cx="9" cy="28" r="2.500"/><circle cx="-16" cy="30" r="2.500"/></g>'],
  P: ['#19b37d', '<path d="M-14 7V32M-7 7V32M7 7V32M14 7V32M-22 14H22M-22 23H22" stroke="#0b7a53" stroke-width="2.500"/>'],
  T: ['#ff5fa2', '<path d="M-24 14l5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5M-24 24l5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5" fill="none" stroke="#fff" stroke-width="3"/>'],
  Z: ['#ff7a1a', '<path d="M-15 7V32M-8 7V32M8 7V32M15 7V32" stroke="#fff" stroke-width="3"/>'],
};
const flame = (x, y, z, f) => `<g transform="translate(${x} ${y}) scale(${z} ${z * f})"><path d="M-9 2Q-14 -9 -6 -17Q-5 -11 -2 -10Q-4 -21 5 -28Q4 -18 9 -13Q14 -4 8 2Z" fill="#ff6a1a" stroke="${INK}" stroke-width="2"/><path d="M-4 1Q-6 -6 0 -12Q6 -6 4 1Z" fill="#ffe14d"/></g>`;
/* mood: '' | 'joy' | 'fire'; f makes the flames flicker. */
export function animal(x, mood, f = 1) {
  const fire = mood === 'fire', [c, print] = CUT[x];
  return (fire ? flame(-17, 22, .9, f) + flame(17, 22, .9, 2 - f) + flame(0, 6, .8, f) : '') + `<g ${st} fill="none"><path d="M-12 31v3h-7M12 31v3h7" stroke-width="4"/>${TOP[x](fire, mood === 'joy')}<clipPath id="leg${x}"><path d="${LEGS}"/></clipPath><path d="${LEGS}" fill="${c}"/><g clip-path="url(#leg${x})" stroke="none">${print}</g><path d="${LEGS}"/><path d="M-18 7H18v4H-18Z" fill="${INK}"/></g>` + (fire ? flame(-9, 35, .62, 2 - f) + flame(10, 35, .7, f) : '');
}
