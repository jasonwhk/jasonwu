// The picture above the chart: the valley, the dish and Pip.
// Everything is drawn 400 units tall. The width follows the window, so the
// dish and Pip are placed separately and the hills simply run off both sides.
const Scene = (() => {
  const H = 400;
  let s = 7;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const mirror = (g) => g + `<g transform="scale(-1 1)">${g}</g>`;
  const v = (name) => `style="fill:var(--${name})"`;

  function hill(base, waves) {
    const y = (x) =>
      base + waves.reduce((sum, [a, l, p]) => sum + a * Math.sin(x / l + p), 0);
    let d = "M-1500 520";
    for (let x = -1500; x <= 1500; x += 20) d += `L${x} ${y(x).toFixed(1)}`;
    return { y, d: d + "L1500 520Z" };
  }
  const far = hill(248, [[26, 190, 1], [11, 71, 0.4]]);
  const mid = hill(290, [[20, 150, 3.4], [8, 57, 1]]);
  const near = hill(338, [[12, 210, 0.6], [4, 48, 2]]);

  const fir = (x, y, k, lit, dark) =>
    `<g transform="translate(${x} ${y.toFixed(1)}) scale(${k.toFixed(2)})"><path ${v(dark)} d="M0-74L14-46H8L21-24H13L27 4H-27L-13-24H-21L-8-46H-14Z"/><path ${v(lit)} d="M0-74L-14-46H-8L-21-24H-13L-27 4H-6L-9-24-3-46Z"/></g>`;
  const oak = (x, y, k, lit, dark) =>
    `<g transform="translate(${x} ${y.toFixed(1)}) scale(${k.toFixed(2)})"><path ${v(dark)} d="M-4-20h8V6h-8Z"/><path ${v(dark)} d="M0-66C20-68 32-52 28-36 27-20 12-12 0-14-14-12-28-20-28-36-31-52-18-68 0-66Z"/><path ${v(lit)} d="M0-66C-18-68-31-52-28-36-28-24-20-17-11-15-20-34-12-54 0-66Z"/></g>`;
  function wood(h, n, size, lit, dark, gap) {
    let out = "";
    for (let i = 0; i < n; i++) {
      const x = Math.round(-1450 + (2900 * (i + rand() * 0.9)) / n);
      if (gap && Math.sin(x / 130 + 1) > 0.35) continue;
      const draw = rand() > 0.3 ? fir : oak;
      out += draw(x, h.y(x) + 6, size * (0.7 + rand() * 0.6), lit, dark);
    }
    return out;
  }

  function stars() {
    let out = "";
    for (let i = 0; i < 230; i++)
      out += `<circle cx="${Math.round(rand() * 2800 - 1400)}" cy="${Math.round(rand() ** 1.3 * 270)}" r="${(0.6 + rand() ** 4 * 2.2).toFixed(1)}"/>`;
    return out;
  }
  // Cosmic clocks: a long exposure of the sky turning round the pole.
  function trails() {
    let out = "";
    for (let i = 0; i < 74; i++) {
      const r = 14 + i * 12 + rand() * 8;
      const a = rand() * 6.28;
      const b = a + 0.55 + rand() * 0.5;
      const at = (q) => `${(r * Math.cos(q)).toFixed(1)} ${(r * Math.sin(q)).toFixed(1)}`;
      for (const turn of [0, 2.1, 4.2])
        out += `<path d="M${at(a + turn)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${at(b + turn)}" stroke="${["#fff", "#ffd9a0", "#e8b6ff"][i % 3]}" stroke-width="${(0.8 + rand() * 1.5).toFixed(1)}" opacity="${(0.35 + rand() * 0.6).toFixed(2)}"/>`;
    }
    return out;
  }
  const cloud = (x, y, k) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path ${v("cloud")} d="M-92 20C-112 20-112-8-88-8-86-34-50-40-38-22-24-52 26-50 32-20 50-34 78-22 74-2 100-4 100 20 82 20Z"/><path ${v("cloudlow")} d="M-92 20C-105 20-109 8-103 0-90 12-60 8-46 10-20 14 40 0 94 6 97 14 92 20 82 20Z"/></g>`;

  // One extra landmark for each chapter.
  const props = [
    // Sunrise
    `<g transform="translate(185 206)"><circle r="118" fill="#fff3c4" opacity=".28"/><circle r="82" fill="#fff3c4" opacity=".4"/><circle r="54" fill="#fff6d6"/></g>${cloud(-160, 96, 0.55)}${cloud(170, 66, 0.5)}${cloud(590, 112, 0.9)}`,
    // The transmitter and the last train home
    `<path transform="translate(140 118)" d="M-6-32A33 33 0 1 0 31 10 27 27 0 0 1-6-32Z" fill="#ffe9bd"/>${cloud(500, 112, 0.8)}`,
    `<g id="trails" transform="translate(90 96)" fill="none" stroke-linecap="round">${trails()}</g>`,
    `<circle cx="190" cy="112" r="38" fill="#fff4b8"/>${cloud(-150, 118, 0.6)}${cloud(232, 136, 0.62)}${cloud(590, 130, 1)}`,
    // The Milky Way and some meteors
    `<g transform="rotate(-24 0 120)"><path fill="#ff9fb4" opacity=".2" d="M-1500 60C-800 0-500 130-100 70S700 10 1500 90V210C900 150 500 250 60 190S-900 240-1500 170Z"/><path fill="#ffd7c9" opacity=".25" d="M-1500 96C-800 50-480 160-80 104S700 60 1500 124V170C900 126 500 206 60 156S-900 190-1500 140Z"/></g><g class="meteors" stroke="#fff" stroke-linecap="round" stroke-width="3"><path d="M-300 60l-70 38M-120 26l-46 25M330 90l-84 46M520 30l-52 28"/></g>`,
  ];
  // Things standing on the hills.
  const train = `<g class="train"><path d="M-74 0V-16Q-74-22-68-22H60Q74-20 80 0Z" fill="#ff5a4f"/><path d="M-74-4H79L80 0H-74Z" fill="#fff" opacity=".7"/><path d="M-66-17h14v8h-14zM-46-17h14v8h-14zM-26-17h14v8h-14zM-6-17h14v8H-6zM14-17h14v8H14zM34-17h14v8H34zM55-17h6q7 2 10 8H55z" fill="#ffe89a"/></g>`;
  const mast = `<g transform="translate(0 262)" stroke="#fbe3ff" fill="none" stroke-width="2.6"><path d="M-22 20L0-128 22 20M-18-6 14-32-10-58 7-82-4-104M18-6-14-32 10-58-7-82 4-104M0-128V-154"/><circle class="blink" cy="-156" r="5" fill="#ff4d5e" stroke="none"/><g class="blink" stroke="#ff8d97" stroke-width="3" stroke-linecap="round"><path d="M12-168a17 17 0 0 1 0 24M22-178a31 31 0 0 1 0 44M-12-168a17 17 0 0 0 0 24M-22-178a31 31 0 0 0 0 44"/></g></g>`;
  const post = `<g transform="translate(0 340)"><path d="M-4-20h8V20h-8Z" fill="#5b3a2c"/><path d="M-24-62Q-24-76-10-76H10Q24-76 24-62V-18H-24Z" fill="#ffcf33"/><path d="M8-76Q24-76 24-62V-18H8Z" fill="#e6a51c"/><path d="M-16-58H14v6H-16Z" fill="#4b2a18"/><path d="M-10-66 10-72 14-54-7-49Z" fill="#fff" transform="translate(0 -8)"/></g>`;

  // The dish points straight up here and turns about 0,0.
  const ribs = [-122, -84, -44, 0, 44, 84, 122]
    .map((x) => `M${x} ${-74 + 27 * Math.sqrt(1 - (x / 150) ** 2)}Q${x * 0.82} ${8 - Math.abs(x) * 0.18} ${x * 0.14} 30`)
    .join("");
  const seams = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    return `M0-58L${(142 * Math.cos(a)).toFixed(1)} ${(-74 + 25 * Math.sin(a)).toFixed(1)}`;
  }).join("");
  const antenna = `
    <g id="beam"><path d="M-13-196L-74-720H74L13-196Z" fill="url(#ray)"/><g id="rings" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M-58-590q58 16 116 0"/><path d="M-43-460q43 13 86 0"/><path d="M-29-330q29 10 58 0"/></g></g>
    <path d="M-86 0A86 86 0 0 0 86 0" fill="none" ${'style="stroke:var(--steel)"'} stroke-width="15"/>
    <path d="M-95 0A95 95 0 0 0 95 0" fill="none" ${'style="stroke:var(--steel)"'} stroke-width="7" stroke-dasharray="6 5"/>
    <path d="M-80 4L0-24 80 4M-46 66L0-24 46 66" fill="none" ${'style="stroke:var(--steel)"'} stroke-width="6"/>
    <path ${v("shell")} d="M-150-74C-126-6-62 32 0 32S126-6 150-74Z"/>
    <path ${v("shade")} d="M150-74C126-6 62 32 0 32-14 32-28 30-41 27 40 14 88-20 104-56Z"/>
    <path d="${ribs}" fill="none" ${'style="stroke:var(--steel)"'} stroke-width="2.5" opacity=".75"/>
    <path d="M-131-38Q0 44 131-38M-98-2Q0 50 98-2" fill="none" ${'style="stroke:var(--steel)"'} stroke-width="2.5" opacity=".75"/>
    <ellipse cy="-74" rx="152" ry="31" fill="#fff"/>
    <ellipse cy="-73" rx="143" ry="26" ${v("bowl")}/>
    <path ${v("bowllow")} d="M-143-73A143 26 0 0 1 60-96.500C-20-88-88-76-104-55-128-60-143-66-143-73Z"/>
    <g fill="none" stroke="#fff" opacity=".55"><path d="${seams}" stroke-width="1.5"/><ellipse cy="-70" rx="96" ry="17" stroke-width="1.5"/><ellipse cy="-65" rx="46" ry="8" stroke-width="1.5"/></g>
    <g fill="none" stroke-linecap="round" stroke-width="6"><path d="M-104-92L-9-190M104-92L9-190" ${'style="stroke:var(--steel)"'}/><path d="M-112-57L-10-184M112-57L10-184" stroke="#fff"/></g>
    <path d="M-19-206H19L15-176H-15Z" fill="#fff"/><path d="M5-206H19L15-176H5Z" ${v("shade")}/><path d="M-19-206H19V-198H-19Z" fill="#ff4d5e"/>
    <g id="source"><path d="M0-280l8 22 22 8-22 8-8 22-8-22-22-8 22-8Z" fill="#fff"/><circle cy="-250" r="27" fill="#fff" opacity=".25"/></g>`;
  const tower = `
    <ellipse cy="152" rx="122" ry="12" ${v("steel")} /><ellipse cy="149" rx="122" ry="11" fill="#fff" opacity=".85"/>
    <path d="M-96 150L-12 0M96 150L12 0M-84 128H84M-60 86H60M-84 128L42 54M84 128L-42 54M-36 44H36" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
    <path d="M96 150L12 0M84 128L-42 54" fill="none" ${'style="stroke:var(--shade)"'} stroke-width="8"/>
    <path d="M-26 112H26V152H-26Z" fill="#fff"/><path d="M8 112H26V152H8Z" ${v("shade")}/><path d="M-32 104H32V113H-32Z" fill="#ff4d5e"/><path d="M-18 121H-2V134H-18ZM12 121h9v31h-9Z" fill="#ffd84f"/>
    <circle r="19" fill="#fff"/><circle r="10" fill="#ff4d5e"/>`;

  // Pip. 0,0 is the middle of the face; the paper covers the body from y 150.
  const F = { fur: "#a3929f", low: "#7e6b80", dark: "#38223f", pale: "#fff5ea" };
  const pip = `
    <path d="M78 196C168 188 172 104 128 62" fill="none" stroke="${F.fur}" stroke-width="50" stroke-linecap="round"/>
    <path d="M78 196C168 188 172 104 128 62" fill="none" stroke="${F.dark}" stroke-width="50" stroke-dasharray="17 23"/>
    <path d="M128 62h.1" stroke="${F.dark}" stroke-width="50" stroke-linecap="round"/>
    <path d="M-98 210C-104 116-62 62 0 62S104 116 98 210Z" fill="#ff5a4f"/>
    <path d="M98 210C104 116 62 62 0 62 44 92 58 150 54 210Z" fill="#d93a4c"/>
    <path d="M0 80V210" stroke="#ffd84f" stroke-width="5" stroke-dasharray="6 4"/>
    <path d="M-64 72C-40 108 40 108 64 72L58 100C30 126-30 126-58 100Z" fill="#ffcf33"/><path d="M64 72L58 100C44 112 26 119 8 120 30 112 40 100 44 90Z" fill="#e7a21d"/>
    <g id="head">
      <g class="ear">${`<path d="M-84-34C-100-78-88-104-76-104-58-102-36-86-26-66Z" fill="${F.fur}"/><path d="M-76-46C-84-74-80-90-74-90-62-88-50-78-42-68Z" fill="${F.dark}"/><path d="M-70-50C-75-68-73-78-70-78-62-76-55-70-50-64Z" fill="#f08a9b"/>`}</g>
      <g transform="scale(-1 1)"><g class="ear2"><path d="M-84-34C-100-78-88-104-76-104-58-102-36-86-26-66Z" fill="${F.low}"/><path d="M-76-46C-84-74-80-90-74-90-62-88-50-78-42-68Z" fill="${F.dark}"/><path d="M-70-50C-75-68-73-78-70-78-62-76-55-70-50-64Z" fill="#f08a9b"/></g></g>
      <path d="M0-80C54-80 86-50 94-8 98 4 112 14 128 18 120 28 108 32 100 32 104 40 110 44 114 48 100 54 84 52 76 50 56 74 28 84 0 84S-56 74-76 50C-84 52-100 54-114 48-110 44-104 40-100 32-108 32-120 28-128 18-112 14-98 4-94-8-86-50-54-80 0-80Z" fill="${F.fur}"/>
      <path d="M0-80C54-80 86-50 94-8 98 4 112 14 128 18 120 28 108 32 100 32 104 40 110 44 114 48 100 54 84 52 76 50 56 74 28 84 0 84 40 60 66 20 58-20 52-50 30-72 0-80Z" fill="${F.low}"/>
      ${mirror(`<path d="M0-26C-14-46-50-52-80-26-92-12-98 6-116 18-104 24-96 24-90 24-94 34-98 38-102 43-90 46-80 44-72 40-54 66-26 76 0 76Z" fill="${F.pale}"/>
      <path d="M-9-8C-24-34-64-36-82-8-88 4-94 12-100 19-84 26-70 34-54 38-30 38-13 22-9-8Z" fill="${F.dark}"/>`)}
      <path d="M0-80C-9-60-12-34-8-6L-10 24H10L8-6C12-34 9-60 0-80Z" fill="${F.dark}"/>
      <path d="M0 18C24 18 42 34 38 52 34 68 16 74 0 74S-34 68-38 52C-42 34-24 18 0 18Z" fill="${F.pale}"/>
      <ellipse cx="-62" cy="46" rx="13" ry="7" fill="#ff8f92"/><ellipse cx="62" cy="46" rx="13" ry="7" fill="#ff8f92"/>
      <g class="open">${[-44, 44].map((x) => `<g transform="translate(${x} 4)"><circle r="18" fill="#fff"/><g class="pupil"><circle r="13" fill="#5a2c17"/><circle r="8.500" fill="#1d0d1c"/><circle cx="-5" cy="-6" r="4.500" fill="#fff"/><circle cx="5" cy="5" r="2" fill="#fff"/></g></g>`).join("")}</g>
      <path class="shut" d="M-60 6Q-44-14-28 6M28 6Q44-14 60 6" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      <path d="M-15 25C-12 17 12 17 15 25 14 35 6 39 0 40-6 39-14 35-15 25Z" fill="${F.dark}"/><path d="M-8 24Q-3 21 3 23" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>
      <path class="calm" d="M-13 50Q-6 57 0 49 6 57 13 50" fill="none" stroke="${F.dark}" stroke-width="4.500" stroke-linecap="round"/>
      <g class="grin"><path d="M-17 47Q0 53 17 47 15 70 0 70T-17 47Z" fill="${F.dark}"/><path d="M-9 63Q0 54 9 63 6 70 0 70T-9 63Z" fill="#ff7a80"/></g>
      <path class="oops" d="M-10 57Q-5 49 0 55T10 54" fill="none" stroke="${F.dark}" stroke-width="4.500" stroke-linecap="round"/>
      <path d="M-101 2C-112-122 112-122 101 2" fill="none" stroke="#ffcf33" stroke-width="13"/><path d="M20-90C74-84 106-50 101 2" fill="none" stroke="#e7a21d" stroke-width="13"/>
      <rect x="-122" y="-24" width="32" height="62" rx="15" fill="#ffcf33"/><rect x="-100" y="-20" width="14" height="54" rx="7" fill="${F.dark}"/>
      <rect x="90" y="-24" width="32" height="62" rx="15" fill="#e7a21d"/><rect x="86" y="-20" width="14" height="54" rx="7" fill="${F.dark}"/>
    </g>`;
  const finger = (x, y, r) =>
    `<path d="M${x} ${y - 10}V${y + 7}" stroke="${F.dark}" stroke-width="13" stroke-linecap="round" transform="rotate(${r} ${x} ${y - 10})"/>`;
  const hand = finger(-98, 166, 24) + finger(-84, 170, 9) + finger(-70, 170, -6) + finger(-57, 165, -20) + `<path d="M-108 153C-106 134-50 134-48 153-52 168-104 168-108 153Z" fill="${F.dark}"/>`;
  const paws = `
    <path d="M-102 138C-100 116-60 110-52 140Z" fill="#ff5a4f"/><path d="M102 138C100 116 60 110 52 140Z" fill="#b92c43"/>
    <path d="M60 172L88 98 98 102 70 176 59 183Z" fill="#ffcf33"/><path d="M70 176L98 102 93.500 100 65 174Z" fill="#e7a21d"/><path d="M88 98 98 102 101 93 91 89Z" fill="#f08a9b"/><path d="M60 172 59 183 70 176Z" fill="#38223f"/>
    ${mirror(hand)}`;

  function draw() {
    return `<defs>
      <linearGradient id="skyfill" x2="0" y2="1"><stop style="stop-color:var(--top)"/><stop offset=".78" style="stop-color:var(--low)"/></linearGradient>
      <linearGradient id="ray" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>
    </defs>
    <rect id="sky" height="${H + 1}" fill="url(#skyfill)"/>
    <g class="wide"><g id="stars" fill="#fff">${stars()}</g>${props.map((p, i) => `<g class="ch ch${i}">${p}</g>`).join("")}
      <path d="${far.d}" ${v("far")}/>
      <path d="${mid.d}" ${v("mid")}/>${wood(mid, 74, 0.42, "midlit", "near", true)}
      <g class="ch ch1"><path d="M-1500 317H1500V520H-1500Z" ${v("mid")}/><path d="M-1500 317H1500" ${'style="stroke:var(--near)"'} stroke-width="4"/><g transform="translate(0 315)">${train}</g></g>
    </g>
    <g id="mast" class="ch ch1">${mast}</g>
    <g id="dish"><g id="antenna">${antenna}</g>${tower}</g>
    <g class="wide"><path d="${near.d}" ${v("near")}/></g>
    <g id="woodleft">${wood({ y: () => 356 }, 60, 1.25, "nearlit", "treedark", true)}</g>
    <g id="box" class="ch ch3">${post}</g>
    <g id="pip">${pip}</g>`;
  }

  let svg, hands, turned = 0;
  function layout() {
    const box = svg.getBoundingClientRect();
    if (!box.height) return;
    const W = (H * box.width) / box.height;
    const small = W < 760;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    hands.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.querySelector("#sky").setAttribute("width", W);
    svg.querySelectorAll(".wide").forEach((g) => g.setAttribute("transform", `translate(${W / 2})`));
    const dx = small ? W * 0.33 : W * 0.5;
    svg.querySelector("#dish").setAttribute("transform", `translate(${dx} ${small ? 248 : 226}) scale(${small ? 0.7 : 0.83})`);
    svg.querySelector("#woodleft").setAttribute("transform", `translate(${dx})`);
    svg.querySelector("#mast").setAttribute("transform", `translate(${small ? W * 0.56 : dx + 235})`);
    svg.querySelector("#box").setAttribute("transform", `translate(${small ? 34 : dx - 200})`);
    const px = small ? W - 138 : Math.min(W - 190, dx + 420);
    for (const g of [svg.querySelector("#pip"), hands.querySelector("g")])
      g.setAttribute("transform", `translate(${px} ${small ? 274 : 250}) scale(${small ? 0.84 : 1})`);
  }
  function aim(angle) {
    turned = angle;
    svg.querySelector("#antenna").setAttribute("transform", `rotate(${angle})`);
    svg.querySelectorAll(".pupil").forEach((p) => p.setAttribute("transform", `translate(${(-3 + angle / 20).toFixed(1)} -2)`));
  }
  function mood(name) {
    svg.dataset.mood = name;
  }
  return {
    aim,
    mood,
    chapter(i) {
      document.body.dataset.chapter = i;
    },
    // A found source blinks at its own rate.
    found(ms) {
      svg.style.setProperty("--beat", ms + "ms");
      mood("happy");
    },
    start(el, over) {
      svg = el;
      hands = over;
      svg.innerHTML = draw();
      hands.innerHTML = `<g><g transform="translate(0 -13)">${paws}</g></g>`;
      new ResizeObserver(layout).observe(svg);
      layout();
      aim(turned);
    },
  };
})();
