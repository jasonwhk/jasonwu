const INK = '#063b42', st = `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"`;
/* A tiled bar with a counter; y is the counter's top. */
export function bar(v, y) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#ffc2a8"/>`, d = '';
  for (let Y = y, r = 0; Y > v.y - 30; Y -= 26, r++) for (let X = Math.floor(v.x / 52) * 52 - (r % 2) * 26; X < v.x + v.w; X += 52) d += `M${X} ${Y}q26 -30 52 0`;
  return s + `<path d="${d}" fill="none" stroke="#ffd9c7" stroke-width="4"/><rect x="${v.x - 3}" y="${y}" width="${v.w + 6}" height="${v.y + v.h - y + 3}" fill="#0b7d85" stroke="${INK}" stroke-width="3"/><rect x="${v.x - 3}" y="${y}" width="${v.w + 6}" height="14" fill="#ffe9b8" stroke="${INK}" stroke-width="3"/>`;
}
/* A jug standing on 0,0. h: height for full, n: litres now, cap: litres it holds. */
export function jug(cap, n, u, on, w = 62) {
  const H = cap * u, a = w / 2, y = -n * u; let marks = ''; for (let i = 1; i < cap; i++) marks += `M${-a} ${-i * u}h${i % 5 ? 7 : 13}`;
  return `<path d="M${a} ${-H * .82}Q${a + 21} ${-H * .82} ${a + 19} ${-H * .5}Q${a + 17} ${-H * .24} ${a} ${-H * .24}" fill="none" stroke="${INK}" stroke-width="10"/><path d="M${a} ${-H * .82}Q${a + 21} ${-H * .82} ${a + 19} ${-H * .5}Q${a + 17} ${-H * .24} ${a} ${-H * .24}" fill="none" stroke="${on ? '#ffd23f' : '#fff'}" stroke-width="5"/>
  <path d="M${-a} ${-H - 12}V0H${a}V${-H - 12}" fill="#fff" fill-opacity=".62"/>${n > .02 ? `<path d="M${-a} ${y}q${a / 2} -5 ${a} 0t${a} 0V0H${-a}Z" fill="#27b8d8"/><path d="M${-a} ${y}q${a / 2} -5 ${a} 0t${a} 0" fill="none" stroke="#d6f7ff" stroke-width="3"/>` : ''}
  <path d="${marks}" stroke="${INK}" stroke-width="2"/><path d="M${-a - 5} ${-H - 15}L${-a} ${-H - 6}V0H${a}V${-H - 12}" fill="none" stroke="${on ? '#e0425a' : INK}" stroke-width="${on ? 5 : 3.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
export const faucet = on => `<g ${st}><path d="M-34 -8H8Q22 -8 22 8V16H8V10Q8 6 4 6H-34Z" fill="${on ? '#ffd23f' : '#dfe8ee'}"/><path d="M-12 -8V-20M-24 -24H0V-18H-24Z" fill="#ff6f61"/><path d="M15 22q-6 9 0 12q6 -3 0 -12Z" fill="#27b8d8"/></g>`;
export const drain = `<g ${st}><path d="M-34 -4H34Q32 26 12 26H-12Q-32 26 -34 -4Z" fill="#fff"/><ellipse cy="-4" rx="34" ry="8" fill="#dfe8ee"/><ellipse cy="-3" rx="9" ry="3" fill="${INK}"/><path d="M0 -30V-15M-6 -21L0 -14L6 -21" fill="none" stroke-width="3.500"/></g>`;
/* A fish in a bowl, looking left or right, 74 wide. */
export const fish = (c, joy, flip) => `<g ${st}><path d="M-27 -26Q-42 -14 -38 6Q-34 24 -20 26H20Q34 24 38 6Q42 -14 27 -26Z" fill="#c9f3ff"/><path d="M-36 -8Q-18 -13 0 -8T36 -8Q41 22 20 26H-20Q-41 22 -36 -8Z" fill="#7fdcf0" stroke="none"/><g transform="${flip ? 'scale(-1 1)' : ''}"><path d="M14 6L30 -5Q26 6 30 17Z" fill="${c}"/><path d="M-22 6Q-14 -11 4 -9Q17 -6 18 6Q16 19 2 20Q-14 20 -22 6Z" fill="${c}"/><path d="M-2 -9Q4 -19 11 -8M0 5q6 5 9 0" fill="none"/>${joy ? '<path d="M-14 1q3 -4 6 0" fill="none"/>' : `<circle cx="-10" cy="1" r="4.500" fill="#fff"/><circle cx="-11" cy="1" r="2" fill="${INK}" stroke="none"/>`}<path d="${joy ? 'M-19 8q5 6 9 1' : 'M-20 10q3 -2 5 1'}" fill="none"/></g><path d="M-27 -26Q-42 -14 -38 6Q-34 24 -20 26H20Q34 24 38 6Q42 -14 27 -26Z" fill="none"/><ellipse cy="-26" rx="27" ry="5" fill="#fff" fill-opacity=".7"/></g>`;
