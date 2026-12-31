// Cut-paper actors. Paint once at print resolution, then pose the articulated
// pieces each frame. All portraits share the same eye and shoulder anchors.
const ink = "#090f19",
  shadow = "#142632",
  flash = "#fff6ac",
  red = "#f14130",
  gold = "#ffb134",
  cold = "#81e6d7";
const styles = {
  spitter: ["#265552", "#61b877", "#cde886", "#61ad6e", "#236448"],
  dredger: ["#57302a", "#d35c1f", "#7fbbc4", "#498494", "#183e54"],
  relay: ["#1a4755", "#47c098", "#d6f7a7", "#75c78d", "#293869"],
  porter: ["#34465b", "#516a78", "#7dc0b1", "#416979", "#25404c"],
  rush: ["#823236", "#bc563a", "#c3bd91", "#897463", "#4b3843"],
  guard: ["#8e5425", "#ec9e31", "#a2cbb8", "#507880", "#2e454d"],
  chief: ["#4b3453", "#81505d", "#c1cc9e", "#71847b", "#414650"],
};
let c;
function p(d, fill, weight = 0, stroke = ink) {
  const shape = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(shape);
  }
  if (weight) {
    c.lineWidth = weight;
    c.strokeStyle = stroke;
    c.stroke(shape);
  }
}
function line(d, color = ink, w = 1) {
  p(d, null, w, color);
}
function dot(x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function glow(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  dot(x, y, r, g);
}
function mirror(fn) {
  c.save();
  fn();
  c.scale(-1, 1);
  fn();
  c.restore();
}
function element(x, y, w, h, fn, scale = 3) {
  const im = document.createElement("canvas");
  im.width = w * scale;
  im.height = h * scale;
  c = im.getContext("2d");
  c.scale(scale, scale);
  c.translate(-x, -y);
  c.lineJoin = "round";
  c.lineCap = "round";
  fn();
  // Weather the highlights with fine, irregular flecks of ink.
  c.globalCompositeOperation = "source-atop";
  let n = 313;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w * h * 0.083; i++) {
    c.fillStyle = i % 4 ? "#02091b36" : "#fffad331";
    c.fillRect(
      x + rand() * w,
      y + rand() * h,
      rand() ** 3 * 1.6 + 0.15,
      rand() * 0.83 + 0.14,
    );
  }
  return (ctx) => ctx.drawImage(im, x, y, w, h);
}
function head(kind, [coat, lit, skin, mid, dark]) {
  const cap = kind === "chief" || kind === "porter";
  p(
    "M-28 31L-36 29 -37 39 -33 46 -27 47 -22 60 -17 75 -5 81 12 79 21 70 27 47 34 44 38 32 29 32 28 11 19 2 -7 -1 -26 9Z",
    mid,
    3,
  );
  p(
    "M-28 9L-8 0 15 3 26 12 14 16 -12 12 0 16 -23 18 -25 25 -17 22 -21 29 -8 34 -3 32 -1 24 6 36 -4 44 -11 43 -20 47 -24 42 -26 37 -31 35 -32 40 -35 33 -28 34Z",
    skin,
  );
  p(
    "M28 15L14 17 20 24 12 23 5 31 16 34 9 39 15 43 23 42 17 50 12 48 18 58 16 71 8 77 19 72 26 48 29 42 33 37 29 39Z",
    dark,
  );
  p(
    "M-26 24L-7 29 -3 34 -8 42 -18 44 -25 39 -27 31 -20 30ZM5 32L8 28 25 21 21 29 28 30 22 40 14 43 7 39Z",
    ink,
  );
  p("M-23 23L-6 28 -4 32 -12 30 -21 28ZM6 30L15 22 26 20 13 27Z", skin);
  line(
    "M-15 17l11 5 12-1M-19 20l5 3M5 25l7-3M-3 31l-4-7M-22 44l5 3 8-3M10 44l8 1 4-2",
    dark,
    1.35,
  );
  p(
    "M-23 49L-16 51 -7 46 -1 49 6 46 14 48 23 44 18 54 14 67 5 73 -6 72 -14 66 -19 55Z",
    ink,
    1.2,
  );
  p("M-16 52Q-4 49 1 52L13 49 19 48 14 56 4 54 -4 57 -13 56Z", "#a44d43");
  p("M-12 66Q-7 59 0 63L9 60 13 64 6 70 -6 70Z", "#b83a39");
  for (let i = -3; i <= 3; i++) {
    const x = i * 4 - 1.6,
      y = 51 - Math.abs(i) * 0.45;
    p(
      "M" +
        x +
        " " +
        y +
        "l3 -.3 .5 " +
        (i === -2 ? 7 : 4 + (i & 1)) +
        " -2 .7Z",
      i % 3 ? "#e1cf9e" : flash,
      0.4,
    );
    if (i === 2) continue;
    p(
      "M" + x + " " + (70 - i * i * 0.58) + "l.4 -4 1 -1 1 1 .8 4Z",
      "#eee4bd",
      0.4,
    );
  }
  p("M-5 41L-2 35 1 32 5 42 7 47 1 45 -1 47 -7 46Z", ink);
  p(
    "M-21 51L-17 63 -18 56 -11 70 -5 76 -14 73ZM-7 73L-1 75 6 73 1 78 -7 77Z",
    skin,
  );
  line(
    "M-26 40l3 2 2 5M-20 47l3 3M25 42l-3 10 -3 4m-1 3-2 7M-20 36l2 5 3 1M-2 21l2 4M-23 28l-3 1",
    ink,
    1.3,
  );
  p(
    "M-21 43L-14 40 -17 46 -15 52 -22 62 -19 50ZM20 16L17 23 13 26 16 17Z",
    "#7e2833",
  );
  p(
    "M-28 30L-30 15 -26 6 -29 -4 -21 0 -18 -6 -11 -3 2 -9 1 -5 17 -4 31 6 27 8 32 11 28 27 23 17 18 14 19 19 6 10 -2 16 -5 11 -16 17 -14 12 -23 16Z",
    ink,
  );
  if (cap) {
    p("M-29 17L-41 7 -39 0 -22 -12 2 -16 29 -12 41 -4 33 6 26 16Z", coat, 3);
    p("M-39 3L-21 -10 6 -14 -7 -9 10 -8 -20 -6 -30 2 -9 1 -22 5 -33 7Z", lit);
    p("M-28 10L0 3 29 8 30 15 -25 19Z", kind === "chief" ? gold : red, 2);
    p("M-28 14Q0 6 28 13L20 21 5 23 -4 21 -20 22 -32 20Z", ink, 2);
    line("M-30 18Q-1 11 19 14", lit, 2);
    p("M-18 17L-8 15 -18 20 -29 20Z", mid);
    p("M-6 0L0 -4 7 0 6 7 0 12 -6 6Z", gold, 1.5);
    line("M-3 2H4M0 2v5", ink, 1.8);
    line("M-37 0L-21 -10 1 -14", cold, 1.5);
  } else if (kind === "guard" || kind === "dredger") {
    p(
      "M-33 20L-30 7 -24 -2 -12 -6 -11 -9 9 -9 12 -6Q30 -5 33 18L38 23 11 21 -12 23 -37 22Z",
      gold,
      3,
    );
    p("M9 -7L23 1 30 17 9 14 4 17ZM-29 15L-20 7 -24 14Z", coat);
    p("M-28 10L-20 0 -12 -2 -17 5Z", flash);
    line("M-12 -6l-1 11M9 -7l1 14M-32 19L6 15", ink, 1.5);
  } else {
    p(
      "M-26 11L-37 4 -24 6 -39 -9 -18 -4 -30 -17 -7 -10 -10 -21 13 -10 30 -16 29 -6 39 -2 28 8 17 5 10 8 -8 5 -16 13Z",
      ink,
    );
    line("M-30 -6L-12 0 -18 -7 -7 -2M-4 -14L9 -7", lit, 2);
  }
  for (const s of [-1, 1]) {
    const x = s * 14,
      y = s > 0 ? 33.5 : 35;
    glow(x, y, 14, "#ff401d");
    dot(x, y, 5.1, "#ff6a1a");
    dot(x, y, 3.8, flash);
    dot(x - 1, y - 1, 2, "white");
  }
  line("M-28 29l-1 6 -5 -2 2 7M-24 47l5 11M-15 69l4 4", cold, 1.4);
  line("M31 13L28 17 28 28M34 34L29 43 24 46 20 63", red, 2);
  if (kind === "spitter" || kind === "relay") {
    p("M-26 42L-12 45 0 42 13 44 24 40 22 63 8 79 -10 78 -22 60Z", ink, 3);
    mirror(() => {
      p("M15 48L29 44 34 56 26 69 14 64Z", dark, 2);
      line("M22 50l7 6M20 55l7 6", skin, 2);
    });
    dot(0, 62, 14, mid);
    dot(0, 62, 11, ink);
    dot(0, 62, 8, "#a4ff28");
    glow(0, 62, 19, "#9aff40");
    dot(0, 62, 4, flash);
  }
  if (kind === "chief" || kind === "dredger") {
    // Cast-iron jaw and carriage couplings.
    p(
      "M-28 43L-17 45 -7 55 6 55 19 43 29 44 24 65 15 79 3 85 -12 81 -23 67Z",
      ink,
      2,
    );
    p(
      "M-25 46L-20 47 -12 58 11 58 20 47 26 46 21 61 10 69 -11 69 -22 60Z",
      gold,
      1.8,
    );
    p(
      "M-18 54L-14 68 -5 76 8 77 17 65 21 53 24 59 16 76 4 82 -14 77 -23 59Z",
      "#714452",
      1,
    );
    for (let i = -2; i <= 2; i++) line("M" + i * 5 + " 61l0 10", ink, 3);
    mirror(() => {
      p("M21 25L35 25 38 42 27 50 21 40Z", shadow, 2);
      dot(30, 36, 4, red);
      dot(30, 36, 2, flash);
      line("M-5 25L20 16 28 17", gold, 2.4);
    });
  }
}
function jacket(kind, [coat, lit, skin, mid, dark]) {
  p(
    "M-15 43L-20 71 -47 78 -60 96 -53 119 -47 114 -39 127 -37 159 -44 177 -26 171 -9 179 -5 171 6 176 27 170 45 178 39 155 43 118 48 109 55 113 61 89 47 74 17 68 13 49Z",
    coat,
    4,
  );
  p(
    "M-49 81L-20 71 -27 85 -18 88 -28 90 -44 88 -35 99 -45 97 -54 111 -57 94Z",
    lit,
  );
  p("M-17 52L-19 75 -4 101 19 70 14 48Z", dark, 2);
  p(
    "M-50 90L-41 114 -27 121 -39 119 -35 133 -20 146 -34 141 -32 155 -19 159 -31 165 17 159 32 169 39 157 33 146 38 123 31 127 43 104 48 93 23 105 13 98 0 130 -15 105 -31 105Z",
    shadow,
  );
  p(
    "M-32 114L-8 119 -4 145 -23 135 -29 132ZM4 121L32 112 27 131 15 138 4 147Z",
    coat,
    1.6,
  );
  line(
    "M-29 120l14 7 8-4M7 126l8 1 15-10M-2 118v42M-37 99l5 7m-6-2 3 5M41 88l-9 11",
    ink,
    2,
  );
  for (let y = 121; y < 159; y += 11) dot(1, y, 1.4, gold);
  p("M-28 74L-18 68 -5 90 19 67 28 72 -1 122Z", ink, 2);
  p(
    "M-28 72L-23 68 -9 84 -3 111 -21 98 -16 91 -27 89ZM21 67L10 84 -2 115 24 92 20 89 29 86Z",
    lit,
    2,
  );
  p("M-11 84L6 85 1 93 3 105 -3 114 -7 94Z", red, 1.5);
  p("M-35 104l17 3 2 5 -18 -3Z", gold, 1);
  p("M-38 159L36 155 39 165 -39 169Z", ink, 2);
  p("M-10 159L8 158 9 166 -10 167Z", "#958569", 1);
  line("M-48 80l11-3M-55 87l-3 9 4 11M-37 120l2 8M-34 138l1 7", cold, 1.8);
  line("M28 71l18 5 8 8M40 118l-4 30", red, 2);
  if (kind === "guard" || kind === "chief")
    mirror(() => {
      p("M21 71L38 73 19 142 6 148Z", kind === "chief" ? gold : lit, 2);
      line("M26 92l8 2m-13 12 9 2", flash, 5);
    });
  if (kind === "chief")
    mirror(() => {
      p("M26 72L52 64 62 68 71 86 44 92 20 88Z", ink, 3);
      p("M33 75L53 68 61 71 65 78 46 84Z", lit);
      line("M31 85L66 82M47 89l-1 10m5-10 1 8m4-8 2 10m3-11 4 8", gold, 3);
    });
}
function sleeve([coat, lit, skin, mid, dark]) {
  p(
    "M-14 -4L-8 -14 5 -15 15 -6 14 21 18 36 11 33 7 46 -5 37 -14 43 -12 31 -19 30Z",
    coat,
    3,
  );
  p("M-13 1L-7 -11 7 -12 11 0 -3 18 -10 14 -6 30 -16 28Z", lit);
  p("M-9 23L12 3 9 15 1 21 10 18 8 29 16 32 -3 34Z", shadow);
  line("M-16 6l1-8 5-9", cold, 1.5);
}
function claw([coat, lit, skin, mid, dark]) {
  p(
    "M-8 -4L-14 -20 -17 -38 -24 -47 -29 -59 -38 -59 -35 -66 -26 -67 -15 -56 -10 -53 -21 -75 -20 -86 -14 -91 -14 -78 -3 -64 -5 -91 0 -101 9 -103 3 -91 6 -68 13 -86 21 -92 27 -89 20 -82 16 -61 25 -72 34 -73 38 -68 30 -67 24 -54 20 -41 10 -30 12 -10 6 5Z",
    mid,
    3,
  );
  p(
    "M-8 -5L-12 -20 -14 -40 -23 -49 -28 -60 -35 -61 -28 -65 -16 -54 -10 -51 -5 -42 -10 -43 -6 -33Z",
    skin,
  );
  p(
    "M-15 -57L-19 -73 -19 -84 -16 -85 -16 -76 -4 -60 0 -47ZM0 -52L-2 -90 2 -96 1 -79 8 -54ZM9 -62L16 -84 22 -87 18 -81 14 -61 10 -50Z",
    skin,
  );
  p(
    "M-10 -51L-1 -46 8 -48 14 -57 21 -55 18 -42 6 -31 9 -14 -1 -3 0 -28 -5 -39 6 -35 -4 -44Z",
    dark,
  );
  line(
    "M-9 -43L-4 -47M-5 -54l4 6 9-4m-14 16 7 3M4 -27l-4 17M-15 -70l4 2M0 -74h4M16 -66l-4 1",
    ink,
    1.6,
  );
  line("M-14 -38l2 14M-18 -81v7l4 7M-2 -86l2 19M13 -75l3-7", cold, 1.6);
  line("M22 -51l-4 9 -8 11M21 -73l-1 8", red, 1.8);
}
function leg([coat, lit]) {
  p(
    "M-13 -6L17 -6 17 18 10 44 15 53 9 86 18 94 18 105 -15 106 -18 94 -12 84 -14 62 -20 57 -17 39Z",
    shadow,
    3,
  );
  p(
    "M-11 2L8 1 -8 25 6 19 -13 41 6 37 -1 47 -13 49 -6 56 -12 79 -16 57Z",
    coat,
  );
  p("M-12 85L8 81 11 88 17 93 22 104 10 109 -16 109 -17 99Z", ink, 2);
  line("M-13 8l-1 14M-16 48l5-3M-11 97l7-5 16 3", lit, 3);
  line("M16 17l-7 23M11 55l-5 24", red, 1);
}
function engine() {
  // An articulated pair of mechanical talons taken from the wreck.
  p("M0 0L13 -12 56 -4 84 -40 98 -32 70 15 28 17Z", shadow, 4);
  p("M17 -7L61 1 77 -25 83 -18 66 8 24 11Z", "#946352", 2);
  line("M24 -5L52 0M63 -6l14 -19", gold, 3);
  dot(63, 5, 13, ink);
  dot(63, 5, 9, "#694947");
  dot(63, 5, 4, red);
  p(
    "M86 -39L71 -57 79 -80 85 -59 94 -53 100 -67 100 -86 112 -68 108 -47 98 -33Z",
    ink,
    3,
  );
  p(
    "M90 -40L75 -58 79 -73 79 -56ZM97 -38L106 -58 103 -76 109 -65 105 -49Z",
    "#d8ceb0",
  );
  dot(92, -39, 12, ink);
  dot(92, -39, 7, red);
  dot(92, -39, 4, flash);
}
const sprites = {};
function parts(k) {
  const a = styles[k];
  return (sprites[k] ??= {
    engine: ["chief", "relay", "dredger"].includes(k)
      ? element(-8, -90, 128, 118, engine)
      : null,
    head: element(-47, -25, 94, 110, () => head(k, a), 6),
    coat: element(-78, 38, 156, 150, () => jacket(k, a)),
    leg: element(-24, -11, 52, 124, () => leg(a)),
    claw: element(-43, -110, 88, 122, () => claw(a), 4),
    sleeve: element(-24, -21, 48, 72, () => sleeve(a)),
  });
}
export function drawActor(
  ctx,
  kind,
  t,
  {
    lunge = 0,
    hurt = 0,
    run = 1,
    title = false,
    dead = 0,
    armor = false,
    bank = 0,
    crouch = 0,
    air = 0,
  } = {},
) {
  const b = parts(kind),
    fast = kind === "rush",
    boss = ["chief", "dredger", "relay"].includes(kind);
  const step = Math.sin(t * (fast ? 9 : 5.7)),
    sway = step * run;
  const bend = bank - 0.1 + 0.125 * sway + 0.29 * lunge - 0.44 * hurt;
  ctx.save();
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.translate(d * (18 + air * 6 + crouch * 14), 164);
    ctx.rotate(-d * (0.11 + air * 0.48 + crouch * 0.52) + sway * 0.11);
    ctx.scale(d, 1 - 0.16 * Math.max(0, d * sway) - crouch * 1.14 - air * 0.25);
    b.leg(ctx);
    ctx.restore();
  }
  if (boss) {
    for (const d of [-1, 1]) {
      ctx.save();
      ctx.translate(d * 10, 100);
      ctx.scale(d, 1);
      ctx.rotate(0.07 * Math.sin(t * 4 + d) - lunge * 0.4);
      b.engine(ctx);
      ctx.rotate(1.05 - 0.23 * Math.sin(t * 3));
      b.engine(ctx);
      ctx.restore();
    }
  }
  ctx.translate(0, 164);
  ctx.rotate(bend + dead * 0.5);
  ctx.translate(0, -164 + Math.abs(sway) * 3);
  function arm(d, reach) {
    ctx.save();
    ctx.translate(46 * d, 92);
    ctx.scale(d, 1);
    ctx.rotate(title ? 0.07 : -0.16 + 0.1 * reach + 0.12 * step * d * run);
    b.sleeve(ctx);
    ctx.translate(0, 31);
    ctx.rotate(
      title && reach > 0.7 ? -0.09 : 3.47 - 3.23 * reach + 0.09 * step,
    );
    const size = 0.7 + 0.5 * reach + 0.22 * lunge;
    ctx.scale(size, size);
    b.claw(ctx);
    ctx.restore();
  }
  lunge = Math.max(lunge, air * 0.78);
  const forward = (Math.sin(t * 3.4) + 1) / 2;
  const a = title ? 0.12 : Math.max(lunge, forward ** 3 * (fast ? 0.75 : 0.96));
  const r = title ? 0.8 : Math.max(lunge, (1 - forward) ** 3 * 0.9);
  if (a < 0.45) arm(-1, a);
  if (r < 0.45) arm(1, r);
  b.coat(ctx);
  ctx.save();
  ctx.translate(-1, 68);
  ctx.rotate(-0.14 + 0.09 * Math.sin(t * 2.7) + hurt * 0.6);
  ctx.scale(1 + lunge * 0.12, 1 + lunge * 0.12);
  ctx.translate(0, -68);
  b.head(ctx);
  if (armor) {
    ctx.beginPath();
    ctx.roundRect(-29, 21, 59, 25, 5);
    ctx.fillStyle = "#192436e3";
    ctx.fill();
    ctx.strokeStyle = "#ffb939";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(-18, 32, 36, 3);
  }
  ctx.restore();
  if (a >= 0.45) arm(-1, a);
  if (r >= 0.45) arm(1, r);
  ctx.restore();
}
let pistol, drum, med;
export function gun(ctx, kick, slide, ready) {
  pistol ??= element(
    -70,
    -95,
    165,
    155,
    () => {
      p(
        "M-51 -77L-43 -91 -19 -91 27 -56 37 -40 37 -24 57 3 78 21 86 53 -31 53 -45 39 -45 14 -33 4 -24 -2Z",
        ink,
        3,
      );
      p(
        "M-32 31L-16 13 3 3 25 -17 45 -8 55 4 41 13 28 9 10 24 6 30 10 51 -28 55Z",
        "#2e4151",
        3,
      );
      p(
        "M36 -16L48 -6 52 4 39 5 29 1 11 19 39 10 56 18 42 13 16 24 5 38 16 52 75 54 68 27 47 16Z",
        "#182736",
        2,
      );
      line("M-30 30l16-15 17-11M-32 38l4 4 26-21", cold, 2);
      p(
        "M-53 -73L-47 -86 -11 -76 24 -41 26 -18 13 11 -18 15 -23 -6 -37 -23Z",
        "#233340",
        3,
      );
      p(
        "M-52 -77L-48 -90 -29 -91 -21 -86 32 -55 35 -47 31 -21 -5 -21 -20 -27Z",
        "#556d79",
        3,
      );
      p("M-45 -88L-25 -88 32 -53 5 -51Z", "#92a9ad", 2);
      p("M-52 -78L-47 -88 3 -50 -3 -28 -15 -31Z", "#354958", 2);
      p(
        "M-12 -51L-6 -55 32 -55 37 -46 33 -21 27 -13 0 -12 -10 -21Z",
        "#11202e",
        3,
      );
      p("M-6 -49L30 -50 31 -44 28 -28 0 -25Z", "#35465b", 2);
      p("M-2 -41L6 -46 24 -45 28 -39 26 -29 8 -27 1 -31Z", ink, 2);
      dot(14, -36, 6, "#273845");
      dot(14, -36, 3, "#0c101b");
      p("M-41 -88L-39 -94 -35 -94 -33 -86Z", ink);
      dot(-37, -90, 1.9, red);
      p("M-11 -50L-9 -61 1 -62 5 -56 16 -56 19 -63 30 -62 33 -54Z", ink, 2);
      line("M-6 -57h6M21 -58h6", cold, 3);
      line("M-50 -86L-29 -69M-15 -58L-9 -53 -10 -30", cold, 1.6);
      line("M33 -51L34 -44 30 -22M41 -12l10 9", red, 2);
      for (let i = 0; i < 5; i++)
        line("M" + (-30 + i * 4) + " " + (-72 + i * 3) + "l-4 14", ink, 2);
      p(
        "M-45 26L-36 13 -25 10 -14 15 0 22 -6 33 -24 35 -32 51 -47 43Z",
        "#273b4d",
        3,
      );
      line("M-42 26l9-10 9-2 8 4M-16 20l-7 11", "#6a8795", 2);
    },
    4,
  );
  ctx.save();
  ctx.translate(kick * 7, slide * 28 - kick * 12);
  ctx.rotate(kick * 0.19 + slide * 0.8);
  pistol(ctx);
  if (ready) {
    ctx.globalCompositeOperation = "lighter";
    glow2(ctx, -36, -90, 25, "#ffc035");
  }
  ctx.restore();
}
export function supply(ctx, kind) {
  if (kind === "kit") {
    med ??= element(-57, -53, 114, 106, () => {
      p("M-46 -29H46V43H-46Z", "#267f73", 5);
      p("M-46 -30H46L36 -41H-34Z", "#69c5aa", 4);
      p("M-9 -18H10V-3H26V15H10V31H-9V15H-25V-3H-9Z", "#dcffeb", 2);
      line("M-41 41V-25H41V41", cold, 2);
    });
    med(ctx);
  } else {
    drum ??= element(-55, -71, 110, 142, () => {
      p("M-42 -53Q-29 -68 41 -56V58Q10 71 -42 58Z", "#a6231e", 4);
      p("M-34 -54H-17V58H-34Z", red);
      p("M25 -54H39V58H25Z", "#701622");
      for (const y of [-54, -32, 35, 57]) {
        line("M-44 " + y + "q38 8 87 0", ink, 7);
        line("M-41 " + (y - 2) + "l37 4", gold, 2);
      }
      p("M-26 24L0 -18 26 24Z", gold, 3);
      line("M0 -3V9", ink, 6);
      dot(0, 16, 3, ink);
    });
    drum(ctx);
  }
}
export function glow2(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
