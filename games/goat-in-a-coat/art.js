'use strict';
// Drawings made for this game: the goat, its clothes, and the pictures that needed drawing by hand.
const BODY = 'M150 268c-30 14-44 60-42 104 1 26 20 42 92 42s91-16 92-42c2-44-12-90-42-104z';
const CLOTHES = {
  cape: { name: 'cape', layer: 'behind', svg: '<path fill="#d8283f" d="M152 262C96 300 66 372 54 440c30 14 62 2 78-8 20 16 46 20 68 20s48-4 68-20c16 10 48 22 78 8-12-68-42-140-98-178z"/><path fill="#a81a30" d="M96 330c-10 32-16 70-16 114l14 2c0-44 6-80 16-108zM304 330c10 32 16 70 16 114l-14 2c0-44-6-80-16-108z"/>' },
  boots: { name: 'gumboots', layer: 'feet', svg: '<path fill="#ffd22e" d="M140 410h48v58c0 6-4 10-10 10h-48c-14 0-14-22 0-26 8-2 10-6 10-14zM260 410h-48v58c0 6 4 10 10 10h48c14 0 14-22 0-26-8-2-10-6-10-14z"/><path fill="#e09a00" d="M122 468h66c0 6-4 10-10 10h-48c-6 0-8-5-8-10zM278 468h-66c0 6 4 10 10 10h48c6 0 8-5 8-10zM140 410h48v10h-48zM212 410h48v10h-48z"/>' },
  kilt: { name: 'kilt', layer: 'low', svg: '<path fill="#167a4a" d="M108 358h184l14 66c-60 14-152 14-212 0z"/><path fill="none" stroke="#0d4f86" stroke-width="12" d="M138 358l-10 72M184 358l-4 74M230 358l6 74M272 358l14 70M100 390h200"/><path fill="none" stroke="#ffd22e" stroke-width="3" d="M160 358l-8 74M208 358v76M252 358l10 72M98 408h206M104 374h192"/>' },
  coat: { name: 'coat', layer: 'top', svg: `<path fill="#6a35b8" d="M148 262c-34 16-50 64-50 122 0 10 40 18 90 18V286zM252 262c34 16 50 64 50 122 0 10-40 18-90 18V286z"/><path fill="#8a55da" d="M150 262l46 40-26 34-30-62zM250 262l-46 40 26 34 30-62z"/><path fill="#51239a" d="M116 352h34v9h-34zM250 352h34v9h-34z"/><g fill="#ffd22e"><circle cx="180" cy="350" r="7"/><circle cx="180" cy="378" r="7"/></g>` },
  scarf: { name: 'scarf', layer: 'neck', svg: '<path fill="#ff7a1a" d="M132 258c40 22 96 22 136 0l6 26c-42 26-106 26-148 0zM222 290l34-10 16 82-36 6z"/><path fill="#fff3d6" d="M152 267l16 5 2 28-18-6zM194 275h18v29h-18zM236 270l16-6 4 28-16 6zM229 318l35-6 3 14-35 7zM234 344l34-6 3 13-35 7z"/>' },
  goggles: { name: 'goggles', layer: 'eyes', svg: '<path fill="none" stroke="#4b2a86" stroke-width="13" d="M106 154h188"/><path fill="#ff5a1f" d="M120 124h160c14 0 18 12 16 30-2 22-16 34-46 34-26 0-34-14-50-14s-24 14-50 14c-30 0-44-12-46-34-2-18 2-30 16-30z"/><path fill="#bdf0ff" fill-opacity=".72" d="M126 134h62v26c-8 12-20 18-38 18-22 0-34-8-36-24-1-12 2-20 12-20zM274 134h-62v26c8 12 20 18 38 18 22 0 34-8 36-24 1-12-2-20-12-20z"/><path stroke="#fff" stroke-width="6" stroke-linecap="round" d="M128 158l14-16M222 158l14-16"/>' },
  cap: { name: 'cap', layer: 'hat', svg: '<path fill="#e8283c" d="M136 102c0-46 28-66 64-66s64 20 64 66z"/><path fill="#b51529" d="M128 96c40-16 104-16 144 0 20 8 28 18 24 24-40-12-152-12-192 0-4-6 4-16 24-24z"/><circle cx="200" cy="36" r="8" fill="#ffd22e"/><path fill="#fff" d="M200 58l6 12 13 2-10 9 3 13-12-6-12 6 3-13-10-9 13-2z"/>' },
  crown: { name: 'crown', layer: 'hat', svg: '<path fill="#ffc81f" d="M138 108l-12-64 38 26 36-48 36 48 38-26-12 64c-40-10-84-10-124 0z"/><path fill="#e09a00" d="M138 108l-3-15c42-11 88-11 130 0l-3 15c-40-10-84-10-124 0z"/><circle cx="200" cy="72" r="9" fill="#e8283c"/><circle cx="162" cy="80" r="6" fill="#12a5b8"/><circle cx="238" cy="80" r="6" fill="#12a5b8"/>' },
};
function goatSVG(wear) {
  const on = layer => wear.filter(w => CLOTHES[w].layer === layer).map(w => CLOTHES[w].svg).join('');
  const sleeve = wear.includes('coat') ? '#5b2ba6' : '#efe3d6';
  return `<svg class="goat" viewBox="30 10 340 480" aria-hidden="true">
  <ellipse cx="200" cy="472" rx="130" ry="13" fill="#7d1020" opacity=".45"/>
  <g class="whole">${on('behind')}
  <path fill="#efe3d6" d="M146 390h38v66h-38zM216 390h38v66h-38z"/><path fill="#4a2b22" d="M140 446h46v24h-52c0-12 2-18 6-24zM260 446h-46v24h52c0-12-2-18-6-24z"/>${on('feet')}
  <path fill="#fffaf2" d="${BODY}"/><path fill="#efe3d6" d="M250 268c30 14 44 60 42 104-1 26-20 42-92 42 50-14 74-60 50-146z"/>${on('low')}${on('top')}
  <g class="arms"><path fill="none" stroke="${sleeve}" stroke-width="30" stroke-linecap="round" d="M134 300q-24 24-22 54M266 300q24 24 22 54"/><path fill="#4a2b22" d="M96 354h32v20c-6 8-26 8-32 0zM272 354h32v20c-6 8-26 8-32 0z"/></g>
  <g class="head">
    <path fill="#c79a6b" d="M150 96C136 66 118 48 92 44c-8-1-10 8-4 12 18 12 24 34 32 58zM250 96c14-30 32-48 58-52 8-1 10 8 4 12-18 12-24 34-32 58z"/><path fill="none" stroke="#9c7046" stroke-width="4" d="M104 62l12-8M117 80l14-10M296 62l-12-8M283 80l-14-10"/>
    <path fill="#efe3d6" d="M122 128C92 116 62 128 44 152c22 22 58 22 84 4zM278 128c30-12 60 0 78 24-22 22-58 22-84 4z"/><path fill="#ffb3b0" d="M116 138c-20-6-38 0-52 14 18 10 38 10 56 0zM284 138c20-6 38 0 52 14-18 10-38 10-56 0z"/>
    <path fill="#efe3d6" d="M172 262h56c-2 22-12 40-28 50-16-10-26-28-28-50z"/>
    <path fill="#fffaf2" d="M200 78c-50 0-84 28-84 80 0 60 26 118 84 118s84-58 84-118c0-52-34-80-84-80z"/>
    <path fill="#efe3d6" d="M262 104c14 14 22 32 22 54 0 60-26 118-84 118 44-18 72-88 62-172z"/>
    <path fill="#fff" d="M164 92c10-20 62-20 72 0-10 14-18 6-24 18-8-10-16-10-24 0-6-12-14-4-24-18z"/>
    <ellipse cx="200" cy="220" rx="60" ry="46" fill="#ffd9cc"/>
    <g class="eyes"><ellipse cx="164" cy="156" rx="15" ry="18" fill="#35190f"/><ellipse cx="236" cy="156" rx="15" ry="18" fill="#35190f"/><circle cx="170" cy="149" r="5.5" fill="#fff"/><circle cx="242" cy="149" r="5.5" fill="#fff"/></g>${on('eyes')}
    <path fill="#a8543f" d="M178 200c6-4 12 0 10 6s-12 4-10-6zM222 200c-6-4-12 0-10 6s12 4 10-6z"/>
    <path class="shut" fill="none" stroke="#7c2e22" stroke-width="6" stroke-linecap="round" d="M168 226q16 16 32 2 16 14 32-2"/>
    <g class="open"><path fill="#6d1220" d="M160 220c12-6 68-6 80 0 2 30-12 46-40 46s-42-16-40-46z"/><path fill="#ff7f8c" d="M170 250c4-14 14-22 30-22s26 8 30 22c-6 11-16 16-30 16s-24-5-30-16z"/><path fill="#fff" d="M182 217h36v11h-36z"/></g>
    <g class="chew"><path fill="none" stroke="#7c2e22" stroke-width="6" stroke-linecap="round" d="M176 230h48"/><circle cx="148" cy="222" r="19" fill="#ffc4b6"/><circle cx="252" cy="222" r="19" fill="#ffc4b6"/></g>
    ${on('hat')}
  </g>${on('neck')}</g></svg>`;
}
const at = (name, x, y, s, turn = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${turn} 16 16)">${PICS[name]}</g>`;
Object.assign(PICS, {
  sock: '<path fill="#e8283c" d="M9 2h11v14c0 2 1 3 3 4l5 2c4 2 3 8-2 8H17c-5 0-8-3-8-8z"/><path fill="#fff" d="M9 6h11v3H9zM9 12h11v3H9z"/><path fill="#ffd22e" d="M9 2h11v3H9zM24 20.500l4 1.500c4 2 3 8-2 8h-3c-2-3-2-7 1-9.500zM9 21c4-1 8 3 7 9-4-1-7-4-7-9z"/>',
  beak: '<path fill="#24202c" d="M2 30c-1-15 2-26 12-27 7 0 10 5 9 11-1 5-6 5-6 16z"/><path fill="#fff" d="M7 30c-1-9 1-15 7-16 5 0 5 4 3 8-1 2-1 4-1 8z"/><circle cx="14" cy="9" r="3.200" fill="#4bc3ff"/><circle cx="14.500" cy="9" r="1.700" fill="#111"/><path fill="#ff8a1a" d="M19 5c8-2 13 3 12 14-2-4-6-5-13-5-1-3-1-6 1-9z"/><path fill="#ffd22e" d="M18 13c7-1 11 1 13 6-4-2-8-2-12-1-1-2-1-3-1-5z"/><path fill="#111" d="M28 9c3 3 3 7 3 10-1-2-2-3-4-4z"/>',
  kick: at('leg', -3, -1, .84, -38) + at('ball', 18.5, 14, .42) + '<path stroke="#e8283c" stroke-width="1.600" stroke-linecap="round" d="M20 11l2-3M25 11l1-4M29 13l2-3"/>',
  bite: PICS.apple + '<path fill="#fff6d8" d="M32 9.500c-3-1-5 0-5.500 2-2-.5-3.500 1-3 3-2 .5-2.500 2.500-1 4-1 2 0 3.500 2 3.500 0 2 2 3 4 2l3.500-2z"/><path fill="var(--card,#fff)" d="M33 9.500c-3-.5-4.200.7-4.700 2.500-2-.2-3.200 1-2.800 2.800-1.800.6-2 2.200-.8 3.400-.8 1.800.2 3 2 2.800.2 1.600 1.800 2.200 3.300 1.500l3-1z"/>',
  back: '<path fill="#6b3a1e" d="M10 8c0-5 3-7 6-7s6 2 6 7c0 4-2 6-6 6s-6-2-6-6z"/><path fill="#f3b48c" d="M14 12h4v4h-4zM5 20l3 1-1 9H4zM27 20l-3 1 1 9h3z"/><path fill="#ff8a1a" d="M13 15h6c4 1 7 2 8 6l-4 1v9H9v-9l-4-1c1-4 4-5 8-6z"/><path fill="#d96a00" d="M15.500 17h1v12h-1z"/><path fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" d="M12 20.500c-1.500 4 0 7 3.500 7M13 25.500l2.700 2-2.500 2.300"/>',
  knock: at('door', -6, 0, 1) + at('fist', 14, 9, .56) + '<path stroke="#ffd22e" stroke-width="1.700" stroke-linecap="round" d="M15 10l-2-2.500M19.500 8V4.500M24.500 8.500l1.500-3"/>',
  keys: at('key', 0, 0, .8, -10) + at('key', 7, 7, .78, 50),
  tap: '<path fill="#8c97a8" d="M3 11h9c0-2 1-3 3-3h3c7 0 11 4 11 11h-7c0-3-1-4-4-4H3z"/><path fill="#b9c3d1" d="M3 11h9c0-2 1-3 3-3h3c5 0 8 2 10 5-3-2-6-2-10-2H3z"/><path fill="#e8283c" d="M9 3h13v3H9z"/><path fill="#6b7686" d="M14 6h3v3h-3zM1 9h3v8H1zM21 18h9v2.500h-9z"/><path fill="#38b6ff" d="M25.500 22c3 4 3 8 0 8s-3-4 0-8z"/>',
  crow: PICS.bird.replaceAll('#ca0b4a', '#2b2b38').replaceAll('#212121', '#fff'),
  cough: '<path fill="#6b3a1e" d="M1 13C0 4 7 1 13 2c5 0 8 3 8 7L8 11 5 20c-3-2-4-4-4-7z"/><path fill="#f3b48c" d="M5 11C8 7 18 6 20 12c1 3 0 5-2 6 1 6-3 11-9 11-7 0-9-6-6-18z"/><circle cx="12" cy="11" r="1.800" fill="#35190f"/><ellipse cx="16.500" cy="20" rx="3" ry="3.800" fill="#6d1220"/><path fill="none" stroke="#e8283c" stroke-width="2" stroke-linecap="round" d="M22.500 17l5-3M23 20.500h7M22.500 24l5 3"/>',
  gulp: '<path fill="#d6f1ff" d="M7 2h18l-2.500 28h-13z"/><path fill="#38b6ff" d="M8 10h16l-1.700 18.500H9.700z"/><path fill="#8fdcff" d="M8 10h16l-.3 3H8.300z"/><path fill="#fff" d="M10 13l2 0 .8 12h-1.600z"/>',
});
// Silly snacks: two pictures stuck together.
for (const [a, b] of [['sock', 'cake'], ['rock', 'cake'], ['book', 'cake'], ['snake', 'cake'], ['milk', 'cow']])
  PICS[`${a}-${b}`] = at(b, 9, 9, .72) + at(a, 0, 0, .62, -8);
const pic = name => `<svg viewBox="-1 -1 34 34" aria-hidden="true">${PICS[name]}</svg>`;
