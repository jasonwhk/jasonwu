'use strict';
/* The pads, seen from above. Light comes from the top left. Each picture fits a circle of radius 40 around 50,50. */
const ART = (() => {
  const c = (r, fill, more = '') => `<circle cx="50" cy="50" r="${r}" fill="${fill}" ${more}/>`;
  const line = (r, stroke, w = 1) => c(r, 'none', `stroke="${stroke}" stroke-width="${w}"`);
  const shade = r => `<circle cx="53" cy="55" r="${r}" fill="#4d0b16" opacity=".55"/>`;
  const turn = (n, item, from = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${from + i * 360 / n} 50 50)">${item}</g>`).join('');
  // the soft crescent on the side away from the light
  const dip = (r, col, o = .5) => `<path d="M${50 + r * .707} ${50 - r * .707}A${r} ${r} 0 1 1 ${50 - r * .707} ${50 + r * .707}A${r * 1.12} ${r * 1.12} 0 0 0 ${50 + r * .707} ${50 - r * .707}" fill="${col}" opacity="${o}"/>`;
  const glint = (r, w = 3) => `<path d="M${50 - r * .94} ${50 - r * .34}A${r} ${r} 0 0 1 ${50 - r * .34} ${50 - r * .94}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".75"/>`;
  const stick = (rot, len = 62) => `<g transform="rotate(${rot} 50 50)"><rect x="${50 - len / 2}" y="47" width="${len}" height="6" rx="3" fill="#e2a55c"/><rect x="${50 - len / 2}" y="50.5" width="${len}" height="2.5" rx="1.2" fill="#b87632"/></g>`;
  const drum = (r, hoop) => shade(r) + turn(8, `<rect x="47" y="${50 - r - 2}" width="6" height="7" rx="1.5" fill="#eef0f3"/>`, 22.5) + c(r, hoop) + glint(r - 2, 2) + c(r - 5, '#fff8e8') + dip(r - 5, '#e3cfa4');
  const steel = r => shade(r) + c(r, '#aeb6c1') + glint(r - 2, 2.5) + c(r - 4, '#d9dee5');
  const hand = '<path d="M-9 20V-4a3.5 3.5 0 0 1 1-2l1-17a3.3 3.3 0 0 1 6.6 0l.4-4a3.3 3.3 0 0 1 6.6 0l.2 5a3.2 3.2 0 0 1 6.2 1l0 6a3 3 0 0 1 5.6 1L17 8q-1 8-5 12z"/><path d="M-8 9l-9-11a3.4 3.4 0 0 1 5-4.600l7 6z"/>';
  const spoon = '<ellipse cx="50" cy="26" rx="9.500" ry="13" fill="#d9dee5"/><ellipse cx="51" cy="27.500" rx="6" ry="9" fill="#a3acb8"/><rect x="47.500" y="38" width="5" height="46" rx="2.500" fill="#c8cfd8"/>';
  return {
    drum,
    stick: (r, hoop) => drum(r, hoop) + stick(-28, 78),
    cymbal: (r, col) => shade(r) + c(r, col) + `<path d="M50 50L${50 - r * .95} ${50 - r * .3}A${r} ${r} 0 0 1 ${50 - r * .5} ${50 - r * .866}ZM50 50L${50 + r * .95} ${50 + r * .3}A${r} ${r} 0 0 1 ${50 + r * .5} ${50 + r * .866}Z" fill="#ffe49a"/>` + [.88, .74, .6, .46].map(k => line(r * k, '#a86a12', .8)).join('') + c(r * .27, '#d98f1d') + c(r * .18, '#ffe49a') + c(2.6, '#17264a'),
    hat: r => shade(r) + `<circle cx="51.500" cy="52.500" r="${r}" fill="#9c610f"/>` + c(r, '#f0b43a') + `<path d="M50 50L${50 - r * .8} ${50 - r * .6}A${r} ${r} 0 0 1 ${50 - r * .28} ${50 - r * .96}Z" fill="#ffe9ae"/>` + [.86, .68, .5].map(k => line(r * k, '#a86a12', .8)).join('') + c(r * .3, '#17264a') + c(r * .16, '#d9dee5'),
    hands: () => { const pair = (dx, dy, a, b) => `<g fill="${a}" transform="translate(${36 + dx} ${54 + dy}) rotate(-24) scale(1.050)">${hand}</g><g fill="${b}" transform="translate(${65 + dx} ${52 + dy}) rotate(22) scale(-1.050 1.050)">${hand}</g>`; return `<g opacity=".55">${pair(3, 5, '#4d0b16', '#4d0b16')}</g>` + pair(0, 0, '#f2b58a', '#fbd0a8') + '<path d="M50 9v8M36 12l3 6M64 12l-3 6" stroke="#fdeccb" stroke-width="3" stroke-linecap="round"/>'; },
    button: col => `<circle cx="52" cy="55" r="39" fill="#4d0b16" opacity=".7"/>` + c(39, '#17264a') + c(34, col) + dip(34, '#17264a', .22) + glint(28, 4),
    wood: (r, col) => shade(r) + c(r, col) + turn(10, `<path d="M50 ${50 - r}v7" stroke="#fdeccb" stroke-width="2"/>`) + c(r - 6, '#f3ddb0') + dip(r - 6, '#d2ab6c') + c(r * .4, '#e6c78e'),
    egg: () => '<g transform="rotate(-32 50 50)"><ellipse cx="51" cy="56" rx="24" ry="33" fill="#4d0b16" opacity=".55"/><ellipse cx="50" cy="50" rx="24" ry="33" fill="#2f8f8a"/><path d="M27 41q23 12 46 0v10q-23 12-47 0z" fill="#f3b233"/><path d="M34 36q3-11 11-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/></g>',
    tambourine: () => shade(38) + c(38, '#c9803d') + turn(6, '<rect x="41" y="12" width="18" height="8" rx="3" fill="#6b3512"/><rect x="43" y="11" width="6" height="10" rx="2" fill="#ffe49a"/><rect x="51" y="11" width="6" height="10" rx="2" fill="#e8a92e"/>') + c(28, '#fff3d6') + dip(28, '#e0c48f'),
    claves: () => [[38, 3, 4, '#4d0b16', '#4d0b16', .55], [38, 0, 0, '#9a5a2c', '#c9803d', 1], [-38, 0, 0, '#7b431c', '#b06a30', 1]].map(([r, x, y, a, b, o]) => `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${r} 50 50)"><rect x="42" y="13" width="16" height="74" rx="7" fill="${a}"/><rect x="42" y="13" width="9" height="74" rx="4.500" fill="${b}"/></g>`).join(''),
    triangle: () => '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M66 77H21L52 24 78 68" transform="translate(3 5)" stroke="#4d0b16" stroke-width="7" opacity=".55"/><path d="M66 77H21L52 24 78 68" stroke="#aeb6c1" stroke-width="7"/><path d="M65 75.500H23L52 25.500 76 66" stroke="#fff" stroke-width="2"/><path d="M52 24V10" stroke="#fdeccb" stroke-width="2.500"/><path d="M44 62l38-24" stroke="#d9dee5" stroke-width="4"/></g>',
    table: () => shade(39) + c(39, '#b87632') + c(36, '#cf8d45') + '<path d="M19 32q32 9 62 0M15 45q35 10 70 0M15 58q35 10 70 0M22 71q28 8 56 0" fill="none" stroke="#a5652a" stroke-width="1.800"/>' + glint(34, 2.5),
    pan: () => '<g transform="rotate(42 50 50)"><rect x="80" y="45" width="24" height="10" rx="5" fill="#0e1830"/></g><circle cx="51" cy="53" r="35" fill="#4d0b16" opacity=".55"/><circle cx="48" cy="48" r="34" fill="#25314f"/><circle cx="48" cy="48" r="28" fill="#3d4b70"/><path d="M26 40a24 24 0 0 1 14-14" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".7"/>',
    spoons: () => `<g opacity=".55" transform="translate(4 5)" style="filter:brightness(0)"><g transform="rotate(24 50 50)">${spoon}</g><g transform="rotate(-24 50 50)">${spoon}</g></g><g transform="rotate(24 50 50)">${spoon}</g><g transform="rotate(-24 50 50)">${spoon}</g>`,
    rice: () => shade(35) + c(35, '#7cc7e8') + c(30, '#d8eff8') + c(27, '#fff8e8') + turn(9, '<path d="M50 28l3 4M44 36l4-2M52 42l-4 3" stroke="#d2b27a" stroke-width="2" stroke-linecap="round"/>') + glint(32, 3),
    board: () => '<rect x="20" y="22" width="66" height="66" rx="9" fill="#4d0b16" opacity=".55"/><rect x="17" y="17" width="66" height="66" rx="9" fill="#e2a55c"/><path d="M17 33h66M17 50h66M17 67h66" stroke="#c98a42" stroke-width="1.500"/><circle cx="26" cy="26" r="4" fill="#8f1a24"/><g transform="rotate(-40 50 50)"><path d="M22 44h38v14H34q-9-3-12-14z" fill="#e7ebf0"/><path d="M34 58h26v-3H31z" fill="#a3acb8"/><rect x="60" y="43" width="26" height="10" rx="4" fill="#17264a"/></g>',
    glass: () => shade(31) + c(31, '#bfe6f4') + c(26, '#e9f8fd') + c(22, '#6fbfe0') + dip(22, '#3f97bd', .7) + glint(28, 3.5) + '<path d="M40 42q6-6 13-4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>',
    pot: r => `<rect x="${46 - r}" y="41" width="${2 * r + 8}" height="18" rx="7" fill="#17264a"/>` + steel(r - 3) + c(r - 9, '#8f99a7') + dip(r - 9, '#d9dee5', .8),
    lid: () => steel(38) + line(29, '#aeb6c1', 2) + dip(34, '#aeb6c1', .6) + '<circle cx="52" cy="53" r="9" fill="#6c7685"/>' + c(9, '#17264a') + '<circle cx="47.500" cy="47.500" r="2.500" fill="#fff" opacity=".8"/>',
  };
})();
