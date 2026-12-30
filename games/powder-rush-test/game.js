import { makeWorld } from "./world.js?v=4";
import {
  clamp,
  gates,
  lips,
  finish,
  slope,
  drop,
  bigJump,
  elevation,
  gap,
  night,
  height,
  heading,
} from "./piste.js?v=4";
import { raceSound } from "./wind.js?v=4";
const $ = (id) => document.getElementById(id);
const canvas = $("slope"),
  panel = $("panel");
const key = night
  ? "powder-rush.col-bleu.plunge"
  : "powder-rush.val-daube.plunge";
const settingsKey = "powder-rush.controls";
const title = night ? "Col Bleu" : "Val d’Aube";
$("course").textContent = title;
$("name").textContent = title;
$("stats").textContent =
  drop +
  " m drop   ·   " +
  gates.length +
  " gates   ·   " +
  lips.length +
  " jumps";
$("route").textContent = night
  ? "Powder Rush  /  Night slalom"
  : "Powder Rush  /  Village descent";
$("swap").href = night ? "./" : "?run=night";
$("swap").textContent = night ? "☀   Val d’Aube" : "☾   Col Bleu";
document.title = title + " · Powder Rush";
canvas.setAttribute("aria-label", "Downhill ski race through " + title);
let best;
const controls = new Map();
const medals = night
  ? [
      ["Gold", 30],
      ["Silver", 35],
      ["Bronze", 43],
    ]
  : [
      ["Gold", 25],
      ["Silver", 29],
      ["Bronze", 36],
    ];
let helmet = true,
  drift = 0;
const options = ["steering", "motion", "ghost", "guide", "quality", "audio"];
function preference(id) {
  const e = $(id);
  return e.type === "checkbox" ? e.checked : e.value;
}
function save() {
  try {
    localStorage.setItem(
      settingsKey,
      JSON.stringify({
        helmet,
        ...Object.fromEntries(options.map((id) => [id, preference(id)])),
      }),
    );
  } catch {}
}
function viewLabel() {
  $("mode").textContent = state === "menu" ? (helmet ? "Helmet" : "Chase") : "";
  $("view").setAttribute(
    "aria-label",
    helmet ? "Switch to chase camera" : "Switch to helmet camera",
  );
  $("race").classList.toggle("helmet", helmet);
}
function changeView() {
  helmet = !helmet;
  viewLabel();
  save();
}
function target() {
  const next = medals
    .slice()
    .reverse()
    .find(([, time]) => !best || time < best.time);
  return next || ["Best", best.time];
}
try {
  best = JSON.parse(localStorage.getItem(key));
  if (!Array.isArray(best?.line) || !Number.isFinite(best.time)) best = null;
} catch {}
function format(t) {
  const cs = Math.round(t * 100);
  return (
    Math.floor(cs / 6000) +
    ":" +
    ((cs % 6000) / 100).toFixed(2).padStart(5, "0")
  );
}
let world,
  state = "menu",
  player,
  goal,
  drag,
  pressed = new Set(),
  last = 0,
  audio,
  ambience;
$("motion").checked = !matchMedia("(prefers-reduced-motion: reduce)").matches;
try {
  const config = JSON.parse(localStorage.getItem(settingsKey) || "{}");
  helmet = config.helmet ?? true;
  for (const id of options)
    if (config[id] != null) {
      const e = $(id);
      if (e.type === "checkbox") e.checked = config[id];
      else if (Array.from(e.options).some((o) => o.value === config[id]))
        e.value = config[id];
    }
} catch {}
for (const id of options) $(id).addEventListener("change", save);
$("view").onclick = changeView;
function sound(freq) {
  if (!audio || !$("audio").checked) return;
  const tone = audio.createOscillator(),
    gain = audio.createGain();
  const now = audio.currentTime;
  tone.frequency.value = freq;
  gain.gain.setValueAtTime(0.052, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now + 0.24);
}
function release() {
  drag = null;
  pressed.clear();
  controls.clear();
  drift = 0;
  goal = player?.x || 0;
}
function reset(menu) {
  panel.close();
  state = menu ? "menu" : "run";
  $("menu").hidden = $("home").hidden = !menu;
  $("race").hidden = $("pause").hidden = menu;
  $("record").textContent = best ? "Best " + format(best.time) : "";
  viewLabel();
  const [name, time] = target();
  $("target").textContent = name + " target  ·  " + format(time);
  player = {
    s: 0,
    x: 0,
    y: 0,
    guided: false,
    speed: 11,
    streak: 0,
    tuck: 0,
    tuckUntil: 0,
    longest: 0,
    airborne: 0,
    runout: 0,
    brake: 0,
    slip: 0,
    splits: [],
    split: "",
    splitUntil: 0,
    peak: 0,
    clean: 0,
    v: 0,
    lean: 0,
    impact: 0,
    elapsed: 0,
    gate: 0,
    hits: 0,
    penalty: 0,
    line: [],
    call: "",
    until: 0,
  };
  release();
  world.reset();
  last = 0;
  if (!menu) {
    if ($("audio").checked) openAudio();
    sound(720);
    hud();
  }
}
function popup(title, message, action, options = false) {
  release();
  if (state === "run") state = "paused";
  ambience?.(null);
  $("title").textContent = title;
  $("message").textContent = message;
  $("primary").textContent = action;
  $("options").hidden = !options;
  $("restart").hidden = state !== "paused";
  $("exit").hidden = state === "menu";
  panel.showModal();
}
function pause(options = false) {
  popup(
    options ? "Settings" : "Paused",
    options
      ? ""
      : format(player.elapsed + player.penalty) +
          "  ·  " +
          player.hits +
          " gates",
    state === "menu" ? "Done" : "Resume",
    options,
  );
}
function dismiss() {
  panel.close();
  if (state === "finish") reset(false);
  else if (state === "paused") {
    state = "run";
    last = 0;
  }
}
function end() {
  state = "finish";
  const { elapsed, penalty, hits, line, splits } = player;
  const time = elapsed + penalty;
  const record = !best || time < best.time;
  if (record) {
    best = { time, line, splits };
    try {
      localStorage.setItem(key, JSON.stringify(best));
    } catch {}
  }
  const award = medals.find(([, t]) => time <= t);
  const next = medals
    .slice()
    .reverse()
    .find(([, t]) => time > t);
  popup(
    award ? award[0] + " medal" : "Finish",
    format(time) +
      (record ? "   ·   Personal best" : "") +
      "\n" +
      hits +
      " / " +
      gates.length +
      " gates   ·   " +
      Math.round(player.peak * 3.6) +
      " km/h peak\n" +
      Math.round(player.longest) +
      " m longest jump   ·   " +
      drop +
      " m drop\n" +
      player.clean +
      " centre passes   ·   " +
      (penalty ? "Includes " + penalty + " s in penalties" : "Clean run") +
      "\nBest " +
      format(best.time) +
      (next ? "\n" + (time - next[1]).toFixed(2) + " s to " + next[0] : ""),
    "Ski again",
  );
}
function call(msg, freq) {
  player.call = msg;
  player.until = player.elapsed + 0.92;
  sound(freq);
}
// Store a compact sample every 50 ms, then interpolate the ghost in race time.
function replay(p) {
  const f = p.elapsed * 20,
    i = Math.floor(f),
    a = best?.line[i],
    b = best?.line[i + 1];
  if (!a || !b || !$("ghost").checked) return null;
  const [s, x, y, lean, v] = a.map((n, k) => (n + (b[k] - n) * (f - i)) * 0.01);
  if (Math.abs(p.s - s) > 64 || Math.hypot(p.s - s, p.x - x) < 1.45)
    return null;
  return { s, x, y, lean, v, speed: p.speed, impact: 0 };
}
function steer() {
  let left = pressed.has("arrowleft") || pressed.has("a"),
    right = pressed.has("arrowright") || pressed.has("d");
  for (const side of controls.values()) {
    if (side === -1) left = true;
    if (side === 1) right = true;
  }
  if (drift && !(drift < 0 ? left : right)) drift = 0;
  const down = pressed.has("arrowdown") || pressed.has(" ");
  const turn = Number(right) - Number(left);
  const skid = drift || (pressed.has("shift") || down ? turn : 0);
  return {
    left,
    right,
    skid,
    turn: skid || turn,
    braking: !skid && ((left && right) || down || (drag && controls.size > 1)),
  };
}
function breakStreak(p) {
  p.streak = 0;
  p.tuckUntil = 0;
}
function takeOff(p, lip) {
  // Keep momentum along the piste while the skis clear the snow. The
  // kicker redirects the vertical velocity relative to its landing face.
  const grade = (elevation(lip + 28) - elevation(lip)) / 28;
  const pace = Math.max(
    lip === bigJump ? 17 : 0,
    p.speed / Math.hypot(1, grade, Math.tan(heading(lip))),
  );
  p.airborne = 0;
  p.launch = lip;
  p.airPace = pace;
  p.alt = height(lip, p.x);
  p.vy =
    pace * grade +
    (lip === bigJump
      ? Math.max(5.65, Math.min(6.75, 0.285 * pace))
      : Math.min(5.25, 0.285 * pace));
  p.airPitch = Math.atan2(p.vy, pace);
}
function advance(dt) {
  const p = player;
  const input = steer();
  const { turn, skid, braking } = input;
  if (turn || drag || braking) p.guided = true;
  const useDrag = $("steering").value === "drag" && !turn;
  if (!useDrag) goal = p.x;
  const before = p.s,
    grade = slope(p.s, p.x),
    curve = Math.tan(heading(p.s));
  const path = Math.hypot(1, grade, curve);
  p.elapsed += dt;
  if (p.line.length <= p.elapsed * 20)
    p.line.push([p.s, p.x, p.y, p.lean, p.v].map((v) => Math.round(v * 100)));
  p.brake += (Number(!!braking) - p.brake) * dt * 10;
  p.slip += (skid - p.slip) * dt * 9;
  const curvature = heading(p.s + 5) - heading(p.s);
  const targetV = useDrag
    ? clamp((goal - p.x) * 8, -11, 11)
    : turn * (skid ? 13.4 : 9.1) - curvature * p.speed * (turn ? 0.47 : 0.82);
  const grip = p.y > 0.04 ? 2.45 : skid ? 12 : turn || useDrag ? 9.8 : 6.3;
  p.v += (targetV - p.v) * dt * grip;
  p.x += dt * p.v;
  if (Math.abs(p.x) > 6.55) {
    const side = Math.sign(p.x);
    p.x = side * 6.55;
    if (p.v * side > 2 && p.y < 0.2) {
      p.impact = 0.85;
      breakStreak(p);
      p.speed *= 0.74;
      p.v = -side * 2.7;
      call("Snowbank", 107);
    } else p.v = 0;
  }
  const lean = clamp(p.v * 0.108 + curvature * 2.8 + skid * 0.26, -1, 1);
  p.lean += (lean - p.lean) * dt * 9;
  p.impact *= Math.exp(-dt * 6);
  // A push from the start wand, gravity, aerodynamic drag and edge friction.
  if (braking || skid) p.tuckUntil = 0;
  p.tuck += (Number(p.elapsed < p.tuckUntil) - p.tuck) * dt * 6;
  const push = p.s < 52 ? 15 * Math.max(0, 1 - p.speed / 31) : 0;
  const dragForce = (0.0051 - 0.0022 * p.tuck) * p.speed * p.speed;
  const gravity = (9.81 * -grade) / path;
  const friction =
    1.35 * Math.abs(p.lean) +
    5.9 * Math.abs(p.slip) +
    16 * p.brake +
    (Math.abs(p.x) > 6.32 ? 8.4 : 0);
  const airborne = p.alt != null;
  const accel = airborne
    ? -9.81 * Math.sin(p.airPitch) - dragForce * 0.73
    : push + 0.54 + gravity - dragForce - friction;
  p.speed = clamp(p.speed + dt * accel, 7, 41.5);
  p.peak = Math.max(p.speed, p.peak);
  p.s +=
    dt * (airborne ? p.airPace : p.speed / Math.hypot(path, p.v / p.speed));
  if (!airborne) {
    for (const lip of lips)
      if (
        before < lip &&
        p.s >= lip &&
        (lip === bigJump || Math.abs(p.x) < 3.35)
      )
        takeOff(p, lip);
  }
  if (p.alt != null) {
    const flight = airborne ? dt : (p.s - p.launch) / p.airPace;
    p.airborne += flight;
    p.alt += p.vy * flight - 0.5 * 9.81 * flight * flight;
    p.vy -= 9.81 * flight;
    p.airPitch = Math.atan2(p.vy, p.airPace);
    p.y = p.alt - height(p.s, p.x);
    if (
      p.y <= 0 &&
      p.airborne > 0.08 &&
      (p.launch !== bigJump || p.s >= bigJump + gap)
    ) {
      const distance = p.s - p.launch;
      p.longest = Math.max(p.longest, distance);
      p.alt = null;
      p.impact = Math.min(1, 0.53 + p.airborne * 0.29);
      p.runout = p.elapsed + 0.78;
      p.jump = distance;
      sound(92);
    }
    p.y = Math.max(0, p.y);
  }
  for (const h of world.hazards)
    if (
      before < h.s &&
      p.s >= h.s &&
      Math.abs(p.x - h.x) < (h.tree ? 0.86 : 1.04) &&
      (h.tree || p.y < 1.1)
    ) {
      breakStreak(p);
      p.speed *= 0.57;
      p.impact = 1;
      call(h.tree ? "Clipped a fir" : "Hit a rock", 109);
    }
  const gate = gates[p.gate];
  if (gate && p.s >= gate.s) {
    p.gate++;
    if (Math.abs(gate.x - p.x) <= gate.width) {
      p.hits++;
      if (Math.abs(p.x - gate.x) < 1.55) {
        p.streak++;
        if (p.streak === 3) {
          p.tuckUntil = p.elapsed + 2.35;
          p.streak = 0;
          p.speed = Math.min(41.5, p.speed + 2);
          call("Speed tuck", 986);
        }
        p.speed = Math.min(41.5, p.speed + 0.74);
        p.clean++;
        p.centreUntil = p.elapsed + 0.54;
      } else p.streak = 0;
      sound(612 + p.hits * 15);
    } else {
      breakStreak(p);
      p.penalty += 2;
      call("Missed gate  +2 s", 184);
    }
    const t = p.elapsed + p.penalty;
    p.splits.push(t);
    const prev = best?.splits?.[p.gate - 1];
    const [label, limit] = target();
    const diff =
      t - (prev ?? (limit * gate.s) / finish + 1.12 * (1 - gate.s / finish));
    p.split =
      (prev != null ? "Best" : label) +
      "   " +
      (diff <= 0 ? "−" : "+") +
      Math.abs(diff).toFixed(2) +
      " s";
    p.ahead = diff <= 0;
    p.splitUntil = p.elapsed + 1.2;
  }
  if (p.s >= finish) end();
}
function hud() {
  const p = player;
  $("clock").textContent = format(p.elapsed + p.penalty);
  $("speed").textContent = Math.round(p.speed * 3.6);
  $("rush").classList.toggle("boost", p.tuck > 0.24);
  $("charge").style.transform =
    "scaleX(" +
    (p.elapsed < p.tuckUntil
      ? (p.tuckUntil - p.elapsed) / 2.35
      : p.streak / 3) +
    ")";
  $("score").textContent = p.hits + " / " + gates.length + " gates";
  $("left").textContent = Math.ceil(Math.max(0, finish - p.s)) + " m left";
  $("bar").style.transform = "scaleX(" + p.s / finish + ")";
  const input = steer();
  const hold = $("steering").value === "hold";
  $("guides").hidden = !hold;
  $("guides").firstElementChild.classList.toggle("on", input.left);
  $("guides").lastElementChild.classList.toggle("on", input.right);
  $("edge").textContent = input.braking
    ? "Braking"
    : input.skid
      ? "Skid"
      : p.y > 0.25
        ? Math.round(p.s - p.launch) + " m air"
        : p.elapsed < p.runout
          ? Math.round(p.jump) + " m jump"
          : p.elapsed < p.centreUntil
            ? "Centre"
            : "";
  $("tip").textContent =
    p.s < 38 && !p.guided
      ? matchMedia("(pointer: coarse)").matches
        ? hold
          ? "Hold either side to turn"
          : "Drag sideways to steer"
        : "← →  Turn    ·    Space  Brake"
      : "";
  $("split").textContent = p.elapsed < p.splitUntil ? p.split : "";
  $("split").style.color = p.ahead ? "#90ffca" : "#ffba99";
  const approach = bigJump - p.s;
  $("call").textContent =
    approach > 3 && approach < 46
      ? "Ravine  ↓  " + Math.ceil(approach) + " m"
      : p.elapsed < p.until
        ? p.call
        : "";
  const gate = gates[p.gate],
    cue = $("cue");
  const x = gate ? world.turnCue(gate, p) : 0;
  cue.textContent = x ? (x > 0 ? "→" : "←") : "";
  cue.style.left = x > 0 ? "88%" : "3%";
}
function frame(now) {
  // Only chimney smoke moves on the title screen.
  if (state === "menu" && last && now - last < 80) {
    requestAnimationFrame(frame);
    return;
  }
  const dt = last ? Math.min(0.12, (now - last) * 0.001) : 1 / 60;
  last = now;
  if (state === "run" || state === "menu") {
    const run = state === "run";
    if (run) {
      const steps = Math.ceil(dt * 120);
      for (let i = 0; i < steps && state === "run"; i++) advance(dt / steps);
    }
    player.helmet = helmet;
    player.guide = $("guide").checked;
    player.motion = $("motion").checked;
    world.render(player, !run, dt, run && replay(player));
    if (run) hud();
    if (state === "run" && $("audio").checked) ambience?.(player);
  }
  requestAnimationFrame(frame);
}
$("start").onclick = $("restart").onclick = () => reset(false);
$("exit").onclick = () => reset(true);
$("pause").onclick = () => pause();
$("settings").onclick = () => pause(true);
$("primary").onclick = dismiss;
panel.oncancel = (e) => {
  e.preventDefault();
  if (state === "finish") reset(true);
  else dismiss();
};
$("quality").onchange = (e) => world.detail(e.target.value);
function openAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  ambience ??= raceSound(audio);
  audio.resume();
}
$("audio").onchange = () => {
  if ($("audio").checked) {
    openAudio();
    sound(520);
  }
};
$("help").onclick = () =>
  popup(
    "How to ski",
    "Hold the left or right side to turn. Lift to glide. Hold both sides together to brake. To skid, lean into a turn, tap the other side and release your first thumb to straighten.\n\nFollow the blue line. Centre three gates in a row to tuck and gain speed. Aim between the orange markers to jump. Miss a gate and lose two seconds.\n\nUse ← → to turn, Shift to skid, Space to brake and C to switch views. Drag steering is in Settings.",
    "Got it",
  );
window.addEventListener("keydown", (e) => {
  if (e.repeat || panel.open || !world) return;
  const key = e.key.toLowerCase();
  if (key === "escape" && state === "run") pause();
  else if (key === "c") changeView();
  else if (state === "run") {
    if ([" ", "arrowleft", "arrowright", "arrowdown"].includes(key))
      e.preventDefault();
    pressed.add(key);
  }
});
window.addEventListener("keyup", (e) => pressed.delete(e.key.toLowerCase()));
canvas.onpointerdown = (e) => {
  if (state !== "run") return;
  canvas.setPointerCapture(e.pointerId);
  if ($("steering").value === "drag") {
    if (!drag) drag = { id: e.pointerId, x: e.clientX };
    controls.set(e.pointerId, 0);
    return;
  }
  const side = e.clientX < innerWidth / 2 ? -1 : 1;
  if (
    controls.size === 1 &&
    Math.abs(player.lean) > 0.39 &&
    Math.sign(player.lean) === -side &&
    [...controls.values()][0] === -side
  )
    drift = -side;
  controls.set(e.pointerId, side);
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  goal = clamp(
    goal + ((e.clientX - drag.x) * 22) / Math.min(innerWidth, 600),
    -6.55,
    6.55,
  );
  drag.x = e.clientX;
};
canvas.onpointerup =
  canvas.onlostpointercapture =
  canvas.onpointercancel =
    (e) => {
      controls.delete(e.pointerId);
      if (drag?.id === e.pointerId) drag = null;
      steer();
    };
function suspend() {
  if (state === "run") pause();
}
window.addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
});
try {
  world = await makeWorld(canvas);
  world.detail($("quality").value);
  reset(true);
  frame(performance.now());
  $("loading").hidden = true;
} catch (e) {
  console.error(e);
  $("loading").innerHTML =
    '<div>Couldn’t load the village. Check your connection and WebGL support.<br><br><a href="../powder-rush/">Back to Powder Rush</a></div>';
}
