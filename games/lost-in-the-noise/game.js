const $ = (id) => document.getElementById(id);
const chapters = [
  "First light",
  "Something in the noise",
  "Cosmic clocks",
  "A message delayed",
  "Once in a lifetime",
];
// Each observation defines only the instruments available for this mission.
const nights = [
  [
    "Pip’s first shift",
    "I’m Pip. Help me aim the dish! Sweep left and right until the bright vertical flashes are strongest.",
    { aim: -24 },
    "A dish collects the most power when it points straight at the source.",
  ],
  [
    "Over the ridge",
    "Find the flashes east of centre. This beam is narrower, so sweep slowly.",
    { aim: 36, width: 9 },
    "A narrow beam helps separate nearby sources.",
  ],
  [
    "Two neighbours",
    "Two sources! Find the slower one. Its flashes are further apart.",
    { aim: 22, other: -32, width: 9, p: 50 },
    "Different pulse spacings can distinguish two sources.",
  ],
  [
    "The shy one",
    "A bright, fast neighbour is hiding a faint, slow one. Find the slow flashes on the left.",
    { aim: -38, other: 24, width: 7, p: 56, weak: 0.62 },
    "Pointing away from a strong neighbour can reveal a faint source.",
  ],
  [
    "Stack the scans",
    "I saved repeated scans of the same signal. Average at least 8 to quiet the speckles.",
    { avg: 8, weak: 0.35 },
    "Averaging independent noise makes a repeatable pattern easier to see.",
  ],
  [
    "Radio trouble",
    "A transmitter drew a bright horizontal stripe. Move the notch onto it to block that band.",
    { rfi: 620 },
    "A notch rejects a narrow band, including any sky signal there.",
  ],
  [
    "Between stations",
    "Block the transmitter and combine at least 16 scans. Look for the faint vertical stripes.",
    { rfi: 480, avg: 16, weak: 0.28 },
    "A steady transmitter survives averaging. Mask it first.",
  ],
  [
    "Last train home",
    "Aim for the strongest flashes, cut the horizontal stripe and average 32 scans.",
    { aim: 30, width: 12, rfi: 720, avg: 32, weak: 0.38 },
    "Pointing, filtering and averaging work together.",
  ],
  [
    "Tick, tick, tick",
    "How often does this pulsar flash? Set one turn to the gap between flashes. The lower trace stacks the turns.",
    { period: 40 },
    "Folding lines up repeated pulses at the same rotation phase.",
  ],
  [
    "Double trouble",
    "Find the shortest repeat with one sharp peak. Two peaks mean your turn may be twice as long.",
    { period: 24 },
    "A multiple of the spin period can give several peaks.",
  ],
  [
    "Slow dance",
    "This one takes over half a second per turn. Line up the flashes for one tall peak.",
    { period: 56 },
    "A small timing error builds up over many turns and smears the peak.",
  ],
  [
    "Whisper clock",
    "Average at least 8 scans, then fold the whisper into a single tall peak.",
    { period: 34, avg: 8, weak: 0.29 },
    "Folding adds repeated pulses while random fluctuations tend to cancel.",
  ],
  [
    "A bent postcard",
    "Low frequencies arrived late. Raise the dispersion measure (DM) until the sweep stands upright.",
    { dm: 12 },
    "Electrons along the path delay lower radio frequencies more.",
  ],
  [
    "Too far back",
    "I overcorrected! Reduce DM until the bottom of the sweep lines up with the top.",
    { dm: 24, initial: 40 },
    "Overcorrection shifts the low frequencies too early.",
  ],
  [
    "Static on the line",
    "Cut the horizontal stripe, then straighten the faint sweep.",
    { dm: 34, rfi: 560, weak: 0.7 },
    "A dispersed burst spans many channels. A narrow transmitter stays in one band.",
  ],
  [
    "Twisted clock",
    "Straighten the sweeps with DM, then fold them into one peak per turn.",
    { dm: 16, period: 46 },
    "Dedispersion aligns frequencies. Folding aligns rotations.",
  ],
  [
    "Just once",
    "One fast radio burst! Tap the waterfall or move the marker to the top of the sweep at 800 MHz.",
    { burst: 88, fixed: 22 },
    "A single burst can be detected without any periodic signal.",
  ],
  [
    "Needle in the sky",
    "Straighten this burst with DM, then mark the peak in the lower trace.",
    { burst: 152, dm: 28 },
    "Aligning the channels brings their power together at one time.",
  ],
  [
    "False alarm",
    "A local flash made a perfectly vertical streak in the raw data. Correct and mark the curved one instead.",
    { burst: 54, dm: 36, flash: 169 },
    "A sweep consistent with dispersion is a useful clue, though it cannot prove the origin.",
  ],
  [
    "One last chance",
    "Block the transmitter, straighten the cosmic sweep and mark its arrival. Watch out for the local flash!",
    { burst: 122, dm: 32, flash: 46, rfi: 680, weak: 0.73 },
    "Candidate saved! A real discovery would need checks against interference and independent review.",
  ],
];
const instruments = {
  aim: ["Dish angle", -60, 60, 2, 0, (x) => x + "°"],
  rfi: [
    "Notch filter",
    380,
    800,
    20,
    380,
    (x) => (x === 380 ? "Off" : x + " MHz"),
  ],
  avg: ["Average", 0, 5, 1, 0, (x) => 2 ** x + " scans"],
  dm: ["DM", 0, 40, 2, 0, (x) => x + " pc/cm³"],
  period: ["One turn", 18, 60, 2, 30, (x) => x * 10 + " ms"],
  burst: ["Arrival", 0, 255, 1, 0, (x) => (x / 100).toFixed(2) + " s"],
};
const key = "pip.log.v1";
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let index, target, settings, complete, trace, audio, player;
const N = 256,
  rows = 41;
const noise = Array.from({ length: rows }, () =>
  Float32Array.from(
    { length: N + 82 },
    () => Math.random() + Math.random() + Math.random() - 1.5,
  ),
);
const beam = (offset, width) => Math.exp(-0.5 * (offset / width) ** 2);
const pulse = (t, p) => beam(t - Math.round(t / p) * p, 1.35);
function observe() {
  const s = settings,
    t = target;
  const gain = t.aim == null ? 1 : beam(s.aim - t.aim, t.width || 16);
  const turn = s.period || N;
  const sum = new Float32Array(turn),
    hits = new Uint16Array(turn);
  const ctx = $("water").getContext("2d");
  const image = ctx.createImageData(N, rows);
  for (let y = 0; y < rows; y++) {
    const freq = 800 - y * 10;
    // Cold plasma delay relative to 800 MHz, in 10 ms samples.
    const delay = 4.149e5 * (1 / freq ** 2 - 1 / 800 ** 2);
    const shift = Math.round((s.dm || 0) * delay);
    const lag = (t.dm || t.fixed || 0) * delay;
    const masked = s.rfi > 380 && Math.abs(freq - s.rfi) <= 10;
    for (let x = 0; x < N; x++) {
      const raw = x + shift;
      const time = raw - lag;
      const signal =
        t.period || (!t.dm && !t.burst)
          ? pulse(time - 12, t.period || t.p || 36)
          : beam(time - (t.burst || 90), 1.6);
      let v =
        (noise[y][raw] / Math.sqrt(2 ** (s.avg || 0))) * 0.56 +
        gain * signal * (t.weak || 1);
      if (t.other) v += beam(s.aim - t.other, 9) * pulse(raw - 5, 20);
      if (t.flash) v += beam(raw - t.flash, 1.4);
      if (Math.abs(freq - t.rfi) <= 10) v += 1.3;
      if (masked) v = 0;
      sum[x % turn] += v;
      hits[x % turn]++;
      const i = (y * N + x) * 4;
      image.data[i] = masked ? 4 : 18 + 480 * Math.max(0, v - 0.55);
      image.data[i + 1] = masked ? 6 : 38 + 240 * v;
      image.data[i + 2] = masked
        ? 15
        : 89 + 175 * v - 295 * Math.max(0, v - 0.65);
      image.data[i + 3] = 255;
    }
  }
  const buffer = document.createElement("canvas");
  buffer.width = N;
  buffer.height = rows;
  buffer.getContext("2d").putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buffer, 0, 0, 768, 144);
  trace = sum.map((v, i) => v / hits[i]);
  const line = $("profile").getContext("2d");
  line.clearRect(0, 0, 768, 75);
  line.beginPath();
  trace.forEach((v, i) => line.lineTo(((i + 0.5) * 768) / turn, 61 - v * 52));
  line.strokeStyle = "#79ffdc";
  line.lineWidth = 3;
  line.stroke();
  for (const plot of [ctx, line]) {
    plot.fillStyle = "#ffffff38";
    for (let x = 96; x < 768; x += 96)
      plot.fillRect(x, 0, 1, plot.canvas.height);
    if (t.burst) {
      plot.fillStyle = "#ffab61";
      plot.fillRect(s.burst * 3, 0, 3, plot.canvas.height);
    }
  }
  $("mode").textContent = "Waterfall · 2.56 s";
  $("start").textContent = "0";
  $("end").textContent = turn * 10 + " ms";
  $("caption").textContent = s.period ? "Folded turn" : "Combined signal";
  const antenna = $("ridge").contentDocument?.getElementById("antenna");
  if (antenna)
    antenna.setAttribute("transform", "rotate(" + (s.aim ?? -24) + " 362 206)");
}
function stop() {
  if (player) {
    player.onended = null;
    player.stop();
    player = null;
  }
  $("listen").textContent = "▶ Listen";
}
$("listen").onclick = () => {
  if (player) return stop();
  try {
    audio ??= new AudioContext();
    audio.resume();
    const seconds = 2.56;
    const b = audio.createBuffer(
      1,
      Math.floor(seconds * audio.sampleRate),
      audio.sampleRate,
    );
    const data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / audio.sampleRate;
      const power = trace[Math.floor(t * 100) % trace.length];
      data[i] =
        0.15 * Math.sin(2 * Math.PI * 320 * t) * Math.max(0, power) +
        0.06 * (Math.random() - 0.5) * Math.abs(power);
    }
    player = audio.createBufferSource();
    player.buffer = b;
    player.connect(audio.destination);
    player.onended = () => {
      player = null;
      $("listen").textContent = "▶ Listen";
    };
    player.start();
    $("listen").textContent = "■ Stop";
  } catch {
    $("status").textContent =
      "Audio unavailable. Use the trace to follow the pulses.";
  }
};
function progress() {
  $("progress").innerHTML = nights
    .map(
      (_, i) =>
        '<i class="' +
        (i === index && !complete ? "here" : saved[i] ? "done" : "") +
        '"></i>',
    )
    .join("");
}
function load(i) {
  stop();
  index = i;
  complete = false;
  const [name, brief, params] = nights[i];
  target = params;
  settings = {};
  $("title").textContent = name;
  $("brief").textContent = brief;
  $("chapter").textContent = chapters[Math.floor(i / 4)];
  $("count").textContent = i + 1 + " / 20";
  $("status").textContent = "";
  $("check").textContent = "Log signal";
  $("hint").textContent = "Hint";
  $("controls").replaceChildren();
  for (const [id, [label, min, max, step, start, format]] of Object.entries(
    instruments,
  )) {
    if (!(id in target)) continue;
    const box = document.createElement("div");
    box.innerHTML =
      '<label for="' +
      id +
      '">' +
      label +
      '<output></output></label><input type="range" id="' +
      id +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '">';
    $("controls").append(box);
    const input = $(id);
    input.value = id === "dm" ? target.initial || 0 : start;
    function read() {
      settings[id] = +input.value;
      box.querySelector("output").value = format(settings[id]);
      input.setAttribute("aria-valuetext", format(settings[id]));
    }
    read();
    input.oninput = () => {
      stop();
      read();
      $("status").textContent = "";
      observe();
    };
  }
  progress();
  observe();
}
$("ridge").onload = () => {
  if (settings) observe();
};
for (const id of ["water", "profile"]) {
  $(id).onclick = (e) => {
    if (!target.burst || complete) return;
    const rect = $(id).getBoundingClientRect();
    $("burst").value = Math.floor((N * (e.clientX - rect.left)) / rect.width);
    $("burst").oninput();
  };
}
function error() {
  const s = settings,
    t = target;
  if (Math.abs(s.aim - t.aim) > 2)
    return [
      "Aim a little further " + (s.aim < t.aim ? "right." : "left."),
      "Try " + t.aim + "°.",
    ];
  if (s.rfi !== t.rfi)
    return [
      "The transmitter is " + (s.rfi < t.rfi ? "higher." : "lower."),
      "Tune to " + t.rfi + " MHz.",
    ];
  if (2 ** s.avg < t.avg)
    return ["More scans will help.", "Stack " + t.avg + " scans."];
  if (s.dm !== t.dm)
    return [
      s.dm < t.dm
        ? "The low frequencies are still late. Raise DM."
        : "The low frequencies are early. Lower DM.",
      "Try DM " + t.dm + ".",
    ];
  if (s.period !== t.period)
    return [
      s.period < t.period ? "Try a longer turn." : "Try a shorter turn.",
      "Try " + t.period * 10 + " ms.",
    ];
  if (Math.abs(s.burst - t.burst) > 2)
    return [
      "Move the marker " + (s.burst < t.burst ? "right." : "left."),
      "Try " + (t.burst / 100).toFixed(2) + " seconds.",
    ];
}
$("hint").onclick = () => {
  if (complete) return load(index);
  const issue = error();
  $("status").textContent = issue
    ? issue.join(" ")
    : "Looks good. Log your signal!";
};
function next() {
  for (let n = 1; n <= 20; n++) {
    const i = (index + n) % 20;
    if (!saved[i]) return i;
  }
  return -1;
}
$("check").onclick = () => {
  if (complete) return next() < 0 ? openLog() : load(next());
  const issue = error();
  if (issue) {
    $("status").textContent = issue[0];
    return;
  }
  complete = true;
  saved[index] = Object.entries(settings)
    .map(([id, value]) => {
      const [name, , , , , format] = instruments[id];
      return name + " " + format(value);
    })
    .join(" · ");
  let stored = true;
  try {
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {
    stored = false;
  }
  progress();
  document.querySelectorAll("input").forEach((el) => (el.disabled = true));
  $("status").textContent =
    (next() < 0 ? "All 20 logged! " : "✓ ") +
    nights[index][3] +
    (stored ? "" : " Progress is session-only.");
  $("check").textContent = next() < 0 ? "View log" : "Next mission →";
  $("hint").textContent = "Replay";
};
function openLog() {
  stop();
  $("summary").textContent =
    Object.keys(saved).length + " of 20 discoveries. Choose any mission.";
  $("missions").replaceChildren();
  nights.forEach(([name, , , fact], i) => {
    if (i % 4 === 0) {
      const h = document.createElement("h3");
      h.textContent = chapters[i / 4];
      $("missions").append(h);
    }
    const btn = document.createElement("button");
    btn.innerHTML =
      (saved[i] ? "✓ " : "") +
      (i + 1) +
      ". " +
      name +
      (saved[i] ? "<small>" + fact + "</small>" : "");
    if (typeof saved[i] === "string") {
      const record = document.createElement("small");
      record.textContent = saved[i];
      btn.append(record);
    }
    btn.onclick = () => {
      $("log").close();
      load(i);
    };
    $("missions").append(btn);
  });
  $("log").showModal();
}
$("book").onclick = openLog;
$("close").onclick = () => $("log").close();
load(
  Math.max(
    0,
    nights.findIndex((_, i) => !saved[i]),
  ),
);
