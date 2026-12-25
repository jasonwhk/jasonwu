/* Everything is woven: sprites are drawn one knot at a time from the letters below, which are looked up in the colours of the rug.
   Rows give the left half; they are mirrored. A row that ends in | shares its middle knot. */
const Art = (() => {
  const LOOKS = [
    { field: '#a81e35', tone: '#971830', o: '#1d1238', w: '#fff1d6', y: '#ffb92e', m: '#2fc4b2', n: '#ffe9b8', f: '#2b4fae', e: '#ffc3a3', g: '#5fae5a', edge: '#24418f', floor: '#8edcd0', tile: '#7bcfc3', ink: '#1d1238' },
    { field: '#1f3580', tone: '#1a2d70', o: '#120c2c', w: '#fff1d6', y: '#ffc53a', m: '#ff6b4a', n: '#ffd9a0', f: '#4f9fe0', e: '#ffd9e0', g: '#48b58c', edge: '#c22f45', floor: '#ffb98a', tile: '#f9ab77', ink: '#1f1140' },
    { field: '#f0a92c', tone: '#e69c1e', o: '#33103a', w: '#fff6e0', y: '#fff04d', m: '#d61f5c', n: '#ffc7d1', f: '#23796b', e: '#fff1d6', g: '#1c5f8a', edge: '#7a1f55', floor: '#c3b0f2', tile: '#b5a0ea', ink: '#33103a' },
    { field: '#12594b', tone: '#0e4e42', o: '#0a1f2b', w: '#fff1d6', y: '#ffd23f', m: '#ff8fb8', n: '#fff1d6', f: '#e0572f', e: '#ffcf6b', g: '#8fce6a', edge: '#e0572f', floor: '#f7a9bd', tile: '#ef9ab0', ink: '#0d2b33' }
  ];
  const FIX = { k: '#15101f', t: '#ff8b2c', T: '#d9611a', r: '#ff3d3d', b: '#4aa8ff', '#': '#000' };
  const look = wave => LOOKS[Math.floor(wave / 3) % 4];

  const S = {
    body0: ['..o...', '..oo..', '..oooo', '.ommmm', 'ommmnn', 'ommnyy', 'ommnyy', 'ommmnn', '.ommmm', '..oooo', '..oo..', '..o...'],
    body1: ['.o....', '.oo...', '..oooo', '.ommmm', 'ommmnn', 'ommnyy', 'ommnyy', 'ommmnn', '.ommmm', '..oooo', '.oo...', '.o....'],
    gold0: ['..o...', '..oo..', '..oooo', '.oyyyy', 'oyyyww', 'oyywrr', 'oyywrr', 'oyyyww', '.oyyyy', '..oooo', '..oo..', '..o...'],
    gold1: ['.o....', '.oo...', '..oooo', '.oyyyy', 'oyyyww', 'oyywrr', 'oyywrr', 'oyyyww', '.oyyyy', '..oooo', '.oo...', '.o....'],
    shell0: ['..o...', '..oo..', '..oooo', '.owwww', 'owwoow', 'owowwo', 'owowwo', 'owwoow', '.owwww', '..oooo', '..oo..', '..o...'],
    shell1: ['.o....', '.oo...', '..oooo', '.owwww', 'owwoow', 'owowwo', 'owowwo', 'owwoow', '.owwww', '..oooo', '.oo...', '.o....'],
    head: ['.y.....', '.o.....', '..o....', '..ooooo', '.ommmmm', 'omwwwmm', 'omwkwmm', 'omwkwmm', 'omwwwmm', 'ommmmmm', 'ommmooo', '.ommmrr', '..oommm', '...oooo'],
    plain_hoop: ['...........k.......', '......kk...k.......', '......ktk..k.......', '...kk..tt..kk......', '...kttk.tt.kk......', '.....tttttttt......', '..kk..ttttttttt....', '..kkttttttwwttt....', '....ttttttwkttt....', '..kkttttttttttt....', '..kk...tttttt......', '........tttt.......', '..kkkk.tttttt.kkkk.', '.wwwwwwttttttwwwwww', 'kkkkkkkkttttkkkkkkk', 'wwwwwwwwtTTtwwwwwww', '.kkkkkkktTTtkkkkkk.', '..wwwww..tt..wwwww.', '...kkk...kk...kkk..', '.........ww........', '.........kk........', '........kkkk.......'],
    plain_hoop2: ['...........k.......', '......kk...k.......', '......ktk..k.......', '...kk..tt..kk......', '...kttk.tt.kk......', '.....tttttttt......', '..kk..ttttttttt....', '..kkttttttwwttt....', '....ttttttwkttt....', '..kkttttttttttt....', '..kk...tttttt......', '........tttt.......', '.......tttttt......', '.....kktttttkk.....', '...wwwwttttttwwww..', '..kkkkkkttttkkkkkk.', '..wwwwwwtTTtwwwwww.', '..kkkkkktTTtkkkkkk.', '..wwwww..tt..wwwww.', '...kkk...ww...kkk..', '.........kk........', '........kkkk.......'],
    plain_feather: ['..k..', '.kkk.', 'kkkkk', 'wwwww', 'ttttt', 'ttTtt', 'ttTtt', '.tTt.', '..T..', '..o..'],
    spider: ['..o......', '.o.o..o..', 'o..o.o.o.', '...oo..oo', 'oo..oooow', '..ooooowr', '.o..oowrr', 'o.oooowrr', '.o..oooow', 'o..oo.ooo', '..o...o..', '.o...o...', '.o.......'],
    beetle: ['.....o', '..o..o', '...ooo', '..oggg', '.ooooo', 'ooyygo', '.oygyo', 'ooyygo', '.oygyo', 'o.oygo', '...ooo'],
    plain_scorpion: ['.........ooo......', '........oyyyo.....', '........oy.oyo....', '.........o..oyo...', '............oyo...', 'oo..oo.....oyyo...', 'oyo.oyo...ooyo....', '.oyooyooooyyyo....', '..oyyyoyoyoyo.....', '.owoyyoyoyoo......', '..ooooooooo.......', '..o.o.o.o.o.......', '.o.o.o.o.o........'],
    three: ['...ooo', '..orrr', '..owww', '...orr', '...oww', '...orr', '...oww', '..orrr', '..owww', '...ooo'],
    needle: ['...ooo', '..obbb', '..owww', '...obb', '...oww', '...obb', '...oww', '..obbb', '..owww', '...ooo'],
    hush: ['...ooo', '..oggg', '..owww', '...ogg', '...oww', '...ogg', '...oww', '..oggg', '..owww', '...ooo'],
    /* flowers: a quarter each */
    q0: ['....ff', '...fee', '.ff.fe', '.fefef', 'fe.feo', 'feefow'],
    q1: ['...fff', '..feef', '.fffe.', 'fef.fe', 'feeffo', 'ff.eoy'],
    q2: ['....ef', '..e.ff', '.eff.f', '..fffe', 'ef.fey', 'fffeyo']
  };
  const cache = new Map();
  function make(name, p, tint) {
    const key = name + p.field + (tint || ''); if (cache.has(key)) return cache.get(key);
    let rows; const q = /^q(\d)_(\d)(d?)$/.exec(name);
    if (q) { const h = S['q' + q[1]].map(r => r + [...r].reverse().join('')); rows = [...h, ...[...h].reverse()].map((r, y) => [...r].map((l, x) => { const d = Math.hypot(x - 5.5, y - 5.5) / 7, z = ((x * 7 + y * 13 + x * y * 3) % 11) / 11, gone = (4 - q[2]) * .23; return l !== '.' && d + z * .45 > 1.45 - gone && d > .2 ? '.' : l; }).join('')); }
    else rows = S[name].map(r => name.startsWith('plain') ? r : r.endsWith('|') ? r.slice(0, -1) + [...r.slice(0, -2)].reverse().join('') : r + [...r].reverse().join(''));
    const w = Math.max(...rows.map(r => r.length)), o = document.createElement('canvas'); o.width = w; o.height = rows.length; const c = o.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((l, x) => { if (l === '.') return; c.fillStyle = tint || (q && q[3] ? { f: '#0c0914', e: '#7d5aa8', w: '#d9ff5a', y: '#d9ff5a', o: '#0c0914' }[l] : p[l] || FIX[l]); c.fillRect(x, y, 1, 1); }));
    /* dark bugs and the bird get a light rim, so that they show on every rug */
    if (/hoop|feather|^spider|scorpion/.test(name) && !tint) { const r = document.createElement('canvas'); r.width = w + 2; r.height = rows.length + 2; const d = r.getContext('2d'), on = (x, y) => rows[y] && rows[y][x] && rows[y][x] !== '.'; d.fillStyle = p.w; for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= w; x++) if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) d.fillRect(x + 1, y + 1, 1, 1); d.drawImage(o, 1, 1); cache.set(key, r); return r; }
    cache.set(key, o); return o;
  }
  const put = (c, name, p, x, y, flip, tint) => { const s = make(name, p, tint), a = Math.round(x - s.width / 2), b = Math.round(y - s.height / 2); if (flip) { c.save(); c.translate(a + s.width, b); c.scale(-1, 1); c.drawImage(s, 0, 0); c.restore(); } else c.drawImage(s, a, b); };

  /* Letters for the title and numbers for the points. */
  const BIG = { S: ['.####', '##...', '##...', '.###.', '...##', '...##', '####.'], N: ['##..##', '###.##', '######', '##.###', '##..##', '##..##', '##..##'], U: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'], G: ['.#####', '##....', '##....', '##.###', '##..##', '##..##', '.####.'], A: ['..##..', '.####.', '##..##', '##..##', '######', '##..##', '##..##'], B: ['#####.', '##..##', '##..##', '#####.', '##..##', '##..##', '#####.'] };
  function word(c, text, x, y, k, p) {
    const w = [...text].reduce((n, l) => n + (l === ' ' ? 3 : BIG[l][0].length + 1), -1) * k; let at = Math.round(x - w / 2); const all = [];
    for (const l of text) { if (l === ' ') { at += k * 3; continue; } BIG[l].forEach((r, j) => [...r].forEach((d, i) => d === '#' && all.push([at + i * k, y + j * k]))); at += (BIG[l][0].length + 1) * k; }
    c.fillStyle = p.o; for (const [a, b] of all) c.fillRect(a - 2, b - 2, k + 4, k + 5);
    c.fillStyle = p.w; for (const [a, b] of all) c.fillRect(a, b, k, k);
    c.fillStyle = p.y; for (const [a, b] of all) if (Math.round((b - y) / k) > 4) c.fillRect(a, b, k, k);
  }
  const ROWS5 = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
  function number(c, n, x, y, p) { const s = String(n), w = s.length * 4 - 1; let a = Math.round(Math.max(1, Math.min(179 - w, x - w / 2))); y = Math.round(y); c.fillStyle = p.o; c.fillRect(a - 1, y - 1, w + 2, 7); c.fillStyle = p.y; for (const d of s) { ROWS5[d].forEach((b, j) => { for (let i = 0; i < 3; i++) if (b >> 2 - i & 1) c.fillRect(a + i, y + j, 1, 1); }); a += 4; } }

  /* The rug without its flowers: 192 by 302 knots, with the field at 6, 19. */
  const RW = 192, RH = 302, FX = 6, FY = 19;
  function rug(wave) {
    const p = look(wave), o = document.createElement('canvas'); o.width = RW; o.height = RH; const c = o.getContext('2d'), dot = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    /* fringe */
    for (let x = 1; x < RW - 1; x++) if (x % 4 !== 3) for (const s of [0, 1]) { const l = 6 + (x >> 2) * 5 % 3 - (x % 4 === 1 ? 0 : 1); for (let i = 0; i < l; i++) dot(x + (i > 3 ? (x >> 2) % 3 - 1 : 0), s ? RH - 8 + i : 7 - i, i % 3 === 2 ? '#e6cfa3' : '#fff1d6'); }
    dot(0, 7, p.edge, RW, RH - 14);
    /* border */
    for (let y = 8; y < RH - 8; y++) for (const x of [0, 1]) { const X = x ? RW - 1 : 0, s = x ? -1 : 1, t = Math.abs(y - RH / 2 | 0) % 8; dot(X + s * 1, y, p.o); dot(X + s * 5, y, p.o); dot(x ? RW - 5 : 2, y, t === 0 || t === 1 ? p.y : p.edge, 3); if (t === 4 || t === 5) dot(X + s * 3, y, p.w); }
    for (const s of [0, 1]) for (let x = 0; x < RW; x++) {
      const at = (j, col, h = 1) => dot(x, s ? RH - 8 - j - (h - 1) : 7 + j, col, 1, h), u = Math.abs(x - RW / 2 + .5) - .5, t = u % 16, d = Math.abs(t - 8);
      at(0, p.o); for (let j = 2; j < 10; j++) { const e = Math.abs(j - 5.5) + d; at(j, e < 2 ? p.o : e < 4 ? p.y : e < 5.6 ? p.o : t < 1 || t > 15 ? p.w : (j + t) % 8 === 0 ? p.w : p.edge); } at(1, p.o); at(10, p.w); at(11, p.o);
    }
    /* field, with the uneven dye that real rugs have */
    dot(FX, FY, p.field, 180, 264);
    for (let y = 0; y < 264; y++) for (let x = 0; x < 180; x++) { const a = Math.abs(x - 89.5), b = Math.abs(y - 131.5), k = (a + b * .8) % 24, v = Math.max(a / 78, b / 118) + ((x >> 2) + (y >> 2)) % 2 * .02; if (k < 2 || a % 24 < 3 && b % 30 < 3 || v > .99 && v < 1.03) dot(FX + x, FY + y, p.tone); }
    for (let y = 0; y < 264; y += 2) { const n = Math.sin(y * .11 + wave) * Math.sin(y * .037 + wave * 2) * .045; c.fillStyle = n > 0 ? `rgba(255,255,255,${n})` : `rgba(0,0,0,${-n})`; c.fillRect(FX, FY + y, 180, 2); }
    return o;
  }
  /* The floor: tiles in two close tones, drawn once behind the rug. */
  function floor(c, w, h, p) {
    c.fillStyle = p.floor; c.fillRect(0, 0, w, h); c.fillStyle = p.tile; const s = 56;
    for (let y = -s; y < h + s; y += s) for (let x = w / 2 % s - s; x < w + s; x += s) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 17 : 24; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.fillRect(x + s / 2 - 5, y + s / 2 - 5, 10, 10); }
  }
  return { look, put, make, word, number, rug, floor, RW, RH, FX, FY };
})();
