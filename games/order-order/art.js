const INK = '#3a0714', st = `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"`;
/* Wood panels behind, the judge's desk with its front edge at y. */
export function court(v, y) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#1f7a5c"/>`;
  for (let X = Math.floor(v.x / 80) * 80; X < v.x + v.w; X += 80) s += `<rect x="${X + 8}" y="${v.y - 6}" width="64" height="${y - v.y - 14}" rx="4" fill="#18684e" stroke="#13523d" stroke-width="3"/>`;
  return s + `<rect x="${v.x - 3}" y="${y}" width="${v.w + 6}" height="${v.y + v.h - y + 4}" fill="#a3492f" stroke="${INK}" stroke-width="3"/><rect x="${v.x - 3}" y="${y}" width="${v.w + 6}" height="16" fill="#c4623d" stroke="${INK}" stroke-width="3"/>`;
}
/* Judge Walrus behind the desk, which is at 0. mood: '', 'joy' or 'no'. */
export const judge = mood => `<g ${st}><path d="M-74 4Q-72 -44 -30 -50H30Q72 -44 74 4Z" fill="#3a0714"/><path d="M-14 -48L0 4L14 -48Z" fill="#fff"/><path d="M-9 -30L0 4L9 -30Z" fill="#ffc23d"/>
  <path d="M-44 -70Q-46 -124 0 -126Q46 -124 44 -70Q44 -40 0 -38Q-44 -40 -44 -70Z" fill="#b0826a"/><path d="M-40 -100Q-60 -104 -57 -88Q-66 -82 -57 -73Q-64 -62 -53 -57Q-52 -44 -41 -52Q-34 -90 -20 -104Q0 -116 20 -104Q34 -90 41 -52Q52 -44 53 -57Q64 -62 57 -73Q66 -82 57 -88Q60 -104 40 -100Q38 -122 22 -124Q16 -138 0 -132Q-16 -138 -22 -124Q-38 -122 -40 -100Z" fill="#fff"/><path d="M-51 -84q6 3 10 -1M-50 -68q6 3 10 -1M51 -84q-6 3 -10 -1M50 -68q-6 3 -10 -1M-14 -124q4 8 0 14M14 -124q-4 8 0 14" fill="none" stroke-width="1.800"/>
  ${mood === 'joy' ? '<path d="M-21 -84q6 -7 12 0M9 -84q6 -7 12 0" fill="none"/>' : `<circle cx="-15" cy="-84" r="4" fill="${INK}"/><circle cx="15" cy="-84" r="4" fill="${INK}"/>`}<path d="${mood === 'no' ? 'M-24 -98L-8 -92M24 -98L8 -92' : 'M-24 -95Q-16 -99 -8 -95M24 -95Q16 -99 8 -95'}" fill="none" stroke-width="3.500"/>
  <path d="M-15 -56L-12 -22L-5 -54ZM15 -56L12 -22L5 -54Z" fill="#fff"/><ellipse cx="-14" cy="-62" rx="16" ry="12" fill="#e2bfa6"/><ellipse cx="14" cy="-62" rx="16" ry="12" fill="#e2bfa6"/><ellipse cy="-73" rx="8" ry="5.500" fill="${INK}"/><path d="M-20 -62h.1M-13 -58h.1M-12 -66h.1M20 -62h.1M13 -58h.1M12 -66h.1" stroke-width="3.500"/></g>`;
/* The hammer, lifted by a degrees. Its block lies at 0,0. */
export const hammer = a => `<g ${st}><path d="M-24 0V-8H24V0Z" fill="#ffc23d"/><g transform="rotate(${a} 52 -6)"><path d="M52 -10L4 -19" stroke-width="10"/><path d="M52 -10L4 -19" stroke="#e08a4f" stroke-width="5"/><path d="M-16 -36L14 -30L10 -8L-20 -14Z" fill="#e08a4f"/><path d="M-19 -37L-10 -35L-14 -12L-23 -14ZM7 -32L16 -30L12 -7L3 -9Z" fill="#ffc23d"/></g></g>`;
export { INK };
