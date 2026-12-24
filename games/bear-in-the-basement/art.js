'use strict';
// Pictures. The house is drawn around x = 0 with the street at y = 0: mice above, bear below.
const MICE = [['#f3b8a5','#2f8f9d'], ['#c9b7a6','#ffd23f'], ['#a8b4c4','#e8605a']];
const mouse = (x, i, sing) => { const [fur, shirt] = MICE[i]; return `<g transform="translate(${x} -34)"><g class="mouse">
  <path d="M18-6Q40 0 38-22T50-38" fill="none" stroke="${fur}" stroke-width="4" stroke-linecap="round"/>
  <circle cx="-19" cy="-72" r="15" fill="${fur}"/><circle cx="19" cy="-72" r="15" fill="${fur}"/><circle cx="-19" cy="-71" r="9" fill="#ff9d9d"/><circle cx="19" cy="-71" r="9" fill="#ff9d9d"/>
  <path d="M-20 2C-22-22-16-36 0-36C16-36 22-22 20 2Z" fill="${shirt}"/><path d="M8-34C18-30 22-18 20 2H8Q14-16 8-34Z" fill="#3a1420" opacity=".16"/>
  <path d="M-24-48C-24-66-14-72 0-72C14-72 24-66 24-48C24-34 12-28 0-28C-12-28-24-34-24-48Z" fill="${fur}"/>
  <circle cx="-9" cy="-53" r="3.600" fill="#3a1420"/><circle cx="9" cy="-53" r="3.600" fill="#3a1420"/><circle cx="0" cy="-46" r="3.500" fill="#e8605a"/>
  <ellipse cx="0" cy="-37" rx="${sing ? 6 : 5}" ry="${sing ? 6 : 1.500}" fill="#3a1420"/>
  <path d="M-14-44l-14-3M-14-41l-13 3M14-44l14-3M14-41l13 3" stroke="#3a1420" stroke-width="1.400" stroke-linecap="round"/>
</g></g>`; };
const BEAR = `<g stroke-linecap="round" stroke-linejoin="round">
  <path d="M-46 0C-60-40-48-86-8-90C34-90 50-44 44 0Z" fill="#9a5a34"/><path d="M14-86C42-74 50-36 44 0H20C32-30 32-62 14-86Z" fill="#7a4326"/>
  <ellipse cx="-34" cy="-3" rx="22" ry="10" fill="#7a4326"/><ellipse cx="30" cy="-3" rx="22" ry="10" fill="#6a3820"/>
  <g class="head"><circle cx="-33" cy="-142" r="14" fill="#9a5a34"/><circle cx="25" cy="-142" r="14" fill="#7a4326"/><circle cx="-33" cy="-141" r="7" fill="#e0a274"/><circle cx="25" cy="-141" r="7" fill="#c98a5e"/>
    <path d="M-44-112C-44-138-26-150-4-150C20-150 36-138 36-112C36-90 18-80-4-80C-26-80-44-90-44-112Z" fill="#9a5a34"/>
    <ellipse cx="-6" cy="-98" rx="20" ry="15" fill="#f0c79a"/><path d="M-14-106h16q-2 9-8 9t-8-9z" fill="#2a0f18"/><path d="M-6-97v5M-15-91q9 7 18 0" stroke="#2a0f18" stroke-width="2.500" fill="none"/>
    <path d="M-30-120q6-6 12 0M8-120q6-6 12 0" stroke="#2a0f18" stroke-width="4" fill="none"/>
    <path d="M-48-134C-46-164 34-168 38-136Q-4-148-48-134Z" fill="#c9402f"/><path d="M-50-133Q-4-150 40-135L41-129Q-4-143-50-127Z" fill="#8f2318"/><circle cx="-5" cy="-159" r="5" fill="#8f2318"/></g>
  <path d="M-22-74Q-6-64 14-74L10-66Q-4-58-18-66Z" fill="#ffd23f"/>
  <g transform="translate(34 0)"><path d="M-4-128h9v70h-9z" fill="#4d2418"/><path d="M-4-128q-8-14 6-18q12 4 3 18z" fill="#4d2418"/><path d="M-11-138h7M5-134h8" stroke="#ffd23f" stroke-width="4"/>
    <path d="M0-82C18-82 24-70 20-58C17-50 20-46 26-38C36-22 24-2 0-2C-24-2-36-22-26-38C-20-46-17-50-20-58C-24-70-18-82 0-82Z" fill="#e88a2e"/><path d="M0-82C18-82 24-70 20-58C17-50 20-46 26-38C36-22 24-2 0-2C22-16 14-40 8-50C2-62 10-74 0-82Z" fill="#c2661c"/>
    <path d="M-11-44q-6 8 0 16M11-44q6 8 0 16" stroke="#4d2418" stroke-width="3" fill="none"/><path d="M-8-26h16v5h-16z" fill="#4d2418"/><path d="M-3-126V-14M0-126V-14M3-126V-14" stroke="#fff0d0" stroke-width="1"/></g>
  <path d="M-34-72Q-52-46-20-42L14-46" stroke="#9a5a34" stroke-width="17" fill="none"/><path d="M30-72Q50-88 38-104" stroke="#7a4326" stroke-width="16" fill="none"/>
  <g class="bow"><path d="M-8-44L78-52" stroke="#4d2418" stroke-width="4"/><path d="M-6-40L78-49" stroke="#fff" stroke-width="2"/></g><circle cx="14" cy="-45" r="10" fill="#9a5a34"/>
</g>`;
const chip = (x, y, text, bg = '#fff', w = 40) => `<g><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="10" fill="${bg}"/><text class="nm" x="${x}" y="${y + 8}">${text}</text></g>`;
// mice: names under the three mice, bear: name in the basement, chord: what the sign over the door says
function house({ mice = ['?','?','?'], bear = '?', chord = '', sing = false, glad = false }) {
  return `<g>
  <path d="M-196-172L-150-232H150L196-172Z" fill="#7d2a3c"/><path d="M-150-232H150L156-224H-156Z" fill="#a2405a"/>${[-120,-60,0,60,120].map(x => `<path d="M${x - 18}-180q18 14 36 0v-14h-36z" fill="#a2405a"/>`).join('')}
  <path d="M96-262h34v44h-34z" fill="#8f2318"/><path d="M91-268h44v12h-44z" fill="#5c1420"/>
  <path d="M-184-176H184V150H-184Z" fill="#8f2318"/>
  <path d="M-170-166H170V-14H-170Z" fill="#ffd9a0"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${-170 + i * 29}-166h13v152h-13z" fill="#ffcb80"/>`).join('')}
  <path d="M-152-150h54v58h-54z" fill="#fff"/><path d="M-147-145h44v48h-44z" fill="#4aa3c7"/><path d="M-125-145v48M-147-121h44" stroke="#fff" stroke-width="4"/>
  <rect x="104" y="-150" width="50" height="44" fill="#7a4326"/><rect x="109" y="-145" width="40" height="34" fill="#ffe3b8"/><path d="M118-118q11-22 22 0z" fill="#e8605a"/><circle cx="129" cy="-133" r="5" fill="#e8605a"/>
  <path d="M-170-22H170V-8H-170Z" fill="#7a4326"/>
  <path d="M-112-40H112V-14H-112Z" fill="#2f8f9d"/><path d="M-118-46H118V-36H-118Z" fill="#46b0bd"/>
  <g class="mice">${[-70, 0, 70].map((x, i) => mouse(x, i, sing)).join('')}</g>
  ${mice.map((m, i) => chip(-70 + i * 70, -16, m)).join('')}
  <path d="M-170-2H170V138H-170Z" fill="#33203f"/>${[0,1,2,3,4,5,6,7,8,9,10,11].map(i => `<path d="M${-160 + (i * 97 % 310)} ${10 + (i * 53 % 100)}h26v10h-26z" fill="#443052"/>`).join('')}
  <path d="M0-2V8" stroke="#000" stroke-width="3"/><path d="M-14 14Q0-4 14 14Z" fill="#ffd23f"/><path d="M-14 14H14L92 138H-92Z" fill="#ffd23f" opacity="${glad ? .42 : .2}"/>
  <path d="M112 70q28-8 48 0v62q-24 8-48 0z" fill="#9a5a34"/><path d="M110 82h52M110 118h52" stroke="#3a1420" stroke-width="5"/><path d="M-160 46h52v7h-52zM-160 94h52v7h-52z" fill="#7a4326"/><path d="M-154 22h12v24h-12zM-136 28h10v18h-10z" fill="#e8605a"/><path d="M-120 24h10v22h-10zM-146 72h12v22h-12z" fill="#46b0bd"/><path d="M-128 76h14v18h-14z" fill="#ffd23f"/>
  <path d="M-170 134H170V150H-170Z" fill="#5c1420"/>
  <g transform="translate(-8 136) scale(.84)">${BEAR}</g>
  ${chip(-74, 116, bear, glad ? '#ffd23f' : '#fff', Math.max(40, bear.length * 15 + 12))}
  ${chord ? `<g transform="translate(0 -198)">${chip(0, 0, chord, '#ffd23f', Math.max(60, chord.length * 14 + 26))}</g>` : ''}
</g>`;
}
function ground(W, H, y, k) { // sky, street and what lies under it, left and right of the house
  const tree = (x, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0V-60H7V0Z" fill="#7a4326"/><circle cx="0" cy="-92" r="46" fill="#3f9a5f"/><path d="M12-136A46 46 0 0 1-14-48Q40-70 12-136Z" fill="#2f7c4a"/><circle cx="-16" cy="-100" r="6" fill="#e8605a"/><circle cx="12" cy="-72" r="6" fill="#e8605a"/></g>`;
  const cloud = (x, cy, s) => `<path transform="translate(${x} ${cy}) scale(${s})" d="M0 0H120Q136-2 132-18Q124-32 106-28Q98-52 72-46Q52-62 36-38Q14-42 10-22Q-8-18 0 0Z" fill="#fff"/>`;
  return `<rect width="${W}" height="${H}" fill="#9fdcee"/><circle cx="${W * .08 + 20}" cy="${y * .28}" r="${26 * k}" fill="#ffd23f"/>${cloud(W * .74, y * .4, .7 * k)}${cloud(W * .1, y * .62, .5 * k)}
  <rect y="${y}" width="${W}" height="${H - y}" fill="#7b4630"/><rect y="${y - 3}" width="${W}" height="${14 * k}" fill="#3f9a5f"/>
  ${W > 700 ? tree(W * .1, .95 * k) + tree(W * .2, .7 * k) + tree(W * .86, .85 * k) : ''}
  ${[[.05,.4],[.13,.75],[.24,.5],[.8,.68],[.9,.42],[.96,.8]].map(([a, b], i) => `<ellipse cx="${W * a}" cy="${y + (H - y) * b}" rx="${(i % 2 ? 16 : 11) * k}" ry="${8 * k}" fill="#5e3222"/>`).join('')}
  ${W > 700 ? `<path d="M${W * .17} ${y + (H - y) * .35}q16-16 30 0t30 0" stroke="#f3a79a" stroke-width="9" fill="none" stroke-linecap="round"/><g transform="translate(${W * .87} ${y + (H - y) * .6}) rotate(-18)"><path d="M0 0h56" stroke="#ffe3b8" stroke-width="11"/><circle cx="-2" cy="-6" r="8" fill="#ffe3b8"/><circle cx="-2" cy="6" r="8" fill="#ffe3b8"/><circle cx="58" cy="-6" r="8" fill="#ffe3b8"/><circle cx="58" cy="6" r="8" fill="#ffe3b8"/></g>` : ''}`;
}
const STAR = on => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.500C2 8 3 3.500 6.500 4C8 4 8.500 5 9 5.800Q12 4.600 15 5.800C15.500 5 16 4 17.500 4C21 3.500 22 8 19 9.500Q21 13 19.500 16C18 19.500 15 21 12 21C9 21 6 19.500 4.500 16Q3 13 5 9.500Z" fill="${on ? '#b06a3c' : 'none'}" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/>${on ? '<ellipse cx="12" cy="15.500" rx="4" ry="3" fill="#ffe3b8"/><circle cx="8.500" cy="11" r="1.200" fill="#2a0f18"/><circle cx="15.500" cy="11" r="1.200" fill="#2a0f18"/><circle cx="12" cy="14.500" r="1.300" fill="#2a0f18"/>' : ''}</svg>`;
const poster = glad => ground(600, 400, 246, 1) + `<g transform="translate(300 246) scale(.98)">${house({ mice: ['C','E','G'], bear: glad ? 'C' : '?', sing: true, glad })}</g>`;
