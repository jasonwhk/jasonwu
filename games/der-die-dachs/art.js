/* Pictures, all drawn as SVG text. */
const ART = (() => {
  // the badger, looking right, 120 x 84
  const badger = (cls = '') => `<svg class="badger ${cls}" viewBox="0 0 120 84" aria-hidden="true">
<path d="M8 52q-8-2-7-8 7-3 13 2z" fill="#4c5060"/>
<g class="legs" fill="#1d1a26"><rect x="17" y="56" width="15" height="24" rx="7"/><rect x="34" y="60" width="14" height="21" rx="7"/><rect x="56" y="60" width="14" height="21" rx="7"/><rect class="paw" x="70" y="56" width="15" height="24" rx="7"/></g>
<path d="M8 50q0-31 34-32 30-2 44 12 8 12 2 26-3 11-18 12H28Q8 69 8 50z" fill="#7d8294"/>
<path d="M10 56q18 8 40 6 26 0 38-8-3 14-18 14H28q-14 0-18-12z" fill="#1d1a26"/>
<path d="M18 31q14-11 34-10 14 0 24 4-20 0-34 4-14 3-24 2z" fill="#a4a9ba"/>
<ellipse cx="70" cy="24" rx="7" ry="8" fill="#1d1a26"/><ellipse cx="70.500" cy="24.500" rx="3.500" ry="4.500" fill="#e8b7b0"/>
<path d="M64 38q2-18 20-19 13 0 21 12l11 13q4 6-2 9-9 5-24 5-26 0-26-20z" fill="#fff"/>
<path d="M66 32q4-11 15-12 9 4 15 13 6 9 15 13-10 5-20 2-14-7-25-16z" fill="#1d1a26"/>
<path d="M65 40q9 14 25 16-10 3-18-2-7-5-7-14z" fill="#d5d8e2"/>
<circle cx="92" cy="38" r="4.200" fill="#fff"/><circle cx="93" cy="38" r="2.600" fill="#1d1a26"/><circle cx="94" cy="37" r=".9" fill="#fff"/>
<ellipse cx="114" cy="46" rx="5" ry="4.200" fill="#1d1a26"/><ellipse cx="113" cy="44.500" rx="1.800" ry="1" fill="#777d90"/>
<path d="M98 54q6 2 11-1" stroke="#1d1a26" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M66 25q2-17 18-17 14 1 17 15-17-5-35 2z" fill="#ffd23f"/><path d="M66 25q2-17 18-17-9 5-10 15z" fill="#e5a91c"/><path d="M62 27q20-9 42-3" stroke="#e5a91c" stroke-width="4" fill="none" stroke-linecap="round"/>
<circle cx="93" cy="14" r="6" fill="#fff6c9" stroke="#8a5a12" stroke-width="2.500"/></svg>`;

  const mole = `<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M14 108Q8 40 60 34q52 6 46 74z" fill="#3b3450"/><path d="M20 108q-4-52 30-68-18 28-14 68z" fill="#564d70"/><path d="M36 58q24-16 48 0" stroke="#fff" stroke-width="3" fill="none"/><circle cx="44" cy="60" r="11" fill="#cfe9ff" stroke="#1d1a26" stroke-width="4"/><circle cx="76" cy="60" r="11" fill="#cfe9ff" stroke="#1d1a26" stroke-width="4"/><circle cx="46" cy="61" r="3" fill="#1d1a26"/><circle cx="74" cy="61" r="3" fill="#1d1a26"/><path d="M60 66l13 13q-13 11-26 0z" fill="#f08a9b"/><ellipse cx="60" cy="72" rx="6" ry="4" fill="#ffc2cb"/><path d="M50 90q10 7 20 0" stroke="#1d1a26" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 104q0-20 18-18l4 6-6 3 7 4-7 4 5 5H6zM116 104q0-20-18-18l-4 6 6 3-7 4 7 4-5 5h20z" fill="#f5a9b4"/></svg>`;
  const toad = `<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M8 108Q4 58 60 52q56 6 52 56z" fill="#7b9a3b"/><path d="M26 108q-2-26 34-28 36 2 34 28z" fill="#d9dd8e"/><circle cx="36" cy="46" r="17" fill="#7b9a3b"/><circle cx="84" cy="46" r="17" fill="#7b9a3b"/><circle cx="36" cy="44" r="11" fill="#ffcf4a"/><circle cx="84" cy="44" r="11" fill="#ffcf4a"/><rect x="28" y="42" width="16" height="5" rx="2.500" fill="#1d1a26"/><rect x="76" y="42" width="16" height="5" rx="2.500" fill="#1d1a26"/><path d="M28 74q32 20 64 0" stroke="#3d5219" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#5c7628"><circle cx="20" cy="82" r="5"/><circle cx="100" cy="84" r="6"/><circle cx="60" cy="60" r="4"/><circle cx="106" cy="70" r="3"/><circle cx="16" cy="96" r="3"/></g><path d="M44 24l8-14 8 9 8-9 8 14z" fill="#ffd23f" stroke="#a06a10" stroke-width="2"/></svg>`;
  const weasel = `<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M34 108q-4-40 26-44 30 4 26 44z" fill="#c8733a"/><path d="M46 108q-2-30 14-32 16 2 14 32z" fill="#fff1df"/><circle cx="32" cy="24" r="10" fill="#c8733a"/><circle cx="88" cy="24" r="10" fill="#c8733a"/><circle cx="32" cy="25" r="5" fill="#f2b8a0"/><circle cx="88" cy="25" r="5" fill="#f2b8a0"/><path d="M24 40q2-24 36-24t36 24q0 18-18 28-18 8-36 0-18-10-18-28z" fill="#c8733a"/><path d="M34 54q12 0 18-10h16q6 10 18 10-6 16-26 18-20-2-26-18z" fill="#fff1df"/><path d="M22 36q38-12 76 0v10q-14 10-27 2l-6-5H55l-6 5q-13 8-27-2z" fill="#1d1a26"/><circle cx="41" cy="43" r="4.500" fill="#fff"/><circle cx="79" cy="43" r="4.500" fill="#fff"/><circle cx="43" cy="43" r="2.400" fill="#1d1a26"/><circle cx="77" cy="43" r="2.400" fill="#1d1a26"/><ellipse cx="60" cy="55" rx="5" ry="3.500" fill="#1d1a26"/><path d="M50 63q10 6 20-2" stroke="#1d1a26" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`;
  const bat = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10-2Q-26-22-48-12q8 6 6 16 8-4 13 2 5-5 11 0 4-5 8 0zM10-2Q26-22 48-12q-8 6-6 16-8-4-13 2-5-5-11 0-4-5-8 0z" fill="#6d5bb0"/><path d="M-11-14l3-10 7 6h2l7-6 3 10q3 8-1 16-10 8-20 0-4-8-1-16z" fill="#4a3c86"/><circle cx="-4.500" cy="-7" r="3" fill="#ffd23f"/><circle cx="4.500" cy="-7" r="3" fill="#ffd23f"/><circle cx="-4" cy="-7" r="1.300" fill="#1d1a26"/><circle cx="4" cy="-7" r="1.300" fill="#1d1a26"/><path d="M-4 1h8l-2 4-2-3-2 3z" fill="#fff"/></g>`;
  const bats = `<svg viewBox="0 0 120 110" aria-hidden="true">${bat(60, 84, 1.05)}${bat(34, 38, .68)}${bat(88, 42, .62)}</svg>`;

  const star = on => `<svg viewBox="0 0 20 20" class="star${on ? ' on' : ''}" aria-hidden="true"><path d="M10 1.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L10 15.100 4.700 18l1.100-6L1.400 7.800l6-.8z"/></svg>`;
  const icon = {
    map: '<path d="M4 5c5 0 4 7 8 7s3 7 8 7"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="19" r="2"/>', games: '<path d="M7 8h10a5 5 0 015 5c0 4-3 6-5 3l-1-1H8l-1 1c-2 3-5 1-5-3a5 5 0 015-5z"/><path d="M7 11v3M5.500 12.500h3M16 12.500h1"/>', larder: '<path d="M6 9h12l-1 11H7zM5 5h14v4H5z"/><path d="M10 13h4"/>', book: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>', speak: '<path d="M4 9v6h4l5 4V5L8 9zM16 9q2 3 0 6M18.500 6q4 6 0 12"/>', on: '<path d="M4 9v6h4l5 4V5L8 9zM17 8q3 4 0 8"/>', off: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[n]}</svg>`;

  // the hill above the burrow
  const hill = `<svg id="hill" viewBox="0 0 800 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd6e4"/><stop offset="1" stop-color="#d9f2e3"/></linearGradient><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc25a"/><stop offset="1" stop-color="#4f9f4b"/></linearGradient></defs>
<rect width="800" height="300" fill="url(#sk)"/><circle cx="600" cy="62" r="34" fill="#fff3b8"/>
<g fill="#fff" opacity=".9"><path d="M90 74q4-20 24-18 10-18 32-8 22-4 24 14 18 0 18 14H78q0-4 12-2z"/><path d="M660 118q4-14 18-12 8-12 24-6 16-2 18 10 12 0 12 10h-84z"/></g>
<path d="M0 214q120-70 260-30 130-70 290-14 130-44 250 16v114H0z" fill="#a8d9a2"/>
<g fill="#6fb08a"><path d="M40 214l22-62 22 62zM74 212l18-50 18 50zM700 206l22-66 22 66zM742 208l17-48 17 48z"/></g>
<g><path d="M536 178h70v36h-70z" fill="#fff"/><path d="M526 180l45-34 45 34z" fill="#c9453b"/><path d="M546 180v34M571 180v34M596 180v34M536 197h70M536 214l25-17M606 214l-25-17" stroke="#6b4632" stroke-width="4"/><path d="M564 197h14v17h-14z" fill="#6b4632"/></g>
<path d="M0 246q180-44 330-18 60-34 140 0 170-22 330 14v58H0z" fill="url(#hg)"/>
<path d="M322 246q14-46 78-48 64 2 78 48 4 30-78 30t-78-30z" fill="#8a4a2a"/><path d="M322 246q14-46 78-48-50 12-56 60-18-4-22-12z" fill="#a5623a"/><path d="M362 300q-2-66 38-68 40 2 38 68z" fill="#3a1c1c"/>
<g fill="#fff"><circle cx="150" cy="262" r="4"/><circle cx="230" cy="276" r="4"/><circle cx="560" cy="268" r="4"/><circle cx="690" cy="272" r="4"/></g><g fill="#d0264a"><circle cx="190" cy="270" r="5"/><circle cx="620" cy="278" r="5"/><circle cx="96" cy="280" r="5"/></g></svg>`;

  return { badger, boss: { a1: mole, a2: toad, b1: weasel, b2: bats }, star, stars: n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => star(i <= n)).join('')}</span>`, ic, hill };
})();
