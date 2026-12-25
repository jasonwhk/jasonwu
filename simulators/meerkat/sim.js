const $ = (id) => document.getElementById(id),
  val = (id) => +$(id).value;
const N = 512,
  step = 500,
  rad = Math.PI / 180,
  lat = -30.71105556 * rad;
const { sin, cos, hypot, round, abs } = Math;
const active = new Set(),
  buttons = [];
const sun = "#ffcf33",
  still = matchMedia("(prefers-reduced-motion: reduce)");
let zoom = 0, // 0 shows the full array, 1 the core
  core = false,
  hover = -1,
  frame;
function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(render);
}
function preset(n) {
  active.clear();
  pads.forEach((_, i) => {
    if (i < n) active.add(i);
  });
  schedule();
}
function toggle(i) {
  if (active.has(i)) active.delete(i);
  else active.add(i);
  $("info").textContent =
    pads[i][0] + (active.has(i) ? " enabled" : " disabled");
  schedule();
}
pads.forEach(([name], i) => {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => toggle(i);
  if (i >= 64) b.className = "ext";
  $("dishes").append(b);
  buttons.push(b);
});
$("base").onclick = () => preset(64);
$("plus").onclick = () => preset(78);
$("zoom").onclick = () => zoomTo(!core);
function zoomTo(next) {
  core = next;
  $("zoom").textContent = core ? "Show the full array" : "Zoom to the core";
  const from = zoom,
    start = performance.now();
  const tick = (now) => {
    if (core !== next) return;
    const t = still.matches ? 1 : Math.min(1, Math.max(0, now - start) / 500);
    zoom = from + (next - from) * (1 - (1 - t) ** 3);
    drawMap();
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
document
  .querySelectorAll("input,select")
  .forEach((e) => (e.oninput = schedule));
$("reset").onclick = () => {
  document.querySelectorAll("input").forEach((e) => (e.value = e.defaultValue));
  document.querySelectorAll("select").forEach((e) => (e.selectedIndex = 0));
  zoomTo(false);
  $("info").textContent = hint;
  preset(64);
};
const hint = "Tap a dish to switch it off or on.";
// Sizes a canvas to the screen and returns its context in CSS pixels.
function open2d(id) {
  const canvas = $(id),
    w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== round(w * d) || canvas.height !== round(h * d)) {
    canvas.width = round(w * d);
    canvas.height = round(h * d);
  }
  const c = canvas.getContext("2d");
  c.setTransform(d, 0, 0, d, 0, 0);
  c.clearRect(0, 0, w, h);
  c.font = "500 15px Gabarito, sans-serif";
  return [c, w, h];
}
// Pixels per metre. The full view is 21 km across, the core view 1.7 km.
function mapScale() {
  const side = Math.min($("map").clientWidth, $("map").clientHeight);
  return (side / 21000) * (21000 / 1700) ** zoom;
}
function locationOf([, e, n]) {
  const k = mapScale(),
    out = 1 - zoom;
  return [
    $("map").clientWidth / 2 + k * (e - 1100 * out),
    $("map").clientHeight / 2 - k * (n + 1200 * out + 60 * zoom),
  ];
}
function nearest(event) {
  const rect = $("map").getBoundingClientRect();
  const x = event.clientX - rect.left,
    y = event.clientY - rect.top;
  let distance = 22,
    found = -1;
  pads.forEach((pad, i) => {
    const [a, b] = locationOf(pad),
      d = hypot(a - x, b - y);
    if (d < distance) {
      found = i;
      distance = d;
    }
  });
  return found;
}
$("map").onclick = (e) => {
  const i = nearest(e);
  if (i >= 0) toggle(i);
};
$("map").onpointermove = (e) => {
  const i = nearest(e);
  $("map").style.cursor = i < 0 ? "" : "pointer";
  if (i === hover) return;
  hover = i;
  if (i < 0) $("info").textContent = hint;
  else {
    const [name, east, north] = pads[i],
      km = (m) => (abs(m) / 1000).toFixed(2);
    $("info").textContent =
      `${name}, ${km(east)} km ${east < 0 ? "west" : "east"}, ` +
      `${km(north)} km ${north < 0 ? "south" : "north"}`;
  }
  drawMap();
};
$("map").onpointerleave = (e) => {
  hover = -1;
  if (e.pointerType === "mouse") $("info").textContent = hint;
  drawMap();
};
function drawMap() {
  const [c, w, h] = open2d("map"),
    k = mapScale(),
    [x0, y0] = locationOf(["", 0, 0]);
  // Rings of distance from the centre of the array.
  c.lineWidth = 1.5;
  c.textAlign = "center";
  for (const [m, name] of [
    [250, "250 m"],
    [500, "500 m"],
    [2500, "2.5 km"],
    [5000, "5 km"],
    [7500, "7.5 km"],
  ]) {
    const r = m * k,
      seen = Math.min(1, Math.max(0, (r - 60) / 20));
    if (!seen || r > hypot(w, h)) continue;
    c.globalAlpha = seen;
    c.strokeStyle = "#cd7a4b";
    c.beginPath();
    c.arc(x0, y0, r, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#ffe3d0";
    c.fillText(name, x0 + r * 0.7071, y0 - r * 0.7071 - 6);
  }
  c.globalAlpha = 1;
  const spots = pads.map(locationOf);
  // The baselines of the dish under the pointer.
  if (hover >= 0 && active.has(hover)) {
    c.lineWidth = 1;
    c.strokeStyle = hover < 64 ? "#ffffff99" : "#ffcf33aa";
    c.beginPath();
    for (const i of active) {
      c.moveTo(...spots[hover]);
      c.lineTo(...spots[i]);
    }
    c.stroke();
  }
  const grow = 1 + zoom * 1.2;
  spots.forEach(([x, y], i) => {
    const r = (i < 64 ? 4 : 6.5) * grow * (i === hover ? 1.35 : 1);
    c.beginPath();
    if (!active.has(i)) {
      c.lineWidth = 2;
      c.strokeStyle = "#5e240d";
      c.arc(x, y, r - 1, 0, Math.PI * 2);
      c.stroke();
      return;
    }
    // Low light from the north-west, so shadows fall to the south-east.
    c.strokeStyle = "#7d3415";
    c.lineCap = "round";
    c.lineWidth = r * 1.5;
    c.moveTo(x, y);
    c.lineTo(x + r * 1.5, y + r * 1.1);
    c.stroke();
    c.beginPath();
    c.fillStyle = i < 64 ? "#fff" : sun;
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    if (r > 6) {
      c.beginPath();
      c.fillStyle = i < 64 ? "#c9c2e8" : "#d99a00";
      c.arc(x + r * 0.12, y + r * 0.12, r * 0.3, 0, Math.PI * 2);
      c.fill();
    }
  });
}
// Height of the source through the day, with the observing time picked out.
const altitude = (h, dec) =>
  Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h * 15 * rad)) /
  rad;
function drawTrack() {
  const [c, w, h] = open2d("track"),
    dec = val("dec") * rad,
    mid = val("ha"),
    half = val("time") / 2,
    floor = h - 24,
    X = (t) => ((t + 16) / 32) * w,
    Y = (a) => floor - (a / 90) * (floor - 8);
  const curve = (from, to, color, width) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (let i = 0; i <= 160; i++) {
      const t = from + ((to - from) * i) / 160;
      c.lineTo(X(t), Y(altitude(t, dec)));
    }
    c.stroke();
  };
  c.lineCap = "round";
  c.save();
  c.beginPath();
  c.rect(0, 0, w, floor);
  c.clip();
  curve(-16, 16, "#8a7ff0", 3);
  c.beginPath();
  c.rect(0, 0, w, Y(15));
  c.clip();
  if (half) curve(mid - half, mid + half, sun, 8);
  c.restore();
  if (!half && altitude(mid, dec) >= 15) {
    c.fillStyle = sun;
    c.beginPath();
    c.arc(X(mid), Y(altitude(mid, dec)), 7, 0, Math.PI * 2);
    c.fill();
  }
  c.lineWidth = 1.5;
  c.strokeStyle = "#8a7ff0";
  c.beginPath();
  c.moveTo(0, floor);
  c.lineTo(w, floor);
  c.stroke();
  c.setLineDash([3, 5]);
  c.beginPath();
  c.moveTo(0, Y(15));
  c.lineTo(w, Y(15));
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = "#dcd9ff";
  c.textAlign = "left";
  c.fillText("15° limit", 0, Y(15) - 6);
  c.textAlign = "center";
  for (const t of [-12, -6, 0, 6, 12])
    c.fillText((t > 0 ? "+" : "") + t + " h", X(t), h - 5);
}
$("track").onpointerdown = $("track").onpointermove = (e) => {
  if (!e.buttons) return;
  const rect = $("track").getBoundingClientRect();
  if (e.type === "pointerdown") $("track").setPointerCapture(e.pointerId);
  $("ha").value = ((e.clientX - rect.left) / rect.width) * 32 - 16;
  schedule();
};
// In-place radix-2 transform of rows followed by transposition.
// Hermitian gridding makes the sign convention immaterial for the real beam.
const twiddle = Array.from({ length: N }, (_, i) => [
  cos((i * 2 * Math.PI) / N),
  sin((i * 2 * Math.PI) / N),
]);
function pass(re, im) {
  for (let off = 0; off < N * N; off += N) {
    for (let i = 1, j = 0; i < N; i++) {
      let bit = N >> 1;
      while (j & bit) {
        j ^= bit;
        bit >>= 1;
      }
      j ^= bit;
      if (i < j)
        for (const a of [re, im]) {
          const t = a[off + i];
          a[off + i] = a[off + j];
          a[off + j] = t;
        }
    }
    for (let len = 2; len <= N; len *= 2) {
      for (let k = 0; k < len / 2; k++) {
        const [c, s] = twiddle[(k * N) / len];
        for (let i = off + k; i < off + N; i += len) {
          const j = i + len / 2,
            x = c * re[j] - s * im[j],
            y = c * im[j] + s * re[j];
          re[j] = re[i] - x;
          im[j] = im[i] - y;
          re[i] += x;
          im[i] += y;
        }
      }
    }
  }
  for (const a of [re, im])
    for (let i = 0; i < N; i++)
      for (let j = 0; j < i; j++) {
        const p = i * N + j,
          q = j * N + i,
          t = a[p];
        a[p] = a[q];
        a[q] = t;
      }
}
const idx = (x, y) => (x & 511) + N * (y & 511);
// Colours from zero to the peak, for negative and positive brightness.
const below = [
    [28, 17, 87],
    [62, 120, 214],
    [143, 240, 255],
  ],
  above = [
    [28, 17, 87],
    [122, 40, 120],
    [226, 88, 72],
    [255, 207, 51],
    [255, 255, 255],
  ];
function paint(id, beam, points) {
  const ctx = $(id).getContext("2d"),
    image = ctx.createImageData(240, 240);
  const values = new Float32Array(240 * 240);
  let peak = 0;
  const ratio = (N * step * rad) / 3600;
  for (let i = 0; i < values.length; i++) {
    const x = (120 - (i % 240)) * 0.25,
      y = (120 - Math.floor(i / 240)) * 0.25;
    let total = 0;
    for (const [a, b] of points) {
      const u = (x - a) * ratio,
        v = (y - b) * ratio;
      const j = Math.floor(u),
        k = Math.floor(v),
        dx = u - j,
        dy = v - k;
      total +=
        (1 - dy) * ((1 - dx) * beam[idx(j, k)] + dx * beam[idx(j + 1, k)]) +
        dy * ((1 - dx) * beam[idx(j, k + 1)] + dx * beam[idx(j + 1, k + 1)]);
    }
    values[i] = total;
    peak = Math.max(peak, total);
  }
  values.forEach((v, i) => {
    const t = Math.sqrt(abs(v) / (peak || 1)),
      stops = v < 0 ? below : above,
      s = Math.min(t, 1) * (stops.length - 1),
      n = Math.min(Math.floor(s), stops.length - 2);
    for (let k = 0; k < 3; k++)
      image.data[4 * i + k] =
        stops[n][k] + (s - n) * (stops[n + 1][k] - stops[n][k]);
    image.data[4 * i + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
}
function render() {
  const wave = 299.792458 / val("freq"),
    dec = val("dec") * rad,
    mid = val("ha"),
    duration = val("time");
  $("fo").value = val("freq") + " MHz";
  $("do").value = val("dec") + "°";
  $("ho").value = mid + " h";
  $("to").value = duration ? duration + " h" : "Snapshot";
  const model = $("sky").selectedIndex,
    r = val("sep") / 2;
  $("size").hidden = model === 1;
  $("size").firstChild.nodeValue = model === 2 ? "Diameter " : "Separation ";
  $("so").value = 2 * r + "″";
  $("base").setAttribute(
    "aria-pressed",
    active.size === 64 && pads.slice(0, 64).every((_, i) => active.has(i)),
  );
  $("plus").setAttribute("aria-pressed", active.size === 78);
  drawMap();
  drawTrack();
  const stations = [];
  pads.forEach((p, i) => {
    const on = active.has(i);
    buttons[i].setAttribute("aria-pressed", on);
    if (on) {
      const [, e, n, h] = p;
      stations.push([
        h * cos(lat) - n * sin(lat),
        e,
        n * cos(lat) + h * sin(lat),
        i >= 64,
      ]);
    }
  });
  const baselines = [];
  let longest = 0;
  stations.forEach(([x, y, z, ext], i) => {
    for (let j = 0; j < i; j++) {
      const [a, b, c] = stations[j];
      baselines.push([x - a, y - b, z - c, ext]);
      longest = Math.max(longest, hypot(x - a, y - b, z - c));
    }
  });
  const grid = new Float64Array(N * N);
  // The uv plot reaches 104 kλ from its centre to its edge.
  const [uv, side] = open2d("uv"),
    mid0 = side / 2,
    perWave = side / 208000;
  uv.lineWidth = 1.5;
  uv.strokeStyle = "#43379a";
  uv.fillStyle = "#dcd9ff";
  uv.textAlign = "center";
  for (const k of [25, 50, 75, 100]) {
    uv.beginPath();
    uv.arc(mid0, mid0, k * 1000 * perWave, 0, Math.PI * 2);
    uv.stroke();
  }
  const intervals = duration * 6;
  let samples = 0,
    maxUV = 0;
  for (let n = 0; n <= intervals; n++) {
    const h = (mid - duration / 2 + n / 6) * 15 * rad;
    if (sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h) < sin(15 * rad))
      continue;
    samples++;
    const sh = sin(h),
      ch = cos(h),
      sd = sin(dec),
      cd = cos(dec);
    let color = null;
    for (const [x, y, z, ext] of baselines) {
      const u = (x * sh + y * ch) / wave,
        v = ((-x * ch + y * sh) * sd + z * cd) / wave;
      maxUV = Math.max(maxUV, hypot(u, v));
      const j = round(u / step),
        k = round(v / step);
      grid[idx(j, k)]++;
      grid[idx(-j, -k)]++;
      if (color !== ext) {
        color = ext;
        uv.fillStyle = ext ? "#ffcf33aa" : "#ffffff59";
      }
      const w = duration ? 1.6 : 3;
      const a = u * perWave,
        b = v * perWave;
      uv.fillRect(mid0 + a - w / 2, mid0 - b - w / 2, w, w);
      uv.fillRect(mid0 - a - w / 2, mid0 + b - w / 2, w, w);
    }
  }
  uv.fillStyle = "#dcd9ff";
  uv.fillText("100 kλ", mid0 + 71000 * perWave, mid0 - 71000 * perWave - 8);
  $("count").textContent = active.size;
  $("pairs").textContent = baselines.length.toLocaleString("en-US");
  $("long").textContent = longest ? (longest / 1000).toFixed(2) + " km" : "—";
  $("scale").textContent = maxUV ? (206264.806 / maxUV).toFixed(2) + "″" : "—";
  $("uvcap").textContent =
    "uv coverage, reaching " + (maxUV / 1000).toFixed(1) + " kλ";
  $("alert").textContent =
    active.size < 2
      ? "Switch on at least two dishes."
      : !samples
        ? "The source is below 15° the whole time. Try a more southern declination, or an hour angle near 0."
        : samples <= intervals
          ? samples +
            " of " +
            (intervals + 1) +
            " samples are above 15°."
          : "All " + samples + " samples are above 15°.";
  if (!maxUV) {
    for (const id of ["beam", "dirty"])
      $(id).getContext("2d").clearRect(0, 0, 240, 240);
    return;
  }
  if ($("weight").selectedIndex === 0)
    for (let i = 0; i < grid.length; i++) if (grid[i]) grid[i] = 1;
  const imag = new Float64Array(N * N);
  pass(grid, imag);
  pass(grid, imag);
  const point = [[0, 0]];
  paint("beam", grid, point);
  const ring = Array.from({ length: 64 }, (_, i) => [
    r * cos((i * Math.PI) / 32),
    r * sin((i * Math.PI) / 32),
  ]);
  paint(
    "dirty",
    grid,
    [
      [
        [-r, 0],
        [r, 0],
      ],
      point,
      ring,
    ][model],
  );
}
preset(64);
addEventListener("resize", schedule);
document.fonts.ready.then(schedule);
