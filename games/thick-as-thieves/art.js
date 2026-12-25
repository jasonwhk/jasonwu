// Cut paper: flat shapes, straight snips, no outlines.
(function (root) {
  const INK = '#17120f', PAPER = '#fffaf0', GOLD = '#ffc61a', RED = '#ee3f26', TEAL = '#12948f';
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;

  // A ring-tailed lemur, seen from the front. who 0 is Fingers (cap), who 1 is Toes (beret).
  function lemur(who) {
    const fur = who ? '#8d8a93' : '#9a8f88', dark = who ? '#77747e' : '#83786f', knit = who ? '#ffc61a' : '#fffaf0';
    const flip = who ? 'transform="translate(200 0) scale(-1 1)"' : '';
    // The tail: a fat curl cut into black and white rings.
    const T = [[34, 262], [10, 232], [-4, 196], [-6, 158], [4, 124], [22, 98], [40, 86]], W = [17, 18, 18, 17, 16, 14, 9];
    let tail = '', L = [], R = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24 * (T.length - 1), k = Math.min(T.length - 2, Math.floor(t)), u = t - k, c = [0, 1].map(j => T[k][j] + (T[k + 1][j] - T[k][j]) * u);
      const a = Math.atan2(T[k + 1][1] - T[k][1], T[k + 1][0] - T[k][0]), w = W[k] + (W[k + 1] - W[k]) * u;
      L.push([c[0] - Math.sin(a) * w, c[1] + Math.cos(a) * w]); R.push([c[0] + Math.sin(a) * w, c[1] - Math.cos(a) * w]);
    }
    for (let i = 0; i < 12; i++) { const j = 2 * i; tail += p(`M${L[j]} L${L[j + 1]} L${L[j + 2]} L${R[j + 2]} L${R[j + 1]} L${R[j]}Z`, i % 2 ? INK : PAPER); }
    const hat = who
      ? p('M46 50 L58 22 L98 6 L146 14 L160 38 L150 52 L100 42Z', INK) + p('M98 8 L104 -5 L111 -3 L107 10Z', INK)
      : p('M50 50 L58 20 L92 7 L134 14 L150 48Z', TEAL) + p('M44 52 L60 40 L142 38 L176 56 L170 62 L120 51Z', '#0b5f63') + p('M92 7 L98 0 L105 8Z', '#0b5f63');
    return `<g ${flip}><g class="tail">${tail}</g></g>
      <g class="body">${p('M46 310 L50 196 L74 164 L128 162 L152 198 L158 310Z', INK)}${p('M80 124 L121 124 L126 162 L76 162Z', '#d9cfbf')}${p('M70 170 L80 154 L122 154 L132 170 L116 180 L84 179Z', knit)}
      ${[206, 232, 258].map((y, i) => p(`M${49.6 - i} ${y} L153 ${y + 3} L154 ${y + 14} L${49 - i} ${y + 11}Z`, knit)).join('')}</g>
      <g class="head">
        ${p('M44 62 L18 44 L14 18 L34 16 L62 34Z', PAPER)}${p('M46 54 L26 41 L23 25 L36 26 L56 40Z', dark)}
        ${p('M156 62 L183 42 L186 17 L166 15 L138 34Z', PAPER)}${p('M154 54 L174 40 L177 25 L164 25 L144 40Z', dark)}
        ${p('M42 70 L56 34 L100 22 L146 34 L160 72 L148 108 L118 144 L84 145 L52 110Z', PAPER)}
        ${p('M50 58 L58 32 L100 20 L144 32 L152 58 L112 60 L101 82 L90 60Z', fur)}
        ${p('M52 82 L64 58 L88 60 L95 82 L82 104 L60 102Z', INK)}${p('M149 82 L137 58 L113 60 L106 82 L119 104 L141 102Z', INK)}
        <g class="eyes"><g class="open"><circle cx="74" cy="81" r="15" fill="#ff9d0a"/><circle cx="127" cy="81" r="15" fill="#ff9d0a"/><g class="pupils"><circle cx="74" cy="81" r="7.5" fill="${INK}"/><circle cx="127" cy="81" r="7.5" fill="${INK}"/><circle cx="77" cy="77" r="2.6" fill="#fff"/><circle cx="130" cy="77" r="2.6" fill="#fff"/></g></g>
        <g class="shut">${p('M59 80 L74 88 L89 80 L89 85 L74 94 L59 85Z', '#ff9d0a')}${p('M112 80 L127 88 L142 80 L142 85 L127 94 L112 85Z', '#ff9d0a')}</g></g>
        ${p('M84 118 L91 100 L110 100 L118 118 L110 138 L91 138Z', '#e5dccb')}${p('M88 104 L100 99 L113 104 L108 115 L100 119 L92 115Z', INK)}
        <g class="calm">${p('M90 126 L101 129 L112 126 L111 130 L101 133 L91 130Z', INK)}</g>
        <g class="grin">${p('M82 121 L100 126 L120 121 L112 138 L101 143 L90 138Z', INK)}${p('M88 124 L100 127.500 L114 124 L112 130 L90 130Z', '#fff')}</g>
        <g class="oops">${p('M94 126 L101 123 L108 126 L109 135 L101 139 L93 135Z', INK)}</g>
        ${hat}
      </g>`;
  }

  // The inspector: a bulldog in a bowler hat.
  function bulldog() {
    const fur = '#f0dcc0', brown = '#a4552f';
    return `${p('M14 118 L24 84 L96 84 L106 118Z', '#4a3a68')}
      ${p('M20 46 L6 42 L4 58 L20 70Z', brown)}${p('M100 46 L114 42 L116 58 L100 70Z', brown)}
      ${p('M18 50 L28 34 L92 34 L102 50 L106 84 L88 104 L32 104 L14 84Z', fur)}${p('M62 34 L92 34 L102 50 L103 66 L82 72 L64 62Z', brown)}
      <circle cx="40" cy="58" r="8.500" fill="#fff"/><circle cx="80" cy="58" r="8.500" fill="#fff"/><g class="pupils"><circle cx="40" cy="59" r="4.500" fill="${INK}"/><circle cx="80" cy="59" r="4.500" fill="${INK}"/></g>
      <g class="lids">${p('M29 48 L51 48 L51 57 L29 55Z', fur)}${p('M69 48 L91 48 L91 55 L69 57Z', brown)}</g>
      <g class="brows">${p('M27 46 L52 55 L51 61 L26 53Z', INK)}${p('M93 46 L68 55 L69 61 L94 53Z', INK)}</g>
      ${p('M16 80 L36 70 L60 76 L84 70 L104 80 L100 100 L76 106 L60 92 L44 106 L20 100Z', '#fff8ea')}${p('M48 68 L60 64 L72 68 L67 78 L60 81 L53 78Z', INK)}
      ${p('M34 100 L60 89 L86 100 L80 104 L60 95 L40 104Z', INK)}${p('M40 101 L43 91 L48 97Z', '#fff')}${p('M80 101 L77 91 L72 97Z', '#fff')}
      <g class="hat">${p('M30 32 L32 12 L46 2 L76 2 L89 12 L91 32Z', INK)}${p('M30 32 L31 24 L90 24 L91 32Z', RED)}${p('M14 34 L22 29 L98 29 L107 34 L100 40 L21 40Z', INK)}</g>`;
  }

  // The long arm of the law, holding a card.
  const arm = () => p('M-10 -14 L38 -14 L34 14 L46 30 L38 40 L18 26 L-10 18Z', INK) + p('M30 20 L40 12 L50 26 L62 34 L58 42 L48 40 L46 50 L38 48 L34 38Z', '#f0dcc0');
  const icon = (c, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` + (c === 'sun'
    ? p('M0 -11 L2.500 -6.500 L7.800 -7.800 L6.500 -2.500 L11 0 L6.500 2.500 L7.800 7.800 L2.500 6.500 L0 11 L-2.500 6.500 L-7.800 7.800 L-6.500 2.500 L-11 0 L-6.500 -2.500 L-7.800 -7.800 L-2.500 -6.500Z', GOLD)
    : c === 'moon' ? p('M3 -10 L-4 -8 L-9 -2 L-8 5 L-3 9 L4 9 L9 5 L3 4 L-1 0 L-1 -5Z', '#9fd6ff')
      : `<text text-anchor="middle" y="6.500" font-size="18" fill="#fff">${c}</text>`) + '</g>';
  const tint = c => ({ sun: '#7a2a10', moon: '#2b4480', A: INK, B: '#c42c14', C: '#0b6f6b' }[c] || INK);
  // A small card as it appears in the score rows.
  const card = c => `<svg class="card" viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-13 -12 L12 -13 L13 12 L-12 13Z" fill="${tint(c)}"/>${icon(c, 0, 0, 1)}</svg>`;

  // The watch. Hands are drawn by game.js into .hands.
  function watch() {
    let t = '', c = '', f = '';
    for (let i = 0; i < 36; i++) { const a = i * 10 * Math.PI / 180, r = i % 9 ? 55 : 50; t += `<line x1="${Math.sin(a) * r}" y1="${-Math.cos(a) * r}" x2="${Math.sin(a) * 60}" y2="${-Math.cos(a) * 60}" stroke="${INK}" stroke-width="${i % 9 ? 1.6 : 4}"/>`; }
    for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * 2 * Math.PI, r = 73 + (i * 7 % 3), q = 63 + (i * 5 % 2); c += `${i ? 'L' : 'M'}${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`; f += `${i ? 'L' : 'M'}${(Math.sin(a) * q).toFixed(1)} ${(-Math.cos(a) * q).toFixed(1)}`; }
    return `${p('M-9 -68 L-11 -86 L11 -85 L9 -68Z', GOLD)}${p(c + 'Z', GOLD)}${p(f + 'Z', PAPER)}${t}<g class="hands"></g>`;
  }
  const paw = `${p('M-86 14 L-72 0 L-60 4 L-64 12 L-54 16 L-58 24 L-52 30 L-58 37 L-76 44 L-90 40Z', INK)}${p('M86 14 L72 0 L60 4 L64 12 L54 16 L58 24 L52 30 L58 37 L76 44 L90 40Z', INK)}`;

  const room = side => side
    ? p('M0 0H200V400H0Z', TEAL) + p('M128 0 L160 0 L200 330 L200 400 L10 400Z', '#1fb0a5') + p('M0 0 L64 0 L58 96 L0 104Z', '#0b5f63') + p('M8 8 L30 8 L29 48 L8 50Z M37 8 L56 8 L53 46 L36 47Z M8 57 L29 55 L28 92 L8 95Z M36 54 L53 53 L50 89 L35 91Z', '#ffe28a')
    : p('M0 0H200V400H0Z', RED) + p('M40 0 L72 0 L190 400 L0 400 L0 330Z', '#ff6a3d') + p('M136 0 L200 0 L200 104 L142 98Z', '#b52413') + p('M144 8 L163 8 L164 47 L147 46Z M171 8 L192 8 L192 50 L172 48Z M147 53 L164 54 L165 91 L150 89Z M172 55 L192 57 L192 95 L173 92Z', '#ffe28a');

  // The picture in the secret code level: a diamond, 13 by 13.
  const picture = ['.............', '..#########..', '.##..#.#..##.', '##..#...#..##', '#############', '##..#...#..##', '.##..#.#..##.', '..##.#.#.##..', '...###.###...', '....##.##....', '.....###.....', '......#......', '.............'].join('').split('').map(c => +(c === '#'));

  root.ART = { INK, PAPER, GOLD, RED, TEAL, lemur, bulldog, arm, icon, tint, card, watch, paw, room, picture };
})(this);
