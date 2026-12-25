const INK = '#123a63', st = `stroke="${INK}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"`;
/* Pond above the bank, which begins at y. */
export function pond(v, y, rnd) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#58c4e8"/>`, d = '';
  for (let i = 0; i < 46; i++) d += `M${v.x + rnd() * v.w} ${v.y + rnd() * (y - v.y)}q7 -5 14 0t14 0`; s += `<path d="${d}" stroke="#8fdcf3" stroke-width="3.500" fill="none" stroke-linecap="round"/>`;
  for (const [x, Y, z] of [[v.x + 26, v.y + 16, .9], [v.x + v.w - 34, y - 20, 1.1], [v.x + v.w * .66, v.y + 12, .7]]) s += `<g transform="translate(${x} ${Y}) scale(${z})" ${st}><path d="M0 0L23 -5A24 11 0 1 0 21 6Z" fill="#6cc04a"/><path d="M-6 -4q-3 -9 2 -12q3 4 2 9q5 -6 9 -4q-1 6 -7 9Z" fill="#ff9ac1"/></g>`;
  let e = `M${v.x - 5} ${v.y + v.h + 5}V${y}`; for (let x = v.x - 5; x < v.x + v.w + 40; x += 40) e += 'q20 -14 40 0'; s += `<path d="${e}V${v.y + v.h + 5}Z" fill="#a4d65e" stroke="${INK}" stroke-width="2.600"/>`;
  let g = ''; for (let i = 0; i < 30; i++) { const x = v.x + rnd() * v.w, Y = y + 14 + rnd() * Math.max(10, v.y + v.h - y - 14); g += `M${x} ${Y}l-3 -8M${x} ${Y}l2 -10M${x} ${Y}l6 -6`; } return s + `<path d="${g}" stroke="#74b03a" stroke-width="2.500" fill="none" stroke-linecap="round"/>`;
}
/* A duck swimming to the right; the number goes on its wing at 0,0. mood: '', 'joy', 'no'. */
export const duck = (c, mood) => `<g ${st}><path d="M-42 19Q0 31 42 19" stroke="#e4f8ff" stroke-width="5" fill="none"/><path d="M-46 -10Q-34 -9 -30 -16Q-14 -23 6 -20Q8 -26 7 -34Q8 -53 25 -53Q42 -52 42 -36Q41 -26 35 -20Q44 -6 36 8Q28 21 0 21Q-32 21 -40 6Q-43 -2 -46 -10Z" fill="${c}"/><path d="M40 -39Q56 -39 56 -33Q50 -27 39 -29Z" fill="#ff8a1f"/>${mood === 'joy' ? '<path d="M24 -39q4 -5 8 0" fill="none"/>' : `<circle cx="29" cy="-40" r="3" fill="${INK}" stroke="none"/>`}${mood === 'no' ? '<path d="M23 -48l10 3" fill="none"/>' : ''}<path d="M16 -53q2 -9 9 -8M21 -54q5 -7 11 -3" fill="none"/></g>`;
export const egg = c => `<path d="M0 -31C15 -31 25 -11 25 4C25 20 14 27 0 27C-14 27 -25 20 -25 4C-25 -11 -15 -31 0 -31Z" fill="${c}" ${st}/><path d="M-13 -9q3 -9 8 -12" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`;
export const nest = (x, y, w) => { let d = ''; for (let i = 0; i < 15; i++) { const a = x - w / 2 + i / 14 * w; d += `M${a - 14} ${y + (i % 3) * 4}L${a + 16} ${y + 9 - (i % 2) * 11}`; } return `<path d="${d}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${d}" stroke="#d99b4a" stroke-width="3.500" stroke-linecap="round"/>`; };
export { INK };
