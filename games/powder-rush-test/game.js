import { makeWorld } from "./world.js?v=2";
import {
  clamp,
  gates,
  lips,
  finish,
  slope,
  height,
  heading,
} from "./piste.js?v=2";
const $ = (id) => document.getElementById(id);
const canvas = $("slope"),
  panel = $("panel");
const key = "powder-rush.val-daube.v1";
let best;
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
  audio;
$("motion").checked = !matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  goal = player?.x || 0;
}
function reset(menu) {
  panel.close();
  state = menu ? "menu" : "run";
  $("menu").hidden = $("home").hidden = !menu;
  $("race").hidden = $("pause").hidden = menu;
  $("record").textContent = best ? "Best " + format(best.time) : "";
  player = {
    s: 0,
    x: 0,
    y: 0,
    speed: 8,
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
    sound(720);
    hud();
  }
}
function popup(title, message, action, options = false) {
  release();
  if (state === "run") state = "paused";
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
  const { elapsed, penalty, hits, line } = player;
  const time = elapsed + penalty;
  const record = !best || time < best.time;
  if (record) {
    best = { time, line };
    try {
      localStorage.setItem(key, JSON.stringify(best));
    } catch {}
  }
  popup(
    record ? "Personal best" : "Finish",
    format(time) +
      "  ·  " +
      hits +
      " / " +
      gates.length +
      " gates\n" +
      (penalty ? "Includes " + penalty + " s in penalties" : "Clean run") +
      "  ·  Best " +
      format(best.time),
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
function advance(dt) {
  const p = player;
  const right = pressed.has("ArrowRight") || pressed.has("d"),
    left = pressed.has("ArrowLeft") || pressed.has("a");
  goal = clamp(goal + (right - left) * dt * 9, -6.55, 6.55);
  const before = p.s,
    grade = slope(p.s, p.x),
    curve = Math.tan(heading(p.s));
  const path = Math.hypot(1, grade, curve);
  p.elapsed += dt;
  if (p.line.length <= p.elapsed * 20)
    p.line.push([p.s, p.x, p.y, p.lean, p.v].map((v) => Math.round(v * 100)));
  p.v += (clamp((goal - p.x) * 7, -10, 10) - p.v) * dt * (p.y > 0 ? 2 : 13);
  p.x = clamp(p.x + dt * p.v, -6.55, 6.55);
  const lean = clamp(
    p.v * 0.122 + (heading(p.s + 5) - heading(p.s)) * 2.8,
    -1,
    1,
  );
  p.lean += (lean - p.lean) * dt * 8;
  p.impact *= Math.exp(-dt * 6);
  const accel =
    0.34 -
    (9.81 * grade) / path -
    0.0064 * p.speed * p.speed -
    0.84 * Math.abs(p.lean);
  p.speed = clamp(p.speed + dt * accel, 7, 26);
  p.s += (p.speed * dt) / path;
  for (const lip of lips)
    if (before < lip && p.s >= lip && Math.abs(p.x) < 3.35) {
      p.alt = height(lip, p.x);
      p.vy = (p.speed / path) * slope(lip - 0.52, p.x);
    }
  if (p.alt != null) {
    p.alt += p.vy * dt;
    p.vy -= 9.81 * dt;
    p.y = p.alt - height(p.s, p.x);
    if (p.y <= 0 && lips.every((l) => Math.abs(p.s - l) > 0.3)) {
      p.alt = null;
      p.impact = 1;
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
      p.speed *= 0.57;
      p.impact = 1;
      call(h.tree ? "Clipped a fir" : "Hit a rock", 109);
    }
  const gate = gates[p.gate];
  if (gate && p.s >= gate.s) {
    p.gate++;
    if (Math.abs(gate.x - p.x) <= gate.width) {
      p.hits++;
      sound(612 + p.hits * 15);
    } else {
      p.penalty += 2;
      call("Missed gate  +2 s", 184);
    }
  }
  if (p.s >= finish) end();
}
function hud() {
  const p = player;
  $("clock").textContent = format(p.elapsed + p.penalty);
  $("speed").textContent = Math.round(p.speed * 3.6);
  $("score").textContent = p.hits + " / " + gates.length + " gates";
  $("left").textContent = Math.ceil(Math.max(0, finish - p.s)) + " m left";
  $("bar").style.transform = "scaleX(" + p.s / finish + ")";
  $("tip").textContent =
    p.s < 28 && !drag && !pressed.size
      ? matchMedia("(pointer: coarse)").matches
        ? "Drag sideways to steer"
        : "Drag or use ← → to steer"
      : "";
  $("call").textContent = p.elapsed < p.until ? p.call : "";
  const gate = gates[p.gate],
    cue = $("cue");
  const x = gate ? world.project(gate).x : 0;
  cue.textContent = Math.abs(x) > 0.89 ? (x > 0 ? "→" : "←") : "";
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
    player.motion = $("motion").checked;
    world.render(player, !run, dt, run && replay(player));
    if (run) hud();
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
$("audio").onchange = () => {
  if ($("audio").checked) {
    audio ??= new AudioContext();
    audio.resume();
    sound(520);
  }
};
$("help").onclick = () =>
  popup(
    "How to ski",
    "Drag left or right, or use the arrow keys. Lift your finger to hold your line.\n\nPass between the flags. Each miss costs two seconds. Dodge rocks and trees, and aim between the orange markers to jump.\n\nThe blue skier follows your best run.",
    "Got it",
  );
window.addEventListener("keydown", (e) => {
  if (e.repeat || panel.open || !world) return;
  if (e.key === "Escape" && state === "run") pause();
  else if (state === "run") pressed.add(e.key);
});
window.addEventListener("keyup", (e) => pressed.delete(e.key));
canvas.onpointerdown = (e) => {
  if (state !== "run" || drag) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX };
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
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = null;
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
  reset(true);
  frame(performance.now());
  $("loading").hidden = true;
} catch (e) {
  console.error(e);
  $("loading").innerHTML =
    '<div>Couldn’t load the village. Check your connection and WebGL support.<br><br><a href="../powder-rush/">Back to Powder Rush</a></div>';
}
