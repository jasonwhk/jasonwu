/* Everything is drawn in squares of 100. */
export const PAINT = ['#f4b41a', '#ef6a8b', '#2f6fc4', '#ef7d2d', '#6b4fb3', '#3f9b4f', '#c8385a', '#1f8fb5'];
export const fish = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-40 -13L-24 0L-40 13Z" fill="#7e9fb0"/><path d="M-29 0C-14 -21 22 -20 41 0C22 20 -14 21 -29 0Z" fill="#cfe0e6"/><path d="M-29 0C-14 -21 22 -20 41 0C20 -8 -8 -8 -29 0Z" fill="#5f8296"/><circle cx="29" cy="-1" r="4.6" fill="#fff"/><circle cx="30" cy="-1" r="2.6" fill="#0c3240"/><path d="M19 -9Q14 0 19 9M8 5h.1M-2 5h.1M-12 4h.1" stroke="#3f6272" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;

const COATS = [['#f08a2c', '#c9601a'], ['#4b5266', '#2e3344'], ['#fffaf0', '#d9c9a8'], ['#9aa3ad', '#6d7781'], ['#8a5a3c', '#633d26']];
export function cat(x, y, i, tag, happy) {
  const [coat, dark] = COATS[i % COATS.length], small = String(tag).length > 2, big = /[²³⁴]/.test(tag);
  const eyes = happy ? `<path d="M-19 -9q6 -8 12 0M7 -9q6 -8 12 0" stroke="#0c1a24" stroke-width="4" fill="none" stroke-linecap="round"/>` : `<ellipse cx="-13" cy="-9" rx="7" ry="8" fill="#ffe45c"/><ellipse cx="13" cy="-9" rx="7" ry="8" fill="#ffe45c"/><ellipse cx="-12" cy="-8" rx="3" ry="6" fill="#0c1a24"/><ellipse cx="14" cy="-8" rx="3" ry="6" fill="#0c1a24"/>`;
  return `<g transform="translate(${x} ${y})"><path d="M-33 -4L-34 -43L-14 -31Q0 -35 14 -31L34 -43L33 -4Q33 22 0 22T-33 -4Z" fill="${coat}"/><path d="M-28 -33L-28 -22L-20 -28ZM28 -33L28 -22L20 -28Z" fill="#f6a5a5"/>
    <path d="M0 -32v9M-9 -31v6M9 -31v6" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>${eyes}<path d="M-4 1h8l-4 5Z" fill="#e2566d"/><path d="M-7 10q7 5 7 -3q0 8 7 3" stroke="#0c1a24" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <rect x="${small ? -40 : -27}" y="11" width="${small ? 80 : 54}" height="35" rx="7" fill="#fff" stroke="#0c3240" stroke-width="4"/><text y="38" text-anchor="middle" font-size="${small ? 27 : big ? 37 : 31}" fill="#0c3240">${tag}</text></g>`;
}
/* A tin: open and grey while it is wrong, painted when it is right. */
export function tin(r, right, paint, cats) {
  const X = r.x * 100, Y = r.y * 100, W = r.w * 100, H = r.h * 100, up = r.w >= r.h; let s = '';
  s += `<rect x="${X + 5}" y="${Y + 9}" width="${W - 10}" height="${H - 10}" rx="24" fill="#0c324055"/><rect x="${X + 4}" y="${Y + 4}" width="${W - 8}" height="${H - 10}" rx="24" fill="${right ? '#ffe08a' : '#b9c4c8'}"/><rect x="${X + 11}" y="${Y + 11}" width="${W - 22}" height="${H - 24}" rx="17" fill="${right ? paint : '#87979e'}"/>`;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) s += cats.some(c => c.x === r.x + x && c.y === r.y + y) ? fish(X + x * 100 + 50, Y + y * 100 + 58, 0) : fish(X + x * 100 + 50, Y + y * 100 + 49, up ? ((x + y) % 2 ? 90 : -90) : ((x + y) % 2 ? 0 : 180));
  return s;
}
/* The sea around the table, in the scales of an old tin label. */
export function sea(v, rnd) {
  let s = `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#18a5a7"/>`; const u = 80, y0 = Math.floor(v.y / u) * u;
  for (let y = y0; y < v.y + v.h + u; y += u / 2) { const odd = Math.round((y - y0) / (u / 2)) % 2; for (let x = Math.floor(v.x / u) * u - (odd ? u / 2 : 0); x < v.x + v.w + u; x += u) { const c = ['#18a5a7', '#149699', '#22b1b0'][rnd() * 3 | 0]; s += `<circle cx="${x + u / 2}" cy="${y + u / 2}" r="${u / 2}" fill="${c}" stroke="#7fdcd3" stroke-width="4"/>`; } }
  return s;
}
