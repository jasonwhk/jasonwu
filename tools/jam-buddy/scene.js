'use strict';
/* The stage: a backdrop for each style, and the three players. moveLimb() is called as each note sounds. */
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const BACKDROPS = {
  lofi: () => `<rect width="400" height="290" fill="#4a3b86"/>
    <rect x="96" y="16" width="208" height="150" rx="8" fill="#2a1d55"/><rect x="104" y="24" width="192" height="134" fill="#f2906f"/>
    <rect x="104" y="24" width="192" height="60" fill="#c65f8a"/><circle cx="262" cy="62" r="17" fill="#ffe9b8"/>
    <path d="M104 158 V118 H126 V104 H150 V128 H170 V92 H190 V120 H222 V108 H244 V126 H268 V100 H286 V122 H296 V158Z" fill="#5b2f78"/>
    ${row(14, i => `<rect x="${112 + (i * 37) % 176}" y="${128 + (i * 11) % 24}" width="5" height="6" fill="#ffd88a"/>`)}
    <path d="M200 24 V158 M104 90 H296" stroke="#2a1d55" stroke-width="6"/>
    <path d="M18 0 V46" stroke="#2a1d55" stroke-width="3"/><path d="M-4 66 A24 24 0 0 1 42 66Z" fill="#ffb38a"/>
    <path d="M330 96 H398 V102 H330Z" fill="#2a1d55"/><path d="M338 96 V64 H346 V96Z M348 96 V58 H358 V96Z M360 96 V68 H367 V96Z" fill="#ff8f7a"/><path d="M376 96 L373 80 H393 L390 96Z" fill="#ffe9b8"/>
    <rect y="232" width="400" height="58" fill="#2a1d55"/><ellipse cx="200" cy="262" rx="196" ry="24" fill="#d8587c"/><ellipse cx="200" cy="262" rx="172" ry="18" fill="#e97a8b"/>`,
  bossa: () => `<rect width="400" height="290" fill="#ffd98f"/><rect width="400" height="70" fill="#ffc37a"/>
    <circle cx="122" cy="84" r="40" fill="#ff6f52"/>
    <path d="M196 160 C214 160 222 60 252 56 C284 54 286 130 306 140 C330 118 372 108 400 122 V170 H196Z" fill="#1f8a86"/>
    <path d="M252 56 C284 54 286 130 306 140 L300 170 H268 C276 130 270 80 252 56Z" fill="#14706f"/>
    <rect y="156" width="400" height="60" fill="#18a5a7"/>
    ${row(7, i => `<path d="M${(i * 67) % 380} ${168 + (i * 13) % 30} h${30 + i * 4}" stroke="#bff0e4" stroke-width="3" stroke-linecap="round"/>`)}
    <path d="M0 214 H400 V290 H0Z" fill="#fff1cf"/>
    ${row(9, i => `<path d="M${i * 50 - 25} 290 C${i * 50 - 10} 272 ${i * 50 - 40} 262 ${i * 50 - 25} 244 h24 C${i * 50 - 16} 262 ${i * 50 + 14} 272 ${i * 50 - 1} 290Z" fill="#24324a"/>`)}
    <path d="M388 220 C380 150 384 90 398 30" stroke="#8a5a34" stroke-width="10" fill="none"/>
    <path d="M400 34 C370 4 336 10 322 34 C350 26 376 30 400 40Z M400 34 C378 34 356 52 354 78 C372 56 388 48 400 46Z" fill="#0e6a5a"/>`,
  rock: () => `<rect width="400" height="290" fill="#d3222f"/>
    <path d="M60 0 L-40 240 H120Z M200 0 L110 240 H290Z M340 0 L280 240 H440Z" fill="#ee4a45"/><path d="M200 0 L150 240 H250Z" fill="#ff7a63"/>
    <rect width="400" height="12" fill="#23070d"/>${row(5, i => `<path d="M${30 + i * 80} 10 h22 l5 18 h-32Z" fill="#23070d"/><rect x="${27 + i * 80}" y="28" width="28" height="5" fill="#ffe7c2"/>`)}
    ${[2, 294].map(x => `<g transform="translate(${x} 92)"><rect width="104" height="142" rx="5" fill="#23070d"/><rect x="7" y="7" width="90" height="20" fill="#e9c9a0"/>${row(6, i => `<circle cx="${17 + i * 14}" cy="17" r="4" fill="#23070d"/>`)}
      <rect x="7" y="33" width="90" height="102" fill="#4b1a22"/>${row(4, i => `<circle cx="${30 + (i % 2) * 44}" cy="${59 + (i >> 1) * 50}" r="20" fill="#23070d"/><circle cx="${30 + (i % 2) * 44}" cy="${59 + (i >> 1) * 50}" r="7" fill="#4b1a22"/>`)}</g>`).join('')}
    <rect y="232" width="400" height="58" fill="#23070d"/><path d="M0 232 H400" stroke="#ff7a63" stroke-width="4"/>`,
  swing: () => `<rect width="400" height="290" fill="#2146b8"/>
    ${row(11, i => `<path d="M${i * 40 - 10} 0 C${i * 40} 80 ${i * 40 - 16} 160 ${i * 40 - 6} 236 h20 C${i * 40 + 6} 160 ${i * 40 + 24} 80 ${i * 40 + 12} 0Z" fill="#1a379a"/>`)}
    <circle cx="200" cy="122" r="112" fill="#ffd3df"/><circle cx="200" cy="122" r="96" fill="#ffe6ec"/>
    <path d="M0 0 H400 V20 ${row(10, i => `Q${380 - i * 40} 46 ${360 - i * 40} 20`)}Z" fill="#ff7fa8"/>
    <rect y="232" width="400" height="58" fill="#101f5e"/><ellipse cx="200" cy="260" rx="190" ry="22" fill="#2c55cf"/>
    ${row(13, i => `<circle cx="${14 + i * 31}" cy="284" r="4" fill="#ffe6ec"/>`)}`,
  funk: () => `<rect width="400" height="290" fill="#f58220"/>
    ${[['#7a1f4b', 214], ['#d92f4f', 182], ['#ffb526', 150], ['#fff0cf', 118], ['#0f8c85', 88], ['#7a1f4b', 58]].map(([c, r]) => `<circle cx="200" cy="236" r="${r}" fill="${c}"/>`).join('')}
    <path d="M44 0 V26" stroke="#2b0f1e" stroke-width="2"/><circle cx="44" cy="46" r="21" fill="#fff0cf"/><path d="M24 40 H64 M24 52 H64 M37 26 C32 40 32 52 37 66 M51 26 C56 40 56 52 51 66" stroke="#f58220" stroke-width="2.5" fill="none"/>
    <path d="M340 20 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5Z M372 62 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff0cf"/>
    <rect y="232" width="400" height="58" fill="#2b0f1e"/>${row(10, i => `<path d="M${i * 44 - 10} 290 L${i * 36 + 20} 232 h18 L${i * 44 + 12} 290Z" fill="#7a1f4b"/>`)}`,
  reggae: () => `<rect width="400" height="290" fill="#ffd23c"/>
    ${row(12, i => `<path d="M200 180 L${200 + 420 * Math.cos(Math.PI * (1 + i / 12))} ${180 + 420 * Math.sin(Math.PI * (1 + i / 12))} L${200 + 420 * Math.cos(Math.PI * (1 + (i + .5) / 12))} ${180 + 420 * Math.sin(Math.PI * (1 + (i + .5) / 12))}Z" fill="#ffb81f"/>`)}
    <circle cx="200" cy="172" r="84" fill="#ea3d2f"/>
    <path d="M0 196 C70 150 120 176 200 186 C280 196 330 150 400 184 V240 H0Z" fill="#1d8a47"/><path d="M0 214 C90 190 160 206 240 210 C300 212 350 196 400 206 V240 H0Z" fill="#126b36"/>
    <path d="M10 236 C24 160 22 100 8 40" stroke="#6d3b1f" stroke-width="10" fill="none"/><path d="M4 42 C30 8 66 14 82 40 C54 30 28 36 6 50Z M4 42 C32 40 54 62 56 92 C38 68 22 56 4 54Z" fill="#126b36"/>
    <rect y="234" width="400" height="56" fill="#8a4b26"/>${row(8, i => `<path d="M${i * 54} 234 V290" stroke="#6d3b1f" stroke-width="3"/>`)}`,
};
const face = (x, y, gap, r) => `<g class="open"><circle cx="${x - gap}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + gap}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x - gap + 1}" cy="${y + 1}" r="${r * .55}" fill="#1b1020"/><circle cx="${x + gap + 1}" cy="${y + 1}" r="${r * .55}" fill="#1b1020"/></g>
  <path class="shut" d="M${x - gap - r} ${y} q${r} ${r} ${r * 2} 0 M${x + gap - r} ${y} q${r} ${r} ${r * 2} 0" stroke="#1b1020" stroke-width="3" fill="none" stroke-linecap="round"/>`;
// A guitar lying across a player, neck up to the right; the cat's is mirrored.
const guitar = (body, x, y, neck) => `<g transform="translate(${x} ${y})"><path d="M8 -8 L${neck} ${-neck * .95}" stroke="#5a2f1c" stroke-width="8"/><path d="M${neck - 3} ${-neck * .95 + 2} l13 -13 7 7 -12 13Z" fill="#1b1020"/>
  <path d="M-30 -2 C-38 18 -18 32 -2 24 C8 20 10 26 22 14 C32 4 26 -6 18 -8 C10 -10 12 -18 2 -20 C-10 -22 -8 -10 -18 -12 C-26 -13 -28 -8 -30 -2Z" fill="${body}"/><path d="M-14 8 L${neck} ${-neck * .95}" stroke="#fff" stroke-width="1.6"/><rect x="-9" y="-6" width="6" height="16" rx="2" transform="rotate(-38 -6 2)" fill="#1b1020"/></g>`;
function drawScene(id) {
  const arm = (limb, x, y, d, stick) => `<g class="limb" data-limb="${limb}" style="transform-origin:${x}px ${y}px"><path d="${stick}" stroke="#f7dcae" stroke-width="4.5" stroke-linecap="round"/><path d="${d}" stroke="var(--octo)" stroke-width="13" stroke-linecap="round" fill="none"/></g>`;
  document.getElementById('scene').innerHTML = BACKDROPS[id]() + `
  <g class="player" data-player="keys"><ellipse cx="70" cy="262" rx="60" ry="8" fill="#0003"/>
    <g class="bob"><path d="M36 250 C28 190 40 150 70 150 C100 150 112 190 104 250Z" fill="var(--cat)"/>
      <path d="M36 118 L36 76 L60 92 H80 L104 76 L104 118 C104 146 36 146 36 118Z" fill="var(--cat)"/><path d="M42 98 L42 86 L52 93Z M98 98 L98 86 L88 93Z" fill="#ff9d9d"/>
      ${face(70, 112, 15, 8)}<path d="M66 122 h8 l-4 5Z" fill="#1b1020"/><path d="M70 127 q-6 6 -11 1 M70 127 q6 6 11 1 M34 120 L16 116 M34 126 L18 128 M106 120 L124 116 M106 126 L122 128" stroke="#1b1020" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
    <g class="withKeys"><path d="M34 208 L104 262 M106 208 L36 262" stroke="#1b1020" stroke-width="6"/><rect x="8" y="188" width="124" height="22" rx="5" fill="#1b1020"/><rect x="13" y="191" width="114" height="11" fill="#fff"/>${row(13, i => `<path d="M${21 + i * 8.2} 191 v${i % 7 === 2 || i % 7 === 6 ? 0 : 7}" stroke="#1b1020" stroke-width="4"/>`)}
      <g class="limb" data-limb="pawL"><path d="M42 158 C28 168 34 176 36 186" stroke="var(--cat)" stroke-width="15" stroke-linecap="round" fill="none"/><ellipse cx="37" cy="188" rx="12" ry="8" fill="#fff"/></g>
      <g class="limb" data-limb="pawR"><path d="M98 158 C112 168 106 176 104 186" stroke="var(--cat)" stroke-width="15" stroke-linecap="round" fill="none"/><ellipse cx="103" cy="188" rx="12" ry="8" fill="#fff"/></g></g>
    <g class="withGuitar"><path d="M52 250 V262 M88 250 V262" stroke="var(--cat)" stroke-width="16" stroke-linecap="round"/>
      <g transform="translate(140 0) scale(-1 1)">${guitar('var(--guitar)', 62, 206, 46)}</g><path d="M42 164 C22 164 26 172 32 178" stroke="var(--cat)" stroke-width="14" stroke-linecap="round" fill="none"/>
      <g class="limb" data-limb="strum" style="transform-origin:100px 164px"><path d="M100 164 C118 180 106 200 88 206" stroke="var(--cat)" stroke-width="14" stroke-linecap="round" fill="none"/><circle cx="86" cy="207" r="8" fill="#fff"/></g></g>
  </g>
  <g class="player" data-player="drums"><ellipse cx="200" cy="264" rx="98" ry="9" fill="#0003"/>
    <path d="M112 182 L104 262 M112 182 L122 262 M290 160 V262 M290 230 L276 262 M290 230 L304 262 M152 222 L140 262 M152 222 L166 262" stroke="#1b1020" stroke-width="3.5"/>
    <g class="bob"><path d="M154 128 C140 44 260 44 246 128 C246 150 236 168 200 168 C164 168 154 150 154 128Z" fill="var(--octo)"/><circle cx="176" cy="80" r="6" fill="#fff5"/><circle cx="190" cy="72" r="4" fill="#fff5"/>
      ${face(200, 116, 19, 11)}<path d="M190 138 q10 10 20 0" stroke="#1b1020" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <path d="M170 156 C150 190 176 214 158 240 C150 254 134 250 138 240 M230 156 C250 190 224 214 242 240 C250 254 266 250 262 240" stroke="var(--octo)" stroke-width="13" fill="none" stroke-linecap="round"/>
    <g class="limb" data-limb="tomDrum"><rect x="228" y="202" width="48" height="36" rx="5" fill="var(--kit)"/><ellipse cx="252" cy="202" rx="24" ry="7" fill="#fff"/><path d="M232 238 V262 M272 238 V262" stroke="#1b1020" stroke-width="3.5"/></g>
    <g class="limb" data-limb="kickDrum" style="transform-origin:200px 228px"><circle cx="200" cy="228" r="36" fill="var(--kit)"/><circle cx="200" cy="228" r="29" fill="#fff"/><path d="M200 210 l5 12 13 1 -10 9 3 13 -11 -7 -11 7 3 -13 -10 -9 13 -1Z" fill="var(--kit)"/></g>
    <g class="limb" data-limb="snareDrum"><rect x="130" y="204" width="44" height="18" rx="4" fill="var(--kit)"/><ellipse cx="152" cy="204" rx="22" ry="6" fill="#fff"/></g>
    <g class="limb" data-limb="hatPlate" style="transform-origin:112px 182px"><ellipse cx="112" cy="185" rx="25" ry="5" fill="#d99a1c"/><ellipse cx="112" cy="179" rx="25" ry="5" fill="#ffd257"/></g>
    <g class="limb" data-limb="ridePlate" style="transform-origin:290px 160px"><ellipse cx="290" cy="160" rx="32" ry="7" transform="rotate(12 290 160)" fill="#ffd257"/><circle cx="290" cy="156" r="5" fill="#d99a1c"/></g>
    ${arm('hat', 164, 134, 'M164 134 C140 126 130 138 134 156', 'M134 156 L120 176')}${arm('snare', 170, 152, 'M170 152 C152 154 144 166 154 178', 'M154 178 L156 201')}
    ${arm('ride', 236, 134, 'M236 134 C258 118 272 124 270 138', 'M270 138 L284 154')}${arm('tom', 230, 152, 'M230 152 C250 154 258 166 246 178', 'M246 178 L250 199')}
  </g>
  <g class="player" data-player="bass"><ellipse cx="334" cy="262" rx="56" ry="8" fill="#0003"/>
    <g class="bob"><path d="M296 252 C284 190 300 148 334 148 C368 148 384 190 372 252Z" fill="var(--bear)"/><path d="M314 252 C308 206 318 176 334 176 C350 176 360 206 354 252Z" fill="#fff3"/>
      <circle cx="308" cy="88" r="12" fill="var(--bear)"/><circle cx="360" cy="88" r="12" fill="var(--bear)"/><circle cx="308" cy="88" r="6" fill="#0003"/><circle cx="360" cy="88" r="6" fill="#0003"/>
      <ellipse cx="334" cy="116" rx="37" ry="33" fill="var(--bear)"/><ellipse cx="334" cy="128" rx="17" ry="12" fill="#ffe8cf"/><ellipse cx="334" cy="122" rx="6" ry="4.5" fill="#1b1020"/><path d="M334 126 v5 q-5 5 -9 1 M334 131 q5 5 9 1" stroke="#1b1020" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${face(334, 108, 16, 6.5)}</g>
    <path d="M314 250 V260 M354 250 V260" stroke="var(--bear)" stroke-width="18" stroke-linecap="round"/>
    ${guitar('var(--bassguitar)', 328, 212, 46)}<path d="M366 164 C382 164 384 170 374 172" stroke="var(--bear)" stroke-width="15" stroke-linecap="round" fill="none"/>
    <g class="limb" data-limb="pluck" style="transform-origin:302px 166px"><path d="M302 166 C282 184 294 204 316 210" stroke="var(--bear)" stroke-width="15" stroke-linecap="round" fill="none"/></g>
  </g>`;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MOVES = { hat: 13, snare: 13, ride: -13, tom: -13, strum: -16, pluck: 12 }; // degrees, lifted after the hit
function moveLimb(limb, ms = 170) {
  const e = document.querySelector(`[data-limb="${limb}"]`); if (!e || calm.matches) return;
  const by = MOVES[limb];
  const frames = by ? [{ transform: 'rotate(0deg)' }, { transform: `rotate(${by}deg)` }, { transform: 'rotate(0deg)' }]
    : limb === 'kickDrum' ? [{ transform: 'scale(1.09)' }, { transform: 'scale(1)' }]
    : /Plate$/.test(limb) ? [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0deg)' }]
    : [{ transform: 'translateY(4px)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }];
  e.getAnimations().forEach(a => a.cancel()); e.animate(frames, { duration: ms, easing: 'ease-out' });
}
function bob(ms) {
  if (calm.matches) return;
  document.querySelectorAll('.player:not(.off) .bob').forEach(e => e.animate([{ transform: 'translateY(3px)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], { duration: Math.min(ms, 600), easing: 'ease-out' }));
}
const drumLimb = inst => { // which arm plays a sound, and what it lands on
  const n = +inst.split('-')[1];
  return n === 36 ? ['kickDrum'] : [37,38,39,40].includes(n) ? ['snare', 'snareDrum'] : [42,44,46,70].includes(n) ? ['hat', 'hatPlate'] : [49,51].includes(n) ? ['ride', 'ridePlate'] : ['tom', 'tomDrum'];
};
