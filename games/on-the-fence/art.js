const INK = '#1b2a4e', st = `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"`;
export const S = 60;
export function meadow(v, w, h, rnd) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#8ccf4d"/>`, d = '';
  for (let i = 0; i < 90; i++) { const x = v.x + rnd() * v.w, y = v.y + rnd() * v.h; if (x > -8 && y > -8 && x < w * S + 8 && y < h * S + 8) continue; if (i % 4) d += `M${x} ${y}l-3 -8M${x} ${y}l1 -11M${x} ${y}l5 -7`; else s += `<g transform="translate(${x} ${y})" fill="${['#fff', '#ffe14d', '#ff8fb8'][i % 3]}"><circle cy="-4" r="3.500"/><circle cy="4" r="3.500"/><circle cx="-4" r="3.500"/><circle cx="4" r="3.500"/><circle r="2.500" fill="#f0a020"/></g>`; }
  return s + `<path d="${d}" stroke="#5da82e" stroke-width="2.500" stroke-linecap="round" fill="none"/>`;
}
export const tile = (x, y, on) => `<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" fill="${on ? (x + y) % 2 ? '#ffe27a' : '#ffec9c' : (x + y) % 2 ? '#a5dd66' : '#b4e57a'}"/>`;
export const pond = (x, y, joins) => `<path d="${joins}" fill="#4fb4e8"/>` + `<path d="M${x * S + 14} ${y * S + 24}q7 -6 14 0t14 0M${x * S + 20} ${y * S + 40}q6 -5 12 0t12 0" fill="none" stroke="#d3f1ff" stroke-width="3" stroke-linecap="round"/>`;
export const tree = `<g ${st}><path d="M-4 22V6H4V22Z" fill="#8a5a2b"/><path d="M0 -26C10 -28 20 -18 16 -9C26 -4 20 10 8 8C4 13 -5 13 -8 8C-21 10 -26 -4 -16 -9C-20 -19 -10 -28 0 -26Z" fill="#2f8f4e"/><g fill="#ff5a4a" stroke="none"><circle cx="-8" cy="-10" r="3"/><circle cx="6" cy="-15" r="3"/><circle cx="8" cy="0" r="3"/></g></g>`;
export const sheep = (mood) => `<g ${st}><path d="M-9 10v11M-1 11v11M8 10v11M14 9v11" fill="none"/><path d="M-13 9C-23 8 -23 -5 -14 -7C-14 -17 -2 -19 2 -14C8 -20 19 -15 18 -7C26 -4 23 9 14 9C10 14 4 14 1 11C-3 14 -9 14 -13 9Z" fill="#fff"/><path d="M-22 -10Q-14 -18 -7 -11Q-3 4 -13 6Q-23 5 -22 -10Z" fill="#ffb59e"/><path d="M-8 -11Q1 -14 1 -7Q-4 -4 -8 -7Z" fill="#ffb59e"/>${mood ? '<path d="M-20 -5q2 -3 4 0M-12 -5q2 -3 4 0" fill="none"/>' : `<g fill="${INK}" stroke="none"><circle cx="-17" cy="-5" r="2"/><circle cx="-11" cy="-5" r="2"/></g>`}<path d="M-16 1q2 2 4 0" fill="none"/></g>`;
export const wolf = `<g ${st}><path d="M14 20Q26 14 22 0Q17 8 10 10Z" fill="#6c7a99"/><path d="M-12 21Q-14 2 0 2Q14 2 12 21Z" fill="#8492b3"/><path d="M-17 -22L-13 -6M17 -22L13 -6" /><path d="M-18 -24L-7 -15H7L18 -24L16 -5Q10 4 0 11Q-10 4 -16 -5Z" fill="#8492b3"/><path d="M-9 -1Q0 -6 9 -1Q6 6 0 11Q-6 6 -9 -1Z" fill="#fff"/><circle cy="8" r="2.500" fill="${INK}"/><path d="M-11 -10l6 3M11 -10l-6 3" /><g fill="#ffd21f" stroke-width="1.500"><circle cx="-7" cy="-5" r="2.500"/><circle cx="7" cy="-5" r="2.500"/></g></g>`;
/* One piece of fence: side 0 top, 1 right, 2 bottom, 3 left. */
export function fence(x, y, side, lift = 0) {
  const [a, b] = [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[0, 1], [1, 1]], [[0, 0], [0, 1]]][side].map(p => [(x + p[0]) * S, (y + p[1]) * S]), d = `M${a}L${b}`, up = side % 2 ? 0 : -7;
  const post = ([X, Y]) => `M${X} ${Y + 6}V${Y - 13 - lift}`;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], all = [a, mid, b].map(post).join(''), rail = `M${a[0]} ${a[1] + up}L${b[0]} ${b[1] + up}M${a[0]} ${a[1] + (side % 2 ? -7 : 1)}L${b[0]} ${b[1] + (side % 2 ? -7 : 1)}`;
  return [`<path d="${rail}${all}" stroke="${INK}" stroke-width="9" stroke-linecap="round" fill="none"/>`, `<path d="${rail}" stroke="#ffb27d" stroke-width="4.500" stroke-linecap="round" fill="none"/><path d="${all}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`];
}
