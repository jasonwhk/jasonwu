const $ = (id) => document.getElementById(id),
  val = (id) => +$(id).value;
const N = 512,
  step = 500,
  rad = Math.PI / 180,
  lat = -30.71105556 * rad;
const { sin, cos, hypot, round, abs } = Math;
const active = new Set(),
  buttons = [];
let core = false,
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
$("zoom").onclick = () => {
  core = !core;
  schedule();
};
document
  .querySelectorAll("input,select")
  .forEach((e) => (e.oninput = schedule));
$("reset").onclick = () => {
  document.querySelectorAll("input").forEach((e) => (e.value = e.defaultValue));
  document.querySelectorAll("select").forEach((e) => (e.selectedIndex = 0));
  core = false;
  $("info").textContent = "Select a dish to toggle it.";
  preset(78);
};
function locationOf([, e, n]) {
  const scale = core ? 0.29 : 0.022;
  return [260 + scale * e, 260 - scale * n];
}
function nearest(event) {
  const rect = $("map").getBoundingClientRect();
  const x = ((event.clientX - rect.left) * 520) / rect.width,
    y = ((event.clientY - rect.top) * 520) / rect.height;
  let distance = 21,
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
  $("info").textContent =
    i < 0
      ? "Select a dish to toggle it."
      : pads[i][0] +
        " · E " +
        round(pads[i][1]) +
        " m · N " +
        round(pads[i][2]) +
        " m";
};
function axes(id, spacing, label) {
  const c = $(id).getContext("2d");
  c.clearRect(0, 0, 520, 520);
  c.strokeStyle = "#233852";
  c.lineWidth = 1.5;
  for (let i = 260; i < 520; i += spacing) {
    for (let k of [i, 520 - i]) {
      c.beginPath();
      c.moveTo(k, 0);
      c.lineTo(k, 520);
      c.moveTo(0, k);
      c.lineTo(520, k);
      c.stroke();
    }
  }
  c.fillStyle = "#c1d9ff";
  c.font = "30px sans-serif";
  c.fillText(label, 12, 37);
  return c;
}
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
    const t = Math.sqrt(abs(v) / (peak || 1));
    const j = 4 * i;
    image.data[j] = 6 + (v < 0 ? 50 : 405) * t;
    image.data[j + 1] = 14 + (v < 0 ? 155 * t : 220 * t * t);
    image.data[j + 2] = 32 + (v < 0 ? 330 : 120) * t;
    image.data[j + 3] = 255;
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
  $("zoom").textContent = core ? "Full array" : "Zoom core";
  const map = axes(
    "map",
    core ? 58 : 110,
    core ? "N ↑   E →    200 m / div" : "N ↑   E →    5 km / div",
  );
  const stations = [];
  pads.forEach((p, i) => {
    const on = active.has(i);
    buttons[i].setAttribute("aria-pressed", on);
    const [x, y] = locationOf(p);
    map.fillStyle = on ? (i < 64 ? "#74e9e2" : "#ffb864") : "#52647e";
    map.beginPath();
    map.arc(x, y, i < 64 ? 5 : 7, 0, Math.PI * 2);
    map.fill();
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
  const uv = axes("uv", 50, "v ↑   u →    20 kλ / div");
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
        uv.fillStyle = ext ? "#ffb864aa" : "#74e9e299";
      }
      const w = duration ? 1.6 : 3;
      uv.fillRect(260 + u / 400 - w / 2, 260 - v / 400 - w / 2, w, w);
      uv.fillRect(260 - u / 400 - w / 2, 260 + v / 400 - w / 2, w, w);
    }
  }
  $("pairs").textContent = baselines.length.toLocaleString("en-US");
  $("long").textContent = longest ? (longest / 1000).toFixed(2) + " km" : "—";
  $("valid").textContent = samples + " / " + (intervals + 1);
  $("scale").textContent = maxUV ? (206264.806 / maxUV).toFixed(2) + "″" : "—";
  $("uvcap").textContent =
    active.size + " dishes · " + (maxUV / 1000).toFixed(1) + " kλ max";
  $("alert").textContent =
    active.size < 2
      ? "Enable at least two dishes."
      : !samples
        ? "Below 15° elevation. Try a southern source near transit."
        : samples <= intervals
          ? "Samples below 15° elevation excluded."
          : "";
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
preset(78);
